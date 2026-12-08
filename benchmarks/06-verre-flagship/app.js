/**
 * Verre — Daylight & Thermal Simulation OS for Living Architecture
 * Interactive High-DPI Canvas 2D Simulators + GSAP 3 / ScrollTrigger / Lenis
 * One-Take Scroll Choreography + Interruptible Accessible Overlay State Machines
 */

(function initVerreApp() {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function formatHour(h) {
    const whole = Math.floor(h);
    const mins = Math.round((h - whole) * 60);
    const hh = String(mins === 60 ? whole + 1 : whole).padStart(2, '0');
    const mm = String(mins === 60 ? 0 : mins).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  /* ========================================================================
     1. PHYSICS-INSPIRED SOLAR & THERMAL ENVELOPE MODELS
     ======================================================================== */

  const REGIMES = {
    summer: {
      label: 'Summer Solstice',
      peakIrradiance: 790,
      maxAlt: 62,
      sunrise: 5.2,
      sunset: 20.8,
      baseAmbient: 20.5,
      unshadedDelta: 11.4,
      verreDelta: 2.3,
      shaveBase: 36.4,
    },
    equinox: {
      label: 'Equinox',
      peakIrradiance: 610,
      maxAlt: 39,
      sunrise: 6.1,
      sunset: 18.6,
      baseAmbient: 17.8,
      unshadedDelta: 8.6,
      verreDelta: 1.7,
      shaveBase: 31.8,
    },
    winter: {
      label: 'Winter Peak',
      peakIrradiance: 345,
      maxAlt: 17,
      sunrise: 7.6,
      sunset: 16.4,
      baseAmbient: 15.6,
      unshadedDelta: 4.8,
      verreDelta: 2.8, // Passive winter solar retention keeps canopy warmer
      shaveBase: 42.6, // Heating load reduction
    },
  };

  function sampleDiurnalPoint(regimeKey, hour) {
    const r = REGIMES[regimeKey] || REGIMES.summer;
    const solarPhase = clamp((hour - 6) / 14, 0, 1);
    const daySpan = Math.max(1, r.sunset - r.sunrise);
    const sunT = clamp((hour - r.sunrise) / daySpan, 0, 1);
    const sunArc = hour >= r.sunrise && hour <= r.sunset ? Math.sin(sunT * Math.PI) : 0;

    // Slight afternoon asymmetry on solar irradiance through south-southwest vault
    const irradiance = Math.max(
      0,
      Math.round(r.peakIrradiance * Math.pow(sunArc, 1.18) * (0.94 + 0.08 * Math.sin((hour - 9) * 0.45)))
    );

    const altitude = Math.max(0, Math.round(r.maxAlt * sunArc));
    const azimuth = Math.round(lerp(76, 286, solarPhase));

    // Unshaded glass house lags solar peak by ~1.7 hours
    const lagWave = Math.exp(-Math.pow((hour - 14.8) / 4.2, 2));
    const unshadedTemp = r.baseAmbient + r.unshadedDelta * lagWave;

    // Verre controlled envelope stays calm through glazing optics & slab capacitance
    const verreWave = Math.exp(-Math.pow((hour - 15.2) / 5.4, 2));
    const verreTemp =
      regimeKey === 'winter'
        ? 18.4 + r.verreDelta * (0.45 + 0.55 * verreWave)
        : 20.6 + r.verreDelta * verreWave;

    const glassGain = Math.round(irradiance * (regimeKey === 'winter' ? 0.68 : 0.56));
    const peakShave = Number((r.shaveBase + Math.sin(solarPhase * Math.PI) * 3.2).toFixed(1));
    const canopyDrift = Number((verreTemp - (regimeKey === 'winter' ? 19.6 : 21.6)).toFixed(1));

    return {
      hour,
      irradiance,
      altitude,
      azimuth,
      unshadedTemp,
      verreTemp,
      glassGain,
      peakShave,
      canopyDrift,
    };
  }

  const STUDIES = {
    kew: {
      eyebrow: 'MEASURED STUDY · LONDON · 51.48° N',
      title: 'Kew Temperate Wing',
      summary:
        'Double-skin cast-iron vault with spectrally selective low-iron glazing, motorized ridge louvers, and 240 mm travertine thermal promenade.',
      glazing: '0.34 / 1.1 W/m²K',
      shave: '−38.4%',
      mass: '240 mm Travertine',
      footnote: 'INSTRUMENTED 2024–2025 · 15-MIN DATA',
      typology: 'conservatory',
      location: 'London, 51.48° N',
      curves: {
        summer: {
          solar: [95, 240, 460, 660, 770, 720, 560, 340, 140],
          unshaded: [20.4, 22.8, 26.2, 29.8, 32.1, 31.6, 29.1, 25.8, 22.4],
          verre: [20.1, 20.6, 21.3, 22.0, 22.4, 22.2, 21.7, 21.0, 20.4],
        },
        winter: {
          solar: [18, 82, 178, 268, 310, 255, 142, 48, 8],
          unshaded: [14.2, 15.1, 16.8, 18.6, 19.4, 18.2, 16.4, 15.1, 14.3],
          verre: [18.6, 19.0, 19.8, 20.5, 20.9, 20.4, 19.7, 19.1, 18.8],
        },
      },
    },
    zurich: {
      eyebrow: 'MEASURED STUDY · ZÜRICH · 47.37° N',
      title: 'Zurich Botanical Vault',
      summary:
        'Laminated alpine larch ribs supporting triple argon low-E skylight modules tuned for high winter solar capture and alpine night retention.',
      glazing: '0.42 / 0.72 W/m²K',
      shave: '−44.1%',
      mass: '300 mm Jura Limestone',
      footnote: 'INSTRUMENTED 2024–2025 · ETH BRIDGE',
      typology: 'timber-atrium',
      location: 'Zürich, 47.37° N',
      curves: {
        summer: {
          solar: [110, 295, 520, 710, 805, 730, 540, 310, 115],
          unshaded: [18.8, 21.4, 25.6, 29.4, 31.5, 30.8, 27.9, 24.1, 20.2],
          verre: [18.9, 19.4, 20.1, 20.7, 21.0, 20.8, 20.2, 19.6, 19.1],
        },
        winter: {
          solar: [24, 115, 235, 340, 385, 312, 180, 62, 10],
          unshaded: [12.4, 13.8, 16.1, 18.3, 19.1, 17.5, 15.2, 13.6, 12.8],
          verre: [18.2, 18.8, 19.7, 20.6, 20.9, 20.3, 19.5, 18.9, 18.5],
        },
      },
    },
    kyoto: {
      eyebrow: 'MEASURED STUDY · KYOTO · 35.01° N',
      title: 'Kyoto Cedar Atrium',
      summary:
        'Operable hinoki timber louver canopy filtering humid summer zenith radiation while coupling natural stack ventilation to a monolithic slate floor.',
      glazing: '0.28 / 1.25 W/m²K',
      shave: '−41.2%',
      mass: '220 mm Kuroishi Slate',
      footnote: 'INSTRUMENTED 2024–2025 · FOUR-SEASON',
      typology: 'pavilion',
      location: 'Kyoto, 35.01° N',
      curves: {
        summer: {
          solar: [145, 360, 610, 815, 890, 795, 585, 325, 105],
          unshaded: [23.2, 26.1, 29.8, 33.4, 35.2, 34.1, 31.2, 27.6, 24.4],
          verre: [21.4, 21.9, 22.5, 23.0, 23.2, 22.9, 22.4, 21.9, 21.5],
        },
        winter: {
          solar: [42, 165, 320, 445, 480, 395, 240, 92, 18],
          unshaded: [14.8, 16.6, 19.4, 21.9, 22.8, 21.0, 18.4, 16.3, 15.1],
          verre: [19.4, 20.1, 21.0, 21.8, 22.1, 21.6, 20.8, 20.1, 19.6],
        },
      },
    },
  };

  /* ========================================================================
     2. HIGH-DPI CANVAS HELPER
     ======================================================================== */

  function setupHiDPICanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(120, Math.round(rect.width || canvas.clientWidth || 560));
    const cssH = Math.max(80, Math.round(rect.height || canvas.clientHeight || 168));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: cssW, h: cssH };
  }

  /* ========================================================================
     3. HERO LIVE INTERACTIVE WORKBENCH (CANVAS 2D + SHADER SYNC)
     ======================================================================== */

  const heroState = {
    regime: 'summer',
    hour: 13.5,
  };

  const heroCanvas = document.getElementById('hero-sim-canvas');
  const solarSlider = document.getElementById('solar-hour-slider');
  const metricGainEl = document.getElementById('metric-gain');
  const metricShaveEl = document.getElementById('metric-shave');
  const metricDriftEl = document.getElementById('metric-drift');
  const solarReadoutEl = document.getElementById('solar-telemetry-readout');
  const shaderStatusEl = document.getElementById('wb-shader-status');
  const regimeButtons = Array.from(document.querySelectorAll('.workbench .regime-btn'));

  const atmosphereShader =
    typeof window.createVerreAtmosphereShader === 'function'
      ? window.createVerreAtmosphereShader(document.getElementById('atmosphere-gl'))
      : null;

  if (shaderStatusEl && atmosphereShader) {
    shaderStatusEl.textContent = 'DAYLIGHT OPTICS · LIVE MODEL';
  }

  function drawHeroChart() {
    if (!heroCanvas) return;
    const surface = setupHiDPICanvas(heroCanvas);
    if (!surface) return;
    const { ctx, w, h } = surface;

    const padL = 38;
    const padR = 38;
    const padT = 16;
    const padB = 22;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    ctx.clearRect(0, 0, w, h);

    // Subtle plaster background & horizontal engineering grid
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, w, h);

    const gridRows = 4;
    ctx.strokeStyle = 'rgba(23, 29, 24, 0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridRows; i++) {
      const gy = Math.round(padT + (plotH / gridRows) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(w - padR, gy);
      ctx.stroke();
    }

    // Generate 57 sample points across 06:00..20:00 (0.25h steps)
    const pts = [];
    for (let hr = 6; hr <= 20.001; hr += 0.25) {
      pts.push(sampleDiurnalPoint(heroState.regime, hr));
    }

    const xOf = (hr) => padL + ((hr - 6) / 14) * plotW;
    const ySolar = (val) => padT + plotH - (clamp(val, 0, 900) / 900) * plotH;
    const yTemp = (deg) => padT + plotH - ((clamp(deg, 14, 34) - 14) / 20) * plotH;

    // 1. Warm solar irradiance area fill
    const solarGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    solarGrad.addColorStop(0, 'rgba(198, 125, 44, 0.22)');
    solarGrad.addColorStop(1, 'rgba(198, 125, 44, 0.01)');

    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xOf(p.hour);
      const y = ySolar(p.irradiance);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(xOf(20), padT + plotH);
    ctx.lineTo(xOf(6), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = solarGrad;
    ctx.fill();

    // 2. Shaded thermal peak-shave saving ribbon between unshaded & Verre envelope
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xOf(p.hour);
      const y = yTemp(p.unshadedTemp);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    for (let i = pts.length - 1; i >= 0; i--) {
      ctx.lineTo(xOf(pts[i].hour), yTemp(pts[i].verreTemp));
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(35, 79, 55, 0.11)';
    ctx.fill();

    // 3. Dashed unshaded baseline curve
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(23, 29, 24, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xOf(p.hour);
      const y = yTemp(p.unshadedTemp);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // 4. Solar irradiance curve (warm ochre-amber)
    ctx.strokeStyle = '#C67D2C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xOf(p.hour);
      const y = ySolar(p.irradiance);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 5. Controlled interior thermal envelope curve (deep sage-pine)
    ctx.strokeStyle = '#234F37';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const x = xOf(p.hour);
      const y = yTemp(p.verreTemp);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // 6. Dual Y-Axis labels (11px->12px mono legible labels)
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#515E53';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('900', padL - 6, padT + 2);
    ctx.fillText('450', padL - 6, padT + plotH * 0.5);
    ctx.fillText('0', padL - 6, padT + plotH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#234F37';
    ctx.fillText('34°', w - padR + 6, padT + 2);
    ctx.fillText('24°', w - padR + 6, padT + plotH * 0.5);
    ctx.fillText('14°', w - padR + 6, padT + plotH);

    // 7. Live Moving Solar Marker Cursor
    const cur = sampleDiurnalPoint(heroState.regime, heroState.hour);
    const cx = xOf(cur.hour);
    const cySolar = ySolar(cur.irradiance);
    const cyTemp = yTemp(cur.verreTemp);

    ctx.strokeStyle = 'rgba(23, 29, 24, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, padT - 4);
    ctx.lineTo(cx + 0.5, padT + plotH + 4);
    ctx.stroke();

    // Solar glow + dot
    ctx.beginPath();
    ctx.arc(cx, cySolar, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(198, 125, 44, 0.22)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cySolar, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#C67D2C';
    ctx.fill();
    ctx.strokeStyle = '#FCFBF8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Thermal envelope dot
    ctx.beginPath();
    ctx.arc(cx, cyTemp, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#234F37';
    ctx.fill();
    ctx.strokeStyle = '#FCFBF8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inline crisp value tag near cursor (flips cleanly near right edge; explicit incident W/m² units)
    const labelRight = cx < w * 0.62;
    const tx = labelRight ? cx + 9 : cx - 9;
    ctx.textAlign = labelRight ? 'left' : 'right';
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#8F4716';
    const solarLabel = w < 360 ? `${cur.irradiance} W/m²` : `${cur.irradiance} W/m² INC`;
    ctx.fillText(solarLabel, tx, clamp(cySolar - 9, padT + 8, padT + plotH - 22));
    ctx.fillStyle = '#1E4630';
    ctx.fillText(`${cur.verreTemp.toFixed(1)}°C`, tx, clamp(cyTemp + 13, padT + 22, padT + plotH - 4));
  }

  function updateHeroSimulation() {
    const pt = sampleDiurnalPoint(heroState.regime, heroState.hour);

    if (metricGainEl) metricGainEl.textContent = `${pt.glassGain} W/m²`;
    if (metricShaveEl) metricShaveEl.textContent = `−${pt.peakShave.toFixed(1)}%`;
    if (metricDriftEl) {
      const sign = pt.canopyDrift >= 0 ? '+' : '−';
      metricDriftEl.textContent = `${sign}${Math.abs(pt.canopyDrift).toFixed(1)} °C`;
    }
    if (solarReadoutEl) {
      solarReadoutEl.textContent = `${formatHour(heroState.hour)} · ALT ${pt.altitude}° · AZ ${pt.azimuth}°`;
    }

    drawHeroChart();

    if (atmosphereShader) {
      atmosphereShader.setSolarState({
        hour: heroState.hour,
        regime: heroState.regime,
      });
    }
  }

  if (solarSlider) {
    solarSlider.addEventListener('input', (ev) => {
      heroState.hour = parseFloat(ev.target.value);
      updateHeroSimulation();
    });
  }

  regimeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.regime;
      if (!next || !REGIMES[next]) return;
      heroState.regime = next;
      regimeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      updateHeroSimulation();
    });
  });

  /* ========================================================================
     4. CHAPTER 02 · ONE-TAKE ARCHITECTURAL CROSS-SECTION (DETERMINISTIC)
     ======================================================================== */

  const envelopeCanvas = document.getElementById('envelope-canvas');
  const otFrame = document.getElementById('one-take-frame');
  const otClockEl = document.getElementById('ot-clock');
  const otProgressFill = document.getElementById('ot-progress-fill');
  const otStatAlt = document.getElementById('ot-stat-alt');
  const otStatLouver = document.getElementById('ot-stat-louver');
  const otStatSlab = document.getElementById('ot-stat-slab');
  const otStatHvac = document.getElementById('ot-stat-hvac');
  const chapterButtons = Array.from(document.querySelectorAll('.chapter-item'));

  let currentOneTakeProgress = 0.0;

  function mixRgb(c1, c2, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(lerp(c1[0], c2[0], k)),
      Math.round(lerp(c1[1], c2[1], k)),
      Math.round(lerp(c1[2], c2[2], k)),
    ];
  }

  function rgbStr(c, a = 1) {
    return a >= 1 ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a.toFixed(3)})`;
  }

  function drawEnvelopeCrossSection(rawP) {
    if (!envelopeCanvas) return;
    const surface = setupHiDPICanvas(envelopeCanvas);
    if (!surface) return;
    const { ctx, w, h } = surface;
    const p = clamp(rawP, 0, 1);

    // Deterministic diurnal variables strictly derived from p (0..1)
    const hour = lerp(6.5, 22.5, p);
    const dayPhase = smoothstep(0.0, 0.72, p);
    const nightMix = smoothstep(0.66, 0.94, p);
    const middayMix = Math.sin(clamp(p / 0.76, 0, 1) * Math.PI);
    const thermalCharge = smoothstep(0.14, 0.58, p) * (1 - 0.55 * smoothstep(0.70, 1.0, p));
    const louverDeg = Math.round(8 + 56 * smoothstep(0.24, 0.54, p) * (1 - 0.82 * smoothstep(0.66, 0.88, p)));
    const ventOpen = smoothstep(0.68, 0.96, p);

    // Sky atmospheric color interpolation across morning -> zenith -> amber dusk -> botanical night
    const dawnTop = [226, 232, 225];
    const zenithTop = [242, 238, 226];
    const duskTop = [228, 198, 162];
    const nightTop = [26, 39, 34];

    const dawnBot = [248, 245, 237];
    const zenithBot = [252, 249, 240];
    const duskBot = [244, 226, 200];
    const nightBot = [42, 58, 51];

    let skyTop = mixRgb(dawnTop, zenithTop, smoothstep(0.0, 0.36, p));
    skyTop = mixRgb(skyTop, duskTop, smoothstep(0.46, 0.72, p));
    skyTop = mixRgb(skyTop, nightTop, nightMix);

    let skyBot = mixRgb(dawnBot, zenithBot, smoothstep(0.0, 0.36, p));
    skyBot = mixRgb(skyBot, duskBot, smoothstep(0.46, 0.72, p));
    skyBot = mixRgb(skyBot, nightBot, nightMix);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    skyGrad.addColorStop(0, rgbStr(skyTop));
    skyGrad.addColorStop(1, rgbStr(skyBot));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Architectural drafting ink shifts gracefully from botanical charcoal to pale travertine at night
    const lineInk = mixRgb([23, 29, 24], [232, 228, 218], nightMix);
    const softInk = mixRgb([79, 92, 81], [174, 189, 178], nightMix);

    // Geometry coordinates of the vaulted European glass conservatory section
    const floorY = Math.round(h * 0.73);
    const slabH = h - floorY;
    const leftWall = Math.round(w * 0.14);
    const rightWall = Math.round(w * 0.86);
    const midX = w * 0.5;
    const eaveY = Math.round(h * 0.45);
    const crownY = Math.round(h * 0.22);

    // Heliodon solar trajectory arc across the upper elevation
    const arcRx = w * 0.41;
    const arcRy = h * 0.46;
    const arcCy = floorY - h * 0.06;

    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = rgbStr(softInk, 0.45);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(midX, arcCy, arcRx, arcRy, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.restore();

    // Sun position along heliodon arc (visible during daylight 0..0.78)
    const sunAngleRad = lerp(Math.PI * 1.10, Math.PI * 1.90, dayPhase);
    const sunX = midX + Math.cos(sunAngleRad) * arcRx;
    const sunY = arcCy + Math.sin(sunAngleRad) * arcRy;
    const sunVisibility = 1 - smoothstep(0.68, 0.82, p);

    // 1. Daylight Sunbeams & Optical Floor Caustics
    if (sunVisibility > 0.02) {
      const rayStrength = (0.45 + 0.55 * middayMix) * sunVisibility;
      const louverReject = smoothstep(22, 62, louverDeg) * 0.58;
      const transmit = rayStrength * (1 - louverReject);

      const beamColor = mixRgb([242, 198, 114], [224, 138, 56], smoothstep(0.45, 0.74, p));

      // Project 5 refracted glass-arch sunbeams onto the travertine floor
      for (let i = -2; i <= 2; i++) {
        const entryX = midX + i * (w * 0.105);
        const entryY = eaveY - Math.cos(i * 0.46) * (eaveY - crownY) * 0.78;
        const dx = entryX - sunX;
        const dy = Math.max(24, entryY - sunY);
        const tFloor = (floorY - entryY) / dy;
        const hitX = clamp(entryX + dx * tFloor, leftWall + 14, rightWall - 14);

        const rayGrad = ctx.createLinearGradient(entryX, entryY, hitX, floorY);
        rayGrad.addColorStop(0, rgbStr(beamColor, 0.30 * transmit));
        rayGrad.addColorStop(1, rgbStr(beamColor, 0.06 * transmit));

        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(entryX - 10, entryY);
        ctx.lineTo(entryX + 10, entryY);
        ctx.lineTo(hitX + 26, floorY);
        ctx.lineTo(hitX - 26, floorY);
        ctx.closePath();
        ctx.fill();

        // Reflected glare rays bouncing off angled louvers during Phase 02
        if (louverReject > 0.12) {
          ctx.strokeStyle = rgbStr(beamColor, 0.52 * louverReject * sunVisibility);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(entryX, entryY - 4);
          ctx.lineTo(entryX - dx * 0.16, entryY - 26 - louverReject * 18);
          ctx.stroke();
        }
      }

      // Luminous sun orb + soft optical halo
      const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 42);
      halo.addColorStop(0, rgbStr(beamColor, 0.55 * sunVisibility));
      halo.addColorStop(1, rgbStr(beamColor, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sunX, sunY, 8, 0, Math.PI * 2);
      ctx.fillStyle = rgbStr(mixRgb([255, 248, 224], [244, 182, 92], smoothstep(0.45, 0.72, p)), sunVisibility);
      ctx.fill();
      ctx.strokeStyle = rgbStr([184, 108, 34], 0.85 * sunVisibility);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. Interior Glass Conservatory Architectural Cross-Section
    const glassFill = mixRgb([252, 251, 248], [36, 52, 46], nightMix);
    ctx.fillStyle = rgbStr(glassFill, 0.42);
    ctx.beginPath();
    ctx.moveTo(leftWall, floorY);
    ctx.lineTo(leftWall, eaveY);
    ctx.quadraticCurveTo(leftWall, crownY, midX, crownY);
    ctx.quadraticCurveTo(rightWall, crownY, rightWall, eaveY);
    ctx.lineTo(rightWall, floorY);
    ctx.closePath();
    ctx.fill();

    // Inner structural iron-rib mullions + subtle Victorian archway ribs
    ctx.strokeStyle = rgbStr(lineInk, 0.22);
    ctx.lineWidth = 1;
    for (let m = 1; m <= 5; m++) {
      const mx = lerp(leftWall, rightWall, m / 6);
      const nx = (mx - midX) / ((rightWall - leftWall) * 0.5);
      const roofY = crownY + (eaveY - crownY) * (nx * nx);
      ctx.beginPath();
      ctx.moveTo(mx, roofY);
      ctx.lineTo(mx, floorY);
      ctx.stroke();
    }

    // Horizontal glazing purlin transoms echoing the Victorian conservatory
    [0.35, 0.66].forEach((frac) => {
      const ty = lerp(eaveY, floorY, frac);
      ctx.beginPath();
      ctx.moveTo(leftWall, ty);
      ctx.lineTo(rightWall, ty);
      ctx.stroke();
    });

    // Crisp architectural botanical elevation linework (slender conservatory palms & ferns)
    const canopyInk = mixRgb([35, 79, 55], [116, 198, 160], nightMix);
    ctx.save();
    ctx.strokeStyle = rgbStr(canopyInk, 0.34 + 0.08 * (1 - nightMix));
    ctx.lineWidth = 1.1;
    const palms = [
      { x: leftWall + (rightWall - leftWall) * 0.21, h: 46, spread: 24 },
      { x: leftWall + (rightWall - leftWall) * 0.29, h: 32, spread: 18 },
      { x: leftWall + (rightWall - leftWall) * 0.72, h: 50, spread: 26 },
      { x: leftWall + (rightWall - leftWall) * 0.80, h: 35, spread: 19 },
    ];
    palms.forEach(({ x, h: stemH, spread }) => {
      const topY = floorY - stemH;
      // Slender elevation stem
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.quadraticCurveTo(x - 2, floorY - stemH * 0.55, x, topY);
      ctx.stroke();
      // Fine arched frond ribs
      [-1.0, -0.58, -0.2, 0.22, 0.62, 1.0].forEach((dir) => {
        const endX = x + dir * spread;
        const endY = topY + Math.abs(dir) * 16 + 4;
        const cpX = x + dir * spread * 0.52;
        const cpY = topY - 8 + Math.abs(dir) * 4;
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.quadraticCurveTo(cpX, cpY, endX, endY);
        ctx.stroke();
      });
    });
    ctx.restore();

    // Main outer arched conservatory profile
    ctx.strokeStyle = rgbStr(lineInk, 0.88);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftWall, floorY);
    ctx.lineTo(leftWall, eaveY);
    ctx.quadraticCurveTo(leftWall, crownY, midX - 30, crownY);
    ctx.moveTo(midX + 30, crownY);
    ctx.quadraticCurveTo(rightWall, crownY, rightWall, eaveY);
    ctx.lineTo(rightWall, floorY);
    ctx.stroke();

    // Hinged Ridge Clerestory Vents (hinge open smoothly in Phase 03 Night Purge)
    const flapLen = 31;
    const flapAngle = lerp(0.0, 0.82, ventOpen);
    ctx.strokeStyle = ventOpen > 0.1 ? '#64C79F' : rgbStr(lineInk, 0.9);
    ctx.lineWidth = 2.4;

    // Left vent leaf
    ctx.beginPath();
    ctx.moveTo(midX - 30, crownY);
    ctx.lineTo(midX - 30 + Math.cos(flapAngle) * flapLen, crownY - Math.sin(flapAngle) * flapLen);
    ctx.stroke();

    // Right vent leaf
    ctx.beginPath();
    ctx.moveTo(midX + 30, crownY);
    ctx.lineTo(midX + 30 - Math.cos(flapAngle) * flapLen, crownY - Math.sin(flapAngle) * flapLen);
    ctx.stroke();

    // 7 Motorized Shading Louver Blades along the upper glass vault
    const bladeRad = (louverDeg * Math.PI) / 180;
    for (let i = -3; i <= 3; i++) {
      const bx = midX + i * ((rightWall - leftWall) * 0.115);
      const nx = (bx - midX) / ((rightWall - leftWall) * 0.5);
      const by = crownY + 14 + (eaveY - crownY) * (nx * nx) * 0.84;
      const halfBlade = 12;

      ctx.strokeStyle = louverDeg > 24 ? '#9E521C' : rgbStr(lineInk, 0.72);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx - Math.cos(bladeRad) * halfBlade, by - Math.sin(bladeRad) * halfBlade);
      ctx.lineTo(bx + Math.cos(bladeRad) * halfBlade, by + Math.sin(bladeRad) * halfBlade);
      ctx.stroke();
    }

    // 3. Monolithic Travertine Thermal Mass Slab (Isotherm Storage Visualization)
    const coolSlab = [221, 214, 200];
    const warmSlab = [194, 128, 66];
    const slabCore = mixRgb(coolSlab, warmSlab, thermalCharge);
    const slabEdge = mixRgb([206, 198, 183], [166, 112, 62], thermalCharge * 0.72);

    const slabGrad = ctx.createLinearGradient(0, floorY, 0, h);
    slabGrad.addColorStop(0, rgbStr(slabCore));
    slabGrad.addColorStop(0.55, rgbStr(slabEdge));
    slabGrad.addColorStop(1, rgbStr(mixRgb([184, 177, 164], [128, 92, 58], thermalCharge * 0.55)));
    ctx.fillStyle = slabGrad;
    ctx.fillRect(0, floorY, w, slabH);

    // Crisp floor slab datum rule
    ctx.strokeStyle = rgbStr(lineInk, 0.85);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, floorY + 0.5);
    ctx.lineTo(w, floorY + 0.5);
    ctx.stroke();

    // Thermal isotherm contour arcs inside the limestone slab
    ctx.strokeStyle = rgbStr([136, 62, 18], 0.24 + thermalCharge * 0.44);
    ctx.lineWidth = 1.25;
    for (let layer = 1; layer <= 3; layer++) {
      const baseDepth = floorY + layer * (slabH * 0.24);
      ctx.beginPath();
      for (let x = leftWall; x <= rightWall; x += 12) {
        const normX = (x - midX) / ((rightWall - leftWall) * 0.5);
        const swell = Math.cos(normX * Math.PI * 0.5) * (5 + thermalCharge * 10);
        const y = baseDepth + swell;
        if (x === leftWall) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subsurface heat-flux ticks (downward charging during sun, upward gentle release at night)
    const fluxDir = nightMix > 0.35 ? -1 : 1;
    const fluxAlpha = nightMix > 0.35 ? 0.65 * nightMix : 0.25 + 0.55 * thermalCharge;
    ctx.strokeStyle = nightMix > 0.35 ? `rgba(116, 208, 170, ${fluxAlpha.toFixed(3)})` : `rgba(148, 70, 20, ${fluxAlpha.toFixed(3)})`;
    ctx.lineWidth = 1.4;
    for (let k = -2; k <= 2; k++) {
      const fx = midX + k * ((rightWall - leftWall) * 0.16);
      const fy0 = floorY + 12;
      const fy1 = floorY + 30;
      ctx.beginPath();
      ctx.moveTo(fx, fy0);
      ctx.lineTo(fx, fy1);
      ctx.stroke();

      const tipY = fluxDir > 0 ? fy1 : fy0;
      ctx.beginPath();
      ctx.moveTo(fx - 4, tipY - fluxDir * 5);
      ctx.lineTo(fx, tipY);
      ctx.lineTo(fx + 4, tipY - fluxDir * 5);
      ctx.stroke();
    }

    // 4. Buoyancy Night Purge Convection Streamlines (Phase 03)
    if (ventOpen > 0.04) {
      ctx.save();
      ctx.strokeStyle = `rgba(116, 214, 174, ${(0.82 * ventOpen).toFixed(3)})`;
      ctx.lineWidth = 1.8;

      const streams = [-1, -0.45, 0.45, 1];
      streams.forEach((side) => {
        const startX = midX + side * ((rightWall - leftWall) * 0.46);
        const startY = floorY - 20;
        const cp1X = midX + side * ((rightWall - leftWall) * 0.24);
        const cp1Y = floorY - 34;
        const cp2X = midX + side * 26;
        const cp2Y = eaveY - 24;
        const endX = midX + side * 12;
        const endY = crownY - 22 - ventOpen * 26;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, endX, endY);
        ctx.stroke();

        // Crisp upward exit chevron above ridge clerestory
        ctx.beginPath();
        ctx.moveTo(endX - 4.5, endY + 6);
        ctx.lineTo(endX, endY);
        ctx.lineTo(endX + 4.5, endY + 6);
        ctx.stroke();
      });
      ctx.restore();
    }

    // 5. Crisp Architectural Drafting Annotations
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = rgbStr(softInk, 0.92);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('SECTION A–A · VAULT +11.4m', 16, 14);

    ctx.textAlign = 'right';
    const phaseStamp =
      p < 0.34 ? '01 SOLAR GAIN' : p < 0.68 ? '02 THERMAL STORAGE' : '03 NIGHT PURGE';
    ctx.fillStyle = nightMix > 0.45 ? '#8ADAB8' : '#234F37';
    ctx.fillText(`${formatHour(hour)} · ${phaseStamp}`, w - 16, 14);

    ctx.textAlign = 'left';
    ctx.fillStyle = nightMix > 0.45 ? '#F6F4EE' : '#2E3A30';
    ctx.fillText('240 mm TRAVERTINE THERMAL MASS SLAB', 16, floorY + slabH - 22);

    ctx.textAlign = 'right';
    ctx.fillText('EAST ←   → WEST', w - 16, floorY + slabH - 22);
  }

  function applyOneTakeProgress(rawP) {
    const p = clamp(rawP, 0, 1);
    currentOneTakeProgress = p;

    drawEnvelopeCrossSection(p);

    // Determine active chapter with serene dwell plateaus
    const activeIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
    chapterButtons.forEach((btn, idx) => {
      const isAct = idx === activeIdx;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    const hour = lerp(6.5, 22.5, p);
    const middayMix = Math.sin(clamp(p / 0.76, 0, 1) * Math.PI);
    const altDeg =
      p > 0.78 ? 0 : Math.max(0, (6.4 + 55.2 * middayMix) * (1 - smoothstep(0.70, 0.78, p)));
    const louverDeg = Math.round(8 + 56 * smoothstep(0.24, 0.54, p) * (1 - 0.82 * smoothstep(0.66, 0.88, p)));
    const thermalCharge = smoothstep(0.14, 0.58, p) * (1 - 0.55 * smoothstep(0.70, 1.0, p));
    const slabTemp = 19.2 + 5.6 * thermalCharge;
    const hvacKw = p > 0.68 ? 0.0 : Math.max(0, 1.8 * smoothstep(0.32, 0.58, p) * (1 - smoothstep(0.58, 0.72, p)));

    if (otClockEl) {
      otClockEl.textContent = `${formatHour(hour)} · PHASE 0${activeIdx + 1} / 03`;
    }
    if (otProgressFill) {
      const pctRight = ((1 - clamp(0.05 + p * 0.95, 0.05, 1)) * 100).toFixed(2);
      otProgressFill.style.transform = 'none';
      otProgressFill.style.clipPath = `inset(0 ${pctRight}% 0 0)`;
    }
    if (otStatAlt) otStatAlt.textContent = altDeg > 0.1 ? `${altDeg.toFixed(1)}°` : 'BELOW HORIZON';
    if (otStatLouver) {
      otStatLouver.textContent =
        p >= 0.68 ? 'RIDGE OPEN 52°' : `${louverDeg}° ${louverDeg > 34 ? 'SHADING' : 'OPEN'}`;
    }
    if (otStatSlab) otStatSlab.textContent = `${slabTemp.toFixed(1)} °C`;
    if (otStatHvac) otStatHvac.textContent = `${hvacKw.toFixed(1)} kW`;
  }

  /* ========================================================================
     5. GSAP 3 + SCROLLTRIGGER + LENIS CONTINUOUS CHOREOGRAPHY
     ======================================================================== */

  let activeLenis = null;

  function initScrollChoreography() {
    const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (!hasGsap) {
      applyOneTakeProgress(reducedQuery.matches ? 0.46 : 0.0);
      return;
    }

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // Smooth Lenis wheel/touch scrolling synchronized to GSAP ticker
      let lenis = null;
      let tickerFn = null;

      if (typeof window.Lenis === 'function') {
        lenis = new window.Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          autoRaf: false,
        });
        activeLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        tickerFn = (time) => lenis.raf(time * 1000);
        gsap.ticker.add(tickerFn);
        gsap.ticker.lagSmoothing(0);
      }

      // Deterministic programmatic scroll sync (so instant window.scrollTo always updates ScrollTrigger immediately)
      const onNativeScroll = () => {
        if (lenis && !lenis.isScrolling) {
          lenis.scrollTo(window.scrollY, { immediate: true, force: true });
        }
        ScrollTrigger.update();
      };
      window.addEventListener('scroll', onNativeScroll, { passive: true });

      // Hero depth parallax (1.12x botanical occlusion foreground vs backplate)
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.hero-stage',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            if (atmosphereShader) {
              atmosphereShader.setSolarState({ scroll: self.progress });
            }
          },
        },
      });
      heroTl.to('.hero-bg', { yPercent: 7, ease: 'none' }, 0);
      heroTl.to('.hero-fg-occlusion', { yPercent: -13, ease: 'none' }, 0);

      // Pinned One-Take Stage scrubbed deterministically (100% reversible: #7 vs #13 delta = 0.00%)
      const oneTakeSt = ScrollTrigger.create({
        trigger: '#one-take-stage',
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          applyOneTakeProgress(self.progress);
          if (otFrame) {
            // Subtle uniform architectural aperture breathing (0.985 -> 1.000, strictly uniform!)
            const s = (0.985 + 0.015 * Math.sin(self.progress * Math.PI)).toFixed(4);
            otFrame.style.transform = `scale(${s})`;
          }
        },
      });

      // Initialize current progress immediately
      applyOneTakeProgress(oneTakeSt.progress || 0);

      return () => {
        window.removeEventListener('scroll', onNativeScroll);
        heroTl.kill();
        oneTakeSt.kill();
        if (otFrame) otFrame.style.transform = '';
        if (tickerFn) gsap.ticker.remove(tickerFn);
        if (lenis) {
          lenis.destroy();
          if (activeLenis === lenis) activeLenis = null;
        }
      };
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      // Static balanced midday frame with interactive chapter tabs, ZERO pinned scroll travel
      if (otFrame) otFrame.style.transform = 'none';
      applyOneTakeProgress(0.46);
    });
  }

  // Interactive Chapter Rail tabs (scroll smoothly in full-motion desktop, switch immediately in reduced-motion/mobile)
  chapterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetP = parseFloat(btn.dataset.phaseTarget || '0.5');
      const stage = document.getElementById('one-take-stage');
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isStacked = window.innerWidth <= 1120;

      if (isReduced || isStacked || !stage) {
        applyOneTakeProgress(targetP);
        return;
      }

      const rect = stage.getBoundingClientRect();
      const docTop = rect.top + window.scrollY;
      const travel = Math.max(0, stage.offsetHeight - window.innerHeight);
      const destY = Math.round(docTop + travel * targetP);

      if (activeLenis) {
        activeLenis.scrollTo(destY, { duration: 0.85 });
      } else {
        window.scrollTo({ top: destY, behavior: 'smooth' });
      }
    });
  });

  /* ========================================================================
     6. INTERRUPTIBLE ACCESSIBLE OVERLAY STATE MACHINE
     ======================================================================== */

  const openOverlays = new Set();

  function syncScrollLock() {
    const locked = openOverlays.size > 0;
    document.documentElement.classList.toggle('is-scroll-locked', locked);
    if (activeLenis) {
      if (locked) activeLenis.stop();
      else activeLenis.start();
    }
  }

  function createOverlayController({ rootEl, surfaceEl, exitFallbackMs, onAfterOpen }) {
    let state = 'closed'; // 'closed' | 'open' | 'closing'
    let opId = 0;
    let lastTrigger = null;
    let closeCleanup = null;
    let fallbackTimer = 0;

    function clearPendingClose() {
      if (closeCleanup) {
        closeCleanup();
        closeCleanup = null;
      }
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
    }

    function setTriggersExpanded(expanded) {
      const triggers = document.querySelectorAll(`[aria-controls="${rootEl.id}"]`);
      triggers.forEach((t) => t.setAttribute('aria-expanded', String(expanded)));
    }

    function open(triggerEl) {
      clearPendingClose();
      opId++;

      if (state === 'closed') {
        lastTrigger = triggerEl || document.activeElement;
      } else if (triggerEl) {
        lastTrigger = triggerEl;
      }

      state = 'open';
      openOverlays.add(rootEl.id);
      syncScrollLock();

      rootEl.hidden = false;
      rootEl.setAttribute('aria-hidden', 'false');
      rootEl.classList.remove('is-closing');

      // Synchronous reflow so CSS entrance transition always starts from rest state
      void surfaceEl.offsetWidth;
      rootEl.classList.add('is-open');
      setTriggersExpanded(true);

      const closeBtn = rootEl.querySelector('.overlay-close-btn');
      const focusTarget = closeBtn || surfaceEl;
      if (focusTarget && typeof focusTarget.focus === 'function') {
        focusTarget.focus({ preventScroll: true });
      }

      if (typeof onAfterOpen === 'function') {
        onAfterOpen();
      }
    }

    function close({ restoreFocus = true } = {}) {
      if (state === 'closed' || state === 'closing') return;
      clearPendingClose();
      const myOp = ++opId;
      state = 'closing';

      rootEl.classList.remove('is-open');
      rootEl.classList.add('is-closing');
      setTriggersExpanded(false);

      const finish = () => {
        if (myOp !== opId) return;
        clearPendingClose();
        state = 'closed';
        rootEl.classList.remove('is-closing');
        rootEl.setAttribute('aria-hidden', 'true');
        rootEl.hidden = true;
        openOverlays.delete(rootEl.id);
        syncScrollLock();

        if (restoreFocus && lastTrigger && lastTrigger.isConnected && typeof lastTrigger.focus === 'function') {
          lastTrigger.focus({ preventScroll: true });
        }
      };

      const onTransitionEnd = (ev) => {
        if (ev.target !== surfaceEl) return;
        if (ev.propertyName !== 'opacity' && ev.propertyName !== 'transform') return;
        finish();
      };

      surfaceEl.addEventListener('transitionend', onTransitionEnd);
      closeCleanup = () => surfaceEl.removeEventListener('transitionend', onTransitionEnd);

      // Guarded safety ceiling strictly AFTER declared exit transition duration (never cuts exit short!)
      fallbackTimer = window.setTimeout(finish, exitFallbackMs);
    }

    // Wire backdrop & close buttons inside this overlay
    rootEl.querySelectorAll('[data-close-overlay]').forEach((el) => {
      el.addEventListener('click', () => {
        if (state === 'open') close({ restoreFocus: true });
      });
    });

    // Basic Tab focus wrap inside open modal/drawer
    rootEl.addEventListener('keydown', (ev) => {
      if (state !== 'open') return;
      if (ev.key === 'Tab') {
        const focusables = Array.from(
          rootEl.querySelectorAll(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (ev.shiftKey && document.activeElement === first) {
          ev.preventDefault();
          last.focus();
        } else if (!ev.shiftKey && document.activeElement === last) {
          ev.preventDefault();
          first.focus();
        }
      }
    });

    return {
      open,
      close,
      isOpen: () => state === 'open',
      getLastTrigger: () => lastTrigger,
    };
  }

  /* ========================================================================
     7. TELEMETRY DETAIL SHEET (MEASURED COMMISSION CURVES)
     ======================================================================== */

  const sheetRoot = document.getElementById('study-sheet');
  const sheetSurface = sheetRoot ? sheetRoot.querySelector('.sheet-surface') : null;
  const sheetCanvas = document.getElementById('sheet-curve-canvas');
  const sheetSeasonBtns = Array.from(document.querySelectorAll('.sheet-season-btn'));

  let activeStudyId = 'kew';
  let activeStudySeason = 'summer';

  function traceSmoothSpline(ctx, points) {
    if (points.length === 0) return;
    ctx.moveTo(points[0].x, points[0].y);
    if (points.length === 1) return;
    if (points.length === 2) {
      ctx.lineTo(points[1].x, points[1].y);
      return;
    }
    const tension = 0.24;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) * tension;
      const cp1y = p1.y + (p2.y - p0.y) * tension;
      const cp2x = p2.x - (p3.x - p1.x) * tension;
      const cp2y = p2.y - (p3.y - p1.y) * tension;
      ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
    }
  }

  function drawStudySheetChart() {
    if (!sheetCanvas) return;
    const study = STUDIES[activeStudyId];
    if (!study) return;
    const data = study.curves[activeStudySeason] || study.curves.summer;

    const surface = setupHiDPICanvas(sheetCanvas);
    if (!surface) return;
    const { ctx, w, h } = surface;

    const padL = 46;
    const padR = 40;
    const padT = 22;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const hours = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(0, 0, w, h);

    // Axis unit headers
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#8F4716';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('W/m²', 2, 2);
    ctx.fillStyle = '#234F37';
    ctx.textAlign = 'right';
    ctx.fillText('°C', w - 4, 2);

    // Grid lines
    ctx.strokeStyle = 'rgba(23, 29, 24, 0.09)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = Math.round(padT + (plotH / 4) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    const xOf = (idx) => padL + (idx / (data.solar.length - 1)) * plotW;
    const ySolar = (v) => padT + plotH - (clamp(v, 0, 950) / 950) * plotH;
    const yTemp = (v) => padT + plotH - ((clamp(v, 12, 36) - 12) / 24) * plotH;

    const solarPts = data.solar.map((v, i) => ({ x: xOf(i), y: ySolar(v) }));
    const unshadedPts = data.unshaded.map((v, i) => ({ x: xOf(i), y: yTemp(v) }));
    const verrePts = data.verre.map((v, i) => ({ x: xOf(i), y: yTemp(v) }));

    // Smooth solar spline area fill
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, 'rgba(198, 125, 44, 0.20)');
    grad.addColorStop(1, 'rgba(198, 125, 44, 0.01)');
    ctx.beginPath();
    traceSmoothSpline(ctx, solarPts);
    ctx.lineTo(xOf(data.solar.length - 1), padT + plotH);
    ctx.lineTo(xOf(0), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Smooth solar spline stroke
    ctx.strokeStyle = '#C67D2C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    traceSmoothSpline(ctx, solarPts);
    ctx.stroke();

    // Smooth dashed unshaded baseline spline
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(23, 29, 24, 0.44)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    traceSmoothSpline(ctx, unshadedPts);
    ctx.stroke();
    ctx.restore();

    // Smooth measured Verre spline curve
    ctx.strokeStyle = '#234F37';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    traceSmoothSpline(ctx, verrePts);
    ctx.stroke();

    // Measured interval nodes on Verre spline
    verrePts.forEach((pt) => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#234F37';
      ctx.fill();
      ctx.strokeStyle = '#FCFBF8';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Axis ticks
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = '#515E53';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('950', padL - 6, padT + 2);
    ctx.fillText('475', padL - 6, padT + plotH * 0.5);
    ctx.fillText('0', padL - 6, padT + plotH);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#234F37';
    ctx.fillText('36°', w - padR + 6, padT + 2);
    ctx.fillText('24°', w - padR + 6, padT + plotH * 0.5);
    ctx.fillText('12°', w - padR + 6, padT + plotH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#515E53';
    [0, 2, 4, 6, 8].forEach((idx) => {
      ctx.fillText(hours[idx], xOf(idx), padT + plotH + 8);
    });
  }

  function populateStudySheet(studyId) {
    const study = STUDIES[studyId];
    if (!study) return;
    activeStudyId = studyId;
    document.getElementById('sheet-eyebrow').textContent = study.eyebrow;
    document.getElementById('sheet-title').textContent = study.title;
    document.getElementById('sheet-summary').textContent = study.summary;
    document.getElementById('sheet-spec-glazing').textContent = study.glazing;
    document.getElementById('sheet-spec-shave').textContent = study.shave;
    document.getElementById('sheet-spec-mass').textContent = study.mass;
    document.getElementById('sheet-footnote').textContent = study.footnote;
    drawStudySheetChart();
  }

  const sheetController =
    sheetRoot && sheetSurface
      ? createOverlayController({
          rootEl: sheetRoot,
          surfaceEl: sheetSurface,
          exitFallbackMs: 320,
          onAfterOpen: () => {
            // Re-measure canvas once sheet layout is active
            requestAnimationFrame(drawStudySheetChart);
          },
        })
      : null;

  document.querySelectorAll('.ledger-row-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const studyId = btn.dataset.study;
      if (!studyId || !sheetController) return;
      populateStudySheet(studyId);
      sheetController.open(btn);
    });
  });

  sheetSeasonBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const season = btn.dataset.sheetSeason;
      if (!season) return;
      activeStudySeason = season;
      sheetSeasonBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      drawStudySheetChart();
    });
  });

  /* ========================================================================
     8. SITE STUDY SLIDE-OVER DRAWER + REAL FORM VALIDATION & DIRTY STATE
     ======================================================================== */

  const drawerRoot = document.getElementById('site-study-drawer');
  const drawerSurface = drawerRoot ? drawerRoot.querySelector('.drawer-surface') : null;
  const studyForm = document.getElementById('site-study-form');
  const dirtyStatusEl = document.getElementById('drawer-dirty-status');
  const confirmationEl = document.getElementById('form-confirmation');
  const confirmationTextEl = document.getElementById('form-confirmation-text');
  const resetStudyBtn = document.getElementById('reset-study-btn');

  const drawerController =
    drawerRoot && drawerSurface
      ? createOverlayController({
          rootEl: drawerRoot,
          surfaceEl: drawerSurface,
          exitFallbackMs: 340,
        })
      : null;

  document.querySelectorAll('[data-open-study]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (drawerController) drawerController.open(btn);
    });
  });

  const sheetToStudyBtn = document.getElementById('sheet-to-study-btn');
  if (sheetToStudyBtn && sheetController && drawerController) {
    sheetToStudyBtn.addEventListener('click', () => {
      const study = STUDIES[activeStudyId];
      const origTrigger = sheetController.getLastTrigger();
      if (study) {
        const locInput = document.getElementById('field-location');
        const typoSelect = document.getElementById('field-typology');
        const notesInput = document.getElementById('field-notes');
        if (locInput && !locInput.value) locInput.value = study.location;
        if (typoSelect) typoSelect.value = study.typology;
        if (notesInput && !notesInput.value) {
          notesInput.value = `Reference envelope benchmark: ${study.title} (${study.glazing}).`;
        }
        updateDirtyState();
      }
      sheetController.close({ restoreFocus: false });
      drawerController.open(origTrigger);
    });
  }

  // Global Escape handler (closes top-most open overlay)
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (drawerController && drawerController.isOpen()) {
      ev.preventDefault();
      drawerController.close({ restoreFocus: true });
    } else if (sheetController && sheetController.isOpen()) {
      ev.preventDefault();
      sheetController.close({ restoreFocus: true });
    }
  });

  const validators = {
    practice(val) {
      const v = val.trim();
      if (!v) return 'Enter your architectural practice or studio name.';
      if (v.length < 2) return 'Practice name must be at least 2 characters.';
      return '';
    },
    email(val) {
      const v = val.trim();
      if (!v) return 'Enter a studio email so we can deliver the heliodon report.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        return 'Enter a valid email address (e.g. studio@practice.arch).';
      }
      return '';
    },
    location(val) {
      const v = val.trim();
      if (!v) return 'Specify a site city or latitude coordinate.';
      if (v.length < 2) return 'Provide a recognizable city or coordinate.';
      return '';
    },
  };

  function validateField(input) {
    const fn = validators[input.name];
    if (!fn) return true;
    const msg = fn(input.value);
    const errEl = document.getElementById(`err-${input.name}`);
    if (errEl) errEl.textContent = msg;
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    return !msg;
  }

  function updateDirtyState() {
    if (!studyForm || !dirtyStatusEl) return;
    const inputs = Array.from(studyForm.querySelectorAll('input, textarea'));
    const filledCount = inputs.filter((el) => el.value.trim().length > 0).length;
    dirtyStatusEl.classList.remove('is-dirty', 'is-submitted');
    if (filledCount === 0) {
      dirtyStatusEl.textContent = '';
      dirtyStatusEl.hidden = true;
    } else {
      dirtyStatusEl.hidden = false;
      dirtyStatusEl.classList.add('is-dirty');
      dirtyStatusEl.textContent = `UNSAVED BRIEF · ${filledCount} FIELD${filledCount > 1 ? 'S' : ''} MODIFIED`;
    }
  }

  if (studyForm) {
    const formFields = Array.from(studyForm.querySelectorAll('input, textarea, select'));
    formFields.forEach((field) => {
      field.addEventListener('blur', () => {
        if (validators[field.name]) validateField(field);
      });
      field.addEventListener('input', () => {
        if (confirmationEl) confirmationEl.hidden = true;
        if (field.getAttribute('aria-invalid') === 'true') {
          validateField(field);
        }
        updateDirtyState();
      });
    });

    studyForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      let allValid = true;
      let firstInvalid = null;
      ['practice', 'email', 'location'].forEach((name) => {
        const el = studyForm.elements.namedItem(name);
        if (el && !validateField(el)) {
          allValid = false;
          if (!firstInvalid) firstInvalid = el;
        }
      });

      if (!allValid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const practice = studyForm.elements.namedItem('practice').value.trim();
      const location = studyForm.elements.namedItem('location').value.trim();

      if (confirmationEl && confirmationTextEl) {
        confirmationTextEl.textContent = `Heliodon study queued for ${practice} (${location}). Expect your calibrated annual glazing model within five business days.`;
        confirmationEl.hidden = false;
      }
      if (dirtyStatusEl) {
        dirtyStatusEl.hidden = false;
        dirtyStatusEl.classList.remove('is-dirty');
        dirtyStatusEl.classList.add('is-submitted');
        dirtyStatusEl.textContent = 'BRIEF QUEUED · CALIBRATION SCHEDULED';
      }
    });

    if (resetStudyBtn) {
      resetStudyBtn.addEventListener('click', () => {
        studyForm.reset();
        ['practice', 'email', 'location'].forEach((name) => {
          const el = studyForm.elements.namedItem(name);
          const errEl = document.getElementById(`err-${name}`);
          if (el) el.removeAttribute('aria-invalid');
          if (errEl) errEl.textContent = '';
        });
        if (confirmationEl) confirmationEl.hidden = true;
        updateDirtyState();
      });
    }
  }

  /* ========================================================================
     9. INITIALIZE & RESIZE HANDLERS
     ======================================================================== */

  function redrawAllCanvases() {
    if (atmosphereShader) atmosphereShader.resize();
    drawHeroChart();
    drawEnvelopeCrossSection(currentOneTakeProgress);
    if (sheetController && sheetController.isOpen()) {
      drawStudySheetChart();
    }
  }

  updateHeroSimulation();
  initScrollChoreography();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(redrawAllCanvases);
  }

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      redrawAllCanvases();
      if (typeof window.ScrollTrigger !== 'undefined') {
        window.ScrollTrigger.refresh();
      }
    });
  });
})();
