---
name: forma-motion
description: >-
  Craft tactile, zero-accident interface motion and continuous one-take scroll
  choreography interlocked with editorial atmosphere — GSAP 3 + ScrollTrigger +
  Lenis multi-plane parallax, WebGL2 optical light motion, CSS exponential
  deceleration first, velocity-preserving springs strictly for drags/throws and
  tactile detents, and live headless Chrome runtime motion accident inspection
  (`--audit`, `--scroll-film`, `--action`, `--timeline`). Use when designing,
  implementing, or auditing UI transitions, overlays, drawers, tabs, accordions,
  scroll-driven editorial stages, or frame-by-frame motion QA (为界面设计零事故
  触感微交互、GSAP+ScrollTrigger+Lenis 多层视差与一镜到底可逆滚动编排、WebGL2
  光学氛围动效、CSS 指数减速曲线、弹层状态机，以及使用真实无头 Chrome 进行运行时
  动效事故巡检与逐帧审查). Do not trigger for pure backend logic, non-visual
  refactors, or static layout work with no interactive motion scope.
metadata:
  version: "3.0.0"
  standalone: true
  compatibility: "Node.js 22+ (zero npm dependencies); optional local Chrome/Chromium for runtime --audit and --scroll-film inspection."
---

# Forma Motion (v3.0)

Interface motion is the **physical weight of a page's real material world** — never an isolated animation showcase. Every millisecond must either **confirm input on Frame 1**, **preserve spatial continuity across real editorial or product surfaces**, or **keep focus, scroll, and reversibility unbroken under rapid real-world interaction**.

`forma-motion` is 100% standalone. It bundles a zero-dependency runtime **Motion Accident Inspector & Reversible Scroll-Film Capturer** ([scripts/motion_check.mjs](scripts/motion_check.mjs)) and an optional zero-dependency spring/FLIP helper ([assets/forma-spring.js](assets/forma-spring.js)).

---

## Never Motion in a Visual Vacuum (v3.0 Interlock Rule)

1. **Motion Serves Real Atmosphere, Typography & Product Craft**: Never detach kinetic choreography from authentic editorial typography, pixel-sampled color harmony, readability, or photographic/optical atmosphere. When working alongside sibling skills (`forma-ui`, `forma-art-landing`), motion reinforces the locked material world — never overrides or replaces it.
2. **Hard Ban on Crude Flat-SVG Motion Demos**: Never hand-draw watches, speakers, cameras, bottles, or hardware out of crude flat inline `<svg>` boxes on a bare black screen just to animate them. Anchor kinetic choreography to **real studio photography**, **feathered-alpha foreground occlusion parallax**, **live high-DPI Canvas 2D / WebGL2 optical stages**, or **genuine interactive product UI**. Reserve `<svg>` strictly for crisp UI icons, geometric marks, and precision charts/schematics.
3. **Settle Before Speaking ("停下来再说话")**: In editorial scroll choreography, give each narrative chapter a quiet resting plateau where headline, body copy, and interactive telemetry stand crisp and still before transitioning cleanly into the next state.

---

## Modern Creative-Tech Motion Stack

Choose the right kinetic tool for each layer instead of forcing one mechanism everywhere:

