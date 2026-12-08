#!/usr/bin/env node
/**
 * motion_check.mjs (v2.0) — Standalone zero-dependency Runtime Motion Accident
 * Inspector, Reversible One-Take Scroll-Film Capturer, and Static Motion Linter.
 *
 * Requires Node.js 22+ (native WebSocket, ESM, zero npm packages).
 * Chrome/Chromium/Edge auto-detected across macOS, Linux, Windows, or CHROME_PATH.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPPORTED_EXTS = new Set([
  '.html', '.htm', '.css', '.scss', '.less',
  '.js', '.mjs', '.cjs', '.ts', '.jsx', '.tsx', '.vue', '.svelte',
]);

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt',
  '.svelte-kit', '.venv', 'venv', '__pycache__', '.forma-ui', '.forma-motion',
]);

// Layout-thrashing properties for CSS transitions (exempts max-height / min-height accordions)
const TRANSITION_LAYOUT_PROPERTIES = new Set([
  'width', 'height', 'min-width', 'max-width',
  'top', 'left', 'right', 'bottom',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'font-size', 'border-width', 'gap', 'flex-basis',
]);

// Full layout properties inside @keyframes / WAAPI
const KEYFRAME_LAYOUT_PROPERTIES = new Set([
  ...TRANSITION_LAYOUT_PROPERTIES,
  'min-height', 'max-height',
]);

const LAYOUT_CAMEL_MAP = new Map([
  ['width', 'width'],
  ['height', 'height'],
  ['minWidth', 'min-width'],
  ['maxWidth', 'max-width'],
  ['top', 'top'],
  ['left', 'left'],
  ['right', 'right'],
  ['bottom', 'bottom'],
  ['margin', 'margin'],
  ['marginTop', 'margin-top'],
  ['marginRight', 'margin-right'],
  ['marginBottom', 'margin-bottom'],
  ['marginLeft', 'margin-left'],
  ['padding', 'padding'],
  ['paddingTop', 'padding-top'],
  ['paddingRight', 'padding-right'],
  ['paddingBottom', 'padding-bottom'],
  ['paddingLeft', 'padding-left'],
  ['fontSize', 'font-size'],
  ['borderWidth', 'border-width'],
  ['gap', 'gap'],
  ['flexBasis', 'flex-basis'],
]);

const INTERACTIVE_SELECTOR_RE =
  /(?:^|[\s,>+~])(button|a|input|select|textarea|summary|label)|(?::hover|:active|:focus|:focus-visible)|(?:\.|#)(?:btn|button|link|input|field|tab|pill|chip|menu|popover|tooltip|dropdown|dialog|modal|drawer|sheet|toggle|switch|card|item|nav|trigger)/i;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

const KEY_CODES = {
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13 },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Space: { key: ' ', code: 'Space', keyCode: 32 },
  ' ': { key: ' ', code: 'Space', keyCode: 32 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
};

/* -------------------------------------------------------------------------- */
/* CLI Parsing & Help                                                         */
/* -------------------------------------------------------------------------- */

function printHelp() {
  console.log(`Forma Motion Check (v2.0) — Runtime Motion Accident Inspector & Reversible Scroll-Film QA

Usage:
  node motion_check.mjs <target> [options]

Arguments:
  <target>                 HTML file, source file, directory, or http(s):// URL

Options:
  --audit                  Run live headless Chrome runtime accident inspector:
                           auto-discovers overlays/drawers/popovers/tabs/accordions & checks
                           overlay-no-exit, overlay-scale-zero, overlay-rapid-stuck,
                           overlay-timer-desync, overlay-focus, overlay-scroll-lock,
                           overlay-esc, overlay-exit-slower, non-uniform-scale,
                           scroll-flash-replay, reduced-motion-ignored & overlay-reduced
  --scroll-film <sel>      Capture 13-frame reversible One-Take Scroll Film (0%->100% across
                           12 frames + reversed 50% Frame #13), stitch scroll-film.png, and
                           compute reversibilityDelta (Frame #7 forward vs Frame #13 reverse)
  --action "<cmd>"         Repeatable runtime action before capture. Commands:
                             click:<sel> | hover:<sel> | spam:<sel> (5x clicks @ 50ms) |
                             key:<Key> | scroll:<y|pct%> | wait:<ms> | fill:<sel> <val>
  --timeline <ms>          Capture continuous real-time frames spanning <ms> milliseconds
  --steps "<cmds>"         Semicolon-separated interaction steps (backwards-compatible):
                             click <sel> | hover <sel> | fill <sel> <val> | type <sel> <val> |
                             press <key> | scroll <y> | wait <ms> | waitFor <sel>
  --frames <n>             Number of frames to capture (default: 10, range: 1..60)
  --interval <ms>          Delay between frames in ms (default: 40, range: 10..2000)
  --size <spec>            Viewport: desktop (1440x900), mobile (390x844),
                           tablet (768x1024), or WxH (default: desktop)
  --root <dir>             Explicit HTTP static-server root for local HTML targets
                           (decouples shared asset serving from --out; defaults to
                           nearest enclosing project root)
  --out <dir>              Output directory (default: .forma-motion/audit)
  --static-only            Run static motion linter only (skip headless Chrome)
  --dry-run                Validate arguments and print execution plan without running
  -h, --help               Show this help message

Examples:
  node motion_check.mjs ./index.html --audit --out .forma-motion/audit
  node motion_check.mjs .forma-ui/task/explore/dir-a.html --root . --audit --out .forma-ui/task/shots
  node motion_check.mjs ./index.html --scroll-film "#one-take-stage" --out .forma-motion/film
  node motion_check.mjs ./index.html --action "click:#open-drawer" --action "spam:#open-drawer" --timeline 500
  node motion_check.mjs ./src --static-only
`);
}

function parseViewport(spec = 'desktop') {
  const s = String(spec).trim().toLowerCase();
  if (s === 'desktop') return { label: 'desktop', width: 1440, height: 900, dpr: 1, isMobile: false };
  if (s === 'mobile') return { label: 'mobile', width: 390, height: 844, dpr: 2, isMobile: true };
  if (s === 'tablet') return { label: 'tablet', width: 768, height: 1024, dpr: 1, isMobile: false };
  const m = /^(\d+)x(\d+)$/.exec(s);
  if (m) {
    const width = Math.max(240, Math.min(3840, Number(m[1])));
    const height = Math.max(240, Math.min(2160, Number(m[2])));
    return { label: `${width}x${height}`, width, height, dpr: 1, isMobile: width <= 500 };
  }
  throw new Error(`Invalid --size "${spec}". Use desktop, mobile, tablet, or WxH (e.g. 1280x800).`);
}

function unquote(str) {
  if ((str.startsWith('"') && str.endsWith('"')) || (str.startsWith("'") && str.endsWith("'"))) {
    return str.slice(1, -1);
  }
  return str;
}

function parseSingleActionToken(trimmed) {
  // Support both `verb:arg` (--action style) and `verb arg` (--steps style)
  let action = '';
  let rest = '';
  const colonMatch = /^(click|hover|spam|key|press|scroll|wait|waitFor|fill|type):([\s\S]+)$/i.exec(trimmed);
  if (colonMatch) {
    action = colonMatch[1].toLowerCase();
    rest = colonMatch[2].trim();
  } else {
    const spaceMatch = /^(\S+)(?:\s+([\s\S]+))?$/.exec(trimmed);
    if (!spaceMatch) return null;
    action = spaceMatch[1].toLowerCase();
    rest = (spaceMatch[2] || '').trim();
  }

  if (action === 'fill' || action === 'type') {
    const argMatch = /^("[^"]+"|'[^']+'|\S+)(?:\s+([\s\S]*))?$/.exec(rest);
    if (!argMatch) throw new Error(`Step "${trimmed}" requires <selector> <value>.`);
    return { action, selector: unquote(argMatch[1]), value: unquote((argMatch[2] || '').trim()) };
  }
  if (action === 'click' || action === 'hover' || action === 'spam' || action === 'waitfor') {
    if (!rest) throw new Error(`Step "${trimmed}" requires a <selector>.`);
    return { action: action === 'waitfor' ? 'waitFor' : action, selector: unquote(rest) };
  }
  if (action === 'wait') {
    const num = Number(rest);
    if (!Number.isFinite(num)) throw new Error(`Step "${trimmed}" requires a numeric ms value.`);
    return { action: 'wait', value: num };
  }
  if (action === 'scroll') {
    if (/^\d+(?:\.\d+)?%$/.test(rest)) {
      return { action: 'scroll', percent: parseFloat(rest) / 100 };
    }
    const num = Number(rest);
    if (!Number.isFinite(num)) throw new Error(`Step "${trimmed}" requires a numeric y offset or percentage (e.g. 50%).`);
    return { action: 'scroll', value: num };
  }
  if (action === 'press' || action === 'key') {
    if (!rest) throw new Error(`Step "${trimmed}" requires a <key>.`);
    return { action: 'press', value: unquote(rest) };
  }
  throw new Error(`Unsupported step/action "${action}". Supported: click, hover, spam, key/press, fill, type, scroll, wait, waitFor.`);
}

function parseSteps(stepsRawList, actionsRawList) {
  const parsed = [];
  for (const raw of stepsRawList) {
    const stripped = /^[a-z0-9_-]+:\s+/i.test(raw) && !/^(click|hover|spam|key|fill|type|press|scroll|wait|waitFor)\b/i.test(raw)
      ? raw.replace(/^[a-z0-9_-]+:\s+/i, '')
      : raw;
    for (const segment of stripped.split(';')) {
      const trimmed = segment.trim();
      if (!trimmed) continue;
      const cmd = parseSingleActionToken(trimmed);
      if (cmd) parsed.push(cmd);
    }
  }
  for (const raw of actionsRawList) {
    for (const segment of raw.split(';')) {
      const trimmed = segment.trim();
      if (!trimmed) continue;
      const cmd = parseSingleActionToken(trimmed);
      if (cmd) parsed.push(cmd);
    }
  }
  return parsed;
}

function parseArgs(argv) {
  const args = {
    target: null,
    root: null,
    outDir: '.forma-motion/audit',
    size: 'desktop',
    stepsRaw: [],
    actionsRaw: [],
    frames: 10,
    framesExplicit: false,
    interval: 40,
    intervalExplicit: false,
    timelineMs: null,
    audit: false,
    scrollFilm: null,
    staticOnly: false,
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === '-h' || tok === '--help') {
      args.help = true;
    } else if (tok === '--static-only') {
      args.staticOnly = true;
    } else if (tok === '--dry-run') {
      args.dryRun = true;
    } else if (tok === '--audit') {
      args.audit = true;
    } else if (tok === '--scroll-film') {
      if (i + 1 >= argv.length) throw new Error('Missing selector for --scroll-film');
      args.scrollFilm = argv[++i];
    } else if (tok.startsWith('--scroll-film=')) {
      args.scrollFilm = tok.slice('--scroll-film='.length);
    } else if (tok === '--action') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --action');
      args.actionsRaw.push(argv[++i]);
    } else if (tok.startsWith('--action=')) {
      args.actionsRaw.push(tok.slice('--action='.length));
    } else if (tok === '--timeline') {
      if (i + 1 >= argv.length) throw new Error('Missing ms value for --timeline');
      args.timelineMs = Number(argv[++i]);
    } else if (tok.startsWith('--timeline=')) {
      args.timelineMs = Number(tok.slice('--timeline='.length));
    } else if (tok === '--root') {
      if (i + 1 >= argv.length) throw new Error('Missing directory for --root');
      args.root = argv[++i];
    } else if (tok.startsWith('--root=')) {
      args.root = tok.slice('--root='.length);
    } else if (tok === '--out') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --out');
      args.outDir = argv[++i];
    } else if (tok.startsWith('--out=')) {
      args.outDir = tok.slice('--out='.length);
    } else if (tok === '--size') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --size');
      args.size = argv[++i];
    } else if (tok.startsWith('--size=')) {
      args.size = tok.slice('--size='.length);
    } else if (tok === '--steps') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --steps');
      args.stepsRaw.push(argv[++i]);
    } else if (tok.startsWith('--steps=')) {
      args.stepsRaw.push(tok.slice('--steps='.length));
    } else if (tok === '--frames') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --frames');
      args.frames = Number(argv[++i]);
      args.framesExplicit = true;
    } else if (tok.startsWith('--frames=')) {
      args.frames = Number(tok.slice('--frames='.length));
      args.framesExplicit = true;
    } else if (tok === '--interval') {
      if (i + 1 >= argv.length) throw new Error('Missing value for --interval');
      args.interval = Number(argv[++i]);
      args.intervalExplicit = true;
    } else if (tok.startsWith('--interval=')) {
      args.interval = Number(tok.slice('--interval='.length));
      args.intervalExplicit = true;
    } else if (tok.startsWith('-')) {
      throw new Error(`Unknown option: ${tok}`);
    } else if (!args.target) {
      args.target = tok;
    } else {
      throw new Error(`Unexpected extra positional argument: ${tok}`);
    }
  }

  if (args.timelineMs !== null) {
    if (!Number.isFinite(args.timelineMs) || args.timelineMs < 40 || args.timelineMs > 15000) {
      throw new Error(`Invalid --timeline "${args.timelineMs}". Must be between 40 and 15000 ms.`);
    }
    args.timelineMs = Math.round(args.timelineMs);
    if (!args.framesExplicit) {
      args.frames = Math.min(24, Math.max(4, Math.round(args.timelineMs / args.interval) + 1));
    }
    if (!args.intervalExplicit && args.frames > 1) {
      args.interval = Math.max(15, Math.round(args.timelineMs / (args.frames - 1)));
    }
  }

  if (!Number.isFinite(args.frames) || args.frames < 1 || args.frames > 60) {
    throw new Error(`Invalid --frames "${args.frames}". Must be an integer between 1 and 60.`);
  }
  args.frames = Math.round(args.frames);

  if (!Number.isFinite(args.interval) || args.interval < 10 || args.interval > 2000) {
    throw new Error(`Invalid --interval "${args.interval}". Must be between 10 and 2000 ms.`);
  }
  args.interval = Math.round(args.interval);

  args.viewport = parseViewport(args.size);
  args.steps = parseSteps(args.stepsRaw, args.actionsRaw);
  return args;
}

/* -------------------------------------------------------------------------- */
/* Static Motion Linter                                                       */
/* -------------------------------------------------------------------------- */

function stripCssCommentsPreserveLines(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
}

