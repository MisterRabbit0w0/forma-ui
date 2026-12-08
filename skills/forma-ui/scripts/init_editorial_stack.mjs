#!/usr/bin/env node
/**
 * init_editorial_stack.mjs — Zero-dependency Forma UI v4 starter scaffolder for persuasion pages.
 *
 * Writes a starting point that you are expected to change once a concept is chosen:
 *   1. Bundled OFL fonts + @font-face (an offline fallback, not a house style)
 *   2. Palette tokens that can be replaced with values from prep_occlusion.mjs --analyze-only
 *   3. Optional GSAP 3 + ScrollTrigger (+ Lenis) motion helper with gsap.matchMedia() reduced-motion handling
 *   4. Optional WebGL2 light shader (DPR <= 2, pauses offscreen, static under reduced motion)
 *   5. A DESIGN.md starter to fill in
 *
 * Stacks:
 *   - standalone-editorial (default): HTML + tokens.css + styles.css + motion.js + shader.js + app.js
 *   - vite-react-tailwind: Vite + React + Tailwind CSS v4 + GSAP + Lenis project
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BUNDLED_FONTS_DIR = path.resolve(__dirname, '..', 'assets', 'fonts');

const VALID_STACKS = new Set(['standalone-editorial', 'vite-react-tailwind']);

function printHelp() {
  console.log(`forma-ui init_editorial_stack.mjs — starter scaffold for a persuasion page

USAGE:
  node init_editorial_stack.mjs <target_dir> [options]

OPTIONS:
  --stack <kind>   standalone-editorial (default) | vite-react-tailwind
  --name <slug>    Project slug/display key (defaults to basename of <target_dir>)
  --dry-run        Validate arguments and print JSON manifest without writing files
  -h, --help       Show this help message

EXAMPLES:
  node skills/forma-ui/scripts/init_editorial_stack.mjs ./my-launch
  node skills/forma-ui/scripts/init_editorial_stack.mjs ./my-app --stack vite-react-tailwind --name product-launch
  node skills/forma-ui/scripts/init_editorial_stack.mjs /tmp/preview --dry-run
`);
}

function slugify(str) {
  return (
    String(str || 'editorial-project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'editorial-project'
  );
}

function titleFromSlug(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function parseArgs(argv) {
  const opts = {
    targetDir: null,
    stack: 'standalone-editorial',
    name: null,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--stack') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --stack');
      opts.stack = argv[++i];
    } else if (arg === '--name') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --name');
      opts.name = argv[++i];
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown flag: ${arg}. Run with --help for usage.`);
    } else if (!opts.targetDir) {
      opts.targetDir = arg;
    } else {
      throw new Error(`Unexpected extra positional argument: ${arg}`);
    }
  }

  if (!VALID_STACKS.has(opts.stack)) {
    throw new Error(
      `Unsupported --stack "${opts.stack}". Expected one of: ${Array.from(VALID_STACKS).join(', ')}`,
    );
  }
  return opts;
}

function discoverBundledFonts() {
  if (!fs.existsSync(BUNDLED_FONTS_DIR) || !fs.statSync(BUNDLED_FONTS_DIR).isDirectory()) {
    return { fontFiles: [], licenseFiles: [] };
  }
  const entries = fs.readdirSync(BUNDLED_FONTS_DIR).sort();
  const fontFiles = [];
  const licenseFiles = [];
  for (const name of entries) {
    const full = path.join(BUNDLED_FONTS_DIR, name);
    if (!fs.statSync(full).isFile()) continue;
    const ext = path.extname(name).toLowerCase();
    if (ext === '.woff2' || ext === '.ttf' || ext === '.otf') {
      fontFiles.push({ name, full, ext });
    } else if (ext === '.txt' || ext === '.md') {
      licenseFiles.push({ name, full });
    }
  }
  return { fontFiles, licenseFiles };
}

function inferFontFaceSpec(fileName) {
  const known = {
    'InstrumentSerif-Regular.ttf': { family: 'Instrument Serif', weight: 400, style: 'normal', format: 'truetype' },
    'InstrumentSerif-Italic.ttf': { family: 'Instrument Serif', weight: 400, style: 'italic', format: 'truetype' },
    'Inter-Regular.woff2': { family: 'Inter', weight: 400, style: 'normal', format: 'woff2' },
    'Inter-Medium.woff2': { family: 'Inter', weight: 500, style: 'normal', format: 'woff2' },
    'Inter-SemiBold.woff2': { family: 'Inter', weight: 600, style: 'normal', format: 'woff2' },
    'JetBrainsMono-Regular.woff2': { family: 'JetBrains Mono', weight: 400, style: 'normal', format: 'woff2' },
  };
  if (known[fileName]) return known[fileName];

  const ext = path.extname(fileName).toLowerCase();
  const format = ext === '.woff2' ? 'woff2' : ext === '.otf' ? 'opentype' : 'truetype';
  const stem = path.basename(fileName, ext);
  const [rawFam, rawStyle = 'Regular'] = stem.split('-');
  const family = rawFam.replace(/([a-z])([A-Z])/g, '$1 $2').trim();
  const lower = rawStyle.toLowerCase();
  const style = lower.includes('italic') ? 'italic' : 'normal';
  let weight = 400;
  if (lower.includes('bold') && !lower.includes('semi')) weight = 700;
  else if (lower.includes('semibold') || lower.includes('demibold')) weight = 600;
  else if (lower.includes('medium')) weight = 500;
  else if (lower.includes('light')) weight = 300;
  return { family, weight, style, format };
}

function buildFontFaceCss(fontFiles, urlPrefix) {
  if (!fontFiles.length) {
    return '/* Bundled fonts not found in skills/forma-ui/assets/fonts — add local @font-face declarations here. */\n';
  }
  const blocks = fontFiles.map((f) => {
    const spec = inferFontFaceSpec(f.name);
    return [
      '@font-face {',
      `  font-family: '${spec.family}';`,
      `  src: url('${urlPrefix}/${f.name}') format('${spec.format}');`,
      `  font-weight: ${spec.weight};`,
      `  font-style: ${spec.style};`,
      '  font-display: swap;',
      '}',
    ].join('\n');
  });
  return blocks.join('\n\n') + '\n';
}

