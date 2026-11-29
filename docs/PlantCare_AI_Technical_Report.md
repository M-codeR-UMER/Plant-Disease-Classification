# Plant Disease Detection Using a Custom Convolutional Neural Network (CNN) From Scratch

**Full Name:** Muhammad Alber  
**Student ID:** su92-bscsm-f23-353  
**Section:** BSCS-6A  

---

## 1. Abstract

This project presents **PlantCare AI**, an end-to-end Deep Learning system for automated plant leaf disease classification across 38 crop disease and healthy categories. Unlike transfer-learning approaches that fine-tune pretrained backbones, this system implements and trains a custom 5-block Convolutional Neural Network (`PlantDiseaseCNN`, `2,167,046` parameters) completely from scratch in PyTorch using Kaiming normal weight initialization. Trained for 20 epochs on Kaggle GPU using mixed precision (`AMP`), `AdamW`, `ReduceLROnPlateau`, and early stopping on `70,295` training images, the model achieves **99.61% validation accuracy** (`0.996130`) and **0.996107 macro F1 score** across `17,572` validation images. The trained model is served via a modular FastAPI backend (Render-ready) and consumed by a responsive React TypeScript frontend (Vercel-ready).

---

## 2. Introduction

Crop diseases threaten agricultural productivity worldwide, particularly when foliar infections such as apple scab, early and late blight, powdery mildew, and viral leaf curl go undetected during early growth stages. Deep Convolutional Neural Networks (CNNs) can learn hierarchical visual representations directly from leaf images, enabling rapid, low-cost disease screening. In this academic project, we design, train, evaluate, and deploy a custom CNN from first principles and integrate it into a production-oriented web application.

---

## 3. Problem Statement

Manual visual inspection of plant leaves by agricultural specialists is time-consuming, subjective, and difficult to scale across large farms. Existing automated solutions frequently rely on heavy pretrained models without transparent evaluation or deployment pipelines. The objective of this work is to build an independent, lightweight custom CNN (`PlantDiseaseCNN`) from scratch that accurately classifies 38 plant-disease categories while remaining fast enough for CPU-based cloud inference.

---

## 4. Project Objectives

1. Inspect and validate the 38-class plant leaf dataset, including class alignment, format integrity, and cross-split near-duplicate analysis.
2. Design and implement `PlantDiseaseCNN` from scratch in PyTorch without pretrained weights or external model definitions.
3. Train the model reproducibly on Kaggle GPU with mixed precision, learning-rate scheduling, early stopping, and resumable checkpoints.
4. Evaluate the best checkpoint on the full `17,572`-image validation set and generate 10 publication-grade PNG visualizations and JSON reports.
5. Deploy a modular FastAPI inference backend and a responsive **PlantCare AI** React/TypeScript frontend.

---

## 5. Dataset Description

The project uses the **New Plant Diseases Dataset** (`vipoooool/new-plant-diseases-dataset` on Kaggle), derived via offline augmentation from the original **PlantVillage Dataset** (`spMohanty/PlantVillage-Dataset`).

- **Training Split (`train/`):** `70,295` `.JPG` images across 38 classes (`1,642` to `2,022` images per class).
- **Validation Split (`valid/`):** `17,572` `.JPG` images across the exact same 38 sorted classes (`Class match: True`).
- **Unlabeled Test Folder (`test/`):** `33` `.JPG` images (`AppleCedarRust1.JPG` through `TomatoYellowCurlVirus6.JPG`) without ground-truth subfolders, reserved strictly for qualitative inference demonstrations.
- **Image Format:** All `87,867` train/validation files are `256×256` 24-bit RGB `.JPG` images with `0` empty/corrupted files.

---

## 6. Dataset Preprocessing

To guarantee zero train-serving skew, preprocessing constants are centralized in `src/model/preprocessing.py` and `artifacts/model_config.json`:

- **Training Transform:** `Resize((160, 160))`, `RandomHorizontalFlip(p=0.5)`, `RandomVerticalFlip(p=0.2)`, `RandomRotation(15)`, `ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15)`, `ToTensor()`, and `Normalize(mean=(0.5, 0.5, 0.5), std=(0.5, 0.5, 0.5))`.
- **Validation & Inference Transform:** Deterministic `Resize((160, 160))`, `ToTensor()`, and `Normalize(mean=(0.5, 0.5, 0.5), std=(0.5, 0.5, 0.5))`.

---

## 7. Exploratory Data Analysis

Class distribution analysis confirmed high balance across all 38 categories in `train/`, ranging from `1,642` images (`Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot`) to `2,022` images (`Soybean___healthy`), corresponding to an approximate 80/20 train/validation split.

An automated source-ID overlap audit (`scripts/check_dataset_overlap.py`) revealed that `8,686` of `14,276` unique validation source IDs (`60.84%`) share an underlying PlantVillage leaf UUID/stem with augmented variants in `train/`. This confirms that offline augmentation occurred prior to splitting, which must be considered when interpreting validation accuracy.

