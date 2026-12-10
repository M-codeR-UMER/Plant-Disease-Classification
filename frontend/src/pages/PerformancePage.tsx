import { AlertCircle, Loader2, Maximize2, ShieldAlert, ShieldCheck, X } from "lucide-react";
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
          api.getResults(selectedVersionId),
          api.getFigures(selectedVersionId),
          api.getModelInfo().catch(() => null),
        ]);
        if (!active) return;
        setResults(resData);
        setFigures(figData);
        setModelInfo(infoData);
      } catch (err) {
        if (!active) return;
        setResults(null);
        setFigures(null);
        setError(
          err instanceof Error
            ? err.message
            : "Could not load live evaluation figures from backend."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [selectedVersionId]);

  const openSet = selectedVersion.openSetMetrics;
  const history =
    results?.training_history && results.training_history.train_acc?.length > 0
      ? results.training_history
      : selectedVersion.trainingHistory;

  const valSamples = results?.metrics?.num_validation_samples ?? 17572;
  const bestEpochLabel = results?.metrics?.best_epoch
    ? `Epoch ${results.metrics.best_epoch}`
    : selectedVersion.bestEpoch;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Validation &amp; Open-Set Benchmarks
          </span>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#122B1E] sm:text-4xl lg:text-[2.65rem]">
            Model Performance &amp; Evaluation
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            Validation metrics for {selectedVersion.id} across{" "}
            <span className="font-mono tabular-nums">{valSamples.toLocaleString()}</span> images (best checkpoint: {bestEpochLabel}).
          </p>
        </div>

        <div className="w-full sm:w-96">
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

      {error && !results && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">
              Live Backend Figures Unavailable — Showing Verified Exported Metrics &amp; Curves
            </p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {/* 1. Closed-Set Classification Summary Cards (Identical structure for v1.0.0 and v2.0.0) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Validation Accuracy",
            val: results
              ? `${(results.metrics.accuracy * 100).toFixed(2)}%`
              : selectedVersion.valAccuracy,
            sub: selectedVersion.holdoutAccuracy
              ? `Holdout ID Eval: ${selectedVersion.holdoutAccuracy}`
              : `Uncropped 38-Class Valid (${bestEpochLabel})`,
          },
          {
            label: "Macro Precision",
            val: results
              ? `${(results.metrics.macro_precision * 100).toFixed(2)}%`
              : selectedVersion.macroPrecision,
            sub: `Weighted: ${selectedVersion.weightedPrecision}`,
          },
          {
            label: "Macro Recall",
            val: results
              ? `${(results.metrics.macro_recall * 100).toFixed(2)}%`
              : selectedVersion.macroRecall,
            sub: `Weighted: ${selectedVersion.weightedRecall}`,
          },
          {
            label: "Macro F1 Score",
            val: results
              ? `${(results.metrics.macro_f1 * 100).toFixed(2)}%`
              : selectedVersion.macroF1,
            sub: `Weighted F1: ${selectedVersion.weightedF1}`,
          },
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
            <p className="mt-1 text-xs text-[#4A6355]">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* 2. Open-Set & Stage-0 Safety Calibration Panel (Consistent across both versions) */}
      {openSet ? (
        <div className="space-y-4 rounded-2xl border border-[#C4D7BE] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#1B6B43]" />
              <h2 className="text-lg font-bold text-[#122B1E]">
                Open-Set Unknown Leaf Calibration &amp; Holdout Metrics ({selectedVersion.id})
              </h2>
            </div>
            <span className="rounded-full bg-[#E7F0E3] px-3 py-1 font-mono text-xs font-bold text-[#1B6B43]">
              {openSet.evaluationProtocol}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Rule-Aligned AUROC", val: openSet.ruleAlignedAuroc, sub: `Raw OSR AUROC: ${openSet.rawOsrAuroc}` },
              { label: "FPR @ 95% TPR (np.interp)", val: openSet.ruleAlignedFpr95, sub: "Held-out unknown leaf leakage" },
              { label: "Known Leaf Acceptance", val: openSet.knownLeafAcceptanceRate, sub: `${openSet.idEvalSamples.toLocaleString()} held-out ID leaves` },
              { label: "Unknown Leaf Rejection", val: openSet.unknownLeafRejectionRate, sub: `${openSet.oodEvalSamples.toLocaleString()} held-out OOD leaves` },
              { label: "Rule Balanced Accuracy", val: openSet.ruleBalancedAccuracy, sub: "3-condition operating point" },
              { label: "Rule F1 Score", val: openSet.ruleF1, sub: "Known vs. unrecognized F1" },
              { label: "Calibrated Temp (T)", val: openSet.temperature, sub: "Fitted strictly on ID_cal" },
              { label: "Open-Set Thresholds", val: `OSR ≥ ${openSet.osrThreshold}`, sub: `Prob ≥ ${openSet.minCalibratedProb} · Cos ≥ ${openSet.minCosineSimilarity}` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A6355]">
                  {item.label}
                </span>
                <p className="mt-1.5 font-mono text-xl font-bold text-[#122B1E]">
                  {item.val}
                </p>
                <p className="mt-1 text-xs text-[#4A6355]">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-amber-700" />
              <h2 className="text-lg font-bold text-[#122B1E]">
                Open-Set Unknown Leaf Calibration ({selectedVersion.id})
              </h2>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-700">
              Closed-Set Softmax Baseline
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Inference Mode", val: "Closed-Set", sub: "Standard 38-way Softmax" },
              { label: "Stage-0 Leaf Crop", val: "Uncropped", sub: "Trained & evaluated on full frames" },
              { label: "Unknown Leaf Rejection", val: "Not Calibrated", sub: "Upgraded in v2.0.0 (96.80%)" },
              { label: "Temperature Scaling", val: "T = 1.0000", sub: "No post-hoc OOD calibration" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A6355]">
                  {item.label}
                </span>
                <p className="mt-1.5 font-mono text-xl font-bold text-[#122B1E]">
                  {item.val}
                </p>
                <p className="mt-1 text-xs text-[#4A6355]">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Interactive Training Curves (Rendered consistently for both v1.0.0 and v2.0.0) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <MetricChart
          title={`Training vs Validation Accuracy (${selectedVersion.id})`}
          trainValues={history.train_acc}
          valValues={history.val_acc}
          yLabel="Accuracy"
          formatAsPercent
        />
        <MetricChart
          title={`Training vs Validation Loss (${selectedVersion.id})`}
          trainValues={history.train_loss}
          valValues={history.val_loss}
          yLabel="Loss"
        />
      </div>

      {/* 4. Architecture Summary (Identical 6-column structure for both versions) */}
      <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
        <h2 className="text-lg font-bold text-[#122B1E]">
          Architecture Summary ({selectedVersion.id})
        </h2>
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <span className="text-xs text-[#4A6355]">Model</span>
            <p className="font-mono font-semibold text-[#122B1E]">
              {modelInfo?.model_name ?? "PlantDiseaseCNN"}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#4A6355]">Pretrained</span>
            <p className="font-mono font-semibold text-[#122B1E]">No (From Scratch)</p>
          </div>
          <div>
            <span className="text-xs text-[#4A6355]">Input Shape</span>
            <p className="font-mono font-semibold text-[#122B1E]">3×160×160</p>
          </div>
          <div>
            <span className="text-xs text-[#4A6355]">Output Classes</span>
            <p className="font-mono font-semibold text-[#122B1E]">38</p>
          </div>
          <div>
            <span className="text-xs text-[#4A6355]">Parameters</span>
            <p className="font-mono font-semibold text-[#122B1E]">
              {selectedVersion.parameters}
            </p>
          </div>
          <div>
            <span className="text-xs text-[#4A6355]">Weighted F1</span>
            <p className="font-mono font-semibold text-[#1B6B43]">
              {selectedVersion.weightedF1}
            </p>
          </div>
        </div>
      </div>

      {/* 5. Version-Specific Evaluation PNG Gallery (Works for BOTH v2.0.0 and v1.0.0) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Generated Evaluation Figures ({selectedVersion.id}
            {figures ? ` · ${figures.count}` : ""})
          </h2>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6355]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1B6B43]" />
              Loading {selectedVersion.id} figures...
            </span>
          )}
        </div>

        {figures && figures.figures.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2">
            {figures.figures.map((fig) => (
              <div
                key={`${selectedVersion.id}-${fig.filename}`}
                className="group overflow-hidden rounded-2xl border border-[#D7E4D1] bg-white shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-[#E5EDE1] px-4 py-3">
                  <h3 className="text-sm font-semibold text-[#122B1E]">
                    {fig.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxUrl({ url: fig.url, title: `${selectedVersion.id} · ${fig.title}` })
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
                    alt={`${selectedVersion.id} ${fig.title}`}
                    loading="lazy"
                    className="w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          !loading && (
            <div className="rounded-2xl border border-[#E5EDE1] bg-white p-6 text-sm text-[#4A6355]">
              Connect the FastAPI backend to load the {selectedVersion.id} evaluation PNG gallery.
            </div>
          )
        )}
      </div>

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
