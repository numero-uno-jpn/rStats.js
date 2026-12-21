# 1.34.0 組 C (src の API: S1・S2・S4) の報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし)。R の実験の記録は `experiments/check134-C-log.md` (時系列、失敗も含む)、
台本と出力は `experiments/check134-C-{meta,meta2,ts,ts2,mv,net}.R` と同名の `.json` (net は R が標準出力に印字する部分を
`check134-C-net.txt` に分けた)。R・GPL のソースは読んでいない (ヘルプと公開関数の出力だけ)。すべて
`node scripts/r-experiment-check.mjs` を通してから `rstats-oracle-amd64:4.6.2` で実行。

**後始末のお願い:** `check134-C-ts.R` の `cpgram()` が作業ツリーの直下に `Rplots.pdf` (未追跡) を作った。私の実験の副産物なので
消してよいが、未追跡ファイルの削除は確認が要る規則なので残してある。

## 1. 未知のオプション (S1)

- `geeSummary`・`rlmSummary`・`rlmVcov` に生成された検査 (`checkOptions(options, GEE_SUMMARY_KEYS / RLM_SUMMARY_KEYS /
  RLM_VCOV_KEYS, ...)`、キーは空) が入った。`geeSummary(fit, { foo: 1 })` は
  `RangeError: unknown option 'foo' for geeSummary (known: )` (文言は以前の `glmerSummary` と同じ形)。
- `scripts/option-keys.mjs`: (1) `Record<string, never>` (固定キーなし、索引の値が never) を「キーを取らない options」とする。
  (2) ライブラリ自身の、メンバーのない interface (`GlmerSummaryOptions {}`) も同じ扱い。これまで (2) は `anyOrUnknown` で除外され、
  `glmerSummary` は手書きの `checkOptions(options, [], "glmerSummary")` だった。それを外して生成に置き換えた (import も生成
  ブロックへ。動作は同じ)。冒頭のコメント (除外の種類の説明) に 2 つの例外を書き足した。
- `--write` の結果: 698 → 702 の検査 (gee 1、rlm 2、glmerSummary 1 が生成に)。表 (`--table`) の差は `geeSummary`・`rlmSummary`・
  `rlmVcov`・`glmerSummary`・`glmerAnova` の 5 関数だけ (glmerAnova は OWN_CHECK のまま、検査の行は生成されない)。ほかの出力と
  ほかのファイルは変わらない (`in 0 changed files` を確認、最後にもう一度 dry-run で 0)。
- `test/unknownOptions.test.ts`: 「全関数に検査がある」は新しい型も拾うようになった (3 関数が抜けると落ちる)。3 関数の
  RangeError の試験を追加。
- ほかに検査のない export: 除外の一覧 (`--excluded`) を見直した。最上位の引数で `anyOrUnknown` は `object` 型の fit 引数
  (`refGrid`・`emmeans` など、結果オブジェクト) と `glmerAnova` (独自の検査) だけ、索引シグネチャはどれもデータ
  (`contrasts`・`levels`・`newdata` など) で、検査のない options はほかにない。

## 2. 結果の warnings (S2)

共通の作り: 結果の型に `warnings: string[]` (TSDoc は既存と同じ `/** R's warnings, each once, in R's order (an empty array when
there are none). */`、fit を受け取る関数は末尾に `: those of the fit.` 等)、`reported(name, result, ...given)` でハンドラへ。
中で公開関数を呼ぶ箇所は `unreported(() => ...)` に (lm 行列形が警告を返すようになったため、内部の lm・optim・arima・ets・
stl・mstl・glm・glmer・rma などの呼び出しを包んだ: timeseries の各ファイル、`meta/*`、`models/rmst2.ts` の 1 か所)。

### 2.1 R の警告を出すようにしたもの (条件を R の実験で確かめた)

