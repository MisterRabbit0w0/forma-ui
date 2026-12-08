#!/usr/bin/env node
/**
 * inspect_page.mjs — Zero-dependency real-Chrome page capture, interaction runner,
 * visual stitcher, stress prober, and deep DOM/contrast/geometry/anti-slop auditor.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  findChromeBinary,
  launchChrome,
  startLocalStaticServer,
  stitchImagesPng,
} from './chrome_cdp.mjs';

const PRESET_VIEWPORTS = {
  desktop: { name: 'desktop', width: 1440, height: 900, dpr: 2, isMobile: false },
  mobile: { name: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true },
  tablet: { name: 'tablet', width: 768, height: 1024, dpr: 2, isMobile: true },
};

function printHelp() {
  console.log(`forma-ui inspect_page.mjs — Headless Chrome capture, audit & anti-slop linter

USAGE:
  node inspect_page.mjs <target...> [options]
  node inspect_page.mjs --stitch <img1> [--label <t1>] --stitch <img2> [--label <t2>] [--out <dir|file.png>]

TARGETS:
  Local .html file(s), directory containing .html files, or http(s):// URL(s).
  When 2+ targets are given, automatically stitches <out>/sheet.png side-by-side.

OPTIONS:
  --size <list>         desktop (1440x900), mobile (390x844), tablet (768x1024), or WxH.
                        Comma-separated (default: desktop,mobile).
  --out <dir>           Output directory (default: .forma-ui/shots), or .png path for --stitch.
  --root <dir>          Explicit local HTTP static-server root directory (decouples serve root
                        from --out so nested HTML resolves shared repo assets; defaults to nearest
                        project root or target parent).
  --full                Full scrollable page screenshot (capped safely at 14000px with warning).
  --selector <css>      Scroll matching element into view and capture clipped screenshot.
  --thumb               Fast capture mode (dpr=1, skips deep DOM/contrast/lint audit).
  --param <name>        Query parameter name to cycle with --states.
  --states <a,b,c>      Comma-separated query parameter values for --param.
  --steps "<lbl>: ..."  Repeatable interaction script. Commands separated by ';':
                        click <sel> | fill <sel> <val> | type <sel> <val> | hover <sel> |
                        press <key> | wait <ms> | scroll <y|sel> | waitFor <sel>
  --frames <n>          Capture N timed frames during/after --steps (or on load) and stitch contact sheet.
  --interval <ms>       Interval in ms between frames for --frames (default: 80).
  --mark "1=s; 2=s2"    Inject temporary numbered callout markers before screenshot, then remove.
  --stitch <imgPath>    Repeatable standalone image path to stitch side-by-side.
  --label <text>        Repeatable label corresponding to --stitch entries.
  --stress-probe        In-memory stress test injecting unbroken Latin+CJK copy to check overflow/overlap.
  --strict              Exit with code 2 if critical audit issues are found.
  --ship                Treat ship-readiness findings (metadata, favicon, image weight/format,
                        page weight, LCP, font-display) as failures: the target is marked FAIL
                        and the process exits with code 2. Without it they are warnings only.
  --dry-run             Validate inputs and print execution plan without launching Chrome.
  -h, --help            Show this help message.
`);
}

function parseViewportSpec(raw, thumb) {
  const specs = [];
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const p of parts) {
    const lower = p.toLowerCase();
    if (PRESET_VIEWPORTS[lower]) {
      const base = PRESET_VIEWPORTS[lower];
      specs.push({ ...base, dpr: thumb ? 1 : base.dpr });
      continue;
    }
    const m = lower.match(/^(\d{2,5})x(\d{2,5})(?:@(\d(?:\.\d+)?))?$/);
    if (!m) {
      throw new Error(`Invalid --size specification: "${p}". Expected desktop, mobile, tablet, or WxH.`);
    }
    const width = Number(m[1]);
    const height = Number(m[2]);
    const dpr = thumb ? 1 : m[3] ? Number(m[3]) : 2;
    specs.push({
      name: `${width}x${height}`,
      width,
      height,
      dpr,
      isMobile: width <= 520,
    });
  }
  return specs;
}

function parseArgs(argv) {
  const opts = {
    targets: [],
    sizesRaw: [],
    out: '.forma-ui/shots',
    root: null,
    full: false,
    selector: null,
    thumb: false,
    param: null,
    states: [],
    steps: [],
    frames: 0,
    interval: 80,
    mark: null,
    stitch: [],
    labels: [],
    stressProbe: false,
    strict: false,
    ship: false,
    dryRun: false,
    help: false,
  };

  const nextVal = (i, flag) => {
    if (i + 1 >= argv.length) {
      throw new Error(`Missing value for ${flag}`);
    }
    return argv[i + 1];
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--full') {
      opts.full = true;
    } else if (arg === '--thumb') {
      opts.thumb = true;
    } else if (arg === '--stress-probe') {
      opts.stressProbe = true;
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '--ship') {
      opts.ship = true;
    } else if (arg === '--size') {
      opts.sizesRaw.push(nextVal(i++, arg));
    } else if (arg === '--out') {
      opts.out = nextVal(i++, arg);
    } else if (arg === '--root') {
      opts.root = nextVal(i++, arg);
    } else if (arg === '--selector') {
      opts.selector = nextVal(i++, arg);
    } else if (arg === '--param') {
      opts.param = nextVal(i++, arg);
    } else if (arg === '--states') {
      const val = nextVal(i++, arg);
      opts.states.push(
        ...val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    } else if (arg === '--steps') {
      opts.steps.push(nextVal(i++, arg));
    } else if (arg === '--frames') {
      const n = Number(nextVal(i++, arg));
      if (!Number.isInteger(n) || n < 1 || n > 60) {
        throw new Error(`Invalid --frames value: must be integer 1..60`);
      }
      opts.frames = n;
    } else if (arg === '--interval') {
      const ms = Number(nextVal(i++, arg));
      if (!Number.isFinite(ms) || ms < 10 || ms > 10000) {
        throw new Error(`Invalid --interval value: must be 10..10000 ms`);
      }
      opts.interval = Math.round(ms);
    } else if (arg === '--mark') {
      opts.mark = nextVal(i++, arg);
    } else if (arg === '--stitch') {
      opts.stitch.push(nextVal(i++, arg));
    } else if (arg === '--label') {
      opts.labels.push(nextVal(i++, arg));
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}. Run with --help for usage.`);
    } else {
      opts.targets.push(arg);
    }
  }

  const sizeStr = opts.sizesRaw.length > 0 ? opts.sizesRaw.join(',') : 'desktop,mobile';
  opts.viewports = parseViewportSpec(sizeStr, opts.thumb);
  return opts;
}

function slugify(str) {
  return String(str || 'item')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'page';
}

function parseMarkSpec(markStr) {
  if (!markStr) return [];
  const entries = [];
  for (const part of markStr.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) {
      entries.push({ badge: String(entries.length + 1), selector: trimmed });
    } else {
      const badge = trimmed.slice(0, eq).trim() || String(entries.length + 1);
      const selector = trimmed.slice(eq + 1).trim();
      if (selector) entries.push({ badge, selector });
    }
  }
  return entries;
}

function parseStepString(stepStr, index) {
  const knownCmds = /^(click|fill|type|hover|press|wait|scroll|waitFor)\b/i;
  let label = `step-${index + 1}`;
  let body = stepStr.trim();

  const colonIdx = body.indexOf(':');
  if (colonIdx > 0) {
    const maybeLabel = body.slice(0, colonIdx).trim();
    const rest = body.slice(colonIdx + 1).trim();
    // Distinguish "label: click .a" from a CSS pseudo-selector like "click a:first-child"
    if (maybeLabel && !knownCmds.test(maybeLabel) && !/[.#\[\]>+~]/.test(maybeLabel)) {
      label = maybeLabel;
      body = rest;
    }
  }

  const commands = body
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^(\S+)(?:\s+([\s\S]+))?$/);
      if (!m) throw new Error(`Invalid step command: "${raw}"`);
      const verb = m[1].toLowerCase();
      const rest = (m[2] || '').trim();

      if (verb === 'wait') {
        const ms = Number(rest);
        if (!Number.isFinite(ms) || ms < 0) throw new Error(`Invalid wait ms in "${raw}"`);
        return { verb: 'wait', ms };
      }
      if (verb === 'scroll') {
        return { verb: 'scroll', target: rest };
      }
      if (verb === 'press') {
        if (!rest) throw new Error(`Missing key for press in "${raw}"`);
        return { verb: 'press', key: rest };
      }
      if (verb === 'click' || verb === 'hover' || verb === 'waitfor') {
        if (!rest) throw new Error(`Missing selector for ${verb} in "${raw}"`);
        return { verb, selector: rest };
      }
      if (verb === 'fill' || verb === 'type') {
        // Parse selector + value; supports quoted selector or whitespace-separated first token
        let selector = '';
        let value = '';
        if (rest.startsWith('"') || rest.startsWith("'")) {
          const q = rest[0];
          const endQ = rest.indexOf(q, 1);
          if (endQ === -1) throw new Error(`Unclosed quote in "${raw}"`);
          selector = rest.slice(1, endQ);
          value = rest.slice(endQ + 1).trim();
        } else {
          const sp = rest.search(/\s/);
          if (sp === -1) {
            selector = rest;
            value = '';
          } else {
            selector = rest.slice(0, sp);
            value = rest.slice(sp + 1).trim();
          }
        }
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        if (!selector) throw new Error(`Missing selector for ${verb} in "${raw}"`);
        return { verb, selector, value };
      }
      throw new Error(`Unknown step command "${m[1]}" in "${raw}"`);
    });

  return { label, slug: slugify(label), commands };
}

function safeRealpath(targetPath) {
  try {
    return fs.realpathSync(targetPath);
  } catch {
    return path.resolve(targetPath);
  }
}

function isAncestorDir(ancestorDir, targetFilePath) {
  const rel = path.relative(safeRealpath(ancestorDir), safeRealpath(targetFilePath));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function resolveExplicitRoot(rawRoot) {
  if (!rawRoot) return null;
  const resolved = path.resolve(rawRoot);
  if (!fs.existsSync(resolved)) {
    throw new Error(`--root directory does not exist: ${rawRoot}`);
  }
  if (!fs.statSync(resolved).isDirectory()) {
    throw new Error(`--root path is not a directory: ${rawRoot}`);
  }
  return safeRealpath(resolved);
}

function resolveServeRootForFile(filePath, explicitRoot, warningsOut = null) {
  if (explicitRoot) {
    if (isAncestorDir(explicitRoot, filePath)) {
      return explicitRoot;
    }
    const fallback = safeRealpath(findProjectRoot(filePath));
    const msg = `--root "${explicitRoot}" is not an ancestor of "${filePath}"; falling back safely to "${fallback}".`;
    if (Array.isArray(warningsOut)) warningsOut.push(msg);
    console.warn(`WARN: ${msg}`);
    return fallback;
  }
  return safeRealpath(findProjectRoot(filePath));
}

function findProjectRoot(filePath) {
  let dir = path.dirname(path.resolve(filePath));
  const initialDir = dir;
  for (let depth = 0; depth < 6; depth++) {
    if (
      fs.existsSync(path.join(dir, 'plugin.json')) ||
      fs.existsSync(path.join(dir, 'package.json')) ||
      fs.existsSync(path.join(dir, '.git'))
    ) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return initialDir;
}

function resolveTargets(rawTargets) {
  const resolved = [];
  for (const raw of rawTargets) {
    if (/^https?:\/\//i.test(raw) || /^file:\/\//i.test(raw)) {
      const u = new URL(raw);
      const base = u.pathname && u.pathname !== '/' ? path.basename(u.pathname, path.extname(u.pathname)) : u.hostname;
      resolved.push({
        type: 'url',
        input: raw,
        url: raw,
        label: base || u.hostname,
        slug: slugify(`${u.hostname}-${base}`),
      });
      continue;
    }

    const abs = path.resolve(raw);
    if (!fs.existsSync(abs)) {
      throw new Error(`Target does not exist: ${raw}`);
    }
    const st = fs.statSync(abs);
    if (st.isDirectory()) {
      const entries = fs
        .readdirSync(abs, { withFileTypes: true })
        .filter((d) => d.isFile() && /\.html?$/i.test(d.name))
        .map((d) => path.join(abs, d.name))
        .sort();
      if (entries.length === 0) {
        throw new Error(`No .html files found in directory: ${raw}`);
      }
      for (const filePath of entries) {
        const stem = path.basename(filePath, path.extname(filePath));
        resolved.push({
          type: 'file',
          input: filePath,
          filePath,
          label: stem,
          slug: slugify(stem),
        });
      }
    } else if (st.isFile()) {
      const stem = path.basename(abs, path.extname(abs));
      resolved.push({
        type: 'file',
        input: abs,
        filePath: abs,
        label: stem,
        slug: slugify(stem),
      });
    } else {
      throw new Error(`Unsupported target type: ${raw}`);
    }
  }

  // Deduplicate slugs cleanly
  const used = new Map();
  for (const t of resolved) {
    const count = used.get(t.slug) || 0;
    used.set(t.slug, count + 1);
    if (count > 0) {
      t.slug = `${t.slug}-${count + 1}`;
    }
  }
  return resolved;
}

function withQueryParam(urlStr, paramName, paramValue) {
  const u = new URL(urlStr);
  u.searchParams.set(paramName, paramValue);
  return u.toString();
}

const KEY_DEFS = {
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Backspace: { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 },
  Space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
};

async function executeStepCommand(page, cmd) {
  if (cmd.verb === 'wait') {
    await new Promise((r) => setTimeout(r, cmd.ms));
    return;
  }

  if (cmd.verb === 'scroll') {
    const y = Number(cmd.target);
    if (Number.isFinite(y)) {
      await page.evaluate(`window.scrollTo({ top: ${y}, behavior: 'instant' })`);
    } else {
      await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(cmd.target)});
        if (!el) throw new Error('scroll target not found: ' + ${JSON.stringify(cmd.target)});
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
      })()`);
    }
    await new Promise((r) => setTimeout(r, 80));
    return;
  }

  if (cmd.verb === 'waitfor') {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const ok = await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(cmd.selector)});
        if (!el) return false;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && (r.width > 0 || r.height > 0);
      })()`);
      if (ok) return;
      await new Promise((r) => setTimeout(r, 60));
    }
    throw new Error(`waitFor timed out waiting for selector: ${cmd.selector}`);
  }

  if (cmd.verb === 'press') {
    const def = KEY_DEFS[cmd.key] || {
      key: cmd.key,
      code: cmd.key.length === 1 ? `Key${cmd.key.toUpperCase()}` : cmd.key,
      text: cmd.key.length === 1 ? cmd.key : undefined,
    };
    await page.send('Input.dispatchKeyEvent', {
      type: def.text ? 'keyDown' : 'rawKeyDown',
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.windowsVirtualKeyCode || 0,
      text: def.text,
    });
    await page.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.windowsVirtualKeyCode || 0,
    });
    return;
  }

  if (cmd.verb === 'click' || cmd.verb === 'hover') {
    const pt = await page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(cmd.selector)});
      if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(cmd.selector)});
      el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    })()`);

    if (pt.w > 0 && pt.h > 0) {
      await page.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: pt.x,
        y: pt.y,
        button: 'none',
      });
      if (cmd.verb === 'click') {
        await page.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: pt.x,
          y: pt.y,
          button: 'left',
          clickCount: 1,
        });
        await page.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: pt.x,
          y: pt.y,
          button: 'left',
          clickCount: 1,
        });
      }
    } else if (cmd.verb === 'click') {
      await page.evaluate(`document.querySelector(${JSON.stringify(cmd.selector)})?.click()`);
    }
    return;
  }

  if (cmd.verb === 'fill') {
    await page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(cmd.selector)});
      if (!el) throw new Error('Selector not found for fill: ' + ${JSON.stringify(cmd.selector)});
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
      el.focus();
      const val = ${JSON.stringify(cmd.value)};
      const proto = el.tagName === 'TEXTAREA'
        ? HTMLTextAreaElement.prototype
        : el.tagName === 'SELECT'
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    return;
  }

  if (cmd.verb === 'type') {
    await page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(cmd.selector)});
      if (!el) throw new Error('Selector not found for type: ' + ${JSON.stringify(cmd.selector)});
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
      el.focus();
    })()`);
    await page.send('Input.insertText', { text: cmd.value });
  }
}

async function applyMarks(page, marks) {
  if (!marks || marks.length === 0) return [];
  return page.evaluate(`(() => {
    const prev = document.getElementById('__forma_mark_overlay__');
    if (prev) prev.remove();
    const specs = ${JSON.stringify(marks)};
    const overlay = document.createElement('div');
    overlay.id = '__forma_mark_overlay__';
    overlay.setAttribute('data-forma-mark-overlay', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    const matched = [];
    for (const item of specs) {
      const el = document.querySelector(item.selector);
      if (!el) {
        matched.push({ badge: item.badge, selector: item.selector, found: false });
        continue;
      }
      const r = el.getBoundingClientRect();
      matched.push({ badge: item.badge, selector: item.selector, found: true, rect: { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } });
      const box = document.createElement('div');
      box.style.cssText = [
        'position:fixed',
        'left:' + r.left + 'px',
        'top:' + r.top + 'px',
        'width:' + Math.max(2, r.width) + 'px',
        'height:' + Math.max(2, r.height) + 'px',
        'border:2px solid #e11d48',
        'background:rgba(225,29,72,0.08)',
        'box-sizing:border-box',
        'border-radius:3px',
      ].join(';');
      const tag = document.createElement('span');
      tag.textContent = item.badge;
      tag.style.cssText = [
        'position:absolute',
        'left:-2px',
        'top:-20px',
        'min-width:18px',
        'height:18px',
        'padding:0 5px',
        'background:#e11d48',
        'color:#ffffff',
        'font:700 11px/18px -apple-system,BlinkMacSystemFont,sans-serif',
        'border-radius:3px',
        'text-align:center',
        'white-space:nowrap',
      ].join(';');
      box.appendChild(tag);
      overlay.appendChild(box);
    }
    document.documentElement.appendChild(overlay);
    return matched;
  })()`);
}

async function removeMarks(page) {
  await page.evaluate(`(() => {
    const el = document.getElementById('__forma_mark_overlay__');
    if (el) el.remove();
  })()`).catch(() => {});
}

/**
 * In-page DOM audit script: inspects resources, geometry, overlap/occlusion,
 * WCAG 2.1 contrast, typography metrics, and Anti-AI-Slop heuristics.
 */
