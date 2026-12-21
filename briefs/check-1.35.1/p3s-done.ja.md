# 1.35.1 P3s の報告: tests 分野の群 A の残りと BTm ほか 5 関数 (2026-12-05)

土台 a39fb00c (確認済み)。私はコミットしていない。**注意**: 作業中に別のコミット 4e402810 (p3q の試験の分割) が入り、私の src の
3 件 (src/htest/aov.ts・polycor.ts・tableTests.ts の修正 1〜3) がそこに含まれた。その回帰の試験 `test/check1351Fixes-p3s.test.ts` は未追跡のまま。docker は `p3s-*` だけ。R はすべて標準入力。記録は `experiments/check1351-p3s-log.md`。
p3q の変更 (test/ の fuzz 試験の分割、test/helpers/、mvt.ts・dunnett.ts・mcreg.ts・mixed*.ts) には触れていない。照合はすべて `FUZZ_FROM_EXPERIMENTS=1`。

## 0. 照合の許可 (scripts/r-experiment-check.mjs)

- polycor 0.8.2・lawstat 3.6・coin 1.4.6・car 3.1.5・BSDA 1.2.2・epitools 0.5.10.1 が 2 つのイメージにあることを確かめ、ALLOWED_PACKAGES と
  REFERENCE_FUNCTIONS (getNamespaceExports から base 系と coin のクラス・メソッド表を除いたもの) に足した (コメントに理由と日付)。
  名前のぶつかり: 全部足すと既存の実験で 29 件の違反 (car の S、coin の exact・covariance・size、lawstat の cd) が出たので、その 5 つを
  外した。全 `experiments/*.R` と `experiments/repro/*.R` が検査を通る。
- **free1way はパッケージではなく R 4.6 の stats の関数** (`environmentName(environment(free1way))` が "stats"。rfree1way・
  power.free1way.test も)。既存の照合 (oracle/guide11.R など) も同じ stats のもの。許可の追加は不要で、乱数照合をした (2 節)。

## 1. 群 A の残り 7 関数 (`fuzz1351-tests-htestA2`)

- 関数とケース数 (種 4 つ 1351201〜04、1 要因ずつ、largeN 各 1): polychor 66、polyserial 65、brunnerMunzelTest 89、lblTest 88、
  leveneTest 72、zTest 522、oddsRatio 121 (計 1023)。R 約 90 秒。試験 0.7 秒。
