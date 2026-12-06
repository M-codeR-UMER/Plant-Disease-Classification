import {
  BookOpen,
  Database,
  Download,
  ExternalLink,
  FileText,
  Github,
  Package,
  Presentation,
  Share2,
  Youtube,
} from "lucide-react";

const GITHUB_URL =
  import.meta.env.VITE_GITHUB_REPO_URL ||
  "https://github.com/M-codeR-UMER/Plant-Disease-Classification";

const KAGGLE_NOTEBOOK_URL =
  "https://www.kaggle.com/code/albermalikmalber/plant-disease-classification/notebook";

const KAGGLE_DATASET_URL =
  "https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset";

const PLANTVILLAGE_URL =
  "https://github.com/spMohanty/PlantVillage-Dataset";

const DEFAULT_YOUTUBE_URL = "https://www.youtube.com/watch?v=_bnuSgkI_Fg";

export function AboutResourcesSection({ showHeading = true }: { showHeading?: boolean }) {
  const resources = [
    {
      title: "GitHub Repository",
      desc: "Full PyTorch CNN source code, Kaggle notebook, FastAPI backend, and React frontend.",
      url: GITHUB_URL,
      icon: Github,
    },
    {
      title: "Kaggle Training Notebook",
      desc: "Reproducible GPU training notebook with AMP, AdamW, ReduceLROnPlateau, and evaluation plots.",
      url: KAGGLE_NOTEBOOK_URL,
      icon: BookOpen,
    },
    {
      title: "Kaggle Dataset (New Plant Diseases)",
      desc: "87,867 RGB leaf images across 38 crop disease and healthy classes (train/valid/test).",
      url: KAGGLE_DATASET_URL,
      icon: Database,
    },
    {
      title: "Original PlantVillage Dataset",
      desc: "Upstream open-access plant health leaf repository by Hughes & Salathé.",
      url: PLANTVILLAGE_URL,
      icon: Database,
    },
    {
      title: "Trained Model Weights (Releases)",
      desc: "Download best_model.pth, final_model.pth, and training checkpoint from GitHub Releases.",
      url: `${GITHUB_URL}/releases/tag/v1.0.0`,
      icon: Package,
    },
    {
      title: "YouTube Demonstration",
      desc: "End-to-end walkthrough of training, API inference, and live web deployment.",
      url: import.meta.env.VITE_YOUTUBE_URL || DEFAULT_YOUTUBE_URL,
      icon: Youtube,
    },
    {
      title: "LinkedIn Project Post",
      desc: "Project showcase post on LinkedIn with architectural highlights and results summary.",
      url: import.meta.env.VITE_LINKEDIN_URL || "",
      icon: Share2,
    },
  ];

  const downloads = [
    {
      title: "Technical Project Report (.pdf)",
      desc: "Complete 21-section academic report in PDF format covering architecture, math, training, and evaluation.",
      filename: "PlantCare_AI_Technical_Report.pdf",
      url: `${GITHUB_URL}/raw/main/docs/PlantCare_AI_Technical_Report.pdf`,
      icon: FileText,
      color: "bg-rose-50 text-rose-700",
      badgeColor: "bg-rose-100 text-rose-800",
    },
    {
      title: "Technical Project Report (.docx)",
      desc: "Editable Word version of the complete 21-section academic report.",
      filename: "PlantCare_AI_Technical_Report.docx",
      url: `${GITHUB_URL}/raw/main/docs/PlantCare_AI_Technical_Report.docx`,
      icon: FileText,
      color: "bg-blue-50 text-blue-700",
      badgeColor: "bg-blue-100 text-blue-800",
    },
    {
      title: "Project Presentation (.pptx)",
      desc: "10-slide widescreen presentation covering problem statement, CNN architecture, training curves, and deployment.",
      filename: "plantcare-ai-presentation.pptx",
      url: `${GITHUB_URL}/raw/main/docs/plantcare-ai-presentation.pptx`,
      icon: Presentation,
      color: "bg-amber-50 text-amber-700",
      badgeColor: "bg-amber-100 text-amber-800",
    },
  ];

  return (
    <div className="space-y-8">
      {showHeading && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
            About PlantCare AI &amp; Resources
          </h1>
          <p className="mt-1.5 text-base text-[#4A6355]">
            Deep Learning semester project built from scratch without pretrained
            weights or transfer learning.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <a
          href={KAGGLE_DATASET_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B43] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333]"
        >
          <Database className="h-4 w-4" />
          Dataset: Kaggle New Plant Diseases
          <ExternalLink className="h-4 w-4" />
        </a>
        <a
          href={PLANTVILLAGE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-[#D7E4D1] bg-white px-4 py-2.5 text-sm font-semibold text-[#1B6B43] shadow-xs transition-colors hover:bg-[#E7F0E3]"
        >
          <Database className="h-4 w-4" />
          Original PlantVillage Dataset
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <h2 className="text-xl font-bold text-[#122B1E]">
            Custom CNN Design &amp; Methodology
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#3E5749]">
            PlantDiseaseCNN consists of five progressive convolutional blocks
            (32 → 64 → 128 → 256 → 384 channels) built strictly from PyTorch
            Conv2d, BatchNorm2d, ReLU, MaxPool2d, AdaptiveAvgPool2d, Dropout,
            and Linear layers. All 2,167,046 parameters are randomly initialized
            using Kaiming normal initialization.
          </p>
          <p className="mt-3 text-base leading-relaxed text-[#3E5749]">
            Training ran on Kaggle GPU for 20 epochs using AdamW (lr=1e-3,
            weight_decay=1e-4), ReduceLROnPlateau, mixed precision (AMP), and
            early stopping, achieving <strong>99.61%</strong> validation
            accuracy at Epoch 19.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <h2 className="text-xl font-bold text-[#122B1E]">Technology Stack</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {[
              ["Deep Learning", "PyTorch (Custom CNN From Scratch)"],
              ["Training", "Kaggle GPU · AMP · AdamW"],
              ["Backend API", "FastAPI · Pydantic · Uvicorn (Render)"],
              ["Frontend UI", "React · TypeScript · Tailwind (Vercel)"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-3.5"
              >
                <span className="font-semibold text-[#1B6B43]">{k}</span>
                <p className="mt-1 text-[#122B1E]">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Downloadable Report & Slides */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#122B1E]">
          Download Report &amp; Slides
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {downloads.map((dl) => {
            const Icon = dl.icon;
            return (
              <div
                key={dl.filename}
                className="flex flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${dl.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#122B1E]">
                        {dl.title}
                      </h3>
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${dl.badgeColor}`}
                      >
                        {dl.filename.split(".").pop()}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4A6355]">
                    {dl.desc}
                  </p>
                </div>
                <div className="mt-4">
                  <a
                    href={dl.url}
                    download={dl.filename}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B6B43] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333]"
                  >
                    <Download className="h-4 w-4" />
                    Download {dl.filename.split(".").pop()?.toUpperCase()}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Project Resources / External Links */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#122B1E]">Project Resources</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((res) => {
            const Icon = res.icon;
            const configured = Boolean(res.url);
            return (
              <div
                key={res.title}
                className="flex flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-5 w-5 text-[#1B6B43]" />
                    <h3 className="text-base font-bold text-[#122B1E]">
                      {res.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A6355]">
                    {res.desc}
                  </p>
                </div>
                <div className="mt-4">
                  {configured ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B43] hover:underline"
                    >
                      Open Resource
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  ) : (
                    <span className="inline-block rounded-lg bg-[#EDF3EA] px-3 py-1.5 text-xs font-medium text-[#4A6355]">
                      Link configurable via environment variable
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
