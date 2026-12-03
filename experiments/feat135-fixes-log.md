# 1.35.0: the fixes of rStats.js's errors left by the areas (record)

The errors that the areas of 1.35.0 (emmeans, mixed, metafor, diag) and 1.34.1's BUG-emmixed-14 left as out of their
scope, in the order of the brief. Public calls of R only (lme4 4.6.2 image, amd64, `--memory 1200m`), every script
through `scripts/r-experiment-check.mjs`. Time order, including the attempts that missed.

## 1. glmer

### 1.1 Reproductions (TS only)

- BUG-mixed-1 (the Gamma refit of experiments/feat135-mixed-log.md): `glmerFrom` from the fit's estimates and from
  lme4's both threw "the minimisation of the deviance did not converge" within 1 ms. The Laplace deviance d₁ was
  finite at lme4's optimum (89.97, 5 PIRLS iterations); d₀ (nAGQ = 0, the joint mode) failed at every θ with "PIRLS
  loop resulted in NaN value": the first joint step from η₀ = 1/y gives negative η for some rows (μ = 1/η < 0) and
  the halving goes towards β = 0, u = 0, which does not change the sign. For nAGQ ≥ 1, d₀ only gives the start of d₁,
  but with no point of d₀ evaluated at all, the minimisation had no best point and failed. (A glmer from scratch
  fails in the initial PIRLS too, as lme4's glmer.)
- BUG-metafor-1 (rma.glmm's RD UM.FS and PR, ML; dat.bcg): d₀ minimised (θ 0.01774, deviance 222.966); d₁ at its
  start (θ₀, β of the joint mode) gave a NaN deviance without an error: the iteration of the mode starts at u = 0,
  where the fixed part alone gives probabilities below 0 for some rows (identity link), and pdev is NaN there.
- BUG-emmixed-14 (the separated data of experiments/check135-fixemmixed-probe1.R): probit fixed effect −1.3e151 with
  NaN standard errors for all three; logit and cloglog "pwrssUpdate did not converge in (maxit) iterations" (500).

### 1.2 Fixes

- glmerDeviance takes `uStart` (nAGQ = 1): where pdev is not finite at u = 0, the iteration starts there (the mode
  is the same; a penalised deviance with one minimum in u). glmer passes the joint mode of d₀ at θ₀; the fit's
  internals keep û, which the profile (confintGlmer) passes.
- glmer: where d₀ cannot be evaluated at the start of θ and fixed effects are given (glmerFrom, as lme4's refit), d₁
  starts at the given fixed effects and its metric comes from the Laplace mode there. Result: θ 0.124310 from both
  starts (lme4's refit 0.12431), β (0.44025, −0.13642); the bootstrap fixture's 5th Gamma replicate now agrees with
  R's within the test's 1e-3, and rStats.js has no failed replicate (R's 4th fails: NEW-mixed-3).
- RD and PR: with nAGQ = 1 they then fitted; with nAGQ = 7 (metafor's default) the AGQ deviance was NaN: the outer
  quadrature nodes (z = ±3.75 times the conditional sd) give probabilities outside [0, 1], whose deviance residual is
  NaN. Taken as likelihood 0 (the node adds nothing; continuous where the observed proportion is inside (0, 1), as
  here), and the gradient skips nodes of weight 0. Both fitted: RD β −0.0245361 (R −0.0249409), PR 0.0173766 (R
  0.0163236).

### 1.3 Experiment 1 (`feat135-fixes-glmer1`): R's criterion at both estimates

The two glmer models of rmaGlmm written in, nAGQ 7. `devFunOnly` is refused by the clean-room check (it returns a
function), so R's criterion at a point was taken from a fit started there with Nelder_Mead and maxfun = 1. First run
failed: the R code was generated through an unquoted shell here-document, which expanded `$par`; rewritten.

- R's fits: RD θ 0.0354847, β −0.0249409, PR θ 0.0285655, β 0.0163236, both with "variance-covariance matrix
  computed from finite-difference Hessian is not positive definite". **logLik −Inf** for both fits, and −Inf at every
  start (R's estimates, rStats.js's, θ × 2 and × 4).
- rStats.js at both estimates: nodes outside [0, 1] at both (7 or 8 node-row pairs; min −0.0101, max 0.270). Its
  AGQ deviance: RD 84.616 at its own, 84.922 at R's; PR 90.735 and 90.753. So R's estimates are not the optimum of
  this criterion, and R's own log-likelihood is not finite there: what R's AGQ computes with nodes outside the range
  could not be seen (its source is not read). Decision (recommended, user to confirm): keep the likelihood-0 nodes.

### 1.4 Experiment 2 (`feat135-fixes-glmer2`): the Laplace fits (no nodes)

- RD: R θ 0.0355002, β −0.0249046, logLik −111.443318 (warning "Model failed to converge: degenerate Hessian with 1
  negative eigenvalues"); rStats.js θ 0.0354961, β −0.0247145, logLik −111.443040, its deviance at R's estimates
  −111.443233 × −2. PR: R θ 0.0285732, β 0.0168529, logLik −78.159829; rStats.js 0.0285621, 0.0168393, −78.159943
  (R's logLik is lme4's inexact Laplace deviance, D0555; rStats.js's at R's estimates −78.159946, below its own).
  The Laplace fits agree to lme4's accuracy (β within 2% of its standard error), rStats.js's the better optimum.
  Stopped there (two experiments): the AGQ difference is R's criterion with nodes outside [0, 1].
- The profile of RD's intercept (confintGlmer, nAGQ 1) is NaN with "NAs detected in profiling": moving it by −0.01
  leaves no u with every probability in [0, 1] (rows with event rates near 0.0003), +0.005 raises the deviance from
  223 to 558. Not pursued (the parameter space ends there).

### 1.5 Separated data

- In the joint PIRLS (nAGQ = 0) of separated data, pdev decreases towards a limit as a fixed effect goes to −∞; the
  steps move η of those rows by about 1 (logit) while the relative step shrinks as 1/k, so neither the step
  tolerance (1e-13) nor the flat test (only for a step that has stopped shrinking) ended the iteration. Added: a step
  whose predicted decrease is at the level of rounding of pdev (1e-13 relative) while it still moves η by 0.01 or
  more ends the iteration (an ordinary iteration with so small a decrease moves η by about 1e-6 at most), with
  `separated` set. At θ 1, 0.15, 0 every link stopped after 28 or 29 iterations at β of the level −6.9 (probit),
  −29.0 (logit), −28.7 (cloglog); lme4's (probe of 1.34.1) −6.30, −28.7, −33.2.
- glmer warns (the warning of 1.34.1) also when the joint mode of d₀ at θ₀ (nAGQ ≥ 1) or at the estimate (nAGQ = 0)
  ended so: the means are then about 1e-13 from 0, not exactly 0.
- Result before experiment 3: the finite coefficients and their standard errors as lme4's (probit (−0.369643,
  −0.659855), SE (0.355593, 0.554042); lme4 (−0.369634, −0.659838), (0.355534, 0.553944)).

### 1.6 Experiment 3 (`feat135-fixes-glmer3`): separated data, all links and nAGQ

The binomial data of 1.34.1's probe, and poisson counts with the same A and S (level a3 all 0); probit, logit,
cloglog at nAGQ 0 and 1, logit at nAGQ 5, poisson at nAGQ 0 and 1.

- Every case fits in both. Finite coefficients within 4e-4 relative (poisson1's intercept 3.6e-4: 0.637117 against
  0.637349), θ within 5e-3, standard errors within 1.2e-2, rStats.js's logLik the higher (up to 1.7e-4, poisson0:
  lme4's nAGQ = 0 PIRLS stops early). logit5 equal to 1e-6, including the separated coefficient's standard error
  18612650.0146 (both from R_X with the clamped means) and R's warning of the fallback.
- The separated coefficient: rStats.js −8.6 (probit1), −38.2 (logit1), −36.4 (cloglog1), −38.6 (poisson1); R −6.3,
  −28.7, −33.2, −19.3. Where the deviance stops changing, as in R; not compared.
- poisson1: rStats.js's standard errors are from R_X (its Hessian is singular in the separated direction, where its
  coefficient reached the clamp of the log link's mean), R's from its Hessian (its coefficient stopped at −19.3): 0.4%
  and 1.2% apart.
- The fixture: oracle/fixes135.R (copies oracle/_fixes135-glmer1..3.R) → test/fixtures/fixes135.json,
  test/fixes135.test.ts.

## 2. BUG-emmeans-1: glm's covariance in emmeans

- emmGrid's glmModel took summary's covUnscaled (the entries times 2^(−e_a − e_b) of chol2invColumns), with
  covExp 0: for a covariate × 1e−300 the entries overflow, so the standard errors were not finite (R: Inf). Fixed as
  lm's: unscaledFromQR on the decomposition of the fit summary uses (scaledView; the response's scale is in summary's
  dispersion, which stays the sd), with its column exponents as covExp.
- TS check (no R experiment: R's SEs are Inf there): a binomial fit `yb ~ G + zt` with z × 1, 1e−300, 1e300, 1e−150,
  1e150: the emmeans, pairwise contrasts' and counterfactual SEs equal to 1e-15 relative; Gamma (log link) × 1e−300
  as × 1. test/emmeans135.test.ts now checks those of 1e−300 against those of z (1e-12).

## 3. BUG-diag-2: coxph's convergence with weights × 1e±200

- The data of experiments/feat135-diag-surv2.R (12 rows, two covariates, non-integer weights). rStats.js before the
  fix: weights × 1 and × 1e30, 1e−30 4 iterations; × 1e100, 1e200, 1e−100, 1e−200, 1e−300 3 iterations, coefficients
  1.1e-8 and 2.0e-8 relative from × 1's. R: × 1 4 iterations, × 1e200 "infinite argument in coxph.wtest", × 1e−200
  NA coefficients.
- Cause: R's test |1 − L_old / L_new| ≤ eps on the log partial likelihood, with L(k w) = k (L(w) − D log k) (D the
  deaths' weight): for k = 1e200 the constant D log k (460 D) dominates, so the relative change is smaller and the test
  passes one iteration early. The Newton steps themselves are invariant (U and I both scale by k).
- First attempt: the test on the weights brought to [1, 2) and, after it, full Newton steps to the maximum to rounding
  (polish) for weights outside [2^-64, 2^64). The coefficients of × 1e±200 then equal to 2e-16, but
  test/coxphRobustScale.test.ts (weights × 2^-1000, 2^600, 2^1015: equal to × 1's to 1e-14) failed by 3e-12: the
  polished fits are more exact than the fit of the weights as given, which stops by R's test. Polish removed.
- Kept: for weights of 2^64 or more or below 2^-64, R's test on L(w / 2^cw) (cw the exponent of the largest weight),
  that is L(w) + D cw log 2 (in the units of the fit: ev.loglik + D' c log 2). Ordinary weights keep R's test. Result:
  every scale 4 iterations, coefficients within 7e-16 of × 1's; the survival tests unchanged.

## 4. BUG-diag-1: crr and the scale of the covariates

- TS probe (t = 1..10 and the covariate of experiments/feat135-diag-surv2.R, one and two covariates): × 1, 1e-3,
  1e-4, 3e-5, 1e-5 the coefficient 1.2894628 in 4 iterations; × 3e-6 and below 0 in 0 iterations, "converged" (R
  gives 0 at × 1e-150: feat135-diag-surv2.txt); × 1e3 to 1e14 5 iterations; × 1e16 and above maxiter (10), not
  converged. Cause: R's test |u_j| max(|β_j|, 1) < gtol max(|loglik|, 1) in the units of the covariates: the score is
  of the covariate's scale (it passes at β = 0 for tiny covariates), and for large ones its rounding keeps it from
  passing; the information (products of two covariates) overflows near 1e154.
- Fix: the fit on the columns divided by 2^ce (exact: the iterates are those of the original units bit for bit), the
  outputs (coefficients, var, se, score, inf, invinf, res) scaled back, z from the scaled units. The test: R's in the
  original units for columns from 2^-16 to below 2^40 (R's iterations kept: × 1e3 still 5), the scaled column's own
  test outside (below 2^-16 that is the stricter |u_j| max(|β_j|, 1, 2^-ce_j)). Result: × 3e-6 to 1e-300 and × 1e14
  to 1e300 all 4 iterations, the coefficient and z equal to × 1's to 1e-15. The crr tests (competingRisks, crrCengroup,
  the audit) unchanged. No R experiment: R's values there are the failure itself (feat135-diag-surv2.txt).
