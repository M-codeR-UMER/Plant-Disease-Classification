"""Stage-0 YOLO11x leaf detection gate and padded bounding-box cropping."""

from __future__ import annotations

from dataclasses import dataclass
import logging
import os
from pathlib import Path
from typing import Any, Callable, List, Optional, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image

logger = logging.getLogger(__name__)

MIN_VALID_WEIGHTS_BYTES = 10_000
RawBoxPrediction = Tuple[Tuple[float, float, float, float], float]
PredictorFn = Callable[[Image.Image, float], Sequence[RawBoxPrediction]]


@dataclass(frozen=True)
class LeafDetection:
    """Single validated and padded leaf detection crop."""

    bbox_xyxy: Tuple[float, float, float, float]
    padded_bbox_xyxy: Tuple[int, int, int, int]
    confidence: float
    area_ratio: float
    crop_rgb: Image.Image


def resolve_default_leaf_model_path(repo_root: Optional[Path] = None) -> Path:
    """Resolve yolo11x_leaf.pt from env or standard project locations."""
    root = repo_root or Path(__file__).resolve().parents[2]
    env_path = os.getenv("LEAF_MODEL_PATH", os.getenv("YOLO_LEAF_MODEL_PATH", "")).strip()
    candidates: List[Path] = []
    if env_path:
        candidates.append(Path(env_path))
    candidates.extend(
        [
            root / "yolo11x_leaf.pt",
            root / "kaggle_leaf_detector_input" / "yolo11x_leaf.pt",
            root / "yolo-plant-leaf-detection" / "yolo11x_leaf.pt",
            root / "artifacts" / "yolo11x_leaf.pt",
            root / "artifacts" / "yolo11_leaf.pt",
        ]
    )
    for path in candidates:
        if path.is_file() and path.stat().st_size > MIN_VALID_WEIGHTS_BYTES:
            return path
    return candidates[0]


def crop_pil_bbox_padded(
    rgb_img: Image.Image,
    bbox_xyxy: Sequence[float],
    padding_ratio: float = 0.08,
) -> Tuple[Image.Image, Tuple[int, int, int, int]]:
    """Crop a bounding box from an RGB PIL image with clamped fractional margin padding."""
    w, h = rgb_img.size
    x1, y1, x2, y2 = [float(v) for v in bbox_xyxy[:4]]
    box_w = max(1.0, x2 - x1)
    box_h = max(1.0, y2 - y1)

    pad_x = box_w * max(0.0, padding_ratio)
    pad_y = box_h * max(0.0, padding_ratio)

    cx1 = max(0, min(w - 1, int(round(x1 - pad_x))))
    cy1 = max(0, min(h - 1, int(round(y1 - pad_y))))
    cx2 = max(cx1 + 1, min(w, int(round(x2 + pad_x))))
    cy2 = max(cy1 + 1, min(h, int(round(y2 + pad_y))))

    return rgb_img.crop((cx1, cy1, cx2, cy2)), (cx1, cy1, cx2, cy2)


def is_plausible_leaf_crop(
    crop_rgb: Image.Image,
    min_foliage_ratio: float = 0.10,
    min_texture_std: float = 8.0,
) -> bool:
    """Reject phantom single-class YOLO boxes on flat surfaces, UI screenshots, and random noise."""
    rgb = np.asarray(crop_rgb.convert("RGB"), dtype=np.uint8)
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    if float(gray.std()) < min_texture_std:
        return False

    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    plant_mask = cv2.inRange(
        hsv,
        np.array([6, 18, 18], dtype=np.uint8),
        np.array([104, 255, 255], dtype=np.uint8),
    )
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    coherent_mask = cv2.morphologyEx(plant_mask, cv2.MORPH_OPEN, kernel, iterations=1)
    coherent_ratio = float(np.count_nonzero(coherent_mask)) / float(max(1, coherent_mask.size))
    if coherent_ratio < min_foliage_ratio:
        return False

    lap_std = float(cv2.Laplacian(gray, cv2.CV_64F).std())
    blurred_std = float(cv2.GaussianBlur(gray, (7, 7), 0).std())
    if blurred_std < 4.0 or (lap_std / max(1.0, blurred_std)) > 8.0:
        return False

    return True


