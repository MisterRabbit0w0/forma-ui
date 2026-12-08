# Persuasion Skeletons — Above-the-Fold Openings & Narrative Pacing

Use this manual **ONLY** for Persuasion, Brand, Launch, Editorial, Exhibition, or Marketing landing pages.
> **Hard Boundary**: Never apply these openings to SaaS workspaces, admin consoles, issue queues, CRMs, or object-led tools — those MUST open directly on live work under a 1-line utility bar ([workspaces-and-dashboards.md](workspaces-and-dashboards.md)).

AI landing pages default reflexively to one tired skeleton: *centered pill eyebrow + centered gradient headline + 2-line subtitle + 2 centered buttons + floating dashboard mockup inside a glowing browser frame*. Ban that reflex. Choose one of the **8 distinct above-the-fold opening skeletons** below based on what the product actually is.

---

## 1. Eight Above-the-Fold Opening Skeletons

### Skeleton 1 — Asymmetric Editorial Split (`asymmetric-editorial-split`)
- **Best For**: Hardware objects, flagship monographs, architecture/design studios, bespoke hospitality, precision software with a strong visual artifact.
- **Desktop `1440×900` Geometry**: Split the viewport asymmetrically (`42% / 58%` or `38% / 62%`), separated by a single structural hairline or pure tonal contrast. The narrower column anchors the thesis, concise body copy, and primary CTA aligned cleanly to one left rail; the wider column carries a full-height edge-bleed photographic plate, material specimen, or sculptural render extending right to the viewport border.
- **Mobile `390×844` Adaptation**: Stack cleanly with the visual plate cropped to `4:3` or `16:10` (either leading above the headline when the object speaks for itself, or locked immediately below the single primary CTA so both headline and media appear inside the first screen).
- **What Breaks It**: Putting both sides inside equal `50/50` padded boxes with rounded shadows — kills architectural tension.

### Skeleton 2 — Full-Bleed Atmospheric Plate with Perimeter Telemetry (`full-bleed-plate-overlay`)
- **Best For**: Industrial/automotive/acoustic launches, spatial computing, film/creative tools, travel/experiential brands with decisive photography or real-time shaders.
- **Desktop `1440×900` Geometry**: Edge-to-edge `100svh` visual plate filling the entire viewport. Keep the center unobstructed; anchor the display headline and single action cleanly in a quiet lower-left or upper-left quadrant over a calibrated tonal scrim (`>= 4.5:1` verified contrast). Place crisp hairline metadata (edition code, acoustic spec, coordinates, or scroll cue) along the opposite perimeter corners.
- **Mobile `390×844` Adaptation**: Switch to a portrait-composed focal crop (`object-position` tuned per subject), lock text cleanly into the bottom third over a subtle bottom-up scrim, and collapse perimeter telemetry to one clean line so nothing crowds the subject.
- **What Breaks It**: Dropping centered white text directly over a busy mid-tone photograph with `< 4.5:1` legibility.

### Skeleton 3 — Typographic Monograph / Swiss Poster (`typographic-swiss-grid`)
- **Best For**: Developer infrastructure, design systems, typography foundries, research labs, financial/editorial publications where authority lives in language and structural precision.
- **Desktop `1440×900` Geometry**: Display typography *is* the visual anchor — oversized headline (`64px–108px` Latin / `44px–72px` CJK, tight tracking, crisp line breaks) spanning a visible 6- or 12-column hairline grid. Pair with a small high-craft specimen inset (live terminal snippet, micro-diagram, or crisp archival photo) pinned to a subordinate grid cell.
- **Mobile `390×844` Adaptation**: Retain the hairline horizontal rules and aggressive display-to-body ratio (`>= 3.2×`); let the headline command the top half cleanly without shrinking it to timid `28px` blog text.
- **What Breaks It**: Weak scale contrast or mixing decorative soft rounded buttons with strict Swiss hairline geometry.

### Skeleton 4 — Foreground-Occlusion Stage (`foreground-occlusion-stage`)
- **Best For**: Iconic physical hardware, flagship consumer/pro launches, sculptural creative products, art-directed seasonal drops.
- **Desktop `1440×900` Geometry**: Three stacked z-planes in one pinned hero viewport: (1) deep atmospheric backdrop/material surface, (2) oversized display wordmark or title spanning edge-to-edge behind the focal object, (3) crisp transparent-edge foreground subject genuinely overlapping and occluding part of the typography before smoothly scrolling/separating into the feature narrative. See runnable template in [forma-art-landing](../../forma-art-landing/SKILL.md).
- **Mobile `390×844` Adaptation**: Preserve the overlap intentionally at smaller scale (e.g., upper display wordmark behind top third of the silhouette) and keep the primary CTA and legible thesis completely clear of the overlapping mask.
- **What Breaks It**: Occluding so much of the headline that key words become unreadable, or failing to test `prefers-reduced-motion` static placement.

### Skeleton 5 — Live Interactive Specimen First (`live-interactive-specimen`)
- **Best For**: Developer tools, audio/visual synthesizers, calculators, compilers, API playgrounds, AI models, interactive SaaS products whose magic is obvious within 5 seconds of direct manipulation.
- **Desktop `1440×900` Geometry**: Compact top thesis band (`<= 28%` of viewport height: sharp 1-line headline + 1-line value claim + compact CTA) opening directly onto a **working interactive specimen** occupying the remaining `72%` above the fold — pre-loaded with realistic domain state and 2–3 instant preset toggles so visitors experience the engine immediately.
- **Mobile `390×844` Adaptation**: Keep the interactive control strip sticky/ergonomic (`>= 44px` hit targets) and preserve at least one live working toggle or live output pane above the fold — never replace it with a static "Available on desktop" notice unless technically impossible.
- **What Breaks It**: Building a fake non-interactive picture of a widget instead of a working specimen, or burying the interactive area below a bloated hero.

