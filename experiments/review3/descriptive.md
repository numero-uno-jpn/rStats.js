# descriptive: third reading of 1.49.2

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| D1 | factanal.ts:326 factorScores (regression) | `scores: "regression"` with `rotation: "promax"` leaves out the factor correlations: not Thomson's scores | confirmed | high | older |
| D2 | qccTools.ts:592 paretoChart, named form | `""` in the object form is glued on as text: percentages 5.9 instead of 38.5 (the array form was fixed) | confirmed | medium-high | older; sibling missed by 1.49.2 |
| D3 | xtabs.ts:187 xtabs, weights | `""` in the left-hand side or in a weights column is summed as 0 (null and an array of weights give NaN) | confirmed | medium-high | older; sibling missed by 1.49.2 |
| D4 | factanal.ts:323 factorScores | rows given as Int32Array (any integer typed array): the scores are truncated in between, wrong numbers | confirmed | medium | older; sibling missed by 1.49.2 |
| D5 | qcc.ts:496 shewhartRules | a group mean exactly on the center is put on one side by rounding: false (or missed) run signals | confirmed | medium | older |
| D6 | qccTools.ts:254 processCapability, `nu` | Cpm's interval uses n(1+d^2)/(1+2d^2); Boyles / Satterthwaite is n(1+d^2)^2/(1+2d^2): coverage 100 % for 95 % | confirmed | medium (documented as qcc's formula, but named Boyles's) | older |
| D7 | quantile.ts:80 quantileOfOrdered, types 1, 2 | n p a hair above an integer (100 x 0.07) gives the next value | confirmed | medium | older |
| D8 | boxplotStats.ts:73 | a value exactly on the fence is an outlier or not by rounding (units) | confirmed | medium | older |
| D9 | table.ts:232 cut (number of intervals) | a value exactly on a made break changes interval with the unit | confirmed | medium-low | older |
| D10 | lowess.ts:155, default delta | equally spaced x, n = 201, 301, 401: the smooth changes with the unit of x by up to 0.12 (noise sd 1) | confirmed | low-medium | older |
| D11 | hist.ts:243 classCount "FD" | number of classes depends on the origin (5 significant digits) | confirmed | low-medium | older |
| D12 | basic.ts:209 mean, trim | trim 0.29 of 100 or 200 values trims 28 / 57 instead of 29 / 58 | confirmed | low | older |
| D13 | qcc.ts:571 fitQcc | newdata with typed-array rows is an error, though data may have them | confirmed | low | 1.49.2 (half a fix) |
| D14 | hist.ts:127 pretty | the unit chosen at an exact tie (range 7, 14: cell 1.4) depends on the unit of the data | confirmed | low | older |
| D15 | qcc.ts:737 cusum, ewma | after one missing value every later sum is NaN: later signals are lost without a warning | confirmed | low-medium | older |

Scripts: a.mjs ... g.mjs in this folder. "R does the same" below is from memory of R's behaviour, not checked.

## Evidence
**D1.** With pattern L = L0 U (U = rotmat, L0 unrotated), the model L0 f0 = L f gives f = U^-1 f0, so the scores must be F0 U^-T. Bartlett obeys it to 1e-15, varimax regression too; promax regression is off by up to 0.87 (sd units). The library gives z R^-1 L; Thomson's is E[f|z] = z R^-1 L Phi, Phi = U^-1 U^-T. Simulation (n = 5000, two factors with correlation 0.5, loadings 0.7; Phi estimated 0.48): mean squared error against the true factor 0.444 library, 0.246 with Phi (Bartlett 0.349); regression scores must have the smallest. Correlation with the true factor 0.764 against 0.871. The two score columns correlate -0.35 (library) against +0.60. The code comment says "No factor covariance enters"; not in differences-from-r.md. R may do the same (not checked).

**D2.** `paretoChart({a:3,b:5,c:"",d:5}).percentage` = [5.88, 5.88, 3.53, 0], cumFrequency "13" (string). Right: [38.46, 38.46, 23.08, NaN] (5/13, 5/13, 3/13), as the same call with null, and as the array form in 1.49.2. `Object.values(...).map(naNumber)` turns only null into NaN; the total becomes the text "85".

