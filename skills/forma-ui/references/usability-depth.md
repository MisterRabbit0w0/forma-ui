# Usability Rules for Desktop and Mobile

Polish stops mattering the moment someone fills in a form, hits a network error, tabs through with a keyboard, or opens a sheet on a 390px phone with the keyboard up. Every shipped screen should meet these rules for pointer, keyboard and touch.

---

## 1. Forms

| Rule | Do | Avoid |
| :--- | :--- | :--- |
| **Labels** | A persistent `<label for>` above the input, 6–8px gap. Placeholders are hints, not labels — they vanish on typing and usually fail contrast. | Placeholder-only fields; left-aligned labels that break on mobile. |
| **Grouping** | Groups of 2–5 related fields; `<fieldset>` + `<legend>` for radio and checkbox sets. Single column by default; side by side only for tight pairs (city + postcode, first + last name, start + end date). | Three-column walls of unrelated fields. |
| **Validation timing** | Validate on blur (once touched) and on submit. Once a field shows an error, validate it live so the error clears as soon as it's fixed. | "Invalid email" after the first keystroke. |
| **Error copy** | Directly under the field, linked with `aria-invalid="true"` and `aria-describedby`. Say what's wrong and how to fix it ("Password needs at least 12 characters"). | "Invalid input"; a banner at the top detached from the field. |
| **Submit** | On multi-field forms keep Submit enabled; on submit, validate everything, focus the first invalid field and scroll to it. Disable Submit only when the missing prerequisite is obvious and right next to the button. | A silently disabled button and 14 fields to search. |
| **Unsaved changes** | If the form is dirty, confirm before route change, drawer close or modal close (`beforeunload` plus an in-app `Keep editing` / `Discard changes` prompt). Clear the dirty flag on save or reset. | Losing ten minutes of edits to a stray backdrop click. |
| **Keyboard** | DOM order equals tab order; no positive `tabindex`. `Enter` submits single-line forms; in a `<textarea>`, `Enter` adds a line and `Cmd/Ctrl+Enter` submits. After submit, move focus to the result or next step. | `<div>` inputs that Tab skips; forms that ignore `Enter`. |
| **Autofill and mobile keyboards** | Correct `autocomplete` tokens (`email`, `given-name`, `one-time-code`, `cc-number`, `street-address`), `inputmode` (`numeric`, `decimal`, `tel`, `email`, `url`, `search`) and `enterkeyhint`. Turn off autocapitalise/autocorrect for emails, slugs and API keys. | Making people switch keyboards to type an OTP or an amount. |

---

## 2. The eight states

Every data-driven screen, component and action needs all eight. Designing only the happy path leaves the work unfinished.

| State | What it needs | Avoid |
| :--- | :--- | :--- |
| **Default** | Clear hierarchy, realistic copy lengths, tabular numbers, one obvious primary action. | Lorem ipsum or one-word names that hide overflow. |
| **Hover / active / focus-visible** | Press feedback within ~100ms, a visible hover change, and a `:focus-visible` ring (2px, 2px offset) that `overflow: hidden` doesn't clip. | `outline: none` with no replacement. |
| **Loading** | Lists: skeletons with the final row height and columns, `aria-busy="true"`, no layout shift when data arrives. Buttons: inline spinner, width locked, duplicate clicks blocked (`aria-disabled="true"`). | Full-screen spinners; buttons shrinking while loading. |
| **Empty** | Separate first-run (nothing created yet → one line of value + one create/import action) from no results (name the active filter → `Reset filters`). Keep it compact. | Large illustrations pushing the action below the fold. |
| **Error** | Keep the user's input. Name the cause in plain words (offline, no permission, validation, rate limit). Offer Retry and a safe way out. | A 3-second "Error 500" toast that also clears the form. |
| **Partial** | When one widget or batch item fails, show the healthy data and put the warning and retry next to the failed part ("3 of 48 rows failed — View failed rows"). | Blanking a whole dashboard because one metric timed out. |
| **Disabled** | Still legible (≥ 3:1 for the label/indicator), `aria-disabled="true"`, and the reason next to the control or in a keyboard-reachable hint ("Available after verifying domain"). | Grey buttons with no explanation. |
| **Destructive** | Friction proportional to how irreversible it is (below). Prefer Undo to a confirm dialog when the action can be reversed. Keep destructive controls apart from create controls; use danger styling only on the confirming or high-risk control. | Confirm dialogs for archiving an email; one-click deletion of a production database. |

