"""Run inference on the 33-image test folder using best_model.pth.

Generates results/predictions.json, results/figures/sample_predictions.png,
and updates results/evaluation_summary.json with all 10 figures.
"""

from __future__ import annotations

import json
from pathlib import Path
import sys

import matplotlib.pyplot as plt
import torch
from PIL import Image
from torchvision import transforms

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.model import IMAGE_SIZE, NORM_MEAN, NORM_STD, NUM_CLASSES, PlantDiseaseCNN, load_class_names  # noqa: E402


def main() -> None:
    test_dir = ROOT / ".dataset" / "test" / "test"
    artifacts_dir = ROOT / "artifacts"
    results_dir = ROOT / "results"
    figures_dir = results_dir / "figures"
    figures_dir.mkdir(parents=True, exist_ok=True)

    class_names = load_class_names(artifacts_dir / "class_names.json")
    ckpt = torch.load(artifacts_dir / "best_model.pth", map_location="cpu", weights_only=False)

    model = PlantDiseaseCNN(num_classes=NUM_CLASSES)
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()

    eval_transform = transforms.Compose(
        [
            transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
            transforms.ToTensor(),
            transforms.Normalize(mean=NORM_MEAN, std=NORM_STD),
        ]
    )

    test_files = sorted(test_dir.glob("*.JPG"))
    if not test_files:
        raise FileNotFoundError(f"No .JPG files found in {test_dir}")

    test_predictions = []
    for img_path in test_files:
        pil_img = Image.open(img_path).convert("RGB")
        inp = eval_transform(pil_img).unsqueeze(0)
        with torch.inference_mode():
            probs = torch.softmax(model(inp), dim=1)[0]
            top_probs, top_idxs = torch.topk(probs, k=3)
        test_predictions.append(
            {
                "filename": img_path.name,
                "predicted_class": class_names[int(top_idxs[0])],
                "confidence": round(float(top_probs[0]), 6),
                "top_3": [
                    {
                        "class_name": class_names[int(idx)],
                        "confidence": round(float(p), 6),
                    }
                    for p, idx in zip(top_probs, top_idxs)
                ],
            }
        )

    with (results_dir / "predictions.json").open("w", encoding="utf-8") as f:
        json.dump({"test_predictions": test_predictions}, f, indent=2)

    sample_show = test_files[:12]
    fig, axes = plt.subplots(3, 4, figsize=(14, 10), dpi=150)
    for ax, img_path, pred_info in zip(axes.flat, sample_show, test_predictions[:12]):
        ax.imshow(Image.open(img_path).convert("RGB"))
        ax.set_title(
            f"File: {img_path.name}\nPred: {pred_info['predicted_class']}\nConf: {pred_info['confidence']*100:.1f}%",
            fontsize=8,
        )
        ax.axis("off")
    plt.suptitle("Sample Predictions on Unlabeled Test Folder", fontsize=13)
    plt.tight_layout()
    plt.savefig(figures_dir / "sample_predictions.png")
    plt.close()

    summary_path = results_dir / "evaluation_summary.json"
    with summary_path.open("r", encoding="utf-8") as f:
        summary = json.load(f)
    summary["figures"] = sorted([p.name for p in figures_dir.glob("*.png")])
    summary["test_demo_count"] = len(test_predictions)
    with summary_path.open("w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print(f"Generated predictions for {len(test_predictions)} test images and sample_predictions.png")
    print(f"Total figures in {figures_dir}: {len(summary['figures'])}")


if __name__ == "__main__":
    main()
