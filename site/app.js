// Forma UI landing page — progressive enhancement. Readable without JS.
(() => {
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopMQ = window.matchMedia('(min-width: 1024px)');

  const live = document.getElementById('live');
  const say = (msg) => {
    if (!live) return;
    live.textContent = '';
    requestAnimationFrame(() => { live.textContent = msg; });
  };

  // 1. Vendor-neutral analytics hook
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-track]');
    if (!el) return;
    if (typeof window.formaTrack === 'function') {
      window.formaTrack(el.getAttribute('data-track'), el.getAttribute('data-track-label') || '');
    }
  });

  // 2. Copy buttons (stacked labels keep width constant; plain-text fallback for 404.html)
  const copyTimers = new WeakMap();
  const selectText = (node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  };
  document.querySelectorAll('button[data-copy]').forEach((btn) => {
    const target = document.querySelector(btn.getAttribute('data-copy'));
    if (!target) return;
    const hasStacked = Boolean(btn.querySelector('.lbl'));
    btn.setAttribute('aria-label', 'Copy command: ' + target.textContent.trim().replace(/\s+/g, ' '));
    btn.addEventListener('click', async () => {
      const text = target.textContent.trim().replace(/\s+/g, ' ');
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch (_) { ok = false; }
      if (!ok) {
        selectText(target);
        try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      }
      clearTimeout(copyTimers.get(btn));
      if (ok) {
        btn.dataset.state = 'done';
        if (!hasStacked) btn.textContent = 'Copied';
        say('Command copied to the clipboard.');
      } else {
        selectText(target);
        btn.dataset.state = 'manual';
        if (!hasStacked) btn.textContent = 'Press ⌘C';
        say('Command selected. Press Command C or Control C to copy.');
      }
      copyTimers.set(btn, setTimeout(() => {
        delete btn.dataset.state;
        if (!hasStacked) btn.textContent = 'Copy';
      }, 1800));
    });
  });

  // 3. Interruptible FAQ accordion (grid-template-rows 0fr <-> 1fr, transitionend teardown)
  document.querySelectorAll('.faq-item').forEach((item) => {
    const btn = item.querySelector('.faq-btn');
    const panel = item.querySelector('.faq-body');
    if (!btn || !panel) return;
    let onEnd = null;
    const clearEnd = () => {
      if (onEnd) { panel.removeEventListener('transitionend', onEnd); onEnd = null; }
    };
    btn.addEventListener('click', () => {
      const open = item.dataset.open === 'true';
      clearEnd();
      if (!open) {
        panel.hidden = false;
        // Force initial 0fr style before opening so CSS transition fires reliably
        panel.getBoundingClientRect();
        item.dataset.open = 'true';
        btn.setAttribute('aria-expanded', 'true');
      } else {
        item.dataset.open = 'false';
        btn.setAttribute('aria-expanded', 'false');
        if (reducedMQ.matches) {
          panel.hidden = true;
          return;
        }
        onEnd = (ev) => {
          if (ev.target !== panel) return;
          if (item.dataset.open === 'false') panel.hidden = true;
          clearEnd();
        };
        panel.addEventListener('transitionend', onEnd);
      }
    });
  });

  // 4. How-it-works stage <-> real artefact highlight
  const stagesList = document.getElementById('stages-list');
  const artefactsStrip = document.getElementById('artefacts-strip');
  if (stagesList && artefactsStrip) {
    const stageItems = [...stagesList.querySelectorAll('li[data-art]')];
    const artCards = [...artefactsStrip.querySelectorAll('[data-art-id]')];
    const highlightArt = (idsStr, activeEl) => {
      const ids = idsStr ? idsStr.split(' ') : [];
      artefactsStrip.classList.toggle('has-focus', ids.length > 0);
      artCards.forEach((c) => c.classList.toggle('is-highlighted', ids.includes(c.dataset.artId)));
      stageItems.forEach((s) => s.classList.toggle('is-active', s === activeEl));
    };
    stageItems.forEach((li) => {
      const enter = () => highlightArt(li.dataset.art, li);
      const leave = () => highlightArt('', null);
      li.addEventListener('mouseenter', enter);
      li.addEventListener('mouseleave', leave);
      li.addEventListener('focus', enter);
      li.addEventListener('blur', leave);
    });
  }

  // 5. Signature scroll sequence (#review-stage): pure function of scroll progress p in [0, 1]
  //    Chapters have reading plateaus and zero CSS transitions on scrubbed values so
  //    scrolling forward and backward produces identical pixels at any progress p.
  const runway = document.getElementById('review-stage');
  const review = document.getElementById('review-grid');
  if (!runway || !review) return;

  const sheet = review.querySelector('.sheet-desktop');
  const marks = sheet ? [...sheet.querySelectorAll('.mark')] : [];
  const afterImgs = sheet ? [...sheet.querySelectorAll('.shot-after')] : [];
  const wipeLines = sheet ? [...sheet.querySelectorAll('.wipe-line')] : [];
  const legendBtns = [...review.querySelectorAll('.findings button')];
  const meterFill = document.getElementById('stage-meter-fill');
  const statusEl = document.getElementById('stage-status');
  const captionEl = document.getElementById('sheet-caption');
  const seamLabel = document.getElementById('seam-label');
  const modeBtns = [...runway.querySelectorAll('.mode-btn')];

  const LABELS = {
    '0': 'Before · <code>editorial-slop.html</code> — scroll to step through findings',
    '1': 'Finding 1 / 6 · <code>mono-label-saturation</code>',
    '2': 'Finding 2 / 6 · <code>italic-accent-headline</code>',
    '3': 'Finding 3 / 6 · <code>default-split-hero</code>',
    '4': 'Finding 4 / 6 · <code>kicker-overuse</code>',
    '5': 'Finding 5 / 6 · <code>numbered-section-markers</code>',
    '6': 'Finding 6 / 6 · <code>unsourced-stat-row</code>',
    'after': 'After · rebuilt civic street index — <code>lint=[none] · ship=[ok]</code>',
  };

  // Mark entry windows [start, end] within p in [0, 1]; each followed by a reading plateau
  const WINDOWS = {
    '1': [0.06, 0.11],
    '2': [0.15, 0.21],
    '3': [0.24, 0.31],
    '4': [0.35, 0.41],
    '5': [0.46, 0.52],
    '6': [0.56, 0.62],
  };

  let hoverKey = null;
  let pinnedKey = null;
  let lastStatusKey = '';
  let lastAfterCaption = null;

  function setStatus(key) {
    if (key === lastStatusKey) return;
    lastStatusKey = key;
    if (statusEl) statusEl.innerHTML = LABELS[key] || LABELS['0'];
  }

  function setCaption(isAfter) {
    if (isAfter === lastAfterCaption) return;
    lastAfterCaption = isAfter;
    if (captionEl) {
      captionEl.innerHTML = isAfter
        ? 'After: same content, rebuilt with <code>forma-landing</code> — <code>lint=[none] · ship=[ok]</code>.'
        : 'Before: <code>tests/fixtures/editorial-slop.html</code> at 1440 × 900. Marks drawn from real <code>report.json</code> findings.';
    }
    if (seamLabel) {
      seamLabel.textContent = isAfter ? 'Lower band · rebuilt with cited figures' : 'Further down the same page';
    }
    modeBtns.forEach((b) => {
      const sel = (b.dataset.mode === 'after') === isAfter;
      b.classList.toggle('is-selected', sel);
      b.setAttribute('aria-pressed', String(sel));
    });
  }

  function applyWipe(w) {
    const pct = ((1 - w) * 100).toFixed(3);
    afterImgs.forEach((img) => { img.style.clipPath = `inset(0 ${pct}% 0 0)`; });
    wipeLines.forEach((ln) => {
      ln.style.left = `${(w * 100).toFixed(3)}%`;
      ln.style.opacity = w > 0.005 && w < 0.995 ? '1' : '0';
    });
  }

  function computeProgress() {
    const rect = runway.getBoundingClientRect();
    const travel = Math.max(1, runway.offsetHeight - window.innerHeight);
    return clamp(-rect.top / travel, 0, 1);
  }

  function render(p) {
    const override = hoverKey || pinnedKey;
    const isScrubbed = desktopMQ.matches && !reducedMQ.matches;

    if (!isScrubbed) {
      // Static complete presentation on mobile and reduced motion
      const showAfter = override === 'after';
      applyWipe(showAfter ? 1 : 0);
      marks.forEach((m) => {
        const ids = m.dataset.f.split(' ');
        const match = override && ids.includes(override);
        m.style.setProperty('--draw', '1');
        m.style.setProperty('--tag', '1');
        m.style.opacity = showAfter ? '0' : (override ? (match ? '1' : '0.25') : '1');
        m.classList.toggle('is-focus', Boolean(match));
      });
      legendBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.f === override));
      setStatus(override || '0');
      setCaption(showAfter);
      return;
    }

    // Direct hover/pin override lets desktop users inspect any finding or After immediately
    if (override) {
      const isAfter = override === 'after';
      const meterTarget = isAfter ? 1 : (WINDOWS[override] ? WINDOWS[override][1] : p);
      if (meterFill) meterFill.style.transform = `scaleX(${meterTarget.toFixed(4)})`;
      applyWipe(isAfter ? 1 : 0);
      marks.forEach((m) => {
        const match = m.dataset.f.split(' ').includes(override);
        m.style.setProperty('--draw', '1');
        m.style.setProperty('--tag', '1');
        m.style.opacity = isAfter ? '0' : (match ? '1' : '0.2');
        m.classList.toggle('is-focus', match);
      });
      legendBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.f === override));
      setStatus(override);
      setCaption(isAfter);
      return;
    }

    if (meterFill) meterFill.style.transform = `scaleX(${p.toFixed(4)})`;

    // Pure scroll-driven chapters
    let activeKey = '0';
    if (p >= 0.68) activeKey = 'after';
    else if (p >= 0.56) activeKey = '6';
    else if (p >= 0.46) activeKey = '5';
    else if (p >= 0.35) activeKey = '4';
    else if (p >= 0.24) activeKey = '3';
    else if (p >= 0.15) activeKey = '2';
    else if (p >= 0.06) activeKey = '1';

    const marksFade = 1 - clamp((p - 0.64) / 0.06);
    // Linear 1:1 scroll-linked wipe across p in [0.68, 0.98] avoids abrupt jumps
    const wipe = clamp((p - 0.68) / 0.30);
    applyWipe(wipe);

    marks.forEach((m) => {
      const ids = m.dataset.f.split(' ');
      const [s, e] = WINDOWS[ids[0]];
      const draw = easeOut((p - s) / (e - s));
      const tag = clamp((p - (s + 0.02)) / 0.03);
      const isActive = ids.includes(activeKey);
      const alreadyShown = p >= s;
      const dim = activeKey !== '0' && activeKey !== 'after' && !isActive ? 0.34 : 1;
      m.style.setProperty('--draw', draw.toFixed(4));
      m.style.setProperty('--tag', tag.toFixed(4));
      m.style.opacity = alreadyShown ? (dim * marksFade).toFixed(4) : '0';
      m.classList.toggle('is-focus', isActive);
    });

    legendBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.f === activeKey));
    setStatus(activeKey);
    setCaption(wipe >= 0.45);
  }

  // Synchronous scroll render guarantees pixel-identical frames in forward & reverse
  const onScroll = () => {
    if (pinnedKey && Math.abs(computeProgress() - lastPinP) > 0.04) {
      pinnedKey = null;
      legendBtns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    }
    render(computeProgress());
  };
  let lastPinP = 0;

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => render(computeProgress()), { passive: true });
  reducedMQ.addEventListener('change', () => render(computeProgress()));
  desktopMQ.addEventListener('change', () => render(computeProgress()));

  // Legend hover / focus / click
  legendBtns.forEach((b) => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('mouseenter', () => { hoverKey = b.dataset.f; render(computeProgress()); });
    b.addEventListener('mouseleave', () => { hoverKey = null; render(computeProgress()); });
    b.addEventListener('focus', () => { hoverKey = b.dataset.f; render(computeProgress()); });
    b.addEventListener('blur', () => { hoverKey = null; render(computeProgress()); });
    b.addEventListener('click', () => {
      pinnedKey = pinnedKey === b.dataset.f ? null : b.dataset.f;
      lastPinP = computeProgress();
      legendBtns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === pinnedKey)));
      render(lastPinP);
    });
  });

  // Before / After direct mode switch in stage header
  modeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.mode === 'after') {
        pinnedKey = 'after';
      } else {
        pinnedKey = null;
        if (desktopMQ.matches && !reducedMQ.matches && computeProgress() >= 0.68) {
          const top = runway.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }
      lastPinP = computeProgress();
      legendBtns.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.f === pinnedKey)));
      render(computeProgress());
    });
  });

  // Initial paint (keep marks 1-3 softly outlined at p=0? No: clean specimen per chapter 0–0.09)
  render(computeProgress());
})();
