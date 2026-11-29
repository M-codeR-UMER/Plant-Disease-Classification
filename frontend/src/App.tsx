import { useEffect, useState } from "react";
import { Navbar, type PageId } from "./components/Navbar";
import { AboutPage } from "./pages/AboutPage";
import { DatasetPage } from "./pages/DatasetPage";
import { DetectPage } from "./pages/DetectPage";
import { HomePage } from "./pages/HomePage";
import { PerformancePage } from "./pages/PerformancePage";
import { api } from "./services/api";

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
    <div className="min-h-screen bg-[#F7F9F5] text-[#122B1E]">
      <Navbar
        activePage={page}
        onNavigate={setPage}
        backendHealthy={backendHealthy}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {page === "home" && (
          <HomePage onNavigate={setPage} accuracy={accuracy} />
        )}
        {page === "detect" && <DetectPage />}
        {page === "performance" && <PerformancePage />}
        {page === "dataset" && <DatasetPage />}
        {page === "about" && <AboutPage />}
      </main>

      <footer className="mt-12 border-t border-[#D7E4D1] bg-white/70 py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#4A6355] sm:px-6">
          <span>PlantCare AI · Custom CNN Plant Disease Detection</span>
          <span>PyTorch · FastAPI · React + TypeScript</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
