# Interaction Mechanics, Motion Guardrails & Real-Browser Verification

Open this file when implementing transitions/interactive mechanics, running Chrome verification, or executing an independent blind review.

---

## 1. Motion discipline & 6 engineering guardrails

Default to **native CSS transitions/keyframes + tone-matched `cubic-bezier`** (e.g., crisp exponential ease-out `cubic-bezier(0.22, 1, 0.36, 1)` for responsive entrances; accelerated exits `30–40%` shorter than entrances). Do **not** blanket every UI transition in zero-initial-velocity `linear()` springs — reserve springs (`physics.js` / `motion.css`) for velocity-handoff drag/flick, sliding active indicators, or deliberately tactile widgets, and scale overshoot by area (large drawers/sheets ≤ 1–2%; small icons/pills up to 10–15%).

Avoid these 6 real-world interaction bugs:
1. **No layout-property animation**: never transition `width`, `height`, or `grid-template-columns` on content-bearing panels/sidebars (causes text squishing and reflow). Use `transform`, `opacity`, `clip-path: inset(...)`, or fixed-width inner content with outer clip.
2. **No non-uniform scale on text/media**: never stretch text or images with mismatched `scale(sx, sy)` during container morphs.
3. **Interruptible overlay exits**: never rely on bare `setTimeout` to hide modals/drawers (rapid toggle clicks leave overlays stuck). Cancel pending close timers on re-open or finish via `transitionend` + safe fallback.
4. **Complete modal & lightbox a11y loop**: always set `html, body { overflow-x: clip }` and call `focus({ preventScroll: true })` when moving focus into a transitioning slide-over drawer (so the browser never horizontally scrolls toward an off-canvas `translateX(100%)` transform), store `{ triggerEl, triggerSelector }`, lock background scroll, close **only the topmost active overlay** on `Escape` (never double-dismiss an underlying detail view), support `ArrowLeft`/`ArrowRight` on gallery lightboxes without scrolling the background, and restore focus resiliently (`if (triggerEl?.isConnected && triggerEl.offsetParent !== null) triggerEl.focus(); else (document.querySelector(triggerSelector) || fallbackToolbarButton)?.focus();`) so `Escape` never drops focus to `<body>` even if filtering or submission re-rendered the trigger row.
5. **Respectful `prefers-reduced-motion: reduce`**: strip translation, scale, and loops while preserving calm `120–160ms` `opacity`/color fades. Never use `animation-duration: 0.01ms !important` globally, and disable `:active` scale via `transform: none; scale: none;` (not `scale: 1`).
6. **Zero-seam scroll & filter transitions**: pre-hide scroll-reveal elements before first paint (never flash-visible then fade-reset), and use absolute positioning + `pointer-events: none` on exiting clones so remaining grid/list items do not jump.

---

## 2. Optional zero-dependency primitives (`primitives/`)

Import or copy only the specific file your interaction needs — zero aesthetic CSS bundled:
- **`physics.js`**: analytical frame-rate-independent 2nd-order spring (`stepSpring`), `FORMA_PHYSICS` (`crisp` / `balanced` / `bouncy`), `attachTactileLens` (sliding active pill/tab indicator), `attachDragSpring` (pointer velocity handoff + rubber clamping).
- **`motion.css`**: CSS `linear()` spring curves (`--f-ease-spring-crisp/balanced/bouncy`), `.f-intent-zone` / `.f-intent-target` hover/focus/touch-safe reveal base, respectful reduced-motion defaults.
- **`safe-triangle.js`**: `createSafeTriangleMenu` (`110ms` open delay, `220ms` close delay, geometric diagonal Safe Triangle from parent row to submenu).
- **`intent.js`**: `initIntentZones` (scroll-proximity reveal) and `createThemeController` (click-origin circular View Transition helper).

---

## 3. Real-Chrome visual verification (`check_visual.mjs`)

Match `--size` to the product's actual target viewport(s) instead of assuming two fixed ratios: single-device apps check only that device; responsive web checks primary + opposite viewport (plus `1280x720` 16:9 laptop or `tablet` `768x1024` when multi-column/dense layouts carry risk). `--size` accepts `desktop` (`1440x900`), `tablet` (`768x1024`), `mobile`/`phone` (`390x844`), or any `WxH` (`1280x720`, `1920x1080`, `400x600@2x`). `--steps` supports `click`, `hover`, `fill`, `key`, `scroll`, and `wait` on the first target viewport:

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "err: click #open; fill #email bad; click [type=submit]; wait 200" \
  --steps "closed: key Escape; wait 220" \
  --out .forma-ui/shots
