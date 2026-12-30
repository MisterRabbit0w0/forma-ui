/* ==========================================================================
   Forma Rift: site-local showcase (rift.js)
   One invisible interactive copy of the interface sits on top; painted copies
   (one per style preset from ./assets/styles/) sit underneath, each clipped
   to the region between torn seams. Motion, Safe Triangle, theme ripple, and
   switchable material finishes (glass, fluted glass, grain) all come from
   ./assets/primitives/ and stay identical across every tear.
   ========================================================================== */

import { FORMA_PHYSICS, stepSpring, prefersReducedMotion, attachTactileLens } from './assets/primitives/physics.js';
import { createSafeTriangleMenu } from './assets/primitives/safe-triangle.js';
import { createThemeController } from './assets/primitives/intent.js';
import { attachGlassGlint } from './assets/primitives/glass.js';

const CMD = 'npx skills add MisterRabbit0w0/forma-ui';
const SRC = 'https://github.com/MisterRabbit0w0/forma-ui/blob/main/skills/forma-ui/';

/* Opt-in style presets loaded from ./assets/styles/*.css */
const UNIVERSES = [
  { key: 'paper', name: '纸', en: 'Paper', product: '长文阅读', axes: '安静、精致' },
  { key: 'night', name: '夜', en: 'Night', product: '交易监控台', axes: '密集、庄重' },
  { key: 'prussian', name: '标本', en: 'Prussian', product: '普鲁士蓝水彩海报', axes: '留白、手绘' },
  { key: 'brick', name: '砖', en: 'Brick', product: '音乐节抢票', axes: '喧闹、粗粝' },
  { key: 'cobalt', name: '钴', en: 'Cobalt', product: '少儿编程课', axes: '活泼、大胆' },
];

const MENU = {
  spring: [
    ['stepSpring', '帧率无关的二阶欠阻尼弹簧解析解', 'assets/primitives/physics.js'],
    ['attachTactileLens', '跟着选中项滑动的指示器', 'assets/primitives/physics.js'],
    ['linear() 弹簧曲线', '纯 CSS 的 crisp / balanced / bouncy', 'assets/primitives/motion.css'],
  ],
  material: [
    ['glass.css + glass.js', '吃宿主变量的液态玻璃与指针高光', 'assets/primitives/glass.css'],
    ['fluted-glass.css / grain.css', '长虹玻璃竖纹与零 JS 纸面噪点', 'assets/primitives/fluted-glass.css'],
    ['ink-wash.js', '湿边水彩滤镜与沾水笔手绘路径', 'assets/primitives/ink-wash.js'],
  ],
  interact: [
    ['createSafeTriangleMenu', '打开等 110ms，关闭等 220ms，对角防误关', 'assets/primitives/safe-triangle.js'],
    ['initIntentZones', '靠近、悬停或聚焦时显露次要操作', 'assets/primitives/intent.js'],
    ['createThemeController', '从点击处圆形扩散切换明暗', 'assets/primitives/intent.js'],
  ],
  styles: [
    ['prussian.css + prussian.md', '纸本水彩标本 × 瑞士海报（普鲁士蓝）', 'assets/styles/prussian.md'],
    ['paper.css / night.css', '长文阅读纸感与暗色监控台 token', 'assets/styles/paper.css'],
    ['brick.css / cobalt.css', '粗粝海报与高饱和活泼课程 token', 'assets/styles/brick.css'],
  ],
  verify: [
    ['check_visual.mjs', '本机 Chrome 任意视口截图与对比度检查', 'scripts/check_visual.mjs'],
    ['--steps / --surface', '串联交互断言与按页型提醒', 'scripts/check_visual.mjs'],
  ],
};

const root = document.documentElement;
const stage = document.getElementById('stage');
const tpl = document.getElementById('ui-template');

/* ── Build layers ───────────────────────────────────────────────────────── */
function makeLayer(u) {
  const el = document.createElement('div');
  el.className = u ? 'layer' : 'layer ghost';
  el.dataset.style = u ? u.key : 'paper';
  el.appendChild(tpl.content.cloneNode(true));
  if (u) {
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    el.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    el.querySelectorAll('[aria-controls],[aria-labelledby]').forEach((n) => {
      n.removeAttribute('aria-controls');
      n.removeAttribute('aria-labelledby');
    });
    const tag = document.createElement('div');
    tag.className = 'u-tag';
    tag.innerHTML = `<b>${u.name}</b><i>${u.product}</i><em>${u.axes}</em>`;
    el.appendChild(tag);
  }
  stage.appendChild(el);
  return el;
}

