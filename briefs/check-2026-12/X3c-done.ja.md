# X3c: データとして退化した入力の R との照合 (X3 の続き、残りの分野) — 完了報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし、git は触っていない)。R の実験の記録は
`experiments/check134-X3c-log.md` (時系列、失敗も含む)。台本と出力は `experiments/degenerate134c-<area>.R` と同名の `.json`
(numla・dist・htest2・ts2・smooth・plot の 6 本、ほかに探り用の probe1・probe2 とその `.txt`)。すべて
`node scripts/r-experiment-check.mjs` を通し、`rstats-oracle-amd64:4.6.2` (`--network none`、`LANGUAGE=en`、`--memory 1536m`)
で実行。毎回 `docker ps` でほかの `rstats-oracle*` が動いていないことを確かめてから起動し、終了コードを確かめた (137 は
一度もなし)。R・GPL のソースは読んでいない (ヘルプと公開関数の出力だけ。probe1 で help ページを `tools::Rd2txt` で出そうと
したが clean-room 検査で tools が不許可だったので、出力の探りだけにした)。X3b の分野 (glm・glmnet・polr・clm・tobit・lmer・rq
ほか) には触れていない。

## 仕組み (X3 と同じ)

- 実験を `oracle/_degenerate134c-<area>.R` にそのまま写し、`oracle/degenerate134c.R` (oracle/degenerate134.R と同じ形) が
  1 本ずつ別プロセスで走らせて `test/fixtures/degenerate134c.json` に入れる。`npm run oracle -- degenerate134c` で再生成し、
  各実験の部分が実験の出力と完全に一致することを確かめた。
- 試験 `test/degenerate134c-{numla,dist,htest2,ts2,smooth,plot}.test.ts` (6 本、新規) が `test/helpers/degenerate.ts` の
  `checkDegenerate` で照合 (補助は変えていない)。R の呼び出し 889 件 (numla 175、dist 435、htest2 147、ts2 55、smooth 57、
  plot 20)、known は 56 件 (すべて理由と差異 DB の番号または「提案」)。
- 数値計算・行列の関数は `warnings` を持たない (検定・fit ではない: 設計の規則 10) ので、その R の警告は比べていない
  (optim・nlminb・uniroot は比べた)。分布関数も同様 (規則 1)。

## 分野ごとの結果

### 1. 数値計算と線形代数 (numla、175 件)
integrate (空・逆向き・発散・定数・0・非有限・NaN・等しい無限端)、optimize (定数・線形・一部平坦・幅 1e-10)、uniroot (端の根・
恒等的 0・同符号・等しい端・段差)、optim (NM・BFGS・CG・L-BFGS-B・Brent・SANN の定数関数、1 点の箱、1 母数の NM、最小点から、
初期値 NaN)、nlm・nlminb、approx・spline・splinefun・splinefunH (1〜2 点、重複 x、全部同じ x、ties、定数 y、periodic、hyman、
monoH.FC)、polyroot (0 次、0 根、末尾 0)、grad・hessian・optimHess の定数、solve・det・determinant・chol (pivot)・chol2inv・qr
(rank・pivot・qraux・coef・resid・fitted・solve・LAPACK)・svd・eigen・rcond・kappa・ginv・norm・expm・backsolve・forwardsolve・
schur・lu を特異・零・1×1・階数落ち・NaN の行列で。
- **直した**: `schur` が 2×2 の零行列で T・Q・固有値すべて NaN、3×3 の零行列 (と `eigen(..., { symmetric: false })`) は
  「did not converge」。hqr2 の deflation 判定 |h(l,l-1)| < eps·s が行列全体 0 (s = norm = 0) で成り立たないため。厳密な 0 は
  常に deflate するようにした (`src/linalg/eigen.ts`、ほかの行列は同じ経路)。
- **直した**: `approx`・`spline`・`splinefun` が未知の `ties` 文字列 (R の "ordered" を含む) を黙って "mean" として扱っていた
  → RangeError (`src/numerics/interp.ts`)。"ordered" 自体は未実装 (known、提案 Q4)。
- **直した**: `nlminb` が反復 0 回で止まったとき (定数の目的関数、1 点の箱) "X-convergence (3)" → R の
  "both X-convergence and relative convergence (5)" (`src/optim/nlminb.ts`)。
- known: integrate(f, Inf, Inf) = 0 (D0374)、2 次関数の最小点から始めた nlminb で R は「evaluation limit (9)」(D0915 への追記
  提案 Q3)、零行列の固有ベクトルの基底 (D0569)、ties = "ordered"。反復回数は比べない (D0912)。

