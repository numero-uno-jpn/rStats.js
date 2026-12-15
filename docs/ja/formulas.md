# モデル式

[English](../formulas.md) | 日本語

> この文書は [英語版](../formulas.md) の訳です。内容が食い違うときは英語版が正です。

1.22.0 から、rStats.js のモデル式は R でよく使う関数の呼び出しを受け付けます。R のスクリプトの式を書いたまま移せます: 変換、
`I()`、多項式、スプライン、`scale()`、`factor()`、`offset()`、ドット (`.`)、変換した応答、生存時間モデルの `Surv()` と
`strata()`・`cluster()`。新しいデータでの予測では、関数が当てはめたデータから学んだ値を使い回します (R の safe prediction)。

(例は `test/formulasDoc.test.ts` が実行します。R 4.6.2 と照合した動きは
[oracle/formula-behaviour.md](../../oracle/formula-behaviour.md) にあります。)

```js
import { lm, predict } from "@numero-uno-jpn/rstats";

const data = { y: [2, 4, 16, 10, 18, 17, 24, 34, 26, 20], x: [4, 7, 8, 9, 10, 11, 12, 13, 14, 15] };
const fit = lm("y ~ poly(x, 2)", data);
fit.coefNames;                       // ["(Intercept)", "poly(x, 2)1", "poly(x, 2)2"]
predict(fit, { x: [5, 16] }).fit;    // x = 5 と 16 での当てはめた多項式の値
```

## 式の言語

| 式の中 | 意味 |
| --- | --- |
| `log(x)`、`log(x, base = 2)`、`log2(x)`、`log10(x)`、`log1p(x)`、`exp(x)`、`expm1(x)`、`sqrt(x)`、`abs(x)` | 変換した列 |
| `I(x^2)`、`I(x * z)`、`I(x > 6)`、`I((x - 10) * (x > 10))` | 算術 (`+ - * / ^ %% %/%`)、比較、`& \| !` |
| `poly(x, 2)`、`poly(x, 3, raw = TRUE)`、`poly(x, z, degree = 2)` | 直交多項式 (または素の累乗) |
| `ns(x, df = 3)`、`ns(x, knots = c(10, 15))`、`bs(x, df = 5, degree = 2)` | 自然スプラインと B スプライン (`df`・`knots`・`degree`・`intercept`・`Boundary.knots`) |
| `scale(x)`、`scale(x, center = FALSE)` | 中心化と尺度化 |
| `factor(cyl)`、`factor(g, levels = c("c", "a", "b"))` | 因子 (数は数として並べる。`levels` で基準の水準を決める) |
| `offset(log(t))` | オフセット: 係数にならない (lm・glm・glmer・survreg) |
| `y ~ .`、`y ~ . - z`、`y ~ .^2`、`log(y) ~ .` | 左辺で使っていないデータの列すべて |
| `log(y) ~ x`、`I(y / 10) ~ x`、`y / 10 ~ x` | 変換した応答 |
| `Surv(time, status) ~ x + strata(g) + cluster(id)` | 生存時間モデル (coxph・survfit・survreg) |

式そのものの演算子 (`+`・`-`・`*`・`:`・`/`・`%in%`・`^`・`- 1`・`0 +`) はこれまでの版と同じです。`I()` のない `x^2` は
R と同じく式の `^` です (項 `x`)。ほかの関数は名前を示すエラーになります
(`invalid formula: the function foo() is not supported in a formula`)。rStats.js は任意のコードを評価しません。

係数の名前は R と同じです。呼び出しは R が書き直す形 (`log(x + 1)`・`exp(z/4)`・`I(x * 1000)`)、因子は水準を付け
(`factor(cyl)6`・`I(x > 6)TRUE`)、複数の列の基底は列の番号を付けます (`poly(x, 2)1`・`ns(x, df = 3)2`)。係数を名前で
取り出すコードもそのまま移せます。

