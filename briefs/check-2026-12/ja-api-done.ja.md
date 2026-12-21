# 日本語 API 訳の更新 (1.34.0 の TSDoc 変更分)

モデル: claude-sonnet-5-5

## 結果
- 訳したエントリは 145 件 (新規 102、stale 43。stale は外した)。`node scripts/api-ja-extract.mjs` は 0 untranslated、0 stale。
- `npx --yes typedoc@0.28.20 --emit none` は警告 0、終了コード 0。
- プレースホルダー・`{@link}`・インラインコードの個数と内容の自己チェックは、私の 145 件すべてで一致 (改行を含むコードスパンも原文どおり)。
- 自己チェックで不一致の 4 件 (ewma#summary、qcc#summary、ScheffePostHocResult.names#summary、mleConfint#summary) は、今回の対象外の既存の訳で、私は触れていない。
- 訳の目視点検は、訳した全 145 件を原文と突き合わせて行った (抜き取り 20 件を含む)。

## ファイル別の件数
| ファイル | 件数 |
|---|---|
| agreement-reliability-and-factor-analysis.json | 3 |
| causal-inference.json | 11 |
| descriptive-statistics.json | 3 |
| distributions.json | 1 |
| effect-sizes-and-power.json | 1 |
| estimated-marginal-means.json | 4 |
| hypothesis-tests.json | 3 |
| linear-models-and-anova.json | 1 |
| meta-analysis.json | 40 |
| mixed-models.json | 2 |
| multivariate-analysis.json | 10 |
| numerical-methods.json | 6 |
| regression.json | 20 |
| smoothing.json | 2 |
| survival-analysis.json | 11 |
| time-series.json | 27 |
| 合計 | 145 |


## 用語集にない訳語、新しく決めた言い回し
- warnings の定型文: "R's warnings, each once, in R's order (an empty array when there are none)" → 「R の警告です。各警告は 1 回ずつ、R と同じ順序で並びます (なければ空の配列)」。後ろに「: 当てはめの警告です。」などを続けた。
- "gives none of its own" → 「自身の警告はありません」。
- "Alias of `x`: the same value." → 「`x` の別名です (同じ値です)。」(用語集の「別名」に従った)。
- "study without weight" → 「重みのない研究」、"get no weight" → 「重みが付きません」。
- "hat values" → 「ハット値」 (用語集どおり)。
- "round half to even" → 「四捨五入で .5 は偶数側」(ocsbCritical)。
- "equicoordinate" は既存の「等座標」を維持。
