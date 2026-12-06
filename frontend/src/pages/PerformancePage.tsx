import { AlertCircle, Clock, Loader2, Maximize2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { MetricChart } from "../components/MetricChart";
import { MODEL_VERSIONS } from "../data/modelVersions";
import { api } from "../services/api";
import type { FiguresResponse, ModelInfoResponse, ResultsResponse } from "../types/api";

export function PerformancePage() {
  const [selectedVersionId, setSelectedVersionId] = useState<string>(
    MODEL_VERSIONS[0].id
  );
  const [results, setResults] = useState<ResultsResponse | null>(null);
  const [figures, setFigures] = useState<FiguresResponse | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<{ url: string; title: string } | null>(
    null
  );

  const selectedVersion =
    MODEL_VERSIONS.find((v) => v.id === selectedVersionId) ?? MODEL_VERSIONS[0];

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [resData, figData, infoData] = await Promise.all([
          api.getResults(),
          api.getFigures(),
          api.getModelInfo(),
        ]);
        if (!active) return;
        setResults(resData);
        setFigures(figData);
        setModelInfo(infoData);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load evaluation results from backend."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-[#D7E4D1] bg-white p-8">
        <Loader2 className="h-8 w-8 animate-spin text-[#1B6B43]" />
        <p className="mt-3 text-sm font-medium text-[#4A6355]">
          Loading validation metrics and evaluation figures...
        </p>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
        <div>
          <p className="font-semibold">Unable to Load Model Performance</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      </div>
    );
  }

  const { metrics, training_history: history } = results;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
            Model Performance &amp; Evaluation
          </h1>
          <p className="mt-1.5 text-base text-[#4A6355]">
            {selectedVersion.status === "released"
              ? `Actual validation metrics for ${selectedVersion.id} recorded on ${metrics.num_validation_samples.toLocaleString()} images (best checkpoint at Epoch ${metrics.best_epoch}).`
              : `Viewing planned configuration for ${selectedVersion.id}.`}
          </p>
        </div>

        <div className="w-full sm:w-80">
          <label
            htmlFor="perf-version-select"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#4A6355]"
          >
            Model Version
          </label>
          <select
            id="perf-version-select"
            value={selectedVersionId}
            onChange={(e) => setSelectedVersionId(e.target.value)}
            className="w-full rounded-xl border border-[#C4D7BE] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#122B1E] shadow-xs focus:border-[#1B6B43] focus:outline-none"
          >
            {MODEL_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedVersion.status !== "released" ? (
        <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-amber-700" />
            <h2 className="text-lg font-bold">
              {selectedVersion.id} · Upcoming Model Release
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-amber-900">
            {selectedVersion.notes}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-sm">
              <span className="text-xs font-bold uppercase text-amber-700">
                Planned Input Size
              </span>
              <p className="mt-1 font-mono font-bold text-[#122B1E]">
                {selectedVersion.inputSize}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-sm">
              <span className="text-xs font-bold uppercase text-amber-700">
                Planned Schedule
              </span>
              <p className="mt-1 font-mono font-bold text-[#122B1E]">
                {selectedVersion.epochsTrained}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-white p-3.5 text-sm">
              <span className="text-xs font-bold uppercase text-amber-700">
                Weights Artifact
              </span>
              <p className="mt-1 font-mono font-bold text-[#122B1E]">
                {selectedVersion.weightsFile}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedVersionId("v1.0.0")}
            className="rounded-xl bg-[#1B6B43] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#145333]"
          >
            View Active v1.0.0 Metrics
          </button>
        </div>
      ) : (
        <>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Validation Accuracy", val: `${(metrics.accuracy * 100).toFixed(2)}%` },
          { label: "Macro Precision", val: `${(metrics.macro_precision * 100).toFixed(2)}%` },
          { label: "Macro Recall", val: `${(metrics.macro_recall * 100).toFixed(2)}%` },
          { label: "Macro F1 Score", val: `${(metrics.macro_f1 * 100).toFixed(2)}%` },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              {card.label}
            </span>
            <p className="mt-2 font-mono text-3xl font-bold text-[#1B6B43]">
              {card.val}
            </p>
          </div>
        ))}
      </div>

      {/* Interactive Training Curves */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MetricChart
          title="Training vs Validation Accuracy"
          trainValues={history.train_acc}
          valValues={history.val_acc}
          yLabel="Accuracy"
          formatAsPercent
        />
        <MetricChart
          title="Training vs Validation Loss"
          trainValues={history.train_loss}
          valValues={history.val_loss}
          yLabel="Cross-Entropy Loss"
        />
      </div>

      {/* Architecture Summary */}
      {modelInfo && (
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Custom Architecture Summary
          </h2>
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <span className="text-xs text-[#4A6355]">Model</span>
              <p className="font-mono font-semibold text-[#122B1E]">
                {modelInfo.model_name}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#4A6355]">Pretrained</span>
              <p className="font-mono font-semibold text-[#122B1E]">
                {modelInfo.pretrained ? "Yes" : "No (From Scratch)"}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#4A6355]">Input Shape</span>
              <p className="font-mono font-semibold text-[#122B1E]">
                {modelInfo.in_channels}×{modelInfo.image_size}×{modelInfo.image_size}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#4A6355]">Output Classes</span>
              <p className="font-mono font-semibold text-[#122B1E]">
                {modelInfo.num_classes}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#4A6355]">Parameters</span>
              <p className="font-mono font-semibold text-[#122B1E]">
                {modelInfo.total_parameters?.toLocaleString() ?? "2,167,046"}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#4A6355]">Weighted F1</span>
              <p className="font-mono font-semibold text-[#1B6B43]">
                {(metrics.weighted_f1 * 100).toFixed(2)}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation PNG Gallery */}
      {figures && figures.figures.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Generated Evaluation Figures ({figures.count})
          </h2>
          <div className="grid gap-5 md:grid-cols-2">
            {figures.figures.map((fig) => (
              <div
                key={fig.filename}
                className="group overflow-hidden rounded-2xl border border-[#D7E4D1] bg-white shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-[#E5EDE1] px-4 py-3">
                  <h3 className="text-sm font-semibold text-[#122B1E]">
                    {fig.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxUrl({ url: fig.url, title: fig.title })
                    }
                    className="rounded-lg p-1.5 text-[#4A6355] hover:bg-[#EDF3EA] hover:text-[#122B1E]"
                    aria-label={`Expand ${fig.title}`}
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="bg-white p-3">
                  <img
                    src={fig.url}
                    alt={fig.title}
                    loading="lazy"
                    className="w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

        </>
      )}

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="max-h-[90vh] max-w-5xl overflow-auto rounded-2xl bg-white p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-[#122B1E]">{lightboxUrl.title}</h3>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="rounded-lg p-1.5 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={lightboxUrl.url}
              alt={lightboxUrl.title}
              className="max-h-[78vh] w-auto rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
