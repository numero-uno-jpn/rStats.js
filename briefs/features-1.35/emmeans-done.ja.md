# 1.35.0 emmeans の残り: 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/emmeans` (ブランチ dev/emmeans-1.35、土台 `e0bd8b01`)。
push・tag・Issue はしていない。差異 DB・CHANGELOG・README・ROADMAP は変えていない (下に案)。

範囲 6 項目のうち 5 つ (bias.adjust と sigma、両辺の specs、mult.levs、counterfactuals、joint tests の
`(confounded)` の行) を実装・照合・点検・訳まで済ませた。**比較の矢印 (plot(comparisons = TRUE)) は実装していない**
(R の重みが文書になく、実験で再現できなかった。Choice 31、下の「残ったもの」)。

## 足した関数・オプション・型

新しい関数はない (export の関数は増えていないので `NOT_IN_DEMO_YET` は空のまま)。

| どこ | 足したもの | R |
|---|---|---|
| `EmmSummaryOptions` (emmSummary・emmConfint・emmTest) | `biasAdjust`、`sigma` (数か行ごとの配列) | `bias.adjust`、`sigma` |
| `RefGridOptions` (refGrid・emmeans・emtrends・jointTests・emmipData) | `sigma`、`biasAdjust`、`multLevs`、`counterfactuals` | `sigma`、`bias.adjust`、`mult.levs`、`counterfactuals` |
| `RegridOptions` (regrid) | `biasAdjust`、`sigma` | regrid の `bias.adjust`、`sigma` |
| `EmmeansOptions` (emmeans・emtrends) | `adjust` (両辺の式では対比の、それ以外は平均の既定の調整) | emmeans の `adjust` |
| `JointTestsOptions` | `showconf` (既定 true) | `showconf` |
| emmeans・emtrends | 両辺の式 `"pairwise ~ A"`、`"method ~ A \| B"` (overload で `EmmList` / `EmtrendsList` を返す) | `emmeans(fit, pairwise ~ A)` |
| 型 | `EmmList { emmeans, contrasts }`、`EmtrendsList { emtrends, contrasts }` | emm_list |
| `EmmGrid` | `sigma` (必須のフィールド)、`biasAdjust` | `misc$sigma` |

ついでに直したもの (emmeans の範囲の誤り、2 件):

- **jointTests の推定できる部分** (1.34.1 の BUG-emmixed-16 の修正の残り): 射影の丸めの残差 (ノルム 1e−17) を
  rowBasis が正規化して方向にしていた。空のセルが 2 つの `y ~ G * H` で、推定できる対比のない G が 2 df になっていた。
  ノルム 1e−8 未満を落とす (src/models/emmeans.ts の estimablePart)。
- **多変量応答の jointTests の項の順** (1.23.0 から): `cbind(y, y2) ~ G * H` で R は G, H, rep.meas, G:H, …
  (次数の順)、rStats.js は G, H, G:H, rep.meas, … だった。multLevs の複数の因子にも対応。

既存の試験 2 つを `(confounded)` の行を含む形に直した (test/emmeans123edge.test.ts、test/fix135-emmixed.test.ts)。

## Choices と決め方

すべて **推奨どおりに決めた (ユーザーの確認待ち)**。本文は oracle/emmeans-behaviour.md の「Choices of 1.35.0」
(22〜31)。要点:

- 22 名前: 上の表。両辺の式は文字列で、型は文字列リテラルの overload で振り分ける (`string` 型の変数はグリッドと
  型付けされる)。R の `contr` 引数は出さない (R 自身が勧めていない。式で同じことができる)。
