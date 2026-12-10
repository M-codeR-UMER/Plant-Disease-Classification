"""FastAPI application entrypoint for PlantCare AI."""

from __future__ import annotations

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import files, health, model_info, prediction, results
from app.core.config import REPO_ROOT, get_settings
from app.services.inference_service import InferenceService
from app.services.model_service import ModelService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    model_service = ModelService(settings)
    try:
        model_service.load()
    except Exception as exc:
        logger.exception("Failed to load model on startup: %s", exc)
    app.state.settings = settings
    app.state.model_service = model_service
    app.state.inference_service = InferenceService(model_service)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Plant Disease Detection API powered by a Custom PyTorch CNN trained from scratch.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    v1_figures_dir = REPO_ROOT / "results" / "figures"
    if v1_figures_dir.exists():
        app.mount(
            "/static/figures/v1.0.0",
            StaticFiles(directory=str(v1_figures_dir)),
            name="figures_v1",
        )

    v2_figures_dir = (
        REPO_ROOT / "results" / "v2.0.0" / "figures"
        if (REPO_ROOT / "results" / "v2.0.0" / "figures").exists()
        else REPO_ROOT / "kaggle_output_v2" / "results" / "figures"
    )
    if v2_figures_dir.exists():
        app.mount(
            "/static/figures/v2.0.0",
            StaticFiles(directory=str(v2_figures_dir)),
            name="figures_v2",
        )

    figures_dir = settings.results_dir / "figures"
    if figures_dir.exists():
        app.mount(
            "/static/figures",
            StaticFiles(directory=str(figures_dir)),
            name="figures",
        )

    app.mount(
        "/uploads",
        StaticFiles(directory=str(settings.uploads_dir)),
        name="uploads",
    )

    app.include_router(health.router)
    app.include_router(model_info.router)
    app.include_router(prediction.router)
    app.include_router(results.router)
    app.include_router(files.router)

    @app.get("/", tags=["Root"])
    async def root():
        return {
            "name": settings.app_name,
            "version": settings.app_version,
            "status": "running",
            "docs_url": "/docs",
            "health_url": "/health",
        }

    return app


app = create_app()
