# Review of emm (emmeans.ts, emmGrid.ts, emmLinalg.ts, emmRma.ts, emmOrdinal.ts), 1.49.2

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| E1 | emmeans.ts contrastTransform (~l.747) | response-scale contrasts of a log2(y) or log10(y) model back-transform with exp, not 2^x / 10^x: the "ratio" is not the ratio of the means | confirmed | high | older (same in 1.49.1) |
| E2 | emmGrid.ts mixedModelParts (~l.806) | lmer/glmer weights are not in the grid's frequencies: weights "proportional", "outer", "cells" (and wtNuis) count rows; sibling of the coxph/ordinal fix of 1.49.2 | confirmed | high (glmer), medium (lmer) | older, sibling left out |
| E3 | emmGrid.ts coxModel (~l.254) | the same for coxme: only coxph's residualInputs is read | confirmed | high | older, sibling left out |
| E4 | emmGrid.ts buildGrid (l. `options.offset !== undefined`), emmOrdinal.ts ordinalRowsFor | `offset` option of ordinal fits: mode "linear.predictor" adds it with the wrong sign; "latent" with `rescale` loses the rescaling; ignored in silence in latent and linear.predictor when there is a scale model | confirmed | medium | older |
| E5 | emmeans.ts summaryOf / famOfRow | pairs within `by`, summarised with by: null (documented "one family"): tukey still uses the per-group family | confirmed behaviour; R not known | medium | older |
| E6 | emmeans.ts jointTests | options given with a grid (df, at, ...) are ignored in silence; emmeans() refuses them | confirmed | medium | older |
| E7 | emmeans.ts counterfactualGrid | `at` of other variables is ignored in silence with counterfactuals | confirmed | low | older |
| E8 | emmGrid.ts responseTransformOf | log(y, 10) with type "response": log-scale values returned as they are, no note | confirmed | low | older |
| E9 | emmeans.ts emtrendsOf | covReduce formula on the trend variable (z ~ x): z moves with x, the trend is bx + bz dz/dx, not the slope in x the page describes | behaviour confirmed, that it is a fault only suspected | low | older |

No fault found that a 1.49.2 hunk introduced.

Scripts: a.mjs (E1, E2), c.mjs (E2, E3), d.mjs (E4, E9), i.mjs, m.mjs (E4), j.mjs (E5, E6), k.mjs (E1, E3, E5, E8, E9), l.mjs (E7). Data: mk(seed) of h.mjs.

## E1
`emmSummary(pairs(emmeans(lm("log10(y) ~ A + x", d), "A")), {type: "response"})` gives ratio 0.95331, 0.88908, 0.93262.
The response-scale means of the same emmeans are 7.01352, 7.829877, 9.194108; their ratios are 0.89574, 0.76283, 0.85162.
The estimate is m1 - m2 with m = log10 of the mean, so the ratio is 10^(m1 - m2). The code uses exp(m1 - m2) (0.95331 = 0.89574^(1/ln 10)).
log2: 0.85312 for 0.89574. log(y) is right. `regrid(emm, {transform: "log"})` and then pairs gives the right 0.89574 [0.80165, 1.00087].
SE and limits are wrong too, t and p right. The same for lmer (0.93683 where 6.64327/7.72041 = 0.86048), trt.vs.ctrl, and regrid(pairs(...)).
Cause: `if (t.ratio === "ratio") return { tran: { name: t.name, linkinv: Math.exp, ...`; responseTransformOf gives ratio "ratio" to log2 and log10. It needs the base's own linkinv, muEta, d2, d3. R's value not known to me.

## E2
Binomial glmer("y ~ A*B + (1|g)", weights w) against the same data with row i written w_i times: the same likelihood, fixed effects equal to 1e-15.
emmeans(fit, "A", {weights: "proportional"}): weighted -1.353709, 0.017461; expanded -1.272646, 0.053566. They must be equal, as they are for glm (-1.149233 both), clm, polr, clmm and coxph.
lmer: refGrid(...).weights is [6,4,9,18,13,10] (numbers of rows) where lm with the same weights has [15,14,25,38,29,22]. For lmer a weight is a precision and not a count, so there the argument is consistency with lm, not the expansion.

