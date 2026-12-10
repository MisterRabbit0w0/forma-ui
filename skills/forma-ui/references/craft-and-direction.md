# Craft, Direction & Anti-Convergence

Open this file for persuasion/brand/editorial pages, multi-direction exploration, or when choosing typography, color, and icons from scratch.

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
- Vary section cadence down the page: never repeat the exact same layout rhythm twice in a row.
- **Mixed-aspect grid alignment**: in collections combining portrait and landscape plates, use `CSS Grid` (`align-items: start` or calibrated `grid-column: span 2` cells) with borderless figure+caption entries rather than equal-height bordered white cards that trap tall empty whitespace beneath horizontal plates, and avoid multi-column `column-count` masonry whenever entries carry numbered reading order (`01..N`) so left-to-right sequence stays strictly intact.

### Editorial / publication / collection pacing
When building a magazine, monograph, lookbook, exhibition, or curated collection front page (distinct from a SaaS product landing):
- **Unmistakable lead / cover story**: give the lead feature dominant scale, spatial framing, and thematic thesis so readers spot it in under 2 seconds — never flatten the cover story into the same card tier as regular entries.
- **Deliberate reading progression**: alternate spatial rhythms (wide full-bleed lead feature, asymmetric portrait+landscape pairings, compact aligned index rows) rather than dumping items into a monotonous uniform `N × M` card wall. Use numbering strictly for genuine catalog/archive IDs already in the data — never as ornamental `01 / 02` section hats.
- **Title-length resilience**: author realistic variance in headline length (terse 2–6 char titles alongside 16–28 char compound titles). Anchor rows by top media edge or CSS `subgrid` / consistent baseline rules so short and long titles coexist cleanly without jagged card heights or single-line `text-overflow: ellipsis` truncation on primary headings.

---

## 3. Product-derived palette, typography & icons

### Palette (derive polarity, break the beige-terracotta rut)
- First source: existing brand assets, physical materials, or product photography.
- **Explicitly avoid the #1 second-wave AI comfort zone**: do **not** default to lukewarm stone-beige/oatmeal (`#F4F1EA` / `#ECECE8`) paired with terracotta/rust (`#C45A28` / `#9E2A22`) or muddy charcoal-beige unless locked brand tokens or genuinely warm paper/craft materials require it — and never fall back to indigo-violet neon gradients either.
- Commit to a bold, domain-true palette polarity so distinct products never look like skins of one theme:
  - **Crisp achromatic studio / precision engineering**: pure white (`#FFFFFF` / `#FAFAFA`), cool architectural slate (`#F2F4F7` / `#E9EDF2`), or deep optical obsidian (`#090B0E`), letting photography or one sharp signal color lead.
  - **Stark monochrome / Swiss high-contrast**: pure black ink on bright paper white (or inverted darkroom) with color strictly reserved for real photography or active data states.
  - **Atmospheric / domain-grounded bands**: full-bleed dark optical chamber, cold glacial slate, or hard-edge dark-on-light / light-on-dark section alternation without muddy gradients.
- **Anchor contrast on light canvases (never bleach)**: when working on `#FFFFFF` or `#F8FAFC` light canvases, anchor visual weight and chromatic richness with at least one decisive dark/brand structural band (such as a solid brand header or focal stage) plus crisp filled primary/accent controls rather than leaving the header, cards, and buttons all pale white/grey outlines.
- Define explicit semantic roles: `bg`, `surface`, `ink`, `ink-muted`, `accent`, and status states (`danger`/`warning`/`success` never relying on color alone and never styled as one-hue traffic-light boxes).

