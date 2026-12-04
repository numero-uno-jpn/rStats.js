# 1.35.1 P3b の報告: 回帰 (`/regression`) を covering array で (2026-12-04)

土台 7c19c97b (コミットしていない)。docker は `p3b-*` だけ。記録は `experiments/check1351-p3b-log.md`。p3a (分布・記述統計) と
統合の `oracle/fuzz1351.R`・`test/fixtures/` には触れていない。回帰の 85 関数は 1.34.1 では loglin・nls 以外ほぼ未照合 (lm/glm は
tests 分野) だったので、P2 と同じく新しい実験として作った。

## 1. 頑健回帰 (rlm・summary.rlm・vcov.rlm・psi.huber/hampel/bisquare) — 完了

### ケース数 (種 1351001〜04、+n は配列外: single と largeN の 1 件ずつ)
- 新 `fuzz1351-regression-robust` (610 件): rlm 80/83/82/81 +2、summary.rlm 8×4 +2、vcov.rlm 8×4 +2、psi.huber 15/17/14/15 +1、
  psi.hampel 22/21/22/21 +1、psi.bisquare 16/17/15/16 +1。そのまま一致: rlm 127・summary 6・vcov 11・huber 54・hampel 28・bisquare 57。
- KNOWN 外の新しい種類: 3 種まとめて片づけ → **1351004 で 0** (newBySet 0/0/0/0)。
- R は既定の止まり方 (maxit 20・acc 1e-4) では解の手前で止まるので、行が既定のときは maxit 1000・acc 1e-10 を渡す (記録の opts は行のまま)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts`、R の値は `experiments/check1351-p3b-fixes1.{R,json}`)
1. **psiHuber/psiHampel/psiBisquare**: 欠測 (NaN) の残差で 0 か false → R の NA と同じく NaN。**TSDoc 変更** (@returns)。
2. **rlm の共分散**: X'WX の Cholesky で 1e-300 付近の列が "not positive definite" で止まった → 2 の冪で列を割ってから逆行列、尺度は 1 つずつ戻す
   (sd も尺度の前に掛ける: sd² は下にあふれる)。
3. **rlm の proposal 2 (Huber) の尺度**: 二分法の区間が [0, max(1, median)] で 1e-300 付近の残差では解像度がない → 残差の大きさから区間を取る。
4. **rlm の停止則**: 残差の丸め (4 eps (|y| + |fitted|)) の下限がなく、1e8 付近の応答で解に着いても "failed to converge in 1000 steps" → 下限を足した。
5. **rlm の MM で c < 1.548**: その c を使っていた → MASS と同じく無視して既定 (4.685) と警告 "'c' must be at least 1.548 and has been ignored"
   (MASS のヘルプ: MM は c > k0 = 1.548 で崩壊点を保つ)。**TSDoc 変更** (RlmOptions.c)。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
- 既存: **D0401** (k・k2・c ≤ 0、Hampel の a < b < c の外、maxit < 1、acc ≤ 0 はエラー。MASS は NA の係数・無意味な重み)、**D0531** (MM の init・
  Huber・ケース重みはエラー、MASS の MM は init と psi を無視。定数の応答は尺度 0 と NaN の推測、MASS は丸めの大きさの尺度)。
- **NEW-reg-1** (design): 選んだ psi が使わない定数 (Huber に a・b、Hampel に k) は黙って無視。MASS は psi の ... に渡して "some of ... do not match"。
- **NEW-reg-2** (design): 停止則が違う (rStats.js は推定方程式の相対スコアと尺度の相対変化、既定 1e-10。MASS は残差の変化、既定 1e-4)。
  acc ≥ 1 と、MASS が maxit 内に収束しないときは止まる点が違う。英: "rlm stops on the relative score of its estimating equations and the
  relative change of the scale (acc, default 1e-10, with a floor at the rounding of the residuals); MASS stops on the change of the residuals
  (default 1e-4). Where acc is 1 or more, or MASS does not converge within maxit, the two stop at different points." /
  日: 「rlm は推定方程式の相対スコアと尺度の相対変化で止まる (acc、既定 1e-10、残差の丸めを下限とする)。MASS は残差の変化で止まる (既定 1e-4)。
  acc が 1 以上のときと、MASS が maxit 内に収束しないときは止まる点が違う」。
- **NEW-reg-3** (r-inaccurate、D0684 の種類): 1e±300 付近のデータで MASS の rlm は精度を失う (平方・尺度のあふれ: 例 傾き 0.593、尺度を戻した
  データでは 0.656、proposal 2 の尺度 0) か止まる ("missing value where TRUE/FALSE needed"・summary/vcov の "system is computationally singular")。
  rStats.js は尺度を戻したデータの当てはめの尺度倍 (試験で確かめる)。
- **NEW-reg-4** (r-fails): init "lts" で完全な行が少ない (4〜5 行に欠測) と MASS の lqs が "'quantile' must be at most ..." で止まる。
- **NEW-reg-5** (design): Hampel・bisquare は根が複数。rStats.js は半歩 (決定的、初期値の谷にとどまる)、MASS は全歩で、別の根に着くことがある
  (MASS の解が rStats.js の推定方程式を満たすことを試験で確かめる)。

### 未解明
- **UNRESOLVED-reg-1**: ケース重み (wt.method "case") で 4〜5 行 (残差の自由度 1〜2): rStats.js の重みつき尺度が 0 近くに潰れ (重い行か数行がほぼ
  完全に当たる)、MASS の尺度は正のまま、当てはめが違う。縮め (fuzz-shrink、4 件) ではどの 1 要因を戻しても違いが残る。MASS のケース重みの MAD・proposal 2
  の使い方が決まらない (実験 2 回)。外部の読み手への質問の候補。

### exempt に入れたもの
- rlm の init "ls" (values): 文字列 "ls" はクリーンルームの検査が全面で拒む関数名。R の既定が "ls" なので既定の行がその当てはめ。組は要因の表から水準 "ls" を外して数えない (combos の除外は 2 要因以上が要るため)。

### 網羅 (`fuzz-coverage.mjs --from-experiments --list`)
- 6 関数とも関数・キー・値の未照合 0 (rlm の init "ls" は exempt)。残る組は largeN・single・optionsCombined を含むもの (配列外の 1 件ずつ、設計どおり):
  rlm 2 個の組 116/2306・3 個の組 96/2124、summary/vcov 15/213、psi 17〜22/410〜599。

### TSDoc の要る所 (P6 の訳)
psiHuber・psiHampel・psiBisquare の @returns、RlmOptions.c。

## 2. 非線形回帰 (nls・summary/vcov/predict/confint/anova.nls・自己開始モデル 10 個・getInitial) — 完了

### ケース数 (種 1351001〜04、+n は配列外: single・largeN、当てはめでは constant・scaleHuge・scaleTiny も 1 件ずつ)
- 新 `fuzz1351-regression-nls` (1105 件): nls 120/119/116/116 +5、summary 7×4 +5、vcov 7/7/8/7 +5、predict 7/8/8/7 +5、confint 27/27/27/29 +5、
  anova 7×4 +5、SS* 8〜9×4 +2、getInitial 7×4 +5。そのまま一致: nls 313/476、summary 22/33、vcov 27/34、predict 22/35、confint 62/115、anova 33/33、
  SS* 29〜37/34〜37 (SSweibull 21/34)、getInitial 20/33。
- KNOWN 外の新しい種類: 3 種まとめて片づけ → **1351004 で 1** (wald の 1e-5: D1037 の条件に confint の wald を足した) → **0**。
- R には行が既定のとき tol 1e-6・maxiter 200 を渡す (既定 1e-5 は解の手前、1e-8 はこの小さい雑音の標本の大半で "step factor reduced below minFactor")。
  start がない行は自己開始の y ~ SSasymp(x, Asym, R0, lrc)。rStats.js の Wald 区間は t (oracle/nls-behaviour.md)、R の confint.default は z なので、
  R の coef・vcov・df.residual から t の区間を作って比べる。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts`、R の値は `experiments/check1351-p3b-fixes2.{R,json}`)
