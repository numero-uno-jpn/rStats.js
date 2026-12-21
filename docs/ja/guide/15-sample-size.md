# 分析の手引き 15: 標本サイズと検出力

[English](../../guide/15-sample-size.md) | 日本語

> この文書は [英語版](../../guide/15-sample-size.md) の訳です。内容が食い違うときは英語版が正です。

試験には何人の患者が要るか。rStats.js は R のパッケージの式で答えるので、R で書いた計画はブラウザでも同じ数になります。
式には 2 つの系統があり、同じ問いにも少し違う答えを出します。

- **R の `power.t.test`・`power.prop.test` と pwr パッケージ**: 非心 t 分布 (平均) か逆正弦変換 (割合) を使います。n・効果・
  検出力のうち与えなかったものを求めます。
- **TrialSize パッケージ** (Chow, Shao and Wang, *Sample Size Calculations in Clinical Research*, 2003): 平均・割合・
  ハザード・Cox モデルの差の検定 (equality)・非劣性・優越性・同等性 (equivalence) と McNemar 検定を、正規近似で計算します (1.44.0 で追加)。
  返すのは標本サイズだけで、丸めません。

WebPower の相関係数と反復測定分散分析の検出力、Simon の 2 段階デザイン、ランダム化第 II 相の選択デザインがそろっています。
最後の節で、EZR と ReactiveStat のメニューをこれらの関数に対応させます。

(以下の数はすべて R 4.6.2 のもので、rStats.js が同じ値を返すことを `test/guide15.test.ts` が確かめます。R の値は
`test/fixtures/guide15.json` にあります。)

```js
import { powerTTest, powerPropTest, pwr2pTest, esH, pwrRTest, ph2simon, powerCT } from "@numero-uno-jpn/rstats";
import {
  twoSampleMeanEquality, twoSampleMeanNis, twoSampleMeanEquivalence, twoSampleProportionEquality,
  twoSampleProportionNis, mcnemarSampleSize, twoSampleSurvivalEquality, coxEquality, coxNis, wpCorrelation, wpRmanova,
  selectionDesign,
} from "@numero-uno-jpn/rstats";
```

## 1. 2 群の平均

標準偏差の半分の差、両側 5 % の検定、検出力 80 % では:

| R | rStats.js | 各群の n |
| --- | --- | --- |
| `power.t.test(delta = 0.5, sd = 1, power = 0.8)$n` | `powerTTest({ delta: 0.5, sd: 1, power: 0.8 }).n` | 63.77 |
| `TwoSampleMean.Equality(0.05, 0.2, 1, 1, 0.5)` | `twoSampleMeanEquality(0.05, 0.2, 1, 1, 0.5)` | 62.79 |

正規近似は標準偏差を推定することを考えないので、1 人少なくなります。どちらも切り上げます (`Math.ceil`): 64 と 63。
`powerTTest` は人数から検出力も求めます: `powerTTest({ n: 50, delta: 0.5, sd: 1 })` の検出力は 0.6969 です。

TrialSize の引数は R の順です: `alpha`、`beta` (1 − 検出力)、その後にデザインの量。`k` は群の人数の比 n1/n2 で、値は
**群 1** の人数です: `k = 2` なら `twoSampleMeanEquality(0.05, 0.2, 1, 2, 0.5)` は 94.19 (群 2 は 47.09) です。

非劣性と同等性 (equivalence) はマージンを受けます。`twoSampleMeanNis(alpha, beta, sigma, k, delta, margin)` は
帰無仮説 margin ≤ delta を検定します。`margin` が真の差 μ2 − μ1、`delta` が非劣性 (負) または優越性 (正) のマージンです:
真の差 0、マージン −0.3 SD では `twoSampleMeanNis(0.05, 0.2, 1, 1, -0.3, 0)` = 各群 137.39。真の差 0 で ±0.3 SD 以内の
同等性: `twoSampleMeanEquivalence(0.05, 0.2, 1, 1, 0.3, 0)` = 190.31。

真の差が帰無仮説の側にある (対立仮説が成り立ちえない) ときも、差を 2 乗するので R の式は数を返します。rStats.js は同じ数を
返し、警告します: "the true difference is on the null side: no sample size reaches the power"。

## 2. 2 群の割合

奏効率 65 % と 85 %:

| R | rStats.js | 各群の n |
| --- | --- | --- |
| `power.prop.test(p1 = 0.65, p2 = 0.85, power = 0.8)$n` | `powerPropTest({ p1: 0.65, p2: 0.85, power: 0.8 }).n` | 72.39 |
| `pwr.2p.test(h = ES.h(0.65, 0.85), power = 0.8)$n` | `pwr2pTest({ h: esH(0.65, 0.85), power: 0.8 }).n` | 70.85 |
| `TwoSampleProportion.Equality(0.05, 0.2, 0.65, 0.85, 1)` | `twoSampleProportionEquality(0.05, 0.2, 0.65, 0.85, 1)` | 69.66 |

3 つは別の近似なので (pwr は逆正弦の尺度で、TrialSize は 2 群の分散 p1(1 − p1) + k p2(1 − p2) で計算します)、1〜2 人
違います。同じ率 (85 %) の新しい治療の、10 ポイントのマージンでの非劣性:
`twoSampleProportionNis(0.05, 0.2, 0.85, 0.85, 1, 0, -0.1)` = 157.66。ここで `delta` は真の差 p1 − p2、`margin` がマージンです (p1 と p2 は分散にだけ入ります)。

## 3. 対応のある割合 (McNemar)

