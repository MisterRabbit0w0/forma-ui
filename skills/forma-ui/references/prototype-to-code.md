# Prototype-to-Production Code Protocol

An approved HTML prototype proves visual direction, spacing rhythm, and layout hierarchy—it is **not** production architecture. Translating a standalone prototype into a React, Next.js, Vue, Nuxt, Svelte, or Tailwind codebase requires decomposing visual craft into real repository tokens, accessible primitives, and typed data bindings without losing a single pixel of visual intent.

---

## 1. Non-Negotiable Engineering Bans

Violating any rule below is an immediate rejection:

| Prohibited Shortcut | Why It Fails in Production | Required Production Pattern |
| :--- | :--- | :--- |
| **Embedding the prototype via `<iframe>` or `dangerouslySetInnerHTML`** | Breaks routing, auth state, accessibility tree, keyboard focus, SEO, and theme synchronization. | Re-implement natively as framework components bound to live state. |
| **Copying `<style>` blobs or inline CSS wholesale** | Leaks global selectors (`h1`, `button`, `*`), clashes with Tailwind/CSS Modules, and creates unmaintainable dead tokens. | Map every visual property to existing repo tokens (`--*`, Tailwind theme) or scoped CSS variables in `DESIGN.md`. |
| **Installing a duplicate CSS or UI library** | Bloats bundles, splits focus/portal managers, and fractures styling governance (e.g., adding Radix into an Ant Design repo). | Compose the repository's existing component library; inspect `package.json` and `scan_tokens.py` first. |
| **Hardcoding prototype copy/data as static arrays** | Masks real loading, empty, error, pagination, and long-copy states until production breaks. | Wire real props/stores/API hooks and implement all 8 states from [usability-depth.md](usability-depth.md). |
| **Dropping semantic HTML & ARIA during JSX/template translation** | Prototypes often use `<div>` placeholders; carrying them into production breaks keyboard nav and screen readers. | Upgrade to native `<button>`, `<a href>`, `<nav>`, `<main>`, `<dialog>`, proper `<label htmlFor>`, and ARIA roles. |

---

## 2. Pre-Implementation Translation Workflow

### Step 1 — Audit the Target Codebase First
Run `scan_tokens.py` on the production repo to map what already exists before writing any component:

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> --out-md .forma-ui/repo-tokens.md
```

Capture the approved prototype's exact rendered reference at desktop (`1440x900`) and mobile (`390x844`) so parity is verified visually rather than from memory:

```bash
node <skill>/scripts/inspect_page.mjs path/to/approved-prototype.html \
  --size desktop,mobile \
  --out .forma-ui/proto-ref
```

### Step 2 — Author the Component Mapping Table (Mandatory Before Coding)
Decompose the approved prototype top-to-bottom into a concrete **Component Mapping Table**. Every visual region in the prototype must account for its exact production primitive, token source, state contract, and mobile behavior.

#### Component Mapping Table Specification

| Prototype Region | Visual Role | Target Repo Primitive / New Component | Token Source | State / Data Binding | Responsive Notes (`1440` -> `390`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Top utility bar | Fixed 56px shell header, route title + single primary CTA | Existing `AppHeader` + `Button` (`variant="primary"`) | `--bg-surface`, `--border-subtle`, `--space-4` | Route metadata, `onCreate()` action handler | Collapse secondary actions into `DropdownMenu`; keep primary CTA visible |
| Left filter rail | 240px structured facet list | Existing `SidebarNav` + `CheckboxGroup` | `--bg-canvas`, `--ink-muted`, `--radius-sm` | URL search params (`?status=`, `?owner=`) + `resetFilters()` | Converts to bottom `Sheet` / `Drawer` behind "Filters (N)" trigger at `< 768px` |
| Object queue table | Dense scan list with tabular metrics | Existing `DataTable` (upgrade cell alignment) | `--bg-surface`, `font-variant-numeric: tabular-nums` | Paginated query hook (`data`, `isLoading`, `error`, `refetch`) | Below `768px`, switch to stacked key-value row card preserving primary action |
| Row quick-inspector | Right 420px slide-over detail pane | Existing `Drawer` + new `OrderDetailBody` | `--bg-surface`, elevation Level 4 (`z-50`) | Selected `itemId` from URL/state; optimistic `onUpdate` + rollback | Full-viewport sheet (`100dvh`) with sticky footer above mobile safe-area inset |
| Status tag | Semantic state readout | Existing `Badge` (`variant="neutral \| warn \| danger"`) | `--status-*` tokens (never raw hex) | Mapped via typed `STATUS_META[row.status]` | Single-line `whitespace-nowrap`; max 1 badge per row |

### Step 3 — Token Reconciliation Rule
When the prototype introduces a refined color, type scale, or radius that does not yet exist in the production repo:
1. Check if an existing token is within perceptual tolerance (e.g., `#18181B` vs `#17181A`) -> **use the existing repo token**.
2. If the prototype intentionally upgrades the visual system (e.g., a new surface tone or display font approved by the user) -> **add it once in the repo's token file and document it in `DESIGN.md`** (see [design-system-governance.md](design-system-governance.md)). Never hardcode it inside a single feature component.

