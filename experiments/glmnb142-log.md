# 1.42.0 (negative binomial regression): the log of the experiments

The reference: MASS 7.3.66 (GPL) on R 4.6.2, x86_64 (`rstats-oracle-amd64:4.6.2`). Only public functions are called
(black box); MASS's and R's sources are not read. Every script passes `scripts/r-experiment-check.mjs` before it runs.
In order, with the misses.

## 1. Probe 1: what the functions return (2026-12-10)

`glmnb142-probe1.R` / `.txt` (quine: Days ~ Sex + Age, and small vectors written by hand).

- **The family under `glm`** (`negative.binomial(2)`): deviance `2 sum(y log(y/mu) - (y+th) log((y+th)/(mu+th)))`, aic
  `-2 sum(dnbinom(y, th, mu = mu, log = TRUE)) + 2 p` (both reproduced in R arithmetic to the last digits). `summary`
  **estimates the dispersion** (1.6508 = Pearson/df; "t value"). Links sqrt, identity and inverse are accepted.
- **theta.ml** returns the number with an attribute `SE`; the score `sum(digamma(y+t) - digamma(t) + log t + 1 -
  log(t+mu) - (y+t)/(mu+t))` at it is 3.9e-8 (default `eps`), -1e-15 with `eps = 1e-14`. The `SE` is 0.14103271, the
  inverse root of the observed information at the returned theta 0.14103688: R's is taken one Newton step earlier
  (relative 3e-5). **theta.md** solves deviance(theta) = dfr (residual -2e-11), **theta.mm** Pearson(theta) = dfr
  (-1e-7); neither has an `SE`. All three accept a fitted glm in place of (y, mu, dfr). Weights multiply the terms.
- **glm.nb**: class `negbin, glm, lm`; fields theta, SE.theta, twologlik, th.warn besides glm's. With the default
  control it stops about 1e-7 (coefficients) and 2e-8 (theta) from the point `glm.control(epsilon = 1e-14, maxit = 200)`
  reaches, and `init.theta = 5` moves the same digits. `summary`: **dispersion 1**, z tests. `logLik` has df p + 1,
  `AIC` = -2ll + 2(p+1) = the fit's `aic`; **`extractAIC` has edf p** (theta not counted): 1117.81 against 1119.81.
- **anova** of several fits: likelihood ratios of the refitted models (differences of `twologlik`), ordered by the
  residual df; two models of the same df give df 0 and p 0 (probe 2). Of one fit: the sequential table with theta
  held, and the warning "tests made without re-estimating 'theta'".
- **confint** profiles (theta held); it differs from confint of the glm with theta fixed only through that fit's
  estimated dispersion (0.9964).
- **drop1 / add1**: theta held (the deviance differences and the AIC of the glm with the same theta).
- **emmeans** (df Inf, log link), **predict** (residual.scale 1), **residuals**, **vcovHC / sandwich**, **coeftest**,
  **influence.measures**, **simulate** all work on the fit.
- Edge cases: underdispersed y: theta 440692, SE 3e7, "iteration limit reached", converged TRUE. A response with many
  zeros (yz): theta 344446, SE NaN (see probe 2: not the maximum). All zeros: an error "missing value where TRUE/FALSE
  needed". Non-integer y: warnings "non-integer x = 1.500000", a fit. Negative y: the Poisson family's error. Weights
  (with zeros): nobs and the residual df without the rows of weight 0. Offsets, the sqrt and identity links, x times
  1e150 and 1e-150, x + 1e8, y times 1e6 and an aliased column: fits. y times 1e12: theta 4e15, SE NaN, "alternation
  limit reached". n = 3: theta 3.6e6 with the limits' warnings.

## 2. Probe 2: follow-ups (2026-12-10)

`glmnb142-probe2.R` / `.txt`.

- **Influence**: on the negbin fit, the glm with theta fixed and a Poisson fit alike, `influence()` carries the
  deviance and Pearson residuals, and rstandard, rstudent, cooks.distance, dffits, covratio and dfbeta are glm's
  with the dispersion 1 for the negbin fit (the fixed-theta glm differs by its dispersion 0.9964 only). Miss: in this
  session `rstandard(fit)` without a type returned the Pearson form for all three fits, the Poisson one too (car was
  attached); not followed up, since the fixtures name the type.
- **Where glm.nb reported a huge theta**: for yz (many zeros) the profile of 2 log-likelihood in theta has its maximum
  near 0.11 (-52.17), far above the reported 344446 (-180.21 = the Poisson fit). With `init.theta = 0.1` or `1`
  glm.nb finds 0.112866 (SE 0.0631). The default start (theta.ml at the Poisson fit: "iteration limit reached", NaN)
  fails. **R's result is not the maximum.** For the underdispersed yu the profile increases to the Poisson limit
  (-34.8302 at 1e7 to 1e9, the Poisson fit -34.8302; noise at 1e12), and sum((y-mu)^2 - y) at the Poisson fit is
  negative (-27.0; for yz +854). There theta.ml gives 1005 (limit 10) or 2.3e8 (limit 100), **theta.md 0** with
  "estimate truncated at zero" and **theta.mm Inf**. n = 3 also increases to the limit.
- **step**: the candidates' table holds theta (AIC by `extractAIC`); the model chosen is refitted by glm.nb (theta
  1.2749 to 1.2720), and the path's AIC is the refit's `extractAIC` up to the loose stopping (2e-9).
- **car's Anova** type II: likelihood ratios with **the full model's theta held** in every submodel (reproduced with
  glm and that theta to the last digits), dispersion 1; the F test divides by Pearson/df.
- `anova(m2, m)` in the other order gives the same table; fits with different links are compared as well.

## 3. Probe 3: the outside reader's account checked (2026-12-10)

The user sent `glmnb142-chatgpt-request.md` to ChatGPT (it read MASS 7.3-66); the answer and its check are in
`glmnb142-chatgpt-answer.md`, the run in `glmnb142-probe3.R` / `.txt`. The first two runs stopped (a step to a negative
theta gave NaN in my Newton iteration; `etastart = fit$...` is evaluated in the data), the third ran.

- theta.ml's iteration (start, Newton step, |step| <= eps = 1.22e-4, limit - 1 steps, SE before the last step, n in the
  start only) reproduces R bit for bit; a negative theta is continued from its absolute value (found by the run).
- The open point of session 70 is decided: at counts times 1e6 glm.nb's theta is theta.ml's default at its own means
  exactly, 3.56e-8 (one Newton step) short of the root, which `theta.ml(eps = 1e-14)` and rStats.js agree on to 6e-11.
  glm.nb's `control` does not tighten theta.ml's `eps`.
- R's twologlik is the lgamma formula, exact to the last digit against R; for counts near 1e7 it is 1.6e-6 from the sum
  of log dnbinom (rounding of lgamma of large arguments). rStats.js uses the density.
- Many zeros: the start 0.245 lies beyond the root 0.108; the first step lands at -0.352, is taken as 0.352, and the
  iteration then runs away (36.9, 59.5, ..., 776.2).
- Miss: glm.nb's alternation written from the account did not match R's default result in the last digits; left.
