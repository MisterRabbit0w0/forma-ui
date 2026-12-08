---
name: forma-ui
description: >-
  Composable UI primitives and real-browser visual craft for AI coding agents:
  Apple-minimal 90/10 neutral & OKLCH color system, Geist or Maple Mono
  typography, 4px grid, 8–40px scaled radii, Reicon 18px/1.5px icons, optional
  Liquid Glass optical surfaces, ω/ζ spring physics (crisp / spica / jelly),
  intent-revealed controls, Safe Triangle desktop menus, and pragmatic
  real-Chrome visual verification. Every primitive is OR-composable — combine
  only what serves the interface. 可复用的前端设计原语与真实浏览器视觉验收：
  90/10 中性色与 OKLCH 色阶、Geist 或 Maple Mono 排版、4px 栅格、Reicon 图标、
  可选 Liquid Glass 光学表面、ω/ζ 弹簧物理、按意图显隐控件、安全三角多级菜单与
  真实渲染目检（全部原语按 OR 按需组合，不堆砌）。
metadata:
  version: "5.0.0"
  compatibility: "Any SKILL.md host (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ and local Chrome for check_visual.mjs. Zero npm or pip dependencies."
---

# Forma UI

Code primitives first, quiet interfaces second, real pixels last.

Every primitive in this skill is an **OR ingredient**, not a mandatory checklist. Pick the smallest coherent combination that fits the product, copy or import the ready-to-run files from `primitives/` instead of reinventing tokens from prose, and verify the actual rendered screen in Chrome.

---

## 1. Use the executable primitives directly

Before writing custom CSS variables, easing curves, or menu timers, reuse the files in [primitives/](primitives/):

| Primitive | File | What it locks in code |
| --- | --- | --- |
| Color, Grid, Type, Radii | [tokens.css](primitives/tokens.css) | 90/10 neutral + OKLCH `--accent-h`, `neutral` OR `warm` palette, `light` OR `dark`, `geist` OR `maple`, strict 4px grid, 8–40px radii, Reicon 24×24 / 18px container, circular View Transition theme ripple |
| Surface Finish | [surface.css](primitives/surface.css) | `matte` (flat Apple neutral) **OR** `glass` (Liquid Glass top specular lip, bottom accent caustic, Fresnel rim, dual shadow, blur & pointer glint) |
| Spring Curves | [motion.css](primitives/motion.css) | CSS `linear()` sampled 2nd-order springs: `crisp` (`ζ=0.88`) **OR** `spica` (`ζ=0.62`) **OR** `jelly` (`ζ=0.44`), tactile press scale, intent-reveal utility, respectful reduced motion |
| Runtime Physics | [physics.js](primitives/physics.js) | Analytical `stepSpring`, sliding tactile lens (`attachTactileLens`), velocity-handoff drag (`attachDragSpring`), pointer glint (`attachPointerGlint`) |
| Multi-Level Menu | [safe-triangle.js](primitives/safe-triangle.js) | Open delay (`110ms`) + close delay (`220ms`) + geometric Safe Triangle keeping submenu B open while sweeping diagonally from parent A |
| Intent & Theme | [intent.js](primitives/intent.js) | Scroll/hover/focus intent zones (`initIntentZones`) + click-origin circular View Transition theme switcher (`createThemeController`) |
| Icons | [icons.js](primitives/icons.js) | Reicon-spec (`18px` glyph, `1.5px` stroke, `24×24` transparent frame) minimal SVG helpers |

---

## 2. Composable OR rules

Choose the branches that belong to the task — never force every technique onto one screen, and never dump primitives into dry separated demo boxes:

1. **Layout & information restraint**
   - No box-in-box, no nested cards, no redundant divider lines.
   - No marketing slogans, subtitles, eyebrow tags, or prose paragraphs explaining the interface.
   - Establish hierarchy through alignment, weight contrast, lightness contrast, and **1.5× generous whitespace** — leave space open rather than filling it.

2. **Visual, color & surface (OR)**
   - Apple-minimal restraint: **90% neutral** (black / white / grey, or subtly tinted OKLCH neutral) + **10% single accent** marking the primary action or active datum.
   - No gradients, neon glow, high-saturation clutter, or heavy shadowed card stacks.
   - Pick **Matte** (`data-surface="matte"`) **OR** **Liquid Glass** (`data-surface="glass"`, inspired by [Liquid Glass](https://liquidglass.onemorethink.dev/docs)) — use Liquid Glass sparingly on tactile controls, sliding lenses, docks, and overlays, never as a wrapper around every text block.
   - Pick **Pure Neutral** (`#FFFFFF`, `#181818`, `#6A6A6A`) **OR** **OKLCH Warm Paper / Obsidian Night** (`data-palette="warm"`).

3. **Typography, grid & icons (OR)**
   - **Geist** (default proportional UI) **OR** **Maple Mono CN** (monospaced indie-tech / code / calm reading voice) **OR** **Geist for UI + Maple Mono CN for code & tabular metrics** ([references/primitives.md](references/primitives.md)).
   - Default UI scale: **18px Bold (600/700)** titles (`#181818`), **16px / 14px Regular or Medium (400/500)** body (`#6A6A6A` for secondary text). Increase scale only when a composition calls for a clear focal anchor.
   - **Strict 4px spacing grid** with zero exceptions.
   - **Scaled radii from 8px to 40px** by component size and elevation (small controls 8–16px, panels/overlays 24–40px, pills 999px).
   - **Reicon** ([reicon.dev/docs](https://reicon.dev/docs)): 18px icon body, 1.5px stroke, centered inside a 24px × 24px transparent box.

4. **Interaction & desktop menus (OR)**
   - **Intent-revealed controls**: keep secondary actions invisible/quiet at rest; reveal smoothly on hover, keyboard focus, scroll proximity, or active manipulation.
   - **Desktop multi-level menus**: combine open delay + close delay + geometric Safe Triangle (`safe-triangle.js`) so diagonal travel from parent A toward submenu B never misfires on sibling items.
   - **Motion profile (OR)**: `crisp` for high-frequency tools, `spica` for lively balanced interfaces, `jelly` for playful tactile surfaces.

---

## 3. Real-browser visual verification

Never judge layout from source code or computed styles alone. After building, render in real Chrome at `1440×900` and `390×844` and **inspect the screenshots with your own eyes** for alignment, line breaks, whitespace, and occlusion ([references/render-verify.md](references/render-verify.md)):

```bash
node <skill>/scripts/check_visual.mjs path/to/index.html --root path/to/dir \
  --out .forma-ui/shots
```

Fix only real visual/runtime defects (broken renders, console errors, horizontal overflow, overlapping/occluded controls, silent font fallback, unreadable contrast, awkward wrapping or cramped spacing). Do not distort good design to satisfy artificial corner-case thresholds.

---

## 4. Deep references (open only when needed)

- [references/primitives.md](references/primitives.md) — full OR decision guide, Geist vs. Maple Mono criteria, Liquid Glass & Safe Triangle anatomy, Reicon usage.
- [references/render-verify.md](references/render-verify.md) — `check_visual.mjs` flags, interactive `--steps` capture, and visual eye-check checklist.
