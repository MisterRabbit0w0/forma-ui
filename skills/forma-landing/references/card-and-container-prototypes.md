# Card, Container, Shader and Occlusion Prototypes

Four runnable offline templates in `../templates/`, each with copyable snippets. They are optional tools. Reach for one only when the concept (see [concept-and-art-direction.md](concept-and-art-direction.md)) calls for it — a card because the content really is a set of separate objects, a shader because the concept is about a material, an occlusion stage because the concept is about depth. None of them is a default look, and most persuasion pages need only one or two, if any.

Names and IDs below match the labels in the templates.

---

## 1. First, check whether you need a card at all

Rounded bordered boxes around every paragraph are one of the quickest ways to make a page look generated. Try continuous layout first:

| Content | Usually better without cards | Use a card when |
| --- | --- | --- |
| 3–4 principles or values | Open columns separated by a 1px top rule and generous vertical spacing | Each item has its own state or click-through |
| Specs or measurements | A full-width table with hairline rows and right-aligned tabular numbers | You are comparing separate products or modules |
| Essays, manifesto, founder note | One text column, with side notes in the margin if needed | You are listing several separate issues or chapters |
| Testimonials, press quotes | One large pull quote with a rule and a source line | You show a record with verifiable details (origin, batch, date) |

Rules:
- **No cards inside cards.** Place cards directly on the page, separated by space or rules — not inside another bordered frame.
- **No grid of identical icon cards** (pastel icon in a circle, two lines of filler copy, ×3).
- **One radius scale.** Pick radii that fit the concept (sharp corners for print- or paper-like concepts, small radii for instrument- or hardware-like ones, larger only when the object itself is rounded) and use them consistently.

---

## 2. Cards `C01`–`C20`

Template: [card-gallery.html](../templates/card-gallery.html). All cards are tested at 1440 and 390px.

### Editorial

| ID | Card | Use for | Build notes | Avoid |
| --- | --- | --- | --- | --- |
| `C01` | Monograph Cover Plate | Featuring an issue, exhibition or case study | Small header line (`NO. 04 · AUTUMN`), full-bleed image, title and caption. Keeps 16:10 on mobile without truncating the title | Pills or badges stamped over the image |
| `C02` | Split-Datum Essay Excerpt | A quoted passage that should carry weight | Asymmetric split: metadata on the left, excerpt and source on the right; stacks below 520px with a 1px rule | Thick coloured left-border stripe |
| `C03` | Contact-Sheet Film Frame | Photography, test shots, print editions | Dark matte surround, edge code and exposure strip; frame thins on mobile so the image stays wide | Fake torn perforations, camera stickers |
| `C04` | Marginalia Footnote Folio | Copy that needs sourced notes | Text column with numbered notes in a side rail; notes move below the text on mobile | Note markers under 12px; key facts hidden in small grey text |

### Hardware and specs

| ID | Card | Use for | Build notes | Avoid |
| --- | --- | --- | --- | --- |
| `C05` | Anodized Instrument Readout | One precise measurement | Matte panel, SVG scale with ticks (scales via `viewBox`), tabular reading that never wraps | More than one accent indicator; glowing LEDs |
| `C06` | Cutaway Spec Blueprint | Showing how something is assembled | SVG line diagram with labelled callouts (`A-1`, `B-2`) and a short dimension table below | Busy "cyber" blueprint decoration; use clean 1px strokes |
| `C07` | Tolerance Matrix Plate | Comparing several ratings (thermal, water, noise) | Hairline table with small bar gauges and `tabular-nums`; keeps label/value pairs on mobile, no horizontal scroll | Looping bar animations, invented figures like 99.99% |
| `C08` | Module Bay Cartridge | A module or option the user can toggle | Header with serial, short description, toggle | Toggle hit area under 44×44px; chrome bevels and fake screws |

### Commerce

| ID | Card | Use for | Build notes | Avoid |
| --- | --- | --- | --- | --- |
| `C09` | Edition Numbered Object | Limited-run objects or prints | Object image, edition stamp (`ED. 014 / 050`), material caption, one purchase action (full width on mobile) | Countdown timers, fake strikethrough prices, sale badges |
| `C10` | Material Swatch Selector | Choosing a finish | Large sample plus 4 selectable swatches that update the sample and notes | Swatches under 40px or without a visible focus ring; swatches that only change a flat colour |
| `C11` | Atelier Dossier Tier | Commission or tier pricing | Plain header, price in `tabular-nums`, list of what's included, one action; stacks without truncating items | "Most popular" glowing pills, gradient borders |
| `C12` | Provenance Certificate Slip | Proof of origin, batch or warranty | Paper-like frame with inner rule, maker mark, batch code, verification hash (`overflow-wrap: anywhere`) | Wax seals, gold ribbon clip-art |

### Data

