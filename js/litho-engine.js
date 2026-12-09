/**
 * Litho-Ceramic & Carved Silk v2 Precision Optical UI Engine (v8.0)
 * Zero-dependency reusable ES module:
 *   - Multi-step 3D-engraved 41-tick SVG rotary dials with multi-facet horological SVG needles
 *   - 12-facet brilliant-cut SVG gemstone sockets for Carved Silk v2 tiles
 *   - 120fps direct pointer-scrubbing milled sliders with knurled/gold-inlaid thumbs
 *   - Dynamic Sheen optical tracker (pointer & dial-rotation synced specular/shimmer/gemstone glint)
 *   - Segmented controls, mechanical detent synth, opaque monolith modals & toasts
 */

const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

let hapticsOn = false;
let audioCtx = null;
let lastDetentAt = 0;

export function setHapticsEnabled(on) {
  hapticsOn = Boolean(on);
  if (hapticsOn) triggerDetent('heavy');
  return hapticsOn;
}

export function isHapticsEnabled() {
  return hapticsOn;
}

export function triggerDetent(strength = 'normal') {
  if (!hapticsOn) return;
  const now = performance.now();
  if (strength !== 'heavy' && now - lastDetentAt < 45) return;
  lastDetentAt = now;
  try {
    if (navigator.vibrate) navigator.vibrate(strength === 'heavy' ? 10 : 5);
  } catch { /* ignore */ }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    const f0 = strength === 'heavy' ? 1680 : 2150;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.014);
    gain.gain.setValueAtTime(strength === 'heavy' ? 0.05 : 0.028, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.016);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.018);
  } catch { /* audio blocked */ }
}

/* ---------- Segmented Controls ---------- */
export function updateSegmented(seg) {
  if (!seg) return;
  const thumb = seg.querySelector(':scope > .lc-segmented-thumb');
  const active = seg.querySelector(':scope > button[aria-checked="true"], :scope > button[aria-pressed="true"]');
  if (!thumb || !active || !active.offsetWidth) return;
  thumb.style.setProperty('--lc-thumb-x', `${active.offsetLeft}px`);
  thumb.style.setProperty('--lc-thumb-w', `${active.offsetWidth}px`);
}

export function refreshAllSegmented(scope = document) {
  scope.querySelectorAll('.lc-segmented').forEach(updateSegmented);
}

/* ---------- Horological SVG Pointer Needle (Dual-Theme: Multi-Facet Ruby/Gold + CNC Lume) ---------- */
let uidSeq = 0;
function buildNeedleSVG() {
  const id = ++uidSeq;
  return `<svg class="lc-needle-svg" viewBox="0 0 24 44" aria-hidden="true">
    <defs>
      <linearGradient id="ng-gold-${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FAF0D2"/>
        <stop offset="45%" stop-color="#CCA562"/>
        <stop offset="100%" stop-color="#765626"/>
      </linearGradient>
      <linearGradient id="ng-ruby-${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FF96AA"/>
        <stop offset="38%" stop-color="#C81E3C"/>
        <stop offset="100%" stop-color="#5C0717"/>
      </linearGradient>
      <linearGradient id="ng-metal-${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#4A4E56"/>
        <stop offset="50%" stop-color="#8A909B"/>
        <stop offset="100%" stop-color="#25282E"/>
      </linearGradient>
    </defs>
    <!-- Carved Silk v2: Tapered Brushed-Gold Frame + Multi-Facet Cut Ruby Inlay + Cast Shadow -->
    <g class="lc-needle-cs">
      <polygon points="14,5 17.6,34 14,39 10.4,34" fill="rgba(0,0,0,0.34)"/>
      <polygon points="12,1.5 16.2,32 12,37 7.8,32" fill="url(#ng-gold-${id})" stroke="rgba(90,64,24,0.55)" stroke-width="0.6"/>
      <polygon points="12,5.5 14.3,30.5 12,33.5 9.7,30.5" fill="url(#ng-ruby-${id})"/>
      <polygon points="12,5.5 14.3,30.5 12,21" fill="rgba(255,220,228,0.42)"/>
      <line x1="12" y1="6.5" x2="12" y2="30" stroke="rgba(255,236,240,0.65)" stroke-width="0.7"/>
    </g>
    <!-- Litho-Ceramic: CNC-Machined Tapered Pointer + High-Luminance Micro-Lume Core + Cast Shadow -->
    <g class="lc-needle-lc">
      <polygon points="13.8,6 16.5,31 13.8,35 11.1,31" fill="rgba(0,0,0,0.42)"/>
      <polygon points="12,3 15.2,29 12,33 8.8,29" fill="url(#ng-metal-${id})" stroke="rgba(0,0,0,0.55)" stroke-width="0.6"/>
      <rect x="10.6" y="7" width="2.8" height="20" rx="1.4" fill="var(--lc-lume)"/>
      <rect x="11.45" y="8.2" width="1.1" height="17.6" rx="0.55" fill="var(--lc-lume-core)"/>
    </g>
  </svg>`;
}

