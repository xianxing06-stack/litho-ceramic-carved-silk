import {
  initLithoEngine, refreshAllSegmented, refreshAllSliders, setDialValue, animateDialsTogether,
  syncSlider, animateSliderTo, setHapticsEnabled, isHapticsEnabled, triggerDetent, showToast, closeModal
} from './litho-engine.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- Shared System Control State (Synced across Dual Handsets!) ---------- */
const TAB_PRESETS = {
  General: {
    dialLabel: 'System Level',
    dialVal: 72,
    s1Name: 'Brightness', s1Val: 68,
    s2Name: 'Volume', s2Val: 45,
    tiles: [
      { id: 'focus', title: 'Focus', onSub: 'ACTIVE', offSub: 'OFF', on: true },
      { id: 'sync', title: 'Sync', onSub: 'SYNCED', offSub: 'STANDBY', on: false },
      { id: 'haptics', title: 'Haptics', onSub: 'ON', offSub: 'OFF', on: true },
      { id: 'eco', title: 'Eco', onSub: 'ACTIVE', offSub: 'OFF', on: false }
    ]
  },
  Audio: {
    dialLabel: 'Master Gain',
    dialVal: 64,
    s1Name: 'Spatial Depth', s1Val: 74,
    s2Name: 'Sub Balance', s2Val: 52,
    tiles: [
      { id: 'focus', title: 'ANC', onSub: 'ACTIVE', offSub: 'OFF', on: true },
      { id: 'sync', title: 'Hi-Res', onSub: '96KHZ', offSub: '48KHZ', on: true },
      { id: 'haptics', title: 'Haptics', onSub: 'ON', offSub: 'OFF', on: true },
      { id: 'eco', title: 'Night Mode', onSub: 'ON', offSub: 'OFF', on: false }
    ]
  },
  Display: {
    dialLabel: 'Luminance',
    dialVal: 80,
    s1Name: 'Contrast', s1Val: 86,
    s2Name: 'Warmth', s2Val: 38,
    tiles: [
      { id: 'focus', title: 'TrueTone', onSub: 'ACTIVE', offSub: 'OFF', on: true },
      { id: 'sync', title: '120Hz Pro', onSub: 'LOCKED', offSub: '60HZ', on: true },
      { id: 'haptics', title: 'Haptics', onSub: 'ON', offSub: 'OFF', on: true },
      { id: 'eco', title: 'Low Power', onSub: 'ACTIVE', offSub: 'OFF', on: false }
    ]
  }
};

const appState = {
  system: 'carved-silk',
  theme: 'light',
  lume: 'ice',
  layout: 'dual',
  view: 'control',
  tab: 'General',
  dock: 'Controls'
};

document.documentElement.classList.add('is-booting');
initLithoEngine();

function triggerEnterAnim(el) {
  if (!el || document.documentElement.classList.contains('is-booting')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.classList.remove('is-entering');
  // Wait 1 rAF so DOM/layout settles BEFORE frame 1 of the GPU entrance (zero first-frame stutter!)
  requestAnimationFrame(() => {
    el.classList.add('is-entering');
    clearTimeout(el._enterTimer);
    el._enterTimer = setTimeout(() => el.classList.remove('is-entering'), 280);
  });
}

/* ---------- System, Theme, Lume Accent, Haptics & Studio Views ---------- */
let themeFadeTimer = 0;

function runSmoothTransition(fn, animate) {
  // Commit DOM & text changes immediately in 1 frame (NEVER crossfade old/new text with startViewTransition!)
  fn();
  if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.remove('is-theme-fade');
    requestAnimationFrame(() => {
      document.documentElement.classList.add('is-theme-fade');
      window.clearTimeout(themeFadeTimer);
      themeFadeTimer = window.setTimeout(() => document.documentElement.classList.remove('is-theme-fade'), 200);
    });
  }
}

