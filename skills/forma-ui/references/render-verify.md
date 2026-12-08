# Real-Browser Visual Verification

Computed CSS properties lie: a grid can look balanced in code and still break awkwardly on Chinese line wraps, silently fall back to a system font, or occlude a button at `390×844`. Always verify in real Chrome and look at the rendered screenshots.

## Run `check_visual.mjs`

```bash
node skills/forma-ui/scripts/check_visual.mjs site/index.html --root site \
  --out .forma-ui/visual-check
```

Capture interactive states (hover menus, theme switches, modal overlays) with `--steps`:

```bash
node skills/forma-ui/scripts/check_visual.mjs site/index.html --root site \
  --steps "menu: click #nav-primitives; wait 220" \
  --steps "dark: click #btn-theme; wait 520" \
  --out .forma-ui/visual-check
```

## What `check_visual.mjs` flags (visual truth only)

Only defects that directly affect a human user:
- Console errors, uncaught page exceptions, failed local requests, broken images
- Real horizontal overflow (`scrollWidth > innerWidth`) at desktop (`1440×900`) or mobile (`390×844`)
- Occluded or colliding interactive controls
- Silent custom font loading failures (declared `@font-face` or external font never loaded)
- Severe unreadable contrast failures

Intentionally omitted: synthetic German-word stress injection, arbitrary page-weight gates, and dogmatic corner thresholds that push clean UI toward sterile boilerplate.

## Eye-check after capture

Open every generated PNG at 100% and verify:
1. **Alignment & 4px rhythm**: left edges, baselines, and icon optical centers align cleanly.
2. **Wrapping & orphans**: no single stray CJK character left alone on a final line, no awkward split inside commands or short labels.
3. **Whitespace & calm**: generous 1.5× breathing room, zero box-in-box clutter, no redundant borders or explanatory prose.
4. **Occlusion & overlays**: menus, glass pills, and intent-revealed controls never clip or cover primary text at `1440×900` or `390×844`.
