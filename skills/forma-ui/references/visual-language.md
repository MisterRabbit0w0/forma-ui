# Visual Language — Typography, Surfaces, Rhythm & Anti-Slop Craft

Every interface earns authority through four interlocking systems: optical typography, tonal surface architecture, spatial rhythm, and subtraction of decorative noise. Apply these concrete thresholds on every greenfield and brownfield build.

---

## 1. Optical Type Hierarchy (Latin + CJK Calibration)

### A. Scale Contrast & Role Separation
Flat typography (`14px` body, `16px` card title, `20px` section heading) forces users to hunt for structure and tempts designers into adding pills and boxes to compensate. Create clear optical steps:

| Role | Latin Size Range | CJK Size Range | Line Height (Latin / CJK) | Tracking (`letter-spacing`) | Weight Discipline |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | `48px–96px` (`clamp`) | `36px–68px` (`clamp`) | `0.95–1.08` / `1.12–1.22` | `-0.03em to -0.02em` / `-0.01em to 0` | `400–600` (let size carry weight; avoid chunky `800` unless brutalist poster) |
| **Page / Section H2** | `24px–40px` | `22px–32px` | `1.12–1.22` / `1.25–1.35` | `-0.02em` / `0` | `500–600` |
| **Object / Card Title** | `16px–20px` | `15px–18px` | `1.25–1.35` / `1.38–1.48` | `-0.01em` / `0` | `500–600` |
| **Body Prose** | `15px–17px` (tool UI: `13px–14px`) | `14px–16px` (tool UI: `13px–14px`) | `1.50–1.65` / `1.65–1.80` | `0` / `0.01em` | `400` strictly |
| **Meta / Table / Label** | `12px–13px` (hard floor `12px`) | `12px–13px` (hard floor `12px`) | `1.35–1.45` / `1.45–1.55` | `+0.01em` (uppercase micro: `+0.06em`) / `+0.02em` | `400–500` |

### B. Latin + CJK Optical Pairing Rules
Chinese, Japanese, and Korean ideographs fill nearly 100% of their square em-box and carry higher stroke density than Latin lowercase letters (which rely on x-height and ascenders/descenders). Applying raw Latin defaults to CJK produces cramped walls of dark ink.

1. **Line Height Lift**: Add `+0.15` to `+0.20` to CJK body line-height (`1.68–1.80` vs Latin `1.50–1.60`). Never drop CJK body below `1.55`.
2. **Never Tight-Track CJK Body**: Negative tracking (`-0.02em`) works on oversized Latin grotesques; on CJK body text it fuses adjacent characters into unreadable blocks. Keep CJK body at `0` to `+0.02em`, and reserve `-0.01em` strictly for `>= 40px` CJK display headlines.
3. **Avoid Faux-Bold & Weight Mud**: CJK fonts (`PingFang SC`, `Noto Sans SC`, `Source Han Sans`, `Hiragino Sans`) look noticeably heavier than Latin at `600`/`700`. Prefer `500` (Medium) for CJK headings/buttons and `400` (Regular) for all body and table rows. Never use `font-weight: 800` on `< 24px` CJK.
4. **Mixed CJK + Latin Font Stack Order**: Put the chosen Latin/numeral face **first** in `font-family`, followed by the matched CJK system/web face so Latin letters and numerals render with crisp proportional metrics while CJK glyphs fall through cleanly:
   - *Editorial Serif + Songti*: `"Newsreader", "Instrument Serif", Georgia, "Songti SC", "Noto Serif SC", "Source Han Serif SC", serif`
   - *Swiss / Workspace Sans + Heiti*: `"Neue Haas Grotesk", "IBM Plex Sans", -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif`
   - *Technical Mono + CJK*: `"IBM Plex Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, "PingFang SC", "Noto Sans SC", monospace`
5. **Measure & Wrapping**: Keep Latin prose lines between `55–75ch` (hard ceiling `90ch`, enforced by `inspect_page.mjs`); keep CJK prose between `28–38` full-width characters per line. Never inject ugly forced ASCII spaces between CJK and Latin unless brand style mandates it; when CSS `text-autospace` is unsupported, clean typography relies on matched weights and generous line height rather than awkward spacing hacks.

