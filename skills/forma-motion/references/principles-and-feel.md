# Principles & Feel Calibration (v2.0)

Responsive motion is decided in the **first 48 milliseconds** (Frames 1–3 at 60Hz) and proven by **zero engineering accidents** under rapid clicks, scroll reversals, keyboard navigation, and reduced-motion preferences.

---

## 1. CSS Exponential Deceleration First (Frame 1–3 Mathematical Proof)

Most UI interactions start from a discrete click or keypress (`initial velocity v0 = 0`), not from an active finger drag. Comparing a native CSS exponential ease-out curve against browser-default `ease` and zero-initial-velocity springs over a standard `320ms` spatial transition reveals why native CSS ease-out feels decisively sharper on Frame 1:

| Elapsed Time (60Hz Frame) | Editorial Ease-Out `cubic-bezier(0.22, 1, 0.36, 1)` | Tool Ease-Out `cubic-bezier(0.23, 1, 0.32, 1)` | Default CSS `ease` `(0.25, 0.1, 0.25, 1)` | `spatial` Spring (`k=320, c=32, m=1`, `v0=0`) | `gentle` Spring (`k=200, c=27, m=1`, `v0=0`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`16ms` (Frame 1)** | **`21.5%`** | **`21.0%`** | `3.3%` | `3.5%` | `2.2%` |
| **`32ms` (Frame 2)** | **`40.1%`** | **`39.8%`** | `9.5%` | `11.7%` | `7.7%` |
| **`48ms` (Frame 3)** | **`55.4%`** | **`55.7%`** | `18.5%` | `22.2%` | `15.1%` |
| **`80ms` (Frame 5)** | `76.5%` | `77.5%` | `40.9%` | `44.5%` | `32.0%` |
| **`128ms` (Frame 8)** | `91.7%` | `92.5%` | `68.3%` | `71.3%` | `55.5%` |

### Why the Math Matters
- **Exponential ease-out starts at maximum slope** (`dy/dt(0) = 1 / 0.22 ≈ 4.55`): by Frame 1 (`16ms`), the element has already traveled **21.5%** of its path — roughly **6× farther** than browser `ease` (`3.3%`) or a `v0 = 0` spatial spring (`3.5%`). Your eye registers instant cause-and-effect before the pointer even finishes lifting.
- **Zero-initial-velocity springs accelerate quadratically** (`x(t) ≈ ½(k/m)t²`) from rest, creating a visible "wind-up" lag on standard button clicks and drawer opens unless stiffness is extreme (`detent`, `k=1200, m=0.5`) OR the spring inherits non-zero velocity from a live pointer drag/throw.
- **Zero Architecture Tax**: Default to native CSS transitions with **two global curves** (one signature ease-out + one faster accelerated exit). Reach for [assets/forma-spring.js](../assets/forma-spring.js) only when **velocity inheritance** (drag/swipe release, mid-flight retargeting) or **tactile mechanical detents** justify JS physics.

---

## 2. The Two-Curve Global Token Budget

Stop inventing ten unrelated curves per stylesheet. Lock one signature entrance/morph curve and one brisk accelerated exit curve at `:root`:

```css
:root {
  /* Choose ONE signature ease-out for the product's register: */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1); /* Gallery, brand, editorial landings */
  --ease-tool:      cubic-bezier(0.23, 1, 0.32, 1); /* High-density SaaS, consoles, tools */
  --ease-out:       var(--ease-editorial);

  /* ONE accelerated exit curve — paired with 30–40% shorter duration than entrance */
  --ease-exit:      cubic-bezier(0.55, 0, 1, 0.45);

  /* Reduced-motion gentle opacity crossfade (NEVER 0.01ms !important!) */
  --dur-reduced:    150ms;
  --ease-reduced:   ease-out;
}
```

### Why Exits Run 30–40% Shorter
Arriving surfaces need deceleration time (`220–320ms`) so the user can track where new controls came from. Departing surfaces are already dismissed mentally; running `--ease-exit` (`cubic-bezier(0.55, 0, 1, 0.45)`) at **60–70% of the entrance duration** clears the viewport briskly without feeling cut off.

---

## 3. Timing Budget by Interaction Class

| Interaction Class | Enter Duration | Exit Duration (30–40% Faster) | Distance / Scale Budget | Curve / Mechanism |
| :--- | :---: | :---: | :--- | :--- |
| **Micro-press & button detent** | `45–80ms` | `110–140ms` (release) | `scale(0.97–0.985)` or `translateY(0.5px)` | CSS `--ease-tool` (or `detent` spring) |
| **Toggle, checkbox, segmented tab pill** | `160–220ms` | `110–150ms` | Sliding indicator / subtle fade | CSS `--ease-tool` |
| **Tooltip & anchored popover / menu** | `160–210ms` | `100–140ms` | `4–8px` from trigger origin, `scale(0.96 -> 1)` (NEVER `< 0.5`) | CSS `--ease-out` / `--ease-exit` |
| **Dialog, modal & side drawer** | `240–320ms` | `150–200ms` | Dialog `scale(0.97 -> 1)` + `10px`; Drawer edge slide + independent scrim | CSS `--ease-out` / `--ease-exit` |
| **Mobile bottom sheet** | `260–320ms` | `170–210ms` | `translateY(100% -> 0)` + velocity handoff on drag release | CSS enter/exit + `forma-spring.js` on swipe |
| **Cross-aspect card -> detail morph** | `280–360ms` | `190–230ms` | Uniform micro-scale + `clip-path: inset(t r b l round R)` | CSS / WAAPI (NEVER non-uniform `scaleX !== scaleY`) |
| **Zero-squish sidebar collapse** | `220–280ms` | `160–200ms` | Fade inner copy `80–120ms` first, or slide fixed-width inner inside clip | CSS `--ease-tool` + opacity sequencing |
| **Accordion disclosure** | `200–260ms` | `140–180ms` | `grid-template-rows: 0fr -> 1fr` (or small `max-height`) + opacity | CSS `--ease-out` / `--ease-exit` |
| **One-Take scroll stage** | Scrubbed `0..1` | 1:1 reversible | Pure `render(p)` with damped scroll-follow `0.16` | See [one-take-choreography.md](one-take-choreography.md) |
| **Continuous loading** (spinner, shimmer) | `750–900ms` / `1500ms` | `140ms` opacity fade | Rotational / `::after` transform translate | `linear infinite` |

---

## 4. When to Use Springs (`assets/forma-spring.js`)

Use [assets/forma-spring.js](../assets/forma-spring.js) selectively — **only** when a continuous physical velocity or mid-flight reversal cannot be modeled cleanly by CSS transitions:

1. **Swipe-to-dismiss sheets & draggable drawers**: Pointer release velocity (`px/s`) hands off directly into `animateSpring({ from, to, velocity, preset: 'spatial' })`.
2. **Rapidly retargeted sliding indicators / scrubbers**: Calling `controller.setTarget(next)` preserves live velocity across rapid clicks.
3. **High-stiffness mechanical detents**: `detent` (`k=1200, c=50, m=0.5`) hits `18.4%` by Frame 1 and `95%` by `100ms` with `0%` overshoot.

| Preset Name | Stiffness ($k$) | Damping ($c$) | Mass ($m$) | Damping Ratio ($\zeta$) | 95% Travel / 99% Visual Settle | Overshoot | Best Use |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **`detent`** (`tactile-detent`) | `1200` | `50` | `0.5` | `1.02` | `100ms` / `159ms` | `0%` | Mechanical press release, haptic switch thumb |
| **`crisp`** | `580` | `44` | `0.8` | `1.02` | `183ms` / `262ms` | `0%` | Retargetable tool indicator, workspace popover |
| **`snappy`** | `460` | `34` | `0.85` | `0.86` | `161ms` / `228ms` | `0.5%` | Sliding segmented-control pill with velocity handoff |
| **`spatial`** | `320` | `32` | `1.0` | `0.89` | `223ms` / `305ms` | `0.2%` | Swipe-released bottom sheets, draggable drawers |
| **`gentle`** | `200` | `27` | `1.0` | `0.95` | `312ms` / `421ms` | `0%` | Damped editorial gallery pan/zoom |

---

## 5. Compositor Discipline & Real Engineering Accidents

Shift your mental model from "aesthetic nitpicks" to **preventing real engineering accidents**:

| Accident Class | What Breaks in Production | Engineering Fix |
| :--- | :--- | :--- |
| **Non-uniform scaling (`scaleX !== scaleY`)** | Naive FLIP `scale(first.w/last.w, first.h/last.h)` stretches text, avatars, and icons like rubber. | Use `clip-path: inset(t r b l round R)` + uniform micro-scale (`scale(s, s)`). |
| **Squished sidebar text** | Animating `width` or `grid-template-columns` onto fluid children re-wraps paragraphs every frame. | Fade inner content out in `80–120ms` first, or keep inner width fixed and slide inside `overflow: hidden`. |
| **Instant overlay pop-out / `setTimeout` race** | Toggling `display: none` kills exit animation; hiding via fixed `setTimeout(300)` breaks on 60ms double-click spam or cuts off a 350ms transition. | Use a guarded `transitionend` + safety fallback state machine that cancels stale hides on re-open. |
| **Modal focus drop & scroll bleed** | Closing a modal drops focus to `<body>`, `Escape` does nothing, or the background scrolls underneath. | Save `lastTrigger`, move focus inside, lock body scroll, bind `Escape`, restore `lastTrigger.focus()`. |
| **Scroll flash-replay** | Below-fold elements start at `opacity: 1`, then JS adds an animation class when scrolled in, causing a jarring flash to `0` and replay. | Pre-hide reveal targets synchronously before first paint (`<head>` inline class) or keep them static. |
| **Pop-from-zero (`scale(0)`)** | Popovers and dialogs expanding from `scale(0)` look cartoonish and explode text size from unreadable pixels. | Always start surfaces at `scale(0.94–0.97)` paired with tight `4–10px` origin translation. |

---

## 6. True `prefers-reduced-motion: reduce` Parity

### Explicitly Ban the `0.01ms !important` Hack

Never paste this legacy snippet into a production codebase:

```css
/* FORBIDDEN ANTI-PATTERN — DO NOT USE */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Why `0.01ms !important` is a bug factory:**
1. It turns calm surface transitions into jarring hard cuts that feel glitchy rather than accessible.
2. It breaks `transitionend` / `animationend` state machines in browsers that drop sub-millisecond transitions without firing events, leaving overlays stuck or orphaned.
3. It strips subtle non-vestibular opacity cues that help users track where a dialog or toast appeared.

### What True Reduced-Motion Parity Does Instead

**Eliminate spatial travel, scaling, parallax, and continuous loops — preserve gentle `120–180ms` opacity crossfades and instant geometry:**

| Motion Pattern | Full-Motion Behavior | True Reduced-Motion Equivalent |
| :--- | :--- | :--- |
| **Button press detent** | `scale(0.975)` + surface shift (`55ms`) | `transform: none`; immediate surface/border shift (`120ms` color/opacity) |
| **Popover / tooltip / context menu** | Origin-anchored `translateY(6px) scale(0.96)` (`180ms`) | `transform: none`; gentle `140ms ease-out` opacity crossfade |
| **Dialog / drawer / bottom sheet** | Edge slide or `scale(0.97)` (`260ms`) + scrim | `transform: none`; gentle `160ms ease-out` opacity crossfade |
| **Card -> detail `clip-path` morph** | Uniform scale + `clip-path: inset(...)` (`300ms`) | `clip-path: none; transform: none`; `160ms` opacity crossfade |
| **Zero-squish sidebar collapse** | Width/slide + staggered fade (`240ms`) | Instant width snap + `140ms` opacity crossfade |
| **One-Take scroll stage** | Continuous damped `render(p)` across `K0->K1->K2` | Clean static stacked chapters or instant chapter switch with `150ms` opacity fade |
| **Scroll reveal** | `16px` rise + opacity fade | `transform: none`; already visible (`opacity: 1`) or pure `160ms` opacity fade |
| **Loading shimmer / ambient loop** | Sweeping `translate3d` shimmer (`1550ms`) | Stop sweeping motion; calm static muted surface (or very subtle static border cue) |

```css
/* CLEAN REDUCED-MOTION PATTERN — preserves 120–180ms opacity crossfades */
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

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
