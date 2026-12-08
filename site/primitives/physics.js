/**
 * Forma UI — Canonical Spring Physics & Tactile Lens Primitives (physics.js)
 * Zero-dependency ESM. Frame-rate independent analytical 2nd-order oscillator.
 * Profiles (OR):
 *   - crisp : ζ = 0.88 (utilitarian tools, near-critical damping, crisp stop)
 *   - spica : ω = 19, ζ = 0.62 (balanced lively tactile feel)
 *   - jelly : ω = 18, ζ = 0.42 (expressive velocity stretch & press squish)
 */

export const FORMA_PHYSICS = Object.freeze({
  crisp: Object.freeze({
    travel: { omega: 24.0, zeta: 0.88 },
    scale: { omega: 24.0, zeta: 0.86 },
    hoverSwellX: 0.014,
    hoverSwellY: 0.014,
    pressSquish: 0.025,
    velocityStretch: 0.012,
  }),
  spica: Object.freeze({
    travel: { omega: 19.0, zeta: 0.62 },
    scale: { omega: 18.0, zeta: 0.54 },
    hoverSwellX: 0.032,
    hoverSwellY: 0.036,
    pressSquish: 0.055,
    velocityStretch: 0.055,
  }),
  jelly: Object.freeze({
    travel: { omega: 17.5, zeta: 0.40 },
    scale: { omega: 15.0, zeta: 0.36 },
    hoverSwellX: 0.048,
    hoverSwellY: 0.056,
    pressSquish: 0.088,
    velocityStretch: 0.125,
  }),
});

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Exact closed-form analytical step for x'' + 2ζω x' + ω²(x - target) = 0.
 */
export function stepSpring(state, target, params, dt, eps = 0.001) {
  const { omega, zeta } = params;
  const x0 = state.x - target;
  const v0 = state.v;
  const t = Math.min(Math.max(dt, 0), 0.05);

  if (t === 0) {
    return { x: state.x, v: state.v, settled: Math.abs(x0) < eps && Math.abs(v0) < eps };
  }

  let x, v;
  if (zeta < 1 - 1e-4) {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega * t);
    const cos = Math.cos(wd * t);
    const sin = Math.sin(wd * t);
    const c2 = (v0 + zeta * omega * x0) / wd;
    x = target + decay * (x0 * cos + c2 * sin);
    v = decay * ((c2 * wd - x0 * zeta * omega) * cos - (x0 * wd + c2 * zeta * omega) * sin);
  } else if (zeta > 1 + 1e-4) {
    const s = Math.sqrt(zeta * zeta - 1);
    const r1 = -omega * (zeta - s);
    const r2 = -omega * (zeta + s);
    const c1 = (v0 - r2 * x0) / (r1 - r2);
    const c2 = x0 - c1;
    const e1 = Math.exp(r1 * t);
    const e2 = Math.exp(r2 * t);
    x = target + c1 * e1 + c2 * e2;
    v = c1 * r1 * e1 + c2 * r2 * e2;
  } else {
    const decay = Math.exp(-omega * t);
    const c2 = v0 + omega * x0;
    x = target + decay * (x0 + c2 * t);
    v = decay * (v0 - omega * c2 * t);
  }

  const settled = Math.abs(x - target) < eps && Math.abs(v) < eps * 2;
  return settled ? { x: target, v: 0, settled: true } : { x, v, settled: false };
}

/**
 * Velocity-aligned squash-and-stretch factor (area-preserving approximation).
 */
export function computeVelocityDeform(vx, vy, maxStretch = 0.06) {
  const speed = Math.hypot(vx, vy);
  if (speed < 12 || maxStretch <= 0) {
    return { angleDeg: 0, sx: 1, sy: 1, speed };
  }
  const t = Math.min(1, speed / 1400);
  const delta = t * maxStretch;
  return {
    angleDeg: (Math.atan2(vy, vx) * 180) / Math.PI,
    sx: 1 + delta,
    sy: 1 / (1 + delta * 0.72),
    speed,
  };
}