function syncHandsetMetadata() {
  const isSilk = appState.system === 'carved-silk';
  const p = $('#handset-primary');
  const s = $('#handset-secondary');
  if (p) {
    p.dataset.system = appState.system;
    p.dataset.theme = appState.layout === 'dual' ? (isSilk ? 'light' : 'dark') : appState.theme;
  }
  if (s) {
    s.dataset.system = appState.system;
    s.dataset.theme = isSilk ? 'dark' : 'light';
  }
  const cmpLc = $('#compare-lc');
  const cmpCs = $('#compare-cs');
  if (cmpLc) { cmpLc.dataset.system = 'litho-ceramic'; cmpLc.dataset.theme = appState.theme; }
  if (cmpCs) { cmpCs.dataset.system = 'carved-silk'; cmpCs.dataset.theme = appState.theme; }

  const cap1 = $('#handset-primary-cap');
  const cap2 = $('#handset-secondary-cap');
  if (cap1) {
    if (isSilk) {
      const t1 = p?.dataset.theme === 'dark' ? 'Obsidian · Volcanic Stone & Jet Satin' : 'Alabaster · Warm Limestone & Silk';
      cap1.textContent = t1;
    } else {
      const t1 = p?.dataset.theme === 'light' ? 'Alumina Porcelain · Unglazed Light' : 'SiC Dark · Silicon Carbide';
      cap1.textContent = t1;
    }
  }
  if (cap2) {
    cap2.textContent = isSilk ? 'Obsidian · Volcanic Stone & Jet Satin' : 'Alumina Porcelain · Unglazed Light';
  }
  const cmpLcCap = $('#compare-lc-cap');
  const cmpCsCap = $('#compare-cs-cap');
  if (cmpLcCap) cmpLcCap.textContent = appState.theme === 'light' ? 'System A · Litho-Ceramic (Porcelain)' : 'System A · Litho-Ceramic (SiC Dark)';
  if (cmpCsCap) cmpCsCap.textContent = appState.theme === 'light' ? 'System B · Carved Silk v2 (Alabaster)' : 'System B · Carved Silk v2 (Obsidian)';

  // Sync per-handset Home screen copy so Carved Silk never leaks Litho OS / Ceramic wording (even inside #compare!)
  $$('.handset-root').forEach((root) => {
    const silk = root.dataset.system === 'carved-silk';
    const node = root.querySelector('[data-home-node]');
    if (node) node.textContent = silk ? 'ATELIER NODE · CARVED OS' : 'ACTIVE NODE · LITHO OS';
    const bus = root.querySelector('[data-home-bus]');
    if (bus) bus.textContent = silk ? 'Atelier Silk Bus' : 'Ceramic Core Bus';
    const prof = root.querySelector('[data-home-profile]');
    if (prof) prof.textContent = silk ? 'Atelier Reference · Master' : 'Ceramic Reference · Master';
  });
}

function syncSystemCopy() {
  const isSilk = appState.system === 'carved-silk';
  const isLight = appState.theme === 'light';

  const brandSub = $('#studio-brand-sub');
  if (brandSub) {
    brandSub.textContent = isSilk
      ? (isLight ? 'ALABASTER · TAUT SATIN · JEWEL SOCKETS' : 'OBSIDIAN · TAUT SATIN · JEWEL SOCKETS')
      : (isLight ? 'PORCELAIN · UNGLAZED CERAMIC · MICRO-LUME' : 'SIC DARK · SINTERED CERAMIC · MICRO-LUME');
  }

  const plateBtn = $('#kit-plate-btn');
  if (plateBtn) {
    const label = isSilk ? (isLight ? 'Alabaster Plinth' : 'Obsidian Plinth') : 'Ceramic Plate';
    plateBtn.textContent = label;
    plateBtn.dataset.kitAction = label;
  }

  const sliderLabel = $('#kit-slider-label');
  if (sliderLabel) sliderLabel.textContent = isSilk ? 'Gold-Rail Channel Slider' : 'Milled Track Slider';

  const tilesTitle = $('#kit-tiles-title');
  if (tilesTitle) tilesTitle.textContent = isSilk ? 'Jewel Socket Tiles & Switches' : 'Micro-Lume Tiles & Switches';

  const tilesNote = $('#kit-tiles-note');
  if (tilesNote) tilesNote.textContent = isSilk ? '12-Facet Jewel Socket' : '5px Recessed Slit';

  const inputTitle = $('#kit-input-title');
  if (inputTitle) inputTitle.textContent = isSilk ? 'Recessed Input & Monolith' : 'Milled Input & Floating Monolith';

  const kitInput = $('#kit-input');
  if (kitInput) {
    kitInput.placeholder = isSilk ? 'CS-ATELIER-04 / TOKYO' : 'LC-NODE-04 / TOKYO';
    const cur = kitInput.value.trim();
    if (!cur || cur === 'LC-9600 / MASTER' || cur === 'CS-9600 / ATELIER') {
      kitInput.value = isSilk ? 'CS-9600 / ATELIER' : 'LC-9600 / MASTER';
    }
  }

  const modalTitle = $('#lc-modal-title');
  if (modalTitle) modalTitle.textContent = isSilk ? 'Atelier Control — Carved Monolith' : 'System Control — Monolith';
  const modalBody = $('#lc-modal-body');
  if (modalBody) {
    modalBody.textContent = isSilk
      ? '温白石灰岩（Alabaster）と黒曜石（Obsidian）の重厚な石材スラブに、極細ゴールド面取りとタイトな指向性シャドウを組み合わせた Level +2 浮遊モノリスです。背面を透過・ぼかしせず、素材の密度で空間を分離します。'
      : '背面を透過・ぼかし処理せず、高密度な不透明焼結セラミックプレートと明確なアンビエントオクルージョン、滑らかな一体曲面エッジのみで空間分離した Level +2 浮遊モノリスです。';
  }
}

