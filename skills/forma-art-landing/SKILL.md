---
name: forma-art-landing
description: >-
  v3.1 Editorial Atmospheric art direction strictly for brand homepages,
  product launches, marketing narratives, and exhibition landings. Features
  Dual-Plane Product-in-Material staging, Star-Reference + Img2Img layer
  decomposition, pixel-sampled WCAG palette extraction & feathered-alpha
  matting (`prep_occlusion.mjs`), real bundled editorial typography, straight-on
  live interactive product UI, and modern creative-tech kinetics (GSAP 3 +
  ScrollTrigger + Lenis + WebGL2 + Canvas 2D).
  v3.1 艺术指导与氛围感落地页技能，严格仅用于品牌官网、新品发布页、营销叙事页与展览主页。覆盖双平面材质实景舞台、星型参考多屏构图与图生图分层拆解、`prep_occlusion.mjs` 像素采样配色与羽化前景抠像、真实内嵌编辑体字体、正交平视可交互产品界面与现代动效栈（GSAP/ScrollTrigger/Lenis/WebGL2/Canvas 2D）。
  HARD SCOPE FENCE: NEVER use for functional dashboards, admin consoles,
  settings/CRUD forms, documentation, or brownfield flow fixes (route to
  forma-ui Functional Workspace / Brownfield mode).
metadata:
  version: "3.1.0"
  compatibility: "Antigravity Native Plugin + Universal SKILL.md (Claude Code, Cursor, Codex)"
---

# Forma Art Landing (v3.1)

Build boutique-studio ($2,000+ editorial monograph grade) brand, launch, marketing, and exhibition landing pages where **uncommon physical materiality, authentic editorial typography, straight-on live interactive product UI, and modern scroll/optical kinetics operate as one interlocked system**.

---

## Hard Scope Fence — When NOT to Use `forma-art-landing`

Activate this skill **ONLY** for **Editorial Atmospheric** surfaces (brand homepages, flagship product launches, campaign narratives, cultural/atelier exhibitions).

**NEVER activate** on:
- Functional SaaS workspaces, dashboards, admin consoles, or operational queues -> route to `../forma-ui/SKILL.md` (**Functional Workspace** mode).
- Settings pages, dense CRUD forms, or technical documentation -> route to `../forma-ui/SKILL.md`.
- Brownfield bug fixes, flow streamlining, or feature additions inside an existing application -> route to `../forma-ui/SKILL.md` (**Brownfield Codebase** mode).

Forcing editorial hero photography, display serifs, foreground occlusion, Lenis smooth scroll, or WebGL decoration onto functional software workspaces is **overkill and a UX defect**, not craft.

---

## Brand-First & Zero-Credit Pre-Flight

Before generating a single image or picking a visual preset:
1. **Existing Brand / Live Product:** Inspect the live site, existing codebase, or tokens (`../forma-ui/scripts/scan_tokens.py`) FIRST. Harmonize the material world and optical temperature with the product's existing brand hue — **never replace established brand equity with an unrelated preset**.
2. **Greenfield Product (No Fixed Direction):** Present **3 lightweight, divergent preset directions** compiled via `../forma-ui/scripts/build_compare.py` (passing the Max-1 Shared Axis Gate) BEFORE spending image-generation calls. Lock direction first, then generate bespoke studio plates.

---

## Interlocked 4-Layer Contract (Zero Skill Silos)

