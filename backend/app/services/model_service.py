"""Model loading, Stage-0 YOLO11x LeafDetector, and OpenSetModelBundle management."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
import torch

from app.core.config import MIN_VALID_WEIGHTS_BYTES, REPO_ROOT, Settings
from app.model.cnn import PlantDiseaseCNN
from app.services.open_set_bundle import LeafDetector, OpenSetModelBundle

logger = logging.getLogger(__name__)


class ModelService:
    """Manages PlantDiseaseCNN (v1 & v2 OpenSetModelBundle) and YOLO11x LeafDetector."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: Optional[PlantDiseaseCNN] = None
        self.class_names: List[str] = []
        self.model_config: Dict[str, Any] = {}
        self.ood_calibration: Optional[Dict[str, Any]] = None
        self.open_set_bundle: Optional[OpenSetModelBundle] = None
        self.is_loaded: bool = False

        # Secondary version registry for live v1.0.0 <-> v2.0.0 switching
        self.version_models: Dict[str, PlantDiseaseCNN] = {}
        self.version_configs: Dict[str, Dict[str, Any]] = {}
        self.version_bundles: Dict[str, OpenSetModelBundle] = {}

        self.leaf_detector: Any = None
        self.leaf_detector_wrapper: Optional[LeafDetector] = None
        self.leaf_detector_loaded: bool = False

    @property
    def active_version(self) -> str:
        return str(self.model_config.get("version", "1.0.0"))

    @property
    def open_set_enabled(self) -> bool:
        return self.open_set_bundle is not None

    @property
    def available_versions(self) -> List[str]:
        return sorted(self.version_models.keys())

    def _download_file_if_needed(self, target_path: Path, download_url: str, label: str) -> bool:
        """Download a model weight file if missing locally (or only a Git LFS pointer) and URL is provided."""
        if target_path.exists() and target_path.stat().st_size > MIN_VALID_WEIGHTS_BYTES:
            return True

        url = download_url.strip()
        if not url:
            return False

        target_path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = target_path.with_suffix(target_path.suffix + ".tmp")
        logger.info("Downloading %s weights from %s", label, url)
        response = requests.get(
            url, stream=True, timeout=self.settings.model_download_timeout
        )
        response.raise_for_status()
        with tmp_path.open("wb") as f:
            for chunk in response.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    f.write(chunk)
        if tmp_path.stat().st_size <= MIN_VALID_WEIGHTS_BYTES:
            tmp_path.unlink(missing_ok=True)
            raise RuntimeError(f"Downloaded {label} weights file is invalid or empty.")
        tmp_path.replace(target_path)
        logger.info(
            "Downloaded %s weights (%d bytes) to %s",
            label,
            target_path.stat().st_size,
            target_path,
        )
        return True

    def _load_leaf_detector(self) -> None:
        """Load YOLO11x leaf detector from local yolo11x_leaf.pt (or download fallback)."""
        if not self.settings.leaf_gate_enabled:
            logger.info("YOLO11x leaf gate disabled via LEAF_GATE_ENABLED.")
            return

        candidate_paths = [
            self.settings.yolo_leaf_model_path,
            REPO_ROOT / "yolo11x_leaf.pt",
            REPO_ROOT / "kaggle_leaf_detector_input" / "yolo11x_leaf.pt",
            REPO_ROOT / "yolo-plant-leaf-detection" / "yolo11x_leaf.pt",
            self.settings.artifacts_dir / "yolo11x_leaf.pt",
            self.settings.artifacts_dir / "yolo11_leaf.pt",
        ]
        yolo_path = next(
            (p for p in candidate_paths if p.exists() and p.stat().st_size > MIN_VALID_WEIGHTS_BYTES),
            REPO_ROOT / "yolo11x_leaf.pt",
        )

        has_weights = yolo_path.exists() and yolo_path.stat().st_size > MIN_VALID_WEIGHTS_BYTES
        if not has_weights:
            try:
                has_weights = self._download_file_if_needed(
                    yolo_path,
                    self.settings.yolo_leaf_download_url,
                    label="YOLO11x leaf detector",
                )
            except Exception as exc:
                logger.warning("Could not auto-download YOLO11x leaf detector: %s", exc)
                has_weights = False

        if not has_weights:
            logger.warning(
                "YOLO11x leaf weights not found at %s; leaf detection gate inactive until weights are placed.",
                yolo_path,
            )
            return

        try:
            from ultralytics import YOLO

            self.leaf_detector = YOLO(str(yolo_path))
            self.leaf_detector_wrapper = LeafDetector(
                model_path=yolo_path,
                yolo_model=self.leaf_detector,
                conf_threshold=self.settings.leaf_conf_threshold,
                min_area_ratio=self.settings.min_leaf_area_ratio,
                crop_padding=self.settings.leaf_crop_padding,
                max_crops=self.settings.max_leaf_crops,
            )
            self.leaf_detector_loaded = True
            logger.info("YOLO11x leaf detector loaded from %s", yolo_path)
        except Exception as exc:
            logger.exception("Failed to load YOLO11x leaf detector: %s", exc)
            self.leaf_detector = None
            self.leaf_detector_wrapper = None
            self.leaf_detector_loaded = False

    def _load_version_from_dir(
        self, art_dir: Path, explicit_weights: Optional[Path] = None
    ) -> Optional[str]:
        class_names_path = art_dir / "class_names.json"
        config_path = art_dir / "model_config.json"
        weights_path = explicit_weights or (art_dir / "best_model.pth")
        if not (class_names_path.is_file() and config_path.is_file() and weights_path.is_file()):
            return None

        class_names = list(json.loads(class_names_path.read_text(encoding="utf-8"))["class_names"])
        cfg = json.loads(config_path.read_text(encoding="utf-8"))
        ver_raw = str(cfg.get("version", "1.0.0"))
        ver_key = ver_raw if ver_raw.startswith("v") else f"v{ver_raw}"

        checkpoint = torch.load(weights_path, map_location=self.device, weights_only=False)
        state_dict = (
            checkpoint["model_state_dict"]
            if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint
            else checkpoint
        )

        num_classes = int(cfg.get("num_classes", len(class_names)))
        in_channels = int(cfg.get("in_channels", 3))
        model = PlantDiseaseCNN(
            num_classes=num_classes,
            in_channels=in_channels,
            dropout_features=float(cfg.get("dropout_features", 0.35)),
            dropout_hidden=float(cfg.get("dropout_hidden", 0.25)),
        )
        model.load_state_dict(state_dict, strict=True)
        model.to(self.device, dtype=torch.float32)
        model.eval()

        image_size = int(cfg.get("image_size", 160))
        with torch.inference_mode(), torch.amp.autocast("cuda", enabled=False):
            dummy = torch.zeros(1, in_channels, image_size, image_size, device=self.device, dtype=torch.float32)
            feat, out = model.extract_features_and_logits(dummy)
            if out.shape != (1, num_classes) or feat.shape[0] != 1:
                raise RuntimeError(f"Unexpected model output shape: {tuple(out.shape)}")

        self.version_models[ver_key] = model
        self.version_configs[ver_key] = cfg

        ood_path = art_dir / "ood_calibration.json"
        if ood_path.is_file() and ood_path.stat().st_size > 0:
            ood_cal = json.loads(ood_path.read_text(encoding="utf-8"))
            # Strict fail-closed in production when is_synthetic_ood_fallback is True
            bundle = OpenSetModelBundle(
                model=model,
                class_names=class_names,
                model_config=cfg,
                ood_calibration=ood_cal,
                device=self.device,
                allow_synthetic_ood=not self.settings.is_production,
            )
            self.version_bundles[ver_key] = bundle

        return ver_key

    def load(self) -> None:
        """Load primary active model (+ Open-Set calibration if present), secondary versions, and YOLO11x gate."""
        class_names_path = self.settings.artifacts_dir / "class_names.json"
        config_path = self.settings.artifacts_dir / "model_config.json"

        with class_names_path.open("r", encoding="utf-8") as f:
            self.class_names = list(json.load(f)["class_names"])
        with config_path.open("r", encoding="utf-8") as f:
            self.model_config = json.load(f)

        weights_path = self.settings.model_weights_path
        if not self._download_file_if_needed(
            weights_path,
            self.settings.model_download_url,
            label="PlantDiseaseCNN",
        ):
            raise FileNotFoundError(
                f"Model weights not found at {weights_path} and MODEL_DOWNLOAD_URL is not set."
            )

        primary_ver = self._load_version_from_dir(
            self.settings.artifacts_dir, explicit_weights=weights_path
        )
        if primary_ver is None:
            raise RuntimeError(f"Failed to load primary model from {self.settings.artifacts_dir}")

        self.model = self.version_models[primary_ver]
        self.open_set_bundle = self.version_bundles.get(primary_ver)
        if self.open_set_bundle is not None:
            self.ood_calibration = self.open_set_bundle.ood_calibration

        # Also register historical v1.0.0 or v2.0.0 sibling directory when available for live switching
        for extra_dir in (REPO_ROOT / "artifacts", REPO_ROOT / "kaggle_output_v2" / "artifacts"):
            if extra_dir.exists() and extra_dir.resolve() != self.settings.artifacts_dir.resolve():
                try:
                    self._load_version_from_dir(extra_dir)
                except Exception as exc:
                    logger.warning("Skipping secondary version dir %s: %s", extra_dir, exc)

        self.is_loaded = True
        logger.info(
            "PlantDiseaseCNN loaded on %s (active=%s, open_set=%s, available=%s)",
            self.device,
            primary_ver,
            self.open_set_enabled,
            self.available_versions,
        )

        self._load_leaf_detector()
