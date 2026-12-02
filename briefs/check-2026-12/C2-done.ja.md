# 1.34.0 組 C2 (S2 の続き: 結果の warnings とハンドラ) の報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし)。組 C (`C-done.ja.md`) の残り (2.6 の一覧と、ハンドラに渡していない
疑いの関数) を片付けた。R の実験の記録は `experiments/check134-C2-log.md` (時系列、失敗も含む。C の記録は触っていない)、台本と
出力は `experiments/check134-C2-{causal,causal2,glmnet,glmnet2,misc,misc2,misc3,roc,roc2,rma}.R` と同名の `.json`
(misc は confint が標準出力に印字した `Profiling...` を `check134-C2-misc.txt` に分けた)。R・GPL のソースは読んでいない (ヘルプと
公開関数の出力だけ)。すべて `node scripts/r-experiment-check.mjs` を通し、`rstats-oracle-amd64:4.6.2` で 1 つずつ実行 (終了コード
0 と出力の完全さを確認。OOM なし)。描画する関数 (plotAUCcurve、johnson_neyman など) は `pdf(NULL)` の下で実行し、`Rplots.pdf` は
作っていない (作業ツリー直下の `Rplots.pdf` は 05:54 の C のもの)。

## 1. R の警告を出すようにしたもの (条件を R の実験で確かめた)

| 関数 | 警告 (R の文言) | 条件 | 実験 |
|---|---|---|---|
| `match` | `replace==FALSE, but there are more (weighted) treated obs than control obs.  Some treated obs will not be matched.  You may want to estimate ATC instead.` | ATT・ATE で処置群が対照群より多い (人数で判定、M は無関係) | causal・causal2 |
| `match` | `replace==FALSE, but there are more (weighted) control obs than treated obs.  Some control obs will not be matched.  You may want to estimate ATT instead.` | ATE で対照群が多い | 同上 |
| `match` | `replace==FALSE, but there are more (weighted) control obs than treated obs.  Some obs will be dropped.  You may want to estimate ATC instead` (R の文言どおり末尾の句点なし) | ATC で対照群が多い | 同上 |
| `match` | 上の警告のあとに既存の `'Match' object contains no valid matches ...` (R と同じ順) | caliper で対が 0 | causal2 |
| `glmnet` | `one multinomial or binomial class has fewer than 8  observations; dangerous ground` (空白 2 つ) | binomial (0/1 の応答) か multinomial で、どれかの類が 8 未満 (重みでなく件数) | glmnet |
| `cvGlmnet` | 全体の fit と各 fold の fit の上の警告 (1 回ずつ)、`Too few (< 10) observations per fold for type.measure='auc' in cv.lognet; changed to type.measure='deviance'. Alternatively, use smaller value for nfolds` | AUC で 1 fold あたり平均 10 未満 (n / fold 数 < 10)。**rStats.js 独自の文言 `AUC requires at least ten ...` を R の文言・条件に置き換えた** | glmnet・glmnet2 |
| `cvGlmnet` | `Option grouped=FALSE enforced in cv.glmnet, since < 3 observations per fold` (そして grouped を false に。R と同じ) | 1 fold あたり平均 3 未満 | glmnet |
| `uniroot` | `_NOT_ converged in N iterations` (N = 1 なら `iteration`) | Brent 法が maxiter 回を使い切った。N は Brent の回数 (区間の拡張の回数は数えない、R と同じ)。root・iter・estim.prec も R と一致 | misc・misc2・misc3 |
| `mleSummary`・`mleConfint` | `NaNs produced` (fit の警告に続けて) | 分散 (vcov の対角) が負。R の confint はこのあと停止するが、rStats.js は限界 NaN を返す | misc |
| `mleProfile` | `NaNs produced` (結果が配列なのでハンドラだけ) | 同上 | misc |
| `rqAnova` | `n non-positive fis` (summary.rq と同じ共分散の警告) | nid の共分散で正でない fi | misc・misc2 |
| `seSpPPVNPV` | `no non-missing arguments to max; returning -Inf`、`NAs introduced by coercion to integer range` | `iid: true` で、時点が 1 つ (R は 0 を足す) か、症例のない時点がある | roc・roc2 (と tdroc119-edge) |
| `simSlopes`・`johnsonNeyman`・`moderatedMediation`・`mediate` | sandwich の HC3 の警告 (hat 値が 1 に近い) | `robust: "HC3"` / `robustSE` のとき (R の関数も vcovHC を呼ぶ)。mediate はこれまでハンドラに "vcovHC" の名前で渡すだけで結果に入れていなかった | (sandwich の既存の文言) |
| `moderatedMediation` (`method: "mediate"`) | 2 回の mediate の警告 | 中の mediate は `unreported` に | — |
| `sammon`・`isoMDS` | 初期配置の cmdscale の警告 (`only k of the first ... eigenvalues are > 0`) | 初期配置を与えないとき (R も cmdscale を呼ぶ)。**これまで `[]`** | (cmdscale の既存の文言) |
| `regtest` (model "rma") | 中の rma の警告を先に | 中の rma は `unreported` に | — |
| `geeAnova` | 逐次表の小さいモデルの再当てはめの警告 | これまで `[]` 固定 | — |
| `coxmeAnova` (fit 1 つ) | 小さいモデルの再当てはめの警告 | — | — |
| `kenwardRoger` | fit の警告、ML fit なら REML 再当てはめの警告 | — | — |

