# check135-survival: the survival package's fits on random data with combinations of options (1.35.0)

The log of the survival area of 1.35.0 (briefs/check-1.35.ja.md; the design is that of experiments/check135-fuzz-log.md),
in time order, failed attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2, survival 3.8.12)
with `--network none`. Only the output of exported functions and the help pages were looked at; no source of R or of
the packages.

## 1. The experiment (experiments/fuzz135-survival.R, seed 135003)

- Data: n from 2 to 50; times exponential, Weibull (shape 0.5, 1.5, 3), integers (many ties), around 1e5 ("big") and
  around 1e-4 ("small"), with a linear predictor of the covariates on the hazard; censoring none, 20 %, 50 %, 80 %, all,
  or a single event; covariates x1 (normal, times 1, 1000 or 0.001), x2 (0/1), f (2 or 3 levels), groups g (1 to 4
  levels), strata st, clusters cl, weights w (integers 1..3 or non-integers 0.2..2.5). Counting-process data: each
  subject split at a random time into two rows (start, t], some with a delayed entry, with an id.
- Calls (R's options each left out with probability 0.4): survfit (conf.type log, log-log, plain, arcsin, logit, none;
  conf.int; ctype; stype; weights and robust; groups; summary's rmean) recorded as `summary(fit, censored = TRUE)` and its
  table; survfit on (start, stop] data with and without id; survdiff (rho 0, 1, 0.5, 2); coxph (ties efron, breslow,
  exact; robust; weights; x1, x2, f, strata(st), cluster(cl); counting process; offset(x2)) with summary's
  coefficients, intervals (conf.int), tests and R²; cox.zph (transform km, rank, identity, log; ties of the fit);
  survfit on a Cox fit (newdata of 1 to 3 profiles, conf.type, conf.int, weights); survreg (dist weibull, exponential,
  lognormal, loglogistic, gaussian, logistic; weights; strata), predict.survreg (type lp, response, quantile,
  uquantile; p; se.fit; newdata) and residuals.survreg (type response, deviance, working, dfbeta, dfbetas, ldcase,
  ldresp, ldshape, matrix; weighted).
- 1910 calls: survfit 380, survdiff 200, coxph 480, cox.zph 150, survfit.coxph 150, survreg 250, predict.survreg 150,
  residuals.survreg 150. About 80 s, 4.9 MB.
- Not in rStats.js, so not called: predict, residuals and concordance of coxph, ctype/stype and strata of survfit on a
  Cox fit, strata in survdiff, tt() and frailty() terms (1.26.0 has its own fixtures), cluster() in survreg.

## 2. First run

- 53 survfit calls on (start, stop] data with id were R errors "subscript out of bounds": the experiment's own
  recording (the table's column n.max). Probe 1 (experiments/check135-survival-probe1.R) printed the table: with id,
  R's table has `n.id` (the number of subjects) in place of `n.max`. The recording now takes n.max or n.id by name
  (the function draws no random numbers: the cases and their numbers are unchanged). Rerun.

## 3. First comparison: 696 cases differed. The test's own mappings fixed first

- R's summary has no `strata` for a single curve, also for a grouping with one level; with conf.type = "none" R's
  summary has no lower/upper (rStats.js NaN): the test gives the same empty fields there.
- The experiment recorded the limits of the median by position (the last two columns of the table); with
  conf.type = "none" the table has no LCL/UCL, so it recorded se(rmean) and the median. Now recorded by name (only
  when present). Rerun (same cases).
- `summary(coxph)$waldtest` gives the statistic rounded to 2 decimals (170 cases); fit$wald.test (recorded as `wald`)
  is not rounded. The test rounds rStats.js's waldtest statistic to 2 decimals; `wald` is compared unrounded.
- `survregPredict` returns the predictions as an array without se.fit ({ fit, seFit } with it): fixed in the test.

## 4. Triage of the rest

- survfit: n.id (29 cases, rStats.js's table has n.max); non-integer weights with stype 2 (12, an error in rStats.js:
  "non-integer weights with stype 2 and the robust variance are not supported"; D0628 still says that non-integer
  weights are rejected in general, which is no longer so); a numeric rmean before the first time (2, D0630).
  Everything else agrees: Kaplan-Meier and Fleming-Harrington, all six conf.type, ctype, stype, weights, groups,
  (start, stop] data with and without id.
- survdiff: chisq 0 with a variance matrix of 0 (two observations, the only event in one group with nobody else at
  risk): R p = 1, rStats.js p NaN on 0 df (15 cases); R's singular error (1, D0382).
- coxph: ties = "exact" (28, unsupported, D0621); **offset(x2) is ignored** (12: the coefficient of x2 off by exactly
  1, the linear predictors without the offset); a single cluster (4, D0485); every coefficient aliased (1, D0978);
  covariates in different units (x1 * 1000) beside an infinite coefficient: R's Wald test drops x1 (5, D0274: R's
  variance diagonal spans 1e12 and more); **counting-process fits: R's warning "Loglik converged before variable k ;
  beta may be infinite." missing in rStats.js** (3; coxph.ts runs its check for infinite coefficients only when there
  is no start); fits that did not converge (the rest).