function applySystem(sys, animate = false) {
  const next = sys === 'litho-ceramic' ? 'litho-ceramic' : 'carved-silk';
  const changed = appState.system !== next;

  const commit = () => {
    appState.system = next;
    const isSilk = next === 'carved-silk';
    document.documentElement.dataset.system = next;

    $('#studio-brand-name').textContent = isSilk ? 'CARVED SILK v2' : 'LITHO-CERAMIC';
    $('#theme-dark-btn').textContent = isSilk ? 'Obsidian' : 'SiC Dark';
    $('#theme-light-btn').textContent = isSilk ? 'Alabaster' : 'Porcelain';
    const lumeDots = $('#studio-lume-dots');
    if (lumeDots) {
      lumeDots.classList.toggle('is-hidden', isSilk);
      lumeDots.setAttribute('aria-hidden', String(isSilk));
    }

    $('#v1-eyebrow').textContent = isSilk ? '01 · Carved Silk v2 Mobile Reference' : '01 · Litho-Ceramic Mobile Reference';
    $('#v1-title').textContent = isSilk ? 'System Control — Alabaster & Obsidian' : 'System Control — SiC Dark & Alumina Porcelain';
    $('#v1-desc').textContent = isSilk
      ? '温白石灰岩（Alabaster）と黒曜石（Obsidian）の緻密な石目に、ピンと張ったシルクシャルムーズの滑らかな真珠光沢とジュエルソケットを融合したモバイルリファレンスUIです。左右の端末はリアルタイム同期しています。'
      : '焼結セラミックの不透明マットサーフェス、エンドミル切削による凹部チャネル、3層構造の精密ロータリーダイヤル、極細マイクロルミ・スリットを実機操作できるリファレンスUIです。左右の端末はリアルタイム同期しています。';
    $('#v2-title').textContent = isSilk ? 'Carved Silk v2 プリミティブ集' : 'Litho-Ceramic プリミティブ集';
    $('#spec-title').textContent = isSilk ? 'Carved Silk v2 Architecture' : 'Litho-Ceramic Architecture';
    $('#spec-dl').innerHTML = isSilk
      ? '<div><dt>Stone Slab</dt><dd>#F4EFE6 / #1B1A19</dd></div><div><dt>Active Silk</dt><dd>Taut Charmeuse (Zero Wrinkle)</dd></div><div><dt>ON / OFF State</dt><dd>Gemstone / Empty Socket</dd></div><div><dt>Hardware</dt><dd>Brushed Gold · Ruby Needle</dd></div><div><dt>Shadow Depth</dt><dd>Tight 45° Hard Edge</dd></div><div><dt>Backdrop Blur</dt><dd>0 px (Opaque)</dd></div>'
      : '<div><dt>Level 0 Base Slab</dt><dd>#202124 / #F3F1EB</dd></div><div><dt>Level -1 Recess</dt><dd>#141517 / #E2DFD6</dd></div><div><dt>Level +1 Plate</dt><dd>1px 45° Chamfer</dd></div><div><dt>Micro-Lume</dt><dd>5px Recessed Slit</dd></div><div><dt>Backdrop Blur</dt><dd>0 px (Opaque)</dd></div><div><dt>Motion Curve</dt><dd>0.16, 1, 0.3, 1</dd></div>';

    const sysSeg = $('#studio-sys-seg');
    if (sysSeg) {
      sysSeg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.value === next));
      });
    }
    syncHandsetMetadata();
    syncSystemCopy();
    updateCodeSnippet();
    updateLiveSpec();
    requestAnimationFrame(() => refreshAllSegmented(document));
  };

  runSmoothTransition(commit, animate && changed);
}

function applyTheme(theme, animate = false) {
  const next = theme === 'light' ? 'light' : 'dark';
  const changed = appState.theme !== next;

  const commit = () => {
    appState.theme = next;
    document.documentElement.dataset.theme = appState.theme;
    syncHandsetMetadata();
    syncSystemCopy();
    const seg = $('#studio-theme-seg');
    if (seg) {
      seg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.value === appState.theme));
      });
      requestAnimationFrame(() => refreshAllSegmented(seg.parentElement));
    }
    updateLiveSpec();
  };

  runSmoothTransition(commit, animate && changed);
}

