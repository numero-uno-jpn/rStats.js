# Second reading: lib/src/multivariate/

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | lda.ts:480,490 | matrix-form CV with an unused declared class: posterior `cols` has one more entry than the rows, so columns are mislabelled | confirmed | high |
| M2 | classIntervals.ts:427,363 | style "dpih" with IQR 0 (heavy ties) returns `brks: []`, no error | confirmed | medium |
| M3 | lda.ts:504 | `ldaPredict` with data-frame `newdata` (natural after a formula fit) returns empty results, no error | confirmed | medium |
| M4 | classIntervals.ts:232,278 | infinite values are kept: "equal" gives NaN breaks, "sd" gives `[]`, "fisher"/"jenks" give infinite breaks | confirmed | medium |
| M5 | ckmeans.ts:219 | weights containing zeros: NaN centre, totWithinss and BIC with no warning (218 of 3000 random runs) | confirmed | medium |
| M6 | isoMDS.ts:210 | square-matrix input, documented and typed, always throws | confirmed | medium |
| M7 | lda.ts:463 (206) | matrix form, `null` class label: row dropped from the fit, but `dataUsage` says all rows used; CV still returns a class for that row | confirmed | medium |
| M8 | lda.ts:270 | the documented default `tol` 1e-4 is not applied when omitted: omitted fits, `{tol: 1e-4}` throws | confirmed | medium |
| M9 | ca.ts:479 | `caCoord` with no `dim` on `ca(x, {nd: 1})` throws "subscript out of bounds" (R may do the same) | suspected | low |
| M10 | dist.ts:77,89 | `dist(Float64Array)` returns size 0; `dist([Float64Array, ...])` returns NaN; no error (outside the declared types) | confirmed | low |
| M11 | sammon.ts:107,150 | NA in `d` is rejected even with an initial `y` (I recall MASS's help allowing it) | suspected | low |
| M12 | lda.ts:178 | `prior: [1, 3]` is silently normalised (I believe MASS rejects priors not summing to 1) | suspected | low |

Known pattern (one line): `kmeans` reads `null` in `x` as 0 (`Number(v)`, readData).

## Confirmed findings
X = [[1,2],[2,1],[1.5,2.5],[5,6],[6,5.5],[5.5,7],[3,3],[2,2]], g = a,a,a,b,b,b,a,b.

**M1** `lda(X, g, {CV: true, levels: {grouping: ["z","a","b"]}}).posterior`
Got: cols ["z","a","b"], row 0 [0.912, 0.088]. So "z" (no observations) reads 0.912, which is a's probability. Expected: cols ["a","b"] (as the formula form and `ldaPredict` give) or three values with z = 0. Same with `groupLevels`. Cause: the matrix CV path uses `fit.lev` (all declared) while each refit's rows cover `_activeLev`; the formula path correctly uses `_activeLev`.

**M2** `classIntervals([1,1,1,1,1,1,1,1,5,6], 3, {style: "dpih"})`
Got: brks [] with only the "Binning grid too coarse" warning. Expected: an error (D1399 records that KernSmooth stops "scale estimate is zero for input data") or breaks, as `scalest: "stdev"` gives. Cause: `min(sd, iqr)` = 0, so a, b, delta are infinite/NaN, h is not finite, and `Array.from({length: NaN})` is empty.

**M3** `f = lda("g ~ x + y", D); ldaPredict(f, {newdata: {x: [1,6], y: [2,6]}})`
Got: {class: [], posterior.values: [], x.values: []}. Expected: two predictions, or an error. `newdata: [[1,2],[6,6]]` gives ["a","b"]. Cause: `toMatOrColumn` of a plain object is a "vector" with undefined length, giving zero rows.

**M4** `classIntervals([-Infinity,1,2,3,4,5], 3, {style: "equal"}).brks` -> [NaN, NaN, NaN, 5].
`classIntervals([1,2,3,4,5,Infinity], 3, {style: "sd"}).brks` -> [].
`classIntervals([-Infinity,1,2,3,7,9], 3, {style: "fisher"}).brks` -> [-Inf, -Inf, 1.5, 9].
Expected: non-finite values omitted with a warning, or an error. Breaks must be increasing numbers. Cause: only NaN is filtered.

**M5** `ckmeans([1,2,3,10,11,100], 3, {y: [1,1,1,1,1,0]})` gives bic NaN. Random cases such as `ckmeans([989,680,822,766], 3, {y: [0,2,3,0]})` give centers [680, 822, NaN] and totWithinss NaN. Expected: numbers (the objective is defined, a zero-weight value costs 0) or an error; `y` is documented as "finite and nonnegative". Cause: a cluster of total weight 0 has `mc = z0 + 0/0`. Where the result was finite it matched brute force.

**M6** `isoMDS([[0,1,2,3],[1,0,1.5,2.5],[2,1.5,0,1],[3,2.5,1,0]])` throws "d must be a dist object". The TSDoc and the parameter type say a square matrix is accepted (and `readD` parses it); `asDist(matrix)` works.

**M7** `lda(X, g with g[7] = null)`
Got: N 7, counts [4,3], dataUsage {nInput 8, nUsed 8, dropped []}. Expected: nUsed 7 with row 7 dropped as missingLabel (what the `naAction` path records), or an error. With CV: true, 8 classes are returned, the 8th predicted from a model of the other 7. Cause: `fitCore` drops the row in `keep`; `attachUsage(fit, values.length)` does not know.

**M8** x2 = column 2 of X times 1e-5. `lda(x2, g).svd` -> [2.811]; `lda(x2, g, {tol: 1e-4})` throws "variable 2 appears to be constant within groups". The TSDoc says "Default 1e-4". Cause: `options.tol === undefined ? [] : ...`. Either the default or the doc is wrong.

**M10** `dist(Float64Array.of(1,2,4))` -> {values: [], size: 0}; `dist([Float64Array.of(1,2), Float64Array.of(3,4)])` -> values [NaN]. Cause: `Array.isArray` tests; a typed array is taken as a column object or as a scalar.

## Coverage
Read completely: all 16 files (ca, cancor, ckmeans, classIntervals, cmdscale, dist, hclust, isoMDS, kmeans, lda, manova, mjca, naiveBayes, princomp, sammon, silhouette), plus the matrix converters in linalg/matrix.ts.

Ran: every exported function of the part.
Checked against independent calculations with no fault: hclust (400 random trees, 8 methods, against a brute-force agglomeration), kmeans (sums of squares and local optimality), ckmeans with positive weights (brute force), silhouette (brute force), cmdscale (distance reconstruction, scales 1e-200..1e200, add constant scale), sammon and isoMDS (stress recomputed), manova (two-group Hotelling), cancor (against lm R^2), ca (chi-square identity), mjca (indicator/Burt singular values against ca), promax (loadings = x rotmat), princomp scores, cov2cor, covWt and mahalanobis examples, doc examples of silhouette, classIntervals, ckmeans.

Not covered: independent values for varimax/promax rotation criteria, mjca adjusted/subset/supplementary columns, bclust, dpih bandwidth, BIC choice of ckmeans, lda CV against a closed form, naiveBayes posteriors by hand; very large n timing.

Confirmed: high 1, medium 7 (M2-M8), low 1 (M10). Suspected: 3, all low.
