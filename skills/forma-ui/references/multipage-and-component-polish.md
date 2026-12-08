# Multi-Page Rollout, Revision Discipline & Single-Component Polish

Cohesion breaks in two predictable places: scaling one good screen across six routes (where shell chrome and spacing slowly drift), and iterating across revision rounds (where fixing critique B accidentally undoes fix A). Use these protocols to keep multi-page builds locked, revisions converging, and standalone components studio-grade.

---

## 1. Multi-Page Rollout Protocol

### Shell & Token Lock (Phase 0 — Always Single-Threaded)
Before building page 2..N, lock the shared foundation in one authoritative pass:
1. **Freeze `DESIGN.md` and Root Tokens:** Colors, typography scale, spacing ladder, radii, z-index layers, and density tier are committed once ([design-system-governance.md](design-system-governance.md)).
2. **Freeze Shell & Navigation Continuity:** Global header height, navigation rail width, active-route indicator, workspace switcher, responsive mobile drawer, and page-header slot geometry must remain pixel-identical across every route. Zero navigation jumping when switching tabs.
3. **Freeze Core Primitives:** `Button`, `Input`, `Select`, `Badge`, `DataTable`, `Dialog`, `Drawer`, `EmptyState`, and `Toast` are built and verified first so every route composes identical building blocks.

### Page-Type Rhythm Variation Without Breaking Identity
Consistency does **not** mean forcing every route into the same cookie-cutter template. Keep the **identity layer frozen** while varying the **layout rhythm** to match each page's job:

| Layer | Status Across Routes | Examples |
| :--- | :--- | :--- |
| **Frozen Identity Layer** | 100% identical across all pages | Token palette, font families, type weights, border radius, hairline weight, focus ring, shell chrome, button styles |
| **Adaptive Rhythm Layer** | Tailored to route archetype | Dashboard = compact table + metric strip; Detail View = master-detail or 2-column reading + metadata rail; Settings = narrow `680px` single-column form; Billing = plan comparison + invoice ledger; Auth/Onboarding = centered focused card without app rail |

### Parallel Worker Isolation Rules
When delegating multiple routes to parallel subagents or swarm workers:
- **Hard File Ownership:** Assign each worker exclusively to its own route directory/component files (e.g., `src/pages/billing/*`, `src/pages/team/*`).
- **Never Edit Shared CSS / Tokens Concurrently:** Workers MUST NOT edit `globals.css`, `tokens.css`, `tailwind.config.*`, `DESIGN.md`, or shared `src/components/ui/*` primitives in parallel. If a worker discovers a missing primitive or token need, it reports the request back to the coordinator/integrator rather than mutating shared files.
- **Cross-Route Parity Sweep:** After all routes land, capture every route in one batch and generate a side-by-side contact sheet so shell alignment and visual continuity are verified across the whole app at once:

```bash
node <skill>/scripts/inspect_page.mjs \
  http://localhost:3000/orders \
  http://localhost:3000/customers \
  http://localhost:3000/settings \
  --size desktop,mobile \
  --out .forma-ui/rollout-sweep
```

Because `>= 2` targets are passed, `inspect_page.mjs` automatically stitches `sheet.png` so any header shift, font mismatch, or card-style drift across routes stands out immediately.

---

## 2. Structured Revision Rounds (Anti-Drift Lock)

Unstructured revisions ("make it pop more", "tweak spacing everywhere") destroy working craft and cause infinite oscillation. Every revision cycle must be **diff-scoped** and **snapshot-guarded**.

### The 4-Step Revision Cycle
1. **Snapshot Before Editing:** Before starting Round `N`, preserve the previous passing screenshot directory (e.g., `.forma-ui/round-1/`) and record its blind review score (from [blind-visual-reviewer.md](blind-visual-reviewer.md)) plus key `report.json` metrics.
2. **Diff-Scoped Critique Only:** Write a tight defect list capped at **3–5 concrete items** with exact elements/selectors and measurable target fixes (e.g., `"1. .pricing-card: remove inner nested border box; 2. .hero-cta: raise contrast from 3.4:1 to >= 4.5:1; 3. mobile 390px: fix horizontal overflow in .tab-bar"`). Ban vague global rewrites when only localized defects remain.
3. **Touch Only Defective Surfaces:** Do not restyle passing sections "while you're in the file." Preserve what already scored well.
4. **Delta Re-Capture & Anti-Drift Decision:** Re-capture only the affected routes/viewports (`--selector` or targeted URLs) and compare against the previous snapshot:

