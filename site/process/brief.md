# Forma UI v4 — landing page brief (stages 0–1)

Engagement run by following `skills/forma-landing/SKILL.md`. Sizing: default ("make me a landing page") — all stages, user said "just build it", so no confirmation stop.

## Stage 0 — Intake (five answers)

Read: `README.md` (v3, outdated claims removed), `package.json`, `plugin.json`, the three `SKILL.md` files, `references/tools.md`, `evals/README.md`, `tests/fixtures/`. Ran `inspect_page.mjs` on `tests/fixtures/editorial-slop.html` and `motion_check.mjs --audit` on `tests/fixtures/motion-fixture.html` to have real output to show.

| # | Question | Answer |
| --- | --- | --- |
| 1 | Who, in what situation? | Developers and design-minded founders who already build UI with an AI coding agent (Claude Code, Cursor, Codex, Gemini CLI, Antigravity) and keep getting back pages that look AI-made — serif hero with one italic word, mono labels, invented stat rows — or that break in ways they only find after shipping (font fell back, mobile overflow, no OG image). |
| 2 | What do they do today instead? | Prompt harder ("make it look premium, not generic"), paste screenshots of sites they like, install a style-prompt skill, or fix it by hand and eyeball it in their own browser. Nobody checks the 390px layout or the link preview until a user complains. |
| 3 | The one different thing? | The agent follows a designer's process (copy and concept before layout) **and then checks its own work in real Chrome** — scripts screenshot the page at 1440 and 390 and flag broken layout, contrast, fonts that failed to load, missing ship metadata and 15 templated patterns by name; a fresh reviewer with no build history scores it. Process + mechanical checks, not a style. |
| 4 | Proof that exists now? | The tools, runnable by anyone on any page; their real output on a deliberately templated fixture in the repo (6 lint findings, 4 ship failures); this page, built by following the skill, with its own inspection results published on it. **No** users, stars, testimonials, logos or benchmark wins: the public comparison in `evals/` is defined but not run. → Show more, claim less. |
| 5 | Action and cost? | Install: `npx skills add MisterRabbit0w0/forma-ui` (or `git clone` into the Antigravity plugins folder). Free, MIT, no account. Scripts need Node 22+ / Python 3.9+ and a local Chrome; zero npm/pip installs. Secondary: read the source on GitHub. |

Assumptions (marked): canonical URL `https://misterrabbit0w0.github.io/forma-ui/` (GitHub Pages guess — confirm); no analytics vendor exists (vendor-neutral `data-track` attributes + an empty snippet slot); no privacy policy needed beyond a plain statement because the page sets no cookies and loads nothing third-party (client to confirm).

## Stage 1 — Positioning card

```text
For   developers and founders who build UI with an AI coding agent
who   keep getting pages that look AI-made, and find the broken bits only after shipping,
Forma UI is a set of open-source design skills for coding agents (SKILL.md + scripts)
that  makes the agent plan like a designer and then check its own work in a real browser,
      unlike style prompts and "make it premium" instructions,
      because it ships scripts that screenshot the page at 1440 and 390 and name what's wrong:
      overflow, contrast, failed fonts, missing metadata and 15 templated patterns.
```

Category the visitor already knows: "skills for your coding agent" (SKILL.md is now a known format across Claude Code, Cursor, Codex, Gemini CLI, Antigravity).

## Message house

```text
Main claim:  Your coding agent will look at the page before you do — after planning it like a designer.

Pillar A  It catches what makes a page look generated or broken.
          proof: real inspect_page output on tests/fixtures/editorial-slop.html
          (lint: kicker-overuse, numbered-section-markers, italic-accent-headline,
          mono-label-saturation, default-split-hero, unsourced-stat-row;
          ship: missing-description, missing-og, missing-twitter-card, missing-favicon).

Pillar B  It works like a freelancer, not a style prompt.
          proof: forma-landing's stages (intake → positioning → copy deck → three concepts with a
          swap test → wireframe → build → wire-up → verify → HANDOFF.md); this page's own
          positioning card; the never-invent-proof rule shown as [[placeholders]] on this page.

Pillar C  It covers the rest of the UI too: tools, existing codebases, motion.
          proof: forma-ui (8 states, brownfield without renaming fields/routes, scan_tokens.py,
          build_compare.py, blind review) and forma-motion (motion_check.mjs --audit real output).

Objections → where answered
  "Another prompt pack that imposes a look"          → How-it-works section (concept comes from your product; three concepts; no house style) + FAQ
  "Heavy setup / dependencies"                        → Hero risk line + FAQ (Node 22 / Python 3.9 stdlib, local Chrome, zero installs)
  "Does it work with my agent?"                       → Hero sub (names the hosts) + FAQ (any SKILL.md host)
  "Is it actually better than X?"                     → Proof section: honest — comparison defined in evals/, not run yet
  "Will it make up testimonials and numbers for me?"  → Nothing-fake block + FAQ
  "Will it wreck my existing app?"                    → Skills section (forma-ui: no renamed fields, routes or brand) 
  "Price?"                                            → Hero risk line + final CTA (MIT, free)
```

## Voice

```text
Plain    — do: "It opens the page in Chrome and takes a screenshot."   don't: "Real-time visual intelligence layer."
Exact    — do: "15 lint rules, 15 ship checks, two viewports."          don't: "Comprehensive quality assurance."
Candid   — do: "We haven't run the comparison yet."                     don't: "Industry-leading results."
```

Banned-word check done on the deck (no seamless/elevate/unlock/empower/robust/etc.).
