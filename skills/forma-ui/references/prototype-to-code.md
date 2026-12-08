# From Approved Prototype to Production Code

An approved HTML prototype settles direction, spacing and hierarchy. It is not production architecture. Moving it into React, Next.js, Vue, Nuxt, Svelte or Tailwind means rebuilding it from the repo's tokens, accessible components and real data, while keeping the visual intent.

---

## 1. Shortcuts that are not allowed

| Shortcut | Why it fails | Do instead |
| :--- | :--- | :--- |
| **Embedding the prototype with `<iframe>` or `dangerouslySetInnerHTML`** | Breaks routing, auth, the accessibility tree, focus, SEO and theming. | Rebuild it as framework components bound to real state. |
| **Copying `<style>` blocks or inline CSS wholesale** | Leaks global selectors (`h1`, `button`, `*`), clashes with Tailwind/CSS Modules, leaves dead tokens. | Map each property to an existing token (`--*`, Tailwind theme) or a documented variable in `DESIGN.md`. |
| **Installing a second CSS or UI library** | Bigger bundles, competing focus/portal managers, split styling rules. | Use the repo's component library. Check `package.json` and `scan_tokens.py` first. |
| **Hard-coding prototype copy and data** | Hides loading, empty, error, pagination and long-copy cases until production. | Wire real props, stores or API hooks, and build all eight states from [usability-depth.md](usability-depth.md). |
| **Keeping prototype `<div>`s** | Breaks keyboard navigation and screen readers. | Use `<button>`, `<a href>`, `<nav>`, `<main>`, `<dialog>`, `<label for>` and correct ARIA roles. |

---

## 2. Before writing components

### Step 1 — Audit the repo and capture the reference

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> --out-md .forma-ui/<task>/repo-tokens.md

node <skill>/scripts/inspect_page.mjs path/to/approved-prototype.html \
  --size desktop,mobile \
  --out .forma-ui/<task>/proto-ref
```

The screenshots let you check parity against the image rather than memory.

### Step 2 — Write a component mapping table

Go through the prototype top to bottom. Every region gets a production component, a token source, its states and data, and its mobile behaviour. Example:

| Region | Role | Component | Tokens | State / data | 1440 → 390 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Top bar | 56px header, route title, one primary action | Existing `AppHeader` + `Button variant="primary"` | `--bg-surface`, `--border-subtle`, `--space-4` | Route metadata, `onCreate()` | Secondary actions into a `DropdownMenu`; primary stays visible |
| Filter rail | 240px facet list | Existing `SidebarNav` + `CheckboxGroup` | `--bg-canvas`, `--ink-muted`, `--radius-sm` | URL params (`?status=`, `?owner=`), `resetFilters()` | Below 768px, a `Sheet` behind a "Filters (N)" button |
| Queue table | Dense list with numbers | Existing `DataTable` (fix alignment) | `--bg-surface`, `tabular-nums` | Paginated query (`data`, `isLoading`, `error`, `refetch`) | Below 768px, stacked rows that keep the primary action |
| Inspector | 420px right drawer | Existing `Drawer` + new `OrderDetailBody` | `--bg-surface`, `z-50` | Selected `itemId` from URL; optimistic `onUpdate` with rollback | Full-height sheet (`100dvh`), sticky footer above the safe area |
| Status | State label | Existing `Badge` (`neutral | warn | danger`) | `--status-*` (no raw hex) | Typed `STATUS_META[row.status]` | One line, `nowrap`; one per row |

### Step 3 — Reconcile tokens

When the prototype uses a colour, size or radius the repo doesn't have:
1. If an existing token is visually indistinguishable (`#18181B` vs `#17181A`), use the existing token.
2. If the prototype deliberately changes the system (a new surface tone or display font the user approved), add it once to the token file and document it in `DESIGN.md` ([design-system-governance.md](design-system-governance.md)). Never hard-code it in one component.

### Step 4 — Build in slices
1. **Shell and grid:** container widths, gutters, sticky offsets, breakpoints.
2. **Components and type:** families, weights, line heights, tracking, tabular numbers.
3. **Interaction and failure states:** skeletons with final geometry, empty states with actions, inline validation, focus traps, keyboard navigation, error recovery ([usability-depth.md](usability-depth.md)).
4. **Stress:** long titles, mixed CJK and Latin, 0 and 100 items.

---

## 3. Parity check

```bash
# 1. Capture the production route, with the stress probe
node <skill>/scripts/inspect_page.mjs http://localhost:3000/new-feature \
  --size desktop,mobile \
  --stress-probe \
  --out .forma-ui/<task>/prod-check

# 2. Desktop: prototype vs production
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/<task>/proto-ref/desktop.png --label Prototype \
  --stitch .forma-ui/<task>/prod-check/desktop.png --label Production \
  --out .forma-ui/<task>/parity-desktop.png

# 3. Mobile: prototype vs production
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/<task>/proto-ref/mobile.png --label Prototype \
  --stitch .forma-ui/<task>/prod-check/mobile.png --label Production \
  --out .forma-ui/<task>/parity-mobile.png
```

### Sign-off

Check the two stitched images and `prod-check/report.json`:

| Check | Pass | If it fails |
| :--- | :--- | :--- |
| **Type** | The intended font actually loads (no silent fallback), same scale and weights, `tabular-nums` on figures. | Check font import/preload and the utility mapping. |
| **Spacing and alignment** | First-screen composition, column proportions, vertical rhythm and control baselines match the prototype (within a 4px grid step). | Fix max-widths, gaps or line heights. |
| **Surfaces and contrast** | Background, card tones and borders keep the prototype's separation; text meets 4.5:1 (3:1 for large text). | Check light/dark token mapping and border opacity. |
| **Mobile (390px)** | No horizontal scroll (`scrollWidth <= innerWidth`), targets 44×44px (40px minimum), nothing clipped or covered by sticky bars. | Adjust grid collapse, padding, `dvh` and safe-area insets. |
| **Health and stress** | No console or page errors, failed requests or broken images; `--stress-probe` passes. | Add `min-w-0`, `overflow-wrap: anywhere`, or truncation with a tooltip. |
| **Architecture** | No iframes, no pasted `<style>` blocks, no duplicate UI libraries, no new off-token values in `scan_tokens.py`. | Move off-token CSS into tokens before handoff. |

For important launches or multi-page migrations, send the parity images and `report.json` through the review in [review-protocols.md](review-protocols.md).