| Round Outcome | Action |
| :--- | :--- |
| **Score Improved (`>= +0.3`) & Zero New Defects** | Promote current build as the new Best Snapshot. Continue only if below target bar (`9.0+`) and round `< 3`. |
| **Score Plateaued (`< +0.3` gain) or Oscillating** | **STOP immediately.** Lock the highest-scoring snapshot and ship—do not burn turns churning neutral edits. |
| **Score Regressed or New Blocker Introduced** | **Revert** the regressing change back to the Best Snapshot, isolate the single failing defect, and apply a surgical fix. |

---

## 3. Single-Component Deep Polish

When the user asks to elevate or build **one signature component** (a command palette, pricing selector, audio waveform player, date-range picker, interactive chart tooltip, or data card), shift from page-scale planning to microscopic material and interaction craft.

### Step 1 — Pick ONE Visual Protagonist
Every great component has **one** unmistakable visual focal point; everything else plays support.
- Example: In a Date-Range Picker, the **selected range band & active boundary endpoints** are the protagonist; month headers, weekday labels, and inactive dates recede to quiet muted ink.
- Example: In a Command Palette, the **highlighted active result row & keyboard shortcut keycaps** are the protagonist; group labels and icons stay ultra-quiet.
- Derive every secondary accent, hover tint, and border highlight from the protagonist's color and material register—never introduce a second competing accent hue.

### Step 2 — Complete Micro-State Polish Matrix
Verify and craft all **7 micro-states** explicitly on the component:

| Micro-State | Craft Standard |
| :--- | :--- |
| **1. Rest** | Crisp edge definition (`1px` hairline or subtle tonal step), balanced internal optical padding (visually centered icons/text, accounting for cap-height). |
| **2. Hover** | Immediate, restrained surface or border transition (`100ms–150ms`, compositor-only where possible); zero layout shift (`border-width` changes must not wiggle size). |
| **3. Press / Active Detent** | Tactile feedback within `<= 100ms` (subtle brightness/tonal press or micro-scale detent `0.985–0.99`, honoring `prefers-reduced-motion`). |
| **4. Focus-Visible** | Dedicated keyboard focus ring (`2px solid var(--accent)`, `2px` offset) unobstructed by `overflow: hidden` parent wrappers. |
| **5. Selected / Checked / Current** | Unmistakable state contrast legible without relying on hue alone (pair tint/fill with weight shift, icon/checkmark, or solid indicator bar). |
| **6. Loading / Busy** | Geometry-locked spinner or subtle shimmer keeping exact width and height (`aria-busy="true"`); ignores duplicate clicks. |
| **7. Edge Overflow & Extreme Content** | Tested with 35-character unbroken strings, mixed CJK + English labels, 0 values, 6-digit tabular figures (`$1,248,990.00`), and multi-line wrapping without clipping adjacent icons or breaking border radii. |

### Step 3 — Dual-Context Verification (Standalone + In-Context)
A component that looks impressive isolated on a centered blank canvas often breaks inside a cramped sidebar or mobile sheet. Always inspect **both**:
1. **Standalone Isolation Capture:** Render all 7 micro-states side-by-side (or step through them with `--steps` / `--param` + `--states` and `--selector`) at `desktop` and `mobile` with `--stress-probe`:
   ```bash
   node <skill>/scripts/inspect_page.mjs http://localhost:3000/component-preview \
     --selector "[data-component='date-picker']" \
     --size desktop,mobile \
     --stress-probe \
     --out .forma-ui/component-solo
   ```
2. **In-Context Integration Capture:** Mount the component inside its real production parent (e.g., inside a dense table toolbar, a `390px` mobile drawer, or adjacent to sibling buttons) and verify baseline alignment, z-index layering, backdrop collision, and visual weight proportionality against neighboring controls.
3. **Component Polish Review:** Run the **Component Polish** review mode in [review-protocols.md](review-protocols.md) to verify micro-state craft objectively.
