# How R's influence diagnostics, contingency tables, multivariate basics and the remaining distributions behave (1.29.0)

The behaviour of R 4.6.2 (x86_64) found in the experiments of `experiments/core129-log.md` (sections in brackets),
and what rStats.js does. Clean room: R's help pages, the papers and the exported functions' output only.

Decided with the user before the work (2026-12-01): the names after the model (`lmDfbetas`, `glmDfbetas`,
`lmInfluenceMeasures`, `glmRstudent`, beside `lmCooksDistance`); the tables of loglin and loglm
(`{ counts, dim, names, levels }`); pbirthday and qbirthday with R's approximation by default and `exact: true`.

## Influence diagnostics (log 1)

Belsley, Kuh and Welsch (1980); Cook and Weisberg (1982); the help page of `influence.measures`. With the weighted
residuals r = sqrt(w) e, the leverages h, s the residual standard error, p the rank and d = n - p:

- s_(i)^2 = (d s^2 - r_i^2 / (1 - h_i)) / (d - 1); rstudent = r / (s_(i) sqrt(1 - h));
- dfbeta_i = (X'WX)^-1 x_i sqrt(w_i) r_i / (1 - h_i) (the change of the coefficients when row i is left out, R's
  `lm.influence(fit)$coefficients`), dfbetas = dfbeta / (s_(i) sqrt(diag (X'WX)^-1));
- dffits = rstudent sqrt(h / (1 - h)); covratio = (s_(i) / s)^(2p) / (1 - h);
- the flags of `influence.measures`: |dfbetas| > 1, |dffit| > 3 sqrt(p / d), |1 - cov.r| > 3 p / d,
  pf(cook.d, p, d) > 0.5, hat > 3 p / n.
- Rows of weight 0 are left out; an aliased column is left out (its dfbeta column absent); a row with hat 1 has dfbeta
  and dfbetas 0, NaN dffits, covratio, rstudent and Cook's distance, with no flag for those (R: NA); its sigma(i) is
  s in rStats.js (R: sqrt(d / (d - 1)) s, Choice 2, log 8).
- glm (log 7, R 4.6): the lm formulas with wr = `weighted.residuals` (sqrt(working weights) times the working
  residuals, at the weights of the last QR) and sigma(i) from wr; rstudent from the Pearson residuals,
  rp / (sigma(i) sqrt(1 - h)). For binomial and poisson (dispersion 1) sigma(i) is 1 in dfbetas, dffits and
  rstudent (lm.influence's sigma stays the lm formula). covratio = 1 / ((1 - h) ((d - 1 + t^2) / d)^p), t the rstudent
  t from wr (not the Pearson residuals; log 8). Cook's distance: `glmCooksDistance`.

## Contingency tables (log 2)

- `xtabs(formula, data, { weights?, addNA?, dropUnusedLevels? })`: counts (or the sum of the left-hand variable) by
  the right-hand variables; rows with a missing value left out unless `addNA` (a level "NA", last); character levels
  sorted, numbers as numbers, given levels in their order (unused kept unless `dropUnusedLevels`).
- `ftable(table, { rowVars?, colVars? })`: the flat table, by default the last variable in the columns, the last row
  variable fastest; returns the rows' and columns' labels and the values row by row.
- `addmargins(table, { margins?, fun?, name? })`: margins named "Sum" (or the given name and function).
- `propTable(table, margin?)` (`proportions`), `marginTable(table, margin?)` (`marginSums`): NaN where a margin is 0.

## Multivariate basics (log 3)

- `mahalanobis(x, center, cov, { inverted? })`, `covWt(x, { wt?, cor?, center?, method? })` (weights scaled to sum 1;
  "unbiased" divides by 1 - sum(w^2)), `cov2cor`.
- `princomp(x, { cor?, covmat?, scores? })`: the covariance with divisor n; sdev, loadings, center, scale, scores,
  n.obs; `princompSummary` (the proportions), `princompPredict`.
- `varimax(loadings, { normalize?, eps? })`, `promax(loadings, { m? })`: loadings and rotmat.

## The remaining distributions (log 4 to 6)

- `psmirnov(q, sizes, { z?, alternative?, exact?, lowerTail?, logP? })`: the lower tail P(D < q) as R; the upper
  P(D >= q), each summed from its own terms; ties through `z`; `exact: false` the limiting form. R's `simulate` and
  `B` (Monte Carlo) are left out. `qsmirnov(p, sizes, { z?, alternative? })`: the smallest q of the support with
  P(D < q) >= p, as R (log 10); exact only. `rsmirnov(n, sizes, { z?, alternative? })`: R's draws (log 6l).
- `pbirthday(n, { classes?, coincident?, exact? })`: exact for 2; for 3 or more R's approximation (found in log 9:
  P = 1 - exp(-n^k e^(-n/c) / (c^(k-1) k! (1 - n / (c (k + 1))))), 0 for n < k, 1 for n > c (k - 1)), or the exact
  occupancy probability with `exact: true` (doubling over the classes; the help page's exact 187 and 1181 reproduced).
  `qbirthday(prob, ...)`: the smallest n with pbirthday(n) >= prob; c (k - 1) + 1 at prob 1.
- `rWishart(n, df, sigma)`: R's stream (log 5: per column the chi-squared then the normals above, W = (UR)'(UR)).

## Choices (R not imitated, or decided for rStats.js)

Choices 1, 3, 4 and 5 decided by the user on 2026-12-01 (as recommended); 2 and 7 proceed as recommended for now, to
be confirmed; 6 was resolved by the experiments (R's draws reproduced).

1. **[decided 2026-12-01: as recommended] One residual degree of freedom (n = p + 1)**: leaving any row out gives an exact fit, so s_(i) is 0 / 0. R gives
   NaN for some rows and Inf for others, as rounding falls (sigma(i), covratio; dffits and rstudent NaN or 0).
   Recommended: NaN for every row (the measures that need s_(i) have no value), documented.
2. **[provisional: as recommended, to confirm] A row with hat value 1** (a factor level with one observation):
   dfbeta and dfbetas 0, NaN for dffits, covratio, rstudent and Cook's distance (as R), and their flags `null` (R:
   NA). Its sigma(i): R gives sqrt(d / (d - 1)) s (the deletion formula with a residual of 0), but leaving the row out
   removes its coefficient too and leaves the residual sum of squares and degrees of freedom as they were, so the
   residual standard error without it is s (log 8). Recommended: s (R's value is wrong by its own definition; a
   difference documented, not a bug report: the corner is rare and harmless for the other measures).
3. **[decided 2026-12-01: as recommended] The order of character levels in xtabs**: rStats.js sorts by code point (as its other factors: D0724); R sorts in
   the locale (different only for mixed case and non-ASCII letters). Recommended: code point, documented.
4. **[decided 2026-12-01: as recommended] The signs of princomp's loadings** (and its scores): eigenvectors are defined up to sign, and rStats.js's eigen
   may give the opposite sign to R's (D0568). Recommended: each column oriented so that its largest absolute element
   is positive (as cmdscale, D0690), compared with R up to sign, documented.
5. **[decided 2026-12-01: as recommended] qsmirnov at the ends**: R gives Inf (with the warning "no non-missing arguments to min") at p = 1, and -1 for the
   one-sided statistic at p = 0. Recommended: the largest value of the support at p = 1 (1) and the smallest at p = 0
   (0 for D+ and D-), documented.
6. **[resolved 2026-12-01 by the experiments: R's draws] rsmirnov's random stream**: each draw is r2dtable(1, c(m, n),
   the counts of the distinct values), the first row the first sample's (for "less", the rows swapped and the second
   row) (log 6l). rStats.js's r2dtable reproduces R's stream, so rsmirnov gives R's values after `setSeed`.
7. **[provisional: as recommended, to confirm] psmirnov with log.p** (log 10): R replaces the whole vector by a Monte
   Carlo approximation (B = 2000, with a warning) when one q > 0 has probability 0 (its log, -Inf, is taken as a failed
   exact computation). Recommended: the log of the exact probabilities (-Inf where 0), documented; a candidate report.