function buildDomAuditExpression(viewport) {
  const reqW = Math.round(viewport.width);
  const reqH = Math.round(viewport.height);
  const reqMobile = Boolean(viewport.isMobile);
  return `(() => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const requestedW = ${reqW};
  const requestedH = ${reqH};
  const isMobileViewport = ${reqMobile} || vw <= 640 || requestedW <= 640;

  function cssPath(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    const parts = [];
    let cur = el;
    for (let depth = 0; cur && cur.nodeType === 1 && depth < 4; depth++) {
      let seg = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift('#' + CSS.escape(cur.id));
        break;
      }
      if (cur.classList && cur.classList.length > 0) {
        const cls = Array.from(cur.classList).slice(0, 2).map((c) => '.' + CSS.escape(c)).join('');
        seg += cls;
      }
      const parent = cur.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((c) => c.tagName === cur.tagName);
        if (same.length > 1) {
          seg += ':nth-of-type(' + (same.indexOf(cur) + 1) + ')';
        }
      }
      parts.unshift(seg);
      cur = parent;
    }
    return parts.join(' > ');
  }

  function isVisible(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('[data-forma-mark-overlay="true"]')) return false;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const cs = getComputedStyle(cur);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
        return false;
      }
      cur = cur.parentElement;
    }
    const r = el.getBoundingClientRect();
    if (r.width <= 0.5 && r.height <= 0.5) return false;
    // Skip sr-only visually hidden clips
    const cs = getComputedStyle(el);
    if ((r.width <= 2 && r.height <= 2) && (cs.overflow === 'hidden' || cs.clip === 'rect(0px, 0px, 0px, 0px)')) {
      return false;
    }
    return true;
  }

  function parseRgba(str) {
    if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const m = str.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:[,\\/\\s]+([\\d.]+))?\\s*\\)/i);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] === undefined ? 1 : Number(m[4]),
    };
  }

  function compositeOver(fg, bg) {
    const a = fg.a + bg.a * (1 - fg.a);
    if (a <= 0) return { r: 255, g: 255, b: 255, a: 1 };
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
      a,
    };
  }

  function resolveBackground(el) {
    const layers = [];
    let hasBgImage = false;
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const cs = getComputedStyle(cur);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        hasBgImage = true;
      }
      const c = parseRgba(cs.backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 0.999) break;
      }
      cur = cur.parentElement;
    }
    let acc = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) {
      acc = compositeOver(layers[i], acc);
    }
    return { color: acc, hasBgImage };
  }

  function relLuminance(c) {
    const ch = [c.r, c.g, c.b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(c1, c2) {
    const l1 = relLuminance(c1);
    const l2 = relLuminance(c2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
      else if (max === gn) h = ((bn - rn) / d + 2) * 60;
      else h = ((rn - gn) / d + 4) * 60;
    }
    return { h, s, l };
  }

  function colorDist(a, b) {
    return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
  }

  // 1. Broken images & empty canvases
  const brokenImages = [];
  for (const img of document.querySelectorAll('img')) {
    const cs = getComputedStyle(img);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const src = img.currentSrc || img.getAttribute('src') || '';
    if ((img.complete && img.naturalWidth === 0) || (!src && img.getBoundingClientRect().width > 0)) {
      brokenImages.push({
        selector: cssPath(img),
        src: src || '(missing src)',
        alt: (img.getAttribute('alt') || '').slice(0, 60),
      });
    }
  }

  const emptyCanvases = [];
  const webglCanvases = [];
  for (const canvas of document.querySelectorAll('canvas')) {
    if (!isVisible(canvas)) continue;
    const r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) continue;
    const sel = cssPath(canvas);
    if (canvas.width === 0 || canvas.height === 0) {
      emptyCanvases.push({ selector: sel, reason: 'zero backing dimensions' });
      continue;
    }
    try {
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) {
        // Canvas already holds a non-2D context (WebGL2, WebGL, WebGPU, or bitmaprenderer)
        const gl2 = canvas.getContext('webgl2');
        const gl = gl2 || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (gl) {
          const contextLost = typeof gl.isContextLost === 'function' ? gl.isContextLost() : false;
          const glErr = typeof gl.getError === 'function' ? gl.getError() : 0;
          const errCode = glErr !== gl.NO_ERROR ? glErr : 0;
          const prog = gl.getParameter(gl.CURRENT_PROGRAM);
          let shaderLinkFailed = false;
          if (prog) {
            shaderLinkFailed = !gl.getProgramParameter(prog, gl.LINK_STATUS);
          }
          const attrs = typeof gl.getContextAttributes === 'function' ? gl.getContextAttributes() : null;
          const preserveBuf = Boolean(attrs && attrs.preserveDrawingBuffer);
          let blank = contextLost || shaderLinkFailed;

          // Only sample pixels when safe (preserveDrawingBuffer=true, or no shader program bound at all)
          if (!blank && (preserveBuf || !prog)) {
            try {
              const bw = gl.drawingBufferWidth || canvas.width;
              const bh = gl.drawingBufferHeight || canvas.height;
              const px = new Uint8Array(4);
              const pts = [
                [0.5, 0.5],
                [0.25, 0.25],
                [0.75, 0.25],
                [0.25, 0.75],
                [0.75, 0.75],
              ];
              let nonZero = false;
              for (const [fx, fy] of pts) {
                const sx = Math.max(0, Math.min(bw - 1, Math.floor(bw * fx)));
                const sy = Math.max(0, Math.min(bh - 1, Math.floor(bh * fy)));
                gl.readPixels(sx, sy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
                if (px[0] !== 0 || px[1] !== 0 || px[2] !== 0 || px[3] !== 0) {
                  nonZero = true;
                  break;
                }
              }
              if (!nonZero) blank = true;
            } catch {
              // Ignore readPixels restrictions
            }
          }

          const erroring = contextLost || errCode !== 0 || shaderLinkFailed;
          webglCanvases.push({
            selector: sel,
            version: gl2 ? 'webgl2' : 'webgl',
            width: canvas.width,
            height: canvas.height,
            preserveDrawingBuffer: preserveBuf,
            hasProgram: Boolean(prog),
            contextLost,
            glError: errCode,
            shaderLinkFailed,
            blank,
            erroring,
          });
        }
        continue;
      }
      const w = Math.min(canvas.width, 64);
      const h = Math.min(canvas.height, 64);
      const stepX = Math.max(1, Math.floor(canvas.width / w));
      const stepY = Math.max(1, Math.floor(canvas.height / h));
      let hasNonEmpty = false;
      for (let y = 0; y < canvas.height && !hasNonEmpty; y += stepY) {
        const data = ctx2d.getImageData(0, y, canvas.width, 1).data;
        for (let x = 0; x < data.length; x += stepX * 4) {
          if (data[x + 3] > 0) {
            hasNonEmpty = true;
            break;
          }
        }
      }
      if (!hasNonEmpty) {
        emptyCanvases.push({ selector: sel, reason: 'all sampled pixels transparent' });
      }
    } catch {
      // Tainted canvas or restricted context
    }
  }

  // 2. Geometry: horizontal overflow, clipped interactive controls, overlaps & occlusion, touch targets
  const docEl = document.documentElement;
  const scrollW = Math.max(docEl.scrollWidth, document.body ? document.body.scrollWidth : 0);
  const effectiveW = Math.min(vw, requestedW);
  const overflowPx = Math.max(0, Math.round(scrollW - effectiveW));
  const overflowOffenders = [];
  if (overflowPx > 1) {
    const allEls = document.querySelectorAll('body *');
    for (const el of allEls) {
      if (overflowOffenders.length >= 10) break;
      if (!isVisible(el)) continue;
      // Ignore elements cleanly clipped by an overflow-hidden/scroll ancestor
      let clippedByAncestor = false;
      let p = el.parentElement;
      while (p && p !== document.body && p !== docEl) {
        const pcs = getComputedStyle(p);
        if (/(hidden|clip|auto|scroll)/.test(pcs.overflowX)) {
          const pr = p.getBoundingClientRect();
          if (pr.right <= effectiveW + 1) {
            clippedByAncestor = true;
            break;
          }
        }
        p = p.parentElement;
      }
      if (clippedByAncestor) continue;
      const r = el.getBoundingClientRect();
      if (r.right > effectiveW + 1 || r.left < -1) {
        overflowOffenders.push({
          selector: cssPath(el),
          left: Math.round(r.left),
          right: Math.round(r.right),
          width: Math.round(r.width),
        });
      }
    }
  }

  const interactiveSelector = 'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"], [role="tab"], [tabindex]:not([tabindex="-1"])';
  const interactives = [];
  for (const el of document.querySelectorAll(interactiveSelector)) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    interactives.push({ el, rect: r, cs, sel: cssPath(el) });
  }

  const clippedControls = [];
  const smallTouchTargets = [];
  const occludedTargets = [];

  for (const item of interactives) {
    const { el, rect: r, cs, sel } = item;
    const text = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '').trim().slice(0, 48);

    // Viewport horizontal clip check
    if (r.right > vw + 1 || r.left < -1) {
      clippedControls.push({
        selector: sel,
        text,
        reason: 'extends outside viewport horizontally',
        rect: { left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width) },
      });
    } else {
      // Ancestor overflow:hidden clip check
      let p = el.parentElement;
      while (p && p !== document.body && p !== docEl) {
        const pcs = getComputedStyle(p);
        if (pcs.overflowX === 'hidden' || pcs.overflowX === 'clip') {
          const pr = p.getBoundingClientRect();
          if (pr.width > 0 && (r.right > pr.right + 2 || r.left < pr.left - 2)) {
            clippedControls.push({
              selector: sel,
              text,
              reason: 'clipped by overflow-hidden ancestor ' + cssPath(p),
              rect: { left: Math.round(r.left), right: Math.round(r.right) },
            });
            break;
          }
        }
        p = p.parentElement;
      }
    }

    // Mobile touch targets < 40px
    if (isMobileViewport) {
      const isInlineProseLink =
        el.tagName === 'A' &&
        cs.display === 'inline' &&
        el.closest('p, li, dd, blockquote') &&
        !el.closest('nav');
      if (!isInlineProseLink && (r.width < 39.5 || r.height < 39.5)) {
        smallTouchTargets.push({
          selector: sel,
          text,
          width: Math.round(r.width),
          height: Math.round(r.height),
        });
      }
    }

    // elementsFromPoint occlusion check for targets inside visible viewport
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    if (cx >= 1 && cx <= vw - 1 && cy >= 1 && cy <= vh - 1) {
      const stack = document.elementsFromPoint(cx, cy);
      if (stack.length > 0) {
        const topEl = stack[0];
        const related = topEl === el || el.contains(topEl) || topEl.contains(el);
        // Allow label directly associated with input
        const isOwnLabel =
          topEl.tagName === 'LABEL' &&
          ((el.id && topEl.getAttribute('for') === el.id) || topEl.contains(el));
        if (!related && !isOwnLabel) {
          occludedTargets.push({
            selector: sel,
            text,
            occludedBy: cssPath(topEl),
            point: { x: Math.round(cx), y: Math.round(cy) },
          });
        }
      }
    }
  }

  // Sibling / interactive bounding-box overlap detection
  const overlappingPairs = [];
  const cap = Math.min(interactives.length, 160);
  for (let i = 0; i < cap; i++) {
    const a = interactives[i];
    for (let j = i + 1; j < cap; j++) {
      const b = interactives[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ix1 = Math.max(a.rect.left, b.rect.left);
      const iy1 = Math.max(a.rect.top, b.rect.top);
      const ix2 = Math.min(a.rect.right, b.rect.right);
      const iy2 = Math.min(a.rect.bottom, b.rect.bottom);
      const iw = ix2 - ix1;
      const ih = iy2 - iy1;
      if (iw > 2 && ih > 2) {
        const interArea = iw * ih;
        const minArea = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
        if (minArea > 0 && interArea / minArea > 0.05) {
          overlappingPairs.push({
            a: a.sel,
            b: b.sel,
            overlapPx: { width: Math.round(iw), height: Math.round(ih) },
            overlapRatio: Number((interArea / minArea).toFixed(2)),
          });
          if (overlappingPairs.length >= 20) break;
        }
      }
    }
    if (overlappingPairs.length >= 20) break;
  }

  // 3. Contrast, micro-fonts, tight line-height, overlong paragraphs
  const contrastFailures = [];
  const microFonts = [];
  const tightLineHeights = [];
  const overlongParagraphs = [];

  const walker = document.createTreeWalker(document.body || docEl, NodeFilter.SHOW_TEXT);
  const visitedContrastEls = new Set();
  const visitedMicroEls = new Set();

  let node;
  while ((node = walker.nextNode())) {
    const rawText = (node.nodeValue || '').replace(/\\s+/g, ' ').trim();
    if (!rawText) continue;
    const el = node.parentElement;
    if (!el || !isVisible(el)) continue;
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|OPTION)$/.test(el.tagName)) continue;

    const cs = getComputedStyle(el);
    const fontSize = parseFloat(cs.fontSize) || 16;
    const fontWeight = parseInt(cs.fontWeight, 10) || 400;

    if (fontSize < 11.9 && !visitedMicroEls.has(el)) {
      visitedMicroEls.add(el);
      microFonts.push({
        selector: cssPath(el),
        fontSize: Number(fontSize.toFixed(1)),
        text: rawText.slice(0, 48),
      });
    }

    // Contrast check (skip transparent gradient-clip headings handled by anti-slop linter)
    const bgClip = cs.webkitBackgroundClip || cs.backgroundClip || '';
    const fgRaw = parseRgba(cs.color);
    if (!visitedContrastEls.has(el) && fgRaw && fgRaw.a > 0.05 && bgClip !== 'text') {
      visitedContrastEls.add(el);
      const { color: bg, hasBgImage } = resolveBackground(el);
      const fg = fgRaw.a < 0.999 ? compositeOver(fgRaw, bg) : fgRaw;
      const ratio = contrastRatio(fg, bg);
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const threshold = isLarge ? 3.0 : 4.5;
      // If background-image is present and no solid overlay color exists, skip uncertain photo text
      if (ratio < threshold && (!hasBgImage || parseRgba(cs.backgroundColor)?.a >= 0.85)) {
        contrastFailures.push({
          selector: cssPath(el),
          text: rawText.slice(0, 48),
          ratio: Number(ratio.toFixed(2)),
          required: threshold,
          fontSize: Number(fontSize.toFixed(1)),
          fg: 'rgb(' + Math.round(fg.r) + ',' + Math.round(fg.g) + ',' + Math.round(fg.b) + ')',
          bg: 'rgb(' + Math.round(bg.r) + ',' + Math.round(bg.g) + ',' + Math.round(bg.b) + ')',
        });
      }
    }
  }

  for (const el of document.querySelectorAll('p, li, dd, blockquote')) {
    if (!isVisible(el)) continue;
    const text = (el.innerText || '').replace(/\\s+/g, ' ').trim();
    if (text.length < 36) continue;
    const cs = getComputedStyle(el);
    const fontSize = parseFloat(cs.fontSize) || 16;
    const lh = cs.lineHeight === 'normal' ? fontSize * 1.25 : parseFloat(cs.lineHeight);
    if (Number.isFinite(lh) && lh / fontSize < 1.19) {
      tightLineHeights.push({
        selector: cssPath(el),
        lineHeightRatio: Number((lh / fontSize).toFixed(2)),
        fontSize: Number(fontSize.toFixed(1)),
        text: text.slice(0, 48),
      });
    }

    // Visual line count check for overlong paragraphs (>90 chars/line)
    const r = el.getBoundingClientRect();
    if (el.tagName === 'P' || el.tagName === 'BLOCKQUOTE') {
      const approxLines = Math.max(1, Math.round(r.height / (lh || fontSize * 1.3)));
      const charsPerLine = text.length / approxLines;
      if (charsPerLine > 92 && r.width > 600) {
        overlongParagraphs.push({
          selector: cssPath(el),
          estimatedCharsPerLine: Math.round(charsPerLine),
          widthPx: Math.round(r.width),
          text: text.slice(0, 56),
        });
      }
    }
  }

  // 4. Anti-AI-Slop rendered heuristic lint
  const lintFindings = [];

  // 4a. Card container detection -> nested card-in-card & fragmented first viewport boxes
  const cardSkipTags = new Set(['HTML', 'BODY', 'MAIN', 'HEADER', 'FOOTER', 'NAV', 'ASIDE', 'FORM', 'DIALOG', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'SVG', 'CANVAS', 'IMG', 'VIDEO', 'UL', 'OL']);
  const cards = [];
  const cardSet = new Set();

  for (const el of document.querySelectorAll('body *')) {
    if (cardSkipTags.has(el.tagName)) continue;
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 110 || r.height < 48) continue;
    if (r.width > vw * 0.92 && r.height > vh * 0.85) continue; // page-wide wrapper, not a card

    const cs = getComputedStyle(el);
    const bt = parseFloat(cs.borderTopWidth) || 0;
    const br = parseFloat(cs.borderRightWidth) || 0;
    const bb = parseFloat(cs.borderBottomWidth) || 0;
    const bl = parseFloat(cs.borderLeftWidth) || 0;
    const borderSides = [
      bt >= 1 && cs.borderTopStyle !== 'none' && (parseRgba(cs.borderTopColor)?.a || 0) > 0.04,
      br >= 1 && cs.borderRightStyle !== 'none' && (parseRgba(cs.borderRightColor)?.a || 0) > 0.04,
      bb >= 1 && cs.borderBottomStyle !== 'none' && (parseRgba(cs.borderBottomColor)?.a || 0) > 0.04,
      bl >= 1 && cs.borderLeftStyle !== 'none' && (parseRgba(cs.borderLeftColor)?.a || 0) > 0.04,
    ].filter(Boolean).length;

    const hasBorderBox = borderSides >= 3;
    const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    const ownBg = parseRgba(cs.backgroundColor);
    const parentBg = el.parentElement ? resolveBackground(el.parentElement).color : { r: 255, g: 255, b: 255, a: 1 };
    const distinctSurface = ownBg && ownBg.a > 0.2 && radius >= 6 && colorDist(compositeOver(ownBg, parentBg), parentBg) > 12;

    if (hasBorderBox || hasShadow || distinctSurface) {
      const sig = [
        hasBorderBox ? Math.round(bt) + ':' + cs.borderTopColor : 'noborder',
        hasShadow ? cs.boxShadow : 'noshadow',
        Math.round(radius),
      ].join('|');
      cards.push({ el, rect: r, hasBorderBox, hasShadow, sig, sel: cssPath(el) });
      cardSet.add(el);
    }
  }

  const nestedCards = [];
  for (const c of cards) {
    let depth = 1;
    let p = c.el.parentElement;
    const chain = [c.sel];
    while (p && p !== document.body) {
      if (cardSet.has(p)) {
        depth++;
        chain.unshift(cssPath(p));
      }
      p = p.parentElement;
    }
    if (depth >= 2) {
      nestedCards.push({ selector: c.sel, depth, chain });
    }
  }
  if (nestedCards.length > 0) {
    lintFindings.push({
      rule: 'nested-card-in-card',
      severity: 'warn',
      count: nestedCards.length,
      message: 'Detected ' + nestedCards.length + ' bordered/elevated card(s) nested inside another card (depth >= 2).',
      samples: nestedCards.slice(0, 6),
    });
  }

  // 4b. Excess fragmented bordered/shadowed boxes in first viewport (>= 4 identical)
  const firstFoldGroups = new Map();
  for (const c of cards) {
    if (!c.hasBorderBox && !c.hasShadow) continue;
    if (c.rect.top >= -10 && c.rect.top < vh * 0.96 && c.rect.bottom > 20) {
      if (!firstFoldGroups.has(c.sig)) firstFoldGroups.set(c.sig, []);
      firstFoldGroups.get(c.sig).push(c.sel);
    }
  }
  const fragmentedGroups = [];
  for (const [sig, sels] of firstFoldGroups.entries()) {
    if (sels.length >= 4) {
      fragmentedGroups.push({ count: sels.length, signature: sig, samples: sels.slice(0, 6) });
    }
  }
  if (fragmentedGroups.length > 0) {
    lintFindings.push({
      rule: 'fragmented-first-viewport-cards',
      severity: 'warn',
      count: fragmentedGroups.reduce((a, g) => a + g.count, 0),
      message: 'Detected >= 4 identical bordered/shadowed cards in the first viewport.',
      samples: fragmentedGroups,
    });
  }

  // 4c. Repeated identical colored status pills (>= 4 sharing same background hue)
  const pillBuckets = new Map();
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|SVG|PATH|IMG|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) continue;
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 14 || r.height > 40 || r.width < 24 || r.width > 240) continue;
    if (el.children.length > 2) continue;
    const text = (el.innerText || '').trim();
    if (!text || text.length > 36) continue;
    const cs = getComputedStyle(el);
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    if (radius < 8 && radius < r.height * 0.35) continue;
    const bg = parseRgba(cs.backgroundColor);
    if (!bg || bg.a < 0.08) continue;
    const hsl = rgbToHsl(bg.r, bg.g, bg.b);
    const chroma = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
    if (hsl.s < 0.14 || chroma < 14) continue;
    const hueBucket = Math.round(hsl.h / 18) * 18;
    if (!pillBuckets.has(hueBucket)) pillBuckets.set(hueBucket, []);
    pillBuckets.get(hueBucket).push({ selector: cssPath(el), text, bg: cs.backgroundColor });
  }
  const pillSpam = [];
  for (const [hue, list] of pillBuckets.entries()) {
    if (list.length >= 4) {
      pillSpam.push({ hueDeg: hue, count: list.length, samples: list.slice(0, 6) });
    }
  }
  if (pillSpam.length > 0) {
    lintFindings.push({
      rule: 'repeated-status-pills',
      severity: 'warn',
      count: pillSpam.reduce((a, g) => a + g.count, 0),
      message: 'Detected >= 4 colored status pills sharing the same background hue.',
      samples: pillSpam,
    });
  }

  // 4d. Body/list font-weight inflation (> 45% rendered at >= 600)
  let bodyTotalChars = 0;
  let bodyBoldChars = 0;
  const bwWalker = document.createTreeWalker(document.body || docEl, NodeFilter.SHOW_TEXT);
  let bNode;
  while ((bNode = bwWalker.nextNode())) {
    const txt = (bNode.nodeValue || '').replace(/\\s+/g, ' ').trim();
    if (txt.length < 3) continue;
    const el = bNode.parentElement;
    if (!el || !isVisible(el)) continue;
    if (el.closest('h1, h2, h3, h4, h5, h6, th, button, nav, header, label, code, pre, script, style, svg')) continue;
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize) || 16;
    if (fs > 18) continue;
    const fw = parseInt(cs.fontWeight, 10) || 400;
    bodyTotalChars += txt.length;
    if (fw >= 600) bodyBoldChars += txt.length;
  }
  const boldRatio = bodyTotalChars > 0 ? bodyBoldChars / bodyTotalChars : 0;
  if (bodyTotalChars >= 80 && boldRatio > 0.45) {
    lintFindings.push({
      rule: 'body-weight-inflation',
      severity: 'warn',
      ratio: Number(boldRatio.toFixed(2)),
      boldChars: bodyBoldChars,
      totalChars: bodyTotalChars,
      message: Math.round(boldRatio * 100) + '% of body/list text is rendered at font-weight >= 600 (> 45% threshold).',
    });
  }

  // 4e. Decorative pastel circular icon badges (>= 3 rounded-full tinted icon wrappers)
  const pastelBadges = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|SVG|PATH|IMG|BUTTON|A|INPUT)$/.test(el.tagName)) continue;
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.width > 88 || r.height < 24 || r.height > 88) continue;
    if (Math.abs(r.width - r.height) > Math.max(8, r.width * 0.25)) continue;
    const cs = getComputedStyle(el);
    const radius = parseFloat(cs.borderTopLeftRadius) || 0;
    if (radius < r.width * 0.35) continue;
    const bg = parseRgba(cs.backgroundColor);
    if (!bg || bg.a < 0.05) continue;
    const chroma = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
    if (chroma < 14) continue;
    const hsl = rgbToHsl(bg.r, bg.g, bg.b);
    const isPastel = hsl.l >= 0.72 || bg.a <= 0.35;
    if (!isPastel) continue;
    const text = (el.innerText || '').trim();
    const hasIconChild = Boolean(el.querySelector('svg, i, img')) || (text.length >= 1 && text.length <= 4);
    if (!hasIconChild || text.length > 4) continue;
    pastelBadges.push({ selector: cssPath(el), size: Math.round(r.width), bg: cs.backgroundColor });
  }
  if (pastelBadges.length >= 3) {
    lintFindings.push({
      rule: 'pastel-circular-icon-badges',
      severity: 'warn',
      count: pastelBadges.length,
      message: 'Detected ' + pastelBadges.length + ' decorative pastel circular icon badges (>= 3).',
      samples: pastelBadges.slice(0, 6),
    });
  }

  // 4f. Generic indigo/violet gradient-clip heading
  const gradientHeadings = [];
  for (const el of document.querySelectorAll('h1, h2, h3, h4, [role="heading"], .hero-title, .gradient-text')) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const clip = (cs.webkitBackgroundClip || cs.backgroundClip || '').toLowerCase();
    const bgImg = cs.backgroundImage || '';
    if (clip !== 'text' || !/gradient\\(/i.test(bgImg)) continue;
    const matches = Array.from(bgImg.matchAll(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)/gi));
    let hasIndigoViolet = false;
    for (const m of matches) {
      const hsl = rgbToHsl(Number(m[1]), Number(m[2]), Number(m[3]));
      if (hsl.h >= 215 && hsl.h <= 315 && hsl.s >= 0.25) {
        hasIndigoViolet = true;
        break;
      }
    }
    if (hasIndigoViolet) {
      gradientHeadings.push({
        selector: cssPath(el),
        text: (el.innerText || '').trim().slice(0, 60),
        backgroundImage: bgImg.slice(0, 120),
      });
    }
  }
  if (gradientHeadings.length > 0) {
    lintFindings.push({
      rule: 'indigo-violet-gradient-heading',
      severity: 'warn',
      count: gradientHeadings.length,
      message: 'Detected heading using indigo/violet background-clip:text gradient.',
      samples: gradientHeadings.slice(0, 5),
    });
  }

  // 4g. Gratuitous colored 4px left-border callout boxes (3px..5px >= 2 times)
  const leftBorderCallouts = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|SVG|HR|TABLE|TR|TD|TH|BUTTON|INPUT|A)$/.test(el.tagName)) continue;
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 100 || r.height < 24) continue;
    const cs = getComputedStyle(el);
    const blw = parseFloat(cs.borderLeftWidth) || 0;
    const btw = parseFloat(cs.borderTopWidth) || 0;
    const brw = parseFloat(cs.borderRightWidth) || 0;
    if (blw >= 2.8 && blw <= 5.5 && cs.borderLeftStyle !== 'none' && blw > btw + 1 && blw > brw + 1) {
      const bc = parseRgba(cs.borderLeftColor);
      if (bc && bc.a > 0.2) {
        const chroma = Math.max(bc.r, bc.g, bc.b) - Math.min(bc.r, bc.g, bc.b);
        if (chroma >= 18) {
          leftBorderCallouts.push({
            selector: cssPath(el),
            borderLeftWidth: Number(blw.toFixed(1)),
            borderLeftColor: cs.borderLeftColor,
            text: (el.innerText || '').trim().slice(0, 48),
          });
        }
      }
    }
  }
  if (leftBorderCallouts.length >= 2) {
    lintFindings.push({
      rule: 'left-border-callout-boxes',
      severity: 'warn',
      count: leftBorderCallouts.length,
      message: 'Detected ' + leftBorderCallouts.length + ' colored 3-5px left-border callout boxes (>= 2).',
      samples: leftBorderCallouts.slice(0, 6),
    });
  }

  // 4h. Typography telemetry + display-font-fallback lint rule
  const SYSTEM_FONT_NAMES = new Set([
    'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy',
    'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded',
    'math', 'emoji', 'fangsong',
    '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto',
    'helvetica', 'helvetica neue', 'arial', 'georgia', 'times', 'times new roman',
    'cambria', 'garamond', 'baskerville', 'palatino', 'palatino linotype', 'book antiqua',
    'courier', 'courier new', 'menlo', 'monaco', 'consolas',
    'sf pro', 'sf pro text', 'sf pro display', 'sf mono', 'new york',
    'avenir', 'avenir next', 'optima', 'futura', 'gill sans',
    'trebuchet ms', 'verdana', 'tahoma', 'geneva', 'lucida grande',
    'liberation sans', 'liberation serif', 'dejavu sans', 'dejavu serif',
    'ubuntu', 'cantarell',
    'pingfang sc', 'pingfang tc', 'hiragino sans', 'hiragino sans gb',
    'microsoft yahei', 'simsun', 'songti sc', 'yu gothic', 'meiryo',
    'apple color emoji', 'segoe ui emoji', 'segoe ui symbol', 'noto color emoji',
  ]);

  function normalizeFontName(raw) {
    return String(raw || '').trim().replace(/^['"]+|['"]+$/g, '').trim();
  }

  function splitFontStack(stackStr) {
    return String(stackStr || '')
      .split(',')
      .map(normalizeFontName)
      .filter(Boolean);
  }

  const loadedFamiliesSet = new Set();
  const loadedFamiliesCanon = new Map();
  const failedFamiliesSet = new Set();
  let fontFaceCount = 0;

  if (document.fonts && typeof document.fonts[Symbol.iterator] === 'function') {
    for (const face of document.fonts) {
      fontFaceCount++;
      const fam = normalizeFontName(face.family);
      if (!fam) continue;
      const key = fam.toLowerCase();
      if (face.status === 'loaded') {
        loadedFamiliesSet.add(key);
        if (!loadedFamiliesCanon.has(key)) loadedFamiliesCanon.set(key, fam);
      } else if (face.status === 'error') {
        failedFamiliesSet.add(fam);
      }
    }
  }

  const heroHeadings = [];
  const fallbackHeadings = [];
  for (const el of document.querySelectorAll('h1, h2')) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    // Inspect all visible h1s and first-fold/hero h2s
    if (el.tagName === 'H2' && r.top > vh * 1.15) continue;
    const cs = getComputedStyle(el);
    const stack = splitFontStack(cs.fontFamily);
    const primaryFamily = stack[0] || '';
    const primaryLower = primaryFamily.toLowerCase();
    const isSystemStack = !primaryFamily || SYSTEM_FONT_NAMES.has(primaryLower);
    const primaryLoaded = isSystemStack ? true : loadedFamiliesSet.has(primaryLower);
    const entry = {
      selector: cssPath(el),
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 64),
      fontFamily: cs.fontFamily,
      primaryFamily,
      fontSize: Number((parseFloat(cs.fontSize) || 16).toFixed(1)),
      fontWeight: parseInt(cs.fontWeight, 10) || 400,
      isSystemStack,
      primaryLoaded,
    };
    heroHeadings.push(entry);
    if (!isSystemStack && !primaryLoaded) {
      fallbackHeadings.push(entry);
    }
    if (heroHeadings.length >= 6) break;
  }

  const loadedFontsList = Array.from(loadedFamiliesCanon.values()).sort();
  if (fallbackHeadings.length > 0) {
    const missingNames = Array.from(new Set(fallbackHeadings.map((h) => h.primaryFamily)));
    lintFindings.push({
      rule: 'display-font-fallback',
      severity: 'warn',
      count: fallbackHeadings.length,
      missingFamilies: missingNames,
      message: 'Hero heading declares custom font(s) [' + missingNames.join(', ') + '] not loaded in document.fonts (silent fallback risk).',
      samples: fallbackHeadings.slice(0, 5),
    });
  }

  // 4i. Advisory lint rule: crude-svg-hero-illustration
  const SVG_EXEMPT_RE = /(chart|graph|curve|diagram|telemetry|map|logo|mark)/i;
  const crudeHeroSvgs = [];
  for (const svg of document.querySelectorAll('svg')) {
    if (!isVisible(svg)) continue;
    const r = svg.getBoundingClientRect();
    if (r.top > vh * 1.15 || r.bottom <= 0) continue;
    if (r.width < 260 || r.height < 220) continue;
    if (svg.getAttribute('data-chart') === 'true' || svg.closest('[data-chart="true"]')) continue;
    const ariaLabel = svg.getAttribute('aria-label') || '';
    const titleText = svg.querySelector('title')?.textContent || '';
    if (SVG_EXEMPT_RE.test(ariaLabel) || SVG_EXEMPT_RE.test(titleText)) continue;
    const primitiveCount = svg.querySelectorAll('rect, circle, ellipse, polygon, path').length;
    if (primitiveCount >= 10) {
      crudeHeroSvgs.push({
        selector: cssPath(svg),
        width: Math.round(r.width),
        height: Math.round(r.height),
        primitiveCount,
        ariaLabel: ariaLabel.slice(0, 64),
      });
    }
  }
  if (crudeHeroSvgs.length > 0) {
    lintFindings.push({
      rule: 'crude-svg-hero-illustration',
      severity: 'info',
      count: crudeHeroSvgs.length,
      message: 'Detected ' + crudeHeroSvgs.length + ' large (>=260x220px) hero inline <svg> element(s) with >=10 primitives not marked as chart/diagram/logo; prefer real photography, WebGL2, or live Canvas telemetry over hand-drawn SVG product illustrations.',
      samples: crudeHeroSvgs.slice(0, 5),
    });
  }

  // 4j. Editorial-template detectors (advisory). These catch the second wave of
  // generated-page habits: eyebrow kickers, 01/02 section markers, the italic
  // accent word in a headline, monospace label saturation, the photo + left
  // headline + right card hero, and big numbers with no provenance.
  function collapsedText(el) {
    return String((el && (el.innerText || el.textContent)) || '').replace(/\\s+/g, ' ').trim();
  }
  function isAllCapsText(t) {
    const letters = String(t || '').replace(/[^A-Za-z]/g, '');
    return letters.length >= 2 && letters === letters.toUpperCase();
  }
  function letterSpacingEm(cs) {
    if (!cs.letterSpacing || cs.letterSpacing === 'normal') return 0;
    const px = parseFloat(cs.letterSpacing) || 0;
    const fsz = parseFloat(cs.fontSize) || 16;
    return px / fsz;
  }
  function hasOwnText(el) {
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }
  // Follow single-child wrappers down to the element that actually styles the text.
  function textStyleHost(el) {
    let cur = el;
    for (let i = 0; i < 3; i++) {
      if (hasOwnText(cur) || cur.children.length !== 1) break;
      cur = cur.children[0];
    }
    return cur;
  }
  function deepestMatches(list) {
    const set = new Set(list);
    return list.filter((el) => !list.some((other) => other !== el && el.contains(other) && set.has(other)));
  }

  // 4j-1. kicker-overuse
  function isKicker(el) {
    if (!el || el.nodeType !== 1) return false;
    if (/^(H1|H2|H3|IMG|SVG|PICTURE|VIDEO|CANVAS|BUTTON|INPUT|NAV|UL|OL)$/.test(el.tagName)) return false;
    if (!isVisible(el)) return false;
    const text = collapsedText(el);
    if (!text || text.length > 48) return false;
    const host = textStyleHost(el);
    const cs = getComputedStyle(host);
    const fsz = parseFloat(cs.fontSize) || 16;
    if (fsz > 14) return false;
    const caps = cs.textTransform === 'uppercase' || isAllCapsText(text);
    return caps && letterSpacingEm(cs) >= 0.06;
  }
  const kickerHeadings = [];
  let h2Total = 0;
  let h2WithKicker = 0;
  for (const h of document.querySelectorAll('h1, h2, h3')) {
    if (!isVisible(h)) continue;
    if (h.tagName === 'H2') h2Total++;
    const cands = [];
    if (h.previousElementSibling) cands.push(h.previousElementSibling);
    const parent = h.parentElement;
    if (parent && parent !== document.body) {
      const first = parent.firstElementChild;
      if (first && first !== h && (first.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)) cands.push(first);
      if (!h.previousElementSibling && parent.previousElementSibling) cands.push(parent.previousElementSibling);
    }
    const kicker = cands.find(isKicker);
    if (kicker) {
      if (h.tagName === 'H2') h2WithKicker++;
      kickerHeadings.push({ heading: cssPath(h), kicker: collapsedText(kicker).slice(0, 48) });
    }
  }
  if (kickerHeadings.length >= 3 || (h2Total >= 2 && h2WithKicker / h2Total >= 0.5)) {
    lintFindings.push({
      rule: 'kicker-overuse',
      severity: 'warn',
      count: kickerHeadings.length,
      h2Total,
      h2WithKicker,
      message: kickerHeadings.length + ' heading(s) carry a small uppercase letter-spaced eyebrow label; used on most sections it reads as a template, not a hierarchy.',
      samples: kickerHeadings.slice(0, 5).map((k) => k.kicker),
      headings: kickerHeadings.slice(0, 5).map((k) => k.heading),
    });
  }

  // 4j-2. numbered-section-markers
  const MARKER_RE = /^\\s*(0\\d|\\d{2})\\s*([·•.\\-—/|:])\\s*(\\S?)/;
  const MARKER_ONLY_RE = /^\\s*0\\d\\s*$/;
  const markerCands = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|OPTION|TIME|CODE|PRE|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) continue;
    const text = collapsedText(el);
    if (!text || text.length > 48) continue;
    let ok = MARKER_ONLY_RE.test(text);
    if (!ok) {
      const m = text.match(MARKER_RE);
      // Skip times (10:30), dates/ratios (24/7, 12/05) and decimals (12.5)
      ok = Boolean(m) && !/\\d/.test(m[3] || '');
    }
    if (ok && isVisible(el)) markerCands.push(el);
  }
  const markers = deepestMatches(markerCands);
  if (markers.length >= 3) {
    lintFindings.push({
      rule: 'numbered-section-markers',
      severity: 'warn',
      count: markers.length,
      message: markers.length + ' short \"01 ·\"-style section markers; numbering sections that are not a real sequence is a stock editorial device.',
      samples: markers.slice(0, 5).map((el) => collapsedText(el).slice(0, 48)),
    });
  }

  // 4j-3. italic-accent-headline
  const italicAccents = [];
  for (const h of document.querySelectorAll('h1, h2')) {
    if (!isVisible(h)) continue;
    const hcs = getComputedStyle(h);
    if (hcs.fontStyle !== 'normal') continue;
    for (const d of h.querySelectorAll('*')) {
      if (!collapsedText(d)) continue;
      const dcs = getComputedStyle(d);
      if (dcs.fontStyle === 'normal') continue;
      const colorDiff = dcs.color !== hcs.color;
      const familyDiff = dcs.fontFamily !== hcs.fontFamily;
      if (colorDiff || familyDiff) {
        italicAccents.push({
          selector: cssPath(h),
          heading: collapsedText(h).slice(0, 64),
          accent: collapsedText(d).slice(0, 32),
          colorDiffers: colorDiff,
          familyDiffers: familyDiff,
        });
        break;
      }
    }
  }
  if (italicAccents.length > 0) {
    lintFindings.push({
      rule: 'italic-accent-headline',
      severity: 'warn',
      count: italicAccents.length,
      message: 'Headline contains an italic word set in a different colour or family; the single italic accent word is a stock generated-headline formula.',
      samples: italicAccents.slice(0, 5),
    });
  }

  // 4j-4. mono-label-saturation
  const MONO_RE = /(mono|courier|menlo|consolas|sfmono|ui-monospace|monaco|fira code|source code|iosevka|inconsolata)/i;
  const monoLabels = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|CODE|PRE|KBD|SAMP|TEXTAREA|INPUT)$/.test(el.tagName)) continue;
    if (el.closest('code, pre, kbd, samp')) continue;
    if (!hasOwnText(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.top >= vh * 2 || r.bottom <= 0) continue;
    const cs = getComputedStyle(el);
    const primary = splitFontStack(cs.fontFamily)[0] || '';
    if (!MONO_RE.test(primary) && primary.toLowerCase() !== 'monospace') continue;
    const text = collapsedText(el);
    if (!text || text.length > 80) continue;
    if (cs.textTransform !== 'uppercase' && !isAllCapsText(text)) continue;
    if (!isVisible(el)) continue;
    monoLabels.push({ selector: cssPath(el), text: text.slice(0, 40), fontFamily: primary });
  }
  if (monoLabels.length > 12) {
    lintFindings.push({
      rule: 'mono-label-saturation',
      severity: 'warn',
      count: monoLabels.length,
      message: monoLabels.length + ' uppercase monospace labels in the first two viewports (> 12); mono caps everywhere is a \"technical\" costume rather than information.',
      samples: monoLabels.slice(0, 6),
    });
  }

  // 4j-5. default-split-hero
  const vpArea = vw * vh;
  function visibleAreaInFirstViewport(r) {
    const w = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    return w * h;
  }
  let heroH1 = null;
  for (const h of document.querySelectorAll('h1')) {
    if (!isVisible(h)) continue;
    const r = h.getBoundingClientRect();
    if (r.top < vh && r.bottom > 0) {
      heroH1 = h;
      break;
    }
  }
  if (heroH1) {
    const hr = heroH1.getBoundingClientRect();
    const h1CenterX = hr.left + hr.width / 2;
    if (h1CenterX < vw * 0.45) {
      let rightCard = null;
      let fullBleed = null;
      const rootBg = [document.documentElement, document.body].find((el) => el && getComputedStyle(el).backgroundImage !== 'none');
      if (rootBg) fullBleed = { selector: rootBg.tagName.toLowerCase(), kind: 'css-background', coverage: 1 };
      for (const el of document.querySelectorAll('body *')) {
        if (/^(SCRIPT|STYLE|NOSCRIPT|PATH|SOURCE)$/.test(el.tagName)) continue;
        const r = el.getBoundingClientRect();
        if (r.top >= vh || r.bottom <= 0 || r.width < 2 || r.height < 2) continue;
        const area = visibleAreaInFirstViewport(r);
        if (area < vpArea * 0.15) continue;
        if (!isVisible(el)) continue;
        const cs = getComputedStyle(el);
        const isMedia = /^(IMG|PICTURE|VIDEO|CANVAS)$/.test(el.tagName);
        if (!fullBleed && area >= vpArea * 0.7 && (isMedia || cs.backgroundImage !== 'none')) {
          fullBleed = { selector: cssPath(el), kind: isMedia ? el.tagName.toLowerCase() : 'css-background', coverage: Number((area / vpArea).toFixed(2)) };
          continue;
        }
        if (rightCard || isMedia || el.contains(heroH1)) continue;
        if (r.width >= vw * 0.9) continue;
        if (r.left + r.width / 2 <= vw * 0.55) continue;
        const bg = parseRgba(cs.backgroundColor);
        const hasBg = Boolean(bg && bg.a > 0.05);
        const hasBorder = ['Top', 'Right', 'Bottom', 'Left'].some((s) => (parseFloat(cs['border' + s + 'Width']) || 0) >= 1 && cs['border' + s + 'Style'] !== 'none' && (parseRgba(cs['border' + s + 'Color'])?.a || 0) > 0.04);
        const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
        if (hasBg || hasBorder || hasShadow) {
          rightCard = { selector: cssPath(el), areaRatio: Number((area / vpArea).toFixed(2)), centerXRatio: Number(((r.left + r.width / 2) / vw).toFixed(2)) };
        }
      }
      if (rightCard && fullBleed) {
        lintFindings.push({
          rule: 'default-split-hero',
          severity: 'warn',
          message: 'First viewport is a full-bleed background with the h1 on the left and a card on the right: the stock photo + left headline + right dashboard card hero.',
          h1: { selector: cssPath(heroH1), centerXRatio: Number((h1CenterX / vw).toFixed(2)) },
          card: rightCard,
          background: fullBleed,
        });
      }
    }
  }

  // 4j-6. unsourced-stat-row
  const METRIC_RE = /^[+\\-−±~]?\\d[\\d.,]*\\s?(%|x|×|k|K|M|B|ms|s|°C|°F|kW|W\\/m²|h)?$/;
  const PROVENANCE_RE = /source|according|based on|\\*|†/i;
  const metricCands = [];
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|PATH|OPTION|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) continue;
    const text = collapsedText(el);
    if (!text || text.length > 16 || !METRIC_RE.test(text)) continue;
    const host = textStyleHost(el);
    if ((parseFloat(getComputedStyle(host).fontSize) || 16) < 22) continue;
    if (!isVisible(el)) continue;
    metricCands.push(el);
  }
  const metrics = deepestMatches(metricCands);
  const metricGroups = [];
  const usedMetrics = new Set();
  for (const el of metrics) {
    if (usedMetrics.has(el)) continue;
    const top = el.getBoundingClientRect().top;
    const group = metrics.filter((o) => !usedMetrics.has(o) && (o.parentElement === el.parentElement || Math.abs(o.getBoundingClientRect().top - top) <= 8));
    if (group.length >= 3) {
      group.forEach((o) => usedMetrics.add(o));
      metricGroups.push(group);
    }
  }
  function commonAncestor(list) {
    let anc = list[0].parentElement;
    while (anc && !list.every((el) => anc.contains(el))) anc = anc.parentElement;
    return anc || document.body;
  }
  function hasProvenance(scope) {
    if (!scope) return false;
    if (scope.querySelector('a[href], sup, cite')) return true;
    return PROVENANCE_RE.test(collapsedText(scope));
  }
  const unsourcedRows = [];
  for (const group of metricGroups) {
    const anc = commonAncestor(group);
    if (hasProvenance(anc) || hasProvenance(anc.nextElementSibling)) continue;
    unsourcedRows.push({ container: cssPath(anc), count: group.length, values: group.slice(0, 6).map((el) => collapsedText(el)) });
  }
  if (unsourcedRows.length > 0) {
    lintFindings.push({
      rule: 'unsourced-stat-row',
      severity: 'warn',
      count: unsourcedRows.length,
      message: 'Row of 3+ large bare metrics with no link, citation, footnote or source line nearby: numbers without provenance.',
      samples: unsourcedRows.slice(0, 4),
    });
  }

  return {
    viewport: { width: vw, height: vh, scrollWidth: scrollW, scrollHeight: Math.max(docEl.scrollHeight, document.body ? document.body.scrollHeight : 0) },
    brokenImages,
    emptyCanvases,
    typography: {
      loadedFonts: loadedFontsList,
      failedFonts: Array.from(failedFamiliesSet).sort(),
      fontFaceCount,
      heroHeadings,
      fallbackDetected: fallbackHeadings.length > 0,
      fallbackHeadings,
    },
    webgl: {
      canvasCount: webglCanvases.length,
      blankCount: webglCanvases.filter((c) => c.blank).length,
      errorCount: webglCanvases.filter((c) => c.erroring).length,
      hasBlankOrError: webglCanvases.some((c) => c.blank || c.erroring),
      canvases: webglCanvases,
    },
    geometry: {
      horizontalOverflow: {
        hasOverflow: overflowPx > 1,
        overflowPx,
        scrollWidth: scrollW,
        innerWidth: effectiveW,
        offenders: overflowOffenders,
      },
      clippedControls: clippedControls.slice(0, 20),
      overlappingPairs,
      occludedTargets: occludedTargets.slice(0, 20),
      smallTouchTargets: smallTouchTargets.slice(0, 20),
    },
    contrast: {
      failures: contrastFailures.slice(0, 25),
      microFonts: microFonts.slice(0, 20),
      tightLineHeights: tightLineHeights.slice(0, 15),
      overlongParagraphs: overlongParagraphs.slice(0, 15),
    },
    lint: {
      findings: lintFindings,
      bodyBoldRatio: Number(boldRatio.toFixed(3)),
    },
  };
})()`;
}

