# Review: survreg, survival, competingRisks, survSplit, survivalFormula, rmst2 (lib/src/models)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| S1 | survival.ts:705,798,811 | survfit robust variance with `id` uses each subject's FIRST row weight for all its rows: stdErr, stdChaz, limits wrong when weights vary within a subject (time-varying IPW) | confirmed | high |
| S2 | survreg.ts:1699 (with 1055-1064) | survregPredict(seFit) on a robust/cluster fit returns model-based SEs, not from `var` | confirmed | high |
| S3 | survSplit.ts:500-501 | tmerge cumevent with a `value` column: an interval ending in a value-0 (censoring) record gets the running count, not 0 | confirmed (see caveat) | high |
| S4 | competingRisks.ts:800-807 | crr is plain Newton with no step control: diverges and throws "empty Fine-Gray risk set" on data with a finite maximum | confirmed | medium |
| S5 | survreg.ts:1165-1169, 1751-1775 | gaussian response ×1e200: ldcase/ldresp residuals and seFit are NaN; ×1e-200: ldresp NaN, seFit 0 | confirmed | medium |
| S6 | survival.ts:897 | se(rmean) is 0 for case weights 1e200 (Infinity for 1e-200): n*(n-d) overflows | confirmed | medium |
| S7 | competingRisks.ts:781,837 | crr is about O(n^4): `t.filter` inside nested loops | confirmed | low |
| S8 | competingRisks.ts:269-274 | cuminc variance is O(m^3): F_k(t_l) re-summed for every (j,l) | confirmed | low |
| S9 | survSplit.ts:353 | tmerge: numeric id in data1 and text id in data2 ("1") never match; all counted missid, no warning | suspected | medium |

## Confirmed findings

