# Review of b.diff (mixed models, survival, meta-analysis, other models, causal)

| id | file:line | finding | status | severity | age |
|---|---|---|---|---|---|
| B1 | causal/mediate.ts:240-252, 475-488 | `mediate(boot: true)` with `scale(M)` / `poly(M, 2)` (or `scale(C)`): each replicate's coefficients (its own centre/basis) are multiplied by rows built with the original fit's centre/basis; wrong intervals, p-values, sims, no warning | confirmed | high | new (these calls threw in 1.49.1) |
| B2 | causal/mediationProcedures.ts:471-472 | `moderatedMediation` monteCarlo: `checkTerms` looks for `T`, not the coded `TTRUE`; for a boolean (or "0"/"1") treatment an extra term `T:C` is silently left out, while the 0/1 number is refused | confirmed | high | new (boolean treatment threw) |
| B3 | causal/mediationProcedures.ts:520-528 | `checkTerms` matches the variable's name inside a factor level: treatment `T` and site level "Hospital T" gives a RangeError on a valid model | confirmed | medium | new |
| B4 | causal/moderation.ts:200 | `simSlopes`/`johnsonNeyman`: a string column whose name is a prefix of a call (`s` and `sqrt(Z)`) makes the call pass for a factor, held at 0 silently | confirmed | medium | wrong value older, hole in the new check |
| B5 | causal/moderation.ts:200 | `simSlopes`/`johnsonNeyman`: `as.factor(w)` interacting with the predictor is now an error, `factor(w)` is not | confirmed | medium | new |
| B6 | causal/moderation.ts:201 | the same for `scale(w)`: its mean is 0, so the old answer was right; now an error | confirmed | low | new |
| B7 | models/coxphResidualsMore.ts:167 | the out-of-range variance fix is only for non-robust fits: `coxphResiduals` `scaledsch` and unweighted `dfbetas` of a robust fit with a covariate near 1e200 are still finite and wrong | confirmed | low | older, fix incomplete |
| B8 | models/tobit.ts:179 | `survregPredict` se of a `tobit` fit: NaN for a response near 1e200, 0 near 1e-200 (fixed for `survreg` by yExponent, not here) | confirmed | low | older, fix incomplete |
| B9 | models/bradleyterry.ts:302-304 | `btm`: `contestCovariates` columns shorter than the contests drop contests silently (the players' and outcome's lengths are now checked) and dataUsage says all were used | confirmed | low | older |
| B10 | causal/mediationProcedures.ts:597-602 | `moderatedMediation`: a boolean moderator that is in no model is an error, the same moderator as 0/1 gives equal effects | confirmed | low | new |
| B11 | causal/mediationProcedures.ts `mediationMonteCarlo`, `sobelTest` | accept `Y ~ T*M` and logistic models with the product a*b, which `moderatedMediation` now refuses as wrong | confirmed (whether to refuse is a choice) | low | older |

Scripts: b/t13 (B1), t1 and t19 (B2), t1 and t21 (B10), t20 (B3, B11), t17 (B4, B7, B8), t18 and t19 (B5, B6), t9 (B9).

**B1.** `lm("M ~ X")`, outcome `Y ~ X + <term>`, `mediate(..., {boot: true, sims: 200})`, setSeed(3).
Term `M`: first replicate 0.68762, CI [0.21587, 1.02301]. Term `scale(M)`: 0.62026, CI [0.19255, 1.10192].
`M + I(M^2)`: 0.69220, CI [0.16883, 0.94447]. `poly(M, 2)`: 0.46978, CI [0.08659, 1.14659].
Point estimates agree within each pair. Old: error for scale/poly. Each pair spans the same column space, so every
refit has the same fitted function and with the same random numbers every replicate must be equal. The replicate must
use `formulaInfoOf(refit)`, not `p.fit`'s. The same for a covariate `scale(C)` with a logistic outcome
(replicate 0.17107 against 0.17063 for `C`).

**B2.** B = (A === 1). `M ~ A*W`, `Y ~ A + M + A:C`: new, RangeError "does not take the term 'A:C'". With B: new 0.0621,
no error. Mediator model `M ~ B*W + B:Z + Z`: 0.5134 becomes -0.3566 without a word. The doc says any other term with the treatment is refused.
Right: pass the coded names (t) to checkTerms.

