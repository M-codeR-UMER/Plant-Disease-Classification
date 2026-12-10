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
  "https://www.kaggle.com/code/albermalikmalber/plant-disease-classification-v2";

const KAGGLE_DATASET_URL =
  "https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset";

const PLANTVILLAGE_URL =
  "https://github.com/spMohanty/PlantVillage-Dataset";

const DEFAULT_YOUTUBE_URL = "https://www.youtube.com/watch?v=_bnuSgkI_Fg";

export function AboutResourcesSection({ showHeading = true }: { showHeading?: boolean }) {
  const downloads = [
    {
      title: "Technical Report (.pdf)",
      desc: "Complete 21-section academic report covering CNN architecture, math, training schedule, and evaluation.",
      filename: "PlantCare_AI_Technical_Report.pdf",
      url: `${GITHUB_URL}/raw/main/docs/PlantCare_AI_Technical_Report.pdf`,
      icon: FileText,
      color: "bg-rose-50 text-rose-700",
      badgeColor: "bg-rose-100 text-rose-800",
    },
    {
      title: "Technical Report (.docx)",
      desc: "Editable Word document containing the full methodology, metrics tables, and system diagrams.",
      filename: "PlantCare_AI_Technical_Report.docx",
      url: `${GITHUB_URL}/raw/main/docs/PlantCare_AI_Technical_Report.docx`,
      icon: FileText,
      color: "bg-sky-50 text-sky-700",
      badgeColor: "bg-sky-100 text-sky-800",
    },
    {
      title: "Project Slides (.pptx)",
      desc: "10-slide widescreen deck summarizing problem scope, two-stage pipeline, training curves, and cloud serving.",
      filename: "plantcare-ai-presentation.pptx",
      url: `${GITHUB_URL}/raw/main/docs/plantcare-ai-presentation.pptx`,
      icon: Presentation,
      color: "bg-amber-50 text-amber-700",
      badgeColor: "bg-amber-100 text-amber-800",
    },
  ];

  const resources = [
    {
      title: "GitHub Repository",
      desc: "PyTorch CNN, YOLO11x leaf detector wrapper, FastAPI API, and React dashboard.",
      url: GITHUB_URL,
      icon: Github,
    },
    {
      title: "Kaggle Notebook (v2.0.0)",
      desc: "GPU training notebook with Label Smoothing, CosineAnnealingLR, and 50/50 Open-Set calibration.",
      url: KAGGLE_NOTEBOOK_URL,
      icon: BookOpen,
    },
    {
      title: "Kaggle Dataset (38 Classes)",
      desc: "87,867 RGB leaf images across 14 crop species (70,295 train / 17,572 valid).",
      url: KAGGLE_DATASET_URL,
      icon: Database,
    },
    {
      title: "Original PlantVillage Source",
      desc: "Upstream open-access plant pathology leaf repository by Hughes & Salathé.",
      url: PLANTVILLAGE_URL,
      icon: Database,
    },
    {
      title: "Model Releases (v2.0.0 & v1.0.0)",
      desc: "Download best_model.pth (8.30 MB), ood_calibration.json, and bundle manifests.",
      url: `${GITHUB_URL}/releases/tag/v2.0.0`,
      icon: Package,
    },
    {
      title: "YouTube Demo Video",
      desc: "Recorded demonstration of Kaggle training, FastAPI inference, and live web UI.",
      url: import.meta.env.VITE_YOUTUBE_URL || DEFAULT_YOUTUBE_URL,
      icon: Youtube,
    },
    {
      title: "LinkedIn Project Post",
      desc: "Project summary post highlighting architecture design and evaluation benchmarks.",
      url: import.meta.env.VITE_LINKEDIN_URL || "",
      icon: Share2,
    },
  ];

  return (
    <div className="space-y-10">
      {showHeading && (
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Documentation &amp; Artifacts
          </span>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight text-[#122B1E] sm:text-4xl lg:text-[2.65rem]">
            About &amp; Project Resources
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#3E5749] sm:text-base">
            Architecture notes, evaluation exports, datasets, and source links for PlantCare AI.
          </p>
        </div>
      )}

      {/* Downloadable Deliverables (3-column row) */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
          Downloadable Deliverables
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {downloads.map((dl) => {
            const Icon = dl.icon;
            const ext = dl.filename.split(".").pop()?.toUpperCase();
            return (
              <div
                key={dl.filename}
                className="flex flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${dl.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[#122B1E] sm:text-lg">
                        {dl.title}
                      </h3>
                      <span
                        className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold uppercase ${dl.badgeColor}`}
                      >
                        {ext}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#3E5749]">
                    {dl.desc}
                  </p>
                </div>
                <div className="mt-5">
                  <a
                    href={dl.url}
                    download={dl.filename}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B6B43] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#145333] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2"
                  >
                    <Download className="h-4 w-4" />
                    Download {ext}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* External Resources + Technology Stack */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <h2 className="text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
            Datasets, Code &amp; Releases
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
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
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3EA] text-[#1B6B43]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-base font-bold text-[#122B1E]">
                        {res.title}
                      </h3>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#3E5749]">
                      {res.desc}
                    </p>
                  </div>
                  <div className="mt-4">
                    {configured ? (
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B43] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43]"
                      >
                        Open Resource
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : (
                      <span className="inline-block rounded-lg bg-[#EDF3EA] px-3 py-1.5 text-xs font-semibold text-[#4A6355]">
                        Configurable via VITE_LINKEDIN_URL
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <h2 className="text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
            Technology Stack
          </h2>
          <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
            <div className="space-y-3">
              {[
                ["Stage-0 Leaf Gate", "Ultralytics YOLO11x + OpenCV"],
                ["Disease Classifier", "PyTorch Custom CNN (From Scratch)"],
                ["Open-Set Calibration", "Temperature Scaling + L2 Centroids + Energy"],
                ["Training Infra", "Kaggle GPU · AMP · AdamW · Cosine LR"],
                ["Backend API", "FastAPI · Pydantic · Uvicorn (Render)"],
                ["Frontend Dashboard", "React · TypeScript · Tailwind (Vercel)"],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-3.5"
                >
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
                    {k}
                  </span>
                  <p className="mt-1 text-sm font-semibold text-[#122B1E]">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
