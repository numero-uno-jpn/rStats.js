# How ordinal (clm, clmm) and emmeans on ordinal fits behave (1.25.0)

The specification of rStats.js's `clm`, `clmm` and their methods, and of emmeans' ordinal modes, written from the
experiments in `experiments/ordinal125-log.md` (R 4.6.2 x86_64, ordinal 2026.7.26, ucminf 1.2.3, emmeans 2.0.4;
Issue #575). Clean room: the help pages, the vignette `clm_article` and emmeans' vignettes ("models" group O,
"sophisticated" section "Ordinal models") read as text, and the output of exported functions; no source of R or of
the packages. The fixtures: `test/fixtures/ordinal125.json` (`oracle/ordinal125.R`, copies of the experiments) and
`test/fixtures/guide03.json` (`oracle/guide03.R`).

## clm

1. **Model** (log 0.1): P(Y_i ≤ j) = F(η_ij), η_ij = (θ_ij − x_iᵀβ − o_i) / exp(z_iᵀζ + o_si), θ_ij = Σ_c N_ic
   (Jα_c)_j: thresholds linear in α through the structure's Jacobian J (`tJac`, rows thresholds), one set α_c per
   column of the nominal model matrix N (intercept first; no nominal part: N = [1]). The nominal effects are
   **added** (log 1.3). Links logit, probit, cloglog (1 − exp(−eᵗ)), loglog (exp(−e⁻ᵗ)), cauchit.
2. **Coefficients** c(alpha, beta, zeta), alpha in nominal-major order: `1|2.(Intercept)` … `4|5.(Intercept)`,
   `1|2.contactyes` …; structured: `threshold.1`, `spacing`; `central(.1/.2)`, `spacing.k` (log 1.2 gives the
   Jacobians for odd and even numbers of thresholds); zeta named by the scale columns (names may repeat; confint
   names them `sca.<name>`).
3. **Aliasing**: N among its own columns, X against N (a variable in both formula and nominal: the location
   coefficient NaN), S against the constant; pivoting by modified Gram-Schmidt with R's tolerance 1e−7.
