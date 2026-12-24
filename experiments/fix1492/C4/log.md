# Block C4 (timeseries, multivariate), log

Base: e2682b193. In order of time.

R experiments r1-r4 (.R, .out). Every new test was run once against the unfixed source (git archive of the base,
copied into experiments/fix1492/C4/old, removed afterwards): ts 54 of 56 failed (ts-before.txt; the two that passed are
the leave-one-out value of cvLm and one other unchanged case), multivariate 18 of 18 failed (mv-before.txt).
One test written against the unfixed source used a value that overflowed in the test itself (specPgram near 1e307);
corrected, not a library fault. r1.R was first refused by the checker (dput, timeDate) and r1.out stops at its last
line (a wrong finCenter name); r2.R repeats that part.

## Items
- ts-tools/models fixed: arima0 forecasts with d, D > 0 (= R's predict); rwf lag > 1 with drift (= R); non-integer lag;
  cvLm collinear/constant columns, column offset and scale, y length; unknown option strings (runsTest, adfTest,
  ppTest, kpssTest, tsFilter, boxTest, ar with "yw", holtWinters, hw, decompose); adfTest too many lags; whiteTest
  qstar; accuracy lengths; supsmu lengths and zero weights (fixed span: NaN where a window has no weight; all weights
  0 an error); tsFilter init; tslm unobserved season; fourier n; ma doc; non-integer frequency (stl, mstl, decompose,
  hw: clear error); specPgram/spectrum doc (rows -> array of series; code kept); forecastStlm biasadj; forecastEts
  biasadj with simulated intervals; ets damped = TRUE; hw simple with NA in the first period; monthdays/bizdays/easter
  startPeriod <= 0; specPgram/cpgram offset and overflow; levels (R's rule, one helper) and predictHoltWinters level;
  predictAr(0); predictArima newxreg (doc: columns; errors); autoArima d, D with xreg and lambda (as R);
  holtWinters sStart.
- The report's monthdays(-9) value was wrong (startPeriod -9 is March 2023, as R): [31, 30] before and after; the
  fault shows at startPeriod 0 (bizdays).
- N6 boxCoxLambda loglik: fixed. N7 bizdays/monthdays/easter frequency: fixed. N13 NYSE: fixed (the exchange closed on
  2018-12-05 and 2025-01-09, national days of mourning; from my knowledge of the announced closings, not fetched here;
  R's forecast 9 does not have them, r2.out).
- N8 findfrequency: fixed for huge series. The "1 for data times 1e-160" is not a fault: forecast's rule compares the
  spectrum with 10, so a tiny series has frequency 1 by that rule.
- multivariate fixed: kmeans null/""; dpih zero IQR; classIntervals infinite values, huge range, negative
  iqrMult, sample smaller than n; lda CV columns; ldaPredict with named columns; lda dataUsage with a missing class;
  isoMDS square matrix; ckmeans zero weights; naiveBayesPredict shapes; caCoord without dim (R gives the kept
  dimensions, r1.out); dist typed arrays.

## Open or not changed
- M2 mjca rowdist / rowinertia: confirmed that R's ca gives the same values (0.1283) and that they are not the
  chi-square distances (1.0488 by definition, = the norm of rowpcoord). test/mjca.test.ts compares them with R's
  fixtures, which the fix would contradict: stopped, not changed. Needs the user's decision.
- lda default tol (second reading M8): R applies 1e-4 when omitted (r1.out). Applying it breaks two tests of
  test/lda.test.ts (extreme scales; dominant offsets), which expect the fit: reverted, TSDoc now says what happens.
  Needs a decision (apply as MASS and change those tests, or keep and record as a departure).
- classIntervals "fixed" with n at or above the number of values replaces fixedBreaks by the values (S1, suspected):
  R does the same (r1.out) and 16 cases of test/fuzz1351-multivariate-clusteredge compare with it: a change was tried and
  reverted. Needs a decision.
- M9 caSummary names (low): summary.ca's short names are not abbreviate() of the whole name ("farewell to arms
  (hemingway)" -> "frwl" in the literal table, abbreviate gives "fta("; "asia (michener)" -> "asmc", abbreviate
  "a(m)"; r4.out). The rule was not found within the time: open.
- lda prior not summing to 1 (suspected, low): MASS errors; rStats.js divides by the sum on purpose (normalisePrior,
  D1209): not changed.
- sammon NA with initial y (suspected, low): not examined with R: open.
- caCoord of ca without dim where nd = NA is unchanged.
- ts suspicions: accuracy with a missing test value or a 0/0 row (S1, forecast likely uses na.rm: not run), arima CSS
  nCond (S2), ndiffs across a gap (S3), constant xreg column (S4), fixed non-stationary AR, tslm with fewer rows than
  columns: open.
- For hw simple with a missing value in the first period rStats.js starts that season neutral; R was not asked.

## For others
- spec/rstats-cs/locales/{ja,zh-Hans,ko,es,de,fr,pt-BR}/timeseries.json still translate the old texts of specPgram,
  spectrum (rows), predictArima newxreg, ma centre; generated/*.json are not rebuilt.
- test/demo.test.ts "roc-partial-var-power matches R" fails in this worktree (0.01159 vs 0.01345); htest ROC code, not
  touched by C4 (last change 68a9fa073).
- Other forecasting of option strings not named by the reports (croston type, ses/holt initial, nsdiffs test, ndiffs
  test/type, acf type) still take any string.

## Tests at the end
typecheck and spec:validate pass. 110 test files that use the changed code: 2840 passed, 1 failed
(clusteredge, the "fixed" change above, then reverted); rerun of the failed file and the new tests after the revert.
