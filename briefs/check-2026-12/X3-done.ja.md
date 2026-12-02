# X3: データとして退化した入力の R との照合 — 完了報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし、git は触っていない)。R の実験の記録は
`experiments/check134-X3-log.md` (時系列、失敗も含む)。台本と出力は `experiments/degenerate134-<area>.R` と同名の `.json`
(lmglm・models2・survival・ts・descriptive・mvsmooth・htest・mixmeta・followups の 9 本、ほかに探り用の probe1)。
すべて `node scripts/r-experiment-check.mjs` を通し、`rstats-oracle-amd64:4.6.2` (`--network none`、`LANGUAGE=en`) で実行。
R・GPL のソースは読んでいない (ヘルプと公開関数の出力だけ)。docker は毎回ほかの `rstats-oracle*` が動いていないことを確かめて
から起動し、終了コードを確かめた (1 回、自分の起動が重なって止まったものを `docker kill` した: ログ 2 節)。

## 仕組み

- **照合の補助** `test/helpers/degenerate.ts` (新規): R の各呼び出しを `{ value, warnings }` か `{ error, warnings }` として
  記録した fixture と、rStats.js の同じ呼び出しを比べる。R がエラー → rStats.js も throw (設計の規則 1)。R が値 → 同じ値
  (R の NA・NaN は NaN、±Inf はそのまま、数値は許容誤差内) と R の warnings。rStats.js が throw して R が値を返すものは、
  理由つきの known に載せたものだけ許す。known に載っているのに一致したものは落ちる (理由が古くなったことを検出)。
- **oracle と fixture**: 実験を `oracle/_degenerate134-<area>.R` にそのまま写し (clean-room 検査を通る)、
  `oracle/degenerate134.R` が 1 本ずつ別プロセスで走らせて `test/fixtures/degenerate134.json` の `experiments` に入れる
  (oracle/rest133.R と同じ形。読み出しは既存の `experimentR`)。`npm run oracle -- degenerate134` で再生成でき、
  再生成した fixture は実験の出力と完全に一致することを確かめた。
- **試験** `test/degenerate134-{models,models2,survival,ts,descriptive,mvsmooth,htest,mixmeta,followups}.test.ts`
  (9 本、新規)。R の呼び出し 585 件 (うち比べたもの約 560 件; rStats.js にない機能 (rq の se = "iid"、coxph の
  ties = "exact") の呼び出しは記録だけ)。known は計 99 件、すべて理由と差異 DB の番号または「提案」「報告」を書いた。

## 分野ごとの結果

### 1. lm・glm とその付随関数 (degenerate134-lmglm、105 件)
関数: lm (summary の表・sigma・R²・F)、confint、predict、anova、lmHatvalues/Rstandard/Rstudent/CooksDistance/Dffits/
Covratio/Dfbeta/Dfbetas、glm (binomial・poisson・gaussian・Gamma)、glmSummary、glmResiduals (4 種)、glmHatvalues ほか
glm の影響の関数、glmPredict (link・response、se)、glmConfint、glmAnova。
入力: 定数の応答・説明変数、完全な当てはめ、n = p、n = 1・2、てこ比 1、重み 2 行だけ、水準 1 つ、空の水準、完全分離・
準完全分離、全部成功、全部 0 の計数、0 だけの群、Gamma の定数応答。
- **直した**: `anova` (lm) で残差自由度 0 のとき F = 0 (p NaN) → R と同じ NaN。
- **直した**: `lmDfbetas`・`glmDfbetas` (推定する分散) で残差自由度 0 のとき、てこ比 1 の行が 0 → R と同じ NaN
  (自由度があるときは従来どおり 0、D0893)。
- **報告 (直していない)**: glm の working residual が、当てはめ値 1 − 3e-18 の行で 34.6 (真値 1/mu = 1、R は 1)。
  y − mu が倍精度で消える。再現: `glmResiduals(glm("y ~ x", { y: [0,0,0,1,1,1], x: [1,2,3,3,4,5] }, { family: "binomial" }), "working")[5]`。
  案: 二項のリンクで mu > 1/2 のとき 1 − mu をリンクの補 (plogis(−eta)) から取る (IRLS の中核なので別作業に)。
- 既存の差異で説明がつくもの: D0119・D0892・D0823・D0104・D0517・D0470・D0102。新しい差異の提案は下 (P1〜P4)。

