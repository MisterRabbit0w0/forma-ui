# Concept and Art Direction

A style is a set of surface choices: a font, a palette, a texture. A **concept** is an idea that ties those choices to the product, so that the page could only belong to this product. Clients pay for concepts. Styles are free — and these days, models produce the same few styles by default.

---

## 1. What a concept is

One sentence that connects a truth about the product to a structural or visual idea for the page. Examples (all fictional products):

| Product | Concept |
| --- | --- |
| Sleep-tracking ring | *The page gets darker as you scroll, like a bedroom at night; the ring's data is the only light on screen.* |
| Invoicing for freelancers | *The page is set like an itemised statement: each section is a line item, and the total at the bottom is the price.* |
| Code-review bot | *The hero is a pull request. The bot leaves its review comments on the diff as you watch.* |
| Bakery with 36-hour dough | *The page is a timeline of one loaf, from flour at 06:00 on day one to the shop window on day three.* |
| Municipal water utility (annual report) | *Every chart is drawn as a water level against the same glass, so years compare at a glance.* |
| Typeface foundry | *No images at all; the typeface sets the whole page, and visitors can type into any heading.* |

Notice what's missing: none of these starts from a material ("fluted glass", "linen", "darkroom"). Materials and textures can serve a concept; they are not one.

## 2. Where concepts come from

Look in this order:

1. **The product's own artifact.** Its interface, its output, the physical object, the document it produces. Often the best concept is showing the artifact unusually large, unusually close, or actually working.
2. **The user's moment.** When and where do people need this? (Night, a deadline, a kitchen at 6 a.m., a hospital corridor.) Build the page's atmosphere from that moment.
3. **The mechanism.** How does it work? A metaphor taken from the mechanism (layers, flow, matching, sorting) usually beats a metaphor taken from the outcome ("growth", "speed").
4. **The category's visual language — then break one rule on purpose.** Know what every competitor's page looks like; keep the conventions that help orientation; deliberately change one thing with a reason.
5. **The brand's place and history.** A city, a founder's trade, a material the company actually works with.

Write three concepts, even when you will only build one. The first is usually the obvious one.

## 3. Concept tests

- **Swap test:** Could this concept sell the nearest competitor without changes? Then it's a style, not a concept.
- **One-sentence test:** Can you say it in one sentence a client understands?
- **Build test:** Can it be built well with the assets, time and tech available? A concept that needs a 3D product scan you don't have is not a concept for this job.
- **Room test:** Does it leave space for the copy to work? Concepts that fight the headline lose.

## 4. From concept to decisions

Once a concept is chosen, every surface decision should trace back to it. Write these as a short card (part of the 6-line decision card in [fast-path.md](../../forma-ui/references/fast-path.md)):

| Decision | Ask | Reference |
| --- | --- | --- |
| **Skeleton** | Which opening structure expresses the concept? | [page-architecture.md](page-architecture.md) §2 |
| **Type** | Which typeface has the voice of the concept? What's the scale contrast? | [type-pairings.md](../../forma-ui/references/type-pairings.md) |
| **Colour** | Where does the palette come from — the product, the brand, the photograph, the user's moment? One accent, used for action and state. Bold colour is allowed when the concept calls for it. | [visual-language.md](../../forma-ui/references/visual-language.md) §2 |
| **Imagery** | What is the source (below)? What is the single treatment (light, lens, crop, grade)? | §5 |
| **Signature moment** | The one memorable thing. Where is it, and what does it prove? | [page-architecture.md](page-architecture.md) §3 |
| **Motion** | Required. A motion plan from `forma-motion`: what motion means for this concept, the signature sequence, the entrance and interaction layer | [tech-stack.md](tech-stack.md), [forma-motion](../../forma-motion/SKILL.md) |

## 5. Choosing the image source

| Source | Best for | Watch out for |
| --- | --- | --- |
| **Real product UI** (screenshots, live embed) | Software | Show it large enough to read; crop to the part that matters; use real-looking data |
| **Client photography** | Places, people, physical goods | Usually needs re-cropping and colour work; ask for originals |
| **Licensed / open-license photography** | Atmosphere, context | Avoid stock clichés (handshakes, laptops on wooden desks, blue-sky mountains); credit sources (`curate_assets.py`) |
| **Generated images** (`image-generator`) | Bespoke atmosphere, impossible scenes, consistent sets | Never generate fake product shots or fake people as testimonials; keep text out of images |
| **Typography only** | Studios, publications, events, strong voices | Needs excellent type and scale contrast to carry the page |
| **Code-drawn graphics** (Canvas, SVG charts, WebGL) | Data, diagrams, live demos, abstract motion | Don't hand-draw physical products out of SVG primitives — they look like clip art |
| **3D / video** | Hardware, spatial products, motion-heavy brands | Weight and battery cost; always provide a poster frame and a reduced-motion state |

