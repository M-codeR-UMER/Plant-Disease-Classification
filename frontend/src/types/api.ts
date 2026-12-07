export interface TopPrediction {
  class_name: string;
  plant: string;
  disease: string;
  is_healthy: boolean;
  confidence: number;
}

export interface PredictionResponse {
  status?: "accepted" | "rejected";
  message?: string | null;
  leaf_detected?: boolean;
  leaf_confidence?: number | null;
  bounding_box?: number[] | null;
  hsv_mask_applied?: boolean;
  masked_leaf_base64?: string | null;

  predicted_class?: string | null;
  plant?: string | null;
  disease?: string | null;
  is_healthy?: boolean | null;
  confidence?: number | null;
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
  accuracy: number;
  macro_precision: number;
  macro_recall: number;
  macro_f1: number;
  weighted_precision: number;
  weighted_recall: number;
  weighted_f1: number;
  best_epoch: number;
  num_validation_samples: number;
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