When `forma-art-landing` IS active, never execute it as a visual silo detached from `forma-ui` or `forma-motion`:
1. **Pixel-Sampled Photographic Harmony:** Run [scripts/prep_occlusion.mjs](scripts/prep_occlusion.mjs) with `--analyze-only` on the L1 backplate first to lock `--plate-ground`, `--plate-surface`, WCAG AAA photo-tinted `--plate-ink` (never harsh `#000` on warm stone), WCAG AA `--plate-muted-ink`, single organic `--plate-accent`, `--plate-hairline`, and ambient-occlusion `--plate-shadow-tint`.
2. **Authentic Bundled Editorial Typography:** Load real font files (`Instrument Serif`, `Inter`, `JetBrains Mono` from `../forma-ui/assets/fonts/` or project fonts) and verify via `document.fonts` in Chrome — **never** let a flagship display serif silently degrade to system `Georgia` or `Times New Roman`.
3. **Living Product Core + Modern Creative Tech:** Seat a real clickable HTML/CSS/JS + high-DPI Canvas 2D software interface inside the material stage paired with **GSAP 3 + ScrollTrigger + Lenis** depth parallax & reversible one-take chapters (`gsap.matchMedia()` for reduced-motion parity) and optional subtle **WebGL2 GLSL** daylight/caustic veils (`dpr <= 2`, offscreen pause). **Hard ban on crude flat inline `<svg>` drawings of physical products** (watches, speakers, cameras, bottles, phones, botanicals) — reserve `<svg>` for icons, geometric marks, and precision charts.
4. **Dual Verification + $2,000 Studio Editorial Taste Gate:** Pass Chrome visual/geometry/contrast/stress audit (`inspect_page.mjs`) AND runtime motion accident + scroll-reversibility audit (`motion_check.mjs --audit --scroll-film`), keeping all intermediate files inside `.forma-ui/<task>/` (see `../forma-ui/references/workdir.md`).

---

## The 3 Editorial Atmospheric Composition Laws

Every art-directed landing section must obey all three laws:

1. **Uncommon Cohesive Material World:**
   - Ban cliché everyday stock tropes (wooden desk + coffee cup, generic mountain/blue-sky wallpaper, sterile office lobby, glowing purple mesh).
   - Commit to **ONE uncommon tactile material world** held consistently across the entire site — e.g., sunlit Victorian conservatory mist, infrared crimson reeds, polar glacier ice, darkroom cyanotype X-ray, frozen botanical ice, obsidian lacquer with aged brass inlay, liquid amber serum, or ink-wash peaks.
2. **Clean Open Sky / Paper Air Zone + Single Scene Accent:**
   - Compose the upper canvas of L1 photography as genuine unobstructed open sky, mist, darkroom void, or matte paper so display typography reads at AAA contrast **WITHOUT slapping a muddy dark gradient scrim over the photograph**.
   - Reserve editorial serif (`Instrument Serif` / `Songti SC`) strictly for major display headings; keep navigation, body copy, and buttons quiet, compact, and understated.
   - Extract **at most 1 accent hue** directly from the photographed scene via `prep_occlusion.mjs --analyze-only`.
3. **Straight-On Orthographic UI + Subtle Edge Occlusion:**
   - Seat desktop app windows, telemetry workbenches, and mobile device frames **completely straight-on (`0°` perspective yaw/pitch)** — explicitly **BAN gimmicky 3D perspective tilt/skew** (`rotateX`/`rotateY` floating hero shots) that degrades real software legibility.
   - Layer feathered-alpha foreground matter (`z-index: 20; pointer-events: none`, rendered at natural uncropped `width: 100%; height: auto`) so it grazes **ONLY** non-interactive lower edges and frame corners (`0` clickable buttons or readable text covered).

---

## Two Image-to-Code Engineering Pipelines

Choose the pipeline that fits project scope (single-hero launch vs multi-section art-directed campaign):

### Pipeline A — Direct Dual-Plane (Fastest for Hero + Continuous Editorial Monograph)
1. **Generate Clean L1 Backplate + Clean L3 Flat-Key Foreground** using paired prompts from [references/visual-anchors.md](references/visual-anchors.md) (matching light angle & focal length; L3 isolated along bottom edge/corners on pure `#FFFFFF` or `#000000`, zero baked text/UI).
2. **Extract Palette & Matte Alpha via `prep_occlusion.mjs`:**
   ```bash
   # 1) Pixel-sample WCAG palette & air zones from L1 backplate:
   node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/hero-bg.jpg \
     --mode auto --analyze-only --report .forma-ui/<task>/bg-palette.json

   # 2) Key & edge-decontaminate L3 foreground (white-key daylight | black-key darkroom):
   node skills/forma-art-landing/scripts/prep_occlusion.mjs assets/fg-raw.png \
     --out assets/fg-alpha.png --mode white-key --threshold 242 --feather 24 \
     --edge-decontaminate --report .forma-ui/<task>/fg-optical.json
   ```
