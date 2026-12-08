---
name: forma-ui
description: "Full-lifecycle UI/UX design, surface-scoped editorial atmospheric craft, modern creative-tech stacks (GSAP/Lenis/WebGL2/Canvas), functional workspaces, brownfield renovation, DESIGN.md governance, and real-browser blind review. 全生命周期界面与交互设计、按场景激活的画册氛围感与现代创意栈、高密度工作台与表单可用性、存量改造、DESIGN.md治理及真实浏览器盲审与动效事故探测。Use for building, redesigning, auditing, or polishing web UIs; do NOT use for pure backend/API logic, non-visual refactors, or explicit trivial 1-line edits."
metadata:
  version: "3.1.0"
  compatibility: "Antigravity Native Plugin (image-generator, browser, invoke_subagent) and universal SKILL.md agents (Claude Code, Cursor, Codex, Gemini CLI) with bundled OFL fonts and zero-dependency Node 22+ / Python 3.9+ stdlib scripts."
---

# Forma UI v3.1 — Surface-Scoped Design & Engineering Router

Read little, match the surface mode strictly, and verify rendered output in a real browser. Never force art-landing theatrics onto a dashboard, and never ship a sterile developer wireframe for a flagship brand launch.

---

## 1. The 4-Surface Mode Gate (Anti-Overkill Law)

Classify the surface **first**. Editorial Atmospheric craft activates **only** when the surface calls for it:

| Surface Mode | Applies To | Activates | Explicitly Forbidden |
| :--- | :--- | :--- | :--- |
| **Editorial Atmospheric** | Brand sites, product launches, marketing pages, monographs, exhibitions, 3D/spatial stages | 4-Layer Interlocked Spine, [editorial-atmosphere-bible.md](references/editorial-atmosphere-bible.md), [creative-tech-stack.md](references/creative-tech-stack.md), [persuasion-skeletons.md](references/persuasion-skeletons.md), [forma-art-landing](../forma-art-landing/SKILL.md), [forma-motion](../forma-motion/SKILL.md), Editorial Buyout Caps | Sterile monochrome wireframes, crude flat inline `<svg>` physical products, silent system `Georgia` fallback, muddy photo scrims, gimmicky 3D tilted UI |
| **Functional Workspace** | SaaS dashboards, admin consoles, issue queues, CRMs, editors, docs, settings, forms, catalogs | [workspaces-and-dashboards.md](references/workspaces-and-dashboards.md), [usability-depth.md](references/usability-depth.md), native CSS transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), Functional Buyout Caps; open directly on live work under a 1-line utility header | **Editorial hero photography, foreground occlusion, Lenis smooth-scroll hijacking, decorative WebGL2 shaders, display-serif hero theatrics, marketing banners** |
| **Brownfield Codebase** | Existing app UI Refresh, Flow Fix, or New Feature Integration | [brownfield-renovation.md](references/brownfield-renovation.md) (strict 3-track triage), `scripts/scan_tokens.py`, logic-safety invariants, Brownfield Safety Caps | Breaking existing brand equity/fonts, introducing a second CSS or UI component library, breaking form/route/test contracts |
| **Trivial Targeted Edit** | Explicit 1-line copy, color, or typo change | Direct edit + quick viewport check if layout can shift | Pre-reading manuals, creating `.forma-ui/`, direction exploration, subagent review |

### Strict Lazy-Loading Discipline ("Read Little, Verify Strictly")
- **Default budget**: Read **ONLY** `SKILL.md` + [fast-path.md](references/fast-path.md) + the **1 surface-matched file** from the matrix above.
- **On-demand only**: Never pre-load the remaining reference manuals — read a manual only when its exact trigger condition occurs.
- **Anti-Silo Rule (within the active mode)**: Activating [forma-art-landing](../forma-art-landing/SKILL.md) or [forma-motion](../forma-motion/SKILL.md) never drops optical typography, contrast (`>= 4.5:1`), CJK+Latin metrics, interactive product craft, or runtime browser verification.

