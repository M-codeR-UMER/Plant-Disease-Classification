import { CheckCircle2, Download, ExternalLink, Package, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { MODEL_VERSIONS } from "../data/modelVersions";

export function ModelVersionsPage() {
  const [selectedId, setSelectedId] = useState<string>(MODEL_VERSIONS[0].id);
  const selected =
    MODEL_VERSIONS.find((v) => v.id === selectedId) ?? MODEL_VERSIONS[0];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Release Registry &amp; Artifact Audit
          </span>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#122B1E] sm:text-4xl lg:text-[2.65rem]">
            Model Versions &amp; Trained Weights
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            Compare v2.0.0 (two-stage YOLO11x leaf gate + Open-Set calibrated
            CNN) against the v1.0.0 closed-set baseline, inspect thresholds, and
            download verified weights.
          </p>
        </div>

        <div className="w-full sm:w-96">
          <label
            htmlFor="model-version-select"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#4A6355]"
          >
            Select Model Version
          </label>
          <select
            id="model-version-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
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

      {/* Selected Version Details Card */}
      <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDF3EA] text-[#1B6B43]">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-[#122B1E]">
                {selected.id} · {selected.architecture}
              </h2>
              <p className="text-sm text-[#4A6355]">
                Release Date: {selected.releaseDate} · Best Checkpoint:{" "}
                {selected.bestEpoch} · {selected.epochsTrained}
              </p>
            </div>
          </div>

          {selected.status === "released" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Active Production Release
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-bold text-slate-700">
              <CheckCircle2 className="h-4 w-4" />
              Baseline Release
            </span>
          )}
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#3E5749]">
          {selected.notes}
        </p>

        {/* Closed-Set Classification Metrics */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [
              selected.holdoutAccuracy ? "Val / Holdout Accuracy" : "Validation Accuracy",
              selected.holdoutAccuracy
                ? `${selected.valAccuracy} / ${selected.holdoutAccuracy}`
                : selected.valAccuracy,
            ],
            ["Macro Precision / Recall / F1", `${selected.macroPrecision} / ${selected.macroRecall} / ${selected.macroF1}`],
            ["Weighted F1 Score", selected.weightedF1],
            ["Weights Artifact", `${selected.weightsFile} (${selected.weightsSize})`],
          ].map(([k, v]) => (
            <div
              key={k}
              className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-[#4A6355]">
                {k}
              </span>
              <p className="mt-1.5 font-mono text-base font-bold text-[#122B1E]">
                {v}
              </p>
            </div>
          ))}
        </div>

        {/* Open-Set OOD Calibration & Holdout Metrics (v2.0.0) */}
        {selected.openSetMetrics && (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#1B6B43]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#122B1E]">
                  Held-Out Open-Set OOD Calibration ({selected.openSetMetrics.evaluationProtocol})
                </h3>
              </div>
              <span className="rounded-full bg-emerald-700 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                Production External OOD · YOLO11x Crop Active
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Rule-Aligned AUROC", selected.openSetMetrics.ruleAlignedAuroc],
                ["FPR @ 95% TPR", selected.openSetMetrics.ruleAlignedFpr95],
                ["Known Leaf Acceptance", selected.openSetMetrics.knownLeafAcceptanceRate],
                ["Unknown Leaf Rejection", selected.openSetMetrics.unknownLeafRejectionRate],
                ["Rule Balanced Accuracy", selected.openSetMetrics.ruleBalancedAccuracy],
                ["Rule F1 Score", selected.openSetMetrics.ruleF1],
                ["Calibrated Temperature T", selected.openSetMetrics.temperature],
                [
                  "3-Condition Thresholds",
                  `OSR≥${selected.openSetMetrics.osrThreshold} · P≥${selected.openSetMetrics.minCalibratedProb} · Cos≥${selected.openSetMetrics.minCosineSimilarity}`,
                ],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-emerald-200/80 bg-white p-3.5"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A6355]">
                    {k}
                  </span>
                  <p className="mt-1 font-mono text-sm font-bold text-[#122B1E]">
                    {v}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-3 text-xs text-[#3E5749]">
              Evaluated on {selected.openSetMetrics.idEvalSamples.toLocaleString()} held-out known validation leaves vs.{" "}
              {selected.openSetMetrics.oodEvalSamples.toLocaleString()} held-out unknown leaves ({selected.openSetMetrics.oodSourcesSummary}; validation leaf crop rate{" "}
              {selected.openSetMetrics.valLeafCropRate}, OOD crop rate {selected.openSetMetrics.oodLeafCropRate}).
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={selected.directDownloadUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B43] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333]"
          >
            <Download className="h-4 w-4" />
            Download {selected.weightsFile}
          </a>
          <a
            href={selected.releaseUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#D7E4D1] bg-[#F7F9F5] px-4 py-2.5 text-sm font-semibold text-[#1B6B43] transition-colors hover:bg-[#E7F0E3]"
          >
            View GitHub Release Page
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* All Versions Comparison Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D7E4D1] bg-white shadow-xs">
        <div className="border-b border-[#E5EDE1] px-6 py-4">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Released Model Comparison
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F9F5] text-xs uppercase text-[#4A6355]">
              <tr>
                <th className="px-6 py-3">Version</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Val Accuracy</th>
                <th className="px-6 py-3">Macro F1</th>
                <th className="px-6 py-3">Open-Set AUROC</th>
                <th className="px-6 py-3">Unknown Leaf Reject</th>
                <th className="px-6 py-3">Weights</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EDE1]">
              {MODEL_VERSIONS.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={`cursor-pointer transition-colors hover:bg-[#F7F9F5] ${
                    v.id === selectedId ? "bg-[#EDF3EA]/60 font-semibold" : ""
                  }`}
                >
                  <td className="px-6 py-3.5 font-mono text-[#122B1E]">{v.id}</td>
                  <td className="px-6 py-3.5">
                    {v.status === "released" ? "Active Production" : "Baseline"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-[#1B6B43]">
                    {v.valAccuracy}
                  </td>
                  <td className="px-6 py-3.5 font-mono">{v.macroF1}</td>
                  <td className="px-6 py-3.5 font-mono text-[#1B6B43]">
                    {v.openSetMetrics?.ruleAlignedAuroc ?? "Closed-Set Only"}
                  </td>
                  <td className="px-6 py-3.5 font-mono">
                    {v.openSetMetrics?.unknownLeafRejectionRate ?? "N/A"}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs">{v.weightsFile}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