| Layer / Motion Need | Primary Tool | Rules & Boundaries |
| :--- | :--- | :--- |
| **Editorial Scroll & Multi-Plane Depth Parallax** | **GSAP 3 + ScrollTrigger + Lenis** (vendored locally for offline portability) | Sync Lenis strictly to GSAP's ticker (`lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);`), wrap pinned scrub in `gsap.matchMedia()` for reduced-motion parity. **Keep Lenis OFF on dense dashboards, forms, and data tables!** |
| **UI Micro-Interactions, Overlays & View Morphs** | **Native CSS exponential ease-out** + faster exit + View Transitions / `clip-path: inset(...)` | Zero architecture tax: 1 signature ease-out (`cubic-bezier(0.22, 1, 0.36, 1)` editorial / `(0.23, 1, 0.32, 1)` tools) + 1 accelerated exit (`cubic-bezier(0.55, 0, 1, 0.45)`, 30–40% shorter). Delivers **21.5%** progress on Frame 1 (16ms) vs **3.5%** for a `v0=0` spring. |
| **Tactile Gesture & Velocity Handoff** | [assets/forma-spring.js](assets/forma-spring.js) (`animateSpring`, `flipAnimate`) | Use strictly for velocity-inheriting drag/throw gestures (swipe-to-dismiss sheets, flick decks, mid-flight retargeting) or ultra-stiff mechanical detents — never blanket JS springs on standard clicks/panels. |
| **Optical Atmosphere & Caustic Light Motion** | **WebGL2 GLSL Fragment Shaders** (with Canvas 2D / static fallback) | Subtle glass caustics, daylight angle drift, or refractive haze. Cap `dpr <= 2`, pause completely when offscreen (`IntersectionObserver`), and render a calm static frame under `prefers-reduced-motion: reduce`. |
| **Zero-Dependency Offline Single-File Stages** | Vanilla rAF damped follow (`0.16`) + pure `render(p)` | Use when external vendor bundles cannot be loaded; guarantees exact 1:1 backward reversibility (see [references/one-take-choreography.md](references/one-take-choreography.md)). |

---

## Core Physics & Accessibility Rules (Non-Negotiable)

1. **Immediate press acknowledgment (`<= 100ms`)**: Pointer down and keyboard activation respond within 1–4 frames (`45–80ms` detent, `scale(0.97–0.985)` or surface shift).
2. **Trigger-origin anchoring & crisp exits**: Popovers, tooltips, and context menus emerge from their trigger edge (`4–8px` travel, `scale(0.96 -> 1)`, NEVER from `scale(0)`), and every overlay exits with a deliberate transition (never instant `display: none` pop-out).
3. **Compositor-only animation properties**: Animate `transform`, `opacity`, and `clip-path` on large surfaces; avoid `transition: all` and layout-thrashing `width`/`height`/`top`/`left` morphs on text/media containers.
4. **True `prefers-reduced-motion: reduce` parity**: Strip spatial displacement, scaling, parallax, pinned scroll-jacking, and continuous shader/ambient loops while preserving gentle **`120–180ms` opacity crossfades**. Explicitly **ban `animation-duration: 0.01ms !important` / `transition-duration: 0.01ms !important` hacks** — they break `transitionend` state machines and cause jarring hard cuts.

---

## 6 Zero-Accident Engineering Recipes

Every shipping interactive page must avoid these six production failure modes (full copy-ready code in [references/interaction-patterns.md](references/interaction-patterns.md)):

1. **Cross-Aspect-Ratio Container Morph**: Uniform micro-scale (`scaleX === scaleY`) + `clip-path: inset(t r b l round R)` instead of layout `width`/`height` or distorting non-uniform `scale(sx, sy)`.
2. **Zero-Squish Sidebar Collapse**: Fade inner content out in `80–120ms` first, or translate a fixed-width inner track inside `overflow: hidden` — never animate `grid-template-columns` or `width` directly onto wrapping text.
3. **Interruptible Overlays**: Drive unmount/hide via guarded `transitionend` + safety fallback or CSS `visibility` transition state machines — never bare `setTimeout` timers that break on 60ms rapid double-clicks.
4. **Modal Accessibility Closure**: Capture `lastTrigger = document.activeElement`, move focus inside the dialog, lock background scroll, close on `Escape` and scrim click, and restore `lastTrigger.focus()` on close (never drop focus to `BODY`).
5. **True Reduced-Motion Parity**: Keep `120–180ms` opacity crossfades under `@media (prefers-reduced-motion: reduce)` with `transform: none` and destroy Lenis / pinned ScrollTriggers via `gsap.matchMedia()` — zero `0.01ms !important` resets.
6. **Zero-Flash Scroll Reveals**: Pre-hide below-fold reveal elements synchronously before first paint (via inline `<head>` script or CSS-first class gating) so visible elements never flash down to `opacity: 0` and replay when scrolled into view.