**Consistency rules for any image set:** one light direction, one lens feel, one colour grade, one crop logic. When generating a multi-section set, make the approved hero image the single reference for every later image, instead of chaining each new image off the previous one — chained references drift in colour and style down the page. Vary camera distance between sections (wide, close, overhead) so a long page doesn't repeat the same horizon.

**Production:** generate or crop at final aspect ratios for desktop and mobile separately; export AVIF/WebP with a JPEG fallback when needed; provide `srcset`/`sizes`; keep the LCP image under ~200 KB; set `width`/`height`.

## 6. The formula alarm

These looks were fresh once. Models and design skills now produce them by default, so a client who has seen a few AI-made pages will recognise them instantly. Each is still allowed **if the concept independently leads there** — write down the reason. Otherwise, choose something else.

| Formula | What it looks like |
| --- | --- |
| **Photo plate + split card** | Full-bleed atmospheric photograph, serif headline on the left, a floating dashboard/telemetry card on the right, small mono labels everywhere |
| **The italic word** | A display serif headline with one word set in italic and a different colour |
| **Telemetry dressing** | Uppercase monospace labels, coordinates, version numbers and invented metrics (`LIVE · 51.48° N`, `−39.6%`) used as decoration |
| **Numbered kickers** | `01 · SECTION NAME` above every heading |
| **Gradient SaaS** | Centered pill badge, gradient-clipped headline, two buttons, tilted product screenshot in a glowing frame |
| **Bento** | Every feature in a grid of rounded tiles of unequal size |
| **Dark glow** | Black page, blurred colour orb or mesh gradient behind the hero |
| **The default material worlds** | Victorian glasshouse with monstera leaves; X-ray or cyanotype specimens; liquid amber or honey; sand dunes; fluted/reeded glass; polar ice; letterpress cotton paper |

`inspect_page.mjs` flags several of these mechanically (`default-split-hero`, `italic-accent-headline`, `mono-label-saturation`, `numbered-section-markers`, `kicker-overuse`, `unsourced-stat-row`; see [tools.md](../../forma-ui/references/tools.md)). A clean lint does not prove a concept exists; a dirty one usually proves it doesn't.

## 7. Material and light, when they serve the concept

Photographic atmosphere is a strong tool for brands whose product is physical, place-based, or sensory. When you use it:

- **Choose the material from the product or the user's moment**, not from a list. A ferry company's page might live in wet steel and harbour fog; a paper notebook brand in the actual paper, photographed raking-lit.
- **Compose for the text.** Generate or crop photographs with a genuinely calm zone where the headline sits. If you need a dark gradient over the photo to make text readable, the photo is wrong for that position.
- **Sample the palette from the image.** `prep_occlusion.mjs --analyze-only` extracts ground, surface, ink, muted ink, accent, hairline and shadow tones from a photo, contrast-checked, as ready-to-paste CSS tokens:

  ```bash
  node skills/forma-landing/scripts/prep_occlusion.mjs assets/hero.jpg \
    --analyze-only --report .forma-ui/<task>/palette.json
  ```
- **Seat UI honestly.** If product UI appears over a photograph, show it straight-on and legible; perspective-tilted screenshots blur the type and date the page.

### Foreground layering (optional technique)

A cut-out foreground element (a leaf, a railing, the edge of an object) layered above the headline or product can create real depth. It works when the foreground belongs to the concept; it's a gimmick when it doesn't.

1. Generate or shoot the foreground on a flat white or black background, matching the backdrop's light and lens.
2. Key it to transparent PNG with a feathered, de-haloed edge:
   ```bash
   node skills/forma-landing/scripts/prep_occlusion.mjs assets/fg-raw.png \
     --out assets/fg.png --mode white-key --threshold 242 --feather 24 --edge-decontaminate
   ```
3. Place it with `pointer-events: none` above the content layer. It may cover only non-interactive edges and corners — **never text or controls** — at both 1440px and 390px. Check with `inspect_page.mjs` (`occluded` must be 0).
4. Compress the PNG (or use WebP with alpha). Foreground cut-outs are often the heaviest file on the page.

A runnable reference lives in [templates/occlusion-stage.html](../templates/occlusion-stage.html).

## 8. Several directions

When the user asks for options, or when the brand is undefined, build 2–3 directions that differ on at least three of: skeleton, typeface, colour logic, image source. Package them with `build_compare.py` for side-by-side review. Full procedure: [design-direction.md](../../forma-ui/references/design-direction.md).