3. **Write Responsive L2 UI Between Them:** Paste `palette.recommendedTokensCss` into `:root`, load bundled editorial fonts, mount straight-on clickable HTML/CSS/Canvas 2D product UI inside `airZones.recommendedUiStageZone`, layer `fg-alpha.png` at `z-index: 20; pointer-events: none`, and wire `1.08–1.15×` depth parallax via GSAP ScrollTrigger + Lenis.

### Pipeline B — Star-Reference Multi-Section Mockup -> Img2Img Layer Decomposition
Use when designing a **multi-section visual narrative** (3–5 rich photographic chapters) where holistic section composition must be locked before coding:
1. **Generate Crisp Horizontal Section Plates One by One:** Never cram 4–5 stacked sections into one tall vertical image (resolution collapses and text blurs).
2. **Enforce Star Reference (`M1 -> M2`, `M1 -> M3`, `M1 -> M4`) — NEVER Chained (`M1 -> M2 -> M3 -> M4`):**
   - Generate and approve Hero section mockup `M1` first.
   - Pass **`M1` directly as the style/palette reference** for every subsequent section (`M2`, `M3`, `M4`). Chaining `M2 -> M3 -> M4` causes cumulative color temperature, typography weight, and corner-radius drift down the page.
3. **Rotate Camera Perspective Per Section:** Hold `M1`'s material world and lighting constant while deliberately rotating camera angle/scale per section (e.g., *Eye-Level Wide Horizon* -> *Solitary Close-Up Macro Subject* -> *90° Top-Down Aerial* -> *Low Dusk Reflection* — see the Camera Rotation Matrix in [references/visual-anchors.md](references/visual-anchors.md)) so consecutive sections never look like repeated flat horizons.
4. **Img2Img Layer Split -> True Responsive Production Code:**
   - Feed each approved section mockup (`M1..Mn`) back into image-to-image editing to: (a) erase baked mockup text/UI into a clean L1 photographic backplate, and (b) isolate L3 foreground matter on a flat `#FFFFFF` / `#000000` backdrop.
   - Process L3 with `prep_occlusion.mjs --edge-decontaminate`.
   - **Rebuild L2 in genuine responsive HTML/CSS/JS** (never 1:1 fixed-pixel desktop slicing; crisp live bundled typography, clickable straight-on UI, clean `390px` mobile reflow with `0px` horizontal overflow).
   - Run side-by-side visual parity verification:
     ```bash
     node ../forma-ui/scripts/inspect_page.mjs --stitch .forma-ui/<task>/M1.png --label "Target Mockup" \
       --stitch .forma-ui/<task>/shots/index--desktop.png --label "Live Code" \
       --out .forma-ui/<task>/shots/parity.png
     ```

**Graceful Procedural Fallback Boundary:** Fall back to pure CSS/Canvas/WebGL2 templates ([templates/occlusion-stage.html](templates/occlusion-stage.html), [templates/material-shaders.html](templates/material-shaders.html)) **ONLY** when the host lacks image generation AND no photo plates are supplied, or when a strict single-file zero-asset deliverable is explicitly requested.

---

## The 4-Axis Art Derivation Grammar & 3-Direction Comparison

Before authoring plates or code, lock all four axes (4–6 concrete lines; ban hollow adjectives):
- **Axis 1 — Material & Surface Physics:** Matte diffuse fiber, refractive architectural glass/ice, specular obsidian lacquer/anodized metal, or pigment overprint.
- **Axis 2 — Optical Light & Atmospheric Anchor:** One consistent light direction across L1 backplate, L2 `--plate-shadow-tint`, optional WebGL2 light drift, and L3 foreground highlights.
- **Axis 3 — Typographic Register & Latin/CJK Pairing:** High display-to-body scale contrast (`4:1–8:1`), bundled serif (`Instrument Serif` / `Songti SC` / `Noto Serif CJK SC`, Latin `-0.025em`, CJK `+0.02em–0.05em` — never negative tracking on CJK), quiet `Inter` / `PingFang SC` UI copy, `JetBrains Mono` tabular telemetry (`>= 12px`). Match user language throughout.
- **Axis 4 — Spatial Stage & Desktop 1440 -> Mobile 390 Adaptation:** Preserve depth clarity on `390x844` without collapsing into stacked generic cards; clamp display sizing, keep touch targets `>= 40px`, and drop/scale foreground rim cleanly (`0px` overflow, `0` occluded buttons).

