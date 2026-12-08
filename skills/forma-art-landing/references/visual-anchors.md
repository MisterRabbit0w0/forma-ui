# Visual Anchors — 12 Tactile Material & Optical Systems

Each visual anchor defines a complete physical, optical, and typographic premise for art-directed landing pages. Commit to **one** anchor per page — or pair **three** anchors sharing at most **1 axis** (Material/Surface, Optical Anchor, Typographic Register, Spatial Stage) when running a 3-direction art comparison.

For Dual-Plane Product-in-Material staging (photographic backplate + live clickable HTML/CSS/JS UI + real feathered-alpha foreground occlusion keyed via [../scripts/prep_occlusion.mjs](../scripts/prep_occlusion.mjs)), jump to [Dual-Plane `image-generator` Prompt Engineering Recipes](#dual-plane-image-generator-prompt-engineering-recipes).

---

## Quick Selection Matrix

| Product / Brand Category | Primary Anchor | High-Contrast 3-Direction Triad |
| --- | --- | --- |
| Architectural Acoustics / Optics / Spatial Tech | `fluted-glass` | `fluted-glass` · `cotton-letterpress` · `lacquer-atelier` |
| Camera / Film / Medical / Scientific Imaging | `darkroom-plate` | `darkroom-plate` · `anodized-instrument` · `optical-ice` |
| Botanical Fragrance / Hospitality / Ceramic Home | `conservatory-linen` | `conservatory-linen` · `terracotta-monolith` · `indigo-washi` |
| Publishing / Literary AI / Architecture Studio | `cotton-letterpress` | `cotton-letterpress` · `cast-concrete` · `riso-duotone` |
| Skincare / Architecture / Desert Retreat / Furniture | `terracotta-monolith` | `terracotta-monolith` · `conservatory-linen` · `cast-concrete` |
| Quantum / Cryogenics / Climate / Alpine Gear | `optical-ice` | `optical-ice` · `anodized-instrument` · `darkroom-plate` |
| Ecology / Biotech / Field Research / Satellite | `infrared-botanical` | `infrared-botanical` · `cast-concrete` · `optical-ice` |
| Tea / Craft Textiles / East Asian Cultural Atelier | `indigo-washi` | `indigo-washi` · `cotton-letterpress` · `lacquer-atelier` |
| Audio Synth / Industrial Hardware / Dev Tools | `anodized-instrument` | `anodized-instrument` · `cast-concrete` · `darkroom-plate` |
| Horology / Bespoke Flagship / Collectible Hardware | `lacquer-atelier` | `lacquer-atelier` · `fluted-glass` · `cotton-letterpress` |
| Mobility / Urban Infrastructure / Brutalist Studio | `cast-concrete` | `cast-concrete` · `anodized-instrument` · `riso-duotone` |
| Indie Festival / Cultural Zine / Creative Collective | `riso-duotone` | `riso-duotone` · `cotton-letterpress` · `infrared-botanical` |

---

## 01. `fluted-glass` — Fluted Architectural Glass

- **Concept & Best-Fit Categories:** Light passing through vertically reeded architectural glass panes, turning backdrop photography or geometric fields into rhythmic horizontal refraction bands locked inside a disciplined drafting grid. Ideal for architectural acoustics, spatial computing, lighting design, eyewear, and contemporary design studios.
- **Exact Palette Tokens:**
  - `--bg-ground: #F2F4F3` (frosted mineral glass white)
  - `--bg-surface: #FFFFFF` (specular pane plane)
  - `--bg-elevated: #E6ECEA` (recessed mullion channel)
  - `--ink-primary: #141A19` (deep architectural iron; contrast 16.4:1 on ground)
  - `--ink-muted: #4C5B58` (etched glass slate; contrast 6.5:1 on ground)
  - `--accent: #1B5E5A` (thick-edge soda-lime glass green)
  - `--hairline: rgba(20, 26, 25, 0.14)`
- **Typography Register (Latin + CJK):**
  - Display & UI: `"Helvetica Neue", "SF Pro Display", -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif` (weights 400 / 500; Latin display tracking `-0.03em`; CJK display `+0.02em`).
  - Technical Captions: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, uppercase, `0.08em` tracking, tabular numerals).
- **Material / Optical Technique:**
  - Apply an SVG `<filter>` with a repeating vertical cosine/sine gradient `<feImage>` feeding `<feDisplacementMap scale="14" xChannelSelector="R" yChannelSelector="G">` over hero backdrop bands (see `M01` in [../templates/material-shaders.html](../templates/material-shaders.html)).
  - Pair with crisp repeating 1px vertical specular highlights (`repeating-linear-gradient(90deg, rgba(255,255,255,0.42) 0 1px, rgba(20,26,25,0.05) 1px 16px, transparent 16px 18px)`).
  - Never blur the foreground text itself — refraction happens *behind* crisp optical typography or inside bounded specimen windows.
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Full-height architectural 12-column grid with visible 1px vertical structural mullions; asymmetric 7/5 split staging a tall fluted-glass aperture beside oversized Swiss headline and bottom-anchored tabular spec line.
  - *390px:* Preserve 2 vertical structural hairline margins (`16px` gutter), stack headline cleanly above a `16:11` fluted glass viewport band, and widen reed pitch slightly (`14px -> 18px`) so micro-bands never moiré on small mobile DPI screens.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Slapping generic heavy frosted `backdrop-filter: blur(24px)` cards with neon purple blobs underneath turns architectural glass into generic 2021 glassmorphism slop. Keep refraction directional (strictly vertical flutes), edge hairlines crisp (`0–4px` radius max), and chromatic hues mineral/restrained.

---

## 02. `darkroom-plate` — Darkroom Silver Gelatin / X-Ray Plate

- **Concept & Best-Fit Categories:** Monochrome silver-gelatin contact prints and diagnostic radiography inspected on a calibrated lightbox, accented sparingly by deep tungsten safelight amber or crimson. Ideal for optical hardware, cinema/camera tools, scientific instruments, audio mastering, and security/diagnostics brands.
- **Exact Palette Tokens:**
  - `--bg-ground: #0B0C0D` (darkroom matte black)
  - `--bg-surface: #131517` (emulsion tray charcoal)
  - `--bg-elevated: #1C1F22` (film carrier rail)
  - `--ink-primary: #ECEAE4` (silver halide ivory; contrast 16.3:1 on ground)
  - `--ink-muted: #93989E` (contact-sheet edge stamp gray; contrast 6.6:1 on ground)
  - `--accent: #D95426` (tungsten safelight amber-vermilion)
  - `--hairline: rgba(236, 234, 228, 0.14)`
