# J10: M6 of J3, coxme and glmnet, meta-analysis, joined names, weights "" (third reading of 1.49.2)

Own scripts of the reviewers (r3/coxmeglmnet, r3/metaan) were run again on a bundle of the base commit first.

## M6 (glmer, Gamma with the inverse link)
- fixed: where the first penalised IRLS fails at the default start, theta 1, 1/8 and 1/64 on the diagonals are tried, whatever the covariates' units.
- Case 27 of test/glmer.test.ts: an independent evaluation of the Laplace criterion (golden section per group, 01-glmer-gamma-maximum.mjs) gives 366.817776 at the fit, and the best of 25 Nelder-Mead searches on it is the same point (0.11247, 0.28245, -0.04801). Registered as a known difference in the test (the fixture is not changed).
- 360 random fits (Gamma inverse and identity, inverse.gaussian 1/mu^2): 327 the same to the bit, 33 errors before, 31 of them now fits, none below the fit from 4 other starts.
- open: 2 of 120 Gamma inverse sets, and the data of test/fixes135.test.ts (BUG-mixed-1, kept as it is), fail at every theta, 0 included: the first joint step from the family's starting means leaves the range. Another start of the fixed effects would be needed; not decided, so lme4's error stays.

## coxme and glmnet (review3/coxmeglmnet.md)
- CG1, CG2 fixed: the random slopes are fitted centred (where the term has an intercept) and divided by a power of 2, as clmm's; the helpers moved from clmm.ts to mixedBasis.ts (clmm the same to the bit: only a move). Not for terms with fixed variances, nor for columns near 0 of sizes 1 to 256: those fits are the same to the bit. 20 data sets each (08-coxme-units.mjs), below the best known IPL / not converged / ms before -> after: (x | g) x 1e4 6/11/519 -> 0/0/7; (1 + x | g) x 1e4 19/19/7298 -> 0/0/49, x 1e-3 9/4/1266 -> 0/0/53, years 20/19/6007 -> 0/0/55; unscaled x 20 of 20 the same to the bit and the same time.
- The sparse approximation (50 groups or more) stays defined on the coefficients of the data's columns, as R's.
- CG3 fixed: the threshold of a stratum refers to the column's sum of squares about its mean (model with an intercept), at least 1e-16 of the raw one. t + 1.7e9 gives the F's of t (7.9058, 32.2105; before: t left out, 4.3914). lm itself still drops such a column (tolerance 1e-7, as R's lm): not changed.
- CG9 not applied, patch CG9-mauchly.patch: the term is 3p (p: the dimension tested), shown by Box's omega2 (05-mauchly-expansion.py) and by R itself (the same test on the contrasts gives another p, 02-coxme-glmnet.txt). But 5 expected values of mauchlyTest and aovEz made with R contradict it (relative 6e-5 to 4e-3), and the rules say not to edit them. The effect on p is at most 2e-3 there. To decide: apply with the cases registered as known differences, and report to R.
- CG4 fixed: R's nulldev is the intercept model's for gaussian, binomial and poisson (02-coxme-glmnet.txt). CG5 fixed. CG8 fixed (the sd counts the folds with weight). CG10 fixed: R gives the first class at 0.5; also in the class error of cvGlmnet.
- CG6: the text only, the code reads R's form.
- CG7 fixed (levels are joined by NUL inside the fit).
- CG11 fixed: constant and dependent covariates are named; x + f - 1 is the model of x + f, as R (04-order-names.txt).
- CG12 fixed: the test does not depend on the order, as R.
- seen, not changed: coxph("... ~ x + f - 1") gives fu, fv and fw = NaN; R gives f3v, f3w (04). The same model, another coding.

## weights ""
- fixed in survFrame (coxph, survreg, coxme).

## Meta-analysis (review3/metaan.md)
- M1 fixed: where the normal equations are singular in the data's units, the fit is made again on centred (with an intercept) and scaled columns. Fits that worked are the same to the bit. Population in persons: QM 15.7979 as in millions (before: "Model matrix is not full rank").
- M2 fixed: after convergence of ML/REML without tau2Init and maxiter, the likelihood is looked at on a grid of ratio 2 (own QR evaluation), and a higher maximum behind a minimum is taken. 06-tau2-maxima.mjs, 12000 fits, more than 1e-3 below the best log-likelihood: 38 -> 0 with variances of ordinary size; metagen 20 -> 0; the others the same to the bit. R has the local maximum (03-metafor.txt). One case of fuzz135-meta (2458) differs from R for it: tau2 0 has log-likelihood -50.917, 27057 has -43.355, computed apart; registered there as a known difference.
- M2, left: with variances near 5e-5 the iteration stops at its threshold 1e-5 (absolute, D0806) short of the maximum: 252 -> 242 of 3000 more than 1e-3 below. Going on there was tried; it contradicts 9 cases of fuzz135-meta that agree with R (rma 372, 497, 546, 597, ...), so it was taken out. control.threshold gives the maximum.
- M3 fixed: an error (rma, rmaMv). A row that begins with 1 keeps R's meaning (the intercept's column).
- M4 fixed (lm, glm; estimable.ts): tested in units of the columns' norms.
- M5 fixed: vcovHC, vcovCL on an orthogonal basis where a column is nearly in the span of the others (smallest < 2e-3); others the same to the bit. x + 1e6: 0.480836421 as x.
- M6 fixed: as metafor, an own column of 1 is moved to the front, for rma, rmaMv and rmaGlmm (numbers; formulas put none elsewhere).
- M7 fixed: regtest's lm on an orthogonal basis there; zval 0.0925226 for q + 1e8. retFit's lm is lm's own.
- M8 fixed: equal estimates give 0 only if the residuals are 0 (1e-10 relative). QE 1.6667, DL tau2 0.04556 with v 0.01. R has the fault.
- M9 fixed: sigma(i)^2 within (8 + d/30) eps d / (1 - h) of 0 is 0, so rstudent is Infinity. The rounding of 1500 exact lines (07-left-out-rounding.mjs) reaches 3.6 at n 6, 5.2 at n 100, 17 at n 1000. 774 single-typo lines: all Infinity (before: NaN, Infinity or 1e8). R varies likewise.

