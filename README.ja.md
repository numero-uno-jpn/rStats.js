# rStats.js

[English](README.md) | 日本語

> この文書は [英語版](README.md) の訳です。内容が食い違うときは英語版が正です。

JavaScript とブラウザで使える、R と互換の統計関数のライブラリです。TypeScript で書いています。
[ブラウザで試す](https://numero-uno-jpn.github.io/rStats.js/demo/) (すべての関数を、R が出す値と並べて試せます)。

- **R と同じ数値を返します。** 関数名・既定値・結果は R に合わせています。すべての関数を R 4.6.2 と
  比べてテストしています (分布関数は相対誤差 1e-14)。R 自身が不正確なところでは、高精度の参照値と
  比べています。
- **確かめ方と、見つかった誤りを公開しています。** 840 を超える関数を、設計した約 15 万のケースで R と照合しています。
  よく使う 20 の関数は、乱数で作った 10 万のデータでも R と比べ、NIST の認証値とも比べています。
  [信頼性](docs/ja/reliability.md)に、その数字、この確かめ方では見えないこと、分かっている弱点、公開した版で見つかった
  計算結果の誤りのすべてがあります。R と結果が違う所とその理由は [R との違い](docs/ja/differences-from-r.md)にあります。
- **JavaScript らしい呼び出し方です。** 必須の引数は位置で渡し、省略できる引数は camelCase のキーを
  持つオブジェクトで渡します。`pt(q, df, { lowerTail: false })` は R の `pt(q, df, lower.tail = FALSE)` に
  当たります。結果は素のオブジェクトなので、そのまま `JSON.stringify` できます。
- **どこでも動きます。** ESM のみで、依存パッケージはなく、Node 専用の API も使っていません。
  tree-shaking が効きます (`pnorm` だけなら gzip で 5.2 KB)。

状態: **1.50.0。** R の stats パッケージの数値計算の中心
(分布・記述統計・検定・線形モデル・特殊関数・数値計算・線形代数の基本) を、R と同じ結果でカバーすることを目指しています。その先の、医学・心理学の研究の分析 (回帰モデル・生存時間解析・
メタ分析・多変量解析・時系列・因果推論・描画用のデータ) も扱います。済んだことと対象外のことは
[ROADMAP.ja.md](ROADMAP.ja.md)、変更履歴は [CHANGELOG.md](CHANGELOG.md) (英語) にあります。

## インストール

```sh
npm install @numero-uno-jpn/rstats
```

ES2022 の環境が必要です (現行のブラウザ、Node.js 22 以降、Deno、Bun)。

## 使い方の例

### 分布

```ts
import { pnorm, qnorm, pt, qbeta, dbinom } from "@numero-uno-jpn/rstats";

pnorm(1.96);                                  // ≈ 0.9750021049
qnorm([0.025, 0.975]);                        // ≈ [-1.959963985, 1.959963985]
pt(-40, 3);                                   // ≈ 1.719034039e-5
pt(2, 10, { lowerTail: false, logP: true });  // ≈ -3.305141551 (上側確率の対数)
qbeta(1e-10, 2, 3);                           // ≈ 4.082494016e-6
dbinom(3, 10, 0.2);                           // ≈ 0.201326592
```

最初の引数には数値・配列・`Float64Array` を渡せます。結果は同じ形で返ります。分布の母数はスカラーです。

### `set.seed()` と同じ乱数

```ts
import { setSeed, rnorm, RNGkind, getRandomSeed, setRandomSeed, nextRNGStream, runif } from "@numero-uno-jpn/rstats";

setSeed(42);
rnorm(3);  // [1.3709584471466685, -0.5646981713960887, 0.3631284113373392]
           // R の set.seed(42); rnorm(3) と最後のビットまで同じ

// R の既定以外の設定: RNGkind("L'Ecuyer-CMRG") と parallel::nextRNGStream、sample.kind = "Rounding"
RNGkind({ kind: "L'Ecuyer-CMRG" });
setSeed(1);                                   // R: set.seed(1, kind = "L'Ecuyer-CMRG")
setRandomSeed(nextRNGStream(getRandomSeed())); // R: .Random.seed <- nextRNGStream(.Random.seed)
runif(2);  // [0.31369782407981056, 0.9280126525616814]
```

### 検定

```ts
import { tTest, fisherTest, pAdjust } from "@numero-uno-jpn/rstats";

const r = tTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]);
r.pValue;    // ≈ 0.003536530888 (R の既定と同じ Welch の検定)
r.confInt;   // ≈ [0.4423253335, 1.644341333]
r.method;    // "Welch Two Sample t-test"

fisherTest([[3, 1], [1, 3]]).pValue;                     // ≈ 0.4857142857
pAdjust([0.01, 0.02, 0.03, 0.04], { method: "BH" });    // ≈ [0.04, 0.04, 0.04, 0.04]
```

### 一般化線形モデル

説明変数は `lm` と同じく行列 (行の配列) かベクトルで渡します。二項分布の応答は (成功数, 失敗数) の行でも渡せます。

```ts
import { glm, glmSummary, glmPredict, glmConfint, glmAnova } from "@numero-uno-jpn/rstats";

const dose = [1, 2, 3, 4, 5, 6];
const counts = [[1, 19], [4, 16], [9, 11], [13, 7], [18, 2], [19, 1]];
const fit = glm(dose, counts, { family: "binomial" });   // R: glm(cbind(s, f) ~ dose, binomial)
fit.coefficients;                                  // ≈ [-3.77413, 1.14807]
glmSummary(fit).pValue;                            // ≈ [5.357e-8, 3.579e-9] (z 検定)
glmPredict(fit, { newdata: [3.5], type: "response" }); // { fit: ≈ [0.56073], seFit: ≈ [0.06140] }
glmConfint(fit).lower;                             // ≈ [-5.27166, 0.80033] (プロファイル尤度)
glmAnova(fit).table[1];                            // ≈ [1, 62.978, 4, 0.5196, 2.09e-15]
fit.warnings;                                      // [] (収束しないなどの R の警告)
```

頑健な共分散 (sandwich の `vcovHC` と `vcovCL`) は、lmtest の `coeftest` と `coefci` に渡せます。修正ポアソン回帰
(0/1 の結果のポアソン glm) では、リスク比と頑健な信頼区間が得られます。

```ts
import { glm, vcovHC, coefci } from "@numero-uno-jpn/rstats";

const exposed = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const event   = [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0];
const fit = glm(exposed, event, { family: "poisson" });   // R: glm(event ~ exposed, family = poisson)
fit.coefficients.map(Math.exp);                         // ≈ [0.3, 2] (非曝露のリスク 0.3、リスク比 2)
const ci = coefci(fit, { vcov: vcovHC(fit, { type: "HC0" }) });
// R: lmtest::coefci(fit, vcov. = sandwich::vcovHC(fit, type = "HC0"))
ci.lower.map(Math.exp);                                 // ≈ [0.11640, 0.68361]
ci.upper.map(Math.exp);                                 // ≈ [0.77320, 5.8513]
```

### formula による分散分析

`lm` と `aov` は、R の formula とデータフレーム (列のオブジェクト。文字列の列は因子) でも呼べます。`anova` は R の
逐次の表、`Anova` は car の Type II と III の検定、`aovEz` は afex の反復測定の分散分析 (Greenhouse-Geisser の補正と
一般化 η² つき) です。

```ts
import { lm, anova, Anova, aovEz } from "@numero-uno-jpn/rstats";

const d = { y: [12.1, 14.3, 13.8, 17.2, 19.5, 22.4, 11.6, 13.9, 15.7, 18.8, 21.1, 25.3],
            A: ["a", "a", "b", "b", "c", "c", "a", "a", "b", "b", "c", "c"],
            B: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q"] };
const fit = lm("y ~ A * B", d, { contrasts: { A: "contr.sum", B: "contr.sum" } });
anova(fit).rowNames;                   // ["A", "B", "A:B", "Residuals"]
anova(fit).table[0];                   // ≈ [2, 169.147, 84.573, 57.828, 0.00011997] (Df, Sum Sq, Mean Sq, F, p)
Anova(fit, { type: 3 }).table[1];      // ≈ [169.147, 2, 57.828, 0.00011997] (car::Anova(fit, type = 3))

// 反復測定 (R: afex::aov_ez("id", "y", long, within = "W"))
const long = { id: ["s1", "s1", "s1", "s2", "s2", "s2", "s3", "s3", "s3", "s4", "s4", "s4", "s5", "s5", "s5"],
               W: ["pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post", "pre", "mid", "post"],
               y: [5.1, 6.3, 7.2, 4.8, 5.9, 7.5, 6.0, 6.1, 8.3, 5.5, 6.8, 7.1, 4.9, 6.6, 7.8] };
aovEz(long, { id: "id", dv: "y", within: "W" }).anova.table[0];
// ≈ [1.735, 6.940, 0.21653, 35.876, 0.84607, 0.00026363] (num Df, den Df, MSE, F, ges, p。GG で補正)
```

### 混合モデル

`lmer` は、lme4 の線形混合モデルを REML または最尤法で当てはめます。独立した分野
`@numero-uno-jpn/rstats/mixed` (CDN では `dist/mixed.js`) にあり、1 ファイルにまとめたビルドには含めていません。

```ts
import { lmer, lmerSummary, lmerAnova } from "@numero-uno-jpn/rstats/mixed";

const d = { subj: ["s1", "s2", "s3", "s4", "s5", "s6"].flatMap((s) => [s, s, s, s]),
            day: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
            rt: [251, 262, 280, 293, 230, 251, 265, 282, 270, 275, 290, 318,
                 242, 263, 270, 296, 260, 284, 309, 330, 238, 245, 262, 268] };
const fit = lmer("rt ~ day + (day | subj)", d);   // R: lme4::lmer(rt ~ day + (day | subj), d)
fit.fixef;                       // [247.65, 16.4]
fit.coefTable.stdError;          // ≈ [5.3177, 1.7104]
fit.varCorr[0].sd;               // ≈ [12.485, 3.6894] (subj の切片と傾き。VarCorr)
fit.varCorr[0].corr[0][1];       // ≈ 0.6737
fit.sigma;                       // ≈ 4.4385
fit.ranef[0].values[1];          // ≈ [-13.118, -1.0038] (s2 の ranef)
fit.REMLcrit;                    // ≈ 158.563

// lmerTest の検定 (Satterthwaite の自由度)
const s = lmerSummary(fit);      // R: summary(lmerTest::lmer(rt ~ day + (day | subj), d))
s.df;                            // ≈ [5, 5]
s.pValue;                        // ≈ [8.6215e-8, 0.00020903]
lmerAnova(fit).F;                // ≈ [91.942] (Type III。R: anova(fit))
```

推定値は REML 基準の厳密な最適点です。lme4 の最適化はその手前で止まるので、分散成分は lme4 と
有効数字 5〜9 桁程度まで、固定効果と対数尤度はそれ以上の桁まで一致します。
`lmerSummary`、`lmerContest`、`lmerAnova` は、lmerTest の Satterthwaite の自由度による t 検定と F 検定、
Type I・II・III の分散分析表を返します (自由度はその最適点で厳密な導関数から求めます。lmerTest は lme4 の
最適点で数値微分します)。`lmerAnova([fit1, fit2])` は、lme4 の `anova()` と同じく当てはめを尤度比検定で比べます。

`glmer` は、lme4 の一般化線形混合モデル (二項、ポアソン、Gamma、inverse.gaussian、gaussian の族とそのリンク) を、
ラプラス近似で、またスカラーの変量効果の項が 1 つなら適応的 Gauss-Hermite 求積 (`nAGQ` 2〜100) で当てはめます:
`glmer("y ~ x + (1 | g)", d, { family: "poisson" })`。`glmerSummary` は p 値つきの係数表、`glmerAnova` は分散分析表
または glmer・lmer・glm の当てはめの尤度比検定による比較、`glmerPredict` と `lmerPredict` は予測 (新しいデータ、
一部または全部を除いた変量効果、標準誤差つきも可) を返します。`lmer` と同じく推定値は厳密な最適点です。標準誤差と
`nAGQ > 1` については[違い](docs/ja/differences-from-r.md#design-choice-mixed-models)を見てください。

`confintLmer` と `confintGlmer` は、当てはめたモデルの信頼区間を返します (既定はプロファイル尤度法、
`method: "Wald"` で Wald 法、`method: "boot"` でパラメトリック・ブートストラップ)。`simulateLmer` と `simulateGlmer` は、
当てはめたモデルから応答データを生成します (新しいデータ `newdata` と新しいパラメータ `newparams` でも)。
シミュレーションの回数は `nsim`、乱数の seed は `seed` で指定します。`bootMerLmer` と `bootMerGlmer` は lme4 の
`bootMer` で、シミュレーションした応答ごとに当てはめ直したモデルの統計量を返します。

### 効果量と検出力

```ts
import { cohensD, etaSquared, Anova, powerTTest, pwrAnovaTest } from "@numero-uno-jpn/rstats";

cohensD([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]);
// ≈ { name: "Cohens_d", value: 2.30726, ci: 0.95, ciLow: 0.68824, ciHigh: 3.85666 } (effectsize::cohens_d)
etaSquared(Anova(fit, { type: 3 })).table[0];   // ≈ [0.95068, 0.95, 0.82023, 1] (fit は上の例のもの。偏 η²、片側の信頼区間)
powerTTest({ delta: 0.5, power: 0.8 }).n;       // ≈ 63.766 (1 群あたり、power.t.test)
pwrAnovaTest({ k: 3, f: 0.25, power: 0.8 }).n;  // ≈ 52.397 (pwr::pwr.anova.test)
```

信頼区間の限界は厳密な解です。effectsize は最適化で求めるので、1e-9 程度 (ときに 3e-3) ずれます。

### 線形代数

行列は行の配列で表します。

```ts
import { solve, qr, qrCoef, svd, eigen } from "@numero-uno-jpn/rstats";

solve([[2, 1], [1, 3]]);            // [[0.6, -0.2], [-0.2, 0.4]]
const q = qr([[1, 1], [1, 2], [1, 3]]);
qrCoef(q, [1, 3, 4]);               // ≈ [-0.333, 1.5] (最小二乗)
svd([[1, 4], [2, 5], [3, 6]]).d;    // ≈ [9.508032001, 0.7728696357]
eigen([[2, 1], [1, 3]]).values;     // ≈ [3.618033989, 1.381966011]
```

## 含まれるもの

メインの入口 `@numero-uno-jpn/rstats` (CDN では `dist/rstats.js`) にあるもの:

| 分野 | 関数 (R と名前が違うものは括弧内が R の名前) |
|---|---|
| 特殊関数 | `gamma`, `lgamma`, `beta`, `lbeta`, `choose`, `lchoose`, `factorial`, `lfactorial`, `digamma`, `trigamma`, `psigamma`, `besselI`, `besselK`, `besselJ`, `besselY`。R にはない `erf`, `erfc`, `erfinv`, `erfcinv`, `gammainc`, `perm` と、R の C API (Rmath.h) の `log1pmx`, `lgamma1p`, `log1mexp`, `log1pexp` も |
| 分布 (d/p/q) | 正規、t、カイ二乗、F、ベータ、ガンマ、二項、ポアソン、一様、指数、対数正規、ロジスティック、コーシー、ワイブル、幾何、負の二項、超幾何、Wilcoxon の符号付き順位と順位和、スチューデント化された範囲 (`ptukey`, `qtukey`)、2 標本 Smirnov 統計量 (`psmirnov`, `qsmirnov`、同順位つきも厳密)、一致の確率 (`pbirthday`, `qbirthday`)、非心カイ二乗・t・F・ベータ (`ncp`)。多項分布の確率 (`dmultinom`)。多変量正規分布と多変量 t 分布 (`pmvnorm`・`pmvt`・`qmvnorm`・`qmvt`、mvtnorm)。逆ガンマ、Kumaraswamy、Pareto、三角、Laplace (extraDistr) と逆正弦。`distSummary` (平均・分散・標準偏差・中央値・最頻値・歪度・尖度)。分布の引数はベクトルでもよく、R と同じく使い回す (1.48.0) |
| 乱数 | `setSeed` (`set.seed`), `RNGkind` (Mersenne-Twister と L'Ecuyer-CMRG、`sample.kind` の Rejection と Rounding), `getRandomSeed`/`setRandomSeed` (`.Random.seed`), `nextRNGStream`/`nextRNGSubStream` (`parallel`), 26 個の `r*` 関数, `sample`, `sampleInt` (`sample.int`), `r2dtable`, `mvrnorm` (`MASS::mvrnorm`), `rWishart`, `rsmirnov`。1.48.0: R のほかの乱数の種類 (Wichmann-Hill・Marsaglia-Multicarry・Super-Duper・Knuth-TAOCP・Knuth-TAOCP-2002、正規の Box-Muller・Kinderman-Ramage)、`r` 関数の引数の使い回し、`rnegbin` (MASS) |
| 記述統計 | `sum`, `prod`, `mean`, `weightedMean` (`weighted.mean`), `variance` (`var`), `sd`, `median`, `range`, `cumsum`, `cumprod`, `cummax`, `cummin`, `diff`, `quantile`, `IQR`, `fivenum`, `mad`, `rank`, `cov`, `cor`, `tabulate`, `table`, `unique`, `cut`, `findInterval`, 分割表 (`xtabs`, `ftable`, `addmargins`, `propTable` (`prop.table`), `marginTable` (`margin.table`)), `pretty`, `hist`, `ecdf`, `density`, `bwNrd0`, `bwNrd`, `qqnorm`, `qqline`, `ppoints`, `boxplotStats` (`boxplot.stats`), `lowess`, `scale`, `skewness`, `kurtosis`, `geometricMean`, `modes`, `meanAD`, `cv`。管理図 (qcc): `qcc` (xbar・R・S・個別値・p・np・c・u・g)、`shewhartRules`、`cusum`、`ewma`、`ewmaSmooth`、`ocCurves`、`processCapability`、`mqcc` (Hotelling の T2)、`qccOverdispersionTest`、`paretoChart`、`qccGroups`、メディアン管理図 `medianChart`。`medpolish` (Tukey の median polish) |
| データの扱い | `completeCases` (`complete.cases`)、`naOmit` (`na.omit`)、`naResid` (`naresid`。モデルと検定の formula の形のオプション `naAction` (R の `na.action`: `"omit"`・`"exclude"`・`"fail"`) とともに)、`subset`、`merge`、データフレームの `rbind`・`cbind`、`tapply`、`split`、`aggregate`、`pivotLonger` と `pivotWider` (tidyr)、`fromRows` と `toRows` (行のオブジェクトの配列とデータフレームの相互の変換)。検定の formula 版 (`tTest("y ~ g", data)`、`kruskalTest`、`friedmanTest("y ~ w \| b", data)`、`corTest("~ x + y", data)` など) |
| 検定 | `tTest`, `chisqTest`, `fisherTest`, `wilcoxTest`, `corTest`, `binomTest`, `poissonTest`, `propTest`, `mcnemarTest`, `varTest`, `bartlettTest`, `kruskalTest`, `friedmanTest`, `quadeTest`, `flignerTest`, `moodTest`, `onewayTest`, `shapiroTest`, `mantelhaenTest`, `ansariTest`, `ksTest`, `pairwiseTTest`, `pairwiseWilcoxTest`, `pairwisePropTest`, `aov` (一元配置。表は当てはめの `aovSummary`), `TukeyHSD`, `zTest`, `brunnerMunzelTest`, `tamhaneT2Test` (Tamhane の T2 と T2')、`pageTest`、`grubbsTest`・`pgrubbs`・`qgrubbs`、`pAdjust` (`p.adjust`)。R 4.6 の `free1way` (`free1way.test`) と `free1waySummary`・`free1wayConfint`・`rfree1way`・`powerFree1wayTest` (`power.free1way.test`) |
| ほかの検定 | `leveneTest`、`propTrendTest` (`prop.trend.test`)、`jonckheereTest`、`cochranQTest`、`adTest`、`lillieTest`、`cvmTest`、`sfTest`、`pearsonTest` (car、DescTools、clinfun、nortest)。`tTOST`、`tsumTOST`、`logTOST`、`wilcoxTOST`、`bootTTOST` (TOSTER: t・対数・Wilcoxon・ブートストラップの t の同等性検定と最小効果検定) |
| 分割表と比率 | `binomCI`、`binomDiffCI`、`binomRatioCI` (DescTools の `BinomCI`、`BinomDiffCI`、`BinomRatioCI`)、`oddsRatio` (epitools と epiR のスコア区間)、`fisherTest(x, { midp: true })` (exact2x2)、`boschlooTest` (Exact)、`gTest`、`stuartMaxwellTest`、`goodmanKruskalGamma` (DescTools)、`lblTest` (coin)、`chisqTest(x, { nMinus1: true })` (Campbell の N − 1 検定) と Freeman-Tukey 残差、`tost` (equivalence)、`binomDiffEquivalenceTest` (2 つの比率のスコア法の TOST) |
| 多重比較 | `dscfAllPairsTest` (Steel-Dwass)、`kwAllPairsDunnTest`、`kwManyOneDunnTest`、`manyOneUTest` (Steel の多対一の順位検定)、`dunnettTest`、`gamesHowellTest`、`tukeyTest`、`kwAllPairsConoverTest`、`kwManyOneConoverTest`、`kwAllPairsNemenyiTest`、`frdAllPairsConoverTest`、`frdAllPairsNemenyiTest`、`frdManyOneNemenyiTest`、`scheffeTest`、`williamsTest`、`shirleyWilliamsTest` (PMCMRplus)、`scheffePostHoc` (DescTools の `ScheffeTest`)、`dunnTest` (dunn.test)、`glhtDunnett` (multcomp) |
| 分散分析 | formula で呼ぶ `aov` と `aovSummary` (多元、交互作用、共変量、`Error()` の層), `anova` (`anova.lm`。逐次の表とモデルの比較), `Anova` (car の Type II と III), `aovEz` (afex。反復測定と混合計画、Greenhouse-Geisser と Huynh-Feldt の補正、一般化 η² と偏 η²), `mauchlyTest` (`mauchly.test`) |
| 効果量と検出力 | `cohensD`, `hedgesG` (effectsize。信頼区間は厳密な限界), `etaSquared`, `omegaSquared`, `epsilonSquared` (偏・一般化。`anova` と `Anova` の表から), `powerTTest`, `powerPropTest`, `powerAnovaTest` (`power.*.test`), `pwrTTest`, `pwrT2nTest`, `pwr2pTest`, `pwr2p2nTest`, `pwrPTest`, `pwrNormTest`, `pwrRTest`, `pwrChisqTest`, `pwrAnovaTest`, `pwrF2Test`, `esH`, `esW1`, `esW2`, `cohenES` (pwr) |
| 試験デザインの標本サイズと検出力 | `epiSsequb`・`epiSsequc`・`epiSsninfb`・`epiSsninfc`・`epiSssupb`・`epiSssupc` (epiR: 比率と平均の同等性・非劣性・優越性)、`epiSssimpleestb`・`epiSssimpleestc` (epiR: 割合や平均を推定するための標本サイズ)、`powerPaired2x2` (対応のある 2 × 2 表の正確な McNemar 検定の検出力)、`ssizePaired2x2` (その標本サイズ)、`ssizeCT`・`powerCT`・`ssizeEpi`・`powerEpi`・`numDEpi` (生存時間の標本サイズと検出力。パイロットデータからも)、`powerEpiInt`・`ssizeEpiInt` (Cox モデルの交互作用)、`powerStratify`・`ssizeStratify` (層別 log-rank 検定) (powerSurvEpi)、`ph2simon`・`ph2single` (Simon の 2 段階デザインと 1 段階デザイン)、`gsdesignNormal`・`gsdesignBinomial`・`gsdesignSurvival` (群逐次デザイン) (clinfun)、`twoSampleProportionEquality`・`twoSampleProportionEquivalence`・`twoSampleProportionNis`・`twoSampleMeanEquality`・`twoSampleMeanEquivalence`・`twoSampleMeanNis`・`twoSampleSurvivalEquality`・`twoSampleSurvivalEquivalence`・`twoSampleSurvivalNis`・`coxEquality`・`coxEquivalence`・`coxNis`・`mcnemarSampleSize` (`McNemar.Test`) (TrialSize: 比率・平均・登録期間のある指数分布のハザード・Cox モデルの差・同等性・非劣性・優越性の検定と McNemar 検定。1.44.0)、`wpRmanova` (`wp.rmanova`)・`wpCorrelation` (`wp.correlation`) (WebPower: 反復測定分散分析と相関)、`selectionDesign` (ランダム化第 II 相の選択デザイン、Simon, Wittes and Ellenberg 1985) |
| 線形モデル | `lm` (formula とデータフレーム、または行列で渡す。`summary` の値も返す), `modelMatrix` (`model.matrix`), `confint`, `predict`, `lmHatvalues`, `lmRstandard`, `lmRstudent`, `lmCooksDistance`, 影響診断 (`lmInfluence` (`lm.influence`), `lmDfbeta`, `lmDfbetas`, `lmDffits`, `lmCovratio`, `lmInfluenceMeasures` (`influence.measures`))。`glm` (formula とデータフレーム、または行列で渡す。R の `stats` のすべての族とリンク) と `glmSummary` (`summary.glm`)、`svyglm` (逆確率重みに対する `survey::svyglm`: デザインに基づく標準誤差)、`glmResiduals` (4 種類)、`glmHatvalues`、`glmRstandard`、`glmCooksDistance`、R 4.6 の影響診断 (`glmInfluence`・`glmDfbeta`・`glmDfbetas`・`glmDffits`・`glmCovratio`・`glmRstudent`・`glmInfluenceMeasures`)、`glmPredict` (標準誤差つき)、`glmConfint` (プロファイル尤度、厳密な限界)、`glmAnova` (`anova.glm`)。`vcovHC`、`vcovCL` (sandwich: HC0〜HC5、一元と多元のクラスター)、`coeftest`、`coefci` (lmtest)。`step`、`stepAIC` (lm と glm の AIC・BIC による段階的な変数選択)、`drop1`、`add1`、`extractAIC`、`simulateLm`・`simulateGlm` (lm・glm・glm.nb の当てはめの R の `simulate`、1.48.0) |
| モデル式 | formula を取るすべての関数で、R の呼び出し `log()`、`sqrt()`、`exp()`、`I()`、`poly()`、`ns()`、`bs()`、`scale()`、`factor()`、`offset()`、変換した応答、`.` を使える。新しいデータでの予測は当てはめた基底を使い回す (safe prediction)。`coxph`・`survfit`・`survreg` は `Surv(time, status) ~ x + strata(g) + cluster(id)` ([モデル式](docs/ja/formulas.md)) |
| 生存時間解析 | `survdiff` (log-rank と G-rho 族)、`survfit` (Kaplan-Meier と Nelson-Aalen・Fleming-Harrington の累積ハザード、重み (逆確率重みも)、ロバスト標準誤差、信頼区間、中央値、制限平均、計数過程データ)、`rmst2` (非調整・共変量調整の制限平均生存時間と制限平均損失時間)、`coxph` (Cox 回帰。Efron と Breslow のタイ、ケース重み、層、Wald・尤度比・スコア検定、計数過程データ、ロバスト分散と `cluster`)、`coxphResiduals` (スコア・dfbeta・dfbetas の残差)、`survfitCoxph` (Cox の当てはめの共変量の値ごとの調整生存曲線: `survfit(coxph, newdata)`)、`clogit` (マッチした組の条件付きロジスティック回帰: 正確な尤度と近似の尤度)、`coxZph` (比例ハザード性の検定)、`cuminc`・`timepoints` (累積発生率と Gray の検定)、`crr`・`predictCrr` (Fine-Gray 回帰 (打ち切りの群つきも) と予測)、`survreg`・`survregPredict`・`survregResiduals` (パラメトリックな加速故障時間回帰)。`coxph` の frailty 項 (gamma と gaussian、em・reml・aic・df・fixed の方法)、`tt()` 項 (時間で変換した共変量)、`strata()` との交互作用。`survSplit`・`tmerge`・`tmergeCounts` (計数過程のデータ)。1.48.0: `concordance` (survival のもの、分散つき)、`coxphResiduals` の martingale・deviance・Schoenfeld・scaled Schoenfeld・partial、`ties: "exact"`、層と計数過程の当てはめからの `survfitCoxph`、`cluster` つきの `survreg` |
| 診断の精度と測定法の比較 | `roc`、`auc`、`ciAuc` (`ci.auc`)、`rocTest` (`roc.test`)、`coords`、`varRoc` (`var`)、`covRoc` (`cov`)、`powerRocTest` (`power.roc.test`)、`multiclassRoc` (`multiclass.roc`)、`smoothRoc` (`smooth`)、`ciCoords` (`ci.coords`) (pROC: DeLong の区間と検定、ブートストラップ、Venkatraman の検定、部分 AUC とその区間、特異度・感度の検定、Obuchowski の分散)、`diagnosticTests` (epiR の `epi.tests`。Youden 指数と NND も)、`blandAltman` (BlandAltmanLeh の `bland.altman.stats`)、`blandAltmanRegression`・`blandAltmanRepeated` (回帰に基づく一致の限界と反復測定の一致の限界。Bland and Altman 1999、2007)、`mcreg` (mcr: Deming 回帰、重み付き Deming 回帰、Passing-Bablok 回帰 (階級版と等変版も)、Theil-Sen 回帰、最小二乗回帰。重み付き Deming 以外は mcr の解析的な区間も)。時間依存 ROC: `timeROC` (timeROC: 累積/動的の AUC、打ち切りの重みは Kaplan-Meier・Cox・Aalen、競合リスク、iid 表現による標準誤差)、`timeROCConfint`、`timeROCCompare`、`timeROCAucCurve`、`timeROCAucDiff`、`seSpPPVNPV`、`survivalROC` (survivalROC の Kaplan-Meier 推定量と最近傍推定量)、`ciSe`・`ciSp`・`ciThresholds` (`ci.se`・`ci.sp`・`ci.thresholds`、1.48.0) |
| 一致度と信頼性 | `kappa2`、`kappamFleiss`、`icc`、`kendallW` (`kendall`) (irr)、`ICC` (psych: Shrout と Fleiss の 6 つの形式。欠測した評定も)、`cronbachAlpha`、`partialR` (psych)、`polychor`、`polyserial` (polycor)、`pbvnorm`、`factanal`、`omega` (McDonald の ω。psych) |
| メタ分析 | `escalc` (効果量と推定値の分散 (sampling variance))、`rma` (等効果・ランダム効果のメタ分析とメタ回帰。tau2 の 12 の推定量と利用者の重み)、`confintRma`・`predictRma`・`regtest`・`rmaMh`・`rmaPeto`・`rmaGlmm`・`rmaMv` (多層・多変量のモデル。既知の相関行列、空間・CAR・GEN の構造も)・`profileRmaMv`・`confintRmaMv`・`predictRmaMv`・`robustRma` (clubSandwich の CR2 も)・`vcalc`・`ranktest` (metafor)。`metagen`・`metabin`・`metacont`・`metainc`・`metacor`・`metamean`・`metarate`・`metaprop`・`metapropGlmm`・`metaSubgroup`・`metabias`・`metareg`・`metainf`・`metacum`・`baujat`・`trimfill`・`heterogeneityIntervals`・`genqInterval`・`pWeightedChisq` (meta)。ネットワークメタ分析: `netmeta`・`netrank`・`netsplit`・`netleague`・`decompDesign`・`netmeasures`・`netconnection`・`pairwise`・`netcomb`・`discomb`・`netposet` (netmeta)、`leave1outRmaMh`・`cumulRmaMh` (metafor の rma.mh・rma.peto の当てはめの `leave1out` と `cumul`、1.48.0) |
| 線形代数 | `matMul` (`%*%`), `add`, `subtract`, `multiply`, `divide`, `outer`, `t`, `diag`, `cbind`, `rbind`, `matrix`, `kronecker`, `seq`, `crossprod`, `tcrossprod`, `norm`, `backsolve`, `forwardsolve`, `chol`, `chol2inv`, `qr` と `qrQ`, `qrR`, `qrX`, `qrCoef`, `qrQy`, `qrQty`, `qrResid`, `qrFitted`, `qrSolve` (`qr.Q` …), `solve`, `det`, `determinant`, `rcond`, `kappa`, `svd`, `eigen`, `lu`, `prcomp`, `ginv` (MASS)、`schur`、`expm` |
| 数値計算 | `integrate`, `optimize`, `optim`, `optimHess`, `nlm`, `nlminb`, `constrOptim`, `polyroot`, `uniroot`, `approx`, `spline`, `splinefun`, `splinefunH`, `barylag`, `hermiteInterp`, `ode`, `grad`, `jacobian`, `hessian` |

それぞれのサブパス (`@numero-uno-jpn/rstats/<分野>`、CDN では `dist/<分野>.js`) にだけあり、メインの入口にはないもの:

| 分野 | 関数 (R と名前が違うものは括弧内が R の名前) |
|---|---|
| 回帰 (`/regression`) | `glmNb`・`glmNbAnova`・`negativeBinomial`・`thetaMl`・`thetaMd`・`thetaMm` (MASS: theta を最尤法で推定する負の二項回帰、`glm` で使うその分布族、theta の推定、1.42.0)、`tobit`・`tobitSummary` (AER: `survreg` の上の Tobit 回帰、下限・上限、survreg のどの分布でも)、`betareg`・`betaregSummary`・`betaregConfint`・`betaregPredict`・`betaregResiduals` (betareg: 精度が定数か回帰のベータ回帰、平均のリンク 6 つ、最尤・バイアス補正・バイアス減少)、`loglin`・`loglm`・`loglmResiduals`・`loglmAnova` (反復比例当てはめによる対数線形モデル)、`multinom`・`multinomSummary`・`multinomConfint`・`multinomPredict`・`multinomAnova`・`multinomVcov` (nnet: 重みと decay つきの多項ロジスティック回帰)、`polr`・`polrSummary`・`polrVcov`・`polrPredict`・`polrConfint`・`polrAnova` (MASS: logistic・probit・cloglog・loglog・cauchit のリンクによる順序ロジスティック回帰)、`rlm`・`rlmSummary`・`rlmVcov`・`psiHuber`・`psiHampel`・`psiBisquare` (MASS: M 推定と MM 推定によるロバスト回帰)、`nls`・`nlsSummary`・`nlsVcov`・`nlsPredict`・`nlsConfint`・`nlsAnova` (非線形最小二乗法: 既定・`plinear`・`port` のアルゴリズムと 10 個の自己開始モデル)、`rq`・`rqSummary`・`rqPredict`・`rqPredictInterval`・`rqAnova` (分位点回帰)、`geeglm`・`geeSummary`・`geeVcov`・`geePredict`・`geeAnova`・`geeQIC` (一般化推定方程式)、`glmnet`・`glmnetCoef`・`glmnetPredict`・`cvGlmnet` (Gaussian・binomial・Poisson・multinomial の正則化回帰)、`btm`・`btAbilities`・`countsToBinomial` (BradleyTerry2: 一対比較、対象の共変量と変量効果の PQL も)、`qvcalc`・`worstErrors` (準分散)、`clm`・`clmSummary`・`clmVcov`・`clmPredict`・`clmAnova`・`clmConfint`・`clmNominalTest`・`clmScaleTest` (ordinal: 5 つのリンク、構造のある閾値、名義効果と尺度効果の累積リンクモデル)。`mle` (stats4) と `mleSummary`・`mleProfile`・`mleConfint`、`getInitial` と自己開始モデル `SSlogis`・`SSfpl`・`SSmicmen`・`SSasymp`・`SSasympOff`・`SSasympOrig`・`SSbiexp`・`SSfol`・`SSgompertz`・`SSweibull`。分散分析の補助 `proj`・`modelTables` (`model.tables`)・`seContrast` (`se.contrast`)・`replications`・`alias`・`dummyCoef` (`dummy.coef`) (`Error()` の層にも)。`line` (Tukey の抵抗性のある直線)、`clmSlice`・`clmConvergence` (ordinal の `slice` と `convergence`、1.48.0) |
| 混合モデル (`/mixed`) | `lmer` (lme4: REML と最尤法、相関のある変量効果と相関のない変量効果、交差と入れ子の群。`fixef`、`vcov`、`VarCorr`、`ranef`、`logLik`、`AIC`、`BIC`、`REMLcrit`、`isSingular`)、`lmerSummary`・`lmerContest`・`lmerAnova` (lmerTest: Satterthwaite の t 検定と F 検定、Type I/II/III の分散分析表。当てはめどうしの尤度比検定)、`glmer` (lme4: glm のすべての族、ラプラス近似と適応的 Gauss-Hermite 求積)、`glmerSummary`・`glmerAnova`・`glmerPredict`・`lmerPredict`・`confintLmer`・`confintGlmer` (プロファイル、Wald、パラメトリック・ブートストラップ)・`simulateLmer`・`simulateGlmer` (`newdata`・`newparams` も)・`bootMerLmer`・`bootMerGlmer` (lme4 の `bootMer`)、`clmm`・`clmmSummary`・`clmmVcov`・`clmmPredict`・`clmmAnova` (ordinal: ラプラス近似または Gauss-Hermite 求積による累積リンク混合モデル、変量傾き、交差と入れ子の項)、`coxme`・`coxmePredict`・`coxmeAnova` (coxme: 変量切片と変量傾き、入れ子と交差の項を持つ Cox モデル、積分部分尤度のラプラス近似、R の疎な近似)。1.48.0: lmer の `weights`・`offset`・`subset`・`control`・`start`、lmerTest の Kenward-Roger 法の検定、`ranova`・`lsMeans` (`ls_means`)・`lmerStep` (`step`) |
| 推定周辺平均 (`/emmeans`) | `emmeans`、`refGrid`、`contrast`、`pairs`、`emtrends`、`jointTests`、`regrid`、`emmSummary`、`emmConfint`、`emmTest` (emmeans: 重み・`at`・`by` つきの周辺平均、tukey・scheffe・sidak・bonferroni・dunnettx・mvt と p.adjust の調整つきの対比、glm と変換した応答の応答の尺度、R の "(confounded)" の行つきの同時検定、傾き、`mult.levs` つきの manova の多変量応答、偏りを補正した逆変換、`pairwise ~ A` のような両辺の式、反事実 (G 計算) のグリッド)。lm・aov・glm・lmer (Kenward-Roger・Satterthwaite・漸近の df: `kenwardRoger`)・glmer と、clm・clmm・polr (latent・linear.predictor・cum.prob・exc.prob・prob・mean.class・scale のモード)、coxph・coxme (対数ハザード比の尺度、ハザード比)、`emmprep` を通した metafor の当てはめに対応 |
| データファイル (`/io`) | `readSas`・`readXpt`・`readSav`・`readPor`・`readDta`・`asFactor` (haven: SAS の `.sas7bdat`、SAS transport の `.xpt` V5・V8、SPSS の `.sav`・`.zsav`・`.por`、Stata 4〜19 の `.dta` (形式 104〜121、1.37.0)。変数ラベル・値ラベル・利用者欠測と Stata の拡張欠測つき、日付は R と同じ数) 、`readCsv`・`readCsv2`・`readDelim`・`readDelim2`・`readTable` (base R の read.csv の仲間: CSV・TSV などの区切りのある文字、type.convert の型の変換)、`readXlsx`・`excelSheets` (readxl: Excel の `.xlsx`。readxl の列の型の推定・`range`・`skip`・`na` とその警告)。ファイルのバイト列から同期で読み、ブラウザでも Node でも動く。日本語は UTF-8・Shift_JIS (CP932)・EUC-JP に対応し、文字コードを宣言しないファイルは自動で判定 (少し壊れたバイトがあっても残りは読める)。壊れた CSV も読めるだけ読み、直した行を警告で示す (R と同じ動きは `strict: true`) |
| 読みやすい出力 (`/format`) | `format`・`print` (どの結果も R の `print` のように手軽に文字や Markdown に。検定と当てはめたモデルは専用の並べ方、ほかは項目ごと)、`toBlocks` (言語に依らない中間の形。独自の描画に。その言葉は `resolveText`)。英語 (`localeEn`、既定) と日本語 (`localeJa`)、または独自の辞書。結果の警告もその言語で出し、1 つの警告は `translateWarning` で訳す (1.47.0)。`report` (結果を APA の書式の 1 文に。論文の本文用、8 言語、1.47.0)。R の print との違い: [分析の手引き 12](docs/ja/guide/12-printing-results.md) |
| format の言語の追加 (`/locales`) | `localeZh`・`localeKo`・`localeEs`・`localeDe`・`localeFr`・`localePt`: `format` と `print` の中国語 (簡体字)・韓国語・スペイン語・ドイツ語・フランス語・ポルトガル語 (ブラジル) の辞書 (1.40.0。機械翻訳し jamovi の訳と照合) |
| R のコード (`/r-code`) | `rCode`: rStats.js の呼び出しと同じ計算をする R のコード (レポートに載せる、R で確かめる)。`ref` で、引数の代わりに R の式 (データフレームや前の当てはめ) を置ける。R の結果が違うときは、コードの代わりに理由を返す。いまは `glm` (式の形)・`glmSummary`・`glmAnova`・`glmPredict`・`glmResiduals`・`coefci` と、分割表の効果量 (`binomCI`・`binomDiffCI`・`binomRatioCI`・`oddsRatio`・`diagnosticTests`・`goodmanKruskalGamma`・`kappa2`・`kappamFleiss`・`polychor`・`esH`・`esW2`) と、メタ分析 (`escalc`・`rma`・`confintRma`・`predictRma`・`regtest`・`ranktest`・`rmaMh`・`rmaPeto`・`metagen`・`metabin`・`metacont`・`metainc`・`metacor`・`metamean`・`metarate`・`metaprop`・`metainf`・`metacum`・`metabias`・`metareg`・`baujat`)、推定周辺平均 (`refGrid`・`emmeans`・`contrast`・`pairs`・`emmSummary`・`emmConfint`・`emmTest`・`emtrends`・`jointTests`・`regrid`)と、混合モデル (`lmer`・`glmer`・`lmerSummary`・`glmerSummary`・`lmerAnova`・`glmerAnova`・`lmerContest`・`lsMeans`・`ranova`・`lmerStep`・`lmerPredict`・`glmerPredict`・`confintLmer`・`confintGlmer`) (1.51.0) |
| 多変量解析 (`/multivariate`) | `mahalanobis`・`covWt` (`cov.wt`)・`cov2cor`、`princomp` と `princompPredict`・`princompSummary`、`varimax`・`promax`、`manova`・`manovaSummary` (逐次 MANOVA: Pillai・Wilks・Hotelling-Lawley・Roy)、`lda`・`ldaPredict` (線形判別分析)、`cancor` (正準相関)、`dist`・`asDist`・`hclust`・`cutree`・`kmeans` (クラスタ分析)、`silhouette` (cluster)、`ckmeans` (Ckmeans.1d.dp: 1 次元の最適な k-means、1.38.0)、`classIntervals` (classInt: 14 の style すべての階級区分、1.38.0)、`naiveBayes`・`naiveBayesPredict` (e1071: 単純ベイズ分類器、1.38.0)、`cmdscale` (古典的多次元尺度法)、`ca`・`caSummary`・`caCoord` (対応分析)、`mjca` (多重対応分析)、`sammon`・`isoMDS` (非計量多次元尺度法) |
| 時系列 (`/timeseries`) | `acf`、`pacf`、`ccf`。`arima`、`predictArima`、`arima0`、`ar`、`specAr` (`spec.ar`)、`holtWinters`、`stl`、`decompose`、`tsFilter` (`filter`)、`diffinv`、`boxTest` (`Box.test`)、`supsmu` (stats)。`forecastArima` (`Arima`)、`autoArima` (`auto.arima`)、`ets`、`forecast`、`meanf`、`naive`、`snaive`、`rwf`、`ses`、`holt`、`hw`、`thetaf`、`croston`、`stlf`、`stlm`、`mstl`、`tslm`、`cvLm` (`CV`)、`boxCox`、`boxCoxLambda`、`ndiffs`、`nsdiffs`、`ocsbTest`、`accuracy`、`dmTest`、`tsCV`、`naInterp`、`tsoutliers`、`tsclean`、`fourier`、`easter`、`bizdays` などの補助関数 (forecast)。`adfTest`、`kpssTest`、`ppTest`、`poTest`、`jarqueBeraTest`、`runsTest`、`terasvirtaTest`、`whiteTest` (tseries)。`fft`、`mvfft`、`nextn`、`convolve`、`kernel`、`kernapply`、`dfKernel`、`bandwidthKernel`、`specTaper`、`specPgram`、`spectrum`、`cpgram`、`armaAcf`、`armaToMa`、`acf2Ar`、`arimaSim`、`makeArima`、`kalmanLike`、`kalmanRun`、`kalmanSmooth`、`kalmanForecast`、`structTS`、`tsSmooth`、`tsdiag` |
| 平滑化 (`/smoothing`) | `loess` (1 変数では R と同じ補間面、正確な統計量) と `predictLoess`・`anovaLoess`・`loessSmooth` (`loess.smooth`)、`smoothSpline` (`smooth.spline`) と `predictSmoothSpline`・`nknotsSmspl` (`.nknots.smspl`)、`supsmu` (重みと周期つき)、`lowess`、`runmed`、`smoothEnds`、`tukeySmooth` (`smooth`)、`ksmooth`、`isoreg`。splines パッケージ: `bs`・`ns`・`predictBasis`・`splineDesign`・`interpSpline`・`periodicSpline`・`polySpline`・`predictSpline`・`backSpline`・`splineKnots`・`splineOrder`。`ppr` と `pprPredict` (射影追跡回帰) |
| 因果推論 (`/causal`) | `match` (傾向スコアのマッチング: `ties = FALSE`・`replace = FALSE` の `Matching::Match`。ATT・ATE・ATC、1:M、キャリパー)、`matchWeights` (`cobalt::get.w`)、`weightit` (逆確率重み: glm・cbps・ipt・ebal の `WeightIt::weightit`。ATE・ATT・ATC・ATO)、`trimWeights`・`weightSummary`、`lmWeightit`・`glmWeightit`・`coxphWeightit` (重みを推定したことまで考えた分散でアウトカムを比べるモデル: `WeightIt::lm_weightit`・`glm_weightit`・`coxph_weightit`)、`balTab` (マッチング・重み付けの前後の標準化平均差と分散比: `cobalt::bal.tab`)、`tableOneSmd` (`tableone::ExtractSmd`)、`mediate` (因果媒介分析: `mediation::mediate`、準ベイズ近似とブートストラップ)、`simSlopes`・`johnsonNeyman` (`interactions::sim_slopes`)、`sobelTest`・`mediationMonteCarlo`・`moderatedMediation` (index of moderated mediation) |
| 描画用のデータ (`/plot`) | R の図が描く値を、どの描画ライブラリにも渡せる行の配列で返す: `survPlotData`、`cumincPlotData`、`rocPlotData`、`forestPlotData`、`funnelPlotData`、`netgraphData`、`qqPlotData`、`densityPlotData`、`boxplotData`、`ecdfPlotData`、`histPlotData`、`lmDiagnosticsData`、`coefPlotData`、`predictionBandData`、`acfPlotData`、`forecastPlotData`、`dendrogramData`、`biplotData`、`emmipData`、`emmPlotData`、`ordinalProbData`、`survTableData`、`coxphForestData`、`labbePlotData`、`baujatPlotData`、`blandAltmanPlotData`、`qccPlotData`、`cusumPlotData`、`ewmaPlotData` ([結果の描画](docs/ja/plotting.md)) |

## 文書

- [API リファレンス](https://numero-uno-jpn.github.io/rStats.js/ja/api/): すべての関数のオプション・結果・使用例 (使用例は
  テストで実行しています。`npm run docs` で手元でも作れます)。
- [文献の一覧](docs/references/README.md): 各関数の根拠となる文献 (API の各ページに表示します)。
- [rStats.js の R の関数](docs/ja/r-functions.md): R の関数に当たる rStats.js の名前 (`t.test` → `tTest`)。
- [JavaScript の開発者のための手引き](docs/ja/guide-for-js-developers.md): R の分析の書き方 (データフレーム、欠測値、
  因子、formula) を例とともに説明します。
- [分析の手引き](docs/ja/guide/README.md): よくある分析を R と rStats.js を並べて示す 15 の章 (群の比較、モデルと推定周辺
  平均、順序のある応答、生存時間解析、メタ分析、事後検定と一致度、影響の診断と分割表、平滑化、最適化、スペクトルと状態
  空間モデル、スプラインと分散分析の表、結果の表示: [`format`・`print` が R の print と違う点](docs/ja/guide/12-printing-results.md)、
  計数データの過分散と負の二項回帰、欠測値と `naAction`、標本サイズと検出力 (EZR と ReactiveStat のメニュー
  との対応つき))。
- [モデル式](docs/ja/formulas.md): formula の中の R の呼び出し (`log()`、`poly()`、`ns()`、`Surv()` など) と
  safe prediction。
- [結果の描画](docs/ja/plotting.md): `/plot` の描画用のデータを Observable Plot と Plotly.js で描く方法。
- [jStat からの移行](docs/ja/migrating-from-jstat.md): jStat のすべての関数の置き換え。
- [R との違い](docs/ja/differences-from-r.md)、[精度](docs/ja/accuracy.md)、[性能](docs/ja/performance.md) (速さ、
  バンドルの大きさ、上限)。
- [信頼性](docs/ja/reliability.md): 確かめ方を数で (設計したデータと乱数のデータでの R との照合、行の網羅率、NIST の
  参照データ) と、分かっている弱点、公開した版で見つかった計算結果の誤りのすべて。
  [修正の全記録](docs/ja/fixes.md)。
- [rStats-CS](spec/rstats-cs/README.md): すべての公開関数の、言語に依存しない機械可読の仕様です (TypeScript の宣言と照合した
  JSON の契約。画面を作るための表示名・選択肢の当てはまる条件・値の範囲・エラーの条件も含み、各欄に出所と、ライブラリを
  実際に流して確かめたかどうかの印があります)。repo の中だけにあり、npm のパッケージには入っていません。
- [rstats-ui](https://github.com/numero-uno-jpn/rstats-ui): rStats-CS から、これらの関数の設定画面を作る試験的な別のパッケージです
  (8 言語の表示名と説明、フレームワークに依存しない DOM の描画、サンプルアプリ)。
- [llms.txt](llms.txt): AI のコーディング支援向けに、R のコードを rStats.js の呼び出しに書き換える方法 (英語。npm の
  パッケージにも入っていて、<https://numero-uno-jpn.github.io/rStats.js/llms.txt> でも読めます)。
- [デモ](https://numero-uno-jpn.github.io/rStats.js/demo/): すべての関数をブラウザで試し、R と比べられます。

## 精度

正解の値は [`oracle/`](oracle) の R のスクリプトで作り、[`test/fixtures/`](test/fixtures) に
保存してあります。そのため、テストは R がなくても動きます。各ケースは、R と一致するか、R が
間違っているところでは Rmpfr や gmp で計算した高精度の値と一致すれば合格です。分布の裾の深い
ところや母数の大きいところでは、rStats.js のほうが R より正確なことがよくあります。指数部を
double-double 演算で計算しているためです。詳しくは [docs/ja/accuracy.md](docs/ja/accuracy.md) を
見てください。

## R との違い

違いの多くは、R の精度が落ちるか、R が失敗するケースです。ふだんの使い方に関わる意図的な違いは
次のとおりです。

- `var` は `variance` という名前です。JavaScript では `var` を名前に使えないためです。
- 添字は 0 から始まります。`sampleInt(n)` は `0..n-1` を返します (R の `sample.int()` から 1 を
  引いた値で、乱数の列は同じ)。`qr` と `chol` のピボットも 0 から始まります。
- 固有ベクトルと特異ベクトルの符号が R と違うことがあります (どちらも正しい答えです)。
- 数値の欄と手法の名前はすべて一致します。R の警告は既定では表示しませんが、検定・モデル・当てはめはすべて、
  結果の `warnings` に入れて返します (R の文言で、同じ警告は 1 回ずつ。なければ `[]`)。R のように表示するには
  handler を設定します。handler は、呼び出しの警告を 1 つずつ、呼んだ関数の名前とともに受け取ります:
  `setWarningHandler((message, source) => console.warn(source + ": " + message))`。handler の中で throw すれば
  R の `options(warn = 2)` の代わりになり、`setWarningHandler(null)` で止まります。
- 結果が定義されない入力はエラーにします。R が NaN や意味のない値を返す場合も同じです (たとえば不一致の
  組がない表の `mcnemarTest`、NaN を含む行列の `lu`)。分布の関数 (d/p/q/r) は、R と同じく不正な母数に NaN を返します。
  [全般的な違い](docs/ja/differences-from-r.md#design-choice-general)を見てください。
- 1 本の配列に 2^24 個を超える値を確保する計算や、10 秒ほどを超えて走る計算は、始める前に RangeError を
  投げます。正確な検定では `exact: false` を案内します。R はその多くを、時間がかかっても計算します。
  [上限](docs/ja/performance.md#上限)を見てください。
- 分布の母数は、ベクトルとして使い回されません (リサイクルしない)。
- `lmer` と `glmer` は基準の厳密な最適点を返します。lme4 の最適化はそこへ許容誤差の範囲でしか近づきません。
  また、lme4 の収束の警告は出しません。`nAGQ > 1` の `glmer` の対数尤度は真の値です (lme4 は定数を落とします)。

すべての違いは [docs/ja/differences-from-r.md](docs/ja/differences-from-r.md) にあります。

## ブラウザで使う

バンドラ (Vite、esbuild、webpack、Rollup) を使う場合は、関数を名前で import してください。
使わない関数は取り除かれます。minify と gzip をした後のおおよその大きさは次のとおりです。

| import するもの | gzip |
|---|---|
| `pnorm` | 5.6 KB |
| `setSeed`, `rnorm` | 6.2 KB |
| `solve` / `svd` / `eigen` | 5.7 / 5.7 / 8.6 KB |
| `wilcoxTest` / `fisherTest` / `tTest` | 38.9 / 33.3 / 54.2 KB |
| `qbeta` / `pt` と `qt` | 48.5 / 45.2 KB |
| `glm` と `glmSummary` / `glm` とそのすべての関数 | 60.2 / 79.4 KB |
| `lmer` (`/mixed` から) / `lmerSummary`・`lmerContest`・`lmerAnova` も | 46.2 / 103.2 KB |
| `glmer` (`/mixed` から) / `glmerSummary`・`glmerAnova`・`glmerPredict` も | 71.0 / 98.6 KB |
| `polr` / `rlm` / `nls` (`/regression` から) | 70.0 / 31.2 / 18.8 KB |
| `clm` (`/regression` から) / すべての関数つき、`clmm` とすべての関数 (`/mixed` から) | 42.4 / 86.6、89.2 KB |
| `coxme` とすべての関数 (`/mixed` から) | 72.2 KB |
| `rmaMh` と `rmaPeto` / `rmaMv` とその関数 / `rmaGlmm` (`/tests` から) | 38.6 / 109.1 / 133.6 KB |
| Conover と Nemenyi の検定 / `varRoc`・`covRoc`・`powerRocTest` (`/tests` から) | 61.4 / 30.1 KB |
| lm と glm の影響診断 (`/tests` から) | 54.4 KB |
| `loess` とその関数 / `smoothSpline` とその予測 (`/smoothing` から) | 59.5 / 10.7 KB |
| `nlm`・`nlminb`・`constrOptim` (`/numerics` から) / `mle` とその関数 (`/regression` から) | 24.0 / 33.2 KB |
| `fft` と `specPgram` / `structTS` と `tsSmooth` (`/timeseries` から) | 8.1 / 19.9 KB |
| `bs`・`ns`・`interpSpline` (`/smoothing` から) / `free1way` とその要約・区間・検出力 (`/tests` から) | 8.0 / 81.2 KB |
| メインの入口のすべて (`dist/rstats.js`) | 650.0 KB |
| `/emmeans` のすべて | 178.6 KB |

(`npm run size` で測れます。)

分野ごとにサブパスからも export しているので、1 つの分野だけを import することもできます。
`@numero-uno-jpn/rstats/distributions`、`/tests` (検定、`lm`・`confint`・`predict`、`glm` とその関数)、`/linalg`、
`/descriptive`、`/numerics`、`/special` (この 6 つでメインの入口を作ります)、`/mixed` (`lmer`・`glmer` とその関数)、
`/regression` (`polr`・`rlm`・`nls`・`rq`・`geeglm`・`glmnet`・`multinom`・`tobit`・`betareg` などとその関数)、
`/multivariate`、`/timeseries`、`/smoothing`、`/causal`、`/plot`、`/emmeans`、`/io` (CSV などの区切りのある文字列、Excel・SPSS・SAS・Stata のファイルの読み込み)、`/format` (読みやすい出力)、`/locales` (その言語の追加)、`/r-code` (呼び出しの R のコード) です。後の 12 の
分野は、この方法でしか import できません
(メインの入口には含めていません)。

バンドラを使わない場合は、1 ファイルにまとめたビルド `dist/rstats.js` (メインの入口のすべての関数、つまり `/mixed`・`/regression`・`/multivariate`・
`/timeseries`・`/smoothing`・`/causal`・`/plot`・`/emmeans`・`/io`・`/format`・`/locales`・`/r-code` 以外のすべての関数を含む minify 済みの ES モジュール、gzip で 495 KB) を jsDelivr から読み込めます。jsDelivr は、npm のリリースを
そのまま配信します。

```html
<script type="module">
  import { pnorm } from "https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@1.50.0/dist/rstats.js";
  console.log(pnorm(1.96)); // ≈ 0.9750021049
</script>
```

関数は R と同じ名前の named export で、`jStat.` や `_.` のような接頭辞はありません。他の名前と区別
したいときは、名前空間として import してください (上の URL から `import * as rs from` で読み込む)。
`rs.pnorm(1.96)`、`rs.tTest(x, y)` のように呼べます。バンドラを使う場合
(`import * as rs from "@numero-uno-jpn/rstats"`) も、使わない関数は取り除かれます。CDN から読み込む
場合は、どちらの書き方でもファイル全体が読み込まれます。`window` には何も追加しません。他のスクリプトや
ブラウザのコンソールから使うときは、自分で `window.rs = rs` としてください。

一部の分野だけを使うページでは、代わりに分野ごとのバンドルを読み込めます。`dist/distributions.js`、
`dist/tests.js`、`dist/linalg.js`、`dist/descriptive.js`、`dist/numerics.js`、`dist/special.js`、
`dist/mixed.js`、`dist/regression.js`、`dist/multivariate.js`、`dist/timeseries.js`、`dist/smoothing.js`、`dist/causal.js`、`dist/plot.js`、`dist/emmeans.js`、`dist/io.js`、`dist/format.js`、`dist/locales.js`、`dist/r-code.js` は上のサブパスと同じ関数を export し、共通のコードを `dist/chunks/` で共有します。そのため、
2 つの分野を読み込んでも共通部分は 1 回しか読み込まれません。chunk を含めた 1 分野の転送量は、gzip で
38 KB (`special`) から 472 KB (`tests`) です。

1 つのページでは、`dist/rstats.js` か分野ごとのバンドルのどちらか一方だけを使ってください。両者は別々の
モジュールの集まりなので、混ぜると共通のコードが 2 回読み込まれ、乱数の状態も 2 つになります (一方の `setSeed`
は他方の乱数に効きません)。`dist/rstats.js` と `dist/mixed.js`・`dist/regression.js`・`dist/multivariate.js`・`dist/timeseries.js`・`dist/smoothing.js`・`dist/causal.js`・`dist/plot.js`・`dist/emmeans.js`・`dist/io.js`・`dist/format.js`・`dist/locales.js`・`dist/r-code.js` を一緒に読み込む場合も、
これらは共通のコードを別に持ち込みます (1.23.0 から、当てはめの結果は別のコピーにも渡せます: `dist/rstats.js` の `lm`
の結果を `dist/emmeans.js` の `emmeans` に渡せます)。

npm を元にしたほかの CDN も使えます。たとえば `https://esm.sh/@numero-uno-jpn/rstats` です。ビルド結果
(`dist/`) は main ブランチにはなく、リリースのタグにも入っていますが、jsDelivr の GitHub 経由の配信
(`cdn.jsdelivr.net/gh/...`) は、0.12.0 以降のタグを配信しません。テストの fixture を含めると、リポジトリが
その上限の 50 MB を超えるためです。上の npm 経由の URL を使ってください。

ブラウザ向けのビルドは、headless Chromium でテストしています。バンドラでまとめた場合と、
`dist/rstats.js` を ES モジュールとして読み込んだ場合の両方です (`npm run test:browser`)。

**デモ:** <https://numero-uno-jpn.github.io/rStats.js/demo/>。[`demo/`](demo) は、`dist/rstats.js` と分野ごとのバンドルを jsDelivr から読み込んで、すべての関数を試せる
静的なページです。分野ごとのタブ (グラフ付きの確率分布、検定、モデル、生存時間解析、メタ分析、多変量解析、時系列、因果推論、
描画用のデータなど) があります。各フォームには、
入力に対応する R と JavaScript のコードが表示されます。「R との比較」のタブでは、例題の値を R が
出力した値と照らし合わせます (`source("examples.R")` で、すべての例題を R で実行できます)。CDN の
代わりに手元のビルドを使うには、`npm run build` をしてから、リポジトリのルートを静的サーバー
(たとえば `npx serve .`) で配信し、`/demo/?src=local` を開いてください。

## 版の番号

Semantic Versioning に従います (1.0.0 から。それより前の 0.x の版では、変更履歴にあるとおり minor の版で互換性のない
変更が入ることがありました)。公開 API は、パッケージのルートとサブパスが export するもので、
文書にある名前・引数・オプション・結果のフィールドとそれらの型を含みます。

- **major** (互換性のない変更): export・オプション・結果のフィールドの削除や改名、既定値や結果の形の変更、
  値を返していた入力でエラーにすること、エラーの型 (`TypeError`、`RangeError`、`SyntaxError`、`Error`) の変更、
  計算量の上限を厳しくすること、まだサポートされている Node.js の版を外すこと。
- **minor**: 関数・オプション・オーバーロード・結果のフィールドの追加、エラーだった入力を受け付けること、
  計算量の上限を緩めること、R (または従っているパッケージ) が誤る範囲で正しい値に変えること
  ([docs/ja/differences-from-r.md](docs/ja/differences-from-r.md) に記録します)。
- **patch**: 不具合の修正 (R や厳密な値に近づく値の変化を含みます。最後のビットの変化は互換性のない変更として
  扱いません) と、文書の変更。
- API に含めないもの: エラーのメッセージ、キーの順、`warnings` と `messages` の中身、列挙できないフィールドや
  文書にないフィールド、`dist/` のうちエントリポイントと `dist/*.js` のバンドル以外のファイル。R の新しい版が
  R 自身の値や乱数の列を変えたときは、rStats.js も minor の版でそれに合わせます。
- 結果のフィールドで分岐するコードは、フィールドが増えることを前提にしてください。
- オプションのオブジェクトに関数の知らないキーがあると RangeError になります (`optim` の `control` のような入れ子の
  オブジェクトも同じ)。綴りを誤ったオプションが黙って無視されることはありません。このため、オプションの追加は
  minor の変更です (追加するキーは、それまではエラーでした)。

## 貢献

R との答え合わせの仕組みと、ライセンスの決まり (R や GPL のパッケージのコードは使わない) は
[CONTRIBUTING.ja.md](CONTRIBUTING.ja.md) にあります。速さと double-double 演算については
[docs/ja/performance.md](docs/ja/performance.md) にあります。

## ライセンス

MIT です。数値計算の部品は、SciPy の xsf・scipy.stats・QUADPACK の C 訳 (BSD-3)、Boost.Math
(BSL-1.0)、statsmodels (BSD-3)、LAPACK の参照実装 (修正 BSD) から移植しています。パブリックドメインの
LINPACK・EISPACK・Cephes・QUADPACK・netlib のコードも使っています。詳しくは
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (英語) を見てください。

## サンプルデータセット

> **ライセンスに関する重要事項:** リポジトリの MIT ライセンスは rStats.js のソフトウェア本体に適用されます。データファイルに MIT ライセンスが自動的に適用されるわけではありません。各データセットは個別のライセンスと出典情報に従います。データの利用・コピー・改変・再配布は、それぞれの条件を確認してください。[データ収録方針](datasets/README.md) と[データセット・カタログ](docs/ja/datasets.md)を参照してください。

rStats.js を試すためのサンプルデータを、ソフトウェア本体とは別のライセンス条件で収録しています。
