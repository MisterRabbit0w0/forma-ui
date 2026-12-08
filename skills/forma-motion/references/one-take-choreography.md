# One-Take Choreography (Continuous Scroll, Multi-Plane Parallax & Morphing)

A **One-Take** sequence keeps the user inside a single unbroken spatial camera shot anchored to real photographic atmosphere, optical light, and live interactive software UI — never crude flat inline SVG mockups on a bare black screen. Whether driven by **GSAP 3 + ScrollTrigger + Lenis** (recommended for editorial flagships) or a zero-dependency vanilla rAF controller, one law governs everything:

> **One persistent DOM protagonist. Pure reversible progress. Settle cleanly before speaking.**

---

## 1. GSAP ScrollTrigger + Lenis + Multi-Plane Parallax Recipe (Production Flagship Stack)

For editorial launches and atmospheric Dual-Plane Product-in-Material pages, **GSAP 3 + ScrollTrigger + Lenis** gives silky inertial wheel smoothing, hardware-synced scrubbed timelines, and clean `gsap.matchMedia()` reduced-motion teardown.

**Critical Scope Guard**: Run Lenis **only** on editorial/narrative pages — keep Lenis **OFF** on dense SaaS workspaces, forms, split-pane consoles, and data tables where native instant scrolling and trackpad precision matter most.

### Canonical Clock Sync & Multi-Plane Depth Layers

Synchronize three optical planes on one shared scroll clock so everything moves in physical lockstep and reverses 1:1 when scrolling upward:
- **Plane 1 — Foreground Alpha Occlusion (`1.12×` depth parallax)**: Feathered-alpha PNG botanical/material cutout at `z-index: 20; pointer-events: none` gliding slightly faster than scroll (`yPercent: -12`) to create genuine physical camera depth without ever blocking clickable UI or text.
- **Plane 2 — Live Interactive Software Stage (`1.0×` pinned scrub)**: Single persistent Canvas 2D / interactive product workbench smoothly scrubbed across `K0 -> K1 -> K2` with quiet chapter resting plateaus ("停下来再说话") where copy is readable at `opacity: 1`.
- **Plane 3 — Ambient WebGL2 Optical Light Uniform**: Subtle sunlit glass caustic or refraction shader (`dpr <= 2`, paused offscreen via `IntersectionObserver`) receiving `shader.setScrollProgress(p)` so daylight angle shifts organically with scroll progress and reverses cleanly on scroll-up.

```js
/**
 * Canonical GSAP 3 + ScrollTrigger + Lenis + Multi-Plane Parallax setup.
 * Vendor gsap.min.js, ScrollTrigger.min.js, and lenis.min.js locally for
 * 100% offline portability.
 */
export function initEditorialOneTake({
  runwayEl,
  heroSectionEl,
  fgOcclusionEl,
  liveStageEl,
  chapters,          // [ch0El, ch1El, ch2El]
  onStageProgress,   // Pure stateless renderer: (p: 0..1) => void (Canvas 2D + readouts)
  onLightUniform,    // Optional WebGL2 optical uniform updater: (p: 0..1) => void
}) {
  const { gsap, ScrollTrigger, Lenis } = window;
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  // 1. Full-motion desktop/mobile editorial choreography
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    // Exact canonical Lenis <-> GSAP clock sync (prevents 1-frame jitter)
    lenis.on('scroll', ScrollTrigger.update);
    const tickLenis = (timeSec) => lenis.raf(timeSec * 1000);
    gsap.ticker.add(tickLenis);
    gsap.ticker.lagSmoothing(0);

    // Plane 1: Foreground feathered-alpha occlusion depth parallax (1.12x)
    if (fgOcclusionEl && heroSectionEl) {
      gsap.fromTo(
        fgOcclusionEl,
        { yPercent: 0 },
        {
          yPercent: 12, // 1.12x apparent scroll velocity as hero recedes
          ease: 'none',
          scrollTrigger: {
            trigger: heroSectionEl,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        }
      );
    }

    // Planes 2 & 3: Pinned One-Take Stage (pure reversible scrub 0 -> 1 -> 0)
    // Use scrub: true (or small 0.25) so scrolling backward to 50% reproduces exact state!
    const state = { p: 0 };
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: runwayEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.2,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          state.p = self.progress;
          onStageProgress?.(self.progress);
          onLightUniform?.(self.progress);
        },
      },
    });

    // Subtle uniform spatial framing on live software stage (NEVER non-uniform scaleX !== scaleY!)
    tl.fromTo(
      liveStageEl,
      { scale: 0.96, y: 12 },
      { scale: 1.0, y: 0, duration: 0.35, ease: 'none' },
      0
    ).to(
      liveStageEl,
      { scale: 0.985, y: -6, duration: 0.35, ease: 'none' },
      0.65
    );

    // Disjoint chapter copy windows with quiet readable plateaus (0.04–0.06 dead-band)
    const [ch0, ch1, ch2] = chapters;
    if (ch0 && ch1 && ch2) {
      gsap.set([ch1, ch2], { opacity: 0, y: 14, pointerEvents: 'none' });
      gsap.set(ch0, { opacity: 1, y: 0, pointerEvents: 'auto' });

      // Ch 0 rests 0.00 -> 0.26, exits 0.26 -> 0.32
      tl.to(ch0, { opacity: 0, y: -10, pointerEvents: 'none', duration: 0.06, ease: 'none' }, 0.26);
      // Ch 1 enters 0.36 -> 0.42, rests 0.42 -> 0.62, exits 0.62 -> 0.68
      tl.to(ch1, { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.06, ease: 'none' }, 0.36);
      tl.to(ch1, { opacity: 0, y: -10, pointerEvents: 'none', duration: 0.06, ease: 'none' }, 0.62);
      // Ch 2 enters 0.72 -> 0.78, rests 0.78 -> 1.00
      tl.to(ch2, { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.06, ease: 'none' }, 0.72);
    }

    // Initial synchronous paint at p = 0
    onStageProgress?.(0);
    onLightUniform?.(0);

    // Automatic cleanup whenever media query changes or page tears down
    return () => {
      gsap.ticker.remove(tickLenis);
      lenis.destroy();
    };
  });

  // 2. True Reduced-Motion Static Chapter Landing (no Lenis, no pinned scroll-jacking!)
  mm.add('(prefers-reduced-motion: reduce)', () => {
    if (fgOcclusionEl) gsap.set(fgOcclusionEl, { clearProps: 'transform' });
    if (liveStageEl) gsap.set(liveStageEl, { clearProps: 'transform' });
    chapters.forEach((ch) => {
      if (ch) gsap.set(ch, { opacity: 1, y: 0, pointerEvents: 'auto', clearProps: 'transform' });
    });
    // Render calm static hero keyframe on Canvas/WebGL2 and pause continuous shader loops
    onStageProgress?.(0.5);
    onLightUniform?.(0.5, { staticOnly: true });
  });

  return () => mm.revert();
}
```

