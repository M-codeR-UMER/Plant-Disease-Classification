import { ArrowRight, Cpu, Database, Layers, Server, Sliders } from "lucide-react";
import { useState } from "react";
import { MODEL_VERSIONS } from "../data/modelVersions";

interface DiagramConfig {
  badge: string;
  methodologyNote: string;
  steps: Array<{
    step: string;
    title: string;
    subtitle: string;
    detail: string;
    icon: typeof Database;
    accent: string;
  }>;
  blocks: Array<{ name: string; shape: string }>;
}

const DIAGRAM_BY_VERSION: Record<string, DiagramConfig> = {
  "v2.0.0": {
    badge: "Active Production · Two-Stage Open-Set Pipeline (v2.0.0)",
    methodologyNote:
      "PlantDiseaseCNN uses 5 progressive ConvBlocks (3→32→64→128→256→384 channels) built strictly from Conv2d, BatchNorm2d, ReLU, MaxPool2d, AdaptiveAvgPool2d, Dropout, and Linear layers. All 2,167,046 weights are Kaiming-initialized from scratch, trained for 22 epochs with AdamW, CosineAnnealingLR, and Label Smoothing (0.05), then paired with YOLO11x leaf cropping and a disjoint 50/50 Open-Set calibration stage.",
    steps: [
      {
        step: "Stage 1",
        title: "YOLO11x Leaf Gate",
        subtitle: "Non-Leaf Rejection & Crop",
        detail: "yolo11x_leaf.pt rejects non-leaf uploads (not_a_leaf) and extracts up to 5 padded leaf crops.",
        icon: Database,
        accent: "bg-emerald-50 text-[#1B6B43] border-[#C9DEC1]",
      },
      {
        step: "Stage 2",
        title: "Pure float32 Transform",
        subtitle: "160 × 160 × 3 Normalized",
        detail: "Deterministic float32 resizing and (0.5, 0.5, 0.5) normalization matched across calibration and serving.",
        icon: Sliders,
        accent: "bg-teal-50 text-teal-800 border-teal-200",
      },
      {
        step: "Stage 3",
        title: "PlantDiseaseCNN v2.0.0",
        subtitle: "2,167,046 Params · 256-D Emb",
        detail: "5 ConvBlocks + L2-normalized 256-D penultimate embeddings + 38-class logits trained with Label Smoothing 0.05.",
        icon: Layers,
        accent: "bg-amber-50 text-amber-800 border-amber-200",
      },
      {
        step: "Stage 4",
        title: "50/50 Open-Set Calibration",
        subtitle: "99.20% Rule AUROC · T=0.6325",
        detail: "Disjoint calibration vs. holdout against 3,000 Mango & Rice leaves (96.80% unknown leaf rejection).",
        icon: Cpu,
        accent: "bg-sky-50 text-sky-800 border-sky-200",
      },
      {
        step: "Stage 5",
        title: "3-State Cloud Serving",
        subtitle: "99.41% Cropped Val Acc",
        detail: "Returns not_a_leaf, unrecognized (decision_margin < 0), or accepted class diagnosis with Top-3 scores.",
        icon: Server,
        accent: "bg-purple-50 text-purple-800 border-purple-200",
      },
    ],
    blocks: [
      { name: "YOLO11x", shape: "Leaf Crop" },
      { name: "Input", shape: "3×160×160" },
      { name: "Block 1–2", shape: "64×40×40" },
      { name: "Block 3–4", shape: "256×10×10" },
      { name: "Block 5", shape: "384×5×5" },
      { name: "256-D Emb", shape: "L2 Centroids" },
      { name: "Open-Set", shape: "3-Rule Gate" },
      { name: "Head", shape: "38 Classes" },
    ],
  },
  "v1.0.0": {
    badge: "Baseline Release · Closed-Set PyTorch CNN (v1.0.0)",
    methodologyNote:
      "The v1.0.0 baseline shares the same 5-block PlantDiseaseCNN backbone (3→32→64→128→256→384 channels, 2,167,046 Kaiming-initialized parameters) trained on 70,295 uncropped PlantVillage images for 20 epochs using AdamW, ReduceLROnPlateau, and AMP, reaching 99.61% validation accuracy at Epoch 19 with closed-set 38-way softmax.",
    steps: [
      {
        step: "Stage 1",
        title: "Dataset & Audit",
        subtitle: "87,867 RGB Images · 38 Classes",
        detail: "70,295 Train / 17,572 Valid (256×256 JPG) with class-index alignment and UUID overlap audit.",
        icon: Database,
        accent: "bg-emerald-50 text-[#1B6B43] border-[#C9DEC1]",
      },
      {
        step: "Stage 2",
        title: "Split-Safe Preprocessing",
        subtitle: "160 × 160 × 3 Normalization",
        detail: "Train-only flips, 15° rotation & ColorJitter; deterministic resize & (0.5, 0.5, 0.5) norm for valid/infer.",
        icon: Sliders,
        accent: "bg-teal-50 text-teal-800 border-teal-200",
      },
      {
        step: "Stage 3",
        title: "PlantDiseaseCNN",
        subtitle: "2,167,046 Params · Kaiming Init",
        detail: "5 ConvBlocks (3→32→64→128→256→384) + BatchNorm + MaxPool + AdaptiveAvgPool + Linear(38).",
        icon: Layers,
        accent: "bg-amber-50 text-amber-800 border-amber-200",
      },
      {
        step: "Stage 4",
        title: "Kaggle GPU Training Loop",
        subtitle: "20 Epochs · AMP + AdamW",
        detail: "CrossEntropyLoss, ReduceLROnPlateau (1e-3 → 5e-4 at Epoch 13), early stopping, and checkpoints.",
        icon: Cpu,
        accent: "bg-sky-50 text-sky-800 border-sky-200",
      },
      {
        step: "Stage 5",
        title: "Release & Cloud Inference",
        subtitle: "99.61% Val Acc (Epoch 19)",
        detail: "best_model.pth (8.30 MB) via GitHub Releases served through FastAPI (Render) and React (Vercel).",
        icon: Server,
        accent: "bg-purple-50 text-purple-800 border-purple-200",
      },
    ],
    blocks: [
      { name: "Input", shape: "3×160×160" },
      { name: "Block 1", shape: "32×80×80" },
      { name: "Block 2", shape: "64×40×40" },
      { name: "Block 3", shape: "128×20×20" },
      { name: "Block 4", shape: "256×10×10" },
      { name: "Block 5", shape: "384×5×5" },
      { name: "GAP", shape: "384×1×1" },
      { name: "Head", shape: "38 Classes" },
    ],
  },
};

