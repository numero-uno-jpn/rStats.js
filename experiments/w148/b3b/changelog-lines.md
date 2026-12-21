# B3b (the covering arrays of B3's mixed-model options): CHANGELOG lines for 1.48.0

## Added

## Changed

## Fixed

- `lsMeans`: the means are over the full grid of the factors' levels, as lmerTest's `ls_means()`: a mean over an empty
  cell is not estimable (NaN). emmeans' detection of nesting from the data had given estimates where lmerTest gives NA
  (y ~ A * B with each level of A in one level of B), and `pairwise: true` with a non-estimable difference was a
  TypeError ("s.data.t.ratio is not iterable").
- `lmer`: a fit by REML with one residual degree of freedom (n − p = 1, whose criterion does not depend on θ: D1551)
  could be the error "the criterion decreases without bound as theta grows" from the rounding of the criterion at
  θ = 1e8; it is the fit with the warning of the flat criterion.

## Differences

## Warnings (to catalogue in P9)
