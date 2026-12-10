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

export interface VersionTrainingHistory {
  train_acc: number[];
  val_acc: number[];
  train_loss: number[];
  val_loss: number[];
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
  trainingHistory: VersionTrainingHistory;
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
    trainingHistory: {
      train_acc: [
        0.576414, 0.846646, 0.908642, 0.933039, 0.949171, 0.960324, 0.970055,
        0.97482, 0.979714, 0.982374, 0.985291, 0.988392, 0.989558, 0.991849,
        0.993271, 0.993954, 0.995092, 0.995832, 0.996401, 0.996728, 0.996813,
        0.997027,
      ],
      val_acc: [
        0.843501, 0.935409, 0.939449, 0.969725, 0.963294, 0.984293, 0.969554,
        0.983667, 0.98748, 0.990553, 0.992488, 0.993228, 0.996813, 0.995846,
        0.996585, 0.996585, 0.997439, 0.998179, 0.998236, 0.998463, 0.99835,
        0.998407,
      ],
      train_loss: [
        1.707683, 0.905128, 0.734016, 0.661032, 0.613425, 0.576893, 0.547216,
        0.527555, 0.509269, 0.496229, 0.483545, 0.471465, 0.463735, 0.453472,
        0.447868, 0.442338, 0.436946, 0.434215, 0.430558, 0.428453, 0.426732,
        0.426247,
      ],
      val_loss: [
        0.529398, 0.241666, 0.237289, 0.12921, 0.154741, 0.087418, 0.14257,
        0.089652, 0.082116, 0.071322, 0.058572, 0.057583, 0.041767, 0.046676,
        0.041803, 0.051608, 0.040697, 0.039902, 0.036569, 0.038096, 0.037716,
        0.036661,
      ],
    },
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
    trainingHistory: {
      train_acc: [
        0.630898, 0.861768, 0.908571, 0.930066, 0.942912, 0.949726, 0.957579,
        0.962814, 0.967124, 0.969002, 0.972473, 0.973981, 0.976385, 0.98687,
        0.987894, 0.987937, 0.988776, 0.988378, 0.989871, 0.989729,
      ],
      val_acc: [
        0.808275, 0.918507, 0.917824, 0.93114, 0.933189, 0.957375, 0.976212,
        0.972172, 0.983781, 0.985545, 0.969326, 0.979911, 0.970749, 0.994992,
        0.990041, 0.995561, 0.995106, 0.994252, 0.99613, 0.994423,
      ],
      train_loss: [
        1.229417, 0.428587, 0.283247, 0.215581, 0.174079, 0.153122, 0.12962,
        0.113584, 0.10216, 0.09877, 0.085406, 0.080754, 0.073394, 0.039466,
        0.036658, 0.036963, 0.035165, 0.035205, 0.03132, 0.032353,
      ],
      val_loss: [
        0.58056, 0.249685, 0.252251, 0.202451, 0.216124, 0.129206, 0.06989,
        0.082048, 0.049398, 0.04185, 0.09137, 0.062961, 0.087486, 0.015282,
        0.030937, 0.01432, 0.016056, 0.017441, 0.012469, 0.019426,
      ],
    },
  },
];
