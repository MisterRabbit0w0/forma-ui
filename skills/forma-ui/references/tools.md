# Tools reference

Forma UI ships five scripts in `skills/forma-ui/scripts/` plus companion scripts in `forma-motion` and `forma-landing`. No `npm install` or `pip install` is needed.

- Node.js 22 or newer: `inspect_page.mjs`, `init_editorial_stack.mjs`, and the shared `chrome_cdp.mjs` helper.
- Python 3.9 or newer (standard library only): `build_compare.py`, `scan_tokens.py`, `curate_assets.py`.
- A local Chrome, Chromium, Edge or Brave for anything that renders a page. The binary is discovered automatically; set `CHROME_PATH=/path/to/chrome` to override.

Chrome runs headless with a throwaway profile; local HTML is served over a temporary `http://127.0.0.1` server so relative assets and ES modules load as on a real host. Every script accepts `--help` and `--dry-run` (validate arguments, print a plan, launch nothing).

## inspect_page.mjs: capture and audit

```bash
node <skill>/scripts/inspect_page.mjs <target...> [options]
node <skill>/scripts/inspect_page.mjs --stitch a.png --label Before --stitch b.png --label After --out diff.png
```

Targets are `.html` files, a directory of `.html` files, or `http(s)://` URLs. With two or more targets the script also writes a side-by-side `sheet.png`.

| Flag | What it does |
| :--- | :--- |
| `--size <list>` | `desktop` (1440×900), `mobile` (390×844), `tablet` (768×1024) or `WxH`, comma-separated. Default `desktop,mobile`. |
| `--out <dir>` | Output directory. Default `.forma-ui/shots`. In `--stitch` mode it may be a `.png` path. |
| `--root <dir>` | Static-server root for local files, so nested drafts can load shared repo assets. A non-ancestor root warns and falls back. See [workdir.md](workdir.md). |
| `--full` | Full-page screenshot, capped at 14000px with a warning. |
| `--selector <css>` | Scroll to one element and capture only its box. |
| `--thumb` | Quick capture at dpr 1. Skips the DOM, contrast and lint audit (the ship checks still run). |
| `--param <name>` `--states <a,b>` | Capture once per query-string value, e.g. `?state=empty`, `?state=error`. |
| `--steps "<label>: <cmd>; <cmd>"` | Repeatable interaction script: `click <sel>`, `fill <sel> <val>`, `type <sel> <val>`, `hover <sel>`, `press <key>`, `wait <ms>`, `scroll <y or sel>`, `waitFor <sel>`. |
| `--frames <n>` `--interval <ms>` | Capture n frames (1–60) after the steps or on load, `--interval` apart (default 80ms), and stitch a contact sheet. |
| `--mark "1=<sel>; 2=<sel>"` | Draw numbered boxes over elements for the screenshot, then remove them. |
| `--stitch <img>` `--label <text>` | Stitch existing images side by side without loading a page. |
| `--stress-probe` | Reload with long unbroken Latin and CJK strings swapped into headings, buttons and cards (in memory only) and re-check overflow, clipping and overlap. |
| `--strict` | Exit with code 2 when any critical issue is found. |
| `--ship` | Treat ship-readiness findings as failures: the target is marked FAIL and the exit code is 2. |

### Output

Each capture prints one summary line and adds an entry to `<out>/report.json`:

```text
[PASS] index (desktop 1440x900): consoleErr=0 | pageErr=0 | httpFail=0 | ... | lint=[none] | ship=[missing-og,missing-favicon]
```

Report sections per capture:

- `issues`: console errors, exceptions, failed requests, broken images, empty canvases.
- `geometry`: horizontal overflow, clipped controls, overlapping or covered click targets, touch targets under 40px on mobile.
- `contrast`: WCAG 2.1 failures (4.5:1, or 3:1 for large text), text under 12px, line-height under 1.2, lines over ~90 characters.
- `typography`: loaded and failed fonts, computed family of hero headings.
- `webgl`: blank canvases, lost contexts, GL or shader-link errors.
- `lint` and `ship`: below. `stressFindings`: results of `--stress-probe`.

