# Deep Product Usability Rules (Desktop & Mobile)

Visual polish collapses the moment a user tries to complete a form, hits a network error, tabs with a keyboard, or opens a sheet on a 390px phone with the virtual keyboard active. Every shipped screen must satisfy these interaction contracts across pointer, keyboard, and touch.

---

## 1. Forms Craft & Friction Reduction

| Rule | Specification | Anti-Pattern to Eliminate |
| :--- | :--- | :--- |
| **Label Placement** | Persistent `<label htmlFor>` placed **above** the input (`6px–8px` gap) for rapid vertical scanning. Never rely on `placeholder` as a label—placeholders vanish when typing and fail contrast. | Floating-placeholder-only inputs or left-aligned labels that collapse awkwardly on mobile. |
| **Logical Grouping** | Cluster fields into scannable semantic groups (2–5 fields per group, `<fieldset>` + `<legend>` for radio/checkbox sets). Use single-column flow by default; place inputs side-by-side only when tightly paired (City + Postal Code, First + Last Name, Start + End Date). | 3-column walls of unrelated inputs forcing zig-zag eye travel. |
| **Validation Timing** | **Reward early, punish late:** validate on `blur` (once touched) and on `submit`. Once a field is in an error state, switch that field to live `onChange` validation so the error clears the instant the user fixes it. Never flash red errors on the very first keystroke while the user is still typing. | Firing "Invalid email" after the user types `"a"`. |
| **Inline Actionable Error Copy** | Render error text directly beneath the offending input, wired via `aria-invalid="true"` and `aria-describedby`. State **what is wrong and how to fix it** (e.g., `"Password needs at least 12 characters"` or `"Card expired — update the MM/YY date"`). | Generic `"Invalid input"` or top-of-page alert banners detached from fields. |
| **Disabled vs. Submit-with-Feedback** | **Prefer enabled Submit buttons** on multi-field forms; on submit, validate all fields, focus the first invalid control, and scroll it into view. Reserve disabled submit buttons strictly for single-field / trivial actions where the missing prerequisite is immediately obvious adjacent to the button. | Silent disabled Submit button leaving users hunting through 14 fields for one missing asterisk. |
| **Dirty-State Leave Guard** | When a form holds unsaved edits (`isDirty`), warn before route change, drawer dismissal, or modal close (`beforeunload` + in-app confirm sheet with `Keep editing` / `Discard changes`). Clear dirty state immediately on save or explicit reset. | Silently nuking 10 minutes of edits on accidental backdrop click. |
| **Keyboard Tab & Enter Flow** | Logical DOM tab order (zero positive `tabindex`). `Enter` submits single-line forms; inside `<textarea>`, `Enter` inserts newline and `Cmd/Ctrl+Enter` submits (hinted subtly when helpful). Focus moves cleanly to summary/next step after submission. | `<div>`-based custom inputs skipped by Tab or forms that ignore `Enter`. |
| **Autofill & Mobile `inputmode`** | Set exact `autocomplete` tokens (`email`, `given-name`, `one-time-code`, `cc-number`, `street-address`) and mobile `inputmode` (`numeric`, `decimal`, `tel`, `email`, `url`, `search`) + `enterkeyhint` (`next`, `done`, `search`, `send`). Disable `autocapitalize`/`autocorrect` on emails, slugs, and API keys. | Forcing mobile users to flip to the symbols keyboard for OTP codes or amounts. |

---

## 2. Complete 8-State Matrix

Every data-driven surface, component, and action must explicitly handle all 8 states. A screen that only designs the happy path is incomplete.

