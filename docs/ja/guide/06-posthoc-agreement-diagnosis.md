# 分析の手引き 6: 順位検定の後の事後検定、一致度と診断精度

[English](../../guide/06-posthoc-agreement-diagnosis.md) | 日本語

> この文書は [英語版](../../guide/06-posthoc-agreement-diagnosis.md) の訳です。内容が食い違うときは英語版が正です。

順位検定で群に差があると分かったら、次はどの群の間かを知りたくなります。用量反応の研究では、どの用量から効果が現れるかを
調べます。評定者や測定器は一致の程度で、診断のマーカーは精度で比べ、それを基に研究を計画します。R では PMCMRplus・
DescTools・irr・BlandAltmanLeh・pROC・qcc を使います。rStats.js では `@numero-uno-jpn/rstats/tests`、`/descriptive`、
`/plot` に同じものがあります。データは R の `InsectSprays` と `PlantGrowth`、`friedman.test` のヘルプの `RoundingTimes`、
`williamsTest` のヘルプの用量の例、irr の `anxiety`、pROC の `aSAH`、qcc の `pistonrings` です。

(以下の数値はすべて R 4.6.2 (PMCMRplus 1.9.12、irr 0.85、DescTools 0.99.60、pROC 1.19.1) の値で、rStats.js が同じ値を
返すことを `test/guide06.test.ts` が確かめています。データは `test/fixtures/guide06.json` にあります。)

```js
import {
  kruskalTest, kwAllPairsConoverTest, kwAllPairsNemenyiTest, kwAllPairsDunnTest, kwManyOneConoverTest, friedmanTest,
  frdAllPairsConoverTest, frdAllPairsNemenyiTest, williamsTest, shirleyWilliamsTest, scheffeTest, scheffePostHoc,
  kendallW, blandAltman, roc, ciAuc, rocTest, varRoc, covRoc, powerRocTest,
} from "@numero-uno-jpn/rstats/tests";
import { qcc, qccGroups, ewma } from "@numero-uno-jpn/rstats/descriptive";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";
import { blandAltmanPlotData, qccPlotData, ewmaPlotData, rocPlotData } from "@numero-uno-jpn/rstats/plot";
```

## 1. Kruskal-Wallis 検定の後: どの群が違うか

6 種類の殺虫剤を各 12 区画に散布したときの虫の数 (`count`、`spray` は A〜F) です。

| R | rStats.js |
| --- | --- |
| `kruskal.test(count ~ spray)` | `kruskalTest(count, spray)` |
| `kwAllPairsConoverTest(count ~ spray, p.adjust.method = "holm")` | `kwAllPairsConoverTest(count, spray, { pAdjustMethod: "holm" })` |
| `kwAllPairsNemenyiTest(count ~ spray)` | `kwAllPairsNemenyiTest(count, spray)` |
| `kwAllPairsDunnTest(count ~ spray, p.adjust.method = "holm")` | `kwAllPairsDunnTest(count, spray, { pAdjustMethod: "holm" })` |
| `kwManyOneConoverTest(count ~ spray, p.adjust.method = "holm")` | `kwManyOneConoverTest(count, spray, { pAdjustMethod: "holm" })` |

```js
kruskalTest(count, spray);  // H = 54.691 (自由度 5)、p = 1.5e-10
const c = kwAllPairsConoverTest(count, spray, { pAdjustMethod: "holm" });
c.pValue;  // 行は B〜F、列は A〜E: C-A 4.8e-13、D-C 0.0085、E-C 0.34、F-A 1、…
kwAllPairsNemenyiTest(count, spray).pValue;  // C-A 2.8e-5、D-C 0.56、E-C 0.94、…
```

平均の虫の数は C・D・E (2.1、4.9、3.5) と A・B・F (14.5、15.3、16.7) の 2 組に分かれます。順位の残差の変動を使う Conover の
検定は 3 つの中で最も検出力が高く、Holm の調整でも D と C を分けます (0.0085)。Nemenyi の検定 (0.56) と Dunn の検定
(0.59) では分かれません。単一段階の形 (`pAdjustMethod` を省略) はスチューデント化範囲を使います。`kwManyOneConoverTest`
は各殺虫剤を最初の群 (A、対照) と比べます。`pAdjustMethod: "single-step"` では同時確率を厳密に計算します (R は乱数で積分
するので、最後の桁が実行ごとに変わります)。

## 2. Friedman 検定の後: ブロックの中の比較

