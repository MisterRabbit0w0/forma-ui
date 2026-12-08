# Principles and Feel

Whether motion feels responsive is decided in the first few frames. Whether it holds up is decided by fast clicks, scrolling back, keyboard use and reduced-motion settings.

---

## 1. Use CSS ease-out for clicks and keypresses

Most UI motion starts from a click or keypress, so there is no starting velocity to carry over. That matters for the choice of curve:

- An **exponential ease-out** such as `cubic-bezier(0.22, 1, 0.36, 1)` moves fastest at the start. The element visibly moves in the very first frame, so cause and effect feel immediate.
- The browser's default `ease`, and a **spring starting from rest**, both accelerate slowly at first. On a button or drawer that reads as a short lag before anything happens. A spring only avoids this when it is very stiff (the `detent` preset) or when it inherits velocity from a drag.

So: default to CSS transitions with two curves (below). Reach for [assets/forma-spring.js](../assets/forma-spring.js) only when there is gesture velocity to preserve, a target that changes mid-flight, or a mechanical detent.

---

## 2. Two curves, set once

Don't invent a new curve per component. Define one entrance curve and one exit curve at `:root`:

```css
:root {
  /* Entrance and morphs. (0.23, 1, 0.32, 1) is a near-identical alternative; pick one. */
  --ease-out:  cubic-bezier(0.22, 1, 0.36, 1);

  /* Exit: accelerating, used with a duration 30–40% shorter than the entrance */
  --ease-exit: cubic-bezier(0.55, 0, 1, 0.45);

  /* Reduced-motion fade */
  --dur-reduced:  150ms;
  --ease-reduced: ease-out;
}
```

**Why exits are shorter.** An arriving surface needs time (roughly 220–320ms) so the eye can follow where it came from. A departing surface has already been dismissed; running the exit at 60–70% of the entrance duration clears it without feeling cut off.

---

## 3. Timing by interaction

| Interaction | Enter | Exit | Movement | Mechanism |
| :--- | :---: | :---: | :--- | :--- |
| Button press | 45–80ms | 110–140ms (release) | `scale(0.97–0.985)` or `translateY(0.5px)` | CSS (or `detent` spring) |
| Toggle, checkbox, segmented pill | 160–220ms | 110–150ms | Sliding indicator or fade | CSS |
| Tooltip, popover, menu | 160–210ms | 100–140ms | 4–8px from the trigger, `scale(0.96 → 1)`, never below 0.5 | CSS `--ease-out` / `--ease-exit` |
| Dialog, side drawer | 240–320ms | 150–200ms | Dialog `scale(0.97 → 1)` + ~10px; drawer slides from its edge; scrim fades separately | CSS |
| Mobile bottom sheet | 260–320ms | 170–210ms | `translateY(100% → 0)`; carry drag velocity on release | CSS, plus `forma-spring.js` for swipes |
| Card → detail morph (different aspect ratio) | 280–360ms | 190–230ms | Uniform scale + `clip-path: inset(t r b l round R)` | CSS / WAAPI; never `scaleX ≠ scaleY` |
| Sidebar collapse | 220–280ms | 160–200ms | Fade contents first (80–120ms), or slide a fixed-width inner panel | CSS + opacity sequencing |
| Accordion | 200–260ms | 140–180ms | `grid-template-rows: 0fr → 1fr` (or a small `max-height`) + opacity | CSS |
| Scroll sequence | Scrubbed 0–1 | Reverses exactly | Pure `render(p)` | See [one-take-choreography.md](one-take-choreography.md) |
| Spinner / shimmer | 750–900ms / ~1500ms per loop | 140ms fade | Rotation / `::after` translate | `linear infinite` |

Anything at or above 500ms on a UI transition will feel slow; the static linter flags it.

---

## 4. When to use springs

Use [assets/forma-spring.js](../assets/forma-spring.js) only when CSS can't model the motion cleanly:

1. **Swipe-to-dismiss sheets and draggable drawers.** Pass the release velocity (px/s) into `animateSpring({ from, to, velocity, preset: 'spatial' })`.
2. **Indicators or scrubbers that get retargeted quickly.** Call `controller.setTarget(next)`; current velocity is preserved.
3. **Stiff mechanical detents.** The `detent` preset reaches its target quickly with no overshoot.

Presets (values from `PRESETS` in the helper; `animateSpring` defaults to `crisp`, `flipAnimate` to `spatial`):

| Preset | Stiffness | Damping | Mass | Character | Use for |
| :--- | :---: | :---: | :---: | :--- | :--- |
| `detent` (alias `tactile-detent`) | 1200 | 50 | 0.5 | Very fast, no overshoot | Press release, switch thumb |
| `crisp` | 580 | 44 | 0.8 | Fast, no overshoot | Retargetable indicators, workspace popovers |
| `snappy` | 460 | 34 | 0.85 | Fast, very slight overshoot | Segmented-control pill with velocity handoff |
| `spatial` | 320 | 32 | 1.0 | Medium, barely any overshoot | Swiped bottom sheets, draggable drawers |
| `gentle` | 200 | 27 | 1.0 | Slower, no overshoot | Gallery pan and zoom |

---

## 5. Bugs that actually ship

Treat these as defects, not taste: non-uniform scale on text or media, sidebar text re-wrapping mid-collapse, overlays that close instantly or race a `setTimeout`, modals that drop focus or let the page scroll, scroll reveals that flash, and surfaces that grow from `scale(0)` (start at 0.94–0.97 with 4–10px of travel instead). Fixes and code are in [interaction-patterns.md](interaction-patterns.md); [motion-audit.md](motion-audit.md) lists how the checker detects each.

---

## 6. Reduced motion

### Don't use the global 0.01ms reset

```css
/* Don't do this */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

It causes three problems:
1. Every state change becomes a hard cut, which looks broken rather than calm.
2. Some browsers skip `transitionend` / `animationend` for sub-millisecond transitions, so overlays that wait for those events get stuck.
3. It removes gentle opacity cues that help people see where a dialog or toast appeared.

### What to do instead

Remove movement, scaling, parallax and loops. Keep short opacity fades and change geometry instantly.

| Pattern | Full motion | Reduced motion |
| :--- | :--- | :--- |
| Button press | `scale(0.975)` + surface change (~55ms) | `transform: none`; colour/border change only (~120ms) |
| Popover, tooltip, menu | `translateY(6px) scale(0.96)` from trigger (~180ms) | `transform: none`; 140ms opacity fade |
| Dialog, drawer, sheet | Edge slide or `scale(0.97)` + scrim (~260ms) | `transform: none`; 160ms opacity fade |
| Card → detail morph | Uniform scale + `clip-path` (~300ms) | `clip-path: none; transform: none`; 160ms fade |
| Sidebar collapse | Width/slide + staggered fade (~240ms) | Width snaps; 140ms fade on contents |
| Scroll sequence | Continuous scrubbed `render(p)` | Static stacked chapters, or instant chapter switch with a 150ms fade |
| Scroll reveal | ~16px rise + fade | Already visible, or a plain 160ms fade |
| Shimmer / ambient loop | Sweeping `translate3d` | Stopped; a calm static surface |

```css
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }

  .popover,
  .dialog-surface,
  .drawer-surface,
  .reveal-item {
    transform: none !important;
    clip-path: none !important;
    transition-property: opacity, background-color, border-color;
    transition-duration: 150ms;
    transition-timing-function: ease-out;
  }

  .skeleton::after,
  .ambient-loop {
    animation: none;
  }
}
```
