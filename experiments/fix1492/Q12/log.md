# Block Q12 (L1, L1b, L2, L3 of experiments/review4/round5/loessarima.md), in order of time

## Design
At x the interpolant has a row of weights l (Hermite weights times the vertex rows) and the local fit a row d; neither depends on y. The value is l
as long as sum |l| <= 2 sum |d|, passes linearly to d from there to twice that, and is d beyond. sum |d| >= 1, so up to sum |l| = 2 no local fit is
computed. Every value is a mixture of l and d, so it is never further from the local fit than the interpolant is. Two additions, both found by the
search below:
- the fits at the two vertices must be determined themselves (full degree, value weights up to 10, slope weights times the width of the cell up to 200),
  else the value passes to d, where d is determined. Without the first a vertex 0.5 % outside a far outlier, or among ties, moved the points beside it by 1 to
  2 % of the range; without the slope limit a jitter of 1e-5 did so at points within 0.1 % of the cell from a dose (3 of 7000 values)
- where d is not determined (weights over 100, or no full polynomial): a lower degree if its weights are at most 3 (a line between two doses), else the
  two vertex values joined by a smooth step, as before. There the interpolant is compared with that.
Why size and not sum |l - d|: that needs d at every point (twice the time), and takes R's interpolant away from ordinary data.

## What was tried
- MAX_RATIO 1.2, 1.35, 1.5, 2, 2.5, 3, 1e9 (9000 fits each): none decides whether a value is worse than in 1.49.1 (0 in all); with 1e9 errors of 1e5
  ranges come back in values where 1.49.1 is off too. 1.5 was chosen first and failed two comparisons with R (loess.smooth of 7 points: size 1.54 for a local fit of 1). 2 passes
  them all. Largest error at well determined points: 0.5 to 1.1 ranges, all in lognormal 2 to 2.5 and 1/u between points.
- Limit of the vertex value 100, 10, 4: 3, 0, 0 values worse at a far outlier; ordinary bits the same; 10.
- Limit of the slope 20, 50, 200, none: 0, 0, 0, 5 values worse; below 200 two groups at a gap of 5 lose bits; 200.
- A vertex of a lower degree first sent every point beside it to the other fit. In whole doses 1 to 5 that replaced R's cubic between two doses by a line
  (rstats-fuzz loess#24). Now only where the local fit at x is determined.
- L2: tolerance 4 eps sum of max |x| (as given) per scale, on the distance. The rows of the normal equations are used if they reproduce the columns of the polynomial
  (sum l_i z_ij = c_j) to 1e-11 of the terms, else orthogonal columns with up to three corrections. 1e-9 left constants off by 4e-8. This replaces normalInverse,
  the correction of the sum in centredFit and its second set of normal equations.
- L3: the trimmed values are equal: the scale is 0 (taken as 1, as for 1/2 in 1.49.1).
- A vertex without an observation of positive weight around it: the point gets its own local fit (before: NaN). NaN only where x has none either.
- Removed: MAX_TERMS and its weighting of undetermined vertices, the loop over degrees of the replacement value.
- Helper exactLocal used the linear terms at degree 0 (seen as thousands of "off" values equal in all builds); fixed.

## Search (search.mjs, final code, seeds from 500001)
12837 random fits, 49 kinds, 343968 values at observations and 313715 between, against the exact local fit where its weights are at most 100:
- 1.49.1 within 1 % (5 %) of the range and now not: 0 (0) at observations, 2 (0) between (before this block 45 (49)). The 2: lognormal 2 and 2.5, seed 500083, sum |d| 3.1 and
  4.5, now 2 % and 4 % off. In 85000 fits of other seeds with earlier limits up to 1 more of 5 %: lognormal 2, seed 200025, sum |d| 4.8.
- off by more than 5 % where sum |d| <= 5: at observations 453 (1.49.1: 2209), between 1638 (4277): R's interpolant in skewed data and dose ladders.
- constants missed by more than 1e-6: 3 values, with several predictors at extrapolated points; lines: none that 1.49.1 has.
- jumps over 0.1 % of the range when x moves by 1e-9 of its range and the exact fit does not jump: fewer than before in every kind (ties: 146 / 147): breaking
  ties moves the vertices of the k-d tree.
Blind (blind.mjs, six kinds written after the first commit; run on each later state): 7236 fits, 0 worse at all.
The reviewers' scripts of round 5 on the final code: h2.mjs 13776 sets, an observation more than 2 off: 3 (before L1's repair 227, 1.49.1 625), none where either of them is right;
f3.mjs (jitter 1e-2 to 1e-8, between the doses) 1 of 8393 (247, 1853); e3.mjs (constants, L2) 0 in all 28 settings; i3.mjs (operator, statistics, SEs) no
difference in 858 fits. m1.mjs, j1.mjs, k1.mjs on an earlier state: none new.

## Comparison with R (rstats-fuzz, loess, seeds 1 to 600; judged by fuzz-judge.mjs)
9 differences left without a known reason (6 before, of which 171, 395 and 129 are now R's direct surface):
- 11, 82, 196, 118 (symmetric), 220: skewed x; the value lies between R's interpolant and the local fit, nearer to the exact fit than R (127: 1.581, R 1.645, exact 1.294).
  The tester explains a value that is R's default or R's direct one, not one between them.
- 240, 537, 571: inside a gap, sum |d| 247 to 1050: the smooth step (-0.02; R 10.6 and 11.2).
- 329: between two doses, degree 1, a single dose in reach: 52.512, R 52.540, 1.49.1 379.4. Unchanged by this block.

## Time (timing.mjs, ms, 1.49.1 / before / now; machine shared): uniform 300: 13 / 15 / 16 (degree 1), 13 / 14 / 13 to 21 (degree 2); uniform 800: 80 / 76 / 81, 78 / 75 / 91;
doses 300: 12 / 11 / 14; lognormal 300: 13 / 16 / 31 to 66; two groups with a gap 300: 17 / 13 / 48 to 58. Two predictors 150: the same.

## Changed tests
- fix1492-q10-loess.test.ts: the values of 1.49.1 are asked for unless the new one is nearer to the exact local fit (three kinds: lognormal, lognormal 2.5, 1/u). No fixture with R's values was changed.
- fix1492-q12-loess.test.ts: 72 tests; 39 of the 71 it had then fail on the code before the block.

## Left
- The scale of a predictor that is constant after trimming is 1 in its own units: 0/1 and 0/1000 give different fits. As 1.49.1.
- R's interpolant with sum |l| <= 2 can still be up to about one range off in very skewed x (constant y and lines are right).
- The TSDoc of loess still says "as R does" without this exception (docs/ja would have to follow).
- For the owner of rstats-fuzz: accept a value between R's default and R's direct surface as the known reason loess-gap.
