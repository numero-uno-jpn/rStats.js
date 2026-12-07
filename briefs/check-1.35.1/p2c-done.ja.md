# 1.35.1 P2 の報告 (第 3 部: 因果・描画用のデータ・平滑化・時系列)

2026-12-04。ブランチ dev/check-1.35.1 (土台 542042c4、作業中に HEAD は 95e042b1 へ進んだ: 私はコミットしていない)。コミットしていない。試行錯誤は `experiments/check1351-p2c-log.md`。
同じ作業ツリーで numerics・multivariate・linalg・sampleSize の担当が動いている (そのファイルには触れていない)。docker は `p2c-*` の名前で起こしたものだけ。

---

## 因果 (`/causal`) — 完了

### 要因の表と配列
- `factors/causal.json`: 全関数の axes から largeN を外す (配列外で関数ごとに 1 件)。2 群の設計 (match・matchWeights・balTab・tableOneSmd・weightit・
  weightSummary・mediate・simSlopes・johnsonNeyman) は single も外した (1 単位では 2 群も当てはめもできず R は止まるだけ: weightit の 474 行中 128 行を
  占めた。配列外で関数ごとに 1 件)。ありえない軸の組 (single×smallN/ties/constant/outlier、constant×ties/outlier) を禁止。
- R がエラーにする区分 (probe `experiments/check1351-p2c-causal-probe1.R`): trim の at<0、simSlopes の jnAlpha と johnsonNeyman の alpha の <0・0、
  mediate の sims <0・(0,1)、必須の文字列 (mediate の treat/mediator、simSlopes/johnsonNeyman の pred/modx) の default。johnsonNeyman の robust から
  true を外した (型は false | "HC3"。R の johnson_neyman に robust はなく vmat = vcovHC(fit, "HC3") で渡す)。
- 禁止: weightit の stabilize × ATE 以外 (ps/glm/default)、ipt/ebal × ATO (R のエラー。配列外の 5 行でエラーの一致を照合)。balTab の match/weightit/weights
  の対、重みの軸 × 重みなし・match・weightit。
- 配列の仕様 `arrays/fuzz1351-causal-fns.json` (extra: bal.tab の strcov、trim の form、mediate の tkind・mfam・yfam、moderation の family・wkind・cov)。
  get.w と summary.weightit は Match・weightit の各行から記録。R の実験は約 30 分 (mediate の bootstrap 1000 回が 1 行 7 秒)。
- fn-map に summary.weightit (also weightit、method/link/estimand/stabilize → weightit/…)、get.w (also match)、sim_slopes (jnalpha → jnAlpha、
  johnson_neyman → johnsonNeyman) を追記。

