# Design System Governance & Canonical `DESIGN.md`

Design drift happens when three files disagree on brand hex codes, two UI libraries coexist in `package.json`, and every new agent session invents fresh card radii and spacing. `DESIGN.md` at the repository root is the single source of truth for visual decisions, tokens, component grammar, and anti-slop bans.

Never guess tokens from memory and never silently overwrite existing design guidance. Inventory first, surface conflicts transparently, then publish the canonical contract.

---

## 1. Discovery & Token Inventory Workflow

Run `scan_tokens.py` across the repository to establish ground truth from code and docs simultaneously:

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> \
  --out-json .forma-ui/token-audit.json \
  --out-md .forma-ui/token-audit.md
```

Inspect every section of `.forma-ui/token-audit.md`:

| Audit Section | What It Extracts | Governance Action |
| :--- | :--- | :--- |
| **Detected Stack** | Frameworks, CSS tooling, component libraries (`package.json`) | Flag competing UI libraries (e.g., MUI + Radix/shadcn, Chakra + Ant Design). Lock one primary library and mark legacy ones `deprecated — do not expand`. |
| **Token Inventory** | CSS custom properties (`--*`), Tailwind `theme` / `@theme` scales, fonts, radii, spacing | Promote real production tokens directly into `DESIGN.md`; do not invent idealized tokens that code ignores. |
| **Conflicting Definitions** | Same `--token` defined with different values across stylesheets; competing rules across `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `.cursorrules`, `.agents/rules/*.md` | Populate the Conflict Resolution Matrix (Section 2) and ask the user to arbitrate before overwriting any file. |
| **Hardcoded Drift Hotspots** | Off-token hex/rgb/rgba literals and inline `style={{...}}` concentrations | Rank top files for Track A cleanup ([brownfield-renovation.md](brownfield-renovation.md)); ban new off-token literals in PRs. |
| **Recommended `DESIGN.md` Seed** | Auto-extracted starting skeleton | Use as factual input; refine into the full Canonical Blueprint (Section 3). |

---

## 2. Conflict Resolution Matrix (Transparent Arbitration)

Competing instructions across `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `DESIGN.md`, `README.md`, and live CSS cause agents to oscillate between styles across turns.

**Hard Rule:** Never silently delete, rewrite, or override conflicting documentation or tokens. Present this matrix to the user first and get explicit sign-off on every unresolved conflict:

```markdown
### Design Governance Conflict Matrix

| Domain | Source A (Location & Value) | Source B (Location & Value) | Code Reality (`scan_tokens.py`) | Recommended Resolution |
| :--- | :--- | :--- | :--- | :--- |
| Primary Accent | `DESIGN.md` (`#2563EB`) | `src/styles/tokens.css` (`--accent: #0F766E`) | `#0F766E` used in 42 components; `#2563EB` in 2 | Adopt `#0F766E` in `DESIGN.md`; migrate 2 legacy files |
| UI Library | `README.md` ("Use MUI v5") | `package.json` (Radix + Tailwind + MUI) | New pages use Tailwind + Radix; MUI only in `/legacy` | Lock Tailwind + Radix for new work; freeze MUI in `/legacy` |
| Theme Polarity | `CLAUDE.md` ("Dark mode only") | `AGENTS.md` ("Light editorial surface") | App ships light default + optional dark toggle | Define both token sets in `DESIGN.md`; link `CLAUDE.md`/`AGENTS.md` to `DESIGN.md` |
| Corner Radius | `.cursorrules` ("rounded-2xl cards") | `tailwind.config.ts` (`radius: 6px`) | 88% of surfaces use `6px` | Lock `6px` default (`--radius-md`); remove conflicting line in `.cursorrules` |
```

### Safe Consolidation Protocol (After User Sign-Off)
1. **Establish one canonical file:** Write the resolved system to `DESIGN.md` at the repo root.
2. **Replace duplicates with pointers, never shadow copies:** In `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, or `.cursorrules`, replace duplicated color/font/spacing rules with a single pointer:
   `Visual tokens, component rules, and anti-slop bans live exclusively in DESIGN.md. Do not override them inline.`
