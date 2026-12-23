# J10: M6 of J3, coxme and glmnet, meta-analysis, joined names, weights "" (third reading of 1.49.2)

Own scripts of the reviewers (r3/coxmeglmnet, r3/metaan) were run again on a bundle of the base commit first.

## M6 (glmer, Gamma with the inverse link)
- fixed: where the first penalised IRLS fails at the default start, theta 1, 1/8 and 1/64 on the diagonals are tried, whatever the covariates' units.
- Case 27 of test/glmer.test.ts: an independent evaluation of the Laplace criterion (golden section per group, 01-glmer-gamma-maximum.mjs) gives 366.817776 at the fit, and the best of 25 Nelder-Mead searches on it is the same point (0.11247, 0.28245, -0.04801). Registered as a known difference in the test (the fixture is not changed).
- 360 random fits (Gamma inverse and identity, inverse.gaussian 1/mu^2): 327 the same to the bit, 33 errors before, 31 of them now fits, none below the fit from 4 other starts.
- open: 2 of 120 Gamma inverse sets, and the data of test/fixes135.test.ts (BUG-mixed-1, kept as it is), fail at every theta, 0 included: the first joint step from the family's starting means leaves the range. Another start of the fixed effects would be needed; not decided, so lme4's error stays.

## coxme and glmnet (review3/coxmeglmnet.md)
- CG1, CG2 fixed: the random slopes are fitted centred (where the term has an intercept) and divided by a power of 2, as clmm's; the helpers moved from clmm.ts to mixedBasis.ts (clmm the same to the bit: only a move). Not for terms with fixed variances, nor for columns near 0 of sizes 1 to 256: those fits are the same to the bit. 20 data sets each (cg1.mjs), below the best known IPL / not converged / ms before -> after: (x | g) x 1e4 6/11/519 -> 0/0/7; (1 + x | g) x 1e4 19/19/7298 -> 0/0/49, x 1e-3 9/4/1266 -> 0/0/53, years 20/19/6007 -> 0/0/55; unscaled x 20 of 20 the same to the bit and the same time.
- The sparse approximation (50 groups or more) stays defined on the coefficients of the data's columns, as R's.
- CG3 (aov with Error, a covariate with a large origin): see below.
- CG4 fixed: R's nulldev is the intercept model's for gaussian, binomial and poisson (02-coxme-glmnet.txt). CG5 fixed. CG8 fixed (the sd counts the folds with weight). CG10 fixed: R gives the first class at 0.5; also in the class error of cvGlmnet.
- CG6: the text only, the code reads R's form.
- CG7 fixed (levels are joined by NUL inside the fit).
- CG11 fixed: constant and dependent covariates are named; x + f - 1 is the model of x + f, as R (04-order-names.txt).
- CG12 fixed: the test does not depend on the order, as R.
- seen, not changed: coxph("... ~ x + f - 1") gives fu, fv and fw = NaN; R gives f3v, f3w (04). The same model, another coding.

## weights ""
- fixed in survFrame (coxph, survreg, coxme).
