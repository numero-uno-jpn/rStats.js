# Block Q10 (LA1 to LA5 of experiments/review4/round4/loessarima.md), in order of time

## Kinds of data to be checked (written before the code)
ordinary (even, uniform, normal); ties (few doses); near-ties (doses jittered by 1e-9 to 1e-2); one group and a gap to a second
one of the same size, gap 5 to 1e6 widths; three groups; a small group; skewed x (exponential, lognormal sd 1.5 and 2.5, 1/u, dose
ladders); one far outlier in x; two and three predictors (continuous, doses, nearly collinear). Degrees 0 to 2, spans 0.1 to 1.2.
Against: the exact local least squares (QR) at the point, and 1.49.1 (old.mjs), at the data and between them.

## Plan
The vertices keep the full fit of 1.49.1, value and slope. What is judged is the interpolated VALUE: the sum of the absolute weights
of its row. Within the bound it is 1.49.1's to the bit. Beyond it, it passes continuously (a share that goes from 1 to 0) to the
local fit at the point itself if that is determined, and else to a curve between the vertices with slopes of a lower degree.
At an observation of full weight the local fit is always determined: its row l has sum l_i^2 / w_i = l_0 / w_0 <= 1.

## What was done
- LA1 fixed (surfaceRow, vertexFit, neighbourhood in loess.ts). First version: the interpolated row itself judged by its sum of absolute
  weights with the limit of 100 of the direct fit. kinds.mjs: no kind worse than 1.49.1 except two points (far outlier 1.9 %, three groups 1.4 % of the
  range), where the vertex just outside the data is a wild extrapolation (value 56722, weights 75495) that bends the cell though little of it
  arrives. Then: the size of the TERMS (absolute Hermite weights times sums of absolute weights at the vertices), limit 50. In 29 random sets
  of each kind the terms are 1 to 5 for ordinary data, at most 12 (lognormal 1.5), 48 (lognormal 2.5, 1/u): nothing ordinary moves. With 20 instead of 50
  the lognormal 2.5 and 1/u sets lost 1.49.1's bits, so 50. A vertex with an undetermined value (sum over 100) counts by as
  much more as it is over: near-ties of 1e-9 and three groups right then.
- In the middle of the gap, where the local fit at the point is not determined either: first the interpolant with slopes of lower degree, then only the
  smooth step between the two vertex values: the counts
  against the exact fit are the same (seeds 1 to 5), so the simpler one was kept.
- The limit of 100 was a jump of its own on both surfaces (a gap of 287.5369 and 287.5370): the share of a value now falls from 1 at 100 to 0
  at 200. jump.mjs: gap widened by 0.5 %: the curve moves by up to 0.43 ranges (1.3 for surface "direct", degree 2, gap 10), by 0.03 %: 0.026, so steep but continuous; the fitted
  values by 1e-4.
- Prior weights 0, 1e-3, 1 to 3: 6000 values, off 574 (1.49.1: 582), none worse. An observation of weight 0 may be undetermined.
- The review's l4.mjs: 0 of 1920 sets worse by more than 2 (Q6: up to 108 of 240 in "hours"). l3.mjs, e1.mjs: 1.49.1's values.
- Where the bits of 1.49.1 are not kept at the data (kinds.out.txt, "same bits"): neighbours with fewer values than the degree needs (TS8 of review4:
  1.49.1's pseudoinverse, off by up to 787 for y of 0 to 2 there), near-ties below 1e-4, groups with gaps of 1000 widths and more, outliers between groups.
- LA2 fixed: newdata is snapped to the values of the data with the tolerance of withoutRounding (roundingOf).
- LA5 fixed: where the normal equations lose a direction the columns are made orthogonal (Gram-Schmidt twice, limit 1e-10 instead of the 1e-5 that
  1e-10 of an eigenvalue is). l8.mjs: 0 of 7200 values off by more than 1e-5 (Q6: up to 360 of 360 in a cell, 1.03).
- LA3 fixed: complete series: the innovations of the filter of the differences, 0 for the first d + D s. With gaps: the recursive residuals of the
  regression on the past levels (Givens rotations), whose squares add up to its residual sum of squares. Only where the sum of squares of the old ones is
  more than 1e-3 from nobs sigma2. e5.mjs: ratio 6.83 -> 1.000 and 2.11 -> 1.000; the largest of 15 designs of 20 series 1.006. P10/same.mjs against the
  build before: 122 of 122 the same bits.
- LA4 left. Not tried, so its cost is not measured: another start is one more search, needed for every model with ARMA terms on both sides, and moves the
  estimates of ordinary series from R's (Q6 saw this for lynx and AirPassengers). The documentation says "the highest found from the same starting points".
- Open: between 50 widths and about 200 widths of gap the curve inside the gap can still leave the range of y by up to 15 to 20 ranges for noisy or steep groups
  (1.49.1: 50 to 160): the local fit there is within the limit of 100 and is the exact least squares fit. Not at any observation.
- Tests: test/fix1492-q10-loess.test.ts and -arima.test.ts, 70 tests, 37 of them fail on the code before this block. The files that name loess, arima or the entries: see the end.
- The 135 files that name loess, arima, timeseries, smoothing, the entries or the warning catalogue: 3831 passed, 1 skipped, 1 failed: the line of loess's warning
  in experiments/w147/a/warning-catalog-supplement.json had moved by more than 200 (561 to 896); updated there, the file passes. typecheck, spec:validate,
  na-normalize --check and option-keys --dry-run pass. Time of loess (n 300): 35 ms before, 39 ms now; two groups with a gap 22 and 27 ms.