- 種ごとの新しい種類 (KNOWN なしの初回): 1351201: 11、02: 8、03: 4 → 片づけの後 0、4 つ目の種 1351204: 新しい種類 1 (既知の原因)、
  KNOWN 外 0。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3s.test.ts`、R の値 `experiments/check1351-p3s-fixes1.{R,txt}`):
  1. **zTest**: データが既知の標準偏差よりはるかに大きい (1e300 と sigma 0.5) と z が ±Infinity (BSDA は有限の -3.56e300)。共通の尺度で
     標準誤差が正規数の範囲を割っていた。そのときだけ z を標準偏差だけの尺度で計算し 2 の冪を戻す (src/htest/aov.ts)。
     **深刻度: 極端な入力**。
  2. **lblTest**: 観測のある行が 1 つでスコアを与えたとき (や 1 行の表で列スコアを与えたとき)、Suu が丸めで 0 にならず Z 1.1e-16 や 0 を
     返していた (同じ種類のほかの表はエラー、coin は -Inf)。観測のある行・列のスコアそのものが異なるかで判定 (src/htest/tableTests.ts)。
     **深刻度: 極端な入力** (Z が定義されない表)。
  3. **polychor**: 2 行未満かつ 2 列未満の表で両方の警告を出していた。polycor は行の警告だけ (37 件で確認) (src/htest/polycor.ts)。
     **深刻度: 警告・文言**。
- **R の誤り・不正確 (KNOWN)**: 既存 D0401 (sigma ≤ 0)、D0275 (1e±300: z.test・leveneTest)、D0296 (polyserial の 1e300、1e-300 でも
  R が "function cannot be evaluated")、D0133 (ML・std.err の最適化。2 x 2 の表 #25 で R の ML の負の対数尤度が rStats.js より 1.4e-9 高い、
  `check1351-p3s-polychorml1.{R,txt}`)、D0436 (1 値の標本)、D0493 (スコアが変わらない表)、D0061 (fisher)・D0066 (midp)・D0158 (midp の
  uniroot の失敗)・D0068 (epiR の score の 0.1% 刻み)。推定値の KNOWN は「p 値が一致し推定値と区間だけが違う」ことを rStats.js を
  呼び直して確かめる。新:
  - NEW-htestA2-1: BSDA は片側の区間の開いた端を NA で返す (rStats.js は ±Inf。TSDoc と test/anova.test.ts に既出、差異 DB にはない)。
  - NEW-htestA2-2: epiR の epi.2by2 は空の行・列のある表 (と [[0, 150], [1, 1]] の "object 'ceval.p' not found") で止まる。
  - NEW-htestA2-3: polyserial の定数の x で polycor は "the standard deviation is zero" と警告して止まる。rStats.js は rho NaN。
  - NEW-htestA2-4: polyserial の ML と std.err で相関が polycor の境界 0.9999 に止まる 3 値: polycor の差分の Hessian が特異で止まる。
  - NEW-htestA2-5: 2 段階の polychor が ±1 近く (ほぼ空の行・列のある表) で、rho の尤度が 1e-13 の相対で平らな区間
    ([0.9688, 0.9754] など) の別の点で両者が止まる。case 950 では polycor の点が最大より 3.6e-6 低い ("NaNs produced")。
    `check1351-p3s-polychor2s1.{R,txt}`。
- 差異 DB の案:
  - NEW-htestA2-1 (deliberate、新) (英) "`zTest` reports the open end of a one-sided interval as -Infinity or Infinity; BSDA's `z.test`
    reports NA." / (日) 「`zTest` は片側の区間の開いた端を -Infinity・Infinity で返す。BSDA の `z.test` は NA。」
  - NEW-htestA2-2 (r-fails、新) (英) "`oddsRatio(method: \"score\")` of a table with an empty row or column: epiR's `epi.2by2` stops
    (\"missing value where TRUE/FALSE needed\", or \"f() values at end points not of opposite sign\"); rStats.js gives the estimate NaN
    and the interval [0, Infinity]." / (日) 「空の行・列のある表の `oddsRatio(method: \"score\")`: epiR の `epi.2by2` は止まる。rStats.js は
    推定値 NaN、区間 [0, Infinity]。」
  - NEW-htestA2-3 (r-fails、新) (英) "`polyserial` with a constant x: polycor warns \"the standard deviation is zero\" and stops; rStats.js
    returns rho NaN." / (日) 「定数の x の `polyserial`: polycor は警告して止まる。rStats.js は rho NaN。」
  - NEW-htestA2-4 → D0133 に追記 (英) "With three observations the ML correlation can stop at polycor's bound 0.9999, where its
    finite-difference Hessian is singular and polyserial stops (\"system is exactly singular\"); rStats.js returns rho 0.9999 with
    NaN variances." / (日) 「3 個の観測で ML の相関が polycor の境界 0.9999 に止まると、差分の Hessian が特異で polyserial は止まる。
    rStats.js は rho 0.9999 と NaN の分散を返す。」
  - NEW-htestA2-5 → D0133 に追記 (英) "The two-step `polychor` of a table with an almost empty row or column: the likelihood in rho is
    flat to 1e-13 relative over an interval near +-1 (0.9688 to 0.9754), and polycor's and rStats.js's estimates are different points of
    it; polycor's can be 3.6e-6 below the maximum (with \"NaNs produced\")." / (日) 「ほぼ空の行・列のある表の 2 段階の `polychor`:
    rho の尤度が ±1 近くの区間 (0.9688〜0.9754) で 1e-13 の相対で平らで、polycor と rStats.js の推定値はその別の点になる。polycor の点は
    最大より 3.6e-6 低いことがある。」
  - D0275 の一覧は z.test・leveneTest とも既出。D0296 に "and around 1e-300, where polycor stops (\"function cannot be evaluated at
    initial parameters\")" / 「1e-300 付近では polycor が止まる」を追記。
- exempt に入れたもの: combos 16 (zTest の sigmaX と sigmaY を与えた組で optionsCombined = no はありえない)。要因の表: brunnerMunzelTest・
  leveneTest・zTest の軸から largeN を外し (配列の外で 1 件)、polyserial と同じ標本の forbidden を付けた。lblTest の軸を constant・single・
  smallN・optionsCombined、oddsRatio を constant・smallN・optionsCombined に (度数の表に NA・尺度・外れ値はない)。lblTest の alternative、
  leveneTest の center、oddsRatio の method の不正な文字列を error の水準 (rep "nonsense") に。
- 網羅 (この 7 関数): 未照合 7 → 0、組は全部 0 (pairs 0/79〜0/930、zTest の 3 個の組 0/859)。

## 2. free1way の 4 関数 (`fuzz1351-tests-htestA2fw`) — 途中 (試験は it.skip)

- 関数とケース数 (種 3 つ 1351211〜13、1 要因ずつ、largeN 各 1): free1way 174、free1waySummary 80、free1wayConfint 103、rfree1way 143
  (計 500。rfree1way は行の種を input.seed に記録し、試験は setSeed してから呼ぶ)。R 約 25 分 (MPL_Jeffreys は 60 個の異なる値で R の
  最適化が 30 秒を超えたので、MPL_Jeffreys のケースは群あたり 3〜6 値にし、1 ケース 60 秒の setTimeLimit を付けた)。
- 種ごとの新しい種類 (KNOWN なしの初回): 1351211: 17、12: 9、13: 5 (計 33 種類)。**片づけは途中**: KNOWN は D0942 (置換の区間: mu ≠ 0 の
  置換統計量が R と違う。case 266 で R の上限 3.746 での rStats.js の Perm Z は −1.11、p 0.27) の 1 件だけ。試験は `it.skip` (理由をコメントに)。
- **直したもの**: 6. **free1way の exact**: 重み 1e8 で exact の分布を重みで展開してメモリが尽きた (試験のワーカーが SIGABRT)。重みの合計が
  60 を超えるときも "cannot compute exact permutation distribution in free1way" と警告して計算しない (R も同じ警告) (src/htest/free1way.ts)。
  回帰の試験 `test/check1351Fixes-p3s.test.ts`。**深刻度: 極端な入力**。free1way を使う既存の試験 8 ファイル 146 件は通る。
- 残りの種類 (次の担当へ。代表は `FUZZ_FROM_EXPERIMENTS=1 FUZZ_SUMMARY=<dir> npx vitest run test/fuzz1351-tests-htestA2fw.test.ts` の
  要約。it.skip を外して流す): rfree1way の allocRatio 0.5 で rStats.js が「大きさが正の整数でない」とエラー、R は値 (26 件)、
  prob と blocks・strata_ratio を与えたときの y・groups の並び (17 件 + 1 件、R の乱数の使い方の違いの疑い)、R の "NA/NaN gradient
  evaluation" (単一値・重み・Surv、14 件)、MPL_Jeffreys TRUE で rStats.js が "unbounded" のエラー (13 件、D0948 の種類)、nbins 0 と Surv で
  の nbins (rStats.js はエラー、R は値)、summary の R の dgesv の特異 (11 件)、confint の Rao・OVL・AUC の 1e-6〜1e-4 の差、分離
  (D0993 の種類)、pExact の NaN (重み 0 と小数の重み)、ほか 1 件ずつの種類。
- 網羅: fn-map.json に summary.free1way・confint.free1way・rfree1way (alloc_ratio・strata_ratio の名前) を足した。4 関数とも未照合の関数から
  外れた (ただし照合の試験は skip 中)。free1way の組 15、rfree1way の組 30 が未照合 (optionsCombined = no との組、strataRatio given)。

## 3. BTm ほか 5 関数 (`fuzz1351-regression-btm`)

- 関数とケース数 (種 4 つ 1351501〜04、1 要因ずつ、largeN 1): btm 100、btAbilities 66、qvcalc 66、worstErrors 66、countsToBinomial 21
  (計 319)。R 約 1 分。試験 2 秒。
- 最初の実行の誤り: R に全選手を水準に渡していた (rStats.js の既定は試合に出た選手、TSDoc どおり)。水準を与えないケースは R にも出た選手
  (と x) だけを渡すよう実験を直した。
- 種ごとの新しい種類 (KNOWN なしの初回): 1351501: 10、02: 6、03: 5 → 片づけの後 0、4 つ目の種 1351504: KNOWN 外 0。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3s.test.ts`、`check1351-p3s-fixes2.{R,txt}`、`check1351-p3s-btmsat1.{R,txt}`):
  4. **btm の飽和**: 共変量の数が試合に出た選手の数 − 1 以上だと BTm は "Player ability saturated - equivalent to fitting separate
     abilities." と警告し (ランダム効果つきでも)、glm の係数を返す (sigma は 0.1 と報告)。rStats.js にこの規則がなく、別の警告と、
     2 選手で sigma 0.1027 の PQL を返していた。警告を合わせ、ランダム効果つきでは glm の当てはめと sigma NaN に (src/models/bradleyterry.ts)。
     **深刻度: 特定の条件だけ** (選手が少ない共変量のモデル)。
  5. **qvcalc**: log q の Gauss-Newton は 0 以下の準分散に届かず、境界で止まっていた (case 73: q1 = 9e-12 で二乗和 0.0615、qvcalc は
     0.0994 で 0.0581。ほかに qvcalc が負の準分散で相対誤差 3e-11 のところ 1e-5)。log 尺度の解から、q そのもの (最大の値を単位に) で
     q_i + q_j > 0 の範囲の Levenberg-Marquardt を続ける (二乗和が下がる歩だけ取るので前より悪くならない)。負の準分散の quasiSE は NaN
     (qvcalc と同じ)。**深刻度: 特定の条件だけ** (試合の少ない選手のある当てはめ)。
- **R の誤り・不正確 (KNOWN)**: D0104 (分離: rStats.js は警告、両方とも反復が止まった点。BTabilities の分散は R 0、rStats.js NaN。R の
  BTabilities はそれで止まる)、D0104 の種類 (両方とも反復の上限で止まる、home と cauchit の 2 試合)、D0786 (qvcalc の最適化、1.5e-6)。新:
  - NEW-btm-1: 飽和したランダム効果のモデルで BTm は sigma 0.1 (当てはめていない値) を報告し、BTabilities の分散にそれを入れ、x が 1 から
    遠いと止まる ("the leading minor of order 1 is not positive")、qvcalc も止まる ("no valid set of coefficients has been found")。
  - NEW-btm-2: 1 選手の表の countsToBinomial で BradleyTerry2 が止まる ("r > n and repeats.allowed=FALSE")。rStats.js は対なし。
  - NEW-btm-3: x が 1e-292 付近で R の x の係数の分散 (約 1/x^2) があふれ se Inf。1e±300 で R の BTabilities が止まる。x が 1e8 付近で
    qvcalc の対比の分散 V_ii + V_jj − 2 V_ij が桁落ちし qvcalc が止まる ("not all contrasts have positive variance"。rStats.js の値も同じ
    桁落ちのもので、深くは確かめていない)。
  - NEW-btm-5: 共変量 1 つの能力 (共分散の階数 1) の qvcalc で R が止まる。rStats.js は最小二乗の解を返す。
  - NEW-btm-6: 試合のない選手を含む levels: その能力は推定できない (BTm の係数 NA)。BTabilities は分散 0、rStats.js は NaN。
- 差異 DB の案:
  - NEW-btm-1 (r-inaccurate、新) (英) "`btm` with player covariates that saturate the abilities (at least as many as the players of the
    contests less one) and random effects: BTm reports sigma 0.1 for what is the glm's fit, uses it in BTabilities, and can stop there
    or in qvcalc; rStats.js gives the glm's fit with sigma NaN and BTm's warning \"Player ability saturated\"." / (日) 「選手の共変量が
    能力を飽和させる (試合に出た選手の数 − 1 以上) ランダム効果つきの `btm`: BTm は glm の当てはめに sigma 0.1 を報告し、BTabilities に
    使い、そこや qvcalc で止まることがある。rStats.js は glm の当てはめ、sigma NaN、BTm と同じ警告。」
  - NEW-btm-2 (r-fails、新) (英) "`countsToBinomial` of a table of one player: BradleyTerry2 stops (\"r > n and
    repeats.allowed=FALSE\"); rStats.js returns no pairs." / (日) 「1 選手の表の `countsToBinomial`: BradleyTerry2 は止まる。rStats.js は対なし。」
  - NEW-btm-3 → D0275 の一覧に BradleyTerry2 の `BTm`・`BTabilities` と qvcalc を足す (x が 1e±300 と 1e8 付近)。
  - NEW-btm-5 (r-fails、新) (英) "`qvcalc` of abilities modelled by one covariate (a covariance of rank 1): qvcalc stops (\"no valid set
    of coefficients has been found\"); rStats.js returns its least squares fit." / (日) 「共変量 1 つでモデル化した能力の `qvcalc`
    (共分散の階数 1): qvcalc は止まる。rStats.js は最小二乗の解を返す。」
  - NEW-btm-6 (r-inaccurate、新) (英) "`btAbilities` of a player without contests (levels given): BTabilities reports a variance of 0
    for an ability that is not estimable; rStats.js NaN." / (日) 「試合のない選手 (levels を与えたとき) の `btAbilities`: BTabilities は
    推定できない能力に分散 0 を報告する。rStats.js は NaN。」
  - D0786 に追記 (英) "A quasi variance may be negative (its quasi standard error NaN), as qvcalc's." / (日) 「準分散は負になりうる
    (準標準誤差は NaN)。qvcalc と同じ。」
  - CHANGELOG の案 (Fixed): "btm warns \"Player ability saturated - equivalent to fitting separate abilities.\" where the player
    covariates are at least the players of the contests less one, as BTm, and fits the glm there also with random effects (sigma NaN);
    1.35.0 fitted PQL and warned that the abilities had no random effects. qvcalc reaches the least squares solution where a quasi
    variance is at or below 0 (negative ones allowed, as qvcalc's); 1.35.0 stopped near 0." / "zTest's z with data far above the known
    standard deviations (1e300 with sigma 0.5) is finite, as BSDA's; lblTest is an error where the scores of the rows or columns with
    counts are equal (also when rounding made their variance positive); polychor warns of the rows only for a table of fewer than 2
    rows and 2 columns, as polycor."
- 要因の表 (regression.json): btm の軸 na・constant・single・smallN と x の尺度の軸、outcome・player1・player2 の default を error の水準に。
  btAbilities・qvcalc・worstErrors は btm と同じ軸、countsToBinomial は constant・single・smallN。

## TSDoc を変えた所 (日本語 API の訳が古くなる)
- `btm` の本文 (飽和)、`BtmResult.sigma`、`qvcalc` の本文 (負の準分散)、`QvcalcResult.quasiSE`。

## 既存の試験の期待値を変えた所
- なし。

## 変更したファイル
- src: `src/htest/aov.ts` (zTest)、`src/htest/tableTests.ts` (lblTest)、`src/htest/polycor.ts` (polychor)、`src/htest/free1way.ts`
  (exact)、`src/models/bradleyterry.ts` (btm・qvcalc)。
- scripts: `scripts/r-experiment-check.mjs`。
- 試験 (新): `test/fuzz1351-tests-htestA2.test.ts`、`test/fuzz1351-tests-htestA2fw.test.ts`、`test/fuzz1351-regression-btm.test.ts`、
  `test/check1351Fixes-p3s.test.ts`。
- 実験・写し・配列 (新): `experiments/fuzz1351-tests-htestA2{,fw}.{R,json}`、`experiments/fuzz1351-regression-btm.{R,json}`、
  `oracle/_fuzz1351-tests-htestA2{,fw}.R`、`oracle/_fuzz1351-regression-btm.R`、`briefs/check-1.35.1/arrays/fuzz1351-tests-htestA2{,fw}.json`、
  `briefs/check-1.35.1/arrays/fuzz1351-regression-btm.json`、`experiments/check1351-p3s-{polychorml1,polychor2s1,fixes1,fixes2,btmsat1}.{R,txt}`。
- 表: `briefs/check-1.35.1/factors/tests.json` (担当の 11 関数の行)、`briefs/check-1.35.1/factors/regression.json` (BTm ほか 5 関数の行)、
  `briefs/check-1.35.1/exempt.json` (combos 16)、`briefs/check-1.35.1/fn-map.json` (3 行: summary.free1way・confint.free1way・rfree1way)。
- 記録・報告: `experiments/check1351-p3s-log.md`、この報告。
- 触っていない: oracle/fuzz1351.R・scripts/oracle.sh・test/fixtures/・todo.json・coverage.json・docs/・test/helpers/・p3q のファイル・
  `experiments/check1351-p3-chatgpt-request.md` (未解明として送るものはない)。

## oracle/fuzz1351.R に足すべき実験とパッケージ
- `fuzz1351-tests-htestA2` (polycor・lawstat・coin・car・BSDA・epitools・epiR、約 90 秒)、`fuzz1351-regression-btm` (BradleyTerry2・qvcalc、
  約 1 分)、`fuzz1351-tests-htestA2fw` (stats と survival。x86_64 の R で: rfree1way は行の set.seed の後に乱数を使う)。largeN は各実験の末尾。

## 網羅の数 (`node scripts/fuzz-coverage.mjs --no-write --from-experiments`)
- tests: 未照合の関数 102 (p3n の後) → 91 (群 A の 7 関数と free1way の 4 関数)、キー 570 → 535、値 372 → 334 (他の担当の変化を含む)。
- regression: 未照合の関数 5 → 0 (BTm ほか)、2 個の組 7229 → 5423 (他の担当の変化を含む)。btm の組 36 が未照合 (formula = default と
  predictors・contestCovariates・x の尺度の軸のありえない組、outcome = given × optionsCombined = no: exempt か要因の表の forbidden に)。
- 試験の所要時間 (FUZZ_FROM_EXPERIMENTS=1、単独): htestA2 0.7 秒、regression-btm 2 秒、check1351Fixes-p3s 1 秒。htestA2fw は skip
  (流すと約 60 秒: largeN の 10000 値の free1way が 20 秒。3 つの largeN は当てはめを共有するようにした)。

## 残り
- free1way の 4 関数の片づけ (2 節の残りの種類と it.skip、4 つ目の種)。btm・rfree1way・free1way の組の残り。
- omega (psych、GPArotation): 未着手。
- 差異 DB・CHANGELOG・日本語 API の訳は書いていない (案は各節)。fixture の作り直しと `fuzz-coverage.mjs --write-todo` (統合で)。