## E3
coxme("Surv(time,st) ~ A*B + (1|g)", {weights: w, ties: "breslow"}) against expanded rows: coefficients equal to 1e-9.
refGrid weights [17,12,14,29,21,27] against [36,26,37,76,53,77].
Pairwise differences of A, proportional: -0.12987, -0.60407, -0.47420 against -0.15207, -0.62978, -0.47771 (differences, so coxme's centring plays no part).

## E4
eta_j = theta_j - x b - offset, so a larger offset lowers the linear predictor.
clm("o ~ A + offset(off)"), mode "linear.predictor": default 1.60769, -0.35126, -2.76149; `offset` = the mean of off, which is the default's own value, gives 2.46567, 0.50672, -1.90351 (must be the default). offset 2 gives 4.03668; at: {off: [2]} gives 0.03668.
polr with an offset argument, offset 0 to 3: latent +3 (right), linear.predictor also +3 (must be -3).
latent, rescale [10, 2]: 6.78, 10.70, 15.52; with offset = the mean: -3.64, 0.27, 5.09 (must be the same; the row's offset a + b*o is overwritten by o).
clm with scale "~ B", mode latent: offset 2 leaves the means as they were (-1.514, 0.488, 2.729; at off = 2: 0.242, 2.245, 4.486).
That the probability modes leave the offset out is D1549 (deliberate), not reported. D1549 does not mention these cases. R's behaviour in them not known to me.

## E5
e = pairs(emmeans(lm("y ~ A*B + x"), "~ A | B")); emmSummary(e, {by: null}): p of the first of six contrasts 0.04324, "tukey method for comparing a family of 3 estimates", identical to the two separate families.
For one family of six, mvt gives 0.0841 and sidak 0.0950. The page says "`by`: the by variables of the families (null: one family)". The note does show the 3.

## E6
g = refGrid(lm); jointTests(g, {df: 5}): df2 113, p(A:B) 0.1115; jointTests(fit, {df: 5}): df2 5, p 0.2024. {at: {A: ["a1","a2"]}} on the grid is ignored too. emmeans(grid, ..., {df}) is an error since debug144 E7.

## E7
emmeans(glm, "A", {counterfactuals: "A", at: {x: [1]}}) equals the call without `at`. The page says that the other variables keep their observed values, so the number is as documented; the option is dropped without a word.

## E8
emmSummary(emmeans(lm("log(y, 10) ~ A"), "A"), {type: "response"}) gives emmean 0.829, 0.900, 0.969, message only "Confidence level used".

## E9
y ~ x + z + A: bx 0.320064, bz 0.026974, slope of z on x 0.772931. emtrends(var x, covReduce {z: "z ~ x"}) = 0.340912 = bx + bz * 0.772931.

## Read and tested without finding a fault
All five files read completely, and the whole diff.
- polyCoefficients for k = 2 to 60 against exact integer polynomials (all degrees).
- jointTests: against centred sum-contrast fits, zero weights against rows removed, offset() against the offset argument, by, nested factors with offsets, empty cells.
- Counterfactuals by brute force (glm, glmer, lmer; offset argument, term, column) and with missing rows.
- emtrends against numerical derivatives: response, log, sqrt, probit; clm with a scale model in five modes; offset(log(x)); log(x) with maxDegree 2; a quadratic with maxDegree 3.
- clm with nominal, scale and offsets, and with an offset-only scale, against clmPredict; polr offset argument against offset() and clm.
- Weights against expanded rows: lm, glm, clm, polr, clmm, coxph; missing rows against rows removed for the same and for lmer, glmer.
- Row order, contrast coding, units and shift of x: 11 kinds of fit x 7 results. Only coxph's own means change, which have no intercept; their differences do not.
- Empty cells: lm, lmer, coxph against a cell-means fit. Zero-weight cells: lm, glm.
- "cells" weights against raw weighted means, also with three-level nesting. Nuisance factors against ordinary averaging.
- Adjustments (tukey, mvt, scheffe, sidak, bonferroni, dunnettx, holm), one-sided limits with the inverse link, simple/combine, interaction.
- emmprep of rma (z, knha, ~ 0 +, intercept false).

## Not reached
- coxme with an empty cell (coxme itself stopped with an error), emmprep of rmaMv and rmaGlmm, multLevs, bias adjustment beyond reading.
- Kenward-Roger and Satterthwaite df against an independent computation.
- emmPlotData and emmipData (other files), notably whether E1 to E4 reach them.
- D1230 and D1113 (known open differences).
