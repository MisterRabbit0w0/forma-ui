# Forma UI landing page — handoff

Official static landing page for Forma UI v4.0.0 (`site/`), built with all three skills paired together (`forma-landing` + `forma-ui` + `forma-motion`). Concept: **"A page under review."** Zero third-party runtime dependencies, zero cookies, zero external network requests.

## What's here

- `index.html` — main landing page (readable without JavaScript; progressive enhancement via `app.js`).
- `styles.css` — self-hosted `@font-face` rules, `:root` tokens, layout, responsive breakpoints (`1023px`, `760px`), and `prefers-reduced-motion` overrides.
- `app.js` — analytics hook, clipboard Copy buttons with `Press ⌘C` fallback, interruptible `grid-template-rows` FAQ accordion, stage-to-artefact hover highlight, and synchronous scroll-driven `#review-stage` renderer.
- `404.html` — custom not-found route using the same type, tokens, and `Copy` script (`noindex`).
- `og.png` — `1200 × 630` Open Graph share card (quantized PNG, ~70 KB / 71,289 B), rendered in Chrome.
- `favicon.svg` — vector favicon matching the Forma wordmark glyph.
- `apple-touch-icon.png` — `180 × 180` PNG touch icon (~1.9 KB).
- `robots.txt` and `sitemap.xml` — crawler rules and single-URL sitemap.
- `fonts/` — self-hosted WOFF2 Latin subsets and SIL Open Font License texts:
  - `SchibstedGrotesk-Variable-latin.woff2` (weights 400–900) + `OFL-SchibstedGrotesk.txt`
  - `IBMPlexMono-400-latin.woff2`, `IBMPlexMono-500-latin.woff2` + `OFL-IBMPlexMono.txt`
- `assets/` — WebP images (all `loading="lazy"` below the fold, explicit `width`/`height`):
  - `specimen-top-1600.webp`, `specimen-top-800.webp` — "Before" hero capture of `tests/fixtures/editorial-slop.html`
  - `specimen-lower-1600.webp`, `specimen-lower-800.webp` — "Before" lower band capture
  - `after-top-1600.webp`, `after-top-800.webp` — "After" hero rebuilt as a light civic street index (`lint=[none]`, `ship=[ok]`)
  - `after-lower-1600.webp`, `after-lower-800.webp` — "After" lower ledger band with cited figures
  - `mob-specimen-left.webp`, `mob-specimen-card.webp`, `mob-specimen-lower.webp` — zoomed mobile crops for `< 1024px`
  - `thumb-404-800.webp` — `800 × 500` desktop preview of `404.html`
  - `thumb-dashboard-1200.webp` — `1200 × 620` desktop preview of the dogfooded workspace in `benchmarks/02-saas-workspace/index.html`
  - `thumb-film-1200.webp` — `1200 × 582` 13-frame `--scroll-film "#review-stage"` contact sheet
- `process/` — working design documents written before and during the build:
  - [brief.md](process/brief.md) — intake answers, positioning card, claim and three pillars
  - [copy.md](process/copy.md) — full copy deck and headline candidates
  - [concept.md](process/concept.md) — three concepts, swap test, formula alarm, decision card, wireframe, and motion plan

## Change the words

All visible copy lives in `index.html` (and `404.html`). HTML section comments mark each block:

- `<!-- Header / nav -->` — wordmark, section links, GitHub outbound link
- `<!-- Hero -->` — `<h1>`, subtitle, primary `npx` install bar, self-check token strip
- `<!-- What it catches — signature pinned scroll sequence (desktop >= 1024px) -->` — `#review-stage` pinned comparison sheet, findings legend `1`–`6` + `After`, mobile zoomed cards, and raw `inspect_page.mjs` readout on `editorial-slop.html`
- `<!-- How it works -->` — nine numbered stages (`1.`–`9.`) and three real artefacts (`brief.md` positioning card, `og.png`, `404.html`)
- `<!-- Skills -->` — `forma-landing` (with Stage 4 concept-selection table), `forma-ui` (with Meridian Ops dashboard screenshot), `forma-motion` (with 13-frame scroll-film sheet)
- `<!-- Proof -->` — dark section containing verbatim `inspect_page.mjs` desktop/mobile summary lines and the testimonial placeholder
- `<!-- FAQ — interruptible grid-rows accordion (interaction-patterns.md §7) -->` — five Q&A disclosures
- `<!-- Final CTA -->` — `Any SKILL.md agent` (`npx`) and `Antigravity plugin` (`git clone`) install bars
- `<!-- Footer -->` — project and licence links, privacy and font licence notes

Dynamic stage status labels, `Before`/`After` captions, and the seam label live in `app.js` (`LABELS` and `setCaption`).

## Change colours, type and motion

All design tokens live in `:root` at the top of `styles.css`:

### Colour

