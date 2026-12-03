# 分析の手引き 5: メタ分析

[English](../../guide/05-meta-analysis.md) | 日本語

> この文書は [英語版](../../guide/05-meta-analysis.md) の訳です。内容が食い違うときは英語版が正です。

メタ分析は複数の研究の結果をまとめます: 平均すると効果はどれくらいか、研究の間でどれだけばらつくか、何がばらつきを説明
するか、出版された研究が偏った姿を見せていないか。R は metafor (`escalc`、`rma`、`rma.mh`、`rma.peto`、`rma.glmm`、
`rma.mv`、`robust`、`vcalc`、`ranktest`、`regtest`) と emmeans でこれに答えます。rStats.js では同じものが
`@numero-uno-jpn/rstats/tests`、`/emmeans`、`/plot` にあります。データは metadat の `dat.bcg` (結核に対する BCG ワクチンの
13 の試験)、`dat.konstantopoulos2011` (11 の学区の 56 校)、`dat.berkey1998` (歯周病の手術の 5 つの試験、各 2 つの
アウトカム) です。

(下の数値はすべて R 4.6.2・metafor 5.2.1・emmeans 2.0.4 のもので、rStats.js が同じ値を返すことを `test/guide05.test.ts`
が確かめます。データは `test/fixtures/guide05.json` にあります。)

```js
import { escalc, rma, predictRma, rmaMh, rmaPeto, rmaGlmm, rmaMv, confintRmaMv, robustRma, vcalc, ranktest, regtest }
  from "@numero-uno-jpn/rstats/tests";
import { emmeans, emmprep, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { forestPlotData, labbePlotData, funnelPlotData } from "@numero-uno-jpn/rstats/plot";
```

## 1. 効果量と変量効果モデル

