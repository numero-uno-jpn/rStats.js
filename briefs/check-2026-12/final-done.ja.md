# 1.34.0 の最後の片付け (rq の nid の退行、X3c の決定、X3b の報告 6 件) — 完了報告

作業ブランチ `dev/docs-check` の作業ツリー (コミットなし、git は触っていない)。R の実験の記録は
`experiments/check134-final-log.md` (時系列、失敗も含む)。台本と出力は `experiments/check134-final-{rq,ties,pairwise-rr,clm}.R`
と同名の `.json`、`experiments/degenerate134d-pwr.R/.json`。すべて `node scripts/r-experiment-check.mjs` を通し、
`rstats-oracle-amd64:4.6.2` (`--network none`、`LANGUAGE=en`) で実行。毎回 `docker ps` でほかの `rstats-oracle*` がないことを
確かめ、終了コードはすべて 0。R・GPL のソースは読んでいない (ヘルプと公開関数の出力だけ)。イメージは作っていない。

## 1. rq の nid の退行 (最優先)

- **原因は試験の期待のほう**: C2 の R の出力 (`experiments/check134-C2-misc2.json`) をあらためて見ると、20 点・tau 0.1, 0.5, 0.9 の
  `summary(se = "nid")` と `anova` は R でも **エラー** (`singular matrix in 'backsolve'`、その前に警告 `2 non-positive fis`)。
  同順位のデータ (`8 non-positive fis`) も同じ。X3b 以前の rStats.js は帯域幅を半分にしていなかったので結果を返していたが、
  いまの「singular covariance matrix」の throw が R と同じ振る舞い。src は変えていない。
- 試験 `test/resultWarnings134b.test.ts` を書き直した: R が「結果 + n non-positive fis」を返す場合を実験
  (`check134-final-rq.R`) で選び (n = 6 の tau (0.2, 0.5)、入れ子の n = 7・10・6)、標準誤差・F・警告を R と照合。20 点と同順位の
  データは R と同じくエラーになることを確かめる。C2 の 12 点のデータの fit 自身の警告 (C2 は抑えていた) も R で確かめた
  (y ~ x + z は R でも「Solution may be nonunique」)。
- 見つかった差 (直していない、差異の提案 P1): 「n non-positive fis」の **数** が 1 違う場合がある。両方の再当てはめ (tau ∓ h) が
  同じ点を通る行は厳密には dyhat = 0 で、double では ±1e-17。R はその丸めの符号で数えたり数えなかったりする (n = 3・4・6 では
  数え、n = 8・10 では数えない)。再現できないので rStats.js は厳密な値 (0 → 非正) で数える。密度は同じく 0 で標準誤差は一致。
- `npx vitest run test/resultWarnings134b.test.ts test/degenerate134b-*.test.ts test/rq*.test.ts` 通過 (X3b の n = 3, 4, 5 も)。

## 2. 決定に従った修正

a. **splineDesign** (節点がすべて同じ): RangeError「the knots are all equal: there is no interval on which the B-splines are
   defined」(規則 1。R は最初の関数 1 の行を返す)。`test/degenerate134c-smooth.test.ts` の known の理由を更新。runsTest は今のまま。
b. **powerRocTest** (AUC = 1、対立仮説の下の分散 0): どの形 (1 曲線・2 曲線・パラメータ) でも RangeError「the variance under the
   alternative is 0 (an AUC of 0 or 1): the power and the sample size are not defined」(pROC は NaN)。これまでの極限 (検出力 1、
   標本サイズは跳ぶ点) はやめた。`test/tests128.test.ts` の「完全な曲線で検出力 1」をエラーの確認に、htest2 の known の理由を更新。
c. **pwr**: `scripts/r-experiment-check.mjs` の許可パッケージに `pwr` を、参照関数に pwr の公開関数 15 個を追加 (オラクルの
   イメージには oracle/Dockerfile で入っている)。退化した入力 (効果 0、検出力 = 有意水準・以下、最小の n、r = ±1、h = π、
   巨大な d・w、ES.h・ES.w1・ES.w2 の 0 の確率・独立な表・決定的な表) 約 90 件を `oracle/degenerate134d.R` +
   `oracle/_degenerate134d-pwr.R` → `test/fixtures/degenerate134d.json` (`npm run oracle -- degenerate134d`、終了コード 0。
   fixture の部分は実験の JSON と完全に一致) で照合する `test/degenerate134d-pwr.test.ts` を追加。
   - **直した小さな不具合**: 両側の `pwr2pTest`・`pwrPTest`・`pwrNormTest`・`pwr2p2nTest` と `pwrChisqTest` で、検出力 = 有意水準
     (以下) から効果量を解くと探索区間の下端 1e-10 を「解」として返していた (効果 0 でしか達しない値。丸めで下端の f が 0 か −1e-17
     になり uniroot が端を返す)。R は「f() values at end points not of opposite sign」で止まる → 同じエラーに。片側・pwrRTest
     (r = 0 の検出力が水準未満なので解がある) は R と一致のまま。
   - known (理由つき): n = 1 の pwrTTest (R は NaN と「NaNs produced」、rStats.js はエラー: D0403。**D0403 の「(as pwr)」は誤り**
     なので訂正を提案 P5)、両方 0 の確率のセル (D0333)。
