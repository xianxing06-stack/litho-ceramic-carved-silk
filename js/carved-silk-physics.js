/**
 * Unified Precision Physics Engine — Litho-Ceramic & Carved Silk v2
 * Zero-dependency ES module handling: system/theme/accent switching,
 * WebGL2 optical surface synchronization, rotary aperture bezel detents,
 * segmented controls, focus-safe modals, toasts, and optional haptic audio.
 */
import {
  initOpticalEngine, updateOpticalState, setSurfacePointer,
  setSurfaceRotation, setHapticsEnabled as setEngineHaptics, triggerDetent
} from './optical-engine.js';

const SYSTEMS = ['litho-ceramic', 'carved-silk'];
const THEMES = ['obsidian', 'alabaster'];
const ACCENTS = ['titanium-gold', 'brushed-bronze', 'gunmetal-blue', 'brass', 'titanium', 'copper', 'jade'];
const TONES = ['default', 'accent', 'success', 'warning', 'error', 'info'];
const KEYS = {
  system: 'cs.system',
  theme: 'cs.theme',
  accent: 'cs.accent',
  angle: 'cs.lightAngle',
  elevation: 'cs.elevation',
  chamfer: 'cs.chamfer',
  grain: 'cs.grain',
  haptics: 'cs.haptics',
};
const DEFAULTS = {
  system: 'litho-ceramic',
  theme: 'obsidian',
  accent: 'titanium-gold',
  angle: 135,
  elevation: 42,
  chamfer: 1,
  grain: true,
  haptics: false,
};
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const memory = new Map();
const state = { ...DEFAULTS };
const modalOpeners = new WeakMap();

const root = () => document.documentElement;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function read(key, fallback) {
  try {
    const v = window.localStorage.getItem(key);
    if (v !== null) return v;
  } catch { /* storage blocked */ }
  return memory.has(key) ? memory.get(key) : fallback;
}

function write(key, value) {
  memory.set(key, String(value));
  try { window.localStorage.setItem(key, String(value)); } catch { /* memory only */ }
}

function syncControls() {
  const groups = new Set();
  document.querySelectorAll('[data-set-system]').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.setSystem === state.system));
    const g = btn.closest('.cs-segmented');
    if (g) groups.add(g);
  });
  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    const on = btn.dataset.setTheme === state.theme;
    btn.setAttribute('aria-checked', String(on));
    if (btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', String(on));
    const g = btn.closest('.cs-segmented');
    if (g) groups.add(g);
  });
  groups.forEach(updateSegmentedControl);
  document.querySelectorAll('[data-set-accent]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.setAccent === state.accent));
  });
  document.querySelectorAll('[data-set-haptics]').forEach((btn) => {
    btn.setAttribute('aria-checked', String(state.haptics));
  });
}

export function setSystem(system) {
  if (!SYSTEMS.includes(system)) return state.system;
  state.system = system;
  root().dataset.system = system;
  write(KEYS.system, system);
  const valid = system === 'litho-ceramic'
    ? ['titanium-gold', 'brushed-bronze', 'gunmetal-blue']
    : ['brass', 'titanium', 'copper', 'jade'];
  if (!valid.includes(state.accent)) {
    state.accent = valid[0];
    root().dataset.accent = state.accent;
    write(KEYS.accent, state.accent);
  }
  syncControls();
  updateOpticalState({ system });
  document.dispatchEvent(new CustomEvent('cs:system', { detail: { system, accent: state.accent } }));
  return system;
}

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return state.theme;
  state.theme = theme;
  root().dataset.theme = theme;
  write(KEYS.theme, theme);
  syncControls();
  updateOpticalState({ theme });
  return theme;
}

export function setAccent(accent) {
  if (!ACCENTS.includes(accent)) return state.accent;
  state.accent = accent;
  root().dataset.accent = accent;
  write(KEYS.accent, accent);
  syncControls();
  updateOpticalState({ accent });
  return accent;
}

export function setLightAngle(deg) {
  const parsed = Number(deg);
  if (!Number.isFinite(parsed)) return state.angle;
  const angle = ((parsed % 360) + 360) % 360;
  state.angle = angle;
  root().style.setProperty('--cs-light-angle', `${angle}deg`);
  write(KEYS.angle, angle);
  updateOpticalState({ angle });
  return angle;
}