- **Typography Register (Latin + CJK):**
  - Display: `"SF Pro Display", "Helvetica Neue", -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif` (light/regular large numerals and crisp uppercase plate headings).
  - Metadata & Exposure Strip: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, tabular numerals for `ISO 400 · 1/125s · F/2.8` style telemetry).
- **Material / Optical Technique:**
  - Render imagery with subtle high-contrast silver tonal curve (`contrast(1.12) grayscale(1)`) or inverted radiograph luminance, layered with a delicate static or low-opacity SVG `feTurbulence` monochrome silver grain (`opacity: 0.055`, `mix-blend-mode: screen`; see `M02`).
  - Frame feature plates with clean contact-sheet registration crosshairs (`+`) and frame numbers (`35A`, `36A`) at 12px mono — never fake torn-film borders.
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Full-bleed darkroom canvas with a luminous centered or offset specimen plate, top edge exposure strip, and vertical contact-sheet index rail along the right edge (`64px`).
  - *390px:* Convert the right vertical index rail into a compact 1-line horizontal exposure header (`FRAME 01 / 06`), maintain generous black breathing space around the luminous plate, and never crush monochrome contrast below `4.5:1`.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Glowing neon scanlines, cyan hacker grids, green terminal text, or heavy CRT curvature immediately downgrade darkroom craft into cliché sci-fi templates. Keep light subtle, neutral silver-gray, and reserve safelight accent for at most one active cue per viewport.

---

## 03. `conservatory-linen` — Sunlit Botanical Conservatory

- **Concept & Best-Fit Categories:** Late-morning sunlight filtering through greenhouse glass across raw woven Belgian linen and travertine tables, casting soft shifting leaf shadows. Ideal for botanical skincare, fragrance houses, architectural hospitality, specialty food/tea, and calm consumer objects.
- **Exact Palette Tokens:**
  - `--bg-ground: #F5F1E8` (unbleached sunlit linen)
  - `--bg-surface: #FCFBF7` (lime-washed plaster panel)
  - `--bg-elevated: #EAE3D4` (warm travertine ledge)
  - `--ink-primary: #1F261D` (deep botanical ink-olive; contrast 14.3:1 on ground)
  - `--ink-muted: #565F51` (dried sage stem; contrast 5.9:1 on ground)
  - `--accent: #4B633E` (chlorophyll conservatory moss)
  - `--hairline: rgba(31, 38, 29, 0.14)`
- **Typography Register (Latin + CJK):**
  - Display: `"Iowan Old Style", "Palatino Linotype", Georgia, "Songti SC", "Noto Serif CJK SC", serif` (regular weight, generous leading `1.08–1.15`, calm editorial authority).
  - Body: `-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif` (`16px / 1.65` relaxed literary measure `56–64ch`).
- **Material / Optical Technique:**
  - Overlay a soft-blurred oblique botanical leaf shadow (`filter: blur(8px)`, `opacity: 0.14`, `mix-blend-mode: multiply`, `pointer-events: none`) gently swaying on a 14-second slow CSS transform cycle (`prefers-reduced-motion: reduce` freezes at resting golden-hour angle; see `M05`).
  - Pair with ultra-subtle warm linen weave texture (`opacity: 0.035`).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Spacious editorial margins (`80px–120px`), asymmetric botanical plate aligned flush to right edge while serif headline and calm prose anchor the sunlit left column.
  - *390px:* Lead with clean serif display headline framed by dappled light in the upper third, followed immediately by an unboxed full-bleed `4:5` specimen plate and clean hairline notes; avoid cramming floating badges over photography.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Stock watercolor leaf clipart, cursive script fonts, or pastel sage rounded pills instantly turn editorial calm into generic wedding/template stationery. Shadows must behave like real directional sunlight, not flat green vector stickers.

---

## 04. `cotton-letterpress` — Cotton Letterpress Monograph

- **Concept & Best-Fit Categories:** Heavy 600gsm deckle-warm cotton rag stock printed on a Heidelberg press with crisp typographic impression, hairline rules, and deep vermilion or forest ink accents. Ideal for publishing platforms, architecture practices, literary/research AI labs, bespoke stationery, and museum catalogs.
- **Exact Palette Tokens:**
  - `--bg-ground: #F6F2EA` (600gsm warm cotton rag)
  - `--bg-surface: #FBF9F4` (tipped-in archival plate sheet)
  - `--bg-elevated: #ECE6DA` (recessed colophon folio)
  - `--ink-primary: #181615` (lampblack letterpress ink; contrast 16.5:1 on ground)
  - `--ink-muted: #5C564E` (warm graphite lead; contrast 6.4:1 on ground)
  - `--accent: #A93221` (cinnabar / vermilion press stamp)
  - `--hairline: rgba(24, 22, 21, 0.16)`
- **Typography Register (Latin + CJK):**
  - Display & Section Folios: `"Iowan Old Style", "Book Antiqua", Georgia, "Songti SC", "Noto Serif CJK SC", serif` (old-style editorial authority; Roman numerals & folio index markers).
  - Body & Captions: `"Iowan Old Style", Georgia, serif` for long-form prose or neutral grotesque sans (`"Helvetica Neue", "PingFang SC", sans-serif`) for compact UI chrome + monospace colophon codes.
- **Material / Optical Technique:**
  - Combine a subtle SVG cotton paper grain overlay (`feTurbulence` fine tooth at `opacity: 0.045`, `mix-blend-mode: multiply`; see `M02`) with crisp debossed hairline rules (`border-top: 1px solid rgba(24,22,21,0.16); box-shadow: 0 1px 0 rgba(255,255,255,0.65);`) that catch grazing top light like real blind-debossed type.
  - Zero heavy drop shadows (`box-shadow: none` on flat sheets); elevation comes strictly from tonal step (`#F6F2EA` -> `#FBF9F4`) and hairline border precision.
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Classic Swiss/editorial monograph grid: narrow left marginalia column (`220px`) holding folio indexes and footnotes alongside a wide primary text/plate column (`1fr`) separated by full-height 1px hairline rules.
  - *390px:* Collapse marginalia into clean inline hairline callouts directly above their referenced section (`NO. 02 — SPECIMEN`), keeping margins generous (`20px`) and serif leading airy (`1.55`).