### Reversibility Check with GSAP `scrub`
When testing a GSAP + Lenis stage via `motion_check.mjs --scroll-film "#one-take-stage"`, keep `scrub` tight (`true` or `0.15–0.25`) and make `onStageProgress(p)` + `onLightUniform(p)` **100% stateless pure functions of `p`**. Never write one-way latched triggers (`if (p > 0.7) hasTriggered = true;`). Calling `render(0.5)` forward (Frame #7) and backward (Frame #13) then produces **`reversibilityDelta <= 0.01` (`<= 1%`)**.

---

## 2. Zero-Dependency Vanilla Architecture: Single Persistent Protagonist (`K0 -> K1 -> K2`)

When building a zero-vendor single-file offline page where GSAP/Lenis cannot be bundled, use the exact same pure-reversibility discipline with a sticky `100dvh` viewport inside a tall scroll runway (`>= 260vh`) and a self-stopping damped scroll-follow loop (`0.16`):

```html
<section id="one-take-stage" class="one-take-runway">
  <div class="one-take-viewport">
    <!-- Persistent DOM protagonist (mounted once, never swapped) -->
    <div class="protagonist" data-protagonist>
      <!-- Live interactive Canvas 2D / optical product workbench -->
    </div>

    <!-- Chapter copy layers with disjoint opacity windows -->
    <div class="chapter-copy" data-chapter="0">...</div>
    <div class="chapter-copy" data-chapter="1">...</div>
    <div class="chapter-copy" data-chapter="2">...</div>

    <!-- Surface-matched gradient veil (never a muddy dark box) -->
    <div class="stage-scrim" aria-hidden="true"></div>
  </div>
</section>
```

```css
.one-take-runway {
  position: relative;
  height: 280vh;
}

.one-take-viewport {
  position: sticky;
  top: 0;
  height: 100dvh;
  overflow: hidden;
  background: var(--stage-bg, #f6f4ee);
}

.protagonist {
  position: absolute;
  inset: 0;
  margin: auto;
  transform-origin: center center;
  will-change: transform;
}

.chapter-copy {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}
.chapter-copy[data-active="true"] {
  pointer-events: auto;
}
```

### Pure Reversible `render(p)` + Self-Stopping Damped Follow (`0.16`)

```js
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

function sampleKeyframes(k0, k1, k2, p) {
  if (p <= 0.5) {
    const t = easeOut(p / 0.5);
    return {
      x: lerp(k0.x, k1.x, t),
      y: lerp(k0.y, k1.y, t),
      scale: lerp(k0.scale, k1.scale, t),
      detailOpacity: clamp((p - 0.28) / 0.16),
    };
  }
  const t = easeOut((p - 0.5) / 0.5);
  return {
    x: lerp(k1.x, k2.x, t),
    y: lerp(k1.y, k2.y, t),
    scale: lerp(k1.scale, k2.scale, t),
    detailOpacity: clamp(1 - (p - 0.58) / 0.14),
  };
}

function chapterOpacity(p, enterStart, enterEnd, exitStart, exitEnd) {
  const fadeIn = enterStart === enterEnd ? 1 : clamp((p - enterStart) / (enterEnd - enterStart));
  const fadeOut = exitStart === exitEnd ? 1 : 1 - clamp((p - exitStart) / (exitEnd - exitStart));
  return fadeIn * fadeOut;
}

export function mountOneTakeStage(runway, render) {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let target = 0;
  let current = 0;
  let rafId = null;

  function computeTarget() {
    const rect = runway.getBoundingClientRect();
    const travel = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp(-rect.top / travel, 0, 1);
  }

  function tick() {
    rafId = null;
    if (reducedQuery.matches) {
      current = target;
      render(current);
      return;
    }

    current += (target - current) * 0.16;
    if (Math.abs(target - current) < 0.0004) {
      current = target;
      render(current);
      return; // Self-stop at rest (0% idle CPU)
    }

    render(current);
    rafId = requestAnimationFrame(tick);
  }

  function onScroll() {
    target = computeTarget();
    if (rafId === null) rafId = requestAnimationFrame(tick);
  }

  target = current = computeTarget();
  render(current);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (rafId !== null) cancelAnimationFrame(rafId);
  };
}
```

---

## 3. Background-Matched Scrim Over Muddy Text Opacity

Two visual traps ruin scroll storytelling:
1. **Simultaneous 0.5/0.5 text overlap**: Always leave a **0.04–0.06 clean dead-band** between chapters (e.g., Chapter 0 exits `0.26 -> 0.32`, Chapter 1 enters `0.36 -> 0.42`, holds quiet plateau `0.42 -> 0.62`, exits `0.62 -> 0.68`, Chapter 2 enters `0.72 -> 0.78`).
2. **Muddy grey opacity boxes over moving visuals**: Never drop `background: rgba(0,0,0,0.45)` rectangles behind light-theme editorial copy or dim body copy to `opacity: 0.65`. Lay a **background-matched gradient scrim** tied to the page's pixel-sampled ground token (`--stage-bg`):

```css
.stage-scrim {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(
    to top,
    var(--stage-bg) 0%,
    color-mix(in srgb, var(--stage-bg) 78%, transparent) 24%,
    transparent 56%
  );
}
```

---

## 4. Button / Card Morphing Into Next View (`clip-path: inset(... round ...)`)

When clicking a compact trigger card or monograph ledger row opens a full telemetry detail sheet, naive FLIP scaling (`scale(firstW/lastW, firstH/lastH)`) creates a **`non-uniform-scale`** accident that warps typography and charts.

Use **uniform micro-scale + `clip-path: inset(top right bottom left round radius)`**:

```js
export function morphCardToSheet(triggerEl, sheetEl, { radiusFrom = 10, radiusTo = 16 } = {}) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fromRect = triggerEl.getBoundingClientRect();

  sheetEl.dataset.state = 'open';
  const toRect = sheetEl.getBoundingClientRect();

  if (reduced) {
    sheetEl.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 150, easing: 'ease-out', fill: 'none' }
    );
    return;
  }

  const top = Math.max(0, fromRect.top - toRect.top);
  const right = Math.max(0, toRect.right - fromRect.right);
  const bottom = Math.max(0, toRect.bottom - fromRect.bottom);
  const left = Math.max(0, fromRect.left - toRect.left);

  sheetEl.animate(
    [
      {
        clipPath: `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${radiusFrom}px)`,
        transform: 'scale(0.985)',
        opacity: 0.72,
      },
      {
        clipPath: `inset(0px 0px 0px 0px round ${radiusTo}px)`,
        transform: 'scale(1)',
        opacity: 1,
      },
    ],
    {
      duration: 320,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'none',
    }
  );
}
```

