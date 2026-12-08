import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { FORMA_PHYSICS, stepSpring, computeVelocityDeform } from '../skills/forma-ui/primitives/physics.js';
import { computeSafeTriangle, pointInTriangle } from '../skills/forma-ui/primitives/safe-triangle.js';
import { ICONS, iconMarkup } from '../skills/forma-ui/primitives/icons.js';

const ROOT = path.resolve('.');
const SKILL_PRIM = path.join(ROOT, 'skills/forma-ui/primitives');
const SITE_PRIM = path.join(ROOT, 'site/primitives');

test('SKILL.md and plugin manifests exist with valid metadata', () => {
  const skillMd = fs.readFileSync(path.join(ROOT, 'skills/forma-ui/SKILL.md'), 'utf8');
  assert.match(skillMd, /^---\n[\s\S]*name:\s*forma-ui[\s\S]*---/);
  assert.match(skillMd, /OR/);
  assert.match(skillMd, /liquidglass\.onemorethink\.dev\/docs/);
  assert.match(skillMd, /reicon\.dev\/docs/);

  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  assert.equal(plugin.name, 'forma-ui');
});

test('skills/forma-ui/primitives and site/primitives stay byte-for-byte synced', () => {
  const srcFiles = fs.readdirSync(SKILL_PRIM).sort();
  const dstFiles = fs.readdirSync(SITE_PRIM).sort();
  assert.deepEqual(dstFiles, srcFiles);

  for (const name of srcFiles) {
    const a = fs.readFileSync(path.join(SKILL_PRIM, name), 'utf8');
    const b = fs.readFileSync(path.join(SITE_PRIM, name), 'utf8');
    assert.equal(b, a, `Out of sync primitive: ${name}`);
  }
});

test('analytical spring solver converges cleanly for all profiles', () => {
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

  // Diagonal point moving toward lower half of submenu B stays inside safe triangle
  assert.equal(pointInTriangle({ x: 150, y: 165 }, a, b, c), true);
  // Moving straight up away from submenu exits the safe triangle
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

test('Reicon helper outputs 24x24 container and valid SVG', () => {
  assert.ok(Object.keys(ICONS).length >= 10);
  const html = iconMarkup('forma', 'Forma');
  assert.match(html, /class="f-icon"/);
  assert.match(html, /viewBox="0 0 24 24"/);
});

test('real Chrome visual check passes on site/index.html (1440x900 & 390x844)', () => {
  const out = path.join(ROOT, '.forma-ui/test-visual-check');
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(
    process.execPath,
    [
      path.join(ROOT, 'skills/forma-ui/scripts/check_visual.mjs'),
      path.join(ROOT, 'site/index.html'),
      '--root',
      path.join(ROOT, 'site'),
      '--out',
      out,
    ],
    { stdio: 'pipe' },
  );
  const report = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8'));
  assert.equal(report.passed, true);
  assert.equal(report.captures.length, 2);
});