d. **ties = "ordered"** (`approx`・`spline`・`splinefun`): R の出力 (`check134-final-ties.R`) から振る舞いを確定して実装。NA の組は
   除き、並べ替えず、同順位は残す。approx は「x_i <= v となる最後の i を二分探索、j = i + 1、v = x_j なら y_j、v = x_i なら y_i、
   ほかは (i, j) で補間」で R の全ケース (定数法・f・rule 2・n による等間隔点を含む) と一致。**R と違う所 (提案 P2)**: x が
   並んでいないときはエラー (R は仮定どおりとみなし、探索で行き当たった値を返す)、spline・splinefun で同順位の x はエラー
   (R は全点 NaN か Inf)。R の `list("ordered", mean)` は未対応 (型は文字列か関数)。`test/interpTiesOrdered134.test.ts` を追加、
   X3c の known `approx.dup_ordered` は一致するようになったので削除。
e. **lmer**: TSDoc に「固定効果と変量効果で応答が厳密に当てはまるとき (θ を大きくすると基準が下がり続ける) は推定値がなく Error
   (lme4 は場合によって違う収束警告)」を追記。

## 3. X3b の報告 6 件

1. **lmer、群内差 0.001**: R 自身も「unable to evaluate scaled gradient」と退化した Hessian の警告つき (θ = 1825.7)。rStats.js の
   信頼領域法の最小化がほぼ識別不能な最大点で失敗するもので、局所的な小さな修正ではない → 直していない (提案 P6)。
2. **match、定数の共変量の同順位**: TSDoc に既に「大きな同順位の組は R と別の引き方 (R の規則は文書にない)」とある。直していない
   (提案 P7、X3b の Q8 と同じ)。
3. **pairwise の RR、両群とも全部事象 (直した)**: 設計した入力 (5/5・20/20・5/5 と 10/10、incr 0.5 と 0.1、片方だけ全部事象、
   事象 0 の群、metabin の RR.Cochrane FALSE/TRUE) で調べた。R の TE は x = e + incr、m = n + incr (ここでは 0)、**両群とも全部
   事象のときの分散は群ごとに 1/e − 1/(n + incr)** (6 件すべて 1e-15 で一致)。片方だけ全部事象ならその群は 1/x − 1/m = 0 (これまで
   どおり)。`src/meta/netmeta.ts` を直し、X3b の known を削除、`test/pairwiseRr134.test.ts` を追加。
4. **replications の 1 水準の因子 (直した)**: R は数える (4)。rStats.js はモデル行列を作り、その対比が 1 水準を拒んでいた。
   項とモデルフレームだけで数えるようにした (log(x) などの呼び出しを含む式だけ従来どおり design 経由)。X3b の known を削除。
5. **clmm、分離したデータで警告なし**: R の警告と vcov なしは clmm 自身の収束判定によるもので 1 例の出力からは決まらず、推定値も
   どちらも任意の大きな値 → 直していない (提案 P8、X3b の Q12)。
6. **clm の code −1 に警告がない (直した)**: R (`check134-final-clm.R`、`clm.control(maxIter = 1, 2, 3, 5)`) は code −1、メッセージ
   「Model failed to converge with max|grad| = 0.201217 (tol = 1e-06)」、警告「(-1) <メッセージ> \nIn addition: iteration limit
   reached」。rStats.js もこの文言 (max|grad| は R の format の 6 桁) と警告を出すようにした (一歩も下げられずに止まった場合は R の
   アルゴリズムの文言が分からないので「(-1) <メッセージ>」だけ)。**R の maxIter = m は rStats.js の maxIter = m + 1 と同じ所で止まる**
   (係数が 1e-15 で一致)。反復の数え方は変えず (D0912)、`ClmOptions.maxIter` の TSDoc に書いた (提案 P9)。
   `test/clmIterationLimit134.test.ts` を追加。