### 2. 分布関数と特殊関数 (dist、435 件)
基本 R の 19 族 52 組 (sd 0・Inf、scale 0、shape 0・Inf、size 0、prob 0・1、df 0・Inf、ncp 0、beta の 0・Inf、空の壺、
signrank n 0・1、wilcox m 0、tukey df Inf・nmeans 2・1) の d (log)・p (両側、log)・q (0, 0.25, 0.5, 1、両側)・r (setSeed(42)
の 3 個と後続の runif 1 個で乱数の消費も確認)、特殊関数の極と境界 (gamma・lgamma・beta・lbeta・choose・lchoose・factorial・
digamma・trigamma・psigamma・Bessel 4 種の 0 と Inf)。extraDistr の族は許可パッケージ外なので対象外。
- バグなし。差はすべて既存の差異で説明がつく: qnorm(0.5, sd = Inf) (D0361)、scale 0 の qgamma の端 (D0476)、pchisq(1, Inf)
  (D0420)、rt(n, Inf, ncp) (D0281)、ptukey/qtukey の精度 (D0005: 許容 1e-9・1e-6)。
- **R のバグ (新規、提案 Q1)**: `qbeta(0.25, 0, 0, lower.tail = FALSE)` が R では 0。Beta(0, 0) は 0 と 1 に 1/2 ずつなので上側
  0.25 分位点は 1 (rStats.js)。R は下側の答えを返している。
- nmeans = 1 の ptukey: R は q ≤ 0 で引数検査の前に 0 を返す (rStats.js NaN、D0580 への追記提案 Q2)。
- 乱数の流れはすべての組で R と一致 (後続の runif が一致)。

### 3. 残りの検定 (htest2、147 件)
PMCMRplus の dunnettTest・kwAllPairsDunnTest・kwAllPairsConoverTest・kwAllPairsNemenyiTest・dscfAllPairsTest・
gamesHowellTest・tukeyTest・manyOneUTest・scheffeTest・williamsTest を 5 種のデータ (全部同じ、1 群定数、群内全部同順位、
1 例ずつの群、2 群) で、frdAllPairsNemenyiTest・frdAllPairsConoverTest、power.t.test・power.prop.test・power.anova.test (効果 0、
p 0 と 1、n 2、power = α)、epiR (epi.sssupb・ssequb・ssninfb・sssupc・ssequc)、powerSurvEpi (ssizeCT・powerCT・powerEpi・
numDEpi の RR = θ = 1)、clinfun の ph2simon、pROC (roc・ci.auc・var・coords("best")・roc.test・cov・power.roc.test を定数・
完全分離・逆向き・1 例ずつ・クラス間の同順位で)、timeROC (イベントなし・定数マーカー・分離)、Exact の Boschloo、irr の
kappam.fleiss・kendall・icc、free1way (全部同順位・1 例の群・分離・2 観測)。pwr は実験の許可パッケージにないので pwr* は対象外。
- **直した**: `covRoc` で 2 本とも AUC = 1 のとき R の警告「cov() of two ROC curves with AUC == 1 is always 0 and can be
  misleading.」がなかった (var・ci.auc・roc.test にはあった; `src/htest/rocVar.ts`)。片方だけ完全なときは R も警告しない (確認済み)。
- 確認: irr の kendall の「Coefficient may be incorrect due to ties」は R では警告でなく `$error` 欄。それと比べて 5 件とも一致。
- 確認: 1 群が定数の gamesHowellTest の p の 1e-5 の差は、R 自身の ptukey(q, 3, 3) (Welch の df 3) と同じ値なので R の ptukey の
  小さい df での誤差 (D0849)。
- known: 併合分散 0・残差自由度 0 でのエラー (tukey・scheffe・williams・dunnett; D0401)、DeLong で 1 例ずつ (エラー)、
  sigma = 0 の epiSssupc (エラー)、2 群の dunnett・williams で R が失敗 (提案 Q5)、全同順位の manyOneUTest で R の pmvnorm が失敗
  (Q6)、AUC = 1 の powerRocTest の極限 (Q8)、分離した free1way の任意の大きな推定値 (Q9)。

