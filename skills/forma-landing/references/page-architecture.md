# Page Architecture

A landing page is an argument told in sections. Each section has one job, and the order is the order in which a skeptical visitor's questions arrive: *What is it? Does it work? How? For me? What does it cost? Why trust you? What now?*

Plan the sections as a wireframe table before you write CSS. The table is the contract between the copy deck ([positioning-and-copy.md](positioning-and-copy.md)) and the build.

---

## 1. Section menu

Pick from this menu; don't use all of it. A focused launch page usually needs 6–9 sections and 4–7 desktop viewport heights.

| Section | Its job | Use when | Common failure |
| --- | --- | --- | --- |
| **Hero** | Say what it is, for whom, and the one action. Show the product or the idea. | Always | Headline that could sell anything; product shown as a tiny unreadable screenshot |
| **Proof strip** | Borrow trust immediately | Only with real, permitted logos/press/numbers | Fake or generic logo soup |
| **Demonstration** | Show the product doing the main thing | Almost always — the most persuasive section after the hero | A screenshot carousel nobody clicks |
| **Before / after** | Make the change visible | The value is a transformation (time, quality, mess → order) | Strawman "before" that insults the visitor |
| **How it works** | Remove the fear that it's complicated | The mechanism is non-obvious | Three icon cards titled "Connect / Configure / Profit" |
| **Feature depth** | Answer "does it do X?" for the evaluator | Complex products, technical buyers | A 6-card grid of icons and buzzwords |
| **For whom / use cases** | Let visitors find themselves | Several distinct audiences | Personas with stock photos |
| **Testimonials / case** | Someone like me succeeded | Real quotes exist | Anonymous carousel; invented quotes |
| **Comparison** | Answer "why not the alternative?" honestly | Visitors arrive comparing | Table where you win every row |
| **Pricing** | Remove the biggest unknown | Self-serve products | Hidden pricing with "Contact us" on every tier |
| **FAQ** | Answer the remaining objections | Always useful; place before the final CTA | Questions nobody asks ("Why is X so great?") |
| **Final CTA** | Convert the convinced | Always | Repeats the hero verbatim; giant gradient banner |
| **Footer** | Navigation, legal, contact, trust | Always | A thin black strip with only a copyright line |

The footer is a real section. A good one carries: product links, company/contact, legal (privacy, terms, imprint where required), status/changelog if software, social, and a final small restatement of what the product is. It sits on the same grid as the rest of the page.

## 2. Opening skeletons

Decide the hero's structure **before** writing hero copy; otherwise the copy will default to *headline + paragraph + two buttons* and the layout will default to a left/right split. Sketch the hero as 3–5 boxes: what each is, how much of the viewport it takes, where reading starts.

| Skeleton | What the first screen is | Fits |
| --- | --- | --- |
| **Product is the page** | The working product (or real output) fills the screen; headline and nav sit on or around it | Tools whose value is visible in 5 seconds: editors, generators, dev tools |
| **One object, centered** | A single object, image or sentence with large surrounding space | Hardware, consumer goods, books, a single strong statement |
| **Full-bleed image with text in its quiet zone** | One photograph or film still fills the screen; text sits where the image is calm | Places, hospitality, travel, physical products with great photography |
| **Type as image** | Very large type is the visual; it may crop at the edges | Studios, publications, events, brands with a strong voice |
| **Full-width stack** | A wide headline across the page, content directly below | Content-led launches, research, announcements |
| **Index / catalogue** | The first screen is a list or grid of the actual items | Portfolios, shops, directories, archives |
| **Essay column** | A masthead and a single readable column | Manifestos, research releases, founder letters |
| **Split** | Text one side, visual the other | Models default to this. Use at most once per set of directions, and only when the visual side carries a real protagonist (a large, legible product close-up or an image that crosses the edge) — never a shrunken full-page screenshot or a decorative dashboard card |

Mobile is designed, not shrunk: decide what the first mobile screen shows (often the visual first, then headline and CTA within the first screen), and re-crop images for portrait.

## 3. Rhythm

- **No two adjacent sections share a structure.** If Demonstration is a full-width product stage, How-it-works should not also be a full-width stage.
- **Vary density, scale and medium.** Alternate dense with sparse, large with small, image with type, interactive with static.
- **Vary section heights.** A page where every section is exactly one viewport tall reads like a slide deck.
- **One signature sequence + supporting motion layer.** Pick a single place for a memorable scroll-driven or interactive sequence (the only scroll-pinned part on the page), paired with a supporting motion layer of entrances and micro-interactions that share one motion system (`forma-motion`). Two pinned sequences compete; five are noise.
- **Visual density.** Each section shows something (the product, real output, an image, a diagram, or an artefact); no more than two text-only sections in a row.
- **Colour polarity.** Either one deliberate shift (light page, one dark section) or a deliberate, regular alternation. Random light/dark striping looks unplanned.
- **Labels budget.** At most two small eyebrow labels on the whole page, and only where they add information the heading doesn't. Section numbers (`01`, `02`) only for a real sequence — steps the visitor follows, or a catalogue.
- **Headings carry the argument.** Read only the section headings top to bottom; they should tell the story on their own.

## 4. Wireframe table

Write this inline (or in `.forma-ui/<task>/wireframe.md`) before building:

```markdown
| # | Section | Job | Layout | Content / proof | Motion |
|---|---------|-----|--------|-----------------|--------|
| 1 | Hero | Say what it is | Product is the page: live CLI output fills 70% | H1 + sub + install command | Output types in once on load |
| 2 | Demonstration | Show the main job | Full-width before/after slider | Real screenshots from sample app | Slider drag only |
| 3 | How it works | It's not complicated | 3 numbered steps (real sequence) | Commands + config snippet | None |
| 4 | Testimonial | Someone like me | One large quote, name + role | [[needs real quote]] | None |
| 5 | Pricing | Remove the unknown | Two tiers side by side | Real prices from user | Annual toggle |
| 6 | FAQ | Objections | Two-column list | 6 questions from objection map | Disclosure |
| 7 | Final CTA | Convert | Centered statement + command | Restated claim | None |
| 8 | Footer | Navigate, trust | 4 columns + legal row | Real links; legal placeholders flagged | None |
```

Every row states its motion (entrance / interaction / sequence / none, with reason).

## 5. Length and order checks

- Can a visitor who reads only the hero and the final CTA understand the offer? They should.
- Is the strongest proof above the halfway point? Move it up if not.
- Does every pillar of the message house have a section, and every section a pillar?
- Is anything repeated? Two sections making the same claim with different visuals is one section too many.
- On a 390px phone, is the page still under ~12 screens? If not, cut or collapse (FAQ disclosure, horizontally scrollable logo row, shorter feature depth).
