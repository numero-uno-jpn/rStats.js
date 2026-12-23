# Review: glm, glmFamily, glmNb, glmConfint, glmAnova, gee, svyglm, simulateFit (lib/src/models)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| G1 | gee.ts:101, 714 | geeglm silently drops a formula offset other than `offset(v)` / `offset(log(v))` | confirmed | high |
| G2 | gee.ts:408, 484 | corstr "unstructured" pairs rows by position in the cluster, ignoring `waves` (row order and gaps change alpha and coefficients) | confirmed | high |
| G3 | gee.ts:1158-1168 | geeQIC: Q = 0 for quasipoisson, quasibinomial, inverse.gaussian and quasi, so QIC and QICu are wrong | confirmed | high |
| G4 | simulateFit.ts:82, 108, 149 | simulateLm / simulateGlm: residual variance under/overflows: no noise at 1e-200, all NaN at 1e200 | confirmed | medium |
| G5 | svyglm.ts:161-167 | svyglm with an aliased column crashes with a TypeError | confirmed | medium |
| G6 | gee.ts:1087-1103 | geeAnova of a fit with `levels` for the response throws "the response must be numeric" | confirmed | medium |
| G7 | glm.ts:797 | glm matrix form, string y without `levels`: two-character strings are read as (successes, failures) | confirmed | medium |
| G8 | glmNb.ts:894 | glmNbAnova tests fits to different responses (only n is compared) | confirmed | medium |
| G9 | glm.ts:1575 | glmPredict ignores `newoffset` when `newdata` is not given | confirmed | low |
| G10 | glmNb.ts (refit/fitModel, `model.start`) | glmNb's coefficients depend on `start` in the 5th digit | confirmed | low |

## Confirmed findings

### G1
`d = {y:[1,2,4,3,6,5,8,7], x:[1..8], t:[9,1,5,2,7,3,8,4], id:[1,1,2,2,3,3,4,4]}`
`geeglm("y ~ x + offset(sqrt(t))", d, {id:"id"}).coefficients` -> [0.3214, 0.9286], identical to `y ~ x`.
Expected [-1.6859, 0.9064] (`glm` with the same formula; gaussian independence GEE = glm). `offset(I(t*2))` is dropped likewise; an offset column `o = sqrt(t)` gives the right values.
Cause: `splitOffsets`' regex takes only a bare name or `log(name)`; any other offset() stays in meanFormula, `design` puts it in `d.offset`, and geeglmFit never reads `d.offset`. geePredict has the same omission.

### G2
60 clusters, waves 1,2,3; clusters 30-59 lack wave 2 (script p4.mjs).
`geeglm("y ~ 1", d, {id:"id", waves:"w", corstr:"unstructured"}).alpha` -> [0.470, 0.073, 0.062], converged, no warning.
Moments by wave pair at that fit: (1,2) 1.064, (1,3) -0.025, (2,3) 0.062. So alpha(1,2) has absorbed the 30 (1,3) pairs.
Also, 20 complete clusters, the same rows permuted within clusters with `waves` given (p1.mjs): coefficients [2.462, 0.193] become [2.296, 0.822]; ar1 and exchangeable are unchanged, as they must be.
Cause: `pairIndex(j, k, maxSize)` uses positions j, k; `waves` is used only by ar1. `?geeglm`: waves orders the repeated measurements and handles missing ones.

### G3
`geeglm("y ~ x", d, {id:"id", family:"quasipoisson"})`, then geeQIC -> Q 0, QIC 2.364. The same data with "poisson": Q 22.268, QIC -42.17, same coefficients and covariances.
The quasi-likelihood of quasipoisson is that of poisson (likewise quasibinomial and binomial: 0 against -52.29 in p1). Inverse gaussian and quasi also give 0.
Cause: the if/else chain tests only gaussian, binomial, poisson, Gamma; q stays 0.

### G4
`f = lm("y ~ x", {x:[1,2,3,4], y:[1e-200,3e-200,2e-200,5e-200]})`; `simulateLm(f,{seed:1})[0]` -> [1.1e-200, 2.2e-200, 3.3e-200, 4.4e-200], exactly the fitted values.
With y*1e200 (lm or gaussian glm): all NaN. Expected: fitted + sigma*z, scaling with y (glmSummary and glmPredict handle these scales).
Cause: `sum w r^2` (simulateLm) and `fit.deviance` (simulateGlm) are squares out of double range; the sd is formed from them.

