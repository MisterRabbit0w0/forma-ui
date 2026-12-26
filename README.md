<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

**UI/UX design rules, zero-dependency interaction code, and real-Chrome visual checks for AI coding agents.**

[简体中文](README.zh-CN.md) · English · MIT · v6.5.0

Forma UI has **no default house aesthetic**. The agent derives palette, fonts, corner radius, density, and icons from the product. The skill contains one entry document for all platforms, 3 on-demand references, platform references for web and desktop, 4 interaction files, and a script that checks pages in real Chrome.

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

1. **Identify the platform, then route by task** ([`SKILL.md`](skills/forma-ui/SKILL.md)). Web loads [`platforms/web.md`](skills/forma-ui/references/platforms/web.md). Desktop apps load [`platforms/desktop.md`](skills/forma-ui/references/platforms/desktop.md). Native platforms start from their own conventions.
   - *Small explicit edits*: edit directly.
   - *Persuasion, brand, and editorial pages*: pick a hero layout first, and derive typography, color, and icons from the product ([`craft-and-direction.md`](skills/forma-ui/references/craft-and-direction.md)).
   - *Tools, dashboards, settings, and workspaces*: open on the working objects, with complete form, empty, and error states and label-only control copy ([`surfaces-and-usability.md`](skills/forma-ui/references/surfaces-and-usability.md)).
   - *Existing codebases*: choose one track (*Tidy noise*, *Upgrade layout*, or *Rework flow*) and keep brand tokens, component and icon libraries, routes, and form contracts.
2. **Commit 6 concrete lines before coding** ([`SKILL.md`](skills/forma-ui/SKILL.md) §2): user, task, platform, and size with a brief checklist; main subject and primary action; category baseline and one departure; visual idea, main visual, and layout; palette and type from the product; motion and critical states. A new page inherits the product's style. A new project sets one and records it as tokens before its first page.
3. **Use the platform's native motion**, and add an interaction file only when needed ([`mechanisms-and-verify.md`](skills/forma-ui/references/mechanisms-and-verify.md)).
4. **Check rendered pixels** at the target sizes, run the 3-second and 480px thumbnail tests, and give the screenshots to a fresh reviewer.
   - *Web*: [`check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) runs in real Chrome at every target viewport. `--steps` chains run in each one and assert outcomes with `expect`.
   - *Electron, Tauri, and Wails*: the same script checks the renderer at the minimum, default, and large window sizes with IPC stubbed, plus one capture of the running window per OS.
   - *Native apps (SwiftUI / AppKit, WinUI / WPF, GTK / Qt, iOS / Android)*: simulator, emulator, or OS window screenshots.

---

## Interaction files and checker

All are optional, have zero dependencies, and carry no visual styling.

| File | Purpose |
| --- | --- |
| [`primitives/physics.js`](skills/forma-ui/primitives/physics.js) | Frame-rate-independent spring (`stepSpring`, `crisp` / `balanced` / `bouncy`), sliding active indicator (`attachTactileLens`), drag that keeps its velocity on release (`attachDragSpring`) |
| [`primitives/motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` spring curves, `.f-intent-zone` reveal for keyboard and touch, View Transition that spreads from the click, `prefers-reduced-motion` |
| [`primitives/safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | Multi-level hover menu with a `110ms` open delay, a `220ms` close delay, and a Safe Triangle that keeps the submenu open during diagonal moves |
| [`primitives/intent.js`](skills/forma-ui/primitives/intent.js) | Reveal on scroll proximity (`initIntentZones`), theme switch that spreads from the click (`createThemeController`) |
| [`scripts/check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | Screenshots and visual checks at any viewport (`--size WxH`, `desktop`/`tablet`/`mobile`, optional `:desktop`/`:mobile`). `--steps` chains (`click`, `hover`, `fill`, `key`, `scroll`, `wait`, `expect`, with `@mobile`-style scopes) audit each state. `--surface landing` or `article` adds advisories for that page type. Exit `0` pass, `2` check failed, `1` usage or checker error |

[`site/`](site/) is the GitHub Pages demo. It tears one interface into four product-derived styles (reading app, ticket drop, trading monitor, kids' coding course) that share the 4 interaction files in `site/primitives/`. `npx skills add` does not install it.

---

## Development

```bash
npm run sync   # Sync the 4 interaction files to site/primitives/
npm run check  # Verify site/index.html in real Chrome (1440 & 390)
npm test       # Run style-neutrality, sync, math/geometry, and Chrome tests
```
