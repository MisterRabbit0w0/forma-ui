#!/usr/bin/env node
/**
 * check_visual.mjs — Pragmatic real-browser visual verifier for Forma UI.
 *
 * Captures target viewports in real Chrome (aliases: desktop 1440x900, tablet 768x1024,
 * mobile 390x844, phone 390x844, or any WxH[@dprx][:desktop|:mobile] such as 1280x720,
 * 400x600@2x, 960x480:desktop, 844x390:mobile). Each viewport runs in its own browser
 * context. Hard checks, per viewport and per state:
 *   - Navigation, document, stylesheet, script, and image failures; webfont load failures
 *   - Console / page errors and broken images
 *   - Horizontal overflow, stray scrollX, mobile layout-width mismatch, dialogs out of view
 *   - Overlapping or occluded interactive controls (modal layer and overlays aware)
 *   - Severe unreadable text contrast
 *
 * --surface <type> adds the checks in surfaces/<type>.mjs for the page type the caller declares.
 *
 * --steps chains run in every viewport (or only where "@scope" matches): click, hover, fill,
 * key, scroll, wait, expect. One chain = one audited state. Exit 0 = all applicable checks
 * passed, 2 = a check failed (report.json written), 1 = usage/config error or checker fault.
 * Zero npm dependencies (Node 22+ & local Chrome).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome, startLocalStaticServer } from './chrome_cdp.mjs';

const VIEWPORT_ALIASES = {
  desktop: { name: 'desktop', width: 1440, height: 900, dpr: 2, isMobile: false },
  tablet: { name: 'tablet', width: 768, height: 1024, dpr: 2, isMobile: true },
  mobile: { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true },
  phone: { name: 'phone', width: 390, height: 844, dpr: 2, isMobile: true },
};

const KEY_DEFS = {
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13, text: '\r' },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Space: { key: ' ', code: 'Space', keyCode: 32, text: ' ' },
  Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
  Delete: { key: 'Delete', code: 'Delete', keyCode: 46 },
  Home: { key: 'Home', code: 'Home', keyCode: 36 },
  End: { key: 'End', code: 'End', keyCode: 35 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
};

const ACTIONS = ['click', 'hover', 'fill', 'key', 'scroll', 'wait', 'expect'];
const OPTION_DEFS = {
  '--root': { multi: false },
  '--out': { multi: false },
  '--size': { multi: false },
  '--steps': { multi: true },
  '--surface': { multi: false },
  '--chrome': { multi: false },
};
const SURFACE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'surfaces');
const DEFAULT_OUT = '.forma-ui/visual-check';
const DEFAULT_SIZES = ['desktop', 'mobile'];
const DEFAULT_RESOURCE_BUDGET_MS = 15000;
const MAX_TIMER_MS = 2147483647;
const EXPECT_TIMEOUT_MS = 1000;
const EXPECT_INTERVAL_MS = 50;
const FULL_PAGE_MAX_HEIGHT = 10000;
const USAGE =
  'Usage: node check_visual.mjs <file-or-url> [--root dir] [--out dir] ' +
  '[--size desktop,mobile|1280x720,960x480:desktop,...] [--surface landing|article] ' +
  '[--steps "[@scope] [label:] click #id; fill #q text; key Escape; scroll 600; wait 200; expect .panel"]';

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

function didYouMean(input, candidates) {
  let best = null;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = editDistance(String(input).toLowerCase(), c.toLowerCase());
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best && bestD <= Math.max(2, Math.floor(best.length / 3)) ? ` Did you mean "${best}"?` : '';
}

// ---------------------------------------------------------------------------
// Viewports
// ---------------------------------------------------------------------------

function formatDpr(dpr) {
  return `${Number(dpr.toFixed(3))}x`;
}

/** Parse one --size token; keeps the explicit DPR / device-mode constraints for @scope matching. */
function parseViewportToken(raw) {
  const token = String(raw ?? '').trim().toLowerCase();
  if (!token) throw new UsageError('Empty viewport specification in --size');
  if (Object.hasOwn(VIEWPORT_ALIASES, token)) {
    const vp = VIEWPORT_ALIASES[token];
    return { ...vp, explicitDpr: false, mode: null, spec: token, alias: true };
  }
  const aliasMode = token.match(/^([a-z]+):(desktop|mobile)$/);
  if (aliasMode && Object.hasOwn(VIEWPORT_ALIASES, aliasMode[1])) {
    throw new UsageError(
      `Invalid --size "${raw}": the alias "${aliasMode[1]}" already fixes the device mode; drop ":${aliasMode[2]}" or write WxH:${aliasMode[2]}.`,
    );
  }
  const m = token.match(/^(\d{2,5})x(\d{2,5})(?:@(\d+(?:\.\d+)?)x?)?(?::(desktop|mobile))?$/);
  if (!m) {
    throw new UsageError(
      `Invalid --size "${raw}". Use desktop, tablet, mobile, phone, or WxH[@dprx][:desktop|:mobile] (e.g. 1280x720, 400x600@2x, 960x480:desktop).`,
    );
  }
  const width = Number(m[1]);
  const height = Number(m[2]);
  const dpr = m[3] ? Number(m[3]) : 2;
  if (width < 200 || height < 200 || width > 7680 || height > 7680 || !(dpr > 0 && dpr <= 4)) {
    throw new UsageError(`Out-of-range viewport "${raw}" (200–7680 px per side, DPR up to 4)`);
  }
  const mode = m[4] || null;
  const isMobile = mode ? mode === 'mobile' : Math.min(width, height) <= 520;
  const spec = `${width}x${height}${m[3] ? `@${formatDpr(dpr)}` : ''}${mode ? `:${mode}` : ''}`;
  return { name: `${width}x${height}`, width, height, dpr, isMobile, explicitDpr: Boolean(m[3]), mode, spec, alias: false };
}

/** Public 5-field viewport shape: { name, width, height, dpr, isMobile }. */
export function parseViewportSpec(raw) {
  const vp = parseViewportToken(raw);
  return { name: vp.name, width: vp.width, height: vp.height, dpr: vp.dpr, isMobile: vp.isMobile };
}

/** Lowercase, colon-free file ids; on (case-insensitive) clashes append DPR, mode, then -2, -3... */
export function assignViewportFileIds(viewports) {
  const groups = new Map();
  for (const vp of viewports) {
    const base = vp.name.toLowerCase();
    if (!groups.has(base)) groups.set(base, []);
    groups.get(base).push(vp);
  }
  const used = new Set();
  const ids = [];
  for (const vp of viewports) {
    const base = vp.name.toLowerCase();
    const group = groups.get(base);
    let id = base;
    if (group.length > 1) {
      if (new Set(group.map((v) => v.dpr)).size > 1) id += `-${formatDpr(vp.dpr)}`;
      if (new Set(group.map((v) => v.isMobile)).size > 1) id += vp.isMobile ? '-mobile' : '-desktop';
    }
    let unique = id;
    for (let n = 2; used.has(unique); n++) unique = `${id}-${n}`;
    used.add(unique);
    ids.push(unique);
  }
  return ids;
}

/** Does "@scope" select this viewport? @mobile / @desktop by device mode; sizes by parsed constraints. */
export function scopeMatches(scope, vp) {
  const s = String(scope).trim().toLowerCase();
  if (s === 'mobile') return vp.isMobile;
  if (s === 'desktop') return !vp.isMobile;
  let parsed = null;
  try {
    parsed = parseViewportToken(s);
  } catch {
    parsed = null;
  }
  if (parsed && !parsed.alias) {
    if (parsed.width !== vp.width || parsed.height !== vp.height) return false;
    if (parsed.explicitDpr && parsed.dpr !== vp.dpr) return false;
    if (parsed.mode && (parsed.mode === 'mobile') !== vp.isMobile) return false;
    return true;
  }
  return s === String(vp.name || '').toLowerCase() || s === String(vp.spec || '').toLowerCase();
}

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------

/** Every --out the command line mentions (also --out=x), so stale reports can be voided before validation. */
export function prescanOutDirs(argv) {
  const dirs = [];
  let sawOut = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--out') {
      sawOut = true;
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--') || next.trim() === '') {
        throw new UsageError('Option "--out" needs a directory');
      }
      dirs.push(next);
      i++;
    } else if (arg.startsWith('--out=')) {
      sawOut = true;
      const value = arg.slice('--out='.length);
      if (!value.trim()) throw new UsageError('Option "--out" needs a directory');
      dirs.push(value);
    } else if (Object.hasOwn(OPTION_DEFS, arg)) {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) i++;
    }
  }
  return sawOut ? dirs : [DEFAULT_OUT];
}

/** Page types with their own checks: one surfaces/<name>.mjs each, exporting `audit(lib)`. */
export function listSurfaces() {
  return fs
    .readdirSync(SURFACE_DIR)
    .filter((f) => f.endsWith('.mjs'))
    .map((f) => f.slice(0, -'.mjs'.length))
    .sort();
}

export function parseArgs(argv) {
  const opts = {
    target: null,
    root: null,
    out: DEFAULT_OUT,
    sizes: DEFAULT_SIZES.slice(),
    steps: [],
    surface: null,
    chromePath: process.env.CHROME_PATH || null,
  };
  const seen = new Set();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq > 2) {
        const name = arg.slice(0, eq);
        if (Object.hasOwn(OPTION_DEFS, name)) {
          throw new UsageError(`"${arg}" is not supported: write "${name} ${arg.slice(eq + 1)}" (a space, not "=").`);
        }
        throw new UsageError(`Unknown option "${name}".${didYouMean(name, Object.keys(OPTION_DEFS))}`);
      }
      if (!Object.hasOwn(OPTION_DEFS, arg)) {
        throw new UsageError(`Unknown option "${arg}".${didYouMean(arg, Object.keys(OPTION_DEFS))}`);
      }
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) throw new UsageError(`Option "${arg}" needs a value`);
      i++;
      if (!OPTION_DEFS[arg].multi && seen.has(arg)) throw new UsageError(`Option "${arg}" was given more than once`);
      seen.add(arg);
      if (arg === '--steps') {
        if (!value.trim()) throw new UsageError(`--steps #${opts.steps.length + 1} is empty`);
        opts.steps.push(value);
        continue;
      }
      if (!value.trim()) throw new UsageError(`Option "${arg}" needs a non-empty value`);
      if (arg === '--root') opts.root = value;
      else if (arg === '--out') opts.out = value;
      else if (arg === '--chrome') opts.chromePath = value;
      else if (arg === '--surface') {
        const known = listSurfaces();
        if (!known.includes(value)) {
          throw new UsageError(`Unknown --surface "${value}". Available: ${known.join(', ')}. Omit --surface for any other page type.${didYouMean(value, known)}`);
        }
        opts.surface = value;
      }
      else if (arg === '--size') {
        const items = value.split(',').map((s) => s.trim());
        if (items.some((s) => !s)) throw new UsageError(`--size "${value}" has an empty item`);
        opts.sizes = items;
      }
    } else if (arg.startsWith('-') && arg.length > 1) {
      throw new UsageError(`Unknown option "${arg}".${didYouMean(`-${arg}`, Object.keys(OPTION_DEFS))}`);
    } else {
      if (opts.target !== null) throw new UsageError(`Unexpected extra argument "${arg}" (give one file or URL)`);
      opts.target = arg;
    }
  }
  if (opts.target === null || !String(opts.target).trim()) throw new UsageError(`Missing target file or URL.\n${USAGE}`);
  return opts;
}

export function resourceBudgetFromEnv(env = process.env) {
  if (!Object.hasOwn(env, 'FORMA_RESOURCE_TIMEOUT_MS')) return DEFAULT_RESOURCE_BUDGET_MS;
  const raw = String(env.FORMA_RESOURCE_TIMEOUT_MS).trim();
  if (!/^\d+$/.test(raw) || Number(raw) <= 0 || Number(raw) > MAX_TIMER_MS) {
    throw new UsageError(`FORMA_RESOURCE_TIMEOUT_MS must be a positive integer of milliseconds (got "${env.FORMA_RESOURCE_TIMEOUT_MS}")`);
  }
  return Number(raw);
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

function parseAction(segment, where) {
  const m = segment.match(/^(\S+)(?:\s+([\s\S]*))?$/);
  const name = m ? m[1] : segment;
  const arg = m && m[2] ? m[2].trim() : '';
  if (!ACTIONS.includes(name)) {
    const hint = /[：]/.test(segment) ? ' Labels end with an ASCII ":" (e.g. "打开: click #menu").' : '';
    throw new UsageError(
      `${where}: unknown action "${name}". Supported: ${ACTIONS.join(', ')}.${didYouMean(name, ACTIONS)}${hint}`,
    );
  }
  const need = (what) => {
    if (!arg) throw new UsageError(`${where}: "${name}" needs ${what}`);
  };
  switch (name) {
    case 'click':
    case 'hover':
      need('a selector');
      return { type: name, selector: arg, raw: segment };
    case 'fill': {
      need('a selector');
      const ws = arg.search(/\s/);
      const selector = ws === -1 ? arg : arg.slice(0, ws);
      const value = ws === -1 ? '' : arg.slice(ws).trim();
      return { type: 'fill', selector, value, valueOmitted: ws === -1, raw: segment };
    }
    case 'key': {
      need('a key name');
      if (Object.hasOwn(KEY_DEFS, arg)) return { type: 'key', key: arg, raw: segment };
      if ([...arg].length === 1 && !/[\p{C}\s]/u.test(arg)) return { type: 'key', key: arg, raw: segment };
      const combo = /\+/.test(arg) && arg.length > 1 ? ' Key combinations are not supported yet.' : '';
      throw new UsageError(
        `${where}: unsupported key "${arg}".${combo} Use one of ${Object.keys(KEY_DEFS).join(', ')} or a single character.${didYouMean(arg, Object.keys(KEY_DEFS))}`,
      );
    }
    case 'scroll':
      need('a pixel offset or a selector');
      if (/^-?\d+$/.test(arg)) return { type: 'scroll', top: Number(arg), raw: segment };
      if (/^-?\d*\.\d+$/.test(arg)) throw new UsageError(`${where}: scroll offset must be a whole number of pixels (got "${arg}")`);
      return { type: 'scroll', selector: arg, raw: segment };
    case 'wait':
      need('milliseconds');
      if (!/^\d+$/.test(arg) || Number(arg) > MAX_TIMER_MS) {
        throw new UsageError(`${where}: wait takes whole milliseconds from 0 to ${MAX_TIMER_MS} (got "${arg}")`);
      }
      return { type: 'wait', ms: Number(arg), raw: segment };
    case 'expect': {
      need('a selector');
      const negate = arg.startsWith('!');
      const selector = negate ? arg.slice(1).trim() : arg;
      if (!selector) throw new UsageError(`${where}: "expect !" needs a selector`);
      return { type: 'expect', selector, negate, raw: segment };
    }
    default:
      throw new UsageError(`${where}: unknown action "${name}"`);
  }
}

/** Parse one --steps chain: "[@scope ]label: action; action; ...". */
export function parseStepSpec(raw, index = 1) {
  const where = `--steps #${index}`;
  let text = String(raw ?? '').trim();
  if (!text) throw new UsageError(`${where} is empty`);
  let scope = null;
  if (text.startsWith('@')) {
    const sm = text.match(/^@(\S+)\s+/);
    if (!sm) throw new UsageError(`${where}: "${text}" has a scope but no actions`);
    scope = sm[1];
    if (scope.endsWith(':')) {
      throw new UsageError(`${where}: put a space after the scope, e.g. "@${scope.slice(0, -1)} label: click #id"`);
    }
    text = text.slice(sm[0].length).trim();
  }
  let label = null;
  const lm = text.match(/^([^\s:;]+):/);
  if (lm) {
    label = lm[1];
    text = text.slice(lm[0].length);
  }
  const segments = text
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!segments.length) throw new UsageError(`${where}${label ? ` ("${label}")` : ''} has no actions`);
  const actions = segments.map((seg, i) => ({ ...parseAction(seg, `${where} action ${i + 1}`), index: i + 1 }));
  return { index, raw: String(raw), scope, label, actions };
}

