# Review: internal/, data/grouping.ts, plot/

Paths are under stage1/lib/src. Repro scripts: t*.mjs in this folder (t9-t11 survival, t14/t18 emmeans, t12/t13 ordinal, t2/t3 forest, t5/t6 ksTest and dataUsage, t7/t8 bands).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| P1 | plot/survival.ts:82, 296 | survPlotData / survTableData of a survfitCoxph result: empty, or arrays as y | confirmed | high |
| P2 | plot/emmeans.ts:343 | emmPlotData comparisons on a type:"response" grid: arrows on the link scale, means on the response scale | confirmed | high |
| P3 | plot/ordinal.ts:95 | ordinalProbData holds a factor(x) term at the mean of x, not at its first level | confirmed | high |
| P4 | plot/meta.ts:715 | forestPlotData of rmaMh/rmaPeto/rmaMv/rmaGlmm: studies renumbered after a dropped one, slab ignored | confirmed | high |
| P5 | htest/ksTest.ts:121, 173 | ksTest(x, "pnorm") runs a two-sample test against the 5 characters | confirmed | medium |
| P6 | plot/models.ts:275 | predictionBandData with a data-frame newdata returns an empty band | confirmed | medium |
| P7 | plot/emmeans.ts:92 | emmipData ignores the response type of a grid it is given | confirmed | medium |
| P8 | plot/multivariate.ts:167 | biplotData of a rank-truncated prcomp: y is NaN | confirmed | low |
| P9 | plot/distribution.ts:157 | boxplotData([[1,2,3],[4,5,6]]): one box of NaN (input outside the type) | confirmed | low |
| P10 | internal/dataUsage.ts:424 | metagen with seTE = 0: dataUsage says "missing", not "invalidValue" | confirmed | low |

## Details

**P1**
Call: `c = coxph("Surv(time,status) ~ x", d); s = survfitCoxph(c); survPlotData(s)` (d: 8 rows).
Output: steps [] and meta.groups []; survTableData(s).layers.rows is []. With strata(g) and newdata {x:[1,5]}: steps[1].y is an 8-element array (a whole curve), as are ymin and ymax.
Expected: one curve per newdata row and stratum. The doc comment says "from survfit or survfitCoxph"; s.surv[0] holds the curve.
Cause: SurvfitCoxphResult has surv[newdata][time] and no `strata` without strata. The code reads fit.strata (undefined gives an empty set) and fit.surv[i] as a number at time i.

**P2**
Call: `f = glm("y ~ g", d, {family:"poisson"}); emmPlotData(emmeans(f,"g",{type:"response"}), {comparisons:true})`.
Output: the.emmean 6.75, 12, 9.75; rcmpl 2.219 for the first; lcmpl 2.23 for the second. Same for lm("log(y) ~ g"): mean 5.94, rcmpl 1.93.
Expected: rcmpl 9.197, lcmpl 9.305, as emmPlotData(emmeans(f,"g"), {type:"response", comparisons:true}) gives. An arrow end cannot be on another scale than its mean.
Cause: `tran = options.type === "response" ? grid.tran : undefined` ignores the grid's own type, which emmConfint (used for the means) honours. Line 304 likewise gives the response SE here but the link SE with the option. (differences D1049 still says the SE is back-transformed; the code now differs from that too.)

**P3**
Call: `f = clm("y ~ x + factor(dose)", d)` (dose 1,2,3, mean 2); `ordinalProbData(f, "x", {n:2})`.
Output at x=0: 0.9004, 0.0970, 0.0026, identical to at:{dose:2}. at:{dose:1} gives 0.8590, 0.1372, 0.0039.
Expected: the dose 1 values ("omitted: ... the first level of a factor").
Cause: isNum("dose") is true, because info.xlevels is keyed "factor(dose)", not "dose"; so the column is set to its mean.
Same cause: when the mean is not a level (dose 1,2,4) the call stops with "factor factor(dose) has new level 2.333". variable:"dose" stops too. With polr, a factor(dose) formula stops with "object 'factor(dose)' not found".

