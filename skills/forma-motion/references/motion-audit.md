# Motion Audit & Runtime Accident Inspection (v2.0)

Static CSS rules cannot catch a `setTimeout` timer race on a 60ms double-click, a dialog that drops focus to `<body>`, a card morph stretching typography with non-uniform scale, or a scroll reveal that flashes to `opacity: 0` when entering the viewport.

[scripts/motion_check.mjs](../scripts/motion_check.mjs) is a standalone headless Chrome **Runtime Motion Accident Inspector** and **Reversible Scroll-Film Capturer** backed by a lightweight static linter.

---

## 1. CLI Modes & Common Commands

### A. Live Runtime Accident Inspector (`--audit`)

Auto-discovers interactive overlays (dialogs, drawers, popovers, sheets), tabs, accordions, and scroll stages in headless Chrome, runs 60fps in-page rAF telemetry + 60ms rapid-click stress tests + scroll-flash probing + CDP emulated `prefers-reduced-motion: reduce`:

```bash
node scripts/motion_check.mjs ./index.html --audit --out .forma-motion/audit
```

### B. 13-Frame Reversible One-Take Scroll Film (`--scroll-film <selector>`)

Scrolls `<selector>` smoothly across 12 forward stops (`0% -> 100%`, with **Frame #7** at exact `50%`), then reverses back to `50%` on **Frame #13**, stitching `<out>/scroll-film.png` and computing `reversibilityDelta` between Frame #7 and Frame #13:

```bash
node scripts/motion_check.mjs ./index.html \
  --scroll-film "#one-take-stage" \
  --size desktop \
  --out .forma-motion/scroll-film
```

### C. Targeted Stress Actions & Real-Time Timeline (`--action` + `--timeline`)

Combine repeatable `--action` commands (`click:<sel>`, `hover:<sel>`, `spam:<sel>` [5× rapid clicks @ 50ms], `key:<Key>`, `scroll:<y|pct%>`, `wait:<ms>`, `fill:<sel> <val>`) with continuous `--timeline <ms>` capture (or legacy `--steps` + `--frames` + `--interval`):

```bash
# Stress-test drawer opening & rapid 5x spam over a 500ms timeline
node scripts/motion_check.mjs ./index.html \
  --action "click:#open-drawer" \
  --action "spam:#open-drawer" \
  --timeline 500 --interval 40 \
  --out .forma-motion/drawer-qa

# Combined full QA pass (audit + scroll-film + static lint in one Chrome session)
node scripts/motion_check.mjs ./index.html \
  --audit \
  --scroll-film "#one-take-stage" \
  --out .forma-motion/full-qa
```

### D. Decoupling Serve Root (`--root`) & Workspace Hygiene

When inspecting nested prototypes or exploration pages (e.g. `.forma-ui/<task>/explore/dir-a.html`) that reference shared project assets, pass `--root <dir>` to explicitly set the local HTTP static-server root independently of `--out`. When omitted, `motion_check.mjs` automatically resolves the nearest enclosing project root (`package.json` / `plugin.json` / `.git`). If `--root` is not an ancestor of the target HTML file, it warns and falls back safely to the auto-detected root.

```bash
node scripts/motion_check.mjs .forma-ui/landing-refresh/explore/dir-a.html \
  --root . \
  --audit \
  --out .forma-ui/landing-refresh/shots
```

### E. Fast Static-Only & Dry-Run Modes (No Browser Required)

```bash
node scripts/motion_check.mjs ./src --static-only --out .forma-motion/lint
node scripts/motion_check.mjs ./index.html --root . --audit --scroll-film "#stage" --dry-run
```

---

## 2. Runtime Accident Rules (`--audit`)

Every finding inside `runtime.audit.findings` targets an objective production malfunction rather than subjective taste:

| Rule ID | Severity | What It Detects in Live Chrome | Engineering Fix |
| :--- | :---: | :--- | :--- |
| **`overlay-no-exit`** | `error` | Overlay vanishes immediately (`<= 28ms`, 0 exit frames / active animations) on close (`display: none` pop-out). | Keep mounted during exit transition; hide on guarded `transitionend` or CSS `visibility` delay. |
| **`overlay-scale-zero`** | `error` | Overlay pops in from `scale < 0.5` (e.g. `scale(0)` -> `scale(1)`). | Start surfaces at `scale(0.95–0.98)` with `4–10px` origin travel. |
| **`overlay-rapid-stuck`** | `error` | Rapid `open -> 60ms -> close` leaves overlay stuck open, OR `close -> 60ms -> reopen` lets a stale `setTimeout` hide the reopened overlay. | Replace bare timers with an interruptible state machine that cancels pending close watchers on reopen. |
| **`non-uniform-scale`** | `error` | Element containing text/media applies `scaleX !== scaleY` (`|sx/sy - 1| > 0.08`), stretching copy or imagery. | Use uniform micro-scale + `clip-path: inset(t r b l round R)` or `flipAnimate({ scale: false })`. |
| **`scroll-flash-replay`** | `error` | Below-fold element starts initially visible (`opacity > 0.8`) then drops to `< 0.25` when scrolled into view and replays. | Pre-hide reveal targets synchronously before first paint (see Recipe #6 in [interaction-patterns.md](interaction-patterns.md)). |
| **`reduced-motion-ignored`** | `error` | Continuous or long (`> 200ms`) spatial transform animations keep running under CDP emulated `prefers-reduced-motion: reduce`. | Stop spatial loops/transforms under `@media (prefers-reduced-motion: reduce)`. |
| **`overlay-reduced`** | `error` | Overlay still animates spatial translation (`> 6px`) or scaling (`> 0.025`) under emulated `prefers-reduced-motion: reduce`. | Set `transform: none` under reduced motion while preserving gentle `120–180ms` opacity crossfades (never `0.01ms !important`). |
| **`overlay-timer-desync`** | `warning` | Declared CSS exit transition (`>= 80ms`) is abruptly snapped hidden (`< 65%` elapsed, still `opacity > 0.15`) by a mistimed `setTimeout`. | Listen for `transitionend` with a safety fallback strictly longer than exit duration. |
| **`overlay-exit-slower`** | `warning` | Overlay exit duration exceeds its entrance duration (`exit > enter + 25ms`). | Shorten exit transitions to `60–70%` of entrance duration using `--ease-exit`. |
| **`overlay-focus`** | `warning` | Modal/drawer opens without moving focus inside, OR closes and drops focus to `BODY` instead of restoring `lastTrigger`. | Capture `lastTrigger`, move focus inside on open, restore `lastTrigger.focus()` on close. |
| **`overlay-scroll-lock`** | `warning` | Scrollable background page still scrolls while a modal/drawer is open. | Lock `document.documentElement.style.overflow = 'hidden'` while modal is open and restore on close. |
| **`overlay-esc`** | `warning` | Pressing `Escape` fails to close an open overlay. | Bind `keydown` for `Escape` on active overlays. |

---

## 3. Static Linter Rules (`staticFindings`)

Static linting stays focused on structural hazards and avoids blocking false positives:

| Rule ID | Severity | Scope & Exemptions |
| :--- | :---: | :--- |
| **`missing-reduced-motion`** | `error` | Emitted when transitions/animations exist with no `@media (prefers-reduced-motion: reduce)`, Tailwind `motion-reduce:`, or JS `matchMedia` handling (comment-stripped!). |
| **`transition-all`** | `warning` | Flags `transition: all` / Tailwind `transition-all`. |
| **`layout-thrashing-animation`** | `warning` | Flags layout geometry (`width`, `height`, `top`, `left`, `margin`, `padding`, `font-size`) in transitions/`@keyframes`/WAAPI; **exempts `max-height`/`min-height`** accordion transitions. |
| **`sluggish-duration`** | `warning` | Advisory warning for transitions `>= 500ms`. |
| **`linear-ui-easing`** | `warning` | Advisory warning for `linear` on non-continuous UI transitions (exempts `visibility 0ms linear`, `infinite` loops, and `animation-timeline`). |

---

## 4. Reading `motion-report.json`, `scroll-film.png` & `contact-sheet.png`

### `motion-report.json` Summary Fields

```json
{
  "summary": {
    "target": "./index.html",
    "mode": "audit+scroll-film",
    "staticErrors": 0,
    "staticWarnings": 0,
    "reducedMotionPresent": true,
    "runtimeErrors": 0,
    "runtimeWarnings": 0,
    "auditPassed": true,
    "reversibilityDelta": 0.0012,
    "scrollReversible": true
  },
  "staticFindings": [],
  "runtime": {
    "audit": { "discoveredTriggers": 7, "discoveredOverlays": [...], "passed": true, "findings": [] },
    "scrollFilm": {
      "selector": "#one-take-stage",
      "framesCaptured": 13,
      "contactSheet": "/abs/path/scroll-film.png",
      "reversibilityDelta": { "forwardFrame": 7, "reverseFrame": 13, "diffRatio": 0.0012, "reversible": true }
    }
  }
}
```

### Visual Inspection Checklist

1. **`scroll-film.png` (One-Take Reversibility)**:
   - Compare **Frame #07 (`FWD 50% REF`)** directly against **Frame #13 (`REV 50%`)**. Both frames should look visually indistinguishable (`diffRatio <= 0.015`). High delta exposes one-way latched triggers or non-reversible CSS class toggles.
   - Scan Frames `#01` through `#12`: verify smooth continuous protagonist progression across `K0 -> K1 -> K2`, clean chapter dead-bands (no double-exposed overlapping headlines), and zero text distortion.
2. **`contact-sheet.png` (Interactive Timing)**:
   - **Frame #01–#02 (`0–80ms`)**: Confirm immediate Frame-1 onset (`cubic-bezier(0.22, 1, 0.36, 1)` reaches ~21.5% at 16ms).
   - **Mid-flight (`80–240ms`)**: Confirm trigger-origin expansion, decoupled scrim/surface, and sharp typography.
   - **Tail (`240–400ms`)**: Confirm decisive settle (`Δ%` tapering smoothly to `0.00%`) without lingering drift or rubbery bounce.
