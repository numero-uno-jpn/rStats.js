# 分析の手引き 13: 計数データ、過分散と負の二項回帰

[English](../../guide/13-counts-negative-binomial.md) | 日本語

> この文書は [英語版](../../guide/13-counts-negative-binomial.md) の訳です。内容が食い違うときは英語版が正です。

計数 (欠席日数、発作の回数、病変の数) は、Poisson モデルが許すよりもばらつくことがよくあります: 分散が平均より速く大きく
なります。すると Poisson の当てはめの標準誤差は小さすぎます。よく使う対処は、標準誤差を拡大する準ポアソン (quasi-Poisson)
モデルと、分散を mu + mu^2 / theta とし形状パラメータ theta をデータから推定する負の二項モデルです。R では後者を MASS の `glm.nb` で
当てはめ、rStats.js では `@numero-uno-jpn/rstats/regression` の `glmNb` で当てはめます。その結果は glm の当てはめを受ける関数に
そのまま渡せます。データは MASS の `quine` です: オーストラリアの子ども 146 人の 1 年間の欠席日数で、民族的背景 (`Eth`: A は
アボリジナル、N はそれ以外)、性別、年齢群 (`Age`: F0〜F3)、学習の状況 (`Lrn`: AL は平均的、SL は遅い) があります。

(以下の数はすべて R 4.6.2・MASS 7.3.66・emmeans 2.0.4 のもので、rStats.js が同じ値を返すことを `test/guide13.test.ts` が
確かめます。データは `test/fixtures/guide13.json` にあります。)

```js
import { glm, glmSummary, glmConfint, glmResiduals, drop1 } from "@numero-uno-jpn/rstats";
import { glmNb, glmNbAnova, thetaMl, thetaMd, thetaMm } from "@numero-uno-jpn/rstats/regression";
import { emmeans, pairs, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
```

## 1. Poisson モデルとその過分散

| R | rStats.js |
| --- | --- |
| `p <- glm(Days ~ Eth + Sex + Age + Lrn, poisson, quine)` | `const p = glm("Days ~ Eth + Sex + Age + Lrn", quine, { family: "poisson" })` |
| `deviance(p); df.residual(p)` | `p.deviance; p.dfResidual` |
| `sum(residuals(p, "pearson")^2)` | `glmResiduals(p, { type: "pearson" })` を 2 乗して足す |

```js
p.deviance;                    // 1696.7 (自由度 p.dfResidual = 139)
p.aic;                         // 2299.2
// Pearson 統計量: 1830.2、自由度の 13.2 倍
```

Poisson モデルの下では Pearson 統計量はおよそ自由度に等しくなりますが、ここでは 13 倍です。計数はモデルが言うよりはるかに
ばらつき、標準誤差はおよそ sqrt(13.2) = 3.6 倍小さすぎます。

## 2. 準ポアソン

| R | rStats.js |
| --- | --- |
| `qp <- glm(Days ~ Eth + Sex + Age + Lrn, quasipoisson, quine)` | `const qp = glm("Days ~ Eth + Sex + Age + Lrn", quine, { family: "quasipoisson" })` |
| `summary(qp)` | `glmSummary(qp)` |

```js
glmSummary(qp).dispersion;     // 13.167 (Pearson 統計量 / その自由度)
// EthN: Estimate -0.53360, Std. Error 0.15198, t value -3.5111, Pr(>|t|) 0.00060220
```

係数は Poisson のものと同じで、標準誤差は分散パラメータの平方根倍になり、検定は t 分布を使います。準ポアソンには尤度が
ないので、AIC も尤度比検定もありません。

## 3. 負の二項モデル

| R | rStats.js |
| --- | --- |
| `nb <- glm.nb(Days ~ Eth + Sex + Age + Lrn, data = quine)` | `const nb = glmNb("Days ~ Eth + Sex + Age + Lrn", quine)` |
| `summary(nb)` | `glmSummary(nb)` (と `nb.theta`・`nb.seTheta`・`nb.twoLogLik`) |
| `exp(coef(nb)); exp(confint(nb))` | `nb.coefficients.map(Math.exp)`、`glmConfint(nb)` を指数変換 |

```js
nb.theta;                      // 1.2749 (nb.seTheta 0.16104)
nb.twoLogLik;                  // -1093.15 (対数尤度の 2 倍)。nb.aic 1109.15 (Poisson モデルは 2299.2)
nb.coefficients;               // [2.8946, -0.56937, 0.082320, -0.44843, 0.088080, 0.35690, 0.29211]
// EthN: Estimate -0.56937, Std. Error 0.15333, z value -3.7133, Pr(>|z|) 0.00020458
// EthN の率比: exp(-0.56937) = 0.56588、プロファイルの区間 0.41499〜0.77039
```

