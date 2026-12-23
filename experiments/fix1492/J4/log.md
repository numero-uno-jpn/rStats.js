# Block J4 (robust.md, cat.md, htest3.md of experiments/review3/), in order of time

Tests: test/fix1492-review-robust.test.ts, test/fix1492-review-cat.test.ts, test/fix1492-review-roc.test.ts.
R: 01 to 05 (.R, .txt). Simulation: 06-venkatraman-size (.mts, .txt).

## robust (all confirmed first)
- R1, R9 fixed (nls.ts): the profile's tolerances are relative to the residual sum of squares, the rounding noise of the
  data and the standard errors. A near-exact fit whose interval was 1216 times too wide was found on the way; fixed.
- R2 fixed (rq.ts): rqAnova leaves the intercept (or the constant column) out, wherever it is.
- R3 fixed: where ties stop the path, T(b) is defined as minus the slope of the profile of the check loss; the steps are
  found on a response with ties broken by a millionth. 4000 of 4000 endpoints agree with a brute-force profile.
- R4 fixed: newoffset is required for new data when the fit's offset was an array other than 0.
- R5 fixed. R first (02, 03): MASS counts the rows of weight 0 with "inv" (s 0.2116, SE 0.0340), but not with "case".
  Not copied: an infinite variance carries no information.
- R6 fixed. R first (02): geepack's anova(fit) uses san.se in every row, anova(a, b) the fit's own covariance.
  rStats.js mixed the two in one table; now the fit's covariance in every row.
- R7, R11 fixed (nls.ts, selfStart): starts of falling and of negative curves.
- R8 fixed: separation is judged for cloglog on the scale exp(eta), capped at eta = 40. The first version, without the
  cap, warned in a fit of D0090 whose known entry then went stale.
- R10 fixed: derivatives of the order of the spline or more are 0.
- R12 fixed: "fn" goes to the simplex when its Gram matrix turns singular.

## cat
- C1, C6 fixed (clmm.ts): random-effect columns more than 8 half-ranges from 0 are centred (only with an intercept in the
  term) and columns of size below 1 or above 256 scaled, for the search only; tau, covariance, gradient, modes and their
  variances are mapped back. Fits that need neither keep their path. Code 1 is in `warnings`.
- C2 fixed: distinct names (g2, g2.1, as make.unique) with a warning, and columns taken by position, in polr, clm, clmm,
  multinom, betareg, rlm, rq. The first version broke clmAnova type III (term columns are found by name); fixed.
- C3 fixed: the intercept is assumed, as clm, polr and R (04).
- C4 fixed (clmCore.ts, clm.ts): scale columns far from 0 centred; the offset enters as a column with coefficient
  exp(-kappa). A test with an offset first compared two origins; that model does depend on the origin, so the test
  compares with the likelihood written out.
- C5 fixed: polr's profile in the units of the columns.
- C7 fixed: -3 only when the thresholds are out of order at 0 and at a row. A first version tested the rows alone: it
  gave -3 where R gives 0 (17 cases of fuzz1351-regression-ordinal-clm, #2331 of check1351Fixes-p3b); changed.
- C8 fixed: "does not exist" only when the coefficients are still growing.
- C9 OPEN, for a decision: left as it is. D0744 says rows, and test/multinomEdge.test.ts:177 (weights near 1e-200)
  contradicts n = the sum of the weights.
- C10, C11 fixed.

## htest3
- 1 fixed (rocVenkatraman.ts): cuts between the distinct values only, straight lines between them, one draw per block.
  Equal to the former values without ties, random stream included. Size and power in 06.
- 2 fixed: i / 10. Same pattern searched in src/htest: only smoothRoc's `k * by`, evaluation points of a fitted curve that
  are not compared with points of the data; left.
- 3 to 8 fixed. 9 left: documented as epiR's rule.

## Existing tests changed (each for a result that the task asks to change; no expected value or tolerance edited)
- test/rocTest.test.ts: statistic and p of tied Venkatraman cases are left out (pROC's row-order values); random stream,
  method and the untied cases are still compared. The knownDifference D1523 was of a tied case only: removed as unused.
- test/fuzz1351-tests-roc.test.ts, fuzz1351-tests-Croc.test.ts, fuzz1351-regression-robust.test.ts,
  helpers/fuzzRealdata.ts: known entries, last in their lists where an earlier one could go stale.
- test/rocCi.test.ts: R's seq(0, 1, 0.1) is given instead of relying on the default.
- test/check1351Fixes-mclmm.test.ts:61 (case 60, code 1) expected no warnings at all. The task asks for the warning, so the
  test now leaves out the message of code 1 and still expects no other. To be confirmed by the coordinator.

## Seen outside the block, not touched
- src/models/emmOrdinal.ts (157, 163-165 clmm; 195, 207 polr): columns by `names.indexOf(name)`. With a factor level and a
  variable of one name (now g2 and g2.1) polr's index is -1 and reads the intercept: wrong means without a word. They were
  wrong before too (the first column twice). Use positions: `ms.xKeep` (clmm), `m.columns` (polr).
- src/models/lmerHypotheses.ts:380 and mixedPredict.ts:352: columns by name, the fault of C2 in lmer and glmer.
- lmer/glmer random slopes far from 0 (the fault of C1): not checked.
- spec/rstats-cs/functions/numerics/nlminb.json named the removed test/zz-d.test.ts, so that spec:validate failed at the
  base commit; regenerated. Regenerating also changes about 60 contracts of other blocks: not included.
- test/specLocales.test.ts: "stale emmeans jointTests:options:help". The English help of jointTests was changed by another block and its locale entry not synchronised (it shows once the UI manifest is regenerated, which is not tracked). Not of this block; needs `locales.mjs --sync` and translations.
