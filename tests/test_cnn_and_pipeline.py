"""Verify PlantDiseaseCNN v2.0.0, LeafDetector, OpenSetModelBundle, and PlantDiseasePipeline."""

from __future__ import annotations

import io
from pathlib import Path
import sys
from typing import List, Tuple

import numpy as np
from PIL import Image
import torch
import torch.nn as nn
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.model import (  # noqa: E402
    IMAGE_SIZE,
    NUM_CLASSES,
    LeafDetector,
    OpenSetModelBundle,
    PlantDiseaseCNN,
    PlantDiseasePipeline,
    compute_rule_margin,
    count_parameters,
    interpolated_fpr_at_tpr,
    load_class_names,
    verify_architecture,
)


def _assert_raises(exc_type, substr: str, fn) -> None:
    try:
        fn()
    except exc_type as exc:
        assert substr.lower() in str(exc).lower(), f"Expected '{substr}' in '{exc}'"
        return
    raise AssertionError(f"Expected {exc_type.__name__} containing '{substr}' to be raised.")


def _make_dummy_pil(width: int = 240, height: int = 240, color: Tuple[int, int, int] = (40, 150, 60)) -> Image.Image:
    return Image.new("RGB", (width, height), color=color)


def _make_valid_bundle_inputs(
    is_synthetic: bool = False,
    osr_threshold: float = 0.05,
    min_prob: float = 0.01,
    min_cos: float = -0.95,
):
    classes = load_class_names(ROOT / "artifacts" / "class_names.json")
    torch.manual_seed(7)
    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    model.eval()

    raw_centroids = F.normalize(torch.randn(NUM_CLASSES, 256), p=2, dim=1).tolist()
    cfg = {
        "model_name": "PlantDiseaseCNN",
        "version": "2.0.0",
        "num_classes": NUM_CLASSES,
        "in_channels": 3,
        "image_size": IMAGE_SIZE,
        "normalize_mean": [0.5, 0.5, 0.5],
        "normalize_std": [0.5, 0.5, 0.5],
        "classifier_hidden_dim": 256,
    }
    ood_cal = {
        "version": "2.0.0",
        "is_synthetic_ood_fallback": is_synthetic,
        "temperature": 1.25,
        "energy_low": -5.0,
        "energy_high": 15.0,
        "weights": {
            "calibrated_prob": 0.45,
            "cosine_similarity": 0.40,
            "normalized_energy": 0.15,
        },
        "thresholds": {
            "osr_threshold": osr_threshold,
            "min_calibrated_prob": min_prob,
            "min_cosine_similarity": min_cos,
        },
        "class_centroids": raw_centroids,
    }
    return model, classes, cfg, ood_cal


def test_architecture_shapes() -> None:
    shapes = verify_architecture(num_classes=NUM_CLASSES, image_size=IMAGE_SIZE)
    assert shapes[-1][1] == (2, NUM_CLASSES)

    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    params = count_parameters(model)
    assert params["total"] == params["trainable"]

    model.eval()
    with torch.inference_mode():
        dummy = torch.randn(3, 3, IMAGE_SIZE, IMAGE_SIZE, dtype=torch.float32)
        feats, logits = model.extract_features_and_logits(dummy)
    assert feats.shape == (3, 256)
    assert logits.shape == (3, NUM_CLASSES)
    norms = torch.linalg.norm(feats, dim=1)
    assert torch.allclose(norms, torch.ones_like(norms), atol=1e-5)


def test_class_names_consistency() -> None:
    classes = load_class_names(ROOT / "artifacts" / "class_names.json")
    assert len(classes) == 38
    assert classes == sorted(classes)


def test_leaf_detector_gating_and_cropping() -> None:
    img = _make_dummy_pil(200, 200)

    # Low confidence (< 0.40) and tiny area (< 0.02 of 40,000 = 800 px) must both be filtered out
    empty_detector = LeafDetector(
        conf_threshold=0.40,
        min_area_ratio=0.02,
        crop_padding=0.10,
        predictor=lambda _im, _c: [
            ((10.0, 10.0, 120.0, 120.0), 0.25),  # too low confidence
            ((10.0, 10.0, 20.0, 20.0), 0.92),  # area 100 / 40000 = 0.0025 < 0.02
        ],
        auto_load=False,
    )
    assert empty_detector.detect_and_crop(img) == []

    # Valid detection near border clamps cleanly and extracts padded RGB crop
    valid_detector = LeafDetector(
        conf_threshold=0.40,
        min_area_ratio=0.02,
        crop_padding=0.10,
        max_crops=2,
        predictor=lambda _im, _c: [
            ((50.0, 50.0, 150.0, 150.0), 0.78),
            ((5.0, 5.0, 105.0, 105.0), 0.94),
            ((20.0, 20.0, 120.0, 120.0), 0.65),
        ],
        auto_load=False,
    )
    dets = valid_detector.detect_and_crop(img)
    assert len(dets) == 2
    assert dets[0].confidence == 0.94
    # Box (5..105) width 100, pad 10 -> clamped to (0, 0, 115, 115)
    assert dets[0].padded_bbox_xyxy == (0, 0, 115, 115)
    assert dets[0].crop_rgb.size == (115, 115)


