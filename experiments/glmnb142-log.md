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

## 5. Probe 5 and the covering arrays (2026-12-10, session 72; not finished)

### 5.1 Probe 5: what R accepts as options (`glmnb142-probe5.R`, `.txt`)

Asked: which options and values R takes, to set the levels and the error levels of the covering arrays. The first
version was refused by the checker (`link = logit` refers to a function without calling it; written `"logit"`).
40 rows, y ~ NB(exp(1 + 0.5 x), 2), a factor g, weights 1 to 5.

- **Links of glm.nb**: `log`, `sqrt`, the string `"sqrt"` and `power(0.5)` fit (power(0.5) gives the sqrt fit to the
  last digit). `identity` on these data: "no valid set of coefficients has been found: please supply starting values".
  `"logit"`: "Value 2.1 out of range (0, 1)". `inverse` as a name: "object 'inverse' not found".
- **Offset**: `offset(lo)` in the formula fits; the argument `offset = lo` fails ("object 'lo' not found"). So in the
  arrays R's offset is always in the formula.
- **start**: of the right length, near or far (5, -3), the same fit; of length 1 an error ("length of 'start' should
  equal 2 and correspond to initial coefs for c("(Intercept)", "x")").
- **init.theta**: 0.5, 2 and 1e6 fit (theta 3.66949003447, ...357, ...514: the digits that depend on the start);
  -1 "0s in V(mu)", 0 and Inf "no valid set of coefficients ...", NA "NAs in V(mu)".
- **maxit** (glm.control): -1 and 0 "maximum number of iterations must be > 0"; 0.5 and 1 an error "object 'i' not
  found"; 2 and 3 a fit stopped early (theta 1.958 and 2.604 against 3.669, "alternation limit reached"); 200 as the
  default.
- **An aliased column (x2 = 2 x) under epsilon**: found (NA) at 1e-8, 1e-10, 1e-11 and 1e-12; at 1e-13 not found, 182
  alternations and theta 3.592 with "alternation limit reached"; at 1e-14 an error ("missing value where TRUE/FALSE
  needed"). Without an aliased column 1e-11 and 1e-14 give the same fit. So the arrays use
  `glm.control(epsilon = 1e-12, maxit = 500)` (the fixture glmnb142 uses 1e-14 and has no aliased column under it).
- **Missing values and small data**: a row with NA in y, x or the weights is dropped (a weight of 0 gives the same
  fit); a negative weight "negative weights not allowed"; a constant y, n = 1 and n = 2 "missing value where
  TRUE/FALSE needed"; n = 3 and n = 5 theta 819460 and 83199 with "iteration limit reached".
- **The family under glm**: `negative.binomial()` "'theta' must be specified"; theta -1 "0s in V(mu)", 0 and Inf "no
  valid set of coefficients ...", NA "NAs in V(mu)". Links by name: log, sqrt, identity (on these data with "step
  size truncated" and "did not converge") and inverse fit; logit "Value 2 out of range (0, 1)"; probit, cloglog and
  cauchit "missing value where TRUE/FALSE needed"; 1/mu^2 "no valid set of coefficients ...". **`power(lambda)` is
  taken**: -1 and 0 are the log link, 0.5 is "mu^0.5" (the sqrt fit), 1 the identity, 2 "no valid set ...".
  `summary(fit, dispersion = 1)` gives the z table.
- **theta.ml, theta.md, theta.mm**: `theta.ml(fit)` equals the data form; a weighted fit's weights are used. A
  missing value in y, mu or the weights is an error for all three ("missing value where TRUE/FALSE needed"); a weight
  of 0 is fine; **a negative weight is used without a word** (5.267 against 5.826). dfr: theta.md gives 1.4e114 at 0,
  2.1e126 at -1, 7.5e89 at 0.5 and 0 with "estimate truncated at zero" at 1000; theta.mm gives 0 with that warning
  at 0 and -1, 0.0164 at 0.5 and Inf at 1000. One observation: ml 180.6 with "iteration limit reached", md 0
  (truncated), mm Inf. **y and mu of different lengths: a value (0.980), no error.** y + 0.5: 6.085 with "iteration
  limit reached". A mean of 0: an error; a negative mean: 1.376 with SE NaN and "NaNs produced".
- **anova of negbin fits**: two and three fits; given out of order they are sorted by residual df; the same fit twice
  df 0, LR 0, p 1; one fit the sequential table with "tests made without re-estimating 'theta'"; with a glm "not all
  objects are of class "negbin""; **fits of 40 and 39 rows: a table, no error and no warning** (rStats.js: an error);
  fits of different links: a table.

### 5.2 rStats.js on the same questions (a throwaway script, not kept)

On 20 rows of its own (so not comparable with 5.1 in the numbers): logit "Value 1.1 out of range (0, 1)", probit,
cloglog and cauchit "cannot find valid starting values: please specify some", inverse and 1/mu^2 fit; initTheta at or
below 0, Infinity and NaN "'initTheta' must be positive and finite"; maxit -1, 0 and 0.5 "maximum number of iterations
must be > 0" (maxit 1 to 3: "alternation limit reached", theta within 1e-2 to 3e-7 of the maximum - the stopped fits
are not R's stopped fits); n = 1, n = 2 and a constant y the Poisson limit; glmNbAnova of the same fit twice df 0, p 1.
**A power link was refused**: `glmNb(..., { link: { power: 0.5 } })` threw "link "power" not available for poisson
family" (the first, Poisson fit) and `glm` with `negativeBinomial(2, { power: 0.5 })` "... for negative.binomial
family", although the types take it and R takes it (5.1). Changed (Choice 15, to confirm): the negative.binomial family takes
a power link as quasi does, and glmNb's first fit with a power link is the family's Poisson limit (theta = Infinity),
the same fit as the Poisson family's. After the change power -1 and 0 give the log fit, as R.
A miss: the script took the Poisson fit's means from a field that does not exist (`fitted`, the field is
`fittedValues`), so every call of thetaMl, thetaMd and thetaMm on data failed with "mu is missing" - what rStats.js
does with a missing value, a negative weight, different lengths and the ends of dfr is **not yet looked at**.

### 5.3 The covering arrays (`briefs/check-1.35.1/arrays/fuzz1351-regression-glmnb.json`, `fuzz1351-regression-glmnb.R`)

Written, checked by `scripts/r-experiment-check.mjs`, **not yet run in R**. The design is in the spec's comment.
What was found on the way:
- The doc comments named R's functions as "MASS's `glm.nb(...)`", which `test/helpers/docComments.ts` does not read as
  a sentence naming R's counterpart, so `scripts/fuzz-coverage.mjs` did not list the six functions at all (regression:
  85 functions before and after the ledger). Rewritten as "Equivalent to R's `MASS::glm.nb(...)`."; then 91, 6
  uncovered.
