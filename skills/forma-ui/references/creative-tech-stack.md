# Creative-Tech Stack — Editorial Atmospheric Craft & Modern Frontend Primitives

Removing 2024 AI slop (purple gradients, emoji bullets, nested cards) is only half the battle. What remains when an agent strips decoration and builds with raw vanilla CSS boxes plus crude inline `<svg>` drawings is a **sterile developer wireframe** — technically clean, emotionally dead, and obviously not boutique studio work.

This manual kills the "raw CSS + crude SVG" straitjacket and specifies the modern creative-tech stack, real asset boundaries, and bundled authentic typography required to hit **$2,000+ editorial atmospheric web craft**.

---

## 1. Kill the "Crude Inline SVG Physical Product" Reflex

Inline `<svg>` is a vector iconography and diagramming format — **not** a substitute for physical photography, material physics, or real-time 3D rendering.

> **Hard Ban**: NEVER hand-draw physical products or environments (watches, acoustic monitors, cameras, bottles, phones, architectural rooms, trees, foliage, liquids, fabrics) out of flat inline `<svg>` rectangles, ellipses, and linear gradients. Flat hand-coded SVG hardware looks like a 2009 Flash illustration and instantly destroys studio credibility.

### Exact Medium Boundary

| Visual Subject | Required Medium | Banned Substitute |
| :--- | :--- | :--- |
| **Physical products, rooms, architectural spaces, botanicals, portraits, tactile textures** | Real studio photography via Antigravity `image-generator` or curated CC0/open-license plates (`curate_assets.py` in [tools.md](tools.md)), optionally paired with feathered-alpha occlusion (`prep_occlusion.mjs` in [forma-art-landing](../../forma-art-landing/SKILL.md)). | Crude inline `<svg>` hardware cartoons or generic gradient blobs. |
| **Interactive 3D product inspection, optical caustics, glass refraction, shifting daylight haze** | **WebGL2 GLSL Fragment Shaders** or **Three.js** (DPR `<= 2`, offscreen pause, graceful static fallback). | Stacked CSS `blur()` divs pretending to be optical glass or fake looping SVG filters over static boxes. |
| **Live software curves, thermal maps, audio waveforms, real-time telemetry inside product UI** | **High-DPI Canvas 2D**, **D3**, or **ECharts** driven by real interactive controls (scrubbers, filters, regime toggles). | Static fake chart PNGs or disconnected looping sine-wave animations. |
| **UI icons (`16–24px`), brand wordmarks, registration marks, technical schematics & crisp data charts** | **Inline `<svg>`** (consistent `1.5px` stroke weight, `currentColor`, clean geometric primitives). | Raster PNG icons or emoji chrome. |

---

## 2. Editorial Atmospheric Web Design ("画册风 / 氛围感") Core Law

The fastest jump from "competent frontend template" to "memorably art-directed product" is **Product-in-Material Grounding**:

1. **Seat live software inside a real physical atmosphere.** A crisp, restrained interactive software stage resting inside sunlit travertine glass, warm cotton paper, or deep obsidian lacquer — unified by directional ambient-occlusion shadows and quiet editorial air — delivers 10× the visual authority of pure CSS boxes floating in a flat `#FFFFFF` or `#09090B` void.
2. **Sample colors from the real photograph's pixels.** Never guess hex codes disconnected from the plate. Run `prep_occlusion.mjs --analyze-only` ([forma-art-landing](../../forma-art-landing/SKILL.md)) on the L1 backdrop plate so `--plate-ground`, `--plate-ink`, `--plate-accent`, `--plate-hairline`, and `--plate-shadow-tint` share the exact light temperature of the room.
3. **Low marketing noise, high atmospheric calm.** Editorial calm means generous negative space (`35–50%` quiet air), quiet 1-line museum navigation, restrained display typography, and zero screaming promo badges or stacked 3-card feature pitches.
4. **Dual-Plane Grounding Hygiene.** When layering feathered-alpha foreground elements (L3) over a live interactive product stage (L2) and photographic backdrop (L1), foreground overlap may touch **only** decorative frame rims or quiet corners — **zero readable text and zero clickable controls** may ever sit behind an occluding mask.