def test_open_set_bundle_validation_and_synthetic_guard() -> None:
    model, classes, cfg, ood_cal = _make_valid_bundle_inputs(is_synthetic=True)

    # Strict fail-closed when allow_synthetic_ood=False
    _assert_raises(
        RuntimeError,
        "synthetic OOD fallback",
        lambda: OpenSetModelBundle(
            model=model,
            class_names=classes,
            model_config=cfg,
            ood_calibration=ood_cal,
            device=torch.device("cpu"),
            allow_synthetic_ood=False,
        ),
    )

    # Allowed explicitly in non-production / smoke test mode
    bundle_dev = OpenSetModelBundle(
        model=model,
        class_names=classes,
        model_config=cfg,
        ood_calibration=ood_cal,
        device=torch.device("cpu"),
        allow_synthetic_ood=True,
    )
    assert bundle_dev.is_synthetic_ood_fallback is True

    # Reject bad temperature and malformed centroids
    _, _, _, bad_temp_cal = _make_valid_bundle_inputs(is_synthetic=False)
    bad_temp_cal["temperature"] = 0.0
    _assert_raises(
        ValueError,
        "temperature",
        lambda: OpenSetModelBundle(model, classes, cfg, bad_temp_cal, device=torch.device("cpu")),
    )

    _, _, _, bad_cent_cal = _make_valid_bundle_inputs(is_synthetic=False)
    bad_cent_cal["class_centroids"] = [[1.0] * 128 for _ in range(NUM_CLASSES)]
    _assert_raises(
        ValueError,
        "class_centroids",
        lambda: OpenSetModelBundle(model, classes, cfg, bad_cent_cal, device=torch.device("cpu")),
    )


def test_pipeline_not_a_leaf_short_circuit_and_multileaf_selection() -> None:
    model, classes, cfg, ood_cal = _make_valid_bundle_inputs(
        is_synthetic=False, osr_threshold=0.01, min_prob=0.001, min_cos=-0.99
    )

    forward_calls = {"count": 0, "batch_sizes": []}
    orig_extract = model.extract_features_and_logits

    def spy_extract(x: torch.Tensor):
        forward_calls["count"] += 1
        forward_calls["batch_sizes"].append(int(x.shape[0]))
        feats, _ = orig_extract(x)
        # Force crop 0 -> Apple___healthy (idx 3, conf high) and crop 1 -> Apple___Black_rot (idx 1, diseased)
        forced_logits = torch.full((x.shape[0], NUM_CLASSES), -5.0, dtype=torch.float32)
        forced_logits[0, 3] = 8.0  # Healthy crop
        if x.shape[0] > 1:
            forced_logits[1, 1] = 6.5  # Diseased crop
        return feats, forced_logits

    model.extract_features_and_logits = spy_extract  # type: ignore[method-assign]
    bundle = OpenSetModelBundle(
        model=model,
        class_names=classes,
        model_config=cfg,
        ood_calibration=ood_cal,
        device=torch.device("cpu"),
        allow_synthetic_ood=False,
    )

    # 1. Non-leaf image MUST short-circuit with zero CNN calls
    no_leaf_det = LeafDetector(predictor=lambda _im, _c: [], auto_load=False)
    pipeline_no_leaf = PlantDiseasePipeline(no_leaf_det, bundle)
    res_non_leaf = pipeline_no_leaf.predict_image(_make_dummy_pil())
    assert res_non_leaf.status == "not_a_leaf"
    assert res_non_leaf.is_leaf_detected is False
    assert forward_calls["count"] == 0

    # Corrupt bytes MUST raise ValueError
    _assert_raises(
        ValueError,
        "Invalid or corrupted",
        lambda: pipeline_no_leaf.predict_bytes(b"not-an-image"),
    )

    # 2. Multi-leaf photo evaluates both crops in 1 batched call and prioritizes diseased accepted leaf
    two_leaf_det = LeafDetector(
        predictor=lambda _im, _c: [
            ((10.0, 10.0, 140.0, 140.0), 0.95),
            ((60.0, 60.0, 190.0, 190.0), 0.88),
        ],
        auto_load=False,
    )
    pipeline_two_leaf = PlantDiseasePipeline(two_leaf_det, bundle)
    buf = io.BytesIO()
    _make_dummy_pil().save(buf, format="JPEG")
    res_multi = pipeline_two_leaf.predict_bytes(buf.getvalue())
    assert forward_calls["count"] == 1
    assert forward_calls["batch_sizes"] == [2]
    assert res_multi.status == "accepted"
    assert res_multi.num_leaves_evaluated == 2
    assert res_multi.predicted_class == "Apple___Black_rot"
    assert res_multi.is_healthy is False

    # 3. Strict thresholds reject leaf as unrecognized when margin < 0.0
    _, _, _, strict_cal = _make_valid_bundle_inputs(
        is_synthetic=False, osr_threshold=0.9999, min_prob=0.9999, min_cos=0.9999
    )
    strict_bundle = OpenSetModelBundle(
        model=model,
        class_names=classes,
        model_config=cfg,
        ood_calibration=strict_cal,
        device=torch.device("cpu"),
    )
    res_ood = PlantDiseasePipeline(two_leaf_det, strict_bundle).predict_image(_make_dummy_pil())
    assert res_ood.status == "unrecognized"
    assert res_ood.is_leaf_detected is True
    assert res_ood.is_known is False
    assert res_ood.predicted_class == "Unrecognizable_Class"
    assert res_ood.decision_margin < 0.0