- `--write-factors` rewrites every area's file (the comments by hand lost, numbers reformatted, keys reordered): the
  eight other files were restored, and for regression.json and tests.json only the new lines were moved into the
  files as they were.
- A key with nested keys is not a factor (`link` has `link.power`): the link names are a factor of the arrays' own
  (`extra`), as glm's are.
- The first arrays were made without the extra factors (they must be listed in `factors` too): glm.nb 26 to 31 rows
  per seed. With them listed the generator stops: "no level of form avoids the forbidden combinations"
  (scripts/fuzz-array.mjs, the greedy row has no way back): `intercept` true or false needs the matrix form and
  `contrasts`, `levels`, a column name for the weights or the offset need the formula; when a row has one of each
  before `form` gets its level, none is left. To do: forbid those pairs directly in the spec. The arrays in the R
  file are still the first ones.

## 6. The covering arrays run, the triage, two fixes and probe 6 (2026-12-10, session 73)

### 6.1 The arrays and R

- The spec's `forbidden` got `intercept` (true, false) with `contrasts` given, `levels` given, `weights` and `offset`
  as column names (8 pairs): the arrays build (glm.nb 36 to 39 rows per seed, every tuple of every function covered).
- Two mistakes of the experiment, found by R: `glm.control(maxit = 0)` was evaluated outside `run()` (R's error of the
  error levels of maxit stopped the whole run: now made inside); `do.call(glm.nb, a)` with the value of `power(0)`:
  glm.nb takes `substitute(link)`, and a link-glm object deparses to many lines ("the condition has length > 1", 57
  cases): now the call `power(lambda)`. 817 cases, about 5 minutes (amd64 under emulation).

### 6.2 The triage (test/fuzz1351-regression-glmnb.test.ts)

398 differences at first, 0 unexplained at the end. Every known difference is checked on the criterion itself where
one exists, not on R's word: theta.ml by the log-likelihood, theta.md by |deviance - dfr|, theta.mm by |Pearson - dfr|
(on R's own problem: a fit's weights 1), glm.nb by 2 log-likelihood (at R's theta and fitted means, from accurate
densities, where R's own twologlik has lost its digits), the family with theta known by the deviance, and the table of
x in units of 1e+-300 by the same fit with x scaled to about 1 by a power of 2. The kinds (NEW-nb-1 to 12, to become
D1406 and on):
- no overdispersion: R's theta.ml steps to a negative or NaN theta ("missing value where TRUE/FALSE needed"), or
  stops at 1e7 to 1e17 where R's deviance and twologlik lose their digits (2 log-likelihood -512, 0, 24, 3648);
- 1e+-300: R's sums overflow or underflow in theta.*; R's summary loses the standard error of x (Inf or 0); R's first
  step has non-finite coefficients and R stops with an internal error ("object of type 'closure' is not subsettable",
  "NA/NaN/Inf in 'x'", "names() applied to a non-vector");
- theta.* of a weighted fit: R uses weights 1 (Choice 16: rStats.js keeps the prior weights);
- R's theta.* stopping elsewhere (iteration limit, the far end, theta.md's 0 at no root);
- theta.md of a fit with dfr = 0: rStats.js's error, R a value of its path;
- exact fits (a constant response; separation on 3 to 5 rows): rounding residue in both;
- D0104 separation, D0087 (halving, R not settling in maxit 200), D1013 (R's refit has no valid first step);
- responses between 0 and 1: R's deviance (NEW-nb-11, the owner's decision of session 72);
- the rank tolerance (NEW-nb-12): R's QR tolerance follows epsilon (1e-15 at the experiment's 1e-12); rStats.js keeps
  1e-11 and aliases x = 1e8 + x in units of 1e-300 under a weight of 1e8 (probe 6, D: R's default control fails on that
  case with "missing value where TRUE/FALSE needed", epsilon 1e-10 keeps x);
