import type {
  FiguresResponse,
  FilesListResponse,
  HealthResponse,
  ModelInfoResponse,
  OpenLocalResponse,
  PredictionResponse,
  ResultsResponse,
  UploadedFileItem,
} from "../types/api";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
    if (!response.ok) {
      let detail = `Request failed (${response.status})`;
      try {
        const errBody = await response.json();
        if (errBody?.detail) {
          detail = String(errBody.detail);
        }
      } catch {
        // Ignore JSON parse failure
      }
      throw new Error(detail);
    }
    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "The backend took too long to respond (Render free tier may be waking up). Please retry in a few seconds."
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  getHealth: () => requestJson<HealthResponse>("/health"),
  getModelInfo: () => requestJson<ModelInfoResponse>("/api/model-info"),
  getResults: (version?: string) => {
    const q = version ? `?version=${encodeURIComponent(version)}` : "";
    return requestJson<ResultsResponse>(`/api/results${q}`);
  },
  getFigures: (version?: string) => {
    const q = version ? `?version=${encodeURIComponent(version)}` : "";
    return requestJson<FiguresResponse>(`/api/results/figures${q}`);
  },
  predictDisease: (file: File, includeMasked = false, version?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    const params = new URLSearchParams();
    if (includeMasked) params.set("include_masked", "true");
    if (version) params.set("version", version);
    const qs = params.toString();
    const query = qs ? `?${qs}` : "";
    return requestJson<PredictionResponse>(`/api/predict${query}`, {
      method: "POST",
      body: formData,
    });
  },
  listFiles: () => requestJson<FilesListResponse>("/api/files"),
  uploadFile: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return requestJson<UploadedFileItem>("/api/files/upload", {
      method: "POST",
      body: formData,
    });
  },
  openLocalFile: (savedAs: string) =>
    requestJson<OpenLocalResponse>(
      `/api/files/open-local/${encodeURIComponent(savedAs)}`,
      { method: "POST" }
    ),
};