/* ---------- 12-Facet Brilliant-Cut SVG Gemstone for Carved Silk v2 Sockets ---------- */
function buildGemSVG() {
  return `<svg class="cs-gem-svg" viewBox="0 0 32 32" aria-hidden="true">
    <!-- Outer pavilion base -->
    <circle cx="16" cy="16" r="12.2" fill="var(--gem-dark)"/>
    <!-- Lower pavilion facets -->
    <polygon points="16,4.2 24.4,7.6 27.8,16 24.4,24.4 16,27.8 7.6,24.4 4.2,16 7.6,7.6" fill="var(--gem-deep)"/>
    <!-- Mid crown light-catching triangular facets -->
    <polygon points="16,4.2 24.4,7.6 19.6,10.6 12.4,10.6 7.6,7.6" fill="var(--gem-mid)"/>
    <polygon points="7.6,7.6 12.4,10.6 10.6,19.6 4.2,16" fill="var(--gem-hi)" fill-opacity="0.58"/>
    <polygon points="24.4,7.6 27.8,16 21.4,19.6 19.6,10.6" fill="var(--gem-mid)" fill-opacity="0.88"/>
    <!-- Lower-right internal caustic refraction glow -->
    <polygon points="27.8,16 24.4,24.4 16,27.8 19.6,21.4 21.4,19.6" fill="var(--gem-hi)" fill-opacity="0.72"/>
    <polygon points="7.6,24.4 16,27.8 12.4,21.4 10.6,19.6" fill="var(--gem-dark)" fill-opacity="0.72"/>
    <!-- Central octagonal table facet -->
    <polygon points="12.6,10.6 19.4,10.6 21.6,12.8 21.6,19.2 19.4,21.4 12.6,21.4 10.4,19.2 10.4,12.8" fill="var(--gem-mid)" stroke="rgba(255,255,255,0.22)" stroke-width="0.45"/>
    <!-- Upper-left table facet sheen -->
    <polygon points="12.6,10.6 19.4,10.6 16,16 10.4,12.8" fill="var(--gem-hi)" fill-opacity="0.46"/>
    <!-- Sharp pointer-reactive specular twinkle -->
    <g class="cs-gem-glint">
      <polygon points="11.2,10.2 14.8,9.6 13.6,12.4 10.6,12.6" fill="#FFFFFF" fill-opacity="0.90"/>
      <circle cx="20.6" cy="21.0" r="1.4" fill="#FFFFFF" fill-opacity="0.52"/>
    </g>
    <!-- Crisp inner rim reflection -->
    <circle cx="16" cy="16" r="12.2" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.6"/>
  </svg>`;
}

export function initJewelSockets(scope = document) {
  scope.querySelectorAll('.lc-tile .lc-slit').forEach((slit) => {
    if (slit.querySelector('.cs-gem-svg')) return;
    slit.innerHTML = buildGemSVG();
  });
}

/* ---------- 3-Ring Radial-Tick Rotary Dials (Laser-Etched 3D Ticks + SVG Needle) ---------- */
const TICK_COUNT = 41;

