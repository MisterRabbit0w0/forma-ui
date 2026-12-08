# Editorial Atmospheric Craft Bible ("画册风 / 氛围感")

> **SCOPE FENCE — READ FIRST:** This bible governs **ONLY `Editorial Atmospheric` surfaces** (Brand Sites, Product Launches, Marketing Pages, Monographs, and Art-Directed Exhibitions). **NEVER** force photographic backdrops, editorial display serifs, WebGL shaders, or Lenis smooth-scroll onto Functional Workspaces, Admin Panels, SaaS Dashboards, Documentation, Settings/Forms ([workspaces-and-dashboards.md](workspaces-and-dashboards.md)), or Brownfield Flow Fixes ([brownfield-renovation.md](brownfield-renovation.md)). Applying Editorial Atmospheric theatrics to a dense work tool is a usability defect, not an upgrade.

Stripping 2024 AI slop (purple gradients, emoji bullets, pill spam) does **not** automatically produce boutique studio design. Left to default heuristics, an agent replaces purple slop with a **sterile monochrome developer wireframe**—flat `#FFFFFF`/`#0A0A0A` boxes, silent system font fallbacks, and crude flat inline `<svg>` drawings of physical objects. Technically clean; emotionally dead; unmistakably non-studio.

This bible codifies the **5 repeatable Laws of $2,000+ Editorial Atmospheric Web Design** plus the **3 Surgical Studio Composition Rules** so boutique-studio taste is an engineered contract rather than luck.

---

## 1. The 5 Laws of $2,000 Editorial Atmospheric Web Design

### Law 1 — Environment Before Interface (Uncommon Material + Open Sky Composition)
**Anchor software inside ONE uncommon physical light and material world instead of a sterile bare hex void or cliché stock wallpaper.**

- **Uncommon Cohesive Material World:** Establish the physical room, light source, and surface texture **before** placing a single UI frame: sunlit botanical conservatory glass, tungsten darkroom optical bench, infrared reeds, polar glacier ice, cyanotype X-ray plate, 600gsm warm cotton letterpress paper, black lacquer ceramic with brass inlay, or rain-darkened slate stone. **Hard ban on cliché stock tropes** (wooden café desk + coffee cup, generic blue mountain/sky wallpaper, neon city bokeh). Hold **one** cohesive material register across the entire site.
- **Open Sky / Paper Air Composition (Zero Muddy Dark Scrims):** Compose the upper canvas as clean, uncluttered open sky, glass mist, or calm paper air so headlines and museum navigation read at crisp WCAG contrast **WITHOUT slapping a muddy dark gradient scrim (`linear-gradient(rgba(0,0,0,0.6), ...)`) over the photograph**. If you need a dark gradient smudge to make text legible, the photo framing failed—re-compose or shift the text into a true open air zone.
- **Tonal Polarity Matches Physics:** Warm stone/linen grounds pair with warm charcoal ink (e.g., `#171D18`, never harsh `#000000`); obsidian/darkroom grounds pair with softly lifted warm ivory ink (never sterile `#FFFFFF` glare on `#000000`).

### Law 2 — Whisper Marketing, Loud Craft
**Cut promotional screaming; let negative space, authentic loaded typography, and one living product artifact carry Screen One.**

- **Mandatory Above-the-Fold Subtraction:**
  - Zero hype eyebrow pills (`"🚀 NEW v4.0 — AI POWERED"`), zero exclamation points in headlines or subheads, zero above-the-fold client logo walls, zero 3-column generic icon-in-circle feature grids, and zero fake urgency banners.
  - Navigation stays museum-quiet: single-line wordmark, `3–4` understated links, and at most `1` restrained action trigger.
- **Concrete Budget:**
  - **`>= 35%` quiet breathing air** (uncluttered atmospheric negative space around headline and product stage on desktop `1440×900`).
  - **Authentic loaded display typography:** Load real editorial webfonts (such as bundled `Instrument Serif` + `Inter` + `JetBrains Mono` from `skills/forma-ui/assets/fonts/` or project-owned OFL/licensed files; see [creative-tech-stack.md](creative-tech-stack.md)) and verify loaded status via `document.fonts` and `inspect_page.mjs` (`report.json -> typography`). **Reserve editorial display serifs strictly for major headings**—keep nav, body copy, labels, and buttons quiet and compact in crisp sans/mono. **Never** allow a flagship serif headline to silently degrade to system `Georgia` or `Times New Roman`.
  - **ONE living interactive product artifact** above the fold: a real working scrubber, regime toggle, live Canvas/WebGL2 telemetry curve, or direct interactive control that responds on frame one—not a static dead screenshot.

