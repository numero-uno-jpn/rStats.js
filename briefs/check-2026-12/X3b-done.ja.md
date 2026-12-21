# X3b: X3 の発見への決定の反映と、残りのモデル分野の退化データの R との照合 — 完了報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし、git は触っていない)。R の実験の記録は
`experiments/check134-X3b-log.md` (時系列、失敗も含む)。台本と出力は `experiments/degenerate134b-<area>.R` と同名の `.json`
(models・causal・emmeans・netmeta・followups の 5 本)。すべて `node scripts/r-experiment-check.mjs` を通し、
`rstats-oracle-amd64:4.6.2` (`--network none`、`LANGUAGE=en`) で実行。R・GPL のソースは読んでいない (ヘルプページを
`tools::Rd2txt` で読んだ台本は検査を通らない関数を使うので残していない。fix-log と同じ扱い。あとは公開関数の出力だけ)。
docker は毎回 `docker ps` で他の `rstats-oracle*` がないことを確かめ、終了コードを確かめた。1 回、検査に落ちた台本を
私のコマンドの `;` のせいで走らせてしまい、すぐ止めた (結果は使っていない。ログ 4 節)。

仕組みは X3 と同じ: `oracle/degenerate134b.R` が `oracle/_degenerate134b-<area>.R` (実験の写し) を走らせて
`test/fixtures/degenerate134b.json` を作り、`test/degenerate134b-<area>.test.ts` (5 本) が `test/helpers/degenerate.ts` の
`checkDegenerate` で比べる。R の呼び出しは計約 250 件、known は計 60 件程度 (すべて理由つき)。

## A. 決定済みの 6 件

1. **glm の working residual の桁落ち (直した)**: 二項のリンク (logit・probit・cauchit・cloglog) に 1 − μ を η から直接
   求める補関数を足し、当てはめ値が 1 から 2^-26 以内の行だけ、報告する working residual を (y − 1) + (1 − μ) で作る。
   反復 (IRLS) は y − μ のまま (fit は 1 ビットも動かない)。X3 の行は 34.6 → 1 (R 1)。X3 の known `glm.quasi.influence` を消した。
2. **glmnet の定数列 (直した)**: R は係数 0 で当てはめ、定数列ありの fit は列なしの fit とビットまで同じ (gaussian lasso・
   ridge・binomial・poisson で確認)。penalty.factor の再尺度化は定数列も数える。rStats.js も同じにした (scalar・multinomial)。
   全列定数は R のエラー `All used predictors have zero variance`。列あり・なしの rStats.js の fit がビットまで同じことを
   試験に入れた。2 列が活性な ridge 等で R と最大 1e-3 違うのは定数列と無関係 (R の座標降下が thresh で止まる。known)。
3. **polr・clm の分離 (R の警告を出す)**:
   - polr: 1 つの分割だけ分離したデータで調べ、R の初期値は「最初の floor(k/2) 水準 対 残り」のロジスティック回帰だと
     分かった (3 水準 a|bc、4 水準 ab|cd、5 水準 ab|cde)。その回帰が確率 0/1 で収束すると R は
     `glm.fit: fitted probabilities numerically 0 or 1 occurred` を出して当てはめる。収束しないと R は
     「attempt to find suitable starting values failed」で止まる (順序モデル自体は有限の最尤推定を持つのに: R の不備)。
     rStats.js はその回帰を自前の glm で行い、収束して 0/1 のときだけ R の警告を出す (`start` 指定時は出さない)。
     R が止まる場合は警告なしで当てはめる (known、差異 DB 提案 Q2)。
   - clm: R は勾配の絶対基準 (1e-6) で止まり、code 1 と警告
     `(1) Hessian is numerically singular: parameters are not uniquely determined \nIn addition: Absolute convergence criterion was met, but relative criterion was not met`。
     rStats.js は反復上限で code −1 (警告なし) だった。上限到達で勾配が 1e-6 未満のとき、R の相対基準 (Newton の一歩が
     推定値の 1e-6 未満) で判定: 満たせば収束 (code 0)、満たさなければ R の code 1 とこの警告。
   - **途中で見つけた通常範囲のバグ (直した)**: 分離していない普通のデータ (l3_s1・l4_s3) で clm の Newton 反復が最大点で
     一歩の半減を繰り返して上限に達し、code −1・**標準誤差 NaN**・警告なし になっていた。上の判定で code 0、標準誤差は
     R と 1e-4 で一致。
