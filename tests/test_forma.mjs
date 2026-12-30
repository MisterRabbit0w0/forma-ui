import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { FORMA_PHYSICS, stepSpring, computeVelocityDeform } from '../skills/forma-ui/assets/primitives/physics.js';
import { computeSafeTriangle, pointInTriangle } from '../skills/forma-ui/assets/primitives/safe-triangle.js';
import { computeFlutedBaseFrequency, mountFlutedFilter } from '../skills/forma-ui/assets/primitives/fluted-glass.js';
import { attachGlassGlint } from '../skills/forma-ui/assets/primitives/glass.js';
import {
  watercolorFilterDefs,
  mountWatercolorFilters,
  handRuledLinePath,
  brushBarPath,
  dipPenStemPath,
  organicDotPath,
  renderWatercolorBar,
} from '../skills/forma-ui/assets/primitives/ink-wash.js';
import { parseViewportSpec } from '../skills/forma-ui/scripts/check_visual.mjs';
import { findChromeBinary, launchChrome, startLocalStaticServer } from '../skills/forma-ui/scripts/chrome_cdp.mjs';
import { buildSvgSprite, inspectImageBuffer } from '../skills/forma-ui/scripts/fetch_assets.mjs';

const ROOT = path.resolve('.');
const SKILL_DIR = path.join(ROOT, 'skills/forma-ui');
const SKILL_PRIM = path.join(SKILL_DIR, 'assets/primitives');
const SITE_PRIM = path.join(ROOT, 'site/assets/primitives');
const SKILL_STYLES = path.join(SKILL_DIR, 'assets/styles');
const SITE_STYLES = path.join(ROOT, 'site/assets/styles');
// CRLF checkouts (Windows without .gitattributes) must still match the frontmatter
const FRONTMATTER_RE = /^---\r?\n[\s\S]*name:\s*forma-ui[\s\S]*---/;

