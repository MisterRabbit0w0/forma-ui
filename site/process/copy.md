# Copy deck — Forma UI v4 landing page (stage 2)

Section numbers here are for the deck only; they do not appear on the page.

## Headline candidates (plain → bold)

| # | Candidate | What is it? | Swap test | Read aloud | Verdict |
|---|---|---|---|---|---|
| 1 | Design skills for AI coding agents, with a real browser to check the work. | ✔ | Mostly Forma (real browser) | Flat, list-like | Good sub material |
| 2 | A designer's process for your coding agent, and a browser to check it in. | ✔ | ✔ | OK | Runner-up |
| 3 | Stop shipping the page every coding agent makes. | Partly | ✘ any anti-slop skill could say it | ✔ | Too swappable |
| 4 | Your coding agent will look at the page before you do. | Changes: ✔ (sub says what) | ✔ — the real-Chrome loop is the mechanism | ✔ sounds like a person | **Chosen** |
| 5 | Make your coding agent design like it's being paid for it. | ✘ | ✔ | ✔ | Cute, vague |
| 6 | The italic word, the mono labels, the stat row — your agent will catch them now. | ✘ needs context | ✔ | Long | Used as section idea instead |
| 7 | Landing pages and UI from your coding agent, without the AI look. | ✔ | ✘ swappable | ✔ | Generic |
| 8 | Your agent writes the copy first, builds the page, then opens it in Chrome. | ✔ | ✔ | Long | Became the sub's mechanism |
| 9 | Design checks your coding agent runs on itself. | ✔ | ✔ | Stiff | — |

Bold headline → plain sub (rule §4).

## Hero
- Nav: Forma UI · What it catches · How it works · Skills · FAQ · GitHub ↗
- H1: Your coding agent will look at the page before you do.
- Sub (25 words): Open-source design skills for Claude Code, Cursor, Codex, Gemini CLI and Antigravity. Your agent plans like a designer, then checks its work in real Chrome.
- Primary CTA: install command `npx skills add MisterRabbit0w0/forma-ui` + button "Copy"
- Secondary: Read the source on GitHub ↗
- Risk line: Free, MIT-licensed, no account. The checks need Node 22+ and a Chrome you already have — nothing to npm install.

## What it catches (signature)
- H2: Six findings on a page you've seen a hundred times.
- Lede: This page lives in the Forma repo on purpose. It has every habit agents fall back on, and `inspect_page.mjs` names each one.
- Findings (rule id + plain line):
  1. `italic-accent-headline` — One italic word in a different colour.
  2. `default-split-hero` — Headline on the left, a dashboard card on the right, a full-bleed background behind both.
  3. `mono-label-saturation` — 18 uppercase monospace labels in the first two screens: a costume, not information.
  4. `kicker-overuse` — An eyebrow over every heading, so none of them ranks.
  5. `numbered-section-markers` — 01, 02, 03 on sections that aren't steps.
  6. `unsourced-stat-row` — 98%, 4.2x, 120ms, and no source anywhere near them.
- Ship line: It isn't ready to share either: no description, no OG image, no Twitter card, no favicon.
- Note: The page still gets PASS — nothing is broken. Lint findings are questions the agent must answer or fix; ship findings block launch.
- Breadth: The same run looks for what breaks launches: horizontal overflow, overlapping or covered buttons, contrast under 4.5:1, text under 12px, fonts that silently fell back, blank canvases, long-string stress, and 15 ship checks from the title tag to LCP.
- Provenance: real command and real summary line (desktop 1440×900).

## How it works (forma-landing)
- H2: It writes the copy before it draws a box.
- Lede: forma-landing runs a landing page the way a good freelancer would: questions first, words before layout, a concept that belongs to your product, and a handoff you can run without them.
- Stages: Intake · Position · Copy deck · Concept · Wireframe · Build · Wire-up · Verify · Hand off (one line each, plus the file it leaves behind).
- Exhibit: "This page's positioning card" — the real four lines from brief.md.

## Skills
- H2: Three skills, one for each kind of screen.
- forma-landing — Pages that persuade: launches, products, studios, events. (positioning, copy deck, concept with swap test, forms/analytics/legal/404, SEO/OG/favicon, performance budget, HANDOFF.md, two revision rounds)
- forma-ui — Tools, dashboards and the app you already have. (opens on the work with all eight states; refresh / flow fix / new feature without renaming fields, routes or brand; scan_tokens.py; build_compare.py; blind review by a zero-history reviewer; UX risk probe)
- forma-motion — How it feels when you click, open, close and scroll. (motion_check.mjs --audit: rapid double-clicks, exits cut short by setTimeout, scale(0) pops, focus return, scroll lock, Escape, reduced-motion parity; --scroll-film)
- Real output line from motion_check on tests/fixtures/motion-fixture.html: `[ERROR] missing-reduced-motion — Animations or transitions are defined without any @media (prefers-reduced-motion: reduce) fallback.`
- Footnote: Every script runs on the Node 22+ or Python 3.9+ standard library. Zero npm or pip installs.

## Proof (dark section)
- H2: What we can show you, and what we can't yet.
- Left — "This page, checked by its own tools": real inspect_page summary lines for site/index.html (desktop + mobile) and ship result.
- Right — "Not yet": [[placeholder testimonial]] rendered as the skill renders it; and: A public comparison against other design skills is written up in evals/ — same model, same briefs, a neutral rubric. No round has been run, so we make no comparative claims.

## FAQ
1. Which agents does it work with?
2. What do I need installed?
3. Will every page come out in a "Forma style"?
4. Does it make up testimonials or numbers?
5. Can I use it on an app I already have?
6. Is it better than other design skills?
7. What does it cost, and does it send anything anywhere?

## Final CTA
- H2: Install it once. Every page after that gets checked at 1440 and 390.
- Two routes: skills CLI (`npx skills add MisterRabbit0w0/forma-ui`), Antigravity plugin (`git clone https://github.com/MisterRabbit0w0/forma-ui.git ~/.gemini/config/plugins/forma-ui`).
- Risk line: MIT. Free. No account.

## Footer
- Forma UI — open-source design skills for AI coding agents.
- Links: GitHub, README, Evaluation protocol, Report an issue, MIT licence.
- Privacy line: This page sets no cookies and loads nothing from other servers.
- Type credits: Schibsted Grotesk and IBM Plex Mono, SIL Open Font License.
