import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.db import make_engine
from app.domain.interview import InterviewConfig
from app.domain.rubric import Grade
from app.domain.topics import Language, Level, Role, Topic
from app.llm.fake import FakeProvider
from app.main import create_app

CV = (
    "Ana Souza - Backend Engineer\n"
    "- Reduced p95 latency of the checkout API by 85% by introducing a Redis cache layer.\n"
    "- Designed an event-driven pipeline processing 2M messages/day on Kafka.\n"
)


def make_grade(c=3, d=3, cl=3, co=3, missing=None) -> Grade:
    return Grade.model_validate(
        {
            "scores": {"correctness": c, "depth": d, "clarity": cl, "communication": co},
            "justification": "ok",
            "missing": missing or [],
            "model_answer": "model",
        }
    )


def make_config(**kw) -> InterviewConfig:
    base = {
        "role": Role.BACKEND,
        "level": Level.MID,
        "topics": [Topic.PYTHON, Topic.SQL],
        "language": Language.PT_BR,
        "num_questions": 4,
    }
    return InterviewConfig(**{**base, **kw})


@pytest.fixture
def provider():
    return FakeProvider()


@pytest.fixture
def client(provider):
    app = create_app(
        Settings(llm_provider="fake", database_url="sqlite://"),
        provider=provider,
        engine=make_engine("sqlite://"),
    )
    with TestClient(app) as c:
        yield c