function buildTokensCss(fontFiles, { urlPrefix, tailwindV4 }) {
  const fontFaces = buildFontFaceCss(fontFiles, urlPrefix);
  const twBlock = tailwindV4
    ? `@import "tailwindcss";

@theme {
  --color-plate-ground: var(--plate-ground);
  --color-plate-surface: var(--plate-surface);
  --color-plate-ink: var(--plate-ink);
  --color-plate-muted: var(--plate-muted-ink);
  --color-plate-accent: var(--plate-accent);
  --color-plate-hairline: var(--plate-hairline);
  --font-display: var(--font-display);
  --font-sans: var(--font-sans);
  --font-mono: var(--font-mono);
  --ease-editorial: var(--ease-editorial);
}
`
    : '';

  return `/* Forma UI v4 — starter tokens. Replace these with your own palette.
 * If the page is built around a photograph, you can sample starting values with:
 *   node skills/forma-landing/scripts/prep_occlusion.mjs <plate.png> --mode auto --analyze-only
 */
${twBlock}
${fontFaces}
:root {
  /* Starter palette (replace; prep_occlusion.mjs --analyze-only can sample one from an image) */
  --plate-ground: #f3efe6;
  --plate-surface: #fbf9f4;
  --plate-ink: #1a1917;
  --plate-muted-ink: #57534a;
  --plate-accent: #9a4a24;
  --plate-hairline: rgba(26, 25, 23, 0.14);
  --plate-shadow-tint: rgba(48, 39, 28, 0.16);

  /* Editorial typography */
  --font-display: 'Instrument Serif', Georgia, serif;
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;

  /* Unified motion grammar */
  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-exit: cubic-bezier(0.55, 0, 1, 0.45);
  --dur-micro: 150ms;
  --dur-reveal: 520ms;
  --dur-chapter: 720ms;

  /* Spatial & optical elevation */
  --radius-frame: 10px;
  --shadow-ambient: 0 24px 60px -28px var(--plate-shadow-tint), 0 1px 0 var(--plate-hairline);
  --space-gutter: clamp(1.25rem, 4vw, 3.5rem);
  --max-measure: 74rem;
}
`;
}