/**
 * In-page ship-readiness probe: document metadata, image attributes, LCP,
 * resource timing and @font-face font-display coverage.
 */
const SHIP_PROBE_EXPRESSION = `(async () => {
  const meta = (sel) => {
    const el = document.querySelector(sel);
    return el ? (el.getAttribute('content') || '').trim() : null;
  };
  const titleEl = document.querySelector('title');
  const title = titleEl ? (titleEl.textContent || '').replace(/\\s+/g, ' ').trim() : null;

  const iconLinks = Array.from(document.querySelectorAll('link[rel]')).filter((l) => {
    const rel = (l.getAttribute('rel') || '').toLowerCase().split(/\\s+/);
    return rel.includes('icon') || rel.includes('apple-touch-icon');
  });

  const imgs = Array.from(document.querySelectorAll('img'));
  const missingAlt = [];
  const missingDims = [];
  for (const img of imgs) {
    const src = (img.currentSrc || img.getAttribute('src') || '').slice(0, 120);
    if (!img.hasAttribute('alt')) missingAlt.push(src || '(no src)');
    const hasAttrs = img.hasAttribute('width') && img.hasAttribute('height');
    const ar = getComputedStyle(img).aspectRatio || 'auto';
    if (!hasAttrs && ar === 'auto') missingDims.push(src || '(no src)');
  }

  let lcpMs = null;
  let lcpElement = null;
  try {
    lcpMs = await new Promise((resolve) => {
      let last = null;
      const po = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        if (entries.length) last = entries[entries.length - 1];
      });
      po.observe({ type: 'largest-contentful-paint', buffered: true });
      setTimeout(() => {
        try { po.disconnect(); } catch {}
        if (last) {
          lcpElement = last.element ? (last.element.tagName || '').toLowerCase() : null;
          resolve(Math.round(last.renderTime || last.startTime || 0));
        } else {
          resolve(null);
        }
      }, 250);
    });
  } catch {
    lcpMs = null;
  }

  const resources = performance.getEntriesByType('resource').map((e) => ({
    url: e.name,
    initiatorType: e.initiatorType,
    transferSize: e.transferSize || 0,
    encodedBodySize: e.encodedBodySize || 0,
  }));
  const nav = performance.getEntriesByType('navigation')[0];
  const documentEntry = nav ? { url: nav.name, transferSize: nav.transferSize || 0, encodedBodySize: nav.encodedBodySize || 0 } : null;

  const fontFacesMissingDisplay = [];
  let fontFaceRules = 0;
  let uncheckedSheets = 0;
  const walkRules = (rules) => {
    for (const rule of rules) {
      if (typeof CSSFontFaceRule !== 'undefined' && rule instanceof CSSFontFaceRule) {
        fontFaceRules++;
        const display = rule.style.getPropertyValue('font-display');
        if (!display) {
          fontFacesMissingDisplay.push((rule.style.getPropertyValue('font-family') || '').replace(/["']/g, '').trim() || '(unnamed)');
        }
      } else if (rule.cssRules) {
        walkRules(rule.cssRules);
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    let rules = null;
    try {
      rules = sheet.cssRules;
    } catch {
      uncheckedSheets++;
      continue;
    }
    if (rules) walkRules(rules);
  }

  return {
    title,
    description: meta('meta[name="description" i]'),
    og: {
      title: meta('meta[property="og:title"]'),
      description: meta('meta[property="og:description"]'),
      image: meta('meta[property="og:image"]'),
    },
    twitterCard: meta('meta[name="twitter:card"]') || meta('meta[property="twitter:card"]'),
    iconCount: iconLinks.length,
    lang: (document.documentElement.getAttribute('lang') || '').trim(),
    h1Count: document.querySelectorAll('h1').length,
    imgCount: imgs.length,
    missingAlt,
    missingDims,
    lcpMs,
    lcpElement,
    resources,
    documentEntry,
    fontFaceRules,
    fontFacesMissingDisplay,
    uncheckedSheets,
  };
})()`;

