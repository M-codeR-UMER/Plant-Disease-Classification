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
    """Manages PlantDiseaseCNN lifecycle, weights download, and metadata."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model: Optional[PlantDiseaseCNN] = None
        self.class_names: List[str] = []
        self.model_config: Dict[str, Any] = {}
        self.is_loaded: bool = False

    def _download_weights_if_needed(self, weights_path: Path) -> None:
        if weights_path.exists() and weights_path.stat().st_size > 0:
            return

        url = self.settings.model_download_url.strip()
        if not url:
            raise FileNotFoundError(
                f"Model weights not found at {weights_path} and MODEL_DOWNLOAD_URL is not set."
            )

        weights_path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = weights_path.with_suffix(".pth.tmp")
        logger.info("Downloading model weights from %s", url)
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
            raise RuntimeError("Downloaded model weights file is empty.")
        tmp_path.replace(weights_path)
        logger.info("Downloaded weights (%d bytes) to %s", weights_path.stat().st_size, weights_path)

    def load(self) -> None:
        """Load class names, config, and custom CNN weights once on startup."""
        class_names_path = self.settings.artifacts_dir / "class_names.json"
        config_path = self.settings.artifacts_dir / "model_config.json"

        with class_names_path.open("r", encoding="utf-8") as f:
            class_payload = json.load(f)
        self.class_names = list(class_payload["class_names"])

        with config_path.open("r", encoding="utf-8") as f:
            self.model_config = json.load(f)

        weights_path = self.settings.model_weights_path
        self._download_weights_if_needed(weights_path)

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