| ID | Card | Use for | Build notes | Avoid |
| --- | --- | --- | --- | --- |
| `C13` | Tabular Benchmark Slip | Real measured results | Right-aligned values, thin proportional bars, a footnote stating test conditions | Missing units or baselines; decorative upward curves |
| `C14` | Chronicle Timeline Strip | Milestones, dates, changelog | Vertical rule with mono dates and short notes, one highlighted current entry | Pulsing dots, zig-zag layouts |
| `C15` | Signal Spark-Bar Ledger | A compact data series | 14-bar SVG; hover/focus/tap shows the exact value, plus min/median/peak | Smoothed gradient area fills that hide the actual values |
| `C16` | Comparative Spec Diff Card | Old vs new, model A vs B | Three columns (parameter / before / after), ratios `1.3fr 1fr 1fr` so it fits at 390px; emphasise only real differences | Red/green badges on every row |

### Interactive

| ID | Card | Use for | Build notes | Avoid |
| --- | --- | --- | --- | --- |
| `C17` | Dual-Layer Curtain Reveal | Before/after comparison | Two layers clipped by a native `<input type="range">` with a thin handle; pointer, touch and Left/Right keys | Pointer-only drag with no keyboard support |
| `C18` | Bento Focal Anchor Tile | The main tile in a 2–3 tile spread | Strong headline, image or light plane, a spec line at the bottom; slightly less padding on mobile | More than one focal tile per spread; 9-tile bento walls |
| `C19` | Tactile Index Drawer Card | Extra specs on demand, without a modal | Card with an "Inspect specs" toggle that expands inline without shifting siblings | `transition: all`; animate opacity, `clip-path` or grid rows instead |
| `C20` | Exhibition Ticket Stub | RSVP, viewing pass, press kit download | Stub with perforation rule, SVG barcode, venue details and RSVP state; the perforation turns horizontal below 480px | Small text rotated sideways on mobile |

---

## 3. Expanding containers `S01`–`S06`

Template: [spatial-containers.html](../templates/spatial-containers.html). Each one expands from the element the user touched, so the motion explains where the new content came from.

| ID | Container | How it moves | Keyboard and a11y | At 390px | Reduced motion |
| --- | --- | --- | --- | --- | --- |
| `S01` | FLIP Card-to-Detail Sheet | FLIP: measure the card, render the sheet, invert with `translate3d` + `scale`, animate to identity (300ms, `cubic-bezier(0.22, 1, 0.36, 1)`); closes back into the same card | `role="dialog" aria-modal="true"`; Escape and backdrop click close; focus returns to the card | Near-full-screen sheet (12px margin), scrollable body, sticky close bar | Short opacity cross-fade, no scaling |
| `S02` | Morphing Floating Dock → Command Palette | Bottom dock morphs into a centred palette with `document.startViewTransition`, FLIP fallback | ⌘K / Ctrl+K toggles; typing filters; arrows move; Enter runs; Escape returns to dock | Dock shrinks to icons + short labels; palette has 12px side margins | Cross-fade, no morph |
| `S03` | Trigger-Origin Popover & Radial Context Menu | Popover anchored to its trigger with `transform-origin` set from it; radial menu of 6 actions kept inside the viewport | Left/Right cycle; Enter/Space activate; Escape or outside click close and restore focus | Menu centre shifts inward so no item is clipped | Instant opacity, no scale |
| `S04` | Clip-Path Architectural Accordion Drawer | `clip-path: inset(0 0 100% 0)` → `inset(0)` together with a `grid-template-rows` reveal | `<button aria-expanded aria-controls>`; Home/End and arrows move between headers | Full-width rows, header hit area ≥ 48px | Instant open, active state kept |
| `S05` | Split-Pane Resizable Inspector Drawer | Draggable divider via Pointer Events (`setPointerCapture`), clamped to 32–74%; double-click resets to 62/38 | `role="separator" tabindex="0" aria-valuenow`; Left/Right step 4%; Home resets | Stacks vertically with buttons to switch proportions | Immediate updates, no easing |
| `S06` | Stacked Card Deck with Kinetic Fan-Out | Four cards stacked with small offsets and rotation, fanning out on toggle or selection | Tab / Left / Right change the front card; Fan out / Stack button with `aria-pressed` | Smaller fan offset so nothing overflows | Opacity and z-order swap, no fan |

---

## 4. Material shaders `M01`–`M06`

Template: [material-shaders.html](../templates/material-shaders.html), with parameter sliders and a snippet generator. Use one only when the concept is genuinely about that material or light; otherwise it is decoration.