function stripHtmlCommentsPreserveLines(html) {
  return html.replace(/<!--[\s\S]*?-->/g, (match) => match.replace(/[^\n]/g, ' '));
}

function stripJsCommentsPreserveLines(js) {
  let out = '';
  let i = 0;
  const len = js.length;
  while (i < len) {
    const ch = js[i];
    const next = js[i + 1];
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i++;
      while (i < len) {
        if (js[i] === '\\' && i + 1 < len) {
          out += js[i] + js[i + 1];
          i += 2;
          continue;
        }
        out += js[i];
        if (js[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < len && js[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < len) {
        if (js[i] === '*' && js[i + 1] === '/') {
          out += '  ';
          i += 2;
          break;
        }
        out += js[i] === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function hasJsReducedMotionHandling(jsSource) {
  const clean = stripJsCommentsPreserveLines(jsSource);
  return (
    /matchMedia\s*\([^)]*prefers-reduced-motion/i.test(clean) ||
    /@media[^{]*prefers-reduced-motion\s*:\s*reduce/i.test(clean) ||
    /\bprefersReducedMotion\s*\(/.test(clean)
  );
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function parseDurationMs(token) {
  const m = /^(\d+(?:\.\d+)?)(ms|s)$/i.exec(token.trim());
  if (!m) return null;
  const val = parseFloat(m[1]);
  return m[2].toLowerCase() === 's' ? val * 1000 : val;
}

function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseCssBlocks(rawCss, baseLine = 1) {
  const css = stripCssCommentsPreserveLines(rawCss);
  const rules = [];
  const len = css.length;
  const stack = [];

  function findMatchingBrace(startIdx) {
    let depth = 0;
    for (let j = startIdx; j < len; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') {
        depth--;
        if (depth === 0) return j;
      }
    }
    return len - 1;
  }

  function walk(start, end) {
    let cursor = start;
    while (cursor < end) {
      while (cursor < end && /\s/.test(css[cursor])) cursor++;
      if (cursor >= end) break;

      const headerStart = cursor;
      let braceIdx = -1;
      let semiIdx = -1;
      for (let j = cursor; j < end; j++) {
        if (css[j] === '{') { braceIdx = j; break; }
        if (css[j] === ';') { semiIdx = j; break; }
      }

      if (semiIdx !== -1 && (braceIdx === -1 || semiIdx < braceIdx)) {
        cursor = semiIdx + 1;
        continue;
      }
      if (braceIdx === -1) break;

      const header = css.slice(headerStart, braceIdx).trim();
      const closeIdx = findMatchingBrace(braceIdx);
      const bodyStart = braceIdx + 1;
      const bodyEnd = closeIdx;

      if (header.startsWith('@')) {
        const lower = header.toLowerCase();
        if (lower.startsWith('@keyframes') || lower.startsWith('@-webkit-keyframes')) {
          const name = header.replace(/^@(?:-\w+-)?keyframes\s+/i, '').trim();
          stack.push({ type: 'keyframes', header, name });
          walk(bodyStart, bodyEnd);
          stack.pop();
        } else if (lower.startsWith('@media') || lower.startsWith('@supports') || lower.startsWith('@layer') || lower.startsWith('@container')) {
          stack.push({ type: lower.startsWith('@media') ? 'media' : 'at', header });
          walk(bodyStart, bodyEnd);
          stack.pop();
        }
      } else {
        const body = css.slice(bodyStart, bodyEnd);
        const inReducedMotion = stack.some(
          (s) => s.type === 'media' && /prefers-reduced-motion\s*:\s*reduce/i.test(s.header)
        );
        const keyframeCtx = stack.find((s) => s.type === 'keyframes') || null;
        rules.push({
          selector: header,
          body,
          bodyOffset: bodyStart,
          line: baseLine + lineNumberAt(css, headerStart) - 1,
          inReducedMotion,
          inKeyframes: Boolean(keyframeCtx),
          keyframeName: keyframeCtx ? keyframeCtx.name : null,
        });
      }

      cursor = closeIdx + 1;
    }
  }

  walk(0, len);
  const hasReducedMotionMedia = /@media[^{]*prefers-reduced-motion\s*:\s*reduce/i.test(css);
  return { rules, hasReducedMotionMedia, cleanCss: css };
}

function parseDeclarations(body, cleanCss, bodyOffset, baseLine) {
  const decls = [];
  const regex = /([a-zA-Z-]+)\s*:\s*([^;{}]+)(?:;|$)/g;
  let m;
  while ((m = regex.exec(body)) !== null) {
    const prop = m[1].trim().toLowerCase();
    const value = m[2].trim();
    const absIdx = bodyOffset + m.index;
    const line = baseLine + lineNumberAt(cleanCss, absIdx) - 1;
    decls.push({ prop, value, line, raw: `${m[1].trim()}: ${value};` });
  }
  return decls;
}

function lintCssBlock(cssText, filePath, baseLine, state) {
  const { rules, hasReducedMotionMedia, cleanCss } = parseCssBlocks(cssText, baseLine);
  if (hasReducedMotionMedia) state.reducedMotionFound = true;

  for (const rule of rules) {
    const decls = parseDeclarations(rule.body, cleanCss, rule.bodyOffset, baseLine);
    const hasAnimationTimeline = decls.some((d) => d.prop === 'animation-timeline');
    const isInfiniteAnim = decls.some(
      (d) =>
        (d.prop === 'animation-iteration-count' && /\binfinite\b/i.test(d.value)) ||
        (d.prop === 'animation' && /\binfinite\b/i.test(d.value))
    );

    if (rule.inKeyframes) {
      state.hasMotionDefinitions = true;
      for (const d of decls) {
        if (KEYFRAME_LAYOUT_PROPERTIES.has(d.prop)) {
          state.findings.push({
            rule: 'layout-thrashing-animation',
            severity: 'warning',
            file: filePath,
            line: d.line,
            snippet: `@keyframes ${rule.keyframeName} { ${rule.selector} { ${d.raw} } }`,
            message: `Animating layout property "${d.prop}" inside @keyframes "${rule.keyframeName}" forces main-thread reflow every frame. Prefer transform or clip-path.`,
          });
        }
      }
      continue;
    }

    if (rule.inReducedMotion) continue;

    for (const d of decls) {
      if (d.prop === 'transition' || d.prop === 'transition-property') {
        const lowerVal = d.value.toLowerCase();
        if (lowerVal === 'none') continue;
        state.hasMotionDefinitions = true;

        const segments = splitTopLevelCommas(d.value);
        for (const seg of segments) {
          const tokens = seg.split(/\s+/).filter(Boolean);
          if (tokens.length === 0) continue;

          // Skip visibility 0ms state-machine switch (legitimate Recipe #3 pattern)
          if (tokens[0].toLowerCase() === 'visibility') continue;

          // 1. Check `transition: all` (warning in v2.0)
          if (tokens.some((t) => t.toLowerCase() === 'all')) {
            state.findings.push({
              rule: 'transition-all',
              severity: 'warning',
              file: filePath,
              line: d.line,
              snippet: d.raw,
              message: `Avoid "${d.prop}: all" on "${rule.selector}" — list explicit compositor properties (transform, opacity) instead.`,
            });
          }

          // 2. Check layout-thrashing properties (warning, exempting small max-height/min-height accordions)
          for (const tok of tokens) {
            const p = tok.toLowerCase();
            if (TRANSITION_LAYOUT_PROPERTIES.has(p)) {
              state.findings.push({
                rule: 'layout-thrashing-animation',
                severity: 'warning',
                file: filePath,
                line: d.line,
                snippet: d.raw,
                message: `Transitioning layout property "${p}" on "${rule.selector}" can trigger layout reflow. Prefer transform, clip-path: inset(), or fixed-width inner fade.`,
              });
            }
          }

          // 3. Advisory sluggish duration warning (>= 500ms)
          if (d.prop === 'transition') {
            const firstTimeTok = tokens.find((t) => /^\d+(?:\.\d+)?(ms|s)$/i.test(t));
            if (firstTimeTok) {
              const ms = parseDurationMs(firstTimeTok);
              if (ms !== null && ms >= 500) {
                const interactive = INTERACTIVE_SELECTOR_RE.test(rule.selector);
                state.findings.push({
                  rule: 'sluggish-duration',
                  severity: 'warning',
                  file: filePath,
                  line: d.line,
                  snippet: d.raw,
                  message: `Transition duration ${Math.round(ms)}ms on "${rule.selector}" may feel sluggish${interactive ? ' for an interactive control' : ''}. Target 45–80ms (press) or 160–320ms (surfaces).`,
                });
              }
            }
          }

          // 4. Advisory linear easing warning on non-visibility UI transitions
          if (tokens.some((t) => t.toLowerCase() === 'linear')) {
            state.findings.push({
              rule: 'linear-ui-easing',
              severity: 'warning',
              file: filePath,
              line: d.line,
              snippet: d.raw,
              message: `Linear easing on "${rule.selector}" creates an abrupt stop. Prefer cubic-bezier(0.22, 1, 0.36, 1) (enter) or cubic-bezier(0.55, 0, 1, 0.45) (exit).`,
            });
          }
        }
      } else if (d.prop === 'transition-duration') {
        state.hasMotionDefinitions = true;
        for (const seg of splitTopLevelCommas(d.value)) {
          const ms = parseDurationMs(seg);
          if (ms !== null && ms >= 500) {
            state.findings.push({
              rule: 'sluggish-duration',
              severity: 'warning',
              file: filePath,
              line: d.line,
              snippet: d.raw,
              message: `Transition duration ${Math.round(ms)}ms on "${rule.selector}" exceeds typical interactive budget (< 500ms).`,
            });
          }
        }
      } else if (d.prop === 'transition-timing-function') {
        state.hasMotionDefinitions = true;
        if (/\blinear\b/i.test(d.value)) {
          state.findings.push({
            rule: 'linear-ui-easing',
            severity: 'warning',
            file: filePath,
            line: d.line,
            snippet: d.raw,
            message: `Linear transition timing on "${rule.selector}" feels mechanical. Prefer cubic-bezier(0.22, 1, 0.36, 1).`,
          });
        }
      } else if (d.prop === 'animation' || d.prop === 'animation-name') {
        if (d.value.toLowerCase() !== 'none') {
          state.hasMotionDefinitions = true;
        }
        if (d.prop === 'animation' && !isInfiniteAnim && !hasAnimationTimeline) {
          for (const seg of splitTopLevelCommas(d.value)) {
            const tokens = seg.split(/\s+/).filter(Boolean);
            if (tokens.some((t) => t.toLowerCase() === 'linear')) {
              state.findings.push({
                rule: 'linear-ui-easing',
                severity: 'warning',
                file: filePath,
                line: d.line,
                snippet: d.raw,
                message: `Non-continuous animation on "${rule.selector}" uses linear easing. Reserve linear for infinite loops or scroll-driven animation-timeline.`,
              });
            }
          }
        }
      } else if (d.prop === 'animation-timing-function') {
        state.hasMotionDefinitions = true;
        if (!isInfiniteAnim && !hasAnimationTimeline && /\blinear\b/i.test(d.value)) {
          state.findings.push({
            rule: 'linear-ui-easing',
            severity: 'warning',
            file: filePath,
            line: d.line,
            snippet: d.raw,
            message: `Non-continuous animation timing on "${rule.selector}" uses linear easing.`,
          });
        }
      }
    }
  }
}

function lintMarkupAndScripts(content, filePath, ext, state) {
  const isMarkup = ext === '.html' || ext === '.htm' || ext === '.vue' || ext === '.svelte';
  const scanContent = isMarkup ? stripHtmlCommentsPreserveLines(content) : stripJsCommentsPreserveLines(content);

  if (isMarkup) {
    const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let m;
    while ((m = styleRe.exec(scanContent)) !== null) {
      const tagEnd = m.index + m[0].indexOf('>') + 1;
      const baseLine = lineNumberAt(scanContent, tagEnd);
      lintCssBlock(m[1], filePath, baseLine, state);
    }

    const scriptRe = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    while ((m = scriptRe.exec(scanContent)) !== null) {
      if (hasJsReducedMotionHandling(m[1])) {
        state.reducedMotionFound = true;
      }
    }

    const inlineRe = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    while ((m = inlineRe.exec(scanContent)) !== null) {
      const val = m[1] ?? m[2] ?? '';
      if (/transition|animation/i.test(val)) {
        const line = lineNumberAt(scanContent, m.index);
        lintCssBlock(`[inline-style] { ${val} }`, filePath, line, state);
      }
    }
  } else if (hasJsReducedMotionHandling(content)) {
    state.reducedMotionFound = true;
  }

  const classAttrRe = /\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g;
  let cm;
  while ((cm = classAttrRe.exec(scanContent)) !== null) {
    const classes = (cm[1] ?? cm[2] ?? cm[3] ?? '').split(/\s+/).filter(Boolean);
    const line = lineNumberAt(scanContent, cm.index);
    const hasSpinOrLoop = classes.some((c) => /^animate-(spin|pulse|ping|bounce)$/.test(c));

    for (const cls of classes) {
      if (/(?:^|:)motion-reduce:/.test(cls)) {
        state.reducedMotionFound = true;
      }
      if (cls === 'transition-all' || cls.endsWith(':transition-all')) {
        state.hasMotionDefinitions = true;
        state.findings.push({
          rule: 'transition-all',
          severity: 'warning',
          file: filePath,
          line,
          snippet: cls,
          message: `Avoid Tailwind "${cls}" — use "transition-transform", "transition-opacity", or "transition-colors" instead.`,
        });
      }
      if ((cls === 'ease-linear' || cls.endsWith(':ease-linear')) && !hasSpinOrLoop) {
        state.hasMotionDefinitions = true;
        state.findings.push({
          rule: 'linear-ui-easing',
          severity: 'warning',
          file: filePath,
          line,
          snippet: cls,
          message: `Avoid "${cls}" on non-continuous UI transitions. Use ease-out or a calibrated cubic-bezier.`,
        });
      }
      const durMatch = /(?:^|:)duration-(\d+|\[(\d+(?:\.\d+)?)(ms|s)\])$/.exec(cls);
      if (durMatch) {
        state.hasMotionDefinitions = true;
        const ms = durMatch[2]
          ? (durMatch[3] === 's' ? parseFloat(durMatch[2]) * 1000 : parseFloat(durMatch[2]))
          : parseInt(durMatch[1], 10);
        if (ms >= 500) {
          state.findings.push({
            rule: 'sluggish-duration',
            severity: 'warning',
            file: filePath,
            line,
            snippet: cls,
            message: `Tailwind "${cls}" (${Math.round(ms)}ms) exceeds crisp interactive budget (< 500ms).`,
          });
        }
      }
    }
  }

  if (ext === '.js' || ext === '.mjs' || ext === '.cjs' || ext === '.ts' || ext === '.jsx' || ext === '.tsx') {
    const waapiRe = /\.animate\s*\(\s*\[([\s\S]*?)\]/g;
    let wm;
    while ((wm = waapiRe.exec(scanContent)) !== null) {
      state.hasMotionDefinitions = true;
      const body = wm[1];
      const line = lineNumberAt(scanContent, wm.index);
      for (const [camel, cssName] of LAYOUT_CAMEL_MAP.entries()) {
        const propRe = new RegExp(`(?:['"]?${camel}['"]?|['"]${cssName}['"])\\s*:`, 'g');
        if (propRe.test(body)) {
          state.findings.push({
            rule: 'layout-thrashing-animation',
            severity: 'warning',
            file: filePath,
            line,
            snippet: `.animate([ ... ${camel}: ... ])`,
            message: `WAAPI animation mutates layout property "${cssName}". Prefer transform, clip-path, or opacity.`,
          });
        }
      }
    }

    const jsxTransRe = /\btransition\s*:\s*(['"`])([^'"`]+)\1/g;
    let jm;
    while ((jm = jsxTransRe.exec(scanContent)) !== null) {
      const line = lineNumberAt(scanContent, jm.index);
      lintCssBlock(`[jsx-style] { transition: ${jm[2]}; }`, filePath, line, state);
    }
  }
}

function collectSourceFiles(targetPath) {
  const stat = fs.statSync(targetPath);
  if (stat.isFile()) {
    const files = [path.resolve(targetPath)];
    const ext = path.extname(targetPath).toLowerCase();
    if (ext === '.html' || ext === '.htm') {
      const html = fs.readFileSync(targetPath, 'utf8');
      const dir = path.dirname(path.resolve(targetPath));
      const linkRe = /<link\b[^>]*rel\s*=\s*["']stylesheet["'][^>]*href\s*=\s*["']([^"']+)["'][^>]*>/gi;
      let m;
      while ((m = linkRe.exec(html)) !== null) {
        const href = m[1].split('?')[0].split('#')[0];
        if (/^(https?:|\/\/|data:)/i.test(href)) continue;
        const resolved = path.resolve(dir, href);
        if (fs.existsSync(resolved) && fs.statSync(resolved).isFile() && !files.includes(resolved)) {
          files.push(resolved);
        }
      }
    }
    return files;
  }

  const out = [];
  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && SUPPORTED_EXTS.has(path.extname(entry.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  walk(path.resolve(targetPath));
  return out;
}

function runStaticLint(files, rootBaseDir) {
  const state = {
    findings: [],
    hasMotionDefinitions: false,
    reducedMotionFound: false,
  };

  for (const absFile of files) {
    const rel = rootBaseDir ? path.relative(rootBaseDir, absFile) || path.basename(absFile) : path.basename(absFile);
    const ext = path.extname(absFile).toLowerCase();
    const content = fs.readFileSync(absFile, 'utf8');

    if (ext === '.css' || ext === '.scss' || ext === '.less') {
      lintCssBlock(content, rel, 1, state);
    } else {
      lintMarkupAndScripts(content, rel, ext, state);
    }
  }

  if (state.hasMotionDefinitions && !state.reducedMotionFound) {
    state.findings.push({
      rule: 'missing-reduced-motion',
      severity: 'error',
      file: files.length === 1 ? path.basename(files[0]) : (rootBaseDir || '.'),
      line: 1,
      snippet: '@media (prefers-reduced-motion: reduce) { ... }',
      message: 'Animations or transitions are defined without any @media (prefers-reduced-motion: reduce) fallback.',
    });
  }

  const seen = new Set();
  const deduped = [];
  for (const f of state.findings) {
    const key = `${f.rule}|${f.file}|${f.line}|${f.message}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(f);
    }
  }

  return {
    filesScanned: files.length,
    hasMotionDefinitions: state.hasMotionDefinitions,
    reducedMotionPresent: state.reducedMotionFound,
    findings: deduped,
  };
}

/* -------------------------------------------------------------------------- */
/* Chrome Auto-Detect & Minimal Self-Contained CDP Client                     */
/* -------------------------------------------------------------------------- */

function detectChromeBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const platform = process.platform;
  const candidates = [];

  if (platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'
    );
  } else if (platform === 'win32') {
    const local = process.env.LOCALAPPDATA || '';
    const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    candidates.push(
      path.join(pf, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(pf86, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(local, 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(pf, 'Microsoft\\Edge\\Application\\msedge.exe'),
      path.join(pf86, 'Microsoft\\Edge\\Application\\msedge.exe')
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
      '/snap/bin/chromium'
    );
  }

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }

  const pathDirs = (process.env.PATH || '').split(path.delimiter);
  const binNames = platform === 'win32'
    ? ['chrome.exe', 'msedge.exe']
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'];
  for (const dir of pathDirs) {
    for (const name of binNames) {
      const full = path.join(dir, name);
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

function resolveStaticServerRoot(htmlFilePath) {
  const absFile = path.resolve(htmlFilePath);
  const startDir = path.dirname(absFile);
  const markers = ['package.json', 'plugin.json', '.git', 'pnpm-workspace.yaml', 'pyproject.toml'];

  let dir = startDir;
  while (true) {
    for (const marker of markers) {
      if (fs.existsSync(path.join(dir, marker))) {
        return dir;
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  const cwd = path.resolve(process.cwd());
  if (absFile.startsWith(cwd + path.sep)) {
    return cwd;
  }
  return startDir;
}

function resolveEffectiveServeRoot(htmlFilePath, explicitRoot) {
  const autoRoot = resolveStaticServerRoot(htmlFilePath);
  if (!explicitRoot) {
    return { serveDir: autoRoot, warning: null };
  }
  const absRoot = path.resolve(explicitRoot);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
    throw new Error(`Invalid --root "${explicitRoot}": directory does not exist.`);
  }
  const absFile = path.resolve(htmlFilePath);
  let realRoot = absRoot;
  let realFile = absFile;
  try { realRoot = fs.realpathSync(absRoot); } catch {}
  try { realFile = fs.realpathSync(absFile); } catch {}

  if (realFile === realRoot || realFile.startsWith(realRoot + path.sep)) {
    return { serveDir: realRoot, resolvedHtmlFile: realFile, warning: null };
  }
  return {
    serveDir: autoRoot,
    resolvedHtmlFile: absFile,
    warning: `Warning: --root "${explicitRoot}" is not an ancestor of "${htmlFilePath}"; falling back to "${autoRoot}".`,
  };
}

function startLocalStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const absRoot = path.resolve(rootDir);
    const server = http.createServer((req, res) => {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safeRel = reqPath.replace(/^\/+/, '');
      let filePath = path.resolve(absRoot, safeRel || 'index.html');
      if (filePath !== absRoot && !filePath.startsWith(absRoot + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        if (reqPath === '/favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
        'Connection': 'close',
      });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        url: `http://127.0.0.1:${addr.port}`,
        close: () =>
          new Promise((r) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              r();
            };
            const timer = setTimeout(finish, 500);
            if (typeof timer.unref === 'function') timer.unref();
            try { server.closeIdleConnections?.(); } catch {}
            try { server.closeAllConnections?.(); } catch {}
            try {
              server.close(() => {
                clearTimeout(timer);
                finish();
              });
            } catch {
              clearTimeout(timer);
              finish();
            }
          }),
      });
    });
  });
}

async function launchChromeCdp() {
  const chromePath = detectChromeBinary();
  if (!chromePath) {
    throw new Error('Chrome/Chromium binary not found. Set CHROME_PATH or pass --static-only.');
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'forma-motion-chrome-'));
  const chromeArgs = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--use-mock-keychain',
    '--password-store=basic',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-default-apps',
    '--disable-extensions',
    '--disable-sync',
    '--disable-gpu-sandbox',
    '--metrics-recording-only',
    '--mute-audio',
    '--hide-scrollbars',
    'about:blank',
  ];

  const proc = spawn(chromePath, chromeArgs, {
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    try { proc.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };

  process.on('exit', cleanup);
  const onSig = () => { cleanup(); process.exit(130); };
  process.once('SIGINT', onSig);
  process.once('SIGTERM', onSig);

  const wsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for Chrome DevTools WebSocket.\n${stderrBuf.slice(-400)}`));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
      const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuf);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });

    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}.\n${stderrBuf.slice(-400)}`));
    });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', (err) => reject(new Error(`CDP WebSocket error: ${err?.message || 'connection failed'}`)), { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();

  ws.addEventListener('message', (ev) => {
    let msg;
    try {
      msg = JSON.parse(String(ev.data));
    } catch {
      return;
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject, timer } = pending.get(msg.id);
      clearTimeout(timer);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
      else resolve(msg.result);
    } else if (msg.method) {
      const fns = listeners.get(msg.method);
      if (fns) {
        for (const fn of fns) fn(msg.params, msg.sessionId);
      }
    }
  });

  function send(method, params = {}, sessionId = null, timeoutMs = 25000) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP call timed out: ${method}`));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify(payload));
    });
  }

  function on(method, fn) {
    if (!listeners.has(method)) listeners.set(method, new Set());
    listeners.get(method).add(fn);
    return () => listeners.get(method)?.delete(fn);
  }

  async function createSession(url = 'about:blank') {
    const { targetId } = await send('Target.createTarget', { url });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    await send('Runtime.enable', {}, sessionId);
    try { await send('Page.bringToFront', {}, sessionId); } catch {}
    return {
      targetId,
      sessionId,
      send: (method, params = {}, timeoutMs = 25000) => send(method, params, sessionId, timeoutMs),
      async evaluate(expression, awaitPromise = true) {
        const res = await send('Runtime.evaluate', {
          expression,
          returnByValue: true,
          awaitPromise,
        }, sessionId);
        if (res.exceptionDetails) {
          const text = res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS evaluation error';
          throw new Error(text);
        }
        return res.result?.value;
      },
      async close() {
        try { await send('Target.closeTarget', { targetId }); } catch {}
      },
    };
  }

  async function close() {
    process.removeListener('SIGINT', onSig);
    process.removeListener('SIGTERM', onSig);
    for (const { timer } of pending.values()) {
      clearTimeout(timer);
    }
    pending.clear();
    try { ws.close(); } catch {}
    cleanup();
  }

  return { send, on, createSession, close, chromePath };
}

/* -------------------------------------------------------------------------- */
/* Shared Page Helpers & Action Dispatch                                      */
/* -------------------------------------------------------------------------- */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function navigateAndSettle(cdp, page, url) {
  const loadPromise = new Promise((resolve) => {
    const off = cdp.on('Page.loadEventFired', (_params, sid) => {
      if (sid === page.sessionId) {
        off();
        resolve();
      }
    });
  });

  await page.send('Page.navigate', { url });
  await Promise.race([loadPromise, sleep(10000)]);

  await page.evaluate(`(async () => {
    if (document.fonts && document.fonts.ready) {
      try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch {}
    }
    await Promise.race([
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      new Promise((r) => setTimeout(r, 300)),
    ]);
  })()`);
}

async function getElementCenter(page, selector) {
  const info = await page.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return { found: false };
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return {
      found: true,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      width: r.width,
      height: r.height,
    };
  })()`);
  if (!info?.found) {
    throw new Error(`Selector not found for step: "${selector}"`);
  }
  return info;
}

async function dispatchKey(page, keyName) {
  const spec = KEY_CODES[keyName] || { key: keyName, code: keyName, keyCode: 0 };
  if (spec.key === 'Escape') {
    // In Chrome --headless=new on macOS, an un-prevented CDP Input.dispatchKeyEvent(Escape)
    // can trigger Chromium's browser-level IDC_STOP command and stall requestAnimationFrame.
    // Dispatching a composed bubbling KeyboardEvent on activeElement triggers all DOM/framework
    // listeners AND cleanly handles native <dialog open> cancel semantics without stalling rAF.
    await page.evaluate(`(() => {
      const target = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
      const init = { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true, composed: true };
      const kd = new KeyboardEvent('keydown', init);
      const notPrevented = target.dispatchEvent(kd);
      target.dispatchEvent(new KeyboardEvent('keyup', init));
      if (notPrevented) {
        const openDialog = document.querySelector('dialog[open]');
        if (openDialog) {
          const cancelEv = new Event('cancel', { cancelable: true });
          if (openDialog.dispatchEvent(cancelEv) && typeof openDialog.close === 'function') {
            openDialog.close();
          }
        }
      }
    })()`);
    return;
  }
  await page.send('Input.dispatchKeyEvent', {
    type: 'rawKeyDown',
    key: spec.key,
    code: spec.code,
    windowsVirtualKeyCode: spec.keyCode,
    nativeVirtualKeyCode: spec.keyCode,
  });
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key: spec.key,
    code: spec.code,
    windowsVirtualKeyCode: spec.keyCode,
    nativeVirtualKeyCode: spec.keyCode,
  });
}

async function dispatchClickPoint(page, x, y) {
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}

async function runStep(page, step) {
  if (step.action === 'wait') {
    await sleep(step.value);
    return;
  }
  if (step.action === 'waitFor') {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const exists = await page.evaluate(`Boolean(document.querySelector(${JSON.stringify(step.selector)}))`);
      if (exists) return;
      await sleep(50);
    }
    throw new Error(`Timed out waiting for selector "${step.selector}"`);
  }
  if (step.action === 'scroll') {
    if (typeof step.percent === 'number') {
      await page.evaluate(`(() => {
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: Math.round(maxY * ${step.percent}), behavior: 'instant' });
      })()`);
    } else {
      await page.evaluate(`window.scrollTo({ top: ${Number(step.value)}, behavior: 'instant' })`);
    }
    return;
  }
  if (step.action === 'hover') {
    const { x, y } = await getElementCenter(page, step.selector);
    await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    return;
  }
  if (step.action === 'click') {
    const { x, y } = await getElementCenter(page, step.selector);
    await dispatchClickPoint(page, x, y);
    return;
  }
  if (step.action === 'spam') {
    const { x, y } = await getElementCenter(page, step.selector);
    for (let k = 0; k < 5; k++) {
      await dispatchClickPoint(page, x, y);
      if (k < 4) await sleep(50);
    }
    return;
  }
  if (step.action === 'fill') {
    await page.evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(step.selector)});
      if (!el) throw new Error('Selector not found: ' + ${JSON.stringify(step.selector)});
      el.scrollIntoView({ block: 'center', inline: 'instant' });
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, ${JSON.stringify(step.value)});
      else el.value = ${JSON.stringify(step.value)};
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    return;
  }
  if (step.action === 'type') {
    await getElementCenter(page, step.selector);
    await page.evaluate(`document.querySelector(${JSON.stringify(step.selector)})?.focus()`);
    await page.send('Input.insertText', { text: step.value });
    return;
  }
  if (step.action === 'press') {
    await dispatchKey(page, step.value);
  }
}

