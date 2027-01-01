# arima の選択肢の組 (1.52.2)

1.52.2 の探索の変更で、`arima` のソースは `includeMean`・`method` の組と、`init`・`kappa`・`transformPars`・`xreg` の組も一緒に読むようになった。
`scripts/fuzz-coverage.mjs` では比べていない組に数えられる (113 → 230) ので、小さな決まったデータで 44 通りを R 4.6.2 と比べた
(`compare.mjs <束>`、R の側は `combos.R` と出力 `combos.txt`)。

- 38 通りが一致。残る 6 つは rStats.js の対数尤度のほうが高い (`includeMean: false` の 2 つと、`init` と `xreg` のある 4 つ。R は低い所で止まる
  かエラー。D1714 と同じ種類)。
- データの極端な特徴 (欠測・外れ値など) との組は、ここでは比べていない。被覆配列の実験にも入れていないので、組は `todo.json` に残る。