## 2. `warnings` を足したもの (R は自分の警告を出さなかった: fit の警告を保持、なければ `[]`)

fit を受け取るものは「その fit の警告」を保持し、自分が足した分だけハンドラへ (C と同じ形、`reported(name, result, fit)`)。

- causal: `balTab` (match / weightit の警告)、`weightSummary`、`simSlopes`、`johnsonNeyman`、`sobelTest`、`mediationMonteCarlo`、
  `moderatedMediation` (モデルの警告)。R: bal.tab・summary(weightit)・sim_slopes・johnson_neyman は退化した入力でも警告なし (causal)。
  sobelTest などは R の関数ではない (ReactiveStat の手順) のでモデルの警告だけ。
- emmeans 一式: `EmmGrid.warnings` (`refGrid`・`emmeans`・`emtrends`・`contrast`・`pairs`・`regrid` は fit の警告を引き継ぐ)、
  `EmmSummary.warnings` (`emmSummary`・`emmConfint`・`emmTest`・`jointTests`)、`EmmprepObject.warnings` (rma の警告)、
  `KenwardRoger.warnings`。R: emmeans123/124 の 13 本の実験 (全呼び出しの警告を記録済み) で警告は `Negative variance estimate
  obtained!` (共変量 × 1e300、rStats.js の SE は有限で条件が同じでない) だけ。新しい台本は作らなかった (記録の 9 節)。注意は message
  なので従来どおり `notes`/`messages`。
- timeROC 系: `timeROC` (`[]`)、`timeROCConfint`・`timeROCCompare`・`timeROCAucCurve`・`timeROCAucDiff` (fit の警告)、`survivalROC`
  (`[]`)。R: tdroc119-edge と roc で警告なし。
- 生存・その他: `timepoints` (cuminc の警告)、`ssizeCT` (`[]`)、`coxmeAnova`、`btAbilities`、`qvcalc` (btAbilities の警告)、
  `anovaLoess` (fit の警告)、`qccOverdispersionTest` (`[]`)、`free1waySummary` (fit の警告)、`powerFree1wayTest` (`[]`)。R: misc で警告なし。
- meta: `confintRma`・`predictRma`・`predictRmaMv`・`profileRmaMv`・`confintRmaMv` (fit の警告; R: rma で警告なし)、`netsplit`・
  `decompDesign`・`netmeasures` (fit の警告; R: C の net で警告なし)。
