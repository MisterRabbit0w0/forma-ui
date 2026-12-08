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
    return { open() {}, close() {}, destroy() {} };
  }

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

  function setOpen(next) {
    if (isOpen === next) return;
    isOpen = next;
    menuEl.dataset.open = next ? 'true' : 'false';
    menuEl.hidden = !next;
    triggerEl.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (!next) {
      anchorPoint = null;
      onTriangleUpdate(null);
    } else if (!activeParentId) {
      const first = parentListEl.querySelector(parentSelector);
      if (first) activateParent(first.dataset.menuParent);
    }
    onOpenChange(next);
  }

  function activateParent(id) {
    if (!id || activeParentId === id) return;
    activeParentId = id;
    parentListEl.querySelectorAll(parentSelector).forEach((el) => {
      const match = el.dataset.menuParent === id;
      el.classList.toggle('is-active', match);
      el.setAttribute('aria-selected', match ? 'true' : 'false');
    });
    onSelectParent(id);
  }

  function scheduleOpen() {
    clearTimeout(closeTimer);
    closeTimer = null;
    if (isOpen) return;
    clearTimeout(openTimer);
    openTimer = setTimeout(() => {
      setOpen(true);
    }, openDelayMs);
  }

  function scheduleClose() {
    clearTimeout(openTimer);
    openTimer = null;
    if (!isOpen) return;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => {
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
    if (!isOpen) return;
    const pt = { x: e.clientX, y: e.clientY };
    pointerTrail.push(pt);
    if (pointerTrail.length > 4) pointerTrail.shift();

    if (anchorPoint) {
      const tri = currentTriangle();
      if (tri && pointInTriangle(pt, tri[0], tri[1], tri[2])) {
        onTriangleUpdate(tri);
      } else {
        onTriangleUpdate(null);
      }
    }
  };

  const onParentMove = (e) => {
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
      onTriangleUpdate(tri);
      clearTimeout(deferTimer);
      deferTimer = setTimeout(() => {
        anchorPoint = pt;
        onTriangleUpdate(null);
        activateParent(nextId);
      }, safeDeferMs);
      return;
    }

    clearTimeout(deferTimer);
    anchorPoint = pt;
    onTriangleUpdate(null);
    activateParent(nextId);
  };

  const onSubmenuEnter = () => {
    clearTimeout(closeTimer);
    clearTimeout(deferTimer);
    onTriangleUpdate(null);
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

  triggerEl.addEventListener('pointerenter', scheduleOpen);
  triggerEl.addEventListener('pointerleave', scheduleClose);
  triggerEl.addEventListener('click', onTriggerClick);

  menuEl.addEventListener('pointerenter', () => {
    clearTimeout(closeTimer);
    closeTimer = null;
  });
  menuEl.addEventListener('pointerleave', scheduleClose);

  parentListEl.addEventListener('pointermove', onParentMove);
  parentListEl.addEventListener('click', (e) => {
    const item = e.target.closest(parentSelector);
    if (item) {
      clearTimeout(deferTimer);
      activateParent(item.dataset.menuParent);
    }
  });
  submenuEl.addEventListener('pointerenter', onSubmenuEnter);

  document.addEventListener('pointermove', onDocumentPointerMove, { passive: true });
  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onOutsideClick);

  return {
    open(parentId) {
      clearTimers();
      if (parentId) activateParent(parentId);
      setOpen(true);
    },
    close() {
      clearTimers();
      setOpen(false);
    },
    isOpen: () => isOpen,
    destroy() {
      clearTimers();
      document.removeEventListener('pointermove', onDocumentPointerMove);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onOutsideClick);
    },
  };
}
