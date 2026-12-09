import pytest

from app.domain.interview import (
    Interview,
    InterviewError,
    Phase,
    PlanStep,
    QuestionKind,
    Turn,
    plan_next,
)
from app.domain.rubric import Criterion, Grade
from app.domain.scoring import Verdict, build_report, verdict_for
from app.domain.topics import Topic
from tests.conftest import make_config, make_grade


def graded_turn(i, topic, kind, grade) -> Turn:
    return Turn(i, topic, kind, f"q{i}", ["a"], answer="x", answer_mode="text", grade=grade)


def test_grade_percent_is_weighted():
    assert make_grade(4, 4, 4, 4).percent == 100.0
    assert make_grade(0, 0, 0, 0).percent == 0.0
    # correctness weighs 40%, so 4/0/0/0 -> 40%
    assert make_grade(4, 0, 0, 0).percent == 40.0


def test_grade_rejects_out_of_range_scores():
    with pytest.raises(ValueError):
        Grade.model_validate(
            {
                "scores": {"correctness": 5, "depth": 0, "clarity": 0, "communication": 0},
                "justification": "x",
                "missing": [],
                "model_answer": "y",
            }
        )


def test_first_plan_opens_first_topic():
    cfg = make_config()
    assert plan_next(cfg, []) == PlanStep(Topic.PYTHON, QuestionKind.OPENING)


def test_weak_answer_triggers_probe_on_biggest_gap():
    cfg = make_config(num_questions=6)
    t = [graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, make_grade(1, 1, 1, 1, ["the GIL"]))]
    plan = plan_next(cfg, t)
    assert (plan.topic, plan.kind, plan.focus) == (Topic.PYTHON, QuestionKind.PROBE, "the GIL")


def test_strong_answer_triggers_deepen():
    cfg = make_config(num_questions=6)
    t = [graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, make_grade(4, 4, 4, 4))]
    assert plan_next(cfg, t).kind == QuestionKind.DEEPEN


def test_no_second_consecutive_probe_moves_to_next_topic():
    cfg = make_config(num_questions=6)
    weak = make_grade(0, 0, 0, 0, ["x"])
    t = [
        graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, weak),
        graded_turn(1, Topic.PYTHON, QuestionKind.PROBE, weak),
    ]
    plan = plan_next(cfg, t)
    assert (plan.topic, plan.kind) == (Topic.SQL, QuestionKind.OPENING)


def test_must_cover_unvisited_topics_even_if_last_was_weak():
    cfg = make_config(num_questions=3)
    t = [graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, make_grade(0, 0, 0, 0, ["x"]))]
    # remaining = 2, unvisited = 1 -> probe still allowed
    assert plan_next(cfg, t).kind == QuestionKind.PROBE
    t.append(graded_turn(1, Topic.PYTHON, QuestionKind.PROBE, make_grade(2, 2, 2, 2)))
    # remaining = 1, unvisited = 1 -> must move on
    assert plan_next(cfg, t).topic == Topic.SQL


def test_cv_mode_interleaves_cv_topic():
    cfg = make_config(cv_text="x" * 60)
    assert cfg.rotation == [Topic.PYTHON, Topic.CV, Topic.SQL]
    only_cv = make_config(topics=[], cv_text="x" * 60)
    assert only_cv.rotation == [Topic.CV]


def test_state_machine_happy_path():
    cfg = make_config(num_questions=3, topics=[Topic.PYTHON])
    iv = Interview(cfg)
    assert iv.phase == Phase.NEEDS_QUESTION
    iv.add_question(iv.next_plan(), "q1", ["a"])
    assert iv.phase == Phase.AWAITING_ANSWER
    with pytest.raises(InterviewError):
        iv.next_plan()
    iv.record_answer("ans", "text", make_grade())
    assert iv.phase == Phase.NEEDS_QUESTION
    for i in range(2):
        iv.add_question(iv.next_plan(), f"q{i + 2}", [])
        iv.record_answer("ans", "voice", make_grade())
    assert iv.phase == Phase.COMPLETED
    with pytest.raises(InterviewError):
        iv.record_answer("again", "text", make_grade())


def test_finish_early_drops_pending_question():
    iv = Interview(make_config())
    with pytest.raises(InterviewError):
        iv.finish_early()
    iv.add_question(iv.next_plan(), "q1", [])
    iv.record_answer("a", "text", make_grade())
    iv.add_question(iv.next_plan(), "q2", [])
    iv.finish_early()
    assert iv.phase == Phase.COMPLETED
    assert len(iv.turns) == 1


def test_report_aggregates_topics_criteria_and_weakest():
    turns = [
        graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, make_grade(4, 4, 4, 4)),
        graded_turn(
            1, Topic.SQL, QuestionKind.OPENING, make_grade(1, 1, 2, 2, ["indexes", "explain"])
        ),
        graded_turn(2, Topic.SQL, QuestionKind.PROBE, make_grade(1, 0, 2, 2, ["explain", "locks"])),
    ]
    r = build_report(turns)
    by_topic = {t.topic: t for t in r.by_topic}
    assert by_topic[Topic.PYTHON].percent == 100.0
    assert by_topic[Topic.SQL].questions == 2
    assert r.weak_topics[0].topic == Topic.SQL
    assert r.weak_topics[0].missing == ["indexes", "explain", "locks"]  # de-duplicated, ordered
    corr = next(c for c in r.by_criterion if c.criterion == Criterion.CORRECTNESS)
    assert corr.average == 2.0 and corr.percent == 50.0
    assert r.answered == 3
    assert r.overall_percent == round(sum(t.grade.percent for t in turns) / 3, 1)


def test_verdict_bands():
    assert verdict_for(85) == Verdict.STRONG
    assert verdict_for(60) == Verdict.SOLID
    assert verdict_for(40) == Verdict.DEVELOPING
    assert verdict_for(10) == Verdict.NEEDS_WORK


def test_topics_at_or_above_75_are_not_weak():
    turns = [graded_turn(0, Topic.PYTHON, QuestionKind.OPENING, make_grade(4, 4, 3, 3))]
    assert build_report(turns).weak_topics == []
