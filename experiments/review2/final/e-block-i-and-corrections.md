| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| E1 | src/models/nls.ts:289 | SSfpl on falling data: about half of the fits fail (150 of 300; new.mjs 0); scal is now positive but A and B still start as ymin / ymax | confirmed | high | new2 (back to 1.49.1) |
| E2 | src/internal/missing.ts:21,34,51 | the first pass is quadratic where many "" come before the first text (a sorted label column): table() of 1e5 labels 10 ms -> 4254 ms | confirmed | medium/high | 1.49.2, twice as slow in new2 |
| E3 | src/internal/missing.ts:19-23 | an array of only "" is now numbers, for label functions too: table loses the counts, unique and modes give NaN | confirmed | low/medium | new2 |
| E4 | src/models/metaAnalysis.ts:673 (scoreRoot) | the rescue can return a local maximum of the likelihood that is not the largest one | confirmed | low/medium | new2 (was an error) |
| E5 | src/data/grouping.ts (aggregate), src/models/loglin.ts (loglin, loglm) | typed arrays still refused: aggregate with an Int32Array column, loglin / loglm with typed rows | confirmed | low | older, fix incomplete |
| E6 | src/models/kenwardRoger.ts (ddf) | ddf([Int32Array]) gives NaN without an error | confirmed | low | older, fix incomplete |
| E7 | src/causal/moderation.ts:210 | X * scale(C): error "factor g has new level zz" when a row left out of the fit holds another level | confirmed | low | new2 (1.49.1 gave a number) |
| E8 | src/models/emmeans.ts:723 | poly contrasts from k = 21: only the degrees with tiny entries became integers, many others are still not | confirmed | low | older, fix incomplete |
| E9 | src/timeseries/arima.ts:928 | predictArima(fit, 0) is an error, predictAr(fit, 0) gives empty results | confirmed | low | new2 |
| E10 | brunnerMunzelTest, corTest, cor, cohensD, hedgesG | (x, labels) still gives NaN silently; pairwiseWilcoxTest(x) without g and corTest(x) still "Cannot read properties of undefined" | confirmed | low | older, siblings |

E1. x = 0,2,..,24; y = 8.9717 8.9307 8.831 8.5956 8.0711 7.0416 5.4448 3.6903 2.3629 1.6146 1.261 1.1079 1.0441; nls("y~SSfpl(x,A,B,xmid,scal)").
old: "step factor reduced below minFactor"; new: A 1.0000, B 9.0000, xmid 12.4945, scal -2.2143; new2: the error. With start {A:9, B:1, xmid:12, scal:6}: A 9.0000, B 1.0000, scal 2.2143.
A + (B-A)/(1+exp((xmid-x)/scal)) is unchanged under (A,B,scal) -> (B,A,-scal), so new2's sign convention is fine, but A = ymin, B = ymax with scal > 0 is a rising start. Swap A and B when the trend falls. Falling, 100 sets each, noise sd 0 / 0.02 / 0.15: 50 / 49 / 53 failures; starting from A = y[0], B = y.at(-1): 0. Rising: 0 failures.

E2. For each "" needsCopy calls isNumeric, which scans to the first text (twice: `x.some(v => v !== "")` too); rows of "" call holdsText(whole) each. 5e4 "" then 5e4 text labels: table 10 / 2124 / 4254 ms (old / new / new2), unique 2 / 2036 / 3757, rank 17 / 1963 / 3702. Matrix of 2e4 rows [""] and a last row ["a"], t(): 1 / 2.5 / 3536 ms. Decide once per array (and once per matrix) and keep the answer. Ordinary numbers are not slower (mean of 1e6: 41-66 ms in all three); a Float64Array of 1e6 costs one copy more (46 -> 94 ms).

E3. table(["","",""]): {values:[""],counts:[3]} -> {values:[],counts:[]}; unique(["",""]) [""] -> [NaN]; modes(["","",""]) value "" frequency 3 -> NaN, NaN. The same labels with one other text beside them are counted (table(["a","",""]) = 1, 2). split and tapply still keep the group "".

E4. rma(y,v,REML), y = 0.228 -4.606 0.189 0.699 4.784, v = 5.163 4.095 0.402 0.178 6.86: new: error of non-convergence; new2: tau2 = 1.8312, but the restricted log-likelihood is higher by 0.067 at tau2 = 0. 3 of 13 rescued REML fits in 8000 random sets; the largest gap seen in another run was 1.36 (tau2 = 110.2 against 0.23). Ordinary Fisher scoring has the same weakness (older), but here the starting point is an arbitrary point of a cycle. Compare the likelihood with that at 0 and at the other sign changes.

E5. aggregate("y ~ g", {y: Int32Array [1,2,3,4], g: a a b b}, mean): "column 'y' must be an array" in all three (Float64Array works; expected 1.5, 3.5). loglm("~ 1+2", [Float64Array [10,20], Float64Array [30,45]]): "'.v2' is not a dimension of the table" (plain rows: lrt 0.40837). loglin with typed rows: "'margin' must contain names or numbers ...".

E6. kenwardRoger(fit).ddf([Int32Array [0,1]]): NaN; with [[0,1]]: 7.

E7. Data with one row whose Y is NaN and whose g is "zz" (no other "zz"): simSlopes(lm("Y~X*W+X*scale(C)+g"), pred X, modx W): old [0.179, 0.688, 1.197]; new2 "factor g has new level zz". predictionMatrix is built on all rows of data, although only `rows` are used: pass those rows only. (With X*C in place of X*scale(C) it works.)

E8. Entries against the exact discrete Chebyshev integers: all right up to k = 20; k = 21: degrees 10, 11, 12 not integers; k = 24: 7 8 9 10 13 17 21 not, 23 now is; k = 30: 4, 7-21, 23-25 not. They remain proportional, so t and p are right; only estimate and SE are on another scale than documented ("scaled to the smallest integers"). Use exactPolynomial wherever the search to 1000 fails.

Also: the differences page has no entry for dunnettTest's departure from PMCMRplus (nothing found in the worktree's CHANGELOG or docs either; suspected missing).
