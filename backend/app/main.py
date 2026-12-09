from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.engine import Engine

from app.api.routes import register_error_handlers, router
from app.config import Settings
from app.db import init_db, make_engine
from app.llm.base import LLMProvider
from app.llm.factory import build_provider


def create_app(
    settings: Settings | None = None,
    provider: LLMProvider | None = None,
    engine: Engine | None = None,
) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.engine = engine or make_engine(settings.database_url)
        app.state.provider = provider or build_provider(settings)
        init_db(app.state.engine)
        yield

    app = FastAPI(title="Banca API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(router)
    return app


app = create_app()