| # | State | Visual & Behavioral Contract | Hard Anti-Pattern |
| :--- | :--- | :--- | :--- |
| 1 | **Default (Rest)** | Clear hierarchy, real-world copy length, tabular numbers, unambiguous primary action. | Placeholder "Lorem ipsum" or idealized 1-word names that hide overflow risk. |
| 2 | **Interactive (`hover` / `active` / `focus-visible`)** | Immediate press acknowledgment (`<= 100ms`), distinct hover surface/border shift, high-contrast `:focus-visible` ring (`2px` solid, `2px` offset) never clipped by `overflow: hidden`. | Removing `:focus` outlines (`outline: none`) without a visible replacement. |
| 3 | **Loading** | **Views/Lists:** structural skeleton matching exact final row height and column geometry (`aria-busy="true"`), zero layout shift on hydration. **Buttons:** inline spinner replacing/preceding label while **locking button width** so adjacent controls do not jump; block duplicate clicks (`aria-disabled="true"`). | Full-screen centered spinner blocking navigation, or buttons shrinking from `140px` to `40px` while loading. |
| 4 | **Empty / First-Run** | Distinguish **First-Run** (never created -> clear value cue + single primary CTA to create/import) from **Zero Search/Filter Results** (explain active filter -> one-click `Reset filters` button). Keep footprint compact and utility-focused. | Oversized decorative cartoon illustrations pushing the actual action below the fold. |
| 5 | **Error & Recovery** | Preserve user input so work is never lost. Name the **specific cause** in plain language (network offline, permission denied, validation failure, rate limit) and provide an immediate **Retry** action plus a safe **Escape** path. | Cryptic `"Error 500"` toast that vanishes in 3 seconds while clearing the form. |
| 6 | **Partial / Degraded** | When one widget, integration, or batch item fails, render all healthy data normally and scope the warning/retry inline to the degraded region (`"3 of 48 rows failed — View failed rows"`). | Taking down an entire dashboard because one secondary metric endpoint timed out. |
| 7 | **Disabled** | Maintain legible contrast (`>= 3:1` for interactive indicator/label), set `aria-disabled="true"`, and expose the **explicit reason** adjacent to the control or via keyboard-accessible tooltip/hint (`"Available after verifying domain"`). | Grayed-out mysterious buttons with zero explanation of how to unlock them. |
| 8 | **Destructive** | Scale friction strictly to irreversibility (see table below). Prefer **Undo over confirmation modal** whenever an action is reversible. Visually separate destructive controls from primary creation controls and use `--danger` styling only on confirmation or high-risk triggers. | Modal nags for archiving an email, OR one-click silent deletion of a production database. |

### Destructive Friction Ladder
| Risk Tier | Example | Required Friction Pattern |
| :--- | :--- | :--- |
| **Reversible** | Archive item, remove filter, soft-delete draft | Execute immediately + persistent Undo toast (`6–10s`, keyboard accessible). Zero confirmation modal. |
| **Disruptive / Recoverable with Effort** | Revoke API token, remove teammate, reset settings | Concise confirmation dialog naming the exact target (`"Remove Alex Chen from Billing?"`) + primary non-destructive focus default + verb-specific danger button (`Remove member`, never `OK`/`Yes`). |
| **Irreversible / High Blast Radius** | Delete workspace, drop database, transfer ownership | Confirmation dialog stating concrete consequences + typed confirmation of resource slug/name before enabling the danger CTA. |

---

## 3. Overlays: Dialogs, Drawers, Popovers, Sheets & Menus

Choose the lightest overlay that fits the task—do not default every interaction to a centered modal.

| Overlay Type | When to Use | Anchoring & Dismissal |
| :--- | :--- | :--- |
| **Popover / Menu** | Short contextual actions, pickers, filters, rich tooltips (1–8 controls). | Anchor to **trigger origin** with collision flip (`viewport padding >= 8px`). Close on `Escape`, outside click, or item selection (for menus). Never trap body scroll. |
| **Drawer / Inspector Sheet** | Inspecting/editing a selected object while retaining parent list context. | Slide from right (`360px–560px` on desktop) or bottom on mobile. `Escape` closes (respecting dirty-state guard). |
| **Modal Dialog** | Blocking decision, irreversible confirmation, or focused short workflow requiring explicit exit. | Centered on desktop (`max-width: 440px–640px`), bottom sheet on mobile. Scrim backdrop + strict focus trap. |
| **Mobile Bottom Sheet** | Touch-first selection, filter panel, or action sheet on `< 768px`. | Anchored to viewport bottom with visible drag handle/close button, max height `85dvh`, internal scroll body, and sticky footer action bar. |