const SHIP_LIMITS = {
  titleMin: 10,
  titleMax: 70,
  descriptionMin: 50,
  heavyImageBytes: 400 * 1024,
  legacyImageBytes: 150 * 1024,
  pageWeightBytes: 2.5 * 1024 * 1024,
  lcpMs: 2500,
};

function guessImageFormat(url, mimeType) {
  const mt = String(mimeType || '').toLowerCase();
  if (mt.startsWith('image/')) return mt.slice(6).replace('svg+xml', 'svg').replace('jpeg', 'jpg');
  try {
    const ext = path.extname(new URL(url).pathname).toLowerCase().replace('.', '');
    return ext === 'jpeg' ? 'jpg' : ext || 'unknown';
  } catch {
    return 'unknown';
  }
}

function isImageResource(r) {
  if (r.type === 'Image') return true;
  if (String(r.mimeType || '').toLowerCase().startsWith('image/')) return true;
  if (r.initiatorType === 'img' || r.initiatorType === 'image') return true;
  return /\.(png|jpe?g|gif|webp|avif|svg|bmp|tiff?)(\?|#|$)/i.test(r.url || '');
}

function diskSizeForUrl(url, localServe) {
  try {
    const u = new URL(url);
    let filePath = null;
    if (u.protocol === 'file:') {
      filePath = decodeURIComponent(u.pathname);
    } else if (localServe && u.origin === localServe.origin) {
      filePath = path.join(localServe.root, decodeURIComponent(u.pathname));
    }
    if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return fs.statSync(filePath).size;
    }
  } catch {
    // ignore
  }
  return 0;
}