### Typography
- Default to **≤ 2 font families** (display + UI/body, or one family separated by weight/scale; add `tabular-nums` monospace **strictly** for aligned numbers, codes, IDs, and live telemetry readouts).
- **Persuasion / editorial**: establish dramatic scale contrast (`3.5×–5×` between display hero and body).
- **CJK + Latin & anti-slop small text**: pair intentional display + reading body voices with explicit CJK fallbacks (`"Songti SC", "STSong", "Noto Serif CJK SC"` for serif editorial registers; `"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC"` for crisp sans) so Chinese glyphs never hit jarring system defaults or squashed tracking. **Never** set Chinese labels, captions, or prose in `monospace` (mixing monospace Latin with fallback CJK glyphs at `10–12px` reads unmistakably as AI template slop), **never** chain metadata with `·` middle dots (`A · B · C · D` — use whitespace gaps, column alignment, or natural punctuation instead), and protect 2-char compound CJK nouns and numbers+units (`white-space: nowrap`, `text-wrap: pretty`) against orphan tails.

### Icons (icons also converge)
Do not force one icon style onto every product. Match icon geometry to the type voice and product tone (or use crisp typographic marks `→ ↗ ×` on editorial layouts — omit `·`):
- **Refined / editorial**: thin/light `1–1.5px` stroke (Phosphor Light, Iconoir, Reicon-style)
- **Industrial / technical / B2B**: crisp square/sharp caps, tight optical grid (Carbon, Material Sharp, Radix 15px, 1.5–2px crisp strokes)
- **Friendly / consumer**: rounded or filled/duotone (Phosphor Fill/Duotone, MingCute)
- **Existing codebase**: strictly keep the repository's existing icon pack, box size, and stroke weight.

---

## 4. Photography & media art direction

When a product relies on photography, hardware visuals, or archival imagery and no assets are supplied:
- **Host image generation & open-archive caching**: never use `picsum.photos`, `placehold.co`, deprecated `source.unsplash.com`, unverified guessed CDN IDs, or flat CSS gradients/cartoon SVGs pretending to be photographs. When bespoke product hardware, craft, or editorial visuals are needed and a host-native image generator (`image-generator`) is available and authorized, generate art-directed local plates copied into project `assets/` — locking one shared industrial-design, surface-material, lighting, and color-temperature descriptor across every angle of the same object so multi-shot assets depict the identical physical artifact. For real-world historical/archival subjects, query an open-license archive API (e.g., Wikimedia Commons `action=query&generator=search&gsrnamespace=6&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1400&format=json` with a descriptive `User-Agent`, filtering `image/jpeg` and excluding maps/logos/diagrams), download into local `assets/`, verify non-empty valid image data, and inspect rendered screenshots.
- **Honor intrinsic portrait vs. landscape geometry**: record each image's real `width × height` (`landscape` vs. `portrait`). Design dedicated layout slots for both horizontal (`16:10`, `3:2`) and vertical (`3:4`, `4:5`) plates — e.g., asymmetric editorial diptychs pairing a tall vertical plate with a wide horizontal plate, or aspect-aware borderless gallery columns (`align-items: start`). Never force vertical photography into wide horizontal crops or lock a mixed collection into one identical aspect box.
- **Seamless integration over boxed inserts**: treat photography as spatial architecture, not a rectangular clip-art box floating inside container padding. For physical objects/hardware on studio grounds, lock the image prompt's studio backdrop to the exact canvas tone and blend seamlessly (via edge feathering or `mix-blend-mode: multiply` on light grounds) with zero border or card box; for landscapes, environments, and exhibitions, let the hero photograph span `100vw` full-bleed as the stage behind safe-zone typography.
- **Gallery-only captions & zero filler footers**: reserve concise `<figcaption>` notes strictly for multi-image archive/detail galleries (never paste `FIG. 01` / `PLATE 01` stickers under a hero banner), never bake UI text into raster images, never leak build notes or raw usernames, and **never** append a linkless `<footer>` repeating product specs, archive ranges, or boilerplate descriptions (if there are no genuine cross-page navigation or legal links, omit `<footer>` altogether).

---

## 5. Multi-direction divergence check

When comparing multiple directions:
- Compare **grayscale wireframes** first — if the block silhouette is identical, re-pick the skeleton instead of recoloring.
- Across **hero skeleton, typography, palette, and visual anchor**, any two directions may share **at most 1 trait**.
- Pass the **blind thumbnail test**: shrink each candidate to 480px width with text masked — each must project a distinct product mood.
