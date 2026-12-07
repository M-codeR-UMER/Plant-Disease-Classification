"""Gated inference pipeline: YOLO11 leaf gate -> crop & HSV mask -> PlantDiseaseCNN."""

from __future__ import annotations

import time
from typing import List, Optional, Tuple

import torch

from app.schemas.prediction import PredictionResponse, TopPrediction
from app.services.model_service import ModelService
from app.utils.image_processing import build_inference_transform, format_class_label
from app.utils.leaf_segmentation import (
    apply_hsv_leaf_mask,
    bgr_to_pil_rgb,
    crop_leaf_bbox,
    decode_image_bytes_to_bgr,
    encode_bgr_to_base64_jpeg,
)


class InferenceService:
    """Runs the 3-stage gated leaf disease inference pipeline."""

    def __init__(self, model_service: ModelService) -> None:
        self.model_service = model_service
        cfg = model_service.model_config
        image_size = int(cfg.get("image_size", 160))
        mean: Tuple[float, float, float] = tuple(
            cfg.get("normalize_mean", [0.5, 0.5, 0.5])
        )  # type: ignore[assignment]
        std: Tuple[float, float, float] = tuple(
            cfg.get("normalize_std", [0.5, 0.5, 0.5])
        )  # type: ignore[assignment]
        self.transform = build_inference_transform(
            image_size=image_size, norm_mean=mean, norm_std=std
        )

    def _detect_leaf_bbox(
        self, image_bgr
    ) -> Tuple[bool, Optional[float], Optional[List[float]]]:
        """Run YOLO11 leaf detector; returns (detected, confidence, [x1, y1, x2, y2])."""
        settings = self.model_service.settings
        detector = self.model_service.leaf_detector
        if not settings.leaf_gate_enabled or not self.model_service.leaf_detector_loaded or detector is None:
            return True, None, None

        results = detector.predict(
            source=image_bgr,
            conf=settings.leaf_conf_threshold,
            verbose=False,
        )
        if not results or results[0].boxes is None or len(results[0].boxes) == 0:
            return False, None, None

        boxes = results[0].boxes
        confs = boxes.conf.tolist()
        best_idx = max(range(len(confs)), key=lambda i: confs[i])
        best_conf = float(confs[best_idx])
        if best_conf < settings.leaf_conf_threshold:
            return False, best_conf, None

        xyxy = [round(float(v), 2) for v in boxes.xyxy[best_idx].tolist()]
        return True, round(best_conf, 4), xyxy

    def predict(
        self,
        raw_bytes: bytes,
        filename: str | None = None,
        include_masked: bool = False,
    ) -> PredictionResponse:
        if not self.model_service.is_loaded or self.model_service.model is None:
            raise RuntimeError("Model is not loaded yet.")

        start = time.perf_counter()
        settings = self.model_service.settings

        # Stage 1: Decode uploaded image
        image_bgr = decode_image_bytes_to_bgr(raw_bytes)

        # Stage 2: YOLO11 Leaf Detection Gate (when YOLO weights are loaded)
        leaf_detected, leaf_conf, bbox = self._detect_leaf_bbox(image_bgr)
        if not leaf_detected:
            elapsed_ms = (time.perf_counter() - start) * 1000.0
            return PredictionResponse(
                status="rejected",
                message="No leaf detected. Please upload a clear leaf image.",
                leaf_detected=False,
                leaf_confidence=leaf_conf,
                bounding_box=None,
                hsv_mask_applied=False,
                inference_time_ms=round(elapsed_ms, 2),
                filename=filename,
            )

        # Stage 3: Crop bounding box & apply OpenCV HSV background removal (only when YOLO bbox cropped a leaf)
        working_bgr = crop_leaf_bbox(image_bgr, bbox) if bbox is not None else image_bgr
        hsv_applied = False
        if bbox is not None and settings.hsv_mask_enabled:
            working_bgr, hsv_applied = apply_hsv_leaf_mask(
                working_bgr,
                lower_hsv=settings.hsv_lower,
                upper_hsv=settings.hsv_upper,
                min_foreground_ratio=settings.hsv_min_foreground_ratio,
            )

        masked_b64: Optional[str] = None
        if include_masked:
            masked_b64 = encode_bgr_to_base64_jpeg(working_bgr)

        # Stage 4: Preprocess & classify with custom PlantDiseaseCNN
        pil_rgb = bgr_to_pil_rgb(working_bgr)
        tensor = self.transform(pil_rgb).unsqueeze(0).to(self.model_service.device)

        self.model_service.model.eval()
        with torch.inference_mode():
            logits = self.model_service.model(tensor)
            probs = torch.softmax(logits, dim=1)[0]
            top_probs, top_idxs = torch.topk(probs, k=3)
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        top_3: List[TopPrediction] = []
        for prob, idx in zip(top_probs.tolist(), top_idxs.tolist()):
            cls_name = self.model_service.class_names[idx]
            plant, disease, is_healthy = format_class_label(cls_name)
            top_3.append(
                TopPrediction(
                    class_name=cls_name,
                    plant=plant,
                    disease=disease,
                    is_healthy=is_healthy,
                    confidence=round(float(prob), 6),
                )
            )

        best = top_3[0]
        return PredictionResponse(
            status="accepted",
            message="Leaf classified successfully.",
            leaf_detected=True,
            leaf_confidence=leaf_conf,
            bounding_box=bbox,
            hsv_mask_applied=hsv_applied,
            masked_leaf_base64=masked_b64,
            predicted_class=best.class_name,
            plant=best.plant,
            disease=best.disease,
            is_healthy=best.is_healthy,
            confidence=best.confidence,
            top_3=top_3,
            inference_time_ms=round(elapsed_ms, 2),
            filename=filename,
        )
