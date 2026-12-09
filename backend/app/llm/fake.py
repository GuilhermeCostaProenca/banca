"""Deterministic offline provider. Same input -> same output, no network.

It exists so the whole product runs (and is tested) without an API key. Its grader is a
keyword/structure heuristic, NOT a real judge of quality; the real thing is ClaudeProvider.
"""

import re
import unicodedata

from app.domain.interview import QuestionKind
from app.domain.rubric import MAX_SCORE, CriterionScores, Grade
from app.domain.topics import Language, Topic
from app.llm import fake_bank as bank
from app.llm.base import (
    GeneratedQuestion,
    GradeRequest,
    QuestionRequest,
    StudyItem,
    StudyPlan,
    StudyRequest,
)


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in text if not unicodedata.combining(c))


def _lang_idx(lang: Language) -> int:
    return 0 if lang == Language.PT_BR else 1


def _build_terms() -> dict[str, str]:
    """label (in either language) -> match terms."""
    terms: dict[str, str] = {}
    points = [p for entries in bank.BANK.values() for e in entries for p in e[2]] + bank.CV_POINTS
    for pt, en, t in points:
        terms[pt] = t
        terms[en] = t
    return terms


TERMS = _build_terms()
CONNECTORS = re.compile(
    r"\b(porque|portanto|entao|primeiro|depois|por exemplo|alem disso|because|therefore|first|then|"
    r"for example|also|however|trade-off)\b"
)


def _extract_claims(cv_text: str) -> list[str]:
    """Pick concrete CV claims: bullet lines first (prefer those with numbers), else any line."""
    bullets, others = [], []
    for raw in cv_text.splitlines():
        line = raw.strip()
        is_bullet = bool(re.match(r"^[-•]\s+|^\*\s+", line))
        line = re.sub(r"^[-*•]\s+", "", line).replace("**", "").strip()
        if len(line) <= 25 or line.startswith("#"):
            continue
        (bullets if is_bullet else others).append(line)
    ranked = [ln for ln in bullets if re.search(r"\d", ln)] + [
        ln for ln in bullets if not re.search(r"\d", ln)
    ]
    return ranked or others or [cv_text.strip()[:200]]


class FakeProvider:
    name = "fake"

    def generate_question(self, req: QuestionRequest) -> GeneratedQuestion:
        lang = req.config.language
        i = _lang_idx(lang)
        plan = req.plan
        if plan.kind == QuestionKind.PROBE:
            focus = plan.focus or bank.PROBE_FALLBACK_FOCUS[lang.value]
            prev = req.history[-1]
            return GeneratedQuestion(
                question=bank.PROBE_TEMPLATE[lang.value].format(focus=focus),
                key_points=prev.key_points,
            )
        if plan.kind == QuestionKind.DEEPEN:
            prev = req.history[-1]
            return GeneratedQuestion(
                question=bank.DEEPEN_TEMPLATE[lang.value], key_points=prev.key_points
            )

        asked = sum(
            1
            for t in req.history
            if t.topic == plan.topic
            and t.kind != QuestionKind.PROBE
            and t.kind != QuestionKind.DEEPEN
        )
        if plan.topic == Topic.CV:
            claims = _extract_claims(req.config.cv_text or "")
            claim = claims[asked % len(claims)]
            return GeneratedQuestion(
                question=bank.CV_QUESTION[lang.value].format(claim=claim),
                key_points=[p[i] for p in bank.CV_POINTS],
            )
        entries = bank.BANK[plan.topic.value]
        q_pt, q_en, points = entries[asked % len(entries)]
        return GeneratedQuestion(question=(q_pt, q_en)[i], key_points=[p[i] for p in points])

    def grade_answer(self, req: GradeRequest) -> Grade:
        turn, lang = req.turn, req.config.language
        answer = turn.answer or ""
        norm = normalize(answer) + " "
        words = len(answer.split())

        matched = [
            kp
            for kp in turn.key_points
            if any(t in norm for t in TERMS.get(kp, "").split("|") if t)
        ]
        missing = [kp for kp in turn.key_points if kp not in matched][:4]
        coverage = len(matched) / len(turn.key_points) if turn.key_points else 0.0

        length_band = (
            0 if words < 8 else 1 if words < 25 else 2 if words < 60 else 3 if words < 110 else 4
        )
        sentences = [s for s in re.split(r"[.!?\n]+", answer) if s.strip()]
        connectors = len(CONNECTORS.findall(norm))
        avg_len = words / len(sentences) if sentences else 0

        correctness = round(coverage * MAX_SCORE)
        depth = min(MAX_SCORE, round(coverage * 2 + length_band / 2) if words >= 8 else 0)
        clarity = min(
            MAX_SCORE,
            (1 if words >= 8 else 0) + min(connectors, 2) + (1 if len(sentences) >= 3 else 0),
        )
        communication = (
            0
            if words < 8
            else min(
                MAX_SCORE,
                1
                + (1 if 6 <= avg_len <= 30 else 0)
                + (1 if length_band >= 2 else 0)
                + (1 if length_band == 3 else 0),
            )
        )
        scores = CriterionScores(
            correctness=correctness, depth=depth, clarity=clarity, communication=communication
        )

        pt = lang == Language.PT_BR
        if matched:
            covered = ", ".join(matched[:2])
            just = (
                f"Você cobriu {len(matched)} de {len(turn.key_points)} pontos esperados (ex.: {covered})."
                if pt
                else f"You covered {len(matched)} of {len(turn.key_points)} expected points (e.g. {covered})."
            )
        else:
            just = (
                "Nenhum dos pontos esperados apareceu na resposta."
                if pt
                else "None of the expected key points appeared in the answer."
            )
        just += (
            " Estrutura e extensão foram consideradas na clareza e na comunicação."
            if pt
            else " Structure and length were factored into clarity and communication."
        )
        model = (
            ("Uma boa resposta cobriria: " if pt else "A strong answer would cover: ")
            + "; ".join(turn.key_points)
            + "."
        )
        return Grade(scores=scores, justification=just, missing=missing, model_answer=model)

    def study_plan(self, req: StudyRequest) -> StudyPlan:
        pt = req.config.language == Language.PT_BR
        items = []
        for w in req.weak_topics:
            gaps = (
                "; ".join(w.missing)
                if w.missing
                else ("conceitos centrais" if pt else "core concepts")
            )
            advice = (
                f"Revise: {gaps}. Pratique explicando em voz alta em 2 minutos e implemente um exemplo pequeno."
                if pt
                else f"Review: {gaps}. Practise explaining it aloud in 2 minutes and build a small example."
            )
            items.append(StudyItem(topic=w.topic.value, advice=advice))
        return StudyPlan(items=items)
