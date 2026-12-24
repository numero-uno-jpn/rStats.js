# mixed: independent review of diff/mixed.diff

Scripts are in this folder; run `fnm exec --using=v24.19.0 -- node <script>`. `lim.sh SECS script args` stops after SECS.

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| M1 | models/coxme.ts (sparseSlopeFactor; grid of the search) | coxme with >= 50 groups and (1 + x \| g), x not near 0 (age 60 +- 10, a year): does not end (> 500 s) with the default `sparse`; 49 groups, or `sparse: false`: 1-5 s | confirmed | high (hang on ordinary data) | incomplete repair (1.49.1 the same) |
| M2 | models/emmGrid.ts:797-819 (nullBasisOf(probe.xFull)) | emmeans / lsMeans of lmer and glmer: a factor level that occurs only in rows of weight 0 makes EVERY mean NaN | confirmed | medium | incomplete repair (the fit was an error in 1.49.1; lm and glm were repaired) |
| M3 | models/lmer.ts minimiseCriterionScaled; mixedBasis.ts:FAR_ORIGIN | lmer (x \| g), mean/sd of x between about 10 and 500: small data end in a higher local minimum (or miss "decreases without bound") that the same fit on centred x, or on x with mean/sd > 500, avoids | confirmed | medium (n 9 to 23; none in 94 data sets of 10-29 groups) | incomplete repair |
| M4 | models/glmer.ts further starts (`exponents.theta.some(v => v !== 0)`) | glmer Gamma inverse, (x \| g): the estimate still depends on the unit of x (logLik -19.173 singular at x, -17.806 at 12 x) | confirmed | low (1 of 236) | incomplete repair (1.49.1: error) |
| M5 | models/mixedBasis.ts:FAR_ORIGIN = 2e-3 (glmer) | glmer (x \| g): Hessian standard errors off by up to 2 % for mean/sd of x 200-500, exact again above 500 (basis) | confirmed | low | incomplete repair |
| M6 | models/mixedSimulate.ts simulateLmer (newWeights) | simulateLmer(newdata) of a fit with weights "w": error if newdata has no column w; 1.49.1 simulated | confirmed | low (new error; may be intended, as simulateGlmer) | new |
| M7 | models/lmerHypotheses.ts typeIII | type III F of h in y ~ x*f*h depends on the unit of x where x is constant in a level of f (0.000055 at x, 0.0061 at 8x, 0.099 at x/1000) | confirmed | low | older (the same in 1.49.1) |

## M1
`./lim.sh 35 d6.mjs N 1 60 60 10` (60 groups of 4 rows, x ~ N(60, 10), `coxme("Surv(t,e)~x+(1+x|g)", d)`): no end in 35 s, seeds 2 and 3 none in 20 s.
`./lim.sh 20 d6.mjs N 1 60 60 10 f` (`{sparse: false}`): b 0.02918, se 0.00914, sd 1.90157 0.02735 in 4.3 s; `N 1 49 60 10` (49 groups): 4.8 s.
x + 2000 with sd 1 and 60 groups (d5.mjs N 1 2000 60): stopped after 500 s without a result; the same data with x around 0: 1.8 s, and with `sparse: false` at + 2000: b 0.44886, sd 0.28338 in 1.3 s, equal to x around 0. x + 5 and x + 20 do not end either.
Why it ought to work: 49 groups and the exact Laplace give the invariant answer at once. The claim "a random slope on a covariate ... far from 0 ... now the fit of the centred and scaled covariate" holds only below 50 groups.
The suspected reason (not proved): the elements dropped by the sparse approximation are those of the columns as given (sparseSlopeFactor), so the criterion searched is that of uncentred columns.

## M2
`node c2.mjs`. y ~ x + f + (1|g), 48 rows, f in a, b, c, one row of weight 0 with f = "zz":
lmer emmeans(f): a, b, c, zz all NaN (SE too); lsMeans all NaN; glmer (Gamma log) the same. lm on the same data 1.08984, 1.12525, 1.21071, NaN; glm likewise. With the row removed lmer gives 1.07555, 1.11353, 1.20457.
Right: the row has no information, the fit equals that without it (fixef equal to 1e-14, c1.mjs), and a, b, c are estimable from (Intercept), fb, fc. The null basis is taken from X of all rows, in which the dropped column fzz is no combination of the others; it must be taken from the rows of positive weight, as for lm.