- 時系列: `tsdiag` (fit の警告)、`specAr` (ar の警告)、`specPgram`/`spectrum` (`[]`)、予測の結果 `ForecastOutput` (`forecast`・
  `forecastStlm`)、`EtsForecast` (`forecastEts`)、`ForecastResult` (`forecastFromArima`)、`PredictArimaResult` (`predictArima`) は fit の
  警告。`forecast` に系列を渡したときは中の ets / stlm の警告を `forecast` の名前で渡す (中の stlm は `unreported` に)。R: misc と C の ts で警告なし。
- `lda` の `CV: true` の結果 (`LdaCVResult`) に全データの fit の警告 (R の lda も CV の前に共線性を警告する)。
- `UnirootResult.warnings` (上記)。

## 3. ハンドラの修正 (機械的な走査で見つけたもの)

TypeScript のコンパイラ API で src/entries の全 export を走査 (レポジトリの外のスクリプト)。結果に `warnings` があるのに `reported`/
`reportWarnings` に届かない関数と、中の公開関数を `unreported` で包まずに呼んで別の名前で渡してしまう関数を洗い出した。

- **自分の警告を渡していなかった**: `match`、`medpolish`、`cmdscale`、`dist`、`hclust`、`kmeans`、`lda` (CV も)、`bs`・`ns`・`predictBasis`、
  `modelTables`、`replications`、`grubbsTest`、`rqSummary`、`glmnet`、`cvGlmnet`、`free1way`。
- **別の名前で渡していた / 二重に渡していた**: `clogit` (coxph の名前)、`ppr` (smoothSpline の名前。R の ppr は smooth.spline を
  呼ばないので警告は捨てる)、`survfit` に coxph の fit (survfitCoxph の名前)、`survfit` の式の形 (Surv の枠の警告
  `Invalid status value, converted to NA` が渡されていなかった)、`survfitCoxph` に fit (与えた fit の警告をもう一度渡していた)、
  `pacf` (acf の名前)。
- **中の公開関数を `unreported` に**: mediate・simSlopes・johnsonNeyman・moderatedMediation (vcovHC・mediate)、confintLmer (lmer)、clmm・
  constrOptim・polr・mle・mleProfile (optim)、rmaGlmm (optim・glm・glmSummary・glmer・escalc)、rmaMh/rmaPeto (escalc)、btm (glm・
  glmSummary)、geeAnova (geeglm)、rmst2・cuminc・crr (survfit)、ciAuc・rocTest・powerRocTest (auc・varRoc・covRoc)、regtest (rma)、boxTest・
  tsdiag (acf・boxTest)、holtWinters (decompose)、sammon・isoMDS (cmdscale)、coxmeAnova (fitCoxme)、kenwardRoger (lmer) と emmeans の格子
  (kenwardRoger・glmSummary・polrVcov)、specAr (ar)、spectrum (specAr)、forecast (stlm)、timeROC の cox 重み (survfitCoxph)、
  profileRmaMv/confintRmaMv の再当てはめ (rmaMv)。`src/htest/power.ts`・`src/models/mle.ts` は公開の `uniroot` でなく本体
  `unirootCore` を使うように (uniroot が警告を持つようになったため)。
- 走査で「渡していない」と出たが、結果がいつも `[]` なので不要と判断したもの: tTest・binomTest・poissonTest・mcnemarTest・varTest・
  bartlettTest・kruskalTest など rankTests の各検定・onewayTest・shapiroTest・mantelhaenTest・brunnerMunzelTest・pairwiseTTest・TukeyHSD・
  mauchlyTest・powerTTest・powerAnovaTest・pwr の各関数・dunnTest・glhtDunnett・survdiff・leveneTest・propTrendTest・adTest など・kappa2・
  kappamFleiss・icc・factanal・survregPredict・clmPredict・clmVcov・clmmPredict・clmmVcov・asDist。