function buildShaderJs() {
  return `/**
 * shader.js — Forma UI v4 optional WebGL2 light shader. Delete it if the concept doesn't need it.
 *
 * Production guardrails:
 *   - DPR hard-capped at <= 2
 *   - IntersectionObserver pauses GPU loop when offscreen
 *   - document.visibilitychange pauses when tab is backgrounded
 *   - prefers-reduced-motion: reduce renders 1 static frame (0 rAF loop)
 *   - Canvas 2D fallback if WebGL2 is unavailable
 */

function parseCssHexOrRgb(raw, fallback) {
  if (!raw) return fallback;
  const s = String(raw).trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }
  const rgb = s.match(/rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)/i);
  if (rgb) {
    return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  }
  return fallback;
}

const VERT_SRC = \`#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 v_uv;
void main() {
  vec2 p = POS[gl_VertexID];
  v_uv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
\`;

const FRAG_SRC = \`#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_scroll;
uniform vec2 u_pointer;
uniform vec3 u_ground;
uniform vec3 u_accent;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(0.17, -0.11);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  vec2 uv = (v_uv - 0.5) * aspect;

  // Architectural fluted glass refraction bands + dappled north-window light
  float flute = sin(uv.x * 26.0 + u_scroll * 2.4 + u_pointer.x * 0.6) * 0.018;
  vec2 drift = vec2(u_time * 0.045 + u_scroll * 0.35, -u_time * 0.032);
  float veilA = fbm(uv * 2.1 + drift + vec2(flute, 0.0));
  float veilB = fbm(uv * 3.4 - drift * 0.7 + vec2(veilA * 0.55));

  // Soft directional caustic sheen toward top-right window angle
  float caustic = smoothstep(0.32, 0.88, veilB) * (0.65 + 0.35 * sin((uv.x + uv.y) * 5.0 + u_time * 0.3));
  float sunPool = exp(-dot(uv - vec2(0.32, 0.24) + u_pointer * 0.08, uv - vec2(0.32, 0.24) + u_pointer * 0.08) * 1.9);

  vec3 warmLight = mix(u_ground * 1.045, vec3(1.0, 0.985, 0.955), 0.35);
  vec3 tint = mix(u_ground, warmLight, clamp(caustic * 0.58 + sunPool * 0.42, 0.0, 1.0));
  tint = mix(tint, u_accent, clamp(caustic * sunPool * 0.14, 0.0, 0.16));

  // Subtle archival paper grain
  float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.014;
  outColor = vec4(clamp(tint + grain, 0.0, 1.0), 1.0);
}
\`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl, vertSrc, fragSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export function mountOpticalVeil(canvas, options = {}) {
  if (!canvas) {
    return { setScrollProgress() {}, setAccentColor() {}, resize() {}, destroy() {}, backend: 'none' };
  }

  const cs = getComputedStyle(document.documentElement);
  let groundRgb = options.groundRgb || parseCssHexOrRgb(cs.getPropertyValue('--plate-ground'), [0.953, 0.937, 0.902]);
  let accentRgb = options.accentRgb || parseCssHexOrRgb(cs.getPropertyValue('--plate-accent'), [0.604, 0.290, 0.141]);

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;
  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let visible = true;
  let rafId = 0;
  let destroyed = false;
  let startTime = performance.now();

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: true,
  });

  let program = null;
  let uniforms = null;
  let backend = '2d';

  if (gl) {
    program = createProgram(gl, VERT_SRC, FRAG_SRC);
    if (program) {
      backend = 'webgl2';
      gl.useProgram(program);
      uniforms = {
        res: gl.getUniformLocation(program, 'u_resolution'),
        time: gl.getUniformLocation(program, 'u_time'),
        scroll: gl.getUniformLocation(program, 'u_scroll'),
        pointer: gl.getUniformLocation(program, 'u_pointer'),
        ground: gl.getUniformLocation(program, 'u_ground'),
        accent: gl.getUniformLocation(program, 'u_accent'),
      };
    }
  }

  const ctx2d = backend === '2d' ? canvas.getContext('2d') : null;

  function resize() {
    if (destroyed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round((rect.width || window.innerWidth) * dpr));
    const h = Math.max(1, Math.round((rect.height || window.innerHeight) * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (backend === 'webgl2' && gl) {
      gl.viewport(0, 0, w, h);
    }
  }

  function renderFrame(now) {
    if (destroyed) return;
    const t = reducedMotion ? 0.4 : (now - startTime) * 0.001;
    if (backend === 'webgl2' && gl && program && uniforms) {
      gl.useProgram(program);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, t);
      gl.uniform1f(uniforms.scroll, scrollProgress);
      gl.uniform2f(uniforms.pointer, pointerX, pointerY);
      gl.uniform3f(uniforms.ground, groundRgb[0], groundRgb[1], groundRgb[2]);
      gl.uniform3f(uniforms.accent, accentRgb[0], accentRgb[1], accentRgb[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else if (ctx2d) {
      const w = canvas.width;
      const h = canvas.height;
      const toCss = (rgb) =>
        \`rgb(\${Math.round(rgb[0] * 255)}, \${Math.round(rgb[1] * 255)}, \${Math.round(rgb[2] * 255)})\`;
      ctx2d.fillStyle = toCss(groundRgb);
      ctx2d.fillRect(0, 0, w, h);
      const grad = ctx2d.createRadialGradient(w * 0.72, h * 0.24, w * 0.05, w * 0.65, h * 0.3, w * 0.72);
      grad.addColorStop(0, 'rgba(255, 250, 240, 0.55)');
      grad.addColorStop(0.55, \`rgba(\${Math.round(accentRgb[0] * 255)}, \${Math.round(accentRgb[1] * 255)}, \${Math.round(accentRgb[2] * 255)}, 0.08)\`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);
    }
  }

  function loop(now) {
    if (destroyed || !visible || document.hidden || reducedMotion) {
      rafId = 0;
      return;
    }
    renderFrame(now);
    rafId = requestAnimationFrame(loop);
  }

  function startIfAllowed() {
    if (destroyed) return;
    if (reducedMotion) {
      renderFrame(performance.now());
      return;
    }
    if (visible && !document.hidden && !rafId) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  const onPointerMove = (e) => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };
  const onResize = () => {
    resize();
    if (reducedMotion) renderFrame(performance.now());
  };
  const onVisibility = () => {
    if (document.hidden) stopLoop();
    else startIfAllowed();
  };
  const onReducedChange = (e) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      stopLoop();
      renderFrame(performance.now());
    } else {
      startIfAllowed();
    }
  };

  let io = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) startIfAllowed();
        else stopLoop();
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);
  }

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  reducedMotionQuery.addEventListener?.('change', onReducedChange);

  resize();
  renderFrame(performance.now());
  startIfAllowed();

  return {
    backend,
    setScrollProgress(p) {
      scrollProgress = Math.max(0, Math.min(1, Number(p) || 0));
      if (reducedMotion) renderFrame(performance.now());
    },
    setAccentColor(rgb) {
      if (Array.isArray(rgb) && rgb.length === 3) {
        accentRgb = rgb;
        if (reducedMotion) renderFrame(performance.now());
      }
    },
    resize,
    destroy() {
      destroyed = true;
      stopLoop();
      io?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('visibilitychange', onVisibility);
      reducedMotionQuery.removeEventListener?.('change', onReducedChange);
      if (gl && program) gl.deleteProgram(program);
    },
  };
}
`;
}

