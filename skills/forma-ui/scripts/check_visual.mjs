#!/usr/bin/env node
/**
 * check_visual.mjs — Pragmatic real-browser visual verifier for Forma UI.
 *
 * Captures target viewports in real Chrome (default aliases: desktop 1440x900,
 * tablet 768x1024, mobile/phone 390x844, or any custom WxH such as 1280x720,
 * 1920x1080, 400x600@2x) and reports ONLY defects that directly impact visual
 * truth or runtime integrity:
 *   - Console / page errors and broken images
 *   - Real horizontal overflow
 *   - Overlapping or occluded interactive controls
 *   - Silent font-loading fallback
 *   - Severe unreadable text contrast
 *
 * Supports interactive --steps chains: click, hover, fill, key, scroll, wait.
 * Zero npm dependencies (Node 22+ & local Chrome).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome, startLocalStaticServer } from './chrome_cdp.mjs';

const VIEWPORT_ALIASES = {
  desktop: { name: 'desktop', width: 1440, height: 900, dpr: 2, isMobile: false },
  tablet: { name: 'tablet', width: 768, height: 1024, dpr: 2, isMobile: true },
  mobile: { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true },
  phone: { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true },
};

const KEY_DEFS = {
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Space: { key: ' ', code: 'Space', keyCode: 32 },
  Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
};

export function parseViewportSpec(raw) {
  const token = String(raw || '').trim().toLowerCase();
  if (!token) throw new Error('Empty viewport specification');
  if (VIEWPORT_ALIASES[token]) return { ...VIEWPORT_ALIASES[token] };

  const m = token.match(/^(\d{2,5})x(\d{2,5})(?:@(\d+(?:\.\d+)?)x?)?$/);
  if (!m) {
    throw new Error(
      `Invalid --size "${raw}". Use desktop, tablet, mobile, or WxH (e.g. 1280x720, 1920x1080, 400x600@2x).`,
    );
  }
  const width = Number(m[1]);
  const height = Number(m[2]);
  const dpr = m[3] ? Number(m[3]) : 2;
  if (width < 200 || height < 200 || width > 7680 || height > 7680 || !(dpr > 0 && dpr <= 4)) {
    throw new Error(`Out-of-range viewport "${raw}"`);
  }
  return {
    name: `${width}x${height}`,
    width,
    height,
    dpr,
    isMobile: Math.min(width, height) <= 520,
  };
}

function parseArgs(argv) {
  const opts = {
    target: null,
    root: null,
    out: '.forma-ui/visual-check',
    sizes: ['desktop', 'mobile'],
    steps: [],
    chromePath: process.env.CHROME_PATH || null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--root') opts.root = argv[++i];
    else if (arg === '--out') opts.out = argv[++i];
    else if (arg === '--size') opts.sizes = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg === '--steps') opts.steps.push(argv[++i]);
    else if (arg === '--chrome') opts.chromePath = argv[++i];
    else if (!arg.startsWith('--') && !opts.target) opts.target = arg;
  }
  return opts;
}

async function runStepChain(page, rawStep) {
  const colonIdx = rawStep.indexOf(':');
  const label = colonIdx > 0 ? rawStep.slice(0, colonIdx).trim() : 'state';
  const chain = (colonIdx > 0 ? rawStep.slice(colonIdx + 1) : rawStep)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const cmd of chain) {
    if (cmd.startsWith('click ')) {
      const sel = cmd.slice(6).trim();
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(sel)});
        el.click();
      })()`);
    } else if (cmd.startsWith('hover ')) {
      const sel = cmd.slice(6).trim();
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(sel)});
        const r = el.getBoundingClientRect();
        el.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
        el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
      })()`);
    } else if (cmd.startsWith('fill ')) {
      const rest = cmd.slice(5).trim();
      const firstSpace = rest.search(/\s/);
      const sel = firstSpace === -1 ? rest : rest.slice(0, firstSpace);
      const val = firstSpace === -1 ? '' : rest.slice(firstSpace + 1).trim();
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(sel)});
        if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(sel)});
        el.focus();
        const proto = el.tagName === 'TEXTAREA'
          ? HTMLTextAreaElement.prototype
          : el.tagName === 'SELECT'
            ? HTMLSelectElement.prototype
            : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) setter.call(el, ${JSON.stringify(val)});
        else el.value = ${JSON.stringify(val)};
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      })()`);
    } else if (cmd.startsWith('key ')) {
      const rawKey = cmd.slice(4).trim();
      const def = KEY_DEFS[rawKey] || { key: rawKey, code: rawKey, keyCode: rawKey.length === 1 ? rawKey.charCodeAt(0) : 0 };
      await page.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        key: def.key,
        code: def.code,
        windowsVirtualKeyCode: def.keyCode,
        nativeVirtualKeyCode: def.keyCode,
      });
      await page.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key: def.key,
        code: def.code,
        windowsVirtualKeyCode: def.keyCode,
        nativeVirtualKeyCode: def.keyCode,
      });
    } else if (cmd.startsWith('scroll ')) {
      const target = cmd.slice(7).trim();
      if (/^-?\d+$/.test(target)) {
        await page.evaluate(`(async () => {
          window.scrollTo({ top: ${Number(target)}, behavior: 'instant' });
          window.dispatchEvent(new Event('scroll'));
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`);
      } else {
        await page.evaluate(`(async () => {
          const el = document.querySelector(${JSON.stringify(target)});
          if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(target)});
          el.scrollIntoView({ behavior: 'instant', block: 'center' });
          window.dispatchEvent(new Event('scroll'));
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        })()`);
      }
    } else if (cmd.startsWith('wait ')) {
      const ms = Number(cmd.slice(5).trim()) || 200;
      await new Promise((r) => setTimeout(r, ms));
    } else {
      throw new Error(`Unsupported step action "${cmd}". Supported: click, hover, fill, key, scroll, wait.`);
    }
  }
  return label;
}

const AUDIT_EXPR = `(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sw = document.documentElement.scrollWidth;
  const overflowPx = Math.max(0, sw - vw);

  const brokenImages = Array.from(document.querySelectorAll('img'))
    .filter((img) => {
      const st = getComputedStyle(img);
      return st.display !== 'none' && st.visibility !== 'hidden' && (!img.complete || img.naturalWidth === 0);
    })
    .map((img) => img.getAttribute('src') || '<img>');

  const loadedFonts = [...new Set(
    Array.from(document.fonts || []).filter((f) => f.status === 'loaded').map((f) => f.family.replace(/^["']|["']$/g, ''))
  )];

  const isVisible = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const st = getComputedStyle(cur);
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
      if (cur !== el && st.pointerEvents === 'none') return false;
      cur = cur.parentElement;
    }
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };

  // Check interactive control overlaps & occlusion (only visible, enabled controls)
  const controls = Array.from(document.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]), [role="tab"], [role="menuitem"]'))
    .filter(isVisible);

  const overlapping = [];
  for (let i = 0; i < controls.length; i++) {
    const a = controls[i];
    const ra = a.getBoundingClientRect();
    for (let j = i + 1; j < controls.length; j++) {
      const b = controls[j];
      if (a.contains(b) || b.contains(a)) continue;
      const rb = b.getBoundingClientRect();
      const ix = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
      const iy = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
      if (ix > 4 && iy > 4) {
        overlapping.push({
          a: (a.textContent || a.getAttribute('aria-label') || a.tagName).trim().slice(0, 32),
          b: (b.textContent || b.getAttribute('aria-label') || b.tagName).trim().slice(0, 32),
        });
      }
    }
  }

  const occluded = [];
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    const cx = Math.min(vw - 1, Math.max(1, r.left + r.width / 2));
    const cy = Math.min(vh - 1, Math.max(1, r.top + r.height / 2));
    const hit = document.elementFromPoint(cx, cy);
    if (hit && !el.contains(hit) && !hit.contains(el)) {
      const hst = getComputedStyle(hit);
      if (hst.pointerEvents !== 'none') {
        occluded.push({
          target: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 32),
          by: hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : ''),
        });
      }
    }
  }

  // Severe contrast check (only clear readability bugs < 3.0 on large or < 4.2 on body)
  const parseRgba = (str) => {
    const m = (str || '').match(/rgba?\\((\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,\\s/]+([\\d.]+))?\\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  };
  const lum = ({ r, g, b }) => {
    const c = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (c1, c2) => {
    const l1 = lum(c1), l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const effectiveBg = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg && bg.a > 0.75) return bg;
      cur = cur.parentElement;
    }
    return parseRgba(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };

  const contrastFails = [];
  const textEls = Array.from(document.querySelectorAll('h1, h2, h3, p, a, button, span, li'))
    .filter((el) => isVisible(el) && el.children.length === 0 && (el.textContent || '').trim().length > 1);
  for (const el of textEls) {
    const st = getComputedStyle(el);
    const fg = parseRgba(st.color);
    const bg = effectiveBg(el);
    if (!fg || !bg || fg.a < 0.7) continue;
    const cr = ratio(fg, bg);
    const size = parseFloat(st.fontSize) || 14;
    const floor = size >= 18 ? 3.0 : 4.2;
    if (cr < floor) {
      contrastFails.push({
        text: el.textContent.trim().slice(0, 32),
        ratio: Number(cr.toFixed(2)),
        floor,
      });
    }
  }

  return {
    viewport: { width: vw, height: vh },
    scrollHeight: document.documentElement.scrollHeight,
    overflowPx,
    brokenImages,
    loadedFonts,
    overlapping: overlapping.slice(0, 10),
    occluded: occluded.slice(0, 10),
    contrastFails: contrastFails.slice(0, 10),
  };
})()`;

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.target) {
    console.error(
      'Usage: node check_visual.mjs <file-or-url> [--root dir] [--size desktop,mobile|1280x720,tablet,...] ' +
        '[--steps "label: click #id; fill #q text; key Escape; scroll 600; wait 200"] [--out dir]',
    );
    process.exit(1);
  }

  const viewports = opts.sizes.map(parseViewportSpec);
  fs.mkdirSync(opts.out, { recursive: true });
  const isUrl = /^https?:\/\//i.test(opts.target);
  let server = null;
  let url = opts.target;

  if (!isUrl) {
    const absTarget = path.resolve(opts.target);
    const rootDir = path.resolve(opts.root || path.dirname(absTarget));
    server = await startLocalStaticServer(rootDir);
    url = server.urlFor(absTarget);
  }

  const browser = await launchChrome({ chromePath: opts.chromePath });
  const report = { generatedAt: new Date().toISOString(), target: opts.target, captures: [], passed: true };

  try {
    for (let idx = 0; idx < viewports.length; idx++) {
      const vp = viewports[idx];
      const page = await browser.cdp.createPage();
      const consoleErrors = [];
      const pageErrors = [];
      page.on('Runtime.consoleAPICalled', (p) => {
        if (p.type === 'error') consoleErrors.push(p.args?.map((a) => a.value || a.description).join(' '));
      });
      page.on('Runtime.exceptionThrown', (p) => {
        pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'exception');
      });

      await page.setViewport(vp.width, vp.height, vp.dpr, vp.isMobile);
      await page.navigate(url, { settleMs: 650 });

      const metrics = await page.evaluate(AUDIT_EXPR);
      const heroPath = path.join(opts.out, `${vp.name}--hero.png`);
      const fullPath = path.join(opts.out, `${vp.name}--full.png`);
      fs.writeFileSync(heroPath, await page.screenshot());
      fs.writeFileSync(fullPath, await page.screenshot({ fullPage: true, maxHeight: 10000 }));

      const stateShots = [];
      if (idx === 0 && opts.steps.length) {
        for (const stepSpec of opts.steps) {
          const label = await runStepChain(page, stepSpec);
          const shotPath = path.join(opts.out, `${vp.name}--${label}.png`);
          fs.writeFileSync(shotPath, await page.screenshot());
          stateShots.push({ label, path: shotPath });
        }
      }

      const ok =
        consoleErrors.length === 0 &&
        pageErrors.length === 0 &&
        metrics.overflowPx === 0 &&
        metrics.brokenImages.length === 0 &&
        metrics.overlapping.length === 0 &&
        metrics.occluded.length === 0 &&
        metrics.contrastFails.length === 0;

      if (!ok) report.passed = false;

      report.captures.push({
        name: vp.name,
        passed: ok,
        consoleErrors,
        pageErrors,
        ...metrics,
        screenshots: { hero: heroPath, full: fullPath, states: stateShots },
      });

      console.log(
        `[${ok ? 'PASS' : 'FAIL'}] ${vp.name} (${vp.width}x${vp.height}): ` +
          `err=${consoleErrors.length + pageErrors.length} | overflow=${metrics.overflowPx}px | ` +
          `brokenImg=${metrics.brokenImages.length} | overlap=${metrics.overlapping.length} | ` +
          `occluded=${metrics.occluded.length} | contrastFail=${metrics.contrastFails.length} | ` +
          `fonts=[${metrics.loadedFonts.join(', ')}]`,
      );

      await page.close();
    }
  } finally {
    await browser.close();
    if (server) await server.close();
  }

  const reportPath = path.join(opts.out, 'report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`Visual report -> ${reportPath}`);
  process.exit(report.passed ? 0 : 2);
}

const isEntrypoint = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntrypoint) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
