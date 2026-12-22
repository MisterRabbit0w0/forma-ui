#!/usr/bin/env node
/**
 * chrome_cdp.mjs — Zero-dependency Headless Chrome CDP client, local static server,
 * and in-browser canvas image stitcher for Forma UI.
 *
 * Requires Node.js 22+ (native WebSocket) and a local Chromium-based browser.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
};

const activeCleanups = new Set();
let signalHandlersInstalled = false;

function installGlobalCleanup() {
  if (signalHandlersInstalled) return;
  signalHandlersInstalled = true;

  const runAllSync = () => {
    for (const fn of Array.from(activeCleanups)) {
      try {
        fn();
      } catch {
        // Best-effort cleanup during exit
      }
    }
    activeCleanups.clear();
  };

  process.on('exit', runAllSync);
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => {
      runAllSync();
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

function searchPathForExecutables(names) {
  const envPath = process.env.PATH || '';
  const dirs = envPath.split(path.delimiter).filter(Boolean);
  for (const dir of dirs) {
    for (const name of names) {
      const full = path.join(dir, name);
      if (isExecutableFile(full)) return full;
    }
  }
  return null;
}

/**
 * Locate a Chromium-based browser binary across macOS, Linux, and Windows.
 * Honors `CHROME_PATH` environment variable override.
 */