/* Headline glyphs sit in fixed 1em cells so every display face lines up. */
tpl.content.querySelectorAll('.title span').forEach((line) => {
  line.innerHTML = [...line.textContent].map((ch) => `<i>${ch}</i>`).join('');
});

const layers = UNIVERSES.map(makeLayer);
const ghost = makeLayer(null);
const ghostUI = ghost.querySelector('.ui');
const paintedUIs = layers.map((l) => l.querySelector('.ui'));
const allUIs = [ghostUI, ...paintedUIs];
const $ = (sel) => ghost.querySelector(sel);

/* ── Mirror engine: path-addressed attribute copy ───────────────────────── */
function pathOf(node) {
  const p = [];
  while (node && node !== ghostUI) {
    const parent = node.parentElement;
    if (!parent) return null;
    p.push(Array.prototype.indexOf.call(parent.children, node));
    node = parent;
  }
  return node === ghostUI ? p.reverse() : null;
}
function resolve(base, p) {
  let n = base;
  for (const i of p) {
    n = n.children[i];
    if (!n) return null;
  }
  return n;
}
function mirrorAttr(node, name) {
  const p = pathOf(node);
  if (!p) return;
  const v = node.getAttribute(name);
  for (const ui of paintedUIs) {
    const t = resolve(ui, p);
    if (!t) continue;
    if (v === null) t.removeAttribute(name);
    else t.setAttribute(name, v);
  }
}
new MutationObserver((muts) => {
  for (const m of muts) mirrorAttr(m.target, m.attributeName);
}).observe(ghostUI, {
  subtree: true,
  attributes: true,
  attributeFilter: [
    'class', 'style', 'hidden', 'aria-expanded', 'aria-selected', 'aria-checked',
    'data-open', 'data-hover', 'data-press', 'data-focus', 'data-state',
  ],
});

/* Hover, press, and focus become attributes so they mirror across layers. */
const HOVERABLE = 'button, a, .row';
let hovered = new Set();
function setHover(target) {
  const next = new Set();
  for (let n = target; n && n !== ghostUI; n = n.parentElement) {
    if (n.matches?.(HOVERABLE)) next.add(n);
  }
  for (const h of hovered) if (!next.has(h)) h.removeAttribute('data-hover');
  for (const h of next) if (!hovered.has(h)) h.setAttribute('data-hover', '');
  hovered = next;
}
ghostUI.addEventListener('pointerover', (e) => setHover(e.target));
ghostUI.addEventListener('pointerleave', () => setHover(null));

let pressed = null;
ghostUI.addEventListener('pointerdown', (e) => {
  pressed = e.target.closest('button, a');
  pressed?.setAttribute('data-press', '');
});
window.addEventListener('pointerup', () => { pressed?.removeAttribute('data-press'); pressed = null; });
window.addEventListener('pointercancel', () => { pressed?.removeAttribute('data-press'); pressed = null; });

ghostUI.addEventListener('focusin', (e) => {
  const t = e.target;
  if (t.matches(':focus-visible')) t.setAttribute('data-focus', '');
  t.closest('.row')?.setAttribute('data-focus', '');
});
ghostUI.addEventListener('focusout', (e) => {
  e.target.removeAttribute('data-focus');
  e.target.closest('.row')?.removeAttribute('data-focus');
});

/* Pointer-tracked glass glint on ghostUI mirrors onto all painted layers. */
attachGlassGlint(ghostUI);

