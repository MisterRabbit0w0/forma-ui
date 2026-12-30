# Craft and direction

Open this file for persuasion, brand, or editorial pages, for comparing directions, for choosing typography, color, and icons, or when a slot seems to want a small SVG or illustration. Examples use web terms. On other platforms, use the equivalents in SKILL.md §0.

---

## 1. Tone and vague words

Derive tone from the product's audience, material, and context:

| Axis | Spectrum | What to change |
| --- | --- | --- |
| Energy | Quiet ↔ Loud | Saturation, contrast, scale contrast |
| Finish | Raw ↔ Refined | Hairlines, grid tolerance, edge crispness, grain/texture |
| Density | Airy ↔ Dense | Whitespace, rows visible above the fold, control size |
| Weight | Light ↔ Heavy | Font weight, solid tonal blocks, shadow hardness |
| Mood | Playful ↔ Solemn | Corner radii (`0px` to pills), motion overshoot, illustration |

Translate vague adjectives before writing CSS:
- **"Clean / minimal"**: name the density tier, what you removed, and why.
- **"Premium / refined"**: name the alignment tolerance, type contrast ratio, surface count, and hue limit.
- **"Bold / impactful"**: name the display-to-body ratio (`3.5×–5×` on persuasion pages), the focal area, and the tonal contrast.
- **"Smooth"**: name the transition (shared-element, curtain, directional slide) and its duration.

---

## 2. Persuasion and editorial composition

Pick a layout **before** writing copy, and fit the copy to it. Use a text-left / boxed-photo-right hero only when the user asks for it.

| Layout | Composition |
| --- | --- |
| **Full-bleed stage** | Photo, landscape, or canvas spans `100vw` with no frame. Headline and action sit in a calm tonal area |
| **Blended object** | Hardware or hero object blends into the exact canvas hex (matched studio background or feathered edge), with no border or card |
| **Live product as hero** | The working product or an interactive demo sits above the fold, with the headline and primary action attached to it |
| **Typographic masthead** | A `3.5×–6×` display headline spans the full grid above full-bleed or wide visual proof |
| **Asymmetric collage** | Borderless images at several scales, locked to strict alignment axes |

Rules:
- **First screen.** At `1440×900`, `1280×720`, and `390×844`, the headline, main visual, and primary action read as one frame. The fold falls between bands, not through a heading, button, or lead image. On mobile, place a physical product above or beside the copy, not behind a dark scrim.
- **Hero content.** A headline, at most 1 short lead line, and the primary action. Specs go in their own section below. No ALL-CAPS English eyebrows (`FEATURES`, `OVERVIEW`), no `01 / 02 / 03` above section headings, no `FIG. 01` / `PLATE 01` labels under hero visuals.
- **Show, don't tell.** Prove capability with a live demo, real output, or a before/after that reads in 3 seconds.
- **Proof sections and closing band.** After the hero, run 3–5 proof sections. Each has one claim, one visual demonstration (to-scale comparison, usage scenario, before/after, live demo, spec table), and one short line of copy. End with a band in the brand color that repeats price, date, or offer next to the form, validates inline, and confirms with a concrete outcome ("已预约，12 月 20 日开售当天短信通知 138****5678").
- **Cadence.** Never repeat the same section layout twice in a row.
- **Mixed-aspect grids.** Put portrait and landscape images in a CSS Grid (`align-items: start`, or `grid-column: span 2` cells) as borderless figures with captions. Do not use `column-count` masonry for entries with a numbered reading order.

### Magazines, lookbooks, exhibitions, and collections
- **Lead story.** Give the lead dominant scale and framing so readers spot it in under 2 seconds.
- **Reading rhythm.** Alternate a wide full-bleed lead, asymmetric portrait and landscape pairs, and compact index rows. Number only items whose data already has catalog or archive IDs.
- **Title length.** Write titles of 2–6 and 16–28 characters in the same set. Align rows by top media edge, `subgrid`, or baseline so both fit without jagged cards or ellipsis on primary titles.

---

## 3. Palette, typography, and icons

