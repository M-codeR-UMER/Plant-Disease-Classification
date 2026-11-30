"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import BaseModel

REPO_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseModel):
    app_name: str = "PlantCare AI Backend"
    app_version: str = "1.0.0"
    environment: str = os.getenv("ENV", os.getenv("ENVIRONMENT", "development"))

    # Paths (resolved relative to repo/backend root by default)
    artifacts_dir: Path = Path(
        os.getenv("ARTIFACTS_DIR", str(REPO_ROOT / "artifacts"))
    )
    results_dir: Path = Path(
        os.getenv("RESULTS_DIR", str(REPO_ROOT / "results"))
    )
    uploads_dir: Path = Path(
        os.getenv("UPLOADS_DIR", str(BACKEND_ROOT / "uploads"))
    )
    model_weights_path: Path = Path(
        os.getenv("MODEL_WEIGHTS_PATH", str(REPO_ROOT / "artifacts" / "best_model.pth"))
    )
    model_download_url: str = os.getenv("MODEL_DOWNLOAD_URL", "")
    model_download_timeout: int = int(os.getenv("MODEL_DOWNLOAD_TIMEOUT", "120"))

    # Inference constraints
    max_upload_size_mb: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    allowed_extensions: List[str] = [".jpg", ".jpeg", ".png"]

    # CORS (supports FRONTEND_ORIGINS or CORS_ORIGINS + Vercel wildcard regex)
    cors_origins_raw: str = os.getenv(
        "FRONTEND_ORIGINS",
        os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ),
    )
    cors_origin_regex: str = os.getenv(
        "CORS_ORIGIN_REGEX",
        r"https://.*\.vercel\.app",
    )

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip() for o in self.cors_origins_raw.split(",") if o.strip()]
        return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
