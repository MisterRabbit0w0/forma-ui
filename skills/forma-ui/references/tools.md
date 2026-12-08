# Tools & Runtime Reference — Frozen CLI Contracts & Antigravity Acceleration

Forma UI ships five zero-dependency verification, scaffolding, and workflow scripts under `skills/forma-ui/scripts/` (plus companion scripts in [forma-art-landing](../../forma-art-landing/SKILL.md) and [forma-motion](../../forma-motion/SKILL.md)). Every command runs with pure **Node.js >= 22** (native `WebSocket`, native `fetch`, zero `npm install`) and **Python >= 3.9** standard library (zero `pip install`).

---

## 1. Runtime Prerequisites & Browser Discovery

- **Node.js `>= 22.0`** — Required for `inspect_page.mjs`, `chrome_cdp.mjs`, and `init_editorial_stack.mjs`.
- **Python `>= 3.9`** — Required for `build_compare.py`, `scan_tokens.py`, and `curate_assets.py`.
- **Local Chrome / Chromium / Edge / Brave** — Auto-discovered across macOS (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`), Linux, and Windows. Override via environment variable:
  ```bash
  CHROME_PATH="/path/to/chrome" node <skill>/scripts/inspect_page.mjs target.html
  ```
- **Clean Headless Isolation**: `chrome_cdp.mjs` launches Chrome with `--headless=new`, a unique temporary `--user-data-dir`, `--use-mock-keychain`, and `--password-store=basic` (preventing macOS keychain prompts), serves local `.html` files cleanly over an ephemeral Node `http` server so relative assets and ES modules load without `file://` CORS issues, and cleans up temp folders on exit.

---

## 2. `inspect_page.mjs` — Real-Browser Capture, Interaction & Automated Audit

**Script**: [inspect_page.mjs](../scripts/inspect_page.mjs) (backed by [chrome_cdp.mjs](../scripts/chrome_cdp.mjs))

### Frozen CLI Signature
```bash
node <skill>/scripts/inspect_page.mjs <target...> \
  [--root <dir>] \
  [--size desktop,mobile|tablet|WxH] \
  [--out <dir>] \
  [--full] \
  [--selector <css>] \
  [--thumb] \
  [--param <name> --states <a,b>] \
  [--steps "<label>: click .a; fill #x val"] \
  [--frames <n> --interval <ms>] \
  [--mark "1=.a; 2=.b"] \
  [--stitch a.png --label Before --stitch b.png --label After] \
  [--stress-probe] \
  [--dry-run] \
  [--help]
```

### Flag Reference

| Flag | Default / Syntax | Behavior |
| :--- | :--- | :--- |
| `<target...>` | Positional (1+ paths/URLs) | Local `.html` file(s), directory of `.html` files, or `http(s)://` URL(s). Passing `>= 2` targets automatically stitches a side-by-side `sheet.png`! |
| `--root <dir>` | Nearest project root / target dir | Explicit static HTTP server root directory for local HTML targets. Decouples serve root (e.g., `--root .` so nested `.forma-ui/<task>/explore/dir-a.html` or sub-routes resolve shared repo assets) from `--out` (see [workdir.md](workdir.md)). |
| `--size <list>` | `desktop,mobile` | Comma-separated viewports: `desktop` (`1440×900`, dpr 2), `mobile` (`390×844`, dpr 2, `isMobile: true`), `tablet` (`768×1024`), or custom `WxH`. |
| `--out <dir>` | `.forma-ui/shots` | Output directory for PNG screenshots, `report.json`, and stitched sheets (or exact `.png` path in `--stitch` mode). Use task-scoped `.forma-ui/<task-slug>/shots` with self-ignoring `.forma-ui/.gitignore` ([workdir.md](workdir.md)). |
| `--full` | Off | Full scrollable page screenshot (with safe max-height cap and warning if infinite or broken sticky layout detected). |
| `--selector <css>` | Off | Scrolls the matching element into view and captures its clipped bounding rect. |
| `--thumb` | Off | Fast thumbnail capture (`dpr 1`, skips heavy DOM audit). |
| `--param <name>` + `--states <a,b>` | Off | Appends or overrides query parameter `?name=a`, `?name=b` to capture multi-state prototypes cleanly. |
| `--steps "<label>: <cmd1>; <cmd2>"` | Repeatable | Executes scripted interactions and captures each labeled state. Supported commands: `click <sel>`, `fill <sel> <val>`, `type <sel> <val>`, `hover <sel>`, `press <key>`, `wait <ms>`, `scroll <y>`, `waitFor <sel>`. |
| `--frames <n>` + `--interval <ms>` | `--interval 80` | Captures `N` timed frames during/after `--steps` and stitches a labeled timestamped contact-sheet PNG. |
| `--mark "1=<sel>; 2=<sel>"` | Off | Injects non-destructive numbered callout boxes over selectors for screenshot review, then removes them cleanly. |
| `--stitch <imgPath>` + `--label <text>` | Repeatable (standalone) | Stitches existing PNG/JPG/WebP images side-by-side with crisp header labels into `<out>/stitched.png` (or `--out path.png`). |
| `--stress-probe` | Off | Non-destructively injects in-memory stress copy (long unbroken Latin + mixed CJK strings into headings, buttons, and cards) and re-audits overflow, clipping, and overlap without modifying source files. |
| `--dry-run` / `--help` | Off | Prints resolved execution plan without launching Chrome / prints usage help. |

### Automated Audit Schema (`<out>/report.json`)

Every non-`--thumb` run writes `<out>/report.json` and prints a concise stdout summary across seven sections:

1. **`issues`**: Runtime `console.error`, uncaught `pageerror`, failed HTTP requests (`>= 400`), broken images (`img.complete && naturalWidth === 0`), empty `<canvas>` detection.
2. **`geometry`**: Horizontal overflow (`documentElement.scrollWidth > window.innerWidth`), clipped interactive controls outside viewport, sibling/interactive bounding-box overlap & `elementsFromPoint` click-target occlusion, mobile touch targets `< 40px` width or height.
3. **`contrast`**: Resolved background traversal + WCAG 2.1 contrast ratio audit on visible text (`< 4.5:1` normal, `< 3.0:1` large `>= 24px` or `>= 18.66px bold`), micro-fonts (`< 12px`), tight body `line-height < 1.2`, overlong paragraphs (`> 90` chars/line).
4. **`typography`** *(v3.0)*: Inspects `document.fonts` (`loadedFonts`, `failedFonts`, `fontFaceCount`) and computed `fontFamily` on visible hero `h1`/`h2`. Emits non-breaking lint rule `display-font-fallback` **only** when a hero heading declares a custom non-system webfont first that failed to load in `document.fonts` (catching silent degradation to system `Georgia`/`Arial` with zero false positives on intentional system stacks).
5. **`webgl`** *(v3.0)*: Inspects active WebGL/WebGL2 canvases (`canvasCount`, `blankCount`, `errorCount`, `hasBlankOrError`, `version`, `hasProgram`, `contextLost`, `glError`, `shaderLinkFailed`) without mutating 2D canvases.
6. **`lint`** (First- & Second-Order Anti-AI-Slop rendered heuristic audit):
   - Nested card-in-card depth (`>= 2` bordered/elevated layers).
   - Excess fragmented identical bordered/shadowed boxes in first viewport (`>= 4`).
   - Repeated identical colored status pills (`>= 4` same-hue pills).
   - Body/list font-weight inflation (`> 45%` rendered at `font-weight >= 600`).
   - Decorative pastel circular icon badges (`>= 3`).
   - Indigo/violet gradient-clip heading (`background-clip: text` with purple/indigo stops).
   - Gratuitous colored 4px left-border callout boxes (`>= 2`).
   - `display-font-fallback` *(v3.0)*: Hero heading custom display font missing from `document.fonts`.
   - `crude-svg-hero-illustration` *(v3.0 advisory)*: Visible hero inline `<svg>` `>= 260×220px` with `>= 10` geometric shape primitives (`rect/circle/ellipse/polygon/path`) not marked `data-chart="true"` or `aria-label`/`<title>` matching `chart|graph|curve|diagram|telemetry|map|logo|mark`.
7. **`stressFindings`**: Overflow, text clipping, and element collision findings from `--stress-probe`.

### Common Recipes
```bash
# Standard desktop + mobile audit with copy stress test (clean workdir isolation via --root + --out)
node <skill>/scripts/inspect_page.mjs index.html \
  --root . --size desktop,mobile --out .forma-ui/<task-slug>/shots --stress-probe

# Interactive drawer & filter verification + 6-frame motion strip on a nested draft
node <skill>/scripts/inspect_page.mjs .forma-ui/<task-slug>/explore/app.html \
  --root . --size desktop,mobile --out .forma-ui/<task-slug>/shots \
  --steps "open: click [data-open='drawer']; wait 180" \
  --frames 6 --interval 50

# Before/After brownfield visual diff stitch
node <skill>/scripts/inspect_page.mjs \
  --stitch .forma-ui/<task-slug>/shots/before-desktop.png --label "Before" \
  --stitch .forma-ui/<task-slug>/shots/after-desktop.png --label "After" \
  --out .forma-ui/<task-slug>/shots/diff-desktop.png
```

---

## 3. `build_compare.py` — Offline Multi-Direction Comparison Workbench

**Script**: [build_compare.py](../scripts/build_compare.py)

### Frozen CLI Signature
```bash
python3 <skill>/scripts/build_compare.py \
  --out <compare.html> \
  [--title <str>] \
  [--brief <str>] \
  [--baseline <path-or-url>] \
  (--dir <folder> | --candidate '<json>' ...) \
  [--dry-run] \
  [--help]
```

### Inputs & Capabilities
- **`--dir <folder>`**: Auto-discovers `.html`, `.png`, `.jpg`, `.webp` candidates plus optional `meta.json` (`title`, `brief`, `directions[]` with `{ id, name, tagline, northStar, axes: { layout, typography, palette, anchor }, path, notes }`).
- **`--candidate '<json>'`** (repeatable): Inline JSON candidate (`{ id, name, src, northStar, axes, notes }`) when assembling files from different directories.
- **`--baseline <path-or-url>`**: Pins the current production screen first as `00 · Current Baseline` (essential for brownfield comparisons in [brownfield-renovation.md](brownfield-renovation.md)).
- **Self-Contained Portable Output**: Embeds local HTML candidates safely (`srcdoc`) and local images as base64 data URIs — zero CDN links, works completely offline anywhere.
- **Built-In Review Controls**: Compare Grid (2–3 side-by-side scaled frames) & Single Actual-Size Inspector, `1280px` Desktop / `390px` Mobile viewport switcher, keyboard shortcuts (`←`/`→` cycle, `1`/`2`/`3` jump, `c` compare/single, `m` desktop/mobile), **4-Axis Divergence Matrix Drawer** (automatically flags any pair sharing `> 1` identical axis!), and **Select Direction** prompt copy button.

---

## 4. `scan_tokens.py` — Brownfield Stack, Token & Conflict Scanner

**Script**: [scan_tokens.py](../scripts/scan_tokens.py)

### Frozen CLI Signature
```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> \
  [--out-json <path>] \
  [--out-md <path>] \
  [--max-files 500] \
  [--help]
```

### What It Audits
Recursively scans `<project_dir>` (ignoring `node_modules`, `.git`, `dist`, `build`, `.next`, `.venv`, `.forma-ui`):
1. **Stack & Competing UI Libraries**: Reads `package.json` for frameworks (React, Next, Vue, Nuxt, Svelte, Astro) and UI libraries (Tailwind, shadcn/Radix, MUI, Ant Design, Chakra, Mantine, Framer Motion) — flagging duplicate competing libraries.
2. **CSS Custom Properties & Conflicts**: Inventories `--*` definitions across `.css/.scss/.less` and flags tokens defined with *different values* across files.
3. **Tailwind & `@theme` Extraction**: Parses `tailwind.config.{js,ts,cjs,mjs}` and CSS `@theme` blocks for colors, fonts, spacing, and radii.
4. **Cross-Document Rule Conflicts**: Scans `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `.cursorrules`, and `.agents/rules/*.md` for conflicting palette, font, radius, or theme directives.
5. **Hardcoded Drift Hotspots**: Counts off-token hex/rgb/rgba literals and inline `style={{...}}` blocks.
6. **Outputs**: Machine-readable JSON (`--out-json`) plus a structured Markdown report (`--out-md`) containing a ready-to-edit `Recommended DESIGN.md Seed` for [design-system-governance.md](design-system-governance.md).

---

## 5. `curate_assets.py` — Open-License Media Curation & Attribution

**Script**: [curate_assets.py](../scripts/curate_assets.py)

### Frozen CLI Signature
```bash
# Search open-license sources and build an offline contact-sheet.html
python3 <skill>/scripts/curate_assets.py search "<query>" \
  [--kind all|photo|art|texture|science] \
  [--limit 8] \
  [--dir <dir>] \
  [--help]

# Download validated assets and append SOURCES.md attribution
python3 <skill>/scripts/curate_assets.py fetch <ids-or-url> \
  [--dir <dir>] \
  [--note <str>]
```

### Sources, Cache & License Guardrails
- **Built-In Open-License Adapters**: Wikimedia Commons (`W*`), Art Institute of Chicago (`A*`), Met Museum Open Access (`M*`), NASA Images (`N*`), Poly Haven (`P*`).
- **Cache & Contact Sheet**: `search` writes `<dir>/.curate-cache.json` and renders `<dir>/contact-sheet.html` showing thumbnails, short IDs, dimensions, and license badges (`use: "page"` for CC0/PD/CC-BY/CC-BY-SA, `"check"` for manual review, `"reference"` for inspiration only).
- **Verified Fetch**: `fetch` accepts comma-separated cached IDs (e.g. `W1,M2`) or a direct URL, validates non-empty image magic bytes (PNG/JPEG/WebP/GIF/SVG), computes SHA-256 + dimensions, and appends clean attribution rows to `<dir>/SOURCES.md`.

---

## 6. `init_editorial_stack.mjs` — One-Command Real-Stack Editorial Scaffolder

**Script**: [init_editorial_stack.mjs](../scripts/init_editorial_stack.mjs)

### Frozen CLI Signature
```bash
node <skill>/scripts/init_editorial_stack.mjs <target_dir> \
  [--stack standalone-editorial|vite-react-tailwind] \
  [--name <slug>] \
  [--dry-run] \
  [--help]
```

### What It Scaffolds
Turns Forma UI into an instant production engine aligned with the 4-Layer Interlocked Spine ([creative-tech-stack.md](creative-tech-stack.md), [editorial-atmosphere-bible.md](editorial-atmosphere-bible.md)):
- **`--stack standalone-editorial`** *(default)*: Emits modular zero-build `index.html`, `styles.css`, `tokens.css`, `app.js`, `motion.js`, `shader.js`, and canonical `DESIGN.md`.
- **`--stack vite-react-tailwind`**: Emits production `package.json` (Vite + React + Tailwind CSS v4 + GSAP + Lenis), `vite.config.js`, `src/` structure, and canonical `DESIGN.md`.
- **Bundled Authentic Fonts**: Copies all 6 SIL OFL fonts + license from `skills/forma-ui/assets/fonts/` and emits exact `@font-face` declarations (`Instrument Serif`, `Inter`, `JetBrains Mono`).
- **Pre-Wired Optical Tokens**: `tokens.css` pre-wires `--plate-ground`, `--plate-surface`, `--plate-ink`, `--plate-muted-ink`, `--plate-accent`, `--plate-hairline`, `--plate-shadow-tint`, `--ease-editorial`, and `--ease-exit` ready to paste from `prep_occlusion.mjs --analyze-only`.
- **Reusable Motion & Optical Modules**: `motion.js` (GSAP 3 + ScrollTrigger + Lenis clock sync with `gsap.matchMedia()` reduced-motion teardown + `disableLenis` workspace guard + vanilla fallback) and `shader.js` (WebGL2 GLSL 300 es optical light-veil shader with `dpr <= 2`, `IntersectionObserver`/`visibilitychange` pause, static reduced-motion frame, and Canvas 2D fallback).

### Companion Skill Script Pointers
- **Pixel-Sampled Palette Extraction & Feathered Alpha Occlusion**: Run [prep_occlusion.mjs](../../forma-art-landing/scripts/prep_occlusion.mjs) (`--analyze-only` on an L1 photographic backplate, or normal alpha-matting on L3 cutouts) to extract pixel-locked `palette` tokens (`ground`, `surface`, `ink`, `mutedInk`, `accent`, `hairline`, `shadowTint`, and `recommendedTokensCss`).
- **Motion Accident Audit & 13-Frame Reversible Scroll-Film**: Run companion [forma-motion](../../forma-motion/SKILL.md) (`scripts/motion_check.mjs <target> --root <dir> --audit --scroll-film "<selector>" --out .forma-ui/<task-slug>/motion`) for static linting, 12-check runtime accident detection, and reversible scroll-film verification (`--root <dir>` decouples HTTP serve root from `--out` identically to `inspect_page.mjs`; see [workdir.md](workdir.md)).

---

## 7. Antigravity Native Tool Equivalence Map

Prefer Antigravity native primitives when running inside the Antigravity plugin; drop seamlessly to bundled scripts on every other agent host.

| Workflow Task | Antigravity Native Tool | Universal CLI / Host Equivalent | Graceful Degradation (No Browser / Vision) |
| :--- | :--- | :--- | :--- |
| **Generate bespoke art plates / brand imagery** | Native `image-generator` subagent | `curate_assets.py search/fetch` or procedural SVG/Canvas | Procedural SVG / typographic poster / curated local assets |
| **Live interactive exploration & flow testing** | Native `browser` subagent | `inspect_page.mjs --steps ...` | Static code & DOM audit; mark live flow **Unverified** |
| **Deterministic geometry, contrast & anti-slop lint** | Run `inspect_page.mjs` via terminal (`run_command`) — always pair with `browser` subagent | `node <skill>/scripts/inspect_page.mjs --stress-probe` | Run `inspect_page.mjs --dry-run` + static inspection; disclose Chrome unavailable |
| **Blind Visual Review** | `invoke_subagent` (fresh isolated conversation, zero build history) + [blind-visual-reviewer.md](blind-visual-reviewer.md) | Host isolated subagent, or inspect PNGs + `report.json` with honest disclosure | Cannot perform visual review; state **Unverified (no vision/browser)** honestly |
| **Autonomous UX Risk Probing** | `invoke_subagent` (fresh `browser` or isolated subagent) + [ux-risk-prober.md](ux-risk-prober.md) | `inspect_page.mjs --steps --stress-probe` + manual keyboard/state checklist | Static state-matrix audit against [usability-depth.md](usability-depth.md) |
| **3-Direction Interactive Workbench** | `build_compare.py` (works identically everywhere) | `build_compare.py` | Same — pure Python 3.9+ stdlib, zero browser required to generate |
| **Brownfield Token & Doc Conflict Scan** | `scan_tokens.py` (works identically everywhere) | `scan_tokens.py` | Same — pure Python 3.9+ stdlib, zero browser required |
