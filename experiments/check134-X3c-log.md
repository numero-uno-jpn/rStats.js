# 1.34.0 X3c: degenerate data against R, the remaining areas (log, in time order)

Task: continue X3 (experiments/check134-X3-log.md, briefs/check-2026-12/X3-done.ja.md) for the distribution and special
functions at degenerate parameters, numerical methods, linear algebra, plot data, the remaining hypothesis tests (power
and sample size, ROC, multiple comparisons, boschlooTest, kappamFleiss, kendallW, icc, free1way), the remaining time
series functions and smoothing. Same machinery: each experiment `experiments/degenerate134c-<area>.R` records, for every
call, R's value (numbers as "%.17g" strings, "NA", "NaN", "Inf"), its warnings or its error; it passes
`node scripts/r-experiment-check.mjs` and runs on x86_64 R 4.6.2 (`rstats-oracle-amd64:4.6.2`, `--network none`,
`LANGUAGE=en`, `--memory 1536m`), output saved as `experiments/degenerate134c-<area>.json`. Before each run I waited until
no other `rstats-oracle*` container was running (`docker ps`) and checked the exit code. The experiments are copied
unchanged to `oracle/_degenerate134c-<area>.R`; `oracle/degenerate134c.R` keeps their output in
`test/fixtures/degenerate134c.json`, read by `test/degenerate134c-<area>.test.ts` through `test/helpers/degenerate.ts`.
R's and GPL packages' sources were not read (help pages and the output of exported functions only).

## 1. Numerical methods and linear algebra (experiments/degenerate134c-numla.R)

integrate (an empty, reversed, divergent range; a constant, zero, non-finite or NaN function; equal infinite limits),
optimize (constant, linear, flat in part, an interval of width 1e-10), uniroot (root at an end, f identically 0, the
same sign, equal ends, a step), optim (Nelder-Mead, BFGS, CG, L-BFGS-B, Brent and SANN on a constant; a box of one
point; one parameter with Nelder-Mead; a start at the minimum; NaN at the start), nlm and nlminb (constant, at the
minimum, a box of one point), approx (two points, one point, duplicated and all-equal x, ties "ordered", constant y),
spline (two and three points, one point, duplicates, constant y, periodic, hyman), splinefun (two points and their
derivatives, monoH.FC, hyman, one point), splinefunH, polyroot (degree 0, zero roots, trailing zeros, all zero), grad,
hessian and optimHess of a constant; solve, det, determinant, chol (with pivot), chol2inv, qr (rank, pivot, qraux,
coef, resid, fitted, solve, LAPACK), svd, eigen, rcond, kappa, ginv, norm, expm, backsolve, forwardsolve,
Matrix::Schur and Matrix::lu on singular, zero, 1x1, rank-deficient and NaN matrices.

- First run: `Schur(m)` of a base matrix returns a list, not an S4 object (my `s@T` failed for all three cases);
  changed to `s$T`, `s$EValues` and rerun.