6. **SSgompertz**: 1e308 付近の入力で 3 列目の勾配が 0 × Inf = NaN (Asym b2 input が先にあふれた) → 0 (R と同じ)。
7. **SSweibull**: 欠測の入力で pwr の列の勾配が 0 → NaN (R の NA)。
8. **nls の自己開始の初期値**: 全行から計算していて応答の欠測 1 つで全部 NaN ("could not obtain finite starting values") → 完全な行から。
9. **nls の port の収束判定**: scaleOffset を入れていた → R のヘルプどおり port には効かない (`check1351-p3b-nlshelp1.txt`)。小さい単位のデータで解の手前で止まっていた。
   **TSDoc 変更** (NlsControl.scaleOffset)。getInitial の TSDoc に「x に同順位があると R の値は離れる」を追記。

### R の誤り・設計の違いと差異 DB の案
- 既存: **D0532** (少なすぎる行・start なしは反復前にエラー、port は独自実装で nls.control の tol・minFactor・maxiter を使う、profile 区間は厳密な根)、
  **D1037** (R は相対オフセットの基準で解の手前で止まる: rStats.js の deviance が小さい。追従関数は 1e-4 以内)、**D0401** (minFactor ≤ 0・負の scaleOffset・
  port で境界の外の start はエラー)。
