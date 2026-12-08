---
name: forma-ui
description: "UI/UX design and front-end craft for AI coding agents: new screens and apps, dashboards and tools, redesigns of existing codebases, DESIGN.md governance, multi-direction exploration, and real-browser review with automated layout, contrast, font, slop-pattern and ship-readiness checks. Routes landing/brand/launch pages to forma-landing and motion work to forma-motion. 界面与交互设计：新页面与应用、后台与工具、存量项目改造、DESIGN.md 规范治理、多方向对比，以及基于真实浏览器截图的评审与自动检查。落地页/品牌页交给 forma-landing，动效交给 forma-motion。Do NOT use for backend/API work, non-visual refactors, or explicit one-line copy/colour edits."
metadata:
  version: "4.0.0"
  compatibility: "Any SKILL.md host (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ with local Chrome/Chromium/Edge for screenshots and checks; Python 3.9+ for compare/token/asset scripts. No npm or pip installs."
---

# Forma UI

Decide before decorating, build the real thing, look at it in a real browser, have someone with fresh eyes review it, then remove what isn't earning its place.

Read little: for most tasks, this file, [fast-path.md](references/fast-path.md) and **one** file matched to the surface below. Open other references only when their situation comes up.

---

## 1. What kind of surface is it?

Classify first. The surface decides what good looks like.

| Surface | Examples | Go to | Good looks like | Don't |
| --- | --- | --- | --- | --- |
| **Persuasion page** | Landing, product marketing, brand site, launch, campaign, waitlist, exhibition | [forma-landing](../forma-landing/SKILL.md) + [forma-motion](../forma-motion/SKILL.md), with this skill's visual language, type and review | A concept that belongs to the product, copy that sells, honest proof, verified motion, shippable details | Ship a template look; invent proof |
| **Tool / workspace** | Dashboard, admin, CRM, editor, queue, docs, settings, forms, catalogue | [workspaces-and-dashboards.md](references/workspaces-and-dashboards.md), [usability-depth.md](references/usability-depth.md) | Opens on the work itself; dense but calm; every state designed | Marketing heroes, smooth-scroll hijacking, decorative WebGL, display-type theatrics |
| **Existing codebase** | UI refresh, flow fix, new feature in an existing app | [brownfield-renovation.md](references/brownfield-renovation.md) + `scan_tokens.py` | Better without breaking brand, contracts or muscle memory | Replace brand assets, add a second CSS/UI library, rename form fields or routes |
| **Small edit** | "Make this button green", "fix this typo", "more space here" | — | Done in one step, checked in the viewport if layout can shift | Read manuals, create `.forma-ui/`, explore directions, run reviews |

A request like "this looks off, make it better" is not a small edit; treat it as a refresh.

## 2. What kind of task is it?

| Task | Do | Read |
| --- | --- | --- |
| New screen or flow, direction clear | Decision card → build → check → review → subtract → deliver | [fast-path.md](references/fast-path.md) + 1 surface file |
| Persuasion page | The full engagement: position, copy, concept, build, wire-up, ship, hand off | [forma-landing](../forma-landing/SKILL.md) |
| Compare directions (default 3) | Different concepts; any two share at most one of layout/type/colour/image; `compare.html` | [design-direction.md](references/design-direction.md) |
| Redesign in an existing repo | Pick one track (refresh / flow fix / new feature); scan tokens; capture before-shots | [brownfield-renovation.md](references/brownfield-renovation.md) |
| Conflicting design docs, or write `DESIGN.md` | Scan, show conflicts to the user before rewriting anything | [design-system-governance.md](references/design-system-governance.md) |
| Approved prototype → production code | Map to repo components; no iframes or pasted prototype CSS; check parity side by side | [prototype-to-code.md](references/prototype-to-code.md) |
| One component to its best / many pages consistently | Component: one protagonist, all states. Pages: lock shell and tokens first | [multipage-and-component-polish.md](references/multipage-and-component-polish.md) |
| Recreate from a screenshot | Measure grid, type, colour, media; compare side by side | [media-and-ideation.md](references/media-and-ideation.md) |
| Review only, no edits | Real screenshots, blind visual review, UX probe; report findings, change nothing | [review-protocols.md](references/review-protocols.md) |
| Animation, transitions, interaction feel | Hand to [forma-motion](../forma-motion/SKILL.md) | — |

## 3. References

Craft
- [fast-path.md](references/fast-path.md) — the default loop and the decision card.
- [visual-language.md](references/visual-language.md) — type, colour, space, controls, example data, the three generations of slop.
- [type-pairings.md](references/type-pairings.md) — typefaces by voice, pairing rules, CJK, overused faces.
- [design-direction.md](references/design-direction.md) — exploring several directions without recolouring one.
- [media-and-ideation.md](references/media-and-ideation.md) — images, generation, screenshot recreation, 3D/video budgets.

Surfaces and engineering
- [workspaces-and-dashboards.md](references/workspaces-and-dashboards.md) — object-first screens, density, tables, filters, bulk actions.
- [usability-depth.md](references/usability-depth.md) — forms, the eight states, overlays, keyboard and mobile.
- [brownfield-renovation.md](references/brownfield-renovation.md) — three tracks, invariants that must not break, before/after.
- [design-system-governance.md](references/design-system-governance.md) — token inventory, conflict matrix, canonical `DESIGN.md`.
- [prototype-to-code.md](references/prototype-to-code.md) — component mapping, parity checks.
- [multipage-and-component-polish.md](references/multipage-and-component-polish.md) — shells, parallel work, revision limits.

Review and tools
- [review-protocols.md](references/review-protocols.md) — review modes and handoff templates.
- [blind-visual-reviewer.md](references/blind-visual-reviewer.md) — **for the isolated reviewer only.**
- [ux-risk-prober.md](references/ux-risk-prober.md) — **for the isolated prober only.**
- [tools.md](references/tools.md) — script usage: `inspect_page.mjs`, `build_compare.py`, `scan_tokens.py`, `curate_assets.py`, `init_editorial_stack.mjs`.
- [workdir.md](references/workdir.md) — where intermediate files go (`.forma-ui/<task>/`), and where they must not.

## 4. Host capabilities

| Need | Antigravity | Other hosts |
| --- | --- | --- |
| Images | `image-generator` subagent | `curate_assets.py` for open-licence images; the host's image tool; or design without imagery |
| Screenshots and checks | `inspect_page.mjs` (deterministic checks) + `browser` subagent for complex flows | `inspect_page.mjs` with local Chrome; without a browser, run static checks and say visual QA was not done |
| Independent review | `invoke_subagent` with no history | The host's isolated subagent; otherwise self-review from screenshots, disclosed as such |

## 5. Delivery

1. **What changed**, with clickable paths, and the direction in one sentence.
2. **What was verified** — only checks that actually ran: viewports, `inspect_page` summary, motion audit, review score and what was fixed. Never describe a screenshot you didn't look at. If something wasn't verified, say so.
3. **What wasn't done** and why.
4. **Up to three next steps**, numbered, each with its cost (time, files touched, image credits). Skip for small edits.
