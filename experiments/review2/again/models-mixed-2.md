# Second reading: mixed-model follow-up functions (lib/src/models)

`D` below is the data of `d.mjs` in this folder (48 rows, 8 groups g; y, x = 0..5, a two-level, w, o). W = w=1 for rows 0-23, 100 for rows 24-47.

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| 1 | mixedSimulate.ts:556-559 | simulateGlmer ignores prior weights for Gamma and gaussian; bootMerGlmer / confintGlmer(boot) give wrong intervals (Gamma .sigma interval excludes the estimate 3x over) | confirmed | high |
| 2 | lmerTest.ts:132 | Satterthwaite df wrong or NaN at y*1e-80, "matrix contains NaN" error from y*1e-100 to 2^-500 | confirmed | medium |
| 3 | lmerStep.ts:146-148 (lmOf) | residual SS not scaled: ranova LRT NaN with p = 1 (y*1e-170) or p = 0 (y*1e155) | confirmed | medium |
| 4 | lmerStep.ts:120-122, 593 | lmerStep's `model` loses naAction and gets row numbers of a subsetted copy; lmerAnova(fit, step.model) errors | confirmed | medium |
| 5 | mixedConfint.ts:129-131, 350 | singular random-slope fit: profile limits of the intercept are NaN (85 s), though they exist; found at another scale of y | confirmed (cause suspected) | medium |
| 6 | mixedBoot.ts:133 | weighted lmer with a weight-0 row: a per-row statistic fails in every replicate | confirmed | medium |
| 7 | lmerTest.ts (krTTest), mixedConfint | y*1e155..1e170: Kenward-Roger SE NaN, no warning; profile CI all NaN (warned) at 1e160 | confirmed | low |

## 1. simulateGlmer and prior weights
`f = glmer("y ~ x + (1|g)", D, {family:"Gamma", link:"log", weights:W}); confintGlmer(f, {method:"boot", nsim:40, seed:1})`
Got: f.sigma 0.507; .sigma interval [1.66, 3.76].
Expected: an interval around 0.51. Model Var(y_i) = sigma^2 mu^2 / w_i (gaussian: sigma^2 / w_i).
Also: 2000 simulations (useU) give relative sd 0.5247 at w=1 and 0.5249 at w=100 (should differ 10x); gaussian: the same absolute sd at both. gaussian/log: all 10 bootstrap replicates fail (warned), confint all NaN. A weight-0 gaussian row gets a number (simulateLmer gives NaN).
Cause: `shape = 1 / (p.sigma * p.sigma)` and `rnorm1(m, p.sigma)` without weights[i]; the inverse.gaussian and binomial branches and simulateLmer (D1568, "as the model says") and simulateGlm use them. No test compares a weighted Gamma or gaussian glmer simulation with R; R may do the same as here for one of them, but that is not documented.

## 2. Satterthwaite at small scale
`d = {...D, y: D.y*s}; f = lmer("y ~ x + (1|g)", d); lmerSummary(f).df`
s=1, 1e-60, 1e-70, 1e150, 1e-160: [7.782955535, 39.1749113]. s=1e-80: [7.777011, NaN] (silent). s=1e-100, 1e-150, 2^-501: Error "the matrix contains NaN or infinite values" (lmerSummary, lmerContest, lmerAnova, lsMeans, lmerStep).
Expected: df do not depend on the unit of y. Cause: y is rescaled only when top > 2^500 or < 2^-500; the derivatives in sigma (about sigma^-4) overflow long before that.

## 3. ranova's linear-model log-likelihood
`ranova(lmer("y ~ x + (1|g)", {...D, y: D.y*s}))`: [LRT, logLik, p] of the reduced row: s=1: [65.45, ..., 5.96e-16]; s=1e-170: [NaN, NaN, p=1]; s=1e155, 1e170: [NaN, NaN, p=0].
Expected: LRT 65.45 at every scale (the mixed fit itself is right there). lmerStep uses these p-values. Cause: `rss = sum v*v` under/overflows (no scaling), pgamma of Math.max(NaN, 0).

## 4. lmerStep's returned model
y with NaN at rows 1 and 7: `f = lmer("y ~ x + o + (1|g)", d, {naAction:"exclude"}); s = lmerStep(f)`
Got: f.rows [0,2,3,...], s.model.rows [0,1,2,...]; lmerPredict(f) 48 values, lmerPredict(s.model) 46; s.model.dataUsage nInput 46 (48 rows given); lmerAnova([f, s.model]) -> "all models must be fit to the same data object" (also without naAction).
Expected: predictions of the final model aligned with the data given, and comparable with the starting fit. Cause: refitInputs drops naAction and fits with `subset: fit.rows`. (When nothing is eliminated the model is the input fit, so the two cases differ.)

## 5. Profile limits of a singular fit
`f = lmer("y ~ x + a + (x|g)", D)` (theta [2.73, 0.023, 0]); `confintLmer(f, {parm:"(Intercept)"})` -> lower NaN, upper NaN, "NAs detected in profiling", 85 s. In a run with parm also .sig01: its upper NaN too.
Expected: limits about 9.2205 and 13.14: ML refits of `y - b0 ~ 0 + x + abn + (x|g)` give deviance increase 3.8414 at b0 = 9.2205 and 3.41 / 4.03 at 13 / 13.2. With y*1e6 the lower limit comes out as 9.220517e6.
Suspected cause: correlation at the boundary +-1 starts at atanh(1-1e-12) where finite differences are flat, the minimiser does not converge and profileAt returns Infinity. With y*1e150 other limits (.sig01, .sigma lower) become NaN.

## 6. Bootstrap with a weight-0 row
`f = lmer("y ~ x + (1|g)", D, {weights: w with w[5]=0}); bootMerLmer(f, m => lmerPredict(m).fit, {nsim:5, seed:1})`
Got: failures 5/5, "the statistic returned 47 values, not 48" (warned). Expected: 5 replicates of 48 values (the fit has 48). Cause: the simulated response of the row is NaN, so the refit drops the row as missing.

## 7. Very large y
`lmerSummary(f, {ddf:"Kenward-Roger"}).stdError` at y*1e155 or 1e170: [NaN, NaN] without warning (krTTest forms l'Vl unscaled); Satterthwaite is right. lsMeans standard errors are NaN too at y*1e160 for a random-slope model.

## Checked without fault
Run against independent calculations: lmerPredict/glmerPredict (hand sums, Henderson se.fit with weights, row reversal, newdata = fit rows, reForm on nested terms), confintLmer/Glmer profile of a nonsingular fit (glmer: offset refits), Wald, scale 1e+-150 on nonsingular data, simulate (naAction exclude, newdata = data), bootMer with naAction exclude, ranova against weighted/offset least squares by hand, lsMeans pairwise on balanced data, weights 0 = rows removed (summary, KR, anova, ranova, confint), row permutation, glmerSummary and glmerAnova (last row = z^2), kenwardRoger on ML vs REML fit. The three patterns swept elsewhere: none noticed.

## Coverage
Read (code; most doc comments skipped): all 13 files of the task. Not run: the doc examples; mixedSubset and mixedControl options (read only); lmerHypotheses directly (not exported; through lmerAnova III); semiparametric bootstrap beyond one run. lmer.ts/glmer.ts and the helpers were not read.

Confirmed: 1 high, 5 medium, 1 low.
