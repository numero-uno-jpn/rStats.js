# Joints between functions, models (r2)

Programs are in this folder; run from here with `fnm exec --using=v24.19.0 -- node X.mjs`.

| id | function | one line | status | severity |
|---|---|---|---|---|
| R2-1 | aov -> emmeans, emtrends, jointTests, predict, predictionBandData; drop1/step/add1 (with weights) | an `aov` result cannot be used where the same `lm` fit can | confirmed | medium |
| R2-2 | coxph/survreg/coxme with `contrasts` -> survfitCoxph(newdata), survregPredict(newdata), emmeans, jointTests | every such call throws; the fit's contrasts are not kept | confirmed | medium |
| R2-3 | metagen/metabin/rma/rmaMh(`level`) -> forestPlotData | study intervals stay 95 % whatever the fit's study level is | suspected (the plot option's default 0.95 is documented) | medium |
| R2-4 | rq with `levels` declaring an unused level | "singular design matrix"; lm with the same call fits | confirmed | medium |
| R2-5 | predictRma(newmods = {x: [..]}) | returns empty arrays without any message | confirmed | low |
| R2-6 | drop1/step on a coxph fit | internal TypeError "reading 'priorGiven'" instead of a clear refusal | confirmed | low |
| R2-7 | format(multinom), format(multinomSummary), format(survfitCoxph) | tables lose their row and column names ([1,], [,1]; median/LCL/UCL unnamed, NA shown NaN) | confirmed | low |

## R2-1 aov results miss formulaInfo and fitOptions
Program: `f1_aov.mjs`, `f1b.mjs`, `p11.mjs`.
`R.emmeans(R.aov("y ~ g", d), "~g")` throws "the fit must be an lm, aov, glm, lmer or glmer fit from a formula"; `jointTests`, `emtrends` likewise; `predict(aovFit, dataFrame)` and `predictionBandData` throw "newdata as a data frame needs a fit from a formula"; `drop1`/`step` of `aov(..., {weights})` throw "needs the fit as returned by lm or glm (its options are not known)". The same calls on `lm` with the same arguments work.
Right: aov is documented as "the same fit as lm with a formula" (src/htest/aov.ts:70), docs/api-reference.md says emmeans takes aov fits, and emmeans of an aov fit is the usual use in R.
Cause: `aovFormula` (src/htest/aov.ts:92-108) returns `lmFormulaFit(...)` without `attachFormulaInfo` and `setFitOptions`, which `lm` does (src/models/lm.ts:297). `buildModel` (src/models/emmGrid.ts:154) then finds no formula information.

## R2-2 contrasts lost in the survival fits
Program: `f2_contr.mjs`, `p8.mjs`.
`coxph("Surv(t,st) ~ x+g", d, {contrasts:{g:"contr.sum"}})` fits, then `survfitCoxph(fit,{newdata})`, `emmeans(fit,"~g")`, `jointTests(fit)` throw "the model matrix of newdata has the columns (Intercept), x, gb, gc, not those of the fit ((Intercept), x, g1, g2)". Same for `survregPredict(fit,{newdata})` and `emmeans` of a coxme fit. `contrasts` is a listed option; lm, glm, polr, clm, lmer, rq, betareg give identical predictions under either coding.
Cause: src/models/survivalFormula.ts:490 (`attachSurvInfo`) passes `undefined` as the contrasts argument of `formulaModelInfo`.

## R2-3 the study level of a fit is not used by the forest plot
Program: `f3_level.mjs`, `p19.mjs`.
`forestPlotData(metagen(y,se,{level:.9}))` study 1: [0.0040, 0.3960] (95 %), 90 % is [0.0355, 0.3645]. `rma(y,v,{level:99})`: pooled interval 99 %, studies 95 %. metabin and rmaMh the same. The metagen result does not even store `level`, so the metagen/metabin option documented as "Confidence level of the study intervals" changes no output at all.
Right: meta's and metafor's forest use the fit's level for the study intervals.
Cause: src/plot/meta.ts:143 `z(options.level ?? 0.95)`. funnelPlotData (line 289) likewise has a 0.95 default (metafor's funnel uses the fit's level); its doc states the default.

