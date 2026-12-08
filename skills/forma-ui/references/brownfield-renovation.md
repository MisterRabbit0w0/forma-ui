# Existing Codebase: Renovation Protocol

Changing a live product is careful surgery, not a redesign from scratch. Users have muscle memory for navigation, shortcuts and brand cues. The code carries contracts you can't see in a screenshot: field names, test selectors, route parameters, optimistic updates.

Before touching layout or styling, pick **one** track, capture a baseline, and list what must not change.

---

## 1. Pick one track

Classify the request before editing anything. Mixing tracks causes regressions and drift. If the user wants both a visual refresh and a flow change, do them as two passes and verify the first before starting the second.

| | UI refresh | Flow fix | New feature |
| :--- | :--- | :--- | :--- |
| **Sounds like** | "Looks dated", "clean it up", "modernise the type" | "Checkout is confusing", "too many clicks", "people get lost" | "Add a billing tab", "build an export drawer", "add a filter panel" |
| **Visual system** | Re-decide accidental defaults (type scale, spacing, surface contrast, borders); keep the brand | Keep all existing tokens, colours, fonts and components | Inherit all existing tokens, spacing, type and components |
| **Navigation and muscle memory** | Keep nav order, labels, shortcuts and primary button positions | Shorten the path: fewer steps, no dead ends, clearer feedback | Fit into the existing structure without moving established entry points |
| **Where to edit** | Tokens and shared components at the source; no per-page `!important` patches | Screen sequence, field grouping, validation timing, feedback states | Compose existing components; add a new one only if nothing fits |
| **API / business logic** | Untouched | Contracts unchanged unless a backend change is explicitly in scope | Follow existing data-fetching, state and error conventions |
| **Verify with** | Stitched before/after, contrast and lint, blind visual review | Walk the flow, count clicks, run the [UX risk probe](ux-risk-prober.md) | `scan_tokens.py` compliance; looks native next to sibling views |

**All tracks:** never add a second CSS framework to save time (Tailwind into a styled-components app, MUI into a shadcn repo). Read `package.json` first.

---

## 2. Before editing

### Step 1 — Inventory tokens, stack and drift

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> \
  --out-json .forma-ui/<task>/tokens.json \
  --out-md .forma-ui/<task>/tokens.md
```

Look for:
1. The UI/CSS stack in use (don't introduce a competitor).
2. Existing CSS custom properties and Tailwind/theme tokens.
3. Hard-coded hex/rgb hotspots — candidates for consolidation in a UI refresh.
4. Existing rules in `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` or `.cursorrules`. If they conflict, resolve that first with [design-system-governance.md](design-system-governance.md).

### Step 2 — Capture a baseline

Before changing a line, screenshot the current state at desktop (1440×900) and mobile (390×844), plus any interactive states you'll touch:

```bash
node <skill>/scripts/inspect_page.mjs http://localhost:3000/target-route \
  --size desktop,mobile \
  --out .forma-ui/<task>/baseline
```

For a flow fix, record the current journey with `--steps`:

```bash
node <skill>/scripts/inspect_page.mjs http://localhost:3000/checkout \
  --size desktop,mobile \
  --steps "step1: fill #email user@example.com; click button[type=submit]; wait 300" \
  --out .forma-ui/<task>/baseline
