"""Image validation, preprocessing, and class label formatting."""

from __future__ import annotations

import io
from typing import Tuple

import torch
from PIL import Image, UnidentifiedImageError
from torchvision import transforms


def build_inference_transform(
    image_size: int = 160,
    norm_mean: Tuple[float, float, float] = (0.5, 0.5, 0.5),
    norm_std: Tuple[float, float, float] = (0.5, 0.5, 0.5),
) -> transforms.Compose:
    """Return the exact deterministic preprocessing used during validation."""
    return transforms.Compose(
        [
            transforms.Resize((image_size, image_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=norm_mean, std=norm_std),
        ]
    )


def validate_and_preprocess_image(
    raw_bytes: bytes,
    transform: transforms.Compose,
) -> torch.Tensor:
    """Validate image bytes, convert to RGB, and return a (1, C, H, W) tensor."""
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            rgb_img = img.convert("RGB")
            tensor = transform(rgb_img)
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError(f"Invalid or corrupted image file: {exc}") from exc

    return tensor.unsqueeze(0)


def format_class_label(raw_class_name: str) -> Tuple[str, str, bool]:
    """Split 'Plant___Disease' into human-readable (plant, disease, is_healthy)."""
    if "___" in raw_class_name:
        plant_raw, disease_raw = raw_class_name.split("___", 1)
    else:
        plant_raw, disease_raw = raw_class_name, "Unknown"

    plant = plant_raw.replace("_", " ").replace(",", ", ").replace("  ", " ").strip()
    disease = disease_raw.replace("_", " ").strip()
    is_healthy = disease.lower() == "healthy"
    if is_healthy:
        disease = "Healthy"
    return plant, disease, is_healthy