### Skeleton 6 — Vertical Index / Archival Ledger Opening (`index-ledger-table`)
- **Best For**: Multi-product catalogs, studio portfolios, API/model directories, architectural archives, precision instrument lineups.
- **Desktop `1440×900` Geometry**: Left `32%` anchored column holds brand identity, concise thesis, and filter/category selector; right `68%` opens directly onto a hairline-ruled numbered specification ledger (`01`, `02`, `03` with real tabular specs, dates, or models). Hovering or selecting a ledger row reveals a crisp contextual plate or specification drawer without leaving the first screen.
- **Mobile `390×844` Adaptation**: Convert the left thesis into a tight compact header followed by single-line expandable ledger rows with crisp right-aligned tabular metadata (`>= 48px` row height).
- **What Breaks It**: Wrapping every ledger row in separate floating cards with margins and drop shadows — kills the crisp index rhythm.

### Skeleton 7 — Horizontal Specimen Strip / Gallery (`horizontal-specimen-strip`)
- **Best For**: Visual collections, craft ateliers, curated marketplaces, photography/editorial showcases, industrial material libraries.
- **Desktop `1440×900` Geometry**: Quiet single-line navigation + restrained left-aligned editorial statement occupying the upper `30%`, opening immediately into an asymmetrical multi-proportion visual strip (e.g., `4:5` portrait plate + `16:10` wide frame + tall typographic caption column) with crisp caption baselines beneath each frame.
- **Mobile `390×844` Adaptation**: Smooth CSS scroll-snap strip (`scroll-snap-type: x mandatory`, peek of next frame visible on the right edge so scrollability is unmistakable without scrollbar clutter) with zero page-level horizontal overflow!
- **What Breaks It**: Making every item an identical square card with centered icon + 3-line blurb, or causing accidental `documentElement` horizontal overflow.

### Skeleton 8 — Authoritative Manifesto / Research Essay (`editorial-manifesto-column`)
- **Best For**: AI research releases, flagship founder launches, technical whitepapers, privacy/security tools, open-source v1.0 announcements.
- **Desktop `1440×900` Geometry**: Generous quiet paper canvas with a clean masthead, edition date, and a single authoritative `60ch–68ch` reading column (centered or deliberately offset to create a clean right-hand margin rail for footnotes, live citations, or compact schematic figures). Zero marketing chrome; trust flows from typographic polish and substance.
- **Mobile `390×844` Adaptation**: Full-width breathable reading column (`20px–24px` horizontal gutters), folding margin annotations cleanly into inline numbered footnotes or crisp bordered asides.
- **What Breaks It**: Overlong prose lines (`> 80ch`), low-contrast gray body text, or inserting stock marketing feature cards halfway down the essay.

---

## 2. Scroll-Driven Narrative Pacing

A great opening fold fails if everything below it collapses into five stacked identical 3-column bento grids. Pace the scroll like a printed monograph or film edit: alternate **scale**, **density**, and **proof modality**.

### The 5-Chapter Narrative Spine

| Chapter | Persuasive Job | Structural Pattern | Anti-Pattern to Ban |
| :--- | :--- | :--- | :--- |
| **Ch. 1 · Visual Authority** | Establish *what this is*, *who it is for*, and its unmistakable taste within 3 seconds. | One of the 8 Skeletons above. | Generic centered hero + 2 buttons + vague tagline. |
| **Ch. 2 · Concrete Proof** | Prove the claim immediately with an undeniable artifact before lecturing. | Interactive mini-demo, crisp annotated real UI specimen, full-bleed material close-up, or live before/after comparison. | Jumping straight into a 6-card "Features" grid full of icons and buzzwords. |
| **Ch. 3 · Mechanism & Craft** | Explain *how* it works in 2–4 asymmetric beats (not uniform boxes). | Sticky narrative column paired with evolving visual plates, crisp architectural specification rows, or alternating asymmetric splits. | Repeating the exact same 3-column card template twice in a row. |
| **Ch. 4 · Depth, Specs & Credibility** | Answer the skeptic's hard questions (latency, compatibility, materials, workflow edge cases, real quotes). | Tabular specification sheet (`tabular-nums`), real customer/engineering case study, or honest architectural breakdown. | Invented vanity stats (`99.99%`, `10M+`), fake avatar quote carousels, or logo soup. |
| **Ch. 5 · High-Conviction Close** | Convert calmly without desperation. | Single clear closing statement, decisive primary action, and a restrained structured footer matching the top grid. | Giant neon CTA banner repeating the hero verbatim + 4 competing popups. |

### Contrast Rhythm Rules
1. **Never stack two identical section grids consecutively.** If Chapter 2 is a full-bleed dark visual plate, make Chapter 3 a quiet high-whitespace asymmetric text + hairline specification table.
2. **Use at most ONE polarity shift per landing page** (e.g., light paper narrative shifting into one dark obsidian technical specification band, then returning cleanly to light). Random dark/light striping every section feels disjointed.
3. **Scroll Motion Restraint**: Use native CSS `animation-timeline: view()` or clean `IntersectionObserver` reveals (see [forma-motion](../../forma-motion/SKILL.md)). **Never hijack native browser scrolling**, never trap users inside nested scroll-jacked frames, and guarantee every section reads at 100% opacity and crisp static composition under `prefers-reduced-motion: reduce`.
4. **Budget Total Page Height**: A focused launch page should land between **4 and 6 purposeful viewport heights** (`~3600px–5400px` on desktop) — dense enough to feel complete, tight enough that no chapter pads vertical space just to look "long".