### Style gate: inherit or set
Decide which case applies before touching color or type, and say which in the plan.
- **New page in an existing product: inherit.** Find the style source in this order: `DESIGN.md` or brand guide, design tokens (CSS custom properties, Tailwind or theme config, asset catalogs), the component library in use, the nearest sibling screen. Reuse its type, palette, radii, spacing, elevation, icons, and motion, and name the source in lines 4–5. Express any departure (line 3) with the existing tokens. If the existing style is an untouched framework default, treat the work as a new project and propose a style first.
- **New project: set.** Fill lines 4–5 from the product's material and audience: at most 2 families plus mono, a palette with one main brand color, radii, density tier, and icon set. Record them as tokens (CSS variables or a theme file) before the first page. Derive later colors and tints from those tokens.
- **Not a style, unless the user asks for it.** An untouched framework or UI-kit theme (stock Tailwind, shadcn/ui, Bootstrap, Material, Ant), browser defaults (Times, blue links, unstyled form controls), or system font with grey and one stock blue, indigo, or violet accent.
- **Name the source at delivery.** For example "inherited from the `--brand-*` variables and the settings screen" or "set in lines 4–5, recorded in `theme.ts`".
- **Opt-in style presets (`assets/styles/`).** [assets/styles/](../assets/styles/) holds standalone CSS token presets (`paper.css`, `prussian.css` with its full design guide [prussian.md](../assets/styles/prussian.md), `brick.css`, `night.css`, `cobalt.css`) isolated from all layout, motion, and material code. Use one only as an explicit starting reference when a new project matches that direction or the user asks for it. Never load a preset by default, and never overwrite an existing product's tokens.

### Palette
- **Source.** Start from brand assets, physical materials, or product photography and **sample the hue from the goods**. Coffee gives roasted-bean browns and crema, bakery gives crust and flour, woodwork gives the species, resin printing gives the resin and the machine, clinics give clean whites with one calm signal.
- **Stock AI palettes.** Do not use stone-beige or oatmeal (`#F4F1EA` / `#ECECE8`) with terracotta or rust (`#C45A28` / `#9E2A22`), or muddy charcoal-beige, unless brand tokens or warm paper and craft materials call for it. Do not use indigo-violet neon gradients.
- **Pick a clear direction** so different products look different:
  - **Achromatic studio, precision engineering.** Pure white (`#FFFFFF` / `#FAFAFA`), cool slate (`#F2F4F7` / `#E9EDF2`), or obsidian (`#090B0E`), with photography or one signal color leading.
  - **Monochrome, Swiss high contrast.** Black ink on paper white, or inverted, with color only in photography and active data states.
  - **Dark or alternating bands.** A full-bleed dark chamber, cold slate, or hard-edged dark and light sections without muddy gradients.
- **One color fills a large area.** Use the brand color on a hero, header band, or closing band, not only on buttons and badges.
- **Contrast on light canvases.** On `#FFFFFF` or `#F8FAFC`, use at least one solid dark or brand band and filled primary controls.
- **Roles.** Define `bg`, `surface`, `ink`, `ink-muted`, `accent`, and `danger`/`warning`/`success`. Status never relies on color alone or on tinted boxes.

### Typography
- Use **at most 2 font families** (display plus UI/body, or one family separated by weight and scale). Add `tabular-nums` mono for numbers, codes, IDs, and telemetry. An all-mono design fits terminals, dev tools, brutalist pages, and archives.
- On persuasion and editorial pages, the display hero is `3.5×–5×` body size.
- **Hierarchy starts with spacing.** Keep a heading clearly closer to its own text than to the block above (e.g. `22px` above, `6px` below), and a label closer to its value than to the next row (e.g. `4px` inside, `24px` between). If the level is still unclear, change one more property (weight, color, or size), not all of them.
- **Set size, line height, and tracking together.** Record all three in each type token. Larger type takes a tighter line height, and a wider column takes a looser one. Large Latin display type also takes slightly negative tracking (about `-0.02em` to `-0.03em`), and short all-caps Latin labels take positive tracking. Leave CJK text at `0` unless the rendered result shows a reason to change it.
- **Match apparent size, not `font-size`.** Faces with different x-heights look different at the same size. Compare paired faces side by side at real size, then adjust the smaller-looking or heavier-looking one in size or weight. This applies to Latin beside CJK and to mono inside body text.
- **CJK fallbacks.** Name them: `"Songti SC", "STSong", "Noto Serif CJK SC"` for serif, `"PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC"` for sans.
- **CJK in mono.** Never leave Chinese text to bare `monospace`. CJK glyphs are already full-width, so it only swaps in an uncontrolled system font. Name a CJK partner (`"SF Mono", Menlo, "PingFang SC", "Noto Sans SC", monospace`) or use a mono whose Hanzi are exactly 2× the Latin advance (e.g. Sarasa Mono SC).
- **`·`.** Use it in proper names and for one run of 2–3 secondary facts of the same kind. No chains of 4+ items, mixed types (`React · 已上线 · ¥299 · 热门`), or slogans. Per-row chains of 3+ fields become aligned columns.
- **Wrapping.** Keep 2-character CJK words and number and unit pairs together (`white-space: nowrap`, `text-wrap: pretty`).