/* ── Menu with safe triangle ────────────────────────────────────────────── */
const triPoly = document.getElementById('safe-tri');
function renderSub(id) {
  const html = (MENU[id] || [])
    .map(([name, desc, file]) =>
      `<a class="menu-item" href="${SRC}${file}" target="_blank" rel="noopener"><span class="mi-name">${name}</span><span class="mi-desc">${desc}</span></a>`)
    .join('');
  for (const ui of allUIs) ui.querySelector('.menu-sub').innerHTML = html;
}
createSafeTriangleMenu({
  triggerEl: $('#menu-trigger'),
  menuEl: $('#menu'),
  parentListEl: $('#menu-parents'),
  submenuEl: $('#menu-sub'),
  onSelectParent: renderSub,
  onOpenChange: (open) => {
    if (open) root.dataset.menuOpen = '';
    else delete root.dataset.menuOpen;
  },
  onTriangleUpdate: (tri) => {
    triPoly.setAttribute('points', tri ? tri.map((p) => `${p.x},${p.y}`).join(' ') : '');
  },
});

/* ── Theme ripple ───────────────────────────────────────────────────────── */
const themeCtl = createThemeController({ storageKey: 'forma_rift_theme' });
$('#theme-btn').addEventListener('click', (e) => themeCtl.toggle(e.currentTarget));

/* ── Segmented radio helper with spring lens ────────────────────────────── */
function wireSegmented(groupEl, lensEl, attr, onSelect, storageKey) {
  const lensCtl = attachTactileLens(groupEl, '.seg-btn', lensEl);
  function select(btn, instant = false) {
    groupEl.querySelectorAll('.seg-btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    lensCtl.setActive(btn, instant);
    onSelect(btn.dataset[attr]);
    try { localStorage.setItem(storageKey, btn.dataset[attr]); } catch {}
  }
  groupEl.addEventListener('click', (e) => {
    const b = e.target.closest('.seg-btn');
    if (b) select(b);
  });
  groupEl.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    const btns = [...groupEl.querySelectorAll('.seg-btn')];
    const i = btns.findIndex((b) => b.classList.contains('is-active'));
    const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const next = btns[(i + d + btns.length) % btns.length];
    select(next);
    next.focus();
    e.preventDefault();
  });
  try {
    const saved = localStorage.getItem(storageKey);
    const b = saved && groupEl.querySelector(`[data-${attr}="${saved}"]`);
    if (b) requestAnimationFrame(() => select(b, true));
  } catch {}
  return select;
}

wireSegmented($('#seg'), $('#seg-lens'), 'profile', (val) => {
  root.dataset.motion = val;
}, 'forma_rift_motion');

/* ── Switchable material primitives (independent of every style) ────────── */
const MATERIAL_TARGETS = '.cmd, .seg, .icon-btn';
function applyMaterial(mode) {
  root.dataset.material = mode;
  const isGlass = mode === 'glass';
  const isFluted = mode === 'fluted';
  const isGrain = mode === 'grain';

  ghostUI.querySelectorAll(MATERIAL_TARGETS).forEach((el) => {
    el.classList.toggle('f-glass', isGlass);
    el.classList.toggle('f-fluted', isFluted);
  });
  const menu = $('#menu');
  menu.classList.toggle('f-glass-overlay', isGlass);
  menu.classList.toggle('f-fluted-overlay', isFluted);
  ghostUI.querySelectorAll('.seg-lens').forEach((el) => {
    el.classList.toggle('f-glass-lens', isGlass);
  });

  layers.forEach((layer) => {
    layer.classList.toggle('f-grain', isGrain);
    const tag = layer.querySelector('.u-tag');
    if (tag) {
      tag.classList.toggle('f-glass', isGlass);
      tag.classList.toggle('f-fluted', isFluted);
    }
  });
}

wireSegmented($('#mat-seg'), $('#mat-lens'), 'material', applyMaterial, 'forma_rift_material');

/* ── Copy ───────────────────────────────────────────────────────────────── */
let copyTimer = 0;
function setCopy(label, state) {
  for (const ui of allUIs) ui.querySelector('.copy-label').textContent = label;
  const btn = $('#copy-btn');
  if (state) btn.dataset.state = state;
  else delete btn.dataset.state;
}
$('#copy-btn').addEventListener('click', async () => {
  let ok = true;
  try {
    await navigator.clipboard.writeText(CMD);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = CMD;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  setCopy(ok ? '已复制' : '没复制上', ok ? 'done' : '');
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => setCopy('复制', ''), 1600);
});

/* ==========================================================================
   Seams
   ========================================================================== */
const seamHost = document.getElementById('seams');
const edgesG = document.getElementById('edges');
const art = document.getElementById('seam-art');
const tab = document.getElementById('tear-tab');
const hint = document.getElementById('hint');

