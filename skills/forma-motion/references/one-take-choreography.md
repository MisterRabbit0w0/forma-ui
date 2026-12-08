# Scroll Sequences and Morphs

A scroll sequence ("one take") keeps the user in one continuous scene while the page scrolls, instead of cutting between sections. Use it on a **persuasion page** when the concept calls for it — never on a tool / workspace. Three rules:

1. **One persistent element.** The subject (product UI, image, diagram) is mounted once and transformed, never swapped.
2. **Render from progress only.** Everything on screen is a pure function of scroll progress `p` (0–1), with no flags that latch past a threshold, so scrolling back reproduces every frame.
3. **Let each chapter rest.** Each block of copy gets a stretch where it is fully opaque and still.

Animate the real subject, not stand-in SVG illustrations of the product.

---

## 1. Vanilla version (default)

No libraries: a sticky `100dvh` viewport in a tall runway (about 260–300vh), and a small rAF loop that eases toward the scroll position and stops at rest.

```html
<section id="one-take-stage" class="one-take-runway">
  <div class="one-take-viewport">
    <!-- Mounted once, never swapped -->
    <div class="protagonist" data-protagonist><!-- product UI, image, canvas… --></div>

    <!-- Chapter copy with non-overlapping opacity windows -->
    <div class="chapter-copy" data-chapter="0">…</div>
    <div class="chapter-copy" data-chapter="1">…</div>
    <div class="chapter-copy" data-chapter="2">…</div>

    <!-- Gradient in the page background colour, for legibility (section 3) -->
    <div class="stage-scrim" aria-hidden="true"></div>
  </div>
</section>
```

```css
.one-take-runway { position: relative; height: 280vh; }
.one-take-viewport {
  position: sticky; top: 0; height: 100dvh; overflow: hidden;
  background: var(--stage-bg, #f6f4ee);
}
.protagonist {
  position: absolute; inset: 0; margin: auto;
  transform-origin: center center; will-change: transform;
}
.chapter-copy { position: absolute; opacity: 0; pointer-events: none; }
.chapter-copy[data-active="true"] { pointer-events: auto; }
```

