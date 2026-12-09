# LITHO-CERAMIC — Sintered Ceramic UI Design System (v6.0)

**Litho-Ceramic** は、ガラス透過・背景ぼかし（Blur）を完全に排除し、「高密度な不透明焼結セラミック」「CNCエンドミルによる減算切削の奥行き」「極細マイクロルミ（Micro-Lume）発光スリット」で構築した次世代ラグジュアリーUIデザインシステムです。

## 1. 2つの物理サーフェス
| モード | 物理素材 | Level 0 基準面 | Level -1 切削凹部 | Level +1 象嵌プレート | Micro-Lume 基準色 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SiC Dark** (`data-theme="dark"`) | 焼結炭化ケイ素 | `#202124` | `#141517` | `#282A2E` | Ice Blue `#6CCBFF` (`#EFFAFF` core) |
| **Alumina Porcelain** (`data-theme="light"`) | 無釉アルミナ白磁 | `#F3F1EB` | `#E2DFD6` | `#F7F5F0` | Precision Blue `#2196F3` (`#C7EAFF` core) |

## 2. 4階層 減算深度モデル（Subtractive Depth）
1. **Level -1 — Milled Recess**: セグメント制御の溝、スライダーのトラック、入力欄、ダイヤルの目盛り溝。深く硬い内壁シャドウと下辺の微細なキャッチライト。
2. **Level 0 — Base Slab**: 均一な吸光マット面＋極微細な焼結マイクログレイン。
3. **Level +1 — Inlaid Plate**: 2×2機能タイル、ロータリーダイヤルの外周ベゼル・中央パック、アクティブなピル型タブ。1px 45°マイクロ面取りハイライトと指向性シャドウ。
4. **Level +2 — Floating Monolith**: 透過ゼロのディミング＋高密度アンビエントオクルージョンによるモーダル／トースト。

## 3. ファイル構成（そのまま流用可能）
- `css/litho-tokens.css` — SiC Dark / Alumina Porcelain および Micro-Lume 発光パレット（Ice Blue / Amber / Emerald）
- `css/litho-components.css` — セグメント、3リング・ロータリーダイヤル、スライダー、マイクロルミ・タイル、スイッチ、モーダル、トースト
- `js/litho-engine.js` — ゼロ依存の物理操作エンジン（ドラッグ・ホイール・矢印キー対応ダイヤル、スライダー同期、臨界減衰デテント音）
- `index.html` / `css/studio.css` / `js/app.js` — System Control リファレンス（Dark × Light 同期）、Component Kit、Desktop/Web 展開例
