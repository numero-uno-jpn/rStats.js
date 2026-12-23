# Block C3: mixed models and causal (1.49.2), log in order of time

1. New tests of the starts (test/fix1492-mixed-starts.test.ts) run against the unfixed source: all 6 failed
   (M1 deviance 53.319, nested 37.196, 5-row ML 27.160, F1 logLik -129.31, M2 theta 0, F3 "PIRLS ... NaN").
2. lmer: further starts (rescaled columns: theta = 1 of the data and 8; boundary: 32 and the terms exchanged).
3. glmer, first try: further start theta' = 1 only. F1 still failed at s = 0.1: d0 from theta' = [1,0,1] falls to 0 while
   theta' = [0.5,0,0.5], [2,0,2] reach the optimum (user starts tried one by one). Starts theta' = 1, 1/2, 2.
4. First full run of lmer/glmer/mixed/rma files after the change: 5 failures, each looked at:
   - glmer.test case 27 (Gamma inverse, expected PIRLS error) then fitted: the smaller initial start is now tried only
     for rescaled columns, as before for theta' = 1.
   - glmerEdgeNumeric G21 (scale error expected) and fuzz1351-mixed-post (separated data, fixef 3895): no further
     starts where the criterion cannot resolve theta, and a candidate on the boundary of the means is not taken.
   - mixedBootSemi148 (semiparametric row of weight 0 stays NaN): the stand-in value only for parametric bootstraps.
   - fuzz1351-mixed-new: the known difference D1106 no longer differs. The bootstrap refit now reaches lme4's lower
     -2 log L: it had been a local minimum, not an inaccuracy of lme4. The stale entry NEAR_EXACT was removed from
     test/helpers/fuzzMixedNew.ts (stricter, not looser). D1106 in differences/ should be withdrawn (for the merge).
5. Before/after on random data (lmer 720 fits in 6 forms, scales 1, 100, 0.01; glmer 180 fits): lmer bit-identical in
   all, glmer 179 identical and 1 lower deviance, none worse, no new error. Cost: about 2 times for lmer and 2.5 to 3
   times for glmer on these small random-slope fits.

## Items
- mixed-1 M1 (lmer start), F1 (glmer unit), M2 (glmer boundary), F2 lmer nested, F3 weight 0 identity: fixed.
- mixed-2 F2 (lmerAnova ML refit local minimum): fixed by the boundary start of lmer.
- mixed-2 #1 (simulateGlmer weights) and #6 (bootstrap with a weight-0 row): fixed.
- glmer F2 low (x||g, Gamma inverse) and the inverse.gaussian/identity second basin: not reproduced from data here;
  local minima inside the region remain possible (D0543).
6. test/fix1492-mixed-simulate.test.ts run against the unfixed simulate and boot sources: 3 failed (sd 9.8 and 10.0
   times the model's, 5 failures of 5).
7. Causal tests (test/fix1492-causal-review.test.ts) against the unfixed source: all 8 failed.
8. trimWeights with a count and NaN: first an error, but fuzz1351 case trim#1186 holds R's value. R (01-trim-simslopes)
   leaves NaN out of the order and counts positions on the length with NaN: that is done now.
9. simSlopes: R's sim_slopes holds numeric covariates at their means and factors at the reference level (01). Weighted
   fits (02): R's centre of a covariate could not be reproduced (4.30851 where the weighted mean gives 4.30835; 2 tries,
   left): rStats.js uses the weighted mean.

## Causal items
- C1, C2 offset, C3 boot: fixed by block A. C4 monteCarlo logistic, C5 interaction (and X:M), boolean moderator,
  simSlopes covariates (C4/S1), S2 weighted moderator values, weights of extreme unit (C6), trimWeights NaN (C7),
  intercept: false (C8), negative weights (C9), tableOneSmd NaN group: fixed.
- Not changed: sobelTest and mediationMonteCarlo use the main coefficient as their documented product of coefficients;
  moderation's modrange includes rows of weight 0 (S1 suspected, low).
10. confintLmer at correlation -1: test failed (.sig02 upper 0.4648), passes with the start at ±0.99.
11. Type II of x:z (mixed-2 F3): a test expecting F = t^2 was written, then R was asked (03-type2-numeric): lmerTest
    gives 0.35818 / 32.99806 and 3.25143 / 91.24522, the same as rStats.js. Not a fault (follows lmerTest); test removed.
12. test/fix1492-mixed-follow.test.ts against the unfixed source: the other 5 failed (df 11.4 for 11.35, LRT -Inf,
    "object 'I(x^2)' not found", 'factor(g)', lmerStep rows). First lmerStep fix kept 46 rows: lmer keeps naAction out
    of the fit's options, so it is read from the fit.
13. F5 (lmerStep offset string): already right in this branch (formula "... + offset(z) + ..."), from block A.

## Mixed follow-up items
- mixed-2 F1 (profile at ±1), F2, F4, #1, #2, #3, #4, #6: fixed. F3: not a fault. F5: already fixed (block A).
- OPEN mixed-2 #5 (intercept limits NaN, 85 s, on a singular (x|g) fit): possibly fixed by 10, not checked (the data
  file d.mjs of the report is not in the folder).
- OPEN mixed-2 #7 and models1 M6 (extreme units 1e±155..1e±200): ranova fixed (item 3) and Satterthwaite df (item 2);
  still wrong, seen in a probe: lsMeans SE NaN at y*1e±160..200 and Inf at x*1e-200 (through emmeans, emmGrid's
  covariance), Kenward-Roger (NaN SE / "matrix contains NaN" / NaN F at x or y*1e±200: kenwardRoger needs the response
  and X scaled as satterthwaiteAt has), glmerAnova at x*1e±200 (not probed: rxtrx overflows, from reading).
- OPEN mixed-1 M4 low (factor level only in weight-0 rows: "not positive definite"), M3 suspected low (noise 1e-6):
  not looked at.
14. Last run: fuzz1351-emmeans-krprep failed (KR df): the ML refit of a 6-row crossed fit took a further start to
    theta (506, 9485), deviance 7.52 for 8.02 (confirmed by a dense likelihood), but a plateau with sigma -> 0. Further
    starts of lmer ending with |theta'| > 100 are now not taken. With that, D1106's case is as before this block, so
    test/helpers/fuzzMixedNew.ts is restored (item 4's removal and the note on withdrawing D1106 are void).
15. Final: typecheck and spec:validate pass; after item 14: lmer/mixed/ranova/fix1492/emmixed/glmerAnova 685 tests (the one failure was the restored entry, then 2 of 2), emm/lsMeans/rma/kenward 1393 of 1393; causal files 132 of 132.
