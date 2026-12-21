# Analysis guide 1: comparing groups

English | [日本語](../ja/guide/01-comparing-groups.md)

From the t-test to the analysis of variance and the adjustment for a covariate, with R and rStats.js side by side.
The data are two of R's example data sets: `ToothGrowth` (tooth length `len` of 60 guinea pigs by supplement `supp`,
"OJ" or "VC", and dose `dose`, 0.5, 1 or 2 mg/day) and four columns of `mtcars` (fuel consumption `mpg`, transmission
`am`, 0 automatic and 1 manual, weight `wt` in 1000 lbs, and horsepower `hp`). In JavaScript a data set is an object of
columns:

```js
const tg = { len: [4.2, 11.5, 7.3 /* ... 60 values */], supp: ["VC", "VC", "VC" /* ... */], dose: [0.5, 0.5, 0.5 /* ... */] };
```

(Every number below is R 4.6.2's, and `test/guide01.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide01.json`.)

## 1. Two groups: the t-test

Is the mean tooth length different between the two supplements? The means are 20.66 (OJ) and 16.96 (VC).

| R | rStats.js |
| --- | --- |
| `t.test(len ~ supp, data = tg)` | `tTest("len ~ supp", tg)` |
| `t.test(len ~ supp, data = tg, var.equal = TRUE)` | `tTest("len ~ supp", tg, { varEqual: true })` |

```js
import { tTest } from "@numero-uno-jpn/rstats";
const t = tTest("len ~ supp", tg);
t.statistic; // 1.9153 (Welch's t)
t.parameter; // 55.309 (degrees of freedom)
t.pValue;    // 0.060635
t.confInt;   // [-0.17102, 7.5710] (the difference OJ − VC)
```

Welch's test (the default, as R) does not assume equal variances; with `varEqual: true` it is Student's test
(t = 1.9153, df = 58, p = 0.060393). The 95% interval of the difference includes 0: at the 5% level the data do not
show a difference.

**Without assuming normality**, the Wilcoxon rank-sum (Mann-Whitney) test:

| R | rStats.js |
| --- | --- |
| `wilcox.test(len ~ supp, data = tg, exact = FALSE)` | `wilcoxTest("len ~ supp", tg, { exact: false })` |

W = 575.5, p = 0.064491 (`exact: false`: the normal approximation with a continuity correction, which R also uses when
there are ties).

## 2. Three or more groups: one-way analysis of variance

Does the length depend on the dose? `factor(dose)` makes the numeric column a factor in the formula, as in R.

| R | rStats.js |
| --- | --- |
| `bartlett.test(len ~ factor(dose), data = tg)` | `bartlettTest("len ~ factor(dose)", tg)` |
| `fit <- aov(len ~ factor(dose), data = tg); summary(fit)` | `aovSummary(aov("len ~ factor(dose)", tg))` |
| `TukeyHSD(fit)` | `TukeyHSD(tg.len, tg.dose)` |
| `kruskal.test(len ~ factor(dose), data = tg)` | `kruskalTest("len ~ factor(dose)", tg)` |

```js
import { aov, aovSummary, TukeyHSD } from "@numero-uno-jpn/rstats";
const table = aovSummary(aov("len ~ factor(dose)", tg));
table.rowNames;  // ["factor(dose)", "Residuals"]
table.table[0];  // [2, 2426.4, 1213.2, 67.416, 9.5327e-16] (Df, Sum Sq, Mean Sq, F value, Pr(>F))
const hsd = TukeyHSD(tg.len, tg.dose);
hsd.names;       // ["1-0.5", "2-0.5", "2-1"]
hsd.diff;        // [9.13, 15.495, 6.365]
```

Bartlett's test of equal variances: K² = 0.66547, p = 0.71696. F = 67.42 on 2 and 57 degrees of freedom: the dose
matters. Tukey's intervals (5.90 to 12.36, 12.27 to 18.72, 3.14 to 9.59) do not include 0: every pair of doses
differs. The rank-based Kruskal-Wallis test agrees (χ² = 40.669, df 2, p = 1.4752e-9).

(The small adjusted p-values of Tukey's test differ: R's studentized range distribution is accurate to about 8 digits
([differences from R](../differences-from-r.md)), rStats.js's to the high-precision values. For "1-0.5" R gives 2.0023e-8 and rStats.js 2.0012e-8, for "2-0.5" R 1.12e-11 and rStats.js 4.4e-16. All
are far below any level.)

## 3. Two factors: two-way analysis of variance

| R | rStats.js |
| --- | --- |
| `summary(aov(len ~ supp * factor(dose), data = tg))` | `aovSummary(aov("len ~ supp * factor(dose)", tg))` |

```js
const two = aovSummary(aov("len ~ supp * factor(dose)", tg));
two.rowNames;                     // ["supp", "factor(dose)", "supp:factor(dose)", "Residuals"]
two.table.map((row) => row[3]);   // [15.572, 92.000, 4.1070, NaN] (F; NaN is R's NA)
```

The supplement (F = 15.57, p = 0.00023), the dose (F = 92.0, p = 4.0e-18) and their interaction (F = 4.11,
p = 0.022) all matter: the difference between the supplements depends on the dose. The sums of squares are the
sequential (type I) ones of R's `summary(aov)`; for type II or III, `Anova(fit, { type: 2 })` as `car::Anova`.

## 4. Adjusting for a covariate (analysis of covariance)

Do manual cars use less fuel? Without adjustment, manual cars run 7.24 more miles per gallon. But manual cars are also
lighter; adjusted for the weight:

| R | rStats.js |
| --- | --- |
| `fit1 <- lm(mpg ~ factor(am), data = mt)` | `const fit1 = lm("mpg ~ factor(am)", mt)` |
| `fit2 <- lm(mpg ~ factor(am) + wt, data = mt)` | `const fit2 = lm("mpg ~ factor(am) + wt", mt)` |
| `summary(fit2)$coefficients` | `fit2.coefTable` |
| `confint(fit2)` | `confint(fit2)` |
| `anova(fit1, fit2)` | `anova(fit1, fit2)` |

```js
import { anova, confint, lm } from "@numero-uno-jpn/rstats";
const fit1 = lm("mpg ~ factor(am)", mt);
const fit2 = lm("mpg ~ factor(am) + wt", mt);
fit2.coefNames;            // ["(Intercept)", "factor(am)1", "wt"]
fit2.coefTable.estimate;   // [37.322, -0.023615, -5.3528]
fit2.coefTable.pValue;     // [5.8435e-13, 0.98791, 1.8674e-7]
confint(fit2).lower;       // [31.074, -3.1848, -6.9650]
anova(fit1, fit2).table[1]; // [29, 278.32, 1, 442.58, 46.115, 1.8674e-7]
```

At the same weight, manual and automatic cars hardly differ (−0.024 miles per gallon, 95% interval −3.18 to 3.14,
p = 0.988): the unadjusted difference came from the weight (5.35 fewer miles per gallon per 1000 lbs).

## 5. Transformations and curves in the formula

A model on the log scale with a curve in the weight, and its predictions back on the original scale:

| R | rStats.js |
| --- | --- |
| `fit3 <- lm(log(mpg) ~ factor(am) + poly(wt, 2), data = mt)` | `const fit3 = lm("log(mpg) ~ factor(am) + poly(wt, 2)", mt)` |
| `exp(predict(fit3, newdata = data.frame(am = c(0, 1), wt = 3)))` | `predict(fit3, { am: [0, 1], wt: [3, 3] }).fit.map(Math.exp)` |

```js
const fit3 = lm("log(mpg) ~ factor(am) + poly(wt, 2)", mt);
fit3.coefNames; // ["(Intercept)", "factor(am)1", "poly(wt, 2)1", "poly(wt, 2)2"]
predict(fit3, { am: [0, 1], wt: [3, 3] }).fit.map(Math.exp); // [20.747, 18.892]
```

The prediction uses the orthogonal polynomials of the fitted weights (R's safe prediction), not of the two new rows.
See [Model formulas](../formulas.md) for what a formula may contain.

---

[Contents](README.md) · Next: [2. Models and estimated marginal means](02-models-and-means.md)
