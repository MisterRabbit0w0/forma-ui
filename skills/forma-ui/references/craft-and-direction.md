# Craft, Direction & Anti-Convergence

Open this file for persuasion/brand/editorial pages, multi-direction exploration, when choosing typography, color, and icons from scratch (§3 opens with the inherit-or-set style gate for every new page or project), or when a layout slot seems to want a small SVG or spot illustration. Examples use web terms (CSS, DOM, Chrome); on other platforms apply the same judgment through the platform's equivalents (see SKILL.md §0).

---

## 1. Five-axis tone & fuzzy-word translation

Derive tone from the product's audience, material, and context — never default to quiet minimalism when the product is energetic, tactile, editorial, or dense:

| Axis | Spectrum | Observable UI levers |
| --- | --- | --- |
| Energy | Quiet ↔ Loud | Saturation budget, contrast, scale tension |
| Finish | Raw ↔ Refined | Hairlines, grid tolerance, edge crispness, grain/texture |
| Density | Airy ↔ Dense | Whitespace rhythm, rows visible above fold, control compactness |
| Weight | Light ↔ Heavy | Font weight, solid tonal blocks, shadow hardness |
| Mood | Playful ↔ Solemn | Corner radii (`0px` sharp ↔ generous pills), motion overshoot, illustration |

Translate vague adjectives before writing CSS:
- **"Clean / minimal"** → specify density tier and *what was removed and why*.
- **"Premium / refined"** → specify alignment tolerance, type contrast ratio, surface count, and hue limit.
- **"Bold / impactful"** → specify display-to-body ratio (`3.5×–5×` on persuasion pages), focal visual area, and tonal contrast.
- **"Smooth"** → specify transition pattern (shared-element, curtain, directional slide) and duration.

---

## 2. Persuasion & editorial composition (decide before writing copy)

Models default to a 50/50 split (text left, boxed image right) because they write headline + paragraph + spec grid + CTA first. **A 2-column text-left / boxed-photo-right hero is the LLM factory reflex — do NOT choose it on single-page builds unless the user explicitly asks for it.** Commit to a spatial skeleton **before** writing copy, and fit copy to the skeleton:

| Skeleton | Composition |
| --- | --- |
| **Full-bleed visual stage + safe-zone type** | Hero photograph, landscape, or canvas spans `100vw` edge-to-edge with zero picture frame; headline & CTA sit cleanly in a calm tonal safe zone |
| **Seamless ground-melted artifact** | Physical hardware or hero object blends seamlessly into the exact canvas hex (locked studio background or feathered edge — zero border, zero card box, zero sharp rectangular frame) |
| **Canvas / live-instrument as hero** | The working product or live interactive instrument *is* center stage above the fold; headline and primary action grow directly out of it |
| **Full-width typographic masthead + showcase** | Oversized `3.5×–6×` display headline spanning the full grid directly above full-bleed or wide visual proof |
| **Editorial asymmetric collage** | Multi-scale borderless plates locked to strict alignment axes without uniform box padding |

Rules:
- Above the fold across desktop (`1440×900`), laptop (`1280×720`), and mobile (`390×844`), headline, visual anchor, and primary action must lock together as one frame (no orphan top-left text heap with empty right space), and the bottom fold must land cleanly between bands rather than slicing a primary heading, CTA button, or lead plate in half. On mobile heroes, present physical artifacts clearly above or beside copy rather than burying them behind heavy low-contrast dark scrims.
- **Hero subtraction & anti-kicker discipline**: keep persuasion heroes to **Headline + at most 1 short lead line + Primary Action** locked onto the visual stage. **Never** wedge a 3–4 cell hairline spec/stat mini-table between the hero headline and the primary CTA (put specifications in their dedicated section below). **Never** stamp tracked-out ALL-CAPS English eyebrows (`FEATURES`, `OVERVIEW`, `FIELD ARCHIVE`), `01 / 02 / 03` ordinal hats over section headings, or `FIG. 01` / `PLATE 01` museum stickers under hero visuals.
- **Show, Not Tell (scan in 3 seconds)**: prove capability through a live interactive instrument, real output specimen, or concrete visual before/after — never require visitors to read 3-line prose paragraphs, adjective-heavy feature bullets, or eyebrow pills to understand what the product does.
- **Proof sections & closing band**: after the hero, run 3–5 proof sections — each one claim, one visual demonstration (to-scale comparison, usage scenario, before/after, live instrument, spec table), one short line of copy. End on a closing conversion band in the brand color that restates price / date / offer next to the form, validates inline, and confirms with a concrete outcome ("已预约，12 月 20 日开售当天短信通知 138****5678"). A restrained page is dense with proof and empty of filler — not short.
- Vary section cadence down the page: never repeat the exact same layout rhythm twice in a row.
- **Mixed-aspect grid alignment**: in collections combining portrait and landscape plates, use `CSS Grid` (`align-items: start` or calibrated `grid-column: span 2` cells) with borderless figure+caption entries rather than equal-height bordered white cards that trap tall empty whitespace beneath horizontal plates, and avoid multi-column `column-count` masonry whenever entries carry numbered reading order (`01..N`) so left-to-right sequence stays strictly intact.