### C. Tabular Numerals & Weight Restraint
- **Mandatory Tabular Numerals**: Apply `font-variant-numeric: tabular-nums` to every metric, price, timestamp, latency readout, countdown, table column, badge counter, and axis tick. Jumping digits destroy craft instantly.
- **Weight Restraint Ceiling**: At least **60%+** of visible text on any screen must stay at `font-weight: 400`. `inspect_page.mjs` flags screens where `> 45%` of body/list text is rendered at `font-weight >= 600`. When everything is semi-bold, nothing stands out.
- **Anti-Default Type Selection**: Never default reflexively to Inter + Space Grotesk on brand or editorial pages. Select a typographic register that belongs to your Design North Star ([design-direction.md](design-direction.md)).

### D. Bundled Authentic Editorial Fonts (Zero Silent System Fallback)
Declaring `"Instrument Serif", Georgia, serif` without loading real font files causes headless or offline browsers to fall back silently to system `Georgia` or `Times New Roman`, collapsing editorial craft instantly. Load real project fonts or copy the bundled SIL OFL files from `skills/forma-ui/assets/fonts/` ([creative-tech-stack.md](creative-tech-stack.md)):

```css
@font-face {
  font-family: "Instrument Serif";
  src: url("../assets/fonts/InstrumentSerif-Regular.ttf") format("truetype");
  font-weight: 400; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "Instrument Serif";
  src: url("../assets/fonts/InstrumentSerif-Italic.ttf") format("truetype");
  font-weight: 400; font-style: italic; font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("../assets/fonts/Inter-Regular.woff2") format("woff2");
  font-weight: 400; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("../assets/fonts/Inter-Medium.woff2") format("woff2");
  font-weight: 500; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "Inter";
  src: url("../assets/fonts/Inter-SemiBold.woff2") format("woff2");
  font-weight: 600; font-style: normal; font-display: swap;
}
@font-face {
  font-family: "JetBrains Mono";
  src: url("../assets/fonts/JetBrainsMono-Regular.woff2") format("woff2");
  font-weight: 400; font-style: normal; font-display: swap;
}
```

Verify in real Chrome via `document.fonts.ready` that every declared display/UI family reached `status === "loaded"` before shipping.

---

## 2. Surface & Color Architecture

### A. Tonal Layering Over Shadow/Border Spam
Build depth through **2–3 calibrated luminance steps** instead of slapping `border: 1px solid #e5e7eb` and `shadow-lg` onto every box:

| Layer | Light Theme Role | Dark Theme Role | Usage Rule |
| :--- | :--- | :--- | :--- |
| `--bg-ground` | Primary page canvas (e.g., `#F7F6F2` warm stone or `#FAFAFB` chalk) | Primary canvas (`#0E1012` obsidian or `#111317` charcoal — avoid harsh `#000` unless deliberate lacquer gallery) | Holds 70–85% of viewport area. |
| `--bg-surface` | Raised cards, drawers, primary work panels (clean `+2%` to `+4%` lighter, e.g., `#FFFFFF`) | Elevated containers (`+4%` to `+7%` lighter, e.g., `#171A1F`) | Use tonal separation first; add a subtle `1px` hairline (`rgba` at 7–12% opacity) only where boundaries carry functional meaning. |
| `--bg-well` | Recessed inputs, code blocks, table headers, subtle secondary wells (`-3%` to `-5%` darker than ground) | Deep recessed wells or hover fills (`#090B0D` or `#1F242C`) | Creates hierarchy without raising every container into a floating card. |
| `--ink-primary` | Deep charcoal/ink (`#141517`, never washed-out mid-gray) | Warm/crisp off-white (`#EDEEF0`, avoiding pure `#FFFFFF` eye-burn over dark gray) | Primary headings, body text, active icons. |
| `--ink-muted` | Secondary metadata (`>= 4.5:1` contrast against its parent surface!) | Secondary metadata (`>= 4.5:1` against surface!) | Timestamps, units, captions, secondary labels. |
| `--accent` | **One** intentional brand/action hue | **One** slightly desaturated/lifted accent tuned for dark contrast | Primary CTA, active tab/selection, focus ring. Never splash accent across decorative backgrounds. |

### B. Hard Contrast & Semantic Floors
- **WCAG 2.1 Non-Negotiables** (audited automatically by `inspect_page.mjs`):
  - Normal text (`< 24px` regular or `< 18.66px` bold): **`>= 4.5:1`**
  - Large text (`>= 24px` regular or `>= 18.66px` bold): **`>= 3.0:1`**
  - Interactive control borders, input outlines, and `:focus-visible` rings: **`>= 3.0:1`**
