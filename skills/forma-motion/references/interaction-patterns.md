# Interaction Patterns & 6 Zero-Accident Engineering Recipes

Copy-ready motion implementations in native CSS (exponential deceleration first, zero architecture tax) paired selectively with vanilla JS / [assets/forma-spring.js](../assets/forma-spring.js) only where velocity handoff or state-machine safety is needed. Every pattern honors the **6 Zero-Accident Engineering Recipes** and preserves gentle `120–180ms` opacity crossfades under `prefers-reduced-motion: reduce` (zero `0.01ms !important` hacks).

---

## Global Curve Tokens (Include Once in `:root`)

```css
:root {
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);  /* Editorial; use (0.23, 1, 0.32, 1) for dense tools */
  --ease-exit: cubic-bezier(0.55, 0, 1, 0.45); /* Accelerated exit: 30–40% shorter than entrance */
}
```

---

## 1. Tactile Buttons & Segmented Controls

Buttons confirm pointer down within `<= 60ms` via native CSS. Segmented controls glide a crisp shared background pill (`transform` only, zero layout thrash); use native CSS transition by default and `forma-spring.js` only if you want rapid mid-flight velocity preservation.

```css
.btn-tactile {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition:
    transform 160ms var(--ease-out),
    background-color 140ms ease-out,
    border-color 140ms ease-out;
}

.btn-tactile:active:not(:disabled) {
  transform: scale(0.975) translateY(0.5px);
  transition-duration: 55ms;
}

.segmented {
  position: relative;
  display: inline-grid;
  grid-auto-flow: column;
  padding: 3px;
}

.segmented-pill {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  width: 1px; /* Scaled purely along X — empty solid surface, never contains text */
  transform-origin: left center;
  transition: transform 220ms var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .btn-tactile:active:not(:disabled) { transform: none; }
  .segmented-pill { transition: opacity 140ms ease-out; }
}
```

---

## 2. Origin-Anchored Popovers, Tooltips & Context Menus (Recipe #3: Interruptible State Machine)

Popovers emerge from their trigger edge (`scale(0.96 -> 1)`, NEVER from `scale(0)`), exit 35% faster than they enter, and use a CSS `visibility` transition state machine so rapid 60ms double-clicks never leave them stuck or pop out abruptly.

```css
.popover {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translate3d(0, var(--pop-offset-y, -6px), 0) scale(0.96);
  transform-origin: var(--pop-origin, top left);
  /* Exit: 120ms accelerated + visibility switches at exact end of exit */
  transition:
    transform 120ms var(--ease-exit),
    opacity 110ms var(--ease-exit),
    visibility 0ms linear 120ms;
}

.popover[data-state="open"] {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translate3d(0, 0, 0) scale(1);
  /* Enter: 190ms exponential ease-out + immediate visibility */
  transition:
    transform 190ms var(--ease-out),
    opacity 160ms ease-out,
    visibility 0ms linear 0ms;
}

.popover[data-side="bottom"][data-align="start"] { --pop-origin: top left; --pop-offset-y: -6px; }
.popover[data-side="bottom"][data-align="end"]   { --pop-origin: top right; --pop-offset-y: -6px; }
.popover[data-side="top"][data-align="start"]    { --pop-origin: bottom left; --pop-offset-y: 6px; }

@media (prefers-reduced-motion: reduce) {
  .popover,
  .popover[data-state="open"] {
    transform: none;
    transition:
      opacity 140ms ease-out,
      visibility 0ms linear 140ms;
  }
  .popover[data-state="open"] {
    transition:
      opacity 140ms ease-out,
      visibility 0ms linear 0ms;
  }
}
```

---

## 3. Dialogs & Slide-Over Drawers (Recipes #3 & #4: Interruptible `transitionend` + Full A11y Closure)

Never hide an overlay with a bare `setTimeout(..., 250)` — rapid 60ms open/close/open clicks let the stale timer hide the freshly reopened drawer. Always combine:
- Guarded `transitionend` + safety fallback timer that is **cancelled immediately** on re-open
- Decoupled scrim (`160ms` opacity) vs panel (`280ms` enter / `175ms` exit)
- Full **Modal A11y Closure**: capture `lastTrigger`, move focus inside, lock background scroll, close on `Escape` and scrim click, and restore `lastTrigger.focus()` on close.

```css
.overlay-root {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  justify-content: flex-end;
  pointer-events: none;
  visibility: hidden;
}

.overlay-root[data-state="open"],
.overlay-root[data-state="closing"] {
  visibility: visible;
}

.overlay-root[data-state="open"] {
  pointer-events: auto;
}

.overlay-scrim {
  position: absolute;
  inset: 0;
  background: rgba(12, 13, 16, 0.48);
  opacity: 0;
  transition: opacity 160ms var(--ease-exit);
}

.overlay-root[data-state="open"] .overlay-scrim {
  opacity: 1;
  transition: opacity 200ms ease-out;
}

.drawer-panel {
  position: relative;
  width: min(440px, 100vw);
  height: 100%;
  background: var(--surface, #fff);
  transform: translate3d(100%, 0, 0);
  opacity: 0.96;
  transition:
    transform 175ms var(--ease-exit),
    opacity 150ms var(--ease-exit);
}

.overlay-root[data-state="open"] .drawer-panel {
  transform: translate3d(0, 0, 0);
  opacity: 1;
  transition:
    transform 280ms var(--ease-out),
    opacity 200ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .drawer-panel,
  .overlay-root[data-state="open"] .drawer-panel {
    transform: none;
    transition: opacity 150ms ease-out;
  }
  .drawer-panel { opacity: 0; }
  .overlay-root[data-state="open"] .drawer-panel { opacity: 1; }
}
```