### Friction for destructive actions

| Risk | Example | Pattern |
| :--- | :--- | :--- |
| **Reversible** | Archive, remove a filter, delete a draft | Do it immediately and show an Undo toast (6–10s, keyboard reachable). No dialog. |
| **Recoverable with effort** | Revoke a token, remove a teammate, reset settings | Short dialog naming the target ("Remove Alex Chen from Billing?"). Default focus on the safe option. The danger button uses the verb (`Remove member`), never `OK` or `Yes`. |
| **Irreversible / wide impact** | Delete workspace, drop database, transfer ownership | Dialog stating the consequences, plus typing the resource name before the danger button enables. |

---

## 3. Overlays

Use the lightest overlay that fits; not everything needs a centred modal.

| Type | Use for | Placement and dismissal |
| :--- | :--- | :--- |
| **Popover / menu** | Short contextual actions, pickers, filters, rich tooltips (1–8 controls) | Anchored to the trigger, flips at the viewport edge (≥ 8px padding). Closes on `Escape`, outside click, or selection. Doesn't lock page scroll. |
| **Drawer / inspector** | Viewing or editing an object while keeping the list in view | From the right on desktop (360–560px), from the bottom on mobile. `Escape` closes, respecting the unsaved-changes guard. |
| **Modal dialog** | Blocking decisions, irreversible confirmations, short focused tasks | Centred on desktop (max-width 440–640px), bottom sheet on mobile. Scrim and focus trap. |
| **Bottom sheet** | Touch-first selection, filters, action sheets below 768px | Drag handle or close button, max height `85dvh`, scrolling body, sticky footer actions. |

### Mechanics
- **Focus:** on open, move focus inside (first field for forms; Cancel for destructive confirmations — never the destructive button). Trap `Tab`/`Shift+Tab` in blocking overlays. On close, return focus to the trigger.
- **Escape and backdrop:** `Escape` closes only the top layer. Backdrop click closes clean overlays; if there are unsaved edits, ask first.
- **Scroll lock:** when locking body scroll, compensate for the scrollbar (`scrollbar-gutter: stable` or measured padding) so the page doesn't shift sideways.
- **Z-index scale** — use these steps, never `z-[9999]`:
  - `z-10` sticky table headers, section pins
  - `z-20` fixed app header, nav rail
  - `z-30` bulk-action bars, sticky footers
  - `z-40` popovers, menus, tooltips, command palette
  - `z-50` modals, drawers, sheets and their scrims
  - `z-60` toasts and system alerts
- **Mobile viewport and keyboard:**
  - Use `100dvh` (fallback `100vh`) for full-height overlays; plain `100vh` hides bottom buttons behind mobile browser toolbars.
  - Respect safe areas on sticky bars and sheets: `padding-bottom: max(16px, env(safe-area-inset-bottom))`.
  - When a field in a modal or sheet gets focus, keep it and the submit button visible above the keyboard (`scroll-margin-bottom`).

---

## 4. Ergonomics

| Rule | Threshold | How to check |
| :--- | :--- | :--- |
| **Touch targets** | 44×44px on touch (40×40px absolute minimum), ≥ 8px between neighbours. Enlarge the hit area with padding or a pseudo-element even when the icon is 16–20px. | `inspect_page.mjs` → `report.json` → `geometry` flags targets under 40px. |
| **No hover-only controls** | Never hide delete, row actions, essential tooltips or menu triggers behind `:hover`. On `@media (hover: none)`, show them or put them in a visible `•••` menu. | At 390×844 without hover, finish every task. |
| **Sticky bars don't cover content** | Fixed headers, bottom nav and sticky footers never cover the last row, the submit button or an error. Pad the scroll container by at least bar height + 24px. | Scroll to the bottom at 390×844; check the last control with `elementsFromPoint`. |
| **Keyboard parity** | Every mouse interaction (drag to reorder, hover reveal, pane resize, row click) has a keyboard path (move buttons, `Enter`/`Space`, arrows, visible focus). | Complete the main journey with `Tab`, `Shift+Tab`, `Enter`, `Space`, arrows and `Escape` ([ux-risk-prober.md](ux-risk-prober.md)). |
| **No nested or overlapping click targets** | No `<button>` inside `<a href>`; a clickable `<tr>` stops propagation on inner actions. Sibling hit areas don't overlap. | `inspect_page.mjs` overlap and `elementsFromPoint` checks. |
