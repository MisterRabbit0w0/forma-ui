# Design System Governance and `DESIGN.md`

Drift happens when three files disagree on the brand colour, two UI libraries sit in `package.json`, and every new agent session invents its own card radius. A `DESIGN.md` at the repo root should be the one source of truth for visual decisions, tokens, component rules and banned patterns.

Never guess tokens from memory and never silently overwrite existing guidance. Inventory first, show the conflicts, then write the file.

---

## 1. Inventory

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> \
  --out-json .forma-ui/<task>/token-audit.json \
  --out-md .forma-ui/<task>/token-audit.md
```

Read every section of the Markdown report:

| Section | Contains | What to do |
| :--- | :--- | :--- |
| **Detected stack** | Frameworks, CSS tooling, component libraries | Flag competing UI libraries (MUI + shadcn, Chakra + Ant). Pick one; mark the others `deprecated — do not expand`. |
| **Token inventory** | CSS custom properties, Tailwind `theme` / `@theme` scales, fonts, radii, spacing | Put the tokens the code actually uses into `DESIGN.md`. Don't invent ideal tokens the code ignores. |
| **Conflicting definitions** | The same token with different values; competing rules across `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `.cursorrules`, `.agents/rules/*.md` | Fill in the conflict table (§2) and let the user decide before editing any file. |
| **Hard-coded drift** | Off-token hex/rgb literals, clusters of inline `style={{…}}` | Rank the worst files for a UI refresh ([brownfield-renovation.md](brownfield-renovation.md)); no new off-token literals. |
| **Suggested `DESIGN.md` seed** | Auto-extracted skeleton | Treat as input; refine into the template below (§3). |

---

## 2. Resolving conflicts

Contradicting instructions across agent rule files, docs and CSS make agents switch styles from turn to turn.

**Rule:** never silently delete, rewrite or override conflicting docs or tokens. Show the user a table like this and get a decision on each open row:

```markdown
### Design conflicts

| Area | Source A | Source B | What the code does (`scan_tokens.py`) | Suggested resolution |
| :--- | :--- | :--- | :--- | :--- |
| Accent | `DESIGN.md` (`#2563EB`) | `src/styles/tokens.css` (`--accent: #0F766E`) | `#0F766E` in 42 components; `#2563EB` in 2 | Adopt `#0F766E`; migrate the 2 files |
| UI library | `README.md` ("Use MUI v5") | `package.json` (Radix + Tailwind + MUI) | New pages use Tailwind + Radix; MUI only in `/legacy` | Tailwind + Radix for new work; freeze MUI in `/legacy` |
| Theme | `CLAUDE.md` ("Dark mode only") | `AGENTS.md` ("Light surface") | Light default with optional dark toggle | Define both token sets in `DESIGN.md`; point both files to it |
| Radius | `.cursorrules` ("rounded-2xl cards") | `tailwind.config.ts` (`radius: 6px`) | Most surfaces use 6px | Keep 6px (`--radius-md`); remove the `.cursorrules` line |
```

### After the user signs off
1. **One file.** Write the resolved system to `DESIGN.md` at the repo root.
2. **Pointers, not copies.** In `AGENTS.md`, `CLAUDE.md`, `GEMINI.md` or `.cursorrules`, replace duplicated colour/font/spacing rules with one line:
   `Visual tokens, component rules and banned patterns live in DESIGN.md. Do not override them inline.`
3. **Name legacy exceptions.** If `/legacy` still uses an older library or palette, document the path boundary in `DESIGN.md` with `frozen — no new features` rather than pretending it isn't there.

---

## 3. `DESIGN.md` template

A useful `DESIGN.md` is 2–4 pages (roughly 150–300 lines) and reads like a specification, not a mood board: clear token names, thresholds and prohibitions. Include these eight sections:

```markdown
# DESIGN.md — <Product name>

> Source of truth for tokens, components and interaction rules.
> Last verified: YYYY-MM-DD against `<commit or token file>`.

## 1. Character
- **In one sentence:** <what the product should feel like, in concrete terms — e.g. "a dense, calm ledger: data first, chrome in thin neutral rules". Avoid "modern, clean, sleek".>
- **Surface type:** <Tool / workspace | Persuasion page | mixed — say which routes are which>
- **Hierarchy rule:** <e.g. "content and live data first; one accent, used only for the primary action and active selection">
- **Languages and scripts:** <e.g. "English + Simplified Chinese; tabular numerals in all tables and metrics">

