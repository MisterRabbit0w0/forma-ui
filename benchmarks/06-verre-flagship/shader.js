/**
 * Verre — Real-Time WebGL2 Optical Daylight Refraction & Conservatory Caustic Shader
 *
 * Physically inspired sunlit European glass-vault refraction veil:
 * - Multi-octave domain-warped ribbed glass caustic interference
 * - Sun-hour reactive beam angle (06:00 east low -> 13:00 zenith -> 20:00 west amber)
 * - Regime reactive daylight intensity & color temperature (Summer / Equinox / Winter)
 * - Left-zone editorial air mask so typography on the left 43% stays serene and legible
 * - Automatic graceful Canvas 2D optical fallback if WebGL2 is unavailable
 * - Respects prefers-reduced-motion: reduce (renders crisp static frame, pauses drift)
 */

(function initVerreAtmosphereModule(global) {
  'use strict';

  const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

const vec2 POSITIONS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

out vec2 v_uv;

void main() {
  vec2 pos = POSITIONS[gl_VertexID];
  v_uv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

  const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2  u_resolution;
uniform float u_time;
uniform float u_sunHour;    // 0.0 (06:00) .. 1.0 (20:00)
uniform float u_warmth;     // 0.0 (cool morning) .. 1.0 (golden afternoon)
uniform float u_intensity;  // 0.55 .. 1.05
uniform float u_scroll;     // 0.0 .. 1.0 hero scroll phase

// Smooth 2D value noise for organic glass refraction shimmer
float hash21(vec2 p) {
  p = fract(p * vec2(127.34, 231.71));
  p += dot(p, p + 41.32);
  return fract(p.x * p.y);
}

float noise2d(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * noise2d(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    amp *= 0.5;
  }
  return value;
}

// Ribbed Victorian conservatory glass caustic filaments
float glassCaustics(vec2 uv, float t, float angle) {
  float cs = cos(angle);
  float sn = sin(angle);
  mat2 beamRot = mat2(cs, -sn, sn, cs);

  vec2 p = beamRot * (uv - vec2(0.65, 0.25));

  // Curved arched mullion ribs modulating sunlight shafts
  float ribFreq = 11.5;
  float ribPhase = p.x * ribFreq + sin(p.y * 2.2 + t * 0.22) * 0.65;
  float shafts = pow(0.5 + 0.5 * cos(ribPhase), 3.4);

  // Subtle domain-warped optical caustic interference
  vec2 warp = vec2(
    fbm(p * 3.1 + vec2(t * 0.11, -t * 0.08)),
    fbm(p * 3.1 + vec2(-t * 0.09, t * 0.13) + vec2(4.2, 1.9))
  );
  float causticWave = sin((p.x * 6.4 + warp.x * 2.6) + cos(p.y * 4.8 + warp.y * 2.4 - t * 0.25));
  float causticFilament = pow(1.0 - abs(causticWave), 4.2);

  // Broad sunlit bloom through the arched glass vault
  float vaultArch = exp(-pow((uv.x - 0.72) * 2.1, 2.0) - pow((uv.y - 0.78) * 1.9, 2.0));

  return (shafts * 0.42 + causticFilament * 0.48 + vaultArch * 0.36);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 centered = vec2((uv.x - 0.5) * aspect + 0.5, uv.y);

  // Sun angle tilts smoothly across the day: low east -> zenith -> low west
  float sunAngle = mix(-0.78, 0.68, clamp(u_sunHour, 0.0, 1.0));
  float t = u_time;

  vec2 scrollUv = centered + vec2(0.0, u_scroll * 0.12);
  float cPrimary = glassCaustics(scrollUv, t, sunAngle);
  float cSecondary = glassCaustics(scrollUv * 1.18 + vec2(0.08, -0.05), t * 0.72 + 3.1, sunAngle + 0.14);

  float caustic = cPrimary * 0.68 + cSecondary * 0.32;

  // Keep left editorial typography air-zone serene, focus light across right glass conservatory arches
  float rightMask = smoothstep(0.18, 0.56, uv.x);
  float verticalMask = smoothstep(0.02, 0.28, uv.y) * smoothstep(1.0, 0.62, uv.y * 0.96);
  float archMask = rightMask * (0.35 + 0.65 * verticalMask);

  // Sunlit glass color temperature shifting with solar hour
  vec3 dawnTint   = vec3(0.89, 0.95, 0.91); // cool morning conservatory mist
  vec3 zenithTint = vec3(1.00, 0.96, 0.84); // crisp midday sunlit glass
  vec3 duskTint   = vec3(0.96, 0.72, 0.38); // warm golden-hour amber refraction

  float middayBell = sin(clamp(u_sunHour, 0.0, 1.0) * 3.14159265);
  vec3 lightColor = mix(dawnTint, zenithTint, smoothstep(0.0, 0.48, u_sunHour));
  lightColor = mix(lightColor, duskTint, smoothstep(0.52, 1.0, u_sunHour) * (0.68 + 0.32 * u_warmth));

  // Subtle botanical bounce tint near lower glass vault
  vec3 sageBounce = vec3(0.79, 0.90, 0.80);
  lightColor = mix(sageBounce, lightColor, smoothstep(0.08, 0.50, uv.y));

  // Gentle restrained alpha so photography & live workbench remain crisp and calm
  float solarCurve = 0.65 + 0.35 * middayBell;
  float alpha = clamp(caustic * archMask * u_intensity * solarCurve * 0.28, 0.0, 0.28);

  // Subtle warm sun-disk atmospheric veil in upper right glass vault
  vec2 sunPos = vec2(mix(0.56, 0.88, u_sunHour), mix(0.62, 0.88, middayBell));
  float sunHalo = exp(-dot(uv - sunPos, uv - sunPos) * 5.2) * rightMask * 0.14 * u_intensity;

  vec3 finalRgb = lightColor;
  float finalAlpha = clamp(alpha + sunHalo, 0.0, 0.36);

  outColor = vec4(finalRgb * finalAlpha, finalAlpha);
}
`;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function createVerreAtmosphereShader(canvas) {
    const state = {
      hour: 13.5,
      regime: 'summer',
      scroll: 0,
      sunNorm: (13.5 - 6) / 14,
      warmth: 0.48,
      intensity: 0.96,
      reducedMotion: global.matchMedia('(prefers-reduced-motion: reduce)').matches,
      visible: true,
      paused: false,
      backend: 'none',
      compiled: false,
      frameCount: 0,
      rafId: 0,
      startTime: performance.now(),
      lastTimeSec: 0,
    };

    if (!canvas) {
      return {
        getStatus: () => ({ ...state }),
        setSolarState: () => {},
        resize: () => {},
        pause: () => {},
        resume: () => {},
      };
    }

    const regimeIntensity = {
      summer: 1.0,
      equinox: 0.80,
      winter: 0.60,
    };

    let gl = null;
    let program = null;
    let vao = null;
    let uniforms = null;
    let ctx2d = null;

    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'low-power',
      });
    } catch {
      gl = null;
    }

    if (gl) {
      program = createProgram(gl, VERTEX_SHADER_SRC, FRAGMENT_SHADER_SRC);
      if (program) {
        vao = gl.createVertexArray();
        uniforms = {
          resolution: gl.getUniformLocation(program, 'u_resolution'),
          time: gl.getUniformLocation(program, 'u_time'),
          sunHour: gl.getUniformLocation(program, 'u_sunHour'),
          warmth: gl.getUniformLocation(program, 'u_warmth'),
          intensity: gl.getUniformLocation(program, 'u_intensity'),
          scroll: gl.getUniformLocation(program, 'u_scroll'),
        };
        state.backend = 'webgl2';
        state.compiled = true;
      } else {
        gl = null;
      }
    }

    if (!gl) {
      ctx2d = canvas.getContext('2d');
      state.backend = ctx2d ? 'canvas2d' : 'css';
      state.compiled = Boolean(ctx2d);
    }

    function computeSolarUniforms() {
      const norm = Math.max(0, Math.min(1, (state.hour - 6) / 14));
      state.sunNorm = norm;
      // Dawn is cool mist (0.15), afternoon swings golden warm (1.0)
      state.warmth = Math.max(0.1, Math.min(1.0, 0.15 + Math.pow(norm, 1.45) * 0.85));
      state.intensity = regimeIntensity[state.regime] || 0.9;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 1.75);
      const w = Math.max(2, Math.round(rect.width * dpr));
      const h = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      renderFrame(state.lastTimeSec);
    }

    function renderCanvas2DFallback(tSec) {
      if (!ctx2d) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      const angle = (-0.52 + state.sunNorm * 1.04) + Math.sin(tSec * 0.18) * 0.03;
      const warm = state.warmth;
      const r = Math.round(244 + 11 * warm);
      const g = Math.round(246 - 24 * warm);
      const b = Math.round(236 - 68 * warm);

      ctx2d.save();
      ctx2d.translate(w * 0.72, h * 0.24);
      ctx2d.rotate(angle);
      for (let i = -3; i <= 3; i++) {
        const bx = i * w * 0.085;
        const grad = ctx2d.createLinearGradient(bx, -h * 0.35, bx + w * 0.06, h * 0.9);
        const a = 0.085 * state.intensity * (1 - Math.abs(i) * 0.16);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0)`);
        grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(bx, -h * 0.35, w * 0.055, h * 1.35);
      }
      ctx2d.restore();
      state.frameCount++;
    }

    function renderFrame(tSec) {
      state.lastTimeSec = tSec;
      if (gl && program) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
        gl.uniform1f(uniforms.time, tSec);
        gl.uniform1f(uniforms.sunHour, state.sunNorm);
        gl.uniform1f(uniforms.warmth, state.warmth);
        gl.uniform1f(uniforms.intensity, state.intensity);
        gl.uniform1f(uniforms.scroll, state.scroll);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
        state.frameCount++;
      } else if (ctx2d) {
        renderCanvas2DFallback(tSec);
      }
    }

    function loop(now) {
      if (state.paused || state.reducedMotion || !state.visible) {
        state.rafId = 0;
        return;
      }
      const elapsedSec = (now - state.startTime) * 0.001;
      renderFrame(elapsedSec);
      state.rafId = global.requestAnimationFrame(loop);
    }

    function startLoopIfAllowed() {
      if (state.reducedMotion || state.paused || !state.visible) {
        if (state.rafId) {
          global.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        return;
      }
      if (!state.rafId) {
        state.rafId = global.requestAnimationFrame(loop);
      }
    }

    function setSolarState(next) {
      if (!next) return;
      if (typeof next.hour === 'number' && Number.isFinite(next.hour)) {
        state.hour = next.hour;
      }
      if (typeof next.regime === 'string' && regimeIntensity[next.regime]) {
        state.regime = next.regime;
      }
      if (typeof next.scroll === 'number' && Number.isFinite(next.scroll)) {
        state.scroll = next.scroll;
      }
      computeSolarUniforms();
      // Always render immediately so scrubbed solar changes reflect even under reduced motion
      renderFrame(state.lastTimeSec);
    }

    // Listen for live prefers-reduced-motion changes
    const rmQuery = global.matchMedia('(prefers-reduced-motion: reduce)');
    const onRmChange = (ev) => {
      state.reducedMotion = ev.matches;
      if (state.reducedMotion) {
        if (state.rafId) {
          global.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
        renderFrame(1.4);
      } else {
        startLoopIfAllowed();
      }
    };
    if (typeof rmQuery.addEventListener === 'function') {
      rmQuery.addEventListener('change', onRmChange);
    }

    // Pause GPU loop cleanly when hero is scrolled out of view
    if (typeof global.IntersectionObserver === 'function') {
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          state.visible = Boolean(entry && entry.isIntersecting);
          if (state.visible) startLoopIfAllowed();
          else if (state.rafId) {
            global.cancelAnimationFrame(state.rafId);
            state.rafId = 0;
          }
        },
        { threshold: 0.01 }
      );
      io.observe(canvas);
    }

    computeSolarUniforms();
    resize();
    // Synchronous initial optical render (1.4s optical phase) so first paint & reduced-motion are vivid
    renderFrame(1.4);
    startLoopIfAllowed();

    const api = {
      setSolarState,
      resize,
      pause() {
        state.paused = true;
        if (state.rafId) {
          global.cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
      },
      resume() {
        state.paused = false;
        startLoopIfAllowed();
      },
      getStatus() {
        return {
          backend: state.backend,
          compiled: state.compiled,
          frameCount: state.frameCount,
          reducedMotion: state.reducedMotion,
          hour: state.hour,
          regime: state.regime,
        };
      },
    };

    global.__verreShader = api;
    return api;
  }

  global.createVerreAtmosphereShader = createVerreAtmosphereShader;
})(window);