## R2-4 rq with a declared but unused level
Program: `f4_rq.mjs`.
`rq("y ~ x + g", d, {levels:{g:["a","b","c"]}})` with no "c" in g: "singular design matrix". `lm` fits and drops the level, as R's model frame does (rq uses drop.unused.levels too). Without the option (level absent because of missing rows) rq is fine.
Cause: src/models/rq.ts:780 `design(...)` lacks `dropUnusedLevels: true` (rq.ts:833, the predict path, has it).

## R2-5 predictRma with newmods as an object of columns
Program: `f5.mjs`. A meta-regression fitted with `{mods:"~ x", data}`; `predictRma(f,{newmods:{x:[1,2]}})` returns `pred: [], se: [], ci.lb: []...`. It should refuse the value.
Cause: src/models/metaAnalysis.ts, predictRma: `Array.from(n)` of a plain object is `[]`, and the column check `rows.some(...)` passes on no rows.

## R2-6 drop1/step on coxph
Program: `f6.mjs`. TypeError "Cannot read properties of undefined (reading 'priorGiven')".
Cause: src/models/step.ts:228 `isGlmFit` is `"linearPredictors" in fit`, true for a Cox fit, then `fit.model.priorGiven`. Other fits (polr, survreg, ...) get the clear "needs a fit of lm or glm".

## R2-7 format without names
Program: `f7.mjs`, `p35.mjs`. The multinom fit has `levels` and `columnNames`, but format prints coefficient and SE matrices as `[1,] [2,]` x `[,1]..[,4]`, so a reader cannot tell which number belongs to which class or term. format of a survfitCoxph result prints `median [,1] [,2] [,3]` (median, lower, upper), a not-reached limit as NaN; format of `survfit` labels the same columns.

## Checked and found consistent
- lm/glm (binomial, poisson, Gamma) over weights, offset, missing rows, exclude, interactions, I()/log/poly/bs/ns/scale, factor(), contrasts, levels, no intercept (p2, p3, p22, p29, p36): predict = fitted (full, one row), drop1 = refit, step = refit, Anova II/III = refits, zero weights = removed rows (HC, CL, coefficient SE), aliased columns, glm profile limits drop the deviance by the right amount (p31).
- polr, clm, betareg, nb: predict = fitted, one row, subset and column order (p4); anova = logLik difference; profile limits (polr, clm, nb).
- rows: naAction exclude/omit = deleted rows for residuals, influence and predictions of 19 fitters (p13).
- contrast coding invariance of predictions and emmeans (p8); emtrends = derivative of emmeans up to its forward difference (p28).
- lmer: anova = ML refits, bootstrap keeps weights/subset/REML, simulate keeps offset and weights (p14-p16); simulateGlm (p16); ranova, lsMeans = emmeans (p30).
- meta: metainf/metacum = direct refits with the same options for metagen, metabin, metacont, metaprop, metarate, metamean, metacor, metainc (p17); trimfill level (p19).
- geeglm predict (p26); nls summary (p27); forecast/forecastPlotData (p34); arima xreg (p33); simSlopes = emtrends for numeric third variables (p37, p38); loess, smoothSpline, princomp, ppr predict = fitted (p39); survPlotData/survTableData groups (p24).

## Not covered
clogit, crr/predictCrr/cuminc, svyglm, coxZph values, netmeta family, rmaMv (predict, emm, robust, confint), rmaGlmm, aovEz and aov with Error() downstream, manova, loglin/loglm, mle, mediate and moderatedMediation joints (reviewed by file already), clmm/glmer bootstrap and profile limits, the other locales of format/report, dataUsage (only glanced at), needless repeated computation (not measured).

## Counts
high 0, medium 4 (one of them suspected), low 3.
