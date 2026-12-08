# Fast Path — Default 5-Stage 0→1 Workflow

Use this manual for any greenfield screen, landing page, application view, or confirmed single direction where the user did **not** ask for multi-direction comparison (if they want multiple options, start in [design-direction.md](design-direction.md)).

The Fast Path executes the **Surface-Scoped 4-Layer Spine** from [SKILL.md](../SKILL.md) in five crisp stages — respecting the **4-Surface Mode Gate** so Editorial Atmospheric craft never bleeds onto Functional Workspaces, and zero skill silos degrade visual or interactive craft.

---

## Stage 1 — 6-Line Pre-Build Decision Card (Inline, No Spec File)

Before writing HTML/CSS/TSX, lock six falsifiable decisions in an inline **6-Line Pre-Build Decision Card** (never spin up a separate spec document or preemptive `.forma-ui/` directory; see [workdir.md](workdir.md)):

```markdown
1. User & Primary Viewport: <target user role + 1440×900 desktop / 390×844 mobile / both>
2. Protagonist & Primary Action: <the 1 dominant focal artifact + single primary task/CTA>
3. Category Baseline & Deliberate Deviation: <expected orientation preserved; exact product reason for any deliberate departure — never deviate for novelty alone>
4. Surface Mode & Concrete North Star: <Editorial Atmospheric | Functional Workspace | Brownfield> — <concrete material/setting/instrument referent; zero generic adjectives>
5. Typography, Color & Media Source: <bundled OFL assets/fonts/ or repo stack + CJK pairing; prep_occlusion.mjs pixel-sampled vs tonal workspace ladder; real photo/Canvas/WebGL source — zero crude SVG products, zero hero photos on workspaces>
6. Motion & Critical States: <GSAP+ScrollTrigger+Lenis for editorial scroll OR Lenis OFF + crisp CSS cubic-bezier(0.22,1,0.36,1) for workspaces; critical states: loading, empty, error, drawer/modal, 390px mobile>
```

- **Single Confirmation Stop Rule**: Pause for user confirmation **once** after printing this card **only** when confirmation is genuinely needed (undefined brand direction, high-stakes brownfield trade-off, or user asked for a proposal first). When the brief is already clear, print the concise 6-line card and move directly into Stage 2.

---

## Stage 2 — Build the Real Working Slice

Build a complete, responsive, interactive implementation on the first pass — matching the locked Surface Mode ([SKILL.md](../SKILL.md) Section 1):

### Non-Negotiable Build Rules
- **Authentic Typography & Token-First Styling**: Wire real `@font-face` files (`assets/fonts/` or repo fonts — never silent `Georgia` fallback on Editorial Atmospheric pages) and define all surfaces, inks, hairlines, ambient-occlusion shadow tints, radii, and type steps as CSS custom properties (or native project tokens) before styling individual regions.
- **Surface-Matched First Screen**:
  - *Editorial Atmospheric*: pick one deliberate skeleton from [persuasion-skeletons.md](persuasion-skeletons.md), enforce [editorial-atmosphere-bible.md](editorial-atmosphere-bible.md) + [creative-tech-stack.md](creative-tech-stack.md) + [forma-art-landing](../../forma-art-landing/SKILL.md) (straight-on orthographic UI, clean upper air without muddy dark scrims, zero flat inline `<svg>` physical products).
  - *Functional Workspace*: open immediately on live objects/queues beneath a 1-line utility bar ([workspaces-and-dashboards.md](workspaces-and-dashboards.md)). **Zero hero banner, zero hero photography, zero foreground occlusion, zero decorative WebGL, Lenis OFF.**
- **Authentic copy & realistic density**: Populate every label, timestamp, status, table cell, and paragraph with domain-accurate content — including realistic long titles, multi-word CJK/Latin strings, and numeric data in `font-variant-numeric: tabular-nums`.
- **Living interactions, telemetry & kinetics**: Wire real clickable controls, scrubbers, tabs, filters, High-DPI Canvas/chart updates, accessible drawers/modals (interruptible `transitionend` exits, focus restore, scroll lock per [usability-depth.md](usability-depth.md)), and reversible scroll choreography (`gsap.matchMedia()` reduced-motion parity per [forma-motion](../../forma-motion/SKILL.md) on Editorial Atmospheric pages).
- **Responsive from line one**: Design desktop `1440×900` and mobile `390×844` together. Never shrink a desktop multi-column table into an unreadable horizontal-scroll wreck or trap sticky toolbars over small viewports.

