import {
  FORMA_PHYSICS,
  stepSpring,
  attachTactileLens,
  attachDragSpring,
  prefersReducedMotion,
} from './primitives/physics.js';
import { createSafeTriangleMenu } from './primitives/safe-triangle.js';
import { createThemeController, initIntentZones } from './primitives/intent.js';
import { ICONS } from './lab-icons.js';

function attachPointerGlint(scope = document) {
  const onMove = (e) => {
    const target = e.target.closest('.f-control, .f-glint');
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.setProperty('--glint-x', `${(e.clientX - r.left).toFixed(1)}px`);
    target.style.setProperty('--glint-y', `${(e.clientY - r.top).toFixed(1)}px`);
  };
  scope.addEventListener('pointermove', onMove, { passive: true });
  return () => scope.removeEventListener('pointermove', onMove);
}

const root = document.documentElement;
const INSTALL_CMD = 'npx skills add MisterRabbit0w0/forma-ui';

const MENU_DATA = {
  surface: [
    { kind: 'axis', axis: 'surface', val: 'matte', label: 'Matte', meta: 'Flat · 1px' },
    { kind: 'axis', axis: 'surface', val: 'glass', label: 'Liquid Glass', meta: 'Optics · Rim' },
  ],
  palette: [
    { kind: 'axis', axis: 'palette', val: 'neutral', label: 'Pure Neutral', meta: '#FFF · #181818' },
    { kind: 'axis', axis: 'palette', val: 'warm', label: 'Warm Paper', meta: 'L0.98 · H75' },
  ],
  type: [
    { kind: 'axis', axis: 'type', val: 'geist', label: 'Geist', meta: 'Proportional' },
    { kind: 'axis', axis: 'type', val: 'maple', label: 'Maple Mono CN', meta: 'Monospace' },
  ],
  motion: [
    { kind: 'axis', axis: 'motion', val: 'crisp', label: 'Crisp', meta: 'ω24 · ζ0.88' },
    { kind: 'axis', axis: 'motion', val: 'balanced', label: 'Balanced', meta: 'ω19 · ζ0.68' },
    { kind: 'axis', axis: 'motion', val: 'bouncy', label: 'Bouncy', meta: 'ω17.5 · ζ0.42' },
  ],
  files: [
    { kind: 'file', val: 'motion.css', label: 'motion.css', meta: 'linear() · a11y' },
    { kind: 'file', val: 'physics.js', label: 'physics.js', meta: 'ω/ζ · Drag' },
    { kind: 'file', val: 'safe-triangle.js', label: 'safe-triangle.js', meta: '110ms · Δ' },
    { kind: 'file', val: 'intent.js', label: 'intent.js', meta: 'Reveal · VT' },
  ],
};

const PRESETS = {
  minimal: { theme: 'light', palette: 'neutral', surface: 'matte', type: 'geist', motion: 'crisp', hue: null },
  paper: { theme: 'light', palette: 'warm', surface: 'glass', type: 'maple', motion: 'balanced', hue: 355 },
  obsidian: { theme: 'dark', palette: 'warm', surface: 'glass', type: 'geist', motion: 'balanced', hue: 352 },
  bouncy: { theme: 'light', palette: 'neutral', surface: 'glass', type: 'geist', motion: 'bouncy', hue: 256 },
};

const MOTION_READOUT = {
  crisp: 'ω24 · ζ0.88',
  balanced: 'ω19 · ζ0.68',
  bouncy: 'ω17.5 · ζ0.42',
};

const MARK_RADIUS = {
  crisp: '3.2',
  balanced: '5.5',
  bouncy: '8.5',
};

const segControllers = new Map();
const fileCache = new Map();
let activeMenuParent = 'surface';
let showSafeTriangle = true;
let currentHue = 355;
let isMono = false;
let soundEnabled = false;
let audioCtx = null;
let lastTriggerEl = null;

const hueTrack = document.getElementById('hue-track');
const hueThumb = document.getElementById('hue-thumb');
const monoBtn = document.getElementById('btn-mono');
const hueSpring = { x: 0, v: 0 };
let hueTargetX = 0;
let hueRaf = 0;
let hueLastTs = 0;
let lastDetentBucket = Math.floor(currentHue / 15);