### Interlocked 4-Layer Spine (All 4 for Editorial Atmospheric; Layers 2 & 4 Govern Every Mode)
1. **Atmosphere & Optical Grounding**: Concrete physical/editorial North Star, pixel-sampled palette (`prep_occlusion.mjs --analyze-only`), bundled OFL typography (`assets/fonts/`, verified via `document.fonts`), editorial air, CJK+Latin metrics.
2. **Living Product Core**: Interactive UI (real controls, domain copy, 8-state ergonomics, tabular numerals), ambient-occlusion grounding, zero first- or second-order AI slop.
3. **Modern Kinetic Choreography**: Right stack per job ([creative-tech-stack.md](references/creative-tech-stack.md)): GSAP 3 + ScrollTrigger + Lenis for reversible editorial scroll (`gsap.matchMedia()`; Lenis OFF on workspaces), WebGL2/Three.js, High-DPI Canvas 2D, CSS exponential ease-out + `forma-spring.js`.
4. **Dual Verification Gate**: Mechanical browser checks (`inspect_page.mjs --stress-probe`, `motion_check.mjs --audit --scroll-film`, `document.fonts`) + surface-scoped **$2,000 Studio Buyout Gate** via isolated Blind Visual Review & UX Probe.

---

## 2. Task Triage

| Request Type | Action | Load Only |
| :--- | :--- | :--- |
| **0→1 single build / confirmed direction** | Run 5-stage Fast Path starting with the inline 6-Line Decision Card. | [fast-path.md](references/fast-path.md) + 1 Surface Mode file (Sec. 1) |
| **Multi-direction comparison** (default **3**) | Enforce **4-Axis Divergence Gate** (`<= 1` shared axis/pair); package offline `compare.html`. | [design-direction.md](references/design-direction.md), [tools.md](references/tools.md) (`build_compare.py`) |
| **Existing codebase makeover** | Lock ONE track: **UI Refresh**, **Flow Fix**, or **New Feature**. Scan tokens & capture before-shots first. | [brownfield-renovation.md](references/brownfield-renovation.md), [tools.md](references/tools.md) (`scan_tokens.py`) |
| **`DESIGN.md` governance / rule conflicts** | Run `scan_tokens.py`, surface cross-doc conflicts before editing, write canonical `DESIGN.md`. | [design-system-governance.md](references/design-system-governance.md), [tools.md](references/tools.md) |
| **Prototype → production code** | Build Component Mapping Table to repo primitives; ban iframe embeds and `<style>` dumps; audit parity via `--stitch`. | [prototype-to-code.md](references/prototype-to-code.md), [usability-depth.md](references/usability-depth.md) |
| **Single-component polish / multi-page rollout** | Component: polish 1 protagonist across all micro-states. Multi-page: lock shared shell/tokens, isolate CSS writes. | [multipage-and-component-polish.md](references/multipage-and-component-polish.md) |
| **Screenshot / reference recreation** | Deconstruct grid, tokens, type cadence, and media; calibrate parity via `--stitch`. | [media-and-ideation.md](references/media-and-ideation.md), [fast-path.md](references/fast-path.md) |
| **Read-only UI/UX audit** | Capture real-browser evidence (or audit honestly), run blind visual + UX risk reviews, report defects without edits. | [review-protocols.md](references/review-protocols.md), [blind-visual-reviewer.md](references/blind-visual-reviewer.md), [ux-risk-prober.md](references/ux-risk-prober.md) |
| **Intermediate drafts / scratch workspace** | Isolate multi-step artifacts under `.forma-ui/<task-slug>/` with self-ignoring `.gitignore`; never touch root `.gitignore`. | [workdir.md](references/workdir.md) |

---

## 3. On-Demand Reference & Script Index

### Core Craft, Stack & Hygiene (`references/`)
- [fast-path.md](references/fast-path.md) — 5-stage default loop, 6-Line Decision Card, surface-scoped gates.
- [visual-language.md](references/visual-language.md) — Latin + CJK optics, bundled `@font-face`, tonal surfaces, WCAG floors, First-/Second-Order Anti-Slop.
- [editorial-atmosphere-bible.md](references/editorial-atmosphere-bible.md) — **5 Laws of $2,000 Editorial Atmospheric Web Design** (Editorial Atmospheric mode only).
- [creative-tech-stack.md](references/creative-tech-stack.md) — Crude-SVG ban, GSAP+Lenis/WebGL2/Canvas stack matrix, bundled OFL fonts, `document.fonts` check.
- [persuasion-skeletons.md](references/persuasion-skeletons.md) — 8 above-the-fold opening skeletons + 5-chapter narrative pacing.
- [design-direction.md](references/design-direction.md) — North Star card, Peer Benchmark, **4-Axis Divergence Gate**, Deep Concept Engine, `compare.html`.
- [media-and-ideation.md](references/media-and-ideation.md) — Image-first ideation/calibration, screenshot recreation, edge integration, 3D/video budgets.
- [workdir.md](references/workdir.md) — `.forma-ui/<task-slug>/`, self-ignoring `.gitignore`, zero production `.forma-ui/` refs, `--root`.
- [tools.md](references/tools.md) — Frozen CLI contracts (`inspect_page.mjs`, `init_editorial_stack.mjs`, `build_compare.py`, `scan_tokens.py`, `curate_assets.py`) + Antigravity Map.

