"""Application service: orchestrates domain + LLM provider + persistence."""

from collections import defaultdict
from datetime import UTC, datetime

from sqlmodel import Session, col, select

from app.domain.interview import Interview, InterviewConfig, Phase, QuestionKind, Turn
from app.domain.rubric import Grade
from app.domain.scoring import Report, build_report
from app.domain.topics import Topic
from app.llm.base import (
    GradeRequest,
    LLMProvider,
    QuestionRequest,
    StudyRequest,
)
from app.models import SessionRow, TurnRow
from app.schemas import (
    AnswerResult,
    History,
    SessionCreate,
    SessionSummary,
    SessionView,
    TopicPoint,
    TurnView,
)


class NotFoundError(Exception):
    pass


class ConflictError(Exception):
    """Operation not valid in the session's current state."""


def _turn_from_row(r: TurnRow) -> Turn:
    return Turn(
        index=r.index,
        topic=Topic(r.topic),
        kind=QuestionKind(r.kind),
        question=r.question,
        key_points=list(r.key_points or []),
        answer=r.answer,
        answer_mode=r.answer_mode,
        grade=Grade.model_validate(r.grade) if r.grade else None,
    )


def _turn_view(t: Turn) -> TurnView:
    return TurnView(
        index=t.index,
        topic=t.topic,
        kind=t.kind,
        question=t.question,
        answer=t.answer,
        answer_mode=t.answer_mode,
        grade=t.grade,
        percent=t.grade.percent if t.grade else None,
    )


