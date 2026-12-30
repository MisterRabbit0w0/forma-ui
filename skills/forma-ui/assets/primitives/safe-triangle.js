/**
 * Forma UI — Desktop Multi-Level Menu with Open Delay, Close Delay & Safe Triangle
 * (safe-triangle.js)
 *
 * When moving the pointer from parent item A toward submenu B, forms a triangle
 * between the previous pointer position and the top/bottom edges of submenu B.
 * While the pointer stays inside that triangle, submenu B remains open and
 * switching to intermediate parent items crossed along the diagonal is deferred.
 */

function cross(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

export function pointInTriangle(p, a, b, c) {
  const d1 = cross(p, a, b);
  const d2 = cross(p, b, c);
  const d3 = cross(p, c, a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/**
 * Compute the safe triangle from anchor pointer `origin` to the outer edges
 * of `submenuRect` (automatically supports submenu to the right, left, below, or above).
 */
export function computeSafeTriangle(origin, submenuRect, pad = 6) {
  const left = submenuRect.left - pad;
  const right = submenuRect.right + pad;
  const top = submenuRect.top - pad;
  const bottom = submenuRect.bottom + pad;

  if (origin.x <= left) {
    // Submenu is to the right of parent list (classic desktop multi-level menu)
    return [origin, { x: left, y: top }, { x: left, y: bottom }];
  }
  if (origin.x >= right) {
    // Submenu is to the left
    return [origin, { x: right, y: top }, { x: right, y: bottom }];
  }
  if (origin.y <= top) {
    // Submenu opens below the trigger
    return [origin, { x: left, y: top }, { x: right, y: top }];
  }
  // Submenu opens above the trigger
  return [origin, { x: left, y: bottom }, { x: right, y: bottom }];
}

/**
 * Attach full open-delay + close-delay + Safe Triangle behavior to a desktop
 * two-column menu (trigger -> menuEl containing parentItems + submenuEl).
 */
export function createSafeTriangleMenu({
  triggerEl,
  menuEl,
  parentListEl,
  submenuEl,
  parentSelector = '[data-menu-parent]',
  openDelayMs = 110,
  closeDelayMs = 220,
  safeDeferMs = 280,
  onSelectParent = () => {},
  onOpenChange = () => {},
  onTriangleUpdate = () => {},
}) {
  if (!triggerEl || !menuEl || !parentListEl || !submenuEl) {
    return { open() {}, close() {}, isOpen: () => false, destroy() {} };
  }

  // One signal owns every listener, so destroy() removes them all (anonymous ones included)
  const listeners = new AbortController();
  const on = (target, type, handler, options = {}) =>
    target.addEventListener(type, handler, { ...options, signal: listeners.signal });

  let destroyed = false;
  let isOpen = false;
  let activeParentId = null;
  let openTimer = null;
  let closeTimer = null;
  let deferTimer = null;
  let anchorPoint = null;
  let pointerTrail = [];

  const clearTimers = () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    clearTimeout(deferTimer);
    openTimer = closeTimer = deferTimer = null;
  };

  // Callbacks never fire once the instance is destroyed (even when destroy() runs inside one)
  const notifyTriangle = (tri) => {
    if (!destroyed) onTriangleUpdate(tri);
  };

  function setOpen(next) {
    if (destroyed || isOpen === next) return;
    isOpen = next;
    menuEl.dataset.open = next ? 'true' : 'false';
    menuEl.hidden = !next;
    triggerEl.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (!next) {
      anchorPoint = null;
      notifyTriangle(null);
    } else if (!activeParentId) {
      const first = parentListEl.querySelector(parentSelector);
      if (first) activateParent(first.dataset.menuParent);
    }
    if (!destroyed) onOpenChange(next);
  }

  function activateParent(id) {
    if (destroyed || !id || activeParentId === id) return;
    activeParentId = id;
    parentListEl.querySelectorAll(parentSelector).forEach((el) => {
      const match = el.dataset.menuParent === id;
      el.classList.toggle('is-active', match);
      el.setAttribute('aria-selected', match ? 'true' : 'false');
    });
    onSelectParent(id);
  }

  function scheduleOpen() {
    if (destroyed) return;
    clearTimeout(closeTimer);
    closeTimer = null;
    if (isOpen) return;
    clearTimeout(openTimer);
    openTimer = setTimeout(() => {
      openTimer = null;
      setOpen(true);
    }, openDelayMs);
  }

  function scheduleClose() {
    if (destroyed) return;
    clearTimeout(openTimer);
    openTimer = null;
    if (!isOpen) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
      closeTimer = null;
      setOpen(false);
    }, closeDelayMs);
  }

  function currentTriangle() {
    if (!isOpen || !anchorPoint) return null;
    const rect = submenuEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return computeSafeTriangle(anchorPoint, rect);
  }

  const onDocumentPointerMove = (e) => {
    if (destroyed || !isOpen) return;
    const pt = { x: e.clientX, y: e.clientY };
    pointerTrail.push(pt);
    if (pointerTrail.length > 4) pointerTrail.shift();

    if (anchorPoint) {
      const tri = currentTriangle();
      if (tri && pointInTriangle(pt, tri[0], tri[1], tri[2])) {
        notifyTriangle(tri);
      } else {
        notifyTriangle(null);
      }
    }
  };

  const onParentMove = (e) => {
    if (destroyed) return;
    const item = e.target.closest(parentSelector);
    if (!item || !parentListEl.contains(item)) return;
    const nextId = item.dataset.menuParent;
    if (!nextId) return;

    const pt = { x: e.clientX, y: e.clientY };
    const origin = anchorPoint || pointerTrail[0] || pt;
    const rect = submenuEl.getBoundingClientRect();
    const tri = rect.width > 0 ? computeSafeTriangle(origin, rect) : null;

    if (
      activeParentId &&
      nextId !== activeParentId &&
      tri &&
      pointInTriangle(pt, tri[0], tri[1], tri[2])
    ) {
      // Inside safe triangle heading toward submenu B: keep B open and defer switching
      notifyTriangle(tri);
      if (destroyed) return;
      clearTimeout(deferTimer);
      deferTimer = setTimeout(() => {
        deferTimer = null;
        anchorPoint = pt;
        notifyTriangle(null);
        activateParent(nextId);
      }, safeDeferMs);
      return;
    }

    clearTimeout(deferTimer);
    deferTimer = null;
    anchorPoint = pt;
    notifyTriangle(null);
    activateParent(nextId);
  };

  const onMenuEnter = () => {
    clearTimeout(closeTimer);
    closeTimer = null;
  };

  const onParentClick = (e) => {
    if (destroyed) return;
    const item = e.target.closest(parentSelector);
    if (item) {
      clearTimeout(deferTimer);
      deferTimer = null;
      activateParent(item.dataset.menuParent);
    }
  };

  const onSubmenuEnter = () => {
    clearTimeout(closeTimer);
    clearTimeout(deferTimer);
    closeTimer = deferTimer = null;
    notifyTriangle(null);
  };

  const onTriggerClick = (e) => {
    e.preventDefault();
    clearTimers();
    setOpen(!isOpen);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && isOpen) {
      clearTimers();
      setOpen(false);
      triggerEl.focus();
    }
  };

  const onOutsideClick = (e) => {
    if (!isOpen) return;
    if (triggerEl.contains(e.target) || menuEl.contains(e.target)) return;
    clearTimers();
    setOpen(false);
  };

  on(triggerEl, 'pointerenter', scheduleOpen);
  on(triggerEl, 'pointerleave', scheduleClose);
  on(triggerEl, 'click', onTriggerClick);

  on(menuEl, 'pointerenter', onMenuEnter);
  on(menuEl, 'pointerleave', scheduleClose);

  on(parentListEl, 'pointermove', onParentMove);
  on(parentListEl, 'click', onParentClick);
  on(submenuEl, 'pointerenter', onSubmenuEnter);

  on(document, 'pointermove', onDocumentPointerMove, { passive: true });
  on(document, 'keydown', onKeyDown);
  on(document, 'click', onOutsideClick);

  return {
    open(parentId) {
      if (destroyed) return;
      clearTimers();
      if (parentId) activateParent(parentId);
      setOpen(true);
    },
    close() {
      if (destroyed) return;
      clearTimers();
      setOpen(false);
    },
    isOpen: () => isOpen,
    /**
     * Idempotent teardown: stops pending timers, removes every listener, and closes the
     * menu synchronously (state + DOM) without calling onOpenChange / onSelectParent /
     * onTriangleUpdate. The same elements can then be handed to a fresh instance.
     */
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimers();
      listeners.abort();
      anchorPoint = null;
      pointerTrail = [];
      if (isOpen) {
        isOpen = false;
        menuEl.dataset.open = 'false';
        menuEl.hidden = true;
        triggerEl.setAttribute('aria-expanded', 'false');
      }
      if (activeParentId) {
        activeParentId = null;
        parentListEl.querySelectorAll(parentSelector).forEach((el) => {
          el.classList.remove('is-active');
          el.setAttribute('aria-selected', 'false');
        });
      }
    },
  };
}