/* -------------------------------------------------------------------------- */
/* In-Chrome <canvas> Contact Sheet & Reversible Scroll-Film Renderer         */
/* -------------------------------------------------------------------------- */

async function computeDiffsAndBuildContactSheet(cdp, frames, meta) {
  const scratch = await cdp.createSession('about:blank');
  try {
    const payload = JSON.stringify({ frames, meta });
    const result = await scratch.evaluate(`(async () => {
      const { frames, meta } = ${payload};
      const loadImg = (b64) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to decode captured frame PNG'));
        img.src = 'data:image/png;base64,' + b64;
      });

      const imgs = await Promise.all(frames.map((f) => loadImg(f.base64)));
      const srcW = imgs[0].naturalWidth || meta.viewport.width;
      const srcH = imgs[0].naturalHeight || meta.viewport.height;

      const cmpW = Math.min(360, srcW);
      const cmpH = Math.max(1, Math.round((srcH / srcW) * cmpW));
      const cmpCanvas = document.createElement('canvas');
      cmpCanvas.width = cmpW;
      cmpCanvas.height = cmpH;
      const cmpCtx = cmpCanvas.getContext('2d', { willReadFrequently: true });

      const buffers = imgs.map((img) => {
        cmpCtx.clearRect(0, 0, cmpW, cmpH);
        cmpCtx.drawImage(img, 0, 0, cmpW, cmpH);
        return new Uint8ClampedArray(cmpCtx.getImageData(0, 0, cmpW, cmpH).data);
      });

      const totalPixels = cmpW * cmpH;
      function diffBuffers(bufA, bufB) {
        let changedPixels = 0;
        let totalAbs = 0;
        for (let p = 0; p < bufB.length; p += 4) {
          const sum = Math.abs(bufB[p] - bufA[p]) + Math.abs(bufB[p + 1] - bufA[p + 1]) + Math.abs(bufB[p + 2] - bufA[p + 2]);
          totalAbs += sum;
          if (sum > 18) changedPixels++;
        }
        const diffRatio = Number((changedPixels / totalPixels).toFixed(6));
        const meanAbsDiff = Number((totalAbs / (totalPixels * 3 * 255)).toFixed(6));
        return {
          diffRatio,
          meanAbsDiff,
          changed: diffRatio > 0.0002 || meanAbsDiff > 0.0005,
        };
      }

      const frameDiffs = [];
      for (let i = 1; i < buffers.length; i++) {
        const d = diffBuffers(buffers[i - 1], buffers[i]);
        frameDiffs.push({
          fromFrame: i - 1,
          toFrame: i,
          fromMs: frames[i - 1].elapsedMs,
          toMs: frames[i].elapsedMs,
          deltaMs: frames[i].elapsedMs - frames[i - 1].elapsedMs,
          diffRatio: d.diffRatio,
          meanAbsDiff: d.meanAbsDiff,
          changed: d.changed,
        });
      }

      let reversibilityDelta = null;
      if (meta.isScrollFilm && buffers.length >= 13) {
        const d = diffBuffers(buffers[6], buffers[12]); // Frame #7 (50% fwd) vs Frame #13 (50% rev)
        reversibilityDelta = {
          forwardFrame: 7,
          reverseFrame: 13,
          diffRatio: d.diffRatio,
          meanAbsDiff: d.meanAbsDiff,
          reversible: d.diffRatio <= 0.015 && d.meanAbsDiff <= 0.01,
        };
      }

      const activeTransitions = frameDiffs.filter((d) => d.changed).length;
      const motionDetected = activeTransitions > 0;

      // Render crisp dark-studio contact sheet
      const isPortrait = srcH > srcW;
      const cols = meta.isScrollFilm
        ? 5
        : Math.min(frames.length, isPortrait ? 5 : (frames.length <= 4 ? frames.length : 5));
      const rows = Math.ceil(frames.length / cols);
      const tileW = isPortrait ? 240 : 340;
      const tileImgH = Math.max(80, Math.round((srcH / srcW) * tileW));
      const captionH = 34;
      const tileH = tileImgH + captionH;
      const pad = 20;
      const gap = 14;
      const headerH = 62;

      const sheetW = pad * 2 + cols * tileW + (cols - 1) * gap;
      const sheetH = pad * 2 + headerH + rows * tileH + (rows - 1) * gap;

      const canvas = document.createElement('canvas');
      canvas.width = sheetW;
      canvas.height = sheetH;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#111214';
      ctx.fillRect(0, 0, sheetW, sheetH);

      ctx.fillStyle = '#181A1E';
      ctx.fillRect(pad, pad, sheetW - pad * 2, headerH - 12);
      ctx.strokeStyle = '#2A2D34';
      ctx.lineWidth = 1;
      ctx.strokeRect(pad + 0.5, pad + 0.5, sheetW - pad * 2 - 1, headerH - 13);

      ctx.fillStyle = '#F4F3EF';
      ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const titleText = meta.isScrollFilm
        ? 'FORMA MOTION · ONE-TAKE SCROLL FILM (0% → 100% → 50% REV)'
        : 'FORMA MOTION · CONTACT SHEET';
      ctx.fillText(titleText, pad + 14, pad + 22);

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      const subtitle = meta.isScrollFilm
        ? (meta.targetLabel + '  |  ' + meta.selector + '  |  ' + meta.viewport.width + 'x' + meta.viewport.height + '  |  13 frames')
        : (meta.targetLabel + '  |  ' + meta.viewport.width + 'x' + meta.viewport.height + '  |  ' + frames.length + ' frames @ ' + meta.intervalMs + 'ms target  |  span ' + meta.durationMs + 'ms');
      ctx.fillText(subtitle, pad + 14, pad + 40);

      let badgeText;
      let badgeOk;
      if (meta.isScrollFilm && reversibilityDelta) {
        badgeOk = reversibilityDelta.reversible;
        badgeText = (badgeOk ? 'REVERSIBLE' : 'DRIFT DETECTED') +
          ' (#7 vs #13 Δ ' + (reversibilityDelta.diffRatio * 100).toFixed(2) + '%)';
      } else {
        badgeOk = motionDetected;
        badgeText = motionDetected
          ? ('MOTION DETECTED (' + activeTransitions + '/' + frameDiffs.length + ' steps)')
          : 'STATIC (0 FRAME DELTAS)';
      }

      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const badgeW = ctx.measureText(badgeText).width + 20;
      const bx = sheetW - pad - badgeW - 12;
      const by = pad + 14;
      ctx.fillStyle = badgeOk ? '#153026' : '#351D1D';
      ctx.fillRect(bx, by, badgeW, 24);
      ctx.strokeStyle = badgeOk ? '#2D7A5B' : '#9B3B3B';
      ctx.strokeRect(bx + 0.5, by + 0.5, badgeW - 1, 23);
      ctx.fillStyle = badgeOk ? '#7BE3B5' : '#F49797';
      ctx.fillText(badgeText, bx + 10, by + 16);

      for (let i = 0; i < imgs.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (tileW + gap);
        const y = pad + headerH + row * (tileH + gap);

        ctx.fillStyle = '#181A1E';
        ctx.fillRect(x, y, tileW, tileH);
        ctx.drawImage(imgs[i], x, y, tileW, tileImgH);

        ctx.fillStyle = '#2A2D34';
        ctx.fillRect(x, y + tileImgH, tileW, 1);

        ctx.fillStyle = '#F4F3EF';
        ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
        const frameNum = '#' + String(i + 1).padStart(2, '0');
        const leftLabel = frames[i].label || ('t=' + frames[i].elapsedMs + 'ms');
        ctx.fillText(frameNum + '  ' + leftLabel, x + 10, y + tileImgH + 21);

        let rightLabel;
        let highlight = false;
        if (meta.isScrollFilm && i === 12 && reversibilityDelta) {
          rightLabel = 'vs #07 Δ ' + (reversibilityDelta.diffRatio * 100).toFixed(2) + '%';
          highlight = reversibilityDelta.reversible;
        } else if (meta.isScrollFilm && i === 6) {
          rightLabel = 'FWD 50% REF';
          highlight = true;
        } else {
          const diff = i === 0 ? null : frameDiffs[i - 1];
          rightLabel = i === 0 ? 'baseline' : ('Δ ' + (diff.diffRatio * 100).toFixed(2) + '%');
          highlight = Boolean(diff && diff.changed);
        }

        ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
        const dw = ctx.measureText(rightLabel).width;
        ctx.fillStyle = (meta.isScrollFilm && i === 12 && reversibilityDelta && !reversibilityDelta.reversible)
          ? '#F49797'
          : (highlight ? '#7BE3B5' : '#8B92A0');
        ctx.fillText(rightLabel, x + tileW - dw - 10, y + tileImgH + 21);

        ctx.strokeStyle = (meta.isScrollFilm && (i === 6 || i === 12))
          ? (reversibilityDelta && !reversibilityDelta.reversible && i === 12 ? '#9B3B3B' : '#3E8E6E')
          : (highlight ? '#365E4D' : '#2A2D34');
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tileW - 1, tileH - 1);
      }

      const dataUrl = canvas.toDataURL('image/png');
      return {
        frameDiffs,
        motionDetected,
        activeTransitions,
        reversibilityDelta,
        contactSheetBase64: dataUrl.slice('data:image/png;base64,'.length),
        sheetWidth: sheetW,
        sheetHeight: sheetH,
      };
    })()`);
    return result;
  } finally {
    await scratch.close();
  }
}