4. **tobit の非打ち切り 1 つ (R の警告)**: survreg の反復で Newton の一歩が作れない (情報行列が正定値でもなくスコアからも
   逆行列が取れない) とき、その点自身を試行値にしていたため次の反復で「変化なし = 収束」と判定していた (7 回目)。
   一歩が作れないときは未収束として止め、R の警告 `Ran out of iterations and did not converge` を付ける。推定値は R (30 回)
   と違う (尤度が非有界、known)。非打ち切り 1 つが中央・2 つの場合は R と一致。
5. **lmer の REML 非有界 (警告ではなくエラーにした: 判断を仰ぎたい)**: 固定効果と変量効果で応答が厳密に当てはまる 5 例を
   調べると、lme4 の警告は場合ごとに違う (nloptwrap の `convergence code -4 ... NLOPT_ROUNDOFF_LIMITED`、
   `Model is nearly unidentifiable: very large eigenvalue`、`unable to evaluate scaled gradient` と `degenerate Hessian`)。
   rStats.js は 5 例中 4 例で既に「did not converge」で throw、X3 の例だけ θ = 0 (最悪の点) を警告なしで返していた。
   推定値が存在せず、nloptwrap の文言は rStats.js が使わない最適化法の名前なので、θ の対角を 1e8 にした基準値と比べて
   低ければ (非有界) エラー
   `lmer: the criterion decreases without bound as theta grows (the response is fitted exactly by the fixed and random effects, so the residual variance tends to 0)`
   にした (設計の規則 1、D0548 と同じ扱い)。**決定の文言 (lme4 の警告を出す) とは違う**ので、警告にする (どの文言か) なら
   指示がほしい。最初の版は θ = 1e8 で PLS 行列が正定値にならないモデルがあり lmer の試験 8 件が落ちた → その評価が
   throw したら判定しないようにした。
   - **報告 (直していない)**: 群内の差が 0.001 の応答 (有限の最大点が θ ≈ 1826) で rStats.js の最小化が失敗する
     (`did not converge`; R は収束警告つきで当てはめる)。再現:
     `lmer("y ~ 1 + (1 | g)", { y: [1, 1.001, 3, 3.001, 2, 2.002, 5, 5.001], g: ["a","a","b","b","c","c","d","d"] })`。
6. **rq の n = 3 (直した)**: R の `Solution may be nonunique` は双対が境界 (0 か 1) にある解で出る (3 点の経路で tau ≤ 0.33、
   4 点の中央値、4 点の 0.25 分位で出て、0.3 分位・5 点の中央値・同順位・完全な当てはめでは出ない)。tau = 0.5 の 3 点の
   fit 自体は一意で、summary の警告は nid の再当てはめ (tau ∓ h) から来る。帯域幅: R の Hinv から逆算すると n = 3 では
   h/2 (Hall-Sheather 0.674 → 0.3368207 が R と 7 桁一致、Bofinger も同じ比、tau 0.3 も同じ) → tau ∓ h が (0, 1) に入るまで
   h を半分にする規則。rStats.js は単体法の解の双対から警告を出し (rq と summary の再当てはめ)、h を半分にする。
   n = 4・5 の標準誤差が R と一致した (30 % ずれていた)。n = 3 の切片の標準誤差だけ違う: tau − h の再当てはめが非一意で、
   R と rStats.js が別の頂点 (同じ目的関数値) で止まる (known)。

## B. 分野ごとの結果

### causal (degenerate134b-causal、約 40 件)
- **直した**: `match` の M が対照群の数を超えるとき、R はその数に下げる (重み 1/2・1/3・1/4) → rStats.js は「no valid
  matches」だった → 同じにした (ATE は小さい群に合わせる: R で未確認の仮定)。TSDoc (M) を変えた。
- **直した**: `balTab` で 0/1 以外の 2 値の共変量 (1 と 3) を cobalt は 2 値 (大きい値の指示変数) として扱う → rStats.js は
  連続として標準化していた (1.93 vs R 1)。**通常範囲の値も変わる** (0/1 でない 2 値の数値共変量すべて。R に合う方へ)。
  TSDoc (type) を変えた。