export function setLightElevation(deg) {
  const parsed = Number(deg);
  const elevation = clamp(Number.isFinite(parsed) ? parsed : DEFAULTS.elevation, 15, 78);
  state.elevation = elevation;
  write(KEYS.elevation, elevation);
  updateOpticalState({ elevation });
  return elevation;
}

export function setChamferIntensity(val) {
  const parsed = Number(val);
  const value = clamp(Number.isFinite(parsed) ? parsed : DEFAULTS.chamfer, 0.35, 1.8);
  state.chamfer = value;
  root().style.setProperty('--cs-chamfer-intensity', String(value));
  write(KEYS.chamfer, value);
  updateOpticalState({ intensity: value });
  return value;
}

export function setGrainEnabled(enabled) {
  state.grain = Boolean(enabled);
  root().classList.toggle('cs-grain-off', !state.grain);
  write(KEYS.grain, state.grain ? '1' : '0');
  updateOpticalState({ grain: state.grain });
  return state.grain;
}

export function setHapticsEnabled(enabled) {
  state.haptics = Boolean(enabled);
  setEngineHaptics(state.haptics);
  write(KEYS.haptics, state.haptics ? '1' : '0');
  syncControls();
  if (state.haptics) triggerDetent('heavy');
  return state.haptics;
}

export { triggerDetent };

export function updateSegmentedControl(segmented) {
  if (!segmented) return;
  const thumb = segmented.querySelector(':scope > .cs-segmented-thumb');
  const active = segmented.querySelector(':scope > [aria-checked="true"], :scope > [aria-pressed="true"], :scope > .is-active');
  if (!thumb || !active || !active.offsetWidth) return;
  thumb.style.setProperty('--cs-thumb-x', `${active.offsetLeft}px`);
  thumb.style.setProperty('--cs-thumb-w', `${active.offsetWidth}px`);
}

export function refreshSegmentedControls(scope = document) {
  scope.querySelectorAll('.cs-segmented').forEach(updateSegmentedControl);
}

function resolveModal(target) {
  const el = typeof target === 'string' ? document.getElementById(target) : target;
  if (!el?.closest) return null;
  return el.classList.contains('cs-modal-backdrop') ? el : el.closest('.cs-modal-backdrop');
}

function getFocusable(container) {
  return [...container.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
}

export function openModal(target) {
  const backdrop = resolveModal(target);
  if (!backdrop || !backdrop.hidden) return null;
  if (document.activeElement instanceof HTMLElement) modalOpeners.set(backdrop, document.activeElement);
  backdrop.hidden = false;
  const panel = backdrop.querySelector('.cs-modal');
  const next = backdrop.querySelector('[data-autofocus]') || getFocusable(backdrop)[0];
  if (next) next.focus({ preventScroll: true });
  else if (panel) { panel.setAttribute('tabindex', '-1'); panel.focus({ preventScroll: true }); }
  return backdrop;
}

export function closeModal(target) {
  const backdrop = resolveModal(target);
  if (!backdrop || backdrop.hidden) return false;
  backdrop.hidden = true;
  const opener = modalOpeners.get(backdrop);
  modalOpeners.delete(backdrop);
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  return true;
}

export function showToast({ title = '', message = '', tone = 'default', duration = 3800 } = {}) {
  let stack = document.querySelector('.cs-toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'cs-toast-stack';
    stack.id = 'cs-toast-stack';
    stack.setAttribute('aria-live', 'polite');
    stack.setAttribute('aria-relevant', 'additions');
    document.body.appendChild(stack);
  }
  const toast = document.createElement('div');
  toast.className = `cs-toast cs-toast--${TONES.includes(tone) ? tone : 'default'}`;
  toast.setAttribute('role', 'status');
  const strong = document.createElement('strong');
  const span = document.createElement('span');
  strong.textContent = title;
  span.textContent = message;
  toast.append(strong, span);
  stack.append(toast);
  while (stack.children.length > 4) stack.firstElementChild.remove();
  const ttl = Math.max(0, Number(duration) || 0);
  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 260);
  }, ttl);
  return toast;
}