/* -------------------------------------------------------------------------- */
/* v2.0 Runtime Motion Accident Inspector (`--audit`)                         */
/* -------------------------------------------------------------------------- */

const IN_PAGE_AUDIT_HELPERS = `
(() => {
  if (window.__fmAudit) return;

  function cssPath(el) {
    if (!el || el.nodeType !== 1) return '(unknown)';
    if (el.id) return '#' + CSS.escape(el.id);
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute('role');
    if (role) return tag + '[role="' + role + '"]';
    const cls = Array.from(el.classList || []).filter((c) => !/^is-|^open$|^active$|^show$/.test(c)).slice(0, 2);
    if (cls.length) return tag + '.' + cls.map((c) => CSS.escape(c)).join('.');
    return tag;
  }

  function parseMatrix(transform) {
    if (!transform || transform === 'none') return { sx: 1, sy: 1, tx: 0, ty: 0 };
    const m2 = /^matrix\\(([^)]+)\\)$/.exec(transform);
    if (m2) {
      const [a, b, c, d, tx, ty] = m2[1].split(',').map((n) => parseFloat(n.trim()));
      return {
        sx: Math.hypot(a, b),
        sy: Math.hypot(c, d),
        tx: tx || 0,
        ty: ty || 0,
      };
    }
    const m3 = /^matrix3d\\(([^)]+)\\)$/.exec(transform);
    if (m3) {
      const v = m3[1].split(',').map((n) => parseFloat(n.trim()));
      return {
        sx: Math.hypot(v[0], v[1], v[2]),
        sy: Math.hypot(v[4], v[5], v[6]),
        tx: v[12] || 0,
        ty: v[13] || 0,
      };
    }
    return { sx: 1, sy: 1, tx: 0, ty: 0 };
  }

  function parseDurationListMs(str) {
    if (!str) return 0;
    let maxMs = 0;
    for (const part of String(str).split(',')) {
      const t = part.trim();
      const m = /^(\\d+(?:\\.\\d+)?)(ms|s)$/i.exec(t);
      if (m) {
        const ms = m[2].toLowerCase() === 's' ? parseFloat(m[1]) * 1000 : parseFloat(m[1]);
        if (ms > maxMs) maxMs = ms;
      }
    }
    return maxMs;
  }

  function isElementVisiblyShown(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    if (parseFloat(cs.opacity) < 0.05) return false;
    if (el.hasAttribute('hidden') && cs.display === 'none') return false;
    const r = el.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) return false;
    // Check if completely off-viewport (e.g. closed drawer translated translateX(100%))
    if (r.right <= 2 || r.left >= window.innerWidth - 2 || r.bottom <= 2 || r.top >= window.innerHeight - 2) {
      return false;
    }
    return true;
  }

  function isOverlayCandidate(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'html' || tag === 'body' || tag === 'script' || tag === 'style' || tag === 'header' || tag === 'nav' || tag === 'main' || tag === 'footer') return false;
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (tag === 'dialog' || role === 'dialog' || role === 'alertdialog' || role === 'menu' || role === 'listbox' || role === 'tooltip') return true;
    if (el.getAttribute('aria-modal') === 'true') return true;
    const cs = getComputedStyle(el);
    const idCls = (el.id + ' ' + (typeof el.className === 'string' ? el.className : '')).toLowerCase();
    const looksOverlayName = /(modal|dialog|drawer|sheet|popover|tooltip|dropdown|overlay|menu|lightbox|detail-panel)/.test(idCls);
    if (looksOverlayName && (cs.position === 'fixed' || cs.position === 'absolute' || tag === 'dialog')) return true;
    if (cs.position === 'fixed') {
      const z = parseInt(cs.zIndex, 10) || 0;
      const r = el.getBoundingClientRect();
      if (z >= 10 && r.width >= 120 && r.height >= 60) return true;
    }
    return false;
  }

  function pickSurfaceElement(overlayRoot) {
    // If overlayRoot is a full-viewport backdrop wrapper, pick the inner panel/dialog surface
    // Use offsetWidth/offsetHeight so scale(0) animations or off-edge transforms don't hide the real surface!
    const r = overlayRoot.getBoundingClientRect();
    const isFullViewport = r.width >= window.innerWidth * 0.92 && r.height >= window.innerHeight * 0.92;
    if (!isFullViewport) return overlayRoot;
    const inner = overlayRoot.querySelector(
      '[role="dialog"], .drawer-panel, .dialog-surface, .modal-card, .modal-panel, .modal-dialog, .modal-content, .sheet, .drawer, .panel, form, article, section'
    );
    if (inner && inner.offsetWidth >= 100 && inner.offsetHeight >= 40) return inner;
    for (const child of overlayRoot.children) {
      if (child.offsetWidth >= 120 && child.offsetHeight >= 60 && child.offsetWidth < window.innerWidth * 0.96) return child;
    }
    return overlayRoot;
  }

  function hasDistortableContent(el) {
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 16) return false;
    if (el.querySelector('img, svg, video, canvas, picture')) return true;
    const txt = (el.textContent || '').trim();
    return txt.length > 0;
  }

  function scanNonUniformScale() {
    const hits = [];
    const seen = new Set();
    const checkEl = (el) => {
      if (!el || el.nodeType !== 1 || seen.has(el)) return;
      seen.add(el);
      if (!hasDistortableContent(el)) return;
      const cs = getComputedStyle(el);
      if (!cs.transform || cs.transform === 'none') return;
      const { sx, sy } = parseMatrix(cs.transform);
      if (sx > 0.05 && sy > 0.05 && Math.abs(sx / sy - 1) > 0.08) {
        hits.push({ selector: cssPath(el), sx: Number(sx.toFixed(3)), sy: Number(sy.toFixed(3)) });
      }
    };
    for (const anim of document.getAnimations()) {
      const target = anim.effect && anim.effect.target;
      if (target) checkEl(target);
    }
    const nodes = document.querySelectorAll('section, article, div, figure, aside, main, dialog, [role="dialog"], img, svg');
    const cap = Math.min(nodes.length, 400);
    for (let i = 0; i < cap; i++) {
      checkEl(nodes[i]);
    }
    return hits;
  }

  function isModalOrDrawer(overlayRoot, surfaceEl) {
    const role = (overlayRoot.getAttribute('role') || surfaceEl.getAttribute('role') || '').toLowerCase();
    if (overlayRoot.tagName === 'DIALOG' || role === 'dialog' || role === 'alertdialog') return true;
    if (overlayRoot.getAttribute('aria-modal') === 'true' || surfaceEl.getAttribute('aria-modal') === 'true') return true;
    const idCls = (overlayRoot.id + ' ' + overlayRoot.className + ' ' + surfaceEl.id + ' ' + surfaceEl.className).toLowerCase();
    if (/(modal|dialog|drawer|sheet|lightbox)/.test(idCls)) return true;
    const r = overlayRoot.getBoundingClientRect();
    if (getComputedStyle(overlayRoot).position === 'fixed' && (r.width >= window.innerWidth * 0.7 || r.height >= window.innerHeight * 0.7)) {
      return true;
    }
    return false;
  }

  function findCloseButton(overlayRoot) {
    const candidates = overlayRoot.querySelectorAll('button, [role="button"], [data-close], [data-close-overlay], [data-dismiss]');
    for (const btn of candidates) {
      if (!isElementVisiblyShown(btn)) continue;
      const label = ((btn.getAttribute('aria-label') || '') + ' ' + (btn.textContent || '') + ' ' + btn.id + ' ' + btn.className).toLowerCase();
      if (/close|cancel|dismiss|×|✕|&times;|done|back/.test(label) || btn.hasAttribute('data-close') || btn.hasAttribute('data-close-overlay')) {
        return btn;
      }
    }
    return null;
  }

  window.__fmAudit = {
    cssPath,
    parseMatrix,
    parseDurationListMs,
    isElementVisiblyShown,
    isOverlayCandidate,
    pickSurfaceElement,
    scanNonUniformScale,
    isModalOrDrawer,
    findCloseButton,
    _overlayMap: new Map(),
    _nextKey: 1,

    registerElement(el) {
      for (const [k, v] of this._overlayMap.entries()) {
        if (v === el) return k;
      }
      const key = 'ov_' + (this._nextKey++);
      this._overlayMap.set(key, el);
      return key;
    },

    getElement(key) {
      return this._overlayMap.get(key) || null;
    },

    snapshotVisibleOverlays() {
      const visible = new Set();
      for (const el of document.querySelectorAll('*')) {
        if (isOverlayCandidate(el) && isElementVisiblyShown(el)) {
          visible.add(el);
        }
      }
      this._beforeVisible = visible;
    },

    discoverTriggers() {
      const results = [];
      const seen = new Set();
      const overlayTriggerRe = /open|drawer|modal|dialog|popover|menu|sheet|configure|create|detail|preview|spec|inspect|expand|revoke|quick|new|add|more|info|share|toggle/i;
      const closeRe = /^(close|cancel|dismiss|×|✕|ok|confirm|submit|save)$/i;

      const all = document.querySelectorAll('button, [role="button"], [aria-haspopup], [aria-controls], [aria-expanded], summary, [role="tab"], [data-open], [data-drawer], [data-modal], [data-popover], [data-target]');
      for (const el of all) {
        if (seen.has(el)) continue;
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
        if (!isElementVisiblyShown(el)) continue;
        // Skip controls inside already-open hidden/overlay templates
        if (el.closest('dialog:not([open]), [aria-hidden="true"]')) continue;

        const text = (el.textContent || '').trim().slice(0, 60);
        if (closeRe.test(text)) continue;

        const role = (el.getAttribute('role') || '').toLowerCase();
        const tag = el.tagName.toLowerCase();
        const metaStr = el.id + ' ' + (typeof el.className === 'string' ? el.className : '') + ' ' + text + ' ' + (el.getAttribute('aria-label') || '');

        let priority = 0;
        let kind = 'button';
        if (el.hasAttribute('aria-haspopup') || el.hasAttribute('aria-controls') || el.hasAttribute('data-open') || el.hasAttribute('data-drawer') || el.hasAttribute('data-modal') || el.hasAttribute('data-popover')) {
          priority = 100;
          kind = 'overlay-trigger';
        } else if (overlayTriggerRe.test(metaStr)) {
          priority = 80;
          kind = 'overlay-trigger';
        } else if (role === 'tab') {
          priority = 50;
          kind = 'tab';
        } else if (tag === 'summary' || el.hasAttribute('aria-expanded')) {
          priority = 45;
          kind = 'accordion';
        } else if (tag === 'button' || role === 'button') {
          priority = 30;
          kind = 'button';
        }

        if (priority > 0) {
          seen.add(el);
          const key = this.registerElement(el);
          results.push({ key, selector: cssPath(el), text, kind, priority });
        }
      }

      results.sort((a, b) => b.priority - a.priority);
      // Keep top 12 distinct interactive triggers (prioritizing overlay triggers, then 2 tabs, 2 accordions)
      const picked = [];
      let tabs = 0, accs = 0;
      for (const r of results) {
        if (r.kind === 'tab' && ++tabs > 2) continue;
        if (r.kind === 'accordion' && ++accs > 2) continue;
        picked.push(r);
        if (picked.length >= 12) break;
      }
      return picked;
    },

    startEnterProbe() {
      const before = this._beforeVisible || new Set();
      const t0 = performance.now();
      const probe = {
        running: true,
        overlayEl: null,
        surfaceEl: null,
        samples: [],
        scaleZeroDetected: false,
        scaleZeroMin: 1,
        nonUniformHits: [],
        enterDurationMs: 0,
      };
      this._activeProbe = probe;

      const tick = () => {
        if (!probe.running) return;
        const dt = Math.round(performance.now() - t0);

        if (!probe.overlayEl) {
          // Find newly visible overlay candidate
          const candidates = [];
          for (const el of document.querySelectorAll('*')) {
            if (!before.has(el) && isOverlayCandidate(el) && isElementVisiblyShown(el)) {
              candidates.push(el);
            }
          }
          // Prefer outermost overlay candidate if nested
          if (candidates.length > 0) {
            const topMost = candidates.find((c) => !candidates.some((other) => other !== c && other.contains(c))) || candidates[0];
            probe.overlayEl = topMost;
            probe.surfaceEl = pickSurfaceElement(topMost);
          }
        }

        if (probe.surfaceEl) {
          const target = probe.surfaceEl;
          const cs = getComputedStyle(target);
          const csRoot = getComputedStyle(probe.overlayEl);
          const m = parseMatrix(cs.transform);
          const opacity = parseFloat(cs.opacity);
          const transDur = Math.max(parseDurationListMs(cs.transitionDuration), parseDurationListMs(csRoot.transitionDuration));
          const animDur = Math.max(parseDurationListMs(cs.animationDuration), parseDurationListMs(csRoot.animationDuration));
          let runningAnimDur = 0;

          // Check keyframes of running Web Animations / CSS Animations for scale(0) & true enter duration
          for (const elCheck of [probe.overlayEl, target]) {
            if (!elCheck || typeof elCheck.getAnimations !== 'function') continue;
            for (const anim of elCheck.getAnimations()) {
              const eff = anim.effect;
              if (eff && typeof eff.getTiming === 'function') {
                const dur = Number(eff.getTiming().duration) || 0;
                if (dur > runningAnimDur) runningAnimDur = dur;
              }
              if (eff && typeof eff.getKeyframes === 'function') {
                for (const kf of eff.getKeyframes()) {
                  if (kf.transform) {
                    const sm = /scale(?:3d|X|Y)?\\(\\s*([0-9.]+)/i.exec(String(kf.transform));
                    if (sm && parseFloat(sm[1]) < 0.5) {
                      probe.scaleZeroDetected = true;
                      probe.scaleZeroMin = Math.min(probe.scaleZeroMin, parseFloat(sm[1]));
                    }
                  }
                }
              }
            }
          }
          // Prefer running enter animation/transition duration; otherwise track current open-state CSS duration
          // (avoid latching Frame-0 pre-open exit transition durations via Math.max)
          if (runningAnimDur > 0) {
            probe.enterDurationMs = runningAnimDur;
          } else if (dt >= 40 && (transDur > 0 || animDur > 0)) {
            probe.enterDurationMs = Math.max(transDur, animDur);
          } else if (probe.enterDurationMs === 0) {
            probe.enterDurationMs = Math.max(transDur, animDur);
          }

          const minScale = Math.min(m.sx, m.sy);
          if (dt <= 160 && minScale < 0.5) {
            probe.scaleZeroDetected = true;
            probe.scaleZeroMin = Math.min(probe.scaleZeroMin, minScale);
          }

          probe.samples.push({
            t: dt,
            opacity: Number(opacity.toFixed(3)),
            sx: Number(m.sx.toFixed(3)),
            sy: Number(m.sy.toFixed(3)),
            tx: Number(m.tx.toFixed(1)),
            ty: Number(m.ty.toFixed(1)),
            display: cs.display,
            visibility: cs.visibility,
          });
        }

        const nu = scanNonUniformScale();
        for (const hit of nu) {
          if (!probe.nonUniformHits.some((h) => h.selector === hit.selector)) {
            probe.nonUniformHits.push(hit);
          }
        }

        if (dt < 450) {
          requestAnimationFrame(tick);
        } else {
          probe.running = false;
        }
      };
      requestAnimationFrame(tick);
    },

    finishEnterProbe() {
      const p = this._activeProbe;
      if (!p) return null;
      p.running = false;
      for (const hit of scanNonUniformScale()) {
        if (!p.nonUniformHits.some((h) => h.selector === hit.selector)) {
          p.nonUniformHits.push(hit);
        }
      }
      if (!p.overlayEl) {
        return { foundOverlay: false, nonUniformHits: p.nonUniformHits };
      }
      const rootKey = this.registerElement(p.overlayEl);
      const surfKey = this.registerElement(p.surfaceEl);
      const isModal = isModalOrDrawer(p.overlayEl, p.surfaceEl);
      const hasFocusables = Boolean(p.overlayEl.querySelector('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      const focusMovedInside = p.overlayEl.contains(document.activeElement);
      const closeBtn = findCloseButton(p.overlayEl);
      const closeBtnKey = closeBtn ? this.registerElement(closeBtn) : null;

      return {
        foundOverlay: true,
        rootKey,
        surfKey,
        selector: cssPath(p.overlayEl),
        surfaceSelector: cssPath(p.surfaceEl),
        isModal,
        hasFocusables,
        focusMovedInside,
        activeElementTag: document.activeElement ? document.activeElement.tagName : 'NONE',
        closeBtnKey,
        closeBtnSelector: closeBtn ? cssPath(closeBtn) : null,
        enterDurationMs: Math.round(p.enterDurationMs),
        scaleZeroDetected: p.scaleZeroDetected,
        scaleZeroMin: Number(p.scaleZeroMin.toFixed(3)),
        nonUniformHits: p.nonUniformHits,
        samples: p.samples,
      };
    },

    startCloseProbe(rootKey, surfKey) {
      const rootEl = this.getElement(rootKey);
      const surfEl = this.getElement(surfKey) || rootEl;
      const t0 = performance.now();
      const probe = {
        running: true,
        rootEl,
        surfEl,
        samples: [],
        hiddenAtMs: null,
        declaredExitMs: 0,
        lastVisibleSample: null,
        nonUniformHits: [],
        sawActiveAnimation: false,
      };
      this._closeProbe = probe;

      const tick = () => {
        if (!probe.running) return;
        const dt = Math.round(performance.now() - t0);
        const connected = Boolean(rootEl && rootEl.isConnected);
        const visible = connected && (isElementVisiblyShown(rootEl) || isElementVisiblyShown(surfEl));

        let sample = { t: dt, connected, visible, opacity: 0, display: 'detached', visibility: 'hidden', tx: 0, ty: 0, sx: 1, sy: 1 };
        if (connected) {
          const cs = getComputedStyle(surfEl);
          const csRoot = getComputedStyle(rootEl);
          const m = parseMatrix(cs.transform);
          const transDur = Math.max(parseDurationListMs(cs.transitionDuration), parseDurationListMs(csRoot.transitionDuration));
          const animDur = Math.max(parseDurationListMs(cs.animationDuration), parseDurationListMs(csRoot.animationDuration));
          if (transDur > probe.declaredExitMs) probe.declaredExitMs = transDur;
          if (animDur > probe.declaredExitMs) probe.declaredExitMs = animDur;

          for (const elCheck of [rootEl, surfEl]) {
            if (elCheck && typeof elCheck.getAnimations === 'function') {
              const anims = elCheck.getAnimations().filter((a) => a.playState === 'running');
              if (anims.length > 0) probe.sawActiveAnimation = true;
              for (const a of anims) {
                const dur = Number(a.effect?.getTiming?.().duration) || 0;
                if (dur > probe.declaredExitMs) probe.declaredExitMs = dur;
              }
            }
          }

          sample = {
            t: dt,
            connected,
            visible,
            opacity: Number(parseFloat(cs.opacity).toFixed(3)),
            rootOpacity: Number(parseFloat(csRoot.opacity).toFixed(3)),
            display: cs.display,
            rootDisplay: csRoot.display,
            visibility: cs.visibility,
            tx: Number(m.tx.toFixed(1)),
            ty: Number(m.ty.toFixed(1)),
            sx: Number(m.sx.toFixed(3)),
            sy: Number(m.sy.toFixed(3)),
          };
        }

        probe.samples.push(sample);
        if (visible) {
          probe.lastVisibleSample = sample;
        } else if (probe.hiddenAtMs === null) {
          probe.hiddenAtMs = dt;
        }

        const nu = scanNonUniformScale();
        for (const hit of nu) {
          if (!probe.nonUniformHits.some((h) => h.selector === hit.selector)) {
            probe.nonUniformHits.push(hit);
          }
        }

        if (dt < 520) {
          requestAnimationFrame(tick);
        } else {
          probe.running = false;
        }
      };
      requestAnimationFrame(tick);
    },

    finishCloseProbe(triggerKey) {
      const p = this._closeProbe;
      if (!p) return null;
      p.running = false;
      const triggerEl = this.getElement(triggerKey);
      const stillVisible = Boolean(p.rootEl && p.rootEl.isConnected && (isElementVisiblyShown(p.rootEl) || isElementVisiblyShown(p.surfEl)));

      // Count distinct intermediate frames where transform or opacity visibly changed while closing
      let changingFrames = 0;
      for (let i = 1; i < p.samples.length; i++) {
        const a = p.samples[i - 1];
        const b = p.samples[i];
        if (!a.visible || !b.visible) continue;
        const moved = Math.hypot(b.tx - a.tx, b.ty - a.ty) > 0.8 || Math.abs(b.sx - a.sx) > 0.005 || Math.abs(b.opacity - a.opacity) > 0.02 || Math.abs((b.rootOpacity ?? 1) - (a.rootOpacity ?? 1)) > 0.02;
        if (moved) changingFrames++;
      }

      const activeTag = document.activeElement ? document.activeElement.tagName : 'NONE';
      const focusRestoredToTrigger = Boolean(triggerEl && document.activeElement === triggerEl);
      const focusDroppedToBody = !document.activeElement || activeTag === 'BODY' || activeTag === 'HTML';

      return {
        stillVisible,
        hiddenAtMs: p.hiddenAtMs,
        declaredExitMs: Math.round(p.declaredExitMs),
        sawActiveAnimation: p.sawActiveAnimation,
        changingFrames,
        lastVisibleSample: p.lastVisibleSample,
        nonUniformHits: p.nonUniformHits,
        focusRestoredToTrigger,
        focusDroppedToBody,
        activeTag,
      };
    },
  };
})();
`;

