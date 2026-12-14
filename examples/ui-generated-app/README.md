# UI 自動生成サンプル

このサンプルは、生成済み UI metadata から `mean` と `tTest` formula overload の設定フォームを構築し、入力値を既存の rStats.js 関数へ渡すブラウザーアプリです。関数専用のフォーム項目は手書きしていません。`tTest` ではアプリ側の `data-frame-picker` adapter でサンプル DataFrame を選択します。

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
5. `invokeUiFunction` で入力を検証し、既存の `mean` を呼び出す。
6. `tTest` の formula overload を選び、アプリ固有の DataFrame picker adapter から入力データを渡す。

これは vanilla DOM の最小サンプルです。実用アプリでは、データセット選択 adapter、エラー表示、結果表示、テーマ、状態管理などをアプリ側で拡張してください。