### 2. ほかの回帰 (degenerate134-models2、60 件)
関数: rlm・rlmSummary、rq・rqSummary (nid)、nls・nlsSummary、polr・polrSummary、clm・clmSummary、multinom・
multinomSummary、geeglm・geeSummary (exchangeable・independence・ar1)、glmnet (gaussian・binomial・poisson)、betareg・
betaregSummary、tobit・tobitSummary、TukeyHSD、loglm。
- **直した**: `rlmSummary`・`rlmVcov` (n = p) の標準誤差 Inf → R の NA (NaN)。
- **直した**: `geeglm` AR-1 で 1 行のクラスターだけのとき alpha = −0.987 (格子探索の最初の点) → geepack の 0。
- **直した**: `polr` の列を落とす警告に列名 (`: x`) が付いていた → R の文言 (`test/polr.test.ts` の 1 行を直した)。
- **直した**: `glmnet` binomial/multinomial で 1 つの群が 1 行以下 → R のエラー
  `one multinomial or binomial class has 1 or 0 observations; not allowed`。poisson で全部 0 → エラー (R は収束せず空の
  モデルを警告つきで返す)。
- **直した**: `betareg` の応答が定数 → 精度 2.5e32・z −4e15 を警告なしで返していた → エラー (R は summary で失敗)。
- **報告**: polr・clm が完全分離で巨大な係数を警告なしに返す (R: polr は glm.fit の警告、clm は Hessian 特異の警告、
  rStats.js の multinom は D0743 の警告を出す)。再現: `polr("y ~ x", { y: ["a","a","a","b","b","c","c","c"], x: [1,2,3,4,5,6,7,8] })`。
  案: multinom と同じ判定 (当てはめ確率が 10 eps 未満) で `converged: false` と警告。
- **報告**: tobit で非打ち切りが 1 つ (尤度が上に有界でない) のとき 7 回目で止まり警告なし (R は「Ran out of iterations」、
  より高い対数尤度)。再現: `tobitSummary(tobit("y ~ x", { y: [0,0,0,0,0,0,0,1.5], x: [1,...,8] }))`。survreg の収束判定の問題の疑い。
- **報告**: glmnet の定数の列はエラー (R は係数 0 で当てはめる)。rq で n = 3 の非一意解: R は「Solution may be nonunique」
  を警告し nid の標準誤差が rStats.js の 2 倍。
- known: rlm n = 3 (どちらも収束せず、maxit 20 と 1000)、nls のゼロ残差データ (R が失敗)、polr の空の応答水準 (throw)、
  multinom の定数列 (D0741)、gee の 1 クラスター exchangeable・定数応答 (throw)、glmnet の平坦な方向、TukeyHSD の全等値・
  残差自由度 0。注: polr・clm・multinom の "ordinary" と名付けたデータは実際には完全分離 (名前のまま残した)。

### 3. 生存時間 (degenerate134-survival、58 件)
関数: coxph (efron・breslow)、coxZph、survfit (3 種の信頼区間)、survdiff、survreg (weibull・exponential・lognormal)。
- **直した**: `survdiff` でイベントが 1 つもないとき p NaN に R の警告 `NaNs produced` がなかった → 付けた (handler にも)。
- known: survdiff の全員同時イベント (D0382)、イベントのない survreg (throw)、係数が全部 aliased の coxph の Wald (R NULL、0)。
- ほかは R と一致 (イベントなし・1 つ・同時刻・単調尤度の警告・2 例・最後の時点のイベント)。

### 4. 時系列 (degenerate134-ts、94 件)
関数: acf、pacf、arima (100・010・011)、decompose (加法・乗法)、holtWinters (3 種)、ets (ANN)、stl (periodic・robust)、
adfTest、kpssTest、ppTest、boxTest、jarqueBeraTest、ses、thetaf、ar (yw・burg)、structTS、tsclean、ndiffs、findfrequency、
specPgram、naive、meanf、croston。入力: 定数、1 点だけ外れ、厳密な直線、1〜3 点、全部 0。
- **直した**: `kpssPValue` (と `kpssTest`) が統計量 NaN (定数系列) で p = 0.01 (定常性を棄却) → NaN。
- **直した**: `ar` (Yule-Walker・Burg) の分散 0 の系列 → R のエラー `zero-variance series`。
- **直した**: `stl` (robust) が定数に 1 点の外れの系列で全成分 NaN。ロバスト重みが周期部分列全体で 0 になる窓で 0 除算。
  probe1 で R の各パスの重みと成分を記録し、候補 4 つ (0、重みなしの loess、窓の平均、最も近い点の値) を R の 4 パス目と比べ、
  「最も近い点の値」が 4e-15 で一致 (他は 1.2〜1.6 ずれる)。既定の 15 パスでも R と一致。