### 4. 残りの時系列 (ts2、55 件)
arima0 (定数・スパイク・直線・3 点; AR(1)・平均のみ・MA(1)・(0,1,0))、arima・arima0 の predict、predict.HoltWinters (予測区間)、
BoxCox・InvBoxCox・BoxCox.lambda (両方式; 定数・短い・0 を含む)、diffinv (空・lag > n・1 値の 2 階)、stlm (ets・arima) と
forecast、mstl の seasadj、runs.test、rwf (drift)・naive・snaive (1 周期未満)・holt・hw・stlf の定数、ma (order > n・= n・偶数)、
fourier (K = m/2、K > m/2)、na.interp (1 値・欠測なし・短い季節系列)。
- **直した**: `ma` で filter が系列より長いと全部 NaN → R のエラー「'filter' is longer than time series」。
- **直した**: `fourier` で K > m/2 が値を返していた → R のエラー「K must be not be greater than period/2」。
- **直した**: `naInterp` で観測値が 1 つのとき系列をその値で埋めていた → R のエラー「need at least two non-NA values to
  interpolate」(以上 `src/timeseries/forecastUtils.ts`)。
- **直した**: `boxCoxLambda` は n ≤ 2m の系列で R がどちらの方式でも厳密に 1 を返す (probe2 で m = 1, 2, 4、n = 2〜13 を調べて
  規則を確定)。rStats.js は 1 群で探して 1.99992 などを返していた → 1 (`src/timeseries/forecastArima.ts`、長い系列は不変)。
- known: (0,1,0) の arima0 で R が「all parameters were fixed」(Q10)、定数系列の loglik の格子の最大 (丸めの残り、Q11)、1 値の
  runsTest (水準がないのでエラー、Q12)。

### 5. 平滑化 (smooth、57 件)
.nknots.smspl (n 0〜2)、predict.smooth.spline (定数・直線の fit、導関数 0〜3、外挿)、splineDesign (境界・ord 1・derivs = ord・
範囲外・outer.ok・重複内部節点・節点不足・全節点同じ)、bs・ns (定数 x・2 値・境界の節点・範囲外の predict・degree 1・df 1)、
periodicSpline・backSpline・splineKnots・重複 x の interpSpline、loess (degree 0、symmetric で定数・直線・スパイク、厳密な直線、
範囲外の predict、se)、supsmu、runmed (k 1・全部同じ・k > n の constant と keep・2 値・1 値)、isoreg、ppr (定数応答・定数列・
厳密な線形・5 観測)。
- バグなし。loess の enp・s・df (D0902: 統計量は厳密、R の既定は近似。n = 8 で 3%; 当てはめ値はすべて一致、MAD 0 の symmetric
  も)、先頭の同値 x の supsmu (D0909)、ppr の射影と尺度 (D0946、当てはめ値は一致)、全節点同じ splineDesign (Q13)。

### 6. 描画用のデータ (plot、20 件)
R の描画は値を返さないので、描画が呼ぶ関数の値 (qqnorm と qqline の四分位線、density、boxplot.stats、ecdf、hist、
bland.altman.stats、acf と帯) を定数・1 値・2 値・同一測定で記録し、qqPlotData・densityPlotData・boxplotData・ecdfPlotData・
histPlotData・blandAltmanPlotData・acfPlotData の各欄と比べた。初回から全件一致。生存・メタ・モデル・品質・多変量の描画関数は
X3 が退化入力で照合した fit (survfit・coxph・rma・meta・lm の影響・qcc・cusum・ewma・hclust・prcomp) を並べ替えるだけなので
繰り返していない。emmipData・emmPlotData・ordinalProbData は X3b の分野。

## 変えたファイル

src: `linalg/eigen.ts` (hqr2)、`numerics/interp.ts` (regularize)、`optim/nlminb.ts`、`htest/rocVar.ts` (covRoc)、
`timeseries/forecastUtils.ts` (ma・fourier・naInterp)、`timeseries/forecastArima.ts` (boxCoxLambda)。TSDoc は変えていない
(内部のコメントだけ)。通常の範囲の値は変えていない (どの修正も退化した入力の分岐だけ)。
test: `test/degenerate134c-*.test.ts` (6、新規)。oracle・fixture: `oracle/degenerate134c.R`、`oracle/_degenerate134c-*.R` (6)、
`test/fixtures/degenerate134c.json`。experiments: `degenerate134c-*.R/.json` (6)、`degenerate134c-probe1/2.R/.txt`、
`check134-X3c-log.md`。`test/comparisons.json` は変えていない (照合表は有効のまま)。

流した試験: 追加の 6 本、`npx tsc --noEmit` (エラーなし)、`test/comparisons.test.ts`・`unknownOptions`・`docExamples`・
`distributionProperties` (すべて通過)、変えた関数を使う既存の試験 97 ファイル (eigen・schur・numerics・optim131・ROC・forecast・
tseries・stl・tsoutliers ほか)。97 のうち `test/resultWarnings134b.test.ts` の 2 件 (rqAnova・rqSummary の「singular covariance
matrix」) が落ちるが、原因は 18:11 にほかのエージェントが変えた `src/models/rq.ts` (X3b の分野) で、私の変更とは無関係。
`docker image prune -f` は権限で拒否された (私はイメージを作っていない; `docker run --rm` のみ)。