/**
 * Merge CDP network sizes, Performance resource timing and on-disk sizes into
 * one resource list, then evaluate every ship check.
 */
function computeShipReport(probe, netResources, localServe, documentUrl) {
  const byUrl = new Map();
  const add = (url, info) => {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) return;
    const prev = byUrl.get(url) || { url, bytes: 0 };
    byUrl.set(url, { ...prev, ...info, bytes: Math.max(prev.bytes || 0, info.bytes || 0) });
  };
  for (const r of netResources.values()) {
    add(r.url, { bytes: r.bytes || 0, type: r.type, mimeType: r.mimeType, source: 'cdp' });
  }
  if (probe) {
    if (probe.documentEntry) {
      add(probe.documentEntry.url, { bytes: probe.documentEntry.transferSize || probe.documentEntry.encodedBodySize, type: 'Document' });
    }
    for (const r of probe.resources || []) {
      const existing = byUrl.get(r.url);
      add(r.url, { bytes: r.transferSize || r.encodedBodySize, initiatorType: r.initiatorType, ...(existing ? {} : { source: 'resource-timing' }) });
    }
  }
  if (documentUrl && !byUrl.has(documentUrl)) add(documentUrl, { bytes: 0, type: 'Document' });
  for (const r of byUrl.values()) {
    if (!r.bytes) {
      const disk = diskSizeForUrl(r.url, localServe);
      if (disk > 0) {
        r.bytes = disk;
        r.source = 'disk';
      }
    }
  }

  const resources = Array.from(byUrl.values());
  const pageBytes = resources.reduce((acc, r) => acc + (r.bytes || 0), 0);
  const images = resources.filter(isImageResource).map((r) => ({
    url: r.url,
    bytes: r.bytes || 0,
    format: guessImageFormat(r.url, r.mimeType),
  }));
  const heavyImages = images.filter((i) => i.bytes > SHIP_LIMITS.heavyImageBytes);
  const legacyImages = images.filter(
    (i) => i.bytes > SHIP_LIMITS.legacyImageBytes && !['webp', 'avif', 'svg'].includes(i.format),
  );

  const p = probe || {};
  const titleLen = p.title ? p.title.length : 0;
  const descLen = p.description ? p.description.length : 0;
  const ogMissing = ['title', 'description', 'image'].filter((k) => !(p.og && p.og[k]));
  const kb = (b) => Math.round(b / 1024);

  const checks = {
    'missing-title': { failed: !p.title, value: p.title || null },
    'title-length': {
      failed: Boolean(p.title) && (titleLen < SHIP_LIMITS.titleMin || titleLen > SHIP_LIMITS.titleMax),
      length: titleLen,
      range: [SHIP_LIMITS.titleMin, SHIP_LIMITS.titleMax],
    },
    'missing-description': { failed: descLen < SHIP_LIMITS.descriptionMin, length: descLen, min: SHIP_LIMITS.descriptionMin },
    'missing-og': { failed: ogMissing.length > 0, missing: ogMissing.map((k) => `og:${k}`) },
    'missing-twitter-card': { failed: !p.twitterCard, value: p.twitterCard || null },
    'missing-favicon': { failed: !p.iconCount, iconLinks: p.iconCount || 0 },
    'missing-lang': { failed: !p.lang, value: p.lang || '' },
    'h1-count': { failed: p.h1Count !== 1, count: p.h1Count ?? 0 },
    'img-missing-alt': { failed: (p.missingAlt || []).length > 0, count: (p.missingAlt || []).length, samples: (p.missingAlt || []).slice(0, 5) },
    'img-missing-dimensions': {
      failed: (p.missingDims || []).length > 0,
      count: (p.missingDims || []).length,
      samples: (p.missingDims || []).slice(0, 5),
    },
    'heavy-image': {
      failed: heavyImages.length > 0,
      thresholdKB: kb(SHIP_LIMITS.heavyImageBytes),
      images: heavyImages.slice(0, 5).map((i) => ({ url: i.url, kb: kb(i.bytes), format: i.format })),
    },
    'legacy-image-format': {
      failed: legacyImages.length > 0,
      thresholdKB: kb(SHIP_LIMITS.legacyImageBytes),
      images: legacyImages.slice(0, 5).map((i) => ({ url: i.url, kb: kb(i.bytes), format: i.format })),
    },
    'page-weight': {
      failed: pageBytes > SHIP_LIMITS.pageWeightBytes,
      totalKB: kb(pageBytes),
      thresholdKB: kb(SHIP_LIMITS.pageWeightBytes),
      resourceCount: resources.length,
    },
    lcp: {
      failed: typeof p.lcpMs === 'number' && p.lcpMs > SHIP_LIMITS.lcpMs,
      ms: typeof p.lcpMs === 'number' ? p.lcpMs : null,
      element: p.lcpElement || null,
      thresholdMs: SHIP_LIMITS.lcpMs,
      note: 'Measured on a local, uncached-but-nearby load; real-network LCP will be higher.',
    },
    'font-display': {
      failed: (p.fontFacesMissingDisplay || []).length > 0,
      fontFaceRules: p.fontFaceRules || 0,
      missing: Array.from(new Set(p.fontFacesMissingDisplay || [])).slice(0, 8),
      uncheckedSheets: p.uncheckedSheets || 0,
    },
  };
  const findings = Object.keys(checks).filter((k) => checks[k].failed);
  return {
    ok: findings.length === 0,
    findings,
    checks,
    pageWeightKB: kb(pageBytes),
    lcpMs: checks.lcp.ms,
  };
}

