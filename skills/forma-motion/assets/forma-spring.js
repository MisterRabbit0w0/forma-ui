/**
 * forma-spring.js — Zero-dependency tactile spring physics, FLIP geometry
 * animator, and rAF-throttled scroll progress observer.
 *
 * Standalone ESM module (no external imports, browser + Node/SSR safe).
 */

/**
 * Calibrated spring presets tuned near or at critical damping (ζ ≈ 0.86–1.02)
 * for crisp, utilitarian interface craft without rubbery overshoot.
 */
export const PRESETS = {
  crisp: Object.freeze({ stiffness: 580, damping: 44, mass: 0.8 }),
  snappy: Object.freeze({ stiffness: 460, damping: 34, mass: 0.85 }),
  spatial: Object.freeze({ stiffness: 320, damping: 32, mass: 1.0 }),
  gentle: Object.freeze({ stiffness: 200, damping: 27, mass: 1.0 }),
  detent: Object.freeze({ stiffness: 1200, damping: 50, mass: 0.5 }),
};

// Alias so callers referencing either `PRESETS.detent` or `PRESETS['tactile-detent']` work cleanly.
Object.defineProperty(PRESETS, 'tactile-detent', {
  value: PRESETS.detent,
  enumerable: false,
  configurable: false,
  writable: false,
});

const EPSILON = 1e-6;

/**
 * Safe check for user `prefers-reduced-motion: reduce` preference.
 * Returns false in non-browser environments (Node/SSR).
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Resolve a spring config object or preset name into concrete numeric parameters.
 */
function resolveConfig(config = {}) {
  if (typeof config === 'string') {
    const base = PRESETS[config] ?? PRESETS.crisp;
    return {
      stiffness: base.stiffness,
      damping: base.damping,
      mass: base.mass,
      precision: 0.001,
      velocityPrecision: 0.005,
    };
  }
  const base = (config.preset && PRESETS[config.preset]) || PRESETS.crisp;
  return {
    stiffness: Math.max(1, Number(config.stiffness ?? base.stiffness)),
    damping: Math.max(0.01, Number(config.damping ?? base.damping)),
    mass: Math.max(0.05, Number(config.mass ?? base.mass)),
    precision: Number(config.precision ?? 0.001),
    velocityPrecision: Number(config.velocityPrecision ?? 0.005),
  };
}

/**
 * Exact closed-form analytical step for a 1D damped harmonic oscillator.
 * Unconditionally stable for any positive timestep `dt` (seconds) with zero
 * numerical drift across 60Hz, 120Hz, 240Hz, or frame-drop spikes.
 *
 * @param {{ value: number, velocity: number }} state
 * @param {number} target
 * @param {string | { preset?: string, stiffness?: number, damping?: number, mass?: number, precision?: number, velocityPrecision?: number }} config
 * @param {number} dt Timestep in seconds
 * @returns {{ value: number, velocity: number, settled: boolean }}
 */
export function solveSpringStep(state, target, config = 'crisp', dt = 1 / 60) {
  const { stiffness: k, damping: c, mass: m, precision, velocityPrecision } = resolveConfig(config);
  const t = Math.max(0, Number(dt) || 0);
  const x0 = state.value - target;
  const v0 = state.velocity || 0;

  if (t === 0) {
    const settled = Math.abs(x0) <= precision && Math.abs(v0) <= velocityPrecision;
    return {
      value: settled ? target : state.value,
      velocity: settled ? 0 : v0,
      settled,
    };
  }

  const omega0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  let x;
  let v;

  if (zeta < 1 - EPSILON) {
    // Underdamped
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * t);
    const cos = Math.cos(omegaD * t);
    const sin = Math.sin(omegaD * t);
    const A = x0;
    const B = (v0 + zeta * omega0 * x0) / omegaD;
    x = decay * (A * cos + B * sin);
    v = decay * ((B * omegaD - A * zeta * omega0) * cos - (A * omegaD + B * zeta * omega0) * sin);
  } else if (zeta > 1 + EPSILON) {
    // Overdamped
    const gamma = omega0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * omega0 + gamma;
    const r2 = -zeta * omega0 - gamma;
    const c1 = (v0 - r2 * x0) / (2 * gamma);
    const c2 = x0 - c1;
    const e1 = Math.exp(r1 * t);
    const e2 = Math.exp(r2 * t);
    x = c1 * e1 + c2 * e2;
    v = c1 * r1 * e1 + c2 * r2 * e2;
  } else {
    // Critically damped
    const decay = Math.exp(-omega0 * t);
    const A = x0;
    const B = v0 + omega0 * x0;
    x = decay * (A + B * t);
    v = decay * (B - omega0 * (A + B * t));
  }

  const settled = Math.abs(x) <= precision && Math.abs(v) <= velocityPrecision;
  return {
    value: settled ? target : target + x,
    velocity: settled ? 0 : v,
    settled,
  };
}