### Editorial / publication / collection pacing
When building a magazine, monograph, lookbook, exhibition, or curated collection front page (distinct from a SaaS product landing):
- **Unmistakable lead / cover story**: give the lead feature dominant scale, spatial framing, and thematic thesis so readers spot it in under 2 seconds — never flatten the cover story into the same card tier as regular entries.
- **Deliberate reading progression**: alternate spatial rhythms (wide full-bleed lead feature, asymmetric portrait+landscape pairings, compact aligned index rows) rather than dumping items into a monotonous uniform `N × M` card wall. Use numbering strictly for genuine catalog/archive IDs already in the data — never as ornamental `01 / 02` section hats.
- **Title-length resilience**: author realistic variance in headline length (terse 2–6 char titles alongside 16–28 char compound titles). Anchor rows by top media edge or CSS `subgrid` / consistent baseline rules so short and long titles coexist cleanly without jagged card heights or single-line `text-overflow: ellipsis` truncation on primary headings.

---

## 3. Product-derived palette, typography & icons

### Style gate: inherit or set — never default (new pages and new projects)
Decide which case applies before touching color or type, and say which in the plan:
- **New page in an existing product → inherit.** Find the style source in this order: `DESIGN.md` / brand guide → design tokens (CSS custom properties, Tailwind or theme config, asset catalogs) → the component library in use → the nearest sibling screen. Reuse its families and type scale, palette, radii, spacing, elevation, icon set, and motion; name the source in lines 4–5. A departure (line 3) is expressed with the existing tokens. If the "existing style" is only an untouched framework default, treat the work as a new project and propose a style first.
- **New project → set.** Commit lines 4–5 from the product's material and audience using the rules below (≤ 2 families + mono, a palette with one owning brand color, radii, density tier, icon set), then record them as tokens (CSS variables or a theme file) before building the first page; later colors, tints included, derive from those tokens, so every later page inherits them instead of re-deciding.
- **Not a style** (never the shipped look unless the user explicitly asks for it): an untouched framework or UI-kit theme (stock Tailwind, shadcn/ui, Bootstrap, Material, or Ant palettes and radii), browser defaults (Times, default blue links, unstyled form controls), system font + grey + one stock blue/indigo/violet accent, or the palette you reach for in every project.
- **Delivery names the source**: "inherited from the `--brand-*` variables and the settings screen" or "set in lines 4–5, recorded in `theme.ts`".

### Palette (derive polarity from the material, break the beige-terracotta rut)
- First source: existing brand assets, physical materials, or product photography. **Sample the hue from the goods**: coffee → roasted-bean browns and crema; bakery → crust and flour; woodwork → the species; resin printing → the resin and the machine; clinics → clean whites with one calm signal. Warmth is correct for warm materials — the rut is *unearned* warmth (or unearned cold grey on a warm product).
- **Explicitly avoid the #1 second-wave AI comfort zone**: do **not** default to lukewarm stone-beige/oatmeal (`#F4F1EA` / `#ECECE8`) paired with terracotta/rust (`#C45A28` / `#9E2A22`) or muddy charcoal-beige unless locked brand tokens or genuinely warm paper/craft materials require it — and never fall back to indigo-violet neon gradients either.
- Commit to a bold, domain-true palette polarity so distinct products never look like skins of one theme:
  - **Crisp achromatic studio / precision engineering**: pure white (`#FFFFFF` / `#FAFAFA`), cool architectural slate (`#F2F4F7` / `#E9EDF2`), or deep optical obsidian (`#090B0E`), letting photography or one sharp signal color lead.
  - **Stark monochrome / Swiss high-contrast**: pure black ink on bright paper white (or inverted darkroom) with color strictly reserved for real photography or active data states.
  - **Atmospheric / domain-grounded bands**: full-bleed dark optical chamber, cold glacial slate, or hard-edge dark-on-light / light-on-dark section alternation without muddy gradients.
