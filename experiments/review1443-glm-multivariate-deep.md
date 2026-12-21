# Review 1.44.3 (GLM-5.3 Flash): multivariate

multivariate analysis. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/multivariate-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/multivariate/lda.ts:410 | In the matrix-input CV path of lda, the leave-one-out row whose class is emptied by the refit builds its NaN posterior from fit.lev (declared levels, including empty ones) and the result labels columns with fit.lev, while every predicted row is built from the sub-fit's _activeLev, so the posterior matrix is ragged and its columns do not line up with the `cols` labels; the formula-input path consistently uses _activeLev for both. | medium | not_confirmed |
| G2 | src/multivariate/naiveBayes.ts:160 | The naAction option of naiveBayes is honoured only for the formula input form; for the (x, y) / data-frame-plus-classes form it is accepted (it is in NaiveBayesOptions and passes checkOptions) but silently ignored, so rows are never dropped and each predictor skips its own missing values instead. | low | confirmed |
| H1 | src/multivariate/mjca.ts:342 | With lambda="indicator", the standard coordinates (colcoord) of supplementary categories are computed by dividing the supplementary principal projection by the squared singular value (eig[j]) instead of the singular value itself, so colpcoord != colcoord * sv holds for every active category but is broken (by a factor sv[j]) for every supplementary one. | medium | confirmed |
| H2 | src/multivariate/ca.ts:468 | caCoord validates the dim indices against result.sv.length, but then indexes the coordinate rows, which ca truncated to nd dimensions when the fit was made with nd, so dims beyond the retained dimensions are read past the end and silently yield NaN coordinates instead of R's "subscript out of bounds" error. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
The naAction option of naiveBayes is honoured only for the formula input form; for the (x, y) / data-frame-plus-classes form it is accepted (it is in NaiveBayesOptions and passes checkOptions) but silently ignored, so rows are never dropped and each predictor skips its own missing values instead.

Expected: naAction should behave the same on both input forms: with naAction "omit", rows missing the response or any predictor must be dropped before the per-class tables are built, giving the same tables as the formula form; with "fail" it must error. Instead the (x, y) form fits on all rows with per-predictor skipping, silently producing different means/proportions.

```js
const data = { y: ["a", "a", "b", "b"], x1: [1, 2, null, 4], x2: [10, null, 30, 40] };
const a = T.naiveBayes("y ~ x1 + x2", data, { naAction: "omit" });
const b = T.naiveBayes({ x1: data.x1, x2: data.x2 }, data.y, { naAction: "omit" });
return { formula: a.tables, xy: b.tables };
// formula (rows 1 and 2 dropped): x1.mean [1, 4], x2.mean [10, 40]
// (x, y) form (naAction ignored): x1.mean [1.5, 4], x2.mean [10, 35]
```
Output:
```
{"formula":{"x1":{"kind":"numeric","mean":[1,4],"sd":["NaN","NaN"]},"x2":{"kind":"numeric","mean":[10,40],"sd":["NaN","NaN"]}},"xy":{"x1":{"kind":"numeric","mean":[1.5,4],"sd":[0.7071067811865476,"NaN"]},"x2":{"kind":"numeric","mean":[10,35],"sd":["NaN",7.0710678118654755]}}}
```
Verdict: The output shows formula-form tables with x1.mean [1,4] and x2.mean [10,40] (rows omitted), while the (x, y) form gives x1.mean [1.5,4] and x2.mean [10,35], exactly the silently-ignored naAction behaviour claimed.

### H1
With lambda="indicator", the standard coordinates (colcoord) of supplementary categories are computed by dividing the supplementary principal projection by the squared singular value (eig[j]) instead of the singular value itself, so colpcoord != colcoord * sv holds for every active category but is broken (by a factor sv[j]) for every supplementary one.

Expected: The supplementary category projection sum(profile/count * activeStandardCoords) is a principal coordinate on the raw singular-value scale, so its standard coordinate is the projection divided by sv[j] (modeSv[j]), exactly as for lambda="adjusted" (modeSv) and lambda="Burt" (where modeSv === eig). Using eig[j] = sv[j]^2 for lambda="indicator" leaves the supplementary standard coordinates scaled by 1/sv[j] relative to the active ones and makes the result internally inconsistent; R's mjca keeps colpcoord = colcoord * sv uniform over active and supplementary categories for every lambda.

