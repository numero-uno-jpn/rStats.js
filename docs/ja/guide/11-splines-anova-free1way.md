# 分析の手引き 11: スプライン、分散分析の表、free1way、抵抗性のある方法

[English](../../guide/11-splines-anova-free1way.md) | 日本語

> この文書は [英語版](../../guide/11-splines-anova-free1way.md) の訳です。内容が食い違うときは英語版が正です。

rStats.js が R から移す統計の最後の部分です。splines パッケージ (モデルの基底と補間スプライン)、計画された実験の表
(`model.tables`・`se.contrast`、誤差層があっても)、R 4.6 の `free1way` (順位による検定をモデルとして扱い、計画のための
データと検出力もある)、Tukey の抵抗性のある方法 (`medpolish`・`line`)、射影追跡回帰 (`ppr`) です。rStats.js では
`@numero-uno-jpn/rstats/smoothing`・`/regression`・`/tests`・`/descriptive` にあります。データは R の `women`・`npk`・`cars`、
`medpolish` のヘルプの死亡数の表、`free1way` のヘルプの例です。

(以下の数値はすべて R 4.6.2 の値で、rStats.js が同じ値を返すことを `test/guide11.test.ts` が確かめています。データは
`test/fixtures/guide11.json` にあります。)

```js
import { lm, predict, aov, free1way, free1waySummary, free1wayConfint, rfree1way, powerFree1wayTest, wilcoxTest } from "@numero-uno-jpn/rstats/tests";
import { ns, interpSpline, backSpline, predictSpline, ppr } from "@numero-uno-jpn/rstats/smoothing";
import { modelTables, seContrast, replications, line } from "@numero-uno-jpn/rstats/regression";
import { medpolish } from "@numero-uno-jpn/rstats/descriptive";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
```

## 1. スプライン

| R | rStats.js |
| --- | --- |
| `lm(weight ~ ns(height, df = 3), women)` | `lm("weight ~ ns(height, df = 3)", women)` |
| `attr(ns(height, df = 3), "knots")` | `ns(height, { df: 3 }).knots` |
| `isp <- interpSpline(height, weight)`; `predict(isp, x)` | `const isp = interpSpline(height, weight)`; `predictSpline(isp, x)` |
| `predict(backSpline(isp), w)` | `predictSpline(backSpline(isp), w)` |

```js
const fit = lm("weight ~ ns(height, df = 3)", women);  // 内側の節点が 2 つの自然スプライン
ns(women.height, { df: 3 }).knots;           // 62.67、67.33 (身長の 3 分位点)
fit.sigma;                                   // 0.321 ポンド
predict(fit, { height: [60.5, 75] }).fit;    // 121.64、177.46 (データの外側では直線)
const isp = interpSpline(women.height, women.weight);
predictSpline(isp, [60.5, 66.25]).y;         // 121.52、139.81: すべての点を通る
predictSpline(backSpline(isp), [120, 150]).y;  // 60、69: 逆関数、体重に対する身長
```

自然スプラインは境界の節点の外側で直線になるので、75 インチでの予測はあてはめた曲線を直線で延ばしたものです。
`interpSpline` はすべての点を通り、`backSpline` は単調なものの逆関数を返します。基底は x がどんな尺度でも動作します
(R の interpSpline は 1e8 で失敗します)。

## 2. 計画された実験の表

| R | rStats.js |
| --- | --- |
| `model.tables(aov(yield ~ block + N * P * K, npk), "means", se = TRUE)` | `modelTables(fit, npk, { type: "means", se: true })` |
| `se.contrast(fit, list(N == "0", N == "1"))` | `seContrast(fit, [isN0, isN1])` |
| `model.tables(aov(yield ~ N * P * K + Error(block), npk), se = TRUE)` | `modelTables(fitE, npk, { se: true })` |
| `replications(~ . - yield, npk)` | `replications("~ block + N + P + K", npk)` |

```js
const fit = aov("yield ~ block + N * P * K", npk);
const mt = modelTables(fit, npk, { type: "means", se: true });
mt.tables.N.values;        // 52.07、57.68 (窒素なし、あり)
mt.tables["N:P"].values;   // 51.72、59.22、52.42、56.15
mt.se.N; mt.se["N:P"];     // 1.604、2.269: 平均の差の標準誤差
seContrast(fit, [npk.N.map((v) => v === "0"), npk.N.map((v) => v === "1")]);  // 1.604、同じ対比
const fitE = aov("yield ~ N * P * K + Error(block)", npk);
const me = modelTables(fitE, npk, { se: true });
me.se.N; me.se["N:P:K"];   // 1.134 (ブロック内)、5.052 (N:P:K はブロックと交絡している)
```