- **What Breaks It (Anti-Cliché Guardrail):**
  - Yellowed "old parchment" grunge textures, drop-shadowed fake curled pages, or using serif italic on every single adjective ("Crafted with *timeless* *effortless* *precision*") reads immediately as artificial vintage slop. Keep paper crisp, bright, and museum-grade.

---

## 05. `terracotta-monolith` — Terracotta & Raw Limestone Dunes

- **Concept & Best-Fit Categories:** Sun-baked mineral earth, sculpted adobe shadow planes, and monolithic travertine forms cut by strong noon or late-afternoon architectural light. Ideal for furniture studios, architectural real estate, ceramics, acoustic speakers, and tactile consumer electronics.
- **Exact Palette Tokens:**
  - `--bg-ground: #EFE7DC` (honed raw limestone)
  - `--bg-surface: #F7F2EA` (sunlit chalk stone)
  - `--bg-elevated: #E3D6C6` (recessed sandstone niche)
  - `--ink-primary: #261B16` (burnt umber basalt; contrast 13.7:1 on ground)
  - `--ink-muted: #675449` (weathered clay; contrast 5.7:1 on ground)
  - `--accent: #B34D2B` (kiln-fired terracotta)
  - `--hairline: rgba(38, 27, 22, 0.15)`
- **Typography Register (Latin + CJK):**
  - Display: Clean geometric/humanist sans (`"Avenir Next", "Helvetica Neue", -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif`, medium weight, architectural poise, minimal ornament).
  - Spec Strip: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, tracked `0.06em`).
- **Material / Optical Technique:**
  - Build depth through bold diagonal or architectural planar shadow splits (hard-edged architectural light wedges rendered via CSS `clip-path` or clean SVG light planes) combined with fine mineral plaster noise (`opacity: 0.04`).
  - Use large, sculptural zero-radius or generous single-arch (`border-radius: 160px 160px 0 0` sparingly on ONE focal architectural opening only, never repeated across 12 cards).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Monumental 3-layer foreground-occlusion hero or wide horizontal horizon split — heavy terracotta monolith plane anchoring the lower right, crisp geometric display typography carved cleanly across the sunlit limestone upper band.
  - *390px:* Maintain the stark mineral horizon split (`55svh` sculptural hero plate + `45svh` calm typographic introduction), keeping touch controls anchored cleanly to bottom hairline strips.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Stacking 6 pastel boho rainbow arches, low-contrast cream text on tan backgrounds (failing WCAG contrast!), or decorative blob vectors destroys sculptural restraint. Keep umber ink razor-dark (`#261B16`) and geometry architectural.

---

## 06. `optical-ice` — Optical Polar Ice & Caustics

- **Concept & Best-Fit Categories:** Refracted arctic daylight penetrating clear glacial ice blocks, combining razor-sharp crystalline clarity with subtle shifting optical caustics and glacial hairlines. Ideal for clean energy, cooling/thermal engineering, alpine equipment, precision optics, and high-throughput compute infrastructure.
- **Exact Palette Tokens:**
  - `--bg-ground: #EEF3F6` (polar glacier air)
  - `--bg-surface: #F8FBFD` (clear ice face)
  - `--bg-elevated: #E0EBF0` (refracted melt channel)
  - `--ink-primary: #0F1D26` (abyssal polar navy; contrast 15.6:1 on ground)
  - `--ink-muted: #435A68` (glacial slate; contrast 6.2:1 on ground)
  - `--accent: #0B6E8F` (deep refracted cerulean)
  - `--hairline: rgba(15, 29, 38, 0.13)`
- **Typography Register (Latin + CJK):**
  - Display: `"SF Pro Display", "Helvetica Neue", -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif` (crisp regular/medium weights, tight Latin tracking `-0.035em`).
  - Telemetry & Coordinates: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, tabular numerals).
- **Material / Optical Technique:**
  - Render subtle real-time optical caustics inside a bounded hero plate or atmospheric band via a lightweight WebGL2 fragment shader with automatic Canvas 2D/CSS fallback (see `M04` in [../templates/material-shaders.html](../templates/material-shaders.html)).
  - Cap caustic canvas at `dpr <= 2`, pause automatically via `IntersectionObserver` when scrolled offscreen, and freeze to a crisp static crystalline light frame under `prefers-reduced-motion: reduce`.
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Edge-to-edge glacial luminance field with a crisp translucent optical prism window framing the hero subject and ultra-clean hairline specification ledgers below.
  - *390px:* Reduce shader viewport height to `46svh` (preserving mobile GPU battery), keep high-contrast polar navy typography strictly over clean ice surfaces (`#EEF3F6` / `#F8FBFD`), never floating thin white text over bright caustics.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Cyan neon sci-fi glows, indigo-blue SaaS gradients, or heavy snowflakes turn optical physics into cheesy theme-park graphics. Caustics must remain bright, subtle, physical light interference — never loud glowing lasers.

---

## 07. `infrared-botanical` — Infrared Aerochrome Field Study

- **Concept & Best-Fit Categories:** Inspired by Kodak Aerochrome false-color infrared scientific photography, pairing clinical botanical field-ledger typography with stark slate neutrals and disciplined false-color crimson-magenta vegetation plates. Ideal for climate/satellite monitoring, biotech, agritech, independent music labels, and research publications.
- **Exact Palette Tokens:**
  - `--bg-ground: #F1F2F0` (archival herbarium specimen board)
  - `--bg-surface: #FAFAF9` (field index card white)
  - `--bg-elevated: #E3E5E2` (catalog tray gray)
  - `--ink-primary: #161A1D` (carbon archival ink; contrast 16.0:1 on ground)
  - `--ink-muted: #50585E` (slate coordinate ink; contrast 6.4:1 on ground)
  - `--accent: #B81D46` (Aerochrome infrared crimson)
  - `--hairline: rgba(22, 26, 29, 0.16)`
- **Typography Register (Latin + CJK):**
  - Display: High-precision Neo-Grotesque (`"Helvetica Neue", -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif`) paired with italicized Latin binomial species/index notes in Serif (`Georgia, "Songti SC", serif`).
  - Field Data: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, exact GPS coordinates, wavelengths `700–900nm`, elevation, specimen dates).
