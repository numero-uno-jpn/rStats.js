# Analysis guide 3: ordinal responses

English | [日本語](../ja/guide/03-ordinal-responses.md)

Ratings, grades and Likert items are ordered categories: "more bitter" is above "bitter", but the steps between them
need not be equal. A cumulative link model treats such a response as a continuous latent variable cut at unknown
thresholds; the proportional odds model is the logit version. R fits it with the ordinal package (`clm`, and `clmm`
with random effects) and summarises it with emmeans; rStats.js has the same in `@numero-uno-jpn/rstats/regression`,
`/mixed` and `/emmeans`. The data are ordinal's `wine`: the bitterness of wine rated by 9 judges on a scale of 1 to
5, for two temperatures (`cold`, `warm`) and two kinds of contact between the juice and the skins (`no`, `yes`), 72
ratings.

(Every number below is R 4.6.2's with ordinal 2026.7.26 and emmeans 2.0.4, and `test/guide03.test.ts` checks that
rStats.js gives it; the data are in `test/fixtures/guide03.json`.)

```js
import { clm, clmSummary, clmConfint, clmAnova, clmNominalTest, clmScaleTest, clmPredict } from "@numero-uno-jpn/rstats/regression";
import { clmm, clmmSummary } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { ordinalProbData } from "@numero-uno-jpn/rstats/plot";
```

The response's categories are its levels in order: give them with `levels` when the data are strings
(`{ rating: ["1", "2", "3", "4", "5"] }`); otherwise they are sorted as text.

## 1. The proportional odds model

| R | rStats.js |
| --- | --- |
| `fit <- clm(rating ~ temp + contact, data = wine)` | `const fit = clm("rating ~ temp + contact", wine, { levels })` |
| `summary(fit)` | `clmSummary(fit)` |
| `confint(fit)` | `clmConfint(fit)` |

```js
fit.alpha;                     // { "1|2": -1.3444, "2|3": 1.2508, "3|4": 3.4669, "4|5": 5.0064 } (the thresholds)
fit.beta;                      // { tempwarm: 2.5031, contactyes: 1.5278 }
clmSummary(fit).values[4];     // [2.5031, 0.52868, 4.7346, 2.1946e-6] (Estimate, Std. Error, z value, Pr(>|z|))
fit.logLik;                    // -86.492
clmConfint(fit).values;        // [[1.5097, 3.5952], [0.61579, 2.4924]] (profile likelihood)
```

The model is logit P(rating ≤ j) = θ_j − β_temp − β_contact: a positive coefficient moves the ratings up. Warm wine
has the odds of a rating above any category multiplied by exp(2.5031) = 12.22, and contact by exp(1.5278) = 4.608.
The thresholds θ_j are the cut points of the latent scale for cold wine without contact. The profile-likelihood
limits are rStats.js's exact roots; R interpolates a spline and is off by about 1e−5 (1.5097627 against 1.5097483).

## 2. Is the proportional odds assumption reasonable?