### Step 4 — Build in Vertical Slices with Real States
1. **Shell & Grid Skeleton first:** Lock container widths, gutters, sticky header offsets, and responsive breakpoints.
2. **Real Primitives & Typography second:** Match font families, optical weights, line heights, tracking, and tabular numerals exactly.
3. **Interactive & Failure States third:** Wire loading skeletons matching final geometry, empty states with actions, inline form validation, focus traps, keyboard navigation, and error recovery ([usability-depth.md](usability-depth.md)).
4. **Copy & Edge Stress fourth:** Verify long titles, CJK + Latin strings, 0-item and 100-item counts do not fracture the layout.

---

## 3. Side-by-Side Visual Parity Audit

After wiring the production route locally, capture the live production build at identical viewports and stitch it directly against the approved prototype reference:

```bash
# 1. Capture live production build (plus stress probe)
node <skill>/scripts/inspect_page.mjs http://localhost:3000/new-feature \
  --size desktop,mobile \
  --stress-probe \
  --out .forma-ui/prod-check

# 2. Stitch Desktop Prototype vs Production (1440px)
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/proto-ref/desktop.png --label Prototype \
  --stitch .forma-ui/prod-check/desktop.png --label Production \
  --out .forma-ui/parity-desktop.png

# 3. Stitch Mobile Prototype vs Production (390px)
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/proto-ref/mobile.png --label Prototype \
  --stitch .forma-ui/prod-check/mobile.png --label Production \
  --out .forma-ui/parity-mobile.png
```

### Parity Tolerance & Sign-Off Checklist
Inspect `parity-desktop.png`, `parity-mobile.png`, and `.forma-ui/prod-check/report.json` against these exact criteria:

| Check | Pass Criteria | Fail Action |
| :--- | :--- | :--- |
| **Typography & Weight Fidelity** | Exact font family loaded (no silent fallback to Arial/Times), matching scale hierarchy, weight ceiling, and `tabular-nums` on figures. | Verify webfont import/preload and Tailwind/CSS utility mapping. |
| **Spatial Rhythm & Alignment** | Above-the-fold composition, column proportions, vertical spacing, and control baselines match prototype intent within `<= 4px` grid snap. | Fix container max-width, flex/grid gap, or line-height discrepancies. |
| **Surface Contrast & Hairlines** | Background ground, elevated card tones, and 1px borders retain the prototype's visual separation; WCAG contrast passes (`>= 4.5:1` body, `>= 3:1` large). | Audit dark/light token mapping and border opacity. |
| **Mobile 390px Integrity** | Zero horizontal scroll (`scrollWidth <= innerWidth`), touch targets `>= 44x44px` (`40px` hard floor), zero clipped controls or sticky-bar occlusion. | Adjust responsive grid collapse, padding, and `dvh` / `safe-area-inset`. |
| **Automated Health & Stress** | Zero `console.error`, zero `pageerror`, zero failed network requests, zero broken images, and clean `--stress-probe` pass. | Add `min-w-0`, `overflow-wrap: anywhere`, or truncation with tooltip where stress copy broke layout. |
| **Clean Architecture** | Zero iframe embeds, zero copied raw `<style>` dumps, zero duplicate UI libraries in `package.json`, and clean `scan_tokens.py` delta. | Refactor off-token CSS into repo tokens before handoff. |

For high-stakes launches or multi-page migrations, pass `.forma-ui/parity-desktop.png`, `.forma-ui/parity-mobile.png`, and `.forma-ui/prod-check/report.json` through the blind review and UX probe workflows in [review-protocols.md](review-protocols.md).