- known: 厳密に当てはまる系列の HoltWinters (R の L-BFGS-B が失敗して 0.3 のまま)、ets・stl の定数 (D0814)、kpss の定数
  (R は丸めの統計量)、厳密な直線の AR(1) (rStats.js がより高い尤度)。

### 5. 記述統計 (degenerate134-descriptive、118 件)
関数: mean、median、sd、variance、mad、IQR、fivenum、quantile (型 7・6)、skewness・kurtosis (型 3・1)、cv、meanAD、
geometricMean、bwNrd0、bwNrd、density、hist、boxplotStats、ecdf、scale、cor (3 種)、cov、weightedMean、qcc (xbar・R・S・
xbar.one・p・c)、cusum、ewma、processCapability。入力: 1 値、2 値、全部同じ、空、重み全部 0、0・負の幾何平均。
- 不一致は 2 件だけ (known): 行の配列で 0 行の scale (列が分からない)、sd 0 で目標に一致する Cpm (rStats.js Inf、R は 0/0 の NaN)。

### 6. 多変量・平滑化 (degenerate134-mvsmooth、46 件)
関数: prcomp、princomp、cancor、lda、kmeans、hclust、cmdscale、factanal、mahalanobis、cov2cor、covWt、isoMDS、
smoothSpline、loess、lowess、supsmu、isoreg、ksmooth、runmed、tukeySmooth、smoothEnds、interpSpline・predictSpline。
- **直した**: `princomp(cor: true)` で定数の列 → 分散が丸めの残りで通ってしまい sdev (1.34, 1, 0.44) を返していた → R のエラー。
- **直した**: `lda` で群の平均が同じ → 判別軸なしの空の結果 → R のエラー `group means are numerically identical`。
- known: 定数応答の smooth.spline (GCV が平坦)、少数点の loess の警告 (出していない)、定数 x の loess (R NaN、rStats.js 平均)、
  全部同じ x の supsmu (D0816)、k > n の smoothEnds (R の結果は偶然: probe1 で k ≥ 2n+1 はエラー、他は不規則)。

