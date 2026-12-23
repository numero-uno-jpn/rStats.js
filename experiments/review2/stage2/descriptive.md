# Review: lib/src/descriptive/

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | qcc.ts:177, 181 | off-by-one: d2(25) and d3(50) are NaN although both are in the tables; charts of groups of 25 (or R charts of 50) silently have NaN sigma/limits and no violations | confirmed | high |
| F2 | qccTools.ts:119 (and 130) | ocCurves floors/ceils n*UCL, n*LCL without tolerance; a count on a limit is dropped from "in control" | confirmed | high |
| F3 | qccTools.ts:397, 420 | mqcc "T2": newdata groups of another size are scored with the training group size n | confirmed | medium |
| F4 | qccTools.ts:501-507 | qccOverdispersionTest: counts above size give a negative ratio and statistic, p = 1, no error | confirmed | medium |
| F5 | xtabs.ts:185, 222 | xtabs: a missing response/weight makes the cell NaN instead of leaving the row out, as the doc says | confirmed | medium |
| F6 | qccTools.ts:656 | medianChart: a null group label becomes a group named "null" (qccGroups leaves such rows out) | confirmed | low |
| S1 | qcc.ts:592-608 | np chart, equal data sizes and other newsizes: limits are centred on n_i*p but runs are judged against the data's n*p | suspected | medium |
| S2 | qccTools.ts:411-415 | mqcc: a NaN row gives "the covariance matrix is singular" (wrong error) | suspected (message seen; expected behaviour unsure) | low |

## Confirmed

### F1 d2(25), d3(50)
Call: `row=(n,k)=>Array.from({length:n},(_,i)=>10+((i*7+k*3)%11))`
- `qcc([row(25,0),row(25,1),row(25,2)],{type:"xbar"})` -> stdDev NaN, lcl [NaN], ucl [NaN], violations empty, warnings []. n=24 and n=26 give numbers.
- `cusum` / `ewma` on groups of 25, third group shifted by +30: stdDev NaN, all sums NaN, violations empty, no warning. With stdDev "UWAVE-SD" the same data gives beyondLimits [3,1,2].
- `qcc([row(50,0),row(50,1)],{type:"R",stdDev:2})` -> limits NaN (n=49 is fine; the code's own error says "less than 51").
- `ocCurves(R chart,{n:[24,25,50],c:[2]})` -> [0.098, NaN, NaN].
Expected: D2 has 25 entries (index 24 = 3.931 = d2(25)) and D3 has 50 (index 49 = 0.6521506 = d3(50)).
Cause: `n < D2.length` / `n < D3.length` must be `<=`. Default method for n=25 is UWAVE-R (RMSDF only above 25). D0777 covers only groups LARGER than 25.

### F2 ocCurves rounding
Call: `p=qcc([10,12,15,29],{type:"p",sizes:100,limits:[0.07,0.29]}); ocCurves(p).beta[29]`
Output 0.46226 = P(8<=X<=28). Expected 0.54989 = P(7<=X<=29) at p=.29: the chart does not signal 7 or 29 (beyondLimits [] for the count 29).
Cause: 100*0.07 = 7.000000000000001, 100*0.29 = 28.999999999999996; `Math.ceil` / `Math.floor` with no fuzz.
Also with computed probability limits: n=83, confidenceLevel 0.95: n*UCL = 13.999999999999998, beta[10] 0.93614, expected 0.95455; also n=98 (0.95), n=147 (0.99).
D1190 states the intent (ceiling(LCL)..floor(UCL)); it does not cover limits that are integers up to rounding.

### F3 mqcc newdata group size
`A=[[1,2,3],[2,3,5],[4,4,6]], B=[[2,2,3],[5,3,4],[4,6,6]]`
`mqcc([A,B],{newdata:[[[9]],[[9]]]}).newstatistics` -> 126.69; with `[[[9,9,9]],[[9,9,9]]]` -> also 126.69.
Expected: T2 = n*(xbar-mu)' S^-1 (xbar-mu) with the group's own n (126.69/3 = 42.23 for one observation), or an error (the limits assume n=3).
Cause: `t2` uses `n = vars[0][0].length` of data for newMeans; newdata's group size is never read.

### F4 overdispersion, count above size
`qccOverdispersionTest([5,6,20],{size:10})` -> ratio -204.19, statistic -408.4, pValue 1, warnings [].
Expected: an error. A variance ratio cannot be negative; p = 31/30 > 1 makes mean(size)*p*(1-p) negative.
Cause: no check 0 <= x <= size.

### F5 xtabs missing response
`xtabs("w~a",{a:["x","x","y"],w:[1,null,2]})` -> counts [NaN, 2].
Expected [1, 2]: TSDoc of xtabs: "Equivalent to R's xtabs(). Rows with a missing value in a variable are left out unless addNA"; w is a variable of the formula.
Cause: null weight -> NaN, and `keep` looks only at the factor codes. The same applies to `options.weights`. (The NaN is visible, hence medium.)

### F6 medianChart null label
`medianChart([1,2,3,4],["a","a",null,null]).groups` -> ["a","null"].
Expected: rows without a label left out (or an error), as qccGroups does (D1494).
Cause: `groups.map(String)`.

## Suspected
- S1: `qcc([10,11,9,10],{type:"np",sizes:100,newdata:Array(8).fill(20),newsizes:200})`: center 10, newdata UCL 32.7 (centred on 20), violatingRuns [11,12] although every new count is exactly at its expectation. With unequal data sizes the code instead compares newdata with n_i*p (qcc.ts:608). May be qcc's own behaviour.
- S2: `mqcc` T2.single with one NaN cell -> "the covariance matrix is singular".

## The three swept patterns (one line per function)
- unknown option string: qccOverdispersionTest `type` (anything but "binomial" is computed as poisson and echoed in `type`); mqcc `type` (anything but "T2" runs as T2.single); rank `naLast` (unknown -> "last").
- different lengths: mqcc newdata with fewer variables silently uses the first ones (more variables: TypeError from inside); mqcc T2 matrices of differing dims taken from the first; shewhartRules (statistics vs limits/center); qcc labels/newlabels; paretoChart names; qccOverdispersionTest size array.
- null read as 0: none found (xtabs maps null weights to NaN).

## Coverage
Read completely (code; doc comments skipped in most files): qcc, qccTools, pivot, dataFrames, basic, moments, missing, rank, table, xtabs, hist, quantile, boxplotStats, density, qq, cov, lowess, factanal, omega.
Run: qcc, cusum, ewma, ocCurves, mqcc, medianChart, qccOverdispersionTest, merge (500 random pairs against brute force: no difference), xtabs, skewness, kurtosis, cv, meanAD, mad, sd, IQR, geometricMean, median, quantile, density, hist, boxplotStats, cor, lowess (data scaled 1, 1e+-200; consistent), ppoints.
Not run: factanal, omega, shewhartRules directly, ewmaSmooth, paretoChart, qccGroups, processCapability, pivotLonger/Wider, fromRows/toRows/subset/rbind/cbind, table/cut/findInterval/tabulate, ftable/addmargins/propTable/marginTable, rank, scale, cum*, diff, prod, completeCases/naOmit, pretty/ecdf, qqnorm/qqline (read only). Helpers (summary, sortNumbers, levels, seq) not reviewed. Doc examples not run. No fault found in pivot, dataFrames, basic, moments, rank, missing, quantile, boxplotStats, density, cov, lowess.

Confirmed: high 2, medium 3, low 1.
