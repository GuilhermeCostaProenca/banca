"""Provider-agnostic LLM interface. Everything the app needs from a model goes through here."""

from dataclasses import dataclass
from typing import Protocol

from pydantic import BaseModel, Field

from app.domain.interview import InterviewConfig, PlanStep, Turn
from app.domain.rubric import Grade
from app.domain.scoring import WeakTopic


class LLMError(Exception):
    """The provider failed (network, auth, refusal, or output that never validated)."""


class GeneratedQuestion(BaseModel):
    question: str = Field(description="The single interview question, ready to be read aloud.")
    key_points: list[str] = Field(
        description="3-5 short key points a strong answer should cover (hidden from the candidate)."
    )


class StudyItem(BaseModel):
    topic: str
    advice: str = Field(description="2-3 sentences: what to study and how to practise it.")


class StudyPlan(BaseModel):
    items: list[StudyItem]


@dataclass
class QuestionRequest:
    config: InterviewConfig
    plan: PlanStep
    history: list[Turn]


@dataclass
class GradeRequest:
    config: InterviewConfig
    turn: Turn  # has question, key_points, answer


@dataclass
class StudyRequest:
    config: InterviewConfig
    weak_topics: list[WeakTopic]


class LLMProvider(Protocol):
    name: str

    def generate_question(self, req: QuestionRequest) -> GeneratedQuestion: ...

    def grade_answer(self, req: GradeRequest) -> Grade: ...

    def study_plan(self, req: StudyRequest) -> StudyPlan: ...
