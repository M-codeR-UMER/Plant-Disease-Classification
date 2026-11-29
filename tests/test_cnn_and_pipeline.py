"""Verify PlantDiseaseCNN architecture, weight initialization, and pipeline."""

from __future__ import annotations

import json
from pathlib import Path
import sys

import torch
import torch.nn as nn

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.model import (  # noqa: E402
    IMAGE_SIZE,
    NUM_CLASSES,
    PlantDiseaseCNN,
    count_parameters,
    load_class_names,
    verify_architecture,
)


def test_architecture_shapes() -> None:
    shapes = verify_architecture(num_classes=NUM_CLASSES, image_size=IMAGE_SIZE)
    print("Intermediate tensor shapes for dummy input (2, 3, 160, 160):")
    for layer_name, shape in shapes:
        print(f"  {layer_name:<12}: {shape}")

    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    params = count_parameters(model)
    print(f"Model parameters: total={params['total']:,}, trainable={params['trainable']:,}")
    assert params["total"] == params["trainable"]
    assert shapes[-1][1] == (2, NUM_CLASSES)


def test_class_names_consistency() -> None:
    classes = load_class_names(ROOT / "artifacts" / "class_names.json")
    assert len(classes) == 38
    assert classes == sorted(classes)
    print(f"Verified class_names.json: {len(classes)} sorted classes.")


def test_small_pipeline_smoke() -> None:
    """Run a tiny 2-step forward/backward/checkpoint/reload smoke test."""
    torch.manual_seed(42)
    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    criterion = nn.CrossEntropyLoss()
    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-4)

    x = torch.randn(4, 3, IMAGE_SIZE, IMAGE_SIZE)
    y = torch.randint(0, NUM_CLASSES, (4,))

    model.train()
    optimizer.zero_grad()
    logits = model(x)
    loss = criterion(logits, y)
    loss.backward()
    optimizer.step()
    assert torch.isfinite(loss), "Loss is not finite"

    # Verify save & reload consistency
    tmp_ckpt = ROOT / "artifacts" / "_smoke_test_ckpt.pth"
    torch.save(
        {
            "epoch": 1,
            "model_state_dict": model.state_dict(),
            "optimizer_state_dict": optimizer.state_dict(),
            "best_val_acc": 0.5,
        },
        tmp_ckpt,
    )
    reloaded = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    ckpt = torch.load(tmp_ckpt, map_location="cpu", weights_only=True)
    reloaded.load_state_dict(ckpt["model_state_dict"])
    reloaded.eval()
    model.eval()
    with torch.inference_mode():
        diff = (model(x) - reloaded(x)).abs().max().item()
    tmp_ckpt.unlink(missing_ok=True)
    assert diff < 1e-6, f"Reloaded model mismatch: {diff}"
    print(f"Small pipeline smoke test passed (loss={loss.item():.4f}, reload_diff={diff:.2e}).")


if __name__ == "__main__":
    test_architecture_shapes()
    test_class_names_consistency()
    test_small_pipeline_smoke()
