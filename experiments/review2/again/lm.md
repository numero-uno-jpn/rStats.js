# Review: linear models, formulas, step, ANOVA helpers (lib/src/models)

All confirmed items were run against lib/rstats.mjs (scripts a.mjs, b.mjs, c.mjs, e.mjs in this folder).
None is explained in docs/differences-from-r.md (grepped by function name and "offset").

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| F1 | step.ts:485 | drop1 (and step) of an lm with offset() in the formula fits y, not y - offset | confirmed | high |
| F2 | carAnova.ts:52 | Anova() type 2/3 with offset(): term sums of squares from y, residual from y - offset | confirmed | high |
| F3 | step.ts:246-249 | step/add1 refits lose the formula's offset() terms (lm and glm) | confirmed | high |
| F4 | aovTables.ts:43-45 | dummyCoef ignores the fit's `levels` option: values attached to wrong levels | confirmed | high |
| F5 | aovTables.ts:43-45 | dummyCoef ignores the fit's `intercept: false` option | confirmed | high |
| F6 | aovTables.ts:465 | seContrast on a weighted fit ignores the weights in w (SE changes when all weights are multiplied by 4) | confirmed | high |
| F7 | aovStrata.ts:171-176 | aov with Error() silently ignores offset() | confirmed | high |
| F8 | step.ts:538,542 | drop1/add1 F and p are NaN for a response times 1e200 or 1e-200 | confirmed | medium |
| F9 | step.ts:503 | add1/step cannot add a term with a call (log(w)): "object 'log(w)' not found" | confirmed | medium |
| F10 | aovTables.ts:446-450 | seContrast matrix form silently ignores surplus rows (rows given per data row, one with NA: misaligned) | confirmed | medium |
| F11 | aovTables.ts:293 | modelTables(type "means") with offset(): means match no cell means | confirmed | medium |
| F12 | aovTables.ts:45-47 | modelTables/dummyCoef of a fit whose `levels` excluded rows: wrong error | confirmed | medium |
| F13 | step.ts:241 | add1 with an unrelated first column of another length: current model not refitted on the common rows | confirmed | medium |
| F14 | aovTables.ts:614 | alias: absolute cut-off 1e-12 reports a dependence coefficient 1e-13 as 0 | confirmed | medium |

## Data used
d = { y:[5.1,7.9,9.2,12.5,13.1,17,18.2,21.9], x:[1..8], w:[2,1,4,3,6,5,8,7], z:[10,20,10,30,20,10,40,20] }, dz = d with yz = y - z.
e = { y:[5.1,4.8,5.5,6.2,6.8,6.1,4.1,3.9,4.4], g: a,a,a,b,b,b,c,c,c, o:[0,0,0,10,10,10,0,0,0] }.

## F1 drop1 with offset
`drop1(lm("y ~ x + w + offset(z)", d), d).deviance` -> [647.455, 61.837, 3.319].
Expected [647.455, 673.075, 666.747] (the identical fit `lm("yz ~ x + w")`; dropping a term cannot lower the RSS 10-fold).
Cause: dropRows calls fitLm(..., fit.y, ...); lmFormulaFit stores y without subtracting the offset. step uses the same rows: from y ~ x + w + offset(z) it ends at "y ~ x + w" (RSS 0.655), while the reference ends at "yz ~ 1".

## F2 Anova with offset
`Anova(lm("y ~ x + w + offset(z)", d)).table` -> x: SS 61.18, F 0.47; w: SS 2.66, F 0.02.
Expected (yz ~ x + w): SS 25.62, F 0.198; SS 19.29, F 0.149. Residual row is 647.455 in both.
Cause: addedSS uses ldexp(fit.y[i], -k); the offset is not subtracted.

## F3 refits drop offset()
`add1(lm("y ~ 1 + offset(z)", d), d, {scope:"~ x + w"}).deviance` -> [673.27, 3.32, 61.84]; expected [673.27, 666.75, 673.08].
glm: d2 = {y:[3,8,9,20,15,30,28,50], x:1..8, w, le: log([1,2,1,3,2,1,4,2])}, poisson.
`step(glm("y ~ 1 + offset(le)", d2, p), d2, {scope:"~ x + w"}).fit` -> formula "y ~ x + w", coef [1.447,0.483,-0.192], deviance 1.815;
`glm("y ~ x + w + offset(le)", d2, p)` -> coef [0.940,0.619,-0.379], deviance 24.54.
`add1(glm("y ~ x + offset(le)"...))` likewise gives 1.815 instead of 24.54.
Cause: formulaOf builds `lhs ~ termLabels`; offset() is not a term.

## F4 dummyCoef and levels
`dummyCoef(lm("y ~ g", e, {levels:{g:["c","b","a"]}}), e)` -> intercept 4.133, g = {a:0, b:2.233, c:1.0}.
Expected {a:1.0, b:2.233, c:0} (intercept is mean of c = 4.133; a mean 5.133). Same with aov().
Cause: frameOf calls design() without the fit's levels (only contrasts are taken from fitOptions), so the coding's reference level differs from the fit's.

