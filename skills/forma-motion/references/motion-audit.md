# Motion Audit

Static CSS checks can't see most motion bugs: a timer race on double-click, a dialog that drops focus, a morph that stretches text, a reveal that blinks out. [scripts/motion_check.mjs](../scripts/motion_check.mjs) drives the page in headless Chrome to find them, and also runs a small static linter.

---

## 1. Modes and commands

### Runtime audit (`--audit`)

Finds overlays, tabs, accordions and scroll stages, then measures them frame by frame: open/close ~60ms apart, focus, scroll lock, `Escape`, reveal flashes, and emulated reduced motion.

```bash
node scripts/motion_check.mjs ./index.html --audit --out .forma-motion/audit
```

### Scroll film (`--scroll-film <selector>`)

Scrolls `<selector>` in 12 steps from 0% to 100% (frame 7 = 50%), then back to 50% for frame 13. Writes `<out>/scroll-film.png` and a `reversibilityDelta` comparing frames 7 and 13. `--size` takes `desktop`, `mobile`, `tablet` or `WxH`.

```bash
node scripts/motion_check.mjs ./index.html --scroll-film "#one-take-stage" --size desktop --out .forma-motion/scroll-film
```

### Scripted actions and timelines (`--action`, `--timeline`)

Repeat `--action` per step: `click:<sel>`, `hover:<sel>`, `spam:<sel>` (5 clicks, 50ms apart), `key:<Key>`, `scroll:<y|pct%>`, `wait:<ms>`, `fill:<sel> <value>`. `--timeline <ms>` (40–15000) captures frames into `<out>/contact-sheet.png`; `--interval` and `--frames` tune sampling. The older semicolon-separated `--steps "…"` still works.

```bash
# Open a drawer, then hammer the trigger, capturing 500ms
node scripts/motion_check.mjs ./index.html \
  --action "click:#open-drawer" \
  --action "spam:#open-drawer" \
  --timeline 500 --interval 40 \
  --out .forma-motion/drawer-qa

# Audit and scroll film in one Chrome session
node scripts/motion_check.mjs ./index.html --audit --scroll-film "#one-take-stage" --out .forma-motion/full-qa
```

### Serving from the right root (`--root`)

The local server root defaults to the nearest ancestor with `package.json`, `plugin.json`, `.git`, `pnpm-workspace.yaml` or `pyproject.toml`. For nested prototypes that load shared assets, set `--root` explicitly (independent of `--out`). If it isn't an ancestor of the target, the script warns and falls back.

```bash
node scripts/motion_check.mjs .forma-ui/landing-refresh/explore/dir-a.html \
  --root . --audit --out .forma-ui/landing-refresh/shots
```

### Without a browser (`--static-only`, `--dry-run`)

```bash
node scripts/motion_check.mjs ./src --static-only --out .forma-motion/lint
node scripts/motion_check.mjs ./index.html --root . --audit --scroll-film "#stage" --dry-run
```

`--dry-run` validates arguments and prints the plan without launching Chrome.

---

## 2. Runtime rules (`--audit`)

Each finding in `runtime.audit.findings` is a functional bug, not a taste call. Thresholds are the script's.

