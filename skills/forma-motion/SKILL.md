---
name: forma-motion
description: >-
  Design, build and check interface motion: press feedback, popovers, dialogs,
  drawers, tabs, accordions, page transitions and scroll-driven sequences.
  Defaults to CSS ease-out transitions with shorter exits, uses springs only for
  drag and throw gestures, and covers reduced-motion handling and overlay focus
  and scroll behaviour. Includes a headless-Chrome checker (`--audit`,
  `--scroll-film`, `--action`, `--timeline`) that catches real motion bugs.
  Use when adding, reviewing or debugging UI motion (为界面设计、实现和检查动效：
  按压反馈、弹层、对话框、抽屉、标签页、手风琴、页面切换与滚动叙事；默认使用 CSS
  缓出曲线，弹簧只用于拖拽与甩动，处理减少动态效果偏好与弹层焦点/滚动锁定，并用
  无头 Chrome 脚本检查真实的动效问题). Do not use for backend logic, non-visual
  refactors, or static layout work with no motion.
metadata:
  version: "4.0.0"
  standalone: true
  compatibility: "Node.js 22+ (no npm dependencies); a local Chrome/Chromium is needed for --audit, --scroll-film and --action/--timeline capture."
---

# Forma Motion

Motion in an interface has three jobs: confirm that input was received, show where things came from and went, and stay correct when the user clicks fast, scrolls back, uses the keyboard, or has asked for reduced motion. If an animation does none of these, cut it.

The skill works on its own: a runtime checker, [scripts/motion_check.mjs](scripts/motion_check.mjs), and an optional spring/FLIP helper, [assets/forma-spring.js](assets/forma-spring.js), neither needing npm.

---

## Motion follows the design

1. **Animate what is already there** — the page's real type, imagery and product UI. With `forma-ui` or `forma-landing`, the visual design is decided first; motion supports it.
2. **Don't draw fake objects to animate.** No hand-drawn SVG phones or bottles standing in for the product. Animate the real UI, photography or content; keep SVG for icons, marks, charts and diagrams.
3. **Let each step rest.** In a scroll sequence, every chapter gets a still moment where its copy is fully readable before the next transition.

## How much motion, by surface type

- **Tool / workspace** (dashboards, admin, editors, docs, forms): short functional motion only — press feedback, overlays, disclosures, state changes. No scroll choreography, parallax or smooth scrolling.
- **Persuasion page:** designed together with the page (`forma-landing` + `forma-ui`). A signature scroll sequence or interactive demo, consistent entrances and micro-interactions, all verified with `--audit` and `--scroll-film`.
- **Existing codebase**: match the motion tokens and libraries already in use; fix bugs before adding anything new.
- **Small edit**: don't add motion that wasn't asked for.

---

## Choosing a tool

| Need | Tool | Notes |
| :--- | :--- | :--- |
| Press feedback, overlays, tabs, view changes | CSS transitions; View Transitions or `clip-path: inset(...)` for morphs | The default: one ease-out curve in, one faster curve out ([principles-and-feel.md](references/principles-and-feel.md)). |
| Drag, swipe, throw; mid-flight retargeting | [assets/forma-spring.js](assets/forma-spring.js) (`animateSpring`, `flipAnimate`) | Only with real gesture velocity to carry over, or stiff detents. Not for ordinary clicks. |
| Scroll sequences on a persuasion page | Vanilla `render(p)` + small rAF loop, or GSAP + ScrollTrigger | Render as a pure function of progress so it reverses cleanly; vendor libraries locally ([one-take-choreography.md](references/one-take-choreography.md)). |
| Smooth scrolling (Lenis) | Off by default | Only if a persuasion-page concept truly needs it; never on a tool / workspace, form or table. |
| Ambient light or shaders | WebGL2 with static fallback | Only if the concept asks. Cap `devicePixelRatio` at 2, pause offscreen, still frame under reduced motion. |

---

## Rules that always apply

1. **Acknowledge presses within 100ms** — pointer-down and keyboard activation respond in a few frames (45–80ms, `scale(0.97–0.985)` or a surface change).
2. **Overlays open from their trigger and animate out.** Popovers and menus travel 4–8px from the trigger and scale from about 0.96, never `scale(0)`. Closing is a transition, not an instant `display: none`.
3. **Animate `transform`, `opacity`, `clip-path`.** Avoid `transition: all` and animating `width`, `height`, `top` or `left` on text or media containers.
4. **Reduced motion:** remove movement, scaling, parallax, pinning and loops; keep 120–180ms opacity fades. Don't use the `0.01ms !important` reset — it causes hard cuts and can stop `transitionend` firing, leaving overlays stuck.