test('SKILL.md, AGENTS.md, plugin.json, and on-demand references stay style-neutral and lean', () => {
  const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
  const agentsMd = fs.readFileSync(path.join(ROOT, 'rules/AGENTS.md'), 'utf8');
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));

  assert.match(skillMd, FRONTMATTER_RE);
  assert.match(skillMd, /no default house aesthetic/i);
  assert.equal(plugin.name, 'forma-ui');
  assert.equal(plugin.version, '7.0.0');

  // Size budget for the always-loaded entry context
  const entryLines = agentsMd.trim().split('\n').length + skillMd.trim().split('\n').length;
  assert.ok(entryLines <= 125, `Always-loaded entry (AGENTS.md + SKILL.md) grew to ${entryLines} lines (cap: 125)`);

  // Style neutrality: entry prompts must not lock in a house style, font, or starter files
  for (const [label, text] of [
    ['SKILL.md', skillMd],
    ['AGENTS.md', agentsMd],
    ['plugin.json', JSON.stringify(plugin)],
  ]) {
    assert.doesNotMatch(text, /\bspica\b/i, `${label} must not reference legacy Spica branding`);
    assert.doesNotMatch(text, /liquidglass\.onemorethink\.dev/i, `${label} must not lock into Liquid Glass`);
    assert.doesNotMatch(text, /Maple\s*Mono|Geist/i, `${label} must not lock into fixed font families`);
    assert.doesNotMatch(text, /90\/10|tokens\.css|surface\.css|icons\.js/i, `${label} must not mandate aesthetic starter files`);
  }

  // Progressive disclosure: 3 focused on-demand references + per-platform implementation layers
  const refs = fs.readdirSync(path.join(SKILL_DIR, 'references')).sort();
  assert.deepEqual(refs, [
    'craft-and-direction.md',
    'mechanisms-and-verify.md',
    'platforms',
    'surfaces-and-usability.md',
  ]);

  // Platform split: SKILL.md is the platform-neutral core; web specifics live in platforms/web.md
  const platforms = fs.readdirSync(path.join(SKILL_DIR, 'references/platforms')).sort();
  assert.deepEqual(platforms, ['desktop.md', 'web.md']);
  assert.match(skillMd, /references\/platforms\/web\.md/);
  assert.match(skillMd, /references\/platforms\/desktop\.md/);
  const desktopMd = fs.readFileSync(path.join(SKILL_DIR, 'references/platforms/desktop.md'), 'utf8');
  for (const topic of ['macOS', 'Windows', 'Linux', 'Electron', 'Tauri', 'Settings apply instantly', 'screencapture', 'check_visual.mjs']) {
    assert.ok(desktopMd.includes(topic), `platforms/desktop.md must cover ${topic}`);
  }
  assert.match(skillMd, /## 0\. Identify the target platform/);
  const webMd = fs.readFileSync(path.join(SKILL_DIR, 'references/platforms/web.md'), 'utf8');
  for (const p of ['physics.js', 'motion.css', 'safe-triangle.js', 'intent.js', 'glass.css', 'glass.js', 'fluted-glass.css', 'fluted-glass.js', 'grain.css', 'ink-wash.js', 'assets/styles/', 'check_visual.mjs']) {
    assert.ok(webMd.includes(p), `platforms/web.md must document ${p}`);
  }

  // The narrowest size is platform-specific; 390px belongs to web contexts only
  assert.doesNotMatch(skillMd, /even for desktop-first/i);
  for (const line of skillMd.split(/\r?\n/).filter((l) => l.includes('390px'))) {
    assert.match(line, /\bweb\b/i, `SKILL.md mentions 390px outside a web context: ${line.slice(0, 120)}`);
  }
  assert.match(webMd, /390px/, 'platforms/web.md owns the 390px narrowest size');
  assert.match(desktopMd, /minimum window size/i);

  // New page or new project: inherit or set a style, never a default look
  assert.match(skillMd, /Style gate/);
  assert.match(skillMd, /new page inherits/i);
  assert.match(skillMd, /new project sets one/i);
  assert.match(agentsMd, /new page inherits/i);
  const craftMd = fs.readFileSync(path.join(SKILL_DIR, 'references/craft-and-direction.md'), 'utf8');
  assert.match(craftMd, /### Style gate: inherit or set/);

  // The checker detects webfont load failures, not which glyphs actually rendered
  for (const [label, text] of [['SKILL.md', skillMd], ['web.md', webMd]]) {
    assert.doesNotMatch(text, /silent (custom-)?font fallback/i, `${label} overpromises font checks`);
  }
});

test('frontmatter pattern accepts CRLF line endings and rejects a missing frontmatter', () => {
  assert.match('---\r\nname: forma-ui\r\ndescription: x\r\n---\r\n# Forma UI\r\n', FRONTMATTER_RE);
  assert.match('---\nname: forma-ui\ndescription: x\n---\n# Forma UI\n', FRONTMATTER_RE);
  assert.doesNotMatch('# Forma UI\r\nname: forma-ui\r\n---\r\n', FRONTMATTER_RE);
  assert.doesNotMatch('# Forma UI\nname: forma-ui\n', FRONTMATTER_RE);
});

// Entry-context size per load route, in UTF-8 bytes (chars as a side note). Diagnostics only:
// growth over a baseline is reported, not failed.
const BYTE_BASELINES = { 'SKILL.md': 24629, web: 35610, desktop: 41391, shell: 50725 };
test('entry context bytes per route (diagnostics only, no hard cap)', (t) => {
  const files = {
    agents: path.join(ROOT, 'rules/AGENTS.md'),
    skill: path.join(SKILL_DIR, 'SKILL.md'),
    web: path.join(SKILL_DIR, 'references/platforms/web.md'),
    desktop: path.join(SKILL_DIR, 'references/platforms/desktop.md'),
  };
  const routes = {
    'SKILL.md': ['skill'],
    web: ['agents', 'skill', 'web'],
    desktop: ['agents', 'skill', 'desktop'],
    shell: ['agents', 'skill', 'web', 'desktop'],
  };
  for (const [route, keys] of Object.entries(routes)) {
    let bytes = 0;
    let chars = 0;
    for (const key of new Set(keys)) {
      const text = fs.readFileSync(files[key], 'utf8');
      bytes += Buffer.byteLength(text, 'utf8');
      chars += [...text].length;
    }
    const base = BYTE_BASELINES[route];
    const delta = bytes - base;
    const note = delta > 0 ? `over baseline by ${delta}` : 'within baseline';
    t.diagnostic(`${route}: ${bytes} bytes, ${chars} chars (baseline ${base} bytes, ${note})`);
    assert.ok(bytes > 0);
  }
});

