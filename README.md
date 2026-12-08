<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="44" height="44" />
</p>

# Forma UI

**Composable UI primitives packaged as both an AI Agent Skill and an interactive Lab.**

[简体中文](README.zh-CN.md) · English · MIT · v5.0.0

Every rule in Forma UI is **OR-composable** — combine only the pieces that fit the interface instead of forcing every technique onto one screen. The exact same zero-dependency files in [`skills/forma-ui/primitives/`](skills/forma-ui/primitives/) power both the Agent Skill and the live GitHub Pages Lab in [`site/`](site/).

---

## Install

```bash
# Agent Skill (Claude Code, Cursor, Codex, Gemini CLI, etc.)
npx skills add MisterRabbit0w0/forma-ui

# Antigravity plugin
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

---

## What is inside (OR primitives)

| Primitive | File | Composable options (OR) |
| --- | --- | --- |
| Color, Grid & Type | [`tokens.css`](skills/forma-ui/primitives/tokens.css) | 90/10 Apple Neutral (`#181818` / `#6A6A6A`) **∨** OKLCH Warm Paper / Obsidian Night · Single OKLCH `--accent-h` · Geist **∨** Maple Mono CN · Strict `4px` grid · `8–40px` radii |
| Surface Finish | [`surface.css`](skills/forma-ui/primitives/surface.css) | Flat Matte **∨** Liquid Glass (top specular lip, bottom accent caustic, Fresnel rim, dual shadow, blur & pointer glint; inspired by [Liquid Glass](https://liquidglass.onemorethink.dev/docs)) |
| Spring Curves | [`motion.css`](skills/forma-ui/primitives/motion.css) | CSS `linear()` 2nd-order spring curves: `crisp` (`ζ=0.88`) **∨** `spica` (`ζ=0.62`) **∨** `jelly` (`ζ=0.44`) · Intent-reveal base · Respectful reduced motion |
| Runtime Physics | [`physics.js`](skills/forma-ui/primitives/physics.js) | Analytical `stepSpring`, sliding tactile lens (`attachTactileLens`), velocity-handoff drag (`attachDragSpring`), pointer glint |
| Multi-Level Menu | [`safe-triangle.js`](skills/forma-ui/primitives/safe-triangle.js) | Desktop hover menu with open delay (`110ms`) + close delay (`220ms`) + geometric Safe Triangle |
| Intent & Theme | [`intent.js`](skills/forma-ui/primitives/intent.js) | Hover/focus/scroll-proximity intent controls + click-origin circular View Transition theme ripple |
| Icons | [`icons.js`](skills/forma-ui/primitives/icons.js) | [Reicon](https://reicon.dev/docs)-spec `18px` / `1.5px` stroke SVGs in `24×24` transparent frames |
| Visual Verifier | [`check_visual.mjs`](skills/forma-ui/scripts/check_visual.mjs) | Real Chrome `1440×900` & `390×844` capture + visual-truth checks only (errors, broken images, horizontal overflow, overlap/occlusion, severe contrast) |

---

## Development

```bash
npm run sync   # Sync skills/forma-ui/primitives/ -> site/primitives/
npm run check  # Verify site/index.html in real Chrome (1440 & 390)
npm test       # Run integrity, sync, JS geometry, and real-browser tests
```

## Credits & References

- [Liquid Glass](https://liquidglass.onemorethink.dev/docs) — optical glass interaction grammar
- [Reicon](https://reicon.dev/docs) — `18px / 1.5px` icon standard
- [Spica](https://misterrabbit0w0.github.io) — OKLCH Warm Paper / Obsidian palette & `ω/ζ` spring grammar
