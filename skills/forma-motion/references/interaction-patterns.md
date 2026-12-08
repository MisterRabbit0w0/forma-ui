# Interaction Patterns

Copy-ready motion for common components. CSS does the work; JavaScript appears only where a state machine or gesture velocity is needed. Each pattern includes its reduced-motion version. Snippets assume `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)` and `--ease-exit: cubic-bezier(0.55, 0, 1, 0.45)` from [principles-and-feel.md](principles-and-feel.md).

---

## 1. Buttons and segmented controls

The button responds on pointer-down within about 60ms. The segmented control slides one shared pill with `transform` only; use `forma-spring.js` only to keep velocity across rapid clicks.

```css
.btn-tactile {
  display: inline-flex; align-items: center; justify-content: center;
  transition: transform 160ms var(--ease-out), background-color 140ms ease-out, border-color 140ms ease-out;
}
.btn-tactile:active:not(:disabled) {
  transform: scale(0.975) translateY(0.5px);
  transition-duration: 55ms;
}

.segmented { position: relative; display: inline-grid; grid-auto-flow: column; padding: 3px; }
.segmented-pill {
  position: absolute; top: 3px; bottom: 3px; left: 0;
  width: 1px; /* scaled along X only; it is an empty surface and never holds text */
  transform-origin: left center;
  transition: transform 220ms var(--ease-out);
}

@media (prefers-reduced-motion: reduce) {
  .btn-tactile:active:not(:disabled) { transform: none; }
  .segmented-pill { transition: opacity 140ms ease-out; }
}
```

---

## 2. Popovers, tooltips and menus (bug 3: fast clicks)

Open from the trigger edge at `scale(0.96)`, never `scale(0)`; exit about a third faster. Delaying `visibility` until the exit ends keeps rapid open/close from sticking or popping.

```css
.popover {
  opacity: 0; visibility: hidden; pointer-events: none;
  transform: translate3d(0, var(--pop-offset-y, -6px), 0) scale(0.96);
  transform-origin: var(--pop-origin, top left);
  /* exit: visibility flips only when the transform finishes */
  transition: transform 120ms var(--ease-exit), opacity 110ms var(--ease-exit), visibility 0ms linear 120ms;
}
.popover[data-state="open"] {
  opacity: 1; visibility: visible; pointer-events: auto;
  transform: translate3d(0, 0, 0) scale(1);
  transition: transform 190ms var(--ease-out), opacity 160ms ease-out, visibility 0ms linear 0ms;
}

.popover[data-side="bottom"][data-align="start"] { --pop-origin: top left;     --pop-offset-y: -6px; }
.popover[data-side="bottom"][data-align="end"]   { --pop-origin: top right;    --pop-offset-y: -6px; }
.popover[data-side="top"][data-align="start"]    { --pop-origin: bottom left;  --pop-offset-y: 6px; }

@media (prefers-reduced-motion: reduce) {
  .popover, .popover[data-state="open"] { transform: none; }
  .popover { transition: opacity 140ms ease-out, visibility 0ms linear 140ms; }
  .popover[data-state="open"] { transition: opacity 140ms ease-out, visibility 0ms linear 0ms; }
}
```

---

## 3. Dialogs and drawers (bugs 3 and 4: fast clicks, focus and scroll)

A bare `setTimeout(..., 250)` breaks when the user opens, closes and reopens quickly: the old timer hides the reopened drawer. Use a guarded `transitionend` with a fallback timer that is **cancelled on reopen**; time the scrim and panel separately; and handle focus: remember the trigger, focus inside, lock background scroll, close on `Escape` and scrim click, restore focus on close.