function buildStandaloneMotionJs() {
  return `/**
 * motion.js — Forma UI v4 GSAP 3 + ScrollTrigger helper (Lenis is used only if you load it)
 * with gsap.matchMedia() reduced-motion teardown and a dependency-free rAF fallback.
 *
 * Smooth scroll is off unless the concept needs it. Never use Lenis on tools,
 * workspaces, tables or forms (pass disableLenis: true).
 */

export function initEditorialMotion(options = {}) {
  const {
    gsap = globalThis.gsap || null,
    ScrollTrigger = globalThis.ScrollTrigger || null,
    Lenis = globalThis.Lenis || null,
    disableLenis = true,
    parallaxSelector = '[data-parallax-depth]',
    revealSelector = '[data-editorial-reveal]',
    onScrollProgress = null,
    lenisOptions = {},
  } = options;

  const cleanups = [];

  // Native progress tracker (used for WebGL shader uniforms even without GSAP)
  const reportNativeProgress = () => {
    if (typeof onScrollProgress !== 'function') return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    onScrollProgress(Math.max(0, Math.min(1, window.scrollY / maxScroll)));
  };

  // Full GSAP 3 + ScrollTrigger + Lenis pipeline when libraries are loaded
  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      let lenis = null;
      let tickFn = null;

      if (Lenis && !disableLenis) {
        lenis = new Lenis({
          duration: 1.05,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          smoothWheel: true,
          ...lenisOptions,
        });

        // Canonical GSAP + Lenis clock sync
        lenis.on('scroll', ScrollTrigger.update);
        if (typeof onScrollProgress === 'function') {
          lenis.on('scroll', ({ progress }) => onScrollProgress(progress || 0));
        }
        tickFn = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(tickFn);
        gsap.ticker.lagSmoothing(0);
      } else if (typeof onScrollProgress === 'function') {
        window.addEventListener('scroll', reportNativeProgress, { passive: true });
      }

      // Multi-plane foreground occlusion parallax (pointer-events: none rims)
      document.querySelectorAll(parallaxSelector).forEach((el) => {
        const depth = Number(el.getAttribute('data-parallax-depth')) || 1.12;
        const travel = (depth - 1) * -140;
        gsap.to(el, {
          y: travel,
          ease: 'none',
          scrollTrigger: {
            trigger: el.parentElement || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.2,
          },
        });
      });

      // Chapter reveals honoring "Settle Before Speaking"
      document.querySelectorAll(revealSelector).forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.64,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });

      return () => {
        if (tickFn) gsap.ticker.remove(tickFn);
        if (lenis) lenis.destroy();
        window.removeEventListener('scroll', reportNativeProgress);
      };
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      document.querySelectorAll(revealSelector).forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      reportNativeProgress();
    });

    cleanups.push(() => mm.revert());
    return {
      engine: Lenis && !disableLenis ? 'gsap+lenis' : 'gsap',
      destroy() {
        cleanups.forEach((fn) => fn());
      },
    };
  }

  // Zero-dependency fallback when running offline without bundled GSAP/Lenis
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveals = Array.from(document.querySelectorAll(revealSelector));

  if (reduced || typeof IntersectionObserver !== 'function') {
    reveals.forEach((el) => el.setAttribute('data-revealed', 'true'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', 'true');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 },
    );
    reveals.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  }

  let rafPending = false;
  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      reportNativeProgress();
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));
  reportNativeProgress();

  return {
    engine: 'vanilla-fallback',
    destroy() {
      cleanups.forEach((fn) => fn());
    },
  };
}
`;
}

function buildViteMotionJs() {
  return `/**
 * src/lib/motion.js — GSAP 3 + ScrollTrigger helper with optional Lenis smooth scroll
 * and gsap.matchMedia() reduced-motion teardown.
 * Pass disableLenis: true unless the concept needs smooth scroll; never use it on
 * tools, workspaces, tables or forms.
 */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export function initEditorialMotion(options = {}) {
  const {
    disableLenis = true,
    parallaxSelector = '[data-parallax-depth]',
    revealSelector = '[data-editorial-reveal]',
    onScrollProgress = null,
    lenisOptions = {},
  } = options;

  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    let lenis = null;
    let tickFn = null;

    if (!disableLenis) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t) => 1 - Math.pow(1 - t, 3),
        smoothWheel: true,
        ...lenisOptions,
      });

      // Canonical GSAP + Lenis clock sync
      lenis.on('scroll', ScrollTrigger.update);
      if (typeof onScrollProgress === 'function') {
        lenis.on('scroll', ({ progress }) => onScrollProgress(progress || 0));
      }
      tickFn = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tickFn);
      gsap.ticker.lagSmoothing(0);
    }

    document.querySelectorAll(parallaxSelector).forEach((el) => {
      const depth = Number(el.getAttribute('data-parallax-depth')) || 1.12;
      const travel = (depth - 1) * -140;
      gsap.to(el, {
        y: travel,
        ease: 'none',
        scrollTrigger: {
          trigger: el.parentElement || el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.2,
        },
      });
    });

    document.querySelectorAll(revealSelector).forEach((el) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.64,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        },
      );
    });

    return () => {
      if (tickFn) gsap.ticker.remove(tickFn);
      if (lenis) lenis.destroy();
    };
  });

  mm.add('(prefers-reduced-motion: reduce)', () => {
    document.querySelectorAll(revealSelector).forEach((el) => {
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  });

  return {
    engine: disableLenis ? 'gsap' : 'gsap+lenis',
    destroy() {
      mm.revert();
    },
  };
}
`;
}

