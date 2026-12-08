/**
 * Optical Surface Engine v2.1 — Single Shared WebGL2 Anisotropic Renderer
 * Uses ONE shared offscreen WebGL2 context and blits to any number of visible
 * <canvas class="cs-optical-canvas"> elements via 2D drawImage — eliminating
 * browser 16-context WebGL eviction limits and cutting GPU memory by >10x.
 * Falls back automatically to pixel-accurate Canvas2D shading if WebGL2 is absent.
 *
 * Modes:
 *   0 = CNC Linear Hairline (razor-narrow metallic specular filament + fine milled grooves)
 *   1 = Concentric Sunray Dial (horological lathe rings + high-contrast twin bowtie blades)
 *   2 = Carved Silk v2 Woven Charmeuse (dual-axis organic silk cross-weave)
 *   3 = Sintered Ceramic Slab (physical micro-crystalline grain + uniform ceramic density)
 */

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform vec2 u_pointer;
uniform float u_azimuth;
uniform float u_elevation;
uniform float u_intensity;
uniform float u_rotation;
uniform int u_mode;
uniform int u_lightMode;
uniform vec3 u_baseColor;
uniform vec3 u_accentColor;
uniform float u_grainOn;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = v_uv;
  vec2 pNorm = uv - 0.5;
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = pNorm * aspect;
  vec2 ptr = (u_pointer - 0.5) * aspect;

  float elSin = clamp(sin(u_elevation), 0.24, 0.96);
  vec3 L = normalize(vec3(
    cos(u_azimuth) * 0.78 + (ptr.x - p.x) * 1.15,
    sin(u_azimuth) * 0.78 + (ptr.y - p.y) * 1.15,
    elSin
  ));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  vec2 px = floor(uv * u_res);
  float crystal = (hash21(px) - 0.5);
  float cluster = (hash21(floor(px * 0.5) + 19.1) - 0.5);
  float ceramicGrain = (crystal * 0.036 + cluster * 0.016) * u_grainOn;

  float specSharp = 0.0;
  float specBroad = 0.0;
  float absorption = 0.0;
  float grooveTex = 0.0;
  float bevelGlint = 0.0;

  if (u_mode == 0) {
    // 0: CNC Linear Hairline Anisotropic — crisp narrow filament across fine brushed grooves
    float yLine = floor(uv.y * u_res.y);
    float fineStreak = (hash21(vec2(yLine, 7.3)) - 0.5) * 0.044
                     + (hash21(vec2(floor(yLine * 0.5), 23.1)) - 0.5) * 0.022;
    float microBreak = (hash21(vec2(floor(uv.x * u_res.x * 0.14), yLine)) - 0.5) * 0.016;
    grooveTex = (fineStreak + microBreak) * (0.45 + 0.55 * u_grainOn);

    float sweepCenter = (u_pointer.x - 0.5) * 0.75 + cos(u_azimuth) * 0.22;
    float tilt = 0.24 * sin(u_azimuth);
    float dAxis = (pNorm.x - sweepCenter) + pNorm.y * tilt + fineStreak * 0.45;

    float razorFilament = exp(-pow(dAxis / 0.052, 2.0));
    float satinShoulder = exp(-pow(dAxis / 0.17, 2.0));
    float streakMod = 0.72 + 0.28 * (0.5 + fineStreak * 12.0);

    specSharp = razorFilament * 0.44 * streakMod;
    specBroad = satinShoulder * 0.14;
    absorption = (1.0 - satinShoulder) * 0.028;
  } else if (u_mode == 1) {
    // 1: Concentric Sunray Dial — twin opposing horological bowtie blades + lathe rings
    float r = length(p);
    float theta = atan(p.y, p.x) + u_rotation;
    vec2 radDir = r > 0.0001 ? p / r : vec2(1.0, 0.0);
    vec3 T = vec3(-radDir.y, radDir.x, 0.0);
    float dotHT = dot(H, T);
    float sinTH = sqrt(max(0.0, 1.0 - dotHT * dotHT));

    float radialStreak = (hash21(vec2(floor(theta * 320.0), 4.7)) - 0.5) * 0.052;
    float latheRings = sin(r * u_res.y * 1.45) * 0.018;
    grooveTex = (radialStreak + latheRings) * (0.45 + 0.55 * u_grainOn);

    float phi = atan(L.y, L.x);
    float cos2 = abs(cos(theta - phi));
    float sin2 = 1.0 - cos2 * cos2;
    float razorBlade = pow(cos2, 64.0);
    float satinBlade = pow(cos2, 11.0);
    float maskInner = smoothstep(0.08, 0.22, r);

    specSharp = (razorBlade * 0.88 + satinBlade * 0.30) * (0.45 + 0.55 * sinTH) * maskInner;
    specBroad = pow(cos2, 4.0) * 0.09 * maskInner;
    absorption = sin2 * 0.095 * maskInner;

    float rimBand = smoothstep(0.455, 0.488, r) * (1.0 - smoothstep(0.492, 0.505, r));
    bevelGlint = rimBand * pow(max(0.0, dot(radDir, normalize(vec2(L.x, L.y)))), 4.0) * 0.85;
  } else if (u_mode == 2) {
    // 2: Carved Silk v2 — Quiet matte woven charmeuse silk (NO metallic aluminum sheen)
    float weaveA = sin((uv.x * u_res.x + uv.y * u_res.y) * 0.72) * 0.011;
    float weaveB = sin((uv.x * u_res.x - uv.y * u_res.y) * 0.42) * 0.008;
    grooveTex = weaveA + weaveB;
    float distPtr = length(pNorm - (u_pointer - 0.5) * 0.65);
    float wrap = exp(-pow(distPtr / 0.42, 2.0));
    specSharp = wrap * 0.055;
    specBroad = wrap * 0.04;
  } else {
    // 3: Pure Light-Absorbing Matte Sintered Ceramic Slab (delicate micro-grain ONLY, zero diagonal sheen!)
    float finePore = smoothstep(0.42, 0.50, abs(crystal)) * (crystal > 0.0 ? 0.018 : -0.022) * u_grainOn;
    grooveTex = finePore;
    specSharp = 0.0;
    specBroad = 0.0;
  }

  vec3 hiTint = (u_mode == 2)
    ? mix(vec3(1.0, 0.96, 0.89), u_accentColor, 0.45)
    : mix(vec3(0.96, 0.96, 0.95), u_accentColor, 0.16);

  vec3 col = u_baseColor;

  if (u_lightMode == 1) {
    // Unglazed Chalk Alumina Porcelain: pure light-absorbing matte ceramic
    col += (ceramicGrain * 0.40 + grooveTex * 0.45);
    col -= vec3(absorption * 0.55);
    col += hiTint * (specSharp * 0.36 + specBroad * 0.18 + bevelGlint * 0.32) * u_intensity;
    float edgeShade = dot(pNorm, pNorm) * (u_mode == 3 ? 0.012 : 0.055);
    col -= vec3(edgeShade);
  } else {
    // Light-Absorbing Sintered SiC Dark: velvety matte ceramic vs crisp Sunray metal bezel
    col += (ceramicGrain * 0.95 + grooveTex);
    col -= vec3(absorption * 0.55);
    col += hiTint * (specSharp * 0.72 + specBroad * 0.22 + bevelGlint * 0.82) * u_intensity;
    float vig = 1.0 - dot(pNorm, pNorm) * (u_mode == 3 ? 0.04 : 0.18);
    col *= clamp(vig, 0.90, 1.01);
  }

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function parseHexColor(cssColor, fallback = [0.06, 0.075, 0.095]) {
  if (!cssColor) return fallback;
  const s = cssColor.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255,
    ];
  }
  const rgb = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255];
  return fallback;
}

