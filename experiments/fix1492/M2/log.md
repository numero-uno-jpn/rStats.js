# Block M2 (K2, K5, K6, K14): log, in order of time

- K2 rq: the walk's tolerances in double precision took real descents for rounding (and rounding for descents) where
  columns are nearly parallel. Added rqPolish.ts: the subgradient condition at the walk's vertex and, where it fails,
  a simplex in double-double (long steps, then Bland); the walk's vertex is kept unless the loss found is smaller.
  Before: on 1500 random sets the loss was above the minimum in 630 (x+2000), 423 (+45000), 282 (+2.46e6), 4 (x1e-6),
  2 (x1e6). After: 0 in each (rq-compare.mjs). +2.46e6 with x * z: walk threw "full-rank initial basis" (7 sets): the
  search then starts from least squares. fixed.
- K2, left: rqSummary se "rank" on data with ties still moves with the origin in some sets (31 of 300 at +2.46e6 after,
  errors "no feasible restricted basis" 12 at +2.46e6, 4 at +45000, before: errors from +100 on); on data without ties
  it is invariant (rq-moved.mjs). open (finding S2 and the far-origin error on tied data).
- K5 survfitCoxph: risk scores exp(lp) around the columns' means overflow when a product column moves all lp by
  thousands. A reference per stratum, only where |lp| > 30. fixed.
- K5 repro "survfit newdata": its 12 rows are separated (the fit does not converge at the origin: coefficients -19, -116);
  at +45000 coxph drops the product as singular or diverges (-377700), so no prediction step can give the origin's curve.
  R stops there. Not changed: the fit of coxph. The repro line stays WRONG (NaN now, curves of 1 before).
- K5 predictCrr: the baseline increments at z = 0 underflow. Their logarithms kept (field logBfitj) where an increment
  is outside 1e-290..1e290. fixed.
- K5 clmPredict, fitted values, emmeans, clmSlice, condH of a clm with a scale covariate far from 0: computed in the
  centred coordinates of the fit where |kappa| > 30 or a centre > 1000 units. First version failed: 0 * exp(-kappa)
  of an absent offset was NaN. fixed.
- K14 clmConvergence: solve() of the covariance in raw units. Where it fails (or the scale covariate is far), the
  eigenvalues come from a root of the Hessian in centred and scaled columns (one-sided Jacobi). clmScaleTest at +2.46e6:
  0 * Infinity made zeta NaN and the thresholds "invalid". fixed. At a far SCALE covariate the R parameters themselves
  (thresholds at X = 0) are outside the range of a double: coefficients 0, their standard errors 0, eigenvalues NaN.
- repro.mjs K14 compared two objects (always WRONG): now compares the standard error of the location coefficient.
- K6 wilcoxTest, wilcoxTOST, ansariTest: a default tolerance of a millionth of the range where the range is below 0.1.
  Ordinary data (sd >= 0.3): same bits in 4280 calls. STOPPED: existing tests expect R's result on small data
  (test/wilcox.test.ts, test/fuzz1351-tests-toster.test.ts), which is the fault itself. Not in the tree; the change and
  its test are in K6.patch. open, for a decision.
- Siblings checked with x+45000 in an interaction (siblings.mjs): polr, multinom, betareg, coxme, glmer (+2000),
  emmeans polr predictions agree. Left, faults of the FIT rather than of what follows: survreg x * z drops the product at
  +45000 (NaN coefficients and predictions), clmm fit moves by 3 % at +45000, glmer does not converge at +45000 (K15).
  clm with a scale covariate at +100 (not centred: middle < 8 half-ranges): "Hessian is numerically singular", NaN
  standard errors, before and after.
  Contradicted (K6.patch applied): test/wilcox.test.ts "matches R" (data 1e-200; two values 1.07, 1.01 with range 0.06),
  test/fuzz1351-tests-toster.test.ts (10 cases of wilcox_TOST whose limits or estimate differ from R's by about 1e-5).
  A change-over below 0.01 would keep the 0.06 cases; the 1e-200 cases contradict any fix.

## Afterwards (main session)
K6 applied: the owner had agreed to the repair with values that differ from R. With `tolRoot: 1e-4` said aloud all cases of test/wilcox.test.ts match R as before, and the 10 cases of wilcox_TOST too, so the finer default is the only difference.
