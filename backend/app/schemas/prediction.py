"""Pydantic schemas for FastAPI endpoints."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel


class TopPrediction(BaseModel):
    class_name: str
    plant: str
    disease: str
    is_healthy: bool
    confidence: float


class PredictionResponse(BaseModel):
    status: Literal["not_a_leaf", "unrecognized", "accepted"] = "accepted"
    message: Optional[str] = None
    leaf_detected: bool = True
    is_known: Optional[bool] = None
    leaf_confidence: Optional[float] = None
    bounding_box: Optional[List[float]] = None
    num_leaves_evaluated: int = 0
    hsv_mask_applied: bool = False
    masked_leaf_base64: Optional[str] = None

    predicted_class: Optional[str] = None
    plant: Optional[str] = None
    disease: Optional[str] = None
    is_healthy: Optional[bool] = None
    confidence: Optional[float] = None
    osr_score: Optional[float] = None
    cosine_similarity: Optional[float] = None
    energy_score: Optional[float] = None
    decision_margin: Optional[float] = None
    model_version: Optional[str] = None
    top_3: List[TopPrediction] = []
    inference_time_ms: float = 0.0
    filename: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    leaf_detector_loaded: bool = False
    open_set_enabled: bool = False
    active_version: str = "1.0.0"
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
    open_set_enabled: bool = False
    available_versions: List[str] = []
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