1 塁を回る 3 つの方法を、各選手 (ブロック) が 3 つとも走った時間です (`RoundingTimes`、22 × 3)。

| R | rStats.js |
| --- | --- |
| `friedman.test(RoundingTimes)` | `friedmanTest(rt)` |
| `frdAllPairsConoverTest(RoundingTimes, p.adjust.method = "holm")` | `frdAllPairsConoverTest(rt, { pAdjustMethod: "holm" })` |
| `frdAllPairsNemenyiTest(RoundingTimes)` | `frdAllPairsNemenyiTest(rt)` |

```js
friedmanTest(rt);                                        // 11.143 (自由度 2)、p = 0.0038
frdAllPairsConoverTest(rt, { pAdjustMethod: "holm" }).pValue;  // 2-1 0.30、3-1 0.0021、3-2 0.025
frdAllPairsNemenyiTest(rt).pValue;                       // 0.64、0.0044、0.061
```

wide angle (3) はどちらの検定でも round out (1) より速く、narrow angle (2) との差は Conover の検定でだけ有意です。縦長の
データも使えます: `frdAllPairsConoverTest(y, groups, blocks)`。

## 3. 用量と反応: どの用量から効くか

Williams の検定は反応が用量とともに減らないと仮定し、最も高い用量から順に対照と比べます。Shirley の版は順位を使います。

| R | rStats.js |
| --- | --- |
| `williamsTest(x ~ g)` | `williamsTest(x, g)` |
| `shirleyWilliamsTest(x ~ g, alternative = "greater")` | `shirleyWilliamsTest(x, g, { alternative: "greater" })` |

```js
const w = williamsTest(x, g);  // g: "0" (対照)、"I"、"II"
w.statistic;  // [1.3568, 2.9495]
w.critValue;  // [1.7823, 1.873]: 用量 II は臨界値を超え、用量 I は超えない
shirleyWilliamsTest(x, g, { alternative: "greater" }).statistic;  // [1.1489, 2.2627]、臨界値は [1.6449, 1.716]
```

したがって効果のある最も低い用量は II です。p 値はありません。R と同じく、α = 0.05 の Williams の表 (自由度で補間し、
群の大きさの違いを補正した値) と統計量を比べます。p 値が必要なら、`shirleyWilliamsTest(x, g, { method: "boot" })` が
データを並べ替えて求めます (R と同じ値にするには先に `setSeed` を呼びます)。

## 4. 任意の対比に使える Scheffé の方法

等分散の正規データ (`PlantGrowth`: 対照と 2 つの処理) で、Scheffé の方法はすべての対比を同時に扱うので、データを見てから
選んだ対比でも誤りの率を保てます。

| R | rStats.js |
| --- | --- |
| `scheffeTest(weight ~ group)` | `scheffeTest(weight, group)` |
| `ScheffeTest(weight, group, contrasts = cbind(c(1, -0.5, -0.5), c(0, 1, -1)))` | `scheffePostHoc(weight, group, { contrasts: [[1, 0], [-0.5, 1], [-0.5, -1]] })` |

```js
scheffeTest(weight, group).pValue;  // trt1-ctrl 0.42、trt2-ctrl 0.23、trt2-trt1 0.016
const s = scheffePostHoc(weight, group, { contrasts: [[1, 0], [-0.5, 1], [-0.5, -1]] });
s.names;                // ["ctrl-trt1,trt2", "trt1-trt2"]
s.diff; s.lower; s.upper;  // -0.0615 (-0.6868 から 0.5638)、-0.865 (-1.5871 から -0.1429)
```

2 つの処理は互いに異なり、どちらも対照とははっきりとは異なりません。

## 5. 一致度: 評定者と測定器

| R | rStats.js |
| --- | --- |
| `irr::kendall(anxiety, correct = TRUE)` | `kendallW(anxiety, { correct: true })` |
| `bland.altman.stats(a, b)` | `blandAltman(a, b)` |
| `bland.altman.plot(a, b, conf.int = 0.95)` | `blandAltmanPlotData(blandAltman(a, b))` |

```js
kendallW(anxiety, { correct: true });  // W_t = 0.53966、χ² = 30.760 (自由度 19)、p = 0.043
const b = blandAltman(a, b2);
[b.lowerLimit, b.meanDiff, b.upperLimit];  // [-1.1824, -0.425, 0.33238]
b.meanDiffConfInt;                         // [-0.67052, -0.17948]: 系統的な差
```

