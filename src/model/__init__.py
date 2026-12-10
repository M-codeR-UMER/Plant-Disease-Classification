"""Custom CNN model, Stage-0 YOLO11x LeafDetector, and Open-Set serving bundle."""

from src.model.cnn import PlantDiseaseCNN, count_parameters, verify_architecture
from src.model.leaf_detector import (
    LeafDetection,
    LeafDetector,
    crop_pil_bbox_padded,
    resolve_default_leaf_model_path,
)
from src.model.open_set_bundle import (
    OpenSetModelBundle,
    OpenSetPrediction,
    PlantDiseasePipeline,
    TopClassScore,
    compute_rule_margin,
    interpolated_fpr_at_tpr,
    parse_class_label,
    validate_image_bytes,
    validate_pil_image,
)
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
    "LeafDetection",
    "LeafDetector",
    "crop_pil_bbox_padded",
    "resolve_default_leaf_model_path",
    "OpenSetModelBundle",
    "OpenSetPrediction",
    "PlantDiseasePipeline",
    "TopClassScore",
    "compute_rule_margin",
    "interpolated_fpr_at_tpr",
    "parse_class_label",
    "validate_image_bytes",
    "validate_pil_image",
    "IMAGE_SIZE",
    "NORM_MEAN",
    "NORM_STD",
    "NUM_CLASSES",
    "get_eval_transform_spec",
    "load_class_names",
]