| 関数 | 警告 (R の文言) | 条件 | 実験 |
|---|---|---|---|
| `lm` (行列の形) | `essentially perfect fit: summary may be unreliable` | 式の形と同じ summary.lm の判定 (共通の関数 `isPerfectFit` に) | warningHandler の既存の例と同じ文言 |
| `metabin` | `Note, no continuity correction considered for method = "Peto".` | Peto かつ `allstudies` かつ 0 のセルがある研究あり | meta 1・meta2 |
| `metacont` | `NaNs produced` | ROM で平均の比が負 | meta 1・meta2 |
| `metamean` | `NaNs produced`、`Studies with non-positive standard deviation get no weight in meta-analysis.` (この順) | MLN で負の平均 / sd が 0 | meta 1・meta2・net (順序) |
| `discomb` (`netcomb` も) | `The following components are not uniquely identifiable: 'C', 'D'` | 単位ベクトルが X の行空間にない成分 | net |
| `adfTest`・`ppTest`・`poTest` | `p-value smaller than printed p-value` / `p-value greater than printed p-value` | 統計量が表の外 (表の補間の段階で判定。explosive でも同じ文言) | ts 3 |
| `kpssTest` | 同上 | p が 0.1 / 0.01 に張り付いたとき | ts 3 |
| `adfTest` | `essentially perfect fit: summary may be unreliable` (このときは表の警告を出さない) | 回帰が完全に当てはまる (直線) | ts 3・ts2 |
| `kpssTest` | `essentially perfect fit: test may be unreliable` (同上) | 与えた系列の 1 (または 1, t) への lm が summary.lm の判定で完全 (定数 0 は出ない、R と同じ) | ts 3・ts2 |
| `arima` | `some AR parameters were fixed: setting transform.pars = FALSE` | transformPars (既定 true) で AR か季節 AR を固定 (CSS でも) | ts 3・ts2 |
| `arima` | `possible convergence problem: optim gave code = N` | 最適化の code が 0 以外 (rStats.js は BFGS を最適点まで回すので実際にはまず出ない) | ts 3 |
| `arima0` | 同上 | 最後に改善した Nelder-Mead の code が 0 以外 | ts 3 |
| `ar` (`method: "mle"`) | 各次数の arima0 の警告 | 同上 | ts 3 |
| `ets` | `I can't handle data with frequency greater than 24. Seasonality will be ignored. Try stlf() if you need seasonal forecasts.` | 周期 > 24 かつ季節の文字が Z | ts 3・ts2 |
| `ses`・`holt`・`hw`・`thetaf`・`stlf`・`stlm`・`forecastArima`・`autoArima`・`tslm`・`checkresiduals` | 中の ets / arima / lm / boxTest / mstl の警告をそのまま | 同上 | ts 3 |

### 2.2 `warnings` を足したが、R が警告しなかったもの (`[]`)

実験で R が警告を出さなかった (またはエラーになる) もの。`[]` を返す。

- meta: `metagen`・`metainc`・`metacor`・`metarate`・`metaprop`・`metapropGlmm` (中の glmer/glm の警告は meta の警告ではないので
  `unreported` に)、`netmeta`。
- 時系列: `acf`・`pacf`・`ccf`・`boxTest`・`decompose`・`stl`・`mstl`・`ocsbTest`・`holtWinters`・`dmTest`・`croston`・`meanf`・`rwf`・
  `naive`・`snaive`、tseries の `jarqueBeraTest`・`runsTest`・`terasvirtaTest`・`whiteTest`。
- 多変量: `cancor`・`princomp`・`sammon`・`isoMDS`・`ca`・`mjca` (mv 5)。

### 2.3 fit を受け取る関数 (fit の警告を保持し、自分が足したものだけ渡す)

`metabias`・`metainf`・`metacum`・`trimfill`・`metaSubgroup` (overall と各部分群の fit の警告)・`metareg` (rma の警告を `metareg`
の名前で)、`multinomSummary`・`multinomVcov`・`multinomConfint`・`multinomAnova`、`betaregSummary`・`betaregConfint`、
`tobitSummary`、`geeVcov`・`geeQIC` (`geeAnova` は実行時には `warnings: []` を返していたが型になかったので型に追加)、`loglmAnova`、
`princompSummary`・`caSummary`・`manovaSummary`。R のこれらの要約に警告は出なかった (mv 5)。

### 2.4 ついでに直したもの: 警告を持つのにハンドラへ渡していなかった fit

`betareg`・`tobit` (中の `survreg` は `unreported` に)・`loglin`・`loglm`・`manova`・`structTS`。規則 (「すべて setWarningHandler に
渡す」) の違反だったので `reported` を足した。**同じ違反の可能性がまだある** (関数本体に `reported` が見えないもの、機械的な
候補): `match`・`clogit`・`ppr`・`glmnet`/`cvGlmnet`・`survfit`・`survdiff`・`TukeyHSD` など (本体が別関数に委ねているだけのものも
混ざる。未確認)。

