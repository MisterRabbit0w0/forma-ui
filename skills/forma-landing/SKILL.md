---
name: forma-landing
description: "Landing pages, brand sites, launch and campaign pages delivered end-to-end — positioning, copy, concept, art direction, responsive build, form/analytics wiring, SEO and share metadata, performance, deploy prep and client handoff — to the standard of a $2,000 freelance landing-page engagement. 落地页、品牌官网、发布页与活动页的完整交付：定位、文案、概念、美术方向、响应式实现、表单与统计接入、SEO 与分享卡片、性能、部署准备和交接文档。Use when the page's job is to persuade or present (sell, launch, announce, exhibit). Do NOT use for dashboards, admin tools, docs, settings or forms inside an app (use forma-ui), or for one-line copy/colour edits."
metadata:
  version: "4.0.0"
  compatibility: "Any SKILL.md host (Claude Code, Cursor, Codex, Gemini CLI, Antigravity). Optional: Node 22+ with local Chrome for inspect_page.mjs / prep_occlusion.mjs / motion_check.mjs; an image generator for bespoke imagery."
---

# Forma Landing

A good freelancer charging $2,000 for a landing page delivers more than a page: a clear position, copy that sells, a concept that belongs to the product, a responsive build, working forms and analytics, link previews, a fast load, and a handoff the client can run with. This skill produces that whole package. The page is half the job; words, wiring and handoff are the other half.

Shared foundations live in `forma-ui` and `forma-motion`.

## Three skills, one page

Every persuasion page loads all three skills together:

- **`forma-landing`** (this skill) — position, copy, concept, art direction, architecture, wire-up, ship and handoff.
- **`forma-ui`** — [visual-language.md](../forma-ui/references/visual-language.md), [type-pairings.md](../forma-ui/references/type-pairings.md), the build/check loop ([fast-path.md](../forma-ui/references/fast-path.md)), blind review ([blind-visual-reviewer.md](../forma-ui/references/blind-visual-reviewer.md)) and [tools.md](../forma-ui/references/tools.md).
- **`forma-motion`** — [SKILL.md](../forma-motion/SKILL.md), motion timing and feel ([principles-and-feel.md](../forma-motion/references/principles-and-feel.md)), interaction patterns ([interaction-patterns.md](../forma-motion/references/interaction-patterns.md)), scroll sequences ([one-take-choreography.md](../forma-motion/references/one-take-choreography.md)) and `motion_check.mjs`.

Running `forma-landing` without `forma-motion` ships a static document; running it without `forma-ui` drops craft and review discipline.

---

## When to use

- Product, app or SaaS marketing sites and launch pages
- Brand sites for studios, shops, restaurants, makers, events, exhibitions
- Campaign, waitlist, announcement and "coming soon" pages
- Redesigns of any of the above (inspect the existing site and brand first)

Not for: dashboards, admin consoles, editors, docs, settings, checkout flows, or forms inside a product → `forma-ui`. Pure motion polish on an existing page → `forma-motion`.

## The engagement

Eight stages. Each produces something concrete. Scale it to the request (see *Sizing* below), but never skip copy (stages 1–2) or shipping checks (stages 6–7) — those are where AI-made pages are weakest.

| # | Stage | Output | Read |
| --- | --- | --- | --- |
| 0 | **Intake** — read what exists: live site, repo, brand files, product, docs. Fill the five intake answers. | Five answers, assumptions marked | [positioning-and-copy.md](references/positioning-and-copy.md) §1 |
| 1 | **Position** — positioning card and message house. | 4-line positioning, 1 claim + 3 pillars with proof, objection list | [positioning-and-copy.md](references/positioning-and-copy.md) §2–3, §8 |
| 2 | **Copy deck** — the whole page in words, section by section, before layout. | `copy.md` (or inline) | [positioning-and-copy.md](references/positioning-and-copy.md) §4–11 |
| 3 | **Concept** — three concepts, pick one (or present 2–3 directions if asked). | Concept sentence + decision card | [concept-and-art-direction.md](references/concept-and-art-direction.md) |
| 4 | **Wireframe + motion plan** — sections, jobs, layouts, proof; every section states its entrance, interaction, and whether it belongs to the signature sequence. | Wireframe + motion table | [page-architecture.md](references/page-architecture.md), [one-take-choreography.md](../forma-motion/references/one-take-choreography.md) |
| 5 | **Build** — tokens first, real copy, real assets, mobile designed alongside desktop, one signature sequence, motion system from `forma-motion` (one easing set, durations, interruptible exits, reduced-motion parity). | Working page | [fast-path.md](../forma-ui/references/fast-path.md) §2, [tech-stack.md](references/tech-stack.md), [interaction-patterns.md](../forma-motion/references/interaction-patterns.md) |
| 6 | **Wire-up** — forms, analytics events, legal links, 404, metadata, OG image, favicon. | Shippable page | [ship-and-handoff.md](references/ship-and-handoff.md) §1–4 |
| 7 | **Verify** — `inspect_page.mjs --ship`, `motion_check.mjs --audit` always, plus `--scroll-film "<signature stage>"` for the signature sequence, five-second copy test, blind visual review. | Verification ledger | [fast-path.md](../forma-ui/references/fast-path.md) §3–4, [forma-motion](../forma-motion/SKILL.md) |
| 8 | **Hand off** — deploy prep, `HANDOFF.md` with placeholder checklist, revision protocol; optional `present.html`. | Handoff package | [ship-and-handoff.md](references/ship-and-handoff.md) §5–6 |