- 走査の残り (誤検出): tTOST/tsumTOST・step/stepAIC・rmaMh/rmaPeto・mixedPredict は名前を変数で渡しているだけ、zTest は同名の局所関数。

## 4. 残したもの・できないもの (理由)

- `integrate`・`optimize`: R は警告を出さなかった (NA/Inf の値、stop.on.error = FALSE、発散、丸め) ので `warnings` は足していない
  (指示どおり「R が警告するなら」)。
- `cohenES`: 定数表の参照で検定・モデルでない。R の pwr は実験に使えるパッケージの一覧にない。足していない。
- `netrank`: 結果が `Record<string, number>` (P スコア) で `warnings` を入れる場所がない。R は警告なし。
- `predictAr`・`predictHoltWinters`: stats の predict。`forecast` 経由の結果には fit の警告が入る。単体には足していない。
- `glmnet` の非収束 (`from glmnet C++ code (error code -k); Convergence for kth lambda value not reached ...; solutions for larger
  lambdas returned`): R は経路をそこで打ち切るが rStats.js は最後まで計算して `converged` に記録するので、条件が同じでない。出さない。
- `cvGlmnet` の AUC: 平均 10 以上でも 10 未満の fold や 1 類しかない fold があると、rStats.js は従来どおり deviance に替える
  (`name` で分かる)。R は AUC を計算し警告しない。試しに AUC を計算させたが R の値 (重み付きの集計) と合わず、経路の長さも違う
  (R 45・52 本、rStats.js 58・61 本) ので従来の扱いを残した (差異 DB の案 1)。独自の文言の警告はなくした。
- mle の profile/confint で R が出す「負の対数尤度関数そのものの `NaNs produced`」(dpois に負の平均) は、JavaScript の関数からは
  拾えない。R の confint の `collapsing to unique 'x' values` とその後のエラーも (rStats.js は NaN を返す) 出さない。
- `rqAnova`: n = 20・3 つの tau で rStats.js は `3 non-positive fis` と `2 non-positive fis`、R は `2 non-positive fis` のあと停止
  (backsolve の特異)。数え方の違いか R が途中で止まるためか未確認 (summary.rq も同じ)。ties のデータで R の rq は `Solution may be
  nonunique`、anova は `8 non-positive fis` だが rStats.js はどちらも出さない (rq の当てはめの違い。今回は触っていない)。
- rmaMv の profile/confint: meta127-mv2 では非構造 (UN) の当てはめで `The var-cov matrix appears to be not positive definite in cluster k.`
  が記録されていたが、今回の profile/confint では再現しなかった (出所が robust か vcalc かは未確認)。出さない。
- `rmaGlmm` の中の glm の警告: rmaGlmm の結果に入れていない (以前はハンドラに "glm" の名前で渡っていた。今は渡らない)。glmer と
  escalc の警告は従来どおり結果に入っている。
- `kenwardRoger` を emmeans が中で呼ぶとき (lmer の ML fit)、REML 再当てはめの警告は格子の `warnings` に入らない (KR の結果には入る)。
- `mediate` の結果は従来どおりモデルの警告を含めない (ほかの causal の関数は今回「モデルの警告を保持」にした)。揃えるかは要判断。

## 5. 変えた TSDoc (訳の stale の対象)

