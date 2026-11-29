"""Generate kaggle_nb/plant-disease-classification.ipynb cleanly using nbformat."""

from __future__ import annotations

from pathlib import Path
import nbformat as nbf

NB_PATH = Path("kaggle_nb/plant-disease-classification.ipynb")


def md(text: str) -> nbf.NotebookNode:
    return nbf.v4.new_markdown_cell(text.strip())


def code(text: str) -> nbf.NotebookNode:
    return nbf.v4.new_code_cell(text.strip())


def main() -> None:
    nb = nbf.v4.new_notebook()
    cells = [
        md(
            "# Plant Disease Classification Using a Custom CNN From Scratch\n\n"
            "This notebook trains `PlantDiseaseCNN` from scratch in PyTorch on the "
            "New Plant Diseases Dataset (38 classes, ~87.8k RGB images), evaluates "
            "validation performance, runs prediction demos on the 33-image test folder, "
            "and exports all trained weights, JSON artifacts, and 10 evaluation PNG figures."
        ),
        code(
            """
import json
import os
import random
import time
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
import torch
import torch.nn as nn
from PIL import Image
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)
from torch.utils.data import DataLoader, Subset
from torchvision import datasets, transforms
from tqdm.auto import tqdm

print(f"PyTorch version: {torch.__version__}")
print(f"CUDA available : {torch.cuda.is_available()}")
if torch.cuda.is_available():
    print(f"GPU device     : {torch.cuda.get_device_name(0)}")
    props = torch.cuda.get_device_properties(0)
    print(f"GPU VRAM       : {props.total_memory / (1024 ** 3):.2f} GB")
"""
        ),
        md("## 1. Configuration & Reproducibility"),
        code(
            """
SEED = 42
IMAGE_SIZE = 160
NUM_CLASSES = 38
NORM_MEAN = (0.5, 0.5, 0.5)
NORM_STD = (0.5, 0.5, 0.5)

BATCH_SIZE = 64
EPOCHS = 20
LEARNING_RATE = 1e-3
WEIGHT_DECAY = 1e-4
EARLY_STOPPING_PATIENCE = 5
NUM_WORKERS = 2

# Set PIPELINE_TEST_MODE = True for a fast 1-epoch subset smoke test
PIPELINE_TEST_MODE = False
RESUME_FROM_CHECKPOINT = True


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False


set_seed(SEED)
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
USE_AMP = DEVICE.type == "cuda"
print(f"Using device: {DEVICE} | AMP enabled: {USE_AMP}")
"""
        ),
        md("## 2. Dataset Discovery & DataLoaders"),
        code(
            """
def resolve_dataset_paths():
    candidates = [
        Path("/kaggle/input/new-plant-diseases-dataset/New Plant Diseases Dataset(Augmented)/New Plant Diseases Dataset(Augmented)"),
        Path("/kaggle/input/vipoooool-new-plant-diseases-dataset/New Plant Diseases Dataset(Augmented)/New Plant Diseases Dataset(Augmented)"),
        Path(".dataset/New Plant Diseases Dataset(Augmented)/New Plant Diseases Dataset(Augmented)"),
    ]
    base_dir = next((p for p in candidates if p.exists()), None)
    if base_dir is None:
        # Fallback recursive search under /kaggle/input
        kaggle_input = Path("/kaggle/input")
        if kaggle_input.exists():
            for train_dir in kaggle_input.rglob("train"):
                if (train_dir.parent / "valid").exists():
                    base_dir = train_dir.parent
                    break
    if base_dir is None:
        raise FileNotFoundError("Could not locate train/ and valid/ dataset directories.")

    test_candidates = [
        Path("/kaggle/input/new-plant-diseases-dataset/test/test"),
        Path("/kaggle/input/new-plant-diseases-dataset/test"),
        Path(".dataset/test/test"),
    ]
    test_dir = next((p for p in test_candidates if p.exists() and any(p.glob("*.JPG"))), None)
    return base_dir / "train", base_dir / "valid", test_dir


TRAIN_DIR, VALID_DIR, TEST_DIR = resolve_dataset_paths()
OUTPUT_ROOT = Path("/kaggle/working") if Path("/kaggle/working").exists() else Path(".")
ARTIFACTS_DIR = OUTPUT_ROOT / "artifacts"
FIGURES_DIR = OUTPUT_ROOT / "results" / "figures"
RESULTS_DIR = OUTPUT_ROOT / "results"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
FIGURES_DIR.mkdir(parents=True, exist_ok=True)
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

print(f"Train dir: {TRAIN_DIR}")
print(f"Valid dir: {VALID_DIR}")
print(f"Test dir : {TEST_DIR}")
"""
        ),
        code(
            """
# Training augmentations applied ONLY to training images
train_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomVerticalFlip(p=0.2),
    transforms.RandomRotation(degrees=15),
    transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15),
    transforms.ToTensor(),
    transforms.Normalize(mean=NORM_MEAN, std=NORM_STD),
])

# Deterministic preprocessing for validation and inference
eval_transform = transforms.Compose([
    transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=NORM_MEAN, std=NORM_STD),
])

train_dataset_full = datasets.ImageFolder(root=str(TRAIN_DIR), transform=train_transform)
valid_dataset_full = datasets.ImageFolder(root=str(VALID_DIR), transform=eval_transform)

assert train_dataset_full.classes == valid_dataset_full.classes, "Class mismatch between train and valid!"
CLASS_NAMES = train_dataset_full.classes
assert len(CLASS_NAMES) == NUM_CLASSES, f"Expected {NUM_CLASSES} classes, got {len(CLASS_NAMES)}"

class_names_payload = {
    "num_classes": len(CLASS_NAMES),
    "class_names": CLASS_NAMES,
    "class_to_idx": train_dataset_full.class_to_idx,
}
with open(ARTIFACTS_DIR / "class_names.json", "w", encoding="utf-8") as f:
    json.dump(class_names_payload, f, indent=2)

if PIPELINE_TEST_MODE:
    train_indices = list(range(0, len(train_dataset_full), 140))
    valid_indices = list(range(0, len(valid_dataset_full), 70))
    train_ds = Subset(train_dataset_full, train_indices)
    valid_ds = Subset(valid_dataset_full, valid_indices)
    run_epochs = 2
else:
    train_ds = train_dataset_full
    valid_ds = valid_dataset_full
    run_epochs = EPOCHS

train_loader = DataLoader(
    train_ds,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=NUM_WORKERS,
    pin_memory=(DEVICE.type == "cuda"),
)
valid_loader = DataLoader(
    valid_ds,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=NUM_WORKERS,
    pin_memory=(DEVICE.type == "cuda"),
)

print(f"Train samples: {len(train_ds):,} | Valid samples: {len(valid_ds):,} | Classes: {len(CLASS_NAMES)}")
"""
        ),
        md(
            "## 3. Custom CNN Architecture From Scratch (`PlantDiseaseCNN`)\n\n"
            "Identical to `src/model/cnn.py`. Built strictly with `Conv2d`, `BatchNorm2d`, "
            "`ReLU`, `MaxPool2d`, `AdaptiveAvgPool2d`, `Dropout`, and `Linear`."
        ),
        code(
            """
class ConvBlock(nn.Module):
    def __init__(self, in_channels: int, out_channels: int, num_convs: int = 2) -> None:
        super().__init__()
        layers = []
        current_in = in_channels
        for _ in range(num_convs):
            layers.extend([
                nn.Conv2d(current_in, out_channels, kernel_size=3, stride=1, padding=1, bias=False),
                nn.BatchNorm2d(out_channels),
                nn.ReLU(inplace=True),
            ])
            current_in = out_channels
        layers.append(nn.MaxPool2d(kernel_size=2, stride=2))
        self.block = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.block(x)


class PlantDiseaseCNN(nn.Module):
    def __init__(
        self,
        num_classes: int = 38,
        in_channels: int = 3,
        dropout_features: float = 0.35,
        dropout_hidden: float = 0.25,
    ) -> None:
        super().__init__()
        self.num_classes = num_classes
        self.in_channels = in_channels

        self.block1 = ConvBlock(in_channels, 32, num_convs=2)
        self.block2 = ConvBlock(32, 64, num_convs=2)
        self.block3 = ConvBlock(64, 128, num_convs=2)
        self.block4 = ConvBlock(128, 256, num_convs=2)
        self.block5 = ConvBlock(256, 384, num_convs=1)

        self.global_pool = nn.AdaptiveAvgPool2d((1, 1))
        self.flatten = nn.Flatten(start_dim=1)
        self.classifier = nn.Sequential(
            nn.Dropout(p=dropout_features),
            nn.Linear(384, 256),
            nn.ReLU(inplace=True),
            nn.Dropout(p=dropout_hidden),
            nn.Linear(256, num_classes),
        )
        self._initialize_weights()

    def _initialize_weights(self) -> None:
        for m in self.modules():
            if isinstance(m, nn.Conv2d):
                nn.init.kaiming_normal_(m.weight, mode="fan_out", nonlinearity="relu")
            elif isinstance(m, nn.BatchNorm2d):
                nn.init.ones_(m.weight)
                nn.init.zeros_(m.bias)
            elif isinstance(m, nn.Linear):
                nn.init.kaiming_normal_(m.weight, nonlinearity="relu")
                if m.bias is not None:
                    nn.init.zeros_(m.bias)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.block1(x)
        x = self.block2(x)
        x = self.block3(x)
        x = self.block4(x)
        x = self.block5(x)
        x = self.global_pool(x)
        x = self.flatten(x)
        return self.classifier(x)


model = PlantDiseaseCNN(num_classes=NUM_CLASSES).to(DEVICE)

# Verify intermediate tensor shapes with dummy input
model.eval()
with torch.inference_mode():
    dummy = torch.randn(2, 3, IMAGE_SIZE, IMAGE_SIZE, device=DEVICE)
    x = dummy
    for name, mod in [
        ("block1", model.block1),
        ("block2", model.block2),
        ("block3", model.block3),
        ("block4", model.block4),
        ("block5", model.block5),
        ("global_pool", model.global_pool),
        ("flatten", model.flatten),
        ("classifier", model.classifier),
    ]:
        x = mod(x)
        print(f"{name:<12} -> {tuple(x.shape)}")
assert x.shape == (2, NUM_CLASSES)

total_params = sum(p.numel() for p in model.parameters())
trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)
print(f"Total parameters: {total_params:,} (trainable: {trainable_params:,})")

model_config = {
    "model_name": "PlantDiseaseCNN",
    "version": "1.0.0",
    "architecture_type": "custom_cnn_from_scratch",
    "pretrained": False,
    "num_classes": NUM_CLASSES,
    "in_channels": 3,
    "image_size": IMAGE_SIZE,
    "normalize_mean": list(NORM_MEAN),
    "normalize_std": list(NORM_STD),
    "dropout_features": 0.35,
    "dropout_hidden": 0.25,
    "conv_channels": [32, 64, 128, 256, 384],
    "classifier_hidden_dim": 256,
    "total_parameters": total_params,
}
with open(ARTIFACTS_DIR / "model_config.json", "w", encoding="utf-8") as f:
    json.dump(model_config, f, indent=2)
"""
        ),
        md("## 4. Resumable Training Loop with AMP, Scheduler & Early Stopping"),
        code(
            """
criterion = nn.CrossEntropyLoss()
optimizer = torch.optim.AdamW(model.parameters(), lr=LEARNING_RATE, weight_decay=WEIGHT_DECAY)
scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    optimizer, mode="max", factor=0.5, patience=2
)
scaler = torch.amp.GradScaler("cuda", enabled=USE_AMP)

checkpoint_path = ARTIFACTS_DIR / "training_checkpoint.pth"
best_model_path = ARTIFACTS_DIR / "best_model.pth"
final_model_path = ARTIFACTS_DIR / "final_model.pth"

start_epoch = 1
best_val_acc = 0.0
epochs_no_improve = 0
history = {
    "train_loss": [],
    "val_loss": [],
    "train_acc": [],
    "val_acc": [],
    "lr": [],
}

if RESUME_FROM_CHECKPOINT and checkpoint_path.exists():
    ckpt = torch.load(checkpoint_path, map_location=DEVICE, weights_only=False)
    model.load_state_dict(ckpt["model_state_dict"])
    optimizer.load_state_dict(ckpt["optimizer_state_dict"])
    scheduler.load_state_dict(ckpt["scheduler_state_dict"])
    if USE_AMP and "scaler_state_dict" in ckpt:
        scaler.load_state_dict(ckpt["scaler_state_dict"])
    start_epoch = ckpt["epoch"] + 1
    best_val_acc = ckpt["best_val_acc"]
    epochs_no_improve = ckpt.get("epochs_no_improve", 0)
    history = ckpt["history"]
    print(f"Resumed from epoch {ckpt['epoch']} (best_val_acc={best_val_acc:.4f})")


def run_epoch(loader, is_train: bool):
    model.train() if is_train else model.eval()
    running_loss = 0.0
    correct = 0
    total = 0

    context = torch.enable_grad() if is_train else torch.inference_mode()
    with context:
        for images, labels in tqdm(loader, leave=False):
            images = images.to(DEVICE, non_blocking=True)
            labels = labels.to(DEVICE, non_blocking=True)

            if is_train:
                optimizer.zero_grad(set_to_none=True)

            with torch.amp.autocast("cuda", enabled=USE_AMP):
                outputs = model(images)
                loss = criterion(outputs, labels)

            if is_train:
                scaler.scale(loss).backward()
                scaler.step(optimizer)
                scaler.update()

            running_loss += loss.item() * images.size(0)
            preds = outputs.argmax(dim=1)
            correct += (preds == labels).sum().item()
            total += images.size(0)

    return running_loss / total, correct / total


training_start = time.time()
for epoch in range(start_epoch, run_epochs + 1):
    ep_start = time.time()
    train_loss, train_acc = run_epoch(train_loader, is_train=True)
    val_loss, val_acc = run_epoch(valid_loader, is_train=False)
    scheduler.step(val_acc)
    current_lr = optimizer.param_groups[0]["lr"]

    history["train_loss"].append(round(train_loss, 6))
    history["val_loss"].append(round(val_loss, 6))
    history["train_acc"].append(round(train_acc, 6))
    history["val_acc"].append(round(val_acc, 6))
    history["lr"].append(current_lr)

    if val_acc > best_val_acc:
        best_val_acc = val_acc
        epochs_no_improve = 0
        torch.save(
            {
                "epoch": epoch,
                "model_state_dict": model.state_dict(),
                "val_acc": val_acc,
                "val_loss": val_loss,
                "model_config": model_config,
                "class_names": CLASS_NAMES,
            },
            best_model_path,
        )
        marker = " *BEST*"
    else:
        epochs_no_improve += 1
        marker = ""

    torch.save(
        {
            "epoch": epoch,
            "model_state_dict": model.state_dict(),
            "optimizer_state_dict": optimizer.state_dict(),
            "scheduler_state_dict": scheduler.state_dict(),
            "scaler_state_dict": scaler.state_dict() if USE_AMP else {},
            "best_val_acc": best_val_acc,
            "epochs_no_improve": epochs_no_improve,
            "history": history,
        },
        checkpoint_path,
    )

    elapsed = time.time() - ep_start
    print(
        f"Epoch {epoch:02d}/{run_epochs:02d} ({elapsed:.1f}s) | "
        f"Train Loss: {train_loss:.4f} Acc: {train_acc:.4f} | "
        f"Val Loss: {val_loss:.4f} Acc: {val_acc:.4f} | LR: {current_lr:.2e}{marker}"
    )

    if epochs_no_improve >= EARLY_STOPPING_PATIENCE:
        print(f"Early stopping triggered after {EARLY_STOPPING_PATIENCE} epochs without improvement.")
        break

torch.save(
    {
        "epoch": len(history["train_loss"]),
        "model_state_dict": model.state_dict(),
        "model_config": model_config,
        "class_names": CLASS_NAMES,
    },
    final_model_path,
)

with open(ARTIFACTS_DIR / "training_history.json", "w", encoding="utf-8") as f:
    json.dump(history, f, indent=2)

print(f"Training completed in {(time.time() - training_start) / 60:.2f} minutes. Best Val Acc: {best_val_acc:.4f}")
"""
        ),
        md("## 5. Validation Evaluation & All 10 Required Visualizations"),
        code(
            """
best_ckpt = torch.load(best_model_path, map_location=DEVICE, weights_only=False)
eval_model = PlantDiseaseCNN(num_classes=NUM_CLASSES).to(DEVICE)
eval_model.load_state_dict(best_ckpt["model_state_dict"])
eval_model.eval()

all_preds = []
all_targets = []
all_confs = []
correct_examples = []
incorrect_examples = []

with torch.inference_mode():
    for batch_idx, (images, labels) in enumerate(tqdm(valid_loader, desc="Evaluating")):
        images_dev = images.to(DEVICE, non_blocking=True)
        logits = eval_model(images_dev)
        probs = torch.softmax(logits, dim=1)
        confs, preds = probs.max(dim=1)

        preds_np = preds.cpu().numpy()
        labels_np = labels.numpy()
        confs_np = confs.cpu().numpy()

        all_preds.extend(preds_np.tolist())
        all_targets.extend(labels_np.tolist())
        all_confs.extend(confs_np.tolist())

        for i in range(len(labels_np)):
            if preds_np[i] == labels_np[i] and len(correct_examples) < 6:
                correct_examples.append((images[i].cpu(), labels_np[i], preds_np[i], float(confs_np[i])))
            elif preds_np[i] != labels_np[i] and len(incorrect_examples) < 6:
                incorrect_examples.append((images[i].cpu(), labels_np[i], preds_np[i], float(confs_np[i])))

acc = accuracy_score(all_targets, all_preds)
prec_macro, rec_macro, f1_macro, _ = precision_recall_fscore_support(
    all_targets, all_preds, average="macro", zero_division=0
)
prec_weighted, rec_weighted, f1_weighted, _ = precision_recall_fscore_support(
    all_targets, all_preds, average="weighted", zero_division=0
)
prec_per_cls, rec_per_cls, f1_per_cls, support_per_cls = precision_recall_fscore_support(
    all_targets, all_preds, average=None, zero_division=0
)
cls_report_dict = classification_report(
    all_targets, all_preds, target_names=CLASS_NAMES, output_dict=True, zero_division=0
)
cm = confusion_matrix(all_targets, all_preds)

metrics_payload = {
    "accuracy": round(float(acc), 6),
    "macro_precision": round(float(prec_macro), 6),
    "macro_recall": round(float(rec_macro), 6),
    "macro_f1": round(float(f1_macro), 6),
    "weighted_precision": round(float(prec_weighted), 6),
    "weighted_recall": round(float(rec_weighted), 6),
    "weighted_f1": round(float(f1_weighted), 6),
    "best_epoch": int(best_ckpt["epoch"]),
    "num_validation_samples": len(all_targets),
}
with open(RESULTS_DIR / "metrics.json", "w", encoding="utf-8") as f:
    json.dump(metrics_payload, f, indent=2)
with open(RESULTS_DIR / "classification_report.json", "w", encoding="utf-8") as f:
    json.dump(cls_report_dict, f, indent=2)

print(json.dumps(metrics_payload, indent=2))
"""
        ),
        code(
            """
# 1. Training Accuracy vs Validation Accuracy
epochs_range = range(1, len(history["train_acc"]) + 1)
plt.figure(figsize=(9, 5), dpi=150)
plt.plot(epochs_range, history["train_acc"], marker="o", label="Train Accuracy")
plt.plot(epochs_range, history["val_acc"], marker="s", label="Validation Accuracy")
plt.title("Training vs Validation Accuracy")
plt.xlabel("Epoch")
plt.ylabel("Accuracy")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()
plt.savefig(FIGURES_DIR / "accuracy_curve.png")
plt.close()

# 2. Training Loss vs Validation Loss
plt.figure(figsize=(9, 5), dpi=150)
plt.plot(epochs_range, history["train_loss"], marker="o", label="Train Loss")
plt.plot(epochs_range, history["val_loss"], marker="s", label="Validation Loss")
plt.title("Training vs Validation Loss")
plt.xlabel("Epoch")
plt.ylabel("Cross-Entropy Loss")
plt.legend()
plt.grid(alpha=0.3)
plt.tight_layout()
plt.savefig(FIGURES_DIR / "loss_curve.png")
plt.close()

# 3. Confusion Matrix
plt.figure(figsize=(18, 15), dpi=150)
sns.heatmap(cm, cmap="Greens", xticklabels=CLASS_NAMES, yticklabels=CLASS_NAMES, square=True)
plt.title("Confusion Matrix (38 Classes)")
plt.xlabel("Predicted Class")
plt.ylabel("True Class")
plt.xticks(rotation=90, fontsize=7)
plt.yticks(rotation=0, fontsize=7)
plt.tight_layout()
plt.savefig(FIGURES_DIR / "confusion_matrix.png")
plt.close()

# 4. Classification Report Heatmap
report_matrix = np.column_stack([prec_per_cls, rec_per_cls, f1_per_cls])
plt.figure(figsize=(10, 14), dpi=150)
sns.heatmap(
    report_matrix,
    annot=True,
    fmt=".3f",
    cmap="YlGn",
    xticklabels=["Precision", "Recall", "F1 Score"],
    yticklabels=CLASS_NAMES,
)
plt.title("Classification Report (Per-Class Metrics)")
plt.tight_layout()
plt.savefig(FIGURES_DIR / "classification_report_heatmap.png")
plt.close()

# 5, 6, 7. Per-Class Precision, Recall, F1 Score
for metric_name, values, fname in [
    ("Per-Class Precision", prec_per_cls, "per_class_precision.png"),
    ("Per-Class Recall", rec_per_cls, "per_class_recall.png"),
    ("Per-Class F1 Score", f1_per_cls, "per_class_f1.png"),
]:
    plt.figure(figsize=(12, 10), dpi=150)
    y_pos = np.arange(len(CLASS_NAMES))
    plt.barh(y_pos, values, color="#2d6a4f")
    plt.yticks(y_pos, CLASS_NAMES, fontsize=8)
    plt.xlim(0, 1.05)
    plt.xlabel("Score")
    plt.title(metric_name)
    plt.grid(axis="x", alpha=0.3)
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / fname)
    plt.close()

# 8. Overall Model Performance Summary
summary_labels = ["Accuracy", "Macro Precision", "Macro Recall", "Macro F1", "Weighted F1"]
summary_vals = [acc, prec_macro, rec_macro, f1_macro, f1_weighted]
plt.figure(figsize=(8, 5), dpi=150)
bars = plt.bar(summary_labels, summary_vals, color=["#1b4332", "#2d6a4f", "#40916c", "#52b788", "#74c69d"])
for bar, val in zip(bars, summary_vals):
    plt.text(bar.get_x() + bar.get_width() / 2, val + 0.01, f"{val:.4f}", ha="center", fontsize=10)
plt.ylim(0, 1.1)
plt.title("Overall Model Performance Summary (Validation Set)")
plt.ylabel("Score")
plt.tight_layout()
plt.savefig(FIGURES_DIR / "overall_performance_summary.png")
plt.close()


def denormalize(tensor_img: torch.Tensor) -> np.ndarray:
    img = tensor_img.permute(1, 2, 0).numpy()
    img = img * np.array(NORM_STD) + np.array(NORM_MEAN)
    return np.clip(img, 0, 1)


# 9. Sample Predictions on 33-Image Test Folder
test_predictions = []
if TEST_DIR is not None:
    test_files = sorted(TEST_DIR.glob("*.JPG"))
    for img_path in test_files:
        pil_img = Image.open(img_path).convert("RGB")
        inp = eval_transform(pil_img).unsqueeze(0).to(DEVICE)
        with torch.inference_mode():
            probs = torch.softmax(eval_model(inp), dim=1)[0]
            top_probs, top_idxs = torch.topk(probs, k=3)
        test_predictions.append({
            "filename": img_path.name,
            "predicted_class": CLASS_NAMES[int(top_idxs[0])],
            "confidence": round(float(top_probs[0]), 6),
            "top_3": [
                {"class_name": CLASS_NAMES[int(idx)], "confidence": round(float(p), 6)}
                for p, idx in zip(top_probs, top_idxs)
            ],
        })

    sample_show = test_files[:12]
    fig, axes = plt.subplots(3, 4, figsize=(14, 10), dpi=150)
    for ax, img_path, pred_info in zip(axes.flat, sample_show, test_predictions[:12]):
        ax.imshow(Image.open(img_path).convert("RGB"))
        ax.set_title(
            f"File: {img_path.name}\\nPred: {pred_info['predicted_class']}\\nConf: {pred_info['confidence']*100:.1f}%",
            fontsize=8,
        )
        ax.axis("off")
    plt.suptitle("Sample Predictions on Unlabeled Test Folder", fontsize=13)
    plt.tight_layout()
    plt.savefig(FIGURES_DIR / "sample_predictions.png")
    plt.close()

with open(RESULTS_DIR / "predictions.json", "w", encoding="utf-8") as f:
    json.dump({"test_predictions": test_predictions}, f, indent=2)

# 10. Correct and Incorrect Validation Prediction Examples
combined = [("Correct", item) for item in correct_examples[:4]] + [
    ("Incorrect", item) for item in incorrect_examples[:4]
]
cols = 4
rows = 2 if len(combined) > 4 else 1
fig, axes = plt.subplots(rows, cols, figsize=(15, 4 * rows), dpi=150)
axes_flat = np.array(axes).reshape(-1)
for ax in axes_flat:
    ax.axis("off")
for ax, (tag, (img_t, true_idx, pred_idx, conf)) in zip(axes_flat, combined):
    ax.imshow(denormalize(img_t))
    color = "green" if tag == "Correct" else "red"
    ax.set_title(
        f"[{tag}] {conf*100:.1f}%\\nTrue: {CLASS_NAMES[true_idx]}\\nPred: {CLASS_NAMES[pred_idx]}",
        fontsize=7.5,
        color=color,
    )
plt.suptitle("Correct and Incorrect Validation Prediction Examples", fontsize=13)
plt.tight_layout()
plt.savefig(FIGURES_DIR / "correct_incorrect_examples.png")
plt.close()

eval_summary = {
    "metrics": metrics_payload,
    "model_config": model_config,
    "figures": sorted([p.name for p in FIGURES_DIR.glob("*.png")]),
    "test_demo_count": len(test_predictions),
}
with open(RESULTS_DIR / "evaluation_summary.json", "w", encoding="utf-8") as f:
    json.dump(eval_summary, f, indent=2)

print("Generated figures:", eval_summary["figures"])
"""
        ),
    ]
    nb["cells"] = cells
    nb["metadata"] = {
        "kernelspec": {
            "display_name": "Python 3",
            "language": "python",
            "name": "python3",
        },
        "language_info": {
            "name": "python",
            "version": "3.13.5",
        },
    }
    NB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with NB_PATH.open("w", encoding="utf-8") as f:
        nbf.write(nb, f)
    print(f"Wrote notebook to {NB_PATH}")


if __name__ == "__main__":
    main()