**P4**
Call: `rmaPeto({ai:[4,0,3,2,5], bi:[119,300,228,50,10], ci:[11,0,11,7,6], di:[128,274,209,60,11], slab:["a","b","c","d","e"]})`, then forestPlotData.
Output: labels "Study 1".."Study 4"; "Study 2" is the estimate of input study 3 (c). The same with rmaMh, rmaGlmm, and rmaMv with a NaN yi.
Expected: a, c, d, e (the fit's slab; labbePlotData and baujatPlotData use it and keep the input numbers). Passing labels: fit.slab throws "'labels' must have one label per study".
Cause: the default is `Study ${i+1}` over the kept rows; fit.slab is not read, and labels must have the kept length.

**P5**
Call: `ksTest([-0.5,0.1,0.3,1.2,-1], "pnorm")`.
Output: "Exact two-sample Kolmogorov-Smirnov test", D=1, p=0.0079, no warning; dataUsage y: 5 used.
Expected: an error (the signature takes a sample or a function). It is R's usual spelling, so an R user would write it in JavaScript.
Cause: a string y falls into the two-sample branch, and keptValues iterates its characters.

**P6**
Call: `a = lm("y ~ x1 + x2", d); predictionBandData(a, {x1:[1,2], x2:[1,4]})`.
Output: layers.band []. Expected: 2 rows (predict accepts this newdata for a formula fit) or an error.
Cause: `Array.from(newdata, ...)` of a plain object is [].

**P7**
Call: `emmipData(emmeans(f,"g",{type:"response"}), "~ g")` (f as in P2).
Output: yvar 1.91, 2.48, 2.28, yLabel "Linear prediction". Expected: 6.75, 12, 9.75, the grid's type, as emmPlotData of that grid gives.
Cause: `type = rest.type ?? "link"` is then passed explicitly to emmSummary.

**P8**
Call: `biplotData(prcomp(X, {rank:1}))` (X 5 x 3). Output: observations[0].y NaN (null in JSON). Expected: an error that component 2 is not in the fit.
Cause: choices are checked against sdev.length (3), not the columns of x and rotation (1).

**P9**
Output: {group:"", median NaN, n:2}. Expected: two boxes or an error. An array is always taken as one sample.

**P10**
Call: `metagen([0.2,0.5,0.9], [0,0.2,0.3]).dataUsage.dropped`: {reason:"missing", variable:"seTE"}. The value given was 0; withStudies means "invalidValue" for that but sees the NaN that metagen has put there.

## The three swept patterns (one line each)
- netgraphData: the lengths of treat1, treat2, studlab are not checked. forecastPlotData: history is not checked against the series of the forecast. pairUsage, labelPairUsage: take x.length (their callers were not all checked).
- ordinalProbData: a key of `at` that is no variable is ignored without a message.

## Coverage
Read: every file in internal/ (nullableOptions.ts, which is generated, only in part; the hand-expanded loops of summary.ts skimmed and tested numerically instead), data/grouping.ts, every file in plot/.

Tested with no fault found:
- sortNumbers, orderStatistics, rank against brute force (4000 random inputs; the sort and select comparisons skipped inputs with non-finite values).
- sum, mean, variance, meanVariance against BigInt exact arithmetic (finite inputs, 1e-300 to 1e300).
- pchisq(ncp) tails, qpois, qbinom, qgamma, noncentral qchisq: identities on 1500 random draws.
- dataUsage against the values used: tTest, wilcoxTest, varTest, corTest, ksTest, kruskal/bartlett/fligner, lm and glm with weights 0 and NaN, survfit, survreg, aov, survivalROC, cuminc, roc, chisqTest, mcnemarTest, netmeta, metagen (P10 aside).
- Plot data: lmDiagnosticsData (weight 0, NaN), coefPlotData (aliased, formula, no intercept), funnelPlotData, netgraphData with a dropped comparison, qcc/cusum with new data, coxphForestData with a missing row, survPlotData and survTableData of survfit, boxplotData with null.

No fault seen by reading only: grouping.ts, levels.ts, eventCode.ts, recycle.ts, missing.ts, checkOptions, optionalArgs, warnings.ts, distribution.ts apart from P9.

Not run, read only: ewma, acf, forecast, roc, cuminc, dendrogram, qq, density, ecdf, hist plot data, baujatPlotData of rma. Not covered: poissonMixture, invert, ddexp, scaled, fft against exact arithmetic (only through the identities above); dataUsage of mixed models, meta two-arm functions, time series; comparison arrows with by groups.

Confirmed: high 4, medium 3, low 3. Suspected: 0.
