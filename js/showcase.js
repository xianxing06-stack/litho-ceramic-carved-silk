import {
  initCarvedSilk, setLightAngle, setLightElevation, setChamferIntensity,
  setGrainEnabled, showToast, refreshSegmentedControls, closeModal, triggerDetent
} from './carved-silk-physics.js';
import { scheduleOpticalRender, setSyncedPointer, setSurfaceRotation } from './optical-engine.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const yen = (n) => '¥' + Math.round(n).toLocaleString('ja-JP');
const pad = (n, w = 3) => String(Math.round(n)).padStart(w, '0');

const state = initCarvedSilk();

/* ---------- System-aware chrome & synchronized chamber themes ---------- */
function syncSystemChrome(system) {
  const isLitho = system === 'litho-ceramic';
  $('#mode-dark-label').textContent = isLitho ? 'SiC Dark' : 'Obsidian';
  $('#mode-light-label').textContent = isLitho ? 'Porcelain' : 'Alabaster';
  $('#swatches-pvd').hidden = !isLitho;
  $('#swatches-silk').hidden = isLitho;
  $('#lab-system-name').innerHTML = isLitho ? 'Litho-<em>Ceramic</em>' : 'Carved <em>Silk</em> v2';
  $('#lab-system-jp').textContent = isLitho ? '焼結セラミック・異方性微細切削' : '無垢の彫刻面・綾織シルク異方性光沢';
  $('#footer-wordmark').textContent = isLitho ? 'LITHO-CERAMIC' : 'CARVED SILK';
  requestAnimationFrame(() => {
    refreshSegmentedControls(document.querySelector('header'));
    scheduleOpticalRender();
  });
  window.setTimeout(() => refreshSegmentedControls(document.querySelector('header')), 80);
}

function syncChamberThemes() {
  const theme = document.documentElement.dataset.theme || 'obsidian';
  const isLight = theme === 'alabaster';
  $$('[data-chamber]').forEach((ch) => { ch.dataset.theme = theme; });
  const lcIn = $('#lc-in');
  if (lcIn && lcIn.dataset.userEdited !== 'true') lcIn.value = isLight ? 'CAL-9600 / PRC-01' : 'CAL-9600 / SiC-01';
  const csIn = $('#cs-in');
  if (csIn && csIn.dataset.userEdited !== 'true') csIn.value = isLight ? 'ATELIER / ALB-02' : 'ATELIER / OBS-02';
  const hOn = $('[data-set-haptics]')?.getAttribute('aria-checked') === 'true';
  $('#haptic-slit')?.setAttribute('data-active', String(hOn));
  const hState = $('#haptic-state');
  if (hState) hState.textContent = hOn ? 'ON' : 'OFF';
  scheduleOpticalRender();
}

['#lc-in', '#cs-in'].forEach((sel) => {
  $(sel)?.addEventListener('input', (e) => { e.target.dataset.userEdited = 'true'; });
});

document.addEventListener('cs:system', (e) => syncSystemChrome(e.detail.system));
const attrObserver = new MutationObserver(syncChamberThemes);
attrObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'data-system'] });
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-set-haptics]')) requestAnimationFrame(syncChamberThemes);
});
syncSystemChrome(state.system);
syncChamberThemes();

/* ---------- Routing across 5 views ---------- */
const VIEWS = ['compare', 'lab', 'components', 'software', 'web'];
function showView(id) {
  const v = VIEWS.includes(id) ? id : 'compare';
  let active = null;
  $$('[data-view]').forEach((s) => {
    const match = s.dataset.view === v;
    s.hidden = !match;
    if (match) active = s;
  });
  $$('[data-view-link]').forEach((a) => a.setAttribute('aria-current', a.dataset.viewLink === v ? 'page' : 'false'));
  if (active) {
    requestAnimationFrame(() => {
      refreshSegmentedControls(active);
      scheduleOpticalRender();
    });
  }
}
window.addEventListener('hashchange', () => showView(location.hash.slice(1)));
showView(location.hash.slice(1));

