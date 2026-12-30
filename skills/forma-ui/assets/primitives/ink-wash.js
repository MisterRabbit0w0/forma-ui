/**
 * Forma UI: Style-Agnostic Hand-Inked & Watercolor SVG Primitives (ink-wash.js)
 * Zero-dependency ESM. Procedural organic SVG paths and wet-paper watercolor
 * filters extracted from hand-inked editorial telemetry. Carries zero color
 * palette assumptions: pass any host color token or use currentColor.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function hash(i, seed) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

function smoothNoise(t, seed) {
  const i0 = Math.floor(t);
  const f = t - i0;
  const u = 0.5 - 0.5 * Math.cos(f * Math.PI);
  return hash(i0, seed) * (1 - u) + hash(i0 + 1, seed) * u;
}

/**
 * SVG <filter> definitions for soft wet-paper bleed and crisp dry pigment edge.
 */
export function watercolorFilterDefs({
  bleedId = 'f-wc-bleed',
  edgeId = 'f-wc-edge',
  bleedSeed = 19,
  edgeSeed = 23,
} = {}) {
  return (
    `<filter id="${bleedId}" x="-6%" y="-35%" width="112%" height="170%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="3" seed="${bleedSeed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="3.0" xChannelSelector="R" yChannelSelector="G" result="disp"/>` +
    `<feGaussianBlur in="disp" stdDeviation="0.55"/>` +
    `</filter>` +
    `<filter id="${edgeId}" x="-8%" y="-30%" width="116%" height="160%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.12" numOctaves="3" seed="${edgeSeed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="1.75" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>`
  );
}

/**
 * Mount reusable hidden SVG watercolor filters into the document.
 * Returns { bleedId, edgeId, el, destroy }.
 */
export function mountWatercolorFilters({
  bleedId = 'f-wc-bleed',
  edgeId = 'f-wc-edge',
  bleedSeed = 19,
  edgeSeed = 23,
  root = typeof document !== 'undefined' ? document.body : null,
} = {}) {
  if (!root || typeof document === 'undefined') {
    return { bleedId, edgeId, el: null, destroy() {} };
  }

  let destroyed = false;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';

  const defs = document.createElementNS(SVG_NS, 'defs');
  defs.innerHTML = watercolorFilterDefs({ bleedId, edgeId, bleedSeed, edgeSeed });
  svg.appendChild(defs);
  root.appendChild(svg);

  return {
    bleedId,
    edgeId,
    el: svg,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      svg.remove();
    },
  };
}

/**
 * Closed SVG path for a hand-inked horizontal dip-pen divider with subtle tremor
 * and tapered nib ends.
 */
export function handRuledLinePath(
  x1,
  x2,
  y,
  { seed = 1.0, strokeWidth = 0.85, steps = 36, tremor = 0.42 } = {},
) {
  const n = Math.max(4, Math.round(steps));
  const top = [];
  const bot = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const x = x1 + (x2 - x1) * u;
    const py = y + smoothNoise(u * 9.0, seed) * tremor;
    const taper = Math.sin(u * Math.PI) ** 0.35;
    const half =
      strokeWidth * 0.5 * (0.35 + 0.65 * taper) * (1 + 0.22 * smoothNoise(u * 14.0, seed + 7.3));
    top.push(`${x.toFixed(1)} ${(py - half).toFixed(2)}`);
    bot.push(`${x.toFixed(1)} ${(py + half).toFixed(2)}`);
  }
  return `M${top.join(' L')} L${bot.reverse().join(' L')} Z`;
}

/**
 * Closed SVG path for an organic hand-brushed horizontal watercolor stroke bar.
 */