- **Semantic Isolation**: Keep destructive/error (`red/vermilion`), warning (`amber/ochre`), and success (`pine/emerald`) hues strictly reserved for genuine operational state — never as decorative rainbow accents on feature lists.
- **No Uncalibrated Scrims**: Any text placed over photography or gradients must sit over a verified low-detail region or subtle directional scrim so the worst-case pixel pair still clears `4.5:1`.

---

## 3. Spatial Rhythm & Container Restraint

1. **Proximity Beats Boxes**: Group related elements by giving them tight internal gaps (`6px–12px`) and generous external separation (`32px–64px` in workspaces; `72px–140px` between landing chapters). If spacing makes ownership unmistakable, delete the enclosing border and card background.
2. **Consistent Base Grid**: Commit to a single modular unit (`4px` micro / `8px` macro). Avoid arbitrary mixed values (`13px`, `19px`, `27px`, `43px`) unless compensating optically for icon baselines.
3. **One Radius Grammar**: Choose a cohesive corner language matching your North Star:
   - *Architectural / Technical / Editorial*: `0px–4px` crisp corners.
   - *Tactile Instrument / Modern Workspace*: `6px–10px` controlled radii (and nested inner radius = `outerRadius - padding` so concentric curves never pinch!).
   - Never apply `rounded-2xl` / `rounded-3xl` indiscriminately to tables, alerts, inputs, and buttons alike.
4. **Hairline Alignment Discipline**: Align text baselines and left edges along invisible vertical rails across the viewport. When a heading, subtitle, and list share one crisp left axis, the layout feels expensive even with zero color.

---

## 4. Iconography Discipline

- **Single Stroke Family**: Use one consistent geometric weight (`stroke-width: 1.5` at `16px–20px`, `1.75` at `24px`), `currentColor`, `aria-hidden="true"` when paired with text, and explicit `aria-label` on icon-only buttons.
- **Zero Emoji as UI Chrome**: Never drop `🚀`, `✨`, `⚡`, `🔥`, `💡`, or `🎯` into headings, tabs, buttons, or feature cards.
- **Zero Hand-Drawn Blob SVGs or Flat SVG Physical Products**: Reserve `<svg>` strictly for icons, crisp geometric brand marks, registration hairlines, and genuine technical schematics/charts. NEVER hand-draw watches, speakers, cameras, bottles, rooms, or botanicals out of flat inline `<svg>` shapes — use real studio photography (`image-generator` / `curate_assets.py`) or WebGL2/Three.js ([creative-tech-stack.md](creative-tech-stack.md), [media-and-ideation.md](media-and-ideation.md)).
- **Kill Icon Tiles**: A `16px` crisp icon aligned cleanly next to a title reads sharper than trapping it inside a `44px` pastel circle or tinted squircle.

---

## 5. Anti-AI-Slop Subtraction Checklist

Before marking any screen complete, audit against every tell below. Items tagged **`[Auto-Lint]`** are caught directly by `inspect_page.mjs` in `report.json -> lint`.

