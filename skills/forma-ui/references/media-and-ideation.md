# Media: Images, Reference Recreation and Asset Budgets

Weak media costs credibility quickly: broken hotlinks, stock photos that don't match the page, garbled AI text baked into hero images, heavy 3D or video that shows nothing on first paint. This file covers how to source, generate, integrate and budget media.

---

## 1. Starting from an image

Use this when the concept depends on imagery — a launch built around a product photograph, a page whose atmosphere comes from a place or a light. It's one option, not a default; many good pages are type-led or built around the product's own interface ([concept-and-art-direction.md](../../forma-landing/references/concept-and-art-direction.md)).

1. **Generate or find 1–3 key images first.**
   - **Antigravity:** use the `image-generator` subagent.
   - **Other hosts:** `curate_assets.py search` / `fetch` ([tools.md](tools.md)) for open-licence images (Wikimedia, Art Institute of Chicago, the Met, NASA, Poly Haven), or draw it procedurally in SVG/Canvas.
   - **When writing generation prompts:**
     - Describe the light, materials and lens concretely ("low morning light across travertine and brushed aluminium, soft cast shadow, 85mm").
     - Leave a quiet area where live text will go.
     - Ask for the aspect ratio you'll use (16:9 desktop, 4:5 split, 3:4 mobile crop).
     - Say no text, logos, buttons or watermarks in the image. All interface text is live HTML.
2. **Take colours from the image.** Sample background, surface, ink, border and accent from its actual tones so the UI belongs with the image instead of sitting on generic greys. Check contrast.
3. **Build real markup.** Translate the proportions and scale into semantic HTML/CSS with real controls and responsive breakpoints. Never ship a raster mockup as a page.
4. **Compare against the key image.** Capture desktop (1440×900) and mobile (390×844), stitch the key image next to the build, and check focal balance, text contrast over the image, and crop:
   ```bash
   node <skill>/scripts/inspect_page.mjs \
     --stitch .forma-ui/<task>/plates/key-plate.png --label "Key image" \
     --stitch .forma-ui/<task>/shots/index-desktop.png --label "Build" \
     --out .forma-ui/<task>/shots/calibration.png
   ```

---

## 2. Recreating a screenshot or reference

When the user gives you a screenshot, Figma export or URL to recreate or adapt, don't guess the CSS from memory.

### Step 1 — Take it apart before coding

| Look at | Note down |
| :--- | :--- |
| **Grid and shell** | Container max-width, sidebar width, column ratios, header height, vertical rhythm between sections. |
| **Surfaces and ink** | Background, raised panel, recessed well, border opacity, primary and muted ink, accent. Check contrast still passes 4.5:1 — don't faithfully copy an illegible reference. |
| **Type** | Display-to-body ratio, heading weight, tracking, line height, small caps labels, tabular numbers, CJK/Latin pairing ([visual-language.md](visual-language.md)). |
| **Borders, radius, shadow** | Sharp (0–2px) or soft (6–10px) corners; border strategy; soft shadows or flat tonal steps. |
| **Hidden states** | Active tabs, hover, focus, dropdowns, drawers, and how it collapses at 390px — none of which a single desktop screenshot shows. |
| **Rights** | Proprietary fonts, trademarks, copyrighted photos. Substitute licensed, generated or procedural assets and the user's own copy unless the user owns the originals. |

### Step 2 — Build
Use tokens and semantic markup ([fast-path.md](fast-path.md); [prototype-to-code.md](prototype-to-code.md) for production repos).

### Step 3 — Check parity
Render at the reference's width, stitch reference and build side by side, and optionally mark alignment points with `--mark`:
```bash
node <skill>/scripts/inspect_page.mjs target.html \
  --size 1440x900,mobile \
  --out .forma-ui/<task>/shots

node <skill>/scripts/inspect_page.mjs \
  --stitch reference.png --label "Reference" \
  --stitch .forma-ui/<task>/shots/target-1440x900.png --label "Recreation" \
  --out .forma-ui/<task>/shots/parity.png
```
Fix proportion drift, spacing differences, misalignment and contrast problems before showing the user.

---

## 3. How images meet the page

A rectangle dropped onto an unrelated background looks pasted on. Pick one edge treatment and use it consistently.

| Treatment | How | Use for |
| :--- | :--- | :--- |
| **Full-bleed crop** | Image runs to the viewport edge or a structural line; fixed `aspect-ratio`, `object-fit: cover`, `object-position` tuned per breakpoint. | Split layouts, full-width images, horizontal galleries. |
| **Thin frame** | 1px low-opacity border, 0–4px corners, a small aligned caption below (number + caption). | Portfolios, catalogues, spec sheets. |
| **Cut-out on matching ground** | Subject shot on the page's background colour, or a clean alpha PNG/SVG, with no box around it. | Hardware, product objects, layered heroes ([forma-landing](../../forma-landing/SKILL.md)). |
| **Directional scrim** | When text sits on an image, a gradient only behind the text edge (transparent → about 70% of the ground colour), not a dark wash over the whole photo. Check 4.5:1 with `inspect_page.mjs`. | Text over full-bleed images, captions. |
| **Grain** | Inline SVG `feTurbulence` at low opacity (`multiply` on light grounds, `soft-light` on dark; `pointer-events: none`) to tie photos and flat CSS surfaces together. | Pages where a printed or tactile feel is part of the concept. |

### Licences and asset hygiene (`curate_assets.py`)
- Embed only assets marked `use: "page"` (CC0, public domain, CC-BY, CC-BY-SA). Never ship `use: "reference"` images.
- Download assets into the project. Hotlinks break offline and show up as 403/404 in `inspect_page.mjs`.
- Keep the `SOURCES.md` that `curate_assets.py fetch` writes, for attribution.
- Every `<img>` has `width`/`height` (or CSS `aspect-ratio`) to prevent layout shift, and meaningful `alt` (`alt=""` only for decorative layers).

---

## 4. Canvas, WebGL and video

Live canvases, shaders and video loops only help if the first frame is immediate and the GPU cost goes unnoticed.

| Requirement | Detail |
| :--- | :--- |
| **Never a blank first frame** | Reserve the space with `aspect-ratio` and show a poster image, CSS gradient or SVG before JS/WebGL/video loads. `inspect_page.mjs` flags empty `<canvas>` elements. |
| **Cap pixel ratio** | `const dpr = Math.min(window.devicePixelRatio || 1, 2);` Rendering full-screen shaders at 3–4× costs a lot of GPU for no visible gain. |
| **Pause when not visible** | Stop `requestAnimationFrame` when `document.hidden` or when the canvas leaves the viewport (`IntersectionObserver`). |
| **Fallback** | If WebGL2 is missing, throttled or fires `webglcontextlost`, fall back to Canvas 2D or static CSS/SVG. |
| **Reduced motion** | Under `prefers-reduced-motion: reduce`, hold videos on the poster frame and freeze shaders/particles on a composed still. Never leave an empty box. |
| **Video weight** | Background loops: `muted`, `playsinline`, `loop`, `preload="metadata"`, no audio track; aim for about 3 MB or less (a seamless loop of 8s or less, H.264 MP4, optional WebM). Never autoplay sound. |
| **One live stage at a time** | At most one running shader or looping video visible in any viewport. Don't put heavy `backdrop-filter` blur cards over a moving full-screen video. |