function wireSheen() {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let queued = null;
  let frame = 0;
  const paint = () => {
    frame = 0;
    if (!queued || motion.matches) return;
    const { target, clientX, clientY } = queued;
    queued = null;
    const el = target?.closest?.('[data-cs-sheen]');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = clamp(clientX - rect.left, 0, rect.width);
    const py = clamp(clientY - rect.top, 0, rect.height);
    const deg = (Math.atan2(py - rect.height / 2, px - rect.width / 2) * 180) / Math.PI;
    const rx = px / rect.width;
    const ry = py / rect.height;
    const rim = (deg + 450) % 360;
    el.style.setProperty('--cs-mx', `${(rx * 100).toFixed(2)}%`);
    el.style.setProperty('--cs-my', `${(ry * 100).toFixed(2)}%`);
    el.style.setProperty('--cs-rim-angle', `${rim.toFixed(1)}deg`);
    const canvas = el.querySelector(':scope > canvas.cs-optical-canvas');
    if (canvas) setSurfacePointer(canvas, rx, ry);
    el.dispatchEvent(new CustomEvent('cs:sheen', { bubbles: true, detail: { mx: rx, my: ry, angle: rim } }));
  };
  document.addEventListener('pointermove', (event) => {
    if (motion.matches) return;
    queued = { target: event.target, clientX: event.clientX, clientY: event.clientY };
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
  document.addEventListener('pointerout', (event) => {
    const el = event.target?.closest?.('[data-cs-sheen]');
    if (!el || el.contains(event.relatedTarget)) return;
    ['--cs-mx', '--cs-my', '--cs-rim-angle'].forEach((prop) => el.style.removeProperty(prop));
  });
}

function wireEvents() {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!target?.closest) return;
    const sysButton = target.closest('[data-set-system]');
    if (sysButton) { triggerDetent('heavy'); return void setSystem(sysButton.dataset.setSystem); }
    const themeButton = target.closest('[data-set-theme]');
    if (themeButton) { triggerDetent('normal'); return void setTheme(themeButton.dataset.setTheme); }
    const accentButton = target.closest('[data-set-accent]');
    if (accentButton) { triggerDetent('normal'); return void setAccent(accentButton.dataset.setAccent); }
    const hapticButton = target.closest('[data-set-haptics]');
    if (hapticButton) return void setHapticsEnabled(!state.haptics);
    const opener = target.closest('[data-modal-open]');
    if (opener) {
      triggerDetent('normal');
      const id = opener.dataset.modalOpen === 'monolith-modal-auto'
        ? (state.system === 'carved-silk' ? 'monolith-modal-cs' : 'monolith-modal-lc')
        : opener.dataset.modalOpen;
      return void openModal(id);
    }
    const closer = target.closest('[data-modal-close]');
    if (closer) return void closeModal(closer.closest('.cs-modal-backdrop'));
    if (target.classList.contains('cs-modal-backdrop')) return void closeModal(target);
    const button = target.closest('.cs-segmented-btn, .cs-segmented > [role="radio"], .cs-segmented > [role="tab"]');
    if (!button) return;
    const group = button.parentElement;
    group.querySelectorAll(':scope > .cs-segmented-btn, :scope > [role="radio"], :scope > [role="tab"]').forEach((peer) => {
      peer.setAttribute(peer.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed', String(peer === button));
    });
    updateSegmentedControl(group);
    triggerDetent('normal');
    group.dispatchEvent(new CustomEvent('cs:select', { bubbles: true, detail: { value: button.dataset.value ?? button.textContent.trim() } }));
  });

  document.addEventListener('keydown', (event) => {
    const open = [...document.querySelectorAll('.cs-modal-backdrop:not([hidden])')].pop();
    if (!open) return;
    if (event.key === 'Escape') { event.preventDefault(); closeModal(open); return; }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable(open);
    if (!focusable.length) return void event.preventDefault();
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !open.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
}

function initSegmented() {
  const segments = [...document.querySelectorAll('.cs-segmented')];
  const refresh = () => segments.forEach(updateSegmentedControl);
  refresh();
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(refresh);
    segments.forEach((segment) => observer.observe(segment));
  }
  window.addEventListener('resize', refresh, { passive: true });
  document.fonts?.ready?.then(refresh).catch(() => {});
}

function initRotaryDials() {
  document.querySelectorAll('[data-rotary]').forEach((dial) => {
    if (!dial.hasAttribute('tabindex')) dial.setAttribute('tabindex', '0');
    const min = Number(dial.dataset.min ?? 0);
    const max = Number(dial.dataset.max ?? 24);
    const step = Number(dial.dataset.step ?? 1);
    const unit = dial.dataset.unit ?? '';
    let value = clamp(Number(dial.dataset.value ?? 12), min, max);
    const rotor = dial.querySelector('.cs-rotary-rotor');
    const readout = dial.querySelector('.cs-rotary-val');
    const canvas = dial.querySelector('canvas.cs-optical-canvas');

    const apply = (next, emit = true) => {
      const snapped = clamp(Math.round(next / step) * step, min, max);
      const changed = snapped !== value;
      value = snapped;
      const ratio = (value - min) / Math.max(1, max - min);
      const deg = -135 + ratio * 270;
      dial.dataset.value = String(value);
      dial.setAttribute('aria-valuenow', String(value));
      if (rotor) rotor.style.setProperty('--cs-rot-deg', `${deg.toFixed(1)}deg`);
      if (readout) readout.textContent = `${value}${unit}`;
      if (canvas) setSurfaceRotation(canvas, (deg * Math.PI) / 180);
      if (changed && emit) {
        triggerDetent('normal');
        dial.dispatchEvent(new CustomEvent('cs:rotary', { bubbles: true, detail: { value, deg, ratio } }));
      }
    };

    apply(value, false);
    let dragging = false;
    let startY = 0;
    let startVal = value;

    const wrap = dial.closest('.cs-rotary-wrap');
    if (wrap) {
      wrap.addEventListener('click', (e) => {
        if (!e.target.closest('button, input, a')) dial.focus({ preventScroll: true });
      });
    }

    dial.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      startY = e.clientY;
      startVal = value;
      dial.setPointerCapture?.(e.pointerId);
      dial.focus({ preventScroll: true });
    });
    dial.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = dial.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      if (Math.hypot(dx, dy) > 20) {
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        const norm = ((ang + 540) % 360) - 180;
        const ratio = clamp((norm + 135) / 270, 0, 1);
        apply(min + ratio * (max - min));
      } else {
        const delta = Math.round((startY - e.clientY) / 8) * step;
        apply(startVal + delta);
      }
    });
    const endDrag = () => { dragging = false; };
    dial.addEventListener('pointerup', endDrag);
    dial.addEventListener('pointercancel', endDrag);
    dial.addEventListener('wheel', (e) => {
      e.preventDefault();
      dial.focus({ preventScroll: true });
      apply(value + (e.deltaY < 0 ? step : -step));
    }, { passive: false });
    dial.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); apply(value + step); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); apply(value - step); }
      else if (e.key === 'PageUp') { e.preventDefault(); apply(value + step * 3); }
      else if (e.key === 'PageDown') { e.preventDefault(); apply(value - step * 3); }
      else if (e.key === 'Home') { e.preventDefault(); apply(min); }
      else if (e.key === 'End') { e.preventDefault(); apply(max); }
    });
  });
}

