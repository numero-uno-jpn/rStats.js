# Review of lib/src/descriptive/

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| D1 | descriptive/qcc.ts:177, 181 | d2(25) and d3(50) are NaN (table bound off by one): xbar, R, cusum, ewma, ocCurves with subgroups of 25 give all NaN, no warning, no violations | confirmed | high |
| D2 | descriptive/qccTools.ts (fitMqcc, `n * quad`) | mqcc type "T2": newdata subgroups of another size than phase I get T2 computed with the phase I size | confirmed | medium |
| D3 | descriptive/lowess.ts (`cy = mid(...)`) | one infinite y makes every smoothed value NaN, also points whose window does not contain it | confirmed | medium |
| S1 | descriptive/xtabs.ts (counts loop) | a NaN weight / left-hand side makes its cell NaN while a NaN factor drops the row; R's na.action may omit the row | suspected | low |
| S2 | descriptive/qq.ts (`count = ...`) | ppoints([5]) gives one point; R takes the length only when it exceeds 1 (would give five) | suspected | low |

## D1
Call: `M` = 8 rows of 25 normal values; `qcc(M, {type:"xbar"})`, `{type:"R"}`, `cusum(M)`, `ewma(M)`.
Output: stdDev NaN, limits NaN, violations empty; cusum pos NaN, ewma limits NaN; warnings none seen in the values printed. `{type:"R", stdDev:1}` with 50 values per row: lcl, ucl NaN. n=24, 26 (RMSDF) and 49 work.
Expected: d2(25)=3.931 and d3(50)=0.6521506, the last entries of the tables in the file; the file's comment says the tables cover 1..25 and 1..50, and differences D0777 says only groups *larger* than 25 have no d2.
Cause: D2 has 25 entries (NaN for n=1, then n=2..25) and is read at `D2[n - 1]`, but the guard is `n < D2.length`; should be `n <= D2.length` (same for D3, 50 entries). Also hits moving ranges with k=25, MVLUE-R, ocCurves(type R, n 25), and mixed sizes where one group has 25.

## D2
Call: `A`,`B` = 6 subgroups x 3; `mqcc([A,B])`; `mqcc([A,B], {newdata: [[[1,2,3,1,2,3]], [[2,3,3,2,3,3]]]})` (first phase I subgroup doubled: same mean, 6 observations).
Output: statistics[0] = newstatistics[0] = 5.868350554917714.
Expected: 11.7367 (or an error): Hotelling's T2 of a subgroup mean is n_sub (xbar-mu)' S^-1 (xbar-mu), n_sub its own size. The limits (pred) also assume the phase I size, so refusing would be the other sound choice.
Cause: `const t2 = (v) => n * quad(...)` uses `n = vars[0][0].length` of phase I for newdata too; newdata's row length is never read.

## D3
Call: `lowess([1,..,10], [1,2,3,4,5,6,7,8,9,Infinity], {f:0.3, iter:0, delta:0})` (also -Infinity).
Output: y = ten NaN.
Expected: finite fits (about 1..7) where the local window (3 neighbours) excludes x=10: a local regression depends on its neighbours only. Only NaN in y is rejected.
Cause: `cy = mid(minOf(yv), maxOf(yv))` is infinite, so `ys = y - cy` is -Infinity or NaN everywhere. Centre at the midrange of the finite y only.

## Coverage
Read completely: basic, quantile, boxplotStats, missing, rank, moments, cov, dataFrames, table, xtabs, pivot, hist, lowess, qq, factanal, omega, qcc, qccTools, density (all but a few doc lines at the head). internal/summary.ts: only the first ~300 lines and its export list.
Run against independent calculations (random inputs, several scales where apt): quantile 1-9, mean/trim, sd, variance, median, mad, meanAD, IQR, weightedMean, rank, skewness, kurtosis, cv, scale, fivenum, cov, cor (3 methods, pairwise/complete), table, unique, tabulate, findInterval, cut, hist, ecdf, cum*, sum, prod, diff, range, geometricMean, modes, qqnorm, qqline, bwNrd0, bwNrd, lowess (iter 0), merge, pivotLonger/Wider, xtabs, ftable, addmargins, propTable, marginTable, toRows/fromRows, completeCases, naOmit, subset, rbind.
Run on identities/invariances only: density, pretty, boxplotStats, cbind, factanal, omega, qcc types, cusum, ewma, ewmaSmooth, shewhartRules, processCapability, mqcc, qccOverdispersionTest, paretoChart, qccGroups, medianChart, ocCurves.
Not independently checked: qcc's p/np/c/u/g limits and probability limits, ocCurves' beta values, processCapability's confidence limits, mqcc's UCL, lowess robustness iterations. rank "random" not run.
Quantile types 1-2 differ from a naive fuzz at p = 0.28, n = 25 (rounding convention of the documented 4 eps fuzz): not reported.
Other files had no fault found.

Confirmed: high 1, medium 2, low 0.
