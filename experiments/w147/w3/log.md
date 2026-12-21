# W3 (1.47.0): the UNRESOLVED differences of the randomized comparisons, the log

Branch dev/w147-num (worktree .claude/worktrees/w147num), from 7874444e1. Scratch TypeScript runs with
`experiments/w147/w3/run.sh <file.mts>` (esbuild bundle into $TMPDIR, Node 24); `fx.mts` / `fx.py` read a fuzz1351
experiment's cases as test/helpers/fuzz.ts does. R probes NN-name.R / .txt here, checked with
scripts/r-experiment-check.mjs first. To see the cases of one known difference: its `when` disabled for a moment and
the test run with FUZZ_DUMP=<dir> (the unexpected list).

## num-2: splines of knots about 1e+-300 apart (2026-12-18)

- The predecessor's idea (experiments/check1351-p2-log.md item 28): knotScale also for knot ranges outside
  [2^-100, 2^100]. Done as splineKnotScale (fmm, natural, periodic, hyman; spline and splinefun), k = floor(log2(range)),
  only where the rescaling is exact for every knot (none pushed into the subnormal range). With the old KNOWN disabled:
  22 cases differ from R's recorded values (the 20 of 1.35.1 and two more).
- 01-gen.py writes 01-spline-scaled.R: each case as recorded and on x, xout, xmin, xmax times 2^-k (result back; a
  derivative of order d times 2^(-d k) in steps). c1-spline.mts: 20 of 22 equal to R's rescaled values to 1e-15; 259
  and 309 (third derivatives, k -1014 and -995) NaN where R's are 0: our derivative was brought back by ldexp, whose
  range is +-2046 (0 times an overflowed 2^1521 = NaN); ldexpWide now. A 23rd case (346, R NaN, ours 0) appeared after
  that: R's rescaled value is 0 too.
- R as recorded: NaN or infinities in 11 cases, wrong finite values in the others (the hyman one 2.947e300 at the knot
  whose value is 9.67e299). New D1504 (r-fails); the KNOWN checks each case against R's rescaled values (the test reads
  01-spline-scaled.txt).
- Tests: test/unresolved147.test.ts (new: hyman at 1e300, natural at 2^-700, the third derivative 0, a range inside the
  bounds unchanged). 16 spline/numerics test files pass.

## num-1: integrate's QUADPACK codes (2026-12-18)

- The 3 cases (FUZZ_DUMP with the KNOWN off): 164 (1/sqrt|x - 1e8| over a reversed range: ours "extremely bad
  integrand behaviour", R "roundoff error is detected in the extrapolation table"), 171 and 244 (1e300 sin(5(x - 1e8))
  over the whole line: ours "probably divergent" at 55 subdivisions, R "maximum number of subdivisions reached" at 100).
- A trace of src/integrate/quadpack.ts (a scratch copy with logging, scratch/qp-debug.ts): 164 stops at the 25th
  subinterval on QUADPACK's bad-integrand test (the subinterval at the resolution of the doubles next to 1e8), the
  extrapolation having improved at the step before (ktmin 0): the extrapolation-table code cannot apply there.
- 02-integrate-codes.R (designed: 1/sqrt|u|, 1/|u|, a step, log|u| at c = 1e8, 1e4, 1, 0; both directions; tol 1e-4 and
  1e-10; 100 and 200 subdivisions) against c2-integrate.mts: values, errors and counts equal in all 128 (but the last
  digits of log's error estimate: Math.log). Messages: every ours-3 (bad integrand) is R's 4, the ours-4 case (1/|u| at
  0, 200 subdivisions: ktmin) is R's 5 ("probably divergent"); ours-5 (the divergence test) is R's 5. R labels QUADPACK's
  codes 3 and 4 one higher: D1505 (r-bug, suspected), rStats.js keeps QUADPACK's documented codes.
- 171/244: the area overflows (Inf) and the error sum is NaN from the 13th subdivision; our roundoff count iroff1 reaches
  10 at L 54 (the increments with finite numbers: |rlist - area12| <= 1e-5 |area12| with error12 >= 0.99 errmax), then
  the divergence test. R continues to 100 with the same value and error (the extrapolation's, from before the
  overflow). Where R's path parts after the overflow is not visible from its output; both results meaningless (the
  integral does not exist). Recorded in D1505 as well.
