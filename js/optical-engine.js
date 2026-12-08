/**
 * Optical Surface Engine v4.0 — Physical Material Shader Engine
 * Single Shared Offscreen WebGL2 Renderer + Precomputed Canvas2D Physical Fallback.
 *
 * Physically grounded surface models:
 *   0 = CNC Milled Ceramic (dry micro-machined matte ceramic striations + Oren-Nayar diffuse)
 *   1 = Sunray Metal Bezel (machined PVD metal bezel — sole anisotropic metallic focal point)
 *   2 = Carved Silk v2 — Fluid Satin Charmeuse (organic undulating cloth normal + broad melting
 *       velvet/satin grazing sheen; ZERO diagonal twill grid / ZERO carbon-fiber weave!)
 *   3 = Unglazed Sintered Ceramic (Oren-Nayar ultra-matte diffuse + 2-layer tactile micro-grain:
 *       1px dry mineral powder grit + subtle 1.5-2% kiln-fired low-frequency mineral clouding)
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

// Smooth 2D value noise for organic kiln-fired ceramic mottling & silk cloth undulation
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm2(vec2 p) {
  return vnoise(p) * 0.65 + vnoise(p * 2.13 + 7.4) * 0.35;
}

// Physical Oren-Nayar diffuse BRDF (roughness sigma in radians, e.g. 0.85 for dry unglazed ceramic)
float orenNayar(vec3 N, vec3 L, vec3 V, float sigma) {
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  float s2 = sigma * sigma;
  float A = 1.0 - 0.5 * (s2 / (s2 + 0.33));
  float B = 0.45 * (s2 / (s2 + 0.09));
  float thetaI = acos(clamp(NdotL, 0.0, 1.0));
  float thetaR = acos(clamp(NdotV, 0.0, 1.0));
  float alpha = max(thetaI, thetaR);
  float beta = min(thetaI, thetaR);
  vec3 Lp = normalize(L - N * NdotL + 1e-5);
  vec3 Vp = normalize(V - N * NdotV + 1e-5);
  float cosPhi = max(0.0, dot(Lp, Vp));
  return NdotL * (A + B * cosPhi * sin(alpha) * tan(beta));
}

void main() {
  vec2 uv = v_uv;
  vec2 pNorm = uv - 0.5;
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = pNorm * aspect;
  vec2 ptr = (u_pointer - 0.5) * aspect;
  vec2 px = floor(uv * u_res);

  float elSin = clamp(sin(u_elevation), 0.28, 0.94);
  vec3 L = normalize(vec3(
    cos(u_azimuth) * 0.72 + (ptr.x - p.x) * 0.75,
    sin(u_azimuth) * 0.72 + (ptr.y - p.y) * 0.75,
    elSin
  ));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);

  vec3 col = u_baseColor;

  if (u_mode == 3 || u_mode == 0) {
    // ------------------------------------------------------------------
    // UNGLAZED SINTERED CERAMIC (Mode 3: Matte Slab / Mode 0: Dry CNC Milled Ceramic)
    // Pure Oren-Nayar ultra-matte diffuse + 2-layer dry tactile mineral grain.
    // ZERO metallic diagonal sheen band!
    // ------------------------------------------------------------------
    // Layer 1: 1px & 1.5px dry mineral powder grit (tactile sintered stoneware / SiC / alumina)
    float g1 = hash21(px) - 0.5;
    float g2 = hash21(floor(px * 0.65) + 41.7) - 0.5;
    float pore = smoothstep(0.41, 0.50, abs(g1)) * (g1 > 0.0 ? 0.55 : -0.85);
    float fineGrit = (g1 * 0.62 + g2 * 0.38 + pore * 0.28) * u_grainOn;

    // Layer 2: Organic low-frequency kiln-fired density mottling (1.5-2% subtle mineral variation)
    float kilnCloud = (fbm2(uv * aspect * 3.6 + 2.1) - 0.5) * u_grainOn;

    // Subtle micro-normal perturbation for physical Oren-Nayar dry diffuse scatter
    float nx = (hash21(px + vec2(1.0, 0.0)) - hash21(px - vec2(1.0, 0.0))) * 0.28 * u_grainOn;
    float ny = (hash21(px + vec2(0.0, 1.0)) - hash21(px - vec2(0.0, 1.0))) * 0.28 * u_grainOn;

    // Mode 0 (Dry CNC Milled Ceramic in #lab): fine horizontal dry-cut toolpath micro-striations
    float cncGroove = 0.0;
    if (u_mode == 0) {
      float track = (hash21(vec2(floor(uv.y * u_res.y * 0.7), 13.7)) - 0.5) * 0.55
                  + sin(uv.y * u_res.y * 1.15) * 0.22;
      ny += track * 0.32 * u_grainOn;
      cncGroove = track * (u_lightMode == 1 ? 0.018 : 0.022) * u_grainOn;
    }

    vec3 N = normalize(vec3(nx + kilnCloud * 0.06, ny + kilnCloud * 0.06, 1.0));
    float diff = orenNayar(N, L, V, 0.88);
    // Gentle broad diffuse falloff across the flat ceramic plane (no hotspot, no sheen bar!)
    float broadSlope = (diff - 0.58) * (u_lightMode == 1 ? 0.042 : 0.048) * u_intensity;

    if (u_lightMode == 1) {
      // Unglazed Chalk Alumina Porcelain: dry tactile stoneware grit + delicate kiln mottling
      col += fineGrit * 0.064;
      col += kilnCloud * 0.024;
      col += broadSlope + cncGroove;
    } else {
      // Sintered Silicon Carbide (SiC Dark): unmistakably tactile matte charcoal mineral
      col += fineGrit * 0.085;
      col += kilnCloud * 0.028;
      col += broadSlope + cncGroove;
    }
  } else if (u_mode == 1) {
    // ------------------------------------------------------------------
    // SUNRAY METAL BEZEL (Sole metallic anisotropic part — horological contrast)
    // ------------------------------------------------------------------
    float r = length(p);
    float theta = atan(p.y, p.x) + u_rotation;
    vec2 radDir = r > 0.0001 ? p / r : vec2(1.0, 0.0);
    vec3 T = vec3(-radDir.y, radDir.x, 0.0);
    float dotHT = dot(H, T);
    float sinTH = sqrt(max(0.0, 1.0 - dotHT * dotHT));

    float radialStreak = (hash21(vec2(floor(theta * 320.0), 4.7)) - 0.5) * 0.046;
    float latheRings = sin(r * u_res.y * 1.45) * 0.016;
    float grooveTex = (radialStreak + latheRings) * (0.45 + 0.55 * u_grainOn);

    float phi = atan(L.y, L.x);
    float cos2 = abs(cos(theta - phi));
    float sin2 = 1.0 - cos2 * cos2;
    float razorBlade = pow(cos2, 60.0);
    float satinBlade = pow(cos2, 10.0);
    float maskInner = smoothstep(0.08, 0.22, r);

    float specSharp = (razorBlade * 0.84 + satinBlade * 0.28) * (0.45 + 0.55 * sinTH) * maskInner;
    float specBroad = pow(cos2, 4.0) * 0.08 * maskInner;
    float absorption = sin2 * 0.09 * maskInner;

    float rimBand = smoothstep(0.455, 0.488, r) * (1.0 - smoothstep(0.492, 0.505, r));
    float bevelGlint = rimBand * pow(max(0.0, dot(radDir, normalize(vec2(L.x, L.y)))), 4.0) * 0.72;

    vec3 hiTint = mix(vec3(0.96, 0.96, 0.95), u_accentColor, 0.18);
    if (u_lightMode == 1) {
      col += grooveTex * 0.52 - vec3(absorption * 0.62);
      col += hiTint * (specSharp * 0.36 + specBroad * 0.16 + bevelGlint * 0.30) * u_intensity;
    } else {
      col += grooveTex - vec3(absorption * 0.58);
      col += hiTint * (specSharp * 0.72 + specBroad * 0.22 + bevelGlint * 0.78) * u_intensity;
    }
  } else {
    // ------------------------------------------------------------------
    // CARVED SILK v2 — FLUID SATIN CHARMEUSE (Mode 2)
    // ZERO diagonal carbon-fiber grid! Pure smooth couture silk cloth:
    // Organic low-frequency fabric undulation + broad melting satin sheen +
    // subtle pearlescent velvet grazing reflection.
    // ------------------------------------------------------------------
    // Organic low-frequency stretched silk undulation (smooth wave normal, zero grid!)
    vec2 wp = p * 2.1;
    float wave1 = sin(wp.x * 1.9 + sin(wp.y * 1.6 + 0.7) * 0.85 + cos(u_azimuth) * 0.6);
    float wave2 = cos(wp.y * 1.7 - sin(wp.x * 1.5 - 0.4) * 0.75 + sin(u_azimuth) * 0.6);
    float drift = fbm2(uv * aspect * 2.2 + vec2(cos(u_azimuth), sin(u_azimuth)) * 0.25) - 0.5;

    // Ultra-fine imperceptible vertical silk filament micro-shimmer (<0.004, ZERO diagonal cross!)
    float microThread = (hash21(vec2(floor(uv.x * u_res.x * 1.0), 3.1)) - 0.5) * 0.005 * u_grainOn;

    // Smooth undulating cloth normal
    vec3 N = normalize(vec3(
      wave1 * 0.16 + drift * 0.12,
      wave2 * 0.14 - drift * 0.10,
      1.0
    ));

    // Broad, melting satin sheen flowing gently across fabric curves toward light + pointer
    vec3 Lsilk = normalize(vec3(
      cos(u_azimuth) * 0.55 + (ptr.x - p.x) * 0.92,
      sin(u_azimuth) * 0.55 + (ptr.y - p.y) * 0.92,
      0.62
    ));
    vec3 Hsilk = normalize(Lsilk + V);
    float NdotH = max(dot(N, Hsilk), 0.0);
    float NdotL = max(dot(N, Lsilk), 0.0);
    float NdotV = max(dot(N, V), 0.001);

    // Dual-lobe fluid silk charmeuse sheen: broad soft satin flow + subtle velvet grazing pearl
    float satinFlow = pow(NdotH, 6.5) * 0.55 + pow(NdotH, 18.0) * 0.35;
    float velvetGraze = pow(1.0 - NdotV, 2.2) * (0.45 + 0.55 * NdotL) * 0.95;
    // Soft flowing cloth fold shadow (gives plush depth without any grid)
    float foldDepth = (wave1 * 0.5 + wave2 * 0.5) * 0.024;
    // Drape trough mask: smooth valleys between fabric folds (0 at crests, 1 deep in troughs)
    float silkWave = wave1 * 0.5 + wave2 * 0.5;
    float valley = smoothstep(0.05, 0.9, -silkWave);

    if (u_lightMode == 1) {
      // Alabaster Silk: luminous ivory-pearl satin flow over warm champagne-sand silk folds
      col += foldDepth * 0.95 + microThread * 0.6;
      // Warm champagne-sand shadow troughs in the drape (unmistakably distinct from Matte Ceramic)
      col -= vec3(0.112, 0.124, 0.148) * clamp(valley, 0.0, 1.0) * (0.72 + 0.28 * u_intensity);
      // Flowing luminous ivory-pearl satin crests + subtle warm gold sheen kiss
      vec3 pearlCrest = mix(vec3(1.0, 0.996, 0.986), vec3(0.99, 0.96, 0.89), 0.22);
      col = mix(col, pearlCrest, clamp((satinFlow * 0.88 + velvetGraze * 0.42) * u_intensity, 0.0, 0.92));
    } else {
      // Obsidian Silk: deep jet-black couture silk charmeuse with warm champagne-pearl liquid sheen
      vec3 silkSheen = mix(vec3(0.84, 0.78, 0.69), u_accentColor, 0.42);
      col += foldDepth * 0.55 + microThread;
      // Deeper velvet troughs
      col *= 1.0 - clamp(0.42 * valley * u_intensity, 0.0, 0.7);
      // Wider, richer liquid champagne-gold / pearl satin flow
      col += silkSheen * (satinFlow * 0.23 + velvetGraze * 0.16) * u_intensity;
      // Soft plush vignette so fabric feels draped and deep
      float plushVig = 1.0 - dot(pNorm, pNorm) * 0.14;
      col *= clamp(plushVig, 0.88, 1.02);
    }
  }

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function parseHexColor(cssColor, fallback = [0.06, 0.065, 0.075]) {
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

/* Precomputed tileable 2-layer ceramic grain pattern for Canvas2D fallback */
let fallbackGrainDark = null;
let fallbackGrainLight = null;
function getCeramicGrainTile(isLight) {
  if (isLight && fallbackGrainLight) return fallbackGrainLight;
  if (!isLight && fallbackGrainDark) return fallbackGrainDark;
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const ctx = tile.getContext('2d');
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  let seed = isLight ? 19381 : 7919;
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967295; };
  for (let i = 0; i < d.length; i += 4) {
    const v = next();
    const bright = v > 0.5;
    d[i] = d[i + 1] = d[i + 2] = bright ? 255 : 0;
    d[i + 3] = Math.round(Math.abs(v - 0.5) * (isLight ? 20 : 28));
  }
  ctx.putImageData(img, 0, 0);
  if (isLight) fallbackGrainLight = tile;
  else fallbackGrainDark = tile;
  return tile;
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
    const baseHex = styles.getPropertyValue(baseVar) || (isLight ? '#F6F5F2' : '#111215');
    const accentHex = styles.getPropertyValue('--cs-accent') || (isLight ? '#4A4741' : '#B3ADA2');

    return {
      modeName,
      isLight,
      baseHex: baseHex.trim(),
      baseColor: parseHexColor(baseHex, isLight ? [0.96, 0.96, 0.95] : [0.067, 0.071, 0.082]),
      accentColor: parseHexColor(accentHex, [0.70, 0.68, 0.64]),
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
    ctx.fillStyle = info.baseHex || (info.isLight ? '#F6F5F2' : '#111215');
    ctx.fillRect(0, 0, w, h);

    if (info.modeName === 'sunray') {
      const alpha = Math.min(0.52, 0.30 * globalState.intensity * (info.isLight ? 0.6 : 1));
      const cx = w / 2, cy = h / 2, r = Math.hypot(w, h) * 0.55;
      const phi = az + this.rotation + (this.pointer.x - 0.5) * 1.4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(phi);
      for (let i = 0; i < 2; i++) {
        ctx.rotate(Math.PI);
        const grad = ctx.createLinearGradient(0, -r * 0.22, 0, r * 0.22);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, info.isLight ? `rgba(255,255,255,${alpha * 1.2})` : `rgba(240,242,245,${alpha})`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, -0.22, 0.22);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (info.modeName === 'silk') {
      // Fluid satin drape: smooth horizontal folds only (zero diagonal / zero grid).
      // Troughs = champagne-sand (light) / velvet black (dark); crests = ivory-pearl (light) / champagne-gold (dark).
      const bands = 10;
      const step = Math.max(3, Math.round(w / 90));
      const bandH = h / bands;
      const troughRGB = info.isLight ? '150, 116, 70' : '0, 0, 0';
      const crestRGB = info.isLight ? '255, 252, 246' : '236, 202, 142';
      const troughA = Math.min(0.5, (info.isLight ? 0.2 : 0.42) * globalState.intensity);
      const crestA = Math.min(0.8, (info.isLight ? 0.5 : 0.16) * globalState.intensity);
      const phase = az * 0.6 + (this.pointer.x - 0.5) * 1.6;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < bands; i++) {
        const baseY = (i + 0.5) * bandH;
        const amp = bandH * (0.9 + 0.25 * Math.sin(i * 1.3));
        const yAt = (x, off) => {
          const t = x / w;
          return baseY + off + Math.sin(t * Math.PI * 2.1 + i * 0.9 + phase) * amp
                 + Math.sin(t * 5.3 - phase * 0.7 + i) * amp * 0.25;
        };
        // Trough: broad soft shadow along the fold
        ctx.beginPath();
        for (let x = 0; x <= w + step; x += step) {
          x === 0 ? ctx.moveTo(x, yAt(x, 0)) : ctx.lineTo(x, yAt(x, 0));
        }
        ctx.lineWidth = bandH * 0.9;
        ctx.strokeStyle = `rgba(${troughRGB}, ${troughA})`;
        ctx.stroke();
        // Crest: narrow luminous satin highlight riding just above the fold
        ctx.beginPath();
        for (let x = 0; x <= w + step; x += step) {
          x === 0 ? ctx.moveTo(x, yAt(x, -bandH * 0.22)) : ctx.lineTo(x, yAt(x, -bandH * 0.22));
        }
        ctx.lineWidth = bandH * 0.3;
        ctx.strokeStyle = `rgba(${crestRGB}, ${crestA})`;
        ctx.stroke();
      }
      ctx.restore();
      // Pointer-driven satin sheen glide
      const gx = w * (0.25 + this.pointer.x * 0.5);
      const gy = h * (0.25 + this.pointer.y * 0.5);
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.6);
      grad.addColorStop(0, info.isLight ? 'rgba(255,252,245,0.22)' : 'rgba(236,202,142,0.09)');
      grad.addColorStop(0.55, info.isLight ? 'rgba(255,250,240,0.06)' : 'rgba(236,202,142,0.02)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Pure matte sintered ceramic fallback: broad Oren-Nayar diffuse + 2-layer mineral grain
      const dx = Math.cos(az) * w * 0.45, dy = Math.sin(az) * h * 0.45;
      const diff = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
      diff.addColorStop(0, info.isLight ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.035)');
      diff.addColorStop(1, info.isLight ? 'rgba(28,27,24,0.035)' : 'rgba(0,0,0,0.04)');
      ctx.fillStyle = diff;
      ctx.fillRect(0, 0, w, h);
      if (globalState.grain) {
        const pat = ctx.createPattern(getCeramicGrainTile(info.isLight), 'repeat');
        if (pat) { ctx.fillStyle = pat; ctx.fillRect(0, 0, w, h); }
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