---

## Stage 3 — Dual Real-Browser Capture, Font Check & Runtime Accident Audit

Never judge an interface by reading HTML/CSS source code. Render it in headless Chrome via [tools.md](tools.md), isolating captures cleanly under `.forma-ui/<task-slug>/` with `--root .` per [workdir.md](workdir.md):

```bash
# 1. Visual, geometry, contrast, typography, WebGL, anti-slop & copy-stress audit
node <skill>/scripts/inspect_page.mjs <target.html-or-url> \
  --root . \
  --size desktop,mobile \
  --out .forma-ui/<task-slug>/shots \
  --stress-probe

# 2. Whenever motion, drawers, or scroll choreography exist: 12-check runtime audit + 13-frame reversible scroll-film
node <motion-skill>/scripts/motion_check.mjs <target.html-or-url> \
  --root . \
  --audit \
  --scroll-film "<#pinned-stage-selector>" \
  --out .forma-ui/<task-slug>/motion
```

Also verify `report.json -> typography` confirms every declared custom display/UI font loaded (`display-font-fallback` count = `0`) — zero silent fallback to system `Georgia` or `Arial`.

When interactive flows exist (tabs, drawers, modals, form submit, filter state), add repeatable `--steps` so hidden states are rendered and audited too:

```bash
node <skill>/scripts/inspect_page.mjs <target.html-or-url> \
  --size desktop,mobile \
  --out .forma-ui/shots \
  --steps "drawer: click [data-action='open-detail']; wait 220" \
  --steps "filter: click [data-filter='urgent']; wait 150" \
  --stress-probe
```

In **Antigravity**, pair `inspect_page.mjs` (for deterministic `report.json` geometry/contrast/anti-slop telemetry) with the native `browser` subagent when exploring complex multi-step user flows.

### Zero-Tolerance Automated Gate (Fix Before Review)

| `report.json` Section | Blocking Threshold | Required Action |
| :--- | :--- | :--- |
| `issues` | Any `console.error`, uncaught `pageerror`, HTTP `>= 400`, broken `<img>` (`naturalWidth === 0`), or blank `<canvas>` | Fix root cause immediately. Never silence console errors. |
| `geometry` | Horizontal overflow (`scrollWidth > innerWidth`) on desktop or mobile; clipped interactive controls; sibling overlap or click-target occlusion; mobile touch targets `< 40px` | Repair layout grid, `min-width: 0`, text wrapping, z-index layering, and hit-area padding (`>= 44×44px` target, `40px` hard floor). |
| `contrast` | Any visible text failing WCAG 2.1 (`< 4.5:1` normal, `< 3.0:1` large); micro-font `< 12px`; tight body `line-height < 1.2`; overlong prose lines `> 90` chars | Darken ink or adjust tonal surface step; enforce optical type bounds ([visual-language.md](visual-language.md)). |
| `lint` (Anti-Slop) | Nested card-in-card (`>= 2` depth); `>= 4` identical bordered boxes in first fold; `>= 4` repeated same-hue status pills; `> 45%` body/list text at weight `>= 600`; `>= 3` pastel circular icon badges; purple/indigo gradient-clip headings; `>= 2` gratuitous 4px accent left-border callouts | Refactor structure and hierarchy rather than bypassing the check. Apply the Subtraction Checklist in [visual-language.md](visual-language.md). |
| `stressFindings` | Overflow, clipping, or collision under `--stress-probe` (long unbroken Latin + CJK mixed strings) | Add `overflow-wrap: anywhere` / graceful truncation (`text-overflow: ellipsis` + full tooltip/detail) and resilient flex wrapping. |

---

## Stage 4 — Isolated Blind Visual Review, UX Risk Probe & The $2,000 Studio Taste Gate

Authors are blind to their own layout rationalization. Once Stage 3 passes with zero automated blockers (0 visual/DOM/contrast/slop errors and `12/12` passing motion accident checks), run both independent review and the editorial taste bar ([review-protocols.md](review-protocols.md)):

1. **Surface-Scoped $2,000 Studio Buyout Gate** ([blind-visual-reviewer.md](blind-visual-reviewer.md)):
   - *Editorial Atmospheric mode*: Inspect rendered desktop + mobile PNGs (and 13-frame `scroll-film.png`) — confirm real loaded display typography, pixel-locked optical grounding, straight-on orthographic UI, zero crude inline `<svg>` products, and calm studio craft (never a sterile developer wireframe).
   - *Functional Workspace mode*: Confirm live objects/controls own screen one (zero marketing hero banner, zero occluded controls, working 8-state/mobile ergonomics, zero gratuitous Lenis/WebGL/hero-photo bloat). Never penalize a workspace for clean sans typography or skipping decorative photography.
