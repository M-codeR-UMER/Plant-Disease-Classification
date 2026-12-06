import { Leaf, Menu, X } from "lucide-react";
import { useState } from "react";

export type PageId =
  | "home"
  | "detect"
  | "performance"
  | "versions"
  | "dataset"
  | "about";

interface NavbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  backendHealthy: boolean | null;
}

const NAV_ITEMS: Array<{ id: PageId; label: string }> = [
  { id: "home", label: "Overview" },
  { id: "detect", label: "Detect Disease" },
  { id: "performance", label: "Model Performance" },
  { id: "dataset", label: "Dataset" },
  { id: "versions", label: "Model Versions" },
  { id: "about", label: "About & Resources" },
];

export function Navbar({ activePage, onNavigate, backendHealthy }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (id: PageId) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#D7E4D1] bg-[#F7F9F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="flex items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B6B43] text-white shadow-sm">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-base font-bold tracking-tight text-[#122B1E]">
              PlantCare AI
            </span>
            <span className="block text-[11px] font-medium text-[#4A6355]">
              Custom CNN Diagnostics
            </span>
          </div>
        </button>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#1B6B43] text-white"
                    : "text-[#314A3C] hover:bg-[#E7F0E3] hover:text-[#122B1E]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-[#D7E4D1] bg-white px-2.5 py-1 text-xs font-medium text-[#314A3C] sm:inline-flex"
            title="FastAPI Backend Status"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendHealthy === true
                  ? "bg-emerald-500"
                  : backendHealthy === false
                  ? "bg-amber-500"
                  : "bg-slate-300"
              }`}
            />
            {backendHealthy === true
              ? "API Ready"
              : backendHealthy === false
              ? "API Waking"
              : "Checking API"}
          </span>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-[#122B1E] hover:bg-[#E7F0E3] lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D7E4D1] bg-white px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                    active
                      ? "bg-[#1B6B43] text-white"
                      : "text-[#314A3C] hover:bg-[#EDF3EA]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
