# The edge check of 1.38.0's functions (after 1.40.1, 2026-12-09, session 66)

The user asked whether the recent statistical code had been checked comprehensively for edge cases, cancellation,
overflow and underflow. The answer (in Japanese, to the user): the covering arrays of 1.35.1 vary the inputs by the
axes na, ties, constant, single, smallN, times 1e300 and 1e-300, times 2^-20, plus 1e8, an outlier and weights; not by
scales of 1e±150 (values in range whose squares are at the edge), a common part of 1e15, large samples or many levels;
and for 1.38.0's functions (silhouette, ckmeans, classIntervals, naiveBayes, naiveBayesPredict) the arrays left out a
missing point for silhouette, the scales for each style family of classIntervals and for bclust, and new values far
from the training data with many predictors for predict. The user chose to do this part (B) first: every function
of 1.38.0 on every axis, with R.

Written for rStats.js. Everything about R here is from its output and help pages (no R or GPL source read).

## 1. The design

- A new experiment `experiments/fuzz1351-multivariate-clusteredge.R` (arrays
  `briefs/check-1.35.1/arrays/fuzz1351-multivariate-clusteredge.json`), the existing ones unchanged. The extra factors
  `scale` (1e150, 1e-150, 1e300, 1e-300, 2^-20), `shift` (1e8, 1e15, added before the scale) and `size` (2 to 5, or
  10000; 1000 where the work grows as n^2: silhouette, hclust, bclust) vary every function; `miss` (one NA) for
  silhouette; `@na` and `@constant` for bclust; shapes `manyPredictors` (30 numeric columns) and `manyClasses20` for
  naiveBayes; `farOut` (new values 1e10 standard deviations away) for predict. The AXES of scripts/fuzz-coverage.mjs
  are not changed: the case's `axes` name them (scaleHuge for 1e150, offset for 1e15, largeN at 10000).
- `fz_alone` runs each level once alone besides the arrays (843 cases).
- A case keeps its data before the shift and the scale (`raw`, in the fewest digits that read back the same double)
  with `shift` and `scale`; the test makes `(raw + shift) * scale` as R did (the same doubles: IEEE operations round
  alike), so that large samples are stored once and the unscaled data are at hand.
- The test `test/fuzz1351-multivariate-clusteredge.test.ts` (the calls of the 1.38.0 test moved unchanged to
  `test/helpers/cluster138.ts`):
  1. every case agrees with R or is a known difference;
  2. invariance under the scale: every scaled case (no common part, or a power of 2) gives the unscaled answer,
     scaled (clusters, widths, probabilities the same; breaks and centres times the scale; sums of squares times its
     square, honestly Infinity or 0 out of range). bclust and pretty breaks are left out (classInt's jitter and
     pretty round in base 10); predict too (e1071's threshold and eps are absolute bounds on densities);
  3. invariance under the common part: where the scale is 1 or a power of 2 the data less shift * scale are exact,
     and the answers on them are the same, the locations less it. This decides who is right where R and rStats.js
     differ by digits on 1e15 + values.

## 2. Running R (in time order, the failures kept)

1. The first run hung for about an hour after "caught segfault" (the container did not exit). A run printing each
   case's name stopped at a different case (classIntervals, quantile, n = 10000); that case alone did not crash.
2. classInt's jenks on 10000 values with few distinct ones (ties: no sample) loops in R: tens of minutes in the
   emulated R. Forbidden in the arrays (jenks x large); rStats.js's jenks on such data is part of the speed note below.
3. The crash moved between runs (naiveBayes, bclust): memory was 160 MiB, far from the limit. Bisected: silhouette
   then naiveBayes and Ckmeans then naiveBayes never crashed; bclust then naiveBayes did. With `gc()` after every case
   it crashed right after one case: classIntervals style bclust on 40 values times 1e300 (seed 1383315).
   Probes 1 and 2 (`experiments/clusteredge-probe1.R`, `-probe2.R`): with those values, classIntervals(style =
   "bclust") reports hclust's "NA/NaN/Inf in foreign function call (arg 10)" twice, jitters, fails, and the next
   `gc()` segfaults ("memory not mapped"); the same values unscaled do not, nor does e1071's `bclust` called directly
   (10 seeds, with and without jitter), nor a simple rnorm sample times 1e300 (probe 1). Not followed further (the
   cause is inside classInt or e1071, whose sources are not read). The experiment records those cases (bclust style
   at 1e300) with the error "R not run: ..." (D1400).
4. With that, the whole experiment ran (25 minutes, 843 cases, 27.6 MB).
5. jsonlite writes numeric options in 15 digits: fixedBreaks near 1e15 (999999999999994 ... 1000000000000004) were
   recorded as 1e15 three times, and rStats.js warned "variable range greater than fixedBreaks" where R did not. The
   experiment now records numeric vector options (fixedBreaks, sd_m, range.x) by num() (17 digits); run again.

## 3. What rStats.js got wrong, and the fixes

In the order found:

1. **kmeans (Hartigan-Wong) never ended** on classIntervals' bclust of 1000 values, 1e150 x (1e15 + values): the
   quick-transfer stage ran until n steps moved nothing, which a cycle of rounding never reaches. Dumped the k-means
   (3000 rows, 20 centres) and ran it in R (probe 4): R stops the whole fit after 50 n steps of the stage (150000,
   100000 for 2000 rows), whatever iter.max, with ifault 4 and the warning "Quick-TRANSfer stage steps exceeded
   maximum (= 50 n)". rStats.js now does the same. On 2000 rows the clusters are R's; on 3000 the sizes of three
   clusters differ by 2 to 8: where the cycle stops depends on the last bits. Tried: the stop one to three steps
   earlier or later (worse), the centre update written as c + (x - c)/(n - 1) (worse). D1401.
2. **hclust above 200 objects returned the merges in the wrong order** (since 1.10.0): a nearest-neighbour chain
   was used there, and its merges were returned in the order of the chain, not by height. Heights were not monotone
   and cutree cut the wrong tree (classIntervals style hclust on 1000 values: breaks unlike R's). Probe 5 (R's
   heights, merges and cutree on the case). Replaced by a nearest-neighbour cache with the same key as the search
   of all pairs (distance, then the smaller least leaf, then the larger): the same merges in O(n^2); on probe 5's
   1000 values the heights equal R's bit for bit, the merges and the cut too.
3. **classIntervals did not pass on kmeans's warnings** (style kmeans: "did not converge in 2 iterations"; style
   bclust: the k-means' warnings). R passes them on (probe 6: rStats.js's kmeans itself agrees with R's iter and
   ifault for iter.max 1 to 4). Added, once each in order of first appearance.