- **NEW-reg-6** (design と r-fails): R の GN・PORT が収束しない (tol 1e-10・大きい minFactor・maxiter 3) ときは止まる点が違う。maxiter 3 では R の全歩が
  3 歩で基準に着き、rStats.js の減衰した歩では着かないことがある。
- **NEW-reg-7** (r-fails): R の GN が特異な勾配・範囲外の評価・(PORT) 境界の外と判断する start で止まる所で、rStats.js は最小二乗解に着く (同順位・外れ値・少ない行)。
- **NEW-reg-9** (design、D0401 の種類): port 以外での境界はエラー。R は警告して無視。
- **NEW-reg-11** (r-inaccurate、D0684 の種類): 1e308 付近の入力で R の自己開始モデルの積があふれる (SSmicmen の値 Inf、勾配の 0 × Inf = NaN)。rStats.js は極限。
- **NEW-reg-12** (design): nlsConfint の wald は t 分位 (R の confint.default は z)。英: "nlsConfint's Wald interval uses the t quantile on the residual
  degrees of freedom; R's confint.default uses the normal quantile." / 日: 「nlsConfint の Wald 区間は残差の自由度の t 分位を使う。R の confint.default は正規分位」。
- **NEW-reg-13** (design): getInitial は全行の最小二乗。R の SSlogis の自己開始は x ごとの y の平均で動くので x に同順位があると値が動き (最大 1e-1)、異なる x が
  4 つ未満だと "too few distinct input values to fit a logistic model" で止まる。

### rStats.js の誤り (直していない)
- **BUG-reg-1**: 応答が 1e8 付近 (1e8 + y) だと、rStats.js の GN の歩が残差の丸めの水準で歩の許容 (相対 1e-9) を下回らず、解で "number of iterations exceeded"
  (vcov.nls・getInitial に現れた)。R の相対オフセットの基準は満たされる。直し方の案: rlm と同じく残差の丸め (4 eps (|y| + |fitted|)) から歩・勾配の下限を作る。
  nls の既存の試験が多いので P4 で。

### 未解明
なし。

### exempt に入れたもの
なし。

### 網羅
- 17 関数とも関数・キー・値の未照合 0。残る組は配列外の軸 (single・largeN・constant・scaleHuge・scaleTiny・optionsCombined) を含むものだけ:
  nls 2 個の組 172/1747・3 個の組 506/4373、confint 68/499・129/648、ほか 15〜38/213〜257。
- 分野全体 (`--from-experiments --no-write`): 関数 未照合 83 → 61、キー 239 → 204、値 183 → 160。

### TSDoc の要る所
NlsControl.scaleOffset、getInitial の説明。