- the theta = Inf family (R: no valid first step; rStats.js: the Poisson family);
- R not returning within 30 s.
One case where rStats.js is worse and was not changed: negative.binomial #545 (5 rows of a constant response, a weight
of 1e8, x near 1e-300, an offset): after a halved step glm reports convergence at a deviance 3e-4 (relative) above R's
unconverged one. glm's halving, not glmNb's: a candidate outside this version (HANDOFF).

### 6.3 Two bugs of glmNb, fixed

1. **A false root near 1e162** (#66): with initTheta given, mlLocal climbed the score beyond 1000 max(y, mu), where its
   value, about -S/(2 theta^2), is below the rounding of its terms, and took a sign change of the rounding for a root:
   theta 3.74e162, "converged", no warning, where the likelihood rises to the Poisson limit (S <= 0). Now mlLocal
   decides by S beyond that point (`scoreTail`, shared with thetaMaxima): theta = Infinity with the warning.
2. **A refit that fails from the previous linear predictors** (#632, anova of y ~ x + g on separated data, x near
   1e-298): "inner loop 1; cannot correct step size" thrown out of glmNb, where R returns theta 2.4947 ("alternation
   limit reached"). Now that refit starts again from the family's start: theta 2.4947341686 (R 2.4947341611).
Both in test/glmnb142edge.test.ts. The 7 files of glmNb's tests (260) pass after each.

### 6.4 The outside reader's second answer and probe 6

`glmnb142-chatgpt-request2.md`, `-answer2.md`, `glmnb142-probe6.R` / `.txt`. The reader's account (formulas in words)
reproduces R's iterates to 1e-14: theta.* of a fit use weights 1 (glm.nb's own theta uses the prior weights, so
theta.ml of a glm.nb fit differs from its theta); theta.md with no root goes up to 1e12 and then flips in its rounding
to 0; theta.ml jumps past the inner maximum (a negative step truncated, then the basin of the Poisson limit, growing
by 1.5 a step). New: `theta.ml(fit, limit = 1)` fails with "object 'i' not found". Candidates of reports to MASS (the
user sends them, after the reader's check of duplicates): C, A, B, the limit = 1 error.

### 6.5 The audit of invariance (test/helpers/metamorphic.ts)

`FUZZ_FROM_EXPERIMENTS=1 FUZZ_METAMORPHIC=... vitest run test/fuzz1351-regression-glmnb.test.ts` (7 s): 22 findings, none
silent. 21 at counts times 2^600: the error "counts above 1e153" (Choice 14); 1 at counts times 2^-600 (responses near
1e-180, no longer counts) with "alternation limit reached" and the warning of separation. The audit scales the whole
data (y, the weights and the offset with x), under which a count model has no rule: the covariances that matter (x
scaled or moved) are the arrays' axes (scaleTiny, scaleHuge, pow2, 1e8 + x; the z statistics checked by rescaling x)
and session 71's edge1.

### 6.6 Probe 7: svyglm and geeglm with the family (`glmnb142-probe7.R`, `.txt`)

R's svyglm takes `negative.binomial(2)` (the coefficients those of the weighted glm, its family "Negative
Binomial(2)"); geepack's geeglm refuses it ("variance invalid.", also with the independence structure). rStats.js
refuses both (`src/models/svyglm.ts`, `src/models/gee.ts`): geeglm as R, svyglm a difference (to the database; whether
to support it is the owner's question).

### 6.7 The outside reader's third answer and probe 8 (2026-12-11)

`glmnb142-chatgpt-request3.md`, `-answer3.md`, `glmnb142-probe8.R` / `.txt`: MASS's negative binomial deviance takes
y log(max(1, y)/mu); at mu = y the unit deviance is 0.693 for y = 0.5, 0.644 for 0.2, 0.190 for 0.9 and 0 from y = 1;
a saturated glm of six non-integer responses has deviance 2.030 (its fitted values equal y to 1.8e-15); the family does
not warn on non-integers (glm.nb's "non-integer x" comes from its Poisson start), `dnbinom(0.5)` warns and gives 0. No
earlier report found. R075 drafted with R's transcript (experiments/repro/R075.R); D1409's verdict basis updated.