新しいフィールド (ほぼ定型文 + 出所の一文):
`MatchResult.warnings` (文を書き換え)、`BalTabResult`・`WeightSummaryResult`・`JohnsonNeymanResult`・`SimSlopesResult`・`SobelTestResult`・
`MediationMonteCarloResult`・`ModeratedMediationResult`、`GlmnetScalarResult`・`GlmnetMultinomialResult`・`CvGlmnetResult` (optional から
必須に、文を書き換え)、`UnirootResult`、`mleSummary`・`mleConfint` の戻り値、`RqWaldResult`、`LdaCVResult`、`TimeROCCommon` (timeROC の
2 つの結果)、`TimeROCConfintResult`・`TimeROCCompareResult`・`TimeROCAucCurveResult`・`TimeROCAucDiffResult`・`SurvivalROCResult`・
`SeSpPPVNPVResult`、`TimepointsResult`、`SSizeCTResult`、`CoxmeAnovaResult`、`BtAbilitiesResult`・`QvcalcResult`、`AnovaLoessResult`、
`QccOverdispersionTestResult`、`Free1waySummary`・`powerFree1wayTest` の戻り値、`confintRma`・`predictRma` の戻り値、`predictRmaMv` の戻り値・
`ProfileRmaMvResult`・`ConfintRmaMvResult`、`netsplit`・`netmeasures` の戻り値・`DecompDesignResult`、`EmmGrid`・`EmmSummary`・`EmmprepObject`・
`KenwardRoger`、`TsdiagResult`・`SpecArResult`・`SpecResult`、`ForecastOutput`・`EtsForecast`・`ForecastResult`・`PredictArimaResult`。
文を書き換えたもの: `GeeAnovaResult.warnings` (再当てはめの警告)。
関数本体の TSDoc は変えていない。

## 6. 差異 DB の案

1. `cvGlmnet` / AUC の fold (class: behaviour、function: cvGlmnet)
   - EN: "With type.measure "auc", cvGlmnet changes to the deviance when a fold has fewer than 10 observations or one
     class, also when the folds have 10 or more on average; cv.glmnet then keeps the AUC (it changes, with its warning,
     only when the mean is below 10)."
   - JA: 「typeMeasure "auc" で、fold の平均が 10 以上でも 10 未満の fold や 1 類だけの fold があると cvGlmnet は deviance に替える。
     cv.glmnet はそのとき AUC のまま (替えるのは平均が 10 未満のときだけで、警告を出す)」
2. `glmnet` / 収束しない lambda (class: behaviour、function: glmnet)
   - EN: "glmnet keeps the whole path and marks each lambda in `converged`; R's glmnet stops at a lambda that did not
     converge within maxit and warns."
   - JA: 「glmnet は経路を最後まで計算し、各 lambda の収束を `converged` に記録する。R は maxit で収束しなかった lambda で打ち切って警告する」
3. `seSpPPVNPV` / 1 時点 (class: behaviour、function: seSpPPVNPV) (既存の「R は 1 時点に 0 を足す」の項があればそこへ追記)
   - EN: "With iid and a single time, SeSpPPVNPV evaluates the time 0 too and warns there; rStats.js uses the time given
     and gives R's two warnings without the values at 0."
   - JA: 「iid で時点が 1 つのとき、R は時点 0 も評価してそこで警告する。rStats.js は与えた時点だけを使い、R の 2 つの警告を出す (0 の値はない)」
4. `mleConfint` / 負の分散 (class: behaviour、function: mleConfint)
   - EN: "With a negative variance, R's confint stops with an error after its warnings; mleConfint returns NaN limits with
     the warning."
   - JA: 「分散が負のとき、R の confint は警告のあとエラーで止まる。mleConfint は警告を付けて限界 NaN を返す」

(rq の ties の `Solution may be nonunique` と fis の数の違い、cvGlmnet の経路の長さの違いは、今回の範囲外の数値の違いとして報告のみ。)

## 7. CHANGELOG の案