- **Material / Optical Technique:**
  - Treat photographic or procedural botanical plates using an SVG `<feColorMatrix>` infrared channel-swap filter shifting greens toward stark Aerochrome crimson while pulling skies/shadows to cool dark slate.
  - Anchor plates with crisp specimen ruler ticks (`mm` scale) and taxonomy headers (`SPECIMEN 04 · 720nm BAND`).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Scientific dual-column plate spread: left column houses structured field notes and tabular sensor parameters; right 60% displays the false-color specimen plate framed by thin coordinate ticks.
  - *390px:* Present the infrared plate at top with a single compact specimen ruler bar (`720nm · 47.37°N`), followed by high-legibility stacked field ledger entries with clean hairline dividers.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Flooding the entire page background in hot pink/magenta or adding psychedelic glitch distortion ruins scientific authority. Keep 85%+ of the canvas crisp archival pale slate (`#F1F2F0`) so the single infrared plate carries total chromatic tension.

---

## 08. `indigo-washi` — Indigo Shibori & Handmade Washi

- **Concept & Best-Fit Categories:** Natural fermented *aizome* indigo dye meeting luminous fibrous handmade *washi* mulberry paper, balancing calm horizontal and optional vertical typographic rhythms for East Asian + Latin bilingual monographs. Ideal for craft studios, ceramics, tea & culinary houses, independent fashion, and cultural exhibitions.
- **Exact Palette Tokens:**
  - `--bg-ground: #F4F0E6` (unbleached kozo washi paper)
  - `--bg-surface: #FAF7F0` (bright shoji panel)
  - `--bg-elevated: #E8E1D3` (layered deckle folio)
  - `--ink-primary: #172338` (deep aizome indigo-black; contrast 14.3:1 on ground)
  - `--ink-muted: #4C5A70` (washed sky indigo; contrast 6.1:1 on ground)
  - `--accent: #224178` (saturated natural indigo vat)
  - `--hairline: rgba(23, 35, 56, 0.15)`
- **Typography Register (Latin + CJK):**
  - CJK Primary Display: `"Songti SC", "STSong", "Noto Serif CJK SC", "Hiragino Mincho ProN", serif` (tracking `+0.06em`; optional vertical accent title `writing-mode: vertical-rl` strictly for short 2–8 character exhibition folios on desktop!).
  - Latin Display & Body: `"Iowan Old Style", Georgia, serif` paired with clean grotesque UI metadata (`-apple-system, "PingFang SC", sans-serif`).
- **Material / Optical Technique:**
  - Composite subtle elongated mulberry paper fiber grain (anisotropic SVG `feTurbulence baseFrequency="0.04 0.35"` at very low opacity `0.04`) with a soft indigo dye-bleed horizon edge rendered via layered radial gradients or SVG turbulence mask.
  - Use crisp vermilion hanko-scale mark (`12px` square or thin rule) only if culturally grounded — never oversized cartoon stamps.
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Balanced editorial spread where a vertical CJK/bilingual exhibition marker anchors the right margin while primary Latin/CJK copy flows cleanly horizontally on the left over generous washi negative space.
  - *390px:* Switch any vertical `writing-mode` marker back to horizontal (`writing-mode: horizontal-tb`) so narrow screens never suffer clipped height or awkward right-edge collisions.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Cliché cherry-blossom clipart, generic brush-stroke "oriental" fonts, or low-contrast pale blue text on beige paper immediately break authenticity. Rely on crisp Songti/Serif structure, deep readable indigo (`#172338`), and calm negative space.

---

## 09. `anodized-instrument` — Brushed Anodized Precision Instrument

- **Concept & Best-Fit Categories:** Machined bead-blasted 6061 aluminum panels, knurled micrometer ticks, and disciplined Braun / Dieter Rams functional restraint — where every switch, hairline scale, and vermilion detent mark serves an explicit job. Ideal for audio synthesizers, hardware modules, camera rigs, developer instruments, and CAD/engineering software.
- **Exact Palette Tokens:**
  - `--bg-ground: #E8E9E6` (bead-blasted silver aluminum)
  - `--bg-surface: #F3F4F2` (machined faceplate bevel)
  - `--bg-elevated: #D8DAD5` (recessed control bay)
  - `--ink-primary: #181A1B` (laser-etched graphite; contrast 14.5:1 on ground)
  - `--ink-muted: #52575A` (engraved secondary scale; contrast 6.0:1 on ground)
  - `--accent: #D6401E` (functional Rams signal orange-red)
  - `--hairline: rgba(24, 26, 27, 0.18)`
- **Typography Register (Latin + CJK):**
  - Display & Panel Labels: `"Helvetica Neue", "SF Pro Display", -apple-system, "PingFang SC", sans-serif` (crisp medium weight, short uppercase hardware engraving for control labels).
  - Readouts & Calipers: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px–14px`, strict `tabular-nums`, zero decimal jitter).
- **Material / Optical Technique:**
  - Subtle directional brushed-aluminum grain (`repeating-linear-gradient(90deg, rgba(255,255,255,0.12) 0 1px, rgba(0,0,0,0.025) 1px 3px)`), recessed 1px top-highlight / bottom-shadow machined seam bevels (`inset 0 1px 0 rgba(255,255,255,0.75)`), and crisp SVG knurled caliper scales (see `C05` and `C08` in [../templates/card-gallery.html](../templates/card-gallery.html)).
  - Interactive toggles and scrubbers provide crisp tactile state detent (`translateY(1px)` active press, `< 140ms` response).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Modular 12-column faceplate grid with exact 1px machined panel seams; hardware hero sits centered or slightly offset inside an uncluttered aluminum bay with live interactive tolerance readout along the bottom edge.
  - *390px:* Preserve crisp modular panel divisions stacked vertically with `44px` minimum touch targets for any live dials/switches; keep engraved calibration ticks clean and unclipped.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Overwrought 2009 skeuomorphic metallic bevel gradients, fake brushed chrome glare streaks, or glowing LED rainbow strips ruin industrial honesty. Keep aluminum flat, matte, bead-blasted, and reserve the signal orange-red accent strictly for primary power/active state.

---

## 10. `lacquer-atelier` — Obsidian Lacquer & Aged Brass Atelier

- **Concept & Best-Fit Categories:** Deep mirror-polished Japanese *urushi* / piano-black obsidian lacquer planes punctuated by razor-thin brushed aged-brass hairlines and tightly focused museum gallery spotlights. Ideal for flagship hardware launches, horology, bespoke acoustics, architectural lighting, and luxury edition objects.
- **Exact Palette Tokens:**
  - `--bg-ground: #0C0C0D` (deep mirror obsidian)
  - `--bg-surface: #141416` (satin lacquer plinth)
  - `--bg-elevated: #1D1D20` (recessed gallery vitrine)
  - `--ink-primary: #F3EFE6` (warm museum ivory; contrast 17.5:1 on ground)
  - `--ink-muted: #9C968B` (brushed pewter taupe; contrast 6.7:1 on ground)
  - `--accent: #C5A265` (aged satin brass hairline)
  - `--hairline: rgba(197, 162, 101, 0.24)`