```js
export function createInterruptibleOverlay(rootEl, panelEl) {
  let state = 'closed'; // 'closed' | 'open' | 'closing'
  let lastTrigger = null;
  let fallbackTimer = null;

  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function clearCloseWatchers() {
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    panelEl.removeEventListener('transitionend', onTransitionEnd);
  }

  function finalizeClose() {
    clearCloseWatchers();
    if (state !== 'closing') return;
    state = 'closed';
    rootEl.dataset.state = 'closed';
    rootEl.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function' && lastTrigger.isConnected) {
      lastTrigger.focus();
    }
  }

  function onTransitionEnd(e) {
    if (e.target !== panelEl) return;
    finalizeClose();
  }

  function open(triggerEl) {
    clearCloseWatchers();
    if (state === 'closed') {
      lastTrigger = triggerEl || document.activeElement;
    }
    state = 'open';
    rootEl.setAttribute('aria-hidden', 'false');
    rootEl.dataset.state = 'open';
    document.documentElement.style.overflow = 'hidden';

    // Move focus inside panel on next frame so screen readers & keyboard users land inside
    requestAnimationFrame(() => {
      if (state !== 'open') return;
      const first = panelEl.querySelector(FOCUSABLE) || panelEl;
      if (!panelEl.hasAttribute('tabindex')) panelEl.setAttribute('tabindex', '-1');
      first.focus({ preventScroll: true });
    });
  }

  function close() {
    if (state !== 'open') return;
    state = 'closing';
    rootEl.dataset.state = 'closing';
    panelEl.addEventListener('transitionend', onTransitionEnd);
    // Safety fallback strictly longer than exit duration (never cuts transition mid-flight)
    const exitMs = parseFloat(getComputedStyle(panelEl).transitionDuration) * 1000 || 180;
    fallbackTimer = setTimeout(finalizeClose, Math.max(exitMs + 80, 240));
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && state === 'open') {
      e.preventDefault();
      close();
    }
  }

  document.addEventListener('keydown', onKeyDown);
  rootEl.addEventListener('click', (e) => {
    if (e.target.matches('[data-scrim], [data-close-overlay]')) close();
  });

  return {
    open,
    close,
    toggle: (triggerEl) => (state === 'open' ? close() : open(triggerEl)),
    getState: () => state,
    destroy: () => {
      clearCloseWatchers();
      document.removeEventListener('keydown', onKeyDown);
    },
  };
}
```

### Swipe-to-Dismiss Bottom Sheet (Legitimate Velocity-Inheriting Spring Use)

When a touch user drags a mobile sheet downward and flings it, pass the live gesture velocity into [assets/forma-spring.js](../assets/forma-spring.js) `animateSpring({ from, to, velocity, preset: 'spatial' })` so release momentum continues seamlessly.

---

## 4. Recipe #1: Cross-Aspect-Ratio Container Morph (`clip-path: inset` + Uniform Micro-Scale)

Never morph a `4:3` card into a `16:10` detail modal using `scale(first.w/last.w, first.h/last.h)` — non-uniform scaling (`|sx/sy - 1| > 0.08`) visibly stretches headings and imagery. Use `clip-path: inset(top right bottom left round radius)` paired with uniform `scale(0.98 -> 1)` (see full helper `morphCardToSheet` in [one-take-choreography.md](one-take-choreography.md)).

For **same-aspect-ratio** list reorders (e.g., filtering or sorting identical cards), use `flipAnimate(cards, mutateFn, { preset: 'spatial', scale: false })` from [assets/forma-spring.js](../assets/forma-spring.js) so elements translate purely without any aspect distortion.

---

## 5. Recipe #2: Zero-Squish Sidebar Collapse

Never animate `grid-template-columns` or `width` directly onto fluid text inside a sidebar — text reflows on every single frame and looks broken. Instead, keep the inner panel at its fixed desktop width inside `overflow: hidden` and **fade inner content out in `90ms` first** (or translate the fixed-width inner container cleanly):

