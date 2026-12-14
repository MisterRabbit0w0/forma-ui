# Surfaces, Workspaces, Usability & Brownfield Renovation

Open this file for tools/dashboards/tables, complex forms/dialogs/states, existing-codebase renovations, or `DESIGN.md` governance. Examples use web terms (CSS, DOM, Chrome); on other platforms apply the same judgment through the platform's equivalents (see SKILL.md §0).

---

## 1. Object-led tools, dashboards & workspaces

Do not dress operational software in landing-page clothes or generic "4 equal KPI cards + 3 charts" templates:

- **Open on the work itself**: compress page title, scope, active filters, and primary action into one compact header bar. The first rows of the primary table, queue, or canvas must appear fully above the fold in the primary target viewport — **zero** marketing hero banners, eyebrow tags, or prose paragraphs explaining what the page does.
- **Object-first hierarchy, macro overview graphic & zero decorative patches**: lead with the operational entity the user acts on (machine, shipment, node, ticket), sort pinned anomalies by severity/deviation magnitude, and render status with borderless glyph + semantic text (`▲`, `⊗`, quiet dot) rather than bordered pills on every row. When monitoring a fleet/network of multiple nodes or machines, pair the compact 1-line header + KPI summary band with **one genuine scannable macro overview graphic** (e.g., an all-node capacity/deviation bar strip or distribution chart where clicking a bar inspects that entity) above the queue so system-wide balance reads in 1 second. Make whole table/list rows clickable to open the item's detail drawer (using `stopPropagation()` on nested controls), and clicking any named anomaly chip must open/focus that entity's drawer directly. **Never** decorate summary tiles or rows with meaningless `border-left` colored callout strips (`border-l-4`) or one-hue tinted status boxes, and **omit `<footer>` completely** on operational workspaces/consoles (place compact chart legends inline beside the chart header if needed, never in a bottom page footer). Show each metric once; summary numbers must match the rows below.
- **Visual encoding over prose (Don't make me read)**: turn quantities, thresholds, quotas, and signed deviations into scannable visual signals (zero-centered bidirectional deviation bars with negative left in cool tone and positive right in warm/alert tone, inline progress gauges, aligned tabular columns, spatial grouping) rather than spelling them out in sentences. Front-load action and status keywords ("Export CSV", "Requires restart") and drop polite filler preambles ("Click here to...").
- **Detail drawers explain cause & trajectory (never just echo table cells)**: keep rows scannable (tabular numbers, clear sort/filter controls, concise single-line cells); when selecting an object opens a detail/action drawer, do **not** merely repeat the row's 3–4 summary numbers. Synthesize operational cause-and-effect diagnosis, threshold margin or time-to-limit estimates, and a compact inline SVG sparkline or recent trend timeline above the action form.
- **Zero clipped columns or controls**: at the primary viewport, every column header, cell value operators must read, and row action (Acknowledge, Open, Edit) is fully visible — no ellipsized buttons, no action column cut off by a side panel. Budget widths before styling: sum the columns, and if they exceed the table area, drop or merge secondary columns (e.g. fold "last door" into the status cell), shorten labels to verbs, or move row actions into the detail pane.
- **Density matches frequency & narrow-screen parity**: daily operator consoles use tighter spacing (`8–12px` cell padding, `13–14px` UI copy, crisp `0–6px` structural radii or clean hairlines) rather than bloated 1.5× marketing whitespace and oversized 32px cards. On mobile (`390×844`) inspection views, compress header + filter tabs + scope/search into `≤ 3` compact rows (`≤ 170px` total height) and render compact hairline rows so `3–4+` actionable records fit above the fold while scrolling naturally — keep comfortable `≥ 36–40px` touch target heights and retain compact inline visual bars/gauges (never strip mobile visual bars or crush `8+` rows into an `844px` single screen with `< 32px` buttons).
- **Dual-view collection discipline (Visual Grid vs. Comparative Text List)**: when an index offers both a visual grid and a text list over the same collection, label the switcher with unmistakable standard nouns (`网格 / 列表` or `Grid / List`), avoid repeating category filter keywords inside above-the-fold editorial CTA button labels, and give each mode a genuinely distinct job rather than stretching fat image cards to `1fr`:
  - *Visual Grid*: photography leads (preserving intrinsic portrait/landscape framing or calibrated ratios) with restrained metadata below for visual discovery.
  - *Text List / Comparative Index*: strip thumbnails (or keep rows ultra-compact at `36–48px` height / `8–12px` vertical padding so `10–15+` items fit on one screen), and align structured attributes into strict fixed/grid columns (`CSS Grid` or `<table>` with `tabular-nums` on indices, years, dimensions, or counts, plus column headers and optional sorting) so readers scan and compare entries vertically in one glance.
  - *Shared filter state*: switching `Grid ↔ List` MUST preserve the active category/search filter and sort order, update visible match counts live, and offer a one-click reset when zero items match.

---

## 2. Usability depth: forms, states & overlays

Build real working states, not just the happy path:

- **All critical states covered**:
  1. `default` (realistic uneven data, not empty shells)
  2. `hover` & `focus-visible` (clear keyboard outline; never rely on hover alone for critical actions)
  3. `active` / `selected` (unmistakable indicator, ideally continuous/spatial)
  4. `disabled` (visually distinct, non-interactive — reserve strictly for active pending submission or actions unavailable by permission/stock; **never** pre-disable a form's Submit button because inputs or sliders are empty, malformed, or out-of-range)
  5. `loading` / pending (prevent double-submit, keep layout stable)
  6. `empty` / zero-filter-match (state *why* it is empty + one-click recovery like "Clear filters")
  7. `error` (inline next to the offending field, stating *what is wrong and how to fix it*, never generic "Invalid input")
  8. `success` (confirm the concrete outcome — e.g. "Dispatched route #CC-04" or "Saved tax ID", not bare "Success")
- **Forms**:
  - Visible `<label>` above every field (never placeholder-only), appropriate `type` / `inputmode`, mobile inputs `≥ 16px` to prevent iOS auto-zoom, and `scroll-margin-top` clearing any sticky header when focusing invalid fields.
  - **Persistent format/range micro-cues & contextual option hints**: when a field requires specific syntax or numeric bounds (e.g., ID prefix pattern or min–max range), place a terse format/range token right-aligned on the `<label>` line so it stays visible while typing (never hide required syntax solely inside a vanishing `placeholder`). When an action selector depends on the selected item's availability or valid locations, display a concise contextual availability cue directly beneath that selector.
  - **Single-source inline validation (never pre-disable Submit; no duplicate error banners)**: keep the primary Submit button clickable whenever the form is editable; validate on `blur` AND on `submit` without wiping valid input so clicking Submit always evaluates **all** fields simultaneously (even while an out-of-range slider or numeric warning is active), focuses the first invalid field, and renders **one** concrete recovery error inline beside each invalid input — never stack a redundant or contradictory form-level error summary box underneath inline field errors. Set `scroll-margin-top` on inputs/anchors so sticky headers never clip focused fields.
- **Dialogs, drawers, lightboxes & overlays**:
  - **Resilient `Escape` focus restoration & zero-shift drawer focus**: always set `overflow-x: clip` on `html, body` and pass `{ preventScroll: true }` when focusing an element inside an entering slide-over drawer (`el.focus({ preventScroll: true })`) so focusing an off-canvas `translateX(100%)` panel mid-transition never shifts `window.scrollX` or clips the drawer off the viewport edge. Store `{ triggerEl, triggerSelector }` before opening any drawer, modal, or settings panel, lock background scroll, support `Escape` + backdrop click to close, and on close run `if (triggerEl?.isConnected && triggerEl.offsetParent !== null) triggerEl.focus(); else (document.querySelector(triggerSelector) || fallbackToolbarButton)?.focus();` so focus **never** drops to `document.body` even when filtering or form submission re-renders/unmounts the original row.
  - **Layered `Escape` discipline**: when a lightbox or popover opens above a detail view or drawer, `Escape` must dismiss **only the topmost layer** (`stopPropagation()` / active-layer stack) so closing a photo zoom never collapses the underlying detail page.
  - **Gallery & lightbox viewers**: pair every gallery plate with a visible `<figcaption>` and index (`02 / 05`). Inside the zoomed lightbox stage, render full-frame uncropped media (`object-fit: contain` within viewport `max-width`/`max-height` bounds so wide landscapes and tall portraits display completely), synchronize image + caption + counter across Prev/Next buttons and `ArrowLeft` / `ArrowRight` keys, and keep controls reachable on mobile without clipping.
  - Keep primary submit/confirm action reachable inside narrow mobile viewports without clipping.
- **Collection ↔ Detail navigation & state/scroll restoration**:
  - Before navigating from an index/collection into a detail view, snapshot `{ viewMode, activeFilter, sort, scrollY, itemId }` (persisted in app state + URL hash/query + `sessionStorage`; on static builds without rewrite rules, use `#/...` or `?view=...` instead of bare `pushState('/subpath')` paths that 404 on refresh), then reset the detail viewport to the top (`scrollTo(0, 0)`).
  - Returning to the index — via both in-app "Back to Index" buttons and browser Back (`hashchange`/`popstate`) — must render the saved `viewMode` and `activeFilter` **first**, then restore exact `window.scrollTo({ top: savedScrollY, behavior: 'instant' })` inside `requestAnimationFrame` after layout settles (never resetting view mode, clearing filters, or snapping back to `0`).
- **Touch & keyboard parity**: hover-only row actions must also reveal on `:focus-within` and stay directly accessible on `@media (hover: none)`.

---

## 3. Settings, preferences & control copy (Label-is-the-description)

Apply these rules strictly on settings pages, preference panes, inspector panels, and dense tool controls (IDE / OS settings utility):

1. **Label is the description**: one exact label per setting (`2–6` CJK characters or `1–4` English words) and **no** explanatory text, subtitles, helper text, or descriptions below, beside, or inside the control. **Precise labels instead of helper lines**: when a bare noun would leave users guessing what a row covers (notification events, privacy scopes, sharing audiences, sync targets), sharpen the label itself to name the boundary — up to `10` CJK characters / `6` English words ("Replies in threads you follow", "All messages in joined channels", "被 @ 或私信我的消息") — rather than keeping a vague label and adding a line underneath. If the label still cannot carry it, use exception (b) below.
2. **Express semantics through control form**:
   - On / off → **Toggle**; multi-select → **Checkbox**; mutually exclusive modes → **Segmented control / Radio**;
   - Numeric value → **Slider / Stepper / Input (with unit)**; finite option set → **Select dropdown**.
3. **Zero description by default — 3 exceptions only**: attach copy *only* when:
   - (a) the setting has destructive or irreversible consequences;
   - (b) there is a dependency or constraint the user cannot infer from the label (e.g., "Requires restart" / "需要重启");
   - (c) live validation fails (inline error state).
   For (a) and (b), write at most one sentence (`≤ 15` CJK characters / terse phrase) inside a `tooltip` or `ⓘ` trigger rather than persistent body copy; only (c) validation errors render inline beside the field.
4. **Banned copy patterns vs. functional micro-affordances**: ban sentences that restate the label ("Enabling this turns on X" / "开启后将启用 X"), feature marketing copy, usage tutorials, keyboard-shortcut lectures, and "Recommended" / "Suggested" ("推荐" / "建议") hints. Keep terse numeric range bounds (`75%–100%`) on steppers and functional micro-actions (such as a compact `[试听]` / `[Test]` trigger beside an alert toggle) when operationally useful.
5. **No space-filling decoration**: never add prose, icons, or ornaments to fill empty space — maintain high information density, fast visual scanning, and restrained utility.
6. **Settings shell, not a floating card**: on desktop a settings page sits in the shell users expect — page title, a section nav (Profile / Notifications / Privacy …) as a left rail, the content column (~640–800px) beside it, and, when edits are staged, a sticky save bar or right rail showing the unsaved-change count with Discard / Review. Never park one narrow card in the middle of an empty 1440px canvas. Group settings under section headings, use a matrix (rows = events, columns = channels) for many-to-many choices, and give schedule settings their full grammar (start, end, time zone, days, exceptions). Staged changes get a review step listing each change as before → after. At the narrowest supported size (web: 390px) the matrix keeps its columns if they fit with full labels, otherwise it becomes one block per row with labelled toggles; the save bar reserves its height.
7. **Pre-delivery deletion self-test**: check every remaining line of text one by one; if removing it still leaves the setting understandable, delete it.

---

## 4. Existing-codebase (Brownfield) renovation

Before editing an existing app, inspect its current tokens, stylesheets, shared components, icon library, and DOM/JS hooks.

### Choose one explicit track (do not mix silently)
1. **Tidy noise (open 2-column hairlines, never 4-sided card boxes or bleached chrome)** — exit criteria: **zero** boxed blocks inside boxed blocks (flatten inner "details" boxes and info callouts into a label/value list split by one divider), the decision fact of each block promoted to its headline (a current-plan block opens with "$49 / month" in large type, not a table row), the current/selected option emphasized with brand fill or border plus a plain label, one primary action per block, and every table readable at the narrowest supported size (web: 390px) as stacked rows. Then strip nested card borders, heavy drop shadows, badge/pill spam, pasted promotional banners, placeholder copy, and redundant wrappers; unify scattered bordered filter buttons into one cohesive segmented control; render normal item status as plain quiet text and reserve a minimal dot + accent text strictly for rare/scarce exceptions. Distinguish dense operational queues (`10+` metric rows → single-row table) from **curated text-led browse catalogs (`4–12` items such as books, gear, products)**: keep a clear page masthead and lay out items in an **open, borderless 2-column editorial grid** separated by top/bottom horizontal hairlines and generous column gutters directly on the canvas (zero 4-sided bordered white card boxes and no cramped 3-column wraps on 18–28 char CJK titles).
2. **Preserve tonal contrast, full brand palette & interactive utility facts (no filler footer)** — fix hierarchy, alignment axes, above-the-fold priority across `1440×900`, `1280×720`, and `390×844` (zero `10–80px` accidental vertical spill and zero fold-sliced headings/CTAs), and responsive reflow using the project's existing tokens. **De-noising must never bleach the brand into white-on-white monotony**: give `--brand-primary` unmistakable structural contrast (such as a solid dark/brand top header band, crisp active filter fill, and clear item actions) against a light canvas, and preserve `--brand-accent` on focal conversion CTAs (e.g., booking/checkout submit) and genuine scarcity indicators so the brand's chromatic contrast feels alive. When deleted promo banners carry structured location/warehouse/availability facts matching item records, turn them into a compact interactive location/scope filter bar (or crisp masthead + contextual drawer hint) rather than dead text or a bottom `<footer>`.
3. **Rework flow** — reduce clicks, add missing empty/error/recovery states and contextual selector cues, and fix modal/drawer usability without breaking backend contracts.

### Non-negotiable brownfield invariants
- **Preserve brand identity**: keep existing brand colors, CSS custom properties (e.g. `--brand-*`), fonts, corner-radius grammar, and logo unless the user explicitly asked for a rebrand.
- **Zero library duplication**: use the repo's existing CSS approach, component primitives, and icon library/stroke weight — **never** inject external starter tokens, a second CSS framework, or mismatched icons.
- **Preserve behavior & contracts**: never rename form `name`/`id` attributes, `data-test` hooks, routes, or break existing JS event handlers and state transitions.
- **Fix at the source**: update shared tokens/components rather than stacking `!important` overrides.

### `DESIGN.md` & conflicting rules governance
When a repository contains multiple design docs, agent instruction files, or docs that contradict live code:
- Inventory the files and list exact conflicts for the user before rewriting or merging them.
- Never silently delete or overwrite an existing `DESIGN.md` without user sign-off.