class LeafDetector:
    """YOLO11x leaf detector enforcing confidence, area, and botanical plausibility gating."""

    def __init__(
        self,
        model_path: Optional[Path | str] = None,
        conf_threshold: Optional[float] = None,
        min_area_ratio: Optional[float] = None,
        crop_padding: Optional[float] = None,
        max_crops: Optional[int] = None,
        predictor: Optional[PredictorFn] = None,
        verify_foliage: Optional[bool] = None,
        auto_load: bool = True,
    ) -> None:
        self.model_path = Path(model_path) if model_path is not None else resolve_default_leaf_model_path()
        self.conf_threshold = (
            float(conf_threshold)
            if conf_threshold is not None
            else float(os.getenv("LEAF_DET_CONF", "0.30"))
        )
        self.min_area_ratio = (
            float(min_area_ratio)
            if min_area_ratio is not None
            else float(os.getenv("MIN_LEAF_AREA_RATIO", "0.02"))
        )
        self.crop_padding = (
            float(crop_padding)
            if crop_padding is not None
            else float(os.getenv("LEAF_CROP_PADDING", "0.08"))
        )
        self.max_crops = (
            int(max_crops)
            if max_crops is not None
            else int(os.getenv("MAX_LEAF_CROPS", "5"))
        )
        self._custom_predictor = predictor
        self.verify_foliage = (predictor is None) if verify_foliage is None else bool(verify_foliage)
        self._yolo_model: Any = None
        self.is_loaded: bool = predictor is not None

        if predictor is None and auto_load:
            self.load()

    def load(self) -> bool:
        """Load Ultralytics YOLO weights from disk."""
        if self._custom_predictor is not None:
            self.is_loaded = True
            return True
        if not self.model_path.is_file() or self.model_path.stat().st_size <= MIN_VALID_WEIGHTS_BYTES:
            logger.warning("Leaf detector weights not found or invalid at %s", self.model_path)
            self.is_loaded = False
            return False

        from ultralytics import YOLO

        self._yolo_model = YOLO(str(self.model_path))
        self.is_loaded = True
        logger.info("Loaded YOLO11x leaf detector from %s", self.model_path)
        return True

    def _run_raw_predictions(self, rgb_img: Image.Image) -> List[RawBoxPrediction]:
        if self._custom_predictor is not None:
            return list(self._custom_predictor(rgb_img, self.conf_threshold))
        if not self.is_loaded or self._yolo_model is None:
            raise RuntimeError(
                f"LeafDetector is not loaded (expected weights at {self.model_path})."
            )

        results = self._yolo_model.predict(
            source=rgb_img,
            conf=self.conf_threshold,
            verbose=False,
        )
        if not results or results[0].boxes is None or len(results[0].boxes) == 0:
            return []

        boxes = results[0].boxes
        confs = boxes.conf.detach().cpu().tolist()
        xyxys = boxes.xyxy.detach().cpu().tolist()
        out: List[RawBoxPrediction] = []
        for xyxy, conf_val in zip(xyxys, confs):
            coords = (float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3]))
            out.append((coords, float(conf_val)))
        return out

    def detect_and_crop(self, pil_img: Image.Image) -> List[LeafDetection]:
        """Detect valid leaves and return up to max_crops padded RGB leaf crops."""
        if pil_img is None:
            raise ValueError("Input PIL image cannot be None.")
        w, h = pil_img.size
        if w <= 0 or h <= 0:
            raise ValueError(f"Invalid image dimensions: {pil_img.size}")

        rgb_img = pil_img.convert("RGB")
        img_area = float(w * h)
        raw_boxes = self._run_raw_predictions(rgb_img)

        valid: List[Tuple[Tuple[float, float, float, float], float, float]] = []
        for (x1, y1, x2, y2), conf_val in raw_boxes:
            clamped_x1 = max(0.0, min(float(w), float(x1)))
            clamped_y1 = max(0.0, min(float(h), float(y1)))
            clamped_x2 = max(0.0, min(float(w), float(x2)))
            clamped_y2 = max(0.0, min(float(h), float(y2)))
            bw = max(0.0, clamped_x2 - clamped_x1)
            bh = max(0.0, clamped_y2 - clamped_y1)
            area_ratio = (bw * bh) / img_area

            if conf_val >= self.conf_threshold and area_ratio >= self.min_area_ratio:
                valid.append(
                    (
                        (
                            round(clamped_x1, 2),
                            round(clamped_y1, 2),
                            round(clamped_x2, 2),
                            round(clamped_y2, 2),
                        ),
                        round(float(conf_val), 6),
                        round(float(area_ratio), 6),
                    )
                )

        if not valid:
            return []

        valid.sort(key=lambda item: (item[1], item[2]), reverse=True)

        detections: List[LeafDetection] = []
        for bbox_xyxy, conf_val, area_ratio in valid:
            crop_rgb, padded_xyxy = crop_pil_bbox_padded(
                rgb_img, bbox_xyxy, padding_ratio=self.crop_padding
            )
            if self.verify_foliage and not is_plausible_leaf_crop(crop_rgb):
                continue
            detections.append(
                LeafDetection(
                    bbox_xyxy=bbox_xyxy,
                    padded_bbox_xyxy=padded_xyxy,
                    confidence=conf_val,
                    area_ratio=area_ratio,
                    crop_rgb=crop_rgb,
                )
            )
            if len(detections) >= max(1, self.max_crops):
                break
        return detections