## 残り (手を付けていない・浅いもの)

- pwr* (pwrTTest ほか 11 関数と esH・esW1・esW2・cohenES): pwr が実験の許可パッケージ (scripts/r-experiment-check.mjs) にない。
  oracle (oracle/pwr.R) では使えるので、照合するなら許可リストに加えるか oracle 側に退化ケースを足す。
- powerPaired2x2・epiSsequb の equivalence 型・ssizeEpi、ROC の bootstrap (ciAuc・varRoc・covRoc・rocTest)、
  timeROCConfint・timeROCCompare・timeROCAucCurve・timeROCAucDiff・survivalROC・seSpPPVNPV は退化入力で未照合。
- tsdiag (R は描画だけ)、forecastFromArima・tsCV・checkresiduals の退化入力は未照合。
- 描画: survPlotData・cumincPlotData・coxphForestData・forestPlotData・funnelPlotData・netgraphData・labbePlotData・
  baujatPlotData・lmDiagnosticsData・coefPlotData・predictionBandData・forecastPlotData・dendrogramData・biplotData・qccPlotData・
  cusumPlotData・ewmaPlotData は元の fit の照合 (X3) に任せた。

## CHANGELOG の案 (1.34.0)

- Degenerate data checked against R for the numerical methods, linear algebra, the distribution and special functions
  at degenerate parameters, the remaining tests (multiple comparisons, power and sample size, ROC, agreement,
  free1way), time series helpers, smoothing and plot data (`test/fixtures/degenerate134c.json` from
  `oracle/degenerate134c.R`, 889 calls).
- Fixed: `schur` of a zero matrix gave NaN (2 x 2) or did not converge (3 x 3), as did `eigen` of the 3 x 3 zero matrix
  with `symmetric: false`; an exact 0 below the diagonal now always deflates.
- `approx`, `spline` and `splinefun` reject a `ties` string other than "mean", "min" and "max" (R's "ordered" was
  taken as "mean").
- `nlminb` with a stationary start (a constant objective, a box of one point) reports R's "both X-convergence and
  relative convergence (5)".
- `covRoc` of two curves with AUC 1 gives R's warning "cov() of two ROC curves with AUC == 1 is always 0 and can be
  misleading."
- `ma` with an order longer than the series, `fourier` with K > frequency / 2 and `naInterp` with fewer than two
  values are R's errors (they returned NaN, extra columns or a constant series).
- Fixed: `boxCoxLambda` of a series of at most two periods is 1, as R (it was found by a search over one group).

## 差異 DB の提案

- **Q1** (r-bug、functions: qbeta) EN: `qbeta(p, 0, 0, lower.tail = FALSE)` (Beta(0, 0): mass 1/2 at 0 and at 1): R gives
  the lower-tail answer (0 for p = 0.25); rStats.js the upper-tail quantile (1 for p = 0.25, 0 for p > 1/2).
  JA: Beta(0, 0) (0 と 1 に 1/2 ずつ) の上側分位点 `qbeta(p, 0, 0, lower.tail = FALSE)`: R は下側の答え (p = 0.25 で 0)、
  rStats.js は上側の分位点 (p = 0.25 で 1、p > 1/2 で 0)。
- **Q2** (D0580 への追記、matched → note、ptukey) EN: With nmeans < 2, R returns 0 (1 upper, -Inf log) at q <= 0 before it
  checks nmeans; rStats.js is NaN at every q. JA: nmeans < 2 の ptukey で、R は nmeans を検査する前に q ≤ 0 で 0 (上側 1、
  log -Inf) を返す。rStats.js はどの q でも NaN。
- **Q3** (D0915 への追記、r-bug、nlminb) EN: Also a start at the minimum of a quadratic: R ends with "function evaluation
  limit reached without convergence (9)" (convergence 1); rStats.js converges at the start with (5).
  JA: 2 次の目的関数の最小点から始めたときも、R は「function evaluation limit reached without convergence (9)」
  (convergence 1) で終わる。rStats.js はその場で (5) として収束する。
- **Q4** (unsupported、approx, spline, splinefun) EN: `ties = "ordered"` (tied x kept as given) is not offered: a RangeError.
  JA: `ties = "ordered"` (同値の x をそのまま使う) は未対応で RangeError。