let lumeFadeTimer = 0;
function applyLume(lume, animate = false) {
  const next = ['ice', 'amber', 'emerald'].includes(lume) ? lume : 'ice';
  const changed = appState.lume !== next;
  if (animate && changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('is-lume-fade');
    window.clearTimeout(lumeFadeTimer);
    lumeFadeTimer = window.setTimeout(() => document.documentElement.classList.remove('is-lume-fade'), 360);
  }
  appState.lume = next;
  document.documentElement.dataset.lume = appState.lume;
  $$('[data-set-lume]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setLume === appState.lume)));
  updateLiveSpec();
}

function applyLayout(mode) {
  appState.layout = mode === 'single' ? 'single' : 'dual';
  const stage = $('#handset-stage');
  const specs = $('#stage-specs');
  if (stage) stage.classList.toggle('is-single', appState.layout === 'single');
  if (specs) specs.hidden = appState.layout === 'dual';
  syncHandsetMetadata();
  updateLiveSpec();
  requestAnimationFrame(() => refreshAllSegmented(document));
}

let compareCloned = false;
let deferredSyncDirty = false;

function ensureCompareCloned() {
  if (compareCloned) return;
  compareCloned = true;
  cloneHandsetInto('#compare-lc-slot', 'compare-lc', 'litho-ceramic', appState.theme);
  cloneHandsetInto('#compare-cs-slot', 'compare-cs', 'carved-silk', appState.theme);
  syncHandsetMetadata();
  renderHandsetTab(appState.tab);
  renderHandsetDock(appState.dock);
}

function flushDeferredSync() {
  if (!deferredSyncDirty) return;
  deferredSyncDirty = false;
  const preset = TAB_PRESETS[appState.tab];
  allHandsets().forEach((root) => {
    const d = root.querySelector('[data-role="main-dial"]');
    if (d) setDialValue(d, preset.dialVal, false);
    const s1 = root.querySelector('[data-role="slider-1"]');
    if (s1) { s1.value = String(preset.s1Val); syncSlider(s1); }
    const s2 = root.querySelector('[data-role="slider-2"]');
    if (s2) { s2.value = String(preset.s2Val); syncSlider(s2); }
  });
  updateLiveSpec();
}

function showStudioView(id, updateHash = false, animate = false) {
  const norm = id === 'kit' ? 'components' : id;
  const valid = ['control', 'compare', 'components', 'desktop'];
  const prevView = appState.view;
  appState.view = valid.includes(norm) ? norm : 'control';
  if (appState.view === 'compare') ensureCompareCloned();
  $$('[data-studio-view]').forEach((el) => {
    el.hidden = el.dataset.studioView !== appState.view;
  });
  $$('[data-nav-view]').forEach((b) => {
    b.setAttribute('aria-current', b.dataset.navView === appState.view ? 'page' : 'false');
  });
  if (updateHash && location.hash.slice(1) !== appState.view) {
    history.replaceState(null, '', '#' + appState.view);
  }
  flushDeferredSync();
  const activeViewEl = $(`[data-studio-view="${appState.view}"]`) || document;
  requestAnimationFrame(() => {
    refreshAllSegmented(activeViewEl);
    refreshAllSliders(activeViewEl);
  });
  if (animate && prevView !== appState.view) {
    triggerEnterAnim(activeViewEl);
  }
}

/* ---------- Clone Primary Handset into Dual Twin (Compare Cloned Lazily on First Visit) ---------- */
function cloneHandsetInto(slotSelector, id, system, theme) {
  const primary = $('#handset-primary');
  const slot = $(slotSelector);
  if (!primary || !slot) return null;
  const clone = primary.cloneNode(true);
  clone.id = id;
  clone.dataset.system = system;
  clone.dataset.theme = theme;
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  slot.appendChild(clone);
  initLithoEngine(clone);
  return clone;
}
cloneHandsetInto('#handset-twin-slot', 'handset-secondary', 'carved-silk', 'dark');

function visibleHandsetsForLiveDrag(sourceRoot) {
  // On single-column smartphones (<= 960px), only update the actively touched handset during live drag
  if (window.innerWidth <= 960) return sourceRoot ? [sourceRoot] : [];
  const activeView = $(`[data-studio-view="${appState.view}"]`);
  if (!activeView) return [];
  return $$('.handset-root', activeView);
}

/* ---------- Synchronized Handset Rendering & Events ---------- */
const allHandsets = () => $$('.handset-root');

function renderHandsetTab(tabName, animate = false) {
  appState.tab = TAB_PRESETS[tabName] ? tabName : 'General';
  const preset = TAB_PRESETS[appState.tab];

  const isNarrowMobile = window.innerWidth <= 960;
  const dialsToAnimate = [];
  allHandsets().forEach((root) => {
    const view = root.closest('[data-studio-view]');
    const isVisible = !view || !view.hidden;
    // On single-column smartphones, animate ONLY the primary handset (never an off-screen twin!)
    const doAnim = animate && isVisible && (!isNarrowMobile || root.id !== 'handset-secondary');

    // Sync segmented tab buttons
    const seg = root.querySelector('[data-handset-tabs]');
    if (seg) {
      seg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.value === appState.tab));
      });
      refreshAllSegmented(seg.parentElement);
    }

    // Collect visible dials for ONE master synchronized tween (0% drift between left & right!)
    const dial = root.querySelector('[data-role="main-dial"]');
    if (dial) {
      const lbl = dial.querySelector('.lc-dial-label');
      if (lbl) lbl.textContent = preset.dialLabel;
      if (doAnim) dialsToAnimate.push(dial);
      else setDialValue(dial, preset.dialVal, false, true);
    }

    // Sync sliders (hardware GPU compositor glide on user tab switch!)
    const s1 = root.querySelector('[data-role="slider-1"]');
    const s2 = root.querySelector('[data-role="slider-2"]');
    if (s1) {
      const n1 = s1.closest('.lc-slider-group')?.querySelector('.lc-slider-name');
      if (n1) n1.textContent = preset.s1Name;
      if (doAnim) animateSliderTo(s1, preset.s1Val);
      else { s1.value = String(preset.s1Val); syncSlider(s1, 0, preset.s1Val, true); }
    }
    if (s2) {
      const n2 = s2.closest('.lc-slider-group')?.querySelector('.lc-slider-name');
      if (n2) n2.textContent = preset.s2Name;
      if (doAnim) animateSliderTo(s2, preset.s2Val);
      else { s2.value = String(preset.s2Val); syncSlider(s2, 0, preset.s2Val, true); }
    }

    // Sync 2x2 tiles
    preset.tiles.forEach((t, idx) => {
      const btn = root.querySelector(`[data-tile-idx="${idx}"]`);
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(t.on));
      const titleEl = btn.querySelector('.lc-tile-title');
      const subEl = btn.querySelector('.lc-tile-sub');
      const slit = btn.querySelector('.lc-slit');
      if (titleEl) titleEl.textContent = t.title;
      if (subEl) subEl.textContent = t.on ? t.onSub : t.offSub;
      if (slit) slit.dataset.active = String(t.on);
    });
  });
  if (dialsToAnimate.length) {
    animateDialsTogether(dialsToAnimate, preset.dialVal, 260);
  }
  updateLiveSpec();
}

