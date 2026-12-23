# Review: mixed models (lmer / glmer and their core)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | lmer.ts:361-381 (minimiseCriterionScaled) | lmer starts theta at 2^-e (e = exponent of max abs of the column of Z), not 1, and can return a non-global local minimum | confirmed | high |
| M2 | glmer.ts:627-679 (two-stage d0 → d1) | glmer returns theta = 0 ("singular") although a lower deviance exists at theta > 0 (gaussian/inverse; also a second basin in inverse.gaussian/identity) | confirmed | medium |
| M3 | lmer.ts:771-825 / minimiser | noise 1e-6 of the between-group spread (theta ~ 5e6): theta 0.5 % and sigma 0.1 % off, no warning; at 1e-8 "fitted exactly" error | suspected | low |
| M4 | lmer.ts:654-682, glmerDeviance.ts:234 | factor level present only in weight-0 rows: "fixed-effects matrix ... is not positive definite" instead of dropping the column | confirmed (the error), expected behaviour unsure | low |

## M1
```js
const d={y:[0.1557,0.0864,4.9191,2.1008,0.856,-0.1263,0.9951,-0.4028,3.7069,-0.111,0.8518,4.5594,-0.5847,-1.2282],
 x:[0.566,2.229,9.007,0.445,1.483,9.491,0.265,0.144,4.498,1.355,0.419,1.348,1.907,0.77],
 g:["g0","g1","g2","g3","g0","g1","g2","g3","g0","g1","g2","g3","g0","g1"]};
lmer("y~x+(0+x|g)",d,{REML:false})            // theta 0.2368, deviance 53.3187, slope SD 0.326, sigma 1.379
lmer("y~x+(0+x|g)",d,{REML:false,start:[1]})  // theta 1.3255, deviance 52.0284, slope SD 1.182, sigma 0.892
```
Expected: the second (lower deviance, checked with the explicit marginal covariance; no warning in the first). On a grid: 0.237→53.319, 0.4→53.347 (barrier), 1→52.23, 1.33→52.03.
Cause: the columns of Z are divided by 2^e (here e = 3) and the minimisation starts at theta' = 1, i.e. theta = 0.125. lme4's start theta = 1 is tried only if the first result has a diagonal element exactly 0 (line 374). Restarts remove whole terms only, so a one-term model has none. Any predictor with max abs >= 2 is affected (also x||g and x|g). Scaling x by a constant does not help: the effective start scales with it.
Frequency: (0+x|g), REML, x mostly in 0..2 with some up to 10: 9 of 6000 random data sets worse than start [1] (criterion up to 3.3 higher), 2 the other way. So the fix is to try both starts and keep the lower.
glmer does not do this (its start is theta = 1 in the data's units).

## M2
```js
const d={y:[3.293,2.643,1.639,3.522,3.774,3.216,2.758,3.293,2.497,3.14,2.263,2.642],
 x:[1.728,1.104,0.034,1.958,1.839,1.438,0.938,1.194,0.433,1.343,0.298,1.124],
 g:["g0","g0","g0","g1","g1","g1","g2","g2","g2","g3","g3","g3"]};
glmer("y~x+(0+x|g)",d,{family:{family:"gaussian",link:"inverse"}})  // theta [0], -2logLik 0.78834, singular
// start:{theta:[0.0585],fixef:[0.4960,-0.1280]}                     // theta [0.0585], -2logLik 0.74630
```
Expected theta 0.0585: own Laplace deviance, profiled over beta: 0 → 0.788, 0.02 → 0.934, 0.0585 → 0.746, 0.08 → 0.999. start:{theta:[1]} or [0.06] without fixef also give 0.
Cause: the nAGQ = 0 stage ends at theta 0, and stage 2 starts there; theta = 0 is stationary and locally minimal, and one-term models have no restart from inside.
Same class: inverse.gaussian/identity (random data set 32 of g1.mjs/g.mjs) returns theta 4.562, -2logLik 105.507; theta 2.707 gives 105.412, also with start at 2.707. lme4 may stop at the same points; the claim violated is "the exact minimiser".

## M3
6 groups of 5, y = u_g + x + eps*N(0,1), y~x+(1|g) (l2.mjs). theta*eps and sigma/eps at eps 1e-2, 1e-4: 5.1928/0.83308, 5.1951/0.83308; at 1e-6: 5.1678/0.83387, where the limit is constant; 1e-8: Error "criterion decreases without bound", although the fit is not exact.

## M4
y 30 values, f = "c" in rows 0-2 and "a"/"b" elsewhere, weights 0 in rows 0-2: lmer("y~f+(1|g)",...) and glmer(poisson) both give that Error. Aliasing is decided on X before the weights (mixedStructure.ts:477).

## Patterns swept elsewhere
lmer, glmer: none noticed (unknown keys rejected, weights/offset lengths checked, null weight/offset is missing); unequal data column lengths not tested.

## Coverage
Read completely: lmer.ts, glmerDeviance.ts, mixedDeviance.ts, mixedMinimiser.ts, glmerGradient.ts, mixedDerivatives.ts, glmerFamily.ts, glmerStructure.ts, mixedStructure.ts; glmer.ts from line 225 to the end (lines 1-224, imports and option types, only in part).

Run and found right:
- lmer REML/ML criterion, beta, sigma against the explicit marginal likelihood: intercept, correlated, ||, no intercept, nested, crossed, two terms; weights and offset. Multi-start search: no better point except M1 (and one (x|g)+(1|h) case with a far minimum at theta ~ 12 that neither lme4's start nor the default finds; not counted).
- lmer: fitted/residuals/ranef by row, response scale 1e±8 and 1e±200, mean +1e8, row order, group labels, NA rows, weight-0 rows, offset() in the formula, aliased column; factor slopes multi-start (979 sets); Satterthwaite df of lmerSummary against finite differences (mixedDerivatives).
- glmer Laplace value against own computation for binomial (logit, probit, cloglog, cauchit, log), poisson (log, sqrt, identity), Gamma (log, inverse, identity), inverse.gaussian (all four), gaussian (log, inverse), scalar term; optimality by multi-start (only M2). Some non-canonical links often end in PIRLS or minimiser errors (loud, not counted).
- glmer nAGQ = 25 against numerical integration (binomial logit, poisson log, with weights and offset); offsets in several forms, row order, numeric groups, NA rows, weight 0; binomial response forms (cbind, proportions, 0/1, boolean, strings, levels reversed, zero trials); logit/poisson multi-start for (x|g), (x||g), (1|g)+(1|h), (0+x|g), 270 sets each: no better point.

Not covered: AGQ for links other than canonical; glmer correlated/crossed values against an independent integral (only multi-start within the library); extreme-scale branches; conditional variances; group with one observation as a separate test.

Scripts are in this folder (h.mjs, g.mjs, t*.mjs, g*.mjs, l*.mjs, e.mjs).

Confirmed findings: high 1, medium 1, low 1 (plus 1 suspected, low).
