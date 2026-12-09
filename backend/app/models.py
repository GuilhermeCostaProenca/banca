"""SQLModel tables. Plain SQLAlchemy types only, so switching to Postgres is a URL change."""

from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


def _now() -> datetime:
    return datetime.now(UTC)


class SessionRow(SQLModel, table=True):
    __tablename__ = "interview_session"

    id: str = Field(default_factory=lambda: uuid4().hex, primary_key=True)
    created_at: datetime = Field(default_factory=_now, index=True)
    completed_at: datetime | None = None
    status: str = Field(default="in_progress", index=True)  # in_progress | completed
    config: dict = Field(sa_column=Column(JSON))
    overall_percent: float | None = None
    report: dict | None = Field(default=None, sa_column=Column(JSON))


class TurnRow(SQLModel, table=True):
    __tablename__ = "interview_turn"

    id: int | None = Field(default=None, primary_key=True)
    session_id: str = Field(foreign_key="interview_session.id", index=True)
    index: int
    topic: str
    kind: str
    question: str
    key_points: list = Field(default_factory=list, sa_column=Column(JSON))
    answer: str | None = None
    answer_mode: str | None = None
    grade: dict | None = Field(default=None, sa_column=Column(JSON))
    percent: float | None = None
    created_at: datetime = Field(default_factory=_now)