function renderHandsetDock(dockName, animate = false) {
  const prevDock = appState.dock;
  appState.dock = dockName;
  const titleMap = {
    Home: 'System Overview',
    Controls: 'System Control',
    Activity: 'System Activity',
    Settings: 'System Settings'
  };
  allHandsets().forEach((root) => {
    const titleEl = root.querySelector('.app-title');
    if (titleEl) titleEl.textContent = titleMap[dockName] || 'System Control';
    root.querySelectorAll('[data-dock-screen]').forEach((sc) => {
      const show = sc.dataset.dockScreen === dockName;
      sc.hidden = !show;
      if (show && animate && prevDock !== dockName) {
        const view = root.closest('[data-studio-view]');
        if (!view || !view.hidden) triggerEnterAnim(sc);
      }
    });
    root.querySelectorAll('[data-dock-tab]').forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.dockTab === dockName ? 'page' : 'false');
    });
  });
  requestAnimationFrame(() => refreshAllSegmented(document));
  updateLiveSpec();
}

function syncDesktopFromGeneral(skipSource = null) {
  const gen = TAB_PRESETS.General;
  const deskDial = $('#desk-dial');
  if (deskDial && deskDial !== skipSource) setDialValue(deskDial, gen.dialVal, false);
  const tel = $('#desk-dial-telemetry');
  if (tel) tel.textContent = `${gen.dialVal}% · ${(gen.dialVal * 0.48).toFixed(1)} W`;

  const ds1 = $('#desk-slider-1');
  if (ds1 && ds1 !== skipSource) { ds1.value = String(gen.s1Val); syncSlider(ds1); }
  const ds2 = $('#desk-slider-2');
  if (ds2 && ds2 !== skipSource) { ds2.value = String(gen.s2Val); syncSlider(ds2); }

  [0, 1].forEach((idx) => {
    const t = gen.tiles[idx];
    const btn = $(`[data-desk-tile="${idx}"]`);
    if (!btn || !t) return;
    btn.setAttribute('aria-pressed', String(t.on));
    btn.querySelector('.lc-slit')?.setAttribute('data-active', String(t.on));
    const sub = btn.querySelector('.lc-tile-sub');
    if (sub) sub.textContent = t.on ? (btn.dataset.onText || t.onSub) : (btn.dataset.offText || t.offSub);
  });

  const lv1 = $('#desk-lv-01'), lv2 = $('#desk-lv-02'), lv3 = $('#desk-lv-03');
  if (lv1) lv1.textContent = `${gen.dialVal}%`;
  if (lv2) lv2.textContent = `${gen.s1Val}%`;
  if (lv3) lv3.textContent = `${gen.s2Val}%`;
  refreshDeskRowDetail();
}

function refreshDeskRowDetail() {
  const row = $('[data-desk-row][aria-selected="true"]');
  const info = $('#desk-row-detail');
  if (!row || !info) return;
  const lv = row.querySelector('td.num')?.textContent || '';
  info.textContent = `SELECTED: ${row.dataset.deskRow} · ${row.dataset.deskName} · ${row.dataset.deskSurface} · ${lv}`;
}

