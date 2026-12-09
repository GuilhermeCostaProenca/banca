from collections.abc import Iterator
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session

from app.domain.topics import (
    LEVEL_LABELS,
    ROLE_LABELS,
    SELECTABLE_TOPICS,
    TOPIC_LABELS,
    Language,
)
from app.llm.base import LLMError
from app.schemas import (
    AnswerCreate,
    AnswerResult,
    History,
    Meta,
    MetaOption,
    SessionCreate,
    SessionView,
)
from app.service import ConflictError, InterviewService, NotFoundError

router = APIRouter(prefix="/api")


def get_db(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine) as session:
        yield session


def get_service(request: Request, db: Annotated[Session, Depends(get_db)]) -> InterviewService:
    return InterviewService(db, request.app.state.provider)


Service = Annotated[InterviewService, Depends(get_service)]


@router.get("/health")
def health(request: Request) -> dict:
    return {"status": "ok", "provider": request.app.state.provider.name}


@router.get("/meta", response_model=Meta)
def meta(request: Request) -> Meta:
    return Meta(
        roles=[MetaOption(id=r.value, labels=v) for r, v in ROLE_LABELS.items()],
        levels=[MetaOption(id=r.value, labels=v) for r, v in LEVEL_LABELS.items()],
        topics=[MetaOption(id=t.value, labels=TOPIC_LABELS[t]) for t in SELECTABLE_TOPICS],
        languages=[
            MetaOption(
                id=Language.PT_BR.value, labels={"pt-BR": "Português (BR)", "en": "Portuguese (BR)"}
            ),
            MetaOption(id=Language.EN.value, labels={"pt-BR": "Inglês", "en": "English"}),
        ],
        provider=request.app.state.provider.name,
    )


@router.post("/sessions", response_model=SessionView, status_code=201)
def create_session(payload: SessionCreate, svc: Service) -> SessionView:
    return svc.create(payload)


@router.get("/sessions/{session_id}", response_model=SessionView)
def get_session(session_id: str, svc: Service) -> SessionView:
    return svc.get(session_id)


@router.post("/sessions/{session_id}/answers", response_model=AnswerResult)
def submit_answer(session_id: str, payload: AnswerCreate, svc: Service) -> AnswerResult:
    return svc.answer(session_id, payload.answer, payload.mode)


@router.post("/sessions/{session_id}/finish", response_model=SessionView)
def finish_session(session_id: str, svc: Service) -> SessionView:
    return svc.finish(session_id)


@router.get("/history", response_model=History)
def history(svc: Service) -> History:
    return svc.history()


def register_error_handlers(app) -> None:
    @app.exception_handler(NotFoundError)
    async def _nf(_: Request, exc: NotFoundError):
        from fastapi.responses import JSONResponse

        return JSONResponse(status_code=404, content={"detail": "Session not found"})

    @app.exception_handler(ConflictError)
    async def _conflict(_: Request, exc: ConflictError):
        from fastapi.responses import JSONResponse

        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(LLMError)
    async def _llm(_: Request, exc: LLMError):
        from fastapi.responses import JSONResponse

        return JSONResponse(
            status_code=502, content={"detail": f"The interviewer model failed: {exc}"}
        )


__all__ = ["router", "register_error_handlers", "HTTPException"]
