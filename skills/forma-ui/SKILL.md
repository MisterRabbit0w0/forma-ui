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
  version: "6.0.0"
  compatibility: "Host-neutral SKILL.md (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ and local Chrome for check_visual.mjs. Zero npm or pip dependencies."
---

# Forma UI

Derive the visual language from the product, keep interaction mechanics reusable, and verify real pixels in Chrome.

Forma UI has **no default house aesthetic**. It does not prescribe a fixed palette, font family, corner radius, density, or icon pack. Read little: start with this file, and open **at most one** on-demand reference matched to your task.

---

## 1. Route by scope & surface first

Classify before touching CSS. The task determines the workflow and what "good" looks like.

| Task / Surface | Workflow | Read on demand |
| --- | --- | --- |
| **Small explicit edit** (user named element + exact change: copy tweak, spacing nudge, swap color) | Edit directly. Skip direction ceremony and blind review. Eyeball affected area in viewport if layout/style changed. *(Vague "make it look better" is NOT a small edit.)* | — |
| **Persuasion / Brand / Launch / Editorial page** | Commit the 6 lines below, choose a non-default hero skeleton before writing copy, build, verify, blind-review, subtract. | [craft-and-direction.md](references/craft-and-direction.md) |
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
4. **Five-axis tone**: place the product on `quiet↔loud`, `raw↔refined`, `airy↔dense`, `light↔heavy`, `playful↔solemn` with product evidence — never flatten an expressive or dense product back into quiet minimalism.
5. **Product-derived visual system**: concrete font stack (≤ 2 families + mono when tabular/code), ground/surface/accent/state colors and *why they belong to this product*, visual anchor, corner/edge grammar, and icon family/stroke (or typographic symbols).
6. **Motion feel & critical states**: primary action feedback, one state transition's spatial origin, first-entry choreography (if applicable), plus required states (empty, loading, error + recovery, success).

---

## 3. Universal craft floor (applies across all styles)

- **Show, don't make me read**: outside long-form reading/docs, let visual magnitude (inline bars, gauges, scale contrast, state changes), live output, and control form speak so users scan in a glance instead of reading sentences. Front-load verbs/nouns, cap UI copy to one scannable line, and run the deletion test — if removing a line still leaves the user clear, delete it.
- **Surfaces over borders**: group by whitespace, alignment, and subtle tonal surface shifts — not box-in-box nesting, repeated colored status pills on every row, or decorative pastel icon circles. Reserve hairlines for high-density tables or intentional structural grids.
- **Readability is a ship gate**: judge font size and line-height at 100% real viewport size (reading body 15–18px, UI 14–16px, high-density tools 13–14px; body line-height 1.5–1.75; multiline CJK titles 1.2–1.35). Actively prevent stray 1–2 char CJK orphans and split number+unit pairs (`nowrap`). Never shrink secondary labels below legible contrast just to look "delicate".
- **Realistic product data**: write uneven, domain-authentic names, counts (`1,238`, `+1.83%`), varied timestamps, and concrete action verbs on buttons ("Save draft", "Dispatch now"). Never ship placeholder names, round fake stats, or generic "Learn more".
- **Consistent control grammar**: buttons, inputs, tabs, badges, and drawers share one coherent logic for radii, elevation, focus rings, active feedback, and keyboard/touch reachability.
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
  --size desktop,mobile \
  --steps "state: click #trigger; fill #search test; key Escape; wait 220" \
  --out .forma-ui/shots
```

1. **Clear real visual/runtime defects**: console/page errors, broken images, horizontal overflow, occluded/overlapping controls, silent font fallback, unreadable contrast.
2. **Inspect rendered PNGs at 100% AND at 480px**: pass the **3-second test** (clear protagonist & primary action), check CJK/text wrapping, numeric-to-visual calibration, spacing rhythm, and narrow-screen reachability.
3. **Independent blind review (new screens & overhauls)**: when the host supports isolated subagents, hand screenshots + original brief (no code, no rationale) to a fresh reviewer using [mechanisms-and-verify.md](references/mechanisms-and-verify.md).
4. **Honest delivery**: report what changed, which viewports/states were actually verified, any blind-review findings fixed, and anything not verified.

---

## 6. On-demand references (open only when triggered)

- [references/craft-and-direction.md](references/craft-and-direction.md) — persuasion hero skeletons, 5-axis tone & fuzzy-word translation, product-derived color/type/icons, multi-direction divergence test.
- [references/surfaces-and-usability.md](references/surfaces-and-usability.md) — object-led workspaces/dashboards, forms & 8 UI states, settings/control copy discipline (label-is-the-description), brownfield 3-track renovation & `DESIGN.md` conflict rules.
- [references/mechanisms-and-verify.md](references/mechanisms-and-verify.md) — 6 motion engineering guardrails, optional primitives guide, `check_visual.mjs` usage, and blind visual/UX review protocol.
