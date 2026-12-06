export interface ModelVersion {
  id: string;
  label: string;
  status: "released" | "upcoming";
  releaseDate: string;
  architecture: string;
  parameters: string;
  inputSize: string;
  epochsTrained: string;
  bestEpoch: string;
  valAccuracy: string;
  macroPrecision: string;
  macroRecall: string;
  macroF1: string;
  weightsFile: string;
  weightsSize: string;
  releaseUrl: string;
  directDownloadUrl: string;
  notes: string;
}

const GITHUB_URL =
  import.meta.env.VITE_GITHUB_REPO_URL ||
  "https://github.com/M-codeR-UMER/Plant-Disease-Classification";

export const MODEL_VERSIONS: ModelVersion[] = [
  {
    id: "v1.0.0",
    label: "v1.0.0 — Custom PlantDiseaseCNN (Active Production)",
    status: "released",
    releaseDate: "2026-11-29",
    architecture: "5-Block Custom CNN (Kaiming Init, From Scratch)",
    parameters: "2,167,046",
    inputSize: "160 × 160 × 3 RGB",
    epochsTrained: "20 Epochs (AMP + AdamW)",
    bestEpoch: "Epoch 19",
    valAccuracy: "99.61%",
    macroPrecision: "99.62%",
    macroRecall: "99.61%",
    macroF1: "99.61%",
    weightsFile: "best_model.pth",
    weightsSize: "8.30 MB",
    releaseUrl: `${GITHUB_URL}/releases/tag/v1.0.0`,
    directDownloadUrl: `${GITHUB_URL}/releases/download/v1.0.0/best_model.pth`,
    notes:
      "Trained completely from scratch on Kaggle GPU across 70,295 training images and evaluated on 17,572 validation images across 38 plant disease and healthy leaf classes.",
  },
  {
    id: "v1.1.0",
    label: "v1.1.0 — Field-Augmented Fine-Tune (Future Upload)",
    status: "upcoming",
    releaseDate: "Planned",
    architecture: "5-Block Custom CNN (From Scratch)",
    parameters: "2,167,046",
    inputSize: "160 × 160 × 3 RGB",
    epochsTrained: "25 Epochs (Planned)",
    bestEpoch: "Pending Training",
    valAccuracy: "Pending",
    macroPrecision: "Pending",
    macroRecall: "Pending",
    macroF1: "Pending",
    weightsFile: "best_model_v1.1.0.pth",
    weightsSize: "To be uploaded",
    releaseUrl: `${GITHUB_URL}/releases`,
    directDownloadUrl: "",
    notes:
      "Planned update incorporating natural-background field leaf samples and stronger illumination/occlusion augmentations to improve real-world farm robustness.",
  },
  {
    id: "v2.0.0",
    label: "v2.0.0 — Clean-Split + Grad-CAM Explainability (Future Upload)",
    status: "upcoming",
    releaseDate: "Planned",
    architecture: "Enhanced Custom CNN + Grad-CAM Hooks",
    parameters: "~2.8M (Planned)",
    inputSize: "224 × 224 × 3 RGB",
    epochsTrained: "30 Epochs (Planned)",
    bestEpoch: "Pending Training",
    valAccuracy: "Pending",
    macroPrecision: "Pending",
    macroRecall: "Pending",
    macroF1: "Pending",
    weightsFile: "best_model_v2.0.0.pth",
    weightsSize: "To be uploaded",
    releaseUrl: `${GITHUB_URL}/releases`,
    directDownloadUrl: "",
    notes:
      "Future major release trained on a strict source-ID de-duplicated train/validation split with visual Grad-CAM lesion attribution maps returned by FastAPI.",
  },
];
