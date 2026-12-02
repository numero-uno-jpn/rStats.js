# 分析の手引き 2: モデルと推定周辺平均

[English](../../guide/02-models-and-means.md) | 日本語

> この文書は [英語版](../../guide/02-models-and-means.md) の訳です。内容が食い違うときは英語版が正です。

モデルを当てはめたあとの問いは、たいてい平均についてです: ほかの因子や共変量で調整した各群の平均、比較の数で補正した群の
差、ロジスティックやポアソンのモデルなら確率や率の尺度での同じもの。R では emmeans パッケージが答え、rStats.js では
`@numero-uno-jpn/rstats/emmeans` に同じ関数があります。データは R の `ToothGrowth`、`mtcars` の 3 列 (`mpg`・`cyl`・`wt`)、
`warpbreaks` (毛糸の切れた数、羊毛 `A`/`B` と張力 `L`/`M`/`H`)、lme4 の `sleepstudy` (18 人の 10 日間の断眠中の反応時間) です。

(以下の数はすべて R 4.6.2 と emmeans 2.0.4 のもので、rStats.js が同じ値を返すことを `test/guide02.test.ts` が確かめます。
データは `test/fixtures/guide02.json` にあります。)

```js
import { lm, glm } from "@numero-uno-jpn/rstats";
import { lmer } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, contrast, emtrends, jointTests, regrid, refGrid, emmSummary, emmTest } from "@numero-uno-jpn/rstats/emmeans";
```

要約は `{ columns, data, messages }` です: `data` は列ごとに 1 つの配列で、名前は R の列名 (`emmean`、`SE`、`df`、`lower.CL`、
`upper.CL`、`t.ratio`、`p.value` など)、`messages` は R の注記 (平均のとり方、調整の方法) です。

## 1. 交互作用のある 2 つの因子

補給物と量による歯の長さを、その交互作用とともに。まず項の検定です:

| R | rStats.js |
| --- | --- |
| `fit <- lm(len ~ supp * factor(dose), data = tg)` | `const fit = lm("len ~ supp * factor(dose)", tg)` |
| `joint_tests(fit)` | `jointTests(fit)` |

supp F(1, 54) = 15.572、p = 0.00023118; dose F(2, 54) = 92.000、p = 4.0463e-18; supp:dose F(2, 54) = 4.107、
p = 0.021860。因子だけで重みが等しいとき、これは III 型の検定 (和が 0 の対比での car の `Anova(fit, type = 3)`) です。

交互作用は量の効果が補給物で違うことを示すので、量は補給物ごとに比べます (`by`):

| R | rStats.js |
| --- | --- |
| `emm <- emmeans(fit, ~ dose \| supp)` | `const emm = emmeans(fit, "~ dose \| supp")` |
| `pairs(emm)` | `emmSummary(pairs(emm))` |

```js
const emm = emmeans(fit, "~ dose | supp");
emmSummary(emm).data.emmean;         // [13.23, 22.70, 26.06, 7.98, 16.77, 26.14]
const pw = emmSummary(pairs(emm));
pw.data.contrast;                    // ["dose0.5 - dose1", "dose0.5 - dose2", "dose1 - dose2", ...] (OJ、次に VC)
pw.data["p.value"];                  // [9.4456e-7, 4.2834e-10, 0.10595, 4.3380e-6, 4.5464e-13, 1.1837e-6]
pw.messages;                         // ["P value adjustment: tukey method for comparing a family of 3 estimates"]
```

OJ では 1 mg から 2 mg への差 (3.36、p = 0.106) ははっきりしませんが、VC ではどの段階も差があります。p 値は補給物ごとに
Tukey の方法で調整しています (3 つの量の族)。ほかの調整: `{ adjust: "bonferroni" }`、`"holm"`、`"sidak"`、`"scheffe"`、
`"mvt"` (多変量 t: 不釣り合いなデータでも厳密)、`"none"` など。

**一方の因子についての平均をもう一方について平均したもの** (`emmeans(fit, ~ supp)`: OJ 20.663、VC 16.963、SE 0.663、df 54)
はセルの平均の等しい重みの平均です ("Results are averaged over the levels of: dose")。交互作用があるときは注意が要ります
(R は "NOTE: Results may be misleading due to involvement in interactions" と注記し、rStats.js はグリッドの `messages` に入れます)。

**交互作用の対比**は差が変わるかを問います: OJ − VC の差は量の段階ごとに変わるか?

| R | rStats.js |
| --- | --- |
| `contrast(emmeans(fit, ~ supp * dose), interaction = c("pairwise", "consec"))` | `contrast(emmeans(fit, "~ supp * dose"), "eff", { interaction: ["pairwise", "consec"] })` |

0.5 mg から 1 mg では差は変わらず (0.68、p = 0.768)、1 mg から 2 mg では 6.01 縮みます (p = 0.0115)。

## 2. 共変量で調整した平均