## 変更したファイル
- src: `src/models/rlm.ts` (psi の NaN、unscaledCovariance、proposalScale の区間、停止則の丸めの下限、MM の小さい c、RlmOptions.c と psi の @returns の TSDoc)、
  `src/models/nls.ts` (自己開始の初期値を完全な行から、port で scaleOffset を使わない、NlsControl.scaleOffset の TSDoc)、
  `src/models/selfStart.ts` (SSgompertz の 0 × Inf、SSweibull の NaN、getInitial の TSDoc)。
- 仕組み: `scripts/fuzz-coverage.mjs` (`--no-write`: coverage.json を書かずに要約だけ。既存の振る舞いは不変)。
- 要因・配列: `briefs/check-1.35.1/factors/regression.json` (rlm・rlmSummary・rlmVcov・psi*・nls・nls の追従関数・SS*・getInitial の水準・forbidden・$comment)、
  新 `briefs/check-1.35.1/arrays/fuzz1351-regression-{robust,nls}.json`、`briefs/check-1.35.1/exempt.json` (values に rlm の init "ls" の 1 件)。fn-map.json は書いていない
  (R の名前で一意に当たった)。
- 実験: 新 `experiments/fuzz1351-regression-{robust,nls}.{R,json}`、写し `oracle/_fuzz1351-regression-{robust,nls}.R`、
  新 `experiments/check1351-p3b-{rlmprobe1,rlmhelp1,nlshelp1}.{R,txt}`、`experiments/check1351-p3b-fixes{1,2}.{R,json}`、
  縮め `experiments/fuzz1351-regression-robust-shrink{46,111,201,208}.{R,json}`。
- 試験: 新 `test/fuzz1351-regression-{robust,nls}.test.ts`、新 `test/check1351Fixes-p3b.test.ts` (9 件)。
- 記録: 新 `experiments/check1351-p3b-log.md`、この報告。coverage.json・todo.json は書いていない (最初の 1 回の実行で書かれたものを HEAD に戻した。以後は `--list` と `--no-write`)。
- 作業中だけの `test/fuzz1351-regression-zz-scratch.test.ts` は消した。

## 試験
- FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-regression-robust・-nls・check1351Fixes-p3b が通る。直した関数を使う既存の試験 (rlm・nls・nlsFormula・degenerate134*・
  degenerate134b-followups・formula122・formula122edge2・fuzz135-realdata・fuzz135-models・guide09・helpers134・optim131edge・optim131selfstart・resultWarnings134*・
  unknownOptions・rExperimentCheck、計 40 ファイル 477 件) が通る。tsc のエラー 0。**既存の試験の期待値は変えていない**。
- `test/fuzzCoverage.test.ts` は落ちる (todo.json に時系列の関数などが残っていて「今は照合済み」と出る。統合の fixture の作り直しの途中のもので、回帰の項目は含まれない)。

## oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-robust (MASS)、regression-nls (stats)。nls は R で約 2.5 分。

## 残り (未着手の群)
- 順序・多項 (polr・clm・multinom とその追従、20 関数)、rq (5)、gee (6)、glmnet (4)、tobit・betareg (7)、loglin・loglm (4)、BTm・countsToBinomial・qvcalc・worstErrors (5)、
  mle (4)、aov の道具 (line・proj・model.tables・se.contrast・replications・alias・dummy.coef、7)。分野の未照合の関数は 61。
- BUG-reg-1 (nls の 1e8 付近の応答で収束しない) の修正、UNRESOLVED-reg-1 (ケース重みの小さい n) の外部の読み手への質問。
- 差異 DB: NEW-reg-1〜13 の本文 (英日)、D0401 への追記 (rlm・psi の定数、nls の minFactor・scaleOffset・境界の外の start)、D0531 への追記 (MM の c < 1.548 は警告して無視)。

---

# P3b の続き (2 体目、2026-12-04、土台 9d7e5b20、docker は `p3d-*`、記録は同じ `experiments/check1351-p3b-log.md` の 3 節から)

## 3. BUG-reg-1 (nls、応答が 1e8 付近で収束しない) — 直した