---

## Progressive Disclosure Map

Read only the manual required for the current task:

| File | Load When | What It Covers |
| :--- | :--- | :--- |
| [references/principles-and-feel.md](references/principles-and-feel.md) | Calibrating curves, durations, Frame-1 math, or reduced motion | Mathematical Frame 1–3 bezier vs spring proof, 2-curve token budget, interaction timing table, when to use springs, compositor rules, true reduced-motion equivalence matrix |
| [references/one-take-choreography.md](references/one-take-choreography.md) | Building continuous scroll narratives or multi-plane parallax stages | **GSAP 3 + ScrollTrigger + Lenis + Multi-Plane Parallax** (`1.12×` occlusion, `1.0×` live UI stage, WebGL2 light sync, `gsap.matchMedia()`), zero-dep reversible `render(p)`, background-matched scrims, `clip-path: inset` morphs |
| [references/interaction-patterns.md](references/interaction-patterns.md) | Implementing tactile UI components & zero-accident recipes | Copy-ready CSS + JS patterns for buttons/segmented controls, origin popovers, interruptible dialogs/sheets with full a11y closure, zero-squish sidebars, clip-path morphs, zero-flash scroll reveals, forms, AI streaming, View Transitions |
| [references/motion-audit.md](references/motion-audit.md) | Running live runtime accident inspection or scroll-film QA | Using `motion_check.mjs --audit`, `--action`, `--timeline`, and `--scroll-film`, interpreting all 12 runtime accident codes, `reversibilityDelta`, and `scroll-film.png` / `contact-sheet.png` |
| [assets/forma-spring.js](assets/forma-spring.js) | Implementing drag/throw velocity handoff or tactile detents | Zero-dep ESM exporting `PRESETS`, `solveSpringStep`, `animateSpring`, `flipAnimate`, `observeScrollProgress` |
| [scripts/motion_check.mjs](scripts/motion_check.mjs) | Auditing live runtime motion accidents or capturing frame grids | Standalone Node 22+ CLI with `--audit`, `--scroll-film`, `--action`, `--timeline`, `--steps`, `--static-only` |

---

## Verification Workflow (Runtime Accident Inspector)

Inspect actual runtime behavior in real headless Chrome — never rely on static CSS linting alone:

```bash
# 1. Automated runtime motion accident audit (12 live Chrome checks: Escape, focus, scroll-lock, 60ms rapid spam, scale distortion, flash-replay, CDP reduced-motion)
node scripts/motion_check.mjs ./index.html --audit --out .forma-motion/audit

# 2. 13-frame reversible One-Take Scroll Film (0% -> 100% across 12 frames + 50% reversed Frame #13 + reversibilityDelta)
node scripts/motion_check.mjs ./index.html --scroll-film "#one-take-stage" --out .forma-motion/scroll-film

# 3. Targeted stress actions + real-time capture timeline
node scripts/motion_check.mjs ./index.html \
  --action "click:#open-drawer" \
  --action "spam:#open-drawer" \
  --timeline 500 --interval 40 \
  --out .forma-motion/drawer-qa

# 4. Fast static-only check when Chrome is unavailable
node scripts/motion_check.mjs ./src --static-only
```

Ship only when `<out>/motion-report.json`, `<out>/contact-sheet.png`, and `<out>/scroll-film.png` confirm:
- **0 runtime accident errors** (`overlay-no-exit`, `overlay-scale-zero`, `overlay-rapid-stuck`, `non-uniform-scale`, `scroll-flash-replay`, `reduced-motion-ignored`, `overlay-reduced`)
- **0 overlay a11y warnings** (`overlay-focus`, `overlay-scroll-lock`, `overlay-esc`, `overlay-timer-desync`, `overlay-exit-slower`)
- **Scroll-film reversibility verified** (`reversibilityDelta.diffRatio <= 0.015`, typically `<= 0.01` between Forward 50% Frame #7 and Reversed 50% Frame #13).