/* ---------- View 00: Synchronized Comparison Studio ---------- */
const syncAngle = $('#sync-angle'), syncElev = $('#sync-elev'), syncGain = $('#sync-gain');
const labAngle = $('#lab-angle'), labChamfer = $('#lab-chamfer'), labGrain = $('#lab-grain');

function syncLightInputs() {
  const a = Number(syncAngle.value), el = Number(syncElev.value), g = Number(syncGain.value);
  $('#sync-angle-out').textContent = pad(a) + '°';
  $('#sync-elev-out').textContent = pad(el, 2) + '°';
  $('#sync-gain-out').textContent = '×' + g.toFixed(2);
  labAngle.value = String(a);
  labChamfer.value = String(g);
  paintLab();
}
syncAngle.value = String(state.angle);
syncElev.value = String(state.elevation);
syncGain.value = String(state.chamfer);
syncAngle.addEventListener('input', () => { setLightAngle(syncAngle.value); syncLightInputs(); });
syncElev.addEventListener('input', () => { setLightElevation(syncElev.value); syncLightInputs(); });
syncGain.addEventListener('input', () => { setChamferIntensity(syncGain.value); syncLightInputs(); });

// Mirror pointer vector synchronously across BOTH comparison chambers!
const arena = $('#compare-arena');
arena.addEventListener('pointermove', (e) => {
  const ch = e.target.closest('[data-chamber]');
  if (!ch) return;
  const r = ch.getBoundingClientRect();
  const rx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const ry = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  setSyncedPointer(arena, rx, ry);
  $('#sync-ptr-out').textContent = `SYNC PTR ${pad(rx * 100, 2)} / ${pad(ry * 100, 2)}`;
}, { passive: true });

// Synchronize Aperture F-stop readout across paired comparison rotary dials
const FSTOPS = ['1.4', '1.8', '2.0', '2.4', '2.8', '3.5', '4.0', '5.6', '6.3', '8.0', '11', '16', '22'];
arena.addEventListener('cs:rotary', (e) => {
  const dial = e.target.closest('[data-pair="aperture"]');
  if (!dial) return;
  const idx = e.detail.value;
  const label = 'F / ' + (FSTOPS[idx] || '2.8');
  $('#lc-dial-readout').textContent = label;
  $('#cs-dial-readout').textContent = label;
  // Sync sibling dial visually without re-emitting loop
  $$('[data-pair="aperture"]', arena).forEach((peer) => {
    if (peer === dial) return;
    peer.dataset.value = String(idx);
    peer.setAttribute('aria-valuenow', String(idx));
    peer.querySelector('.cs-rotary-rotor')?.style.setProperty('--cs-rot-deg', `${e.detail.deg.toFixed(1)}deg`);
    const vEl = peer.querySelector('.cs-rotary-val');
    if (vEl) vEl.textContent = String(idx);
    const cv = peer.querySelector('canvas.cs-optical-canvas');
    if (cv) setSurfaceRotation(cv, (e.detail.deg * Math.PI) / 180);
  });
});

const engineLabel = state.usesWebGL2 ? 'WebGL2 Shader' : 'Canvas2D Fallback (WebGL2互換)';
$('#engine-badge').textContent = engineLabel;
$('#brand-sub').textContent = `${state.usesWebGL2 ? 'WEBGL2' : 'CANVAS2D FALLBACK'} · MATTE SINTERED CERAMIC · ZERO BLUR`;

/* ---------- Micro-Lume clickable status cells ---------- */
$$('[data-lume-toggle]').forEach((cell) => {
  cell.addEventListener('click', () => {
    const next = cell.getAttribute('aria-pressed') !== 'true';
    cell.setAttribute('aria-pressed', String(next));
    cell.querySelector('.cs-lume-slit')?.setAttribute('data-active', String(next));
    triggerDetent('normal');
  });
});

