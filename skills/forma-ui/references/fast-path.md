# Fast Path — The Default Loop

For any new screen, page or flow where the direction is clear (or the user said "just build it"). Persuasion pages run this loop inside the larger engagement in [forma-landing](../../forma-landing/SKILL.md); if the user wants options, start with [design-direction.md](design-direction.md).

---

## 1. Decision card (six lines, inline)

Write it in your reply, not in a separate spec file. Each line is a concrete choice; a line you can't fill concretely is the part of the design you haven't thought through yet.

```markdown
1. User and task: <who, on what device, doing what; primary viewport>
2. Protagonist and action: <the one thing the first screen is about; the one primary action; how secondary actions step back>
3. Convention and deviation: <what this category's users expect (keep it); the one place this design departs, and the product reason>
4. Direction: <surface type + one sentence: the concept (persuasion) or the working posture (tool)>
5. Type, colour, imagery: <families and roles; ground/surface/ink/accent and where they come from; the main visual and its source>
6. Motion and states: <feedback on the primary action, one state transition, first load; the states the main flow passes through (empty, loading, error, success)>
```

Words like *premium, clean, modern, elegant* don't count as decisions. Replace each with something visible on one of these lines.

**Confirm once, only if needed.** If direction is genuinely open (no brand, high-stakes redesign, or the user asked for a proposal), send lines 2–5 compressed to 3–4 lines and stop. Otherwise continue.

## 2. Build the real thing

- **Tokens first.** Colours, type steps, spacing, radii and shadows as CSS custom properties (or the repo's existing tokens) before styling regions.
- **Real fonts, actually loaded.** Wire `@font-face` or the project's font pipeline; never rely on a family name that isn't loaded ([type-pairings.md](type-pairings.md)).
- **Real content.** Domain-accurate labels, uneven realistic data, long names, mixed-language strings, tabular numbers ([visual-language.md](visual-language.md) §5). On persuasion pages, the copy deck comes first and nothing is invented.
- **The first screen matches the surface.** Persuasion: the chosen skeleton and concept. Tool: the work itself under a one-line header — no hero, no banner.
- **Main flow and its states**, not just the default view: empty, loading, error, success, disabled, long content. Overlays with focus management and interruptible exits ([usability-depth.md](usability-depth.md)).
- **Desktop and mobile together** (1440×900 and 390×844). Mobile is re-composed, not shrunk.
- **Existing repos:** use their components, tokens and libraries; fix problems at the source ([brownfield-renovation.md](brownfield-renovation.md)).

## 3. Look at it in a real browser

Never judge UI from source code. Batch a set of changes, then capture:

```bash
node <skill>/scripts/inspect_page.mjs <file-or-url> --root . \
  --size desktop,mobile --stress-probe --out .forma-ui/<task>/shots
# persuasion pages: add --ship
# hidden states: add --steps "drawer: click [data-open]; wait 250"
```

If anything animates or scrolls in a scripted way:

```bash
node <motion-skill>/scripts/motion_check.mjs <file-or-url> --root . --audit \
  --out .forma-ui/<task>/motion
```

**Fix every blocking finding before review:**

| `report.json` | Blocking |
| --- | --- |
| `issues` | Console errors, page errors, failed requests, broken images, blank canvases |
| `geometry` | Horizontal overflow, clipped or overlapping controls, occluded click targets, touch targets under 40px on mobile |
| `contrast` | Text under 4.5:1 (3:1 large), text under 12px, prose lines over 90 characters |
| `typography` | Any declared font that didn't load (`display-font-fallback`) |
| `stressFindings` | Breakage with long or mixed-language strings |

**Treat `lint` findings as questions:** each one names a pattern that usually signals a template. Fix it, or keep it and write down why ([visual-language.md](visual-language.md) §6). `ship` findings are blocking for persuasion pages ([ship-and-handoff.md](../../forma-landing/references/ship-and-handoff.md)).

**Then look at the screenshots yourself**, at 100%, for what a script can't judge: Can you name the protagonist and action within three seconds? Does the composition breathe? Do multi-line headings, body text and narrow-screen wraps collide, clip or orphan? Is the primary action inside the mobile viewport? Saving a screenshot is not looking at it.

For anything that saves data: save, reload, read back; then make it fail once.

## 4. One independent review

For new screens and redesigns, after your own check passes, send a reviewer who has **no build history** ([review-protocols.md](review-protocols.md)):

- **Visual:** a fresh subagent gets only the desktop and mobile screenshots, `report.json`, a 2–4 line goal, and the path to [blind-visual-reviewer.md](blind-visual-reviewer.md). No explanations of your choices.
- **UX:** for flows that do something (forms, multi-step, saving), a fresh prober gets the URL/file and [ux-risk-prober.md](ux-risk-prober.md), with no scripted happy path.
- **Persuasion pages** also get the five-second copy test ([positioning-and-copy.md](../../forma-landing/references/positioning-and-copy.md) §12).

Act on the score: **9+** ship after subtraction; **7.5–8.9** fix the listed defects and re-check only what changed; **under 7.5** don't polish — revisit the decision card.

Optional polishing rounds: at most three. Keep the best-scoring version; if a round doesn't improve by at least 0.3 or makes it worse, stop and revert to the best.

No subagents or no image viewing on this host? Review your own screenshots against the reviewer manual and say in the delivery that the review was not independent.

## 5. Subtract, then deliver

Look at the final screenshots and ask: *what can I remove so the rest hits harder?* Remove at least two things that survived the build — a redundant subtitle, an eyebrow label, a duplicate border, a second shadow, a decorative divider, a badge nobody asked for. Re-capture only what changed.

Deliver per [SKILL.md](../SKILL.md) §5: what changed (paths), what was verified (only real checks), what wasn't done, up to three next steps with costs.

---

## Common failure modes

| Failure | Do instead |
| --- | --- |
| Polishing before the automated checks pass | Fix overflow, contrast and font loading first |
| Explaining your choices to the reviewer | Send evidence only; justification produces flattering scores |
| Fixing a "boring" screen by adding badges and cards | Increase scale contrast, tighten the grid, or strengthen the one main visual |
| A sixth round of micro-tweaks | Three rounds maximum; keep the best version |
| Shipping a persuasion page with no metadata or a fake testimonial | Run `--ship`; use placeholders and list them |
