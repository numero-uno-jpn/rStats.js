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

## 5. rWishart's use of the stream (core129-rwishart.R, 2026-12-01)

Designed probes with Sigma the identity (p = 2, 3, 4; df 4, 5, 5.5, 7) and a general Sigma: **column by column
(j = 1..p), first sqrt(rchisq(1, df - j + 1)) on the diagonal of an upper-triangular U, then rnorm(1) for the rows
1..j-1 above it; W = (U R)'(U R) with R = chol(Sigma) (the upper factor)**. Exact (difference 0) in every case, also
for two draws in a row (the second continues the stream). The other orders (normals first, all the diagonal first,
the lower triangle) differ by 2 to 9.

## 6. rsmirnov's use of the stream (core129-rsmirnov*.R, 2026-12-01)

- Not a permutation of the pooled data by sample (four variants), not the inversion qsmirnov(runif(n)) (or 1 - u),
  not hypergeometric draws per distinct value (rhyper, or qhyper of one uniform, four variants): 0.11 to 0.8 off.
- The number of uniforms per draw (6b): N - 1 without ties (11 for sizes 5 and 7, 12 for 9 and 4, 49 for 20 and 30,
  1 for 1 and 1, 4 for 2 and 3); with ties the number of distinct values - 1 (6 for 12 values of 7 distinct).
- The smallest case (6e, 6f: sizes (1, 4) and (1, 5), "greater", whose D+ gives the rank of the single first-sample
  value; 2000 seeds): the values are assigned from the smallest; at a step with k values left the first sample's
  value comes next when u > 1 - 1/k, except at the last step (k = 2), where it comes when u < 1/2.
- 6g: the rule "j = floor(u (ml + nl)); the first sample's when j >= nl, at the last step when j < ml" reproduces
  every draw for sizes (1, 4) but half of them or fewer for (2, 3), (3, 4), (5, 7), (4, 2): the rule for two or more
  values of the first sample is not found. Left as a Choice (go on probing, or rStats.js's own draw documented as not
  R's stream, as rbinom's BTPE: D0427).

## 7. The influence measures of glm (core129-glminf*.R, 2026-12-01)

Fits: binomial (0/1, cbind with sizes, proportions with weights), poisson (with and without prior weights), Gamma
(log link), gaussian, quasipoisson. The help page of `influence.measures` (read as text) says the lm method serves glm
and "these were updated for R 4.6 to use working residuals and weights" (`weighted.residuals`), and that the glm values
are Williams's (1987) approximations.

- 7 (candidates from the fit's parts): dfbeta = (X'WX)^-1 x_i wr_i / (1 - h_i) with wr = sqrt(working weights) times
  the working residuals (= `weighted.residuals`, the Pearson residuals at the weights of the last QR: 1e-7 from
  `residuals(type = "pearson")` at the converged mean). lm.influence's sigma(i) is the lm formula with wr (exact). The
  Williams likelihood residual, sigma(i) from the deviance residuals and the other candidates miss (0.1 to 5).
- 7b, 7c: for gamma, gaussian and quasipoisson (estimated dispersion) every measure is the lm formula with wr and
  sigma(i) (2e-16), except rstudent, which uses the Pearson residuals: rp / (sigma(i) sqrt(1 - h)) (exact; with wr
  1.9e-6 off). Williams's residual is not used in R 4.6.
- 7d: for binomial and poisson (dispersion 1), sigma(i) is replaced by 1 in dfbetas (dfbeta / sqrt(c_jj)), dffits
  (wr sqrt(h) / (1 - h)) and rstudent (rp / sqrt(1 - h)), all exact; lm.influence's sigma stays the lm formula. The
  flags are the lm rules with these values (0 differences); Cook's distance is `cooks.distance`. covratio is not
  1 / (1 - h) (0.5 off).
- 7e: covratio's implied ratio q = (covratio (1 - h))^(1/(2p)) equals sigma(i) / s (s = sqrt(sum(wr^2) / d)) for
  quasipoisson, but not for binomial and poisson; it equals sqrt(d / (d - 1 + t^2)) with t = rstudent (row 1 of the
  binomial: 1.05866 against 1.05865; row 3: 0.87868 both). So **covratio = 1 / ((1 - h) ((d - 1 + t^2) / d)^p)** with
  t R's rstudent of the family: the same as (sigma(i) / s)^(2p) / (1 - h) for lm and the estimated dispersions.

## 8. A correction to section 1 (2026-12-01, while implementing)