## 変えたファイル

src: `models/splines.ts` (splineDesign)、`htest/rocVar.ts` (powerRocTest の solve)、`htest/pwr.ts` (solveEffect)、
`numerics/interp.ts` (Ties・regularize・orderedAt・checkOrderedKnots)、`models/lmer.ts` (TSDoc のみ)、`meta/netmeta.ts` (pairwise)、
`models/aovTables.ts` (replications)、`models/clm.ts` (code −1 のメッセージと警告、maxIter の TSDoc)。
scripts: `r-experiment-check.mjs` (pwr)。
test: 新規 `degenerate134d-pwr`・`interpTiesOrdered134`・`pairwiseRr134`・`clmIterationLimit134`。変更 `resultWarnings134b`・
`tests128`・`degenerate134c-{smooth,htest2,numla}`・`degenerate134b-{netmeta,followups}`。
oracle・fixture: `oracle/degenerate134d.R`、`oracle/_degenerate134d-pwr.R`、`test/fixtures/degenerate134d.json`。
experiments: `check134-final-{rq,ties,pairwise-rr,clm}.R/.json`、`degenerate134d-pwr.R/.json`、`check134-final-log.md`。

**注意 (CI)**: `.github/workflows/r-experiments.yml` は main の検査スクリプトを使うので、main に pwr の許可が入るまでは
`experiments/degenerate134d-pwr.R` (と `oracle/_degenerate134d-pwr.R`) がブランチの push で検査に落ちる見込み。

## TSDoc を変えたもの

`Ties` (型: `"ordered"` を追加し説明)、`ApproxOptions.ties`・`SplineOptions.ties`・`SplinefunOptions.ties`、`splineDesign` (@throws)、
`powerRocTest` (本文: AUC 0・1 はエラー)、`lmer` (本文: 非有界の基準はエラー)、`ClmOptions.maxIter`。日本語 API 訳の該当箇所は stale。
内部のコメント: pwr の `solveEffect`、interp の `orderedAt`・`checkOrderedKnots`・`regularize`、pairwise、replications、clm。

## 流した試験

追加・変更した試験すべて、変えた関数の既存の試験 (rq 2 本・degenerate134b 5 本・degenerate134-models2・spline 4 本・ROC 7 本・
tests128・tests128edge・guide06・pwr 5 本・numerics/interp 14 本・netmeta 3 本・replications 4 本・ordinal125・ordinal125edge・
polr・clm を使う試験)、`npx tsc --noEmit` (エラーなし)、`test/comparisons.test.ts`・`unknownOptions`・`docExamples`・
`rExperimentCheck` (693 件通過)、`npx --yes typedoc@0.28.20 --emit none` (警告 0)。全体の試験は流していない。
通常の範囲の値が動くもの: pairwise の RR で両群とも全部事象の研究の seTE (0 → R の値)、replications に 1 水準の因子がある式
(エラー → 数)、clm の code −1 の message の文言と警告。ほかは退化した入力の分岐だけ。

## CHANGELOG の案 (1.34.0)

- pwr's power calculations checked against R on degenerate inputs (an effect of 0, a power at the level, the
  smallest sizes, effect sizes at their limits, the effect-size helpers with zero probabilities;
  `test/fixtures/degenerate134d.json` from `oracle/degenerate134d.R`); pwr is allowed in the R experiments.
- `approx`, `spline` and `splinefun` take R's `ties = "ordered"`: sorted x kept as given, ties included (approx takes
  R's values at and around tied x); x out of order is an error, and so are tied x for a spline (R: NaN).
- `splineDesign` with all knots equal and `powerRocTest` with an AUC of 0 or 1 (no variance under the alternative)
  are errors (R: a row of the basis; NaN); powerRocTest returned the limits.
- Fixed: `pwr2pTest`, `pwrPTest`, `pwrNormTest`, `pwr2p2nTest` (two-sided) and `pwrChisqTest` solving the effect size
  for a power at or below the level returned the end of the search interval (1e-10); now R's error.
- Fixed: `pairwise` with sm "RR" and only events in both arms of a study gave a standard error of 0; now R's
  (1 / e − 1 / (n + incr) per arm).
- `replications` counts a factor of one level, as R (it was an error from the model matrix's contrasts).
- `clm` stopped by its iteration limit gives R's message ("Model failed to converge with max|grad| = ... (tol =
  1e-06)") and warning (it had none).
