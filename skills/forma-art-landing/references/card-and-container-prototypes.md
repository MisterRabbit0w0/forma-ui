# Card, Container, Shader & Occlusion Stage Prototypes

A studio selection guide paired 1:1 with the four runnable offline templates in `../templates/`. Every prototype exists to solve a concrete editorial, hardware, commerce, or spatial choreographic problem — never to fill empty whitespace with decorative boxes.

---

## 0. The Anti-Card Discipline: When NOT to Use Cards at All

Defaulting to rounded bordered boxes around every paragraph or feature list is the fastest way to make a brand landing page look generated. Before reaching for a card, test whether **continuous editorial flow** communicates better:

| Content Pattern | Skip Cards — Use Instead | Use a Bounded Card Only When |
| --- | --- | --- |
| 3–4 core brand principles or philosophy statements | Open editorial columns divided by `1px` top hairlines and generous vertical rhythm | Each item is an interactive artifact with independent state or click-through action |
| Technical specifications or acoustic measurements | Full-width hairline ledger table with right-aligned tabular numerals | Comparing discrete hardware modules (`C05`, `C07`, `C08`) that belong in a catalog |
| Editorial essays, studio manifesto, founder notes | Continuous monograph column + marginalia footnote rail on the page canvas | Excerpting multiple distinct issues/chapters in an archive shelf (`C01`, `C02`) |
| Testimonials or press quotes | Single typographic pull-quote anchored by a hairline rule and source index | Presenting an archival provenance record (`C12`) alongside verifiable metadata |

**Hard Structural Bans:**
- **Zero cards nested inside cards.** If a gallery displays card prototypes, place them directly on an unboxed stage separated by clean hairlines — never a bordered frame wrapping another bordered card.
- **Zero uniform 3-column pastel-icon card walls.** Never pair generic rounded icons in pastel circles above 2-line AI boilerplate.
- **Zero arbitrary radius mixing.** Match corner radii strictly to your visual anchor (`0px` for `cast-concrete` / `cotton-letterpress`, `2px–6px` for `fluted-glass` / `anodized-instrument`, controlled `8px–12px` only where tactile hardware bevels justify it).

---

## 1. Catalog of 20 Coded Card Archetypes (`C01`–`C20`)

Live interactive showcase + copyable HTML/CSS snippets: [../templates/card-gallery.html](../templates/card-gallery.html)

### Editorial (`C01`–`C04`)

| ID | Archetype | Purpose | Structural Anatomy | Responsive (1440 -> 390) | Anti-Slop Guardrail |
| --- | --- | --- | --- | --- | --- |
| `C01` | **Monograph Cover Plate** | Feature flagship issues, exhibitions, or case-study essays | Folio header (`NO. 04 · AUTUMN`) + full-bleed procedural plate + quiet serif title & margin caption | Aspect ratio holds `16:10`; footer collapses neatly without truncating title | Zero floating corner pills stamped over the artwork |
| `C02` | **Split-Datum Essay Excerpt** | Editorial narrative highlight with strong typographic authority | Asymmetric 34/66 hairline split: vertical metadata rail on left, large editorial excerpt + source line on right | Stacks cleanly at `<= 520px` with a horizontal `1px` hairline divider | No thick `4px` colored left border callout stripe |
| `C03` | **Contact-Sheet Film Frame** | Showcase photography, hardware tests, or darkroom editions | Darkroom matte surround, crisp `35A` edge code & exposure telemetry strip, high-contrast framed plate | Frame border thins subtly on `390px` so image stays wide and legible | Never draw fake torn perforations or retro camera shutter stickers |
| `C04` | **Marginalia Footnote Folio** | Technical storytelling where prose needs verifiable annotations | Primary copy column paired with anchored `[01]`/`[02]` technical footnotes along a quiet side rail | Side rail flows cleanly below prose as compact numbered notes | Keep footnote indices >= `12px` mono; never hide critical facts in tiny gray text |

### Hardware / Spec (`C05`–`C08`)