export function TrainingPipelineDiagram() {
  const [versionId, setVersionId] = useState<string>(MODEL_VERSIONS[0].id);
  const config = DIAGRAM_BY_VERSION[versionId] ?? DIAGRAM_BY_VERSION["v2.0.0"];

  return (
    <section className="space-y-6 rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Architecture &amp; Training Approach
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
            Custom CNN Architecture &amp; Training Pipeline
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            {config.methodologyNote}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-[#EDF3EA] px-3.5 py-1.5 font-mono text-xs font-semibold text-[#1B6B43]">
            {config.badge}
          </span>
          <select
            aria-label="Diagram Model Version"
            value={versionId}
            onChange={(e) => setVersionId(e.target.value)}
            className="rounded-xl border border-[#C4D7BE] bg-[#F7F9F5] px-3.5 py-2 text-sm font-semibold text-[#122B1E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
          >
            {MODEL_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id} ({v.status === "released" ? "Active Production" : "Baseline"})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5-Stage Pipeline Flow */}
      <div className="grid gap-4 lg:grid-cols-5">
        {config.steps.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="relative flex items-stretch">
              <div className="flex w-full flex-col justify-between rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider ${item.accent}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.step}
                    </span>
                    {idx < config.steps.length - 1 && (
                      <ArrowRight className="hidden h-4 w-4 text-[#1B6B43] lg:block" />
                    )}
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#122B1E]">
                    {item.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[#1B6B43]">
                    {item.subtitle}
                  </p>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#3E5749]">
                  {item.detail}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tensor Shape Architecture Strip */}
      <div className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4 sm:p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
          {versionId} Tensor Progression (Feature Map Shapes)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {config.blocks.map((blk, i) => (
            <div key={blk.name} className="flex items-center gap-2">
              <div className="rounded-xl border border-[#D7E4D1] bg-white px-3 py-2 text-center shadow-2xs">
                <span className="block text-xs font-bold text-[#122B1E]">
                  {blk.name}
                </span>
                <span className="block font-mono text-xs tabular-nums text-[#1B6B43]">
                  {blk.shape}
                </span>
              </div>
              {i < config.blocks.length - 1 && (
                <ArrowRight className="h-4 w-4 shrink-0 text-[#4A6355]" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
