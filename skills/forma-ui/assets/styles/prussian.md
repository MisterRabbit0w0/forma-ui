# Prussian Watercolor Specimen (`prussian.css`)

**Editorial Watercolor Specimen × Swiss Poster** (纸本水彩标本 × 瑞士海报极简).

Opt-in style reference distilled from real production SVG poster builds. Never treat this as a default house style. Use it only when a new project wants this tone or the user asks for it.

The tension of this style comes from pairing strict Swiss typographic order with handmade Prussian-blue watercolor washes and dip-pen linework. No card borders, no drop shadows, and no multi-hue palettes.

---

## 1. Six design principles

1. **Asymmetric poster grid, single visual anchor.**
   Drop card grids, boxed containers, and tinted backgrounds. Place text on the left and one borderless main graphic on the right, tied together by one hidden vertical alignment axis. Keep generous empty ground around the anchor. Use at most one thin full-width horizontal divider per screen, drawn as a slightly trembling hand-inked stroke rather than a rigid straight rule.
2. **Scale contrast instead of heavy bold weight.**
   Set the display title large (`54px` on poster plates, `3.5×` to `5×` body on web heroes) at light weight `300`. Pair it with small, wide-tracked monospace labels to get roughly a `5:1` size contrast. Cap body prose width at `50–55ch`.
3. **Three-voice sans and mono typography.**
   - **Display:** `Raleway` weight `300`, with lining numerals enabled (`font-variant-numeric: lining-nums; font-feature-settings: "lnum" 1;`) and slight negative tracking (`-0.008em`). Pair with a light/regular CJK sans partner (`PingFang SC`, `Noto Sans SC`).
   - **Body:** `DM Sans` weight `400`, relaxed proportions without Inter/Roboto stiffness. Lead `17px`, body `15.5px`.
   - **Notes and metrics:** `Fragment Mono` weight `400`, cool and legible. Metrics at `21px` (`-0.4px` tracking), legends `11.5px`, micro labels `10–10.5px` on compact print/SVG plates (`letter-spacing: 0.09em–0.15em`). On responsive web pages, keep UI/meta labels at `12px` minimum so small screens stay legible.
4. **Single-pigment Prussian blue ramp and 4-tier neutral ink.**
   Sample every accent from the main watercolor artwork: four stops of Prussian blue plus four neutral ink grays. Keep even the lightest micro label (`--ink-4`) at `>= 4.5:1` contrast against `#ffffff`, `#0d1117`, and `#22272e`. Artwork uses true-alpha transparency so it floats directly on light, dark, and dimmed surfaces with zero seams.
5. **Hand-inked data visualization.**
   Do not drop rigid flat rectangles next to hand-painted artwork. Render dividers, bars, sparklines, and legend dots with organic paths and wet-paper watercolor filters. The style owns the colors (`--pigment-1..4`, `--wash`); the drawing code lives in the style-agnostic primitive [../primitives/ink-wash.js](../primitives/ink-wash.js).
6. **Copy restraint.**
   Cut pseudo-numbering (`01 / 02`), vertical pipe dividers, redundant explanations, and repeated words. Keep contact links and actions minimal and quiet outside the main visual frame.

---

## 2. Design tokens (`prussian.css`)

| Role | CSS token | Light (`#ffffff`) | Dark (`#0d1117` / `#22272e`) | Notes |
| --- | --- | --- | --- | --- |
| Ground | `--bg` | `#ffffff` | `#0d1117` (`--bg-dimmed: #22272e`) | Borderless canvas |
| Neutral ink 1–4 | `--ink-1`..`--ink-4` | `#151b23` / `#323c47` / `#535d68` / `#65707c` | `#edf2f7` / `#c2ccd8` / `#98a3b0` / `#838f9d` | `--ink-4` holds `>= 4.5:1` AA on `#ffffff`, `#0d1117`, and `#22272e` (`build.py` `#818d9b` lifted +2 RGB for Dimmed AA) |
| Hairline rules | `--line-1` / `--line-2` | `#cbd5df` / `#e4ebf1` | `#2c3643` / `#1d242f` | Hand-ruled horizontal divider |
| Prussian ramp 1–4 | `--pigment-1`..`--pigment-4` | `#2c4e70` -> `#6489ab` -> `#a3bdd3` -> `#dbe5ee` | `#92bede` -> `#527aa0` -> `#2e4660` -> `#1d2838` | Shared by artwork and charts |
| Wash envelope | `--wash` / `--wash-opacity` | `#4c78a0` (`0.22`) | `#5c88b2` (`0.25`) | Soft chart envelope and ambient wash |
| Type scale | `--f-display` / `--f-body` / `--f-mono` | Display `54px` (`300`), Lead `17px`, Body `15.5px` | Metric `21px`, Legend `13` / `11.5px`, Micro `10–10.5px` | `>= 12px` micro floor on web UI |

---

## 3. Separation from primitives

- **This style owns:** the Prussian-blue ramp, ink gray scale, light/dark polarity, Raleway 300 / DM Sans 400 / Fragment Mono 400 font stacks, frameless zero-shadow grammar, and editorial specimen composition.
- **Primitives own:** motion curves and springs ([physics.js](../primitives/physics.js), [motion.css](../primitives/motion.css)), procedural watercolor and dip-pen SVG paths ([ink-wash.js](../primitives/ink-wash.js)), and optional optical materials ([glass.css](../primitives/glass.css), [fluted-glass.css](../primitives/fluted-glass.css), [grain.css](../primitives/grain.css)).

Pair `prussian.css` with `ink-wash.js` by passing `var(--pigment-1)` through `var(--pigment-4)` and `var(--line-1)` into `renderWatercolorBar()`, `handRuledLinePath()`, and `dipPenStemPath()`.

---

## 4. Reusable prompt templates

### Web page or component brief

> 采用「纸本水彩标本 × 瑞士海报极简」风格（引用 `assets/styles/prussian.css`）：无外框、无卡片阴影、左文右图非对称留白构图，全屏只保留一个视觉锚点。字体用 Raleway 300（主标题，开启 `lnum` 等高数字）+ DM Sans 400（正文，行宽控制在 50–55ch）+ Fragment Mono 400（宽字距注记与数据，保持 AA 对比度）。配色只用四阶中性墨灰加普鲁士蓝单色阶（Light `#2c4e70` -> `#dbe5ee` / Dark `#92bede` -> `#1d2838`）。分割线与数据图表配合 `assets/primitives/ink-wash.js` 用手绘沾水笔线条和三层水彩晕染绘制，不用生硬直角条、彩虹色、伪序号或装饰废话。

### Matching spot illustration prompt

> Minimalist hand-drawn editorial spot illustration on a pure solid background (`#FFFFFF` for light / `#0D1117` for dark, then alpha-cutout) with generous borderless margins: a loose, organically hand-brushed circular Prussian/slate-blue watercolor wash overlaid with fine, slightly imperfect dip-pen ink lines (dark indigo on white / silver-cream on dark), airy negative space, subtle wet-edge pigment texture, no CGI glow, no frames, no text.