export function sanitizeLabel(label) {
  const id = String(label ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return id || 'state';
}

/** File ids for chains, unique within one viewport prefix; hero and full stay reserved. */
export function assignStateFileIds(chains) {
  const used = new Set(['hero', 'full']);
  return chains.map((chain) => {
    const base = sanitizeLabel(chain.label);
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  });
}

function actionApplicability(action, vp) {
  if (action.type === 'hover' && vp.isMobile) {
    return { applicable: false, reason: 'hover needs a mouse pointer; this viewport emulates touch' };
  }
  return { applicable: true };
}

/** Per viewport × chain plan: run, skipped (out of @scope), or n/a (device cannot perform it). */
export function planChain(chain, vp) {
  if (chain.scope && !scopeMatches(chain.scope, vp)) {
    return { status: 'skipped', reason: `out of scope @${chain.scope}`, actions: [] };
  }
  const actions = chain.actions.map((a) => ({ action: a, ...actionApplicability(a, vp) }));
  const hasNA = actions.some((a) => !a.applicable);
  const runnable = actions.filter((a) => a.applicable && a.action.type !== 'wait');
  if (hasNA && runnable.length === 0) {
    const reason = actions.find((a) => !a.applicable).reason;
    return { status: 'n/a', reason, actions };
  }
  return { status: 'run', actions };
}

// ---------------------------------------------------------------------------
// Browser-side code. Serialized with Function.prototype.toString(), so every function below
// must be self-contained: no references to Node-scope variables.
// ---------------------------------------------------------------------------

function pageLib(target) {
  const vw = target.width;
  const vh = target.height;

  const describe = (el) => {
    if (!el || el.nodeType !== 1) return el === null ? 'nothing' : String(el);
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    else if (typeof el.className === 'string' && el.className.trim()) {
      s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
    }
    return s;
  };
  const textOf = (el, n = 32) =>
    ((el && (el.textContent || (el.getAttribute && el.getAttribute('aria-label')) || el.tagName)) || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, n);

  // Cumulative opacity and 1px/clip "sr-only" hiding from an element up to the root.
  const chainCache = new Map();
  const clipHides = (el, cs) => {
    if ((cs.position === 'absolute' || cs.position === 'fixed') && /^rect\(/.test(cs.clip || '')) {
      const n = (cs.clip.match(/-?[\d.]+/g) || []).map(Number);
      if (n.length === 4 && n[1] - n[3] <= 1 && n[2] - n[0] <= 1) return true;
    }
    if (/^inset\(\s*(?:50|[5-9]\d|100)%/.test(cs.clipPath || '')) return true;
    if (cs.overflow !== 'visible' && cs.overflow !== undefined) {
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) return true;
    }
    return false;
  };
  const chainState = (el) => {
    if (!el || el.nodeType !== 1) return { opacity: 1, clipped: false };
    let c = chainCache.get(el);
    if (c) return c;
    const parent = chainState(el.parentElement);
    const cs = getComputedStyle(el);
    const o = parseFloat(cs.opacity);
    c = {
      opacity: parent.opacity * (Number.isFinite(o) ? o : 1),
      clipped: parent.clipped || clipHides(el, cs),
    };
    chainCache.set(el, c);
    return c;
  };

  // Visual visibility: rendered size, computed visibility, ancestor display/opacity, sr-only clipping.
  // Ignores pointer-events, inert, and aria-hidden on purpose (painted copies are still visible).
  const isVisualVisible = (el) => {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.getClientRects().length === 0) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return false;
    if (getComputedStyle(el).visibility !== 'visible') return false;
    const c = chainState(el);
    return c.opacity >= 0.05 && !c.clipped;
  };

  // Legacy visibility used by the advisories (unchanged behaviour: pointer-events:none ancestors hide).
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

  // Any CSS color -> sRGB {r,g,b,a}; null for invalid input (never silently black).
  const colorCache = new Map();
  let ctx = null;
  const toRgba = (str) => {
    if (str === undefined || str === null) return null;
    const s = String(str).trim();
    if (!s) return null;
    const fast = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/);
    if (fast) {
      let a = fast[4] === undefined ? 1 : fast[4].endsWith('%') ? parseFloat(fast[4]) / 100 : +fast[4];
      if (!Number.isFinite(a)) a = 1;
      return { r: +fast[1], g: +fast[2], b: +fast[3], a: Math.max(0, Math.min(1, a)) };
    }
    if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    if (colorCache.has(s)) return colorCache.get(s);
    let out = null;
    try {
      if (typeof CSS !== 'undefined' && CSS.supports && !CSS.supports('color', s)) {
        colorCache.set(s, null);
        return null;
      }
      if (!ctx) {
        const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        ctx = canvas.getContext('2d', { willReadFrequently: true });
      }
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = s;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      out = { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
    } catch {
      out = null;
    }
    colorCache.set(s, out);
    return out;
  };
  const lum = ({ r, g, b }) => {
    const c = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (c1, c2) => {
    const l1 = lum(c1);
    const l2 = lum(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  // fg over bg, straight (non-premultiplied) alpha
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

  const layoutBox = () => {
    const se = document.scrollingElement || document.documentElement || document.body;
    return {
      clientWidth: se ? se.clientWidth : 0,
      clientHeight: se ? se.clientHeight : 0,
      scrollWidth: se ? se.scrollWidth : 0,
      scrollHeight: se ? se.scrollHeight : 0,
    };
  };

  // Map client (layout-viewport) coordinates to Input-domain coordinates (visual viewport, DIP).
  const toInputPoint = (x, y) => {
    const v = window.visualViewport;
    if (!v) return { x, y };
    return { x: (x - v.offsetLeft) * v.scale, y: (y - v.offsetTop) * v.scale };
  };

  const query = (sel) => {
    try {
      return { el: document.querySelector(sel) };
    } catch (e) {
      return { error: 'invalid-selector', message: String((e && e.message) || e) };
    }
  };

  // Can a pointer reach this element? Scroll into view only if not fully inside the target viewport.
  const probePointer = (sel, mode) => {
    const q = query(sel);
    if (q.error) return q;
    const el = q.el;
    if (!el) return { error: 'not-found', message: 'no element matches ' + sel };
    if (el.getClientRects().length === 0) return { error: 'hidden', message: describe(el) + ' is not rendered (display:none or detached)' };
    const st = getComputedStyle(el);
    if (st.visibility !== 'visible') return { error: 'hidden', message: describe(el) + ' has visibility:' + st.visibility };
    let r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return { error: 'hidden', message: describe(el) + ' has zero size' };
    if (mode === 'click' && el.matches(':disabled')) return { error: 'disabled', message: describe(el) + ' is disabled' };
    if (el.closest('[inert]')) return { error: 'inert', message: describe(el) + ' is inside an inert subtree' };
    if (st.pointerEvents === 'none') return { error: 'not-operable', message: describe(el) + ' has pointer-events:none' };
    const fully = r.top >= 0 && r.left >= 0 && r.bottom <= vh && r.right <= vw;
    let scrolled = false;
    if (!fully) {
      el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      scrolled = true;
      r = el.getBoundingClientRect();
    }
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx >= vw || cy >= vh) {
      return { error: 'offscreen', message: describe(el) + ' center (' + Math.round(cx) + ',' + Math.round(cy) + ') is outside the viewport' };
    }
    const hit = document.elementFromPoint(cx, cy);
    if (!hit || !(hit === el || el.contains(hit))) {
      return {
        error: 'covered',
        message: describe(el) + ' is covered at its center by ' + describe(hit),
        hit: describe(hit),
        hitText: hit ? textOf(hit, 40) : '',
      };
    }
    const p = toInputPoint(cx, cy);
    return { ok: true, x: p.x, y: p.y, scrolled, target: describe(el) };
  };

  const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'password', 'number', 'date', 'time', 'datetime-local', 'month', 'week', 'color', 'range'];
  const fill = (sel, value, omitted) => {
    const q = query(sel);
    if (q.error) return q;
    const el = q.el;
    if (!el) return { error: 'not-found', message: 'no element matches ' + sel };
    const tag = el.tagName;
    const type = tag === 'INPUT' ? (el.getAttribute('type') || 'text').toLowerCase() : '';
    if (!(tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && TEXT_TYPES.includes(type)))) {
      return { error: 'unsupported', message: describe(el) + (type ? ' (type=' + type + ')' : '') + ' is not a text field, textarea, or select' };
    }
    if (el.getClientRects().length === 0 || getComputedStyle(el).visibility !== 'visible') {
      return { error: 'hidden', message: describe(el) + ' is hidden' };
    }
    if (el.matches(':disabled')) return { error: 'disabled', message: describe(el) + ' is disabled' };
    if (el.closest('[inert]')) return { error: 'inert', message: describe(el) + ' is inside an inert subtree' };
    if (tag !== 'SELECT' && el.readOnly) return { error: 'readonly', message: describe(el) + ' is read-only' };
    let option = null;
    if (tag === 'SELECT') {
      const opts = Array.from(el.options);
      option = opts.find((o) => o.value === value) || opts.find((o) => o.text.trim() === value) || null;
      if (!option) return { error: 'no-option', message: describe(el) + ' has no option ' + JSON.stringify(value) + (omitted ? ' (omitted value selects the "" option)' : '') };
      if (option.disabled || option.matches(':disabled')) return { error: 'option-disabled', message: 'option ' + JSON.stringify(value) + ' of ' + describe(el) + ' is disabled' };
    } else if (tag === 'INPUT' && type !== 'text' && type !== 'search' && type !== 'password' && value !== '') {
      // Sanitizing types (number, date, email...) would silently drop an invalid value
      const probe = document.createElement('input');
      probe.type = type;
      probe.value = value;
      if (probe.value !== value && type !== 'email' && type !== 'url' && type !== 'tel') {
        return { error: 'invalid-value', message: JSON.stringify(value) + ' is not a valid value for ' + describe(el) + ' (type=' + type + ')' };
      }
    }
    el.focus();
    if (tag === 'SELECT') {
      option.selected = true;
    } else {
      const proto = tag === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, value);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true, inputType: 'insertReplacementText', data: value }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, target: describe(el), value: el.value };
    }
    el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true, target: describe(el), value: el.value };
  };

  const scrollTo = (top, sel) => {
    if (sel) {
      const q = query(sel);
      if (q.error) return q;
      if (!q.el) return { error: 'not-found', message: 'no element matches ' + sel };
      if (q.el.getClientRects().length === 0) return { error: 'hidden', message: describe(q.el) + ' is not rendered' };
      q.el.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else {
      window.scrollTo({ top, behavior: 'instant' });
    }
    return { ok: true, scrollX: window.scrollX, scrollY: window.scrollY };
  };

  const expectProbe = (sel) => {
    let list;
    try {
      list = document.querySelectorAll(sel);
    } catch (e) {
      return { error: 'invalid-selector', message: String((e && e.message) || e) };
    }
    let visible = 0;
    for (const el of list) if (isVisualVisible(el)) visible++;
    return { matched: list.length, visible };
  };

  const focusInfo = () => {
    const a = document.activeElement;
    const dropped = !a || a === document.body || a === document.documentElement;
    return { dropped, element: dropped ? 'body' : describe(a) };
  };

  return {
    vw,
    vh,
    describe,
    textOf,
    isVisualVisible,
    isVisible,
    toRgba,
    lum,
    ratio,
    blendOver,
    layoutBox,
    probePointer,
    fill,
    scrollTo,
    expectProbe,
    focusInfo,
  };
}

/** Wait two frames (bounded) and report what still blocks a stable capture. */
function pageProbe() {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      let fontsLoading = 0;
      try {
        for (const f of document.fonts) if (f.status === 'loading') fontsLoading++;
      } catch {
        // no FontFaceSet
      }
      resolve({ readyState: document.readyState, fontsLoading, url: location.href });
    };
    try {
      requestAnimationFrame(() => requestAnimationFrame(finish));
    } catch {
      // ignore
    }
    setTimeout(finish, 400);
  });
}

/** Scroll position after letting the browser settle a programmatic scroll (no synthetic events). */
function scrollSettle() {
  return new Promise((resolve) => {
    let last = null;
    let same = 0;
    const started = performance.now();
    const tick = () => {
      const pos = window.scrollX + ',' + window.scrollY;
      same = pos === last ? same + 1 : 0;
      last = pos;
      if (same >= 2 || performance.now() - started > 1000) {
        resolve({ scrollX: window.scrollX, scrollY: window.scrollY });
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => resolve({ scrollX: window.scrollX, scrollY: window.scrollY, timedOut: true }), 1500);
  });
}

/** Read-only bottom-bar check. With doScroll it first scrolls to the end (side page / side-effect phase only). */
function bottomBarCheck(lib, doScroll) {
  const { vw, vh, isVisible } = lib;
  const bars = Array.from(document.querySelectorAll('body *')).filter((el) => {
    if (!isVisible(el)) return false;
    const st = getComputedStyle(el);
    if (st.position !== 'fixed' && st.position !== 'sticky') return false;
    const r = el.getBoundingClientRect();
    return r.bottom >= vh - 2 && r.top > vh * 0.55 && r.width >= vw * 0.6 && r.height < vh * 0.4;
  });
  if (!bars.length) return null;
  if (doScroll) {
    const se = document.scrollingElement || document.documentElement;
    window.scrollTo(0, se.scrollHeight);
  }
  const barTop = Math.min(...bars.map((b) => b.getBoundingClientRect().top));
  for (const el of Array.from(document.querySelectorAll('button, a[href], input, select, textarea, label, h2, h3, p, li')).filter(isVisible)) {
    if (bars.some((b) => b.contains(el)) || el.closest('[role="dialog"], dialog')) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top < vh && r.bottom > barTop + 6 && r.top > barTop - 400) {
      const hit = document.elementFromPoint(Math.min(vw - 1, r.left + r.width / 2), Math.min(vh - 1, Math.max(barTop + 2, r.top + r.height / 2)));
      if (hit && bars.some((b) => b.contains(hit))) {
        const hiddenEl = (el.textContent || el.getAttribute('aria-label') || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 20);
        return (
          'Bottom fixed/sticky bar still covers "' + hiddenEl + '" when scrolled to the end — reserve the bar height (padding-bottom / scroll-padding-bottom) so the last content can scroll clear of it.'
        );
      }
    }
  }
  return null;
}

/**
 * Strictly read-only audit: no scrolling, no events, no DOM writes. All viewport-relative rules use
 * the target size (vw/vh), never innerWidth/innerHeight.
 */
