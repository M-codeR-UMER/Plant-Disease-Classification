export interface TopPrediction {
  class_name: string;
  plant: string;
  disease: string;
  is_healthy: boolean;
  confidence: number;
}

export interface PredictionResponse {
  status?: "not_a_leaf" | "unrecognized" | "accepted" | "rejected";
  message?: string | null;
  leaf_detected?: boolean;
  is_known?: boolean | null;
  leaf_confidence?: number | null;
  bounding_box?: number[] | null;
  num_leaves_evaluated?: number;
  hsv_mask_applied?: boolean;
  masked_leaf_base64?: string | null;

  predicted_class?: string | null;
  plant?: string | null;
  disease?: string | null;
  is_healthy?: boolean | null;
  confidence?: number | null;
  osr_score?: number | null;
  cosine_similarity?: number | null;
  energy_score?: number | null;
  decision_margin?: number | null;
  model_version?: string | null;
  top_3: TopPrediction[];
  inference_time_ms: number;
  filename?: string;
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  device: string;
  cuda_available: boolean;
  num_classes: number;
}

export interface ModelInfoResponse {
  model_name: string;
  version: string;
  architecture_type: string;
  pretrained: boolean;
  num_classes: number;
  in_channels: number;
  image_size: number;
  total_parameters?: number;
  class_names: string[];
}

export interface FigureItem {
  filename: string;
  title: string;
  url: string;
}

export interface FiguresResponse {
  count: number;
  figures: FigureItem[];
}

export interface EvaluationMetrics {
  version?: string;
  accuracy: number;
  holdout_id_eval_accuracy?: number;
  macro_precision: number;
  macro_recall: number;
  macro_f1: number;
  weighted_precision: number;
  weighted_recall: number;
  weighted_f1: number;
  best_epoch: number;
  num_validation_samples: number;
  is_synthetic_ood_fallback?: boolean;
  calibration_quality?: string;
  leaf_detector_used?: boolean;
  ood_auroc?: number;
  fpr_at_95_tpr?: number;
  raw_osr_auroc?: number;
  known_leaf_acceptance_rate?: number;
  unknown_leaf_rejection_rate?: number;
  rule_balanced_accuracy?: number;
  rule_f1?: number;
}

export interface TrainingHistory {
  train_loss: number[];
  val_loss: number[];
  train_acc: number[];
  val_acc: number[];
  lr: number[];
}

export interface ResultsResponse {
  metrics: EvaluationMetrics;
  training_history: TrainingHistory;
  classification_report: Record<string, unknown>;
  predictions: {
    test_predictions?: Array<{
      filename: string;
      predicted_class: string;
      confidence: number;
    }>;
  };
  evaluation_summary: Record<string, unknown>;
}

export interface UploadedFileItem {
  id: string;
  original_name: string;
  saved_as: string;
  file_type: "document" | "slide";
  url: string;
  local_path: string;
  size_bytes: number;
}

export interface FilesListResponse {
  count: number;
  open_local_enabled: boolean;
  files: UploadedFileItem[];
}

export interface OpenLocalResponse {
  status: string;
  saved_as: string;
  local_path: string;
}
