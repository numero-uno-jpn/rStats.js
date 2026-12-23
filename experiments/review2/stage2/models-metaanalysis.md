# Review: meta-analysis, influence measures, coeftest, sandwich, estimability (lib/src/models)

No HAC estimator and no leave1out/cumul for rma() exist in lib/src/models. No separate public estimable(): estimable.ts is an internal helper.

| id | file:line (under lib/src/models/) | summary | status | severity |
|----|-----------|---------|--------|----------|
| M1 | metaAnalysis.ts:1594-1678 | confintRma on an EE/FE fit: I^2 estimate 0 and H^2 1, although the fit says 76.8 and 4.31 and the returned interval (39-98) excludes the estimate | confirmed | high |
| M2 | metaAnalysis.ts:1066-1126 | escalc RR/OR/RD/PETO accept negative cells (or ai > n1i): RD returns a negative variance | confirmed | medium |
| M3 | metaAnalysis.ts:726-746 | rma REML/ML that hits maxiter returns the unconverged tau^2 with no error or warning | confirmed | medium |
| M4 | metaAnalysis.ts:1746 | predictRma se is inaccurate for a moderator with a large common value (1.8 % at 1e8) | confirmed | medium |
| M5 | metaAnalysis.ts:1863-1876 | regtest on a fit whose moderator equals the predictor: the predictor is dropped and the moderator's test is returned as the asymmetry test (only "Redundant predictors dropped") | confirmed | low |
| M6 | metaAnalysis.ts:84-119, 1091 | drop00 documented "default true"; the default is false | confirmed | low |
| M7 | metaAnalysis.ts:1030-1065 | escalc SMD with sd1i = sd2i = 0 (yi, vi Inf) and ZCOR with r = 1 (yi Inf) are not recoded to NaN with the +-Inf warning, unlike the other measures | confirmed | low |
| M8 | metaAnalysis.ts:822, 842-864 | mods as a Float64Array: "mods matrix must have rows or columns" (yi and vi accept typed arrays) | confirmed | low |
| M9 | lmInfluence.ts / influenceMeasures.ts | lm* functions given a glm fit return all NaN (lmCooksDistance, lmRstudent) silently; glmInfluence(lmFit) throws a TypeError from inside (TypeScript types forbid both; JS callers only) | confirmed | low |
| S1 | estimable.ts:53 | relative tolerance misses non-estimable rows when an aliased constant column is large (x1 = 20000 in the fit, 20001 in newdata: no warning). R may use a similar tolerance | suspected | low |

## Confirmed findings

Data for M1, M3, M4: y=[0.1,0.5,0.9,0.3,1.4], v=[0.04,0.09,0.05,0.02,0.1].

**M1** `f = rma(y,v,{method:"EE"}); confintRma(f)`
- f.I2 = 76.77, f.H2 = 4.306. Output rows: tau^2 0 [0.031, 2.14]; I^2 **0** [39.2, 97.8]; H^2 **1** [1.64, 45.9]. type "PL" also gives I^2 0, H^2 1.
- Expected: an error (a fixed-effects model has no random-effects component, the check already made for type "HT" at line 1587), or at least estimates that agree with the fit.
- Cause: transform(object.tau2) with tau2 = 0; the EE/FE check is inside `if (type === "HT")` only.

**M2** `escalc("RD",{ai:[12],ci:[4],n1i:[10],n2i:[12]})`
- {yi:[0.8667], vi:[-0.00548]}, no warning. `{ai:[5],bi:[-1],ci:[3],di:[5]}`: RD yi 0.875, vi -0.0488; PETO returns 3.61 / 1.547. (OR/RR give NaN silently.)
- Expected: an error, as the count measures give ("One or more counts are negative."); a variance cannot be negative.
- Cause: the negative-count check exists in escalcCounts only.

**M3** `rma(y,v,{control:{maxiter:2,threshold:1e-12}})`
- tau2 0.1885227, warnings []. With maxiter 1000: 0.1884078.
- Expected: an error or warning (the iteration did not converge; test/fuzz135-meta.test.ts:335 records that R stops with "Fisher scoring algorithm did not converge").
- Cause: `return tau2` after the loop.