```css
.overlay-root {
  position: fixed; inset: 0; z-index: 60;
  display: flex; justify-content: flex-end;
  pointer-events: none; visibility: hidden;
}
.overlay-root[data-state="open"], .overlay-root[data-state="closing"] { visibility: visible; }
.overlay-root[data-state="open"] { pointer-events: auto; }

.overlay-scrim {
  position: absolute; inset: 0;
  background: rgba(12, 13, 16, 0.48);
  opacity: 0; transition: opacity 160ms var(--ease-exit);
}
.overlay-root[data-state="open"] .overlay-scrim { opacity: 1; transition: opacity 200ms ease-out; }

.drawer-panel {
  position: relative; width: min(440px, 100vw); height: 100%;
  background: var(--surface, #fff);
  transform: translate3d(100%, 0, 0); opacity: 0.96;
  transition: transform 175ms var(--ease-exit), opacity 150ms var(--ease-exit);
}
.overlay-root[data-state="open"] .drawer-panel {
  transform: translate3d(0, 0, 0); opacity: 1;
  transition: transform 280ms var(--ease-out), opacity 200ms ease-out;
}

@media (prefers-reduced-motion: reduce) {
  .drawer-panel, .overlay-root[data-state="open"] .drawer-panel { transform: none; transition: opacity 150ms ease-out; }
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
    if (fallbackTimer !== null) { clearTimeout(fallbackTimer); fallbackTimer = null; }
    panelEl.removeEventListener('transitionend', onTransitionEnd);
  }

  function finalizeClose() {
    clearCloseWatchers();
    if (state !== 'closing') return;
    state = rootEl.dataset.state = 'closed';
    rootEl.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    if (lastTrigger?.isConnected && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  function onTransitionEnd(e) {
    if (e.target === panelEl) finalizeClose();
  }

  function open(triggerEl) {
    clearCloseWatchers();
    if (state === 'closed') lastTrigger = triggerEl || document.activeElement;
    state = rootEl.dataset.state = 'open';
    rootEl.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    // Focus inside on the next frame so keyboard and screen-reader users land in the panel
    requestAnimationFrame(() => {
      if (state !== 'open') return;
      if (!panelEl.hasAttribute('tabindex')) panelEl.setAttribute('tabindex', '-1');
      (panelEl.querySelector(FOCUSABLE) || panelEl).focus({ preventScroll: true });
    });
  }

  function close() {
    if (state !== 'open') return;
    state = rootEl.dataset.state = 'closing';
    panelEl.addEventListener('transitionend', onTransitionEnd);
    // Fallback must outlast the exit so it never cuts the transition short
    const exitMs = parseFloat(getComputedStyle(panelEl).transitionDuration) * 1000 || 180;
    fallbackTimer = setTimeout(finalizeClose, Math.max(exitMs + 80, 240));
  }

  function onKeyDown(e) {
    if (e.key === 'Escape' && state === 'open') { e.preventDefault(); close(); }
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
    destroy: () => { clearCloseWatchers(); document.removeEventListener('keydown', onKeyDown); },
  };
}
```

### Swipe-to-dismiss bottom sheet

A real spring case: on release, pass the drag velocity into `animateSpring({ from, to, velocity, preset: 'spatial' })` from [assets/forma-spring.js](../assets/forma-spring.js) so the motion continues from the finger.

---

## 4. Morphing between aspect ratios (bug 1)

Don't morph a 4:3 card into a 16:10 view with `scale(first.w/last.w, first.h/last.h)`; text and images stretch (the checker flags X/Y scale differing by more than 8% as `non-uniform-scale`). Use `clip-path: inset(top right bottom left round radius)` with uniform `scale(0.98 → 1)`; see `morphCardToSheet` in [one-take-choreography.md](one-take-choreography.md).

For **same-aspect** reorders (filtering or sorting identical cards), use `flipAnimate(cards, mutateFn, { preset: 'spatial', scale: false })` from [assets/forma-spring.js](../assets/forma-spring.js) so items only translate.

---

## 5. Sidebar collapse without text squish (bug 2)

Animating `width` on wrapping text re-flows it every frame. Keep the inner panel at a fixed width inside `overflow: hidden` and fade it out (about 90ms) before the shell closes:

```css
.sidebar-shell {
  width: 260px; overflow: hidden; flex-shrink: 0;
  transition: width 240ms var(--ease-out);
}
.sidebar-inner {
  width: 260px; /* fixed, so text never re-wraps */
  opacity: 1; transform: translate3d(0, 0, 0);
  transition: opacity 160ms ease-out 70ms, transform 220ms var(--ease-out);
}

/* Collapse: contents fade first, then the shell closes */
.sidebar-shell[data-collapsed="true"] {
  width: 0px;
  transition: width 180ms var(--ease-exit) 50ms;
}
.sidebar-shell[data-collapsed="true"] .sidebar-inner {
  opacity: 0; transform: translate3d(-12px, 0, 0); pointer-events: none;
  transition: opacity 90ms ease-out, transform 160ms var(--ease-exit);
}

@media (prefers-reduced-motion: reduce) {
  .sidebar-shell { transition: none; }
  .sidebar-inner, .sidebar-shell[data-collapsed="true"] .sidebar-inner {
    transform: none; transition: opacity 140ms ease-out;
  }
}
```

