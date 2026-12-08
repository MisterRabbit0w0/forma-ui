<p align="left">
  <img src="assets/logo.svg" alt="Forma UI" width="56" height="56" />
</p>

# Forma UI

**Design skills for AI coding agents that deliver what a good freelancer would — and check it in a real browser.**

Landing pages come with positioning, copy, a concept that belongs to the product, working forms, link previews, a performance budget and a handoff document. Tools open on the work instead of a hero banner. Redesigns of existing apps don't break field names, routes or the brand. Every result is rendered in Chrome at 1440 and 390 and checked for layout, contrast, fonts, templated patterns and ship readiness before anyone calls it done.

[English](README.md) · [简体中文](README.zh-CN.md) · MIT · v4.0.0

<p align="center">
  <img src="assets/readme/site-hero.jpg" alt="The Forma UI landing page, built by following forma-landing (real Chrome render, 1440px)" width="100%" />
</p>
<p align="center"><em>The project page in <a href="site/">site/</a> was produced by following the <code>forma-landing</code> skill end to end. Its working documents — positioning card, copy deck, concepts, wireframe, review rounds — are summarised in <a href="site/HANDOFF.md">site/HANDOFF.md</a>.</em></p>

---

## What's in it

| Skill | For | What it adds |
| --- | --- | --- |
| [`forma-landing`](skills/forma-landing/SKILL.md) | Landing, brand, launch, campaign and waitlist pages | The whole engagement: intake → positioning card and message house → copy deck → three concepts (swap test, formula alarm) → wireframe → build → forms, analytics, legal, 404 → SEO, OG image, favicon → performance budget → deploy prep → `HANDOFF.md` and two revision rounds. Never invents proof; missing testimonials and numbers become visible placeholders. |
| [`forma-ui`](skills/forma-ui/SKILL.md) | Tools, dashboards, existing codebases, design systems | Surface routing, a six-line decision card, workspace and form patterns with all states, three tracks for existing apps, `DESIGN.md` conflict scanning, multi-direction comparison, prototype-to-code mapping, blind visual review and UX probing by fresh zero-history reviewers. |
| [`forma-motion`](skills/forma-motion/SKILL.md) | Interaction feel and scroll sequences | Timing and easing by component, interruptible exits, reduced-motion parity, and a runtime audit that clicks, double-clicks, presses Escape and scrolls in real Chrome. |

A landing page runs all three skills together: the `forma-landing` process, `forma-ui` visual craft and review, and the `forma-motion` motion system and audits.

Most tasks read `SKILL.md`, one loop file and one surface file. Everything else loads only when needed; the always-on rule is about 1 KB.

## The checks

All scripts use only the Node 22+ and Python 3.9+ standard libraries and your local Chrome — no `npm install`, no `pip install`.

```text
$ node skills/forma-ui/scripts/inspect_page.mjs tests/fixtures/editorial-slop.html --size desktop --ship
  [FAIL] editorial-slop (desktop 1440x900): consoleErr=0 | … | contrastFail=0 | fonts=[system]
         | lint=[kicker-overuse,numbered-section-markers,italic-accent-headline,mono-label-saturation,
                 default-split-hero,unsourced-stat-row]
         | ship=[missing-description,missing-og,missing-twitter-card,missing-favicon]
```

- **[`inspect_page.mjs`](skills/forma-ui/scripts/inspect_page.mjs)** — screenshots plus checks for overflow, overlapping and covered controls, contrast, tiny text, fonts that silently failed to load, blank canvases, long-string stress, and 15 lint rules for templated patterns. Six of them target the current "premium AI" look: photo-plus-split-card heroes, the italic accent word, monospace telemetry labels, numbered kickers, and rows of numbers with no source. `--ship` adds 15 launch checks: title, description, OG and Twitter tags, favicon, `lang`, one `h1`, alt text, image dimensions, heavy images, legacy formats, page weight, LCP, `font-display`.
- **[`motion_check.mjs`](skills/forma-motion/scripts/motion_check.mjs)** — static motion lint, a runtime `--audit` (stuck overlays after rapid double-clicks, exits cut off by timers, `scale(0)` pops, focus return, scroll lock, Escape, reduced-motion parity), and `--scroll-film`, a forward-and-back contact sheet that shows whether a scroll sequence reverses cleanly.
- **[`build_compare.py`](skills/forma-ui/scripts/build_compare.py)** — offline side-by-side comparison of 2–3 directions, warning when two share more than one of layout, type, colour and imagery.
- **[`scan_tokens.py`](skills/forma-ui/scripts/scan_tokens.py)** — stack detection, CSS variable and Tailwind theme conflicts, hard-coded colour drift, contradictions between design docs.
- **[`prep_occlusion.mjs`](skills/forma-landing/scripts/prep_occlusion.mjs)** — palette tokens sampled from a photograph, and transparent cut-outs for foreground layering.
- **[`curate_assets.py`](skills/forma-ui/scripts/curate_assets.py)**, **[`init_editorial_stack.mjs`](skills/forma-ui/scripts/init_editorial_stack.mjs)** — open-licence image search with attribution; a placeholder starter for static or Vite + React + Tailwind pages.

