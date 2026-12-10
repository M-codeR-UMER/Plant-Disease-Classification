import { AlertTriangle, Database, ExternalLink, Layers, Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const KAGGLE_DATASET_URL =
  "https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset";
const PLANTVILLAGE_URL =
  "https://github.com/spMohanty/PlantVillage-Dataset";
const MANGO_OOD_URL =
  "https://www.kaggle.com/datasets/aryashah2k/mango-leaf-disease-dataset";
const RICE_OOD_URL =
  "https://www.kaggle.com/datasets/vbookshelf/rice-leaf-diseases";

export function DatasetPage() {
  const [classes, setClasses] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    api
      .getModelInfo()
      .then((info) => setClasses(info.class_names))
      .catch(() => {
        setClasses([]);
      });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter((c) => c.toLowerCase().includes(q));
  }, [classes, query]);

  return (
    <div className="space-y-10">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Data Sources &amp; Preprocessing
          </span>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#122B1E] sm:text-4xl lg:text-[2.65rem]">
            Dataset &amp; Class Taxonomy
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            New Plant Diseases Dataset (Augmented PlantVillage, 38 balanced
            categories across 14 crop species) paired with external Mango and
            Rice leaf datasets for Open-Set unknown leaf calibration.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <a
            href={KAGGLE_DATASET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B43] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2"
          >
            <Database className="h-4 w-4" />
            Kaggle 38-Class Dataset
            <ExternalLink className="h-4 w-4" />
          </a>
          <a
            href={PLANTVILLAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-[#D7E4D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B6B43] shadow-xs transition-colors hover:bg-[#EDF3EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
          >
            Original PlantVillage
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Primary Dataset Summary Cards */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Training Split", value: "70,295", note: "1,642 to 2,022 images per class" },
          { label: "Validation Split", value: "17,572", note: "50/50 split: 8,786 cal / 8,786 eval" },
          { label: "Unlabeled Test Demo", value: "33", note: "Used for qualitative inference demo" },
          { label: "External OOD Leaves", value: "3,000", note: "2,880 Mango + 120 Rice (1,500 cal / 1,500 eval)" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              {item.label}
            </span>
            <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#122B1E]">
              {item.value}
            </p>
            <p className="mt-1.5 text-sm text-[#3E5749]">{item.note}</p>
          </div>
        ))}
      </section>

      {/* External Unknown Leaf Datasets Table (Open-Set Calibration) */}
      <section className="overflow-hidden rounded-2xl border border-[#D7E4D1] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EDE1] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#1B6B43]" />
            <h2 className="text-xl font-bold tracking-tight text-[#122B1E]">
              Datasets Used in Training &amp; Open-Set Calibration
            </h2>
          </div>
          <span className="rounded-full bg-[#EDF3EA] px-3 py-1 font-mono text-xs font-semibold text-[#1B6B43]">
            0 corrupt OOD files dropped
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F9F5] text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              <tr>
                <th className="px-6 py-3.5">Dataset</th>
                <th className="px-6 py-3.5">Role in v2.0.0</th>
                <th className="px-6 py-3.5">Samples</th>
                <th className="px-6 py-3.5">Split Usage</th>
                <th className="px-6 py-3.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EDE1] text-[#3E5749]">
              <tr>
                <td className="px-6 py-4 font-semibold text-[#122B1E]">
                  New Plant Diseases (PlantVillage)
                </td>
                <td className="px-6 py-4">In-Distribution (38 classes / 14 crops)</td>
                <td className="px-6 py-4 font-mono tabular-nums">87,867</td>
                <td className="px-6 py-4">70,295 train · 8,786 ID_cal · 8,786 ID_eval</td>
                <td className="px-6 py-4">
                  <a href={KAGGLE_DATASET_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#1B6B43] hover:underline">
                    Kaggle
                  </a>
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#122B1E]">
                  Mango Leaf Disease Dataset
                </td>
                <td className="px-6 py-4">Out-of-Distribution unknown leaf calibration</td>
                <td className="px-6 py-4 font-mono tabular-nums">2,880</td>
                <td className="px-6 py-4">Stratified 50/50 into OOD_cal &amp; OOD_eval</td>
                <td className="px-6 py-4">
                  <a href={MANGO_OOD_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#1B6B43] hover:underline">
                    Kaggle
                  </a>
                </td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#122B1E]">
                  Rice Leaf Diseases Dataset
                </td>
                <td className="px-6 py-4">Out-of-Distribution unknown leaf calibration</td>
                <td className="px-6 py-4 font-mono tabular-nums">120</td>
                <td className="px-6 py-4">Stratified 50/50 into OOD_cal &amp; OOD_eval</td>
                <td className="px-6 py-4">
                  <a href={RICE_OOD_URL} target="_blank" rel="noreferrer" className="font-semibold text-[#1B6B43] hover:underline">
                    Kaggle
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Preprocessing Spec & Documented Domain Limitations */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#1B6B43]" />
            <h2 className="text-xl font-bold tracking-tight text-[#122B1E]">
              Split-Safe Preprocessing
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
                Training-Only Augmentations
              </span>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3E5749]">
                <code className="font-mono text-xs text-[#122B1E]">RandomResizedCrop(160, scale=0.82..1.0)</code>,
                horizontal flip (<code className="font-mono text-xs">p=0.5</code>), vertical flip (<code className="font-mono text-xs">p=0.2</code>),
                ±20° rotation, and mild <code className="font-mono text-xs">ColorJitter</code>.
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
                Deterministic Validation &amp; Serving Transform
              </span>
              <p className="mt-1.5 text-sm leading-relaxed text-[#3E5749]">
                Padded Stage-1 YOLO11x leaf crop (8% margin) resized to{" "}
                <code className="font-mono text-xs text-[#122B1E]">160×160</code> RGB, converted to{" "}
                <code className="font-mono text-xs text-[#122B1E]">torch.float32</code>, and normalized with{" "}
                <code className="font-mono text-xs text-[#122B1E]">mean=(0.5, 0.5, 0.5)</code>,{" "}
                <code className="font-mono text-xs text-[#122B1E]">std=(0.5, 0.5, 0.5)</code>.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-amber-950 shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-700" />
            <h2 className="text-xl font-bold tracking-tight text-amber-950">
              Documented Dataset &amp; Domain Limitations
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-amber-900">
            <p>
              <strong>Offline Split Overlap:</strong> Because the upstream
              Kaggle dataset applies rotations and flips before splitting, a
              UUID audit across all 87,867 files found that{" "}
              <strong className="font-mono tabular-nums">8,686</strong> of
              14,276 validation source IDs (
              <strong className="font-mono tabular-nums">60.84%</strong>) share
              a source leaf with augmented training images.
            </p>
            <p>
              <strong>Controlled Backgrounds vs. Field Photos:</strong>{" "}
              PlantVillage leaves are photographed individually against uniform
              studio backgrounds. Stage-1 YOLO11x leaf cropping mitigates
              cluttered farm backgrounds, while extreme glare, heavy occlusion,
              or novel pathogens outside the 38 classes can still lower
              confidence or trigger Open-Set rejection.
            </p>
          </div>
        </div>
      </section>

      {/* 38-Class Directory */}
      <section className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#122B1E]">
              All 38 Supported Disease &amp; Healthy Classes (
              <span className="font-mono tabular-nums">{filtered.length}</span>)
            </h2>
            <p className="mt-0.5 text-sm text-[#3E5749]">
              Filter by crop species or disease name.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#4A6355]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter crop or disease..."
              className="w-full rounded-xl border border-[#D7E4D1] bg-[#F7F9F5] py-2.5 pl-10 pr-3.5 text-sm text-[#122B1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cls, idx) => {
            const [plant, disease] = cls.split("___");
            const isHealthy = disease?.toLowerCase() === "healthy";
            return (
              <div
                key={cls}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#4A6355]">
                    #{idx} · {plant?.replace(/_/g, " ")}
                  </span>
                  {isHealthy && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                      Healthy
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-bold text-[#122B1E]">
                  {disease?.replace(/_/g, " ") ?? cls}
                </p>
              </div>
            );
          })}
          {!classes.length && (
            <p className="text-sm text-[#4A6355]">
              Connect the FastAPI backend to load the live 38-class directory.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
