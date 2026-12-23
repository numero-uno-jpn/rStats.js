# J10: M6 of J3, coxme and glmnet, meta-analysis, joined names, weights "" (third reading of 1.49.2)

Own scripts of the reviewers (r3/coxmeglmnet, r3/metaan) were run again on a bundle of the base commit first.

## M6 (glmer, Gamma with the inverse link)
- fixed: where the first penalised IRLS fails at the default start, theta 1, 1/8 and 1/64 on the diagonals are tried, whatever the covariates' units.
- Case 27 of test/glmer.test.ts: an independent evaluation of the Laplace criterion (golden section per group, 01-glmer-gamma-maximum.mjs) gives 366.817776 at the fit, and the best of 25 Nelder-Mead searches on it is the same point (0.11247, 0.28245, -0.04801). Registered as a known difference in the test (the fixture is not changed).
- 360 random fits (Gamma inverse and identity, inverse.gaussian 1/mu^2): 327 the same to the bit, 33 errors before, 31 of them now fits, none below the fit from 4 other starts.
- open: 2 of 120 Gamma inverse sets, and the data of test/fixes135.test.ts (BUG-mixed-1, kept as it is), fail at every theta, 0 included: the first joint step from the family's starting means leaves the range. Another start of the fixed effects would be needed; not decided, so lme4's error stays.