| Token | Value | Role |
| --- | --- | --- |
| `--bg` | `#f3f3ef` | Warm paper page ground |
| `--surface` | `#ffffff` | Review sheet, artefact frames, concept table |
| `--well` | `#e7e7e1` | Terminal output, inline code, muted badges, hover rows |
| `--line` | `#d2d2c9` | Structural hairlines and borders |
| `--ink` | `#141613` | Primary text and install bar background |
| `--ink-muted` | `#50554e` | Secondary text (6.6:1 contrast on `--bg`) |
| `--accent` | `#e05a36` | Brand vermilion (from `assets/logo.svg`): redline marks, primary Copy button, focus ring |
| `--accent-ink` | `#ad3d1c` | Accent used as text on light grounds (5.3:1 contrast) |
| `--ok` | `#1b4332` | Pass / rebuilt civic green |
| `--dark` | `#141613` | Dark Proof band background |
| `--dark-raised` | `#20231f` | Dark terminal surface and secondary Copy hover fill |
| `--on-dark` | `#ecebe5` | Primary text on `--dark` |
| `--on-dark-muted` | `#a9ada3` | Secondary text on `--dark` |
| `--accent-on-dark` | `#f2906f` | Links, prompts, and placeholder border on `--dark` |

### Type

| Token | Value | Role |
| --- | --- | --- |
| `--sans` | `"Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif` | Display and body copy |
| `--mono` | `"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace` | CLI commands, rule IDs, verbatim tool output |
| `--t-display` | `clamp(2.65rem, 6.2vw, 5.75rem)` | `h1` size |
| `--t-h2` | `clamp(2rem, 3.4vw, 3.15rem)` | Section heading size |
| `--t-h3` | `1.25rem` | Subsection heading size |
| `--t-body` | `1.0625rem` | Base body size (`1rem` on `<= 760px`) |
| `--t-small` | `0.9375rem` | Navigation, captions, risk notes, list items |

### Space and shape

| Token | Value | Role |
| --- | --- | --- |
| `--gutter` | `24px` | 12-column grid gutter |
| `--pad` | `clamp(20px, 5.5vw, 80px)` | Horizontal container padding (max width `1440px`) |
| `--section` | `clamp(56px, 6.2vw, 84px)` | Vertical section padding (`48px` on `<= 760px`) |
| `--radius` | `4px` | Corner radius for frames, cards, and install bars |

### Motion

| Token | Value | Role |
| --- | --- | --- |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances, opens, hover transitions |
| `--ease-exit` | `cubic-bezier(0.55, 0, 1, 0.45)` | FAQ close exit curve |
| `--dur-fast` | `140ms` | Colour, label swap, highlight |
| `--dur-base` | `240ms` | Accordion open, artefact lift |
| `--dur-slow` | `420ms` | Extended transitions when needed |

## Fonts and licences

- **Schibsted Grotesk** (variable Latin subset, `400–900`, `font-display: swap`, preloaded in `<head>`): SIL Open Font License 1.1 — full text in `fonts/OFL-SchibstedGrotesk.txt`.
- **IBM Plex Mono** (400 and 500 Latin subsets, `font-display: swap`): SIL Open Font License 1.1 — full text in `fonts/OFL-IBMPlexMono.txt`.

## Replace before launch

- [ ] **Testimonial placeholder** (`index.html`, `#proof`, `data-placeholder="testimonial"`): replace the visible `[[...]]` blockquote once a real quote from someone who shipped a page with Forma UI exists.
- [ ] **Canonical domain assumption** — currently set to `https://misterrabbit0w0.github.io/forma-ui/`. Replace in:
  - `index.html`: `<link rel="canonical">`, `og:url`, `og:image`, and JSON-LD `url`
  - `404.html`: `og:image`
  - `robots.txt`: `Sitemap:` line
  - `sitemap.xml`: `<loc>` entry
- [ ] **Analytics snippet slot** (`index.html`, `<head>` comment): optionally paste a privacy-first analytics tag and wire `window.formaTrack(name, label)`.

*(Note: this page has no contact or signup form, so no form backend endpoint is needed.)*

## Privacy and analytics

- **No cookies and no third-party runtime requests.** Fonts, stylesheets, scripts, and images are all served from `site/`. No cookie banner is needed unless a future analytics script sets cookies or collects personal data.
- **Vendor-neutral event hooks:** interactive links and buttons carry `data-track` and `data-track-label` (`cta_click` on Copy buttons, `outbound_click` on GitHub / README / evals / issues / licence / handoff links). `app.js` forwards clicks to `window.formaTrack(name, label)` whenever that function is defined.

## Deploy

The `site/` directory is static and requires no build step.