### G5
`svyglm([[1,1],[2,2],[3,3],[4,4],[5,5]], [1,3,2,5,4], {weights:[1,2,1,2,1]})` -> "Cannot read properties of undefined (reading '2')".
Expected: NaN/omitted coefficient as glm, or a clear error. A duplicated or constant column (or a full set of dummies) triggers it.
Cause: vcovHC's matrix covers only the estimable columns; se/tValue/vcov index it by all coefficients. When fixing: `dfResidual = n - p` also counts the aliased column (glm's own uses the rank).

### G6
`f = geeglm("y ~ x + t", d, {id:"id", family:"binomial", levels:{y:["no","yes"]}})` (y "yes"/"no") fits; `geeAnova(f)` -> Error "the response must be numeric".
Cause: refitForAnova's options leave out `levels`, and `fit.model.data` holds the raw strings.

### G7
`glm([1,2,3,4,5,6], ["13","31","22","40","51","61"], {family:"binomial"})` returns a fit: y [0.0769, 0.0968, ...], priorWeights [13,31,22,40,51,61] (the strings are concatenated as "1"+"3" = "13", proportion "1"/13).
Other strings give unrelated errors: ["no","ok",...] "all weights are zero", ["0","1",...] "NA/NaN/Inf in 'y'"; booleans "y must be a vector of 0 and 1's". The signature accepts these types (they need `levels.y`).
Expected: an error naming levels.y (or booleans as 0/1, as the formula form).
Cause: any y whose first element is not a number is treated as a two-column matrix: `Array.from("13")`.

### G8
`glmNbAnova(glmNb("y ~ 1",{y:y1}), glmNb("y ~ x",{y:y2,x}))` with y1 != y2 -> lrStatistic 1.39, p 0.238.
Expected an error: the doc says "fits of glmNb to the same responses", a likelihood ratio between different data has no meaning, and glmAnova refuses it (D0464). Different prior weights are not checked either.

### G9
`f = glm("y ~ x + offset(o1)", d, {family:"poisson", offset:o2})`; `glmPredict(f, {newoffset: o2.map(()=>10)}).fit` equals `f.linearPredictors`. Expected an error (the option is documented as "Offset for newdata"). The `else` branches that read it are only reached with newdata.

### G10
y = 30 Poisson-like counts (p3.mjs): `glmNb("y ~ x", d, {start:[0,0]}).coefficients` [1.124039, 0.471676] against [1.12405, 0.4716683] without start; theta equal. The documentation says the iterations go to the maximum.
Cause: `model.start` takes precedence over `etastart`, so the final `fitModel` (epsilon 1e-8) reruns from the user's start instead of from the tight eta.

## The three swept patterns (one line each)
- geePredict: an unknown `type` is taken as "link". geeVcov: an unknown `type` is taken as "robust".

## No fault found
- glm / glmFamily: every family (but negative.binomial and quasi, not in this sweep) x 9 links, with prior weights including zeros and an offset: score equations, deviance, AIC, dispersion, df and standard error agreed with independently written formulas wherever a fit was returned (link errors on impossible combinations only).
- Binomial cbind() against proportions + weights; formula offset + option offset (fit, null deviance, data-frame prediction); aliased columns in glm; naAction "exclude" with a zero weight; gaussian at 1e+-200 (deviance itself leaves the range, as it must).
- glmConfint: limits of the fits above matched direct profiling where my profiling fit could be started.
- glmAnova: sequential table against explicit nested fits, list and reversed list, for Chisq, F, Rao, Cp.
- glmNb: weights, offset, null deviance, theta equal to thetaMl at the fitted means.

## Suspected, not tested or not a finding
- geeAnova: with std.err "jack" the last term uses the jackknife covariance and the earlier terms the refits' san.se (seen: last row differs from the san.se table by design of the code, earlier rows do not). R's rule not checked.
- alpha clamp to [-0.99, 0.99] is documented (D1270), though it also bounds a plausible exchangeable correlation above 0.99.

## Coverage
Read completely: glm.ts, glmFamily.ts (from the interface section on; lines 1-60 are imports/types), glmNb.ts, glmAnova.ts, glmConfint.ts (from line 30), gee.ts, svyglm.ts, simulateFit.ts.
Run: glm, glmSummary, glmResiduals, glmHatvalues, glmRstandard, glmCooksDistance, glmPredict, glmConfint, glmAnova, glmNb, glmNbAnova, thetaMl, geeglm, geeAnova, geeQIC, svyglm, simulateGlm, simulateLm.
Not covered: thetaMd/thetaMm, geePredict, geeSummary, geeVcov (read only); gee userdefined/fixed zcor, jackknife variants and robust/naive values against hand computation; survey strata (svyglm has none); start values and separation beyond reading; independent check of glmNb's log-likelihood; distribution of simulated draws beyond code reading.

Confirmed: high 3, medium 5, low 2.
