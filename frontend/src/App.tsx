import { Github, Heart, Leaf } from "lucide-react";
import { useEffect, useState } from "react";
import { Navbar, type PageId } from "./components/Navbar";
import { AboutPage } from "./pages/AboutPage";
import { DatasetPage } from "./pages/DatasetPage";
import { DetectPage } from "./pages/DetectPage";
import { HomePage } from "./pages/HomePage";
import { ModelVersionsPage } from "./pages/ModelVersionsPage";
import { PerformancePage } from "./pages/PerformancePage";
import { api } from "./services/api";

const GITHUB_URL =
  import.meta.env.VITE_GITHUB_REPO_URL ||
  "https://github.com/M-codeR-UMER/Plant-Disease-Classification";

export function App() {
  const [page, setPage] = useState<PageId>("home");
  const [backendHealthy, setBackendHealthy] = useState<boolean | null>(null);
  const [accuracy, setAccuracy] = useState<number | undefined>(undefined);

  useEffect(() => {
    api
      .getHealth()
      .then((h) => setBackendHealthy(h.model_loaded))
      .catch(() => setBackendHealthy(false));

    api
      .getResults()
      .then((res) => setAccuracy(res.metrics.accuracy))
      .catch(() => undefined);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9F5] text-[#122B1E]">
      <Navbar
        activePage={page}
        onNavigate={setPage}
        backendHealthy={backendHealthy}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {page === "home" && (
          <HomePage onNavigate={setPage} accuracy={accuracy} />
        )}
        {page === "detect" && <DetectPage />}
        {page === "performance" && <PerformancePage />}
        {page === "versions" && <ModelVersionsPage />}
        {page === "dataset" && <DatasetPage />}
        {page === "about" && <AboutPage />}
      </main>

      <footer className="mt-auto border-t border-[#D7E4D1] bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
            {/* Brand & Student Info */}
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1B6B43] text-white">
                <Leaf className="h-4 w-4" />
              </span>
              <div>
                <span className="block text-base font-bold text-[#122B1E]">
                  PlantCare AI
                </span>
                <span className="block text-xs text-[#4A6355]">
                  Custom CNN Plant Disease Detection
                </span>
              </div>
            </div>

            {/* Student Details */}
            <div className="text-center text-sm leading-relaxed text-[#4A6355]">
              <p className="font-semibold text-[#122B1E]">Muhammad Alber</p>
              <p>Student ID: su92-bscsm-f23-353 · Section: BSCS-7A</p>
            </div>

            {/* Links & Attribution */}
            <div className="flex flex-col items-center gap-2 sm:items-end">
              <div className="flex items-center gap-2">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-lg border border-[#D7E4D1] bg-[#F7F9F5] px-3 py-1.5 text-xs font-semibold text-[#1B6B43] transition-colors hover:bg-[#E7F0E3]"
                >
                  <Github className="h-3.5 w-3.5" />
                  Source Code
                </a>
                <a
                  href={`${GITHUB_URL}/releases`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-lg border border-[#D7E4D1] bg-[#F7F9F5] px-3 py-1.5 text-xs font-semibold text-[#1B6B43] transition-colors hover:bg-[#E7F0E3]"
                >
                  Releases
                </a>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-[#4A6355]">
                <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                Muhammad Alber
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