### Icons
**Never** draw multi-curve `<svg><path>` icons or mascots from memory. Match icon geometry to the type and tone, or use typographic marks (`→ ↗ ×`) on editorial layouts:
- **Refined / editorial**: thin `1–1.5px` stroke (`ph` Phosphor Light, `iconoir`)
- **Industrial / technical / B2B**: square caps, tight grid (`carbon`, `material-symbols` Sharp, `radix-icons` 15px)
- **Friendly / consumer**: rounded, filled, or duotone (`ph` Fill/Duotone, `mingcute`, `ri` Remix Icon)
- **Existing codebase**: keep the repo's icon pack, box size, and stroke weight.

Sources:
1. **Framework and npm repos.** Import from the installed icon library, or install one that matches the tone.
2. **Zero-build HTML and prototypes.** Fetch SVGs from Iconify:
   ```bash
   node <skill>/scripts/fetch_assets.mjs icons --search "sliders" --prefix ph,carbon,radix-icons
   node <skill>/scripts/fetch_assets.mjs icons ph:aperture-light ph:sliders-horizontal --mode sprite --out assets/icons
   # Single-file online HTML (checked HTTPS URL + currentColor CSS mask):
   node <skill>/scripts/fetch_assets.mjs icons ph:aperture-light --mode remote
   ```

### Small graphics and spot illustrations
Models draw circles, arcs, straight lines, grids, and measured lengths well. They draw hands, faces, animals, foliage, mascots, and blobs badly. Decide each slot by its job:

| Slot job | Source, in order | Never |
| --- | --- | --- |
| Filler (feature row, stat tile, section head, card corner) | Delete it | Pastel icon tiles, one decorative glyph per bullet |
| UI glyph ≤ 32px (action, object, state) | Repo icon pack, `fetch_assets.mjs icons`, typographic mark | Hand-written `<path>` icons |
| Information (status, quantity, progress, trend, comparison, swatch, plan, route) | Drawn in code from real values: bars, rings, dots, ticks, swatches, plan lines | Charts with invented numbers |
| Brand or partner mark | The real asset, or the name set in type | A lookalike logo |
| Concept spot ≥ ~96px (empty state, onboarding, 404, error, editorial card, docs section) | Repo or brand illustrations, host image generation with one fixed style description, code drawing under the rules below | Freehand scenes, stock metaphors |

**Rules for code-drawn spots**:
1. **One verb, one object.** Reduce the message to one verb (filter, connect, wait, protect, find) and pick one everyday object that performs it. Remove secondary objects until it reads in a second at real size. Avoid lightbulbs, rockets, targets, handshakes, puzzle pieces, gears, and shields with checks.
2. **Three layers.** The container's CSS background, one flat silhouette, one ink. Use page tokens (`currentColor`, `var(--…)`). At most 3 tones. No gradients, shadows, glow, or 3D.
3. **Simple geometry.** Circles, arcs, straight segments, rounded rects, and at most a couple of quadratic curves. At most ~7 elements in the focal cluster, coordinates on a coarse grid (e.g. 8 units in a `0 0 160 160` viewBox), 10–15% clear margin.
4. **One stroke for the set**, matched to the icon pack or type stem at rendered size (`vector-effect: non-scaling-stroke`). Caps and joins match the icons.
5. **No organic anatomy.** If the idea needs a hand, face, body, animal, or plant, choose another idea or source an asset. Displacement filters (`feTurbulence` + `feDisplacementMap`) do not produce a hand-drawn look.
6. **One system per set.** Same grid, stroke, tones, and silhouette logic. Static by default, with at most one slow loop that stops under reduced motion.
7. **Minimum size ~96px.** Below that, use an icon. Render at real size and 2× in Chrome before shipping.

