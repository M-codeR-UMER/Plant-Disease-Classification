"""Disease prediction route."""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Query, Request, UploadFile

from app.schemas.prediction import PredictionResponse

router = APIRouter(prefix="/api", tags=["Prediction"])


@router.post("/predict", response_model=PredictionResponse)
async def predict_disease(
    request: Request,
    file: UploadFile = File(...),
    include_masked: bool = Query(
        default=False,
        description="When true, includes the cropped & optional HSV-masked leaf preview as base64.",
    ),
    version: str | None = Query(
        default=None,
        description="Optional model version selector (e.g. v1.0.0 or v2.0.0).",
    ),
) -> PredictionResponse:
    settings = request.app.state.settings
    model_service = request.app.state.model_service
    inference_service = request.app.state.inference_service

    if not model_service.is_loaded:
        raise HTTPException(
            status_code=503,
            detail="Model is not loaded yet. Please retry shortly.",
        )

    filename = file.filename or "upload.jpg"
    ext = Path(filename).suffix.lower()
    if ext not in settings.allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed formats: JPG, JPEG, PNG.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum size of {settings.max_upload_size_mb} MB.",
        )

    try:
        return inference_service.predict(
            raw_bytes,
            filename=filename,
            include_masked=include_masked,
            version=version,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Inference failed: {exc}"
        ) from exc
