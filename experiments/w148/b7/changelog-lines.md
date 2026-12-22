## Added
- `rqSummary`: `se: "ker"` (Powell's kernel covariance) and `se: "boot"` with `R` (replicates, default 200) and `bsmethod: "xy"` (the pairs bootstrap; the replicates come from the package's random stream, so `setSeed(s)` matches R's `set.seed(s)`). Checked against quantreg.
- `geeglm`: `std.err: "jack"`, `"j1s"` and `"fij"` (delete-cluster jackknife covariances; `"jack"` and `"j1s"` are one value, as in R). Checked against geepack on seven working correlations/families, weights and unequal cluster sizes.
- `svyglm` takes the negative binomial family and the quasi family (`quasi(link, variance)`).
- `weightit(method: "cbps")` takes the links `"cauchit"` and `"cloglog"`.
- `regtest` with `model: "lm"` and `retFit` returns the weighted lm fit.
## Changed
- `rlm` with `method: "MM"` ignores `init`, as R does (it was refused).
## Fixed
## Differences
- D1583 (new): `glmNb` has no `epsilon`; R's loose-epsilon path was not reproduced. D0534, D0537, D0531, D1418, D0732, D1174, D0971 rewritten (D1418 and D0971 now matched). `rqSummary` `se: "iid"` stays unsupported (R's sparsity not found in three experiments).