```js
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

// Three keyframes for the protagonist: K0 at p=0, K1 at p=0.5, K2 at p=1
function sampleKeyframes(k0, k1, k2, p) {
  const [a, b, t] = p <= 0.5 ? [k0, k1, easeOut(p / 0.5)] : [k1, k2, easeOut((p - 0.5) / 0.5)];
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    scale: lerp(a.scale, b.scale, t),
    detailOpacity: p <= 0.5 ? clamp((p - 0.28) / 0.16) : clamp(1 - (p - 0.58) / 0.14),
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
    const reduced = reducedQuery.matches;
    current = reduced ? target : current + (target - current) * 0.16; // follow factor: higher = tighter
    if (!reduced && Math.abs(target - current) < 0.0004) current = target;
    render(current);
    if (current !== target) rafId = requestAnimationFrame(tick); // stops itself at rest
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

## 2. GSAP + ScrollTrigger version (optional)

Use GSAP when the sequence has many tweened elements or the project already uses it. Vendor it locally and wrap everything in `gsap.matchMedia()` so reduced motion gets a static layout.

```js
// Assumes gsap.min.js and ScrollTrigger.min.js are vendored and loaded
export function initOneTake({ runwayEl, stageEl, chapters, onProgress }) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: runwayEl,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.2,               // keep tight (true or 0.15–0.25) so reversal is exact
        invalidateOnRefresh: true,
        onUpdate: (self) => onProgress?.(self.progress), // must be a pure function of progress
      },
    });

    // Uniform scale only — never different X and Y scale on content
    tl.fromTo(stageEl, { scale: 0.96, y: 12 }, { scale: 1, y: 0, duration: 0.35, ease: 'none' }, 0)
      .to(stageEl, { scale: 0.985, y: -6, duration: 0.35, ease: 'none' }, 0.65);

    // Chapters with gaps between them (section 3)
    const [ch0, ch1, ch2] = chapters;
    gsap.set([ch1, ch2], { opacity: 0, y: 14, pointerEvents: 'none' });
    gsap.set(ch0, { opacity: 1, y: 0, pointerEvents: 'auto' });
    const fade = { duration: 0.06, ease: 'none' };
    tl.to(ch0, { opacity: 0, y: -10, pointerEvents: 'none', ...fade }, 0.26)
      .to(ch1, { opacity: 1, y: 0, pointerEvents: 'auto', ...fade }, 0.36)
      .to(ch1, { opacity: 0, y: -10, pointerEvents: 'none', ...fade }, 0.62)
      .to(ch2, { opacity: 1, y: 0, pointerEvents: 'auto', ...fade }, 0.72);

    onProgress?.(0); // paint the first state synchronously
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    gsap.set(stageEl, { clearProps: 'transform' });
    chapters.forEach((ch) => gsap.set(ch, { opacity: 1, pointerEvents: 'auto', clearProps: 'transform' }));
    onProgress?.(0.5); // one calm, representative frame
  });

  return () => mm.revert();
}
```

**Smooth scrolling (Lenis) is off by default.** Add it only when the concept depends on that feel, never on a tool / workspace, form or table. If you do, create it inside the `no-preference` block, sync it to GSAP's clock, and destroy it on cleanup:

```js
const lenis = new Lenis({ smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
const tick = (t) => lenis.raf(t * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
return () => { gsap.ticker.remove(tick); lenis.destroy(); }; // return from the mm.add callback
```

### Optional layers

If the concept calls for depth, drive extra layers from the same `p`: a foreground layer moving slightly faster than scroll (`pointer-events: none`, never over text or controls), or a shader taking `p` as a uniform. Keep them pure functions of `p`, pause offscreen, cap `devicePixelRatio` at 2, and show a still frame under reduced motion. None of this is required.

---

## 3. Keeping text legible

Two things make scroll copy hard to read:

1. **Overlapping chapters.** Never cross-fade two headlines at 50/50. Leave about 0.04–0.06 of progress between one exit and the next entrance — e.g. chapter 0 exits 0.26–0.32; chapter 1 enters 0.36–0.42, rests, exits 0.62–0.68; chapter 2 enters 0.72–0.78.
2. **Grey boxes and dimmed text.** Don't put `rgba(0,0,0,0.45)` boxes behind copy on a light page or dim body text to `opacity: 0.65`. Fade the page background colour over the visual instead:

```css
.stage-scrim {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(
    to top,
    var(--stage-bg) 0%,
    color-mix(in srgb, var(--stage-bg) 78%, transparent) 24%,
    transparent 56%
  );
}
```

---

## 4. Card or button morphing into the next view

Naive FLIP scaling (`scale(firstW/lastW, firstH/lastH)`) from a card to a detail sheet distorts text and charts (`non-uniform-scale`). Use uniform scale plus `clip-path: inset(... round ...)`:

```js
export function morphCardToSheet(triggerEl, sheetEl, { radiusFrom = 10, radiusTo = 16 } = {}) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fromRect = triggerEl.getBoundingClientRect();

  sheetEl.dataset.state = 'open';
  const toRect = sheetEl.getBoundingClientRect();

  if (reduced) {
    sheetEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out', fill: 'none' });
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
      { clipPath: `inset(0px 0px 0px 0px round ${radiusTo}px)`, transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
  );
}
```

---

## 5. Reduced motion

Under reduced motion, unpin the runway and show the chapters as a normal readable stack, with short opacity fades only:

```css
@media (prefers-reduced-motion: reduce) {
  .one-take-runway { height: auto; }
  .one-take-viewport { position: static; height: auto; display: grid; gap: 24px; padding-block: 48px; }
  .protagonist { position: relative; transform: none !important; }
  .chapter-copy { position: static; opacity: 1 !important; pointer-events: auto; transition: opacity 150ms ease-out; }
}
```

---

## 6. Checking reversibility

Run every scroll sequence through [scripts/motion_check.mjs](../scripts/motion_check.mjs):

```bash
node scripts/motion_check.mjs ./index.html --scroll-film "#one-take-stage" --out .forma-motion/scroll-film
```

It captures 0%→100% in 12 frames (frame 7 = 50%), returns to 50% for frame 13, writes `scroll-film.png`, and marks the stage reversible when frames 7 and 13 differ by at most 0.015 changed-pixel ratio and 0.01 mean difference. Failures almost always come from a one-way flag (`if (p > 0.7) done = true`) or a class added on enter and never removed.