### 7. 仮説検定 (degenerate134-htest、60 件)
関数: tTest、wilcoxTest、chisqTest、fisherTest、corTest (3 種)、kruskalTest、friedmanTest、quadeTest、cochranQTest、
flignerTest、bartlettTest、onewayTest、shapiroTest、ksTest、varTest、mcnemarTest、binomTest、propTest、poissonTest、
ansariTest、moodTest、mantelhaenTest、jonckheereTest、pairwiseTTest。
- **直した**: `moodTest` で全部同順位のとき Z = 5.06・p = 4e-7 (丸めの残り) → R と同じ NaN。
- **直した**: `propTest` で全群の成功が 0 (または全部成功) → X² 0・p 1 を返していた (R は NaN) → エラー (propTrendTest の #319 と同じ)。
- known: 差が全部 0 の対応 t (throw)、厳密な直線の相関 (r = 1、t Inf)、Welch の定数群 (D0080)、併合分散 0 の oneway・
  pairwiseTTest (throw; R は Inf・p 0)、KS の漸近 (D0114)、varTest・mcnemar の未定義 (throw)、JT の全同順位 (D0075)。

### 8. 混合モデル・メタ分析 (degenerate134-mixmeta、35 件)
関数: lmer、glmer、rma (REML・DL・HE・PM)、metabin、metapropGlmm、metaprop (PRAW)、metacor。
- **直した**: `rma(method: "DL")` で研究 1 つ → 全部 NaN (tau2 0/0) → metafor と同じ tau2 0。
- **直した**: `metacor` (ZCOR) で相関 1 の研究を黙って除いていた (k 2、有限の併合値) → RangeError (R は Inf に併合)。TSDoc に 1 文。
- **報告**: lmer で群内の点が同じ傾きの直線に乗り、ランダム切片が厳密に当てはまる (REML が非有界) とき、R は sigma → 0 へ
  進んで警告、rStats.js は theta 0 の当てはめを警告なしで返す。再現: `lmer("y ~ x + (1 | g)", { y: x ± 0.1 交互, x: 1..8, g: 2 行ずつ })`。
- known: 定数応答の lmer (D0548)、glmer の分離 (throw)、平坦な glmer (0.5 %)、vi = 0 の REML/HE (throw; metafor は警告して当てはめ)、
  PM (D0666)、GLMM で事象なし・全部 (throw)、metacor n = 3 (throw)。

### 9. 付随の関数 (degenerate134-followups、9 件)
geeVcov・geePredict・geeAnova・geeQIC (1 行のクラスター、1 クラスター)、polrVcov・polrConfint・polrPredict (定数列を
落とした fit; R の confint は失敗)、multinomVcov・multinomConfint・multinomPredict、glmnetCoef・glmnetPredict (定数列だけ:
両方エラー)、cvGlmnet (leave-one-out、R の grouped 警告も一致)、betaregPredict・betaregResiduals (3 観測)、survregPredict。
- **報告**: `survregPredict` の既定の type が "lp"、R の predict.survreg は "response" (文書にない。互換性のため変えていない)。

## 変えたファイル

src: `models/anovaSequential.ts`、`models/influenceMeasures.ts`、`models/rlm.ts`、`models/gee.ts`、`models/polr.ts`、
`models/glmnet.ts`、`models/betareg.ts`、`models/survival.ts`、`models/metaAnalysis.ts`、`meta/metaother.ts` (TSDoc: metacor)、
`timeseries/forecastArima.ts` (kpssPValue)、`timeseries/statsTs.ts` (ar)、`timeseries/stl.ts`、`multivariate/princomp.ts`、
`multivariate/lda.ts`、`htest/propTest.ts`、`htest/rankTests.ts` (moodTest)。
test: `test/helpers/degenerate.ts`、`test/degenerate134-*.test.ts` (9)、`test/polr.test.ts` (1 行)。
oracle・fixture: `oracle/degenerate134.R`、`oracle/_degenerate134-*.R` (9)、`test/fixtures/degenerate134.json`。
experiments: `degenerate134-*.R/.json` (10)、`check134-X3-log.md`。
通常の範囲の値は変えていない (どの修正も退化した入力の分岐だけ)。流した試験: 追加の 9 本、変えた関数の既存の試験
(anova・aov・influence・lm・glm・rlm・polr・multinom・gee・glmnet・betareg・survival・stl・tseries・statsTs・forecast・
princomp・lda・propTest・moodTest・meta・rma・helpers134・resultWarnings134*・warningHandler・docExamples・rNames、
計 60 ファイル程度、すべて通過)、`npx tsc --noEmit` (エラーなし)。

## 残り (手を付けていない分野)

causal (johnsonNeyman・matchWeights・mediationMonteCarlo・moderatedMediation・simSlopes・sobelTest・weightit)、plot
(blandAltmanPlotData・coxphForestData・cusumPlotData・ewmaPlotData・funnelPlotData・netgraphData・qccPlotData)、numerics
(integrate・uniroot・splinefun)、linalg、emmeans、distributions・special (表の 114 件のうち RNGkind 等)、検定のうち
power・epi 系・ROC (roc・timeROC・survivalROC)・多重比較 (dunnettTest・kwAllPairsDunnTest・manyOneUTest・dscfAllPairsTest)・
boschlooTest・kappamFleiss・free1way、netmeta 系、clmm・coxme の付随関数、SS* 自己開始モデル、mleSummary・modelTables・
proj・seContrast、時系列の arima0・boxCox・diffinv・stlm・forecastStlm・seasadj・runsTest・tsdiag・predictArima・
predictHoltWinters、smoothing の nknotsSmspl・predictSmoothSpline・splineDesign。この順で、同じ仕組み (実験 → oracle に
写す → `checkDegenerate`) で足せる。

## CHANGELOG の案 (1.34.0)

- Degenerate data (a variance of 0, all values equal, one or two observations, groups or studies, separation, an exact
  fit) checked against R for the models, survival, time series, descriptive, multivariate, smoothing, hypothesis tests,
  mixed models and meta-analysis (`test/fixtures/degenerate134.json` from `oracle/degenerate134.R`, 585 calls).
- Fixed: `anova` of an lm without residual degrees of freedom gave F = 0; now NaN, as R.
- Fixed: `lmDfbetas` and `glmDfbetas` (estimated dispersion) without residual degrees of freedom gave 0 for rows of
  leverage 1; now NaN, as R.
- Fixed: `rlmSummary` and `rlmVcov` with as many observations as coefficients gave infinite standard errors; now NaN.
- Fixed: `geeglm` with an AR-1 working correlation and clusters of one gave alpha = -0.987; now 0, as geepack.
- `polr`'s warning for a dropped column is R's text (without the column names).
- `glmnet`: a binomial or multinomial class with 1 or 0 observations is R's error; all-zero Poisson counts are an error.
- `betareg` with a constant response is an error (the precision has no finite estimate; it returned 2.5e32).
- `survdiff` without events gives R's warning "NaNs produced".
- Fixed: `kpssPValue` and `kpssTest` gave p = 0.01 for a statistic of NaN (a constant series); now NaN.
- `ar` (Yule-Walker, Burg) on a series without variance is R's error "zero-variance series".
- Fixed: `stl` with robustness gave NaN when the robustness weights of a whole loess window were 0 (a constant series
  with one spike); the window takes the value of its nearest point, as R.
- `princomp(cor: true)` with a constant column and `lda` with identical group means are R's errors (they returned
  results of rounding residue or empty).