function buildStandaloneStylesCss() {
  return `/* Forma UI v4 — starter layout. Restyle once the concept is chosen. */

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background: var(--plate-ground);
  color: var(--plate-ink);
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.58;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

.optical-stage {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.optical-veil {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}

.topbar {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: var(--max-measure);
  margin: 0 auto;
  padding: 1.5rem var(--space-gutter);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid var(--plate-hairline);
}

.brand-mark {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--plate-ink);
  text-decoration: none;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  overflow-wrap: anywhere;
}

.nav-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
}

.nav-links a {
  color: var(--plate-muted-ink);
  text-decoration: none;
  font-size: 0.9rem;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  overflow-wrap: anywhere;
  transition: color var(--dur-micro) var(--ease-editorial);
}

.nav-links a:hover,
.nav-links a:focus-visible {
  color: var(--plate-ink);
  outline: none;
}

.hero {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: var(--max-measure);
  margin: 0 auto;
  padding: clamp(3rem, 7vw, 6.5rem) var(--space-gutter) clamp(3.5rem, 8vw, 6rem);
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: end;
  flex: 1;
}

.kicker {
  margin: 0 0 1.1rem;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--plate-muted-ink);
}

.hero h1 {
  margin: 0 0 1.4rem;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(2.85rem, 6.2vw, 5.4rem);
  line-height: 0.98;
  letter-spacing: -0.02em;
  color: var(--plate-ink);
  max-width: 14ch;
  overflow-wrap: anywhere;
}

.hero h1 em {
  font-style: italic;
  color: var(--plate-accent);
}

.lead {
  margin: 0 0 2rem;
  font-size: 1.05rem;
  line-height: 1.62;
  color: var(--plate-muted-ink);
  max-width: 48ch;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
}

.btn {
  min-height: 44px;
  min-width: 44px;
  max-width: 100%;
  padding: 0.5rem 1.35rem;
  border-radius: 999px;
  font-family: var(--font-sans);
  font-size: 0.92rem;
  font-weight: 500;
  border: 1px solid var(--plate-ink);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  overflow-wrap: anywhere;
  text-decoration: none;
  transition: transform var(--dur-micro) var(--ease-editorial),
    background-color var(--dur-micro) var(--ease-editorial),
    color var(--dur-micro) var(--ease-editorial);
}

.btn:active {
  transform: scale(0.98);
}

.btn:focus-visible {
  outline: 2px solid var(--plate-accent);
  outline-offset: 3px;
}

.btn-primary {
  background: var(--plate-ink);
  color: var(--plate-surface);
}

.btn-ghost {
  background: transparent;
  color: var(--plate-ink);
  border-color: var(--plate-hairline);
}

.artifact-frame {
  background: var(--plate-surface);
  border: 1px solid var(--plate-hairline);
  border-radius: var(--radius-frame);
  box-shadow: var(--shadow-ambient);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.artifact-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  padding-bottom: 0.9rem;
  border-bottom: 1px solid var(--plate-hairline);
}

.artifact-title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--plate-ink);
}

.mono-readout {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
  color: var(--plate-muted-ink);
}

.mode-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.mode-btn {
  min-height: 40px;
  max-width: 100%;
  padding: 0.35rem 0.9rem;
  border-radius: 6px;
  border: 1px solid var(--plate-hairline);
  background: transparent;
  color: var(--plate-muted-ink);
  font-family: var(--font-mono);
  font-size: 0.78rem;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: background-color var(--dur-micro) var(--ease-editorial),
    color var(--dur-micro) var(--ease-editorial),
    border-color var(--dur-micro) var(--ease-editorial);
}

.mode-btn[aria-pressed="true"] {
  background: var(--plate-ink);
  color: var(--plate-surface);
  border-color: var(--plate-ink);
}

.mode-btn:focus-visible {
  outline: 2px solid var(--plate-accent);
  outline-offset: 2px;
}

.reading-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--plate-hairline);
}

.metric-label {
  display: block;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--plate-muted-ink);
  margin-bottom: 0.25rem;
}

.metric-value {
  display: block;
  font-family: var(--font-display);
  font-size: 2rem;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  color: var(--plate-ink);
}

.chapter {
  width: 100%;
  max-width: var(--max-measure);
  margin: 0 auto;
  padding: clamp(3rem, 7vw, 5.5rem) var(--space-gutter);
  border-top: 1px solid var(--plate-hairline);
}

.chapter h2 {
  margin: 0 0 1.25rem;
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(2rem, 3.8vw, 3rem);
  line-height: 1.08;
  max-width: 24ch;
}

.spine-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--plate-hairline);
}

.spine-list li {
  display: grid;
  grid-template-columns: minmax(150px, 240px) minmax(0, 1fr);
  gap: 1rem 2rem;
  padding: 1.2rem 0;
  border-bottom: 1px solid var(--plate-hairline);
}

.spine-key {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--plate-muted-ink);
}

.spine-desc {
  margin: 0;
  max-width: 60ch;
  color: var(--plate-ink);
}

[data-editorial-reveal] {
  opacity: 0;
  transform: translateY(14px);
  transition: opacity var(--dur-reveal) var(--ease-editorial),
    transform var(--dur-reveal) var(--ease-editorial);
}

[data-editorial-reveal][data-revealed="true"] {
  opacity: 1;
  transform: translateY(0);
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: 1fr;
    align-items: start;
  }
  .spine-list li {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .btn,
  .mode-btn,
  [data-editorial-reveal] {
    transition: none;
    opacity: 1;
    transform: none;
  }
}
`;
}

function buildStandaloneAppJs() {
  return `/**
 * app.js — Wires the optional WebGL2 shader, the motion helper,
 * and the demo product panel controls.
 */
import { mountOpticalVeil } from './shader.js';
import { initEditorialMotion } from './motion.js';

const PRESETS = {
  north: {
    label: 'North Daylight · 5600 K',
    luminance: '412 lx',
    refraction: '1.518 nD',
    accent: [0.604, 0.290, 0.141],
  },
  dusk: {
    label: 'Warm Tungsten · 3200 K',
    luminance: '238 lx',
    refraction: '1.524 nD',
    accent: [0.710, 0.345, 0.165],
  },
  conservatory: {
    label: 'Filtered Glass · 4800 K',
    luminance: '326 lx',
    refraction: '1.511 nD',
    accent: [0.275, 0.420, 0.318],
  },
};

const canvas = document.getElementById('optical-veil');
const veil = mountOpticalVeil(canvas);

const motion = initEditorialMotion({
  onScrollProgress(p) {
    veil.setScrollProgress(p);
  },
});

const readoutEl = document.getElementById('preset-readout');
const lumEl = document.getElementById('metric-lum');
const refEl = document.getElementById('metric-ref');
const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));

function applyPreset(key) {
  const preset = PRESETS[key] || PRESETS.north;
  if (readoutEl) readoutEl.textContent = preset.label;
  if (lumEl) lumEl.textContent = preset.luminance;
  if (refEl) refEl.textContent = preset.refraction;
  veil.setAccentColor(preset.accent);
  modeButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preset === key));
  });
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
});

const cycleBtn = document.getElementById('btn-cycle');
if (cycleBtn) {
  const keys = Object.keys(PRESETS);
  let idx = 0;
  cycleBtn.addEventListener('click', () => {
    idx = (idx + 1) % keys.length;
    applyPreset(keys[idx]);
  });
}

applyPreset('north');

window.addEventListener('pagehide', () => {
  motion.destroy();
  veil.destroy();
});
`;
}

