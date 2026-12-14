# Web Implementation Layer

Read this file for every non-small web task (HTML/CSS, React/Vue/Svelte/Astro, Electron/Tauri webviews). [SKILL.md](../../SKILL.md) holds the platform-neutral judgment; this file states how each rule lands in the browser. Sizes here are CSS px.

---

## 1. Target viewports & first-screen framing

- **Viewport aliases**: `desktop` `1440×900`, laptop `1280×720` (16:9), `tablet` `768×1024`, `mobile`/`phone` `390×844`; any `WxH[@dprx][:desktop|:mobile]` works (a short side ≤ 520px is emulated as a touch phone unless you append `:desktop`). Check the product's actual targets: single-device apps check only that device; responsive web checks primary + opposite viewport (e.g. `--size 1280x720,mobile` or default `desktop,mobile`; add `1280x720` or `tablet` when multi-column/dense layouts carry risk).
- **Narrowest supported size is `390px`**, desktop-first web tools included: every table stays usable — stacked label/value rows, or a horizontal scroller with a sticky first column and a visible cue — side panels stack below, navigation collapses, and no row action or column clips.
- **Fold framing**: on desktop (`1440×900`) and laptop (`1280×720`) single-screen views, eliminate accidental `10–80px` vertical spills and never slice a primary heading or CTA across the fold; on narrow mobile (`390×844`), allow natural vertical scroll (`3–4+` complete rows above fold) instead of cramming all rows into `100vh`.
- **Persuasion stages** span `100vw` edge to edge; set `html, body { overflow-x: clip }` so off-canvas drawers never add horizontal scroll.
- **Image-led catalog grids**: 6–12 items scan within 2–3 desktop screens — 3 columns at ≥ 1280px, every card carrying its own distinct image; a featured item truly spans its row (`grid-column: span 2`). In mixed portrait/landscape grids, top-align borderless figure cells (`align-items: start`).
- **Touch targets**: mobile action buttons and controls `≥ 36px` tall (`36–40px` on dense inspection views); mobile inputs `≥ 16px` font so iOS Safari does not auto-zoom.

## 2. Type, wrapping & CSS craft

- **Tabular numbers**: `font-variant-numeric: tabular-nums` (or a mono family) on numbers, codes, IDs, prices, and telemetry so columns align.
- **Headings**: `text-wrap: balance` on headings; `text-wrap: pretty` on body; break CJK display headlines only at phrase boundaries (explicit `<br>` or keep-together `inline-block` spans per phrase) so no heading ends on a short last line (< ⅓ of the longest). Protect number+unit pairs and 2-char CJK compounds with `white-space: nowrap`.
- **CJK font stacks**: never leave Chinese labels or prose to a bare `monospace` stack (CJK is already full-width, so it silently falls back to whatever system face). Either name an explicit CJK partner (`"SF Mono", Menlo, "PingFang SC", "Noto Sans SC", monospace`) or use a CJK-aligned mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC) when the whole surface commits to a mono voice. Sans partners: `"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC"`; serif: `"Songti SC", "STSong", "Noto Serif CJK SC"`.
- **Footers**: omit `<footer>` completely on workspaces, consoles, single-flow apps, and any page lacking real cross-page navigation or required legal links — never write linkless explanatory footers repeating specs, counts, legends, or rules.
- **Banned decoration**: decorative `border-left` strips (`border-l-4`), one-hue tinted status boxes, 4-sided bordered white card boxes around text-led browse items.
- **Brand tokens**: in existing codebases keep `--brand-*` custom properties and the repo's CSS approach (Tailwind, CSS modules, plain CSS); anchor contrast on light canvases with a solid `--brand-primary` header/band and keep `--brand-accent` on focal conversion CTAs and scarcity cues.

## 3. Icons, media & asset delivery

- **SVG icons**: reuse installed repo icon packages/sprites first; otherwise fetch authentic open-source designer SVGs via `<skill>/scripts/fetch_assets.mjs icons` (inline `<symbol>` sprite, local `.svg`, or verified HTTPS `mask-image` with `currentColor`) or use crisp typographic marks (`→ ↗ ×`) — **never** hand-draw complex multi-path `<svg>` icons. Commands: [craft-and-direction.md](../craft-and-direction.md) §3.
- **Photography & textures**: repo assets, host `image-generator` (locking one shared material/geometry/lighting descriptor across multi-angle shots), or `<skill>/scripts/fetch_assets.mjs media` (`--sheet` visual contact sheet across open museums/archives/CC0 textures).
- **Two delivery modes**: cache locally (`fetch_assets.mjs get --mode local`) when offline delivery or resizing/post-processing is needed; **direct remote HTTPS referencing** (`fetch_assets.mjs get --mode remote` or verified font/icon CDNs) is equally valid for online pages and single-file HTML deliverables once verified hotlink-safe (`HTTP 200`) and `brokenImages: 0` in Chrome. Never guess URLs from memory or ship `picsum.photos` / `placehold.co` / `source.unsplash.com`. Details: [craft-and-direction.md](../craft-and-direction.md) §4.
- **Code-drawn protagonists and spots** use inline SVG, CSS, or `<canvas>`; pull colors from `currentColor` / `var(--…)` so themes and dark mode follow.