- Fixed: `moodTest` with all values tied gave Z = 5.06 from rounding; now NaN, as R.
- `propTest` with no successes (or only successes) in every group is an error, as `propTrendTest` (it gave X² 0, p 1).
- Fixed: `rma(method: "DL")` with one study gave NaN; tau2 is 0, as metafor.
- `metacor` (ZCOR) with a correlation of ±1 is a RangeError (the study was left out silently).

## 差異 DB の提案

- **P1** (deliberate / lm 系、functions: lm, lmRstandard, lmRstudent, lmCooksDistance, confint, anova)
  EN: An exact fit's residuals are rounding residue: R's QR leaves about 1e-16 (or exactly 0), rStats.js's double-double
  least squares about 1e-32. The t statistics, R², F, rstandard and Cook's distances are then ratios of residue and differ
  from R's (R: NaN for y = x on three points, rStats.js 3.16); `summary` warns "essentially perfect fit" in both.
  JA: 完全に当てはまる fit の残差は丸めの残り (R の QR は約 1e-16 か厳密に 0、rStats.js の double-double の最小二乗は約
  1e-32)。t 統計量・R²・F・rstandard・Cook の距離は残りどうしの比で R と異なる (3 点の y = x で R は NaN、rStats.js は 3.16)。
  どちらも summary で「essentially perfect fit」を警告する。
- **P2** (deliberate、confint, predict) EN: `confint` for lm has no `warnings`: R's "essentially perfect fit" (from summary)
  and "NaNs produced" (qt with 0 df) are not given; `predict` with 0 residual df gives NaN limits without "NaNs produced".
  JA: lm の `confint` は `warnings` を持たず、R の「essentially perfect fit」・「NaNs produced」を出さない。残差自由度 0 の
  `predict` は NaN の区間を「NaNs produced」なしで返す。
- **P3** (where R fails、glmConfint) EN: An exact Gamma fit (constant response): R's profile fails ("profiling has found a
  better solution"); rStats.js's limits are rounding residue (dispersion 1e-31). JA: 定数応答の Gamma の完全な当てはめで R の
  プロファイルは失敗し、rStats.js の限界は丸めの残り (dispersion 1e-31)。(要判断: エラーにする案)
- **P4** (deliberate、coxph) EN: The Wald test of a fit whose only coefficient is aliased: R leaves it out (NULL),
  rStats.js gives 0. JA: 唯一の係数が aliased の coxph の Wald 検定: R は無し (NULL)、rStats.js は 0。