窒素は区画あたりの収量を 5.6 ポンド上げます。ブロックを誤差層にすると、それぞれの効果は自分が属する層から標準誤差を
とります。N:P:K はブロックと交絡しているので、その効果はブロックの間で推定され、誤差がずっと大きくなります。
`seContrast` は観測値の任意の対比の標準誤差を返し、層があるときは R と同じく対比が届く最後の層を使います。

## 3. free1way: 順位による検定をモデルとして

| R | rStats.js |
| --- | --- |
| `set.seed(29); x <- rfree1way(15, delta = log(3), alloc_ratio = 2)` | `setSeed(29); const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 })` |
| `free1way(y ~ groups, data = x)` | `free1way(x.y, groups)` (群: Control を 1、B を 2) |
| `summary(fw, test = "Permutation")` | `free1waySummary(fw, { test: "Permutation" })` |
| `power.free1way.test(15, delta = log(3), alloc_ratio = 2)` | `powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 })` |

```js
setSeed(29);
const x = rfree1way(15, { delta: Math.log(3), allocRatio: 2 });  // R と同じ乱数: 対照 15、処置 30
const fw = free1way(x.y, x.groups.map((g) => (g === "Control" ? 1 : 2)));
fw.coefficients;                                   // 1.616: 対数オッズ比 (真の値は log 3 = 1.10)
free1waySummary(fw, { test: "Permutation" }).test.pValue;  // 0.00868: Wilcoxon 検定の p 値
free1wayConfint(fw, { test: "Wald" });             // 0.444 から 2.788
powerFree1wayTest(15, { delta: Math.log(3), allocRatio: 2 }).power;  // 0.488
powerFree1wayTest(null, { delta: Math.log(3), power: 0.8 }).n;       // 80 % には 1 群 43
```

free1way のモデルは潜在的な尺度 (ロジットのリンクでは対数オッズ) でのずれなので、Wilcoxon の順位和検定がその並べ替え検定
(同じ p 値 0.00868) になり、ずれとその区間がモデルの推定値になります。ほかのリンクでは van der Waerden・Savage・Lehmann
の検定になります。`rfree1way` は R と同じ乱数の列でモデルからデータを引きます。検出力は期待情報量から正確に計算します
(R はシミュレーションで近似し、シミュレーションを増やすとこの値に近づきます)。`nbins` は長い応答を階級にまとめ、
`MPL_Jeffreys` は尤度に罰則を加えます。

## 4. 抵抗性のある方法

| R | rStats.js |
| --- | --- |
| `medpolish(deaths)` | `medpolish(deaths)` |
| `line(speed, dist)` | `line(speed, dist)` |

```js
const mp = medpolish([[14, 15, 14], [7, 4, 7], [8, 2, 10], [15, 9, 10], [0, 2, 0]]);
mp.overall; mp.row; mp.col;  // 8; 6、-1、0、2、-8; 0、-1、0
line(cars.speed, cars.dist).coefficients;  // -29.33、4.667 (最小二乗: -17.58、3.932)
```

メディアン・ポリッシュは全体 + 行 + 列の効果を中央値であてはめるので、とび離れたセルが 1 つあっても効果は動きません。
Tukey の直線はデータの両端の 3 分の 1 の中央値を通ります。`cars` では最小二乗の直線より傾きが大きく、速い車ほど直線の
予測より止まるまでの距離が長くなることを表しています。

## 5. 射影追跡回帰

| R | rStats.js |
| --- | --- |
| `ppr(x, y, nterms = 2, max.terms = 3)` | `ppr(x, y, { nterms: 2, maxTerms: 3 })` |

```js
// 80 点での y = (a + b)^2 + 0.5 sin(3 (a - b)): 方向 (1, 1) と (1, -1) の 2 つのリッジ関数
const f = ppr(xx, yy, { nterms: 2, maxTerms: 3 });
f.alpha;   // 列はおよそ (0.71, 0.71) と (0.71, -0.71) (符号を除いて)
f.gof;     // 0.035 (R: 0.0351)
```

ppr は y を説明変数の線形結合の滑らかな関数の和で表し、その方向を自分で探します。rStats.js は Friedman の SMART を自前の
平滑化で組み立てています。R は SMART の Fortran を実行し、その結果はデータの順序や同順位で変わるので、両者は大まかにしか
一致しません (ここでは 1 % ほど)。

---

前: [10. スペクトルと状態空間モデル](10-spectra-state-space.md) · [目次](README.md)