- 23 偏りの補正の h''・h''' は閉じた形 (R は数値微分: 相対 1e−9、逆リンクの SE で 5e−6 ずれる。sqrt で η ≥ 1e75
  だと R の補正が消える: NEW-emmeans-1)。
- 24 補正後の関数が単調でないときの区間の上下: R と同じ (1 行目の上下が逆なら全行を入れ替える。σ = 3 の logit の
  1 例から)。片側の区間の無限の端は ±Inf (R は NaN)。
- 25 sigma: lm・lmer・gaussian の glm は当てはめの残差の SD、他はなし (glmer も)。refGrid/emmeans に与えた sigma は
  どの分布族でも使う (R の実際の挙動。ヘルプは「上書きできない」と書く)。対比と regrid の結果は sigma を持たない
  (R の警告)。ベクトルの sigma は行に繰り返して使い、割り切れないとき R の警告。
- 26 regrid の `biasAdjust` は regrid のオプション (既定 false)。refGrid の `regrid` オプションは refGrid の
  `biasAdjust` を使う (R と同じ)。
- 27 emmeans の `adjust`: 両辺の式なら対比、片側なら平均 (R の文書どおり)。emmipData には付けない。
- 28 multLevs と multName の併用はエラー (R はヘルプに反して最初の因子の名前を変える)、モデルの変数と同名もエラー
  (R は空のグリッド)、重複した水準もエラー。
- 29 counterfactuals: 順序のあるモデル・多変量応答・nuisance・nesting・regrid とはエラー。lmer・glmer は許す
  (R は lmer で失敗する。lm/lmer では比例の重みの平均と一致することを確かめた)。共変量も許す (縮約した値、actual
  なし)。反事実のグリッドでは emmeans の `weights` を無視 (R と同じ、TSDoc に記載)。事前の重みがあるとき推定値は R
  と同じ、SE はその推定値のデルタ法の SE (R の SE は推定値と整合しない: NEW-emmeans-2)。
- 30 `(confounded)` は丸めない F から (R は 3 桁に丸めた F から計算する: F で最大 2e−3 程度ずれる)。df2 は全対比の
  同時検定のもの (lmer で R と違う: NEW-emmeans-3)。既定で出す (showconf true、R と同じ)。R が失敗する所
  (空のセル 2 つ、1e−300 の尺度、3 因子で空のセル 3 つ) でも検定を返す。
- 31 比較の矢印は実装しない (下)。

## R との照合の結果

R 4.6.2 x86_64、emmeans 2.0.4。実験 `experiments/feat135-emmeans-{bias,specs,cf,edge}.R` → `.json`、記録
`experiments/feat135-emmeans-log.md` (外れた候補を含む時系列)、oracle `oracle/emmeans135.R` (写し
`oracle/_emmeans135-*.R`、大域環境で流す: counterfactuals が当てはめのデータを大域環境から探すため) →
`test/fixtures/emmeans135.json`、試験 `test/emmeans135.test.ts` (37 件)。

- **bias.adjust**: log・sqrt・log(y+1)・log10・log2・恒等、glm の logit・probit・cloglog・log・inverse・
  gaussian(log)・quasibinomial、lmer・glmer で推定値・SE・区間・null・注記・警告が一致。許容は R の数値微分の分
  (1e−8、逆リンクの SE 1e−5、glmer は推定値自体の差 1e−4)。sqrt は 1e−13 (R も厳密)。
- **両辺の specs**: pairwise・revpairwise (by)・poly・eff・identity・del.eff は 1e−12、dunnettx (Choice 5)・mvt
  (Choice 4) は既存の許容。emtrends の両辺、glm の比、`adjust`・`by` の受け渡し、`~ 1`。
- **mult.levs**: グリッド・度数・平均・対比・交互作用の対比・joint tests (F は R の 3 桁の丸め) が 1e−12。
- **counterfactuals**: glm (logit)・lm・log 応答・poisson・二つの反事実・actual_ の組み合わせ・欠測・共変量・
  2 値の共変量・`at` が 1e−8 (glm の推定値の差) / 1e−12 (lm)。事前の重みは推定値だけ一致 (SE は NEW-emmeans-2)。
- **(confounded)**: warpbreaks (vignette の例)、ubds (ヘルプの例、by あり・なし)、共変量、glm (カイ二乗)、加法
  モデル (行なし)、lmer (df2 以外)。F は R の丸めの影響の範囲 (2e−3)、p は 1e−3。

## 端のケースの点検

点検済み (R と照合、R が崩れる所は不変性で):

| 軸 | 内容 | 結果 |
|---|---|---|
| 尺度 1e±150・1e±300 | 偏りの補正 (log・sqrt 応答)、反事実 (応答 × 1e300、glm 共変量 × 1e−300)、(confounded) (応答 × 1e±300) | rStats.js は尺度どおり。R は log × 1e−150/1e−300 が 2.2e−16 に張り付く、sqrt × 1e150/1e300 で補正が消える、反事実の SE が NaN/Inf、(confounded) が NaN/エラー |
| 大きな共通の値 | 反事実 (共変量 1e15 + z、poisson) | R と一致 (1e−6) |
| 重み 0 | 反事実 (事前の重みに 0) | 推定値は R と一致、SE は NEW-emmeans-2 |
| 欠測 | 反事実 (共変量と因子に NA) | 一致 |
| 分離 | 反事実 (logit で分離) | 確率 1e−9 と 1 − 1e−9 が 1e−6 で一致 |
| 退化 | 補正の sigma = 0・負・NaN・1e200・短いベクトル、両辺の `~ 1`、入れ子の 1 水準の nest、空のセル 1〜3 個、加法モデル | 一致、または R の失敗を文書化 |
| lmer・glmer | 補正 (lmer の残差 SD、glmer の sigma なし)、反事実 (R は lmer で失敗。比例重みの平均と一致を確認。glmer は動くことだけ確認)、(confounded) の lmer | 上記 |
| 大きな n・多数の水準・速さ | 反事実 3000 観測 × 30 水準 (R 4.4 s) | 一致 (1e−7)、試験の上限 10 s 以内 (約 1 s) |

未点検:

- 偏りの補正: 順序のあるモデルのリンク (数値微分の側)、power リンク、多変量応答の変換、regrid(transform = "logit"
  等) と補正の組み合わせ、`emmipData` に `biasAdjust` を渡した場合 (RefGridOptions 経由で通るが R と未照合)。
- 反事実: glmer の値 (R との照合なし)、cox・emmprep の当てはめ、オフセットのある当てはめ (`offset` の上書きを含む)、
  因子の水準が 1 つしか残らない場合、乱数の入力の照合 (checkFuzz) はしていない。
- multLevs: 多数の次元、manova の重み。
- (confounded): 入れ子のあるモデル、多変量応答、glmer、lmer の df2 (NEW-emmeans-3)。
- 両辺の specs: 順序のあるモデル・nesting の emtrends。

## 残ったもの

1. **比較の矢印** (`plot(emm, comparisons = TRUE)`): 実装していない。R の vignette xplanations が書く系
   R_i + L_j = e_ij を R の矢印は満たさない (厳密解のある k = 3・4 でも残差 1e−3、離れた有意でない平均では矢印が
   平均に沿う)。重みは「ad hoc」とだけ書かれる。実験 1 回 (log135 3.7)。案: 次の版で、文書の系を明示した重み
   (例: w_ij = 1/(|d_ij − e_ij| + c e_ij)) の重み付き最小二乗で実装し、R と違うことを差異 DB に書く。その際
   emmPlotData の `adjust` は区間の調整 (R の `int.adjust`) なので、矢印の調整は `comparisonAdjust` などの別名に
   する。`alpha` (既定 0.05)、R の警告 "Comparison discrepancy in group ..." と負の長さのエラーも。
2. **NEW-emmeans-2** (事前の重みのある反事実の SE) と **NEW-emmeans-3** (lmer の (confounded) の df2) は未解明
   (候補 2〜3 個で止めた)。
3. **BUG-emmeans-1** (範囲外、直していない): glm の共分散が列の尺度で分けられていないため、共変量 × 1e−300 で
   通常の emmeans の SE が NaN/Inf になる (lm は 1.23.0 で対応済み)。再現: `emmSummary(emmeans(glm("yb ~ G + zt",
   { G, zt: z × 1e−300, yb }, { family: "binomial" }), "G"))` の SE が NaN (R は Inf、正しくは z の場合と同じ)。
   原因の推定: emmGrid.ts の glmModel が `covExp` を 0 で固定し、`sum.covUnscaled` をそのまま使う (lm の
   `unscaledFromQR` のような指数の分離がない)。直し方の案: glm の QR から lmModel と同じく `unscaledFromQR` で
   cov と covExp を作る。
4. 統合で要るもの: 差異 DB の D0843 の書き換えと新項目 (下)、`test/fuzz135-emmixed.test.ts` の KNOWN
   `JOINT_CONF` (D0843 を理由に (confounded) のある件を除外) と `test/degenerate134b-emmeans.test.ts` の
   "joint.empty_cell" の理由は、(confounded) を出すようになったので見直しが要る (今は通るが理由の文が古い)。
   fixture の再生成は私はしていない (`oracle/emmeans135.R` だけ流した)。
5. デモの例 (新しい関数はないが、両辺の式・偏りの補正・反事実の例があるとよい)。

## 差異 DB の本文の案

**D0843 の書き換え** (推定周辺平均 (1.23.0)、"Not offered"):

- en: `- **Not offered:** `fac.reduce`, `weights = "show.levels"`, a formula or function name in `cov.reduce` (functions are accepted), `contr` (use a two-sided formula or `contrast`) and the comparison arrows of `plot(emm, comparisons = TRUE)`. (Equivalence tests, nesting and `exclude`/`include` were added in 1.24.0; `bias.adjust`, counterfactuals, two-sided specs, `mult.levs` and the `(confounded)` rows of joint tests in 1.35.0, below.) Multivariate responses are manova fits (rStats.js has no matrix response in lm).`
- ja: `- **用意していないもの:** `fac.reduce`、`weights = "show.levels"`、`cov.reduce` の式や関数名 (関数は受け付けます)、`contr` (両辺の式か `contrast` を使う)、`plot(emm, comparisons = TRUE)` の比較の矢印 (同等性の検定・nesting・`exclude`/`include` は 1.24.0、`bias.adjust`・counterfactuals・両辺の specs・`mult.levs`・joint tests の `(confounded)` の行は 1.35.0 で足しました。下を参照)。多変量応答は manova の当てはめで扱います (rStats.js の lm には行列の応答がありません)。`

**新しい節「推定周辺平均 (1.35.0)」の項目**:

1. (R の不正確、NEW-emmeans-1) en: `- **Bias adjustment with exact derivatives.** The bias-adjusted back-transformation h(η) + h''(η) σ²/2 and its SE use the closed forms of h'' and h''' (R differentiates numerically: its values differ by about 1e−9 relative, its SEs by up to 5e−6 for the inverse link near 0, and under a sqrt response its adjustment vanishes for η of 1e75 and more). R's log back-transformation floors at 2.2e−16 (a log response × 1e−150 gives 2.2e−16 for every mean); rStats.js does not. The infinite limit of a one-sided interval is ±Inf (R: NaN).`
   ja: `- **偏りの補正は厳密な導関数で。** 偏りを補正した逆変換 h(η) + h''(η) σ²/2 とその SE は h''・h''' の閉じた形で計算します (R は数値微分: 値が相対 1e−9 程度、逆リンクの 0 の近くで SE が最大 5e−6 ずれ、sqrt の応答では η が 1e75 以上で補正が消えます)。R の log の逆変換は 2.2e−16 で下が止まります (log 応答 × 1e−150 ではどの平均も 2.2e−16)。rStats.js は止めません。片側の区間の無限の端は ±Inf です (R は NaN)。`