function buildStandaloneIndexHtml(displayTitle) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${displayTitle} — Starter</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <section class="optical-stage">
    <canvas id="optical-veil" class="optical-veil" aria-hidden="true"></canvas>

    <header class="topbar">
      <a class="brand-mark" href="#top">${displayTitle}</a>
      <nav class="nav-links" aria-label="Primary">
        <a href="#spine">What's included</a>
        <a href="#artifact">Demo</a>
      </nav>
    </header>

    <main id="top" class="hero">
      <div>
        <p class="kicker">Forma UI v4 starter</p>
        <h1>Replace this headline with <em>your</em> promise.</h1>
        <p class="lead">
          This is placeholder structure. Choose a concept first, then replace the copy, palette, type and imagery, show the real product, and check desktop and mobile in headless Chrome.
        </p>
        <div class="actions">
          <button id="btn-cycle" type="button" class="btn btn-primary">Shift Light Condition</button>
          <a href="#spine" class="btn btn-ghost">What's in this starter</a>
        </div>
      </div>

      <aside id="artifact" class="artifact-frame" aria-label="Demo product panel">
        <div class="artifact-head">
          <h2 class="artifact-title">Demo panel</h2>
          <span id="preset-readout" class="mono-readout">North Daylight · 5600 K</span>
        </div>

        <div class="mode-strip" role="group" aria-label="Lighting preset">
          <button type="button" class="mode-btn" data-preset="north" aria-pressed="true">North</button>
          <button type="button" class="mode-btn" data-preset="dusk" aria-pressed="false">Tungsten</button>
          <button type="button" class="mode-btn" data-preset="conservatory" aria-pressed="false">Conservatory</button>
        </div>

        <div class="reading-grid">
          <div>
            <span class="metric-label">Ambient Illuminance</span>
            <span id="metric-lum" class="metric-value">412 lx</span>
          </div>
          <div>
            <span class="metric-label">Refractive Index</span>
            <span id="metric-ref" class="metric-value">1.518 nD</span>
          </div>
        </div>
      </aside>
    </main>
  </section>

  <section id="spine" class="chapter" data-editorial-reveal>
    <h2>What this starter includes.</h2>
    <ul class="spine-list">
      <li>
        <span class="spine-key">Type</span>
        <span class="spine-desc">Bundled OFL fonts as an offline fallback. Swap in a pairing that suits the concept and confirm it loads via document.fonts.</span>
      </li>
      <li>
        <span class="spine-key">Palette</span>
        <span class="spine-desc">Placeholder colour tokens. Replace them; prep_occlusion.mjs can sample a starting palette from a photograph. The WebGL2 shader is optional.</span>
      </li>
      <li>
        <span class="spine-key">Product</span>
        <span class="spine-desc">A small working panel stands in for the real product. Show the actual interface or object rather than icon grids or hand-drawn SVG hardware.</span>
      </li>
      <li>
        <span class="spine-key">Motion</span>
        <span class="spine-desc">Optional GSAP + ScrollTrigger helper with reduced-motion handling. Smooth scroll stays off unless the concept needs it. Verify with motion_check.mjs.</span>
      </li>
    </ul>
  </section>

  <script type="module" src="./app.js"></script>
</body>
</html>
`;
}

function buildVitePackageJson(slug) {
  return JSON.stringify(
    {
      name: slug,
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts: {
        dev: 'vite',
        build: 'vite build',
        preview: 'vite preview',
      },
      dependencies: {
        gsap: '^3.12.7',
        lenis: '^1.1.20',
        react: '^19.0.0',
        'react-dom': '^19.0.0',
      },
      devDependencies: {
        '@tailwindcss/vite': '^4.0.0',
        '@vitejs/plugin-react': '^4.3.4',
        tailwindcss: '^4.0.0',
        vite: '^6.1.0',
      },
    },
    null,
    2,
  ) + '\n';
}

function buildViteConfigJs() {
  return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
`;
}

function buildViteIndexHtml(displayTitle) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${displayTitle}</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
`;
}

function buildViteMainJsx() {
  return `import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
`;
}

function buildViteAppJsx(displayTitle) {
  return `import React, { useEffect, useRef, useState } from 'react';
import { mountOpticalVeil } from './lib/shader.js';
import { initEditorialMotion } from './lib/motion.js';

const PRESETS = {
  north: { label: 'North Daylight · 5600 K', lum: '412 lx', idx: '1.518 nD', accent: [0.604, 0.290, 0.141] },
  dusk: { label: 'Warm Tungsten · 3200 K', lum: '238 lx', idx: '1.524 nD', accent: [0.710, 0.345, 0.165] },
  conservatory: { label: 'Filtered Glass · 4800 K', lum: '326 lx', idx: '1.511 nD', accent: [0.275, 0.420, 0.318] },
};

