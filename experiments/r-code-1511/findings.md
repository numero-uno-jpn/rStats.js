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

## Found by mixing the options of the cases (two rounds over every area, about 6,700 calls)

5. `free1waySummary` with `alternative: "less"` or `"greater"`: the p-values of the coefficient table stay two-sided;
   R's `summary()` of a free1way fit gives them one-sided (coefficients with z -0.103 and 0.659, "greater": R 0.541 and
   0.255, rStats.js 0.918 and 0.510). The p-value of the test agrees. Not in the list.
6. `epiSsninfb`, power for a total `n` with `r` other than 1: rStats.js reports 66 and 34 (n = 100, r = 2) and computes
   the power with 68 and 34 (0.94481; R 0.94361, which is the formula with 66 and 34). Not in the list.
7. `ccf` with `demean: false`: R's `ccf()` gives the same as with TRUE (it does not hand `demean` on); rStats.js leaves the
   means in. Not in the list; the ccf entry could say so.
8. `rlm` with `scaleEst: "Huber"` or `"proposal 2"` where every robust weight is 1: the coefficients do not change, so R
   stops at once and its scale is not at the solution (R 1.434294, rStats.js 1.458383). D1293 covers the stopping rule but
   not this case.
9. `qcc` of type "p" with `confidence.level`: R (qcc 2.7) stops ("dims [product 2] do not match the length of object").
   Not in the list.

## The six examples of `ets` from the differential fuzzing, computed again with the code of 1.51.0 (2026-12-28)

R: forecast 9.1.0, without a time limit. The code of `ets` was not changed.

| Example | Result |
|---|---|
| `ets#400005385` (MAA, period 12, 192 values from 1 to 5) | **A fault of the search.** rStats.js stops at log-likelihood -541.3102 (alpha 0.0001), R at -524.3207 (alpha 0.816, smallest fitted value 0.77). The likelihood is the same function: with R's estimates its definition gives -524.3207, and rStats.js with R's three smoothing parameters fixed gives -523.7904, better than R. By alpha fixed: 0.1 -545.99, 0.3 -546.02, 0.5 -534.85, 0.7 -525.63, 0.8 -523.88, 0.9 -524.18: a valley near 0.3 that the starts do not cross. |
| `ets#400010739p` (AAN, damped) | No fault: -95.8796225 against R's -95.8796234. R stops a little earlier, which moves the forecasts. |
| `ets#400010724` (AAA, damped, 1 2 1 3 repeated) | An exact fit (variance 0, likelihood infinite). R gives it, rStats.js the error "no model able to be fitted". Open: give the exact fit, or a clearer error. |
| `ets#400000345` (ZZZ, 135 values, one of 10002) | rStats.js and R both over the time limit. Not looked into. |
| `ets#400004713`, `ets#400006036` (alpha exactly 0.5) | No fault: all the values are the same, so nothing determines alpha. |

A start (or a scan) at a large alpha would reach the first one. It needs a run over random series, for the gain and the time.

## The order of labels and the locale of R (found by the independent review, 2026-12-28)

`LC_ALL=C.UTF-8`, which scripts/oracle.sh sets, does not give R the order of code points: `sort(c("a", "B"))` is `a B`
there, as with en_US.UTF-8, and `B a` only with `LC_ALL=C` (`locale.R`). The code of the cases, their labels changed to a
mixture of upper and lower case, was run under C and en_US.UTF-8 and the results compared (641 calls): netmeta and what
follows it, `pivotWider` with `namesSort` and the simulations from mixed models changed, and have a note now. The rest
is the same but for the last digits of the searches of `clmm` and `coxme`.
