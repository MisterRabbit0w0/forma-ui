---
name: forma-ui
description: >-
  Style-neutral UI/UX design craft, interaction mechanics, and real-browser
  visual verification for AI coding agents. Routes by task scope and surface
  type (persuasion pages, workspaces/dashboards, existing-codebase renovation,
  read-only review), commits concrete product-derived visual decisions before
  coding, pairs native CSS motion with optional zero-dependency engineering
  primitives (spring physics, Safe Triangle menus, intent controls), and checks
  rendered pixels in real Chrome. 风格中立的前端设计与交互工程 Skill：按任务与页面类型路由（说服页、工作台、存量改造、只读评审），写代码前确立基于产品的视觉与状态决策，按需组合零依赖交互机制原语，并以真实 Chrome 渲染与盲看验收交付。
metadata:
  version: "6.1.0"
  compatibility: "Host-neutral SKILL.md (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ and local Chrome for check_visual.mjs. Zero npm or pip dependencies."
---

# Forma UI

Derive the visual language from the product, keep interaction mechanics reusable, and verify real pixels in Chrome.

Forma UI has **no default house aesthetic**. It does not prescribe a fixed palette, font family, corner radius, density, or icon pack. Read little: start with this file, and open only the on-demand reference(s) matched to your surfaces — combine references when an app spans editorial lead surfaces, filterable indexes, and interactive overlays.

---

## 1. Route by scope & surface first

Classify before touching CSS. The task determines the workflow and what "good" looks like.

| Task / Surface | Workflow | Read on demand |
| --- | --- | --- |
| **Small explicit edit** (user named element + exact change: copy tweak, spacing nudge, swap color) | Edit directly. Skip direction ceremony and blind review. Eyeball affected area in viewport if layout/style changed. *(Vague "make it look better" is NOT a small edit.)* | — |
| **Persuasion / Brand / Launch / Editorial page** | Commit the 6 lines below, choose a non-default hero/lead skeleton before writing copy, establish sequenced reading hierarchy and aspect-true domain media, then build, verify, blind-review, and subtract. | [craft-and-direction.md](references/craft-and-direction.md) |
| **Multi-view Content / Catalog / Editorial + Index + Detail** | Combine editorial pacing on the lead surface with distinct browse vs. compact comparative list modes, preserved filter/view/scroll state across detail round-trips, and uncropped keyboard-accessible media viewers. | [craft-and-direction.md](references/craft-and-direction.md), [surfaces-and-usability.md](references/surfaces-and-usability.md), [mechanisms-and-verify.md](references/mechanisms-and-verify.md) |
| **Tool / Dashboard / Settings / Forms / Workspace** | Open directly on real objects & controls: 1-line compact header, first row/controls fully visible in the target viewport, zero marketing hero or explanatory prose. Cover key states, forms, and label-only control copy. | [surfaces-and-usability.md](references/surfaces-and-usability.md) |
| **Existing codebase (Brownfield)** | Pick one track: **Tidy noise** / **Upgrade layout** / **Rework flow**. Keep brand assets, existing CSS variables, component/icon library, routes, and form contracts. Surface `DESIGN.md` conflicts instead of silently overwriting. | [surfaces-and-usability.md](references/surfaces-and-usability.md) |
| **Multi-direction comparison** | Compare directions by grayscale wireframe first; any two directions share **≤ 1 trait** across hero skeleton, typography, palette, and visual anchor. | [craft-and-direction.md](references/craft-and-direction.md) |
| **Read-only UI/UX review** | Inspect real screenshots + flows; report prioritized issues, 3-second test, and score/gaps without modifying files. | [mechanisms-and-verify.md](references/mechanisms-and-verify.md) |

---

## 2. Commit 6 concrete lines before coding

For any new screen, overhaul, or non-trivial component, decide these 6 lines first (in your plan or reply — no extra spec file). Replace vague adjectives ("clean", "premium", "modern") with observable choices; if a line stays vague, it is not decided yet:

1. **User, task & primary viewport**: who uses it, on what primary device, to accomplish what.
2. **Single protagonist & single primary action**: one unmistakable focal subject and one primary action per screen/state; state how secondary actions step back.
3. **Category baseline & deliberate departure**: what structure users already expect (keep it), plus one product-grounded departure (skip if no product reason).
4. **Visual thesis & non-default spatial staging**: commit one unmistakable visual North Star sentence + a spatial skeleton **before** writing copy — full-bleed atmospheric stage (`100vw`), seamless ground-melted borderless object, live-instrument-as-hero, full-width typographic masthead, or direct operational workspace. **Never** default to a 50/50 text-left / boxed-photo-right split unless requested.
5. **Product-derived palette & voice (break single-skin habits)**: commit concrete font families (≤ 2 families + `tabular-nums` mono for numbers/codes/IDs; a deliberate all-mono voice is fine when CJK gets an explicit partner — see craft floor) and domain-true palette polarity — crisp pure white (`#FFFFFF`), cool engineering grey (`#F2F4F7`), stark monochrome, deep optical obsidian (`#090B0E`), or bold editorial color blocks — **never** default to lukewarm stone-beige + terracotta/rust unless existing brand tokens or traditional paper/craft require it.
6. **Motion feel & critical states**: primary action feedback, one state transition's spatial origin, first-entry choreography (if applicable), plus required states (empty, loading, error + recovery, success).