/**
 * Sample a normalized 0 -> 1 spring trajectory into discrete progress values.
 * Used internally by `flipAnimate` to run exact spring physics on the GPU
 * compositor thread via WAAPI without main-thread frame jitter.
 */
function sampleNormalizedSpring(config, maxDurationSec = 1.6, sampleHz = 60) {
  const dt = 1 / sampleHz;
  const values = [0];
  let state = { value: 0, velocity: 0 };
  const maxSteps = Math.ceil(maxDurationSec * sampleHz);

  for (let i = 0; i < maxSteps; i++) {
    state = solveSpringStep(state, 1, config, dt);
    values.push(state.value);
    if (state.settled) break;
  }

  if (values[values.length - 1] !== 1) values.push(1);
  return {
    values,
    durationMs: Math.round((values.length - 1) * dt * 1000),
  };
}

/**
 * Interruptible requestAnimationFrame spring controller.
 * Calling `.setTarget(next)` mid-flight smoothly redirects motion while
 * preserving live velocity. Automatically snaps when `prefers-reduced-motion: reduce`
 * is active (unless `respectReducedMotion: false`).
 *
 * @param {object} options
 * @param {number} [options.from=0]
 * @param {number} [options.to=1]
 * @param {number} [options.velocity=0]
 * @param {string} [options.preset='crisp']
 * @param {number} [options.stiffness]
 * @param {number} [options.damping]
 * @param {number} [options.mass]
 * @param {number} [options.precision=0.001]
 * @param {number} [options.velocityPrecision=0.005]
 * @param {boolean} [options.respectReducedMotion=true]
 * @param {(value: number, velocity: number) => void} [options.onUpdate]
 * @param {() => void} [options.onComplete]
 */
export function animateSpring(options = {}) {
  const {
    from = 0,
    to = 1,
    velocity = 0,
    preset = 'crisp',
    stiffness,
    damping,
    mass,
    precision = 0.001,
    velocityPrecision = 0.005,
    respectReducedMotion = true,
    onUpdate,
    onComplete,
  } = options;

  let config = resolveConfig({ preset, stiffness, damping, mass, precision, velocityPrecision });
  let state = { value: Number(from), velocity: Number(velocity) };
  let target = Number(to);
  let rafId = null;
  let lastTime = null;
  let cancelled = false;
  let resolveFinished;
  let finished = new Promise((resolve) => {
    resolveFinished = resolve;
  });

  const raf = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame
    : (cb) => setTimeout(() => cb(Date.now()), 16);
  const caf = typeof cancelAnimationFrame === 'function'
    ? cancelAnimationFrame
    : clearTimeout;

  function finishImmediately() {
    state.value = target;
    state.velocity = 0;
    rafId = null;
    lastTime = null;
    onUpdate?.(target, 0);
    onComplete?.();
    resolveFinished(target);
  }

  function tick(now) {
    if (cancelled) return;
    if (lastTime === null) lastTime = now;
    // Cap dt to 64ms so backgrounded tabs never cause huge simulation jumps
    const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.064);
    lastTime = now;

    const next = solveSpringStep(state, target, config, dt);
    state.value = next.value;
    state.velocity = next.velocity;
    onUpdate?.(state.value, state.velocity);

    if (next.settled) {
      rafId = null;
      lastTime = null;
      onComplete?.();
      resolveFinished(state.value);
      return;
    }

    rafId = raf(tick);
  }

  function start() {
    if (cancelled) return;
    if (respectReducedMotion && prefersReducedMotion()) {
      finishImmediately();
      return;
    }
    if (Math.abs(state.value - target) <= config.precision && Math.abs(state.velocity) <= config.velocityPrecision) {
      finishImmediately();
      return;
    }
    if (rafId === null) {
      lastTime = null;
      rafId = raf(tick);
    }
  }

  start();

  const controller = {
    /**
     * Retarget the spring mid-flight while preserving live position & velocity.
     */
    setTarget(nextTarget, nextConfig) {
      cancelled = false;
      target = Number(nextTarget);
      if (nextConfig) {
        config = resolveConfig({ ...config, ...nextConfig });
      }
      if (rafId === null) {
        finished = new Promise((resolve) => {
          resolveFinished = resolve;
        });
      }
      start();
      return controller;
    },

    cancel() {
      cancelled = true;
      if (rafId !== null) {
        caf(rafId);
        rafId = null;
      }
      lastTime = null;
      resolveFinished(state.value);
    },

    stop() {
      controller.cancel();
    },

    getState() {
      return {
        value: state.value,
        velocity: state.velocity,
        target,
        running: rafId !== null,
      };
    },

    get finished() {
      return finished;
    },
  };

  return controller;
}