| # | AI-Slop Tell | Why It Fails | Studio-Grade Replacement |
| :--- | :--- | :--- | :--- |
| 1 | **Eyebrow pill spam** (`rounded-full` tinted uppercase badge above every heading) | Adds visual stutter and announces "template" instantly. | Plain uppercase tracked micro-label (`11–12px`, `+0.08em`, muted ink, zero box) — and use it sparingly, not above every block. |
| 2 | **Indigo→violet / cyan→purple gradient-clip headlines** `[Auto-Lint]` | The single loudest cliché of unedited AI landing pages. | High-contrast solid ink on a calibrated ground, or genuine optical typography scale contrast. |
| 3 | **Nested cards-in-cards** (`>= 2` bordered/shadowed container depth) `[Auto-Lint]` | Fragments scan paths, wastes viewport width, and traps borders inside borders. | One outer container maximum; organize internal sections with whitespace, hairline rules (`1px`), or recessed tonal wells. |
| 4 | **Fragmented card grids in first fold** (`>= 4` identical bordered boxes) `[Auto-Lint]` | Turns every problem into a monotonous wall of mini-tiles. | Continuous editorial layout, asymmetric primary/secondary hierarchy, or clean scannable list/table rows. |
| 5 | **Repeated identical status pills** (`>= 4` same-hue pills in one view) `[Auto-Lint]` | Destroys signal-to-noise ratio when everything shouts the same colored pill. | Reserve filled tint badges for *exceptions/alerts*; render nominal states (`Active`, `Synced`, `Normal`) as quiet text or crisp `6px` flat indicator dots. |
| 6 | **Pastel circular/squircle icon tiles** (`>= 3` tinted icon wrappers) `[Auto-Lint]` | Filler decoration compensating for weak copy and layout. | Bare crisp `18px` `currentColor` icon, clean typographic index, or delete the icon altogether if the heading is self-explanatory. |
| 7 | **Gratuitous 4px colored left-border callouts** (`>= 2` accent stripe boxes) `[Auto-Lint]` | Reads like pasted Markdown documentation blocks, not designed UI. | Subtle tonal background well or clean `1px` top hairline with clear inline heading. |
| 8 | **Body/list weight inflation** (`> 45%` body/list at `font-weight >= 600`) `[Auto-Lint]` | Visual shouting; blurs hierarchy between labels and values. | Keep body, descriptions, and table cells at `400`; reserve `500–600` strictly for anchor titles and key primary values. |
| 9 | **Glowing / pulsing status dots** on static labels | Fake urgency and distracting compositor churn. | Flat crisp indicator strictly for live telemetry streams; static metadata gets zero glow or pulse animation. |
| 10 | **Invented KPI stat walls** (`99.99% · 10x Faster · 50k+ Teams`) & AI voice (*"Not just X — it's Y"*, *"Elevate / Supercharge / Seamlessly"*) | Destroys credibility with domain experts immediately. | Show real product specs, verifiable numbers from the prompt, or concrete domain workflows in plain, active verbs. |
| 11 | **Atmospheric purple blur blobs & overused glassmorphism** | Muddy contrast, GPU waste, zero connection to product substance. | Deliberate directional lighting, tactile material grain, or crisp opaque surfaces ([forma-art-landing](../../forma-art-landing/SKILL.md)). |
| 12 | **Decorative `01 / 02 / 03` markers with no real sequence** | Visual filler masquerading as Swiss design. | Use indices only for true ordered steps, catalog entries, or ledger rows with aligned tabular columns. |

### The Second-Order Anti-Slop Law (Beyond Sterile Wireframes)

Eliminating the 12 first-order tells above (purple gradients, emoji bullets, pill spam, nested cards) is **only Step 1**. If you delete decoration and stop at bare monochrome CSS boxes, system serif fallbacks, and flat inline `<svg>` product diagrams, you have merely traded **2024 Loud AI Slop** for **2026 Sterile Developer Wireframe Slop** — still unmistakably mediocre and failing the **$2,000 Studio Editorial Taste Gate**.

| Second-Order Failure | Why It Still Looks Amateur | Studio-Grade Cure ([creative-tech-stack.md](creative-tech-stack.md)) |
| :--- | :--- | :--- |
| **Sterile monochrome boxes in a vacuum** | Zero atmosphere, zero light direction, zero physical temperature; reads like an unstyled wireframe. | Seat the restrained live software UI inside a tactile physical plate with pixel-sampled color harmony (`prep_occlusion.mjs --analyze-only`), directional ambient-occlusion shadows, and generous editorial air ("画册风 / 氛围感"). |
| **Crude inline `<svg>` physical products** | Flat SVG watches, speakers, bottles, or leaves break realism immediately. | Use real studio photography (`image-generator` / CC0 plates), feathered-alpha foreground occlusion, or WebGL2/Three.js optical stages. |
| **Silent system `Georgia` / `Arial` fallback** | Broken/missing `@font-face` files strip display headlines of editorial authority. | Bundle and load real OFL fonts from `skills/forma-ui/assets/fonts/` (or project fonts) and verify via `document.fonts`. |
| **Static CSS cards pretending to be dynamic software** | Dead rectangles with fake numbers feel like a slide deck, not a product. | Embed a working High-DPI Canvas 2D / live interactive control specimen with real computed state and reversible GSAP+ScrollTrigger+Lenis choreography where narrative scroll applies. |