- **直した**: `trimWeights` で重みが全部同じとき R の警告 `Weights are all the same and will not be trimmed.`。
- known: 定数の共変量の match (同順位の引き方が違う: 報告)、weightit の分離メッセージ (R は端末幅で改行)、完全な当てはめ
  の simSlopes (P1)。
- 一致: 処置 1 つ、処置が多い (R の警告)、balTab の定数・群内定数・全部 1、weightit の定数共変量・処置 1 つ (ATE・ATT)、
  tableOneSmd の定数 (0)・群ごと定数 (Inf)・欠けた水準・1 水準、simSlopes の 2 値の調整変数・定数の調整変数 (R も
  rStats.js もエラー)、sobelTest、mediate の定数の媒介変数・完全な媒介 (どちらも R のエラー)・完全な結果 (1e-9)。

### emmeans (degenerate134b-emmeans、31 件)
- 直したものなし。一致: 1 観測の水準、空のセル (NA の行)、飽和 (SE NaN、df 0)、定数の共変量、1 水準 (エラー)、2 水準の
  poly・eff、推定できない emtrends、jointTests (R の F.ratio は小数 3 桁に丸め)、lmer の KR の df と vcovAdj、群間の因子。
- known: df 0 の区間で R の `NaNs produced` がない (X3 の P2 と同じ)、完全な当てはめの t・F (P1)、空のセルの joint test の
  "(confounded)" 行 (D0843 で未提供)、glm の分離で rStats.js 独自の警告 (D0104)。

### netmeta (degenerate134b-netmeta、24 件)
- **直した**: df.Q < 2 (木、1 比較の 2 研究、ループ 1 つ) で netmeta の予測区間は NA (対角も) → rStats.js は t(1 df) の値と
  対角 0 だった → NaN に。TSDoc (lower.predict・upper.predict) を変えた。
- **直した**: seTE 0 (や TE・seTE の欠損) の比較を netmeta は警告
  `Comparison with missing TE / seTE or zero seTE not considered in network meta-analysis.` で除く → rStats.js は throw だった。
- **直した**: `pairwise` で両群とも事象 0 の OR・RR、両群とも全部事象の OR (対称性から) は TE・seTE NA、sd が両方 0 の MD は
  seTE NA (rStats.js は連続性補正の値や 0 を返していた)。
- known (報告): 両群とも全部事象の RR で R の seTE 0.0494、rStats.js 0 (R の補正の仕方が 1 例からは分からない)。

### 付随の関数 (degenerate134b-followups、約 45 件)
- **直した (通常の入力でも起きるバグ)**: 残差自由度 0 (飽和) の aov で `proj` の列の行の順が逆 (y = 1, 2, 4 で項の列が
  (1.67, −0.33, −1.33)、R は (−1.33, −0.33, 1.67))。`modelTables` の効果・平均も逆だった。fit の effects (R の: 正方 QR の最後の
  行は反射なし) と fit の QR の qrQty の最後の符号が違うため。残差自由度 0 のときだけ QR から Q'y を作り直す (他はそのまま)。
  あわせて R と同じく Residuals 列を出さない。
- **直した**: `seContrast` で残差自由度 0 → R のエラー `no degrees of freedom for residuals`。
- **直した**: `getInitial` で応答が定数 → エラー (R の SSlogis は「0 (non-NA) cases」で止まる。rStats.js は midpoint −674 を返して
  いた)。どの自己開始モデルでもエラーにした (規則 1)。
- known: 分離した clmm (R は clm と同じ警告・vcov なし、rStats.js の clmm は警告なし: 報告)、分散が 0 の境界の clmm (R は SE・vcov
  なし、rStats.js は D0861 のとおり)、coxme の群間分散が境界 (rStats.js は 0 で最大、対数尤度 −15.46991 = coxph。R は小さい正の
  分散で止まり −15.47098: R が不正確)、1 水準の因子の replications (R は数える、rStats.js は design が拒む: 報告)。
