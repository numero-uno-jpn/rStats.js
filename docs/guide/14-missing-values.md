# Analysis guide 14: missing values and naAction

English | [日本語](../ja/guide/14-missing-values.md)

JavaScript has no `NA`. rStats.js takes `NaN` as a missing value everywhere (and `null` in a column of a data frame),
and gives `NaN` where R gives `NA`. Otherwise it follows R: statistics of a vector propagate a missing value unless
told to drop it, tests drop the missing values of their samples, and models drop the incomplete rows. From 1.43.0 the
fitting functions take `naAction` (R's `na.action`): `"omit"` (the default), `"exclude"` (per-row outputs padded back
to the input rows) and `"fail"`. The data are R's `airquality`: daily air quality in New York from May to September
1973, 153 days, with 37 missing values of `Ozone` and 7 of `Solar.R`.

(Every number below is R 4.6.2's, and `test/guide14.test.ts` checks that rStats.js gives it; the data are in
`test/fixtures/guide14.json`.)

```js
import { mean, tTest, kruskalTest, lm, lmRstandard, naResid } from "@numero-uno-jpn/rstats";
import { format, localeJa } from "@numero-uno-jpn/rstats/format";
```

Write a missing value as `NaN` (`Number.NaN`); a column read from a file by `/io` or parsed from JSON may have `null`,
which the data frame functions take as missing too.

An option is not data: an option given as `null` or `NaN` is R's `NA` there, and an error (`option 'eps' of
naiveBayesPredict is NaN (R's NA); leave it out for its default`), as most of R's functions stop for an `NA` argument.
Leave the option out for its default. A distribution's parameters keep `NaN`, which propagates (`dnorm(1, { mean: NaN })`
is `NaN`, as R's `dnorm(1, mean = NA)` is `NA`), and so do the few options whose `NaN` has a meaning of its own (such as
`approx`'s `yleft`). The same holds for a number given by position, such as `seq(null, 5)` or `ma(x, NaN)`: an error
(`argument 'order' is NaN (R's NA)`) unless `NaN` propagates as R's `NA` does. (1.44.3 for `null`, 1.44.5 for `NaN`,
1.44.4 and 1.44.6 for the positional ones.)

## 1. A statistic of a vector

| R | rStats.js |
| --- | --- |
| `mean(airquality$Ozone)` | `mean(aq.Ozone)` |
| `mean(airquality$Ozone, na.rm = TRUE)` | `mean(aq.Ozone, { naRm: true })` |

```js
mean(aq.Ozone);                  // NaN (R: NA)
mean(aq.Ozone, { naRm: true });  // 42.129 (the 116 observed days)
```

