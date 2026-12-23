# Review: coxme, glmnet, aovEz, aovStrata, aovStrataTables, mauchly, tukeyEda (second reading)
Paths in lib/src/models/. Scripts in this folder: g.mjs (glmnet), c.mjs/c2.mjs (coxme), a.mjs/r.mjs (aov), k.mjs/k2.mjs, e.mjs.

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| A1 | glmnet.ts:1601 | cvGlmnet typeMeasure "auc": cvm (cvup, cvlo) is 1 - AUC | confirmed | high |
| A2 | coxme.ts:618 | offset() in a coxme formula silently ignored | confirmed | high |
| A3 | coxme.ts:1173 | coxmeAnova (one fit) drops strata() from the intermediate refits: wrong loglik, negative chisq | confirmed | high |
| A4 | coxme.ts:1301 | coxmeAnova (one fit): refits use other rows when a later term has missing values: negative chisq | confirmed | high |
| A5 | glmnet.ts:1349 | glmnetPredict of a fit with an offset, no offset given: predicts with offset 0, no error | confirmed | high |
| A6 | glmnet.ts:1594-1617 | cvGlmnet "auc" ignores observation weights | confirmed | medium |
| A7 | aovStrata.ts (design at 171; dt.offset unused) | aov with Error(): offset() silently ignored | confirmed | medium |
| A8 | coxme.ts:1310 | coxmeAnova of several fits on different numbers of rows: a test, no error or warning | confirmed | medium |
| S1 | aovStrata.ts:72 | covariate with |mean|/sd above about 1e7 vanishes from all strata, no warning (lm's rank rule also aliases it) | suspected | low |
| S2 | aovEz.ts:493 | response with mean 1e13, sd 1: error SSP called "0 (or rounding)", corrections dropped (warned) | suspected | low |
| S3 | tukeyEda.ts:183 | line() with constant x returns NaN, NaN silently | suspected | low |

## Confirmed

**A1.** `cvGlmnet(x, y01, {family:"binomial", typeMeasure:"auc", foldid, keep:true})`, n=60, 3 folds.
Got cvm[last] = 0.14149, name "auc". Expected 0.85851: the mean over folds of the share of (1,0) pairs with the 1 predicted higher, computed from fitPreval. It is exactly the complement. The doc says cvm is the folds' AUC.
Cause: `concordant` already counts pred(positive) > pred(negative); the function returns `1 - (concordant + ties/2)/pairs`. lambdaMin still picks the best AUC (min of 1-AUC), so only the reported values are wrong. No test checks an AUC value.

**A2.** `coxme("Surv(time,status) ~ x + offset(o) + (1|g)", d, {vfixed:[.3]})` with o = 0.7*x.
Got coefficient 1.45673, the same as without offset(); no warning. Expected 1.45673 - 0.7 = 0.75673 (the offset is part of the linear predictor). coxph applies offset() on the same data. linearPredictors leave it out too.
Cause: `offset: new Array(n).fill(0)` in data0; the frame's offset is never read. differences D0834 says fits without offset support raise an error.

**A3.** `coxmeAnova(coxme("Surv(time,status) ~ x + x2 + strata(s) + (1|g)", d, {vfixed:[.3]}))`
Got row "x": loglik -127.1736, chisq -49.77, p 1; row "x2": chisq 56.57. Expected row x loglik -100.1727 (= coxme of `~ x + strata(s) + (1|g)`).
Cause: `strataTerms` filters `f.termLabels` for /^strata\(/, but the labels do not contain the strata terms (formulaParts.strataTerms is []), so the refit is unstratified. With one fixed term the full fit is reused, so only 2 or more terms show it.

**A4.** Same call without strata, x2 = null in 15 of 60 rows.
Got n=45 for the full fit; NULL -94.94 (45 rows), x -127.17 (60 rows), x2 -91.75 (45 rows): chisq -64.48 then 70.85. Expected all rows of the table on the same 45 rows.
Cause: each refit calls fitCoxme on the original `data`, which drops only the rows missing in its own terms; `rows` of the full fit is not used.

**A5.** `f = glmnet(x, y, {offset: o, lambda:[0.01]}); glmnetPredict(f, x.slice(0,2))`
Got [-2.152, -1.559]; with `{offset: o.slice(0,2)}` [-1.204, 1.243] (y = 0.098, 1.487). Expected an error: the fit used an offset, so the prediction needs a new one (help of predict.glmnet: newoffset must be supplied). The fit keeps model.offset but predict never looks at it. D1271 covers only the opposite case.

**A6.** `cvGlmnet(x, y, {family:"binomial", typeMeasure:"auc", weights:w, foldid, lambda})` with integer w, against the same data with rows repeated w times (same folds).
Got cvm[0] = 0.13812 against 0.13040 (both are 1-AUC, see A1). Expected equal: "deviance" and "class" agree exactly, as do all multinomial, poisson and gaussian measures; the AUC counts unweighted pairs.
Cause: `auc(indices, k)` does not read caseWeights, and the folds' AUCs are a plain mean (the doc states the plain mean, not the unweighted pairs).

**A7.** `aov("y ~ W + offset(o) + Error(id)", d)`
Got the table of `y ~ W + Error(id)` (Within: W SS 5.856, F 4.486). Expected that of (y - o): W SS 11.45, F 1.779. `aov("y ~ W + offset(o)", d)` without Error() does subtract it.
Cause: aovStrataFit uses dt.y and never dt.offset. (If this is meant to copy R, it needs a warning or a line in the differences.)

**A8.** `coxmeAnova(fit on 60 rows "~ x + (1|g)", fit on 45 rows "~ x + x2 + (1|g)")`
Got chisq 70.85, p 3.9e-17, warnings []. Likelihoods of different data cannot be compared; an error is due.
Cause: the several-fits branch never compares n or nevent.

## No fault found
- glmnet fits: independent KKT check of gaussian/binomial/poisson, alpha 1 and 0.3, with and without intercept, weights, offset, penaltyFactor, limits: all below 1e-14. Integer weights = repeated rows (all four families). glmnetCoef interpolation. cvGlmnet weights = repetition for every measure except auc.
- coxme: loglik (IPL, PPL) and beta equal an independent Laplace computation (weights, Efron and Breslow, strata; to the 1e-6 of my numerical Hessian). Variance estimates are local optima; row order and time units leave them unchanged (5 random structures). coxmePredict agrees with x*beta + b.
- aovEz: balanced mixed design equals hand sums of squares, ges included. aov Error(): response shift 1e9 unchanged. seContrast equals sqrt(2 MSE/6).
- mauchlyTest: invariant to column order and units. medpolish: decomposition identity. line: mirrored x and y give mirrored results.
- tukeyEda.ts and mauchly.ts: no confirmed fault.

## Coverage
Read completely: coxme.ts, aovEz.ts, aovStrata.ts, aovStrataTables.ts, mauchly.ts, tukeyEda.ts, and almost all of glmnet.ts (types, scalar and multinomial fits, predict, coef, cv).
Ran: glmnet, glmnetCoef, glmnetPredict, cvGlmnet, coxme, coxmePredict, coxmeAnova, aovEz, aov with Error(), seContrast, modelTables, proj, mauchlyTest, medpolish, line.
Not covered: coxme's sparse approximation and penalizedCox.ts; correlated slopes against an independent likelihood; modelTables and proj output only looked at, not verified; aovEz type 2 on unbalanced designs; mauchlyTest p-value formula not checked independently (its w2 term uses 3k+2, with k the number of measurements).

Confirmed: high 5, medium 3, low 0.