| ID | Archetype | Purpose | Structural Anatomy | Responsive (1440 -> 390) | Anti-Slop Guardrail |
| --- | --- | --- | --- | --- | --- |
| `C05` | **Anodized Instrument Readout** | Highlight precision acoustic, optical, or physical tolerances | Bead-blasted faceplate, engraved SVG micrometer caliper tick bar, tabular numeric reading, single functional signal mark | Caliper SVG scales via `viewBox` cleanly; numeric reading never wraps awkwardly | One signal accent indicator max — zero neon LED glow shadows |
| `C06` | **Cutaway Spec Blueprint** | Explain physical assembly, optics, or internal architecture | Orthographic technical SVG diagram with leader-line coordinates (`A-1`, `B-2`) + compact 3-row dimension table | Diagram fills full width above stacked 2-column spec rows | Use crisp `1px` vector strokes, never noisy fake cyberpunk blueprints |
| `C07` | **Tolerance Matrix Plate** | Compare multi-axis engineering ratings (thermal, acoustic, ingress) | Dense hairline specification ledger paired with calibrated hairline bar gauges (`tabular-nums`) | Keeps 2-column label/value integrity; never triggers horizontal scroll | Zero animated looping bars or invented `99.99%` marketing fluff |
| `C08` | **Module Bay Cartridge** | Interactive hardware module or configuration block | Machined cartridge header with alignment notches, serial stamp, brief description, crisp tactile mechanical toggle | Toggle maintains `>= 44x44px` effective touch area on mobile | Never add fake chrome bevel gradients or noisy skeuomorphic screws |

### Commerce / Atelier (`C09`–`C12`)

| ID | Archetype | Purpose | Structural Anatomy | Responsive (1440 -> 390) | Anti-Slop Guardrail |
| --- | --- | --- | --- | --- | --- |
| `C09` | **Edition Numbered Object** | Present limited-run physical objects, prints, or flagship devices | Plinth plate showcasing object silhouette, `ED. 014 / 050` stamp, material caption, single restrained acquisition action | Single clean vertical rhythm with full-width tactile CTA on `390px` | Zero red countdown timers, strikethrough fake discounts, or loud sale badges |
| `C10` | **Material Swatch Selector** | Let users inspect tactile surface finishes live inline | Live finish specimen plate + 4 selectable tactile material chips (Travertine, Brass, Smoked Oak, Obsidian) updating code & finish notes | Swatch chips remain `>= 40px` tap targets with explicit focus ring | Show real tactile tonal/texture change — never just random neon color dots |
| `C11` | **Atelier Dossier Tier** | Bespoke commission, studio retainer, or hardware edition pricing | Quiet monograph header, clear investment figure (`tabular-nums`), hairline deliverable ledger, direct action link | Stacks cleanly with zero truncated scope items | Ban glowing "MOST POPULAR" floating pills and gradient border frames |
| `C12` | **Provenance Certificate Slip** | Build trust via archival authenticity, batch origin, or warranty | Warm cotton-stock archival frame with debossed inner hairline, maker mark, serial batch code, and verification hash | Hash wraps cleanly with `overflow-wrap: anywhere` on narrow viewports | Never imitate cheesy wax seals or fake gold ribbon clipart |

### Data / Ledger (`C13`–`C16`)

| ID | Archetype | Purpose | Structural Anatomy | Responsive (1440 -> 390) | Anti-Slop Guardrail |
| --- | --- | --- | --- | --- | --- |
| `C13` | **Tabular Benchmark Slip** | Present real measured performance deltas cleanly | Right-aligned tabular values, proportional `2px` hairline delta bars, explicit test-condition footnote | Maintains column alignment cleanly on `390px` via flexible bar track | Always cite units and baseline conditions; never draw fake upward hockey sticks |
| `C14` | **Chronicle Timeline Strip** | Production milestones, exhibition dates, or changelog editions | Compact left vertical hairline spine with monospace dates, concise milestone notes, single highlighted current node | Single-column natural flow with generous spacing between entries | No giant glowing pulsing dots or zigzag timeline clutter |
| `C15` | **Signal Spark-Bar Ledger** | Display compact frequency response, acoustic curve, or cadence data | Interactive 14-bar SVG sparkline with pointer/focus hover readout showing exact channel value + min/median/peak summary | All 14 bars scale proportionally via `viewBox`; touch tap selects bar cleanly | Zero smoothed gradient area fills hiding actual discrete measurements |
| `C16` | **Comparative Spec Diff Card** | Contrast Gen I vs Gen II or Model A vs Model B transparently | Crisp 3-column hairline matrix (Parameter / Prior / Current) emphasizing only meaningful measured deltas | Compact column ratios (`1.3fr 1fr 1fr`) prevent wrapping or overflow at `390px` | No green/red traffic-light badge spam on every single row |

