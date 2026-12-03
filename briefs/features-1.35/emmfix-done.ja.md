# 1.35.0 emmeans の未解明 4 件 (emmfix): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/emmfix` (ブランチ dev/emmfix-1.35、土台 `e132231d`)。
push・tag・Issue はしていない。差異 DB・CHANGELOG・README・ROADMAP は変えていない (下に案)。
`experiments/emmixed135-chatgpt-answer.md` の「Claude の照合」は、もう 1 体 (mixfix) と同じ所に書くと統合で衝突するので
書いていない。項目 1〜4 の照合は `experiments/feat135-emmfix-log.md` の末尾の表 (下の「結論」と同じ) を写せばよい。

クリーンルーム: R・GPL パッケージのソースは読んでいない (答えの文章、R の出力、`@linfct`・`@nbasis`・`est.fcns`・
`@model.info$nesting` などの公開の値、ヘルプ (emmeans・ref_grid・joint_tests・test.emmGrid・estimability の
nonest.basis) だけ)。答えに出てくる URL は開いていない。実験はすべて `scripts/r-experiment-check.mjs` を通し、
x86_64 の R (rstats-oracle-amd64:4.6.2、`--network none --memory 1200m`) で流した。

## 結論 (項目ごと)

| 項目 | 答え | R との照合 | 実装 |
|---|---|---|---|
| 1 NEW-emmeans-2 (反事実と事前の重みの SE) | aᵢ = wᵢ (g⁻¹)'(ηᵢ) / (Σ_G w / \|G\|)、L_G = Σ aᵢ Xᵢ (/\|G\|) | **合わない**。1/\|G\| ありで glm (poisson・binomial) の最初の反事実の水準 (G = g1) の 3 行だけ R と 10 桁一致、他の 6 行と lm は全行不一致。1/\|G\| なしは \|G\| 倍で全滅 | しない (デルタ法の SE のまま、Choice 34) |
| 2 NEW-emmeans-3 (lmer の (confounded) の df2) | 全対比の同時検定の df2 を引き継ぐ、2 桁に丸める | **合う** (全対比 = グリッドの consec 対比の同時検定。pairs は 6.12、eff は 6.73 と基底で変わる)。違いの原因は推定できる部分の基底: R は M = L N の Householder QR の完全な Q の後ろの列 (consec の行の順 c2, c3, c4, c1)、rStats.js は単位ベクトルの射影 (c1..c4) | **した**。6.5189 (R 6.52)、別の当てはめ 6.5576 (R 6.56)。丸めは模倣しない |
| 3 y ~ A:x の joint_tests | 交互作用に含まれる変数も単独の行に、共変量は x̄ ± 1 | **合う** (y ~ A:x で A・x・A:x、2・1・2 df)。ただし主効果のある因子があると共変量は入れ子 (下の 4) になり単独では検定しない (y ~ A + B + A:x は A・B・A:x 3 df)。並びは変数の数、次にグリッドの順 (y ~ A:x + B は A, x, B, A:x) | **した** |
| 4 NEW-emmixed-6 (proportional と at の 2 値) | at の 2 値は等しい重み、因子の水準の間は度数比例 | **x は合う、因子は違う**: R は x が 2 値以上のとき項の規則で入れ子 (x %in% A) と見なし (R の NOTE が出る)、度数は入れ子の中 (A の各水準の中の B の度数 = cells と同じ) で数える。y ~ A + B + B:x (x %in% B) の A の平均は B の周辺度数 | **した** (outer も同じ。因子の入れ子の outer も実験 5 で R と一致) |

## 変えたもの (src)

- `src/models/emmGrid.ts` `detectNesting`: 項の規則で、グリッドで 2 つ以上の値をとる共変量も因子として数える
  (R の `y ~ A + A:x` の x %in% A、`y ~ x + A:x` の A %in% x。x が 1 値・`y ~ A:x` では入れ子なし)。共変量を含む
  入れ子はデータの組み合わせで行を落とさない (グリッドの値)。
- `src/models/emmeans.ts`:
  - `averageStage`: "proportional" と "outer" の度数・周辺度数を、平均する入れ子の変数の (残す) グループの因子の
    水準ごとに数える。
  - `jointTests`: 検定する効果 = 項に含まれるグリッドの変数 (2 値以上、by 以外) の組すべて。入れ子の変数は
    グループの因子と合わせ、その大きさ・グリッドの順で並べる。1.34.1 の「補集合が項でない因子は水準そのもの」の
    規則 (BUG-emmixed-9) は入れ子で置き換えた (同じ検定になる)。`by` は入れ子に関わらない変数なら許す
    (`nestedTermTest` を by の群ごとに)。入れ子の・グループの因子の by は従来どおりエラー (R は NA の行だけ)。
  - `estimablePart`: c を M の Householder QR の補空間から作る。