気筒数による燃費を、車の重さで調整します。素の平均 (26.66、19.74、15.10) には気筒数の効果と重さの効果が混ざっています (8 気筒の
車は重い)。推定周辺平均は同じ重さ、重さの平均 3.21725 で気筒数を比べます:

| R | rStats.js |
| --- | --- |
| `fit2 <- lm(mpg ~ factor(cyl) + wt, data = mt)` | `const fit2 = lm("mpg ~ factor(cyl) + wt", mt)` |
| `emm2 <- emmeans(fit2, ~ cyl)` | `const emm2 = emmeans(fit2, "cyl")` |
| `pairs(emm2)` | `emmSummary(pairs(emm2))` |
| `contrast(emm2, "trt.vs.ctrl", adjust = "sidak")` | `emmSummary(contrast(emm2, "trt.vs.ctrl"), { adjust: "sidak" })` |

```js
const emm2 = emmeans(fit2, "cyl");
emmSummary(emm2).data.emmean;                         // [23.678, 19.422, 17.607] (wt = 3.21725)
emmSummary(pairs(emm2)).data["p.value"];              // [0.012697, 0.0027854, 0.38708] (tukey)
emmSummary(pairs(emm2), { adjust: "bonferroni" }).data["p.value"]; // [0.014154, 0.0029976, 0.57587]
```

重さで調整すると、4 気筒は 6 気筒 (4.26 mpg) とも 8 気筒 (6.07 mpg) とも違いますが、6 気筒と 8 気筒は違いません (1.82、p = 0.387)。
平均のもとのグリッドは `refGrid(fit2)` で見られます (`cyl` の各水準と重さの平均)。`at: { wt: [2.5] }` で重さを決め、
`weights: "proportional"` でセルを頻度で重み付けします。

## 3. 計数: 率と率の比

切れた数のポアソンモデルです。推定値は対数の尺度にあり、`type: "response"` で率になります (対比では率の比: 対数の差は比の対数です):

| R | rStats.js |
| --- | --- |
| `fit3 <- glm(breaks ~ wool * tension, family = poisson, data = wb)` | `const fit3 = glm("breaks ~ wool * tension", wb, { family: "poisson" })` |
| `emm3 <- emmeans(fit3, ~ tension \| wool)` | `const emm3 = emmeans(fit3, "~ tension \| wool")` |
| `summary(emm3, type = "response")` | `emmSummary(emm3, { type: "response" })` |
| `summary(pairs(emm3), type = "response")` | `emmSummary(pairs(emm3), { type: "response" })` |
| `pairs(regrid(emm3))` | `emmSummary(pairs(regrid(emm3)))` |

```js
emmSummary(emm3, { type: "response" }).data.rate;             // [24.556, 44.556, 24.000, 18.778, 28.222, 28.778]
emmSummary(pairs(emm3), { type: "response" }).data.ratio;     // [0.55112, 1.0231, 1.8565, 0.66535, 0.65251, 0.98069]
emmSummary(pairs(regrid(emm3))).data.estimate;                // [-20.000, 0.556, 20.556, -9.444, -10.000, -0.556]
```

行は羊毛 A の中で H・L・M (R と同じく水準はアルファベット順)、次に B です。羊毛 A では低い張力で中くらいの張力の 1.86 倍
切れます。`regrid` は平均を計数の尺度に移すので、対比は率の差になります (20.6 回多い)。率の区間は対数の尺度で計算して逆変換
します。ロジスティックモデルなら同じことで確率 (`prob`) とオッズ比が得られます。

## 4. 混合モデル

日数による反応時間を、人ごとのランダム切片と傾きで。lmer の当てはめでは、emmeans は既定で Kenward-Roger の自由度と調整
した共分散を使います (pbkrtest と同じ)。Satterthwaite (`lmerDf: "satterthwaite"`) と漸近 (`"asymptotic"`) も選べます:

| R | rStats.js |
| --- | --- |
| `fit4 <- lmer(Reaction ~ Days + (Days \| Subject), data = ss)` | `const fit4 = lmer("Reaction ~ Days + (Days \| Subject)", ss)` |
| `emmeans(fit4, ~ Days, at = list(Days = c(0, 4, 9)))` | `emmeans(fit4, "Days", { at: { Days: [0, 4, 9] } })` |
| `emtrends(fit4, ~ 1, var = "Days")` | `emtrends(fit4, "~ 1", { var: "Days" })` |

```js
const s = emmSummary(emmeans(fit4, "Days", { at: { Days: [0, 4, 9] } }));
s.data.emmean; // [251.41, 293.27, 345.61]
s.data.df;     // [17, 17, 17] (Kenward-Roger: 18 人)
s.messages;    // ["Degrees-of-freedom method: kenward-roger", "Confidence level used: 0.95"]
emmSummary(emtrends(fit4, "~ 1", { var: "Days" })).data["Days.trend"]; // [10.467] 1 日あたりの ms、SE 1.5458
```