### ケース数 (種 1351001/02/03/配列外) と種ごとの KNOWN 外の新しい種類
Match 28/30/30/2、get.w 13/11/11/1、bal.tab 30/30/30/2、ExtractSmd 9/9/10/2、weightit 155/155/155/7、summary.weightit 154/154/154/1、trim 17/17/16/1、
mediate 38/43/37/2、sim_slopes 28/25/28/2、johnson_neyman 19/18/19/2 (計 1495)。**新しい種類 0/0/0** (直しと KNOWN の後)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2c.test.ts`、R の値は `experiments/check1351-p2c-causal-fixes.{R,json}`)
1. **balTab の既定の SD**: match・weightit も estimand もないとき ATT (処置群の SD) だった → cobalt と同じくプール (ATE の式。cobalt の
   "s.d.denom not specified; assuming pooled")。largeN で 0.00861 vs R 0.00860。**TSDoc 変更** (estimand の既定)。
2. **balTab の Observations**: 重みなしで 5 行 (NaN) → R と同じ 1 行 "All"。重みを渡したとき match の 5 行 → "Unadjusted"・"Adjusted"。**TSDoc 変更**。
3. **balTab の型と行名**: 定数の共変量は "Binary" (cobalt)。0/1 でない 2 値の共変量の行名は大きい方の値つき ("x2_7"、15 桁)。単位のない水準は除く
   (levels を与えても)。**TSDoc 変更** (type)。
4. **tableOneSmd**: 1 値の群 (数値) は平均が等しくても NaN (tableone の NA。以前は 0)。カテゴリで群が欠測だけのときは例外 → NaN。**TSDoc 変更**。
5. **weightit の警告**: 等しい重みの警告を重み 1 のときだけ出していた → 重みの範囲が 1e-8 未満なら最初の重みを 15 桁で ("All weights are 0.500000000029131, …"。
   範囲 1.2e-9 は警告、1e-8 は出ない)。glm の収束しない警告は WeightIt の文言 "(from `glm()`): glm.fit: algorithm did not converge."。
6. **trimWeights**: ベクトル + treat で群ごとに等しい重みは R の文言 "Weights are all the same in each treatment group and will not be trimmed."
   (群ごとに判定)。weightit の結果では at ≥ 刈り込む単位数の判定を等しい重みの判定より先に、文言 "… the number of units for which treat is not 1. …"。
   `test/iptwEdge.test.ts` の期待値 (群の句なし) は `experiments/iptw113-edge2.json` の R と違っていたので R の文言に直した。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
既存: D0592 (二項の link の eps の切り詰め: mediate の bootstrap で R の 0 の draw が rStats.js では ±1e-17 以下になり p 値が 0.06 違う。
`check1351-p2c-mediate-bca1/2.R`)、D0712・D0713・D0716 (Match の同順位・1e±300)、D0715 (M<1)、D0719 (cobalt・tableone の尺度)、D0728 (trim の at の整数)、
D0760 (moderation の 1e±300)。新項目・追記の案:
- **NEW-causal-1** (D0715 に追記、設計): (英) "A caliper of 0 or below is an error (R matches nothing and returns NA with its warning)." /
  (日) 「0 以下の caliper はエラー (R は何もマッチせず警告つきで NA)」。
- **NEW-causal-2** (設計): (英) "weightit and balTab stop on missing covariate values; WeightIt 2.1.0 and cobalt take them (\"Missing values are present in
  the covariates\", each method's handling; bal.tab adds rows for the missingness)." / (日) 「weightit と balTab は共変量の欠測で止まる。WeightIt 2.1.0 と
  cobalt は受ける (方法ごとの扱い、bal.tab は欠測の行を足す)」。
- **NEW-causal-3** (設計): (英) "weightit's cbps takes the links logit and probit, ipt logit only; WeightIt also takes cauchit and cloglog there." /
  (日) 「weightit の cbps は logit と probit、ipt は logit だけ。WeightIt は cauchit・cloglog も受ける」。
- **NEW-causal-4** (r-inaccurate): (英) "Degenerate weightings (R's own warnings: no convergence, scores at 0 or 1, equal weights, rootSolve's dgefa and
  steady-state): the scores at the bounds depend on where each optimiser stops; rStats.js solves the balance conditions by Newton's method." /
  (日) 「退化した重み付け (R 自身が収束しない・0/1 の傾向スコア・等しい重みと警告): 境界の値は最適化の止まり方で決まる」。
- **NEW-causal-5** (r-inaccurate、D0719 の weightit 版): (英) "A covariate near 1e±300, or of 1e8 plus differences of 1e-5: R's weightit fits lose it
  (scores of 0.5 or of the share, or a few digits); rStats.js rescales each column exactly." / (日) 「1e±300 付近や 1e8 + 1e-5 の差の共変量で R の
  weightit は共変量を失う (傾向スコア 0.5 など)。rStats.js は列ごとに正確に尺度を変える」。
- **NEW-causal-10** (D0728 に追記、設計): (英) "at must be above 0; WeightIt's trim takes at = 0, its default, as no trimming." / (日) 「at は正。WeightIt は
  既定の at = 0 を刈り込みなしとする」。
- **NEW-causal-11** (D0752 に追記、設計): (英) "sims must be at least 2 (mediation's bootstrap with sims = 0 returns the estimates with NA intervals)." /
  (日) 「sims は 2 以上 (mediation の bootstrap は sims = 0 で点推定と NA の区間を返す)」。
- **NEW-causal-13** (設計): (英) "simSlopes stops where the predictor's or the interaction's coefficient is aliased (a constant predictor); interactions
  gives NA." / (日) 「予測子が定数で係数が別名になると simSlopes は止まる。interactions は NA」。
- **NEW-causal-14** (設計): (英) "simSlopes needs ciWidth and jnAlpha in (0, 1); interactions computes with any value (intervals of -Inf or NaN)." /
  (日) 「ciWidth と jnAlpha は (0, 1)。interactions はどの値でも計算する (-Inf や NaN の区間)」。
- **NEW-causal-15** (D0728 に追記、設計): (英) "trimWeights of a vector uses treat only for its length and the text of equal weights; WeightIt's trim stops
  where treat has one value." / (日) 「ベクトルの trimWeights は treat を長さと等しい重みの文言にだけ使う。WeightIt は treat が 1 値だと止まる」。
- 試験からは外した (先の項目に覆われた) が DB に足してよい観察: R の bal.tab が重み 0 でない単位が 2 未満の群で止まる ("At least two units in each level
  of `treat` must have nonzero weights…")、cobalt が 2〜3 値の傾向スコアを "prop.score_<値>" の行に分ける、tableone が欠測つき定数で "No valid variables."、
  R の cbps が全共変量定数で "a dimension is zero"、mediate で 1e8 の共変量のとき R の lm が "missing value where TRUE/FALSE needed"。

### 未解明
なし。

### exempt に入れたもの
なし。

### 網羅の数 (causal、`fuzz-coverage.mjs --from-experiments`、coverage.json は毎回元に戻した)
関数 10 → 0、キー 38 → 0、値 27 → 0、2 個の組 7093 → 71/5224、3 個の組 3551 → 70/2637 (分母は要因の表の直しで変わる)。残る組はほぼ
`@optionsCombined` との組 (mediate の treatValue×optionsCombined=no など: 必須の treat/mediator を渡すので 1 つだけのオプションの行がない) と、get.w の軸の組
(Match が失敗した行では get.w を記録しない)、weightit の 3 個の組 68 (配列の要因に入れた軸と群の組の一部)。P4 で配列外の数件か exempt を。

### TSDoc の要る所 (日本語 API の訳を P6 で)
balTab (estimand の既定、Observations の行、type の説明)、tableOneSmd (NaN の条件)。weightit・trimWeights はコメントのみ (警告の文言)。

---

## 描画用のデータ (`/plot`、emmipData) — 照合の仕組みと 2 つの直しまで (未解明 49 件を残す)

### 要因の表と配列
- `factors/plot.json` の emmipData: axes から largeN・single・重みの 3 軸を外す (1 行の当てはめは不可能、観測の重みは emmipData の入力でない)。constant×ties を禁止。
  regrid "identity" (emmeans 2.0.4 にない) と nesting の string/given (交差した因子で R が "invalid argument type") を error の区分に。
- 配列の仕様 `arrays/fuzz1351-plot-emmip.json`: extra に model 7 種 (lm・log・logit・poisson・lmer・2 変量 lm・clm) と form 4 種。適用しない組 (mode・rescale ×
  clm 以外、multLevs・multName × 多変量以外、mode×lmer は R が lmer.df と読む、counterfactuals と B を使う式、両立しないオプションの対) を理由つきで禁止。
  R がエラーにする組 (lmer の counterfactuals、尺度モデルなしの mode scale) は配列外に 1 行ずつ。
- 単一オプションの probe (`check1351-p2c-plot-probe1/2.R`、probe2 は FUZZ_CASES_FILE で試験に流した) で 1 つずつの R のエラーと rStats.js の差を先に確かめた。

### ケース数 (種 1351001/02/03/配列外) と新しい種類
emmip 103/101/105/3 (計 312)。KNOWN 外の新しい種類 0/0/0 (ただし未調査の UNRESOLVED 2 項目 49 件を含む)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2c.test.ts`)
1. **emmipData の by オプション** (式にない変数): 行の並びが by を最も遅く、列が途中に入っていた → R の emmip と同じく by を最も速く、列を最後に。
2. **emmipData の警告**: 要約の警告 (bias adjustment の sigma など) を返していなかった → `meta.warnings` を追加。**TSDoc 変更** (返り値に warnings)。