### 2.5 R の条件を満たせない・実装しなかったもの (理由)

- `trimfill` で研究が 3 未満: R は警告して NULL。rStats.js は 1 研究でエラー、2 研究で結果を返す。警告は出さない (値が R と違う:
  差異として要判断)。
- `netmeta` の NA / seTE 0 の比較を除く警告: rStats.js はエラーにするので出ない。
- `metacont` で sd が 0: R は警告してその研究の重みを 0 に (k = 3)。**rStats.js は他方の群の sd で seTE を作って重みを付ける
  (k = 4、併合値が違う)**。数値の違いなので警告は出していない (直すなら値が変わる: 要判断、差異 DB か修正か)。
- `metacont` ROM の平均 0、`metamean` MLN の平均 0: R は TE -Inf・重み 0 で k に数える、rStats.js は除いて k が 1 少ない (警告はない)。
- `metaprop` (GLMM) の全研究同一の割合: R (rma.glmm) は ML に失敗し common-effect に退避する警告。rStats.js は glmer で当てはめ、
  退避しないので出ない。
- `ets` の欠測: R は初期状態に使う最初の 10 個に欠測があると `1 missing value deleted`。rStats.js は初期状態で線形補間するので
  条件が同じでなく、複数形の文言も不明。未実装。
- `ar(method = "ols")` の特異 (`model order:  k singularities ...`): 短い系列で R は次数を k - 1 までに制限する。rStats.js は
  ランク落ちのまま AIC を計算する (短い系列で R と次数が違いうる)。数値の違いの疑いとして報告のみ。
- `arima` の収束 code、`arima0`・`ar` の mle: R の 1 回の optim が止まる場面で rStats.js は最適点まで回すので、実際にはまず出ない。
- `discomb` / `netcomb` の識別できない成分の警告は R で確かめた 1 例 (成分 C, D) のほか、`inactive` のない普通の網
  (各治療が 1 成分、差だけでは全体の水準が決まらない) でも rStats.js は全成分について出す。R がこの場合に同じ警告を出すかは
  確かめていない。
- 退化した系列の統計量: `adfTest(直線)` は 1.73 (R は NaN)、`kpssTest(定数)` は p 0.01 (R は NaN) など (完全当てはめの丸め誤差)。
  警告は R と同じにした (完全当てはめの警告だけ)。

### 2.6 手を付けていないもの (残り)

機械的な走査で `warnings` のない、検定・モデル・当てはめと思われるもの (純粋な計算・描画データ・予測・データ処理は除いた):

- causal: `balTab`・`weightSummary`・`simSlopes`・`johnsonNeyman`・`sobelTest`・`mediationMonteCarlo`・`moderatedMediation`
  (`trimWeights` は一方の多重定義だけ)。
- emmeans 一式 (`refGrid`・`emmeans`・`contrast`・`pairs`・`emtrends`・`jointTests`・`regrid`・`emmSummary`・`emmConfint`・`emmTest`・
  `kenwardRoger`・`emmprep`): emmeans は注意を message で出すことが多く、要調査。
- 生存・ROC: `timeROC` 系 5 つ、`survivalROC`・`seSpPPVNPV`・`timepoints`・`ssizeCT`・`cohenES`。
- 回帰: `coxmeAnova`・`rqAnova`・`glmnet`・`btAbilities`・`qvcalc`・`mleSummary`・`mleConfint`・`free1waySummary`。
- meta: `confintRma`・`predictRma`・`profileRmaMv`・`confintRmaMv`・`predictRmaMv`、netmeta の `netrank`・`netsplit`・`decompDesign`・
  `netmeasures` (R で警告なし: net 6。fit からの計算なので対象外とするかは要判断)。
- 数値計算: `integrate`・`optimize`・`uniroot` (R は uniroot などで警告を出す: 要調査)。
- 時系列: `forecast` (配列を渡すと ets/stlm を当てはめるが、結果 `ForecastOutput` に warnings がない。中の stlm はまだ自分の名前で
  ハンドラに渡す)、`predictArima`・`forecastEts` など予測、`tsdiag`・`specAr`・`spectrum` などスペクトル。

### 2.7 互換性についての注意