2. **Blind Visual Review** ([blind-visual-reviewer.md](blind-visual-reviewer.md)):
   - Spawn a **fresh isolated subagent** (`invoke_subagent` in Antigravity) with **zero build history**.
   - Pass ONLY: rendered desktop + mobile screenshots, `report.json`, a 2-sentence product goal, and the path to `blind-visual-reviewer.md`. Never pass excuses, implementation notes, or design justifications.
   - Act on the anchored 10-point score:
     - **9.0+**: Eligible for Stage 5 Subtraction Pass and delivery.
     - **7.5 – 8.9**: Execute targeted fixes for every listed Blocking Defect and Major typography/hierarchy flaw; run delta-only re-capture.
     - **< 7.5**: Do not patch cosmetics. Revisit Stage 1 North Star and fix structural layout/hierarchy.
3. **Autonomous UX Risk Probe** ([ux-risk-prober.md](ux-risk-prober.md)):
   - Required for interactive apps, forms, dashboards, drawers, and multi-step flows (skip only for purely static single-fold posters with zero interactive widgets beyond plain links).
   - Hand the fresh prober the live URL/file and `ux-risk-prober.md` **without** a scripted happy path. Let it infer the primary goal and attempt completion, keyboard navigation, mobile reflow, destructive actions, and error recovery.
4. **Anti-Drift Stop Rule**: When running optional multi-round 9/10 polish (max 3 rounds), snapshot the highest-scoring build. If a subsequent round plateaus or drops in score, revert to the peak snapshot and stop.
5. **Host Fallback**: If the host lacks isolated subagents or image viewing, run `inspect_page.mjs --stress-probe`, inspect every `report.json` finding manually, view saved screenshots if vision is available, and honestly disclose the limitation in Stage 5.

---

## Stage 5 — Subtraction Pass & Honest Delivery

Before finishing, inspect the rendered desktop and mobile screenshots with one ruthless question: **"What can I delete so the remaining signal hits harder?"**

### Mandatory 60-Second Subtraction Pass
- Remove at least **two** non-essential elements that survived Stage 2 (redundant subtitles, filler eyebrow tags, duplicate borders around already grouped lists, secondary shadows, decorative divider icons, or unrequested summary badges).
- Verify spacing rhythm tightens or breathes more intentionally after deletion.
- Re-run `inspect_page.mjs` on only the touched viewports (delta re-capture) and confirm zero regressions in `report.json`.

### Final Delivery Format
1. **Delivered Artifacts**: Clickable paths to created/modified files and key screenshot/report outputs.
2. **Honest Verification Ledger**:
   - Viewports, `document.fonts` loaded families, and interactive states actually captured.
   - `inspect_page.mjs` `report.json` summary (`issues`, `geometry`, `contrast`, `lint`, `stressFindings`) and `motion_check.mjs --audit --scroll-film` results (when motion/scroll exists).
   - Blind visual score (if run) + resolved defects; UX risk findings (if run); **$2,000 Studio Editorial Taste Gate** assessment.
   - Explicit notice of anything **not** verified (e.g., if Chrome or vision was unavailable).
3. **Next Steps (Max 3, Numbered)**: Concrete options with exact scope and cost (e.g., *1. Migrate approved prototype to React components (`src/components/...`, medium effort)*).

---

## Fast Path Failure Modes to Avoid

| Failure Mode | Why It Fails | Correct Move |
| :--- | :--- | :--- |
| Polishing before checking `report.json` | Wastes effort styling a layout that overflows at 390px or fails contrast. | Clear Stage 3 automated blockers first. |
| Explaining your design choices to the Blind Reviewer | Poisons independence and induces sycophantic 9/10 scores. | Strip all author rationale from the handoff packet. |
| Adding badges/cards to fix a "boring" screen | Accumulates AI slop without fixing scale contrast or focal composition. | Increase display-to-body contrast, tighten grid tension, or upgrade the single Visual Anchor. |
| Infinite micro-tweaking across 6 rounds | Introduces regressions and burns user time. | Hard cap at 3 polish rounds with Anti-Drift Stop Rule. |