---

## 3. Modern Stack Selection Matrix

Match creative-tech firepower strictly to the page's purpose ([SKILL.md](../SKILL.md) Section 3). Never starve a flagship launch page of real motion/optical tools, and never pollute a high-density CRUD dashboard with smooth-scroll hijacking or WebGL shaders.

| Job | Canonical Stack | Offline / Portability Rule | Performance & A11y Guardrails | Do NOT Use For |
| :--- | :--- | :--- | :--- | :--- |
| **Editorial scroll choreography, pinned one-take chapters & depth parallax** | **GSAP 3 + ScrollTrigger + Lenis** | Vendor `gsap.min.js`, `ScrollTrigger.min.js`, `lenis.min.js` locally in `vendor/` for standalone/offline builds; npm packages in app repos. | Mandatory `gsap.matchMedia()` reduced-motion static collapse; 100% reversible scrubbing (`motion_check.mjs --scroll-film` Δ `<= 1%`). | Dense SaaS dashboards, data tables, code editors, long forms (keep Lenis **OFF** there). |
| **Optical surfaces, daylight caustics, glass refraction & 3D inspection** | **WebGL2 GLSL Fragment Shaders / Three.js** | Zero-dep inline/local GLSL (`shader.js`) for ambient optics; vendored/bundled Three.js only when genuine 3D geometry is required. | Hard DPR cap `Math.min(dpr, 2)`; pause RAF via `IntersectionObserver` + `visibilitychange`; Canvas2D/CSS fallback on `webglcontextlost`; static frame `t=0` under `prefers-reduced-motion`. | Multi-widget admin consoles or stacking `>= 2` simultaneous WebGL canvases in one viewport. |
| **Live telemetry, thermal curves, waveforms & interactive simulations** | **High-DPI Canvas 2D / D3 / ECharts** | Pure browser Canvas 2D for bespoke interactive widgets; repo-native D3/ECharts in production apps. | Scale backing store by `Math.min(dpr, 2)`; crisp pixel-aligned lines; react to real user controls (scrubbers, tabs, inputs). | Decorative unlabelled charts with invented numbers. |
| **UI micro-interactions, drawers, sheets & route transitions** | **Native CSS (`cubic-bezier(0.22, 1, 0.36, 1)`) + View Transitions API / `clip-path: inset()` + `forma-spring.js`** | Zero external dependencies ([forma-motion](../../forma-motion/SKILL.md)). | Interruptible `transitionend` exit (no bare `setTimeout` unmount races); exits 30–40% faster than entrances; `prefers-reduced-motion` opacity-only crossfade (never `0.01ms !important`!). | Unnecessary spring overshoot on serious business buttons. |
| **Production web applications** | **React / Next.js / Vue / Svelte + Tailwind v4 + Motion** | Inherit 100% of the existing repository stack ([prototype-to-code.md](prototype-to-code.md), [brownfield-renovation.md](brownfield-renovation.md)). | Never introduce a second CSS framework or competing UI component library into a brownfield repo. | Static single-file prototypes that need zero build step. |

### Canonical GSAP 3 + ScrollTrigger + Lenis Clock Synchronization

Always lock Lenis and GSAP to **one** shared RAF ticker and isolate reduced-motion inside `gsap.matchMedia()` so desktop scrubbing stays silky, backward scroll is 100% reversible, and reduced-motion users get a clean unpinned static sequence:

```js
gsap.registerPlugin(ScrollTrigger);

const mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", () => {
  const lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Register reversible ScrollTrigger timelines here (scrub: true or scrub: 0.6)
  // Foreground parallax (e.g., 1.12x depth) + pinned one-take chapter choreography

  return () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
});

mm.add("(prefers-reduced-motion: reduce)", () => {
  // Zero pinned scroll travel, zero parallax drift: render crisp static chapters at opacity 1
});
```

