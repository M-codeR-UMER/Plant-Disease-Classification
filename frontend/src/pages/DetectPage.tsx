import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useRef, useState } from "react";
import { api } from "../services/api";
import type { PredictionResponse } from "../types/api";

const DEMO_SAMPLES = [
  { filename: "AppleCedarRust4.JPG", label: "Apple · Cedar Rust" },
  { filename: "AppleScab2.JPG", label: "Apple · Apple Scab" },
  { filename: "CornCommonRust1.JPG", label: "Corn · Common Rust" },
  { filename: "PotatoEarlyBlight1.JPG", label: "Potato · Early Blight" },
  { filename: "PotatoHealthy1.JPG", label: "Potato · Healthy" },
  { filename: "TomatoYellowCurlVirus2.JPG", label: "Tomato · Yellow Curl" },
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

  const isNotLeaf = result?.status === "not_a_leaf" || result?.status === "rejected";
  const isUnrecognized = result?.status === "unrecognized";
  const isAccepted = Boolean(result && !isNotLeaf && !isUnrecognized);

  return (
    <div className="space-y-10">
      {/* Page Header & Two-Stage Pipeline Framing */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Live Two-Stage Diagnostic Workbench
          </span>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#122B1E] sm:text-4xl lg:text-[2.65rem]">
            Leaf Disease Detection
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            Upload a plant leaf photograph to run Stage-1 leaf detection and
            cropping followed by Stage-2 Open-Set classification across 38
            supported crop classes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#D7E4D1] bg-white px-4 py-3 text-xs font-semibold text-[#122B1E] shadow-xs">
          <span className="rounded-lg bg-[#EDF3EA] px-2.5 py-1 font-mono text-[#1B6B43]">
            Stage 1: YOLO11x Crop
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#4A6355]" />
          <span className="rounded-lg bg-[#EDF3EA] px-2.5 py-1 font-mono text-[#1B6B43]">
            Stage 2: CNN 160×160 Open-Set
          </span>
        </div>
      </div>

      {/* Curated Instant Dataset Demo Strip */}
      <section className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#122B1E] sm:text-lg">
              Instant Dataset Samples
            </h2>
            <p className="text-sm text-[#3E5749]">
              Click any verified test leaf to run live FastAPI two-stage
              inference immediately.
            </p>
          </div>
          <span className="rounded-full bg-[#EDF3EA] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            6 Test Specimens
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {DEMO_SAMPLES.map((sample) => {
            const isRunning = loading && activeSample === sample.filename;
            const isSelected = selectedFile?.name === sample.filename;
            return (
              <button
                key={sample.filename}
                type="button"
                disabled={loading}
                onClick={() => void handleRunDemoSample(sample.filename)}
                className={`group flex flex-col overflow-hidden rounded-xl border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2 ${
                  isSelected
                    ? "border-[#1B6B43] bg-[#EDF3EA] ring-2 ring-[#1B6B43]/25"
                    : "border-[#E5EDE1] bg-[#F7F9F5] hover:border-[#1B6B43] hover:bg-[#EDF3EA]"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-white">
                  <img
                    src={`/samples/${sample.filename}`}
                    alt={sample.label}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                  {isRunning && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Loader2 className="h-5 w-5 animate-spin text-white" />
                    </div>
                  )}
                </div>
                <div className="p-2.5">
                  <span className="block truncate text-xs font-semibold text-[#122B1E]">
                    {sample.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Balanced 12-Column Workbench (5 cols Input + 7 cols Output) */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Left: Specimen Input & Controls (5 cols) */}
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              1. Specimen Input
            </h2>
            {selectedFile && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4A6355] hover:bg-[#EDF3EA] hover:text-[#122B1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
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
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] ${
                dragActive
                  ? "border-[#1B6B43] bg-[#EDF3EA]"
                  : "border-[#C4D7BE] bg-[#F7F9F5] hover:border-[#1B6B43] hover:bg-[#EDF3EA]"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B6B43]/10 text-[#1B6B43]">
                <ImagePlus className="h-6 w-6" />
              </div>
              <p className="mt-4 text-sm font-bold text-[#122B1E] sm:text-base">
                Drag and drop a leaf image, or click to browse
              </p>
              <p className="mt-1 text-sm text-[#4A6355]">
                Supports JPG, JPEG, and PNG up to 10 MB
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#E5EDE1] bg-[#F7F9F5]">
                <img
                  src={previewUrl}
                  alt="Selected leaf specimen"
                  className="mx-auto max-h-[300px] w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums text-[#4A6355]">
                <span className="truncate">{selectedFile?.name}</span>
                <span>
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
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B6B43] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Two-Stage Inference...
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
                className="rounded-xl border border-[#D7E4D1] bg-white px-4 py-3 text-sm font-semibold text-[#122B1E] transition-colors hover:bg-[#EDF3EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
              >
                Replace
              </button>
            )}
          </div>

          <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4 text-sm text-[#122B1E]">
            <div>
              <span className="block font-semibold">
                Include Cropped Leaf Preview
              </span>
              <span className="block text-xs text-[#4A6355]">
                Returns the Stage-1 YOLO11x leaf crop preview alongside results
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
              If the Render free-tier backend was asleep, the first request may
              take up to 30 seconds to wake.
            </p>
          )}
        </div>

        {/* Right: Diagnostic Output (7 cols) */}
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              2. Diagnostic Output
            </h2>
            {result && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4A6355] hover:bg-[#EDF3EA] hover:text-[#122B1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              <div>
                <p className="font-bold">Request Error</p>
                <p className="mt-1 leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {!error && !result && !loading && (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-8 text-center">
              <p className="text-base font-bold text-[#122B1E]">
                Awaiting Specimen Analysis
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#3E5749]">
                Upload a leaf photograph or pick a sample above to run Stage-1
                YOLO11x leaf detection and Stage-2 Open-Set 38-class screening.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#1B6B43]" />
              <p className="mt-4 text-base font-bold text-[#122B1E]">
                Running Two-Stage Leaf Pipeline
              </p>
              <p className="mt-1 text-sm text-[#4A6355]">
                Detecting leaf regions and evaluating 160×160 RGB Open-Set
                features...
              </p>
            </div>
          )}

          {/* Outcome 1: not_a_leaf (Rose semantic card, zero fabricated disease scores) */}
          {isNotLeaf && result && (
            <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-700 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Not a Leaf
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-rose-800">
                  <Clock className="h-3.5 w-3.5" />
                  {result.inference_time_ms} ms
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-rose-950">
                  No Plant Leaf Detected
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-rose-900 sm:text-base">
                  {result.message ||
                    "YOLO11x did not detect a plant leaf in this upload. Please upload a clearer, closer photograph of a plant leaf."}
                </p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-white/80 p-3.5 font-mono text-xs tabular-nums text-rose-900">
                status: not_a_leaf · PlantDiseaseCNN bypassed (0 classification
                passes)
              </div>
            </div>
          )}

          {/* Outcome 2: unrecognized (Amber semantic card, OSR diagnostics without forcing disease) */}
          {isUnrecognized && result && (
            <div className="space-y-5">
              {result.masked_leaf_base64 && (
                <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    <span>Extracted Stage-1 Leaf Crop</span>
                    <span>
                      {result.hsv_mask_applied
                        ? "HSV Preview Mask"
                        : "Padded BBox Crop"}
                    </span>
                  </div>
                  <img
                    src={result.masked_leaf_base64}
                    alt="Extracted leaf crop"
                    className="mx-auto max-h-44 rounded-lg border border-[#D7E4D1] bg-black object-contain"
                  />
                </div>
              )}

              <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-700 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Unrecognized Leaf Class
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-amber-900">
                    <Clock className="h-3.5 w-3.5" />
                    {result.inference_time_ms} ms
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-[#122B1E]">
                    Outside the 38 Supported Classes
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-amber-900 sm:text-base">
                    {result.message ||
                      "A plant leaf was detected and cropped, but its Open-Set score fell below the calibrated threshold (decision_margin < 0). No disease label is forced."}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["OSR Score", (result.osr_score ?? 0).toFixed(4)],
                    ["Cosine Sim", (result.cosine_similarity ?? 0).toFixed(4)],
                    ["Energy Score", (result.energy_score ?? 0).toFixed(3)],
                    ["Decision Margin", (result.decision_margin ?? 0).toFixed(4)],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl border border-amber-200 bg-white p-3"
                    >
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                        {k}
                      </span>
                      <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#122B1E]">
                        {v}
                      </p>
                    </div>
                  ))}
                </div>

                {typeof result.num_leaves_evaluated === "number" &&
                  result.num_leaves_evaluated > 0 && (
                    <p className="font-mono text-xs tabular-nums text-amber-900">
                      Leaves evaluated: {result.num_leaves_evaluated}
                      {result.leaf_confidence != null
                        ? ` · YOLO leaf conf: ${(result.leaf_confidence * 100).toFixed(1)}%`
                        : ""}
                    </p>
                  )}
              </div>
            </div>
          )}

          {/* Outcome 3: accepted (Emerald-accented diagnostic card + Top-3 + bbox/OSR metadata) */}
          {isAccepted && result && (
            <div className="space-y-5">
              {result.masked_leaf_base64 && (
                <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    <span>Extracted Stage-1 Leaf Crop</span>
                    <span>
                      {result.hsv_mask_applied
                        ? "HSV Preview Mask"
                        : "Padded BBox Crop"}
                    </span>
                  </div>
                  <img
                    src={result.masked_leaf_base64}
                    alt="Extracted leaf crop"
                    className="mx-auto max-h-44 rounded-lg border border-[#D7E4D1] bg-black object-contain"
                  />
                </div>
              )}

              <div
                className={`rounded-2xl border p-6 ${
                  result.is_healthy
                    ? "border-emerald-200 bg-emerald-50/70"
                    : "border-amber-200 bg-amber-50/60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white ${
                      result.is_healthy ? "bg-[#1B6B43]" : "bg-amber-700"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {result.is_healthy ? "Accepted · Healthy Leaf" : "Accepted · Disease Detected"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#4A6355]">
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

                {/* Calibrated Confidence Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#3E5749]">
                    <span className="font-mono">{result.predicted_class}</span>
                    <span className="font-mono tabular-nums text-[#122B1E]">
                      {((result.confidence ?? 0) * 100).toFixed(2)}% confidence
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      className="h-full rounded-full bg-[#1B6B43]"
                      style={{
                        width: `${Math.min(100, (result.confidence ?? 0) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Open-Set & Bounding Box Metadata */}
                {(result.osr_score != null || result.bounding_box != null) && (
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {result.osr_score != null && (
                      <div className="rounded-xl border border-[#D7E4D1] bg-white p-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                          OSR / Margin
                        </span>
                        <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#1B6B43]">
                          {result.osr_score.toFixed(3)} · +
                          {(result.decision_margin ?? 0).toFixed(3)}
                        </p>
                      </div>
                    )}
                    {result.cosine_similarity != null && (
                      <div className="rounded-xl border border-[#D7E4D1] bg-white p-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                          Centroid Cosine
                        </span>
                        <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#122B1E]">
                          {result.cosine_similarity.toFixed(4)}
                        </p>
                      </div>
                    )}
                    {result.leaf_confidence != null && (
                      <div className="rounded-xl border border-[#D7E4D1] bg-white p-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                          YOLO Leaf Box
                        </span>
                        <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[#122B1E]">
                          {(result.leaf_confidence * 100).toFixed(1)}% ·{" "}
                          {result.num_leaves_evaluated ?? 1} crop(s)
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Top-3 Candidate Breakdown */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    Top-3 Class Probabilities
                  </h4>
                  {result.model_version && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF3EA] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1B6B43]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {result.model_version}
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {result.top_3.map((item, idx) => {
                    const pct = (item.confidence * 100).toFixed(2);
                    return (
                      <div
                        key={item.class_name}
                        className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="font-semibold text-[#122B1E]">
                            {idx + 1}. {item.plant} — {item.disease}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#1B6B43]">
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#DCE7D7]">
                          <div
                            className="h-full rounded-full bg-[#1B6B43] transition-all duration-300"
                            style={{
                              width: `${Math.min(100, item.confidence * 100)}%`,
                            }}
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
      </section>
    </div>
  );
}
