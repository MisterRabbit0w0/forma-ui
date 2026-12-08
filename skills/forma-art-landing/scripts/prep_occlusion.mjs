#!/usr/bin/env node
/**
 * prep_occlusion.mjs — Zero-dependency alpha-matting & optical plate prep CLI
 * for Forma Art Landing's Dual-Plane Product-in-Material architecture.
 *
 * Converts studio white-backdrop (white-key) or pure black-backdrop (black-key)
 * plates into crisp, edge-feathered RGBA transparent PNG overlays using headless
 * Chrome <canvas> over Node 22+ native WebSocket CDP, with optional color
 * decontamination and optical air-zone analysis.
 *
 * Zero npm dependencies; strictly self-contained inside skills/forma-art-landing/.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const MIME_MAP = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
};

const activeCleanups = new Set();
let signalHandlersInstalled = false;

function installGlobalCleanup() {
  if (signalHandlersInstalled) return;
  signalHandlersInstalled = true;
  const runAll = () => {
    for (const fn of Array.from(activeCleanups)) {
      try { fn(); } catch { /* best-effort */ }
    }
    activeCleanups.clear();
  };
  process.on('exit', runAll);
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      runAll();
      process.exit(sig === 'SIGINT' ? 130 : 143);
    });
  }
}

function isExecutableFile(filePath) {
  if (!filePath) return false;
  try {
    const st = fs.statSync(filePath);
    if (!st.isFile()) return false;
    if (process.platform !== 'win32') {
      fs.accessSync(filePath, fs.constants.X_OK);
    }
    return true;
  } catch {
    return false;
  }
}

function searchPath(names) {
  const dirs = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const name of names) {
      const full = path.join(dir, name);
      if (isExecutableFile(full)) return full;
    }
  }
  return null;
}

export function findChromeBinary(explicitPath = null) {
  const override = explicitPath || process.env.CHROME_PATH;
  if (override) {
    if (isExecutableFile(override)) return override;
    throw new Error(`CHROME_PATH "${override}" does not point to an executable binary.`);
  }
  const platform = process.platform;
  const home = os.homedir();
  const candidates = [];
  if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      path.join(home, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
      path.join(home, 'Applications/Chromium.app/Contents/MacOS/Chromium'),
    );
  } else if (platform === 'linux') {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium',
      '/usr/bin/brave-browser',
      '/usr/bin/microsoft-edge',
    );
  } else if (platform === 'win32') {
    const pf = process.env.PROGRAMFILES || 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    );
  }
  for (const c of candidates) {
    if (isExecutableFile(c)) return c;
  }
  if (platform === 'linux' || platform === 'darwin') {
    const found = searchPath(['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge']);
    if (found) return found;
  }
  throw new Error('Could not locate Chrome/Chromium/Edge binary. Set CHROME_PATH to override.');
}

function printHelp() {
  console.log(`Forma Art Landing — prep_occlusion.mjs
Alpha-matting, edge decontamination, and optical air-zone analysis for
Dual-Plane Product-in-Material foreground occlusion plates.

Usage:
  node skills/forma-art-landing/scripts/prep_occlusion.mjs <input.png> [options]

Options:
  --out <output.png>      Output path for processed RGBA transparent PNG
                          (required unless --analyze-only or --dry-run)
  --mode <mode>           Keying mode: white-key | black-key | auto (default: auto)
  --threshold <0-255>     Backdrop cutoff luminance/signal threshold
                          (default: 242 for white-key, 18 for black-key)
  --feather <0-128>       Smooth alpha ramp feather width (default: 28)
  --edge-decontaminate    Strip white/black backdrop halo fringe on semi-transparent edges
  --analyze-only          Inspect optical coverage, air zones, and dominant colors
                          without writing an output PNG
  --report <path.json>    Write JSON optical analysis report to file (also printed to stdout)
  --dry-run               Validate inputs, resolve defaults, detect Chrome, and exit 0
  --help, -h              Show this help message

Examples:
  # Matte botanical leaves shot on pure #FFFFFF studio backdrop:
  node skills/forma-art-landing/scripts/prep_occlusion.mjs leaves-raw.png \\
    --out leaves-alpha.png --mode white-key --threshold 242 --feather 28 --edge-decontaminate

  # Matte luminous X-ray botanical specimen on #000000 backdrop:
  node skills/forma-art-landing/scripts/prep_occlusion.mjs xray-raw.png \\
    --out xray-alpha.png --mode black-key --threshold 18 --feather 32 --edge-decontaminate

  # Analyze an existing transparent plate or L1 photographic backplate for air zones & pixel-sampled palette:
  node skills/forma-art-landing/scripts/prep_occlusion.mjs hero-bg.jpg \\
    --mode auto --analyze-only --report optical-report.json`);
}