- **Typography Register (Latin + CJK):**
  - Display: High-contrast editorial serif (`"Iowan Old Style", "Palatino Linotype", Georgia, "Songti SC", "Noto Serif CJK SC", serif`) OR razor-clean thin/regular grotesque (`"SF Pro Display", "Helvetica Neue", sans-serif`) at massive scale (`clamp(3.2rem, 11vw, 10rem)`).
  - Edition Indices: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, tracked `0.12em`).
- **Material / Optical Technique:**
  - Use a single restrained overhead radial gallery cone (`radial-gradient(ellipse 65% 45% at 50% 0%, rgba(243,239,230,0.08), transparent 72%)`) rather than colored ambient glows.
  - Draw structure with razor-thin `1px` aged-brass hairlines (`rgba(197,162,101,0.28)`) and crisp specular top-edge catchlights (`linear-gradient(90deg, transparent, rgba(197,162,101,0.55), transparent)` on a single focal divider).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Classic 3-layer foreground-occlusion gallery stage (see [../templates/occlusion-stage.html](../templates/occlusion-stage.html)): monumental typography centered behind a studio-lit object monolith, stepping cleanly into an uncrowded asymmetrical spec monograph.
  - *390px:* Preserve gallery lighting and foreground occlusion at proportional mobile height (`100svh`), keeping generous obsidian margins (`20px`) and high-contrast ivory copy (`#F3EFE6`).
- **What Breaks It (Anti-Cliché Guardrail):**
  - Shiny gold CSS gradients on headlines, fake glitter sparkles, heavy bevel gold buttons, or cluttered dark-mode glass cards instantly read as tacky casino luxury. Brass is an architectural **1px hairline material**, never a chunky gradient fill.

---

## 11. `cast-concrete` — Cast Architectural Concrete

- **Concept & Best-Fit Categories:** Board-formed Tadao Ando architectural concrete paired with uncompromising International Typographic Style (Swiss grid), exposed crosshair registration marks, and stark structural contrast. Ideal for architecture firms, robotics, industrial mobility, infrastructure platforms, and brutalist exhibition spaces.
- **Exact Palette Tokens:**
  - `--bg-ground: #E2E1DC` (cured architectural concrete)
  - `--bg-surface: #ECEBE7` (smooth troweled slab)
  - `--bg-elevated: #D4D3CD` (recessed formwork tie-hole bay)
  - `--ink-primary: #121212` (structural carbon black; contrast 14.3:1 on ground)
  - `--ink-muted: #4D4D4A` (aggregate slate; contrast 6.5:1 on ground)
  - `--accent: #C83E1B` (structural safety rust-red)
  - `--hairline: rgba(18, 18, 18, 0.22)`
- **Typography Register (Latin + CJK):**
  - Display & Body: Strict Neo-Grotesque (`"Helvetica Neue", Arial, -apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif`; bold structural headlines with razor-tight `0.94` leading on Latin display, `1.15` on CJK).
  - Structural Coordinates: `"SFMono-Regular", Menlo, ui-monospace, monospace` (`12px`, `GRID A1–D4`, section indices).
- **Material / Optical Technique:**
  - Exposed 1px full-bleed grid lines spanning edge-to-edge across sections, accented at grid intersections with clean `7px` `+` drafting registration marks (`0px` border-radius throughout the entire system!).
  - Subtle matte mineral aggregate grain (`feTurbulence` at `opacity: 0.045`, `mix-blend-mode: multiply`).
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* Hard 4-column structural grid visible through 1px vertical rules; massive asymmetric headline spanning 3 columns while column 4 holds structural specification coordinates and index numbers.
  - *390px:* Clean 1-column formwork framing with visible outer left/right structural hairlines (`12px` inset), bold crisp headline hierarchy, and zero awkward floating corner stamps colliding with content.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Fake "neo-brutalist" thick `4px` black drop-shadow boxes in neon yellow and hot pink are meme templates, not cast architectural concrete. True architectural brutalism is austere, proportional, monochrome mineral concrete with 1px structural precision.

---

## 12. `riso-duotone` — Risograph Duotone Print

- **Concept & Best-Fit Categories:** Soy-ink Risograph stencil printing using exactly two spot inks overprinting on warm uncoated newsprint — creating a rich third dark multiply tone where layers overlap, complete with subtle mechanical registration offset and halftone dot texture. Ideal for design festivals, indie music/culture events, creative tools, editorial zines, and playful studio campaigns.
- **Exact Palette Tokens:**
  - `--bg-ground: #F4EFE4` (uncoated natural newsprint)
  - `--bg-surface: #FAF7F0` (clean sheet stock)
  - `--bg-elevated: #EAE2D2` (tinted fold stock)
  - `--ink-primary: #172E59` (Risograph Federal Blue / Deep Indigo; contrast 11.7:1 on ground)
  - `--ink-muted: #465B80` (screened 65% blue halftone; contrast 5.8:1 on ground)
  - `--accent: #D63B24` (Risograph Bright Red / Fluorescent Vermilion)
  - `--hairline: rgba(23, 46, 89, 0.20)`
- **Typography Register (Latin + CJK):**
  - Display: Bold Grotesque or High-Impact Editorial Serif (`"Helvetica Neue", "Arial Black", "PingFang SC", "Noto Sans CJK SC", sans-serif` — strong ink coverage that highlights duotone overprint cleanly).
  - Body & Zine Stamps: `"SFMono-Regular", Menlo, ui-monospace, monospace` + crisp grotesque body copy (`15–16px`, strictly solid dark Federal Blue ink for effortless readability).
