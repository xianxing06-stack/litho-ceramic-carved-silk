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
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeCrit = (t) => 1 - Math.pow(1 - t, 3.2);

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
    <!-- Litho-Ceramic: Recessed Matte Ceramic Index Groove + Calm Micro-Lume Bar (zero metallic chrome!) -->
    <g class="lc-needle-lc">
      <rect x="9.3" y="4.5" width="5.4" height="23.5" rx="2.7" fill="var(--lc-recess-deep)" opacity="0.88"/>
      <rect x="10.4" y="5.8" width="3.2" height="20.8" rx="1.6" fill="var(--lc-lume)"/>
      <rect x="11.35" y="7.0" width="1.3" height="18.4" rx="0.65" fill="var(--lc-lume-core)"/>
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

/* ---------- 3-Ring Radial-Tick Rotary Dials (7-Node Masked Static Paths — 0 Style Recalcs!) ---------- */
const TICK_COUNT = 41;
const DIAL_ARC_LEN = 2 * Math.PI * 89 * 0.75; // 270° arc at r=89 -> 419.40px

function buildDialTicks(svg) {
  const maskId = `dm-${++uidSeq}`;
  const cx = 100;
  const cy = 100;
  const etchParts = [];
  const minorParts = [];
  const majorParts = [];
  const allParts = [];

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
    const seg = `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
    etchParts.push(`M${(x1 + 0.75).toFixed(2)} ${(y1 + 0.85).toFixed(2)}L${(x2 + 0.75).toFixed(2)} ${(y2 + 0.85).toFixed(2)}`);
    allParts.push(seg);
    if (isMajor) majorParts.push(seg);
    else minorParts.push(seg);
  }

  const dEtch = etchParts.join('');
  const dMinor = minorParts.join('');
  const dMajor = majorParts.join('');
  const dAll = allParts.join('');

  svg.innerHTML = `<defs><mask id="${maskId}"><circle class="tick-mask-arc" cx="100" cy="100" r="89" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="butt" stroke-dasharray="0 600" transform="rotate(135 100 100)"/></mask></defs>`
    + `<path class="tick-etch" d="${dEtch}"/>`
    + `<path class="tick-base-minor" d="${dMinor}"/>`
    + `<path class="tick-base-major" d="${dMajor}"/>`
    + `<g mask="url(#${maskId})"><path class="tick-halo-all" d="${dAll}"/><path class="tick-lit-minor" d="${dMinor}"/><path class="tick-lit-major" d="${dMajor}"/></g>`;

  return { maskArc: svg.querySelector('.tick-mask-arc') };
}

function syncDialOptics(dial, ratio) {
  const specAngle = 112 + ratio * 64;
  dial.style.setProperty('--lc-spec-angle', `${specAngle.toFixed(1)}deg`);
  dial.style.setProperty('--cs-shimmer-angle', `${(118 + ratio * 24).toFixed(1)}deg`);
  dial.style.setProperty('--cs-shimmer-pos', `${(32 + ratio * 36).toFixed(1)}% ${(30 + ratio * 22).toFixed(1)}%`);
}

function setTextFast(el, txt) {
  if (!el) return;
  const first = el.firstChild;
  if (first && first.nodeType === 3) {
    if (first.nodeValue !== txt) first.nodeValue = txt;
  } else {
    el.textContent = txt;
  }
}

let masterDialRaf = 0;
let masterDialTargets = [];

export function cancelDialAnim(dial) {
  if (dial?._animRaf) {
    cancelAnimationFrame(dial._animRaf);
    dial._animRaf = 0;
  }
  if (masterDialRaf && (!dial || masterDialTargets.includes(dial))) {
    cancelAnimationFrame(masterDialRaf);
    masterDialRaf = 0;
    masterDialTargets.forEach((d) => { if (d._rotor) d._rotor.style.transition = ''; });
    masterDialTargets = [];
  }
}

/* Single master rAF loop for simultaneous dials (0% frame drift between left/right in #compare!) */
export function animateDialsTogether(dials, targetVal, duration = 260) {
  const list = (dials || []).filter(Boolean);
  if (!list.length) return;
  cancelDialAnim();
  list.forEach((d) => cancelDialAnim(d));

  const ref = list[0];
  const min = Number(ref.dataset.min ?? 0);
  const max = Number(ref.dataset.max ?? 100);
  const step = Number(ref.dataset.step ?? 1);
  const target = clamp(Math.round(targetVal / step) * step, min, max);
  const start = ref._val ?? Number(ref.dataset.value ?? 72);

  if (prefersReducedMotion() || Math.abs(target - start) < 0.01 || duration <= 0) {
    list.forEach((d) => setDialValue(d, target, false, true));
    return;
  }

  const targetRatio = (target - min) / Math.max(1, max - min);
  const targetDeg = -135 + targetRatio * 270;
  list.forEach((d) => {
    if (!d._rotor) d._rotor = d.querySelector('.lc-dial-rotor');
    if (!d._valEl) d._valEl = d.querySelector('.lc-dial-value');
    if (d._rotor) {
      d._rotor.style.transition = `transform ${duration}ms var(--lc-ease)`;
      d._rotor.style.transform = `rotate3d(0, 0, 1, ${targetDeg.toFixed(1)}deg)`;
    }
  });

  masterDialTargets = list;
  const t0 = performance.now();
  let lastStepAt = 0;
  const tick = (now) => {
    const p = clamp((now - t0) / duration, 0, 1);
    if (p >= 1) {
      masterDialRaf = 0;
      const doneList = masterDialTargets;
      masterDialTargets = [];
      doneList.forEach((d) => {
        if (d._rotor) d._rotor.style.transition = '';
        d._lastLitCount = -2;
        setDialValue(d, target, false, true);
      });
      return;
    }
    if (now - lastStepAt >= 48) {
      lastStepAt = now;
      const cur = start + (target - start) * easeCrit(p);
      const ratio = (cur - min) / Math.max(1, max - min);
      const disp = Math.round(cur / step) * step;
      const litArc = ratio <= 0 ? 0 : ratio * DIAL_ARC_LEN + 4.5;
      const arcStr = `${litArc.toFixed(1)} 600`;
      // Write the EXACT same integer & arc to ALL dials in the exact same frame!
      for (const d of masterDialTargets) {
        d._val = disp;
        if (d._valEl) setTextFast(d._valEl, `${disp}${d.dataset.unit ?? '%'}`);
        if (d._maskArc) d._maskArc.setAttribute('stroke-dasharray', arcStr);
      }
    }
    masterDialRaf = requestAnimationFrame(tick);
  };
  masterDialRaf = requestAnimationFrame(tick);
}

export function animateDialTo(dial, targetVal, duration = 260) {
  animateDialsTogether([dial], targetVal, duration);
}

export function setDialValue(dial, nextVal, emit = false, forceFlush = false) {
  if (!dial) return;
  const min = Number(dial.dataset.min ?? 0);
  const max = Number(dial.dataset.max ?? 100);
  const step = Number(dial.dataset.step ?? 1);
  const unit = dial.dataset.unit ?? '%';
  const prev = dial._val ?? Number(dial.dataset.value ?? 72);
  const snapped = clamp(Math.round(nextVal / step) * step, min, max);
  if (dial._initialized && snapped === prev && !dial._forceSync && !forceFlush) return;
  dial._initialized = true;
  dial._val = snapped;

  const ratio = (snapped - min) / Math.max(1, max - min);
  const deg = -135 + ratio * 270;

  if (!dial._dragging) {
    dial.dataset.value = String(snapped);
    dial.setAttribute('aria-valuenow', String(snapped));
  }

  if (!dial._rotor) dial._rotor = dial.querySelector('.lc-dial-rotor');
  if (!dial._valEl) dial._valEl = dial.querySelector('.lc-dial-value');
  // 120Hz Zero-Layout Direct GPU Transform (runs every single drag event with 0 reflow!)
  if (dial._rotor) dial._rotor.style.transform = `rotate3d(0, 0, 1, ${deg.toFixed(1)}deg)`;

  if (!dial._touchDragging) {
    syncDialOptics(dial, ratio);
  }

  // During active touch drag, throttle text layout + SVG mask repaint to ~25Hz (40ms) while needle tracks at 120Hz; flush 100% on release!
  const now = performance.now();
  const shouldPaintSecondary = forceFlush || !dial._touchDragging || (now - (dial._lastPaintAt || 0) >= 40);
  if (shouldPaintSecondary) {
    dial._lastPaintAt = now;
    if (dial._valEl) setTextFast(dial._valEl, `${snapped}${unit}`);
    const litCount = ratio > 0 ? Math.round(ratio * (TICK_COUNT - 1)) : -1;
    if (litCount !== (dial._lastLitCount ?? -2)) {
      dial._lastLitCount = litCount;
      if (dial._maskArc) {
        const litArc = litCount < 0 ? 0 : (litCount / (TICK_COUNT - 1)) * DIAL_ARC_LEN + 4.5;
        dial._maskArc.setAttribute('stroke-dasharray', `${litArc.toFixed(1)} 600`);
      }
    }
  }

  if (emit && snapped !== prev) {
    triggerDetent('normal');
    dial.dispatchEvent(new CustomEvent('lc:dial', {
      bubbles: true,
      detail: { value: snapped, ratio, deg, dragging: Boolean(dial._dragging) }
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
      dial._maskArc = built.maskArc;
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
    let startVal = dial._val ?? 72;
    let moveRaf = 0;
    let pendingPt = null;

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
      cancelDialAnim(dial);
      dragging = true;
      dial._dragging = true;
      dial._touchDragging = e.pointerType === 'touch' || window.matchMedia('(pointer: coarse)').matches;
      const rect = dial.getBoundingClientRect();
      cachedCx = rect.left + rect.width / 2;
      cachedCy = rect.top + rect.height / 2;
      startY = e.clientY;
      startVal = dial._val ?? Number(dial.dataset.value ?? 72);
      // Direct inline transition disable — avoids .is-dragging class style recalc on subtree!
      if (dial._rotor) dial._rotor.style.transition = 'none';
      dial.setPointerCapture?.(e.pointerId);
      if (e.pointerType !== 'touch') dial.focus({ preventScroll: true });
      if (Math.hypot(e.clientX - cachedCx, e.clientY - cachedCy) > 36) {
        applyPointer(e.clientX, e.clientY);
      }
    });

    dial.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      // Apply immediately inside Chrome's vsync-aligned pointermove (zero extra rAF frame latency!)
      applyPointer(e.clientX, e.clientY);
    });

    const endDrag = () => {
      if (!dragging) return;
      const wasTouch = dial._touchDragging;
      dragging = false;
      dial._dragging = false;
      dial._touchDragging = false;
      if (dial._rotor) dial._rotor.style.transition = '';
      const curVal = dial._val ?? Number(dial.dataset.value ?? 72);
      setDialValue(dial, curVal, false, true);
      if (wasTouch) {
        syncDialOptics(dial, (curVal - min) / Math.max(1, max - min));
      }
      dial.dispatchEvent(new CustomEvent('lc:dial-end', { bubbles: true, detail: { value: curVal } }));
    };
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);

    dial.addEventListener('wheel', (e) => {
      e.preventDefault();
      dial.focus({ preventScroll: true });
      const cur = dial._val ?? Number(dial.dataset.value ?? 72);
      setDialValue(dial, cur + (e.deltaY < 0 ? step * 2 : -step * 2), true);
    }, { passive: false });

    dial.addEventListener('keydown', (e) => {
      const cur = dial._val ?? Number(dial.dataset.value ?? 72);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); setDialValue(dial, cur + step, true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); setDialValue(dial, cur - step, true); }
      else if (e.key === 'PageUp') { e.preventDefault(); setDialValue(dial, cur + step * 5, true); }
      else if (e.key === 'PageDown') { e.preventDefault(); setDialValue(dial, cur - step * 5, true); }
      else if (e.key === 'Home') { e.preventDefault(); setDialValue(dial, min, true); }
      else if (e.key === 'End') { e.preventDefault(); setDialValue(dial, max, true); }
    });
  });
}

/* ---------- Milled Ceramic Track Sliders (Direct GPU Transform — Zero CSS-Var / Range Shadow-DOM Recalc!) ---------- */
export function cancelSliderAnim() {
  /* Slider glides run 100% natively on CSS GPU compositor (zero JS rAF loops!) */
}

export function animateSliderTo(input, targetVal) {
  if (!input) return;
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const target = clamp(Number(targetVal), min, max);
  const wrap = input._wrap || input.closest('.lc-slider-wrap');
  // Ensure CSS GPU transition is active so thumb + fill glide at native 120Hz on compositor thread!
  if (wrap?._thumb) wrap._thumb.style.transition = '';
  if (wrap?._fill) wrap._fill.style.transition = '';
  input.value = String(target);
  input._liveVal = target;
  syncSlider(input, 0, target, true);
}

export function syncSlider(input, widthOverride = 0, valOverride = null, forceText = false) {
  const wrap = input?._wrap || input?.closest('.lc-slider-wrap');
  if (!wrap) return;
  input._wrap = wrap;
  if (!wrap._thumb) wrap._thumb = wrap.querySelector('.lc-slider-thumb');
  if (!wrap._fill) wrap._fill = wrap.querySelector('.lc-slider-fill');

  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const val = valOverride !== null ? valOverride : (input._scrubbing && input._liveVal !== undefined ? input._liveVal : Number(input.value || 0));
  const ratio = clamp((val - min) / Math.max(1, max - min), 0, 1);
  const w = widthOverride || wrap._width || wrap.clientWidth;

  if (w > 44) {
    wrap._width = w;
    const travel = w - 44;
    const railW = Math.max(1, w - 22);
    const thumbX = ratio * travel;
    const fillScale = clamp((11 + thumbX) / railW, 0, 1);
    if (wrap._thumb) {
      wrap._thumb.style.transform = input._scrubbing
        ? `translate3d(${thumbX.toFixed(1)}px, -50%, 0) scale(0.96)`
        : `translate3d(${thumbX.toFixed(1)}px, -50%, 0)`;
    }
    if (wrap._fill) {
      wrap._fill.style.transform = `scaleX(${fillScale.toFixed(4)})`;
    }
  } else if (wrap._fill) {
    wrap._fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  if (!input._outEl) input._outEl = input.closest('.lc-slider-group')?.querySelector('.lc-slider-val') || null;
  if (input._outEl) {
    const now = performance.now();
    if (forceText || !input._scrubbing || (now - (input._lastTextAt || 0) >= 40)) {
      input._lastTextAt = now;
      const txt = `${Math.round(val)}${input.dataset.unit ?? '%'}`;
      if (input._lastTxt !== txt) {
        input._lastTxt = txt;
        setTextFast(input._outEl, txt);
      }
    }
  }
}

export function refreshAllSliders(scope = document) {
  scope.querySelectorAll('.lc-slider-input').forEach((inp) => {
    const wrap = inp._wrap || inp.closest('.lc-slider-wrap');
    if (wrap && wrap.clientWidth > 44) {
      wrap._width = wrap.clientWidth;
      syncSlider(inp, wrap._width);
    }
  });
}

let sliderObserver = null;

export function initSliders(scope = document) {
  if (typeof ResizeObserver === 'function' && !sliderObserver) {
    sliderObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 44) {
          entry.target._width = w;
          const inp = entry.target._input || entry.target.querySelector('.lc-slider-input');
          if (inp) syncSlider(inp, w);
        }
      }
    });
  }

  scope.querySelectorAll('.lc-slider-input').forEach((input) => {
    if (input._wired) return;
    input._wired = true;
    const wrap = input.closest('.lc-slider-wrap');
    input._wrap = wrap;
    if (wrap) wrap._input = input;
    syncSlider(input);

    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const step = Number(input.step || 1);

    input.addEventListener('input', () => {
      if (!input._scrubbing) syncSlider(input);
    });

    if (!wrap) return;
    sliderObserver?.observe(wrap);

    let scrubbing = false;
    let cachedRect = null;
    let lastVal = Number(input.value || 0);
    let downX = 0;
    let dragged = false;

    const setDirectTransition = (direct) => {
      const t = direct ? 'none' : '';
      if (wrap._thumb && wrap._thumb.style.transition !== t) wrap._thumb.style.transition = t;
      if (wrap._fill && wrap._fill.style.transition !== t) wrap._fill.style.transition = t;
    };

    const valueAtClientX = (clientX) => {
      if (!cachedRect || cachedRect.width <= 44) return lastVal;
      const ratio = clamp((clientX - (cachedRect.left + 22)) / (cachedRect.width - 44), 0, 1);
      const raw = min + ratio * (max - min);
      return clamp(Math.round(raw / step) * step, min, max);
    };

    const updateFromClientX = (clientX, allowCssGlide = false) => {
      if (!cachedRect || cachedRect.width <= 44) return;
      const snapped = valueAtClientX(clientX);
      if (snapped === lastVal) return;
      lastVal = snapped;
      input._liveVal = snapped;
      // Tap-to-seek uses native GPU CSS transition; continuous drag disables transition for 120Hz zero-lag!
      setDirectTransition(!allowCssGlide);
      syncSlider(input, cachedRect.width, snapped, allowCssGlide);
      triggerDetent('normal');
      input.dispatchEvent(new CustomEvent('lc:slider', { bubbles: true, detail: { value: snapped, scrubbing: true } }));
    };

    wrap.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      scrubbing = true;
      dragged = false;
      downX = e.clientX;
      input._scrubbing = true;
      cachedRect = wrap.getBoundingClientRect();
      wrap._width = cachedRect.width;
      lastVal = Number(input.value || 0);
      input._liveVal = lastVal;
      wrap.setPointerCapture?.(e.pointerId);
      // Keep native CSS GPU glide for tap-to-seek on initial press
      setDirectTransition(false);
      updateFromClientX(e.clientX, true);
    });

    wrap.addEventListener('pointermove', (e) => {
      if (!scrubbing) return;
      if (!dragged && Math.abs(e.clientX - downX) > 3) {
        dragged = true;
        setDirectTransition(true);
      }
      updateFromClientX(e.clientX, false);
    });

    const endScrub = () => {
      if (!scrubbing) return;
      scrubbing = false;
      input._scrubbing = false;
      const finalVal = lastVal;
      setDirectTransition(false);
      input.value = String(finalVal);
      syncSlider(input, cachedRect?.width || wrap._width || 0, finalVal, true);
      cachedRect = null;
      input.dispatchEvent(new CustomEvent('lc:slider-end', { bubbles: true, detail: { value: finalVal } }));
    };
    wrap.addEventListener('pointerup', endScrub);
    wrap.addEventListener('pointercancel', endScrub);
  });
}

/* ---------- Unified Dynamic Optical Sheen Tracker (Desktop Fine-Pointer Only, Zero :root Thrash) ---------- */
function wireDynamicOptics() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!fineHover.matches) return;
  let rafId = 0;
  let pending = null;
  let lastX = -999;
  let lastY = -999;

  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || reduced.matches || !fineHover.matches) return;
    if (Math.abs(e.clientX - lastX) < 3 && Math.abs(e.clientY - lastY) < 3) return;
    lastX = e.clientX;
    lastY = e.clientY;
    pending = { target: e.target, x: e.clientX, y: e.clientY };
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      if (!pending) return;
      const { target, x, y } = pending;
      pending = null;

      // Local optical surface ONLY (never mutate documentElement on pointermove!)
      const local = target?.closest?.('.lc-dial, .lc-tile[aria-pressed="true"], .lc-btn-lume');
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
  if (el._closeTimer) { clearTimeout(el._closeTimer); el._closeTimer = 0; }
  el.classList.remove('is-closing');
  if (document.activeElement instanceof HTMLElement) modalOpeners.set(el, document.activeElement);
  el.hidden = false;
  const focusEl = el.querySelector('[data-autofocus]') || el.querySelector(FOCUSABLE);
  focusEl?.focus({ preventScroll: true });
}

export function closeModal(el) {
  const backdrop = typeof el === 'string' ? document.getElementById(el) : el?.closest?.('.lc-modal-backdrop') || el;
  if (!backdrop || backdrop.hidden || backdrop.classList.contains('is-closing')) return;
  const finish = () => {
    backdrop.classList.remove('is-closing');
    backdrop.hidden = true;
    backdrop._closeTimer = 0;
    modalOpeners.get(backdrop)?.focus({ preventScroll: true });
  };
  if (prefersReducedMotion()) {
    finish();
    return;
  }
  backdrop.classList.add('is-closing');
  backdrop._closeTimer = window.setTimeout(finish, 200);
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
    if (!segObserver) {
      segObserver = new ResizeObserver((entries) => {
        for (const entry of entries) updateSegmented(entry.target);
      });
    }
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