S1. `survfit([2,5,3,7],[0,1,1,0],{start:[0,2,0,0],id:[1,1,2,3],weights:[0.5,3.5,1.5,1.2]})`
- stdErr at t=3,5,7: 0.1903, 0.1637, 0.1637
- expected: 0.2334, 0.1962, 0.1962. IJ by subject = sqrt(sum_s (sum over s's rows of w_r dS/dw_r)^2), computed numerically by scaling each subject's weights by 1±1e-6 and refitting. With weights constant within id the library agrees with it to 1e-10; with varying weights it does not (cumhaz SE also wrong).
- cause: `robustSubjects = ... groupRows => groupRows[0]`; unweighted terms are summed over times and multiplied once by that row's weight. The weight belongs to each row's term.

S2. `fit=survreg([2,5,3,9,4,12,7,8,1,15],[1,1,0,1,1,0,1,1,1,1],[[0],[1],[0],[1],[0],[1],[1],[0],[0],[1]],{cluster:[1,1,2,2,3,3,4,4,5,5]}); survregPredict(fit,{newX:[[0]],seFit:true}).seFit`
- output 0.26749 = sqrt(naiveVar[0][0]); expected 0.30410 = sqrt(var[0][0]) (documented: `var` is the robust variance when usedRobust).
- cause: predict takes `numericState.V ?? fit.var`; applyRobust replaces var but keeps the naive numericState. (Residuals also use numericState; only the prediction is claimed wrong.)

S3. `t0=tmerge({id:[1],f:[20]},{id:[1],f:[20]},{id:"id",tstop:"f"}); tmerge(t0,{id:[1,1,1],day:[5,10,15],s:[1,1,0]},{id:"id",ops:{c:{type:"cumevent",time:"day",value:"s"},e:{type:"event",time:"day",value:"s"}}})`
- c = [1,2,2,0], e = [1,1,0,0]
- expected c = [1,2,0,0]: the interval (10,15] ends in a censoring (e=0); a nonzero cumulative event code there reads as an event in Surv().
- cause: any record at the stop (`here.length>0`) gets the sum, whatever its value.
- caveat: the expectation rests on consistency with `event` and the meaning of an event count; R was not run. The R-comparison fuzz fixture has 34 cumevent cases, none with `value`.

S4. crr(t, st, x) with
t=[31,35,2,5,20,12,26,40,11,26,23,20,5,18,1,28,35,22,11,15], st=[1,1,1,1,1,1,1,1,1,1,1,2,1,1,2,1,1,1,2,1],
x (one column)=[.578263,.691738,.509081,.00758536,.511708,.67922,.230737,.868821,.283313,.802497,.431635,.980848,44.9029,.86946,.96571,.225612,.106178,.732152,.382778,.651014]
- throws "empty Fine-Gray risk set"
- expected: coefficient 0.04866, loglik -39.81 (what init:[0.05] gives, converged in 2 iterations, score 2e-6).
- cause: the full step is always taken; iteration 1 already has loglik -43.36, below the null -40.89, and iteration 3 -409.7. It needs step halving. Found 3 such cases quickly (one outlying x). The error message also points the wrong way.

S5. `g=survreg([1e200,3e200,2e200,5e200,4e200,7e200],[1,1,0,1,1,1],[[0],[1],[0],[1],[0],[1]],{dist:"gaussian"})`
- survregResiduals(g,{type:"ldcase"}) = NaN...; survregPredict(g,{seFit:true}).seFit = NaN
- expected: ldcase is unit-free, so equal to the fit at scale 1 (0.580, 0.591, 0.093); seFit = 0.997e200, 0.899e200.
- cause: responseUnscaled multiplies numericState.V by 2^(2e), out of double range.

S6. `survfit([1,2,3,4],[1,1,1,0],{weights:[1e200,1e200,1e200,1e200]}).seRmean` = [0]; weights 1 give 0.559; the formula d/(n(n-d)) gives 0.559e-100.
- cause: `ev.n*(ev.n-ev.d)` (the Greenwood sum just above avoids this by dividing twice).

S7. crr with 1 covariate and random data: n=100 54 ms, 200 152 ms, 400 2.2 s, 700 16.7 s (variance:false at 400: 0.22 s). Line 837 filters all n times inside (groups × times × competing rows × failure times); line 781 does it inside (failure times × n). The count d per failure time is a constant that could be tabled once. evaluate(0) is also run twice at the end (lines 880-881).

S8. cuminc one group: n=500 59 ms, 1000 219 ms, 2000 2.5 s. F_k(t_l) is already known from the earlier pass of j.

S9 (suspected). `tmerge(b,{id:["1","2"],day:[3,4],v:[1,2]},...)` on numeric ids gives v all NaN, tmergeCounts missid 2. Keys are "n1" vs "s1"; the levels options elsewhere match values by text. Whether this is intended is not documented where I looked.

## Coverage
Read completely: survival.ts, competingRisks.ts, survSplit.ts, survivalFormula.ts, rmst2.ts, survreg.ts.
Run: survreg, survregPredict, survregResiduals, survfit (matrix, formula, counting/id), survdiff, cuminc, timepoints, crr, predictCrr, survSplit, tmerge, tmergeCounts, rmst2.
Agreed with independent calculations: KM/Greenwood/rmean; survdiff obs/exp (rho=1, 3 groups); cuminc estimates and timepoints; Gray statistic under group reordering; crr loglik, predictCrr, variance = Lin-Wei without censoring; cov2 with tf=1 = cov1; survSplit (coxph and survfit invariance); rmst2 = survfit, adjusted difference = lm when uncensored; survreg dfbeta = numeric weight derivative and score 0 (7 distributions, interval censoring, weights); predict quantile and delta-method SE with strata.
Not covered: Gray variance and crr variance with censoring against an independent formula; rmst2 adjusted sandwich with censoring; survfit ctype/stype 2 robust with id; survfitCoxph (outside part). rmst2 and survivalFormula: no fault found in what was tried.
Seen, not listed: survfit/survdiff merge times 1e-8 apart (the documented timefix rule); se(rmean) depends on the scale of weights (the formula; R not checked).

Confirmed findings: high 3, medium 3, low 2 (suspected: 1).