## 4. Motion & optional primitives

Default to **native CSS transitions + tone-matched `cubic-bezier`** (exits 30–40% faster than enters; animate `transform`/`opacity`/`clip-path`, never layout properties). Shared-element transitions use native View Transitions (`document.startViewTransition`, feature-detected) or the mechanism the codebase already ships (Motion `layoutId`, Astro `transition:name`, router view-transition options) — recipe and gotchas in [mechanisms-and-verify.md](../mechanisms-and-verify.md) §1.

Reach for zero-dependency code in [primitives/](../../primitives/) **only when the interaction actually needs it** — never copy primitives into a page just to use them:

| Mechanic | File | Use only when |
| --- | --- | --- |
| Spring & drag physics | [physics.js](../../primitives/physics.js) | Velocity-handoff drag/flick, magnetic snap, or sliding active indicator (`attachTactileLens`, `attachDragSpring`, `stepSpring`) |
| Spring curves & reduced motion | [motion.css](../../primitives/motion.css) | CSS `linear()` 2nd-order spring curves (`crisp` / `balanced` / `bouncy`), `.f-intent-zone` reveal, and respectful `prefers-reduced-motion` |
| Desktop hover submenus | [safe-triangle.js](../../primitives/safe-triangle.js) | Multi-level desktop menus needing open delay (`110ms`), close delay (`220ms`), and geometric Safe Triangle diagonal forgiveness |
| Intent zones & theme ripple | [intent.js](../../primitives/intent.js) | Scroll/hover/focus-revealed secondary row actions (`initIntentZones`) or click-origin View Transition switcher (`createThemeController`) |

Hover-only row actions must also reveal on `:focus-within` and stay directly accessible on `@media (hover: none)`.

## 5. Real-Chrome verification (`check_visual.mjs`)

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "menu: click #menu-trigger; expect #menu" \
  --steps "closed: key Escape; expect !#menu" \
  --steps "@desktop row-hover: hover #row-1; expect #row-1 .row-actions" \
  --out .forma-ui/shots
```

Every viewport loads in its own fresh browser context and runs every `--steps` chain (or only the viewports an `@mobile` / `@desktop` / `@1280x720` prefix selects; `hover` is N/A on touch viewports). One chain = one audited state: actions check that their target is really operable, `expect <selector>` / `expect !<selector>` assert what must or must not be visible, and the full visual audit runs at the end of the chain — split a flow into several chains to audit its middle states. Only asserted outcomes count as verified. Exit `0` = every applicable check passed, `2` = a check failed (`report.json` written), `1` = bad arguments, configuration, or a checker fault (no report to trust).

Clear every reported defect and `[ADVISORY]` before delivery: console/page errors, failed documents, stylesheets, scripts, or images, broken images (across every view/gallery, not just screen 1), horizontal overflow (and a phone layout that ignores the viewport width), occluded/overlapping controls, webfont load failures, unreadable contrast, accidental 100vh spills, fold-sliced headings/CTAs, CJK orphan tails, excessive boxed/pill density, `Escape` dropping focus to `<body>`, and AI-slop advisories: linkless explanatory footers, long or mixed-type `·` chains, CJK in bare monospace stacks, kickers, `border-left` strips, boxed right-column split heroes, unbalanced heading wraps or CJK words split across heading lines, clipped table cells/row actions, card-in-card nesting, flat text-only tiles standing in for imagery, orphan option-grid cells, grid holes, empty first-screen bands, small reading or control text, and bottom bars covering content. On multi-view apps, chain `--steps` across every view mode, filter toggle, detail overlay/lightbox (`ArrowRight`, `Escape`), and back-navigation state/scroll round-trip, asserting each with `expect`. Full flag reference and the multi-view checklist: [mechanisms-and-verify.md](../mechanisms-and-verify.md) §3.