```

Don't modify the baseline folder for the rest of the task. Every later comparison uses those PNGs and `baseline/report.json`.

### Step 3 — Separate identity from accidents (UI refresh)

Sort what you see into two lists:

- **Keep:** wordmark, primary brand colour (unless it fails contrast), top-level nav order, keyboard shortcuts, domain terms, the core mental model.
- **Re-decide:** browser-default borders, grey-on-grey contrast, misaligned numbers, uneven padding, cards inside cards, orphaned headings, redundant dividers.

---

## 3. Working each track

### UI refresh
1. **Tokens first.** Change surface, border, type-scale and contrast tokens in the theme file (`globals.css`, `tokens.css`, `tailwind.config.*`) so the change propagates.
2. **Shared components second.** Fix `Button`, `Input`, `Card`, `Table`, `Dialog` once instead of overriding them in twelve views.
3. **Remove noise.** Drop nested boxes, redundant icons and decorative borders (see [visual-language.md](visual-language.md)).
4. **Check a sibling route** that uses the same components for unintended shifts.

### Flow fix
1. **Map the friction first:** click count, context switches, dead ends (errors without recovery, empty states without actions), unclear feedback.
2. **Remove it:**
   - Replace modal detours with inline editing or a drawer where it fits.
   - Show validation inline on blur/submit instead of a silently disabled Submit ([usability-depth.md](usability-depth.md)).
   - Replace confirm dialogs on reversible actions with an immediate update plus Undo.
3. **Keep the visual language.** New banners, inline errors and step indicators use existing tokens and components.
4. **Keep backend contracts.** If two screens merge into one form, send the same request sequence or payload unless the user approved API changes.

### New feature
1. **Copy the closest sibling view:** header height, density, table/card rhythm, empty-state tone, skeleton style.
2. **Reuse components.** Check `src/components/ui/` (or equivalent) before writing markup. Create a new component only if nothing fits, and style it only with existing tokens.
3. **Re-run `scan_tokens.py`** afterwards and confirm you added no off-token colours and no competing framework.

---

## 4. Logic-safety checklist

Run this against your diff before calling the work done. Any failure is a blocker.

| Must not change | What breaks | How to check |
| :--- | :--- | :--- |
| **Form field names and types** | `name`, `id`, `type`, `autocomplete` and value bindings feed `FormData`, autofill and validators (`zod`, `yup`, `react-hook-form`). | Diff every `<input>`, `<select>`, `<textarea>`; names and serialisation are unchanged. |
| **Test and accessibility hooks** | Renamed or removed `data-testid`, `data-cy`, `aria-label`, `role`, `htmlFor` break Playwright/Cypress and screen readers. | Grep the diff for removed hooks and restore each on the equivalent element. |
| **Routes and query state** | Changed `href`s, query keys (`?tab=`, `?page=`, `?filter=`) or anchors break deep links, bookmarks and Back. | Param names and defaults are unchanged. |
| **Event handling** | Wrapping cards or reordering buttons causes double submits, clicks bubbling to the row, broken shortcuts. | `type="button"` on non-submit buttons inside forms, `stopPropagation` on row actions, test `Enter`/`Escape`. |
| **State shape and keys** | Changed props or state keys break parent callbacks, persisted `localStorage` and list `key` stability. | External props and storage keys stay backward-compatible. |
| **Optimistic updates** | Reworked loading/error states lose rollback, leaving phantom rows or stuck spinners. | Force a ≥ 400 response; the UI rolls back with useful recovery copy. |
| **Permissions and flags** | Moving a control outside `canEdit`, `isAdmin` or a feature-flag wrapper exposes it. | Every original conditional still wraps the control. |

---

## 5. Before/after verification

### Stitched comparison

```bash
# 1. Capture the new state
node <skill>/scripts/inspect_page.mjs http://localhost:3000/target-route \
  --size desktop,mobile \
  --out .forma-ui/<task>/after

# 2. Desktop before vs after
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/<task>/baseline/desktop.png --label "Before (1440)" \
  --stitch .forma-ui/<task>/after/desktop.png --label "After (1440)" \
  --out .forma-ui/<task>/compare-desktop.png

# 3. Mobile before vs after
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/<task>/baseline/mobile.png --label "Before (390)" \
  --stitch .forma-ui/<task>/after/mobile.png --label "After (390)" \
  --out .forma-ui/<task>/compare-mobile.png
```

### Comparing directions against the current state

When exploring 2–3 directions before writing production code, pin the baseline first so each candidate is judged against what exists:

```bash
python3 <skill>/scripts/build_compare.py \
  --out .forma-ui/<task>/compare.html \
  --title "Settings — current vs directions" \
  --brief "UI refresh; keep all form routes and permissions" \
  --baseline .forma-ui/<task>/baseline/desktop.png \
  --dir .forma-ui/<task>/candidates
```

The baseline is labelled `00 · Current Baseline` and always appears first.

### Sign-off
1. Compare `baseline/report.json` with `after/report.json`: no new `console.error`, page errors, failed requests, broken images, horizontal overflow or contrast regressions.
2. Run the before/after review in [review-protocols.md](review-protocols.md) so a fresh reviewer weighs the gains against any regressions.
3. Run the repo's own unit, typecheck and E2E suites. A visual change isn't done if tests fail.
