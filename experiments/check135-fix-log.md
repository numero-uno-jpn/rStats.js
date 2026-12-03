# 1.35.0: fixing the errors of rStats.js found by the fuzz comparisons (models and survival)

The errors are those of briefs/check-1.35/models-done.ja.md (BUG-models-1..5, 7; BUG-models-6 is left for the owner's
decision) and briefs/check-1.35/survival-done.ja.md (BUG-survival-1..5). Clean room: no R or GPL source read; R's
public outputs only, through scripts that pass `node scripts/r-experiment-check.mjs`. Base: dev/check-1.35 at 8038340c
(checked at the start). In chronological order, misses included.

## 1. BUG-survival-2: survfitCoxph's log-log limits where the curve is 1

- src/models/survfitCoxph.ts `limits`: s = 1 with se 0 gives [1, 1] (as survfit's own log-log), NaN only for s = 1 with
  a positive standard error.
- The fuzz test still passed with the known entry: of its 5 cases, 4 no longer differ and the fifth is also a fit that
  did not converge (D0485, the later entry). The entry removed; the test passes.

## 2. BUG-models-2: anova(lm, lm) with the larger model at 0 residual df

- src/models/anovaSequential.ts `comparisonTable`: rdf 0 of the model giving the scale: F and p NaN, and no
  perfect-fit warning (rss / 0 = Inf made F 0 from 8.4e-63 of rounding). R's RSS there is 0, rStats.js's 8.4e-63: within
  the comparison's tolerance (absolute part), not touched.

## 3. BUG-models-3: predict of a weighted lm with interval = "prediction"

- src/models/lm.ts `predict`: R's warning "Assuming constant prediction variance even though model fit is
  weighted\n" (its newline is in R's message) when the fit has weights and interval = "prediction" (rStats.js always
  has newdata). After the rank-deficiency warning, R's order (case 432). The intervals were already R's.
- Both known entries of the fuzz test removed; it passes.

## 4. BUG-survival-4: the infinite-coefficient warning of counting-process coxph

- First attempt: the right-censored check (|u'var|_j > eps and > toler.inf |beta_j|) for counting-process data too,
  with R's wording "beta may be infinite" (the fuzz records: counting-process fits and ties = "exact" say "beta", the
  other right-censored fits "coefficient"). The fuzz cases 981, 987, 1039 then agree, but
  test/coxphCounting.test.ts case 31 (eps 0.01, converged after one iteration) gets a warning R does not give: the
  right-censored version of the same data (test/fixtures/coxph.json) does warn in R.