- **Material / Optical Technique:**
  - Layer two distinct SVG/HTML color plates (Spot Ink 1: `#172E59`, Spot Ink 2: `#D63B24`) using `mix-blend-mode: multiply` with an intentional `2px–4px` mechanical registration offset and subtle radial SVG halftone dot screen pattern (see `M06` in [../templates/material-shaders.html](../templates/material-shaders.html)).
  - **Legibility rule:** Apply misregistration shift ONLY to display artwork, large plate headlines (`>= 48px`), or graphic stamps — NEVER to body paragraphs or buttons!
- **Desktop 1440px & Mobile 390px Adaptation:**
  - *1440px:* High-energy editorial poster layout: bold duotone overprint illustration/typography plate dominating 60% of the opening frame paired with structured event/edition schedule columns separated by blue ink hairlines.
  - *390px:* Preserve poster boldness by scaling the duotone plate cleanly inside `100%` width (`0px` overflow), reducing misregistration offset slightly (`3px -> 1.5px`) so mobile display stays razor-sharp, and keeping all body links solid high-contrast indigo.
- **What Breaks It (Anti-Cliché Guardrail):**
  - Adding 5 neon colors, chaotic rotated sticker chaos, or illegible double-vision body text turns Risograph craft into visual noise. Strict **2-ink discipline** (plus their natural multiply third tone) on uncoated newsprint is the entire magic.

---

## Dual-Plane `image-generator` Prompt Engineering Recipes

Use these paired recipes whenever generating bespoke **Layer 1 (Photographic Material Backplate)** and **Layer 3 (True Alpha Foreground Occlusion Plate)** natively via Antigravity's `image-generator` subagent (zero credit wall!), then process Layer 3 with [../scripts/prep_occlusion.mjs](../scripts/prep_occlusion.mjs) before embedding your **Layer 2 (Live Interactive HTML/CSS/JS Product UI)**.

### Universal Dual-Plane Generation Rules

1. **Uncommon Material Discipline & Lighting Parity:** Commit to ONE uncommon tactile material world across every section (ban cliché coffee-cup wooden desks, generic mountain/blue-sky wallpapers, and sterile office lobbies). Repeat the exact lighting vector and lens focal length (e.g., `soft 38° morning sunlight from upper left`, `medium-format 80mm f/5.6`) in BOTH the L1 Backplate prompt and the L3 Foreground prompt so physical shadows match.
2. **Compose Clean Open Sky / Paper Air Zones (No Muddy Scrims):** Always engineer the L1 photograph itself with an unobstructed bright mist, clean open sky, darkroom void, or calm paper upper third so display typography reads at AAA contrast **without slapping a muddy dark gradient scrim over the image**. Extract **at most 1 accent hue** from the photograph via `prep_occlusion.mjs --analyze-only`.
3. **Straight-On Orthographic UI Framing (`0°` Perspective Tilt):** Whenever staging live desktop windows or mobile device frames in L2 (or drafting Pipeline B section mockups), keep product screens **strictly straight-on and orthographic** — never apply gimmicky 3D perspective skew/tilt (`rotateX`/`rotateY`) that reduces real software legibility.
4. **Demand Pure Flat Key Backdrops in L3:**
   - For matte/translucent daylight objects (botanical leaves, infrared reeds, liquid amber crests, woven linen edge): request `isolated along bottom edge and lower corners only on a pure solid seamless #FFFFFF white studio cyclorama, upper 65% pure empty white, zero cast floor shadow`. Key with `--mode white-key --threshold 242 --feather 24 --edge-decontaminate`.
   - For luminous dark-field optics (X-ray botanicals, refracted ice caustics, specular glass edges): request `isolated along lower corners and bottom edge on a pure solid #000000 pitch-black darkroom void, upper 65% pure empty black`. Key with `--mode black-key --threshold 18 --feather 28 --edge-decontaminate`.
5. **Never Bake Text or Fake UI into Final L1/L3 Plates:** Explicitly add `no text, no words, no typography, no UI, no logos, no watermarks` to every final backplate/foreground prompt (in Pipeline B, run an img2img cleanup pass to erase mockup text/UI before coding). All typography and interactive product interfaces MUST live as genuine responsive HTML/CSS/JS/Canvas in L2.
6. **Graceful Procedural Fallback Boundary:** Use pure CSS/Canvas/WebGL2 templates ([../templates/material-shaders.html](../templates/material-shaders.html) and [../templates/occlusion-stage.html](../templates/occlusion-stage.html)) **ONLY** when the host environment lacks image generation AND no photo plates are provided, or when a strict zero-asset single-file offline deliverable is requested.

---

### Recipe A · `conservatory-linen` (Sunlit Botanical Atrium + Live Workspace / Consumer App)

- **L1 Backplate Prompt:**
  > Architectural editorial photograph of a sunlit European botanical conservatory interior wall, warm unbleached Belgian linen and lime-washed travertine plaster bathed in soft 10am golden-hour sunlight from upper left, delicate out-of-focus dappled leaf shadows across the right edge, calm unobstructed warm ivory negative space across the upper third and center stage, medium-format 80mm f/4 photography, subtle fine film grain, natural palette #F5F1E8 and #E8E0D0, no text, no UI, no people, no logos.
- **L3 Foreground Plate Prompt (`white-key`):**
  > Macro studio botanical photography of fresh deep-olive fig and olive tree leaves entering organically from the bottom left and bottom right corners only, soft 10am directional sunlight from upper left matching natural studio warmth, upper 70% completely empty, isolated on a pure flat seamless #FFFFFF white studio background with zero drop shadows on the backdrop, razor-sharp edges with slight natural shallow depth of field at foreground tips, no text, no vases, no borders.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/conservatory-fg-raw.png \
    --out assets/conservatory-fg-alpha.png --mode white-key --threshold 242 --feather 28 \
    --edge-decontaminate --report .forma-ui/conservatory-optical.json
  ```
- **L2 Live UI Integration:** Embed a crisp warm-paper (`#FCFBF7`) live interactive dashboard or dual mobile-app frame with `1px solid rgba(31, 38, 29, 0.14)` border inside `airZones.recommendedUiStageZone`; float `conservatory-fg-alpha.png` at `z-index: 20; pointer-events: none; mix-blend-mode: normal` overlapping only the lower bottom-left/bottom-right bezel corners with `1.10×` scroll parallax.