/* ---------- View 01: Optical Shader Lab ---------- */
labAngle.value = String(state.angle);
labChamfer.value = String(state.chamfer);
labGrain.setAttribute('aria-checked', String(state.grain));
function paintLab() {
  $('#lab-angle-out').textContent = pad(Number(labAngle.value)) + '°';
  $('#lab-chamfer-out').textContent = Number(labChamfer.value).toFixed(2);
  $('#lab-az').textContent = Number(labAngle.value).toFixed(1) + '°';
  $('#lab-int').textContent = '×' + Number(labChamfer.value).toFixed(2);
  $('#lab-grain-state').textContent = labGrain.getAttribute('aria-checked') === 'true' ? 'ON' : 'OFF';
}
labAngle.addEventListener('input', () => { setLightAngle(labAngle.value); syncAngle.value = labAngle.value; syncLightInputs(); });
labChamfer.addEventListener('input', () => { setChamferIntensity(labChamfer.value); syncGain.value = labChamfer.value; syncLightInputs(); });
labGrain.addEventListener('click', () => {
  const on = labGrain.getAttribute('aria-checked') !== 'true';
  labGrain.setAttribute('aria-checked', String(on));
  setGrainEnabled(on);
  triggerDetent('normal');
  paintLab();
});
$$('[data-shader-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $$('[data-shader-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    $('#lab-canvas').dataset.optical = btn.dataset.shaderMode;
    triggerDetent('normal');
    scheduleOpticalRender();
  });
});
document.addEventListener('cs:sheen', (e) => {
  if (!e.target.closest('#lab-specimen')) return;
  const { mx, my, angle: a } = e.detail;
  $('#lab-pos').textContent = pad(mx * 100) + ' / ' + pad(my * 100);
  $('#lab-rim').textContent = a.toFixed(1) + '°';
});
syncLightInputs();

/* ---------- View 02: Precision Instruments & Foundry ---------- */
$('#foundry-dial').addEventListener('cs:rotary', (e) => {
  $('#foundry-dial-out').textContent = `${e.detail.value > 0 ? '+' : ''}${e.detail.value} dB`;
});

const email = $('#cs-email'), emailHelp = $('#cs-email-help');
function validateEmail(v) {
  if (!v.trim()) return 'メールアドレスを入力してください。';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) return '「@」と「.」を含む形式で入力してください（例: name@maison.jp）。入力した内容はそのまま残っています。';
  return '';
}
function renderEmail(force) {
  const msg = validateEmail(email.value);
  const shown = !!msg && (email.dataset.touched === 'true' || force);
  email.setAttribute('aria-invalid', String(shown));
  email.classList.toggle('cs-input-error', shown);
  emailHelp.textContent = shown ? msg : 'ご登録のメールアドレスに確認メールをお送りします。';
  emailHelp.className = shown ? 'cs-error-msg' : 'cs-hint';
  return !msg;
}
email.addEventListener('input', () => { if (email.dataset.touched === 'true') renderEmail(false); });
email.addEventListener('blur', () => { email.dataset.touched = 'true'; renderEmail(false); });
$('#cs-email-submit').addEventListener('click', () => {
  email.dataset.touched = 'true';
  if (renderEmail(true)) showToast({ title: '送信しました', message: '確認メールを ' + email.value.trim() + ' に送信しました。', tone: 'success' });
  else email.focus();
});

const slider = $('#cs-slider');
const sliderOut = () => { $('#cs-slider-out').textContent = 'DETENT ' + pad(Number(slider.value)); };
slider.addEventListener('input', sliderOut);
sliderOut();

$$('[data-switch]').forEach((s) => s.addEventListener('click', () => {
  s.setAttribute('aria-checked', String(s.getAttribute('aria-checked') !== 'true'));
  triggerDetent('normal');
}));

$$('[data-chip]').forEach((c) => c.addEventListener('click', () => {
  c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
  triggerDetent('normal');
  $('#chip-count').textContent = $$('[data-chip][aria-pressed="true"]').length + ' 件選択中';
}));