| ID | Effect | Built with | What it does | Reduced motion |
| --- | --- | --- | --- | --- |
| `M01` | Fluted Glass Refraction | SVG filter (`feImage` + `feDisplacementMap`) | Vertical reeded-glass distortion over the layer behind it, with thin highlight ribs | Distortion stays; any drift stops |
| `M02` | Cotton Paper / Film Grain | SVG `feTurbulence` + blend modes | Low-opacity noise (about 0.04–0.12) for paper or film texture | Static already; no runtime cost |
| `M03` | Interactive Dot-Matrix Halftone | Canvas 2D | Grid of dots whose size follows a slow field and the pointer | One static frame; redraws only on click or slider change |
| `M04` | Optical Ice Caustics | WebGL2 fragment shader, Canvas 2D fallback | Moving caustic light pattern with slight colour fringing | One fixed frame; animation loop stops |
| `M05` | Conservatory Dappled Sun Shadow | SVG mask + CSS blur/transform | Blurred leaf shadows moving slowly across a warm surface | Shadows hold still |
| `M06` | Risograph Duotone Overprint | SVG halftone pattern + `mix-blend-mode: multiply` | Two ink layers (blue, vermilion) with adjustable misregistration; overlaps darken | Static already; sliders still work |

### Performance rules for live effects

1. **Cap pixel ratio** for canvas and shader backing stores: `Math.min(window.devicePixelRatio || 1, 2)`. Rendering at 3× costs much more and doesn't look sharper.
2. **Pause offscreen.** Every `requestAnimationFrame` loop (`M03`, `M04`) stops when its canvas leaves the viewport (`IntersectionObserver`) and resumes when it returns.
3. **Scope filters.** Apply SVG displacement and turbulence filters to a specific container, never to `body`.
4. **Never show a blank canvas.** Draw the first frame synchronously on mount, and fall back to Canvas 2D if the WebGL2 context is missing or lost, so browsers and screenshot tools never see an empty black box.
5. **Respect reduced motion.** Read `prefers-reduced-motion` on load and listen for `change`. Keep the material look; just stop it moving.

---

## 5. Foreground-occlusion stage

Template: [occlusion-stage.html](../templates/occlusion-stage.html). Prepare cutouts with `scripts/prep_occlusion.mjs` (below).

A cutout subject sits in front of a large headline, partly covering it, and the two move apart on scroll. It works when the concept is about depth, layers or an object in a place. It is a well-known effect, so use it only when it says something about the product.

### Layers

| Layer | z-index | Content | Rules |
| --- | --- | --- | --- |
| Background | 10 | Light, grain, subtle grid or photo | Little or no movement; must not compete with the subject in colour |
| Headline | 20 | One word or short title, very large | Size with `clamp()` so the whole word fits the viewport width with no horizontal overflow |
| Foreground | 30 | Transparent cutout (photo or SVG) placed over the headline | Clean edges; moves faster than the headline on scroll so the word is revealed |
| Chrome and next section | 40 | Slim top bar (≤ 56px), scroll cue, then normal page content | No popups or badge clusters; no scroll-jacking |

### Keep the headline readable

- Cover only a modest part of the headline — roughly a fifth to a third of its height on desktop, less on mobile.
- Never cover the first or last letter, and never more than half of any single letter.
- Test: zoom the screenshot out to about 25%. If you can't read the word at a glance, shrink or move the foreground.

### Scroll sequence

Pin the stage while the scroll progress runs from 0 to 1:

1. **Start:** on the first bit of scroll, the foreground rises and the headline shifts slightly the other way, so the depth is obvious immediately.
2. **Middle:** the foreground clears the headline and a short caption fades in.
3. **End:** the pin releases into normal scrolling with no jump or seam.

See the template for working offsets at desktop and mobile, and for the reduced-motion version (layers fixed in place, no scroll-linked movement).

### Preparing cutouts: `prep_occlusion.mjs`

Uses headless Chrome (Node 22+, no npm dependencies; set `CHROME_PATH` if Chrome isn't found).

```bash
# Subject shot on white
node skills/forma-landing/scripts/prep_occlusion.mjs leaves-raw.png \
  --out leaves-alpha.png --mode white-key --threshold 242 --feather 28 --edge-decontaminate

# Bright subject on black
node skills/forma-landing/scripts/prep_occlusion.mjs xray-raw.png \
  --out xray-alpha.png --mode black-key --threshold 18 --feather 32 --edge-decontaminate

# Analyse an image without writing a PNG
node skills/forma-landing/scripts/prep_occlusion.mjs hero-bg.jpg \
  --mode auto --analyze-only --report report.json
```

| Flag | Meaning |
| --- | --- |
| `--out <file.png>` | Output transparent PNG (required unless `--analyze-only` or `--dry-run`) |
| `--mode white-key\|black-key\|auto` | Backdrop type (default `auto`) |
| `--threshold <0-255>` | Backdrop cutoff (default 242 white-key, 18 black-key) |
| `--feather <0-128>` | Edge softness (default 28) |
| `--edge-decontaminate` | Remove white/black fringe from soft edges |
| `--analyze-only` | Report only; no PNG written |
| `--report <file.json>` | Also write the JSON report to a file |
| `--dry-run` | Validate inputs, resolve defaults, find Chrome, exit |

The JSON report includes coverage ratios, the foreground bounding box, the largest clear rectangle and suggested zones for text and UI, dominant colours, a palette sampled from the image (with contrast ratios against the ground), and a starter CSS snippet. Treat the palette and CSS as a starting point: check contrast yourself, and set parallax by eye rather than using the suggested multiplier.
