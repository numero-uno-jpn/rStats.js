# Analysis guide 5: meta-analysis

English | [日本語](../ja/guide/05-meta-analysis.md)

A meta-analysis pools the results of several studies: what the effect is on average, how much it varies between
studies, what explains the variation, and whether the studies that were published give a biased picture. R answers
these with metafor (`escalc`, `rma`, `rma.mh`, `rma.peto`, `rma.glmm`, `rma.mv`, `robust`, `vcalc`, `ranktest`,
`regtest`) and emmeans; rStats.js has the same in `@numero-uno-jpn/rstats/tests`, `/emmeans` and `/plot`. The data are
metadat's `dat.bcg` (13 trials of the BCG vaccine against tuberculosis), `dat.konstantopoulos2011` (56 schools in 11
districts) and `dat.berkey1998` (5 trials of periodontal surgery with two outcomes each).

(Every number below is R 4.6.2's with metafor 5.2.1 and emmeans 2.0.4, and `test/guide05.test.ts` checks that
rStats.js gives it; the data are in `test/fixtures/guide05.json`.)

```js
import { escalc, rma, predictRma, rmaMh, rmaPeto, rmaGlmm, rmaMv, confintRmaMv, robustRma, vcalc, ranktest, regtest }
  from "@numero-uno-jpn/rstats/tests";
import { emmeans, emmprep, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { forestPlotData, labbePlotData, funnelPlotData } from "@numero-uno-jpn/rstats/plot";
```

## 1. Effect sizes and the random-effects model

| R | rStats.js |
| --- | --- |
| `e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `const e = escalc("RR", { ai: tpos, bi: tneg, ci: cpos, di: cneg })` |
| `f <- rma(yi, vi, data = e)` | `const f = rma(e)` |
| `predict(f, transf = exp)` | `predictRma(f)` (then `Math.exp`) |

```js
f.beta.rows[0][0];      // -0.71453 (log risk ratio), se 0.17978
f.tau2; f.I2;           // 0.31324, 92.221 % (REML)
f.QE; f.QEp;            // 152.23 on 12 df, p = 2.0e-26
// the pooled risk ratio 0.48942 (95 % CI 0.34407 to 0.69617), the prediction interval 0.15463 to 1.5490
```

The vaccine lowers the risk of tuberculosis by about half on average, but the trials disagree far more than chance
explains (I² 92 %): the prediction interval for a new trial runs from a strong protection to none.

## 2. Sparse tables: Mantel-Haenszel and Peto

When events are rare the study estimates are unstable, and the Mantel-Haenszel method pools the tables directly.

| R | rStats.js |
| --- | --- |
| `rma.mh(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `rmaMh({ measure: "RR", ai, bi, ci, di })` |
| `rma.mh(measure = "OR", ...)` | `rmaMh({ measure: "OR", ... })` |
| `rma.peto(ai = tpos, ...)` | `rmaPeto({ ai, bi, ci, di })` |

```js
const mo = rmaMh({ measure: "OR", ai, bi, ci, di });
Math.exp(mo.beta);  // 0.62287 (95 % CI 0.57477 to 0.67500); risk ratio 0.63527 (0.58813 to 0.68618)
mo.MH; mo.TA;       // Cochran-Mantel-Haenszel 135.69 (p = 2.3e-31), Tarone's heterogeneity test 171.76 on 12 df
rmaPeto(t).beta;    // Peto's odds ratio exp = 0.62223 (0.57457 to 0.67384), Q = 167.73
```

These are equal-effects estimates: with this much heterogeneity the random-effects model above is the better summary,
and the Mantel-Haenszel estimate is mostly a check. `labbePlotData(mo)` gives a L'Abbé plot (each trial's two arms
against each other) and `baujatPlotData(mo)` the trials that drive the heterogeneity.

## 3. The binomial-normal model

`rma.glmm` models the counts themselves (a logistic regression with a random treatment effect) instead of the
estimated log odds ratios, which is more exact when events are rare.