## 2. Tokens (source: `<path/to/tokens.css>`)
### Colour roles
| Role | Token | Light | Dark | Use |
| :--- | :--- | :--- | :--- | :--- |
| Canvas | `--bg-canvas` | `#FAF9F6` | `#111214` | Page background only |
| Surface | `--bg-surface` | `#FFFFFF` | `#181A1E` | Cards, panels, drawers |
| Subtle surface | `--bg-subtle` | `#F3F2EE` | `#202328` | Table headers, secondary wells |
| Ink | `--ink-primary` | `#17181A` | `#F4F5F7` | Headings, body (≥ 7:1) |
| Muted ink | `--ink-muted` | `#575B63` | `#9CA3AF` | Metadata, helper text (≥ 4.5:1) |
| Border | `--border-subtle` | `#E4E2DC` | `#2A2E35` | 1px dividers |
| Accent | `--accent` | `#0F766E` | `#2DD4BF` | Primary action, focus ring, active nav |
| Danger | `--danger` | `#B91C1C` | `#F87171` | Destructive actions and errors only |

### Spacing, radii, layout
| Token | Value | Use |
| :--- | :--- | :--- |
| `--space-1..8` | 4, 8, 12, 16, 24, 32, 48, 64px | 4px grid; no arbitrary values |
| `--radius-sm / md / lg` | 4 / 6 / 10px | Inputs and chips / cards and buttons / modals |
| `--container-max` | 1280px | Content width cap |

## 3. Type
- **UI / display:** `<Latin stack>, <CJK stack>, system-ui, sans-serif`
- **Mono / data:** `<mono stack>, ui-monospace, monospace`
- **Weights:** 2–3 at most (400, 500, 600). Don't bold most of the body or list text.

| Role | Size / line-height | Weight | Tracking | Notes |
| :--- | :--- | :--- | :--- | :--- |
| Page title | 24px / 1.25 | 600 | -0.02em | One per view |
| Section heading | 16px / 1.35 | 600 | -0.01em | Sentence case |
| Body | 14px / 1.55 | 400 | 0 | 65–75ch line length |
| Table / control | 13px / 1.4 | 500 | 0 | `tabular-nums` |
| Label / meta | 12px / 1.35 | 500 | +0.01em | Never below 12px |

## 4. Elevation
Not every box gets a shadow.
- **0 Canvas:** `--bg-canvas`, no shadow.
- **1 Panel / card:** `--bg-surface` + 1px `--border-subtle`; no shadow in light mode unless interactive.
- **2 Sticky header:** `--bg-surface` + bottom border, `z-index: 20`.
- **3 Popover / menu / tooltip:** surface + border + light shadow, `z-index: 40`.
- **4 Modal / drawer / sheet:** scrim + surface, `z-index: 50`.
- **5 Toast / alert:** `z-index: 60`.

## 5. Components
- **Library:** `<e.g. Radix + Tailwind v4 in src/components/ui/>`
- **Frozen paths:** `<e.g. src/legacy-admin/ — no new MUI imports>`
- **Core components:** `Button` (primary / secondary / ghost / danger; min height 36px desktop, 44px mobile), `Input`, `Select`, `DataTable`, `Dialog`, `Drawer`, `Toast`, `Badge`.
- Never rebuild buttons, dialogs or dropdowns from raw `<div>`s.

## 6. States and interaction
- Every interactive surface covers the eight states: default, hover/active/focus-visible, loading, empty with an action, error with cause and retry, partial, disabled with a reason, destructive with proportional friction.
- Focus ring: `2px solid var(--accent)`, 2px offset, `:focus-visible` only.
- Respect `prefers-reduced-motion: reduce` (cross-fade, no movement).

## 7. Banned patterns
- Gradient-clipped headline text (`background-clip: text`).
- Cards inside bordered cards.
- Pill labels above every heading; four or more identical coloured status pills in one view.
- Coloured left-border callouts; pastel circular icon tiles.
- Marketing hero banners inside logged-in views.
- Hard-coded hex/rgb values outside `<path/to/tokens.css>`.

## 8. Before merging UI changes
1. `python3 <skill>/scripts/scan_tokens.py .` shows no new competing UI library and no new off-token colours in touched files.
2. `node <skill>/scripts/inspect_page.mjs <url> --size desktop,mobile --stress-probe` shows no errors, no horizontal overflow, no contrast failures and no lint blockers.
```

---

## 4. Keeping it from drifting

1. **One owner for tokens.** In multi-page work or parallel agents, only one pass edits `DESIGN.md` and root token files (`tokens.css`, `tailwind.config.*`). Page-level work treats tokens as read-only ([multipage-and-component-polish.md](multipage-and-component-polish.md)).
2. **Map it or add it.** If a page needs a new shade, badge variant or spacing step, map it to an existing token or add it to the token file and `DESIGN.md` with its use. No one-off hex values in components.
3. **Don't make it worse.** In an existing codebase with drift, measure per touched file instead of demanding a global rewrite: each change keeps or lowers the hard-coded colour and inline-style count in the files it modifies (`scan_tokens.py`).
4. **Reconcile at milestones.** After a major feature or UI refresh ships, re-run `scan_tokens.py`, add new components to §5 and update `Last verified`, so the file doesn't go stale.
