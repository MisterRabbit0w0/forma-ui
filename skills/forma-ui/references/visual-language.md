# Visual Language

Type, colour, space and restraint. These rules apply to every surface; persuasion pages add concept and art direction on top ([forma-landing](../../forma-landing/references/concept-and-art-direction.md)), tools add density and states ([workspaces-and-dashboards.md](workspaces-and-dashboards.md)).

Work from the whole to the detail: first the focal point, composition and density; then spacing, type and colour; then details. Every change should name a visible problem, its cause, and the expected improvement.

---

## 1. Typography

Typeface selection lives in [type-pairings.md](type-pairings.md). This section is about using type well.

### Roles and scale

Fix a small set of roles and keep each one consistent across the page.

| Role | Latin size | CJK size | Line height (Latin / CJK) | Weight |
| --- | --- | --- | --- | --- |
| Display (persuasion pages) | 48–112px via `clamp()` | 36–72px | 0.95–1.1 / 1.15–1.3 | Let size carry it; 400–600 for most faces |
| Section heading | 24–40px | 22–32px | 1.1–1.25 / 1.25–1.35 | 500–600 |
| Object / card title | 16–20px | 15–18px | 1.25–1.35 / 1.4–1.5 | 500–600 |
| Body | 16–18px (pages), 13–15px (tools) | 15–17px (pages), 13–14px (tools) | 1.5–1.65 / 1.65–1.8 | 400 |
| Meta, labels, table cells | 12–14px (12px floor) | 12–14px | 1.35–1.5 | 400–500 |

- **Landing pages need real scale contrast** (display roughly 3.5–6× body). Tools need tight, even steps.
- **Weight restraint:** most text at 400. When everything is semibold, nothing is. `inspect_page.mjs` flags screens where more than 45% of body text is ≥ 600.
- **Measure:** Latin prose 55–75 characters per line (90 hard ceiling); CJK prose 28–38 characters.
- **Tabular numerals** for anything compared, aligned or updating.
- **Headlines are set, not poured:** check every break at 1440 and 390, break on meaning, no orphans. Never fix a heading's height to one line.

### Latin + CJK

- CJK body line height 1.65–1.8; never below 1.55.
- No negative tracking on CJK body; keep 0 to +0.02em.
- CJK looks heavier: Medium (500) for headings and buttons, Regular (400) for body; never 800 below 24px.
- Latin face first in the stack, CJK second, system fallbacks last.
- Keep numbers with units and unbreakable words together (`nowrap` on short spans); a single character on the last line is a defect.
- Write the copy in the product's language; don't fill space with decorative English.

## 2. Colour and surfaces

Every colour has one job: text, background, action, selection, or status.

| Token | Job | Notes |
| --- | --- | --- |
| `--bg` | Page ground, most of the area | Can be white, near-black, paper, or a bold brand colour — whatever the concept says |
| `--surface` | Raised panels, drawers, primary work areas | Separate by a small lightness step before reaching for borders and shadows |
| `--well` | Recessed areas: inputs, code, table headers | A step darker (light themes) or deeper (dark themes) than `--bg` |
| `--ink` | Primary text and icons | Body contrast ≥ 4.5:1 against its actual background |
| `--ink-muted` | Secondary text | Still ≥ 4.5:1 — muted is not faint |
| `--accent` | Primary action, selection, focus | One accent. It may be loud; it must be consistent |
| status colours | Error, warning, success | Only for real states, never decoration; never colour alone |

- **Where colour comes from:** the brand, the product, the photograph, the user's moment, or the concept. Write the source down. "Warm stone + terracotta" or "near-black + champagne gold" chosen for no reason is a default, not a palette.
- **Single-colour systems** (one hue + ground, everything else derived by opacity or mixing) are often more distinctive than grey + accent.
- **Hard-edged colour blocks** (a full-bleed dark section on a light page) create clear pauses; use one deliberate shift or a regular alternation, not random striping.
- **Contrast floors** (checked by `inspect_page.mjs`): 4.5:1 normal text, 3:1 large text (≥ 24px, or ≥ 18.66px bold), 3:1 for control boundaries and focus rings.
- **Text over images** sits on a genuinely calm area of the image. If it needs a heavy dark gradient to be readable, move the text or change the image.

## 3. Space and grouping