## Names
- Shown and fixed: a factor G with a level "2" beside a variable G2. lmerPredict and glmerPredict (also on the fitted data!) and emmeans of lmer and glmer took the level's column for the variable, silently; emmeans of clmm (NaN) and polr; reForm "~ (0 + G2 | g)" (lmerPredict, glmerPredict, simulateLmer, simulateGlmer) took the level's column. Columns are now matched by term and variable.
- clmm.ts near 970: matched by term and name already; no fault there (the emmeans fault was in emmOrdinal.ts).
- Left, no wrong result can be shown: emmGrid.ts termsOf, lmerStep droppable: a formula takes no backquoted name and no ":" inside a call (syntax error), so labels split at ":" are right. dataUsage withGroups: the same. aovEz: names that are not syntactic get aliases without ":".
- polrAnova matches columns by name but compares their values: an error at worst, no wrong number.

## Speed (ms, old -> new)
- rma REML: k 8 0.049 -> 0.055, with a moderator 0.133 -> 0.143; k 30 0.184 -> 0.210; k 300 5.6 -> 5.8, with a moderator 11.4 -> 12.4 (06-tau2-maxima.mjs and a run of 5000 fits). coxme: the same (above).

## Tests seen failing that are not of this block
- survfit se.rmean (debug144-survival S9, fuzz135-survival, fuzz1351-tests-surv, survfitCoxph, survival2.fixture): of f2690e2ce in the base ("five R comparisons still to register"); registered by e57b685ab on another branch. survfit is not changed here.
- The new tests were written after the reproductions with the reviewers' scripts on a bundle of the base, not run on the base themselves.