const TOASTS = {
  info: { title: 'Litho-Ceramic 光学系', message: '異方性マイクロ反射と臨界減衰がアクティブです。', tone: 'info' },
  success: { title: '保存しました', message: '設定はこのブラウザに保持されます。', tone: 'success' },
  warning: { title: 'ご確認ください', message: '未保存の変更があります。', tone: 'warning' }
};
$$('[data-toast]').forEach((b) => b.addEventListener('click', () => showToast(TOASTS[b.dataset.toast])));
$('#confirm-action').addEventListener('click', () => {
  closeModal($('#monolith-modal'));
  showToast({ title: '承認されました', message: 'Level +2 浮遊モノリスから操作を完了しました。', tone: 'success' });
});

const SNIPPETS = {
  litho: '<html data-system="litho-ceramic" data-theme="obsidian" data-accent="titanium-gold">\n<link rel="stylesheet" href="css/tokens.css">\n<link rel="stylesheet" href="css/materials.css">\n<link rel="stylesheet" href="css/components.css">\n<link rel="stylesheet" href="css/litho-ceramic.css">',
  css: '[data-system="litho-ceramic"] {\n  --cs-substrate: #090A0D; /* Silicon Carbide */\n  --cs-recess: #050608;    /* Level -1 Milled Recess */\n  --cs-plinth: #121419;    /* Level +1 Inlaid Plate */\n  --cs-ease-detent: cubic-bezier(0.16, 1, 0.3, 1);\n}',
  plinth: '<div class="cs-plinth cs-optical-host" data-cs-sheen>\n  <canvas class="cs-optical-canvas" data-optical="hairline"></canvas>\n  <h3>Inlaid Plate · 0.5px Chamfer</h3>\n</div>',
  inlay: '<span class="cs-lume-slit cs-lume-slit--vertical cs-lume-slit--crimson" data-active="true"></span>\n<button class="cs-toggle" role="switch" aria-checked="true"></button>'
};
const snipTabs = $$('[data-snip-tab]');
let activeSnip = 'litho';
snipTabs.forEach((t) => t.addEventListener('click', () => {
  activeSnip = t.dataset.snipTab;
  snipTabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
  $$('[data-snip]').forEach((p) => { p.hidden = p.dataset.snip !== activeSnip; });
}));
$$('[data-snip]').forEach((p) => { p.querySelector('code').textContent = SNIPPETS[p.dataset.snip]; });
const SNIP_LABELS = { litho: 'Litho-Ceramic', css: 'CSS変数', plinth: 'Optical Plate', inlay: 'Micro-Lume' };
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const text = SNIPPETS[activeSnip] || '';
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else {
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    showToast({ title: 'コピーしました', message: `${SNIP_LABELS[activeSnip] || activeSnip} スニペットを保存しました。`, tone: 'success' });
  } catch {
    showToast({ title: 'コピーできません', message: 'ブラウザの権限を確認してください。', tone: 'warning' });
  }
}));

/* ---------- View 03: Atelier Precision Console ---------- */
const PERIODS = {
  '24H': { n: 24, mul: 0.06, label: '時間別' },
  '7D': { n: 28, mul: 1, label: '日別（7日）' },
  '30D': { n: 30, mul: 4.2, label: '日別（30日）' },
  '1Y': { n: 12, mul: 50, label: '月別（12ヶ月）' }
};
const LEDGER = [
  { id: 'CS-2401', client: 'Maison Aoi', type: '受注', amount: 1280000, status: '確定' },
  { id: 'CS-2402', client: 'Kyoto Atelier', type: '返品', amount: -210000, status: '要確認' },
  { id: 'CS-2403', client: 'Hakone Estate', type: '受注', amount: 845000, status: '確定' },
  { id: 'CS-2404', client: 'Noma Studio', type: '在庫移動', amount: 0, status: '保留' },
  { id: 'CS-2405', client: 'Ginza Lounge', type: '受注', amount: 2120000, status: '確定' },
  { id: 'CS-2406', client: 'Tsukiji House', type: '請求', amount: 530000, status: '保留' },
  { id: 'CS-2407', client: 'Aoyama Loft', type: '受注', amount: 390000, status: '要確認' },
  { id: 'CS-2408', client: 'Naoshima Works', type: '返品', amount: -64000, status: '確定' }
];
const BADGE = { '確定': 'success', '保留': 'warning', '要確認': 'danger' };
let period = $('#sw-period [aria-checked="true"]')?.dataset.value || '30D';