- Probe 1 (experiments/check135-fix-probe1.R / .json): case 31 as right-censored and as (0, stop] data, R's warnings
  for toler.inf from 1 to 1e-4, and |u var| / |beta| from R's own score residuals. Right-censored: flags variable 2 at
  0.1 (ratio 0.113) and both at 0.05 (ratio 0.0528), the rule above. Counting process: variable 2 only from 0.01, both
  from 0.001. The fuzz cases (rStats.js's ratios 0.049, 0.046, 0.047 and 0.045, coefficients -20 to -43845) flag at
  0.02 and not at 0.05 in R, as the right-censored rule. (R's score residuals of the fuzz cases failed inside the
  script's function, "Start and stop are different lengths", and its weighted case on `weights = w` through `...`;
  rStats.js's ratios came from a temporary print in coxph.ts, removed.) Two readings were left: |u var|_j >
  toler.inf (|beta_j| + 1), or the ratio of a score nearer the maximum (scale-free).
- Probe 2 (experiments/check135-fix-probe2.R / .json): case 31 with its covariates times 100, 10, 1, 0.1, 0.01, toler.inf
  on a grid of 10^-0.05 steps: the largest toler.inf that flags each variable. Counting process: 1e-4 and 1.78e-4 (x
  100), 1e-3 and 1.78e-3 (x 10), 7.94e-3 and 1.41e-2 (x 1), 3.16e-2 and 6.31e-2 (x 0.1), 5.01e-2 and 0.1 (x 0.01).
  |u var|_j / (|beta_j| + 1) is 1.04e-4 and 1.84e-4, 1.02e-3 and 1.81e-3, 8.71e-3 and 1.58e-2, 3.51e-2 and 7.00e-2,
  5.03e-2 and 0.106: each just above the largest flagging grid value, every unit; the scale-free reading would flag at
  the same toler.inf in every unit. No absolute eps condition (x 100 flags with |u var| = 1e-4 < eps 0.01). The
  right-censored fits never flag at x 100 and x 10 (|u var| below eps 0.01), as rStats.js's rule.
- So: counting-process data flag |u var|_j > toler.inf (|beta_j| + 1) in the covariate's units; right-censored
  unchanged. test/coxphCounting.test.ts, the other survival tests and the fuzz test pass; the known entry removed.

## 5. BUG-survival-1: offset() in coxph's formula

- src/models/coxph.ts: the formula's offset (survFrame's design.offset) passed to fitCoxph (a new internal argument),
  rows with a missing offset dropped, an infinite one refused; the sorted offset is added to every linear predictor of
  evaluate (both the right-censored and the counting-process risk sets), of the score residuals (both kinds) and of the
  fit's linear predictors; coxZph's eta (src/models/coxZph.ts) adds it too (kept in coxZphData as sortedOffset).
  survfitCoxph refuses a fit with an offset (a curve needs the offset of each profile; not implemented), and an offset
  with a frailty or tt() term is refused (both were silently ignored before).
- Fuzz: the coefficients, tests and variances then agree. R's linear predictors include the offset (not centred): the
  fit's lp is X b - centre + offset; without events R gives the offset less its (unweighted) mean (cases 1044, 1045,
  1048), copied into the zero-event result.
- One field left: the robust score test of case 1041 (robust, offset(x2)): 4.7593 against R 4.8034. With the offset
  left out of the score residuals at the initial coefficients (a temporary switch, removed), rStats.js gives R's
  4.803402486300744 (R 4.8034024863007456). R's naive score test includes the offset (it agrees). Not imitated:
  NEW-survival-7 in the test (R inconsistent; proposed for the database).

## 6. BUG-survival-3: survreg with a gaussian or logistic response far from 1 in spread

- src/models/survreg.ts: a wrapper (survregArrays) fits a gaussian, logistic, t or extreme-value response whose
  spread (the range of its finite values less the offset) is beyond 2^+-8 divided by 2^e and takes the fit back
  (coefficients, scales, standard errors and variances times 2^e, log scales plus e log 2, log-likelihoods less e log 2
  per exact observation, weighted; the score divided by 2^e; lp, offset, y, lower, upper times 2^e; the scaled
  covariance kept for predict). probe 3's data (8 observations, k = 1e-6 to 1e6, both distributions): coefficients / k
  and scale / k equal R's to the last digits wherever R is right (1e-6 .. 3e4) and the same beyond.
- First run of the fuzz test: the log scale's z and p were kept from the scaled fit (11 cases); they move with the log
  scale: recomputed. Then case 1396 alone: lp[1] 1.5e-6 relative from R (89256 - 90803 cancels; the coefficients 1.7e-8
  apart), and the survreg fixture's cases 6 to 11 (the lung data, range 1017, scaled at 2^+-8) 2.7e-7 from R
  (tolerance 4e-10): the stopping rule |1 - ll_old / ll| < tol saw the scaled log-likelihood, which differs from the
  response's by a constant, so the iterations stopped elsewhere. Fix: fitCore gets that constant (llShift) and applies
  the rule to the response's log-likelihood (the steps themselves are the same in exact arithmetic); the limit raised
  to 2^+-10 so that the lung data are not scaled at all. Case 1396 is then R's to 1e-15 (iter 3, as R) and needs no
  allowance (an allowance for lp tried in between and removed).