For 3-direction exploration, enforce the **Max-1 Shared Axis Gate** (any pair sharing `>= 2` identical axes fails) and compile with `../forma-ui/scripts/build_compare.py`.

---

## Verification Gate (Mandatory Before Delivery)

```bash
# 1) Visual, geometry, WCAG contrast, document.fonts, anti-slop, and stress audit:
node ../forma-ui/scripts/inspect_page.mjs path/to/landing.html \
  --root . --size desktop,mobile --stress-probe --out .forma-ui/<task>/shots

# 2) Runtime motion accident audit + 13-frame scroll reversibility proof:
node ../forma-motion/scripts/motion_check.mjs path/to/landing.html \
  --root . --audit --scroll-film "#one-take-stage" --out .forma-ui/<task>/motion
```

Zero tolerance for: console/page/HTTP errors, silent system `Georgia` serif fallback, muddy gradient scrims masking poor photo composition, 3D-tilted unreadable UI mockups, halo fringes or flat-cropped tops on alpha overlays, occluded clickable controls or text behind L3 foregrounds, crude flat inline SVG product cartoons, or non-reversible scroll chapters.

---

## On-Demand References, Tooling & Runnable Templates

| Resource | Purpose | Open When |
| --- | --- | --- |
| [scripts/prep_occlusion.mjs](scripts/prep_occlusion.mjs) | Zero-dep Node 22+ & Chrome `<canvas>` CLI: **pixel-sampled photographic `palette` extraction (WCAG AAA ink + AA accent + `--plate-shadow-tint`)**, `white-key`/`black-key`/`auto` feathered alpha matting, halo edge decontamination, and maximal air-zone JSON report | Sampling colors from L1 backplates or matting L3 foreground overlays |
| [references/visual-anchors.md](references/visual-anchors.md) | 12 uncommon tactile visual anchors, **6 paired Dual-Plane `image-generator` prompt recipes**, and the **Multi-Section Star-Reference Camera Rotation Matrix** | Choosing a visual North Star, generating paired plates, or planning multi-section camera rotation |
| [references/card-and-container-prototypes.md](references/card-and-container-prototypes.md) | Anti-card discipline + catalog of 20 coded card archetypes, 6 spatial expansion containers, 6 optical shader primitives, and occlusion handoff rules | Selecting coded component structures, expansion sheets, or reduced-motion shader budgets |
| [templates/card-gallery.html](templates/card-gallery.html) | Offline interactive gallery of 20 coded card prototypes (`C01`–`C20`) with category filters, light/dark toggle, and one-click HTML/CSS copy | Prototyping or extracting production-ready card anatomy |
| [templates/spatial-containers.html](templates/spatial-containers.html) | Offline interactive demos of 6 spatial expansion containers (`S01`–`S06`: FLIP sheet, morphing dock/command palette, radial menu, clip-path accordion, split inspector, kinetic deck) | Building smooth shared-element transitions or spatial reveal controls |
| [templates/material-shaders.html](templates/material-shaders.html) | Offline optical lab of 6 zero-dependency shader/filter primitives (`M01`–`M06`) with live sliders & snippet copy | Tuning procedural optical surfaces or no-image fallbacks |
| [templates/occlusion-stage.html](templates/occlusion-stage.html) | Complete runnable procedural 3-layer foreground-occlusion scroll narrative handing off into an editorial monograph (`1440px` + `390px`) | Testing scroll-driven occlusion choreography or single-file zero-asset fallbacks |