| Rule | Severity | What it detects | Fix |
| :--- | :---: | :--- | :--- |
| `overlay-no-exit` | error | Overlay disappears instantly on close (no exit frames or running animation) — a `display: none` pop-out. | Keep it mounted through the exit; hide on guarded `transitionend` or a delayed `visibility`. |
| `overlay-scale-zero` | error | Overlay scales in from below 0.5 (e.g. `scale(0)`). | Start at `scale(0.95–0.98)` with 4–10px of travel from the trigger. |
| `overlay-rapid-stuck` | error | Open → 60ms → close leaves it open, or close → 60ms → reopen lets a stale timer hide it. | Use a state machine that cancels pending close work on reopen. |
| `non-uniform-scale` | error | An element with text or media has X and Y scale differing by more than 8%. | Uniform scale + `clip-path: inset(t r b l round R)`, or `flipAnimate({ scale: false })`. |
| `scroll-flash-replay` | error | A below-fold element starts visible (opacity > 0.8), drops below 0.25 when scrolled into view, then replays. | Hide reveal targets before first paint (bug 6 in [interaction-patterns.md](interaction-patterns.md)). |
| `reduced-motion-ignored` | error | Infinite or long (> 200ms) transform animations still run under emulated reduced motion. | Stop movement and loops in `@media (prefers-reduced-motion: reduce)`. |
| `overlay-reduced` | error | Under reduced motion an overlay still moves more than 6px or scales by more than 0.025. | `transform: none` under reduced motion; keep a 120–180ms opacity fade. Don't use the `0.01ms !important` reset. |
| `overlay-timer-desync` | warning | A declared exit of 80ms or more is cut off before 65% of it has run, while still visibly opaque. | Wait for `transitionend`, with a fallback longer than the exit. |
| `overlay-exit-slower` | warning | Exit takes more than 25ms longer than the entrance. | Make exits 60–70% of the entrance duration with `--ease-exit`. |
| `overlay-focus` | warning | Modal opens without moving focus inside, or closes and leaves focus on `BODY`. | Save the trigger, focus inside on open, restore focus on close. |
| `overlay-scroll-lock` | warning | The page behind an open modal still scrolls. | Set `overflow: hidden` on `<html>` while open; restore on close. |
| `overlay-esc` | warning | `Escape` doesn't close the overlay. | Handle `Escape` on `keydown` while it's open. |

---

## 3. Static rules (`staticFindings`)

Kept narrow to avoid false positives:

| Rule | Severity | Scope |
| :--- | :---: | :--- |
| `missing-reduced-motion` | error | Transitions or animations exist but there's no `prefers-reduced-motion` media query, Tailwind `motion-reduce:`, or JS `matchMedia` check (comments ignored). |
| `transition-all` | warning | `transition: all` or Tailwind `transition-all`. |
| `layout-thrashing-animation` | warning | `width`, `height`, `top`, `left`, `margin`, `padding` or `font-size` in transitions, `@keyframes` or WAAPI. `max-height`/`min-height` accordions are exempt. |
| `sluggish-duration` | warning | Transitions of 500ms or more. Advisory. |
| `linear-ui-easing` | warning | `linear` on non-continuous UI transitions. Exempts `visibility 0ms linear`, infinite loops and `animation-timeline`. Advisory. |

---

## 4. Reading the output

### `motion-report.json`

`summary` holds `staticErrors`, `staticWarnings`, `runtimeErrors`, `runtimeWarnings`, `auditPassed`, `reducedMotionPresent`, `reversibilityDelta` and `scrollReversible`. Details are in `staticFindings`, `runtime.audit.findings`, and `runtime.scrollFilm.reversibilityDelta`:

```json
{ "forwardFrame": 7, "reverseFrame": 13, "diffRatio": 0.0012, "reversible": true }
```

`reversible` is true when `diffRatio` (share of changed pixels) is at most 0.015 and the mean pixel difference at most 0.01.

### Looking at the images

1. **`scroll-film.png`**
   - Frame 07 (`FWD 50%`) and frame 13 (`REV 50%`) should look the same. If they don't, look for one-way flags or classes added on enter and never removed.
   - Frames 01–12 should progress smoothly, with no two headlines visible at once and no distorted text.
2. **`contact-sheet.png`** (from `--timeline`)
   - First one or two frames (0–80ms): the element is already visibly moving. A lag here usually means a slow-starting curve or a spring from rest.
   - Middle (80–240ms): the surface grows from its trigger, the scrim and panel move independently, text stays sharp.
   - End (240–400ms): it settles cleanly — the per-frame change drops to zero without drift or bounce.
