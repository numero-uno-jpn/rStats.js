# 分析の手引き 3: 順序のある応答

[English](../../guide/03-ordinal-responses.md) | 日本語

> この文書は [英語版](../../guide/03-ordinal-responses.md) の訳です。内容が食い違うときは英語版が正です。

評定・成績・リッカート尺度の項目は順序のあるカテゴリです: 「とても苦い」は「苦い」より上ですが、その間の段の幅が等しいとは
限りません。累積リンクモデルは、このような応答を、未知の閾値で切られた連続の潜在変数とみなします。比例オッズモデルはその
ロジットの版です。R では ordinal パッケージ (`clm`、変量効果つきの `clmm`) で当てはめて emmeans で要約し、rStats.js では
`@numero-uno-jpn/rstats/regression`・`/mixed`・`/emmeans` に同じものがあります。データは ordinal の `wine` です: 9 人の
審査員がワインの苦さを 1〜5 で評定したもので、温度 2 通り (`cold`・`warm`) と果汁と果皮の接触 2 通り (`no`・`yes`)、
72 の評定です。

(以下の数はすべて R 4.6.2・ordinal 2026.7.26・emmeans 2.0.4 のもので、rStats.js が同じ値を返すことを
`test/guide03.test.ts` が確かめます。データは `test/fixtures/guide03.json` にあります。)

```js
import { clm, clmSummary, clmConfint, clmAnova, clmNominalTest, clmScaleTest, clmPredict } from "@numero-uno-jpn/rstats/regression";
import { clmm, clmmSummary } from "@numero-uno-jpn/rstats/mixed";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { ordinalProbData } from "@numero-uno-jpn/rstats/plot";
```

応答のカテゴリはその水準の順です: データが文字列のときは `levels` で与えます (`{ rating: ["1", "2", "3", "4", "5"] }`)。
与えなければ文字列として並べた順になります。

## 1. 比例オッズモデル

| R | rStats.js |
| --- | --- |
| `fit <- clm(rating ~ temp + contact, data = wine)` | `const fit = clm("rating ~ temp + contact", wine, { levels })` |
| `summary(fit)` | `clmSummary(fit)` |
| `confint(fit)` | `clmConfint(fit)` |

```js
fit.alpha;                     // { "1|2": -1.3444, "2|3": 1.2508, "3|4": 3.4669, "4|5": 5.0064 } (閾値)
fit.beta;                      // { tempwarm: 2.5031, contactyes: 1.5278 }
clmSummary(fit).values[4];     // [2.5031, 0.52868, 4.7346, 2.1946e-6] (Estimate、Std. Error、z value、Pr(>|z|))
fit.logLik;                    // -86.492
clmConfint(fit).values;        // [[1.5097, 3.5952], [0.61579, 2.4924]] (プロファイル尤度)
```

モデルは logit P(rating ≤ j) = θ_j − β_temp − β_contact で、係数が正なら評定は上に動きます。温かいワインでは、どの
カテゴリより上の評定のオッズが exp(2.5031) = 12.22 倍に、接触では exp(1.5278) = 4.608 倍になります。閾値 θ_j は、冷たく
接触のないワインでの潜在尺度の切れ目です。プロファイル尤度の限界は rStats.js では厳密な根です。R はスプラインで補間する
ため 1e−5 ほどずれます (1.5097627 に対し 1.5097483)。

## 2. 比例オッズの仮定は妥当か

このモデルは、temp と contact がすべての累積ロジットを同じだけ動かすと仮定しています。`clmNominalTest` は各項を 1 つずつ
自由にし (閾値ごとに別の効果、「名義効果」)、`clmScaleTest` は各項に潜在変数の広がりを変えさせて、どちらも尤度比検定を
返します (R の `nominal_test`、`scale_test`):

```js
clmNominalTest(fit).values;    // temp: LRT 3.1750 (3 df)、p 0.36543; contact: LRT 0.56674、p 0.90400
clmScaleTest(fit).values;      // temp: LRT 0.10492 (1 df)、p 0.74600; contact: LRT 0.27330、p 0.60113
```

仮定が崩れている兆しはありません。contact についての部分比例オッズモデルを直接当てはめると、水準ごとに 1 組の閾値を
持ちます:

```js
const nom = clm("rating ~ temp", wine, { levels, nominal: "~ contact" });
nom.Theta.values;              // no: [-1.3230, 1.2464, 3.5500, 4.6602]; yes: [-2.9381, -0.26512, 1.8753, 3.6096]
clmAnova(fit, nom).values[1];  // [9, 190.42, -86.209, 0.56674, 3, 0.90400] (no.par、AIC、logLik、LR.stat、df、p)
```

`clmAnova(fit)` を 1 つのモデルで呼ぶと、項の Wald χ² 検定の III 型 (または `{ type: "I" }`、`"II"`) の表になります。

## 3. カテゴリの確率