export function brushBarPath(x, y, width, height, { seed = 1.0, rough = 0.65 } = {}) {
  const steps = Math.max(8, Math.floor(width / 10));
  const top = [];
  const bot = [];
  const cy = y + height * 0.5;
  for (let k = 0; k <= steps; k++) {
    const u = k / steps;
    const px = x + width * u;
    let endEnv = 1.0;
    if (u < 0.08) {
      endEnv = 0.72 + 0.28 * Math.sin((u / 0.08) * Math.PI * 0.5);
    } else if (u > 0.92) {
      endEnv = 0.72 + 0.28 * Math.sin(((1 - u) / 0.08) * Math.PI * 0.5);
    }
    const nt = smoothNoise(u * 6.5, seed) * rough;
    const nb = smoothNoise(u * 6.5, seed + 19.4) * rough;
    top.push(`${px.toFixed(1)} ${(cy - height * 0.5 * endEnv + nt).toFixed(2)}`);
    bot.push(`${px.toFixed(1)} ${(cy + height * 0.5 * endEnv + nb).toFixed(2)}`);
  }
  const lx = x - 0.6 + 0.3 * hash(1, seed);
  const rx = x + width + 0.6 + 0.3 * hash(2, seed);
  return (
    `M${lx.toFixed(1)} ${(cy + 0.2 * hash(3, seed)).toFixed(2)} L${top.join(' L')}` +
    ` L${rx.toFixed(1)} ${(cy + 0.2 * hash(4, seed)).toFixed(2)} L${bot.reverse().join(' L')} Z`
  );
}

/**
 * Closed SVG path for a tapered vertical dip-pen tally stroke (sparklines, bars).
 */
export function dipPenStemPath(cx, yBase, height, { seed = 1.0, halfWidth = 0.78, steps = 6 } = {}) {
  const lean = smoothNoise(seed * 2.3, 5.7) * 1.15;
  const bend = smoothNoise(seed * 3.1, 9.2) * 0.65;
  const n = Math.max(3, Math.round(steps));
  const left = [];
  const right = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    const py = yBase - height * u;
    const px = cx + lean * u + bend * Math.sin(u * Math.PI);
    const hw = halfWidth * (1 - 0.58 * u) + 0.1 * smoothNoise(u * 4.0, seed + 2.1);
    left.push(`${(px - hw).toFixed(2)} ${py.toFixed(2)}`);
    right.push(`${(px + hw).toFixed(2)} ${py.toFixed(2)}`);
  }
  return `M${left.join(' L')} L${right.reverse().join(' L')} Z`;
}

/**
 * Closed SVG path for a slightly irregular hand-inked dot or legend droplet.
 */
export function organicDotPath(cx, cy, radius, { seed = 1.0, vertices = 8 } = {}) {
  const n = Math.max(5, Math.round(vertices));
  const pts = [];
  for (let k = 0; k < n; k++) {
    const ang = (k / n) * 2 * Math.PI;
    const rr = radius * (1 + 0.16 * hash(k, seed));
    pts.push(`${(cx + rr * Math.cos(ang)).toFixed(2)} ${(cy + rr * Math.sin(ang)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

/**
 * Render a 3-layer watercolor stroke bar (bleed halo, core pigment wash, wet edge).
 */
export function renderWatercolorBar(
  x,
  y,
  width,
  height,
  {
    color = 'currentColor',
    seed = 31.0,
    bleedId = 'f-wc-bleed',
    edgeId = 'f-wc-edge',
  } = {},
) {
  const bleedPad = Math.max(1.0, height * 0.22);
  const dBleed = brushBarPath(x - 1, y - bleedPad * 0.5, width + 2, height + bleedPad, {
    seed,
    rough: 0.95,
  });
  const dCore = brushBarPath(x, y, width, height, { seed: seed + 10, rough: 0.65 });
  return [
    `<path d="${dBleed}" fill="${color}" opacity="0.22" filter="url(#${bleedId})"/>`,
    `<path d="${dCore}" fill="${color}" opacity="0.76" filter="url(#${edgeId})"/>`,
    `<path d="${dCore}" fill="none" stroke="${color}" stroke-width="0.65" opacity="0.55" filter="url(#${edgeId})"/>`,
  ].join('');
}
