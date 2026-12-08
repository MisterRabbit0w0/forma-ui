# Design Direction — Exploring Several Directions

Use this when the user asks for options, when the brand is undefined, or when a redesign is high-stakes enough that committing to the first idea is risky. For a single direction, the concept step in [forma-landing](../../forma-landing/references/concept-and-art-direction.md) (persuasion pages) or the decision card in [fast-path.md](fast-path.md) is enough.

The usual failure of multi-direction work is **the recolour**: three versions of the same layout with different accent colours or light/dark modes. The second failure is **three styles, no concepts**: three different looks, none of which is about the product.

---

## 1. Look at the category first

Before inventing directions in an unfamiliar domain, look at 2–3 real competitors or references (user-supplied, known leaders, or screenshots gathered per [media-and-ideation.md](media-and-ideation.md)). Write three short lists:

- **Keep** — conventions users rely on to orient themselves (a catalogue's search and filters, a pricing table's tier order, an incident tool's status timeline). Every direction keeps these.
- **Avoid** — what everyone in the category does by habit (glowing purple meshes for AI tools, smiling headset people for support software, pastel bento grids for productivity). No direction uses these without a reason.
- **Unclaimed** — ideas that fit this product better than the category habits do. This is where directions come from.

## 2. Different concepts, then different surfaces

Each direction starts from a **different concept source** ([concept-and-art-direction.md](../../forma-landing/references/concept-and-art-direction.md) §2): e.g. one from the product's artifact, one from the user's moment, one from the mechanism. Then specify four surface axes:

| Axis | Examples of genuinely different values | Not a real difference |
| --- | --- | --- |
| **Layout skeleton** | product-is-the-page · one centered object · full-bleed image · type as image · full-width stack · index/catalogue · essay column · split (max one per set) · master–detail (tools) | Swapping the columns of the same split; 3 cards → 4 cards |
| **Typography** | high-contrast serif display + neutral sans · tight grotesk system · monospace-led technical · warm humanist · condensed poster · a single expressive display face | Inter → another neutral sans; weight 700 → 600 |
| **Colour logic** | light paper · cool light · warm dark · cold dark · saturated duotone · single brand colour carrying the page · photograph-derived | Same canvas, different accent hex |
| **Image source** | product UI large · photography · generated atmosphere · typography only · code-drawn data/diagram · 3D/video · illustration | Three dashboard screenshots in three browser frames |

**Rule:** any two directions may share at most one axis. Fill the table before building and check every pair:

```markdown
| Direction | Concept source | Layout | Typography | Colour | Image |
|---|---|---|---|---|---|
| A · Ledger | the artifact (an invoice) | index/catalogue | monospace-led | light paper | typography only |
| B · Night shift | the user's moment (11 pm, deadline) | product-is-the-page | tight grotesk | cold dark | product UI large |
| C · Matching | the mechanism (receipts snapping to lines) | full-width stack | warm humanist | single brand colour | code-drawn diagram |
```

`build_compare.py` shows these axes in `compare.html` and warns when a pair shares more than one.

## 3. Direction card

One per direction, written before building:

```markdown
### Direction A · <short name>
- Concept: <one sentence tying a product truth to the page idea>
- Layout: <skeleton + what the first screen contains, in proportions>
- Type: <families, roles, display/body ratio; CJK partner if needed>
- Colour: <ground, surface, ink, muted, one accent — and where they come from>
- Image: <source and single treatment>
- Signature moment: <the one memorable interaction or image>
- Avoid: <2–3 things this direction must not do>
```

## 4. Avoiding sameness

When one agent writes three directions in a row, the second and third quietly inherit the first one's CSS. Two ways to break that:

- **Isolated ideation.** Give 2–3 fresh subagents (Antigravity: `invoke_subagent` with no history; other hosts: clean-slate sessions) a brief containing only: product, audience, content inventory, the *Keep/Avoid* lists, and one assigned concept source + axis tuple each. They never see each other's work. Collect, check divergence, then compare.
- **Image-first exploration** (persuasion pages with imagery). Generate one key frame per direction, judge composition and light visually, then build the winner in code ([media-and-ideation.md](media-and-ideation.md)).

## 5. Packaging the comparison

Build the candidates as hero-only pages (or the key screen for tools) in one folder with a `meta.json`:

```text
.forma-ui/<task>/directions/
  a-ledger.html
  b-night-shift.html
  c-matching.html
  meta.json
```

```json
{
  "title": "Tally — homepage directions",
  "brief": "Invoicing for freelancers who hate admin. Must say what it is in five seconds.",
  "directions": [
    {
      "id": "A",
      "name": "Ledger",
      "tagline": "The page is an itemised statement",
      "northStar": "Each section is a line item; the total at the bottom is the price",
      "axes": { "layout": "index/catalogue", "typography": "monospace-led", "palette": "light paper", "anchor": "typography only" },
      "path": "a-ledger.html",
      "notes": "Strongest on clarity; least atmospheric."
    }
  ]
}
```

(`northStar` holds the concept sentence; `anchor` holds the image source. The field names are kept for compatibility.)

```bash
python3 <skill>/scripts/build_compare.py --dir .forma-ui/<task>/directions \
  --out .forma-ui/<task>/directions/compare.html

# Redesigns: pin the current page as the baseline
python3 <skill>/scripts/build_compare.py --dir .forma-ui/<task>/directions \
  --baseline .forma-ui/<task>/shots/before--desktop.png --out .forma-ui/<task>/directions/compare.html
```

Check every candidate and the compare page itself before showing the user:

```bash
node <skill>/scripts/inspect_page.mjs .forma-ui/<task>/directions/*.html --size desktop,mobile \
  --out .forma-ui/<task>/directions/shots
```

No console errors, no horizontal overflow, no contrast failures, divergence check passing.

## 6. After the choice

- **One winner:** keep its direction card as the brief, archive the others in the task folder, continue with the full build ([forma-landing](../../forma-landing/SKILL.md) stages 4–8 or [fast-path.md](fast-path.md)).
- **"A's type with B's layout":** don't paste tokens together. Write one new direction card that resolves the combination (polarity, borders, scale), build one coherent screen, and check it like any other.