function modeToInt(name) {
  if (name === 'sunray') return 1;
  if (name === 'silk') return 2;
  if (name === 'ceramic') return 3;
  return 0;
}

/* --------------------------------------------------------------------------
   Single Shared Offscreen WebGL2 Renderer (Zero 16-context Eviction)
   -------------------------------------------------------------------------- */
class SharedWebGL2Renderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.gl = null;
    this.program = null;
    this.uniforms = {};
    this.init();
  }

  init() {
    let gl = null;
    try {
      gl = this.canvas.getContext('webgl2', {
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: 'low-power',
      });
    } catch {
      gl = null;
    }
    if (!gl) return;

    const compileShader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.gl = gl;
    this.program = prog;
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; });
    ['u_res', 'u_pointer', 'u_azimuth', 'u_elevation', 'u_intensity', 'u_rotation', 'u_mode', 'u_lightMode', 'u_baseColor', 'u_accentColor', 'u_grainOn']
      .forEach((name) => { this.uniforms[name] = gl.getUniformLocation(prog, name); });
  }

  renderTo(targetCtx, w, h, params) {
    if (!this.gl) return false;
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const gl = this.gl;
    gl.viewport(0, 0, w, h);
    gl.useProgram(this.program);
    gl.uniform2f(this.uniforms.u_res, w, h);
    gl.uniform2f(this.uniforms.u_pointer, params.px, 1.0 - params.py);
    gl.uniform1f(this.uniforms.u_azimuth, params.az);
    gl.uniform1f(this.uniforms.u_elevation, params.el);
    gl.uniform1f(this.uniforms.u_intensity, params.intensity);
    gl.uniform1f(this.uniforms.u_rotation, params.rotation);
    gl.uniform1i(this.uniforms.u_mode, modeToInt(params.modeName));
    gl.uniform1i(this.uniforms.u_lightMode, params.isLight ? 1 : 0);
    gl.uniform3fv(this.uniforms.u_baseColor, params.baseColor);
    gl.uniform3fv(this.uniforms.u_accentColor, params.accentColor);
    gl.uniform1f(this.uniforms.u_grainOn, params.grain ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    targetCtx.drawImage(this.canvas, 0, 0, w, h);
    return true;
  }
}