- 原因: 残差 y − f が |y| ≈ 95 (= 2^-20 (1e8 + y)) の丸めを持ち、その丸めが GN の歩に乗って b の 8 桁目でさまよう (歩 2e-9〜3e-8、
  予測の減少 1e-28 は目的関数の雑音 1.8e-20 の下)。停止則のどちらにも丸めの下限がなかった。
- 直し方 (`src/models/nls.ts`、新 `roundingStepFloor`): 予測の減少が雑音の下のときだけ、残差の丸め eps (|y| + |f|) だけで生じる歩の
  標準偏差 (J'WJ)^-1 J'W の行で計算) を歩の下限にする。ただし全母数の下限が sqrt(tol) (1 + |母数|) 以内のときだけ (定数の応答で
  a = 0・b が自由のとき、下限 3 で「収束」してしまったため。今は従来どおりエラー)。最悪値の和で勾配の下限を作る案は 1e-4 ずれた所で
  止まるので不採用 (記録 3 節)。
- 回帰の試験 2 件 (`test/check1351Fixes-p3b.test.ts`、R の値 `experiments/check1351-p3b-fixes3.{R,json}`)。直す前は 2 件とも落ちることを確認。
- 直した後に新しく出た違い 2 件 → KNOWN: **NEW-reg-14** (r-inaccurate): R の nls は勾配のない式を前進差分で微分する (?nls.control の
  nDcentral)。1e8 付近の応答で R の共分散が狂う (同じ解で var(b) が 2.94e-4、tol 1e-5 では 7.49e-3、中心差分では 4.75e-4。rStats.js の
  解析的な値 4.73e-4)。英: "R's nls differentiates a formula without a gradient numerically (forward differences); on a response far
  from 0 (1e8 + y) the differences lose digits and R's covariance is off (one solution: var(b) 2.9e-4, 7.5e-3 at tol 1e-5, 4.75e-4
  with central differences; rStats.js's analytic 4.73e-4)." / 日: 「R の nls は勾配のない式を数値微分 (前進差分) する。0 から遠い応答
  (1e8 + y) では差分の桁が落ち、R の共分散が狂う (同じ解で var(b) 2.9e-4、tol 1e-5 では 7.5e-3、中心差分では 4.75e-4。rStats.js の解析的な値は 4.73e-4)」。
  getInitial の 1 件は NEW-reg-13 に「1e8 付近の応答で R の自己開始のロジスティックは最小二乗から遠い (残差平方和 3.5e-10 と rStats.js の 3.2e-11、試験で確かめる)」を足した。
- BUG-reg-1 の KNOWN は消した。nls を使う既存の試験 38 ファイル 448 件 (fuzz135-models・fuzz135-realdata・nls・nlsFormula・degenerate134*・
  formula122*・resultWarnings134*・optim131*・guide09・helpers134・unknownOptions・rExperimentCheck ほか) が通る。既存の試験の期待値は変えていない。

## 4. 対数線形モデル (loglin・loglm・loglmResiduals・loglmAnova) — 完了

