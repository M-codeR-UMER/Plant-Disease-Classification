"""Shared preprocessing constants and class-mapping helpers.

Keeps image size, normalization statistics, and class-to-index ordering
consistent between Kaggle training, evaluation, and FastAPI inference.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Tuple

IMAGE_SIZE: int = 160
NUM_CLASSES: int = 38
NORM_MEAN: Tuple[float, float, float] = (0.5, 0.5, 0.5)
NORM_STD: Tuple[float, float, float] = (0.5, 0.5, 0.5)


def get_eval_transform_spec() -> Dict[str, object]:
    """Return deterministic evaluation/inference preprocessing specification."""
    return {
        "image_size": IMAGE_SIZE,
        "color_mode": "RGB",
        "resize_interpolation": "bilinear",
        "normalize_mean": list(NORM_MEAN),
        "normalize_std": list(NORM_STD),
    }


def load_class_names(json_path: str | Path) -> List[str]:
    """Load the ordered list of class names from class_names.json."""
    path = Path(json_path)
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if isinstance(data, dict) and "class_names" in data:
        classes = data["class_names"]
    elif isinstance(data, list):
        classes = data
    else:
        raise ValueError(f"Unsupported class_names.json structure in {path}")
    if len(classes) != NUM_CLASSES:
        raise ValueError(f"Expected {NUM_CLASSES} classes, found {len(classes)}")
    return list(classes)