test('a Chromium-based browser is installed, so the browser cases really run', () => {
  const binary = findChromeBinary();
  assert.ok(binary, 'No Chrome/Chromium/Edge/Brave found. Install one or set CHROME_PATH; browser tests never skip.');
});

test('assets/primitives and assets/styles are cleanly isolated and synced with site/assets', () => {
  const expectedPrimitives = [
    'fluted-glass.css',
    'fluted-glass.js',
    'glass.css',
    'glass.js',
    'grain.css',
    'ink-wash.js',
    'intent.js',
    'motion.css',
    'physics.js',
    'safe-triangle.js',
  ];
  const expectedStyleCss = ['brick.css', 'cobalt.css', 'night.css', 'paper.css', 'prussian.css'];

  const srcPrim = fs.readdirSync(SKILL_PRIM).sort();
  const dstPrim = fs.readdirSync(SITE_PRIM).sort();
  assert.deepEqual(srcPrim, expectedPrimitives);
  assert.deepEqual(dstPrim, expectedPrimitives);

  for (const name of srcPrim) {
    const a = fs.readFileSync(path.join(SKILL_PRIM, name), 'utf8');
    const b = fs.readFileSync(path.join(SITE_PRIM, name), 'utf8');
    assert.equal(b, a, `Out of sync primitive: ${name}`);

    // Isolation: primitives must not hardcode a style preset, font family, or chromatic palette
    assert.doesNotMatch(a, /\[data-style=/i, `Primitive ${name} must not target a specific data-style`);
    assert.doesNotMatch(a, /\bfont-family\s*:/i, `Primitive ${name} must not lock in font-family`);
    const hexes = a.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const chromaticHexes = hexes.filter((h) => !/^#(000|000000|fff|ffffff)$/i.test(h));
    assert.deepEqual(chromaticHexes, [], `Primitive ${name} must not hardcode chromatic palette colors`);
  }

  const srcStyleAll = fs.readdirSync(SKILL_STYLES).sort();
  assert.deepEqual(srcStyleAll, ['README.md', ...expectedStyleCss, 'prussian.md'].sort());
  const dstStyleCss = fs.readdirSync(SITE_STYLES).sort();
  assert.deepEqual(dstStyleCss, expectedStyleCss);

  for (const name of expectedStyleCss) {
    const a = fs.readFileSync(path.join(SKILL_STYLES, name), 'utf8');
    const b = fs.readFileSync(path.join(SITE_STYLES, name), 'utf8');
    assert.equal(b, a, `Out of sync style preset: ${name}`);

    const stem = name.replace(/\.css$/, '');
    assert.match(a, new RegExp(`\\[data-style="${stem}"\\]`), `Style ${name} must scope tokens to [data-style="${stem}"]`);

    // Isolation: style presets own tokens and canvas patterns only, never layout or motion mechanics
    const stripped = a.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(
      stripped,
      /(?<![-\w])(display|position|grid-template|flex-direction|width|height|padding|margin|animation|transition)\s*:/i,
      `Style ${name} must not contain layout or motion rules`,
    );
  }

  // Verify every local stylesheet and script reference in site/index.html resolves on disk
  const siteHtml = fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8');
  for (const [, rel] of siteHtml.matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    const resolved = path.join(ROOT, 'site', rel);
    assert.ok(fs.existsSync(resolved), `site/index.html references missing local file: ${rel}`);
  }
});

test('computeFlutedBaseFrequency and mountFlutedFilter handle pitch, axis, and non-DOM fallback', () => {
  assert.equal(computeFlutedBaseFrequency(16, 'vertical'), '0.1100 0.002');
  assert.equal(computeFlutedBaseFrequency(16, 'horizontal'), '0.002 0.1100');
  assert.equal(computeFlutedBaseFrequency(1, 'vertical'), '0.4400 0.002');
  const noop = mountFlutedFilter({ root: null });
  assert.equal(noop.el, null);
  noop.update({ pitch: 10, scale: 12 });
  noop.destroy();
});

test('attachGlassGlint tracks pointer coordinates and tears down cleanly', () => {
  const root = new EventTarget();
  const styles = new Map();
  const card = {
    closest: (sel) => (sel.includes('.f-glass') ? card : null),
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 200, height: 80 }),
    style: {
      setProperty: (k, v) => styles.set(k, v),
      removeProperty: (k) => styles.delete(k),
    },
  };
  root.contains = (node) => node === card;

  const destroy = attachGlassGlint(root);
  const move = new Event('pointermove');
  Object.defineProperties(move, {
    target: { value: card },
    clientX: { value: 142.5 },
    clientY: { value: 74.2 },
  });
  root.dispatchEvent(move);
  assert.equal(styles.get('--f-glint-x'), '42.5px');
  assert.equal(styles.get('--f-glint-y'), '24.2px');
  assert.equal(styles.get('--f-glint-o'), '1');

  root.dispatchEvent(new Event('pointerleave'));
  assert.equal(styles.has('--f-glint-o'), false);

  destroy();
  root.dispatchEvent(move);
  assert.equal(styles.has('--f-glint-o'), false);
});

