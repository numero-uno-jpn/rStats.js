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