theta は子どもごとの率が従うガンマ分布の形状パラメータです: 欠席日数の分散は mu + mu^2 / 1.2749 なので、平均 16 日では標準偏差は
Poisson の 4 ではなく約 15 になります。AIC は約 1190 下がります。ほかの条件が同じなら、アボリジナルでない子どもの欠席日数は
0.57 倍です。分散パラメータは 1 に固定され (余分なばらつきは theta が担います)、要約は R と同じく z 検定です。

`glmNb` は尤度の最大点まで進みます。R の `glm.nb` は theta の更新が約 1.2e-4 を下回ると止まるので、R の theta と係数は
rStats.js のものと約 1e-7 違います (上の数は示した桁で一致します)。データに過分散がないときは尤度が Poisson 極限へ増え続け、
`glmNb` は `theta = Infinity` と警告つきの Poisson の当てはめを返します (R は反復が止まった所か、エラーです)。theta の尤度が
複数の極大を持つときは `glmNb` は最も高いものを返し、R の反復は別のものに止まることがあります
([R との違い](../differences-from-r.md) の D1406〜D1419)。

## 4. 項の検定

| R | rStats.js |
| --- | --- |
| `anova(glm.nb(Days ~ Eth + Sex + Age, quine), nb)` | `glmNbAnova(glmNb("Days ~ Eth + Sex + Age", quine), nb)` |
| `drop1(nb, test = "Chisq")` | `drop1(nb, quine, { test: "Chisq" })` |

```js
glmNbAnova(nb0, nb).rows[1];   // theta 1.2507 と 1.2749、LR stat. 2.5017 (自由度 1)、Pr(Chi) 0.11372
drop1(nb, quine, { test: "Chisq" });
// Eth: LRT 13.059 (自由度 1)、p 0.00030190。Sex 0.25004、p 0.61705。Age 11.979 (自由度 3)、p 0.0074547。Lrn 2.5250、p 0.11206
```

`glmNbAnova` は、それぞれが theta を推定した入れ子の当てはめを比べます (R の `anova.negbin`)。`drop1` と `add1` は、`step` と
同じく、R と同じに theta を全体のモデルの値に固定します。`step` は選んだモデルを `glmNb` で当てはめ直します。

## 5. 率とその比

| R | rStats.js |
| --- | --- |
| `emm <- emmeans(nb, ~ Eth)` | `const emm = emmeans(nb, "Eth")` |
| `summary(emm, type = "response")` | `emmSummary(emm, { type: "response" })` |
| `summary(pairs(emm), type = "response")` | `emmSummary(pairs(emm), { type: "response" })` |

```js
emmSummary(emm, { type: "response" }).data.response;  // A 21.779 (SE 2.4597、17.454〜27.175)、N 12.324 (SE 1.3494、9.9439〜15.274)
emmSummary(pairs(emm), { type: "response" }).data.ratio;  // A / N 1.7672 (SE 0.27096、z 3.7133、p 0.00020458)
```

周辺平均は、ほかの因子について等しい重みで平均した欠席日数の期待値で、対数の尺度で計算して逆変換したものです。その比は
3 節の率比の逆数です。

## 6. theta だけを推定する

`thetaMl`・`thetaMd`・`thetaMm` は、与えた平均に対する theta を推定します (MASS の `theta.ml`・`theta.md`・`theta.mm`): 最尤法、
逸脱度を残差の自由度に等しくする方法、Pearson 統計量をそれに等しくする方法です。Poisson の当てはめの平均では:

| R | rStats.js |
| --- | --- |
| `theta.ml(quine$Days, fitted(p))` | `thetaMl(quine.Days, p.fittedValues)` |
| `theta.md(quine$Days, fitted(p), df.residual(p))` | `thetaMd(quine.Days, p.fittedValues, p.dfResidual)` |
| `theta.mm(quine$Days, fitted(p), df.residual(p))` | `thetaMm(quine.Days, p.fittedValues, p.dfResidual)` |

```js
thetaMl(quine.Days, p.fittedValues);   // theta 1.2663、se 0.15989
// thetaMd: 1.0017、thetaMm: 1.2475
```

データの代わりに当てはめた glm を渡すと (`thetaMl(fit)`)、rStats.js はその事前の重みを使います。R はそこで重みを 1 とするので、
重みつきの当てはめでは両者が違います (D1407)。