test('ink-wash generates closed organic SVG paths and watercolor filters with zero hardcoded palette', () => {
  const defs = watercolorFilterDefs({ bleedId: 'b1', edgeId: 'e1' });
  assert.match(defs, /id="b1"/);
  assert.match(defs, /id="e1"/);
  assert.match(defs, /feTurbulence/);
  assert.match(defs, /feDisplacementMap/);

  for (const d of [
    handRuledLinePath(0, 400, 10),
    brushBarPath(0, 0, 160, 8),
    dipPenStemPath(20, 60, 18),
    organicDotPath(10, 10, 4),
  ]) {
    assert.match(d, /^M[\d.,\sL-]+Z$/);
  }

  const bar = renderWatercolorBar(0, 10, 120, 6, { color: 'var(--pigment-1)' });
  assert.match(bar, /fill="var\(--pigment-1\)"/);
  assert.match(bar, /filter="url\(#f-wc-bleed\)"/);
  assert.match(bar, /filter="url\(#f-wc-edge\)"/);

  const noop = mountWatercolorFilters({ root: null });
  assert.equal(noop.el, null);
  noop.destroy();
});

test('parseViewportSpec supports aliases and arbitrary WxH viewports', () => {
  assert.deepEqual(parseViewportSpec('desktop'), { name: 'desktop', width: 1440, height: 900, dpr: 2, isMobile: false });
  assert.deepEqual(parseViewportSpec('tablet'), { name: 'tablet', width: 768, height: 1024, dpr: 2, isMobile: true });
  assert.deepEqual(parseViewportSpec('phone'), { name: 'phone', width: 390, height: 844, dpr: 2, isMobile: true });
  assert.deepEqual(parseViewportSpec('1280x720'), { name: '1280x720', width: 1280, height: 720, dpr: 2, isMobile: false });
  assert.deepEqual(parseViewportSpec('1920x1080@1x'), { name: '1920x1080', width: 1920, height: 1080, dpr: 1, isMobile: false });
  assert.deepEqual(parseViewportSpec('844x390'), { name: '844x390', width: 844, height: 390, dpr: 2, isMobile: true });

  assert.throws(() => parseViewportSpec('bogus'), /Invalid --size/);
  assert.throws(() => parseViewportSpec('50x50'), /Out-of-range/);
});

