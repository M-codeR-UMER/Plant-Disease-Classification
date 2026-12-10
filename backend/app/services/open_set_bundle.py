"""Self-contained backend serving module mirroring src.model.leaf_detector and open_set_bundle.

Works identically whether uvicorn runs from repo root or from backend/ (--app-dir backend).
"""

from __future__ import annotations

from dataclasses import dataclass, field
import io
import json
import logging
import os
from pathlib import Path
from typing import Any, Callable, Dict, List, Literal, Optional, Sequence, Tuple

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError
import torch
import torch.nn.functional as F
from torchvision import transforms

from app.core.config import REPO_ROOT
from app.model.cnn import PlantDiseaseCNN

logger = logging.getLogger(__name__)

MIN_VALID_WEIGHTS_BYTES = 10_000
PredictionStatus = Literal["not_a_leaf", "unrecognized", "accepted"]
RawBoxPrediction = Tuple[Tuple[float, float, float, float], float]
PredictorFn = Callable[[Image.Image, float], Sequence[RawBoxPrediction]]


@dataclass(frozen=True)
class LeafDetection:
    bbox_xyxy: Tuple[float, float, float, float]
    padded_bbox_xyxy: Tuple[int, int, int, int]
    confidence: float
    area_ratio: float
    crop_rgb: Image.Image