- Two cases R gets wrong (1438, 1460: R drops a coefficient as NA without a warning, times near 1e5; rStats.js's
  log-likelihoods are higher, -48.1836 against -48.1945 and -62.1489 against -62.1780): NEW-survival-6 in the test (it
  was in the brief's report already, without a test entry).

## 7. BUG-survival-5: survreg with an aliased column on 3 observations

- Trace (a temporary print, removed): the full model starts at the weighted least squares start (2.787, 0, -2.511),
  where the information is indefinite (the Cholesky factor's sign check), so the step comes from the outer product of
  the scores B, which is singular with the aliased column: inv(B) threw, the step was 0, and the next "iteration" had
  the same log-likelihood: converged after one, below the null fit.
- Fix 1: B inverted on the parameters other than the aliased columns (found once per fit from the design's X'X with
  the Cholesky tolerance), the aliased ones not moving; nothing changes without aliased columns. loglogistic then
  converges to R's fit (3.0699, loglik -4.978); weibull runs out of iterations at -296 (the steps from B far from the
  maximum are tiny).
- Fix 2, first version: start from the null fit (embedded) when it is better than the least-squares start and a column
  is aliased: fixture case 88 (aliased x2 = 2 x1, weibull) moved 2e-11 from R (tolerance 1e-12): its iterations were R's
  before. Second version: refit from the null fit only when the fit ends below the null fit (a failed fit), keep it if
  higher: fixture cases 14 and 15 (maxiter 0 and 1, stopped below the null fit on purpose) changed. Final: only with
  maxiter >= 2 and only if the refit converges. Both distributions then give R's fit; the survreg fixture, tobit, the
  degenerate and fuzz tests pass.

## 8. BUG-models-1 and BUG-models-7: glmAnova of a fit from a formula

- src/models/glmAnova.ts: for a fit from a formula (GlmFormulaResult's assign and termLabels, of the model matrix's
  columns), the sequential table adds the terms in order, each with all its columns, and names the rows by the terms;
  a fit from a matrix keeps one row per column (x1, x2, ...). The fuzz test's anova.glm then compares the row names too
  (the skip removed) and the 47 cases agree.
- BUG-models-7's case 1949 (poly(x1, 2) + x2, Gamma) agrees as a side effect: the failing refit was that of the first
  column of poly() alone. The refit can still fail where a smaller model's first step from the family's start is
  invalid (the same columns as a matrix fit, one row per column: it threw). First try: start again from the full fit's
  linear predictor (etastart): still invalid. Second: start from the intercept-only fit (its intercept, the other
  coefficients 0), a valid point from which an invalid step is halved back: the matrix version returns its table.
- The fuzz test then had two cases where R itself fails with this message (2004 poisson identity, 2051
  inverse.gaussian) and rStats.js now gives a table (it threw too before): NEW-models-7 in the test (R fails), and one
  case hidden before by BUG-models-1 (2064: no residual df, R warns "NaNs produced" on deviances of rounding residue,
  the table agrees): D0975.

## 9. BUG-models-6 (added by the owner's decision of 2026-12-03): glm's rule with a response near 1e-8

- Instead of fitting every family and link to a scaled response (the coefficients would have to be taken back
  link by link: log shifts the intercept, inverse scales by 2^k, power links by 2^(k lambda)), the constant 0.1 of R's
  rule |dev - dev_old| / (|dev| + 0.1) < epsilon (and of the rule that halves a step increasing the deviance) is taken
  in the deviance's units: for a variance mu^p the deviance is in units of the response to the power 2 - p (binomial
  none) times those of the prior weights; where those units (powers of 2 of the largest response and weight) are below
  2^-20 the constant is 0.1 times them, as for a response and weights divided by those powers. That is the same rule as
  on the scaled fit, and every quantity stays in the original units (nothing to take back). Elsewhere 0.1 as R, so that
  ordinary fits stop where R's do (the gaussian identity fits are already scaled and unaffected).
- glm's tests (fixtures against R: glm, glmformula, glmAnova, glmConfint, the issue and review tests, degenerate,
  scale invariance) all pass. The fuzz test: 11 cases differ (gaussian log 1099, 1221, 1296, 892, 1349; inverse.gaussian
  with responses near 1e8: 1195, 1256, 1342; residuals 1393, predict 1708, anova 1932): rStats.js iterates to the
  maximum (case 1099: slope 0.28104, the maximum found by R itself on the response times 2^27, 0.28104; R's one
  iteration 0.43497); with maxit 3 the fit now ends unconverged where R's rule stopped it after one. NEW-models-1 in the
  test rewritten (rStats.js the maximum, R stopped after one iteration), for glm and the three follow-up functions,
  matched by the deviance's units below 2^-20 (computed in the test as in src).