function updateLiveSpec() {
  const preset = TAB_PRESETS[appState.tab];
  const isSilk = appState.system === 'carved-silk';
  const specs = $('#stage-specs');
  const live = $('#stage-live-readout');
  if (live && (!specs || !specs.hidden)) {
    const row1 = isSilk
      ? `<div>MATERIAL: <strong>${appState.theme === 'dark' ? 'OBSIDIAN' : 'ALABASTER'}</strong> · FINISH: <strong>TAUT SATIN</strong></div>`
      : `<div>MODE: <strong>${appState.theme === 'dark' ? 'SiC DARK' : 'ALUMINA PORCELAIN'}</strong> · LUME: <strong>${appState.lume.toUpperCase()}</strong></div>`;
    live.innerHTML =
      row1 +
      `<div>SCREEN: <strong>${appState.dock.toUpperCase()}</strong> · TAB: <strong>${appState.tab.toUpperCase()}</strong></div>` +
      `<div>${preset.dialLabel}: <strong>${preset.dialVal}%</strong> · ${preset.s1Name}: <strong>${preset.s1Val}%</strong> · ${preset.s2Name}: <strong>${preset.s2Val}%</strong></div>`;
  }
  // Keep Home overview screen metrics in sync with Controls
  const watts = `${(preset.dialVal * 0.48).toFixed(1)} W`;
  allHandsets().forEach((root) => {
    const hm = root.querySelector('[data-home-level]');
    if (hm) hm.textContent = `${preset.dialVal}%`;
    const hw = root.querySelector('[data-home-watt]');
    if (hw) hw.textContent = watts;
  });
  if (appState.view === 'desktop' || !$('#view-desktop')?.hidden) {
    syncDesktopFromGeneral();
  }
}

// Wire synchronized interactions across ALL handsets (Dual & Compare)
document.addEventListener('lc:select', (e) => {
  if (e.target.id === 'studio-sys-seg') {
    applySystem(e.detail.value, true);
    return;
  }
  if (e.target.id === 'studio-theme-seg') {
    applyTheme(e.detail.value, true);
    return;
  }
  if (e.target.id === 'stage-layout-seg') {
    applyLayout(e.detail.value);
    return;
  }
  if (e.target.matches('[data-handset-tabs]')) {
    renderHandsetTab(e.detail.value, true);
    return;
  }
  if (e.target.id === 'kit-seg') {
    logKit(`Segmented → ${e.detail.value}`);
  }
});

let specRaf = 0;
function scheduleSpecSync() {
  if (specRaf) return;
  specRaf = requestAnimationFrame(() => {
    specRaf = 0;
    updateLiveSpec();
  });
}

document.addEventListener('lc:dial', (e) => {
  const dial = e.target;
  if (dial.dataset.role === 'main-dial') {
    TAB_PRESETS[appState.tab].dialVal = e.detail.value;
    const srcRoot = dial.closest('.handset-root');
    const targets = e.detail.dragging ? visibleHandsetsForLiveDrag(srcRoot) : allHandsets();
    targets.forEach((root) => {
      const peer = root.querySelector('[data-role="main-dial"]');
      if (peer && peer !== dial) setDialValue(peer, e.detail.value, false);
    });
    if (e.detail.dragging) {
      deferredSyncDirty = true;
    } else {
      scheduleSpecSync();
    }
    return;
  }
  if (dial.id === 'kit-dial') {
    logKit(`Rotary Dial → ${e.detail.value}% (${e.detail.deg.toFixed(0)}°)`);
    return;
  }
  if (dial.id === 'desk-dial') {
    TAB_PRESETS.General.dialVal = e.detail.value;
    deferredSyncDirty = true;
    syncDesktopFromGeneral(dial);
    if (!e.detail.dragging) flushDeferredSync();
  }
});

document.addEventListener('lc:dial-end', () => flushDeferredSync());
document.addEventListener('lc:slider-end', () => flushDeferredSync());

function handleSliderUpdate(inp, val, scrubbing) {
  const preset = TAB_PRESETS[appState.tab];
  if (inp.dataset.role === 'slider-1') {
    preset.s1Val = val;
    const srcRoot = inp.closest('.handset-root');
    const targets = scrubbing ? visibleHandsetsForLiveDrag(srcRoot) : allHandsets();
    targets.forEach((root) => {
      const peer = root.querySelector('[data-role="slider-1"]');
      if (peer && peer !== inp) {
        if (!scrubbing) peer.value = String(val);
        syncSlider(peer, 0, val);
      }
    });
    if (scrubbing) deferredSyncDirty = true;
    else scheduleSpecSync();
  } else if (inp.dataset.role === 'slider-2') {
    preset.s2Val = val;
    const srcRoot = inp.closest('.handset-root');
    const targets = scrubbing ? visibleHandsetsForLiveDrag(srcRoot) : allHandsets();
    targets.forEach((root) => {
      const peer = root.querySelector('[data-role="slider-2"]');
      if (peer && peer !== inp) {
        if (!scrubbing) peer.value = String(val);
        syncSlider(peer, 0, val);
      }
    });
    if (scrubbing) deferredSyncDirty = true;
    else scheduleSpecSync();
  } else if (inp.dataset.deskSync === 'slider-1') {
    TAB_PRESETS.General.s1Val = val;
    deferredSyncDirty = true;
    syncDesktopFromGeneral(inp);
    if (!scrubbing) flushDeferredSync();
  } else if (inp.dataset.deskSync === 'slider-2') {
    TAB_PRESETS.General.s2Val = val;
    deferredSyncDirty = true;
    syncDesktopFromGeneral(inp);
    if (!scrubbing) flushDeferredSync();
  } else if (inp.id === 'kit-slider') {
    logKit(`${appState.system === 'carved-silk' ? 'Silk Channel Slider' : 'Ceramic Slider'} → ${val}%`);
  }
}

