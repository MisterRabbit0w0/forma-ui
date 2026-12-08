# Brownfield Renovation Protocol

Renovating a live codebase is an engineering surgery, not a greenfield redesign. Users have built muscle memory around navigation paths, shortcuts, and brand cues; production code carries invisible contracts around form field names, test selectors, route parameters, and optimistic mutations.

Never touch layout or styling until you classify the task into **one** primary track, capture a baseline, and lock the logic invariants.

---

## 1. Strict 3-Track Triage

Classify every existing-codebase request before editing a single file. Mixing tracks silently causes regressions and aesthetic drift. If a user asks for both a visual overhaul and a flow redesign, split them into sequential passes—complete and verify Track A or Track B first before starting the second.

| Dimension | Track A: UI Refresh | Track B: Flow Fix | Track C: New Feature Integration |
| :--- | :--- | :--- | :--- |
| **User Intent** | "Looks dated", "clean up the visual polish", "modernize typography/surfaces" | "Checkout is confusing", "too many clicks", "users drop off or get lost" | "Add a billing tab", "build an export drawer", "add a new filter panel" |
| **Visual System** | **Re-decide accidental defaults** (type hierarchy, spacing rhythm, surface contrast, borders); lock core brand identity | **Preserve 100%** of existing tokens, colors, fonts, and component primitives | **Inherit 100%** of existing tokens, spacing, typography, and component primitives |
| **Information Architecture & Muscle Memory** | **Preserve navigation order, labels, shortcuts, and primary button locations** | **Streamline task path**: collapse steps, remove dead ends, tighten feedback loops | **Slot into existing IA** without displacing established entry points |
| **Source of Edits** | Fix design tokens and shared primitives at the source; forbid per-page `!important` patches | Refactor screen choreography, form grouping, validation timing, and feedback states | Compose existing repo components; create a new primitive only if none exists |
| **API / Business Logic** | Untouched (zero payload or handler changes) | Keep API contracts intact unless an explicit backend change is scoped | Follow existing data-fetching, state-management, and error-handling conventions |
| **Verification Focus** | Before/After stitched parity (`--stitch`), contrast/slop lint, blind visual score | Live flow walkthrough, click-count reduction, UX risk probe ([ux-risk-prober.md](ux-risk-prober.md)) | Token compliance (`scan_tokens.py`), visual seamlessness next to sibling views |

> **Hard Ban across all tracks:** Never install a second CSS framework (e.g., adding Tailwind into a styled-components app, or MUI into a Radix/shadcn repo) to shortcut a brownfield task. Audit `package.json` first.

---

## 2. Pre-Flight Reconnaissance (Mandatory Before Editing)

Execute these three steps in order before proposing or writing code:

### Step 1 — Inventory Tokens, Stack, and Drift
Run the token scanner against the target project:

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> \
  --out-json .forma-ui/tokens.json \
  --out-md .forma-ui/tokens.md
```

Inspect the output for:
1. Active UI/CSS stack (avoid introducing competing libraries).
2. Existing CSS custom properties (`--*`) and Tailwind/theme tokens.
3. Hardcoded hex/rgb drift hotspots (candidates for source-level consolidation in Track A).
4. Existing design rules in `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or `.cursorrules`. If conflicting rules exist, resolve them via [design-system-governance.md](design-system-governance.md) first.

### Step 2 — Capture Immutable Baseline Screenshots
Before editing a single line, capture the current production/dev state at desktop (`1440x900`) and mobile (`390x844`), plus any interactive states you plan to touch:

```bash
node <skill>/scripts/inspect_page.mjs http://localhost:3000/target-route \
  --size desktop,mobile \
  --out .forma-ui/baseline
```

For multi-step flows (Track B), capture the existing journey with `--steps`:

```bash
node <skill>/scripts/inspect_page.mjs http://localhost:3000/checkout \
  --size desktop,mobile \
  --steps "step1: fill #email user@example.com; click button[type=submit]; wait 300" \
  --out .forma-ui/baseline
```

Keep `.forma-ui/baseline/` untouched for the entire renovation. Every subsequent comparison anchors against these PNGs and `.forma-ui/baseline/report.json`.

### Step 3 — Separate Deliberate Identity from Accidental Defaults (Track A)
Audit the baseline screenshots and classify every visual element into two buckets:

- **Lock (Intentional Brand & Muscle Memory):** Brand wordmark, primary brand hue (unless failing WCAG contrast), top-level nav order, keyboard shortcuts, domain terminology, and core mental model.
- **Re-Decide (Accidental Defaults):** Browser default borders, generic gray-on-gray contrast, unaligned tabular numbers, uneven padding scales, nested cards-in-cards, orphaned headings, and redundant divider lines.

---

## 3. Track Execution Playbooks

### Track A: UI Refresh
1. **Fix at the token root first.** Adjust surface elevation, border hairlines, font scale, and contrast tokens in the theme file (`globals.css`, `tokens.css`, `tailwind.config.*`) so improvements propagate systematically.
2. **Fix shared primitives second.** Clean up `Button`, `Input`, `Card`, `Table`, and `Dialog` primitives once instead of slapping inline overrides onto 12 views.
3. **Subtract visual noise.** Remove nested boxes, redundant icons, and decorative borders using the subtraction discipline in [visual-language.md](visual-language.md).
4. **Verify no collateral damage.** Check at least one sibling route that shares the edited primitives to confirm no unintended layout shift.

