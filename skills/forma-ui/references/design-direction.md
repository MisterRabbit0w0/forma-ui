# Design Direction — Multi-Direction Exploration & Divergence Governance

Use this manual when the user asks to explore multiple design directions (default **3**), when brand identity is undefined, or when redesigning a flagship surface where committing early risks missing a stronger visual paradigm.

The primary failure mode of AI multi-direction design is **the color-swapped clone**: three near-identical Tailwind templates differing only in light/dark mode or blue/emerald/purple accents. This manual enforces structural divergence before a single line of HTML is written.

---

## 1. Peer Benchmark Dissection (10-Minute Structural Audit)

Before inventing directions for an unfamiliar domain, dissect **2–3 category peers** (from existing user references, known leaders, or curated screenshots via [media-and-ideation.md](media-and-ideation.md)):

| Dissection Dimension | Questions to Answer | How to Use It |
| :--- | :--- | :--- |
| **User Orientation Anchors** | Which controls, labels, or spatial zones do users expect instantly (e.g., search + filter bar in a catalog, timeline + status rail in an incident console)? | **Preserve** these ergonomics across all directions so divergence never harms usability. |
| **Category Visual Clichés** | What does every competitor copy lazily (e.g., dark purple glowing mesh for AI tools, stock smiling headset people for fintech, soft pastel bento cards for productivity)? | **Ban** these clichés explicitly in every North Star card. |
| **Unclaimed Territory** | Which tactile materials, editorial traditions, or spatial metaphors fit the product's actual substance better than its category tropes? | Mine this territory to generate 3 genuinely independent directions. |

---

## 2. The 4-Axis Divergence Gate (Mandatory Pre-Build Check)

Every direction in a multi-direction set MUST be specified across four orthogonal axes.

> **Hard Divergence Rule**: Any two directions in the set may share **AT MOST 1 axis**. If Direction A and Direction B share 2 or more axes, one of them MUST be rebuilt structurally before coding.

### Axis Taxonomy

| Axis | Distinct Archetypes (Pick One per Direction) | What Does NOT Count as Divergence |
| :--- | :--- | :--- |
| **1. Layout Skeleton** | `asymmetric-editorial-split` · `full-bleed-plate-overlay` · `typographic-swiss-grid` · `foreground-occlusion-stage` · `dense-master-detail-rail` · `index-ledger-table` · `floating-canvas-perimeter-hud` · `horizontal-specimen-strip` | Nudging padding, swapping left/right columns of the same hero, or changing 3 cards to 4 cards. |
| **2. Typography Register** | `editorial-high-contrast-serif` (Display Serif + Neutral Sans / Songti) · `swiss-grotesque-system` (Tight Neo-Grotesk + Tabular Sans / Heiti) · `technical-instrument-mono` (Monospace Labels + Crisp Sans) · `humanist-literary` (Warm Humanist Sans + Old-Style Figures) · `condensed-poster-display` (Compressed Display + Clean Body) | Swapping Inter for Plus Jakarta Sans or changing heading weight from 700 to 600. |
| **3. Color Polarity & Temperature** | `warm-paper-light` (ivory/stone ground, charcoal ink, mineral accent) · `cool-architectural-light` (chalk/ice ground, graphite ink, cobalt/slate accent) · `obsidian-warm-dark` (deep lacquer/charcoal ground, warm cream ink, brass/amber accent) · `cold-instrument-dark` (slate-black ground, crisp silver ink, signal cyan/lime accent) · `saturated-print-duotone` (high-chroma editorial ink + tonal paper) | Changing `--accent` from `#4f46e5` to `#059669` on the same white/slate canvas. |
| **4. Visual Anchor** | `editorial-photography-plate` · `tactile-material-surface` (fluted glass / letterpress / anodized aluminum — see [forma-art-landing](../../forma-art-landing/SKILL.md)) · `live-interactive-specimen` (working tool/simulator above the fold) · `architectural-data-ledger` (typographic index/hairline matrix) · `oversized-kinetic-typography` · `sculptural-cutout-occlusion` | Putting three slightly different SaaS dashboard screenshots inside rounded browser mockups. |

### Divergence Audit Matrix (Complete Before Coding)

Fill out this table and verify every pair `(A,B)`, `(A,C)`, `(B,C)` shares `<= 1` axis value:

```markdown
| Direction | 1. Layout Skeleton | 2. Typography Register | 3. Color Polarity/Temp | 4. Visual Anchor |
| :--- | :--- | :--- | :--- | :--- |
| **01 · [Name]** | `asymmetric-editorial-split` | `editorial-high-contrast-serif` | `warm-paper-light` | `tactile-material-surface` |
| **02 · [Name]** | `dense-master-detail-rail` | `technical-instrument-mono` | `obsidian-warm-dark` | `live-interactive-specimen` |
| **03 · [Name]** | `typographic-swiss-grid` | `swiss-grotesque-system` | `cool-architectural-light` | `architectural-data-ledger` |
```

*Pair check*: `(01,02)` shares 0 axes · `(01,03)` shares 0 axes · `(02,03)` shares 0 axes. **PASS.**

`build_compare.py` also renders an interactive **4-Axis Divergence Matrix Drawer** inside `compare.html` and automatically flags any pair sharing `> 1` identical axis tag.

---

## 3. Concrete North Star Card Template

Write one card per direction before building. Every field must specify falsifiable design mechanics — no mood-board poetry.

