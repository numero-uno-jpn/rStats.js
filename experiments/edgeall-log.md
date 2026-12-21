# The edge check of every area, part A (after 1.40.2, 2026-12-09 to 10, session 66)

After B (1.38.0's functions, experiments/clusteredge-log.md) the user chose to go on with two parts of A, the axes
the 1.35.1 covering arrays of every area lacked: (1) the sizes at which a rule changes, on both sides; (2) an audit of
invariance without R over the existing cases of every area. The two heavy errors of B came from such axes (hclust
above 200 objects; kmeans on values 1e-14 of their size apart). The user also decided to hold 1.40.2's tag and npm
until this is done, and to release the fixes together (main 5b4aa183 is pushed, untagged; the demo falls back to
1.40.1).

Written for rStats.js. Everything about R here is from its output and help pages (no R or GPL source read).

## 1. A-1: the sizes at which a rule changes

The search of src for comparisons of a size with a constant, and for rStats.js's own switches, gave:
- rStats.js's own switches: coxme's exact Newton steps up to 400 random effects (EXACT_NEWTON_LIMIT), rlm's budget of
  candidates for the S start (MAX_CANDIDATE_ROW_EVALUATIONS / (n p)), glmer's Hessian below 10000 rows (lme4's rule).
- Scaling by the largest value (a division that rounds), as kmeans had: cmdscale (twice: cailliez and the Gram
  matrix) and sammon. Now by a power of 2 (exact); their tests (41) pass.
- R's rules: wilcox and ansari exact below 50, Kendall exact below 50, Spearman exact to 1290, ks exact below 100
  (two samples below m n = 10000), shapiro's branch to 11 and its limit 5000, smooth.spline's knots (rules at 50, 200,
  800, 3200), auto.arima's approximation above 150.

Experiments `experiments/sizeedge-tests.R` and `sizeedge-models.R` at n - 1, n, n + 1; test `test/sizeedge.test.ts`.

1. The tests (29 cases): the method (exact or not), statistic, estimate and interval agree with R on both sides of
   every boundary. Two p-values differ, both R's known inaccuracies, rStats.js equal to the exact value: Kendall's
   exact p 4.0156263426933153e-8 by BigInt counts of inversions, rStats.js 4.0156263426933166e-8, R
   4.0156265201929386e-8 (D0108, the upper tail as 1 - the lower one); the asymptotic Kolmogorov p at sqrt(n) D = 0.77
   0.58113015509236876 by the series summed out, rStats.js the same, R 0.58113018910454484 (D1002).
2. smooth.spline: rStats.js follows R's search for spar with its tolerance (1e-4), and agrees with R's default fit to
   1e-10 up to 801 values (R refit with tol 1e-12 moves df by 1e-4: R's default stops early, and so, deliberately,
   does rStats.js). From 3199 values the search paths part: df up to 3e-4 apart, both within the tolerance. Not a
   boundary error.