### Law 3 — Pixel-Locked Optical Seating & Straight-On Orthographic UI
**Derive palette, hairlines, and ambient-occlusion shadows from the photograph's pixels, and seat live product UI straight-on without 3D tilt gimmicks.**

- **Single Scene-Derived Accent & Pixel-Locked Tokens:** Run `prep_occlusion.mjs --analyze-only` ([forma-art-landing](../../forma-art-landing/SKILL.md)) on the L1 photographic backplate so CSS tokens share the exact light temperature of the room:
  - `--plate-ground`: quiet dominant canvas air sampled from the backdrop's open upper zone.
  - `--plate-surface`: optically seated UI stage tone (`#FFFFFF` / `#FAF9F5` in daylight rooms; calibrated dark glass/slate in darkroom plates).
  - `--plate-ink` (`>= 10:1` AAA) & `--plate-muted-ink` (`>= 4.8:1` AA): subtly tinted toward the photograph's shadow temperature.
  - `--plate-accent`: **at most 1 scene-derived accent color** pulled from focal botanical, mineral, or liquid pixels and contrast-clamped for legibility.
  - `--plate-hairline` & `--plate-shadow-tint`: directional ambient-occlusion `rgba(...)` shadow tinted by the plate's lower tones so floating UI cards feel physically seated in the light rather than pasted onto a PNG.
- **Straight-On Orthographic UI (Zero 3D Perspective Tilt):** Seat desktop application windows, software cards, and mobile frames **completely straight-on (`0deg` planar orthographic orientation)**. **Hard ban** on gimmicky 3D perspective skew/tilt (`perspective(...) rotateY(...) rotateX(...)`) on product screens inside an atmospheric scene—angled frames blur UI typography, break optical alignment, and telegraph a dated SaaS template.
- **Dual-Plane Foreground Occlusion Hygiene (L3 over L2 over L1):**
  - Feathered, halo-free alpha foreground matter (`pointer-events: none`, higher `z-index`, subtle `1.12×` scroll depth parallax) may graze **ONLY non-interactive outer frame rims or quiet bottom corners**.
  - **Zero** readable text characters and **zero** clickable controls may ever be occluded by foreground foliage, stone, glass, or cutout props—verified at both `1440×900` and `390×844`.

### Law 4 — Real Product, Never Cartoon
**Hard ban on crude inline `<svg>` drawings impersonating real physical products or natural environments.**

- Hand-coding watches, acoustic speakers, espresso machines, bottles, cameras, smartphones, or botanical scenes out of flat inline `<svg>` rectangles, ellipses, and linear gradients instantly signals "developer prototype" and breaks the $2,000 illusion.
- **Enforced Medium Assignment:**
  - **Physical products, rooms, architectural plates, organic cutouts:** Bespoke studio photography (`image-generator`) or curated high-resolution archival/CC0 plates (`curate_assets.py` in [tools.md](tools.md)).
  - **Real-time light optics, glass refraction, caustics, or 3D inspection:** **WebGL2 GLSL fragment shaders** or **Three.js** (`dpr <= 2`, `IntersectionObserver` offscreen pause, static frame `t=0` under reduced motion, graceful Canvas2D/CSS fallback).
  - **Live software telemetry, curves, waveforms, spatial canvases:** **High-DPI Canvas 2D**, **D3**, or **ECharts** wired to live interactive inputs.
  - **Strict `<svg>` boundary:** UI icons (`16–24px`), crisp geometric wordmarks/monograms, registration marks, and labelled technical charts (`data-chart="true"`). Automated check: `inspect_page.mjs` emits `crude-svg-hero-illustration` when an unlabelled hero `<svg>` (`>= 260×220px`) packs `>= 10` raw shape primitives.

### Law 5 — Unified Breath Across Scroll & Click
**Motion is the physical weight of the material world, never a disconnected layer bolted on afterward.**

