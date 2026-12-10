"""Model information route."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from app.schemas.prediction import ModelInfoResponse

router = APIRouter(prefix="/api", tags=["Model"])


@router.get("/model-info", response_model=ModelInfoResponse)
async def get_model_info(request: Request) -> ModelInfoResponse:
    model_service = request.app.state.model_service
    if not model_service.model_config:
        raise HTTPException(status_code=503, detail="Model metadata is not loaded.")

    cfg = model_service.model_config
    return ModelInfoResponse(
        model_name=str(cfg.get("model_name", "PlantDiseaseCNN")),
        version=str(cfg.get("version", "1.0.0")),
        architecture_type=str(cfg.get("architecture_type", "custom_cnn_from_scratch")),
        pretrained=bool(cfg.get("pretrained", False)),
        num_classes=int(cfg.get("num_classes", len(model_service.class_names))),
        in_channels=int(cfg.get("in_channels", 3)),
        image_size=int(cfg.get("image_size", 160)),
        total_parameters=cfg.get("total_parameters"),
        open_set_enabled=model_service.open_set_enabled,
        available_versions=model_service.available_versions,
        class_names=model_service.class_names,
    )