## M3
`node a2.mjs 1,75,94,158,63` (data by `gen(seed)`), x shifted by c. The model with (x | g) and x (or x * f) fixed is the same for every c, so the lowest criterion found at any c is attainable at all.
Seed 94, n 11, y ~ x + z + (x | g), REML: REMLcrit 39.61507 (sigma 0.617, slope 0.843) for c = 0, 20, 900, 2000; 41.34709 (sigma 1.552, slope 0.582) for c = 50, 100, 200, 400.
Seed 1, n 23, y ~ x*f + (x | g), ML: deviance 97.24839 at c = 0, 20, 2000; 99.22966 at c = 50 to 900.
Seed 75, n 14: 28.33 against 43.15. `node a3.mjs`: 3 % of small data sets. 1.49.1 returned the higher minimum in most of them, also at c = 0.
The bases (farOriginBases) are used only beyond mean/sd 500; using them (or trying one start on them) from about 10 would do it.
Also (`node k1.mjs`): where X and Z together fit y exactly (rank n) the error "decreases without bound" comes at c = 0 and 3000 but a fit is returned at c = 20 and 400 (seeds 1055, 1075, 1125, 1149, 1175; seed 1127 returns deviance -63.4 with sigma 0.000).

## M4
`node g3.mjs one`. glmer("y~x+(x|g)", d, {family: "Gamma", weights: "w"}), 39 rows of positive weight. x times 1, 2, 4, 30, 1000: logLik -19.172934, theta (0.964, -0.378, 0), singular. x times 0.01, 12, 100, 365, 1e5: -17.806309, not singular. Started from the second point the unscaled fit gives -17.806309 too (all means positive, minimum 0.44), so that is the better estimate of the same model. The doc of glmer says the estimate "does not depend on the unit of a random-slope covariate". `node g3.mjs all 1000`: 0 of 104 others.

## M5
`node c4.mjs`: seed 3 (binomial), se of x: 0.53854 at c = 0 and 600; 0.53764 at 200, 0.53617 at 300, 0.54304 at 480 (0.8 %); logLik equal to 6 decimals. c3.mjs seed 54 at c = 300: SE of emmeans 1.0558 for 1.0771 (2.0 %). The model is the same, so the SE must be equal. A limit of about 2e-2 instead of 2e-3 would remove it.

## M6
`node e2.mjs`: simulateLmer(lmer("y~x+(1|g)", d, {weights: "w"}), {newdata: {x, g}, seed: 1}): RangeError "newdata must have the column 'w' (the prior weights)"; 1.49.1 returned numbers with sigma for every row. Weights given as an array still simulate.

## M7
`node f2.mjs`. A test of h cannot depend on the unit of x. The unweighted projection on the rows of the coefficient matrix mixes entries of size 1 with entries of the size of x. 1.49.1 gives the same numbers up to x 1e5 (at 1e6 the new version repairs all other rows). Perhaps lmerTest's own behaviour; not checked against R.

## Tested without a fault
- lmer change of coordinates (a1, b1, c3, j1): x + 100 ... 2.46e6 and units 1e-6 ... 1e6, 1 to 3 columns, two grouping factors, x*z, x + I(x^2), weights (0 too), offset, missing rows, REML and ML: criterion, sigma, fixed effects and whole vcov carried back, predictions with SE, Satterthwaite and Kenward-Roger df, joint F, types I-III, ranova, lmerStep, emmeans, emtrends, conditional simulation, fits from `start`, bootstrap: equal to 1e-3 or better (the largest at 2.46e6 is rounding of the shift).
- glmer the same (binomial, poisson, Gamma log, gaussian log; nAGQ 0, 1, 7), and 1042 random data sets against 1.49.1: never a lower logLik, no new error (2.4 to 2.8 times slower).
- Rows of weight 0, or with a missing weight, offset, response, covariate or factor, against rows removed (915 data sets, lmer and 4 glmer families): all equal but M2.
- lmer with group sd 1 to 1e5 times the residual sd against the closed form of the balanced design: right (1.49.1 had errors); one error in 25 at 10^5.5.
- confintLmer at correlation 1: limits checked by an own profile likelihood (3.84149 at the new limit, 3.648 at the old).
- coxme below 50 groups: shift and unit, 3-column terms, offset (= shift of the coefficient), strata, - 1, vfixed, vinit, weights against duplicates, nested labels with "/", missing rows; coxmeAnova with strata, offset, missing rows, reversed order, coxph fits.
- Calls in random terms, name clashes (G "2" with G2) in fit, predict, reForm, anova and emmeans; lsMeans of factor(n); scale() with dropped rows and subset in ranova and lmerStep; finalModel in lmerAnova.
- kenwardRoger's W carried back from x + 20000 (m1.mjs).
- simulateGlmer dispersion with weights (moments of 20000 draws), joint tests of different units, dependent rows, control's singular tolerance, binomial identity with a row of weight 0, Gamma inverse starts.

## Not reached
- confintGlmer profile, and confintLmer profile for x far from 0: no end in 40 s at x + 300 and x + 2000 (n 36; some fits near 0 take over 25 s in both versions). 1.49.1 does not end in 50 s there either (`./lim.sh 50 e4.mjs O 5 300 1`), so it is an older fault, incompletely repaired: the profile is still searched in the given columns.
- control.iterMax of coxme, `sparse` with other values, counterfactual emmeans, nested bootstrap intervals, columns beyond 2^500.
- No comparison with R (not allowed here).
