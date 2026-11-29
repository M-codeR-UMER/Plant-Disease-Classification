"""Prediction service wrapping PlantDiseaseCNN inference."""

from __future__ import annotations

import time
from typing import List, Tuple

import torch

from app.schemas.prediction import PredictionResponse, TopPrediction
from app.services.model_service import ModelService
from app.utils.image_processing import (
    build_inference_transform,
    format_class_label,
    validate_and_preprocess_image,
)


class PredictionService:
    """Runs validated image preprocessing and top-k CNN inference."""

    def __init__(self, model_service: ModelService) -> None:
        self.model_service = model_service
        cfg = model_service.model_config
        image_size = int(cfg.get("image_size", 160))
        mean: Tuple[float, float, float] = tuple(cfg.get("normalize_mean", [0.5, 0.5, 0.5]))  # type: ignore[assignment]
        std: Tuple[float, float, float] = tuple(cfg.get("normalize_std", [0.5, 0.5, 0.5]))  # type: ignore[assignment]
        self.transform = build_inference_transform(image_size=image_size, norm_mean=mean, norm_std=std)

    def predict(self, raw_bytes: bytes, filename: str | None = None) -> PredictionResponse:
        if not self.model_service.is_loaded or self.model_service.model is None:
            raise RuntimeError("Model is not loaded yet.")

        tensor = validate_and_preprocess_image(raw_bytes, self.transform)
        tensor = tensor.to(self.model_service.device)

        start = time.perf_counter()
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
            predicted_class=best.class_name,
            plant=best.plant,
            disease=best.disease,
            is_healthy=best.is_healthy,
            confidence=best.confidence,
            top_3=top_3,
            inference_time_ms=round(elapsed_ms, 2),
            filename=filename,
        )
