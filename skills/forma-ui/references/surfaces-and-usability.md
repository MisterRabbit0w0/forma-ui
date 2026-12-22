# Workspaces, usability, and existing codebases

Open this file for tools, dashboards, tables, forms, dialogs, UI states, settings, existing-codebase work, or `DESIGN.md` conflicts. Examples use web terms. On other platforms, use the equivalents in SKILL.md §0.

---

## 1. Tools, dashboards, and workspaces

- **Open on the work.** Put page title, scope, active filters, and primary action in one compact header bar. The first rows of the main table, queue, or canvas are fully above the fold in the primary viewport. No marketing hero, eyebrows, or prose about what the page does.
- **Lead with the object.** Lead with what the user acts on (machine, shipment, node, ticket). Sort anomalies by severity or deviation. Show status with a borderless glyph and text (`▲`, `⊗`, quiet dot), not a pill on every row. Show each metric once, and make summary numbers match the rows below.
- **Fleet overview.** When monitoring many nodes or machines, put **one overview chart** above the queue next to the 1-line header and KPI band, such as a capacity or deviation bar per node. Clicking a bar opens that node.
- **Rows open details.** The whole row is clickable, with `stopPropagation()` on nested controls. Clicking a named anomaly opens that item's drawer.
- **No decoration.** No `border-left` strips (`border-l-4`) or tinted status boxes. **Omit `<footer>`** and put chart legends beside the chart header.
- **Encode values visually.** Turn quantities, thresholds, quotas, and deviations into zero-centered bars (negative left in a cool tone, positive right in a warm tone), inline gauges, or aligned tabular columns. Put action and status keywords first ("Export CSV", "Requires restart").
- **Drawers add information.** A detail drawer shows the diagnosed cause, the margin or time to the limit, and an inline SVG sparkline or recent timeline above the action form. It does more than repeat the row's numbers.
- **Nothing clipped.** At the primary viewport, every column header, value, and row action is fully visible. Add up column widths before styling. If they exceed the table, drop or merge secondary columns (e.g. fold "last updated" into the status cell), shorten labels to verbs, or move row actions into the detail pane.
- **Density.** Daily operator consoles use `8–12px` cell padding, `13–14px` UI text, and `0–6px` radii or hairlines. At `390×844`, header, filter tabs, and search take `≤ 3` rows (`≤ 170px`), and `3–4+` hairline rows fit above the fold. Keep `≥ 36–40px` touch targets and the inline bars.
- **Grid and list views.** Label the switch `网格 / 列表` or `Grid / List`, and do not repeat filter keywords in editorial button labels above the fold. Give each view its own job:
  - *Grid*: images lead in their own aspect ratios, with brief metadata below.
  - *List*: no thumbnails, or rows of `36–48px` with `8–12px` padding, so `10–15+` items fit on one screen. Align attributes in fixed columns (CSS Grid or `<table>`, `tabular-nums`) with headers and optional sorting.
  - *Shared state*: switching views keeps the filter, search, and sort order, updates match counts, and offers a one-click reset when nothing matches.

---

## 2. Forms, states, and overlays

**States**:
1. `default`: realistic, uneven data
2. `hover` and `focus-visible`: a clear keyboard outline, and no critical action that depends on hover
3. `active` / `selected`: an unmistakable indicator
4. `disabled`: visually distinct. Use it only during submission or when permission or stock rules the action out
5. `loading`: prevent double submit, keep the layout stable
6. `empty` or no matches: say why, and offer one-click recovery ("Clear filters")
7. `error`: inline beside the field, saying what is wrong and how to fix it
8. `success`: name the outcome ("Dispatched route #CC-04", "Saved tax ID")

**Forms**:
- Put a visible `<label>` above every field. Set `type` and `inputmode`. Mobile inputs use `≥ 16px` type. Set `scroll-margin-top` so sticky headers never cover a focused field.
- **Format cues.** When a field needs a syntax or range, put a short cue at the right of the `<label>` line, not only in the `placeholder`. When a selector depends on an item's availability or location, show that availability beneath it.
- **Validation.** Keep Submit clickable while the form is editable. Validate on `blur` and on `submit` without clearing valid input. Submit checks **all** fields, focuses the first invalid one, and shows one error beside each. Do not add a form-level error summary.

**Dialogs, drawers, lightboxes**:
- **Focus.** Set `overflow-x: clip` on `html, body`, and call `el.focus({ preventScroll: true })` when focusing inside a drawer that is sliding in, so the page does not scroll sideways. Store `{ triggerEl, triggerSelector }` before opening, lock background scroll, and close on `Escape` and backdrop click. On close, run `if (triggerEl?.isConnected && triggerEl.offsetParent !== null) triggerEl.focus(); else (document.querySelector(triggerSelector) || fallbackToolbarButton)?.focus();` so focus never drops to `document.body` when the row was re-rendered.
- **Layers.** `Escape` closes **only the topmost layer** (`stopPropagation()` or an active-layer stack).
- **Galleries and lightboxes.** Give every gallery image a visible `<figcaption>` and index (`02 / 05`). In the lightbox, show the full image (`object-fit: contain`), keep image, caption, and counter in sync across Prev/Next and `ArrowLeft` / `ArrowRight`, and keep controls reachable on mobile.
- Keep the primary action visible and reachable in narrow mobile viewports.

