import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

import { launchChrome, startLocalStaticServer } from '../skills/forma-ui/scripts/chrome_cdp.mjs';

const ROOT = path.resolve('.');
const FIXTURE = path.join(ROOT, 'tests/fixtures/safe-triangle/index.html');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Delays in safe-triangle.js: open 110ms, close 220ms, deferred parent switch 280ms
const PAST_ALL_DELAYS_MS = 450;

const CLOSED = { hidden: true, dataOpen: 'false', expanded: 'false', active: [], selected: [] };

test('Safe Triangle destroy() is a full, silent, idempotent teardown in every timing state', { timeout: 120000 }, async (t) => {
  const server = await startLocalStaticServer(ROOT);
  const browser = await launchChrome({});
  try {
    const page = await browser.cdp.createPage();
    await page.setViewport(1024, 700, 1, false);
    await page.navigate(server.urlFor(FIXTURE));
    const ev = (expr) => page.evaluate(expr);
    for (let i = 0; i < 50 && !(await ev('window.ready === true')); i++) await sleep(50);
    assert.equal(await ev('window.ready === true'), true, 'fixture module did not load');

    const calls = (name) => ev(`JSON.parse(JSON.stringify(window.instances[${JSON.stringify(name)}].calls))`);
    const domState = () => ev('window.domState()');
    const isOpen = (name) => ev(`window.instances[${JSON.stringify(name)}].menu.isOpen()`);

    // Poke every input path and public method of a destroyed instance; none may reach its callbacks
    const pokeEverything = async (name) => {
      await ev(`(() => {
        const { menu } = window.instances[${JSON.stringify(name)}];
        const $ = (id) => document.getElementById(id);
        pointer('pointerenter', $('trigger'), 40, 30);
        $('trigger').click();
        pointer('pointermove', document.querySelector('[data-menu-parent="a"]'), 40, 80);
        pointer('pointermove', document.querySelector('[data-menu-parent="b"]'), 150, 110);
        document.querySelector('[data-menu-parent="c"]').click();
        pointer('pointerenter', $('sub'), 300, 150);
        pointer('pointerleave', $('menu'), 500, 500);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        $('outside').click();
        menu.open('b');
        menu.close();
        menu.open();
        return true;
      })()`);
      await sleep(PAST_ALL_DELAYS_MS);
    };

    const scenarios = {
      // already open (with a selected parent)
      open: `(() => { const { menu } = instances.s; menu.open(); return menu.isOpen(); })()`,
      // hover started, open timer pending (110ms)
      'pending open': `(() => { pointer('pointerenter', document.getElementById('trigger'), 40, 30); return instances.s.menu.isOpen(); })()`,
      // open, then pointer left the trigger: close timer pending (220ms)
      'pending close': `(() => { const { menu } = instances.s; menu.open(); pointer('pointerleave', document.getElementById('trigger'), 40, 55); return menu.isOpen(); })()`,
      // open on A, then a diagonal move over B inside the triangle: deferred switch pending (280ms)
      'deferred parent switch': `(() => {
        const { menu } = instances.s;
        menu.open('a');
        pointer('pointermove', document.querySelector('[data-menu-parent="a"]'), 40, 80);
        pointer('pointermove', document.querySelector('[data-menu-parent="b"]'), 150, 110);
        return menu.isOpen();
      })()`,
    };

    for (const [label, setup] of Object.entries(scenarios)) {
      await t.test(`destroy while ${label}`, async () => {
        await ev(`(() => {
          for (const inst of Object.values(window.instances)) inst.menu.destroy();
          window.instances = {};
          const menu = document.getElementById('menu');
          menu.hidden = true;
          delete menu.dataset.open;
          document.getElementById('trigger').setAttribute('aria-expanded', 'false');
          for (const li of document.querySelectorAll('#parents li')) { li.classList.remove('is-active'); li.removeAttribute('aria-selected'); }
          return mount('s');
        })()`);
        await ev(setup);
        if (label === 'deferred parent switch') {
          const before = await domState();
          assert.deepEqual(before.active, ['a'], 'the switch to B must still be pending before destroy');
        }
        const baseline = await calls('s');

        await ev('instances.s.menu.destroy()');
        // synchronous reset, before any timer could fire
        assert.equal(await isOpen('s'), false);
        const now = await domState();
        assert.equal(now.hidden, true, `${label}: menu still visible right after destroy`);
        assert.equal(now.expanded, 'false');
        assert.deepEqual(now.active, []);
        assert.deepEqual(now.selected, []);
        assert.deepEqual(await calls('s'), baseline, `${label}: destroy() itself must not call back`);

        await sleep(PAST_ALL_DELAYS_MS);
        assert.equal(await isOpen('s'), false, `${label}: a pending timer reopened the menu`);
        const later = await domState();
        assert.equal(later.hidden, true);
        assert.equal(later.expanded, 'false');
        assert.deepEqual(later.active, [], `${label}: a pending switch selected a parent after destroy`);

        await pokeEverything('s');
        assert.deepEqual(await calls('s'), baseline, `${label}: a destroyed instance still received input`);
        assert.equal(await isOpen('s'), false);
        assert.equal((await domState()).hidden, true);

        // idempotent
        await ev('instances.s.menu.destroy(); instances.s.menu.destroy(); true');
        assert.deepEqual(await calls('s'), baseline);
      });
    }

    await t.test('closed state after open-then-destroy matches a never-opened menu', async () => {
      await ev(`(() => { mount('x'); instances.x.menu.open('b'); instances.x.menu.destroy(); return true; })()`);
      const state = await domState();
      assert.deepEqual(state, CLOSED);
    });

    await t.test('remount on the same elements: one onOpenChange per click, old instance silent', async () => {
      await ev(`(() => {
        for (const inst of Object.values(window.instances)) inst.menu.destroy();
        mount('first');
        instances.first.menu.open();
        instances.first.menu.destroy();
        mount('second');
        return true;
      })()`);
      const firstBefore = await calls('first');
      await ev(`document.getElementById('trigger').click(); true`);
      await sleep(30);
      assert.deepEqual((await calls('second')).open, [true]);
      assert.equal(await isOpen('second'), true);
      await ev(`document.getElementById('trigger').click(); true`);
      await sleep(30);
      assert.deepEqual((await calls('second')).open, [true, false]);
      assert.deepEqual(await calls('first'), firstBefore, 'the destroyed instance reacted to clicks');
      await ev('instances.second.menu.destroy(); true');
    });
  } finally {
    await browser.close();
    await server.close();
  }
});