- **One confident color owns a surface**: let the brand/product color fill one large structural surface — a hero field, header band, or closing conversion band — instead of appearing only on buttons and badges.
- **Anchor contrast on light canvases (never bleach)**: when working on `#FFFFFF` or `#F8FAFC` light canvases, anchor visual weight and chromatic richness with at least one decisive dark/brand structural band (such as a solid brand header or focal stage) plus crisp filled primary/accent controls rather than leaving the header, cards, and buttons all pale white/grey outlines.
- Define explicit semantic roles: `bg`, `surface`, `ink`, `ink-muted`, `accent`, and status states (`danger`/`warning`/`success` never relying on color alone and never styled as one-hue traffic-light boxes).

### Typography
- Default to **≤ 2 font families** (display + UI/body, or one family separated by weight/scale; add `tabular-nums` monospace for aligned numbers, codes, IDs, and live telemetry readouts). A whole-surface monospace voice (terminal, dev-tool, brutalist, archive) is a legitimate direction when the product calls for it — commit to it deliberately and give CJK an explicit partner (below).
- **Persuasion / editorial**: establish dramatic scale contrast (`3.5×–5×` between display hero and body).
- **CJK + Latin & anti-slop small text**: pair intentional display + reading body voices with explicit CJK fallbacks (`"Songti SC", "STSong", "Noto Serif CJK SC"` for serif editorial registers; `"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC"` for crisp sans) so Chinese glyphs never hit jarring system defaults or squashed tracking. **Never** leave Chinese labels, captions, or prose to a bare `monospace` stack: CJK glyphs are already full-width, so `monospace` adds no mono character and only drops them onto an uncontrolled system fallback, while 0.6em Latin beside 1em CJK breaks the grid (sprinkling such `10–12px` labels to look "technical" reads unmistakably as AI template slop). If the surface genuinely commits to a mono voice, either name an explicit CJK partner in the stack (`"SF Mono", Menlo, "PingFang SC", "Noto Sans SC", monospace`) or use a CJK-aligned mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC); keep `·` restrained — proper-name 间隔号 and one short 2–3 item run of same-kind secondary facts are fine, but never 4+ item chains, mixed-type strings (`React · 已上线 · ¥299 · 热门`), slogan eyebrows, or per-row 3+ field chains that should be aligned columns (use whitespace gaps, column alignment, or natural punctuation instead), and protect 2-char compound CJK nouns and numbers+units (`white-space: nowrap`, `text-wrap: pretty`) against orphan tails.

### Icons (never hand-draw complex SVGs — source real designer vectors)
Do not force one icon style onto every product, and **never** hand-sketch multi-curve `<svg><path>` icons or blobby vector mascots from memory. Match icon geometry to the type voice and product tone (or use crisp typographic marks `→ ↗ ×` on editorial layouts — omit `·`):
- **Refined / editorial**: thin/light `1–1.5px` stroke (`ph` Phosphor Light, `iconoir`)
- **Industrial / technical / B2B**: crisp square/sharp caps, tight optical grid (`carbon`, `material-symbols` Sharp, `radix-icons` 15px)
- **Friendly / consumer**: rounded or filled/duotone (`ph` Fill/Duotone, `mingcute`, `ri` Remix Icon)
- **Existing codebase**: strictly keep the repository's existing icon pack, box size, and stroke weight.
- **How to source SVG icons cleanly**:
  1. **Framework / npm repos**: import from the repo's installed icon library (or install one tone-matched open-source icon package).
  2. **Zero-build HTML / prototypes**: use `<skill>/scripts/fetch_assets.mjs icons` to query & pull authentic open-source designer SVGs from Iconify:
     ```bash
     node <skill>/scripts/fetch_assets.mjs icons --search "sliders" --prefix ph,carbon,radix-icons
     node <skill>/scripts/fetch_assets.mjs icons ph:aperture-light ph:sliders-horizontal --mode sprite --out assets/icons
     # For single-file online HTML (verified direct HTTPS URL + currentColor CSS mask):
     node <skill>/scripts/fetch_assets.mjs icons ph:aperture-light --mode remote
     ```

