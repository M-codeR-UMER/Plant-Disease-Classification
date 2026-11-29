"""Pydantic schemas for FastAPI endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from pydantic import BaseModel


class TopPrediction(BaseModel):
    class_name: str
    plant: str
    disease: str
    is_healthy: bool
    confidence: float


class PredictionResponse(BaseModel):
    predicted_class: str
    plant: str
    disease: str
    is_healthy: bool
    confidence: float
    top_3: List[TopPrediction]
    inference_time_ms: float
    filename: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    device: str
    cuda_available: bool
    num_classes: int


class ModelInfoResponse(BaseModel):
    model_name: str
    version: str
    architecture_type: str
    pretrained: bool
    num_classes: int
    in_channels: int
    image_size: int
    total_parameters: Optional[int] = None
    class_names: List[str]


class FigureItem(BaseModel):
    filename: str
    title: str
    url: str


class FiguresResponse(BaseModel):
    count: int
    figures: List[FigureItem]


class ResultsResponse(BaseModel):
    metrics: Dict[str, Any]
    training_history: Dict[str, Any]
    classification_report: Dict[str, Any]
    predictions: Dict[str, Any]
    evaluation_summary: Dict[str, Any]