**Collection and detail navigation**:
- Before opening a detail view, save `{ viewMode, activeFilter, sort, scrollY, itemId }` in app state, the URL hash or query, and `sessionStorage`. Static builds without rewrite rules use `#/...` or `?view=...`, because `pushState('/subpath')` returns 404 on refresh. Then scroll the detail view to the top.
- On return, through the in-app button or browser Back (`hashchange`/`popstate`), render the saved `viewMode` and `activeFilter` **first**. Then call `window.scrollTo({ top: savedScrollY, behavior: 'instant' })` inside `requestAnimationFrame`.

**Touch and keyboard.** Hover-only row actions also appear on `:focus-within` and stay visible on `@media (hover: none)`.

---

## 3. Settings and control copy

For settings pages, preference panes, inspector panels, and dense tool controls:

1. **The label is the description.** One exact label per setting (`2–6` CJK characters or `1–4` English words), with no subtitle or helper text. If a noun leaves users guessing what a row covers (notification events, privacy scopes, sharing audiences, sync targets), extend the label up to `10` CJK characters or `6` English words ("Replies in threads you follow", "被 @ 或私信我的消息").
2. **Pick the control that shows the meaning.**
   - On / off: **Toggle**. Multi-select: **Checkbox**. Exclusive modes: **Segmented control / Radio**.
   - Numeric value: **Slider / Stepper / Input with unit**. Finite options: **Select**.
3. **Three exceptions allow copy.**
   - (a) The setting is destructive or irreversible.
   - (b) It has a dependency or limit the label cannot show ("Requires restart" / "需要重启").
   - (c) Live validation fails.
   For (a) and (b), write at most one sentence (`≤ 15` CJK characters) in a `tooltip` or `ⓘ`. For (c), show the error inline.
4. **Banned copy.** Sentences that restate the label ("Enabling this turns on X" / "开启后将启用 X"), marketing, tutorials, shortcut lessons, and "Recommended" / "推荐" hints. Keep short range bounds (`75%–100%`) and small actions such as `[试听]` / `[Test]` beside an alert toggle.
5. **No filler.** Leave empty space empty.
6. **Settings layout.** On desktop, use a page title, a section nav as a left rail (Profile / Notifications / Privacy), and a ~640–800px content column. When edits are staged, add a sticky save bar or right rail with the unsaved count and Discard / Review. Group settings under section headings. Use a matrix (events as rows, channels as columns) for many-to-many choices. Schedule settings include start, end, time zone, days, and exceptions. Review lists each staged change as before and after. At the narrowest supported size (web: 390px), the matrix keeps its columns if they fit with full labels. Otherwise each row becomes a block of labelled toggles. The save bar reserves its height.
7. **Deletion test.** Check each remaining line. If the setting is clear without it, delete it.

---

## 4. Existing codebases

Before editing, inspect the app's tokens, stylesheets, shared components, icon library, and DOM/JS hooks.

### Choose one track
1. **Tidy noise.** Done when no box sits inside another box, each block's decision fact is its headline (a plan block opens with "$49 / month" in large type), the current option has a brand fill or border and a plain label, each block has one primary action, and every table reads as stacked rows at the narrowest supported size (web: 390px).
   - Flatten inner "details" boxes and callouts into a label/value list with one divider. Remove nested card borders, heavy shadows, badge and pill spam, pasted promo banners, placeholder copy, and redundant wrappers.
   - Merge scattered filter buttons into one segmented control. Show normal status as plain text, and use a dot with accent text only for scarce or exceptional items.
   - Queues of `10+` rows become a single-row table. **Text-led catalogs of `4–12` items** (books, gear, products) keep a page masthead and use an **open, borderless 2-column grid** with horizontal hairlines and wide gutters on the canvas.
2. **Upgrade layout.** Fix hierarchy, alignment, above-the-fold priority at `1440×900`, `1280×720`, and `390×844`, and responsive reflow, using the project's tokens. Remove `10–80px` vertical spills, and keep headings and primary actions whole at the fold.
   - Give `--brand-primary` a solid header band, filled active filters, and clear item actions on a light canvas. Keep `--brand-accent` on conversion actions (booking, checkout) and real scarcity.
   - If a deleted promo banner held location, warehouse, or availability facts that match item records, turn them into a compact filter bar, or a masthead with a hint in the drawer.
3. **Rework flow.** Reduce clicks, add missing empty, error, and recovery states and selector cues, and fix modal and drawer usability without breaking backend contracts.

### Keep
- **Brand.** Colors, CSS custom properties (e.g. `--brand-*`), fonts, corner radii, and logo, unless the user asked for a rebrand.
- **Libraries.** The repo's CSS approach, components, icon library, and stroke weight. Do not add a second CSS framework or outside tokens.
- **Contracts.** Form `name`/`id` attributes, `data-test` hooks, routes, JS event handlers, and state transitions.
- **Source of truth.** Change shared tokens and components instead of stacking `!important`.

### `DESIGN.md` and conflicting rules
When design docs or agent instruction files contradict each other or the code, list the exact conflicts for the user before rewriting or merging them. Get the user's approval before deleting or overwriting a `DESIGN.md`.