### ケース数 (種 1351001〜04、+n は配列外の single・largeN)
- 新 `fuzz1351-regression-loglin` (268 件): loglin 18/16/17/19 +2、loglm 17/15/19/17 +2、residuals.loglm 19/19/20/19 +1、anova.loglm 12/12/11/12 +1。
- KNOWN 外の新しい種類: 3 種まとめて片づけ → **1351004 で 0** (newBySet 0/0/0/0)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts`、R の値 `experiments/check1351-p3b-fixes4.{R,json}`、実験 `check1351-p3b-loglmprobe1.{R,txt}`)
10. **BUG-reg-2 loglm**: 表と start の 0 (構造的な 0) で自由度を引いていなかった → MASS のヘルプどおり 0 1 つにつき 1 引く。**TSDoc 変更** (loglm の説明、LoglmOptions.start)。
11. **BUG-reg-3 loglm**: データフレームで度数の欠測があると数がすべて NaN → その行を除く (R のモデルフレームと同じ。セルは構造的な 0 になり自由度が 1 減る)。
    因子の欠測が水準 "null" になっていたのも除いた。**TSDoc 変更** (loglm の説明)。

### R の誤り・設計の違いと差異 DB の案
- **NEW-reg-15** (r-fails): 欠測のある表、1e300 付近の数 (R の当てはめが NA にあふれる) で MASS の residuals.loglm が "NAs are not allowed in subscripted assignments" で止まる。rStats.js は残差を返す (欠測なら NaN)。
- **NEW-reg-16** (design、D0401 の種類): loglin の表の欠測はエラー。R は統計量と当てはめを NA で返す (loglm は R と同じく NaN を返す。loglin と loglm で揃っていない点は統合で判断を)。
- **NEW-reg-18** (design): 当てはめに 0 (構造的・標本の 0) があると log(fit) の 0 和の母数は有限でない。rStats.js は全母数 NaN (R の NA)、R は一部が −Inf・Inf・NaN。
- **NEW-reg-19** (design): 全次元が 1 水準の表で R の母数は切片だけ、rStats.js は各項を 0 で並べる。
- **NEW-reg-20** (r-inaccurate、D0684 の種類): 1e±300 付近の数で R の統計量・当てはめがあふれる (NA・NaN。1e-300 では当てはめ 0 や Pearson の 0/0)。
  1e300 では rStats.js の当てはめが数を割り戻した当てはめの定数倍であることを試験で確かめる (anova.loglm は絶対の eps 0.1 のため尺度で止まる点が変わり、等変ではない)。
- **NEW-reg-21** (design): 欠測のある表か 1e300 付近の数で、rStats.js の反復比例当てはめは "algorithm did not converge" を出す (偏差が NaN か、絶対の eps 0.1 が丸めより小さい)。R は出さない。
- 試験の写し方: R の anova.loglm の行列は 1 行目の変化の欄が 0 (印字では空白)。rStats.js は NaN なので 2 行目から比べる (test/loglin.test.ts と同じ)。

### 未解明 / exempt
なし / なし。

### TSDoc の要る所
loglm の説明 (start の 0 と欠測の行)、LoglmOptions.start。

## 5. 分位点回帰 (rq・rqSummary・rqPredict・rqPredictInterval・rqAnova) — 途中 (試験は describe.skip)

### ケース数 (種 1351001〜03、+n は配列外の single・scaleHuge・scaleTiny・largeN)
- 新 `fuzz1351-regression-rq` (383 件): rq 22/23/22 +4、summary.rq 38×3 +3、predict.rq 7/7/8 +3、predict.rq.interval 46/47/44 +3、anova.rq 9×3 +3。
- 種類 50 → KNOWN を書いて 21 残り (newBySet 15/5/1)。4 つ目の種はまだ。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts`、R の値 `experiments/check1351-p3b-fixes5.{R,json}`)
12. **BUG-reg-4 rqPredict・rqPredictInterval**: newdata を newdata 自身の水準で符号化していた → newdata に無い水準があると列が黙ってずれ、
    当てはめに無い水準も通っていた。当てはめが式の情報 (水準・対比・列) を持ち、newdata をそれで符号化する (新しい水準は
    "factor g has new level a" のエラー、R と同じ)。**TSDoc の変更なし** (内部の関数 newdataMatrix にコメント)。
13. **BUG-reg-5 rqSummary**: iid は TSDoc で「true のみ対応」なのに true も "unused argument (iid)" で拒んでいた → true を受ける
    (false は rank のとき、既定の rank も含め、従来どおりエラー)。**TSDoc 変更** (RqSummaryOptions.iid)。

### R の誤り・設計の違いと差異 DB の案 (KNOWN に書いた分)
- **NEW-reg-28** (design): 線形計画の解が一点でない (同順位・少ない行) とき R は "Solution may be nonunique" と頂点を返し、rStats.js は同じ最小の別の点
  (目的関数 rho が R と相対 1e-9 で一致することを試験で確かめる。largeN でも 1084.763621261778 で一致)。係数とその先 (要約・予測・検定) が違う。
