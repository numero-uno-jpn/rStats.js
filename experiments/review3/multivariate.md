# multivariate, third reading of 1.49.2

MV12 is new in 1.49.2 (from the diff: a square matrix was a TypeError before); all others are older. MV1 to MV7, MV9 to MV11 and MV14 were run on lib/old.mjs with the same fault; for MV8 and MV13 the age is from the diff (lines not changed), not run on old.mjs.
Scripts: a.mjs to f.mjs in this folder.

| id | file:line | fault | status | severity | age |
|---|---|---|---|---|---|
| MV1 | manova.ts, responseColumns (`as.numeric`) | `cbind(as.numeric(y), z)` with a `null` in numeric y: y is replaced by codes of its values sorted as TEXT; no warning | confirmed | high | older |
| MV2 | naiveBayes.ts, `if (Array.isArray(a))` | naiveBayes(matrix, y, {naAction}): the option is ignored: "omit" keeps the incomplete rows, "fail" does not fail; `dataUsage` says the row was dropped | confirmed | high | older |
| MV3 | classIntervals.ts, `nn === nobs` block | style "fixed": `fixedBreaks` thrown away when the default n reaches the number of distinct values (any Likert item); warning speaks of n only | confirmed | high (a warning, but about something else) | older |
| MV4 | naiveBayes.ts, naiveBayesPredict `p <= eps` | a density that underflows to 0 is replaced by 0.001, larger than real densities of a variable in large units: the impossible class wins; the answer depends on the unit | confirmed | high (e1071 has the same documented threshold; not run) | older |
| MV5 | mjca.ts, colPrincipal | lambda "indicator" with supcol: principal coordinates of supplementary categories too small by the factor sv of each axis; their colcor wrong too | confirmed | medium | older |
| MV6 | lda.ts, ldaPredict `"values" in given` | newdata as columns, one predictor named `values`: returns no predictions, silently | confirmed | medium | older; the 1.49.2 repair left it out |
| MV7 | lda.ts, `sd === 0` | a variable constant within groups up to rounding (0.3 and 0.1+0.2) passes: scaling 5e16, svd 2.5e16, no warning; the exactly constant one is an error | confirmed | medium | older; D1617 describes a relative check that the code does not have |
| MV8 | naiveBayes.ts, predict | class with one training row (sd NaN): never predicted, all posteriors of all classes NaN; also NaN for all with a declared empty class; no warning | confirmed | medium (R probably the same, not run) | older |
| MV9 | classIntervals.ts, "maximum" | equal gaps (any integer data): more classes than n, no warning | confirmed output; whether classInt does so unknown | medium | older |
| MV10 | ckmeans.ts ssq, classIntervals.ts optimalRuns | one value far BELOW the others (ratio about 1e9 to the spread): not the optimal partition; the mirrored data are right | confirmed | low | older |
| MV11 | ckmeans.ts bic | rows of weight 0 change the chosen k against the rows removed | confirmed; the rule may be Ckmeans.1d.dp's | low | older; the 1.49.2 comment says a value of weight 0 "does not count" |
| MV12 | isoMDS.ts readD | an asymmetric square matrix is accepted, the start from one triangle, the stress from the other (sammon stops) | confirmed | low | new in 1.49.2 (a square matrix was an error before) |
| MV13 | kmeans.ts | centers as a Float64Array: wrong error "must have same number of columns" | confirmed | low | older |
| MV14 | classIntervals.ts "sd" | `sdM` not sorted gives breaks not increasing | confirmed | low | older |

## Evidence

**MV1.** y = [1.5,10,2,3,4,12,7,8.5,null], z = [2,1,4,3,6,5,8,2,1], g = aaaabbbbb. manova("cbind(as.numeric(y),z)~g").residualSSP[0][0] = 24.00.
With `cbind(y,z)`, with NaN for null, or with the row removed: 80.375 (all three agree). as.numeric of a number is the number.
Cause: `vals.every(x => typeof x === "number")` is false for null, so the factor branch runs: "10" < "12" < "2".
Also ~1 with y = [1.5,10,2,null,30], z = [2,1,4,3,7]: mean of y 2.5 instead of 10.875.

**MV2.** X = [[1,5],[2,NaN],[3,7],[10,8],[12,9],[13,12]], y = aaabbb. naAction "omit": sd of V1 in a = 1 (rows 1,2,3); as a data frame 1.4142 = sd(1,3), right, since row 2 is incomplete.
"fail" returns a fit; with the data frame form it is an error by the code. dataUsage of the matrix fit: nUsed 5, row 1 dropped: not what was computed.

**MV3.** x = 1,2,3,4,5,1,2,3,4,5,3,3 with {style:"fixed", fixedBreaks:[0,2.5,6]} and n undefined: brks [0.5,1.5,2.5,3.5,4.5,5.5]. With n = 2: [0,2.5,6].
The function's own text: styles "fixed", "headtails" and "box" do not use n. Style "fixed" is missing from the exclusion (`style !== "headtails" && ... "box" && ... "dpih"`).

