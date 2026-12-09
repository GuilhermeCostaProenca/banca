"""Interview state machine and the adaptive question planner. No I/O in this module."""

from dataclasses import dataclass, field
from enum import StrEnum

from pydantic import BaseModel, Field

from app.domain.rubric import Grade
from app.domain.topics import Language, Level, Role, Topic

# Thresholds that drive adaptivity (percent of the max weighted score).
WEAK_BELOW = 50.0
STRONG_AT_LEAST = 85.0


class InterviewConfig(BaseModel):
    role: Role
    level: Level
    topics: list[Topic]
    language: Language = Language.PT_BR
    num_questions: int = Field(default=6, ge=3, le=15)
    cv_text: str | None = None

    @property
    def cv_mode(self) -> bool:
        return bool(self.cv_text and self.cv_text.strip())

    @property
    def rotation(self) -> list[Topic]:
        """Topics in the order they are visited. In CV mode the CV is interleaved first."""
        topics = [t for t in self.topics if t != Topic.CV]
        if self.cv_mode:
            return [Topic.CV, *topics] if not topics else [topics[0], Topic.CV, *topics[1:]]
        return topics


class QuestionKind(StrEnum):
    OPENING = "opening"  # first question on a topic
    PROBE = "probe"  # follow-up on a weak spot of the previous answer
    DEEPEN = "deepen"  # harder follow-up after a strong answer
    NEW_TOPIC = "new_topic"


class Phase(StrEnum):
    NEEDS_QUESTION = "needs_question"
    AWAITING_ANSWER = "awaiting_answer"
    COMPLETED = "completed"


@dataclass
class PlanStep:
    topic: Topic
    kind: QuestionKind
    focus: str | None = None  # the weak point to probe, when kind == PROBE


@dataclass
class Turn:
    index: int
    topic: Topic
    kind: QuestionKind
    question: str
    key_points: list[str] = field(default_factory=list)
    answer: str | None = None
    answer_mode: str | None = None
    grade: Grade | None = None

    @property
    def answered(self) -> bool:
        return self.grade is not None


class InterviewError(Exception):
    """Raised when an operation is not valid in the current phase."""


def plan_next(config: InterviewConfig, turns: list[Turn]) -> PlanStep:
    """Decide what the next question should be, based on how the last answer went.

    Rules, in order:
    1. First question: open the first topic of the rotation.
    2. Not enough questions left to still touch every unvisited topic -> move on.
    3. Last answer weak (< 50%) and we did not already probe -> PROBE the biggest gap.
    4. Last answer strong (>= 85%) and we did not already deepen -> DEEPEN same topic.
    5. Otherwise go to the least-visited topic (ties: rotation order).
    """
    rotation = config.rotation
    if not rotation:
        raise InterviewError("interview has no topics")
    if not turns:
        return PlanStep(rotation[0], QuestionKind.OPENING)

    last = turns[-1]
    if last.grade is None:
        raise InterviewError("previous question has not been graded yet")

    counts = {t: sum(1 for x in turns if x.topic == t) for t in rotation}
    unvisited = [t for t in rotation if counts[t] == 0]
    remaining = config.num_questions - len(turns)
    must_move_on = bool(unvisited) and remaining <= len(unvisited)

    pct = last.grade.percent
    if not must_move_on and last.kind not in (QuestionKind.PROBE, QuestionKind.DEEPEN):
        if pct < WEAK_BELOW:
            focus = last.grade.missing[0] if last.grade.missing else None
            return PlanStep(last.topic, QuestionKind.PROBE, focus)
        if pct >= STRONG_AT_LEAST:
            return PlanStep(last.topic, QuestionKind.DEEPEN)

    target = (
        unvisited[0] if unvisited else min(rotation, key=lambda t: (counts[t], rotation.index(t)))
    )
    kind = QuestionKind.OPENING if counts[target] == 0 else QuestionKind.NEW_TOPIC
    return PlanStep(target, kind)


class Interview:
    """State machine over a list of turns: NEEDS_QUESTION -> AWAITING_ANSWER -> ... -> COMPLETED."""

    def __init__(
        self, config: InterviewConfig, turns: list[Turn] | None = None, finished: bool = False
    ):
        self.config = config
        self.turns: list[Turn] = list(turns or [])
        self.finished = finished

    @property
    def phase(self) -> Phase:
        if self.finished:
            return Phase.COMPLETED
        if self.turns and not self.turns[-1].answered:
            return Phase.AWAITING_ANSWER
        if len(self.turns) >= self.config.num_questions:
            return Phase.COMPLETED
        return Phase.NEEDS_QUESTION

    @property
    def current(self) -> Turn | None:
        return self.turns[-1] if self.phase == Phase.AWAITING_ANSWER else None

    @property
    def answered_turns(self) -> list[Turn]:
        return [t for t in self.turns if t.answered]

    def next_plan(self) -> PlanStep:
        if self.phase != Phase.NEEDS_QUESTION:
            raise InterviewError(f"cannot plan a question in phase {self.phase}")
        return plan_next(self.config, self.turns)

    def add_question(self, plan: PlanStep, question: str, key_points: list[str]) -> Turn:
        if self.phase != Phase.NEEDS_QUESTION:
            raise InterviewError(f"cannot add a question in phase {self.phase}")
        turn = Turn(len(self.turns), plan.topic, plan.kind, question, key_points)
        self.turns.append(turn)
        return turn

    def record_answer(self, answer: str, mode: str, grade: Grade) -> Turn:
        turn = self.current
        if turn is None:
            raise InterviewError("no question is awaiting an answer")
        turn.answer, turn.answer_mode, turn.grade = answer, mode, grade
        return turn

    def finish_early(self) -> None:
        """End now. A pending unanswered question is dropped; needs at least one graded answer."""
        if not self.answered_turns:
            raise InterviewError("answer at least one question before finishing")
        if self.turns and not self.turns[-1].answered:
            self.turns.pop()
        self.finished = True