The model assumes that temp and contact shift all cumulative logits by the same amount. `clmNominalTest` frees each
term in turn (a separate effect per threshold, "nominal effects") and `clmScaleTest` lets each change the spread of the
latent variable; both report likelihood-ratio tests (R's `nominal_test`, `scale_test`):

```js
clmNominalTest(fit).values;    // temp: LRT 3.1750 on 3 df, p 0.36543; contact: LRT 0.56674, p 0.90400
clmScaleTest(fit).values;      // temp: LRT 0.10492 on 1 df, p 0.74600; contact: LRT 0.27330, p 0.60113
```

Nothing suggests a breach. The partial proportional odds model for contact, fitted directly, has one set of
thresholds per level:

```js
const nom = clm("rating ~ temp", wine, { levels, nominal: "~ contact" });
nom.Theta.values;              // no: [-1.3230, 1.2464, 3.5500, 4.6602]; yes: [-2.9381, -0.26512, 1.8753, 3.6096]
clmAnova(fit, nom).values[1];  // [9, 190.42, -86.209, 0.56674, 3, 0.90400] (no.par, AIC, logLik, LR.stat, df, p)
```

`clmAnova(fit)` alone gives the Type III (or `{ type: "I" }`, `"II"`) table of Wald χ² tests of the terms.

## 3. The probabilities of the categories

`clmPredict` gives the probability of each rating for new rows (with `seFit` and `interval`, standard errors and
intervals; `type: "cum.prob"`, `"class"`, `"linear.predictor"`):

```js
clmPredict(fit, { newdata: { temp: ["cold", "warm"], contact: ["no", "no"] } }).fit;
// cold, no contact: [0.20679, 0.57065, 0.19229, 0.023619, 0.0066504]
// warm, no contact: [0.020888, 0.20142, 0.50158, 0.20049, 0.075627]
```

emmeans summarises the model on several scales (`mode`): the latent variable (default), the probabilities of the
categories averaged over the other factors, the mean rating, or the probability of exceeding a threshold:

| R | rStats.js |
| --- | --- |
| `emmeans(fit, ~ rating \| temp, mode = "prob")` | `emmeans(fit, "rating", { by: "temp", mode: "prob" })` |
| `emmeans(fit, ~ temp, mode = "mean.class")` | `emmeans(fit, "temp", { mode: "mean.class" })` |
| `emmeans(fit, ~ temp, mode = "exc.prob", at = list(cut = "3\|4"))` | `emmeans(fit, "temp", { mode: "exc.prob", at: { cut: ["3\|4"] } })` |
| `pairs(emmeans(fit, ~ temp))` | `pairs(emmeans(fit, "temp"))` |

```js
emmSummary(emmeans(fit, "temp", { mode: "mean.class" })).data["mean.class"];   // [2.3618, 3.4784] (SE 0.12893, 0.14789)
emmSummary(emmeans(fit, "temp", { mode: "exc.prob", at: { cut: ["3|4"] } })).data["exc.prob"]; // [0.078009, 0.45675]
emmSummary(pairs(emmeans(fit, "temp"))).data;  // cold - warm: -2.5031, SE 0.52868, z -4.7346, p 2.1946e-6
```

Warm wine has a mean rating 1.12 higher; the probability of a rating of 4 or 5 is 7.8 % cold and 45.7 % warm
(averaged over contact). The latent-scale comparison is the coefficient itself. The results are asymptotic (df Inf).

**Plot data**: `ordinalProbData(fit, "temp")` gives the rows `{ x, category, prob, lower, upper }` for each level and
category (along a covariate, `n` points), ready for a bar or line chart; the bands are the intervals of
`clmPredict`.

## 4. Judges as random effects

The judges differ in how they use the scale. A random intercept per judge (R's `clmm`):

| R | rStats.js |
| --- | --- |
| `mm <- clmm(rating ~ temp + contact + (1 \| judge), data = wine)` | `const mm = clmm("rating ~ temp + contact + (1 \| judge)", wine, { levels })` |
| `summary(mm)` | `clmmSummary(mm)` |
| `anova(fit, mm)` | `clmAnova(fit, mm)` |

```js
mm.beta;                       // { tempwarm: 3.0630, contactyes: 1.8349 }
mm.stDev;                      // [1.1311] (the judges' standard deviation on the latent scale)
mm.logLik;                     // -81.565
clmAnova(fit, mm).values[1];   // LR.stat 9.853 on 1 df, p 0.0016955
emmSummary(emmeans(mm, "temp", { mode: "mean.class" })).data["mean.class"];   // [2.3396, 3.4799]
```

The effects are larger on the latent scale than without the judges (3.06 against 2.50): the scale is now that of a
single judge. The likelihood-ratio test of the judges' variance is conservative (the null is on the boundary).
`mm.ranef[0].values` are the judges' conditional modes (judge 1: 1.6962, judge 7: −1.9110). R's clmm stops its
optimiser near 1e−5; rStats.js continues to the optimum (its estimates differ from R's in the sixth digit, its
log-likelihood is a little higher) and computes the standard errors from an accurate Hessian (R's move by about 1 %
with its tolerance). R has no predict for clmm; `clmmPredict` gives the probabilities with the random effects at 0
or at their conditional modes.

## Where rStats.js differs

- The outer thresholds are ±∞; R uses ±1e5, which leaves the cauchit link's outer probabilities 3.2e−6 too small.
- clm's fit is iterated to the optimum, with covariates of any scale (1e±300) and large common values; predictions
  with the response in `newdata`, documented in R, fail there; cumulative-probability intervals are Wald
  limits on the probability scale as R's (they can leave [0, 1]), those of the probabilities are on the logit scale.
- [Differences from R](../differences-from-r.md#design-choice-regression) lists the rest.

---

Previous: [2. Models and estimated marginal means](02-models-and-means.md) · [Contents](README.md) · Next: [4. Survival analysis](04-survival.md)