### Interactive / Spatial (`C17`–`C20`)

| ID | Archetype | Purpose | Structural Anatomy | Responsive (1440 -> 390) | Anti-Slop Guardrail |
| --- | --- | --- | --- | --- | --- |
| `C17` | **Dual-Layer Curtain Reveal** | Compare raw substrate vs coated finish, or ungraded vs optical output | Layered procedural SVG stage clipped by interactive `<input type="range">` + crisp vertical hairline handle | Full pointer drag + touch + keyboard Left/Right support cleanly at `390px` | Never ship pointer-only drag handles without native range keyboard accessibility |
| `C18` | **Bento Focal Anchor Tile** | Primary asymmetric hero tile inside a restrained 2–3 piece spread | Strong typographic anchor + atmospheric directional optical plane + pinned bottom hairline spec line | Reduces internal padding slightly on mobile while preserving clear visual center | Use at most ONE focal anchor per spread — ban cluttered 9-tile rainbow bento walls |
| `C19` | **Tactile Index Drawer Card** | Progressive disclosure of deep technical specs without modal clutter | Clean resting card with interactive `Inspect Specs` toggle expanding a hardware-accelerated smooth reveal drawer | Opens cleanly inline with zero sibling clipping or horizontal jump | Animate via compositor opacity/clip-path/grid rows — never sluggish `transition: all` |
| `C20` | **Exhibition Ticket Stub** | Event RSVP, private studio viewing pass, or downloadable press kit | Perforated vertical/horizontal hairline stub with crisp procedural SVG barcode, venue coordinates, and interactive RSVP state | Perforated stub rotates to clean horizontal tear line below `480px` | Keep typography crisp and legible — never rotate small body text sideways on mobile |

---

## 2. Catalog of 6 Spatial Expansion Containers (`S01`–`S06`)

Live interactive demos: [../templates/spatial-containers.html](../templates/spatial-containers.html)

| ID | Container | Spatial Physics & Origin Contract | Keyboard & A11y Contract | Mobile 390px Behavior | Reduced-Motion Behavior |
| --- | --- | --- | --- | --- | --- |
| `S01` | **FLIP Card-to-Detail Sheet** | Measures origin card `getBoundingClientRect()` (First), renders target monograph sheet (Last), applies inverted `translate3d + scale` (Invert), and animates smoothly to identity (`300ms`, `cubic-bezier(0.22, 1, 0.36, 1)`). Reverse FLIPs smoothly back to the exact origin card. | `Escape` closes and restores focus to exact triggering card; backdrop click closes; dialog carries `role="dialog" aria-modal="true"`. | Expands cleanly to full-bleed inset sheet (`12px` margin) with scrollable inner body and sticky close bar. | Instant / `120ms` opacity cross-fade with zero spatial scaling travel. |
| `S02` | **Morphing Floating Dock -> Command Palette** | Bottom-pinned architectural dock morphs geometry seamlessly into a centered command palette using `document.startViewTransition` where supported (with automatic FLIP transform fallback). | Global `⌘K` / `Ctrl+K` toggles palette; live query filter; `ArrowUp`/`ArrowDown` moves selection; `Enter` executes; `Escape` morphs back to dock. | Dock compacts to icon+short-label bar fitting within `366px`; palette docks cleanly with `12px` horizontal margin. | Cross-fade swap between dock and palette without morph travel. |
| `S03` | **Trigger-Origin Popover & Radial Context Menu** | Popover anchors strictly to its trigger edge and sets `transform-origin` from the trigger vector; radial menu arranges 6 studio actions along an equal-radius polar ring clamped strictly inside viewport bounds. | `ArrowLeft`/`ArrowRight` cycles radial segments; `Enter`/`Space` activates; `Escape` or outside click dismisses and restores trigger focus. | Viewport boundary clamping automatically shifts radial center inward so zero petals clip past `390px` edges. | Instant opacity appear (`90ms`) with zero scale bloom. |
| `S04` | **Clip-Path Architectural Accordion Drawer** | Opens chapters via hardware-accelerated `clip-path: inset(0 0 100% 0)` -> `inset(0 0 0% 0)` synced with CSS grid-template-rows reveal and a crisp directional active hairline. | Native `<button aria-expanded aria-controls>` triggers; `Home`/`End` and arrow keys navigate chapter headers cleanly. | Full-width rows with `>= 48px` header hit area and clean internal wrapping. | Instant reveal with active hairline state preserved. |
| `S05` | **Split-Pane Resizable Inspector Drawer** | Tactile hairline divider adjusts canvas vs material inspector split ratio continuously via Pointer Events (`setPointerCapture`) with clamped min/max thresholds (`32%–74%`). Double-click resets to `62/38`. | Divider carries `role="separator" tabindex="0" aria-valuenow`; `ArrowLeft`/`ArrowRight` shifts split by `4%`; `Home` resets default. | Automatically adapts to clean stacked upper/lower split with dedicated Inspector/Canvas view proportion buttons so zero content squeezes below `320px`. | Immediate ratio updates without spring inertia. |
| `S06` | **Stacked Card Deck with Kinetic Fan-Out** | 4 numbered monograph plates rest in a tight architectural stack (`translate3d` + `rotate`) and fan out cleanly into an inspectable spread when toggled or when any plate is selected to front. | `Tab` / `ArrowLeft` / `ArrowRight` cycles active foreground plate; explicit `Fan Out / Stack` button (`aria-pressed`). | Reduces horizontal spread offset on `390px` so fanned cards remain strictly within viewport bounds (`0px` overflow). | Clean opacity/z-order front swap without rotational fan sweep. |