- `rqSummary` and `rqAnova` with `se: "nid"` stop where R's covariance is singular (tests corrected: R stops there
  too).

## 差異 DB の提案

- **P1** (note、functions: rqSummary, rqAnova) EN: The count in "n non-positive fis" (nid) can differ from R's by rows
  at which both refits (tau − h and tau + h) pass through the same point: the difference of their fits is 0 in exact
  arithmetic and a few 1e-17 in double, and R counts such a row or not by the sign of its rounding; rStats.js counts
  it (the exact value). The sparsities, and so the standard errors, agree. JA: nid の「n non-positive fis」の数が、両方の
  再当てはめ (tau − h と tau + h) が同じ点を通る行の分だけ R と違うことがある。その行の当てはめの差は厳密には 0、double では
  ±1e-17 で、R は丸めの符号次第で数えたり数えなかったりする。rStats.js は厳密な値どおり数える。密度と標準誤差は一致。
- **P2** (design-choice、functions: approx, spline, splinefun) EN: `ties = "ordered"` with x out of order is an error (R
  assumes the order and returns what its search finds), and tied x in spline and splinefun are an error (R: NaN or Inf
  everywhere); R's list form `list("ordered", f)` is not provided. JA: `ties = "ordered"` で x が並んでいなければエラー
  (R は並んでいるとみなし、探索で行き当たった値を返す)。spline・splinefun で同順位の x もエラー (R は全点 NaN か Inf)。R の
  `list("ordered", f)` の形は提供しない。
- **P3** (design-choice、functions: splineDesign) EN: Knots all equal leave no interval and the B-splines are not
  defined: an error (R returns the first function 1 and the others 0). JA: 節点がすべて同じなら区間がなく B スプラインは
  定義されないのでエラー (R は最初の関数 1、ほか 0 を返す)。
- **P4** (D0890 の書き換え、powerRocTest) 末尾の EN「a perfect curve gives the limit, power 1 (R: NaN).」→「a variance of 0
  under the alternative (an AUC of 0 or 1, a perfect curve) is an error (R: NaN).」 JA「完全な曲線では極限の検出力 1 を返します
  (R は NaN)。」→「対立仮説の下の分散が 0 (AUC 0 か 1、完全な曲線) はエラーです (R は NaN)。」
- **P5** (D0403 の訂正、pwrTTest) EN「and n < 2 in `pwrTTest` (as pwr)」→「and n < 2 in `pwrTTest` (pwr returns NaN with "NaNs
  produced" for n = 1)」 JA「`pwrTTest` の n < 2 (pwr と同じ)」→「`pwrTTest` の n < 2 (pwr は n = 1 で NaN と "NaNs produced")」。
  あわせて「解けない」例に「両側の検定で検出力 = 有意水準 (以下) から効果量を求める場合 (R と同じエラー)」を足してもよい
  (R と一致なので任意)。
- **P6** (unsupported、functions: lmer) EN: A response nearly fitted by the random effects (within-group differences of
  0.001: a finite maximum at theta about 1826): rStats.js's minimiser fails ("did not converge"); lme4 returns the
  estimate with "unable to evaluate scaled gradient" and a degenerate-Hessian warning. JA: 変量効果でほぼ当てはまる応答
  (群内の差 0.001、θ ≈ 1826 に有限の最大点) で rStats.js の最小化は失敗する (did not converge)。lme4 は「unable to evaluate
  scaled gradient」と退化した Hessian の警告つきで推定値を返す。
- **P7** (design-choice、functions: match) X3b の Q8 と同じ (定数の共変量で全距離 0 のとき、同順位の対照の引き方が R と違う)。
- **P8** (design-choice、functions: clmm, clmmSummary, clmmVcov) X3b の Q12 と同じ (分離したデータで R は clm と同じ警告と vcov
  なし、rStats.js は反復の止まった所を警告なしで返す)。
- **P9** (design-choice、functions: clm) EN: The iteration limit counts one more step than R's: `maxIter: m + 1` stops where
  R's `clm.control(maxIter = m)` does (with R's code −1, message and warning). JA: 反復の上限は R より 1 歩多く数える:
  `maxIter: m + 1` が R の `clm.control(maxIter = m)` と同じ所で止まる (R と同じ code −1・メッセージ・警告)。

## 判断が要るもの

1. P9: clm の `maxIter` を R の数え方に合わせる (m → m + 1 歩) か。合わせると既定 200 の意味も 1 つずれる (結果はほぼ不変)。
2. P2: ties = "ordered" で並んでいない x を R のように受け付けるか (今はエラー)。