function buildDialTicks(svg) {
  svg.innerHTML = '';
  const cx = 100;
  const cy = 100;
  const ticks = [];
  const halos = [];
  const gEtch = document.createElementNS(NS, 'g');
  const gHalo = document.createElementNS(NS, 'g');
  const gTick = document.createElementNS(NS, 'g');

  for (let i = 0; i < TICK_COUNT; i++) {
    const ratio = i / (TICK_COUNT - 1);
    const deg = -135 + ratio * 270;
    const rad = ((deg - 90) * Math.PI) / 180;
    const isMajor = i % 5 === 0;
    const rOuter = 94.5;
    const rInner = isMajor ? 82.8 : 86.2;
    const x1 = cx + Math.cos(rad) * rInner;
    const y1 = cy + Math.sin(rad) * rInner;
    const x2 = cx + Math.cos(rad) * rOuter;
    const y2 = cy + Math.sin(rad) * rOuter;

    // 1px directional engraved / pin-relief shadow offset behind every tick
    const etch = document.createElementNS(NS, 'line');
    etch.setAttribute('x1', (x1 + 0.75).toFixed(2));
    etch.setAttribute('y1', (y1 + 0.85).toFixed(2));
    etch.setAttribute('x2', (x2 + 0.75).toFixed(2));
    etch.setAttribute('y2', (y2 + 0.85).toFixed(2));
    etch.classList.add('tick-etch');
    gEtch.appendChild(etch);

    const halo = document.createElementNS(NS, 'line');
    halo.setAttribute('x1', x1.toFixed(2));
    halo.setAttribute('y1', y1.toFixed(2));
    halo.setAttribute('x2', x2.toFixed(2));
    halo.setAttribute('y2', y2.toFixed(2));
    halo.classList.add('tick-halo');
    gHalo.appendChild(halo);
    halos.push(halo);

    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', x1.toFixed(2));
    line.setAttribute('y1', y1.toFixed(2));
    line.setAttribute('x2', x2.toFixed(2));
    line.setAttribute('y2', y2.toFixed(2));
    line.classList.add('tick');
    if (isMajor) line.classList.add('is-major');
    gTick.appendChild(line);
    ticks.push(line);
  }
  svg.append(gEtch, gHalo, gTick);
  return { ticks, halos };
}

export function setDialValue(dial, nextVal, emit = false) {
  if (!dial) return;
  const min = Number(dial.dataset.min ?? 0);
  const max = Number(dial.dataset.max ?? 100);
  const step = Number(dial.dataset.step ?? 1);
  const unit = dial.dataset.unit ?? '%';
  const prev = Number(dial.dataset.value ?? 72);
  const snapped = clamp(Math.round(nextVal / step) * step, min, max);
  if (dial._initialized && snapped === prev && !dial._forceSync) return;
  dial._initialized = true;

  const ratio = (snapped - min) / Math.max(1, max - min);
  const deg = -135 + ratio * 270;

  dial.dataset.value = String(snapped);
  dial.setAttribute('aria-valuenow', String(snapped));

  if (!dial._rotor) dial._rotor = dial.querySelector('.lc-dial-rotor');
  if (!dial._valEl) dial._valEl = dial.querySelector('.lc-dial-value');
  if (dial._rotor) dial._rotor.style.setProperty('--lc-rot-deg', `${deg.toFixed(1)}deg`);
  if (dial._valEl) dial._valEl.textContent = `${snapped}${unit}`;

  // Dynamic optical response: bezel metallic highlight & silk shimmer glide subtly with dial rotation!
  const specAngle = 112 + ratio * 64;
  dial.style.setProperty('--lc-spec-angle', `${specAngle.toFixed(1)}deg`);
  dial.style.setProperty('--cs-shimmer-angle', `${(118 + ratio * 24).toFixed(1)}deg`);
  dial.style.setProperty('--cs-shimmer-pos', `${(32 + ratio * 36).toFixed(1)}% ${(30 + ratio * 22).toFixed(1)}%`);

  const ticks = dial._ticks || [];
  const halos = dial._halos || [];
  const litCount = ratio > 0 ? Math.round(ratio * (ticks.length - 1)) : -1;
  const prevLit = dial._lastLitCount ?? -2;
  if (litCount !== prevLit) {
    if (prevLit === -2) {
      for (let i = 0; i < ticks.length; i++) {
        const on = i <= litCount;
        ticks[i].classList.toggle('is-lit', on);
        if (halos[i]) halos[i].classList.toggle('is-lit', on);
      }
    } else {
      const lo = Math.max(0, Math.min(prevLit, litCount));
      const hi = Math.min(ticks.length - 1, Math.max(prevLit, litCount));
      for (let i = lo; i <= hi; i++) {
        const on = i <= litCount;
        ticks[i].classList.toggle('is-lit', on);
        if (halos[i]) halos[i].classList.toggle('is-lit', on);
      }
    }
    dial._lastLitCount = litCount;
  }

  if (emit && snapped !== prev) {
    triggerDetent('normal');
    dial.dispatchEvent(new CustomEvent('lc:dial', {
      bubbles: true,
      detail: { value: snapped, ratio, deg }
    }));
  }
}

