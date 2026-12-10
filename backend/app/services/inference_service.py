"""Four-stage gated inference pipeline:
1. YOLO11x Non-Leaf Rejection -> status="not_a_leaf"
2. Clean Padded Multi-Leaf Cropping (up to top 5 boxes; optional HSV preview for UI only)
3. Open-Set 3-Condition Unknown Leaf Rejection -> status="unrecognized"
4. Known 38-Class Disease Classification -> status="accepted"
"""

from __future__ import annotations

import time
from typing import List, Optional, Tuple

import cv2
import numpy as np
from PIL import Image
import torch

from app.schemas.prediction import PredictionResponse, TopPrediction
from app.services.model_service import ModelService
from app.services.open_set_bundle import LeafDetection, validate_image_bytes
from app.utils.image_processing import build_inference_transform, format_class_label
from app.utils.leaf_segmentation import apply_hsv_leaf_mask, encode_bgr_to_base64_jpeg


def _pil_rgb_to_bgr(pil_img: Image.Image) -> np.ndarray:
    rgb_arr = np.asarray(pil_img.convert("RGB"), dtype=np.uint8)
    return cv2.cvtColor(rgb_arr, cv2.COLOR_RGB2BGR)


class InferenceService:
    """Runs the Two-Stage YOLO11x Leaf Gate + PlantDiseaseCNN Open-Set pipeline."""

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

    def _build_optional_preview(
        self, crop_rgb: Image.Image, include_masked: bool
    ) -> Tuple[Optional[str], bool]:
        if not include_masked:
            return None, False
        settings = self.model_service.settings
        crop_bgr = _pil_rgb_to_bgr(crop_rgb)
        hsv_applied = False
        if settings.hsv_mask_enabled:
            crop_bgr, hsv_applied = apply_hsv_leaf_mask(
                crop_bgr,
                lower_hsv=settings.hsv_lower,
                upper_hsv=settings.hsv_upper,
                min_foreground_ratio=settings.hsv_min_foreground_ratio,
            )
        return encode_bgr_to_base64_jpeg(crop_bgr), hsv_applied

    def predict(
        self,
        raw_bytes: bytes,
        filename: str | None = None,
        include_masked: bool = False,
        version: str | None = None,
    ) -> PredictionResponse:
        if not self.model_service.is_loaded or self.model_service.model is None:
            raise RuntimeError("Model is not loaded yet.")

        start = time.perf_counter()
        settings = self.model_service.settings

        # Strict input image validation
        rgb_img = validate_image_bytes(raw_bytes)

        # Resolve requested model version (supports live switching between v1.0.0 and v2.0.0)
        req_ver = version.strip() if version else None
        if req_ver and not req_ver.startswith("v"):
            req_ver = f"v{req_ver}"
        active_ver = (
            req_ver
            if req_ver and req_ver in self.model_service.version_models
            else f"v{self.model_service.active_version.lstrip('v')}"
        )
        selected_model = self.model_service.version_models.get(active_ver, self.model_service.model)
        selected_bundle = self.model_service.version_bundles.get(active_ver)

        # Stage 1 & Stage 2: YOLO11x Non-Leaf Gate + Clean Padded Leaf Crops
        detections: List[LeafDetection] = []
        if settings.leaf_gate_enabled and self.model_service.leaf_detector_loaded and self.model_service.leaf_detector_wrapper is not None:
            detections = self.model_service.leaf_detector_wrapper.detect_and_crop(rgb_img)
            if not detections:
                elapsed_ms = (time.perf_counter() - start) * 1000.0
                return PredictionResponse(
                    status="not_a_leaf",
                    message="No plant leaf detected. Please upload a clear photograph containing a plant leaf.",
                    leaf_detected=False,
                    is_known=False,
                    leaf_confidence=None,
                    bounding_box=None,
                    num_leaves_evaluated=0,
                    hsv_mask_applied=False,
                    predicted_class="Not_A_Leaf",
                    model_version=active_ver,
                    inference_time_ms=round(elapsed_ms, 2),
                    filename=filename,
                )
            crops_for_cnn = [d.crop_rgb for d in detections]
        else:
            crops_for_cnn = [rgb_img]

        # Stage 3 & Stage 4 (v2.0.0 Open-Set Bundle): 3-Condition Unknown Leaf Check + Disease Classification
        if selected_bundle is not None:
            os_pred = selected_bundle.predict_crops(
                crops_for_cnn,
                detections=detections if detections else None,
            )
            preview_crop = os_pred.selected_crop_rgb or crops_for_cnn[0]
            masked_b64, hsv_applied = self._build_optional_preview(preview_crop, include_masked)
            elapsed_ms = (time.perf_counter() - start) * 1000.0

            top_3 = [
                TopPrediction(
                    class_name=item.class_name,
                    plant=item.plant,
                    disease=item.disease,
                    is_healthy=item.is_healthy,
                    confidence=item.confidence,
                )
                for item in os_pred.top_3
            ]

            if os_pred.status == "unrecognized":
                return PredictionResponse(
                    status="unrecognized",
                    message="Leaf detected, but this plant species or condition is outside the 38 trained classes.",
                    leaf_detected=True,
                    is_known=False,
                    leaf_confidence=os_pred.leaf_confidence,
                    bounding_box=os_pred.leaf_bbox,
                    num_leaves_evaluated=os_pred.num_leaves_evaluated,
                    hsv_mask_applied=hsv_applied,
                    masked_leaf_base64=masked_b64,
                    predicted_class="Unrecognizable_Class",
                    plant=None,
                    disease=None,
                    is_healthy=None,
                    confidence=os_pred.confidence,
                    osr_score=os_pred.osr_score,
                    cosine_similarity=os_pred.cosine_similarity,
                    energy_score=os_pred.energy_score,
                    decision_margin=os_pred.decision_margin,
                    model_version=active_ver,
                    top_3=top_3,
                    inference_time_ms=round(elapsed_ms, 2),
                    filename=filename,
                )

            return PredictionResponse(
                status="accepted",
                message="Leaf classified successfully.",
                leaf_detected=True,
                is_known=True,
                leaf_confidence=os_pred.leaf_confidence,
                bounding_box=os_pred.leaf_bbox,
                num_leaves_evaluated=os_pred.num_leaves_evaluated,
                hsv_mask_applied=hsv_applied,
                masked_leaf_base64=masked_b64,
                predicted_class=os_pred.predicted_class,
                plant=os_pred.plant,
                disease=os_pred.disease,
                is_healthy=os_pred.is_healthy,
                confidence=os_pred.confidence,
                osr_score=os_pred.osr_score,
                cosine_similarity=os_pred.cosine_similarity,
                energy_score=os_pred.energy_score,
                decision_margin=os_pred.decision_margin,
                model_version=active_ver,
                top_3=top_3,
                inference_time_ms=round(elapsed_ms, 2),
                filename=filename,
            )

        # Backward-compatible v1.0.0 closed-set path (pure float32 batched over detected leaf crops)
        batch_tensors = torch.stack(
            [self.transform(c).to(dtype=torch.float32) for c in crops_for_cnn], dim=0
        ).to(self.model_service.device, dtype=torch.float32)

        selected_model.eval()
        with torch.inference_mode(), torch.amp.autocast("cuda", enabled=False):
            logits = selected_model(batch_tensors)
            probs_batch = torch.softmax(logits, dim=1)
            max_probs, pred_idxs = probs_batch.max(dim=1)
            top_probs_batch, top_idxs_batch = torch.topk(probs_batch, k=3, dim=1)

        # Select diseased crop first if present, then highest confidence
        best_idx = 0
        best_rank = (-1, -1.0)
        for i in range(len(crops_for_cnn)):
            c_name = self.model_service.class_names[int(pred_idxs[i].item())]
            _, _, is_healthy = format_class_label(c_name)
            rank = (0 if is_healthy else 1, float(max_probs[i].item()))
            if rank > best_rank:
                best_rank = rank
                best_idx = i

        masked_b64, hsv_applied = self._build_optional_preview(crops_for_cnn[best_idx], include_masked)
        elapsed_ms = (time.perf_counter() - start) * 1000.0

        top_3: List[TopPrediction] = []
        for prob, idx in zip(
            top_probs_batch[best_idx].cpu().tolist(),
            top_idxs_batch[best_idx].cpu().tolist(),
        ):
            cls_name = self.model_service.class_names[int(idx)]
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
        det = detections[best_idx] if detections and best_idx < len(detections) else None
        return PredictionResponse(
            status="accepted",
            message="Leaf classified successfully.",
            leaf_detected=True,
            is_known=True,
            leaf_confidence=det.confidence if det is not None else None,
            bounding_box=list(det.bbox_xyxy) if det is not None else None,
            num_leaves_evaluated=len(crops_for_cnn),
            hsv_mask_applied=hsv_applied,
            masked_leaf_base64=masked_b64,
            predicted_class=best.class_name,
            plant=best.plant,
            disease=best.disease,
            is_healthy=best.is_healthy,
            confidence=best.confidence,
            model_version=active_ver,
            top_3=top_3,
            inference_time_ms=round(elapsed_ms, 2),
            filename=filename,
        )
