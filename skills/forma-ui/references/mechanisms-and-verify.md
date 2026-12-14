# Interaction Mechanics, Motion Guardrails & Real-Browser Verification

Open this file when implementing transitions/interactive mechanics, running Chrome verification, or executing an independent blind review. Examples use web terms (CSS, DOM, Chrome); on other platforms apply the same judgment through the platform's equivalents (see SKILL.md §0).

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

### Shared-element transitions (object continuity)
Also known as Magic Move, container transform, hero animation, matched geometry, or shared layout animation: one object visibly travels from its old position and size to its new one, so the eye follows it instead of watching one screen fade out and another fade in.

- **Use it for one object that persists across two states**: card → detail dialog/drawer/page, thumbnail → lightbox, cover or avatar → detail header, search chip → expanded field, mini player → full player, a filtered or re-sorted item gliding to its new slot. Morph that protagonist plus at most 1–2 parts attached to it (title, price); everything else rides the default root crossfade. **Skip it** when the two states share no object, on high-frequency updates (typing, live ticks, hover), and on dense workspaces where experts repeat the action all day — there a ≤ 150ms fade or an instant swap is faster.
- **Native first, existing stack first**: same-document View Transitions (`document.startViewTransition`) run in current Chromium, Safari, and Firefox; cross-document MPA transitions (`@view-transition { navigation: auto; }`) have narrower support. Feature-detect both and treat them as enhancement (unsupported → instant update). In an existing codebase use the mechanism it already ships (Motion `layoutId`, Astro `transition:name`, the router's view-transition option) rather than adding a second one. Hand-rolled FLIP (measure first/last rect → invert with `transform` → play) is only for same-container moves, and must obey guardrail 2.
- **Recipe** — name only the moving element, only for this transition:
  ```js
  // Load data and decode images BEFORE calling: the page is frozen while `update` runs.
  function morph(fromEl, update, getToEl, name = 'subject') {
    if (!document.startViewTransition) return Promise.resolve(update());
    const move = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (move) fromEl.style.viewTransitionName = name;   // old state: the clicked item only
    let toEl;
    const vt = document.startViewTransition(async () => {
      if (move) fromEl.style.viewTransitionName = '';
      await update();   // DOM final when this resolves (React: flushSync; Vue: await nextTick()); keep it ≲100ms
      toEl = move && getToEl();
      if (toEl) toEl.style.viewTransitionName = name;   // new state: its counterpart only
    });
    const clear = () => { if (toEl) toEl.style.viewTransitionName = ''; };
    vt.finished.then(clear, clear);
    vt.ready.catch((e) => { if (e.name !== 'AbortError') console.error('morph skipped:', e.message); });
    return vt.updateCallbackDone;                       // move focus after this, not after the animation
  }
  // open:  morph(card.querySelector('.card-media'), () => openDetail(id), () => detail.querySelector('.detail-media'))
  // close: morph(detail.querySelector('.detail-media'), () => closeDetailAndRestoreScroll(), () => cardFor(id).querySelector('.card-media'))
  ```
  ```css
  ::view-transition-group(subject) { animation-duration: 320ms; animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1); }
  /* aspect change (square thumb → 16:9 lead): clip, never stretch */
  ::view-transition-old(subject), ::view-transition-new(subject) { height: 100%; object-fit: cover; overflow: clip; }
  /* add ONLY when both states show the same image (thumb → lightbox): no ghosting, the sharper new frame covers the old.
     Card → panel with different content keeps the default crossfade. */
  ::view-transition-old(subject), ::view-transition-new(subject) { animation: none; mix-blend-mode: normal; }
  ```
- **Gotchas**: (1) a name must belong to exactly one rendered element in each state — a static `view-transition-name` on every card skips the whole transition (`InvalidStateError`), so name just in time as above; for many items reflowing at once (filter/sort) use `view-transition-name: match-element` + a shared `view-transition-class` where supported. (2) Snapshots are flat images: a title that changes font size scales as a blurred bitmap and crossfades into a doubled ghost — keep it the same size in both states (`width: fit-content` so its box matches) or leave text out of the morph and fade it in after the media lands. (3) The return trip restores filter, view mode, and scroll position **inside** the update callback, so the card is captured where the user left it. (4) On a native `<dialog>`, run the return morph from a `keydown` Escape handler that calls `preventDefault()` — the `cancel` event cannot always be prevented, so the dialog closes before the old state is captured and the morph collapses into a fade. (5) Duration follows travel distance: 200–250ms for in-place moves, 280–400ms for card → detail, the return 30–40% shorter; no overshoot on large surfaces. (6) Reduced motion leaves the element unnamed, so only a short root crossfade remains.

---

## 2. Optional zero-dependency primitives (`primitives/`)

Import or copy only the specific file your interaction needs — zero aesthetic CSS bundled:
- **`physics.js`**: analytical frame-rate-independent 2nd-order spring (`stepSpring`), `FORMA_PHYSICS` (`crisp` / `balanced` / `bouncy`), `attachTactileLens` (sliding active pill/tab indicator), `attachDragSpring` (pointer velocity handoff + rubber clamping).
- **`motion.css`**: CSS `linear()` spring curves (`--f-ease-spring-crisp/balanced/bouncy`), `.f-intent-zone` / `.f-intent-target` hover/focus/touch-safe reveal base, respectful reduced-motion defaults.
- **`safe-triangle.js`**: `createSafeTriangleMenu` (`110ms` open delay, `220ms` close delay, geometric diagonal Safe Triangle from parent row to submenu).
- **`intent.js`**: `initIntentZones` (scroll-proximity reveal) and `createThemeController` (click-origin circular View Transition helper).

---

## 3. Real-Chrome visual verification (`check_visual.mjs`)

Match `--size` to the product's actual target viewport(s) instead of assuming two fixed ratios: single-device apps check only that device; responsive web checks primary + opposite viewport (plus `1280x720` 16:9 laptop or `tablet` `768x1024` when multi-column/dense layouts carry risk). Without `--size` a run covers `desktop,mobile`. `--size` accepts `desktop` (`1440x900`), `tablet` (`768x1024`), `mobile`/`phone` (`390x844`), or any `WxH[@dprx][:desktop|:mobile]` (`1280x720`, `400x600@2x`, `960x480:desktop`): DPR defaults to 2, and a size whose short side is ≤ 520px is emulated as a touch phone unless `:desktop` overrides it (`:mobile` forces touch on any size). Screenshots are `<viewport>--hero.png`, `--full.png`, and one `--<label>.png` per chain that runs to its end; when two requested sizes share a name, the DPR and/or mode is appended (`960x600-1x--hero.png`, `960x480-mobile--hero.png`).

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "err: click #open; fill #email bad; click [type=submit]; expect #email-error" \
  --steps "closed: key Escape; expect !#signup-dialog" \
  --out .forma-ui/shots
```

**`--steps "[@scope] [label:] action; action; …"`** (repeatable) — **one chain = one audited state**: actions check that their target is really operable as they run, `expect` checks explicit outcomes, and the full visual audit runs once at the end of the chain. To audit a middle state of a flow, split it into several chains.
- `click <selector>`: scrolls only when the target is not fully in view, then requires it to be visible, enabled (`:disabled`, including disabled fieldsets, fails), not inert, accepting pointer events, and hit at its center — a hit on a descendant or on a transparent layer that receives input counts. Touch viewports tap. A covered target fails and names the element on top; an in-view target under a fixed bar counts as covered, so `scroll <selector>` first where a user would scroll it clear.
- `hover <selector>`: a real pointer move after the same hit test; N/A on touch viewports.
- `fill <selector> <value>`: the first whitespace splits selector and value (the value keeps its inner spaces; omit it to clear). Works on text inputs, textareas, and `<select>` (the value must match an enabled `<option>`); disabled, read-only, hidden, or unsupported targets fail and the value is left untouched.
- `key <name>`: `Enter`, `Escape`, `Tab`, `Space`, `Backspace`, `Delete`, `Home`, `End`, `ArrowLeft`/`Up`/`Right`/`Down`, or one printable character. Key combinations and function keys are not supported yet.
- `scroll <px|selector>`: real scrolling (the browser fires its own events), then waits for it to settle. `wait <ms>`: whole milliseconds.
- `expect <selector>` / `expect !<selector>`: polls up to 1000ms (every 50ms) until at least one match is visually visible — rendered size, `display`, `visibility`, opacity; pointer events do not matter — or, with `!`, none is; two consecutive passes are required. Assert the painted layer, not a transparent click target. An invalid selector fails the step instead of counting as zero matches. A chain without `expect` only proves its actions ran and its state passed the visual audit — never that the business outcome happened.
- `@scope`: `@mobile` / `@desktop` select by device mode; `@1280x720`, `@960x480:desktop`, `@960x600@1x`, or a viewport name select by the parsed size, where an unspecified DPR or mode matches any. Out-of-scope chains are reported as skipped. A scope matching no requested viewport, or steps with no action this run can perform, is a usage error (exit 1). A chain whose only applicable actions are `wait` next to an N/A action is N/A as a whole and never counts as verified.
- `label:` (ASCII colon, no spaces) names the state; its screenshot uses the label lowercased with each run of characters outside `a–z 0–9 _ -` turned into one `-` (`Café.1` → `caf-1`; an all-non-Latin label falls back to `state`). Repeats become `-2`, `-3`, unlabeled chains are `state`, `state-2`, …, and a `hero` or `full` label is suffixed so it never overwrites those shots.

**Execution & report**:
- Each viewport starts in its own fresh browser context, so cookies and storage are not shared across viewports (earlier versions shared one session per run: sign in or seed state per viewport, e.g. with a scoped chain). Chains run in order on that viewport's page, so each starts from the state the previous one left.
- The initial load and every chain wait for main-frame navigation plus document, stylesheet, script, image, and webfont requests under one budget (default 15s, recorded as `resourceBudgetMs`); XHR, fetch, media, and streams never hold the audit. A click that navigates is followed into the new document before the next action, without replaying it.
- Hard failures, per viewport and per state, each attributed to the phase that caused it: navigation errors or document status ≥ 400; failed or timed-out document, stylesheet, script, or image requests; webfont load failures (`document.fonts`); console errors and uncaught exceptions; broken images; horizontal overflow (`scrollWidth − clientWidth` of the scrolling element), stray `scrollX`, and on phones a layout width that ignores the device width; open dialogs or overlays out of view; overlapping or occluded controls in the active modal layer and open overlays; unreadable contrast.
- A failing action (missing, hidden, disabled, or covered target, failed `expect`, unusable page) stops that viewport's remaining chains (`not-run`) and keeps the evidence (action results and reason, but no state screenshot); other viewports still run. Visual failures do not stop later chains.
- `report.json` keeps one capture per viewport: `initial` with its own verdict, `screenshots.states[]` (status `passed` / `failed` / `skipped` / `n/a` / `not-run`, per-action results, the state's own audit and resources), and the viewport's overall `passed` (initial plus every state that ran; `skipped`, `n/a`, and `not-run` states verify nothing, and the console header counts them apart). The `full` shot and the bottom-bar scroll check never touch an audited state: single-screen pages reuse the hero, tall pages without steps are shot after the initial audit is sealed, and tall pages with steps use a separate one-off page.
- Exit `0`: every applicable check passed. `2`: a check failed (report written). `1`: arguments, configuration, target, or zero-applicable-step errors, or a checker fault; an old `report.json` in the output folder is removed first, so a stale PASS can never be read as this run's result.

Clear all visual-truth failures first: console/page errors, failed documents, stylesheets, scripts, and images, broken images (on initial load and every `--steps` interactive state), horizontal overflow at target viewports, overlapping or occluded controls, webfont load failures, and unreadable text contrast. Also inspect and clear `[ADVISORY]` diagnostics (accidental `10–80px` single-screen vertical spills, fold-sliced headings/CTAs at `1440×900` / `1280×720` / `390×844`, CJK 1–2 char orphan tail lines, high bordered-box/pill density, `Escape` dropping focus to `<body>`, plus AI-slop advisories: linkless explanatory footers, long (4+ item) or per-row repeated `·` chains, CJK text in a bare `monospace` stack with no explicit CJK partner, `01 /` & ALL-CAPS kickers / `FIG. 01` hero stickers, decorative `border-left` strips, boxed right-column split hero frames, unbalanced heading wraps or CJK words split across heading lines, clipped table cells/row actions, card-in-card nesting, flat text-only tiles, orphan option-grid cells, grid holes, empty first-screen bands, small reading/control text, and bottom bars covering content).

**Multi-view & stateful flow checklist**: when an app spans multiple views, filters, view toggles, detail pages, or lightboxes, do not stop at `hero.png` — chain `--steps` (one chain per state to audit; the same chains run on `desktop`, `1280x720`, and `mobile`) and assert each outcome with `expect`:
- Lead/home hierarchy (dominant cover/lead focal point, sequenced progression, mixed portrait/landscape framing, uneven title lengths);
- Index filter + `Grid ↔ List` toggle confirming the active filter persists and List mode scans compactly in aligned columns;
- Scroll down in index (`scrollY > 0`) → open detail view (starts at top, shows full metadata/essay/gallery/captions) → open lightbox (`object-fit: contain`) → `key ArrowRight` (image & caption step) → `key Escape` (`expect !.lightbox; expect .detail`: closes the lightbox only) → return to index and assert the restored view mode and filter with `expect` on the page's own markers (e.g. `expect .index[data-view=list]`, `expect [data-filter=prints][aria-pressed=true]`), then compare the state's `scrollY` in `report.json` with the scroll position before opening.
- Shared-element morphs: temporarily multiply the morph duration ~10× and capture mid-flight frames both ways (`--steps "open-mid: click #card-3; wait 1000"`, then the return via the same Escape/close path users take) — the media travels without stretching, no title doubles or blurs, nothing unrelated flies. The recipe's `console.error` turns a skipped transition (duplicate name, slow callback) into a reported `err`.

Then **open every PNG at 100%** and verify what automation misses:
1. **3-second & Don't-make-me-read test**: on non-reading UIs, protagonist, state, and primary action must be scannable by layout, visual magnitude, and keywords alone — if understanding the screen requires reading prose sentences (fails 480px masked-text scan), simplify and encode visually.
2. **Wrapping & orphans**: no stray 1–2 char CJK orphan lines, no broken numbers+units, no clipped labels.
3. **Numeric-to-visual calibration**: gauges, needle positions, progress bars, and summary counters match their printed numbers accurately, and paired tabular numbers align cleanly across rows.
4. **Calm & hierarchy**: no card-in-card clutter, no repeated noisy status pills, aligned vertical anchor lines, and zero redundant helper copy that fails the deletion test.
5. **Interactive & narrow-viewport parity**: the same chains run on every viewport (scope the ones whose controls differ with `@mobile` / `@desktop`), so overlays/drawers open and close cleanly on each (`expect` / `expect !`, plus `Escape` + focus return) and inputs/primary actions stay reachable on the narrowest supported viewport.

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