---

## 3. Universal craft floor (applies across all styles)

- **Show, don't make me read**: outside long-form reading/docs, let visual magnitude (inline bars, gauges, scale contrast, state changes), live output, and control form speak so users scan in a glance instead of reading sentences. Front-load verbs/nouns, cap UI copy to one scannable line, and run the deletion test — if removing a line still leaves the user clear, delete it.
- **Media as stage & hero subtraction**: let hero visuals act as spatial structure — full-bleed edge-to-edge stage or seamless ground-melted object matching the canvas hex — never trap a hero image inside a padded rectangular picture frame with `FIG. 01` / `PLATE 01` stickers. Keep persuasion heroes to **Headline + ≤ 1 short lead line + Primary CTA** (never wedge a 3–4 cell spec mini-table between headline and CTA).
- **Surfaces, open 2-col browse grids & tonal contrast**: group by whitespace, tonal shifts, or hairlines — not box-in-box nesting, repeated status pills, decorative `border-left` strips, or one-hue tinted status boxes. Distinguish dense `10+`-row operational queues (compact table + 1 macro distribution graphic when monitoring a fleet) from `4–12`-item text-led browse catalogs (**open, borderless 2-column hairline grid** directly on the canvas so long titles breathe without 4-sided white card boxes or cramped 3-column wraps). **De-noising is not bleaching**: on light or brownfield canvases, anchor contrast with a solid `--brand-primary` (or dark) structural header/band and crisp filled controls, and keep `--brand-accent` on focal conversion CTAs and scarcity cues instead of washing everything into pale white-on-white outlines.
- **Zero AI-slop micro-type, `·` sprawl, or filler footers**: no tracked-out ALL-CAPS English eyebrows or `01 / 02 /` section hats above headings; no `9–11px` micro-labels; no CJK labels or prose left to a bare `monospace` stack (CJK is already full-width, so it silently falls back to whatever system face — either name an explicit CJK partner such as `"PingFang SC", "Noto Sans SC"` in the stack or use a CJK-aligned mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC) when the whole surface commits to a mono voice); use `·` sparingly: fine as proper-name punctuation (`列夫·托尔斯泰`) and for one short run of 2–3 same-kind secondary facts (byline, source + time), but never 4+ item chains, mixed-type chains (category · status · price · hype), hero/eyebrow slogan strings, or per-row chains of 3+ fields that should be aligned columns — if swapping `·` for a space loses nothing, drop it; and **omit `<footer>` completely** on workspaces, consoles, single-flow apps, and any page lacking real cross-page navigation or required legal links (never write linkless explanatory footers repeating specs, counts, legends, or rules).
- **Readability & fold framing are ship gates**: judge type at 100% viewport size (reading body 15–18px, UI 14–16px, dense tools 13–14px; body line-height 1.5–1.75; multiline CJK titles 1.2–1.35). Prevent 1–2 char CJK orphan tails, mid-word 2-char CJK splits, and split number+unit pairs (`nowrap`). On desktop (`1440×900`) and laptop (`1280×720`) single-screen views, eliminate accidental `10–80px` vertical spills and never slice a primary heading or CTA across the fold; on narrow mobile (`390×844`), allow natural vertical scroll (`3–4+` complete rows above fold) instead of cramming all rows into `100vh`.
- **Realistic data, designer icons & verified media (local or direct remote URL)**: write uneven, domain-authentic names, varied title lengths (stress-test short terse titles beside long multi-clause titles without misalignment or ellipsis clipping on primary titles), realistic counts (`1,238`, `+1.83%`), varied timestamps, and concrete action verbs. For **SVG icons**, reuse installed repo icon packages/sprites first; otherwise fetch authentic open-source designer SVGs via `<skill>/scripts/fetch_assets.mjs icons` (inline `<symbol>` sprite, local `.svg`, or verified HTTPS `mask-image`) or use crisp typographic marks (`→ ↗ ×`) — **never** hand-draw complex multi-path `<svg>` icons. For **photography & textures**, use repo assets, host `image-generator` (locking one shared material/geometry/lighting descriptor across multi-angle shots), or `<skill>/scripts/fetch_assets.mjs media` (`--sheet` visual contact sheet across open museums/archives/CC0 textures). Cache locally (`fetch_assets.mjs get --mode local`) when offline delivery or resizing/post-processing is needed; **direct remote HTTPS referencing (`fetch_assets.mjs get --mode remote` or verified font/icon CDNs)** is equally valid for online pages and single-file HTML deliverables once verified hotlink-safe (`HTTP 200`) and `brokenImages: 0` in Chrome — never guess URLs from memory or ship `picsum.photos` / `placehold.co`. In mixed portrait/landscape grids, top-align borderless figure cells (`align-items: start`).
- **Consistent control grammar**: buttons, inputs, tabs, badges, and drawers share one coherent logic for radii, elevation, focus rings, active feedback, and keyboard/touch reachability; keep form submit buttons enabled while editing (`disabled` is reserved for active pending submission or unavailable permissions/stock) so clicking Submit always runs full validation and surfaces inline errors beside every invalid field, and keep mobile action buttons `≥ 36px` tall.
- **Finish with subtraction**: strip filler copy, duplicate metrics, eyebrow pills, and decorative borders that do not strengthen the protagonist or task.

