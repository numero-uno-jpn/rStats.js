# Analysis guide 13: counts, overdispersion and negative binomial regression

English | [日本語](../ja/guide/13-counts-negative-binomial.md)

Counts (days absent, episodes, lesions) are often more variable than a Poisson model allows: the variance grows faster
than the mean. A Poisson fit then has standard errors that are too small. The usual remedies are the quasi-Poisson
model, which scales the standard errors, and the negative binomial model, whose variance is mu + mu^2 / theta with the
shape theta estimated from the data. R fits the latter with MASS's `glm.nb`; rStats.js has it as `glmNb` in
`@numero-uno-jpn/rstats/regression`, and the functions on a glm fit take its result. The data are MASS's `quine`: the
days absent from school in a year of 146 children in Australia, by ethnic background (`Eth`: A aboriginal, N not),
sex, age group (`Age`: F0 to F3) and learner status (`Lrn`: AL average, SL slow).

(Every number below is R 4.6.2's with MASS 7.3.66 and emmeans 2.0.4, and `test/guide13.test.ts` checks that
rStats.js gives it; the data are in `test/fixtures/guide13.json`.)

```js
import { glm, glmSummary, glmConfint, glmResiduals, drop1 } from "@numero-uno-jpn/rstats";
import { glmNb, glmNbAnova, thetaMl, thetaMd, thetaMm } from "@numero-uno-jpn/rstats/regression";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
```

## 1. The Poisson model and its overdispersion

| R | rStats.js |
| --- | --- |
| `p <- glm(Days ~ Eth + Sex + Age + Lrn, poisson, quine)` | `const p = glm("Days ~ Eth + Sex + Age + Lrn", quine, { family: "poisson" })` |
| `deviance(p); df.residual(p)` | `p.deviance; p.dfResidual` |
| `sum(residuals(p, "pearson")^2)` | `glmResiduals(p, { type: "pearson" })`, squared and summed |

```js
p.deviance;                    // 1696.7 on p.dfResidual = 139 degrees of freedom
p.aic;                         // 2299.2
// the Pearson statistic: 1830.2, 13.2 times its degrees of freedom
```

Under a Poisson model the Pearson statistic is about its degrees of freedom; here it is 13 times larger. The counts
vary far more than the model says, and its standard errors are about sqrt(13.2) = 3.6 times too small.

## 2. Quasi-Poisson

| R | rStats.js |
| --- | --- |
| `qp <- glm(Days ~ Eth + Sex + Age + Lrn, quasipoisson, quine)` | `const qp = glm("Days ~ Eth + Sex + Age + Lrn", quine, { family: "quasipoisson" })` |
| `summary(qp)` | `glmSummary(qp)` |

```js
glmSummary(qp).dispersion;     // 13.167 (the Pearson statistic over its degrees of freedom)
// EthN: Estimate -0.53360, Std. Error 0.15198, t value -3.5111, Pr(>|t|) 0.00060220
```

The coefficients are the Poisson ones; the standard errors are multiplied by the square root of the dispersion, and
the tests use the t distribution. Quasi-Poisson has no likelihood, so it has no AIC and no likelihood-ratio tests.

## 3. The negative binomial model

| R | rStats.js |
| --- | --- |
| `nb <- glm.nb(Days ~ Eth + Sex + Age + Lrn, data = quine)` | `const nb = glmNb("Days ~ Eth + Sex + Age + Lrn", quine)` |
| `summary(nb)` | `glmSummary(nb)` (and `nb.theta`, `nb.seTheta`, `nb.twoLogLik`) |
| `exp(coef(nb)); exp(confint(nb))` | `nb.coefficients.map(Math.exp)`; `glmConfint(nb)`, exponentiated |

```js
nb.theta;                      // 1.2749 (nb.seTheta 0.16104)
nb.twoLogLik;                  // -1093.15 (2 x log-likelihood); nb.aic 1109.15, against the Poisson model's 2299.2
nb.coefficients;               // [2.8946, -0.56937, 0.082320, -0.44843, 0.088080, 0.35690, 0.29211]
// EthN: Estimate -0.56937, Std. Error 0.15333, z value -3.7133, Pr(>|z|) 0.00020458
// rate ratio of EthN: exp(-0.56937) = 0.56588, profile interval 0.41499 to 0.77039
```