function setSvg(el, iconName) {
  if (!el) return;
  const svg = el.querySelector('svg');
  if (svg && ICONS[iconName]) svg.innerHTML = ICONS[iconName];
}

/* ── Procedural Web Audio Tactile Micro-Sound (Opt-in, zero assets) ── */
function playTick(kind = 'tap') {
  if (!soundEnabled) return;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  if (!audioCtx) audioCtx = new AudioCtor();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});

  const now = audioCtx.currentTime;
  const mode = root.getAttribute('data-motion') || 'balanced';
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  if (kind === 'confirm') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.085);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
    return;
  }

  if (mode === 'crisp') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(kind === 'detent' ? 1650 : 1950, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.016);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  } else if (mode === 'bouncy') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'detent' ? 380 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.028);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.06);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.072);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(kind === 'detent' ? 840 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.028);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    return ok;
  }
}

function getState() {
  return {
    theme: root.getAttribute('data-theme') || 'light',
    palette: root.getAttribute('data-palette') || 'warm',
    surface: root.getAttribute('data-surface') || 'glass',
    type: root.getAttribute('data-type') || 'geist',
    motion: root.getAttribute('data-motion') || 'balanced',
    hue: isMono ? null : Math.round(currentHue),
  };
}

/* ── Live OKLCH 10% Single Accent Application ── */
function applyAccent(hue, mono = false) {
  isMono = Boolean(mono);
  const dark = (root.getAttribute('data-theme') || 'light') === 'dark';

  if (isMono) {
    root.setAttribute('data-accent', 'ink');
    root.style.removeProperty('--accent-h');
    root.style.removeProperty('--accent-c');
    root.style.removeProperty('--accent-l');
  } else {
    currentHue = ((hue % 360) + 360) % 360;
    root.removeAttribute('data-accent');
    root.style.setProperty('--accent-h', currentHue.toFixed(1));
    root.style.setProperty('--accent-c', dark ? '0.132' : '0.178');
    root.style.setProperty('--accent-l', dark ? '0.785' : '0.530');
  }

  const monoBtn = document.getElementById('btn-mono');
  const hueReadout = document.getElementById('hue-readout');
  const hueTrack = document.getElementById('hue-track');
  if (monoBtn) monoBtn.setAttribute('aria-pressed', isMono ? 'true' : 'false');
  if (hueReadout) hueReadout.textContent = isMono ? 'Mono' : `${Math.round(currentHue)}°`;
  if (hueTrack) hueTrack.setAttribute('aria-valuenow', String(Math.round(currentHue)));
  syncHueThumb(true);
}

function syncUI(instantLenses = false) {
  const st = getState();

  document.querySelectorAll('.seg[data-axis]').forEach((seg) => {
    const axis = seg.dataset.axis;
    const val = st[axis];
    let matched = null;
    seg.querySelectorAll('.seg-btn').forEach((btn) => {
      const on = btn.dataset.val === val;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on) matched = btn;
    });
    const ctl = segControllers.get(axis);
    if (ctl && matched) ctl.setActive(matched, instantLenses);
  });

  const label = MOTION_READOUT[st.motion] || MOTION_READOUT.balanced;
  const w1 = document.getElementById('wave-readout');
  const w2 = document.getElementById('lens-clone-readout');
  if (w1) w1.textContent = label;
  if (w2) w2.textContent = label;

  const brandRect = document.getElementById('brand-rect');
  if (brandRect) {
    brandRect.setAttribute('rx', MARK_RADIUS[st.motion] || '5.5');
  }

  renderSubmenu(activeMenuParent);
}

function setAxis(axis, value) {
  playTick('tap');
  if (axis === 'theme') {
    themeCtl.set(value);
  } else {
    root.setAttribute(`data-${axis}`, value);
  }
  syncUI(false);
  if (axis === 'motion') {
    lensCtl.impulse(680, -180);
  }
}

