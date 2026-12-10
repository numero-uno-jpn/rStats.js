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

## 4. The review of the edge cases (2026-12-10, session 71)

The owner's question at the end of session 70 ("was the comprehensive debugging done?" - not yet). Every axis of the
list in HANDOFF, on the rStats.js side first (invariances, no R), then R where R can answer. Scripts, in order:
`glmnb142-edge1.ts` to `-edge5.ts` (bundled with esbuild and run under Node 24; their output is summarised here),
`glmnb142-probe4.R` / `.txt`, and the fixture of `oracle/glmnb142edge.R` (references in 300 to 2400 bits by Rmpfr, and
what MASS returns).

### 4.1 First pass, as the code stood after session 70 (edge1, edge2)

Held: a covariate times 1e-300 to 2^1000 (slope, theta, 2 log-likelihood and standard errors to 1e-15); a covariate
plus 1e4 and 1e8 (1e-11 and 1e-7 in the slope, the conditioning of the columns; plus 1e12 the column is aliased, as
glm's rank tolerance decides); rows of weight 0 equal to the rows left out; an offset of -700 to 1e4 (the intercept
moves by it, 1e-12); `initTheta` from 1e-300 to 1e300 (the same fit); `maxit` 1 to 3 (warnings); the errors of the
arguments; missing and infinite values; the matrix form equal to the formula; a saturated model, n = 1 and 2,
constant responses, a 0/1 response (the Poisson limit); levels of zeros only (a fit with glm's warning about
separation); theta of the family from 1e-300 to Infinity under `glm` (Infinity equals the Poisson fit to 1e-15); the
functions on a fit at the Poisson limit (summary, confint, anova, drop1, add1, step, extractAIC, predict, residuals,
emmeans, vcovHC, coeftest, format: the Poisson fit's values, `seTheta` NaN shown as NaN).

Found (each confirmed below and fixed):

1. **The score lost its digits for a response far below its mean** (`log1pmx(u)` with u = (y - mu)/(mu + theta) near
   -1: 1 + u is the small ratio (y + theta)/(mu + theta), whose digits u does not hold). With zeros beside means of
   1e12 the root of thetaMl was 8.6e-6 off (0.02588049919 for 0.02588072084), glmNb's theta for counts times 1e12 7e-5
   off; from mu > 2^53 theta the term was -Inf, no root was found, and the result was `theta = Infinity` with "no
   overdispersion" (counts times 1e15, one count of 1e15 among zeros). The agreement of 6e-11 with R at counts times
   1e6 (section 3) was this error still small.
2. **`twoLogLik` was computed as 2 rank - aic**: with weights times 1e-100 the log-likelihood (1e-97) vanished beside
   2 rank, and `twoLogLik` was 0.
3. **(y - mu)^2 and w mu^2 overflowed** in the sums that decide "no overdispersion" and the start (thetaMl with
   responses of 1e200, or weights of 1e300 with means of 1e10): `theta = Infinity` silently. thetaMm's statistic
   overflowed the same way.
4. **thetaMd and thetaMm with a `dfr` below what the statistic reaches at theta = 1e-300** returned Infinity with "no
   overdispersion" (the wrong end: theta to 0 is unbounded overdispersion). Now 0 with R's "estimate truncated at zero".
5. **The log density for a response that is not an integer** was the sum of lgamma terms as written: it loses the
   digits of a large theta (10 of them at 1e10). Now the density's own formula, which is continuous in y.
6. **Speed**: n = 1e5 took 5.2 s and n = 1e6 45 s. The digamma terms of the score depend on y alone and counts
   repeat, so they are summed over the distinct responses; Brent's method stops at 1e-9 and Newton steps finish: 2.0 s
   and 23 s (the Poisson glm alone is 0.56 s at n = 1e5; a factor with 300 levels on 3000 rows takes 3.9 s, glm's
   dense QR).
7. Counts above about 1e154 fail inside glm with "the matrix contains NaN or infinite values" (mu^2 of the working
   weights overflows): see 4.4.

### 4.2 Is the likelihood of theta unimodal? No (edge3, edge4)

The open point (b) of session 70. thetaMl took S = sum w ((y - mu)^2 - y) <= 0 as "the likelihood increases to the
Poisson limit" and otherwise the one root of the score. A random search over small data with means that differ
widely (edge3's generator cycled, since its product left the doubles; edge4 repeats it with mulberry32):

- For given means: of 300000 data, 270610 had S > 0 and one root, 27413 S <= 0 and no root, as assumed; but **1474
  with S <= 0 had an inner maximum** (the score positive, negative, positive again), for 1022 of them above the
  Poisson limit; and **124 with S > 0 had two inner maxima**. (13 more were S = 0 in its rounding.)
- At the means of a Poisson fit (y growing along x): 117 of 53653 with S <= 0 had the inner maximum, 81 of them above
  the limit; one of 5745 with S > 0 had two.
- An example of the size that occurs in practice: y = 0, 0, 0, 1, 2, 1, 6, 4, 47, 128 on x = -5..4. S = -58.9 at the
  Poisson fit; rStats.js returned the Poisson limit (2 log-likelihood -41.52), while theta = 6.254 has -40.65. **R
  returns 6.254** (probe 4, case i; also j and k).

So the search was rewritten: the score is followed over a grid of log(theta), 5 points per decade, between a lower
end below which it is positive (a bound from 1/theta of the digamma terms against the logarithms of the rest) and an
upper end of 1000 max(y, mu, 1), beyond which it has the sign of -S; every change from positive to negative is a
local maximum, refined by Brent's method and Newton steps; the Poisson limit is one more candidate when S <= 0; the
candidate of the largest log-likelihood (from the densities) is returned. glmNb follows the best inner maximum of
the first fit's means, searches again at the means it reaches, and at the end takes the higher of its fit and the
Poisson fit when the limit was a local maximum.

Checked against a brute-force search (edge5: the score on 100 points per decade from 1e-6 to 1e8, bisection, the
gain over the limit by sums): the same maximum in all 149816 random data for given means.

### 4.3 A maximum that the Poisson fit's means do not show (edge5, probe 4)

edge5 also compared glmNb with the best of the fits started from `initTheta` = 0.01 to 1000 and the Poisson fit: in
9 of 5832 data (cases a to h of probe 4) glmNb returned the Poisson limit although a start at a finite theta reached a
higher likelihood, by up to 4.8 in 2 log-likelihood (y = 3, 0, 0, 0, 3, 1, 2, 5, 16, 48, 149, 458: theta 1.380,
-78.87 against -83.70). At the Poisson fit's means the score of theta is positive everywhere; the maximum appears
only after the coefficients move (counts far above small means beside large counts that follow their means: S <= 0
from the large counts, while the Pearson statistic, which weighs by 1/mu, shows overdispersion).

**R does not find it either** (probe 4): its default start runs to theta 7823, 682, 15337, 1853, 203, 104, 3507 with
"iteration limit reached" and "alternation limit reached", the Poisson fit in effect (a tight control gives 1e9 to
2e10, an error in case b), and an error "NA/NaN/Inf in 'x'" in case h. With `init.theta` at the inner maximum R
reaches the values rStats.js finds from that start.

Decision (the owner away; the recommended reading of choices 2, 4 and 5, "the maximum, not R's stopping point"): when
no inner maximum shows at the Poisson fit's means and the Pearson statistic exceeds the residual df, glmNb makes one
more start at the moment estimate of theta (thetaMm's root), with a fresh fit and the search for every maximum at
its means, and returns it when its likelihood is above the Poisson fit's. A failure of that extra fit leaves the
Poisson limit. After this, glmNb equals the best of the starts in all 5832 data, and cases a to k give R's
`init.theta` results (2.2516, 2.9287, 563.39, 2.9206, 0.99702, 2.4059, 4.4909, 1.3802, 6.2545, 1.2801, 4.2011). The
alternations needed are many there (18 to 65).

### 4.4 The references and what R returns (oracle/glmnb142edge.R, test/fixtures/glmnb142edge.json)

Run on arm64 R (the emulated x86_64 R needed 15 times longer for Rmpfr; the first run was stopped after 20 minutes).
Misses on the way: the first references of thetaMd for counts of 1e100 and more were noise (300 bits cannot hold a
count of 1e300 beside a theta of 1e-12 in y + t: 1400 bits now); S as a double overflowed (its sign now); the fits
with weights failed inside my wrapper (`..3 used in an incorrect context`: the calls are passed as expressions now).

- **theta against the roots in 300 bits** (31 data: zeros beside means of 1e8 to 1e30, counts of 1e10 to 1e300,
  weights of 1e-300 and 1e300, roots placed at 5, 19.5, 20 - 1e-6, 20, 20 + 1e-6, 20.5 (the series of the score start
  at 20), 100, 1e4, 1e8, 1e12, 1e15, three roots, an inner maximum above and below the limit, S = 0, underdispersion,
  responses that are not integers): thetaMl, its standard error, thetaMd and thetaMm agree to 1e-15, except the roots
  at 1e4 and beyond (2.5e-13, 1.2e-9, 9e-7, 3.6e-3), which are as sensitive as that to the last digit of the data (S
  is 1e-4 to 1e-11 of the sum of its terms).
- R's theta.ml on the same data: 1e-9 to 1e-5 short of the root (its `eps`); for the zeros beside means of 1e16
  5e-6 off; one count of 1e6 among zeros at mean 1e5: 2.3e20 with "NaNs produced" (the root is 0.006626); an error
  for small counts beside means of 1e13; the inner maximum where the limit is higher (0.6516, 45.70). R's theta.md
  is 6e-3 off at means of 1e12 and wrong from 1e16 (0.00208 for 0.01167; 0.192 for 0.3195 at counts of 1e100).
- **The family against 2400 bits** (1440 points, y and mu from 1e-300 to 1e300, theta from 1e-300 to 1e300, and 165
  points near the mean). Found and fixed in the unit deviance: the term log(1 + u) - u with u = (y + theta)/mu - 1
  lost the digits of a response far below its mean (y = 3 at mu = 1e12: 1e-6 of the deviance; -Inf times 0 = NaN from
  mu = 1e17, which made thetaMd fail with "f.lower = f(lower) is NA"); at y = mu the result was a rounding error of
  either sign instead of 0 (near the mean a series is used now); mu/theta overflowed and underflowed at y = 0. After
  the fixes: 1e-12 everywhere (1e-13 near the mean), the log density 1e-12 (5e-11 for y = 1e-5, not an integer). Left:
  `dnbinom(1e100, size = 1e300, mu = 1e100, log = TRUE)` is -3.6e34 for -116.05 (the distribution's own function, not
  this family's formula; a candidate).
- **Fits.** R finds the inner maximum of the three `trend` data (6.2545, 1.2801, 4.2011), as rStats.js now. Few rows
  and one positive count: the same fits. A level of zeros: the same theta and likelihood (R stops the coefficient at
  -20.3, rStats.js at -32.4 with glm's warning about separation). One count of 1e6 among nine zeros: R 3.5e8 with
  "iteration limit reached" and NaN (9.7e21 under a tight control, twologlik 0); rStats.js 0.006626, the root. A
  saturated model: R 126795 with the limits' warnings; constant responses: R's error "missing value where TRUE/FALSE
  needed"; rStats.js the Poisson limit for both. Links: sqrt and identity as R; where the Poisson start has no valid
  coefficients both stop with the same error; `link = "inverse"` works in R as well. Weights times 1e100: as R; times
  1e-100 R stops at its first iteration (theta 0.983 for 1.129: glm's criterion |dev - devold| / (|dev| + 0.1)).
  z + 1e8: R's slope is 7e-6 off its own unshifted fit, rStats.js's 7.6e-8; z + 1e12: the column is aliased in both.
- **theta at its ends under glm**: 1e-8 and 1e-12 give R's coefficients and iteration counts (1e-12: one iteration,
  "converged", in both; rStats.js adds its warning). R's deviance there is 1e-8 and 1e-4 off (its formula cancels).
  theta = 1e100: R's aic is 12 = 2 rank (its log-likelihood is 0); rStats.js's is the Poisson fit's.
- **Large counts**: (Days + 1) times 1e150 under `glm`: R returns after one iteration with deviance 0; times 1e200 an
  error "NA/NaN/Inf in 'x'". rStats.js fits to 1e153 and stops beyond with a clear error (choice 14); Days times 1e15
  under glm.nb: R theta 2.2e18 with the limits' warnings, rStats.js a fit.
- **A response that is not an integer**: under `glm` R's family gives no warning (its aic is by gamma functions) and
  the same aic as rStats.js to 1e-15; the "non-integer x" warnings of glm.nb are those of its Poisson start (none
  with `init.theta`). rStats.js warned from the family: changed to R's (the Poisson start's warnings are kept).
  **R's deviance uses log(max(1, y)/mu)**: for 0 < y < 1 it is not the deviance (2 y log y too large, 0.693 for
  y = 0.5). rStats.js keeps the deviance; a difference for the database.

### 4.5 The other functions, and what is left

- edge6 (the ends of the doubles): an estimate of theta below 1e-300 (positive counts at means of 1e-300) was
  "Infinity, no overdispersion"; now 0 with "estimate truncated at zero". Weights of 1e300 overflowed the sums of
  thetaMd and thetaMm (the weights and dfr are divided by the largest weight now).
- edge7 (a fit of glmNb under the scale of a covariate): glmConfint, glmAnova, drop1, emmeans and glmPredict to 1e-12.
  Under the scale of the weights (times 1e-200 to 1e200) the standard errors, the deviances and glmNbAnova scale as
  they should, but **glmConfint returns NaN from weights times 1e-10 and 1e100** - for a Poisson `glm` just the same
  (the profile of a family with a fixed dispersion), so not this version's; a candidate.
- edge8: the lower end of the search (below it the score is positive) holds in 192823 random data over wide ranges.
- Not done in this pass: the covering arrays (the next item) and with them the metamorphic audit on glmNb; Linux;
  Node 22 on the new test file.
