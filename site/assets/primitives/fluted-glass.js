/**
 * Forma UI: Style-Agnostic Fluted Glass SVG Filter Helper (fluted-glass.js)
 * Zero-dependency ESM. Mounts an inline SVG feTurbulence + feDisplacementMap
 * filter so underlying media (.f-fluted-media) refracts through vertical or
 * horizontal reeds without locking into any color palette.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Compute feTurbulence baseFrequency for architectural reeds of a given pixel pitch.
 */
export function computeFlutedBaseFrequency(pitch = 14, axis = 'vertical') {
  const safePitch = Math.max(4, Number(pitch) || 14);
  const across = (1.76 / safePitch).toFixed(4);
  const along = '0.002';
  return axis === 'horizontal' ? `${along} ${across}` : `${across} ${along}`;
}

/**
 * Mount a reusable hidden SVG displacement filter into the document.
 * Returns { id, el, update, destroy }.
 */
export function mountFlutedFilter({
  id = 'f-fluted-glass',
  pitch = 14,
  scale = 14,
  axis = 'vertical',
  seed = 3,
  root = typeof document !== 'undefined' ? document.body : null,
} = {}) {
  if (!root || typeof document === 'undefined') {
    return { id, el: null, update() {}, destroy() {} };
  }

  let destroyed = false;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';

  const defs = document.createElementNS(SVG_NS, 'defs');
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('x', '-4%');
  filter.setAttribute('y', '-4%');
  filter.setAttribute('width', '108%');
  filter.setAttribute('height', '108%');

  const turb = document.createElementNS(SVG_NS, 'feTurbulence');
  turb.setAttribute('type', 'fractalNoise');
  turb.setAttribute('baseFrequency', computeFlutedBaseFrequency(pitch, axis));
  turb.setAttribute('numOctaves', '1');
  turb.setAttribute('seed', String(seed));
  turb.setAttribute('result', 'reed');

  const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'reed');
  disp.setAttribute('scale', String(Number(scale) || 14));
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');

  filter.appendChild(turb);
  filter.appendChild(disp);
  defs.appendChild(filter);
  svg.appendChild(defs);
  root.appendChild(svg);

  return {
    id,
    el: svg,
    update(next = {}) {
      if (destroyed) return;
      if (next.pitch != null || next.axis != null) {
        pitch = next.pitch ?? pitch;
        axis = next.axis ?? axis;
        turb.setAttribute('baseFrequency', computeFlutedBaseFrequency(pitch, axis));
      }
      if (next.scale != null) {
        scale = next.scale;
        disp.setAttribute('scale', String(Number(scale) || 0));
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      svg.remove();
    },
  };
}