- **GitHub Pages:** push the repo, open **Settings → Pages**, deploy via GitHub Actions or serve the `/site` directory from `main`. If using a custom domain, add a `CNAME` file in `site/` and swap the assumed `https://misterrabbit0w0.github.io/forma-ui/` URLs listed above.
- **Netlify:**
  ```bash
  npx netlify deploy --dir=site --prod
  ```
- **Cloudflare Pages / Vercel:** point the static output directory to `site` with no build command. If your host supports `_headers`, set `Cache-Control: public, max-age=31536000, immutable` on `/fonts/*` and `/assets/*` once assets are fingerprinted.

## Verification

All checks ran locally against headless Chrome via raw CDP (zero external requests).

### Page & ship audit (`inspect_page.mjs --size desktop,mobile --stress-probe --ship`)

```text
$ node skills/forma-ui/scripts/inspect_page.mjs site/index.html site/404.html --root . --size desktop,mobile --stress-probe --ship --out .forma-ui/site-v4/shots
  [PASS] index (desktop 1440x900): consoleErr=0 | pageErr=0 | httpFail=0 | brokenImg=0 | overflow=0 | overlap=0 | occluded=0 | contrastFail=0 | microFont=0 | fonts=[IBM Plex Mono,Schibsted Grotesk] | lint=[none] | ship=[ok] | stress(overflow=0px,clipped=0,overlap=0)
  [PASS] index (mobile 390x844): consoleErr=0 | pageErr=0 | httpFail=0 | brokenImg=0 | overflow=0 | overlap=0 | occluded=0 | smallTouch=0 | contrastFail=0 | microFont=0 | fonts=[IBM Plex Mono,Schibsted Grotesk] | lint=[none] | ship=[ok] | stress(overflow=0px,clipped=0,overlap=0)
  [PASS] 404 (desktop 1440x900): consoleErr=0 | pageErr=0 | httpFail=0 | brokenImg=0 | overflow=0 | overlap=0 | occluded=0 | contrastFail=0 | microFont=0 | fonts=[IBM Plex Mono,Schibsted Grotesk] | lint=[none] | ship=[ok] | stress(overflow=0px,clipped=0,overlap=0)
  [PASS] 404 (mobile 390x844): consoleErr=0 | pageErr=0 | httpFail=0 | brokenImg=0 | overflow=0 | overlap=0 | occluded=0 | smallTouch=0 | contrastFail=0 | microFont=0 | fonts=[IBM Plex Mono,Schibsted Grotesk] | lint=[none] | ship=[ok] | stress(overflow=0px,clipped=0,overlap=0)
```

- **Transfer weight / local LCP (`report.json`):**
  - `index.html` desktop `1440×900`: `271 KB`, local LCP `212 ms`
  - `index.html` mobile `390×844`: `244 KB`, local LCP `84 ms`
  - `404.html` desktop `1440×900`: `104 KB`, local LCP `60 ms`
  - `404.html` mobile `390×844`: `104 KB`, local LCP `92 ms`

### Runtime motion audit (`motion_check.mjs --audit`)

```text
$ node skills/forma-motion/scripts/motion_check.mjs site/index.html --root . --audit --out .forma-ui/site-v4/motion
  Static findings: 0 error(s), 0 warning(s)
  Reduced motion:  present
  Runtime audit:   0 error(s), 0 warning(s) across 4 triggers / 0 overlays (passed=true)
```

### Scroll-film reversibility (`motion_check.mjs --scroll-film "#review-stage"`)

```text
$ node skills/forma-motion/scripts/motion_check.mjs site/index.html --root . --scroll-film "#review-stage" --out .forma-ui/site-v4/film
  Static findings: 0 error(s), 0 warning(s)
  Reduced motion:  present
  Scroll film:     13 frames (#review-stage, y=505..1765)
  Reversibility:   #7 FWD 50% vs #13 REV 50% -> diffRatio=0 (reversible=true)
```

- Active transitions: **12 / 12** (linear 1:1 scroll-linked wipe across `p ∈ [0.68, 0.98]`; `#7 FWD 50%` vs `#13 REV 50%` `diffRatio=0`, `meanAbsDiff=0`).

### Five-second test (initial v4 build, fresh reviewer)

- **Passed:** correctly identified Forma UI (open-source design skills + Chrome UI checker), audience (developers using Claude Code, Cursor, Codex, Gemini CLI, Antigravity), and primary CTA (`Copy` button).
- **Fixes applied:** replaced `"nothing to npm install"` beneath `npx` with `"zero runtime dependencies"`; changed inline middle-dot tokens on mobile to flex-wrapped `<code>` items.

### Blind visual reviews (fresh, zero-history reviewers)

