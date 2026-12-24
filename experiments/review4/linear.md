# Review of "linear" (diff/linear.diff)

All calls are in `linear/repro.mjs` (run: `fnm exec --using=v24.19.0 -- node repro.mjs`); helper `h.mjs`.

| id | place | fault | state | severity | origin |
|---|---|---|---|---|---|
| L1 | src/models/formulaPredict.ts:176, marginalDesign: `Math.max(...rows)` | drop1 and step of a fit WITHOUT intercept (lm, glm) throw "Maximum call stack size exceeded" from about 125000 rows on | confirmed | medium | new |
| L2 | polr.ts:960, multinom.ts:646, betareg.ts:744, gee.ts:1047, emmOrdinal.ts:204-224 | a factor level "" kept by the fit: prediction with newdata (and emmeans of polr) throws; `fittedLevels` was not applied there | confirmed | medium | incomplete |
| L3 | src/models/modelFrame.ts:115 convert (`levels === undefined && ...`); formulaPredict.ts:142 predictionMatrix | "" among numbers (or booleans) in a column that has the option `levels`: TypeError in lm, glm, clm, polr; the same "" in newdata: "factor dose has new level " | confirmed | medium | incomplete |
| L4 | src/models/aovEz.ts:255-257 `isMissing` / `keyCols` | "" in a numeric between or within column is a level, not missing (only `dv` was repaired): an error; also a text label "" is refused | confirmed | medium | incomplete |
| L5 | src/models/glm.ts:1604 glmPredict, `offsetArray === true` | a formula offset() plus an `offset` option of zeros only: newdata now needs newoffset, although the documentation says "an array other than 0" | confirmed | low | new |
| L6 | src/models/glm.ts:812 glmMatrix `yIsMatrix` | two-column binomial response whose FIRST row is null: "0 (non-NA) cases" (null in another row was and is an error) | confirmed | low | new |
| L7 | src/internal/missing.ts:43 isNumeric | labels ["", null, ""]: the null makes "" a missing number, all rows are lost; ["", ""] keeps the label | confirmed | low | new |

## Evidence

- L1. x, z, y random, n = 130000: `drop1(lm("y~x+z-1", d), d).deviance` new RangeError, old [134630.47, 266044.56, 134696.14].
  At n = 120000 both give the same three numbers. Same for `step(lm("y~x+g-1"))` and `drop1(glm("b~x+z-1", binomial))` (c6.mjs).
  Right: the answer of 1.49.1, whose terms are numeric, so that no comparison model differs. Use maxOf of internal/extremes.
- L2. Same data with the level called "" or "c" (names must not matter; "c" keeps the other order-free results): with "c"
  polr probabilities [0.279, 0.331, 0.390], multinom [0.127, 0.678, 0.195], geeglm 1.61667, betareg 0.31005; with "" all
  four RangeError "levels of 'g' cannot contain a missing value". lm, glm, glmNb, clm, clmm, lmer, rq, survreg, coxph and their
  emmeans are right with "" now (b1.mjs, b2.mjs). glmer was not run.
- L3. `lm("y~dose", { dose: [1,2,"",3,1,2,3,1], y: [1,2,3,4,2,3,5,1] }, { levels: { dose: [1,2,3] } })`: TypeError "mixes number
  and string values"; with null in place of "": [1.33333, 1.16667, 3.16667]. The new rule ("" among numbers is missing) asks for
  the same; without `levels`, and with factor(dose) and `levels`, it holds. `predict(fit, { dose: [1, ""] })`: "factor dose has
  new level "; with null [1.75, NaN].
- L4. Six subjects, three times; the group of subject 2 blank: "" RangeError, null F = 1, 5.88, 15.96 (subject left out). One
  blank time: "" "Rank deficient model matrix", null the same table as above.
- L5. `glm("k~x+offset(e)", d, { family: "poisson", offset: [0,0,0,0,0,0] })` predicted at { x: 1, e: 1 }: RangeError; the same model
  without the zeros, and 1.49.1: 0.045723.
- L6. y = [null, [1,3], [2,2], [1,3], [3,1], [3,1]]: new RangeError; old [-2.16081, 0.54020] = the fit with the row removed.
- L7. `tapply([1,2,3], ["", null, ""], v => v.length).values`: new [], old [2] (right: two rows with the label "").

## Tested, no fault found

- drop1, add1, step, Anova II (1400 random lm / poisson / binomial models, weights, offsets, missing rows, calls): each value against
  the refit of the formula. The differences left are models without the main effects (g:x + h:x), where the columns are taken as R does (documented).
- anova (one fit, two fits, other offsets), Anova III, drop1/add1/step at responses times 1e200, 1e150, 1e-200.
- proj, seContrast, modelTables, rstudent, covRatio, predict (800 random designs, origin 0/2000/45000, unit 1e-6 to 1e6) against
  cumulative fits, X'WX, group means and deletion of the row; alias in three units; nonEstimable (3000 rank-deficient fits, exact rank).
- aov with Error(): offset against y - offset, covariates moved by 1e7 and scaled 1e6 (600 designs), strata projections add up.
- mean (20000 vectors against exact rational sums), qt, qgamma, qchisq, qbeta, qf, qtukey and their noncentral forms against p (invert.ts).
- roundingTies: wilcoxTest (paired, mu, two samples), flignerTest, leveneTest, paired tTest: decimals against the same integers (48000 comparisons,
  units, 15 digits).
- "" / null / NaN / undefined against the row removed: about 50 functions; typed arrays against plain arrays: all exported functions with array arguments (2322 calls).
- notOptions: `xs.map(fn)` over all exports as in 1.49.1 (Array.from(xs, fn) is an error, as documented).
- cloglog separation warning: 2744 fits that are not separated give no new warning; every separated one has a warning.
- T and F, calls with `levels`, factor(g) with a level lost by missing rows, bs/ns/periodicSpline/polySpline/derivatives, boolean and
  string responses, checkOptionChoice prefixes, aggregate and split.
- 700 random models, 24 functions, new against old: differences only in modelTables, dummyCoef, step, proj (1),
  emmeans (2, weight-0 cells: new is right, by the cell means), the cloglog warning and vcovHC (1, rounding). I looked at two examples of each, not at all of them.

## Not reached

metaRefit, newmods, withStudies (dataUsage of meta-analyses), sampleForm messages, checkSteps, fitColumns/termVariables (used by mediation and
emtrends), distinctNames, coefficient tables with two columns of one name, glmNb theta = Infinity in simulateGlm, medpolish, line; Mauchly's third
term was compared with the published expansion from memory only (3p, not 3k), not by simulation.