document.addEventListener('lc:slider', (e) => {
  handleSliderUpdate(e.target, e.detail.value, Boolean(e.detail.scrubbing));
});

document.addEventListener('input', (e) => {
  const inp = e.target;
  if (!inp.classList?.contains('lc-slider-input') || inp._scrubbing) return;
  handleSliderUpdate(inp, Number(inp.value), false);
});

document.addEventListener('lc:toggle', (e) => {
  const sw = e.target;
  const checked = Boolean(e.detail?.checked);
  const label = sw.getAttribute('aria-label') || 'Switch';
  const handset = sw.closest('.handset-root');
  if (handset) {
    allHandsets().forEach((root) => {
      if (root === handset) return;
      const peer = root.querySelector(`.lc-switch[aria-label="${CSS.escape(label)}"]`);
      if (peer) peer.setAttribute('aria-checked', String(checked));
    });
  }
  if (sw.closest('#view-kit')) {
    logKit(`Switch ${label} → ${checked ? 'ON' : 'OFF'}`);
  }
  if (label === 'Micro-Grain Texture') {
    document.documentElement.style.setProperty('--lc-grain-opacity', checked ? '' : '0');
  }
});

document.addEventListener('click', (e) => {
  const navBtn = e.target.closest('[data-nav-view]');
  if (navBtn) {
    triggerDetent('normal');
    showStudioView(navBtn.dataset.navView, true, true);
    return;
  }

  const lumeBtn = e.target.closest('[data-set-lume]');
  if (lumeBtn) {
    triggerDetent('normal');
    applyLume(lumeBtn.dataset.setLume, true);
    return;
  }

  const hapBtn = e.target.closest('#studio-haptics');
  if (hapBtn) {
    const on = !isHapticsEnabled();
    setHapticsEnabled(on);
    hapBtn.setAttribute('aria-checked', String(on));
    hapBtn.querySelector('.lc-slit')?.setAttribute('data-active', String(on));
    $('#studio-haptics-state').textContent = on ? 'ON' : 'OFF';
    showToast('Detent Haptics', on ? '機械式クリック音・振動フィードバックを有効化しました。' : 'ハプティクスをオフにしました。');
    return;
  }

  const tileBtn = e.target.closest('[data-tile-idx]');
  if (tileBtn) {
    const idx = Number(tileBtn.dataset.tileIdx);
    const preset = TAB_PRESETS[appState.tab];
    const t = preset.tiles[idx];
    if (!t) return;
    t.on = !t.on;
    if (t.id === 'haptics') {
      setHapticsEnabled(t.on);
      $('#studio-haptics')?.setAttribute('aria-checked', String(t.on));
      $('#studio-haptics .lc-slit')?.setAttribute('data-active', String(t.on));
      const hs = $('#studio-haptics-state');
      if (hs) hs.textContent = t.on ? 'ON' : 'OFF';
    }
    triggerDetent('normal');
    renderHandsetTab(appState.tab);
    return;
  }

  const standaloneTile = e.target.closest('[data-standalone-tile]');
  if (standaloneTile) {
    const next = standaloneTile.getAttribute('aria-pressed') !== 'true';
    standaloneTile.setAttribute('aria-pressed', String(next));
    standaloneTile.querySelector('.lc-slit')?.setAttribute('data-active', String(next));
    const sub = standaloneTile.querySelector('.lc-tile-sub');
    if (sub) sub.textContent = next ? (standaloneTile.dataset.onText || 'ACTIVE') : (standaloneTile.dataset.offText || 'OFF');
    triggerDetent('normal');
    if (standaloneTile.closest('#view-kit')) {
      logKit(`Tile ${standaloneTile.querySelector('.lc-tile-title')?.textContent} → ${next ? 'ACTIVE' : 'OFF'}`);
    }
    return;
  }

  const dockBtn = e.target.closest('[data-dock-tab]');
  if (dockBtn) {
    triggerDetent('normal');
    renderHandsetDock(dockBtn.dataset.dockTab, true);
    return;
  }

  const backBtn = e.target.closest('[data-phone-back]');
  if (backBtn) {
    triggerDetent('normal');
    if (appState.dock !== 'Controls') renderHandsetDock('Controls');
    else showToast('System Control', '現在トップ階層のコントロール画面を表示しています。');
    return;
  }

  const kitBtn = e.target.closest('[data-kit-action]');
  if (kitBtn) {
    triggerDetent('normal');
    logKit(`Button → ${kitBtn.dataset.kitAction}`);
    showToast(kitBtn.dataset.kitAction, `${appState.system === 'carved-silk' ? 'Carved Silk v2' : 'Litho-Ceramic'} デテント応答を確認しました。`);
    return;
  }

  const deskNav = e.target.closest('[data-desk-nav]');
  if (deskNav) {
    triggerDetent('normal');
    $$('[data-desk-nav]').forEach((b) => {
      const active = b === deskNav;
      b.setAttribute('aria-current', active ? 'page' : 'false');
      b.querySelector('.lc-slit')?.setAttribute('data-active', String(active));
    });
    const sec = deskNav.dataset.deskNav;
    const h = $('#desk-section-title');
    if (h) h.textContent = sec;
    $$('[data-desk-panel]').forEach((p) => {
      const show = p.dataset.deskPanel === sec;
      p.hidden = !show;
      if (show) triggerEnterAnim(p);
    });
    requestAnimationFrame(() => refreshAllSegmented(document));
    return;
  }

  const deskTile = e.target.closest('[data-desk-tile]');
  if (deskTile) {
    const idx = Number(deskTile.dataset.deskTile);
    const t = TAB_PRESETS.General.tiles[idx];
    if (t) {
      t.on = !t.on;
      triggerDetent('normal');
      if (appState.tab === 'General') renderHandsetTab('General');
      else syncDesktopFromGeneral();
    }
    return;
  }

  const deskRow = e.target.closest('[data-desk-row]');
  if (deskRow) {
    triggerDetent('normal');
    $$('[data-desk-row]').forEach((r) => r.setAttribute('aria-selected', String(r === deskRow)));
    refreshDeskRowDetail();
  }
});

