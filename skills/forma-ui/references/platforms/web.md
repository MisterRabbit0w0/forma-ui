# Web

Read this file for every non-small web task (HTML/CSS, React/Vue/Svelte/Astro, Electron/Tauri webviews). It says how the rules in [SKILL.md](../../SKILL.md) apply in the browser. Sizes are CSS px.

---

## 1. Viewports and first screen

- **Viewports.** `desktop` `1440×900`, laptop `1280×720`, `tablet` `768×1024`, `mobile`/`phone` `390×844`, or any `WxH[@dprx][:desktop|:mobile]`. Check the product's actual targets. A single-device app checks only that device. Responsive web checks the primary and opposite viewports (default `desktop,mobile`). Add `1280x720` or `tablet` for multi-column or dense layouts.
- **The narrowest supported size is `390px`**, including for desktop-first web tools. Tables become stacked label/value rows, or a horizontal scroller with a sticky first column and a visible cue. Side panels stack below, navigation collapses, and no row action or column clips.
- **Fold.** On `1440×900` and `1280×720` single-screen views, remove accidental `10–80px` vertical spills and keep headings and primary actions whole. On `390×844`, let the page scroll with `3–4+` complete rows above the fold.
- **Full-bleed heroes** span `100vw`. Set `html, body { overflow-x: clip }` so off-canvas drawers add no horizontal scroll.
- **Image-led grids.** 6–12 items scan within 2–3 desktop screens: 3 columns at ≥ 1280px, every card with its own image, a featured item on `grid-column: span 2`. In mixed portrait and landscape grids, top-align borderless figures (`align-items: start`).
- **Touch targets.** Mobile controls are `≥ 36px` tall (`36–40px` on dense views). Mobile inputs use `≥ 16px` type so iOS Safari does not zoom.

## 2. Type, wrapping, and CSS

- **Numbers.** Use `font-variant-numeric: tabular-nums` or a mono family for numbers, codes, IDs, prices, and telemetry.
- **Wrapping.** `text-wrap: balance` on headings, `text-wrap: pretty` on body. Break CJK display headlines at phrase boundaries (explicit `<br>` or one `inline-block` span per phrase), so the last line is at least ⅓ of the longest. Keep number and unit pairs and 2-character CJK words together with `white-space: nowrap`.
- **CJK font stacks.** Bare `monospace` drops Chinese text onto an uncontrolled system font. Name a CJK partner (`"SF Mono", Menlo, "PingFang SC", "Noto Sans SC", monospace`) or use a mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC). Sans partners: `"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC"`. Serif partners: `"Songti SC", "STSong", "Noto Serif CJK SC"`.
- **Reading width.** Cap running text at about `40ic` for CJK or `65ch` for Latin. Set `max-width` on the text itself, so it follows that text's font size. Tables, media, and canvases can run wider.
- **Line height.** Use unitless values so line height scales with the type. If a tight heading sits in an `overflow: hidden` box, check that descenders (`g`, `y`, `p`) are not cut.
- **Mixed CJK and Latin.** Set `text-autospace: normal` on the root and `no-autospace` on code.
- **Inline code.** Start at `0.875em` and compare it with the surrounding text at real size.
- **Font loading.** Use `font-display: swap` with a fallback `@font-face` tuned by `size-adjust`, `ascent-override`, and `descent-override`, so the swap does not rewrap text. Do not ship a whole CJK font file: subset it for fixed copy, or split it by `unicode-range` for changing content. Give a lone CJK glyph on a Latin page (such as a `中` language switch) a system font.
- **Footers.** Omit `<footer>` on workspaces, consoles, single-flow apps, and pages without real cross-page navigation or required legal links.
- **Banned decoration.** `border-left` strips (`border-l-4`), tinted status boxes, and bordered white cards around text-led browse items.
- **Brand tokens.** In existing codebases, keep the `--brand-*` properties and the repo's CSS approach. On light canvases, use a solid `--brand-primary` header or band, and keep `--brand-accent` on conversion actions and scarcity cues.

## 3. Icons and media

- **Icons.** Use the repo's icon package or sprite first. Otherwise fetch open-source SVGs with `<skill>/scripts/fetch_assets.mjs icons` (inline `<symbol>` sprite, local `.svg`, or HTTPS `mask-image` with `currentColor`), or use typographic marks (`→ ↗ ×`). **Never** hand-draw multi-path `<svg>` icons. Commands: [craft-and-direction.md](../craft-and-direction.md) §3.
- **Photos and textures.** Repo assets, host image generation (one shared material, geometry, and lighting description across shots), or `<skill>/scripts/fetch_assets.mjs media` (`--sheet` makes a contact sheet).
- **Delivery.** Cache locally (`fetch_assets.mjs get --mode local`) for offline delivery or resizing. Use direct HTTPS URLs (`fetch_assets.mjs get --mode remote`, or font and icon CDNs) for online pages and single-file HTML, after checking `HTTP 200` and `brokenImages: 0` in Chrome. Do not guess URLs or use `picsum.photos` / `placehold.co` / `source.unsplash.com`. Details: [craft-and-direction.md](../craft-and-direction.md) §4.
- **Code-drawn visuals** use inline SVG, CSS, or `<canvas>`, with colors from `currentColor` or `var(--…)` so themes and dark mode follow.