function auditPage(lib, opts, bottomBarCheckFn) {
  const { vw, vh, isVisualVisible, isVisible, toRgba, lum, ratio, blendOver, describe, textOf } = lib;
  const parseRgba = toRgba;
  const layout = lib.layoutBox();
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const atTop = Math.abs(scrollY) < 0.5;
  const firstScreen = opts.initial || atTop;
  const overflowPx = Math.max(0, layout.scrollWidth - layout.clientWidth);
  const layoutWidthMismatch =
    opts.isMobile && Math.abs(layout.clientWidth - vw) > 1 ? { clientWidth: layout.clientWidth, targetWidth: vw } : null;
  const visualViewport = window.visualViewport
    ? {
        width: window.visualViewport.width,
        height: window.visualViewport.height,
        scale: window.visualViewport.scale,
        offsetLeft: window.visualViewport.offsetLeft,
        offsetTop: window.visualViewport.offsetTop,
      }
    : null;
  const media = {
    hover: window.matchMedia('(hover: hover)').matches,
    coarse: window.matchMedia('(pointer: coarse)').matches,
  };

  const brokenImages = Array.from(document.querySelectorAll('img'))
    .filter((img) => {
      const st = getComputedStyle(img);
      return st.display !== 'none' && st.visibility !== 'hidden' && (!img.complete || img.naturalWidth === 0);
    })
    .map((img) => img.getAttribute('src') || '<img>');

  const fonts = { loaded: [], failed: [], loading: [] };
  try {
    for (const f of document.fonts) {
      const fam = f.family.replace(/^["']|["']$/g, '');
      const bucket = f.status === 'loaded' ? fonts.loaded : f.status === 'error' ? fonts.failed : f.status === 'loading' ? fonts.loading : null;
      if (!bucket) continue;
      const label = f.status === 'loaded' ? fam : fam + ' ' + f.weight + (f.style !== 'normal' ? ' ' + f.style : '');
      if (!bucket.includes(label)) bucket.push(label);
    }
  } catch {
    // no FontFaceSet
  }

  // ---- Modal layer (actual hits, focus, reachability) and non-modal overlays ----
  const modalCandidates = [];
  const addModal = (el, source) => {
    if (el && !modalCandidates.some((c) => c.el === el)) modalCandidates.push({ el, source });
  };
  try {
    document.querySelectorAll(':modal').forEach((el) => addModal(el, ':modal'));
  } catch {
    // :modal unsupported
  }
  document.querySelectorAll('[aria-modal="true"]').forEach((el) => {
    if (isVisualVisible(el)) addModal(el, 'aria-modal');
  });
  const ownHits = (el) => {
    const r = el.getBoundingClientRect();
    const left = Math.max(0, r.left);
    const right = Math.min(vw, r.right);
    const top = Math.max(0, r.top);
    const bottom = Math.min(vh, r.bottom);
    if (right - left < 1 || bottom - top < 1) return 0;
    let hits = 0;
    for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      for (const fy of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const h = document.elementFromPoint(left + (right - left) * fx, top + (bottom - top) * fy);
        if (h && (h === el || el.contains(h))) hits++;
      }
    }
    return hits;
  };
  let modal = null;
  if (modalCandidates.length) {
    const active = document.activeElement;
    const scored = modalCandidates.map((c) => ({ ...c, hits: ownHits(c.el), focus: !!(active && c.el.contains(active)) }));
    const reachable = scored.filter((c) => c.hits > 0);
    const pool = reachable.length ? reachable : scored.filter((c) => c.focus);
    pool.sort((a, b) => Number(b.focus) - Number(a.focus) || b.hits - a.hits);
    modal = pool[0] || null;
  }
  const modalLayer = modal ? { element: describe(modal.el), source: modal.source } : null;

  const overlayRoots = [];
  const addOverlay = (el) => {
    if (!el || el.nodeType !== 1 || !isVisualVisible(el)) return;
    if (modalCandidates.some((c) => c.el === el)) return;
    if (el.id) {
      try {
        const trigger = document.querySelector('[aria-controls~="' + CSS.escape(el.id) + '"]');
        if (trigger && trigger.getAttribute('aria-expanded') === 'false') return;
      } catch {
        // ignore
      }
    }
    let root = null;
    for (let cur = el; cur && cur !== document.body && cur !== document.documentElement; cur = cur.parentElement) {
      const p = getComputedStyle(cur).position;
      if (p === 'absolute' || p === 'fixed') {
        root = cur;
        break;
      }
    }
    if (root && !overlayRoots.includes(root)) overlayRoots.push(root);
  };
  try {
    document.querySelectorAll(':popover-open').forEach(addOverlay);
  } catch {
    // ignore
  }
  try {
    document.querySelectorAll('dialog[open]:not(:modal)').forEach(addOverlay);
  } catch {
    document.querySelectorAll('dialog[open]').forEach(addOverlay);
  }
  document.querySelectorAll('[role="menu"], [role="listbox"], [role="dialog"], [role="alertdialog"], [role="tooltip"]').forEach(addOverlay);
  document.querySelectorAll('[aria-expanded="true"][aria-controls]').forEach((t) => {
    for (const id of (t.getAttribute('aria-controls') || '').split(/\s+/)) {
      if (id) addOverlay(document.getElementById(id));
    }
  });
  const overlayOf = (el) => overlayRoots.find((r) => r.contains(el)) || null;

  // ---- Interactive controls: overlap and occlusion ----
  const centerHitsSelf = (el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx >= vw || cy >= vh) return false;
    const h = document.elementFromPoint(cx, cy);
    return !!h && (h === el || el.contains(h));
  };
  let controls = Array.from(
    document.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]), [role="tab"], [role="menuitem"]'),
  )
    .filter((el) => !el.closest('[inert], [aria-hidden="true"]'))
    .filter(isVisualVisible)
    .filter((el) => !el.matches(':disabled') && getComputedStyle(el).pointerEvents !== 'none');
  if (modal) {
    controls = controls.filter((el) => modal.el.contains(el) || (overlayOf(el) && centerHitsSelf(el)));
  }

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
        const oa = overlayOf(a);
        const ob = overlayOf(b);
        if (oa !== ob) {
          // Cross-layer pair: expected when an overlay really paints above the other control
          const px = Math.max(ra.left, rb.left) + ix / 2;
          const py = Math.max(ra.top, rb.top) + iy / 2;
          if (px >= 0 && py >= 0 && px < vw && py < vh) {
            const stack = document.elementsFromPoint(px, py);
            const indexIn = (node) => stack.findIndex((n) => n === node || node.contains(n));
            const above = (root, other) => {
              if (!root) return false;
              const ir = indexIn(root);
              const io = indexIn(other);
              return ir !== -1 && (io === -1 || ir < io);
            };
            if (above(oa, b) || above(ob, a)) continue;
          }
        }
        overlapping.push({ a: textOf(a), b: textOf(b) });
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
      const ov = overlayOf(hit);
      if (ov && !ov.contains(el)) continue; // an open overlay above another layer is expected coverage
      occluded.push({ target: textOf(el), by: describe(hit) });
    }
  }

  // ---- Text contrast: every visible text node, composited through ancestors and group opacity ----
  const mediaEls = Array.from(document.querySelectorAll('img, picture, video, canvas, svg')).filter(isVisible);
  const underlay = (node, cx, cy) => {
    for (let sib = node.previousElementSibling; sib; sib = sib.previousElementSibling) {
      const sst = getComputedStyle(sib);
      if (sst.position !== 'absolute' && sst.position !== 'fixed') continue;
      if (sst.display === 'none' || sst.visibility === 'hidden' || parseFloat(sst.opacity) < 0.05) continue;
      const sr = sib.getBoundingClientRect();
      if (cx < sr.left || cx > sr.right || cy < sr.top || cy > sr.bottom) continue;
      if (sst.backgroundImage && sst.backgroundImage !== 'none') return 'indeterminate';
      const sbg = toRgba(sst.backgroundColor);
      if (sbg && sbg.a >= 0.92) return sbg;
    }
    return null;
  };
  const opacityUntil = (n, el) => {
    let o = 1;
    for (let cur = n; cur && cur.nodeType === 1 && !cur.contains(el); cur = cur.parentElement) {
      const v = parseFloat(getComputedStyle(cur).opacity);
      if (Number.isFinite(v)) o *= v;
    }
    return o;
  };
  const rootCanvas = () => {
    const htmlBg = toRgba(getComputedStyle(document.documentElement).backgroundColor);
    const bodyBg = document.body ? toRgba(getComputedStyle(document.body).backgroundColor) : null;
    const layers = [];
    if (htmlBg && htmlBg.a > 0.004) {
      if (bodyBg && bodyBg.a > 0.004) layers.push(bodyBg);
      layers.push(htmlBg);
    } else if (bodyBg && bodyBg.a > 0.004) {
      layers.push(bodyBg);
    }
    layers.push({ r: 255, g: 255, b: 255, a: 1 });
    return layers;
  };
  const pageImage = () => {
    const bi = (el) => {
      const v = el ? getComputedStyle(el).backgroundImage : 'none';
      return v && v !== 'none';
    };
    return bi(document.documentElement) || bi(document.body);
  };
  const textContrast = (el, rect, st) => {
    let fill = toRgba(st.webkitTextFillColor || st.color);
    if (!fill) fill = toRgba(st.color);
    if (!fill) return { indeterminate: 'unparsed text color' };
    if (fill.a < 0.02) return { indeterminate: 'transparent text fill (background-clip:text or stroke-only)' };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let T = { ...fill };
    let B = { r: 0, g: 0, b: 0, a: 0 };
    const ancestors = new Set();
    for (let cur = el; cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement; cur = cur.parentElement) {
      ancestors.add(cur);
      const cs = cur === el ? st : getComputedStyle(cur);
      if (B.a < 0.98 && cs.backgroundImage && cs.backgroundImage !== 'none') return { indeterminate: 'background image or gradient behind text' };
      const bg = toRgba(cs.backgroundColor);
      if (bg && bg.a > 0.004) {
        T = blendOver(T, bg);
        B = blendOver(B, bg);
      }
      const o = parseFloat(cs.opacity);
      if (Number.isFinite(o) && o < 1) {
        T = { ...T, a: T.a * o };
        B = { ...B, a: B.a * o };
      }
      if (B.a < 0.98 && cs.position !== 'static') {
        const u = underlay(cur, cx, cy);
        if (u === 'indeterminate') return { indeterminate: 'image or gradient underlay' };
        if (u) {
          T = blendOver(T, u);
          B = blendOver(B, u);
        }
      }
    }
    if (B.a < 0.98) {
      if (cx >= 0 && cx < vw && cy >= 0 && cy < vh && typeof document.elementsFromPoint === 'function') {
        const stack = document.elementsFromPoint(cx, cy);
        const start = stack.findIndex((n) => n === el || n.contains(el));
        const below = start >= 0 ? stack.slice(start + 1) : stack;
        for (const n of below) {
          if (n === document.body || n === document.documentElement) break;
          if (ancestors.has(n) || n.contains(el)) continue;
          if (/^(IMG|PICTURE|VIDEO|CANVAS|SVG|IFRAME|EMBED|OBJECT)$/.test(n.tagName.toUpperCase())) return { indeterminate: 'image or media behind text' };
          const ns = getComputedStyle(n);
          if (ns.backgroundImage && ns.backgroundImage !== 'none') return { indeterminate: 'background image or gradient behind text' };
          const nb = toRgba(ns.backgroundColor);
          if (nb && nb.a > 0.004) {
            const layer = { ...nb, a: nb.a * opacityUntil(n, el) };
            T = blendOver(T, layer);
            B = blendOver(B, layer);
          }
          if (B.a >= 0.98) break;
        }
      } else {
        for (const m of mediaEls) {
          if (m === el || el.contains(m) || m.contains(el)) continue;
          const mr = m.getBoundingClientRect();
          if (cx >= mr.left && cx <= mr.right && cy >= mr.top && cy <= mr.bottom) return { indeterminate: 'image or media behind text' };
        }
      }
    }
    if (B.a < 0.999) {
      if (B.a < 0.98 && pageImage()) return { indeterminate: 'page background image' };
      for (const layer of rootCanvas()) {
        T = blendOver(T, layer);
        B = blendOver(B, layer);
      }
    }
    const size = parseFloat(st.fontSize) || 14;
    return { ratio: ratio(T, B), floor: size >= 18 ? 3.0 : 4.2, size };
  };
  const CONTROL_HOSTS = 'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="option"], label, summary';
  const isSymbols = (s) => /^[\p{P}\p{S}]*$/u.test(s);
  const nearestBlock = (el) => {
    for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
      const d = getComputedStyle(cur).display;
      if (d !== 'inline' && d !== 'contents') return cur;
    }
    return document.body;
  };
  const hasOtherVisibleText = (host, skip) => {
    const w = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (n === skip) continue;
      const t = n.textContent.replace(/\s+/g, '');
      if (!t || isSymbols(t)) continue;
      const p = n.parentElement;
      if (!p || p.closest('script, style, noscript, template')) continue;
      if (isVisualVisible(p)) return true;
    }
    return false;
  };
  const contrastFails = [];
  let contrastFailCount = 0;
  const indeterminateSamples = [];
  let indeterminateCount = 0;
  const sampledEls = new Set();
  if (document.body) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    let budget = 6000;
    while ((node = walker.nextNode()) && budget-- > 0) {
      const compact = node.textContent.replace(/\s+/g, '');
      if (!compact) continue;
      const el = node.parentElement;
      if (!el || sampledEls.has(el)) continue;
      if (el.closest('script, style, noscript, template, svg, option, select, textarea')) continue;
      if (!isVisualVisible(el)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = Array.from(range.getClientRects()).find((r) => r.width > 0.5 && r.height > 0.5);
      if (!rect) continue;
      // Decorative 1–2 symbol glyphs next to real visible text (› beside a label) are skipped before dedupe
      if (/^[\p{P}\p{S}]{1,2}$/u.test(compact) && hasOtherVisibleText(el.closest(CONTROL_HOSTS) || nearestBlock(el), node)) continue;
      sampledEls.add(el);
      const st = getComputedStyle(el);
      const res = textContrast(el, rect, st);
      const text = node.textContent.replace(/\s+/g, ' ').trim().slice(0, 32);
      if (res.indeterminate) {
        indeterminateCount++;
        if (indeterminateSamples.length < 5) indeterminateSamples.push({ text, reason: res.indeterminate });
        continue;
      }
      if (res.ratio < res.floor) {
        contrastFailCount++;
        if (contrastFails.length < 10) {
          contrastFails.push({ text, ratio: Number(res.ratio.toFixed(2)), floor: res.floor, fontSize: res.size, element: describe(el) });
        }
      }
    }
  }

  // ---- Open dialogs / drawers pushed out of the viewport ----
  const clippedDialogs = [];
  for (const el of document.querySelectorAll('dialog, [role="dialog"], [role="alertdialog"], aside')) {
    if (el.tagName === 'DIALOG' && !el.open) continue;
    if (!isVisualVisible(el)) continue;
    const st = getComputedStyle(el);
    if (el.tagName === 'ASIDE' && st.position !== 'fixed' && st.position !== 'absolute') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 80 || r.height <= 80) continue;
    const intersects = r.right > 0 && r.left < vw && r.bottom > 0 && r.top < vh;
    if (!intersects && el.closest('[aria-hidden="true"], [inert]')) continue; // collapsed off-canvas drawer
    if (r.right > vw + 2 || r.left < -2) {
      clippedDialogs.push({ element: describe(el), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }

  // ---- Advisories (non-blocking) ----
  // Legacy background estimate kept for advisory heuristics only
  const effectiveBg = (el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let acc = { r: 0, g: 0, b: 0, a: 0 };
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement) {
      const st = getComputedStyle(cur);
      if (acc.a < 0.85 && st.backgroundImage && st.backgroundImage !== 'none') return null;
      const bg = parseRgba(st.backgroundColor);
      if (bg && bg.a > 0.02) {
        acc = blendOver(acc, bg);
        if (acc.a >= 0.92) return acc;
      }
      const under = st.position !== 'static' ? underlay(cur, cx, cy) : null;
      if (under === 'indeterminate') return null;
      if (under) return blendOver(acc, under);
      cur = cur.parentElement;
    }
    const bodyBg = (document.body && parseRgba(getComputedStyle(document.body).backgroundColor)) || { r: 255, g: 255, b: 255, a: 1 };
    const base = bodyBg.a > 0.02 ? bodyBg : { r: 255, g: 255, b: 255, a: 1 };
    return acc.a > 0.02 ? blendOver(acc, { ...base, a: 1 }) : { ...base, a: 1 };
  };

  const advisories = [];
  if (firstScreen && layout.scrollHeight > vh && layout.scrollHeight <= vh + 80) {
    const sh = Math.round(layout.scrollHeight);
    advisories.push(
      'Single-screen spill: scrollHeight (' + sh + 'px) exceeds viewport (' + vh + 'px) by ' + (sh - vh) + 'px — tighten spacing to fit 100vh cleanly.',
    );
  }

  if (firstScreen) {
    let slicedCount = 0;
    for (const el of Array.from(document.querySelectorAll('h1, h2, h3, button')).filter(isVisible)) {
      const r = el.getBoundingClientRect();
      if (r.height > 14 && r.height < 110 && r.top < vh - 8 && r.bottom > vh + 8) {
        const txt = (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 24);
        advisories.push(
          'Viewport fold (' + vh + 'px) slices across "' + txt + '" (' + Math.round(r.top) + '..' + Math.round(r.bottom) + 'px) — adjust above-the-fold vertical rhythm.',
        );
        if (++slicedCount >= 3) break;
      }
    }
  }

  let orphanCount = 0;
  for (const el of Array.from(document.querySelectorAll('h1, h2, h3, p')).filter(isVisible)) {
    const txt = (el.textContent || '').trim();
    if (txt.length < 8 || !/[一-鿿]/.test(txt)) continue;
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
    if (r.width > 160 && r.height > 75 && hasBorder) borderedBoxes++;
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
      'Boxed card grid detected (' + borderedBoxes + ' four-sided bordered containers) — for browse catalogs and lists, replace 4-sided card boxes with open horizontal hairlines and column gutters.',
    );
  } else if (borderedBoxes >= 4 && badgeBoxes >= 6) {
    advisories.push(
      'High box/badge density (' + borderedBoxes + ' bordered boxes, ' + badgeBoxes + ' badges/controls) — consider hairlines + whitespace + plain-text normal states.',
    );
  }

  // Washed-out light-on-light chrome advisory (bleached header + outline-only initial actions on light canvas)
  const pageBodyBg = (document.body && parseRgba(getComputedStyle(document.body).backgroundColor)) || { r: 255, g: 255, b: 255, a: 1 };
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
        'Washed-out light-on-light chrome (pale header + outline-only buttons on light canvas) — anchor tonal contrast with a solid brand/dark structural header band or crisp filled primary controls.',
      );
    }
  }

  for (const btn of Array.from(
    document.querySelectorAll('form button[type="submit"], form input[type="submit"], [role="dialog"] button[type="submit"], aside button[type="submit"]'),
  ).filter(isVisible)) {
    if (btn.disabled && btn.getAttribute('aria-busy') !== 'true') {
      const txt = (btn.textContent || btn.value || 'Submit').trim().slice(0, 24);
      advisories.push(
        'Form submit button "' + txt + '" is disabled while idle — keep Submit clickable during editing so clicking it validates all fields and shows inline errors.',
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
          'Mobile button "' + txt.slice(0, 20) + '" is only ' + Math.round(r.height) + 'px tall (< 36px) — keep comfortable mobile touch targets and allow natural vertical scroll instead of cramming all rows into 100vh.',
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
      const glued = /[一-鿿A-Za-z]/.test(txt[i - 1] || '') && /[一-鿿A-Za-z]/.test(txt[i + 1] || '');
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
        'Linkless explanatory <footer> ("' + ftxt.slice(0, 48) + '") — omit <footer> when there are no real navigation or legal links; never dump specs, counts, legends, or rules in a footer.',
      );
      break;
    } else if (fDots >= 3) {
      advisories.push('Footer uses repeated "·" separator chains ("' + ftxt.slice(0, 48) + '") — keep footers minimal and avoid middle-dot metadata strings.');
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
    const own = Array.from(el.childNodes)
      .map((c) => (c.nodeType === 3 ? c.textContent : ' x '))
      .join('');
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
      'Long "·" chain ("' + longChain + '") — keep "·" to one short run of 2–3 same-kind facts; split mixed facts into their own visual forms or drop the dots.',
    );
  }
  for (const [, rows] of rowChains) {
    if (rows.length >= 3) {
      advisories.push(
        'Every row repeats a 3-field "·" chain ("' + rows[0].slice(0, 40) + '", ' + rows.length + ' rows) — align these fields as columns so they can be compared down the list.',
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
    if (!cjkMonoSample && fs <= 13.5 && /[一-鿿]/.test(txt) && monoRe.test((st.fontFamily || '').trim()) && !cjkFaceRe.test(st.fontFamily || '')) {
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
      'Chinese small text set in a bare monospace stack ("' + cjkMonoSample + '") — CJK will fall back to an uncontrolled system face; keep mono for numbers/codes/IDs, or if the surface commits to a mono voice, name an explicit CJK partner (e.g. "PingFang SC", "Noto Sans SC") or a CJK-aligned mono (Sarasa Mono SC, Maple Mono CN).',
    );
  }
  if (kickerHits >= 2) {
    advisories.push(
      'AI kicker/ordinal/figure-plate pattern (' + kickerHits + ' hits, e.g. "' + kickerSample + '") — remove "01 / SECTION" hats, tracked-out uppercase eyebrows above headings, and "FIG. 01 / PLATE 01" hero labels.',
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
      'Decorative colored left-border strips detected (' + borderLeftStrips + ' elements) — remove border-left callout patches on summary tiles/rows; use clean typography, alignment, and real data bars.',
    );
  }

  if (firstScreen && vw >= 1200) {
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
        if (ir.left >= vw * 0.42 && ir.width <= vw * 0.5 && ir.right <= vw - 32) {
          advisories.push(
            'Default 2-column text-left + boxed-photo-right hero detected — avoid trapping the hero visual in a right-hand picture frame; consider full-bleed visual stage, seamless ground-melted object, or instrument-first composition.',
          );
        }
      }
    }
  }

  // Shared line measurement for wrapped headings
  const measureLines = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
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
    return lines.map((l) => l.right - l.left);
  };

  // Unbalanced display headings: a short last line under a long one (Latin or CJK)
  let unbalanced = 0;
  for (const el of Array.from(document.querySelectorAll('h1, h2')).filter(isVisible)) {
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt.length < 6) continue;
    if (Array.from(el.querySelectorAll('*')).some((n) => getComputedStyle(n).transform !== 'none')) continue;
    try {
      const widths = measureLines(el);
      if (widths.length < 2) continue;
      const maxW = Math.max(...widths);
      const lastW = widths[widths.length - 1];
      if (maxW > 160 && lastW < maxW * 0.34) {
        advisories.push(
          'Unbalanced heading wrap in "' + txt.slice(0, 26) + '" (last line ' + Math.round((lastW / maxW) * 100) + '% of the longest) — add text-wrap: balance to headings and break CJK display lines only at phrase boundaries (<br> or keep-together inline-block spans).',
        );
        if (++unbalanced >= 2) break;
      }
    } catch {
      // ignore range errors
    }
  }

  // Content clipped or scrolling inside containers (cut-off table columns / row actions)
  const reportedClip = [];
  for (const el of Array.from(document.querySelectorAll('div, section, main, aside, form, nav, table, ul')).filter(isVisible)) {
    if (reportedClip.some((p) => p.contains(el))) continue;
    const st = getComputedStyle(el);
    const ox = st.overflowX;
    if (!/hidden|auto|scroll|clip/.test(ox)) continue;
    const hidden = el.scrollWidth - el.clientWidth;
    if (hidden < 8 || el.clientWidth < 120) continue;
    if (st.scrollSnapType && st.scrollSnapType !== 'none') continue;
    const rowish = el.querySelector('table, tr, [role="row"], [role="grid"]') || el.querySelectorAll('button, a[href], input, select').length >= 3;
    if (!rowish) continue;
    const scrolls = /auto|scroll/.test(ox);
    if (scrolls && vw < 1024) continue; // narrow screens may scroll tables sideways
    const tag = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '');
    advisories.push(
      (scrolls ? 'Horizontal scroll inside <' : 'Content clipped inside <') + tag + '> (' + hidden + 'px of columns/actions out of view at ' + vw + 'px) — make the table fit the target viewport: drop or merge secondary columns, move row actions into the detail pane, or narrow side panels.',
    );
    reportedClip.push(el);
    if (reportedClip.length >= 2) break;
  }
  let clippedActionCells = 0;
  let clippedTextCells = 0;
  let clippedCellSample = null;
  for (const td of Array.from(document.querySelectorAll('td, th, [role="cell"], [role="gridcell"]')).filter(isVisible)) {
    if (td.scrollWidth <= td.clientWidth + 4) continue;
    if (td.querySelector('button, a, input, select, [role="button"]')) {
      clippedActionCells++;
      if (!clippedCellSample) clippedCellSample = (td.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    } else {
      clippedTextCells++;
    }
  }
  if (clippedActionCells > 0) {
    advisories.push(
      'Row controls clipped inside table cells (' + clippedActionCells + ' cells, e.g. "' + clippedCellSample + '") at ' + vw + 'px — widen the action column, shorten secondary columns, or move the action into the detail pane; controls must never be cut off.',
    );
  } else if (clippedTextCells >= 4) {
    advisories.push(
      clippedTextCells + ' table cells are truncated at ' + vw + 'px — make primary columns fit (drop or merge secondary columns) instead of ellipsizing data operators need to read.',
    );
  }
  let truncatedBtn = null;
  for (const b of Array.from(document.querySelectorAll('button, a[class*="btn"], [role="button"]')).filter(isVisible)) {
    if (b.scrollWidth > b.clientWidth + 2 && getComputedStyle(b).overflow !== 'visible') {
      truncatedBtn = (b.textContent || '').trim().slice(0, 24);
      break;
    }
  }
  if (truncatedBtn) {
    advisories.push('Button label truncated ("' + truncatedBtn + '") — give actions room to show their full label at this viewport.');
  }

  // Ellipsized text squeezed until only a character or two is left. Ordinary long-title ellipsis keeps
  // more than 3em of text and is not reported.
  let crushedCount = 0;
  let crushedSample = null;
  for (const el of Array.from(document.querySelectorAll('body *')).filter(isVisible)) {
    if (el.matches('button, [role=button], input, select, textarea')) continue;
    const st = getComputedStyle(el);
    if (!/ellipsis/.test(st.textOverflow) || !/hidden|clip/.test(st.overflowX)) continue;
    if (el.scrollWidth <= el.clientWidth + 2) continue;
    const room = el.clientWidth - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0);
    if (room >= (parseFloat(st.fontSize) || 14) * 3) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) continue;
    crushedCount++;
    if (!crushedSample) crushedSample = txt.slice(0, 24);
  }
  if (crushedCount > 0) {
    advisories.push(
      'Text cut to a character or two (' + crushedCount + ' elements, e.g. "' + crushedSample + '") at ' + vw + 'px — widen the column, wrap the text onto its own line, or drop the field.',
    );
  }

  // Type scale sprawl. Inline code, sub/sup, and SVG labels scale with their surroundings and are left out.
  const typeSizes = new Set();
  const typeWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (typeWalker.nextNode()) {
    const el = typeWalker.currentNode.parentElement;
    if (!typeWalker.currentNode.data.trim() || !el || el.closest('script, style, code, kbd, samp, sub, sup, svg') || !isVisible(el)) continue;
    typeSizes.add(Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10);
  }
  if (typeSizes.size > 12) {
    advisories.push(
      typeSizes.size + ' different font sizes on one screen (' + Array.from(typeSizes).sort((a, b) => a - b).join(', ') + 'px) — merge near-equal sizes into a short set of type tokens.',
    );
  }

  // Card-in-card nesting (boxed block inside a boxed parent)
  const isBoxed = (st) =>
    ['Top', 'Right', 'Bottom', 'Left'].every((side) => parseFloat(st['border' + side + 'Width']) >= 1) || (st.boxShadow && st.boxShadow !== 'none');
  let nested = 0;
  let nestedSample = null;
  for (const el of Array.from(document.querySelectorAll('div, section, article, li, aside, fieldset')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    if (r.width < 160 || r.height < 75) continue;
    if (el.closest('dialog, [role="dialog"], [aria-modal="true"]')) continue;
    if (!isBoxed(getComputedStyle(el))) continue;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const pr = p.getBoundingClientRect();
      const ps = getComputedStyle(p);
      if (pr.width >= 220 && pr.height >= 120 && ps.position !== 'fixed' && isBoxed(ps)) {
        nested++;
        if (!nestedSample) nestedSample = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
        break;
      }
    }
  }
  if (nested >= 2) {
    advisories.push(
      'Card-in-card nesting (' + nested + ' boxed blocks inside boxed parents, e.g. "' + nestedSample + '") — flatten inner boxes into label/value lists split by one divider or whitespace.',
    );
  }

  // Flat text-only tiles standing in for product imagery (read as unfinished placeholders)
  const flatTiles = [];
  for (const el of Array.from(document.querySelectorAll('div, figure, span, a, header')).filter(isVisible)) {
    const r = el.getBoundingClientRect();
    if (r.width < 110 || r.height < 90 || r.width > vw * 0.6) continue;
    const ar = r.width / r.height;
    if (ar < 0.6 || ar > 2.2) continue;
    const st = getComputedStyle(el);
    if (st.backgroundImage && st.backgroundImage !== 'none') continue;
    const bg = parseRgba(st.backgroundColor);
    if (!bg || bg.a < 0.9) continue;
    if (el.querySelector('img, svg, canvas, video, picture, iframe, input, select, textarea, button')) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt.length > 28) continue;
    const parentBg = el.parentElement ? effectiveBg(el.parentElement) : null;
    if (parentBg && Math.abs(lum(parentBg) - lum(bg)) < 0.015) continue;
    if (flatTiles.some((t) => el.contains(t) || t.contains(el))) continue;
    flatTiles.push(el);
  }
  if (flatTiles.length >= 3) {
    advisories.push(
      'Flat text-only tiles stand in for imagery (' + flatTiles.length + ' solid blocks holding only a label, e.g. "' + (flatTiles[0].textContent || '').trim().slice(0, 20) + '") — they read as unfinished placeholders; use real photos (fetch_assets.mjs media) or a deliberate drawn rendering of the product or material keyed to its real attributes.',
    );
  }

  // Choice grids leaving a single orphan option on the last row
  let orphanGrid = null;
  for (const g of Array.from(document.querySelectorAll('div, ul, fieldset, section')).filter(isVisible)) {
    const st = getComputedStyle(g);
    if (st.display !== 'grid' && st.display !== 'inline-grid') continue;
    const items = Array.from(g.children).filter(isVisible);
    if (items.length < 3) continue;
    const choiceLike = items.every(
      (it) => it.matches('button, label, a, [role="radio"], [role="option"], [role="button"]') || it.querySelector('input[type="radio"], input[type="checkbox"], button'),
    );
    if (!choiceLike) continue;
    const tops = items.map((it) => Math.round(it.getBoundingClientRect().top));
    const firstRow = tops.filter((t) => Math.abs(t - tops[0]) < 4).length;
    const lastTop = tops[tops.length - 1];
    const lastRow = tops.filter((t) => Math.abs(t - lastTop) < 4).length;
    if (firstRow >= 2 && lastRow === 1 && items.length > firstRow) {
      orphanGrid = (items[items.length - 1].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 16);
      break;
    }
  }
  if (orphanGrid) {
    advisories.push(
      'Option grid ends with a single orphan cell ("' + orphanGrid + '") — let the last option span the row, rebalance the column count, or use a one-column list.',
    );
  }

  // Fixed / sticky bottom bars: on a single-screen page the end is already in view, so check read-only here.
  // Taller pages are checked after the state is sealed (side page or side-effect phase), never on the main page.
  let bottomBarChecked = false;
  if (layout.scrollHeight <= vh + 0.5) {
    bottomBarChecked = true;
    try {
      const msg = bottomBarCheckFn(lib, false);
      if (msg) advisories.push(msg);
    } catch {
      // ignore
    }
  }

  // CJK word split across heading lines (e.g. "办 / 公室"), via the browser's word segmenter.
  // Glyphs are compared in the frame of a shared rotated ancestor; pairs that cannot be compared are skipped.
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const seg = new Intl.Segmenter('zh', { granularity: 'word' });
      const rotCache = new Map();
      const rotationOf = (el) => {
        if (rotCache.has(el)) return rotCache.get(el);
        const cs = getComputedStyle(el);
        let res = null;
        const tf = cs.transform;
        if (tf && tf !== 'none') {
          const nums = (tf.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
          let m = null;
          if (tf.startsWith('matrix3d(') && nums.length >= 16) m = [nums[nums.length - 16], nums[nums.length - 15], nums[nums.length - 12], nums[nums.length - 11]];
          else if (tf.startsWith('matrix(') && nums.length >= 6) m = nums.slice(0, 4);
          if (!m) res = 'unreliable';
          else {
            const [a, b, c, d] = m;
            if (Math.abs(b) > 1e-6 || Math.abs(c) > 1e-6) {
              const ortho = Math.abs(a * c + b * d) <= 1e-3 * Math.hypot(a, b) * Math.hypot(c, d);
              res = ortho ? { angle: Math.atan2(b, a) } : 'unreliable';
            }
          }
        }
        const rp = cs.rotate;
        if (rp && rp !== 'none') {
          const m = rp.match(/^(-?[\d.]+)deg$/);
          res = !m || res ? 'unreliable' : { angle: (Number(m[1]) * Math.PI) / 180 };
        }
        rotCache.set(el, res);
        return res;
      };
      const chainOf = new Map();
      const rotatedChain = (el) => {
        if (chainOf.has(el)) return chainOf.get(el);
        const out = [];
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          const r = rotationOf(cur);
          if (r) out.push({ el: cur, r });
        }
        chainOf.set(el, out);
        return out;
      };
      let splitSample = null;
      for (const h of Array.from(document.querySelectorAll('h1, h2, h3')).filter(isVisualVisible)) {
        if (splitSample) break;
        if ((parseFloat(getComputedStyle(h).fontSize) || 0) < 20 || !/[一-鿿]/.test(h.textContent || '')) continue;
        const chars = [];
        const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const chain = node.parentElement ? rotatedChain(node.parentElement) : [];
          for (let i = 0; i < node.textContent.length; i++) {
            const rg = document.createRange();
            rg.setStart(node, i);
            rg.setEnd(node, i + 1);
            const r = rg.getClientRects()[0];
            chars.push({ ch: node.textContent[i], r: r || null, chain });
          }
        }
        const text = chars.map((c) => c.ch).join('');
        for (const s of seg.segment(text)) {
          if (!s.isWordLike || s.segment.length < 2 || !/[一-鿿]/.test(s.segment)) continue;
          const glyphs = chars.slice(s.index, s.index + s.segment.length).filter((g) => g.r);
          for (let k = 1; k < glyphs.length; k++) {
            const g1 = glyphs[k - 1];
            const g2 = glyphs[k];
            let dy = null;
            if (g1.chain.length === 0 && g2.chain.length === 0) {
              dy = Math.abs(Math.round(g1.r.top) - Math.round(g2.r.top));
            } else if (g1.chain.length === 1 && g2.chain.length === 1 && g1.chain[0].el === g2.chain[0].el && g1.chain[0].r !== 'unreliable') {
              const ang = g1.chain[0].r.angle;
              const local = (g) => -Math.sin(ang) * (g.r.left + g.r.width / 2) + Math.cos(ang) * (g.r.top + g.r.height / 2);
              dy = Math.abs(local(g1) - local(g2));
            }
            if (dy !== null && dy > 4) {
              const word = glyphs.map((g) => g.ch);
              splitSample = word.slice(0, k).join('') + ' / ' + word.slice(k).join('') + '" in "' + text.replace(/\s+/g, ' ').trim().slice(0, 24);
              break;
            }
          }
          if (splitSample) break;
        }
      }
      if (splitSample) {
        advisories.push(
          'CJK word split across heading lines: "' + splitSample + '" — break display headlines at phrase boundaries (explicit <br> or keep-together inline-block spans per phrase) and re-check every viewport.',
        );
      }
    }
  } catch {
    // ignore
  }

  // Empty band in the first screen (display-led pages): initial state at the top only, read-only
  if (opts.initial && atTop) {
    try {
      const displayLed = Array.from(document.querySelectorAll('h1, h2'))
        .filter(isVisible)
        .some((h) => (parseFloat(getComputedStyle(h).fontSize) || 0) >= 36);
      if (displayLed && layout.scrollHeight > vh * 1.2) {
        const mediaSel = 'svg, img, canvas, video, picture, iframe, button, input, select, textarea';
        const svgBoxes = new Map();
        const svgArtBox = (svg) => {
          if (svgBoxes.has(svg)) return svgBoxes.get(svg);
          let box = null;
          for (const sh of svg.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon, text, image, use')) {
            const r = sh.getBoundingClientRect();
            if (r.width < 1 && r.height < 1) continue;
            box = box
              ? { l: Math.min(box.l, r.left), t: Math.min(box.t, r.top), r: Math.max(box.r, r.right), b: Math.max(box.b, r.bottom) }
              : { l: r.left, t: r.top, r: r.right, b: r.bottom };
          }
          svgBoxes.set(svg, box);
          return box;
        };
        const hasPaint = (el, x, y) => {
          if (!el || el === document.documentElement || el === document.body) return false;
          // A bare <svg> root hit counts only inside the drawing's own extent (hairline art), not its empty canvas
          if (el.tagName.toLowerCase() === 'svg') {
            const b = svgArtBox(el);
            return !!b && x >= b.l && x <= b.r && y >= b.t && y <= b.b;
          }
          if (el.closest(mediaSel)) return true;
          // Media with pointer-events: none is skipped by elementFromPoint; look for it under the hit element
          for (const m of el.querySelectorAll('svg, img, canvas, video')) {
            if (m.parentElement && m.parentElement.closest('svg')) continue;
            const r = m.getBoundingClientRect();
            if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
            if (m.tagName.toLowerCase() !== 'svg') return true;
            const b = svgArtBox(m);
            if (b && x >= b.l && x <= b.r && y >= b.t && y <= b.b) return true;
          }
          const bi = getComputedStyle(el).backgroundImage;
          return !!bi && bi !== 'none' && bi.indexOf('url(') !== -1;
        };
        const textAt = (el, x, y) => {
          for (const n of el.childNodes) {
            if (n.nodeType !== 3 || !n.textContent.trim()) continue;
            const rg = document.createRange();
            rg.selectNodeContents(n);
            for (const r of rg.getClientRects()) {
              if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) return true;
            }
          }
          return false;
        };
        const rowFilled = (y) => {
          for (let i = 1; i <= 15; i++) {
            const x = (vw * i) / 16;
            const el = document.elementFromPoint(x, y);
            if (hasPaint(el, x, y) || (el && textAt(el, x, y))) return true;
          }
          return false;
        };
        const step = 12;
        let run = 0;
        let best = 0;
        let bestEnd = 0;
        for (let y = 6; y < vh; y += step) {
          if (rowFilled(y)) {
            run = 0;
          } else {
            run += step;
            if (run > best) {
              best = run;
              bestEnd = y;
            }
          }
        }
        if (best >= vh * 0.25) {
          advisories.push(
            'Empty band in the first screen: ~' + Math.round(best) + 'px of the first ' + vh + 'px (ending near y=' + Math.round(bestEnd) + ') carries no text, image, or control — unless it is deliberate breathing room, scale the protagonist visual up to fill its stage, tighten the hero, or let the first content row rise into view.',
          );
        }
      }
    } catch {
      // ignore
    }
  }

  // Grid hole advisory: a non-final row of a multi-column grid leaves a large empty gap
  try {
    let holeSample = null;
    for (const g of Array.from(document.querySelectorAll('body *'))) {
      if (holeSample) break;
      const gs = getComputedStyle(g);
      const isGrid = gs.display === 'grid' || gs.display === 'inline-grid';
      const isWrap = (gs.display === 'flex' || gs.display === 'inline-flex') && gs.flexWrap === 'wrap' && gs.flexDirection.indexOf('row') === 0;
      if (!isGrid && !isWrap) continue;
      const kids = Array.from(g.children).filter((c) => isVisible(c) && getComputedStyle(c).position !== 'absolute' && getComputedStyle(c).position !== 'fixed');
      if (kids.length < 4) continue;
      const gr = g.getBoundingClientRect();
      const innerW = gr.width - (parseFloat(gs.paddingLeft) || 0) - (parseFloat(gs.paddingRight) || 0);
      if (innerW < 480 || gr.width < vw * 0.4) continue;
      const rows = [];
      for (const c of kids) {
        const r = c.getBoundingClientRect();
        if (r.height < 60) continue;
        const row = rows.find((x) => Math.abs(x.top - r.top) <= 4);
        if (row) row.items.push(r);
        else rows.push({ top: r.top, items: [r] });
      }
      if (rows.length < 3) continue;
      rows.sort((a, b) => a.top - b.top);
      const maxCount = Math.max(...rows.map((x) => x.items.length));
      if (maxCount < 2) continue;
      for (let i = 0; i < rows.length - 1; i++) {
        const it = rows[i].items;
        const left = Math.min(...it.map((r) => r.left));
        const right = Math.max(...it.map((r) => r.right));
        if (it.length < maxCount && right - left < innerW * 0.6) {
          const el = kids.find((c) => Math.abs(c.getBoundingClientRect().top - rows[i].top) <= 4);
          holeSample = ((el && el.innerText) || '').replace(/\s+/g, ' ').trim().slice(0, 24) || el.tagName.toLowerCase();
          break;
        }
      }
    }
    if (holeSample) {
      advisories.push(
        'Grid hole: a row above the last leaves a large empty gap beside "' + holeSample + '" — a featured/spanning item is not spanning (check class-name collisions such as a shared .lead or .hero rule capping its width) or an item is missing.',
      );
    }
  } catch {
    // ignore
  }

  // Small reading text advisory (desktop prose paragraphs under 15px)
  try {
    if (vw >= 1024) {
      const prose = Array.from(document.querySelectorAll('p, li, dd, figcaption, blockquote')).filter((el) => {
        if (!isVisible(el) || el.closest('nav, table, form, button, header, [role=dialog], [role=grid], [role=listbox], [role=tablist]')) return false;
        if (el.querySelector('p, li, ul, ol, dl')) return false;
        const t = (el.innerText || '').replace(/\s+/g, ' ').trim();
        const cjk = (t.match(/[一-鿿]/g) || []).length;
        return cjk >= 18 || t.length >= 48;
      });
      // Display-led pages (big h1/h2) are read like persuasion/editorial pages: floor 15px. Dense tools: floor 14px.
      const display = Array.from(document.querySelectorAll('h1, h2'))
        .filter(isVisible)
        .some((h) => (parseFloat(getComputedStyle(h).fontSize) || 0) >= 40);
      const floorPx = display ? 15 : 14;
      const small = prose.filter((el) => (parseFloat(getComputedStyle(el).fontSize) || 16) < floorPx);
      const ctlFloor = display ? 14 : 13;
      const tinyCtl = Array.from(document.querySelectorAll('button, a, select, [role=tab], [role=radio], label')).filter((el) => {
        if (!isVisible(el)) return false;
        const t = (el.innerText || '').trim();
        return t.length >= 2 && t.length <= 24 && (parseFloat(getComputedStyle(el).fontSize) || 16) < ctlFloor;
      });
      if (tinyCtl.length >= 5) {
        advisories.push(
          'Small control text: ' + tinyCtl.length + ' buttons/links/filters under ' + ctlFloor + 'px (e.g. "' + (tinyCtl[0].innerText || '').trim().slice(0, 16) + '") — filters, tabs, and actions read at 14-16px (13px only in dense tools).',
        );
      }
      if (small.length >= 4 && small.length >= prose.length * 0.4) {
        const sample = (small[0].innerText || '').replace(/\s+/g, ' ').trim().slice(0, 26);
        const px = Math.round(parseFloat(getComputedStyle(small[0]).fontSize) || 0);
        advisories.push(
          'Small reading text: ' + small.length + ' of ' + prose.length + ' prose paragraphs are under ' + floorPx + 'px (e.g. "' + sample + '" at ' + px + 'px) — set reading body to 15-18px with real contrast on persuasion, editorial and booking pages; only dense tools keep 13-14px.',
        );
      }
    }
  } catch {
    // ignore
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
      'Placeholder image host detected ("' + dummyMediaHit + '") — replace with real verified media via fetch_assets.mjs media (local or --mode remote) or host image-generator.',
    );
  }

  return {
    url: location.href,
    viewport: { width: vw, height: vh },
    layout,
    window: { innerWidth: window.innerWidth, innerHeight: window.innerHeight },
    visualViewport,
    media,
    visibility: document.visibilityState,
    scrollX: Math.round(scrollX * 100) / 100,
    scrollY: Math.round(scrollY * 100) / 100,
    scrollHeight: layout.scrollHeight,
    overflowPx,
    layoutWidthMismatch,
    brokenImages,
    fonts,
    loadedFonts: fonts.loaded,
    modalLayer,
    overlapping: overlapping.slice(0, 10),
    occluded: occluded.slice(0, 10),
    contrastFails,
    contrastFailCount,
    contrastIndeterminate: { count: indeterminateCount, samples: indeterminateSamples },
    clippedDialogs,
    bottomBarChecked,
    activeElement: lib.focusInfo().element,
    advisories,
  };
}