**B3.** `M ~ T*W + site`, `Y ~ T + M + site`, site "Hospital R"/"Hospital T": old 0.27325, new RangeError "does not take the
term 'siteHospital T'". The level renamed "Hospital S": 0.27325. `site` does not involve T. Right: compare terms' variables, not the text of coefficient names.

**B4.** `Y ~ X*W + X*sqrt(Z)`, slope at W = 0: with a string column `s` in the data 2.8047 (old and new); without that column
the new RangeError "cannot hold 'sqrt(Z)'"; with q = sqrt(Z) as a column 3.6742, the right one (b_X + b_Xq mean(q)).
An unrelated column must not matter.

**B5, B6.** `Y ~ x*W + x*factor(w)`: [0.10679, 0.49050, 0.87422] old and new. `as.factor(w)`, the same model: the same numbers
in the old version, RangeError in the new one. `scale(w)`: old [0.90068, 0.96642, 1.03216]; the slope at the mean of
scale(w) = 0 is exactly that. New: RangeError.

**B7.** coxph with non-integer weights, covariate times u. `dfbetas`, weighted false, first value: u = 1: 0.05154; u = 1e200:
old NaN, new -0.00839; u = 1e-200: NaN. `scaledsch` times u: -0.31789 against 0.11559 (1e200) and NaN (1e-200), old = new. dfbetas
do not depend on the covariate's unit; scaledsch is in units of 1/u. Without robust the new values are right for dfbetas.

**B8.** `tobit("Y ~ X")` with Y times u, `survregPredict(newX [[1]], quantile .3, seFit)`: se/u 0.21938 at u = 1 and 1e100, NaN at
1e200, 0 at 1e-200 (old = new). The se scales with Y.

**B9.** 40 contests, contestCovariates columns of 30: fitted on 30 (dfResidual 24 against 34), dataUsage nUsed 40, no warning.

**B10.** `M ~ X`, `Y ~ X + M`, moderator WB: boolean, old 0.61414 at both values, new RangeError "no coefficient 'WBTRUE'".
The effects do not depend on WB, so equal values and index 0 are right, as the 0/1 number still gives.

**B11.** `Y ~ T*M`: 0.2026 (the effect at T = 0 only) where `mediate`'s average is 0.2962. Logistic outcome: 0.4506 (log odds) against 0.0798.

## Not faults, but changes to know
- `rma`: REML/ML that does not converge in 100 iterations is now an error (20 fits of 11994 random ones, 18 of them on effects in units of 100 or 0.01). In the ones looked at, the old value was often not the maximum
  (4349.8 against 5077.3); in some it was right (tau2 0, or to 7 digits). regtest on such data also stops.
- A frailty model now refuses `init` and `control` (they were ignored).

## Checked and right
- survfit: robust se with ctype 1 and 2 and time-varying weights against numerical derivatives of S and H (1e-11).
- coxme: offset (coefficient shifted exactly, null likelihood = coxph's); coxmeAnova with strata, missing rows, weights.
- coxph tt() robust = the plain fit when tt is the identity; frailty at theta 0 = coxph's se; constant columns.
- survreg: shift invariance with a bound of 0; robust prediction se = sqrt(x'Vx) for 3 distributions, strata, clusters; response 1e-120 to 1e200.
- survfitCoxph `init`; contrasts with newdata (coxph, survreg); clogit in other units; crr with an outlier.
- predictRma: se for shifted moderators, 8 settings. btm with 0-win and missing contests = those contests deleted.
- glmer simulate: variances under weights for 5 families; bootMer with weight 0; simulateLm/Glm.
- lmer profile limits at correlation +-1: deviance rise 3.8415 (3 data sets); calls in random-effects terms = the same column precomputed.
- tmerge text, cumevent; concordance; weighted deviance residuals; undefined/null options for about 35 functions, old = new.
- No difference in random data (25 sets): cuminc, crr, concordance, coxph (3 ties), survfitCoxph, survreg (5 distributions), clogit, rmst2.

## Not covered
Profile limits of glmer; semiparametric bootstrap; survSplit beyond the option checks; mauchlyTest, coeftest, sandwich, medpolish,
line, coxZph beyond option checks (nothing else changed); match beyond its options; comparison with R (not allowed here).
