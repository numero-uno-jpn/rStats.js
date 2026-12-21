# debug 1.44.x: review of survival analysis

Branch dev/debug-1.44.x, dist/ of 2026-12-12 07:55 (no survival source newer). Scripts in
/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/review-surv/ (t1-t17).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| S1 | src/models/survival.ts:218 | survdiff keeps a row whose time is null or undefined (only NaN is tested): null is used as time 0, undefined gives an arbitrary order; n, obs, exp and chisq change silently (survfit's vector form drops these rows) | confirmed | high |
| S2 | src/models/coxph.ts:1217-1218 | coxph (vectors) keeps a row whose time or start is null/undefined (taken as 0): different coefficient, n counts the row; survfitCoxph (vectors) the same (a time `null` in its `time`) | confirmed | high |
| S3 | src/models/survreg.ts:1063, 1141, 1122 | survreg (vectors): status null becomes 0 (censored) through `Array.from(event, Number)`; a strata label null/undefined becomes its own stratum "null" with its own scale; a null time ends in "initial iteration failed" | confirmed | high |
| S4 | src/models/survreg.ts:1122 | survreg (vectors): the strata levels are taken from all rows, also those dropped for a missing value; a stratum present only in dropped rows gets a scale parameter with no data: no convergence, different coefficients | confirmed | high |
| S5 | src/models/survreg.ts:1561 | survregPredict without seFit returns early, before padPrediction: with naAction "exclude" the fit values are not padded (9 values for 10 rows), while with seFit they are (10) | confirmed | high |
| S6 | src/models/survfitCoxph.ts:210 | survfitCoxph (vectors) merges tied times (mergeTiedTimes, relative tolerance) over all rows, also those coxph dropped; one dropped row with a large time widens the tolerance and merges all the distinct times: one-time curve, silently | confirmed | high |
| S7 | src/models/survival.ts:468 (with 470-471) | survfit formula: rows dropped by survfitArrays for a missing weight (or id) are not in naAction: "exclude" records nothing, "fail" does not stop | confirmed | medium |
| S8 | src/models/survival.ts:719-720 | survfit: an observation censored at Infinity is accepted, but the default rmean "common" (and "individual") then stops with "'rmean' must be finite", an option the caller did not give | confirmed | medium |
| S9 | src/models/survival.ts:737-750, 630, 660-676 | survfit: the variance of rmean (on by default) is cubic in the number of event times (n = 1000: 0.2 s, n = 2000: 3.4 s, n = 8000 several minutes; with rmean "none" 19 ms at n = 8000); the counting-process risk set (630) is O(n m) and the robust variance (660) O(n m^2) | confirmed | medium |
| S10 | src/models/survfitCoxph.ts:314 | survfitCoxph `times` with NaN: a row at time NaN with surv 1, nRisk 0 (R's summary.survfit documents "missing values are not allowed") | confirmed | low |
| S11 | src/models/survreg.ts:1122 | survreg (vectors): numeric strata ordered as strings (1, 10, 11, 2, ...), so the scales are not in R's level order (each still matches its label) | confirmed | low |
| S12 | src/models/survSplit.ts:167 | survSplit writes 0 on the split rows also when the status is coded 1/2: the column then mixes 0/1/2, and Surv() turns the 2s into NA (events lost, with a warning). Not checked against R | suspected | low |

## S1

```js
const time=[1,2,3,4,5,6,7,8], st=[1,1,0,1,1,1,1,1], g=["a","b","a","b","a","b","a","b"];
T.survdiff(drop(time,5),drop(st,5),drop(g,5));   // row 5 removed
t=time.slice(); t[5]=null;      T.survdiff(t,st,g);
t=time.slice(); t[5]=undefined; T.survdiff(t,st,g);
```
```
drop row5 [[4,3],[3,3],0.05635770843036794]      // [n, obs, chisq]
null row5 [[4,4],[3,4],0.038639876352395686]
undef row5 [[4,4],[3,4],0.07844815512223954]
survfit null row5 [[4,3]]                          // survfit drops it
```

## S2

```js
const time=[5,2,3,4,1,6,7,8,9,10], st=[1,1,0,1,1,1,1,0,1,1], x=[[1],[0],[1],[0],[1],[0],[1],[1],[0],[0]];
```
```
drop row0 [9,[-0.04439875564538672]]     // [n, coef]
NaN row0  [9,[-0.04439875564538672]]
null row0 [10,[0.30528859903959665]]
undef row0 [10,[0.30528859903959665]]
start null (start = time - 0.5, start[0] = null) [10,[-21.2028947651142]]   // dropped: [9,[NaN]]
survfitCoxph null time: records 10, time [null,1,2,3,...]
```
The formula forms (coxph, survreg, survfit) drop null/undefined correctly (t8).

## S3

```js
// time, st, x as S2 (x[9] = [2]), dist "gaussian"
s=st.slice(); s[0]=null;  T.survreg(time,s,x,{dist:"gaussian"})
g=time.map((_,i)=>i%2?"a":"b"); g[0]=null; T.survreg(time,st,x,{dist:"gaussian",strata:g})
```
```
drop        [9,[4.977779839051408,1.966669758577112]]
null status [10,[5.053721931574431,2.0805828973616474]]      // row kept as censored
strata null [10,[1.5634..,4.2819..,2.1207..],["a","b",null]] // scales, levels: a third stratum
strata drop [9,[1.5452..,4.3734..],["a","b"]]
null time   ERR initial iteration failed (use starting estimates?)
```

## S4

```js
const x=[[1],[0],[1],[0],[1],[0],[1],[1],[0],[2],[NaN]];        // row 10 dropped
const g=["a","b","a","b","a","b","a","b","a","b","c"];          // "c" only in row 10
T.survreg(time,st,x,{dist:"gaussian",strata:g})
```
```
arrays empty stratum [10,[5.0103,1.4125],[2.9068,3.3172,5.7446],["a","b","c"],["Ran out of iterations and did not converge"]]
arrays dropped       [10,[4.3251,2.9653],[3.9498,1.5495],["a","b"]]
```
(The formula form renumbers the strata of the rows kept: not affected.)

## S5

```js
const d={t:[5,2,3,4,1,6,7,8,9,10], s:[1,1,0,1,1,1,1,0,1,1], x:[1,0,NaN,0,1,0,1,1,0,2]};
const f=T.survreg("Surv(t,s)~x",d,{naAction:"exclude"});
```
```
naAction {"type":"exclude","omitted":[2],"nInput":10}
predict lp        [1.982,1.743,1.743,1.982,1.743,1.982,1.982,1.743,2.22]        // 9 values
predict lp seFit  [1.982,1.743,null,1.743,1.982,1.743,1.982,1.982,1.743,2.22]   // 10, NaN at row 2
predict quantile  9
residuals         10
```

## S6

```js
const time=[5,2,3,4,1,6,7,8,9,10], st=[1,1,0,1,1,1,1,0,1,1], x=[[1],[0],[1],[0],[1],[0],[1],[1],[0],[2]];
T.survfitCoxph(time,st,x)
T.survfitCoxph([...time,1e9],[...st,1],[...x,[NaN]])     // one more row, dropped (x missing)
```
```
ref              [10,[1,2,...,10],[0.916,0.833,0.833,0.735,0.626,0.521,0.397,0.397,0.247,0.014]]
+row x=NaN t=1e9 [10,[-0.8123],[1],[0.25]]               // records, coef, time, surv: one time
```
The coefficient is the fit without the row (coxph merges over the rows kept); the curve is not.

## S7

```js
const d={t:[1..8], s:[1,1,0,1,1,0,1,1], g, w:[1,NaN,1,1,1,1,1,1]};
T.survfit("Surv(t,s)~1",d,{weights:"w",naAction:"exclude"})
T.survfit("Surv(t,s)~1",{...d,w:[1,null,1,...]},{weights:"w",naAction:"fail"})
```
```
survfit formula NaN weight exclude [[7],null]          // n 7, naAction null
survfit formula null weight        [[7],null]          // "fail": no error
survfit formula NaN time exclude   [[8],{"type":"exclude","omitted":[8],"nInput":9}]   // a NaN time is recorded
```

## S8

```js
T.survfit([1,2,Infinity],[1,0,0])                 // ERR 'rmean' must be finite
T.survfit([1,2,Infinity],[1,0,0],{rmean:"none"})   // works
T.survdiff([1,2,Infinity,3],[1,0,0,1],["a","b","a","b"]).chisq   // 0 (works)
```

## S9

Right-censored times, 70 % events, one group (t16.mjs):
```
survfit n=1000              214 ms
survfit n=2000             3385 ms
survfit n=2000 rmean none     7 ms
survfit n=8000 rmean none    19 ms
survfit robust (weights 1.5) n=300 170 ms, n=600 979 ms
survfit counting process (start = time/2) n=2000 3348 ms
survdiff n=8000 15 ms, coxph n=8000 29 ms, survreg n=8000 162 ms, survfitCoxph n=8000 69 ms
```
Line 745 builds, for each event time, a list of all later event times and calls survAt (a scan of all event times)
on each: O(m^3).

## S10

```js
T.survfitCoxph([1,2,3,4],[1,1,0,1],[[1],[0],[1],[0]],{times:[NaN,2]}).at
```
```
{"time":[null,2],"surv":[[1,0.6065]],"stdErr":[[0,0.5]],...,"nRisk":[0,3],"nEvent":[0,2]}
```

## S11

```js
// 44 rows, strata 1..11 (numbers)
T.survreg(tt,ss,xx,{dist:"gaussian",strata:gg}).strataLevels   // [1,10,11,2,3,4,5,6,7,8,9]
```

Not found: inputs changed in place (all functions with frozen inputs, t10), row placement of coxphResiduals with
naAction "exclude", collapse and cluster (t5), newdata with an unseen level, a missing column or a missing value (t9).

Confirmed findings: 11
