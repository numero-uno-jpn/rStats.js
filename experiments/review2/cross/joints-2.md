# Joints between model functions, second part (r4)

Run from this folder: `fnm exec --using=v24.19.0 -- node X.mjs`. h.mjs and data.mjs are the shared helpers.

| id | function | one line | status | severity |
|---|---|---|---|---|
| R4-1 | aovEz (dataUsage, format) | a subject removed for one missing response is reported as "missing values: y and id"; id is not missing | confirmed | low |
| R4-2 | metabin (dataUsage, format) | a study without events in either arm is "left out for missing values: TE and seTE"; its data are complete | confirmed | low |
| R4-3 | funnelPlotData, predictRma, confintRma, regtest, robustRma on rma.mh / rma.peto / rma.glmm / rma.mv | internal TypeErrors; funnelPlotData calls mh/peto/glmm fits "a meta-regression" | confirmed | low |
| R4-4 | simSlopes, johnsonNeyman on glmer | internal TypeError "reading 'columnNames'" (lmer gets a clear refusal) | confirmed | low |
| R4-5 | format(mle) | the covariance matrix loses the parameter names ([1,], [,1]); same kind as R2-7 | confirmed | low |
| R4-6 | forestPlotData(metagen/metabin with studlab) | labels are "Study 1".. although the fit holds studlab | suspected (the default is documented) | low |

## R4-1 aovEz usage reason
f4.mjs: 5 subjects, 3 within levels, y[4] = null. dropped: emptyGroup id rows [3,5]; {reason "missing", variable "y", variables ["y","id"], rows [4]}; part subject {reason "missing", variable "id"}. format: "1 row left out for missing values: y and id; 2 rows left out with the whole of their group: id".
Right: DataDropReason "missing" means a missing value in the variable named (internal/dataUsage.ts:30); id has none, only y.
Cause: src/models/aovEz.ts, step "dataUsage": `usage.drop(row,"missing",dv)` then `usage.drop(row,"emptyGroup",id)` for the same row merges the two variables; `subjects0.drop(k,"missing",options.id)`.

## R4-2 metabin double-zero study
f1.mjs: e1=[0,3,5,7], e2=[0,6,9,12]. dropped: {reason "missing", variables ["TE","seTE"], rows [0]}; format says "1 study left out for missing values".
Right: no input is missing; the study is excluded because it has no events (same kind as the fixed "seTE 0 was missing; now invalidValue").
Cause: the NaN TE that metabin makes reaches the generic missing-value record.

## R4-3 rma-family results in the other rma functions
f3.mjs. metafor's funnel/predict accept these fits; here they are not supported (the TS signatures exclude them), but the answer is "Cannot read properties of undefined" instead of a refusal, and funnelPlotData(rmaMh) says "a meta-regression has no single pooled estimate; give 'reference' as a number" for a fit with no moderator (plot/meta.ts:283, isRma + fit.p/intercept test). funnelPlotData(rmaMv) "reading 'filter'". predictRmaMv / confintRmaMv exist for rma.mv.

## R4-4 simSlopes on glmer
f5.mjs. causal/moderation.ts `parts`: `"family" in fit` is true for a glmer fit, then `fit.model.columnNames`.

## R4-5 format(mle)
f6.mjs.

## R4-6 forest labels of meta-analyses
f7.mjs (stops at the rma line, which takes no slab; the two meta lines show the finding). plot/meta.ts:149 `options.labels ?? "Study i"`; MetaResult.studlab is not read. rma.mh / rma.peto / rma.mv use the fit's labels.

## Seen, not reported as faults
- robustRma on an rmaMv fit that left out a study wants cluster of the used rows (documented on the parameter); metafor wants it of all rows (f2.mjs), so R code ported as it is stops with a length error.
- emmeans does not take aov(... Error()) or aovEz results (R's emmeans does); clear error.
- report() does not take manova, loglm, mle, mediate, balTab, forecast, roc results; clear error.
- forecast() and several format/report outputs: no number differences between English and ja, de, es, fr, ko, pt, zh (only wording such as "2-sample").

## Covered (no fault found beyond the above)
- s1: survfit weights = replication, formula = arrays, id-split counting process = unsplit (surv, se, robust se), survPlotData. (ctype 2 with weights differs from replication as the estimator is defined.)
- s2: coxZph transforms, weights, missing omit/exclude with strata, transformed terms and interaction.
- s3: cuminc, timepoints, cumincPlotData; crr/predictCrr (PH identity, scaling, string codes, cov2, missing). svyglm read and dataUsage only.
- m1, m2, n1: metagen/metabin/metaprop/metarate/metacont/metainc with missing and zero cells, forest/funnel/baujat, metaSubgroup (read), netmeta order/direction invariance, netrank, netsplit, netleague, decompDesign.
- v1, v2, g1: rmaMv = rma, predictRmaMv by hand, with robust, emmprep+emmeans, confintRmaMv, robustRma with missing rows, rmaGlmm forest.
- a1: aovEz missing/aggregation, aov Error(), effect sizes, modelTables.
- mm, mm2, l1: manova vs lm SS, emmeans, missing; mle (fixed, bounds, confint); loglm vs Poisson glm, loglmAnova, levels order, missing.
- c1, c2, w1: simSlopes vs emtrends and hand (lm, weights, offset, glm, three-way, missing), mediate, sobelTest, moderatedMediation point estimates, weightit/balTab/weighted lm by hand, trimWeights.
- ro, du, bt: ROC from fitted values under naAction exclude, rocTest, covRoc, ciAuc; dataUsage row counts of about 60 fitting and testing calls against hand counts (all right).
- ts: forecast of arima, forecastArima, ets, autoArima, HoltWinters, ar, stlm; checkresiduals, tsdiag, format.
- mx, mx2, cm, cm2: glmer newdata/subset/reordered/one-row predict, simulate with newdata, Wald confint, bootstrap; clmmPredict all types; clmm/clm/glmer anova.
- lc, lc2: format/report in all locales over about 90 result kinds.
- inst.mjs + dw.mjs (repeated work, about 60 calls): no repeat worth reporting. The wrapper inflates small functions; minRootModulus, the largest in autoArima, is about 50 ms of 6 s when timed directly.

## Not covered
Profile confint and lrt of glmer/clmm beyond running, netcomb/discomb/netmeasures, metacum (done by r2), format of loess/smoothing/multivariate results, svyglm numbers against a reference, duplicate work of functions not in dw.mjs.

## Counts
high 0, medium 0, low 6 (one of them suspected).
