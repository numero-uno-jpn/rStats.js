# format() 表示改善 b2 — ChatGPT 作業報告

## 区切り 1 — 汎用表・glmSummary・forecast
- 回答した check: なし（check-1 は未提出）。
- `src/format/shape.ts`: `{ rows, cols, values }` を行名・列名つき行列として認識。`columns` 形式との互換性は維持。
- `src/format/generic.ts`: 既存の `namedMatrix` 経由で汎用表示するため、`manovaSummary`・`ca`・`kmeans`・`cmdscale`・`isoMDS`・`sammon` の同形データを共通処理。
- `src/models/glm.ts`: `GlmSummary.coefNames` を追加し、当てはめの列名を QR の pivot 順に保持。
- `src/format/families.ts`: glm の係数表を項名つきで表示。`covUnscaled`・`covScaled` は通常表示から外し、`full: true` では汎用表示に残す。forecast は予測値と水準ごとの下限・上限を一表にする。
- `src/format/{locale,ja,zh,ko,es,de,fr,pt}.ts`: forecast の列見出しを追加。
- `test/formatB2146-stage1.test.ts`: 汎用表、glmSummary、複数水準・単一水準の forecast の英語・日本語表示を追加。実行は依頼者側の check 待ち。
- 表示例 (en): `Point Forecast | Lo 80 | Hi 80 | Lo 95 | Hi 95`
- 表示例 (ja): `予測値 | 下限 80 | 上限 80 | 下限 95 | 上限 95`
- Choice: V1 — forecast の時点行名は、結果に `time` または `index` があればそれを使い、なければ 1 始まりの連番とした。入力オブジェクトが時系列属性を別形式で保持する場合は check 結果に応じて調整する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは閲覧・参照・再現していない。根拠は本リポジトリの TypeScript 実装と依頼者提供の print-reference.txt のみ。ウェブ検索は行っていない。
