/**
 * Forma UI — Intent-Revealed Controls & Circular View Transition Theme Switcher
 * (intent.js)
 *
 * 1. initIntentZones: keeps secondary actions quiet until hover, focus, or scroll proximity.
 * 2. createThemeController: switches light/dark with a circular View Transition ripple
 *    radiating from the exact trigger coordinates.
 */

import { prefersReducedMotion } from './physics.js';

export function initIntentZones(root = document, { proximityThreshold = 0.65 } = {}) {
  const zones = Array.from(root.querySelectorAll('.f-intent-zone[data-intent-scroll]'));
  if (!zones.length || typeof IntersectionObserver === 'undefined') {
    return () => {};
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= proximityThreshold) {
          entry.target.dataset.intent = 'active';
        } else {
          delete entry.target.dataset.intent;
        }
      }
    },
    { threshold: [0, proximityThreshold, 1] },
  );

  zones.forEach((z) => io.observe(z));
  return () => io.disconnect();
}

export function createThemeController({
  storageKey = 'forma_theme',
  defaultTheme = 'light',
  onChange = () => {},
} = {}) {
  function readSaved() {
    try {
      const v = localStorage.getItem(storageKey);
      if (v === 'light' || v === 'dark') return v;
    } catch {}
    return defaultTheme;
  }

  function apply(theme) {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(storageKey, theme);
    } catch {}
    onChange(theme);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }

  let rippleSeq = 0;
  const initial = readSaved();
  document.documentElement.setAttribute('data-theme', initial);
  onChange(initial);

  function toggle(triggerEl) {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';

    if (!triggerEl || prefersReducedMotion() || typeof document.startViewTransition !== 'function') {
      apply(next);
      return next;
    }

    const r = triggerEl.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const endR = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${x.toFixed(1)}px`);
    root.style.setProperty('--vt-y', `${y.toFixed(1)}px`);
    root.style.setProperty('--vt-r', `${endR.toFixed(1)}px`);

    // Scope the ripple CSS to this transition only (see motion.css).
    const token = ++rippleSeq;
    root.classList.add('f-vt-theme');
    const vt = document.startViewTransition(() => apply(next));
    const done = () => {
      if (token === rippleSeq) root.classList.remove('f-vt-theme');
    };
    vt.finished.then(done, done);
    return next;
  }

  return {
    get: () => document.documentElement.getAttribute('data-theme') || initial,
    set: apply,
    toggle,
  };
}
