# Block Q15: local optima of lmer, the products of a baseline hazard, small remainders

Scripts take a bundle of the source (bundle.sh). crit.mjs is an independent criterion (V formed by group).

## 1 lmer

- scan1.mjs (one scalar theta against a fine grid): ordinary sets 0 of 1500 at a local optimum, harsh ones (5 to 20 rows, whole-number or outlying covariate) 3 of 5939. diff1.mjs, 50000 sets: 20 changed, all to a higher likelihood, the others the same bits.
- The grid that was asked for was not used. With t = theta^2 the criterion is a concave increasing function plus df times a convex decreasing one, so between two points it is at least the chord of the first plus the tangents of the second. Halving the intervals whose bound is below the value found ends with a proof, with some tens of evaluations on cross-products (levels of one size are one term, so the time does not grow with n).
- First version: the last point of the scan was 1e12 over the smallest z'z. With an outlying x the cross-products of the other groups were rounding there, the factorisation failed in half of the orders of the rows of lmer#9 and no search was made (found by the tester's permutation check). Now the point is limited by the largest z'z too and moved in where it fails.
- Several thetas. Tried first: each column of a term alone as a scalar effect, never lower than the fit in 9700 sets and not in lmer#9. The better optimum there is a line that is 0 at the median of x. Now also the lines that are 0 at the quartiles and ends (rank 1, for each pair of columns). lmer#9: -91.19563 at every origin and in 40 orders of the rows.
- scan3.mjs with many starts on 2968 sets of (x | g), 5000 of two terms: before the limit above was corrected 2 of 2968 below the best start (5181, 5251), after it none of the two. This is no proof for several thetas.
- 01-lme4-two-minima.R: lme4 is at the lower likelihood in 12 of 13 sets, and at ours from another start in all.
- A criterion that falls without bound: the scan ends at its last point, which is no minimum, and the error stays. Left: seeds 8874 and 12276 of the harsh sets (5 and 8 rows fitted exactly) return theta 1e9 without that error, as 1.49.1.
- glmer and coxme with one variance (glmm.mjs, about 300 sets each): binomial 1, poisson 0, coxme 4 sets with a higher (approximate) likelihood from another start. All of them lie at a group SD of 10 to 30 on the logit or log hazard scale, on 6 to 11 rows, where the Laplace approximation has no meaning. Not changed.

## 2 survfit of coxph

- cox.mjs: coxph#509 at 5 origins and units: NaN in every curve of survfitCoxph, 3 formulas (strata, plain, start-stop), with and without newdata. Right before: martingale, deviance, score, Schoenfeld and dfbeta residuals, coxZph's fit, crr and predictCrr (their products are on the log scale already), coxme. The library has no basehaz, no predict for coxph and no survfit of a frailty fit.
- Where a linear predictor is more than 300 from its reference, each time's sums are relative to the largest linear predictor at risk and the product with exp(x'b) is formed for each time. First version without a running scale: the standard error was Infinity - Infinity (wide.mjs set 207). wide.mjs with the limit at -1, so that all take the new way: 300 ordinary sets, 1e-9.
- The tester still reports coxph#509: its standard errors are 1.7e-286 and R's 0, a relative difference. Not a fault.

## 3 Small remainders

- lmer#484: x1 near 1e7 in the fixed effects, theta 0. R_X'R_X squares the condition of X: SE 53.838, 53.706 at the origin. X now in its orthogonal basis where a column is below 1e-4 outside the others.
- lmer#294: the minimum is on the boundary, and the minimisation in the columns as given stopped at a variance of 4e-5^2 in one unit, 2e-3^2 in another; the df follow. The minimum on the orthogonal bases is now taken where it is lower by 1e-8 (before 1e-7 of the criterion), or equal and on the boundary where the other is not.
- lmer#533: the same tolerance: the log likelihood was 1.4e-7 below the optimum in one unit. No numerical derivative was at fault.

## Check

- Tests: 239 files that name the functions, 4308 passed. typecheck, spec:validate, na-normalize --check, option-keys --dry-run: no fault. The new tests on the source before: 15 of 30 fail.
- Tester, seeds 1-600 (lmer, coxph, survfit): lmer 0 unexplained (before 1), coxph#509 (standard errors 1.7e-286 for 0), checks without R 0 changed (before 4 of lmer).
- Seeds 601-1000, new: 10 unexplained, none new with this block. lmer#908, #933, #949 and one more: R's degrees of freedom with a covariate far from 0 (0.34 for 34); ours do not change with the origin. lmer#693: the deviance falls without bound (s693.mjs), our error is right. coxph#805, #909, #884: R's curves are 1 or 0 where its hazard underflows, ours are the definition's (look2.mjs). coxph#709, #884: R's Wald test, as D0274. survfit#954: survdiff's df 0, R -1.
- bits.mjs, the tester's data, seeds 1-1000: lmer 969 the same bits; of the other 31, 26 have a covariate far from 0 (standard errors by up to 0.3 %), 2 are the better optima (9, 434). Curves of coxph 995 the same bits.
- times.txt: old and new side by side on a busy machine.