A capture is FAIL when it has critical issues: console or page errors, failed requests, broken images, horizontal overflow, overlapping or covered controls, or contrast failures. Lint findings never change PASS/FAIL. Ship findings change it only with `--ship`. The exit code is 0 unless `--strict` (critical issues) or `--ship` (ship findings) applies.

### Lint ids

All lint findings are advisory. They point at patterns that make a page look generated; a designer may keep one on purpose.

| Id | Fires when |
| :--- | :--- |
| `nested-card-in-card` | A bordered or shadowed card sits inside another card. |
| `fragmented-first-viewport-cards` | Four or more identical bordered or shadowed boxes in the first viewport. |
| `repeated-status-pills` | Four or more rounded coloured pills share one hue. |
| `body-weight-inflation` | More than 45% of body text is weight 600 or heavier. |
| `pastel-circular-icon-badges` | Three or more round pastel icon backgrounds. |
| `indigo-violet-gradient-heading` | A heading uses `background-clip: text` with indigo or violet stops. |
| `left-border-callout-boxes` | Two or more boxes with a coloured 3–5px left border. |
| `display-font-fallback` | A hero heading names a web font that did not load, so it renders in a fallback. |
| `crude-svg-hero-illustration` | A large hero `<svg>` built from 10+ basic shapes and not labelled as a chart, diagram, map or logo. |
| `kicker-overuse` | Small uppercase tracked labels (≤ 14px, ≤ 48 chars, ≥ 0.06em) sit above 3+ headings, or above half the h2s. On every section an eyebrow repeats instead of ranking. |
| `numbered-section-markers` | 3+ short labels like `01 ·`, `02 —` or a bare `03` (times, dates, decimals ignored). Numbering sections that are not a sequence is borrowed magazine styling. |
| `italic-accent-headline` | An h1/h2 contains an italic word in a different colour or family: the stock one-word headline accent. |
| `mono-label-saturation` | More than 12 uppercase monospace labels in the first two viewport heights (code excluded). Mono caps everywhere signals "technical" without carrying information. |
| `default-split-hero` | First viewport: h1 centred left of 45%, a card (background, border or shadow, ≥ 15% of the viewport) centred right of 55%, over a background image, gradient or media covering ≥ 70%. The photo + left headline + right dashboard card hero. |
| `unsourced-stat-row` | 3+ large (≥ 22px) bare numbers like `98%`, `4.2x`, `120ms` in one row, with no link, `<sup>`, `<cite>`, footnote mark or "source" text in the row or the element after it. Numbers without provenance read as invented. |

Each finding has a count and up to five samples.

### Ship checks

The `ship` section is computed for every capture (including `--thumb`) from the initial load, before `--steps` or `--stress-probe`. Each id maps to `{ failed, ...details }`; `ship.findings` lists failed ids and `ship.ok` is true when there are none.

| Id | Fails when |
| :--- | :--- |
| `missing-title` | No `<title>`, or it is empty. |
| `title-length` | Title is outside 10–70 characters. |
| `missing-description` | `meta name="description"` is missing or shorter than 50 characters. |
| `missing-og` | Any of `og:title`, `og:description`, `og:image` is missing. |
| `missing-twitter-card` | No `twitter:card` meta. |
| `missing-favicon` | No `link rel="icon"` and no `apple-touch-icon`. |
| `missing-lang` | `<html lang>` is empty. |
| `h1-count` | The page does not have exactly one `<h1>`. |
| `img-missing-alt` | An `<img>` has no `alt` attribute (`alt=""` is fine). |
| `img-missing-dimensions` | An `<img>` has no `width`/`height` attributes and no CSS `aspect-ratio` (layout-shift risk). |
| `heavy-image` | Any image is larger than 400 KB. |
| `legacy-image-format` | An image over 150 KB is not WebP or AVIF (SVG is exempt). |
| `page-weight` | All resources on the initial load add up to more than 2.5 MB. |
| `lcp` | Largest Contentful Paint over 2500ms. Always reported; a local load has no network latency, so treat it as a lower bound. |
| `font-display` | An `@font-face` rule lacks `font-display`. Unreadable cross-origin sheets are counted in `uncheckedSheets`. |

Sizes come from Chrome network events, then Resource Timing, then on-disk size for local files. `data:` URIs count as part of their document.

### Recipes

