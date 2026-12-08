# Media & Ideation — Image-First Design, Reference Recreation & Asset Budgets

Interfaces lose credibility fastest through weak media: broken hotlinks, mismatched stock photos pasted on stark white cards, garbled AI-generated text baked into hero PNGs, or heavy 3D/video embeds that stall frame zero. This manual governs how to source, generate, integrate, and calibrate visual media cleanly.

---

## 1. Image-First UI Ideation & Faithful Layout Calibration

For flagship brand sites, art-directed launches, and material-heavy experiences, jumping straight into HTML/CSS often yields sterile box grids. Use **Image-First Ideation** to lock light, mood, material physics, and framing before writing layout code.

### 4-Step Workflow

1. **Generate or Curate Key Plates First**
   - **In Antigravity**: Invoke the native `image-generator` subagent to produce 1–3 focused art plates, editorial photographs, or isolated sculptural subjects.
   - **On Other Hosts**: Run `curate_assets.py search` / `fetch` ([tools.md](tools.md)) for open-license archival/editorial plates (Wikimedia, Art Institute of Chicago, Met Museum, NASA, Poly Haven) or construct clean procedural SVG/Canvas plates ([forma-art-landing](../../forma-art-landing/SKILL.md)).
   - **Prompt Craft Discipline** (when generating plates):
     * Specify **material & light physics** (*"raking morning light across travertine and brushed aluminum, subtle cast shadow, 85mm architectural macro lens"*).
     * Reserve an explicit **quiet negative-space quadrant** where live DOM typography will sit cleanly.
     * Match exact target aspect ratio (`16:9` desktop plate, `4:5` split plate, `3:4` mobile portrait crop).
     * **Explicitly forbid baked-in UI text, logos, buttons, or watermarks** inside photographic plates — all interface typography must be crisp live HTML/CSS.
2. **Extract Optical Tokens From the Plate**
   - Sample `--bg-ground`, `--bg-surface`, `--ink-primary`, `--hairline`, and `--accent` directly from the plate's actual tonal range so UI chrome feels physically continuous with the imagery rather than bolted on with generic Tailwind grays.
3. **Build Real Semantic DOM — Never Flat Screenshot Embeds**
   - Translate layout geometry, proportions, and scale contrast into semantic HTML/CSS with real interactive controls, accessible typography, and responsive breakpoints. Never ship a rasterized mockup image pretending to be a webpage.
4. **Calibrate Side-by-Side Against the Key Frame**
   - Capture rendered desktop (`1440×900`) and mobile (`390×844`) views via `inspect_page.mjs`, stitch the reference key plate beside the coded build (`--stitch`), and audit focal balance, contrast over imagery, and crop alignment:
     ```bash
     node <skill>/scripts/inspect_page.mjs \
       --stitch .forma-ui/ideation/key-plate.png --label "Ideation Plate" \
       --stitch .forma-ui/shots/index-desktop.png --label "Coded Build" \
       --out .forma-ui/shots/calibration.png
     ```

---

## 2. Screenshot / Reference Recreation Protocol

When the user supplies a screenshot, Figma export, or reference URL to recreate, adapt, or modernize, never eyeball CSS from memory. Execute a structured 3-step extraction:

### Step 1 — Structural Deconstruction (Before Writing Code)

Audit the reference across six exact dimensions:

| Dimension | Extract Explicitly |
| :--- | :--- |
| **Grid & Shell Proportions** | Max container width (`1120px`, `1280px`, `100%`), sidebar/rail width, column ratios (`40/60`, 12-col), sticky/fixed header height, section vertical rhythm. |
| **Surface & Ink Ladder** | Exact ground, elevated panel, recessed well, hairline opacity, primary ink, muted ink, and accent hue. Verify contrast still passes WCAG `4.5:1` (never faithfully reproduce illegible low-contrast bugs from a broken reference!). |
| **Typographic Cadence** | Display-to-body scale ratio, heading weight, tracking, line height, uppercase micro-labels, tabular numerals, and CJK/Latin pairing ([visual-language.md](visual-language.md)). |
| **Border, Radius & Shadow Grammar** | Sharp `0–2px` vs controlled `6–10px` radii, hairline border strategy, elevation shadow softness or flat tonal separation. |
| **Interactive & Hidden States** | Infer active tabs, hover states, focus rings, dropdowns, drawer geometry, and mobile `390px` collapse behavior (not visible in a single desktop screenshot). |
| **Asset & Attribution Boundaries** | Identify proprietary brand fonts, trademarks, or copyrighted photos. Substitute clean licensed/generated/procedural assets and user-domain copy unless the user owns the exact source assets. |

### Step 2 — Build & Match Geometry
Implement the layout using clean tokens and semantic markup (following [fast-path.md](fast-path.md) or [prototype-to-code.md](prototype-to-code.md) for production repos).