---

## 5. Reduced-Motion Static Keyframe Landing

Under `@media (prefers-reduced-motion: reduce)`, collapse pinned scroll runways into a clean readable static sequence with gentle `150ms` opacity transitions (never `0.01ms !important` hacks!):

```css
@media (prefers-reduced-motion: reduce) {
  .one-take-runway {
    height: auto;
  }
  .one-take-viewport {
    position: static;
    height: auto;
    display: grid;
    gap: 24px;
    padding-block: 48px;
  }
  .protagonist {
    position: relative;
    transform: none !important;
  }
  .chapter-copy {
    position: static;
    opacity: 1 !important;
    pointer-events: auto;
    transition: opacity 150ms ease-out;
  }
}
```

---

## 6. Verifying Reversibility with `--scroll-film`

Always verify every GSAP+Lenis or vanilla One-Take stage with [scripts/motion_check.mjs](../scripts/motion_check.mjs):

```bash
node scripts/motion_check.mjs ./index.html \
  --scroll-film "#one-take-stage" \
  --out .forma-motion/scroll-film
```

`motion_check.mjs` scrolls `#one-take-stage` across 12 forward stops (`0%` -> `100%`) and reverses back to `50%` on Frame #13, generating `scroll-film.png` and computing `reversibilityDelta` between **Frame #7 (`50%` forward)** and **Frame #13 (`50%` reversed)**. Target `reversibilityDelta.diffRatio <= 0.01` (`<= 1%`, ideally `0.0000`).
