# check135-models: lm and glm on random data, formulas and options (1.35.0)

The log of the models area of 1.35.0 (briefs/check-1.35.ja.md; the design is that of experiments/check135-fuzz-log.md),
in time order, failed attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2) with
`--network none`. Only the output of exported functions and the help pages were looked at; no source of R.

## 1. fuzz135-models (experiments/fuzz135-models.R, seed 135002)

Data: n from 5 to 40; x1 of the kinds normal, heavy-tailed, skewed, ties, 0..3, 1e8 + noise, noise times 1e8, noise
times 1e-8, one missing value; x2 normal; x3 = x1 + 0.001 * (-1, 0, 1) (nearly collinear); x4 = x1 + x2 (collinear up
to rounding); z positive (log(z)); o an offset; g a factor of 2 to 4 levels, h of 2; weights (integers or decimals,
sometimes one 0) in about a third. Formulas (each with a nested smaller one): `y ~ x1`, `x1 + x2`, `g`, `x1 + g`,
`x1 * g`, `g * h`, `poly(x1, 2) + x2`, `x1 + I(x1^2)`, `x1 + x3`, `x1 + x2 + x4`, `0 + x1 + g`, `log(z) + x2`,
`x1 + offset(o)`, `x2 + g:x1`, `x2 + h`. lm: the response the linear predictor plus noise on the scales 1, 1e8, 1e-8
(sometimes rounded to integers), contrasts (treatment, sum, helmert for g and h) in a third. glm: every family of stats
and each of its links (60% a link given), quasi with variance constant, mu, mu^2, mu^3; binomial responses 0/1,
proportions with the numbers of trials as weights, and `cbind(s, f)`; 10% separated data; weights, offset (argument),
epsilon (1e-8, 1e-10, 1e-6) and maxit (25, 3, 50).

Calls (2150, 78 s in R): lm 300 (summary), confint.lm 100, predict.lm 150 (newdata, se.fit, interval, level), anova.lm
120 (sequential), anova.lm2 60 (nested pair), influence.lm 120 (hat, rstandard sd.1/predictive, rstudent, Cook, dffits,
covratio, dfbetas, residuals, fitted); glm 500 (coefficient table, dispersion (also given), deviances, AIC, df, iter,
converged, boundary), residuals.glm 150 (four types, fitted, linear predictor), influence.glm 150 (rstandard deviance /
pearson), predict.glm 150 (link / response, with and without newdata, se.fit), confint.glm 120 (level, test LRT / Rao),
anova.glm 150 (test Chisq, LRT, Rao, F, Cp), anova.glm2 80.

- First attempts: R's `D <<-` assigned to the locked binding of stats' D (renamed GD, GFM, GFAM, GCTL); `quasi(variance
  = variance)` took the symbol's name (the family substitutes its argument; built through do.call); a data column `m`
  was refused by scripts/r-experiment-check.mjs (`$m` is nls's closures; renamed `nt`).
- First comparison: 355 cases differed; 310 after rStats.js's own warning of D0104 was left out of the comparison of
  warnings (it also appears where R's rule stops a fit whose deviance is near 0, see 1.2).
- confint.glm compared first on the limits themselves (86 cases): replaced by the limits in standard errors from the
  estimate (zl, zu) within 1e-3, as D0514 (R's spline through its profile).
- anova.glm: rStats.js's glmAnova of one fit from a formula adds the model matrix's columns one at a time (rows x1, x2,
  ...), R's anova.glm the terms. The row names are skipped; the 47 fits with a term of several columns (a factor of more
  than two levels, poly(), an interaction with a factor) differ in the number of rows (BUG-models-1).

The triage (the known differences of test/fuzz135-models.test.ts; `FUZZ_DUMP` also writes the cases of each):

| | cases |
| --- | --- |
| lm: D0975 (exact fit) 1, confint.lm: D0976 2, influence.lm: D0892 5 and D0975 1 | 9 |
| predict.lm: no warning "Assuming constant prediction variance even though model fit is weighted" (BUG-models-3) | 10 |
| anova.lm2: the larger model with 0 residual df: F 0 and the perfect-fit warning, R NaN (BUG-models-2) | 1 |
| glm: D0087 8, D0104 9, D0088/D0090/D0103 3, D0101 1, D0471 1, D0975 3, D0090 1, NEW-models-1 5 | 31 |
| residuals.glm: D0104 7, D0087 2, D0088/D0090/D0103 1, D0471 1 | 11 |
| influence.glm: D0104 7, D0892 7, D0893 4, D0087 2, D0515 4, D0471 1, D0121 1, D0088/D0090/D0103 1 | 27 |
| predict.glm: R fails with se.fit for x1 near 1e8 (NEW-models-2) 10, D0087 4, D0088/D0090/D0103 3, D0515 1 | 18 |
| confint.glm: D0104 7, D0514 13 (unconverged fits; R's spline), D0121 4, BUG-models-4 7, BUG-models-5 6, NEW-models-3 5, NEW-models-6 2 | 44 |
| anova.glm: BUG-models-1 47, D0513 17, BUG-models-7 1, D0087 1, allowed 1 | 67 |
| anova.glm2: D0513 12, D0104 1 | 13 |
| total | 231 |

### 1.1. Probe 1 (experiments/check135-models-probe1.R): which confint limits are right

For 13 confint.glm cases whose limits differ by more than 1e-3 standard errors or are NA/NaN on one side, the signed
root of the likelihood ratio statistic z(b) = sign(b - bhat) sqrt((D(b) - D) / phi) in R (glm.fit with the coefficient's
column in the offset, both fits iterated to epsilon 1e-14) at rStats.js's limits (written in from the fuzz case's fit)
and at R's.

- rStats.js's limits give |z| = qnorm((1 + level) / 2) to the printed digits (1.95996, 2.57583) in 1854, 1862 (lower),
  1868 (lower), 1869, 1882 (lower), 1898. R's give 1.2325 against 1.95996 (1854, quasipoisson, df 2: 0.26 standard
  errors off), 1.70068, 1.83112, 9.75 (1862, cauchit), 2.5709 to 2.5789 against 2.57583 (1898): R's interpolation is
  far worse than the 4.5e-4 standard errors of D0514.
- rStats.js NaN where R's limit is right (z at it within 4e-4 of the cutoff): 1852 (inverse.gaussian, x1 + x3), 1866
  (poisson, x1 + x3, offset), 1882 (probit, upper of the intercept), 1862 (cauchit, two upper limits): BUG-models-5.
- R's limits wrong without residual degrees of freedom (1825, cloglog, df 0: z from -26 to 28 at them; rStats.js NaN).
- z = 0 at both programs' limits where the columns are nearly collinear (x4 = x1 + x2; x1 near 1e8 with x3 or x1^2:
  1804, 1838, 1870): the profile is not identified to rounding.