const STRESS_PROBE_EXPRESSION = `(() => {
  const LONG_HEADING = 'SupercalifragilisticexpialidociousArchitecturePipeline — 超长无断行多语言标题压力测试2026';
  const LONG_BTN = 'SynchronizeAllProductionDeployments立即同步确认';
  const LONG_CARD = 'UnbrokenIdentifierToken_0x9F8E7D6C5B4A3210_跨语种混合超长卡片内容溢出与折行边界测试项';

  let mutated = 0;
  const targets = document.querySelectorAll('h1, h2, h3, button, a[href], [role="button"], .card-title, th');
  for (const el of targets) {
    if (el.closest('script, style, svg')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    // Mutate only leaf or single-text-node elements to avoid destroying icons/inputs
    const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.nodeValue.trim().length > 0);
    if (textNodes.length === 0) continue;
    const tag = el.tagName;
    if (tag === 'H1' || tag === 'H2' || tag === 'H3') {
      textNodes[0].nodeValue = LONG_HEADING;
    } else if (tag === 'BUTTON' || tag === 'A' || el.getAttribute('role') === 'button') {
      textNodes[0].nodeValue = LONG_BTN;
    } else {
      textNodes[0].nodeValue = LONG_CARD;
    }
    mutated++;
    if (mutated >= 24) break;
  }

  // Force synchronous reflow
  void document.body.offsetHeight;
  const vw = window.innerWidth;
  const scrollW = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
  const overflowPx = Math.max(0, Math.round(scrollW - vw));

  const clippedText = [];
  for (const el of document.querySelectorAll('h1, h2, h3, button, a[href], [role="button"], th')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (el.scrollWidth > el.clientWidth + 4 && cs.textOverflow !== 'ellipsis') {
      clippedText.push({
        tag: el.tagName.toLowerCase(),
        id: el.id || '',
        clientWidth: Math.round(el.clientWidth),
        scrollWidth: Math.round(el.scrollWidth),
      });
    }
    if (clippedText.length >= 15) break;
  }

  // Re-check interactive overlaps after stress mutation
  const interactives = [];
  for (const el of document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, [role="button"]')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue;
    const r = el.getBoundingClientRect();
    if (r.width > 1 && r.height > 1) interactives.push({ el, rect: r });
  }
  const overlaps = [];
  for (let i = 0; i < Math.min(interactives.length, 100); i++) {
    for (let j = i + 1; j < Math.min(interactives.length, 100); j++) {
      const a = interactives[i], b = interactives[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const iw = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const ih = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (iw > 2 && ih > 2) {
        const minArea = Math.min(a.rect.width * a.rect.height, b.rect.width * b.rect.height);
        if (minArea > 0 && (iw * ih) / minArea > 0.05) {
          overlaps.push({ aTag: a.el.tagName.toLowerCase(), bTag: b.el.tagName.toLowerCase(), overlapW: Math.round(iw), overlapH: Math.round(ih) });
          if (overlaps.length >= 15) break;
        }
      }
    }
    if (overlaps.length >= 15) break;
  }

  return {
    mutatedElements: mutated,
    horizontalOverflow: overflowPx > 1,
    overflowPx,
    clippedText,
    overlaps,
  };
})()`;