前後で、組の 50 % が一方に (p10)、20 % が他方に (p01) 変わるとき: `mcnemarSampleSize(0.05, 0.2, 0.2 / 0.5, 0.7)`
(R の `McNemar.Test`、Connor 1987) = 58.63 組。引数は比 p01/p10 と和 p10 + p01 です。計画した人数での McNemar 検定の
正確な検出力は `powerPaired2x2` が求めます。

## 4. 生存時間

ハザード 1 と 2 (1 年あたり) の指数分布の生存、患者は最初の 1 年に一様に登録し、試験は 3 年目に終わるとき:

```js
twoSampleSurvivalEquality(0.05, 0.2, 1, 2, 1, 3, 1, 0);   // 40.23 (群 2。k = n1/n2)
```

最後の引数 `gamma` は登録の分布です: 0 は一様、正や負の値は指数分布の登録。R の TrialSize は `gamma = 0` で NaN を返します
(ヘルプの例は代わりに 0.00001 を渡しています)。rStats.js は極限、つまり一様な登録の式で計算します。平均や割合の関数と
違い、生存の関数は群 2 の人数を返します。

Cox モデルでは、対数ハザード比、群 1 の割合、イベントの起こる確率を与えます: `coxEquality(0.05, 0.2, Math.log(2), 0.5, 0.8)`
= 全体で 81.68 人。対数ハザード比での非劣性 (帰無仮説 b ≤ delta)、真の比 1、delta = −0.2:
`coxNis(0.05, 0.2, 0, 0.5, 0.8, -0.2)` = 772.82。

決まった人数の試験の検出力を、各群のイベントの確率から (powerSurvEpi の `powerCT.default`、Freedman の方法):
`powerCT(150, 150, 0.5, 0.6, 0.7)` = 0.6205。

## 5. 相関係数と反復測定

相関係数 0.3 を検出するのに要る人数:

| R | rStats.js | n |
| --- | --- | --- |
| `wp.correlation(r = 0.3, power = 0.8)$n` | `wpCorrelation({ r: 0.3, power: 0.8 }).n` | 83.95 |
| `pwr.r.test(r = 0.3, power = 0.8)$n` | `pwrRTest({ r: 0.3, power: 0.8 }).n` | 84.07 |

WebPower は Fisher の z に有限標本の補正の項を足します。pwr は同じ検定を別の方法で近似します。
`wpCorrelation({ n: 50, r: 0.3 }).power` は 0.5729 です。

4 回の測定での大きさ f = 0.25 の被験者内の効果、非球面性の補正係数 0.8:
`wpRmanova({ ng: 1, nm: 4, f: 0.25, nscor: 0.8, power: 0.8, type: 1 }).n` = 205.02 人。`type` の 0 は群間の効果
(WebPower の既定)、1 は被験者内の効果、2 はその交互作用です。

## 6. 第 II 相試験

奏効率 20 % と 40 % を見分ける Simon の 2 段階デザイン (α = 0.05、β = 0.2、clinfun の `ph2simon`):
`ph2simon(0.2, 0.4, 0.05, 0.2)`。ミニマックスのデザインは 18 人で奏効 4 以下なら止め、全体で 33 人です
(`.minimax`: r1 4、n1 18、r 10、n 33)。最適なデザイン (`.optimal`) は n1 13、n 43 で、治療が効かないときの平均の人数は
20.58 人です。

ランダム化の選択デザイン (Simon, Wittes and Ellenberg 1985) は、奏効の数で k 群から最良の群を選びます。劣る群の奏効率
20 %、最良の群 35 %、3 群では、`selectionDesign({ p: 0.2, D: 0.15, k: 3 })` は各群 44 人で、最良の群を選ぶ確率は 0.9028
です (43 人なら 0.8994)。同点は、どの群も奏効 0 のときも含めて無作為に選びます。R にはこの関数がないので、試験はすべての
結果の和と照合します。

## 7. EZR と ReactiveStat から

EZR (RcmdrPlugin.EZR 1.71) と ReactiveStat のメニューと、それを覆う関数です。数が EZR と同じとは限りません: EZR の式に
は違うものがあります (たとえば、両側の検出力で反対側の裾を足さない)。

| EZR | ReactiveStat | rStats.js |
| --- | --- | --- |
| 単群の第 II 相試験 | A | `ph2single`、`ph2simon` |
| 割合の信頼区間の幅 | B | `epiSssimpleestb` |
| 1 群の割合 (人数、検出力) | C、D | `pwrPTest` |
| 2 群の割合 (人数、検出力) | E、F、P | `powerPropTest`、`pwr2p2nTest`、`twoSampleProportionEquality` |
| 2 群の割合の非劣性 | G、P | `twoSampleProportionNis`、`epiSsninfb` |
| 選択デザイン | X | `selectionDesign` |
| 平均の信頼区間の幅 | H | `epiSssimpleestc` |
| 2 群の平均 (人数、検出力) | I、J、Q | `powerTTest`、`pwrT2nTest`、`twoSampleMeanEquality` |
| 2 群の平均の非劣性 | Q | `twoSampleMeanNis` |
| 対応のある平均 | K、L | `powerTTest({ type: "paired" })` |
| 2 群の生存曲線 (人数、検出力) | M、N、R | `twoSampleSurvivalEquality`、`powerCT` |
| 生存曲線の非劣性 | O、R、S | `twoSampleSurvivalNis`、`coxNis` |
| — | S | `coxEquality`、`coxEquivalence` |
| — | U | `mcnemarSampleSize`、`powerPaired2x2` |
| — | V | `wpCorrelation`、`pwrRTest` |
| — | W | `pwrF2Test` |
| — | T | `wpRmanova` |
