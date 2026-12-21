# 分析の手引き 1: 群の比較

[English](../../guide/01-comparing-groups.md) | 日本語

> この文書は [英語版](../../guide/01-comparing-groups.md) の訳です。内容が食い違うときは英語版が正です。

t 検定から分散分析、共変量による調整まで、R と rStats.js を並べて示します。データは R の例のデータ 2 つです:
`ToothGrowth` (モルモット 60 匹の歯の長さ `len`、補給物 `supp` は "OJ" か "VC"、量 `dose` は 0.5・1・2 mg/日) と、
`mtcars` の 4 列 (燃費 `mpg`、変速機 `am` は 0 が自動・1 が手動、重さ `wt` は 1000 ポンド単位、馬力 `hp`)。JavaScript では
データは列のオブジェクトです:

```js
const tg = { len: [4.2, 11.5, 7.3 /* ... 60 values */], supp: ["VC", "VC", "VC" /* ... */], dose: [0.5, 0.5, 0.5 /* ... */] };
```

(以下の数はすべて R 4.6.2 のもので、rStats.js が同じ値を返すことを `test/guide01.test.ts` が確かめます。データは
`test/fixtures/guide01.json` にあります。)

## 1. 2 群: t 検定

2 つの補給物で歯の長さの平均は違うか。平均は 20.66 (OJ) と 16.96 (VC) です。

| R | rStats.js |
| --- | --- |
| `t.test(len ~ supp, data = tg)` | `tTest("len ~ supp", tg)` |
| `t.test(len ~ supp, data = tg, var.equal = TRUE)` | `tTest("len ~ supp", tg, { varEqual: true })` |

```js
import { tTest } from "@numero-uno-jpn/rstats";
const t = tTest("len ~ supp", tg);
t.statistic; // 1.9153 (Welch の t)
t.parameter; // 55.309 (自由度)
t.pValue;    // 0.060635
t.confInt;   // [-0.17102, 7.5710] (差 OJ − VC)
```

Welch の検定 (既定、R と同じ) は等分散を仮定しません。`varEqual: true` で Student の検定です (t = 1.9153、df = 58、
p = 0.060393)。差の 95% 信頼区間は 0 を含みます: 5% 水準ではデータは差を示しません。

**正規性を仮定しない**なら Wilcoxon の順位和 (Mann-Whitney) 検定:

| R | rStats.js |
| --- | --- |
| `wilcox.test(len ~ supp, data = tg, exact = FALSE)` | `wilcoxTest("len ~ supp", tg, { exact: false })` |

W = 575.5、p = 0.064491 (`exact: false`: 連続修正つきの正規近似。同順位があるときは R もこれを使います)。

## 2. 3 群以上: 一元配置分散分析

長さは量によるか。`factor(dose)` は R と同じく、式の中で数の列を因子にします。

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

Bartlett の等分散の検定: K² = 0.66547、p = 0.71696。F = 67.42 (自由度 2 と 57): 量は効いています。Tukey の区間
(5.90〜12.36、12.27〜18.72、3.14〜9.59) は 0 を含みません: どの 2 つの量も違います。順位による Kruskal-Wallis の検定も
同じ結論です (χ² = 40.669、df 2、p = 1.4752e-9)。

(Tukey の検定の小さな調整済み p 値は違います: R のスチューデント化された範囲の分布は 8 桁ほどの精度で
([R との違い](../differences-from-r.md))、rStats.js は高精度の値に合います。"1-0.5" で R は 2.0023e-8、rStats.js は
2.0012e-8、"2-0.5" で R は 1.12e-11、rStats.js は 4.4e-16。どれもどの水準よりはるかに小さい値です。)

## 3. 2 つの要因: 二元配置分散分析

| R | rStats.js |
| --- | --- |
| `summary(aov(len ~ supp * factor(dose), data = tg))` | `aovSummary(aov("len ~ supp * factor(dose)", tg))` |

```js
const two = aovSummary(aov("len ~ supp * factor(dose)", tg));
two.rowNames;                     // ["supp", "factor(dose)", "supp:factor(dose)", "Residuals"]
two.table.map((row) => row[3]);   // [15.572, 92.000, 4.1070, NaN] (F。NaN は R の NA)
```

補給物 (F = 15.57、p = 0.00023)、量 (F = 92.0、p = 4.0e-18)、その交互作用 (F = 4.11、p = 0.022) のどれも効いています:
補給物の差は量によって変わります。平方和は R の `summary(aov)` と同じ逐次 (タイプ I) のものです。タイプ II や III は
`car::Anova` と同じ `Anova(fit, { type: 2 })` です。

## 4. 共変量による調整 (共分散分析)

手動の車は燃費がよいか。調整しなければ、手動の車は 1 ガロンあたり 7.24 マイル多く走ります。しかし手動の車は軽くもあります。
重さで調整すると:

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

同じ重さなら、手動と自動はほとんど違いません (−0.024 マイル/ガロン、95% 区間 −3.18〜3.14、p = 0.988)。調整前の差は
重さから来ていました (1000 ポンドあたり 5.35 マイル/ガロン少ない)。

## 5. 式の中の変換と曲線

対数の尺度で、重さに曲線を入れたモデルと、元の尺度に戻した予測:

| R | rStats.js |
| --- | --- |
| `fit3 <- lm(log(mpg) ~ factor(am) + poly(wt, 2), data = mt)` | `const fit3 = lm("log(mpg) ~ factor(am) + poly(wt, 2)", mt)` |
| `exp(predict(fit3, newdata = data.frame(am = c(0, 1), wt = 3)))` | `predict(fit3, { am: [0, 1], wt: [3, 3] }).fit.map(Math.exp)` |

```js
const fit3 = lm("log(mpg) ~ factor(am) + poly(wt, 2)", mt);
fit3.coefNames; // ["(Intercept)", "factor(am)1", "poly(wt, 2)1", "poly(wt, 2)2"]
predict(fit3, { am: [0, 1], wt: [3, 3] }).fit.map(Math.exp); // [20.747, 18.892]
```

予測は、新しい 2 行からではなく、当てはめた重さの直交多項式を使います (R の safe prediction)。式に書けるものは
[モデル式](../formulas.md) を見てください。

---

[目次](README.md) · 次: [2. モデルと推定周辺平均](02-models-and-means.md)