// ---------------------------------------------------------------------------
// Runtime: request / navigation / console tracking and bounded settling, per page
// ---------------------------------------------------------------------------

const CRITICAL_TYPES = new Set(['document', 'stylesheet', 'script', 'image', 'font']);
const FAILING_TYPES = new Set(['document', 'stylesheet', 'script', 'image']);
const HINT_TYPES = new Set(['xhr', 'fetch', 'media']);
const IGNORED_URL = /(?:^|\/)(?:favicon\.ico|apple-touch-icon[^/?#]*\.png)(?:[?#].*)?$/i;
const FOCUS_CHANGING = new Set(['click', 'fill', 'key']);
const INITIAL_QUIET_MS = 650;
const CHAIN_QUIET_MS = 120;
const POST_INPUT_GRACE_MS = 50;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));

class PageUnusable extends Error {}

function libExpr(target, call) {
  return `(() => { const lib = (${pageLib.toString()})(${JSON.stringify(target)}); return ${call}; })()`;
}

function auditExpr(target, opts) {
  return libExpr(target, `(${auditPage.toString()})(lib, ${JSON.stringify(opts)}, ${bottomBarCheck.toString()})`);
}

function surfaceExpr(target, auditFn) {
  return libExpr(target, `(${auditFn.toString()})(lib)`);
}

