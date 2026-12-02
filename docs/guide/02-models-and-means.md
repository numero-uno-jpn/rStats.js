# Analysis guide 2: models and estimated marginal means

English | [日本語](../ja/guide/02-models-and-means.md)

After a model is fitted, the questions are usually about means: the mean of each group adjusted for the other
factors and covariates, the differences between groups with a correction for the number of comparisons, and the same
on the scale of probabilities or rates for a logistic or Poisson model. R answers them with the emmeans package;
rStats.js has the same functions in `@numero-uno-jpn/rstats/emmeans`. The data are R's `ToothGrowth`, three columns of
`mtcars` (`mpg`, `cyl`, `wt`), `warpbreaks` (the number of breaks of yarn by wool `A`/`B` and tension `L`/`M`/`H`) and
lme4's `sleepstudy` (reaction times of 18 subjects over 10 days of sleep deprivation).

(Every number below is R 4.6.2's with emmeans 2.0.4, and `test/guide02.test.ts` checks that rStats.js gives it; the
data are in `test/fixtures/guide02.json`.)

```js
import { lm, glm } from "@numero-uno-jpn/rstats";
import { lmer } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, contrast, emtrends, jointTests, regrid, refGrid, emmSummary, emmTest } from "@numero-uno-jpn/rstats/emmeans";
```

A summary is `{ columns, data, messages }`: `data` has one array per column, named as R's (`emmean`, `SE`, `df`,
`lower.CL`, `upper.CL`, `t.ratio`, `p.value`, ...), and `messages` R's notes (the averaging, the adjustment).

## 1. Two factors with an interaction

The tooth length by supplement and dose, with their interaction. First the tests of the terms:

| R | rStats.js |
| --- | --- |
| `fit <- lm(len ~ supp * factor(dose), data = tg)` | `const fit = lm("len ~ supp * factor(dose)", tg)` |
| `joint_tests(fit)` | `jointTests(fit)` |

supp F(1, 54) = 15.572, p = 0.00023118; dose F(2, 54) = 92.000, p = 4.0463e-18; supp:dose F(2, 54) = 4.107,
p = 0.021860. With factors only and equal weights these are the type III tests (car's `Anova(fit, type = 3)` with
sum-to-zero contrasts).

The interaction says that the effect of the dose differs between the supplements, so the doses are compared within
each supplement (`by`):

| R | rStats.js |
| --- | --- |
| `emm <- emmeans(fit, ~ dose \| supp)` | `const emm = emmeans(fit, "~ dose \| supp")` |
| `pairs(emm)` | `emmSummary(pairs(emm))` |

```js
const emm = emmeans(fit, "~ dose | supp");
emmSummary(emm).data.emmean;         // [13.23, 22.70, 26.06, 7.98, 16.77, 26.14]
const pw = emmSummary(pairs(emm));
pw.data.contrast;                    // ["dose0.5 - dose1", "dose0.5 - dose2", "dose1 - dose2", ...] (OJ, then VC)
pw.data["p.value"];                  // [9.4456e-7, 4.2834e-10, 0.10595, 4.3380e-6, 4.5464e-13, 1.1837e-6]
pw.messages;                         // ["P value adjustment: tukey method for comparing a family of 3 estimates"]
```

With OJ the step from 1 to 2 mg (3.36, p = 0.106) is not clear; with VC every step is. The p values are adjusted with
Tukey's method within each supplement (a family of three doses). Other adjustments: `{ adjust: "bonferroni" }`,
`"holm"`, `"sidak"`, `"scheffe"`, `"mvt"` (the multivariate t: exact for unbalanced data), `"none"`, ...