**MV4.** x (yen): A = 2.95e6, 3e6, 3.05e6, 3e6 (sd 40825); B = 4e6, 5e6, 6e6, 5.2e6 (sd 822598). New x = 5e6: predicted "A", posterior 0.9995.
5e6 is 49 sd from A and 0.06 sd from B; the density under A is exp(-1200)/..., so the posterior of B is 1. The same data in million yen: "B", 0.998.
The threshold 0.001 is compared with a density of 4.8e-7 under B. A cure: log densities for numeric predictors, or at least the threshold not above the other classes' densities.

**MV5.** Variable a given again as the supplementary s (c.mjs). A supplementary column identical to an active one has that column's coordinates.
colpcoord of a: 1.6343, -0.3945; of its twin s: 1.4824, -0.3315 = these times sv (0.9070, 0.8403). colcoord of both are equal, so colpcoord = colcoord x sv fails for s only.
The library's ca() on the indicator matrix with s as supcol gives 1.6343, -0.3945 for s. So the value used is the Burt principal coordinate. "Burt" is right (twin equal).
"adjusted" gives the twin 1.4824 against 1.3226; there the convention is the ca package's (D1529), no claim.
colcor in e.mjs: a 0.3548, twin 0.2037.

**MV6.** lda("g~values+b", ...) then newdata {values:[1,6], b:[2,3]}: class []. The same data with the column called w: ["a","b"].

**MV7.** lda([[.3,1],[.1+.2,2],[.3,3],[.7,2],[.7,4],[.7,3]], aaabbb): scaling [5.1e16, 0], svd 2.5e16, warnings []. With .3 for .1+.2: "variable 1 appears to be constant within groups".
D1617 and the option's text say the check without tol is relative to each variable's scale; the code tests only sd === 0 (and tol only if given).

**MV8.** naiveBayes g = a,a,a,b, u = 1,2,3,9: predict u = 9 gives "a", raw [NaN, NaN]. The only row of b is exactly 9, a's mean is 2 (sd 1).
levels {g:["a","b","z"]} with z unused: raw [NaN,NaN,NaN] for every row, though z has prior 0 and a, b are well defined.

**MV9.** [1,2,3,4,10,11,12,20], n = 4, "maximum": brks [1,1.5,2.5,3.5,7,10.5,11.5,16,20], 8 classes. All gaps equal to the third largest (1) become breaks. With slightly unequal gaps: 4 classes.

**MV10.** 15 values in 0..100 and -1e9, k = 4: totWithinss 1013.789; the same values with the sign changed: 985.581, which is also the optimum of the 15 values with k = 3.
Random check: 0 of 100 wrong at -1e8, 2 of 100 at -1e9, 100 of 100 at -1e12. jenks the same. The cumulative squares start with the outlier. A cure: cumulate from the other end, or about a value near.

**MV11.** 9 values with weights 1 to 3 and 5 with weight 0, k in [1,6]: another number of clusters than without the 5 values in 97 of 200 random data sets (107 in 1.49.1). `nc`, the count in the variance's (n_c - 1)/n_c, counts them.

**MV12.** A 7 x 7 matrix with only d[0][5] changed: stress 37.60; its transpose 29.98. R's as.matrix of a dist is always symmetric; sammon says "dissimilarity matrix must be symmetric".

**MV13.** kmeans([1,2,20,21], Float64Array.from([1,20])): the error; as an array it clusters.

**MV14.** sdM [2,-1,0]: brks [17.53, 0.57, 6.22].

## Read and tested without a fault

All 16 files read completely, and the whole diff.
- lda: posteriors against the definition (own prior, given prior, at prediction), CV against leave-one-out by hand, units and origin of variables, factor predictor, missing row against removed, named newdata in another order.
- manova: Wilks against determinants, two groups (the four F equal), units, row order, level names, missing row, unused level, typed columns.
- cancor: units, origin, column order, constant and collinear columns, correlation of the canonical variates.
- ca: multiples of the table, row order, doubled row, inertia against chi-square / n, supplementary row, nd 1, caCoord types. mjca: rowdist/rowinertia against ca() and the norm of the coordinates (the 1.49.2 repair is right for "indicator" and for a subset; for "Burt" and "adjusted" the rows' inertias add up to the indicator's total, not to inertiaT), variable order.
- ckmeans, fisher, jenks against brute force; weights against repeated rows for fixed k. kmeans (Hartigan-Wong): no single transfer improves; scale.
- hclust, 8 methods: row order, cutree, sum of squares for ward.D2, `members` against repeated rows for average and complete. silhouette against the definition.
- classIntervals, 11 styles: order, unit and origin, missing values. dist (Minkowski, missing values, binary, canberra), cmdscale (distances recovered, add and its unit), sammon (order, unit, definition).
- covWt, princomp (cor, covmat, units, predict), mahalanobis, varimax (criterion against a grid), promax.
- isoMDS: order; its result depends on the unit (3.316 against 4.252 with the data times 100): already D0708.

## Not reached

- kmeans Lloyd, Forgy, MacQueen and nstart, bclust and the kmeans style of classIntervals: read, not checked by numbers. dpih only for invariance.
- hclust `members` for the ward, centroid and median methods; caSummary only looked at; mjca subset with "adjusted" and "Burt"; format() of these results; emmeans of a manova fit.
- princomp against prcomp (my check had an error of its own; the comparison by covariance passed).
- No comparison with R itself (not available here).
