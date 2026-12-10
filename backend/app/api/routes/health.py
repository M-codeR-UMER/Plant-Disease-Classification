"""Health check route."""

from __future__ import annotations

import torch
from fastapi import APIRouter, Request

from app.schemas.prediction import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(request: Request) -> HealthResponse:
    model_service = request.app.state.model_service
    return HealthResponse(
        status="ok" if model_service.is_loaded else "degraded",
        model_loaded=model_service.is_loaded,
        leaf_detector_loaded=model_service.leaf_detector_loaded,
        open_set_enabled=model_service.open_set_enabled,
        active_version=model_service.active_version,
        device=str(model_service.device),
        cuda_available=torch.cuda.is_available(),
        num_classes=len(model_service.class_names),
    )