4. **Categories**: the levels with positive weight, in the factor's order; others dropped silently (log 2.6). Two
   categories: flexible only (= glm's binomial with the threshold −intercept); the structured ones are errors with
   R's messages. A formula without an intercept: the warning "an intercept is needed and assumed in 'formula'" and
   the full dummy coding with the last column aliased (log 2.7). A numeric response: "response in 'formula' needs to
   be a factor". `start` = c(alpha, beta, zeta) of the free coefficients; a wrong length: "length of start is k should
   equal p".
5. **Fit**: Newton-Raphson on the natural parameters with exact gradient and Hessian, step halving and the
   regularisation H + (1 + |λ_min|) I (vignette appendix A). Scale models and cauchit start from the fit without the
   scale part (probit for cauchit), as R.
6. **Convergence codes** (vignette 3.4): 0, 1 (the Hessian singular: λ_min ≤ √ε λ_max, Choice 7), −1 (the iteration
   failed), −2 (a negative eigenvalue), −3 (a row of Θ not increasing: the fit is invalid, a warning). `condH` =
   λ_max / λ_min in R's parameters.
7. **Θ**: one row per combination of the nominal factors' levels (expand.grid order: the first factor fastest),
   numeric nominal variables at 0 (log 4.2). `alphaMat` (R's `alpha.mat`) one row per nominal column.
8. **predict** (log 1.6, 2.2-2.4): types prob, class, cum.prob (cprob1 = P(Y ≤ j), cprob2 = P(Y ≤ j − 1)),
   linear.predictor (eta1, eta2); without newdata the fitted rows' observed categories (vectors); newdata without
   the response: rows × categories; standard errors by the delta method; prob intervals on the logit scale.
9. **anova** (log 1.7, 2.1): one fit: the Type I, II, III Wald χ² tables of the location terms, with the hypothesis
   matrices of lmerTest's SAS definitions (`src/models/lmerHypotheses.ts`) on the location design with its intercept,
   the intercept column then dropped (agreement to 1e−9 on balanced, unbalanced, contr.sum and covariate-interaction
   designs); several fits (clm or clmm): LR tests sorted by the number of parameters, columns no.par, AIC, logLik,
   LR.stat, df, Pr(>Chisq) (df 0: p NaN).
10. **confint**: profile for beta and zeta (`sca.` names), Wald for all; columns "2.5 %", "97.5 %".
11. **nominal_test** moves each location term to nominal and copies each scale term; **scale_test** adds each location
    term to scale; columns Df, logLik, AIC, LRT, Pr(>Chi); the `<none>` row first.

## clmm

12. **Laplace** (log 4.3): logLik ≈ h(û) − ½ log det(ΛᵀZᵀWZΛ + I), h(u) = Σ_i w_i log P_i(θ − x_iβ − (ZΛu)_i) −
    ½uᵀu (no 2π terms), W_i = −w_i ∂² log P_i/∂t²; agreement with R's objective at given parameters to 2e−12.
    **Adaptive Gauss-Hermite** (one scalar term): per group (1/√D) Σ_k w_k exp(ℓ_g(u_k) − u_k²/2 + z_k²/2), u_k = û +
    z_k/√D, standard-normal rule; agreement to 1e−12 for 2, 3, 5, 7, 20 points.
13. **Weights** multiply each row's log P inside the integral (weights of 2 = the doubled data, log 6).
14. **Parameters**: c(alpha, beta, tau); tau = log sd for one scalar term, else per term the diagonal of Λ then the
    entries below it (log 3.2); vcov rows `ST1` …, a variance at its bound 0 left out (log 3.2). The terms in lme4's
    order. ranef on the scale of b (sd·û), condVar the conditional variances (diagonal of Λ H⁻¹ Λᵀ).
15. **No predict in R** (log 3.3): rStats.js's `clmmPredict` gives the population (random effects 0) or conditional
    probabilities (Choice 12).

## emmeans on clm, clmm, polr (log 7)

16. **Grid**: the variables of all three formulas; df Inf (asymp.LCL/UCL, z.ratio).
17. **latent** (default): linear: xβ + o − mean_j θ_j (the nominal design at its grid average); with a scale model,
    (xβ + o − mean_j θ_j) / exp(the grid average of zᵀζ) by the delta method (candidate B of log 7, agreement 1e−8).
    `rescale = c(a, b)`: a + b × latent.
18. **linear.predictor**: the pseudo-factor `cut` (the flexible threshold names, varying slowest); θ_j − xβ − o, the
    link as the transformation (note "Results are given on the logit (not the response) scale.").
19. **cum.prob, exc.prob, prob, mean.class**: implied regrid (values and delta-method covariance); `prob`'s
    pseudo-factor is named as the response and varies fastest; mean.class = J − Σ_j F_j.
20. **scale**: the grid of the scale variables only, zᵀζ with the log transformation.
21. `at = { cut: ["3|4"] }` restricts the pseudo-factor; a single-level pseudo-factor is not listed as averaged over.
22. polr: coefficients c(beta, zeta) as R's vcov; clmm: the fixed part (alpha, beta) of the covariance.

## Choices (R not imitated, or decided for rStats.js)

All fifteen confirmed by the user one by one (2026-11-29): each as recommended (10 changed to R's rule before).

1. **The outer thresholds are ±∞** (R: ±1e5; with cauchit R's outer probabilities are off by atan(1e−5)/π = 3.2e−6
   and its fit by 5e−5, log 1.12). linear.predictor gives ±Infinity at the outer categories (R: ±1e5 − xβ) with SE 0.
2. **Iterated to the optimum** (Newton steps below 1e−10 relative; R stops at |g| < 1e−6), on columns scaled by powers
   of 2 and centred when the structure has a common shift, weights scaled by a power of 2 (clm only).
3. **predict with the response in newdata** gives the documented probabilities of the given categories (R 4.6.2
   fails with "non-conformable arguments").
4. **cum.prob intervals on the logit scale** as prob's (R's are symmetric on the probability scale and leave [0, 1]).
5. **Profile limits are exact roots** of the signed root of the LR statistic (R interpolates a spline, 1e−5 off);
   `parm` is honoured (R ignores it with a warning); a profile that never reaches the limit gives ±Infinity.
6. **nominal_test refits with the fit's options** (R's refits fail when clm had a custom control, log 4.1).
7. **The singularity test is relative** (λ_min ≤ √ε λ_max; R's tolerance √ε is absolute, so that weights of 1e−6
   would make R call any fit singular); a singular fit has NaN standard errors.
8. **Flexible links** (Aranda-Ordaz, log-gamma) and `convergence()`, `slice()` are left out (the user's scope).
9. **clmm's inner Newton to |g| < 1e−13** (R's gradTol 1e−4), the outer optimisation L-BFGS-B then Newton steps on a
   numerical Hessian, the covariance from a Richardson-extrapolated numerical Hessian at the optimum (R's standard
   errors move by 1 % with its tolerance, log 3.1).
10. **clmm's non-adaptive quadrature** (nAGQ < −1) is R's rule (log "The non-adaptive quadrature, R's rule"): the
    exp(−x²) rule's nodes x_k unscaled (b = sd·x_k) with the weights w_k e^{x_k²} φ(x_k), agreeing with R to 3e−14;
    decided by the user (2026-11-29). (First rStats.js used the standard-normal rule, b = sd·z_k: the same limit,
    other values at few points.)
11. **clmm's weights are not rescaled** (the approximation is not linear in them, log 6).
12. **clmmPredict** exists (R has no predict method for clmm): `conditional: false` (default) the population
    probabilities, `true` with the conditional modes (unknown levels 0).
13. **Aliasing about the mean** (log edge 2): a location column whose spread is small against its mean (x + 1e8) is
    not aliased (the tolerance relative to its norm about the mean when the constant is in the span; R's QR drops it).
    clmm keeps lme4's rank check (as R).
14. **Non-estimable grid rows** (log 9): emmeans rows not orthogonal to the null basis of the location design are NA,
    as R; columns aliased by the nominal part are estimable through it.
15. **The Wald tables on scaled columns** (log edge 3): the numeric variables divided by powers of 2, so that covariates
    of 1e±300 give the same tables (R's X'X overflows).