---

## 8. Custom CNN Architecture (`PlantDiseaseCNN`)

`PlantDiseaseCNN` (`2,167,046` parameters) is built strictly from `Conv2d`, `BatchNorm2d`, `ReLU`, `MaxPool2d`, `AdaptiveAvgPool2d`, `Dropout`, and `Linear` layers with Kaiming normal initialization:

| Stage | Layer Composition | Output Tensor Shape | Role |
| :--- | :--- | :--- | :--- |
| Input | RGB Image | `(B, 3, 160, 160)` | Normalized leaf input |
| Block 1 | 2× (`Conv3×3(32)` + `BN` + `ReLU`) + `MaxPool2d(2)` | `(B, 32, 80, 80)` | Edges, veins, and color gradients |
| Block 2 | 2× (`Conv3×3(64)` + `BN` + `ReLU`) + `MaxPool2d(2)` | `(B, 64, 40, 40)` | Local spots and surface textures |
| Block 3 | 2× (`Conv3×3(128)` + `BN` + `ReLU`) + `MaxPool2d(2)` | `(B, 128, 20, 20)` | Lesion margins and blight patterns |
| Block 4 | 2× (`Conv3×3(256)` + `BN` + `ReLU`) + `MaxPool2d(2)` | `(B, 256, 10, 10)` | High-level pathological structures |
| Block 5 | 1× (`Conv3×3(384)` + `BN` + `ReLU`) + `MaxPool2d(2)` | `(B, 384, 5, 5)` | Compact semantic feature maps |
| Global Pool | `AdaptiveAvgPool2d((1, 1))` + `Flatten` | `(B, 384)` | Spatial aggregation |
| Classifier | `Dropout(0.35)` → `Linear(384, 256)` → `ReLU` → `Dropout(0.25)` → `Linear(256, 38)` | `(B, 38)` | 38-class logit output |

---

## 9. Mathematical Explanation of Convolution and Pooling

A 2D convolution layer applies a learnable kernel $K \in \mathbb{R}^{C_{\text{out}} \times C_{\text{in}} \times k \times k}$ over an input feature map $X$ with stride $s$ and padding $p$:

$$Y_{c, i, j} = \sum_{m=0}^{C_{\text{in}}-1} \sum_{u=0}^{k-1} \sum_{v=0}^{k-1} K_{c, m, u, v} \cdot X_{m, s \cdot i + u - p, s \cdot j + v - p}$$

With $k = 3$, $p = 1$, and $s = 1$, spatial dimensions $(H, W)$ are preserved before pooling. Each `BatchNorm2d` layer normalizes activations per channel across the mini-batch ($\hat{x} = \frac{x - \mu_B}{\sqrt{\sigma_B^2 + \epsilon}}$) followed by learnable scale $\gamma$ and shift $\beta$, stabilizing gradient flow. `MaxPool2d(2, 2)` halves spatial resolution by selecting the maximum activation in each $2 \times 2$ window, providing local translation invariance, while `AdaptiveAvgPool2d((1, 1))` reduces each $5 \times 5$ feature map to a single channel-wise mean scalar.

---

## 10. Training Methodology

Training was performed in `kaggle_nb/plant-disease-classification.ipynb` with deterministic seeds (`SEED = 42`), `torch.amp.autocast` mixed precision, `CrossEntropyLoss`, and resumable checkpointing (`training_checkpoint.pth`) storing model, optimizer, scheduler, and scaler states after every epoch. Best weights (`best_model.pth`) were saved whenever validation accuracy improved.

---

## 11. Hyperparameters

- **Input Size:** `160 × 160 × 3`
- **Batch Size:** `64`
- **Epochs:** `20` (Early stopping patience: `5`)
- **Optimizer:** `AdamW` (`lr = 1e-3`, `weight_decay = 1e-4`)
- **LR Scheduler:** `ReduceLROnPlateau` (`mode="max"`, `factor=0.5`, `patience=2`)
- **Dropout:** `0.35` (feature head), `0.25` (hidden layer)

---

## 12. Experimental Setup

- **Training Compute:** Kaggle GPU session (CUDA + AMP)
- **Local Verification & API Environment:** Python `3.13.5`, PyTorch `2.15.0`, FastAPI `0.165.0`, Uvicorn `0.55.0`
- **Frontend Stack:** React `18.3.1`, TypeScript `5.6.3`, Vite `6.0.5`, Tailwind CSS `4.0.0`

---

## 13. Model Evaluation

Evaluating `best_model.pth` (Epoch 19) across all `17,572` validation images yielded:

| Metric | Value |
| :--- | :--- |
| Validation Accuracy | `99.61%` (`0.996130`) |
| Macro Precision | `99.62%` (`0.996182`) |
| Macro Recall | `99.61%` (`0.996054`) |
| Macro F1 Score | `99.61%` (`0.996107`) |
| Weighted Precision | `99.62%` (`0.996152`) |
| Weighted Recall | `99.61%` (`0.996130`) |
| Weighted F1 Score | `99.61%` (`0.996131`) |

Training progressed smoothly from `63.09%` train / `80.83%` validation accuracy at Epoch 1 to `98.55%` validation accuracy at Epoch 10. After `ReduceLROnPlateau` halved the learning rate to `0.0005` at Epoch 13, validation accuracy reached `99.50%` (Epoch 14) and peaked at `99.61%` (Epoch 19, `val_loss = 0.012469`).

---

## 14. Results and Visualizations

All 10 evaluation figures are stored in `results/figures/`:
1. `accuracy_curve.png` — Training vs Validation Accuracy
2. `loss_curve.png` — Training vs Validation Loss
3. `confusion_matrix.png` — 38-Class Confusion Matrix
4. `classification_report_heatmap.png` — Per-Class Precision, Recall, and F1 Heatmap
5. `per_class_precision.png` — Per-Class Precision Bar Chart
6. `per_class_recall.png` — Per-Class Recall Bar Chart
7. `per_class_f1.png` — Per-Class F1 Score Bar Chart
8. `overall_performance_summary.png` — Aggregate Metrics Bar Chart
9. `sample_predictions.png` — Predictions on Unlabeled 33-Image Test Folder
10. `correct_incorrect_examples.png` — Correct & Misclassified Validation Samples

---

## 15. Backend Architecture

The FastAPI service (`backend/`) separates configuration (`core/config.py`), model lifecycle (`services/model_service.py`), inference (`services/prediction_service.py`), image validation (`utils/image_processing.py`), Pydantic schemas (`schemas/prediction.py`), and routes (`health.py`, `model_info.py`, `prediction.py`, `results.py`). The model is loaded once during startup `lifespan`, automatically downloads `best_model.pth` from `MODEL_DOWNLOAD_URL` if absent locally, validates uploaded `.jpg`/`.jpeg`/`.png` bytes, and runs `model.eval()` under `torch.inference_mode()`.

---

## 16. Frontend Architecture

**PlantCare AI** (`frontend/`) is a responsive React + TypeScript application styled with Tailwind CSS using a botanical off-white and forest-green palette. It provides five views: Overview, Detect Disease (drag-and-drop upload, specimen preview, Top-3 confidence bars, and cold-start error handling), Model Performance (interactive SVG curves and 10-figure gallery with lightbox), Dataset (38-class searchable directory and split-overlap disclosure), and About & Resources.

---

## 17. Deployment Architecture

- **Model Weights:** Hosted via GitHub Releases and fetched via `MODEL_DOWNLOAD_URL` on backend startup.
- **Backend (Render):** Configured via `backend/render.yaml` with `/health` check and CORS origins for Vercel; external `.github/workflows/keep-alive.yml` provides optional scheduled health pings.
- **Frontend (Vercel):** Configured via `frontend/vercel.json` and `VITE_API_BASE_URL`.

---

## 18. Limitations

1. **Offline Augmentation Split Overlap:** `60.84%` of unique validation source IDs share a source leaf with augmented training images, which can inflate validation accuracy relative to truly unseen field images.
2. **Controlled Background Bias:** PlantVillage images are captured primarily on uniform laboratory backgrounds; field photos with complex foliage, shadows, or soil clutter may reduce confidence.
3. **Unlabeled Test Folder:** The 33-image test directory lacks ground-truth labels and therefore serves only for qualitative demonstration.

---

## 19. Future Improvements

1. Re-split the original unaugmented PlantVillage dataset strictly by source leaf ID before applying online augmentations.
2. Fine-tune or augment with field-captured datasets (such as PlantDoc) to improve robustness under natural lighting and cluttered backgrounds.
3. Add Grad-CAM visual saliency maps to the FastAPI response so farmers can see which leaf lesions drove the prediction.

---

## 20. Conclusion

PlantCare AI demonstrates that a compact, custom-designed 5-block CNN (`2.17M` parameters) trained strictly from scratch in PyTorch can achieve `99.61%` validation accuracy across 38 plant disease classes while remaining lightweight enough for real-time CPU inference in a modern FastAPI + React/TypeScript web platform.

---

## 21. References

1. Hughes, D. P., & Salathé, M. (2015). *An open access repository of images on plant health to enable the development of mobile disease diagnostics* (PlantVillage Dataset).
2. Kaggle Dataset: *New Plant Diseases Dataset* (`vipoooool/new-plant-diseases-dataset`).
3. Paszke, A., et al. (2019). *PyTorch: An Imperative Style, High-Performance Deep Learning Library*.
4. He, K., Zhang, X., Ren, S., & Sun, J. (2015). *Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification* (Kaiming Initialization).
