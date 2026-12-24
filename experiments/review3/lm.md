# Part "lm": review of 1.49.2

All "confirmed" rows were run (scripts t1.mjs to t10.mjs in this folder). Paths are under lib/src/models/. "R same" is from memory of R's behaviour, not run.

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| L1 | aovTables.ts, modelTables, `grand + parts` (l.314) | `modelTables(type "means")` of a fit without intercept adds the grand mean twice | confirmed | high | older |
| L2 | step.ts dropRows (~l.485); same columns in carAnova.ts | `drop1`/`step`/`stepAIC` without intercept: dropping the first factor leaves the other factor's contrast columns only: wrong RSS, AIC, F, p; `step` picks a worse model | confirmed (Anova: suspected) | medium | older (R same) |
| L3 | formulaExpr.ts arith / asCmp (l.360) | a boolean column compared with "TRUE"/"FALSE" is never equal | confirmed | medium | older |
| L4 | modelMatrix.ts evaluateCalls ctx (l.274) | option `levels: { g: [...] }` ignored without a warning for `factor(g)`, `I(g == "a")` | confirmed | medium | older |
| L5 | anovaSequential.ts:206 comparisonTable | F test for models with different `offset()`, which are not nested | confirmed | medium | older (R same) |
| L6 | step.ts:346 criterionOf, noneRow, candidateRow | rows of weight 0 count in n of the lm AIC: another model is selected than without them (glm differs) | confirmed | medium | older (R same) |
| L7 | formulaPredict.ts predictionMatrix (l.93) / modelMatrix.ts design | `factor(g)` with a level only in dropped rows: predict, glmPredict, emmeans stop | confirmed | medium (wrong error) | older |
| L8 | formulaExpr.ts exprVariables (l.204) | positional `T`/`F` in a call (`scale(x, F)`, `I(x > 3 & T)`): emmeans, refGrid, emtrends, jointTests stop: "variable 'F' not found" | confirmed | medium (wrong error) | NEW |
| L9 | modelMatrix.ts usedRowCount (l.249) | Int32Array newdata: number of rows from an unrelated first column: extra NaN rows, or a wrong error with a call | confirmed | low | NEW (was refused) |
| L10 | step.ts restrict (~l.267) | Int32Array columns are not cut to the rows used: add1/step stop with "variable lengths differ" | confirmed | low | NEW (was refused) |
| L11 | modelFrame.ts weights (l.223) | `""` in a weights COLUMN given by name is a TypeError; the same weights as an array drop the row | confirmed | low | sibling missed in 1.49.2 |
| L12 | formulaExpr.ts evalPoly | `poly(x, z, 2, raw=TRUE)` fits one row without a warning | confirmed | low | older |
| L13 | formulaExpr.ts arith | `factor(g) < "b"` compares text; R gives NA with a warning | confirmed (R from memory) | low | older |

## Evidence

**L1** d = {y:[4,5,6,7,8,9.5,10,12], g:[a,a,b,b,a,a,b,b], h:[u,v,u,v,u,v,u,v]}. `modelTables(aov("y~g-1",d)...)`, also `y~g+h-1` and `y~g*h-1`, type means: g = 14.3125, 16.4375. The group means are 26.5/4 = 6.625 and 35/4 = 8.75, which `y~g+h` gives (balanced design, same model). 14.3125 = 6.625 + 7.6875 (the grand mean): without an intercept the first factor's projection already contains the mean. In `g*h-1` the g:h cells are too large by the same amount (13.6875 for cell a,u whose mean is 6). No warning. The grand mean belongs in the sum only when proj() has an "(Intercept)" column. The Error() form with -1 stops ("design is unbalanced"), no number.