theta is the shape of the gamma distribution of the children's own rates: the variance of the days is mu + mu^2 /
1.2749, so at a mean of 16 days the standard deviation is about 15 rather than the Poisson 4. The AIC falls by about
1190. Children of a non-aboriginal background are absent on 0.57 times as many days, other things equal. The dispersion
is held at 1 (theta carries the extra variation), so the summary has z tests, as R's.

`glmNb` goes to the maximum of the likelihood. R's `glm.nb` stops when theta's update is below about 1.2e-4, so R's theta
and coefficients are about 1e-7 from rStats.js's (the numbers above agree in the digits shown). Where the data show
no overdispersion the likelihood increases to the Poisson limit: `glmNb` returns the Poisson fit with `theta =
Infinity` and a warning (R returns wherever its iterations stop, or an error). Where the likelihood of theta has more
than one maximum `glmNb` returns the highest; R's iterations may stop at another (the
[differences from R](../differences-from-r.md), D1406 to D1419).

## 4. Tests of the terms

| R | rStats.js |
| --- | --- |
| `anova(glm.nb(Days ~ Eth + Sex + Age, quine), nb)` | `glmNbAnova(glmNb("Days ~ Eth + Sex + Age", quine), nb)` |
| `drop1(nb, test = "Chisq")` | `drop1(nb, quine, { test: "Chisq" })` |

```js
glmNbAnova(nb0, nb).rows[1];   // theta 1.2507 and 1.2749, LR stat. 2.5017 on 1 df, Pr(Chi) 0.11372
drop1(nb, quine, { test: "Chisq" });
// Eth: LRT 13.059 (1 df), p 0.00030190; Sex 0.25004, p 0.61705; Age 11.979 (3 df), p 0.0074547; Lrn 2.5250, p 0.11206
```

`glmNbAnova` compares nested fits, each with its own theta (R's `anova.negbin`). `drop1` and `add1`, like `step`,
hold theta at the full model's value, as R's do; `step` refits its chosen model with `glmNb`.

## 5. Rates and their ratios

| R | rStats.js |
| --- | --- |
| `emm <- emmeans(nb, ~ Eth)` | `const emm = emmeans(nb, "Eth")` |
| `summary(emm, type = "response")` | `emmSummary(emm, { type: "response" })` |
| `summary(pairs(emm), type = "response")` | `emmSummary(pairs(emm), { type: "response" })` |

```js
emmSummary(emm, { type: "response" }).data.response;  // A 21.779 (SE 2.4597, 17.454 to 27.175), N 12.324 (SE 1.3494, 9.9439 to 15.274)
emmSummary(pairs(emm), { type: "response" }).data.ratio;  // A / N 1.7672 (SE 0.27096, z 3.7133, p 0.00020458)
```

The marginal means are the expected days averaged over the other factors with equal weights, computed on the log
scale and back-transformed; their ratio is the inverse of the rate ratio of section 3.

## 6. theta on its own

`thetaMl`, `thetaMd` and `thetaMm` estimate theta for given means (MASS's `theta.ml`, `theta.md`, `theta.mm`): by
maximum likelihood, by the deviance equal to the residual degrees of freedom, and by the Pearson statistic equal to
them. At the Poisson fit's means:

| R | rStats.js |
| --- | --- |
| `theta.ml(quine$Days, fitted(p))` | `thetaMl(quine.Days, p.fittedValues)` |
| `theta.md(quine$Days, fitted(p), df.residual(p))` | `thetaMd(quine.Days, p.fittedValues, p.dfResidual)` |
| `theta.mm(quine$Days, fitted(p), df.residual(p))` | `thetaMm(quine.Days, p.fittedValues, p.dfResidual)` |

```js
thetaMl(quine.Days, p.fittedValues);   // theta 1.2663, se 0.15989
// thetaMd: 1.0017; thetaMm: 1.2475
```

Given a fitted glm in place of the data (`thetaMl(fit)`), rStats.js uses its prior weights; R's uses weights 1 there,
so for a weighted fit the two differ (D1407).