function isContextLoss(err) {
  const msg = String((err && err.message) || err);
  if (/^Page evaluate error/.test(msg)) return false;
  return /context was destroyed|Cannot find context|Inspected target navigated|No frame|frame.*detached|Execution context/i.test(msg);
}

/**
 * Attach request, navigation, console, dialog, and crash tracking to a page. Every request and
 * message is tagged with the phase that was current when it started ("initial", "chain:N", ...),
 * so late results are charged to the state that caused them.
 */
export function attachRuntime(page, options = {}) {
  const rt = {
    page,
    target: options.target || { width: 1280, height: 720, isMobile: false },
    budgetMs: options.budgetMs || DEFAULT_RESOURCE_BUDGET_MS,
    phase: 'initial',
    requests: new Map(),
    order: [],
    console: [],
    exceptions: [],
    dialogs: [],
    navigations: [],
    activity: 0,
    docEpoch: 0,
    mainFrameId: null,
    nav: { state: 'idle', since: 0 },
    crashed: false,
    lastProbe: null,
    waiters: new Set(),
  };
  const wake = () => {
    for (const fn of Array.from(rt.waiters)) fn();
  };
  rt.wake = wake;
  const isMain = (frameId) => !rt.mainFrameId || frameId === rt.mainFrameId;

  page.on('Network.requestWillBeSent', (p) => {
    const url = (p.request && p.request.url) || '';
    if (!/^(https?|file):/i.test(url)) return;
    let rec = rt.requests.get(p.requestId);
    if (rec && p.redirectResponse) {
      rec.redirects.push({ url: rec.url, status: p.redirectResponse.status });
      rec.url = url;
      rec.ignored = IGNORED_URL.test(url);
      wake();
      return;
    }
    rec = {
      id: p.requestId,
      url,
      type: String(p.type || 'other').toLowerCase(),
      phase: rt.phase,
      frameId: p.frameId || null,
      loaderId: p.loaderId || null,
      isNavigation: p.requestId === p.loaderId && String(p.type || '').toLowerCase() === 'document',
      state: 'pending',
      status: null,
      errorText: null,
      canceled: false,
      redirects: [],
      startedAt: Date.now(),
      endedAt: null,
      timedOut: false,
      waitedMs: null,
      ignored: IGNORED_URL.test(url),
    };
    rt.requests.set(p.requestId, rec);
    rt.order.push(rec);
    if (CRITICAL_TYPES.has(rec.type) && !rec.ignored) rt.activity++;
    wake();
  });
  page.on('Network.responseReceived', (p) => {
    const rec = rt.requests.get(p.requestId);
    if (!rec) return;
    rec.status = p.response ? p.response.status : null;
    if (p.type) rec.type = String(p.type).toLowerCase();
  });
  page.on('Network.loadingFinished', (p) => {
    const rec = rt.requests.get(p.requestId);
    if (!rec || rec.state !== 'pending') return;
    rec.state = 'finished';
    rec.endedAt = Date.now();
    wake();
  });
  page.on('Network.loadingFailed', (p) => {
    const rec = rt.requests.get(p.requestId);
    if (!rec || rec.state !== 'pending') return;
    rec.state = 'failed';
    rec.errorText = p.errorText || p.blockedReason || 'failed';
    rec.canceled = Boolean(p.canceled);
    if (p.type) rec.type = String(p.type).toLowerCase();
    rec.endedAt = Date.now();
    wake();
  });
  page.on('Page.frameRequestedNavigation', (p) => {
    if (!isMain(p.frameId) || (p.disposition && p.disposition !== 'currentTab')) return;
    rt.nav = { state: 'requested', since: Date.now() };
    rt.activity++;
    wake();
  });
  page.on('Page.frameStartedLoading', (p) => {
    if (!isMain(p.frameId)) return;
    rt.nav = { state: 'loading', since: Date.now() };
    rt.activity++;
    wake();
  });
  page.on('Page.frameStoppedLoading', (p) => {
    if (!isMain(p.frameId)) return;
    rt.nav = { state: 'idle', since: Date.now() };
    wake();
  });
  page.on('Page.frameNavigated', (p) => {
    const f = p.frame || {};
    if (f.parentId) return;
    rt.mainFrameId = f.id;
    rt.docEpoch++;
    rt.navigations.push({ url: f.url, unreachableUrl: f.unreachableUrl || null, loaderId: f.loaderId, phase: rt.phase });
    // Requests of the replaced document can no longer settle; they are not this document's failures
    for (const rec of rt.order) {
      if (rec.state === 'pending' && rec.frameId === f.id && rec.loaderId && rec.loaderId !== f.loaderId) rec.state = 'superseded';
    }
    rt.activity++;
    wake();
  });
  page.on('Page.navigatedWithinDocument', (p) => {
    if (!isMain(p.frameId)) return;
    if (rt.nav.state === 'requested') rt.nav = { state: 'idle', since: Date.now() };
    wake();
  });
  page.on('Page.javascriptDialogOpening', (p) => {
    rt.dialogs.push({ phase: rt.phase, type: p.type, message: String(p.message || '').slice(0, 200) });
    page.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  });
  page.on('Runtime.consoleAPICalled', (p) => {
    if (p.type !== 'error' && p.type !== 'assert') return;
    const text = (p.args || []).map((a) => (a.value !== undefined ? String(a.value) : a.description || a.type)).join(' ');
    rt.console.push({ phase: rt.phase, text: text.slice(0, 500) });
  });
  page.on('Runtime.exceptionThrown', (p) => {
    const d = p.exceptionDetails || {};
    rt.exceptions.push({ phase: rt.phase, text: String((d.exception && d.exception.description) || d.text || 'exception').slice(0, 500) });
  });
  page.on('Inspector.targetCrashed', () => {
    rt.crashed = true;
    wake();
  });

  rt.ready = (async () => {
    await Promise.all([
      page.send('Inspector.enable').catch(() => {}),
      page.send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {}),
      page.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}),
    ]);
    try {
      const tree = await page.send('Page.getFrameTree');
      rt.mainFrameId = tree.frameTree.frame.id;
    } catch {
      // learn it from the first frameNavigated
    }
  })();
  return rt;
}

