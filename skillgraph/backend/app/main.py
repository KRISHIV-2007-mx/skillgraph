from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db import LocalStore, get_store
from app.routers import analysis, analytics, careers, local_auth, profile, resume, roadmap


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if not settings.use_firebase:
        store = get_store()
        if isinstance(store, LocalStore) and not store.list_all_users():
            from scripts.seed_demo import seed_local_demo

            seed_local_demo()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="SkillGraph API",
        version="1.0.0",
        description="AI-Powered Career & Skill Gap Analyzer",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        if isinstance(exc.detail, dict) and "error" in exc.detail:
            return JSONResponse(status_code=exc.status_code, content=exc.detail)
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": "http_error", "message": str(exc.detail)}},
        )

    @app.get("/health")
    def health() -> dict[str, str]:
        return {
            "status": "ok",
            "mode": "firebase" if settings.use_firebase else "local",
        }

    app.include_router(profile.router)
    app.include_router(resume.router)
    app.include_router(careers.router)
    app.include_router(analysis.router)
    app.include_router(roadmap.router)
    app.include_router(analytics.router)
    app.include_router(local_auth.router)

    return app


app = create_app()
