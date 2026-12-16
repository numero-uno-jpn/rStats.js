# 独立コードレビュー: format 改善 (1.46.0 b2)

対象ブランチ: `chatgpt/levels-146-review-b2`
レビュー基準: 土台 `6258002f5d292776b6ae93fb6f27d375fd1119f2`
差分: `experiments/levels146/12-b2/review.diff`

## 所見

### F1 — high — study labels を付けた Mantel–Haenszel / Peto の metainf が失敗する

- **場所:** `src/meta/metaextra.ts:375`（土台コミット）
- **要約:** 再計算用の部分データに、元データ全体の `studlab` をそのまま渡すため、部分集合の研究数とラベル数が合わず、`metainf()` が例外になる。
- **再現:**

```ts
const m = metabin(
  [1, 2, 3],
  [10, 10, 10],
  [2, 1, 2],
  [10, 10, 10],
  { method: "MH", studlab: ["A", "B", "C"] },
);
metainf(m);
```

- **期待と、起きると考える結果:** `metainf(m)` は各研究を 1 件ずつ除いた 3 行の結果を返し、各行に除外対象の研究名を表示するのが期待される。ところが `refitOf` は部分集合 `rows` で入力配列だけを絞り、375 行目で `{ ...r.options, ...over }` を再利用する。`r.options` には元の 3 件の `studlab` が残るため、2 件の部分データで再実行された `metabin` の `attachStudyLabels` は長さ不一致を検出して `RangeError` を投げる。既定の `method: "MH"` でも同じ経路になる。
- **確かさ:** 確実

## 指示書 3 節の確認

1. **数の誤り:** 読んだが所見なし。forecast の下限・上限の列対応、cuminc の時点の和集合、メタ分析の指数変換と重みの表示経路を確認した。F1 は数値の誤りではなく、再計算時の入力ラベル長の問題。
2. **行と列の取り違え:** 読んだが所見なし。glmSummary の pivot 順、cuminc の曲線名と時点、trimfill の元研究の並びと補完研究、metainf/metacum の表示ラベルを確認した。
3. **形の判定の横取り:** 読んだが所見なし。families の優先順、objectTable のラベル付き文字セル経路、namedMatrix の数値行列経路を確認した。
4. **studlab と sm の検査:** F1 を確認。studlab の長さ検査自体は機能するが、metainf の refit が部分データ用にラベルを絞っていない。その他に確実な所見なし。
5. **8 言語:** 読んだが所見なし。追加された message キーと置換パラメータを de/es/fr/ja/ko/locale/pt/zh で確認した。
6. **互換:** 読んだが所見なし。format / print / toBlocks のオプション追加と、既存の数値行列・表の分岐を確認した。
7. **そのほか:** 読んだが所見なし。入力配列の変更や、今回の差分から確実に指摘できる追加の性能問題は確認できなかった。

## クリーンルームの確認

R、R のパッケージ、GPL のソースは読まず、思い出して記述せず、引用もしていない。ウェブ検索も行っていない。確認に使ったのは、このリポジトリのソース・差分・指示書と、指定された `print-reference.txt` の出力だけである。