**D3.** `xtabs("n ~ a", {a:["x","x","y"], n:[1,"",3]}).counts` = [1, 3]; with null, and with `weights: [1,"",3]` as an array: [NaN, 3]. `weights: "n"` (a column's name) also gives 0. CHANGELOG 1.49.2: "" among numbers "is now a missing value"; the TSDoc: a missing value makes its cell NaN. Cause: `Number("")` is 0.

**D4.** Seven rows [[1,2,3],[2,3,5],[3,1,2],[5,2,1],[2,2,8],[4,4,4],[1,3,2]], 1 factor, regression: plain scores -0.239, 0.602, -0.663, ...; the same rows as Int32Array 0.0016, 0.998, -0.0024, ... `x.map(r => r.map(v => v - mean))` keeps the integer type. Bartlett the same. Uniquenesses and loadings are right (cov uses matrixValues). cor, omega, scale, mqcc, qcc are equal for both.

**D5.** xbar chart of [52,52,53],[52,52,53],[52,51,52],[53,50,51],[51,53,50],[50,52,52],[53,50,50],[53,52,50],[52,52,50],[52,53,52]: `violatingRuns` = [9]. Group sums 157,157,155,154,154,154,153,155,154,157; the total 1550 makes the center exactly 155/3, so groups 3 and 8 are ON the center, which ends a run (TSDoc: strictly on one side): no run of 7, right value []. The library has 51.666666666666664 against 51.66666666666667. The data divided by 10 give []. In random charts of 20 groups the runs differ between integers and tenths in 11 of 4000 R charts and 1 of 4000 xbar charts. xbar.one 0 of 4000; np and p 0 of 5000 against exact arithmetic. beyondLimits never differed.

**D6.** n sigma-hat^2 + n(xbar - T)^2 is sigma^2 times a noncentral chi-square with n df and ncp n d^2: mean n(1+d^2), variance 2n(1+2d^2); 2 mean^2 / variance = n(1+d^2)^2/(1+2d^2). Simulation, n = 30, d = 2, 4000 runs: the library's 95 % interval covers 100 %; with the square 94.8 %. At d = 0 both agree. qcc has the formula without the square (from memory); the TSDoc gives it as Boyles's.

**D7.** `quantile(1..100, 0.07, {type: 1})` = 8. Type 1 is the smallest x with F(x) >= p, and `ecdf(1..100)(7)` = 0.07: right value 7. Type 2: 8 instead of 7.5. p = 0.07, 0.14, 0.28, 0.55, 0.56 at n = 100; 42 of 2079 cases (p = 0.01..0.99, n = 20..1000, types 1 to 3) are wrong, all of types 1 and 2. floor takes a relative fuzz, but the test g = 0 an absolute 4 eps with "<".

**D8.** `boxplotStats([25,20,26,20,18,21,14,24,20])`: hinges 20 and 24, fence 20 - 6 = 14, the value 14 is on it: no outlier, whisker 14. The same / 10: out [1.4], whisker 1.8. 345 of 20000 random samples of whole numbers (1.7 %) change with the unit. R does the same.

**D9.** `cut([19,9,18,24,6], 6)` = [5,1,4,6,1]; / 10: [5,2,5,6,1]. Range 6..24, step 3, so 9 is the end of (6, 9] and 18 of (15, 18]: the first is right. 237 of 5000 random samples. R does the same.

**D10.** x = 0..n-1, `lowess(x, y, {f: 0.05})` against x / 10: up to 0.11 to 0.12 for n = 201, 301, 401 (5.6e-3 at f = 2/3, n = 201); with `delta: 0` 1e-14. The default delta is a whole number of steps (2, 3, 4), and `x + delta` against the next x is decided by rounding, so other points are fitted and the rest interpolated. n = 101 and 501: no difference. The comment in the code says this is as R.

**D11.** 97 of 300 samples (80 values, one decimal, sd 12) have another number of classes after adding 100000: e.g. 18 classes against 10. The IQR is taken from 5 significant digits. R does the same (the comment says it was checked).

**D12.** floor(100 * 0.29) is 28 (28.999999999999996). `mean(squares of 1..100, {trim: 0.29})` = 2711.5, the mean of the middle 42 values 2697.17. Only 0.29 at n = 100, 200 of the grid tried. R does the same.

**D13.** `qcc([[1,2],[3,4]], {type:"xbar", newdata:[Int32Array.from([1,2])]})`: "newdata must have the form of data"; as `data` such rows work in 1.49.2 (an error in 1.49.1). cusum the same. fitQcc needs plainArrays(options.newdata).

**D14.** hist([2,7,6,16,15,4,3,3,9]) has breaks by 2, the data / 10 by 0.5. Both are valid histograms; R's order of operations.

**D15.** `cusum([10,11,9,NaN,10,18,20,22,10])`: pos is NaN from point 4 on, violations empty, no warning. ewma the same. D1187 says rStats.js "leaves the missing values out" for cusum, which holds for the estimate only.

## Read and tested without a fault
All 19 files read completely, and every hunk of the diff. Tested:
- cor (Pearson, Kendall, Spearman; complete and pairwise) against brute force with ties and missing values;
- merge (inner, all; two keys, "NA" against null) against brute force; pivotLonger / pivotWider round trip;
- xtabs with weights against repeated rows; margins, proportions, ftable;
- skewness and kurtosis types 1 to 3; density of all 7 kernels: weights against repeated rows equal, total mass and variance right;
- ocCurves of p, np, c, u by enumeration, R and S by simulation (the 1.49.2 hunk is right);
- mqcc: phase I and prediction rates 5 %; the five sigma estimates of the xbar chart agree with each other and with the simulated sigma; capability indices;
- factanal and omega: order of rows and columns, units, origin; lowess: order of rows with ties, units of y, one infinite y (1.49.2 hunk);
- rank, mad, weightedMean, findInterval, scale, hist with Scott's rule at another origin; medianChart, d2 / d3, checkNewdata, ppoints read only or by single calls.

## Not reached
- fromRows, toRows, rbind / cbind, subset, naOmit, qccGroups, ewmaSmooth, qqline, cumulative functions: read only.
- merge's row order for tied keys and its text keys ("1e+05" for 100000 against the string "100000" does not match: seen once, R's rule as far as I know, not followed up).
- cov / cor of values of extreme size, density with from / to inside the data, omega near Heywood cases, local minima of factanal.
- results handed on to format and to plot data.
