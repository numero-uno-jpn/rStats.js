# Model formulas

English | [日本語](ja/formulas.md)

From 1.22.0 the model formulas of rStats.js take R's common calls, so that the formulas of R scripts can be ported as
they are written: transformations, `I()`, polynomials, splines, `scale()`, `factor()`, `offset()`, the dot, transformed
responses, and `Surv()` with `strata()` and `cluster()` for survival models. Predictions on new data reuse what the
calls learned from the fitted data, as R's "safe prediction".

(The examples are run by `test/formulasDoc.test.ts`; the behaviour, checked against R 4.6.2, is in
[oracle/formula-behaviour.md](../oracle/formula-behaviour.md).)

```js
import { lm, predict } from "@numero-uno-jpn/rstats";

const data = { y: [2, 4, 16, 10, 18, 17, 24, 34, 26, 20], x: [4, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
const fit = lm("y ~ poly(x, 2)", data);
fit.coefNames;                       // ["(Intercept)", "poly(x, 2)1", "poly(x, 2)2"]
predict(fit, { x: [5, 16] }).fit;    // the fitted polynomial at x = 5 and 16
```

## The language of a formula

| In a formula | Meaning |
| --- | --- |
| `log(x)`, `log(x, base = 2)`, `log2(x)`, `log10(x)`, `log1p(x)`, `exp(x)`, `expm1(x)`, `sqrt(x)`, `abs(x)` | the transformed column |
| `I(x^2)`, `I(x * z)`, `I(x > 6)`, `I((x - 10) * (x > 10))` | arithmetic (`+ - * / ^ %% %/%`), comparisons, `& \| !` |
| `poly(x, 2)`, `poly(x, 3, raw = TRUE)`, `poly(x, z, degree = 2)` | orthogonal (or raw) polynomials |
| `ns(x, df = 3)`, `ns(x, knots = c(10, 15))`, `bs(x, df = 5, degree = 2)` | natural and B-splines (`df`, `knots`, `degree`, `intercept`, `Boundary.knots`) |
| `scale(x)`, `scale(x, center = FALSE)` | centred and scaled |
| `factor(cyl)`, `factor(g, levels = c("c", "a", "b"))` | a factor (numbers sorted as numbers; `levels` sets the reference level) |
| `offset(log(t))` | an offset: not a coefficient (lm, glm, glmer, survreg) |
| `y ~ .`, `y ~ . - z`, `y ~ .^2`, `log(y) ~ .` | every column of the data not used on the left-hand side |
| `log(y) ~ x`, `I(y / 10) ~ x`, `y / 10 ~ x` | a transformed response |
| `Surv(time, status) ~ x + strata(g) + cluster(id)` | survival models (coxph, survfit, survreg) |

The operators of the formula itself (`+`, `-`, `*`, `:`, `/`, `%in%`, `^`, `- 1`, `0 +`) are those of earlier versions.
`x^2` without `I()` is the formula's `^` (the term `x`), as in R. Any other function is an error that names it
(`invalid formula: the function foo() is not supported in a formula`): rStats.js has no evaluator for arbitrary code.

Coefficient names are R's: a call is printed as R deparses it (`log(x + 1)`, `exp(z/4)`, `I(x * 1000)`), a factor
appends its level (`factor(cyl)6`, `I(x > 6)TRUE`), a basis of several columns its column number (`poly(x, 2)1`,
`ns(x, df = 3)2`), so that code that picks coefficients by name ports as it is.

Where a transformation cannot be taken, as R: an infinite value (`log(0)`) in a fit is an error
(`NA/NaN/Inf in 'x': the variable 'log(x)' has infinite values`), a NaN (`log(-1)`) drops the row with the warning
`NaNs produced`; in predictions they are returned.

## R code and its rStats.js form