**The means of one factor averaged over the other** (`emmeans(fit, ~ supp)`: OJ 20.663, VC 16.963, SE 0.663, df 54)
are equal-weighted averages of the cell means ("Results are averaged over the levels of: dose"); with an interaction
they need care (R prints the note "NOTE: Results may be misleading due to involvement in interactions"; rStats.js
puts it in the grid's `messages`).

**Interaction contrasts** ask whether a difference changes: is the OJ − VC difference different from one dose to the
next?

| R | rStats.js |
| --- | --- |
| `contrast(emmeans(fit, ~ supp * dose), interaction = c("pairwise", "consec"))` | `contrast(emmeans(fit, "~ supp * dose"), "eff", { interaction: ["pairwise", "consec"] })` |

From 0.5 to 1 mg the difference does not change (0.68, p = 0.768); from 1 to 2 mg it shrinks by 6.01 (p = 0.0115).

## 2. Means adjusted for a covariate

Fuel consumption by the number of cylinders, adjusted for the weight of the car. The raw means (26.66, 19.74, 15.10)
mix the effect of the cylinders with that of the weight (cars with 8 cylinders are heavier); the estimated marginal
means compare the cylinders at the same weight, the mean weight 3.21725:

| R | rStats.js |
| --- | --- |
| `fit2 <- lm(mpg ~ factor(cyl) + wt, data = mt)` | `const fit2 = lm("mpg ~ factor(cyl) + wt", mt)` |
| `emm2 <- emmeans(fit2, ~ cyl)` | `const emm2 = emmeans(fit2, "cyl")` |
| `pairs(emm2)` | `emmSummary(pairs(emm2))` |
| `contrast(emm2, "trt.vs.ctrl", adjust = "sidak")` | `emmSummary(contrast(emm2, "trt.vs.ctrl"), { adjust: "sidak" })` |

```js
const emm2 = emmeans(fit2, "cyl");
emmSummary(emm2).data.emmean;                         // [23.678, 19.422, 17.607] at wt = 3.21725
emmSummary(pairs(emm2)).data["p.value"];              // [0.012697, 0.0027854, 0.38708] (tukey)
emmSummary(pairs(emm2), { adjust: "bonferroni" }).data["p.value"]; // [0.014154, 0.0029976, 0.57587]
```

Adjusted for weight, 4 cylinders differ from 6 (4.26 mpg) and from 8 (6.07 mpg), but 6 and 8 do not (1.82, p = 0.387).
`refGrid(fit2)` shows the grid the means come from (each level of `cyl` at the mean weight); `at: { wt: [2.5] }` sets
the weight, `weights: "proportional"` weights the cells by their frequencies.

## 3. Counts: rates and rate ratios

A Poisson model of the breaks: its estimates are on the log scale, and `type: "response"` gives rates (and ratios of
rates for contrasts, as log differences are log ratios):

| R | rStats.js |
| --- | --- |
| `fit3 <- glm(breaks ~ wool * tension, family = poisson, data = wb)` | `const fit3 = glm("breaks ~ wool * tension", wb, { family: "poisson" })` |
| `emm3 <- emmeans(fit3, ~ tension \| wool)` | `const emm3 = emmeans(fit3, "~ tension \| wool")` |
| `summary(emm3, type = "response")` | `emmSummary(emm3, { type: "response" })` |
| `summary(pairs(emm3), type = "response")` | `emmSummary(pairs(emm3), { type: "response" })` |
| `pairs(regrid(emm3))` | `emmSummary(pairs(regrid(emm3)))` |

```js
emmSummary(emm3, { type: "response" }).data.rate;             // [24.556, 44.556, 24.000, 18.778, 28.222, 28.778]
emmSummary(pairs(emm3), { type: "response" }).data.ratio;     // [0.55112, 1.0231, 1.8565, 0.66535, 0.65251, 0.98069]
emmSummary(pairs(regrid(emm3))).data.estimate;                // [-20.000, 0.556, 20.556, -9.444, -10.000, -0.556]
```

The rows are H, L, M (the levels in alphabetical order, as R) within wool A, then B. With wool A, low tension gives 1.86
times the breaks of medium tension; `regrid` puts the means on the scale of the counts, so that the contrasts are
differences of rates (20.6 breaks more). The intervals of rates are computed on the log scale and back-transformed.
For a logistic model the same gives probabilities (`prob`) and odds ratios.

## 4. A mixed model

The reaction time over the days, with a random intercept and slope for each subject. For an lmer fit emmeans uses
Kenward-Roger's degrees of freedom and the adjusted covariance by default (as pbkrtest); Satterthwaite's
(`lmerDf: "satterthwaite"`) and asymptotic ones (`"asymptotic"`) are the alternatives:

| R | rStats.js |
| --- | --- |
| `fit4 <- lmer(Reaction ~ Days + (Days \| Subject), data = ss)` | `const fit4 = lmer("Reaction ~ Days + (Days \| Subject)", ss)` |
| `emmeans(fit4, ~ Days, at = list(Days = c(0, 4, 9)))` | `emmeans(fit4, "Days", { at: { Days: [0, 4, 9] } })` |
| `emtrends(fit4, ~ 1, var = "Days")` | `emtrends(fit4, "~ 1", { var: "Days" })` |

```js
const s = emmSummary(emmeans(fit4, "Days", { at: { Days: [0, 4, 9] } }));
s.data.emmean; // [251.41, 293.27, 345.61]
s.data.df;     // [17, 17, 17] (Kenward-Roger: the 18 subjects)
s.messages;    // ["Degrees-of-freedom method: kenward-roger", "Confidence level used: 0.95"]
emmSummary(emtrends(fit4, "~ 1", { var: "Days" })).data["Days.trend"]; // [10.467] ms per day, SE 1.5458
```

Here the design is balanced and both methods give 17 df; with unbalanced data or several random effects they differ
(see `kenwardRoger` for the adjusted covariance and the df of any hypothesis).

## 5. Equivalence and nested factors

**Equivalence.** A significance test cannot show that two means are the same; an equivalence test asks whether their
difference is within a margin δ chosen beforehand (two one-sided tests, TOST). `delta` turns the tests of a summary
into equivalence tests (`side` 0, the default), non-inferiority tests (`side: "noninferiority"`, H₀: θ ≤ −δ) or
non-superiority tests (`side: "nonsuperiority"`, H₀: θ ≥ δ):

| R | rStats.js |
| --- | --- |
| `test(pairs(emm2), delta = 3, adjust = "none")` | `emmTest(pairs(emm2), { delta: 3, adjust: "none" })` |
| `test(contrast(emm2, "trt.vs.ctrl"), delta = 2, side = "noninferiority", adjust = "none")` | `emmTest(contrast(emm2, "trt.vs.ctrl"), { delta: 2, side: "noninferiority", adjust: "none" })` |

```js
const eq = emmTest(pairs(emm2), { delta: 3, adjust: "none" });
eq.data["t.ratio"];  // [0.90586, 1.8586, -0.87264]: (|estimate| − 3) / SE
eq.data["p.value"];  // [0.81363, 0.96318, 0.19514] (left-tailed)
eq.messages;         // ["Statistics are tests of equivalence with a threshold of 3", "P values are left-tailed"]
```

Within ±3 mpg, 6 and 8 cylinders are not shown to be equivalent (p = 0.195): the difference 1.82 is inside the margin
but its uncertainty (SE 1.36) is too large. The intervals of a summary are not changed by `delta`; an equivalence
test at level α agrees with whether the 1 − 2α interval lies inside (−δ, δ).

**Excluding levels from the contrasts.** `exclude` (or `include`) leaves levels out of a contrast method: `pairs(emm,
{ exclude: [2] })` compares dose 0.5 with dose 2 only (in each supplement, with the Tukey family of the two doses).

**Nested factors.** In the vignette's example of five drugs given by injection or orally, each drug belongs to one
route: drug is nested in route. emmeans detects this from the data (each drug occurs with a single route) or from the
terms (`A + A:B`: B is nested in A), or takes it from `nesting: "drug %in% route"`:

```js
const cows = { route: [...Array(5).fill("injection"), ...Array(9).fill("oral")],
  drug: ["Bovineumab", "Bovineumab", "Bovineumab", "Charloisazepam", "Charloisazepam", "Angustatin", "Angustatin", "Angustatin",
    "Angustatin", "Herefordmycin", "Herefordmycin", "Mollycoddle", "Mollycoddle", "Mollycoddle"],
  resp: [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24] };
const fit5 = lm("resp ~ route + drug", cows);
refGrid(fit5).messages;                                       // ["NOTE: A nesting structure was detected ...drug %in% route"]
emmSummary(emmeans(fit5, "route")).data.emmean;               // [38.917, 28.028]: the drugs averaged within each route
emmSummary(pairs(emmeans(fit5, "~ drug | route"))).data["p.value"]; // [2.8306e-5, 7.1566e-5, 9.3368e-6, 0.60259]
jointTests(fit5).data["model term"];                          // ["route", "route:drug"]
```

The means of a route average its own drugs only; the means of the drugs carry the route along (`drug route`); the
pairs within each route are adjusted with that route's number of drugs (Tukey for 2 and for 3 means); the joint test
of drug tests the differences among the drugs within the routes (3 df).

## Where rStats.js differs

- R's `dunnettx` adjustment is an approximation; rStats.js computes the exact Dunnett distribution (the p values differ
  by up to about 4 %). R's `mvt` is Monte Carlo (it changes with the seed by about 1e-3); rStats.js's is deterministic.
- With responses or covariates of 1e±300 R's standard errors overflow or underflow; rStats.js's do not.
- For equivalence tests with `adjust: "mvt"` rStats.js uses the correlation of the test statistics, R that of the
  estimates (they differ when the estimates have different signs; R's can give too small p values). Invalid
  `exclude`/`include` values are errors (R ignores them).

See [differences from R](../differences-from-r.md#design-choice-estimated-marginal-means) for the full list.

---

Previous: [1. Comparing groups](01-comparing-groups.md) · [Contents](README.md) · Next: [3. Ordinal responses](03-ordinal-responses.md)