---

## 3. Catalog of 6 Optical & Material Shaders (`M01`–`M06`)

Live interactive optical lab with parameter sliders & live snippet generator: [../templates/material-shaders.html](../templates/material-shaders.html)

| ID | Primitive | Engine | Optical Mechanism | Best Paired Visual Anchor | Reduced-Motion Static Fallback |
| --- | --- | --- | --- | --- | --- |
| `M01` | **Fluted Glass Refraction** | SVG Filter (`feImage` + `feDisplacementMap`) | Procedural vertical sinusoidal reed displacement map refracting underlying architectural composition horizontally while overlaying crisp 1px specular flute ribs. | `fluted-glass` | Static refraction remains crisp; any slow backdrop drift pauses immediately. |
| `M02` | **Cotton Paper / Film Grain** | SVG `feTurbulence` + CSS blend modes | Multi-octave fractal noise composited at controlled low opacity (`0.04–0.12`) with warm cotton fiber or cool silver-gelatin blend modes. | `cotton-letterpress`, `darkroom-plate`, `indigo-washi` | Inherently static — zero runtime CPU/GPU animation cost. |
| `M03` | **Interactive Dot-Matrix Halftone** | Canvas 2D | Spatial grid of modulated ink circles whose radii respond to a calm underlying harmonic field + live pointer proximity lens. | `anodized-instrument`, `cast-concrete` | Renders a single balanced static field frame; updates only on explicit pointer click/slider change. |
| `M04` | **Optical Ice Caustics** | WebGL2 Fragment Shader (+ auto Canvas 2D fallback) | Multi-octave domain-warped sine/interference caustic light network with subtle glacial chromatic fringe, gracefully falling back to procedural Canvas 2D if WebGL2 is unavailable. | `optical-ice`, `fluted-glass` | Renders one crisp frozen high-contrast caustic frame (`t = 1.6s`) and halts `requestAnimationFrame`. |
| `M05` | **Conservatory Dappled Sun Shadow** | Layered SVG Mask + CSS Blur/Transform | Directional warm limestone plane illuminated beneath softly blurred botanical leaf silhouettes swaying gently on a slow composite transform loop. | `conservatory-linen`, `terracotta-monolith` | Freezes canopy silhouettes cleanly at an optimal oblique golden-hour angle. |
| `M06` | **Risograph Duotone Overprint** | SVG Halftone Pattern + CSS `mix-blend-mode: multiply` | Independent Federal Blue + Vermilion spot-ink plates offset by controllable mechanical registration X/Y shifts, producing genuine dark multiply overprint intersections. | `riso-duotone`, `infrared-botanical` | Inherently static; registration sliders remain immediately responsive. |