| R | rStats.js |
| --- | --- |
| `rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `rmaGlmm({ measure: "OR", ai, bi, ci, di })` |
| `rma.glmm(..., model = "CM.EL")` | `rmaGlmm({ ..., model: "CM.EL" })` |

```js
// fixed study effects (UM.FS): odds ratio 0.47473 (0.33651 to 0.66971), tau2 0.29489, LRT for heterogeneity 176.95
// conditional, exact likelihood (CM.EL): odds ratio 0.47057 (0.33063 to 0.66974), tau2 0.31163
```

R's glmer and nlminb stop near the maximum; rStats.js maximises to it, so its estimates agree with R's to about 1e−5
(see [the differences from R](../differences-from-r.md#design-choice-meta-analysis)).

## 4. Moderators and estimated marginal means

| R | rStats.js |
| --- | --- |
| `rma(yi, vi, mods = ~ ablat, data = e)` | `rma(e, { mods: "~ ablat", data })` |
| `emmeans(emmprep(rma(yi, vi, mods = ~ alloc, data = e)), ~ alloc, type = "response")` | `emmSummary(emmeans(emmprep(fa), "alloc"), { type: "response" })` |

```js
// ablat (absolute latitude): the log risk ratio falls by 0.029102 per degree (se 0.0071956), QM = 16.357, p = 5.2e-5;
// R2 = 75.624 % of the heterogeneity, tau2 0.076355 left
// by the method of allocation: alternate 0.59574, random 0.38069, systematic 0.65121 (risk ratios; for "random" 95 % CI
// 0.22547 to 0.64276)
```

`emmprep` makes an `rma` (or `rmaMv`, `rmaGlmm`) fit with a formula of moderators usable by emmeans; with an `escalc`
result of a ratio measure (or `emmprep(f, { measure: "RR" })`) `type: "response"` back-transforms to the ratio.

## 5. A three-level model

Several estimates from the same district (schools within districts) are not independent: a multilevel model gives each
level its variance.

| R | rStats.js |
| --- | --- |
| `m3 <- rma.mv(yi, vi, random = ~ 1 \| district/school, data = dat.konstantopoulos2011)` | `const m3 = rmaMv(yi, vi, { random: "~ 1 \| district/school", data })` |
| `confint(m3)` | `confintRmaMv(m3)` |
| `robust(m3, cluster = district)` | `robustRma(m3, district)` |

```js
m3.beta[0]; m3.se[0];   // 0.18471, 0.084556
m3.sigma2;              // districts 0.065062 (95 % CI 0.022233 to 0.20724), schools 0.032737 (0.016274 to 0.062825)
robustRma(m3, district).se[0]; // 0.084502 (cluster-robust, t on 10 df, p = 0.053707)
```

## 6. A multivariate model

Each periodontal trial measured two outcomes on the same patients, so their sampling errors are correlated. `vcalc`
builds the covariance matrix of the sampling errors (here with a correlation of 0.4 between the outcomes), and the
`~ outcome | trial` term with an unstructured matrix lets the true effects of the two outcomes correlate.

| R | rStats.js |
| --- | --- |
| `V <- vcalc(vi, cluster = trial, obs = outcome, rho = 0.4, data = dat.berkey1998)` | `const V = vcalc(vi, { cluster: trial, obs: outcome, rho: 0.4 }).V` |
| `rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome \| trial, struct = "UN", data = dat.berkey1998)` | `rmaMv(yi, V, { mods: "~ outcome - 1", random: "~ outcome \| trial", struct: "UN", data })` |

```js
mv.beta;   // attachment level -0.34144 (se 0.088010), probing depth 0.35497 (se 0.059548)
mv.tau2;   // 0.032705 and 0.012112, rho 0.58909
```

## 7. Publication bias

| R | rStats.js |
| --- | --- |
| `ranktest(f)` | `ranktest(f)` |
| `regtest(f)` | `regtest(f)` |
| `funnel(f)` | `funnelPlotData(f)` |

```js
ranktest(f);  // Kendall's tau 0.025641, p = 0.95236 (exact)
regtest(f);   // Egger's test z = -0.80333, p = 0.42178
```

Neither test points to asymmetry of the funnel plot here; with 13 trials they have little power, and the heterogeneity
(section 1) is the more important finding.

---

Previous: [4. Survival analysis](04-survival.md) · [Contents](README.md) · Next: [6. Post-hoc tests after rank tests, agreement and diagnostic accuracy](06-posthoc-agreement-diagnosis.md)