- cox.zph: fits that did not converge (14: R's chi-squares negative, or its solve singular, or values apart); one R
  error "computationally singular" with x1 * 1000 and identity-transformed times near 1e5 (D0625, D0624).
- survfit on a Cox fit: **conf.type = "log-log": rStats.js's limits are NaN where the curve is 1** (before the first
  event), R gives 1 (5 cases; survfitCoxph's `limits` returns NaN for s = 1; survfit's own log-log gives 1 there);
  R's standard error Inf where the cumulative hazard is 1.5e290 to 4e291 (a profile 600 times outside x1 * 0.001):
  rStats.js finite (1 case); fits that did not converge (14).
- survreg, predict, residuals: no events (25, D0653); gaussian and logistic with times near 1e5 or 1e-4 (31): rStats.js
  gives NaN coefficients (the Cholesky pivots of the coefficients fall below 1e-10 times the log-scale's), or stops
  early; likelihoods without a maximum (one event, a level of x2 or f without events, a stratum with one event: 95,
  D0987, D0657); R's z -Inf/Inf and p 0 for a log scale whose variance is 0 in saturated fits (3: rStats.js NaN);
  one fit with a constant x2 on 3 observations that rStats.js stops after one iteration (below).

## 5. Probe 2: where the iterations of non-converged Cox fits part (experiments/check135-survival-probe2.R)

- Nine coxph cases that ran out of iterations, refitted in R with iter.max = 1..20 and 40, and in rStats.js with
  control.iterMax the same.
- First version wrong: `weights = w` with w NULL in the script took the data's column w (coxph evaluates weights in
  the data first), so every fit was weighted and R@20 did not reproduce the experiment. Rerun with the weights only
  where the case had them.
- Result: R and rStats.js agree to 1e-16..1e-12 for the first 8 to 18 iterations, then part (to 0.2..4 relative) once
  the coefficients run off (x1 * 1000 cases from about 1e4); R's own values at 20 and 40 iterations differ by up to a
  factor of 4 (the likelihood has no maximum). The coefficients reported are where each stopped: D0485 (whose last
  sentence says the same of x86_64 against arm64 R).

## 6. Probe 3: designed inputs (experiments/check135-survival-probe3.R)

- (a) survreg(Surv(t * k, s) ~ x) on 8 observations, k from 1e-6 to 1e6, gaussian and logistic. R gives the same
  coefficients/k and scale/k from 1e-6 to 3e4; at 1e5 the coefficient of x is NA, at 1e6 both are NA, without a
  warning (R fails there). rStats.js (src/, run through esbuild): right from 1e-5 to 1e4; NaN coefficients
  from 2e4 (x) and 3e4 (both, gaussian); at 1e-6 the scale is 4.887 instead of 2.389 (it stops early). In the
  experiment, case 1753 (gaussian, times 3e-5..2e-4, x1 * 1000) stops early too: refitted with the times * 1e4 it
  gives R's predictions.
- (b) coxph(Surv(t, s) ~ x1 + x2) with x2 constant: with x1 mixed R converges and gives x2 NA (df 1); with x1
  ordering the events it runs out of iterations and gives x2 0, counted in the df (2) of the tests. rStats.js gives
  NaN and df 1 in both.
- (c) coxph on (start, stop] data with x1 ordering the events, and the same data right-censored: both run out of
  iterations in R ("Ran out of iterations", no "beta may be infinite"), as rStats.js. The missing warning of section 4
  is that of fits which R deems converged.
- survreg with a constant column (case 1606): rStats.js stops after one iteration with the log likelihood -8.37 below
  the null model's -4.98 (weibull: -389 against -4.81), R converges to the null fit. On 8 observations the same
  aliased column is fitted right, so it shows where the fit needs several iterations.

## 7. The test (test/fuzz135-survival.test.ts)

- 30 known differences with reasons (353 cases): the D numbers above, NEW-survival-1..5 (proposed entries) and
  BUG-survival-1..5 (rStats.js's errors, src not changed). `FUZZ_KNOWN_COUNTS=<file>` writes how many cases each covers.
- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-survival.test.ts` passes; no type errors in the file.