- **Single Motion Signature:** Standardize UI entrances, sheets, and optical settles on **one** editorial deceleration curve (`cubic-bezier(0.22, 1, 0.36, 1)`) with `30–40%` faster exits and interruptible `transitionend` teardown (never bare `setTimeout` unmount races or sluggish `transition: all`).
- **Physical Scroll Inertia on Editorial Narratives:** Drive pinned one-take chapters and multi-plane foreground parallax with **GSAP 3 + ScrollTrigger + Lenis** locked to a single RAF ticker (`lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);`) and cleanly torn down via `gsap.matchMedia()` for `prefers-reduced-motion: reduce`.
- **Chapter Stillness While Reading ("停下来再说话"):** Pinned narrative chapters must dwell in clear readable plateaus (`>= 18–25%` scroll span per beat) rather than constantly sliding or cross-fading while the user tries to read. Scrolling backward (`0% -> 100% -> 50%`) must be **100% reversible** (`Δ <= 1%`).
- **12/12 Zero-Accident Runtime Parity:** Verify every kinetic flagship with `motion_check.mjs --audit --scroll-film "<stage>"` ([forma-motion](../../forma-motion/SKILL.md)): `0` static errors, `12/12` runtime accident checks passing (including 60ms rapid double-click interruptibility, zero `0.01ms !important` reduced-motion hacks, focus restoration, scroll lock), and continuous reversible scroll-film transitions.

---

## 2. Star-Reference Multi-Section Discipline (Zero Down-Page Drift)

Multi-section editorial landings lose studio coherence in two predictable ways: generating one tall blurry stacked image, or chaining section prompts sequentially (`M1 -> M2 -> M3 -> M4`) until Section 4 looks like a different brand.

| Rule | Mandatory Practice | Failure Mode Prevented |
| :--- | :--- | :--- |
| **Horizontal Section Plates, One by One** | Generate or art-direct each major narrative chapter as its own crisp horizontal plate, never one tall multi-section strip. | Blurry micro-type, warped UI proportions, and mismatched mobile crops. |
| **Star Reference (`M1 -> M2 / M3 / M4`)** | Anchor **every** subsequent section (`M2`, `M3`, `M4`) directly back to the approved Hero Master (`M1`)—**NEVER chain `M1 -> M2 -> M3`**. | Cumulative color-temperature shift, typography drift, and mutating corner radii across sections. |
| **Rotated Camera Angles Per Section** | Keep `M1`'s exact material world and lighting palette while explicitly rotating camera perspective across chapters (e.g., `S1`: eye-level wide architectural horizon -> `S2`: intimate solitary macro/close-up -> `S3`: 90° top-down aerial plane -> `S4`: twilight/low-angle reflection). | Monotonous repeated wide horizons stacked identically down a long page. |
| **Clean L1/L3 Separation -> Live L2 Code** | Never slice static mockups into fixed-width images; strip text/UI into clean L1 photographic plates + feathered L3 edge cutouts, and rebuild L2 as genuine responsive HTML/CSS/JS audited via `inspect_page.mjs --stitch`. | Pixelated non-selectable text and broken `390px` mobile layouts. |

---

## 3. First-Order vs. Second-Order Anti-Slop Diagnostic Table

Passing a 2024 anti-slop checklist only gets you to the middle column. The **$2,000 Studio Buyout Bar** for Editorial Atmospheric surfaces lives exclusively in the right column.

