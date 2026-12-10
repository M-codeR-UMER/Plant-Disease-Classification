"""Application configuration loaded from environment variables."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import List, Tuple

from pydantic import BaseModel

REPO_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = Path(__file__).resolve().parents[2]
MIN_VALID_WEIGHTS_BYTES = 10_000


def _resolve_default_artifacts_dir() -> Path:
    v2_art = REPO_ROOT / "kaggle_output_v2" / "artifacts"
    if (v2_art / "ood_calibration.json").is_file() and (v2_art / "best_model.pth").is_file():
        return v2_art
    return REPO_ROOT / "artifacts"


def _resolve_default_results_dir() -> Path:
    v2_res = REPO_ROOT / "kaggle_output_v2" / "results"
    v2_art = REPO_ROOT / "kaggle_output_v2" / "artifacts"
    if (v2_art / "ood_calibration.json").is_file() and (v2_res / "metrics.json").is_file():
        return v2_res
    return REPO_ROOT / "results"


def _resolve_default_leaf_weights() -> Path:
    candidates = [
        REPO_ROOT / "yolo11x_leaf.pt",
        REPO_ROOT / "kaggle_leaf_detector_input" / "yolo11x_leaf.pt",
        REPO_ROOT / "yolo-plant-leaf-detection" / "yolo11x_leaf.pt",
        REPO_ROOT / "artifacts" / "yolo11x_leaf.pt",
        REPO_ROOT / "artifacts" / "yolo11_leaf.pt",
    ]
    for path in candidates:
        if path.is_file() and path.stat().st_size > MIN_VALID_WEIGHTS_BYTES:
            return path
    return REPO_ROOT / "yolo11x_leaf.pt"


class Settings(BaseModel):
    app_name: str = "PlantCare AI Backend"
    app_version: str = "2.0.0"
    environment: str = os.getenv("ENV", os.getenv("ENVIRONMENT", "development"))

    # Paths (auto-promotes kaggle_output_v2 once v2 ood_calibration.json is present)
    artifacts_dir: Path = Path(
        os.getenv("ARTIFACTS_DIR", str(_resolve_default_artifacts_dir()))
    )
    results_dir: Path = Path(
        os.getenv("RESULTS_DIR", str(_resolve_default_results_dir()))
    )
    uploads_dir: Path = Path(
        os.getenv("UPLOADS_DIR", str(BACKEND_ROOT / "uploads"))
    )
    model_weights_path: Path = Path(
        os.getenv(
            "MODEL_WEIGHTS_PATH",
            str(_resolve_default_artifacts_dir() / "best_model.pth"),
        )
    )
    model_download_url: str = os.getenv("MODEL_DOWNLOAD_URL", "")
    model_download_timeout: int = int(os.getenv("MODEL_DOWNLOAD_TIMEOUT", "120"))

    # Stage-0 YOLO11x Leaf Detection Gate & Cropping
    leaf_gate_enabled: bool = os.getenv("LEAF_GATE_ENABLED", "true").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    yolo_leaf_model_path: Path = Path(
        os.getenv(
            "LEAF_MODEL_PATH",
            os.getenv("YOLO_LEAF_MODEL_PATH", str(_resolve_default_leaf_weights())),
        )
    )
    yolo_leaf_download_url: str = os.getenv(
        "YOLO_LEAF_DOWNLOAD_URL",
        "https://huggingface.co/pedromiguelsanchez/yolo-plant-leaf-detection/resolve/main/yolo11x_leaf.pt",
    )
    leaf_conf_threshold: float = float(
        os.getenv("LEAF_DET_CONF", os.getenv("LEAF_CONF_THRESHOLD", "0.30"))
    )
    min_leaf_area_ratio: float = float(os.getenv("MIN_LEAF_AREA_RATIO", "0.02"))
    leaf_crop_padding: float = float(os.getenv("LEAF_CROP_PADDING", "0.08"))
    max_leaf_crops: int = int(os.getenv("MAX_LEAF_CROPS", "5"))

    # Optional OpenCV HSV Leaf Masking (preview visualization only by default)
    hsv_mask_enabled: bool = os.getenv("HSV_MASK_ENABLED", "true").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }
    hsv_h_min: int = int(os.getenv("HSV_H_MIN", "15"))
    hsv_h_max: int = int(os.getenv("HSV_H_MAX", "95"))
    hsv_s_min: int = int(os.getenv("HSV_S_MIN", "25"))
    hsv_v_min: int = int(os.getenv("HSV_V_MIN", "25"))
    hsv_min_foreground_ratio: float = float(os.getenv("HSV_MIN_FOREGROUND_RATIO", "0.15"))

    @property
    def hsv_lower(self) -> Tuple[int, int, int]:
        return (self.hsv_h_min, self.hsv_s_min, self.hsv_v_min)

    @property
    def hsv_upper(self) -> Tuple[int, int, int]:
        return (self.hsv_h_max, 255, 255)

    # Inference constraints
    max_upload_size_mb: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    allowed_extensions: List[str] = [".jpg", ".jpeg", ".png"]

    # CORS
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