export function parseArgs(argv) {
  const opts = {
    input: null,
    out: null,
    mode: 'auto',
    threshold: null,
    feather: 28,
    edgeDecontaminate: false,
    analyzeOnly: false,
    report: null,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--analyze-only') {
      opts.analyzeOnly = true;
    } else if (arg === '--edge-decontaminate') {
      opts.edgeDecontaminate = true;
    } else if (arg === '--out') {
      opts.out = argv[++i] ?? null;
    } else if (arg.startsWith('--out=')) {
      opts.out = arg.slice('--out='.length);
    } else if (arg === '--mode') {
      opts.mode = (argv[++i] ?? '').toLowerCase();
    } else if (arg.startsWith('--mode=')) {
      opts.mode = arg.slice('--mode='.length).toLowerCase();
    } else if (arg === '--threshold') {
      opts.threshold = Number(argv[++i]);
    } else if (arg.startsWith('--threshold=')) {
      opts.threshold = Number(arg.slice('--threshold='.length));
    } else if (arg === '--feather') {
      opts.feather = Number(argv[++i]);
    } else if (arg.startsWith('--feather=')) {
      opts.feather = Number(arg.slice('--feather='.length));
    } else if (arg === '--report') {
      opts.report = argv[++i] ?? null;
    } else if (arg.startsWith('--report=')) {
      opts.report = arg.slice('--report='.length);
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}. Run with --help for usage.`);
    } else if (!opts.input) {
      opts.input = arg;
    } else {
      throw new Error(`Unexpected extra positional argument: ${arg}`);
    }
  }

  if (!opts.help) {
    if (!['white-key', 'black-key', 'auto'].includes(opts.mode)) {
      throw new Error(`Invalid --mode "${opts.mode}". Expected white-key, black-key, or auto.`);
    }
    if (opts.threshold !== null && (!Number.isFinite(opts.threshold) || opts.threshold < 0 || opts.threshold > 255)) {
      throw new Error(`Invalid --threshold "${opts.threshold}". Expected number between 0 and 255.`);
    }
    if (!Number.isFinite(opts.feather) || opts.feather < 0 || opts.feather > 128) {
      throw new Error(`Invalid --feather "${opts.feather}". Expected number between 0 and 128.`);
    }
    if (!opts.input && !opts.dryRun) {
      throw new Error('Missing <input.png> positional argument. Run with --help for usage.');
    }
    if (!opts.analyzeOnly && !opts.dryRun && !opts.out) {
      throw new Error('Missing --out <output.png> (or pass --analyze-only).');
    }
  }

  return opts;
}

class MinimalCDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    if (typeof WebSocket !== 'function') {
      throw new Error('Node.js 22+ with native WebSocket is required.');
    }
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => reject(new Error('Timed out connecting to Chrome CDP WebSocket.')), 10000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (err) => {
        clearTimeout(timer);
        reject(new Error(`CDP WebSocket error: ${err?.message || 'connection failed'}`));
      });
      ws.addEventListener('message', (ev) => {
        let msg;
        try { msg = JSON.parse(String(ev.data)); } catch { return; }
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
          else res(msg.result);
        } else if (msg.method) {
          const set = this.listeners.get(msg.method);
          if (set) {
            for (const fn of Array.from(set)) fn(msg.params || {}, msg.sessionId || null);
          }
        }
      });
    });
  }

  send(method, params = {}, sessionId = null, timeoutMs = 60000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout waiting for ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (val) => { clearTimeout(timer); resolve(val); },
        reject: (err) => { clearTimeout(timer); reject(err); },
      });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.ws.send(JSON.stringify(payload));
    });
  }

  waitForEvent(method, predicate = () => true, timeoutMs = 20000) {
    return new Promise((resolve, reject) => {
      let set = this.listeners.get(method);
      if (!set) {
        set = new Set();
        this.listeners.set(method, set);
      }
      const timer = setTimeout(() => {
        set.delete(handler);
        reject(new Error(`Timed out waiting for CDP event ${method}`));
      }, timeoutMs);
      const handler = (params, sessionId) => {
        if (predicate(params, sessionId)) {
          clearTimeout(timer);
          set.delete(handler);
          resolve({ params, sessionId });
        }
      };
      set.add(handler);
    });
  }

  close() {
    try { this.ws?.close(); } catch { /* ignore */ }
    this.pending.clear();
    this.listeners.clear();
  }
}

async function launchHeadlessChrome(chromePath) {
  installGlobalCleanup();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forma-occlusion-'));
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--use-mock-keychain',
    '--password-store=basic',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu-sandbox',
    '--disable-background-networking',
    '--disable-sync',
    '--hide-scrollbars',
    'about:blank',
  ];

  const proc = spawn(chromePath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { if (!proc.killed) proc.kill('SIGKILL'); } catch { /* ignore */ }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch { /* ignore */ }
  };
  activeCleanups.add(cleanup);

  const wsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for Chrome DevTools endpoint. Stderr:\n${stderrBuf}`));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('error', (err) => {
      clearTimeout(timer);
      cleanup();
      reject(err);
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      if (!stderrBuf.includes('DevTools listening on')) {
        cleanup();
        reject(new Error(`Chrome exited early (${code}). Stderr:\n${stderrBuf}`));
      }
    });
  });

  const cdp = new MinimalCDPClient(wsUrl);
  await cdp.connect();

  return {
    cdp,
    async close() {
      cdp.close();
      cleanup();
      activeCleanups.delete(cleanup);
    },
  };
}

function buildWorkerHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Forma Occlusion Worker</title></head>
<body>
<canvas id="work"></canvas>
<script>
window.__runOcclusionPrep = async function(cfg) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error('Failed to decode input image in browser canvas.'));
    img.src = cfg.imageUrl;
  });

  const W = img.naturalWidth || img.width;
  const H = img.naturalHeight || img.height;
  if (!W || !H) throw new Error('Input image has zero dimensions.');

  const canvas = document.getElementById('work');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);

  const imgData = ctx.getImageData(0, 0, W, H);
  const d = imgData.data;
  const origData = new Uint8ClampedArray(d);
  const N = W * H;

  function toHex(r, g, b) {
    const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + h(r) + h(g) + h(b);
  }

  function relLum(rgb) {
    const lin = (c) => {
      const s = Math.max(0, Math.min(255, c)) / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
  }

  function contrastRatio(a, b) {
    const la = relLum(a);
    const lb = relLum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const delta = max - min;
      s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      if (max === rn) h = (gn - bn) / delta + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / delta + 2;
      else h = (rn - gn) / delta + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    const hh = ((h % 1) + 1) % 1;
    const ss = Math.max(0, Math.min(1, s));
    const ll = Math.max(0, Math.min(1, l));
    if (ss === 0) {
      const v = Math.round(ll * 255);
      return [v, v, v];
    }
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue2rgb = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return [
      Math.round(hue2rgb(hh + 1 / 3) * 255),
      Math.round(hue2rgb(hh) * 255),
      Math.round(hue2rgb(hh - 1 / 3) * 255),
    ];
  }

  function quantizeColors(samples, limit = 3) {
    const buckets = new Map();
    for (let i = 0; i < samples.length; i += 3) {
      const r = samples[i], g = samples[i + 1], b = samples[i + 2];
      const qr = (r >> 4) << 4;
      const qg = (g >> 4) << 4;
      const qb = (b >> 4) << 4;
      const key = (qr << 16) | (qg << 8) | qb;
      let entry = buckets.get(key);
      if (!entry) {
        entry = { r: 0, g: 0, b: 0, count: 0 };
        buckets.set(key, entry);
      }
      entry.r += r;
      entry.g += g;
      entry.b += b;
      entry.count++;
    }
    const total = Math.max(1, samples.length / 3);
    return Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map((e) => ({
        hex: toHex(e.r / e.count, e.g / e.count, e.b / e.count),
        ratio: Number((e.count / total).toFixed(3)),
      }));
  }

  // 1. Sample perimeter pixels & existing alpha to inspect backdrop
  const borderSamples = [];
  let borderLumSum = 0;
  let borderCount = 0;
  let existingTransparent = 0;
  const borderThickness = Math.max(2, Math.round(Math.min(W, H) * 0.025));

  for (let y = 0; y < H; y++) {
    const isRowBorder = y < borderThickness || y >= H - borderThickness;
    const stepX = isRowBorder ? Math.max(1, Math.floor(W / 240)) : 1;
    for (let x = 0; x < W; x += stepX) {
      const isColBorder = x < borderThickness || x >= W - borderThickness;
      if (!isRowBorder && !isColBorder) {
        x = W - borderThickness - 1;
        continue;
      }
      const idx = (y * W + x) * 4;
      const r = d[idx], g = d[idx + 1], b = d[idx + 2], a = d[idx + 3];
      if (a < 245) existingTransparent++;
      if (a >= 16) {
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        borderLumSum += lum;
        borderCount++;
        borderSamples.push(r, g, b);
      }
    }
  }

  // Sample overall alpha ratio across image (strided for speed)
  let totalChecked = 0;
  let totalAlreadyTransparent = 0;
  const stride = Math.max(1, Math.floor(Math.sqrt(N / 65536)));
  for (let y = 0; y < H; y += stride) {
    for (let x = 0; x < W; x += stride) {
      totalChecked++;
      if (d[(y * W + x) * 4 + 3] < 245) totalAlreadyTransparent++;
    }
  }
  const existingAlphaRatio = totalAlreadyTransparent / Math.max(1, totalChecked);
  const meanBorderLum = borderLumSum / Math.max(1, borderCount);
  const dominantEdgeColors = quantizeColors(borderSamples, 3);

  // Resolve effective mode & threshold
  let resolvedMode = cfg.mode;
  let preserveExistingAlpha = false;
  if (resolvedMode === 'auto') {
    if (existingAlphaRatio > 0.06) {
      resolvedMode = 'preserve-alpha';
      preserveExistingAlpha = true;
    } else if (meanBorderLum >= 165) {
      resolvedMode = 'white-key';
    } else {
      resolvedMode = 'black-key';
    }
  }

  const feather = cfg.feather;
  let threshold = cfg.threshold;
  if (threshold === null || threshold === undefined) {
    threshold = resolvedMode === 'black-key' ? 18 : 242;
  }

  // 2. Perform alpha matting unless preserve-alpha
  if (!preserveExistingAlpha) {
    const smoothstep = (edge0, edge1, x) => {
      if (edge1 === edge0) return x >= edge1 ? 1 : 0;
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    if (resolvedMode === 'white-key') {
      const hi = threshold;
      const lo = Math.max(0, threshold - feather * 2.0);
      // Mark pixels connected to image border that are near-white so trapped interior white highlights stay intact
      const keyMask = new Uint8Array(N); // 1 = candidate backdrop
      const visited = new Uint8Array(N);
      const queue = new Int32Array(N);
      let qHead = 0, qTail = 0;

      const isWhiteCandidate = (idx4) => {
        const r = d[idx4], g = d[idx4 + 1], b = d[idx4 + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        const w = lum - 0.65 * chroma;
        return w > lo;
      };

      const enqueue = (p) => {
        if (!visited[p] && isWhiteCandidate(p * 4)) {
          visited[p] = 1;
          keyMask[p] = 1;
          queue[qTail++] = p;
        }
      };

      for (let x = 0; x < W; x++) {
        enqueue(x);
        enqueue((H - 1) * W + x);
      }
      for (let y = 1; y < H - 1; y++) {
        enqueue(y * W);
        enqueue(y * W + (W - 1));
      }

      while (qHead < qTail) {
        const p = queue[qHead++];
        const x = p % W;
        const y = (p - x) / W;
        if (x > 0) enqueue(p - 1);
        if (x + 1 < W) enqueue(p + 1);
        if (y > 0) enqueue(p - W);
        if (y + 1 < H) enqueue(p + W);
      }

      // Also include enclosed pure-neutral white cutouts (gaps between crossing leaves)
      const pureCut = Math.max(lo, hi - feather * 0.6);
      for (let p = 0; p < N; p++) {
        const idx = p * 4;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2], a0 = d[idx + 3];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const chroma = Math.max(r, g, b) - Math.min(r, g, b);
        const w = lum - 0.65 * chroma;

        const isEnclosedGap = (w >= pureCut && chroma <= 14);
        if (!keyMask[p] && !isEnclosedGap) continue;

        const alphaNorm = 1 - smoothstep(lo, hi, w);
        const newA = Math.round(alphaNorm * a0);
        d[idx + 3] = newA;

        if (cfg.edgeDecontaminate && newA > 2 && newA < 252) {
          const aF = Math.max(0.18, newA / 255);
          const inv = 1 - aF;
          d[idx] = Math.max(0, Math.min(255, Math.round((r - inv * 255) / aF)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round((g - inv * 255) / aF)));
          d[idx + 2] = Math.max(0, Math.min(255, Math.round((b - inv * 255) / aF)));
        }
      }
    } else {
      // black-key: luminous/glowing subjects on pure #000000 backdrop
      const lo = threshold;
      const hi = Math.min(255, threshold + Math.max(2, feather * 2.0));
      for (let p = 0; p < N; p++) {
        const idx = p * 4;
        const r = d[idx], g = d[idx + 1], b = d[idx + 2], a0 = d[idx + 3];
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const chroma = maxC - minC;
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        // Preserve vivid colored luminescence (cyan, amber, crimson) even at modest luminance
        const signal = Math.max(lum, maxC * 0.92 + chroma * 0.22);
        const alphaNorm = smoothstep(lo, hi, signal);
        const newA = Math.round(alphaNorm * a0);
        d[idx + 3] = newA;

        if (cfg.edgeDecontaminate && newA > 2 && newA < 252) {
          const aF = Math.max(0.22, newA / 255);
          d[idx] = Math.max(0, Math.min(255, Math.round(r / aF)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(g / aF)));
          d[idx + 2] = Math.max(0, Math.min(255, Math.round(b / aF)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // 3. Optical Coverage, Foreground BBox, Foreground Dominant Colors & Maximal Air Zone
  let opaquePx = 0;
  let semiPx = 0;
  let transparentPx = 0;
  let minX = W, minY = H, maxX = -1, maxY = -1;
  const fgSamples = [];
  const fgStride = Math.max(1, Math.floor(Math.sqrt(N / 36000)));

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const a = d[idx + 3];
      if (a >= 230) {
        opaquePx++;
      } else if (a >= 20) {
        semiPx++;
      } else {
        transparentPx++;
      }
      if (a >= 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (a >= 160 && (x % fgStride === 0) && (y % fgStride === 0)) {
          fgSamples.push(d[idx], d[idx + 1], d[idx + 2]);
        }
      }
    }
  }

  const dominantForegroundColors = quantizeColors(fgSamples, 3);

  // Downsampled air-zone grid (100 cols) for exact largest clear rectangle (maximal rectangle in histogram)
  const gW = Math.min(100, W);
  const gH = Math.max(1, Math.round(gW * (H / W)));
  const grid = new Uint8Array(gW * gH);
  const cellW = W / gW;
  const cellH = H / gH;

  let topClear = 0, topTotal = 0;
  let bottomClear = 0, bottomTotal = 0;
  let leftClear = 0, leftTotal = 0;
  let rightClear = 0, rightTotal = 0;
  let upperThirdClear = 0, upperThirdTotal = 0;
  let centerClear = 0, centerTotal = 0;

  for (let gy = 0; gy < gH; gy++) {
    const sy = Math.min(H - 1, Math.floor((gy + 0.5) * cellH));
    for (let gx = 0; gx < gW; gx++) {
      const sx = Math.min(W - 1, Math.floor((gx + 0.5) * cellW));
      const a = d[(sy * W + sx) * 4 + 3];
      const isClear = a < 28 ? 1 : 0;
      grid[gy * gW + gx] = isClear;

      if (gy < gH * 0.5) { topTotal++; topClear += isClear; } else { bottomTotal++; bottomClear += isClear; }
      if (gx < gW * 0.5) { leftTotal++; leftClear += isClear; } else { rightTotal++; rightClear += isClear; }
      if (gy < gH * 0.34) { upperThirdTotal++; upperThirdClear += isClear; }
      if (gx >= gW * 0.2 && gx <= gW * 0.8 && gy >= gH * 0.22 && gy <= gH * 0.82) {
        centerTotal++; centerClear += isClear;
      }
    }
  }

  // Largest clear rectangle via monotonic stack per row
  const heights = new Int32Array(gW);
  let bestArea = 0;
  let bestRect = { gx: 0, gy: 0, gw: 0, gh: 0 };
  for (let gy = 0; gy < gH; gy++) {
    for (let gx = 0; gx < gW; gx++) {
      heights[gx] = grid[gy * gW + gx] ? heights[gx] + 1 : 0;
    }
    const stack = [];
    for (let gx = 0; gx <= gW; gx++) {
      const curH = gx < gW ? heights[gx] : 0;
      let start = gx;
      while (stack.length && stack[stack.length - 1].h > curH) {
        const top = stack.pop();
        const area = top.h * (gx - top.idx);
        if (area > bestArea) {
          bestArea = area;
          bestRect = { gx: top.idx, gy: gy - top.h + 1, gw: gx - top.idx, gh: top.h };
        }
        start = top.idx;
      }
      stack.push({ idx: start, h: curH });
    }
  }

  const largestClearRect = {
    x: Math.round(bestRect.gx * cellW),
    y: Math.round(bestRect.gy * cellH),
    width: Math.round(bestRect.gw * cellW),
    height: Math.round(bestRect.gh * cellH),
    xPct: Number(((bestRect.gx / gW) * 100).toFixed(1)),
    yPct: Number(((bestRect.gy / gH) * 100).toFixed(1)),
    widthPct: Number(((bestRect.gw / gW) * 100).toFixed(1)),
    heightPct: Number(((bestRect.gh / gH) * 100).toFixed(1)),
    areaRatio: Number((bestArea / Math.max(1, gW * gH)).toFixed(3)),
  };

  const quadrants = {
    topHalf: Number((topClear / Math.max(1, topTotal)).toFixed(3)),
    bottomHalf: Number((bottomClear / Math.max(1, bottomTotal)).toFixed(3)),
    leftHalf: Number((leftClear / Math.max(1, leftTotal)).toFixed(3)),
    rightHalf: Number((rightClear / Math.max(1, rightTotal)).toFixed(3)),
    upperThird: Number((upperThirdClear / Math.max(1, upperThirdTotal)).toFixed(3)),
    centerStage: Number((centerClear / Math.max(1, centerTotal)).toFixed(3)),
  };

  let recommendedTypographyZone = 'upper-third';
  if (quadrants.upperThird >= 0.65) recommendedTypographyZone = 'upper-third';
  else if (quadrants.topHalf >= quadrants.bottomHalf && quadrants.leftHalf >= quadrants.rightHalf) recommendedTypographyZone = 'top-left';
  else if (quadrants.topHalf >= quadrants.bottomHalf) recommendedTypographyZone = 'top-right';
  else if (quadrants.leftHalf >= quadrants.rightHalf) recommendedTypographyZone = 'left-column';
  else recommendedTypographyZone = 'right-column';

  const recommendedUiStageZone = quadrants.centerStage >= 0.45
    ? 'center-stage'
    : (quadrants.topHalf >= quadrants.bottomHalf ? 'upper-stage' : 'lower-stage');

  const foregroundBBox = maxX >= minX ? {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    xPct: Number(((minX / W) * 100).toFixed(1)),
    yPct: Number(((minY / H) * 100).toFixed(1)),
    widthPct: Number((((maxX - minX + 1) / W) * 100).toFixed(1)),
    heightPct: Number((((maxY - minY + 1) / H) * 100).toFixed(1)),
  } : null;

  // 3b. Pixel-Sampled Photographic Palette Extraction (sampled from untouched origData)
  function extractPhotographicPalette() {
    // Sample calm quiet blocks across upper 60% for ground color
    const bCols = 6, bRows = 4;
    const regionH = Math.max(1, Math.floor(H * 0.60));
    const bw = Math.max(1, Math.floor(W / bCols));
    const bh = Math.max(1, Math.floor(regionH / bRows));
    let bestAir = null;

    if (existingAlphaRatio <= 0.15) {
      for (let br = 0; br < bRows; br++) {
        for (let bc = 0; bc < bCols; bc++) {
          const x0 = bc * bw, y0 = br * bh;
          const x1 = Math.min(W, x0 + bw), y1 = Math.min(regionH, y0 + bh);
          let sr = 0, sg = 0, sb = 0, cnt = 0;
          const step = Math.max(1, Math.floor(Math.sqrt((x1 - x0) * (y1 - y0) / 220)));
          for (let y = y0; y < y1; y += step) {
            for (let x = x0; x < x1; x += step) {
              const idx = (y * W + x) * 4;
              if (origData[idx + 3] < 200) continue;
              sr += origData[idx]; sg += origData[idx + 1]; sb += origData[idx + 2];
              cnt++;
            }
          }
          if (cnt < 8) continue;
          const mr = sr / cnt, mg = sg / cnt, mb = sb / cnt;
          let varSum = 0;
          for (let y = y0; y < y1; y += step) {
            for (let x = x0; x < x1; x += step) {
              const idx = (y * W + x) * 4;
              if (origData[idx + 3] < 200) continue;
              const dr = origData[idx] - mr, dg = origData[idx + 1] - mg, db = origData[idx + 2] - mb;
              varSum += dr * dr + dg * dg + db * db;
            }
          }
          const std = Math.sqrt(varSum / cnt);
          // Slight preference for upper rows where headlines live
          const score = std + br * 3.5;
          if (!bestAir || score < bestAir.score) {
            bestAir = { rgb: [mr, mg, mb], std, score };
          }
        }
      }
    }

    // Sample organic saturated hues (accent) and lower-35% shadows (shadowTint) across origData
    const hueBins = new Array(24).fill(null).map(() => ({ hSin: 0, hCos: 0, s: 0, l: 0, w: 0, cnt: 0 }));
    let shR = 0, shG = 0, shB = 0, shCnt = 0;
    let visLumSum = 0, visCnt = 0;
    const pStride = Math.max(1, Math.floor(Math.sqrt(N / 16000)));

    for (let y = 0; y < H; y += pStride) {
      for (let x = 0; x < W; x += pStride) {
        const idx = (y * W + x) * 4;
        const a = origData[idx + 3];
        if (a < 140) continue;
        const r = origData[idx], g = origData[idx + 1], b = origData[idx + 2];
        const hsl = rgbToHsl(r, g, b);
        visLumSum += hsl[2];
        visCnt++;

        if (y >= H * 0.60 && hsl[2] < 0.44) {
          shR += r; shG += g; shB += b; shCnt++;
        }
        if (hsl[1] >= 0.16 && hsl[2] >= 0.10 && hsl[2] <= 0.86) {
          const binIdx = Math.min(23, Math.floor(hsl[0] * 24));
          const weight = (0.35 + hsl[1]) * (1 - Math.abs(hsl[2] - 0.44));
          const bin = hueBins[binIdx];
          const ang = hsl[0] * Math.PI * 2;
          bin.hSin += Math.sin(ang) * weight;
          bin.hCos += Math.cos(ang) * weight;
          bin.s += hsl[1] * weight;
          bin.l += hsl[2] * weight;
          bin.w += weight;
          bin.cnt++;
        }
      }
    }

    let bestBin = null;
    for (let i = 0; i < hueBins.length; i++) {
      if (hueBins[i].cnt >= 5 && (!bestBin || hueBins[i].w > bestBin.w)) {
        bestBin = hueBins[i];
      }
    }

    const accentSeedHsl = bestBin
      ? [
          ((Math.atan2(bestBin.hSin, bestBin.hCos) / (Math.PI * 2)) + 1) % 1,
          Math.max(0.28, Math.min(0.76, bestBin.s / bestBin.w)),
          Math.max(0.18, Math.min(0.68, bestBin.l / bestBin.w)),
        ]
      : [0.56, 0.14, 0.34];

    const shadowSeedHsl = shCnt >= 6
      ? rgbToHsl(shR / shCnt, shG / shCnt, shB / shCnt)
      : [accentSeedHsl[0], Math.min(0.28, accentSeedHsl[1] * 0.6), 0.16];

    // Determine polarity and clean photo-harmonized ground
    let isDark = false;
    let groundRgb;
    if (bestAir) {
      const airLum = relLum(bestAir.rgb);
      const airHsl = rgbToHsl(bestAir.rgb[0], bestAir.rgb[1], bestAir.rgb[2]);
      isDark = airLum < 0.32;
      if (isDark) {
        groundRgb = hslToRgb(airHsl[0], Math.min(0.32, airHsl[1] * 0.85), Math.max(0.028, Math.min(0.055, airHsl[2])));
      } else {
        groundRgb = hslToRgb(airHsl[0], Math.min(0.24, Math.max(0.08, airHsl[1] * 0.75)), Math.max(0.935, Math.min(0.968, airHsl[2])));
      }
    } else {
      // Transparent alpha plate: infer clean studio ground matching the plate's native lighting
      const avgVisL = visCnt ? visLumSum / visCnt : 0.45;
      isDark = resolvedMode === 'black-key' || (avgVisL > 0.62 && shadowSeedHsl[0] > 0.46 && shadowSeedHsl[0] < 0.62);
      if (isDark) {
        groundRgb = hslToRgb(accentSeedHsl[0], 0.24, 0.036);
      } else {
        groundRgb = hslToRgb(accentSeedHsl[0], 0.14, 0.952);
      }
    }

    const groundHsl = rgbToHsl(groundRgb[0], groundRgb[1], groundRgb[2]);

    // Complementary UI card surface
    const surfaceRgb = isDark
      ? [250, 251, 253] // Crisp museum floating workbench surface for darkroom plates
      : hslToRgb(groundHsl[0], Math.min(0.20, groundHsl[1] * 0.65), 0.986);
    const darkSurfaceRgb = hslToRgb(groundHsl[0], Math.min(0.28, groundHsl[1] + 0.04), 0.078);

    // Primary ink: photo-tinted, guaranteed WCAG AAA (>= 10.5:1) against ground
    const inkHue = shCnt >= 6 ? shadowSeedHsl[0] : accentSeedHsl[0];
    let inkL = isDark ? 0.955 : 0.115;
    let inkRgb = hslToRgb(inkHue, isDark ? 0.14 : Math.min(0.22, shadowSeedHsl[1] * 0.55 + 0.06), inkL);
    for (let step = 0; step < 24 && contrastRatio(inkRgb, groundRgb) < 10.5; step++) {
      inkL = isDark ? Math.min(0.99, inkL + 0.015) : Math.max(0.02, inkL - 0.015);
      inkRgb = hslToRgb(inkHue, isDark ? 0.10 : 0.16, inkL);
    }

    // Muted ink: same temperature family, guaranteed WCAG AA (>= 5.0:1) against ground
    let mutedL = isDark ? 0.67 : 0.34;
    let mutedRgb = hslToRgb(inkHue, isDark ? 0.14 : Math.min(0.18, shadowSeedHsl[1] * 0.45 + 0.05), mutedL);
    for (let step = 0; step < 30 && contrastRatio(mutedRgb, groundRgb) < 5.0; step++) {
      mutedL = isDark ? Math.min(0.86, mutedL + 0.02) : Math.max(0.16, mutedL - 0.02);
      mutedRgb = hslToRgb(inkHue, isDark ? 0.14 : 0.16, mutedL);
    }

    // Contrast-clamped organic focal accent (>= 4.8:1 on ground)
    let accL = isDark ? Math.max(0.58, accentSeedHsl[2]) : Math.min(0.40, accentSeedHsl[2]);
    let accS = Math.max(0.32, Math.min(0.74, accentSeedHsl[1]));
    let accentRgb = hslToRgb(accentSeedHsl[0], accS, accL);
    for (let step = 0; step < 36 && contrastRatio(accentRgb, groundRgb) < 4.8; step++) {
      accL = isDark ? Math.min(0.86, accL + 0.02) : Math.max(0.14, accL - 0.02);
      accentRgb = hslToRgb(accentSeedHsl[0], accS, accL);
    }

    // Subtle tonal hairline + realistic directional ambient-occlusion shadowTint
    const hairlineAlpha = isDark ? 0.16 : 0.14;
    const hairline = 'rgba(' + inkRgb[0] + ', ' + inkRgb[1] + ', ' + inkRgb[2] + ', ' + hairlineAlpha + ')';
    const shRgb = hslToRgb(shadowSeedHsl[0], Math.min(0.34, shadowSeedHsl[1] * 0.75 + 0.06), isDark ? 0.05 : 0.14);
    const shadowAlpha = isDark ? 0.56 : 0.16;
    const shadowTint = 'rgba(' + shRgb[0] + ', ' + shRgb[1] + ', ' + shRgb[2] + ', ' + shadowAlpha + ')';

    const groundHex = toHex(groundRgb[0], groundRgb[1], groundRgb[2]);
    const surfaceHex = toHex(surfaceRgb[0], surfaceRgb[1], surfaceRgb[2]);
    const darkSurfaceHex = toHex(darkSurfaceRgb[0], darkSurfaceRgb[1], darkSurfaceRgb[2]);
    const inkHex = toHex(inkRgb[0], inkRgb[1], inkRgb[2]);
    const mutedHex = toHex(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
    const accentHex = toHex(accentRgb[0], accentRgb[1], accentRgb[2]);

    const recommendedTokensCss = [
      ':root {',
      '  --plate-ground: ' + groundHex + ';',
      '  --plate-surface: ' + surfaceHex + ';',
      '  --plate-ink: ' + inkHex + ';',
      '  --plate-muted-ink: ' + mutedHex + ';',
      '  --plate-accent: ' + accentHex + ';',
      '  --plate-hairline: ' + hairline + ';',
      '  --plate-shadow-tint: ' + shadowTint + ';',
      '}',
    ].join('\\n');

    return {
      polarity: isDark ? 'dark' : 'light',
      ground: groundHex,
      surface: surfaceHex,
      darkSurface: isDark ? darkSurfaceHex : undefined,
      ink: inkHex,
      mutedInk: mutedHex,
      accent: accentHex,
      hairline,
      shadowTint,
      contrast: {
        inkOnGround: Number(contrastRatio(inkRgb, groundRgb).toFixed(2)),
        mutedOnGround: Number(contrastRatio(mutedRgb, groundRgb).toFixed(2)),
        accentOnGround: Number(contrastRatio(accentRgb, groundRgb).toFixed(2)),
      },
      recommendedTokensCss,
    };
  }

  const palette = extractPhotographicPalette();

  // 4. Upload output PNG blob back to local Node HTTP endpoint if writing output
  let outputBytes = 0;
  if (cfg.uploadUrl) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('canvas.toBlob("image/png") returned null.');
    outputBytes = blob.size;
    const resp = await fetch(cfg.uploadUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'image/png' },
      body: blob,
    });
    if (!resp.ok) throw new Error('Failed to transfer processed PNG from headless Chrome.');
  }

  const mixBlendMode = resolvedMode === 'black-key' ? 'screen' : 'normal';
  const recommendedCss = [
    '.occlusion-fg-overlay {',
    '  position: absolute;',
    '  inset: 0;',
    '  z-index: 20;',
    '  pointer-events: none;',
    '  width: 100%;',
    '  height: 100%;',
    '  object-fit: cover;',
    '  mix-blend-mode: ' + mixBlendMode + ';',
    '  transform: translate3d(0, calc(var(--scroll-p, 0) * -12%), 0);',
    '  will-change: transform;',
    '}',
  ].join('\\n');

  return {
    dimensions: {
      width: W,
      height: H,
      aspectRatio: Number((W / H).toFixed(4)),
    },
    mode: {
      requested: cfg.mode,
      resolved: resolvedMode,
      threshold,
      feather,
      edgeDecontaminate: cfg.edgeDecontaminate,
      meanBorderLuminance: Number(meanBorderLum.toFixed(1)),
      existingAlphaRatio: Number(existingAlphaRatio.toFixed(3)),
    },
    coverage: {
      opaqueRatio: Number((opaquePx / N).toFixed(4)),
      semiTransparentRatio: Number((semiPx / N).toFixed(4)),
      transparentRatio: Number((transparentPx / N).toFixed(4)),
      foregroundBBox,
    },
    airZones: {
      largestClearRect,
      quadrants,
      recommendedTypographyZone,
      recommendedUiStageZone,
    },
    dominantEdgeColors,
    dominantForegroundColors,
    palette,
    recommendedCss: {
      mixBlendMode,
      zIndex: 20,
      parallaxMultiplier: 1.12,
      snippet: recommendedCss,
    },
    outputBytes,
  };
};
</script>
</body>
</html>`;
}

async function startTempBridgeServer(inputAbsPath, allowUpload) {
  const ext = path.extname(inputAbsPath).toLowerCase();
  const mime = MIME_MAP[ext] || 'application/octet-stream';
  const inputBuffer = fs.readFileSync(inputAbsPath);
  const workerHtml = buildWorkerHtml();
  let uploadedPng = null;

  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(workerHtml);
      return;
    }
    if (req.method === 'GET' && req.url === '/input-image') {
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' });
      res.end(inputBuffer);
      return;
    }
    if (req.method === 'POST' && req.url === '/upload-out' && allowUpload) {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        uploadedPng = Buffer.concat(chunks);
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('ok');
      });
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl,
    getUploadedPng: () => uploadedPng,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

export async function runPrepOcclusion(opts) {
  const inputAbs = opts.input ? path.resolve(opts.input) : null;
  const outAbs = opts.out ? path.resolve(opts.out) : null;
  const reportAbs = opts.report ? path.resolve(opts.report) : null;

  let chromePath = null;
  let chromeError = null;
  try {
    chromePath = findChromeBinary();
  } catch (err) {
    chromeError = err.message;
  }

  if (opts.dryRun) {
    const plan = {
      dryRun: true,
      input: inputAbs,
      inputExists: inputAbs ? fs.existsSync(inputAbs) : false,
      out: opts.analyzeOnly ? null : outAbs,
      report: reportAbs,
      mode: opts.mode,
      threshold: opts.threshold ?? (opts.mode === 'black-key' ? 18 : 242),
      feather: opts.feather,
      edgeDecontaminate: opts.edgeDecontaminate,
      analyzeOnly: opts.analyzeOnly,
      chromeBinary: chromePath,
      chromeError,
    };
    console.log(JSON.stringify(plan, null, 2));
    return plan;
  }

  if (!inputAbs || !fs.existsSync(inputAbs)) {
    throw new Error(`Input image not found: ${inputAbs}`);
  }
  if (!chromePath) {
    throw new Error(chromeError || 'Chrome binary not found.');
  }

  const bridge = await startTempBridgeServer(inputAbs, !opts.analyzeOnly);
  let browser = null;
  try {
    browser = await launchHeadlessChrome(chromePath);
    const { cdp } = browser;
    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);

    const loadPromise = cdp.waitForEvent('Page.loadEventFired', (_, sid) => sid === sessionId, 20000);
    await cdp.send('Page.navigate', { url: `${bridge.baseUrl}/` }, sessionId);
    await loadPromise;

    const evalCfg = {
      imageUrl: `${bridge.baseUrl}/input-image`,
      uploadUrl: opts.analyzeOnly ? null : `${bridge.baseUrl}/upload-out`,
      mode: opts.mode,
      threshold: opts.threshold,
      feather: opts.feather,
      edgeDecontaminate: opts.edgeDecontaminate,
    };

    const evalRes = await cdp.send(
      'Runtime.evaluate',
      {
        expression: `window.__runOcclusionPrep(${JSON.stringify(evalCfg)})`,
        awaitPromise: true,
        returnByValue: true,
      },
      sessionId,
      60000,
    );

    if (evalRes.exceptionDetails) {
      const msg = evalRes.exceptionDetails.exception?.description || evalRes.exceptionDetails.text || 'Unknown browser evaluation error';
      throw new Error(`Canvas processing error: ${msg}`);
    }

    const result = evalRes.result?.value;
    if (!result) throw new Error('No optical analysis result returned from browser canvas.');

    if (!opts.analyzeOnly) {
      const pngBuf = bridge.getUploadedPng();
      if (!pngBuf || pngBuf.length < 32) {
        throw new Error('Failed to receive processed RGBA PNG bytes.');
      }
      fs.mkdirSync(path.dirname(outAbs), { recursive: true });
      fs.writeFileSync(outAbs, pngBuf);
    }

    const finalReport = {
      input: inputAbs,
      out: opts.analyzeOnly ? null : outAbs,
      analyzeOnly: opts.analyzeOnly,
      chromeBinary: chromePath,
      ...result,
    };

    if (reportAbs) {
      fs.mkdirSync(path.dirname(reportAbs), { recursive: true });
      fs.writeFileSync(reportAbs, JSON.stringify(finalReport, null, 2) + '\n', 'utf8');
    }

    console.log(JSON.stringify(finalReport, null, 2));
    return finalReport;
  } finally {
    if (browser) await browser.close();
    await bridge.close();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      printHelp();
      process.exit(0);
    }
    await runPrepOcclusion(opts);
  } catch (err) {
    console.error(`[prep_occlusion] Error: ${err.message}`);
    process.exit(1);
  }
}