## Six common bugs and their fixes

Code for each is in [interaction-patterns.md](references/interaction-patterns.md).

1. **Aspect-ratio morphs** (card → detail): `clip-path: inset(t r b l round R)` + uniform scale, never `scale(sx, sy)` with different values.
2. **Sidebar text re-wrapping:** fade contents first (80–120ms) or slide a fixed-width inner panel; don't animate `width` on wrapping text.
3. **Overlays breaking under fast clicks:** close on a guarded `transitionend` with a fallback timer cancelled on reopen, or a CSS `visibility` transition; never a bare `setTimeout`.
4. **Dialogs losing focus or scrolling the page:** remember the trigger, focus inside, lock scroll, close on `Escape` and scrim click, restore focus on close.
5. **No reduced-motion handling:** opacity fades with `transform: none`; with GSAP, tear down pinned triggers (and Lenis, if used) via `gsap.matchMedia()`.
6. **Flashing scroll reveals:** hide below-fold targets before first paint (inline `<head>` script or CSS class gate).

---

## References

| File | Read when | Covers |
| :--- | :--- | :--- |
| [principles-and-feel.md](references/principles-and-feel.md) | Choosing curves, durations, springs; reduced motion | Ease-out vs springs, two-curve setup, timing table, spring presets, reduced-motion equivalents |
| [interaction-patterns.md](references/interaction-patterns.md) | Building UI components | Buttons, segmented controls, popovers, dialogs/drawers, sidebars, morphs, reveals, accordions, skeletons, View Transitions |
| [one-take-choreography.md](references/one-take-choreography.md) | Building a scroll sequence | Pure `render(p)` (vanilla or GSAP), chapter timing, legibility, card-to-sheet morph, reduced-motion fallback |
| [motion-audit.md](references/motion-audit.md) | Checking motion in a browser | `motion_check.mjs` modes and flags, rule IDs, reading the output |
| [assets/forma-spring.js](assets/forma-spring.js) | Gesture velocity handoff or detents | ESM exports `PRESETS`, `solveSpringStep`, `animateSpring`, `flipAnimate`, `observeScrollProgress` |
| [scripts/motion_check.mjs](scripts/motion_check.mjs) | Auditing or capturing frames | Node 22+ CLI: `--audit`, `--scroll-film`, `--action`, `--timeline`, `--steps`, `--static-only`, `--dry-run` |

---

## Checking your work

Static CSS checks miss most motion bugs; test in headless Chrome.

```bash
# 1. Runtime audit: Escape, focus, scroll lock, fast clicks, distortion, reveal flash, reduced motion
node scripts/motion_check.mjs ./index.html --audit --out .forma-motion/audit

# 2. Scroll film: 12 forward frames from 0% to 100%, then back to 50% to test reversibility
node scripts/motion_check.mjs ./index.html --scroll-film "#one-take-stage" --out .forma-motion/scroll-film

# 3. Scripted actions with a frame timeline
node scripts/motion_check.mjs ./index.html \
  --action "click:#open-drawer" \
  --action "spam:#open-drawer" \
  --timeline 500 --interval 40 \
  --out .forma-motion/drawer-qa

# 4. Static lint only, when Chrome isn't available
node scripts/motion_check.mjs ./src --static-only
```

Ship when `<out>/motion-report.json` and the images (`contact-sheet.png`, `scroll-film.png`) show:

- **No runtime errors:** `overlay-no-exit`, `overlay-scale-zero`, `overlay-rapid-stuck`, `non-uniform-scale`, `scroll-flash-replay`, `reduced-motion-ignored`, `overlay-reduced`.
- **No overlay warnings:** `overlay-focus`, `overlay-scroll-lock`, `overlay-esc`, `overlay-timer-desync`, `overlay-exit-slower`.
- **A reversible scroll film** (if there is a scroll sequence): `reversibilityDelta.reversible` is `true` — frame 7 (50% going down) and frame 13 (50% coming back up) match.
