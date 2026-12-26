// Regression suite for check_visual.mjs: argument rules and planning (pure), then the real CLI
// against local fixtures (tests/fixtures/visual) and a local HTTP fixture server. Offline only.
// Chrome-backed cases run at most 4 at a time, each case running one CLI at a time.
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

import {
  UsageError,
  assignStateFileIds,
  assignViewportFileIds,
  attachRuntime,
  executeAction,
  parseArgs,
  parseStepSpec,
  parseViewportSpec,
  planChain,
  prescanOutDirs,
  resourceBudgetFromEnv,
  sanitizeLabel,
  scopeMatches,
} from '../skills/forma-ui/scripts/check_visual.mjs';
import { launchChrome, startLocalStaticServer } from '../skills/forma-ui/scripts/chrome_cdp.mjs';
import { startVisualServer } from './helpers/visual_server.mjs';

const ROOT = path.resolve('.');
const CV = path.join(ROOT, 'skills/forma-ui/scripts/check_visual.mjs');
const FX = path.join(ROOT, 'tests/fixtures/visual');
const fx = (rel) => path.join(FX, rel);

// The CJK checks measure real glyphs. Linux machines often ship without a CJK font, and the
// fallback glyphs have other widths, so the fixture lines break elsewhere (or not at all).
function linuxWithoutCjkFont() {
  if (process.platform !== 'linux') return false;
  const r = spawnSync('fc-list', [':lang=zh', 'family'], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() === '';
}
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'forma-cv-test-'));
const CONCURRENCY = 4;
let runCount = 0;

after(() => fs.rmSync(TMP, { recursive: true, force: true }));

function readReport(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** Run the CLI. Appends `--out <fresh dir>` unless `out: false`. Resolves { code, stdout, stderr, dir, report }. */
function cv(args, { env = {}, out = undefined, timeoutMs = 240000 } = {}) {
  const dir = out === undefined ? path.join(TMP, `run-${String(++runCount).padStart(3, '0')}`) : out;
  const argv = dir ? [CV, ...args, '--out', dir] : [CV, ...args];
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      argv,
      { env: { ...process.env, ...env }, maxBuffer: 64 * 1024 * 1024, timeout: timeoutMs, windowsHide: true },
      (err, stdout, stderr) => {
        if (err && typeof err.code !== 'number') {
          reject(new Error(`check_visual did not finish (${err.message})\n${stdout}\n${stderr}`));
          return;
        }
        resolve({ code: err ? err.code : 0, stdout, stderr, dir, report: dir ? readReport(dir) : null });
      },
    );
  });
}

