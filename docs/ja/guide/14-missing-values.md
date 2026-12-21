# 分析の手引き 14: 欠測値と naAction

[English](../../guide/14-missing-values.md) | 日本語

> この文書は [英語版](../../guide/14-missing-values.md) の訳です。内容が食い違うときは英語版が正です。

JavaScript には `NA` がありません。rStats.js はどこでも `NaN` を欠測値として扱い (データフレームの列では `null` も)、R が `NA` を
返す所では `NaN` を返します。それ以外は R に従います: ベクトルの統計量は、除くよう指示しない限り欠測値を伝え、検定は標本の
欠測値を除き、モデルは欠測のある行を除きます。1.43.0 から、当てはめの関数は `naAction` (R の `na.action`) を受けます:
`"omit"` (既定)、`"exclude"` (行ごとの出力を入力の行に戻して埋める)、`"fail"`。データは R の `airquality` です: 1973 年 5 月〜9 月
のニューヨークの日ごとの大気の状態で 153 日、`Ozone` に 37、`Solar.R` に 7 の欠測値があります。

(以下の数はすべて R 4.6.2 のもので、rStats.js が同じ値を返すことを `test/guide14.test.ts` が確かめます。データは
`test/fixtures/guide14.json` にあります。)

```js
import { mean, tTest, kruskalTest, lm, lmRstandard, naResid } from "@numero-uno-jpn/rstats";
import { format, localeJa } from "@numero-uno-jpn/rstats/format";
```

欠測値は `NaN` (`Number.NaN`) で書きます。`/io` でファイルから読んだ列や JSON から読んだ列には `null` が入ることがあり、
データフレームを受ける関数はそれも欠測値として扱います。

選択肢はデータではありません。`null` や `NaN` を与えた選択肢はそこでの R の `NA` で、エラーになります (`option 'eps' of
naiveBayesPredict is NaN (R's NA); leave it out for its default`)。R の多くの関数も `NA` の引数で止まります。既定値にするには
選択肢を省いてください。分布の母数は `NaN` のままで、結果に伝わります (`dnorm(1, { mean: NaN })` は `NaN`。R の
`dnorm(1, mean = NA)` が `NA` であるのと同じ)。`NaN` に意味のある少数の選択肢 (`approx` の `yleft` など) も同じです。
位置で与える数 (`seq(null, 5)` や `ma(x, NaN)` など) も同じく、R の `NA` のように `NaN` が結果に伝わる所を除いてエラーです
(`argument 'order' is NaN (R's NA)`)。(`null` は 1.44.3、`NaN` は 1.44.5、位置の引数は 1.44.4 と 1.44.6 から。)

## 1. ベクトルの統計量

| R | rStats.js |
| --- | --- |
| `mean(airquality$Ozone)` | `mean(aq.Ozone)` |
| `mean(airquality$Ozone, na.rm = TRUE)` | `mean(aq.Ozone, { naRm: true })` |

```js
mean(aq.Ozone);                  // NaN (R は NA)
mean(aq.Ozone, { naRm: true });  // 42.129 (観測のある 116 日)
```

R と同じく、`naRm` (R の `na.rm`) で除かない限り欠測値は結果に伝わります。`sum`・`mean`・`variance` などの記述統計が
この選択肢を受けます。

## 2. 検定は標本の欠測値を除く

| R | rStats.js |
| --- | --- |
| `t.test(Ozone[Month == 5], Ozone[Month == 8])` | `tTest(may, august)` |

```js
tTest(may, august);  // t = -4.0749、df = 39.279、p = 0.00021686 (どちらの月も観測のある日は 26 日)
```

## 3. 群ラベルの欠測

値とその群を渡す形では、群ラベルが欠測の観測を除きます (R が因子の `NA` を除くのと同じ)。ラベルは `NaN` で書きます。
`null` (JSON から: `JSON.stringify` は `NaN` を `null` にします) は型の外ですが、実行時には同じに扱います。1.43.0 より前は、
`null` のラベルが 1 つの群として数えられていました (自由度が 1 多くなる)。

| R | rStats.js |
| --- | --- |
| `month[c(1, 40, 80)] <- NA` のうえで `kruskal.test(Temp, month)` | その日を `NaN` にして `kruskalTest(aq.Temp, month)` |

```js
kruskalTest(aq.Temp, month);  // 統計量 71.747、自由度 4、p 9.7051e-15 (5 か月の 150 日)
```

## 4. モデルは欠測のある行を除き、`"exclude"` は行ごとの出力を埋める

| R | rStats.js |
| --- | --- |
| `fit <- lm(Ozone ~ Solar.R + Wind + Temp, airquality)` | `const fit = lm("Ozone ~ Solar.R + Wind + Temp", aq)` |
| `na.action(fit)` | `fit.naAction.omitted` (0 から数える: R の 5 行目は 4) |
| `fe <- update(fit, na.action = na.exclude)` | `const fe = lm("Ozone ~ Solar.R + Wind + Temp", aq, { naAction: "exclude" })` |
| `residuals(fe)`、`fitted(fe)`、`predict(fe)` | `naResid(fe, fe.residuals)`、`naResid(fe, fe.fittedValues)` |
| `rstandard(fe)` | `lmRstandard(fe)` |

