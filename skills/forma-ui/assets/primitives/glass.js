/**
 * Forma UI: Style-Agnostic Liquid Glass Pointer Glint Helper (glass.js)
 * Zero-dependency ESM. Tracks pointer coordinates over glass elements and sets
 * --f-glint-x, --f-glint-y, and --f-glint-o for glass.css.
 */

import { prefersReducedMotion } from './physics.js';

export function attachGlassGlint(
  root = typeof document !== 'undefined' ? document : null,
  { selector = '.f-glass, .f-glass-overlay, .f-glass-glint' } = {},
) {
  if (!root || typeof root.addEventListener !== 'function') {
    return () => {};
  }

  const controller = new AbortController();
  const { signal } = controller;
  let activeEl = null;

  function clearActive() {
    if (!activeEl) return;
    activeEl.style.removeProperty('--f-glint-o');
    activeEl = null;
  }

  function updateTarget(el, clientX, clientY) {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--f-glint-x', `${(clientX - r.left).toFixed(1)}px`);
    el.style.setProperty('--f-glint-y', `${(clientY - r.top).toFixed(1)}px`);
    el.style.setProperty('--f-glint-o', '1');
  }

  root.addEventListener(
    'pointermove',
    (e) => {
      if (prefersReducedMotion()) return;
      const target = e.target?.closest?.(selector) || null;
      const isDocument = typeof document !== 'undefined' && root === document;
      if (target && !isDocument && typeof root.contains === 'function' && !root.contains(target)) {
        clearActive();
        return;
      }
      if (target !== activeEl) {
        clearActive();
        activeEl = target;
      }
      if (activeEl) {
        updateTarget(activeEl, e.clientX, e.clientY);
      }
    },
    { passive: true, signal },
  );

  root.addEventListener('pointerleave', clearActive, { passive: true, signal });
  root.addEventListener('pointercancel', clearActive, { passive: true, signal });

  return function destroy() {
    clearActive();
    controller.abort();
  };
}