- **NEW-reg-29** (r-inaccurate): 重みがあると R の rq の rho は解での重みなしの損失の和 (rStats.js の係数から計算して一致を確かめる)。最小化した重みつきの目的関数ではない
  (?rq は「解での目的関数の値」)。rStats.js は重みつき。
- **NEW-reg-20** に rq を追加: 1e-300 付近で R の rq は最小の手前で止まる (rho が大きい)。
- **NEW-reg-23** (design): maxit は rStats.js だけの反復の上限 (R の関数には無い)。"fn" は 2 では足りない。
- **NEW-reg-24** (design): eps は両方の方法が受ける ("br" は使わない)。R の rq.fit.br は "unused argument (eps = ...)" で拒む。
- **NEW-reg-25** (design、D0401 の種類): 特異な計画 (別名の列、正の重みの行が列より少ない) はエラー。R の "fn" は "possibly singular design" と警告して意味のない点を返す。
- **NEW-reg-26** (design、D0401 の種類): nid の共分散が特異 (少ない行、R の "non-positive fis") はエラー。R はそこから標準誤差・区間を返す。
- **NEW-reg-27** (r-fails): R の nid・direct の区間が "singular matrix in 'backsolve'" で止まる所で rStats.js は返す。
- (KNOWN にはまだ書いていない) R の predict.rq は type "percentile" で interval なしだと segfault する。R の rq は 1 行のデータで R のメモリを壊すらしい
  (後の別のケースや toJSON で segfault、実行ごとに場所が変わる。各ケースの後に gc() を入れると最後まで流れる。どのケースかは未特定)。

### rStats.js の誤り (直していない)
- **BUG-reg-6**: rq は重み 0 の行を fittedValues・residuals から除く。R は含める (当てはめは同じ)。TSDoc は「入力の行の当てはめ値」。直すと長さが変わるので統合で判断を。

### 残り (21 種類)
- anova.rq の記録に rho が無い (非一意の判定ができない。記録に足して R を流し直す)。rank の区間の反転が 5 行で "no feasible restricted basis" (5 件、
  rStats.js が失敗、R は値を返す: 未調査)、rank の区間の NaN と R の値 (3)、0 から遠い応答の区間が 1e6 違う (1)、非一意の要約・予測で rho の記録が
  当てはまらない数件。終わったら describe.skip を外し、4 つ目の種を足す。

## 6. 順序・多項 (polr・clm・multinom とその追従 17 関数) — 途中 (試験は describe.skip)

- 新 `fuzz1351-regression-ordinal` (1001 件): polr 40/40/39 +4、clm 61×3 +4、multinom 24/21/24 +4、追従の関数は 1 種あたり 6〜26 件 +3。
- 種類 261、まだ仕分けていない (newBySet 139/59/42)。
- 分かったこと: **NEW-reg-22** (r-fails): MASS 7.3-66 の polr は contrasts 引数で必ず失敗する ("invalid type (list) for variable '(contrasts)'"、
  `experiments/check1351-p3b-polrcontrasts1.{R,txt}`: 最上位でも、文字列でも関数でも)。実験では因子に対比を付けて渡す。
  英: "MASS's polr fails whenever its contrasts argument is given (\"invalid type (list) for variable '(contrasts)'\"); rStats.js applies the contrasts." /
  日: 「MASS の polr は contrasts 引数を渡すと必ず失敗する。rStats.js は対比を使う」。
- 目についた候補 (未確認): clm の maxIter 0 は R では Newton を 1 歩進む (rStats.js は start で評価、TSDoc どおり) / rStats.js は負や小数の maxIter を
  検査しない / multinom の maxit < 1・decay < 0、confint の parm の位置 ≤ 0・小数はエラー (D0401) / R の predict.clm は type "class" で
  "se.fit and interval set to FALSE for type = 'class'" と警告し rStats.js は黙る (22 件) / 残りの大半は smallN (分離)・定数の x1 (閾値と別名)・x1 = 1e8 + x の行。

## 7. 2 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野)
- 関数 未照合 61 → **33**、キー 204 → **141**、値 160 → **122** (順序・多項と rq は試験が skip でも実験の出力で数えている)。

