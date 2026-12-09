# Analysis guide 12: printing results

English | [日本語](../ja/guide/12-printing-results.md)

R prints every result in a readable form: type `t.test(x, y)` and the test appears as a few lines of text. The
results of rStats.js are plain objects, which `console.log` shows as they are stored. `format` and `print` in
`@numero-uno-jpn/rstats/format` give the readable form, in English, in Japanese or in a language of one's own. They
do not copy R's layout to the character: the aim is that printing a result is as easy as in R. The data are R's
`sleep` (`extra1` and `extra2`, the extra hours of the two drugs), `women` (`height` and `weight`) and `PlantGrowth`
(`weight` and `group`).

(`test/guide12.test.ts` checks that every output below is what `format` prints.)

```js
import { tTest, lm, TukeyHSD } from "@numero-uno-jpn/rstats";
import { format, print, localeJa, toBlocks } from "@numero-uno-jpn/rstats/format";
```

## 1. A test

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
```

## 2. In Japanese

The dictionaries of a language are passed as `locale`. `localeJa()` gives the Japanese words: the labels, the
sentences and the names of the methods of tests.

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
```

## 3. A fitted model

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
```

## 4. Any other result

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
```

The tests, the power calculations, the linear, generalized linear and mixed models, the Cox models, the survival
curves and log-rank tests, metafor's models, the estimated marginal means, the ARIMA fits and the principal components
have layouts of their own, close to R's.

## 5. Markdown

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
```

## 6. A language of one's own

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
```

## 7. Blocks for a renderer of one's own

`toBlocks` gives the form that `format` renders: headings, lines, fields and tables whose texts are still keys of the
dictionaries. It does not depend on the language, so an application can render it in HTML or in any other way.

```js
toBlocks(t).slice(0, 2);
```

```text
[{"type":"title","text":{"term":"Welch Two Sample t-test"}},{"type":"line","text":{"join":["t = -1.861","df = 17.78",{"join":[{"label":"pValue"}," = ","0.07939"],"sep":""}],"sep":", "}}]
```

## 8. Explanations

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
説明:
統計量      検定統計量の値です。
パラメータ  統計量の帰無分布のパラメータです。自由度など。
p 値        検定の p 値です。
対立仮説    対立仮説です。
信頼区間    信頼区間 [下限, 上限] です。
推定値      検定の対象となる母数の推定値です。
```