- `LmResult` に必須の `warnings` を足した。`LmResult` は `lmInfluence` などの引数の型でもあるので、利用者が自分で組み立てた
  オブジェクトを渡していた場合は型エラーになりうる (`lm` の結果を渡す普通の使い方には影響なし)。`TseriesTest`・`MetaResult`・
  `ArimaResult` などほかの型も同様 (結果の型として足すのは README の「足すだけなら minor」の範囲と見る)。
- 結果を `toEqual` で比べていた試験で直したのは `test/gee.test.ts` の `geeQIC` のキー一覧 1 か所だけ (`warnings` を含めて比べ、
  残りが有限であることを確かめる形に)。

## 3. camelCase の別名 (S4)

- `ranktest`: `pValue` (= `pval`)。
- `factanal`: `statistic` (= `STATISTIC`)・`df` (= `dof`)・`pValue` (= `PVAL`)。
- `cuminc` の `tests[]`: `statistic` (= `stat`)。
- TSDoc は `survdiff` と同じ `/** Alias of `pval`: the same value. */` の形。試験: `test/meta127.test.ts`・`test/factanal.test.ts`・
  `test/competingRisks.test.ts` に別名が同じ値であることを追加。

## 4. 変えた TSDoc (訳の stale の対象)

新しいフィールドはどれも 1 行の定型文 (上記)。定型文以外の文を持つもの:

- `TrimfillResult.warnings` (R の 3 研究未満の警告を出さない旨)、`NetmetaResult.warnings` (NA / seTE 0 の警告を出さない旨)、
  `MetaSubgroupResult.warnings` (overall と部分群の fit の警告)、`MetabiasResult`・`MetaInfluenceResult`・`TrimfillResult`
  (与えた meta-analysis の警告)、`ArResult.warnings` (mle では arima0 の警告)、`SimpleForecast.warnings` (中の ets の警告)、
  `StlmResult.warnings`、`TslmResult.warnings`。
- 定型文のもの: `LmResult`・`MetaResult`・`TseriesTest`・`ArimaResult`・`EtsResult`・`StlResult`・`MstlResult`・`HoltWintersResult`・
  `AcfResult`・`DecomposeResult`・`boxTest` の戻り値・`ocsbTest`・`dmTest`・`checkresiduals`・`croston` の戻り値・`NetcombResult`・
  `GeeAnovaResult`・`CancorResult`・`PrincompResult`・`SammonResult`・`IsoMDSResult`・`CaFit`、fit の警告の文のもの
  (`: those of the fit.`): `MultinomSummaryResult`・`MultinomVcovResult`・`MultinomConfintResult`・`BetaregSummaryResult`・
  `BetaregConfintResult`・`TobitSummaryResult`・`GeeVcovResult`・`GeeQICResult`・`CaSummary`・`ManovaSummary`・`princompSummary` の戻り値、
  `MultinomAnovaResult`・`LoglmAnovaResult` (`: those of the fits.`)。
- 別名: `RanktestResult.pValue`、`FactanalResult.statistic`・`df`・`pValue`、`CumincTest.statistic`。
- `GlmerSummaryOptions` の TSDoc は変えていない (検査が生成になっただけ)。

## 5. CHANGELOG の案

- **Fixed:** `geeSummary`, `rlmSummary` and `rlmVcov` ignored unknown option keys; they now throw a RangeError like every
  other function (`scripts/option-keys.mjs` now generates the check for options types without keys, `Record<string, never>`
  and empty interfaces).