---

## 4. Bundled Authentic Editorial Typography (`assets/fonts/`)

System serif fallbacks (`Georgia`, `Times New Roman`) instantly betray a broken or offline font load and collapse editorial authority. Forma UI bundles real open-license (SIL OFL) editorial font files locally inside `skills/forma-ui/assets/fonts/` so every prototype and flagship renders authentic typography **100% offline**:

| Bundled File | Family & Weight | Optical Role |
| :--- | :--- | :--- |
| [InstrumentSerif-Regular.ttf](../assets/fonts/InstrumentSerif-Regular.ttf) | `Instrument Serif` `400` normal | Monumental editorial display headlines (`-0.025em` tracking, `line-height: 1.0–1.05`) |
| [InstrumentSerif-Italic.ttf](../assets/fonts/InstrumentSerif-Italic.ttf) | `Instrument Serif` `400` italic | Expressive single-word editorial emphasis inside display headlines |
| [Inter-Regular.woff2](../assets/fonts/Inter-Regular.woff2) | `Inter` `400` | Clean body copy, tables, quiet navigation (`tabular-nums`) |
| [Inter-Medium.woff2](../assets/fonts/Inter-Medium.woff2) | `Inter` `500` | UI controls, section subheads, active tabs |
| [Inter-SemiBold.woff2](../assets/fonts/Inter-SemiBold.woff2) | `Inter` `600` | Primary anchor titles and dense object identifiers (use with weight restraint) |
| [JetBrainsMono-Regular.woff2](../assets/fonts/JetBrainsMono-Regular.woff2) | `JetBrains Mono` `400` | Architectural indices, telemetry readouts, code (`>= 12px` floor) |
| [OFL-InstrumentSerif.txt](../assets/fonts/OFL-InstrumentSerif.txt) | SIL OFL 1.1 License | License attribution for bundled Instrument Serif |

### Copy-Ready `@font-face` Wiring

Copy the needed files into your build's local `fonts/` directory (or reference project-owned font files) and declare explicit `@font-face` rules before `:root`:

```css
@font-face {
  font-family: "Instrument Serif";
  src: url("./fonts/InstrumentSerif-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("./fonts/InstrumentSerif-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
  font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("./fonts/Inter-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("./fonts/Inter-Medium.woff2") format("woff2");
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("./fonts/Inter-SemiBold.woff2") format("woff2");
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("./fonts/JetBrainsMono-Regular.woff2") format("woff2");
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

Pair with optical CJK fallbacks per [visual-language.md](visual-language.md) whenever Chinese/Japanese/Korean copy is present.

### Mandatory Runtime `document.fonts` Verification Gate

Never assume a font loaded because the CSS line exists. During real-browser verification, confirm `document.fonts` actually reached `status === "loaded"` for every declared display and UI family (zero silent degradation to system `Georgia` or `Arial`):

```js
await document.fonts.ready;
const loaded = [...document.fonts]
  .filter((f) => f.status === "loaded")
  .map((f) => `${f.family} (${f.weight} ${f.style})`);
// Assert expected families ("Instrument Serif", "Inter", "JetBrains Mono") are present!
```

---

## 5. Stack Restraint Checklist

Before adding any library or shader, verify all four gates:
1. **Does it serve the North Star material world?** If a WebGL shader feels pasted on instead of expressing real light, glass, or atmosphere, delete it.
2. **Does it degrade cleanly offline and under reduced motion?** Every vendored script loads locally; every WebGL/Lenis effect has a crisp zero-error static state.
3. **Does it preserve runtime verification health?** Zero `console.error`, zero overflow, `12/12` passing runtime accident checks in `motion_check.mjs --audit`, and reversible `--scroll-film` continuity (`Δ <= 1%`).
4. **Does it pass the $2,000 Studio Editorial Taste Gate?** Technical sophistication only counts when the final screen reads with effortless editorial calm and unmistakable craft.