/* ── Sound Toggle ── */
const soundBtn = document.getElementById('btn-sound');
const soundIcon = document.getElementById('sound-icon');
if (soundBtn) {
  soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
    setSvg(soundIcon, soundEnabled ? 'volumeOn' : 'volumeOff');
    if (soundEnabled) playTick('confirm');
  });
}

/* ── Theme Controller (Circular View Transition Ripple) ── */
const themeIconEl = document.getElementById('theme-icon');
const themeBtn = document.getElementById('btn-theme');
const themeCtl = createThemeController({
  storageKey: 'forma_lab_theme',
  defaultTheme: 'light',
  onChange(theme) {
    setSvg(themeIconEl, theme === 'dark' ? 'moon' : 'sun');
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light' : 'Switch to dark');
    }
    applyAccent(currentHue, isMono);
  },
});

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    playTick('tap');
    themeCtl.toggle(themeBtn);
  });
}

/* ── Top Dock & Bottom OR-Rail Lenses ── */
const topDock = document.getElementById('top-dock');
const topDockLens = document.getElementById('top-dock-lens');
const dockLensCtl = attachTactileLens(topDock, '.dock-btn', topDockLens, { followHover: true });

document.querySelectorAll('.seg[data-axis]').forEach((seg) => {
  const axis = seg.dataset.axis;
  const lens = seg.querySelector('.f-lens');
  const ctl = attachTactileLens(seg, '.seg-btn', lens, { followHover: false });
  segControllers.set(axis, ctl);
  seg.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    setAxis(axis, btn.dataset.val);
  });
});

/* ── Real-Time Damped Spring Oscilloscope Wave ── */
const waveCanvas = document.getElementById('spring-wave');
const waveCtx = waveCanvas ? waveCanvas.getContext('2d') : null;
const waveSamples = new Array(140).fill(0);
let latestWaveVal = 0;
let waveEnergy = 0;
let waveRaf = 0;

function resizeWaveCanvas() {
  if (!waveCanvas) return;
  const r = waveCanvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  waveCanvas.width = Math.max(1, Math.round(r.width * dpr));
  waveCanvas.height = Math.max(1, Math.round(r.height * dpr));
}

function drawWave() {
  waveRaf = 0;
  if (!waveCtx || !waveCanvas) return;
  const w = waveCanvas.width;
  const h = waveCanvas.height;
  waveCtx.clearRect(0, 0, w, h);

  waveSamples.shift();
  waveSamples.push(latestWaveVal);
  latestWaveVal *= 0.92;

  if (waveEnergy < 0.015) {
    waveEnergy = 0;
    waveSamples.fill(0);
    return;
  }

  const accentColor = getComputedStyle(root).getPropertyValue('--accent').trim() || '#e11d48';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  waveCtx.save();
  waveCtx.globalAlpha = Math.min(0.42, waveEnergy * 0.42);
  waveCtx.strokeStyle = accentColor;
  waveCtx.lineWidth = 1.5 * dpr;
  waveCtx.lineCap = 'round';
  waveCtx.lineJoin = 'round';
  waveCtx.beginPath();

  const len = waveSamples.length;
  for (let i = 0; i < len; i++) {
    const x = (i / (len - 1)) * w;
    const norm = Math.max(-1, Math.min(1, waveSamples[i] / 140));
    const y = h * 0.5 + norm * h * 0.28;
    if (i === 0) {
      waveCtx.moveTo(x, y);
    } else {
      const px = ((i - 1) / (len - 1)) * w;
      const pnorm = Math.max(-1, Math.min(1, waveSamples[i - 1] / 140));
      const py = h * 0.5 + pnorm * h * 0.28;
      waveCtx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
    }
  }
  waveCtx.stroke();
  waveCtx.restore();

  waveEnergy *= 0.965;
  if (waveEnergy >= 0.015) {
    waveRaf = requestAnimationFrame(drawWave);
  }
}

