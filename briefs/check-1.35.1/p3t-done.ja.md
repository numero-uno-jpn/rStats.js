# 1.35.1 P3t の報告: tests 分野の free1way の片づけ・omega・群 B (効果量と検出力の一部) (2026-12-05)

土台 70dab909 (確認済み)。コミットしていない。docker は `p3t-*` だけ。R はすべて標準入力 (x86_64 の R)。照合はすべて
`FUZZ_FROM_EXPERIMENTS=1`。記録は `experiments/check1351-p3t-log.md`。p2j の変更 (src/timeseries/ ほか) には触れていない。
作業中に私以外の変更が `src/internal/checkOptions.ts`・`test/glmer.test.ts`・`experiments/check1351-p3-chatgpt-request.md` と
p2k の実験に入った (私は触れていない)。

## 1. free1way の 4 関数 (`fuzz1351-tests-htestA2fw`) — 完了、it.skip を外した

- ケース数 (6 種 1351211〜16 + 1 要因ずつ + 軸だけの 15 件 + largeN 3): 計 943 (free1way 344、summary 146、confint 192、rfree1way 261)
- 種ごとの新しい種類 (KNOWN なしで数えた種類、newBySetAll): 1351211: 13、12: 7、13: 3、14: 4、15: 6、16: 6 (すべて既知の原因)。KNOWN 外は全種 0 (14・15 で出た新しい原因は KNOWN に足して 16 を流した)。
- 試験の所要時間 (単独): 164 秒 → 3.6 秒 (三重対角化による。40 秒の決まりを満たすので分割はしていない)。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3t.test.ts`、R の値 `experiments/check1351-p3t-{fixes1,nbins1,rflen1}.txt`):
  1. **rfree1way の群の大きさ**: n·strataRatio·allocRatio が整数でないと誤り → R と同じく 0 へ切り捨て (2.5 → 2、0.5 → 0 行)。
     負は誤り。**深刻度: 普通の使い方で R が値を返すのに誤り** (allocRatio 0.5 など)。
  2. **rfree1way の prob と複数ブロック**: 行の並びが群ごと → R と同じくブロックごと (乱数の使い方は同じ、並べ替えだけ)。
     **深刻度: 普通の使い方で値が違った** (prob と blocks の組)。
  3. **rfree1way・powerFree1wayTest の allocRatio・strataRatio の長さ**: 黙って再利用 → 1 個か (群・ブロックの数 − 1) 個以外は
     R と同じく誤り。**深刻度: 特定の条件だけ**。
  4. **free1way の速さ**: ステップの Hessian を密な行列 (10000 値で 800 MB) で解いていた → 三重対角の消去 (部分ピボット、
     帯の中だけ。同じ演算順で 354 ケースがビット一致を確認)。10000 値の当てはめ 35 秒 → 0.16 秒、confint 132 秒 → 0.7 秒。
     **深刻度: 大きな n で実用にならなかった (値は同じ)**。
  5. **nbins**: 0 と小数が誤り、event つきは誤り → R と同じく 0 は区分なし、小数は切り上げ (0.5 → 1、1.5 → 2)、event つきは
     区分しない。区分の分位点は欠測でないすべての応答 (重み 0 も) から。**深刻度: 普通の使い方で値が違った** (重み 0 と nbins)。
  6. **B < 0**: 黙って漸近 → R と同じく誤り。**深刻度: 極端な入力**。
  7. **MPL_Jeffreys**: optim の BFGS が罰則の定義域外で止まり ("unbounded" の誤り) や、より低い点で止まっていた (分離の警告つき
     25.65、R は 2.14) → 罰則が定義されない点を拒む直線探索の BFGS と、非罰則の解が分離のときは帰無の当てはめからも探し、
     ステップが重ならない点でより高い罰則つき尤度 (1e-6 の相対) があればそれに。ステップが重なる所は従来どおり (警告か誤り)。
     **深刻度: 特定の条件だけ** (少ないデータで c ≥ 1、分離)。
  8. **重み 1e8 と mu ≠ 0 (cloglog)**: 始点の対数尤度が -Infinity で当てはめ全体が失敗 → G が両端で 1 に丸まる区間は上側の差で。
     **深刻度: 極端な入力**。
  9. **free1waySummary**: 片側の LRT を両側の値で返していた → R と同じく誤り。片側の Rao を chi-squared で返していた → 符号つきの
     根 (Rao Z) と片側 p。**深刻度: 普通の使い方で値が違った** (片側の Rao)。
  10. **free1wayConfint**: 反転できない検定で uniroot の誤り → R と同じく NaN と警告 "failed to compute confidence interval in
      confint.free1way" (警告は handler へ)。PI がずれ 300 超で NaN → 1。**深刻度: 極端な入力 (分離)**。
- **R の誤り・不正確 (KNOWN、試験の中で原因を確かめる述語)**: D0942 (mu ≠ 0 の並べ替え。exact の summary の p も)、D0948
  (ステップが重なる・unbounded・罰則つき対数尤度が R より高いか 1e-8 で同じ、R の "error computing the Hessian determinant")、
  D0993 (rStats.js の分離の警告)、D0941 (小数の重みで B > 0: R の r2dtable の誤り) と新しい 5 つ:
  - NEW-fw-1 (r-inaccurate) (英) "R's free1way warns from its optimiser (\"NA/NaN function evaluation\", \"unsuccessful
    optimisation in free1way: ...\") at estimates that agree with rStats.js's; rStats.js gives no such warning." / (日)
    「R の free1way は最適化の途中の警告 (...) を出すが推定値は rStats.js と一致する。rStats.js はその警告を出さない。」
  - NEW-fw-2 (r-inaccurate) (英) "free1wayConfint's likelihood ratio and Rao limits solve their equations to 1e-10; R's
    differ by about 1e-6 and are farther from the roots." / (日) 「尤度比と Rao の区間の端は 1e-10 まで解く。R のものは約 1e-6
    違い、根から遠い。」
  - NEW-fw-3 (r-fails) (英) "free1way with exact = TRUE and censored responses: R stops (\"invalid 'times' argument\"); rStats.js
    warns \"cannot compute exact permutation distribution in free1way\" and uses the asymptotic distribution." / (日)
    「打ち切りのある応答で exact = TRUE: R は止まる。rStats.js は R と同じ文の警告を出し漸近分布を使う。」
  - NEW-fw-4 (r-inaccurate) (英) "free1way with a case weight of 1e8: R's Newton iterations can stop at their start
    (coefficients 0, \"step size ... has reduced below minstepsize\"); rStats.js reaches the maximum (a higher
    log-likelihood)." / (日) 「重み 1e8 の free1way: R の Newton 法は始点 (係数 0) で止まることがある。rStats.js は最大に達する。」
  - NEW-fw-5 (r-fails) (英) "free1way with blocks of which one has no steps (its events in one class, censored times only before
    them): R stops (\"argument must be coercible to non-negative integer\"); rStats.js leaves that block out." / (日)
    「ステップのないブロック (事象が 1 つの区分だけ) を含む free1way: R は止まる。rStats.js はそのブロックを除く。」
  - D0948 に追記 (英) "With c = 1 and a weight of 1e8 the penalised log-likelihood is flat: rStats.js's and R's agree to 1e-8
    relative at shifts 2e-4 apart. Where steps meet R may fail (\"error computing the Hessian determinant in free1way\")." /
    (日) 「c = 1 で重み 1e8 のとき罰則つき尤度は平らで、1e-8 の相対で同じ値のまま推定値が 2e-4 離れる。ステップが重なる所で R は
    止まることがある。」
  - D0941 に追記 (英) "With B > 0, R's Monte Carlo p-value fails on fractional weights (\"arguments 'r' and 'c' must have the same
    sums\")." / (日) 「B > 0 では小数の重みで R のモンテカルロ p 値が止まる。」
- 差異 DB の案 (deliberate の変更): D0941 の "Fractional weights work" はそのまま。D0944 (rfree1way) に足すものはない。
- CHANGELOG の案 (Fixed): "rfree1way truncates the group sizes n * strataRatio * allocRatio towards 0 and returns the rows of
  classes (prob) block by block, as R's; allocRatio and strataRatio take one value or one per group, block after the first
  (rfree1way and powerFree1wayTest), as R's. free1way fits many distinct values fast (a tridiagonal Hessian: 10000 values took
  35 s); nbins 0 coarsens nothing, a fractional nbins counts as the next integer and a response with event is not coarsened,
  the breaks the quantiles of every response, as R's; a negative B is an error; MPL_Jeffreys fits that optim stopped early or
  failed on are completed; a weight of 1e8 with mu other than 0 no longer fails. free1waySummary's one-sided Rao test is the
  signed root (Rao Z) and a one-sided likelihood ratio test an error, as R's; free1wayConfint gives NaN limits with R's warning
  where the test cannot be inverted, and PI 1 for a huge shift."
- 網羅: free1way の組 15 → 0 (mu given だけの行を 3 群にして埋めた)、rfree1way 30 → 0、summary・confint 0。

## 2. omega (`fuzz1351-tests-omega`、新)

- ケース数: 71 (5 種 1351611〜15 の配列 66、1 観測と定数の項目 4 (covmat あり・なし)、largeN 1)。R 約 30 秒。試験 1.7 秒。
- 種ごとの新しい種類: 1351611: 1、12: 3、13: 1、14: 1 (D0135)、15: 1 (既知)。KNOWN 外は全種 0。
- 直したもの: **omega の smc の文**に R の末尾の改行がなかった ("In smc, smcs < 0 were set to .0\n")。**深刻度: 文言**。
- KNOWN: D0135 (一意性が下限 0.005: rStats.js の最小 u2 < 0.006 で確かめる)、新:
  - NEW-omega-1 (r-inaccurate/未解明に近い) (英) "omega of a correlation matrix that is not positive definite (fewer observations
    than items): psych smooths it (\"Matrix was not positive definite, smoothing was done\") and its minres fit is ill-determined;
    R's values differ from rStats.js's by 1e-5 to 1e-2 and match neither omega of R's own smoothed matrix
    (experiments/check1351-p3t-omegasmooth1.txt). rStats.js neither smooths nor warns." / (日) 「正定値でない相関行列 (観測より
    項目が多い) の omega: psych は平滑化して警告し、minres の解は定まらない。R の値は rStats.js と 1e-5〜1e-2 違い、R 自身の平滑化
    した行列の omega とも合わない。rStats.js は平滑化も警告もしない。」
- 要因の表: nfactors の <0・0・(0,1) を error、軸から largeN を外した (axesEdited)。exempt: omega の combos 21 (1 観測・定数の項目
  と他の要因の組。psych が必ず誤りにするため、配列の外の 4 ケースで誤りを照合)。網羅: omega の組 34 → 0。

## 3. 群 B: pwr の 10 関数・cohenES・esH・esW1・esW2 (`fuzz1351-tests-Bpwr`、新)

- ケース数: 6946 (7 種 1351631〜37。pwr.* は各約 470〜690、cohen.ES 168、ES.* 各 35)。R 約 2.5 分。試験 3.5 秒。
- 種ごとの新しい種類 (newBySetAll): 1351631: 12、32〜37: 0。KNOWN 外は全種 0 (34 で 1 種類出て下の修正、35〜37 で 0)。
- **直したもの**: **pwr の標本の大きさを効果量 0 で解く**: 検出力が水準に等しいとき探索の下端を返していた → power.ts の #311 と
  同じく「検出力が大きさによらない」誤り (pwrTTest・pwrT2nTest・pwr2pTest・pwrPTest・pwrNormTest・pwr2p2nTest・pwrRTest)。
  **深刻度: 極端な入力**。
- KNOWN: D0435 (pnt の精度の警告)、D0403 (n < 2、|r| > 1、NA の確率)、D0401 (df ≤ 0)、D0403 の拡張 (効果量 0 で大きさを解く)、新:
  - NEW-Bpwr-1 (deliberate) (英) "esW2 of a matrix with an empty row or column: those cells (p0 = p = 0) add nothing; pwr's ES.w2
    gives NaN (0 / 0)." / (日) 「空の行・列のある esW2: そのセルは何も足さない。pwr は 0/0 で NaN。」
  - NEW-Bpwr-2 (r-inaccurate) (英) "Solving for the effect size where the power equals the significance level (two-sided) or is 0
    (one-sided): no finite nonzero effect size has that power; pwr returns an end of its search interval (1e-10, -5); rStats.js
    says there is no root (\"f() values at end points not of opposite sign\")." / (日) 「検出力が水準 (両側) か 0 (片側) の効果量:
    pwr は探索区間の端を返す。rStats.js は根がないとする。」
  - D0403 に追記 (英) "Solving for a sample size with an effect size of 0 in the pwr functions (pwrTTest, pwrT2nTest, pwr2pTest,
    pwrPTest, pwrNormTest, pwr2p2nTest, pwrRTest) is an error: the power does not depend on it; pwr fails or, where the power
    is exactly the level, returns the lower end of its interval." / (日) 「pwr の関数で効果量 0 のまま標本の大きさを解くのは誤り。」
- CHANGELOG の案 (Fixed): "The pwr functions say that the power does not depend on the sample size where the effect size is 0
  (1.35.0 returned the lower end of the search where the power was exactly the level)."
- 要因の表: pwr の 10 関数の大きさ (<0・0・(0,1))、power (<0・>=1)、正の効果量 (<0・0)、alternative・type の string を error、軸を
  optionsCombined だけに。esH・esW1・esW2 の軸は na、cohenES は軸なし、size の string を error。exempt: combos 100 (解く量が 2 つ
  欠ける組、optionsCombined no、chisq の df の default。構成上ありえない)。網羅: 組の残り 0、3 個の組の残り 15 (power=0 や
  sigLevel の端との組。種を足すか強さの扱いで)。
- **できなかったもの**: cohensD・hedgesG・epsilonSquared・etaSquared・omegaSquared (effectsize)、tost (equivalence) は
  `scripts/r-experiment-check.mjs` の ALLOWED_PACKAGES にない (どちらもイメージには入っている)。許可を足すのはこの作業の分担外。

## 4. 群 B: powerTTest・powerPropTest・powerAnovaTest (`fuzz1351-tests-Bpower`、新)

- ケース数: 764 (7 種 1351651〜57)。R 約 30 秒。試験 3.5〜5 秒。
- 種ごとの新しい種類 (newBySetAll): 1351651: 9、52: 2、53: 2、54: 0、55: 0、56: 1 (既知の原因の一般化)、57: 0。KNOWN 外は全種 0。
- **直したもの**: **powerAnovaTest の groups を betweenVar 0 で解く**: 検出力が水準に等しいとき探索の下端を返していた → n と同じく
  「検出力が groups によらない」誤り (#311 と同じ)。**深刻度: 極端な入力**。回帰の試験あり。
- KNOWN: D0435 (pnt の精度の警告、sig.level を解く探索の "NaNs produced")、D0403 (n ≤ 0 の powerPropTest、betweenVar 0 で n・groups
  を解く) と D0403 に足す案 (n < 2・sd ≤ 0 の powerTTest、[0, 1] の外の確率の powerPropTest、負の between.var・0 以下の
  within.var の powerAnovaTest: どれも R は値か NaN、rStats.js は誤り)、新:
  - NEW-Bpower-1 (r-inaccurate、両方とも定まらない) (英) "powerTTest for a power reached only in a limit (0 for delta,
    one-sided; the level for sd): R and rStats.js stop at different ends of their extended searches (delta -4.19 and -33.55;
    sd 1.07e8 and 4.15e8)." / (日) 「極限でしか届かない検出力 (delta の 0、sd の水準): R と rStats.js は探索の別の端で止まる。」
  - NEW-Bpower-2 (未解明に近い) (英) "powerTTest solving for n where the power is reached below n = 2 (fewer than 2 degrees of
    freedom): R's and rStats.js's roots differ (1.00026 and 1.000007); a given n below 2 is an error in rStats.js." / (日)
    「n = 2 未満で検出力に届くときの n: R と rStats.js の根が違う。rStats.js は n < 2 を与えると誤り。」
  - NEW-Bpower-3 (r-bug) (英) "power.t.test solving for sd with a negative delta and a one-sided alternative returns a negative
    sd (-1.4e-11); rStats.js returns the sd with that power." / (日) 「負の delta の片側で sd を解くと R は負の sd を返す。」
- 要因の表: 大きさの <0・0・(0,1)、power の <0・>=1、確率の <0・>=1、sd・withinVar の <0・0、betweenVar の <0、文字列を error、
  軸を optionsCombined だけに。exempt: combos 42 (Bpwr と同じ理由)。網羅: 3 関数の組の残り 0。

## 網羅の数 (`node scripts/fuzz-coverage.mjs --no-write --from-experiments`、tests 分野)

- 開始時 (p3s の後) → 今: 未照合の関数 90 → 66、キー 531 → 401、値 334 → 241、2 個の組 136803 → 102658、3 個の組 47928 →
  31945、軸の抜け 1998 → 1915 (他の担当 (Croc など) の変化を含む。私の分: 関数 omega・pwr 10・cohenES・esH・esW1・esW2・
  powerTTest・powerPropTest・powerAnovaTest の 19、free1way 系の組 45 → 0、omega の組 34 → 0)。

## TSDoc を変えた所 (日本語 API の訳が古くなる)

- `Free1wayOptions.nbins`・`Free1wayOptions.B`、`free1waySummary` の本文と @throws、`Free1waySummary.test`、`free1wayConfint` の本文、
  `rfree1way` の本文と @throws、`Free1wayDesign.allocRatio`・`Free1wayDesign.strataRatio`、`Free1wayResult.raoScore` (@internal、新)。

## 既存の試験の期待値を変えた所

- `test/rest133free1way2.test.ts` の "errors": nbins 0 と event つきの nbins の誤り → R の値と同じになる確認、負の nbins の誤り
  (根拠 `experiments/check1351-p3t-nbins1.txt`)。
- `test/rest133powerfree1way.test.ts` の rfree1way "errors": allocRatio 0.5 の誤り → 切り捨ての行数と負の誤り (根拠
  `experiments/check1351-p3t-fixes1.txt` の rf1 と fuzz1351-tests-htestA2fw の 1 要因の行)。
- 直した関数を使う既存の試験は通る: free1way 系 9 ファイル (rest133free1way・-2・rest133edge・rest133powerfree1way・guide11・
  degenerate134c-htest2・resultWarnings134b・options134・check1351Fixes-p3s)、omega 系 5 (omega・issue261・issue83・review48・
  locationScaleExtremes)、pwr 系 6 (pwr・degenerate134d-pwr・issue155・issue263・issue269・review33)、power 系 4 (powerStats・
  issue311・issue272・degenerate134c-htest2)、fuzz1351-tests-power、fuzz135-models・fuzz135-htest。

## 変更したファイル

- src: `src/htest/free1way.ts`、`src/htest/pwr.ts`、`src/htest/power.ts` (powerAnovaTest)、`src/descriptive/omega.ts`。
- 試験: `test/fuzz1351-tests-htestA2fw.test.ts` (it.skip を外し KNOWN)、`test/rest133free1way2.test.ts`、`test/rest133powerfree1way.test.ts`、
  新: `test/fuzz1351-tests-omega.test.ts`、`test/fuzz1351-tests-Bpwr.test.ts`、`test/fuzz1351-tests-Bpower.test.ts`、
  `test/check1351Fixes-p3t.test.ts`。
- 実験・写し・配列: `experiments/fuzz1351-tests-htestA2fw.{R,json}`、`oracle/_fuzz1351-tests-htestA2fw.R`、
  `briefs/check-1.35.1/arrays/fuzz1351-tests-htestA2fw.json` (変更)、新: `experiments/fuzz1351-tests-{omega,Bpwr,Bpower}.{R,json}`、
  `oracle/_fuzz1351-tests-{omega,Bpwr,Bpower}.R`、`briefs/check-1.35.1/arrays/fuzz1351-tests-{omega,Bpwr,Bpower}.json`、
  `experiments/check1351-p3t-{nbins1,fixes1,omegasmooth1,fwtimes1,rflen1}.{R,txt}`。
- 表: `briefs/check-1.35.1/factors/tests.json` (omega・pwr の 10 関数・esH・esW1・esW2・cohenES・powerTTest・powerPropTest・
  powerAnovaTest の行)、`briefs/check-1.35.1/exempt.json` (combos 163 を追記)。fn-map.json は変えていない (要らなかった)。
- 記録・報告: `experiments/check1351-p3t-log.md`、この報告。
- 触っていない: oracle/fuzz1351.R・scripts/oracle.sh・test/fixtures/・todo.json・coverage.json・docs/・test/helpers/・scripts/・
  `experiments/check1351-p3-chatgpt-request.md` (未解明として送るものはない。NEW-omega-1 は R の平滑化の使い方が分かれば
  縮められるが、病的な入力なので送らない判断)。

## oracle/fuzz1351.R に足すべき実験とパッケージ

- `fuzz1351-tests-htestA2fw` (stats と survival、x86_64 の R、約 15 分: MPL_Jeffreys のケースに 60 秒の上限)、
  `fuzz1351-tests-omega` (psych、内部で GPArotation、約 30 秒)、`fuzz1351-tests-Bpwr` (pwr、約 2.5 分)、`fuzz1351-tests-Bpower` (stats だけ、約 30 秒)。largeN は
  free1way と omega の末尾。

## 残り

- pwr の 3 個の組 15 (power=0 や sigLevel の端との組。種を足すか、solve の上書きで配列の保証が崩れる作りを変えるか)。群 B の残り: effectsize・equivalence の 6 関数 (許可が要る)、powerFree1wayTest (R は nsim の模擬で D0947、
  比べ方の設計が要る)、ph2simon (clinfun)、epiSs* 6 (epiR)、tTOST・tsumTOST (TOSTER)、
  モデル選択・影響診断 (add1, drop1, step, stepAIC, extractAIC, Anova, aovEz, aovSummary, modelMatrix, decompDesign, coefci, coeftest,
  vcovCL, vcovHC, svyglm, lm*/glm* の影響) は未着手。
- 差異 DB・CHANGELOG・日本語 API の訳は書いていない (案は各節)。fixture の作り直しと `fuzz-coverage.mjs --write-todo` は統合で。
