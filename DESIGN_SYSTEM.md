# Litho-Ceramic & Carved Silk v2 — Design System Guide

透過・ぼかし（`backdrop-filter`）・ネオン滲みを完全に排除し、**高密度不透明素材・リアルタイム異方性光学シェーダー・精密面取りエッジ・機械的デテント物理**によって次世代の高級UIを構築するゼロ依存デザインシステムです。

---

## 1. 2つのラグジュアリー体系の使い分け

| 項目 | **Litho-Ceramic（リソ・セラミック）** | **Carved Silk v2（カーヴド・シルク）** |
| :--- | :--- | :--- |
| **世界観** | 高級機械式時計・ライカ・焼結セラミック計器 | 美術館・建築石材・流動サテンシルク・エディトリアル |
| **ベース素材** | 炭化ケイ素（`#090A0D`） / 無釉白磁（`#EAE6DF`） | 黒曜石（`#0D0E11`） / 石灰岩（`#F1EDE6`） |
| **光学シェーダー** | CNC線形ヘアライン＆同心円サンレイ異方性 | 2軸織物シルク異方性＋温潤光沢 |
| **エッジ規定** | 単色実線ボーダー禁止・0.5px 45°金属面取り | 45°マスク面取り＋精密ヘアライン |
| **空間階層** | Level -1 Milled Recess（硬質壁面影）〜 Level +2 Floating Monolith | Substrate / Recess / Plinth / Inlay |
| **状態表現** | 幅1.5–2px **Micro-Lume スリット**（側壁微反射のみ） | 貴金属象嵌＋ジュエル指標 |
| **推奨用途** | プロ向けツール・音響/金融/CAD・ハードウェア連携UI | ブランドサイト・SaaSダッシュボード・エディトリアル |

---

## 2. 禁止事項（Strict Anti-Patterns）
- `backdrop-filter: blur(...)` や半透明ガラスカードを使わない。
- `Litho-Ceramic` で単色の `border: 1px solid ...` を使わない（45°面取りハイライト＋暗部エッジで輪郭を立てる）。
- ネオンのように周囲へ滲む大きな `box-shadow` グロー（Bloom）を使わない（Micro-Lume はスリット幅1.5–2px＋側壁微反射のみ）。
- バウンス・オーバーシュートする弾性アニメーションを使わない（臨界減衰 `cubic-bezier(0.16, 1, 0.3, 1)`）。

---

## 3. 今後のプロジェクトへの3ステップ導入

### Step 1: コアファイルをコピー
以下のファイルのみをプロジェクト（React / Vue / Next.js / Tauri / Electron / 静的HTML）へコピーします：
- `tokens/litho-ceramic.tokens.json` / `tokens/carved-silk.tokens.json`
- `css/tokens.css`, `css/materials.css`, `css/components.css`, `css/litho-ceramic.css`
- `js/optical-engine.js`, `js/carved-silk-physics.js`

### Step 2: `<html>` に体系・明暗・アクセント属性を付与
```html
<!-- Litho-Ceramic (Silicon Carbide + Titanium Gold PVD) -->
<html data-system="litho-ceramic" data-theme="obsidian" data-accent="titanium-gold">

<!-- または Carved Silk v2 (Alabaster + Champagne Brass) -->
<html data-system="carved-silk" data-theme="alabaster" data-accent="brass">
```

### Step 3: 光学プレート・精密計器の初期化
```html
<div class="cs-plinth cs-optical-host" data-cs-sheen>
  <canvas class="cs-optical-canvas" data-optical="hairline" aria-hidden="true"></canvas>
  <h2 class="cs-etched">PRECISION INSTRUMENT</h2>
  <span class="cs-lume-slit cs-lume-slit--emerald" data-active="true"></span>
</div>
<script type="module">
  import { initCarvedSilk } from './js/carved-silk-physics.js';
  initCarvedSilk();
</script>
```