function pushWaveSample(displacement, active) {
  latestWaveVal = displacement;
  if (active) {
    waveEnergy = Math.min(1, Math.max(waveEnergy, Math.min(1, Math.abs(displacement) / 36 + 0.45)));
  }
  if (!waveRaf && waveEnergy > 0.015) {
    waveRaf = requestAnimationFrame(drawWave);
  }
}

resizeWaveCanvas();
window.addEventListener('resize', resizeWaveCanvas);

/* ── Playable Optical Magnifying Glass Lens ── */
const opticalStage = document.getElementById('optical-stage');
const opticalLens = document.getElementById('optical-lens');
const lensCloneStage = document.getElementById('lens-clone-stage');
const specimenText = document.getElementById('specimen-text');
const lensCloneWord = document.getElementById('lens-clone-word');
const lensCoords = document.getElementById('lens-coords');

if (specimenText && lensCloneWord) {
  specimenText.addEventListener('input', () => {
    lensCloneWord.textContent = specimenText.textContent || 'Forma';
  });
}

const isCompact = () => window.innerWidth <= 720;

const lensCtl = attachDragSpring(opticalLens, {
  initialX: isCompact() ? 58 : 112,
  initialY: isCompact() ? -6 : -8,
  maxX: 340,
  maxY: 120,
  velocityDeform: true,
  onGrab() {
    playTick('tap');
  },
  resolveTarget({ x, y, vx, vy }) {
    const speed = Math.hypot(vx, vy);
    const limX = Math.max(84, (opticalStage?.clientWidth || 640) * 0.36);
    const limY = 84;
    if (speed > 420) {
      // Flick projection with subtle magnetic docking across 3 calm anchors
      const projX = x + vx * 0.14;
      const projY = Math.max(-limY, Math.min(limY, y + vy * 0.10));
      const anchors = [-Math.min(176, limX * 0.72), 0, Math.min(176, limX * 0.72)];
      let bestX = anchors[1];
      let bestD = Infinity;
      for (const a of anchors) {
        const d = Math.abs(projX - a);
        if (d < bestD) { bestD = d; bestX = a; }
      }
      playTick('detent');
      return { x: bestX, y: Math.abs(projY) < 28 ? 0 : projY * 0.45 };
    }
    return {
      x: Math.max(-limX, Math.min(limX, x)),
      y: Math.max(-limY, Math.min(limY, y)),
    };
  },
  onMove({ x, y, vx, vy, dragging, settled }) {
    const mag = root.getAttribute('data-surface') === 'glass' ? 1.22 : 1.06;
    if (lensCloneStage) {
      lensCloneStage.style.transform = `translate(-50%, -50%) scale(${mag}) translate3d(${(-x).toFixed(2)}px, ${(-y).toFixed(2)}px, 0)`;
    }
    const aperture = opticalLens?.querySelector('.lens-aperture');
    if (aperture) {
      aperture.style.backgroundPosition = `${(-x * mag).toFixed(1)}px ${(-y * mag).toFixed(1)}px`;
    }
    if (lensCoords) {
      lensCoords.textContent = `${Math.round(x)}, ${Math.round(y)}`;
    }
    const moving = dragging || !settled || Math.hypot(vx, vy) > 10;
    if (moving) {
      pushWaveSample(vx * 0.14 + (x - 0) * 0.18, true);
    }
  },
});

// Click open field to summon the Lens smoothly with spring physics
if (opticalStage) {
  opticalStage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#optical-lens, #specimen-text, button')) return;
    const r = opticalStage.getBoundingClientRect();
    const nx = Math.max(-r.width * 0.36, Math.min(r.width * 0.36, e.clientX - (r.left + r.width / 2)));
    const ny = Math.max(-88, Math.min(88, e.clientY - (r.top + r.height / 2)));
    playTick('tap');
    lensCtl.setTarget(nx, ny);
  });
}