const MAX_SEAMS = UNIVERSES.length - 1;
const INITIAL_SEAMS = Math.min(3, MAX_SEAMS);
let axis = 'x';
let size = 0;
let cross = 0;
let seams = [];
let regions = [0];
let seedCounter = 1;
let touched = false;

const gap = () => (axis === 'x' ? 72 : 64);
const EDGE = 36;
const profile = () => (FORMA_PHYSICS[root.dataset.motion] || FORMA_PHYSICS.balanced).travel;

function measure() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const nextAxis = w < 720 ? 'y' : 'x';
  const nextSize = nextAxis === 'x' ? w : h;
  if (size) {
    for (const s of seams) {
      s.x = (s.x / size) * nextSize;
      s.target = (s.target / size) * nextSize;
    }
  }
  axis = nextAxis;
  size = nextSize;
  cross = nextAxis === 'x' ? h : w;
  root.dataset.axis = axis;
  art.setAttribute('viewBox', `0 0 ${w} ${h}`);
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function edgePoints(s) {
  const step = 10;
  const n = Math.ceil(cross / step) + 1;
  const amp = 2.4 + Math.min(10, Math.abs(s.v) / 160);
  const pts = [];
  for (let i = -1; i <= n; i++) {
    const c = i * step;
    const off = (hash(s.seed * 97.3 + i) - 0.5) * amp * 1.1 + Math.sin(i * 0.7 + s.seed) * amp * 0.45;
    pts.push([s.x + off, c]);
  }
  return pts;
}
const toXY = ([a, c]) => (axis === 'x' ? [a, c] : [c, a]);
function straight(a) {
  return [[a, -12], [a, cross + 12]];
}

