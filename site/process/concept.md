# Concept, decision card and wireframe (stages 3–4)

## Three concepts

| | Concept (one sentence) | Swap test | Build / room test | Verdict |
|---|---|---|---|---|
| A | **A page under review.** It opens on the page agents make by default with Forma's real findings marked on it, every claim after that sits next to the command and output that backs it, and it closes by publishing its own inspection report. | Passes: the marks, rule ids, summary lines and ship report are Forma's actual output — a competitor would have to have the tools to use it. | Buildable today with real captures; leaves the headline room because the specimen sits *below* the hero copy. | **Chosen** |
| B | *The statement of work.* The page is set as a freelancer's itemised statement: each stage is a line item with the file it delivers; the total at the bottom is "$0 — MIT". | Passes (deliverables are Forma's) | Shows the process but not the checks — the stronger proof; also too close to the fictional invoicing example in our own reference. | Rejected |
| C | *Two viewports.* Every section is rendered twice, at 1440 and 390, the way the checker sees it. | Weak — any responsive tool could claim it | Heavy, confusing on a phone (can't show two viewports in 390px), fights the copy. | Rejected |

### Formula alarm (concept-and-art-direction.md §6) for A

| Formula | Present? | Note |
|---|---|---|
| Photo plate + split card | No | Hero is a full-width type stack; no background image. The *specimen* contains that formula — as the thing being marked up. |
| Italic accent word | No | No italics anywhere in our own type. |
| Telemetry dressing | No | Mono is used only for commands and verbatim tool output (information, lowercase). No uppercase mono labels. |
| Numbered kickers | No | No eyebrows; stage list uses names, not numbers. Specimen marks are numbered because they key a legend (a real reference, like footnotes). |
| Gradient SaaS | No | Solid colours, no pill badge, no tilted screenshot. |
| Bento | No | |
| Dark glow | No | Light page, one flat dark section. |
| Material worlds | No | No materials at all; the product's own screenshots are the only images. |

## Decision card

1. **User and task:** developer or founder, laptop at 1440 (from GitHub/HN/X) or phone at 390 (from a shared link), deciding within a minute whether to install.
2. **Protagonist and action:** the claim + the install command; the marked-up specimen directly below proves it. Primary: copy the install command. Secondary: GitHub, as a text link.
3. **Convention and deviation:** keep dev-tool conventions (install command in the hero, GitHub link, FAQ, plain nav). Deviate on the product shot: instead of a screenshot of our UI, a real inspection of someone else's templated page — and the page publishes its own report. Reason: Forma's output *is* its evidence.
4. **Direction:** persuasion page — "A page under review."
5. **Type, colour, imagery:** Schibsted Grotesk (variable 400–800; a grotesk drawn for a newspaper group — copy-desk voice without a serif cliché) for everything; IBM Plex Mono for commands and verbatim output only. Ground `#f3f3ef` paper-grey, surface `#ffffff`, well `#e7e7e1`, ink `#121412`, muted `#50554f`. One accent: review red `#e11d48` — the exact colour `inspect_page.mjs --mark` draws boxes in — used for marks, focus and the copy button's active state; `#be123c` where it must pass 4.5:1 as text. One dark section (`#121412`) for the page's own report. Imagery: real Chrome captures of `tests/fixtures/editorial-slop.html`; no photography, no illustration.
6. **Motion and states:** copy buttons (press scale .97, "Copied" for 1.6s, clipboard failure → selects the text and says "Press ⌘C"); specimen marks draw in one after another once when the specimen scrolls into view (meaning: findings arriving as the check runs); hover/focus on a finding highlights its mark; FAQ uses native `<details>`. Reduced motion: marks present from the start, no transitions beyond colour.

**Signature moment:** the marked-up specimen. Everything else is static.

## Wireframe

| # | Section | Job | Layout (desktop / mobile) | Content / proof | Motion |
|---|---|---|---|---|---|
| 1 | Hero | Say what it is, who for, the one action | Full-width type stack: H1 across 11 cols, 2 lines; below, sub (cols 1–6) and install block (cols 7–12). Mobile: H1 5 lines, sub, install block, all inside 844px | H1, sub naming the five hosts, install command + Copy, GitHub link, risk line | Copy feedback only |
| 2 | What it catches | Prove it works (Pillar A) | Large white review sheet: two real crops stacked with marks (cols 1–8), legend of six findings (cols 9–12, sticky). Mobile: crops full-bleed, legend below | Real screenshot, real rule ids, real summary line, breadth paragraph | Marks draw in once; legend ↔ mark highlight |
| 3 | How it works | It's a process, not a style (Pillar B) | Two columns: heading + lede + positioning-card exhibit (sticky, cols 1–5); stage list as a ruled table (cols 6–12). Mobile: stacked | 9 stages with the file each leaves; this page's real positioning card | None |
| 4 | Skills | For me? Tools, apps, motion (Pillar C) | Three equal text columns separated by rules, no boxes. Mobile: stacked | Specific capabilities; one real motion_check line; stdlib note | None |
| 5 | Proof | Why trust it: what's shown, what isn't | The one dark section. Left: this page's own inspect_page lines; right: placeholder testimonial + evals status | Real report lines; `[[placeholder]]`; link to evals/ | None |
| 6 | FAQ | Remaining objections | Heading left (cols 1–4), disclosures right (cols 5–12) | 7 questions from the objection map | Native disclosure |
| 7 | Final CTA | Convert | Wide statement + two install routes side by side. Mobile: stacked | Restated claim, two commands | Copy feedback |
| 8 | Footer | Navigate, trust | Wordmark line + 3 link columns + legal/credits row | Real links; privacy statement; font credits | None |

Rhythm check: 1 type stack → 2 pinned scroll review stage → 3 process grid + real artefact gallery → 4 three skills each with visual proof → 5 dark block → 6 accordion list → 7 statement. No two adjacent sections share a structure. No more than two text-only sections in a row (every section except hero, FAQ and final CTA carries a real product artefact).

## Motion plan (`forma-motion`)

Shared motion tokens in `:root`: `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`, `--ease-exit: cubic-bezier(0.55, 0, 1, 0.45)`, `--dur-fast: 140ms`, `--dur-base: 240ms`, `--dur-slow: 420ms`. Vanilla CSS/JS only; no GSAP or Lenis.

1. **Signature scroll sequence (`#review-stage`, desktop `>= 1024px`):**
   - Pinned `100svh` sticky stage inside a `240vh` runway. Pure synchronous `render(p)` function of scroll progress `p ∈ [0, 1]` with zero latched flags and zero CSS transitions on scrubbed properties, so forward and backward scrolling produce identical pixels (`diffRatio = 0`).
   - Reading order (top to bottom): `1` `mono-label-saturation` (`0.09–0.14`), `2` `italic-accent-headline` (`0.20–0.25`), `3` `default-split-hero` (`0.31–0.36`), `4` `kicker-overuse` (`0.43–0.48`), `5` `numbered-section-markers` (`0.55–0.59`), `6` `unsourced-stat-row` (`0.66–0.71`), each followed by a stationary reading plateau.
   - `0.79–0.94`: horizontal `clip-path` wipe reveals the redesigned after-page; `0.94–1.00`: static after plateau. Hover, focus or tap on any legend row or the `Before / After` switch overrides directly.
2. **Entrance layer (hero, once on load):**
   - Staggered two-line headline `clip-path` rise (`360ms` + `100ms` delay = `460ms <= 700ms`).
   - Four self-check tokens tick in sequentially (`200ms`, `120–360ms` delays, total `560ms <= 600ms`). Content starts visible without JS.
3. **Interaction layer (`interaction-patterns.md`):**
   - Copy buttons: stacked grid-cell labels (`Copy` / `Copied` / `Press ⌘C`) swap without width jump, plus `scale(0.97)` press feedback.
   - How-it-works stages: hovering or focusing stages 1, 2 or 7 highlights the matching artefact in the gallery strip below.
   - FAQ accordion: interruptible `grid-template-rows: 0fr -> 1fr` transition (`240ms` open / `165ms` close) with `transitionend` teardown (`hidden`), zero `setTimeout` unmount races.
4. **Mobile (`< 1024px`) and `prefers-reduced-motion: reduce`:**
   - Never pinned on `< 1024px`; renders three zoomed specimen crops (legible at 390px) plus a stacked before/after pair.
   - Under `prefers-reduced-motion: reduce`: runway unpins, all six marks and the rebuilt after-page render statically side by side, hero entrance animations disable, and transitions reduce to short `140ms` opacity/colour fades (no `0.01ms !important` global resets).

## Rebuilt "after" specimen concept

Built in `.forma-ui/site-v4/after/index.html` using the exact copy of `tests/fixtures/editorial-slop.html` (`Archive the living city`).

- **Concept sentence:** *A walkable civic street index on warm newsprint — putting the dated route table and a labelled transect schematic above the fold instead of a dark mood backdrop and floating telemetry card, and tying every statistic to a visible footnote and log link.*
- Checked with `inspect_page.mjs --ship`: `0` console/contrast/microFont errors, `fonts=[Schibsted Grotesk]`, `lint=[none]`, `ship=[ok]`.