| R | rStats.js |
| --- | --- |
| `e <- escalc(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `const e = escalc("RR", { ai: tpos, bi: tneg, ci: cpos, di: cneg })` |
| `f <- rma(yi, vi, data = e)` | `const f = rma(e)` |
| `predict(f, transf = exp)` | `predictRma(f)` (それから `Math.exp`) |

```js
f.beta.rows[0][0];      // -0.71453 (対数リスク比)、se 0.17978
f.tau2; f.I2;           // 0.31324、92.221 % (REML)
f.QE; f.QEp;            // 自由度 12 で 152.23、p = 2.0e-26
// 統合リスク比 0.48942 (95 % 信頼区間 0.34407〜0.69617)、予測区間 0.15463〜1.5490
```

ワクチンは平均すると結核のリスクをおよそ半分にしますが、試験どうしの違いは偶然で説明できる範囲をはるかに超えます
(I² 92 %)。新しい試験の予測区間は、強い予防効果から効果なしまで広がります。

## 2. 疎な表: Mantel-Haenszel と Peto

事象がまれなとき研究ごとの推定値は不安定なので、Mantel-Haenszel 法は表そのものを統合します。

| R | rStats.js |
| --- | --- |
| `rma.mh(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `rmaMh({ measure: "RR", ai, bi, ci, di })` |
| `rma.mh(measure = "OR", ...)` | `rmaMh({ measure: "OR", ... })` |
| `rma.peto(ai = tpos, ...)` | `rmaPeto({ ai, bi, ci, di })` |

```js
const mo = rmaMh({ measure: "OR", ai, bi, ci, di });
Math.exp(mo.beta);  // 0.62287 (95 % 信頼区間 0.57477〜0.67500)。リスク比は 0.63527 (0.58813〜0.68618)
mo.MH; mo.TA;       // Cochran-Mantel-Haenszel 135.69 (p = 2.3e-31)、Tarone の異質性の検定 自由度 12 で 171.76
rmaPeto(t).beta;    // Peto のオッズ比は exp で 0.62223 (0.57457〜0.67384)、Q = 167.73
```

これらは等効果の推定値です。これほど異質性が大きいと上の変量効果モデルの方がよい要約で、Mantel-Haenszel の推定値は主に
確かめの役です。`labbePlotData(mo)` は L'Abbé の図 (各試験の 2 群どうし)、`baujatPlotData(mo)` は異質性を生んでいる試験を
示します。

## 3. 二項-正規モデル

`rma.glmm` は推定した対数オッズ比ではなく件数そのものをモデルにします (治療効果に変量効果のあるロジスティック回帰)。事象
がまれなときにより正確です。

| R | rStats.js |
| --- | --- |
| `rma.glmm(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = dat.bcg)` | `rmaGlmm({ measure: "OR", ai, bi, ci, di })` |
| `rma.glmm(..., model = "CM.EL")` | `rmaGlmm({ ..., model: "CM.EL" })` |

```js
// 研究の固定効果 (UM.FS): オッズ比 0.47473 (0.33651〜0.66971)、tau2 0.29489、異質性の尤度比検定 176.95
// 条件付きの厳密な尤度 (CM.EL): オッズ比 0.47057 (0.33063〜0.66974)、tau2 0.31163
```

R の glmer と nlminb は最大点の近くで止まります。rStats.js は最大点まで求めるので、推定値は R とおよそ 1e−5 まで一致します
([R との違い](../differences-from-r.md#design-choice-meta-analysis)を参照)。

## 4. moderators と推定周辺平均

| R | rStats.js |
| --- | --- |
| `rma(yi, vi, mods = ~ ablat, data = e)` | `rma(e, { mods: "~ ablat", data })` |
| `emmeans(emmprep(rma(yi, vi, mods = ~ alloc, data = e)), ~ alloc, type = "response")` | `emmSummary(emmeans(emmprep(fa), "alloc"), { type: "response" })` |

```js
// ablat (緯度の絶対値): 対数リスク比は 1 度あたり 0.029102 下がる (se 0.0071956)、QM = 16.357、p = 5.2e-5。
// 異質性の R2 = 75.624 %、残りの tau2 0.076355
// 割り付けの方法ごと: alternate 0.59574、random 0.38069、systematic 0.65121 (リスク比。random の 95 % 信頼区間
// 0.22547〜0.64276)
```

`emmprep` は moderators を式で与えた `rma` (または `rmaMv`、`rmaGlmm`) の当てはめを emmeans で使えるようにします。比の尺度
の `escalc` の結果 (または `emmprep(f, { measure: "RR" })`) なら、`type: "response"` で比に戻します。

## 5. 3 層のモデル

同じ学区の複数の推定値 (学区の中の学校) は独立ではありません。多層モデルは各層に分散を与えます。

| R | rStats.js |
| --- | --- |
| `m3 <- rma.mv(yi, vi, random = ~ 1 \| district/school, data = dat.konstantopoulos2011)` | `const m3 = rmaMv(yi, vi, { random: "~ 1 \| district/school", data })` |
| `confint(m3)` | `confintRmaMv(m3)` |
| `robust(m3, cluster = district)` | `robustRma(m3, district)` |

```js
m3.beta[0]; m3.se[0];   // 0.18471、0.084556
m3.sigma2;              // 学区 0.065062 (95 % 信頼区間 0.022233〜0.20724)、学校 0.032737 (0.016274〜0.062825)
robustRma(m3, district).se[0]; // 0.084502 (クラスタロバスト、自由度 10 の t、p = 0.053707)
```

## 6. 多変量のモデル

歯周病の各試験は同じ患者で 2 つのアウトカムを測ったので、推定値の誤差は相関します。`vcalc` は推定値の誤差の共分散行列を作り
(ここではアウトカムの間の相関 0.4)、無構造の行列をもつ `~ outcome | trial` の項で 2 つのアウトカムの真の効果が相関できる
ようにします。

| R | rStats.js |
| --- | --- |
| `V <- vcalc(vi, cluster = trial, obs = outcome, rho = 0.4, data = dat.berkey1998)` | `const V = vcalc(vi, { cluster: trial, obs: outcome, rho: 0.4 }).V` |
| `rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome \| trial, struct = "UN", data = dat.berkey1998)` | `rmaMv(yi, V, { mods: "~ outcome - 1", random: "~ outcome \| trial", struct: "UN", data })` |

```js
mv.beta;   // アタッチメントレベル -0.34144 (se 0.088010)、ポケットの深さ 0.35497 (se 0.059548)
mv.tau2;   // 0.032705 と 0.012112、rho 0.58909
```

## 7. 出版バイアス

| R | rStats.js |
| --- | --- |
| `ranktest(f)` | `ranktest(f)` |
| `regtest(f)` | `regtest(f)` |
| `funnel(f)` | `funnelPlotData(f)` |

```js
ranktest(f);  // Kendall の tau 0.025641、p = 0.95236 (厳密)
regtest(f);   // Egger の検定 z = -0.80333、p = 0.42178
```

どちらの検定もここではファンネルプロットの非対称を示しません。13 の試験では検出力が低く、異質性 (第 1 節) の方が重要な
所見です。

---

前: [4. 生存時間解析](04-survival.md) · [目次](README.md) · 次: [6. 順位検定の後の事後検定、一致度と診断精度](06-posthoc-agreement-diagnosis.md)
