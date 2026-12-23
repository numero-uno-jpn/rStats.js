# Review of the linear-model part of src/models (all run on lib/rstats.mjs; scripts t1-t5.mjs here)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| M1 | step.ts:246-249, 275 | step/stepAIC/add1 rebuild formulas from term labels only: offset() is lost in every refit (lm and glm) | confirmed | high |
| M2 | step.ts:485 | drop1 of an lm fit with offset() fits y, not y - offset | confirmed | high |
| M3 | carAnova.ts:43-52 | Anova type II/III of an lm fit with offset() uses y, not y - offset (F 1461 for 1.94) | confirmed | high |
| M4 | formulaExpr.ts:126-127 | a data column named T or F inside a call (log(T), I(T^2), Surv(T, s)) is read as TRUE/FALSE | confirmed | high |
| M5 | aovTables.ts:43-45 | dummyCoef ignores the fit's `levels`: values attached to the wrong level names | confirmed | high |
| M6 | formulaPredict.ts:92-94 | predict (and emmeans) of a fit with "" as a string level throws "levels ... cannot contain a missing value" | confirmed | medium |
| M7 | step.ts:503 | add1/step with a scope term that is a call new to the model (log(z), I(z^2)): "object 'log(z)' not found" | confirmed | medium |

Data used by M1-M3: d = {y:[12,14,19,22,30,29,37,41,44,52], x:[1..10], z:[3,1,4,1,5,9,2,6,5,3], o:[10,9,14,18,25,22,33,35,38,47]}; full = lm("y ~ x + z + offset(o)", d), rss 6.99985.

**M1** `add1(lm("y ~ x + offset(o)", d), d, {scope:"~ x + z"})` gives deviance [11.806, 23.72], sumOfSq -11.92 (adding a term cannot raise the RSS). Expected the z row to be 6.99985, sumOfSq 4.806.
glm: g = {c:[3,5,7,12,14,22,25,31,40,44], x, z, e:[1,2,1,3,2,4,3,4,5,4]}; `step(glm("c ~ x + z + offset(log(e))", g, {family:"poisson"}), g).fit.formula` is "c ~ x" (deviance 3.446, a fit without the offset). The correct move is to "c ~ x + offset(log(e))" or none: drop1 of the same fit (correct for glm) gives deviance 5.526 without z, 5.356 full.
Cause: formulaOf joins termLabels; offsets are not terms, so refitTerms loses them.

**M2** `drop1(full, d)` gives RSS without x 1484.40, without z 27.59. Expected (explicit fits) lm("y ~ z + offset(o)") 8.9435 and lm("y ~ x + offset(o)") 11.8061. Cause: `fitLm(..., fit.y, ...)` with no offset subtracted (the glm branch is right).

**M3** `Anova(full).table` x: [1460.67, 1, 1460.70, 2.2e-9]; z: [3.864, 1, 3.86, 0.090]. Expected SS = 8.9435-6.9999 = 1.944 (x), 11.8061-6.9999 = 4.806 (z); anova(reduced, full) gives exactly these (F 1.944, 4.806). Cause: addedSS takes fit.y; the residual SS (from the fit) is of y - offset.

**M4** d = {y:[2.1,3.9,6.2,7.8,10.1,11.8], T:[1,2,3,4,5,6]}. `lm("y ~ log(T)", d).coefficients` = [6.983, NaN]; modelMatrix("y ~ I(T)", d).colNames = ["(Intercept)","I(TRUE)TRUE"]; `lm("log(T) ~ y", d)` = [0, 0] (response constant log(TRUE)). No warning. `coxph("Surv(T, status) ~ x", ...)` throws "variable lengths differ (found for '(time)')" (same data renamed U fits). Expected: the column, which shadows the constant T in R. Cause: parseExpr turns the names T and F into booleans before the data are looked at (`pi` is handled correctly in columnValue).

**M5** g = {y:[5,6,9,10,20,23], g:["a","a","b","b","c","c"]}; f = lm("y ~ g", g, {levels:{g:["c","a","b"]}}) (coefficients 21.5, ga -16, gb -12). `dummyCoef(f, g).g` = names [a,b,c], values [0,-16,-12], i.e. a = 21.5; the mean of a is 5.5. Expected names [c,a,b] with values [0,-16,-12]. Cause: frameOf calls design() without the fit's levels (formulaInfo.xlevels), so codes and names are in sorted order. modelTables uses the same frameOf, but its values and names agree (only the order differs from the fit's).

**M6** e = {y:[1,2,3,4,5,7], g:["","","a","a","b","b"]}; `predict(lm("y ~ g", e), {g:["a",""]})` and `emmeans(lm("y ~ g", e), "g")` throw RangeError "levels of 'g' cannot contain a missing value". lm itself fits, and D1488 says "" is an ordinary level when no `levels` is given. Expected [3.5, 1.5]. Cause: predictionMatrix passes xlevels to design as `levels`, where "" is refused.

**M7** `add1(lm("y ~ x", d), d, {scope:"~ x + log(z)"})` and `step(..., {scope:"~ x + I(z^2)"})` throw "object 'log(z)' not found" / "'I(z^2)'". Expected the table (lm("y ~ x + log(z)", d) fits). Cause: addRows passes call labels as column names to modelFrame to find the complete rows.

## Swept patterns (one line each)
- drop1/add1: `test` other than "F"/"none" (for example "f" or "junk") is taken as "Chisq" (step.ts:632, 670).
- seContrast (matrix form): contrast rows beyond the rows of the fit are ignored without a check (aovTables.ts:450).

## No fault found
lm.ts (matrix and formula forms, weights 0, missing rows, naAction omit/exclude with naResid, predict with one row / reordered / missing values), formula.ts (operators, removal, nesting, no intercept, coding of numeric:factor), modelMatrix.ts, modelFrame.ts, safe prediction of poly (one and two variables), ns, bs, scale, log, factor(), naAction.ts, naFail.ts, anovaSequential.ts (offsets too), ddLeastSquares.ts, ddMatrix.ts.

## Coverage
Read completely: lm, formula, formulaExpr, modelMatrix, modelFrame, formulaPredict, step, naAction, naFail, aovTables, anovaSequential, carAnova, ddLeastSquares, ddMatrix.
Run: lm, predict, modelMatrix, naResid, coxph, emmeans, drop1, add1, step, anova, Anova, dummyCoef, modelTables, glm.
Not run: stepAIC (same search as step, so M1 and M7 apply by the code), extractAIC, aovSummary, proj, seContrast, replications, alias, confint; step with aliased columns or scale > 0; huge/tiny scales; poly against a textbook basis (only refit consistency).

Confirmed: 5 high, 2 medium, 0 low.
