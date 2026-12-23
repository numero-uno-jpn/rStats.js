# Review: coxme, glmnet, aovEz, aovStrata, aovStrataTables, mauchly, tukeyEda

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | models/coxme.ts:618 | `offset()` in the formula is silently ignored by coxme | confirmed | high |
| F2 | models/coxme.ts:1301 | coxmeAnova (one fit): smaller models are refitted on more rows when a later covariate is missing; negative chisq | confirmed | high |
| F3 | models/glmnet.ts:1601,1617 | cvGlmnet `typeMeasure:"auc"`: cvm is 1 − AUC, reported as AUC | confirmed | high |
| F4 | models/glmnet.ts:1617 | cvGlmnet auc ignores the case weights | confirmed | medium |
| F5 | models/glmnet.ts:1349 | glmnetPredict of a fit with an offset, no `offset` given: offset silently 0 | confirmed | high |
| F6 | models/coxme.ts:1310 | coxmeAnova of several fits on different rows: p-value, no error | confirmed | medium |
| F7 | models/glmnet.ts:1361 | binomial glmnet fitted to labels ("no"/"yes"): type "class" returns 0/1 (multinomial returns labels) | confirmed | low |
| F8 | models/coxme.ts:486 | nested `a/b`: labels joined with "/", so values containing "/" merge different groups | confirmed | low |
| F9 | models/coxme.ts:463 | `levels` given for a grouping column is silently ignored (unlisted values are not dropped) | confirmed | low |

## Details

Data for F1, F2, F6: the 12-row example of coxme's doc comment, plus `o = [1,2,0,1,3,0,1,2,0,1,2,0]` and `z = [1,null,3,1,2,null,1,2,3,1,2,3]`.

**F1** `coxme("Surv(time,status) ~ x + offset(o) + (1|g)", d, {vfixed:[0.5]})`
- Output: coef −0.378683, loglik [−16.655, −16.925, −15.939]. These are identical without the offset and with `offset(10*o)`; no warning.
- Expected: the offset enters the linear predictor (coxph on the same data gives coef 0.255, null loglik −21.72), or an error.
- Cause: the inner-fit data is built with `offset: new Array(n).fill(0)`; the offset of the fixed part's frame is never used. linearPredictors omit it too.

**F2** `coxmeAnova(coxme("Surv(time,status) ~ x + z + (1|g)", d, {vfixed:[0.5]}))`
- Output rows: NULL −12.109; x −16.925, chisq −9.63, p 1; z −12.332, chisq 9.19, p 0.0024.
- Expected: all rows on the 10 rows of the fit. With x alone on those rows loglik is −12.373, so z has chisq 0.082 (not 9.19).
- Cause: `fitCoxme(formula, data, options)` refits each sub-model on the whole `data`; rows missing a later covariate come back (n = 12).

**F3** `cvGlmnet(x, y01, {family:"binomial", foldid, typeMeasure:"auc", keep:true})`
- Output: cvm at lambdaMin 0.14187, name "auc". The mean of the folds' AUCs computed from fitPreval is 0.85813.
- Expected: 0.85813 (?cv.glmnet: auc "gives area under the ROC curve"). cvup/cvlo likewise. lambdaMin and lambda1se are consistent (the maximiser of AUC).
- Cause: `auc()` returns `1 - (concordant + ties/2)/pairs` to reuse the minimisation, and the value is not turned back.

**F4** Same call with `weights: W` (1 or 8), lambda [0.1, 0.03], against the rows replicated W times in the same folds.
- Output: cvm [0.178, 0.160] weighted, [0.0635, 0.0585] replicated (full-data coefficients agree to 1e-14).
- Expected: equal (integer weights = replication for a weighted AUC; every other measure here is weighted).
- Cause: `auc(indices,k)` counts unweighted pairs, and the folds are averaged plainly. The doc comment says "plain mean of the folds' AUCs" but not that weights are ignored inside a fold.

