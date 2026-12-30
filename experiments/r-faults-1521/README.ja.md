# R とパッケージの誤りの再現 (2026-12-30)

ファジングで R の側と判定した違いのうち、違いのデータベースに番号のなかったものを R 4.6.2 で再現した記録。

- `make.mjs`: ファジングの例を R のデータに書き出す。`data.R`: そのデータ。
- `repro.R`: R の答えと、rStats.js に頼らない確認 (単位を変えた R 自身の答え、または式どおりの計算) を並べる。`cat data.R repro.R | Rscript --vanilla -`。
- `repro.txt`: 出力。登録した項目は D1722 から D1747、報告の候補は R129 から R137 (まだ送っていない)。
- 使った版: afex 1.5.1、ordinal 2026.7.26、metafor 5.2.1、coxme 2.2.22、forecast 9.1.0、emmeans 2.0.4、nnet 7.3.21、MASS 7.3.66、lme4 2.0.6、survival 3.8.12。
- 登録しなかったもの: `loess` (`symmetric`、`loess#1500013787`) のエラーと、`coxph` の逸脱度残差の NaN (既知の違い `resid-deviance-nan`) は、ここでは再現しなかった。
- `given-meta`・`given-glmer-polr`・`given-glmer-far`・`given-glmer-offset` (`.R` と `.txt`): `watch1521m` の `given` から。D1751 から D1754、報告の候補は R139 (lme4) と R140 (meta)。ordinal・lme4・MASS・meta の版は上と同じイメージ (`rstats-oracle-amd64:4.6.2-w147b`)。