3. **Quarantine legacy exceptions explicitly:** If `/legacy` still runs an older library or palette, document the exact path boundary in `DESIGN.md` with a `freeze — no new features` notice instead of pretending it does not exist.

---

## 3. Canonical `DESIGN.md` Blueprint

A useful `DESIGN.md` fits on 2–4 crisp pages (~150–300 lines), reads like a specification rather than a mood board, and gives both humans and agents unambiguous token names, thresholds, and prohibitions.

Include all **8 mandatory sections**:

```markdown
# DESIGN.md — <Product Name>

> Single source of truth for UI craft, tokens, and interaction grammar.
> Last verified: YYYY-MM-DD against `<commit-or-token-file>`.

## 1. Brand North Star
- **Physical / Material Reference:** <Concrete visual system, e.g., "Anodized precision instrument panel on warm alabaster paper" — zero generic adjectives like "modern, clean, sleek">
- **Product Archetype:** <Object-led Workspace | Editorial Launch | Commerce Atelier | Developer Console>
- **Visual Hierarchy Rule:** <e.g., "Content and live data first; chrome recedes to 1px neutral hairlines; one primary accent reserved strictly for primary CTA and active selection">
- **Language & Script Support:** <e.g., "English + Simplified Chinese; tabular numerals on all metrics and table columns">

## 2. Token Tables (Source: `<path/to/tokens.css>`)
### Color Roles
| Role | Token | Light | Dark | Allowed Usage |
| :--- | :--- | :--- | :--- | :--- |
| Canvas Ground | `--bg-canvas` | `#FAF9F6` | `#111214` | Page background only |
| Elevated Surface | `--bg-surface` | `#FFFFFF` | `#181A1E` | Cards, panels, drawers |
| Subtle Surface | `--bg-subtle` | `#F3F2EE` | `#202328` | Table headers, secondary wells |
| Primary Ink | `--ink-primary` | `#17181A` | `#F4F5F7` | Headings, body copy (>= 7:1) |
| Secondary Ink | `--ink-muted` | `#575B63` | `#9CA3AF` | Metadata, helper text (>= 4.5:1) |
| Hairline Border | `--border-subtle` | `#E4E2DC` | `#2A2E35` | 1px structural dividers |
| Primary Accent | `--accent` | `#0F766E` | `#2DD4BF` | Primary CTA, focus ring, active nav |
| Danger | `--danger` | `#B91C1C` | `#F87171` | Destructive actions & errors only |