- R NA where rStats.js gives a limit (1868, 1893, logit and cauchit): R's own deviance at rStats.js's limit gives z = 12
  to 30, but R's glm.fit clamps these links beyond |eta| = 30 (D0088, D0090), and at a lower limit where both programs
  agree (1893) it also gives z = -8.2: R cannot confirm either; left unresolved (NEW-models-6).

### 1.2. Probe 2 (experiments/check135-models-probe2.R)

- A. predict(glm, se.fit = TRUE) with x1 near 1e8 (1e8 + noise, with an intercept): all 10 cases fail in R with
  "singular matrix 'a' in solve" (with and without newdata, every family); without se.fit R predicts; the same fits on
  x1 - 1e8 (exact) predict with standard errors, and rStats.js's (on x1 itself) agree with those to about 1e-8 relative
  (the predictions to 1e-8 to 1e-9). Two of them (x1 + I(x1^2), x1 + x2 + x4) have rank 2 and 3 on x1 and 3 and 4 on the
  shifted column in R; rStats.js has R's rank on x1. predict.lm with the same columns did not fail (8 cases). NEW-models-2.
- B. A response near 1e-8 with the log link (gaussian, cases 1099 and 1221): R's rule |dev - dev_old| / (|dev| + 0.1)
  < epsilon stops after one iteration (iter 1, deviance 4e-15 and 9e-13); the same response times 2^27 iterates 5 and 10
  times to the maximum (deviance 2.8e-15 and 4.2e-14 at it; slopes 0.282 and 0.184 against 0.435 and -0.063 after one
  iteration). rStats.js gives R's one-iteration values exactly (it follows the same rule); with the identity link it fits
  the response scaled by a power of 2 and reports iter 2 (R 1) with the same coefficients (NEW-models-1). The
  separation warning of D0104 appears in such fits (the linear predictor moved by more than 0.1 in the last step).
- C. Restarts. 1458 (cauchit, x1 + x3): converged in both (14 and 12 iterations) at deviance 8.2843 (rStats.js's 1.5e-7
  higher); the maximum likelihood fit has deviance 1e-7 (nearly separated, coefficients 1e17): both stopped. 1594
  (Gamma inverse, x1 near 1e8 with x3, maxit 3): R's and rStats.js's third iterates differ by 3e-8 relative, rStats.js's
  deviance the smaller (D0121). 1516 (quasi log, maxit 25, unconverged): the same coefficients to 1e-14; the influence
  measures differ because a mean of exp(-65) is 2.2e-16 in R (D0103). 1121 (cauchit, unconverged, eta 1e8): different
  iterates, rStats.js's deviance the smaller (1.43e-7 against 1.53e-7; D0090).

### 1.3. Left as they are

- anova.glm case 2007 (Gamma, inverse link, x1 + x3 with x3 aliased, weights): the deviances agree, F and its p-value
  7e-6 relative: the Pearson dispersion of a fit stopped by the deviance rule. Allowed for this case, not pursued.
- BUG-models-4, BUG-models-5, BUG-models-7 (glmConfint and glmAnova's refits) are reported with their cases; their causes
  were not pursued beyond reading src/models/glmConfint.ts and glm.ts.
