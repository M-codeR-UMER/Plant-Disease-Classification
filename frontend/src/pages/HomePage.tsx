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
    <div className="space-y-14">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-[#D7E4D1] bg-gradient-to-br from-[#122B1E] via-[#173B28] to-[#1E4F35] p-8 text-white shadow-lg sm:p-12">
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-white/10 px-3.5 py-1 text-xs font-medium text-emerald-100">
            <Microscope className="h-3.5 w-3.5" />
            Custom PyTorch CNN · Trained From Scratch
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
            Rapid Plant Leaf Disease Diagnostics Without Pretrained Shortcuts
          </h1>
          <p className="text-base leading-relaxed text-emerald-100/90 sm:text-lg">
            PlantCare AI classifies 38 crop disease and healthy leaf categories
            using an independently designed 5-block Convolutional Neural Network
            initialized with random Kaiming weights and trained end-to-end on
            87,867 RGB leaf images.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("detect")}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#0E2418] shadow-sm transition hover:bg-emerald-300"
            >
              Try Disease Detection
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("performance")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              View Evaluation Metrics
            </button>
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Disease & Healthy Classes",
            value: "38",
            sub: "14 crop species covered",
            icon: Layers,
          },
          {
            label: "Training & Validation Images",
            value: "87,867",
            sub: "70,295 train · 17,572 valid",
            icon: Database,
          },
          {
            label: "Validation Accuracy (v2.0.0)",
            value: accDisplay,
            sub: "Epoch 20 · 99.20% Open-Set AUROC",
            icon: ShieldCheck,
          },
          {
            label: "Custom CNN Parameters",
            value: "2.17M",
            sub: "5 ConvBlocks · 160×160 RGB",
            icon: Cpu,
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#D7E4D1] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4A6355]">
                  {stat.label}
                </span>
                <Icon className="h-4 w-4 text-[#1B6B43]" />
              </div>
              <p className="mt-2 font-mono text-3xl font-bold text-[#122B1E]">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-[#4A6355]">{stat.sub}</p>
              {stat.label === "Training & Validation Images" && (
                <a
                  href="https://www.kaggle.com/datasets/vipoooool/new-plant-diseases-dataset"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-[11px] font-semibold text-[#1B6B43] hover:underline"
                >
                  View Kaggle Dataset →
                </a>
              )}
            </div>
          );
        })}
      </section>

      {/* Problem & How It Works */}
      <section className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-2">
          <h2 className="text-lg font-bold text-[#122B1E]">Problem Statement</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#3E5749]">
            Crop pathogens cause substantial yield losses when foliar symptoms
            such as blights, rusts, scabs, and viral leaf curls are identified
            too late. Manual field scouting does not scale across large farms.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#3E5749]">
            PlantCare AI provides instant leaf-level screening through a
            lightweight custom CNN built solely from fundamental PyTorch
            convolutional, normalization, pooling, and linear layers.
          </p>
        </div>

        <div className="rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs lg:col-span-3">
          <h2 className="text-lg font-bold text-[#122B1E]">How It Works</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Upload Leaf Image",
                desc: "Drop a JPG or PNG leaf photograph into the diagnostic workbench.",
                icon: UploadCloud,
              },
              {
                step: "02",
                title: "Exact Preprocessing",
                desc: "FastAPI validates RGB channels, resizes to 160×160, and normalizes identically to validation.",
                icon: Layers,
              },
              {
                step: "03",
                title: "Top-3 Diagnosis",
                desc: "PlantDiseaseCNN computes 38-class probabilities and returns confidence scores in milliseconds.",
                icon: Microscope,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#1B6B43]">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#1B6B43]" />
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[#122B1E]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4A6355]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Custom Training Approach Diagram */}
      <TrainingPipelineDiagram />

      {/* About, Downloads, Dataset Links & Project Resources */}
      <section className="space-y-6 border-t border-[#D7E4D1] pt-10">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#122B1E]">
            About &amp; Project Resources
          </h2>
          <p className="mt-1 text-base text-[#4A6355]">
            Complete methodology, downloadable academic deliverables, dataset
            sources, and live links.
          </p>
        </div>
        <AboutResourcesSection showHeading={false} />
      </section>
    </div>
  );
}