function waitEvent(rt, ms) {
  return new Promise((resolve) => {
    let timer = null;
    const done = () => {
      clearTimeout(timer);
      rt.waiters.delete(done);
      resolve();
    };
    timer = setTimeout(done, Math.max(0, ms));
    rt.waiters.add(done);
  });
}

function navPending(rt) {
  if (rt.nav.state === 'loading') return true;
  if (rt.nav.state === 'requested') {
    // A requested navigation that never starts (download, blocked, cancelled) stops counting after a moment
    if (Date.now() - rt.nav.since > 1500) {
      rt.nav = { state: 'idle', since: Date.now() };
      return false;
    }
    return true;
  }
  return false;
}

function pendingCritical(rt) {
  return rt.order.filter((r) => r.state === 'pending' && !r.timedOut && !r.ignored && CRITICAL_TYPES.has(r.type));
}

async function waitForNavigation(rt, deadline) {
  while (navPending(rt)) {
    if (rt.crashed) throw new PageUnusable('the page crashed');
    const left = deadline - Date.now();
    if (left <= 0) return false;
    await waitEvent(rt, Math.min(left, 100));
  }
  return true;
}

/** Read-only evaluation; retried (bounded) only when the old document's context went away. */
async function evalRead(rt, expr, deadline) {
  const until = Math.max(deadline || 0, Date.now() + 3000);
  for (let attempt = 0; ; attempt++) {
    try {
      return await rt.page.evaluate(expr, { userGesture: false, timeoutMs: Math.max(5000, Math.min(60000, until - Date.now() + 5000)) });
    } catch (err) {
      if (rt.crashed) throw new PageUnusable('the page crashed');
      if (!isContextLoss(err) || attempt >= 40 || Date.now() >= until) throw err;
      await waitForNavigation(rt, until);
      await sleep(40);
    }
  }
}

/**
 * Wait until the main frame is not navigating, no critical request (document, stylesheet, script,
 * image, font) is pending, the document has loaded, webfonts are not loading, two frames have
 * painted, and nothing new started during a short quiet window. One shared deadline; at the
 * deadline only what is still pending fails.
 */
async function settle(rt, deadline, quietMs) {
  for (;;) {
    if (rt.crashed) return { ok: false, crashed: true };
    const now = Date.now();
    if (now >= deadline) return markTimeouts(rt, deadline);
    if (navPending(rt) || pendingCritical(rt).length) {
      await waitEvent(rt, Math.min(deadline - now, 100));
      continue;
    }
    const mark = rt.activity;
    let probe;
    try {
      probe = await rt.page.evaluate(`(${pageProbe.toString()})()`, { userGesture: false, timeoutMs: 5000 });
    } catch (err) {
      if (rt.crashed) return { ok: false, crashed: true };
      if (isContextLoss(err)) {
        await waitEvent(rt, 30);
        continue;
      }
      throw err;
    }
    rt.lastProbe = probe;
    if (probe.readyState !== 'complete' || probe.fontsLoading > 0) {
      await waitEvent(rt, Math.min(Math.max(0, deadline - Date.now()), 50));
      continue;
    }
    if (rt.activity !== mark) continue;
    const quietEnd = Math.min(deadline, Date.now() + quietMs);
    while (Date.now() < quietEnd && rt.activity === mark && !rt.crashed) {
      await waitEvent(rt, quietEnd - Date.now());
    }
    if (rt.activity !== mark || navPending(rt) || pendingCritical(rt).length) continue;
    return { ok: true };
  }
}

/** After a timeout: has the current document at least parsed (so checks and steps can go on)? */
async function documentUsable(rt) {
  try {
    const state = await rt.page.evaluate('document.readyState', { userGesture: false, timeoutMs: 2000 });
    return state === 'interactive' || state === 'complete';
  } catch {
    return false;
  }
}

function markTimeouts(rt, deadline) {
  const now = Date.now();
  const pending = pendingCritical(rt);
  for (const rec of pending) {
    rec.timedOut = true;
    rec.waitedMs = now - rec.startedAt;
  }
  const res = { ok: false, timedOut: true, pending: pending.map((r) => ({ url: r.url, type: r.type, phase: r.phase, waitedMs: r.waitedMs })) };
  if (navPending(rt)) {
    res.navigation = 'the main document had not finished loading';
    // Its load event is held up by what just timed out; later phases must not wait for it again
    rt.nav = { state: 'stalled', since: Date.now() };
  }
  const probe = rt.lastProbe;
  if (probe && probe.fontsLoading > 0) res.fonts = `${probe.fontsLoading} webfont(s) still loading`;
  if (probe && probe.readyState !== 'complete') res.readyState = probe.readyState;
  res.deadlineAt = deadline;
  return res;
}

/** Audit + viewport screenshot; re-collected when critical loading started during the capture. */
async function captureState(rt, { initial, deadline, quietMs }) {
  let audit = null;
  let shot = null;
  let extraSettle = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const mark = rt.activity;
    audit = await evalRead(rt, auditExpr(rt.target, { initial, isMobile: rt.target.isMobile }), deadline);
    // Page-type checks judge the page as it loads, not the state a chain leaves behind
    if (initial && rt.surfaceAudit) audit.advisories.push(...(await evalRead(rt, surfaceExpr(rt.target, rt.surfaceAudit), deadline)));
    shot = await rt.page.screenshot();
    if (rt.activity === mark && !navPending(rt) && pendingCritical(rt).length === 0) break;
    if (Date.now() >= deadline) break;
    extraSettle = await settle(rt, deadline, quietMs);
    if (!extraSettle.ok) break;
  }
  return { audit, shot, extraSettle };
}

async function dispatchKey(rt, name) {
  const def = Object.hasOwn(KEY_DEFS, name)
    ? KEY_DEFS[name]
    : (() => {
        const upper = name.toUpperCase();
        const isLetter = /^[a-z]$/i.test(name);
        const isDigit = /^[0-9]$/.test(name);
        return {
          key: name,
          code: isLetter ? `Key${upper}` : isDigit ? `Digit${name}` : '',
          keyCode: isLetter || isDigit ? upper.charCodeAt(0) : 0,
          text: name,
        };
      })();
  const base = { key: def.key, code: def.code, windowsVirtualKeyCode: def.keyCode, nativeVirtualKeyCode: def.keyCode };
  if (def.text !== undefined) {
    await rt.page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: def.text, unmodifiedText: def.text });
  } else {
    await rt.page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  }
  await rt.page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

async function afterInput(rt, deadline) {
  await sleep(POST_INPUT_GRACE_MS);
  if (navPending(rt)) {
    const ok = await waitForNavigation(rt, deadline);
    if (!ok) throw new PageUnusable('the navigation it started did not finish within the time budget');
  }
}

async function pointAt(rt, selector, mode, deadline) {
  let probe = await evalRead(rt, libExpr(rt.target, `lib.probePointer(${JSON.stringify(selector)}, ${JSON.stringify(mode)})`), deadline);
  if (probe && probe.ok && probe.scrolled) {
    await evalRead(rt, `(${scrollSettle.toString()})()`, deadline);
    probe = await evalRead(rt, libExpr(rt.target, `lib.probePointer(${JSON.stringify(selector)}, ${JSON.stringify(mode)})`), deadline);
    if (probe && probe.ok) probe.scrolled = true;
  }
  return probe;
}

/**
 * Execute one parsed action against the page. Returns { status: 'done' | 'failed', ... };
 * a failed action never dispatched its input. Throws PageUnusable when the page cannot continue.
 */
export async function executeAction(rt, action, ctx = {}) {
  const deadline = ctx.deadline || Date.now() + rt.budgetMs;
  const out = { action: action.type, raw: action.raw, status: 'done' };
  const fail = (reason, extra = {}) => Object.assign(out, { status: 'failed', reason, ...extra });
  if (navPending(rt) && !(await waitForNavigation(rt, deadline))) {
    throw new PageUnusable('the page was still navigating when the next action was due');
  }
  switch (action.type) {
    case 'click':
    case 'hover': {
      const probe = await pointAt(rt, action.selector, action.type, deadline);
      if (!probe || !probe.ok) {
        return fail(`${action.type} ${action.selector}: ${probe ? probe.message : 'no result'}`, {
          error: probe ? probe.error : 'unknown',
          ...(probe && probe.hit ? { hit: probe.hit } : {}),
        });
      }
      out.target = probe.target;
      if (probe.scrolled) out.scrolledIntoView = true;
      const { x, y } = probe;
      if (action.type === 'hover') {
        await rt.page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
        await sleep(POST_INPUT_GRACE_MS);
        return out;
      }
      if (rt.target.isMobile) {
        out.input = 'touch';
        await rt.page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 1, radiusY: 1, force: 1, id: 1 }] });
        await rt.page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        out.input = 'mouse';
        await rt.page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
        await rt.page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
        await rt.page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
      }
      await afterInput(rt, deadline);
      return out;
    }
    case 'fill': {
      let res;
      try {
        res = await rt.page.evaluate(
          libExpr(rt.target, `lib.fill(${JSON.stringify(action.selector)}, ${JSON.stringify(action.value)}, ${JSON.stringify(Boolean(action.valueOmitted))})`),
          { userGesture: false },
        );
      } catch (err) {
        if (isContextLoss(err)) throw new PageUnusable('the document changed while filling');
        throw err;
      }
      if (!res || !res.ok) return fail(`fill ${action.selector}: ${res ? res.message : 'no result'}`, { error: res ? res.error : 'unknown' });
      out.target = res.target;
      out.value = res.value;
      await afterInput(rt, deadline);
      return out;
    }
    case 'key':
      await dispatchKey(rt, action.key);
      await afterInput(rt, deadline);
      return out;
    case 'scroll': {
      let res;
      try {
        res = await rt.page.evaluate(
          libExpr(rt.target, `lib.scrollTo(${JSON.stringify(action.top ?? 0)}, ${JSON.stringify(action.selector || null)})`),
          { userGesture: false },
        );
      } catch (err) {
        if (isContextLoss(err)) throw new PageUnusable('the document changed while scrolling');
        throw err;
      }
      if (!res || !res.ok) return fail(`scroll ${action.selector}: ${res ? res.message : 'no result'}`, { error: res ? res.error : 'unknown' });
      const pos = await evalRead(rt, `(${scrollSettle.toString()})()`, deadline);
      out.scrollY = Math.round(pos.scrollY);
      out.scrollX = Math.round(pos.scrollX);
      return out;
    }
    case 'wait':
      await sleep(action.ms);
      return out;
    case 'expect': {
      const want = action.negate ? 'not visible' : 'visible';
      const started = Date.now();
      let streak = 0;
      let epoch = rt.docEpoch;
      let last = null;
      for (;;) {
        let probe;
        try {
          probe = await evalRead(rt, libExpr(rt.target, `lib.expectProbe(${JSON.stringify(action.selector)})`), started + EXPECT_TIMEOUT_MS + 2000);
        } catch (err) {
          if (err instanceof PageUnusable) throw err;
          probe = null;
        }
        if (probe && probe.error === 'invalid-selector') {
          return fail(`expect ${action.negate ? '!' : ''}${action.selector}: invalid selector (${probe.message})`, { error: 'invalid-selector' });
        }
        if (rt.docEpoch !== epoch) {
          epoch = rt.docEpoch;
          streak = 0;
        }
        if (probe) {
          last = probe;
          const ok = action.negate ? probe.visible === 0 : probe.visible > 0;
          streak = ok ? streak + 1 : 0;
          if (streak >= 2) {
            out.expected = want;
            out.actual = { matched: probe.matched, visible: probe.visible };
            out.waitedMs = Date.now() - started;
            return out;
          }
        }
        if (Date.now() - started >= EXPECT_TIMEOUT_MS) break;
        await sleep(EXPECT_INTERVAL_MS);
      }
      const actual = last ? { matched: last.matched, visible: last.visible } : null;
      const seen = last ? `${last.visible} of ${last.matched} match(es) visible` : 'no answer from the page';
      return fail(`expect ${action.negate ? '!' : ''}${action.selector}: wanted ${want}, got ${seen} after ${EXPECT_TIMEOUT_MS}ms`, {
        error: 'expectation-failed',
        expected: want,
        actual,
      });
    }
    default:
      return fail(`unsupported action ${action.type}`);
  }
}