// Keyboard nudge on lens
if (opticalLens) {
  let kx = isCompact() ? 58 : 112;
  let ky = -8;
  opticalLens.addEventListener('keydown', (e) => {
    const step = 36;
    if (e.key === 'ArrowLeft') kx -= step;
    else if (e.key === 'ArrowRight') kx += step;
    else if (e.key === 'ArrowUp') ky -= step;
    else if (e.key === 'ArrowDown') ky += step;
    else if (e.key === ' ') {
      e.preventDefault();
      lensCtl.impulse(920, -220);
      playTick('tap');
      return;
    } else return;
    e.preventDefault();
    lensCtl.setTarget(Math.max(-240, Math.min(240, kx)), Math.max(-84, Math.min(84, ky)));
    playTick('detent');
  });
}

const impulseBtn = document.getElementById('btn-impulse');
if (impulseBtn) {
  impulseBtn.addEventListener('click', () => {
    playTick('tap');
    lensCtl.setTarget(0, 0);
    lensCtl.impulse(1050, -260);
  });
}

/* ── Continuous OKLCH Hue Scrub Rail ── */
function hueTrackWidth() {
  if (!hueTrack) return 192;
  return Math.max(40, hueTrack.clientWidth - 32);
}

function tickHue(ts) {
  hueRaf = 0;
  const dt = hueLastTs ? (ts - hueLastTs) / 1000 : 1 / 60;
  hueLastTs = ts;
  const prof = FORMA_PHYSICS[root.getAttribute('data-motion') || 'balanced'] || FORMA_PHYSICS.balanced;
  const res = stepSpring(hueSpring, hueTargetX, prof.travel, dt, 0.15);
  hueSpring.x = res.x;
  hueSpring.v = res.v;
  if (hueThumb) {
    hueThumb.style.transform = `translate3d(${hueSpring.x.toFixed(2)}px, 0, 0)`;
  }
  if (!res.settled) hueRaf = requestAnimationFrame(tickHue);
  else hueLastTs = 0;
}

function syncHueThumb(instant = false) {
  const w = hueTrackWidth();
  hueTargetX = (currentHue / 360) * w;
  if (instant || prefersReducedMotion()) {
    hueSpring.x = hueTargetX;
    hueSpring.v = 0;
    if (hueThumb) hueThumb.style.transform = `translate3d(${hueSpring.x.toFixed(2)}px, 0, 0)`;
    return;
  }
  if (!hueRaf) {
    hueLastTs = 0;
    hueRaf = requestAnimationFrame(tickHue);
  }
}

if (hueTrack) {
  let scrubbing = false;
  const updateFromClientX = (clientX) => {
    const r = hueTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - (r.left + 16)) / Math.max(1, r.width - 32)));
    const nextHue = ratio * 360;
    const bucket = Math.floor(nextHue / 15);
    if (bucket !== lastDetentBucket) {
      lastDetentBucket = bucket;
      playTick('detent');
    }
    applyAccent(nextHue, false);
  };

  hueTrack.addEventListener('pointerdown', (e) => {
    scrubbing = true;
    hueTrack.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  });
  hueTrack.addEventListener('pointermove', (e) => {
    if (!scrubbing) return;
    updateFromClientX(e.clientX);
  });
  hueTrack.addEventListener('pointerup', () => { scrubbing = false; });
  hueTrack.addEventListener('pointercancel', () => { scrubbing = false; });
  hueTrack.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); applyAccent(currentHue - 12, false); playTick('detent'); }
    if (e.key === 'ArrowRight') { e.preventDefault(); applyAccent(currentHue + 12, false); playTick('detent'); }
  });
  window.addEventListener('resize', () => syncHueThumb(true));
}

if (monoBtn) {
  monoBtn.addEventListener('click', () => {
    playTick('tap');
    applyAccent(currentHue, !isMono);
  });
}

/* ── Liquid Slide-to-Copy Track ── */
const slideTrack = document.getElementById('slide-track');
const slideThumb = document.getElementById('slide-thumb');
const slideFill = document.getElementById('slide-fill');
const slideLabel = document.getElementById('slide-label');
const slideIcon = document.getElementById('slide-thumb-icon');