**House-style illustration skills** (such as `anthropic-art`, which reproduces Anthropic's editorial look): use one only for that company's own content or when the user asks for that look by name, at ≥ ~160px, never as icons.

---

## 4. Photography, textures, and delivery

Do not guess image URLs, use `picsum.photos`, `placehold.co`, or `source.unsplash.com`, or pass off CSS gradients as photographs.

**Sources**:
1. **Repo or user assets.** Open the existing `assets/` or `public/` images first and build around their real dimensions and tones.
2. **Host image generation.** When authorized, generate product, craft, or studio images into `assets/`. Use one shared description of design, material, lighting, and color temperature for every angle of the same object.
3. **Open archives and CC0 textures.** Search `commons`, `aic`, `cleveland`, `met`, `nasa`, and `polyhaven`, and **look at the contact sheet before choosing**:
   ```bash
   node <skill>/scripts/fetch_assets.mjs media "celadon porcelain" --source all --limit 8 --sheet .forma-ui/candidates/sheet.png
   ```
4. **Drawings in code (SVG / CSS / Canvas).** When no photo can be verified, draw the product itself: its silhouette in real proportions with one telling detail (e.g. the vat and lit build plate of a resin printer), a cross-section that proves a spec, coffee beans tinted by roast level, or fabric swatches by weave. Use a consistent stroke and 2–4 palette tones. Size it to its slot (hero at least ~40% of the first screen, catalog cards about ½ of the card).
   - Follow the **domain's drawing convention**. Architecture and interiors use hairline elevations, sections, or axonometrics, with a dashed or tinted line between the kept structure and the new insertion. Hardware uses shaded volumes. Food and drink use material color fields and packaging. Maps and infrastructure use plan diagrams.
   - Draw every item in a set from its own attributes (roof profile, openings, scale, material). Recoloring one drawing for every item is not enough.
   - Code also draws graphics that follow live parameters (optical simulators, waveforms, fleet bar charts).

**Delivery**:
- **Local (`--mode local`, default for offline and production builds).** Downloads into `assets/`, resizes large originals, and appends license attribution to `SOURCES.md`:
  ```bash
  node <skill>/scripts/fetch_assets.mjs get M1 M3 --mode local --out assets/media --max-width 1600
  ```
- **Remote (`--mode remote`, for online pages and single-file HTML).** Tests HTTP 200, image magic bytes, pixel dimensions, and cross-origin `Referer` hotlinking before you embed the URL. The same rule applies to online web fonts and Iconify SVG URLs. Then confirm `brokenImages: 0` with `check_visual.mjs`:
  ```bash
  node <skill>/scripts/fetch_assets.mjs get M1 M3 --mode remote
  ```

**Layout**:
- **Aspect ratio.** Record each image's real `width × height` and give landscape (`16:10`, `3:2`) and portrait (`3:4`, `4:5`) images their own slots. Do not crop portrait photos into wide slots or force a mixed set into one aspect box.
- **Integration.** For objects on studio grounds, match the image background to the exact canvas tone and blend it with edge feathering or `mix-blend-mode: multiply`, with no border or card. For landscapes, environments, and exhibitions, run the hero photo at `100vw` behind the type.
- **Captions and text.** Use `<figcaption>` only in multi-image archive and detail galleries. Do not bake UI text into images or show build notes and raw usernames. Omit `<footer>` unless the page has real cross-page navigation or legal links.

---

## 5. Comparing directions

- Compare **grayscale wireframes** first. If two silhouettes match, pick another layout.
- Any two directions share **at most 1 trait** across hero layout, typography, palette, and main visual.
- Shrink each candidate to 480px wide with text masked. Each must show a distinct product mood.