### Spacing, Radii & Layout
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-1..8` | `4, 8, 12, 16, 24, 32, 48, 64px` | 4px base grid; no arbitrary pixel drift |
| `--radius-sm / md / lg` | `4px / 6px / 10px` | Inputs & chips / Cards & buttons / Modals |
| `--container-max` | `1280px` | Standard workspace content cap |

## 3. Typography Scale
- **Display / UI Sans:** `<Latin stack>, <CJK stack>, system-ui, sans-serif`
- **Monospace / Data:** `<Mono stack>, ui-monospace, monospace`
- **Weight Ceiling:** Use at most 2–3 weights (`400`, `500`, `600`). Never bold >45% of body/list copy.
| Role | Size / Line-Height | Weight | Tracking | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Page Title | `24px / 1.25` | `600` | `-0.02em` | 1 per view |
| Section Heading | `16px / 1.35` | `600` | `-0.01em` | Sentence case |
| Body | `14px / 1.55` | `400` | `0` | Max line width `65ch–75ch` |
| Table / UI Control | `13px / 1.4` | `500` | `0` | `font-variant-numeric: tabular-nums` |
| Micro Label / Meta | `12px / 1.35` | `500` | `+0.01em` | Hard floor: never `< 12px` |

## 4. Surface Elevation Ladder
Define explicit z-layer and surface contrast rules (never stack drop shadows on every box):
- **Level 0 (Canvas):** `--bg-canvas`, no shadow.
- **Level 1 (Panel / Card):** `--bg-surface` + `1px solid var(--border-subtle)`, zero shadow in light mode unless interactive.
- **Level 2 (Sticky Chrome / Header):** `--bg-surface` + bottom hairline + `z-index: 20`.
- **Level 3 (Popover / Dropdown / Tooltip):** `--bg-surface` + crisp border + subtle shadow + `z-index: 40`.
- **Level 4 (Modal / Drawer / Sheet):** Backdrop scrim + `--bg-surface` + `z-index: 50`.
- **Level 5 (Toast / Alert):** `z-index: 60`.

## 5. Component Primitives & Ownership
- **Authoritative UI Library:** `<e.g., Radix Primitives + Tailwind v4 under src/components/ui/>`
- **Frozen Legacy Paths:** `<e.g., src/legacy-admin/ — do not add new MUI imports>`
- **Primary Primitives:** `Button` (primary/secondary/ghost/danger, min height 36px desktop / 44px mobile), `Input`, `Select`, `DataTable`, `Dialog`, `Drawer`, `Toast`, `Badge`.
- **Rule:** Never re-implement buttons, dialogs, or dropdowns with raw `<div>` elements.

## 6. State & Interaction Grammar
- Every interactive surface implements the 8-state contract (Default, Interactive hover/active/focus-visible, Loading skeleton/inline spinner, Empty with action, Error with cause + retry, Partial/Degraded, Disabled with reason, Destructive with proportional friction).
- Focus ring: `2px solid var(--accent)` with `2px` offset via `:focus-visible` only.
- Reduced motion: honor `prefers-reduced-motion: reduce` (cross-fade, zero spatial travel).

## 7. Forbidden Patterns (Anti-Slop Rules)
- No indigo/violet gradient-clip headlines (`background-clip: text`).
- No nested cards-in-cards (depth >= 2 bordered containers).
- No eyebrow pill badges above every heading or >= 4 identical colored status pills per view.
- No decorative 4px colored left-border callout strips or pastel circular icon tiles.
- No marketing hero banners inside logged-in workspace views.
- No arbitrary hardcoded hex/rgb values outside `<path/to/tokens.css>`.

## 8. Verification Gate
Before merging UI changes:
1. `python3 <skill>/scripts/scan_tokens.py .` reports zero new competing UI libraries and zero unapproved hardcoded color drift in touched files.
2. `node <skill>/scripts/inspect_page.mjs <url> --size desktop,mobile --stress-probe` passes with zero errors, zero horizontal overflow, zero WCAG contrast failures, and zero anti-slop lint blockers.
```

---

## 4. Multi-Page Governance & Drift Prevention Rules

Once `DESIGN.md` is live, prevent entropy across multi-page builds, parallel contributors, and future iterations:

1. **Single-Owner Token Lock:** During multi-page rollouts or parallel subagent execution, only **one** designated pass edits `DESIGN.md` and root token files (`tokens.css`, `tailwind.config.*`). Page-level workers are strictly read-only on tokens (see [multipage-and-component-polish.md](multipage-and-component-polish.md)).
2. **Promote-or-Prune Rule:** If a page needs a new surface shade, badge variant, or spacing step, either (a) map it back to an existing token, or (b) add it cleanly to the token file and `DESIGN.md` with documented usage. Never leave a one-off magic hex inside a page component.
3. **Delta Drift Budget:** On brownfield codebases with pre-existing drift, measure drift per touched file rather than demanding a global rewrite: every PR must reduce or hold constant the hardcoded color and inline-style count in modified files (`scan_tokens.py`).
4. **Quarterly / Milestone Reconciliation:** Whenever a major feature or Track A refresh ships, re-run `scan_tokens.py`, reconcile any new component primitives into Section 5 of `DESIGN.md`, and update the `Last verified` header so the document never decays into stale shelfware.