- Second run, 8 calls differed:
  - **Bug, fixed**: `schur` of the 2 x 2 zero matrix gave NaN in T, Q and the eigenvalues, and the 3 x 3 zero matrix
    (and `eigen(zero 3 x 3, symmetric: false)`) "did not converge": hqr2's deflation test |h(l, l-1)| < eps s is never
    true when the whole matrix is 0 (s = norm = 0). Now an exact 0 always deflates (src/linalg/eigen.ts); every other
    matrix takes the same path (the strict test already held for a 0 with s > 0).
  - **Bug, fixed**: `approx`, `spline` and `splinefun` took any other `ties` string (R's "ordered" included) as
    "mean" without a sign; now a RangeError. "ordered" (ties kept as given) is not implemented: known.
  - nlminb with a stationary start (constant objective, a box of one point) said "X-convergence (3)" where R says
    "both X-convergence and relative convergence (5)"; now (5) when no iteration was made (src/optim/nlminb.ts).
    At the minimum of a quadratic R ends with "function evaluation limit reached without convergence (9)"
    (convergence 1): known (D0915, R's PORT on a quadratic). Iteration counts not compared (D0912).
  - nlm stops at the start of a minimum after one iteration where R stops at iteration 0 (the counts are
    rStats.js's own, D0912): iterations not compared.
  - `integrate(f, Inf, Inf)`: 0 in rStats.js, R "probably divergent" (D0374).
  - `eigen` of the zero matrix: the eigenvectors (a basis of a repeated eigenvalue) are the identity, R's (0, 1),
    (-1, 0) (D0569).
After the fixes: all calls agree or are listed. Cases added afterwards: eigen of the 3 x 3 zero matrix (symmetric: false), Schur of the 3 x 3 zero and nilpotent matrices (agree); 175 calls in all.

## 2. Distribution and special functions (experiments/degenerate134c-dist.R)

52 parameter sets of the base R families (norm sd 0 and Inf; lnorm sdlog 0; unif min = max; exp rate Inf and 0;
logis, cauchy scale 0; weibull scale 0, shape Inf; gamma shape 0, scale 0, rate Inf, shape Inf; chisq df 0 (with and
without ncp), df Inf, ncp 0; t df Inf (with ncp), ncp 0; f with one or both df Inf; beta with shapes 0, both 0, Inf,
both Inf; binom size 0, prob 0, 1; pois lambda 0, Inf; geom prob 1, 0; nbinom size 0, prob 1, mu 0, size 0 with mu,
size Inf with mu; hyper m 0, n 0, k 0, k = m + n; signrank n 0, 1; wilcox m 0, m = n = 1; tukey df Inf, nmeans 2, 1):
d and its log, p (both tails, log), q at 0, 0.25, 0.5, 1 (both tails), three variates after set.seed(42) and one runif
after them. Special functions at poles and boundaries: gamma, lgamma at 0 and negative integers, beta and lbeta with
a 0 or Inf, choose and lchoose (0, 0), k < 0, n < 0, k > n, factorial, lfactorial, digamma, trigamma, psigamma at 0,
the Bessel functions at 0 and Inf. extraDistr's families are not in the experiment (not an allowed package).

- First version used `match.fun` to reach the functions by name: refused by the clean-room check; rewritten with a
  list of wrappers that call each function.
- First comparison, 25 calls differed, none a bug:
  - documented: qnorm(0.5, 1, Inf) the location (D0361); qgamma with scale 0 (or rate Inf) NaN also at p = 0 and 1
    (D0476); pchisq(1, Inf) the limit 0 (D0420); rt(n, Inf, ncp = 1) the limit N(1, 1) with R's draws (D0281);
    ptukey with nmeans = 1 NaN (D0580; R returns 0 at q <= 0 before its parameter check: proposed addition).
  - R's ptukey and qtukey accuracy (D0005): 1e-11 and 1e-8 apart; compared within 1e-9 and 1e-6.
  - **R bug (new)**: `qbeta(0.25, 0, 0, lower.tail = FALSE)` is 0 in R; Beta(0, 0) has mass 1/2 at 0 and 1, so the
    upper-tail quantile of 0.25 is 1 (rStats.js). R gives the lower-tail answer (q of 0.25 lower is 0, matched).
  - my test passed `{ expon: true }` to besselI; the option is `exponScaled` (fixed in the test).
After that: all 435 calls agree or are listed. The variates' streams agree everywhere (the runif after them matched).

## 3. The remaining hypothesis tests (experiments/degenerate134c-htest2.R)

PMCMRplus's dunnettTest, kwAllPairsDunnTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest, dscfAllPairsTest,
gamesHowellTest, tukeyTest, manyOneUTest, scheffeTest and williamsTest on five data sets (all equal; one constant
group; ties within every group, different between; groups of one; two groups), frdAllPairsNemenyiTest and
frdAllPairsConoverTest on all-equal, tied-row and two-block tables; power.t.test, power.prop.test, power.anova.test
with a zero effect, p1 = 0 and p2 = 1, n = 2, power = alpha; epiR's epi.sssupb, epi.ssequb, epi.ssninfb, epi.sssupc,
epi.ssequc with equal groups, zero proportions or sigma = 0; powerSurvEpi's ssizeCT, powerCT, powerEpi, numDEpi at
RR = theta = 1; clinfun's ph2simon with pu = pa and pu = 0; pROC's roc, ci.auc, var, coords("best"), roc.test, cov and
power.roc.test on a constant predictor, separated and reversed data, one case and one control, ties across classes;
timeROC without events, with a constant marker, all events before the time, separated; Exact's Boschloo test with a
zero column, all successes, the extreme table, one each; irr's kappam.fleiss, kendall and icc on perfect agreement,
one category, a constant rater; free1way with all values tied, a group of one, separated groups, two observations.
The pwr package is not allowed in experiments (scripts/r-experiment-check.mjs), so pwr* are not here.

- First run: frdAllPairs*Test(matrix) failed for all tables with "number of levels differs" (a matrix without
  column names); rewritten with y, groups and blocks vectors. epi.sssupb and epi.sssupc need `sided.test`;
  ssizeCT.default returns a vector (my `$mat.ssize` failed). timeROC's AUC has a first element for time 0: I record
  the AUC at the time asked for (`[-1]`).
- Second run, 30 calls differed:
  - **Bug, fixed**: `covRoc` of two perfect curves had no warning; R: "cov() of two ROC curves with AUC == 1 is
    always 0 and can be misleading." (as var, ci.auc and roc.test already had). With one perfect curve R gives no
    warning (checked: cov_one_perfect).
  - irr's kendall gives "Coefficient may be incorrect due to ties" in its field `error`, not as a warning: my R
    script compared warnings; the third run records `error`, and rStats.js's `warnings` agree with it in all five
    cases (also all values tied, which I first took for a difference).
  - gamesHowellTest with a constant group: p 1e-5 relative off. A probe showed R's p is R's own
    ptukey(4.68, 3, 3, lower.tail = FALSE) = 0.0894803 (the Welch df is 3 when one group has no spread), rStats.js's
    ptukey 0.0894794: R's ptukey at small df (D0849). (A first probe multiplied the statistic by sqrt(2) and gave
    0.037; the statistic is already the studentized range.)
  - errors where R gives Inf/p 0 or NaN (pooled variance 0, no residual df: dunnettTest, tukeyTest, scheffeTest,
    williamsTest; DeLong with one case and one control; epi.sssupc with sigma 0): design rule 1 (D0401).
  - R fails with two groups in dunnettTest and williamsTest ("subscript out of bounds"); rStats.js gives the single
    comparison. manyOneUTest on all-equal data: R's pmvnorm fails on the NaN statistics; rStats.js NaN.
  - power.roc.test with AUC 1: R NaN (0 / 0), rStats.js the limits (power 1; n at the step 2.43).
  - free1way on separated groups: both stop at an arbitrary large estimate (R 47.6 with "NA/NaN function evaluation",
    rStats.js 50.1 with its own warning); with two observations R's Hessian is singular.
After the fix and the listed reasons: all calls agree or are listed.

## 4. The remaining time series functions (experiments/degenerate134c-ts2.R)

arima0 (AR(1), mean only, MA(1), ARIMA(0, 1, 0)) on a constant series, a spike, a line and three points; predict of
arima and arima0 fits; predict.HoltWinters (with prediction intervals); BoxCox at 0 and negative values, InvBoxCox,
BoxCox.lambda (both methods) on constant, short and zero-containing series; diffinv of an empty series, a lag longer
than the series, two differences of one value; stlm (ets and arima) and its forecast, seasadj of mstl on constant and
exactly seasonal series; tseries' runs.test on one value, alternating values, two runs, two observations; rwf with
drift on two points, naive, snaive with less than a season, holt, hw, stlf on constants, ma with order > n, = n and
even, fourier with K = m / 2 and K > m / 2, na.interp with one value, none missing, a short seasonal series.

- First comparison, 8 calls differed:
  - **Bug, fixed**: `ma` with a filter longer than the series returned all NaN; R's error "'filter' is longer than
    time series" (src/timeseries/forecastUtils.ts).
  - **Bug, fixed**: `fourier` with K > m / 2 returned columns; R's error "K must be not be greater than period/2".
  - **Bug, fixed**: `naInterp` with one observed value filled the series with it; R's error "need at least two
    non-NA values to interpolate".
  - `boxCoxLambda` of [0, 1, 2, 3, 2, 1, 2, 3] (frequency 4): R 1, rStats.js 1.99992. probe1
    (experiments/degenerate134c-probe1.R; I first tried to print the help page with tools::Rd2txt, refused by the
    clean-room check: tools is not allowed) showed R gives exactly 1 also for all-positive data of that length, for
    both methods and any bounds, so not the zero. probe2 (lengths 2 to 13 at frequencies 1, 2, 4) showed the rule:
    lambda 1 exactly when n <= 2 m (m = 1: n = 2; m = 2: n <= 4; m = 4: n <= 8), both methods. **Fixed**:
    rStats.js now returns 1 there (src/timeseries/forecastArima.ts); longer series unchanged. (probe2 also shows R's
    guerrero warns "given for strictly positive data" for a zero or a negative value; boxCoxLambda returns a number
    without warnings.) Cases added: lambda_two, lambda_two_periods_loglik, lambda_nine_m4 (agree).
  - known: arima0 of ARIMA(0, 1, 0) (R "all parameters were fixed", rStats.js the fit); BoxCox.lambda's loglik grid on a
    constant series (rounding residue: R -0.6, rStats.js -0.8); runs.test with one value (rStats.js has no factor
    levels: an error).
After the fixes: all calls agree or are listed.

## 5. Smoothing (experiments/degenerate134c-smooth.R)

.nknots.smspl at n = 0, 1, 2; predict.smooth.spline of a constant fit and an exactly linear fit (derivatives 0 to 3,
extrapolation); splineDesign at the boundary, with ord 1, derivs = ord, x outside (with and without outer.ok),
repeated interior knots, too few knots, all knots equal; bs and ns on a constant x, bs on two values, knots at the
boundary, predict outside the range, degree 1 without knots, ns with df 1; periodicSpline on three points and a
constant, backSpline of a line, splineKnots of two points, interpSpline with duplicated x; loess with degree 0, the
symmetric family on a constant, a line and a spike, an exact line, prediction outside and with se; supsmu on a
constant, five points with span "cv", a line, tied x, bass 10; runmed with k = 1, all equal, k > n with the
constant and keep end rules, two values, one value; isoreg on decreasing and increasing data, tied x, one point, a
constant; ppr on a constant response, a constant predictor, an exact linear response, five observations.

- First version: my helper `rm` (for runmed) was refused by the clean-room check (`rm` is a base function that
  reaches the environment); renamed `rmv`.
- First comparison, 11 calls differed, none a bug:
  - loess's enp, s and df (D0902: the statistics are exact, R's default approximates; 3% at n = 8); the fitted values
    agree in every case, also for the symmetric family on a constant response (MAD 0).
  - supsmu with tied x at the start (D0909); ppr's projection and scale on a constant column or an exact fit
    (D0946; the fitted values agree).
  - splineDesign with all knots equal: no interval, R's first function 1, rStats.js all 0 (proposed difference).
After the listed reasons: all calls agree or are listed.

## 6. Plot data (experiments/degenerate134c-plot.R)

R's plots return nothing, so the experiment records the values the plots draw from the functions they call: qqnorm
and qqline's quartile line (constant, one value, two values, ties), density (bandwidth, the curve at points 1, 256 and
512; constant, one value, all zeros), boxplot.stats with notches (constant, one, two values, a constant with an
outlier), the ecdf's knots, hist (constant, one value, zeros), BlandAltmanLeh's bland.altman.stats (identical
measurements, a constant difference, two pairs) and acf of a constant series with its band. rStats.js's qqPlotData,
densityPlotData, boxplotData, ecdfPlotData, histPlotData, blandAltmanPlotData and acfPlotData are compared field by
field. All 20 calls agree at the first run (density of one value is an error in both). The other plot functions
(survival, meta-analysis, models, quality, multivariate) arrange the results of fits whose degenerate cases X3 compared
(survfit, coxph, rma and meta, lm's influence measures, qcc, cusum, ewma, hclust, prcomp; experiments/check134-X3-log.md),
and emmipData, emmPlotData and ordinalProbData belong to X3b's areas (emmeans, clm): not repeated here.

## 7. Oracle and fixture

The six experiments were copied unchanged to `oracle/_degenerate134c-<area>.R` (clean-room check passed) and
`npm run oracle -- degenerate134c` (oracle/degenerate134c.R, the pattern of oracle/degenerate134.R) wrote
`test/fixtures/degenerate134c.json`; each experiment's part of it is identical to the experiment's own output
(`experiments/degenerate134c-<area>.json`). 889 R calls in all (numla 175, dist 435, htest2 147, ts2 55, smooth 57,
plot 20); 56 listed as known with their reasons. The probes (degenerate134c-probe1, probe2: BoxCox.lambda) are kept as
experiments only, their output in `.txt`.