変換できない値は R と同じに扱います。当てはめで無限大 (`log(0)`) が出るとエラー
(`NA/NaN/Inf in 'x': the variable 'log(x)' has infinite values`)、NaN (`log(-1)`) はその行を除いて警告 `NaNs produced`
を出します。予測ではそのまま返します。

## R のコードと rStats.js の形

| R | rStats.js |
| --- | --- |
| `lm(log(y) ~ log(x) + sqrt(z), data = d)` | `lm("log(y) ~ log(x) + sqrt(z)", d)` |
| `lm(y ~ poly(x, 2) + factor(g), d)` | `lm("y ~ poly(x, 2) + factor(g)", d)` |
| `predict(fit, newdata = nd)` | `predict(fit, nd).fit` (lm)、`glmPredict(fit, { newdata: nd })` |
| `predict(fit, nd, interval = "prediction")` | `predict(fit, nd, { interval: "prediction" })` |
| `glm(cnt ~ x + offset(log(t)), family = poisson, data = d)` | `glm("cnt ~ x + offset(log(t))", d, { family: "poisson" })` |
| `glm(y ~ ns(x, df = 3), family = binomial, d)` | `glm("y ~ ns(x, df = 3)", d, { family: "binomial" })` |
| `lmer(y ~ poly(x, 2) + (1 \| id), d)` | `lmer("y ~ poly(x, 2) + (1 \| id)", d)` |
| `coxph(Surv(time, status) ~ age + strata(sex), d)` | `coxph("Surv(time, status) ~ age + strata(sex)", d)` |
| `coxph(Surv(time, status) ~ age + cluster(inst), d)` | `coxph("Surv(time, status) ~ age + cluster(inst)", d)` |
| `coxph(Surv(start, stop, event) ~ x, d)` | `coxph("Surv(start, stop, event) ~ x", d)` |
| `survfit(Surv(time, status) ~ sex, d)` | `survfit("Surv(time, status) ~ sex", d)` |
| `survfit(coxfit, newdata = nd)` | `survfit(coxfit, { newdata: nd })` (または `survfitCoxph`) |
| `survreg(Surv(time, status) ~ age + strata(sex), d)` | `survreg("Surv(time, status) ~ age + strata(sex)", d)` |
| `predict(srfit, newdata = nd, type = "quantile", p = 0.5)` | `survregPredict(srfit, { newdata: nd, type: "quantile", p: 0.5 })` |
| `cox.zph(coxfit)` | `coxZph(coxfit)` (項ごとに 1 行、項の名前で) |
| `t.test(log(y) ~ factor(g), d)` | `tTest("log(y) ~ factor(g)", d)` |
| `emmeans(fit, ~ A \| B)` (emmeans) | `emmeans(fit, "~ A \| B")` (`/emmeans`) |
| `pairs(emm, adjust = "bonferroni")` | `emmSummary(pairs(emm), { adjust: "bonferroni" })` |
| `contrast(emm, "trt.vs.ctrl", ref = 2)` | `contrast(emm, "trt.vs.ctrl", { ref: 2 })` |
| `summary(emm, type = "response")`, `confint(emm)` | `emmSummary(emm, { type: "response" })`, `emmConfint(emm)` |
| `emmeans(fit, ~ A, at = list(x = 2), weights = "proportional")` | `emmeans(fit, "A", { at: { x: [2] }, weights: "proportional" })` |
| `emmeans(lmerfit, ~ A, lmer.df = "satterthwaite")` | `emmeans(lmerfit, "A", { lmerDf: "satterthwaite" })` |
| `emtrends(fit, ~ A, var = "x")`, `joint_tests(fit)` | `emtrends(fit, "A", { var: "x" })`, `jointTests(fit)` |
| `test(pairs(emm), joint = TRUE)`, `regrid(emm)` | `emmTest(pairs(emm), { joint: true })`, `regrid(emm)` |