// ---------------------------------------------------------------------------
// Results per phase
// ---------------------------------------------------------------------------

function resourceResults(rt, phaseTest) {
  const out = { failures: [], hints: [], diagnostics: [] };
  for (const rec of rt.order) {
    if (rec.ignored || rec.state === 'superseded' || !phaseTest(rec.phase)) continue;
    const base = { url: rec.url, type: rec.type, phase: rec.phase };
    if (rec.redirects.length) base.redirects = rec.redirects;
    if (rec.timedOut) {
      out.failures.push({ ...base, reason: 'timeout', waitedMs: rec.waitedMs, detail: `still loading after ${rec.waitedMs}ms` });
      continue;
    }
    const badStatus = rec.status !== null && rec.status >= 400;
    const badLoad = rec.state === 'failed' && !rec.canceled;
    if (!badStatus && !badLoad) continue;
    const entry = { ...base, reason: badStatus ? 'status' : 'network', status: rec.status, ...(badLoad ? { error: rec.errorText } : {}) };
    if (FAILING_TYPES.has(rec.type)) out.failures.push(entry);
    else if (rec.type === 'font') out.diagnostics.push({ ...entry, note: 'font request failed; the FontFace result decides' });
    else if (HINT_TYPES.has(rec.type)) out.hints.push(entry);
    else out.diagnostics.push(entry);
  }
  return out;
}

function phaseMessages(rt, phaseTest) {
  return {
    consoleErrors: rt.console.filter((m) => phaseTest(m.phase)).map((m) => m.text),
    pageErrors: rt.exceptions.filter((m) => phaseTest(m.phase)).map((m) => m.text),
    dialogs: rt.dialogs.filter((m) => phaseTest(m.phase)),
  };
}

function describeResourceFailure(f) {
  if (f.reason === 'timeout') return `${f.type} ${f.url} timed out (${f.waitedMs}ms)`;
  if (f.reason === 'status') return `${f.type} ${f.url} returned ${f.status}`;
  return `${f.type} ${f.url} failed (${f.error})`;
}

function auditFailures(a) {
  const f = [];
  if (a.overflowPx > 0) f.push(`horizontal overflow ${a.overflowPx}px (scrollWidth ${a.layout.scrollWidth} > clientWidth ${a.layout.clientWidth})`);
  if (Math.abs(a.scrollX) > 0.5) f.push(`page is scrolled sideways (scrollX=${a.scrollX})`);
  if (a.layoutWidthMismatch) {
    f.push(`layout width ${a.layoutWidthMismatch.clientWidth}px does not match the ${a.layoutWidthMismatch.targetWidth}px mobile viewport (missing or fixed-width viewport meta)`);
  }
  if (a.brokenImages.length) f.push(`${a.brokenImages.length} broken image(s): ${a.brokenImages.slice(0, 3).join(', ')}`);
  if (a.fonts.failed.length) f.push(`webfont load failed: ${a.fonts.failed.join(', ')}`);
  if (a.overlapping.length) f.push(`${a.overlapping.length} overlapping control pair(s), e.g. "${a.overlapping[0].a}" × "${a.overlapping[0].b}"`);
  if (a.occluded.length) f.push(`${a.occluded.length} occluded control(s), e.g. "${a.occluded[0].target}" under ${a.occluded[0].by}`);
  if (a.contrastFailCount) {
    const c = a.contrastFails[0];
    f.push(`${a.contrastFailCount} low-contrast text run(s), e.g. "${c.text}" ${c.ratio} < ${c.floor}`);
  }
  if (a.clippedDialogs.length) f.push(`${a.clippedDialogs.length} open dialog/drawer(s) extend outside the viewport (${a.clippedDialogs[0].element})`);
  return f;
}

function settleFailures(s) {
  const f = [];
  if (!s || s.ok) return f;
  if (s.crashed) f.push('the page crashed');
  if (s.navigation && !(s.pending && s.pending.length)) f.push(`${s.navigation} at the deadline`);
  if (s.fonts) f.push(`${s.fonts} at the deadline`);
  return f;
}

function pickAudit(a) {
  return {
    url: a.url,
    layout: a.layout,
    window: a.window,
    visualViewport: a.visualViewport,
    media: a.media,
    visibility: a.visibility,
    scrollX: a.scrollX,
    scrollY: a.scrollY,
    scrollHeight: a.scrollHeight,
    overflowPx: a.overflowPx,
    layoutWidthMismatch: a.layoutWidthMismatch,
    brokenImages: a.brokenImages,
    fonts: a.fonts,
    loadedFonts: a.loadedFonts,
    modalLayer: a.modalLayer,
    overlapping: a.overlapping,
    occluded: a.occluded,
    contrastFails: a.contrastFails,
    contrastFailCount: a.contrastFailCount,
    contrastIndeterminate: a.contrastIndeterminate,
    clippedDialogs: a.clippedDialogs,
    activeElement: a.activeElement,
  };
}

function mainDocumentOf(rt, loaderId) {
  if (!loaderId) return null;
  return rt.requests.get(loaderId) || rt.order.find((r) => r.isNavigation && r.loaderId === loaderId) || null;
}

/** Did a main-frame navigation in this phase land on an error page or an error status? */
function navigationProblem(rt, phase) {
  for (const nav of rt.navigations.filter((n) => n.phase === phase)) {
    if (nav.unreachableUrl) return `navigation to ${nav.unreachableUrl} failed`;
    const doc = mainDocumentOf(rt, nav.loaderId);
    if (doc && doc.status !== null && doc.status >= 400) return `navigation to ${doc.url} returned ${doc.status}`;
  }
  return null;
}

async function callbackWindow(rt) {
  try {
    await rt.page.evaluate(`(${pageProbe.toString()})()`, { userGesture: false, timeoutMs: 3000 });
  } catch {
    // the page may be navigating; the pause below still applies
  }
  await sleep(150);
}

// ---------------------------------------------------------------------------
// Viewport run
// ---------------------------------------------------------------------------

function targetOf(vp) {
  return { width: vp.width, height: vp.height, isMobile: vp.isMobile };
}

async function openPage(ctx, vp) {
  const contextId = await ctx.cdp.createBrowserContext();
  let page = null;
  try {
    page = await ctx.cdp.createPage({ browserContextId: contextId });
    const rt = attachRuntime(page, { target: targetOf(vp), budgetMs: ctx.budgetMs });
    rt.surfaceAudit = ctx.surfaceAudit;
    await rt.ready;
    await page.setViewport(vp.width, vp.height, vp.dpr, vp.isMobile);
    // A page left in the background can have its animation frames paused
    await page.send('Page.bringToFront').catch(() => {});
    return { contextId, page, rt };
  } catch (err) {
    if (page) await page.close().catch(() => {});
    await ctx.cdp.disposeBrowserContext(contextId);
    throw err;
  }
}

async function closePage(ctx, handle) {
  if (!handle) return;
  if (handle.page) await handle.page.close().catch(() => {});
  await ctx.cdp.disposeBrowserContext(handle.contextId);
}

async function loadInitial(ctx, rt) {
  const started = Date.now();
  const deadline = started + ctx.budgetMs;
  rt.phase = 'initial';
  rt.nav = { state: 'requested', since: Date.now() };
  let nav;
  try {
    nav = await rt.page.navigate(ctx.url, { wait: false, timeoutMs: Math.max(1000, deadline - Date.now()) });
  } catch (err) {
    const navError = /timed out/i.test(err.message) ? `the document did not arrive within the ${ctx.budgetMs}ms resource budget` : err.message;
    return { started, deadline, navError, settle: null };
  }
  if (nav.errorText) return { started, deadline, navError: nav.errorText, loaderId: nav.loaderId, settle: null };
  const s = await settle(rt, deadline, INITIAL_QUIET_MS);
  const doc = mainDocumentOf(rt, nav.loaderId);
  let navError = null;
  if (doc && doc.status !== null && doc.status >= 400) navError = `document returned ${doc.status}`;
  const last = rt.navigations[rt.navigations.length - 1];
  if (!navError && last && last.unreachableUrl) navError = `navigation to ${last.unreachableUrl} failed`;
  if (!navError && !s.ok && s.navigation && !(await documentUsable(rt))) navError = 'the document did not finish loading in time';
  return { started, deadline, navError, loaderId: nav.loaderId, settle: s, document: doc ? { url: doc.url, status: doc.status, redirects: doc.redirects } : null };
}

async function runSidePage(ctx, vp, fullPath) {
  const side = { ok: false, source: 'side-page' };
  let handle = null;
  try {
    handle = await openPage(ctx, vp);
    const { rt, page } = handle;
    const init = await loadInitial(ctx, rt);
    if (init.navError) {
      side.error = `side page could not load: ${init.navError}`;
      return side;
    }
    const meta = {};
    fs.writeFileSync(fullPath, await page.screenshot({ fullPage: true, maxHeight: FULL_PAGE_MAX_HEIGHT, metaOut: meta }));
    side.meta = meta;
    rt.phase = 'side-check';
    side.bottomBar = await evalRead(rt, libExpr(rt.target, `(${bottomBarCheck.toString()})(lib, true)`), Date.now() + 5000);
    await callbackWindow(rt);
    side.ok = true;
    const all = () => true;
    side.diagnostics = { ...phaseMessages(rt, all), resources: resourceResults(rt, all) };
  } catch (err) {
    if (ctx.cdp.closed) throw err;
    side.error = `side page failed: ${err.message}`;
  } finally {
    await closePage(ctx, handle);
  }
  return side;
}