- **P5** (deliberate: input without a defined result is an error、survreg, polr, geeglm, glmnet, TukeyHSD, tTest,
  onewayTest, pairwiseTTest, varTest, mcnemarTest, propTest, rma, metapropGlmm, metacor, glmer, betareg)
  EN: Errors where R returns NaN or where it stops at an arbitrary point: survreg without events; polr with a response
  level without observations; geeglm with one exchangeable cluster or a constant response; glmnet Poisson with all
  counts 0; TukeyHSD without residual df; a paired t-test with all differences 0; onewayTest and pairwiseTTest with a
  pooled within-group variance of 0 (R: F Inf, p 0); varTest of two constants; mcnemarTest without discordant pairs;
  propTest with no successes or only successes in every group; rma with a sampling variance of 0 for REML and HE
  (metafor fits with a warning); metapropGlmm without events or with all; metacor with r = ±1 (ZCOR) or n = 3; glmer
  with separated data; betareg with a constant response.
  JA: R が NaN を返すか任意の点で止まる所をエラーにする: イベントのない survreg、観測のない応答水準の polr、exchangeable の
  1 クラスター・定数応答の geeglm、計数が全部 0 の glmnet poisson、残差自由度 0 の TukeyHSD、差が全部 0 の対応 t 検定、
  群内の併合分散 0 の onewayTest・pairwiseTTest (R は F Inf・p 0)、2 つの定数の varTest、不一致の組のない mcnemarTest、
  全群が成功 0 か全部成功の propTest、標本分散 0 の rma (REML・HE; metafor は警告して当てはめる)、事象なし・全部の
  metapropGlmm、r = ±1 (ZCOR) と n = 3 の metacor、分離した glmer、定数応答の betareg。(既存 D0401 に追記する形でもよい)
- **P6** (where R is inaccurate、holtWinters) EN: A series fitted exactly (constant, or a line with gamma = FALSE): the SSE
  is 0 for every smoothing parameter; R's L-BFGS-B fails and keeps its start 0.3 with "optimization difficulties",
  rStats.js returns a minimiser without a warning. JA: 厳密に当てはまる系列 (定数、gamma = FALSE の直線) では SSE がどの
  平滑化定数でも 0。R の L-BFGS-B は失敗して初期値 0.3 のまま警告し、rStats.js は警告なしで最小点を返す。
- **P7** (where R is inaccurate、processCapability) EN: Cpm with a standard deviation of 0 and the centre on target:
  rStats.js (USL − LSL) / (6 · 0) = Inf, R's form gives 0/0 = NaN. JA: 標準偏差 0 で中心が目標と一致する Cpm:
  rStats.js は Inf、R の式は 0/0 で NaN。
- **P8** (deliberate、loess) EN: A constant x: R's local fits are singular (NaN with warnings), rStats.js's pseudoinverse
  gives the mean of y; with fewer points than the span needs, the fit is R's but R's loess warnings are not given.
  JA: x が定数の loess: R は局所当てはめが特異で NaN と警告、rStats.js は擬似逆で y の平均。スパンに比べ点が少ないとき、
  値は R と同じだが R の loess の警告は出さない。
- **P9** (D0910 への追記、smoothEnds) EN: k larger than the series: R's windows are accidents (an error for k ≥ 2n + 1,
  odd values otherwise); rStats.js takes the largest odd k ≤ n, as runmed. JA: k が系列より長い smoothEnds: R の窓は偶然
  (k ≥ 2n+1 でエラー、それ以外は不規則な値)。rStats.js は runmed と同じく n 以下の最大の奇数を使う。
- **P10** (where R fails、nls) EN: Zero-residual data: R's relative-offset convergence criterion fails ("number of
  iterations exceeded"), rStats.js returns the exact parameters. JA: 残差 0 のデータで R の収束判定は失敗し、rStats.js は
  厳密な母数を返す。
- **P11** (deliberate、survregPredict — 報告: 互換性の判断が要る) EN: `survregPredict`'s default type is "lp"; R's
  predict.survreg's default is "response". JA: `survregPredict` の既定の type は "lp"、R の predict.survreg は "response"。

## 判断が要るもの (ユーザーへ)

1. polr・clm の分離で警告を出すか (multinom と同じ判定案)。2. tobit/survreg の非有界尤度での早い停止 (収束判定の調査)。
3. glm の working residual の桁落ち (IRLS 中核)。4. glmnet の定数列を R と同じく係数 0 にするか。5. lmer の非有界 REML の検出。
6. survregPredict の既定 type (R と違う、変えると互換性を壊す)。7. P3 の Gamma 完全当てはめの glmConfint をエラーにするか。
