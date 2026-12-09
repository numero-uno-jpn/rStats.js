# 分析の手引き 12: 結果の表示

[English](../../guide/12-printing-results.md) | 日本語

> この文書は [英語版](../../guide/12-printing-results.md) の訳です。内容が食い違うときは英語版が正です。

R はどの結果も読みやすい形で表示します。`t.test(x, y)` と打てば、検定が数行の文字で出ます。rStats.js の結果は
ただのオブジェクトで、`console.log` は持っている形のまま出します。`@numero-uno-jpn/rstats/format` の `format` と
`print` は読みやすい形にします。言語は英語、日本語、または独自の言語です。R の並べ方を一字一句写すのではなく、R と同じ
ように手軽に結果を表示できることを目指しています。データは R の `sleep` (`extra1` と `extra2`、2 つの薬の睡眠の増加)・`women` (`height` と `weight`)・
`PlantGrowth` (`weight` と `group`) です。

(下の出力がどれも `format` の出力と同じであることを `test/guide12.test.ts` が確かめています。)

```js
import { tTest, lm, TukeyHSD } from "@numero-uno-jpn/rstats";
import { format, print, localeJa, toBlocks } from "@numero-uno-jpn/rstats/format";
```

## 1. 検定

`sleep` の 2 つの薬の睡眠の増加。`print(t)` は同じ文字をコンソールに書きます。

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

## 2. 日本語で

言語の辞書は `locale` で渡します。`localeJa()` は日本語の語 (ラベル・文・検定の手法名) を返します。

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

ほかの 6 言語は `@numero-uno-jpn/rstats/locales` にあります (1.40.0): `localeZh` (中国語、簡体字)、`localeKo` (韓国語)、
`localeEs` (スペイン語)、`localeDe` (ドイツ語)、`localeFr` (フランス語)、`localePt` (ポルトガル語、ブラジル)。機械翻訳し、
jamovi の訳の語と照合しました。辞書にない語は英語で出ます。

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

## 3. 当てはめたモデル

当てはめたモデルは、係数の表と主な統計量で出ます。長いベクトル (残差・当てはめ値) と内部の部分は、最後に名前だけを
並べます。`{ full: true }` でそれらも出ます。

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

Not shown: residuals, fittedValues, rank, intercept, qr, x, rows, response, assign, termLabels, order, variables, factors, y, effects, aov (format(x, { full: true }) shows them)
```

## 4. ほかの結果

900 の関数ごとに並べ方を作ってはいません。専用の並べ方のない結果は、いくつかの規則に沿ってプロパティごとに出ます。
名前の配列 (`names`・`coefNames`・`levels` など) は同じ長さのベクトルの行に名前を付け、同じ長さのベクトルは 1 つの表に
まとまります。次は `PlantGrowth` の 3 群の Tukey の比較です。

```js
format(TukeyHSD(weight, group));
```

```text
           i  j  difference    lower   upper  adjusted p-value
trt1-ctrl  2  1      -0.371   -1.062  0.3202            0.3909
trt2-ctrl  3  1       0.494  -0.1972   1.185             0.198
trt2-trt1  3  2       0.865   0.1738   1.556           0.01201
```

検定、検出力の計算、線形・一般化線形・混合モデル、Cox モデル、生存曲線とログランク検定、metafor のモデル、推定周辺
平均、ARIMA、主成分には、R に近い専用の並べ方があります。

## 5. Markdown

`{ as: "markdown" }` で Markdown になります。報告書やページに使えます。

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

## 6. 独自の言語

言語は 4 つの辞書のオブジェクトです。`labels` (プロパティの名前)、`messages` (`{差し込み}` のある文)、`terms` (検定の
手法名など、結果が持つ英語の文字列)、それに任意の `explain` です。辞書にない語は英語から取るので、小さく始められます。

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

## 7. 独自の描画のためのブロック

`toBlocks` は `format` が描画する形を返します。見出し・行・項目・表で、文字はまだ辞書の鍵のままです。言語に依らないので、
アプリケーションは HTML などで自由に描画できます。

```js
toBlocks(t).slice(0, 2);
```

```text
[{"type":"title","text":{"term":"Welch Two Sample t-test"}},{"type":"line","text":{"join":["t = -1.861","df = 17.78",{"join":[{"label":"pValue"}," = ","0.07939"],"sep":""}],"sep":", "}}]
```

## 8. 説明

`{ explain: true }` は検定の各部分の意味を足します (API リファレンスの説明から。英語と日本語)。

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