- **Q5** (r-fails、dunnettTest, williamsTest) EN: Two groups (one comparison): PMCMRplus fails ("subscript out of
  bounds"); rStats.js gives the single comparison. JA: 2 群 (比較 1 つ) で PMCMRplus は失敗 (subscript out of bounds)。
  rStats.js はその 1 つの比較を返す。
- **Q6** (r-fails、manyOneUTest) EN: All values tied: the U statistics are NaN; R's single-step adjustment (pmvnorm)
  fails on the NaN limits, rStats.js returns NaN, as the other rank comparisons. JA: 全部同順位で U 統計量は NaN。R の
  single-step (pmvnorm) は NaN の限界で失敗し、rStats.js はほかの順位の比較と同じく NaN を返す。
- **Q7** (D0401 への追記、design-choice: scheffeTest, williamsTest, ciAuc, varRoc, covRoc, epiSssupc) EN: Errors where R
  gives Inf with p 0 or NaN: scheffeTest and williamsTest with a pooled within-group variance of 0 or without residual
  degrees of freedom (as tukeyTest and dunnettTest); DeLong's variance, interval and covariance with fewer than two
  controls or cases (pROC NA); epiSssupc with sigma = 0 (epiR n = 0).
  JA: R が Inf と p 0、または NaN を返す所をエラーにする: 群内の併合分散 0 または残差自由度 0 の scheffeTest・williamsTest
  (tukeyTest・dunnettTest と同じ)、対照か症例が 2 未満の DeLong の分散・区間・共分散 (pROC は NA)、sigma = 0 の epiSssupc
  (epiR は n 0)。
- **Q8** (r-fails、powerRocTest) EN: AUC = 1: the variance under the alternative is 0; pROC gives NaN (0 / 0) for the power
  and the sample size; rStats.js the limits (power 1; the sample size at the step of the power, e.g. 2.43 for 3 + 3
  separated observations). JA: AUC = 1 では対立仮説の下の分散が 0。pROC は検出力も標本サイズも NaN (0/0)、rStats.js は
  極限 (検出力 1、標本サイズは検出力が跳ぶ点: 分離した 3 + 3 例で 2.43)。
- **Q9** (note、free1way) EN: Separated groups (or one observation per group): the estimate is infinite; R and rStats.js
  stop at arbitrary large values (47.6 and 50.1 for one example, R with "NA/NaN function evaluation", rStats.js with
  its own warning); with two observations R's Hessian is singular and it fails. JA: 分離した群 (または各群 1 観測) では
  推定値が無限大。R も rStats.js も任意の大きな値で止まる (例で 47.6 と 50.1、R は「NA/NaN function evaluation」、
  rStats.js は独自の警告)。2 観測では R の Hessian が特異で失敗する。
- **Q10** (r-fails、arima0) EN: ARIMA(0, 1, 0) without a mean (nothing to estimate): R's arima0 fails ("all parameters
  were fixed"); rStats.js returns the fit (sigma2, log-likelihood), as arima. JA: 平均なしの ARIMA(0, 1, 0) (推定する母数が
  ない) で R の arima0 は失敗 (all parameters were fixed)。rStats.js は arima と同じく fit (sigma2・対数尤度) を返す。
- **Q11** (note、boxCoxLambda) EN: A constant series with `method: "loglik"`: the residual sums of squares are rounding
  residue and the maximum on the grid is an accident (R -0.6, rStats.js -0.8). JA: 定数系列の `method: "loglik"`: 残差平方和
  は丸めの残りで、格子の最大は偶然 (R -0.6、rStats.js -0.8)。
- **Q12** (design-choice、runsTest) EN: A series with one value: an error (the test needs two values; R's factor with an
  unused second level gives NaN). JA: 1 種類の値だけの系列はエラー (検定には 2 値が要る。R は使われない第 2 水準のある
  factor で NaN)。
- **Q13** (note、splineDesign) EN: All knots equal: no interval, the basis is not defined; R gives the first function 1,
  rStats.js 0 for all. JA: 節点がすべて等しいと区間がなく基底は定義されない。R は第 1 関数を 1、rStats.js はすべて 0。

## 判断が要るもの (ユーザーへ)

1. Q13 の全節点同じ splineDesign と Q12 の runsTest: エラーにするか (設計の規則 1) 今のままか。
2. Q8 の powerRocTest (AUC = 1) で極限を返すか、規則 1 でエラーにするか。
3. pwr* の退化入力の照合のために pwr を実験の許可パッケージに加えるか。
4. ties = "ordered" を実装するか (今は RangeError)。
