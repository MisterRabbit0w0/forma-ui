# Composable Primitives Reference

Every rule in Forma UI is **OR-composable**. Combine only the primitives that belong together for the specific interface you are building.

---

## 1. Typography: Geist OR Maple Mono CN

| Mode | Attribute | Best fit | Avoid when |
| --- | --- | --- | --- |
| **Geist (default)** | `data-type="geist"` | Web apps, dense tools, multi-column layouts, mixed UI controls | — |
| **Maple Mono CN** | `data-type="maple"` | Personal sites, developer notebooks, CLI/API consoles, calm low-density reading interfaces with tabular metrics | Dense multi-column tables (monospace adds ~18–25% horizontal width) or oversized poster display headlines |
| **Paired (recommended hybrid)** | `data-type="geist"` + `--font-mono` | Almost any developer product: Geist carries UI hierarchy and body text; Maple Mono CN carries commands, specs, timestamps, and code | — |

Baseline hierarchy:
- **Title**: `18px`, weight `600` or `700`, `#181818` (or OKLCH `--ink`)
- **Body / UI**: `16px` or `14px`, weight `400` or `500`, secondary copy `#6A6A6A` (or `--ink-muted`)
- **Spacing**: every margin, padding, and gap is a multiple of `4px`, using **1.5× generous whitespace** over typical dense layouts.
- **Radii**: `8px` (`--r-sm`) for compact controls, `16px` (`--r-md`) for inputs/blocks, `24–28px` (`--r-lg` / `--r-overlay`) for floating menus/popovers, `32–40px` (`--r-xl` / `--r-2xl`) for large sheets, `999px` (`--r-pill`) for tactile pills.

---

## 2. Color & Surface (OR)

**90 / 10 discipline**: 90% of viewport area stays neutral (black, white, grey, or subtly tinted OKLCH neutral); at most 10% carries a single accent color for the primary action, active lens, or key datum. No decorative gradients, neon glows, or stacked card shadows.

| Axis | Option A | Option B |
| --- | --- | --- |
| **Neutral ground** | `data-palette="neutral"` — Apple pure white `#FFFFFF`, subtle `#F5F5F7`, ink `#181818`, muted `#6A6A6A` | `data-palette="warm"` — OKLCH Warm Paper `oklch(0.980 0.006 75)` in light, Obsidian Night `oklch(0.165 0.022 296)` in dark |
| **Surface finish** | `data-surface="matte"` — crisp flat surfaces with hairline `1px` inset rings | `data-surface="glass"` — Liquid Glass optical layering: top specular lip (`inset 0 1px 0`), subtle bottom accent caustic (`inset 0 -1px 0`), Fresnel inner rim, dual ambient + contact shadow, `backdrop-filter`, and pointer-tracked glint |
| **Single 10% accent** | Set `data-accent="sakura | cobalt | jade | amber | ink"` | Or override `--accent-h`, `--accent-c`, `--accent-l` directly in OKLCH |

Liquid Glass usage reference: [liquidglass.onemorethink.dev/docs](https://liquidglass.onemorethink.dev/docs) (interaction verbs: **Press** swell/squish, **Travel** refracting lens, **Drag** velocity-handoff track, **Hold** frosted rim bending background light).

---

## 3. Icons: Reicon Spec

Reference: [reicon.dev/docs](https://reicon.dev/docs) (`reicon`, `reicon-react`, `reicon-vue`, `reicon-mcp`).

- Outer box: `24px × 24px` transparent flex container (`.f-icon`)
- Inner SVG glyph: `18px × 18px`
- Stroke: `1.5px`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `fill="none"` (use solid fill only for explicit filled state accents)
- Never mix Emoji or mismatched 2px rounded icon packs alongside Reicon 1.5px geometry.

---

## 4. Interaction & Desktop Multi-Level Menus

### Intent-revealed controls (`intent.js` + `motion.css`)
Wrap an interactive row or region in `.f-intent-zone` and mark secondary actions with `.f-intent-target`. At rest the interface stays calm and uncluttered; hovering, keyboard focusing (`:focus-within`), or approaching via scroll (`data-intent-scroll`) reveals the actions smoothly. On touch devices (`@media (hover: none)`), controls remain accessible without hover.

### Desktop multi-level menu (`safe-triangle.js`)
Always pair all three mechanisms on desktop hover menus:
1. **Open delay** (`110ms`) — avoids accidental flashes when passing across the trigger.
2. **Close delay** (`220ms`) — forgives tiny cursor exits.
3. **Safe Triangle** — connects the pointer's entry coordinate to the top and bottom outer corners of submenu B. While the pointer moves inside that triangle toward B, switching to sibling parent rows along the diagonal is deferred.

### Physics profiles (`physics.js` + `motion.css`)
- `data-motion="crisp"` (`ω=24, ζ=0.88`) — high-frequency tools and forms
- `data-motion="spica"` (`ω=19, ζ=0.62`) — balanced lively personal products and docks
- `data-motion="jelly"` (`ω=18, ζ=0.44`, `pressSquish=0.085`) — playful tactile surfaces
