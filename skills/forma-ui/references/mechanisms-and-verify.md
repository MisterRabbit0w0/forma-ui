# Motion, primitives, and verification

Open this file for transitions and interactive behavior, Chrome verification, or a blind review. Examples use web terms. On other platforms, use the equivalents in SKILL.md §0.

---

## 1. Motion

Use **native CSS transitions and keyframes** with a `cubic-bezier` that fits the tone, e.g. `cubic-bezier(0.22, 1, 0.36, 1)` for entrances. Exits are `30–40%` shorter than entrances. Keep springs (`physics.js` / `motion.css`) for drag and flick with velocity handoff, sliding active indicators, and tactile widgets. Scale overshoot by area: large drawers and sheets ≤ 1–2%, small icons and pills up to 10–15%.

Avoid these 6 bugs:
1. **Animating layout.** Do not transition `width`, `height`, or `grid-template-columns` on panels with content, because text squeezes and reflows. Use `transform`, `opacity`, `clip-path: inset(...)`, or fixed-width content inside a clipping parent.
2. **Stretching text or media.** Do not use mismatched `scale(sx, sy)` during container morphs.
3. **Stuck overlays.** Do not hide modals or drawers with a bare `setTimeout`. Cancel pending close timers on re-open, or finish on `transitionend` with a fallback.
4. **Broken modal focus.** Follow the focus, layer, and lightbox rules in [surfaces-and-usability.md](surfaces-and-usability.md) §2. `ArrowLeft`/`ArrowRight` in a lightbox must not scroll the background.
5. **Reduced motion.** Under `prefers-reduced-motion: reduce`, remove translation, scale, and loops, and keep `120–160ms` opacity and color fades. Do not set `animation-duration: 0.01ms !important` globally. Disable `:active` scale with `transform: none; scale: none;`, not `scale: 1`.
6. **Flashes and jumps.** Hide scroll-reveal elements before first paint. Give exiting clones absolute positioning and `pointer-events: none` so the remaining items do not jump.

### Shared-element transitions
One object travels from its old position and size to its new one. Also called Magic Move, container transform, hero animation, matched geometry, or shared layout animation.