def crop_pil_bbox_padded(
    rgb_img: Image.Image,
    bbox_xyxy: Sequence[float],
    padding_ratio: float = 0.08,
) -> Tuple[Image.Image, Tuple[int, int, int, int]]:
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
    """Stage-0 YOLO11x leaf detection gate and padded cropper for FastAPI serving."""

    def __init__(
        self,
        model_path: Optional[Path | str] = None,
        yolo_model: Any = None,
        conf_threshold: float = 0.30,
        min_area_ratio: float = 0.02,
        crop_padding: float = 0.08,
        max_crops: int = 5,
        predictor: Optional[PredictorFn] = None,
        verify_foliage: Optional[bool] = None,
    ) -> None:
        self.model_path = Path(model_path) if model_path is not None else (REPO_ROOT / "yolo11x_leaf.pt")
        self.conf_threshold = float(conf_threshold)
        self.min_area_ratio = float(min_area_ratio)
        self.crop_padding = float(crop_padding)
        self.max_crops = int(max_crops)
        self._custom_predictor = predictor
        self.verify_foliage = (predictor is None) if verify_foliage is None else bool(verify_foliage)
        self._yolo_model = yolo_model
        self.is_loaded: bool = (predictor is not None) or (yolo_model is not None)

    def _run_raw_predictions(self, rgb_img: Image.Image) -> List[RawBoxPrediction]:
        if self._custom_predictor is not None:
            return list(self._custom_predictor(rgb_img, self.conf_threshold))
        if not self.is_loaded or self._yolo_model is None:
            raise RuntimeError("YOLO11x leaf detector is not loaded.")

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
        return [
            ((float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])), float(conf_val))
            for xyxy, conf_val in zip(xyxys, confs)
        ]

    def detect_and_crop(self, pil_img: Image.Image) -> List[LeafDetection]:
        w, h = pil_img.size
        if w <= 0 or h <= 0:
            raise ValueError(f"Invalid image dimensions: {pil_img.size}")

        rgb_img = pil_img.convert("RGB")
        img_area = float(w * h)
        raw_boxes = self._run_raw_predictions(rgb_img)

        valid: List[Tuple[Tuple[float, float, float, float], float, float]] = []
        for (x1, y1, x2, y2), conf_val in raw_boxes:
            cx1 = max(0.0, min(float(w), float(x1)))
            cy1 = max(0.0, min(float(h), float(y1)))
            cx2 = max(0.0, min(float(w), float(x2)))
            cy2 = max(0.0, min(float(h), float(y2)))
            area_ratio = (max(0.0, cx2 - cx1) * max(0.0, cy2 - cy1)) / img_area
            if conf_val >= self.conf_threshold and area_ratio >= self.min_area_ratio:
                valid.append(
                    (
                        (round(cx1, 2), round(cy1, 2), round(cx2, 2), round(cy2, 2)),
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


def parse_class_label(raw_class_name: str) -> Tuple[str, str, bool]:
    if "___" in raw_class_name:
        plant_raw, disease_raw = raw_class_name.split("___", 1)
    else:
        plant_raw, disease_raw = raw_class_name, "Unknown"
    plant = plant_raw.replace("_", " ").replace(",", ", ").replace("  ", " ").strip()
    disease = disease_raw.replace("_", " ").strip()
    is_healthy = disease.lower() == "healthy"
    if is_healthy:
        disease = "Healthy"
    return plant, disease, is_healthy


def validate_pil_image(pil_img: Image.Image) -> Image.Image:
    if pil_img is None:
        raise ValueError("Input image is None.")
    w, h = pil_img.size
    if w < 8 or h < 8:
        raise ValueError(f"Image dimensions too small for inference: {w}x{h}")
    return pil_img.convert("RGB")


def validate_image_bytes(raw_bytes: bytes) -> Image.Image:
    if not raw_bytes:
        raise ValueError("Uploaded image file is empty.")
    try:
        with Image.open(io.BytesIO(raw_bytes)) as probe:
            probe.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            return validate_pil_image(img)
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError(f"Invalid or corrupted image file: {exc}") from exc


def compute_rule_margin(
    osr_score: np.ndarray,
    max_prob: np.ndarray,
    pred_cos: np.ndarray,
    th_osr: float,
    th_prob: float,
    th_cos: float,
) -> np.ndarray:
    eps = 1e-6
    m_osr = (np.asarray(osr_score, dtype=np.float64) - th_osr) / max(eps, 1.0 - th_osr)
    m_prob = (np.asarray(max_prob, dtype=np.float64) - th_prob) / max(eps, 1.0 - th_prob)
    m_cos = (np.asarray(pred_cos, dtype=np.float64) - th_cos) / max(eps, 1.0 - th_cos)
    return np.minimum(np.minimum(m_osr, m_prob), m_cos)


@dataclass(frozen=True)
class TopClassScore:
    class_name: str
    plant: str
    disease: str
    is_healthy: bool
    confidence: float


@dataclass
class OpenSetPrediction:
    status: PredictionStatus
    is_leaf_detected: bool
    is_known: bool
    predicted_class: str
    plant: Optional[str] = None
    disease: Optional[str] = None
    is_healthy: Optional[bool] = None
    confidence: float = 0.0
    osr_score: Optional[float] = None
    cosine_similarity: Optional[float] = None
    energy_score: Optional[float] = None
    decision_margin: Optional[float] = None
    top_3: List[TopClassScore] = field(default_factory=list)
    leaf_bbox: Optional[List[float]] = None
    leaf_confidence: Optional[float] = None
    num_leaves_evaluated: int = 0
    selected_crop_rgb: Optional[Image.Image] = field(default=None, repr=False)


class OpenSetModelBundle:
    """Schema-validated float32 Open-Set serving bundle for FastAPI."""

    def __init__(
        self,
        model: PlantDiseaseCNN,
        class_names: List[str],
        model_config: Dict[str, Any],
        ood_calibration: Dict[str, Any],
        device: Optional[torch.device] = None,
        allow_synthetic_ood: bool = False,
    ) -> None:
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.class_names = list(class_names)
        self.model_config = dict(model_config)
        self.ood_calibration = dict(ood_calibration)

        num_classes = int(self.model_config.get("num_classes", 38))
        if len(self.class_names) != num_classes or num_classes <= 0:
            raise ValueError(f"Expected {num_classes} class names, got {len(self.class_names)}")

        self.is_synthetic_ood_fallback = bool(
            self.ood_calibration.get("is_synthetic_ood_fallback", False)
        )
        if self.is_synthetic_ood_fallback:
            if not allow_synthetic_ood:
                raise RuntimeError(
                    "Refusing to load non-production synthetic OOD fallback calibration in production."
                )
            logger.warning("Loaded NON-PRODUCTION synthetic OOD fallback calibration.")

        self.temperature = float(self.ood_calibration.get("temperature", 0.0))
        if not np.isfinite(self.temperature) or self.temperature <= 0.0:
            raise ValueError(f"Invalid temperature: {self.temperature}")

        self.energy_low = float(self.ood_calibration.get("energy_low", 0.0))
        self.energy_high = float(self.ood_calibration.get("energy_high", 0.0))
        if not (np.isfinite(self.energy_low) and np.isfinite(self.energy_high)) or (
            self.energy_high <= self.energy_low
        ):
            raise ValueError("Invalid energy bounds in ood_calibration.json")

        weights_cfg = self.ood_calibration.get("weights", {})
        self.w_prob = float(weights_cfg.get("calibrated_prob", 0.45))
        self.w_cos = float(weights_cfg.get("cosine_similarity", 0.40))
        self.w_energy = float(weights_cfg.get("normalized_energy", 0.15))

        thresholds_cfg = self.ood_calibration.get("thresholds", {})
        self.osr_threshold = float(thresholds_cfg.get("osr_threshold", -1.0))
        self.min_calibrated_prob = float(thresholds_cfg.get("min_calibrated_prob", -1.0))
        self.min_cosine_similarity = float(thresholds_cfg.get("min_cosine_similarity", -2.0))
        if not (0.0 <= self.osr_threshold <= 1.0):
            raise ValueError(f"Invalid osr_threshold: {self.osr_threshold}")
        if not (0.0 <= self.min_calibrated_prob <= 1.0):
            raise ValueError(f"Invalid min_calibrated_prob: {self.min_calibrated_prob}")
        if not (-1.0 <= self.min_cosine_similarity <= 1.0):
            raise ValueError(f"Invalid min_cosine_similarity: {self.min_cosine_similarity}")

        centroids_arr = np.asarray(self.ood_calibration.get("class_centroids"), dtype=np.float32)
        hidden_dim = int(self.model_config.get("classifier_hidden_dim", 256))
        if centroids_arr.shape != (num_classes, hidden_dim) or not np.all(np.isfinite(centroids_arr)):
            raise ValueError(f"Invalid class_centroids shape or values: {centroids_arr.shape}")
        if np.any(np.linalg.norm(centroids_arr, axis=1) < 1e-4):
            raise ValueError("class_centroids contains near-zero prototype vectors.")

        self.class_centroids = F.normalize(
            torch.tensor(centroids_arr, dtype=torch.float32, device=self.device), p=2, dim=1
        )

        image_size = int(self.model_config.get("image_size", 160))
        norm_mean = tuple(float(v) for v in self.model_config.get("normalize_mean", [0.5, 0.5, 0.5]))
        norm_std = tuple(float(v) for v in self.model_config.get("normalize_std", [0.5, 0.5, 0.5]))
        self.transform = transforms.Compose(
            [
                transforms.Resize((image_size, image_size)),
                transforms.ToTensor(),
                transforms.Normalize(mean=norm_mean, std=norm_std),
            ]
        )

        self.model = model.to(self.device, dtype=torch.float32)
        self.model.eval()

    def predict_crops(
        self,
        crops: Sequence[Image.Image],
        detections: Optional[Sequence[LeafDetection]] = None,
    ) -> OpenSetPrediction:
        tensors: List[torch.Tensor] = []
        rgb_crops: List[Image.Image] = []
        for crop in crops:
            rgb = validate_pil_image(crop)
            t = self.transform(rgb).to(dtype=torch.float32)
            if not torch.isfinite(t).all():
                raise ValueError("Non-finite image tensor values encountered.")
            tensors.append(t)
            rgb_crops.append(rgb)

        batch = torch.stack(tensors, dim=0).to(self.device, dtype=torch.float32)
        self.model.eval()
        with torch.inference_mode(), torch.amp.autocast("cuda", enabled=False):
            feats_norm, logits = self.model.extract_features_and_logits(batch)
            scaled = logits / self.temperature
            probs = torch.softmax(scaled, dim=1)
            max_probs, pred_idxs = probs.max(dim=1)
            energies = self.temperature * torch.logsumexp(scaled, dim=1)
            cos_all = feats_norm @ self.class_centroids.T
            pred_cos = cos_all[torch.arange(batch.size(0), device=self.device), pred_idxs]
            top_probs_batch, top_idxs_batch = torch.topk(probs, k=min(3, len(self.class_names)), dim=1)

        max_prob_np = max_probs.cpu().numpy()
        energy_np = energies.cpu().numpy()
        pred_cos_np = pred_cos.cpu().numpy()
        pred_idx_np = pred_idxs.cpu().numpy()

        norm_energy_np = np.clip(
            (energy_np - self.energy_low) / max(1e-6, self.energy_high - self.energy_low),
            0.0,
            1.0,
        )
        osr_score_np = (
            self.w_prob * max_prob_np
            + self.w_cos * np.clip(pred_cos_np, 0.0, 1.0)
            + self.w_energy * norm_energy_np
        )
        margins_np = compute_rule_margin(
            osr_score_np,
            max_prob_np,
            pred_cos_np,
            self.osr_threshold,
            self.min_calibrated_prob,
            self.min_cosine_similarity,
        )

        candidates: List[Tuple[int, bool, bool, float, float]] = []
        for idx in range(len(rgb_crops)):
            cls_name = self.class_names[int(pred_idx_np[idx])]
            _, _, is_healthy = parse_class_label(cls_name)
            is_known = bool(margins_np[idx] >= 0.0)
            candidates.append(
                (idx, is_known, not is_healthy, float(max_prob_np[idx]), float(margins_np[idx]))
            )

        accepted = [c for c in candidates if c[1]]
        if accepted:
            accepted.sort(key=lambda item: (item[2], item[3], item[4]), reverse=True)
            best_idx = accepted[0][0]
            best_is_known = True
        else:
            candidates.sort(key=lambda item: (item[4], item[3]), reverse=True)
            best_idx = candidates[0][0]
            best_is_known = False

        top_3: List[TopClassScore] = []
        for p_val, cls_idx in zip(
            top_probs_batch[best_idx].cpu().tolist(),
            top_idxs_batch[best_idx].cpu().tolist(),
        ):
            c_name = self.class_names[int(cls_idx)]
            plant, disease, is_healthy = parse_class_label(c_name)
            top_3.append(
                TopClassScore(
                    class_name=c_name,
                    plant=plant,
                    disease=disease,
                    is_healthy=is_healthy,
                    confidence=round(float(p_val), 6),
                )
            )

        det = detections[best_idx] if detections and best_idx < len(detections) else None
        bbox_list = list(det.bbox_xyxy) if det is not None else None
        det_conf = det.confidence if det is not None else None

        if best_is_known:
            top1 = top_3[0]
            return OpenSetPrediction(
                status="accepted",
                is_leaf_detected=True,
                is_known=True,
                predicted_class=top1.class_name,
                plant=top1.plant,
                disease=top1.disease,
                is_healthy=top1.is_healthy,
                confidence=round(float(max_prob_np[best_idx]), 6),
                osr_score=round(float(osr_score_np[best_idx]), 6),
                cosine_similarity=round(float(pred_cos_np[best_idx]), 6),
                energy_score=round(float(energy_np[best_idx]), 6),
                decision_margin=round(float(margins_np[best_idx]), 6),
                top_3=top_3,
                leaf_bbox=bbox_list,
                leaf_confidence=det_conf,
                num_leaves_evaluated=len(rgb_crops),
                selected_crop_rgb=rgb_crops[best_idx],
            )

        return OpenSetPrediction(
            status="unrecognized",
            is_leaf_detected=True,
            is_known=False,
            predicted_class="Unrecognizable_Class",
            plant=None,
            disease=None,
            is_healthy=None,
            confidence=round(float(max_prob_np[best_idx]), 6),
            osr_score=round(float(osr_score_np[best_idx]), 6),
            cosine_similarity=round(float(pred_cos_np[best_idx]), 6),
            energy_score=round(float(energy_np[best_idx]), 6),
            decision_margin=round(float(margins_np[best_idx]), 6),
            top_3=top_3,
            leaf_bbox=bbox_list,
            leaf_confidence=det_conf,
            num_leaves_evaluated=len(rgb_crops),
            selected_crop_rgb=rgb_crops[best_idx],
        )


class PlantDiseasePipeline:
    """Two-stage LeafDetector + OpenSetModelBundle pipeline."""

    def __init__(self, leaf_detector: LeafDetector, bundle: OpenSetModelBundle) -> None:
        self.leaf_detector = leaf_detector
        self.bundle = bundle

    def predict_image(self, pil_img: Image.Image) -> OpenSetPrediction:
        rgb_img = validate_pil_image(pil_img)
        detections = self.leaf_detector.detect_and_crop(rgb_img)
        if not detections:
            return OpenSetPrediction(
                status="not_a_leaf",
                is_leaf_detected=False,
                is_known=False,
                predicted_class="Not_A_Leaf",
                num_leaves_evaluated=0,
            )
        return self.bundle.predict_crops([d.crop_rgb for d in detections], detections=detections)

    def predict_bytes(self, raw_bytes: bytes) -> OpenSetPrediction:
        return self.predict_image(validate_image_bytes(raw_bytes))
