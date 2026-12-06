import { ArrowRight, Cpu, Database, Layers, Server, Sliders } from "lucide-react";
import { useState } from "react";
import { MODEL_VERSIONS } from "../data/modelVersions";

interface DiagramConfig {
  badge: string;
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
  "v1.0.0": {
    badge: "100% From Scratch · PyTorch (v1.0.0)",
    steps: [
      {
        step: "Stage 1",
        title: "Dataset & Audit",
        subtitle: "87,867 RGB Images · 38 Classes",
        detail: "70,295 Train / 17,572 Valid (256×256 JPG) with class-index & UUID overlap audit.",
        icon: Database,
        accent: "bg-emerald-50 text-[#1B6B43] border-[#C9DEC1]",
      },
      {
        step: "Stage 2",
        title: "Split-Safe Preprocessing",
        subtitle: "160 × 160 × 3 Normalization",
        detail: "Train-only flips, 15° rotation & ColorJitter; deterministic resize & norm for valid/infer.",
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
        detail: "CrossEntropyLoss, ReduceLROnPlateau (1e-3 → 5e-4 at Epoch 13), Early Stopping & Checkpoints.",
        icon: Cpu,
        accent: "bg-sky-50 text-sky-800 border-sky-200",
      },
      {
        step: "Stage 5",
        title: "Release & Cloud Inference",
        subtitle: "99.61% Val Acc (Epoch 19)",
        detail: "best_model.pth (8.30 MB) via GitHub Releases → FastAPI (Render) → React UI (Vercel).",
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
  "v1.1.0": {
    badge: "Planned Pipeline · PyTorch (v1.1.0)",
    steps: [
      {
        step: "Stage 1",
        title: "Field-Augmented Dataset",
        subtitle: "PlantVillage + Field Leaves",
        detail: "Adds natural-background field leaf samples alongside the 87,867 PlantVillage images.",
        icon: Database,
        accent: "bg-emerald-50 text-[#1B6B43] border-[#C9DEC1]",
      },
      {
        step: "Stage 2",
        title: "Robust Augmentation",
        subtitle: "160 × 160 × 3 + Occlusion",
        detail: "RandomErasing, stronger lighting/shadow jitter, and perspective transforms during training.",
        icon: Sliders,
        accent: "bg-teal-50 text-teal-800 border-teal-200",
      },
      {
        step: "Stage 3",
        title: "PlantDiseaseCNN",
        subtitle: "2,167,046 Params · Kaiming Init",
        detail: "Same 5-block custom CNN architecture trained from scratch without pretrained weights.",
        icon: Layers,
        accent: "bg-amber-50 text-amber-800 border-amber-200",
      },
      {
        step: "Stage 4",
        title: "Extended GPU Training",
        subtitle: "25 Epochs · AMP + Cosine LR",
        detail: "25-epoch schedule with label smoothing and checkpoint recovery on Kaggle GPU.",
        icon: Cpu,
        accent: "bg-sky-50 text-sky-800 border-sky-200",
      },
      {
        step: "Stage 5",
        title: "Release v1.1.0 Weights",
        subtitle: "Target: Field Generalization",
        detail: "best_model_v1.1.0.pth published to GitHub Releases for FastAPI serving.",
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
  "v2.0.0": {
    badge: "Planned Pipeline · PyTorch (v2.0.0)",
    steps: [
      {
        step: "Stage 1",
        title: "Clean-Split Dataset",
        subtitle: "Zero Source-ID Overlap",
        detail: "Strict leaf-UUID grouping prior to augmentation to eliminate cross-split leakage.",
        icon: Database,
        accent: "bg-emerald-50 text-[#1B6B43] border-[#C9DEC1]",
      },
      {
        step: "Stage 2",
        title: "High-Res Preprocessing",
        subtitle: "224 × 224 × 3 RGB",
        detail: "Higher spatial resolution input preserving fine fungal spots and early lesion margins.",
        icon: Sliders,
        accent: "bg-teal-50 text-teal-800 border-teal-200",
      },
      {
        step: "Stage 3",
        title: "Enhanced Custom CNN",
        subtitle: "~2.8M Params + Grad-CAM",
        detail: "Deeper custom convolutional blocks with forward/backward feature hooks for saliency maps.",
        icon: Layers,
        accent: "bg-amber-50 text-amber-800 border-amber-200",
      },
      {
        step: "Stage 4",
        title: "GPU Training & Calibration",
        subtitle: "30 Epochs · AMP + AdamW",
        detail: "30-epoch training with confidence calibration and per-crop error analysis.",
        icon: Cpu,
        accent: "bg-sky-50 text-sky-800 border-sky-200",
      },
      {
        step: "Stage 5",
        title: "Explainable API Serving",
        subtitle: "Top-3 + Lesion Heatmap",
        detail: "best_model_v2.0.0.pth serving both class probabilities and Grad-CAM visual overlays.",
        icon: Server,
        accent: "bg-purple-50 text-purple-800 border-purple-200",
      },
    ],
    blocks: [
      { name: "Input", shape: "3×224×224" },
      { name: "Block 1", shape: "32×112×112" },
      { name: "Block 2", shape: "64×56×56" },
      { name: "Block 3", shape: "128×28×28" },
      { name: "Block 4", shape: "256×14×14" },
      { name: "Block 5", shape: "512×7×7" },
      { name: "GAP", shape: "512×1×1" },
      { name: "Head+CAM", shape: "38 Classes" },
    ],
  },
};

export function TrainingPipelineDiagram() {
  const [versionId, setVersionId] = useState<string>(MODEL_VERSIONS[0].id);
  const config = DIAGRAM_BY_VERSION[versionId] ?? DIAGRAM_BY_VERSION["v1.0.0"];

  return (
    <section className="space-y-6 rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#122B1E] sm:text-2xl">
            Custom CNN Training Approach Diagram
          </h2>
          <p className="mt-1 text-sm text-[#4A6355]">
            End-to-end from-scratch training pipeline with zero pretrained
            backbones or transfer learning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-[#E7F0E3] px-3.5 py-1.5 text-xs font-semibold text-[#1B6B43]">
            {config.badge}
          </span>
          <select
            aria-label="Diagram Model Version"
            value={versionId}
            onChange={(e) => setVersionId(e.target.value)}
            className="rounded-xl border border-[#C4D7BE] bg-[#F7F9F5] px-3 py-2 text-sm font-semibold text-[#122B1E] focus:border-[#1B6B43] focus:outline-none"
          >
            {MODEL_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.id} ({v.status === "released" ? "Active" : "Planned"})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5-Stage Pipeline Flow */}
      <div className="grid gap-3 lg:grid-cols-5">
        {config.steps.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="relative flex items-stretch">
              <div className="flex w-full flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-[#F7F9F5] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${item.accent}`}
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
                  <p className="mt-1 font-mono text-xs font-semibold text-[#1B6B43]">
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
      <div className="rounded-2xl border border-[#E5EDE1] bg-[#F7F9F5] p-4 sm:p-5">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#4A6355]">
          {versionId} Tensor Progression (Feature Map Shapes)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {config.blocks.map((blk, i) => (
            <div key={blk.name} className="flex items-center gap-2">
              <div className="rounded-xl border border-[#C9DEC1] bg-white px-3 py-2 text-center shadow-2xs">
                <span className="block text-xs font-bold text-[#122B1E]">
                  {blk.name}
                </span>
                <span className="block font-mono text-xs text-[#1B6B43]">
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