## 10. BUG-models-4 and 5: glmConfint's profile refits

- Trace (a temporary print, removed) of the cases of the report: the throws are refits whose first step from the fit's
  linear predictor (etastart) is invalid ("no valid set of coefficients", 1800, 1801, 1875, 1900, 1911), or a QR without
  tolerance (epsilon 1e-300 gave min(1e-7, 1e-303): "exact singularity in qrCoef", 1886, 1907); the NaN limits are fits
  that do not converge by the coefficients' rule in 100 iterations: the full fit of x1 + x3 (1852, 1866: the
  coefficients near -31 and +31 never settle), restricted fits whose iterates keep moving by 1e-6 with the deviance
  moving by 3e-11 relative (1907, cloglog), a probit restricted fit far out on the profile (1882).
- Fixes (src/models/glm.ts: a qrTol option of irls and refit; src/models/glmConfint.ts): the refits keep the fit's QR
  tolerance min(1e-7, epsilon / 1000); a fit that does not converge by the coefficients' rule is iterated by R's rule
  on the deviance with epsilon 1e-12 (first version: 1907 still NaN, its deviance moving by 3e-11) then 1e-10 (final);
  a refit that throws or does not converge is tried again from the last restricted fit of the same profile and from
  the full fit's other coefficients; a bracket point whose refit fails is halved back toward the last point inside the
  cutoff (1800: quasi identity mu^2 has no valid fit 4 standard errors out, the cutoff 3.5 out), the search then
  between that point and the bracket. glmConfint no longer throws on any case of the fuzz test.
- Probe 3 (experiments/check135-fix-probe3.R / .json; the generator, a tsx script with the rStats.js limits after the
  fix, kept outside the repo): z(b) at both programs' limits by R's glm.fit (epsilon 1e-14), as the models' probe 1.
  First run failed (R's start from coef(f) with an NA); second run started the restricted fits from the full fit's
  coefficients and gave z of 11 to 18 at limits where probe 1 had found 1.96 (that start leads R's glm.fit astray);
  third run from the family's start (as probe 1), the full fit's coefficients only if that fails. Result: rStats.js's
  limits give |z| = the cutoff to 4 digits in 1801, 1852, 1866, 1882, 1886 (lower), 1907 (intercept), 1862 (5 of 6),
  1911; R's spline is off in 1886 (2.15, 2.21 against 1.96), 1907 (0.42) and 1862 (2.571); in 1875 both programs'
  limits give 2.0058 / 1.96 with R's dispersion: R's fit there is one of BUG-models-6 (a response near 1e8,
  inverse.gaussian), stopped early; R's and rStats.js's z both -9.75 at a lower limit of 1862 (cauchit, unresolved);
  at some upper limits R's own refits fail (z 13.9, 14.6 at both programs' limits). Not pursued further.
- The fuzz test: the two known entries removed; left: case 1884 (R fails with "NA/NaN/Inf in 'x'", D0471) and four
  cases with a NaN limit where R has one (1800 and 1840 with test = "Rao", 1852 x1 + x3, 1907 cloglog): D0470
  (unresolved) in the test.

## 11. Regression tests

- experiments/check135-fix-oracle.R / .json: R's values for the reports' reproductions (and the case 31 data of the
  counting-process fixture for the warning at three toler.inf). R itself fails two of them: the poly() columns as
  separate variables in anova (as NEW-models-7), and survreg weibull with the aliased column on 3 observations (runs out
  of iterations at a log-likelihood of -296; rStats.js gives the intercept-only fit, -4.808: NEW-survival-8).
- test/fix135-models.test.ts (9 tests) and test/fix135-survival.test.ts (12 tests) read that output; both pass.