test('analytical spring solver converges cleanly for all spring profiles', () => {
  assert.deepEqual(Object.keys(FORMA_PHYSICS).sort(), ['balanced', 'bouncy', 'crisp']);
  assert.equal(FORMA_PHYSICS.spica, undefined);

  for (const [name, prof] of Object.entries(FORMA_PHYSICS)) {
    let st = { x: 0, v: 0 };
    for (let i = 0; i < 180; i++) {
      st = stepSpring(st, 100, prof.travel, 1 / 60, 0.05);
      if (st.settled) break;
    }
    assert.equal(st.settled, true, `Profile ${name} failed to settle`);
    assert.equal(st.x, 100);
  }
});

test('safe triangle geometry protects diagonal sweep toward submenu B', () => {
  const origin = { x: 100, y: 120 };
  const submenuRect = { left: 200, right: 380, top: 80, bottom: 280 };
  const [a, b, c] = computeSafeTriangle(origin, submenuRect, 0);

  assert.equal(pointInTriangle({ x: 150, y: 165 }, a, b, c), true);
  assert.equal(pointInTriangle({ x: 100, y: 40 }, a, b, c), false);
});

test('velocity deformation elongates along motion direction', () => {
  const rest = computeVelocityDeform(0, 0, 0.1);
  assert.equal(rest.sx, 1);
  assert.equal(rest.sy, 1);

  const fast = computeVelocityDeform(1400, 0, 0.1);
  assert.ok(fast.sx > 1.05);
  assert.ok(fast.sy < 1);
  assert.equal(fast.angleDeg, 0);
});

