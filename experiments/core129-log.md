# 1.29.0: R's own statistics, small and much used (log, in time order)

Issue #580. Clean room: R's help pages, the papers and the exported functions' output only; experiments checked with
`scripts/r-experiment-check.mjs` and run on x86_64 R 4.6.2 (`sh experiments/rx.sh <name>`).

## 1. Influence diagnostics (core129-influence.R, 2026-12-01)

lm (plain, weighted, a weight 0, an aliased column, no intercept, a factor level with one row, n = p + 1) and glm
(binomial, poisson, Gamma with log link).

- `influence.measures` columns: `dfb.<coef>` (dfbetas, one per coefficient; R abbreviates the names: `dfb.1_` for the
  intercept, `dfb.x`, `dfb.c234` for `c(1, 2, 3, 4)`), `dffit`, `cov.r`, `cook.d`, `hat`; `is.inf` flags each cell.
  In lm_basic row 2 only cov.r is flagged (2.3145).
- An aliased column (`I(2 * x)`) is left out: the same values as without it.
- Rows of weight 0 are left out of every result (9 rows of 10), as in `rstandard` and `cooks.distance`.
- A row with hat value 1 (a level with one observation): dfbeta and dfbetas 0, sigma(i) = sigma, wt.res 0,
  dffits, covratio, rstudent and Cook's distance NaN, and the flags of dffit, cov.r and cook.d NA.
- n = p + 1 (one residual degree of freedom): deleting any row leaves an exact fit, so sigma(i) is 0 / 0. R gives NaN
  for row 1 and Inf for rows 2 to 4 (sigma(i), covratio), dffits and rstudent NaN and 0: rounding decides between
  them (a Choice: rStats.js's value where sigma(i) has no value).
- glm: the same functions apply (influence.measures, dfbetas, dffits, covratio, rstudent); the definitions for glm
  are to be checked against the IRLS weights in the next experiment.

## 2. Contingency tables (core129-tables.R, 2026-12-01)

- `xtabs(~ a + b, data)`: rows with a missing value in any variable are left out (addNA = TRUE counts NA as a level
  "NA", last); character levels sorted, numeric variables' levels sorted as numbers ("1", ..., "7"); a factor keeps
  its levels in their order, unused ones too (drop.unused.levels = TRUE drops them); a variable on the left sums it
  (fractional weights too). The counts are column-major (the first variable fastest), as loglm's tables.
- `ftable`: by default the last variable is the column variable and the others the rows (the last row variable
  fastest); row.vars / col.vars by name or number reorder them; the values read row by row.
- `addmargins`: a margin named "Sum" on every dimension (all of them by default, or the given ones); with FUN = mean
  the margin is named "mean" (from the function's name), and with several dimensions the margins of the margins.
- `prop.table` / `proportions`: by the total, or within margin 1 or 2; a margin of sum 0 gives NaN. `margin.table` /
  `marginSums`: the sums over the other dimensions, the total without a margin.

## 3. Multivariate basics (core129-multivariate.R, 2026-12-01)

- `mahalanobis(x, center, cov)`: the squared distances; `inverted = TRUE` takes the inverse; a vector is one row.
- `cov.wt(x, wt)`: the weights are scaled to sum 1; "unbiased" divides by 1 - sum(w^2), "ML" does not; `cor = TRUE`
  adds the correlation; `center = FALSE` uses no centring (center reported as 0), a given center is used as it is; a
  weight 0 counts nothing (n.obs is still the number of rows).
- `princomp`: the covariance with divisor n (not n - 1): sdev = sqrt(eigenvalues of (n - 1)/n cov); a given covmat
  is used as it is (so its sdev is larger by sqrt(n/(n - 1)) for cov(X)); cor = TRUE scales by the divisor-n sd;
  scores = (X - center) / scale times the loadings; predict applies the same to new rows. The loadings' signs come
  from R's eigen (rStats.js's eigen may give the opposite sign: a Choice).
- `varimax` (normalize = TRUE by default, Kaiser normalisation) and `promax` (m = 4 by default): loadings and rotmat.

## 4. The remaining distributions (core129-distributions.R, 2026-12-01)

- `psmirnov(q, sizes)`: the lower tail is P(D < q) (strict): 0.9975 at q = 1 for sizes (5, 7); lower.tail = FALSE is
  P(D >= q); "greater" and "less" (the one-sided D+, D-) are equal without ties; `z` (the pooled data) gives the
  exact distribution with ties; exact = FALSE is the asymptotic Kolmogorov form (0.0749 against the exact 0.0850 at
  0.05 for sizes 200, 300).
- `qsmirnov`: p = 1 gives Inf with the warning "no non-missing arguments to min"; one-sided at p = 0 gives -1 (both
  R's corners: a Choice).
- `rsmirnov`: draws after set.seed (its use of the stream to be found by designed probes).
- `pbirthday`: exact for coincident = 2 (4.4999e-5 for 10 of 1e6 classes, 0.5073 for 23); coincident = 3 is the
  approximation of the help page; `qbirthday(0.5)` 23, coincident 3: 88.
- `rWishart(n, df, Sigma)`: an array p x p x n; df < p is an error ("inconsistent degrees of freedom and
  dimension"); its use of the stream (Bartlett's decomposition: chi-squared and normal draws in some order) to be
  found by designed probes.
