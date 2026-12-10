# PlantCare AI — Engineering & Frontend Design System Standards (`GEMINI.md`)

This document codifies the visual design system, layout geometry, typography scale, copywriting standards, and API contract rules for **PlantCare AI**. All future UI, component, and documentation edits must follow these standards to maintain a cohesive, editorial-grade agritech & ML lab dashboard aesthetic.

---

## 1. Visual Aesthetic & Color Tokens

### Surface & Ink Palette
| Role | Hex / Tailwind Token | Usage |
| :--- | :--- | :--- |
| Canvas Background | `#F7F9F5` | Global page body and nested neutral tiles |
| Elevated Card Surface | `#FFFFFF` | Primary cards, tables, modals, workbench panels |
| Muted Sage Sub-Surface | `#EDF3EA` / `#F3F7F0` | Icon badges, hover fills, secondary containers |
| Hairline Border (1px) | `#D7E4D1` / `#E5EDE1` | Card borders (`#D7E4D1`), inner tile/table dividers (`#E5EDE1`) |
| Forest Primary Accent | `#1B6B43` (hover `#145333`) | Primary CTAs, active nav tabs, key numeric highlights |
| Dark Evergreen Ink | `#122B1E` | Headings, primary labels, tabular metric values |
| Secondary Slate-Green Ink | `#3E5749` / `#4A6355` | Body paragraphs (`#3E5749`), subtitles & eyebrow captions (`#4A6355`) |

### Semantic Status Tokens (Consistent Across All Views)
- **`accepted` / Healthy / Active Production:** Emerald (`#1B6B43` / `text-emerald-800` on `bg-emerald-50` with `border-emerald-200`, solid badge `bg-[#1B6B43] text-white` or `bg-emerald-700 text-white`).
- **`unrecognized` / Caution / Open-Set Warning / Disease Alert:** Amber (`text-amber-900` on `bg-amber-50` with `border-amber-200` / `border-amber-300`, solid badge `bg-amber-700 text-white`).
- **`not_a_leaf` / Error / Rejected:** Rose (`text-rose-900` on `bg-rose-50` with `border-rose-200` / `border-rose-300`, solid badge `bg-rose-700 text-white`).

---

## 2. Layout Grid & Responsive Containers

- **Unified Page Shell:** Sticky `<header>`, `<main>`, and `<footer>` inner containers must all use:
  ```
  w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10
  ```
- **Card Geometry:**
  - Primary card: `rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs`
  - Nested stat/metric tile: `rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4`
- **Vertical Rhythm & Grid Gaps:**
  - Major page sections: `space-y-10`
  - Multi-column grids: `gap-5` or `gap-6`
  - Zero horizontal overflow from `375px` mobile viewports through `1440px+` wide desktop screens (`overflow-x-auto` on tables).

---

## 3. Typography Scale & Numeric Rules

- **Primary Font:** `Plus Jakarta Sans` (body/UI), `JetBrains Mono` (code, metrics, filenames, tensor shapes, version tags).
- **Page Title (`h1`):** `text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-tight text-[#122B1E]`
- **Section Heading (`h2`):** `text-xl sm:text-2xl font-bold tracking-tight text-[#122B1E]`
- **Card Heading (`h3`):** `text-base sm:text-lg font-bold text-[#122B1E]`
- **Body & Descriptions:** `text-sm sm:text-base leading-relaxed text-[#3E5749]` (never use cramped `text-[11px]` for body prose).
- **Eyebrow Labels & Status Pills:** `text-xs font-semibold uppercase tracking-wider`
- **Numeric Readouts & Identifiers:** Always apply `font-mono tabular-nums` on accuracies, F1 scores, AUROC, FPR, confidence percentages, latency (`ms`), bounding box coordinates, tensor shapes, and version strings.

---

## 4. Copywriting & UX Standards

- **Direct, Factual Engineering Copy:** State exact architectures, dataset sizes, preprocessing parameters, and limitations plainly. Avoid AI-template hype ("revolutionize", "without pretrained shortcuts", "seamless end-to-end walkthrough").
- **Zero Duplicate Methodology Prose:** Keep architecture/pipeline explanations consolidated inside the Training Pipeline & Architecture card rather than repeating paragraphs in About/Resources.
- **Explicit Interactive States:**
  - Client-side upload validation (JPG/JPEG/PNG and `<= 10 MB`).
  - Explicit loading spinners/skeletons during async inference or figure fetches.
  - Distinct visual cards for all 3 inference outcomes: `"not_a_leaf"`, `"unrecognized"`, and `"accepted"`.
  - Graceful fallback states when the FastAPI backend is asleep or offline.
- **Accessibility:**
  - Semantic `<header>`, `<nav>`, `<main>`, `<section>`, and `<footer>` landmarks.
  - `aria-current="page"` on active navigation links/buttons.
  - Visible `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2` rings on interactive controls.

---

## 5. Backend & API Contract Integrity

- Never invent or hardcode fake metrics; all displayed metrics must match exported `kaggle_output_v2` / `results/` artifacts.
- Preserve existing FastAPI endpoint bindings: `/health`, `/api/model-info`, `/api/predict`, `/api/results`, `/api/results/figures`, and `/api/files`.
- Always run `npm run build` (`tsc -b && vite build`) inside `frontend/` before committing frontend changes.