- **Use it when one object persists across two states**: card to detail, thumbnail to lightbox, cover or avatar to detail header, search chip to expanded field, mini player to full player, or a filtered or re-sorted item moving to its new slot. Morph that object plus at most 1–2 attached parts (title, price). Everything else uses the default root crossfade.
- **Skip it** when the states share no object, on high-frequency updates (typing, live ticks, hover), and on dense workspaces where experts repeat the action all day. Use a ≤ 150ms fade or an instant swap there.
- **Mechanism.** In an existing codebase, use what it ships (Motion `layoutId`, Astro `transition:name`, the router's view-transition option). Otherwise use View Transitions. Same-document transitions (`document.startViewTransition`) run in current Chromium, Safari, and Firefox. Cross-document transitions (`@view-transition { navigation: auto; }`) have narrower support. Feature-detect both and fall back to an instant update. Use hand-written FLIP only for moves within one container.
- **Code.** Name only the moving element, only for this transition:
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
- **Details**:
  1. A name belongs to exactly one rendered element in each state. A static `view-transition-name` on every card skips the whole transition (`InvalidStateError`). For many items reflowing at once, use `view-transition-name: match-element` with a shared `view-transition-class` where supported.
  2. Snapshots are flat images, so a title that changes font size blurs and doubles. Keep it the same size in both states (`width: fit-content`), or leave it out and fade it in after the media lands.
  3. On return, restore filter, view mode, and scroll position **inside** the update callback.
  4. On a native `<dialog>`, run the return morph from a `keydown` Escape handler that calls `preventDefault()`. The `cancel` event cannot always be prevented, and then the dialog closes before the old state is captured.
  5. Use 200–250ms for in-place moves and 280–400ms for card to detail. The return is 30–40% shorter. No overshoot on large areas.
  6. Under reduced motion the element stays unnamed, so only a short root crossfade runs.

---

## 2. Optional asset libraries (`assets/`)

Primitives and visual styles are separated into two independent directories under `assets/`. Import or copy only the file you need:

**Primitives (`assets/primitives/`)** have zero dependencies and carry no color palette, font family, or corner radius:
- **`physics.js`**: frame-rate-independent underdamped spring (`stepSpring`), presets `FORMA_PHYSICS` (`crisp` / `balanced` / `bouncy`), sliding active pill or tab indicator (`attachTactileLens`), drag with velocity handoff and rubber clamping (`attachDragSpring`).
- **`motion.css`**: CSS `linear()` spring curves (`--f-ease-spring-crisp/balanced/bouncy`), `.f-intent-zone` / `.f-intent-target` reveal for hover, focus, and touch, reduced-motion defaults.
- **`safe-triangle.js`**: `createSafeTriangleMenu` (`110ms` open delay, `220ms` close delay, Safe Triangle from parent row to submenu).
- **`intent.js`**: `initIntentZones` (reveal on scroll proximity) and `createThemeController` (View Transition that spreads from the click).
- **`glass.css` + `glass.js`**: Liquid Glass optical finish (`.f-glass`, `.f-glass-overlay`, `.f-glass-lens`) deriving tint, Fresnel rim, specular lip, and accent caustic from host tokens, paired with pointer-tracked glint (`attachGlassGlint`). Respects `prefers-reduced-transparency` and `prefers-reduced-motion`.
- **`fluted-glass.css` + `fluted-glass.js`**: ribbed architectural glass (`.f-fluted`, `.f-fluted-overlay`, `.f-fluted-media`) using CSS optics and an optional SVG `feTurbulence` + `feDisplacementMap` injector (`mountFlutedFilter`).
- **`grain.css`**: monochrome inline-SVG paper and film grain overlay (`.f-grain`, `.f-grain-fixed`) that adapts across light, dark, and saturated backgrounds.
- **`ink-wash.js`**: procedural wet-paper watercolor SVG filters (`mountWatercolorFilters`, `watercolorFilterDefs`), tapered hand-ruled dividers (`handRuledLinePath`), 3-layer organic watercolor bars (`brushBarPath`, `renderWatercolorBar`), dip-pen tally stems (`dipPenStemPath`), and irregular ink dots (`organicDotPath`) that take any host color token.

**Style presets (`assets/styles/`)** hold opt-in `[data-style="..."]` CSS token sheets (`paper.css`, `prussian.css` + `prussian.md`, `brick.css`, `night.css`, `cobalt.css`). They define colors, type stacks, radii, shadows, and optional material tuning tokens, with zero layout or motion code. Use them only as explicit references under the Style gate.

---

## 3. Real-Chrome verification (`check_visual.mjs`)

Set `--size` to the product's target viewports. A single-device app checks only that device. Responsive web checks the primary and opposite viewports, plus `1280x720` or `tablet` for multi-column or dense layouts. The default is `desktop,mobile`.

`--size` accepts `desktop` (`1440x900`), `tablet` (`768x1024`), `mobile`/`phone` (`390x844`), or any `WxH[@dprx][:desktop|:mobile]` (`1280x720`, `400x600@2x`, `960x480:desktop`). DPR defaults to 2. A size whose short side is ≤ 520px is emulated as a touch phone unless you add `:desktop`. `:mobile` forces touch on any size. Screenshots are `<viewport>--hero.png`, `--full.png`, and one `--<label>.png` per chain that runs to its end. When two sizes share a name, the DPR or mode is appended (`960x600-1x--hero.png`, `960x480-mobile--hero.png`).

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "err: click #open; fill #email bad; click [type=submit]; expect #email-error" \
  --steps "closed: key Escape; expect !#signup-dialog" \
  --out .forma-ui/shots
```

**`--surface <type>`** adds the checks for one page type. Declare the type you routed to in SKILL.md §1. The checker does not guess it.
- `landing`: persuasion, brand, launch, product, and pricing pages. Reports a first-screen headline at 2× body size or less on wide viewports.
- `article`: articles, docs, and other long-form reading. Reports body lines far past `40ic` / `65ch`.
- Omit it for every other type. These checks are advisories and run on the page as it loads, not after `--steps`.
- Each type is one file in `scripts/surfaces/`. To add a type, add `<type>.mjs` that exports a self-contained `audit(lib)` returning advisory strings.

**`--steps "[@scope] [label:] action; action; …"`** is repeatable. **One chain audits one state**: the full visual audit runs once, at the end of the chain. To audit a state in the middle of a flow, split the flow into several chains.
- `click <selector>`: scrolls only if the target is not fully in view. The target must be visible, enabled (a disabled fieldset counts as disabled), not inert, accepting pointer events, and hit at its center. A hit on a descendant or a transparent input layer counts. Touch viewports tap. A covered target fails and the report names the element on top. If a fixed bar covers the target, `scroll <selector>` first.
- `hover <selector>`: a real pointer move after the same hit test. N/A on touch viewports.
- `fill <selector> <value>`: the first whitespace splits selector and value. Omit the value to clear. Works on text inputs, textareas, and `<select>` (the value must match an enabled `<option>`). Disabled, read-only, hidden, or unsupported targets fail.
- `key <name>`: `Enter`, `Escape`, `Tab`, `Space`, `Backspace`, `Delete`, `Home`, `End`, `ArrowLeft`/`Up`/`Right`/`Down`, or one printable character. No key combinations or function keys.
- `scroll <px|selector>`: real scrolling, then waits for it to settle. `wait <ms>`: whole milliseconds.
- `expect <selector>` / `expect !<selector>`: polls every 50ms for up to 1000ms until at least one match is visible (size, `display`, `visibility`, opacity), or none is. It needs two consecutive passes. Assert the painted layer, not a transparent click target. An invalid selector fails the step. Without `expect`, a chain proves only that its actions ran and its state passed the visual audit.
- `@scope`: `@mobile` / `@desktop` select by device mode. `@1280x720`, `@960x480:desktop`, `@960x600@1x`, or a viewport name select by size, and an omitted DPR or mode matches any. Out-of-scope chains are reported as skipped. A scope that matches no viewport, or steps with no applicable action, exits 1. A chain whose only applicable actions are `wait` beside an N/A action is N/A.
- `label:` (ASCII colon, no spaces) names the state. Its screenshot uses the lowercased label with each run of characters outside `a–z 0–9 _ -` turned into one `-` (`Café.1` becomes `caf-1`, and an all-non-Latin label becomes `state`). Repeats get `-2`, `-3`. Unlabeled chains are `state`, `state-2`, and so on. `hero` and `full` labels get a suffix.

**Execution and report**:
- Each viewport starts in its own browser context, so sign in or seed state per viewport, e.g. with a scoped chain. Chains run in order on that viewport's page, each from the state the previous one left.
- The initial load and every chain wait for navigation plus document, stylesheet, script, image, and webfont requests under one budget (default 15s, recorded as `resourceBudgetMs`). XHR, fetch, media, and streams do not hold the audit. A click that navigates is followed into the new document before the next action.
- Hard failures, per viewport and state:
  - navigation errors or document status ≥ 400
  - failed or timed-out document, stylesheet, script, or image requests, and webfont load failures (`document.fonts`)
  - console errors, uncaught exceptions, broken images
  - horizontal overflow, stray `scrollX`, and on phones a layout width that ignores the device width
  - open dialogs or overlays out of view, and overlapping or occluded controls
  - unreadable contrast
- A failing action stops that viewport's remaining chains (`not-run`) and saves the action results and reason, but no state screenshot. Other viewports still run. Visual failures do not stop later chains.
- `report.json` has one capture per viewport: `initial` with its own verdict, `screenshots.states[]` (status `passed` / `failed` / `skipped` / `n/a` / `not-run`, action results, the state's audit and resources), and an overall `passed`. States marked `skipped`, `n/a`, or `not-run` verify nothing.
- Exit `0`: every applicable check passed. `2`: a check failed and the report was written. `1`: bad arguments, configuration, or target, no applicable step, or a checker fault. The old `report.json` is removed at the start of each run.

Clear hard failures first, then the `[ADVISORY]` lines:
- **Layout**: accidental `10–80px` vertical spills, headings or primary actions cut at the fold, clipped table cells or row actions, orphan option-grid cells, grid holes, empty first-screen bands, bottom bars covering content.
- **Text**: CJK last lines of 1–2 characters, unbalanced heading wraps, CJK words split across heading lines, small reading or control text, text ellipsized to a character or two, more than 12 font sizes on one screen, CJK in bare `monospace`.
- **Template habits**: linkless footers, `·` chains that are long (4+ items) or repeated per row, `01 /` and ALL-CAPS kickers, `FIG. 01` hero labels, `border-left` strips, boxed right-column split heroes, card-in-card nesting, flat text-only tiles, many bordered boxes or pills.
- **Focus**: `Escape` dropping focus to `<body>`.

**Multi-view apps.** Write one chain per state, run the same chains on `desktop`, `1280x720`, and `mobile`, and assert each outcome with `expect`:
- Home: dominant lead, reading rhythm, mixed portrait and landscape framing, uneven title lengths.
- Index: the active filter persists across the `Grid ↔ List` toggle, and List scans in aligned columns.
- Round trip: scroll the index, open a detail (starts at the top, shows metadata, gallery, and captions), open the lightbox (`object-fit: contain`), `key ArrowRight` (image and caption step), then `key Escape` (`expect !.lightbox; expect .detail`). Return to the index and assert the view and filter (e.g. `expect .index[data-view=list]`, `expect [data-filter=prints][aria-pressed=true]`). Compare `scrollY` in `report.json` with the position before opening.
- Shared-element morphs: temporarily multiply the duration ~10× and capture mid-flight frames both ways (`--steps "open-mid: click #card-3; wait 1000"`, then the return through the user's Escape or close path). The media does not stretch, no title doubles or blurs, and nothing unrelated moves. A skipped transition shows up as a reported `err`.

Then **open every PNG at 100%** and check:
1. **3-second test.** On non-reading UIs, the main subject, state, and primary action are clear from layout, size, and keywords, also at 480px with text masked.
2. **Wrapping.** No CJK last lines of 1–2 characters, no split number and unit, no clipped labels.
3. **Graphics match numbers.** Gauges, needles, progress bars, and summary counters match their printed values, and tabular numbers align across rows.
4. **Hierarchy.** No card inside a card, no repeated status pills, aligned vertical edges, no helper copy that fails the deletion test.
5. **Narrow viewports.** Overlays open and close, focus returns after `Escape`, and inputs and primary actions stay reachable at the narrowest supported size. Scope chains with `@mobile` / `@desktop` where controls differ.

---

## 4. Blind visual and UX review

For new screens, overhauls, and read-only reviews. Skip it for small explicit edits.

- **What the reviewer gets.** A fresh subagent gets the screenshots (desktop, mobile, key states), the user's original brief, brand constraints, and the path to `<skill>/references/mechanisms-and-verify.md` §4. Do not pass source code, your reasoning, or earlier scores. Tell it: *"Follow ONLY this review checklist and inspect ONLY the provided PNG screenshots. Do NOT read HTML/CSS/JS source files and do NOT load other globally installed UI skills."*
- **Checks, in order**:
  1. **Veto** (blocks shipping, caps the score at 7): text unreadable at 100%, placeholder visuals or copy, a persuasion page that still works after swapping in another product's name, a workspace with no operational focus, or a failed **3-second test** at 480px.
  2. **Defects**: broken states, weak focus or error recovery, awkward CJK wraps, default 50/50 boxed-photo heroes, a beige-terracotta palette the product does not justify, and the template habits listed in §3.
  3. **Fixes and strengths**: at most 5 fixes by impact, each with position, evidence, and an observable pass criterion, plus 1–2 strengths to preserve.
  4. **Score (1–10)** for new screens and overhauls. For existing-codebase polish, audit against the brand spec without a score.
- **UX walkthrough** (forms, filters, multi-step flows): on the live page, check that a primary task completes, saves its state, and recovers from invalid input.
