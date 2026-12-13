import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { FORMA_PHYSICS, stepSpring, computeVelocityDeform } from '../skills/forma-ui/primitives/physics.js';
import { computeSafeTriangle, pointInTriangle } from '../skills/forma-ui/primitives/safe-triangle.js';
import { parseViewportSpec } from '../skills/forma-ui/scripts/check_visual.mjs';
import { buildSvgSprite, inspectImageBuffer } from '../skills/forma-ui/scripts/fetch_assets.mjs';

const ROOT = path.resolve('.');
const SKILL_DIR = path.join(ROOT, 'skills/forma-ui');
const SKILL_PRIM = path.join(SKILL_DIR, 'primitives');
const SITE_PRIM = path.join(ROOT, 'site/primitives');

test('SKILL.md, AGENTS.md, plugin.json, and on-demand references stay style-neutral and lean', () => {
  const skillMd = fs.readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
  const agentsMd = fs.readFileSync(path.join(ROOT, 'rules/AGENTS.md'), 'utf8');
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));

  assert.match(skillMd, /^---\n[\s\S]*name:\s*forma-ui[\s\S]*---/);
  assert.match(skillMd, /no default house aesthetic/i);
  assert.equal(plugin.name, 'forma-ui');
  assert.equal(plugin.version, '6.2.0');

  // Always-loaded entry context budget guard (prevents creeping back into v4 bloat)
  const entryLines = agentsMd.trim().split('\n').length + skillMd.trim().split('\n').length;
  assert.ok(entryLines <= 125, `Always-loaded entry (AGENTS.md + SKILL.md) grew to ${entryLines} lines (cap: 125)`);

  // Anti-ossification regression guards: no legacy house-style lock-in in entry prompts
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
  for (const p of ['physics.js', 'motion.css', 'safe-triangle.js', 'intent.js', 'check_visual.mjs']) {
    assert.ok(webMd.includes(p), `platforms/web.md must document ${p}`);
  }
});

test('skills/forma-ui/primitives contains only the 4 style-agnostic mechanics synced with site/primitives', () => {
  const expected = ['intent.js', 'motion.css', 'physics.js', 'safe-triangle.js'];
  const srcFiles = fs.readdirSync(SKILL_PRIM).sort();
  const dstFiles = fs.readdirSync(SITE_PRIM).sort();
  assert.deepEqual(srcFiles, expected);
  assert.deepEqual(dstFiles, expected);

  for (const name of srcFiles) {
    const a = fs.readFileSync(path.join(SKILL_PRIM, name), 'utf8');
    const b = fs.readFileSync(path.join(SITE_PRIM, name), 'utf8');
    assert.equal(b, a, `Out of sync mechanic: ${name}`);
  }
});

test('parseViewportSpec supports aliases and arbitrary WxH viewports', () => {
  assert.deepEqual(parseViewportSpec('desktop'), { name: 'desktop', width: 1440, height: 900, dpr: 2, isMobile: false });
  assert.deepEqual(parseViewportSpec('tablet'), { name: 'tablet', width: 768, height: 1024, dpr: 2, isMobile: true });
  assert.deepEqual(parseViewportSpec('phone'), { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true });
  assert.deepEqual(parseViewportSpec('1280x720'), { name: '1280x720', width: 1280, height: 720, dpr: 2, isMobile: false });
  assert.deepEqual(parseViewportSpec('1920x1080@1x'), { name: '1920x1080', width: 1920, height: 1080, dpr: 1, isMobile: false });
  assert.deepEqual(parseViewportSpec('844x390'), { name: '844x390', width: 844, height: 390, dpr: 2, isMobile: true });

  assert.throws(() => parseViewportSpec('bogus'), /Invalid --size/);
  assert.throws(() => parseViewportSpec('50x50'), /Out-of-range/);
});

test('analytical spring solver converges cleanly for all de-branded profiles', () => {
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

test('real Chrome visual check passes with custom WxH viewport and key/click steps', () => {
  const out = path.join(ROOT, '.forma-ui/test-visual-check');
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(
    process.execPath,
    [
      path.join(SKILL_DIR, 'scripts/check_visual.mjs'),
      path.join(ROOT, 'site/index.html'),
      '--root',
      path.join(ROOT, 'site'),
      '--size',
      '1280x720,mobile',
      '--steps',
      'menu: click #menu-trigger; wait 220',
      '--steps',
      'closed: key Escape; wait 200',
      '--out',
      out,
    ],
    { stdio: 'pipe' },
  );
  const report = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8'));
  assert.equal(report.passed, true);
  assert.equal(report.captures.length, 2);
  assert.equal(report.captures[0].name, '1280x720');
  assert.deepEqual(report.captures[0].viewport, { width: 1280, height: 720 });
  assert.equal(report.captures[0].screenshots.states.length, 2);
  assert.equal(report.captures[0].screenshots.states[0].overflowPx, 0);
  assert.deepEqual(report.captures[0].screenshots.states[0].brokenImages, []);
  assert.equal(typeof report.captures[0].screenshots.states[0].scrollY, 'number');
  assert.ok(fs.existsSync(path.join(out, '1280x720--menu.png')));
  assert.ok(fs.existsSync(path.join(out, '1280x720--closed.png')));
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
