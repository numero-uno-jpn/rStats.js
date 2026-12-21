# Analysis guide 7: influence, contingency tables, principal components and two distributions

English | [日本語](../ja/guide/07-influence-tables-components.md)

After a regression is fitted, the next question is whether a few observations carry it. Counts are tabulated and
compared as proportions; several correlated variables are summarised by a few components; and two distributions
come up in everyday work, that of the two-sample Kolmogorov-Smirnov statistic and the birthday problem's. All of these
are in R itself (stats); rStats.js has them in `@numero-uno-jpn/rstats/tests`, `/descriptive`, `/multivariate` and
`/distributions`. The data are R's `LifeCycleSavings`, Dobson's counts from `glm`'s help, `UCBAdmissions`,
`warpbreaks` and `USArrests`.

(Every number below is R 4.6.2's, and `test/guide07.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide07.json`.)

```js
import { lm, glm, lmInfluenceMeasures, lmInfluence, lmDfbeta, glmInfluenceMeasures, glmRstudent, ksTest } from "@numero-uno-jpn/rstats/tests";
import { xtabs, ftable, addmargins, propTable, marginTable, cov } from "@numero-uno-jpn/rstats/descriptive";
import { princomp, princompSummary, varimax, promax, mahalanobis, covWt, cov2cor } from "@numero-uno-jpn/rstats/multivariate";
import { psmirnov, qsmirnov, pbirthday, qbirthday, qchisq, rWishart, setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. Which observations carry a linear model

The savings rate of 50 countries (`sr`) against the share of the young and the old (`pop15`, `pop75`), the income per
head (`dpi`) and its growth (`ddpi`).

| R | rStats.js |
| --- | --- |
| `fit <- lm(sr ~ pop15 + pop75 + dpi + ddpi, data = LifeCycleSavings)` | `const fit = lm("sr ~ pop15 + pop75 + dpi + ddpi", lcs)` |
| `influence.measures(fit)` | `lmInfluenceMeasures(fit)` |
| `lm.influence(fit)`, `dfbeta(fit)` | `lmInfluence(fit)`, `lmDfbeta(fit)` |
| `dfbetas`, `dffits`, `covratio` | `lmDfbetas`, `lmDffits`, `lmCovratio` |

```js
const im = lmInfluenceMeasures(fit);
im.names;  // ["(Intercept)", "pop15", "pop75", "dpi", "ddpi"]: the columns of im.dfbetas
// rows with a flag in im.isInfluential (R's summary(influence.measures(fit))):
// Chile          cov.r 0.65
// United States  cov.r 1.66, hat 0.33
// Zambia         cov.r 0.51
// Libya          dfbetas of ddpi -1.02, dffit -1.16, cov.r 2.09, hat 0.53 (Cook's distance 0.27)
```

The flags are R's rules: |dfbetas| > 1, |DFFITS| > 3 √(p / (n − p)) (here 1), |1 − COVRATIO| > 3p / (n − p) (0.33),
a leverage above 3p / n (0.30), and Cook's distance beyond the median of F(p, n − p) (none here). Libya, with a
growth rate far above the others', moves the coefficient of `ddpi` by about one of its standard errors on its own;
the United States has a high leverage but follows the fitted plane. Refit without such a point and compare, rather
than drop it because it is flagged.

## 2. The same for a generalized linear model

R 4.6 defines the diagnostics of a glm from the working residuals and weights (with the dispersion 1 for binomial and
Poisson fits); rStats.js follows these definitions. Dobson's example: counts in a 3 × 3 design of outcome and treatment.

| R | rStats.js |
| --- | --- |
| `g <- glm(counts ~ outcome + treatment, family = poisson())` | `const g = glm("counts ~ outcome + treatment", dobson, { family: "poisson" })` |
| `influence.measures(g)` | `glmInfluenceMeasures(g)` |
| `rstudent(g)` | `glmRstudent(g)` |

```js
glmRstudent(g);  // -1.05, 1.44, -0.249, -0.351, -1.31, 1.62, 1.40, -0.131, -1.37
const im = glmInfluenceMeasures(g);
im.dfbetas[0];   // [-1.33, 0.609, 0.639, 0.776, 0.776]: the first count moves the intercept
im.covRatio;     // 2.26, 0.630, 8.31, 8.91, 0.909, 0.400, 0.873, 8.38, 0.813
```

With nine counts and five coefficients every count carries much of the fit, so the flags (dfbetas of rows 1, 6 and
7; COVRATIO of rows 3, 4 and 8) say more about the design than about the data; no studentized residual exceeds 2.

## 3. Contingency tables

Applications to the six largest departments of Berkeley's graduate school in 1973, by gender (`UCBAdmissions` as a
data frame with a column `Freq`).

| R | rStats.js |
| --- | --- |
| `t3 <- xtabs(Freq ~ Admit + Gender + Dept, data = ucb)` | `const t3 = xtabs("Freq ~ Admit + Gender + Dept", ucb, { levels: { Gender: ["Male", "Female"] } })` |
| `ga <- margin.table(t3, c("Gender", "Admit"))` | `const ga = marginTable(t3, ["Gender", "Admit"])` |
| `addmargins(ga)` | `addmargins(ga)` |
| `prop.table(ga, 1)` | `propTable(ga, 1)` |
| `prop.table(t3, c(2, 3))` | `propTable(t3, ["Gender", "Dept"])` |
| `ftable(t3, row.vars = c("Dept", "Gender"))` | `ftable(t3, { rowVars: ["Dept", "Gender"] })` |

```js
addmargins(ga);         // Male 1198 admitted, 1493 rejected (2691); Female 557, 1278 (1835); 4526 in all
propTable(ga, 1);       // admitted: Male 0.445, Female 0.304
propTable(t3, ["Gender", "Dept"]);  // admitted, by department A to F:
                        // Male   0.621 0.630 0.369 0.331 0.277 0.0590
                        // Female 0.824 0.680 0.341 0.349 0.239 0.0704
ftable(t3, { rowVars: ["Dept", "Gender"] }).values;  // [[512, 313], [89, 19], [353, 207], ...]: rows A Male, A Female, B Male, ...
```

Overall, men were admitted more often (44.5 % against 30.4 %), but within departments women were admitted as often or
more often in four of the six: women applied mostly to the departments that admit few (Simpson's paradox). The tables
are `{ counts, dim, names, levels }`, the first dimension varying fastest as in R.

A data frame's strings become levels in sorted order (`"Female"` before `"Male"`, `"H"` before `"L"`); R keeps a
factor's own order. Give `levels` for R's order, as above. Without a left-hand side `xtabs` counts rows; with one it
sums it:

```js
const tension = { levels: { tension: ["L", "M", "H"] } };
xtabs("~ wool + tension", wb, tension);        // 9 runs in every cell
xtabs("breaks ~ wool + tension", wb, tension);  // the breaks: A 401, 216, 221; B 254, 259, 169
```

## 4. Principal components, rotation and distance

Arrests per 100 000 people for murder, assault and rape, and the share of the urban population, in the 50 US states
(`USArrests`).

| R | rStats.js |
| --- | --- |
| `pc <- princomp(USArrests, cor = TRUE)` | `const pc = princomp(x, { cor: true })` |
| `summary(pc)` | `princompSummary(pc)` |
| `varimax(L)`, `promax(L)` | `varimax(L)`, `promax(L)` |
| `mahalanobis(x, colMeans(x), cov(x))` | `mahalanobis(x, center, cov(x))` |
| `cov.wt(x, wt = w, cor = TRUE)`, `cov2cor(V)` | `covWt(x, { wt: w, cor: true })`, `cov2cor(V)` |

```js
pc.sdev;                            // 1.57, 0.995, 0.597, 0.416
princompSummary(pc).proportion;     // 0.620, 0.247, 0.0891, 0.0434: two components hold 87 %
pc.loadings;                        // first: 0.536, 0.583, 0.278, 0.543; second: -0.418, -0.188, 0.873, 0.167
const L = pc.loadings.map((row) => [row[0] * pc.sdev[0], row[1] * pc.sdev[1]]);
varimax(L).loadings;                // Murder 0.939, -0.061; Assault 0.920, 0.179; UrbanPop 0.072, 0.970; Rape 0.727, 0.481
```

The first component is the overall level of crime, the second mostly urbanisation. After a varimax rotation of the
two (the loadings scaled by the components' standard deviations) the picture is cleaner: one factor of violent crime
and one of urbanisation, with rape loading on both; `promax` allows the two to correlate. A component's sign is
arbitrary: rStats.js makes each column's largest element positive, so its second component is R's with the opposite
sign (and so are the scores).

```js
const center = [0, 1, 2, 3].map((j) => x.reduce((a, row) => a + row[j], 0) / x.length);
const d2 = mahalanobis(x, center, cov(x));  // Alaska 15.2, North Carolina 12.6, Rhode Island 9.78, ...
qchisq(0.975, 4);                           // 11.1: Alaska and North Carolina lie beyond it
const w = covWt(crimes, { wt: urbanPop, cor: true });  // Murder, Assault and Rape weighted by UrbanPop
w.center;                                   // 7.85, 175, 22.1
w.cor;                                      // Murder-Assault 0.785, Murder-Rape 0.571, Assault-Rape 0.665
```

The squared Mahalanobis distance of a state from the centre follows roughly a χ² distribution on 4 degrees of freedom
for multivariate normal data, so it points out the states unusual in their combination of values. `covWt` gives the
weighted means, covariances and (with `cor`) correlations; `cov2cor` turns any covariance matrix into correlations.

## 5. Two distributions

| R | rStats.js |
| --- | --- |
| `ks.test(x, y, exact = TRUE)` | `ksTest(x, y, { exact: true })` |
| `psmirnov(q, c(m, n), z = c(x, y), lower.tail = FALSE)` | `psmirnov(q, [m, n], { z: [...x, ...y], lowerTail: false })` |
| `qsmirnov(0.95, c(m, n))` | `qsmirnov(0.95, [m, n])` |
| `pbirthday(23)`, `qbirthday(0.5)` | `pbirthday(23)`, `qbirthday(0.5)` |
| `pbirthday(23, coincident = 3)` | `pbirthday(23, { coincident: 3 })` (`exact: true` for the exact value) |
| `rWishart(2, 5, Sigma)` | `rWishart(2, 5, Sigma)` |

```js
// x = [1.2, 2.3, 2.3, 3.1, 4.8, 5.0], y = [2.3, 3.9, 5.0, 5.6, 6.1, 6.1, 7.4, 8.0]
ksTest(x, y, { exact: true });                                    // D = 0.625, p = 0.0859
psmirnov(0.625, [6, 8], { z: [...x, ...y], lowerTail: false });  // 0.0859: the same, given the ties
psmirnov(0.625, [6, 8], { lowerTail: false });                   // 0.0926 if there were none
qsmirnov(0.95, [6, 8]);                                          // 0.708
pbirthday(23); qbirthday(0.5);                    // 0.507; 23 people
pbirthday(23, { coincident: 3 }); qbirthday(0.5, { coincident: 3 });  // 0.0144; 88 people
setSeed(1);
rWishart(2, 5, [[1, 0.5], [0.5, 2]]);             // [[[2.42, 3.83], [3.83, 18.6]], [[5.26, 4.87], [4.87, 18.1]]]
```

`psmirnov` is the exact distribution of the two-sample statistic that `ks.test` uses: given the pooled data (`z`), it
counts the ties (here 2.3, 5.0 and 6.1), which changes the p-value from 0.093 to 0.086. `qsmirnov` gives the
quantiles (0.708 is the 95 % point of D without ties).
The birthday functions answer "how likely is a shared class" and "how many people for a given
probability" for any number of classes; for three or more sharing, R uses an approximation, which rStats.js follows
by default. `rWishart` returns its matrices as an array (R's is a p × p × n array) and draws R's values after
`setSeed`.

---

Previous: [6. Post-hoc tests after rank tests, agreement and diagnostic accuracy](06-posthoc-agreement-diagnosis.md) · [Contents](README.md) · Next: [8. Smoothing](08-smoothing.md)