### Small graphics & spot illustrations (the slot no icon pack fills)
Models draw construction geometry well (circles, arcs, straight runs, rounded rects, grids, numbers mapped to lengths) and organic freehand badly (hands, faces, animals, foliage, mascots, blobs, objects with complex silhouettes). Route each slot by its job before drawing anything:

| Slot job | Source, in order | Never |
| --- | --- | --- |
| Filler (feature row, stat tile, section head, card corner) | Delete it — type, spacing, and the content carry the block | Pastel icon tiles, one decorative glyph per bullet |
| UI glyph ≤ 32px (action, object, state) | Repo icon pack → `fetch_assets.mjs icons` → typographic mark (above) | Hand-written `<path>` icons |
| Information (status, quantity, progress, trend, comparison, swatch, plan, route) | Code-drawn from the real values: bars, rings, dots, ticks, swatches, plan lines | Decorative charts with invented numbers |
| Brand or partner mark | The real asset, or the name set in type | A lookalike logo |
| Concept spot ≥ ~96px (empty state, onboarding, 404, error, editorial card, docs section) | Repo/brand illustration set → host image generation with one locked style descriptor → code drawing under the grammar below | Freehand scenes, stock metaphors |

**Constrained grammar for code-drawn spots** (the method of editorial illustration systems; the look still comes from the product):
1. **One metaphor from a verb**: reduce the message to one verb (filter, connect, wait, protect, find) and pick one everyday object or system that performs it; remove secondary objects until it reads in a second at its real size. Avoid stock metaphors — lightbulb, rocket, target, handshake, puzzle piece, gear, shield-with-check — unless turned into a specific action.
2. **Three layers, colors from the page**: field = the container's own CSS background (never a baked full-canvas `<rect>`), one flat carrier silhouette, one ink. Pull colors from page tokens (`currentColor`, `var(--…)`) so themes and dark mode follow; ≤ 3 tones, no gradients, shadows, glow, or 3D.
3. **Construct, don't sketch**: circles, arcs, straight segments, rounded rects, at most a couple of simple quadratic curves; ≤ ~7 elements in the focal cluster; coordinates on a coarse grid (e.g. 8 units in a `0 0 160 160` viewBox); 10–15% clear margin.
4. **One stroke for the whole set**, matched to the icon pack or type stem at rendered size (`vector-effect: non-scaling-stroke` keeps it constant as the SVG scales); caps and joins match the icons (round for friendly, square for technical).
5. **No organic anatomy**: if the metaphor needs a hand, face, body, animal, or plant, choose another metaphor or source an asset. Displacement-filter wobble (`feTurbulence` + `feDisplacementMap`) does not make lines look hand-drawn — real hand-drawn styles come from brush pressure in filled outlines, which code cannot fake; use that look only with drawn assets.
6. **A set is one system**: same grid, stroke, tones, and carrier logic; vary the object, not the style. Static by default; at most one slow loop, removed under reduced motion.
7. **Size floor ~96px**: smaller, any drawing turns to noise — use an icon. Render at real size and 2× in Chrome before shipping.

**`anthropic-art` and other house-style illustration skills**: community skills named `anthropic-art` (several repos share the name) reproduce Anthropic's own editorial look — ivory `#FAF9F5` carrier, `#141413` brush ink, accent fields such as clay `#D97757` or heather `#CBCADB`. Fit: Anthropic/Claude-related content or a user who asks for that look by name, at card, hero, and spot sizes (≥ ~160px). Anywhere else the look borrows another company's identity and lands in the beige-terracotta rut banned above — take the grammar above instead. Anthropic's originals are transparent, fill-only SVGs (a handful of brush-outline paths, no filters) set on a CSS color field; model-written imitations with uniform strokes and displacement filters read as thin stock line art beside them, and none of them work as icons.

---

## 4. Photography, textures & asset referencing paths (local vs. verified remote URL)

Never guess/hallucinate external image URLs from memory, and never ship `picsum.photos`, `placehold.co`, deprecated `source.unsplash.com`, or flat CSS gradients pretending to be photographs. Choose from **4 real sources** and **2 delivery modes**:

- **4 Real Asset Sources**:
  1. **Existing repo/user assets**: inspect existing `assets/` or `public/` images via `read_file` first and build around their real dimensions and tones.
  2. **Host image generation (`image-generator`)**: when bespoke product hardware, craft, or studio visuals are needed and authorized, generate art-directed plates copied into `assets/` — locking one shared industrial-design, surface-material, lighting, and color-temperature descriptor across every angle of the same object.
  3. **Open-license archives & CC0 textures (`fetch_assets.mjs media`)**: for real-world nature, architecture, historical artifacts, astronomy, or seamless physical textures, search keyless open APIs (`commons`, `aic`, `cleveland`, `met`, `nasa`, `polyhaven`) and **visually inspect the contact sheet PNG before choosing**:
     ```bash
     node <skill>/scripts/fetch_assets.mjs media "celadon porcelain" --source all --limit 8 --sheet .forma-ui/candidates/sheet.png
     ```
  4. **Code-drawn product & material renderings (SVG / CSS / Canvas)**: when no photo can be verified, draw the protagonist itself — the device silhouette with its real proportions and one telling detail (a resin vat, a lit build plate), a cross-section that proves a spec at scale, coffee beans or bags tinted by actual roast level, fabric swatches by weave. Keep geometry simple and deliberate (consistent stroke, 2–4 tones from the palette, no gradients pretending to be photos), size it to the slot it owns (hero ≈ 40%+ of the first screen; catalog cards ≈ ½ of the card), and vary it by each item's real attributes. Draw in the **domain's own convention**: architecture and interiors as hairline elevations, sections, or axonometrics (with a dashed or tinted line separating the kept structure from the new insertion); hardware as shaded volumes; food and drink as material color fields and packaging; maps and infrastructure as plan diagrams. Every item in a set gets its own drawing derived from its attributes (roof profile, openings, scale, material) — one archetype recolored nine times reads as filler. Also use code drawing for dynamic parameter-linked graphics (optical simulators, waveforms, fleet bar charts). A flat solid tile holding only a label is **not** an image — it reads as a placeholder.
- **2 Valid Referencing Modes (choose by delivery constraint)**:
  - **Local cached (`--mode local`, default for offline/production builds)**: downloads verified media into `assets/`, resizes oversized museum originals cleanly (`--max-width 1600`), and appends license attribution to `SOURCES.md`:
    ```bash
    node <skill>/scripts/fetch_assets.mjs get M1 M3 --mode local --out assets/media --max-width 1600
    ```
  - **Verified direct remote web URL (`--mode remote`, valid for online pages & single-file HTML deliverables)**: tests HTTP 200, image magic bytes, intrinsic pixel dimensions, and cross-origin `Referer` hotlink safety before embedding `https://...` directly (same rule applies to online web fonts via Google Fonts / Bunny / jsDelivr and Iconify remote SVG URLs), then confirm `brokenImages: 0` in real Chrome via `check_visual.mjs`:
    ```bash
    node <skill>/scripts/fetch_assets.mjs get M1 M3 --mode remote
    ```
- **Honor intrinsic portrait vs. landscape geometry**: record each image's real `width × height` (`landscape` vs. `portrait`). Design dedicated layout slots for both horizontal (`16:10`, `3:2`) and vertical (`3:4`, `4:5`) plates — e.g., asymmetric editorial diptychs pairing a tall vertical plate with a wide horizontal plate, or aspect-aware borderless gallery columns (`align-items: start`). Never force vertical photography into wide horizontal crops or lock a mixed collection into one identical aspect box.
- **Seamless integration over boxed inserts**: treat photography as spatial architecture, not a rectangular clip-art box floating inside container padding. For physical objects/hardware on studio grounds, lock the image prompt's studio backdrop to the exact canvas tone and blend seamlessly (via edge feathering or `mix-blend-mode: multiply` on light grounds) with zero border or card box; for landscapes, environments, and exhibitions, let the hero photograph span `100vw` full-bleed as the stage behind safe-zone typography.
- **Gallery-only captions & zero filler footers**: reserve concise `<figcaption>` notes strictly for multi-image archive/detail galleries (never paste `FIG. 01` / `PLATE 01` stickers under a hero banner), never bake UI text into raster images, never leak build notes or raw usernames, and **never** append a linkless `<footer>` repeating product specs, archive ranges, or boilerplate descriptions (if there are no genuine cross-page navigation or legal links, omit `<footer>` altogether).

---

## 5. Multi-direction divergence check

When comparing multiple directions:
- Compare **grayscale wireframes** first — if the block silhouette is identical, re-pick the skeleton instead of recoloring.
- Across **hero skeleton, typography, palette, and visual anchor**, any two directions may share **at most 1 trait**.
- Pass the **blind thumbnail test**: shrink each candidate to 480px width with text masked — each must project a distinct product mood.
