# na.action: R's behaviour and the proposed rStats.js API (1.43.0)

Stage 1 of briefs/na-143.ja.md. Learned from R's outputs only (experiments/na143-probe1.R, na143-probe2.R and their
.txt; log: experiments/na1422-log.md section "1.43.0 stage 1"). Data: 12 rows with NA in the response (row 3) and in
a covariate (row 6), so n = 12 and n - k = 10.

## 1. What R does

| na.action | fit | per-row outputs | summary |
| --- | --- | --- | --- |
| `na.omit` (default) | rows with an NA in a variable of the model are dropped | length n - k | most print "(k observations deleted due to missingness)" |
| `na.exclude` | the same fit | padded to length n with NA at the dropped rows (see below) | as `na.omit` |
| `na.fail` | error "missing values in object" | - | - |
| `na.pass` | the NA reaches the fit: an error in every fitter probed except naiveBayes ("NA/NaN/Inf in 'x'", "missing value where TRUE/FALSE needed", ...) | - | - |

Padded by `na.exclude` (R's extractors call `naresid`/`napredict`): `residuals` (every type), `fitted`, `predict()`
without newdata, `rstandard`, `rstudent`, `hatvalues`, `cooks.distance`, `dfbeta`, `dfbetas`, `dffits`, `covratio`,
`influence.measures`, `weights` where defined. Seen for lm, glm, aov, glm.nb, rlm, nls (residuals, fitted,
predict), loess, rq, tobit, survreg, multinom, polr, lmer, glmer, clm and clmm (fitted), coxph (residuals, predict;
its `fitted` is not padded), coxme (predict), manova.

Not affected: `nobs` and `model.frame` (always n - k), `predict(newdata = ...)` (one value per new row whatever the
na.action; an NA in a new row gives NA), the fitted coefficients. betareg ignores the padding (all outputs n - k
under `na.exclude`). survfit and the formula tests have no per-row output: `na.exclude` acts as `na.omit` there.

The summary line is printed by lm, glm, aov, glm.nb, rlm, nls, tobit, survreg, coxph, clm, clmm and coxme; not by
loess, rq, betareg, multinom, lda, lmer, glmer, manova.

Exceptions: naiveBayes's default is `na.pass` (NA is ignored per variable); geepack's geeglm errs with an NA even
under `na.omit` ("nrow(zsca) and length(y) not match"; rStats.js already drops the rows).

## 2. Proposed rStats.js API

- An option `naAction: "omit" | "exclude" | "fail"` (default `"omit"`, today's behaviour) on the fitting
  functions of section 3, and `naAction: "omit" | "fail"` on the formula forms of the tests (no per-row output).
- `"fail"` throws R's message "missing values in object" before the fit (one shared check in the model frame,
  src/models/modelFrame.ts, which already finds the kept rows).
- The result gets one field `naAction?: { type: "omit" | "exclude"; omitted: number[]; nInput: number }`
  (0-based input rows dropped, as R's `na.action` attribute), absent when no row was dropped. It is derived from
  what exists (`rows`, `usedRows`, `inputRowCount`, ModelFrame.rows); those fields stay as they are.
- `"exclude"`: the fit is identical. The per-row outputs are padded with NaN at `omitted`, at the output boundary
  only (Choice 2): the per-row extractors (section 3) and `predict` without newdata. A public helper
  `naResid(fit, values)` pads any per-row vector (R's `naresid`).
- `predict` with newdata, `nobs`, `anova`, `summary` numbers: unchanged.
- format/print: the summary prints "(k observations deleted due to missingness)" when `naAction` is present
  (Choice 3).
- The time-series `naAction` (src/timeseries/acf.ts and 7 other files: "fail" | "pass") keeps its meaning; the
  values overlap only in "fail", which means the same.

## 3. Functions touched (counts from experiments/na143-rowfields.json)

- Fitters with R's na.action (24): lm, glm, aov, glmNb, rlm, nls, loess, rq, betareg, tobit, survreg, coxph, polr,
  clm, multinom, lda, naiveBayes, lmer, glmer, clmm, geeglm, coxme, survfit, manova. To check in stage 2: ppr, btm,
  svyglm, xtabs, aggregate (R has na.action; no per-row output except ppr).
- Formula forms of tests (about 16: tTest, wilcoxTest, corTest, varTest, bartlettTest, kruskalTest,
  friedmanTest, quadeTest, flignerTest, moodTest, onewayTest, ansariTest, ksTest, pageTest and the other tests
  with a formula overload): `"omit" | "fail"`.
- Per-row extractors to pad (about 35 of the 47 found): the lm and glm influence families (lmRstandard,
  lmRstudent, lmHatvalues, lmCooksDistance, lmDfbeta, lmDfbetas, lmDffits, lmCovratio, lmInfluence,
  lmInfluenceMeasures, glmResiduals, glmRstandard, glmRstudent, glmHatvalues, glmCooksDistance, glmDfbeta,
  glmDfbetas, glmDffits, glmCovratio, glmInfluence, glmInfluenceMeasures), coxphResiduals, survregResiduals, and
  the predict functions without newdata (predict, glmPredict, lmerPredict, glmerPredict, clmPredict, polrPredict,
  multinomPredict, nlsPredict, rqPredict, survregPredict, predictLoess, coxmePredict, geePredict). Not padded, as R:
  betaregResiduals, betaregPredict, loglmResiduals.
- lmer, glmer and lmerPredict: remove `naAction` from their lists of unsupported options.

Expected size: a shared helper (src/internal/naAction.ts: the option check, the omitted rows, padding, the summary
line) of about 150 lines; about 24 fitters x 10 lines and 35 extractors x 5 lines of wiring; format changes in
about 12 summaries; TSDoc for each; option-keys tables regenerated; tests (R fixtures from one small R script per
family plus a metamorphic test: exclude = omit padded). About 1,500 lines with the tests; 1.5 to 2 sessions.

## 4. Choices (confirmed)

Decided by the user on 2026-12-11: Choices 1 to 6 as recommended (A). Implemented in stage 2 with these differences
(experiments/na1422-log.md, "1.43.0 stage 2"): R pads hat values and dfbeta(s) with 0, not NA, under `na.exclude`,
and rStats.js does the same; naiveBayes already behaved as R's default `na.pass` (each variable's missing values
skipped on their own), so without `naAction` it keeps that and `"omit"`/`"exclude"` drop the incomplete rows
(Choice 5 assumed an "omit" default); the formula tests without an options argument (kruskalTest,
friedmanTest, quadeTest, flignerTest, bartlettTest) and pageTest did not get the option.

Decided by the user on 2026-12-11 (stage 2's open points, as recommended), done in stage 3:
- naiveBayes keeps its default (R's `na.pass`: each variable's missing values skipped on their own); `"omit"` and
  `"exclude"` drop the incomplete rows only when given (Choice 5 thus follows R, B, for the default).
- kruskalTest, friedmanTest, quadeTest, flignerTest and bartlettTest take `naAction: "omit" | "fail"` in their
  formula form (a third argument): R's formula methods take `na.action` (experiments/na143-probe3.txt: na.fail errs
  "missing values in object"). pageTest does not: R's `pageTest(y ~ g | b, data)` dispatches to the default method
  (no formula method takes `na.action`).
- lmInfluence and glmInfluence under `"exclude"` pad as R's `lm.influence()` and `influence()`: `hat` and the rows of
  `coefficients` with 0, `sigma` with the residual standard error of the whole fit (for glm the square root of the
  weighted residuals' sum of squares over the residual degrees of freedom), `wtRes` with NaN (probe 3).

1. Values of the option: **A (recommended) `"omit" | "exclude" | "fail"`**; B also `"pass"`. R's `na.pass` errs in
   every fitter probed but naiveBayes, so "pass" would only reproduce errors.
2. Where the padding happens: **A (recommended) at the output boundary** (extractors and predict without newdata;
   the result's fields stay n - k, as R's `fit$residuals`), plus `naResid`; B pad the result's fields too (closer to
   what a user sees first, but every internal reader of the fields must then skip the NaN rows: anova, summary,
   influence, emmeans).
3. The summary line: **A (recommended) print it for every fitter with omitted rows**; B only where R prints it
   (12 of 24).
4. betareg: **A (recommended) pad as the others** (consistent; a documented difference from R); B follow R (no
   padding).
5. naiveBayes's default: **A (recommended) keep "omit"** (rStats.js drops incomplete rows everywhere; a documented
   difference); B follow R's na.pass (per-variable use of the values).
6. The formula tests: **A (recommended) accept `"omit" | "fail"`**; B leave them without the option.