- `src/models/emmLinalg.ts`: `householderComplement` (LINPACK の符号の慣例)。
- TSDoc: `RefGridOptions.nesting`、`emmeans` の重みの段落、`jointTests`、`JointTestsOptions.by`。日本語の訳 4 件
  (`docs/ja/api/estimated-marginal-means.json`)。新しい export の関数はない (`householderComplement` は内部の
  モジュール emmLinalg の export で、公開の入口からは出ない)。

## Choices (oracle/emmeans-behaviour.md の「Choices of 1.35.0, emmfix」、推奨どおりに決めた (ユーザーの確認待ち))

- 29・30 を更新 (29: 答えを確かめたが合わない、30: df2 は consec の同時検定、推定できる部分は R と同じ作り方)。
- 33 共変量の入れ子と入れ子の中の重み (R と同じ。outer も。by は入れ子に関わらない変数だけ。cov.keep の共変量の
  入れ子はデータの組み合わせを使う: R と未照合)。
- 34 反事実の重みつきの SE はデルタ法のまま (R の規則は説明できない)。
- 35 推定できる部分は Householder の補空間 (R と同じ)。推定できない方向が 2 つ以上のとき、R の零空間の基底は SVD
  (nonest.basis のヘルプ) で再現しないので、項の df2 がわずかに違いうる (例で 67.02 と 67.07)。df2 の 2 桁・F の
  3 桁の丸めは模倣しない。
- 36 jointTests の効果は R の規則 (上)。

## 試験

- `test/emmeans135.test.ts` に describe「emmfix」(7 件): 14 の joint tests の表 (項・by・df1 は完全一致、F は R の
  3 桁の丸め 5e−4、p 2e−3)、階層の並び 2 件、入れ子の検出 5 件 (入れ子・行数・平均と SE 1e−10・注記・pairs の
  ラベル)、重み 8 モデル × 5 種 (1e−10)、因子の入れ子の outer など (1e−12)、lmer の df2 3 当てはめ (R の 2 桁に対して
  0.005 以内) と ubds (A:B:C だけ 0.06)、反事実の重みつきの推定値 (1e−8、SE は重みなしだけ)。
- fixture: `oracle/emmeans135.R` に実験 1〜5 の写し (`oracle/_emmeans135-emmfix1.R`〜`5.R`) を足して
  `sh scripts/oracle.sh emmeans135` で作り直した (x86_64)。既存の節は同じ値 (mvt の乱数の p 値 `specs.consec_two`
  と時間 `edge.cf_big_time` だけ変わる。試験は既存の許容で通る)。
- `test/fix135-emmixed.test.ts`: probe 1 に y ~ A:x を足した (コメントの「未解明」を削除)。
- `test/fuzz135-emmixed.test.ts`: KNOWN の NEW_PROP (NEW-emmixed-6) を削除。JOINT_CONF の理由から df2 の部分を
  消した (F の丸めは残るので KNOWN は残す)。
- `test/emmeans124edge.test.ts`: 階層の並びの期待値を R の順 (実験 3: country, trt, x, country:state,
  country:state:city) に直した (1.24.0 の期待値は rStats.js 自身の順で、R の値は記録できていなかった)。尺度の試験は
  項の名前で比べるように (x × 1e300 では x̄ ± 1 が同じ数になり x の行がない: 1.35.0 の前から)。

## 端の点検

点検済み: 尺度 (x × 1e±300・1e150 と at も同じ倍率、y × 1e±300: 入れ子の重みの平均が 2e−16 で不変)、6 変数の
交互作用 1 項 (63 の効果、0.14 s)、推定できない方向 1 つ (2 当てはめ、境界と境界でない) と 3 つ (ubds)、
因子の入れ子の outer/proportional/cells/equal。fuzz135-emmixed は全件 (KNOWN 以外) 一致。

未点検: 重み 0 の事前の重みと入れ子の重み (例では equal も含め平均が NaN: 0 の観測を落とすと当てはめが退化。R と
未照合)、cov.keep の共変量の入れ子、glmer・順序のあるモデルでの共変量の入れ子、emtrends で at に複数の値を与えた
入れ子 (R は入れ子を検出するはず、未照合)、入れ子の by の F の R との照合は 1 件 (y ~ A + B + A:x、by B)。

## 残ったもの

1. **NEW-emmeans-2** は未解明のまま (答えの規則を含め候補 4 つ + 構造つきの当てはめ 1 つ、実験 2 回。記録は log 2.4)。
   答えの式は glm の最初の反事実の水準の行だけ R と一致し、lm ではどの行も合わない。R の SE はその推定値の
   デルタ法の SE ではない。