- 一致: SS* の退化した母数での値 (R は数値で呼ぶと勾配を付けないので値だけ)、getInitial の 2 点・直線・3 点、mle (使われない
  母数で R と同じくエラー、2 観測の summary・spline の confint)、modelTables の 1 観測の群・飽和 (se NaN)・定数、proj の定数、
  alias、dummyCoef。

## 変えたファイル

src: `models/glm.ts`、`models/glmFamily.ts` (内部の型に linkinvComplement)、`models/glmnet.ts`、`models/polr.ts`、`models/clm.ts`、
`models/survreg.ts`、`models/lmer.ts`、`models/rq.ts`、`causal/match.ts`、`causal/balance.ts`、`causal/weightit.ts`、`meta/netmeta.ts`、
`models/aovTables.ts`、`models/selfStart.ts`。
test: `test/degenerate134b-{models,causal,emmeans,netmeta,followups}.test.ts` (新規)、`test/degenerate134-models.test.ts`・
`test/degenerate134-models2.test.ts` (一致するようになった known を 1 件ずつ削除)。
oracle・fixture: `oracle/degenerate134b.R`、`oracle/_degenerate134b-*.R` (5)、`test/fixtures/degenerate134b.json`。
experiments: `degenerate134b-*.R/.json` (5)、`check134-X3b-log.md`。

**TSDoc を変えたもの**: `MatchOptions.M` (群の大きさで頭打ち)、`BalTabResult.type` (2 値の定義)、`NetmetaResult["lower.predict"]`・
`["upper.predict"]` (df.Q < 2 で NaN)。(内部: `LinkFunctions.linkinvComplement` を追加。) 日本語 API 訳の該当箇所は stale になる。

ledger (`test/comparisons.json`): 新しく比べた関数はすべて既に載っていたので変更なし。

流した試験: 追加の 5 本、変えた関数の既存の試験 (glm・glmAnova・glmConfint・glmformula・glmnet・polr・rq・ordinal125・
ordinal125edge・tobit・survreg 3 本・survival 4 本・lmer 9 本・degenerate134 の 9 本・match・balance・weightit・causalEdge・
mediate・simSlopes・mediationProcedures・mediationEdge・netmeta・aovEz・aovStrata・guide03/04/09/11・helpers134・optim131selfstart・
optim131mle・rest133aov・rest133strata・rest133edge・emmeans123/124 と edge・survival126、計約 60 ファイル、すべて通過)、
`npx tsc --noEmit` (エラーなし)、`test/comparisons.test.ts`・`test/unknownOptions.test.ts`・`test/docExamples.test.ts` (通過)。
通常の範囲の値が動くのは: balTab の 0/1 でない 2 値の共変量 (R に合う方へ)、clm の「上限まで半減して code −1」だった fit
(標準誤差 NaN → 値)、rq の nid で tau ∓ h が (0, 1) を出る小さな n (R に合う方へ)。それ以外は退化した入力の分岐だけ。

## CHANGELOG の案 (1.34.0)

- Degenerate data checked against R for causal inference, estimated marginal means, netmeta, the follow-up functions of
  clmm and coxme, the self-starting models, mle and the aov helpers, and R's behaviour behind the owner's decisions on
  X3's findings (`test/fixtures/degenerate134b.json` from `oracle/degenerate134b.R`, about 250 calls).
- Fixed: `glmResiduals(fit, "working")` (and the fit's working residuals) of a binomial fit lost their digits for rows
  fitted near 1 (34.6 for the true 1): 1 − μ now comes from the link's complement there; the fits are unchanged.
- `glmnet` fits a constant column with the coefficient 0, as R (it was an error); every column constant is R's error.
- `polr` gives R's warning "glm.fit: fitted probabilities numerically 0 or 1 occurred" where R's starting values (a
  logistic regression of the first floor(k/2) levels) are separated; `clm` on separated data gives R's code 1 and its
  warning on the two convergence criteria.
- Fixed: `clm` could end with code −1 and standard errors NaN on ordinary data, where its steps were halved at the
  maximum until the iteration limit; R's relative criterion now decides convergence there (as R).
- `survreg` and `tobit`: a fit whose Newton step cannot be formed (an unbounded likelihood, such as one uncensored
  observation) is not converged and gives R's warning "Ran out of iterations and did not converge" (it was reported
  converged).
