# 1.34.0 final: the regression of rq's nid, the owner's decisions on X3c, and X3b's reported items (time order)

All R runs: `rstats-oracle-amd64:4.6.2`, `--network none`, `LANGUAGE=en`, after `docker ps` showed no other
`rstats-oracle*` container; every script passed `node scripts/r-experiment-check.mjs` first; exit codes 0. No R or GPL
source was read (help pages and the output of exported functions only).

## 1. rq: rqSummary / rqAnova with se = "nid" (test/resultWarnings134b.test.ts failed after X3b)

- The two failing tests expected a result for the 20-point data with tau 0.1, 0.5, 0.9 (and the rqSummary handler
  check on the same data). Reading experiments/check134-C2-misc2.json again: R does **not** return a result there.
  `summary_n20` and `anova_n20` are errors (`singular matrix in 'backsolve'. First zero in diagonal [1]`) after the
  warning `2 non-positive fis`; so are `summary_ties_taus` and `anova_ties_taus` (`8 non-positive fis`). Before X3b,
  rStats.js returned a result there (its bandwidth was not halved); after X3b it throws "singular covariance matrix",
  which is R's behaviour. The tests were wrong, not the code.
- Needed instead: cases where R gives a result together with "n non-positive fis". Probed rStats.js first on small
  multi-tau fits (the 10-point data of X3b, n = 6, 8, 10, taus (0.2, 0.5), (0.25, 0.75), (0.3, 0.7), (0.2, 0.8),
  (0.4, 0.6); nested fits y ~ x + z against y ~ x, z = (7 i) mod 5) and chose those with a result and a warning.