### Step 3 — Parity Verification & Delta Polish
Render the build at the reference's exact viewport width (e.g., `--size 1440x900,mobile`), stitch Reference + Build side-by-side, and optionally annotate alignment anchors with `--mark`:
```bash
node <skill>/scripts/inspect_page.mjs target.html \
  --size 1440x900,mobile \
  --out .forma-ui/shots

node <skill>/scripts/inspect_page.mjs \
  --stitch reference.png --label "Reference" \
  --stitch .forma-ui/shots/target-1440x900.png --label "Recreation" \
  --out .forma-ui/shots/parity.png
```
Fix proportion drift, mismatched whitespace, alignment jitter, or contrast regressions before presenting to the user.

---

## 3. Photography, Illustration & Texture Edge Integration

Raw rectangular images dropped onto a mismatched background look pasted-on. Choose one intentional edge treatment matching your North Star:

| Technique | Mechanics | When to Use |
| :--- | :--- | :--- |
| **Full-Bleed Architectural Crop** | Image meets viewport edge or structural hairline cleanly with fixed `aspect-ratio`, `object-fit: cover`, and tuned `object-position` per breakpoint (`desktop` vs `mobile`). | Editorial splits, full-bleed plates, horizontal gallery strips. |
| **Museum Hairline Frame** | Crisp `1px` low-opacity hairline border (`rgba(ink, 0.12)`), `0–4px` corners, quiet aligned caption baseline directly beneath (`12px` tabular plate number + caption). | Monographs, portfolios, spec sheets, technical catalogs. |
| **Ground-Matched Subject / Cutout** | Studio photography shot on the exact `--bg-ground` hex (or crisp alpha PNG/SVG cutout) with zero box border so the object inhabits the canvas directly. | Hardware launches, foreground-occlusion hero stages ([forma-art-landing](../../forma-art-landing/SKILL.md)). |
| **Calibrated Directional Scrim** | When live text overlays an image, apply a restrained directional gradient scrim (`rgba(ground, 0)` → `rgba(ground, 0.72)`) strictly over the text edge — never darken the whole photograph muddy brown. Verify `>= 4.5:1` contrast via `inspect_page.mjs`. | Full-bleed atmospheric heroes, caption overlays. |
| **Tactile Material Grain / Paper Fiber** | Inline SVG `feTurbulence` noise overlay at `2%–4%` opacity (`mix-blend-mode: multiply` on light paper / `soft-light` on dark surfaces, `pointer-events: none`) to unify photography and flat CSS grounds. | Cotton letterpress, terracotta, darkroom, risograph anchors. |

### Licensing & Asset Hygiene (`curate_assets.py`)
- Only embed assets classified as `use: "page"` (CC0, Public Domain, CC-BY, CC-BY-SA) from `curate_assets.py`. Never embed `use: "reference"` images into shipped pages.
- Always fetch assets locally into the project (never rely on brittle external hotlinks that break offline or throw `403`/`404` in `inspect_page.mjs`).
- Keep `SOURCES.md` generated by `curate_assets.py fetch` intact for clean attribution.
- Every `<img>` must carry explicit `width`/`height` (or CSS `aspect-ratio`) to prevent Cumulative Layout Shift, plus meaningful `alt` text (`alt=""` only for purely decorative texture layers).

---

## 4. 3D, Canvas, Shader & Video Poster Budgets

Interactive canvases, WebGL2 shaders, and ambient video loops elevate craft only when frame zero is immediate and GPU cost stays invisible.

| Constraint | Hard Requirement |
| :--- | :--- |
| **Zero Blank Frame 0** | Reserve exact layout geometry via CSS `aspect-ratio` and paint a crisp static `poster` image, CSS gradient substrate, or SVG silhouette immediately before JS/WebGL/video hydrates. `inspect_page.mjs` flags empty `<canvas>` nodes automatically. |
| **Pixel Ratio Cap** | Cap canvas backing buffer at `const dpr = Math.min(window.devicePixelRatio || 1, 2);`. Rendering 3×–4× full-viewport fragment shaders melts laptop GPUs with zero visible sharpening. |
| **Offscreen & Hidden Tab Pause** | Pause `requestAnimationFrame` loops whenever `document.hidden` is true OR the canvas leaves the viewport (`IntersectionObserver`). |
| **Mandatory Static Fallback** | Wrap WebGL2 initialization cleanly: fall back to Canvas 2D or crisp static CSS/SVG if WebGL is unavailable, software-throttled, or emits `webglcontextlost`. |
| **`prefers-reduced-motion: reduce`** | Pause ambient hero videos on their static poster frame and freeze generative shaders/particles at a composed single frame (`t = 0.0`). Never leave an empty black box when reduced motion is active. |
| **Video Compression Budget** | Ambient looping hero videos: `muted`, `playsinline`, `loop`, `preload="metadata"`, silent audio track stripped, target `<= 3 MB` (`<= 8s` seamless loop, MP4 H.264 + optional WebM). Never auto-play sound. |
| **Single Live Stage Rule** | Limit to **at most 1** active WebGL/shader or looping video visible simultaneously in any viewport. Never layer heavy `backdrop-filter: blur(24px)` cards directly over an animating full-screen video. |