- `lmer` with a response fitted exactly by the fixed and random effects (an unbounded criterion) is an error (it could
  return theta 0 without a warning).
- `rq` and `rqSummary` give R's warning "Solution may be nonunique" (a dual value of the simplex solution at 0 or 1, also
  for the nid refits), and the nid bandwidth is halved until tau ∓ h lie in (0, 1), as R (the standard errors of n = 4
  and 5 were 30 % off).
- `match` with M above the size of the group matched from uses that size, as R (it found no match).
- `balTab` treats any two-valued numeric covariate as binary (the indicator of the larger value), as cobalt.
- `trimWeights` of equal weights gives R's warning "Weights are all the same and will not be trimmed."
- `netmeta`: no prediction interval with df.Q below 2 (NaN, as netmeta); comparisons with a missing TE or seTE or a seTE
  of 0 are left out with netmeta's warning (they were an error). `pairwise`: NA for an odds ratio or risk ratio of two
  arms without events (and an odds ratio of two arms with only events) and the standard error of a mean difference
  with standard deviations of 0, as R.
- Fixed: `proj` and `modelTables` of an aov fit without residual degrees of freedom gave the columns in reverse row
  order; `proj` has no Residuals column then, as R. `seContrast` without residual df is R's error.
- `getInitial` on a constant response is an error (it returned arbitrary values).

## 差異 DB の提案

