# Review: survreg, survival, competingRisks, survSplit, survivalFormula, rmst2

All paths below are under stage1/lib/src/models/. Scripts are in this folder (a-g.mjs).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| S1 | survreg.ts:1700 (with applyRobust, 1055) | survregPredict(seFit) on a robust or cluster fit returns the model-based (naive) standard errors | confirmed | high |
| S2 | survSplit.ts:393 | tmerge turns string values of tdc/cumtdc/event/cumevent into NaN, no error or warning | confirmed | high |
| S3 | survreg.ts:1336 | gaussian/logistic/t/extreme interval2 data (0, u] with finite u is fitted as left censored (-Inf, u] | confirmed by formula (may be a deliberate copy of R) | medium |
| S4 | survreg.ts:1164 / 1699 / 1751 | response near 1e200 or 1e-200 (location-scale dist): seFit, dfbeta, ldcase/ldresp/ldshape and robust SE are NaN, 0 or wrong | confirmed | medium |
| S5 | survival.ts:897 | robust fit with fractional weights: seRmean changes with the weights' scale while stdErr does not | suspected | low |

## S1
    t=[1,2,3,4,5,6,7,8,9,10]; e=[1,1,0,1,0,1,1,1,0,1]; x=[[0],[1],[0],[1],[0],[1],[1],[0],[1],[0]]
    r=survreg(t,e,x,{cluster:[1,1,2,2,3,3,4,4,5,5]})
    survregPredict(r,{seFit:true,newX:[[0],[1]]}).seFit
Got [0.3086, 0.2671] (identical to the non-robust fit). Expected from r.var (the robust one, usedRobust true):
[sqrt(v00), sqrt(v00+2v01+v11)] = [0.1938, 0.2734], since se.fit is x'Var x and the fit's `var` is the robust matrix.
Cause: survregArraysAsIs always sets `numericState.V` (model-based); applyRobust spreads `...fit`, replaces `var` but keeps
`numericState`; survregPredict does `const covariance = numeric?.V ?? fit.var`, so `fit.var` is never read.
(dfbeta/ld* residuals use the same V, which is right for them: a fix should change predict only.) No test in
test/survregCluster.test.ts covers seFit; nothing in differences-from-r.md.

## S2
    base=tmerge({id:[1,2],ft:[10,12]},{id:[1,2],ft:[10,12],st:["pci","cabg"]},{id:"id",ops:{ev:{type:"event",time:"ft",value:"st"}}})
    base.ev                       // [NaN, NaN]
    d2={id:[1,1,2],day:[0,4,5],drug:["A","B","A"]}
    tmerge(base,d2,{id:"id",ops:{drug:{type:"tdc",time:"day",value:"drug"}}}).drug   // [NaN, NaN], no split at 4 or 5
Expected: the strings carried (R's tmerge accepts character/factor values for tdc and event), or an error. With the
default naRm the NaN values are then "missing", so the rows are not even split.
Cause: `vals = ... (typeof v === "boolean" ? ... : Number(v))`; the next filter drops NaN values under naRm.

## S3
    lo=[0,2,3,4,0,6]; hi=[2,3,5,6,3,8]
    survreg(lo,undefined,[],{type:"interval2",time2:hi,dist:"gaussian"})
      // coef 3.3408, scale 2.2744, loglik -8.6579, status [2,3,3,3,2,3]
    survreg(lo,[3,3,3,3,3,3],[],{type:"interval",time2:hi,dist:"gaussian"})
      // coef 3.5231, scale 1.9750, loglik -9.0188, status all 3
Same data, two forms. The loglik of the first equals sum log Phi((u-mu)/s) for rows with lo=0; the interval's is
log(Phi((u-mu)/s)-Phi((0-mu)/s)) (-9.128 at the same parameters). Shifting the data by 10 gives the second answer
(3.5231), so it is not translation invariant. (0,u] equals left censoring only for the log-time distributions.
Cause: `else if (!Number.isFinite(lower) || (lower === 0 && (logTime || Number.isFinite(upper))))`. The comment
explains only the infinite-upper exception; if the finite-upper case copies R, it needs a differences entry or a note.

## S4
    survreg(t.map(v=>v*k),e,x,{dist:"gaussian"}) for k = 1, 1e-200, 1e200 (data in f.mjs); coefficients and se scale by k
      seFit[0]/k:          2.031, 0, NaN
      dfbeta row0 /k:      [-1.80,1.28,..], [0.068,-0.030,..], [NaN,NaN,..]
      ldcase/ldresp/ldshape (invariant): [0.835,0.747,3.74], [-0.0106,NaN,0.357], [NaN,NaN,NaN]
      robust: true, se/k:  [2.36,1.85,0.142], [0,0,0.142], [NaN,NaN,0.142]
No warning. Cause: responseUnscaled multiplies numericState.V (and var) by 2^(2e), which over/underflows; predict,
residuals and applyRobust then work from it (the e should be kept in xExponent-like form instead).

## S5
    survfit([1..8],[1,1,0,1,1,0,1,0],{weights:Array(8).fill(k),robust:true})
      k=1, 0.5, 0.1: stdErr[2] 0.1531 each; seRmean 0.910, 1.286, 2.876
The rmean variance uses the weighted Greenwood increments even when the curve's variance is the robust one. Possibly
R's behaviour; needs a check against R.

## Patterns swept elsewhere (noted only)
- survfit, survdiff etc.: nothing new seen. tmerge: ids 1 and "1" do not match (counted as missid).

## Checked and found right
- survreg: loglik, gradient and Hessian (var) by hand for all 10 dist names x right/left/interval/interval2 x
  plain/weights/offset/strata/fixed scale/all: 224 fits agree. Formula offset(log(z)) + strata(g), newdata prediction,
  quantile by hand, naAction exclude with cluster, scale invariance of x (1e+-200) and y (1e+-8).
- survfit: 300 random data sets by hand (weights, delayed entry, ties, ctype/stype, 5 confTypes, rmean and its se,
  median). survdiff: 200 with 2-4 groups and rho. cuminc: CIFs by hand, sum = 1-KM, Gray's test invariant to group
  relabelling and a single stratum. crr: partial likelihood and zero gradient by definition with and without cengroup;
  no censoring = coxph robust. survSplit: 200 random counting-process data sets. rmst2: unadjusted estimates and se by
  hand (100), missing covariate = dropped row.

## Not covered
Gray's variance by hand, stratified Gray score by hand, crr sandwich with censoring, predictCrr with tf, rmst2's adjusted
sandwich by hand, survfit strata+id robust combinations, tmerge's counts.

Read: survreg.ts, survival.ts (comments stripped), survivalFormula.ts, survSplit.ts, competingRisks.ts, rmst2.ts (all but a
few lines of adjustedFit's head). survfitCoxph.ts not read (not in my list).

Confirmed: high 2, medium 2, low 0.