```js
const data = {
  rows: null,
  cols: ["a", "b", "c"],
  values: [
    ["x", "p", "u"], ["x", "p", "v"], ["y", "q", "u"],
    ["y", "q", "v"], ["x", "q", "u"], ["y", "p", "v"],
  ],
};
const fit = T.mjca(data, { lambda: "indicator", supcol: 3 });
// colpcoord must equal colcoord * sv on every axis; for active categories it does,
// for the supplementary categories (variable c) the ratio comes out as sv[j], not 1.
const check = fit.levelnames.map((nm, i) => ({
  name: nm,
  supplementary: fit.colsup !== "NA" && fit.colsup.includes(i + 1),
  ratio: fit.colcoord.values[i].map((v, j) => (v === 0 ? null : fit.colpcoord.values[i][j] / (v * fit.sv[j]))),
}));
return { sv: fit.sv, colsup: fit.colsup, check };
```
Output:
```
{"sv":[0.8164965809277259,0.5773502691896255],"colsup":[5,6],"check":[{"name":"a:x","supplementary":false,"ratio":[1,1]},{"name":"a:y","supplementary":false,"ratio":[1,1]},{"name":"b:p","supplementary":false,"ratio":[1,1]},{"name":"b:q","supplementary":false,"ratio":[1,1]},{"name":"c:u","supplementary":true,"ratio":[0.8164965809277259,0.5773502691896254]},{"name":"c:v","supplementary":true,"ratio":[0.816496580927726,0.5773502691896254]}]}
```
R:
```r
library(ca)
d <- data.frame(a = c("x","x","y","y","x","y"),
                b = c("p","p","q","q","q","p"),
                c = c("u","v","u","v","u","v"))
m <- mjca(d, lambda = "indicator", supcol = 3)
print(m$sv)
print(m$colcoord)
print(m$colpcoord)
```
```
[1] 0.8164966 0.5773503
              [,1] [,2]
[1,]  1.000000e+00    1
[2,] -1.000000e+00   -1
[3,]  1.000000e+00   -1
[4,] -1.000000e+00    1
[5,]  5.828671e-16    1
[6,]  4.579670e-16   -1
              [,1]       [,2]
[1,]  8.164966e-01  0.5773503
[2,] -8.164966e-01 -0.5773503
[3,]  8.164966e-01 -0.5773503
[4,] -8.164966e-01  0.5773503
[5,]  3.885781e-16  0.3333333
[6,]  3.053113e-16 -0.3333333
```
Verdict: The output shows active categories have colpcoord/(colcoord*sv) ratio 1 on both axes, while the supplementary c:u and c:v categories have ratios 0.8165 and 0.5774 (i.e. sv[j]), confirming the supplementary standard coordinates are divided by sv^2 instead of sv; R's output keeps the uniform sv scaling.

### H2
caCoord validates the dim indices against result.sv.length, but then indexes the coordinate rows, which ca truncated to nd dimensions when the fit was made with nd, so dims beyond the retained dimensions are read past the end and silently yield NaN coordinates instead of R's "subscript out of bounds" error.

Expected: The dim subscripts must be checked against the number of coordinate columns actually retained (min(nd, sv.length)), since ca stores only that many columns in rowcoord/colcoord when nd is given; requesting a dropped dimension should raise R's subscript error, not return NaN-filled coordinates.

```js
const fit = T.ca([[7, 4, 1], [4, 7, 1], [1, 1, 5], [2, 2, 8]], { nd: 1 });
const a = T.caCoord(fit, { dim: [1] });
const b = T.caCoord(fit, { dim: [1, 2] });
return {
  svCount: fit.sv.length,
  retainedCoordColumns: fit.rowcoord.values[0].length,
  dim1: a,
  dim12: b,
};
```
Output:
```
{"svCount":2,"retainedCoordColumns":1,"dim1":{"rows":{"rows":null,"cols":["Dim1"],"values":[[-0.8885939790364253],[-0.8885939790364258],[1.2230907740647359],[1.0637183398684222]]},"columns":{"rows":null,"cols":["Dim1"],"values":[[-0.7319250547113996],[-0.7319250547114003],[1.3662601021279464]]}},"dim12":{"rows":{"rows":null,"cols":["Dim1","Dim2"],"values":[[-0.8885939790364253,null],[-0.8885939790364258,null],[1.2230907740647359,null],[1.0637183398684222,null]]},"columns":{"rows":null,"cols":["Dim1","Dim2"],"values":[[-0.7319250547113996,null],[-0.7319250547114003,null],[1.3662601021279464,null]]}}}
```
R:
```r
library(ca)
m <- ca(matrix(c(7,4,1,2,4,7,1,2,1,1,5,8), nrow = 4), nd = 1)
print(ncol(m$rowcoord))
print(try(cacoord(m, dim = 1:2)))
```
```
[1] 1
[1] "Error in obj$rowcoord[, dim] : subscript out of bounds\n"
attr(,"class")
[1] "try-error"
attr(,"condition")
<subscriptOutOfBoundsError in obj$rowcoord[, dim]: subscript out of bounds>

[stderr] Error in obj$rowcoord[, dim] : subscript out of bounds
```
Verdict: The output shows retainedCoordColumns is 1 yet caCoord with dim [1,2] returns a Dim2 column filled with null (NaN) instead of raising a subscript-out-of-bounds error, exactly the silent NaN behaviour claimed; R errors.

Confirmed by the model: 3 of 4