### Workspaces, Engineering & Review (`references/`)
- [workspaces-and-dashboards.md](references/workspaces-and-dashboards.md) — Object-led first screens, spatial rails, density tiers, tables, filters, bulk actions.
- [usability-depth.md](references/usability-depth.md) — Forms, 8-state matrix, overlays/sheets, keyboard & mobile ergonomics.
- [brownfield-renovation.md](references/brownfield-renovation.md) — 3-track makeover, logic-safety invariants, before/after stitching.
- [design-system-governance.md](references/design-system-governance.md) — `scan_tokens.py` inventory, Conflict Resolution Matrix, canonical `DESIGN.md`.
- [prototype-to-code.md](references/prototype-to-code.md) — Component Mapping Tables & desktop/mobile `--stitch` parity audits.
- [multipage-and-component-polish.md](references/multipage-and-component-polish.md) — Multi-page shell lock, parallel CSS isolation, revision caps, single-component polish.
- [review-protocols.md](references/review-protocols.md) — 5 review modes + Antigravity/host-neutral subagent handoff templates.
- [blind-visual-reviewer.md](references/blind-visual-reviewer.md) — **Isolated reviewer ONLY** (zero build history): 10-point rubric + surface-scoped Buyout Caps.
- [ux-risk-prober.md](references/ux-risk-prober.md) — **Isolated prober ONLY**: blind goal inference, extreme copy stress, click occlusion, 390px mobile, keyboard traps.

### Companion Skills & Scripts
- [forma-art-landing](../forma-art-landing/SKILL.md) — Editorial Atmospheric only: Dual-Plane occlusion (`prep_occlusion.mjs`), Star-Reference pipeline, 12 anchors, prototypes & shaders.
- [forma-motion](../forma-motion/SKILL.md) — Tactile physics, GSAP+Lenis reversible choreography, `forma-spring.js`, `motion_check.mjs --audit --scroll-film`.
- Scripts: [inspect_page.mjs](scripts/inspect_page.mjs) (+ [chrome_cdp.mjs](scripts/chrome_cdp.mjs)), [init_editorial_stack.mjs](scripts/init_editorial_stack.mjs), [build_compare.py](scripts/build_compare.py), [scan_tokens.py](scripts/scan_tokens.py), [curate_assets.py](scripts/curate_assets.py).

---

## 4. Antigravity Native Acceleration & Honest Delivery

| Capability | In Antigravity (Native First) | Other Hosts / No-Browser Fallback |
| :--- | :--- | :--- |
| **Studio plates & cutouts** | Native `image-generator` subagent (Editorial Atmospheric mode only). | `curate_assets.py` open-license plates or WebGL2/Three.js. |
| **Live preview & dual audit** | Native `browser` subagent + `inspect_page.mjs --root . --stress-probe` + `motion_check.mjs --audit --scroll-film`. | Local Chrome via Node 22+ CDP scripts; if absent, run static/token checks and mark visual QA **Unverified**. |
| **Blind Review & UX Probe** | Fresh isolated `invoke_subagent` (zero build history; screenshots + `report.json` + goal + reviewer/prober manual ONLY). | Host isolated subagent, or direct PNG inspection with honest disclosure. |

**Delivery Protocol**:
1. **Honest Verification Ledger**: Report only executed checks — Surface Mode, viewports (`1440×900`, `390×844`), `document.fonts`, raw `inspect_page.mjs` / `motion_check.mjs` counts, blind review / Buyout Gate status, and `git status` cleanliness. Never fabricate visual checks.
2. **Next Steps (Max 3, Numbered)**: Concrete options naming target files/scope and rough cost.
