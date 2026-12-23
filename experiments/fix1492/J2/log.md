# Block J2 (survival, meta-analysis, free1way): the third reading of 1.49.2

In order of work.

- S1 survreg/tobit pivots: fixed. First version (own-diagonal pivots for every tolerance, plus exact-alias search) broke
  three tests: (a) toler.chol set by the caller (fixture case 23: R's path needs R's rule, the largest diagonal entry;
  tobit fuzz toler.chol 0.5), (b) two residuals.survreg fuzz cases with 3 rows and 3 coefficients ("Ran out of
  iterations" where R ends silently by dropping log(scale)). Final rule: own diagonal at tolerances up to the default
  1e-10; R's rule for a looser tolerance and for a saturated design. Exactly aliased columns are found on the design by
  Gram-Schmidt. coxph, coxZph and clogit were checked for the same unit dependence (units 1e-8 to 1e8): invariant.
- S2 seRmean of a robust curve: the claim is right (jackknife, weight factor), but OPEN: R gives the Greenwood-type
  se(rmean) there too and existing tests compare with R (survival2.fixture, survfitCoxph IPW, fuzz135-survival,
  fuzz1351-tests-surv, debug144 S9). The finished fix and its tests are s2-robust-rmean.patch (jackknife agrees to 1e-6).
- S3 survregPredict of new rows with an aliased column: NOT CHANGED. R gives NA there (fuzz135-survival
  predict.survreg#1750); the fix was made and taken back.
- S4 ctype 2 with an event of weight 0: not a fault. R gives the same numbers (s4.R, s4.txt).
- S5 NaN/null cluster label in survreg: fixed (row left out).
- S6 crr without convergence: NOT CHANGED. cmprsk gives no warning and existing tests compare the warnings with R
  (competingRisks.fixture #14, 15, 25, 26; fuzz1351-tests-Csurv). `converged: false` reports it. Tried and taken back.
- S7 coxph with id, collapse: fixed.
- S8 survregResiduals deviance weighted: not a fault (R multiplies by w too: s8.R, s8.txt).
- M1 predictRmaMv with CR2: fixed. M2 pWeightedChisq: fixed (series only where converged, else the integral; agrees
  with Simpson's rule for 50 to 3000 weights). M3: fixed (the first try failed: an infinite Newton step passed the
  convergence test). M4, M5, M7: fixed. M6: fixed before. M8: left (no cheap sure remedy). M9: fixed (second search
  in centred and scaled moderators, taken only where higher; 12 random sets: up to 0.023 se before, 1.2e-4 after).
  M10: left (the refit callback decides; documented in the TSDoc). M11: fixed (R's pairwise gives NA: m11.R, m11.txt).
- H1 free1way permutation statistic with mu != 0: OPEN as a patch. The claim is right. h1-fix.patch: covariance =
  profile information at mu times N/(N-1) per block (Rao's statistic times (N-1)/N), no exact/Monte Carlo p-value at
  mu != 0 (warning). Simulation h1-simulation.mts/.txt: size 0.041 to 0.060 at 5 %, coverage 0.93 to 0.96 (four links);
  mu = 0 unchanged. Not applied because two existing tests contradict it: fix1492-htest-confint "cloglog, permutation:
  the statistic levels off at 2.47, so there is no upper limit" (that is the fault itself: the interval becomes
  [-0.039, 2.414]) and fuzz1351-tests-htestA2fw (the new warning; it needs a known-difference entry).
  h1-existing-tests.patch holds the proposed edits of both; with both patches all 22 free1way test files passed (before
  H3 to H8 were made. The patches were cut again after all the other commits and apply cleanly (git apply --check);
  with both, the 23 free1way test files pass. The new tests are then in test/fix1492-review-htest-h1.test.ts (S2:
  test/fix1492-review-surv-s2.test.ts).
- H2: not touched (the owner's decision). H3, H4, H5, H6, H7, H8: fixed.
- The same fault as M7 (a difference of two lgammas at large arguments) is in src/descriptive/qcc.ts c4 (subgroup size;
  relative error 1e-8 at 1e8): not changed.
- Nothing found in the files of the other agent.
- Tests at the end: 560 test files (those that name a changed function): 10144 passed, 36 skipped, 3 failed: one was a
  TSDoc line of metaSubgroup (taken out, specLocales passes), two are test/fuzzCoverage.test.ts on metagen's factor
  groups, which fail the same way with the src of the base commit 9c4d1c390 (not from this block).

Decided 2026-12-23 (owner's standing rule: faults of R are not imitated): H1 and S2 are applied. S2 leaves five
comparisons with R (debug144 S9, fuzz135-survival, fuzz1351-tests-surv, survfitCoxph IPW, survival2.fixture) to be
registered as known differences of seRmean only: block J6.
