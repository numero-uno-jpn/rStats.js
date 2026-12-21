# 1.46.0 段階 (b) 深いレビュー (2 回目)

土台: `03e0ff4e355acc08f7333c301d437034175012a9`
対象ブランチ: `chatgpt/levels-146-review2`

## Round 1 — 仕組みの中心

### 読んだ範囲
- `src/internal/dataUsage.ts`: 1–612 行、全体を逐行確認。
- `src/models/naAction.ts`: 1–約 280 行、全体を逐行確認。
- `src/models/naFail.ts`: 1–127 行、全体を逐行確認。
- `src/models/modelFrame.ts`: 1–234 行、全体を逐行確認。
- `experiments/levels146-review-b2/round1.diff` と `round1.files` を確認。

### 所見
1 行ずつ読んだが所見なし。今回の範囲では、Usage の入れ子復元は `try/finally` で行われ、`unreported` は `withUsage(undefined, ...)` を通じて外側の受け皿を遮断していることを確認した。fit の `rows` と sink から `dataUsage` を組み立てる経路、`naAction` の欠測行、重み 0 の扱いについて、コード上で確実な誤りと断定できる再現例は得られなかった。

## Round 2 — 生存時間

### 読んだ範囲
- `experiments/levels146-review-b2/round2.files` と `round2.diff` の全体を確認。
- 変更箇所とその呼び出し経路として、`coxph` の配列・式形式、`fitCoxph` の行選択とクラスター集計、`survFrame` の合成列作成、`survfit` の式形式・配列形式、`survfitCoxph` の fit 形式、`survreg` の配列・式形式、`coxme` の入口を確認。
- `src/models/survivalFormula.ts` 311–316 行、`src/models/coxph.ts` 1123–1208 行および 1240–1345 行・1596–1608 行を逐行確認。

### 所見

| ID | 重さ | 場所 | 要約 | 再現の呼び出し | 期待と、起きると考える結果 | 確かさ |
|---|---|---|---|---|---|---|
| C2-1 | high | `src/models/survivalFormula.ts:316` | 式形式の `coxph` / `survfit` が `id` の値を無条件に `String(x)` に変換するため、数値 ID と同じ表記の文字列 ID が同一 subject / cluster に統合される。 | `coxph("Surv(start, stop, status) ~ x", { start: [0, 0, 0, 0], stop: [1, 2, 3, 4], status: [1, 0, 1, 0], x: [0, 1, 2, 3] }, { id: [1, "1", 2, "2"], robust: true })` | `GroupLabel` は number と string の両方を許し、配列形式では型を区別して ID を扱う。したがって 4 subject / cluster が期待されるが、式形式では `"1"` と `1`、`"2"` と `2` がそれぞれ統合され、2 cluster として robust variance が計算される。ID の型によって推定分散・標準誤差が変わり得る。 | 確実 |

### クリーンルーム
公開ヘルプ・論文・対象リポジトリ内のコードと差分だけを使用した。R、R パッケージ、GPL ソースの本体・ミラー・引用は閲覧・使用していない。関数名だけのウェブ検索は行っていない。
## Round 3 — 当てはめ

### 読んだ範囲
- `experiments/levels146-review-b2/round3.files` と `round3.diff` の全体を確認。
- `glm` の matrix / formula 経路、`clm` の fit と派生結果、`emmeans` / `emtrends` の one-sided / two-sided 経路、`rma` / `confintRma` / `predictRma` / `regtest`、`match` の unmatched 行記録を確認。
- 特に `src/models/emmeans.ts` 55–68 行、194–202 行、2187–2200 行を確認。

### 所見

| ID | 重さ | 場所 | 要約 | 再現の呼び出し | 期待と、起きると考える結果 | 確かさ |
|---|---|---|---|---|---|---|
| C3-1 | medium | `src/models/emmeans.ts:197-198`、`2194-2197` | `emmeans` / `emtrends` の two-sided 形式が `EmmList` / `EmtrendsList` の外側オブジェクトに `dataUsage` を付けず、内側の grid だけに付ける。 | `const fit = lm("y ~ g", { y: [1, 2, 3, 4], g: ["a", "a", "b", "b"] }); const out = emmeans(fit, "pairwise ~ g"); out.dataUsage;` | `EmmList` は `DataUsageResult` を拡張し、設計上も fit から作る結果には元 fit の `dataUsage` を継承する。期待は `out.dataUsage` に fit の値があること。実際の two-sided 分岐は `{ emmeans, contrasts }` をそのまま返すため、`out.dataUsage` は未設定で、内側の `out.emmeans.dataUsage` と `out.contrasts.dataUsage` だけが存在する。同じ欠落が `emtrends(fit, "pairwise ~ g", { var: "x" })` にもある。 | 確実 |

### クリーンルーム
公開ヘルプ・論文・対象リポジトリ内のコードと差分だけを使用した。R、R パッケージ、GPL ソースの本体・ミラー・引用は閲覧・使用していない。関数名だけのウェブ検索は行っていない。
## Round 4 — 検定の補助

### 読んだ範囲
- `experiments/levels146-review-b2/round4.files` と `round4.diff` の全体を確認。
- `dropNaN`・`completePairs`・`completeRows`、`labelledGroups`、`pairwiseTTest` / `pairwiseWilcoxTest` / `pairwisePropTest`、`kruskalTest` / `friedmanTest` / `pageTest` / `quadeTest` / `flignerTest` / `moodTest`、`aov` / `TukeyHSD` / `zTest`、`multipleComparisons.layout` とその結果生成関数を確認。
- 各変更箇所について、入力行番号がフィルタ前の配列・行列の index で記録されること、sample / group / block の parts が独立した index 空間を保つことを確認。

### 所見
1 行ずつ差分を確認したが所見なし。特に、複数標本の parts は各標本内の行番号を保持し、群ラベル欠測と値欠測は別の理由で記録される。ブロック行列の欠測は元の block index で記録され、formula 形式では行単位の使用状況と block 単位の使用状況が別々に保持されていた。今回の範囲では、再現可能な行番号のずれ、欠測・重み 0 の二重計上、全欠測または 1 件残存時の確実な誤りは確認できなかった。

### クリーンルーム
公開ヘルプ・論文・対象リポジトリ内のコードと差分だけを使用した。R、R パッケージ、GPL ソースの本体・ミラー・引用は閲覧・使用していない。関数名だけのウェブ検索は行っていない。
