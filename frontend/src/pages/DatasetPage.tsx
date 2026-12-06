import { AlertTriangle, Database, ExternalLink, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";

const KAGGLE_DATASET_URL =
  "https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset";
const PLANTVILLAGE_URL =
  "https://github.com/spMohanty/PlantVillage-Dataset";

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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
          Dataset & Class Taxonomy
        </h1>
        <p className="mt-1.5 text-sm text-[#4A6355]">
          New Plant Diseases Dataset (Augmented PlantVillage) — 38 balanced
          categories across 14 crop species.
        </p>
        <div className="mt-3 flex flex-wrap gap-2.5">
          <a
            href={KAGGLE_DATASET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B6B43] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#145333]"
          >
            <Database className="h-3.5 w-3.5" />
            Kaggle Dataset (New Plant Diseases)
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={PLANTVILLAGE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7E4D1] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B6B43] shadow-xs transition-colors hover:bg-[#E7F0E3]"
          >
            Original PlantVillage Source
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Training Split", value: "70,295", note: "1,642 to 2,022 per class" },
          { label: "Validation Split", value: "17,572", note: "Exact 38-class alignment" },
          { label: "Unlabeled Test Demo", value: "33", note: "Used for inference demo only" },
          { label: "Source Format", value: "256×256 JPG", note: "24-bit RGB images" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
              {item.label}
            </span>
            <p className="mt-2 font-mono text-2xl font-bold text-[#122B1E]">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-[#4A6355]">{item.note}</p>
          </div>
        ))}
      </div>

      {/* Offline Augmentation Limitation */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-5 text-sm text-amber-950">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <h2 className="font-bold">Documented Dataset Limitation: Split Overlap</h2>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">
            Because the upstream dataset applies offline augmentations (rotations
            and flips) prior to splitting, an empirical UUID/stem check across
            the 87,867 files found that <strong>8,686</strong> of 14,276 unique
            validation source IDs (<strong>60.84%</strong>) share a source leaf
            with augmented variants in the training set. Consequently, validation
            accuracy reflects performance on this benchmark split rather than
            strictly unseen field-captured leaves.
          </p>
        </div>
      </div>

      {/* Class Directory */}
      <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#122B1E]">
            All 38 Disease & Healthy Classes ({filtered.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#4A6355]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter crop or disease..."
              className="w-full rounded-xl border border-[#D7E4D1] bg-[#F7F9F5] py-2 pl-9 pr-3 text-sm text-[#122B1E] focus:border-[#1B6B43] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cls, idx) => {
            const [plant, disease] = cls.split("___");
            return (
              <div
                key={cls}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] px-3.5 py-2.5"
              >
                <span className="font-mono text-[11px] text-[#4A6355]">
                  #{idx} · {plant?.replace(/_/g, " ")}
                </span>
                <p className="text-sm font-semibold text-[#122B1E]">
                  {disease?.replace(/_/g, " ") ?? cls}
                </p>
              </div>
            );
          })}
          {!classes.length && (
            <p className="text-xs text-[#4A6355]">
              Connect the FastAPI backend to load the live class list.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