### Track B: Flow Fix
1. **Map the friction before coding.** Record the current click count, required context switches, dead ends (errors without recovery, empty states without actions), and ambiguous feedback states.
2. **Eliminate click tax and state ambiguity:**
   - Replace multi-modal detours with inline editing or contextual drawers where appropriate.
   - Surface validation errors inline on blur/submit instead of silent disabled submit buttons (see [usability-depth.md](usability-depth.md)).
   - Replace confirmation modal nags on reversible actions with immediate optimistic updates + Undo toast.
3. **Preserve the existing visual grammar.** Every new helper banner, inline error, or step indicator must use existing repo tokens and primitives.
4. **Keep backend contracts frozen.** If merging two screens into one form, serialize into the same API request sequence or payload schema unless the user explicitly authorized API edits.

### Track C: New Feature Integration
1. **Clone the grammar of the closest sibling view.** Match header height, padding density, table/card rhythm, empty-state tone, and loading skeleton style verbatim.
2. **Reuse repo primitives strictly.** Check `src/components/ui/` (or equivalent) before writing new markup. Only create a new component when no existing primitive satisfies the interaction contract, and style it exclusively with existing tokens.
3. **Run token drift check post-build.** Re-run `scan_tokens.py` and confirm zero new hardcoded off-token colors or competing CSS frameworks were introduced.

---

## 4. Logic-Safety Invariants Checklist

Run this audit on your git diff before calling any brownfield renovation complete. Violating any invariant is a **Blocker**.

| Invariant | What Breaks in Production | Verification Check |
| :--- | :--- | :--- |
| **Form Field Names & Types** | `name="..."`, `id="..."`, `type`, `autocomplete`, and controlled `value` bindings break `FormData`, browser autofill, or schema validators (`zod`, `yup`, `react-hook-form`). | Diff every `<input>`, `<select>`, `<textarea>` to verify `name` and value serialization are unchanged. |
| **Test & Accessibility Hooks** | Removing or renaming `data-testid`, `data-cy`, `aria-label`, `role`, or `htmlFor` silently breaks Playwright/Cypress suites and screen readers. | Grep diff for removed `data-testid` / `aria-*` / `role=` attributes; restore every hook on the equivalent element. |
| **Route Parameters & Query State** | Changing link `href`, URL search param keys (`?tab=`, `?page=`, `?filter=`), or hash anchors breaks deep links, bookmarks, and browser Back. | Confirm all route links and query-sync hooks preserve exact param names and default fallbacks. |
| **Event Handlers & Propagation** | Wrapping clickable cards or reordering buttons causes double-submit, accidental `onClick` bubbling into parent rows, or broken `onKeyDown` shortcuts. | Verify `type="button"` on non-submit buttons inside `<form>`, check `stopPropagation` on row actions, and test `Enter`/`Escape`. |
| **State Shape & Memo Keys** | Restructuring component props or local state keys breaks parent callbacks, persisted `localStorage` schemas, or React list `key` stability. | Keep external prop interfaces and persisted storage keys backward-compatible. |
| **Optimistic UI & Rollback** | Refactoring loading/error states drops rollback handlers when mutations fail, leaving phantom rows or stuck spinners. | Simulate a network/API error (`>= 400`) and confirm UI rolls back cleanly with actionable recovery copy. |
| **Feature Flags & Permissions** | Moving a button or section outside its permission guard (`canEdit`, `isAdmin`, feature flag wrapper) exposes unauthorized controls. | Verify every conditional gate from the original JSX/template still wraps the renovated control. |

---

## 5. Before / After Visual Verification

### Side-by-Side Stitched Proof
After implementing the renovation, capture the updated state into `.forma-ui/after` and stitch each viewport against `.forma-ui/baseline`:

```bash
# 1. Capture after state
node <skill>/scripts/inspect_page.mjs http://localhost:3000/target-route \
  --size desktop,mobile \
  --out .forma-ui/after

# 2. Stitch Desktop Before vs After
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/baseline/desktop.png --label "Before (1440)" \
  --stitch .forma-ui/after/desktop.png --label "After (1440)" \
  --out .forma-ui/compare-desktop.png

# 3. Stitch Mobile Before vs After
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/baseline/mobile.png --label "Before (390)" \
  --stitch .forma-ui/after/mobile.png --label "After (390)" \
  --out .forma-ui/compare-mobile.png
```

### Multi-Direction Renovation Comparison (Baseline-First Workbench)
When exploring 2–3 renovation directions before committing to production code, pin the captured baseline first using `build_compare.py --baseline` so the user evaluates every candidate directly against current reality:

```bash
python3 <skill>/scripts/build_compare.py \
  --out .forma-ui/compare.html \
  --title "Settings Renovation — Baseline vs Directions" \
  --brief "Track A UI Refresh preserving all existing form routes and permissions" \
  --baseline .forma-ui/baseline/desktop.png \
  --dir .forma-ui/candidates
```

The baseline is automatically labeled `00 · Current Baseline` and locked in slot 1.

### Final Sign-Off Gate
1. Compare `.forma-ui/baseline/report.json` against `.forma-ui/after/report.json`: zero new `console.error`, `pageerror`, failed requests, broken images, horizontal overflow, or WCAG contrast regressions.
2. Run the **Brownfield Before/After Review** mode documented in [review-protocols.md](review-protocols.md) so an isolated reviewer checks visual gains against baseline regressions.
3. Run the repo's existing unit, typecheck, and E2E test suite—visual renovation is never complete if tests fail.