2. 推定できない方向が 2 つ以上の lmer の df2 (R の SVD の零空間の基底): 再現しない (Choice 35)。
3. R の joint_tests の注記 "d" (行の簡約。y ~ A:x で 3 点のとき) を rStats.js は出さない (今回の範囲外、以前から)。
4. emmTest(joint) は推定できない行があると NaN ("nonEst") だが、R の test(joint = TRUE) は推定できる部分で値を返す
   (note "e"、consec・pairs・eff で確認)。範囲外、以前から。差異 DB の確認が要る。

## 差異 DB の案

- **D1047** (jointTests の (confounded)) の書き換え: lmer の df2 の部分を「R と同じ (全対比 = consec の同時検定の
  df2)。R は df2 を 2 桁、F を 3 桁に丸め、(confounded) の F を丸めた F から作る (模倣しない)。推定できない方向が
  2 つ以上のとき、R の零空間の基底 (SVD) によって項の df2 がわずかに違う」に。
  - en: `- **(confounded) rows.** rStats.js computes the F of the "(confounded)" row of `jointTests` from unrounded F values; R from its F values rounded to 3 decimals (differences up to about 2e−3). Its df2 is, as R's, that of the joint test of the consecutive contrasts of the grid; R rounds df1 and df2 to 2 decimals. With several non-estimable directions the df2 of a term depends on the basis of the null space, which R takes from a singular-value decomposition and rStats.js does not reproduce (67.07 against R's 67.02 in an example). Where R fails ("numbers of columns of arguments do not match": two or more empty cells in some models, a response × 1e−300) and where it gives NaN (× 1e300) rStats.js gives the tests.`
  - ja: `- **(confounded) の行。** rStats.js は `jointTests` の "(confounded)" の行の F を丸めない F から計算します。R は 3 桁に丸めた F から計算します (差は最大 2e−3 程度)。df2 は R と同じく、グリッドの隣接対比 (consec) の同時検定のものです。R は df1・df2 を小数 2 桁に丸めます。推定できない方向が 2 つ以上あるとき、項の df2 は零空間の基底によって変わり、R はそれを特異値分解から取るため rStats.js は再現しません (例で 67.07 と R の 67.02)。R が失敗する所 ("numbers of columns of arguments do not match": 一部のモデルで空のセルが 2 つ以上、応答 × 1e−300) と NaN を返す所 (× 1e300) でも、rStats.js は検定を返します。`
- **反事実 (NEW-emmeans-2 の項目)** の文末に追記: en `R's SEs were checked against a rule read from its source by an outside reader (the prior-weighted mean of the gradients): it gives R's SEs for the rows of the first counterfactual level of glm fits only.` / ja `外部の読み手が R のソースから読んだ規則 (事前の重みで重み付けた勾配の平均) と照合しましたが、R の SE と一致するのは glm の最初の反事実の水準の行だけでした。`
- **NEW-emmixed-6・y ~ A:x** は解けたので差異 DB に載せない (今は DB にない: fuzz の KNOWN だけだった)。
- 新項目の候補 (意図的な違い、小): 「入れ子に関わる `by` (入れ子の因子・グループの因子) の jointTests はエラー
  (R は NA の行)」は 1.24.0 からの Choice。DB にあるか統合で確認。

## CHANGELOG の案 (英語)

- Fixed: `refGrid` and the functions built on it detect, as R, the nesting of a covariate with two values or more in the grid in an interaction without its main effect (`y ~ A + B + A:x` with `at: { x: [..2 values] }` has x %in% A), and `emmeans`' `"proportional"` and `"outer"` weights count the frequencies within the nests: the means of A had B's marginal frequencies instead of each level's own (R's).
- Fixed: `jointTests` tests every set of the grid's variables within a term, ordered as R (`y ~ A:x` tests A, x and A:x; it tested A:x with 3 df); `by` is allowed with nesting when no `by` variable is nested or groups a nested one.
- Fixed: the df2 of `jointTests`' "(confounded)" row and of terms with non-estimable contrasts for lmer fits: the estimable part is made as R's (6.52 where it gave 6.29).

## README・ROADMAP の案

変更なし (新しい関数・オプションはない)。

## 確認

- `npx tsc --noEmit -p tsconfig.json`: エラーなし。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0。
- `node scripts/option-keys.mjs --dry-run`: 変更 0。
- `node scripts/r-index.mjs`: docs/r-functions.md は変わらない。
- 全体の `npx vitest run`: 833 ファイル、8895 件成功・34 件 skip・失敗 0 (その後の試験名・コメントの変更の後に関係する 3 ファイル 92 件を再実行して成功)。
- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts`: 成功 (NEW_PROP を消した後)。

## コミットの一覧

- 7b0ea4c4 emmeans: 共変量の入れ子と入れ子の中の重み (NEW-emmixed-6)、jointTests の効果を R の規則で (y ~ A:x)、推定できる部分を Householder QR から (lmer の (confounded) の df2、NEW-emmeans-3)。実験 feat135-emmfix 1〜5、oracle、試験、挙動の文書、訳
- (この報告のコミット)