4. **ckmeans near 1e300 and with a large common part**: the dynamic programme's squares about the median overflowed
   near 1e300 (one cluster chosen, BIC NaN), and the sums of squares and the BIC were taken about centres rounded to
   the grid of 1e15 + values (248.984375 for the data's 248.98385; BIC off by 0.2). Now everything is computed on
   (x - median) / 2^e (exact: the same choices as before at ordinary scales) and taken back. Two cases of the 1.38.0
   arrays changed (values near 1e-299: R's BIC NaN or Inf): probe 7 ran R on those values times 2^1000, where R's
   arithmetic stays in range: R's BICs differ from rStats.js's by exactly 2 (sum of weights) 1000 log 2 and the
   choices agree (D1396).
5. **classIntervals fisher and jenks near 1e300**: the same overflow in their dynamic programme; the same remedy
   (only the choices are kept, so nothing is taken back).
6. **classIntervals dpih and headtails with 1e15**: their mean (and dpih's quartiles) of values near 1e15 rounds to
   the grid 0.125, which moved every value's bin (dpih: 61 breaks for 60) and the head (headtails). Now computed on the
   values less the smallest (dpih), or the head decided on them (headtails, whose breaks stay R's means). Found by the
   invariance under the common part.
7. **kmeans scaled extreme data by its largest value**, a division that rounds: on 1e150 x (1e15 + values), whose
   differences are 1e-14 of the values, distances moved by a percent. Now by a power of 2 (exact).
8. **kmeans Lloyd kept the centre of a cluster that emptied**, which could take rows again; R's centre becomes NaN
   (the mean of no rows) and takes none (probe 8: on 10000 values R's sizes and centres are the same at scale 1 and
   2^-549, and rStats.js's agree with them only so). Now as R's.

## 4. Where R is wrong or fails (the known differences of the test)

D0305 (R's sd overflows or underflows: style sd, naiveBayes and predict at 1e±300), D0684 (dist: silhouette, style
hclust), D1200 (kmeans' squares near 1e300), D1389 to D1393 (as in 1.38.0), and new:

- D1395 Ckmeans.1d.dp with a large common part (the invariance under the common part shows rStats.js's values).
- D1396 Ckmeans.1d.dp near 1e300 and 1e-300 (NaN or infinite BIC, one cluster).
- D1397 classInt's jenks beyond 1e154 stops ("missing value where TRUE/FALSE needed").
- D1398 classInt's dpih and headtails with a large common part (dpih: one break, R's seq returning `from` when the
  range is below 100 eps of the values).
- D1399 classInt's dpih near 1e-300 (scale estimate 0) and 1e300 (another bandwidth).
- D1400 classInt's bclust near 1e300 aborts R; near 1e-300 fails.
- D1401 the k-means whose quick-transfer does not settle (rStats.js stops as R does; where in the cycle differs).
- D1402 e1071's predict on an exact tie of posteriors (0.375 and 0.375): e1071 picks by rounding.
- D1403 R's sd and var with a common part near 1e15 (probe 9: var 5.0546875, exact 5.0538194).

## 5. Speed

With the fixes, all 843 cases take 5 s in rStats.js (the slowest 1 s: a classIntervals style on 10000 values).

## 6. D1400 narrowed for the report (session 69, 2026-12-10)

The user's decision: report D1400. Before drafting, where the damage comes from (classInt, e1071 or R's kmeans/hclust):
- probe 12 (`clusteredge-probe12.R`): e1071's `bclust` alone, default arguments and 7 centres, on the 37 values of probe
  2 in three jittered copies (111 values, the shape classIntervals passes on its retry) times 1e300: seed 1 gives
  hclust's error, seed 2 aborts R. The same with the factor 1 (unscaled): 20 seeds, all normal. hclust alone on
  distances with Inf (average, complete, single, ward.D2): the error, and gc() fine.
- probe 13 (`clusteredge-probe13.R`): the reproduction of the report, seed 2 alone in a fresh R: bclust gives hclust's
  error, the next gc() segfaults, on x86_64 and aarch64 (R 4.6.2, e1071 1.7-17). Probe 2's "bclust alone does not"
  was for the 37 values unjittered.
- The report is to e1071 (R070, e-mail to the maintainer: e1071 has no BugReports), not to classInt or R.
- **A slip of the clean room**: two probes in between (numbered 10 and 11 at the time) used trace() on stats and e1071
  functions (gc() on entry and exit of kmeans, hclust and dist; the arguments classIntervals passes to bclust) and
  saveRDS/readRDS to replay the k-means calls, which experiments/*.R may not use (scripts/r-experiment-check.mjs). No
  function body was printed, but R's crash tracebacks showed internal call lines of e1071. They were removed from the
  repository and nothing of them is used as evidence; what they suggested (the k-means calls replayed alone do not
  damage the heap) is not in the report.
