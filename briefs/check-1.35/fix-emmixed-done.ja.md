# 1.34.1 (修正のみ) emmeans と混合モデルの誤りの修正の報告

土台: dev/check-1.35 の 8038340c (作業開始時に `git log --oneline -3` で確認)。git は読み取りだけ (日本語 API の抽出
スクリプトが書き換えた他の分野のファイルを `git show HEAD:...` の出力で戻したのが唯一の書き込みへの使用)。差異 DB・
test/helpers・oracle・他の分野のファイル・CHANGELOG には触れていない。R・GPL のソース (lme4・emmeans・lmerTest・pbkrtest
を含む) は読んでいない (公開関数の出力と ?emtrends のヘルプだけ)。サブエージェントは起こしていない。試行錯誤の記録は
`experiments/check135-fixemmixed-log.md` (時系列、外れた試みも)。

## 要約

- 直した: BUG-emmixed-1〜13・15・16。BUG-14 は一部 (分離の警告。logit・cloglog のエラーと有限な係数の NaN の SE は残る)。
- 直す途中で見つけて直したもの: Kenward-Roger の df が 1 行の仮説で不安定 (θ の丸めで 2 → 1.86 や NaN)。
- fuzz の食い違いは 985 件中 302 → 188 件 (すべて既知)。新しい既知の違いの案 2 件 (NEW-fixemmixed-1・2)、未解明 1 件
  (y ~ A:x の joint_tests)。
- R の実験は 1 本 (`experiments/check135-fixemmixed-probe1.R` / `.json`、15 秒) とヘルプの表示 1 回。

## 誤りごとの結果

### BUG-emmixed-1 (`regrid` オプションの無視) — 直した

- `buildGrid` の最後 (nuisance の平均の後) で regrid を適用。emmeans・refGrid・jointTests が逆変換した予測を平均する (R と
  同じく平均の前)。emmGrid.ts から emmeans.ts の regrid を import すると循環で型検査器のオプション型の解決順が変わり、
  option-keys.mjs の生成するキーの並びが変わった (test/unknownOptions が落ちた) ので、emmeans.ts が読み込み時に
  `gridHooks.regrid` を設定し buildGrid がそれを呼ぶ形にした。emtrends は従来どおり自分で `regrid` を扱う。