### exempt に入れたもの
なし。fn-map.json に 4 件 (predict.rq → rqPredict、predict.rq.interval → rqPredictInterval、anova.rq の form と anova.clm の type は
オプションでない: null)。

### TSDoc の要る所 (P6 の訳)
loglm の説明、LoglmOptions.start、RqSummaryOptions.iid (nls の変更は内部の関数のコメントだけ)。

### 既存の試験の期待値を変えた所
なし。KNOWN の変更: `test/fuzz1351-regression-nls.test.ts` の BUG-reg-1 を消し、vcov.nls (NEW-reg-14) と getInitial (NEW-reg-13 の 1e8 の場合、残差平方和で確かめる) に置き換えた
(根拠 `experiments/check1351-p3b-fixes3.json`)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-regression-loglin・-nls・-robust・check1351Fixes-p3b (15 件) が通る。直した関数を使う既存の試験
  (nls・loglin・rq を使う全ファイル: degenerate134*・formula122*・resultWarnings134*・regression117Edge・regression18-*・rq・loglin・edge116117Third・
  fuzz135-models・fuzz135-realdata・emmeans* ほか、53 ファイル 753 件) が通る (fuzz135-realdata は負荷の高い時に 120 秒の時間切れが 1 回、単独で通る)。
  直した 5 件の回帰の試験は、直す前のソースで落ちることを確かめた。tsc のエラー 0 (自分のファイル)。

### 変更したファイル (2 体目)
- src: `src/models/nls.ts` (roundingStepFloor と停止則)、`src/models/loglin.ts` (loglm の構造的な 0 の自由度・欠測の行、TSDoc)、
  `src/models/rq.ts` (式の情報を持つ・newdataMatrix・rqSummary の iid、TSDoc)。
- 要因・配列: `briefs/check-1.35.1/factors/regression.json` (順序・多項・rq・loglin の error の水準と forbidden、polr・multinom の maxit の代表値 500)、
  新 `briefs/check-1.35.1/arrays/fuzz1351-regression-{ordinal,rq,loglin}.json`、`briefs/check-1.35.1/fn-map.json` (先頭に 4 件)。
- 実験: 新 `experiments/fuzz1351-regression-{ordinal,rq,loglin}.{R,json}`、写し `oracle/_fuzz1351-regression-{ordinal,rq,loglin}.R`、
  新 `experiments/check1351-p3b-{fixes3,fixes4,fixes5}.{R,json}`、`experiments/check1351-p3b-{loglmprobe1,ordhelp1,rqhelp1,polrcontrasts1}.{R,txt}`。
- 試験: 新 `test/fuzz1351-regression-{ordinal,rq,loglin}.test.ts` (ordinal と rq は describe.skip)、`test/check1351Fixes-p3b.test.ts` (+6 件)、
  `test/fuzz1351-regression-nls.test.ts` (KNOWN)。
- 記録: `experiments/check1351-p3b-log.md` (3〜6 節)、この報告。`scripts/`・`test/helpers/fuzz.ts`・`experiments/fuzz1351-lib.R` は変えていない
  (作業ツリーの fuzz.ts と src/models/tukeyEda.ts の変更は私のものではない)。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-loglin (MASS、数秒)、regression-rq (quantreg、約 3 分。各ケースの後に gc() が要る: 中に書いてある)、regression-ordinal (MASS・ordinal・nnet、約 13 分)。
  rq と ordinal は仕分けが終わってから。

### 残り
- rq の 21 種類 (5 節) と 4 つ目の種、順序・多項の仕分け全部 (6 節)、未着手: gee (6)、glmnet (4)、tobit・betareg (7)、BTm・countsToBinomial・qvcalc・worstErrors (5)、mle (4)、aov の道具 (7)。
- 差異 DB: NEW-reg-13 の追記、NEW-reg-14〜29 の本文 (英日)、D0401 への追記 (loglin の欠測、rq の特異な計画・共分散)。
- 統合で判断: loglin (欠測はエラー) と loglm (NaN) の不揃い、BUG-reg-6 (rq の重み 0 の行)。
