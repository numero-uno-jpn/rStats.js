# Recurring kinds of fault, tested by program (missing values, weights, order/labels, units, directions)

| id | function | one line | status | severity |
|----|----------|----------|--------|----------|
| K1 | proj, modelTables (non-stratified aov/lm fits) | lm's `effects` do not belong to its `qr` when a column's leading element is zero up to rounding (balanced designs): term columns swapped, table of means gives group a the mean of group c, no warning | confirmed | high |
| K2 | geeglm | a declared level without rows (`levels`) stops with "singular working information matrix" (lm, glm, coxph, survreg fit) | confirmed | medium |
| K3 | multinomSummary | with frequency weights, Cox-Snell and Nagelkerke R2 use the number of rows, not the sum of weights: differ from the repeated rows (0.467 vs 0.282) | suspected (documented as "n the number of rows") | medium |
| K4 | moderatedMediation | default wLow/wHigh are the unweighted mean -/+ SD (rows of weight 0 included) on a weighted fit; simSlopes on the same fit uses the weighted ones | suspected | low |
| K5 | predict (array-form coxph fit) | TypeError "Cannot read properties of undefined (reading 'length')" from inside | confirmed | low |
| K6 | survfit | formula with cluster(): error says cluster() is only allowed in "coxph, survfit, survreg" | confirmed | low |

