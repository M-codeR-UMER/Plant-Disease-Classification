"""Model loading, optional remote weight download, and artifact management."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
import torch

from app.core.config import Settings
from app.model.cnn import PlantDiseaseCNN

logger = logging.getLogger(__name__)


class ModelService:
    """Manages PlantDiseaseCNN and optional YOLO11 leaf detector lifecycles."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: Optional[PlantDiseaseCNN] = None
        self.class_names: List[str] = []
        self.model_config: Dict[str, Any] = {}
        self.is_loaded: bool = False

        self.leaf_detector: Any = None
        self.leaf_detector_loaded: bool = False

    def _download_file_if_needed(self, target_path: Path, download_url: str, label: str) -> bool:
        """Download a model weight file if missing locally and URL is provided."""
        if target_path.exists() and target_path.stat().st_size > 0:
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
        if tmp_path.stat().st_size == 0:
            tmp_path.unlink(missing_ok=True)
            raise RuntimeError(f"Downloaded {label} weights file is empty.")
        tmp_path.replace(target_path)
        logger.info(
            "Downloaded %s weights (%d bytes) to %s",
            label,
            target_path.stat().st_size,
            target_path,
        )
        return True

    def _load_leaf_detector(self) -> None:
        """Load YOLO11 leaf detector when enabled and weights are available."""
        if not self.settings.leaf_gate_enabled:
            logger.info("YOLO11 leaf gate disabled via LEAF_GATE_ENABLED.")
            return

        yolo_path = self.settings.yolo_leaf_model_path
        has_weights = self._download_file_if_needed(
            yolo_path,
            self.settings.yolo_leaf_download_url,
            label="YOLO11 leaf detector",
        )
        if not has_weights:
            logger.warning(
                "YOLO11 leaf weights not found at %s and YOLO_LEAF_DOWNLOAD_URL is unset; "
                "leaf detection gate will be skipped until weights are provided.",
                yolo_path,
            )
            return

        try:
            from ultralytics import YOLO

            self.leaf_detector = YOLO(str(yolo_path))
            self.leaf_detector_loaded = True
            logger.info("YOLO11 leaf detector loaded from %s", yolo_path)
        except Exception as exc:
            logger.exception("Failed to load YOLO11 leaf detector: %s", exc)
            self.leaf_detector = None
            self.leaf_detector_loaded = False

    def load(self) -> None:
        """Load class names, config, custom CNN weights, and optional YOLO11 gate."""
        class_names_path = self.settings.artifacts_dir / "class_names.json"
        config_path = self.settings.artifacts_dir / "model_config.json"

        with class_names_path.open("r", encoding="utf-8") as f:
            class_payload = json.load(f)
        self.class_names = list(class_payload["class_names"])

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

        checkpoint = torch.load(weights_path, map_location=self.device, weights_only=False)
        state_dict = (
            checkpoint["model_state_dict"]
            if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint
            else checkpoint
        )

        num_classes = int(self.model_config.get("num_classes", len(self.class_names)))
        in_channels = int(self.model_config.get("in_channels", 3))
        dropout_features = float(self.model_config.get("dropout_features", 0.35))
        dropout_hidden = float(self.model_config.get("dropout_hidden", 0.25))

        model = PlantDiseaseCNN(
            num_classes=num_classes,
            in_channels=in_channels,
            dropout_features=dropout_features,
            dropout_hidden=dropout_hidden,
        )
        model.load_state_dict(state_dict, strict=True)
        model.to(self.device)
        model.eval()

        # Verify dummy forward pass before marking ready
        image_size = int(self.model_config.get("image_size", 160))
        with torch.inference_mode():
            dummy = torch.zeros(1, in_channels, image_size, image_size, device=self.device)
            out = model(dummy)
            if out.shape != (1, num_classes):
                raise RuntimeError(f"Unexpected model output shape: {tuple(out.shape)}")

        self.model = model
        self.is_loaded = True
        logger.info("PlantDiseaseCNN loaded on %s (%d classes)", self.device, num_classes)

        self._load_leaf_detector()