async function clickRegisteredKey(page, key) {
  const pt = await page.evaluate(`(() => {
    const el = window.__fmAudit?.getElement(${JSON.stringify(key)});
    if (!el || !el.isConnected) return null;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height };
  })()`);
  if (!pt || pt.width < 1 || pt.height < 1) return false;
  await dispatchClickPoint(page, pt.x, pt.y);
  return true;
}

async function runScrollFlashCheck(page, findings) {
  const initCount = await page.evaluate(`(() => {
    const vh = window.innerHeight;
    const targets = [];
    const seen = new Set();
    for (const el of document.querySelectorAll('section, article, div, figure, li, h1, h2, h3, p, blockquote')) {
      if (seen.has(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.top <= vh * 0.92) continue;
      if (r.width < 40 || r.height < 20 || r.height > vh * 1.4) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const op = parseFloat(cs.opacity);
      if (op <= 0.8) continue;
      // Avoid giant wrappers when concrete child elements exist
      const hasTextOrMedia = el.querySelector('img, svg') || Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
      if (!hasTextOrMedia && el.children.length > 4) continue;
      seen.add(el);
      targets.push({ el, selector: window.__fmAudit.cssPath(el), initialOpacity: op, minOpacity: op, flashed: false });
    }
    window.__fmScrollTargets = targets;
    window.__fmScrollNonUniform = [];
    window.__fmScrollWatchActive = true;

    const watch = () => {
      if (!window.__fmScrollWatchActive) return;
      const vhNow = window.innerHeight;
      for (const item of window.__fmScrollTargets) {
        if (!item.el.isConnected) continue;
        const r = item.el.getBoundingClientRect();
        if (r.top < vhNow * 0.98 && r.bottom > 0) {
          const op = parseFloat(getComputedStyle(item.el).opacity);
          if (op < item.minOpacity) item.minOpacity = op;
          if (op < 0.25 && item.initialOpacity > 0.8) {
            item.flashed = true;
          }
        }
      }
      const nu = window.__fmAudit.scanNonUniformScale();
      for (const h of nu) {
        if (!window.__fmScrollNonUniform.some((x) => x.selector === h.selector)) {
          window.__fmScrollNonUniform.push(h);
        }
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    return { count: targets.length, maxScroll: Math.max(0, document.documentElement.scrollHeight - vh), vh };
  })()`);

  if (initCount && initCount.maxScroll > 80) {
    const step = Math.max(200, Math.round(initCount.vh * 0.45));
    for (let y = step; y <= initCount.maxScroll + step; y += step) {
      const clamped = Math.min(y, initCount.maxScroll);
      await page.evaluate(`window.scrollTo({ top: ${clamped}, behavior: 'instant' })`);
      await sleep(110);
      if (clamped >= initCount.maxScroll) break;
    }
  }

  const scrollRes = await page.evaluate(`(() => {
    window.__fmScrollWatchActive = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const flashed = (window.__fmScrollTargets || [])
      .filter((t) => t.flashed)
      .slice(0, 5)
      .map((t) => ({ selector: t.selector, initialOpacity: Number(t.initialOpacity.toFixed(2)), droppedTo: Number(t.minOpacity.toFixed(2)) }));
    return { flashed, nonUniform: window.__fmScrollNonUniform || [] };
  })()`);

  for (const fl of scrollRes.flashed) {
    findings.push({
      rule: 'scroll-flash-replay',
      severity: 'error',
      selector: fl.selector,
      message: `Below-fold element "${fl.selector}" was initially visible (opacity ${fl.initialOpacity}) then flashed down to opacity ${fl.droppedTo} when scrolled into view. Pre-hide reveal targets synchronously before first paint.`,
    });
  }
  for (const nu of scrollRes.nonUniform) {
    findings.push({
      rule: 'non-uniform-scale',
      severity: 'error',
      selector: nu.selector,
      message: `Element "${nu.selector}" applied non-uniform scaling (scaleX=${nu.sx}, scaleY=${nu.sy}) during scroll, distorting text/media. Use uniform scale + clip-path: inset().`,
    });
  }
  await sleep(120);
}