const capture = (r, name) => {
  assert.ok(r.report, `no report.json (exit ${r.code})\n${r.stdout}\n${r.stderr}`);
  return name === undefined ? r.report.captures[0] : r.report.captures.find((c) => c.name === name || c.fileId === name);
};
const stateOf = (c, label) => c.screenshots.states.find((s) => s.label === label);
const pngSize = (file) => {
  const b = fs.readFileSync(file);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const explain = (r) => `exit ${r.code}\n${r.stdout}\n${r.stderr}`;
const expectExit = (r, code) => assert.equal(r.code, code, explain(r));
const texts = (list) => (list || []).map((x) => x.text);

// ---------------------------------------------------------------------------
// Pure functions
// ---------------------------------------------------------------------------

describe('check_visual parsing and planning', () => {
  test('viewport specs: aliases keep their own names, modes and DPR parse strictly', () => {
    assert.deepEqual(parseViewportSpec('phone'), { name: 'phone', width: 390, height: 844, dpr: 2, isMobile: true });
    assert.deepEqual(parseViewportSpec('mobile'), { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true });
    assert.deepEqual(parseViewportSpec('960x480'), { name: '960x480', width: 960, height: 480, dpr: 2, isMobile: true });
    assert.deepEqual(parseViewportSpec('960x480:desktop'), { name: '960x480', width: 960, height: 480, dpr: 2, isMobile: false });
    assert.deepEqual(parseViewportSpec('1280x800:mobile'), { name: '1280x800', width: 1280, height: 800, dpr: 2, isMobile: true });
    assert.deepEqual(parseViewportSpec('960x600@1x'), { name: '960x600', width: 960, height: 600, dpr: 1, isMobile: false });
    for (const bad of ['constructor', '__proto__', 'toString', 'mobile:desktop', '960x600:tablet', '960x600@9x', '']) {
      assert.throws(() => parseViewportSpec(bad), UsageError, bad);
    }
  });

  test('viewport file ids never collide: DPR and mode suffixes, then -2', () => {
    const ids = (specs) => assignViewportFileIds(specs.map(parseViewportSpec));
    assert.deepEqual(ids(['960x600@1x', '960x600@2x']), ['960x600-1x', '960x600-2x']);
    assert.deepEqual(ids(['960x480:desktop', '960x480:mobile']), ['960x480-desktop', '960x480-mobile']);
    assert.deepEqual(ids(['960x480@1x:desktop', '960x480@2x:desktop', '960x480@1x:mobile']), [
      '960x480-1x-desktop',
      '960x480-2x-desktop',
      '960x480-1x-mobile',
    ]);
    assert.deepEqual(ids(['mobile', 'phone', '1280x720', '1280x720']), ['mobile', 'phone', '1280x720', '1280x720-2']);
  });

  test('scopes match parsed constraints, independent of order and file ids', () => {
    const specs = ['960x480@1x:desktop', '960x480@2x:desktop', '960x480@1x:mobile'];
    const expected = {
      '960x480': 3,
      '960x480:desktop': 2,
      '960x480@1x': 2,
      '960x480@1x:desktop': 1,
      '960x480@2X:DESKTOP': 1,
      mobile: 1,
      desktop: 2,
      '1280x720': 0,
    };
    for (const order of [specs, [...specs].reverse()]) {
      const vps = order.map((s) => ({ ...parseViewportSpec(s), spec: s }));
      for (const [scope, count] of Object.entries(expected)) {
        assert.equal(vps.filter((vp) => scopeMatches(scope, vp)).length, count, `@${scope} in ${order.join(',')}`);
      }
    }
    const phone = { ...parseViewportSpec('phone'), spec: 'phone' };
    const tablet = { ...parseViewportSpec('tablet'), spec: 'tablet' };
    const landscape = { ...parseViewportSpec('844x390'), spec: '844x390' };
    for (const vp of [phone, tablet, landscape]) assert.equal(scopeMatches('mobile', vp), true);
    assert.equal(scopeMatches('phone', phone), true);
    assert.equal(scopeMatches('mobile', { ...parseViewportSpec('1280x720'), spec: '1280x720' }), false);
  });

  test('strict arguments: unknown, "=" form, missing, duplicate, and empty values are usage errors', () => {
    const t = 'page.html';
    assert.deepEqual(parseArgs([t]).sizes, ['desktop', 'mobile']);
    assert.deepEqual(parseArgs([t, '--steps', 'a: wait 0', '--steps', 'b: wait 0']).steps, ['a: wait 0', 'b: wait 0']);
    const bad = [
      [[t, '--step', 'x'], /Did you mean "--steps"/],
      [[t, '--size=mobile'], /a space, not "="/],
      [[t, '--out=dir'], /a space, not "="/],
      [[t, '--size'], /needs a value/],
      [[t, '--size', '--steps', 'wait 0'], /needs a value/],
      [[t, '--size', 'mobile', '--size', 'desktop'], /more than once/],
      [[t, '--size', 'desktop,,mobile'], /empty item/],
      [[t, '--root', ' '], /non-empty/],
      [[t, 'other.html'], /extra argument/],
      [[t, '-x'], /Unknown option/],
      [[t, '--surface', 'landng'], /Available: article, landing.*Did you mean "landing"/],
      [[t, '--surface', '../chrome_cdp'], /Unknown --surface/],
      [['--size', 'mobile'], /Missing target/],
    ];
    for (const [argv, re] of bad) assert.throws(() => parseArgs(argv), re, argv.join(' '));
  });

  test('stale reports are located before validation, even when bad arguments come first', () => {
    assert.deepEqual(prescanOutDirs(['x.html']), ['.forma-ui/visual-check']);
    assert.deepEqual(prescanOutDirs(['x.html', '--step', 'x', '--out', 'dir-a']), ['dir-a']);
    assert.deepEqual(prescanOutDirs(['x.html', '--size', 'mobile', '--out=dir-b']), ['dir-b']);
    assert.deepEqual(prescanOutDirs(['x.html', '--out', 'dir-c', '--size', '--out', 'dir-d']), ['dir-c', 'dir-d']);
    assert.throws(() => prescanOutDirs(['x.html', '--out']), /needs a directory/);
    assert.throws(() => prescanOutDirs(['x.html', '--out=']), /needs a directory/);
  });

  test('FORMA_RESOURCE_TIMEOUT_MS accepts only positive whole milliseconds', () => {
    assert.equal(resourceBudgetFromEnv({}), 15000);
    assert.equal(resourceBudgetFromEnv({ FORMA_RESOURCE_TIMEOUT_MS: '1500' }), 1500);
    for (const bad of ['0', '-1', '1.5', 'abc', '', '2147483648']) {
      assert.throws(() => resourceBudgetFromEnv({ FORMA_RESOURCE_TIMEOUT_MS: bad }), UsageError, bad);
    }
  });

  test('step grammar: scope, label, fill values, keys, scroll, wait, expect', () => {
    const c = parseStepSpec('@mobile open-menu: click #m; fill #q hello  world ; key Enter; key k; scroll 600; scroll #end; wait 0; expect !.menu');
    assert.equal(c.scope, 'mobile');
    assert.equal(c.label, 'open-menu');
    assert.deepEqual(
      c.actions.map((a) => a.type),
      ['click', 'fill', 'key', 'key', 'scroll', 'scroll', 'wait', 'expect'],
    );
    assert.equal(c.actions[1].selector, '#q');
    assert.equal(c.actions[1].value, 'hello  world');
    assert.equal(c.actions[1].valueOmitted, false);
    assert.equal(parseStepSpec('fill #q').actions[0].valueOmitted, true);
    assert.equal(c.actions[4].top, 600);
    assert.equal(c.actions[5].selector, '#end');
    assert.equal(c.actions[7].negate, true);
    assert.equal(c.actions[7].selector, '.menu');
    assert.equal(parseStepSpec('expect a:not(.x)').label, null, 'a selector colon is not a label');
    assert.equal(parseStepSpec('菜单: expect #m').label, '菜单');

    const bad = [
      ['key Enetr', /unsupported key "Enetr"/],
      ['key Ctrl+k', /Key combinations are not supported yet/],
      ['key F2', /unsupported key/],
      ['click', /needs a selector/],
      ['fill', /needs a selector/],
      ['scroll 1.5', /whole number/],
      ['wait abc', /whole milliseconds/],
      ['wait -1', /whole milliseconds/],
      ['wait 1.5', /whole milliseconds/],
      ['wait 2147483648', /whole milliseconds/],
      ['expect', /needs a selector/],
      ['expect !', /needs a selector/],
      ['open: ;', /has no actions/],
      ['@mobile: click #x', /space after the scope/],
      ['@mobile', /scope but no actions/],
      ['打开：click #go', /ASCII ":"/],
      ['tap #x', /unknown action "tap"/],
    ];
    for (const [spec, re] of bad) assert.throws(() => parseStepSpec(spec), re, spec);
    for (const ok of ['wait 0', 'wait 2147483647', 'key Delete', 'key Space', 'key /']) assert.doesNotThrow(() => parseStepSpec(ok), ok);
  });

  test('state file ids: hero/full reserved, repeats numbered, non-Latin labels fall back', () => {
    assert.equal(sanitizeLabel('Open Menu!'), 'open-menu');
    assert.equal(sanitizeLabel('打开'), 'state');
    const chains = [null, null, 'hero', 'foo', 'foo', 'foo-2', '打开', 'full'].map((label) => ({ label }));
    assert.deepEqual(assignStateFileIds(chains), ['state', 'state-2', 'hero-2', 'foo', 'foo-2', 'foo-2-2', 'state-3', 'full-2']);
  });

  test('chain plans: out of scope is skipped; N/A hover plus only waits is N/A as a whole', () => {
    const mobile = { ...parseViewportSpec('mobile'), spec: 'mobile' };
    const desktop = { ...parseViewportSpec('960x600'), spec: '960x600' };
    assert.equal(planChain(parseStepSpec('@desktop click #a'), mobile).status, 'skipped');
    assert.equal(planChain(parseStepSpec('hover #m'), mobile).status, 'n/a');
    assert.equal(planChain(parseStepSpec('hov: hover #m; wait 150'), mobile).status, 'n/a');
    assert.equal(planChain(parseStepSpec('hov: hover #m; wait 150'), desktop).status, 'run');
    const mixed = planChain(parseStepSpec('hover #m; click #tap; expect #done'), mobile);
    assert.equal(mixed.status, 'run');
    assert.deepEqual(
      mixed.actions.map((a) => a.applicable),
      [false, true, true],
    );
    assert.equal(planChain(parseStepSpec('wait 50'), mobile).status, 'run', 'a pure wait chain stays legal');
  });
});

// ---------------------------------------------------------------------------
// expect polling (fake runtime) and fill fidelity (real Chrome)
// ---------------------------------------------------------------------------

describe('check_visual actions', () => {
  const fakeRuntime = (answers) => {
    let i = 0;
    return {
      target: { width: 800, height: 600, isMobile: false },
      budgetMs: 15000,
      nav: { state: 'idle', since: 0 },
      docEpoch: 0,
      crashed: false,
      page: { evaluate: async () => answers[Math.min(i++, answers.length - 1)] },
    };
  };

  test('expect needs two consecutive passes; a flicker restarts the count', async () => {
    const seen = { matched: 1, visible: 1 };
    const gone = { matched: 1, visible: 0 };
    const action = parseStepSpec('expect #panel').actions[0];
    const flicker = await executeAction(fakeRuntime([seen, gone, seen, seen]), action);
    assert.equal(flicker.status, 'done');
    assert.deepEqual(flicker.actual, seen);

    const never = await executeAction(fakeRuntime([seen, gone]), action);
    assert.equal(never.status, 'failed');
    assert.equal(never.error, 'expectation-failed');
    assert.ok(never.waitedMs === undefined);

    const negated = await executeAction(fakeRuntime([{ matched: 0, visible: 0 }]), parseStepSpec('expect !#panel').actions[0]);
    assert.equal(negated.status, 'done');

    const invalid = await executeAction(fakeRuntime([{ error: 'invalid-selector', message: 'bad' }]), parseStepSpec('expect ![').actions[0]);
    assert.equal(invalid.status, 'failed');
    assert.equal(invalid.error, 'invalid-selector');
  });

  test('fill refuses read-only, disabled, and non-editable targets without touching value or events', async () => {
    const server = await startLocalStaticServer(FX);
    const browser = await launchChrome({});
    try {
      const page = await browser.cdp.createPage();
      const rt = attachRuntime(page, { target: { width: 800, height: 600, isMobile: false } });
      await rt.ready;
      await page.setViewport(800, 600, 1, false);
      await page.navigate(server.urlFor(fx('steps/fill.html')));
      const read = (sel) => page.evaluate(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); return 'value' in el ? el.value : el.textContent; })()`);
      const run = (spec) => executeAction(rt, parseStepSpec(spec).actions[0], { deadline: Date.now() + 10000 });

      for (const [sel, why] of [
        ['#ro', /read-?only/i],
        ['#dis', /disabled/i],
        ['#div', /not a text field, textarea, or select/],
      ]) {
        const before = await read(sel);
        const res = await run(`fill ${sel} changed text`);
        assert.equal(res.status, 'failed', `${sel}: ${JSON.stringify(res)}`);
        assert.match(res.reason, why);
        assert.equal(await read(sel), before, `${sel} value changed`);
      }
      for (const [spec, why] of [
        ['fill #sel b', /disabled/i],
        ['fill #sel zzz', /no .*option|not .*option/i],
      ]) {
        const res = await run(spec);
        assert.equal(res.status, 'failed', spec);
        assert.match(res.reason, why);
        assert.equal(await page.evaluate('document.getElementById("sel").selectedIndex'), 0, `${spec} moved the selection`);
      }
      const ok = await run('fill #name hello  world');
      assert.equal(ok.status, 'done');
      assert.equal(await read('#name'), 'hello  world');
      assert.equal(await read('#echo'), 'hello  world', 'input event carried the value');
      const unexpected = rt.console.filter((m) => /UNEXPECTED/.test(m.text || ''));
      assert.deepEqual(unexpected, [], 'refused fills must not fire input/change');
    } finally {
      await browser.close();
      await server.close();
    }
  });
});

// ---------------------------------------------------------------------------
// CLI: preflight (no browser) — exit 1, no report
// ---------------------------------------------------------------------------

describe('check_visual CLI preflight', { concurrency: CONCURRENCY }, () => {
  const T = fx('steps/labels.html');
  const cases = [
    [[T, '--size', ','], /empty item/],
    [[T, '--step', 'x'], /Did you mean "--steps"/],
    [[T, '--size=mobile'], /a space, not "="/],
    [[T, '--foo', 'bar'], /Unknown option "--foo"/],
    [[T, '--size', 'mobile:desktop'], /already fixes the device mode/],
    [[T, '--size', 'constructor'], /Invalid --size "constructor"/],
    [[T, '--size', '__proto__'], /Invalid --size "__proto__"/],
    [[T, '--steps', 'key Enetr'], /unsupported key/],
    [[T, '--steps', 'key Ctrl+k'], /combinations/],
    [[T, '--steps', 'click'], /needs a selector/],
    [[T, '--steps', 'fill'], /needs a selector/],
    [[T, '--steps', 'wait abc'], /whole milliseconds/],
    [[T, '--steps', 'wait 2147483648'], /whole milliseconds/],
    [[T, '--steps', 'expect !'], /needs a selector/],
    [[T, '--size', 'mobile', '--steps', 'hover #go'], /No --steps chain has an action/],
    [[T, '--size', 'mobile', '--steps', 'hov: hover #go; wait 150'], /No --steps chain has an action/],
    [[T, '--size', '960x600,mobile', '--steps', '@moblie click #go'], /matches none of the requested viewports/],
    [[T, '--size', '960x600', '--steps', '@mobile: click #go'], /space after the scope/],
    [[fx('nope.html')], /Target not found/],
    [[fx('cjk')], /has no index\.html/],
    [[T, '--root', fx('cjk')], /outside --root/],
    [[T, '--root', T], /is not a folder/],
  ];
  for (const [args, re] of cases) {
    test(`exit 1: ${args.slice(1).join(' ') || path.basename(args[0])}`, async () => {
      const r = await cv(args);
      expectExit(r, 1);
      assert.match(r.stderr + r.stdout, re);
      assert.equal(r.report, null, 'a usage error must not leave a report');
    });
  }

  test('exit 1 on a bad FORMA_RESOURCE_TIMEOUT_MS', async () => {
    for (const value of ['0', 'abc']) {
      const r = await cv([T], { env: { FORMA_RESOURCE_TIMEOUT_MS: value } });
      expectExit(r, 1);
      assert.match(r.stderr, /FORMA_RESOURCE_TIMEOUT_MS/);
    }
  });

  test('exit 1 when Chrome cannot start, with no report', async () => {
    const r = await cv([T, '--size', '960x600', '--chrome', path.join(TMP, 'no-such-chrome')]);
    expectExit(r, 1);
    assert.match(r.stderr, /--chrome points to/);
    assert.equal(r.report, null);
  });

  test('a stale PASS report is removed before validation, whatever precedes --out', async () => {
    const dir = path.join(TMP, 'stale');
    const plant = () => {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify({ passed: true }));
    };
    plant();
    let r = await cv([T, '--step', 'x', '--out', dir], { out: null });
    expectExit(r, 1);
    assert.equal(fs.existsSync(path.join(dir, 'report.json')), false);
    plant();
    r = await cv([T, '--size=bogus', `--out=${dir}`], { out: null });
    expectExit(r, 1);
    assert.equal(fs.existsSync(path.join(dir, 'report.json')), false);
  });
});

// ---------------------------------------------------------------------------
// CLI: real Chrome
// ---------------------------------------------------------------------------

describe('check_visual CLI in Chrome', { concurrency: CONCURRENCY }, () => {
  let srv;
  before(async () => {
    srv = await startVisualServer();
  });
  after(async () => {
    await srv.close();
  });
  const url = (p) => `${srv.origin}${p}`;

  // --- A / B / C and multi-viewport coverage -------------------------------------------------

  test('A.open matches B.initial per viewport; C keeps three groups apart and finishes all', async () => {
    const A = await cv([fx('abc/index.html'), '--size', '960x600,mobile', '--steps', 'open: click #go; wait 200']);
    const B = await cv([fx('abc/on.html'), '--size', '960x600,mobile']);
    expectExit(A, 2);
    expectExit(B, 2);
    for (const name of ['960x600', 'mobile']) {
      const open = stateOf(capture(A, name), 'open');
      const init = capture(B, name);
      assert.equal(open.status, 'failed');
      assert.equal(init.initialPassed, false);
      for (const key of ['overflowPx', 'scrollX']) assert.equal(open[key], init[key], `${name} ${key}`);
      assert.deepEqual(texts(open.contrastFails), texts(init.contrastFails), `${name} contrast`);
      assert.deepEqual(open.clippedDialogs, init.clippedDialogs, `${name} clippedDialogs`);
      assert.ok(open.contrastFails.length >= 1, `${name} has a low-contrast failure`);
    }
    assert.ok(stateOf(capture(A, 'mobile'), 'open').overflowPx > 0, 'phone reports the horizontal overflow');

    const C = await cv([fx('abc/index.html'), '--size', 'mobile,960x600@1x,960x600@2x', '--steps', 'open: click #go; wait 200']);
    expectExit(C, 2);
    assert.deepEqual(
      C.report.captures.map((c) => c.fileId),
      ['mobile', '960x600-1x', '960x600-2x'],
    );
    for (const c of C.report.captures) {
      const open = stateOf(c, 'open');
      assert.equal(open.status, 'failed', `${c.fileId} open ran and failed`);
      assert.ok(open.contrastFails.length >= 1);
      assert.ok(fs.existsSync(open.path), `${c.fileId} open screenshot`);
    }
    assert.ok(stateOf(capture(C, 'mobile'), 'open').overflowPx > 0);
    assert.deepEqual(pngSize(path.join(C.dir, '960x600-1x--open.png')), [960, 600]);
    assert.deepEqual(pngSize(path.join(C.dir, '960x600-2x--open.png')), [1920, 1200]);
  });

  test('the same out-of-view dialog fails alike when loaded open or opened by a click', async () => {
    const A = await cv([fx('abc/clip.html'), '--size', '960x600,mobile', '--steps', 'open: click #go; expect #panel']);
    const B = await cv([fx('abc/clip-on.html'), '--size', '960x600,mobile']);
    expectExit(A, 2);
    expectExit(B, 2);
    const clipped = (list) => list.filter((f) => /extend outside the viewport/.test(f));
    for (const name of ['960x600', 'mobile']) {
      const open = stateOf(capture(A, name), 'open');
      const init = capture(B, name);
      assert.equal(capture(A, name).initialPassed, true, `${name}: the closed dialog passes`);
      assert.equal(open.status, 'failed');
      assert.equal(init.initialPassed, false);
      assert.equal(open.clippedDialogs.length, 1, `${name}: the opened dialog is clipped`);
      assert.deepEqual(open.clippedDialogs, init.clippedDialogs, `${name} clippedDialogs`);
      assert.deepEqual(clipped(open.failures), clipped(init.initial.failures), `${name} verdict`);
      assert.equal(open.overflowPx, init.overflowPx);
    }
  });

  test('same size at different DPRs keeps both screenshots', async () => {
    const r = await cv([fx('steps/labels.html'), '--size', '960x600@1x,960x600@2x']);
    expectExit(r, 0);
    assert.deepEqual(pngSize(path.join(r.dir, '960x600-1x--hero.png')), [960, 600]);
    assert.deepEqual(pngSize(path.join(r.dir, '960x600-2x--hero.png')), [1920, 1200]);
  });

  test('@scope sets are the same in either order; out-of-scope chains are skipped', async () => {
    const steps = ['--steps', '@960x480 all: wait 0', '--steps', '@960x480:desktop d: wait 0', '--steps', '@960x480@1x one: wait 0', '--steps', '@960x480@1x:mobile m: wait 0'];
    const sizes = ['960x480@1x:desktop', '960x480@2x:desktop', '960x480@1x:mobile'];
    const expected = {
      '960x480-1x-desktop': { all: 'passed', d: 'passed', one: 'passed', m: 'skipped' },
      '960x480-2x-desktop': { all: 'passed', d: 'passed', one: 'skipped', m: 'skipped' },
      '960x480-1x-mobile': { all: 'passed', d: 'skipped', one: 'passed', m: 'passed' },
    };
    for (const order of [sizes, [...sizes].reverse()]) {
      const r = await cv([fx('steps/labels.html'), '--size', order.join(','), ...steps]);
      expectExit(r, 0);
      for (const [fileId, want] of Object.entries(expected)) {
        const c = capture(r, fileId);
        assert.ok(c, `${fileId} in ${order.join(',')}`);
        const got = Object.fromEntries(c.screenshots.states.map((s) => [s.label, s.status]));
        assert.deepEqual(got, want, `${fileId} in ${order.join(',')}`);
      }
    }
  });

  test('device mode suffix drives hover/pointer media and file names', async () => {
    const r = await cv([fx('overflow/media.html'), '--size', '960x480:desktop,960x480:mobile']);
    expectExit(r, 0);
    assert.deepEqual(capture(r, '960x480-desktop').media, { hover: true, coarse: false });
    assert.deepEqual(capture(r, '960x480-mobile').media, { hover: false, coarse: true });
    assert.ok(fs.existsSync(path.join(r.dir, '960x480-desktop--hero.png')));
    assert.ok(fs.existsSync(path.join(r.dir, '960x480-mobile--hero.png')));
  });

  test('a step that only works on phones fails on desktop unless scoped with @mobile', async () => {
    const plain = await cv([fx('steps/mobile-go.html'), '--size', '960x600,mobile', '--steps', 'go: click #go; expect #done']);
    expectExit(plain, 2);
    assert.equal(stateOf(capture(plain, '960x600'), 'go').status, 'failed');
    assert.match(stateOf(capture(plain, '960x600'), 'go').reason, /hidden|not visible|display/i);
    assert.match(plain.stdout, /\[STATE FAIL\] 960x600 #1 "go"/);
    assert.equal(stateOf(capture(plain, 'mobile'), 'go').status, 'passed');

    const scoped = await cv([fx('steps/mobile-go.html'), '--size', '960x600,mobile', '--steps', '@mobile go: click #go; expect #done']);
    expectExit(scoped, 0);
    assert.equal(stateOf(capture(scoped, '960x600'), 'go').status, 'skipped');
    assert.equal(stateOf(capture(scoped, 'mobile'), 'go').status, 'passed');
  });

  test('hover: real pointer on desktop; N/A on touch, where the rest of the chain still runs', async () => {
    const desk = await cv([fx('steps/hover.html'), '--size', '960x600', '--steps', 'hov: hover #hov; expect #flag']);
    expectExit(desk, 0);

    const mixed = await cv([fx('steps/hover.html'), '--size', '960x600,mobile', '--steps', 'hov: hover #hov; wait 150']);
    expectExit(mixed, 0);
    assert.equal(stateOf(capture(mixed, '960x600'), 'hov').status, 'passed');
    assert.equal(stateOf(capture(mixed, 'mobile'), 'hov').status, 'n/a');
    assert.equal(stateOf(capture(mixed, 'mobile'), 'hov').path, null, 'an N/A chain leaves no verified screenshot');
    assert.match(mixed.stdout, /\[PASS\] mobile .*states=0\/0 \(1 n\/a\)/, 'the console header must not read an N/A-only viewport as verified');

    const tap = await cv([fx('steps/hover.html'), '--size', 'mobile', '--steps', 't: hover #hov; click #tap; expect #tapped']);
    expectExit(tap, 0);
    const actions = stateOf(capture(tap), 't').actions;
    assert.deepEqual(
      actions.map((a) => a.status),
      ['n/a', 'done', 'done'],
    );
    assert.equal(actions[1].input, 'touch');
  });

  test('labels: repeats and reserved names never overwrite each other', async () => {
    const r = await cv([
      fx('steps/labels.html'),
      '--size',
      '960x600',
      ...['click #go', 'wait 50', 'hero: click #go', 'foo: wait 0', 'foo: wait 0', 'foo-2: wait 0', '打开: wait 0'].flatMap((s) => ['--steps', s]),
    ]);
    expectExit(r, 0);
    for (const id of ['state', 'state-2', 'hero-2', 'foo', 'foo-2', 'foo-2-2', 'state-3', 'hero', 'full']) {
      assert.ok(fs.existsSync(path.join(r.dir, `960x600--${id}.png`)), id);
    }
    assert.equal(capture(r).screenshots.states[6].label, '打开');
  });

  // --- click / fill / key / scroll / expect fidelity ------------------------------------------

  test('click refuses hidden, covered, disabled, and fieldset-disabled targets without dispatching', async () => {
    const cases = [
      ['#hidden', /hidden|not visible|display/i],
      ['#covered', /cover/i],
      ['#disabled', /disabled/i],
      ['#fs', /disabled/i],
    ];
    for (const [sel, why] of cases) {
      const r = await cv([fx('steps/click.html'), '--size', '960x600', '--steps', `c: click ${sel}`]);
      expectExit(r, 2);
      const s = stateOf(capture(r), 'c');
      assert.equal(s.status, 'failed', sel);
      assert.match(s.reason, why, sel);
      if (sel === '#covered') assert.match(JSON.stringify(s.actions), /div#cover/);
      assert.doesNotMatch(JSON.stringify(capture(r).consoleErrors), /UNEXPECTED/, `${sel} received a click`);
    }
    const ok = await cv([fx('steps/click.html'), '--size', '960x600', '--steps', 'c: click #ok']);
    expectExit(ok, 2);
    assert.match(JSON.stringify(stateOf(capture(ok), 'c').consoleErrors), /EXPECTED ok clicked/, 'the allowed click really landed');

    const first = await cv([fx('steps/first-of-type.html'), '--size', '960x600', '--steps', 'click button:first-of-type; expect #done']);
    expectExit(first, 0);
  });

  test('a failing action stops only its own viewport: later chains not-run, no state shot, other viewports finish', async () => {
    const r = await cv([fx('steps/hover.html'), '--size', '960x600,mobile', '--steps', '@desktop x: click #nope', '--steps', 'y: wait 0']);
    expectExit(r, 2);
    const desk = capture(r, '960x600');
    const x = stateOf(desk, 'x');
    assert.equal(x.status, 'failed');
    assert.match(x.reason, /no element matches #nope/);
    assert.equal(x.path, null, 'a broken chain must not leave a verified-looking screenshot');
    assert.equal(fs.existsSync(path.join(r.dir, '960x600--x.png')), false);
    assert.equal(stateOf(desk, 'y').status, 'not-run');
    assert.match(stateOf(desk, 'y').reason, /chain #1 "x" failed/);
    assert.equal(desk.passed, false);
    const phone = capture(r, 'mobile');
    assert.equal(stateOf(phone, 'x').status, 'skipped');
    assert.equal(stateOf(phone, 'y').status, 'passed', 'the other viewport still runs its chains');
    assert.ok(fs.existsSync(stateOf(phone, 'y').path));
    assert.match(r.stdout, /\[FAIL\] 960x600 .*states=0\/1 \(1 not-run\)/);
    assert.match(r.stdout, /\[PASS\] mobile .*states=1\/1 \(1 skipped\)/);
  });

  test('keyboard: Enter and Space activate once; Enter submits a form once', async () => {
    for (const key of ['Enter', 'Space']) {
      const r = await cv([fx('steps/kb-enter.html'), '--size', '960x600', '--steps', `k: key ${key}; expect #out[data-n="1"]`]);
      expectExit(r, 0);
    }
    const submit = await cv([fx('steps/kb-submit.html'), '--size', '960x600', '--steps', 'k: key Enter; expect #out[data-n="1"]']);
    expectExit(submit, 0);
  });

  test('fill: values keep spaces, select needs an enabled option, refusals exit 2', async () => {
    const ok = await cv([fx('steps/fill.html'), '--size', '960x600', '--steps', 'f: fill #name hello  world; expect #echo; expect #changed; fill #sel a; expect #picked[data-v="a"]']);
    expectExit(ok, 0);
    assert.equal(stateOf(capture(ok), 'f').actions[0].value, 'hello  world');
    for (const [spec, why] of [
      ['fill #ro x', /read-?only/i],
      ['fill #dis x', /disabled/i],
      ['fill #div x', /./],
      ['fill #sel b', /disabled/i],
      ['fill #sel zzz', /option/i],
    ]) {
      const r = await cv([fx('steps/fill.html'), '--size', '960x600', '--steps', `f: ${spec}`]);
      expectExit(r, 2);
      assert.match(stateOf(capture(r), 'f').reason, why, spec);
      assert.doesNotMatch(JSON.stringify(capture(r).consoleErrors), /UNEXPECTED/, spec);
    }
  });

  test('scroll uses real scrolling only (no synthetic events) and settles', async () => {
    const r = await cv([
      fx('steps/scroll.html'),
      '--size',
      '960x600',
      '--steps',
      's: scroll 200; expect body[data-y="200"]; expect body[data-synthetic="0"]; expect body:not([data-trusted="0"]); scroll #target; scroll #target; expect body[data-synthetic="0"]',
    ]);
    expectExit(r, 0);
  });

  test('expect: visual visibility, strict negation, polling, and invalid selectors', async () => {
    const pass = await cv([
      fx('steps/expect.html'),
      '--size',
      '960x600',
      '--steps',
      'e: expect .multi; expect !#hid; expect !#dlg; expect #pe; click #slow; expect #late',
    ]);
    expectExit(pass, 0);
    for (const spec of ['expect !.multi', 'expect !#pe', 'expect #hid']) {
      const r = await cv([fx('steps/expect.html'), '--size', '960x600', '--steps', `e: ${spec}`]);
      expectExit(r, 2);
      assert.equal(stateOf(capture(r), 'e').actions[0].error, 'expectation-failed', spec);
    }
    const invalid = await cv([fx('steps/expect.html'), '--size', '960x600', '--steps', 'e: expect ![']);
    expectExit(invalid, 2);
    assert.equal(stateOf(capture(invalid), 'e').actions[0].error, 'invalid-selector');

    const empty = await cv([fx('steps/empty-callback.html'), '--size', '960x600', '--steps', 'open: click #open; expect #panel']);
    expectExit(empty, 2);
    assert.match(stateOf(capture(empty), 'open').reason, /expect #panel/);
  });

  test('Escape focus check is not masked by a later click nor tripped by typed text', async () => {
    const r = await cv([fx('steps/escape.html'), '--size', '960x600', '--steps', 'esc: click #open; key Escape; click #open']);
    assert.match(JSON.stringify(stateOf(capture(r), 'esc').advisories), /focus dropped to <body> after Escape \(action 2\)/);
    const typed = await cv([fx('steps/escape.html'), '--size', '960x600', '--steps', 't: fill #t key Escape']);
    assert.doesNotMatch(JSON.stringify(capture(typed)), /focus dropped/);
  });

  // --- overflow, viewport fidelity, contrast, CJK -----------------------------------------------

  test('mobile overflow and layout width: meta / no meta / quirks mode', async () => {
    const wide = await cv([fx('overflow/wide-meta.html'), '--size', 'mobile']);
    expectExit(wide, 2);
    const w = capture(wide);
    assert.equal(w.overflowPx, w.layout.scrollWidth - w.layout.clientWidth);
    assert.ok(w.overflowPx > 0);
    assert.deepEqual(w.viewport, { width: 390, height: 844 });
    assert.equal(w.visualViewport.width, 390);
    assert.notEqual(w.window.innerWidth, w.visualViewport.width, 'inner and visualViewport are reported separately');
    assert.match(JSON.stringify(w.advisories), /Mobile button/);

    const noMeta = await cv([fx('overflow/wide-nometa.html'), '--size', 'mobile']);
    expectExit(noMeta, 2);
    assert.ok(capture(noMeta).layoutWidthMismatch, 'missing viewport meta is reported');

    const fitNoMeta = await cv([fx('overflow/fit-nometa.html'), '--size', 'mobile,960x600']);
    expectExit(fitNoMeta, 2);
    assert.equal(capture(fitNoMeta, 'mobile').passed, false);
    assert.equal(capture(fitNoMeta, '960x600').passed, true);

    for (const page of ['overflow/fit-meta.html', 'overflow/quirks-ok.html', 'overflow/quirks-null.html']) {
      const r = await cv([fx(page), '--size', 'mobile,960x600']);
      expectExit(r, 0);
    }
  });

  test('contrast: every low-contrast sample is reported, dark oklch canvases pass', async () => {
    const c = await cv([fx('contrast/contrast.html'), '--size', '1280x720']);
    expectExit(c, 2);
    const found = texts(capture(c).contrastFails).join(' | ');
    for (const id of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7']) assert.match(found, new RegExp(`\\b${id}\\b`), id);

    const a = await cv([fx('contrast/samples-a.html'), '--size', '1280x720']);
    const aTexts = texts(capture(a).contrastFails).join(' | ');
    for (const t of ['E1', '买', '删', '逐']) assert.ok(aTexts.includes(t), t);

    const b = await cv([fx('contrast/samples-b.html'), '--size', '1280x720']);
    const bTexts = texts(capture(b).contrastFails);
    for (const t of ['E4', 'E5', '+', '×', 'later light text']) assert.ok(bTexts.some((x) => x.includes(t)), t);
    assert.ok(!bTexts.some((x) => x.includes('E6')), 'opacity 0 is not sampled');
    assert.ok(!bTexts.some((x) => x.includes('›')), 'decorative arrow is skipped');

    const tag = await cv([fx('contrast/cobalt-tag.html'), '--size', '960x600']);
    expectExit(tag, 2);
    assert.deepEqual(texts(capture(tag).contrastFails), ['活泼、大胆']);

    for (const page of ['contrast/dark-oklch.html', 'contrast/tailwind-dark.html']) {
      const r = await cv([fx(page), '--size', '1280x720']);
      expectExit(r, 0);
    }
  });

  test('CJK split advisory: rotated display type is not a split; real splits still are', async (t) => {
    if (linuxWithoutCjkFont()) {
      if (!process.env.CI) return t.skip('no CJK font installed (fc-list :lang=zh is empty)');
      assert.fail('CI must install a CJK font (e.g. fonts-noto-cjk): the CJK checks measure real glyphs');
    }
    const rotated = await cv([fx('cjk/rotated.html'), '--size', '1440x900,1280x720,390x844']);
    expectExit(rotated, 0);
    assert.doesNotMatch(JSON.stringify(rotated.report), /CJK word split/);
    for (const page of ['cjk/split.html', 'cjk/inert-copy.html', 'cjk/icon.html']) {
      const r = await cv([fx(page), '--size', '1280x720']);
      assert.match((capture(r).advisories || []).join('\n'), /CJK word split across heading lines: "随 \/ 便"/, page);
    }
  });

  // --- isolation between viewports, the full shot, and side effects ---------------------------

  test('type advisories: crushed ellipsis and too many sizes are reported; ordinary ellipsis and inline code are not', async () => {
    const bad = (capture(await cv([fx('type/bad.html'), '--size', '1280x720'])).advisories || []).join('\n');
    assert.match(bad, /Text cut to a character or two \(3 elements, e\.g\. "Chrome 浏览器"\)/);
    assert.match(bad, /13 different font sizes on one screen/);
    const ok = (capture(await cv([fx('type/ok.html'), '--size', '1280x720'])).advisories || []).join('\n');
    assert.doesNotMatch(ok, /Text cut to|different font sizes/);
  });

  test('--surface runs only the declared page type, as advisories on the loaded page', async () => {
    const run = async (page, ...args) => {
      const r = await cv([fx(page), '--size', '1280x720,mobile', ...args]);
      expectExit(r, 0);
      return { r, wide: (capture(r).advisories || []).join('\n'), phone: (capture(r, 'mobile').advisories || []).join('\n') };
    };
    const HEADLINE = /Landing headline is barely larger/;
    const LINES = /Reading lines are too long/;
    const small = await run('surface/landing-small.html', '--surface', 'landing');
    assert.match(small.wide, HEADLINE);
    assert.doesNotMatch(small.phone, HEADLINE);
    assert.equal(small.r.report.surface, 'landing');
    assert.doesNotMatch((await run('surface/landing-small.html')).wide, HEADLINE);
    assert.doesNotMatch((await run('surface/landing-ok.html', '--surface', 'landing')).wide, HEADLINE);
    const wide = await run('surface/article-wide.html', '--surface', 'article');
    assert.match(wide.wide, LINES);
    assert.doesNotMatch(wide.phone, LINES);
    assert.doesNotMatch((await run('surface/article-wide.html', '--surface', 'landing')).wide, LINES);
    assert.doesNotMatch((await run('surface/article-ok.html', '--surface', 'article')).wide, LINES);
  });

  test('each viewport starts from a fresh browser context', async () => {
    const mixed = await cv([fx('isolation/order.html'), '--size', '960x600,mobile', '--steps', 'open: click #go']);
    const alone = await cv([fx('isolation/order.html'), '--size', 'mobile']);
    assert.equal(capture(mixed, 'mobile').contrastFailCount, 1);
    assert.equal(capture(alone, 'mobile').contrastFailCount, 1);
    assert.equal(capture(mixed, '960x600').contrastFailCount, 0);

    const store = await cv([fx('isolation/store.html'), '--size', '960x600,mobile']);
    expectExit(store, 0);
  });

  test('full-page shot and bottom-bar scrolling never leak into audited states', async () => {
    const withSteps = await cv([fx('isolation/red.html'), '--size', '960x600', '--steps', 's: wait 0']);
    expectExit(withSteps, 0);
    const a = capture(withSteps);
    assert.deepEqual(a.consoleErrors, []);
    assert.equal(a.screenshots.fullInfo.source, 'side-page');
    assert.match(JSON.stringify(a.sidePage), /scroll listener fired/);

    const noSteps = await cv([fx('isolation/red.html'), '--size', '960x600']);
    expectExit(noSteps, 0);
    const b = capture(noSteps);
    assert.deepEqual(b.consoleErrors, []);
    assert.equal(b.screenshots.fullInfo.source, 'main-page-after-seal');
    assert.match(JSON.stringify(b.sideEffect), /scroll listener fired/);

    const single = await cv([fx('isolation/red-single.html'), '--size', '960x600']);
    expectExit(single, 0);
    assert.equal(capture(single).screenshots.fullInfo.source, 'hero');
    assert.ok(fs.readFileSync(path.join(single.dir, '960x600--hero.png')).equals(fs.readFileSync(path.join(single.dir, '960x600--full.png'))));

    const counter = await cv([fx('isolation/counter.html'), '--size', '960x600', '--steps', 's: wait 0; expect body[data-scroll="0"][data-resize="0"]']);
    expectExit(counter, 0);
    assert.deepEqual(capture(counter).consoleErrors, []);
    const control = await cv([fx('isolation/counter.html'), '--size', '960x600', '--steps', 's: scroll 200']);
    expectExit(control, 2);
    assert.match(JSON.stringify(stateOf(capture(control), 's').consoleErrors), /PROBE scroll/);

    const tall = await cv([fx('isolation/tall-capped.html'), '--size', '960x600']);
    expectExit(tall, 0);
    const info = capture(tall).screenshots.fullInfo;
    assert.equal(info.capped, true);
    assert.equal(info.capturedHeight, 10000);
    assert.deepEqual(pngSize(path.join(tall.dir, '960x600--full.png')), [1920, 20000]);
  });

  // --- modal layers, overlays, occlusion ---------------------------------------------------

  test('modal layer follows the top dialog, then the one restored beneath it', async () => {
    const r = await cv([fx('modal/reverse.html'), '--size', '960x600', '--steps', 'closeA: click #a-close; expect !#A']);
    expectExit(r, 0);
    assert.equal(capture(r).modalLayer.element, 'dialog#A');
    assert.equal(stateOf(capture(r), 'closeA').modalLayer.element, 'dialog#B');

    const banner = await cv([fx('modal/reverse-banner.html'), '--size', '960x600']);
    expectExit(banner, 2);
    assert.deepEqual(capture(banner).occluded, [{ target: 'Covered in A', by: 'div#banner' }]);

    expectExit(await cv([fx('modal/dialog.html'), '--size', '960x600']), 0);
  });

  test('dropdown opened by a real click and closed again: asserted both ways, no cross-layer noise', async () => {
    const r = await cv([
      fx('overlay/dropdown.html'),
      '--size',
      '1280x720,mobile',
      '--steps',
      'menu: click #m; expect #menu',
      '--steps',
      'closed: click #m; expect !#menu',
    ]);
    expectExit(r, 0);
    for (const c of r.report.captures) {
      for (const label of ['menu', 'closed']) {
        const s = stateOf(c, label);
        assert.equal(s.status, 'passed', `${c.name} ${label}`);
        assert.deepEqual(s.overlapping, []);
        assert.deepEqual(s.occluded, []);
      }
    }
    expectExit(await cv([fx('overlay/dropdown-open.html'), '--size', '1280x720']), 0);
  });

  test('real overlaps and blocked overlay controls are still reported', async () => {
    const inline = await cv([fx('overlay/inline-listbox.html'), '--size', '960x600']);
    expectExit(inline, 2);
    assert.ok(capture(inline).overlapping.length >= 1);
    const internal = await cv([fx('overlay/internal.html'), '--size', '960x600']);
    expectExit(internal, 2);
    const blocked = await cv([fx('overlay/blocked.html'), '--size', '960x600']);
    expectExit(blocked, 2);
    assert.ok(capture(blocked).occluded.length >= 1);
    const banner = await cv([fx('overlay/menu-banner.html'), '--size', '960x600', '--steps', 'open: click #m; expect #menu']);
    expectExit(banner, 2);
    assert.match(JSON.stringify(stateOf(capture(banner), 'open').occluded), /Item B/);
  });

  test('occlusion that only appears after a step is caught like the preloaded one', async () => {
    const step = await cv([fx('occlusion/occl.html'), '--size', '1280x720', '--steps', 'banner: click #go; expect #bn']);
    const preloaded = await cv([fx('occlusion/occl-on.html'), '--size', '1280x720']);
    expectExit(step, 2);
    expectExit(preloaded, 2);
    const a = stateOf(capture(step), 'banner').occluded.map((o) => o.target);
    const b = capture(preloaded).occluded.map((o) => o.target);
    assert.ok(a.includes('Save draft'));
    assert.deepEqual(a, b);
  });

  // --- resources, fonts, navigation (local HTTP fixtures) -----------------------------------

  test('documents: status, redirects, favicon noise, and unreachable targets', async () => {
    for (const p of ['/ok', '/301', '/chain', '/favicon-page']) expectExit(await cv([url(p), '--size', '960x600']), 0);
    for (const p of ['/404', '/500']) {
      const r = await cv([url(p), '--size', '960x600']);
      expectExit(r, 2);
      assert.match(capture(r).initial.failures.join(' '), /navigation failed/);
    }
    const down = await cv(['http://127.0.0.1:9/', '--size', '960x600,mobile']);
    expectExit(down, 2);
    assert.equal(down.report.captures.length, 2);
    for (const c of down.report.captures) assert.ok(c.navigation.error, `${c.name} names the navigation failure`);
  });

  test('critical resources fail by type; slow ones are waited for; hangs time out against the budget', async () => {
    const local = await cv([fx('network/network.html'), '--size', '960x600']);
    expectExit(local, 2);
    const msgs = capture(local).initial.failures.join('\n');
    for (const re of [/stylesheet .*missing\.css returned 404/, /script .*missing\.js returned 404/, /image .*missing-bg\.png returned 404/, /webfont load failed: Brand/]) {
      assert.match(msgs, re);
    }
    expectExit(await cv([url('/slow-ok-page'), '--size', '960x600']), 0);
    const slow404 = await cv([url('/slow-404-page'), '--size', '960x600']);
    expectExit(slow404, 2);
    assert.match(capture(slow404).initial.failures.join(' '), /slow\.js.*404/);
    const brokenLater = await cv([url('/broken-later-page'), '--size', '960x600']);
    expectExit(brokenLater, 2);
    assert.match(JSON.stringify(capture(brokenLater).brokenImages), /missing\.png/);

    // Long enough for a loaded CI machine to receive the document, short enough to keep the test quick
    const budget = { FORMA_RESOURCE_TIMEOUT_MS: '5000' };
    const hang = await cv([url('/hang-page'), '--size', '960x600'], { env: budget });
    expectExit(hang, 2);
    assert.equal(hang.report.resourceBudgetMs, 5000);
    assert.match(capture(hang).initial.failures.join(' '), /hang\.js timed out/);
    const hangSteps = await cv([url('/hang-page'), '--size', '960x600', '--steps', 's: wait 0'], { env: budget });
    assert.equal(stateOf(capture(hangSteps), 's').status, 'passed', 'the timed-out request stays with the initial state');
  });

  test('webfonts: multi-src fallback passes, all-failing and non-font files fail, slow fonts are awaited', async () => {
    for (const p of ['/font-good-page', '/font-fallback-page', '/font-slow-page']) expectExit(await cv([url(p), '--size', '960x600']), 0);
    for (const p of ['/font-html-page', '/font-allfail-page']) {
      const r = await cv([url(p), '--size', '960x600']);
      expectExit(r, 2);
      assert.match(capture(r).initial.failures.join(' '), /webfont load failed: T/);
    }
  });

  test('failures land on the state that caused them; navigation is followed, not replayed', async () => {
    const late = await cv([url('/late-page'), '--size', '960x600', '--steps', 'start: click #go', '--steps', 'second: wait 0']);
    expectExit(late, 2);
    const c = capture(late);
    assert.equal(c.initialPassed, true);
    assert.equal(stateOf(c, 'start').status, 'failed');
    assert.match(stateOf(c, 'start').failures.join(' '), /slow\.js.*404/);
    assert.equal(stateOf(c, 'second').status, 'passed');

    const nav = await cv([url('/nav-page'), '--size', '960x600', '--steps', 'go: click #go; expect #ok-page']);
    expectExit(nav, 0);
    assert.match(stateOf(capture(nav), 'go').url, /\/ok$/);
    for (const p of ['/nav-404-page', '/nav-error-page']) {
      const r = await cv([url(p), '--size', '960x600', '--steps', 'go: click #go']);
      expectExit(r, 2);
      assert.equal(stateOf(capture(r), 'go').status, 'failed', p);
    }
    const hash = await cv([url('/hash-page'), '--size', '960x600', '--steps', 'go: click #go; expect #section']);
    expectExit(hash, 0);
    assert.match(stateOf(capture(hash), 'go').url, /#section$/);
    expectExit(await cv([url('/stream-page'), '--size', '960x600', '--steps', 'go: click #go; expect #done']), 0);

    const before = srv.counts.submit;
    const form = await cv([url('/form-page'), '--size', '960x600', '--steps', 'go: click #next; expect #new-page']);
    expectExit(form, 0);
    assert.equal(srv.counts.submit - before, 1, 'the form was submitted exactly once');
  });

  test('folder targets resolve to index.html with or without --root', async () => {
    const dir = fx('local-dir/sub');
    expectExit(await cv([dir, '--size', '960x600', '--root', fx('local-dir')]), 0);
    expectExit(await cv([dir, '--size', '960x600']), 0);
    expectExit(await cv([path.join(dir, 'index.html'), '--size', '960x600']), 0);
  });
});