export default function App() {
  const canvasRef = useRef(null);
  const veilRef = useRef(null);
  const [presetKey, setPresetKey] = useState('north');
  const active = PRESETS[presetKey];

  useEffect(() => {
    const veil = mountOpticalVeil(canvasRef.current);
    veilRef.current = veil;
    const motion = initEditorialMotion({
      onScrollProgress(p) {
        veil.setScrollProgress(p);
      },
    });
    return () => {
      motion.destroy();
      veil.destroy();
    };
  }, []);

  useEffect(() => {
    veilRef.current?.setAccentColor(active.accent);
  }, [active]);

  return (
    <div className="min-h-screen bg-[var(--plate-ground)] text-[var(--plate-ink)] font-sans antialiased">
      <section className="relative min-h-[100svh] overflow-hidden flex flex-col">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />

        <header className="relative z-10 w-full max-w-[74rem] mx-auto px-6 md:px-14 py-6 flex items-center justify-between border-b border-[var(--plate-hairline)]">
          <a href="#top" className="font-mono text-xs tracking-[0.14em] uppercase min-h-11 inline-flex items-center">
            ${displayTitle}
          </a>
          <nav className="flex items-center gap-6 text-sm text-[var(--plate-muted-ink)]" aria-label="Primary">
            <a href="#spine" className="min-h-11 inline-flex items-center hover:text-[var(--plate-ink)]">What's included</a>
            <a href="#bench" className="min-h-11 inline-flex items-center hover:text-[var(--plate-ink)]">Demo</a>
          </nav>
        </header>

        <main id="top" className="relative z-10 w-full max-w-[74rem] mx-auto px-6 md:px-14 py-14 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end flex-1">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs tracking-[0.1em] uppercase text-[var(--plate-muted-ink)] mb-4">
              Forma UI v4 starter · Vite + React + Tailwind v4
            </p>
            <h1 className="font-display text-5xl md:text-7xl leading-[0.98] tracking-tight mb-6 max-w-[14ch]">
              Replace this headline with <em className="italic text-[var(--plate-accent)]">your</em> promise.
            </h1>
            <p className="text-base md:text-lg text-[var(--plate-muted-ink)] max-w-[48ch] mb-8">
              Placeholder structure: starter tokens, bundled fallback fonts, an optional WebGL2 shader and an optional GSAP motion helper. Choose a concept, then replace all of it.
            </p>
          </div>

          <aside id="bench" className="lg:col-span-5 bg-[var(--plate-surface)] border border-[var(--plate-hairline)] rounded-[var(--radius-frame)] shadow-[var(--shadow-ambient)] p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[var(--plate-hairline)]">
              <h2 className="text-sm font-medium">Demo panel</h2>
              <span className="font-mono text-xs text-[var(--plate-muted-ink)] tabular-nums">{active.label}</span>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Lighting preset">
              {Object.keys(PRESETS).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={presetKey === key}
                  onClick={() => setPresetKey(key)}
                  className={\`min-h-10 px-3.5 rounded-md font-mono text-xs border transition-colors cursor-pointer \${
                    presetKey === key
                      ? 'bg-[var(--plate-ink)] text-[var(--plate-surface)] border-[var(--plate-ink)]'
                      : 'border-[var(--plate-hairline)] text-[var(--plate-muted-ink)]'
                  }\`}
                >
                  {key}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[var(--plate-hairline)]">
              <div>
                <span className="block font-mono text-xs text-[var(--plate-muted-ink)] mb-1">Ambient Illuminance</span>
                <span className="block font-display text-3xl tabular-nums">{active.lum}</span>
              </div>
              <div>
                <span className="block font-mono text-xs text-[var(--plate-muted-ink)] mb-1">Refractive Index</span>
                <span className="block font-display text-3xl tabular-nums">{active.idx}</span>
              </div>
            </div>
          </aside>
        </main>
      </section>

      <section id="spine" className="w-full max-w-[74rem] mx-auto px-6 md:px-14 py-16 border-t border-[var(--plate-hairline)]" data-editorial-reveal>
        <h2 className="font-display text-4xl mb-6">Replace this section.</h2>
        <p className="text-[var(--plate-muted-ink)] max-w-[60ch]">
          Build the page sections from your concept and copy: what the product is, proof it works, how it fits the reader's day, and one clear next step.
        </p>
      </section>
    </div>
  );
}
`;
}

function buildDesignMd(slug, displayTitle, stack, tokensRelPath) {
  return `# DESIGN.md — ${displayTitle}

> Starter written by Forma UI v4 init_editorial_stack.mjs (\`${stack}\`). Fill it in before building, and keep it current.

## 1. Concept
- **Project:** \`${slug}\`
- **Concept (one sentence):** _The idea that ties the page to this product, e.g. "the hero is a pull request, and the bot reviews it as you watch". It should fail the swap test: it would not work for a competitor._
- **Main subject:** _The one thing screen one shows — usually the real product, its interface, or its output._
- **Surface type:** Persuasion page. Tools and workspaces in the same product follow their own rules (no smooth scroll, no decorative motion).

## 2. Decisions
1. **Type:** _Pick a pairing that suits the concept. The bundled OFL fonts (\`Instrument Serif\`, \`Inter\`, \`JetBrains Mono\`) are an offline fallback, not a default. Load fonts locally with \`@font-face\` and confirm in \`inspect_page.mjs\` that they actually load._
2. **Colour:** _Where the palette comes from (product, brand, photograph, the user's moment). One accent for action and state. Edit the tokens in \`${tokensRelPath}\`; if the page is built around a photograph, \`prep_occlusion.mjs --analyze-only\` can sample a starting palette — check contrast yourself._
3. **Imagery:** _Source and single treatment. Show the real product (working HTML, a screenshot, a photograph). Don't draw physical products as flat inline \`<svg>\`._
4. **Motion:** _Only what the concept needs. The GSAP helper and WebGL shader in this starter are optional — delete them if unused. Smooth scroll (Lenis) is off unless there is a reason; never on tools, tables or forms. Verify with \`motion_check.mjs\`._

## 3. Tokens (\`${tokensRelPath}\`)
| Token | Role |
| --- | --- |
| \`--plate-ground\` | Page background |
| \`--plate-surface\` | Panels and cards |
| \`--plate-ink\` | Body text (≥ 4.5:1 against ground and surface) |
| \`--plate-muted-ink\` | Secondary text (≥ 4.5:1) |
| \`--plate-accent\` | The one accent: actions and state |
| \`--plate-hairline\` | Dividers |
| \`--plate-shadow-tint\` | Shadow colour |
| \`--ease-editorial\` | \`cubic-bezier(0.22, 1, 0.36, 1)\` — entrances |
| \`--ease-exit\` | \`cubic-bezier(0.55, 0, 1, 0.45)\` — exits |

## 4. Don't
- Let a display font silently fall back to a system font (the \`display-font-fallback\` lint should be empty).
- Draw physical products as flat inline \`<svg>\` (the \`crude-svg-hero-illustration\` advisory should be empty).
- Use gradient-clipped headlines, cards inside cards, rows of identical status pills, pastel icon tiles or decorative accent bars.
- Run WebGL without capping \`dpr <= 2\`, pausing offscreen (\`IntersectionObserver\`) and showing a still frame under \`prefers-reduced-motion: reduce\`.

## 5. Checks
\`\`\`bash
# Optional: sample a starting palette from a photograph
node skills/forma-landing/scripts/prep_occlusion.mjs ./plate.png --mode auto --analyze-only

# Screenshots, fonts, contrast, layout and copy stress
node skills/forma-ui/scripts/inspect_page.mjs ./index.html --size desktop,mobile --stress-probe

# Motion and reduced-motion
node skills/forma-motion/scripts/motion_check.mjs ./index.html --frames 8 --interval 60
\`\`\`
`;
}

function buildPlan(targetDir, stack, slug) {
  const displayTitle = titleFromSlug(slug);
  const { fontFiles, licenseFiles } = discoverBundledFonts();
  const isVite = stack === 'vite-react-tailwind';
  const fontsSubdir = isVite ? path.join('public', 'fonts') : 'fonts';
  const fontUrlPrefix = isVite ? '/fonts' : './fonts';
  const tokensRel = isVite ? 'src/styles/tokens.css' : 'tokens.css';

  const copies = [...fontFiles, ...licenseFiles].map((f) => ({
    from: f.full,
    to: path.join(targetDir, fontsSubdir, f.name),
    rel: path.posix.join(isVite ? 'public/fonts' : 'fonts', f.name),
  }));

  const writes = [];
  if (isVite) {
    writes.push(
      { rel: 'package.json', content: buildVitePackageJson(slug) },
      { rel: 'vite.config.js', content: buildViteConfigJs() },
      { rel: 'index.html', content: buildViteIndexHtml(displayTitle) },
      { rel: 'src/main.jsx', content: buildViteMainJsx() },
      { rel: 'src/App.jsx', content: buildViteAppJsx(displayTitle) },
      { rel: 'src/styles/tokens.css', content: buildTokensCss(fontFiles, { urlPrefix: fontUrlPrefix, tailwindV4: true }) },
      { rel: 'src/lib/motion.js', content: buildViteMotionJs() },
      { rel: 'src/lib/shader.js', content: buildShaderJs() },
      { rel: 'DESIGN.md', content: buildDesignMd(slug, displayTitle, stack, tokensRel) },
    );
  } else {
    writes.push(
      { rel: 'index.html', content: buildStandaloneIndexHtml(displayTitle) },
      { rel: 'tokens.css', content: buildTokensCss(fontFiles, { urlPrefix: fontUrlPrefix, tailwindV4: false }) },
      { rel: 'styles.css', content: buildStandaloneStylesCss() },
      { rel: 'motion.js', content: buildStandaloneMotionJs() },
      { rel: 'shader.js', content: buildShaderJs() },
      { rel: 'app.js', content: buildStandaloneAppJs() },
      { rel: 'DESIGN.md', content: buildDesignMd(slug, displayTitle, stack, tokensRel) },
    );
  }

  return {
    targetDir,
    stack,
    slug,
    displayTitle,
    bundledFontsFound: fontFiles.length,
    copies,
    writes: writes.map((w) => ({ ...w, to: path.join(targetDir, w.rel) })),
  };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (!opts.targetDir) {
    throw new Error('Missing required <target_dir> argument. Run with --help for usage.');
  }

  const targetDir = path.resolve(opts.targetDir);
  const slug = slugify(opts.name || path.basename(targetDir));
  const plan = buildPlan(targetDir, opts.stack, slug);

  if (opts.dryRun) {
    console.log(
      JSON.stringify(
        {
          dryRun: true,
          stack: plan.stack,
          name: plan.slug,
          targetDir: plan.targetDir,
          bundledFontsFound: plan.bundledFontsFound,
          filesToWrite: plan.writes.map((w) => w.rel),
          assetsToCopy: plan.copies.map((c) => c.rel),
        },
        null,
        2,
      ),
    );
    process.exit(0);
  }

  fs.mkdirSync(plan.targetDir, { recursive: true });
  for (const c of plan.copies) {
    fs.mkdirSync(path.dirname(c.to), { recursive: true });
    fs.copyFileSync(c.from, c.to);
  }
  for (const w of plan.writes) {
    fs.mkdirSync(path.dirname(w.to), { recursive: true });
    fs.writeFileSync(w.to, w.content, 'utf8');
  }

  console.log(`Scaffolded Forma UI v4 starter (${plan.stack}) -> ${plan.targetDir}`);
  console.log(`  Project: ${plan.displayTitle} (${plan.slug})`);
  console.log(`  Bundled fonts copied: ${plan.bundledFontsFound} (${plan.copies.length} asset file(s))`);
  console.log(`  Generated files (${plan.writes.length}): ${plan.writes.map((w) => w.rel).join(', ')}`);
  if (plan.stack === 'vite-react-tailwind') {
    console.log('  Next: cd <target_dir> && npm install && npm run dev');
  } else {
    console.log(`  Next: node skills/forma-ui/scripts/inspect_page.mjs ${path.join(plan.targetDir, 'index.html')} --size desktop,mobile`);
  }
}

try {
  main();
} catch (err) {
  console.error(`init_editorial_stack error: ${err.message}`);
  process.exit(1);
}