/**
 * Tactile sliding lens (Travel + Hover Swell + Press Squish).
 */
export function attachTactileLens(container, itemSelector, lensEl, options = {}) {
  if (!container || !lensEl) return { setActive() {}, sync() {}, destroy() {} };

  const getProfile = () => {
    const name =
      (typeof options.getProfile === 'function' && options.getProfile()) ||
      document.documentElement.getAttribute('data-motion') ||
      'spica';
    return FORMA_PHYSICS[name] || FORMA_PHYSICS.spica;
  };

  let activeItem =
    container.querySelector(`${itemSelector}[aria-selected="true"], ${itemSelector}.is-active`) ||
    container.querySelector(itemSelector);
  let hoveredItem = null;
  let pressed = false;
  let rafId = 0;
  let lastTs = 0;
  let initialized = false;

  const sx = { x: 0, v: 0 };
  const sy = { x: 0, v: 0 };
  const sw = { x: 0, v: 0 };
  const sh = { x: 0, v: 0 };
  const scaleX = { x: 1, v: 0 };
  const scaleY = { x: 1, v: 0 };
  let targetRect = { x: 0, y: 0, w: 0, h: 0 };

  function measure(el) {
    if (!el) return null;
    const cr = container.getBoundingClientRect();
    const ir = el.getBoundingClientRect();
    return {
      x: ir.left - cr.left,
      y: ir.top - cr.top,
      w: ir.width,
      h: ir.height,
    };
  }

  function applyDom() {
    lensEl.style.width = `${Math.max(0, sw.x).toFixed(2)}px`;
    lensEl.style.height = `${Math.max(0, sh.x).toFixed(2)}px`;
    lensEl.style.transform = `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0) scale(${scaleX.x.toFixed(4)}, ${scaleY.x.toFixed(4)})`;
    lensEl.style.opacity = sw.x > 1 ? '1' : '0';
  }

  function tick(ts) {
    rafId = 0;
    const dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;

    const prof = getProfile();
    let tScaleX = 1;
    let tScaleY = 1;
    if (pressed) {
      tScaleX = 1 + prof.pressSquish * 0.55;
      tScaleY = 1 - prof.pressSquish;
    } else if (hoveredItem) {
      tScaleX = 1 + prof.hoverSwellX;
      tScaleY = 1 + prof.hoverSwellY;
    }

    if (prefersReducedMotion()) {
      sx.x = targetRect.x; sy.x = targetRect.y; sw.x = targetRect.w; sh.x = targetRect.h;
      sx.v = sy.v = sw.v = sh.v = 0;
      scaleX.x = 1; scaleY.x = 1; scaleX.v = scaleY.v = 0;
      applyDom();
      return;
    }

    const rx = stepSpring(sx, targetRect.x, prof.travel, dt, 0.12);
    const ry = stepSpring(sy, targetRect.y, prof.travel, dt, 0.12);
    const rw = stepSpring(sw, targetRect.w, prof.travel, dt, 0.12);
    const rh = stepSpring(sh, targetRect.h, prof.travel, dt, 0.12);
    const rkx = stepSpring(scaleX, tScaleX, prof.scale, dt, 0.0015);
    const rky = stepSpring(scaleY, tScaleY, prof.scale, dt, 0.0015);

    sx.x = rx.x; sx.v = rx.v;
    sy.x = ry.x; sy.v = ry.v;
    sw.x = rw.x; sw.v = rw.v;
    sh.x = rh.x; sh.v = rh.v;
    scaleX.x = rkx.x; scaleX.v = rkx.v;
    scaleY.x = rky.x; scaleY.v = rky.v;

    applyDom();

    if (!(rx.settled && ry.settled && rw.settled && rh.settled && rkx.settled && rky.settled)) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTs = 0;
    }
  }

  function kick() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function moveTo(el, instant = false) {
    const r = measure(el);
    if (!r || r.w === 0) return;
    targetRect = r;
    if (instant || !initialized) {
      sx.x = r.x; sy.x = r.y; sw.x = r.w; sh.x = r.h;
      sx.v = sy.v = sw.v = sh.v = 0;
      initialized = true;
      applyDom();
      return;
    }
    kick();
  }

  const onPointerOver = (e) => {
    const item = e.target.closest(itemSelector);
    if (!item || !container.contains(item)) return;
    hoveredItem = item;
    if (options.followHover) {
      moveTo(item);
    } else {
      kick();
    }
  };

  const onPointerLeave = () => {
    hoveredItem = null;
    pressed = false;
    if (activeItem) moveTo(activeItem);
    kick();
  };

  const onPointerDown = (e) => {
    const item = e.target.closest(itemSelector);
    if (!item || !container.contains(item)) return;
    pressed = true;
    moveTo(item);
    kick();
  };

  const onPointerUp = () => {
    if (!pressed) return;
    pressed = false;
    kick();
  };

  const onResize = () => {
    const target = (options.followHover && hoveredItem) || activeItem;
    if (target) moveTo(target, true);
  };

  container.addEventListener('pointerover', onPointerOver);
  container.addEventListener('pointerleave', onPointerLeave);
  container.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResize);

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(container);

  if (activeItem) {
    requestAnimationFrame(() => moveTo(activeItem, true));
  }

  return {
    setActive(el, instant = false) {
      activeItem = el;
      moveTo(el, instant);
    },
    sync(instant = true) {
      activeItem =
        container.querySelector(`${itemSelector}[aria-selected="true"], ${itemSelector}.is-active`) ||
        activeItem;
      if (activeItem) moveTo(activeItem, instant);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('pointerover', onPointerOver);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect();
    },
  };
}