function series(n, seed) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(50 + 26 * Math.sin(i * 0.55 + seed) + 12 * Math.sin(i * 1.7 + seed * 2) + (i % 5) * 1.4);
  return out;
}
function linePath(vals, w, h, pad2) {
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  return vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = h - pad2 - ((v - lo) / span) * (h - pad2 * 2);
    return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}
function renderKpis() {
  const p = PERIODS[period];
  const kpis = [
    { label: '売上高', value: yen(48200000 * p.mul), delta: '+12.4%', down: false, seed: 1 },
    { label: '受注件数', value: Math.round(132 * p.mul).toLocaleString('ja-JP') + ' 件', delta: '+4.1%', down: false, seed: 2 },
    { label: '粗利率', value: (38.6 - (p.mul > 10 ? 0.8 : 0)).toFixed(1) + ' %', delta: '-0.7pt', down: true, seed: 3 },
    { label: '在庫回転', value: (5.8 * (p.mul > 10 ? 0.92 : 1)).toFixed(2) + ' 回', delta: '+0.3', down: false, seed: 4 }
  ];
  $('#kpi-grid').innerHTML = kpis.map((k) => {
    const s = series(16, k.seed + period.length);
    return '<article class="cs-plinth cs-kpi" data-cs-sheen>' +
      '<span class="cs-kpi-label">' + k.label + '</span>' +
      '<span class="cs-kpi-value">' + k.value + '</span>' +
      '<span class="cs-kpi-delta' + (k.down ? ' is-down' : '') + '">' + k.delta + ' vs 前期</span>' +
      '<svg class="kpi-spark" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true"><path d="' + linePath(s, 160, 36, 4) + '"/></svg>' +
      '</article>';
  }).join('');
}
function renderChart() {
  const p = PERIODS[period];
  const vals = series(p.n, 7).map((v) => v * p.mul);
  const W = 600, H = 210;
  const d = linePath(vals, W, H, 14);
  $('#chart-series').setAttribute('d', d);
  $('#chart-area').setAttribute('d', d + ' L' + W + ' ' + H + ' L0 ' + H + ' Z');
  $('#chart-title').textContent = p.label + ' 売上トレンド';
}
function renderLedger() {
  const q = $('#sw-search').value.trim().toLowerCase();
  const rows = LEDGER.filter((r) => !q || [r.id, r.client, r.type, r.status].some((x) => x.toLowerCase().includes(q)));
  const body = $('#ledger-body');
  if (!rows.length) {
    body.innerHTML = '<tr class="cs-table-empty"><td colspan="5">該当する取引がありません。<div style="margin-top:14px"><button class="cs-btn cs-btn-inlay" type="button" id="sw-reset">フィルターをリセット</button></div></td></tr>';
  } else {
    body.innerHTML = rows.map((r) => '<tr><td class="mono">' + r.id + '</td><td>' + r.client + '</td><td>' + r.type + '</td><td class="num">' + yen(r.amount) + '</td><td><span class="cs-badge cs-badge--' + BADGE[r.status] + '">' + r.status + '</span></td></tr>').join('');
  }
  $('#ledger-count').textContent = rows.length + ' / ' + LEDGER.length + ' 件';
}
$('#sw-period').addEventListener('cs:select', (e) => { period = e.detail.value; renderKpis(); renderChart(); });
$('#sw-search').addEventListener('input', renderLedger);
$('#ledger-body').addEventListener('click', (e) => {
  if (e.target.id === 'sw-reset') { $('#sw-search').value = ''; renderLedger(); $('#sw-search').focus(); }
});
$$('[data-sw-nav]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-sw-nav]').forEach((x) => x.setAttribute('aria-current', String(x === b)));
  $('#sw-section').textContent = b.dataset.swNav;
  triggerDetent('normal');
}));

