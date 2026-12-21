# Analysis guide 11: splines, ANOVA tables, free1way and resistant methods

English | [日本語](../ja/guide/11-splines-anova-free1way.md)

R's own statistics that the other chapters leave out: the splines package (bases for models and interpolating splines), the
tables of a designed experiment (`model.tables`, `se.contrast`, also with error strata), R 4.6's `free1way` (rank tests
as models, with data and power for planning), Tukey's resistant methods (`medpolish`, `line`) and projection pursuit
regression (`ppr`). They are in `@numero-uno-jpn/rstats/smoothing`, `/regression`, `/tests` and `/descriptive`. The data
are R's `women`, `npk` and `cars`, the deaths table of `medpolish`'s help and the example of `free1way`'s help.

(Every number below is R 4.6.2's, and `test/guide11.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide11.json`.)

```js
import { lm, predict, aov, free1way, free1waySummary, free1wayConfint, rfree1way, powerFree1wayTest, wilcoxTest } from "@numero-uno-jpn/rstats/tests";
import { ns, interpSpline, backSpline, predictSpline, ppr } from "@numero-uno-jpn/rstats/smoothing";
import { modelTables, seContrast, replications, line } from "@numero-uno-jpn/rstats/regression";
import { medpolish } from "@numero-uno-jpn/rstats/descriptive";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. Splines

| R | rStats.js |
| --- | --- |
| `lm(weight ~ ns(height, df = 3), women)` | `lm("weight ~ ns(height, df = 3)", women)` |
| `attr(ns(height, df = 3), "knots")` | `ns(height, { df: 3 }).knots` |
| `isp <- interpSpline(height, weight)`; `predict(isp, x)` | `const isp = interpSpline(height, weight)`; `predictSpline(isp, x)` |
| `predict(backSpline(isp), w)` | `predictSpline(backSpline(isp), w)` |

```js
const fit = lm("weight ~ ns(height, df = 3)", women);  // a natural spline with 2 inner knots
ns(women.height, { df: 3 }).knots;           // 62.67, 67.33 (the terciles of height)
fit.sigma;                                   // 0.321 pounds
predict(fit, { height: [60.5, 75] }).fit;    // 121.64, 177.46 (linear beyond the data)
const isp = interpSpline(women.height, women.weight);
predictSpline(isp, [60.5, 66.25]).y;         // 121.52, 139.81: through every point
predictSpline(backSpline(isp), [120, 150]).y;  // 60, 69: the inverse, height for a weight
```

A natural spline is linear beyond its boundary knots, so the prediction at 75 inches extends the fitted curve in a
straight line. `interpSpline` passes through every point; `backSpline` inverts a monotone one. The bases work at any
scale of x (R's interpSpline fails at 1e8).

## 2. Tables of a designed experiment

| R | rStats.js |
| --- | --- |
| `model.tables(aov(yield ~ block + N * P * K, npk), "means", se = TRUE)` | `modelTables(fit, npk, { type: "means", se: true })` |
| `se.contrast(fit, list(N == "0", N == "1"))` | `seContrast(fit, [isN0, isN1])` |
| `model.tables(aov(yield ~ N * P * K + Error(block), npk), se = TRUE)` | `modelTables(fitE, npk, { se: true })` |
| `replications(~ . - yield, npk)` | `replications("~ block + N + P + K", npk)` |

```js
const fit = aov("yield ~ block + N * P * K", npk);
const mt = modelTables(fit, npk, { type: "means", se: true });
mt.tables.N.values;        // 52.07, 57.68 (N absent, present)
mt.tables["N:P"].values;   // 51.72, 59.22, 52.42, 56.15
mt.se.N; mt.se["N:P"];     // 1.604, 2.269: standard errors of differences of means
seContrast(fit, [npk.N.map((v) => v === "0"), npk.N.map((v) => v === "1")]);  // 1.604, the same contrast
const fitE = aov("yield ~ N * P * K + Error(block)", npk);
const me = modelTables(fitE, npk, { se: true });
me.se.N; me.se["N:P:K"];   // 1.134 (within blocks), 5.052 (N:P:K is confounded with blocks)
```

Nitrogen raises the yield by 5.6 pounds per plot. With the blocks as an error stratum, each effect takes its standard
error from the stratum it lives in: N:P:K is confounded with the blocks, so its effect is estimated between blocks with
a much larger error. `seContrast` gives the standard error of any contrast of the observations; with strata it uses the
last stratum the contrast reaches, as R does.

## 3. free1way: rank tests as models

| R | rStats.js |
| --- | --- |
| `set.seed(29); x <- rfree1way(15, delta = log(3), alloc_ratio = 2)` | `setSeed(29); const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 })` |
| `free1way(y ~ groups, data = x)` | `free1way(x.y, groups)` (groups: Control 1, B 2) |
| `summary(fw, test = "Permutation")` | `free1waySummary(fw, { test: "Permutation" })` |
| `power.free1way.test(15, delta = log(3), alloc_ratio = 2)` | `powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 })` |

```js
setSeed(29);
const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 });  // R's draws: 15 controls, 30 treated
const fw = free1way(x.y, x.groups.map((g) => (g === "Control" ? 1 : 2)));
fw.coefficients;                                   // 1.616: the log odds ratio (true log 3 = 1.10)
free1waySummary(fw, { test: "Permutation" }).test.pValue;  // 0.00868: the Wilcoxon test's p-value
free1wayConfint(fw, { test: "Wald" });             // 0.444 to 2.788
powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power;  // 0.488
powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 }).n;       // 43 per group for 80 %
```

free1way's model is a shift on a latent scale (the log odds for the logit link), so the Wilcoxon rank-sum test is its
permutation test (the same p-value, 0.00868), and the shift and its interval are its estimates; other links give the
van der Waerden, Savage and Lehmann tests. `rfree1way` draws from the model with R's random stream; the power comes
from the exact expected information (R approximates it by simulation and approaches it with many simulations).
`nbins` coarsens a long response into classes, `MPL_Jeffreys` penalises the likelihood.

## 4. Resistant methods

| R | rStats.js |
| --- | --- |
| `medpolish(deaths)` | `medpolish(deaths)` |
| `line(speed, dist)` | `line(speed, dist)` |

```js
const mp = medpolish([[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]]);
mp.overall; mp.row; mp.col;  // 8; 6, -1, 0, 2, -8; 0, -1, 0
line(cars.speed, cars.dist).coefficients;  // -29.33, 4.667 (least squares: -17.58, 3.932)
```

The median polish fits overall + row + column effects by medians, so one wild cell does not move them. Tukey's line
goes through the medians of the outer thirds of the data: steeper than the least-squares line for `cars`, where the
fastest cars stop farther than a straight line predicts.

## 5. Projection pursuit regression

| R | rStats.js |
| --- | --- |
| `ppr(x, y, nterms = 2, max.terms = 3)` | `ppr(x, y, { nterms: 2, maxTerms: 3 })` |

```js
// y = (a + b)^2 + 0.5 sin(3 (a - b)) at 80 points: two ridge functions in the directions (1, 1) and (1, -1)
const f = ppr(xx, yy, { nterms: 2, maxTerms: 3 });
f.alpha;   // the columns about (0.71, 0.71) and (0.71, -0.71), up to sign
f.gof;     // 0.035 (R: 0.0351)
```

ppr writes y as a sum of smooth functions of linear combinations of the predictors and finds the directions itself.
rStats.js builds Friedman's SMART with its own smoothers; R runs SMART's Fortran, whose result moves with the data's
order and ties, so the two agree only roughly (here to about 1 %).

---

Previous: [10. Spectra and state-space models](10-spectra-state-space.md) · [Contents](README.md)