function render() {
  const edges = seams.map(edgePoints);
  const tabReserve = axis === 'x' && seams.length < MAX_SEAMS ? 96 : 0;
  layers.forEach((layer, u) => {
    const r = regions.indexOf(u);
    if (r < 0) {
      layer.dataset.off = '';
      return;
    }
    delete layer.dataset.off;
    const lo = r > 0 ? edges[r - 1] : straight(-4);
    const hi = r < seams.length ? edges[r] : straight(size + 4);
    const pts = [...lo, ...hi.slice().reverse()].map(toXY);
    layer.style.clipPath = `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
    const a0 = r > 0 ? seams[r - 1].x : 0;
    const rawA1 = r < seams.length ? seams[r].x : size;
    const a1 = r === seams.length ? Math.max(a0, rawA1 - tabReserve) : rawA1;
    layer.style.setProperty('--tag-a', `${((a0 + a1) / 2).toFixed(1)}px`);
    if (a1 - a0 < (axis === 'x' ? 130 : 120)) layer.dataset.narrow = '';
    else delete layer.dataset.narrow;
    if (a1 - a0 < 250) layer.dataset.compact = '';
    else delete layer.dataset.compact;
    if (r === seams.length) layer.dataset.last = '';
    else delete layer.dataset.last;
  });

  edgesG.innerHTML = edges
    .map((pts) => {
      const d = `M${pts.map(toXY).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
      return `<path class="edge-shadow" d="${d}"/><path class="edge-line" d="${d}"/>`;
    })
    .join('');

  seams.forEach((s) => {
    const off = s.x - 14;
    s.el.style.transform = axis === 'x' ? `translate3d(${off}px,0,0)` : `translate3d(0,${off}px,0)`;
  });

  tab.hidden = seams.length >= MAX_SEAMS;

  const first = axis === 'x' ? seams[0] : seams[1] || seams[0];
  if (first && !touched) {
    const kr = first.el.querySelector('.knob').getBoundingClientRect();
    const hw = hint.offsetWidth;
    const x = axis === 'x' ? kr.left + kr.width / 2 - hw / 2 : kr.left - hw - 6;
    const y = axis === 'x' ? kr.top - 44 : kr.top + kr.height / 2 + 10;
    hint.style.transform = `translate3d(${x}px,${y}px,0)`;
  }
}

let raf = 0;
let lastTs = 0;
function kick() {
  if (!raf) {
    lastTs = 0;
    raf = requestAnimationFrame(tick);
  }
}
function tick(ts) {
  raf = 0;
  const dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
  lastTs = ts;
  const prof = profile();
  const now = performance.now();
  let active = false;
  for (const s of [...seams]) {
    if (s.dragging) {
      active = true;
      if (now - s.lastT > 40) s.v *= 0.8;
      continue;
    }
    if (prefersReducedMotion()) {
      s.x = s.target;
      s.v = 0;
    } else {
      const r = stepSpring({ x: s.x, v: s.v }, s.target, prof, dt, 0.3);
      s.x = r.x;
      s.v = r.v;
      if (!r.settled) active = true;
    }
    if (s.removing && Math.abs(s.x - s.target) < 2) finishRemove(s);
  }
  render();
  if (active) raf = requestAnimationFrame(tick);
  else if (!introTimer) seamHost.inert = false;
}

function bounds(s) {
  const i = seams.indexOf(s);
  const lo = i > 0 ? seams[i - 1].x + gap() : 0;
  const hi = i < seams.length - 1 ? seams[i + 1].x - gap() : size;
  return { i, lo, hi: Math.max(lo, hi) };
}

function fitTargets() {
  const staying = seams.filter((s) => !s.removing);
  staying.forEach((s, i) => {
    const lo = i > 0 ? staying[i - 1].target + gap() : 0;
    const hi = size - gap() * (staying.length - 1 - i);
    s.target = Math.max(lo, Math.min(hi, s.target));
  });
}

function createSeam(at) {
  const s = { seed: seedCounter++ * 3.7, x: at, v: 0, target: at, dragging: false, lastT: 0, removing: null };
  const el = document.createElement('div');
  el.className = 'seam';
  el.innerHTML =
    '<button class="knob" type="button" aria-label="裂缝：方向键移动，Delete 合上"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5"/><path d="m15 7 5 5-5 5"/></svg></button>';
  s.el = el;
  seamHost.appendChild(el);
  bindDrag(el, () => s);
  el.querySelector('.knob').addEventListener('keydown', (e) => onKnobKey(e, s));
  return s;
}

function pos(e) {
  return axis === 'x' ? e.clientX : e.clientY;
}

function bindDrag(handle, getSeam) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    const s = getSeam(e);
    if (!s) return;
    e.preventDefault();
    handle.setPointerCapture?.(e.pointerId);
    const p0 = pos(e);
    const grab = p0 - s.x;
    let moved = false;
    s.dragging = true;
    s.removing = null;
    s.v = 0;
    s.lastT = performance.now();
    s.el.dataset.drag = '';
    markTouched();
    kick();

    const move = (ev) => {
      const now = performance.now();
      const dt = Math.max((now - s.lastT) / 1000, 0.004);
      const { lo, hi } = bounds(s);
      const nx = Math.min(hi, Math.max(lo, pos(ev) - grab));
      const inst = (nx - s.x) / dt;
      s.v = Math.max(-4000, Math.min(4000, s.v * 0.5 + inst * 0.5));
      s.x = nx;
      s.lastT = now;
      if (Math.abs(pos(ev) - p0) > 3) moved = true;
      kick();
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      s.dragging = false;
      delete s.el.dataset.drag;
      release(s, moved);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  });
}

function release(s, moved, fallback) {
  const { lo, hi } = bounds(s);
  if (!moved && fallback != null) {
    s.target = Math.min(hi, Math.max(lo, fallback));
    kick();
    return;
  }
  const projected = s.x + s.v * 0.14;
  if (lo === 0 && projected < EDGE) {
    s.removing = 'start';
    s.target = 0;
  } else if (hi === size && projected > size - EDGE) {
    s.removing = 'end';
    s.target = size;
  } else {
    s.target = Math.min(hi, Math.max(lo, projected, EDGE + 8), size - EDGE - 8);
  }
  kick();
}

function finishRemove(s) {
  const i = seams.indexOf(s);
  if (i < 0) return;
  regions.splice(s.removing === 'start' ? i : i + 1, 1);
  seams.splice(i, 1);
  s.el.remove();
}

function nextUniverse() {
  return UNIVERSES.findIndex((_, u) => !regions.includes(u));
}

function spreadEvenly(full = false) {
  const n = seams.length + 1;
  const span = axis === 'x' && !full ? Math.min(size, Math.max(size * 0.5, 640)) : size;
  seams.forEach((s, i) => {
    s.removing = null;
    s.target = Math.round((span * (i + 1)) / n);
  });
  kick();
}