/**
 * Zero-dependency FLIP (First, Last, Invert, Play) geometry animator.
 * Measures elements before `mutateFn`, executes the DOM mutation, inverts
 * bounding-box deltas into pure `transform`, and plays a spring trajectory on
 * the compositor via Web Animations API (with rAF fallback).
 *
 * @param {Element | Element[] | NodeList} elementOrList
 * @param {() => (void | Promise<void>)} mutateFn
 * @param {object} [opts]
 * @param {string} [opts.preset='spatial']
 * @param {number} [opts.stiffness]
 * @param {number} [opts.damping]
 * @param {number} [opts.mass]
 * @param {boolean} [opts.scale=true] Animate scaleX/scaleY alongside translate3d
 * @param {boolean} [opts.respectReducedMotion=true]
 */
export function flipAnimate(elementOrList, mutateFn, opts = {}) {
  const elements = !elementOrList
    ? []
    : typeof elementOrList[Symbol.iterator] === 'function'
      ? Array.from(elementOrList).filter(Boolean)
      : [elementOrList];

  const {
    preset = 'spatial',
    stiffness,
    damping,
    mass,
    scale = true,
    respectReducedMotion = true,
  } = opts;

  const reduced = respectReducedMotion && prefersReducedMotion();

  // FIRST: snapshot rects before DOM mutation
  const firstRects = new Map();
  if (!reduced) {
    for (const el of elements) {
      if (typeof el.getBoundingClientRect === 'function') {
        firstRects.set(el, el.getBoundingClientRect());
      }
    }
  }

  const mutateResult = typeof mutateFn === 'function' ? mutateFn() : undefined;

  const animations = [];
  const controllers = [];

  const play = () => {
    if (reduced || firstRects.size === 0) return Promise.resolve();

    const springCfg = resolveConfig({ preset, stiffness, damping, mass, precision: 0.002, velocityPrecision: 0.01 });
    const { values: progressSamples, durationMs } = sampleNormalizedSpring(springCfg);
    const promises = [];

    for (const [el, first] of firstRects.entries()) {
      if (!el.isConnected) continue;
      const last = el.getBoundingClientRect();
      if (last.width === 0 || last.height === 0) continue;

      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const sx = scale && last.width > 0 ? first.width / last.width : 1;
      const sy = scale && last.height > 0 ? first.height / last.height : 1;

      const hasMove = Math.abs(dx) >= 0.5 || Math.abs(dy) >= 0.5;
      const hasScale = Math.abs(sx - 1) >= 0.005 || Math.abs(sy - 1) >= 0.005;
      if (!hasMove && !hasScale) continue;

      const prevOrigin = el.style.transformOrigin;
      el.style.transformOrigin = 'top left';
      el.style.willChange = 'transform';

      const cleanup = () => {
        el.style.willChange = '';
        el.style.transformOrigin = prevOrigin;
      };

      if (typeof el.animate === 'function') {
        const keyframes = progressSamples.map((p) => {
          const inv = 1 - p;
          const x = dx * inv;
          const y = dy * inv;
          const curSx = 1 + (sx - 1) * inv;
          const curSy = 1 + (sy - 1) * inv;
          return {
            transform: hasScale
              ? `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${curSx.toFixed(4)}, ${curSy.toFixed(4)})`
              : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`,
          };
        });

        const anim = el.animate(keyframes, {
          duration: Math.max(durationMs, 16),
          easing: 'linear',
          fill: 'none',
        });
        animations.push(anim);
        promises.push(anim.finished.catch(() => {}).finally(cleanup));
      } else {
        // Fallback for environments without WAAPI
        const ctrl = animateSpring({
          from: 0,
          to: 1,
          ...springCfg,
          respectReducedMotion,
          onUpdate: (p) => {
            const inv = 1 - p;
            const x = dx * inv;
            const y = dy * inv;
            const curSx = 1 + (sx - 1) * inv;
            const curSy = 1 + (sy - 1) * inv;
            el.style.transform = hasScale
              ? `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${curSx.toFixed(4)}, ${curSy.toFixed(4)})`
              : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
          },
          onComplete: () => {
            el.style.transform = '';
            cleanup();
          },
        });
        controllers.push(ctrl);
        promises.push(ctrl.finished);
      }
    }

    return Promise.all(promises).then(() => undefined);
  };

  const finished = mutateResult && typeof mutateResult.then === 'function'
    ? mutateResult.then(play)
    : play();

  return {
    animations,
    finished,
    cancel() {
      animations.forEach((a) => a.cancel());
      controllers.forEach((c) => c.cancel());
    },
  };
}

/**
 * Smooth, rAF-throttled normalized `0..1` scroll progress scrubber.
 * Stays completely idle via IntersectionObserver when the target is off-screen.
 *
 * Progress = 0 when element's top enters the viewport bottom (offset by `startOffset`),
 * Progress = 1 when element's bottom passes the viewport top (offset by `endOffset`).
 *
 * @param {Element} element
 * @param {(progress: number, meta: { rect: DOMRect, viewportHeight: number }) => void} onProgress
 * @param {object} [opts]
 * @param {number} [opts.startOffset=0] Viewport height ratio offset for start (0..1)
 * @param {number} [opts.endOffset=0] Viewport height ratio offset for end (0..1)
 * @param {boolean} [opts.respectReducedMotion=true]
 * @param {number} [opts.reducedValue=1] Value emitted immediately under reduced motion
 * @returns {() => void} Disconnect / cleanup function
 */
export function observeScrollProgress(element, onProgress, opts = {}) {
  if (!element || typeof onProgress !== 'function' || typeof window === 'undefined') {
    return () => {};
  }

  const {
    startOffset = 0,
    endOffset = 0,
    respectReducedMotion = true,
    reducedValue = 1,
  } = opts;

  if (respectReducedMotion && prefersReducedMotion()) {
    onProgress(reducedValue, {
      rect: element.getBoundingClientRect(),
      viewportHeight: window.innerHeight,
    });
    return () => {};
  }

  let visible = true;
  let rafId = null;
  let lastProgress = -1;

  function measure() {
    rafId = null;
    if (!element.isConnected) return;
    const vh = window.innerHeight || 1;
    const rect = element.getBoundingClientRect();
    const startY = vh * (1 - startOffset);
    const endY = -rect.height + vh * endOffset;
    const span = Math.max(1, startY - endY);
    const raw = (startY - rect.top) / span;
    const progress = Math.min(1, Math.max(0, raw));

    if (Math.abs(progress - lastProgress) >= 0.0005 || lastProgress === -1) {
      lastProgress = progress;
      onProgress(progress, { rect, viewportHeight: vh });
    }
  }

  function schedule() {
    if (!visible || rafId !== null) return;
    rafId = requestAnimationFrame(measure);
  }

  let io = null;
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) schedule();
      },
      { rootMargin: '120px 0px 120px 0px' }
    );
    io.observe(element);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  // Emit initial progress immediately
  measure();

  return function disconnect() {
    io?.disconnect();
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}