データフレームは列のオブジェクト (`{ y: [...], x: [...] }`) です。`null` か `NaN` が欠測値です。文字列と真偽値は因子に
なります。
式の変数に欠測値のある行は当てはめから除かれ (R の `na.omit`)、当てはめの `naAction` に記録されます。当てはめの関数と
検定の formula の形では、オプション `naAction` (`"omit"`・`"exclude"`・`"fail"`、R の `na.action`) で選べます
([分析の手引きの 14 章](guide/14-missing-values.md))。

## safe prediction

`poly()`・`scale()`・`ns()`・`bs()`・`factor()` はデータから学びます: 多項式の係数、中心と尺度、節点、水準。新しいデータでの
予測は、新しい行から計算し直さず、当てはめたデータから学んだ値を使います。当てはめで見ていない因子の水準はエラー
(`factor factor(cyl) has new level 5`)、欠測値のある行の予測は `NaN` です。

```js
const s = lm("y ~ scale(x)", data);
predict(s, { x: [5] }).fit; // (5 − the mean of the fitted x) / their sd, through the fitted line
```

関数は値のあるすべての行から学びます。ほかの変数の欠測で除かれる行も含みます (R は行を除く前に評価します)。

**R と違って**、別の呼び出しの中の呼び出し (`I(scale(x)^2)`・`log(poly(x, 2))`) も学んだ値を使い回します。R は内側の
呼び出しを新しいデータから計算し直すので、予測が新しいデータのほかの行に左右されます。

## 生存時間の式

`Surv(time, status)`: status は 0/1、1/2 (最大の値が 2 のとき 2 が事象)、真偽値、または `status == 2` のような式。
ほかの値は欠測にして R と同じ警告を出します (生存時間の関数の配列の形も同じ符号化を読み、ほかの値ではエラーになります)。`Surv(start, stop, status)` は計数過程のデータです (coxph・survfit)。

- `strata(g)` (1 つ以上の変数を交差。複数の項も交差): 係数にならない。coxph は層ごとの基準ハザード、survreg は層ごとの
  尺度。層の名前は R と同じ: `"sex=1"`、`"sex=1, ph.ecog=0"`。
- `cluster(id)`: coxph の頑健な分散 (オプション `cluster` と同じ)。
- survfit の曲線の名前も R と同じ: `"sex=1"`、`"sex=1, ph.ecog=0"` (現れる組み合わせ)、`"factor(sex)=1"`、
  `"strata(sex)=sex=1"`。

```js
import { coxph, survfit } from "@numero-uno-jpn/rstats";
const d = { time: [5, 3, 8, 1, 9, 4, 7, 2], status: [2, 2, 1, 2, 1, 2, 1, 2], age: [61, 70, 55, 74, 58, 66, 60, 72], sex: [1, 1, 1, 2, 2, 2, 1, 2] };
coxph("Surv(time, status) ~ age + strata(sex)", d).strataNames; // ["sex=1", "sex=2"]
survfit("Surv(time, status) ~ sex", d).table.rowNames;          // ["sex=1", "sex=2"]
```

## R との違い

- 入れ子の呼び出しも予測で safe です (上)。
- 基底は x の単位によりません: `poly`・`scale`・`ns`・`bs` は x × 1e300、x × 1e-300、1e15 + x でも x と同じ係数を返します。
  R はそこでエラーで止まるか、NA や NaN を返すか、桁を失います。
- 式の変数がない新しいデータはエラーです (`object 'x' not found`)。R は当てはめた変数を式の環境から取ります。
- 境界の節点の外に節点を与えた `bs()`: 当てはめ値は R と同じですが、係数は別の基底のものです。
- 対応しないもの: survreg の `cluster()`、層や計数過程のデータのある Cox の fit への `survfit`、オフセットを取らない fit
  (lmer・rlm・rq・multinom・betareg・tobit・manova: エラーで知らせます) の `offset()`、呼び出しのある `aggregate()`
  (列を取ります)。
