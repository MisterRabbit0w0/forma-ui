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

## 2. Persuasion hero skeletons (decide before writing copy)

Models default to a 50/50 split (text left, box right) because they write headline + paragraph + CTA first. Choose the hero skeleton **before** writing copy, and fit copy to the skeleton:

| Skeleton | Composition |
| --- | --- |
| **Full-bleed visual + safe-zone type** | Hero photograph, hardware, or canvas fills viewport; headline & action sit in a quiet zone |
| **Centered single artifact** | One physical object, live widget, or bold statement centered in generous space |
| **Canvas-as-interface** | The working product or live interactive instrument *is* the hero; controls grow out of it |
| **Typographic poster** | Oversized display typography is the visual anchor, crossing or anchoring the viewport edge |
| **Full-width stacked bands** | Full-bleed headline band spanning the viewport directly above full-width proof/content |
| **Editorial grid / collage** | Asymmetric multi-block composition with strict local alignment axes |
| **Asymmetric split (max 1 per exploration)** | Only when justified by content, and the visual side must carry a real focal protagonist — not a tiny shrunken screenshot or generic card stack |

Rules:
- Above the fold in the primary target viewport (e.g., `1280×720` / `1440×900` desktop, or mobile for mobile-first pages), headline, visual anchor, and primary action must lock together as one frame (no orphan top-left text heap with empty right space).
- **Show, Not Tell (scan in 3 seconds)**: prove capability through a live interactive instrument, real output specimen, or concrete visual before/after — never require visitors to read 3-line prose paragraphs, adjective-heavy feature bullets, or eyebrow pills to understand what the product does.
- Vary section cadence down the page: never repeat the exact same layout rhythm twice in a row.

---

## 3. Product-derived palette, typography & icons

### Palette (derive, don't default)
- First source: existing brand assets, physical materials, or product photography.
- Avoid falling back to a single comfort zone (e.g. always Apple `#fff/#f5f5f7` or always warm beige + terracotta or dark purple neon).
- Options that are all valid when grounded in the product:
  - **Achromatic + sharp single accent** (neutral white/cool-grey/obsidian canvas letting content or one action lead)
  - **Material / atmospheric ground** (deep cast iron, slate paper, forest ink, sunlit plaster) with 1–2 calibrated accents
  - **Hard-edge tonal alternation** (clean dark-on-light and light-on-dark section bands without muddy gradients)
- Define explicit semantic roles: `bg`, `surface`, `ink`, `ink-muted`, `accent`, and status states (`danger`/`warning`/`success` never relying on color alone).

### Typography
- Default to **≤ 2 font families** (display + UI/body, or one family separated by weight/scale; add monospace for code, IDs, and tabular metrics with `font-variant-numeric: tabular-nums`).
- **Persuasion / editorial**: establish dramatic scale contrast (`3.5×–5×` between display hero and body).
- **CJK + Latin**: choose CJK weights intentionally (avoid default unstyled system bold or squashed negative letter-spacing on Chinese); check baseline alignment and semantic line breaks (`text-wrap: balance/pretty` + `nowrap` on numbers+units and short indivisible terms).

### Icons (icons also converge)
Do not force one icon style onto every product. Match icon geometry to the type voice and product tone (or use crisp typographic marks `→ ↗ × ·` on editorial layouts):
- **Refined / editorial**: thin/light `1–1.5px` stroke (Phosphor Light, Iconoir, Reicon-style)
- **Industrial / technical / B2B**: crisp square/sharp caps, tight optical grid (Carbon, Material Sharp, Radix 15px, 1.5–2px crisp strokes)
- **Friendly / consumer**: rounded or filled/duotone (Phosphor Fill/Duotone, MingCute)
- **Existing codebase**: strictly keep the repository's existing icon pack, box size, and stroke weight.

---

## 4. Multi-direction divergence check

When comparing multiple directions:
- Compare **grayscale wireframes** first — if the block silhouette is identical, re-pick the skeleton instead of recoloring.
- Across **hero skeleton, typography, palette, and visual anchor**, any two directions may share **at most 1 trait**.
- Pass the **blind thumbnail test**: shrink each candidate to 480px width with text masked — each must project a distinct product mood.