3. coxme: equal to R up to 49 groups (2 rows each), different from 50 groups on (theta 1e-4, integrated loglik 1e-5 to
   1e-4): where coxme's sparse default (c(50, .02)) applies. At R's theta rStats.js's IPL is lower than R's reports by
   1e-4, and rStats.js's own theta maximises its own IPL, so the IPL of the sparse approximation differs from R's in a
   detail (D0866 found them equal on the rats' 100 litters of 3). Not the 400 switch. Open.
4. rlm (MM) against R refit to acc 1e-12 (MASS stops at 1e-4, D1293): coefficients 5e-7 apart, the scale s 2e-5, at
   249, 250 and 251 values alike: R's S start samples 3000 subsets at random once choose(n, p) > 5000, rStats.js takes
   its own candidates. Not the budget's boundary. Open.

## 2. A-2: the audit of invariance without R

`test/helpers/metamorphic.ts`, run by `checkFuzz` when FUZZ_METAMORPHIC names a file (the normal comparison is
unchanged without it): the same calls as the comparison with R, on the cases of every fuzz1351 experiment (at most 30
per function, the largeN cases left out), the data of the input transformed exactly:
- scale: the data times 2^5, 2^10, 2^-5, 2^-10, 2^20 decide whether a number goes as v s^p or v + q log s; such a number
  is checked near the ends of the range (the data's largest near 2^1000, its smallest near 2^-1000, at most 2^±600).
- translation: each vector of the data in its own unit u (the power of 2 at its range), on the grid u 2^-10, moved by
  16 u, 256 u, -4096 u to find v0 + A k, checked at 2^20 u.

Distributions and special functions are left out (their parameters are not data; 1.35.1 compared them on grids of
parameters with R and mpmath). Left out by design: tabulate (counts of whole values), classInt's bclust (jitter in
decimal digits), and under translation hist, pretty and cut by number (R's pretty takes its unit from the values).

The trial and error of the audit itself (in time order):
1. First run: data already near 1e300 (the 1.35.1 axis) times 2^600 overflowed the data themselves. The extreme
   exponents are now taken from the data's size.
2. Options in the units of the data (breaks, vec, center, mu, ...) were left unscaled, so rules found at moderate
   sizes were coincidences: those options are now moved and scaled with the data; ecdf's `at` and findInterval's `vec`
   are data.
3. Saturated numbers (a probability of 1, labels, counts) looked invariant at 2^5 and 2^10: the rule is now decided
   on five scales both ways.
4. The whole run in one vitest process: three workers ran out of memory and one worker did not return for 7 hours.
   Now one file at a time, at most 600 s, 5 GB, two or three files at once (the process group killed at the limit).
5. Translation by 2^40 (and then 2^24) of the values: lm (as R's, rank tolerance 1e-7 of the column) drops a
   covariate whose spread becomes 1e-11 (or 6e-8) of its values, so hat values and AIC changed: not an error. A single
   unit for all the data also moved small columns (1e-5) by large amounts. Now each vector in its own unit, by 2^20.
6. A residual whose base value is 0 cannot be closer than the last bits of the moved data: the floor of the
   translation check is 2^-28 of the shift and 1e-6 of the smallest unit; sizes are taken after the move.

Files that did not finish (findings of their own): fuzz1351-linalg-fns and fuzz1351-timeseries-expsmooth (out of
memory at 5 GB), fuzz1351-smoothing-fns, fuzz1351-timeseries-fcstl and fuzz1351-timeseries-fcutil (600 s; one case of
stlf took 39 minutes and one of tsCV 30 near 2^±600).

The scale findings (126 functions): 43 stop with a clear error near the ends of the range ("lmer: the estimate of
theta overflows in the units of the data", ...), as rStats.js's rule wants. What is to be fixed: a number wrong or
NaN without an error, and a case that does not end or exhausts the memory.

## 3. After the first full runs (2026-12-10)

The user narrowed the fixes to what matters in practice: the boundary findings (coxme, rlm), what does not end or
exhausts the memory, and the translation findings; the 102 functions that give a NaN or a wrong number near 2^±600
without an error are listed, not fixed, this time.

### 3.1 The outside reader on MASS's lqs (experiments/edgeall-lqs-question.md) and on coxme's sparse fit

- lqs (answered 2026-12-10): above choose(n, p) = 5000 subsets the S start samples min(500 p, 3000) subsets with R's
  own generator (partial Fisher-Yates, floor(m U)), the S scale to a relative 1e-4 in at most 30 steps, then IWLS.
  Checked in R: rlm(method = "MM") on 250 rows uses exactly 2000 uniforms (1000 subsets of 2). rStats.js's start is
  deterministic by design (D0531); left so, the user to decide whether R's random start is wanted.
- coxme (answered 2026-12-10): the answer said the sparse fit starts above 50 groups with a fixed effect. Probe 1
  (experiments/edgeall-coxme-probe1) refutes it: at 50 groups of 2 R's default and dense fits differ, so the sparse
  approximation applies from 50 (rStats.js's rule). At a fixed variance (vfixed 0.25) rStats.js equals R's dense fit to
  1e-15, and its sparse fit's coefficient equals its dense one: the maximum of the penalized partial likelihood. R's
  sparse coefficient is 1e-5 off; with coxme.control(eps = 1e-14) it moves to rStats.js's (probe 2: 0.580903789 ->
  0.580902990, rStats.js 0.5809029864; IPL -292.0894728 -> -292.0894747, rStats.js -292.0894747): R's inner Newton
  steps, with the approximate Hessian, stop (relative change 1e-8) before the maximum. With R refitted to 1e-14 inside
  and reltol 1e-12 outside, rStats.js's IPL is as high or higher at every size (the IPL is flat in the variance, so the
  variance itself can differ by 3e-4). r-inaccurate (D0866 said they agree on the rats; there R converged fast).

### 3.2 The translation audit, refined (in time order)

1. Each vector in its own unit, moved by 2^20 units (lm's rank tolerance drops a covariate at 2^-24).
2. Vectors already far from 0 against their spread (the 1.35.1 axis, 1e8 + values 1e-5 apart) were gridded finer than
   their last bit, so the moves were not exact: such cases are left out (values beyond 2^40 units).
3. Survival times are not moved (timefix ties times within 1e-8, in R as in rStats.js); numbers that curve with the
   move (a variance of an intercept grows as its square; convolve's sums) are found with a fourth move, 2^16; options
   with a position (censoring points, specification limits, cancor's xcenter) move with the data; equivalence bounds,
   start values and an interaction aliased by lm's tolerance leave their functions out.
4. Left: rq. **A real error**: rq with a covariate of 1e6 + values spread over 10 (x1 + 2^20) gave a slope of 0.379 for
   0.414 and another coefficient of the wrong sign; R's quantreg gives the right one (experiments/edgeall-rq-probe1).
   rStats.js scales each column by its largest value, so such a column and the intercept differ by 1e-5 and the
   simplex's rounding chose a wrong vertex. Fixed: with an intercept, a column whose values lie more than 1024 times
   its spread from 0 is taken about its midrange (the fit is equivariant, beta = C' beta_c) and its covariance taken
   back (C' Cov C); ordinary columns are untouched, so their fits and vertices do not change. Then anova.rq stopped
   ("singular covariance matrix") on y = 1e8 + values: the nid density's threshold, 2^-26 of the scale of y, was about
   1.5 in the units of y, so every density was 0. Now y is taken about its least-squares fit there (only when y lies
   more than 1024 times its residuals from them, and not for an exact fit, which stops as R's does).
5. The remaining translation findings are explained: alias's structural 0 at 1e-11, convolve and forecast.Arima at
   the precision of their FFT and optimiser (about 1e-6), CV on a nearly exact fit (AIC -5600), bootMer's random
   resamples, and options this check does not move (rlm's init, process.capability's limits).

### 3.3 What did not end or exhausted the memory

All five were the audit's own doing: linalg's kronecker had its matrices' dim scaled (2^600 rows), and the
forecasting functions (forecast.ets, stlf, tsCV) their horizon h, which the audit scaled as a width. dim is no longer
data and h no longer a width.
4. smoothing-fns still timed out with the audit fixed: case 189 of tukeySmooth (3RSR, twiceit, endrule copy) on
   values near 4e302, scaled by 2^20 to Infinity. **A real hang**: with an infinite value kept at an end, twicing's
   residual Inf - Inf is NaN, and the 3R loop (until a pass changes nothing, === comparing NaN as changed) never
   ended. R stops there with "attempt to smooth NA values" for every kind (experiments/edgeall-smooth-probe1). Fixed:
   the same error, NaN equal to NaN in the comparison, and the passes capped. The new test (test/edgeall.test.ts)
   timed out on the old code.

## 4. Kept

- `experiments/edgeall-scale-silent.txt`: the 102 functions that gave a NaN or a wrong number near 2^±600 without an
  error (not fixed this time; some are the audit's false alarms).
- `test/sizeedge.test.ts` with `oracle/sizeedge.R` (fixture test/fixtures/sizeedge.json, the two experiments' outputs
  bit for bit), `test/edgeall.test.ts` (rq and tukeySmooth), `test/helpers/metamorphic.ts` (the audit, by
  FUZZ_METAMORPHIC; scripts to run it per file with a time limit are in this log's runs, not kept).
- Differences: D1404 (coxme's sparse fit).
