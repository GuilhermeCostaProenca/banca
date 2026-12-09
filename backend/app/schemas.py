"""HTTP-facing request/response models (separate from domain and DB models)."""

from datetime import datetime

from pydantic import BaseModel, Field, field_validator, model_validator

from app.domain.interview import InterviewConfig, QuestionKind
from app.domain.rubric import Grade
from app.domain.scoring import Report
from app.domain.topics import SELECTABLE_TOPICS, Language, Level, Role, Topic

MIN_CV_CHARS = 40


class SessionCreate(BaseModel):
    role: Role
    level: Level
    topics: list[Topic] = Field(default_factory=list)
    language: Language = Language.PT_BR
    num_questions: int = Field(default=6, ge=3, le=15)
    cv_text: str | None = Field(default=None, max_length=12000)

    @field_validator("topics")
    @classmethod
    def _selectable(cls, v: list[Topic]) -> list[Topic]:
        bad = [t for t in v if t not in SELECTABLE_TOPICS]
        if bad:
            raise ValueError(f"topics not selectable: {[t.value for t in bad]}")
        return list(dict.fromkeys(v))

    @model_validator(mode="after")
    def _needs_topic_or_cv(self) -> "SessionCreate":
        cv = (self.cv_text or "").strip()
        if cv and len(cv) < MIN_CV_CHARS:
            raise ValueError(f"cv_text is too short (min {MIN_CV_CHARS} characters)")
        self.cv_text = cv or None
        if not self.topics and not self.cv_text:
            raise ValueError("choose at least one topic or paste your CV")
        return self

    def to_config(self) -> InterviewConfig:
        return InterviewConfig(**self.model_dump())


class AnswerCreate(BaseModel):
    answer: str = Field(min_length=1, max_length=6000)
    mode: str = Field(default="text", pattern="^(text|voice)$")

    @field_validator("answer")
    @classmethod
    def _not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("answer is empty")
        return v


class TurnView(BaseModel):
    index: int
    topic: Topic
    kind: QuestionKind
    question: str
    answer: str | None = None
    answer_mode: str | None = None
    grade: Grade | None = None
    percent: float | None = None


class SessionView(BaseModel):
    id: str
    created_at: datetime
    completed_at: datetime | None
    status: str
    role: Role
    level: Level
    language: Language
    topics: list[Topic]
    num_questions: int
    cv_mode: bool
    answered: int
    current: TurnView | None  # question awaiting an answer
    turns: list[TurnView]  # all turns, including the pending one
    overall_percent: float | None
    report: Report | None


class AnswerResult(BaseModel):
    graded: TurnView
    session: SessionView


class SessionSummary(BaseModel):
    id: str
    created_at: datetime
    status: str
    role: Role
    level: Level
    language: Language
    topics: list[Topic]
    cv_mode: bool
    num_questions: int
    answered: int
    overall_percent: float | None


class TopicPoint(BaseModel):
    session_id: str
    date: datetime
    percent: float


class History(BaseModel):
    sessions: list[SessionSummary]
    topic_series: dict[str, list[TopicPoint]]
    average_percent: float | None


class MetaOption(BaseModel):
    id: str
    labels: dict[str, str]


class Meta(BaseModel):
    roles: list[MetaOption]
    levels: list[MetaOption]
    topics: list[MetaOption]
    languages: list[MetaOption]
    provider: str
    min_cv_chars: int = MIN_CV_CHARS
