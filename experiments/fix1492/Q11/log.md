# Block Q11 (review4 round 3, robustord): log, in order of time

- R1, R2, fixed. Cause: with the same factor in scale and nominal, the scale of a group runs to 0 or infinity as the slope is
  held; the search doubled its step while every point took a full Newton search along a ridge. Now the thresholds are taken in
  units of the part of the scale that the nominal effects share, slopes at the 0 of a far covariate move on the log scale, and
  the search starts from its neighbours. Ordinary fits keep the direct search and their bits.
  - First version: `reach` returned the estimate as a "limit" when two warm starts gave different maxima. Replaced.
  - b * hat > 0 underflowed near 1e-300 * 1e-81: signs are compared instead.
  - Review's sets, before -> now: seeds 18, 21, 22, 33, 61, 90, 91, 93 of prof2: 9 to 60 s -> 45 to 180 ms a set; hang.mjs
    gc 60.5 s -> 0.12 s (the same limits; 1.49.1 1.85 s), hv no end -> 0.04 s; slow.mjs 1: 10.1 s -> 0.09 s for all;
    t33.mjs 23, 22, 28, 29: 5 to more than 18 s -> 0.05 to 0.24 s. clm-far-origins.mjs: 396 fits, the longest 0.6 s.
  - Seen at the end: at 1990 with scale ~ x a location slope is e^-838, 0 in doubles, and the limits were [0, 0] with "jumps".
    Now NaN and "could not be followed". The slope of the scale has its right limits.
- R4, R5, fixed by the same function: a limit has the likelihood ratio of the level, or is at a jump (warning), infinite
  (warning) or NaN (warning). Checked by refits with offsets and by groups fitted apart (clm-profile-lr.mjs, 320 data sets; where the two
  differ the refit had missed the higher maximum).
- R3, fixed. A column that the first basis calls dependent is judged again after Gram-Schmidt in double-double. Up to 1.5e8 + 0..20
  and dates in ms or s with steps of a minute the standard errors are those at the origin 0; beyond, NaN with a warning.
- R6, fixed but for the data below. An exchange with two alike pivots depended on the order of the columns. Paths without such a choice are
  preferred, and the signs of the columns and of the response are fixed by the data.
  - Tried: "an exchange that leaves the statistic unchanged is no breakpoint": agreement with quantreg fell from 736 to 725 of
    780. Taken back.
  - Canonical sign of y alone broke two limits of fix1492-p5-rank and q3-rank (2.969 for quantreg's 2.97946616): R's start prefers a
    row with a positive residual. The path now knows the side of the data.
  - rank-symmetry.mjs, 700 data sets: x and -x differ 218 -> 0; y and -y (1 - tau) 273 -> 59.
  - Left, not a fault of the ties: 59 of 700 for y and -y. Where n tau is whole or the start has several dual solutions, quantreg's
    rule is not symmetric in y; with a noise of 1e-6 (no ties) 84 of 700 differ too. A symmetric rule would leave R's limits.
  - Agreement with quantreg (Q3's rank-r.mjs): 20 of 24, 17 of 24, 736 of 780, as before.
- R7, open, stopped. The warning for 1e8 + 0..30 was written and tried: the fixtures of fuzz1351-regression-ordinal hold R's silence for just
  such a column (98 cases with x2 = 1e8 + x). No expected value was edited; the change was taken back. To be decided.
- R8, fixed. Where a variance or correlation ends at its bound in a term of several columns, the search is repeated from strong
  correlations of either sign, in coordinates about the means and in units of the spread.
  - First version searched from the same starts in the coordinates of the fit: data 31 at the origin 0 still stopped at
    -51.48107 (maximum -51.40039). The search itself has to be in the free coordinates.
  - clmm-origins.mjs, seeds 1 to 75 at 0, -1.5 and 1990, 68 sets within the time: none differs (before: 2 of 43); 3 fits higher, none
    lower; 63 of 63 fits without a warning keep their bits. Time a fit 600 -> 670 ms, on the machine under load.
- Bits: Q3's bits.mjs, clm in 5 kinds, polr, clmm, nls, port: all equal. rq-bits.mjs: fit, nid, ker, iid, predictions and tests all equal;
  rank limits of untied data equal but 11 of 1056 (within 1e-9); of tied data 87 of 1062 differ (R6).