2. (意図的な違い) en: `- **sigma of contrasts and regridded grids; multLevs.** As R, contrasts and regridded grids have no sigma (a bias adjustment of their back-transformation needs one given). `multLevs` together with `multName` is an error (R renames the first factor, although its help page says `mult.levs` is then ignored); a factor of `multLevs` named as a model variable is an error (R: an empty grid).`
   ja: `- **対比と regrid の sigma、multLevs。** R と同じく、対比と regrid したグリッドは sigma を持ちません (その逆変換の偏りの補正には sigma を与えます)。`multLevs` と `multName` の併用はエラーです (R はヘルプに反して最初の因子の名前を変えます)。モデルの変数と同じ名前の `multLevs` の因子もエラーです (R は空のグリッド)。`
3. (R の失敗・未解明、NEW-emmeans-2) en: `- **Counterfactuals.** The grid of `counterfactuals` is the G-computation of R's documentation; rStats.js computes it for lmer fits too (R fails: "argument "options" is missing"), and at scales where R's SEs are NaN (a response × 1e300). With prior weights the means are R's (the unweighted means of each actual group, the groups weighted by their summed weights) and the SEs the delta-method SEs of those means; R's SEs differ (by 1 % in the example) and were not explained.`
   ja: `- **反事実 (counterfactuals)。** `counterfactuals` のグリッドは R の文書の G 計算です。rStats.js は lmer の当てはめでも計算し (R は失敗: "argument "options" is missing")、R の SE が NaN になる尺度 (応答 × 1e300) でも計算します。事前の重みがあるとき、平均は R と同じ (各実際の群の重みなしの平均を、群の重みの和で重み付け) で、SE はその平均のデルタ法の SE です。R の SE は違い (例で 1 %)、理由はわかっていません。`
