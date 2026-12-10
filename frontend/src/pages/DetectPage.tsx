import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { api } from "../services/api";
import type { PredictionResponse } from "../types/api";

const DEMO_SAMPLES = [
  {
    filename: "AppleCedarRust4.JPG",
    label: "Apple · Cedar Rust",
  },
  {
    filename: "AppleScab2.JPG",
    label: "Apple · Apple Scab",
  },
  {
    filename: "CornCommonRust1.JPG",
    label: "Corn · Common Rust",
  },
  {
    filename: "PotatoEarlyBlight1.JPG",
    label: "Potato · Early Blight",
  },
  {
    filename: "PotatoHealthy1.JPG",
    label: "Potato · Healthy",
  },
  {
    filename: "TomatoYellowCurlVirus2.JPG",
    label: "Tomato · Yellow Curl",
  },
] as const;

export function DetectPage() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const [includeMasked, setIncludeMasked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const validTypes = ["image/jpeg", "image/jpg", "image/png"];
    const validExt = /\.(jpg|jpeg|png)$/i.test(file.name);
    if (!validTypes.includes(file.type) && !validExt) {
      setError("Please select a valid JPG, JPEG, or PNG leaf image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be 10 MB or smaller.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handlePredict = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);
    try {
      const prediction = await api.predictDisease(selectedFile, includeMasked);
      setResult(prediction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Prediction request failed. Please verify the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRunDemoSample = async (filename: string) => {
    setLoading(true);
    setActiveSample(filename);
    setError(null);
    setResult(null);
    try {
      const resp = await fetch(`/samples/${filename}`);
      if (!resp.ok) {
        throw new Error(`Could not load demo image ${filename}.`);
      }
      const blob = await resp.blob();
      const file = new File([blob], filename, { type: "image/jpeg" });
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));

      const prediction = await api.predictDisease(file, includeMasked);
      setResult(prediction);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Demo prediction failed. Please verify the backend is running."
      );
    } finally {
      setLoading(false);
      setActiveSample(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
          Leaf Disease Detection Workbench
        </h1>
        <p className="mt-1.5 text-sm text-[#4A6355]">
          Upload a plant leaf photograph to run live inference through the
          custom PyTorch CNN backend.
        </p>
      </div>

      {/* One-Click Verified Dataset Demo */}
      <div className="rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-[#122B1E]">
              Instant Dataset Demo (100% Verified Test Samples)
            </h2>
            <p className="text-xs text-[#4A6355]">
              Click any sample leaf from the dataset to load it and run live
              FastAPI CNN inference automatically.
            </p>
          </div>
          <span className="rounded-full bg-[#E7F0E3] px-2.5 py-1 text-[11px] font-semibold text-[#1B6B43]">
            6 Curated Samples
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {DEMO_SAMPLES.map((sample) => {
            const isRunning = loading && activeSample === sample.filename;
            const isSelected = selectedFile?.name === sample.filename;
            return (
              <button
                key={sample.filename}
                type="button"
                disabled={loading}
                onClick={() => void handleRunDemoSample(sample.filename)}
                className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
                  isSelected
                    ? "border-[#1B6B43] bg-[#EDF3EA] ring-2 ring-[#1B6B43]/25"
                    : "border-[#D7E4D1] bg-[#F7F9F5] hover:border-[#1B6B43] hover:bg-[#EDF3EA]"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-white">
                  <img
                    src={`/samples/${sample.filename}`}
                    alt={sample.label}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  {isRunning && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                      <Loader2 className="h-5 w-5 animate-spin text-white" />
                    </div>
                  )}
                </div>
                <div className="p-2">
                  <span className="block truncate text-[11px] font-semibold text-[#122B1E]">
                    {sample.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload & Specimen Preview */}
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#4A6355]">
              1. Specimen Input
            </h2>
            {selectedFile && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#4A6355] hover:bg-[#EDF3EA] hover:text-[#122B1E]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />

          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  inputRef.current?.click();
                }
              }}
              className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-[#1B6B43] bg-[#E5F2E1]"
                  : "border-[#C4D7BE] bg-[#F7F9F5] hover:border-[#1B6B43] hover:bg-[#EDF3EA]"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B6B43]/10 text-[#1B6B43]">
                <ImagePlus className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#122B1E]">
                Drag and drop a leaf image here, or click to browse
              </p>
              <p className="mt-1 text-xs text-[#4A6355]">
                Supports JPG, JPEG, and PNG up to 10 MB
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[#D7E4D1] bg-[#F7F9F5]">
                <img
                  src={previewUrl}
                  alt="Selected leaf specimen"
                  className="mx-auto max-h-[300px] w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6355]">
                <span className="truncate font-mono">{selectedFile?.name}</span>
                <span className="font-mono">
                  {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : ""}
                </span>
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!selectedFile || loading}
              onClick={handlePredict}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B6B43] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#145233] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running CNN Inference...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze Leaf
                </>
              )}
            </button>
            {selectedFile && (
              <button
                type="button"
                disabled={loading}
                onClick={() => inputRef.current?.click()}
                className="rounded-xl border border-[#C4D7BE] bg-white px-4 py-3 text-sm font-medium text-[#122B1E] hover:bg-[#EDF3EA]"
              >
                Replace
              </button>
            )}
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] px-4 py-3 text-sm text-[#122B1E]">
            <div>
              <span className="block font-semibold">
                Show Leaf Crop &amp; Background Mask Preview
              </span>
              <span className="block text-xs text-[#4A6355]">
                Displays the OpenCV background-removed leaf sent to PlantDiseaseCNN
              </span>
            </div>
            <input
              type="checkbox"
              checked={includeMasked}
              onChange={(e) => setIncludeMasked(e.target.checked)}
              className="h-4 w-4 accent-[#1B6B43]"
            />
          </label>

          {loading && (
            <p className="mt-3 text-xs text-[#4A6355]">
              Note: If the Render free-tier backend was asleep, the first
              request may take up to 30 seconds while the server wakes up.
            </p>
          )}
        </div>

        {/* Diagnostic Output */}
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#4A6355]">
              2. Diagnostic Output
            </h2>
            {result && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#4A6355] hover:bg-[#EDF3EA]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold">Inference Error</p>
                <p className="mt-0.5 text-xs leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {!error && !result && !loading && (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-[#E5EDE1] bg-[#F7F9F5] p-6 text-center">
              <p className="text-sm font-semibold text-[#122B1E]">
                Awaiting Specimen Analysis
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#4A6355]">
                Upload a leaf image on the left and click Analyze Leaf to view
                the predicted disease class, confidence score, and Top-3
                probability breakdown.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-[#E5EDE1] bg-[#F7F9F5] p-6 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1B6B43]" />
              <p className="mt-3 text-sm font-semibold text-[#122B1E]">
                Processing 160×160 RGB Tensor
              </p>
              <p className="mt-1 text-xs text-[#4A6355]">
                Evaluating 5 convolutional feature blocks...
              </p>
            </div>
          )}

          {result && (result.status === "not_a_leaf" || result.status === "rejected") && (
            <div className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-950">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              <div>
                <p className="text-base font-bold">Non-Leaf Image Rejected (Stage-0 Gate)</p>
                <p className="mt-1 text-sm leading-relaxed text-red-900">
                  {result.message ||
                    "No plant leaf detected. Please upload a clear photograph containing a plant leaf."}
                </p>
                <p className="mt-2 font-mono text-xs text-red-800">
                  Status: not_a_leaf · PlantDiseaseCNN bypassed ({result.inference_time_ms} ms)
                </p>
              </div>
            </div>
          )}

          {result && result.status === "unrecognized" && (
            <div className="space-y-5">
              {result.masked_leaf_base64 && (
                <div className="rounded-2xl border border-[#D7E4D1] bg-[#F7F9F5] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    <span>Extracted Leaf Crop</span>
                    <span>
                      {result.hsv_mask_applied ? "HSV Preview Mask" : "Padded BBox Crop"}
                    </span>
                  </div>
                  <img
                    src={result.masked_leaf_base64}
                    alt="Extracted leaf crop"
                    className="mx-auto max-h-44 rounded-xl border border-[#D7E4D1] bg-black object-contain"
                  />
                </div>
              )}

              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-3 py-1 text-xs font-bold text-white">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Unrecognizable Class (Outside 38 Trained Classes)
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-amber-900">
                    <Clock className="h-3.5 w-3.5" />
                    {result.inference_time_ms} ms
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-extrabold text-[#122B1E]">
                  Unknown Plant Species or Untrained Condition
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-amber-900">
                  {result.message ||
                    "A valid leaf was detected and cropped, but Open-Set calibration determined it does not belong to any of the 38 supported classes."}
                </p>
                <p className="mt-3 font-mono text-xs text-amber-900">
                  OSR Score: <strong>{(result.osr_score ?? 0).toFixed(3)}</strong> · Cosine Sim:{" "}
                  <strong>{(result.cosine_similarity ?? 0).toFixed(3)}</strong> · Margin:{" "}
                  <strong>{(result.decision_margin ?? 0).toFixed(3)}</strong>
                  {typeof result.num_leaves_evaluated === "number" && result.num_leaves_evaluated > 0
                    ? ` · Leaves Checked: ${result.num_leaves_evaluated}`
                    : ""}
                </p>
              </div>
            </div>
          )}

          {result &&
            result.status !== "not_a_leaf" &&
            result.status !== "rejected" &&
            result.status !== "unrecognized" && (
            <div className="space-y-5">
              {result.masked_leaf_base64 && (
                <div className="rounded-2xl border border-[#D7E4D1] bg-[#F7F9F5] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    <span>Processed Leaf Input (Cropped &amp; Masked)</span>
                    <span>
                      {result.hsv_mask_applied ? "HSV Mask Applied" : "BBox Crop"}
                    </span>
                  </div>
                  <img
                    src={result.masked_leaf_base64}
                    alt="Masked leaf input"
                    className="mx-auto max-h-44 rounded-xl border border-[#D7E4D1] bg-black object-contain"
                  />
                </div>
              )}

              <div
                className={`rounded-2xl border p-5 ${
                  result.is_healthy
                    ? "border-emerald-200 bg-emerald-50/70"
                    : "border-amber-200 bg-amber-50/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                      result.is_healthy
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-600 text-white"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {result.is_healthy ? "Healthy Leaf" : "Disease Detected"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[#4A6355]">
                    <Clock className="h-3.5 w-3.5" />
                    {result.inference_time_ms} ms
                  </span>
                </div>

                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                  {result.plant}
                </p>
                <h3 className="mt-0.5 text-2xl font-extrabold text-[#122B1E]">
                  {result.disease}
                </h3>
                <p className="mt-2 font-mono text-xs text-[#4A6355]">
                  Class ID: {result.predicted_class} · Confidence:{" "}
                  <strong className="text-[#122B1E]">
                    {((result.confidence ?? 0) * 100).toFixed(2)}%
                  </strong>
                </p>
              </div>

              <div>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                  Top 3 Predictions
                </h4>
                <div className="space-y-3">
                  {result.top_3.map((item, idx) => {
                    const pct = (item.confidence * 100).toFixed(2);
                    return (
                      <div
                        key={item.class_name}
                        className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-[#122B1E]">
                            {idx + 1}. {item.plant} — {item.disease}
                          </span>
                          <span className="font-mono text-xs font-bold text-[#1B6B43]">
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCE7D7]">
                          <div
                            className="h-full rounded-full bg-[#1B6B43] transition-all duration-300"
                            style={{ width: `${Math.min(100, item.confidence * 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