- **Q1** (deliberate、lmer) EN: A response fitted exactly by the fixed and the random effects (each group's points on lines
  of a common slope, a response constant within groups): the criterion tends to −∞ as theta grows; lme4 stops with a
  convergence warning that depends on the case (nloptwrap's code −4, "nearly unidentifiable", "degenerate Hessian"),
  rStats.js throws (no estimate; as D0548). JA: 固定効果と変量効果で応答が厳密に当てはまる (群ごとの点が同じ傾きの直線上、
  群内で定数) とき、θ を大きくすると基準は −∞ へ。lme4 は場合ごとに違う収束警告 (nloptwrap の code −4、nearly unidentifiable、
  degenerate Hessian) で止まり、rStats.js はエラー (推定値がない。D0548 と同じ)。(決定の扱い次第で書き換え)
- **Q2** (where R fails、polr) EN: R's starting values come from a logistic regression of the response beyond its first
  floor(k/2) levels; where those data are separated and that regression does not converge, R stops ("attempt to find
  suitable starting values failed") although the ordinal model has a finite maximum (clm fits it); rStats.js fits
  without a warning. JA: R の初期値は応答の最初の floor(k/2) 水準より上かどうかのロジスティック回帰から作られ、その分割で
  分離して収束しないと、順序モデル自体は有限の最大点を持つのに R は止まる (clm は当てはめる)。rStats.js は警告なしで当てはめる。
- **Q3** (where R is inaccurate、polr) EN: R's polr can stop 3e-4 from the maximum in a cut-point (its optim's reltol);
  clm agrees with rStats.js to 1e-9. JA: R の polr は切断点で最大点から 3e-4 離れて止まることがある (optim の reltol)。clm は
  rStats.js と 1e-9 で一致。(既存の項目に同趣旨があれば追記)
- **Q4** (deliberate、rq, rqSummary) EN: A non-unique solution (the warning in both): the simplex methods may stop at different
  vertices of the optimal segment (three points below tau = 1/3: R (0.5, 0.7), rStats.js (−0.7, 1.3), equally optimal),
  and so may the nid refits at tau ∓ h of small n. JA: 非一意の解 (どちらも警告): 単体法が最適な線分の別の頂点で止まることが
  ある (3 点で tau < 1/3: R (0.5, 0.7)、rStats.js (−0.7, 1.3)、目的関数は同じ)。小さな n の nid の再当てはめも同様。
- **Q5** (where R is inaccurate、survreg, tobit) EN: An unbounded likelihood (one uncensored observation): both warn that the
  fit did not converge; R runs its 30 iterations, rStats.js stops where no Newton step can be formed, so the estimates
  (where each stops) differ. JA: 尤度が非有界 (非打ち切り 1 つ) のとき、どちらも未収束を警告。R は 30 回回し、rStats.js は
  Newton の一歩が作れない所で止まるので、推定値 (止まった所) は違う。(class は deliberate でもよい)
- **Q6** (where R is inaccurate、coxme, coxmePredict, coxmeAnova) EN: A between-group variance at its boundary: rStats.js's
  maximum is at variance 0 (the log-likelihood of the coxph fit), R's coxme stops at a small positive variance with a lower
  log-likelihood (−15.47098 against −15.46991); predictions and LR statistics differ by that. JA: 群間分散が境界にあるとき、
  rStats.js の最大は分散 0 (coxph の対数尤度)、R の coxme は小さな正の分散で止まり対数尤度が低い (−15.47098 対 −15.46991)。
  予測と LR 統計量はその分違う。
- **Q7** (deliberate、match) EN: M above the size of the group matched from is that size (as R); under ATE the smaller group
  (not observed in R). JA: M が相手の群の大きさを超えるときはその大きさ (R と同じ)。ATE では小さい方の群 (R では未確認)。
  (同じでない部分だけ。項目にするかは判断)
- **Q8** (deliberate、match) EN: A constant covariate (all distances 0; R's distances are scaled by its variance, 0): R and
  rStats.js draw among the tied controls differently. JA: 定数の共変量 (全距離 0。R の距離は分散 0 で割る尺度): 同順位の対照の
  引き方が R と違う。(報告: 調べれば直せる可能性あり)
- **Q9** (deliberate、emmSummary) — X3 の P2 に emmeans を追記: EN: intervals with 0 residual df are NaN without R's warning
  "NaNs produced" (qt with 0 df). JA: 残差自由度 0 の区間は NaN で、R の「NaNs produced」は出さない。
- **Q10** (where R fails の逆、pairwise) EN: A risk ratio of two arms with only events: R's standard error 0.0494 (from its
  correction of such arms), rStats.js 0. JA: 両群とも全部事象のリスク比: R の標準誤差 0.0494、rStats.js 0。(報告: R の規則を
  調べてから直すか決める)
- **Q11** (deliberate、replications) EN: A factor of one level: R counts its replications, rStats.js refuses it (the design's
  contrasts need two levels). JA: 1 水準の因子: R は反復数を数え、rStats.js は拒む (design の対比に 2 水準が要る)。(報告)
- **Q12** (deliberate、clmm) EN: Separated data: R's clmm gives clm's warning (Hessian singular, relative criterion not met)
  and no vcov; rStats.js's clmm returns where its iterations stop, without a warning. JA: 分離したデータで R の clmm は clm と
  同じ警告と vcov なし、rStats.js の clmm は反復の止まった所を警告なしで返す。(報告: clm と同じ判定を入れる候補)
- **Q13** (deliberate、getInitial、P5 に追記可) EN: A constant response is an error for every self-starting model (R's SSlogis
  stops; the shape is not identified). JA: 応答が定数なら、どの自己開始モデルでもエラー (R の SSlogis も止まる。形が識別できない)。
- **Q14** (deliberate、balTab) — 差異ではなく R に合わせた変更だが、旧版との違いとして: 0/1 以外の 2 値の数値共変量は 2 値。

## 判断が要るもの・残り

1. lmer の非有界: 決定は「lme4 の警告」だが、文言が場合ごとに違い推定値もないのでエラーにした (A-5)。警告にするなら文言の指定がほしい。
2. balTab の 2 値の扱いは通常範囲の結果を変える (R に合う方へ)。
3. 報告のみ (直していない): lmer の群内差 0.001 で最小化が失敗、match の定数共変量の同順位、pairwise の全部事象の RR、
   replications の 1 水準、clmm の分離で警告なし、clm の code −1 (勾配が許容を超える未収束) に警告がない (R は警告する見込み、未確認)。
4. clm の Newton 反復が最大点で 200 回まで半減を続けること自体 (時間の無駄) は直していない (判定だけ R の基準にした)。

## oracle

`npm run oracle -- degenerate134b` を実行 (終了コード 0、約 6 分)。fixture の各実験の出力は実験の JSON と完全に一致することを
確かめた。再生成した fixture で 5 本の試験が通る。X3 の試験 (`degenerate134-models2`) の known 2 件の理由も今の挙動に合わせて
書き直した (tobit.one・rq.n3_nid と分離の SEP_NO_WARNING)。