async function runStitchMode(opts) {
  const inputs = opts.stitch.map((imgPath, idx) => {
    const abs = path.resolve(imgPath);
    if (!fs.existsSync(abs)) {
      throw new Error(`Stitch input image does not exist: ${imgPath}`);
    }
    return {
      path: abs,
      label: opts.labels[idx] || path.basename(abs, path.extname(abs)),
    };
  });

  const outPath = opts.out.toLowerCase().endsWith('.png')
    ? path.resolve(opts.out)
    : path.resolve(opts.out, 'stitched.png');

  if (opts.dryRun) {
    const chrome = findChromeBinary();
    console.log(
      JSON.stringify(
        {
          mode: 'stitch',
          dryRun: true,
          chromeBinary: chrome,
          inputs: inputs.map((i) => ({ path: i.path, label: i.label })),
          output: outPath,
        },
        null,
        2,
      ),
    );
    return 0;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const browser = await launchChrome();
  try {
    const buf = await stitchImagesPng(browser.cdp, inputs, {
      columns: inputs.length,
    });
    fs.writeFileSync(outPath, buf);
    console.log(`Stitched ${inputs.length} image(s) -> ${outPath}`);
    return 0;
  } finally {
    await browser.close();
  }
}

async function captureTargetViewport({
  browser,
  targetUrl,
  targetLabel,
  targetSlug,
  stateTag,
  viewport,
  outDir,
  opts,
  parsedSteps,
  parsedMarks,
  localServe = null,
}) {
  const page = await browser.cdp.createPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const requestUrls = new Map();
  const warnings = [];
  // Initial-load resource sizes for the ship report (frozen once ship is computed)
  const netResources = new Map();
  let trackNetwork = true;

  page.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') {
      const msg = (p.args || [])
        .map((a) => a.value ?? a.description ?? a.type)
        .join(' ')
        .slice(0, 300);
      consoleErrors.push(msg || 'console.error');
    }
  });

  page.on('Runtime.exceptionThrown', (p) => {
    const details = p.exceptionDetails || {};
    const text = details.exception?.description || details.text || 'Uncaught page exception';
    pageErrors.push(String(text).slice(0, 300));
  });

  page.on('Network.requestWillBeSent', (p) => {
    if (p.requestId && p.request?.url) {
      requestUrls.set(p.requestId, p.request.url);
      if (trackNetwork && !netResources.has(p.requestId)) {
        netResources.set(p.requestId, { url: p.request.url, type: p.type || null, mimeType: null, bytes: 0 });
      }
    }
  });

  page.on('Network.loadingFinished', (p) => {
    if (!trackNetwork) return;
    const r = netResources.get(p.requestId);
    if (r) r.bytes = Math.max(r.bytes || 0, Number(p.encodedDataLength) || 0);
  });

  page.on('Network.responseReceived', (p) => {
    if (trackNetwork && netResources.has(p.requestId)) {
      const r = netResources.get(p.requestId);
      r.mimeType = p.response?.mimeType || r.mimeType;
      r.type = p.type || r.type;
      if (p.response?.url) r.url = p.response.url;
    }
    if (p.response && p.response.status >= 400) {
      const respUrl = p.response.url || '';
      try {
        const u = new URL(respUrl);
        if (u.pathname === '/favicon.ico' && p.response.status === 404) return;
      } catch {
        // ignore URL parse error
      }
      failedRequests.push({
        url: respUrl,
        status: p.response.status,
        statusText: p.response.statusText || '',
      });
    }
  });

  page.on('Network.loadingFailed', (p) => {
    if (p.canceled) return;
    const url = requestUrls.get(p.requestId) || '(unknown)';
    if (url.startsWith('data:')) return;
    failedRequests.push({
      url,
      status: 0,
      errorText: p.errorText || 'net::ERR_FAILED',
    });
  });

  try {
    await page.setViewport(viewport.width, viewport.height, viewport.dpr, viewport.isMobile);
    await page.navigate(targetUrl);

    const prefix = stateTag ? `${targetSlug}--${stateTag}--${viewport.name}` : `${targetSlug}--${viewport.name}`;
    const screenshots = [];
    const stepOutputs = [];
    let framesSheetPath = null;

    // Run audit before marks/stress mutations (unless --thumb)
    let domAudit = null;
    if (!opts.thumb) {
      domAudit = await page.evaluate(buildDomAuditExpression(viewport));
    }

    // Ship-readiness report from the initial load (before steps/stress mutate the page)
    let ship = null;
    try {
      const shipProbe = await page.evaluate(SHIP_PROBE_EXPRESSION);
      ship = computeShipReport(shipProbe, netResources, localServe, targetUrl);
    } catch (err) {
      warnings.push(`Ship probe failed: ${err.message}`);
    }
    trackNetwork = false;

    // Apply optional --mark overlays before primary screenshot, then remove cleanly
    let markResults = null;
    if (parsedMarks.length > 0) {
      markResults = await applyMarks(page, parsedMarks);
    }

    const shotFile = path.join(outDir, `${prefix}.png`);
    const metaOut = {};
    let shotBuf;

    if (opts.selector) {
      const selRect = await page.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(opts.selector)});
        if (!el) return null;
        el.scrollIntoView({ behavior: 'instant', block: 'center' });
        const r = el.getBoundingClientRect();
        return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
      })()`);
      if (!selRect || selRect.width < 1 || selRect.height < 1) {
        warnings.push(`--selector "${opts.selector}" not found or zero-sized; fell back to viewport capture.`);
        shotBuf = await page.screenshot({ fullPage: opts.full, metaOut });
      } else {
        shotBuf = await page.screenshot({ clip: selRect });
      }
    } else {
      shotBuf = await page.screenshot({ fullPage: opts.full, metaOut });
    }

    if (metaOut.capped) {
      warnings.push(
        `Full-page screenshot height capped from ${metaOut.originalHeight}px to ${metaOut.capturedHeight}px (possible infinite scroll or runaway height).`,
      );
    }

    fs.writeFileSync(shotFile, shotBuf);
    screenshots.push({ label: `${targetLabel} (${viewport.name})`, path: shotFile });

    if (parsedMarks.length > 0) {
      await removeMarks(page);
    }

    // Execute --steps (and capture timed --frames if requested)
    if (parsedSteps.length > 0) {
      for (const step of parsedSteps) {
        const stepFrames = [];
        for (const cmd of step.commands) {
          await executeStepCommand(page, cmd);
        }
        if (opts.frames > 0) {
          for (let f = 0; f < opts.frames; f++) {
            const tMs = f * opts.interval;
            const fBuf = await page.screenshot();
            stepFrames.push({
              label: `${step.label} · #${f + 1}`,
              subtitle: `t+${tMs}ms`,
              buffer: fBuf,
            });
            if (f + 1 < opts.frames) {
              await new Promise((r) => setTimeout(r, opts.interval));
            }
          }
          const sheetFile = path.join(outDir, `${prefix}--${step.slug}-frames.png`);
          const sheetBuf = await stitchImagesPng(browser.cdp, stepFrames, {
            columns: Math.min(4, stepFrames.length),
            maxCellWidth: 640,
            maxCellHeight: 640,
            title: `${targetLabel} (${viewport.name}) · ${step.label}`,
          });
          fs.writeFileSync(sheetFile, sheetBuf);
          framesSheetPath = sheetFile;
          stepOutputs.push({ label: step.label, framesSheet: sheetFile, frameCount: stepFrames.length });
        } else {
          await new Promise((r) => setTimeout(r, 150));
          const stepShot = path.join(outDir, `${prefix}--${step.slug}.png`);
          const sBuf = await page.screenshot({ fullPage: opts.full });
          fs.writeFileSync(stepShot, sBuf);
          stepOutputs.push({ label: step.label, screenshot: stepShot });
        }
      }
    } else if (opts.frames > 0) {
      // Timed frames without steps
      const frames = [];
      for (let f = 0; f < opts.frames; f++) {
        const tMs = f * opts.interval;
        const fBuf = await page.screenshot();
        frames.push({
          label: `Frame #${f + 1}`,
          subtitle: `t+${tMs}ms`,
          buffer: fBuf,
        });
        if (f + 1 < opts.frames) {
          await new Promise((r) => setTimeout(r, opts.interval));
        }
      }
      const sheetFile = path.join(outDir, `${prefix}--frames.png`);
      const sheetBuf = await stitchImagesPng(browser.cdp, frames, {
        columns: Math.min(4, frames.length),
        maxCellWidth: 640,
        maxCellHeight: 640,
        title: `${targetLabel} (${viewport.name}) · Frames`,
      });
      fs.writeFileSync(sheetFile, sheetBuf);
      framesSheetPath = sheetFile;
    }

    // Optional --stress-probe in a fresh navigation pass (non-destructive)
    let stressFindings = null;
    if (opts.stressProbe) {
      await page.navigate(targetUrl);
      stressFindings = await page.evaluate(STRESS_PROBE_EXPRESSION);
      const stressShot = path.join(outDir, `${prefix}--stress.png`);
      const stressBuf = await page.screenshot();
      fs.writeFileSync(stressShot, stressBuf);
      stressFindings.screenshot = stressShot;
    }

    const issues = {
      consoleErrors,
      pageErrors,
      failedRequests,
      brokenImages: domAudit ? domAudit.brokenImages : [],
      emptyCanvases: domAudit ? domAudit.emptyCanvases : [],
    };

    const geometry = domAudit ? domAudit.geometry : null;
    const contrast = domAudit ? domAudit.contrast : null;
    const lint = domAudit ? domAudit.lint : null;
    const typography = domAudit ? domAudit.typography : null;
    const webgl = domAudit ? domAudit.webgl : null;

    const criticalCount =
      issues.consoleErrors.length +
      issues.pageErrors.length +
      issues.failedRequests.length +
      issues.brokenImages.length +
      (geometry?.horizontalOverflow?.hasOverflow ? 1 : 0) +
      (geometry?.overlappingPairs?.length || 0) +
      (geometry?.occludedTargets?.length || 0) +
      (contrast?.failures?.length || 0);

    const lintCount = lint ? lint.findings.length : 0;
    const shipFindingCount = ship ? ship.findings.length : 0;
    const shipBlocking = Boolean(opts.ship) && shipFindingCount > 0;

    return {
      target: targetLabel,
      url: targetUrl,
      state: stateTag || null,
      viewport,
      screenshot: shotFile,
      screenshots,
      steps: stepOutputs,
      framesSheet: framesSheetPath,
      marks: markResults,
      warnings,
      issues,
      typography,
      webgl,
      geometry,
      contrast,
      lint,
      ship,
      stressFindings,
      summary: {
        passed: criticalCount === 0 && !shipBlocking,
        criticalCount,
        lintCount,
        shipFindingCount,
        shipBlocking,
      },
    };
  } finally {
    await page.close();
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  // Standalone --stitch mode
  if (opts.stitch.length > 0) {
    const code = await runStitchMode(opts);
    process.exit(code);
  }

  if (opts.targets.length === 0) {
    throw new Error('No targets specified. Pass one or more HTML files, directories, URLs, or --stitch paths.');
  }

  const targets = resolveTargets(opts.targets);
  const explicitRoot = resolveExplicitRoot(opts.root);
  const rootWarnings = [];
  const parsedSteps = opts.steps.map((s, i) => parseStepString(s, i));
  const parsedMarks = parseMarkSpec(opts.mark);
  const outDir = path.resolve(opts.out);

  for (const t of targets) {
    if (t.type === 'file') {
      t.serveRoot = resolveServeRootForFile(t.filePath, explicitRoot, rootWarnings);
    }
  }

  if (opts.dryRun) {
    const chrome = findChromeBinary();
    const stateList = opts.param && opts.states.length > 0 ? opts.states : [null];
    console.log(
      JSON.stringify(
        {
          mode: 'inspect',
          dryRun: true,
          chromeBinary: chrome,
          outDir,
          rootDir: explicitRoot,
          rootWarnings,
          targets: targets.map((t) => ({
            type: t.type,
            label: t.label,
            input: t.input,
            ...(t.serveRoot ? { serveRoot: t.serveRoot } : {}),
          })),
          viewports: opts.viewports,
          states: opts.param ? { param: opts.param, values: opts.states } : null,
          steps: parsedSteps,
          frames: opts.frames,
          intervalMs: opts.interval,
          marks: parsedMarks,
          fullPage: opts.full,
          selector: opts.selector,
          thumb: opts.thumb,
          stressProbe: opts.stressProbe,
          strict: opts.strict,
          ship: opts.ship,
          autoSheet: targets.length >= 2,
          plannedCaptures: targets.length * opts.viewports.length * stateList.length,
        },
        null,
        2,
      ),
    );
    process.exit(0);
  }

  fs.mkdirSync(outDir, { recursive: true });

  // Start static servers for local file targets (grouped by resolved serve root)
  const servers = new Map();
  const getServerForTarget = async (target) => {
    const root = target.serveRoot || resolveServeRootForFile(target.filePath, explicitRoot);
    if (!servers.has(root)) {
      servers.set(root, await startLocalStaticServer(root));
    }
    return servers.get(root);
  };

  let browser = null;
  try {
    for (const t of targets) {
      if (t.type === 'file') {
        const srv = await getServerForTarget(t);
        t.url = srv.urlFor(t.filePath);
        t.localServe = { origin: srv.origin, root: srv.rootDir };
      }
    }

    browser = await launchChrome();
    const results = [];
    const sheetCandidates = [];

    const stateValues = opts.param && opts.states.length > 0 ? opts.states : [null];

    for (const target of targets) {
      for (const stateVal of stateValues) {
        const runUrl =
          stateVal !== null && opts.param ? withQueryParam(target.url, opts.param, stateVal) : target.url;
        const stateTag = stateVal !== null ? slugify(`${opts.param}-${stateVal}`) : '';

        for (const vp of opts.viewports) {
          const res = await captureTargetViewport({
            browser,
            targetUrl: runUrl,
            targetLabel: target.label,
            targetSlug: target.slug,
            stateTag,
            viewport: vp,
            outDir,
            opts,
            parsedSteps,
            parsedMarks,
            localServe: target.localServe || null,
          });
          results.push(res);

          // Collect primary viewport shot per target for auto multi-target sheet
          if (stateVal === stateValues[0] && vp.name === opts.viewports[0].name) {
            sheetCandidates.push({
              label: target.label,
              subtitle: `${vp.width}x${vp.height}`,
              path: res.screenshot,
            });
          }
        }
      }
    }

    // Auto-stitch side-by-side sheet.png when >= 2 targets are inspected
    let sheetPath = null;
    if (targets.length >= 2 && sheetCandidates.length >= 2) {
      sheetPath = path.join(outDir, 'sheet.png');
      const sheetBuf = await stitchImagesPng(browser.cdp, sheetCandidates, {
        columns: Math.min(4, sheetCandidates.length),
        title: `Forma UI Comparison Sheet (${opts.viewports[0].name})`,
      });
      fs.writeFileSync(sheetPath, sheetBuf);
    }

    const totalCritical = results.reduce((acc, r) => acc + r.summary.criticalCount, 0);
    const totalLint = results.reduce((acc, r) => acc + r.summary.lintCount, 0);
    const totalShip = results.reduce((acc, r) => acc + (r.summary.shipFindingCount || 0), 0);
    const shipBlocking = opts.ship && totalShip > 0;

    const report = {
      generatedAt: new Date().toISOString(),
      chromeBinary: browser.binary,
      outDir,
      rootDir: explicitRoot,
      rootWarnings,
      sheetPath,
      totals: {
        captures: results.length,
        criticalIssues: totalCritical,
        lintWarnings: totalLint,
        shipFindings: totalShip,
        shipMode: opts.ship,
        passed: totalCritical === 0 && !shipBlocking,
      },
      captures: results,
      results,
    };

    const reportPath = path.join(outDir, 'report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    // Concise human/agent-readable stdout summary
    console.log(`Forma UI Inspection Report -> ${reportPath}`);
    if (sheetPath) console.log(`Multi-target comparison sheet -> ${sheetPath}`);
    for (const r of results) {
      const tag = r.state ? `${r.target}[${r.state}]` : r.target;
      const parts = [
        `consoleErr=${r.issues.consoleErrors.length}`,
        `pageErr=${r.issues.pageErrors.length}`,
        `httpFail=${r.issues.failedRequests.length}`,
        `brokenImg=${r.issues.brokenImages.length}`,
      ];
      if (r.geometry) {
        parts.push(`overflow=${r.geometry.horizontalOverflow.hasOverflow ? r.geometry.horizontalOverflow.overflowPx + 'px' : '0'}`);
        parts.push(`overlap=${r.geometry.overlappingPairs.length}`);
        parts.push(`occluded=${r.geometry.occludedTargets.length}`);
        if (r.viewport.isMobile) parts.push(`smallTouch=${r.geometry.smallTouchTargets.length}`);
      }
      if (r.contrast) {
        parts.push(`contrastFail=${r.contrast.failures.length}`);
        parts.push(`microFont=${r.contrast.microFonts.length}`);
      }
      if (r.typography) {
        const fonts = r.typography.loadedFonts.length > 0 ? r.typography.loadedFonts.join(',') : 'system';
        parts.push(`fonts=[${fonts}]`);
      }
      if (r.webgl && r.webgl.canvasCount > 0) {
        parts.push(`webgl=${r.webgl.canvasCount}(err=${r.webgl.errorCount},blank=${r.webgl.blankCount})`);
      }
      if (r.lint) {
        const rules = r.lint.findings.map((f) => f.rule).join(',') || 'none';
        parts.push(`lint=[${rules}]`);
      }
      if (r.ship) {
        parts.push(`ship=[${r.ship.ok ? 'ok' : r.ship.findings.join(',')}]`);
      }
      if (r.stressFindings) {
        parts.push(
          `stress(overflow=${r.stressFindings.overflowPx}px,clipped=${r.stressFindings.clippedText.length},overlap=${r.stressFindings.overlaps.length})`,
        );
      }
      const status = r.summary.passed ? 'PASS' : 'FAIL';
      console.log(`  [${status}] ${tag} (${r.viewport.name} ${r.viewport.width}x${r.viewport.height}): ${parts.join(' | ')}`);
      if (r.warnings.length > 0) {
        for (const w of r.warnings) console.log(`    WARN: ${w}`);
      }
    }

    if (opts.strict && totalCritical > 0) {
      process.exitCode = 2;
    }
    if (shipBlocking) {
      process.exitCode = 2;
    }
  } finally {
    if (browser) await browser.close();
    for (const srv of servers.values()) {
      await srv.close();
    }
  }
}

main().catch((err) => {
  console.error(`inspect_page error: ${err.message}`);
  process.exit(1);
});
