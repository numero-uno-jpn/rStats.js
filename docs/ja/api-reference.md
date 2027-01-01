# rStats.js API リファレンス

[English](https://numero-uno-jpn.github.io/rStats.js/api/) | 日本語

rStats.js は、R の数値計算の中心を JavaScript に提供します。確率分布、R の `set.seed()` と一致する乱数、記述統計、仮説検定、線形モデル、一般化線形モデル、順序・多項・ロバスト・非線形回帰と頑健な共分散、(一般化) 線形混合モデル、推定周辺平均、生存時間解析、試験デザインの標本サイズと検出力、メタ分析とメタ回帰、診断の精度と測定法の比較、クラスタリングと判別を含む多変量解析、時系列、平滑化とスプライン、因果推論、描画用のデータ、最適化、線形代数、数値計算です。データファイル (CSV・Excel・SPSS・SAS・Stata) を読み、どの結果も 8 つの言語の読みやすい文字で表示できます。関数の名前と結果は R に従い、関数は R と比べてテストしています (相対誤差で、分布は 1e-14、検定とモデルは 1e-12 まで。[精度](https://numero-uno-jpn.github.io/rStats.js/docs/ja/accuracy.html) を参照)。R と比べる代わりに、R 自身が不正確な場合や R にその関数がない場合は、高精度の参照値と比べています。

このリファレンスでは、すべての関数について、そのオプション、結果、使用例を載せています (使用例はテストで実行しています)。関数は、メニューで分野ごとにまとめてあります。

## はじめに

- [R の関数と rStats.js の関数](https://numero-uno-jpn.github.io/rStats.js/docs/ja/r-functions.html): R の関数に対応する rStats.js の関数を探せます (`t.test` → `tTest`)。各関数に 1 行の説明があります。
- [JavaScript の開発者のための rStats.js](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide-for-js-developers.html): データフレーム、欠測値、因子、式と、分析の一通りの例を扱います。R で分析を書く方法に慣れていない読者向けです。
- [モデル式](https://numero-uno-jpn.github.io/rStats.js/docs/ja/formulas.html): 式の中の R の呼び出し (`log()`、`poly()`、`ns()`、`scale()`、`factor()`、`offset()`、`Surv()` など)、safe prediction、R のコードと rStats.js の形の対応を説明します。
- [分析の手引き 1: 群の比較](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/01-comparing-groups.html): t 検定から分散分析、共変量による調整までを、R と rStats.js を並べて示します。
- [分析の手引き 2: モデルと推定周辺平均](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/02-models-and-means.html): 調整した平均、対比とその調整、ロジスティックモデルの応答の尺度、混合モデルを示します。
- [分析の手引き 3: 順序のある応答](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/03-ordinal-responses.html): 比例オッズモデル、その仮定、カテゴリの確率、審査員の変量効果を示します。
- [分析の手引き 4: 生存時間解析](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/04-survival.html): リスク表、ハザード比、時間で変わる効果、クラスタのある生存データ (frailty、coxme)、tmerge を示します。
- [分析の手引き 5: メタ分析](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/05-meta-analysis.html): 効果量、Mantel-Haenszel と Peto、二項-正規モデル、moderators、多層と多変量のモデル、出版バイアスを示します。
- [分析の手引き 6: 順位検定の後の事後検定、一致度と診断精度](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/06-posthoc-agreement-diagnosis.html): Kruskal-Wallis と Friedman の後の Conover・Nemenyi・Dunn、Williams の用量反応の検定、Scheffé の対比、Kendall の W と Bland-Altman、ROC 曲線の比較と研究の計画、管理図を示します。
- [分析の手引き 7: 影響の診断、分割表、主成分と 2 つの分布](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/07-influence-tables-components.html): lm と glm の影響の診断、xtabs と割合 (Simpson のパラドックス)、主成分と回転、Mahalanobis の距離と重み付きの共分散、同順位のある 2 標本の Smirnov 分布、誕生日問題を示します。
- [分析の手引き 8: 平滑化](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/08-smoothing.html): loess、平滑化スプライン、移動中央値と Tukey の平滑化、カーネル回帰、スーパースムーザー、単調回帰を示します。
- [分析の手引き 9: 最適化と尤度](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/09-optimisation.html): nlm・nlminb・constrOptim、プロファイルによる区間つきの mle、自己開始の非線形モデル、polyroot を示します。
- [分析の手引き 10: スペクトルと状態空間モデル](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/10-spectra-state-space.html): ピリオドグラムと AR のスペクトル、累積ピリオドグラム、ARMA の道具、構造時系列モデルと Kalman フィルタを示します。
- [分析の手引き 11: スプライン、分散分析の表、free1way、抵抗性のある方法](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/11-splines-anova-free1way.html): モデルの中の自然スプラインと補間スプライン、誤差層もある model.tables と se.contrast、データと検出力もある free1way、medpolish と Tukey の直線、射影追跡回帰を示します。
- [分析の手引き 12: 結果の表示](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/12-printing-results.html): R から来た読者のための `format` と `print`、`/locales` の言語、Markdown、独自の描画を示します。
- [分析の手引き 13: 計数データ、過分散と負の二項回帰](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/13-counts-negative-binomial.html): Poisson と準 Poisson のモデル、過分散、theta を推定する `glmNb`、尤度比検定と率比を示します。
- [分析の手引き 14: 欠測値と naAction](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/14-missing-values.html): 当てはめが除く行、`naAction` の "omit"・"exclude"・"fail"、`naResid`、検定の式の形を示します。
- [分析の手引き 15: 標本サイズと検出力](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/15-sample-size.html): power.t.test・pwr・TrialSize の比較、非劣性と同等性、生存時間、相関、反復測定、第 II 相のデザイン、EZR と ReactiveStat のメニューに対応する関数を示します。
- [結果の描画](https://numero-uno-jpn.github.io/rStats.js/docs/ja/plotting.html): `/plot` の描画用データ (生存曲線、forest plot、Q-Q プロット、モデル診断など) と Observable Plot・Plotly.js での描画方法を説明します。
- [ブラウザで試す](https://numero-uno-jpn.github.io/rStats.js/demo/): ブラウザで、すべての関数を R の値と並べて試せます。
- [R との違い](https://numero-uno-jpn.github.io/rStats.js/docs/ja/differences-from-r.html) と [精度](https://numero-uno-jpn.github.io/rStats.js/docs/ja/accuracy.html)。

## 使い方

```sh
npm install @numero-uno-jpn/rstats
```

```ts
import { pnorm, tTest, lm } from "@numero-uno-jpn/rstats";        // メインの入口 (バンドラーが使わない部分を除きます)
import { qbeta } from "@numero-uno-jpn/rstats/distributions";       // またはその 1 つの分野: distributions、tests、
                                                                     // descriptive、linalg、numerics、special
import { lmer, glmer } from "@numero-uno-jpn/rstats/mixed";        // 混合モデル: この分野からだけ
import { polr, rlm, nls } from "@numero-uno-jpn/rstats/regression"; // 回帰: この分野からだけ
import { hclust, manova } from "@numero-uno-jpn/rstats/multivariate"; // 多変量解析: この分野からだけ
import { arima, forecast } from "@numero-uno-jpn/rstats/timeseries"; // 時系列: この分野からだけ
import { loess, ns } from "@numero-uno-jpn/rstats/smoothing";        // 平滑化とスプライン: この分野からだけ
import { emmeans, pairs } from "@numero-uno-jpn/rstats/emmeans";     // 推定周辺平均: この分野からだけ
import { match, weightit } from "@numero-uno-jpn/rstats/causal";     // 因果推論: この分野からだけ
import { survPlotData } from "@numero-uno-jpn/rstats/plot";         // 描画用のデータ: この分野からだけ
import { rq, rqSummary, rqPredict, rqPredictInterval, rqAnova } from "@numero-uno-jpn/rstats/regression";
import { geeglm, geeSummary, geeVcov, geePredict, geeAnova, geeQIC } from "@numero-uno-jpn/rstats/regression";
import { glmnet, glmnetCoef, glmnetPredict, cvGlmnet } from "@numero-uno-jpn/rstats/regression";
```

`/regression` には、分位点回帰 (`rq`)、一般化推定方程式 (`geeglm`)、正則化回帰 (`glmnet`) もあります。
たとえば、`rq("y ~ x", data, { tau: 0.5 })` は条件付き中央値を当てはめ、
`geeglm("y ~ x", data, { id: "subject", corstr: "exchangeable" })` は周辺モデルを当てはめ、
`glmnet(x, y, { family: "gaussian", alpha: 1 })` は lasso の経路を求めます。
メソッドはそれぞれ `rqSummary` / `rqPredictInterval`、`geeSummary` / `geeVcov` / `geeQIC`、
`glmnetCoef` / `glmnetPredict` / `cvGlmnet` です。

バンドラーを使わないときは、`https://cdn.jsdelivr.net/npm/@numero-uno-jpn/rstats@1.52.3/dist/rstats.js` が、混合モデル・回帰・推定周辺平均・多変量解析・時系列・平滑化・因果推論・描画用のデータ・データファイル・読みやすい出力とその言語・呼び出しの R のコード以外のすべての関数を含む 1 つの ES モジュールです。混合モデルは `dist/mixed.js`、回帰は `dist/regression.js`、推定周辺平均は `dist/emmeans.js`、多変量解析は `dist/multivariate.js`、時系列は `dist/timeseries.js`、平滑化は `dist/smoothing.js`、因果推論は `dist/causal.js`、描画用のデータは `dist/plot.js`、データファイルは `dist/io.js`、読みやすい出力は `dist/format.js`、その言語は `dist/locales.js`、R のコードは `dist/r-code.js` にあります。URL にはバージョンを含めてください (正確なバージョン、または 1.0.0 以降の `@1` のようなメジャーバージョン)。バージョンのない URL は、破壊的変更を含むすべての新しいリリースに追従してしまいます。1 つのページでは、`dist/rstats.js` か分野ごとのバンドル (`dist/tests.js`、`dist/mixed.js`、`dist/regression.js`、`dist/multivariate.js` など) のどちらか一方だけを使ってください。両方を混ぜると、共通のコードが 2 度読み込まれ、乱数の状態も 2 つになります。

## 規約

### 名前

R の名前を使います。ドット (.) は camelCase になります: `t.test` → `tTest`、`p.adjust` → `pAdjust`。他のパッケージの関数も、名前をそのまま使います: `car::Anova` → `Anova`、`tidyr::pivot_longer` → `pivotLonger`、`TOSTER::t_TOST` → `tTOST`。psych の `ICC` と irr の `icc` は別の関数です。

R の名前が JavaScript の予約語である場合や、一般的すぎてそのまま公開できない場合は、関数が計算する内容を名前にしています。

| rStats.js | R |
| --- | --- |
| `variance` | `var` |
| `cronbachAlpha` | psych の `alpha` |
| `modes` | DescTools の `Mode` |
| `geometricMean` | DescTools の `Gmean` |
| `cv` | DescTools の `CoefVar` |
| `pbvnorm` | mvtnorm の `pmvnorm` (2 次元) |
| `glhtDunnett` | multcomp の `glht` (Dunnett の対比) |
| `blandAltman` | BlandAltmanLeh の `bland.altman.stats` |
| `diagnosticTests` | epiR の `epi.tests` |

`lm` 以外のモデルのメソッド (R で当てはめに対して使う `summary`、`predict`、`anova` など) には、モデルの名前が付きます。多くは前に付き (`glmSummary`、`glmPredict`、`lmerSummary`、`lmerAnova`、`glmerSummary`、`glmerPredict`、`coxmeAnova`、`survregPredict`、`pprPredict` など)、一部は R のメソッドの書き方に合わせて後ろに付きます (`predict.crr` に対する `predictCrr`、`confint.rma` と `predict.rma` に対する `confintRma` と `predictRma`、`predictLoess`、`anovaLoess`、`predictSmoothSpline`、`predictArima`、`confintLmer`、`confintGlmer`、`simulateLmer`、`simulateGlmer`)。モデルの名前が付かないメソッド (`predict`、`confint`、`anova`) は `lm` のものです。すべての対応は [rStats.js の R の関数](https://numero-uno-jpn.github.io/rStats.js/docs/ja/r-functions.html) にあります。

### 引数

- 必須の引数は、位置で渡します。
- 省略できる引数は、1 つのオプションのオブジェクトにまとめて渡します。キーは R の名前を camelCase にしたものです: `pt(q, df, lower.tail = FALSE)` → `pt(q, df, { lowerTail: false })`。
- R の usage で位置によって渡す省略可能な引数は、位置でもオプションでも渡せます。対象は、`glmResiduals` の type、`cohenES` の size、`outer` の fun、`tabulate` の nbins、`propTrendTest` の score、`splinefun` と `splinefunH` が返す関数の deriv です。`glmResiduals(fit, "pearson")` と `glmResiduals(fit, { type: "pearson" })` は同じです。同じ引数を両方の方法で渡すと RangeError になります。
- 例外は `optimHess(par, fn, gr, control)` で、R と同じく `gr` と `control` は位置でしか渡せません。`control` 自体が素のオブジェクトなので、`gr` の後に置いたオプションのオブジェクトと区別できないためです。
- 関数が知らないキーは RangeError になります。キーが決まっている入れ子のオブジェクト (`optim` の `control`、オブジェクトで渡した `glm` の `family`) でも同じです。たとえば `pnorm(1, { lowertail: false })` は、綴りを誤ったキーを無視せず、"unknown option 'lowertail' for pnorm (known: mean, sd, lowerTail, logP)" という例外を投げます。キーがデータそのものであるオブジェクト (データフレーム、`contrasts`、`levels`) は検査しません。

### 結果

- 結果は素のオブジェクトです。
- 検定は、R の `htest` のフィールドを camelCase で返します (`statistic`、`parameter`、`pValue`、`confInt`、`estimate`、`method` など)。R で値に付く名前は、別のフィールド (`statisticName` など) に入ります。
- `lmer` や `glmer` の当てはめを受け取る関数 (`lmerSummary`、`lmerAnova`、`lmerContest`、`glmerSummary`、`glmerPredict` など) には、`lmer` や `glmer` が返したオブジェクトそのものを渡してください。コピー (`structuredClone`、`{ ...fit }`、JSON、`postMessage` によるもの) では内部の値が失われるため、渡すと TypeError になります。

### データ

- 標本は、数値の配列 (または `Float64Array`) です。
- 行列は、行の配列です。
- データフレームは、同じ長さの列からなるオブジェクトです。
- 欠測値は、数値の配列では `NaN`、データフレームの列では `null` です。モデルと検定の式の形は、欠測値のある行を除いて記録します。扱いはオプション `naAction` (`"omit"`・`"exclude"`・`"fail"`、R の `na.action`) で選べます。
- 式は文字列です: `lm("y ~ x + g", data)`、`tTest("score ~ arm", data)`。
- 関数が返す添字は 0 始まりです。

### エラー

| エラー | 起きるとき |
| --- | --- |
| `TypeError` | 引数の型や形が誤っている (関数に合わない形の式も含む) |
| `RangeError` | 値が範囲外 (存在しない列、空の選択、知らない選択肢) |
| `Error` | 数値計算の失敗、または結果が定義されない入力 (観測数が足りないなど) |
| `SyntaxError` | 式を解析できない |

- 結果が定義されない入力は、R が NaN を返す場合でも例外を投げます。ただし分布関数 (d/p/q/r) は、R と同じく、無効なパラメータに対して NaN を返します。
- 1 つの配列に 2^24 個を超える値を割り当てる計算や、約 10 秒を超えて実行される計算は、始める前に RangeError を投げます ([上限](https://numero-uno-jpn.github.io/rStats.js/docs/ja/performance.html#上限))。

### 警告

- すべての検定、モデル、当てはめは、R の警告を結果の `warnings` に入れて返します。文言は R のもので、同じ警告は R と同じ順序で 1 回だけ入ります。警告がなければ `[]` です。R の分布関数が自分の精度について出す警告と、R の引数の型についての警告は含みません。
- 既定では何も表示しません。`setWarningHandler(handler)` で関数を設定すると、その関数は、呼び出しの警告を 1 つずつ、呼び出した関数の名前とともに、結果を計算した後に受け取ります。
  - `(message, source) => console.warn(source + ": " + message)` とすると、R と同じように表示します。
  - 例外を投げるハンドラーにすると、R の `options(warn = 2)` と同じ働きになります。
- 別の関数を呼ぶ関数は、警告を自分の名前で 1 回だけ渡します。当てはめの警告は当てはめたときに渡し、`anova(fit)` や `glmSummary(fit)` では再び渡しません。

### 乱数

`setSeed(42)` の後では、`rnorm`、`runif`、`sample` などは、R で `set.seed(42)` とした後と同じ数値を返します。再標本や並べ替えを
する関数も同じです。同じ種の後なら、TOSTER のブートストラップの TOST (`bootTTOST`、1.35.0) は R と同じ再標本を引くので、反復値と
区間は R と同じです (p 値は各再標本をそれ自身の標準誤差でスチューデント化するもので、TOSTER と違います。R との違いの D1082 を
参照)。

```ts
setSeed(12);
bootTTOST(x, y, { eqb: 0.5, R: 1999 });                 // set.seed(12) の後の boot_t_TOST(x, y, eqb = 0.5, R = 1999)
bootTTOST(x, y, { paired: true, eqb: 0.5, bootCi: "perc" }); // "basic" も。既定は "stud"
```


## 変数選択 (段階的なモデル選択)

`step`・`stepAIC`・`drop1`・`add1`・`extractAIC` は、式で当てはめた `lm` か `glm` (1.15.0 から式で当てはめられる) と、
当てはめに使ったデータフレームを受け取ります。

```ts
import { lm, glm, step, stepAIC, drop1, add1, extractAIC } from "@numero-uno-jpn/rstats";

const full = lm("y ~ x1 + x2 + x3 + f", data);
const s = step(lm("y ~ 1", data), data, { scope: { lower: "~ 1", upper: "~ x1 + x2 + x3 + f" } }); // "both"
s.fit;      // 選ばれた lm の当てはめ
s.anova;    // 経路 (R の $anova): step, df, deviance, residDf, residDeviance, aic
s.visits;   // たどった各モデルと、そこで調べた表 (R の trace)
step(full, data, { direction: "backward", k: Math.log(full.nObs) }); // BIC
step(glm("y01 ~ x1 + x2 + f", data, { family: "binomial" }), data); // glm
drop1(full, data, { test: "F" }); // add1(fit, data, { scope, test }) も
extractAIC(full); // [edf, AIC]
```

探索は R と同じです。項は周辺性を保って丸ごと出し入れし、規準が厳密に小さくなるときだけ動き、別名の項は最初に外します。
R と同じく、使う行が変わる動き (欠測値) はエラーで止まります。`stepAIC` は同じ探索で、経路の `df` だけが違います (正の値)。
glm の表の AIC は R の値です (Gamma と inverse.gaussian では分散を通した近似で、探索もそれに従います)。

## 推定周辺平均

R の emmeans と同じ推定周辺平均 (最小二乗平均)、多重性を調整した対比、傾き、同時検定は、別の入口 `/emmeans` にあります。
式から当てはめた lm・aov・glm・manova (多変量応答)・lmer・glmer を受け付けます。lmer の自由度は Kenward-Roger (pbkrtest と同じ
調整した共分散つき)・Satterthwaite・漸近から選べます:

```ts
import { lm, glm } from "@numero-uno-jpn/rstats";
import { emmeans, pairs, contrast, emmSummary, emmConfint, jointTests, regrid } from "@numero-uno-jpn/rstats/emmeans";

const emm = emmeans(lm("y ~ dose * supp", data), "dose");  // supp について平均 (等しい重み)
emmSummary(emm);                                         // emmean, SE, df, lower.CL, upper.CL
emmSummary(pairs(emm));                                  // 対比較 (Tukey で調整)
emmSummary(contrast(emm, "trt.vs.ctrl"), { adjust: "mvt" });
jointTests(lm("y ~ dose * supp", data));                 // 各項の III 型のような F 検定
const lr = emmeans(glm("z ~ group + x", data, { family: "binomial" }), "group");
emmSummary(pairs(lr), { type: "response" });             // オッズ比
emmSummary(pairs(regrid(lr)));                           // 確率の差
```

同等性・非劣性・非優越性の検定は `delta` で (`side` 0 は TOST)、入れ子の因子は自動で見つけるか `nesting` で与え、対比の方法は
`exclude` か `include` を受け付けます:

```ts
emmTest(pairs(emm), { delta: 0.5 });                       // ±0.5 の範囲の同等性 (左側の p 値)
emmTest(pairs(emm), { delta: 0.5, side: "noninferiority" });
const cows = lm("resp ~ route + drug", data);              // drug は route に入れ子 (自動で見つける)
emmSummary(emmeans(cows, "route"));                        // route ごとに drug を平均
emmSummary(pairs(emmeans(cows, "drug", { by: "route" })));  // route の中での対比較
emmSummary(pairs(emm, { exclude: ["placebo"] }));          // ほかの水準だけ
```

1.35.0 から、偏りを補正した逆変換、両辺の式、`mult.levs`、反事実、joint tests の "(confounded)" の行、比較の矢印もあります:

```ts
const lg = emmeans(lm("log(y) ~ dose", data), "dose");
emmSummary(lg, { type: "response", biasAdjust: true });     // h(η) + h''(η) σ²/2 (σ は残差の標準偏差)
const both = emmeans(lm("y ~ dose * supp", data), "pairwise ~ dose | supp"); // { emmeans, contrasts }
emmeans(glm("z ~ group + x", data, { family: "binomial" }), "group", { counterfactuals: "group" }); // G 計算
emmPlotData(emm, { comparisons: true });                    // 矢印 lcmpl・rcmpl (/plot)
```

要約は `{ columns, data, messages }` で、列名と注記は R と同じです。多変量正規・t の確率と分位点 (`pmvnorm`・`pmvt`・
`qmvnorm`・`qmvt`、mvtnorm のもの) は `/distributions` に、交互作用プロットのデータ (`emmipData`) と平均と区間のデータ
(`emmPlotData`) は `/plot` にあります。[分析の手引き 2](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/02-models-and-means.html)
を見てください。

## 順序のあるモデル

累積リンクモデル (R の ordinal の `clm`) は `/regression` に、その混合モデル版 `clmm` は `/mixed` にあります。リンクは
logit・probit・cloglog・loglog・cauchit、閾値の構造は flexible・symmetric・symmetric2・equidistant、名義効果 (部分比例
オッズ) と尺度効果も使えます:

```ts
import { clm, clmSummary, clmConfint, clmAnova, clmNominalTest, clmScaleTest, clmPredict } from "@numero-uno-jpn/rstats/regression";
import { clmm, clmmSummary, clmmPredict } from "@numero-uno-jpn/rstats/mixed";

const levels = { rating: ["1", "2", "3", "4", "5"] };
const fit = clm("rating ~ temp + contact", wine, { levels });     // 比例オッズモデル
clmSummary(fit);                                                  // 閾値と係数、z と p
clmConfint(fit);                                                  // プロファイル尤度 (厳密な根)
clmNominalTest(fit); clmScaleTest(fit);                           // 比例オッズの仮定の尤度比検定
clm("rating ~ temp", wine, { levels, nominal: "~ contact", scale: "~ temp", link: "probit", threshold: "equidistant" });
clmAnova(fit, { type: "III" });                                   // Wald の表。尤度比検定は clmAnova(fit0, fit)
clmPredict(fit, { newdata, type: "prob", seFit: true, interval: true });
const mm = clmm("rating ~ temp + contact + (1 | judge)", wine, { levels, nAGQ: 10 });
mm.varCorr; mm.ranef; clmmSummary(mm); clmmPredict(mm, { newdata });
```

当てはめは最適解まで反復し (R はその手前で止まります)、外側の閾値は ±∞ (R は ±1e5)、1e±300 の共変量や大きな共通の値でも
同じ当てはめになります。emmeans は clm・clmm・polr の当てはめを `mode` (`"latent"`・`"linear.predictor"`・`"cum.prob"`・
`"exc.prob"`・`"prob"`・`"mean.class"`・`"scale"`) と `rescale` で受け付け、`/plot` の `ordinalProbData` は確率の曲線を
返します。[分析の手引き 3](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/03-ordinal-responses.html) を見てください。

## 多項ロジスティック回帰

`multinom` とその関数は `/regression` にあり、`polr` と同じく式とデータフレームで与えます。

```ts
import { multinom, multinomSummary, multinomConfint, multinomPredict, multinomAnova } from "@numero-uno-jpn/rstats/regression";

const fit = multinom("smoke ~ sex + age + exercise", data, { levels: { smoke: ["Never", "Occas", "Regul", "Heavy"] } });
const s = multinomSummary(fit); // 係数・標準誤差・Wald の z と p・オッズ比・擬似 R²
multinomConfint(fit, { level: 0.95 }); // Wald 信頼区間
multinomPredict(fit, { type: "class" }); // 同点は R の max.col と同じ (setSeed で R と同じクラス)
multinomAnova(multinom("smoke ~ sex", data), fit); // 尤度比検定
```

`multinom` は `nnet::multinom(y ~ ..., data, weights, decay, Hess = TRUE)` に従います。応答の最初の水準を基準カテゴリとする基準カテゴリロジットです。係数は厳密な最尤推定値です (Newton 法)。R の BFGS は既定ではそこから 1e-5 程度手前で止まります。標準誤差は −log L の Hessian から求めます。`weights` はケース重みで、`decay` は全係数の 2 乗和の decay 倍を加えます (nnet と同じく、逸脱度と AIC には含み、標準誤差には含みません)。擬似 R² (McFadden・Cox-Snell・Nagelkerke) には、同じ行での切片だけのモデルを使います。

## Tobit 回帰・ベータ回帰・対数線形モデル

`tobit`・`betareg`・`loglin`・`loglm` は `/regression` にあります:

```ts
import { tobit, tobitSummary, betareg, betaregSummary, betaregConfint, betaregPredict, betaregResiduals, loglin, loglm, loglmAnova } from "@numero-uno-jpn/rstats/regression";

const t = tobit("hours ~ age + kids", data, { left: 0 }); // AER::tobit: [left, right] に切り詰めた応答の survreg
tobitSummary(t); // Wald の表・尺度・Wald 検定。t.loglik は null モデルとこのモデルの対数尤度
const b = betareg("rate ~ x1 + x2 | z", data, { link: "logit", type: "BR" }); // 精度を z で回帰
betaregSummary(b); betaregConfint(b, { level: 0.95 });
betaregPredict(b, { newdata, type: "quantile", at: [0.1, 0.9] });
betaregResiduals(b, { type: "sweighted2" });
const table = { counts, dim: [4, 4, 2], names: ["Hair", "Eye", "Sex"] }; // counts は R の順 (第 1 添字が最も速く動く)
loglin(table, [["Hair", "Eye"], ["Hair", "Sex"], ["Eye", "Sex"]]);
loglmAnova(loglm("~ Hair + Eye + Sex", table), loglm("~ (Hair + Eye + Sex)^2", table));
```

`tobit` は `AER::tobit(formula, left, right, dist)` に合わせています: `left` 以下の応答はそこで左打ち切り、`right` 以上は
そこで右打ち切りとし、モデルは `survreg` のもの (どの分布でも) です。`betareg` は `betareg::betareg` に合わせています: 平均の
リンクは logit・probit・cloglog・cauchit・log・loglog、精度のリンクは identity・log・sqrt、推定は最尤と Kosmidis と Firth
(2010) のバイアス補正・バイアス減少 (`type: "BC"`・`"BR"`) です。尤度は収束するまで最大化するので、推定値は R と 1e-7 程度で
一致します。0 や 1 の応答はエラーです (R は台を拡張した分布に切り替えます)。`loglin` は R の反復比例当てはめ (R の緩い既定値
`eps = 0.1` も) をそのまま繰り返します。`loglm` は表か、式の左辺に度数を置いたデータフレームを受けます。ガンマ回帰は Gamma 族の
`glm` です。

## 一対比較

Bradley-Terry モデルと準分散は `/regression` にあります:

```ts
import { btm, btAbilities, countsToBinomial, qvcalc, worstErrors } from "@numero-uno-jpn/rstats/regression";

const f = btm(contests, { outcome: ["win1", "win2"], player1: "player1", player2: "player2", refcat: "A" });
btAbilities(f);                       // 対象ごとの能力と標準誤差 (基準は 0)
qvcalc(btAbilities(f));               // 基準に依らない準標準誤差
btm(contests, { outcome: ["win1", "win2"], player1: "home", player2: "away", formula: "~ .. + at.home",
  contestCovariates: { "at.home": ["home1", "home2"] } });
btm(contests, { outcome: "won", player1: "p1", player2: "p2", formula: "~ x[..] + (1 | ..)", predictors });
```

`btm` は `BradleyTerry2::BTm` に合わせています。対象の共変量がなければ、2 つの対象の +1 / -1 の計画行列への二項 glm です。
対象の共変量と `(1 | ..)` があれば、能力は `x_j' beta + e_j` (対象の変量効果つき) で、作業用モデルの REML 尤度を σ が最大に
する固定点まで PQL で当てはめます (BTm は許容誤差で止まり、そこから 1e-7 ほど手前です)。`countsToBinomial` は勝敗の表
(行が勝者) を対象の組に直します。

## 生存時間解析

変量効果つきの Cox モデル (R の coxme の `coxme`) は `/mixed` にあります。frailty 項と tt 項は `coxph` の式で、
`survSplit`・`tmerge` は `/tests` にあります:

```ts
import { coxph, survfit, survSplit, tmerge, tmergeCounts } from "@numero-uno-jpn/rstats/tests";
import { coxme, coxmeAnova, coxmePredict } from "@numero-uno-jpn/rstats/mixed";
import { survTableData, coxphForestData } from "@numero-uno-jpn/rstats/plot";

const fit = coxme("Surv(time, status) ~ rx + (1 | litter)", rats);   // IPL を分散について最大化
fit.varCorr; fit.ranef; fit.vcov; fit.integrated;                    // VarCorr、ranef、vcov、表示の検定
coxme("Surv(y, uncens) ~ trt + (1 | center/trt)", eortc);            // 入れ子。(1 + x | g) は相関のある傾き
coxmeAnova(coxph("Surv(time, status) ~ rx", rats), fit);             // 尤度比 (anova(coxph, coxme) と同じ)
coxph("Surv(time, status) ~ rx + frailty(litter)", rats).frailty;   // gamma frailty (em): theta、df、I-likelihood
coxph("Surv(time, status) ~ karno + tt(karno)", veteran, { tt: (x, t) => x.map((v, i) => v * Math.log(t[i] + 20)) });
survSplit("Surv(time, status) ~ .", veteran, { cut: [60, 120], episode: "timegroup" });
survTableData(survfit("Surv(time, status) ~ sex", lung), { times: [0, 180, 365] });   // リスク表
coxphResiduals(coxph("Surv(time, status) ~ age + sex", lung), { type: "dfbeta" });      // "score"・"dfbetas" も
survfit("Surv(time, status) ~ sex", lung, { scale: 365.25 });                         // 時間・中央値・rmean を年で
crr(time, status, cov, { cengroup: centre });               // 群ごとの打ち切りの分布
```

coxme の分散は最適解まで求め (R の optim はその手前で止まる)、境界の分散は 0 です。50 水準以上のグループには R の疎な
近似が既定です (`sparse: false` で厳密)。emmeans は coxph と coxme の当てはめを受け付けます (対数ハザード比、
`type: "response"` でハザード比)。[分析の手引き 4](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/04-survival.html)
を見てください。

## 時間依存 ROC

打ち切りのある事象時間の時間依存 ROC 曲線は `/tests` にあります (timeROC と survivalROC のパッケージに合わせています):

```ts
import { timeROC, timeROCConfint, timeROCCompare, seSpPPVNPV, survivalROC } from "@numero-uno-jpn/rstats/tests";
import { setSeed } from "@numero-uno-jpn/rstats/distributions";

const f = timeROC(time, status, marker, { times: [365, 730, 1095], iid: true }); // AUC・TP・FP と標準誤差
f.competingRisks ? f.auc1 : f.auc;              // status に他の事象があれば定義 (i) と (ii)
setSeed(1); timeROCConfint(f);                  // 点ごとの信頼区間と同時信頼帯 (パーセント)
timeROCCompare(f, timeROC(time, status, marker2, { times: [365, 730, 1095], iid: true }), { adjusted: true });
timeROC(time, status, marker, { times: [365], weighting: "cox", otherMarkers: covariates }); // または "aalen"
seSpPPVNPV(2.5, time, status, marker, { times: [365], iid: true }); // marker > 2.5 の感度・特異度・的中率
survivalROC(time, status, marker, { predictTime: 365 });              // Heagerty らの Kaplan-Meier 推定量
survivalROC(time, status, marker, { predictTime: 365, span: 0.25 });  // 最近傍推定量 (NNE)
```

`timeROC` は `timeROC::timeROC` に合わせています。事例は原因の事象が T < t の人、対照は T > t の人 (競合リスクの定義 (ii)
では t より前に他の事象があった人も) です。重みは打ち切りの Kaplan-Meier (または打ち切りの Cox・Aalen モデル) による
打ち切りの逆確率で、マーカーの同点は 1/2 に数えます。iid 表現から標準誤差、`confint` の同時信頼帯 (乗数ブートストラップ。
同じ種なら R と同じ乱数)、`compare` の検定を求めます。時刻に同点があるときの iid は同点を正しく扱う形で、R とは少し
違います (R との違いを参照)。

## メタ分析 (meta と netmeta)

meta パッケージの関数とネットワークメタ分析は、metafor の `rma`・`escalc` と同じ `/tests` にあります。

```ts
import { metagen, metabin, metacont, metaprop, metabias, trimfill, metareg, netmeta, netrank, netsplit, netleague }
  from "@numero-uno-jpn/rstats/tests";

const m = metagen(TE, seTE);                             // 共通効果と変量効果 (REML)、tau2 とその区間
metabin(e1, n1, e2, n2, { sm: "OR", method: "MH" });     // metacont、metainc、metacor、metamean、metarate、metaprop も
metabias(m); trimfill(m); metareg(m, latitude.map((v) => [v]));
const n = netmeta(TE, seTE, treat1, treat2, studlab, { referenceGroup: "placebo" });
netrank(n);                                              // P スコア
netsplit(n); netleague(n, { digits: 2 });                // 直接と間接のエビデンス、リーグ表
```

`metagen` とその仲間は meta の既定に従います (REML、tau2 の Q-profile 区間、Higgins と Thompson の区間付きの H と
I2)。推定値は TE と seTE の尺度によらず正確です。`netmeta` は多群の研究を含む Rücker (2012) の頻度論のグラフ理論の
模型です。連結でない網は受け付けません (`netconnection` を参照)。

## metafor のほかのモデルによるメタ分析 (rma.mh・rma.peto・rma.glmm・rma.mv)

```ts
import { rmaMh, rmaPeto, rmaGlmm, rmaMv, vcalc, robustRma, confintRmaMv, profileRmaMv, predictRmaMv, ranktest }
  from "@numero-uno-jpn/rstats/tests";
import { emmeans, emmprep, emmSummary } from "@numero-uno-jpn/rstats/emmeans";
import { labbePlotData, baujatPlotData, forestPlotData } from "@numero-uno-jpn/rstats/plot";

rmaMh({ measure: "OR", ai, bi, ci, di });                    // Mantel-Haenszel (RR・RD・IRR・IRD も)、CMH と Tarone
rmaPeto({ ai, bi, ci, di });                                 // Peto のオッズ比
rmaGlmm({ measure: "OR", ai, bi, ci, di, model: "CM.EL" });  // UM.FS (既定)・UM.RS・CM.AL・CM.EL。IRR・PLO・IRLN
const V = vcalc(vi, { cluster: study, obs: outcome, rho: 0.5 }).V;
const f = rmaMv(yi, V, { mods: "~ outcome - 1", random: "~ outcome | study", struct: "UN", data });
rmaMv(yi, vi, { random: "~ 1 | district/school", data }); // 多層
confintRmaMv(f); profileRmaMv(f, { tau2: 1 }); robustRma(f, study); predictRmaMv(f, { newmods: [[1, 0]] });
ranktest(yi, { vi });
emmSummary(emmeans(emmprep(rma(yi, vi, { mods: "~ alloc", data })), "alloc"));
rma(yi, vi, { method: "GENQ", weights: n }); robustRma(f, study, { clubSandwich: true });   // 1.35.0
rmaMv(yi, vi, { random: "~ 1 | species", R: { species: phylo }, data });                  // 既知の相関行列
rmaMv(yi, vi, { random: "~ x + y | study", struct: "SPEXP", data });                      // 空間 (CAR・GEN も)
```

`rmaMv` と `rmaGlmm` は最適点まで最大化します (R はその手前で止まる)。`rmaMv` の変量効果は `~ 1 | id` の項 (入れ子も、
既知の相関行列 `R` つきも) と、CS・HCS・UN・ID・DIAG・AR・HAR・CAR、空間の SPEXP・SPGAU・SPLIN・SPRAT・SPSPH (`dist` つき)、
GEN の構造をもつ最大 2 つの `~ inner | outer` の項で、ML か REML、どの成分も固定できます。

## 管理図

qcc パッケージの管理図は `/descriptive` にあります (値だけで、図は描きません):

```ts
import { qcc, cusum, ewma, ocCurves, processCapability, mqcc, qccGroups, medianChart } from "@numero-uno-jpn/rstats/descriptive";

const g = qccGroups(diameter, sample).groups;           // 群ごとに 1 行、足りない所は NaN
const xbar = qcc(g, { type: "xbar" });                   // 中心線・stdDev (UWAVE-R)・管理限界・管理外れ
qcc(g, { type: "R" });                                   // "S" も。stdDev: "UWAVE-SD"・"MVLUE-R"・"MVLUE-SD"・"RMSDF"
qcc(g.slice(0, 25), { type: "xbar", newdata: g.slice(25), nsigmas: 2 });
qcc(defects, { type: "p", sizes, confidenceLevel: 0.99 }); // 確率限界
qcc(x, { type: "xbar.one" });                            // 個別値、σ は移動範囲から
cusum(g, { decisionInterval: 4, seShift: 1 }); ewma(x, { lambda: 0.2 });
ocCurves(xbar);                                          // ずれ c と群の大きさ n ごとの β
processCapability(xbar, [73.95, 74.05], { target: 74 }); // Cp・Cp_l・Cp_u・Cp_k・Cpm と信頼区間
mqcc([X1, X2], { type: "T2", predLimits: true });        // 群平均の Hotelling の T2
medianChart(values, groups);                             // Me-R 管理図、JIS の係数、群の大きさ 2〜10
```

`qcc` は `qcc::qcc` に合わせています。中心線は群の大きさで重みづけ、R 管理図の限界は `center +- k d3(n) sigma`、S 管理図は
`center +- k sigma sqrt(1 - c4(n)^2)`、確率限界は範囲の分布・カイ二乗・二項・ポアソン・幾何の各モデルから求めます。
`violations` は管理限界の外の点 (上側、次に下側) と、中心線の片側に 7 点 (`runLength`) 続く連の点です。qcc と同じく、群の
大きさが 25 を超えると xbar の既定は RMSDF になります。NA の統計量は管理外れの一覧に入れません。

## 影響の診断、計画された実験の表、free1way

`lm` と `glm` の影響の診断 (1.29.0) と R 4.6 の `free1way` (1.33.0) は `/tests`、分割表は `/descriptive`、`aov` の補助は
`/regression` にあります:

```ts
import { lmInfluenceMeasures, glmInfluenceMeasures, aov, free1way, free1waySummary, rfree1way, powerFree1wayTest }
  from "@numero-uno-jpn/rstats/tests";
import { xtabs, ftable, propTable } from "@numero-uno-jpn/rstats/descriptive";
import { modelTables, seContrast } from "@numero-uno-jpn/rstats/regression";

lmInfluenceMeasures(fit);                                     // dfbetas、dffit、cov.r、cook.d、hat と印
xtabs("breaks ~ wool + tension", wb); propTable(ga, 1);       // 表と割合。ftable は平らにする
const fitE = aov("yield ~ N * P * K + Error(block)", npk);
modelTables(fitE, npk, { type: "means", se: true });          // model.tables。誤差層があっても
free1waySummary(free1way(y, g));                              // セミパラメトリックな一元配置の 4 つの検定
```

[分析の手引き 7](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/07-influence-tables-components.html) と
[11](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/11-splines-anova-free1way.html) を見てください。

## 多変量解析

この分野は独立した `/multivariate` から import します。パッケージのルートには含まれません。

```ts
import { dist, asDist, hclust, cutree, kmeans, cmdscale, manova, manovaSummary, lda, ldaPredict, cancor, ca, caSummary, caCoord, mjca, sammon, isoMDS } from "@numero-uno-jpn/rstats/multivariate";

const distances = dist([[0, 0], [1, 0], [0, 2], [4, 3]], { method: "euclidean" });
const tree = hclust(distances, { method: "average" });
cutree(tree, { k: [2, 3] });
kmeans([[1, 1], [1.2, 0.8], [5, 5], [5.2, 4.8]], [[1, 1], [5, 5]]);
const dissimilarities = asDist([[0, 1, 1, Math.SQRT2], [1, 0, Math.SQRT2, 1], [1, Math.SQRT2, 0, 1], [Math.SQRT2, 1, 1, 0]]);
cmdscale(dissimilarities, { k: 2 });

const d = {
  group: ["A", "A", "A", "B", "B", "B", "C", "C", "C"],
  y1: [2.1, 2.4, 1.8, 4.2, 4.5, 3.9, 6.1, 6.4, 5.8],
  y2: [1.2, 1.5, 1.0, 2.8, 2.5, 3.0, 3.9, 4.2, 3.7],
};
const fit = manova("cbind(y1, y2) ~ group", d);
manovaSummary(fit); // Pillai、Wilks、Hotelling-Lawley、Roy、SSP、固有値、係数

const discriminant = lda([[1, 2], [1.2, 1.8], [4, 3], [4.2, 2.8]], ["A", "A", "B", "B"]);
ldaPredict(discriminant, { newdata: [[2, 2], [4, 3]] }); // クラス、事後確率、判別得点

cancor([[1, 2], [2, 1], [3, 4], [4, 3]], [[2, 1], [1, 3], [4, 2], [3, 5]]);
```

`manova` は逐次 (Type I) の項を当てはめます。`lda` は moment 法と leave-one-out 交差検証に対応し、`ldaPredict` は plug-in 法で予測します。`cancor` は非ゼロの正準相関と使用した中心を返します。`ca` は対応分析、`caSummary` は固有値と寄与の表、`caCoord` は布置図の座標を返します。`mjca` はカテゴリ列の多重対応分析を行います。`sammon` と `isoMDS` は非計量多次元尺度法です。

クラスタリングと判別 (1.38.0): `silhouette` (cluster のシルエット幅と要約)、`ckmeans` (1 次元の最適な k-means、Ckmeans.1d.dp)、`classIntervals` (classInt の 14 の style すべての階級区分)、`naiveBayes` と `naiveBayesPredict` (e1071) があります。

## 時系列

自己相関の関数は、独立した `/timeseries` から import します。

```ts
import { acf, pacf, ccf } from "@numero-uno-jpn/rstats/timeseries";

const x = [4, 5, 7, 6, 9, 8, 11, 10, 12, 13];
const y = [3, 4, 5, 7, 6, 8, 9, 8, 10, 11];
acf(x, { lagMax: 5 });
pacf(x, { lagMax: 5 });
ccf(x, y, { lagMax: 3 });
```

`acf` は既定で自己相関を返します。`type: "covariance"` で自己共分散を返し、`pacf` は偏自己相関を返します。`ccf` は `-lagMax` から `lagMax` までの交差相関 (または交差共分散) を返します。ラグは整数の観測単位で、暦時間の単位や R の `frequency` メタデータは扱いません。欠測値は既定でエラーになり、`naAction: "pass"` では欠測を含む組を除きます。

模型と予測は stats・forecast・tseries に従います (1.20.0)。系列はただの配列で、季節の周期は `frequency`
オプションで渡します (R の `ts` の属性にあたります)。

```ts
import { arima, predictArima, forecastArima, forecastFromArima, autoArima, ets, forecastEts, stl, mstl, holtWinters,
  ses, hw, thetaf, ndiffs, nsdiffs, boxTest, accuracy, adfTest, kpssTest, forecast } from "@numero-uno-jpn/rstats/timeseries";

const fit = arima(y, { order: [0, 1, 1], seasonal: { order: [0, 1, 1], period: 12 }, frequency: 12 });
predictArima(fit, 12);                                   // stats::predict: pred と se
const a = autoArima(y, { frequency: 12 });               // forecast::auto.arima
forecastFromArima(a, { h: 24 });                         // mean、lower、upper (80% と 95%)
forecastArima(y, { order: [1, 1, 0], includeDrift: true, lambda: "auto" }); // forecast::Arima
forecastEts(ets(y, { frequency: 12 }), { h: 24 });       // ETS の族から AICc で選んだ模型
forecast(y, { frequency: 12, h: 24 });                   // 系列や任意の当てはめに対する forecast::forecast
stl(y, { frequency: 12, sWindow: "periodic" }); mstl(y, { frequency: 12 });
ndiffs(y); nsdiffs(y, { frequency: 12 }); boxTest(fit.residuals, { lag: 24, type: "Ljung-Box", fitdf: 2 });
adfTest(y); kpssTest(y);                                 // tseries の単位根検定と定常性検定
```

当てはめは系列を 1e-300 倍から 2^1000 倍しても正確です (予測は同変、統計量は不変)。欠測値 (NaN) は R が受け付ける
ところで受け付け (`arima`、`ets`、`naive`、`mstl`、`kpssTest` など)、無限大の値はエラーです。短い系列は R の規則に
従います (`ets` は系列が 1 周期以下なら季節を落とし、値が少ないときは小さな模型を尤度を使わずに当てはめます。
`autoArima` は次数を制限します)。R が最適化を早く止めるところでは rStats.js はさらに最適化するので、`ets` と `hw` は
R より高い尤度に着くことがあります (R との違いを参照)。

## スペクトルと状態空間モデル

stats のスペクトル解析、ARMA の道具、構造時系列モデルも `/timeseries` にあります (1.32.0):

```ts
import { specPgram, spectrum, cpgram, armaAcf, armaToMa, arimaSim, structTS, tsSmooth, kalmanForecast, boxTest }
  from "@numero-uno-jpn/rstats/timeseries";

specPgram(ld, { spans: [3, 3], frequency: 12 });   // spec.pgram の平滑化したピリオドグラム
spectrum(ld, { method: "ar", frequency: 12 });     // AR のスペクトル (spec.ar)
cpgram(lh);                                        // 累積ピリオドグラムとその帯
armaAcf([1.5, -0.75], [], { lagMax: 8 });          // ARMAacf。armaToMa は psi の重み
arimaSim({ ar: [1.5, -0.75] }, 6);                 // 同じ setSeed の後なら R と同じ乱数
const fit = structTS(nile, { type: "level" });     // StructTS: ローカルレベルモデル
tsSmooth(fit).level; kalmanForecast(3, fit.model);
boxTest(fit.residuals, { lag: 10, type: "Ljung-Box" });
```

[分析の手引き 10](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/10-spectra-state-space.html) を見てください。

## 平滑化とスプライン

stats の平滑化、splines パッケージ、射影追跡回帰は `/smoothing` にあります (1.30.0 と 1.33.0):

```ts
import { loess, predictLoess, anovaLoess, smoothSpline, predictSmoothSpline, runmed, tukeySmooth, ksmooth, supsmu,
  isoreg, ns, interpSpline, predictSpline, backSpline, ppr } from "@numero-uno-jpn/rstats/smoothing";

const lo = loess("dist ~ speed", cars);                      // R と同じ補間面、正確な統計量
predictLoess(lo, [5, 10, 15, 20, 25, 30], { se: true });
anovaLoess(loess("dist ~ speed", cars, { degree: 1 }), lo);
const ss = smoothSpline(speed, dist);                        // GCV で。R と同じく { df: 10 } や { spar } も
predictSmoothSpline(ss, [5, 15, 25], { deriv: 1 });
runmed(nile, 7); tukeySmooth(nile); ksmooth(speed, dist, { kernel: "normal", bandwidth: 5 });
supsmu(speed, dist, { span: 0.3 }); isoreg(speed, dist);
ns(women.height, { df: 3 }).knots;                           // ns() の基底。bs() も同じ
predictSpline(backSpline(interpSpline(women.height, women.weight)), [120, 150]);
ppr(xx, yy, { nterms: 2, maxTerms: 3 });                     // 射影追跡回帰
```

`ns()` と `bs()` はどの式の中でも使え、予測は safe prediction です。
[分析の手引き 8](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/08-smoothing.html) と
[11](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/11-splines-anova-free1way.html) を見てください。

## 最適化と尤度

stats の汎用の最小化はメインの入口の `optim` の隣に、`stats4::mle` と `nls` の自己開始モデルは `/regression` にあります
(1.31.0):

```ts
import { nlm, nlminb, constrOptim, polyroot } from "@numero-uno-jpn/rstats/numerics";
import { mle, mleSummary, mleConfint, getInitial, nls } from "@numero-uno-jpn/rstats/regression";

nlm((q) => nll(q.map(Math.exp)), [0, 0], { hessian: true });  // minimum、estimate、gradient、hessian、code
nlminb([1, 1], nll, { lower: [1e-8, 1e-8] });                  // PORT: 範囲の制約、scale
constrOptim([2, -1, -1], fQP, ui, [-8, 2, 0], { grad: gQP });  // ui theta - ci >= 0
const fit = mle(LL, { start: { ymax: 15, xhalf: 6 } });        // LL は母数のオブジェクトを受け取る
mleSummary(fit); mleConfint(fit);                              // プロファイルによる区間 (厳密な根)
getInitial("rate ~ SSmicmen(conc, Vm, K)", treated);           // nls() も start なしで
polyroot([1, -1.5, 0.75]);                                     // { re, im }
```

[分析の手引き 9](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/09-optimisation.html) を見てください。

## 描画用のデータ

R のプロットが描画する値は、どの描画ライブラリでも使える行配列として、別の入口 `/plot` から取得できます。その基礎となる統計量 (`density`、`qqnorm`、`boxplotStats`、`lowess`、`lmHatvalues` など) は、他の関数と同じ入口にあります。

```ts
import { survfit, metagen, lm } from "@numero-uno-jpn/rstats";
import { survPlotData, forestPlotData, lmDiagnosticsData } from "@numero-uno-jpn/rstats/plot";

survPlotData(survfit(time, status, { group })).layers.steps; // [{ x, y, ymin, ymax, group }, ...] from (0, 1)
forestPlotData(metagen(TE, seTE), { labels });               // studies, pooled estimates, diamonds
lmDiagnosticsData(lm(x, y));                                 // plot.lm's four panels with their smooths
```

各関数は `{ layers, meta }` を返します。`fromRows` で層を列形式に変換すると Plotly で使えます。[結果の描画](https://numero-uno-jpn.github.io/rStats.js/docs/ja/plotting.html) を参照してください。

## 因果推論

傾向スコアのマッチングとバランスは、別の入口 `/causal` から読み込みます。`clogit` (マッチした組の条件付きロジスティック回帰) は `coxph` と同じく主な入口にあります。

```ts
import { clogit, setSeed } from "@numero-uno-jpn/rstats";
import { match, balTab, tableOneSmd } from "@numero-uno-jpn/rstats/causal";

// x はロジスティックモデルの logit(PS)。R では ps <- fitted(glm(tr ~ age + male, family = binomial()))
setSeed(1234);
const m = match(tr, logitPs, { estimand: "ATT", M: 1, caliper: 0.2 });
balTab(tr, { age, male }, { match: m, binary: "std" }); // マッチング前後の SMD と分散比
tableOneSmd(age, tr); // tableone の SMD
```

`match` は `Matching::Match(Tr, X, estimand, M, caliper, ties = FALSE, replace = FALSE)` に従います。同点が無ければ組は R と同じです。3 つ以上の候補の同点は、文書化した独自の規則で選びます (`tieSizes` に出ます)。キャリパーは `x` の標準偏差 (n で割る) を単位とします。`balTab` はマッチングの重み (`matchWeights`) を使い、分母にはマッチング前の標本の SD を使います (ATT では処置群、ATC では対照群、ATE では両群をまとめたもの)。マッチした組は、`clogit` (正確な尤度または近似)、組を `strata` にして `ties: "breslow"` とした `coxph`、組を層にした `mantelhaenTest` で解析します。

逆確率重み付けも `/causal` にあります。重み付きの解析 (`svyglm`、`survfitCoxph`、`weights` を与えた `lm`・`coxph`・`survfit`) は主な入口にあります。

```ts
import { svyglm, coxph, survfit, survfitCoxph } from "@numero-uno-jpn/rstats";
import { weightit, trimWeights, weightSummary, balTab, lmWeightit, glmWeightit, coxphWeightit } from "@numero-uno-jpn/rstats/causal";

const cov = { age, smoker }; // 文字列の列は因子
const w = weightit(tr, cov, { method: "glm", link: "logit", estimand: "ATE" });
const t = trimWeights(w, { at: 0.99, lower: true }); // 上下 1% を抑える
weightSummary(t); // 群ごとの範囲・変動係数・有効サンプルサイズ
balTab(tr, cov, { weightit: t, binary: "std" }); // 重み付けの前後の SMD と分散比
svyglm(tr.map((v) => [v]), y, { weights: t.weights, family: "quasibinomial" }); // デザインに基づく標準誤差
survfit(time, status, { group: tr, weights: t.weights }); // 重み付きの Kaplan-Meier (既定は頑健な分散)
survfitCoxph(time, status, tr.map((v, i) => [v, age[i]]), { weights: t.weights, robust: true, newdata: [[0, 50], [1, 50]] });
// 平均の差・オッズ比・ハザード比。重みを推定したことまで考えた分散つき
lmWeightit(tr, y, { weightit: w }).se[1];
Math.exp(glmWeightit(tr, relapse, { weightit: w, family: "binomial" }).coefficients[1]);
Math.exp(coxphWeightit(time, status, tr, { weightit: w }).coefficients[0]);
```

`weightit` は `WeightIt::weightit(tr ~ ..., method, link, estimand, stabilize)` に従います。手法は `glm` (`ps`。logit・probit・cauchit・cloglog)、`cbps` (logit・probit)、`ipt`、`ebal`、推定対象は ATE・ATT・ATC・ATO (重複重み。ipt と ebal にはありません) です。`stabilize` は glm の ATE の重みに群の割合を掛けます。cbps・ipt・ebal は釣り合いの条件を厳密に解くので、重みは R と 1e-8 程度で一致します (R は最適化を早めに止めます)。`trimWeights` は、推定対象が固定しない重みの R の type 3 の分位点で抑えます。`weightit` を与えた `balTab` は `prop.score` の行を足し、文字列の共変量を水準に分けます。ATO の分母は重複重みで重み付けた標本の SD です。`svyglm` は `svydesign(ids = ~1, weights)` に対する `survey::svyglm` です: 重み付きの glm に、サンドイッチ分散に n/(n − 1) を掛けた分散と、自由度 n − p の t 検定を組み合わせます。

`svyglm` と `robust: true` の `coxph` は、重みを既知とみなします。`lmWeightit`・`glmWeightit` (gaussian・binomial・quasipoisson)・`coxphWeightit` は WeightIt の `lm_weightit`・`glm_weightit`・`coxph_weightit` に従います。`vcov: "asympt"` (既定) の分散は、重みを推定したことまで考えます (M 推定: 重みの方程式とアウトカムのモデルの方程式を積み重ねる)。`"HC0"` は考えません。使えるのは `weightit` の切り詰めていない重みで、手法と推定対象はどれでもよく、リンクは logit です。それ以外の重みは、`"asympt"` ではエラーです。係数と信頼限界はリンクの尺度 (比の対数) で、検定は正規分布によります。`coxphWeightit` の同時死亡の扱いは、WeightIt と同じく既定で Breslow です (`coxph` は Efron)。その `"asympt"` の標準誤差は WeightIt と 1 % ほど違います ([R との違い](differences-from-r.md))。アウトカムが欠損した対象はアウトカムのモデルから除きますが、重みの推定に加わった分は分散に残します。マッチングした標本の曲線では、`survfit` の `cluster` にマッチした組を渡せます。

媒介分析・調整分析・調整媒介分析も `/causal` にあります。`mvrnorm` は乱数と一緒です:

```ts
import { lm, glm, setSeed } from "@numero-uno-jpn/rstats";
import { mediate, simSlopes, sobelTest, mediationMonteCarlo, moderatedMediation } from "@numero-uno-jpn/rstats/causal";

const m = lm("M ~ X + C", data), y = lm("Y ~ X + M + C", data);
setSeed(1234);
const r = mediate(m, y, data, { treat: "X", mediator: "M", sims: 1000 }); // r.d0, r.z0, r.tau, r.n0 ...
setSeed(1234);
mediate(m, y, data, { treat: "X", mediator: "M", boot: true, bootCiType: "bca" }); // ノンパラメトリック・ブートストラップ
simSlopes(lm("Y ~ X * W + C", data), data, { pred: "X", modx: "W", robust: "HC3" }); // 平均 ± SD での単純傾斜と Johnson-Neyman 区間
sobelTest(m, y, { treat: "X", mediator: "M" });
setSeed(1234);
mediationMonteCarlo(m, y, { treat: "X", mediator: "M" }); // a は rnorm、(b, c') は mvrnorm、20000 回
moderatedMediation(lm("M ~ X * W", data), lm("Y ~ X * W + M * W", data), data, { treat: "X", mediator: "M", moderator: "W" });
```

`mediate` は `lm` と 2 項 (logit・probit) の `glm` の式による当てはめについて `mediation::mediate(model.m, model.y,
treat, mediator, treat.value, control.value, covariates, sims, boot, boot.ci.type, conf.level, robustSE)` に従い、
当てはめに使ったデータを受け取ります。同じ `setSeed` なら、抽出値・推定値・区間・p 値は R と同じです。母数は共分散の
対称な平方根で抽出し、媒介変数はシミュレーションと観測ごとに抽出し、ブートストラップのリサンプルは
`sample(n, n * sims, replace = TRUE)` を 1 回で引きます。`simSlopes` と `johnsonNeyman` は `interactions::sim_slopes` と
`johnson_neyman` に従います (lm は残差自由度の t、glm の傾きは z、Johnson-Neyman の境界はどちらも t。interactions と同じ)。
`sobelTest`・`mediationMonteCarlo`・`moderatedMediation` は、これらを使う ReactiveStat の手順です。`mvrnorm` は
`MASS::mvrnorm` で、1 次元と 2 次元では R と同じ値、3 次元以上では R と同じ分布です (LAPACK の固有ベクトルの符号は
再現しないため)。

npm から使うときは、すべての入口が 1 つの乱数生成器を共有します。CDN から使うときは、`dist/causal.js` は分野ごとの
バンドルと同じ生成器を使うので、`dist/distributions.js` の `setSeed` で種を設定してください (`dist/rstats.js` は別の
生成器を持ちます)。`lm` と `glm` の当てはめは、どのバンドルのものでも受け付けます。

## 負の二項回帰

Poisson モデルより散らばりの大きい計数のモデルで、`/regression` の入口にあります (MASS の `glm.nb`)。

```ts
import { glmNb, glmNbAnova, thetaMl } from "@numero-uno-jpn/rstats/regression";

const nb = glmNb("Days ~ Eth + Sex + Age + Lrn", quine); // 形状パラメータ theta を最尤法で推定
nb.theta;                                                // nb.seTheta、nb.twoLogLik も
glmNbAnova(nb0, nb);                                     // 入れ子の当てはめの間の尤度比検定
thetaMl(y, mu);                                          // 与えた平均に対する theta (thetaMd、thetaMm も)
```

当てはめは、推定した theta での分布族 `negativeBinomial(theta)` の `glm` なので、`drop1`・`emmeans`・`format` に渡せます。[分析の手引き 13](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/13-counts-negative-binomial.html) を参照してください。

## データファイル

データファイルを読む関数は、別の入口 `/io` にあります。ファイルのバイト列 (区切りのある文字列なら文字列も) を受け、ブラウザでも Node でも同期で動き、データフレームを返します。

```ts
import { readCsv, readXlsx, readSav, readDta, readSas, asFactor } from "@numero-uno-jpn/rstats/io";

const bytes = new Uint8Array(await file.arrayBuffer()); // <input type="file"> の File、または fs.readFileSync(path)
readSav(bytes).data;                                    // haven::read_sav。変数ラベルと値ラベルつき
readXlsx(bytes, { sheet: "Data" }).data;                // readxl::read_excel
readCsv(text).data;                                     // read.csv
```

`readSas`・`readXpt` は SAS、`readSav`・`readPor` は SPSS、`readDta` は Stata 4〜19、`readXlsx`・`excelSheets` は Excel のブック、`readTable`・`readCsv`・`readCsv2`・`readDelim`・`readDelim2` は区切りのある文字列を読みます。文字コードを宣言していない文字列は、UTF-8・Shift_JIS・EUC-JP のうち合うもので読みます。

## 読みやすい出力

`format` はどの結果も読みやすい文字 (または Markdown) にし、`print` はそれをコンソールに書きます。別の入口 `/format` にあり、`/locales` にはさらに 7 つの言語の言葉があります。

```ts
import { format, print, localeJa } from "@numero-uno-jpn/rstats/format";
import { localeDe } from "@numero-uno-jpn/rstats/locales";

print(tTest(x, y));                               // R の表示のように
format(lm("y ~ x", data), { locale: localeJa() }); // 係数の表を日本語で
format(result, { as: "markdown", locale: localeDe() });
```

`toBlocks` は、文字の元になる言語によらないブロックを返します (独自の描画のため)。[分析の手引き 12](https://numero-uno-jpn.github.io/rStats.js/docs/ja/guide/12-printing-results.html) を参照してください。

## 呼び出しの R のコード

別の入口 `/r-code` の `rCode` は、rStats.js の呼び出しと同じ計算をする R のコードを返します。引数は呼び出しと同じ並びで渡し、`ref` でその代わりに R の式を置けます。

```ts
import { rCode, ref } from "@numero-uno-jpn/rstats/r-code";

const code = rCode("glm", ["y ~ age", ref("data"), { family: "binomial", levels: { y: ["No", "Yes"] } }]);
code.setup; // ['data$y <- factor(data$y, levels = c("No", "Yes"))']
code.call;  // "glm(y ~ age, data = data, family = binomial())"
rCode("glmConfint", [ref("fit")]).call; // null
```

R の結果が違うときは `call` が null になり、`unsupported` に理由が入ります。データしだいで違うものは `notes` に、[R との違い](https://numero-uno-jpn.github.io/rStats.js/docs/ja/differences-from-r.html) の番号つきで入ります。いま R のコードを出せるのは `glm` (式の形)・`glmSummary`・`glmAnova`・`glmPredict`・`glmResiduals`・`coefci` と、分割表の効果量の `binomCI`・`binomDiffCI`・`binomRatioCI`・`oddsRatio`・`diagnosticTests`・`goodmanKruskalGamma`・`kappa2`・`kappamFleiss`・`polychor`・`esH`・`esW2`、メタ分析の `escalc`・`rma`・`confintRma`・`predictRma`・`regtest`・`ranktest`・`rmaMh`・`rmaPeto`・`metagen`・`metabin`・`metacont`・`metainc`・`metacor`・`metamean`・`metarate`・`metaprop`・`metainf`・`metacum`・`metabias`・`metareg`・`baujat` 、推定周辺平均 (`refGrid`・`emmeans`・`contrast`・`pairs`・`emmSummary`・`emmConfint`・`emmTest`・`emtrends`・`jointTests`・`regrid`)、混合モデルの `lmer`・`glmer`・`lmerSummary`・`glmerSummary`・`lmerAnova`・`glmerAnova`・`lmerContest`・`lsMeans`・`ranova`・`lmerStep`・`lmerPredict`・`glmerPredict`・`confintLmer`・`confintGlmer` です。`lmer` と `glmer` のコードには、lme4 を最適点まで進める `control` が付きます。`confintLmer` と `confintGlmer` は `method: "Wald"` と `"boot"` だけで、既定の `"profile"` は R が補間で求めるのでコードがありません。メタ分析のコードには、R の τ² を rStats.js と同じ細かさで求める `control` が付きます。`metagen` などの τ² の信頼区間だけは R で値が違い (`notes` で知らせます)、`trimfill` にはコードがありません。`oddsRatio` の既定の方法にはコードがないので (`different-in-r`)、`method: "wald"` を使ってください。`contrast` による対照との比較 (`"trt.vs.ctrl"`・`"dunnett"`) も、既定の補正は R が近似で求めるためコードがありません。`adjust` に `"sidak"` などを指定してください。
