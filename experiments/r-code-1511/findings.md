# 1.51.1 の照合で見つかった、差異の一覧にない違い (計算コードは未変更)

1. `mcreg` の PBequi と analytical: 点推定は同じだが、ばらつきの大きいデータで標準誤差が違う。
   x = 1.83 0.5 1.62 2.48 1.68 1.88 1.55 3.06 1.3 2.2、y = 0.878 0.647 0.598 2.05 1.06 1.29 1.07 3.14 1.31 1.9:
   傾きの SE は R 1.452536、rStats.js 0.582228。1000 倍して整数にしても同じ。直線に近いデータでは一致する。どちらが正しいかは未調査。
2. `glmRstandard` などの `rstandard.glm` の dispersion: 断る理由にしたが、差異の一覧に項目がない。

## classIntervals: the size of the random sample above `largeN` (styles "fisher" and "jenks")

classInt 0.4.11 draws min(ceiling(samp_prop n), largeN) values (and adds the range); rStats.js draws
ceiling(sampProp n), whatever `largeN` is (src/multivariate/classintervals.ts). With the defaults (3000 and 0.1) the two
part above 30,000 distinct values. `classint-sample2.R`: the number drawn that reproduces classInt's breaks over 12
seeds is 8 for 0.3 x 24, and 10 (= largeN) for 0.5, 0.6, 0.7 and 0.9 x 24. Not in the list of differences.

## mjca: the adjusted analysis of a subset of the categories

The singular values of `mjca(x, { subsetcat })` with the default `lambda` "adjusted" differ from the ca package's:
the 16-row table of test/fixtures/mjcaSubset.json, subset 1 3 4 6 8: R 0.0529188 and 0.0081674, rStats.js 0.0413460.
The total inertia agrees (test/mjcaSubset.test.ts checks only that). The code marks it as unresolved
(UNRESOLVED-mv-2); the list of differences has the indicator and Burt cases only (D1558, D1559).