**Confirmation points.** If the user is present and the direction is genuinely open, stop once after stage 3 with the positioning card, the chosen concept and the hero headline (3–6 lines total). If the user said "just build it", or the brief is clear, state your assumptions and continue. Don't stop more than once.

## Sizing

| Request | Do |
| --- | --- |
| "Make me a landing page for X" (default) | All stages, compressed: intake/position/concept as a short inline card; copy deck written but not shown separately unless asked; full build, wire-up, verify, handoff |
| "Show me some directions first" | Stages 0–3 with 2–3 directions as hero-only builds compared with `build_compare.py`; stop for a choice |
| "Just the hero / a quick mock" | Stages 0–3 inline, build the first screen only, skip wire-up; say what a full page would add |
| Redesign of an existing page | Capture before-screenshots first, keep brand assets the client owns, then all stages; deliver a before/after stitch |

## Standards

These hold on every page this skill produces:

1. **Five seconds.** A stranger can say what it is, who it's for and what to click from the first screen alone.
2. **Nothing fake.** No invented testimonials, customer counts, ratings, logos, uptime figures or press. Missing proof becomes a visible `[[placeholder]]` listed in the handoff.
3. **A concept, not a style.** The page's idea comes from the product (its artifact, its user's moment, its mechanism), passes the swap test, and is written as one sentence.
4. **No default formula.** Not the photo-plate-plus-split-card hero, the italic accent word, telemetry labels as decoration, numbered kickers, gradient SaaS, bento, or the stock material worlds — unless the concept independently leads there and the reason is written down ([concept-and-art-direction.md](references/concept-and-art-direction.md) §6).
5. **Every section has a job and a visual artefact** (no more than two text-only sections in a row); no two adjacent sections share a structure; one signature sequence (scroll-driven or interactive, designed with `forma-motion`) plus a consistent layer of entrances and micro-interactions.
6. **Real typography** chosen for the concept, actually loaded (verified), with a real scale.
7. **Shippable**: metadata, OG image, favicon, 404, working or honestly stubbed forms, budgeted weight, accessible, reduced-motion complete.
8. **Handoff a client can use** without you.
9. **Motion is verified:** audit passes, the signature sequence reverses cleanly, reduced motion gives a complete static page.

## Verification

```bash
# Rendered checks: layout, contrast, fonts, slop patterns, ship readiness
node skills/forma-ui/scripts/inspect_page.mjs site/index.html --root . \
  --size desktop,mobile --stress-probe --ship --out .forma-ui/<task>/shots

# Runtime motion audit (always) and scroll-film reversibility check for the signature sequence
node skills/forma-motion/scripts/motion_check.mjs site/index.html --root . \
  --audit --out .forma-ui/<task>/motion
node skills/forma-motion/scripts/motion_check.mjs site/index.html --root . \
  --scroll-film "<#signature-stage>" --out .forma-ui/<task>/film
```

Then the five-second test ([positioning-and-copy.md](references/positioning-and-copy.md) §12) and one blind visual review ([blind-visual-reviewer.md](../forma-ui/references/blind-visual-reviewer.md)) by a fresh reviewer with no build history. Fix the highest-impact findings, re-check affected sections, and report only checks that actually ran.

## Delivery message

1. What was built and where (clickable paths), the concept in one sentence, and why it fits.
2. Verification ledger: viewports, `inspect_page` summary (including `ship`), motion audit if run, five-second test answers, review score and what was fixed.
3. Placeholders the client must replace (from the handoff checklist).
4. Up to three next steps, each with what it costs (time, files, image credits).

## References

| File | Open when |
| --- | --- |
| [positioning-and-copy.md](references/positioning-and-copy.md) | Intake, positioning, headlines, CTAs, proof, voice, copy deck, five-second test |
| [page-architecture.md](references/page-architecture.md) | Choosing sections, the hero skeleton, rhythm, wireframe |
| [concept-and-art-direction.md](references/concept-and-art-direction.md) | Finding the concept, imagery, the formula alarm, photographic atmosphere, foreground layering |
| [tech-stack.md](references/tech-stack.md) | Deciding whether an effect needs a library; GSAP/Lenis wiring; fonts engineering |
| [ship-and-handoff.md](references/ship-and-handoff.md) | Forms, analytics, SEO/OG, performance budget, accessibility, deploy, `HANDOFF.md`, revisions |
| [card-and-container-prototypes.md](references/card-and-container-prototypes.md) | Feature/pricing/testimonial card anatomy, expanding containers, shader effects |

Scripts and templates:
- [scripts/prep_occlusion.mjs](scripts/prep_occlusion.mjs) — palette extraction from a photograph (`--analyze-only`) and transparent cut-outs for foreground layering.
- [templates/](templates/) — offline reference builds: `card-gallery.html`, `spatial-containers.html`, `material-shaders.html`, `occlusion-stage.html`. Use as anatomy references, not as page templates.
