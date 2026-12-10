export interface OpenSetCalibrationSummary {
  evaluationProtocol: string;
  ruleAlignedAuroc: string;
  ruleAlignedFpr95: string;
  rawOsrAuroc: string;
  knownLeafAcceptanceRate: string;
  unknownLeafRejectionRate: string;
  ruleBalancedAccuracy: string;
  ruleF1: string;
  temperature: string;
  osrThreshold: string;
  minCalibratedProb: string;
  minCosineSimilarity: string;
  valLeafCropRate: string;
  oodLeafCropRate: string;
  oodSourcesSummary: string;
  idEvalSamples: number;
  oodEvalSamples: number;
  isSyntheticFallback: boolean;
  leafDetectorUsed: boolean;
}

export interface ModelVersion {
  id: string;
  label: string;
  status: "released" | "archived";
  releaseDate: string;
  architecture: string;
  parameters: string;
  inputSize: string;
  epochsTrained: string;
  bestEpoch: string;
  valAccuracy: string;
  holdoutAccuracy?: string;
  macroPrecision: string;
  macroRecall: string;
  macroF1: string;
  weightedPrecision: string;
  weightedRecall: string;
  weightedF1: string;
  weightsFile: string;
  weightsSize: string;
  releaseUrl: string;
  directDownloadUrl: string;
  notes: string;
  openSetMetrics?: OpenSetCalibrationSummary;
}

const GITHUB_URL =
  import.meta.env.VITE_GITHUB_REPO_URL ||
  "https://github.com/M-codeR-UMER/Plant-Disease-Classification";

export const MODEL_VERSIONS: ModelVersion[] = [
  {
    id: "v2.0.0",
    label: "v2.0.0 — Two-Stage YOLO11x Gate + Open-Set PlantDiseaseCNN (Active Production)",
    status: "released",
    releaseDate: "2026-12-10",
    architecture: "YOLO11x Leaf Gate + 5-Block Custom CNN (Open-Set Calibrated, float32)",
    parameters: "2,167,046",
    inputSize: "160 × 160 × 3 RGB (float32)",
    epochsTrained: "22 Epochs (AMP + AdamW + CosineAnnealingLR + Label Smoothing 0.05)",
    bestEpoch: "Epoch 20",
    valAccuracy: "99.41%",
    holdoutAccuracy: "99.37%",
    macroPrecision: "99.42%",
    macroRecall: "99.39%",
    macroF1: "99.40%",
    weightedPrecision: "99.42%",
    weightedRecall: "99.41%",
    weightedF1: "99.41%",
    weightsFile: "best_model.pth",
    weightsSize: "8.30 MB",
    releaseUrl: `${GITHUB_URL}/releases/tag/v2.0.0`,
    directDownloadUrl: `${GITHUB_URL}/releases/download/v2.0.0/best_model.pth`,
    notes:
      "Production two-stage pipeline: Stage-0 YOLO11x leaf detection and padded cropping (99.75% validation crop rate) followed by pure float32 PlantDiseaseCNN v2.0.0 with Temperature Scaling (T=0.6325), Energy Scoring, and 38-class L2-normalized penultimate feature centroids calibrated on a strict disjoint 50/50 stratified holdout against 3,000 external Mango and Rice unknown leaves.",
    openSetMetrics: {
      evaluationProtocol: "Disjoint Stratified 50% / 50% Holdout",
      ruleAlignedAuroc: "99.20%",
      ruleAlignedFpr95: "2.11%",
      rawOsrAuroc: "99.25%",
      knownLeafAcceptanceRate: "96.65%",
      unknownLeafRejectionRate: "96.80%",
      ruleBalancedAccuracy: "96.73%",
      ruleF1: "98.03%",
      temperature: "0.6325",
      osrThreshold: "0.8110",
      minCalibratedProb: "0.8658",
      minCosineSimilarity: "0.7056",
      valLeafCropRate: "99.75%",
      oodLeafCropRate: "77.37%",
      oodSourcesSummary: "2,880 Mango + 120 Rice unknown leaves (0 corrupt dropped)",
      idEvalSamples: 8786,
      oodEvalSamples: 1500,
      isSyntheticFallback: false,
      leafDetectorUsed: true,
    },
  },
  {
    id: "v1.0.0",
    label: "v1.0.0 — Custom PlantDiseaseCNN Closed-Set Baseline",
    status: "archived",
    releaseDate: "2026-11-29",
    architecture: "5-Block Custom CNN (Kaiming Init, From Scratch)",
    parameters: "2,167,046",
    inputSize: "160 × 160 × 3 RGB",
    epochsTrained: "20 Epochs (AMP + AdamW + ReduceLROnPlateau)",
    bestEpoch: "Epoch 19",
    valAccuracy: "99.61%",
    macroPrecision: "99.62%",
    macroRecall: "99.61%",
    macroF1: "99.61%",
    weightedPrecision: "99.62%",
    weightedRecall: "99.61%",
    weightedF1: "99.61%",
    weightsFile: "best_model.pth",
    weightsSize: "8.30 MB",
    releaseUrl: `${GITHUB_URL}/releases/tag/v1.0.0`,
    directDownloadUrl: `${GITHUB_URL}/releases/download/v1.0.0/best_model.pth`,
    notes:
      "Initial closed-set baseline trained from scratch on Kaggle GPU across 70,295 training images and evaluated on 17,572 uncropped validation images across 38 plant disease and healthy leaf classes (without Open-Set unknown leaf rejection).",
  },
];