## K1 (high) proj / modelTables wrong on balanced designs
Program (r1/p.mjs, r1/j.mjs, r1/k.mjs, r1/l.mjs):
```js
const d={g:["b","b","b","a","c","a","a","c","c"], y:[12,11,10,2,100,3,1,102,101]};   // default levels
const m=R.aov("y ~ g",d);
R.modelTables(m,d,{type:"means"}).tables.g.values   // [101, 11, 2] for a,b,c ; true group means 2, 11, 101
R.modelTables(m,d).tables.g.values                  // [63, -27, -36]       ; true effects -36, -27, 63
R.qrQy(m.qr, m.effects)                             // 11.12,9.94,11.93,101,1,102,100,3,2 ; must be y
```
Also without any shuffling: rows in design order aaa bbb ccc with `levels:{g:["c","a","b"]}`: lm's table gives c=11, a=2, b=101 (true c=101, b=11); aov's gives a=2, b=101, c=11; proj's `g` column has b and c exchanged (rows of b get 63). `["b","c","a"]` happens to be right.
Right by definition: proj columns sum to y; table of means of a one-way layout = group means; qrQy(qr, Q'y) = y. Fitted values and coefficients are correct.
Frequency: one-way 3x3 in random row order, 19 of 1000 data sets; 3x10, 5x6, 6x4 balanced also hit (l.mjs); 2-factor `y ~ g + b` too.
Cause: src/models/lm.ts `preciseFit` returns `effects` = Q'y of the separate double-double Householder (src/models/ddLeastSquares.ts), while `qr` is the double-precision one. Their reflection signs follow the sign of the leading element; where that is 0 up to rounding the two choose opposite signs, so `effects` is not Q'y of `qr`. src/models/aovTables.ts:156-161 (`proj`) applies `qrQy(fit.qr, e)` to `fit.effects` (except when m === rank). anova is unaffected (squares only). Fix direction: in proj always use qrQty(fit.qr, sqrt(w) y) (or align the signs in preciseFit). Other users of qr+effects together were not found beyond proj (modelTables, and anything built on proj).

## K2 (medium) geeglm and an unused declared level
r1/q.mjs, g.mjs: `R.geeglm("y ~ x + g", d, {id:d.cl, levels:{g:["a","b","c","zz"]}})` -> Error "singular working information matrix". The same call without "zz" fits; `lm` with the same levels fits (drops the empty level, as R's glm does). A level emptied only by missing values (no `levels` option) is dropped correctly.

## K3 (suspected, medium) multinomSummary pseudo R2 with weights
r1/t3.mjs: fit with integer weights w vs fit on rows repeated w times: coefficients, SE, deviance, McFadden agree; coxSnell 0.46741 vs 0.28221, nagelkerke 0.47492 vs 0.31807. src/models/multinom.ts:484 `n = weights.filter(w => w > 0).length` while the log-likelihoods are weighted sums; the definition 1-exp(2(l0-ll)/n) needs the n of the same likelihood (sum of weights). The TSDoc states "n the number of rows of positive weight" (as ReactiveStat).

## K4 (suspected, low) moderatedMediation default moderator values with weights
r1/e.mjs: weights 1..3, `moderatedMediation(mm, om, d, {...})` wLow/wHigh = 1.06937/3.93730 (= plain mean -/+ sd of d.z); `simSlopes(om, d, {pred:"x", modx:"z"}).values` = 1.13535, 2.53947, 3.94360. With weight 0 rows (t5.mjs) wLow/wHigh and the indirect effects differ from the fit with those rows deleted (1.0694/3.9373 vs 1.0608/4.0451). src/causal/mediationProcedures.ts:402-403, `twoValues` takes no weights.

## K5, K6 (low)
q.mjs: `R.predict(R.coxph(time, status, X))` -> TypeError from inside. b.mjs: `R.survfit("Surv(time, status) ~ g + cluster(cl)", d)` -> "cluster() is only allowed as a term of the survival functions (coxph, survfit, survreg)" (src/models/formulaExpr.ts:561), although thrown for survfit itself.

## Covered
- Missing values (each variable, first/middle/last row, against deletion): t1.mjs, t1b.mjs+specs2.mjs (lm incl. influence/vcovHC/Anova/step/drop1/whiteTest, vcovCL/coeftest, glm binomial/poisson, glmNb, aov, aov Error, emmeans, rlm, rq, nls, polr, clm, multinom, tobit, betareg, geeglm, lmer, glmer, clmm, coxph formula/array/cluster/strata/frailty with residuals, coxZph, concordance, coxme, survreg with residuals/predict, survfit, survdiff, crr, cuminc, clogit, timeROC, survivalROC, roc, lda, naiveBayes, loess, manova, mediate, weightit, balTab, rmst2, formula tests); vec.mjs (every function of calls.json/calls-extra.json whose arguments hold 2+ parallel arrays, data tripled); m.mjs (meta*, rma*, regtest); d.mjs (add1, simSlopes, johnsonNeyman, moderatedMediation).
- Weights (integer weights vs repeated rows, weight 0 vs deleted, weights x 1000 and x 0.001): t3.mjs, t3b.mjs, t4.mjs, t5.mjs: lm, glm, glmNb, polr, clm, clmm, multinom, tobit, coxph, survreg, survfit, concordance, rq, rlm, betareg, geeglm, covWt, weightedMean, nls, lmer, glmer, svyglm, loess, ppr, mediate, simSlopes, moderatedMediation.
- Order/labels: t6.mjs (row permutation, relabelled groups reversing the order, numeric-string labels) for about 60 group tests and models; t7.mjs (declared levels reordered / unused level) for the model fits, survival, xtabs, chisqTest.
- Units: t8.mjs (y x 1e+-6, x x 1e+-6 and +1e6, time x 1e+-6) for about 50 fits and tests. No new fault (differences seen were unit changes of coefficients, REML logLik's dependence on X, R's eps floor in rq se="nid", non-convergence errors).
- Directions: t9.mjs, o.mjs (p less/greater, swapped samples, one-sided intervals; power functions). No new fault.

## Not covered
- Missing values/weights for time series, meta-analysis weights, glmnet, smoothing weights (smoothSpline, supsmu), ROC/test weights, power/sample-size pilot data beyond the calls fixtures; matrix-cell NaN only for the calls fixtures.
- levels options of the array-form multiple-comparison tests (my t7 used a wrong shape of `levels`, so they were not tested).
- data-frame forms of htests other than those listed; io, format, plot data, distributions, numerics.
- No performance (repeated computation) measurements.

## Count
high 1 (K1), medium 2 (K2 confirmed, K3 suspected), low 3 (K4 suspected, K5, K6).
