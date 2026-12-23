# Block Q18 (F1 to F5 of experiments/review4/round7/loess.md)

- F2 fixed. vertexFit marks a vertex whose neighbours do not determine the degree (`lower`). judge() then takes the direct surface where a row of the interpolant has more
  than 2 times the sum of absolute weights of the direct one at an observation (else 5), or where in a cell beside such a vertex its largest row is more than 2 times the largest direct one.
  The rows alone decide, not y; no value depends on both surfaces.
  - Tried: the norm of the difference of the rows. It is 0.6 to 1.2 for ages with a frequent value, 0 to 0.5 for integers, but as large where the *direct* fit is the uncertain one
    (often40 of test/fix1492-q16-loess.test.ts: 0.68 at 54, and 8.8 at 50.6 where the direct row is 8.9 and the interpolant's 0.65); it would have switched that test's data. Hence a ratio.
  - Tried: the ratio point by point in the cells. It switches 20 % of the fits with 75 % at one value for a point between observations alone, and in 244 of 257 such fits (all kinds of ages) the direct surface
    is the more uncertain one (criterion.mjs, largest sd in the cells 2.2 -> 5). With the largest rows of the cell almost none of these switch.
  - 1.5 in place of 2: about twice as many fits with a frequent value would switch. Below 2 the present surface stays without a warning: 1 % of the fits with half of the rows at one value
    are still further from the local fit than 1.49.1's by more than 0.1 sd (at most 1.3 sd).
- F1 fixed in two steps. (1) throughPoint: the row of the local fit at one of its neighbours is known exactly where there are no more different neighbours than terms; it replaces the computed row
  (which had errors up to 1e-7 for collinear predictors). (2) deltas(): one.delta no larger than the squares of the rounding of the rows (64 eps times the sums of their absolute terms) is 0.
  interpolantDeltas adds terms of size n, so sums below 1e-6 n are computed again as a sum of squares.
  sat.mjs, fits with enp of 0.9 n or more: 1791 direct fits had one.delta 0 before, 3456 now (1.49.1: s Infinity or one.delta below 1e-12 in 3381 of these); of the others 7 have one.delta / n below 1e-9 (collinear, or weights of 1e-6), with real residuals.
- F3 fixed: the first surface is judged before the robust iterations; the least squares of the local fits in flat arrays, no slope where none is asked for; the bandwidth by selection
  (orderStatistics) in place of a sort; the products of I - L two rows by four. (64 by 64 blocks of rows gained nothing.) Results equal to 1e-15 (the brief: 1e-12).
- F4 fixed: a surface that is unstable only with the last robustness weights has its own warning; so has F2.
- F5 fixed: slopes in units of a power of 2 near the range of x in interpolantDeltas; the same in trimmedSd (two or more predictors at 1e160: s NaN; at 1e-170 another fit). A power of 2 changes no digit.
- R: no new experiment. experiments/review4/round7/main-f2.txt has the direct values used in the test. rstats-fuzz, loess, seeds 1 to 600: #329 and #571 unexplained, as before.
- An R comparison (fuzz1351-smoothing-models, predict.loess#468) has df NaN for a saturated fit: kept, df = 0 / 0 (1.49.1 has 0 for two predictors, by rounding).

## Seconds, n = 3000 (1.49.1 / before / now; time.mjs, a machine with other work)
lognormal(2), which takes the direct surface: 1.2 / 13.6 / 4.4; symmetric 2.4 / 28.4 / 8.5. lognormal(1), uniform and repeated values: 1.3 to 3.2 / 0.7 to 2.0 / 0.6 to 2.0.