- **Added:** `warnings` in the results that had none: `lm` with a matrix (summary.lm's "essentially perfect fit"), the meta
  functions (`metagen`, `metabin`, `metacont`, `metainc`, `metacor`, `metamean`, `metarate`, `metaprop`, `metapropGlmm`,
  `metaSubgroup`, `metabias`, `metainf`, `metacum`, `trimfill`, `netmeta`, `discomb`, `netcomb`), the time series fits and
  tests (`arima`, `arima0`, `ar`, `ets`, `acf`, `pacf`, `ccf`, `stl`, `mstl`, `decompose`, `holtWinters`, `boxTest`,
  `adfTest`, `kpssTest`, `ppTest`, `poTest`, `jarqueBeraTest`, `runsTest`, `terasvirtaTest`, `whiteTest`, `ocsbTest`,
  `dmTest`, `checkresiduals`, `forecastArima`, `autoArima`, `ses`, `holt`, `hw`, `thetaf`, `croston`, `stlf`, `meanf`,
  `rwf`, `naive`, `snaive`, `tslm`, `stlm`), the multivariate fits (`cancor`, `princomp`, `princompSummary`, `sammon`,
  `isoMDS`, `ca`, `caSummary`, `mjca`, `manovaSummary`) and the summaries of fits (`multinomSummary`, `multinomVcov`,
  `multinomConfint`, `multinomAnova`, `betaregSummary`, `betaregConfint`, `tobitSummary`, `geeVcov`, `geeQIC`,
  `loglmAnova`). R's texts where R warns under the same condition: tseries' "p-value smaller/greater than printed
  p-value" and KPSS's "essentially perfect fit: test may be unreliable", arima's "some AR parameters were fixed: setting
  transform.pars = FALSE", ets's warning for a frequency above 24, metabin's note on Peto's method, metacont's and
  metamean's "NaNs produced", metamean's note on an sd of 0, discomb's components that are not identifiable.
- **Fixed:** `betareg`, `tobit`, `loglin`, `loglm`, `manova` and `structTS` returned their warnings but did not pass them to
  `setWarningHandler`; functions that call others internally (the time series, meta and forecasting functions) no longer
  pass the inner calls' warnings under the inner names.
- **Added:** camelCase aliases `ranktest(...).pValue`, `factanal(...).statistic`, `.df`, `.pValue` and the `statistic` of
  `cuminc`'s tests (the R names stay).

## 6. 差異 DB の案 (要判断)

- `metacont` / sd 0 (class: bug の疑い、function: metacont): EN "metacont gives a study with an sd of 0 in one group a standard
  error from the other group's sd and a weight; meta gives it no weight (and warns)." / JA 「metacont は一方の群の sd が 0 の研究
  にもう一方の sd から標準誤差を作って重みを付ける。meta は重みを 0 にする (警告も出す)」。直すなら値が変わる。
- `trimfill` / 3 研究未満 (function: trimfill): EN "With fewer than three studies, meta's trimfill warns and returns NULL;
  rStats.js throws with one study and returns a result with two." / JA 「3 研究未満で meta の trimfill は警告して NULL を返す。
  rStats.js は 1 研究でエラー、2 研究で結果を返す」。
- `ets` / 欠測の警告 (function: ets): EN "ets gives no warning for missing values among the first observations, where forecast's
  ets warns 'n missing value(s) deleted'." / JA 「ets は最初の観測の欠測に警告しない (forecast は 'n missing value deleted')」。

## 7. 実行した試験

`npx tsc --noEmit` (src は 0 件。他の組の作業中の試験ファイル `test/mvt.test.ts`・`test/helpers/htest.ts`・`test/helpers134.test.ts`
の型エラーは残っている)、`npx --yes typedoc@0.28.20 --emit none` (警告 0)、`node scripts/option-keys.mjs --dry-run` (0 changed)。
vitest (すべて通過): 新しい `test/resultWarnings134.test.ts` (13)、`unknownOptions`・`docExamples`・`rNames`・`warningHandler`・
`htestWarnings`・`resultAliases`・`scaleInvariance*` 3 つ、時系列 (`acf`・`arima`・`autoArima`・`ets`・`forecastArima`・
`forecastSimple`・`statsTs`・`stl`・`tseries`・`tsEdge120`・`ts132*` 5 つ)、meta (`meta`・`meta127`・`meta127edge`・`metaEdge120`・
`metaLevel121`・`netmeta`・`glmerRare120`・`plot`・`plotEdge121`・`plotting`)、モデル (`lm`・`anovaLm`・`betareg`・`tobit`・`loglin`・
`gee`・`manova`・`multinom`・`multinomEdge`・`multinomreg`・`glmerSummary`・`rlm`・`step`・`stepEdge`・`survreg`・`survival2*`・
`weightit`・`bradleyterry` ほか)、多変量 (`cancor`・`ca`・`mjca`・`sammon`・`isoMDS`・`lda`・`core129multivariate` ほか)、別名
(`factanal`・`competingRisks`・`meta127`)。途中で `tsEdge120` の ets の尺度の試験が 1 度落ちた: ets の結果を `{ ...fit, warnings }`
と作り直したため、尺度の登録 (WeakMap) が失われた。同じオブジェクトに書き込む形に直して通過。
