# Workspaces, Admin Consoles & Data-Heavy Dashboards

Object-led tools (SaaS workspaces, issue trackers, CRMs, admin consoles, observability dashboards, financial ledgers) are daily instruments, not brochures. Users open them to find an object, judge its state, and act on it in seconds. Every decorative pixel steals vertical viewport real estate from live work.

---

## 1. The First-Screen Rule

**Open directly on live objects, queues, or canvas—never on a marketing intro.**

- **Mandatory Above-the-Fold Anatomy:**
  1. **1-Line Utility Header (`48px–56px` height):** Page/object title on the left, live count or scope switcher adjacent, search/filter trigger + **one** primary action button (`New Invoice`, `Create Rule`) on the right.
  2. **Immediate Work Surface:** The primary table, board, queue, or canvas starts within the top `80px–112px` of the desktop viewport.
- **Explicit First-Screen Bans:**
  - **Zero marketing hero banners** inside logged-in workspace routes.
  - **Zero multi-line explainer paragraphs** telling returning users what the page is ("Welcome to your Orders Dashboard! Here you can manage, track, and optimize..."). Put onboarding cues only in a dismissible first-run empty state when record count is `0`.
  - **Zero decorative KPI stat walls** (4–6 bloated gradient cards repeating counts that belong in a compact inline summary strip or filter tabs).

---

## 2. Consistent Spatial Grammar Across Views

Pick **one** primary shell architecture for the application and keep navigation landmarks anchored identically across every route so user muscle memory holds.

| Spatial Archetype | Best Fit | Region Proportions (`1440px`) | Mobile (`390px`) Adaptation |
| :--- | :--- | :--- | :--- |
| **Navigation Rail + Object List** | Issue trackers, billing ledgers, user directories, asset managers | Left rail `220px–240px` (collapsible to `56px` icons) + fluid main work canvas (`min-w-0`) | Top compact bar + slide-over navigation drawer; list rows collapse to scannable stacked cards |
| **Master-Detail Split** | Email/inbox triage, support queues, log streams, review queues | Left nav `56px–200px` + Middle object list `340px–420px` (independently scrollable) + Right detail pane (`1fr`) | Two-step stack: List view -> tap pushes Detail view with sticky Back header |
| **List + Slide-Over Split Inspector** | Tables where users edit properties without losing table scroll position | Full-width table + contextual right inspector drawer (`400px–520px`, resizable or toggle-docked) | Full-viewport bottom/side sheet (`100dvh`) preserving list scroll position on dismiss |
| **Canvas + Floating Command Bar / Tool Rail** | Node editors, design tools, SQL/query workbenches, maps | Minimal top bar (`44px`), slim left/right collapsible inspectors (`260px`), `Cmd+K` command bar overlay | Focused read/preview canvas + bottom action sheet for tools |

### Structural Guardrails
- **Independent Scroll Discipline:** Avoid nested scroll traps inside the middle of a page. Either scroll the main viewport cleanly or lock the app shell (`100dvh`) with at most two clearly bounded scroll panes separated by crisp `1px` hairlines.
- **Persistent Landmarks:** Primary navigation, workspace switcher, global search (`Cmd+K`), and user account control stay in the exact same coordinates across every view.
- **Single Visual Anchor per Screen:** Only one zone owns visual emphasis (usually the primary list/canvas). Sidebars, filter rails, and chrome recede to canvas ground (`--bg-canvas`) or subtle hairlines (`--border-subtle`).

---

## 3. Density Tiers (Concrete Token Budgets)

Select a density tier matched to user expertise and task frequency. Never mix arbitrary row heights and padding across sibling tables in the same app.

