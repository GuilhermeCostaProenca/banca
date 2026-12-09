"""Aggregation of graded turns into the final report numbers. Pure functions."""

from collections import defaultdict
from enum import StrEnum

from pydantic import BaseModel

from app.domain.interview import Turn
from app.domain.rubric import MAX_SCORE, Criterion
from app.domain.topics import Topic


class Verdict(StrEnum):
    STRONG = "strong"
    SOLID = "solid"
    DEVELOPING = "developing"
    NEEDS_WORK = "needs_work"


class CriterionAverage(BaseModel):
    criterion: Criterion
    average: float  # 0..4
    percent: float


class TopicScore(BaseModel):
    topic: Topic
    percent: float
    questions: int


class WeakTopic(BaseModel):
    topic: Topic
    percent: float
    missing: list[str]
    study: str = ""


class Report(BaseModel):
    overall_percent: float
    verdict: Verdict
    answered: int
    by_criterion: list[CriterionAverage]
    by_topic: list[TopicScore]
    weak_topics: list[WeakTopic]


def verdict_for(percent: float) -> Verdict:
    if percent >= 80:
        return Verdict.STRONG
    if percent >= 60:
        return Verdict.SOLID
    if percent >= 40:
        return Verdict.DEVELOPING
    return Verdict.NEEDS_WORK


def _mean(values: list[float]) -> float:
    return round(sum(values) / len(values), 1) if values else 0.0


def score_by_topic(turns: list[Turn]) -> list[TopicScore]:
    buckets: dict[Topic, list[float]] = defaultdict(list)
    for t in turns:
        if t.grade:
            buckets[t.topic].append(t.grade.percent)
    return [TopicScore(topic=k, percent=_mean(v), questions=len(v)) for k, v in buckets.items()]


def score_by_criterion(turns: list[Turn]) -> list[CriterionAverage]:
    graded = [t.grade for t in turns if t.grade]
    out = []
    for c in Criterion:
        avg = round(sum(g.scores.as_dict()[c] for g in graded) / len(graded), 2) if graded else 0.0
        out.append(
            CriterionAverage(criterion=c, average=avg, percent=round(avg / MAX_SCORE * 100, 1))
        )
    return out


WEAK_TOPIC_BELOW = 75.0


def weakest_topics(turns: list[Turn], limit: int = 3) -> list[WeakTopic]:
    """Up to `limit` lowest-scoring topics under 75%, with the points that were missing."""
    missing_by_topic: dict[Topic, list[str]] = defaultdict(list)
    for t in turns:
        if t.grade:
            missing_by_topic[t.topic].extend(t.grade.missing)
    candidates = [s for s in score_by_topic(turns) if s.percent < WEAK_TOPIC_BELOW]
    ranked = sorted(candidates, key=lambda s: (s.percent, s.topic.value))[:limit]
    result = []
    for s in ranked:
        seen: list[str] = []
        for m in missing_by_topic[s.topic]:
            if m not in seen:
                seen.append(m)
        result.append(WeakTopic(topic=s.topic, percent=s.percent, missing=seen[:4]))
    return result


def build_report(turns: list[Turn]) -> Report:
    graded = [t for t in turns if t.grade]
    overall = _mean([t.grade.percent for t in graded if t.grade])
    return Report(
        overall_percent=overall,
        verdict=verdict_for(overall),
        answered=len(graded),
        by_criterion=score_by_criterion(turns),
        by_topic=sorted(score_by_topic(turns), key=lambda s: s.topic.value),
        weak_topics=weakest_topics(turns),
    )