Kendall の W は、3 人の評定者が 20 人の対象をどれだけ同じ順に並べるかを測ります (評定の同順位を補正)。2 つの測定器の
Bland-Altman 分析では、2 つ目は平均して 0.43 高く測り (平均の差の区間は 0 を含まない)、差の 95 % は一致の限界 −1.18 から
0.33 に入ります。`blandAltmanPlotData` は、点と 3 本の線とその区間を、どの描画ライブラリにも渡せる形で返します。

## 6. 診断精度: マーカーの比較と研究の計画

くも膜下出血の後の予後不良の 2 つのマーカーです (`aSAH`: 良好 72 人、不良 41 人)。

| R | rStats.js |
| --- | --- |
| `roc(outcome, s100b)`、`ci.auc(r1)` | `roc(outcome, s100b)`、`ciAuc(r1)` |
| `roc.test(r1, r2)` | `rocTest(r1, r2)` |
| `ci.auc(roc(..., partial.auc = c(1, 0.9), partial.auc.correct = TRUE), boot.n = 500)` | `ciAuc(r1, { partialAuc: [1, 0.9], correct: true, bootN: 500 })` |
| `roc.test(r1, r2, method = "specificity", specificity = 0.9)` | `rocTest(r1, r2, { method: "specificity", specificity: 0.9 })` |
| `var(r1)`、`cov(r1, r2)` | `varRoc(r1)`、`covRoc(r1, r2)` |
| `power.roc.test(r1, r2, power = 0.8)` | `powerRocTest(r1, r2, { power: 0.8 })` |

```js
const r1 = roc(outcome, s100b), r2 = roc(outcome, ndka);
r1.auc; r2.auc;          // 0.73137、0.61196
ciAuc(r1).confInt;       // [0.63012, 0.83262] (DeLong)
rocTest(r1, r2);         // Z = 1.3908、p = 0.16 (対応のある DeLong)
setSeed(1);
ciAuc(r1, { partialAuc: [1, 0.9], correct: true, bootN: 500 });  // 0.64609、区間 0.57544 から 0.73026
setSeed(2);
rocTest(r1, r2, { method: "specificity", specificity: 0.9, bootN: 500 });  // D = 1.4183、p = 0.16
powerRocTest(r1, r2, { power: 0.8 }).ncases;   // この差を検出するには症例 158.08 (対照 277.61)
powerRocTest({ auc: 0.75, power: 0.9 }).ncases;  // AUC 0.75 を 0.5 と比べるには症例 25.023
```

S100B は NDKA より良さそうですが、この研究では示せません。検出力 80 % には予後不良の患者が約 160 人必要です。部分 AUC
(McClish の補正で標準化) は、確定診断に効く特異度の高い領域をまとめた値で、その区間はブートストラップで求めます
(`setSeed` の後は R の乱数列に従います)。`varRoc` と `covRoc` は、DeLong (0.0026687、−0.00075616)、ブートストラップ、
Obuchowski の二正規の分散を返します。

## 7. 管理図

ピストンリングの直径 (1 標本に 5 個) です。25 標本で管理限界を決め、新しい 15 標本をそれに照らします。

| R | rStats.js |
| --- | --- |
| `d <- qcc.groups(diameter, sample)` | `const d = qccGroups(diameter, sample).groups` |
| `qcc(d[1:25, ], type = "xbar", newdata = d[26:40, ])` | `qcc(d.slice(0, 25), { type: "xbar", newdata: d.slice(25) })` |
| `ewma(d[1:25, ], newdata = d[26:40, ])` | `ewma(d.slice(0, 25), { newdata: d.slice(25) })` |
| `plot(q)` | `qccPlotData(q)` |

```js
const q = qcc(d.slice(0, 25), { type: "xbar", newdata: d.slice(25) });
q.center; q.limits;       // 74.001、LCL 73.988、UCL 74.014
q.violations;             // 限界の外: 標本 37、38、39。連の違反: 40
ewma(d.slice(0, 25), { newdata: d.slice(25) }).violations;  // 37、38、39、40
```

新しいデータの終わり近くで工程が管理から外れています。`qccPlotData(q)` は、各点とその状態 (管理内・限界の外・連の違反)、
中心と限界、新しいデータの始まりを返します。`cusumPlotData` と `ewmaPlotData` は残りの 2 つの管理図について同じことを
します。

---

前: [5. メタ分析](05-meta-analysis.md) · [目次](README.md) · 次: [7. 影響の診断、分割表、主成分と 2 つの分布](07-influence-tables-components.md)
