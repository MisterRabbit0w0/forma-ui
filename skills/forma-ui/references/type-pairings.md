# Typefaces and Pairings

Typeface is the fastest way for a page to sound like someone. It's also where AI-made pages are most alike: the same five families, in the same roles. Choose type from the concept and the voice, then check it renders.

All families below are free to use commercially. Most are SIL Open Font License (OFL) and available from Google Fonts; exceptions are marked. Always confirm the licence of whatever you ship, and prefer fonts the client already owns.

---

## 1. Choose by voice

| Voice | Display / headings | Text | Mono (if needed) | Typical use |
| --- | --- | --- | --- | --- |
| **Neutral, precise** | Geist, Inter Tight, IBM Plex Sans | Inter, Geist, IBM Plex Sans | Geist Mono, IBM Plex Mono | Developer tools, infrastructure, B2B software |
| **Warm, approachable** | Fraunces (soft settings), Bricolage Grotesque | DM Sans, Manrope | DM Mono | Consumer apps, health, education, food |
| **Editorial, literary** | Newsreader Display, Gloock, DM Serif Display | Newsreader, Source Serif 4, Literata | — | Publications, culture, research, premium goods |
| **Classical, refined** | EB Garamond, Libre Caslon Display, Bodoni Moda | EB Garamond, Libre Caslon Text, Spectral | — | Fashion, hospitality, books, heritage brands |
| **Technical, engineered** | Martian Mono, IBM Plex Sans Condensed, Archivo (narrow widths) | IBM Plex Sans, Public Sans | IBM Plex Mono, JetBrains Mono, Commit Mono | Hardware, data, scientific tools |
| **Loud, poster** | Big Shoulders Display, Anton, Archivo (expanded/black), Unbounded | Archivo, Work Sans | — | Events, music, sport, campaigns |
| **Characterful sans** | Schibsted Grotesk, Familjen Grotesk, Instrument Sans, Hanken Grotesk | the same family | — | Studios, agencies, consumer brands that want a voice without a serif |
| **Crafted, handmade** | Young Serif, Besley, Fraunces (high "wonk"/soft) | Literata, Source Serif 4 | — | Makers, bakeries, ceramics, local businesses |

How to use the table: pick the voice from the concept, choose **one** family from the display column, and pair it with a text face that is quieter than it. Same-family systems (one family, several weights and sizes) are often the strongest choice for tools.

## 2. Pairing rules

- **Two families maximum**, plus a mono only if the content has code or tabular data. One family is often better.
- **Contrast of role, not of mood.** Pair a distinctive display face with a calm text face. Two distinctive faces fight.
- **Match x-height and stroke weight at text sizes** so mixed lines don't look patched.
- **Scale does the work.** For persuasion pages, a display-to-body ratio of roughly 3.5–6× gives a clear hierarchy; tools use much tighter ratios.
- **Set the headline by hand.** Check every line break at 1440 and 390; break on meaning, avoid one-word last lines (`text-wrap: balance` helps but doesn't decide for you).
- **Tracking:** slightly negative for large Latin display sizes; zero or positive for small caps/labels; never negative for CJK body text.
- **Numerals:** `font-variant-numeric: tabular-nums` wherever numbers are compared or change.

## 3. Overused right now

These are good typefaces. They are also what most AI-generated pages use, so they no longer signal a choice. Use them when the concept genuinely calls for them, and make the page distinctive somewhere else.

- **Inter everywhere** (fine for tools; on a landing page, it's the absence of a decision).
- **Instrument Serif**, especially with one italic word in the headline.
- **Space Grotesk**, **Poppins**, **Montserrat**.
- **Playfair Display** paired with a geometric sans.
- **Cormorant Garamond** as "luxury".
- **Bebas Neue** as "bold".

## 4. Chinese, Japanese, Korean

| Voice | Chinese (Simplified) | Japanese | Latin partner |
| --- | --- | --- | --- |
| Neutral sans | Noto Sans SC / 思源黑体; system PingFang SC, Microsoft YaHei | Noto Sans JP, Zen Kaku Gothic New, BIZ UDPGothic | Inter, Geist, IBM Plex Sans |
| Editorial serif | Noto Serif SC / 思源宋体 | Zen Old Mincho, Shippori Mincho | Source Serif 4, Newsreader, EB Garamond |
| Warm, literary | LXGW WenKai / 霞鹜文楷 | Zen Maru Gothic | Literata, Fraunces |
| Expressive display | Smiley Sans / 得意黑 (condensed oblique); ZCOOL XiaoWei / 站酷小薇 (literary serif display) | Dela Gothic One, Reggae One | Archivo, Big Shoulders Display |
| Brand sans (own licences — check terms) | Alibaba PuHuiTi / 阿里巴巴普惠体, HarmonyOS Sans, MiSans | — | Inter, Geist |

- **Stack order:** Latin face first, then the CJK face, then system fallbacks: `font-family: "Source Serif 4", "Noto Serif SC", "Songti SC", serif;`
- **Weight:** CJK glyphs look heavier than Latin at the same weight; use Medium (500) where Latin would use Semibold, Regular (400) for body.
- **Line height:** CJK body 1.65–1.8; multi-line CJK headings around 1.2–1.35. Don't copy tight Latin display leading.
- **File size:** full CJK fonts are several megabytes. Use a service that slices by `unicode-range` (Google Fonts does), subset to the characters on the page (e.g. `pyftsubset` from fonttools if available), or use system fonts for body text and a web font only for the display lines.
- **Line breaks:** keep numbers with their units and words that must not split together (`white-space: nowrap` on short spans); avoid a single character alone on the last line.

## 5. Loading and verifying

- Self-host WOFF2 for production; Google Fonts CSS is fine for prototypes.
- `font-display: swap`; preload only the above-the-fold display face.
- Run `inspect_page.mjs` and read `typography` in `report.json`: every family you declared should be listed as loaded, with zero `display-font-fallback` findings. A headline that silently fell back to Georgia is the most common reason a page "looks cheap" while its CSS looks right.
- Offline work: `skills/forma-ui/assets/fonts/` contains Instrument Serif, Inter and JetBrains Mono (OFL) so prototypes and tests can render real type without a network. They're a fallback, not a recommendation.