export function initDials(scope = document) {
  scope.querySelectorAll('[data-lc-dial]').forEach((dial) => {
    if (dial._wired) return;
    dial._wired = true;
    if (!dial.hasAttribute('tabindex')) dial.setAttribute('tabindex', '0');

    const svg = dial.querySelector('.lc-dial-ticks');
    if (svg) {
      const built = buildDialTicks(svg);
      dial._ticks = built.ticks;
      dial._halos = built.halos;
      dial._lastLitCount = -2;
    }
    const notch = dial.querySelector('.lc-dial-notch');
    if (notch) {
      notch.innerHTML = buildNeedleSVG();
    }
    dial._rotor = dial.querySelector('.lc-dial-rotor');
    dial._valEl = dial.querySelector('.lc-dial-value');

    const min = Number(dial.dataset.min ?? 0);
    const max = Number(dial.dataset.max ?? 100);
    const step = Number(dial.dataset.step ?? 1);
    setDialValue(dial, Number(dial.dataset.value ?? 72), false);

    let dragging = false;
    let cachedCx = 0;
    let cachedCy = 0;
    let startY = 0;
    let startVal = Number(dial.dataset.value ?? 72);

    const applyPointer = (clientX, clientY) => {
      const dx = clientX - cachedCx;
      const dy = clientY - cachedCy;
      if (Math.hypot(dx, dy) > 22) {
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        const norm = ((ang + 540) % 360) - 180;
        const ratio = clamp((norm + 135) / 270, 0, 1);
        setDialValue(dial, min + ratio * (max - min), true);
      } else {
        const delta = Math.round((startY - clientY) / 2.5) * step;
        setDialValue(dial, startVal + delta, true);
      }
    };

    dial.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      const rect = dial.getBoundingClientRect();
      cachedCx = rect.left + rect.width / 2;
      cachedCy = rect.top + rect.height / 2;
      startY = e.clientY;
      startVal = Number(dial.dataset.value ?? 72);
      dial.classList.add('is-dragging');
      dial.setPointerCapture?.(e.pointerId);
      if (e.pointerType !== 'touch') dial.focus({ preventScroll: true });
      if (Math.hypot(e.clientX - cachedCx, e.clientY - cachedCy) > 36) {
        applyPointer(e.clientX, e.clientY);
      }
    });

    dial.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      applyPointer(e.clientX, e.clientY);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      dial.classList.remove('is-dragging');
    };
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);

    dial.addEventListener('wheel', (e) => {
      e.preventDefault();
      dial.focus({ preventScroll: true });
      const cur = Number(dial.dataset.value ?? 72);
      setDialValue(dial, cur + (e.deltaY < 0 ? step * 2 : -step * 2), true);
    }, { passive: false });

    dial.addEventListener('keydown', (e) => {
      const cur = Number(dial.dataset.value ?? 72);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setDialValue(dial, cur + step, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setDialValue(dial, cur - step, true); }
      else if (e.key === 'PageUp') { e.preventDefault(); setDialValue(dial, cur + step * 5, true); }
      else if (e.key === 'PageDown') { e.preventDefault(); setDialValue(dial, cur - step * 5, true); }
      else if (e.key === 'Home') { e.preventDefault(); setDialValue(dial, min, true); }
      else if (e.key === 'End') { e.preventDefault(); setDialValue(dial, max, true); }
    });
  });
}