---

### Recipe B · `darkroom-plate` (Luminous X-Ray Specimen + Live Diagnostic / Telemetry HUD)

- **L1 Backplate Prompt:**
  > Museum darkroom editorial photograph of matte black anodized lightbox table surface with ultra-subtle silver-gelatin tonal gradient, faint overhead circular tungsten gallery light falloff in upper center fading to deep charcoal #0B0C0D edges, calm unobstructed dark negative space across center and upper third, crisp minimalist industrial atmosphere, medium-format studio photography, no text, no screens, no UI, no logos.
- **L3 Foreground Plate Prompt (`black-key`):**
  > High-resolution scientific X-ray radiograph studio plate of delicate translucent cyan-silver botanical fern fronds and fine glass capillary filaments arching gently along the bottom edge and lower right corner only, luminous internal skeletal veining glowing crisp silver-cyan #8ED8E8 against an absolute pure solid #000000 pitch-black void, upper 68% pure empty black, zero gray haze or vignette, no text, no borders.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/darkroom-xray-raw.png \
    --out assets/darkroom-xray-alpha.png --mode black-key --threshold 18 --feather 32 \
    --edge-decontaminate --report .forma-ui/darkroom-optical.json
  ```
- **L2 Live UI Integration:** Embed a razor-sharp darkroom telemetry HUD (`#131517` surface, `tabular-nums`, single tungsten `#D95426` active indicator) in the center clear zone; composite `darkroom-xray-alpha.png` with `mix-blend-mode: screen; z-index: 20; pointer-events: none` so translucent cyan tendrils kiss the bottom right frame corner without washing out interactive controls.

---

### Recipe C · `fluted-glass` (Reeded Architectural Glass + Live Spatial / Audio Console)

- **L1 Backplate Prompt:**
  > Minimalist architectural studio photograph looking through clean vertical reeded fluted glass panels bathed in cool Scandinavian daylight, soft vertical refraction bands of pale soda-lime mineral green #DCE7E4 and warm alabaster stone #F2F4F3 behind the panes, wide calm unobstructed upper-third and mid-frame area with gentle low-contrast vertical rhythm, architectural 90mm tilt-shift lens, crisp detail, no text, no furniture clutter, no logos.
- **L3 Foreground Plate Prompt (`white-key`):**
  > Studio macro photograph of two beveled translucent architectural soda-lime glass prism bars angling cleanly into the lower-left and lower-right edges only, subtle emerald-slate edge refraction #1B5E5A, upper 72% completely empty, photographed against a pure seamless #FFFFFF white cyclorama with clean studio backlight and zero backdrop shadow, no text, no props.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/fluted-fg-raw.png \
    --out assets/fluted-fg-alpha.png --mode white-key --threshold 244 --feather 24 \
    --edge-decontaminate --report .forma-ui/fluted-optical.json
  ```
- **L2 Live UI Integration:** Mount a crisp Swiss-grid live audio/spatial console (`#FFFFFF` surface, `1px` structural hairlines, zero blur slop) inside the center optical pocket; overlay `fluted-fg-alpha.png` at `z-index: 20; pointer-events: none` framing only the lower bezel perimeter at `1.12×` scroll parallax.

---

### Recipe D · `terracotta-monolith` (Sculpted Limestone & Liquid Amber Wave + Flagship Commerce / Brand App)

- **L1 Backplate Prompt:**
  > Minimalist architectural photograph of sun-drenched honed Roman limestone and warm kiln-fired terracotta monolith walls meeting in clean geometric shadow planes under crisp late-afternoon Mediterranean sun from upper right, calm sunlit travertine #EFE7DC expanse filling the upper two-thirds, museum architecture monograph style, 65mm medium-format film grain, no text, no people, no UI.
- **L3 Foreground Plate Prompt (`white-key`):**
  > High-speed studio tabletop photography of a sculptural translucent liquid amber resin wave and warm terracotta ceramic edge sweeping smoothly across the bottom 25% of the frame only, glossy warm honey-terracotta highlights #B34D2B and #D8844A lit from upper right, upper 75% pure empty flat seamless #FFFFFF white studio background with zero shadow cast onto white, ultra-crisp optical edges, no text, no bottles.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/amber-wave-raw.png \
    --out assets/amber-wave-alpha.png --mode white-key --threshold 242 --feather 26 \
    --edge-decontaminate --report .forma-ui/amber-optical.json
  ```
- **L2 Live UI Integration:** Place a live interactive edition configurator or dual mobile commerce showcase (`#F7F2EA` surface, burnt umber `#261B16` ink) cleanly above the lower quarter; drape `amber-wave-alpha.png` across the bottom sill (`z-index: 20; pointer-events: none`) with subtle `1.14×` scroll lift so the UI rises cleanly out of the amber crest as the user scrolls.

---

### Recipe E · `infrared-botanical` (Aerochrome Field Study + Climate / Bio / Research Console)

- **L1 Backplate Prompt:**
  > Scientific Kodak Aerochrome false-color infrared landscape photograph from an elevated ridge, cool pale slate sky #ECEEEB occupying the unobstructed upper half, subtle muted crimson-rose #B81D46 and dark slate botanical hillside horizon across the lower band, crisp field-expedition documentation aesthetic, Leica 50mm lens, fine silver grain, no text, no people, no logos.
- **L3 Foreground Plate Prompt (`white-key`):**
  > Studio macro photograph of false-color infrared crimson-magenta tall meadow grass blades and wild fern tips rising softly along the bottom border and left corner only, rich Aerochrome crimson #B81D46 and deep wine #5A162A foliage, upper 72% completely empty pure flat seamless #FFFFFF white studio backdrop with zero background cast shadow, razor-sharp botanical edges, no text.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/infrared-grass-raw.png \
    --out assets/infrared-grass-alpha.png --mode white-key --threshold 242 --feather 30 \
    --edge-decontaminate --report .forma-ui/infrared-optical.json
  ```
- **L2 Live UI Integration:** Anchor a live interactive sensor/telemetry ledger (`#FAFAF9` archival surface, `tabular-nums`, `720nm` band switcher) in the clear slate upper-center zone; float `infrared-grass-alpha.png` across the bottom margin (`z-index: 20; pointer-events: none; 1.12×` scroll parallax).

