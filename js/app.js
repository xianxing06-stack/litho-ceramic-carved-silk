import {
  initLithoEngine, refreshAllSegmented, setDialValue, syncSlider,
  setHapticsEnabled, isHapticsEnabled, triggerDetent, showToast, closeModal
} from './litho-engine.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------- Shared System Control State (Synced across Dual Handsets!) ---------- */
const TAB_PRESETS = {
  General: {
    dialLabel: 'SYSTEM LEVEL',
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
    dialLabel: 'MASTER GAIN',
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
    dialLabel: 'LUMINANCE',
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
  theme: 'dark',
  lume: 'ice',
  layout: 'dual',
  view: 'control',
  tab: 'General',
  dock: 'Controls'
};

initLithoEngine();

/* ---------- Theme, Lume Accent, Haptics & Studio Views ---------- */
let themeFadeTimer = 0;

function applyTheme(theme, animate = false) {
  const next = theme === 'light' ? 'light' : 'dark';
  const changed = appState.theme !== next;

  const commit = () => {
    appState.theme = next;
    document.documentElement.dataset.theme = appState.theme;
    const primaryHandset = $('#handset-primary');
    if (primaryHandset) {
      primaryHandset.dataset.theme = appState.layout === 'dual' ? 'dark' : appState.theme;
    }
    const seg = $('#studio-theme-seg');
    if (seg) {
      seg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.value === appState.theme));
      });
      refreshAllSegmented(seg.parentElement);
    }
    updateLiveSpec();
  };

  if (animate && changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(commit);
      return;
    }
    document.documentElement.classList.add('is-theme-fade');
    commit();
    window.clearTimeout(themeFadeTimer);
    themeFadeTimer = window.setTimeout(() => document.documentElement.classList.remove('is-theme-fade'), 400);
    return;
  }
  commit();
}

function applyLume(lume) {
  appState.lume = ['ice', 'amber', 'emerald'].includes(lume) ? lume : 'ice';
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
  const primaryHandset = $('#handset-primary');
  if (primaryHandset) {
    primaryHandset.dataset.theme = appState.layout === 'dual' ? 'dark' : appState.theme;
  }
  const cap = $('#handset-primary-cap');
  if (cap) cap.textContent = appState.layout === 'dual' ? 'SiC Dark · Silicon Carbide' : (appState.theme === 'dark' ? 'SiC Dark · Silicon Carbide' : 'Alumina Porcelain · Light');
  requestAnimationFrame(() => refreshAllSegmented(document));
}

function showStudioView(id) {
  const valid = ['control', 'kit', 'desktop'];
  appState.view = valid.includes(id) ? id : 'control';
  $$('[data-studio-view]').forEach((el) => {
    el.hidden = el.dataset.studioView !== appState.view;
  });
  $$('[data-nav-view]').forEach((b) => {
    b.setAttribute('aria-current', b.dataset.navView === appState.view ? 'page' : 'false');
  });
  requestAnimationFrame(() => refreshAllSegmented(document));
}

/* ---------- Clone Primary Handset into Synchronized Porcelain Twin ---------- */
function mountPorcelainTwin() {
  const primary = $('#handset-primary');
  const twinSlot = $('#handset-twin-slot');
  if (!primary || !twinSlot) return;
  const clone = primary.cloneNode(true);
  clone.id = 'handset-secondary';
  clone.dataset.theme = 'light';
  // Remove duplicate IDs inside clone
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  twinSlot.appendChild(clone);
  // Re-init dials & sliders inside the cloned handset only (without re-binding global events)
  initLithoEngine(clone);
}
mountPorcelainTwin();

/* ---------- Synchronized Handset Rendering & Events ---------- */
const allHandsets = () => $$('.handset-root');