/* ---------- Milled Ceramic Track Sliders (120fps Direct Pointer Scrubbing) ---------- */
export function syncSlider(input) {
  const wrap = input?.closest('.lc-slider-wrap');
  if (!wrap) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const val = Number(input.value || 0);
  const ratio = clamp((val - min) / Math.max(1, max - min), 0, 1);
  wrap.style.setProperty('--lc-ratio', ratio.toFixed(4));
  wrap.style.setProperty('--lc-pct', `${(ratio * 100).toFixed(2)}%`);
  const out = input.closest('.lc-slider-group')?.querySelector('.lc-slider-val');
  if (out) out.textContent = `${Math.round(val)}${input.dataset.unit ?? '%'}`;
}

export function initSliders(scope = document) {
  scope.querySelectorAll('.lc-slider-input').forEach((input) => {
    if (input._wired) return;
    input._wired = true;
    syncSlider(input);

    const wrap = input.closest('.lc-slider-wrap');
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const step = Number(input.step || 1);

    input.addEventListener('input', () => {
      syncSlider(input);
    });

    if (!wrap) return;
    let scrubbing = false;
    let cachedRect = null;
    let lastVal = Number(input.value || 0);

    const updateFromClientX = (clientX) => {
      if (!cachedRect || cachedRect.width <= 44) return;
      const ratio = clamp((clientX - (cachedRect.left + 22)) / (cachedRect.width - 44), 0, 1);
      const raw = min + ratio * (max - min);
      const snapped = clamp(Math.round(raw / step) * step, min, max);
      if (snapped === lastVal) return;
      lastVal = snapped;
      input.value = String(snapped);
      syncSlider(input);
      triggerDetent('normal');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    };

    wrap.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      scrubbing = true;
      cachedRect = wrap.getBoundingClientRect();
      lastVal = Number(input.value || 0);
      wrap.classList.add('is-dragging');
      wrap.setPointerCapture?.(e.pointerId);
      updateFromClientX(e.clientX);
    });

    wrap.addEventListener('pointermove', (e) => {
      if (!scrubbing) return;
      updateFromClientX(e.clientX);
    });

    const endScrub = () => {
      if (!scrubbing) return;
      scrubbing = false;
      cachedRect = null;
      wrap.classList.remove('is-dragging');
    };
    wrap.addEventListener('pointerup', endScrub);
    wrap.addEventListener('pointercancel', endScrub);
  });
}

/* ---------- Unified Dynamic Optical Sheen Tracker (Bezel, Chamfer, Satin, Gemstone Glint) ---------- */
function wireDynamicOptics() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let rafId = 0;
  let pending = null;

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduced.matches) return;
    pending = { target: e.target, x: e.clientX, y: e.clientY };
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!pending) return;
      const { target, x, y } = pending;
      pending = null;

      // Global subtle ambient light tilt across the viewport for cohesive gold & chamfer highlights
      const gx = x / Math.max(1, window.innerWidth);
      const gy = y / Math.max(1, window.innerHeight);
      const globalAngle = 95 + gx * 76 + (gy - 0.5) * 28;
      document.documentElement.style.setProperty('--lc-spec-angle', `${globalAngle.toFixed(1)}deg`);

      // Local optical surface (dial, ON tile, active plate, primary button)
      const local = target?.closest?.('.lc-dial, .lc-tile[aria-pressed="true"], .lc-btn-lume, .lc-plate');
      if (!local) return;
      const r = local.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const rx = clamp((x - r.left) / r.width, 0, 1);
      const ry = clamp((y - r.top) / r.height, 0, 1);
      const localAngle = (Math.atan2(ry - 0.5, rx - 0.5) * 180) / Math.PI + 180;

      local.style.setProperty('--lc-spec-angle', `${localAngle.toFixed(1)}deg`);
      local.style.setProperty('--cs-shimmer-x', `${(rx * 100).toFixed(1)}%`);
      local.style.setProperty('--cs-shimmer-y', `${(ry * 100).toFixed(1)}%`);
      local.style.setProperty('--cs-shimmer-angle', `${(104 + rx * 48).toFixed(1)}deg`);
      local.style.setProperty('--cs-shimmer-pos', `${(22 + rx * 56).toFixed(1)}% ${(22 + ry * 56).toFixed(1)}%`);
      // Gemstone internal glint micro-shift
      local.style.setProperty('--cs-gem-gx', `${((rx - 0.5) * 2.4).toFixed(2)}px`);
      local.style.setProperty('--cs-gem-gy', `${((ry - 0.5) * 2.0).toFixed(2)}px`);
    });
  }, { passive: true });
}

