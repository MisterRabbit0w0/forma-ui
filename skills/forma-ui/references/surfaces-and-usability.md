# Surfaces, Workspaces, Usability & Brownfield Renovation

Open this file for tools/dashboards/tables, complex forms/dialogs/states, existing-codebase renovations, or `DESIGN.md` governance.

---

## 1. Object-led tools, dashboards & workspaces

Do not dress operational software in landing-page clothes or generic "4 equal KPI cards + 3 charts" templates:

- **Open on the work itself**: compress page title, scope, active filters, and primary action into one compact header bar. The first rows of the primary table, queue, or canvas must appear fully above the fold in the primary target viewport — **zero** marketing hero banners, eyebrow tags, or prose paragraphs explaining what the page does.
- **Object-first hierarchy**: lead with the operational entity the user acts on (shipment, invoice, ticket, job) and surface anomalies/exceptions clearly without painting every normal row with loud colored pills. Show each metric once; summary numbers must match the rows below.
- **Visual encoding over prose (Don't make me read)**: turn quantities, thresholds, quotas, and deviations into scannable visual signals (inline progress/deviation bars, aligned tabular columns, spatial grouping) rather than spelling them out in sentences. Front-load action and status keywords ("Export CSV", "Requires restart") and drop polite filler preambles ("Click here to...").
- **Progressive detail on demand**: keep rows scannable (tabular numbers, clear sort/filter controls, concise single-line cells); slide out or expand full logs, timelines, and secondary actions in a detail drawer/panel when an object is selected.
- **Density matches frequency**: daily operator consoles use tighter spacing (`8–12px` cell padding, `13–14px` UI copy, crisp `0–6px` structural radii or clean hairlines) rather than bloated 1.5× marketing whitespace and oversized 32px cards.

---

## 2. Usability depth: forms, states & overlays

Build real working states, not just the happy path:

- **All critical states covered**:
  1. `default` (realistic uneven data, not empty shells)
  2. `hover` & `focus-visible` (clear keyboard outline; never rely on hover alone for critical actions)
  3. `active` / `selected` (unmistakable indicator, ideally continuous/spatial)
  4. `disabled` (visually distinct, non-interactive)
  5. `loading` / pending (prevent double-submit, keep layout stable)
  6. `empty` / zero-filter-match (state *why* it is empty + one-click recovery like "Clear filters")
  7. `error` (inline next to the offending field, stating *what is wrong and how to fix it*, never generic "Invalid input")
  8. `success` (confirm the concrete outcome — e.g. "Dispatched route #CC-04" or "Saved tax ID", not bare "Success")
- **Forms**: visible labels above fields (never placeholder-only), appropriate `type` / `inputmode`, inline validation on submit/blur without wiping valid input, mobile inputs ≥ 16px to prevent iOS auto-zoom.
- **Dialogs, drawers & popovers**:
  - Record trigger element before opening (`lastTrigger`), lock background scroll on modal open, support `Escape` + backdrop click to close, and **restore focus to `lastTrigger`** on close.
  - Keep primary submit/confirm action reachable inside narrow mobile viewports without clipping.
- **Touch & keyboard parity**: hover-only row actions must also reveal on `:focus-within` and stay directly accessible on `@media (hover: none)`.

---

## 3. Settings, preferences & control copy (Label-is-the-description)

Apply these rules strictly on settings pages, preference panes, inspector panels, and dense tool controls (IDE / OS settings utility):

1. **Label is the description**: keep one short, exact label per setting (`2–6` CJK characters or `1–4` English words). Do **not** add explanatory text, subtitles, helper text, or descriptions below, beside, or inside the control.
2. **Express semantics through control form**:
   - On / off → **Toggle**; multi-select → **Checkbox**; mutually exclusive modes → **Segmented control / Radio**;
   - Numeric value → **Slider / Stepper / Input (with unit)**; finite option set → **Select dropdown**.
3. **Zero description by default — 3 exceptions only**: attach copy *only* when:
   - (a) the setting has destructive or irreversible consequences;
   - (b) there is a dependency or constraint the user cannot infer from the label (e.g., "Requires restart" / "需要重启");
   - (c) live validation fails (inline error state).
   For (a) and (b), write at most one sentence (`≤ 15` CJK characters / terse phrase) inside a `tooltip` or `ⓘ` trigger rather than persistent body copy; only (c) validation errors render inline beside the field.
4. **Banned copy patterns**: sentences that restate the label ("Enabling this turns on X" / "开启后将启用 X"), feature marketing copy, usage tutorials, keyboard-shortcut lectures, and "Recommended" / "Suggested" ("推荐" / "建议") hints.
5. **No space-filling decoration**: never add prose, icons, or ornaments to fill empty space — maintain high information density, fast visual scanning, and restrained utility.
6. **Pre-delivery deletion self-test**: check every remaining line of text one by one; if removing it still leaves the setting understandable, delete it.

---

## 4. Existing-codebase (Brownfield) renovation

Before editing an existing app, inspect its current tokens, stylesheets, shared components, icon library, and DOM/JS hooks.

### Choose one explicit track (do not mix silently)
1. **Tidy noise** — strip nested card borders, heavy shadows, badge/pill spam, placeholder copy, and redundant wrappers while keeping layout structure and logic intact.
2. **Upgrade layout** — fix hierarchy, alignment axes, above-the-fold priority, and responsive reflow using the project's existing tokens.
3. **Rework flow** — reduce clicks, add missing empty/error/recovery states, and fix modal/drawer usability without breaking backend contracts.

### Non-negotiable brownfield invariants
- **Preserve brand identity**: keep existing brand colors, CSS custom properties (e.g. `--brand-*`), fonts, corner-radius grammar, and logo unless the user explicitly asked for a rebrand.
- **Zero library duplication**: use the repo's existing CSS approach, component primitives, and icon library/stroke weight — **never** inject external starter tokens, a second CSS framework, or mismatched icons.
- **Preserve behavior & contracts**: never rename form `name`/`id` attributes, `data-test` hooks, routes, or break existing JS event handlers and state transitions.
- **Fix at the source**: update shared tokens/components rather than stacking `!important` overrides.

### `DESIGN.md` & conflicting rules governance
When a repository contains multiple design docs, agent instruction files, or docs that contradict live code:
- Inventory the files and list exact conflicts for the user before rewriting or merging them.
- Never silently delete or overwrite an existing `DESIGN.md` without user sign-off.
