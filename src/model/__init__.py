"""Custom CNN model and shared preprocessing utilities."""

from src.model.cnn import PlantDiseaseCNN, count_parameters, verify_architecture
from src.model.preprocessing import (
    IMAGE_SIZE,
    NORM_MEAN,
    NORM_STD,
    NUM_CLASSES,
    get_eval_transform_spec,
    load_class_names,
)

__all__ = [
    "PlantDiseaseCNN",
    "count_parameters",
    "verify_architecture",
    "IMAGE_SIZE",
    "NORM_MEAN",
    "NORM_STD",
    "NUM_CLASSES",
    "get_eval_transform_spec",
    "load_class_names",
]
