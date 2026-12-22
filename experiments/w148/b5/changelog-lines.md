## Added
- `contrast`/`pairs`: `exclude` and `include` with `interaction` (applied to each variable's own levels, as emmeans), `simple` as a list of sets of variables (`[["A", "B"], "C"]`) and `combine: true` (the parts as one family; bonferroni over all the rows unless `adjust` is given) (D1541).
- `emmeans`, `refGrid`, `emtrends`, `jointTests`: `covReduce` as a two-sided formula string (`{ z: "z ~ B" }`): the covariate is predicted by its regression at each row of the grid (D0843).
- `clmSlice` (R's `ordinal::slice.clm`) and `clmConvergence` (R's `ordinal::convergence`, without the columns `Cor.Dec` and `Sig.Dig`) (D0862).
- `manova`: option `singularResiduals` fits when the residual degrees of freedom are fewer than the responses (R's `lm(cbind())`), for the emmeans of the fit (D1111).

## Changed
- `emmSummary` and the functions on it: a row whose df is NaN is tested with the normal distribution while the other rows keep their df, as emmeans; the columns are asymptotic only where every df is infinite or missing.

## Fixed
- (none)

## Differences
- D1541, D0843, D0862 rewritten (what is left out); D1111 unchanged (the option is the way); D1113 notes R's (confounded) rows by the grouping factor (not resolved); D1230 notes that lm cases match R and only the emmip probe differs.

## Warnings (to catalogue in P9)
- (none new)
