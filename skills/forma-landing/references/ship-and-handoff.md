# Ship and Handoff

A $2,000 landing page is not finished when it looks right in a screenshot. It's finished when the form delivers, the link preview looks good in Slack, it loads fast on a phone, the client knows how to change the headline, and nothing on it is fake. This file covers everything between "the design is done" and "the client has it".

---

## 1. Wire-up

### Forms
- **Never fake success.** A form that shows "Thanks!" without sending anything is a defect. If no backend exists, wire a real endpoint the user controls, or ship the form with a clear `TODO` endpoint, a disabled submit state, and an entry in the handoff.
- Static-friendly endpoints: Netlify Forms, Formspree, Basin, a Cloudflare/Vercel function, or the client's own API. Pick what the user already uses; don't sign them up for services.
- States: idle, submitting (button disabled, label changes), success (what happens next, in words), error (what went wrong and how to retry; keep the user's input).
- Native validation first (`required`, `type="email"`, `autocomplete`), inline messages tied with `aria-describedby`.
- Spam: a honeypot field is enough for most landing pages.

### Analytics
- Use what the client already has. If nothing, leave a single clearly marked snippet slot rather than adding a vendor.
- Instrument the few events that matter, using data attributes so the markup stays vendor-neutral:
  ```html
  <a href="#install" data-track="cta_click" data-track-label="hero_install">Install the CLI</a>
  ```
  Typical events: `cta_click` (with location), `form_submit`, `pricing_toggle`, `demo_interact`, `outbound_click`.
- Cookie/consent: only needed when tracking sets cookies or collects personal data (e.g. EU visitors and GA4). Privacy-first tools that don't use cookies usually don't need a banner — note the assumption in the handoff rather than deciding legal questions for the client.

### Legal and trust
- Footer links for privacy policy and terms. If the client hasn't supplied them, link to placeholder pages marked `[[needs legal text]]` and list them in the handoff. Never write legal text yourself and present it as final.
- Imprint (Impressum) when the client is in Germany/Austria.
- Contact route that a human answers.

### 404
A `404.html` in the same visual language with a way back (home link and the primary CTA). Static hosts pick it up automatically.

## 2. Search and sharing

Put these in every page `<head>` (`inspect_page.mjs` checks most of them — see `ship` in [tools.md](../../forma-ui/references/tools.md)):

```html
<html lang="en">
<title>Shotline — App Store screenshots from your running app</title>
<meta name="description" content="Shotline drives your simulator, captures every screen in every locale, and frames them for all six device sizes.">
<link rel="canonical" href="https://shotline.dev/">
<meta property="og:type" content="website">
<meta property="og:title" content="Shotline — App Store screenshots from your running app">
<meta property="og:description" content="One command, 48 screenshots, every locale.">
<meta property="og:image" content="https://shotline.dev/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#0f1115">
```

- **Title:** product name + what it is, 30–60 characters. **Description:** 120–160 characters, a real sentence.
- **OG image (1200×630):** design it — it's the most-seen asset of a launch. Build an `og.html` at 1200×630 using the page's own type and colour, then capture it:
  ```bash
  node skills/forma-ui/scripts/inspect_page.mjs og.html --size 1200x630 --out .forma-ui/<task>/og
  ```
  Copy the PNG to the public folder as `og.png`. Use absolute URLs in `og:image` once the domain is known.
- **Favicon set:** an SVG favicon (can adapt to dark mode via `prefers-color-scheme` inside the SVG) plus a 180×180 `apple-touch-icon.png`.
- `robots.txt` and `sitemap.xml` for multi-page sites.
- Structured data (JSON-LD) when it's accurate: `Organization`, `SoftwareApplication`/`Product` (only with real prices), `FAQPage` matching the visible FAQ.
- Multi-language: `hreflang` alternates and a visible language switch.

## 3. Performance budget

Measure on the built page, not the source. Targets for a landing page on a mid-range phone over 4G:

| Item | Budget |
| --- | --- |
| Largest Contentful Paint | under 2.5 s |
| LCP image | ≤ ~200 KB, AVIF/WebP, `fetchpriority="high"`, never `loading="lazy"` |
| Any other image | ≤ 400 KB; below-the-fold images `loading="lazy"` |
| Total initial transfer | aim ≤ 1.5 MB; investigate anything over 2.5 MB |
| Fonts | ≤ 2 families, WOFF2, subset where possible, `font-display: swap`, preload only the display face used above the fold |
| JavaScript | none required to read the page; animation libraries only if the signature moment needs them; `defer` everything |
| Layout shift | `width`/`height` (or `aspect-ratio`) on every image, video and embed |

`inspect_page.mjs` reports page weight, heavy images, legacy formats, missing dimensions and a local LCP reading (local loads understate real-world LCP; treat it as a floor, not a pass). For real numbers, run Lighthouse or PageSpeed Insights on the deployed URL when the user has one.

Image pipeline without dependencies: most hosts and CDNs can transform images; otherwise export AVIF/WebP from the image tool you have (`sips` on macOS can produce JPEG/PNG/HEIC; `cwebp`/`avifenc` if installed). Don't add a build system just for images on a single static page.

## 4. Accessibility pass

- Landmarks (`header`, `nav`, `main`, `footer`), one `h1`, headings in order.
- Skip link to `main`.
- Visible `:focus-visible` on every interactive element; interactive demos usable by keyboard.
- Alt text that says what the image shows and why it's there (not the filename, not "image of"); decorative images `alt=""`.
- Contrast 4.5:1 for body text, 3:1 for large text and UI boundaries (checked by `inspect_page.mjs`).
- `prefers-reduced-motion: reduce` gives a complete, static, readable page.
- Language attribute set; mixed-language spans marked with `lang`.

## 5. Deploy

Default to a static build that runs anywhere. Prepare deployment; **don't deploy, buy domains, or create accounts unless the user explicitly asks** — they own the hosting relationship.

- **Netlify / Cloudflare Pages / Vercel:** a folder with `index.html` deploys as-is. Add cache headers for fingerprinted assets when the host supports a headers file:
  ```text
  # _headers (Netlify / Cloudflare Pages)
  /assets/*
    Cache-Control: public, max-age=31536000, immutable
  ```
- **GitHub Pages:** fine for static pages; set the custom domain in repo settings.
- Write the exact deploy command or steps into the handoff (e.g. `npx netlify deploy --dir=site --prod`), and what to change once the real domain is known (canonical, OG URLs, sitemap).

## 6. Handoff

Leave the client able to run the page without you. Write `HANDOFF.md` next to the site:

```markdown
# <Product> landing page — handoff

## What's here
- `index.html`, `404.html`, `assets/`, `og.png`, `favicon.svg` …

## Change the words
- All copy lives in `index.html`; section comments mark each block (`<!-- Pricing -->`).

## Change colours and type
- Tokens in `styles.css` → `:root` (list the 6–10 variables and what each controls).

## Replace before launch
- [ ] Testimonial in section 4 (`data-placeholder="testimonial"`)
- [ ] Privacy and terms pages
- [ ] Form endpoint (`form[action]`)
- [ ] Analytics snippet slot
- [ ] Final domain in canonical / og:image / sitemap

## Forms and analytics
- How submissions arrive, what events fire.

## Deploy
- Exact steps.

## Verification
- Viewports checked, inspect_page summary, review score, known limits.

## Changes log
- Round 1 (date): …
```

Find every placeholder mechanically before writing the checklist:

```bash
grep -n "\[\[" -r site/ ; grep -n "data-placeholder" -r site/
```

### Revision rounds
Freelance work at this level includes two structured rounds of changes. Mirror that:

1. Ask for feedback as a numbered list, one change per line.
2. Reply with each item marked *done*, *done differently (why)*, or *not done (why)*.
3. Re-run the verification for affected sections only, append to the changes log.
4. After round two, new requests are new scope — say so plainly.

### Presentation (optional, for client-facing work)
When the user will show the work to someone else, build a short `present.html`: the concept in one sentence, the positioning card, desktop and mobile screenshots of the key sections, one before/after if it was a redesign, and the three decisions that matter most with their reasons. `inspect_page.mjs --stitch` produces side-by-side images for it.