- `check134-final-rq.R` (first run): summary(se = "nid"), anova (joint and joint = FALSE) and nested anova.
  Standard errors and F statistics agree with rStats.js to 1e-14 everywhere except the nested n = 6 at tau 0.5
  (F 1.0211 against 1.2152: the refit is "nonunique", another vertex, as X3b's Q4). The **counts** of non-positive
  sparsities differ in two cases (n10 (0.4, 0.6): R none, rStats.js 1; n8 (0.2, 0.5) and (0.2, 0.8): R 1, rStats.js 2).
- Why (rStats.js's dyhat per row, printed with a temporary probe, file restored afterwards): the extra rows are rows
  where both refits (tau -+ h) pass through the same point, so dyhat is 0 in exact arithmetic and a few 1e-17 in
  double: R counts such a row in some cases (n = 3 at tau 0.5, row 3; n = 4 at tau 0.2, row 4; n = 6 at tau 0.2,
  row 2) and not in others (n = 8 at tau 0.2, row 7; n = 10 at tau 0.6, row 1). The sign of R's rounding decides,
  which cannot be reproduced (fitting on the raw instead of the normalised response gave other signs, also not R's).
  The sparsities agree (R's density of such a row is 0 as rStats.js's: the standard errors agree), only the count in
  the warning can differ: kept as is (the count in exact arithmetic), a difference to record.
- The rewritten test uses n6 (0.2, 0.5), the nested n7 and n10 cases (values and warnings) and n6 nested (warnings
  only), and checks the error on the 20-point and tied data. One more R run (second run of the same script, the
  12-point data of C2 with its fits' own warnings, which C2 had suppressed): R's fit of y ~ x + z also gives
  "Solution may be nonunique", as rStats.js (rqAnova's result keeps the fits' warnings). All rq tests pass.

## 2a. splineDesign with all knots equal

No R run: degenerate134c-smooth.json already has R's value (1 0 0 0). Now an error (design rule 1, the owner's
decision); the known reason in test/degenerate134c-smooth.test.ts updated.

## 2b. powerRocTest with AUC 1

No R run: degenerate134c-htest2.json (pROC NaN). The variance under the alternative 0 is now an error in every form;
tests128.test.ts's "power 1" assertion changed to the error.

## 2c. pwr

- `pwr` added to ALLOWED_PACKAGES and its exported functions to REFERENCE_FUNCTIONS of scripts/r-experiment-check.mjs
  (installed in the oracle image: oracle/Dockerfile installs it, oracle/pwr.R uses it).
- `degenerate134d-pwr.R`, first run: 75 calls. Compared: 5 differences, three of them D0403 / D0333 (below) and:
  - `pwr2pTest({ n: 30, h: null, power: 0.05 })` returned h = 1e-10 (the lower end of the search interval); R stops
    with "f() values at end points not of opposite sign". The power at an effect of 0 is the level: rStats.js's power
    at 1e-10 rounds to exactly the level (f(lower) = 0, and uniroot returns the end), R's is a few ulps above.
- Second run (added: the effect solved for power = level in every function, n = 1 in the two-sample and paired t
  tests): pwrPTest, pwrNormTest, pwr2p2nTest and pwrChisqTest had the same artifact (f(lower) = -1e-17 there, the
  bisection still ending at the lower end). A first fix (throw when f(lower) is exactly 0) caught only pwr2pTest; the
  fix kept: for the two-sided normal tests and the chi-squared test, a target power at or below the level is R's
  error (no positive effect reaches it). pwrRTest is not affected (its power at r = 0 is 0.0493, below the level: R and
  rStats.js both find r = 0.0191), nor the t tests (both error), nor one-sided alternatives (R 2.1343e-7, rStats.js the
  same to 1e-9).
- n = 1 in pwr.t.test: R returns NaN with "NaNs produced" for the one-sample, two-sample and paired tests; rStats.js
  throws (design rule 1). D0403 says "n < 2 in pwrTTest (as pwr)": pwr does not stop; the entry needs correcting.
- ES.w1 / ES.w2 with cells of probability 0 on both sides: R NaN, rStats.js adds 0 (D0333, as documented).
- oracle/degenerate134d.R + oracle/_degenerate134d-pwr.R (a copy) -> test/fixtures/degenerate134d.json
  (`npm run oracle -- degenerate134d`, exit 0, twice); the fixture's experiment equals the experiment's JSON.

## 2d. ties = "ordered"

- `check134-final-ties.R`: approx (linear, constant, f, rule 2, n without xout, list("ordered", mean), ties = mean),
  spline (fmm, natural, n) and splinefun (fmm, derivative, natural, periodic, monoH.FC, hyman) on sorted unique x,
  sorted x with ties inside, three tied, at the left and right ends, unsorted x (with and without ties), and NA pairs.
- Findings, all from the output: the NA pairs are dropped; the order is kept (no sorting) and ties are kept. For
  approx at v: below the first x yleft, above the last yright; at a run of tied x R takes the last point's y at the
  knot, the first point's from the left and the last point's to the right (x = 1, 2, 2, 3, 4, y = 1, 5, 3, 4, 6: 3
  at 2, 3 at 1.5, 3.5 at 2.5; three tied: 9 at 2 = the last of the run). Bisection for the last i with x_i <= v with
  j = i + 1, then y_j if v = x_j, else y_i if v = x_i, else the interpolation on (i, j), reproduces every value,
  including the constant method (unsorted x: 20 at 3, the y of the bisection's i). The equally spaced points (n) run
  from the first to the last x as given.
- Unsorted x: R returns what its search finds (NA for most points left of x[1], 30 for 0.5 with rule 2 = y[1]); the
  spline of unsorted data happened to be right only because the data were linear; monoH.FC errors ("'vec' must be
  sorted non-decreasingly"). rStats.js: an error for x out of order (all three functions).
- Tied x in spline / splinefun: R gives NaN (or Inf) everywhere (the coefficients divide by the zero spacing);
  rStats.js: an error (design rule 1). Sorted unique x: as the default, in R and rStats.js.
- list("ordered", mean) equals ties = mean on sorted x (not implemented: the type takes the string or a function).
- Implemented in src/numerics/interp.ts; test/interpTiesOrdered134.test.ts compares every case; the X3c known
  `approx.dup_ordered` now agrees and was removed.

## 3. X3b's reported items

1. lmer, within-group differences of 0.001: R itself only "converges" with "unable to evaluate scaled gradient" and a
   degenerate Hessian (theta 1825.7); the failure is in rStats.js's trust-region minimiser near a nearly
   unidentifiable maximum: not a small local fix. Not changed (a difference proposed).
2. match with a constant covariate: the TSDoc already says larger tie sets are broken differently (R's rule is not
   documented); not changed (a difference proposed).
3. pairwise, RR with only events in both arms: `check134-final-pairwise-rr.R` with designed probes (both arms all
   events at 5/5, 20/20 and 5/5 against 10/10, incr 0.5 and 0.1; one arm all events and the other 3/5; an arm without
   events; meta::metabin with RR.Cochrane FALSE and TRUE). R's TE uses x = e + incr, m = n + incr (TE 0 here); its
   variance for two all-event arms is 1/e - 1/(n + incr) per arm (all four probes to 1e-15: 0.0493865, 0.0223050,
   0.1906925, 0.0885615, 0.1514719, 0.0700833); with one all-event arm that arm adds 1/x - 1/m = 0 (as rStats.js
   already did). metabin gives the same as pairwise. Fixed in src/meta/netmeta.ts; X3b's known removed;
   test/pairwiseRr134.test.ts.
4. replications with a one-level factor: R counts it (4). rStats.js built the model matrix, whose contrasts refuse a
   factor of one level. replications now takes the terms and the model frame only (design is used only for formulas
   with calls such as log(x)); X3b's known removed.
5. clmm on separated data without a warning: R's warning and its missing vcov depend on clmm's own convergence
   check, which the output of one case does not determine, and the estimates are arbitrary large values in both;
   not changed (a difference proposed).
6. clm's code -1 without a warning: `check134-final-clm.R` (clm.control(maxIter = 1, 2, 3, 5) and the default on
   ordinary 12-point data). R: code -1, message "Model failed to converge with max|grad| = 0.201217 (tol = 1e-06)"
   and the warning "(-1) <message> \nIn addition: iteration limit reached"; maxIter 5 converged (code 0, no warning).
   R's maxIter m stopped exactly where rStats.js's maxIter m + 1 stops (coefficients to 1e-15; R's default niter 6,
   rStats.js 8: iteration counts are not compared, D0912). Fixed: the message and the warning (max|grad| as R's
   format with 6 digits); the off-by-one left as is and documented in ClmOptions.maxIter.