---

## 4. Style-agnostic interaction mechanics (optional)

Default to **native CSS transitions + tone-matched `cubic-bezier`** (exits 30–40% faster than enters; animate `transform`/`opacity`/`clip-path`, never layout properties). Reach for zero-dependency code in [primitives/](primitives/) **only when the interaction actually needs it** — never copy primitives into a page just to use them:

| Mechanic | File | Use only when |
| --- | --- | --- |
| Spring & drag physics | [physics.js](primitives/physics.js) | Velocity-handoff drag/flick, magnetic snap, or sliding active indicator (`attachTactileLens`, `attachDragSpring`, `stepSpring`) |
| Spring curves & reduced motion | [motion.css](primitives/motion.css) | CSS `linear()` 2nd-order spring curves (`crisp` / `balanced` / `bouncy`), `.f-intent-zone` reveal, and respectful `prefers-reduced-motion` |
| Desktop hover submenus | [safe-triangle.js](primitives/safe-triangle.js) | Multi-level desktop menus needing open delay (`110ms`), close delay (`220ms`), and geometric Safe Triangle diagonal forgiveness |
| Intent zones & theme ripple | [intent.js](primitives/intent.js) | Scroll/hover/focus-revealed secondary row actions (`initIntentZones`) or click-origin View Transition switcher (`createThemeController`) |

---

## 5. Real-browser verification & blind check

Never ship from source inspection alone. Render the product's **actual target viewport(s)** in real Chrome (single-device tasks check only that device; responsive web checks primary + opposite viewport, e.g. `--size 1280x720,mobile` or default `desktop,mobile`):

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --size desktop,1280x720,mobile \
  --steps "state: click #trigger; fill #search test; key Escape; wait 220" \
  --out .forma-ui/shots
```

1. **Clear real visual/runtime defects & advisories**: console/page errors, broken images (across every view/gallery, not just screen 1), horizontal overflow, occluded/overlapping controls, silent font fallback, unreadable contrast, plus all `[ADVISORY]` warnings (accidental 100vh spills, fold-sliced headings/CTAs, CJK orphan tails, excessive boxed/pill density, `Escape` dropping focus to `<body>`, and AI-slop advisories: linkless explanatory footers, long or mixed-type `·` chains, CJK in bare monospace stacks, kickers, `border-left` strips, boxed right-column split heroes). On multi-view apps, chain `--steps` across every view mode, filter toggle, detail overlay/lightbox (`ArrowRight`, `Escape`), and back-navigation state/scroll round-trip.
2. **Inspect rendered PNGs at 100% AND at 480px**: pass the **3-second test** (clear protagonist & primary action), check CJK/text wrapping, numeric-to-visual calibration, spacing rhythm, and narrow-screen reachability.
3. **Independent blind review (new screens & overhauls)**: when the host supports isolated subagents, hand screenshots + original brief (no code, no rationale) to a fresh reviewer with the explicit path to `<skill>/references/mechanisms-and-verify.md` (Section 4), instructing it to follow **only** that review checklist and **not** load other globally installed UI skills or read source files.
4. **Honest delivery**: report what changed, which viewports/states were actually verified, any blind-review findings fixed, and anything not verified.

---

## 6. On-demand references (open only when triggered)

- [references/craft-and-direction.md](references/craft-and-direction.md) — persuasion hero skeletons, 5-axis tone & fuzzy-word translation, product-derived color/type/icons, multi-direction divergence test.
- [references/surfaces-and-usability.md](references/surfaces-and-usability.md) — object-led workspaces/dashboards, forms & 8 UI states, settings/control copy discipline (label-is-the-description), brownfield 3-track renovation & `DESIGN.md` conflict rules.
- [references/mechanisms-and-verify.md](references/mechanisms-and-verify.md) — 6 motion engineering guardrails, optional primitives guide, `check_visual.mjs` usage, and blind visual/UX review protocol.