### R の誤り・設計の違いと差異 DB の案
- **NEW-plot-1** (設計): (英) "emmeans stops on options that do not apply to the fit: mode and rescale but for ordinal fits, multLevs and multName but for
  multivariate responses, both of them, counterfactuals of ordinal or multivariate fits or with nuisance, nesting or regrid; R's emmeans ignores or
  combines them." / (日) 「当てはめに当てはまらないオプション (順序以外の mode・rescale、多変量以外の multLevs・multName、その両方、順序・多変量の counterfactuals、
  nuisance・nesting・regrid との counterfactuals) は止まる。R は無視するか組み合わせる」。
- **NEW-plot-3** (設計): (英) "A nuisance factor that the formula or by names is an error; emmeans gives the plot data." / (日) 「式や by が使う因子を nuisance に
  するとエラー。R は値を返す」。
- **NEW-plot-4** (設計): (英) "regrid takes \"identity\"; emmeans 2.0.4 does not." / (日) 「regrid に "identity" を受ける。emmeans 2.0.4 は受けない」。
- **NEW-plot-5** (r-fails): (英) "emmeans' counterfactuals of an lmer fit stop (argument \"options\" is missing)." / (日) 「lmer の counterfactuals で R が止まる」。
- **NEW-plot-6** (rStats.js にない機能、emmeans の担当へ): (英) "A covariate kept as a factor (covKeep) whose values each occur in one cell of the other factors:
  emmeans detects the nesting and averages over each cell's own values; rStats.js averages over all values." / (日) 「covKeep で因子にした共変量の値が
  他の因子の 1 つの組にしか現れないとき、emmeans は入れ子を検出して組ごとの値で平均する。rStats.js は全部の値で平均する」(probe2: 3.1946 vs 3.1453、全モデル)。
  **直すかの判断が要る** (emmeans の入れ子の自動検出)。