---

### Recipe F · `optical-ice` (Polar Ice Refraction + Live Compute / Climate / Instrument UI)

- **L1 Backplate Prompt:**
  > Editorial macro architectural photograph of crystal-clear arctic glacial ice slabs refracting crisp diffused polar daylight into delicate luminous cyan-white caustics across a calm ice-mist ground #EEF3F6, wide quiet unobstructed upper-half and center aperture for clean composition, cold precision scientific photography, medium-format 80mm lens, no text, no UI, no logos.
- **L3 Foreground Plate Prompt (`black-key`):**
  > Studio dark-field optical photograph of luminous crystal-clear refracted polar ice edge shards and bright hairline caustic light filaments strictly along the lower corners and bottom 24% rim, pure glacial white-cerulean specular edges #CBEBF5 and #0B6E8F on an absolute solid #000000 pitch-black background, upper 76% pure empty black, zero fog or haze, no text.
- **Alpha-Matting Command:**
  ```bash
  node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/ice-edge-raw.png \
    --out assets/ice-edge-alpha.png --mode black-key --threshold 16 --feather 30 \
    --edge-decontaminate --report .forma-ui/ice-optical.json
  ```
- **L2 Live UI Integration:** Pair with a crisp high-contrast polar-navy (`#0F1D26`) telemetry interface on `#F8FBFD` ice-white panels; composite `ice-edge-alpha.png` (`mix-blend-mode: screen; z-index: 20; pointer-events: none`) cleanly across the dark hero band or lower bezel edge.

---

## Multi-Section Star-Reference Camera Rotation Matrix

When authoring a multi-section art-directed landing page (Pipeline B: **Star-Reference Mockup -> Img2Img Layer Decomposition**), NEVER generate all sections in one tall blurry vertical image, and NEVER chain references (`M1 -> M2 -> M3 -> M4`), which accumulates color temperature, serif weight, and radius drift down the page.

Instead, enforce **Star Reference Topology** (`M1 -> M2`, `M1 -> M3`, `M1 -> M4`): pass the approved Hero plate **`M1`** directly as the palette/lighting/material anchor for EVERY subsequent horizontal section plate, while **deliberately rotating camera angle and subject scale per section** so consecutive screens feel like a cohesive monograph rather than repeated identical horizons.

### 4 Concrete Camera-Angle Sequences Across Uncommon Material Worlds

| Material World | Section 1 · Hero (`M1` Anchor) | Section 2 · Core Mechanism (`M1 -> M2`) | Section 3 · Depth / System (`M1 -> M3`) | Section 4 · Closing Allocation (`M1 -> M4`) |
| --- | --- | --- | --- | --- |
| **Sunlit Conservatory (`conservatory-linen`)** | **Eye-Level Wide Architectural Vista (50mm):** Left 44% open glass mist air zone + right 56% iron arches holding straight-on live SaaS workbench + lower Monstera occlusion. | **Solitary Macro Botanical Close-Up (100mm f/2.8):** Single sunlit limestone column & oblique leaf shadow on right; wide calm travertine prose spread on left. | **90° Top-Down Overhead Architectural Plan (35mm):** Sunlit travertine floor tiles + soft glazing grid shadow framing an unobstructed hairline telemetry ledger. | **Low Golden-Hour Horizon Reflection (85mm):** Quiet warm dusk skylight filling upper 68% air zone for final serif headline + minimal allocation CTA. |
| **Polar Glacier (`optical-ice`)** | **Eye-Level Glacial Horizon (65mm):** Crisp pale arctic air across upper 55% + translucent blue ice ridge below holding straight-on instrument UI + feathered ice-edge occlusion. | **Macro Internal Crystal Cross-Section (120mm):** Suspended air bubbles & fine refractive fissures occupying left 42%; razor-sharp open glacial air on right for interactive controls. | **90° Top-Down Aerial Melt-Channel View (35mm):** High-altitude monochrome ice fracture geometry framing a clean centered benchmark comparison table. | **Blue-Hour Polar Twilight Reflection (80mm):** Still mirror melt-pool reflecting pale horizon mist with unobstructed center column for closing dossier CTA. |
| **Darkroom X-Ray (`darkroom-plate`)** | **Centered Darkroom Stage (80mm):** Pure `#05070B` upper void + straight-on floating crisp white folding workbench cradled on bottom corners by glowing cyan X-ray fern & nautilus. | **Solitary Floating Macro Specimen (105mm):** Single luminous vertical radiograph specimen anchored cleanly on left 35%; open matte obsidian right column for technical chapters. | **90° Top-Down Lightbox Contact Sheet (50mm):** Calibrated optical grid ticks & faint translucent edge halos framing an open darkroom benchmark ledger. | **Low Grazing Silhouette Rim Light (90mm):** Minimalist edge-lit silhouette hugging the bottom 22% baseline, leaving upper 78% pure darkroom stillness for final evaluation CTA. |
| **Liquid Amber / Mineral (`terracotta-monolith`)** | **Eye-Level Studio Table Horizon (80mm):** Pure alabaster ivory upper 48% + sculpted liquid amber wave ribbon below holding two straight-on interactive phones with wave crest occlusion. | **Macro Surface Meniscus & Micro-Bubbles (120mm):** Translucent golden lipid refraction rising along right edge; warm unbleached paper prose column on left. | **90° Top-Down Sculpted Sandstone & Resin Pool (50mm):** Clean geometric mineral slab with subtle amber pool corner accent framing the 12-week clinical assay table. | **Low Oblique Dusk Shadow Plane (85mm):** Long architectural travertine shadow along lower margin leaving open warm ivory above for calm closing CTA. |

### Post-Split Responsive Verification Rule
After decomposing each approved section plate via img2img (`text/UI erased -> L1`, `foreground isolated -> L3 -> prep_occlusion.mjs`), ALWAYS rebuild L2 in genuine responsive HTML/CSS/JS (never 1:1 fixed-pixel desktop image slicing!) and verify visual parity side-by-side with `inspect_page.mjs --stitch mockup.png --label Mockup --stitch live.png --label Live` across both `1440px` desktop and `390px` mobile.


