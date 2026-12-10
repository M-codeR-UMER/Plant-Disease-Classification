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

  const statusBadge = (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-[#D7E4D1] bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#3E5749] shadow-2xs"
      title="FastAPI Backend Status"
    >
      <span
        className={`h-2 w-2 rounded-full ${
          backendHealthy === true
            ? "bg-emerald-600"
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
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#D7E4D1] bg-[#F7F9F5]/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="flex items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B6B43] text-white shadow-xs">
            <Leaf className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-lg font-bold tracking-tight text-[#122B1E] sm:text-xl">
              PlantCare AI
            </span>
            <span className="block text-xs font-medium text-[#4A6355]">
              Leaf Disease &amp; Open-Set Lab
            </span>
          </div>
        </button>

        <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => handleSelect(item.id)}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2 sm:text-[15px] ${
                  active
                    ? "bg-[#1B6B43] text-white shadow-xs"
                    : "text-[#3E5749] hover:bg-[#EDF3EA] hover:text-[#122B1E]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">{statusBadge}</div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-xl border border-[#D7E4D1] bg-white p-2 text-[#122B1E] hover:bg-[#EDF3EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2 lg:hidden"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D7E4D1] bg-white px-4 py-4 shadow-sm sm:px-6 lg:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1.5">
            <div className="mb-2 sm:hidden">{statusBadge}</div>
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => handleSelect(item.id)}
                  className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] ${
                    active
                      ? "bg-[#1B6B43] text-white"
                      : "text-[#3E5749] hover:bg-[#EDF3EA] hover:text-[#122B1E]"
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