- **NEW-plot-7** (r-inaccurate): 1e±300・1e8 + 小さい差の共変量で R の当てはめが共変量を失う (rStats.js の結果は x の単位によらない: emmeans-new と同じ判定)。

### 未解明 (調べていない、時間切れ)
- **UNRESOLVED-plot-1**: 交差した因子への nesting で R は "invalid argument type"、rStats.js は格子を返す。
- **UNRESOLVED-plot-2**: clm の当てはめに mode・rescale・regrid・offset・sigma・bias.adjust を組み合わせたとき、R が止まる ("Argument eta must be a nonempty numeric
  vector"、"infinite or missing values in 'x'") か値が違う (41 件)。条件は model === clm と広い。P4 で emmeans の担当と縮めて調べる。
- **UNRESOLVED-plot-3**: 8〜10 行の退化した当てはめ (分離した glm、群の少ない lmer、階数 0 の mlm) や 1e±300 で欠測行のある場合に値・警告が違う (8 件)。

### exempt に入れたもの
なし。

### 網羅の数 (plot)
関数 1 → 0、キー 22 → 0、値 29 → 0、2 個の組 6791 → 356/6042 (emmPlotData の P1 の残りを含む)。

### TSDoc の要る所
emmipData (meta.warnings、by オプションの行と列の順)。

---

## 平滑化 (`/smoothing`) — ベクトルの平滑化と smooth.spline・loess は完了、ppr と splines は未着手

### 要因の表と配列
- `factors/smoothing.json`: 着手した関数の axes から largeN と separation を外す、ありえない軸の組を禁止、loess の重みの軸は重みがあるときだけ。
  **loess と loessSmooth の degree の区分が文字列 "0"/"1"/"2" だった** (option-keys の型): R の loess は文字列の degree で途中から止まるので、数に直した (edited) うえで 2 つの実験を流し直した。
- 実験 2 本: `fuzz1351-smoothing-fns` (runmed・smoothEnds・smooth・ksmooth・isoreg・lowess・supsmu・loess.smooth・.nknots.smspl) と `fuzz1351-smoothing-models` (smooth.spline と predict、loess と
  predict・anova)。smooth の記録名を `smooth.stats` に (fn-map.json の "smooth" は pROC の smoothRoc)。fn-map に `smooth.stats` → tukeySmooth を追記。

### ケース数 (種 1351001/02/03/04/配列外) と新しい種類
- fns: runmed 26/25/23/24/1、smoothEnds 12/11/12/11/1、smooth.stats 28/26/25/26/1、ksmooth 27/31/31/28/1、isoreg 9/10/10/10/1、lowess 31/30/31/31/1、supsmu 39/39/38/36/1、
  loess.smooth 31/29/30/33/1、.nknots.smspl 18 (計 829)。名前を変えた smooth.stats の配列で種 1351003 に新しい種類 1 (NEW-smooth-7) → 種 1351004 を足し、**新しい種類 0/0/0/0**
  (1351004 の supsmu 2 件は既知の原因 D0909)。
- models: smooth.spline 127/126/126/1、predict.smooth.spline 4/4/0、loess 41/40/38/1、predict.loess 10/14/4、anova.loess 5/7/2 (計 550)。**新しい種類 0/0/0**。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2c.test.ts`、R の値は `experiments/check1351-p2c-smooth-probe1.{R,txt}`)
1. **supsmu**: 除いた観測の警告がなかった → R の 2 つの文言 ("1 observation with NA, NaN or Inf deleted" / "2 observations with NAs, NaNs and/or Infs deleted")。
   有限の観測がないときは R と同じくエラー "no finite observations"。**TSDoc 変更**。
2. **ksmooth**: 端数の nPoints を切り捨て、負を受けていた → R の seq と同じく切り上げ、負はエラー。**TSDoc 変更**。
3. **loessSmooth**: 欠測で止まっていた → R と同じく組を除く。負の evaluation はエラー、端数は切り上げ、1 点は "span is too small"。**TSDoc 変更**。
4. **loess**: 式で欠測の行を除くとき重みを除いていなかった ("'weights' must have one value per observation")、1 観測を当てはめていた (R: "span is too small")、
   gaussian でも iterations を確かめていなかった (R: as.integer(iterations) > 0)。**TSDoc 変更**。
5. **smoothSpline**: 負の dfOffset、0 の penalty、controlSpar の maxit ≤ 0 を受けていた → R のエラー (maxit は他の誤りより先に "invalid 'control.spar'")。**TSDoc 変更**。
6. **isoreg**: 結び目の候補を同順位の x の群の終わりに限っていた → R と同じく等しい値ごとに区切る (定数の y、50 点で結び目 50)。iKnots の説明は変わらない。

### R の誤り・設計の違いと差異 DB の案
既存: D0902 (loess の統計量は正確: statistics "none" で R は NA、n = 10000 で R の近似)、D0903 (2 予測子は direct: R の cell ≤ 0 の補間で "span is too small")、
D0904 (span > 1)、D0906 (同順位の多い小さいセル)、D0907 (smooth の changed)、D0908 (runmed の na.omit)、D0909 (supsmu の同順位と cv・重み: 30 点の整数の x で最大 4 倍)、
D0910 (smoothEnds の n < 3・k > n)。新項目の案:
- **NEW-smooth-1** (設計): (英) "lowess stops on a missing value; R returns the input with its NA unsmoothed." / (日) 「lowess は欠測で止まる。R は欠測つきの入力をそのまま返す」。
- **NEW-smooth-2** (設計): (英) "smooth of one value: R returns it without the attribute iter." / (日) 「1 値の smooth に R は iter の属性をつけない」。
- **NEW-smooth-3** (r-bug): (英) "loess.smooth with evaluation in (0, 1) returns one x and no y; rStats.js the fit at that x." / (日) 「evaluation が (0, 1) のとき R は x 1 つと空の y」。
- **NEW-smooth-4** (設計、D1039 の仲間): (英) "Too few points for the local fits (and degree 0 with the vertex influence matrix): R warns (\"span too small…\",
  \"pseudoinverse used at…\", \"degree must be at least 1 for vertex influence matrix\") and gives its pseudoinverse's values (often 0 or NA); rStats.js gives
  no such warning and its own least-squares values." / (日) 「局所の当てはめに点が足りないとき R は警告し擬似逆の値 (0 や NA が多い) を返す。rStats.js は警告せず自分の最小二乗の値」。
- **NEW-smooth-5** (r-fails): (英) "y near 1e±300: R's loess and loess.smooth stop (\"NA/NaN/Inf in foreign function call\") or lose the fit." / (日) 「1e±300 の y で R の loess が止まるか当てはめを失う」。
- **NEW-smooth-6** (r-fails): (英) "y near 1e±300: R's smooth.spline stops (\"NA/NaN/Inf in foreign function call (arg 6)\")." / (日) 「1e±300 の y で R の smooth.spline が止まる」。
- **NEW-smooth-7** (r-bug): (英) "smooth(kind = \"3\") of three values: R's Tukey end rule reads beyond the vector (c(559.78, 18, 12) gives 54 = 3·18 − 2·0 at the first end;
  other runs leave the ends); rStats.js leaves the ends." / (日) 「3 値の smooth(kind "3") で R の Tukey の端の規則がベクトルの外を読む (54 = 3·18 − 2·0)」。

### 未解明
- **UNRESOLVED-smooth-1**: 周期の supsmu (periodic) が 2〜5 点や 1e±300 で R と違う (最大 10 倍、6 件、調べていない)。
- **UNRESOLVED-smooth-2**: n = 10000 で x が小数 2 桁 (同順位が多い) の lowess が相対 5.5e-5 違う (調べていない。delta = 0.01 × 範囲の補間と同順位の扱いか)。

### exempt に入れたもの
なし。

### 網羅の数 (smoothing)
関数 23 → 13、キー 91 → 51、値 59 → 28、2 個の組 21274 → 11040/21517、3 個の組 4260 → 2247/4268。残る関数は ppr・pprPredict と splines の 11 関数
(bs・ns・predictBasis・splineDesign・interpSpline・periodicSpline・polySpline・predictSpline・backSpline・splineKnots・splineOrder)。predict.smooth.spline は 8 件だけ
(smooth.spline の多くの行が R のエラー: control.spar の maxit ≤ 0 が 153 件)。deriv の区分の網羅は残る。

### TSDoc の要る所
supsmu、ksmooth (nPoints)、loessSmooth、loess (式の欠測と重み、1 観測、iterations)、smoothSpline (dfOffset・penalty・controlSpar.maxit)。

---

## 時系列 (`/timeseries`) — 未着手
時間切れ。出発点: 関数 94 (未照合 87)、キー 400 (382)、値 146 (129)、2 個の組 84491 (82339)。

---

## 全体のまとめ
- **変更したファイル** (コミット用)
  - 変更: `briefs/check-1.35.1/factors/{causal,plot,smoothing}.json`、`briefs/check-1.35.1/fn-map.json` (末尾に summary.weightit・get.w・sim_slopes・smooth.stats の 4 件)、
    `src/causal/balance.ts`、`src/causal/weightit.ts`、`src/plot/emmeans.ts`、`src/smoothing/ksmooth.ts`、`src/smoothing/loess.ts`、`src/smoothing/smoothSpline.ts`、
    `src/timeseries/stl.ts` (supsmu)、`test/iptwEdge.test.ts` (trimWeights の警告の期待値を R の文言に)。
  - 新規: `briefs/check-1.35.1/arrays/fuzz1351-{causal-fns,plot-emmip,smoothing-fns,smoothing-models}.json`、`experiments/fuzz1351-{causal-fns,plot-emmip,smoothing-fns,smoothing-models}.{R,json}`、
    `oracle/_fuzz1351-{causal-fns,plot-emmip,smoothing-fns,smoothing-models}.R`、`test/fuzz1351-{causal-fns,plot-emmip,smoothing-fns,smoothing-models}.test.ts`、
    `test/check1351Fixes-p2c.test.ts`、`experiments/check1351-p2c-{causal-probe1,causal-fixes,mediate-bca1,mediate-bca2,plot-probe1,plot-probe2,smooth-probe1}.{R,txt/json}`、
    `experiments/check1351-p2c-log.md`、この報告。
  - coverage.json・todo.json は書いていない (数えるたびに元に戻し、`git diff --quiet` で確認)。書いた要因の表は fuzz-coverage の --write-factors と同じ書式。
- **試験**: FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-causal-fns・-plot-emmip・-smoothing-fns・-smoothing-models、check1351Fixes-p2c、unknownOptions、rExperimentCheck が通る。
  変更した関数を使う既存の試験 22 本 (balance・weightit・iptwEdge・causalEdge・degenerate134b-causal・emmeans123・smooth130*・degenerate134c-smooth など 284 件)、
  supsmu を内部で使う 7 本 (tsclean・tsoutliers・findfrequency・ppr、202 件)、fuzz135-realdata・-descdist・-models・-emmixed が通る。tsc で自分のファイルにエラーなし。
- **統合のときにしてほしいこと**: `oracle/fuzz1351.R` の pk に Matching・cobalt・WeightIt・tableone・interactions・mediation・sandwich・emmeans・lme4・ordinal を足して
  `FUZZ1351_ONLY='^fuzz1351-(causal|plot|smoothing)-'` で fixture を作る (causal の実験は約 30 分)。`--write-todo` を流し直す。plot は fixture に plot.json が既にあれば同じ分野の
  ファイルに入る (emmPlotData の P1 の実験は emmeans 分野)。
- **残り**: 時系列の全部、平滑化の ppr と splines、plot の未解明 49 件 (clm 41・退化 8) と NEW-plot-6 (covKeep の入れ子の自動検出) の判断、smoothing の未解明 2 つ、
  causal・plot・smoothing の組の残り (optionsCombined との組、get.w の軸など)、差異 DB と CHANGELOG と訳 (案は上)。