/* ---------- Modal & Toast ---------- */
const modalOpeners = new WeakMap();
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function openModal(id) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return;
  if (document.activeElement instanceof HTMLElement) modalOpeners.set(el, document.activeElement);
  el.hidden = false;
  const focusEl = el.querySelector('[data-autofocus]') || el.querySelector(FOCUSABLE);
  focusEl?.focus({ preventScroll: true });
}

export function closeModal(el) {
  const backdrop = typeof el === 'string' ? document.getElementById(el) : el?.closest?.('.lc-modal-backdrop') || el;
  if (!backdrop || backdrop.hidden) return;
  backdrop.hidden = true;
  modalOpeners.get(backdrop)?.focus({ preventScroll: true });
}

export function showToast(title, message = '') {
  let stack = document.querySelector('.lc-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'lc-toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  const toast = document.createElement('div');
  toast.className = 'lc-toast';
  toast.innerHTML = `<span class="lc-slit" data-active="true" aria-hidden="true"></span><div class="lc-toast-txt"><strong></strong><span></span></div>`;
  toast.querySelector('.lc-toast-txt strong').textContent = title;
  toast.querySelector('.lc-toast-txt span').textContent = message;
  stack.appendChild(toast);
  while (stack.children.length > 3) stack.firstElementChild.remove();
  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 220);
  }, 3200);
}

/* ---------- Global Event Wiring (Idempotent — never double-bind) ---------- */
let globalWired = false;
let segObserver = null;

export function initLithoEngine(scope = document) {
  initDials(scope);
  initSliders(scope);
  initJewelSockets(scope);
  refreshAllSegmented(scope);

  if (typeof ResizeObserver === 'function') {
    if (!segObserver) segObserver = new ResizeObserver(() => refreshAllSegmented(document));
    scope.querySelectorAll('.lc-segmented').forEach((s) => segObserver.observe(s));
  }

  if (globalWired) return;
  globalWired = true;

  wireDynamicOptics();
  window.addEventListener('resize', () => refreshAllSegmented(document), { passive: true });
  document.fonts?.ready?.then(() => refreshAllSegmented(document)).catch(() => {});

  document.addEventListener('click', (e) => {
    const segBtn = e.target.closest('.lc-segmented > button');
    if (segBtn) {
      const seg = segBtn.parentElement;
      seg.querySelectorAll(':scope > button').forEach((b) => {
        b.setAttribute(b.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed', String(b === segBtn));
      });
      updateSegmented(seg);
      triggerDetent('normal');
      seg.dispatchEvent(new CustomEvent('lc:select', {
        bubbles: true,
        detail: { value: segBtn.dataset.value ?? segBtn.textContent.trim() }
      }));
      return;
    }

    const sw = e.target.closest('.lc-switch');
    if (sw) {
      const next = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(next));
      triggerDetent('normal');
      sw.dispatchEvent(new CustomEvent('lc:toggle', { bubbles: true, detail: { checked: next } }));
      return;
    }

    const openBtn = e.target.closest('[data-modal-open]');
    if (openBtn) {
      triggerDetent('normal');
      openModal(openBtn.dataset.modalOpen);
      return;
    }

    const closeBtn = e.target.closest('[data-modal-close]');
    if (closeBtn) {
      closeModal(closeBtn);
      return;
    }
    if (e.target.classList.contains('lc-modal-backdrop')) {
      closeModal(e.target);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = [...document.querySelectorAll('.lc-modal-backdrop:not([hidden])')].pop();
      if (open) closeModal(open);
    }
  });
}
