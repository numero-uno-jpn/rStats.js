# Review: internal-plot (src/plot, src/data, src/internal)

Scripts t1..t15.mjs are in this folder. File paths are under stage1/lib/src/.

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| P1 | plot/survival.ts:82,90,296,335 | survPlotData / survTableData do not read survfitCoxph results (surv is 2D, strata may be absent): empty layers, or arrays/undefined as y | confirmed | high |
| P2 | plot/emmeans.ts:304,343 | emmPlotData on a type:"response" grid without options.type: means on response scale, comparison arrows on link scale | confirmed | high |
| P3 | plot/emmeans.ts:343-344 | comparison arrows ignore the grid's bias adjustment: the point lies outside its own arrows | confirmed | high |
| P4 | plot/emmeans.ts:92 | emmipData ignores the grid's stored type: returns log-scale values for a response grid | confirmed | medium |
| P5 | plot/meta.ts:298 | funnelPlotData on a meta-regression silently uses the intercept as the reference line | confirmed | medium |
| P6 | plot/meta.ts:685-697 | forest of rma.mh: percent weights from uncorrected tables when add[1] is not 0 | confirmed | medium |
| P7 | plot/meta.ts:715 (also 148) | forest ignores the fit's slab/studlab; after a study is dropped, "Study i" is renumbered | confirmed | medium |
| P8 | plot/quality.ts:135 | qccPlotData, np chart with newdata: center line of new groups repeats the last calibration group's center | confirmed | medium |
| P9 | plot/models.ts:275 | predictionBandData with a data-frame newdata (formula fit) returns an empty band, no error (TS type excludes it) | confirmed | low |
| S1 | timeseries/forecastArima.ts:385 (outside my part) | forecast(arima, {level:[0.95]}) gives 0.95 % intervals; documented as percent, but no error or conversion | suspected | low |

## Details

P1. `const s = survfitCoxph(coxph("Surv(t,s) ~ x", d)); survPlotData(s).layers` -> `{steps:[],censor:[],riskTable:[]}`, meta.groups [].
With `~ x + strata(z)`: steps[1] = {x:1, y:[0.909,0.774,...8 values], ...}, later rows y: undefined; survTableData rows have surv/lower/upper/cumhaz undefined.
Expected: one step curve per column and stratum (survPlotData's doc: "from survfit or survfitCoxph"), or an error. Cause: written for SurvfitResult; SurvfitCoxphResult.surv is number[][] and `strata` is optional (`new Set(undefined)` is empty). survfitCoxph is not assignable to the declared type, but the doc promises it.

P2. d = {y:[2,3,5,9,4,7,12,20,6,8,15,30], g: a x4, b x4, c x4}; e = emmeans(lm("log(y) ~ g",d),"g",{type:"response"}); emmPlotData(e,{comparisons:true}).
Means 4.05, 9.05, 12.12; lcmpl/rcmpl = [NaN,2.08], [1.53,2.52], [1.82,NaN] (log scale). With {type:"response"}: [NaN,7.98], [4.60,12.39], [6.15,NaN].
The SE column also differs: 1.39,... without the option, 0.343 with it (doc: SE stays on the linear-predictor scale).
Cause: emmConfint honours grid.type; `tran` and `linkSE` test only `options.type === "response"` (needs `options.type ?? grid.type`).

P3. same data; e = emmeans(f,"g",{type:"response",biasAdjust:true,sigma:1}); emmPlotData(e,{type:"response",comparisons:true}).
g=b: the.emmean 13.58, lcmpl 4.60, rcmpl 12.39 (the mean is outside its arrows); g=c: 18.18, lcmpl 6.15.
Expected: arrow ends on the same back-transformation as the means. Cause: `back` is plain tran.linkinv.

P4. e as in P2: emmSummary(e).data.response = [4.05,...]; emmipData(e,"~ g").layers.lines[0].yvar = 1.3996, meta.yLabel "Linear prediction".
Expected 4.05: emmSummary and emmPlotData use the grid's type. Cause: `rest.type ?? "link"`.

P5. m = rma([1.1,2,3.2,3.9,5.1],[.04,.05,.04,.06,.05],{mods:[1,2,3,4,5]}); funnelPlotData(m).meta.reference = 0.096 (the intercept), all studies 1.1..5.1.
forestPlotData(m) refuses ("no single pooled estimate"). Expected the same, or a residual funnel about 0: the intercept is the effect at moderator 0, not a centre of the studies.

P6. o={measure:"OR",ai:[0,6,3],bi:[20,30,22],ci:[5,9,4],di:[18,27,20],add:[0.5,0.5],to:["only0","all"]}; forestPlotData(rmaMh(o)) weights 29.54, 47.64, 22.82.
Expected 29.81, 46.58, 23.62: bc/n of the corrected tables, the weights with which fit.beta = log(sum ad/n / sum bc/n) holds (checked). Cause: W is computed from rmaTablesOf(fit).a..d, which are the raw counts.

P7. f=rmaMh({measure:"RR",ai:[4,0,3,7],bi:[119,30,228,40],ci:[11,0,11,9],di:[128,27,209,50],slab:["Alpha","Beta","Gamma","Delta"]}); forestPlotData(f) labels "Study 1","Study 2","Study 3".
"Study 2" is Gamma (the third study); labbe/baujat use fit.slab and the original ids. metagen with studlab ["A","B","C"] also gives "Study 1..3" (that default is documented; the renumbering is the harm).
Passing all 4 labels in options throws "one label per study".

P8. q=qcc([5,8,4],{type:"np",sizes:[50,100,60],newdata:[9,2],newsizes:[200,20]}); qccPlotData(q).layers.limits row 4: center 4.857, lcl 4.618, ucl 27.763.
Expected center n*pbar = 200*17/210 = 16.19 (the midpoint of those limits); row 5: 1.62, not 4.857. Cause: `at()` clamps the index into the calibration-length center vector.

P9. l=lm("y ~ x",...); predictionBandData(l,{x:[1,2,3]}).layers.band = []; with [1,2,3] it gives 3 rows. Cause: Array.from of an object without length.

## Coverage
Read completely: src/plot/*.ts (all 9), src/data/grouping.ts (code lines). src/internal: only the head and export list of summary.ts; the rest not read (helpers checked by other parts in passing only).
Run: qqPlotData, densityPlotData, boxplotData, ecdfPlotData, histPlotData, survPlotData, survTableData, cumincPlotData, rocPlotData, coxphForestData, emmipData, emmPlotData, forestPlotData, funnelPlotData, labbePlotData, baujatPlotData (mh and rma), netgraphData, lmDiagnosticsData (weights, NA, omit/exclude: equal to hand calculation), coefPlotData, predictionBandData, acfPlotData, forecastPlotData, ordinalProbData, dendrogramData, biplotData, qccPlotData, cusumPlotData, ewmaPlotData, blandAltmanPlotData, tapply, split, aggregate, mean/variance/sum (600 random extreme inputs against exact BigInt rationals: no fault).
Not covered: src/internal other than summary's mean/variance/sum.
No fault found: distribution.ts, models.ts except P9, multivariate.ts, ordinal.ts, data/grouping.ts.

Confirmed: high 3, medium 5, low 1. Suspected: low 1.