**M4** x=[1,2,3,4,5]; `f = rma(y,v,{mods:x.map(a=>a+s)}); predictRma(f,{newmods:[3+s]}).se`
- s=0: 0.1998861; s=1e6: 0.1998809; s=1e8: 0.2034698.
- Expected: 0.1998861 for every s (the prediction is invariant to a shift of the moderator; pred itself is right).
- Cause: x' V x in the unshifted parametrisation (intercept variance ~1e14 cancels); the fit is computed shifted, but only the mapped-back covariance is kept. emmeans on an emmprep fit uses the same matrix (not run).

**M5** n=[10,20,30,45,80]; `regtest(rma(y,v,{mods:n}),{predictor:"ni",ni:n})`
- zval 1.836, pval 0.066 (the test of the moderator itself), warnings ["Redundant predictors dropped from the model."].
- Expected: NaN or an error: the added predictor was not fitted, so its test does not exist. (model "lm" stops with "system is exactly singular".)
- Cause: `last = fitted.beta.rows.length - 1` assumes the predictor was kept.

**M6** `escalc("OR",{ai:[0],bi:[10],ci:[0],di:[12]})` gives yi 0.174, vi 4.175; per the TSDoc of drop00 and spec/.../escalc.json ("defaults to true") it would be dropped. Cause: `if (options.drop00 && ...)`. The documentation is what is wrong (metafor's default is FALSE).

**M7** `escalc("SMD",{m1i:[2],sd1i:[0],n1i:[10],m2i:[1],sd2i:[0],n2i:[10]})` gives yi [Inf], vi [Inf]. Expected NaN with "Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs.", as lines 1129-1138 do for the 2x2 measures. Cause: that recoding is inside the 2x2 branch only.

**M8** `rma([1,2,4,3],[.1,.2,.1,.2],{mods:new Float64Array([1,2,3,4])})` throws. Cause: `Array.isArray(mods)` only.

**M9** `lmCooksDistance(glm(x,y,{family:"binomial"}))` gives NaN for every row (glmCooksDistance gives 0.037, 0.062, ...); no check that the argument is an lm fit.

## The three library-wide patterns (one line each)
- regtest: `model:"foo"` is silently taken as "rma".
- predictRma: `predtype:"foo"` is silently taken as "default".
- escalc: `to:"foo"` is silently taken as "none".
- escalc (ai, ci, n1i, n2i form): unequal lengths are rejected; null gives NaN (not 0).

## Checked and found right
- All tau^2 estimators (DL, HE, HS, HSk, SJ, ML, REML, EB, PM, PMM) with a moderator against their defining equations; Knapp-Hartung se by hand.
- lm influence (dfbeta, sigma(i), Cook, rstudent) against actual deletion, unweighted, weighted with a zero weight, no intercept; glm gaussian dfbeta with weights and offset against deletion; NA with naAction omit/exclude, leverage 1, aliased columns. GLM one-step values differ from true deletion by construction.
- vcovHC (HC0-HC5) and vcovCL (HC0, HC1, one- and two-way) against matrix formulas for lm (weights, zero weight, NA) and glm (binomial, weighted binomial with offset, poisson, gaussian, Gamma): all agree to 1e-6. rlm, tobit, rq, gee, survreg, lmer, polr, nls fits are rejected by vcovHC and coeftest.

## Coverage
Read completely: metaAnalysis.ts, emmRma.ts, lmInfluence.ts, influenceMeasures.ts, coeftest.ts, sandwich.ts, estimable.ts.
Run: escalc, rma, confintRma, predictRma, regtest, emmprep (once), lm* and glm* influence functions, vcovHC, vcovCL, coeftest, predict on a rank-deficient lm.
Not covered: src/meta/ (rma.mh/peto/glmm/mv, meta*, netmeta: outside this part); GENQ/GENQM and their intervals; userWeightedFit (read only); coefci (read only); vcovCL HC2/HC3 (read only); clustered and HC results at extreme scales; offsets in lm (lm has none).

Confirmed: 1 high, 3 medium, 5 low (plus 1 suspected, low).
