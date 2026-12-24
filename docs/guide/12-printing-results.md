# Analysis guide 12: printing results

English | [日本語](../ja/guide/12-printing-results.md)

R prints every result in a readable form: type `t.test(x, y)` and the test appears as a few lines of text. The
results of rStats.js are plain objects, which `console.log` shows as they are stored. `format`, `print` and `toBlocks`
in `@numero-uno-jpn/rstats/format` give the readable form, in English, in Japanese, in six more languages or in a
language of one's own. This chapter shows how to use them and, above all, **where they differ from R**: the printed
text is not R's, on purpose. The data are R's `sleep` (`extra1` and `extra2`, the extra hours of the two drugs),
`women` (`height` and `weight`) and `PlantGrowth` (`weight` and `group`).

(`test/guide12.test.ts` checks that every output below is what rStats.js gives.)

```js
import { tTest, lm, TukeyHSD } from "@numero-uno-jpn/rstats";
import { format, print, localeJa, toBlocks, resolveText } from "@numero-uno-jpn/rstats/format";
```

> **Coming from R? Read this first.** rStats.js computes what R computes, but it does not print as R prints.
>
> - **Nothing is printed by itself.** A result is a plain object; `console.log(t)` shows its properties as stored.
>   Call `print(t)` (or `format(t)` for the text).
> - **The text is not R's text.** The layout, the words and the rounding differ from R's. Do not parse the text or
>   compare it with R's output: read the numbers from the result's properties (`t.pValue`, `fit.coefTable`), which
>   hold them at full precision.
> - **4 significant digits by default** (R: 7). Pass `{ digits: 7 }` to see more.
> - **A p-value below 0.0001 is printed "< 0.0001"** (R: "< 2.2e-16"). The exact value is in the property.
> - **No significance stars** (R's `***` and "Signif. codes").
> - **`format` does not compute anything.** R's `summary()` both computes (standard errors, tests, R²) and prints;
>   in rStats.js the numbers are already in the fit (`lm`) or come from a summary function (`glmSummary`,
>   `lmerSummary`, ...), and `format` only lays out what it is given.

## 1. Which function: format, print or toBlocks

All three take a result and the same options. They differ in what they give back.

| | `format(x, options)` | `print(x, options)` | `toBlocks(x, options)` |
|---|---|---|---|
| Gives | the text (a string) | nothing: writes to the console | the blocks (headings, lines, fields, tables) with their words still keys |
| Language | the locale's | the locale's | none yet: you choose when you render |
| Hints for the programmer (what was not shown, how to show it) | not in the text | written after the text, in English | blocks of type `note` marked `developer` |
| Use it for | a page (`<pre>`), a file, a Markdown report, a test of your own | looking at a result while you work | a renderer of your own (HTML, a spreadsheet, a GUI) |

## 2. From R to rStats.js

| In R | In rStats.js |
|---|---|
| `t.test(x, y)` at the console (printed by itself) | `print(tTest(x, y))` |
| `print(x)` | `print(x)` |
| `s <- capture.output(print(x))` | `const s = format(x)` |
| `print(x, digits = 3)` | `format(x, { digits: 3 })` or `print(x, { digits: 3 })` |
| `options(digits = 7)` (for the session) | no global setting: pass `{ digits: 7 }` at each call |
| `summary(fit)`, its numbers | the fit's properties (`fit.coefTable`, `fit.rSquared`, `fit.fStatistic`) or the summary function of the model (`glmSummary(fit)`, `lmerSummary(fit)`, `polrSummary(fit)`, ...) |
| `print(summary(fit))` | `print(fit)` for `lm`; `print(glmSummary(fit))` for `glm`, and so on |
| `coef(summary(fit))[, "Pr(>|t|)"]` | `fit.coefTable.pValue` |
| `knitr::kable()`, R Markdown | `format(x, { as: "markdown" })` |
| `str(x)` | `console.log(x)` or `JSON.stringify(x)` |
| R's messages in Japanese (`LANGUAGE=ja`) | `format(x, { locale: localeJa() })` |

The numbers are always in the result. Here the p-values and R² of a linear model, at full precision, where `format`
shows four digits (section 6):

```js
const fit = lm("weight ~ height", women);
({ pValue: fit.coefTable.pValue, rSquared: fit.rSquared });
```

```text
{"pValue":[1.711081933373259e-9,1.090972958599727e-14],"rSquared":0.9910098326857506}
```

## 3. Why not exactly R's output

rStats.js could have tried to print every result character for character as R does. It does not, for four reasons.

1. **One look for every result.** The functions of rStats.js are the counterparts of base R and of many packages
   (survival, lme4, metafor, emmeans, ...), whose print methods were written by different authors in different styles.
   rStats.js lays all of them out with a few rules, so a result you have never seen before still reads the same way.
2. **Several languages.** R's printed words are written into each print method, in English. rStats.js keeps the
   words apart from the layout (`toBlocks`), so the same result reads in English, Japanese, six more languages or a
   language of one's own.
3. **The clean room.** rStats.js is written without reading the source of R or of GPL packages: what R does is
   learned from R's output and from the papers. R's print methods are source of that kind, and their layouts could
   only be matched by recording R's output for each of more than 800 functions and their cases. Copying R's layouts
   wholesale was not an option, and matching them by output one by one was not worth what it costs.
4. **What matters is as easy as R.** One call shows any result readably, and the numbers themselves stay in the
   result at full precision, so a different layout loses nothing.

Where it helps, the layout is close to R's: tests are printed as R prints `htest` objects, and the power calculations,
the linear, generalized linear and mixed models, the Cox models, the survival curves and log-rank tests, metafor's
models, the estimated marginal means, the ARIMA fits and the principal components have layouts of their own, close
to R's. Section 13 lists what differs.

## 4. A test

The extra hours of sleep of the two drugs of `sleep`. `print(t)` writes the same text to the console.

```js
const t = tTest(extra1, extra2);
format(t);
```

```text
	Welch Two Sample t-test

t = -1.861, df = 17.78, p-value = 0.07939
alternative hypothesis: true difference in means is not equal to 0
95 percent confidence interval:
 -3.365  0.2055
sample estimates:
mean of x  0.75
mean of y  2.33

standard error  0.8491
n = 20 (none left out)
```

## 5. In other languages

The dictionaries of a language are passed as `locale`. `localeJa()` gives the Japanese words: the labels, the
sentences and the names of the methods of tests. The numbers are written the same way in every language.

```js
format(t, { locale: localeJa() });
```

```text
	Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939
対立仮説: 真の平均の差は 0 と等しくない
95 パーセント信頼区間:
 -3.365  0.2055
推定値:
x の平均  0.75
y の平均  2.33

標準誤差  0.8491
n = 20 (除外なし)
```

Six more languages are in `@numero-uno-jpn/rstats/locales` (1.40.0): `localeZh` (Chinese, Simplified), `localeKo`
(Korean), `localeEs` (Spanish), `localeDe` (German), `localeFr` (French) and `localePt` (Portuguese, Brazil). They were
machine-translated and checked against the words of jamovi's translations; a word they lack is shown in English.

```js
import { localeDe } from "@numero-uno-jpn/rstats/locales";
format(t, { locale: localeDe() });
```

```text
	Welch-t-Test für zwei Stichproben

t = -1.861, df = 17.78, p-Wert = 0.07939
Alternativhypothese: der wahre Wert von Mittelwertdifferenz ist ungleich 0
95 Prozent-Konfidenzintervall:
 -3.365  0.2055
Stichprobenschätzungen:
Mittelwert von x  0.75
Mittelwert von y  2.33

Standardfehler  0.8491
n = 20 (keine Ausschlüsse)
```

## 6. A fitted model

A fitted model is shown with its coefficient table and its main statistics. Long vectors (the residuals, the fitted
values) and the internal parts are left out; `{ full: true }` shows them too. Which ones were left out is a hint for the
programmer, not part of the text: `print` writes it after the text, in English ("Not shown: residuals, fittedValues,
..."), and `toBlocks` has it as a note marked `developer` (from 1.40.1).

```js
format(lm("weight ~ height", women));
```

```text
Formula: weight ~ height
Coefficients:
             estimate  standard error  t value   p-value
(Intercept)    -87.52           5.937   -14.74  < 0.0001
height           3.45         0.09114    37.86  < 0.0001
F statistic: 1433 on 1 and 13 df, p-value: < 0.0001
residual df              13
residual standard error  1.525
R-squared                0.991
adjusted R-squared       0.9903
residual sum of squares  30.23
observations             15
n = 15 (none left out)
```

Compare R's `summary(lm(weight ~ height, women))`: the same numbers (R with more digits, its p-values "1.71e-09"
and "1.09e-14" with stars), in another order and other words, and R shows the quartiles of the residuals, which
rStats.js leaves to `{ full: true }`.

## 7. Any other result

There is no layout for each of the 900 functions: a result without one is shown property by property, with a few
rules. An array of names (`names`, `coefNames`, `levels`, ...) names the rows of the vectors of its length, and vectors
of one length make one table. Here Tukey's comparisons of the three groups of `PlantGrowth`:

```js
format(TukeyHSD(weight, group));
```

```text
           i  j  difference    lower   upper  adjusted p-value
trt1-ctrl  2  1      -0.371   -1.062  0.3202            0.3909
trt2-ctrl  3  1       0.494  -0.1972   1.185             0.198
trt2-trt1  3  2       0.865   0.1738   1.556           0.01201
n = 30 (none left out)
```

The labels are the property names in words ("adjusted p-value" for `pAdj`). A table of more than 50 rows shows its
first 50 and "… n more rows"; `{ full: true }` shows all.

## 8. Markdown

`{ as: "markdown" }` gives Markdown, for a report or a page.

```js
format(t, { locale: localeJa(), as: "markdown" });
```

```text
### Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939

対立仮説: 真の平均の差は 0 と等しくない

**95 パーセント信頼区間:**

- -3.365  0.2055

**推定値:**

- x の平均: 0.75
- y の平均: 2.33

- 標準誤差: 0.8491

n = 20 (除外なし)
```

## 9. A language of one's own

A locale is an object of four dictionaries: `labels` (the names of properties), `messages` (sentences with
`{placeholders}`), `terms` (the English strings a result carries, such as the method of a test) and, optionally,
`explain`. A word the locale lacks is taken from English, so a locale can start small.

```js
const de = {
  tag: "de",
  labels: { pValue: "p-Wert" },
  messages: { estimates: "Schätzwerte:" },
  terms: { "Welch Two Sample t-test": "Welch-t-Test" },
};
format(t, { locale: de });
```

```text
	Welch-t-Test

t = -1.861, df = 17.78, p-Wert = 0.07939
alternative hypothesis: true difference in means is not equal to 0
95 percent confidence interval:
 -3.365  0.2055
Schätzwerte:
mean of x  0.75
mean of y  2.33

standard error  0.8491
n = 20 (none left out)
```

## 10. Blocks for a renderer of one's own

`toBlocks` gives the form that `format` renders: headings, lines, fields and tables whose texts are still keys of the
dictionaries. It does not depend on the language, so an application can render it in HTML or in any other way.

```js
toBlocks(t).slice(0, 2);
```

```text
[{"type":"title","text":{"term":"Welch Two Sample t-test"}},{"type":"line","text":{"join":[{"join":[{"term":"t"}," = -1.861"],"sep":""},{"join":[{"term":"df"}," = 17.78"],"sep":""},{"join":[{"label":"pValue"}," = ","0.07939"],"sep":""}],"sep":", "}}]
```

The blocks (the type `Block`):

| `type` | What it is | Its parts |
|---|---|---|
| `title` | a heading (a test's method, a model's kind) | `text` |
| `line` | a sentence on a line of its own | `text` |
| `fields` | rows of "label value", aligned | `title` (optional), `rows` of `{ label, value }` |
| `table` | a table | `title` (optional), `columns`, `rowNames` (optional), `cells` (row by row) |
| `list` | a list under a heading (warnings) | `title`, `items` (strings) |
| `note` | a remark after the rest ("… 10 more rows") | `text`, `developer` (true: a hint for the programmer, in English, not part of `format`'s text) |

Each text (the type `Text`) is a string as it is (numbers, names from the result) or one of:

| Shape | Look it up in | Example |
|---|---|---|
| `{ label }` | the locale's `labels` (the name of a property) | `{ label: "pValue" }` → "p-value" |
| `{ term }` | the locale's `terms` (an English string carried by the result); not found: the string itself | `{ term: "Welch Two Sample t-test" }` |
| `{ msg, params }` | the locale's `messages`, with each `{name}` replaced by the text `params[name]` | `{ msg: "estimates" }` → "sample estimates:" |
| `{ join, sep }` | the texts of `join`, with `sep` between them | the line of a test |
| `{ explain, family }` | the locale's `explain[family][explain]` | with `{ explain: true }` |

`resolveText(text, locale)` writes a text in the words of a locale, as `format` does (a word the locale lacks is
taken from English), and `localeEn()` gives the English words themselves (`format`'s default). A small renderer to
HTML with the Japanese words (titles, lines and fields; tables likewise):

```js
const ja = localeJa();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const word = (text) => esc(resolveText(text, ja));
const html = toBlocks(t).flatMap((b) =>
  b.type === "title" ? [`<h3>${word(b.text)}</h3>`]
  : b.type === "line" ? [`<p>${word(b.text)}</p>`]
  : b.type === "fields" ? [`${b.title ? `<h4>${word(b.title)}</h4>` : ""}<dl>${b.rows.map((r) => `<dt>${word(r.label)}</dt><dd>${word(r.value)}</dd>`).join("")}</dl>`]
  : []);
html.join("\n");
```

```text
<h3>Welch の 2 標本 t 検定</h3>
<p>t = -1.861, df = 17.78, p 値 = 0.07939</p>
<p>対立仮説: 真の平均の差は 0 と等しくない</p>
<h4>95 パーセント信頼区間:</h4><dl><dt></dt><dd>-3.365  0.2055</dd></dl>
<h4>推定値:</h4><dl><dt>x の平均</dt><dd>0.75</dd><dt>y の平均</dt><dd>2.33</dd></dl>
<dl><dt>標準誤差</dt><dd>0.8491</dd></dl>
<p>n = 20 (除外なし)</p>
```

## 11. Explanations

`{ explain: true }` adds what each part of a test means (from the API reference, in English and Japanese).

```js
format(t, { locale: localeJa(), explain: true });
```

```text
	Welch の 2 標本 t 検定

t = -1.861, df = 17.78, p 値 = 0.07939
対立仮説: 真の平均の差は 0 と等しくない
95 パーセント信頼区間:
 -3.365  0.2055
推定値:
x の平均  0.75
y の平均  2.33

標準誤差  0.8491
n = 20 (除外なし)
説明:
統計量      検定統計量の値です。
パラメータ  統計量の帰無分布のパラメータです。自由度など。
p 値        検定の p 値です。
対立仮説    対立仮説です。
信頼区間    信頼区間 [下限, 上限] です。
推定値      検定の対象となる母数の推定値です。
```

## 12. Warnings in other languages

A result keeps its warnings in `warnings`, in English and as the program wrote them, so that they can be compared and
searched as they are. With a `locale`, `format`, `print` and `toBlocks` show them in that language (1.47.0), and
`translateWarning` translates one message. A warning that is not in the catalogue is shown as it is, in English; the
values in a warning (numbers, names) are kept as they are.

```js
import { corTest } from "@numero-uno-jpn/rstats";
import { translateWarning } from "@numero-uno-jpn/rstats/format";
const r = corTest([1, 2, 2, 3, 4, 5], [2, 1, 3, 3, 5, 4], { method: "spearman" });
JSON.stringify(r.warnings);
translateWarning(r.warnings[0], localeJa());
format(r, { locale: localeJa() });
```

```text
["cannot compute exact p-value with ties"]
```

```text
同順位があるため、正確な p 値を計算できません
```

```text
	Spearman の順位相関 rho

S = 6.691, p 値 = 0.05133
対立仮説: 真の rho は 0 と等しくない
推定値:
rho  0.8088
n = 6 (除外なし)
警告
  - 同順位があるため、正確な p 値を計算できません
```

## 13. A sentence for a paper: report

`report` writes a result as a sentence in the style of the APA (7th edition): the statistic with its degrees of freedom,
the p-value without the leading zero (".079", "< .001") and the confidence interval. It writes the result's own numbers
and computes nothing; in particular it does not guess an effect size from the test: pass one (`cohensD`) as
`effectSize`. It takes tests, ANOVA tables, the coefficients of `lm` and `glmSummary`, meta-analyses, the log-rank test and Cox
models; another result is a TypeError.

```js
import { cohensD } from "@numero-uno-jpn/rstats";
import { report } from "@numero-uno-jpn/rstats/format";
report(t);
report(t, { locale: localeJa() });
const p = tTest(extra1, extra2, { paired: true });
report(p, { effectSize: cohensD(extra1, extra2, { paired: true }) });
```

```text
Welch's t(17.78) = -1.86, p = .079, 95% CI [-3.37, 0.21].
```

```text
Welch の t(17.78) = -1.86、p = .079、95% 信頼区間 [-3.37, 0.21]。
```

```text
t(9) = -4.06, p = .003, 95% CI for mean difference [-2.46, -0.70], d = -1.28, 95% CI for d [-2.12, -0.41].
```

Its options: `locale` (the eight languages of `format`), `as` (`"text"`, or `"markdown"` with the symbols in italics),
`digits` (decimal places, default 2), `pDigits` (2 or 3, default 3; a p-value that would round to .00 keeps three),
`effectSize`, `pooled` (`"common"` or `"random"`, required for a meta-analysis) and `exponentiate` (as `format`'s,
below). The confidence level is the result's own (a 90% interval is written "90% CI").

## 14. The options

The same options for the three functions.

| Option | Values | Default | What it does |
|---|---|---|---|
| `locale` | a locale object: `localeJa()`, `localeEn()`, one of `/locales`, or your own (section 9) | English | the words |
| `as` | `"text"` or `"markdown"` | `"text"` | text for a console or a `<pre>`, or Markdown |
| `digits` | a whole number from 1 to 22 | `4` | significant digits of the numbers |
| `full` | `true` or `false` | `false` | also the long vectors, the internal parts and all the rows of long tables |
| `explain` | `true` or `false` | `false` | what each part of a test means |
| `exponentiate` | `"auto"`, `"always"` or `"never"` | `"auto"` | a meta-analysis's estimates and limits on the exponential scale: `"auto"` for the ratio measures (OR, RR, HR, IRR, ROM) only (1.47.0). It applies to meta's results, `metacum`, `metainf`, subgroups, `trimfill`, and `netmeta` and `netsplit` (1.48.0; their `sm`); `"always"` or `"never"` for any other result (`metareg`, `metabias`, a test, a model, `netleague`'s table, which has an `exponentiate` of its own) is a RangeError (1.48.0) |
| `backtransf` | `true` or `false` | | the former name: `true` is `"auto"`, `false` is `"never"` (an error where `"never"` is); not with `exponentiate` |

A `digits` outside 1 to 22 or not whole is a RangeError, and a `locale` given as a string (`"ja"`) is a TypeError: pass
`localeJa()`.

## 15. What differs from R's print

| | R | rStats.js |
|---|---|---|
| Printing | at the console, by itself | `print(x)`; `format(x)` for the text |
| Significant digits | 7 (`options(digits)`) | 4 (`{ digits }` at each call) |
| A tiny p-value | "< 2.2e-16" | "< 0.0001" |
| Significance stars | `***`, "Signif. codes" | none |
| Layout | each print method its own, by its package's author | close to R for tests and the main models; every other result property by property, by the same rules |
| Words | English (some messages translated) | English, Japanese, six more languages or your own |
| Long parts | as each method chooses (summary.lm: the residuals' quartiles) | long vectors and internal parts left out, listed by `print` ("Not shown: ..."); `{ full: true }` shows them |
| Long tables | all rows (up to `max.print`) | the first 50 rows and "… n more rows"; `{ full: true }` shows all |
| A coefficient not estimated (aliased) | a row of `NA` and "(1 not defined because of singularities)" | a row of `NA`, the other rows as usual |
| Numbers | R's own formatting (`format`, `formatC`) | the same significant digits for every number of a table cell by cell; scientific notation below 1e-4 and from 1e6 |
| What `print` returns | the object, invisibly | nothing (`format` returns the text) |

## 16. Questions

**Where is the exact p-value?** In the result: `t.pValue`, `fit.coefTable.pValue`. `format` rounds it, and writes one
below 0.0001 as "< 0.0001".

**I need exactly R's text** (to compare with R's output, or for a report that must look like R's). rStats.js does not
give it. Build the text you need from the result's properties, or render the blocks of `toBlocks` your own way.

**`console.log(t)` shows an object, not a test.** That is the result as data. `print(t)` shows it readably.

**In a browser?** Put `format(t)` in a `<pre>` (the columns are aligned for a fixed-width font), use
`{ as: "markdown" }` with a Markdown renderer, or render `toBlocks(t)` as HTML (section 10).

**Can I set the digits once for everything?** There is no global setting (as R's `options(digits)`); pass `digits`
each time, or wrap it: `const show = (x) => print(x, { digits: 6 })`.

**A property I need is not shown.** `print` names what it left out after the text; `{ full: true }` shows everything,
and the property itself is always in the result.
