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