export function findChromeBinary(explicitPath = null) {
  const override = explicitPath || process.env.CHROME_PATH;
  if (override) {
    if (isExecutableFile(override)) return override;
    const source = explicitPath ? '--chrome' : 'CHROME_PATH';
    throw new Error(`${source} points to "${override}", but no executable was found there.`);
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
      path.join(home, 'Applications/Brave Browser.app/Contents/MacOS/Brave Browser'),
      path.join(home, 'Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'),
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
      '/usr/bin/microsoft-edge-stable',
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
      path.join(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      path.join(local, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
      path.join(local, 'Chromium', 'Application', 'chrome.exe'),
    );
  }

  for (const candidate of candidates) {
    if (isExecutableFile(candidate)) return candidate;
  }

  if (platform === 'linux' || platform === 'darwin') {
    const found = searchPathForExecutables([
      'google-chrome',
      'google-chrome-stable',
      'chromium',
      'chromium-browser',
      'brave-browser',
      'microsoft-edge',
    ]);
    if (found) return found;
  }

  return null;
}

/**
 * Minimal, reliable raw CDP WebSocket client using Node native WebSocket.
 */
export class CDPClient {
  constructor() {
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.anyListeners = new Set();
    this.closed = false;
    this._defaultPage = null;
  }

  async connect(wsUrl, timeoutMs = 15000) {
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('Node.js native WebSocket is unavailable. Upgrade to Node.js 22+.');
    }
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close();
          } catch {
            // ignore
          }
          reject(new Error(`Timed out connecting to Chrome DevTools WebSocket (${timeoutMs}ms)`));
        }
      }, timeoutMs);

      ws.addEventListener('open', () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(this);
        }
      });

      ws.addEventListener('error', (evt) => {
        const msg = evt?.message || evt?.error?.message || 'WebSocket connection error';
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error(`CDP WebSocket error: ${msg}`));
        }
      });

      ws.addEventListener('message', (evt) => {
        this._handleMessage(evt.data);
      });

      ws.addEventListener('close', () => {
        this.closed = true;
        for (const [, entry] of this.pending) {
          clearTimeout(entry.timer);
          entry.reject(new Error('CDP WebSocket closed before receiving response'));
        }
        this.pending.clear();
      });
    });
  }

  _handleMessage(raw) {
    let msg;
    try {
      const text = typeof raw === 'string' ? raw : Buffer.from(raw).toString('utf8');
      msg = JSON.parse(text);
    } catch {
      return;
    }

    if (typeof msg.id === 'number') {
      const entry = this.pending.get(msg.id);
      if (entry) {
        this.pending.delete(msg.id);
        clearTimeout(entry.timer);
        if (msg.error) {
          const err = new Error(
            `CDP error in ${entry.method}: ${msg.error.message || JSON.stringify(msg.error)}`,
          );
          err.code = msg.error.code;
          err.data = msg.error.data;
          entry.reject(err);
        } else {
          entry.resolve(msg.result || {});
        }
      }
      return;
    }

    if (msg.method) {
      const set = this.listeners.get(msg.method);
      if (set) {
        for (const fn of Array.from(set)) {
          try {
            fn(msg.params || {}, msg.sessionId, msg.method);
          } catch {
            // Listener exceptions should not break CDP dispatch
          }
        }
      }
      for (const fn of Array.from(this.anyListeners)) {
        try {
          fn(msg.method, msg.params || {}, msg.sessionId);
        } catch {
          // ignore
        }
      }
    }
  }

  on(eventName, handler) {
    if (eventName === '*') {
      this.anyListeners.add(handler);
      return () => this.anyListeners.delete(handler);
    }
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    if (eventName === '*') {
      this.anyListeners.delete(handler);
      return;
    }
    const set = this.listeners.get(eventName);
    if (set) {
      set.delete(handler);
      if (set.size === 0) this.listeners.delete(eventName);
    }
  }

  once(eventName, handler) {
    const wrapped = (params, sessionId, method) => {
      this.off(eventName, wrapped);
      handler(params, sessionId, method);
    };
    this.on(eventName, wrapped);
    return () => this.off(eventName, wrapped);
  }

  send(method, params = {}, sessionId = undefined, timeoutMs = 30000) {
    if (!this.ws || this.closed || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error(`Cannot send CDP method "${method}": socket is not open`));
    }
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP method "${method}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);

      this.pending.set(id, { resolve, reject, timer, method });
      try {
        this.ws.send(JSON.stringify(payload));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  /**
   * Open a new tab. Pass `browserContextId` (from createBrowserContext) to place it in an
   * isolated context with its own cookies, storage, and cache.
   */
  async createPage(options = {}) {
    const { browserContextId } = options;
    const params = { url: 'about:blank' };
    if (browserContextId) params.browserContextId = browserContextId;
    const { targetId } = await this.send('Target.createTarget', params);
    const { sessionId } = await this.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });
    const page = new CDPPage(this, targetId, sessionId);
    await page.init();
    return page;
  }

  /** Create an isolated (incognito-like) browser context; dispose it with disposeBrowserContext. */
  async createBrowserContext() {
    const { browserContextId } = await this.send('Target.createBrowserContext', { disposeOnDetach: true });
    return browserContextId;
  }

  async disposeBrowserContext(browserContextId) {
    if (!browserContextId || this.closed) return;
    try {
      await this.send('Target.disposeBrowserContext', { browserContextId }, undefined, 10000);
    } catch {
      // ignore: the context may already be gone with the browser
    }
  }

  async _ensureDefaultPage() {
    if (!this._defaultPage || this._defaultPage.closed) {
      this._defaultPage = await this.createPage();
    }
    return this._defaultPage;
  }

  async navigate(url, opts) {
    const page = await this._ensureDefaultPage();
    return page.navigate(url, opts);
  }

  async setViewport(width, height, dpr = 2, isMobile = false) {
    const page = await this._ensureDefaultPage();
    return page.setViewport(width, height, dpr, isMobile);
  }

  async evaluate(expr, opts) {
    const page = await this._ensureDefaultPage();
    return page.evaluate(expr, opts);
  }

  async screenshot(opts) {
    const page = await this._ensureDefaultPage();
    return page.screenshot(opts);
  }

  close() {
    this.closed = true;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Page-scoped CDP session helper.
 */
export class CDPPage {
  constructor(client, targetId, sessionId) {
    this.client = client;
    this.targetId = targetId;
    this.sessionId = sessionId;
    this.closed = false;
    this._unsubs = [];
    this.viewport = { width: 1440, height: 900, dpr: 2, isMobile: false };
  }

  async init() {
    await Promise.all([
      this.send('Page.enable'),
      this.send('Runtime.enable'),
      this.send('Network.enable'),
      this.send('DOM.enable'),
    ]);
  }

  send(method, params = {}, timeoutMs = 30000) {
    return this.client.send(method, params, this.sessionId, timeoutMs);
  }

  on(eventName, handler) {
    const filtered = (params, sessionId, method) => {
      if (sessionId === this.sessionId) {
        handler(params, sessionId, method);
      }
    };
    const unsub = this.client.on(eventName, filtered);
    this._unsubs.push(unsub);
    return unsub;
  }

  async setViewport(width, height, dpr = 2, isMobile = false) {
    this.viewport = { width, height, dpr, isMobile: Boolean(isMobile) };
    await this.send('Emulation.setDeviceMetricsOverride', {
      width: Math.round(width),
      height: Math.round(height),
      deviceScaleFactor: dpr,
      mobile: Boolean(isMobile),
      screenWidth: Math.round(width),
      screenHeight: Math.round(height),
    });
    await this.send('Emulation.setTouchEmulationEnabled', {
      enabled: Boolean(isMobile),
      maxTouchPoints: isMobile ? 5 : 1,
    });
  }

  /**
   * Navigate the page. With `wait: false` it resolves as soon as Chrome commits (or rejects)
   * the navigation and returns `{ frameId, loaderId, errorText }`, so callers can run their own
   * settle logic. Otherwise it waits for the load event and webfonts under ONE shared deadline
   * (`timeoutMs`) — no fixed idle or font timeouts stacked on top of each other.
   */
  async navigate(url, options = {}) {
    const { timeoutMs = 30000, wait = true, settleMs = 220 } = options;
    const deadline = Date.now() + timeoutMs;

    let loadResolve;
    const loadPromise = new Promise((resolve) => {
      loadResolve = resolve;
    });
    const unsubLoad = this.on('Page.loadEventFired', () => loadResolve());

    try {
      const nav = await this.send('Page.navigate', { url }, timeoutMs);
      if (!wait) return nav;
      if (nav.errorText) {
        throw new Error(`Navigation failed for ${url}: ${nav.errorText}`);
      }

      const remaining = () => Math.max(0, deadline - Date.now());
      let loadTimer = null;
      await Promise.race([loadPromise, new Promise((resolve) => (loadTimer = setTimeout(resolve, remaining())))]);
      clearTimeout(loadTimer);

      // Webfonts + two animation frames, bounded by what is left of the same deadline
      const left = remaining();
      if (left > 0) {
        await this.evaluate(
          `(async () => {
            try {
              if (document.fonts && document.fonts.ready) {
                await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, ${left}))]);
              }
            } catch {}
            await Promise.race([
              new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))),
              new Promise(r => setTimeout(r, 100)),
            ]);
          })()`,
          { timeoutMs: left + 1000, userGesture: false },
        ).catch(() => {});
      }

      const settle = Math.min(settleMs, remaining());
      if (settle > 0) {
        await new Promise((r) => setTimeout(r, settle));
      }
      return nav;
    } finally {
      unsubLoad();
    }
  }

  async evaluate(expression, options = {}) {
    const { awaitPromise = true, returnByValue = true, timeoutMs = 30000, userGesture = true } = options;
    const res = await this.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise,
        returnByValue,
        userGesture,
      },
      timeoutMs,
    );
    if (res.exceptionDetails) {
      const details = res.exceptionDetails;
      const desc =
        details.exception?.description ||
        details.exception?.value ||
        details.text ||
        'JavaScript evaluation exception';
      throw new Error(`Page evaluate error: ${desc}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async screenshot(options = {}) {
    const {
      format = 'png',
      quality,
      fullPage = false,
      clip = null,
      maxHeight = 14000,
      metaOut = null,
    } = options;

    const params = {
      format,
      fromSurface: true,
    };
    if (quality !== undefined && format !== 'png') {
      params.quality = quality;
    }

    if (clip) {
      params.clip = {
        x: Math.max(0, clip.x),
        y: Math.max(0, clip.y),
        width: Math.max(1, clip.width),
        height: Math.max(1, clip.height),
        scale: clip.scale || 1,
      };
      params.captureBeyondViewport = true;
    } else if (fullPage) {
      const metrics = await this.send('Page.getLayoutMetrics');
      const content = metrics.cssContentSize || metrics.contentSize || {
        width: this.viewport.width,
        height: this.viewport.height,
      };
      const origW = Math.max(this.viewport.width, Math.ceil(content.width || this.viewport.width));
      const origH = Math.max(this.viewport.height, Math.ceil(content.height || this.viewport.height));
      const cappedH = Math.min(origH, maxHeight);
      const capped = origH > maxHeight;

      if (metaOut && typeof metaOut === 'object') {
        metaOut.originalWidth = origW;
        metaOut.originalHeight = origH;
        metaOut.capturedWidth = this.viewport.width;
        metaOut.capturedHeight = cappedH;
        metaOut.capped = capped;
      }

      params.clip = {
        x: 0,
        y: 0,
        width: this.viewport.width,
        height: cappedH,
        scale: 1,
      };
      params.captureBeyondViewport = true;
    }

    const { data } = await this.send('Page.captureScreenshot', params, 60000);
    return Buffer.from(data, 'base64');
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    for (const unsub of this._unsubs) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    this._unsubs = [];
    try {
      await this.client.send('Target.closeTarget', { targetId: this.targetId }, undefined, 5000);
    } catch {
      // ignore if browser already closed
    }
  }
}

/**
 * Launch a clean headless Chrome instance with keychain popups suppressed,
 * isolated temp user-data-dir, and guaranteed cleanup.
 */
export async function launchChrome(options = {}) {
  const { chromePath = null, timeoutMs = 20000, extraArgs = [] } = options;
  const binary = findChromeBinary(chromePath);
  if (!binary) {
    throw new Error(
      'No Chrome/Chromium/Edge/Brave binary found. Install Google Chrome or set CHROME_PATH.',
    );
  }

  installGlobalCleanup();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forma-ui-chrome-'));
  // Chrome refuses to start its sandbox as root (containers, some CI images)
  const runningAsRoot = process.platform === 'linux' && typeof process.getuid === 'function' && process.getuid() === 0;

  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--use-mock-keychain',
    '--password-store=basic',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu-sandbox',
    '--hide-scrollbars',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    // Windows can mark a headless window occluded and hide its page, which pauses
    // requestAnimationFrame and freezes JS-driven layouts mid-animation.
    '--disable-backgrounding-occluded-windows',
    '--disable-breakpad',
    '--disable-client-side-phishing-detection',
    '--disable-default-apps',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-features=Translate,BackForwardCache,AcceptCHFrame,MediaRouter,OptimizationHints,CalculateNativeWinOcclusion',
    '--disable-hang-monitor',
    '--disable-ipc-flooding-protection',
    '--disable-popup-blocking',
    '--disable-prompt-on-repost',
    '--disable-renderer-backgrounding',
    '--disable-sync',
    '--force-color-profile=srgb',
    // Desktop viewports get a mouse even on hosts without one (CI VMs, containers),
    // where Chrome would otherwise report (hover: none) / (pointer: none). Mobile
    // viewports still switch to coarse / no hover through touch emulation.
    '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
    '--metrics-recording-only',
    '--mute-audio',
    '--no-pings',
    ...(runningAsRoot ? ['--no-sandbox'] : []),
    ...extraArgs,
    'about:blank',
  ];

  const proc = spawn(binary, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  });

  let cleaned = false;
  const cleanupSync = () => {
    if (cleaned) return;
    cleaned = true;
    try {
      if (!proc.killed) proc.kill('SIGKILL');
    } catch {
      // ignore
    }
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  };
  activeCleanups.add(cleanupSync);

  const wsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanupSync();
        activeCleanups.delete(cleanupSync);
        reject(
          new Error(
            `Timed out (${timeoutMs}ms) waiting for Chrome DevTools URL.\nStderr tail:\n${stderrBuf.slice(-800)}`,
          ),
        );
      }
    }, timeoutMs);

    const onData = (chunk) => {
      const text = chunk.toString('utf8');
      stderrBuf += text;
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s\r\n]+)/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve(match[1]);
      }
    };

    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanupSync();
        activeCleanups.delete(cleanupSync);
        reject(new Error(`Failed to spawn Chrome binary "${binary}": ${err.message}`));
      }
    });

    proc.on('exit', (code, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        cleanupSync();
        activeCleanups.delete(cleanupSync);
        reject(
          new Error(
            `Chrome exited before DevTools became ready (code=${code}, signal=${signal}).\nStderr:\n${stderrBuf.slice(-1000)}`,
          ),
        );
      }
    });
  });

  const cdp = new CDPClient();
  try {
    await cdp.connect(wsUrl, timeoutMs);
  } catch (err) {
    cleanupSync();
    activeCleanups.delete(cleanupSync);
    throw err;
  }

  const close = async () => {
    if (cleaned) return;
    try {
      await cdp.send('Browser.close', {}, undefined, 2500).catch(() => {});
    } catch {
      // ignore
    }
    cdp.close();

    await new Promise((resolve) => {
      if (proc.exitCode !== null || proc.killed) {
        resolve();
        return;
      }
      const killTimer = setTimeout(() => {
        try {
          proc.kill('SIGKILL');
        } catch {
          // ignore
        }
        resolve();
      }, 2000);
      proc.once('exit', () => {
        clearTimeout(killTimer);
        resolve();
      });
      try {
        proc.kill('SIGTERM');
      } catch {
        clearTimeout(killTimer);
        resolve();
      }
    });

    cleaned = true;
    activeCleanups.delete(cleanupSync);
    // Chrome's helper processes (crashpad) inherit stdout/stderr and can hold them open for
    // ~30s after the browser exits; drop our ends so the caller's event loop can finish.
    proc.stdout?.destroy();
    proc.stderr?.destroy();
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 120));
      }
    }
  };

  return {
    cdp,
    wsUrl,
    binary,
    process: proc,
    userDataDir,
    close,
  };
}

function detectImageMime(buf, filePath = '') {
  if (buf && buf.length >= 12) {
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'image/gif';
    if (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    ) {
      return 'image/webp';
    }
  }
  const ext = path.extname(filePath || '').toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.svg') return 'image/svg+xml';
  return 'image/png';
}

/**
 * Stitch PNG/JPEG/WebP buffers or file paths into a single crisp labeled comparison PNG
 * using an HTML <canvas> inside the existing headless Chrome CDP session.
 *
 * @param {CDPClient} cdp - Connected CDPClient instance
 * @param {Array<{label?: string, subtitle?: string, buffer?: Buffer, path?: string, dataUrl?: string}>} items
 * @param {object} [options]
 * @returns {Promise<Buffer>} PNG buffer
 */
export async function stitchImagesPng(cdp, items, options = {}) {
  if (!items || items.length === 0) {
    throw new Error('stitchImagesPng requires at least one image item.');
  }

  const {
    columns = items.length,
    gap = 24,
    padding = 28,
    headerHeight = 46,
    maxCellWidth = 1100,
    maxCellHeight = 1600,
    bg = '#0e1014',
    cardBg = '#161920',
    border = '#2a2f3a',
    labelColor = '#f4f6f8',
    subtitleColor = '#98a1b2',
    title = '',
  } = options;

  const normalized = items.map((item, idx) => {
    let dataUrl = item.dataUrl;
    if (!dataUrl) {
      const buf = item.buffer || fs.readFileSync(item.path);
      const mime = detectImageMime(buf, item.path || '');
      dataUrl = `data:${mime};base64,${buf.toString('base64')}`;
    }
    return {
      label: item.label || (item.path ? path.basename(item.path) : `Frame ${idx + 1}`),
      subtitle: item.subtitle || '',
      dataUrl,
    };
  });

  const page = await cdp.createPage();
  try {
    await page.setViewport(1280, 720, 1, false);
    await page.evaluate(`window.__FORMA_STITCH__ = [];`);

    // Push each image individually so no single CDP frame exceeds limits
    for (const entry of normalized) {
      await page.evaluate(
        `window.__FORMA_STITCH__.push(${JSON.stringify(entry)});`,
      );
    }

    const optsJson = JSON.stringify({
      columns: Math.max(1, Math.min(columns, normalized.length)),
      gap,
      padding,
      headerHeight,
      maxCellWidth,
      maxCellHeight,
      bg,
      cardBg,
      border,
      labelColor,
      subtitleColor,
      title,
    });

    const dataUrl = await page.evaluate(`(async () => {
      const items = window.__FORMA_STITCH__ || [];
      const cfg = ${optsJson};

      const loaded = await Promise.all(items.map((it) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ ...it, img, w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
        img.onerror = () => reject(new Error('Failed to decode image for label: ' + it.label));
        img.src = it.dataUrl;
      })));

      // Compute scaled box per image while preserving aspect ratio
      const boxes = loaded.map((entry) => {
        let scale = 1;
        if (entry.w > cfg.maxCellWidth) scale = Math.min(scale, cfg.maxCellWidth / entry.w);
        if (entry.h > cfg.maxCellHeight) scale = Math.min(scale, cfg.maxCellHeight / entry.h);
        return {
          ...entry,
          drawW: Math.max(1, Math.round(entry.w * scale)),
          drawH: Math.max(1, Math.round(entry.h * scale)),
        };
      });

      const cols = cfg.columns;
      const rows = Math.ceil(boxes.length / cols);
      const colWidths = new Array(cols).fill(0);
      const rowHeights = new Array(rows).fill(0);

      boxes.forEach((b, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        colWidths[c] = Math.max(colWidths[c], b.drawW);
        rowHeights[r] = Math.max(rowHeights[r], b.drawH + cfg.headerHeight);
      });

      const titleBar = cfg.title ? 46 : 0;
      let totalW = cfg.padding * 2 + colWidths.reduce((a, b) => a + b, 0) + cfg.gap * Math.max(0, cols - 1);
      let totalH = cfg.padding * 2 + titleBar + rowHeights.reduce((a, b) => a + b, 0) + cfg.gap * Math.max(0, rows - 1);

      // Guard Chrome canvas max dimension (16384px)
      const MAX_DIM = 14000;
      let globalScale = 1;
      if (totalW > MAX_DIM || totalH > MAX_DIM) {
        globalScale = Math.min(MAX_DIM / totalW, MAX_DIM / totalH);
      }

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(totalW * globalScale));
      canvas.height = Math.max(1, Math.round(totalH * globalScale));
      const ctx = canvas.getContext('2d');
      ctx.scale(globalScale, globalScale);

      // Background
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, totalW, totalH);

      if (cfg.title) {
        ctx.fillStyle = cfg.labelColor;
        ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(cfg.title, cfg.padding, cfg.padding + 16);
      }

      let curY = cfg.padding + titleBar;
      for (let r = 0; r < rows; r++) {
        let curX = cfg.padding;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          if (idx >= boxes.length) break;
          const b = boxes[idx];
          const cellW = colWidths[c];
          const cellH = b.drawH + cfg.headerHeight;

          // Card frame
          ctx.fillStyle = cfg.cardBg;
          ctx.fillRect(curX, curY, cellW, cellH);

          // Header divider
          ctx.fillStyle = cfg.border;
          ctx.fillRect(curX, curY + cfg.headerHeight - 1, cellW, 1);

          // Label text (clipped safely to cell width)
          ctx.save();
          ctx.beginPath();
          ctx.rect(curX + 12, curY, Math.max(10, cellW - 24), cfg.headerHeight);
          ctx.clip();

          ctx.fillStyle = cfg.labelColor;
          ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif';
          ctx.textBaseline = 'middle';
          const labelY = b.subtitle ? curY + cfg.headerHeight * 0.37 : curY + cfg.headerHeight * 0.5;
          ctx.fillText(b.label, curX + 14, labelY);

          if (b.subtitle) {
            ctx.fillStyle = cfg.subtitleColor;
            ctx.font = '400 11px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
            ctx.fillText(b.subtitle, curX + 14, curY + cfg.headerHeight * 0.72);
          }
          ctx.restore();

          // Image centered horizontally inside column if narrower
          const imgX = curX + Math.floor((cellW - b.drawW) / 2);
          const imgY = curY + cfg.headerHeight;
          ctx.drawImage(b.img, imgX, imgY, b.drawW, b.drawH);

          // Outer hairline border
          ctx.strokeStyle = cfg.border;
          ctx.lineWidth = 1;
          ctx.strokeRect(curX + 0.5, curY + 0.5, cellW - 1, cellH - 1);

          curX += cellW + cfg.gap;
        }
        curY += rowHeights[r] + cfg.gap;
      }

      return canvas.toDataURL('image/png');
    })()`, { timeoutMs: 60000 });

    const prefix = 'data:image/png;base64,';
    if (!dataUrl || !dataUrl.startsWith(prefix)) {
      throw new Error('Canvas stitch did not return a valid PNG data URL.');
    }
    return Buffer.from(dataUrl.slice(prefix.length), 'base64');
  } finally {
    await page.close();
  }
}

/**
 * Start a lightweight zero-dependency local HTTP static file server on 127.0.0.1:0
 * so local HTML files with ES modules, relative assets, or history APIs load cleanly.
 */
function safeRealpath(targetPath) {
  try {
    return fs.realpathSync(targetPath);
  } catch {
    return path.resolve(targetPath);
  }
}

export async function startLocalStaticServer(rootDir) {
  const resolvedRoot = safeRealpath(rootDir);

  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath.startsWith('/')) relPath = relPath.slice(1);

      let filePath = path.resolve(resolvedRoot, relPath);
      if (filePath !== resolvedRoot && !filePath.startsWith(resolvedRoot + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        // Like any static host: /sub -> 301 /sub/ so relative assets resolve inside the folder
        if (!reqUrl.pathname.endsWith('/')) {
          res.writeHead(301, { Location: `${reqUrl.pathname}/${reqUrl.search}`, 'Cache-Control': 'no-store' });
          res.end();
          return;
        }
        filePath = path.join(filePath, 'index.html');
      }

      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        if (relPath === 'favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = fs.readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Server Error: ${err.message}`);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const origin = `http://127.0.0.1:${port}`;

  const urlFor = (targetFilePath) => {
    let abs = safeRealpath(targetFilePath);
    // A folder target means its index.html; point at the file so relative URLs stay inside it
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
      const index = path.join(abs, 'index.html');
      if (!fs.existsSync(index)) {
        throw new Error(`Folder "${targetFilePath}" has no index.html`);
      }
      abs = safeRealpath(index);
    }
    const rel = path.relative(resolvedRoot, abs);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Path "${targetFilePath}" is outside static server root "${resolvedRoot}"`);
    }
    const encoded = rel
      .split(path.sep)
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    return `${origin}/${encoded}`;
  };

  const close = async () => {
    await new Promise((resolve) => {
      try {
        if (typeof server.closeAllConnections === 'function') {
          server.closeAllConnections();
        }
        server.close(() => resolve());
      } catch {
        resolve();
      }
    });
  };

  return { server, origin, port, rootDir: resolvedRoot, urlFor, close };
}