Section 1 said that a row with hat value 1 has sigma(i) = sigma. It does not: R gives sqrt(d / (d - 1)) sigma
(2.3774 for lm_hat_one against sigma 2.1703, d = 6), the formula (d s^2 - r_i^2 / (1 - h_i)) / (d - 1) with r_i = 0.
Leaving that row out leaves the residual sum of squares and the residual degrees of freedom unchanged (its coefficient
goes too), so the residual standard error without it is s, as the help page of lm.influence defines sigma ("the
estimate of the residual standard deviation obtained when the i-th case is dropped"). A Choice (2).

Also found while implementing: glm's covratio takes t from the weighted working residuals (wr / sqrt(1 - h) for
binomial and poisson), not from the Pearson residuals of rstudent: with rstudent's t the first binomial row was
1.701971 against R's 1.701963 (section 7e's 1.05865 against 1.05866 was this, not rounding); with wr every value of
glm_binomial, glm_poisson and glm_gamma agrees within 1e-10.

## 9. pbirthday's approximation (core129-birthday*.R, 2026-12-01)

The help page says the formula is approximate for coincident > 2 (Diaconis and Mosteller 1989) and gives no formula.
- 9 (designed probes): with lambda = -log(1 - P) and m1 = n^k / (c^(k-1) k!), the ratio r = lambda / m1 depends on
  x = n / c and k only; -log(r) / x tends to k / (k + 1) as x -> 0 (0.7498 for k = 3, 0.7999 for 4, 0.8333 for 5) and
  the remainder is (1 / (2 (k + 1)^2)) x^2 to second order, the expansion of -x - log(1 - x / (k + 1)).
- 9b: **P = 1 - exp(-n^k exp(-n/c) / (c^(k-1) k! (1 - n / (c (k + 1)))))** for k >= 3 reproduces R within 1e-14 over
  n 3 to 731, classes 30, 365, 1000, k 3, 4, 6, 10, except: P = 0 for n < k, and P = 1 for n > c (k - 1) (a
  coincidence is certain; the formula goes negative there). n is used as given (88.4 gives a value between 88 and 89);
  for k = 2 the exact product over i = 0, 1, ..., i < n (23.5 gives the value of 23). qbirthday is the smallest n with
  pbirthday >= prob (every case of 30 checked: P(n - 1) < prob <= P(n)); qbirthday(0) = 1, qbirthday(1) = c (k - 1) + 1.

## 10. psmirnov's log.p and qsmirnov's definition (core129-smirnovlog*.R, 2026-12-01)

- Experiment 4's `psmirnov(q, log.p = TRUE)` was not the log of the exact values: exp of it gave multiples of 1/2000
  (0.003, 0.05, 0.2515, ...), a Monte Carlo approximation with the default B = 2000. 10: for q = (0.2, 0.25, 0.5) the
  log of the exact values, whatever the seed, and the stream is not used. 10b: the fallback happens when the vector
  contains a q > 0 whose probability is 0 (q = 0.1 for sizes 5 and 7), together with any other q; R warns "computation
  of exact probability failed, returning Monte Carlo approximation" and returns a simulation for every element (q = 0
  alone, or 0.1 alone, gives 0 exactly). The log of 0 (-Inf) is taken as a failure of the exact computation. A candidate
  R bug (Choice 7): rStats.js gives the log of the exact probabilities, -Inf where it is 0.
- qsmirnov (found while implementing): R's quantile is the smallest value q of the support with P(D < q) >= p (its own
  strict lower tail), not P(D <= q) >= p: for sizes 5 and 7, P(D <= 7/35) = 0.0101 and R's qsmirnov(0.01) = 8/35.
  Every value of experiment 4 agrees with this definition (two-sided, ties, "greater").

## 6 (continued). rsmirnov found (core129-rsmirnov8..12.R, 2026-12-01)

- 6h: sizes (2, 2): D+ and D- from "greater" and "less" after the same seed are equal (0, 0.5 or 1 both): "less" is
  not the same arrangement read the other way. The first value belongs to the first sample when u1 < 1/2 (D+ = 1 needs
  u1 in [0.01, 0.485]), against the (1, k) cases where it did when u1 > 1 - 1/k.
- 6i: the rule "the sample with more values left (the first on a tie) gives the next value when u < its count left /
  values left" reproduces every draw (500 seeds) for sizes (1, 4), (2, 2), (2, 3), (5, 7), (4, 2), (9, 4), (20, 30),
  two-sided and "greater", without ties; "less" misses (433 of 500).
- 6j: "less" is "greater" with the sizes swapped (0 of 400 off for (3, 4), (5, 7), (2, 2)). With ties, the number of
  the sample's values in a group of equal values by qhyper (two orientations) misses; 6k: three more (qhyper(u, a, b,
  k), its mirror, rhyper) miss too.
- 6l: **a draw is r2dtable(1, c(m, n), the counts of the distinct values)** (Patefield's algorithm, one uniform per
  column but the last, which is why the uniforms counted in 6b were the number of distinct values - 1), the first row
  the first sample's counts; for "less", r2dtable(1, c(n, m), counts) and its second row. 0 of 400 off in every case,
  with and without ties. rStats.js's r2dtable reproduces R's stream, so rsmirnov does too (Choice 6 resolved: R's
  draws).
