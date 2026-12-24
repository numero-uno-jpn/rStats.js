# Block R7: clmConfint, r26 M2, M3, M4 and M8 (base dda5c5c30)

- M3 fixed, cause in categoryTerms (clmCore): where an end of a category lies beyond +-709, f'/f of cloglog and loglog is Infinity and f is 0; the product was NaN, so the Hessian was, and steadyNewton stopped there (status 2)
  with the scale of the group on its way to 0. f' is 0 there now. n = 290 (seed 600010): gb NaN -> 1.202279, sca.gb NaN -> -Infinity.
  With the way free, searches that had stopped with NaN showed two false ends, repaired too:
  - a start with a value of 1e34 counted as converged, as no step changes such a value in its doubles; it made "jumps" of nothing (seeds 9100007, 9100040, 9100051 of gen2.mjs). The rise must be below 1e-3 now.
  - a slope whose statistic levels off like 1 / b was doubled until 1e15, where the rounding makes a limit (seed 7300039: -2459 for -Infinity). A rise that is below 1e-4 z and halves with each doubling, three times, has levelled off.
- M2 fixed: where each group has a scale of its own, a scale coefficient is followed until the scales are a factor of e^18 apart (the FAR that the search had already). The statistic found is an upper bound, so one below the level there gives Infinity;
  further out rounding gave the finite limits. 372.6, 67.2 and 63.1 are Infinity, in any row order.
  Tried first and wrong: the same distance for every scale part (30, then 18). With a covariate of many values right limits lie further out (seeds 13000133, 13000178, 13000092: -9.09, -9.78, -21.5 became -Infinity). There the old rule holds.
- M4 fixed. One start (estimates times b / estimate) repairs seed 4200614 (-4.405 -> -5.21759), not 800832; tried 1, 1.5, 2, 3 ... 32 times the estimates: 1, sqrt(r), r and 2 r (r = b / estimate) find the maxima of both. 800832: gb 15.71 -> 57.70966.
  The review's 94 and 185 for this set are of other parameters (its index was one too low): x 94.216 was right before, and is the same now.
- M8 not a fault of the limit given: the "right" -0.113 is wrong. At gb = -0.0799 the point thresholds 2 (-0.0399453, 0.866768, 1.624743), x (1.2e-9, -2.63967, -2.77448), sca.gb -27.357 has -logLik 15.58 by the review's own
  likelihood; the fit has 16.24. So the profile falls below the level again beyond -0.113, and clm's fit is not the highest maximum. NaN with the warning stays for the given order of the rows; the reversed order gives 1.1616 (before: NaN). Open, small samples only.
- Time, limits of ordinary fits: location 12.7 -> 12.1 ms, scale logit 49.8 -> 45.9, cauchit n = 40 36.7 -> 38.2; the slowest sets 9.4 -> 7.2 s, 5.7 -> 0.1 s. Sets that ended early with NaN and have a limit now take up to 6 s. Halved steps of steadyNewton are evaluated without derivatives, and the value alone without the terms of the derivatives.

## Comparison with the version before (new.mjs), cmp.mjs; every difference judged by refits with the coefficient held
- Final code: 6267 fits, 21364 limits (seeds 16100000 to 16600000), five links, location, nominal, scale, both, n 12 to 300: 47 differ. 28 NaN are infinite now, 4 NaN are a jump at 0, 11 NaN have the statistic 3.8415 now;
  2 NaN and 1 limit (16200126, -3.1557 -> -3.2952) belong to a group whose scale runs to 0, where refits have no digits: the statistic of the limiting model (lim.mjs) is 3.84146 at all three;
  1 cauchit limit (16500954, -14.577 -> -36.561): a higher maximum exists at -36.5 with 3.837. None that was right became wrong. NaN 66 -> 21.
- Code before the last two changes (the sets that differed give the same with the final code where the scale is that of groups): 9343 fits more, NaN 257 -> 57, none that was right became wrong with groups; with a scale covariate of many values see M2.
- Final code, scale covariate of many values (gen2.mjs): 133 fits, 12 differ, 10 with 3.83 to 3.85 by judge.mjs, 1 a jump at 0, 1 infinite.
- Refits by BFGS (stat of prof.mjs) lose their way where a scale is e^-9 and less; judge.mjs, which follows from the estimate, not before about e^-30.
- Rows shuffled, x times 1e4 (inv.mjs, code before the last change): 490 sets, 4416 comparisons, 0 different, 2 NaN on one side (loglog and cloglog, n 23 and 33).
- Group that lacks a category, scale model, n 50 to 100: NaN 38 -> 0 loglog (50 fits), 32 -> 1 cloglog (50 fits; 0 with the final code in 57). ms per fit: cloglog 403 -> 399, loglog 331 -> 362, probit 817 -> 530.

## Left
- M8's row order; the lower limit of gb of seed 4300244 (NaN with the warning, as before); NaN for some limits of scale covariates of many values, n about 20, as before.
- clm can return a lower maximum in such samples (known since R2).
