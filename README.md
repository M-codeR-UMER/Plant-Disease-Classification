# PlantCare AI: Plant Disease Detection Using a Custom CNN From Scratch

**Full Name:** Muhammad Alber  
**Student ID:** su92-bscsm-f23-353  
**Section:** BSCS-6A  
**Repository:** https://github.com/M-codeR-UMER/Plant-Disease-Classification

---

## Live Deployment & Project Links

| Resource | Link |
| :--- | :--- |
| **Live Frontend (Vercel)** | https://plant-disease-classification-q211-d4ouy8nuq.vercel.app/ |
| **Live Backend API (Render)** | https://plantcare-ai-backend-1bw7.onrender.com/ |
| **Backend API Docs (Swagger)** | https://plantcare-ai-backend-1bw7.onrender.com/docs |
| **GitHub Repository** | https://github.com/M-codeR-UMER/Plant-Disease-Classification |
| **GitHub Releases (Trained Weights)** | https://github.com/M-codeR-UMER/Plant-Disease-Classification/releases/tag/v1.0.0 |
| **Kaggle Dataset (New Plant Diseases)** | https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset |
| **Original PlantVillage Dataset** | https://github.com/spMohanty/PlantVillage-Dataset |
| **Kaggle Training Notebook** | https://www.kaggle.com/code/albermalikmalber/plant-disease-classification/notebook |
| **Technical Report (PDF)** | https://github.com/M-codeR-UMER/Plant-Disease-Classification/raw/main/docs/PlantCare_AI_Technical_Report.pdf |
| **Technical Report (DOCX)** | https://github.com/M-codeR-UMER/Plant-Disease-Classification/raw/main/docs/PlantCare_AI_Technical_Report.docx |
| **Project Presentation (PPTX)** | https://github.com/M-codeR-UMER/Plant-Disease-Classification/raw/main/docs/plantcare-ai-presentation.pptx |
| **YouTube Demonstration** | https://www.youtube.com/watch?v=_bnuSgkI_Fg |

---

## Project Overview

**PlantCare AI** is a full-stack Deep Learning system that classifies **38 plant leaf disease and healthy categories** across 14 crop species using a **custom Convolutional Neural Network (`PlantDiseaseCNN`) built and trained completely from scratch in PyTorch**. No pretrained weights, transfer learning, or external model architectures (`torchvision.models`, `timm`, ResNet, MobileNet, VGG, EfficientNet) are used.

### Key Results (Validation Set: 17,572 Images)
- **Best Validation Accuracy:** `99.61%` (`0.996130`) at Epoch 19
- **Macro Precision:** `99.62%` (`0.996182`)
- **Macro Recall:** `99.61%` (`0.996054`)
- **Macro F1 Score:** `99.61%` (`0.996107`)
- **Weighted F1 Score:** `99.61%` (`0.996131`)
- **Custom CNN Parameters:** `2,167,046` (all trainable, Kaiming-normal initialized)

---

## Evaluation Visualizations

| Training & Validation Accuracy | Training & Validation Loss |
| :---: | :---: |
| ![Accuracy Curve](results/figures/accuracy_curve.png) | ![Loss Curve](results/figures/loss_curve.png) |

| Confusion Matrix (38 Classes) | Overall Performance Summary |
| :---: | :---: |
| ![Confusion Matrix](results/figures/confusion_matrix.png) | ![Overall Performance Summary](results/figures/overall_performance_summary.png) |

---

## Dataset Source & Structure