Full flags: [tools.md](skills/forma-ui/references/tools.md).

## Evidence, honestly

- **A public comparison hasn't been run yet.** [`evals/`](evals/README.md) defines one: six briefs (three landing pages including one in Chinese, two tools, one existing codebase), six contestants (no skill, `frontend-design`, Impeccable, UI UX Pro Max, Oil UI, Forma), three runs each, blind packing with a published seed, a neutral rubric that isn't Forma's own, model reviewers from two model families plus a human panel, and every run published — including the ones Forma loses.
- **The v3 numbers are withdrawn as evidence.** "9.40 vs 5.50" came from one author-run pair of tasks scored with Forma's own rubric. The old runs remain in [`benchmarks/`](benchmarks/README.md), labelled for what they are.
- **What you can check yourself today:** the project page in [`site/`](site/), its handoff, and the test suite (`npm test`), which renders fixtures in Chrome and asserts the checks above.

## Install

**Antigravity plugin** (skills + routing rule):

```bash
git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui
```

**Claude Code, Cursor, Codex, Gemini CLI and other `SKILL.md` hosts:**

```bash
npx skills add MisterRabbit0w0/forma-ui                        # all three skills
npx skills add MisterRabbit0w0/forma-ui --skill forma-motion   # motion only (standalone)
```

Or copy `skills/forma-ui`, `skills/forma-landing` and `skills/forma-motion` into your host's skills folder (`~/.claude/skills/`, `.cursor/skills/`, `.agents/skills/`).

## Try it

- *"Build a landing page for my CLI tool. Do positioning and copy first, show me the concept and headline before building, then deliver the page with OG image, favicon, a working form endpoint slot and a handoff doc."*
- *"Show me three genuinely different homepage directions for a neighbourhood bakery in Hangzhou, in Chinese. Put them in one comparison page and let me pick."*
- *"Build the billing workspace for our inference API. Open on usage by key, design empty/loading/over-limit/failed-payment states, and check 1440 and 390 in Chrome."*
- *"Refresh `src/pages/settings/` without touching field names or API calls. Scan tokens first and give me before/after screenshots."*
- *"Don't change anything. Review http://localhost:3000 with a blind visual review and a UX probe and give me a ranked list."*

## Requirements and limits

| Need | Version | Used by |
| --- | --- | --- |
| Node.js | ≥ 22 (native `WebSocket`, `fetch`) | `inspect_page.mjs`, `motion_check.mjs`, `prep_occlusion.mjs`, `init_editorial_stack.mjs` |
| Python | ≥ 3.9, standard library | `build_compare.py`, `scan_tokens.py`, `curate_assets.py`, `evals/scripts/pack_blind.py` |
| Browser | Chrome, Chromium, Edge or Brave (auto-detected; `CHROME_PATH` to override) | All rendering checks |

- Without a browser, the static checks still run, and the agent is told to say visual QA was not done rather than pretend.
- Visual judgment needs a host that can look at images; independent review needs subagents. Where those are missing, the skills fall back to self-review and say so.
- The skills improve an agent's process and checks. Output quality still depends on the model, the brief and the assets you provide.

## What changed in v4

- New `forma-landing` (replaces `forma-art-landing`): positioning, copywriting, concept, page architecture, ship-and-handoff — running together with `forma-ui` (visual craft, review) and `forma-motion` (required motion plan, runtime audit and scroll-film).
- Removed the prescribed "editorial atmosphere" look (photo plates, bundled serif, telemetry cards, smooth scroll by default) and the v3 showcase pages that followed it; those also sat too close to showcase work published by other projects.
- Six new lint rules and fifteen `--ship` checks in `inspect_page.mjs`.
- Rewritten reviewer rubric (idea, message, hierarchy, craft, responsiveness) with a single question at the end: would a studio send this to a client?
- Plain-language docs, about a third shorter.
- A reproducible evaluation protocol in `evals/`.

## License

MIT. Bundled fonts in `skills/forma-ui/assets/fonts/` are under the SIL Open Font License 1.1. Fonts shipped with the project page are listed with their licences in `site/fonts/`.