```

Clear all visual-truth failures first: console/page errors, broken images (on initial load and every `--steps` interactive state), horizontal overflow at target viewports, overlapping or occluded controls, silent custom-font fallback, and unreadable text contrast. Also inspect and clear `[ADVISORY]` diagnostics (accidental `10–80px` single-screen vertical spills, fold-sliced headings/CTAs at `1440×900` / `1280×720` / `390×844`, CJK 1–2 char orphan tail lines, high bordered-box/pill density, `Escape` dropping focus to `<body>`, plus AI-slop advisories: linkless explanatory footers, long (4+ item) or per-row repeated `·` chains, CJK text in a bare `monospace` stack with no explicit CJK partner, `01 /` & ALL-CAPS kickers / `FIG. 01` hero stickers, decorative `border-left` strips, boxed right-column split hero frames, unbalanced heading wraps or CJK words split across heading lines, clipped table cells/row actions, card-in-card nesting, flat text-only tiles, orphan option-grid cells, grid holes, empty first-screen bands, small reading/control text, and bottom bars covering content).

**Multi-view & stateful flow checklist**: when an app spans multiple views, filters, view toggles, detail pages, or lightboxes, do not stop at `hero.png` — chain `--steps` (and check `desktop`, `1280x720`, and `mobile`) to capture and verify:
- Lead/home hierarchy (dominant cover/lead focal point, sequenced progression, mixed portrait/landscape framing, uneven title lengths);
- Index filter + `Grid ↔ List` toggle confirming the active filter persists and List mode scans compactly in aligned columns;
- Scroll down in index (`scrollY > 0`) → open detail view (starts at top, shows full metadata/essay/gallery/captions) → open lightbox (`object-fit: contain`) → `key ArrowRight` (image & caption step) → `key Escape` (closes lightbox only, detail stays open) → return to index confirming `viewMode`, `activeFilter`, and exact `scrollY` are restored in `report.json`.

Then **open every PNG at 100%** and verify what automation misses:
1. **3-second & Don't-make-me-read test**: on non-reading UIs, protagonist, state, and primary action must be scannable by layout, visual magnitude, and keywords alone — if understanding the screen requires reading prose sentences (fails 480px masked-text scan), simplify and encode visually.
2. **Wrapping & orphans**: no stray 1–2 char CJK orphan lines, no broken numbers+units, no clipped labels.
3. **Numeric-to-visual calibration**: gauges, needle positions, progress bars, and summary counters match their printed numbers accurately, and paired tabular numbers align cleanly across rows.
4. **Calm & hierarchy**: no card-in-card clutter, no repeated noisy status pills, aligned vertical anchor lines, and zero redundant helper copy that fails the deletion test.
5. **Interactive & narrow-viewport parity**: overlays/drawers close cleanly (including `Escape` + focus return), and inputs/primary actions stay reachable on the narrowest supported viewport.

---

## 4. Independent blind visual & UX review protocol

For new screens, major overhauls, or read-only reviews (skip for small explicit edits):

- **Handoff package & strict reviewer isolation**: give a fresh subagent (zero build history) ONLY the screenshots (desktop + mobile + key states), the user's original task brief, explicit constraints/brand invariants, and the path to `<skill>/references/mechanisms-and-verify.md` (Section 4). Explicitly instruct the reviewer subagent: *"Follow ONLY this review checklist and inspect ONLY the provided PNG screenshots — do NOT read HTML/CSS/JS source files and do NOT load other globally installed UI skills."* **Do not** pass source code, rationalizations, or prior scores.
- **Reviewer checks (in order)**:
  1. **Veto check** (blocks shipping, caps score ≤ 7): unreadable text at 100%, placeholder visual/copy, failing the **"swap the product name"** test (swapping to an unrelated product still looks unchanged on a persuasion page, or missing operational focus on a workspace), or failing the **3-second test** at 480px thumbnail width.
  2. **Defects & AI-slop check**: broken states, boxed-in-box nesting, repeated colored pills, awkward CJK wraps, weak focus/error recovery, linkless spec-recap/explanatory `<footer>`s, long, mixed-type, or slogan `·` chains (short 2–3 item same-kind metadata and name 间隔号 are fine), `01 /` or ALL-CAPS English kickers over Chinese headings, `FIG. 01 / PLATE 01` hero stickers, CJK small text left to a bare `monospace` fallback, decorative `border-left` colored patches, default 50/50 boxed-photo split heroes, or lukewarm beige-terracotta single-skin convergence.
  3. **Craft & retention**: list top ≤ 5 concrete fixes by impact (position → evidence → observable pass criterion), plus **1–2 strengths to preserve** so revisions do not flatten distinctive choices.
  4. **Score (1–10)** on new screens/overhauls (no score on brownfield polish — audit strictly against existing brand spec instead).
- **UX walkthrough** (when the screen has forms, filters, or multi-step flows): verify from the live page that a primary task completes, persists/updates state cleanly, and recovers from invalid input.