/**
 * Draggable spring surface with real pointer velocity handoff, optional
 * velocity-aligned squash-and-stretch, and target retargeting.
 */
export function attachDragSpring(el, options = {}) {
  if (!el) return { impulse() {}, setTarget() {}, reset() {}, destroy() {} };

  const maxX = options.maxX ?? options.maxOffset ?? 220;
  const maxY = options.maxY ?? options.maxOffset ?? 110;
  const velocityDeform = Boolean(options.velocityDeform);

  const getProfile = () => {
    const name = document.documentElement.getAttribute('data-motion') || 'spica';
    return FORMA_PHYSICS[name] || FORMA_PHYSICS.spica;
  };

  const sx = { x: options.initialX || 0, v: 0 };
  const sy = { x: options.initialY || 0, v: 0 };
  let targetX = sx.x;
  let targetY = sy.x;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let baseX = 0;
  let baseY = 0;
  let prevX = 0;
  let prevY = 0;
  let prevT = 0;
  let rafId = 0;
  let lastTs = 0;

  function render(settled = false) {
    const prof = getProfile();
    const deform =
      velocityDeform && !prefersReducedMotion()
        ? computeVelocityDeform(sx.v, sy.v, prof.velocityStretch)
        : { angleDeg: 0, sx: 1, sy: 1, speed: Math.hypot(sx.v, sy.v) };

    if (velocityDeform && deform.speed > 14 && !prefersReducedMotion()) {
      el.style.transform = `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0) rotate(${deform.angleDeg.toFixed(1)}deg) scale(${deform.sx.toFixed(4)}, ${deform.sy.toFixed(4)}) rotate(${(-deform.angleDeg).toFixed(1)}deg)`;
    } else {
      el.style.transform = `translate3d(${sx.x.toFixed(2)}px, ${sy.x.toFixed(2)}px, 0)`;
    }

    if (typeof options.onMove === 'function') {
      options.onMove({
        x: sx.x,
        y: sy.x,
        vx: sx.v,
        vy: sy.v,
        dragging,
        settled,
        deform,
      });
    }
  }

  function tick(ts) {
    rafId = 0;
    if (dragging) return;
    const dt = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
    lastTs = ts;
    const prof = getProfile();

    if (prefersReducedMotion()) {
      sx.x = targetX; sy.x = targetY; sx.v = 0; sy.v = 0;
      render(true);
      return;
    }

    const rx = stepSpring(sx, targetX, prof.travel, dt, 0.15);
    const ry = stepSpring(sy, targetY, prof.travel, dt, 0.15);
    sx.x = rx.x; sx.v = rx.v;
    sy.x = ry.x; sy.v = ry.v;
    const settled = rx.settled && ry.settled;
    render(settled);

    if (!settled) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTs = 0;
    }
  }

  function kick() {
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  const clampRubber = (val, limit) => {
    const abs = Math.abs(val);
    if (abs <= limit) return val;
    return Math.sign(val) * (limit + (abs - limit) * 0.24);
  };

  const onDown = (e) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    if (e.target.closest('button, a, input')) return;
    dragging = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    el.setPointerCapture?.(e.pointerId);
    el.dataset.dragging = 'true';
    startX = e.clientX;
    startY = e.clientY;
    baseX = sx.x;
    baseY = sy.x;
    prevX = e.clientX;
    prevY = e.clientY;
    prevT = performance.now();
    sx.v = 0;
    sy.v = 0;
    options.onGrab?.();
    render(false);
  };

  const onMove = (e) => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max((now - prevT) / 1000, 0.004);
    const nextX = clampRubber(baseX + (e.clientX - startX), maxX);
    const nextY = clampRubber(baseY + (e.clientY - startY), maxY);
    sx.v = Math.max(-2200, Math.min(2200, (e.clientX - prevX) / dt));
    sy.v = Math.max(-2200, Math.min(2200, (e.clientY - prevY) / dt));
    sx.x = nextX;
    sy.x = nextY;
    prevX = e.clientX;
    prevY = e.clientY;
    prevT = now;
    render(false);
  };

  const onUp = (e) => {
    if (!dragging) return;
    dragging = false;
    delete el.dataset.dragging;
    el.releasePointerCapture?.(e.pointerId);
    if (typeof options.resolveTarget === 'function') {
      const resolved = options.resolveTarget({ x: sx.x, y: sy.x, vx: sx.v, vy: sy.v });
      if (resolved) {
        targetX = resolved.x;
        targetY = resolved.y;
      }
    }
    options.onRelease?.({ x: sx.x, y: sy.x, vx: sx.v, vy: sy.v });
    kick();
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);

  render(true);

  return {
    setTarget(nx, ny, instant = false) {
      targetX = nx;
      targetY = ny;
      if (instant || prefersReducedMotion()) {
        sx.x = nx; sy.x = ny; sx.v = 0; sy.v = 0;
        render(true);
      } else {
        kick();
      }
    },
    impulse(vx, vy) {
      sx.v += vx;
      sy.v += vy;
      kick();
    },
    reset() {
      dragging = false;
      targetX = 0; targetY = 0;
      sx.x = 0; sy.x = 0; sx.v = 0; sy.v = 0;
      render(true);
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    },
  };
}

/**
 * Track pointer coordinates for Liquid Glass optical specular glint.
 */
export function attachPointerGlint(root = document) {
  const onMove = (e) => {
    const target = e.target.closest('.f-control, .f-glint');
    if (!target) return;
    const r = target.getBoundingClientRect();
    target.style.setProperty('--glint-x', `${(e.clientX - r.left).toFixed(1)}px`);
    target.style.setProperty('--glint-y', `${(e.clientY - r.top).toFixed(1)}px`);
  };
  root.addEventListener('pointermove', onMove, { passive: true });
  return () => root.removeEventListener('pointermove', onMove);
}