- **Kaggle Dataset:** [New Plant Diseases Dataset (`vipoooool/new-plant-diseases-dataset`)](https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset)
- **Original Source:** [PlantVillage Dataset (`spMohanty/PlantVillage-Dataset`)](https://github.com/spMohanty/PlantVillage-Dataset)
- **Training Split:** `70,295` RGB `.JPG` images (`256×256`) across 38 classes (`1,642` to `2,022` per class)
- **Validation Split:** `17,572` RGB `.JPG` images (`256×256`) across 38 aligned classes
- **Unlabeled Test Folder:** `33` `.JPG` images used strictly for inference demonstrations

> **Dataset Limitation Note:** Because the upstream dataset applies offline augmentations prior to splitting, `8,686` of `14,276` unique validation source IDs (`60.84%`) share a source leaf UUID/stem with augmented variants in `train/`. Validation metrics therefore reflect benchmark split performance rather than strictly unseen field photos.

---

## Repository Structure

```text
Plant Disease Classification/
├── artifacts/                  # class_names.json, model_config.json, training_history.json (.pth ignored in git)
├── backend/                    # Modular FastAPI inference service (Render-ready)
│   ├── app/
│   │   ├── api/routes/         # health, model_info, prediction, results, files
│   │   ├── core/               # Environment-based configuration
│   │   ├── model/              # Identical PlantDiseaseCNN definition
│   │   ├── schemas/            # Pydantic request/response models
│   │   ├── services/           # Startup model loader & inference service
│   │   └── utils/              # Image validation & preprocessing
│   ├── render.yaml
│   └── requirements.txt
├── docs/                       # Technical report (.md, .docx, .pdf) and presentation (.pptx)
├── frontend/                   # PlantCare AI React + TypeScript + Tailwind UI (Vercel-ready)
├── kaggle_nb/                  # Kaggle GPU training notebook & kernel-metadata.json
├── results/                    # metrics.json, classification_report.json, predictions.json, figures/*.png
├── scripts/                    # Dataset overlap check, notebook builder, test-folder prediction script
├── src/model/                  # Single source of truth for PlantDiseaseCNN & preprocessing constants
├── tests/                      # Architecture and live FastAPI endpoint tests
├── .env.example
└── requirements.txt
```

---

## Installation & Local Execution

### 1. Python Environment & Backend
```powershell
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
```

Ensure `artifacts/best_model.pth` is present locally (or set `MODEL_DOWNLOAD_URL` in `.env`), then start FastAPI:
```powershell
.\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + TypeScript + Vite)
```powershell
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Kaggle GPU Training & Model Weights

Training is executed via `kaggle_nb/plant-disease-classification.ipynb` ([Kaggle Notebook](https://www.kaggle.com/code/albermalikmalber/plant-disease-classification/notebook)) with CUDA GPU, AMP (`float16`), `AdamW` (`lr=1e-3`, `weight_decay=1e-4`), `ReduceLROnPlateau`, early stopping (`patience=5`), and resumable checkpointing (`training_checkpoint.pth`).

Large binary weights (`best_model.pth`, `8.30 MB`; `final_model.pth`, `8.30 MB`; `training_checkpoint.pth`, `24.9 MB`) are excluded from Git via `.gitignore` and distributed via GitHub Releases. Set `MODEL_DOWNLOAD_URL` on Render to download `best_model.pth` automatically on startup if missing locally.

---

## API Documentation

Live Interactive Swagger Docs: https://plantcare-ai-backend-1bw7.onrender.com/docs

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Backend metadata and documentation links |
| `GET` | `/health` | Service health, model load status, and compute device |
| `GET` | `/api/model-info` | Architecture metadata, input dimensions, and 38 class names |
| `POST` | `/api/predict` | Accepts JPG/JPEG/PNG leaf image, returns predicted class, confidence, and Top-3 |
| `GET` | `/api/results` | Returns training history, validation metrics, and classification report |
| `GET` | `/api/results/figures` | Lists all 10 evaluation PNG figures with static URLs |

---

## Deployment (Render & Vercel)

- **Backend (Render):** Deployed at https://plantcare-ai-backend-1bw7.onrender.com/ using `backend/render.yaml` (`pip install --no-cache-dir -r backend/requirements.txt`, start command `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT`, health check `/health`). An optional GitHub Actions schedule (`.github/workflows/keep-alive.yml`) pings `/health` externally every 14 minutes when `BACKEND_HEALTH_URL` is configured.
- **Frontend (Vercel):** Deployed at https://plant-disease-classification-q211-d4ouy8nuq.vercel.app/ with root directory `frontend`, build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL` pointing to the Render backend.