**L2** y=[5,1,6,2,5.5,6.2,1.4,2.1,3,4], g=[a,b,c,a,b,c,a,b,c,a], h=[u,u,v,v,u,v,u,v,u,v]. `drop1(lm("y~h+g-1"),{test:"F"})`: h: RSS 64.393, F 4.595, p 0.0616. The model without h, `lm("y~g-1")`, has RSS 25.953; `anova(lm("y~g-1"), lm("y~h+g-1"))` gives F 0.1223, p 0.7385, and so does drop1 of `y~h+g`, the same model space. Reason: h is coded by 2 indicators, g by 2 contrasts; leaving out the indicators keeps "g with the mean of level a fixed at 0". The documentation says each row is the model without the term. The refit made by step is `y ~ g - 1`, so its table and the model it moves to disagree. glm the same (poisson: 18.44 for the refit's 8.075). 400 simulated `y~g+h-1`: in 249 the result of `step` has a larger AIC than one of the two single-drop models (example in t8: stops at 5.256, `y~h-1` has 3.975, table says 53.097). Fix: refit by formula (as add1 does) when there is no intercept. `Anova` type II of such a fit uses the same columns of the fit's matrix (car the same, I believe).

**L3** smoker = [true,false,...]: `lm('y~I((smoker=="TRUE")*x)+x')` gives [4.436, NaN, -0.172]; with `==TRUE` [3.171, 0.781, -0.216]. R: `TRUE == "TRUE"` is TRUE (the logical is coerced to "TRUE"). asCmp turns the boolean into 1 and compares "1" with "TRUE". `!= "FALSE"` is true for every row; `factor(flag) == TRUE` and a string column "TRUE" `== TRUE` fail the same way. The rest of the library treats true and "TRUE" as one value (levels.ts).

**L4** `lm("y~factor(g)", d, {levels:{g:["c","a","b"]}})`: names factor(g)b, factor(g)c (reference a), no warning; `y~g` with the same option has reference c. With `levels:{g:["c","a"]}` all 8 rows are used, while the documentation of `levels` says that values not listed are missing and their rows dropped; `y~x+I(g=="a")` also uses 8 rows. In R a factor g with those levels gives them to factor(g). Also glm, and coxph for the right-hand side (`Surv(y,s)~factor(h)`, levels h ["v","u"]: coefficient factor(h)v). `levels: {"factor(g)": ...}` works. Fix: pass the levels to the evaluation (ctx.levels exists) or warn.

**L5** `anova(lm("y~offset(10*z)"), lm("y~x"))`: F 1049.4, p 5.8e-8. The mean of model 1 is b0 + 10 z, not in the span of (1, x), so model 1 is no special case of model 2 and the statistic has no F distribution (RSS 5826 against 33 is only the bad offset). The library's own rule (D0291, comment in comparisonTable) is NaN for models that are not nested. nestedColumns sees only the columns of x: the difference of the two offsets must also lie in the span of the larger model. With equal offsets the table is right.

**L6** y=[1,3,2,5,4,7], x=1..6: extractAIC(lm) [2, 2.685]; with 4 more rows of weight 0: [6, 4.700]. A row of weight 0 adds nothing to the likelihood; the gaussian glm gives AIC 21.712 both ways. The comment "the selection is unchanged" is wrong: n multiplies log(RSS), so the gain of a term is scaled by n_all/n_used while its penalty is not. 12 used rows + 12 of weight 0 (data in t8): step(lm) gives `y~a+b`; without the 12 rows, and step(glm) of the same data, give `y~1`. 109 of 400 simulated sets select another model. D0749 describes the glm side only.

**L7** g = [z, u, v, ...], y missing in the row of z: `predict(lm("y~factor(g)"), {g:[...]})` stops: "the model matrix of newdata has the columns ..., factor(g)z, not those of the fit". `y~g` predicts. The state of the call keeps all levels, the frame dropped the unused one (info.xlevels has the right ones, used only for plain columns). glmPredict and emmeans the same.

**L8** `emmeans(lm("y~g+scale(x,F)"), "g")`: new: RangeError "variable 'F' not found in the fit's data"; 1.49.1: a grid. The same for refGrid, jointTests, emtrends, emmeans of coxph, `I(x>3&T)`. The new exception in exprVariables covers named arguments only. lm, predict, drop1, coxph, survreg, geeglm, lmer are right.

**L9** `predict(lm("y~x"), {extra:[1,2,3,4,5], x:Int32Array.from([1,2,3])}).fit` has 5 values, the last two NaN; extra:[1] gives [4.045, NaN, NaN]: rows 2 and 3 exist but are NaN. Right: 3 values, as with a plain array. `y~log(x)`: "variable lengths differ". usedRowCount accepts only Array and Float64Array.

**L10** {y: Float64Array with a NaN, x, z: Int32Array}: `add1(lm("y~x"), d, {scope:"~x+z"})`: "variable lengths differ (found for 'x')". `pick` in restrict() cuts Array and Float64Array only.

**L11** `lm("y~x", {y,x,w:[1,2,"",1,...]}, {weights:"w"})`: TypeError "the weights must be numeric" (also glm); weights as the array: 9 rows; `null` in the column: 9 rows.

**L12** `lm("y~poly(x,z,2,raw=TRUE)")`: rows.length 1 of 8, coefficients [5,NaN,NaN,NaN]: the constant 2 is taken as a third variable of length 1 and the other rows become missing. Without raw it is an error. (`degree=2` works.)

**L13** `I(factor(g) < "b")` gives a coefficient (-1.36); an unordered factor has no order.

## Read and tested without a fault

Read completely: all 13 files and lm.diff. Tests (0 disagreements unless listed above):
- 400 random unbalanced data sets, with and without intercept, weights (zeros included) and offset(): RSS and rank of lm, drop1 (RSS, AIC, F), add1 (with a call new to the model), step's final RSS, Anova II, anova I, proj, modelTables means one-way, weighted seContrast, predict, dummyCoef, weight k against k copies of a row; all against my own Gram-Schmidt least squares.
- 250 data sets over 19 formulas with poly, ns, bs, scale, log, I, factor, %%, %/%, two offsets, three contrasts: predictions on a permuted subset, trace of the hat matrix = rank, row order, contrasts against RSS and Anova II, missing row against row removed, naAction exclude + naResid, alias (columns rebuilt), proj onedf.
- glm drop1/add1/step with offset() + option offset + weights + a data column of another length: equal to refits.
- seContrast in the matrix form, with and without weights, against sigma sqrt(L (X'WX)^-1 L) solved by hand (200 random fits).
- About 40 formulas expanded (/, %in%, ^, -, 0/1, dot), and all 127 factor-only term sets with 3 factors with and without intercept (rank compared with full indicators; only R's usual surplus columns).
- Two-way modelTables with standard errors, replications, Error() strata means with offset, Anova III with offset = Anova of y - offset (1.49.1 was wrong), Mallows' Cp.
- Hunks of the diff: offset in weightedResponse, addedSS, dropRows, grand; frameOf with levels; `""` levels in predict/step/dummyCoef/modelTables; `""` in numeric columns; proj's choice of effects; weighted seContrast; alias threshold; T/F columns; predict's new errors. No input that was right in 1.49.1 is wrong now, except L8.

## Not reached

Responses and covariates at extreme scales (1e+-200), subnormal weights, coefficients of ns/bs against published values, naFail's helpers for the tests, Error() models in depth, step of glmNb, R itself (not run).
