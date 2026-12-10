# Frontend Quick Reference (`frontend/GEMINI.md`)

Inherits all design system rules from root `../GEMINI.md`.

## Container & Shell Rules
- Header, `<main>`, and `<footer>` inner wrappers: `w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10`.
- Page vertical spacing: `space-y-10`. Grid gaps: `gap-5` or `gap-6`.

## Component Conventions
- **Cards:** `rounded-2xl border border-[#D7E4D1] bg-white p-6 shadow-xs`.
- **Sub-tiles:** `rounded-xl border border-[#E5EDE1] bg-[#F7F9F5] p-4`.
- **Numbers / Metrics / Code:** `font-mono tabular-nums`.
- **Interactive Controls:** Include `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B43] focus-visible:ring-offset-2`.
- **Active Nav Items:** Set `aria-current={active ? "page" : undefined}`.

## Three Mandatory Inference Result States (`DetectPage.tsx`)
1. `status === "not_a_leaf"` (or legacy `"rejected"`): Rose card (`border-rose-200 bg-rose-50 text-rose-900`) — zero fabricated disease scores.
2. `status === "unrecognized"`: Amber card (`border-amber-200 bg-amber-50 text-amber-900`) — leaf detected/cropped, OSR diagnostic metrics shown (`osr_score`, `cosine_similarity`, `energy_score`, `decision_margin < 0`).
3. `status === "accepted"`: Emerald/status card — predicted plant & disease, calibrated confidence bar, `top_3` candidates, leaf bbox/crop preview, and Open-Set diagnostics.

## Verification Command
```bash
cd frontend && npm run build
```