def test_rule_margin_equivalence_and_interpolated_fpr95() -> None:
    rng = np.random.default_rng(123)
    osr = rng.uniform(0.0, 1.0, size=1000)
    prob = rng.uniform(0.0, 1.0, size=1000)
    cos = rng.uniform(-0.5, 1.0, size=1000)
    th_osr, th_prob, th_cos = 0.72, 0.55, 0.48

    margins = compute_rule_margin(osr, prob, cos, th_osr, th_prob, th_cos)
    bool_rule = (osr >= th_osr) & (prob >= th_prob) & (cos >= th_cos)
    assert np.array_equal(margins >= 0.0, bool_rule)

    # Synthetic coarse ROC step where TPR jumps from 0.80 (FPR=0.10) to 1.00 (FPR=0.30):
    # Linear interpolation at TPR=0.95 -> 0.10 + (0.15 / 0.20) * (0.30 - 0.10) = 0.25
    y_true = np.array([1] * 5 + [0] * 10)
    y_score = np.array([0.9, 0.9, 0.9, 0.9, 0.4, 0.95, 0.5, 0.5, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1])
    fpr95 = interpolated_fpr_at_tpr(y_true, y_score, target_tpr=0.95)
    assert abs(fpr95 - 0.25) < 1e-6


def test_small_pipeline_smoke() -> None:
    torch.manual_seed(42)
    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)

    x = torch.randn(4, 3, IMAGE_SIZE, IMAGE_SIZE)
    y = torch.randint(0, NUM_CLASSES, (4,))

    model.train()
    optimizer.zero_grad()
    logits = model(x)
    loss = criterion(logits, y)
    loss.backward()
    optimizer.step()
    assert torch.isfinite(loss)


def test_real_yolo11x_leaf_weights_if_present() -> None:
    from PIL import ImageDraw

    yolo_path = ROOT / "yolo11x_leaf.pt"
    test_dir = ROOT / ".dataset" / "test" / "test"
    if not (yolo_path.is_file() and yolo_path.stat().st_size > 10_000 and test_dir.is_dir()):
        print("Skipping live yolo11x_leaf.pt check (weights or test leaves not present).")
        return

    detector = LeafDetector(model_path=yolo_path, conf_threshold=0.30, min_area_ratio=0.02)
    assert detector.is_loaded is True

    leaf_files = sorted(test_dir.glob("*.JPG"))
    detected_count = 0
    for lf in leaf_files:
        with Image.open(lf) as leaf_img:
            if len(detector.detect_and_crop(leaf_img)) >= 1:
                detected_count += 1
    assert detected_count == len(leaf_files), (
        f"Expected 100% recall on {len(leaf_files)} real test leaves, detected {detected_count}"
    )
    print(f"Live yolo11x_leaf.pt leaf recall: {detected_count}/{len(leaf_files)} (100.0%) real leaves detected & cropped.")

    ui_doc = Image.new("RGB", (400, 300), (250, 250, 252))
    dr = ImageDraw.Draw(ui_doc)
    dr.rectangle([20, 20, 380, 70], fill=(30, 60, 190))
    dr.rectangle([20, 90, 180, 260], fill=(220, 60, 60))
    dr.ellipse([210, 100, 360, 250], fill=(180, 180, 195))

    non_leaves = {
        "solid_blue": Image.new("RGB", (320, 320), color=(20, 35, 160)),
        "solid_green": Image.new("RGB", (320, 320), color=(40, 160, 50)),
        "solid_white": Image.new("RGB", (320, 320), color=(245, 245, 245)),
        "random_noise": Image.fromarray(
            np.random.default_rng(1).integers(0, 255, (320, 320, 3), dtype=np.uint8)
        ),
        "ui_screenshot": ui_doc,
    }
    for label, nl_img in non_leaves.items():
        dets = detector.detect_and_crop(nl_img)
        assert dets == [], f"Expected 0 leaf detections on non-leaf '{label}', got {len(dets)}"
    print(f"Live yolo11x_leaf.pt non-leaf rejection: {len(non_leaves)}/{len(non_leaves)} (100.0%) non-leaf images rejected.")


if __name__ == "__main__":
    test_architecture_shapes()
    test_class_names_consistency()
    test_leaf_detector_gating_and_cropping()
    test_open_set_bundle_validation_and_synthetic_guard()
    test_pipeline_not_a_leaf_short_circuit_and_multileaf_selection()
    test_rule_margin_equivalence_and_interpolated_fpr95()
    test_small_pipeline_smoke()
    test_real_yolo11x_leaf_weights_if_present()
    print("All v2.0.0 Two-Stage LeafDetector + OpenSetModelBundle tests passed!")