| R | rStats.js |
| --- | --- |
| `lm(log(y) ~ log(x) + sqrt(z), data = d)` | `lm("log(y) ~ log(x) + sqrt(z)", d)` |
| `lm(y ~ poly(x, 2) + factor(g), d)` | `lm("y ~ poly(x, 2) + factor(g)", d)` |
| `predict(fit, newdata = nd)` | `predict(fit, nd).fit` (lm), `glmPredict(fit, { newdata: nd })` |
| `predict(fit, nd, interval = "prediction")` | `predict(fit, nd, { interval: "prediction" })` |
| `glm(cnt ~ x + offset(log(t)), family = poisson, data = d)` | `glm("cnt ~ x + offset(log(t))", d, { family: "poisson" })` |
| `glm(y ~ ns(x, df = 3), family = binomial, d)` | `glm("y ~ ns(x, df = 3)", d, { family: "binomial" })` |
| `lmer(y ~ poly(x, 2) + (1 \| id), d)` | `lmer("y ~ poly(x, 2) + (1 \| id)", d)` |
| `coxph(Surv(time, status) ~ age + strata(sex), d)` | `coxph("Surv(time, status) ~ age + strata(sex)", d)` |
| `coxph(Surv(time, status) ~ age + cluster(inst), d)` | `coxph("Surv(time, status) ~ age + cluster(inst)", d)` |
| `coxph(Surv(start, stop, event) ~ x, d)` | `coxph("Surv(start, stop, event) ~ x", d)` |
| `survfit(Surv(time, status) ~ sex, d)` | `survfit("Surv(time, status) ~ sex", d)` |
| `survfit(coxfit, newdata = nd)` | `survfit(coxfit, { newdata: nd })` (or `survfitCoxph`) |
| `survreg(Surv(time, status) ~ age + strata(sex), d)` | `survreg("Surv(time, status) ~ age + strata(sex)", d)` |
| `predict(srfit, newdata = nd, type = "quantile", p = 0.5)` | `survregPredict(srfit, { newdata: nd, type: "quantile", p: 0.5 })` |
| `cox.zph(coxfit)` | `coxZph(coxfit)` (one row per term, named by the term) |
| `t.test(log(y) ~ factor(g), d)` | `tTest("log(y) ~ factor(g)", d)` |
| `emmeans(fit, ~ A \| B)` (emmeans) | `emmeans(fit, "~ A \| B")` (`/emmeans`) |
| `pairs(emm, adjust = "bonferroni")` | `emmSummary(pairs(emm), { adjust: "bonferroni" })` |
| `contrast(emm, "trt.vs.ctrl", ref = 2)` | `contrast(emm, "trt.vs.ctrl", { ref: 2 })` |
| `summary(emm, type = "response")`, `confint(emm)` | `emmSummary(emm, { type: "response" })`, `emmConfint(emm)` |
| `emmeans(fit, ~ A, at = list(x = 2), weights = "proportional")` | `emmeans(fit, "A", { at: { x: [2] }, weights: "proportional" })` |
| `emmeans(lmerfit, ~ A, lmer.df = "satterthwaite")` | `emmeans(lmerfit, "A", { lmerDf: "satterthwaite" })` |
| `emtrends(fit, ~ A, var = "x")`, `joint_tests(fit)` | `emtrends(fit, "A", { var: "x" })`, `jointTests(fit)` |
| `test(pairs(emm), joint = TRUE)`, `regrid(emm)` | `emmTest(pairs(emm), { joint: true })`, `regrid(emm)` |

A data frame is an object of columns (`{ y: [...], x: [...] }`); `null` or `NaN` is a missing value. Strings and
booleans are factors.
A row with a missing value in a variable of the formula is left out of the fit (R's `na.omit`) and recorded in the
fit's `naAction`; the option `naAction` (`"omit"`, `"exclude"`, `"fail"`, R's `na.action`) chooses, on the fitting
functions and on the formula forms of the tests ([the analysis guide's chapter 14](guide/14-missing-values.md)).

## Safe prediction

`poly()`, `scale()`, `ns()`, `bs()` and `factor()` learn from the data: the polynomials' coefficients, the centre and
scale, the knots, the levels. A prediction on new data uses what they learned from the fitted data, not values
recomputed from the new rows; a factor level that the fit has not seen is an error
(`factor factor(cyl) has new level 5`), and a row with a missing value predicts `NaN`.

```js
const s = lm("y ~ scale(x)", data);
predict(s, { x: [5] }).fit; // (5 − the mean of the fitted x) / their sd, through the fitted line
```

The calls learn from every row of the data that has the value, also from rows dropped because another variable is
missing, as R evaluates them before dropping rows.

**Unlike R**, a call nested inside another (`I(scale(x)^2)`, `log(poly(x, 2))`) also reuses what it learned. R
recomputes the inner call from the new data, so that its predictions depend on the other rows of the new data.

## Survival formulas

`Surv(time, status)`: the status 0/1, 1/2 (2 the event, when the largest value is 2), logical, or an expression such
as `status == 2`; other values are missing, with R's warning (the array forms of the survival functions read the same
codings and stop on other values). `Surv(start, stop, status)` is counting-process data
(coxph, survfit).

- `strata(g)` (one or more variables, crossed; several terms cross too): no coefficient; coxph has a baseline hazard per
  stratum, survreg a scale per stratum. Strata are named as R: `"sex=1"`, `"sex=1, ph.ecog=0"`.
- `cluster(id)`: coxph's robust variance (the same as the option `cluster`).
- survfit's curves are named as R: `"sex=1"`, `"sex=1, ph.ecog=0"` (the combinations present), `"factor(sex)=1"`,
  `"strata(sex)=sex=1"`.

```js
import { coxph, survfit } from "@numero-uno-jpn/rstats";
const d = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [2, 2, 1, 2, 1, 2, 1, 2], age: [61, 70, 55, 74, 58, 66, 60, 72], sex: [1, 1, 1, 2, 2, 2, 1, 2] };
coxph("Surv(time, status) ~ age + strata(sex)", d).strataNames; // ["sex=1", "sex=2"]
survfit("Surv(time, status) ~ sex", d).table.rowNames;          // ["sex=1", "sex=2"]
```

## Where rStats.js differs from R

- Nested calls are safe in predictions (above).
- The bases do not depend on the units of x: `poly`, `scale`, `ns` and `bs` give the same coefficients for x × 1e300,
  x × 1e-300 and 1e15 + x as for x, where R stops with an error, returns NA or NaN, or loses digits.
- New data without a variable of the formula is an error (`object 'x' not found`); R takes the fitted variable from
  the formula's environment.
- `bs()` with a knot beyond the boundary knots: R's fitted values, but the coefficients of another basis.
- Not supported: `cluster()` in survreg, `survfit` on a Cox fit with clusters (strata and counting-process data are supported since 1.48.0), `offset()` in the
  fits that take no offset (lmer, rlm, rq, multinom, betareg, tobit, manova: an error says so), `aggregate()` with
  calls (it takes columns).