if (slideTrack && slideThumb) {
  const slideSpring = { x: 0, v: 0 };
  let slideTarget = 0;
  let slideRaf = 0;
  let slideLastTs = 0;
  let sliding = false;
  let moved = false;
  let startX = 0;
  let resetTimer = null;

  const maxSlide = () => Math.max(40, slideTrack.clientWidth - 44);

  function renderSlide(x, stretching = false) {
    const max = maxSlide();
    const ratio = Math.max(0, Math.min(1, x / max));
    const stretch = stretching && !prefersReducedMotion() ? 1 + Math.min(0.14, Math.abs(slideSpring.v) / 2200) : 1;
    slideThumb.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) scale(${stretch.toFixed(3)}, ${(1 / Math.sqrt(stretch)).toFixed(3)})`;
    if (slideFill) slideFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  function tickSlide(ts) {
    slideRaf = 0;
    if (sliding) return;
    const dt = slideLastTs ? (ts - slideLastTs) / 1000 : 1 / 60;
    slideLastTs = ts;
    const prof = FORMA_PHYSICS[root.getAttribute('data-motion') || 'balanced'] || FORMA_PHYSICS.balanced;
    const res = stepSpring(slideSpring, slideTarget, prof.travel, dt, 0.2);
    slideSpring.x = res.x;
    slideSpring.v = res.v;
    renderSlide(slideSpring.x, true);
    if (!res.settled) slideRaf = requestAnimationFrame(tickSlide);
    else slideLastTs = 0;
  }

  function animateSlideTo(target) {
    slideTarget = target;
    if (prefersReducedMotion()) {
      slideSpring.x = target;
      slideSpring.v = 0;
      renderSlide(target, false);
      return;
    }
    if (!slideRaf) {
      slideLastTs = 0;
      slideRaf = requestAnimationFrame(tickSlide);
    }
  }

  async function confirmCopy() {
    clearTimeout(resetTimer);
    await copyText(INSTALL_CMD);
    playTick('confirm');
    slideTrack.classList.add('is-copied');
    setSvg(slideIcon, 'check');
    if (slideLabel) slideLabel.textContent = 'Copied · npx skills add MisterRabbit0w0/forma-ui';
    animateSlideTo(maxSlide());
    resetTimer = setTimeout(() => {
      slideTrack.classList.remove('is-copied');
      setSvg(slideIcon, 'arrowRight');
      if (slideLabel) slideLabel.textContent = INSTALL_CMD;
      animateSlideTo(0);
    }, 1600);
  }

  slideTrack.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    sliding = true;
    moved = false;
    startX = e.clientX - slideSpring.x;
    slideTrack.dataset.sliding = 'true';
    slideTrack.setPointerCapture?.(e.pointerId);
    if (slideRaf) { cancelAnimationFrame(slideRaf); slideRaf = 0; }
  });

  slideTrack.addEventListener('pointermove', (e) => {
    if (!sliding) return;
    const max = maxSlide();
    const nx = Math.max(0, Math.min(max, e.clientX - startX));
    if (Math.abs(nx - slideSpring.x) > 3) moved = true;
    slideSpring.v = (nx - slideSpring.x) * 40;
    slideSpring.x = nx;
    renderSlide(nx, true);
  });

  const finishSlide = () => {
    if (!sliding) return;
    sliding = false;
    delete slideTrack.dataset.sliding;
    const ratio = slideSpring.x / maxSlide();
    if (!moved || ratio >= 0.68) {
      confirmCopy();
    } else {
      animateSlideTo(0);
    }
  };

  slideTrack.addEventListener('pointerup', finishSlide);
  slideTrack.addEventListener('pointercancel', finishSlide);
  slideTrack.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      confirmCopy();
    }
  });
}

/* ── Desktop Multi-Level Menu with Live Safe Triangle Δ ── */
const navPrimitives = document.getElementById('nav-primitives');
const primitivesMenu = document.getElementById('primitives-menu');
const menuParents = document.getElementById('menu-parents');
const menuSubmenu = document.getElementById('menu-submenu');
const menuSubitems = document.getElementById('menu-subitems');
const triSvg = document.getElementById('safe-triangle-svg');
const triPoly = document.getElementById('safe-triangle-poly');
const triToggle = document.getElementById('toggle-safe-tri');

function renderSubmenu(parentId) {
  activeMenuParent = parentId || 'surface';
  if (!menuSubitems) return;
  const items = MENU_DATA[activeMenuParent] || [];
  const st = getState();
  menuSubitems.innerHTML = items
    .map((item) => {
      const selected = item.kind === 'axis' && st[item.axis] === item.val;
      return `
        <button class="menu-subitem${selected ? ' is-selected' : ''}" type="button" data-kind="${item.kind}" data-axis="${item.axis || ''}" data-val="${item.val}">
          <span>${item.label}</span>
          <span class="menu-sub-meta">${item.meta}</span>
        </button>`;
    })
    .join('');
}

if (menuSubitems) {
  menuSubitems.addEventListener('click', (e) => {
    const btn = e.target.closest('.menu-subitem');
    if (!btn) return;
    if (btn.dataset.kind === 'axis') {
      setAxis(btn.dataset.axis, btn.dataset.val);
    } else if (btn.dataset.kind === 'file') {
      openSheetFor(btn.dataset.val, btn);
    }
  });
}

if (triToggle) {
  triToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    showSafeTriangle = !showSafeTriangle;
    triToggle.setAttribute('aria-pressed', showSafeTriangle ? 'true' : 'false');
    if (!showSafeTriangle && triSvg) triSvg.hidden = true;
    playTick('tap');
  });
}

const presetsBtn = document.getElementById('nav-presets');
const presetsMenu = document.getElementById('presets-menu');

function closePresets() {
  if (!presetsMenu) return;
  presetsMenu.hidden = true;
  presetsMenu.dataset.open = 'false';
  presetsBtn?.setAttribute('aria-expanded', 'false');
}

const safeMenuCtl = createSafeTriangleMenu({
  triggerEl: navPrimitives,
  menuEl: primitivesMenu,
  parentListEl: menuParents,
  submenuEl: menuSubmenu,
  openDelayMs: 110,
  closeDelayMs: 220,
  onSelectParent(id) {
    renderSubmenu(id);
    playTick('detent');
  },
  onOpenChange(open) {
    if (open) {
      closePresets();
      dockLensCtl.setActive(navPrimitives);
    }
    if (!open && triSvg) triSvg.hidden = true;
  },
  onTriangleUpdate(verts) {
    if (!triSvg || !triPoly) return;
    if (!showSafeTriangle || !verts) {
      triSvg.hidden = true;
      return;
    }
    triPoly.setAttribute('points', verts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    triSvg.hidden = false;
  },
});

/* ── Presets Popover ── */
if (presetsBtn && presetsMenu) {
  presetsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    playTick('tap');
    const opening = presetsMenu.hidden;
    safeMenuCtl.close();
    presetsMenu.hidden = !opening;
    presetsMenu.dataset.open = opening ? 'true' : 'false';
    presetsBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
    if (opening) dockLensCtl.setActive(presetsBtn);
  });

  presetsMenu.addEventListener('click', (e) => {
    const item = e.target.closest('.preset-item');
    if (!item) return;
    const preset = PRESETS[item.dataset.preset];
    if (!preset) return;
    playTick('confirm');
    themeCtl.set(preset.theme);
    root.setAttribute('data-palette', preset.palette);
    root.setAttribute('data-surface', preset.surface);
    root.setAttribute('data-type', preset.type);
    root.setAttribute('data-motion', preset.motion);
    applyAccent(preset.hue ?? currentHue, preset.hue === null);
    syncUI(false);
    closePresets();
    lensCtl.impulse(560, -140);
  });

  document.addEventListener('click', (e) => {
    if (!presetsMenu.hidden && !presetsMenu.contains(e.target) && !presetsBtn.contains(e.target)) {
      closePresets();
    }
  });
}

/* ── Source & Live OR Tokens Export Sheet ── */
const sheetScrim = document.getElementById('sheet-scrim');
const sheetTitle = document.getElementById('sheet-title');
const sheetCode = document.querySelector('#sheet-code code');
const sheetCopyBtn = document.getElementById('sheet-copy');
const sheetCloseBtn = document.getElementById('sheet-close');
const sheetTabs = document.getElementById('sheet-file-tabs');
const exportBtn = document.getElementById('nav-export');

function buildActiveSnippet() {
  const st = getState();
  const prof = FORMA_PHYSICS[st.motion] || FORMA_PHYSICS.balanced;
  return `# Install Forma UI (Style-Neutral Agent Skill)
npx skills add MisterRabbit0w0/forma-ui

# Antigravity Plugin
git clone https://github.com/MisterRabbit0w0/forma-ui.git \\
  ~/.gemini/config/plugins/forma-ui

<!-- Optional style-agnostic mechanics (bring your own product palette & type) -->
<html data-motion="${st.motion}">
<link rel="stylesheet" href="./primitives/motion.css" />
<script type="module">
  import { stepSpring, attachTactileLens, attachDragSpring } from './primitives/physics.js';
  import { createSafeTriangleMenu } from './primitives/safe-triangle.js';
  import { initIntentZones, createThemeController } from './primitives/intent.js';
</script>

/* Active spring profile (${st.motion}): ω=${prof.travel.omega}, ζ=${prof.travel.zeta} */`;
}

async function loadPrimitiveSource(file) {
  if (fileCache.has(file)) return fileCache.get(file);
  const res = await fetch(`./primitives/${file}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  fileCache.set(file, text);
  return text;
}

