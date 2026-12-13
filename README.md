<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

**Style-neutral UI/UX design craft, zero-dependency interaction mechanics, and real-Chrome visual verification for AI coding agents.**

[简体中文](README.zh-CN.md) · English · MIT · v6.2.0

Forma UI imposes **no default house aesthetic** — no hardcoded color palette, font pair, corner radius, density, or icon pack. It pairs a compact, progressive-disclosure design-judgment workflow (1 platform-neutral entry + 3 on-demand references + a per-platform implementation layer, currently web and desktop) with 4 style-agnostic engineering mechanics and a zero-dependency real-Chrome visual verifier.

---

## Install

```bash
# Agent Skill (Claude Code, Cursor, Codex, Gemini CLI, etc.)
npx skills add MisterRabbit0w0/forma-ui

# Antigravity plugin
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

---

## How it works

1. **Identify the platform, then route by scope & surface** — web loads [`platforms/web.md`](skills/forma-ui/references/platforms/web.md), desktop apps (macOS / Windows / Linux / Electron / Tauri) load [`platforms/desktop.md`](skills/forma-ui/references/platforms/desktop.md); native platforms keep their own conventions as the baseline ([`SKILL.md`](skills/forma-ui/SKILL.md)):
   - *Small explicit edits* → edit directly without ceremony.
   - *Persuasion / Brand / Editorial pages* → pick a non-default hero skeleton and derive typography, color, and icon voice from the product ([`craft-and-direction.md`](skills/forma-ui/references/craft-and-direction.md)).
   - *Tools / Dashboards / Settings / Workspaces* → open directly on operational objects above the fold with complete form/empty/error states and label-only control copy ([`surfaces-and-usability.md`](skills/forma-ui/references/surfaces-and-usability.md)).
   - *Existing codebases (Brownfield)* → choose one explicit track (*Tidy noise* / *Upgrade layout* / *Rework flow*) while strictly preserving brand tokens, component/icon libraries, routes, and form contracts.
2. **Commit 6 concrete lines before coding**: user/viewport, single protagonist & action, baseline vs. departure, 5-axis tone (`quiet↔loud`, `raw↔refined`, `airy↔dense`, `light↔heavy`, `playful↔solemn`), product-derived visual system, and motion/states.
3. **Default to the platform's native motion (CSS on web) + reach for mechanics only when needed** ([`mechanisms-and-verify.md`](skills/forma-ui/references/mechanisms-and-verify.md)).
4. **Verify real pixels & blind-check**: render the product's actual target viewport(s) in real Chrome (any `--size WxH` plus `desktop`/`tablet`/`mobile` aliases), pass the 3-second & 480px thumbnail tests, and finish with a Show-Not-Tell deletion pass.

---

## Included style-agnostic mechanics (optional, zero dependencies)

| File | Purpose |
| --- | --- |
| [`primitives/physics.js`](skills/forma-ui/primitives/physics.js) | Analytical frame-rate-independent 2nd-order spring (`stepSpring`, `crisp` / `balanced` / `bouncy`), sliding active indicator (`attachTactileLens`), velocity-handoff drag (`attachDragSpring`) |
| [`primitives/motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` spring curves, `.f-intent-zone` keyboard/touch-safe reveal base, click-origin View Transition helper, respectful `prefers-reduced-motion` |
| [`primitives/safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | Desktop hover multi-level menu with open delay (`110ms`), close delay (`220ms`), and geometric Safe Triangle diagonal forgiveness |
| [`primitives/intent.js`](skills/forma-ui/primitives/intent.js) | Scroll-proximity intent zones (`initIntentZones`) + click-origin View Transition switcher (`createThemeController`) |
| [`scripts/check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | Real-Chrome verifier for any target viewport (`--size WxH`, `desktop`/`tablet`/`mobile`) + interactive `--steps` (`click`, `hover`, `fill`, `key`, `scroll`, `wait`) + visual-truth checks |

> **Showcase site (`site/`)**: [`site/`](site/) is the GitHub Pages showcase. One interface is torn into four product-derived styles (reading app, ticket drop, trading monitor, kids' coding course) while the 4 synced mechanics in `site/primitives/` keep the same feel across every tear. Its own styles ([`site/rift.css`](site/rift.css), [`site/rift.js`](site/rift.js)) are decoupled from the Agent Skill and are never bundled by `npx skills add`.

---

## Development

```bash
npm run sync   # Sync the 4 style-agnostic mechanics -> site/primitives/
npm run check  # Verify site/index.html in real Chrome (1440 & 390)
npm test       # Run anti-ossification, sync, math/geometry, and Chrome tests
```
