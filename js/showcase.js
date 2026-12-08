import {
  initCarvedSilk, setLightAngle, setLightElevation, setChamferIntensity,
  setGrainEnabled, showToast, refreshSegmentedControls, closeModal, triggerDetent
} from './carved-silk-physics.js';
import { scheduleOpticalRender, setSyncedPointer, setSurfaceRotation } from './optical-engine.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const pad = (n, w = 3) => String(Math.round(n)).padStart(w, '0');

let activeCurrency = 'JPY';
const CURRENCY_MAP = {
  JPY: { sym: '¥', rate: 1, dec: 0 },
  CHF: { sym: 'Fr. ', rate: 0.0059, dec: 0 },
  EUR: { sym: '€', rate: 0.0062, dec: 0 }
};
const money = (n) => {
  const c = CURRENCY_MAP[activeCurrency] || CURRENCY_MAP.JPY;
  const val = n * c.rate;
  const sign = val < 0 ? '-' : '';
  return sign + c.sym + Math.abs(Math.round(val)).toLocaleString('ja-JP');
};
const yen = (n) => (n < 0 ? '-¥' : '¥') + Math.abs(Math.round(n)).toLocaleString('ja-JP');

const state = initCarvedSilk();

/* ---------- View 04 Dual-Theme Content Definitions ---------- */
const WEB_THEMES = {
  'litho-ceramic': {
    eyebrow: 'View 04 · Litho-Ceramic Monograph',
    titleHtml: 'Form, <em>milled</em> in silence.<span class="sans jp">焼結セラミックと異方性光学で構築する、タイムレスな建築的Web。</span>',
    sculptureMode: 'sunray',
    sculptureSvg: `
      <circle cx="180" cy="180" r="152" fill="none" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <circle cx="180" cy="180" r="126" fill="none" stroke="var(--cs-line)" stroke-dasharray="2 8" stroke-width="1"/>
      <rect x="64" y="64" width="232" height="232" rx="4" fill="none" stroke="var(--cs-accent)" stroke-opacity=".75" stroke-width="1.2"/>
      <circle cx="180" cy="180" r="46" fill="var(--cs-recess)" stroke="var(--cs-accent)" stroke-width="1.4"/>
      <circle cx="180" cy="180" r="4.5" fill="var(--lc-lume-amber, var(--cs-accent))"/>
      <line x1="180" y1="24" x2="180" y2="112" stroke="var(--cs-accent)" stroke-width="1.2"/>
      <line x1="180" y1="248" x2="180" y2="336" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <line x1="24" y1="180" x2="112" y2="180" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <line x1="248" y1="180" x2="336" y2="180" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <text x="180" y="324" text-anchor="middle" fill="var(--cs-text-3)" font-family="var(--cs-font-mono)" font-size="9" letter-spacing="3">LITHO-CERAMIC · 0.5PX CHAMFER</text>`,
    bento: [
      {
        eyebrow: 'Material 素材',
        h3: '炭化ケイ素 · 無釉白磁',
        p: '透過やぼかしを排した吸光マット面。2層焼結マイクログレインと4階層減算深度で物理的な質量を宿らせます。',
        specs: [['Base Slab', '#0A0B0D / #E8E6E1'], ['Blur', '0 px']]
      },
      {
        eyebrow: 'Optics 異方性光学',
        h3: 'マット焼結面 × サンレイ金属ベゼル',
        p: '面は光を吸収する無釉セラミックに抑え、回転ベゼルなどの金属パーツだけに鋭い異方性反射を宿らせます。',
        specs: [['Chamfer', '0.5 px · 45° directional bevel'], ['PVD', 'titanium-gold · bronze · gunmetal']]
      },
      {
        eyebrow: 'Motion 臨界減衰',
        h3: '無反動デテント停止',
        p: 'オーバーシュート完全ゼロ。高級機械式時計のベゼルのように狙ったフレームでピタリと静止します。',
        specs: [['Curve', '0.16 · 1 · 0.3 · 1'], ['Haptic', '6 ms pulse']]
      },
      {
        eyebrow: 'Typography & Micro-Lume 計器書体・発光',
        h3: 'レーザーエッチング ＆ 3層光学スリット',
        p: '明朝やイタリックを排した幾何学サンセリフと等幅数値。幅1.5〜2pxの暗部溝から静謐な計器光のみを放ちます。',
        specs: [['Contrast', '18.4 : 1 AAA'], ['Micro-Lume', '1.5–2 px · Zero Bloom']]
      }
    ]
  },
  'carved-silk': {
    eyebrow: 'View 04 · Carved Silk v2 Atelier',
    titleHtml: 'Light, <em>woven</em> in stone.<span class="sans jp">黒曜石・温白石灰岩と流動サテン光沢、貴金属象嵌が織りなすメゾンWeb。</span>',
    sculptureMode: 'silk',
    sculptureSvg: `
      <ellipse cx="180" cy="180" rx="146" ry="118" fill="none" stroke="var(--cs-accent)" stroke-opacity=".55" stroke-width="1"/>
      <ellipse cx="180" cy="180" rx="112" ry="144" fill="none" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <path d="M 88 264 L 88 156 A 92 92 0 0 1 272 156 L 272 264 Z" fill="none" stroke="var(--cs-accent)" stroke-width="1.4"/>
      <path d="M 114 264 L 114 160 A 66 66 0 0 1 246 160 L 246 264" fill="var(--cs-recess)" fill-opacity=".55" stroke="var(--cs-line-strong)" stroke-width="1"/>
      <circle cx="180" cy="148" r="24" fill="none" stroke="var(--cs-accent)" stroke-width="1.2"/>
      <circle cx="180" cy="148" r="5" fill="var(--cs-accent)"/>
      <line x1="72" y1="264" x2="288" y2="264" stroke="var(--cs-accent)" stroke-opacity=".8" stroke-width="1.2"/>
      <text x="180" y="324" text-anchor="middle" fill="var(--cs-text-3)" font-family="var(--cs-font-mono)" font-size="9" letter-spacing="3">CARVED SILK · FLUID SATIN &amp; INLAY</text>`,
    bento: [
      {
        eyebrow: 'Material 彫刻素材',
        h3: '黒曜石 · 温白石灰岩',
        p: '深みのある黒曜石と温潤なアラバスター石灰岩。深い彫り込み段差と柔らかな陰影が建築的品格を生みます。',
        specs: [['Substrate', '#0E0C10 / #EAE2D5'], ['Elevation', 'Recess / Plinth / Inlay']]
      },
      {
        eyebrow: 'Optics 流動サテン光沢',
        h3: 'シルク・シャルムーズ × 貴金属象嵌',
        p: '格子模様を排した滑らかな布地ドレープ法線により、光源角とポインタに追従するとろけるサテン光沢を描画します。',
        specs: [['Sheen', 'Fluid Satin Charmeuse'], ['Precious Metal', 'brass · copper · jade · titanium']]
      },
      {
        eyebrow: 'Relief 貴金属象嵌',
        h3: '真鍮フィリグリー ＆ ジュエル指標',
        p: '石材に削り込んだ溝へ真鍮や翡翠ラッカーを象嵌。柔らかな丸みと貴金属ハイライトで優美な存在感を演出します。',
        specs: [['Chamfer', '45° Gilded Rim Bevel'], ['Indicators', 'Cabochon Jewel Badges']]
      },
      {
        eyebrow: 'Typography 書体美',
        h3: 'エディトリアル・セリフ × 精密等幅',
        p: '気品ある Cormorant Garamond / しっぽり明朝の見出しと、誤差のない等幅数値（Tabular）を調和させます。',
        specs: [['Display', 'Cormorant × Shippori Mincho'], ['Contrast', '16.8 : 1 AAA']]
      }
    ]
  }
};

