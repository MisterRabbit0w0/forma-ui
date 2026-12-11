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

  // Check interactive control overlaps & occlusion (only visible, enabled controls;
  // inert / aria-hidden subtrees are painted copies that cannot be operated)
  const controls = Array.from(document.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]), [role="tab"], [role="menuitem"]'))
    .filter((el) => !el.closest('[inert], [aria-hidden="true"]'))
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
  const blendOver = (fg, bg) => {
    const a = fg.a + bg.a * (1 - fg.a);
    if (a <= 0) return { r: 255, g: 255, b: 255, a: 0 };
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
      a,
    };
  };
  const mediaEls = Array.from(document.querySelectorAll('img, picture, video, canvas, svg')).filter(isVisible);
  // Absolutely positioned earlier siblings that paint under the text (sliding
  // indicators / lenses / highlight pills) — elementsFromPoint misses them when
  // they are pointer-events: none.
  const underlayBg = (node, cx, cy) => {
    for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
      const sst = getComputedStyle(sib);
      if (sst.position !== 'absolute' && sst.position !== 'fixed') continue;
      if (sst.display === 'none' || sst.visibility === 'hidden' || parseFloat(sst.opacity) < 0.05) continue;
      const sr = sib.getBoundingClientRect();
      if (cx < sr.left || cx > sr.right || cy < sr.top || cy > sr.bottom) continue;
      const sbg = parseRgba(sst.backgroundColor);
      if (sbg && sbg.a >= 0.92) return sbg;
    }
    return null;
  };
  const effectiveBg = (el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let acc = { r: 0, g: 0, b: 0, a: 0 };
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement) {
      const st = getComputedStyle(cur);
      if (acc.a < 0.85 && st.backgroundImage && st.backgroundImage !== 'none') {
        return null;
      }
      const bg = parseRgba(st.backgroundColor);
      if (bg && bg.a > 0.02) {
        acc = blendOver(acc, bg);
        if (acc.a >= 0.92) return acc;
      }
      // only a positioned node paints above an earlier absolutely positioned sibling
      const under = st.position !== 'static' ? underlayBg(cur, cx, cy) : null;
      if (under) return blendOver(acc, under);
      cur = cur.parentElement;
    }
    if (acc.a < 0.85) {
      if (cx >= 0 && cx <= vw && cy >= 0 && cy <= vh && typeof document.elementsFromPoint === 'function') {
        const stack = document.elementsFromPoint(cx, cy);
        const startIdx = stack.indexOf(el);
        const below = startIdx >= 0 ? stack.slice(startIdx + 1) : stack;
        for (const node of below) {
          if (node === document.body || node === document.documentElement) break;
          if (/^(IMG|PICTURE|VIDEO|CANVAS|SVG)$/.test(node.tagName)) return null;
          const nst = getComputedStyle(node);
          if (nst.backgroundImage && nst.backgroundImage !== 'none') return null;
          const nbg = parseRgba(nst.backgroundColor);
          if (nbg && nbg.a > 0.02) {
            acc = blendOver(acc, nbg);
            if (acc.a >= 0.92) return acc;
          }
        }
      } else {
        for (const m of mediaEls) {
          if (m === el || el.contains(m)) continue;
          const mr = m.getBoundingClientRect();
          if (cx >= mr.left && cx <= mr.right && cy >= mr.top && cy <= mr.bottom) return null;
        }
      }
    }
    const bodyBg = parseRgba(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
    const base = bodyBg.a > 0.02 ? bodyBg : { r: 255, g: 255, b: 255, a: 1 };
    return acc.a > 0.02 ? blendOver(acc, { ...base, a: 1 }) : { ...base, a: 1 };
  };

  const contrastFails = [];
  const textEls = Array.from(document.querySelectorAll('h1, h2, h3, p, a, button, span, li, label, td, th'))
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

  const advisories = [];
  if (document.documentElement.scrollHeight > vh && document.documentElement.scrollHeight <= vh + 80) {
    const sh = Math.round(document.documentElement.scrollHeight);
    advisories.push(
      'Single-screen spill: scrollHeight (' + sh + 'px) exceeds viewport (' + vh + 'px) by ' + (sh - vh) + 'px — tighten spacing to fit 100vh cleanly.'
    );
  }

  let slicedCount = 0;
  for (const el of Array.from(document.querySelectorAll('h1, h2, h3, button')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    if (r.height > 14 && r.height < 110 && r.top < vh - 8 && r.bottom > vh + 8) {
      const txt = (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 24);
      advisories.push(
        'Viewport fold (' + vh + 'px) slices across "' + txt + '" (' + Math.round(r.top) + '..' + Math.round(r.bottom) + 'px) — adjust above-the-fold vertical rhythm.'
      );
      if (++slicedCount >= 3) break;
    }
  }

  let orphanCount = 0;
  for (const el of Array.from(document.querySelectorAll('h1, h2, h3, p')).filter(isVisible)) {
    const txt = (el.textContent || '').trim();
    if (txt.length < 8 || !/[\u4e00-\u9fff]/.test(txt)) continue;
    // per-glyph transforms (rotated / stretched display type) scatter rect tops and fake extra lines
    if (Array.from(el.querySelectorAll('*')).some((n) => getComputedStyle(n).transform !== 'none')) continue;
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
      if (rects.length < 2) continue;
      const lines = [];
      for (const r of rects) {
        const prev = lines[lines.length - 1];
        if (prev && Math.abs(prev.top - r.top) < 6) {
          prev.right = Math.max(prev.right, r.right);
          prev.left = Math.min(prev.left, r.left);
        } else {
          lines.push({ top: r.top, left: r.left, right: r.right });
        }
      }
      if (lines.length >= 2) {
        const firstW = lines[0].right - lines[0].left;
        const lastW = lines[lines.length - 1].right - lines[lines.length - 1].left;
        if (firstW > 120 && lastW > 0 && lastW < firstW * 0.18 && lastW < 42) {
          advisories.push('Possible 1-2 char CJK orphan tail line in "' + txt.slice(-14) + '" — tighten copy or balance wrapping.');
          if (++orphanCount >= 3) break;
        }
      }
    } catch {
      // ignore range errors
    }
  }

  let borderedBoxes = 0;
  let badgeBoxes = 0;
  for (const el of Array.from(document.querySelectorAll('article, section, div, li')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const hasBorder =
      parseFloat(st.borderTopWidth) >= 1 &&
      parseFloat(st.borderBottomWidth) >= 1 &&
      parseFloat(st.borderLeftWidth) >= 1 &&
      parseFloat(st.borderRightWidth) >= 1;
    if (r.width > 160 && r.height > 75 && hasBorder) {
      borderedBoxes++;
    }
  }
  for (const el of Array.from(document.querySelectorAll('span, button, a, div')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    if (r.height <= 30 && r.width <= 130 && r.width > 24) {
      const st = getComputedStyle(el);
      const hasBorder =
        parseFloat(st.borderTopWidth) >= 1 &&
        parseFloat(st.borderBottomWidth) >= 1 &&
        parseFloat(st.borderLeftWidth) >= 1 &&
        parseFloat(st.borderRightWidth) >= 1;
      const bg = parseRgba(st.backgroundColor);
      if (parseFloat(st.borderRadius) >= 4 && (hasBorder || (bg && bg.a > 0.05))) badgeBoxes++;
    }
  }
  if (borderedBoxes >= 5) {
    advisories.push(
      'Boxed card grid detected (' + borderedBoxes + ' four-sided bordered containers) — for browse catalogs and lists, replace 4-sided card boxes with open horizontal hairlines and column gutters.'
    );
  } else if (borderedBoxes >= 4 && badgeBoxes >= 6) {
    advisories.push(
      'High box/badge density (' + borderedBoxes + ' bordered boxes, ' + badgeBoxes + ' badges/controls) — consider hairlines + whitespace + plain-text normal states.'
    );
  }

  // Washed-out light-on-light chrome advisory (bleached header + outline-only initial actions on light canvas)
  const pageBodyBg = parseRgba(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  const pageLum = pageBodyBg.a > 0.1 ? lum(pageBodyBg) : 1;
  if (pageLum > 0.85) {
    const topHeader = Array.from(document.querySelectorAll('header')).find((h) => isVisible(h) && h.getBoundingClientRect().top < 80);
    const headerBg = topHeader ? effectiveBg(topHeader) : null;
    const headerLum = headerBg ? lum(headerBg) : 1;
    const aboveFoldBtns = Array.from(document.querySelectorAll('button, a.btn, a[class*="btn"]')).filter((b) => {
      if (!isVisible(b)) return false;
      const r = b.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= vh && r.width >= 56 && r.height >= 28;
    });
    const filledStrongBtns = aboveFoldBtns.filter((b) => {
      const bg = parseRgba(getComputedStyle(b).backgroundColor);
      return bg && bg.a >= 0.85 && lum(bg) < 0.45;
    }).length;
    if (topHeader && headerLum > 0.85 && aboveFoldBtns.length >= 3 && filledStrongBtns === 0) {
      advisories.push(
        'Washed-out light-on-light chrome (pale header + outline-only buttons on light canvas) — anchor tonal contrast with a solid brand/dark structural header band or crisp filled primary controls.'
      );
    }
  }

  for (const btn of Array.from(document.querySelectorAll('form button[type="submit"], form input[type="submit"], [role="dialog"] button[type="submit"], aside button[type="submit"]')).filter(isVisible)) {
    if (btn.disabled && btn.getAttribute('aria-busy') !== 'true') {
      const txt = (btn.textContent || btn.value || 'Submit').trim().slice(0, 24);
      advisories.push(
        'Form submit button "' + txt + '" is disabled while idle — keep Submit clickable during editing so clicking it validates all fields and shows inline errors.'
      );
      break;
    }
  }

  if (vw <= 520) {
    let crampedBtns = 0;
    for (const btn of Array.from(document.querySelectorAll('button')).filter(isVisible)) {
      const r = btn.getBoundingClientRect();
      const txt = (btn.textContent || '').trim();
      if (txt.length >= 2 && r.width >= 44 && r.height > 0 && r.height < 34) {
        advisories.push(
          'Mobile button "' + txt.slice(0, 20) + '" is only ' + Math.round(r.height) + 'px tall (< 36px) — keep comfortable mobile touch targets and allow natural vertical scroll instead of cramming all rows into 100vh.'
        );
        if (++crampedBtns >= 2) break;
      }
    }
  }

  // AI-slop advisories (non-blocking diagnostics to catch template habits in-turn)
  // "·" used as a separator; a dot glued between two letters (列夫·托尔斯泰) is name punctuation
  const sepDots = (txt) => {
    let n = 0;
    for (let i = 0; i < txt.length; i++) {
      if (txt[i] !== '·') continue;
      const glued = /[\u4e00-\u9fffA-Za-z]/.test(txt[i - 1] || '') && /[\u4e00-\u9fffA-Za-z]/.test(txt[i + 1] || '');
      if (!glued) n++;
    }
    return n;
  };
  for (const ft of Array.from(document.querySelectorAll('footer')).filter(isVisible)) {
    if (ft.closest('blockquote, article, dialog, [role="dialog"], aside')) continue;
    const links = ft.querySelectorAll('a[href]').length;
    const ftxt = (ft.textContent || '').replace(/\s+/g, ' ').trim();
    const fDots = sepDots(ftxt);
    if (links === 0 && ftxt.length > 0) {
      advisories.push(
        'Linkless explanatory <footer> ("' + ftxt.slice(0, 48) + '") — omit <footer> when there are no real navigation or legal links; never dump specs, counts, legends, or rules in a footer.'
      );
      break;
    } else if (fDots >= 3) {
      advisories.push(
        'Footer uses repeated "·" separator chains ("' + ftxt.slice(0, 48) + '") — keep footers minimal and avoid middle-dot metadata strings.'
      );
      break;
    }
  }

  // "·" restraint: short 2–3 item runs of same-kind metadata are fine; flag 4+ item chains,
  // and 3-field chains repeated row after row (those want aligned columns)
  let longChain = null;
  const rowChains = new Map();
  for (const el of Array.from(document.querySelectorAll('body *')).filter(isVisible)) {
    if (el.closest('footer, script, style')) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 200) continue;
    // count only dots in this element's own text nodes, so a list of short
    // "source · time" rows is never merged into one long chain by its container
    const own = Array.from(el.childNodes).map((c) => (c.nodeType === 3 ? c.textContent : ' x ')).join('');
    const n = sepDots(own);
    if (n < 2) continue;
    if (n >= 3 && !longChain) longChain = txt.slice(0, 48);
    if (n === 2) {
      const sig = el.tagName + '.' + (el.getAttribute('class') || '');
      rowChains.set(sig, (rowChains.get(sig) || []).concat(txt));
    }
  }
  if (longChain) {
    advisories.push(
      'Long "·" chain ("' + longChain + '") — keep "·" to one short run of 2–3 same-kind facts; split mixed facts into their own visual forms or drop the dots.'
    );
  }
  for (const [, rows] of rowChains) {
    if (rows.length >= 3) {
      advisories.push(
        'Every row repeats a 3-field "·" chain ("' + rows[0].slice(0, 40) + '", ' + rows.length + ' rows) — align these fields as columns so they can be compared down the list.'
      );
      break;
    }
  }

  let cjkMonoSample = null;
  let kickerHits = 0;
  let kickerSample = null;
  const monoRe = /^(ui-monospace|monospace|["']?(?:ibm plex mono|jetbrains mono|fira code|sfmono|sf mono|menlo|monaco|consolas|roboto mono|space mono|source code pro))/i;
  // A mono stack is fine for CJK once it names an explicit CJK partner or a CJK-aligned mono
  const cjkFaceRe = /pingfang|hiragino|noto (?:sans|serif)(?: cjk)? (?:sc|tc|jp|kr)|source han|思源|songti|stsong|heiti|stheiti|yahei|雅黑|sarasa|更纱|maple mono cn|lxgw|霞鹜|wenquanyi|文泉驿|kaiti|fangsong/i;
  for (const el of Array.from(document.querySelectorAll('p, span, small, div, figcaption, label')).filter(isVisible)) {
    if (el.children.length > 1) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 120) continue;
    const st = getComputedStyle(el);
    const fs = parseFloat(st.fontSize) || 14;
    if (!cjkMonoSample && fs <= 13.5 && /[\u4e00-\u9fff]/.test(txt) && monoRe.test((st.fontFamily || '').trim()) && !cjkFaceRe.test(st.fontFamily || '')) {
      cjkMonoSample = txt.slice(0, 28);
    }
    if (fs <= 13) {
      const isOrdinalOrPlate = /^(?:0[1-9]\s*[\/|·—-]|FIG\.?\s*0?\d|PLATE\s*0?\d)/i.test(txt);
      const isCapsKicker =
        st.textTransform === 'uppercase' &&
        (parseFloat(st.letterSpacing) || 0) >= 1 &&
        /^[A-Z0-9\s\/·&—-]+$/.test(txt.toUpperCase()) &&
        txt.length >= 4 &&
        el.nextElementSibling &&
        /^H[1-3]$/.test(el.nextElementSibling.tagName);
      if (isOrdinalOrPlate || isCapsKicker) {
        kickerHits++;
        if (!kickerSample) kickerSample = txt.slice(0, 32);
      }
    }
  }
  if (cjkMonoSample) {
    advisories.push(
      'Chinese small text set in a bare monospace stack ("' + cjkMonoSample + '") — CJK will fall back to an uncontrolled system face; keep mono for numbers/codes/IDs, or if the surface commits to a mono voice, name an explicit CJK partner (e.g. "PingFang SC", "Noto Sans SC") or a CJK-aligned mono (Sarasa Mono SC, Maple Mono CN).'
    );
  }
  if (kickerHits >= 2) {
    advisories.push(
      'AI kicker/ordinal/figure-plate pattern (' + kickerHits + ' hits, e.g. "' + kickerSample + '") — remove "01 / SECTION" hats, tracked-out uppercase eyebrows above headings, and "FIG. 01 / PLATE 01" hero labels.'
    );
  }

  let borderLeftStrips = 0;
  for (const el of Array.from(document.querySelectorAll('div, li, article, section, span, button')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 20 || r.width > vw * 0.95) continue;
    const st = getComputedStyle(el);
    const bl = parseFloat(st.borderLeftWidth) || 0;
    const bt = parseFloat(st.borderTopWidth) || 0;
    const br = parseFloat(st.borderRightWidth) || 0;
    if (bl >= 2.5 && bt <= 1 && br <= 1) borderLeftStrips++;
  }
  if (borderLeftStrips >= 2) {
    advisories.push(
      'Decorative colored left-border strips detected (' + borderLeftStrips + ' elements) — remove border-left callout patches on summary tiles/rows; use clean typography, alignment, and real data bars.'
    );
  }

  if (vw >= 1200) {
    const heroSection = Array.from(document.querySelectorAll('section, main > div')).find((el) => {
      if (!isVisible(el)) return false;
      const r = el.getBoundingClientRect();
      return r.top >= -20 && r.top < 200 && r.height >= 340 && r.width >= vw * 0.7;
    });
    if (heroSection) {
      const heroImg = Array.from(heroSection.querySelectorAll('img')).find((img) => {
        if (!isVisible(img)) return false;
        const r = img.getBoundingClientRect();
        return r.width >= 260 && r.height >= 200 && r.top < vh;
      });
      if (heroImg) {
        const ir = heroImg.getBoundingClientRect();
        if (ir.left >= vw * 0.42 && ir.width <= vw * 0.50 && ir.right <= vw - 32) {
          advisories.push(
            'Default 2-column text-left + boxed-photo-right hero detected — avoid trapping the hero visual in a right-hand picture frame; consider full-bleed visual stage, seamless ground-melted object, or instrument-first composition.'
          );
        }
      }
    }
  }

  // Placeholder dummy image host advisory
  const dummyHostRe = /(?:picsum\.photos|placehold\.co|via\.placeholder\.com|dummyimage\.com|source\.unsplash\.com)/i;
  let dummyMediaHit = null;
  for (const img of Array.from(document.querySelectorAll('img')).filter(isVisible)) {
    const src = img.getAttribute('src') || '';
    if (dummyHostRe.test(src)) {
      dummyMediaHit = src.slice(0, 60);
      break;
    }
  }
  if (!dummyMediaHit) {
    for (const el of Array.from(document.querySelectorAll('section, div, figure, header')).filter(isVisible)) {
      const bgImg = getComputedStyle(el).backgroundImage || '';
      if (dummyHostRe.test(bgImg)) {
        dummyMediaHit = bgImg.slice(0, 60);
        break;
      }
    }
  }
  if (dummyMediaHit) {
    advisories.push(
      'Placeholder image host detected ("' + dummyMediaHit + '") — replace with real verified media via fetch_assets.mjs media (local or --mode remote) or host image-generator.'
    );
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
    advisories,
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
          const stepCheck = await page.evaluate(`(() => {
            const vw = window.innerWidth;
            const sw = document.documentElement.scrollWidth;
            const scrollX = Math.round(window.scrollX);
            const overflowPx = Math.max(0, sw - vw, scrollX);
            const brokenImages = Array.from(document.querySelectorAll('img'))
              .filter((img) => {
                const st = getComputedStyle(img);
                return st.display !== 'none' && st.visibility !== 'hidden' && (!img.complete || img.naturalWidth === 0);
              })
              .map((img) => img.getAttribute('src') || '<img>');
            const clippedDialogs = Array.from(document.querySelectorAll('[role="dialog"], dialog, aside'))
              .filter((el) => {
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) return false;
                if (el.getAttribute('aria-hidden') === 'true') return false;
                const r = el.getBoundingClientRect();
                return r.width > 80 && r.height > 80 && (r.right > vw + 2 || r.left < -2);
              }).length;
            return {
              overflowPx,
              scrollX,
              clippedDialogs,
              brokenImages,
              scrollY: Math.round(window.scrollY),
              activeTag: document.activeElement ? document.activeElement.tagName : 'BODY',
            };
          })()`);
          if (stepCheck.clippedDialogs > 0 || stepCheck.scrollX > 0) {
            metrics.advisories.push(
              `Step "${label}": open drawer/dialog extends outside viewport (scrollX=${stepCheck.scrollX}px, clippedDialogs=${stepCheck.clippedDialogs}) — use focus({ preventScroll: true }) and overflow-x: clip on html/body.`,
            );
          }
          if (/key\s+Escape/i.test(stepSpec) && stepCheck.activeTag === 'BODY') {
            metrics.advisories.push(
              `Step "${label}": focus dropped to <body> after Escape — restore focus to a connected trigger or fallback control.`,
            );
          }
          const shotPath = path.join(opts.out, `${vp.name}--${label}.png`);
          fs.writeFileSync(shotPath, await page.screenshot());
          stateShots.push({ label, path: shotPath, ...stepCheck });
        }
      }

      const stepOk = stateShots.every((s) => s.overflowPx === 0 && s.brokenImages.length === 0 && s.clippedDialogs === 0);
      const ok =
        consoleErrors.length === 0 &&
        pageErrors.length === 0 &&
        metrics.overflowPx === 0 &&
        metrics.brokenImages.length === 0 &&
        metrics.overlapping.length === 0 &&
        metrics.occluded.length === 0 &&
        metrics.contrastFails.length === 0 &&
        stepOk;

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
          `advisories=${metrics.advisories.length} | ` +
          `fonts=[${metrics.loadedFonts.join(', ')}]`,
      );
      for (const adv of metrics.advisories) {
        console.log(`  [ADVISORY] ${vp.name}: ${adv}`);
      }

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
