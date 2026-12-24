- D1608 (rq "br" on tied data, "its loss is never larger"): the text is right with this block (before it was not true for
  columns nearly parallel). It can add: the vertex is checked for optimality in double-double.
- clmConvergence: for a covariate far from 0 or in extreme units rStats.js gives eigenvalues and errors where R's
  convergence() is expected to fail on the singular Hessian (not run in R).
- crr results can hold logBfitj (not in R's object), only where bfitj leaves the range of a double.
- emmeans of a clm with a scale covariate far from 0: the option offset (nonzero) is refused.
- K6 (only if K6.patch is applied): wilcox.test's tolerance for data whose range is below 0.1. rStats.js: a millionth of
  the range; R 4.6.2: 1e-4 whatever the unit, so that for values in 1e-6 the interval is the whole range
  (experiments/fix1492/r-reports-repro2.txt).

- `coxph`, `clmm`, `clm` (with a scale covariate): with a covariate far from 0 (and a product with it) R stops before the maximum, with a warning: `x * z` with x + 45000, coxph log-likelihood -230.466 for -228.634, clmm -80.509 for -76.888 (experiments/fix1492/M2/far-origin.R). rStats.js gives the fit of x at every origin tried up to 2.46e6. `survreg` of R is right there, as ours is now.