test('site: one multi-viewport run switches materials and opens/closes the menu with asserted states', (t) => {
  const out = path.join(ROOT, '.forma-ui/test-visual-check');
  fs.rmSync(out, { recursive: true, force: true });
  const run = spawnSync(
    process.execPath,
    [
      path.join(SKILL_DIR, 'scripts/check_visual.mjs'),
      path.join(ROOT, 'site/index.html'),
      '--root',
      path.join(ROOT, 'site'),
      '--size',
      '1280x720,mobile',
      '--steps',
      'glass: click #mat-seg [data-material="glass"]; wait 220; expect .layer:not(.ghost) .cmd.f-glass',
      '--steps',
      'menu: click #menu-trigger; wait 220; expect .layer:not(.ghost) .menu.f-glass-overlay',
      '--steps',
      'closed: key Escape; wait 200; expect !.layer:not(.ghost) .menu',
      '--steps',
      'fluted: click #mat-seg [data-material="fluted"]; wait 200; expect .layer:not(.ghost) .cmd.f-fluted',
      '--steps',
      'grain: click #mat-seg [data-material="grain"]; wait 200; expect .layer:not(.ghost).f-grain',
      '--out',
      out,
    ],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const reportPath = path.join(out, 'report.json');
  assert.ok(fs.existsSync(reportPath), `no report (exit ${run.status})\n${run.stdout}\n${run.stderr}`);
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  if (run.status !== 0) {
    // The showcase loads Google Fonts; tell an offline machine apart from a real regression
    const failures = report.captures.flatMap((c) => [
      ...(c.initial?.failures || []),
      ...c.failures,
      ...c.screenshots.states.flatMap((s) => s.failures || (s.reason ? [s.reason] : [])),
    ]);
    const offlineOnly = failures.length > 0 && failures.every((f) => /fonts\.(googleapis|gstatic)\.com|webfont load failed/.test(f));
    if (offlineOnly && !process.env.CI) {
      t.skip(`Google Fonts unreachable (offline?): ${failures[0]}`);
      return;
    }
    assert.fail(
      offlineOnly
        ? `The site check needs network access to Google Fonts in CI: ${failures.join('; ')}`
        : `site check failed (exit ${run.status}):\n${run.stdout}`,
    );
  }
  assert.equal(report.passed, true);
  assert.deepEqual(
    report.captures.map((c) => c.name),
    ['1280x720', 'mobile'],
  );
  assert.deepEqual(report.captures[0].viewport, { width: 1280, height: 720 });
  for (const c of report.captures) {
    assert.deepEqual(
      c.screenshots.states.map((s) => [s.label, s.status]),
      [
        ['glass', 'passed'],
        ['menu', 'passed'],
        ['closed', 'passed'],
        ['fluted', 'passed'],
        ['grain', 'passed'],
      ],
      c.name,
    );
    const menu = c.screenshots.states[1];
    assert.equal(menu.overflowPx, 0);
    assert.deepEqual(menu.brokenImages, []);
    assert.equal(typeof menu.scrollY, 'number');
    assert.equal(menu.actions.at(-1).action, 'expect');
    assert.equal(menu.actions.at(-1).status, 'done');
    for (const label of ['glass', 'menu', 'closed', 'fluted', 'grain']) {
      assert.ok(fs.existsSync(path.join(out, `${c.fileId}--${label}.png`)), `${c.fileId}--${label}.png`);
    }
  }
});

test('site: a resize while the intro tears are moving never leaves seam handles stacked', { timeout: 60000 }, async (t) => {
  const siteRoot = path.join(ROOT, 'site');
  const server = await startLocalStaticServer(siteRoot);
  const browser = await launchChrome({});
  // Fire one resize as soon as the first seam leaves the edge it starts from
  const resizeMidIntro = `(() => {
    let start = null;
    const watch = () => {
      const seam = document.querySelector('.seam');
      const at = seam && seam.style.transform;
      if (at && start === null) start = at;
      if (at && at !== start) {
        window.midIntroResize = true;
        window.dispatchEvent(new Event('resize'));
        return;
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  })()`;
  try {
    for (const [name, width, height, isMobile, axis] of [
      ['mobile', 390, 844, true, 'top'],
      ['desktop', 1280, 720, false, 'left'],
    ]) {
      await t.test(name, async () => {
        const page = await browser.cdp.createPage();
        await page.setViewport(width, height, 1, isMobile);
        await page.send('Network.setBlockedURLs', { urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*'] });
        await page.send('Page.addScriptToEvaluateOnNewDocument', { source: resizeMidIntro });
        await page.navigate(server.urlFor(path.join(siteRoot, 'index.html')));
        const read = async () =>
          JSON.parse(
            await page.evaluate(`JSON.stringify({
              resized: window.midIntroResize === true,
              inert: document.getElementById('seams').inert,
              at: [...document.querySelectorAll('.knob')].map((k) => k.getBoundingClientRect().${axis}),
            })`),
          );
        const settled = async () => {
          let prev = null;
          for (let i = 0; i < 100; i++) {
            const cur = await read();
            if (cur.resized && prev && JSON.stringify(cur.at) === JSON.stringify(prev.at)) return cur;
            prev = cur;
            await new Promise((r) => setTimeout(r, 100));
          }
          return assert.fail(`${name}: seams never came to rest`);
        };
        const assertSpread = ({ at, inert }, length, when) => {
          assert.equal(at.length, 3);
          assert.equal(inert, false, `${when}: handles stay inert`);
          for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= 60, `${when}: handles too close: ${at}`);
          assert.ok(at[0] >= 0 && at.at(-1) + 40 <= length, `${when}: handle outside the viewport: ${at}`);
        };
        const length = isMobile ? height : width;
        assertSpread(await settled(), length, 'after the intro');

        // e.g. a phone's address bar showing, or a narrower window
        await page.setViewport(isMobile ? width : width - 200, isMobile ? height - 120 : height, 1, isMobile);
        await new Promise((r) => setTimeout(r, 200));
        assertSpread(await settled(), isMobile ? height - 120 : width - 200, 'after a later resize');
      });
    }
  } finally {
    await browser.close();
    await server.close();
  }
});

test('check_visual ignores indeterminate photo/gradient scrim contrast while catching solid-surface fails', () => {
  const tmpDir = path.join(ROOT, '.forma-ui/test-scrim-contrast');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const passHtml = path.join(tmpDir, 'pass.html');
  fs.writeFileSync(
    passHtml,
    `<!doctype html><html><body style="margin:0;background:#f7f5f0;color:#1b1b1b;font:16px/1.5 sans-serif">
      <section style="position:relative;height:360px;overflow:hidden">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,#111,#222)"></div>
        <h1 style="position:relative;z-index:1;margin:0;padding:48px;color:#ffffff;font-size:48px">Hero Scrim Title</h1>
      </section>
      <p style="padding:24px;color:#222222">Readable body copy on light surface.</p>
    </body></html>`,
  );
  execFileSync(
    process.execPath,
    [path.join(SKILL_DIR, 'scripts/check_visual.mjs'), passHtml, '--root', tmpDir, '--size', '1280x720', '--out', path.join(tmpDir, 'out-pass')],
    { stdio: 'pipe' },
  );
  const passReport = JSON.parse(fs.readFileSync(path.join(tmpDir, 'out-pass/report.json'), 'utf8'));
  assert.equal(passReport.passed, true);
  assert.equal(passReport.captures[0].contrastFails.length, 0);

  const failHtml = path.join(tmpDir, 'fail.html');
  fs.writeFileSync(
    failHtml,
    `<!doctype html><html><body style="margin:0;background:#f7f5f0;font:16px/1.5 sans-serif">
      <p style="padding:24px;color:#e0ded8">Illegible low contrast text on solid light surface.</p>
    </body></html>`,
  );
  let exitCode = 0;
  try {
    execFileSync(
      process.execPath,
      [path.join(SKILL_DIR, 'scripts/check_visual.mjs'), failHtml, '--root', tmpDir, '--size', '1280x720', '--out', path.join(tmpDir, 'out-fail')],
      { stdio: 'pipe' },
    );
  } catch (err) {
    exitCode = err.status || 1;
  }
  assert.equal(exitCode, 2);
  const failReport = JSON.parse(fs.readFileSync(path.join(tmpDir, 'out-fail/report.json'), 'utf8'));
  assert.equal(failReport.passed, false);
  assert.ok(failReport.captures[0].contrastFails.length >= 1);
});

test('fetch_assets builds clean SVG symbol sprites and parses PNG/JPEG/SVG dimensions', () => {
  const sprite = buildSvgSprite([
    {
      id: 'ph-aperture-light',
      svg: '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256"><circle cx="128" cy="128" r="96" fill="none" stroke="currentColor" stroke-width="12"/></svg>',
    },
    {
      id: 'carbon:chip',
      svg: '<svg viewBox="0 0 32 32"><rect x="6" y="6" width="20" height="20"/></svg>',
    },
  ]);
  assert.match(sprite, /<symbol id="icon-ph-aperture-light" viewBox="0 0 256 256">/);
  assert.match(sprite, /<symbol id="icon-carbon-chip" viewBox="0 0 32 32">/);
  assert.doesNotMatch(sprite, /<\?xml/);

  // Minimal valid PNG IHDR header (1200x800)
  const png = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.writeUInt32BE(1200, 16);
  png.writeUInt32BE(800, 20);
  assert.deepEqual(inspectImageBuffer(png), {
    mime: 'image/png',
    ext: '.png',
    width: 1200,
    height: 800,
    orientation: 'landscape',
  });

  // Minimal JPEG SOF0 header (600x900)
  const jpg = Buffer.from([
    0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08,
    0x03, 0x84, // height 900
    0x02, 0x58, // width 600
    0x03, 0x01, 0x11, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9,
  ]);
  assert.deepEqual(inspectImageBuffer(jpg), {
    mime: 'image/jpeg',
    ext: '.jpg',
    width: 600,
    height: 900,
    orientation: 'portrait',
  });

  const svgBuf = Buffer.from('<svg viewBox="0 0 48 48"><path d="M0 0h48v48H0z"/></svg>');
  assert.deepEqual(inspectImageBuffer(svgBuf), {
    mime: 'image/svg+xml',
    ext: '.svg',
    width: 48,
    height: 48,
    orientation: 'square',
  });
});
