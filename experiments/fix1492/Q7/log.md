# Block Q7 (S1 to S7 of experiments/review4/round2/survmixed.md): log, in order of time

The scripts use the bundles of the source before (new.mjs) and after (cur.mjs) and helpers of experiments/review4/round2/survmixed (rv.mjs = its h.mjs).

- S1: confirmed for lm, aov, glm, manova, lmer, glmer, coxph, clm, clmm, polr (emmeans-alias.mjs: NaN in every set for f + year + I(year^2) + age + birth and for f * (year + I(year^2)) + I((year - 3)^2)). Cause as reported: the null vector from X'X.
  - The null vector now comes from the orthogonal basis (designBasis.ts) where the columns are nearly collinear or one is far from 0. Where the aliased column is a combination of the others to rounding, a linear function is judged in that basis: its distance from the relation beside the spread of the aliased column. Columns that a fit drops though they are no exact combination (x^2 of a narrow date) keep R's rule (1e-8 of the product).
  - The first version looked only at the near collinearity of the kept columns: x2 = x - 1.7e9 with the model keeping x2 was still judged by the values of x (5 of 1.7e9: a grid that breaks the relation was taken as estimable). Now a covariate far from 0 counts too. emmeans-alias-far.mjs: 98 of 98 kinds right (before 81, 1.49.1 72).
  - manova: (X'X)^-1 of such a design from the basis too. survreg, tobit: emmeans does not support them. coxme: an aliased column is an error (as before). The library has no gls.
  - fixed.
- S2: the fixed effects of coxme are fitted in the basis coxph uses (stratumBasis: centred within the strata), under the same condition (a covariate far from 0 and less than 1 % of a column outside the earlier ones). (year + I(year^2)) * f + (1 | g) at 2010: 62 ms (did not end), at 45000 35 ms; log likelihoods, coefficients of the highest terms, contrasts and SEs equal those at 0. ce.mjs: 25 sets with random slopes, 30 with (x + I(x^2)) * f, 10 with 50 or 55 groups (sparse), at 7 origins and units: tolerance 1e-5, one difference (3e-5, 40 rows at 45000).
  - An exact alias is recognised before the fit (one of 6 sets was fitted, wrongly, before). year^3 at 45000 +-3 is still "a linear combination of the others": what is left of it is rounding. fixed.
- S3: beta, R_X'R_X and the covariance in the basis of the fit are kept (glmerInternals.fixedBasis); emmeans, glmerAnova and glmerPredict's standard errors use them. g6.mjs: at 20000 +-15 all equal the values at 0 to 7 digits (before SE 0.18199 for 0.18213, F 6.3119 for 6.2935). Farther away x^2 is dropped with the message, as lme4. fixed.
- S4: starts in the unit of the columns' basis, 6 patterns by term, were tried on the four sets that differ by unit (334, 593, 850, 877 of lm1s.mjs) and 1080. Diagonal starts of 0.01 to 30 per term never reach the lower minimum of 334 (12 rows, 10 parameters); starts with one term at 100 and its columns correlated by 1 or -1 do.
  - With n < 2 (fixed effects + theta) the minimisation on the bases (the same for every unit and origin) takes three more starts per term. 334: 15.9476 in every unit (before 27.4314 but for 1000 x). lmer-small.mjs, 467 other sets of 12 to 24 rows: same bits but for one, which failed before; about twice the time (60 to 110 ms a fit).
  - Open: 593, 850, 877, 1080. There the infimum is not at a finite theta: the criterion falls to a finite limit as theta goes to infinity and sigma to 0 (1080: 22.38853; own brute force). The result is, by the unit, the finite minimum above it, a point on the way to the limit, or "did not converge". Which of the three is right needs a decision (an error as for a deviance without bound?).
- S5: the minimum over the slope's standard deviation is at 0, where the log scale has no end: the point did not converge and counted as no value. The minimisation is now repeated with that standard deviation at 0. Upper limit 0.33290; an ML refit with the slope held there: deviance + 3.841459. The limits that existed keep their bits (5 sets at 0 and + 20). fixed.
- S6: in a fit in the basis the step is compared with the coefficients of the basis as well, and a column left without information though it is no alias is named. sep.mjs: no silent fit left (250 separated sets at 0, 60, 2000, 45000). coxph-warnings.mjs, 11997 fits of data not separated: no other warning, same bits.
  - Which variables are named depends on the origin (3,4 at 0; 8 at 45000): the coefficients themselves do. fixed.
- S7: 01-coxzph-km-truncation.R: survival stops ("system is computationally singular") at every origin. The transform is constant at all event times that have different covariates at risk: 0/0. Now the error for a constant transform, at every origin. fixed (a call that returned a number is an error).

| item | outcome |
|---|---|
| S1, S2, S3, S5, S6, S7 | fixed |
| S4 | fixed for two finite minima; open where the criterion falls to a limit at an infinite theta |

Ordinary results: bits.mjs, 18 data sets x 13 results (empty cells and aliased columns among them): same bits.

- Tests: all 261 files that name the functions: 5523 passed, 2 failed at first. test/warningInventory.test.ts: the line hints of two warnings of lmer.ts (updated). test/fuzz1351-mixed-coxme.test.ts, case 153: x of 1e8 with a range of 1e-5 was taken for an alias by the new check of coxme, which R and the version before fit; an alias must now also be a combination of the other centred covariates.
- Each new test was run on the source before (S2 left out, it does not end): 22 of 27 failed; the other 5 are cases that were right before.

## S4, the rest (decided by the main session)
Seeds 593, 850, 877, 1080: the criterion falls to a finite limit as theta goes to infinity and sigma to 0. No new error: the data are nearly saturated (n < 2(p + thetas)), and the behaviour is that of 1.49.1. A known limit.