```js
fit.coefficients;              // [-64.342, 0.059821, -3.3336, 1.6521]
fit.naAction;                  // { type: "omit", omitted: [4, 5, 9, 10, 24, ...] (42 行), nInput: 153 }
fit.residuals.length;          // 111: 使った行ごとに 1 つ
format(fit);                   // ... "n = 111 (42 rows left out for missing values: ...)"

naResid(fe, fe.residuals);     // 153 個: [7.9545, 1.0013, -12.823, -0.47523, NaN, NaN, -9.2614, 25.950, ...]
lmRstandard(fe);               // [0.38373, 0.047848, -0.60997, -0.023289, NaN, NaN, -0.45255, 1.2542, ...]
naResid(fe, fe.fittedValues);  // [33.045, 34.999, 24.823, 18.475, NaN, NaN, 32.261, -6.9499, ...]
```

当てはめそのものは `"omit"` と `"exclude"` で同じです。`"exclude"` は行ごとの出力を入力の行にそろえ、除いた行を `NaN` に
するだけです。残差や当てはめ値をデータに戻すときに必要になります。結果のフィールド (`fit.residuals`、`fit.fittedValues`) は
R の `fit$residuals` と同じく使った行ごとに 1 つのままで、行ごとの値を返す関数 (`lmRstandard`、`lmHatvalues`、`glmResiduals`、
`newdata` なしの `glmPredict`、影響の指標) が埋めた値を返し、そのほかのフィールドは `naResid` で埋められます。R と同じく、
てこ比と dfbetas は 0 で、ほかは `NaN` で埋めます。`newdata` に対する予測は埋めません。

## 5. `"fail"`

| R | rStats.js |
| --- | --- |
| `lm(Ozone ~ Solar.R + Wind + Temp, airquality, na.action = na.fail)` | `lm(..., aq, { naAction: "fail" })` |

モデルの変数に欠測値があると、どちらも "missing values in object" で止まります。データがそろっていることの確認に使えます。

## 6. 式の形の検定

式の形の検定は、R の式のメソッドが `na.action` を受けるのと同じく、`naAction: "omit"` (既定) または `"fail"` を受けます:

```js
tTest("Ozone ~ Month", mayAndAugust);                       // t = -4.0749、df = 39.279 (2 節と同じ)
tTest("Ozone ~ Month", mayAndAugust, { naAction: "fail" });  // エラー: "missing values in object"
```

rStats.js と R で欠測値の扱いが違う所 (たとえば R が `NA` と表示する所が `NaN` になる) は、
[R との違い](../differences-from-r.md) に一覧があります。

## 7. 使った観測と除いた観測: `dataUsage`

1.46.0 から、すべての検定と当てはめ、当てはめから作る結果は、どの観測を使いどの観測を除いたかを、フィールド `dataUsage`
(R のオブジェクトではありません) で報告します。数える単位 (`unit`)、与えた単位の数 (`nInput`) と使った数 (`nUsed`)、
除いた単位を理由と変数ごとに 0 始まりの行の番号つきで (`dropped`。標本や群ごとの数は `parts`) 持ちます。`format` は、
R の行 "(42 observations deleted due to missingness)" の代わりに、最後の 1 行でこれを示します。

| R | rStats.js |
| --- | --- |
| `nobs(fit)` | `fit.dataUsage.nUsed` |
| `na.action(fit)` | `fit.dataUsage.dropped` (理由と変数ごと) |

```js
fit.dataUsage.nUsed;                    // 111 (R の nobs(fit))、nInput は 153
fit.dataUsage.dropped;                  // 欠測: Ozone と Solar.R の 2 行、Solar.R だけの 5 行、Ozone だけの 35 行
format(fit);                            // ... "n = 111 (42 rows left out for missing values: 2 rows in Ozone and Solar.R, 5 rows in Solar.R, 35 rows in Ozone)"
format(fit, { locale: localeJa() });    // ... "n = 111 (欠測で 42 行を除外: Ozone・Solar.R 2 行、Solar.R 5 行、Ozone 35 行)"
tTest(may, august).dataUsage;           // nInput 62、nUsed 52: x (5 月) の欠測 5、y (8 月) の欠測 5。parts は x と y
kruskalTest(aq.Temp, month).dataUsage;  // 153 のうち nUsed 150: 群ラベルの欠測で 3 行 ("missingLabel")
```

単位はふつう行です。対応のある検定では対、Friedman と Quade の検定ではブロック、メタ分析では研究、度数の表ではセル、
成功数と試行数の群 (`propTest`) では群です。重み 0 の行は、当てはめには残りますが、R の `nobs()` と同じく `nUsed` には
数えません。Cox モデルの `nUsed` は使った行の数 (R の `fit$n`) で、事象の数である R の `nobs()` ではありません。