- Test: unresolved147 (the 1e8 case: value, error, 25 subintervals as R, QUADPACK's code 3).

## num-6, -9, -11, -12: nlm and constrOptim (2026-12-18)

- With the four KNOWN off (FUZZ_DUMP): 23 nlm cases (R "no good digits" or "non-finite value supplied by 'nlm'") and 54
  constrOptim cases of several kinds (counts of length 1, other counts, value 0 against R's, barrier.value, messages).
- 03-constroptim.R (designed: the help page's Rosenbrock with BFGS and NM, a boundary and an interior quadratic,
  maxit 0, mu 0 / -1 / -1e-4, maximisation, outer.eps 0 / -1, each with outer.iterations 1, 2, ...):
  - counts: R's counts after k outer iterations equal those after k - 1 where its convergence test ends the loop (A:
    254 48 at 3 and 4; with outer.eps <= 0 every run is added: 369 -> 480), and a scalar 0 where that is the first.
    R's help page says "the sum of all optim()$counts": D1506 (r-bug, suspected). rStats.js unchanged.
  - code 11: "Objective function decreased at outer iteration 1" for minimisation with mu < 0, "increased" for
    maximisation with mu < 0; f at the new point (q2: 5 -> 0.645) against f at the previous one; counts added; mu 0
    no test. Implemented: wrongWay = sign(mu) * sign of the objective; c3-constroptim.mts then equals R in every line
    but the counts (D1506) and R's 7 at the last allowed iteration (known).
- After that, "value 0 vs R 0.4568" on f of 1e-300: 03b-constroptim-value.R: R's value is f(par) itself in every line
  (rStats.js's was res.value - barrier, which loses f below the barrier's rounding); R's barrier.value equals the
  formula to its rounding (the inner value less f: 0 for a barrier of 1e-3 next to f of 1e300). value = f(par) now;
  barrier kept (D1507, r-inaccurate).
- The rest of the 54: L-BFGS-B refusing lmm < 1 / factr < 0 (D1164: R's inner value garbage, so its outer test fails
  and its barrier.value is -f), Nelder-Mead maxit <= 0 (D1167: R's garbage par, from which its value, NaN barrier and a
  code 11 follow), SANN maxit < 0 (D1169: R's count -2 for two runs). KNOWN entries for them placed before the counts
  one (the harness takes the first match).
- Case 3021 (quartic of 1e300, mu 0, NM): the same par as R to the last digit, counts 94 against 98. 03c: R's first
  run alone 67 (= ours), its second run alone (optim of the same barrier objective from the first run's point) 31
  where ours makes 27 with the same simplex path. Not found: kept as UNRESOLVED-num-11 (narrowed to this case).
- nlm (04-nlm-ndigit.R, 04b): R's ndigit is truncated to an integer; 0 (and 0.99, -0.5) stops with "minimization
  function has no good digits in nlm" (after the iterlim and gradtol checks: the fixture's cases with those errors);
  -1, -2, -100 give exactly the results of 15. Implemented (D1508, matched); every such fuzz case then agrees.
- 04c-nlm-steptol.R: steptol -1 on f of 1e300 (offset 0 or 1e8) stops in R with "non-finite value supplied by 'nlm'";
  steptol 0 stays at the start (code 2); on f of size 1 steptol -1 runs to iterlim. rStats.js (its own method, D0912)
  returns its last point with code 4: D1509 (design-choice), KNOWN for the 5 cases.
- Tests: unresolved147 (code 11 both ways, value = f(par) at 1e-300, counts of all runs, ndigit). 29 optimisation
  test files pass.

## desc-1: density with from = to (2026-12-18)

- The case (1549): from = to = 0 with data at -2 .. 100; 1.4e-5 relative off R. 05-density-fromto.R (designed: one or
  two points, inside, below lo, above up, beyond the 2m cells, from = to and from < to, n 1, 2, 3): every difference
  is a point above up = to + 4 bw but inside the 2m cells of the transform; ours minus R is exactly that point's kernel
  value at the output (0 and 2.5, bw 0.5: 1.488e-6 = 0.5 dnorm(2.5, sd 0.5)). Below lo both leave it out.
- Fix: the binning takes the first m grid points only (ix in [-1, m - 1], the ends partial as at lo). With the edges
  (points at up +- 0.3 and 1.3 cells, at lo likewise): all 71 lines equal R's to 1e-14 (c5-density.mts). The default
  from/to (cut 3) always hold the data: unchanged there. The KNOWN removed (a: fixed).
- Tests: unresolved147 (two of R's values); 8 density and 22 ROC/plot test files pass.

## smooth-1: the periodic super smoother on few points (2026-12-18)

- The cases left (FUZZ_DUMP): 554 (2 points, y 1e8 both, span cv, bass 0.5: R 1e8 and 0) and 632 (4 points, span 0.5);
  none of the "y near 1e+-300" kind is left.
- 06-supsmu-periodic.R: with a fixed span the smoother is linear in y; its matrix from unit vectors, n = 2 .. 7, spans
  0.5 and 0.3 (c6-supsmu.mts): from n = 5 on R's matrices equal ours to 1e-16; on 2 to 4 points (the window of 5 would
  hold a point twice) R's are not local smoothers (n 2: the second row 0, constant 1e8 -> 1e8, 0; n 3: the second
  point's fit all from the third; n 4: no weight on the second point's y in rows 1-3), and with the cv span on 2
  points NaN. D1511 (r-bug, suspected); ours (the window of the n points) kept.

## smooth-2: lowess on 10000 points of two decimals (2026-12-18)

- 07-lowess-ties.R (the fixture's x and y written out; iter 0..3, delta default / 0 / 1e-9): with delta 0 or 1e-9 R
  and ours agree to 1e-13 at every iteration; with the default delta (0.1) 3.8e-3 at some points. c7-lowess.mts: the
  first difference at x = 0.11; a trace of the fitting points (scratch/lowess-var.ts): ours fits at 0, 0.1, 0.19,
  ... because the x are centred (x - 5) before the loop and -4.9 + 0.1 = -4.800000000000001 does not hold -4.8,
  while R's 0.1 + 0.1 holds 0.2. Fix: the cut and the interpolation weights on the x given (the local fits stay
  centred). Every line then equal to R's to 1e-13; the KNOWN removed (a: fixed).
- Tests: unresolved147 (the fit at 0.15 halfway between those at 0.1 and 0.2; the old code gave 2.4e-5 off that);
  26 lowess/smoothing/descriptive test files pass.

## smooth-3: backSpline on an offset (2026-12-18)

- The one case (451): an nbSpline of 4 points at x 95.367432 .. 95.367436 (1e8 + x times 2^-20) whose values at the
  knots are 100, 9.153, 7.493, 4.541: a decreasing spline. R's back spline: an NA row first and the x values paired
  with the y knots in reverse; that is D0938 (R's garbage for a decreasing spline, known since 1.33.0), not the offset.
  The KNOWN's condition is now "the spline's values fall" (it matches exactly this case) and cites D0938 (b).

## linalg-3: svd of a singular matrix with an outlier (2026-12-18)

- The 3 cases (983, 998, 1056): singular values 0.0674, 4.96e-6 and 5.7e-18 (rank 2); the vectors of the second are
  6e-13 apart. The test's tolerance 100 eps / gap took the gap without the masked (null) value: 1; the second value's
  vectors are bounded by its gap to the null one, 4.96e-6 / 0.0674 = 7.4e-5: 100 eps / 7.4e-5 = 3e-10. gapOf now takes
  every other value (the masked vectors still not compared): the cases agree, no other KNOWN became stale. (a: the
  test's rule corrected; no entry.)

## linalg-1: chol of a singular matrix scaled by 1e-300 (2026-12-18)

- The 2 cases: 322 (4 x 4, rStats.js "minor 4 not positive", R a value) and 336 (the constant 2 x 2 of 6.878e-306: R
  "minor 2 not positive", rStats.js a value). Exact leading minors (Python fractions): 322's fourth is negative
  (-1e-324 order), 336's second is exactly 0: each side right once.
- 08-chol-subnormal.R: the constant 2 x 2 at 6.878e-306 fails in R at every scale tried but 2^-1015 1.7, where R gives
  2.5147644555242061e-161 = sqrt(6.3e-322); subnormal pivots are kept (diag(1, 2^-1060) works): no flush to zero.
  Ours c - (c / sqrt c)^2 = 2.53e-321 at 6.878e-306 (exact 1.98e-321: FMA does not explain R either); with the row
  scaled by the reciprocal, c - (c (1 / sqrt c))^2 = -1.27e-321 and 6.3e-322 at the other: R's decisions in all
  seven. LAPACK's dpotf2 scales by 1 / ajj (its documented algorithm). chol (the exported function) now does
  (potf2(a, true)); the other callers of potf2 (glmer, lmer's PLS) divide as before. Both fuzz cases then equal R's.
- Consequences: rWishart of a singular Sigma (fuzz1351-distributions-random's "D0401's kind" KNOWN: "rStats.js draws
  from the semidefinite Sigma") now stops as R and its doc say; its message is now R's "'scal' matrix is not
  positive-definite" (a new error text). The 92 chol-dependent test files (clm, clmm, polr, rlm, aovEz, qcc, linalg,
  wishart, precleanroom): only that KNOWN and precleanroomBits G5 (the spline cases of num-2, NaN -> values; a
  decidedPattern added) changed.

## linalg-2: qr at 1e+-300 (2026-12-18)

- The cases: qr 411, 422, 432, qr.qty 651 (values differ), qr.Q 468, qr.X 543, 552, kappa 1263, 1393 (R errors
  "NA/NaN/Inf in foreign function call"). A first probe read the recorded matrices column-major and gave nonsense
  (full rank); the record is row-major (the test's matOf). 09-gen.py / 09-qr-scaled.R (row-major; each as recorded and
  rescaled by 2^-floor(log2 max|x|)):
  - qr 411 (rounding-perturbed integers, c3 = c1 + c2), 422 (1e300), 432 (tol 1e-10): R's rank 2 and pivot as
    recorded and rescaled alike, and so are ours; the differences are only in the third column and qraux[3], the
    Householder vector of a column of rounding noise. qr.qty 651 (LAPACK, column 2 = 2 column 1): the first row
    agrees, the rows beyond the numerical rank differ. Both rounding: D1154 extended; the KNOWN checks the rank, the
    pivot and the columns (rows) before the rank.
  - At 1e-300 R's qraux holds Inf or NaN beyond the rank, and qr.Q, qr.X, kappa stop; on the rescaled matrices R gives
    values, and ours equal them (qr.Q 2e-16, qr.X 1e-15 of the largest; kappa Inf): D1512 (r-fails).

## special-1: besselJ at order 82062, x 107812 (2026-12-18)

- The one case (3025); mpmath's besselj gives nothing there. A first try by Bessel's integral (Gauss-Legendre on
  pieces at 40 digits) was far too slow and its pieces too wide for 4e4 oscillations: stopped.
- c10-besselj.py: J at the fractional orders f = 0.9724 and f + 1 from Hankel's asymptotic expansion (x = 1e5: its
  terms fall fast; mpmath's besselj(f, x) agrees to 30 digits as a check), then the forward recurrence up to the order
  (stable below x), at 80 and 120 digits: -0.00198684459028049343691834064453 both. rStats.js
  -0.0019868445902804935 (5e-17 relative), R -0.0019868445902805408 (2.4e-14): R is off (D0055, r-inaccurate). The
  test takes this reference beside the mpmath file (EXTRA) and the case falls under the besselJ "R off" rule.

## qcc-1: case 665's runs (2026-12-18)

- 11-qcc-runlength.R: the experiment's own wrappers (run, with_run_length) reproduce the record (runs 7..12 with
  run.length 16) where a top-level qcc.options(run.length = 16) gives none. 11b: in a fresh session a top-level
  setting takes effect at once (not "the first qcc call"). 11c: set inside a function (a literal, a variable, around
  a promise) it does not: qcc.options("run.length") read back inside the function is still 7. So every qcc case of
  the arrays with run.length was computed by R with 7. D1513 (r-bug, suspected: qcc.options's scope); the KNOWN checks
  that rStats.js with runLength 7 gives R's runs.
- FINDING for the maintainer: experiments/fuzz1351-descriptive-qcc.R's with_run_length never reaches qcc (5257 qcc
  cases carry a run.length, most of them 0 or fractions, which the test leaves out); setting the option at top level
  (or evaluating qcc.options in the global environment) and making the fixture again would test qcc's runLength.

## boottost-1: SMD bounds with a missing value (2026-12-18)

- The one case (359; the other glass + SMD cases of the arrays are errors in R): glass1, var.equal, x with an NA. R's
  raw bound / eqb = 5.0396e-5 = the pooled SD of the complete values; ours 6.4830e-5 = sd(x) (glass1).
- 12-boottost-glass.R: boot_t_TOST's raw bounds are eqb times the pooled SD (var.equal) or the average SD, the same
  for glass1, glass2 and none; without an NA and with equal sizes the two coincide (so the NA only showed it). 12b:
  t_TOST converts with sd(x) for glass1 and sd(y) for glass2, as rStats.js's tTOST and bootTTOST. TOSTER's two
  functions disagree; rStats.js kept consistent: D1514 (r-bug, suspected); the KNOWN checks R's bound against the
  pooled/average SD.

## plot-1: emmip with nesting (2026-12-18)

- 6 cases (nesting "B %in% A" or list(B = "A") on crossed A, B): R "invalid argument type". 13-emmip-nesting.R:
  emmeans(fit, ~ B | A, nesting = "B %in% A") gives the cell estimates; emmip with any nesting argument stops, also on
  truly nested data where emmip without the argument detects the nesting itself. D1515 (r-fails, the verdict
  suspected); the KNOWN checks that rStats.js's grid with the nesting has the estimates of the cells (as without it).

## htestA-9: tamhaneT2Test's "not balanced" warning (2026-12-18)

- 14-t2-warning.R (groups of exact sizes and SDs, the size ratio and the standard-error ratio varied apart): no
  warning with equal sizes (whatever the SDs; 1.35.1's probe) nor with equal standard errors (sizes 6, 6, 24 or 6, 6,
  9 ... 12); otherwise it depends on the SE ratio, but the threshold moves with the sizes (6, 6, 24: 1.05 no, 1.1 yes;
  6, 6, 8: 1.155 no; 10, 10, 13: 1.140 no; 10, 10, 14: 1.183 yes; 6, 6, 7 at 1.5 yes). Tried as one rule: the SE
  ratio alone, the coefficient of variation of the SEs, its product with that of the sizes: none fits all. Left as
  UNRESOLVED (d), the reason rewritten with these facts; rStats.js gives no such warning.

## cicoords-1: replicates lacking a class (2026-12-18)

- The case (59): 4 controls and 2 cases near 1e-292, 200 non-stratified replicates, specificity at two thresholds;
  ours 0.698 (with "NA value(s) ... ignored"), R 0.669 silently. A scratch replaying our draws: dropping the replicates
  lacking a class gives ours; keeping those without cases with the specificity of their controls gives R's to the
  last digit.
- 15-cicoords-oneclass.R: pROC keeps replicates without cases (every coordinate computed, NaN ones left out quietly)
  and stops on a replicate without controls ("missing value where TRUE/FALSE needed", sort_roc). rStats.js's
  replicates stay ROC curves of both classes: D1516 (design-choice); the KNOWN replays the draws and checks R's
  limits (specificity/sensitivity only; the other coordinates' one-class formulas are not checked).

## Croc-3: Obuchowski covariance of partial AUCs (2026-12-18; not resolved)

- 16-covroc-obu.R (case 394 as recorded and with the predictors times 2^-997): pROC's cov NaN at 1e300, -0.000382 at
  the rescaled data (an overflow); its var with the correction 0.00717 and 0.00780 at both scales. rStats.js (scale
  invariant): cov -1.33e-5, var 0.000424 and 0.000414 (correct = TRUE; without it 5.50e-5, 5.36e-5, pROC's var of the
  1.35.1 probe), and its cov(r1, r1) 0.000518 is not its var(r1). So the NaN is pROC's overflow, but the values behind
  it differ too: the partial-AUC Obuchowski formulas with and without the correction need their own comparison with
  pROC (D0890 records pROC's var(r) != cov(r, r)). Left as UNRESOLVED (d), the reason rewritten.

## Where this batch stopped (2026-12-18)

Resolved or decided: num-1, num-2, num-6, num-9, num-12, desc-1, smooth-1, smooth-2, smooth-3, linalg-1, linalg-2,
linalg-3, special-1, qcc-1, boottost-1, plot-1, cicoords-1. Narrowed, still UNRESOLVED: num-11 (one NM count),
htestA-9 (the T2' warning's threshold), Croc-3 (partial-AUC Obuchowski formulas). Not taken up in this batch (their
reasons unchanged): agree-1, Cmeta-1, Cnet-1, Croc-2, Csurv-1, Ctd-1, Ctd-2, meta-2, meta-3, meta-4, metamv-6, -7, -8,
models-1, mv-1 .. mv-4, plot-2, plot-3, reg-1 .. reg-6, roc-2, roc-5, surv-1, surv-2, surv-6. (ts-2, -3, -5, -8, -9,
-10, Cmv-1, roc-1, roc-3 were settled before this batch; only their history remains in comments.)

## The whole suite (Node 24, at 8500b5e4b)

- 1153 files (1 skipped), 13557 tests (36 skipped), 628 s: all pass. tsc --noEmit clean; differences check ok (1516
  entries); api-ja-extract: 1 stale entry (nlm's ndigit), translated, then 0; docs/r-functions.md (en, ja) unchanged.
- New error texts: rWishart "'scal' matrix is not positive-definite" (R's); nlm "minimization function has no good
  digits in nlm" (R's); constrOptim's messages "Objective function increased at outer iteration i" / "... decreased
  ..." (R's, convergence 11). No warning text added or changed; no line of the warning catalog supplement moved.

# Batch 2 (2026-12-18, the 31 identifiers left and the two findings)

From 722bd2a3c. test/helpers/fuzz.ts takes FUZZ_SKIP_KNOWN=<regex> (the known entries whose reason matches are left
out, so that their cases show with FUZZ_DUMP; the stale check skips them too): the triage of one identifier without
editing the test.

## qcc's run length (finding i, started)

- 17-qcc-options-global.R: qcc.options called through do.call(..., envir = globalenv()) from inside a function takes
  effect (16: no runs on 12 points; 10: 10..12; 2.5 the fractional points) and is put back. The experiment's
  with_run_length now does so (experiments/fuzz1351-descriptive-qcc.R and oracle/_fuzz1351-descriptive-qcc.R, the same
  text). The fixture: below.

## meta-2, meta-3, meta-4 (rma.glmm, rma)

- FUZZ_SKIP_KNOWN on the three: rma#18 (meta-4), rma.glmm#395 (QE.Wld 6.86 vs 7.41), #440 (AICc 26.5 vs 30.5), #580
  (QE.Wld vs NA, the note "Some yi/vi values are NA.", "Cannot invert the Hessian for the saturated model.").
- 18-glmm-irln.R: (A) case 395's QE.Wld does not depend on add/to (6.864587 with R's default control); (B) the
  saturated glm by hand: its Wald changes with glm's epsilon (6.864583 at 1e-8, 6.798 at 1e-12): the zero-count
  studies' estimates run to -Inf; (D) AICc = AIC + 2q(q + 1) / max(n - q - 1, 1) in rma.glmm (k 2..4, EE and ML) and
  rma.mv (ML, and REML with n = k - p); rStats.js had -2 ll + 2qn / max(n - q - 1, 1) (the same only for n - q - 1 >= 1);
  (E) "Some yi/vi values are NA." follows every missing estimate (recoded Inf, a table drop00 leaves out), and the
  omission note is counted ("1 study with NAs omitted ..."; rStats.js said "Studies with NAs omitted ...").
- 19-glmm-control-rema.R: case 395's QE.Wld at glm epsilon 1e-8, 1e-10, 1e-12, 1e-14: 6.864587, 6.864439, 6.848826,
  7.410518 (the experiment used 1e-14); case 580 with the default control 28.92209 (rStats.js 28.92351, the limit),
  with the experiment's NA and "Cannot invert the Hessian". Two double-zero tables: "2 studies with NAs omitted ...".
- Fixed (a): rmaGlmm's notes (counted omission, "Some yi/vi values are NA."), the AICc of rmaGlmm and rmaMv
  (c13-glmm-e.mts: every designed case then R's). The Wald: D1517 (r-inaccurate; the KNOWN: IRLN with a zero count).
- meta-4 (case 18, REML without intercept): 19 part 3: metafor's own REML logLik is higher at rStats.js's 1879.7 than
  at its 1716.3, from every tau2.init. 20-rema-outlier.R: so for every size of the outlier and for ML (R 1544.7, the
  maximum 1691.7). 20b: metafor's QE without intercept (302587.18) is not the weighted RSS of lm(yi ~ 0 + x)
  (329078.79), model.matrix the plain x. 20c: never (simple data too: 1.833 for 0.5). c17-rema-qe.mts: R's QE, its REML
  and ML tau2 are, to all digits, those of yi - mean(yi) (unweighted mean) on x. 21-rema-shift.R: QE and tau2 of
  EE, DL, REML, ML, PM, SJ without intercept do not change with a shift of yi (also with weights = 1/vi): D1518 (r-bug,
  suspected); the KNOWN checks that rStats.js on yi - mean(yi) gives R's QE and tau2 (b).
- Tests: unresolved147 (AICc of rma.glmm and rma.mv, the notes); the 31 test files of rma.glmm / rma.mv / AICc pass.

## metamv-6, -7, -8 (rma.mv, vcalc)

- metamv-6 (11 cases, fixed components 2^40 times the sampling variances): c19-metamv-exact.py computes case 315
  (~ 1 | study, sigma2 2, ML) in exact rationals from the recorded doubles: se 0.7071068 (R 0.7068480, ours
  0.7074091), ll 105.27277 (R 105.27046, ours 105.26752); case 304 (a known correlation matrix) se 0.1839555 (R
  0.1839603, ours 0.1839661). M = sigma2 Z Z' + D has condition number about 1e15: both are rounding noise. D1519
  (note); no change (a structured solve that avoids the cancellation would be needed for each random structure).
- metamv-7 (case 91, GEN with tau2 2 fixed, equal estimates): c20-metamv91.mts: rStats.js's rho -1 (ll -4.34236);
  with rho fixed near +1 its ll rises to R's -4.333945 (rho 1 - 4e-15): two maxima, one at each bound, and the search
  from rho 0 went to the lower. Fixed (a): a correlation (rho, phi of a bounded structure) that ends on a bound is
  fitted once more from the other side (lo + 3/4 or 1/4 of the range) and the better kept. The metamv fuzz test and
  the 15 rma.mv test files pass (only the KNOWN became stale).
- metamv-8 (vcalc, rvars with a subgroup): 22-vcalc-rvars-sub.R: with a subgroup R splits the clusters by it and
  stops when no split cluster holds as many rows as rvars has variables (A: 1 1 2 2 3 3 / 1 2 1 2 1 2 stops; F, I, J
  stop; G, H, K work), as rStats.js. The fuzz case's R value had no subgroup: the experiment's R call with rvars passes
  only the clusters (experiments/fuzz1351-tests-metamv.R, the rvars branch), while the record keeps the subgroup. The
  test now passes the clusters only for rvars (a: the test's call). Three cases then showed (they had been under the
  metamv-8 KNOWN): 560 (diag(1.81e-301): R warns "not positive definite"), 472 and 515 (the experiment's covariances
  overflowed to Inf near 1e299: R stops "infinite or missing values in 'x'"; rStats.js returns V with its warning):
  D1520 (r-fails), KNOWN.

## Croc-3 (finding ii) and Croc-2 (pROC's Obuchowski variance, power.roc.test's FPR limits)

- 23-obu-partial.R (designed: two predictors of 30 and 30, ranges (0.8, 1) and (0.6, 0.9)): var and cov with
  partial.auc arguments on curves made without a partial AUC give the full AUC's values whatever the range or the
  correction (pROC's reuse.auc): 16-covroc-obu.R's 0.00717 were full-AUC variances, not partial ones. 23b (the partial
  AUC given to the curves, as the fuzz experiment does): pROC's var, cov(r1, r2) and cov(r, r) with the correction are
  the uncorrected ones; c22-obu.mts: rStats.js's uncorrected values equal pROC's to all printed digits (and the
  corrected are those times the correction's scale squared, D0890); case 394 at 2^-997: pROC's uncorrected cov
  -1.717e-6 = rStats.js's -1.33e-5 / 7.716. So no error in rStats.js; at 1e300 pROC's cov is NaN (the predictors'
  correlations overflow): D1521 (r-fails, b). D0890's text now says variance and covariance; D1354 (reuse.auc) notes var
  and cov too.
- Croc-2 (13 cases, now 15): 24-power-fpr.R (designed sets) saturated at power 1: no information. 24b (the fuzz cases
  themselves, each missing limit tried as 0, 1, the other curve's value, the same curve's other value; the full AUCs;
  the incomplete pair left out): in all 15 R's result is the one with the incomplete pair left out (the curve whose
  two limits are given keeps its partial area). With one complete pair alone R's value is not rStats.js's partial
  against full (451: 0.9781 for 0.9587; not pursued). pROC's help requires all four; rStats.js filled the missing
  ones with 0 and 1. Now an error ("FPR11, FPR12, FPR21 and FPR22 must all be given for partial areas (or none of
  them)"): D1522 (design-choice, D0401's kind; a Choice for the owner: the other option is pROC's per-curve rule).

## roc-2, roc-5 (pROC's density smoothing, Venkatraman's test)

- roc-2 (cases 34, 63, 65): rStats.js's density gave NaN at bandwidths near 1e-306 (the kernel's 1/bw near 1e306
  overflowed the transform's sums). density now computes, for a bandwidth outside [2^-100, 2^100], the density of the
  data times 2^e (bw, from, to likewise; e = -round(log2 bw)) and brings x and y back exactly (a). 25-smooth-density-
  scaled.R (generated by c24-gen-smooth.mts): R is not unit-free at 1e-306 (34 and 65 differ between the data as
  recorded and times 2^k); c25-smooth.mts: rStats.js's values are R's on the rescaled data to all printed digits. Case
  63 (1e8 beside 1e294 .. 1e296, n 20): R is unit-free but 25b-density-case63.R shows R's (and rStats.js's) densities
  at the 20 grid points are round-off of the transform (1e-312 against the kernel's 1e-296; the grid is coarser than
  the kernel): both noise. D1524 (r-inaccurate, b); 18 density/plot/ROC test files pass.
- roc-5 (cases 185, 222; heavily tied predictors 0, 2e300, 4e300, the paired design tested as unpaired): 26-
  venkatraman-scaled.R: R's statistic and p do not depend on the units, and rStats.js's statistic is R's. c28-venk-
  mp.mts (a scratch copy of the permutation loop logging the near ties): 185 has one permutation whose E is the
  observed E less 1 ulp (rStats.js did not count it, pROC did: 0.46 for 0.48); 222 has two exact ties (rStats.js counted
  both, pROC one: 0.52 for 0.50). E is a sum of the curves' steps, so exact ties are real; their side is the sums'
  rounding. rStats.js now counts every tie up to 64 ulp as at least as extreme (paired and unpaired): 185 agrees; 222
  and the fixture case 16 of rocTest.test.ts (pROC 0.60, rStats.js 0.61, matched by chance before) are known: D1523
  (r-inaccurate). (D1067, the pooled proportion, is not involved: rocTest's curves are the complete cases, N1 = N2.)

## surv-1, surv-2, surv-6, Csurv-1 (crr, survivalROC)

- surv-2 (survivalROC#394, 419, 424, 450: predict.time 0.5 before every observed time): 27-survroc-early.R (times 1..6,
  markers 1..6): with the first time an event, survivalROC's KM Survival at 0.5 (and at 1, 1.5) is 0.833 = the survival
  after the first event; with the first time censored 1. No one has failed by 0.5: rStats.js's survival 1, TP 0/0 and
  FP the share of the markers are right. D1525 (r-bug, suspected; b).
- surv-1 (crr#311, 333, 358): every one has times of exactly 0. 28-crr-ties.R (case 311): with the zeros at 1e-7 crr
  gives rStats.js's fit to all digits (-0.36507, 0.77945); survival's finegray + coxph is a third fit (its own ties).
  28b-crr-zero.R (designed): crr is continuous at 0 when one failure or censoring is moved there, and jumps when a
  failure of interest, a competing failure and a censoring are all at 0 (the fit is that of the competing failure at
  its former time). Known already as D1359 (NEW-Csurv-7, times of 0, for predict.crr); its text extended; the KNOWN
  now "a time of 0" (b).
- surv-6 (crr#302, 305, 309: cengroup, maxiter 2) and Csurv-1 (predict.crr#274): 28c-crr-offset.R (309, times 1e8 apart
  by 1e-6): crr's fit with one censoring group is the same as with two (cengroup is not the cause), and on the times
  less 1e8 its iterates at maxiter 2 are rStats.js's (-0.34070, 4.34190); 28d-crr-shift.R: 274 less 1e8 gives
  rStats.js's 0.14536, 1.97223; 302 (times near 1e-305) times 2^1013 gives rStats.js's 0.65692, -1.09515. 28e (from
  c31-gen-crr.mts): 305 (an offset too) and 333 also change with the units in crr. crr is not unit-free; rStats.js
  depends on the order and ties only: D1526 (r-inaccurate, b); the KNOWN by the axes offset, scaleTiny, scaleHuge.

## Ctd-1, Ctd-2 (timeROC)

- Ctd-1 (25 timeROC, 22 SeSpPPVNPV cases with the Cox or Aalen weights and an extreme marker): 29-timeroc-units.R
  (generated by c33-gen-td.mts, rStats.js's values printed beside): case 45 (markers near 1e-300, Cox): R warns "Loglik
  converged before variable 1"; on the markers times 2^996 no warning and rStats.js's AUC and survival to all printed
  digits; case 41 (near 1e294, Aalen): R stops ("missing value where TRUE/FALSE needed"), times 2^-976 rStats.js's
  values; cases 5 and 36 (markers 1e8 + tiny: constant or with an outlier, Aalen): R's values do not change with the
  1e8 taken off, and its survival is the raw proportion alive (5: 29/59 = 0.4915; rStats.js's Aalen 0.6056, its
  Kaplan-Meier 0.6236, scratch/c5.mts): R's Aalen weights are 1 there. D1527 (r-fails, b).
- Ctd-2 (4 or 5 subjects): timeROC's TP and FP at the cut below every marker were 1 whatever the group; with no case of
  the cause (or no control) by the time they are 0/0: now NaN, R's NA (cases 17, 34, 66 agree; a).
  Left (d), the reason rewritten: SeSpPPVNPV's PPV (R NA from its NA TP where PPV is 0 / (0 + positive controls) = 0,
  case 97), R's iid warnings not at every time without a case (86), R's taking case 120 as without competing risks,
  and confint / plotAUCcurve giving intervals for fewer times (198, 286).

## qcc's run length: the fixture made again (finding i, done)

- The experiment run alone (cat lib + experiment | Rscript, 20 min): 2200 of the 9477 cases changed, all qcc; with
  FUZZ_FROM_EXPERIMENTS the test then showed 64 new differences, all run lengths below 1 where qcc now stops ("NA/NaN
  argument": R reads the option) and rStats.js (the run length left out, D0401's rule) gives the chart: RUN_LENGTH's
  KNOWN extended to them; the D1513 KNOWN (case 665) became stale and is gone (665 now agrees with run length 16).
  Of the array's qcc cases with a run.length only 5 are positive integers (the levels are mostly invalid ones).
- FUZZ1351_ONLY='^fuzz1351-descriptive-' (the whole area: the oracle refuses part of one; about 55 min):
  scripts/fuzz-fixture-check.mjs: the 4 descriptive experiments "same"; the DIFF lines are the other areas' known
  ones (untouched). The 4 descriptive fuzz test files pass on the fixture. D1513's text says the experiment is fixed.

## Left with their reasons rewritten (1.47.0, no change)

- Cmeta-1: the cause found (metareg's extremeEffectScale: one power of 2 from both the effects near 1e294 and the
  standard errors near 1e-7, so (seTE / c)^2 underflows and rma refuses the zero variances); the fix (a scale for each)
  touches extremeEffectScale's other callers (meta, netmeta), left for the next batch.
- agree-1: the four cases listed by kind (WDeming + tBoot, WLinReg nested Student, PaBaLarge BCa, PBequi Student).
- mv-3: rStats.js's colcor above 1 under the adjusted lambda (a squared correlation cannot): the active categories'
  adjusted distance is not R's (case 519: R's denominator 0.17188, rStats.js's 0.10937, coldist^2 0.19792).
- mv-4: the conditioning made explicit (the singular values 1e-9 to 1e-6 of the entries; 7 to 9 digits of signal).
- Not taken up: Cnet-1, models-1, mv-1, mv-2, plot-2, plot-3, reg-1 to reg-6 (reasons unchanged).

## The whole suite (Node 24, batch 2, at 8f517930f + the API translation)

- 1153 files (1 skipped), 13563 tests (36 skipped), 650 s: all pass. tsc --noEmit clean; differences check ok (1527
  entries); api-ja-extract: 1 stale entry (BinormalPairParameters: "all four or none"), translated, then 0;
  docs/r-functions.md (en, ja) unchanged.
- New error text: powerRocTest "FPR11, FPR12, FPR21 and FPR22 must all be given for partial areas (or none of them)".
  Changed warnings: rmaGlmm's "Studies with NAs omitted from model fitting." is now metafor's counted "1 study / k
  studies with NAs omitted from model fitting." (the catalog's meta.rma-mh templates), and rmaGlmm adds "Some yi/vi
  values are NA." (the catalog's meta.rma-mh.some-yi-vi-na); the catalog key meta.rma-glmm.na-studies-omitted is no
  longer emitted. No line of experiments/w147/a/warning-catalog-supplement.json moved (its files untouched).

# Batch 3 (2026-12-18: the 12 not taken up, Cmeta-1, mv-3, Ctd-2's rest)

From da53e8f5b.

## Cmeta-1: metareg of effects near 1e294 with standard errors near 1e-7

- c34-cmeta.mts (the scaleHuge cases, rStats.js beside R) and scratch/cmeta-c.mts (rma of TE / c, (seTE / c)^2 at c =
  2^0 .. 2^500): no single scale serves case 95: (TE / seTE)^2 is 2^1996 at any c, so the weighted sums overflow (NaN)
  wherever the variances stay positive, and above 2^488 (seTE / c)^2 underflows. The effects are equal, so the overflow
  is of the common value only.
- Fixed (a, in metareg only; extremeEffectScale and rescaleRma unchanged for meta and netmeta): where the effects'
  scale would push a positive variance below 2^-1022, the effects are taken relative to a common value (the first when
  all are equal, else shiftReference's), the scale chosen on their deviations, and the value added back to the
  intercept (addToIntercept: its z, p, limits, and QM where the intercept is the only coefficient). Case 95: R's
  intercept, se (1e-14) and se.tau2; slope 0 and QM 0 where R's slope 1.77e277 is rounding noise of the constant and
  its QM Inf: D1528 (r-inaccurate); the KNOWN checks R's slopes below 1e-14 of the intercept and ours 0. Case 68 (one
  study 9.5e295) now R's values (QM Inf, z 8.6e302).
- Effects that differ by more than 2^1000 times their standard errors (84, 106, 116: QE and tau2 beyond the doubles):
  R "singular matrix 'a' in solve"; rStats.js now "metareg: the effects and their standard errors are too far apart in
  scale (more than 2^1000) for the variances to be represented" (new error text; it was rma's about non-positive
  variances). In D1528.
- Tests: unresolved147 (case 95's fit, the same se and tau2 as on effects 1; the new error); the 6 metareg test files pass.

## mv-3: mjca's colcor under the adjusted lambda; the supplementary categories

- c35-mjca.mts (the 4 cases): case 519 (5 rows, 3 variables): R's colcor of v1:a1 = colpcoord^2 / 0.171875; that is
  its share of the off-diagonal Burt tables, (0.075 with v2 + 0.2 with v3) / (Q (Q - 1)) = 0.0458, over its mass 4/15.
  rStats.js's denominator, Q / (Q - 1) times the sum over the dimensions of the standard coordinates squared times
  (lambda - 1/Q)^2, equals that only where the indicator has all J - Q dimensions: here 3 of 4 (scratch/mjca-dims.mts:
  the fourth singular value 0, not kept, D1216). Fixed (a): the direct rule from the Burt cross-tables. 519 and 604
  then agree in every field; 30-mjca-supcol.R's G (four active variables, 10 rows): all 30 colcor values R's
  (c36-mjca-probe.mts). The subset analysis (subsetcat) keeps the old sum: the wg93 subset fixture of test/mjca.test.ts
  is R's with it and not with the new rule (UNRESOLVED-mv-2 for the rest of subsetcat).
- The supplementary categories (522: adjusted, supcol 2; 594: Burt, supcol 1 and 3): R's coordinates are reproduced
  (sup.py search, then the rule in the test) by taking the first J columns of each supplementary row of the Burt
  matrix (the categories in table order, the supplementary ones among them) as its cross-counts with the J active
  categories, divided by their sum. 30-mjca-supcol.R: the same data with the supplementary variables last give
  rStats.js's coordinates (B, F); with lambda "indicator" R's are the same in both orders (C, D). D1529 (r-bug,
  suspected, b); the KNOWN recomputes R's coordinates by that rule from rStats.js's active ones.
- Tests: unresolved147 (519's colcor, the supplementary coordinates in either order); the 4 mjca test files pass.

## Ctd-2: the five cases left (timeROC)

- c37-ctd2.mts (the cases), c38-ctd-warn.mts, c39-ctd-cr.mts (rules tried on the arrays), 31-timeroc-small.R and
  31b-timeroc-tie.R (designed: a censoring at 1.5, a cause-2 event at 1.8, cause-1 events from 2.5; one cause-2 event
  at 5 for the competing-risks form), c40-ctd-probe.mts (rStats.js on the same designs).
- 86 (SeSpPPVNPV, iid): R's two warnings ("no non-missing arguments to max", "NAs introduced by coercion to integer
  range") come with a time before every observed time (none at or before it) or a single time (R adds 0), not with
  every time without a case: none after a censoring (W2, W6, W8, W10), after a cause-2 event (W3) or at the first
  observed time (T1, T2); the arrays' 14 iid cases fit this rule, rStats.js's (a time without a case) missed 2. Fixed
  (a): every one of the 14 designs then has R's warnings.
- 97: R's PPV is NA wherever its TP is NA (no case by the time; P1-P4, whatever the positive subjects); rStats.js's PPV
  is the weighted share of cases among the positive subjects, 0 there (NaN without positives). D1530 (design-choice).
- 120: R gives the competing-risks form only when an event of another cause falls strictly before the largest time
  (C: event at 5; times (3, 5), 4.5, 5 without; (3, 6), (6, 3), 5.5, (5, 7) with); the arrays' 52 such cases all fit.
  rStats.js takes competing risks from the data; there FP_1 = FP_2 and NPV_1 = NPV_2 are R's FP and NPV. D1531
  (design-choice).
- 198 (confint, every AUC NaN: no case of cause 1) and 286 (plotAUCcurve, two of three AUCs NaN): R leaves the times
  whose AUC is NA out of the intervals and the band (198: empty, C.alpha -Inf with "no non-missing arguments to max");
  rStats.js keeps a row per time, NaN there; its cAlpha is over the other times (-Inf, no warning, with none). D1532
  (design-choice). The three KNOWN check that rStats.js's fields so changed agree with R's in every field.
- Tests: unresolved147 (the warning rule); the 8 timeROC test files pass.

## Cnet-1: netmeta's Q.inconsistency with a three-arm study that does not close

- Case 130: the study "multi" (A-B 0.373, A-C 0.634, B-C 0.262: the loop 0.001, within tol.multiarm). c42-cnet.mts:
  rStats.js's design-level network (A:B and A:C pooled) gives Q 2.145494 = Q - Q.het; the multi study's own Q
  (2.4e-6) does not explain R's 2.145476. c43-cnet-gls.py (GLS of the design-level network, the multi study as two
  contrasts with the covariance of its arm variances): baseline A 2.145476188328764 (R's), B 2.140823, C 2.150293; and
  rStats.js's netmeta with B-C replaced by (A-C) - (A-B) gives Q.inc 2.1454761883287627.
- 32-netmeta-qinc.R: R's Q.inc is the same for any order or orientation of the rows, and with A renamed Z it is
  2.140822561342536 (baseline B): netmeta closes the study on its alphabetically first treatment; Q and Q.het do not
  change. rStats.js keeps Q.inc = Q - Q.het (names-free, adds up): D1533 (design-choice), comment in netmeta.ts; the
  KNOWN checks that rStats.js's Q.inc with the study closed on the first treatment is R's.

## models-1: confint of a glm where R's limit is NA

- With the KNOWN off: 1868 (cauchit, five binomial counts, level 0.99: rStats.js's upper limits 18.3, 17.7, 16.7
  standard errors out), 1893 (logit, x1 near 1e-8 and its square: 6.6) and 1875 (inverse Gaussian, log link, y near
  1e8: 1178 standard errors, and the other limits 2e-3 to 3e-2 off).
- 33-confint-glm.R: R's default profile ends at z 1.69 to 1.74 (1868) and 1.55 (1893), short of the cutoff, after
  maxsteps 10 steps of del = zmax / 5 (?profile.glm); profile(maxsteps = 200) gives rStats.js's z to 1e-4 (18.347,
  17.720, 16.675; 6.598; x1 times 1e8 the same). D1534 (r-fails); the KNOWN checks that every NA limit lies beyond
  2 zmax standard errors.
- 1875: R on y / 1e8 gives rStats.js's other limits (to the 5e-4 of R's spline, D0514; the original's are D1012's
  tiny units) and NA for gb's upper limit with maxsteps 200 too. c45-ig-profile.mts (rStats.js's profile of gb on
  y / 1e8): z 1.22, 1.68, 1.769, 1.7743 at 2, 5, 10, 20 standard errors, 1.774289 at 50, then 4.18 from 100 on, where
  the group's mean (e^80 and more) overflows the fits; the doubling took that jump and its root check passed. The
  profile levels off below 1.96 (the group's deviance tends to sum 1/y), so the limit is infinite. Fixed (a): a
  profile with the same signed root (to 1e-9 of the cutoff) at a point and at twice its distance, from 4 standard
  errors out, gives an infinite limit (not for exact fits, whose Wald path stays: degenerate134's gauss_perfect).
  glmConfint.test's separated poisson data now give -Inf and Inf where NaN was expected (a jump at -4.7e14): the
  zeros fitted ever closer, the profile level at 0, so infinite as D1500's flat profiles; the test changed. D1500's
  text extended; 1875 falls under its KNOWN now.
- Tests: glmConfint.test (the inverse Gaussian profile, the poisson case); the 16 glmConfint test files pass.

## mv-1: isoMDS is optim's BFGS (and D0709's early stops)

- Cases left with the KNOWN off: 146 (tol 1e-4: rStats.js 3.2603 after 11 iterations, R 3.2155) and 176 (p 0.5, tol
  1e-10, maxit 50: 0.947, R 0.410).
- 34-isomds-bfgs.R: MASS's isoMDS's printed trace (case 146, the same data rescaled, eurodist) is, line by line,
  optim(method = "BFGS", reltol = tol, maxit) on an R stress (the disparities by isoreg in the order of the
  dissimilarities, the gradient with them held fixed) from cmdscale's start; the final values agree to 1e-15. So
  isoMDS now calls rStats.js's own variableMetric (optim's BFGS, exported internally with a report callback for the
  trace; the scaled-objective type widened to f and g) on its stress and gradient, in place of its own BFGS loop with
  the quirks found before (all of them vmmin's: the reset and extra steepest-descent step, maxit counting gradients,
  the "iter" lines repeated at a stall). A zero configuration distance gives a NaN gradient (R does not move there).
  146 then R's (3.2154594454090244 for ...275, the trace line by line).
- 34c-isomds-early.R (cases 109, 113, 129, under D0709: rStats.js below R's stress): R's optim on the R stress goes on
  as rStats.js (0, 0.0017, 1e-4) where isoMDS stops "converged" at 0.00194, 0.00627, 0.00578. 34d: optim with abstol
  0.01 stops as isoMDS (109 exactly, 113 to 1.7e-8): a stress of 0.01 per cent counts as a perfect fit. ABSTOL 0.01
  in isoMDS: 109 R's; the isoMDS.test fixtures grid_ties, small_k1 and tight eurodist (D0709's examples) now agree in
  full (points and trace), so the test compares them as the others. D0709 rewritten (matched).
- Left (rounding): 113 (1.5e-8 in the stress at 0.006), 129 and 176: R's isoMDS and R's optim on the same stress part
  after 25 and 15 iterations (0.00578 / 0.00687; 0.4095 / 0.5784), and c48-mds-sens.mts: rStats.js's start times
  1 + 2^-50 moves its result as much (129: 0.0058 to 0.0076; 176: 0.317 to 0.709). D1535 (note); the KNOWN checks
  that sensitivity.
- Tests: unresolved147 (146's stress and trace; 109's stop); isoMDS.test (the three fixtures in full); the 8 isoMDS
  and the optim test files pass.

## reg-5: confint of polr where R's lower limit is NA

- With the KNOWN off: 1501 (level 0.9) and 1607 (0.95), x1 with an outlier near 248 (c49-polr.mts): rStats.js's
  lower limits of x1 -0.4366 and -0.3989, 11 and 12 standard errors out; R's NA, its other limits 1e-4 to 2e-3 of the
  width off (its spline).
- 35-polr-profile.R: MASS's default profile of x1 reaches z -0.95 and -1.13 below the estimate in its 10 steps (the
  profile very flat there); with maxsteps 200 it crosses -1.645 between -0.4290 and -0.4457 and -1.96 between -0.3952
  and -0.4100: rStats.js's limits. As models-1: D1534 extended to polrConfint (r-fails); the KNOWN checks each NA
  limit against 2 zmax standard errors.

## reg-4 (and reg-3): tobit where R stops after a cut-back step (narrowed, not resolved)

- 36-tobit-iter.R / c51-tobit-iter.mts: AER's tobit (survreg) on cases 998 and 1041 at maxiter 1, 2, 3, 4, 30 with
  rel.tolerance 1e-12, with and without the weights: R's iterates and rStats.js's agree to 8 digits at every maxiter.
  With the cases' rel.tolerance 0.5 both null fits stop at the same worse first trial (-99.6536). The full fit of
  998 (scratch/tobit-rt.mts with a temporary trace): trial 1 at -328.3 (0.70 from the last accepted -98.74) is cut
  back to -92.77 (0.064): rStats.js stops there; R goes on to -80.893 at iteration 3 (rel.tolerance 0.1 too: R
  iteration 4; 0.01 and 1e-3 agree).
- Two rules that give R's 998 at 0.5 and 0.1 (the test against the last evaluated log-likelihood; no test on the
  trial after a cut-back) were tried and reverted: survreg.fixture case 21 (rel.tolerance 0, R 6 iterations) then
  takes 12 or 27 iterations (its coefficients 1.5e-11 off R's with the first). Left (d), the reason rewritten.
  c52-tobit-cases.mts: 259 and 632 (reg-3) and 1041 remain different with and without contr.sum; not taken further.

## plot-3: sorted only

- FUZZ_SKIP_KNOWN on it: 8 cases of four kinds (an offset with regrid or bias.adjust: 33, 179, 264, 269, where 264's
  R value e^2 for rStats.js's 1 suggests that R's response-scale values carry the offset; standard errors at the ends
  of the double range: 153, 299; a separated glm's warnings: 20; an mlm with residuals of rank 0: 204). The reason
  lists them; the offset kind is the first to examine next.

## Where batch 3 stopped (2026-12-18)

Resolved or decided: Cmeta-1 (a, D1528), mv-3 (a, D1529), Ctd-2 (a for the warnings; D1530-D1532), Cnet-1 (D1533),
models-1 (D1534; glmConfint's levelling-off profile, D1500), mv-1 (a: isoMDS is optim's BFGS; D0709 matched, D1535),
reg-5 (D1534). Narrowed, still UNRESOLVED: reg-4 (the iterates are R's; R's stop after a cut-back step), plot-3
(sorted by kind). Not taken up (reasons unchanged): mv-2, plot-2, reg-1, reg-2, reg-3, reg-6 (and from before:
agree-1, mv-4, num-11, htestA-9).

## The whole suite (Node 24, batch 3, at 2441f37ca + glmConfint's doc)

- 1153 files (1 skipped), 13602 tests (36 skipped), 629 s: all pass (experiments/w147/w3/suite-batch3.log). tsc
  --noEmit clean; differences check ok (1535 entries); api-ja-extract: 2 stale entries of this batch
  (glmConfint#summary, SeSpPPVNPVResult.warnings#summary) translated; the 58 untranslated and 29 stale left are W5's
  (before this batch, assigned to the ChatGPT conversation). docs/r-functions.md (en, ja) unchanged.
- New error text: metareg "metareg: the effects and their standard errors are too far apart in scale (more than
  2^1000) for the variances to be represented". No warning text added or changed; seSpPPVNPV's two R warnings now
  come under R's condition (a time before every observed time). No line of the warning catalog supplement moved (none
  of its records is in a file changed here).

# Batch 4 (2026-12-21: the 8 left, forecast 9.1.0)

From 4d1396a10. Each item is given at most three R experiments; past that it is left (c) with its reason and the count.

## plot-3: the 8 cases settled (b)

- 37a-help-refgrid.R (the predecessor's, the help of ref_grid and regrid): the offset is "added" to the predictions
  (or overrides the model's); nuisance factors "must not interact with other factors".
- c54/c55-plot3-offset.mts: #264 (logit, offset 2, regrid "log", type response) R 7.389 = e^2 times rStats.js's
  probability 1; #33 (poisson, offset 0.5, regrid "response") R's rates are rStats.js's with offset 0 plus 0.5 in all
  six cells; the same rule fits #36 (lm, regrid "sqrt": (sqrt(mu0) + 0.5)^2) and #53 (log, regrid "logit", link
  scale: + 2), which earlier entries (D1228) catch.
- 38-emm-offset-regrid.R (designed: poisson, logit, lm of log(y) with offsets 0.5 / 2 / -1 and regrid response, log,
  logit, sqrt; a model offset): within one call (ref_grid, emmeans or emmip) R regrids the estimates without the
  offset and adds the offset on the new scale, standard errors those of offset 0 (P2 4.40 = 3.90 + 0.5; L2 3.97 = e^2
  p0; L4 2.54 = p0 + 2); regrid() applied afterwards (P3 6.42 = exp(eta + 0.5)) and a model offset() term (O2) put
  it on the link scale. New D1549 (r-bug, suspected): rStats.js always as R's regrid() afterwards.
- 39-emm-offset-cases.R: #179 (lm of log(y), x near 1e294, at x = 3, 7, nuisance B with A * B): R's values do not
  change with x and the at values times 2^-977; R's summary says "0 nuisance factors": B interacts with A, so R leaves
  it out of the nuisance factors. c56-plot3-nuisance.mts: R's #179 at offset 0 is rStats.js's without the nuisance
  factor to all digits (2.7019811, 9.0018265, 3.0005810; SE 0.9154964), rStats.js's with it 2.80 (averaged on the
  linear predictor before regrid). Designed data: R's SE 0.210 = rStats.js's without (0.2104; with 0.2111). New D1550
  (design-choice): rStats.js keeps the nuisance averaging, a well-defined average.
- #269 (lmer of log(y), 7 complete rows, 7 fixed coefficients, x near 1e8): R and rStats.js both drop x as aliased
  (6 fixed effects) but their fits differ (R theta 1.93, "Hessian is numerically singular"; rStats.js theta 1, no
  warning). 40-lmer-269-ridge.R (the REML criterion by its formula, checked against REMLcrit at R's theta; lmer's
  devFunOnly is refused by the checker): 5.232278068816875 at every theta from 0 to 100, each theta's fixed effects
  those of the fit there (rStats.js's at 1, R's at 1.93). With n - p = 1 one residual contrast carries one variance
  that sigma and theta share. New D1551 (note); rStats.js's NaN means are D0839 (the aliased x, its estimability check
  with scaled columns). On x - 1e8 R stops ("objective in x0 returns NA"), rStats.js too (exact fit, D0988).
- The other kinds: #20 differed only by rStats.js's separation warning carried in the plot's warnings (the test now
  leaves it out there too, as from the fit's: a); #153 (a separated logit at x 1e8, probabilities 1 - 2e-16) R's SE =
  2^-52 times rStats.js's link-scale SE to 5e-6 (D1110's digits): D0840 (R floors binomial mu.eta); #204 (mlm,
  residuals of rank 0): D1111; #299 (poisson, x near 1e-306, at 3, 7, link scale 3.4e306): R's SE Inf, rStats.js's
  3.49e306 and unchanged with x and at times 2^k: D1109's kind.
- The test: five KNOWN entries replace UNRESOLVED-plot-3 (each checked by FUZZ_SKIP_KNOWN to catch only its cases: D1549
  #33, #179 (and #264, which the D1109 entry would also take); D1551 #269; D0840 #153; D1111 #204; D1109 #299). R
  experiments: 3 (38, 39, 40).

## forecast 9.1.0: R008, R044 (D0801) and D1442 compared again

- The image rstats-oracle-amd64:4.6.2-w147b (forecast91/Dockerfile: only forecast replaced, 9.0.2 -> 9.1.0; checked
  with packageVersion). oracle/ets.R run on it (42 s) into f91/ets-9.1.0.json; c57-ets-f91.mts: at R's own estimates
  rStats.js's means, intervals and amse agree with 9.1.0's in all 16 fits to 1.4e-12 of the series' scale (co2's
  intervals; the others 2e-14 or less), air_MAdM's mean and intervals (class 3, R008), the ANA / MNA intervals
  (usacc_ANA, usacc_MNA, ukgas_ANA, R044) and the damped amse (uspop_AAdN, uspop_MAdN, usacc_AAdA, air_MAdM) among
  them. Against the 9.0.2 fixture only those fields changed (par and loglik identical in every fit, the ZZZ choices
  and AICc the same). D0801 recorded; R008 and R044 `report reply` (fixed, resolved 2026-12-21).
- fuzz1351-na-ts run on it (21 s) and the test with FUZZ_CASES_FILE: dm.test agrees in all 10 cases (D1442's KNOWN
  stale; the k = 47 case 4.9304 = rStats.js's, 9.0.2 had 4.98), f91/na-ts-dmtest-9.1.0.json (the dm.test cases).
  D1442 recorded. 9.1.0 also changes ets's message "No model able to be fitted" to "No model could be fitted." (15
  cases of ses, holt, thetaf: D1242's KNOWN regular expression matches only the old one).
- The fixtures keep 9.0.2 (no tag changed). The other forecast experiments and oracles on 9.1.0: below.

## reg-1: rlm with case weights on 4 or 5 rows (b, D1261; a for case 203)

- The 7 cases (FUZZ_SKIP_KNOWN): 46, 98, 111, 124, 201, 203, 208; every one has y and x1 near 1e-306, 1e-299, 1e-292
  or 1e300 (scaleTiny or scaleHuge), 4 or 5 rows, 3 coefficients.
- 41-rlm-case-weights.R (designed: 5 and 6 rows, integer weights, MAD and proposal 2, huber and bisquare; a weight 0;
  fractional weights) and c58-rlm-case.mts: MASS's case weights are the rows replicated (coefficients and scale to its
  acc), the MAD is the weighted median of |r| (the weight-0 design: 0.2749 weighted against 0.975 over the rows), and
  rStats.js's fits are R's in every design (to R's acc 1e-4 stopping). So the rule of the weighted scale is not the
  difference.
- 42-rlm-scaled.R (from c59-gen-rlm.mts: the 7 cases as recorded and with y, x1 and init's intercept and x2 coefficient
  times 2^k): as recorded MASS stops after one iteration in all 7 (#111 after none, its scale 0; #203 its scale Inf);
  on the rescaled data it iterates (3, 1000, 66, 33, 3 iterations) to other fits: #98 rStats.js's (x1 -2.79336, the
  same "failed to converge in 1000 steps"), #111 rStats.js's to R's acc (0.121027); #46, #201, #203 R declares
  coefficients NA as the psi weights of all rows but the heavy ones fall to 1e-14 (the fits collapse onto them).
- c60-rlm-first-step.mts: rStats.js's fit with maxit 1 has R's recorded coefficients (#46, #98, #201, to 10 digits) or
  R's psi weights (#124, #208: bisquare, whose first step rStats.js halves, D1293); #111's and #203's R coefficients
  are the weighted least-squares fit (lm with the case weights; R's scale 0 or Inf, psi weights 1). rStats.js is
  equivariant under 2^k (as is = rescaled in 6 of 7); the test's equivariance check divides by 1e-300 (inexact) and
  the degenerate fits (one or two residual df, the scale collapsing toward 0) move by more than its 1e-6.
- #203: rStats.js stopped with "'x' is singular" as recorded and converged after 3 iterations on the rows times
  2^-1005 (the same iterates at every scale): the stopping criterion's sums of x_ij psi(u) with x1 near 1e301 and a
  case weight of 1e8 overflowed to NaN, so it never stopped. Fixed (a): the criterion takes each column over a power
  of 2 (a ratio, unchanged), and weightedLeastSquares scales the weighted columns and the response by powers of 2
  (exact). The 4 rlm test files pass.
- The KNOWN is now D1261's (its text extended): scaled, case weights, and R's fit is its first step (checked as above;
  all 7 cases). Test: unresolved147 (#203 converges as at 2^-1005). R experiments: 2 (41, 42).

## reg-2: rq's rank intervals with one residual degree of freedom (b, D1552 and D1553)

- The 2 cases: summary.rq #122 (5 complete rows of y ~ x1 + g, y near 95.367 with an outlier, x1 near 1e-5; level
  0.5: rStats.js's upper bound of x1 0.4709, R's the estimate 0.2585) and #160 (a constant y on 5 rows; level 0.5:
  rStats.js "rank inversion: no feasible restricted basis at the estimate", R the estimates as both endpoints).
- 43-rq-rank-onedf.R (the item's third experiment after check1351-p3b-rqprobe4 and the fuzz record; designed: p = 2
  on 3 rows, p = 3 on 4 rows, p = 2 on 5 rows, generic values; levels 0.5, 0.8, 0.9, 0.95) and c61-rq-rank.mts:
  rStats.js's intervals are R's in every design and level (with one residual df at level 0.5 one endpoint is the
  estimate, at 0.8 and above unbounded; iid FALSE: R "non-conformable arguments", rStats.js refuses the option).
- #122 with y less 95.367431640625 and x1 times 2^17 (exact): R's x1 interval [1.972e-6, 3.593e-6] = [0.2585,
  0.4709] scaled back, rStats.js's at both scales: R's point as recorded is its inaccuracy at these units: D1552
  (r-inaccurate). The KNOWN checks each interval against R's, or, where R's is the estimate alone, that rStats.js's has
  the estimate as one endpoint.
- #160: the restricted problem at the estimate is a degenerate vertex (every row fitted exactly; the rows where x_j is
  0 stay fitted for every b), which rStats.js's path-following does not handle; a search over the q-subsets of the
  exactly fitted rows was tried and reverted (the dual of such a row is free in [0, 1], not 0 or 1). D1553
  (unsupported); the KNOWN checks R's intervals are the estimates and rStats.js's error. R experiments: 1 here (43).

## reg-4: tobit's stop after a cut-back step (a); reg-3 and the rest of reg-4 (b, D1303 and D1299)

- 36-tobit-iter.txt's last lines (batch 3) read again: at rel.tolerance 0.5 R's results at maxiter 2 and 3 have the same
  coefficients (154332.54 ...) and the log-likelihoods -92.7675 and -80.893: at maxiter 2 the coefficients are the next
  full trial from the cut-back point (survreg's documented-by-experiment exit at maxiter, already in rStats.js) with
  the cut-back point's log-likelihood; at iteration 3 that trial is evaluated and passes. So R evaluates the cut-back
  trial (-92.77, within 0.5 of the last accepted -98.74) without stopping there.
- c62-tobit-reltol.mts, the rule "a trial cut back from a worse one is taken without the convergence test" (no R run):
  rStats.js then gives R's path at maxiter 1, 2, 3 and rel.tolerance 0.5, 0.1, 0.01, 0.001 (to the 7 digits of its
  start: y of 1e8 plus small differences). But test/survreg.fixture.test.ts case 21 (rel.tolerance 0, R 6 iterations)
  took 27: its null fit (tolerance 0) has cut-back trials 1 ulp below the last point and one that repeats it exactly,
  where the old rule stops. The rule kept: skip the test only when the cut-back trial improves on the last accepted
  point (one that repeats it or is worse is tested as before). All 28 survreg / tobit test files pass (1024 tests);
  #998 then agrees to 1e-5 (coefficients) and 1e-7 (log-likelihood): a KNOWN of the offset's digits (D1110's kind).
- c63-tobit-left.mts, the other cases (#259, #287 of reg-3; #632, #886, #1041): every one has contr.sum (R's tobit
  ignores it, D1299) or toler.chol 0, 0.5 or 2 (aliasing on another scale in R, D1303) with maxiter 2 or rel.tolerance
  0.5 or 2 (the first trial passes): another parameterization or other aliased columns give another start, so the fits
  stop elsewhere; with R's settings (treatment contrasts, default toler.chol) #287 is R's fit to 3e-5 after one more
  iteration (R "Ran out of iterations"). #259 (rel.tolerance 0, toler.chol 0, four rows): R aliases gb and gc both and
  has the lower log-likelihood. One KNOWN (last in the list) for them; D1303's text extended. R experiments: 0 here
  (reg-3), 1 before for reg-4 (36).

## forecast 9.1.0: the other experiments and oracles (for the decision on the fixtures; nothing remade)

- scratch/f91/run2.sh (not committed): the 8 other experiments that load forecast and the oracles forecastSimple,
  autoArima, forecastArima, stl, options134 on 4.6.2-w147b (about 20 min; options134 stops: it reads
  /out/netmeta.json, which the run did not provide). Each experiment's test with FUZZ_CASES_FILE (scratch/f91/cmp.sh)
  and the oracle outputs against the fixtures (scratch/f91/jdiff.py):
  - unchanged: timeseries-arima, -decomp, -filter, -fcstl (and its tslm part), forecastArima.
  - timeseries-urtest: 22 new differences, all warning texts restyled in 9.1.0 (ndiffs 20: "Specified `alpha` value is
    larger than the maximum, setting `alpha = 0.1`."; nsdiffs: "Seasonality is not supported for data with frequency
    less than 1, ignoring it."; dm.test: "Variance is negative, proceeding with horizon `h = 1`. Try `varestimator =
    \"bartlett\"`."). fcutil: 1 (BoxCox.lambda's "Guerrero's method ... (`lambda`) ..."), and D0807 (meanf's missing
    value) stale: fixed in 9.1.0.
  - timeseries-expsmooth: 6 new (ets 4: a given beta/gamma with lambda or another chosen model, "ETS(A,Ad,N)" with
    loglik Inf; forecast.ets 1; ses 1: the mean 86.9039 against 86.8944), 6 known stale (D0957/D0812 a missing value
    among the first observations, D0814 a constant series, D1242's message now "No model could be fitted.", D0805
    croston's last state).
  - timeseries-fcarima: 1 (Arima with lambda "auto" and biasadj); its auto parts 4 (auto.arima) and D1246 stale.
  - timeseries-fcstl: stlm 2 (forecast.stlm's means 0.008 to 0.016 apart), 3 known stale (D1247, D0957/D0812).
  - oracles: forecastSimple (calendar's easter in q2010_2 shifted, croston, tslm's interval shape), autoArima
    (LakeHuron: another model, ARIMA(2,0,1) for (0,0,0), its trace 23 lines for 10), stl (6 nsdiffs with the OCSB test
    0 <-> 1); forecastArima the same.
  So moving the forecast fixtures to 9.1.0 is a review of about 40 new differences and 13 stale known ones (half of them
  warning texts, the rest real changes of ets's estimation and model choice, stlm, auto.arima and ocsb), beside the
  two settled here. Recommendation (judgement pending): keep 9.0.2 for 1.47.0, move in 1.47.x.

## mv-2: mjca's subset analyses (narrowed, c; a part fixed)

- The 3 cases: 513 (lambda indicator, subset of one category of each of the 4 variables: rStats.js no dimension), 566
  (Burt: rStats.js "empty active category", a row without a subset category) and 577 (adjusted: other inertias).
- 45a-help-mjca.R (the help: "Indices of subset categories", Greenacre and Pardo 2006; no more). c66-mjca-subset.mts
  (the subset matrix S = D_r^-1/2 (P_sub - r c_sub') D_c^-1/2 with the full masses, and the full analysis): #566's
  R singular values are S's squared, all 7 (J_sub; rStats.js kept J_sub - Q_sub = 3); #513's R values are the full
  analysis's (0.7489 ... = the full indicator's, 5 = J - Q; S's are 0.5551, 0.4215, 0.2534); #577's R values 0.14125,
  0.04254 fit neither (Q / (Q - 1)) (lambda - 1 / Q) of S's lambda (0.0932, 0.0423) nor of the full analysis's.
- Fixed (a, part): a row without a subset category is kept (the full masses), and a subset analysis keeps up to
  min(J_sub, J - Q) dimensions (numerically zero ones left out as before). #566 then has R's sv, inertias, column
  masses, coordinates, contributions and correlations; its row coordinates differ (R's row without a subset category
  0 in every dimension; for the others neither the barycentre of the subset categories' standard or principal
  coordinates nor u / sqrt(r) gives R's). The mjca tests pass (the wg93 subset fixture unchanged).
- Left (c), the reason rewritten with these facts. R experiments: 1 (the help).

## plot-2: clm fits under combined options (b for 19 cases: D1279, D1554; 19 left, c)

- The 38 cases (FUZZ_SKIP_KNOWN; 41 before batch 4's changes): 12 R errors "Argument eta must be a nonempty numeric
  vector", 7 "infinite or missing values in 'x'", 19 values.
- 46-clm-emmip-offset.R (designed: clm(ord ~ A + B + x) on 24 rows; every mode with offset absent, 0, 0.5; regrid of
  the linear.predictor and latent modes): R adds the offset to latent, linear.predictor, cum.prob (1.356, beyond 1) and
  exc.prob, and puts it in place of the mode's own offsets for prob (the value is the offset: 0 or 0.5) and mean.class
  (the mean less 3 plus the offset); regrid of linear.predictor back-transforms each cut's predictor and re-links
  before averaging (cloglog: mean of cloglog(plogis(eta_c))); regrid of latent: NA ("Invalid response predictions").
- 47-clm-emmip-shrink.R (from c67-gen-clm.mts; seven cases with each option left out in turn): the "eta" error goes
  only without the mode or without the x values (at, cov.reduce); in all 12 cases rStats.js's x coefficient is aliased
  (constant x, or x of 1e8 plus small differences, or near 1e-300), so no grid row is estimable at those x values:
  D1554 (r-fails), KNOWN with the alias checked. The "inf" error is clm's own fit (conv.check's eigen; the probe
  stopped there at #24, an unguarded call), all 7 cases with x near 1e300: D1279 (r-fails), KNOWN.
- c68-clm-values.mts (the 19 left): offsets with modes (R's rules above against rStats.js, which leaves the offset out
  of the probability modes), D1549's rule with regrid (#147: R = rStats.js's mean times e^-1), rows that rStats.js
  judges not estimable (an aliased x) where R gives values (#26, #57, #69, #157, #241), and rescale or regrid of latent
  on top. Not separated case by case: left (c), the reason rewritten. R experiments: 2 (46, 47).

## reg-6: geeglm with x1 times 2^-20 and a degenerate axis (b: D1270, D0104, D1262, D1268)

- The 11 cases (521, 534, 539, 563, 594 summary/vcov of three clusters of two rows; 614, 668, 722 binomial with an
  outlier; 674, 700 Poisson with a response near 1e8; 718 QIC). 44-gee-pow2.R (from c64-gen-gee.mts; each case as
  recorded and with x1 times 2^20, the axis undone exactly; the first run was stopped by hand after 12 minutes at #614
  times 2^20, a separated binomial fit, and run again without it): geepack is not equivariant on most (#563's naive
  variance of the intercept 0.8177 as recorded, 1.6e-15 rescaled; #594 8.7e-11 and 4.1e-6; #718's QIC 276.1 and
  159.5), and on #668, #674, #700, #722 its results do not change with the units but are degenerate.
- c65-gee-pow2.mts: rStats.js is equivariant on all 11. Its fits are of four degenerate kinds, all known: alpha at
  its bound -0.99 where R's is -1 (#521, #534, #539, #563, #594: D1270; there R's covariances are rounding noise of a
  singular working correlation), separated binomial data (#614, #668, #722: rStats.js's D0104 warning; R's
  coefficients near 1e14 in #668), no convergence in 200 iterations (#718, D1262), and a Poisson response near 1e8
  where R's starting glm does not converge and its Wald test reports df 0 (#674, #700; D1268's kind).
- The KNOWN checks the kind on rStats.js's fit (alpha at +-0.99, the separation or maxit warning, or R's warning with
  the offset axis) besides the equivariance; D1270's text extended. R experiments: 1 (44, run twice).

## Where batch 4 stopped (2026-12-21)

- Settled: plot-3 (b: D1549, D1550, D1551; D0840, D1111, D1109's kind; a test fix for the separation warning), reg-1
  (b: D1261; a: rlm's criterion and weighted least squares over powers of 2), reg-2 (b: D1552, D1553), reg-3 (b:
  D1303, D1299), reg-4 (a: survreg's cut-back trial; the rest b with reg-3), reg-6 (b: D1270, D0104, D1262, D1268),
  forecast 9.1.0 (D0801 and D1442 agree; R008, R044 fixed).
- Narrowed, still UNRESOLVED: mv-2 (a part fixed: the Burt subset's sv, inertias and column results; its row
  coordinates, the indicator subset (R's values those of the full analysis) and the adjusted subset inertias not
  found), plot-2 (19 of its 38 cases: D1279 and D1554 took the other 19).
- New differences: D1549 (r-bug, suspected), D1550 (design-choice), D1551 (note), D1552 (r-inaccurate), D1553
  (unsupported), D1554 (r-fails). Texts extended: D0801, D1442, D1261, D1270, D1279 (evidence), D1303.
- No new or changed warning or error text in rStats.js. One error no longer raised: mjca's "empty active category"
  for a row without a category of the subset (subsetcat). forecast 9.1.0's restyled texts (not rStats.js's): see the
  forecast section.

## The whole suite (Node 24, batch 4, at 5aa27c2d3)

- 1161 files (1 skipped), 13639 tests (36 skipped), 629 s: all pass (experiments/w147/w3/suite-batch4.log). tsc
  --noEmit clean; differences check ok (1554 entries, 79 reports). No TSDoc changed (r-index and api-ja-extract not
  run: nothing for them).