function renderWebSystemContent(system) {
  const cfg = WEB_THEMES[system] || WEB_THEMES['litho-ceramic'];
  const eb = $('#web-eyebrow');
  if (eb) eb.textContent = cfg.eyebrow;
  const wt = $('#web-title');
  if (wt) wt.innerHTML = cfg.titleHtml;
  const sc = $('#web-sculpture-canvas');
  if (sc) sc.dataset.optical = cfg.sculptureMode;
  const ss = $('#web-sculpture-svg');
  if (ss) ss.innerHTML = cfg.sculptureSvg;
  cfg.bento.forEach((card, i) => {
    const el = $(`#web-bento-${i + 1}`);
    if (!el) return;
    const ey = el.querySelector('.eyebrow');
    const h3 = el.querySelector('h3');
    const p = el.querySelector('p');
    const ul = el.querySelector('.spec-list');
    if (ey) ey.textContent = card.eyebrow;
    if (h3) h3.textContent = card.h3;
    if (p) p.textContent = card.p;
    if (ul) ul.innerHTML = card.specs.map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');
  });
}

/* ---------- System-aware chrome & synchronized chamber themes ---------- */
function syncSystemChrome(system) {
  const isLitho = system === 'litho-ceramic';
  $('#mode-dark-label').textContent = isLitho ? 'SiC Dark' : 'Obsidian';
  $('#mode-light-label').textContent = isLitho ? 'Porcelain' : 'Alabaster';
  $('#swatches-pvd').hidden = !isLitho;
  $('#swatches-silk').hidden = isLitho;
  $('#lab-system-name').innerHTML = isLitho ? 'Litho-<em>Ceramic</em>' : 'Carved <em>Silk</em> v2';
  $('#lab-system-jp').textContent = isLitho ? '焼結セラミック・異方性微細切削' : '黒曜石と温白石灰岩・流動サテン光沢';
  $('#footer-wordmark').textContent = isLitho ? 'LITHO-CERAMIC' : 'CARVED SILK';

  // Auto-align Lab primary specimen finish when switching system
  const defaultLabMode = isLitho ? 'ceramic' : 'silk';
  const labCanvas = $('#lab-canvas');
  if (labCanvas && labCanvas.dataset.userPicked !== 'true') {
    labCanvas.dataset.optical = defaultLabMode;
    $$('[data-shader-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.shaderMode === defaultLabMode)));
  }

  renderWebSystemContent(system);

  requestAnimationFrame(() => {
    refreshSegmentedControls(document.querySelector('header'));
    scheduleOpticalRender();
  });
  window.setTimeout(() => refreshSegmentedControls(document.querySelector('header')), 80);
}

function syncChamberThemes() {
  const theme = document.documentElement.dataset.theme || 'obsidian';
  const isLight = theme === 'alabaster';
  $$('[data-chamber], [data-modal-theme-sync]').forEach((el) => { el.dataset.theme = theme; });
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

const FSTOPS = ['1.4', '1.8', '2.0', '2.4', '2.8', '3.5', '4.0', '5.6', '6.3', '8.0', '11', '16', '22'];
arena.addEventListener('cs:rotary', (e) => {
  const dial = e.target.closest('[data-pair="aperture"]');
  if (!dial) return;
  const idx = e.detail.value;
  const label = 'F / ' + (FSTOPS[idx] || '2.8');
  $('#lc-dial-readout').textContent = label;
  $('#cs-dial-readout').textContent = label;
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
  scheduleOpticalRender();
});
$$('[data-shader-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    $$('[data-shader-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    const lc = $('#lab-canvas');
    lc.dataset.optical = btn.dataset.shaderMode;
    lc.dataset.userPicked = 'true';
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

const btnDemoLog = $('#btn-demo-log');
let btnActionCount = 0;
function logBtnDemo(label, tone = 'info') {
  btnActionCount += 1;
  const ts = new Date().toLocaleTimeString('ja-JP', { hour12: false });
  if (btnDemoLog) {
    btnDemoLog.dataset.state = 'active';
    btnDemoLog.textContent = `#${pad(btnActionCount, 2)} · ${label} を実行 (${ts})`;
  }
  triggerDetent('normal');
  showToast({ title: `${label}`, message: `デテント応答を確認しました（#${pad(btnActionCount, 2)} / ${ts}）。`, tone });
}
$$('[data-btn-demo]').forEach((btn) => {
  btn.addEventListener('click', () => logBtnDemo(btn.dataset.btnDemo, btn.dataset.btnTone || 'info'));
});
$('#seg-demo')?.addEventListener('cs:select', (e) => {
  btnActionCount += 1;
  const ts = new Date().toLocaleTimeString('ja-JP', { hour12: false });
  if (btnDemoLog) {
    btnDemoLog.dataset.state = 'active';
    btnDemoLog.textContent = `#${pad(btnActionCount, 2)} · セグメント「${e.detail.value}」へ切替 (${ts})`;
  }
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
  info: { title: 'Litho-Ceramic 光学系', message: '無釉焼結セラミック面とサンレイ金属ベゼルがアクティブです。', tone: 'info' },
  success: { title: 'Carved Silk v2 適用', message: '流動サテン光沢と貴金属象嵌の設定を保存しました。', tone: 'success' },
  warning: { title: 'ご確認ください', message: '未保存の変更があります。', tone: 'warning' }
};
$$('[data-toast]').forEach((b) => b.addEventListener('click', () => showToast(TOASTS[b.dataset.toast])));

$('#confirm-action-lc')?.addEventListener('click', () => {
  closeModal($('#monolith-modal-lc'));
  showToast({ title: 'Litho-Ceramic 承認完了', message: 'Level +2 焼結スラブプロトコルを承認しました。', tone: 'success' });
});
$('#confirm-action-cs')?.addEventListener('click', () => {
  closeModal($('#monolith-modal-cs'));
  showToast({ title: 'Carved Silk 確認完了', message: 'アトリエ・モノリス仕様を確認しました。', tone: 'accent' });
});

const SNIPPETS = {
  litho: '<html data-system="litho-ceramic" data-theme="obsidian" data-accent="titanium-gold">\n<link rel="stylesheet" href="css/tokens.css">\n<link rel="stylesheet" href="css/materials.css">\n<link rel="stylesheet" href="css/components.css">\n<link rel="stylesheet" href="css/litho-ceramic.css">',
  css: '[data-system="litho-ceramic"] {\n  --cs-substrate: #0A0B0D; /* Silicon Carbide */\n  --cs-recess: #030406;    /* Level -1 Milled Recess */\n  --cs-plinth: #14161B;    /* Level +1 Inlaid Plate */\n  --cs-ease-detent: cubic-bezier(0.16, 1, 0.3, 1);\n}',
  plinth: '<div class="cs-plinth cs-optical-host" data-cs-sheen>\n  <canvas class="cs-optical-canvas" data-optical="ceramic"></canvas>\n  <h3>Inlaid Plate · 0.5px Chamfer</h3>\n</div>',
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
const PERIOD_DATA = {
  '24H': {
    n: 24, label: '時間別（24時間）', seed: 1.4, freq: 0.72, slope: 0.35,
    kpis: [
      { label: '売上高', baseYen: 2890000, delta: '+6.8%', down: false, seed: 11 },
      { label: '受注件数', text: '14 件', delta: '+2.4%', down: false, seed: 12 },
      { label: '粗利率', text: '41.2 %', delta: '+1.4pt', down: false, seed: 13 },
      { label: '在庫回転', text: '6.42 回', delta: '+0.6', down: false, seed: 14 }
    ],
    reports: [
      { name: 'SiC 焼結セラミック筐体', pct: 46, amount: 1329400 },
      { name: 'PVD チタンゴールド計器ベゼル', pct: 31, amount: 895900 },
      { name: 'Carved Silk シャルムーズ外装', pct: 23, amount: 664700 }
    ],
    avgOrder: 206428, fulfillment: '99.2 %'
  },
  '7D': {
    n: 28, label: '日別（7日）', seed: 3.9, freq: 0.48, slope: -0.22,
    kpis: [
      { label: '売上高', baseYen: 48200000, delta: '+9.2%', down: false, seed: 21 },
      { label: '受注件数', text: '132 件', delta: '+5.6%', down: false, seed: 22 },
      { label: '粗利率', text: '39.4 %', delta: '+0.4pt', down: false, seed: 23 },
      { label: '在庫回転', text: '6.05 回', delta: '+0.2', down: false, seed: 24 }
    ],
    reports: [
      { name: 'SiC 焼結セラミック筐体', pct: 42, amount: 20244000 },
      { name: 'PVD チタンゴールド計器ベゼル', pct: 34, amount: 16388000 },
      { name: 'Carved Silk シャルムーズ外装', pct: 24, amount: 11568000 }
    ],
    avgOrder: 365151, fulfillment: '98.4 %'
  },
  '30D': {
    n: 30, label: '日別（30日）', seed: 7.2, freq: 0.36, slope: 0.58,
    kpis: [
      { label: '売上高', baseYen: 202440000, delta: '+12.4%', down: false, seed: 31 },
      { label: '受注件数', text: '554 件', delta: '+4.1%', down: false, seed: 32 },
      { label: '粗利率', text: '38.6 %', delta: '-0.7pt', down: true, seed: 33 },
      { label: '在庫回転', text: '5.80 回', delta: '+0.3', down: false, seed: 34 }
    ],
    reports: [
      { name: 'SiC 焼結セラミック筐体', pct: 44, amount: 89073600 },
      { name: 'PVD チタンゴールド計器ベゼル', pct: 30, amount: 60732000 },
      { name: 'Carved Silk シャルムーズ外装', pct: 26, amount: 52634400 }
    ],
    avgOrder: 365415, fulfillment: '97.8 %'
  },
  '1Y': {
    n: 12, label: '月別（12ヶ月）', seed: 11.6, freq: 0.85, slope: 1.45,
    kpis: [
      { label: '売上高', baseYen: 2410000000, delta: '+21.8%', down: false, seed: 41 },
      { label: '受注件数', text: '6,600 件', delta: '+16.5%', down: false, seed: 42 },
      { label: '粗利率', text: '37.8 %', delta: '-1.2pt', down: true, seed: 43 },
      { label: '在庫回転', text: '5.34 回', delta: '-0.4', down: true, seed: 44 }
    ],
    reports: [
      { name: 'SiC 焼結セラミック筐体', pct: 49, amount: 1180900000 },
      { name: 'PVD チタンゴールド計器ベゼル', pct: 29, amount: 698900000 },
      { name: 'Carved Silk シャルムーズ外装', pct: 22, amount: 530200000 }
    ],
    avgOrder: 365151, fulfillment: '98.1 %'
  }
};

const LEDGER = [
  { id: 'CS-2401', client: 'Maison Aoi', type: '受注', amount: 1280000, status: '確定', date: '2026-12-08 14:20', owner: '佐藤 健一', spec: 'SiC Dark モノリス筐体 × 4基 / PVD Gold 象嵌' },
  { id: 'CS-2402', client: 'Kyoto Atelier', type: '返品', amount: -210000, status: '要確認', date: '2026-12-08 11:05', owner: '高橋 美咲', spec: '無釉白磁プレート面取り検品再調整（ロット #882）' },
  { id: 'CS-2403', client: 'Hakone Estate', type: '受注', amount: 845000, status: '確定', date: '2026-12-07 17:42', owner: '中村 陽介', spec: 'Carved Silk Alabaster 制御コンソール一式' },
  { id: 'CS-2404', client: 'Noma Studio', type: '在庫移動', amount: 0, status: '保留', date: '2026-12-07 15:18', owner: '鈴木 結衣', spec: '東京工房 → 京都保管庫（サンレイベゼル 18個）' },
  { id: 'CS-2405', client: 'Ginza Lounge', type: '受注', amount: 2120000, status: '確定', date: '2026-12-06 19:04', owner: '佐藤 健一', spec: '特注 Obsidian 音響マスターデスク＋Micro-Lume 計器' },
  { id: 'CS-2406', client: 'Tsukiji House', type: '請求', amount: 530000, status: '保留', date: '2026-12-06 10:30', owner: '高橋 美咲', spec: '年間保守・光学シェーダー校正ライセンス更新' },
  { id: 'CS-2407', client: 'Aoyama Loft', type: '受注', amount: 390000, status: '要確認', date: '2026-12-05 16:55', owner: '中村 陽介', spec: 'Porcelain 小型卓上ダイヤルユニット（納期確認中）' },
  { id: 'CS-2408', client: 'Naoshima Works', type: '返品', amount: -64000, status: '確定', date: '2026-12-05 09:12', owner: '鈴木 結衣', spec: '試作ブラス象嵌トリム部材 返送精算済み' }
];

const INVENTORY = [
  { sku: 'LC-SIC-01', name: '炭化ケイ素（SiC）焼結スラブ基板', hub: '東京・品川工房', qty: 28, min: 12 },
  { sku: 'LC-PRC-02', name: '無釉アルミナ白磁プレート（Porcelain）', hub: '京都・東山工房', qty: 9, min: 12 },
  { sku: 'LC-SUN-04', name: 'CNC サンレイ切削金属ベゼル（PVD Gold）', hub: 'ジュネーブ連携倉庫', qty: 19, min: 10 },
  { sku: 'CS-OBS-07', name: '黒曜石ベース台座・流動サテン仕上げ', hub: '東京・品川工房', qty: 14, min: 10 },
  { sku: 'CS-ALB-09', name: '温白石灰岩プレート・真鍮象嵌トリム', hub: '京都・東山工房', qty: 6, min: 12 }
];

const BADGE = { '確定': 'success', '保留': 'warning', '要確認': 'danger' };
let period = $('#sw-period [aria-checked="true"]')?.dataset.value || '30D';
let activeSwNav = '概要';
let ledgerStatusFilter = 'すべて';
let selectedLedgerId = null;

function series(n, seed, freq = 0.55, slope = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const base = 50 + 24 * Math.sin(i * freq + seed) + 13 * Math.cos(i * (freq * 2.15) - seed * 1.4) + (i / Math.max(1, n - 1)) * 18 * slope;
    out.push(base);
  }
  return out;
}
function linePath(vals, w, h, pad2) {
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  return vals.map((v, i) => {
    const x = (i / Math.max(1, vals.length - 1)) * w;
    const y = h - pad2 - ((v - lo) / span) * (h - pad2 * 2);
    return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }).join(' ');
}

function renderKpis() {
  const p = PERIOD_DATA[period] || PERIOD_DATA['30D'];
  $('#kpi-grid').innerHTML = p.kpis.map((k) => {
    const valStr = k.baseYen != null ? money(k.baseYen) : k.text;
    const s = series(16, k.seed, 0.52, k.down ? -0.5 : 0.6);
    return '<article class="cs-plinth cs-kpi" data-cs-sheen>' +
      '<span class="cs-kpi-label">' + k.label + '</span>' +
      '<span class="cs-kpi-value">' + valStr + '</span>' +
      '<span class="cs-kpi-delta' + (k.down ? ' is-down' : '') + '">' + k.delta + ' vs 前期</span>' +
      '<svg class="kpi-spark" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true"><path d="' + linePath(s, 160, 36, 4) + '"/></svg>' +
      '</article>';
  }).join('');
}

function renderChart() {
  const p = PERIOD_DATA[period] || PERIOD_DATA['30D'];
  const vals = series(p.n, p.seed, p.freq, p.slope);
  const W = 600, H = 210;
  const d = linePath(vals, W, H, 16);
  $('#chart-series').setAttribute('d', d);
  $('#chart-area').setAttribute('d', d + ' L' + W + ' ' + H + ' L0 ' + H + ' Z');
  $('#chart-title').textContent = p.label + ' 売上トレンド';
  const meta = $('#chart-meta');
  if (meta) meta.textContent = `Precision telemetry · ${period}`;
}

function renderLedgerDetail() {
  const box = $('#ledger-detail');
  if (!box) return;
  const rec = LEDGER.find((r) => r.id === selectedLedgerId);
  if (!rec) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  box.innerHTML = `
    <div class="row" style="justify-content:space-between;align-items:center">
      <div>
        <span class="eyebrow">Transaction Inspector · ${rec.id}</span>
        <h4 style="margin-top:4px;font-family:var(--cs-font-display);font-size:18px;color:var(--cs-text)">${rec.client} <span class="cs-badge cs-badge--${BADGE[rec.status]}" style="margin-left:8px">${rec.status}</span></h4>
      </div>
      <button type="button" class="cs-btn cs-btn-sm cs-btn-ghost" data-detail-close>閉じる</button>
    </div>
    <dl class="ledger-detail-grid">
      <div><dt>取引ID</dt><dd>${rec.id}</dd></div>
      <div><dt>種別</dt><dd>${rec.type}</dd></div>
      <div><dt>金額</dt><dd>${money(rec.amount)}</dd></div>
      <div><dt>計上日時</dt><dd>${rec.date}</dd></div>
      <div><dt>担当者</dt><dd>${rec.owner}</dd></div>
      <div><dt>仕様メモ</dt><dd>${rec.spec}</dd></div>
    </dl>
    <div class="ledger-detail-actions">
      ${rec.status !== '確定' ? `<button type="button" class="cs-btn cs-btn-sm cs-btn-plinth" data-detail-settle="${rec.id}">ステータスを確定</button>` : ''}
      <button type="button" class="cs-btn cs-btn-sm cs-btn-inlay" data-detail-receipt="${rec.id}">伝票控えを発行</button>
    </div>`;
}

function renderLedger() {
  const q = $('#sw-search').value.trim().toLowerCase();
  const rows = LEDGER.filter((r) => {
    const matchQ = !q || [r.id, r.client, r.type, r.status, r.spec].some((x) => x.toLowerCase().includes(q));
    const matchS = activeSwNav !== '取引' || ledgerStatusFilter === 'すべて' || r.status === ledgerStatusFilter;
    return matchQ && matchS;
  });
  const body = $('#ledger-body');
  if (!rows.length) {
    body.innerHTML = '<tr class="cs-table-empty"><td colspan="5">該当する取引がありません。<div style="margin-top:14px"><button class="cs-btn cs-btn-inlay" type="button" id="sw-reset">フィルターをリセット</button></div></td></tr>';
  } else {
    body.innerHTML = rows.map((r) => {
      const sel = r.id === selectedLedgerId;
      return `<tr data-ledger-id="${r.id}" tabindex="0" aria-selected="${sel}">` +
        `<td class="mono">${r.id}</td>` +
        `<td>${r.client}</td>` +
        `<td>${r.type}</td>` +
        `<td class="num">${money(r.amount)}</td>` +
        `<td><span class="cs-badge cs-badge--${BADGE[r.status]}">${r.status}</span></td>` +
        `</tr>`;
    }).join('');
  }
  $('#ledger-count').textContent = rows.length + ' / ' + LEDGER.length + ' 件';
  renderLedgerDetail();
}

function renderInventory() {
  const thresh = Number($('#set-thresh')?.value || 12);
  const q = $('#sw-search').value.trim().toLowerCase();
  const items = INVENTORY.filter((it) => !q || [it.sku, it.name, it.hub].some((x) => x.toLowerCase().includes(q)));
  const lowCount = INVENTORY.filter((it) => it.qty < thresh).length;
  const sum = $('#inv-summary');
  if (sum) sum.textContent = `${INVENTORY.length} SKU · 要補充 ${lowCount} 件（閾値 ${thresh}）`;
  const body = $('#inv-body');
  if (!body) return;
  body.innerHTML = items.map((it) => {
    const isLow = it.qty < thresh;
    return `<tr>
      <td class="mono">${it.sku}</td>
      <td>${it.name}</td>
      <td>${it.hub}</td>
      <td class="num"><span class="inv-qty"><output>${it.qty}</output> 個</span></td>
      <td><span class="cs-badge cs-badge--${isLow ? 'warning' : 'success'}">${isLow ? '要補充' : '適正'}</span></td>
      <td><button type="button" class="cs-btn cs-btn-sm cs-btn-inlay" data-inv-restock="${it.sku}">+10 補充</button></td>
    </tr>`;
  }).join('');
}

function renderReports() {
  const p = PERIOD_DATA[period] || PERIOD_DATA['30D'];
  const head = $('#report-heading');
  if (head) head.textContent = `期間レポート分析（${p.label}）`;
  const bars = $('#report-bars');
  if (bars) {
    bars.innerHTML = p.reports.map((r) => `
      <div class="report-bar">
        <div class="report-bar-meta"><span>${r.name}</span><b>${r.pct}% · ${money(r.amount)}</b></div>
        <div class="report-bar-track"><div class="report-bar-fill" style="width:${r.pct}%"></div></div>
      </div>`).join('');
  }
  const metrics = $('#report-metrics');
  if (metrics) {
    metrics.innerHTML = `
      <div><span>平均受注単価</span><output>${money(p.avgOrder)}</output></div>
      <div><span>納期遵守率</span><output>${p.fulfillment}</output></div>
      <div><span>集計対象期間</span><output>${period} (${p.label})</output></div>`;
  }
}

function renderSoftwareNav() {
  $('#sw-section').textContent = activeSwNav;
  const pOverview = $('[data-sw-panel="overview"]');
  const pLedger = $('[data-sw-panel="ledger"]');
  const pInv = $('[data-sw-panel="inventory"]');
  const pRep = $('[data-sw-panel="reports"]');
  const pSet = $('[data-sw-panel="settings"]');
  const statusFilters = $('#ledger-status-filters');

  if (pOverview) pOverview.hidden = activeSwNav !== '概要';
  if (pLedger) pLedger.hidden = !(activeSwNav === '概要' || activeSwNav === '取引');
  if (statusFilters) statusFilters.hidden = activeSwNav !== '取引';
  if (pInv) pInv.hidden = activeSwNav !== '在庫';
  if (pRep) pRep.hidden = activeSwNav !== 'レポート';
  if (pSet) pSet.hidden = activeSwNav !== '設定';

  if (activeSwNav === '在庫') renderInventory();
  if (activeSwNav === 'レポート') renderReports();
  if (activeSwNav === '設定') {
    requestAnimationFrame(() => refreshSegmentedControls(pSet));
  }
  renderLedger();
}

$('#sw-period').addEventListener('cs:select', (e) => {
  period = e.detail.value;
  renderKpis();
  renderChart();
  renderReports();
});
$('#sw-search').addEventListener('input', () => {
  renderLedger();
  if (activeSwNav === '在庫') renderInventory();
});

function selectLedgerRow(id) {
  selectedLedgerId = selectedLedgerId === id ? null : id;
  triggerDetent('normal');
  renderLedger();
}
$('#ledger-body').addEventListener('click', (e) => {
  if (e.target.id === 'sw-reset') {
    $('#sw-search').value = '';
    ledgerStatusFilter = 'すべて';
    $$('[data-ledger-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ledgerFilter === 'すべて')));
    renderLedger();
    $('#sw-search').focus();
    return;
  }
  const tr = e.target.closest('tr[data-ledger-id]');
  if (tr) selectLedgerRow(tr.dataset.ledgerId);
});
$('#ledger-body').addEventListener('keydown', (e) => {
  const tr = e.target.closest('tr[data-ledger-id]');
  if (tr && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    selectLedgerRow(tr.dataset.ledgerId);
  }
});
$('#ledger-detail')?.addEventListener('click', (e) => {
  if (e.target.closest('[data-detail-close]')) {
    selectedLedgerId = null;
    renderLedger();
    return;
  }
  const settleBtn = e.target.closest('[data-detail-settle]');
  if (settleBtn) {
    const rec = LEDGER.find((r) => r.id === settleBtn.dataset.detailSettle);
    if (rec) {
      rec.status = '確定';
      triggerDetent('heavy');
      renderLedger();
      showToast({ title: 'ステータスを更新しました', message: `${rec.id}（${rec.client}）を「確定」へ変更しました。`, tone: 'success' });
    }
    return;
  }
  const rcptBtn = e.target.closest('[data-detail-receipt]');
  if (rcptBtn) {
    const rec = LEDGER.find((r) => r.id === rcptBtn.dataset.detailReceipt);
    if (rec) {
      triggerDetent('normal');
      showToast({ title: '伝票控えを発行しました', message: `${rec.id} · ${rec.client}（${money(rec.amount)}）`, tone: 'info' });
    }
  }
});

$$('[data-ledger-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ledgerStatusFilter = btn.dataset.ledgerFilter;
    $$('[data-ledger-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    triggerDetent('normal');
    renderLedger();
  });
});

$('#inv-body')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-inv-restock]');
  if (!btn) return;
  const item = INVENTORY.find((it) => it.sku === btn.dataset.invRestock);
  if (!item) return;
  item.qty += 10;
  triggerDetent('normal');
  renderInventory();
  showToast({ title: '在庫を補充しました', message: `${item.sku}（${item.name}）を +10 個追加しました（計 ${item.qty} 個）。`, tone: 'success' });
});

$('#report-export')?.addEventListener('click', () => {
  triggerDetent('normal');
  const p = PERIOD_DATA[period] || PERIOD_DATA['30D'];
  showToast({ title: 'CSVレポートを生成しました', message: `atelier-report-${period.toLowerCase()}.csv（${p.label}）を書き出しました。`, tone: 'success' });
});

const setThresh = $('#set-thresh');
setThresh?.addEventListener('input', () => {
  $('#set-thresh-out').textContent = setThresh.value + ' 個';
  renderInventory();
});
$('#set-currency')?.addEventListener('cs:select', (e) => {
  activeCurrency = e.detail.value;
  renderKpis();
  renderLedger();
  renderReports();
  showToast({ title: '表示通貨を変更しました', message: `コンソール集計を ${activeCurrency} 表示へ切り替えました。`, tone: 'info' });
});
$('#set-save')?.addEventListener('click', () => {
  triggerDetent('heavy');
  showToast({ title: 'システム設定を保存しました', message: `通貨 ${activeCurrency}・アラート閾値 ${setThresh?.value || 12} 個を適用しました。`, tone: 'success' });
});

$$('[data-sw-nav]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-sw-nav]').forEach((x) => x.setAttribute('aria-current', String(x === b)));
  activeSwNav = b.dataset.swNav;
  triggerDetent('normal');
  renderSoftwareNav();
}));

const harm = $('#sw-harm'), glow = $('#sw-glow');
const ctrl = { freq: $('#sw-freq'), phase: $('#sw-phase') };
let masterAmp = Number($('#sw-gain-dial').dataset.value || 65);
function renderWave() {
  const f = Number(ctrl.freq.value), a = masterAmp, ph = Number(ctrl.phase.value) * Math.PI / 180;
  const W = 260, H = 110, mid = H / 2, pts = [], hpts = [];
  const hasHarm = harm.getAttribute('aria-checked') === 'true';
  const hasGlow = glow.getAttribute('aria-checked') === 'true';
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
  $('#wave-core')?.setAttribute('d', d);
  $('#wave-harm').setAttribute('d', hasHarm ? hpts.join(' ') : '');
  $('#wave-svg')?.setAttribute('data-rim-trace', hasGlow ? 'on' : 'off');
  const gs = $('#sw-glow-state');
  if (gs) gs.textContent = hasGlow ? 'ON' : 'OFF';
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
renderSoftwareNav();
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