```css
.sidebar-shell {
  width: 260px;
  overflow: hidden;
  flex-shrink: 0;
  transition: width 240ms var(--ease-out);
}

.sidebar-inner {
  width: 260px; /* Fixed width: text NEVER re-wraps during collapse */
  opacity: 1;
  transform: translate3d(0, 0, 0);
  transition:
    opacity 160ms ease-out 70ms,
    transform 220ms var(--ease-out);
}

/* Collapse sequence: inner content fades out fast (90ms) before shell clears */
.sidebar-shell[data-collapsed="true"] {
  width: 0px;
  transition: width 180ms var(--ease-exit) 50ms;
}

.sidebar-shell[data-collapsed="true"] .sidebar-inner {
  opacity: 0;
  transform: translate3d(-12px, 0, 0);
  pointer-events: none;
  transition:
    opacity 90ms ease-out,
    transform 160ms var(--ease-exit);
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-shell { transition: none; }
  .sidebar-inner,
  .sidebar-shell[data-collapsed="true"] .sidebar-inner {
    transform: none;
    transition: opacity 140ms ease-out;
  }
}
```

---

## 6. Recipe #6: Zero-Flash Scroll Reveals

A frequent production bug: below-the-fold sections render at `opacity: 1` initially, then an `IntersectionObserver` adds `.animate-in` starting at `opacity: 0`, causing users scrolling down to watch visible text **flash white/invisible and replay**.

Prevent `scroll-flash-replay` by pre-hiding below-fold reveal elements **synchronously before first paint**:

```html
<!-- Place in <head> BEFORE stylesheet paint so no flash ever occurs -->
<script>
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('motion-ready');
  }
</script>
```

```css
/* Only pre-hide when JS is active and reduced motion is OFF */
.motion-ready [data-reveal]:not([data-revealed="true"]) {
  opacity: 0;
  transform: translate3d(0, 14px, 0);
}

[data-reveal] {
  transition:
    opacity 280ms ease-out,
    transform 320ms var(--ease-out);
}

[data-reveal][data-revealed="true"] {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}

@media (prefers-reduced-motion: reduce) {
  .motion-ready [data-reveal]:not([data-revealed="true"]) {
    opacity: 1;
    transform: none;
  }
}
```

```js
export function initZeroFlashReveals() {
  const nodes = [...document.querySelectorAll('[data-reveal]')];
  // Immediately reveal anything already inside the initial viewport
  for (const el of nodes) {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
      el.dataset.revealed = 'true';
    }
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.dataset.revealed = 'true';
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08 }
  );
  nodes.filter((el) => el.dataset.revealed !== 'true').forEach((el) => io.observe(el));
  return () => io.disconnect();
}
```

---

## 7. Accordions, Forms & Inline Submit Morph

Use `grid-template-rows: 0fr -> 1fr` (with `overflow: hidden` on the inner wrapper) for smooth disclosures without layout jank or clipped hardcoded heights, and use width-preserving CSS grid stacking for inline submit-to-success morphs.

```css
.accordion-body {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows 165ms var(--ease-exit),
    opacity 130ms var(--ease-exit);
}

.accordion-item[data-open="true"] .accordion-body {
  grid-template-rows: 1fr;
  opacity: 1;
  transition:
    grid-template-rows 240ms var(--ease-out),
    opacity 180ms ease-out;
}

.accordion-body > div {
  overflow: hidden;
}

@keyframes micro-shake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  22%      { transform: translate3d(-5px, 0, 0); }
  48%      { transform: translate3d(4px, 0, 0); }
  74%      { transform: translate3d(-2px, 0, 0); }
}

.field-invalid {
  animation: micro-shake 230ms var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .accordion-body,
  .accordion-item[data-open="true"] .accordion-body {
    transition: opacity 140ms ease-out;
  }
  .field-invalid {
    animation: none;
    box-shadow: 0 0 0 2px var(--color-danger, #c4322a);
  }
}
```

---

## 8. Skeleton Shimmer, AI Streaming & View Transitions

Animate a `::after` overlay with `transform: translate3d()` (never `background-position`), and wrap view swaps in `document.startViewTransition()` with gentle opacity fallback under reduced motion:

```css
.skeleton {
  position: relative;
  overflow: hidden;
  background: var(--surface-muted, #e6e4df);
  border-radius: 6px;
}

.skeleton::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translate3d(-100%, 0, 0);
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%);
  animation: shimmer-sweep 1550ms linear infinite;
}

@keyframes shimmer-sweep {
  to { transform: translate3d(100%, 0, 0); }
}

::view-transition-old(root) {
  animation: vt-out 150ms var(--ease-exit) both;
}
::view-transition-new(root) {
  animation: vt-in 230ms var(--ease-out) both;
}
@keyframes vt-out { to { opacity: 0; transform: translate3d(-8px, 0, 0); } }
@keyframes vt-in  { from { opacity: 0; transform: translate3d(8px, 0, 0); } }

@media (prefers-reduced-motion: reduce) {
  .skeleton::after { animation: none; display: none; }
  ::view-transition-old(root) { animation: vt-fade-out 140ms ease-out both; }
  ::view-transition-new(root) { animation: vt-fade-in 140ms ease-out both; }
  @keyframes vt-fade-out { to { opacity: 0; } }
  @keyframes vt-fade-in  { from { opacity: 0; } }
}
```