| Axis | First-Order Slop (2024 AI Default) | Second-Order Slop (2025 Sterile Wireframe / CAD-SVG) | $2,000 Editorial Atmospheric Craft |
| :--- | :--- | :--- | :--- |
| **Backdrop & Surface** | Indigo→violet hero glow, floating neon blobs, heavy glassmorphic blur, or muddy dark gradient scrims over cliché stock photos. | Bare flat `#FFFFFF` or `#09090B` void with uniform `1px #E5E7EB` CSS boxes and zero light direction. | Uncommon cohesive material plate with clean open upper sky/air (zero muddy dark scrims), pixel-sampled tokens (`--plate-ground`, `--plate-shadow-tint`), and directional ambient occlusion. |
| **Hero Product Visual** | Generic 3D-tilted SaaS mockup inside glowing purple gradient frame. | Hand-drawn flat inline `<svg>` gadget (cartoon watch, box speaker, wireframe CAD block) impersonating a physical object. | Studio photograph / feathered-alpha rim occlusion + subtle live WebGL2 light optics + **ONE** straight-on orthographic live interactive software/Canvas artifact. |
| **Typography & Fonts** | Gradient-clip Inter/Space Grotesk headline + emoji eyebrow pill (`✨ Reimagine X`). | Declared Google/custom serif that silently fails to load (`Georgia` / `Arial` fallback) or timid uniform weight hierarchy. | Bundled OFL/licensed display serif (`Instrument Serif`) reserved for major headings + quiet compact grotesque (`Inter`) + tabular mono (`JetBrains Mono`), verified loaded in `document.fonts`, `>= 12px` floor. |
| **Copy & Compositional Air** | Loud SaaS hype ("Supercharge your workflow 10x!"), 4-card KPI stat wall, stacked logo clouds above the fold. | Dense developer-docs grid or boxed 3-column feature cards eating `85%+` of screen one with cramped margins. | Whisper marketing, zero exclamation points, quiet 1-line museum nav, `>= 35%` uncluttered breathing air, star-referenced multi-section camera rhythm. |
| **Color Discipline** | Competing rainbow status pills, pastel circular icon tiles, 4px colored left-border callouts. | Pure monochrome grayscale with arbitrary ungrounded `#2563EB` blue CTAs pasted onto every template. | Pixel-locked palette from `prep_occlusion.mjs --analyze-only`; **max 1 scene-derived accent color** strictly for primary state & live telemetry. |
| **Scroll & Motion Craft** | Jarring scroll-fade bounce on every card (`fadeInUp` everywhere), `transition: all 0.5s`, zero reduced-motion care. | Either zero motion rigor (choppy jumps, broken drawer exit on double-click) OR motion-only dark SVG showcase detached from typography & readability. | Unified `cubic-bezier(0.22, 1, 0.36, 1)` breath + GSAP+ScrollTrigger+Lenis reversible chapters with reading plateaus ("停下来再说话") + `12/12` `motion_check.mjs --audit` parity. |
| **Verdict under Buyout Gate** | **Instant Reject (`<= 6.5`)** | **Second-Order Ceiling Cap (`<= 7.2`, NO-SHIP)** | **Ship Eligible (`9.0+ / 10.0`)** |

---

## 4. Pre-Handoff Editorial Atmosphere Checklist

Before dispatching an isolated Blind Visual Reviewer in **Mode A (Editorial Atmospheric)** ([blind-visual-reviewer.md](blind-visual-reviewer.md)), verify all 7 studio checks locally:

1. **Scope Verification:** Confirm the target surface is genuinely Editorial Atmospheric (brand/launch/marketing/exhibition)—never a functional workspace or brownfield flow fix.
2. **Font Truth Check:** `report.json -> typography` confirms every declared display/UI/mono font family loaded cleanly in `document.fonts` (`0` `display-font-fallback` lint hits); display serif used strictly on major headings.
3. **Palette & Open-Sky Check:** Ground, ink, hairline, **max 1 scene-derived accent**, and shadow tint trace directly to `prep_occlusion.mjs --analyze-only`; headlines sit on clean open sky/air with **zero muddy dark gradient scrims** over photos.
4. **Orthographic UI & Medium Honesty:** Live software frames sit **straight-on (`0deg` orthographic, zero 3D tilt)**; `0` `crude-svg-hero-illustration` flags; physical subjects use studio photography, archival plates, or WebGL2/Three.js.
5. **Breathing Air, Occlusion & Star-Reference Check:** Desktop `1440×900` preserves `>= 35%` calm negative space, `0` foreground alpha pixels overlapping text or hitboxes (`report.json -> geometry` clean at `1440` and `390`), and multi-section plates follow `M1 -> M2/M3/M4` camera rotation with zero chained drift.
6. **Dual-Engine Motion Check:** `motion_check.mjs --audit --scroll-film` reports `0` static errors, `12/12` runtime checks passed, and reversible scroll chapters (`Δ <= 1%`).
7. **Honest Studio Mirror:** Zoom the desktop hero PNG to `100%` without reading code. If it looks like a neat monochrome wireframe or a tilted SaaS template instead of an authored physical room, **do not polish margins**—upgrade the atmosphere, framing, lighting, or typography first (see [visual-language.md](visual-language.md) and [creative-tech-stack.md](creative-tech-stack.md)).
