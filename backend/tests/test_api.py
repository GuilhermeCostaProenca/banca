import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.db import make_engine
from app.llm.base import LLMError
from app.llm.fake import FakeProvider
from app.main import create_app
from tests.conftest import CV

GOOD = (
    "O GIL permite uma thread por vez. Para I/O uso asyncio, porque libera durante a espera. "
    "Para CPU uso multiprocessing. Primeiro faço profiling para medir, por exemplo com cProfile."
)
BASE = {"role": "backend", "level": "mid", "topics": ["python", "sql"], "num_questions": 3}


def start(client, **over):
    r = client.post("/api/sessions", json={**BASE, **over})
    assert r.status_code == 201, r.text
    return r.json()


def test_health_and_meta(client):
    assert client.get("/api/health").json() == {"status": "ok", "provider": "fake"}
    meta = client.get("/api/meta").json()
    assert {t["id"] for t in meta["topics"]} == {
        "python",
        "apis",
        "sql",
        "system_design",
        "llm",
        "behavioral",
    }
    assert meta["provider"] == "fake"


def test_full_interview_flow(client):
    s = start(client)
    assert s["status"] == "in_progress" and s["current"]["index"] == 0
    assert "key_points" not in s["current"]  # hidden rubric hints never leak
    assert s["current"]["grade"] is None

    sid = s["id"]
    seen_kinds = []
    for _ in range(3):
        res = client.post(f"/api/sessions/{sid}/answers", json={"answer": GOOD, "mode": "voice"})
        assert res.status_code == 200, res.text
        body = res.json()
        assert body["graded"]["grade"]["scores"]["correctness"] >= 0
        assert body["graded"]["answer_mode"] == "voice"
        seen_kinds.append(body["session"]["turns"][-1]["kind"])
        s = body["session"]

    assert s["status"] == "completed" and s["current"] is None
    assert s["answered"] == 3 and len(s["turns"]) == 3
    assert s["report"]["answered"] == 3
    assert 0 <= s["overall_percent"] <= 100
    assert "deepen" in seen_kinds or "opening" in seen_kinds

    # cannot answer a completed session
    assert client.post(f"/api/sessions/{sid}/answers", json={"answer": "x"}).status_code == 409
    assert client.get(f"/api/sessions/{sid}").json()["report"] == s["report"]


def test_weak_answer_is_probed_then_report_lists_weak_topics_with_study_advice(client):
    s = start(client, num_questions=4)
    sid = s["id"]
    res = client.post(f"/api/sessions/{sid}/answers", json={"answer": "não sei"}).json()
    nxt = res["session"]["current"]
    assert nxt["kind"] == "probe" and nxt["topic"] == "python"  # adapts to the weak answer
    for _ in range(3):
        res = client.post(f"/api/sessions/{sid}/answers", json={"answer": "não sei bem"}).json()
    report = res["session"]["report"]
    assert report["weak_topics"], "weak topics expected"
    assert report["weak_topics"][0]["study"]
    assert res["session"]["overall_percent"] < 40


def test_cv_mode_asks_about_candidate_experience(client):
    s = start(client, topics=[], cv_text=CV, language="en", num_questions=3)
    assert s["cv_mode"] is True and s["topics"] == ["cv"]
    assert "85%" in s["current"]["question"]
    assert s["current"]["topic"] == "cv"


def test_validation_errors(client):
    assert client.post("/api/sessions", json={**BASE, "topics": []}).status_code == 422
    assert client.post("/api/sessions", json={**BASE, "topics": ["cv"]}).status_code == 422
    assert client.post("/api/sessions", json={**BASE, "num_questions": 1}).status_code == 422
    assert client.post("/api/sessions", json={**BASE, "cv_text": "too short"}).status_code == 422
    sid = start(client)["id"]
    assert client.post(f"/api/sessions/{sid}/answers", json={"answer": "   "}).status_code == 422
    assert (
        client.post(f"/api/sessions/{sid}/answers", json={"answer": "a", "mode": "x"}).status_code
        == 422
    )
    assert client.get("/api/sessions/nope").status_code == 404


def test_finish_early(client):
    sid = start(client, num_questions=5)["id"]
    assert client.post(f"/api/sessions/{sid}/finish").status_code == 409  # nothing answered
    client.post(f"/api/sessions/{sid}/answers", json={"answer": GOOD})
    done = client.post(f"/api/sessions/{sid}/finish").json()
    assert done["status"] == "completed" and done["answered"] == 1 and len(done["turns"]) == 1
    assert client.post(f"/api/sessions/{sid}/finish").status_code == 409


def test_history_aggregates_topic_series(client):
    assert client.get("/api/history").json() == {
        "sessions": [],
        "topic_series": {},
        "average_percent": None,
    }
    for _ in range(2):
        sid = start(client)["id"]
        for _ in range(3):
            client.post(f"/api/sessions/{sid}/answers", json={"answer": GOOD})
    inprog = start(client)["id"]
    h = client.get("/api/history").json()
    assert len(h["sessions"]) == 3
    by_id = {s["id"]: s for s in h["sessions"]}
    assert by_id[inprog]["status"] == "in_progress" and by_id[inprog]["overall_percent"] is None
    assert len(h["topic_series"]["python"]) == 2
    assert h["average_percent"] is not None


class FailingGrader(FakeProvider):
    def grade_answer(self, req):
        raise LLMError("boom")


def test_provider_failure_returns_502_and_is_atomic():
    app = create_app(
        Settings(llm_provider="fake", database_url="sqlite://"),
        provider=FailingGrader(),
        engine=make_engine("sqlite://"),
    )
    with TestClient(app) as c:
        sid = c.post("/api/sessions", json=BASE).json()["id"]
        r = c.post(f"/api/sessions/{sid}/answers", json={"answer": "algo"})
        assert r.status_code == 502 and "boom" in r.json()["detail"]
        s = c.get(f"/api/sessions/{sid}").json()
        assert s["answered"] == 0 and s["current"]["answer"] is None  # user can retry


@pytest.mark.parametrize("lang,needle", [("en", "GIL"), ("pt-BR", "GIL")])
def test_language_is_respected(client, lang, needle):
    q = start(client, language=lang)["current"]["question"]
    assert needle in q
    assert ("How does" in q) == (lang == "en")
