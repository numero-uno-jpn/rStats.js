# Part "plot": lib/src/plot, lib/src/internal, lib/src/data

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| P1 | plot/survival.ts:429-435 | `coxphForestData` of a factor with contrasts other than treatment: every level is shown as a reference row (HR 1) and the coefficients vanish; with sum contrasts and levels named 1, 2, 3 the effects against the mean are shown as HRs against level 3 | confirmed | high | older |
| P11 | plot/quality.ts:132-133 and descriptive/qcc.ts:620-622 | np chart, equal calibration sizes and new groups of another size: the centre of the new groups stays that of the calibration size, in `qccPlotData` and in the run rules of `qcc`, which then reports violating runs that are not there | confirmed | high | older; the 1.49.2 fix covers only unequal calibration sizes |
| P2 | plot/meta.ts:713-717 | `forestPlotData` of `rmaMh` IRR / IRD with a continuity correction of the pooled estimate: the correction is also added to the person-times, so the weights are wrong and depend on the unit of time | confirmed | medium (only with `add[1]` > 0 and `to[1]` active, not the default) | new in 1.49.2 |
| P3 | plot/models.ts:290 | `predictionBandData` with a data frame whose first variable is a factor: `x` is the first letter of the level ("ab" -> "a"), so all levels get one x | confirmed | medium | new (1.49.1 gave an empty band) |
| P4 | plot/models.ts:283-289 | same function: `y ~ offset(w) + x` gives w as x; `y ~ .` with y in newdata gives y as x | confirmed | low | new |
| P5 | plot/meta.ts:209 | `forestPlotData` of `rma` with method FE or EE: pooled row labelled "RE Model", type "random" (the rma.glmm branch says "EE Model", "common") | confirmed | low (label only) | older |
| P6 | plot/survival.ts:66-68 | `survPlotData`, `survTableData` of `survfitCoxph` with about 130,000 distinct times: "Maximum call stack size exceeded" (push(...array)) | confirmed | low (an error) | new |
| P7 | data/grouping.ts:100-105, 211, 262, 345-347, 355 | typed arrays and "" half done: `tapply` with an Int32Array index, `aggregate` with an Int32Array grouping column, `split` of a data frame with an Int32Array column, `aggregate` with "" or undefined in a numeric column are still errors | confirmed | low (an error) | older; the CHANGELOG of 1.49.2 says fixed for aggregate |
| P8 | plot/survival.ts:436 | `coxphForestData`, interactions: the level is cut by the length of the term's label: "glo:hb" gives ":hb", "gmid:hb" gives "d:hb" | confirmed | low (label) | older |
| P9 | internal/summary.ts:334-348 | `mean` 1 ulp off where the values cancel over more than the double-double range | confirmed | low | older |
| P10 | plot/models.ts:219 | `coefPlotData` of a glm fit: "Cannot destructure property 'estimate' ..." (predictionBandData now names the kind of fit) | confirmed | low (wrong error) | older |

## Evidence

Scripts in this folder: a.mjs ... n.mjs (e.mjs and k.mjs import the TypeScript sources through hook.mjs).

**P1** (b.mjs, j.mjs). 60 rows, g with levels lo, mid, hi:
`coxphForestData(coxph("Surv(time,status)~g+x", d, { levels: { g: ["lo","mid","hi"] }, contrasts: { g: "contr.sum" } }))`:
the fit has exp(coef) 0.5690 (g1), 0.9986 (g2); the rows of g are lo, mid, hi, each `estimate: 1, reference: true, coef: ""`. The same with contr.helmert and contr.poly (g.L = 2.22 is nowhere). The fit's coefficients must appear: the doc says "one row per coefficient".
Second form: `Surv(time,st)~factor(g)`, g in 1, 2, 3, `contrasts: { "factor(g)": "contr.sum" }`: rows 1: 0.7277, 2: 0.7131, 3: 1 (reference). The true hazard ratios against level 3 are 0.3776 and 0.3700: from the treatment fit of the same data exp(-b3), exp(b2-b3), and equally from the sum coefficients, exp(2 b1 + b2), exp(b1 + 2 b2). The column is documented as the hazard ratio with a reference level of HR 1.
Cause: `cols.length === levels - 1` and the name match are taken as proof of treatment contrasts. 1.49.1 is the same for contr.sum with letters.

**P11** (m.mjs). `qcc([5,7,6,4,8,6,5,7,6,6], { type: "np", sizes: ten times 50, newdata: [12,11,13,12,10,14,12,11,13,3], newsizes: [nine times 100, 30] })`:
`qccPlotData` gives centre 6 for every new group with limits 2.2512 and 21.7488 at size 100. Right: 12 (and 3.6 for size 30), n p-bar with p-bar = 60/500 = 0.12; it is the midpoint of the untruncated limits. `qcc` marks groups 17, 18, 19 as violating runs, because all the new values lie above 6; about 12 they do not run on one side. With one calibration size 51 instead of 50 the centre is 11.98 and there is no violating run. 1.49.1 is the same. Not in differences-from-r.md. What R's qcc does here I did not check.

