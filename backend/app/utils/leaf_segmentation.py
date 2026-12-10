"""OpenCV utilities for leaf bounding-box cropping and HSV background removal."""

from __future__ import annotations

import base64
from typing import Sequence, Tuple

import cv2
import numpy as np
from PIL import Image


def decode_image_bytes_to_bgr(raw_bytes: bytes) -> np.ndarray:
    """Decode uploaded image bytes into an OpenCV BGR array."""
    if not raw_bytes:
        raise ValueError("Uploaded file is empty.")

    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    image_bgr = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if image_bgr is None or image_bgr.size == 0:
        raise ValueError("Invalid or corrupted image file.")
    return image_bgr


def crop_leaf_bbox(
    image_bgr: np.ndarray,
    bbox_xyxy: Sequence[float],
    padding_ratio: float = 0.05,
) -> np.ndarray:
    """Crop the detected leaf bounding box with optional margin padding."""
    h, w = image_bgr.shape[:2]
    x1, y1, x2, y2 = [float(v) for v in bbox_xyxy[:4]]
    box_w = max(1.0, x2 - x1)
    box_h = max(1.0, y2 - y1)

    pad_x = box_w * padding_ratio
    pad_y = box_h * padding_ratio

    cx1 = max(0, int(round(x1 - pad_x)))
    cy1 = max(0, int(round(y1 - pad_y)))
    cx2 = min(w, int(round(x2 + pad_x)))
    cy2 = min(h, int(round(y2 + pad_y)))

    if cx2 <= cx1 or cy2 <= cy1:
        return image_bgr
    return image_bgr[cy1:cy2, cx1:cx2]


def apply_hsv_leaf_mask(
    crop_bgr: np.ndarray,
    lower_hsv: Tuple[int, int, int] = (15, 25, 25),
    upper_hsv: Tuple[int, int, int] = (95, 255, 255),
    min_foreground_ratio: float = 0.15,
) -> Tuple[np.ndarray, bool]:
    """Isolate leaf pixels via HSV thresholding and morphological cleanup.

    Uses a broad leaf hue range (15..95) to preserve yellow/orange/brown disease
    lesions alongside healthy green tissue. If the resulting foreground mask is
    smaller than ``min_foreground_ratio``, falls back to the unmasked crop.
    """
    hsv = cv2.cvtColor(crop_bgr, cv2.COLOR_BGR2HSV)
    lower = np.array(lower_hsv, dtype=np.uint8)
    upper = np.array(upper_hsv, dtype=np.uint8)
    mask = cv2.inRange(hsv, lower, upper)

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)

    # Fill interior holes inside detected leaf outer contours so dark necrotic
    # or white fungal disease lesions inside the leaf blade are never erased.
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    min_contour_area = max(64.0, 0.01 * float(mask.size))
    valid_contours = [c for c in contours if cv2.contourArea(c) >= min_contour_area]
    if valid_contours:
        filled_mask = np.zeros_like(mask)
        cv2.drawContours(filled_mask, valid_contours, -1, 255, thickness=cv2.FILLED)
        mask = filled_mask

    fg_ratio = float(np.count_nonzero(mask)) / float(mask.size or 1)
    if fg_ratio < min_foreground_ratio:
        return crop_bgr, False

    # Fill masked background with neutral mid-grey (128, 128, 128) to avoid harsh black borders
    masked_bgr = np.full_like(crop_bgr, 128)
    masked_bgr[mask > 0] = crop_bgr[mask > 0]
    return masked_bgr, True


def bgr_to_pil_rgb(image_bgr: np.ndarray) -> Image.Image:
    """Convert an OpenCV BGR array to a PIL RGB Image."""
    rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgb)


def encode_bgr_to_base64_jpeg(image_bgr: np.ndarray, quality: int = 85) -> str:
    """Encode an OpenCV BGR array as a data-URI base64 JPEG string."""
    ok, buf = cv2.imencode(
        ".jpg",
        image_bgr,
        [int(cv2.IMWRITE_JPEG_QUALITY), quality],
    )
    if not ok:
        raise ValueError("Failed to encode masked leaf preview.")
    b64 = base64.b64encode(buf.tobytes()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"
