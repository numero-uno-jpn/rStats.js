# Multivariate and clustering review (paths relative to lib/src/multivariate/)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| M1 | kmeans.ts:73,77,85,91 | null (and "") in x is clustered as 0 | confirmed | high |
| M2 | mjca.ts:328 | rowdist / rowinertia are not the chi-square distances / row inertias | confirmed (matches R's ca, see note) | high |
| M3 | classIntervals.ts:~360 | dpih with zero IQR returns brks = [] | confirmed | high |
| M4 | classIntervals.ts:230 | Infinity in var: NaN, Inf or empty breaks, no warning | confirmed | medium |
| M5 | lda.ts:480,490 | matrix-form CV with an unused level: posterior columns do not match the values | confirmed | medium |
| M6 | isoMDS.ts:210 | a square matrix, in the signature and docs, is always rejected | confirmed | medium |
| M7 | classIntervals.ts:~329 | fisher/jenks sample smaller than n: repeated and missing breaks | confirmed | medium |
| M8 | naiveBayes.ts:303 | predict: too few matrix columns / short data-frame column skipped silently | confirmed | medium |
| M9 | ca.ts:352 | caSummary abbreviates only a hard-coded list of names | confirmed | low |
| M10 | classIntervals.ts:319 | box with negative iqrMult returns unsorted breaks | confirmed | low |
| M11 | ckmeans.ts:109 | all-zero weights silently become unit weights | confirmed | low |
| S1 | classIntervals.ts:~240 | style "fixed": fixedBreaks ignored when n (default) >= number of distinct values | suspected | low |

## Details

### M1 kmeans: missing values become 0
`kmeans([10,11,null,12,30,31], 2)` -> cluster [1,1,1,1,2,2], centers [8.25],[30.5], no warning.
Expected: the error that `undefined` gives ("NA/NaN/Inf in foreign function call (arg 1)"); null is the library's missing value (dist, lda, princomp treat it so). 8.25 = (10+11+0+12)/4.
Also matrix, labelled table and data-frame forms (`{a:[10,null,30,31],b:[1,2,3,4]}` -> center [5,1.5]); "" also becomes 0.
Cause: readData uses Number(v); naNumbers is applied to centersInput only, not to x.

### M2 mjca row distances
Data (A,B,C): axu, axv, byu, byv, cxw, cyw, ayu, bxw, axu; `mjca(d,{lambda:"indicator"})`.
rowdist[0] = 0.1283. By hand: chi-square distance^2 of the indicator row = (1/Q) sum(n/n_j) - 1 = (9/4+9/5+9/4)/3 - 1 = 1.1, so 1.0488, which is exactly the norm of rowpcoord[0].
sum(rowinertia) = 0.0219; total inertia (inertiaT) = (J-Q)/Q = 1.6667.
Cause: sum((p_j - c_j)^2) without the division by c_j, then divided by sqrt(n).
Note: test/mjca.test.ts (~line 896) compares rowdist and rowinertia with R fixtures, so this very likely copies ca::mjca's own values. It is not listed in differences-from-r.md. Needs a decision (correct and document, or document).

### M3 classIntervals dpih, zero interquartile range
`classIntervals([1,1,1,1,1,1,1,1,2], 3, {style:"dpih"}).brks` -> [] (only a "Binning grid too coarse" warning).
Expected: an error (the scale estimate is 0, so there is no bin width), or breaks from the sd (`scalest:"stdev"` gives 5 breaks). Plausible with zero-heavy data.
Cause: scalest "minim" = min(sd, 0) = 0; standardised values are +-Inf/NaN, h is NaN and Array.from({length: NaN}) is empty. No check of sc > 0.

### M4 classIntervals with Infinity
x = [1,2,3,4,5,Infinity], n = 3, warnings [] in all: "equal" -> [NaN,Inf,Inf,Inf]; "sd" -> []; "headtails" -> [1,Inf]; "maximum" -> [1,...,4.5,Inf,Inf].
Expected: non-finite values dropped with a warning, or an error (the file's own message is "var has no finite values"). Only NaN/null are filtered.
Same symptom without Infinity for a range that overflows: `[-1.7e308,0,1,1.7e308]`, "equal", n=2 -> [NaN,Inf,1.7e308].

### M5 lda CV, matrix form, declared but unused level
x = [[1,2],[2,1],[1.5,1.8],[2.2,2.4],[8,9],[9,8],[8.5,8.2],[9.3,9.9],[20,1]], g = a a a a c c c c d;
`lda(x,g,{levels:{grouping:["a","b","c","d"]},CV:true})` ->
posterior.cols [a,b,c,d]; values[0] = [1, 1.3e-56, 0] (3 entries: a,c,d); values[8] (singleton d) = [NaN x4].
So column "b" holds c's probability and rows are ragged. The formula form gives cols of the active classes only.
Cause: cols and the singleton row use fit.lev; other rows come from the sub-fit's _activeLev (formula path at 427 uses _activeLev).

### M6 isoMDS with a matrix
`isoMDS([[0,3,4,5],[3,0,5,4],[4,5,0,3],[5,4,3,0]])` -> TypeError "d must be a dist object". `isoMDS(asDist(same))` works.
Expected: accepted. The type is `DistResult | readonly (readonly number[])[]`, the @param and spec say "square dissimilarity matrix", sammon and cmdscale accept it.
Cause: `if (Array.isArray(input)) throw` after readD has already parsed the matrix.

### M7 classIntervals sample smaller than n
`classIntervals([1..12], 6, {style:"jenks", largeN:5, sampProp:0.1})` -> brks [1,12,12,12,12,undefined,12]; "fisher" -> [1,6.5,6.5,6.5,6.5,12].
Expected: an error (4 sampled values cannot make 6 classes) or breaks from all values. Only the "sampling imposed" warning.
Cause: pool = min, max, ceil(sampProp*nobs) values; optimalRuns(pool, nn) is not checked for pool.length < nn. With defaults only for n above about 300.

### M8 naiveBayesPredict, missing columns
fit = naiveBayes([[1,10],[2,11],[3,12],[11,30],[12,31],[13,33]], a a a b b b).
`naiveBayesPredict(fit, [[2],[12]])` -> ["a","b"], no warning; the same as data frame `{V1:[2,12]}` warns "Type mismatch ... 'V2'". `{V1:[2,12], V2:[11]}` (unequal lengths) also returns without error.
Expected: the same warning (or an error) for the matrix; an error for unequal columns.
Cause: the matrix path creates a column for every predictor, filled with undefined, so `v in cols` is true; n comes from the first column and lengths are not checked.

### M9 caSummary names
Rows Black, White, Green, Brown -> names "Blck","White","Gren","Brwn".
Expected: one rule for every name (White is as long as Black). Cause: a literal table of names from test data (Black, Brown, "asia (michener)", ...) instead of an abbreviation rule.

### M10 box, iqrMult = -1
`classIntervals([1,2,3,40],2,{style:"box",iqrMult:-1})` -> [1,12.25,1.75,2.5,12.25,1.75,40], no error. Breaks are documented as increasing.

### M11 ckmeans, y = 0
`ckmeans([1,2,3,10,11,12], 2, {y:0})` -> sizes [3,3] as if unweighted. Expected: an error (total weight 0), or at least sizes 0.
Cause: "all weights equal" replaces them with 1.

### S1 (suspected)
`classIntervals([0,1,2,0,1,2,0,1], undefined, {style:"fixed", fixedBreaks:[0,1.5,10]}).brks` -> [-0.5,0.5,1.5,2.5] with warnings about n that the user never gave. The JSDoc says "fixed" does not use n. May copy classInt.

## Coverage
Read completely (code; some header type declarations skipped): classIntervals, lda, princomp, ca, cancor, silhouette, cmdscale, mjca, kmeans, manova, naiveBayes, sammon, isoMDS (from line 60), dist, hclust, ckmeans. Helpers in other folders not read.
Run: classIntervals, lda, ldaPredict, ca, caSummary, mjca, cmdscale (residual and orthogonality with repeated eigenvalues: fine), dist, silhouette, kmeans, hclust, cutree, ckmeans, naiveBayes(+Predict), isoMDS, sammon, cancor, princomp, manova(+Summary), mahalanobis.
Checks that passed: ckmeans and fisher breaks against brute force (600 random weighted/tied cases, 0 failures); scale/offset invariance of lda, cancor, princomp, kmeans, manova, cmdscale, sammon, hclust, ckmeans, dpih (isoMDS stress moves by up to 0.1 relative under rescaling, expected for its optimiser in original coordinates, D0708/D1535).
Not covered: caCoord, covWt, cov2cor, varimax/promax, princompPredict/Summary not run (read only); hclust linkages against brute force; manova against an independent computation; most doc examples.

Confirmed: high 3, medium 5, low 3 (11); suspected 1.