function addSeamFromEnd() {
  if (seams.length >= MAX_SEAMS) return null;
  const s = createSeam(size);
  seams.push(s);
  regions.push(nextUniverse());
  return s;
}

let tabPointerHandled = false;
tab.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType !== 'touch') return;
  tabPointerHandled = true;
  const s = addSeamFromEnd();
  if (!s) return;
  e.preventDefault();
  tab.setPointerCapture?.(e.pointerId);
  const p0 = pos(e);
  let moved = false;
  s.dragging = true;
  s.lastT = performance.now();
  s.el.dataset.drag = '';
  markTouched();
  const move = (ev) => {
    const now = performance.now();
    const dt = Math.max((now - s.lastT) / 1000, 0.004);
    const { lo, hi } = bounds(s);
    const nx = Math.min(hi, Math.max(lo, size - (p0 - pos(ev))));
    s.v = Math.max(-4000, Math.min(4000, s.v * 0.5 + ((nx - s.x) / dt) * 0.5));
    s.x = nx;
    s.lastT = now;
    if (Math.abs(pos(ev) - p0) > 3) moved = true;
    kick();
  };
  const up = () => {
    tab.removeEventListener('pointermove', move);
    tab.removeEventListener('pointerup', up);
    tab.removeEventListener('pointercancel', up);
    s.dragging = false;
    delete s.el.dataset.drag;
    if (moved) release(s, true);
    else spreadEvenly(true);
    setTimeout(() => { tabPointerHandled = false; }, 0);
  };
  tab.addEventListener('pointermove', move);
  tab.addEventListener('pointerup', up);
  tab.addEventListener('pointercancel', up);
  kick();
});
tab.addEventListener('click', () => {
  if (tabPointerHandled) {
    tabPointerHandled = false;
    return;
  }
  const s = addSeamFromEnd();
  if (!s) return;
  spreadEvenly(true);
  markTouched();
  s.el.querySelector('.knob').focus();
});

function onKnobKey(e, s) {
  const back = axis === 'x' ? 'ArrowLeft' : 'ArrowUp';
  const fwd = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
  const { lo, hi } = bounds(s);
  if (e.key === back || e.key === fwd) {
    const d = (e.key === fwd ? 1 : -1) * (e.shiftKey ? 96 : 24);
    s.target = Math.min(hi, Math.max(lo, s.target + d));
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    if (hi === size) {
      s.removing = 'end';
      s.target = size;
    } else if (lo === 0) {
      s.removing = 'start';
      s.target = 0;
    } else {
      s.removing = 'end';
      s.target = s.x;
    }
    tab.focus();
  } else {
    return;
  }
  e.preventDefault();
  markTouched();
  kick();
}

let introTimer = 0;
function markTouched() {
  if (touched) return;
  touched = true;
  hint.dataset.off = '';
  if (introTimer) {
    clearTimeout(introTimer);
    introTimer = 0;
    landIntro();
  }
}

/* ── Boot ───────────────────────────────────────────────────────────────── */
measure();
window.addEventListener('resize', () => {
  measure();
  if (!introTimer) {
    fitTargets();
    kick();
  }
  render();
});

for (let i = 0; i < INITIAL_SEAMS; i++) addSeamFromEnd();
seamHost.inert = true;
function landIntro() {
  if (axis === 'x') {
    spreadEvenly(true);
    return;
  }
  const mid = (a, b) => Math.round((ghost.querySelector(a).getBoundingClientRect().bottom +
    ghost.querySelector(b).getBoundingClientRect().top) / 2);
  const rows = ghost.querySelectorAll('.row');
  const r = rows[Math.min(2, rows.length - 1)].getBoundingClientRect();
  const stops = [mid('.title', '.lede'), mid('.controls', '.kit-title'), Math.round(r.bottom)];
  seams.forEach((s, i) => {
    s.removing = null;
    s.target = stops[i] ?? s.target;
  });
  kick();
}
render();
if (prefersReducedMotion()) {
  landIntro();
} else {
  introTimer = setTimeout(() => {
    introTimer = 0;
    landIntro();
  }, 420);
}