### GPU, FPS & Performance Budget Rules

1. **DPR Cap:** Never multiply live shader/Canvas2D backing stores above `Math.min(window.devicePixelRatio || 1, 2)` — `3x` Retina full-bleed fragment shaders waste 2.25× fill rate with zero visible sharpness gain.
2. **Offscreen Pause (`IntersectionObserver`):** Every `requestAnimationFrame` loop (`M03`, `M04`) MUST pause immediately when its canvas exits the viewport (`entry.isIntersecting === false`) and resume seamlessly when scrolled back into view.
3. **Bounded Filter Regions:** Keep SVG `feDisplacementMap` and `feTurbulence` scoped to explicit hero or specimen containers (never apply live animated SVG filters to `document.body`).
4. **Zero Blank Canvas Guarantee:** Always draw frame 0 synchronously on mount AND catch WebGL2 context loss / software-renderer null contexts with an immediate Canvas 2D fallback so real browsers and automated verifiers never encounter an empty black rectangle.
5. **`prefers-reduced-motion: reduce` Parity:** Check `window.matchMedia('(prefers-reduced-motion: reduce)')` on boot and subscribe to `change` events. Never remove the tactile material aesthetic — simply lock temporal motion to a refined static composition.

---

## 4. Foreground-Occlusion Stage Handoff Specification

Live runnable demonstration: [../templates/occlusion-stage.html](../templates/occlusion-stage.html)

### Layer Stack Contract

| Layer | Z-Index | Role | Motion & Constraint Rule |
| --- | --- | --- | --- |
| `L1` Atmospheric Backdrop | `10` | Studio light cone, subtle mineral/silver grain, drafting grid coordinates | Minimal parallax (`0–4%` vertical drift); never competes chromatically with subject |
| `L2` Monumental Display Headline | `20` | Full-span primary wordmark or single-word architectural title | Strict `clamp(...)` sizing so 100% of letters fit comfortably inside viewport width with `0px` horizontal overflow; drifts slowly downward/upward during scroll |
| `L3` Sculptural Foreground Subject | `30` | Clean transparent cutout image or crisp multi-plane procedural SVG object positioned directly *over* `L2` | Must sit transparently over `L2` with crisp silhouette edges; lifts at a faster parallax rate (`1.35x` relative to `L2`) to cleanly expose the headline and subtitle during scroll |
| `L4` Editorial Chrome & Narrative Handoff | `40` | Minimal 1-line top bar (`<= 56px`), bottom scroll progress cue, subsequent editorial monograph flow | Zero blocking popups or stacked badge clutter; hands off cleanly without scroll-jacking native momentum |

### Occlusion Legibility Law
- **Target occlusion ratio:** `18%` to `32%` of the display headline's central vertical area on desktop (`1440px`), tapering to `12%` to `22%` on mobile (`390px`).
- **Protected characters:** Never occlude the **first** or **last** letter of the hero display word, and never cover more than half of any single letter's defining counter/stem. If you squint at `25%` zoom and cannot instantly read the word in `< 0.4s`, shrink or reposition `L3`.

### Normalized Scroll Choreography Curve (`p = 0.00 -> 1.00`)
- **`0.00 -> 0.35` (Lock & Depth Reveal):** Foreground object (`L3`) rises subtly (`0 -> -28px`) while headline (`L2`) shifts gently (`0 -> +18px`), immediately proving physical depth separation on the very first scroll flick.
- **`0.35 -> 0.72` (Clearance & Subtitle Emergence):** Foreground clears the lower baseline (`-28px -> -72px`), allowing the secondary specification caption (`OPTICAL PRECISION · EDITION 04`) to fade cleanly into unobstructed view (`opacity: 0 -> 1`).
- **`0.72 -> 1.00` (Monograph Handoff):** Pinned sticky stage releases smoothly into normal document scroll, transitioning directly into continuous asymmetric editorial sections and interactive hardware specifications with zero abrupt seam or layout jump.