---

## 6. Scroll reveals without a flash (bug 6)

Common bug: below-the-fold content renders visible, then an `IntersectionObserver` class starts it at `opacity: 0`, so the text blinks out and replays. Hide reveal targets **before first paint**:

```html
<!-- In <head>, before the stylesheet paints -->
<script>
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('motion-ready');
  }
</script>
```

```css
/* Pre-hide only when JS runs and reduced motion is off */
.motion-ready [data-reveal]:not([data-revealed="true"]) { opacity: 0; transform: translate3d(0, 14px, 0); }
[data-reveal] { transition: opacity 280ms ease-out, transform 320ms var(--ease-out); }
[data-reveal][data-revealed="true"] { opacity: 1; transform: translate3d(0, 0, 0); }

@media (prefers-reduced-motion: reduce) {
  .motion-ready [data-reveal]:not([data-revealed="true"]) { opacity: 1; transform: none; }
}
```

```js
export function initZeroFlashReveals() {
  const nodes = [...document.querySelectorAll('[data-reveal]')];
  // Reveal anything already in the initial viewport straight away
  for (const el of nodes) {
    if (el.getBoundingClientRect().top < window.innerHeight * 0.96) el.dataset.revealed = 'true';
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.revealed = 'true';
      io.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  nodes.filter((el) => el.dataset.revealed !== 'true').forEach((el) => io.observe(el));
  return () => io.disconnect();
}
```

---

## 7. Accordions and form feedback

Use `grid-template-rows: 0fr → 1fr` with `overflow: hidden` on the inner wrapper, not hard-coded heights. An invalid field gets a short shake, or an outline under reduced motion.

```css
.accordion-body {
  display: grid; grid-template-rows: 0fr; opacity: 0;
  transition: grid-template-rows 165ms var(--ease-exit), opacity 130ms var(--ease-exit);
}
.accordion-item[data-open="true"] .accordion-body {
  grid-template-rows: 1fr; opacity: 1;
  transition: grid-template-rows 240ms var(--ease-out), opacity 180ms ease-out;
}
.accordion-body > div { overflow: hidden; }

@keyframes micro-shake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  22%      { transform: translate3d(-5px, 0, 0); }
  48%      { transform: translate3d(4px, 0, 0); }
  74%      { transform: translate3d(-2px, 0, 0); }
}
.field-invalid { animation: micro-shake 230ms var(--ease-out); }

@media (prefers-reduced-motion: reduce) {
  .accordion-body, .accordion-item[data-open="true"] .accordion-body { transition: opacity 140ms ease-out; }
  .field-invalid { animation: none; box-shadow: 0 0 0 2px var(--color-danger, #c4322a); }
}
```

For a submit button that turns into a success state, stack both labels in one grid cell so the width holds.

---

## 8. Skeletons, streaming content and View Transitions

Shimmer with a `::after` layer and `transform`, not `background-position`. Wrap view swaps in `document.startViewTransition()`; plain fade under reduced motion.

```css
.skeleton {
  position: relative; overflow: hidden;
  background: var(--surface-muted, #e6e4df); border-radius: 6px;
}
.skeleton::after {
  content: ""; position: absolute; inset: 0;
  transform: translate3d(-100%, 0, 0);
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.55) 50%, transparent 100%);
  animation: shimmer-sweep 1550ms linear infinite;
}
@keyframes shimmer-sweep { to { transform: translate3d(100%, 0, 0); } }

::view-transition-old(root) { animation: vt-out 150ms var(--ease-exit) both; }
::view-transition-new(root) { animation: vt-in 230ms var(--ease-out) both; }
@keyframes vt-out { to   { opacity: 0; transform: translate3d(-8px, 0, 0); } }
@keyframes vt-in  { from { opacity: 0; transform: translate3d(8px, 0, 0); } }

@media (prefers-reduced-motion: reduce) {
  .skeleton::after { animation: none; display: none; }
  ::view-transition-old(root) { animation: vt-fade-out 140ms ease-out both; }
  ::view-transition-new(root) { animation: vt-fade-in 140ms ease-out both; }
  @keyframes vt-fade-out { to   { opacity: 0; } }
  @keyframes vt-fade-in  { from { opacity: 0; } }
}
```