ここでは計画が釣り合っていて、どちらの方法も df は 17 です。不釣り合いなデータやランダム効果が複数あるときは違います
(調整した共分散と任意の仮説の df は `kenwardRoger` で得られます)。

## 5. 同等性と入れ子の因子

**同等性。** 有意性の検定では 2 つの平均が同じだとは示せません。同等性の検定は、差が前もって決めた幅 δ の中にあるかを
問います (2 つの片側検定、TOST)。`delta` を与えると、要約の検定が同等性の検定 (`side` 0、既定)、非劣性の検定 (`side:
"noninferiority"`、H₀: θ ≤ −δ)、非優越性の検定 (`side: "nonsuperiority"`、H₀: θ ≥ δ) になります:

| R | rStats.js |
| --- | --- |
| `test(pairs(emm2), delta = 3, adjust = "none")` | `emmTest(pairs(emm2), { delta: 3, adjust: "none" })` |
| `test(contrast(emm2, "trt.vs.ctrl"), delta = 2, side = "noninferiority", adjust = "none")` | `emmTest(contrast(emm2, "trt.vs.ctrl"), { delta: 2, side: "noninferiority", adjust: "none" })` |

```js
const eq = emmTest(pairs(emm2), { delta: 3, adjust: "none" });
eq.data["t.ratio"];  // [0.90586, 1.8586, -0.87264]: (|推定値| − 3) / SE
eq.data["p.value"];  // [0.81363, 0.96318, 0.19514] (左側)
eq.messages;         // ["Statistics are tests of equivalence with a threshold of 3", "P values are left-tailed"]
```

±3 mpg の幅では、6 気筒と 8 気筒が同等とは示せません (p = 0.195): 差 1.82 は幅の中ですが、不確かさ (SE 1.36) が大きすぎます。
要約の区間は `delta` で変わりません。水準 α の同等性の検定は、1 − 2α の区間が (−δ, δ) に収まるかどうかと一致します。

**水準を対比から外す。** `exclude` (か `include`) は対比の方法から水準を外します: `pairs(emm, { exclude: [2] })` は用量 0.5 と
2 だけを比べます (サプリメントごとに、2 つの用量の Tukey の族で)。

**入れ子の因子。** vignette の例では、5 つの薬を注射か経口で与え、どの薬も 1 つの経路に属します: drug は route に入れ子です。
emmeans はこれをデータ (どの薬も 1 つの経路とだけ現れる) や項 (`A + A:B` なら B は A に入れ子) から見つけるか、
`nesting: "drug %in% route"` で受け取ります:

```js
const cows = { route: [...Array(5).fill("injection"), ...Array(9).fill("oral")],
  drug: ["Bovineumab", "Bovineumab", "Bovineumab", "Charloisazepam", "Charloisazepam", "Angustatin", "Angustatin", "Angustatin",
    "Angustatin", "Herefordmycin", "Herefordmycin", "Mollycoddle", "Mollycoddle", "Mollycoddle"],
  resp: [34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24] };
const fit5 = lm("resp ~ route + drug", cows);
refGrid(fit5).messages;                                       // ["NOTE: A nesting structure was detected ...drug %in% route"]
emmSummary(emmeans(fit5, "route")).data.emmean;               // [38.917, 28.028]: 経路ごとにその薬を平均
emmSummary(pairs(emmeans(fit5, "~ drug | route"))).data["p.value"]; // [2.8306e-5, 7.1566e-5, 9.3368e-6, 0.60259]
jointTests(fit5).data["model term"];                          // ["route", "route:drug"]
```

経路の平均はその経路の薬だけを平均します。薬の平均は経路を一緒に持ちます (`drug route`)。経路の中の対比較は、その経路の
薬の数で調整します (2 つと 3 つの平均の Tukey)。drug の同時検定は、経路の中での薬の違いを検定します (3 df)。

## rStats.js が違うところ

- R の `dunnettx` の調整は近似です。rStats.js は Dunnett の分布を厳密に計算します (p 値は最大 4 % ほど違います)。R の `mvt`
  はモンテカルロで種により 1e-3 ほど変わります。rStats.js のものは決定的です。
- 応答や共変量が 1e±300 のとき、R の標準誤差は桁あふれ・アンダーフローを起こしますが、rStats.js では起こりません。
- `adjust: "mvt"` の同等性の検定で、rStats.js は検定統計量の相関を、R は推定値の相関を使います (推定値の符号が違うときに
  違い、R の値は p が小さくなりすぎることがあります)。正しくない `exclude`/`include` の値はエラーです (R は無視します)。

全体は [R との違い](../differences-from-r.md#design-choice-estimated-marginal-means) を見てください。

---

前: [1. 群の比較](01-comparing-groups.md) · [目次](README.md) · 次: [3. 順序のある応答](03-ordinal-responses.md)