async function openSheetFor(srcKey, trigger) {
  if (sheetScrim.hidden) {
    lastTriggerEl = trigger || document.activeElement;
  }
  safeMenuCtl.close();
  closePresets();

  sheetTabs?.querySelectorAll('.sheet-tab').forEach((t) => {
    t.classList.toggle('is-active', t.dataset.sheetSrc === srcKey);
  });

  if (srcKey === 'active') {
    sheetTitle.textContent = 'Skill & Mechanics';
    sheetCode.textContent = buildActiveSnippet();
  } else {
    sheetTitle.textContent = srcKey;
    try {
      sheetCode.textContent = await loadPrimitiveSource(srcKey);
    } catch {
      sheetCode.textContent = `/* Failed to load ./primitives/${srcKey} */`;
    }
  }

  sheetScrim.hidden = false;
  document.body.style.overflow = 'hidden';
  sheetCloseBtn?.focus();
}

function closeSheet() {
  if (sheetScrim.hidden) return;
  sheetScrim.hidden = true;
  document.body.style.overflow = '';
  if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
    lastTriggerEl.focus();
  }
}

exportBtn?.addEventListener('click', () => {
  playTick('tap');
  dockLensCtl.setActive(exportBtn);
  openSheetFor('active', exportBtn);
});

sheetTabs?.addEventListener('click', (e) => {
  const tab = e.target.closest('.sheet-tab');
  if (!tab) return;
  playTick('tap');
  openSheetFor(tab.dataset.sheetSrc);
});

sheetCloseBtn?.addEventListener('click', closeSheet);
sheetScrim?.addEventListener('click', (e) => {
  if (e.target === sheetScrim) closeSheet();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!sheetScrim.hidden) closeSheet();
    closePresets();
  }
});

let sheetCopyTimer = null;
sheetCopyBtn?.addEventListener('click', async () => {
  const ok = await copyText(sheetCode.textContent || '');
  if (!ok) return;
  playTick('confirm');
  clearTimeout(sheetCopyTimer);
  sheetCopyBtn.textContent = 'Copied';
  sheetCopyBtn.classList.add('is-copied');
  sheetCopyTimer = setTimeout(() => {
    sheetCopyBtn.textContent = 'Copy';
    sheetCopyBtn.classList.remove('is-copied');
  }, 1400);
});

/* ── Boot ── */
attachPointerGlint(document);
initIntentZones(document);
applyAccent(currentHue, false);
renderSubmenu(activeMenuParent);
syncUI(true);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    dockLensCtl.sync(true);
    segControllers.forEach((c) => c.sync(true));
    syncHueThumb(true);
  });
}