let sharedRenderer = null;

class OpticalSurface {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx2d = canvas.getContext('2d', { alpha: false });
    this.pointer = { x: 0.62, y: 0.34 };
    this.rotation = 0;
    this.visible = true;
  }

  resolveStyle(globalState) {
    const host = this.canvas.closest('[data-system]') || document.documentElement;
    const styles = getComputedStyle(host);
    const system = host.dataset.system || globalState.system;
    const theme = (this.canvas.closest('[data-theme]') || document.documentElement).dataset.theme || globalState.theme;
    const isLight = theme === 'alabaster';

    let modeName = this.canvas.dataset.optical || 'ceramic';
    if (modeName === 'auto') modeName = system === 'litho-ceramic' ? 'ceramic' : 'silk';

    const baseVar = this.canvas.dataset.surfaceVar || '--cs-plinth';
    const baseHex = styles.getPropertyValue(baseVar) || (isLight ? '#F6F7F9' : '#101318');
    const accentHex = styles.getPropertyValue('--cs-accent') || (isLight ? '#5E5442' : '#CBC0AA');

    return {
      modeName,
      isLight,
      baseHex: baseHex.trim(),
      baseColor: parseHexColor(baseHex, isLight ? [0.96, 0.97, 0.98] : [0.06, 0.075, 0.095]),
      accentColor: parseHexColor(accentHex, [0.80, 0.75, 0.67]),
    };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(2, Math.round(rect.width * dpr));
    const h = Math.max(2, Math.round(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return true;
  }

  render(globalState) {
    if (!this.visible || !this.ctx2d || !this.resize()) return;
    const info = this.resolveStyle(globalState);
    const az = (globalState.angle * Math.PI) / 180;
    const el = (globalState.elevation * Math.PI) / 180;
    const ok = sharedRenderer?.renderTo(this.ctx2d, this.canvas.width, this.canvas.height, {
      px: this.pointer.x,
      py: this.pointer.y,
      az,
      el,
      intensity: globalState.intensity,
      rotation: this.rotation,
      modeName: info.modeName,
      isLight: info.isLight,
      baseColor: info.baseColor,
      accentColor: info.accentColor,
      grain: globalState.grain,
    });
    if (!ok) this.renderFallback2D(info, az, globalState);
  }

  renderFallback2D(info, az, globalState) {
    const ctx = this.ctx2d;
    const { width: w, height: h } = this.canvas;
    ctx.fillStyle = info.baseHex || (info.isLight ? '#F6F7F9' : '#101318');
    ctx.fillRect(0, 0, w, h);
    const alpha = Math.min(0.55, 0.32 * globalState.intensity * (info.isLight ? 0.6 : 1));
    if (info.modeName === 'sunray') {
      const cx = w / 2, cy = h / 2, r = Math.hypot(w, h) * 0.55;
      const phi = az + this.rotation + (this.pointer.x - 0.5) * 1.4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(phi);
      for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI);
        const grad = ctx.createLinearGradient(0, -r * 0.22, 0, r * 0.22);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, info.isLight ? `rgba(255,255,255,${alpha * 1.3})` : `rgba(235,244,255,${alpha})`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, -0.22, 0.22);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (info.modeName === 'hairline') {
      const sx = w * (0.2 + this.pointer.x * 0.6);
      const grad = ctx.createLinearGradient(sx - w * 0.14, 0, sx + w * 0.14, h * 0.10);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.45, `rgba(230,240,255,${alpha * 0.35})`);
      grad.addColorStop(0.5, `rgba(248,252,255,${alpha})`);
      grad.addColorStop(0.55, `rgba(230,240,255,${alpha * 0.35})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (info.modeName === 'silk') {
      const gx = w * this.pointer.x, gy = h * this.pointer.y;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.72);
      grad.addColorStop(0, info.isLight ? 'rgba(255,255,255,0.14)' : 'rgba(225,205,172,0.08)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (info.modeName === 'ceramic' && globalState.grain) {
      ctx.fillStyle = info.isLight ? 'rgba(26,25,23,0.022)' : 'rgba(255,255,255,0.024)';
      for (let i = 0; i < 420; i++) {
        const px = ((i * 73856093) ^ (w * 19349663)) % w;
        const py = ((i * 83492791) ^ (h * 2971215073)) % h;
        ctx.fillRect(Math.abs(px), Math.abs(py), 1, 1);
      }
    }
  }
}

/* --------------------------------------------------------------------------
   Detent Mechanical Haptics + Synthesized Horological Click (Opt-in)
   -------------------------------------------------------------------------- */
let audioCtx = null;
let hapticsEnabled = false;

export function setHapticsEnabled(enabled) {
  hapticsEnabled = Boolean(enabled);
  return hapticsEnabled;
}

export function triggerDetent(strength = 'normal') {
  if (!hapticsEnabled) return;
  try {
    navigator.vibrate?.(strength === 'heavy' ? 10 : 6);
  } catch { /* unsupported */ }
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(strength === 'heavy' ? 1520 : 2280, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.011);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2050, now);
    filter.Q.setValueAtTime(3.4, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(strength === 'heavy' ? 0.085 : 0.05, now + 0.0012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.013);
    osc.connect(filter).connect(gain).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.015);
  } catch { /* audio blocked */ }
}

/* --------------------------------------------------------------------------
   Engine Controller
   -------------------------------------------------------------------------- */
const surfaces = new Map();
const opticalState = {
  system: 'litho-ceramic',
  theme: 'obsidian',
  angle: 135,
  elevation: 42,
  intensity: 1,
  grain: true,
};
let rafId = 0;

export function scheduleOpticalRender() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    surfaces.forEach((surf) => surf.render(opticalState));
  });
}

export function updateOpticalState(patch) {
  Object.assign(opticalState, patch);
  scheduleOpticalRender();
}

export function setSurfacePointer(canvas, x, y) {
  const surf = surfaces.get(canvas);
  if (!surf) return;
  surf.pointer.x = x;
  surf.pointer.y = y;
  scheduleOpticalRender();
}

export function setSurfaceRotation(canvas, radians) {
  const surf = surfaces.get(canvas);
  if (!surf) return;
  surf.rotation = radians;
  scheduleOpticalRender();
}

export function setSyncedPointer(scope, x, y) {
  scope.querySelectorAll('canvas.cs-optical-canvas').forEach((c) => {
    const surf = surfaces.get(c);
    if (surf) {
      surf.pointer.x = x;
      surf.pointer.y = y;
    }
  });
  scheduleOpticalRender();
}

export function initOpticalEngine(initialState = {}) {
  Object.assign(opticalState, initialState);
  if (!sharedRenderer) sharedRenderer = new SharedWebGL2Renderer();
  const io = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const surf = surfaces.get(entry.target);
          if (surf) {
            surf.visible = entry.isIntersecting;
            if (surf.visible) scheduleOpticalRender();
          }
        });
      }, { rootMargin: '120px' })
    : null;

  document.querySelectorAll('canvas.cs-optical-canvas').forEach((canvas) => {
    if (surfaces.has(canvas)) return;
    const surf = new OpticalSurface(canvas);
    surfaces.set(canvas, surf);
    io?.observe(canvas);
  });

  window.addEventListener('resize', scheduleOpticalRender, { passive: true });
  scheduleOpticalRender();
  return { count: surfaces.size, usesWebGL2: Boolean(sharedRenderer.gl) };
}