/* ---------- Component Kit Action Log & Token Copy ---------- */
let kitCount = 0;
function logKit(msg) {
  kitCount += 1;
  const el = $('#kit-log');
  if (el) el.textContent = `#${String(kitCount).padStart(2, '0')} · ${msg}`;
}

const SNIPPET_LC = `/* Litho-Ceramic Core Tokens (SiC Dark & Alumina Porcelain) */
[data-system="litho-ceramic"][data-theme="dark"] {
  --lc-slab-grad: linear-gradient(155deg, #27282C 0%, #202124 46%, #191A1D 100%);
  --lc-recess: #141517;
  --lc-lume: #6CCBFF;
  --lc-lume-core: #EFFAFF;
}`;
const SNIPPET_CS = `/* Carved Silk v2 Tokens (Alabaster & Obsidian · Taut Satin · Jewel Sockets) */
[data-system="carved-silk"][data-theme="light"] {
  --lc-slab-grad: linear-gradient(155deg, #FAF7F0 0%, #F3EEE4 50%, #EAE3D5 100%);
  --cs-silk-base: #F6F0E4; /* Taut Charmeuse — zero wrinkles */
  --cs-gold: #B08A4B;      /* Hairline brushed gold bezel */
  --cs-socket-bg: #E2DACB; /* Empty stone socket when OFF */
}`;

function updateCodeSnippet() {
  const snippetEl = $('#kit-code-snippet');
  if (snippetEl) snippetEl.textContent = appState.system === 'carved-silk' ? SNIPPET_CS : SNIPPET_LC;
}

$('#kit-copy-btn')?.addEventListener('click', async () => {
  const text = appState.system === 'carved-silk' ? SNIPPET_CS : SNIPPET_LC;
  try {
    await navigator.clipboard.writeText(text);
    showToast('トークンをコピーしました', `${appState.system === 'carved-silk' ? 'Carved Silk v2' : 'Litho-Ceramic'} の基本定義を保存しました。`);
  } catch {
    showToast('コピー完了', 'スニペットを選択してコピーできます。');
  }
});

$('#modal-confirm-btn')?.addEventListener('click', () => {
  closeModal('monolith-modal');
  showToast('設定を適用しました', 'Level +2 浮遊モノリスからシステム設定を更新しました。');
});

window.addEventListener('hashchange', () => showStudioView(location.hash.slice(1)));

/* ---------- Initial Boot ---------- */
applyLume('ice');
applySystem('carved-silk');
applyTheme('light');
applyLayout('dual');
renderHandsetTab('General');
renderHandsetDock('Controls');
showStudioView(location.hash.slice(1) || 'control', false, false);

// Release boot guard after initial paint & font layout so segmented pills never jump on smartphone open!
const releaseBoot = () => {
  requestAnimationFrame(() => {
    refreshAllSegmented(document);
    refreshAllSliders(document);
    requestAnimationFrame(() => document.documentElement.classList.remove('is-booting'));
  });
};
if (document.fonts?.ready) {
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 350))]).then(releaseBoot);
} else {
  releaseBoot();
}
