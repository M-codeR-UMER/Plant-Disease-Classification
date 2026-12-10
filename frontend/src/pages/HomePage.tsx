import {
  ArrowRight,
  Cpu,
  Database,
  Layers,
  Microscope,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { AboutResourcesSection } from "../components/AboutResourcesSection";
import type { PageId } from "../components/Navbar";
import { TrainingPipelineDiagram } from "../components/TrainingPipelineDiagram";

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  accuracy?: number;
}

export function HomePage({ onNavigate, accuracy }: HomePageProps) {
  const accDisplay = accuracy ? `${(accuracy * 100).toFixed(2)}%` : "99.41%";

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1B6B43]/30 bg-gradient-to-br from-[#122B1E] via-[#173B28] to-[#1E4F35] p-8 text-white shadow-sm sm:p-10 lg:p-12">
        <div className="relative z-10 max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-100">
            <Microscope className="h-3.5 w-3.5" />
            PyTorch CNN · Trained From Scratch
          </div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.65rem]">
            Leaf Disease &amp; Open-Set Screening for 38 Crop Classes
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-emerald-100/90 sm:text-base lg:text-lg">
            A 5-block custom CNN trained from Kaiming initialization on 87,867
            PlantVillage RGB leaf images, paired with YOLO11x leaf cropping and
            out-of-distribution rejection so unfamiliar leaves aren&apos;t
            forced into a bad diagnosis.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("detect")}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#0E2418] shadow-xs transition-colors hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#122B1E]"
            >
              Open Workbench
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("performance")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#122B1E]"
            >
              View Metrics
            </button>
          </div>
        </div>
      </section>

      {/* KPI Strip (4 equal-height cards) */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Disease & Healthy Classes",
            value: "38",
            sub: "14 crop species",
            icon: Layers,
          },
          {
            label: "Dataset",
            value: "87,867",
            sub: "70,295 train · 17,572 valid",
            icon: Database,
            link: "https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset",
          },
          {
            label: "Validation Accuracy (v2.0.0)",
            value: accDisplay,
            sub: "Epoch 20 · 99.20% Open-Set AUROC",
            icon: ShieldCheck,
          },
          {
            label: "Model Size",
            value: "2.17M",
            sub: "5 ConvBlocks · 160×160 RGB",
            icon: Cpu,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                    {stat.label}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3EA] text-[#1B6B43]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-[#122B1E]">
                  {stat.value}
                </p>
              </div>
              <div className="mt-2">
                <p className="text-sm text-[#3E5749]">{stat.sub}</p>
                {stat.link && (
                  <a
                    href={stat.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-block text-xs font-semibold text-[#1B6B43] hover:underline"
                  >
                    View Kaggle Dataset →
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Problem Statement & Two-Stage Pipeline Flow */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
              Motivation
            </span>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
              Problem Statement
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#3E5749] sm:text-base">
              Late detection of blight, rust, scab, and viral curl costs real
              yield, and checking leaves by hand across a field doesn&apos;t
              scale.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#3E5749] sm:text-base">
              This project tests a compact, from-scratch PyTorch CNN (
              <code className="rounded bg-[#EDF3EA] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#122B1E]">
                PlantDiseaseCNN
              </code>
              ) that classifies 38 known leaf classes and flags leaves outside
              that set as unrecognizable instead of guessing with high
              confidence.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-7">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Two-Stage Inference
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
            How It Works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Upload & Detect Leaf",
                desc: "Upload a JPG or PNG photo. YOLO11x checks for a leaf and crops the leaf area so background clutter doesn't skew results.",
                icon: UploadCloud,
              },
              {
                step: "02",
                title: "Normalize to 160×160",
                desc: "The cropped leaf is resized to 160×160 RGB and normalized with mean/std (0.5, 0.5, 0.5) using the exact same transform used during evaluation.",
                icon: Layers,
              },
              {
                step: "03",
                title: "Screen & Classify",
                desc: "The CNN returns top-3 class probabilities alongside Open-Set signals (calibrated confidence, centroid similarity, and energy) to accept a match or mark it unrecognizable.",
                icon: Microscope,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="flex flex-col rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tabular-nums text-[#1B6B43]">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#1B6B43]" />
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[#122B1E]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#3E5749]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Merged Architecture & Training Pipeline Diagram */}
      <TrainingPipelineDiagram />

      {/* About & Project Resources */}
      <section className="space-y-6 border-t border-[#D7E4D1] pt-10">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#1B6B43]">
            Documentation &amp; Links
          </span>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#122B1E] sm:text-2xl">
            About &amp; Project Resources
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#3E5749] sm:text-base">
            Architecture notes, evaluation exports, datasets, and source links
            for PlantCare AI.
          </p>
        </div>
        <AboutResourcesSection showHeading={false} />
      </section>
    </div>
  );
}