```bash
# Desktop + mobile audit with copy stress
node <skill>/scripts/inspect_page.mjs index.html --root . --out .forma-ui/<task>/shots --stress-probe

# Pre-launch gate: fail on missing metadata, heavy images or slow LCP
node <skill>/scripts/inspect_page.mjs dist/index.html --root dist --size desktop --ship
```

## build_compare.py: side-by-side direction workbench

```bash
python3 <skill>/scripts/build_compare.py --out compare.html \
  (--dir <folder> | --candidate '<json>' ...) [--baseline <path-or-url>] [--title <str>] [--brief <str>] [--dry-run]
```

- `--dir` picks up `.html`, `.png`, `.jpg` and `.webp` files and an optional `meta.json` (`title`, `brief`, `directions[]` with `id`, `name`, `tagline`, `northStar`, `axes {layout, typography, palette, anchor}`, `path`, `notes`).
- `--candidate` is a repeatable JSON object `{id, name, src, northStar, axes, notes}`.
- `--baseline` pins the current page first as "00 · Current Baseline", for brownfield work.

Output is one offline HTML file (HTML via `srcdoc`, images as data URIs) with grid and single views, a desktop/mobile switch, keys ←/→, 1–3, `c`, `m`, and a matrix flagging any two directions that share more than one axis value.

## scan_tokens.py: brownfield scan

```bash
python3 <skill>/scripts/scan_tokens.py <project_dir> [--out-json <path>] [--out-md <path>] [--max-files 500] [--dry-run]
```

Reports framework and UI libraries (flagging competing ones), CSS custom properties with conflicting values, Tailwind and `@theme` values, contradictory rules across `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `README.md`, `.cursorrules` and `.agents/rules/*.md`, and hardcoded colour and inline-style counts. The Markdown report ends with a draft `DESIGN.md`.

## curate_assets.py: open-license media

```bash
python3 <skill>/scripts/curate_assets.py search "<query>" [--kind all|photo|art|texture|science] [--limit 8] [--dir .forma-ui/assets]
python3 <skill>/scripts/curate_assets.py fetch <ids-or-urls...> [--dir <dir>] [--note "<usage>"]
```

`search` queries Wikimedia Commons, the Art Institute of Chicago, the Met, NASA and Poly Haven and writes `contact-sheet.html`. `fetch` downloads cached ids (`W1,A2`) or image URLs, verifies the bytes, records SHA-256 and dimensions, and appends attribution to `SOURCES.md`. Check the license before shipping.

## init_editorial_stack.mjs: project scaffold

```bash
node <skill>/scripts/init_editorial_stack.mjs <target_dir> [--stack standalone-editorial|vite-react-tailwind] [--name <slug>] [--dry-run]
```

- `standalone-editorial` (default) writes `index.html`, `tokens.css`, `styles.css`, `app.js`, `motion.js`, `shader.js` and `DESIGN.md`, with no build step.
- `vite-react-tailwind` writes `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/styles/tokens.css`, `src/lib/motion.js`, `src/lib/shader.js` and `DESIGN.md`.

Both copy the bundled OFL fonts (Instrument Serif, Inter, JetBrains Mono) with `@font-face` rules. `motion.js` respects reduced motion; `shader.js` pauses off-screen and falls back to Canvas 2D. Replace starter tokens and copy with project decisions.

## Companion scripts

- [motion_check.mjs](../../forma-motion/scripts/motion_check.mjs) (`skills/forma-motion/scripts/`): `<target> [--audit] [--scroll-film <sel>] [--action <cmd>] [--timeline <ms>] [--steps] [--frames] [--interval] [--size] [--root] [--out] [--static-only]`. Static motion lint, runtime overlay/scroll checks, and a 13-frame reversible scroll film.
- [prep_occlusion.mjs](../../forma-landing/scripts/prep_occlusion.mjs) (`skills/forma-landing/scripts/`): `<input.png> [--out out.png] [--mode white-key|black-key|auto] [--threshold] [--feather] [--edge-decontaminate] [--analyze-only] [--report path.json]`. Cuts a foreground from a white or black backdrop, or reports clear areas and a sampled palette.

## Without a browser

If Chrome is unavailable, use `--dry-run`, review the markup by hand, and say in the handoff that rendered checks were not run. `build_compare.py` and `scan_tokens.py` never need a browser.