4. (R の不正確・失敗、NEW-emmeans-3) en: `- **(confounded) rows.** rStats.js computes the F of the "(confounded)" row of `jointTests` from unrounded F values; R from its F values rounded to 3 decimals (differences up to about 2e−3). For lmer fits its df2 is that of the joint test of all the contrasts (R's differs: 6.52 against 6.29 in the example; not explained). Where R fails ("numbers of columns of arguments do not match": two or more empty cells in some models, a response × 1e−300) and where it gives NaN (× 1e300) rStats.js gives the tests.`
   ja: `- **(confounded) の行。** rStats.js は `jointTests` の "(confounded)" の行の F を丸めない F から計算します。R は 3 桁に丸めた F から計算します (差は最大 2e−3 程度)。lmer の当てはめでは df2 を全対比の同時検定のものにします (R は違います。例で 6.52 と 6.29。理由はわかっていません)。R が失敗する所 ("numbers of columns of arguments do not match": 一部のモデルで空のセルが 2 つ以上、応答 × 1e−300) と NaN を返す所 (× 1e300) でも、rStats.js は検定を返します。`

## CHANGELOG の案 (英語)

- `emmSummary`, `emmConfint`, `emmTest`: `biasAdjust` and `sigma`, the bias-adjusted back-transformation (R's `bias.adjust`); `refGrid`/`emmeans`/`emtrends` take `sigma` and `biasAdjust` as defaults, and `regrid` has `biasAdjust` and `sigma`.
- `emmeans` and `emtrends` take a two-sided formula (`"pairwise ~ A"`, `"trt.vs.ctrl ~ A | B"`) and return the means (trends) with their contrasts (`EmmList`, `EmtrendsList`, R's emm_list); their `adjust` option sets the contrasts' (or the means') default adjustment.
- `refGrid` and the functions built on it: `multLevs`, the factors of a multivariate response (R's `mult.levs`), and `counterfactuals`, G-computation grids with `actual_` factors (R's `counterfactuals`).
- `jointTests`: the "(confounded)" rows of models with empty cells (`showconf`, default true, as R).
- Fixed: `jointTests` gave a term without estimable contrasts the full df in models with two or more empty cells; the terms of a multivariate response with interactions are ordered as R's (G, H, rep.meas, G:H, ...).

## README・ROADMAP の更新の案

- ROADMAP.md / ROADMAP.ja.md「決めて含めていないもの」の推定周辺平均の行を: 「**推定周辺平均** (1.23.0): `plot(emm, comparisons = TRUE)` の比較の矢印 ([oracle/emmeans-behaviour.md](oracle/emmeans-behaviour.md)。`delta`・`nesting`・`exclude`/`include` は 1.24.0、`bias.adjust`・counterfactuals・両辺の specs・`mult.levs`・joint tests の `(confounded)` の行は 1.35.0 で足した)。」 英語版も同様。
- README の表: emmeans の行に bias.adjust・counterfactuals・両辺の specs・mult.levs を足すなら「R の関数」列は変わらず (emmeans、ref_grid、summary.emmGrid、joint_tests)。新しい関数がないので表の行は増えない。

## 確認

- `npx tsc --noEmit -p tsconfig.json`: エラーなし。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (estimated-marginal-means.json の 38 項目を訳した。overload で
  キーが `emmeans#…` から `emmeans(0)#…` に変わったので、既存の訳を引き継いで直した)。新しく決めた用語:
  bias adjustment → 偏りの補正 (BCa の「偏りを補正」に合わせた)、counterfactual → 反事実、G-computation → G 計算。
- `node scripts/option-keys.mjs --write`、`node scripts/r-index.mjs` (変更なし)、`test/comparisons.json` に
  emmeans135 を 10 関数分追記。
- 全体の `npx vitest run`: 801 ファイル、8148 件成功・34 件 skip・失敗 0。

## コミットの一覧

- 18fb57ac bias.adjust と sigma (要約、refGrid/emmeans、regrid。実験 bias/specs/cf と oracle emmeans135)
- 120b5967 両辺の specs (EmmList、EmtrendsList、adjust)、multLevs、多変量応答の jointTests の項の順
- a7332148 jointTests の (confounded) の行 (showconf)、推定できる部分の丸めの残差の修正
- e814cc5c counterfactuals
- 0151badb 端の点検 (実験 4)、反事実の actual の水準を at から、sigma の繰り返しの警告
- 6dff35dd 日本語 API の訳、比較の台帳
- ee9385cc 実験の記録 (feat135-emmeans-log.md) と挙動の文書 (Choices 22〜31)
- (この報告のコミット)