## 4. Motion, primitives, and opt-in styles

Use **native CSS transitions** with a `cubic-bezier` that fits the tone. Exits run 30–40% faster than entrances. Animate `transform`, `opacity`, and `clip-path`, not layout properties. Shared-element transitions use View Transitions (`document.startViewTransition`, feature-detected) or what the codebase already ships (Motion `layoutId`, Astro `transition:name`, router view-transition options). Code: [mechanisms-and-verify.md](../mechanisms-and-verify.md) §1.

Interaction mechanics, material finishes, and visual styles are strictly isolated under [assets/](../../assets/). Use a file from [assets/primitives/](../../assets/primitives/) **only when the interface needs it**. None of these files hardcode a palette, font family, or corner radius:

| Category | File | Use for |
| --- | --- | --- |
| Spring and drag | [physics.js](../../assets/primitives/physics.js) | Drag and flick with velocity handoff, magnetic snap, or a sliding active indicator (`attachTactileLens`, `attachDragSpring`, `stepSpring`) |
| Spring curves and reduced motion | [motion.css](../../assets/primitives/motion.css) | CSS `linear()` underdamped spring curves (`crisp` / `balanced` / `bouncy`), `.f-intent-zone` reveal, and `prefers-reduced-motion` |
| Desktop hover submenus | [safe-triangle.js](../../assets/primitives/safe-triangle.js) | Multi-level menus with a `110ms` open delay, a `220ms` close delay, and a Safe Triangle that keeps the submenu open during diagonal moves |
| Revealed actions and theme switch | [intent.js](../../assets/primitives/intent.js) | Row actions revealed on scroll, hover, or focus (`initIntentZones`), or a theme switch that spreads from the click (`createThemeController`) |
| Liquid glass finish | [glass.css](../../assets/primitives/glass.css) + [glass.js](../../assets/primitives/glass.js) | Style-agnostic translucent glass (`.f-glass`, `.f-glass-overlay`, `.f-glass-lens`) derived from host `--surface`/`--ink`/`--accent` tokens, plus pointer-tracked glint (`attachGlassGlint`) |
| Fluted architectural glass | [fluted-glass.css](../../assets/primitives/fluted-glass.css) + [fluted-glass.js](../../assets/primitives/fluted-glass.js) | Vertical or horizontal ribbed glass (`.f-fluted`, `.f-fluted-overlay`) and optional SVG displacement filter (`mountFlutedFilter`) |
| Surface grain | [grain.css](../../assets/primitives/grain.css) | Monochrome procedural paper or film grain overlay (`.f-grain`, `.f-grain-fixed`) with zero JS and zero hue cast |
| Hand-inked watercolor SVG | [ink-wash.js](../../assets/primitives/ink-wash.js) | Procedural wet-paper watercolor filters (`mountWatercolorFilters`), tapered dip-pen dividers (`handRuledLinePath`), brushed bars (`renderWatercolorBar`), and tally stems (`dipPenStemPath`) for any pigment palette |

Visual style presets live separately in [assets/styles/](../../assets/styles/) (`paper.css`, `prussian.css` + [prussian.md](../../assets/styles/prussian.md), `brick.css`, `night.css`, `cobalt.css`). Each defines only `[data-style="..."]` tokens and canvas texture, with zero layout or motion rules. Treat them as optional starters under the Style gate, never as defaults.

Hover-only row actions also appear on `:focus-within` and stay visible on `@media (hover: none)`.

## 5. Real-Chrome verification (`check_visual.mjs`)

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "menu: click #menu-trigger; expect #menu" \
  --steps "closed: key Escape; expect !#menu" \
  --steps "@desktop row-hover: hover #row-1; expect #row-1 .row-actions" \
  --out .forma-ui/shots
```

Add `--surface landing` for persuasion, product, and pricing pages, or `--surface article` for long-form reading. Omit it for other page types.

Each viewport loads in its own browser context and runs every `--steps` chain, or only the viewports that an `@mobile` / `@desktop` / `@1280x720` prefix selects. `hover` is N/A on touch viewports. One chain audits one state, at its end, so split a flow into several chains to audit the states in between. `expect <selector>` and `expect !<selector>` assert what must and must not be visible. Exit `0`: every applicable check passed. `2`: a check failed and `report.json` was written. `1`: bad arguments, bad configuration, or a checker fault.

Clear every defect and `[ADVISORY]` before delivery. The full list, flag reference, and multi-view checklist are in [mechanisms-and-verify.md](../mechanisms-and-verify.md) §3. On multi-view apps, chain `--steps` across every view mode, filter, detail overlay, lightbox (`ArrowRight`, `Escape`), and back-navigation, and assert each with `expect`.
