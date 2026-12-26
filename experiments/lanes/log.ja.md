# 平均・分散の計算を 4 つの部分和で速くする (claude-code-work #33、2026-12-26)

提案は vivobook15 / rStats.cpp から。double-double の和は、前の足し算が終わるまで次に進めない。和を 4 つに分けると、待たずに進められる。

## したこと

- `src/internal/lanes.ts` (`scripts/gen-lanes.py` が書く): `laneSum`・`laneDeviations`・`laneSquares`・`laneProducts`。64 個以上のときに `summary.ts` が使う。有限でない値が出たら undefined を返し、今までのループに任せる。
- 提案からの違い: `sumProducts3` (`cor`) も、積和 1 回と平方和 2 回に分けて使う。変数名を整え、繰り返しは生成にした。
- 前処理: 1 要素ごとの関数呼び出し (`filter`・`map`・`some`・`find`) をループと配列の写しに替えた (`dropNaN`・`scaleToUnit`・`unitExponent`・`checkSample`・`cov.ts`・`groups.ts`・`groupMoments`)。`tTest` では、計算より前処理のほうが重かった。

## 結果の一致

- `same.mjs`: 7 種類のデータ 約 11 万組で、`mean`・`variance`・`sd`・`cov`・`cor`・`tTest` の統計量は前の版とビットまで同じ。
- `test/fixtures/summary-bits.json` を取り直した。206 通りのうち変わったのは `meanDD` 21、`centered` 29、`pearsonDD` 79 だけで、どれも下位の double (上位は 0 件、相対で最大 9.8e-30)。
- 先方の試験では、正しい共分散が 0 のとき 1e-33 ほどの端数が変わる。
- `test/lanes.test.ts`: 正確な整数の和と比べ、`lost` の上限が成り立つこと。

## `wilcoxTest`・`rank`・`lm`

- 並べ替え (`src/internal/sortNumbers.ts`、512 個以上): 値の範囲を等分した入れ物に分け、入れ物の中だけを並べ替える。順位も入れ物の中だけを探す。最初の版は、値の範囲だけで分けたので、対数正規や外れ値のあるデータで 3〜4 割遅くなった。混み具合を数え、混むときは double の上位 32 ビット (指数と上の桁) で分け、それも混むときは元の方法に戻す。外れ値とコーシー分布で残る遅れは約 1 割。
- `sort-same.mjs`: 13 種類のデータ 約 1.9 万組で、`rank`・`quantile`・`median`・`wilcoxTest` はすべて同じ。
- `lm`: 足し算の順序は変えず、関数呼び出しと使わない写しを減らした (`ddLeastSquares.ts`・`lm.ts`・`fitUsage`)。4 分割は使っていない (下位の桁が変わり、係数や効果の最後の桁に出うるため)。
- `lm-same.mjs`: 重み・欠損・因子・offset・極端な単位を含む 約 3.1 万組で、`lm` (式と行列)・`anova`・`aov` の結果全体がビットまで同じ。

## 速さ

`times.txt` (Mac mini、Apple Silicon、Node 24.19.0、最短の時間 ms)。SciPy 1.18.1・NumPy 2.5.5 は `scipy_times.py`、numpy の配列を渡した時間。

- `lm` は R の `lm` と同じだけの結果を返すので、`linregress` (傾きと切片だけ) との比は公平な比較ではない。
- 30 個では、ほとんどの時間が分布関数と結果の組み立てで、4 分割は効かない。
