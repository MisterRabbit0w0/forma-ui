# Tech Stack for Persuasion Pages

Use the least technology that delivers the concept and its one signature moment. Every library is weight on a phone and a failure point offline. Most excellent landing pages need HTML, CSS, a little JavaScript, and good images.

---

## 1. Choose by job

| Job | First choice | Escalate to | Notes |
| --- | --- | --- | --- |
| Elements appearing as they enter the viewport | CSS scroll-driven animations (`animation-timeline: view()`) with an `@supports` fallback, or a small `IntersectionObserver` | — | Reveal once; never hide content that's already visible on load; static under reduced motion |
| A pinned, scroll-scrubbed sequence (one signature moment) | CSS `position: sticky` + scroll-driven animation | **GSAP + ScrollTrigger** | Keep reading plateaus: text holds still while it's being read; scrolling back must reverse cleanly (`motion_check.mjs --scroll-film`) |
| Smooth/inertial scrolling | Native scroll | **Lenis**, only for a short narrative page whose concept depends on it | Off by default. Never on tools, docs, long pages, or pages with nested scroll areas |
| Live data, simulations, interactive diagrams | Canvas 2D (DPR-scaled) or SVG charts | D3 / ECharts / the repo's chart library | Must respond to real controls; label axes; no invented numbers |
| Light, glass, liquid, abstract materials | CSS (gradients, blend modes, filters) | WebGL2 fragment shader | Cap DPR at 2, pause offscreen and on hidden tabs, fall back on `webglcontextlost`, static frame under reduced motion |
| Real 3D product or space | Video or image sequence | Three.js / model-viewer | Poster frame first; load on interaction or when in view |
| Micro-interactions, menus, sheets | CSS transitions + View Transitions API | `forma-spring.js` ([forma-motion](../../forma-motion/SKILL.md)) | Interruptible exits; exits faster than entrances |
| Production app | The repo's own stack | — | Never add a second CSS framework or component library |

Before adding a dependency, answer: *What would the page lose without it?* If the honest answer is "a bit of smoothness", leave it out.

## 2. GSAP + ScrollTrigger (+ optional Lenis) wiring

When a pinned sequence genuinely needs GSAP, set it up so reduced-motion users get a static page and, if Lenis is used, both run on one clock:

```js
gsap.registerPlugin(ScrollTrigger);
const mm = gsap.matchMedia();

mm.add("(prefers-reduced-motion: no-preference)", () => {
  // Optional: only if the concept depends on inertial scroll.
  const lenis = window.Lenis ? new Lenis({ smoothWheel: true }) : null;
  let tick;
  if (lenis) {
    lenis.on("scroll", ScrollTrigger.update);
    tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }

  // Register scrubbed timelines here, e.g.
  // gsap.timeline({ scrollTrigger: { trigger: "#story", start: "top top", end: "+=200%", pin: true, scrub: 0.6 } })

  return () => {
    if (tick) gsap.ticker.remove(tick);
    lenis?.destroy();
  };
});

mm.add("(prefers-reduced-motion: reduce)", () => {
  // No pinning, no parallax: every chapter visible, in order, at full opacity.
});
```

Vendor the minified files locally (`vendor/`) for standalone deliverables so the page works offline and doesn't depend on a CDN; use npm packages in app repos. Verify with `motion_check.mjs --audit --scroll-film "<pinned selector>"`.

## 3. Fonts

Typeface choice belongs to the concept — see [type-pairings.md](../../forma-ui/references/type-pairings.md). Engineering rules:

- Self-host WOFF2 files for production; subset Latin and CJK where possible. Google Fonts' CSS API is fine for prototypes.
- `font-display: swap`; preload only the display face used above the fold.
- Always declare a fallback stack with similar metrics, and put CJK families after the Latin face.
- **Verify the font actually loaded.** A declared family that silently falls back to Georgia or Arial destroys a page while the CSS looks correct. `inspect_page.mjs` reports loaded families and flags `display-font-fallback`; in code:
  ```js
  await document.fonts.ready;
  [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
  ```

`skills/forma-ui/assets/fonts/` bundles a small set of OFL files (Instrument Serif, Inter, JetBrains Mono) so offline prototypes and tests render real type. They are a fallback for working offline, not a house style. Instrument Serif in particular has become a default for AI-made landing pages; choose it only when the concept calls for it.

## 4. Product visuals

- **Software:** real UI at a readable size, real-looking data, straight-on. A live, interactive slice of the product beats any screenshot when the value is visible in seconds.
- **Physical products, places, people:** photographs (client, licensed, or generated for atmosphere) or real 3D. Don't hand-draw physical objects out of SVG rectangles and ellipses — it reads as clip art. `inspect_page.mjs` flags large unlabelled hero SVGs built from many primitives (`crude-svg-hero-illustration`).
- **SVG is right for:** icons, logos, diagrams, labelled charts, line illustrations made with intent.

## 5. Checklist before shipping any effect

1. It expresses the concept (not just "adds polish").
2. It has a complete static state under `prefers-reduced-motion: reduce` and when JS fails.
3. It doesn't block reading: no scroll-jacking, no text in motion while it must be read.
4. It passes `motion_check.mjs --audit` with no errors, and `inspect_page.mjs` shows no console errors or blank canvases.
5. Its weight fits the budget in [ship-and-handoff.md](ship-and-handoff.md) §3.