`clmPredict` は新しい行についての各評定の確率を返します (`seFit` と `interval` で標準誤差と区間。`type: "cum.prob"`、
`"class"`、`"linear.predictor"` も):

```js
clmPredict(fit, { newdata: { temp: ["cold", "warm"], contact: ["no", "no"] } }).fit;
// 冷たく接触なし: [0.20679, 0.57065, 0.19229, 0.023619, 0.0066504]
// 温かく接触なし: [0.020888, 0.20142, 0.50158, 0.20049, 0.075627]
```

emmeans はモデルをいくつかの尺度 (`mode`) で要約します: 潜在変数 (既定)、ほかの因子について平均したカテゴリの確率、評定の
平均、閾値を超える確率:

| R | rStats.js |
| --- | --- |
| `emmeans(fit, ~ rating \| temp, mode = "prob")` | `emmeans(fit, "rating", { by: "temp", mode: "prob" })` |
| `emmeans(fit, ~ temp, mode = "mean.class")` | `emmeans(fit, "temp", { mode: "mean.class" })` |
| `emmeans(fit, ~ temp, mode = "exc.prob", at = list(cut = "3\|4"))` | `emmeans(fit, "temp", { mode: "exc.prob", at: { cut: ["3\|4"] } })` |
| `pairs(emmeans(fit, ~ temp))` | `pairs(emmeans(fit, "temp"))` |

```js
emmSummary(emmeans(fit, "temp", { mode: "mean.class" })).data["mean.class"];   // [2.3618, 3.4784] (SE 0.12893、0.14789)
emmSummary(emmeans(fit, "temp", { mode: "exc.prob", at: { cut: ["3|4"] } })).data["exc.prob"]; // [0.078009, 0.45675]
emmSummary(pairs(emmeans(fit, "temp"))).data;  // cold - warm: -2.5031、SE 0.52868、z -4.7346、p 2.1946e-6
```

温かいワインの評定の平均は 1.12 高く、4 か 5 の評定の確率は冷たいとき 7.8 %、温かいとき 45.7 % です (接触について平均)。
潜在尺度での比較は係数そのものです。結果は漸近的です (df Inf)。

**描画用のデータ**: `ordinalProbData(fit, "temp")` は、各水準と各カテゴリの行 `{ x, category, prob, lower, upper }` を
返します (共変量に沿うときは `n` 点)。そのまま棒グラフや折れ線に使えます。帯は `clmPredict` の区間です。

## 4. 審査員を変量効果に

審査員によって尺度の使い方が違います。審査員ごとの変量切片 (R の `clmm`):

| R | rStats.js |
| --- | --- |
| `mm <- clmm(rating ~ temp + contact + (1 \| judge), data = wine)` | `const mm = clmm("rating ~ temp + contact + (1 \| judge)", wine, { levels })` |
| `summary(mm)` | `clmmSummary(mm)` |
| `anova(fit, mm)` | `clmAnova(fit, mm)` |

```js
mm.beta;                       // { tempwarm: 3.0630, contactyes: 1.8349 }
mm.stDev;                      // [1.1311] (潜在尺度での審査員の標準偏差)
mm.logLik;                     // -81.565
clmAnova(fit, mm).values[1];   // LR.stat 9.853 (1 df)、p 0.0016955
emmSummary(emmeans(mm, "temp", { mode: "mean.class" })).data["mean.class"];   // [2.3396, 3.4799]
```

潜在尺度の効果は審査員を入れないときより大きくなります (2.50 に対し 3.06): 尺度が 1 人の審査員のものになるからです。審査員の
分散の尤度比検定は保守的です (帰無仮説が境界にあるため)。`mm.ranef[0].values` は審査員の条件付きモードです (審査員 1:
1.6962、審査員 7: −1.9110)。R の clmm は最適化を 1e−5 近くで止めます。rStats.js は最適解まで続け (推定値は R と 6 桁目で
違い、対数尤度はわずかに高い)、標準誤差を精度のよい Hessian から計算します (R のものは許容誤差で 1 % ほど動きます)。R には
clmm の predict がありません。`clmmPredict` は変量効果を 0 としたとき、または条件付きモードとしたときの確率を返します。

## rStats.js が違うところ

- 外側の閾値は ±∞ です。R は ±1e5 を使うため、cauchit リンクの外側の確率が 3.2e−6 小さくなります。
- clm は最適解まで反復し、共変量の尺度 (1e±300) や大きな共通の値でも同じ当てはめになります。R の文書にある応答を
  `newdata` に入れた予測は、R では失敗します。累積確率の区間は R と同じく確率の尺度の Wald の区間で ([0, 1] を出ることがあります)、確率の区間はロジット尺度でとります。
- 全体は [R との違い](../differences-from-r.md#design-choice-regression) を見てください。

---

前: [2. モデルと推定周辺平均](02-models-and-means.md) · [目次](README.md) · 次: [4. 生存時間解析](04-survival.md)
