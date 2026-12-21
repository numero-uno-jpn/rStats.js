# B3b (the covering arrays of B3's mixed-model options): CHANGELOG lines for 1.48.0

## Added

## Changed

## Fixed

- `lmerAnova` and `lmerContest` with `ddf: "Kenward-Roger"`: the Sum Sq and Mean Sq of a test of 2 or more df are
  lmerTest's, the unscaled Wald statistic times σ̂² (they were the scaled F value times σ̂², off by pbkrtest's
  scaling factor, 0.4 % to 8 % on the arrays); the F value, df and p-value are unchanged.
- `lmerStep`: the fixed-effects table lists the terms of `keep` and the aliased terms (no test, NaN) as lmerTest's does,
  and an aliased term no longer stops the elimination of the others.
- `lsMeans`: the means are over the full grid of the factors' levels, as lmerTest's `ls_means()`: a mean over an empty
  cell is not estimable (NaN). emmeans' detection of nesting from the data had given estimates where lmerTest gives NA
  (y ~ A * B with each level of A in one level of B), and `pairwise: true` with a non-estimable difference was a
  TypeError ("s.data.t.ratio is not iterable").
- `lmer`: a fit whose criterion does not depend on θ (REML with one residual degree of freedom, D1551, or the columns of
  the random-effects terms within those of the fixed part) could be the error "the criterion decreases without bound as
  theta grows" from the rounding of the criterion at θ = 1e8; that error now needs the criterion to fall from θ = 1e4 to
  1e8 as well, and such a fit is the fit (with D1551's warning where n − p = 1).

## Differences

- D1574: glmer with nAGQ between 0 and 1 (0.5) is the fit of nAGQ 0 (the integer part); lme4 stops ("theta size mismatch").
- D1575: a gaussian glmer (a link other than the identity) with a prior weight of 0 leaves the row out; lme4's criterion is
  Inf and its optimiser returns its start.
- D1576: lmerTest's Type II test of a covariate in an interaction (y ~ x * A) changes with the scale of x (x times 2^-20);
  rStats.js's does not.
- D1577: `lmerStep` refuses `alphaRandom` and `alphaFixed` outside 0 to 1 (lmerTest takes any number).
- D1578: lme4's predict with se.fit and a formula for re.form stops ("number of rows of matrices must match");
  `lmerPredict` gives the standard errors.

## Warnings (to catalogue in P9)

(none new)