| Round | Build | Score | Caps | Breakdown (I / M / H / C / R) | Key fixes taken after round |
| --- | --- | --- | --- | --- | --- |
| R1 | Initial static v4 page | **7.5 / 10** | None | 1.7 / 1.3 / 1.6 / 1.5 / 1.4 | Populated real self-check lines; aligned 3×3 stage baselines (`align-content: start`); equalized bottom install bars; fixed mobile middot wrap; widened `forma-motion` 3rd bullet; removed duplicate vermilion GitHub links. |
| R2 | Initial static v4 page | **7.9 / 10** | None | 1.8 / 1.7 / 1.6 / 1.7 / 1.1 | Aligned footer baseline; tuned terminal spacing; kept `forma-ui.git` intact on desktop; outlined secondary `Antigravity plugin` Copy button; trimmed `.skill:last-child` padding; added `1.`–`9.` stage numbers; introduced zoomed mobile crops; trimmed FAQ to 5 items. |
| R3 | Rebuilt 3-skill page | **7.0 / 10** (raw 7.4) | ≤ 7.0 (masked text) | 1.7 / 1.8 / 1.7 / 1.4 / 0.8 | Scoped `line-rise` `clip-path` animation to `>= 761px` so mobile `<h1>` never clips wrapped inline lines; wrapped mobile `.term` CLI blocks (`pre-wrap`); redesigned `og.png` callout with left-margin elbow leader so `"Archive the"` is uncovered; pinned `404.html` `GitHub ↗` right on desktop; snapped progress meter to `100%` on `After`; smoothed `#review-stage` wipe across `[0.68, 0.98]`; moved mobile badges `2` and `6` to `tag-left`; fixed mobile intro wording, orphan captions, and final-CTA Copy heights; replaced duplicate/recursive `Skills` thumbnails with the Stage 4 concept table and `benchmarks/02-saas-workspace/` dashboard. |
| R4 | Rebuilt 3-skill page | **8.5 / 10** | None | 1.8 / 1.8 / 1.6 / 1.7 / 1.6 | Tightened desktop hero padding so `"Archive the living city"` + Finding 1 frame cleanly above the `1440×900` fold; demoted `404.html` `Copy` button to outlined dark style so `Go to the home page` is the sole vermilion CTA; muted badges `1`–`6` in the `After` state; scoped FAQ `:hover` to `@media (hover: hover)`; narrowed Process hover hint to stages 1, 2 and 7; prevented `(lint=[none])` and `forma-motion` orphan splits. |

*(Post-R4 edits were verified with `inspect_page.mjs --ship`, `motion_check.mjs --audit`, and `--scroll-film`; no R5 reviewer was run.)*

## Known limits

- **Local LCP is a floor:** all LCP readings were captured over localhost. Run PageSpeed Insights or Lighthouse on the deployed URL for real 4G numbers.
- **Evaluation protocol not yet run:** `evals/` defines six briefs and a blind rubric, but no comparative run has been published yet.
- **No live user quote yet:** the `#proof` testimonial remains an explicit `[[placeholder]]`.
- **Assumed URL:** `https://misterrabbit0w0.github.io/forma-ui/` must be checked or replaced before launch.
- **Chromium `--full` screenshot ceiling:** at 2× DPR, `inspect_page.mjs --full` wraps past 8,192 CSS px (16,384 physical px) and does not trigger `loading="lazy"`. Use scrolled `--steps` captures when inspecting lower sections visually.
- **Mobile `Copy` and CLI wrapping:** long hyphenated CLI flags can still wrap on narrow `390px` screens so the full output remains readable without horizontal cutoff.

## Changes log

- **2026-12-08 (v4.0 initial build):** Completed stages 1–7 (`brief.md`, `copy.md`, `concept.md`, `index.html`, `404.html`, `og.png`, `favicon.svg`, `apple-touch-icon.png`, self-hosted OFL fonts); ran five-second test and blind reviews R1 (`7.5`) and R2 (`7.9`).
- **2026-12-08 (v4.0 3-skill rebuild):** Rebuilt `site/` with all three skills (`forma-landing` + `forma-ui` + `forma-motion`): added synchronous pinned `240vh` `#review-stage` with before→after wipe to a rebuilt civic street index (`lint=[none]`, `ship=[ok]`), hero line entrance and token ticks, real mid-page artefacts, stacked-label Copy buttons, and interruptible grid-row FAQ accordion.
- **2026-12-08 (R3 fixes):** Resolved R3 (`7.0`, capped) mobile hero clipping, mobile CLI cutoff, `og.png` label overlap, `404.html` desktop header alignment, meter/wipe curve, mobile badges `2` & `6`, and replaced repeated `Skills` thumbnails with the Stage 4 concept table and `Meridian Ops` dashboard.
- **2026-12-08 (R4 polish & handoff):** Passed R4 (`8.5`, no caps); applied hero fold tightening, `404.html` secondary Copy styling, muted `After` badges, sticky touch hover fix, accurate Process hint, and `(lint=[none])` wrap protection; re-verified all three automated checks and wrote `HANDOFF.md`.