As in R, a missing value propagates unless `naRm` (R's `na.rm`) drops it; the descriptive statistics such as `sum`,
`mean` and `variance` take it.

## 2. A test drops the missing values of its samples

| R | rStats.js |
| --- | --- |
| `t.test(Ozone[Month == 5], Ozone[Month == 8])` | `tTest(may, august)` |

```js
tTest(may, august);  // t = -4.0749, df = 39.279, p = 0.00021686 (26 observed days in each month)
```

## 3. A missing group label

In the form with the values and their groups, a missing label drops its observation, as R drops an `NA` of a factor.
Write the label as `NaN`; `null` (from JSON: `JSON.stringify` turns `NaN` into `null`) is outside the type but taken
the same way at run time. Before 1.43.0 a `null` label was counted as a group of its own (one degree of freedom
too many).

| R | rStats.js |
| --- | --- |
| `kruskal.test(Temp, month)` with `month[c(1, 40, 80)] <- NA` | `kruskalTest(aq.Temp, month)` with `NaN` at those days |

```js
kruskalTest(aq.Temp, month);  // statistic 71.747, df 4, p 9.7051e-15 (150 days in five months)
```

## 4. A model drops the incomplete rows; `"exclude"` pads its per-row outputs

| R | rStats.js |
| --- | --- |
| `fit <- lm(Ozone ~ Solar.R + Wind + Temp, airquality)` | `const fit = lm("Ozone ~ Solar.R + Wind + Temp", aq)` |
| `na.action(fit)` | `fit.naAction.omitted` (0-based: R's row 5 is 4) |
| `fe <- update(fit, na.action = na.exclude)` | `const fe = lm("Ozone ~ Solar.R + Wind + Temp", aq, { naAction: "exclude" })` |
| `residuals(fe)`, `fitted(fe)`, `predict(fe)` | `naResid(fe, fe.residuals)`, `naResid(fe, fe.fittedValues)` |
| `rstandard(fe)` | `lmRstandard(fe)` |

```js
fit.coefficients;              // [-64.342, 0.059821, -3.3336, 1.6521]
fit.naAction;                  // { type: "omit", omitted: [4, 5, 9, 10, 24, ...] (42 rows), nInput: 153 }
fit.residuals.length;          // 111: one per row used
format(fit);                   // ... "n = 111 (42 rows left out for missing values: ...)"

naResid(fe, fe.residuals);     // 153 values: [7.9545, 1.0013, -12.823, -0.47523, NaN, NaN, -9.2614, 25.950, ...]
lmRstandard(fe);               // [0.38373, 0.047848, -0.60997, -0.023289, NaN, NaN, -0.45255, 1.2542, ...]
naResid(fe, fe.fittedValues);  // [33.045, 34.999, 24.823, 18.475, NaN, NaN, 32.261, -6.9499, ...]
```

The fit is the same under `"omit"` and `"exclude"`. `"exclude"` only lines the per-row outputs up with the input rows,
`NaN` at the rows left out, which is what one needs to put residuals or fitted values back into the data. The fields
of the result (`fit.residuals`, `fit.fittedValues`) keep one value per row used, as R's `fit$residuals`; the
extractors (`lmRstandard`, `lmHatvalues`, `glmResiduals`, `glmPredict` without `newdata`, the influence measures)
are padded, and `naResid` pads any such field. As in R, the leverages and dfbetas are padded with 0, the others with
`NaN`; predictions for `newdata` are never padded.

## 5. `"fail"`

| R | rStats.js |
| --- | --- |
| `lm(Ozone ~ Solar.R + Wind + Temp, airquality, na.action = na.fail)` | `lm(..., aq, { naAction: "fail" })` |

Both stop with "missing values in object" when a variable of the model has a missing value: a check that the data
are complete.

## 6. Tests from a formula

The formula forms of the tests take `naAction: "omit"` (the default) or `"fail"`, as R's formula methods take
`na.action`:

```js
tTest("Ozone ~ Month", mayAndAugust);                       // t = -4.0749, df = 39.279 (as in section 2)
tTest("Ozone ~ Month", mayAndAugust, { naAction: "fail" });  // error: "missing values in object"
```

The [differences from R](../differences-from-r.md) list the cases where rStats.js and R treat missing values
differently (for example `NaN` in the output where R prints `NA`).

## 7. What was used and left out: `dataUsage`

From 1.46.0 every test and fit, and every result made from a fit, says which observations it used and which it left
out, in its field `dataUsage` (not an R object): what it counts (`unit`), how many units it was given (`nInput`) and
used (`nUsed`), and those left out by reason and variable with their 0-based rows (`dropped`; `parts` for each sample
or group). `format` shows them in one line at the end, in place of R's line "(42 observations deleted due to
missingness)".

| R | rStats.js |
| --- | --- |
| `nobs(fit)` | `fit.dataUsage.nUsed` |
| `na.action(fit)` | `fit.dataUsage.dropped` (by reason and variable) |

```js
fit.dataUsage.nUsed;                    // 111 (R's nobs(fit)) of nInput 153
fit.dataUsage.dropped;                  // missing: 2 rows in Ozone and Solar.R, 5 in Solar.R only, 35 in Ozone only
format(fit);                            // ... "n = 111 (42 rows left out for missing values: 2 rows in Ozone and Solar.R, 5 rows in Solar.R, 35 rows in Ozone)"
format(fit, { locale: localeJa() });    // ... "n = 111 (欠測で 42 行を除外: Ozone・Solar.R 2 行、Solar.R 5 行、Ozone 35 行)"
tTest(may, august).dataUsage;           // nInput 62, nUsed 52: 5 missing in x (May), 5 in y (August); parts x and y
kruskalTest(aq.Temp, month).dataUsage;  // nUsed 150 of 153: 3 rows with a missing label ("missingLabel")
```

The unit is the row, except for the pairs of a paired test, the blocks of Friedman's and Quade's tests, the studies of
a meta-analysis, the cells of a table of counts and the groups of counts of successes and trials (`propTest`). A row
of weight 0 stays in a fit but is not counted in `nUsed`, as R's `nobs()` does not count it. For a Cox model, `nUsed`
is the rows used (R's `fit$n`), not R's `nobs()`, which is the number of events.