**F5** `f = glmnet(x, yPois, {family:"poisson", offset: all 2, lambda:[0.05]}); glmnetPredict(f, x.slice(0,2), {type:"response"})`
- Output: [0.139, 0.184]. With `offset:[2,2]`: [1.029, 1.357].
- Expected: an error (?predict.glmnet: if an offset was used in the fit, newoffset must be supplied). D1271 covers only the reverse case.
- Cause: `options.offset ?? new Array(n).fill(0)`; `fit.model.offset` is not looked at.

**F6** `a = coxme("... ~ x + (1|g)", d, o); b = coxme("... ~ x + z + (1|g)", d, o); coxmeAnova(a, b)`
- Output: a.n 12, b.n 10, row 2 chisq 9.19, p 0.0024.
- Expected: an error: likelihoods of different rows are not comparable. No check of n.

**F7** `glmnetPredict(glmnet(x, y.map(v=>v?"yes":"no"), {family:"binomial"}), x.slice(0,6), {s:0.02, type:"class"})` gives [[1,1,0,0,1,1]]; expected "yes"/"no". The fit does not keep the labels.

**F8** `a = ["x/y" ×6, "x" ×6], b = ["z" ×6, "y/z" ×6]; coxme("Surv(time,status) ~ x + (1|a/b)", ...)` stops with "the grouping 'a/b' has only one level"; there are two (a,b) pairs. With more levels the pairs would merge silently (from the code).

**F9** `coxme(..., {vfixed:[0.5], levels:{g:["d","c","b"]}})` gives n = 12 and levels a,b,c,d: no drop of "a", no reorder, no error. The option's text names only the event column and fixed factors.

## Swept patterns (one line each)
- glmnetPredict: an unknown `type` gives "link".
- cvGlmnet: an unknown `typeMeasure` is computed as squared error (deviance for multinomial).

## Suspected, not counted
- coxme random slope on a column of extreme scale (x × 1e±4) or large mean (x + 100, 1+x|g): the variance search fails and the fit returns far from the maximum (loglik down by 0.04 to 26; up to 40 for a shift of 1e4). It does warn "did not converge"; factors 0.01 to 365 and shifts up to 20 are exact, shift 60 is nearly exact but warns.
- line() with x all tied returns NaN coefficients without a warning.

## Checked and found right
- coxme PPL, IPL and beta against a brute-force partial likelihood with a numerical Laplace approximation: Efron, Breslow, weights, strata, two crossed terms, correlated slope, shrinkage. Variances are local optima; row order and (start, stop] splitting leave the fit unchanged.
- glmnet KKT conditions at every lambda: gaussian, binomial, poisson, multinomial (ungrouped and grouped), with alpha, weights, offset, penalty factors (0, Inf), standardize off, no intercept, bounds, constant column, user lambdas. Grouped multinomial with bounds checked by random perturbation.
- cvGlmnet grouped binomial deviance, class, mse, mae: cvm and cvsd recomputed exactly.
- aovEz: type 2 and 3 sums of squares against direct projections (unbalanced 3×2 between, 3×4 within), GG and HF, ges, pes, row order, scale 1e8 and 1e±200, shift 1e9, duplicate cells, a subject with a missing cell.
- mauchlyTest agrees with aovEz's sphericity table (also with M and X).
- aov with Error(s/A), unbalanced with a covariate, against explicit projections; modelTables means and seContrast on a split plot.
- medpolish identity x = overall + row + col + residual with NAs; TukeyHSD read only.

## Coverage
Read completely: coxme.ts, mauchly.ts, aovStrata.ts, aovStrataTables.ts, tukeyEda.ts, aovEz.ts and glmnet.ts (code; comment blocks skipped).
Ran: coxme, coxmeAnova, (coxmePredict read only), glmnet, glmnetPredict, cvGlmnet, aovEz, mauchlyTest, aov, proj, modelTables, seContrast, medpolish, line.
Not covered: coxme's sparse approximation (50 or more levels), its ties at tiny scales and control.iterMax; penalizedCox.ts was not read; glmnetCoef interpolation was read, not run; dfmax/pmax paths.

Confirmed: 4 high, 2 medium, 3 low.