### Mandatory Overlay Mechanics Checklist
- **Focus Trap & Restoration:** On open, move focus into the overlay (first interactive input for forms; close/cancel button for destructive confirms—never auto-focus the destructive button). Trap `Tab` / `Shift+Tab` inside modal/blocking overlays. On close, **always restore focus** to the exact element that triggered the overlay.
- **Escape & Backdrop Rules:** `Escape` closes the topmost layer only (never cascades through nested layers in one keypress). Backdrop click dismisses read-only/clean overlays; if dirty edits exist, prompt before discarding.
- **Scroll Lock Without Layout Shift:** When locking `body` scroll for blocking modals/sheets, compensate for scrollbar width (`scrollbar-gutter: stable` or measured padding-right) so the underlying page never jumps horizontally.
- **Z-Index Layer Ladder (Strict Monotonic Scale):**
  - `z-10`: Sticky table headers / section pins
  - `z-20`: Fixed app header / navigation rail
  - `z-30`: Floating bulk-action bars / sticky footers
  - `z-40`: Popovers, dropdown menus, tooltips, command palettes
  - `z-50`: Modal dialogs, drawers, mobile sheets + scrims
  - `z-60`: Toasts & live system alerts
  Never invent arbitrary `z-[9999]` values that break stacking order.
- **Mobile Viewport & Virtual Keyboard Safety:**
  - Use `100dvh` (dynamic viewport height, fallback `100vh`)—never lock full-height overlays to `100vh`, which clips bottom submit buttons behind mobile Safari/Chrome toolbars.
  - Respect safe areas on sticky bars and sheets: `padding-bottom: max(16px, env(safe-area-inset-bottom))`.
  - When a text input inside a modal or bottom sheet receives focus on mobile, keep the active field and primary submit action scrollable/visible above the virtual keyboard (`scroll-margin-bottom`).

---

## 4. Desktop & Mobile Ergonomics

| Constraint | Rule & Threshold | Verification Method |
| :--- | :--- | :--- |
| **Touch Targets** | Interactive controls on touch/mobile must be **`>= 44x44px`** (target) with **`40x40px` absolute minimum floor** and `>= 8px` spacing between adjacent targets to prevent mis-taps. Expand hit areas via padding/pseudo-elements even when the visible icon is `16px–20px`. | Verified automatically in `inspect_page.mjs` `report.json -> geometry` (flags `< 40px`). |
| **No Hover-Only Affordances** | Never hide delete buttons, row actions, tooltips with essential info, or menu triggers strictly behind `:hover`. On touch/coarse pointers (`@media (hover: none)`), expose actions visibly or inside an explicit `•••` menu button. | Test at `390x844` mobile emulation without mouse hover; verify every task completes. |
| **Sticky Action Bar Safety** | Fixed headers, bottom navigation bars, and sticky save footers must never overlap the last row of a list, form submit button, or error message. Reserve explicit bottom padding on the scroll container (`>= barHeight + 24px`). | Scroll to absolute bottom at `390x844` and verify final interactive element is unobstructed (`elementsFromPoint`). |
| **Pointer & Keyboard Parity** | Every mouse-only interaction (drag-to-reorder, hover-to-reveal, split-pane resize, table row click) must have a full keyboard alternative (move up/down buttons, `Enter`/`Space`, arrow keys, visible focus state). | Complete the primary user journey using only `Tab`, `Shift+Tab`, `Enter`, `Space`, `Arrow`, and `Escape` ([ux-risk-prober.md](ux-risk-prober.md)). |
| **Click-Target Collision Ban** | Never nest interactive elements (`<button>` inside `<a href>` or clickable `<tr onClick>` without `stopPropagation` on inner actions). Ensure sibling hitboxes do not overlap. | Verified via `inspect_page.mjs` bounding-box overlap & `elementsFromPoint` occlusion check. |