class InterviewService:
    def __init__(self, db: Session, provider: LLMProvider):
        self.db = db
        self.provider = provider

    # ---- loading -------------------------------------------------------------------------
    def _row(self, session_id: str) -> SessionRow:
        row = self.db.get(SessionRow, session_id)
        if row is None:
            raise NotFoundError(session_id)
        return row

    def _turn_rows(self, session_id: str) -> list[TurnRow]:
        stmt = select(TurnRow).where(TurnRow.session_id == session_id).order_by(col(TurnRow.index))
        return list(self.db.exec(stmt))

    def _load(self, session_id: str) -> tuple[SessionRow, Interview, list[TurnRow]]:
        row = self._row(session_id)
        rows = self._turn_rows(session_id)
        interview = Interview(
            InterviewConfig.model_validate(row.config),
            [_turn_from_row(r) for r in rows],
            finished=row.status == "completed",
        )
        return row, interview, rows

    # ---- views ---------------------------------------------------------------------------
    def _view(self, row: SessionRow, interview: Interview) -> SessionView:
        cfg = interview.config
        current = interview.current
        return SessionView(
            id=row.id,
            created_at=row.created_at,
            completed_at=row.completed_at,
            status=row.status,
            role=cfg.role,
            level=cfg.level,
            language=cfg.language,
            topics=cfg.rotation,
            num_questions=cfg.num_questions,
            cv_mode=cfg.cv_mode,
            answered=len(interview.answered_turns),
            current=_turn_view(current) if current else None,
            turns=[_turn_view(t) for t in interview.turns],
            overall_percent=row.overall_percent,
            report=Report.model_validate(row.report) if row.report else None,
        )

    def get(self, session_id: str) -> SessionView:
        row, interview, _ = self._load(session_id)
        return self._view(row, interview)

    # ---- commands ------------------------------------------------------------------------
    def create(self, payload: SessionCreate) -> SessionView:
        config = payload.to_config()
        interview = Interview(config)
        # Generate the first question BEFORE persisting, so a provider failure leaves no orphan.
        plan = interview.next_plan()
        generated = self.provider.generate_question(QuestionRequest(config, plan, []))
        turn = interview.add_question(plan, generated.question, generated.key_points)
        row = SessionRow(config=config.model_dump(mode="json"))
        self.db.add(row)
        self.db.add(self._new_turn_row(row.id, turn))
        self.db.commit()
        self.db.refresh(row)
        return self._view(row, interview)

    @staticmethod
    def _new_turn_row(session_id: str, t: Turn) -> TurnRow:
        return TurnRow(
            session_id=session_id,
            index=t.index,
            topic=t.topic.value,
            kind=t.kind.value,
            question=t.question,
            key_points=t.key_points,
        )

    def answer(self, session_id: str, text: str, mode: str) -> AnswerResult:
        row, interview, rows = self._load(session_id)
        if interview.phase != Phase.AWAITING_ANSWER:
            raise ConflictError("session is not waiting for an answer")
        pending = interview.current
        assert pending is not None
        pending.answer = text
        # Grade first: if the provider fails nothing is persisted and the user can retry.
        grade = self.provider.grade_answer(GradeRequest(interview.config, pending))
        pending.answer = None
        graded = interview.record_answer(text, mode, grade)

        turn_row = rows[-1]
        turn_row.answer, turn_row.answer_mode = text, mode
        turn_row.grade = grade.model_dump(mode="json")
        turn_row.percent = grade.percent
        self.db.add(turn_row)

        if interview.phase == Phase.NEEDS_QUESTION:
            plan = interview.next_plan()
            generated = self.provider.generate_question(
                QuestionRequest(interview.config, plan, list(interview.turns))
            )
            nxt = interview.add_question(plan, generated.question, generated.key_points)
            self.db.add(self._new_turn_row(row.id, nxt))
        else:
            self._complete(row, interview)

        self.db.commit()
        self.db.refresh(row)
        return AnswerResult(graded=_turn_view(graded), session=self._view(row, interview))

    def finish(self, session_id: str) -> SessionView:
        row, interview, rows = self._load(session_id)
        if row.status == "completed":
            raise ConflictError("session already completed")
        if not interview.answered_turns:
            raise ConflictError("answer at least one question before finishing")
        if rows and rows[-1].grade is None:
            self.db.delete(rows[-1])
        interview.finish_early()
        self._complete(row, interview)
        self.db.commit()
        self.db.refresh(row)
        return self._view(row, interview)

    def _complete(self, row: SessionRow, interview: Interview) -> None:
        report = build_report(interview.turns)
        if report.weak_topics:
            plan = self.provider.study_plan(StudyRequest(interview.config, report.weak_topics))
            advice = {i.topic: i.advice for i in plan.items}
            for w in report.weak_topics:
                w.study = advice.get(w.topic.value, "")
        row.status = "completed"
        row.completed_at = datetime.now(UTC)
        row.overall_percent = report.overall_percent
        row.report = report.model_dump(mode="json")

    # ---- history -------------------------------------------------------------------------
    def _summary(self, row: SessionRow, answered: int) -> SessionSummary:
        cfg = InterviewConfig.model_validate(row.config)
        return SessionSummary(
            id=row.id,
            created_at=row.created_at,
            status=row.status,
            role=cfg.role,
            level=cfg.level,
            language=cfg.language,
            topics=cfg.rotation,
            cv_mode=cfg.cv_mode,
            num_questions=cfg.num_questions,
            answered=answered,
            overall_percent=row.overall_percent,
        )

    def history(self) -> History:
        rows = list(self.db.exec(select(SessionRow).order_by(col(SessionRow.created_at).desc())))
        answered_by_session: dict[str, int] = defaultdict(int)
        series: dict[str, list[TopicPoint]] = defaultdict(list)
        for row in rows:
            if row.report:
                report = Report.model_validate(row.report)
                answered_by_session[row.id] = report.answered
                for ts in report.by_topic:
                    series[ts.topic.value].append(
                        TopicPoint(session_id=row.id, date=row.created_at, percent=ts.percent)
                    )
        for points in series.values():
            points.sort(key=lambda p: p.date)
        completed = [r.overall_percent for r in rows if r.overall_percent is not None]
        avg = round(sum(completed) / len(completed), 1) if completed else None
        return History(
            sessions=[self._summary(r, answered_by_session[r.id]) for r in rows],
            topic_series=dict(series),
            average_percent=avg,
        )