- **Proximity before boxes.** Tight gaps inside a group, generous gaps between groups. If spacing makes ownership obvious, the border and background can go.
- **One spacing scale** (4px or 8px base). Odd values only for optical corrections.
- **Surfaces over borders.** Group with space and small tonal steps; use hairlines where they carry structure (tables, dense lists, a deliberate Swiss grid).
- **One radius language.** 0–4px for architectural/technical/editorial; 6–12px for friendly tools and consumer apps; inner radius = outer radius − padding. Don't round tables, inputs, badges and buttons all to 24px.
- **Alignment rails.** Shared left edges and baselines across sections make a layout feel considered with no decoration at all.
- **The parent lays out children; components only own their insides.** Don't stack margins from three layers to make one gap.

## 4. Icons and controls

- One icon set per product, one size grid, one stroke weight that matches the type (thin type → 1–1.5px strokes; heavy type → 2px or filled). The default (24px, 2px stroke, round caps) is fine for tools and says nothing on a brand page.
- No emoji as UI. Text characters (→ ↗ ※ §) can replace icons on editorial pages. ↗ means "opens elsewhere".
- An icon next to a title beats an icon trapped in a pastel circle.
- Everything clickable looks clickable and responds. Default, hover, pressed, focus, selected, disabled and busy look different. Hover-only actions need a touch and keyboard path.
- State changes don't resize hit areas or push neighbours around.
- Controls share one grammar (radius, fill depth, weight, pressed offset, selected style) across buttons, inputs, tabs, switches.

## 5. Example content

Templates give themselves away through fake data. Avoid round numbers (1,000 users, +10%), John Doe and Acme, every timestamp "2 hours ago", "Lorem ipsum", "Title", "Description", and "Learn more" on every card. Real data is uneven: 1,238 users, +1.83%, "just now", "yesterday 16:12", "Mar 14"; names of different lengths (which also tests the layout). When a page has many demos, give them one shared fictional world — the same company, people and files — so they corroborate each other.

On persuasion pages, the rule is stricter: no invented proof at all ([positioning-and-copy.md](../../forma-landing/references/positioning-and-copy.md) §7).

## 6. Subtraction and the three generations of slop

Before calling any screen finished, remove at least two things that aren't earning their place, and check the screen against the patterns below. Items marked **lint** are flagged automatically by `inspect_page.mjs`.

### Generation 1 — the 2023 SaaS template
| Pattern | Replace with |
| --- | --- |
| Indigo→violet gradient, gradient-clipped headline (**lint**) | Solid ink; hierarchy from scale |
| Centered pill badge above the headline | Nothing, or one plain line of context |
| Pastel icon tiles (**lint**), emoji bullets | Bare icon beside the title, or no icon |
| Cards inside cards (**lint**), walls of identical boxes (**lint**) | One container; group with space and tone |
| Same-colour status pills everywhere (**lint**) | Colour only for exceptions; normal states as text |
| Coloured left-border callouts (**lint**) | A tonal well, or just a heading |
| Glowing/pulsing dots on static labels, glassmorphism, blur blobs | Remove |
| "Not just X — it's Y", *seamless/elevate/unlock* | The specific claim |

### Generation 2 — the sterile wireframe
What you get when Generation 1 is deleted and nothing is put back: bare white or black boxes with grey hairlines, no light, no voice, a declared font that silently fell back to Georgia (**lint**: `display-font-fallback`), physical products hand-drawn from SVG shapes (**lint**: `crude-svg-hero-illustration`), static cards with fake numbers pretending to be software.
Fix: a concept, real type actually loaded, real imagery or the real product, a live interaction where the product's value is interactive.

### Generation 3 — the editorial template
The current default of "premium" AI design, including earlier versions of this skill: atmospheric photograph behind a serif headline on the left with a floating dashboard card on the right (**lint**: `default-split-hero`); one italic coloured word in the headline (**lint**: `italic-accent-headline`); small uppercase monospace labels everywhere (**lint**: `mono-label-saturation`); `01 · SECTION` kickers over every heading (**lint**: `kicker-overuse`, `numbered-section-markers`); rows of big numbers with no source (**lint**: `unsourced-stat-row`); coordinates and version numbers as decoration; the same handful of material worlds (glasshouse and monstera, X-ray specimens, liquid amber, dunes, fluted glass).
Fix: start from the product's concept ([concept-and-art-direction.md](../../forma-landing/references/concept-and-art-direction.md)); labels only where they add information; numbers only with provenance.

A clean lint report doesn't make a page good. It removes the most recognisable reasons it would look machine-made.
