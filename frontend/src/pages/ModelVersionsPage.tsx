import { CheckCircle2, Clock, Download, ExternalLink, Package } from "lucide-react";
import { useState } from "react";
import { MODEL_VERSIONS } from "../data/modelVersions";

export function ModelVersionsPage() {
  const [selectedId, setSelectedId] = useState<string>(MODEL_VERSIONS[0].id);
  const selected =
    MODEL_VERSIONS.find((v) => v.id === selectedId) ?? MODEL_VERSIONS[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
            Model Versions &amp; Trained Weights
          </h1>
          <p className="mt-1.5 text-base text-[#4A6355]">
            Select a model version to inspect its architecture, validation
            performance, and downloadable weight artifacts.
          </p>
        </div>

        <div className="w-full sm:w-80">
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
                {selected.bestEpoch}
              </p>
            </div>
          </div>

          {selected.status === "released" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Active Production Release
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-800">
              <Clock className="h-4 w-4" />
              Planned / Future Upload
            </span>
          )}
        </div>

        <p className="mt-4 text-base leading-relaxed text-[#3E5749]">
          {selected.notes}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Validation Accuracy", selected.valAccuracy],
            ["Macro F1 Score", selected.macroF1],
            ["Parameters", selected.parameters],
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

        <div className="mt-6 flex flex-wrap gap-3">
          {selected.status === "released" ? (
            <>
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
            </>
          ) : (
            <div className="w-full rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              This version slot is reserved for a future model release. Once
              trained and uploaded to GitHub Releases, its weights download link
              and evaluation metrics will become active here and on Model
              Performance.
            </div>
          )}
        </div>
      </div>

      {/* All Versions Comparison Table */}
      <div className="overflow-hidden rounded-2xl border border-[#D7E4D1] bg-white shadow-xs">
        <div className="border-b border-[#E5EDE1] px-6 py-4">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Version History &amp; Roadmap
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F9F5] text-xs uppercase text-[#4A6355]">
              <tr>
                <th className="px-6 py-3">Version</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Input Size</th>
                <th className="px-6 py-3">Val Accuracy</th>
                <th className="px-6 py-3">Macro F1</th>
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
                    {v.status === "released" ? "Released" : "Planned"}
                  </td>
                  <td className="px-6 py-3.5 font-mono">{v.inputSize}</td>
                  <td className="px-6 py-3.5 font-mono text-[#1B6B43]">
                    {v.valAccuracy}
                  </td>
                  <td className="px-6 py-3.5 font-mono">{v.macroF1}</td>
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