## F5 dummyCoef and intercept:false
`dummyCoef(lm("y ~ g", e, {intercept:false}), e).g.values` -> [5.133, 11.5, 9.267].
Expected [5.133, 6.367, 4.133] (the coefficients are the cell means; the "y ~ g - 1" form gives these).
Cause: as F4, the design is rebuilt with an intercept and multiplied by the no-intercept coefficients.

## F6 seContrast with weights
g = [e.g=="a", e.g=="b"]. `seContrast(lm("y ~ g", e), g)` -> 0.2708; with weights all 4 -> 0.5416.
Same estimates and same variance; expected 0.2708 both times.
weights [1,1,1,9,9,9,1,1,1]: got 0.5728; expected sigma*sqrt(1/3 + 1/27) = 0.4270 (w'yhat is the difference of the two group means).
Cause: sigma (weighted scale) times ||Q'w||, Q of sqrt(W)X; it should be ||Q' W^-1/2 w||. (I do not know what R does for weighted fits.)

## F7 aov Error() and offset
e plus id = 1,2,3,1,2,3,1,2,3. `aov("y ~ g + offset(o) + Error(id)", ...)`: Within g SS 7.509, F 25.4.
`aov("y - o ~ g + Error(id)")` (column y-o): SS 138.18, F 467.5. 7.509 is the SS of y itself; without Error() the offset is honoured.
Cause: aovStrata.ts takes dt.y and never reads dt.offset.

## F8 drop1/add1 at extreme scale
x=1..9, z=[2,1,4,3,7,5,6,9,8], y=[2.1,3.5,7,7.4,12,11.1,13.9,18,17.2]; y*1e200 and y*1e-200.
`drop1(lm("y ~ x + z", d), d, {test:"F"})` -> statistic and pValue all NaN (also test "Chisq", and add1).
Expected the values at scale 1: F 68.63, 36.31 (F is scale free; anova() gives it at these scales). No warning.
Cause: testColumns uses RSS values that overflow to Inf or underflow to 0 (only logDev is kept safe).

## F9 add1 with a call in scope
`add1(lm("y ~ x", d), d, {scope:"~ x + log(w)"})` -> Error "object 'log(w)' not found" (step with that scope too).
Expected a table: lm("y ~ x + log(w)", d) is valid. Cause: addRows passes the labels of the new variables to modelFrame, which does not evaluate calls.

## F10 seContrast matrix rows
eNa = e with a first row y NaN, g "a" (9 rows used). m = one row per DATA row: [[0], then -1/3 for a, 1/3 for b, 0 for c].
`seContrast(lm("y ~ g", eNa), m)` -> [0.1563]; expected 0.2708, or an error for 10 rows against 9 observations.
Cause: `fit.rows.map((_, i) => m[i][j])` takes the first 9 rows without checking the length. (The group form takes data rows, so the confusion is likely.)

## F11 modelTables means with offset
`modelTables(aov("y ~ g + offset(o)", e), e, {type:"means"}).tables.g.values` -> [8.467, -0.300, 7.467].
Cell means of y are [5.133, 6.367, 4.133], of y - o [5.133, -3.633, 4.133]; the output is neither.
Cause: grand = mean(fit.y) (with offset) added to projections of y - offset.

## F12 excluded levels
`dummyCoef(lm("y ~ g", e, {levels:{g:["a","b"]}}), e)` and modelTables -> RangeError "'data' does not give the rows of the fit", although e is the fit's data. Cause as F4.

## F13 add1 and an unrelated column
m = {meta:["a"], y, x:1..8, w:[2,NaN,4,3,6,5,8,7]} (y = d2.y).
`add1(lm("y ~ x", m), m, {scope:"~ x + w"})` -> <none> deviance 230.15 (all 8 rows) beside w's 99.38 (7 rows), with the warning "using the 7/8 rows"; without `meta`: <none> 223.97.
Cause: nAll = length of the first column; restrict() then picks no column. (lm itself accepts such data.)

## F14 alias threshold
d = {y:[1,3,2,5,4], x1:1..5, x2: x1*1e-13}. `alias(lm("y ~ x1 + x2", d)).complete.values` -> [[0, 0]]; expected [[0, 1e-13]] since x2 = 1e-13 x1.
Cause: `Math.abs(s) < 1e-12 ? 0 : s`, not relative to the columns' scale.

## Coverage
Read completely: lm, formula, formulaExpr, modelMatrix, modelFrame, formulaPredict, ddLeastSquares, ddMatrix, step, naAction, naFail, aovTables, anovaSequential, carAnova (.ts). aovStrata.ts only by grep (for F7).
Run: lm, confint, predict, modelMatrix (incl. poly, bs, ns, scale, log, factor), step, stepAIC, drop1, add1, extractAIC, anova, aovSummary, Anova, proj, modelTables, seContrast, replications, alias, dummyCoef, naResid.
Agreed with independent calculation: weighted lm coefficients/SE/sigma, predict SE, scale 1e±200 and 1e8 for lm/anova/Anova/predict, poly orthonormality, bs partition of unity, safe prediction, proj column sums, extractAIC.
No fault found in ddLeastSquares, ddMatrix, formula, modelFrame, naFail (modelFrame/ddMatrix were not probed separately).
Not covered: independent de Boor check of bs/ns values; glm paths of step beyond offset; modelTables/proj/seContrast for Error() strata.

Confirmed: high 7, medium 7, low 0.