async function runViewport(ctx, vp) {
  const outFile = (id) => path.join(ctx.outDir, `${vp.fileId}--${id}.png`);
  const capture = {
    name: vp.name,
    spec: vp.spec,
    viewport: { width: vp.width, height: vp.height },
    device: { mode: vp.isMobile ? 'mobile' : 'desktop', isMobile: vp.isMobile, dpr: vp.dpr, explicitMode: Boolean(vp.mode) },
    fileId: vp.fileId,
    passed: false,
    initialPassed: false,
    failures: [],
    consoleErrors: [],
    pageErrors: [],
    screenshots: { hero: null, full: null, fullInfo: null, states: [] },
  };
  const states = capture.screenshots.states;
  let handle = null;
  try {
    handle = await openPage(ctx, vp);
    const { rt, page } = handle;

    // ---- initial state ----
    const init = await loadInitial(ctx, rt);
    const initial = { status: 'passed', failures: [], elapsedMs: null, document: init.document || null };
    capture.navigation = { ok: !init.navError, url: ctx.url, error: init.navError || null, document: init.document || null };
    capture.initial = initial;
    let initialAudit = null;
    let aborted = null;
    if (init.navError) {
      capture.screenshots.hero = outFile('hero');
      try {
        fs.writeFileSync(capture.screenshots.hero, await page.screenshot());
        capture.screenshots.heroIsEvidence = true;
      } catch {
        capture.screenshots.hero = null;
      }
      initial.failures.push(`navigation failed: ${init.navError}`);
      aborted = 'the initial navigation failed';
    } else {
      const cap = await captureState(rt, { initial: true, deadline: init.deadline, quietMs: INITIAL_QUIET_MS });
      initial.elapsedMs = Date.now() - init.started;
      initial.settle = init.settle.ok && (!cap.extraSettle || cap.extraSettle.ok) ? { ok: true } : cap.extraSettle && !cap.extraSettle.ok ? cap.extraSettle : init.settle;
      initialAudit = cap.audit;
      capture.screenshots.hero = outFile('hero');
      fs.writeFileSync(capture.screenshots.hero, cap.shot);
      Object.assign(capture, pickAudit(initialAudit));
      capture.advisories = initialAudit.advisories.slice();
      initial.url = initialAudit.url;
      initial.failures.push(...auditFailures(initialAudit), ...settleFailures(initial.settle));

      // ---- full-page shot and bottom-bar check: never on the interactive main page's live state ----
      const fullPath = outFile('full');
      const singleScreen = initialAudit.layout.scrollHeight <= vp.height + 0.5;
      if (singleScreen) {
        fs.writeFileSync(fullPath, cap.shot);
        capture.screenshots.full = fullPath;
        capture.screenshots.fullInfo = {
          source: 'hero',
          originalWidth: Math.max(vp.width, initialAudit.layout.scrollWidth),
          originalHeight: vp.height,
          capturedWidth: vp.width,
          capturedHeight: vp.height,
          capped: false,
        };
        capture.bottomBarCheck = { source: 'initial-audit', ran: initialAudit.bottomBarChecked };
      } else if (!ctx.chains.length) {
        rt.phase = 'side-effect';
        try {
          const meta = {};
          fs.writeFileSync(fullPath, await page.screenshot({ fullPage: true, maxHeight: FULL_PAGE_MAX_HEIGHT, metaOut: meta }));
          capture.screenshots.full = fullPath;
          capture.screenshots.fullInfo = { source: 'main-page-after-seal', ...meta };
          const msg = await evalRead(rt, libExpr(rt.target, `(${bottomBarCheck.toString()})(lib, true)`), Date.now() + 5000);
          if (msg) capture.advisories.push(msg);
          capture.bottomBarCheck = { source: 'main-page-after-seal', ran: true };
          await callbackWindow(rt);
        } catch (err) {
          if (ctx.cdp.closed) throw err;
          capture.failures.push(`full-page capture failed: ${err.message}`);
        }
      }
    }
    const initialAdvisories = new Set(capture.advisories || []);

    // ---- step chains: one chain = one audited state ----
    for (let i = 0; i < ctx.chains.length; i++) {
      const chain = ctx.chains[i];
      const state = {
        chain: chain.index,
        label: chain.label || 'state',
        labeled: Boolean(chain.label),
        scope: chain.scope,
        fileId: ctx.chainIds[i],
        status: null,
        path: null,
        actions: [],
      };
      states.push(state);
      if (aborted) {
        Object.assign(state, { status: 'not-run', reason: aborted });
        continue;
      }
      const plan = planChain(chain, vp);
      if (plan.status !== 'run') {
        Object.assign(state, { status: plan.status, reason: plan.reason });
        state.actions = plan.actions.map((a) => ({ action: a.action.type, raw: a.action.raw, status: a.applicable ? 'not-run' : 'n/a', ...(a.applicable ? {} : { reason: a.reason }) }));
        continue;
      }
      const phase = `chain:${chain.index}`;
      rt.phase = phase;
      let deadline = Date.now() + ctx.budgetMs;
      let pendingEscape = null;
      const notes = [];
      const checkEscape = async () => {
        const info = await evalRead(rt, libExpr(rt.target, 'lib.focusInfo()'), deadline);
        if (info && info.dropped) {
          notes.push(`Step "${state.label}": focus dropped to <body> after Escape (action ${pendingEscape}) — restore focus to a connected trigger or fallback control.`);
        }
        pendingEscape = null;
      };
      let failure = null;
      let unusable = null;
      try {
        for (const item of plan.actions) {
          const { action } = item;
          if (!item.applicable) {
            state.actions.push({ action: action.type, raw: action.raw, status: 'n/a', reason: item.reason });
            continue;
          }
          if (pendingEscape && FOCUS_CHANGING.has(action.type)) await checkEscape();
          const t = Date.now();
          const res = await executeAction(rt, action, { deadline });
          if (action.type === 'wait' || action.type === 'expect') deadline += Date.now() - t;
          state.actions.push(res);
          if (res.status === 'failed') {
            failure = res.reason;
            break;
          }
          if (action.type === 'key' && action.key === 'Escape') pendingEscape = action.index;
        }
      } catch (err) {
        if (ctx.cdp.closed) throw err;
        unusable = err instanceof PageUnusable ? err.message : `checker error: ${err.message}`;
      }
      if (failure || unusable) {
        Object.assign(state, { status: 'failed', reason: failure || `the page cannot continue: ${unusable}` });
        aborted = `chain #${chain.index}${chain.label ? ` "${chain.label}"` : ''} failed`;
        continue;
      }
      const s = await settle(rt, deadline, CHAIN_QUIET_MS);
      if (pendingEscape) await checkEscape();
      let navProblem = navigationProblem(rt, phase);
      if (!navProblem && !s.ok && s.navigation && !(await documentUsable(rt))) navProblem = 'the navigation it started did not finish loading in time';
      if (navProblem || s.crashed) {
        Object.assign(state, { status: 'failed', reason: navProblem || 'the page crashed', settle: s });
        aborted = `chain #${chain.index} left the page unusable`;
        continue;
      }
      const cap = await captureState(rt, { initial: false, deadline, quietMs: CHAIN_QUIET_MS });
      state.path = outFile(state.fileId);
      fs.writeFileSync(state.path, cap.shot);
      state.settle = s.ok && (!cap.extraSettle || cap.extraSettle.ok) ? { ok: true } : cap.extraSettle && !cap.extraSettle.ok ? cap.extraSettle : s;
      Object.assign(state, pickAudit(cap.audit));
      state.advisories = cap.audit.advisories.filter((a) => !initialAdvisories.has(a)).concat(notes);
      state.failures = [...auditFailures(cap.audit), ...settleFailures(state.settle)];
    }

    // ---- full page + bottom bar for tall pages when steps ran: isolated one-off page ----
    if (!aborted || initialAudit) {
      if (initialAudit && ctx.chains.length && !capture.screenshots.full) {
        const fullPath = outFile('full');
        const side = await runSidePage(ctx, vp, fullPath);
        capture.sidePage = side;
        if (side.ok) {
          capture.screenshots.full = fullPath;
          capture.screenshots.fullInfo = { source: 'side-page', ...side.meta };
          capture.bottomBarCheck = { source: 'side-page', ran: true };
          if (side.bottomBar) capture.advisories.push(side.bottomBar);
        } else {
          capture.failures.push(`full-page coverage failed: ${side.error}`);
        }
      }
    }

    // ---- verdicts (after everything, so late results land on the state that caused them) ----
    rt.phase = 'late';
    const isInitial = (p) => p === 'initial';
    const initRes = resourceResults(rt, isInitial);
    const initMsg = phaseMessages(rt, isInitial);
    initial.resources = initRes;
    Object.assign(initial, initMsg);
    initial.failures.push(...initRes.failures.map(describeResourceFailure));
    if (initMsg.consoleErrors.length) initial.failures.push(`${initMsg.consoleErrors.length} console error(s): ${initMsg.consoleErrors[0]}`);
    if (initMsg.pageErrors.length) initial.failures.push(`${initMsg.pageErrors.length} page error(s): ${initMsg.pageErrors[0]}`);
    initial.status = initial.failures.length ? 'failed' : 'passed';
    capture.initialPassed = initial.status === 'passed';
    capture.resources = initRes;

    for (const state of states) {
      if (!state.status && !state.failures) continue;
      const phase = `chain:${state.chain}`;
      const own = (p) => p === phase;
      const res = resourceResults(rt, own);
      const msg = phaseMessages(rt, own);
      state.resources = res;
      Object.assign(state, msg);
      if (state.status === null) {
        state.failures.push(...res.failures.map(describeResourceFailure));
        if (msg.consoleErrors.length) state.failures.push(`${msg.consoleErrors.length} console error(s): ${msg.consoleErrors[0]}`);
        if (msg.pageErrors.length) state.failures.push(`${msg.pageErrors.length} page error(s): ${msg.pageErrors[0]}`);
        state.status = state.failures.length ? 'failed' : 'passed';
      }
    }
    const mainPhases = (p) => p === 'initial' || p.startsWith('chain:');
    const allMsg = phaseMessages(rt, mainPhases);
    capture.consoleErrors = allMsg.consoleErrors;
    capture.pageErrors = allMsg.pageErrors;
    const sideEffect = (p) => p === 'side-effect';
    if (rt.order.some((r) => sideEffect(r.phase)) || rt.console.some((m) => sideEffect(m.phase)) || rt.exceptions.some((m) => sideEffect(m.phase))) {
      capture.sideEffect = { ...phaseMessages(rt, sideEffect), resources: resourceResults(rt, sideEffect) };
    }
  } catch (err) {
    if (ctx.cdp.closed) throw err;
    capture.failures.push(`checker could not finish this viewport: ${err.message}`);
    if (!capture.initial) capture.initial = { status: 'failed', failures: [] };
  } finally {
    await closePage(ctx, handle);
  }

  const failedStates = states.filter((s) => s.status === 'failed');
  capture.passed = capture.initialPassed && failedStates.length === 0 && capture.failures.length === 0;
  for (const s of states) {
    if (s.status === 'failed' && !s.reason && s.failures) s.reason = s.failures.join('; ');
  }
  return capture;
}

function printCapture(capture) {
  const a = capture;
  const ran = a.screenshots.states.filter((s) => s.status === 'passed' || s.status === 'failed');
  const passedStates = ran.filter((s) => s.status === 'passed').length;
  // N/A and skipped states verify nothing; name them in the header so "states=0/0" never reads as verified.
  const unverified = ['n/a', 'skipped', 'not-run']
    .map((status) => [status, a.screenshots.states.filter((s) => s.status === status).length])
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${n} ${status}`);
  const device = `${a.viewport.width}x${a.viewport.height}@${a.device.dpr}x ${a.device.mode}`;
  const errCount = (a.consoleErrors || []).length + (a.pageErrors || []).length;
  console.log(
    `[${a.passed ? 'PASS' : 'FAIL'}] ${a.name} (${device}): ` +
      `err=${errCount} | overflow=${a.overflowPx ?? '-'}px | brokenImg=${(a.brokenImages || []).length} | ` +
      `overlap=${(a.overlapping || []).length} | occluded=${(a.occluded || []).length} | contrastFail=${a.contrastFailCount ?? 0} | ` +
      `states=${passedStates}/${ran.length}${unverified.length ? ` (${unverified.join(', ')})` : ''} | advisories=${(a.advisories || []).length} | fonts=[${(a.loadedFonts || []).join(', ')}]`,
  );
  if (a.initial && a.initial.status === 'failed') {
    for (const f of a.initial.failures) console.log(`  [FAIL] ${a.name} initial: ${f}`);
  }
  for (const f of a.failures) console.log(`  [FAIL] ${a.name}: ${f}`);
  if (a.screenshots.fullInfo && a.screenshots.fullInfo.capped) {
    const info = a.screenshots.fullInfo;
    console.log(`  [NOTE] ${a.name}: full screenshot capped at ${info.capturedHeight}px (page is ${info.originalHeight}px tall)`);
  }
  for (const s of a.screenshots.states) {
    const name = `${a.name} #${s.chain}${s.labeled ? ` "${s.label}"` : ''}`;
    if (s.status === 'passed') console.log(`  [STATE PASS] ${name} -> ${s.path}`);
    else if (s.status === 'failed') console.log(`  [STATE FAIL] ${name}: ${s.reason || (s.failures || []).join('; ')}`);
    else if (s.status === 'skipped') console.log(`  [SKIPPED] ${name}: ${s.reason}`);
    else if (s.status === 'n/a') console.log(`  [N/A] ${name}: ${s.reason}`);
    else if (s.status === 'not-run') console.log(`  [NOT RUN] ${name}: ${s.reason}`);
    const na = (s.actions || []).filter((x) => x.status === 'n/a');
    if (s.status !== 'n/a' && na.length) console.log(`  [PARTIAL] ${name}: ${na.length} action(s) N/A (${na[0].reason})`);
  }
  const hidden = [a, ...a.screenshots.states].filter((s) => s.visibility && s.visibility !== 'visible');
  if (hidden.length) {
    console.log(`  [NOTE] ${a.name}: page was ${hidden[0].visibility} during ${hidden.length} audit(s); animation frames may have been paused`);
  }
  for (const adv of a.advisories || []) console.log(`  [ADVISORY] ${a.name}: ${adv}`);
  for (const s of a.screenshots.states) {
    for (const adv of s.advisories || []) console.log(`  [ADVISORY] ${a.name} #${s.chain}: ${adv}`);
  }
}

// ---------------------------------------------------------------------------
// Preflight and main
// ---------------------------------------------------------------------------

function resolveLocalTarget(target, root) {
  const abs = path.resolve(target);
  if (!fs.existsSync(abs)) throw new UsageError(`Target not found: ${target}`);
  let file = fs.realpathSync(abs);
  if (fs.statSync(file).isDirectory()) {
    const index = path.join(file, 'index.html');
    if (!fs.existsSync(index) || !fs.statSync(index).isFile()) throw new UsageError(`Folder target "${target}" has no index.html`);
    file = fs.realpathSync(index);
  } else if (!fs.statSync(file).isFile()) {
    throw new UsageError(`Target "${target}" is not a file`);
  }
  let rootDir = path.dirname(file);
  if (root) {
    const rabs = path.resolve(root);
    if (!fs.existsSync(rabs) || !fs.statSync(rabs).isDirectory()) throw new UsageError(`--root "${root}" is not a folder`);
    rootDir = fs.realpathSync(rabs);
  }
  const rel = path.relative(rootDir, file);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new UsageError(`Target "${target}" is outside --root "${root}"`);
  }
  return { file, rootDir };
}

export function preflight(argv, env = process.env) {
  const opts = parseArgs(argv);
  const budgetMs = resourceBudgetFromEnv(env);
  const viewports = opts.sizes.map(parseViewportToken);
  const fileIds = assignViewportFileIds(viewports);
  viewports.forEach((vp, i) => {
    vp.fileId = fileIds[i];
  });
  const chains = opts.steps.map((s, i) => parseStepSpec(s, i + 1));
  for (const chain of chains) {
    if (chain.scope && !viewports.some((vp) => scopeMatches(chain.scope, vp))) {
      throw new UsageError(
        `--steps #${chain.index}: scope "@${chain.scope}" matches none of the requested viewports (${viewports.map((v) => v.spec).join(', ')})`,
      );
    }
  }
  if (chains.length && !viewports.some((vp) => chains.some((c) => planChain(c, vp).status === 'run'))) {
    throw new UsageError('No --steps chain has an action this run can perform (check each @scope; hover is N/A on touch viewports).');
  }
  const chainIds = assignStateFileIds(chains);
  const isUrl = /^https?:\/\//i.test(opts.target);
  const local = isUrl ? null : resolveLocalTarget(opts.target, opts.root);
  return { opts, budgetMs, viewports, chains, chainIds, isUrl, local };
}

export async function main(argv = process.argv.slice(2)) {
  let outDirs;
  try {
    outDirs = prescanOutDirs(argv);
  } catch (err) {
    console.error(`[ERROR] ${err.message}`);
    return 1;
  }
  for (const dir of outDirs) {
    try {
      fs.rmSync(path.join(dir, 'report.json'), { force: true });
    } catch (err) {
      console.error(`[ERROR] Cannot remove the stale ${path.join(dir, 'report.json')}: ${err.message}`);
      return 1;
    }
  }

  let plan;
  try {
    plan = preflight(argv);
  } catch (err) {
    if (err instanceof UsageError) {
      console.error(`[ERROR] ${err.message}`);
      return 1;
    }
    throw err;
  }
  const { opts, budgetMs, viewports, chains, chainIds, local } = plan;
  if (plan.isUrl && opts.root) console.log('[NOTE] --root only applies to local files; ignored for a URL target');

  try {
    fs.mkdirSync(opts.out, { recursive: true });
  } catch (err) {
    console.error(`[ERROR] Cannot create --out "${opts.out}": ${err.message}`);
    return 1;
  }

  let server = null;
  let browser = null;
  const report = {
    generatedAt: new Date().toISOString(),
    target: opts.target,
    url: null,
    resourceBudgetMs: budgetMs,
    surface: opts.surface,
    viewports: viewports.map((v) => ({ name: v.name, spec: v.spec, fileId: v.fileId, width: v.width, height: v.height, dpr: v.dpr, mode: v.isMobile ? 'mobile' : 'desktop' })),
    steps: chains.map((c) => ({ chain: c.index, raw: c.raw, scope: c.scope, label: c.label, actions: c.actions.map((a) => a.raw) })),
    captures: [],
    passed: true,
  };
  try {
    try {
      if (local) {
        server = await startLocalStaticServer(local.rootDir);
        report.url = server.urlFor(local.file);
      } else {
        report.url = opts.target;
      }
      browser = await launchChrome({ chromePath: opts.chromePath });
    } catch (err) {
      console.error(`[ERROR] Could not start the checker: ${err.message}`);
      return 1;
    }
    const surfaceAudit = opts.surface ? (await import(pathToFileURL(path.join(SURFACE_DIR, `${opts.surface}.mjs`)).href)).audit : null;
    const ctx = { cdp: browser.cdp, url: report.url, outDir: opts.out, chains, chainIds, budgetMs, surfaceAudit };
    for (const vp of viewports) {
      const capture = await runViewport(ctx, vp);
      report.captures.push(capture);
      if (!capture.passed) report.passed = false;
      printCapture(capture);
    }
  } catch (err) {
    console.error(`[ERROR] Checker fault (no report written): ${err && err.stack ? err.stack : err}`);
    return 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.close().catch(() => {});
  }

  const reportPath = path.join(opts.out, 'report.json');
  try {
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  } catch (err) {
    console.error(`[ERROR] Cannot write ${reportPath}: ${err.message}`);
    return 1;
  }
  console.log(`Visual report -> ${reportPath}`);
  return report.passed ? 0 : 2;
}

// Compare real paths: skills are often installed through symlinks (e.g. ~/.claude/skills/x -> elsewhere,
// or macOS /tmp -> /private/tmp), where import.meta.url is already resolved but argv[1] is not.
const isEntrypoint = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(path.resolve(process.argv[1]));
  } catch {
    return import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
  }
})();
if (isEntrypoint) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}