const harm = $('#sw-harm'), glow = $('#sw-glow');
const ctrl = { freq: $('#sw-freq'), phase: $('#sw-phase') };
let masterAmp = Number($('#sw-gain-dial').dataset.value || 65);
function renderWave() {
  const f = Number(ctrl.freq.value), a = masterAmp, ph = Number(ctrl.phase.value) * Math.PI / 180;
  const W = 260, H = 110, mid = H / 2, pts = [], hpts = [];
  const hasHarm = harm.getAttribute('aria-checked') === 'true';
  for (let x = 0; x <= W; x += 3) {
    const t = (x / W) * Math.PI * 2;
    const h2 = Math.sin(2 * f * t + ph) * (a / 100) * 13;
    const y = Math.sin(f * t + ph) * (a / 100) * 42 + (hasHarm ? h2 : 0);
    pts.push((x ? 'L' : 'M') + x + ' ' + (mid - y).toFixed(1));
    hpts.push((x ? 'L' : 'M') + x + ' ' + (mid - h2).toFixed(1));
  }
  const d = pts.join(' ');
  $('#wave-path').setAttribute('d', d);
  $('#wave-glow').setAttribute('d', d);
  $('#wave-harm').setAttribute('d', hasHarm ? hpts.join(' ') : '');
  $('#wave-glow').style.display = glow.getAttribute('aria-checked') === 'true' ? '' : 'none';
  $('#sw-freq-out').textContent = f.toFixed(1) + ' Hz';
  $('#sw-phase-out').textContent = pad(Number(ctrl.phase.value)) + '°';
  $('#sw-peak').textContent = (a * 0.46 * (hasHarm ? 1.14 : 1)).toFixed(1);
}
$('#sw-gain-dial').addEventListener('cs:rotary', (e) => { masterAmp = e.detail.value; renderWave(); });
Object.values(ctrl).forEach((c) => c.addEventListener('input', renderWave));
[harm, glow].forEach((t) => t.addEventListener('click', () => {
  t.setAttribute('aria-checked', String(t.getAttribute('aria-checked') !== 'true'));
  triggerDetent('normal');
  renderWave();
}));
renderKpis();
renderChart();
renderLedger();
renderWave();

/* ---------- View 04: Maison Monograph ---------- */
let billing = 'year';
let plan = $('[data-plan][aria-checked="true"]')?.dataset.plan || 'Bespoke';
const PRICES = {
  Atelier: { month: 4800, year: 48000 },
  Bespoke: { month: 12800, year: 128000 },
  Patron: { month: 32000, year: 320000 }
};
function renderWeb() {
  $$('[data-plan-price]').forEach((el) => {
    const p = PRICES[el.dataset.planPrice];
    el.querySelector('.amount').textContent = yen(p[billing]);
    el.querySelector('small').textContent = billing === 'year' ? '/ 年（税込）' : '/ 月（税込）';
  });
  $$('[data-plan]').forEach((c) => c.setAttribute('aria-checked', String(c.dataset.plan === plan)));
  $('#web-cta-text').textContent = plan + ' · ' + (billing === 'year' ? '年額' : '月額') + ' ' + yen(PRICES[plan][billing]) + ' で始める';
}
$('#billing').addEventListener('cs:select', (e) => { billing = e.detail.value === '月額' ? 'month' : 'year'; renderWeb(); });
$$('[data-plan]').forEach((c) => {
  const select = () => { plan = c.dataset.plan; triggerDetent('normal'); renderWeb(); };
  c.addEventListener('click', select);
  c.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); select(); } });
});
$('#web-cta').addEventListener('click', () => showToast({ title: 'ご予約を承りました', message: $('#web-cta-text').textContent, tone: 'success' }));
renderWeb();
