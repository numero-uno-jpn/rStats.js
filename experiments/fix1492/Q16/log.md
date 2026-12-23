# Block Q16 (L1 to L5 of experiments/review4/round6/loess.md): one surface for the whole fit

## Design
Two pure surfaces: R's interpolant (1.49.1's; at a vertex the highest degree the neighbours determine, not the pseudoinverse) and the direct local fit
(localFit, unchanged). judge() compares their rows of weights once per fit: the sum of absolute weights of the interpolant over that of the local fit.
More than 5 at an observation, more than 1000 at one of 7 points in a cell, or a vertex without an observation of positive weight: the whole fit is the direct one,
`surface` says "direct" and a warning is given. More than 30 in a cell only: the interpolant stays, and a warning. No value depends on both. The rows do not depend on y;
with family "symmetric" the operator of the last iteration, with its robustness weights, is judged as well as the first.

## Evidence for the bounds (ratio.mjs, ratio.out.txt)
- At the observations: uniform, normal, ages, years, integers at most 2.5; exponential over 5 in 0.1 % of fits of the default spans; near-ties of 1e-5 up to 1e5.
  2 or 3 would switch 1.5 or 0.8 % of the exponential fits; 10 would leave values 10 times as uncertain as the local fit.
- In the cells: integers, ages, years up to 8, outliers and log doses up to 30, uniform and normal with n = 10 and span 0.3 (two points in reach) up to 190 and 5500.
  50 against 1000 (search.mjs): with 50 lines are lost in the gap in 35 of 85 fits of two groups with a gap of 100 widths (1.49.1: 2; with 1000: 2) and
  the standard errors there are too small (22 against 13), and the curves leave the data as often. So 1000, which only takes out what no plot survives, and the warning from 30.
- Default options, how often the direct surface is taken (n 20 to 1000, degree 1 / 2): uniform, normal, ages, lognormal .5: 0 of all; exponential: 1 of 200 at n = 20, degree 2, else 0;
  lognormal 1: 0 to 5 % / 0 to 10 %; lognormal 1.5: 2 to 70 % / 13 to 60 %; lognormal 2: 7 to 100 % / 25 to 100 %.

## Tried
- A direct fit without an estimate (all neighbours at the bandwidth, a group of ties as large as the span) counted as infinitely better: integers switched in 3 % of fits
  and then had NaN between the values. With one predictor the observations at the bandwidth now count alike if none is nearer (kernelWeights), the limit of a slightly larger
  bandwidth. (From a point as far as 1e20 all distances are equal: only within the range of the data, else NaN as before.)
- MAX_BETWEEN 50, see above.
- Judging every robust iteration: a single gross outlier in y (1e9) empties neighbourhoods in the first ones and took the direct surface with a warning about x (fix1492-review-smooth.test.ts). Only the first and the last are judged; in between a point beside an empty vertex has no estimate and is judged by its distance from the local median, as in block J7.
- loessSmooth asks for no statistics (it does not use them).
- The normal equations (normalRows), the units of powers of 2 and the equilibration of pseudoSolve are gone: orthogonal columns alone give the same values and, for 7000 random fits, differ
  only by rounding (1e-8 relative at most, in near-ties of 1e-3 and 1e-4 between the doses).

## Speed
deltas(): I - L in one Float64Array, rows ordered by x (zero outside the neighbourhood), M = B B' by its upper triangle, four sums at a time. Against 1.49.1: relative differences up to 3e-13.
n = 1000, direct: 4.0 -> 0.9 s; interpolated 0.14 -> 0.09 s. n = 3000: interpolated 1.2 -> 0.6 s; lognormal 2 (taken by the direct surface) 12 s (1.49.1 1.1 s, before this block 156 s).

## The reviewers' scripts
Round 6 (d1, d2 not run, e2, e3, e4, e5, i1, j1, mp, op, p1, rate, cc, t3 (as tt.mjs, not kept), t4), round 5 (e1, r, h2, e3, f3, i1, i3, j1, k1), round 4 (l3, l4). See the report of the block for the numbers.

## R
No new experiment. rstats-fuzz, loess, seeds 1 to 600: 2 unexplained (#329, #571), the same two cases as 1.49.1; 9 before this block.

## Changed tests
- fix1492-q10-loess: the curve in a gap below 250 and above -10: removed (it pinned the passage to the local fit; R's curve and a large standard error are the design now).
- fix1492-q12-loess: between observations the limit of 1.5 ranges where 1.49.1 was off is removed (same reason), and where 1.49.1 was within 1 % it is 2 % (one value, years by 0.1, seed 39:
  1.25 %, 1.49.1 0.9 %; the pseudoinverse of 1.49.1 differs at a vertex with two values of x in reach). At the observations nothing changed.
- fix1492-q12-loess: the mean of a group of ties at the end to 1 decimal, not 9 (8.494 for 8.5: the interpolant between the vertices, no longer the point's own fit).
No comparison with R was changed.