function renderHandsetTab(tabName) {
  appState.tab = TAB_PRESETS[tabName] ? tabName : 'General';
  const preset = TAB_PRESETS[appState.tab];

  allHandsets().forEach((root) => {
    // Sync segmented tab buttons
    const seg = root.querySelector('[data-handset-tabs]');
    if (seg) {
      seg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-checked', String(b.dataset.value === appState.tab));
      });
      refreshAllSegmented(seg.parentElement);
    }

    // Sync dial
    const dial = root.querySelector('[data-role="main-dial"]');
    if (dial) {
      const lbl = dial.querySelector('.lc-dial-label');
      if (lbl) lbl.textContent = preset.dialLabel;
      setDialValue(dial, preset.dialVal, false);
    }

    // Sync sliders
    const s1 = root.querySelector('[data-role="slider-1"]');
    const s2 = root.querySelector('[data-role="slider-2"]');
    if (s1) {
      const n1 = s1.closest('.lc-slider-group')?.querySelector('.lc-slider-name');
      if (n1) n1.textContent = preset.s1Name;
      s1.value = String(preset.s1Val);
      syncSlider(s1);
    }
    if (s2) {
      const n2 = s2.closest('.lc-slider-group')?.querySelector('.lc-slider-name');
      if (n2) n2.textContent = preset.s2Name;
      s2.value = String(preset.s2Val);
      syncSlider(s2);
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
  updateLiveSpec();
}

function renderHandsetDock(dockName) {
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
      sc.hidden = sc.dataset.dockScreen !== dockName;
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
  const live = $('#stage-live-readout');
  if (live) {
    live.innerHTML =
      `<div>MODE: <strong>${appState.theme === 'dark' ? 'SiC DARK' : 'ALUMINA PORCELAIN'}</strong> · LUME: <strong>${appState.lume.toUpperCase()}</strong></div>` +
      `<div>SCREEN: <strong>${appState.dock.toUpperCase()}</strong> · TAB: <strong>${appState.tab.toUpperCase()}</strong></div>` +
      `<div>${preset.dialLabel}: <strong>${preset.dialVal}%</strong> · ${preset.s1Name}: <strong>${preset.s1Val}%</strong> · ${preset.s2Name}: <strong>${preset.s2Val}%</strong></div>`;
  }
  const cap = $('#handset-primary-cap');
  if (cap && appState.layout === 'single') {
    cap.textContent = appState.theme === 'dark' ? 'SiC Dark · Silicon Carbide' : 'Alumina Porcelain · Light';
  }
  // Keep Home overview screen metrics in sync with Controls
  allHandsets().forEach((root) => {
    const hm = root.querySelector('[data-home-level]');
    if (hm) hm.textContent = `${preset.dialVal}%`;
  });
  syncDesktopFromGeneral();
}

// Wire synchronized interactions across both Dark & Light handsets
document.addEventListener('lc:select', (e) => {
  if (e.target.id === 'studio-theme-seg') {
    applyTheme(e.detail.value, true);
    return;
  }
  if (e.target.id === 'stage-layout-seg') {
    applyLayout(e.detail.value);
    return;
  }
  if (e.target.matches('[data-handset-tabs]')) {
    renderHandsetTab(e.detail.value);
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
    allHandsets().forEach((root) => {
      const peer = root.querySelector('[data-role="main-dial"]');
      if (peer && peer !== dial) setDialValue(peer, e.detail.value, false);
    });
    scheduleSpecSync();
    return;
  }
  if (dial.id === 'kit-dial') {
    logKit(`Rotary Dial → ${e.detail.value}% (${e.detail.deg.toFixed(0)}°)`);
    return;
  }
  if (dial.id === 'desk-dial') {
    TAB_PRESETS.General.dialVal = e.detail.value;
    if (appState.tab === 'General') {
      allHandsets().forEach((root) => {
        const peer = root.querySelector('[data-role="main-dial"]');
        if (peer) setDialValue(peer, e.detail.value, false);
      });
    }
    syncDesktopFromGeneral(dial);
    scheduleSpecSync();
  }
});

document.addEventListener('input', (e) => {
  const inp = e.target;
  if (!inp.classList?.contains('lc-slider-input')) return;
  const preset = TAB_PRESETS[appState.tab];
  if (inp.dataset.role === 'slider-1') {
    preset.s1Val = Number(inp.value);
    allHandsets().forEach((root) => {
      const peer = root.querySelector('[data-role="slider-1"]');
      if (peer && peer !== inp) { peer.value = inp.value; syncSlider(peer); }
    });
    scheduleSpecSync();
  } else if (inp.dataset.role === 'slider-2') {
    preset.s2Val = Number(inp.value);
    allHandsets().forEach((root) => {
      const peer = root.querySelector('[data-role="slider-2"]');
      if (peer && peer !== inp) { peer.value = inp.value; syncSlider(peer); }
    });
    scheduleSpecSync();
  } else if (inp.dataset.deskSync === 'slider-1') {
    TAB_PRESETS.General.s1Val = Number(inp.value);
    if (appState.tab === 'General') {
      allHandsets().forEach((root) => {
        const peer = root.querySelector('[data-role="slider-1"]');
        if (peer) { peer.value = inp.value; syncSlider(peer); }
      });
    }
    syncDesktopFromGeneral(inp);
  } else if (inp.dataset.deskSync === 'slider-2') {
    TAB_PRESETS.General.s2Val = Number(inp.value);
    if (appState.tab === 'General') {
      allHandsets().forEach((root) => {
        const peer = root.querySelector('[data-role="slider-2"]');
        if (peer) { peer.value = inp.value; syncSlider(peer); }
      });
    }
    syncDesktopFromGeneral(inp);
  } else if (inp.id === 'kit-slider') {
    logKit(`Ceramic Slider → ${inp.value}%`);
  }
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
    showStudioView(navBtn.dataset.navView);
    return;
  }

  const lumeBtn = e.target.closest('[data-set-lume]');
  if (lumeBtn) {
    triggerDetent('normal');
    applyLume(lumeBtn.dataset.setLume);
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
    renderHandsetDock(dockBtn.dataset.dockTab);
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
    showToast(kitBtn.dataset.kitAction, 'Litho-Ceramic デテント応答を確認しました。');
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
    $$('[data-desk-panel]').forEach((p) => { p.hidden = p.dataset.deskPanel !== sec; });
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

const CSS_SNIPPET = `/* Litho-Ceramic Core Tokens (SiC Dark & Alumina Porcelain) */
[data-theme="dark"] {
  --lc-slab-grad: linear-gradient(155deg, #27282C 0%, #202124 46%, #191A1D 100%);
  --lc-recess: #141517;
  --lc-plate-grad: linear-gradient(158deg, #2E3035 0%, #232528 62%, #1E2023 100%);
  --lc-lume: #6CCBFF;
  --lc-lume-core: #EFFAFF;
}
[data-theme="light"] {
  --lc-slab-grad: linear-gradient(155deg, #F8F6F1 0%, #F3F1EB 48%, #ECE9E0 100%);
  --lc-recess: #E2DFD6;
  --lc-plate-grad: linear-gradient(158deg, #FCFBF8 0%, #F5F3ED 62%, #EFECE4 100%);
  --lc-lume: #2196F3;
}`;

const snippetEl = $('#kit-code-snippet');
if (snippetEl) snippetEl.textContent = CSS_SNIPPET;

$('#kit-copy-btn')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(CSS_SNIPPET);
    showToast('トークンをコピーしました', 'css/litho-tokens.css の基本定義をクリップボードへ保存しました。');
  } catch {
    showToast('コピー完了', 'スニペットを選択してコピーできます。');
  }
});

$('#modal-confirm-btn')?.addEventListener('click', () => {
  closeModal('monolith-modal');
  showToast('設定を適用しました', 'Level +2 浮遊モノリスからシステム設定を更新しました。');
});

/* ---------- Initial Boot ---------- */
applyLume('ice');
applyTheme('dark');
applyLayout('dual');
renderHandsetTab('General');
renderHandsetDock('Controls');
showStudioView('control');