- **Added:** `warnings` in the results that had none: the causal functions (`balTab`, `weightSummary`, `simSlopes`,
  `johnsonNeyman`, `sobelTest`, `mediationMonteCarlo`, `moderatedMediation`), emmeans (the grids of `refGrid`, `emmeans`,
  `emtrends`, `contrast`, `pairs`, `regrid`, the summaries of `emmSummary`, `emmConfint`, `emmTest`, `jointTests`,
  `emmprep`, `kenwardRoger`), the timeROC family (`timeROC`, `timeROCConfint`, `timeROCCompare`, `timeROCAucCurve`,
  `timeROCAucDiff`, `seSpPPVNPV`, `survivalROC`), `timepoints`, `ssizeCT`, `coxmeAnova`, `rqAnova`, `btAbilities`,
  `qvcalc`, `anovaLoess`, `qccOverdispersionTest`, `free1waySummary`, `powerFree1wayTest`, `mleSummary`, `mleConfint`,
  `uniroot`, the meta-analysis companions (`confintRma`, `predictRma`, `predictRmaMv`, `profileRmaMv`, `confintRmaMv`,
  `netsplit`, `decompDesign`, `netmeasures`), `tsdiag`, `specAr`, `spectrum`, the forecasts (`forecast`, `forecastStlm`,
  `forecastEts`, `forecastFromArima`, `predictArima`) and `lda` with `CV: true`. They keep the warnings of the fit given;
  R's own where R warns under the same condition: Match's warnings on the sizes of the groups with replace = FALSE,
  glmnet's on a class of fewer than 8 observations, cv.glmnet's on AUC with fewer than 10 observations per fold and on
  grouped with fewer than 3, uniroot's "_NOT_ converged in n iterations", "NaNs produced" for a negative variance in the
  mle summary and profile intervals, anova.rq's "non-positive fis", SeSpPPVNPV's iid warnings at a time without cases.
- **Changed:** `cvGlmnet`'s warning on AUC is R's text and condition (fewer than 10 observations per fold on average);
  with fewer than 3 per fold `grouped` is set to false with R's warning, as R; `sammon` and `isoMDS` give the warnings of
  the cmdscale of their starting configuration; `geeAnova` and `coxmeAnova` those of their refits; `regtest` those of its
  rma fit; `mediate`, `simSlopes`, `johnsonNeyman` and `moderatedMediation` those of the HC3 covariance.
- **Fixed:** `match`, `medpolish`, `cmdscale`, `dist`, `hclust`, `kmeans`, `lda`, `bs`, `ns`, `predictBasis`,
  `modelTables`, `replications`, `grubbsTest`, `rqSummary`, `glmnet`, `cvGlmnet` and `free1way` did not pass their
  warnings to `setWarningHandler`; `clogit`, `ppr`, `pacf` and `survfit` with a coxph fit passed them under the name of
  the function they call, `survfitCoxph` with a fit passed the fit's warnings again, `survfit` with a formula left out
  Surv's warning; many functions that call public functions inside (mediate, polr, mle, rmaGlmm, btm, rmst2, cuminc,
  rocTest, holtWinters, emmeans for lmer and polr fits, ...) passed those calls' warnings under the inner names.

## 8. 実行した試験

`npx tsc --noEmit` (エラー 0)、`npx --yes typedoc@0.28.20 --emit none` (警告 0、終了コード 0)、`node scripts/option-keys.mjs --dry-run`
(0 changed)。vitest (すべて通過): 新しい `test/resultWarnings134b.test.ts` (17)、`resultWarnings134`・`unknownOptions`・`docExamples`・
`rNames`・`warningHandler`・`htestWarnings` (計 860)、変えたモジュールの試験 117 ファイル 1717 件 (causal・glmnet・emmeans123/124・
ordinal125・lmer 系・glmer 系・mixed・coxme/survival126・timeROC/tdroc119・roc 系・meta/meta127/netmeta/metaAnalysis・gee・
bradleyterry・mle/optim131・numerics・power/pwr/sampleSize・qcc・free1way・loess/splines/tukey・ts132 系・arima/ets/forecast・stl・
multivariate (lda・kmeans・dist・hclust・cmdscale・sammon・isoMDS)・rq・competingRisks・clogit・grubbs・survival 系)。既存の試験の修正は
なし。
