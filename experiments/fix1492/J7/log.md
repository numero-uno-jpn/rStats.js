# Block J7 (linear algebra, numerics, random and smoothing, special functions, distributions): the third reading of 1.49.2

In order of work. Base 6e494d099. Every fault was reproduced on the base before a change (bundles of both compared).

- L1 qr at small tolerances: fixed. The updated column norm is kept (its bits are in qraux); where it has fallen below 1e-3
  of the last computed norm, the rank test takes the norm of the elements left. R shares the fault: glm on the example
  has rank 5 and coefficients of 1e13, and 32 of 100 random sets of dates have the wrong rank (j7.R, j7.txt).
  Compared bit by bit, old and new: 9000 qr (8 kinds, tolerances 1e-7, 1e-11, 0), 2400 glm, 1200 lm, 400 each of rlm,
  rq, lda, manova, cancor, 418 solve: no difference.
- L2, L4: fixed. L3: fixed for determinant and det. lu() is as before: its U holds an element beyond the doubles.
- N1 fixed: the penalty is above the value where the line search began, and a point with a value that is not finite is
  never returned. 12000 random starts of six functions: 1280 such results before (433 with convergence 0), none now; the
  minimum reached in 9376 before, 11433 now (the others say convergence 1).
- N2, N3 fixed: after a success, a coordinate search with resolvable steps, then a search in units of the curvature, then
  Newton steps on values (these also without a coordinate leading down, for 2 to 10 parameters: an intercept beside a calendar year). Tried first: the
  curvature from the step that shows the slope (noise: the mean of N3 was 1e-5 off); without Newton 9 of 1600
  regressions stayed off. 1600 regressions: 89 off with convergence 0 before, 0 now (2 stop at the evaluation limit and
  say so). A search that lowered nothing with the caller's gradient is not rescued (a wrong gradient must be reported).
  The existing test "where R stops at the start, so do they" (optim131edge) held nlminb to R's result, the start [0, 0]
  with convergence 0 for a quadratic with its minimum at (1e8, -2e8). R is wrong there without doubt: the nlminb half of
  that test now expects the minimum; the nlm half is unchanged.
- N4 fixed: searched again from the point found, where the objective was beyond 2^100 at the start.
- N5 fixed (pairs pulled back until all intervals are in the region; 20 of 20000 random curves change, by at most 0.1 %
  of the range). N6 fixed: two eigenvalues further than 1e-4 of their size from the common root (three: 3e-3) are not
  merged; true double and triple roots lie within 2e-6 and 5e-4 in 20000 random polynomials, none of which changed. Roots
  1000 ... 1004 are now conjugate pairs instead of double roots: the coefficients do not determine them better. N9 fixed.
- N7 (nlm from 0 with a large objective): left. It is R's documented scaling rule, and the test of optim131edge holds nlm
  to it. N8 (nlm, 2 of 800): left, low, no safe remedy found without changing the path of other searches.
- RS2 fixed. A point whose neighbours all have weight 0 is judged by its distance from the weighted median of its
  neighbourhood, and the early stop needs residuals of rounding size against the terms of their own fits. The first version
  took one of a tied pair as the median and lost the warning of an existing test: mean of the two now. 60 data sets for
  each of 24 settings with one outlier: NaN in up to 38 of 60 before, in none now; outlier 1e10: 37 to 60 of 60 wrong
  before, 5 to 33 now, about as many as for an outlier of 30 (four iterations of biweight from a Gaussian fit).
  The case of more than half of the residuals 0 is tested as well and gives what it gave.
- RS1 (R agrees: j7.txt), RS3, RS4 (R's RSS is weighted: j7.txt), RS6, RS7 (R agrees: j7b.txt), RS9, RS10: fixed.
- RS5 fixed, a departure from R: R's one.delta of a weighted fit (36.789 in j7.txt) is that of L itself, so that s of a
  weighted straight line at an infinite span is not lm's. No existing comparison covers s with weights. enp is unchanged (R's).
- RS8 ksmooth box kernel at half a bandwidth: left, low. A tolerance would change ordinary results that agree with R.
- S1 to S4 fixed. S5 (besselI at x of 1e8 to 6e10, 4e-13): left, low; needs another expansion.
- dist1 1 fixed: a smallest eigenvalue down to -0.005 (k - 1), what rounding to two decimals can cause, is accepted.
  mvtnorm gives 0 for the matrices rounded to 3 and 6 digits (j7c.txt): not imitated.
- dist1 2 fixed: the probability of the complement must lie between the largest and the sum of the single tails. 3, 4, 5
  fixed. 6 (swapped limits give 0) NOT CHANGED: mvtnorm stops with an error (j7c.txt), but emmeans123edge holds 0
  ("empty intervals"); the error was written, met that test and was taken back.
- D4 (mode of the negative binomial) NOT CHANGED: review46 holds the mode of the exact binary prob on purpose (2 for size 3,
  prob 0.4, and 1999999999999997 for prob 1e-15). A rounded comparison was written, met that test and was taken back.
  binom decides on the rounded product, so the two still differ. D3: nbinom with size = Infinity stays NaN.
- D1, D2, D3, D5, D6 fixed. R gives -Inf for D5 and a number for D6 (j7c.txt): not imitated. D7: differences.md. D8 left: the
  negative sd, scale and df give what R gives (-Inf, j7c.txt), and so do the ends with rate 0 and Infinity (NaN).
- j7.R stopped at drop.square with one predictor (R refuses it); the rest is j7b.R.
- Existing tests that changed: optim131edge (above); simple (pweibull: 30 cases where R gives -Inf are a known difference,
  each checked against shape log(q / scale)); extradist (mean of F for df2 <= 2: a known difference, Infinity).
- Bits, old against new, where there was no fault: loess (800 fits, both families and surfaces), se, anova, ppr, sample, pmvt,
  pbvnorm, qf, besselJ, Y, I (30000 each): no difference. loessSmooth: 5 of 200, the last x (RS3). nlminb: 16 problems of
  500 starts, the same but for 19 starts of Beale's function that had stopped short (objective 0.015 lower now).
- precleanroomBits: 71 recorded cases of distSummary's F differ on purpose (D3): the mean for df2 <= 2 (only that field is
  replaced in the recorded result) and df2 = Infinity (decidedPatterns).
- The first bit comparison of manova called it wrongly (the same error in both versions); repeated with a formula, 400 fits: no difference.
