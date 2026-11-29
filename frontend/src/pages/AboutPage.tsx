import { ExternalLink, FileText, Github, Presentation, Share2, Youtube } from "lucide-react";

export function AboutPage() {
  const resources = [
    {
      title: "GitHub Repository",
      desc: "Full PyTorch CNN source code, Kaggle notebook, FastAPI backend, and React frontend.",
      url:
        import.meta.env.VITE_GITHUB_REPO_URL ||
        "https://github.com/M-codeR-UMER/Plant-Disease-Classification",
      icon: Github,
    },
    {
      title: "Technical Project Report",
      desc: "Complete academic report covering architecture math, EDA, training, and deployment.",
      url: import.meta.env.VITE_REPORT_URL || "",
      icon: FileText,
    },
    {
      title: "Project Presentation",
      desc: "Slide deck summarizing problem statement, CNN design, and validation results.",
      url: import.meta.env.VITE_SLIDES_URL || "",
      icon: Presentation,
    },
    {
      title: "YouTube Demonstration",
      desc: "End-to-end walkthrough of training, API inference, and live web deployment.",
      url: import.meta.env.VITE_YOUTUBE_URL || "",
      icon: Youtube,
    },
    {
      title: "LinkedIn Project Post",
      desc: "Project showcase and architectural highlights.",
      url: import.meta.env.VITE_LINKEDIN_URL || "",
      icon: Share2,
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#122B1E] sm:text-3xl">
          About PlantCare AI & Resources
        </h1>
        <p className="mt-1.5 text-sm text-[#4A6355]">
          Deep Learning semester project built from scratch without pretrained
          weights or transfer learning.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[#122B1E]">
            Custom CNN Design & Methodology
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#3E5749]">
            `PlantDiseaseCNN` consists of five progressive convolutional blocks
            (`32 → 64 → 128 → 256 → 384` channels) built strictly from PyTorch
            `Conv2d`, `BatchNorm2d`, `ReLU`, `MaxPool2d`, `AdaptiveAvgPool2d`,
            `Dropout`, and `Linear` layers. All parameters are randomly
            initialized using Kaiming normal initialization.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#3E5749]">
            Training ran on Kaggle GPU for 20 epochs using `AdamW` (`lr=1e-3`,
            `weight_decay=1e-4`), `ReduceLROnPlateau`, mixed precision (`AMP`),
            and early stopping, achieving <strong>99.61%</strong> validation
            accuracy at Epoch 19.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[#122B1E]">Technology Stack</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            {[
              ["Deep Learning", "PyTorch (Custom CNN From Scratch)"],
              ["Training", "Kaggle GPU · AMP · AdamW"],
              ["Backend API", "FastAPI · Pydantic · Uvicorn (Render)"],
              ["Frontend UI", "React · TypeScript · Tailwind (Vercel)"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-3"
              >
                <span className="font-semibold text-[#1B6B43]">{k}</span>
                <p className="mt-1 text-[#122B1E]">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#122B1E]">Project Resources</h2>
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
                    <h3 className="text-sm font-bold text-[#122B1E]">
                      {res.title}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4A6355]">
                    {res.desc}
                  </p>
                </div>
                <div className="mt-4">
                  {configured ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B43] hover:underline"
                    >
                      Open Resource
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="inline-block rounded-lg bg-[#EDF3EA] px-2.5 py-1 text-[11px] font-medium text-[#4A6355]">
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
