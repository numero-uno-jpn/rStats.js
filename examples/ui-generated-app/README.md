# UI 自動生成サンプル

このサンプルは、生成済み UI metadata から `mean`、`tTest` formula overload、`princomp`、`princompPredict` の設定フォームを構築し、入力値を既存の rStats.js 関数へ渡すブラウザーアプリです。関数専用のフォーム項目は手書きしていません。

- `mean`: built-in numeric-vector input
- `tTest`: アプリ側の `data-frame-picker` adapter で DataFrame を選択
- `lmer`: DataFrame adapter で反復測定データを選び、混合モデル fit を作成
- `emmeans`: kind-filtered `model-result-picker` で元の lmer fit object を選び、推定周辺平均を計算
- `princomp` / `varimax`: 同じ `matrix-picker` adapter で観測データ行列と矩形の因子負荷量行列を入力
- `princompPredict`: `model-result-picker` adapter で直前に作成した PCA fit を選び、別の数値行列を渡す
- `record-input`: JSON-compatible object を検査して渡す再利用可能な adapter helper も含む

matrix adapter は JSON を解析し、空行列・不揃いの行・非数値・非有限値を拒否してから数値行列を渡します。record adapter は JSON object のみを受け付け、null / 配列 / scalar を拒否します。vector-or-matrix adapter は有限な数値ベクトルも受け付け、API が許す両方の形を保持します。model-result adapter も UI 用 ID ではなく、選択した `PrincompResult` オブジェクト本体を渡します。

## 起動方法

リポジトリのルートで実行します。

```sh
npm run example:ui
python -m http.server 8000
```

ブラウザーで <http://localhost:8000/examples/ui-generated-app/> を開きます。

`npm run example:ui` は UI metadata の生成、rStats.js の build、サンプル bundle の生成を順に行います。出力 bundle は `dist/ui-generated-app.js` に作られます。大きな manifest JSON は bundle に埋め込まず、package data export と同じ `dist/ui-api-metadata.json` をブラウザーから別途読み込みます。

## この例が示すこと

1. TypeScript API inventory から UI metadata を生成する。
2. 関数 ID と overload ID から `ResolvedUiDefinition` を取得する。
3. `renderUiForm` で control 定義からフォームを描画する。
4. 入力状態をアプリ側で保持する。
5. `invokeUiFunction` で入力を検証し、既存の関数を呼び出す。
6. DataFrame / matrix / model-result のアプリ固有 adapter が、UI 選択値ではなく実際の関数入力オブジェクトを渡す。

これは vanilla DOM のサンプルです。データ管理、adapter、エラー表示、結果表示、テーマ、状態管理はアプリ側で拡張できます。
