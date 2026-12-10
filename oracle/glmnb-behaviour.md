# Negative binomial regression: negative.binomial, theta.ml, theta.md, theta.mm and glm.nb (draft, 1.42.0)

What R (MASS 7.3.66, R 4.6.2) does, from experiments through public calls only (`experiments/glmnb142-log.md`), and
what rStats.js does. MASS's source is not read.

## Scope (decided 2026-12-10)

MASS's `glm.nb` with its summary, anova, logLik, AIC and confint; the family `negative.binomial(theta)` for `glm`;
`theta.ml`, `theta.md`, `theta.mm`; the existing functions on the fits (emmeans, drop1, add1, step, stepAIC, the
influence measures, sandwich and coeftest, car's Anova, format). Not lme4's `glmer.nb`.

## The model

y ~ NB(mu, theta), variance mu + mu^2/theta, log link by default (sqrt and identity as glm.nb documents; under `glm`
any named link, as for the other families). For a known theta it is a glm:

- unit deviance `2 w (y log(y/mu) - (y + theta) log((y + theta)/(mu + theta)))`, the first term 0 at y = 0;
- aic `-2 sum w log dnbinom(y; size = theta, mu) + 2 rank`;
- starting means y + 1/6 where y = 0 (to be confirmed by the first comparison), y >= 0 required.

`glm` with this family estimates the dispersion in its summary (t tests), as for Gamma. A `glm.nb` fit holds the
dispersion at 1 (z tests) in summary, predict, the influence measures, sandwich, emmeans and car's Anova.

## theta

- theta.ml: the root of the score `sum w (digamma(y+t) - digamma(t) + log t + 1 - log(t+mu) - (y+t)/(mu+t))`; its
  standard error the inverse root of the observed information.
- theta.md: the root of deviance(t) = dfr. theta.mm: the root of `sum w (y-mu)^2/(mu + mu^2/t)` = dfr.
- glm.nb alternates the glm for theta and theta.ml for mu until both stop moving; `twologlik` is twice the
  log-likelihood there, `aic = -twologlik + 2 (rank + 1)`.

## The other functions

- anova of several fits: likelihood ratios between consecutive fits ordered by residual df, each with its own theta.
  Of one fit: the sequential table of the glm with theta held, with R's warning.
- confint: profile likelihood with theta held, dispersion 1.
- extractAIC: edf = rank (theta not counted), unlike AIC and logLik (rank + 1). drop1 and add1 hold theta; step and
  stepAIC refit the chosen model by glm.nb.
- car's Anova: the full model's theta held in the submodels.

## Choices [to confirm]

1. **Names**: family name `"negative.binomial"` with `theta` in the family specification, and a helper
   `negativeBinomial(theta, link?)`; `thetaMl`, `thetaMd`, `thetaMm` (data or a fitted glm); `glmNb(formula, data,
   options)` and the matrix form as `glm`; `glmNbAnova(...fits)` for the likelihood ratios; the fit is a glm result
   with `theta`, `seTheta`, `twoLogLik`, so `glmSummary`, `glmAnova`, `glmConfint`, `glmPredict`, ... take it. In
   `/regression`.
2. **The optimum, not R's stopping point**: R's default stops about 1e-7 short and depends on `init.theta` in those
   digits. rStats.js iterates until the score vanishes to rounding; compared with R under a tight control (about 1e-9)
   and with R's default at about 1e-5.
3. **SE of theta at the estimate** (R's is one Newton step behind, relative 3e-5 at the default).
4. **Underdispersion**: the likelihood increases to the Poisson limit, and R returns wherever its iteration limit
   stops (1005, 440692, 2.3e8) with "iteration limit reached". rStats.js returns `theta = Infinity`, the Poisson fit's
   coefficients and log-likelihood, `seTheta = NaN` and a warning saying so. `thetaMl` likewise; `thetaMd` returns
   Infinity too (R: 0 with "estimate truncated at zero", the wrong end: theta to 0 is unbounded overdispersion);
   `thetaMm` Infinity as R.
5. **Where R's start fails** (many zeros: R reports theta 344446, the Poisson fit, while the maximum is at 0.113, 128
   higher in 2 log-likelihood): rStats.js returns the maximum. A difference, and a candidate for a report to MASS.
6. **All responses zero**: a clear error (R: "missing value where TRUE/FALSE needed").
7. **`extractAIC` without theta's parameter, `aic`/`logLik` with it**: as R (so step's AIC is 2 below the fit's `aic`).
8. **drop1/add1 with theta held, step refitting**; **anova of one fit with theta held and R's warning**: as R.
9. **Two fits of the same residual df in `glmNbAnova`**: df 0 and p 0, as R.
10. **simulate / rnegbin**: not in this version.
11. **Large counts** (y times 1e12, where R fails with NaN): fitted if the arithmetic allows, otherwise a clear error;
    non-integer y: R's warning and a fit; negative y: an error.

## Choices added by the review of the edge cases (session 71; made while the owner was away, to confirm)

12. **More than one local maximum of theta.** For given means the likelihood of theta can have an inner maximum
    beside the Poisson limit (S <= 0), or two inner maxima (S > 0): `experiments/glmnb142-log.md`, section 4.2.
    `thetaMl` finds every one (the score followed over a grid of log theta) and returns the one of the largest
    likelihood; R returns the one its Newton iteration reaches from its start, or runs to its iteration limit.
    `glmNb` follows the best inner maximum of the Poisson fit's means, searches again at the means it reaches, and
    returns the Poisson fit instead when that has the higher likelihood. (y = 0, 0, 0, 1, 2, 1, 6, 4, 47, 128 on
    x = -5..4: theta 6.254, as R; the code of session 70 returned the Poisson limit.)
13. **A maximum the Poisson fit's means do not show.** Where the score of theta is positive everywhere at the Poisson
    fit's means but the Pearson statistic exceeds the residual df, `glmNb` makes one more start at the moment
    estimate of theta and returns that fit when its likelihood is above the Poisson fit's (section 4.3: 9 of 5832
    random data, up to 4.8 higher in 2 log-likelihood). R's default start runs to the limit there ("iteration limit
    reached", theta 104 to 15337, or an error); with `init.theta` at the maximum R agrees.
14. **The ends of the doubles.** Counts above 1e153 under the family with a finite theta: a clear error (the variance
    mu + mu^2/theta overflows; the Poisson limit, theta = Infinity, fits them as the Poisson family does). An estimate
    of theta below 1e-300 (positive counts at means near 0; a `dfr` below what the statistic reaches): 0 with R's
    warning "estimate truncated at zero" from `thetaMl`, `thetaMd` and `thetaMm`, an error from `glmNb`.