| Token / Property | Compact (Power Tools, Trading, Logs, Dev Consoles) | Comfortable (Default SaaS, CRM, Admin Consoles) | Spacious (Executive Summaries, Lightweight Catalogs) |
| :--- | :--- | :--- | :--- |
| **Table Row Height** | `32px–36px` | `44px–48px` | `56px–64px` |
| **Table Cell Padding** | `6px 10px` | `10px 14px` | `14px 18px` |
| **Panel / Card Padding** | `12px` | `16px–20px` | `24px` |
| **Section Gap** | `12px–16px` | `20px–24px` | `32px` |
| **Control Height (Desktop)** | `28px–32px` | `36px` | `40px` |
| **Control Height (Mobile)** | `40px–44px` (enforce touch floor!) | `44px` | `44px–48px` |
| **Primary Data Font Size** | `12.5px–13px / 1.35` | `13.5px–14px / 1.45` | `14px–15px / 1.5` |
| **Table Header Size** | `11.5px–12px` (`500`, muted) | `12px` (`500`, muted) | `12px–13px` (`500`, muted) |

> **Mobile Density Rule:** Even in `Compact` desktop workspaces, mobile touch targets (`390px`) must never drop below the `40px` floor (`44px` preferred) from [usability-depth.md](usability-depth.md).

---

## 4. Data Tables, Filters, Bulk Actions & Charts

### Data Tables
- **Alignment Discipline:**
  - Text, identifiers, names, and statuses -> **Left-aligned**.
  - Numbers, currencies, percentages, counts, and durations -> **Right-aligned** with `font-variant-numeric: tabular-nums` so decimal points and digits lock into vertical columns.
  - Column headers must match their cell alignment verbatim.
- **Sticky Headers & Column Stability:** Keep `<thead>` sticky (`z-10`) inside scrollable table regions with an opaque surface background and a bottom `1px` hairline. Lock fixed widths on checkbox, status, date, and action columns; let the primary title/description column absorb flex width with `min-w-0` + clean truncation + full-value reveal on inspect/tooltip.
- **Row Anatomy & Anti-Clutter:**
  - Limit visible columns to what supports the triage decision (typically 5–7 columns); move secondary metadata into the row inspector drawer.
  - Max **one** semantic status indicator per row (prefer a subtle dot + text over loud pill spam).
  - Row actions appear cleanly in the rightmost column (visible `•••` button on touch; concise icon actions on hover/focus-within on desktop—never shifting row height or layout on hover).
- **Explicit States:** Provide geometry-matched skeleton rows during load, a real empty/zero-filter state inside the table body, and deterministic sort indicators (`aria-sort`) on sortable columns.

### Filters, Search & Bulk Actions
- **Inline Filter Bar:** Place search + key facet dropdowns in a single compact toolbar directly above the table (`36px–44px` tall). Avoid 3-row filter forms that consume half the viewport.
- **Active Filter Chips + One-Click Reset:** Whenever 1+ filters are active, display removable filter chips (`Status: Failed ×`) plus a single `Reset all` button and live filtered count (`Showing 18 of 412`). Synchronize active filters into URL query parameters so refresh and link-sharing preserve the exact view.
- **Contextual Bulk Action Bar:** When checkboxes select `>= 1` row, reveal a crisp contextual action bar (replacing the toolbar or floating cleanly at the bottom edge with `z-30`, never covering pagination) showing: `12 selected` + `Select all 412 matching` option + primary batch actions + `Clear selection` (`Escape`).

### Charts & Metrics (Signal Over Decoration)
- **Kill Decorative KPI Card Walls:** Only surface top-level metrics that directly drive an action on that screen. If 3–4 summary figures are genuinely useful, render them as a **compact inline metric strip** separated by subtle vertical hairlines (`height: 64px–80px`)—no colored circular icon badges, no gratuitous drop shadows, no fake trend percentages.
- **Meaningful Visual Encoding:**
  - Time series -> crisp line or step chart with direct hover readout and clear time-range selector.
  - Ranked category comparisons -> horizontal bar chart (labels stay readable left-aligned without tilted text!).
  - Budget/capacity/progress -> thin single-axis bullet or segmented bar (`4px–6px` height) with exact numeric ratio (`84 / 100 GB`).
  - Avoid 3D charts, multi-slice rainbow pie charts (`> 4` slices), and dual-axis charts that mislead scale.
- **Direct Labeling & Tabular Tooltips:** Label key series or latest values directly where space permits; format tooltips with `tabular-nums`, explicit units, and exact timestamps. Never rely solely on hue to distinguish series (pair color with line style, marker shape, or direct text labels for color-blind accessibility).