export function initCarvedSilk() {
  const sys = read(KEYS.system, DEFAULTS.system);
  const theme = read(KEYS.theme, DEFAULTS.theme);
  const accent = read(KEYS.accent, DEFAULTS.accent);
  const angle = Number(read(KEYS.angle, DEFAULTS.angle));
  const elevation = Number(read(KEYS.elevation, DEFAULTS.elevation));
  const chamfer = Number(read(KEYS.chamfer, DEFAULTS.chamfer));

  state.accent = ACCENTS.includes(accent) ? accent : DEFAULTS.accent;
  setSystem(SYSTEMS.includes(sys) ? sys : DEFAULTS.system);
  setTheme(THEMES.includes(theme) ? theme : DEFAULTS.theme);
  setAccent(state.accent);
  setLightAngle(Number.isFinite(angle) ? angle : DEFAULTS.angle);
  setLightElevation(Number.isFinite(elevation) ? elevation : DEFAULTS.elevation);
  setChamferIntensity(Number.isFinite(chamfer) ? chamfer : DEFAULTS.chamfer);
  setGrainEnabled(read(KEYS.grain, '1') !== '0');
  setHapticsEnabled(read(KEYS.haptics, '0') === '1');

  const opticalInfo = initOpticalEngine({
    system: state.system,
    theme: state.theme,
    angle: state.angle,
    elevation: state.elevation,
    intensity: state.chamfer,
    grain: state.grain,
  });
  initSegmented();
  initRotaryDials();
  wireSheen();
  wireEvents();
  return { ...state, usesWebGL2: opticalInfo.usesWebGL2 };
}