async function runReducedMotionRuntimeCheck(cdp, args, targetUrl, overlayTriggerSelectors, findings) {
  // Use a fresh page session so prefers-reduced-motion: reduce is active BEFORE first script/CSS parse
  const rmPage = await cdp.createSession('about:blank');
  try {
    const { width, height, dpr, isMobile } = args.viewport;
    await rmPage.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: isMobile,
    });
    await rmPage.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });

    await navigateAndSettle(cdp, rmPage, targetUrl);
    await rmPage.evaluate(IN_PAGE_AUDIT_HELPERS);
    await sleep(180);

    // 1. Check continuous / hero spatial animations still running under reduced motion
    const spatialRunning = await rmPage.evaluate(`(() => {
      const bad = [];
      for (const anim of document.getAnimations()) {
        if (anim.playState !== 'running') continue;
        const target = anim.effect && anim.effect.target;
        if (!target || !window.__fmAudit.isElementVisiblyShown(target)) continue;
        const timing = anim.effect.getTiming ? anim.effect.getTiming() : {};
        const dur = Number(timing.duration) || 0;
        const iters = timing.iterations;
        const kfs = anim.effect.getKeyframes ? anim.effect.getKeyframes() : [];
        const hasSpatialTransform = kfs.some((kf) => {
          const t = String(kf.transform || '');
          return t && t !== 'none' && /(translate|scale|rotate|matrix)/i.test(t);
        });
        if (hasSpatialTransform && (iters === Infinity || dur > 200)) {
          bad.push({
            selector: window.__fmAudit.cssPath(target),
            durationMs: Math.round(dur),
            infinite: iters === Infinity,
          });
        }
      }
      return bad.slice(0, 5);
    })()`);

    for (const item of spatialRunning) {
      findings.push({
        rule: 'reduced-motion-ignored',
        severity: 'error',
        selector: item.selector,
        message: `Element "${item.selector}" still runs a spatial transform animation (${item.infinite ? 'infinite loop' : item.durationMs + 'ms'}) under emulated prefers-reduced-motion: reduce.`,
      });
    }

    // 2. Test up to 3 discovered overlay triggers under reduced motion for persistent translate/scale travel
    for (const trigSel of overlayTriggerSelectors.slice(0, 3)) {
      await rmPage.evaluate(`window.__fmAudit.snapshotVisibleOverlays(); window.__fmAudit.startEnterProbe();`);
      const clicked = await rmPage.evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(trigSel)});
        if (!el || !window.__fmAudit.isElementVisiblyShown(el)) return null;
        el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      })()`);
      if (!clicked) continue;
      await dispatchClickPoint(rmPage, clicked.x, clicked.y);
      await sleep(340);

      const probeRes = await rmPage.evaluate(`window.__fmAudit.finishEnterProbe()`);
      if (probeRes && probeRes.foundOverlay && probeRes.samples.length >= 2) {
        const samples = probeRes.samples;
        let minTx = Infinity, maxTx = -Infinity, minTy = Infinity, maxTy = -Infinity;
        let minS = Infinity, maxS = -Infinity;
        for (const s of samples) {
          minTx = Math.min(minTx, s.tx);
          maxTx = Math.max(maxTx, s.tx);
          minTy = Math.min(minTy, s.ty);
          maxTy = Math.max(maxTy, s.ty);
          const sc = (s.sx + s.sy) / 2;
          minS = Math.min(minS, sc);
          maxS = Math.max(maxS, sc);
        }
        const translateDelta = Math.hypot(maxTx - minTx, maxTy - minTy);
        const scaleDelta = Math.abs(maxS - minS);
        if (translateDelta > 6 || scaleDelta > 0.025 || probeRes.scaleZeroDetected) {
          findings.push({
            rule: 'overlay-reduced',
            severity: 'error',
            selector: probeRes.surfaceSelector || probeRes.selector,
            trigger: trigSel,
            message: `Overlay "${probeRes.surfaceSelector}" still animates spatial transform (translate Δ=${translateDelta.toFixed(1)}px, scale Δ=${scaleDelta.toFixed(3)}) under prefers-reduced-motion: reduce. Strip transform travel and preserve a gentle 120–180ms opacity crossfade.`,
          });
        }

        // Close overlay cleanly (or force-dismiss if broken) so subsequent triggers aren't blocked
        await dispatchKey(rmPage, 'Escape');
        await sleep(220);
        await rmPage.evaluate(`(() => {
          const el = window.__fmAudit.getElement(${JSON.stringify(probeRes.rootKey)});
          if (!el || !window.__fmAudit.isElementVisiblyShown(el)) return;
          const btn = ${JSON.stringify(probeRes.closeBtnKey)} ? window.__fmAudit.getElement(${JSON.stringify(probeRes.closeBtnKey)}) : null;
          if (btn && typeof btn.click === 'function') btn.click();
        })()`);
        await sleep(220);
        await rmPage.evaluate(`(() => {
          const el = window.__fmAudit.getElement(${JSON.stringify(probeRes.rootKey)});
          if (el && window.__fmAudit.isElementVisiblyShown(el)) el.style.display = 'none';
        })()`);
      }
    }
  } finally {
    try { await rmPage.send('Emulation.setEmulatedMedia', { features: [] }); } catch {}
    await rmPage.close();
  }
}

async function runRuntimeAudit(cdp, targetUrl, args) {
  const page = await cdp.createSession('about:blank');
  const findings = [];
  const discoveredOverlays = [];
  const auditedOverlaySelectors = new Set();
  const overlayTriggerSelectors = [];

  try {
    const { width, height, dpr, isMobile } = args.viewport;
    await page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: isMobile,
    });

    await navigateAndSettle(cdp, page, targetUrl);
    await page.evaluate(IN_PAGE_AUDIT_HELPERS);

    const extractedCss = await page.evaluate(`Array.from(document.querySelectorAll('style')).map((s) => s.textContent || '').join('\\n')`);

    // Phase A: Scroll flash-replay & scroll non-uniform scale scan
    await runScrollFlashCheck(page, findings);

    // Phase B: Discover and stress-test interactive triggers & overlays
    const triggers = await page.evaluate(`window.__fmAudit.discoverTriggers()`);

    for (const trig of triggers) {
      // Focus trigger before clicking so focus-restore checks are valid
      await page.evaluate(`(() => {
        const el = window.__fmAudit.getElement(${JSON.stringify(trig.key)});
        if (el && el.isConnected) {
          el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
          if (typeof el.focus === 'function') el.focus({ preventScroll: true });
        }
        window.__fmAudit.snapshotVisibleOverlays();
        window.__fmAudit.startEnterProbe();
      })()`);

      const clicked = await clickRegisteredKey(page, trig.key);
      if (!clicked) continue;
      await sleep(460);

      const enter = await page.evaluate(`window.__fmAudit.finishEnterProbe()`);
      if (!enter) continue;

      for (const nu of enter.nonUniformHits || []) {
        findings.push({
          rule: 'non-uniform-scale',
          severity: 'error',
          selector: nu.selector,
          trigger: trig.selector,
          message: `Trigger "${trig.selector}" caused non-uniform scaling on "${nu.selector}" (scaleX=${nu.sx}, scaleY=${nu.sy}), distorting text/media. Use uniform scale + clip-path: inset().`,
        });
      }

      if (!enter.foundOverlay) continue;

      const ovId = enter.surfaceSelector || enter.selector;
      if (auditedOverlaySelectors.has(ovId)) {
        // Close duplicate trigger's overlay cleanly and continue
        await dispatchKey(page, 'Escape');
        await sleep(250);
        if (enter.closeBtnKey) {
          await clickRegisteredKey(page, enter.closeBtnKey);
          await sleep(250);
        }
        continue;
      }

      auditedOverlaySelectors.add(ovId);
      overlayTriggerSelectors.push(trig.selector);
      discoveredOverlays.push({
        trigger: trig.selector,
        overlay: enter.selector,
        surface: enter.surfaceSelector,
        isModal: enter.isModal,
        enterDurationMs: enter.enterDurationMs,
      });

      // Check 1: overlay-scale-zero
      if (enter.scaleZeroDetected) {
        findings.push({
          rule: 'overlay-scale-zero',
          severity: 'error',
          selector: ovId,
          trigger: trig.selector,
          message: `Overlay "${ovId}" popped in from scale ${enter.scaleZeroMin} (< 0.5). Start surfaces at scale(0.95–0.98) with tight trigger-origin travel.`,
        });
      }

      // Check 2: overlay-focus (on open)
      if (enter.isModal && enter.hasFocusables && !enter.focusMovedInside) {
        findings.push({
          rule: 'overlay-focus',
          severity: 'warning',
          selector: ovId,
          trigger: trig.selector,
          message: `Modal/drawer "${ovId}" opened without moving focus inside the overlay (activeElement remained ${enter.activeElementTag}).`,
        });
      }

      // Check 3: overlay-scroll-lock (on modals/drawers when page is scrollable)
      if (enter.isModal) {
        const scrollLeak = await page.evaluate(`(() => {
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          if (maxScroll <= 24) return { testable: false, leaked: false };
          const htmlOv = getComputedStyle(document.documentElement).overflowY;
          const bodyOv = getComputedStyle(document.body).overflowY;
          if (htmlOv === 'hidden' || htmlOv === 'clip' || bodyOv === 'hidden' || bodyOv === 'clip') {
            return { testable: true, leaked: false };
          }
          const beforeY = window.scrollY;
          window.scrollTo({ top: Math.min(maxScroll, beforeY + 140), behavior: 'instant' });
          const afterY = window.scrollY;
          window.scrollTo({ top: beforeY, behavior: 'instant' });
          return { testable: true, leaked: Math.abs(afterY - beforeY) > 10, deltaY: Math.round(afterY - beforeY) };
        })()`);
        if (scrollLeak && scrollLeak.leaked) {
          findings.push({
            rule: 'overlay-scroll-lock',
            severity: 'warning',
            selector: ovId,
            trigger: trig.selector,
            message: `Background page still scrolled by ${scrollLeak.deltaY}px while modal/drawer "${ovId}" was open. Lock background scroll while modal is open.`,
          });
        }
      }

      // Check 4: overlay-esc + Exit transition telemetry
      await page.evaluate(`window.__fmAudit.startCloseProbe(${JSON.stringify(enter.rootKey)}, ${JSON.stringify(enter.surfKey)})`);
      await dispatchKey(page, 'Escape');
      await sleep(540);
      let closeRes = await page.evaluate(`window.__fmAudit.finishCloseProbe(${JSON.stringify(trig.key)})`);

      let closeMechanism = 'escape';
      if (closeRes && closeRes.stillVisible) {
        findings.push({
          rule: 'overlay-esc',
          severity: 'warning',
          selector: ovId,
          trigger: trig.selector,
          message: `Pressing Escape failed to close open overlay "${ovId}".`,
        });

        // Fall back to close button or toggle trigger so we can still measure exit transition & focus restore
        await page.evaluate(`window.__fmAudit.startCloseProbe(${JSON.stringify(enter.rootKey)}, ${JSON.stringify(enter.surfKey)})`);
        if (enter.closeBtnKey) {
          closeMechanism = 'close-btn';
          await clickRegisteredKey(page, enter.closeBtnKey);
        } else {
          closeMechanism = 'toggle-trigger';
          await clickRegisteredKey(page, trig.key);
        }
        await sleep(540);
        closeRes = await page.evaluate(`window.__fmAudit.finishCloseProbe(${JSON.stringify(trig.key)})`);
      }

      if (closeRes && !closeRes.stillVisible) {
        for (const nu of closeRes.nonUniformHits || []) {
          findings.push({
            rule: 'non-uniform-scale',
            severity: 'error',
            selector: nu.selector,
            trigger: trig.selector,
            message: `Overlay "${nu.selector}" applied non-uniform scaling (scaleX=${nu.sx}, scaleY=${nu.sy}) during exit.`,
          });
        }

        // Check 5: overlay-no-exit (vanishes with zero intermediate animation/transition frames)
        const instantDisappear =
          closeRes.hiddenAtMs !== null &&
          closeRes.changingFrames === 0 &&
          !closeRes.sawActiveAnimation;

        if (instantDisappear) {
          findings.push({
            rule: 'overlay-no-exit',
            severity: 'error',
            selector: ovId,
            trigger: trig.selector,
            message: `Overlay "${ovId}" vanished immediately (${closeRes.hiddenAtMs}ms, 0 exit frames) with no exit transition or animation.`,
          });
        } else {
          // Check 6: overlay-timer-desync (declared CSS exit cut off prematurely while mid-flight)
          if (
            closeRes.declaredExitMs >= 80 &&
            closeRes.hiddenAtMs !== null &&
            closeRes.hiddenAtMs < closeRes.declaredExitMs * 0.65 &&
            closeRes.lastVisibleSample &&
            closeRes.lastVisibleSample.opacity > 0.15
          ) {
            findings.push({
              rule: 'overlay-timer-desync',
              severity: 'warning',
              selector: ovId,
              trigger: trig.selector,
              message: `Overlay "${ovId}" exit transition (${closeRes.declaredExitMs}ms) was abruptly hidden at ${closeRes.hiddenAtMs}ms while still at opacity ${closeRes.lastVisibleSample.opacity}. Replace fixed setTimeout hiding with guarded transitionend.`,
            });
          }

          // Check 7: overlay-exit-slower
          const measuredExit = closeRes.declaredExitMs || closeRes.hiddenAtMs || 0;
          if (enter.enterDurationMs > 0 && measuredExit > enter.enterDurationMs + 25) {
            findings.push({
              rule: 'overlay-exit-slower',
              severity: 'warning',
              selector: ovId,
              trigger: trig.selector,
              message: `Overlay "${ovId}" exit duration (${measuredExit}ms) is slower than enter duration (${enter.enterDurationMs}ms). Make exits 30–40% shorter than entrances.`,
            });
          }
        }

        // Check 8: overlay-focus (on close — dropped to BODY)
        if (enter.isModal && closeRes.focusDroppedToBody) {
          findings.push({
            rule: 'overlay-focus',
            severity: 'warning',
            selector: ovId,
            trigger: trig.selector,
            message: `Closing modal/drawer "${ovId}" dropped focus to ${closeRes.activeTag} instead of restoring focus to trigger "${trig.selector}".`,
          });
        }
      }

      // Check 9: overlay-rapid-stuck (60ms rapid open->close AND close->reopen timer-race stress tests)
      // Sequence A: click trigger -> wait 60ms -> close -> wait 560ms -> must NOT remain stuck open
      await clickRegisteredKey(page, trig.key);
      await sleep(60);
      if (closeMechanism === 'escape') {
        await dispatchKey(page, 'Escape');
      } else if (enter.closeBtnKey) {
        const closedViaBtn = await clickRegisteredKey(page, enter.closeBtnKey);
        if (!closedViaBtn) await dispatchKey(page, 'Escape');
      } else {
        await clickRegisteredKey(page, trig.key);
      }
      await sleep(560);

      const stuckAfterQuickClose = await page.evaluate(`(() => {
        const el = window.__fmAudit.getElement(${JSON.stringify(enter.rootKey)});
        const surf = window.__fmAudit.getElement(${JSON.stringify(enter.surfKey)}) || el;
        return Boolean(el && el.isConnected && (window.__fmAudit.isElementVisiblyShown(el) || window.__fmAudit.isElementVisiblyShown(surf)));
      })()`);

      if (stuckAfterQuickClose) {
        findings.push({
          rule: 'overlay-rapid-stuck',
          severity: 'error',
          selector: ovId,
          trigger: trig.selector,
          message: `Rapid open -> 60ms -> close left overlay "${ovId}" stuck visible. Replace bare timers with an interruptible state machine.`,
        });
        // Force-dismiss stuck overlay so subsequent triggers on the page can still be audited cleanly
        await page.evaluate(`(() => {
          const btn = ${JSON.stringify(enter.closeBtnKey)} ? window.__fmAudit.getElement(${JSON.stringify(enter.closeBtnKey)}) : null;
          if (btn && typeof btn.click === 'function') btn.click();
        })()`);
        await sleep(250);
        await page.evaluate(`(() => {
          const el = window.__fmAudit.getElement(${JSON.stringify(enter.rootKey)});
          if (el && window.__fmAudit.isElementVisiblyShown(el)) el.style.display = 'none';
        })()`);
      } else {
        // Sequence B: open -> wait 180ms -> close -> wait 60ms -> reopen -> wait 560ms -> must STAY open (catches stale close setTimeout!)
        await clickRegisteredKey(page, trig.key);
        await sleep(180);
        if (closeMechanism === 'escape') {
          await dispatchKey(page, 'Escape');
        } else if (enter.closeBtnKey) {
          await clickRegisteredKey(page, enter.closeBtnKey);
        } else {
          await clickRegisteredKey(page, trig.key);
        }
        await sleep(60);
        await clickRegisteredKey(page, trig.key);
        await sleep(560);

        const killedByStaleTimer = await page.evaluate(`(() => {
          const el = window.__fmAudit.getElement(${JSON.stringify(enter.rootKey)});
          const surf = window.__fmAudit.getElement(${JSON.stringify(enter.surfKey)}) || el;
          return !(el && el.isConnected && (window.__fmAudit.isElementVisiblyShown(el) || window.__fmAudit.isElementVisiblyShown(surf)));
        })()`);

        if (killedByStaleTimer) {
          findings.push({
            rule: 'overlay-rapid-stuck',
            severity: 'error',
            selector: ovId,
            trigger: trig.selector,
            message: `Rapid close -> 60ms -> reopen broke overlay "${ovId}" (stale close timer hid the reopened overlay). Cancel pending close timers on reopen.`,
          });
        } else {
          // Close cleanly after verifying Sequence B passed
          if (closeMechanism === 'escape') await dispatchKey(page, 'Escape');
          else if (enter.closeBtnKey) await clickRegisteredKey(page, enter.closeBtnKey);
          else await clickRegisteredKey(page, trig.key);
          await sleep(350);
        }
      }
    }

    // Phase C: Emulated prefers-reduced-motion: reduce check (in a fresh clean session)
    await runReducedMotionRuntimeCheck(cdp, args, targetUrl, overlayTriggerSelectors, findings);

    // Deduplicate identical runtime findings
    const seen = new Set();
    const deduped = [];
    for (const f of findings) {
      const k = `${f.rule}|${f.selector || ''}|${f.message}`;
      if (!seen.has(k)) {
        seen.add(k);
        deduped.push(f);
      }
    }

    const errors = deduped.filter((f) => f.severity === 'error').length;
    const warnings = deduped.filter((f) => f.severity === 'warning').length;

    return {
      extractedCss,
      audit: {
        discoveredTriggers: triggers.length,
        discoveredOverlays,
        reducedMotionChecked: true,
        errors,
        warnings,
        passed: errors === 0,
        findings: deduped,
      },
    };
  } finally {
    await page.close();
  }
}

/* -------------------------------------------------------------------------- */
/* v2.0 Reversible One-Take Scroll Film (`--scroll-film <selector>`)          */
/* -------------------------------------------------------------------------- */

// 12 forward stops (0% -> 100%, with Frame #7 [index 6] at EXACT 50%) + Frame #13 reversed back to 50%!
const SCROLL_FILM_STOPS = [
  { p: 0.00, label: 'FWD 0%' },
  { p: 0.08, label: 'FWD 8%' },
  { p: 0.16, label: 'FWD 16%' },
  { p: 0.25, label: 'FWD 25%' },
  { p: 0.33, label: 'FWD 33%' },
  { p: 0.42, label: 'FWD 42%' },
  { p: 0.50, label: 'FWD 50%' }, // Frame #7 (reference)
  { p: 0.60, label: 'FWD 60%' },
  { p: 0.70, label: 'FWD 70%' },
  { p: 0.80, label: 'FWD 80%' },
  { p: 0.90, label: 'FWD 90%' },
  { p: 1.00, label: 'FWD 100%' },
  { p: 0.50, label: 'REV 50%' }, // Frame #13 (reversibility proof vs Frame #7)
];

async function runScrollFilmCapture(cdp, targetUrl, targetLabel, selector, args, outDir) {
  const page = await cdp.createSession('about:blank');
  try {
    const { width, height, dpr, isMobile } = args.viewport;
    await page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: isMobile,
    });

    await navigateAndSettle(cdp, page, targetUrl);
    const extractedCss = await page.evaluate(`Array.from(document.querySelectorAll('style')).map((s) => s.textContent || '').join('\\n')`);

    const range = await page.evaluate(`(() => {
      const sel = ${JSON.stringify(selector)};
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (sel === 'body' || sel === 'html' || sel === 'document' || sel === 'window') {
        return { found: true, startY: 0, endY: maxScroll, maxScroll };
      }
      const el = document.querySelector(sel);
      if (!el) return { found: false };
      const rect = el.getBoundingClientRect();
      const docTop = Math.round(rect.top + window.scrollY);
      const vh = window.innerHeight;
      let startY, endY;
      if (el.offsetHeight > vh * 1.15) {
        // Tall sticky / pinned One-Take runway
        startY = Math.max(0, Math.min(maxScroll, docTop));
        endY = Math.max(startY, Math.min(maxScroll, docTop + el.offsetHeight - vh));
      } else {
        // Regular scroll section entering & exiting viewport
        startY = Math.max(0, docTop - vh);
        endY = Math.min(maxScroll, docTop + el.offsetHeight);
      }
      return { found: true, startY, endY, maxScroll, height: el.offsetHeight };
    })()`);

    if (!range || !range.found) {
      throw new Error(`--scroll-film selector not found: "${selector}"`);
    }

    // Warm up screenshot pipeline
    await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, optimizeForSpeed: true });

    const captured = [];
    const t0 = performance.now();

    for (let i = 0; i < SCROLL_FILM_STOPS.length; i++) {
      const stop = SCROLL_FILM_STOPS[i];
      const y = Math.round(range.startY + (range.endY - range.startY) * stop.p);
      await page.evaluate(`(() => {
        window.scrollTo({ top: ${y}, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      })()`);

      // Give damped scroll-follow loops (e.g. lerp 0.16) ~420ms (~25 rAF frames) to settle cleanly
      await sleep(420);
      await page.evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);

      const elapsedMs = Math.round(performance.now() - t0);
      const { data } = await page.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        optimizeForSpeed: true,
      });
      captured.push({
        index: i,
        progress: stop.p,
        scrollY: y,
        label: stop.label,
        elapsedMs,
        base64: data,
      });
    }

    const analysis = await computeDiffsAndBuildContactSheet(cdp, captured, {
      isScrollFilm: true,
      selector,
      targetLabel,
      viewport: { width, height },
      intervalMs: 0,
      durationMs: captured[captured.length - 1].elapsedMs,
    });

    fs.mkdirSync(outDir, { recursive: true });
    const filmPath = path.resolve(outDir, 'scroll-film.png');
    fs.writeFileSync(filmPath, Buffer.from(analysis.contactSheetBase64, 'base64'));

    return {
      extractedCss,
      scrollFilm: {
        selector,
        scrollRange: { startY: range.startY, endY: range.endY },
        framesCaptured: captured.length,
        stops: captured.map((c) => ({ frame: c.index + 1, label: c.label, progress: c.progress, scrollY: c.scrollY })),
        contactSheet: filmPath,
        contactSheetSize: { width: analysis.sheetWidth, height: analysis.sheetHeight },
        motionDetected: analysis.motionDetected,
        activeTransitions: analysis.activeTransitions,
        reversibilityDelta: analysis.reversibilityDelta,
        frameDiffs: analysis.frameDiffs,
      },
    };
  } finally {
    await page.close();
  }
}

/* -------------------------------------------------------------------------- */
/* Timed Frame-by-Frame Contact Sheet Capture (`--steps`/`--action`/`--timeline`) */
/* -------------------------------------------------------------------------- */

async function runTimedCapture(cdp, args, targetUrl, targetLabel, outDir) {
  const page = await cdp.createSession('about:blank');
  try {
    const { width, height, dpr, isMobile } = args.viewport;
    await page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: isMobile,
    });

    await navigateAndSettle(cdp, page, targetUrl);
    const extractedCss = await page.evaluate(`Array.from(document.querySelectorAll('style')).map((s) => s.textContent || '').join('\\n')`);

    // Warm up compositor screenshot pipeline before steps so Frame 0-1 capture fast
    await page.send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true,
      optimizeForSpeed: true,
    });

    const stepLog = [];
    for (const step of args.steps) {
      await runStep(page, step);
      stepLog.push(step);
    }

    const captured = [];
    const t0 = performance.now();
    for (let i = 0; i < args.frames; i++) {
      const targetElapsed = i * args.interval;
      const now = performance.now();
      const waitMs = targetElapsed - (now - t0);
      if (i > 0 && waitMs > 1) {
        await sleep(waitMs);
      }
      const captureStart = performance.now();
      const elapsedMs = i === 0 ? 0 : Math.round(captureStart - t0);
      const { data } = await page.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        optimizeForSpeed: true,
      });
      captured.push({
        index: i,
        targetMs: targetElapsed,
        elapsedMs,
        base64: data,
      });
    }

    const durationMs = captured.length > 0 ? captured[captured.length - 1].elapsedMs : 0;
    const analysis = await computeDiffsAndBuildContactSheet(cdp, captured, {
      isScrollFilm: false,
      targetLabel,
      viewport: { width, height },
      intervalMs: args.interval,
      durationMs,
    });

    fs.mkdirSync(outDir, { recursive: true });
    const contactSheetPath = path.resolve(outDir, 'contact-sheet.png');
    fs.writeFileSync(contactSheetPath, Buffer.from(analysis.contactSheetBase64, 'base64'));

    return {
      extractedCss,
      capture: {
        url: targetUrl,
        viewport: { width, height, dpr, isMobile },
        stepsExecuted: stepLog,
        framesCaptured: captured.length,
        intervalMs: args.interval,
        durationMs,
        contactSheet: contactSheetPath,
        contactSheetSize: { width: analysis.sheetWidth, height: analysis.sheetHeight },
        motionDetected: analysis.motionDetected,
        activeTransitions: analysis.activeTransitions,
        frameDiffs: analysis.frameDiffs,
      },
    };
  } finally {
    await page.close();
  }
}

/* -------------------------------------------------------------------------- */
/* Main Entrypoint                                                            */
/* -------------------------------------------------------------------------- */

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}\nRun with --help for usage.`);
    process.exit(1);
  }

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  if (!args.target) {
    console.error('Error: Missing <target> argument.\nRun with --help for usage.');
    process.exit(1);
  }

  const isUrl = /^https?:\/\//i.test(args.target);
  let absTarget = null;
  let targetStat = null;

  if (!isUrl) {
    absTarget = path.resolve(args.target);
    if (!fs.existsSync(absTarget)) {
      console.error(`Error: Target does not exist: ${args.target}`);
      process.exit(1);
    }
    targetStat = fs.statSync(absTarget);
  }

  let runtimeHtmlFile = null;
  if (!isUrl) {
    const ext = path.extname(absTarget).toLowerCase();
    if (targetStat.isFile() && (ext === '.html' || ext === '.htm')) {
      runtimeHtmlFile = absTarget;
    } else if (targetStat.isDirectory() && fs.existsSync(path.join(absTarget, 'index.html'))) {
      runtimeHtmlFile = path.join(absTarget, 'index.html');
    }
  }

  const canRunChrome = !args.staticOnly && (isUrl || Boolean(runtimeHtmlFile));
  const wantAudit = canRunChrome && args.audit;
  const wantScrollFilm = canRunChrome && Boolean(args.scrollFilm);
  const wantTimedCapture = canRunChrome && (
    (!wantAudit && !wantScrollFilm) ||
    args.steps.length > 0 ||
    args.timelineMs !== null ||
    args.framesExplicit
  );

  const outDir = path.resolve(args.outDir);
  let resolvedRootInfo = null;
  if (runtimeHtmlFile) {
    try {
      resolvedRootInfo = resolveEffectiveServeRoot(runtimeHtmlFile, args.root);
    } catch (err) {
      console.error(`Error: ${err.message}`);
      process.exit(1);
    }
    if (resolvedRootInfo.warning) {
      console.warn(resolvedRootInfo.warning);
    }
  } else if (args.root) {
    const absRoot = path.resolve(args.root);
    if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) {
      console.error(`Error: Invalid --root "${args.root}": directory does not exist.`);
      process.exit(1);
    }
  }

  const modeParts = [];
  if (wantAudit) modeParts.push('audit');
  if (wantScrollFilm) modeParts.push('scroll-film');
  if (wantTimedCapture) modeParts.push('capture');
  const modeLabel = modeParts.length === 0 ? 'static-only' : (modeParts.length === 1 && modeParts[0] === 'capture' ? 'full' : modeParts.join('+'));

  if (args.dryRun) {
    const files = isUrl ? [] : collectSourceFiles(absTarget);
    const plan = {
      dryRun: true,
      target: args.target,
      mode: modeLabel,
      root: args.root ? path.resolve(args.root) : null,
      serveRoot: resolvedRootInfo ? resolvedRootInfo.serveDir : null,
      outDir,
      viewport: args.viewport,
      audit: wantAudit,
      scrollFilm: args.scrollFilm,
      timelineMs: args.timelineMs,
      steps: args.steps,
      frames: args.frames,
      intervalMs: args.interval,
      filesToLint: files.map((f) => path.relative(process.cwd(), f) || f),
      chromeDetected: detectChromeBinary(),
    };
    console.log(JSON.stringify(plan, null, 2));
    process.exit(0);
  }

  // 1. Static lint
  let staticResult = {
    filesScanned: 0,
    hasMotionDefinitions: false,
    reducedMotionPresent: false,
    findings: [],
  };

  if (!isUrl) {
    const files = collectSourceFiles(absTarget);
    const baseDir = targetStat.isDirectory() ? absTarget : path.dirname(absTarget);
    staticResult = runStaticLint(files, baseDir);
  }

  // 2. Runtime Chrome tasks (shared single Chrome instance + static server)
  let runtimeData = null;
  let server = null;
  let cdp = null;

  if (canRunChrome) {
    try {
      let targetUrl = args.target;
      let targetLabel = args.target;
      if (runtimeHtmlFile) {
        const serveDir = resolvedRootInfo ? resolvedRootInfo.serveDir : resolveStaticServerRoot(runtimeHtmlFile);
        const targetHtmlPath = resolvedRootInfo?.resolvedHtmlFile || path.resolve(runtimeHtmlFile);
        const relPath = path.relative(serveDir, targetHtmlPath);
        const encodedUrlPath = relPath.split(path.sep).map(encodeURIComponent).join('/');
        server = await startLocalStaticServer(serveDir);
        targetUrl = `${server.url}/${encodedUrlPath}`;
        targetLabel = relPath.split(path.sep).join('/');
      }

      cdp = await launchChromeCdp();
      let extractedCss = '';
      runtimeData = {
        url: targetUrl,
        viewport: args.viewport,
      };

      if (wantTimedCapture) {
        const res = await runTimedCapture(cdp, args, targetUrl, targetLabel, outDir);
        extractedCss = extractedCss || res.extractedCss;
        Object.assign(runtimeData, res.capture);
      }

      if (wantScrollFilm) {
        const res = await runScrollFilmCapture(cdp, targetUrl, targetLabel, args.scrollFilm, args, outDir);
        extractedCss = extractedCss || res.extractedCss;
        runtimeData.scrollFilm = res.scrollFilm;
        if (!wantTimedCapture) {
          runtimeData.framesCaptured = res.scrollFilm.framesCaptured;
          runtimeData.contactSheet = res.scrollFilm.contactSheet;
          runtimeData.motionDetected = res.scrollFilm.motionDetected;
          runtimeData.activeTransitions = res.scrollFilm.activeTransitions;
          runtimeData.frameDiffs = res.scrollFilm.frameDiffs;
        }
      }

      if (wantAudit) {
        const res = await runRuntimeAudit(cdp, targetUrl, args);
        extractedCss = extractedCss || res.extractedCss;
        runtimeData.audit = res.audit;
      }

      if (isUrl && extractedCss) {
        const urlState = { findings: [], hasMotionDefinitions: false, reducedMotionFound: false };
        lintCssBlock(extractedCss, args.target, 1, urlState);
        if (urlState.hasMotionDefinitions && !urlState.reducedMotionFound) {
          urlState.findings.push({
            rule: 'missing-reduced-motion',
            severity: 'error',
            file: args.target,
            line: 1,
            snippet: '@media (prefers-reduced-motion: reduce) { ... }',
            message: 'Animations or transitions are defined without any @media (prefers-reduced-motion: reduce) fallback.',
          });
        }
        staticResult = {
          filesScanned: 1,
          hasMotionDefinitions: urlState.hasMotionDefinitions,
          reducedMotionPresent: urlState.reducedMotionFound,
          findings: urlState.findings,
        };
      }
    } finally {
      if (cdp) await cdp.close();
      if (server) await server.close();
    }
  }

  const staticErrors = staticResult.findings.filter((f) => f.severity === 'error').length;
  const staticWarnings = staticResult.findings.filter((f) => f.severity === 'warning').length;
  const auditObj = runtimeData?.audit || null;
  const scrollFilmObj = runtimeData?.scrollFilm || null;

  const report = {
    summary: {
      target: args.target,
      mode: modeLabel,
      filesScanned: staticResult.filesScanned,
      staticErrors,
      staticWarnings,
      reducedMotionPresent: staticResult.reducedMotionPresent,
      framesCaptured: runtimeData?.framesCaptured ?? 0,
      activeTransitions: runtimeData?.activeTransitions ?? 0,
      motionDetected: runtimeData?.motionDetected ?? null,
      runtimeErrors: auditObj ? auditObj.errors : 0,
      runtimeWarnings: auditObj ? auditObj.warnings : 0,
      auditPassed: auditObj ? auditObj.passed : null,
      reversibilityDelta: scrollFilmObj?.reversibilityDelta?.diffRatio ?? null,
      scrollReversible: scrollFilmObj?.reversibilityDelta?.reversible ?? null,
    },
    staticFindings: staticResult.findings,
    runtime: runtimeData,
  };

  fs.mkdirSync(outDir, { recursive: true });
  const reportPath = path.resolve(outDir, 'motion-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

  // Concise structured CLI summary
  console.log(`Forma Motion Check v2.0 (${report.summary.mode})`);
  console.log(`  Target:          ${args.target}`);
  console.log(`  Files scanned:   ${report.summary.filesScanned}`);
  console.log(`  Static findings: ${staticErrors} error(s), ${staticWarnings} warning(s)`);
  console.log(`  Reduced motion:  ${staticResult.reducedMotionPresent ? 'present' : (staticResult.hasMotionDefinitions ? 'MISSING' : 'n/a')}`);

  if (wantTimedCapture && runtimeData) {
    console.log(`  Frames captured: ${runtimeData.framesCaptured} over ${runtimeData.durationMs}ms (motionDetected=${runtimeData.motionDetected}, activeSteps=${runtimeData.activeTransitions}/${runtimeData.frameDiffs.length})`);
    console.log(`  Contact sheet:   ${runtimeData.contactSheet}`);
  }
  if (scrollFilmObj) {
    const rev = scrollFilmObj.reversibilityDelta;
    console.log(`  Scroll film:     ${scrollFilmObj.framesCaptured} frames (${scrollFilmObj.selector}, y=${scrollFilmObj.scrollRange.startY}..${scrollFilmObj.scrollRange.endY})`);
    console.log(`  Reversibility:   #7 FWD 50% vs #13 REV 50% -> diffRatio=${rev?.diffRatio} (reversible=${rev?.reversible})`);
    console.log(`  Film PNG:        ${scrollFilmObj.contactSheet}`);
  }
  if (auditObj) {
    console.log(`  Runtime audit:   ${auditObj.errors} error(s), ${auditObj.warnings} warning(s) across ${auditObj.discoveredTriggers} triggers / ${auditObj.discoveredOverlays.length} overlays (passed=${auditObj.passed})`);
  }
  console.log(`  Report JSON:     ${reportPath}`);

  if (staticResult.findings.length > 0) {
    console.log('\nStatic Findings:');
    for (const f of staticResult.findings) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.rule} (${f.file}:${f.line}) — ${f.message}`);
    }
  }
  if (auditObj && auditObj.findings.length > 0) {
    console.log('\nRuntime Accident Findings:');
    for (const f of auditObj.findings) {
      console.log(`  [${f.severity.toUpperCase()}] ${f.rule} (${f.selector || 'page'}) — ${f.message}`);
    }
  }
  process.exit(0);
}

main().catch((err) => {
  console.error(`motion_check failed: ${err?.stack || err?.message || err}`);
  process.exit(1);
});