```markdown
### Direction 01 · <Distinct Studio Name>
- **Tagline**: <Max 10 words capturing the structural stance>
- **Physical / Material North Star**: <Concrete artifact, room, material, or instrument>
- **Axes**:
  - `layout`: <taxonomy tag + exact first-fold composition>
  - `typography`: <taxonomy tag + exact Latin & CJK font stacks, H1/body ratio, tabular/weight rules>
  - `palette`: <taxonomy tag + exact hex tokens: ground, surface-1, ink, muted, hairline, single accent>
  - `anchor`: <taxonomy tag + exact hero/primary visual element>
- **Surface & Border Grammar**: <e.g., 1px solid hairline grid with zero drop shadows and 2px radii; OR soft tonal paper elevation with zero borders>
- **Signature Interaction**: <One functional micro-interaction native to this direction>
- **Explicit Bans**: <2–3 visual patterns strictly forbidden in this direction>
```

---

## 4. Deep Concept Engine (Breaking Single-Prompt Sameness)

When a single agent writes three directions sequentially in one context window, Direction 2 and Direction 3 unconsciously anchor to Direction 1's CSS architecture. Break anchoring with two techniques:

### A. Isolated Ideation Subagents (Recommended for Flagship Work)
1. Prepare a clean **Concept Brief** containing ONLY: product domain, target user task, mandatory content inventory, Peer Benchmark clichés to ban, and ONE assigned 4-Axis constraint tuple per worker.
2. Spawn 3 isolated workers in parallel (in Antigravity, via `invoke_subagent` with fresh context; or sequential clean-slate prompts). Each worker never sees the other two directions' markup or styles.
3. Combine their outputs into one directory and verify divergence across all four axes before stitching into `compare.html`.

### B. Image-First Visual Exploration (High-Craft Brand / Launch Pages)
When typography + CSS geometry alone feels overly utilitarian for a brand/launch page, follow [media-and-ideation.md](media-and-ideation.md): generate 3 distinct editorial key-frame plates first (via Antigravity `image-generator`), critique composition and lighting visually, then translate the winning spatial cadence and palette into crisp coded HTML prototypes.

---

## 5. Building & Packaging the Comparison Workbench

Never ask the user to manually open three separate files or squint at raw HTML snippets. Package all candidates into a single self-contained offline `compare.html` using `build_compare.py` ([tools.md](tools.md)).

### Step 1 — Organize Candidate Folder + `meta.json`

Place each candidate HTML (or image) in a clean directory (e.g., `.forma-ui/explore/`):
```text
.forma-ui/explore/
  dir-01-monograph.html
  dir-02-instrument.html
  dir-03-swiss-ledger.html
  meta.json
```

Write `meta.json` using the exact schema consumed by `build_compare.py`:
```json
{
  "title": "Kestrel Acoustics — Homepage Direction Study",
  "brief": "Flagship launch page for precision studio reference monitors. Must foreground acoustic engineering without consumer-tech neon clichés.",
  "directions": [
    {
      "id": "01",
      "name": "Cotton Monograph",
      "tagline": "Editorial acoustic specimen on 600gsm archival stock",
      "northStar": "Uncoated cotton letterpress specification booklet with vermilion registration rules",
      "axes": {
        "layout": "asymmetric-editorial-split",
        "typography": "editorial-high-contrast-serif",
        "palette": "warm-paper-light",
        "anchor": "tactile-material-surface"
      },
      "path": "dir-01-monograph.html",
      "notes": "Leads with acoustic diaphragm macro plate and frequency-response margin notes."
    }
  ]
}
```

### Step 2 — Compile Self-Contained `compare.html`

```bash
python3 <skill>/scripts/build_compare.py \
  --dir .forma-ui/explore \
  --out .forma-ui/explore/compare.html
```

For **brownfield redesigns**, pin the live baseline first using `--baseline` so every proposed direction is judged honestly against current production:
```bash
python3 <skill>/scripts/build_compare.py \
  --dir .forma-ui/explore \
  --baseline .forma-ui/shots/before-desktop.png \
  --out .forma-ui/explore/compare.html
```

### Step 3 — Verify Every Candidate AND `compare.html` Before Delivery

```bash
# Audit all candidate HTML files and generate a side-by-side sheet.png
node <skill>/scripts/inspect_page.mjs .forma-ui/explore/dir-*.html \
  --size desktop,mobile \
  --out .forma-ui/explore/shots

# Verify the compiled comparison workbench itself renders cleanly
node <skill>/scripts/inspect_page.mjs .forma-ui/explore/compare.html \
  --size desktop,mobile \
  --out .forma-ui/explore/workbench-check
```

Confirm before presenting to the user:
- Zero `console.error`, zero horizontal overflow, and zero WCAG contrast failures on every candidate (desktop `1440` and mobile `390`).
- Zero 4-Axis Divergence Gate violations (`<= 1` shared axis between any pair).
- All interactive controls inside `compare.html` (Compare Grid / Single Inspector, `1280px` / `390px` toggle, Divergence Matrix drawer, Select Direction prompt copy) render cleanly with zero console errors.

---

## 6. Handling User Selection & Hybrid Synthesis

Once the user selects a direction (or pastes the handoff prompt from `compare.html`):
- **Single winner**: Lock its North Star card, archive the unchosen prototypes, and enter Stage 3–5 of [fast-path.md](fast-path.md) (or [prototype-to-code.md](prototype-to-code.md) if migrating into a production codebase).
- **Hybrid request** (*"Direction 01's typography with Direction 02's split inspector"*): Do NOT Frankenstein conflicting tokens together. Write a **new unified North Star card** resolving surface polarity, border grammar, and scale contrast cleanly, rebuild one coherent screen, and verify with `inspect_page.mjs`.
