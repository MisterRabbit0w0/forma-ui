# Workspaces, Admin Consoles and Dashboards

Tools (issue trackers, CRMs, admin consoles, observability dashboards, ledgers) are used every day. People open them to find an object, judge its state and act on it. Decoration takes vertical space away from the work.

---

## 1. The first screen

Open on the live objects, queue or canvas — never on an intro.

- **Header:** one line, about 48–56px tall. Title and live count or scope switcher on the left; search/filter and **one** primary action (`New invoice`, `Create rule`) on the right.
- **Work surface:** the main table, board, queue or canvas starts within roughly the top 80–112px on desktop.
- **Leave out:**
  - Hero banners inside logged-in routes.
  - Explainer paragraphs for returning users ("Welcome to your Orders Dashboard! Here you can…"). Put onboarding in a dismissible first-run empty state, shown only when there are no records.
  - Walls of 4–6 KPI cards repeating counts that belong in a compact summary strip or the filter tabs.

---

## 2. One layout grammar across views

Choose one shell for the app and keep navigation landmarks in the same place on every route, so muscle memory holds.

| Layout | Fits | Desktop (1440px) | Mobile (390px) |
| :--- | :--- | :--- | :--- |
| **Nav rail + object list** | Issue trackers, billing, directories, asset managers | Left rail 220–240px (collapses to 56px icons) + fluid main area (`min-w-0`) | Compact top bar + slide-over nav; rows become stacked cards |
| **Master–detail** | Inbox triage, support queues, logs, review queues | Nav 56–200px + list 340–420px (scrolls on its own) + detail `1fr` | List, then tap pushes detail with a sticky Back header |
| **List + inspector drawer** | Tables where people edit properties without losing scroll position | Full-width table + right drawer 400–520px | Full-height sheet (`100dvh`) that restores list scroll on close |
| **Canvas + command bar** | Node editors, design tools, query workbenches, maps | Slim top bar (~44px), collapsible inspectors (~260px), `Cmd+K` overlay | Read/preview canvas + bottom action sheet |

**Guardrails**
- **Scroll:** avoid scroll areas nested in the middle of the page. Either scroll the whole viewport, or lock the shell to `100dvh` with at most two clearly bounded scroll panes separated by a 1px rule.
- **Fixed landmarks:** primary nav, workspace switcher, global search and account menu stay in the same position on every view.
- **One emphasis per screen:** usually the main list or canvas. Sidebars, filter rails and chrome recede to the canvas background or a subtle border.

---

## 3. Density tiers

Pick a tier based on how expert and how frequent the users are, then use it everywhere. Sibling tables should not have different row heights.

| Property | Compact (trading, logs, dev consoles) | Comfortable (default SaaS, CRM, admin) | Spacious (summaries, light catalogs) |
| :--- | :--- | :--- | :--- |
| Row height | 32–36px | 44–48px | 56–64px |
| Cell padding | 6px 10px | 10px 14px | 14px 18px |
| Panel padding | 12px | 16–20px | 24px |
| Section gap | 12–16px | 20–24px | 32px |
| Control height, desktop | 28–32px | 36px | 40px |
| Control height, mobile | 40–44px | 44px | 44–48px |
| Body data text | 12.5–13px / 1.35 | 13.5–14px / 1.45 | 14–15px / 1.5 |
| Table header | 11.5–12px, 500, muted | 12px, 500, muted | 12–13px, 500, muted |

Even a compact desktop tool keeps mobile touch targets at 44px (40px absolute floor) — see [usability-depth.md](usability-depth.md).

---

## 4. Tables, filters, bulk actions, charts

### Tables
- **Alignment:** text, IDs, names and statuses left-aligned. Numbers, money, percentages, counts and durations right-aligned with `font-variant-numeric: tabular-nums`. Headers align with their cells.
- **Sticky header and stable columns:** sticky `<thead>` with an opaque background and a 1px bottom border. Fix the widths of checkbox, status, date and action columns; let the title column take the remaining width with `min-w-0`, truncation, and the full value on hover or in the inspector.
- **Columns:** show what the triage decision needs (usually 5–7). Move the rest into the row inspector.
- **Status:** one status indicator per row; a small dot plus text usually beats a coloured pill.
- **Row actions:** rightmost column. A visible `•••` button on touch; icon actions on hover/focus-within on desktop. Hover must never change row height or layout.
- **States:** skeleton rows with the same geometry as real rows, a real empty / no-results state inside the table body, and `aria-sort` on sortable columns.

### Filters, search, bulk actions
- **One filter bar** (36–44px tall) directly above the table with search and the key facets. Avoid multi-row filter forms that eat half the viewport.
- **Active filters:** show removable chips (`Status: Failed ×`), a single `Reset all`, and the filtered count (`Showing 18 of 412`). Mirror filters into the URL so refresh and shared links keep the view.
- **Bulk bar:** when one or more rows are selected, show a contextual bar (replacing the toolbar, or docked to the bottom without covering pagination) with `12 selected`, `Select all 412 matching`, the batch actions, and `Clear selection` (also on `Escape`).

### Charts and metrics
- Show only metrics that drive an action on this screen. If 3–4 summary numbers are genuinely useful, put them in one compact strip divided by thin rules — no icon badges, heavy shadows or invented trend percentages.
- **Pick the encoding from the question:**
  - Change over time → line or step chart, hover readout, clear time-range control.
  - Ranked categories → horizontal bars, so labels stay readable without tilting.
  - Capacity or progress → a thin bar with the exact ratio (`84 / 100 GB`).
  - Avoid 3D charts, pie charts with more than 4 slices, and dual-axis charts that distort scale.
- **Labels and tooltips:** label key series or latest values directly when there is room. Tooltips use tabular numbers, units and exact timestamps. Never use hue alone to separate series; add line style, marker shape or a direct label.