- 付随して: 新しい尺度で値が定義域の外 (inverse リンクの負の平均の log) の行は推定不能 (SE・df も NA、R と同じ、#219)。
- 照合: fuzz の `regrid` つきの 42 件のうち、残る食い違いは #263 (下) と #298 (単一平均、D0848) だけ。回帰試験 #202〜#219。
- 残り: contrast.glm#263 (Gamma inverse、データのないセルの η が負): R は η < 0 を Inf に逆変換し、`regrid` で格子の全行を
  NaN にする (probe1 の neg)。rStats.js は 1/η。R を模倣しない → **NEW-fixemmixed-1** (下の案)。

### BUG-emmixed-2 (emtrends の `maxDegree > 1`) — 直した

- 次数ごとに 1 行 (以前は次数で平均していた)。R の点の取り方を ?emtrends と probe1 の deg で決めた: t = j − ⌊D/2⌋
  (j = 0..D、D = maxDegree)、次数 m は j = ⌊(D − m)/2⌋ からの m + 1 点の差分商 (差分表の各列の中央、2 つなら下)。
  D = 1 は従来どおり x0, x0 + h。差分は実際の刻みでの差分表で取る (変数に線形な列の高次の差分はちょうど 0)。
- "degree" は by 変数として最後 (R の列順: 平均の変数、by、degree。族は次数ごと)。specs か by が "degree" を名指すときは
  その指定どおり (emmeans123 の "~ degree | G")。specs "~ 1" では列 "1" を残す。入れ子では emmeans が連れてくる群の因子の
  後に degree (#454)。
- 照合: fuzz の emtrends の maxDegree > 1 の 24 件のうち、残る食い違いは #430・#458 (下) と #459 (D0839) だけ。probe1 の
  3 次モデルの傾きが 1e-10 で一致。
- 残り: #430・#458 はモデルの次数を超える傾きで、R は丸めの残り (1e-24、SE 3e-23) から t 比と p 値を出し、rStats.js は
  ちょうど 0 (t は NaN) → **NEW-fixemmixed-2** (R が不正確)。

### BUG-emmixed-3 ("contrasts are still on the ... scale") — 直した

- type によらず出し、平均化の注記の後に置く。対比が 1 つもない格子 (単一平均の "(nothing)"、D0848) にも、log・logit の
  尺度で "still on the log scale" を出す (R と同じ。以前は "Results are given on the log (not the response) scale.")。
- 照合: fuzz の注記はすべて一致 (下の BUG-4 と合わせて、注記の食い違いは 0 件)。

### BUG-emmixed-4 (調整の注記) — 直した

- 規則 (fuzz の 62 件と emmeans124 の入れ子の fixture で決めた): 族 (by 群) に 2 行以上 (推定不能な行を含む) あるときに
  出す。scheffe は族の階数が 2 以上のときだけ。数は最後の族の推定できる行の数 (1 未満は 1、tukey はその族の平均の数)。
  族が複数で、どれかに推定不能な行があるか行がないときは "varying numbers of tests/estimates" (tukey は "varying family
  sizes")。
- 最初の規則 (各行の数が違えば varying) は fuzz に合ったが、emmeans124 の入れ子 (推定不能な行のない 3 平均と 2 平均の族) で
  R は最後の族の数 ("family of 2"、"bonferroni method for 2"、"mvt method for 1") なので改めた。
- p 値と区間は変えていない (以前から一致)。

### BUG-emmixed-5 (平均化の注記) — 直した

- 平均した変数のうち 2 値以上のもの (因子と、`at` で 2 値以上の共変量。`at` で 1 水準にした因子は除く)。fuzz の 7 件一致。

### BUG-emmixed-6 (x ≈ 1000 で lmer が失敗) — 直した (尺度に依らない形)

- θ の最小化で X をその列空間の正規直交基底 Q (Householder QR) に置き換える。ML の逸脱度は列空間だけに依り、REML 基準は
  定数 log det(R'R) ずれるだけなので最小点は同じ。結果 (固定効果・SE・基準) は従来どおり X 自身で θ̂ において計算する。
  Q を使うのは X の列がほぼ共線のとき (QR の |R_kk| がその列のノルムの 1e-2 未満。列の単位によらない判定で、切片と
  1000 + N(0, 1) は 1e-3) だけ。最初は常に Q を使ったが、test/issue09・issue11 (lmer の σ をビット単位で比べる「以前と
  同じ」試験) が最後の 1 ulp で落ちたので、他のデータの当てはめはビット単位で変えないようにした。
- 照合: 前の実行の case 492 は θ 1.0889096397 (R 1.0889098)、REML 基準 19.192340476 (R 19.19234)。最終の実行の 12 件は
  すべて当てはまり、D0542 (lme4 の止まり方) の既知に入る (#647 は θ が 4e-5 ずれ、#841 は境界の 0 と R の 2.8e-11。正規直交
  基底での基準は rStats.js の θ の方が低い (3.5e-11、2.5e-12)。X 自身での基準は条件数のため 1e-9 程度の丸めがある)。
- 互換性: 共線に近い X の当てはめだけが変わる (以前は失敗していたもの)。

### BUG-emmixed-7 (単一平均の del.eff) — 直した

- k = 1 の del.eff の係数を NaN (R は NA)。fuzz #122・#198 一致。

### BUG-emmixed-8 (推定不能な行のある格子の regrid) — 直した

- 推定不能な行の D を muEta(NaN) でなく 0 にした (NaN が積を通じて全行の共分散に広がっていた)。fuzz の 9 件のうち 4 件
  一致、残る 5 件は単一平均の pairs (R の "(nothing)" 行、D0848) で、既知の理由を D0848 に付け替えた。

### BUG-emmixed-9 (y ~ A + B + A:x の jointTests) — 直した (y ~ A:x は未解明)

- 項の対比で、因子を除いた項がモデルの項にないとき、その因子は水準そのもの (identity)、差 (consec) でない。共変量は差の
  まま、少なくとも 1 つの変数は差を残す。A:x は全部の傾きで df1 = A の水準数。
- 照合: fuzz の 5 件一致。probe1 の joint で y ~ x + A:x、y ~ B + A:B、y ~ A + B + A:x が R と一致。
- 残り (未解明、実験 2 回): y ~ A:x (主効果なし) で R は A (2)・x (1)・A:x (2) を検定し、rStats.js は A:x (3) だけ。
  R の項の選び方を決められなかった。fuzz にはこの式はない。

### BUG-emmixed-10 (`null` 列) — 直した: 逆変換した帰無値が 0 でないとき (または `null` 指定) だけ。fuzz #226 一致。

### BUG-emmixed-11 (regrid の列名) — 直した: 新しい尺度への regrid の逆変換した推定値の名前を "response"。#376・#394 一致。

### BUG-emmixed-12 (flat) — 直した

- 平均しない行 (平均する変数がない) はデータのないセルでもその予測。データのないセルだけを平均する平均は NaN のまま
  (R の NA)。最初は「重みがすべて 0 なら equal」にしたが、#243・#276・#406 で R は NA だったので改めた。#385 一致。

### BUG-emmixed-13 (階数落ちの lmer の推定可能性) — 直した

- 列を落とした当てはめでは、emmeans のモデルを全部の列で作る (落ちた列は係数 0・分散 0、予測の完全なモデル行列
  (mixedFixedRows が返すようにした)、lm と同じ X の零空間の基底)。df の関数には保った列だけを渡す。glmer も同じ。
- 照合: contrast.lmer#860 一致、joint_tests.lmer#896 の項の行が一致。

### BUG-emmixed-14 (分離した glmer) — 一部直した

- 再現: 前の実行のデータはないので、A の 1 水準の応答がすべて 0 のデータを作った。probit は係数 −1e151、SE NaN、警告なし。
  logit・cloglog は "pwrssUpdate did not converge in (maxit) iterations"。lme4 (probe1 の sep) は有限の係数 (probit −6.30、
  SE 836。logit −28.7、SE 6.4e5 と lme4 の警告。cloglog −33.2)。
- 直したこと: 当てはめた平均が倍精度で 0 か 1 (binomial)、0 (poisson)、または固定効果が有限でないとき、警告
  "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"
  (glm の D0104 と同じ考え。lme4 は出さない)。probe1 のデータの probit の logLik は −14.7025276 (lme4 −14.7025285)。
  GlmerResult.warnings の TSDoc と日本語訳を直した。fuzz の glmer にこの警告が出る件はない。
- 残り: logit・cloglog のエラー (最初の罰則付き IRLS で収束しない。lme4 は当てはめを返す)、probit で有限な係数の SE まで
  NaN になること。PIRLS の収束判定に関わり影響が広いので手を付けていない。

### BUG-emmixed-15 (`(x || S)` の境界の局所解) — 直した

- 調べると (0, 0.1165) はそれ自体が局所最小 (θ1 方向の微分は内側で正) で、lme4 の (1.032, 0.300) がより低い別の最小。
  最初に「外した項を初期値に戻して再開」を試したが、Z の列を 2 のべきで割った単位 (ここでは x の列を 8 で) の (1, 0.93) から
  境界に戻った。lme4 の初期値 (データの単位で θ = 1) からは lme4 の最小に着く。
- 直し方: 最小点に 0 の対角要素があり Z の列を尺度変換したときは、lme4 の初期値からも最小化し、1e-8 (相対) より低ければ
  そちらを採る (失敗したら最初のまま)。mixedMinimiser.ts は変えていない (試した変更は戻した)。
- 照合: lmer#567 一致 (θ (1.0316231, 0.3002742)、REML 基準 119.83301)。

### BUG-emmixed-16 (空セルのある jointTests) — 直した ("(confounded)" 行は D0843 のまま)

- 各項の検定を、対比の張る空間のうち推定できる部分 (零空間の基底に直交する組み合わせ c'L) で行う (以前は推定できる行
  だけで、空セルがあるとほぼ全部の項が落ちた)。note "e"。
- 照合: joint_tests#353 (A・A:B・A:C・A:B:C が各 1 df、F と p が一致) と joint_tests.lmer#896。R の "(confounded)" 行は
  D0843 (未対応) のまま、既知の理由を書き換えた。#350 (x ≈ 1000) は R が A の平均を推定可能とする (D0839)。

### 途中で見つけて直したもの: Kenward-Roger の df (1 行)

- BUG-6 の変更の後、test/degenerate134b-emmeans の lmer(y ~ B + (1 | g)) (各水準 2 群) の df が 2 → 1.86 になった。θ は
  1e-15 で同じ。kenwardRogerAt を θ ± 1e-15 で評価すると 2・1.86・NaN。1 行 (ℓ = 1) では A1 = A2 = A (行列が階数 1) で
  式は 2 / A になるが、浮動小数では因子 1 − A2/ℓ と 1 − c2 B がともに A = 1 で消える。ℓ = 1 は 2 / A2 にした
  (`krDf`、src/models/kenwardRoger.ts)。

## 変えた src のファイル

- `src/models/emmeans.ts` (BUG-1 の一部・2・3・4・5・7・8・9・10・11・12・16: averageStage、contrast、emmSummary と
  adjustMessage、jointTestOf と estimablePart、jointTests、regrid、emtrends と degreeLast。未使用になった binom・factorial を削除)
- `src/models/emmGrid.ts` (BUG-1: buildGrid の regrid と gridHooks。BUG-13: mixedModel の全列のモデル)
- `src/models/mixedPredict.ts` (BUG-13: mixedFixedRows が完全なモデル行列と列名も返す)
- `src/models/lmer.ts` (BUG-6: minimisationColumns と最小化での Q。BUG-15: minimiseCriterionScaled の 2 つ目の初期値)
- `src/models/glmer.ts` (BUG-14: 分離の警告、GlmerResult.warnings の TSDoc)
- `src/models/kenwardRoger.ts` (krDf の ℓ = 1)
- `docs/ja/api/mixed-models.json` (GlmerResult.warnings の訳。抽出スクリプトが書き換えた
  `docs/ja/api/generalized-linear-models.json` は HEAD の内容に戻した: あなたの glm の TSDoc の変更による stale)

## 試験

- `test/fuzz135-emmixed.test.ts`: 直した誤りの KNOWN を外した (BUG-1〜13・15・16 の理由と、使われなくなった補助関数)。
  付け替え: regrid の単一平均の pairs を D0848 に、x ≈ 1000 の 2 件を D0542 の一覧に (anova.lmerModLmerTest を θ のずれ、
  emmeans.lmer を境界に追加)、JOINT_CONF を D0843 だけに。追加: NEW-fixemmixed-1 (contrast.glm)・NEW-fixemmixed-2 (emtrends)。
  `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts` は通る (90〜160 秒)。食い違い 188 件の内訳:
  D0542 系 52 (lmer とその後続)、D0555 系 51 (glmer)、D0848 35、D0836 11、D0843 3、D0839 3、D0550 3、D0565 2、D0672 4、D0560 3、D0104 1、
  D0087/D0471 1、NEW-emmixed-1 6・2 1・3 4・4 1・6 1・7 1・8 2、NEW-fixemmixed-1 1・2 2。
- `test/fix135-emmixed.test.ts` (新規、18 件): 直した各誤りを fuzz の記録した R の値 (experiments/fuzz135-emmixed.json の
  番号の件) と probe1 の値で確かめる。期待値はすべて R の出力から (BUG-6 の case 492 だけは前の報告に書かれた R の値
  1.0889098・19.19234)。
- 既存の試験: emmeans・混合モデル・guide・ordinal125・survival126・meta127・coxme など 42 ファイル 605 件がすべて通る。
- `npx tsc --noEmit -p tsconfig.json`: エラー 0。`node scripts/option-keys.mjs --dry-run`: 0 changed files。
- 全体の `npx vitest run`: 下の「全体の試験」。

## 互換性を壊す変更 (結果の値や形が変わる)

- emmeans・refGrid・jointTests の `regrid` が効くようになった (以前は無視: 値が変わる)。
- emtrends の `maxDegree > 1`: 行が次数ごとに分かれ (列 degree、by に degree)、傾きの点が R に合わせて変わった。
- emmSummary の注記 (still on、調整、平均化) の文面と順序。応答尺度の検定で sqrt リンクなどの `null` 列がなくなる。
- regrid(transform = "log" など) の後の type = "response" の列名が prob/rate から response に。
- 単一平均の del.eff が NaN。flat の重みで平均しないデータのないセルが値を持つ。
- jointTests: 主効果のない共変量を含む項の df1 と F (BUG-9)、空セルのあるモデルで項が戻る (BUG-16)。
- lmer: 階数落ちの当てはめの emmeans で推定不能なセルが NaN に (BUG-13)。x ≈ 1000 の当てはめが成功する。境界の局所解から
  lme4 の最小へ (BUG-15: θ・固定効果・すべてが変わる)。
- Kenward-Roger の 1 行の df (丸めの水準。不安定だった場合は大きく)。
- glmer: 分離したデータで警告が増える。

## 差異 DB に載せるべき事柄 (案)

**NEW-fixemmixed-1** (分類: r-inaccurate または design-choice、"Where R is inaccurate" の節。根拠: probe1 の neg、fuzz
contrast.glm#263)
- en: `| emmeans on a Gamma fit with the inverse link whose linear predictor is negative in cells of the reference grid (cells without data) | the back-transformed predictions of those cells are Inf (as if the predictor were 0), and with \`regrid = "response"\` every row of the grid is NaN (means NaN with finite standard errors) | 1 / η (a negative mean) and the regridded means |`
- ja: `| inverse リンクの Gamma の当てはめで、参照格子のセル (データのないセル) の線形予測子が負のときの emmeans | それらのセルの逆変換した予測が Inf (予測子が 0 であるかのように)。\`regrid = "response"\` では格子の全行が NaN (平均が NaN で標準誤差は有限) | 1 / η (負の平均) と regrid した平均 |`

**NEW-fixemmixed-2** (分類: r-inaccurate。根拠: probe1 の deg、fuzz emtrends#430・#458)
- en: `| emtrends with \`max.degree\` above the degree of the model in the variable | the trends of the higher degrees are rounding noise in some cases (estimates of 1e-24 with standard errors of 1e-23, and t ratios and p-values of that noise), exactly 0 in others | exactly 0 with standard error 0 (t ratio NaN): the differences are taken at the steps actually taken |`
- ja: `| モデルの変数についての次数を超える \`max.degree\` の emtrends | 高い次数の傾きが丸めの残りになる場合がある (推定値 1e-24、標準誤差 1e-23 と、その t 比と p 値)。ちょうど 0 の場合もある | ちょうど 0 で標準誤差 0 (t 比は NaN)。差分は実際に取った刻みで計算する |`

**glmer の分離の警告** (分類: design-choice。根拠: probe1 の sep)
- en: `| glmer on separated data (a level of a factor with every response 0) | no warning; stops at a finite point (probit −6.3 with standard error 836, logit −28.7 with 6.4e5) | the warning "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)", the fixed effect where the minimisation ended (−1e151 for probit, standard errors NaN); logit and cloglog fail ("pwrssUpdate did not converge in (maxit) iterations") |`
- ja: `| 分離したデータ (ある因子の水準で応答がすべて 0) の glmer | 警告なし。有限の点で止まる (probit −6.3、標準誤差 836。logit −28.7、6.4e5) | 警告 "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"、最小化の止まった所の固定効果 (probit で −1e151、標準誤差 NaN)。logit と cloglog は失敗する ("pwrssUpdate did not converge in (maxit) iterations") |`
- logit・cloglog の失敗は rStats.js の未対応として別項 (D1000 型) にするか、直すまでの注記にするかの判断が要る。

**既存項目への補足**
- D0848: 単一平均 (`~ 1`) の対比で、regrid() した格子の pairs でも R は "(nothing)" の NA 行と "still on the <scale> scale"
  の注記を出す (regrid#371・#374・#377・#389・#409)。rStats.js は 0 行で、注記は R と同じになった。
- D0843: 空セルのある joint_tests で、rStats.js は R と同じく各項の推定できる部分を検定するようになった ("e")。違いは
  "(confounded)" 行だけ。
- D0542: x ≈ 1000 の lmer (#647・#841) で、X が悪条件なため lme4 の基準の評価に 1e-9 程度の丸めがあり、平らな最適点の近くで
  θ が 4e-5 ずれる (境界では 0 と 2.8e-11)。
- 未解明 (DB には載せない): y ~ A:x (主効果なし) の joint_tests で R は A (2)・x (1)・A:x (2)、rStats.js は A:x (3)。

## CHANGELOG に書くべき事柄 (案、英語)

- `emmeans`, `refGrid`, `jointTests`: the option `regrid` now regrids the reference grid before the averaging, as R (it was accepted and ignored).
- `emtrends` with `maxDegree > 1`: one row per degree (the factor `degree`, a `by` variable after the others unless `specs` or `by` name it) at R's points (the divided difference over the m + 1 points centred as R's); the trends were averaged over the degrees.
- `emmSummary`: R's annotations: the note that contrasts are still on the link scale with either type, after the averaging note; the adjustment's "varying numbers of tests", "for 1 tests" and no Scheffé note of rank 1; the averaging note lists covariates given several values in `at` and not factors given one level; the column `null` only where the back-transformed null is not 0.
- `regrid`: a non-estimable row no longer makes every standard error NaN; a value outside the new scale's domain is NA; the back-transformed estimate of a new scale is named `response`.
- `contrast`: `del.eff` of a single mean is NaN (it was the mean itself).
- `emmeans` with `weights: "flat"`: a row that is not averaged is its prediction also in a cell without data (it was NaN).
- `jointTests`: a factor whose complement in a term is not a model term is tested by its levels (the term `A:x` of `y ~ A + B + A:x` has every slope); a term with a non-estimable part is tested on its estimable part (note `e`) instead of being left out.
- `emmeans` of an `lmer`/`glmer` fit with dropped columns (rank deficiency): cells that are not estimable are NaN (they had the prediction of the kept columns).
- `lmer`: with nearly collinear fixed-effects columns (an intercept and a covariate near 1000) θ is minimised in an orthonormal basis of the columns, so that the minimisation no longer fails; a minimum on the boundary is compared with the minimisation from lme4's start (θ = 1 in the units of the data), which can be lower (`y ~ x + (x || S)`).
- `glmer`: a warning when the fitted means reach 0 or 1 (separated data, no finite estimates).
- `kenwardRoger`: the df of a single row is computed as 2 / A₂ (the general formula lost its digits there: 1.86 or NaN for 2).

## 全体の試験

- 最終の `npx vitest run` (252 秒): 800 ファイル中 793 通過、落ちたのは 7 ファイル 6 件で、どれもこの作業によらない:
  - `test/fuzz135-{descdist,emmixed,meta,models,survival}.test.ts`・`test/fuzz135-realdata.test.ts`: 環境変数なしでは
    fixture (test/fixtures/fuzz135.json) にまだない (realdata は実験自体がない)。
  - `test/differences.test.ts` ("every entry is reviewed"): 作業中の差異 DB の未レビューの項目 (触っていない)。
- 最初の全体の実行では、これに加えて私の変更による 3 件が落ちたので直した: test/issue09・issue11 (lmer の σ のビット単位の
  比較: Q を共線のときだけにした)、test/unknownOptions (import の循環をフックにした)。経緯は記録の 4 節。