**P2** (j.mjs). `rmaMh({ measure: "IRD", x1i: [1,6,3], t1i: [1,20,15], x2i: [4,0,1], t2i: [1.2,25,10], add: [.5,.5], to: ["all","all"] })`:
weights 4.3260, 61.6924, 33.9816; right 3.0892, 62.9291, 33.9817 = 100 w/sum w with w = t1 t2/(t1+t2). Why right: rmaMh.ts:256-257 adds the correction to the events only, and with the same correction for study and pooled estimates sum(w est)/100 must be the pooled estimate: 0.150744 with the right weights (= beta), 0.119145 with those returned. The weights change when the times are given in another unit (times 1000: 3.0905). 1.49.1 gave the right IRD weights; for IRR it applied no correction (28.329, 62.323, 9.348 below, also wrong). IRR the same (a.mjs: 30.872, 60.111, 9.017 for 30.780, 60.192, 9.029; the right ones give log(sum a d/T / sum c b/T) = beta). labbePlotData does it rightly. Fix: b and d without `inc` for IRR and IRD.

**P3** (i.mjs). `predictionBandData(lm("y~g", { y, g: ["aa","aa","ab","ab","ac","ac"] }), { g: ["aa","ab"] }).layers.band`: x is "a", "a" (fit 1.5, 3.5); it should be "aa", "ab". `r[0]` is meant for a matrix row and is applied to a string.

**P4** (i.mjs). `y ~ offset(w) + x`, newdata x 1, 2, w 0.1, 0.2: x is 0.1, 0.2. `y ~ .` with newdata { y: [9,9], x: [1,2], w }: x is 9, 9 (without y in newdata it is right). fit and limits are right.

**P5** (l.mjs). `forestPlotData(rma([.1,.2,.5],[.01,.02,.03],{ method: "FE" })).layers.pooled[0]`: label "RE Model", type "random"; numbers right.

**P6** (l.mjs). 130,000 distinct times, one curve: RangeError from curvesOf; the fit itself works.

**P7** (f.mjs). `tapply([1,2,3], new Int32Array([1,2,1]), f)`: "the group labels must be an array or an array of arrays", while `split` takes it (plainArrays added there only). `aggregate("y~g", { y: [1,"",3], g }, mean)`: "column 'y' to summarise must be numeric", while CHANGELOG says "" in a numeric column of formula data is missing.

**P8** (b.mjs), `g*h`: levels ":hb" and "d:hb".

**P9** (e.mjs). mean([0,5e-324,1e308,0,0,0,0,-1e308,-5e-324,1,-5e-324,0]): 0.08333333333333334; the exact sum in BigInt is 1 - 5e-324, and /12 rounds to 0.08333333333333333. `lost` is 0 for the sum, but the correction by deviations (meanFromSum) loses. 3 of 3000 random sets, all of this kind.

## Read and tested without a fault

- plot: forest/funnel of metagen, metabin, rma, rma.mv, rma.glmm (levels, missing study, seTE 0, user weights, knha, labels after a dropped study); MH weights RR, RD, OR reproduce the pooled estimate; baujat of rma.mh against a refit, labbe, funnel contours; emmPlotData and emmipData with by, log response, type stored in the grid, bias adjustment, Poisson, inverse link, arrows consistent with the p-values; survPlotData and survTableData against a direct Kaplan-Meier with ties and against survfitCoxph's `times` with strata and two curves; lmDiagnosticsData with weights, weight 0, a missing row and a row of leverage 1 against the formulas; roc both directions, biplot (observations x variables = scores x loadings, all scales), dendrogram, acf, ccf, forecast fan, ecdf, hist, box, density, Q-Q; qcc np with new sizes only where the calibration sizes differ; ordinalProbData for clm, clmm, polr with factor(k), booleans, factor(y), missing rows, log(x), against predict and between polr and clm.
- internal: sum, mean, variance, sd, rank, ties, order statistics against exact BigInt or brute force, 3000 sets (ties, -0, subnormal, 1e308, near 1e15) and lengths 63 to 5000 with Infinity; covariance, groupMoments, meanVariance, standardize, Satterthwaite (3 forms), norm2, squareOver, productOver; naNumbers and naVectorized with "", null, holes, nested and typed rows; levels, eventCode, seq, rounding, firstTrue, lastTrue, fft, ddExp, scaled numbers, recycling, residualScale; dataUsage of 19 tests and fits (sum and row numbers).
- invert.ts change: about 8,000 quantiles (gamma, beta, t, F, chi-squared, noncentral, discrete, sizes up to 1e60) bracketed by their distribution function; no difference from 1.49.1 beyond 1e-13. Three quantiles of F and beta that are themselves subnormal (below 1e-308) could not be bracketed at a relative 1e-11, as expected there. Noncentral chi-squared and beta against direct Poisson sums: 2e-15.

## Not reached

- Only read, not tested: cusumPlotData, ewmaPlotData, blandAltmanPlotData, metaRefit.ts, newmods.ts, covmat.ts, uniroot.ts, sampleForm.ts, optionalArgs.ts, memoize.ts, searchDoubles, narrowQuantile and Kronrod of noncentral.ts, scaledInverse.ts. nullableOptions.ts: the NAN_OPTIONS list was read only in part.
- coxphForestData with tt, frailty, strata, weights; forestPlotData of metaprop, metainc, metacont and of 3-level fits; emmPlotData of nested or ordinal grids and of contrasts; survfit with late entry in the risk table; roc after smoothRoc; the checkOptionChoice lists of the functions in other parts.
- metagen, metainc of a study without events in both groups: dataUsage counts it as used; I did not derive whether it should be.
- docs: D1049 says emmPlotData's SE is back-transformed with type "response"; the code and its TSDoc keep the linear-predictor SE.
