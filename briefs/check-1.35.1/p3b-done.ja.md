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

---

# P3b の続き (3 体目 p3f、2026-12-04、土台 d67d5041、docker は `p3f-*`、記録は `experiments/check1351-p3b-log.md` の 7 節から)

## 8. 分位点回帰 (rq とその追従 4 関数) — 完了 (describe.skip を外した)

### ケース数 (種 1351001〜04、+n は配列外)
- `fuzz1351-regression-rq` 501 件 (383 → 501): rq 22/23/22/22 +4、summary.rq 38×4 +3、predict.rq 7/7/8/7 +3、predict.rq.interval 46/47/44/42 +3、anova.rq 9×4 +3。
- KNOWN 外の新しい種類: 21 → 0 (1351001〜03)。4 つ目の種 1351004 で 1 (BUG-reg-7、直した) → **0** (newBySet 0/0/0/0。1351004 で初めて出た種類 9 はすべて既知)。
- anova.rq の記録に当てはめの rho を足した (nested は両方)。R は約 2 分 (各ケースの後の gc() はそのまま)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts` +5 件、R の値 `experiments/check1351-p3b-fixes{6,7}.{R,json}`、5 件とも直す前のソースで落ちることを確かめた)
14. **BUG-reg-6 rq** (統合の決定どおり): 重み 0 の行を fittedValues・residuals から除いていた → モデルフレームの全行 (重み 0 も) を返す (R と同じ長さ)。当てはめは正の重みの行。**TSDoc 変更** (RqResult.fittedValues・residuals)。
15. **rq の 0 から遠い応答**: 正規化が y / max|y| で、1e8 + y では内点法の双対間隙 (相対) が eps × 1e8 だけ手前で止まり (eps 1e-10 で rho 89.496、R 89.4725)、95 + y (刻み 1e-6) では単体法が本当の降下を丸めと見ていた → 最小二乗の当てはめを先に引く (分位点回帰は同変)。両方の方法。
16. **rq の単体法の巡回**: 同順位・外れ値・6 行で "quantile regression vertex walk cycled" のエラー → 同じ基底に戻ったら、それまでの最良の頂点で終える (rho 127.13 は R と同じ、同じ最小の別の点)。
17. **rqSummary の rank 区間 (少ない行)**: (a) 順位統計量がその向きで臨界値に届かない (a ∈ [0,1]^n での上界) ときは端を無限に (R は ∓.Machine$double.xmax)。以前は退化した始点で "no feasible restricted basis" のエラー。(b) 推定値のすぐ先で統計量が既に臨界値を越えるときは端を推定値に (R と同じ。以前は次の事象へ内挿)。**TSDoc 変更** (RqCoefficientSummary.lower・upper: 無限は ±Infinity、R は ±double.xmax)。
18. **BUG-reg-7 rqSummary (nid)・rqPredictInterval (type "none")**: level で nid の帯域幅を変えていた。R の summary.rq の alpha は rank 区間だけに効き、nid は常に alpha 0.05 の帯域幅 (`experiments/check1351-p3b-rqprobe3.txt`: alpha 0.05・0.1・0.5 で標準誤差が同じ、alpha 0.05 の帯域幅のサンドイッチと一致)。predict.rq の type "none" もその共分散で、level は t 分位だけ → 0.95 に固定。**TSDoc 変更** (RqSummaryOptions.level、RqPredictOptions.level)。前の種では NEW-reg-28 (非一意で rho が同じ) に隠れていた (この KNOWN は追従の値を見ないので、統合で条件を絞るかの判断を)。

### R の誤り・設計の違いと差異 DB の案 (試験の KNOWN に書いたもの)
- **D0401 の種類** (design): tau が (0, 1) の外はエラー。R は tau 0 で下の包絡を当て、[0, 1] の外では分位点過程全体を解く (?rq)。maxit が 1 未満・小数もエラー (NEW-reg-23 に追記)。
- **NEW-reg-30** (r-fails): 重みが他の 1e8 倍だと R の単体法は重みつきの計画を特異と判断して止まる ("Singular design matrix"。qr の相対許容 1e-7 での階数 3/4、`check1351-p3b-rqprobe1.txt`。fn は "possibly singular design" で意味のない点)。rStats.js は当てはめる。英: "With a weight 1e8 times the others R's rq (br) calls the weighted design singular and stops; rStats.js fits." / 日: 「重みが他の 1e8 倍だと R の rq (br) は重みつきの計画を特異として止まる。rStats.js は当てはめる」。
- **NEW-reg-31** (r-fails): R の predict.rq は type "percentile" で interval なしだと R ごと落ちる (segfault)。実験では流さない。
- **NEW-reg-32** (design): 上下限のない rank 区間は ±Infinity (R は ±.Machine$double.xmax)。試験は R の値を無限として読む (KNOWN ではなく読み替え、TSDoc に記載)。
- **NEW-reg-33** (r-fails): 定数の応答・少ない行の rank 区間で R が "NA/NaN/Inf in foreign function call (arg 23)" で止まる。rStats.js は返す。
- **D0999** に summary.rq の場合を追加 (非正の fis の数だけ違い、値は一致を試験で確かめる。R の丸め 1.3e-15、`rqprobe2`)。**NEW-reg-20** に predict.rq.interval を追加。

### 未解明
- **UNRESOLVED-reg-2** (2 件): 残差の自由度 1・level 0.5・退化した推定値 (定数の応答の厳密な当てはめ、同順位と外れ値) の rank 区間。R は端が推定値、rStats.js は別の所 (0.47 と R 0.26) か "no feasible restricted basis"。実験 2 回 (配列と `check1351-p3b-rqprobe4.txt`: R は level 0.5〜0.9 で係数ごとに点・有限・無限がばらばら) で R の規則が決まらない。外部の読み手への質問の候補 (ただし実用の意味は小さい)。

### exempt / fn-map
なし / なし。

### 既存の試験の期待値を変えた所
なし (rq を使う既存の試験 13 ファイル 268 件が通る: rq・regression18-*・degenerate134*・emmeans124・formula122*・resultWarnings134b・fuzz135-models・fuzz135-realdata)。

## 9. 順序・多項 (polr・clm・multinom とその追従 17 関数) — 途中 (describe.skip のまま)

- 種 1351001〜03 の 1001 件、種類 261。KNOWN 外の違い 806 → **751 件** (polr 94 → 38)。4 つ目の種はまだ。
- 直した: 19. **polr の多い行**: largeN (2000 行・既定) で "ordinal regression score did not converge (max |score| = 6.6e-6)"。
  勾配・ヘッセ行列は中心差分と一致、Newton の全歩で score は 1e-13 になるが、目的関数 (2000 項の和) が丸めで 1.3e-11 (28 ulp) 上がり、
  許容 16 eps |value| を越えて拒まれていた → 許容を (16 + 行数) eps |value| に (score の判定はそのまま)。回帰の試験は実験のケース自身
  (R の係数と 1e-6 以内)。直す前は落ちることを確かめた。polr を使う既存の試験 9 ファイル 242 件が通る。TSDoc の変更なし。
- KNOWN に書いたもの (案): **NEW-reg-34** (r-inaccurate、D0985 の種類): R の polr が最大の手前で止まる (R の deviance が大きいことを試験で
  確かめる。maxit < 1 は R の始点のまま、reltol 1e-4、x1 が 1e8 付近)。rStats.js は maxit・reltol によらず Newton で score の許容まで。
  **NEW-reg-35** (r-fails): R の polr の始点 (応答を分けた二項 glm) が失敗して止まる ("attempt to find suitable starting values failed"・
  "initial value in 'vmmin' is not finite")。rStats.js は累積割合から始めて当てはめる。
- 残りの大半 (約 350 件) は offset の軸 (x1 = 1e8 + x)。R の polr は x1 を残す (警告なし、係数 1.2・閾値 1.2e8)。rStats.js の
  estimableColumns は定数に対する残差が 1e-8 (< 1e-7) なので x1 を落とすか、収束しない。**BUG-reg-8 の候補**: polr・clm・multinom を
  内部で中心化した列で当てはめ (尤度は x β − ζ だけによるので ζ = ζ_c + mean(x) β)、階数も中心化した列で判断する。2026-11-20 の決定
  (定数の張る空間の列は落とす) は本当に定数の列で保つ。仕様の判断が要るので統合で。その次: smallN と定数の x1 (分離・閾値と別名)、
  clm の maxIter 0 (R は Newton を 1 歩)、multinom の maxit < 1・decay < 0 (D0401)、predict.clm の type "class" の警告、confint の R の
  エラー ("Cannot profile model where standard errors are NA" ほか)。粗い分類は記録 8 節。

## 10. 未着手の群
gee、glmnet、tobit・betareg、BTm ほか、mle、aov の道具は手を付けていない (要因の表・配列・実験から)。

## 11. 3 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野)
- 関数 未照合 33、キー 141、値 122 (2 体目の後と同じ: rq と順序・多項は実験の出力で既に数えていた。組の未照合 41845、3 個の組 22594)。

### exempt / fn-map に入れたもの
なし / なし。`briefs/check-1.35.1/factors/regression.json` は触っていない (統合の `groupsEdited` はそのまま)。

### TSDoc を変えた所 (P6 の訳と索引)
RqResult.fittedValues・RqResult.residuals (重み 0 の行も含む)、RqCoefficientSummary.lower・upper (無限は ±Infinity)、
RqSummaryOptions.level (nid には効かない)、RqPredictOptions.level (type "none" は t 分位だけ)。

### 既存の試験の期待値を変えた所
なし。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-regression-rq (501 件、describe.skip を外した)・check1351Fixes-p3b (21 件、+6) が通る。
  rq を使う既存の試験 13 ファイル 268 件、polr を使う既存の試験 9 ファイル 242 件 (fuzz135-models・fuzz135-realdata を含む) が通る。
  fuzz1351-regression-ordinal は describe.skip のまま。tsc のエラー 0。

### 変更したファイル (3 体目)
- src: `src/models/rq.ts` (重み 0 の行の当てはめ値、最小二乗を引く正規化、単体法の巡回、rank 区間の無限と推定値の端、nid の帯域幅、TSDoc)、
  `src/models/polr.ts` (newtonPolish の丸めの許容)。
- 配列: `briefs/check-1.35.1/arrays/fuzz1351-regression-rq.json` (種 1351004)。
- 実験: `experiments/fuzz1351-regression-rq.{R,json}` (anova.rq の rho、配列の再生成、4 種で流し直し)、写し `oracle/_fuzz1351-regression-rq.R`、
  新 `experiments/check1351-p3b-fixes{6,7}.{R,json}`、新 `experiments/check1351-p3b-rqprobe{1,2,3,4}.{R,txt}`。
- 試験: `test/fuzz1351-regression-rq.test.ts` (KNOWN・読み替え・describe)、`test/fuzz1351-regression-ordinal.test.ts` (polr の KNOWN 2 件、skip の注記)、
  `test/check1351Fixes-p3b.test.ts` (+6 件)。
- 記録: `experiments/check1351-p3b-log.md` (7・8 節)、この報告 (8〜11 節)。作業中の `test/fuzz1351-regression-zz-p3f-scratch*.test.ts` は消した。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-rq (quantreg、約 2 分、4 種になった。各ケースの後の gc() は中にある)。regression-ordinal (MASS・ordinal・nnet) は仕分けが終わってから。

### 残り
- 順序・多項の 751 件 (BUG-reg-8 の候補の判断が先)、4 つ目の種。未着手の群 (10 節)。
- 統合で判断: NEW-reg-28 の KNOWN は追従の関数の値を見ない (BUG-reg-7 を隠していた) ので、条件を絞るか。UNRESOLVED-reg-2 を外部の読み手に聞くか。
- 差異 DB: NEW-reg-30〜35 の本文、D0401 (rq の tau・maxit)、D0999 (summary.rq)、NEW-reg-20 (predict.rq.interval) の追記。

---

# P3b の続き (4 体目 p3g、2026-12-04〜05、土台 e13b1358、docker は `p3g-*`、記録は `experiments/check1351-p3b-log.md` の 9 節から)

## 12. 順序・多項 (polr・clm・multinom とその追従 17 関数) — 完了 (describe.skip を外した)

### ケース数 (種 1351001〜05、+n は配列外の single・scaleHuge・scaleTiny・largeN)
- `fuzz1351-regression-ordinal` 1705 件 (1001 → 4 種 1311 → 5 種): polr 40/40/39/38/40 +4、summary.polr 8/7/8/7/8 +3、vcov.polr 7/8/8/8/8 +3、anova.polr 8/8/7/7/7 +3、predict.polr 15/12/14/13/13 +3、confint.polr 20/24/23/22/23 +3、clm 61/61/61/62/60 +4、summary.clm 7/7/8/8/8 +3、vcov.clm 8/9/7/7/8 +3、anova.clm 11/11/10/12/11 +3、predict.clm 40/40/41/40/40 +3 (groups を直して配列を作り直した)、confint.clm 20/21/26/24/23 +3、nominal_test 8/8/7/8/8 +3、scale_test 7/8/8/7/8 +3、multinom 24/21/24/23/22 +4、summary.multinom 8/7/8/7/6 +3、vcov.multinom 7×5 +3、confint.multinom 12/12/11/11/12 +3、predict.multinom 9×5 +3、anova.multinom 8/6/8/6/7 +3。R は約 20 分 (confint.polr のプロファイルが重い)。
- KNOWN 外の違い: 751 件 → 4 種で 0 (種 1351004 は仕分けの途中で足した: newBySetAll 126/61/41/37)。5 つ目の種 1351005 (と作り直した predict.clm の配列) で新しい種類 6 件 → 原因はすべて既知 (NEW-reg-34 の R の符号 −1 で最大の手前、NEW-reg-40 を predict.clm に、NEW-reg-48 の逆向き: R の当てはめ直しの失敗) で、KNOWN の条件を広げただけ (src の修正なし) → **0** (newBySet 0/0/0/0/0。2026-12-04 の決定「既知の原因なら新しくない」による。厳密に 6 つ目の種を足すなら統合で)。
- 実験の直し: 追従の関数の当てはめを大域変数で (局所変数だと scale_test・nominal_test の当てはめ直しが失敗して全行 NA、
  `check1351-p3b-scaletestprobe1.txt`)、追従の記録に R の当てはめの `dev` (逸脱度、clm は −2 logLik) を足した (R が最大の手前で
  止まったかを追従でも確かめるため)。anova.clm の 2 つの当てはめの表の行名 (R の引数を deparse したもの) は比べない。
  predict.polr の rowNames は newdata のあるときだけ渡す (試験の写し方の誤り)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3b.test.ts` +10 件、R の値 `experiments/check1351-p3b-fixes8.{R,json}`、9 件は直す前のソースで落ちることを確かめた (1e12 の件は前から通る))
20. **BUG-reg-8 polr** (統合の決定どおり R の規則に合わせた): R の polr は x1 = c + x を c = 1e10 まで残し 1e12 から落とす (残差がノルムの約 1e-11 倍が境目、
    `check1351-p3b-rankprobe{1,2,3}.txt`)。rStats.js は lm の 1e-7 で落としていた → 許容 1e-11 に。さらに列を平均で中心化して当てはめ
    (切片の役の閾値に centre·β を戻す、共分散は A C Aᵀ)、x1 = 1e8 + x でも最大まで (R 自身の当てはめは手前で止まる: 逸脱度 95.745 と 95.330)。
    **TSDoc 変更**: PolrModel.theta (中心化した座標の説明)、PolrModel.centre (新、@internal)。
21. **BUG-reg-8 clm**: R の clm は R の QR (平均を含むノルムに対し 1e-7) で判定し、x1 = 1e7 + x から落とす。rStats.js は平均の周りのノルムで
    1e8 + x を残していた (意図的とコメントにあったが差異 DB に無い) → R と同じ判定に。TSDoc の変更なし (内部の independentColumns のコメント)。
    multinom は変えていない (R は列を落とさない。1e8 + x は rStats.js も中心化して残す。定数・別名の列を落とすのは D0741: 下の「判断を」)。
22. **clm の重み 0 の行**: R の fitted と predict (newdata なし) は重み 0 の行を除く (`check1351-p3b-clmw0probe1.txt`) → 同じに。**TSDoc 変更** (ClmResult.fittedValues)。
23. **predict.clm の R の警告**: "se.fit and interval set to FALSE for type = 'class'" (class で seFit か interval)、"predictions from column
    rank-deficient fit may be misleading" (位置の列に別名があり、newdata か class のとき。配列の 5 種で確かめた)。TSDoc の変更なし。
24. **clm の scale・nominal の式に contrasts**: 位置の式だけの変数に "variable 'g' is absent, its contrast will be ignored" と警告していた (R は警告しない) → 出さない。
25. **BUG-reg-9 predict.clm の cum.prob の区間**: R は確率の尺度の Wald (値 ∓ z se、[0, 1] を出ることがある)、rStats.js は logit の尺度だった
    (`check1351-p3b-clmalias1.txt`、配列の 3 件) → R と同じに (prob の区間は logit のまま、R と同じ)。**TSDoc 変更** (ClmPredictResult.lwr1)。
26. **nominal_test の推定できる列のない項**: R は行が NA、rStats.js は Df 0・LRT 0・p 1 → NA (NaN) に。scale_test は R も Df 0 の行を返すのでそのまま。
27. **オプションの検査** (D0401 の種類、multinom の maxit と揃えた): clm の負・小数の maxIter、polr の 1 未満・小数の maxit はエラー
    (R は受けて開始値を返すかすぐ止まる)。**TSDoc 変更** (ClmOptions.maxIter、PolrOptions.maxit)。
28. **loglin の欠測** (統合の決定どおり R に合わせた): R の loglin・loglm は欠測のある表で統計量・当てはめ・母数が NA、df は普通、警告なし
    (`check1351-p3b-loglinnaprobe1.txt`。負の度数は R もエラー、Inf は NA)。rStats.js の loglin はエラーだった → NaN (loglm と同じ)、
    loglin・loglm とも欠測では "algorithm did not converge" を出さない。**TSDoc 変更** (loglin の説明)。NEW-reg-16 は消え、NEW-reg-21 は 1e300 付近だけに。

### R の誤り・設計の違いと差異 DB の案 (試験の KNOWN に書いたもの。英文は試験の reason に)
- **NEW-reg-34 の拡張** (r-inaccurate): R の polr・clm・multinom が最大の手前で止まる (逸脱度が rStats.js より大: 当てはめとすべての追従で `dev` で確かめる)。
  clm の "step factor reduced below minimum" 等、polr の reltol 指定 (R の逸脱度が rStats.js 以上)。
- **NEW-reg-35 の拡張** (r-fails): polr の追従でも、R の開始値の glm の失敗・"infinite or missing values in 'x'" (1e8 付近 + 外れ値)。
- **NEW-reg-36** (design): clm の maxIter 0 は開始値での評価 (R は Newton を 1 歩)。日:「clm の maxIter 0 は開始値で評価する (R は 1 歩進む)」。
- **NEW-reg-37** (design): maxIter で止まった clm (R か rStats.js) の点は歩みの道筋による (単純なモデルは一致、尺度の式・構造つき閾値・重みでは違う)。
- **NEW-reg-38** (design): R の符号 1 (Hessian 特異) と 3 (固有値の比が大) は R の係数の尺度の Hessian で判断され列の尺度による (x1 × 2^-20)。
  rStats.js は 2 の冪で割った列で判断し符号 0。追従では R の標準誤差 NA・プロファイル拒否。
- **NEW-reg-39** (r-fails): clm に start を与えると R は開始値での対数尤度が有限でないと止まる ("Non-finite log-likelihood at starting value")。
- **NEW-reg-40** (design): どちらの clm も収束しない (R の符号 −1・−2・−3、rStats.js の符号 ≠ 0、分離): 止まる点が違う。
- **NEW-reg-41** (design): R の符号 1・−3 で対数尤度が一致 (確かめる): 最大が 1 点でなく係数は同じ最大の別の点。
- **NEW-reg-43** (r-inaccurate): R の polr の共分散は optim の数値微分の Hessian (?optim)。rStats.js は解析的。相対 1e-5 ほど、1e-3 以内を確かめる。
- **NEW-reg-44** (design): predict.clm の linear.predictor の外側の閾値は ±Infinity (R は ±1e5 − xβ。ordinal125 の試験と同じ)。ほかの値の一致を確かめる。
- **NEW-reg-45** (r-fails): R のプロファイル・Wald 表が、別名の係数か NA の共分散 (R の尺度で符号 1) のある当てはめを拒む
  ("Cannot profile model where standard errors are NA"、"anova table not available with non-finite values in vcov(object)"、polr の
  "need at least two non-NA values to interpolate" ほか)。rStats.js は推定できる係数で返す。
- **NEW-reg-46** (design): R の confint.clm は parm を無視して全行を返す (ヘルプに明記)。rStats.js の parm は行を選ぶ (選んだ行が R の同名の行と一致を確かめる)。
  位置 < 1・小数・別名の名前はエラー (D0401 の種類)。polr の Wald の parm の別名もエラー。
- **NEW-reg-47** (design): clm の Type I〜III 表と Wald 区間は全部が別名の項・係数の行を出さない (R は NA の行。ほかの行の一致を確かめる)。
- **NEW-reg-48** (design): nominal_test・scale_test で項の当てはめ直しが失敗・未収束なら両方 NA の行、rStats.js は加えて警告 ("x1: Model failed to converge ...")、R は警告なし。
- **NEW-reg-49** (r-inaccurate、glmConfint の D 項目と同じ種類): R の polr・clm のプロファイル区間は格子上のスプライン補間。rStats.js は厳密に解く。区間幅の 1e-3 以内を確かめる (実際 1e-5〜1e-4)。
- **NEW-reg-50** (r-fails): R の predict.polr は別名で落とした列のある当てはめに newdata で "non-conformable arguments"。rStats.js は予測する。
- 既存の項目を引いたもの: D0401 (multinom の maxit・decay、clm・polr の上の検査)、D0104 (polr の分離: R の数値 Hessian は平らな向きで無意味、
  rStats.js は分散 > 1e6 か "did not converge")、D0741 (multinom の別名、追従も。decay > 0 では R のリッジが別名を識別する点を追記の案)、
  D0743 (multinom の分離、追従も)、D0739・D0742 (multinom の R が手前で止まる: R の目的関数 = 逸脱度/2 が rStats.js 以上を確かめる)、
  D0745 の種類 (polr の class: 上位 2 つの確率が相対 1e-5 以内の同点を R の max.col が乱数で割る)、NEW-reg-20 (scaleHuge の R の失敗)。

### 未解明 (外部の読み手への依頼文 `experiments/check1351-p3-chatgpt-request.md` にまとめた。クリーンルームの決まりを先頭に。送るのはユーザー)
- **UNRESOLVED-reg-3**: polr が列を落とす正確な境目 (約 1e-11。qr(X, tol = 1e-11) と x3 の境目の 2 例で違う。実験 3 回)。KNOWN にはしていない (配列は境目から遠い)。
- **UNRESOLVED-reg-4**: clm の符号 3 と 1 の閾値 (条件数 3.3e7 で 0、3.6e8 で 3、2.6e12 で 1)。KNOWN は NEW-reg-38 (尺度による) で、閾値は推定していない。
- 依頼文には前の担当の UNRESOLVED-reg-1 (rlm のケース重み) と UNRESOLVED-reg-2 (rq の rank 区間) も入れた。

### 統合で判断を
- **multinom の D0741 と「R の規則に合わせる」決定**: R の multinom は列を落とさない (定数・別名の列にも係数: 開始値 0 からの最小ノルムの分け方、
  decay > 0 ではリッジで一意)。rStats.js は落として NaN (D0741)。決定どおりにするなら、行空間への射影 (最小ノルム) とリッジの母数化が要る (大きい変更)。今回は変えていない。
- `briefs/check-1.35.1/coverage.json` が 00:20 に書き換わっている (problems に clmPredict と qcc)。私は `--no-write` だけで流している (p3e か統合の実行と思われる)。

### exempt / fn-map
なし / なし。`briefs/check-1.35.1/factors/regression.json` は clmPredict の groups を機械の値 [["newdata","type"]] に (predict.clm の警告の分岐。
`--write-factors` は他の分野も書くので手で 1 行)。rqSummary の `"groupsEdited": true` はそのまま。

### 既存の試験の期待値を変えた所
- `test/ordinal125edge.test.ts`: 共通の値 1e8・1e15 の clm は「別名でない」→「別名 (x を落とす、rating ~ temp の当てはめ)」(根拠
  `experiments/check1351-p3b-rankprobe1.txt`、`check1351-p3b-fixes8.json` の clm8。試験のコメントに記載)。等変性の確認は 1e3・1e4 で残した。
- `test/fuzz1351-regression-loglin.test.ts`: NEW-reg-16 を削除、NEW-reg-21 の理由から欠測を外した (根拠 `check1351-p3b-loglinnaprobe1.txt`)。

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野)
- 関数 未照合 33、キー 141、値 122 (変わらず: 順序・多項は前から実験で数えていた)。組 未照合 41845 → 41838、3 個の組 22594 → 22639 (clmPredict に群が 1 つ増えて組の総数が 31102 → 31442)。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
PolrModel.theta、PolrModel.centre (新、@internal)、PolrOptions.maxit、ClmOptions.maxIter、ClmResult.fittedValues、ClmPredictResult.lwr1、loglin の説明。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-regression-ordinal (1705 件、describe.skip を外した)・-loglin・-rq・-nls・-robust、check1351Fixes-p3b (31 件、+10) が通る。
- 直した関数を使う既存の試験 (polr・clm・multinom・loglin・loglm・emmeans・ordinalProbData を使う test/*.test.ts の全部 48 ファイル 2510 件、
  fuzz135-models・fuzz135-realdata を含む) が通る。tsc のエラー 0 (自分のファイル)。
- 新しい回帰の試験 10 件のうち 9 件は、HEAD (e13b1358) のソースを一時ディレクトリに取り出して流し、落ちることを確かめた (1e12 の件は前から通る)。

### 変更したファイル (4 体目)
- src: `src/models/polr.ts` (許容 1e-11、中心化、maxit の検査、TSDoc)、`src/models/clm.ts` (別名の判定、重み 0 の行、predict の警告と cum.prob の区間、
  scale・nominal の contrasts の警告、nominal_test の NA の行、maxIter の検査、TSDoc)、`src/models/loglin.ts` (欠測の度数、警告、TSDoc)。
- 要因・配列: `briefs/check-1.35.1/factors/regression.json` (clmPredict の groups の 1 行)、`briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json` (種 1351004・1351005)。
- 実験: `experiments/fuzz1351-regression-ordinal.{R,json}` (大域変数の当てはめ、dev、配列)、写し `oracle/_fuzz1351-regression-ordinal.R`、
  新 `experiments/check1351-p3b-{rankprobe1,rankprobe2,rankprobe3,clmw0probe1,scaletestprobe1,loglinnaprobe1,clmalias1}.{R,txt}`、
  新 `experiments/check1351-p3b-fixes8.{R,json}`、新 `experiments/check1351-p3-chatgpt-request.md`。
- 試験: `test/fuzz1351-regression-ordinal.test.ts` (KNOWN・写し方・describe)、`test/check1351Fixes-p3b.test.ts` (+10 件)、
  `test/ordinal125edge.test.ts` (期待値の変更、上)、`test/fuzz1351-regression-loglin.test.ts` (KNOWN)。
- 記録: `experiments/check1351-p3b-log.md` (9 節)、この報告 (12 節)。`scripts/`・`test/helpers/fuzz.ts`・`experiments/fuzz1351-lib.R` は変えていない。
  作業中の `test/zz-p3g/` は消した。作業ツリーの p3e の変更 (qcc・mvt・smirnov・emmeans123edge・qccbt118Edge ほか) には触っていない。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-ordinal (MASS・ordinal・nnet、約 20 分、5 種)。regression-loglin は前のまま (MASS、数秒)。

### 残り
- 未着手の群: gee (6)、glmnet (4)、tobit・betareg (7)、BTm・countsToBinomial・qvcalc・worstErrors (5)、mle (4)、aov の道具 (7)。
  mle は要因の表を見た (control.* の不正な水準が多く、`error` の印と forbidden を要因の表に足す必要がある。SANN は乱数で exempt の候補)。
- 差異 DB: NEW-reg-34・35・20 の追記、NEW-reg-36〜50 の本文 (英日)、D0401・D0104・D0741 (decay の追記)・D0743・D0745 への追記。
- 統合で判断: multinom の D0741 (上)、6 つ目の種を足すか、UNRESOLVED-reg-1〜4 の依頼文の送付。

---

# P3b の続き (5 体目 p3h、2026-12-05、土台 86b04ca8、docker は `p3h-*`、記録は `experiments/check1351-p3b-log.md` の 10 節)

## 13. 順序・多項の 6・7 つ目の種、aov の道具 (完了)、gee (ほぼ完了、KNOWN 外 9)、tobit・betareg (途中)

### 順序・多項 (6 つ目と 7 つ目の種)
- 種 1351006 (2036 件): 新しい種類 0 (newBySet すべて 0)。ただし既知の種類の中に KNOWN 外 1 件: confint.polr の 0.99 水準 (外れ値) で R の下限が NA。
  ?profile.polr は alpha 0.01 (99% の切り捨て) までしかプロファイルしないので 99% の限界が R のスプラインの外に出る → **NEW-reg-49 の端** として KNOWN (有限の限界は幅の 1e-3 以内を確かめる)。
- 厳密には KNOWN 外が出たので **7 つ目の種 1351007** も流した (2374 件、R 約 25 分): KNOWN 外 2 件 → KNOWN を足して 0 (newBySet 0/…/0、1351007 は新しい種類 1 つを数えたがすべて既知の原因):
  (1) R の clm が**自分の既定の開始値**で "Non-finite log-likelihood at starting value" (cloglog・scale 式・外れ値・重み 1e8) → NEW-reg-39 の拡張 (rStats.js は code 1 の警告つきで当てはめ)。
  (2) confint.multinom の分離した 10 行で **rStats.js が分離の警告を出さない** (分散 > 1e6 を確かめて D0743 の種類に)。警告が出ないこと自体は rStats.js の不足の候補 (直していない、統合で判断)。
- 厳密には 8 つ目の種が次 (流していない)。

### aov の道具 (alias・dummy.coef・line・model.tables・proj・replications・se.contrast) — 完了
- 新 `fuzz1351-regression-aovtools` 326 件 (種 1351001〜04、+2 は single・largeN): alias 13/11/14/14、dummy.coef 10/11/10/11、line 11/11/11/11、model.tables 14/12/15/12、proj 11/14/13/15、replications 9×4、se.contrast 8×4。R 約 1 分。
- 新しい種類: 3 種で 21 → KNOWN と修正で 0、**4 つ目の種 1351004 で 0** (newBySet 0/0/0/0)。
- 直した (回帰の試験 `test/check1351Fixes-p3b.test.ts`、R の値 `experiments/check1351-p3h-fixes1.{R,json}`、直す前のソースで落ちることを確かめた):
  29. **se.contrast と model.tables の標準誤差**: y が 1e301 付近で残差平方和があふれ sigma = Inf → 残差を最大値で割って計算 (`src/models/aovTables.ts` の residualSigma)。TSDoc の変更なし。
- KNOWN (英文は試験の reason): D0940 (line の iter < 1・小数はエラー)、**NEW-reg-51** (r-fails: 欠測のある y で R の se.contrast が "'qr' and 'y' must have the same number of rows"。rStats.js は当てはめの行で計算、欠測行を除いたデータの値と一致を確認)、**NEW-reg-52** (r-inaccurate、D0684 の種類: y が 1e300・1e308 付近で R の QR・平方和があふれる。rStats.js は y × 2^-1000 の結果を戻したものと一致を確認、または定数の y の丸め残差)、D0517 の比較 (D0975 の種類: 定数の y・飽和したセル・1e300 付近の丸め残差を max|y| の 1e-10 以内で比べる)。
- 試験の写し方: replications の R のリストに残る数値項の空の要素を除いて比較、model.tables の "Design is unbalanced" は R ではメッセージなので実験で警告として記録。

### gee (geeglm・summary・vcov・predict・anova・QIC) — ほぼ完了 (試験は describe.skip、KNOWN 外 9 件)
- 最終: `fuzz1351-regression-gee` 770 件 (種 1351001〜04): geeglm 131/126/126/127 +2、summary 11×4 +1、vcov 14/15/13/14 +1、predict 15/14/14/15 +1、anova 12×4 +1、QIC 13/11/12/11 +1。R 約 30 分。
- 経過: 3 種 525 件で KNOWN 外 0 (newBySet 0/0/0) まで片づけた後、4 つ目の種の実行が、返らない子 (約 28 個) で容器のメモリが尽きて出力なしで終わった → x1 が 1e300・1e-300 付近と恒等以外のリンク (binomial・poisson・Gamma、gaussian の log・inverse、power) の組を forbidden にして**配列を作り直し 4 種で流し直した** (返らない子 6 個)。
- 4 種の結果: KNOWN 外 **9 件** (種 1351001〜03 の新しい配列で出たもの。**種 1351004 は新しい種類 0**、newBySet 3/3/2/0)。残り: geeglm #208 (scale)、summary #516、predict #641・#645 (値が大きく違う)、anova #679・#685、QIC #727 (R: rank deficient)・#735・#746。未調査なので試験は describe.skip (理由と番号を試験のコメントに)。
- 実験の仕組み: geepack は x1 が 1e300 付近 (Gamma・poisson・binomial) で**返らない** (`check1351-p3h-geeprobe4.txt`、setTimeLimit はコンパイル済みコードを止めない) → その組を forbidden にし、各ケースの R の値を `parallel::mcparallel` の子で計算して 30 秒で待つのをやめる (返らない子は実行の終わりまで残る。落ちた子は "R's process ended without a value")。R の既定 (epsilon 1e-4) は粗いので、epsilon・maxit が両方既定の行は R も rStats.js も 1e-10・200 (input.tight)。追従の当てはめ・QIC の再評価のため式とオプションは大域変数。
- KNOWN 外: 173 → 修正と KNOWN で **0** (newBySet 0/0/0)。
- 直した (回帰の試験 +2、R の値 `check1351-p3h-fixes{2,3}.{R,json}`、どちらも直す前のソースで落ちることを確認):
  30. **geeglm の列の尺度**: 1e-300 付近の列で "singular working information matrix" → 2^±30 を超える列は 2 の冪で割って当てはめ、係数・共分散を正確に戻す (`src/models/gee.ts`)。TSDoc の変更なし。
  31. **geeglm の waves**: geepack は waves を**異なる値の中の順位**で使う (1, 2, 4, 5 は AR(1) では 1, 2, 3, 4。あるクラスタだけの 6 で順位が動く: `check1351-p3h-geeprobe6.txt`、実験 2 回)。rStats.js は値の差だった → 順位に。**TSDoc 変更**: GeeOptions.waves、GeeResult.waves、GeeResult.model.waves。
- R の誤り・設計の違いと差異 DB の案 (試験の reason に英文):
  - **NEW-reg-54** (design、GlmOptions.link の TSDoc「quasi only」): quasi 以外の family の power リンクはエラー。R の family は任意のリンクオブジェクトを取り (power(λ≤0) は log)、geepack も当てはめる。**統合で判断**: makeFamily の制限を外せば R と同じ (glm にも効く)。
  - **NEW-reg-55** (r-fails): geepack は quasi 系と inverse.gaussian ("variance invalid.")、cauchit・sqrt・power(λ>0) ("mean.link invalid.") を拒む。rStats.js は当てはめる。
  - **NEW-reg-56** (r-fails): 欠測のあるデータで geepack が "nrow(zsca) and length(y) not match" (モデル枠は行を落とし、クラスタのデータは落とさない)。rStats.js は完全な行で当てはめ。
  - **NEW-reg-57** (design): rStats.js はクラスタを使う行 (欠測・重み 0 を除く) で作るので zcor もその対に合わせる (違えばエラー)。geepack は重み 0 の行を残す。
  - D0401 の種類: 固定の scale.value ≤ 0 はエラー (R の geese は scale.value を無視)、maxit 0.5 はエラー (R は反復なし)。
  - **NEW-reg-58** (r-fails): geepack のコンパイル済みの当てはめが返らない・落ちる (30 秒で打ち切り)。
  - **NEW-reg-59** (r-bug、ヘルプと違う): geepack の scale.fix = TRUE は尺度を**開始の glm の Pearson のモーメント (Σr²/N) に固定**し scale.value を使わない (geese は無視、geeglm は "variable lengths differ" で拒む。`check1351-p3h-geeprobe3.txt`、1 回で確定)。rStats.js は scale.value に固定。配列の tight な行には現れなかった (粗い行の NEW-reg-61 に含まれる) ので KNOWN には書いていない。
  - **NEW-reg-60** (r-inaccurate、D0654 の種類): x1 が 1e300・1e-300 付近 (や 2^-20 と他の軸) で geepack の列が失われる (NaN・Inf・0 の共分散、離れた推定値)。rStats.js は等変 (戻した x1 の当てはめと一致を確認)。
  - **NEW-reg-61** (design、NEW-reg-2 の種類): 既定の epsilon 1e-4 か maxit 2 の行は止まる点が違う (geepack は係数の最大の変化、rStats.js は相関・尺度を含み最大の係数に相対)。**条件が広い** (tight でない geeglm の違い全部) ので統合で見直しを。
  - **NEW-reg-62** (design): rStats.js の zcor は userdefined と fixed だけ。geepack は他の構造でも読む (independence は alpha 0 を報告、exchangeable・ar1 はクラスタごと 1 行でなければエラー、unstructured は列ごとに alpha: `check1351-p3h-geeprobe5.txt`)。
  - **NEW-reg-63** (design、D0979 の種類): 追従の関数の定数の応答 (退化)。
  - **NEW-reg-64** (r-fails): 2 行のクラスタの unstructured で geepack が "contrasts can be applied only to factors with 2 or more levels"。
  - D0979: 退化したデータの "singular working information matrix" (R は NaN・Inf か止まった点)。
  - 試験の写し方: R の `geese` の印 (scale.value の行は geese で当てはめ) を除く、fixed の R の alpha (1、zcor の係数) は比べない。
- **rStats.js の誤り (直していない、統合で判断)**:
  - **BUG-reg-10**: 1e8 + x の列の二項 GEE で作業情報行列が特異 (中心化なし。2 の冪の尺度合わせはずれに効かない)。R は当てはめる。
  - **BUG-reg-11**: geepack は開始の glm の警告 ("glm.fit: fitted probabilities numerically 0 or 1 occurred" など) を出すが rStats.js は捨てる (unreported)。
  - **BUG-reg-12**: 収束の判定が「epsilon × 最大の係数」なので、応答が 1e8 付近 (切片 1e8) だと epsilon 1e-10 でも傾きが 1e-2 手前で止まる (R の共分散は rStats.js の y − 1e8 の当てはめと一致)。係数ごとの判定に変えると test/gee.test.ts の AR(1) の欠けた waves の例が収束しない (相関の探索が 1e-9 までしか落ち着かない) ので戻した。
- BUG-reg-11 の KNOWN は 4 種の結果で geeglm・summary・predict・anova・QIC に広げた (開始の glm の警告だけが違うケース)。

### tobit・betareg (tobit・summary.tobit・betareg・summary・confint・predict・residuals) — 途中 (試験は describe.skip)
- 新 `fuzz1351-regression-tobit` 887 件 (種 1351001〜03): tobit 151/153/152 +2、summary.tobit 9/8/8 +1、betareg 37/35/35 +2、summary 8/8/9 +1、confint 12/11/12 +1、predict 59/56/56 +1、residuals 20/20/19 +1。
- 探り `check1351-p3h-tobitprobe1.{R,txt}`: R は left ≥ right・df=・parms < 3・t 以外の parms・重み 0 を拒む、maxiter ≤ 0・0.5 は開始値を返す、rel.tolerance ≤ 0 は収束しない、toler.chol は効かない、betareg の maxit は optim のもの (結果に効かない)。
- KNOWN 外 260 件 (R の NA の係数を除いて比べた後)。粗い仕分け: rStats.js の "initial iteration failed" 44 (D0653: R は NA の値か警告で進む)、"invalid control" 28 (rel.tolerance・toler.chol < 0、D0653 の拡張)、contrasts の 1 水準 13 (rStats.js は存在する水準で因子を作る、R は空の水準を NA の係数で残す)、R の "'names' attribute" 31 (D0654: R の survreg が列を落とせず失敗)、betareg 系の R の失敗 ("non-finite value supplied by optim"・"leading minor"・"missing value") 約 70、betareg の maxit < 1 (D0401) 9、tobit の値の違い 40 (係数の数が違う: contr.sum の g に R が NA を返す例あり、未調査)。
- 次の担当へ: KNOWN を書いて describe.skip を外し、4 つ目の種。

### exempt に入れたもの (`briefs/check-1.35.1/exempt.json`)
- options: geeglm/family.variance、geePredict/newoffset (R の predict.geeglm は無視)、tobit/df (R にない、D0761)。
- values: geeglm の family.variance の 5 値、link・family.link の cauchit・sqrt・1/mu^2、family.family の inverse.gaussian・quasi・quasibinomial・quasipoisson (geepack が拒む。名前の形では 1 行ずつ R のエラーと比べている)。
- fn-map: geeglm (std.err・scale.fix・scale.value をそのままのキーに)、vcov.geeglm → geeVcov、anova.geeglm → geeAnova、confint.betareg → betaregConfint。
- 統合へ: geeglm の **family.link.power** は配列で使っている (family = list(family, link = list(power))) が、`fuzz-coverage.mjs` は 2 段の入れ子を数えないので未照合に残る (fn-map の写しでも変わらない)。道具の対応か exempt かの判断を。

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野)
- 関数 未照合 33 → **13** (残りは glmnet 4、mle 4、BTm・countsToBinomial・qvcalc・worstErrors・btAbilities 5)、キー 141 → 85 (母数 240 → 237: exempt)、値 122 → 32 (182 → 167)、組 未照合 41838 → 28449 (総数 62868 → 61010: error の水準と forbidden)、3 個の組 22639 → 18526、軸の抜け 422 → 191。
- 注意: tobit・betareg の 7 関数と gee の 6 関数は実験の出力で数えているが試験は describe.skip (gee は 761 件が KNOWN か一致、tobit は未仕分け)。

### 要因の表 (`briefs/check-1.35.1/factors/regression.json`、関数の行だけ手で。groups は変えていない、rqSummary の groupsEdited はそのまま)
- geeglm (maxit・family.family・link.power・family.link.power の error、forbidden)、tobit (right < 0 の error、left ≥ right・parms の forbidden、parms ≥ 1 を 5、control.maxiter の error)、betareg (maxit の error)、line (iter の error)、aov の道具・tobit・betareg の追従に共通の軸の forbidden。$comment に p3h の段落。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
- GeeOptions.waves、GeeResult.waves、GeeResult.model.waves (順位で使う)。

### 既存の試験の期待値を変えた所
- なし (`test/fuzz1351-regression-ordinal.test.ts` は KNOWN を 3 件足しただけ)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-regression-ordinal (2374 件、7 種)・-aovtools (326 件)、check1351Fixes-p3b (34 件、+3) が通る。-gee (770 件、KNOWN 外 9) と -tobit は describe.skip。回帰の全 fuzz1351 試験・直した関数を使う既存の試験・fuzz135-models・-realdata をまとめて 22 ファイル 241 件が通る。
- 直した関数を使う既存の試験: modelTables・seContrast・aovTables を使う 7 ファイル + fuzz135-models・fuzz135-realdata (72 件)、geeglm を使う 8 ファイル + 回帰の試験 + fuzz135-models・-realdata (198 件) が通る。tsc のエラー 0 (自分のファイル)。

### 変更したファイル (5 体目)
- src: `src/models/aovTables.ts` (residualSigma)、`src/models/gee.ts` (列の 2 の冪の尺度、waves の順位、TSDoc)。
- 要因・配列・対応: `briefs/check-1.35.1/factors/regression.json` (上の関数の行と $comment)、`briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json` (種 1351006・07)、新 `arrays/fuzz1351-regression-{aovtools,gee,tobit}.json`、`briefs/check-1.35.1/{fn-map,exempt}.json` (追記)。
- 実験: `experiments/fuzz1351-regression-ordinal.{R,json}` (7 種)、新 `experiments/fuzz1351-regression-{aovtools,gee,tobit}.{R,json}`、写し `oracle/_fuzz1351-regression-{ordinal,aovtools,gee,tobit}.R`、新 `experiments/check1351-p3h-{aovprobe1,geeprobe1..6,tobitprobe1}.{R,txt}`、新 `experiments/check1351-p3h-fixes{1,2,3}.{R,json}`。
- 試験: 新 `test/fuzz1351-regression-{aovtools,gee,tobit}.test.ts`、`test/fuzz1351-regression-ordinal.test.ts` (KNOWN 3 件)、`test/check1351Fixes-p3b.test.ts` (+3 件)。
- 記録: `experiments/check1351-p3b-log.md` (10 節)、この報告 (13 節)。`scripts/`・`test/helpers/`・`experiments/fuzz1351-lib.R`・`oracle/fuzz1351.R`・`test/fixtures/`・`todo.json`・`coverage.json` は変えていない (coverage.json は一度書いてしまい HEAD から戻した)。p3e の変更には触れていない。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-aovtools (stats、約 1 分)、regression-gee (geepack、parallel の mcparallel を使う。約 30 分、返らない子が 6 個ほど残る。メモリ 1200m で 28 個では尽きた)、regression-ordinal は 7 種 (約 25 分)。regression-tobit (AER・betareg、約 5 分) は試験が skip の間は不要。

### 差異 DB の案のまとめ
- 新: NEW-reg-51・52 (aov)、54〜64 (gee)。既存に追記: D0940 (line、変更なし)、D0517/D0975 (aov の道具の丸め残差の比べ方)、D0401 (geeglm の scale.value ≤ 0・maxit 0.5、betareg の maxit)、D0979 (geeglm の退化)、NEW-reg-39 (R 自身の開始値)、NEW-reg-49 (99% の端)、D0743 (警告なしの分離)。

### 残り
- gee の KNOWN 外 9 件 (上) と describe.skip の解除、tobit・betareg の仕分け (上)、glmnet (4)、BTm ほか (5)、mle (4)。順序・多項の 8 つ目の種 (厳密には)。統合で判断: NEW-reg-54 (power リンク)、BUG-reg-10〜12、NEW-reg-61 の広さ、multinom の分離の警告、family.link.power の数え方。

## 14. 6 体目 (p3k、土台 8e38d33d、docker は p3k-*): gee — 完了 (describe.skip を外した)

### gee (geeglm・summary・vcov・predict・anova・QIC)
- ケース数は 13 節のまま (770 件、種 1351001〜04)。R は流し直していない (rStats.js の修正と KNOWN の仕分けだけ)。
- KNOWN 外 9 → **0**、newBySet 0/0/0/0 (最後の種 1351004 も 0)。broad だった **NEW-reg-61 (既定の epsilon・maxit 2 の行すべて)** を外したら
  違いは 3 件だけになり、それぞれ条件を絞った KNOWN に (下)。
- 実験 2 回 (`check1351-p3k-geeprobe{1,2}.{R,txt}`) で **geepack の停止の判定が決まった** (BUG-reg-12、ユーザー離席中の決定どおり 2 回で):
  係数 (与えた列の尺度)・alpha・尺度の**変化の絶対値の最大**が epsilon 以下 (和・Euclid ノルムでない: epsilon 1.1e-4 の位置で判別)。
  尺度の出発点は開始の glm での moment、alpha は 0 (maxit 1 で止まる epsilon 0.09 と 0.08 で判別。y × 1e6 で停止が k3 → k10 に動く
  ので尺度の変化も絶対値で入る)。開始の glm は glm 自身の既定の制御で収束したもの (R の maxit 1 の係数 = 収束した glm)。
- 直した (回帰の試験 `test/check1351Fixes-p3b.test.ts` +6 件、R の値 `experiments/check1351-p3k-fixes1.{R,json}`、6 件とも直す前のソースで落ちることを確認):
  32. **BUG-reg-12 停止の判定** を geepack のものに (上)。y が 1e8 付近で丸めの揺れ (傾き 1e-9、尺度 1e-7) が epsilon 1e-10 を超え続ける所は、
      残差の丸めから見積もった揺れ (4 ν √n × モデルの標準誤差、alpha は 4ν、尺度は 4ν × 尺度。ν = 8 eps max|y, μ| / 残差の RMS) 以内を変化なしとみなす
      (geepack はそこで maxit まで黙って回る。値は R と一致)。ar1 の alpha の探索を導関数の二分法で倍精度まで詰めた (三分探索は 1e-9 で揺れ、
      p3h が係数ごとの判定で gee.test.ts の AR(1) の例を収束させられなかった原因。今回その試験は通る)。
  33. **BUG-reg-13 (新) 重みのある尺度と alpha**: 尺度は Σ w r²/V / **Σw** (n でなく)、exchangeable の alpha は Σ w_j w_k e_j e_k / Σ w_j w_k / 尺度
      (geeprobe2 で R の値と 1e-15 で一致。ar1・unstructured・userdefined も同じ対の重みにした: **未検証** (配列の tight な重みつきの行はこの 3 構造で一致か他の KNOWN)。
      #208 (Gamma・重み) はこれだった。
  34. **BUG-reg-10 1e8 + x の列**: 切片がある時、平均が広がりの 1024 倍を超える列を中心化して当てはめ、切片と共分散を A C A' で戻す。R の x1 − 1e8 の当てはめと一致 (#516)。
  35. **BUG-reg-11 開始の glm の警告**: 先頭に出す (glm 自身の制御で当てはめるようにしたので R と同じ警告になる)。
  36. **QIC の QICC**: クラスタ数 ≤ 母数 + 1 で NaN だった → R と同じく式の値 (負か Inf。3 クラスタ・4 母数で QIC − 20)。
- KNOWN (英文は試験の reason):
  - **NEW-reg-65** (新、r-fails / r-inaccurate): 二項で x1 = 1e8 + x のとき geepack の階数の検査が "Model matrix is rank deficient" で止まる、Wald の solve が
    "computationally singular"、または sandwich が桁を落とす (#516 の x1 の標準誤差 0.0050007、R 自身の x1 − 1e8 では 0.0050367)。rStats.js はずらしに依らない (確認つき)。
    poisson の応答 1e8 付近では R の開始の glm が "glm.fit: algorithm did not converge" (逸脱度が 1e8 の丸めで動く)、ほかの値は一致 (確認つき)。
  - **NEW-reg-66** (新、design): rStats.js は alpha を [−0.99, 0.99] に抑える。3 クラスタ × 2 行では推定が端に着き、geepack は −1 に達するか越える
    (alpha −1.0000000000000002、共分散 1e-26、anova の df 0 と "NaNs produced"。#645 は −1 を越えて +0.97 に着く)。
  - **NEW-reg-59** を KNOWN に (scale.fix = TRUE: R は開始の glm の moment に固定)。確認: rStats.js の scale.value に R が固定した尺度を入れると R と一致 (#486)。
  - **NEW-reg-61 (絞った)**: rStats.js 独自の警告 "geeglm did not converge in <maxit> iterations" だけが違う (geepack は maxit で止まっても何も言わない:
    geeprobe1 で maxit 1〜12 に警告なし)。値は一致。
  - D0743 の種類 (分離): 開始の glm が別の点で止まり (D0104 の警告)、maxit 2 の GEE がそこから始まる (#390)。
  - 外した KNOWN: BUG-reg-10・11・12 (直した)、広い NEW-reg-61。
- **rStats.js の誤り (直していない、統合で判断)**: **BUG-reg-14** (glm、tests 分野のファイルなので触れていない): glm の「線形予測子がまだ動いている
  (分離)」の警告 (D0104) が identity リンクで応答が 1e8 付近 (Gamma、#131) に出る (eta を単位なしとみなす判定、identity では応答の単位)。
- 統合で判断: rStats.js 独自の未収束の警告 (geepack は出さない) を残すか (NEW-reg-61 の設計の違いとして差異 DB に)。NEW-reg-54 (power リンク) は
  決定どおり TSDoc の制限のまま (差異 DB の設計の違いの案)。
- NEW-reg-60 (尺度の軸で rStats.js が等変なら R の誤り) は広いまま (scale.fix の行も含む 67 件)。R の値を使う確認ができないので統合で見直しを。

### TSDoc を変えた所
- `GeeOptions.epsilon` (「係数・相関の母数・尺度のどの変化も epsilon 以下で止まる (geepack と同じ絶対値)」)。

### 既存の試験の期待値を変えた所
- なし (test/gee.test.ts の 13 件はそのまま通る)。

### tobit・betareg (tobit・summary.tobit・betareg・summary・confint・predict・residuals) — 完了 (describe.skip を外した)
- `fuzz1351-regression-tobit` 5 種で 1473 件 (種 1351004・05 を足した。古い種の R の値は前の実行と完全に一致): tobit 151/153/152/151/153 +2、
  summary.tobit 9/8/8/9/8 +1、betareg 37/35/35/36/37 +2、summary 8/8/9/8/8 +1、confint 12/11/12/12/12 +1、predict 59/56/56/57/56 +1、
  residuals 20/20/19/19/20 +1。R は 5 種で約 7 分 (2 本同時に流した時間)。
- KNOWN 外: 3 種で 260 → **0** (newBySet 0/0/0)。4 つ目の種 1351004 で KNOWN 外 4 件 (BUG-reg-15・D0987・NEW-reg-72 の拡張) → KNOWN を足して 0。
  5 つ目の種 1351005 で KNOWN 外 5 件 (重み 1e8 のスパイク (D0987 の種類)、betareg の contrasts と maxit (NEW-reg-67 の種類・BUG-reg-18)、
  betareg の未収束の警告 (BUG-reg-19)、定数の応答の residuals (D0979)) → KNOWN を足して 0 (newBySet 0/0/0/0/0)。
  **厳密には 6 つ目の種が要る (流していない)**。
- 試験の写し方を 2 つ直した: (1) R の NA の係数をすべて除いていたので、rStats.js の別名の列 (x2 = 2x、NaN) と長さが合わなかった → 行に無い g の水準の NA だけ除く
  (別名の列は R の NA と rStats.js の NaN で比べる)。(2) summary.tobit の R の記録は Wald の統計量だけ (df と p は印字の時に計算) → 統計量だけ比べる。
- rStats.js の修正: なし (下の BUG-reg-15 は survreg (生存の分野のファイル) なので直していない)。
- KNOWN (英文は試験の reason):
  - D0653 (no events): left・right の間に打ち切られない応答がない (または 1 値だけ) → rStats.js は "initial iteration failed"、R は止まった所 (NA の係数)。44 件。
  - **D0653 の拡張** (design): control の rel.tolerance・toler.chol が負、maxiter が負か小数はエラー (R の survreg は受け取る。rel.tolerance 負は収束しない、
    toler.chol は効かない、maxiter 0.5 は開始値: p3h の tobitprobe1)。
  - **NEW-reg-67** (design、D0761 と一緒に): AER の tobit は contrasts を無視する (survreg に渡り、survreg にその引数はない。contr.sum でも R の名前は gb・gc)。
    rStats.js は適用する。
  - **NEW-reg-68** (design): rStats.js の因子の水準は使う行にあるものだけ (データは文字列で、R の宣言された水準を持たない)。水準 1 つで "contrasts can be applied only
    to factors with 2 or more levels"、無い水準の係数 (R の NA) は写し方で除く。基準の水準 a が無いと R は gb・gc が切片と別名 → 別の母数の付け方の同じ当てはめ
    (対数尤度と尺度が一致することを確認)。contr.sum (R は無視) の行も同じ確認で。
  - **D0654** (r-fails、既存): survreg は極端な単位の x を警告なしで落とす (NA)、または "'names' attribute [k] must be the same length as the vector [2]"・
    "infinite argument in coxph.wtest"・"missing value where TRUE/FALSE needed" で止まる / すべて NA。rStats.js は列の尺度を合わせて当てはめる。
  - **NEW-reg-69** (design): toler.chol ≥ 0.5 を rStats.js はコレスキーの軸の許容として使い、その割合未満の列を別名 (NaN) にする。R では効果が見えない。
    **統合で判断**: toler.chol を R のように効かなくするか (挙動の変更なので決めていない)。
  - **NEW-reg-70** (note、D0987 の種類): 対数尺度の分布で応答が 1e8 付近: log(1e8 + y) は 18.42 の上で 1e-8 の広がり → 条件数 1e-7 程度、尺度 1e-8、
    同順位があると尺度 → 0 で尤度が上がり続ける (R は 1e-9〜1e-11 の尺度で "Ran out of iterations")。両者は別の点で止まる (両方の尺度 < 1e-5 を条件に)。
  - D0987 の種類: 打ち切られない応答が自由な母数 (推定できる係数と尺度) 以下 → 尤度に上限がない、R は反復を使い切る。
  - **NEW-reg-71** (r-fails): betareg で x が極端な単位か 1e8 + x: R の開始値の optim が "non-finite value supplied by optim"・"missing value where TRUE/FALSE
    needed"、共分散が "the leading minor of order 2 is not positive"。rStats.js は x の単位・ずらしに依らない (確認つき) か、自分も退化 (Fisher scoring
    が収束しない、行の数が母数 6 以下)。
  - **NEW-reg-72** (r-fails): AER の summary.tobit の Wald 検定が NA の係数 (行に無い水準、D0654 で落ちた x) で "there are aliased coefficients in the model"、
    少ない行で "residual df = 0"。rStats.js は表を出す。
  - **NEW-reg-73** (未解明): 4 行・水準が 1 つ欠け・contr.sum・maxit 2 か toler.chol 0 の 2 件。#287 は母数の付け方が違う同じ当てはめが別の点で止まる (maxiter 2)。
    #259 は R の survreg が gc も別名とみなす理由が分からない → 依頼文 (項目 5) へ。
  - D0401 の種類: betareg の maxit < 1 (小数も) はエラー (R は optim の maxit で結果に効かない)。D0979: 定数の応答で betareg の精度に有限の推定値なし。
- **rStats.js の誤り (直していない、統合で判断)**:
  - **BUG-reg-15** (survreg、生存の分野のファイル): 重み 1e8 と極端な単位の x で係数が NaN (切片、または x と g の列)、対数尤度がスパイク (8.8e8)。
    重みを外すと有限。R は x を落として別の点で止まる (#537・#572、種 1351004)。
  - **BUG-reg-18** (betareg): rStats.js の maxit は自分の Fisher scoring を止める (maxit 2 で最大の手前、警告なし)。R の maxit は optim のもので、その後の scoring は
    収束まで続く (maxit を外すと R と一致を確認)。直すなら maxit を R と同じく結果に効かないものにするか、未収束の警告を出す。
  - **BUG-reg-19** (betareg): Fisher scoring が対数尤度を 1e-12 相対まで下げる歩を受け入れるので、最大の近くで 3e-6 ほどさまよい maxit 5000 で
    "the Fisher scoring did not converge" (遅い: 1 件で数秒、試験の時間の大半)。R は収束。値は R と 1e-6 以内 (予測 2e-7)。
- 試験の時間: 既知の判定が betareg を当て直すので 1 回 70 秒ほど (単独)。当てはめをケースごとに使い回すようにし、it に 600 秒の上限を付けた (全体の 120 秒では負荷時に超えた)。
- exempt: なし。

### mle (mle・mleSummary・mleConfint・mleProfile) — 完了 (新しい実験、試験は通る)
- 新 `fuzz1351-regression-mle` 1005 件 (種 1351001〜04): mle 197/192/192/195 +2、summary 8/8/9/8 +1、confint 12/14/14/13 +1、profile 35/34/36/33 +1。R 約 1 分。
  尤度は標本 X の正規分布の (mu, lsig = log σ)、試験に同じ演算の順で書いた。後続は既定の当てはめ (開始は丸めた中央値と log sd)。
- 要因の表 (mle の行): control.* は optim の水準を写し、**parscale・fnscale・ndeps の 0 を error の印** (R の optim が拒む / ヘッセ行列が
  "non-finite finite-difference value")、**forbidden**: Brent は fixed (自由な母数 1 つ) と両方の境界が要る、軸の一般の組。groups は手で (境界と method、maxit と method、fixed と method、groupsEdited)。
- 実験の作り直し 2 回 (記録 11 節): (1) confint が標準出力に "Profiling..." を出して JSON が壊れた → capture.output。(2) fixed と自由な母数だけの境界で
  R が "missing value where TRUE/FALSE needed" (境界は start のすべての母数に名前を付ける形にした)、nobs は整数で渡す (R の slot は integer)。
  (3) na の軸は半分の行で尤度が NA になりすべて止まるので配列から外し exempt に。それでも mle の 778 件中 547 件は R のエラー (scaleHuge で尤度があふれる 97%、
  nobs 0.5 の slot、ヘッセ行列の特異など。rStats.js も止まり、エラーどうしとして一致)。値で比べられたのは約 230 件。
- **SANN**: R と同じ乱数列を再現できる (setSeed で R の生成器を同じ種に)。値のある SANN 26 件のうち 15 件がそのまま一致、残りは下の KNOWN (nobs の警告など)。exempt は不要。
- KNOWN 外: 初回 145 → 実験と rStats.js の修正と KNOWN で **0**。最後の種 1351004 は新しい種類 0 (newBySet 0/0/0/0)。
- 直した (回帰の試験 +2、R の値 `experiments/check1351-p3k-fixes2.{R,json}`、どちらも直す前のソースで落ちることを確認):
  37. **mle の境界の外の開始値**: R は "start values do not satisfy constraints" と警告して開始値を境界に移す (R の推定値が境界のまま動かない例で確認)。
      rStats.js は外から最適化していた → 同じく警告して移す。**BUG-reg-16**。
  38. **mleProfile の格子の端**: zmax ≤ 0 なら推定値だけ (rStats.js は各側 1 歩)、alpha 0 (zmax Inf、del Inf) も推定値だけ (rStats.js は "initial value in
      'vmmin' is not finite")、zmax を与えずに alpha が [0, 1) の外なら R と同じくエラー (R: "missing value where TRUE/FALSE needed")。**BUG-reg-17**。
- KNOWN (英文は試験の reason):
  - **NEW-reg-74** (design): R の mle は nobs を integer の slot に持つので小数の nobs はエラー (rStats.js は数を受ける)。負の nobs では R の BIC が "NaNs produced" と
    警告 (実験が呼ぶ BIC の警告。rStats.js の当てはめの bic は NaN で警告なし)。
  - D0106 (CG の R の cgmin)、D0920 (confint の exact)、D0969 (mleProfile の maxsteps・del の格子)、D0401 の種類 (SANN の temp ≤ 0、optim と同じ)、
    NEW-num-10 (Nelder-Mead・CG の maxit ≤ 0 で R の par が未設定の記憶 → ヘッセ行列で止まる)。
  - **NEW-reg-75** (note): 標本が 95.367 (1e8 × 2^-20) で広がり 2e-6: lsig (−13 付近) の最小は平方和の丸め (1e-5) までしか決まらず、両者の BFGS は lsig で 5e-5 離れて止まる (1e-4 以内を確認)。
  - **NEW-reg-76** (note): 両方 maxit で止まった同じ点 (R の convergence 1、分散が負: 最小でない) のヘッセ行列は丸めの大きさの差から取るので 1e-3 以内でしか合わない。
- exempt: mle・mleSummary・mleConfint・mleProfile の na の軸 (理由: 尤度は利用者の関数で、データの欠測はどの点でも NA)。fn-map: summary.mle・confint.mle・profile.mle。
- TSDoc の変更: なし (mleProfile の zmax・alpha の TSDoc はそのまま。必要なら「zmax ≤ 0 は推定値だけ」を足す案)。

### 順序・多項 (8・9 つ目の種)
- 種 1351008 (計 2701 件、R 23 分、前の 7 種の R の値は 1 件を除き同じ: 前回時間切れだった anova.polr 1 件に今回は値があり一致): KNOWN 外 1 件 →
  **NEW-reg-41 の種類 (polr)**: 少ない行で分離に近い (R の当てはめた確率 1e-14) probit、逸脱度は一致 (1e-7 以内を確認)、係数は平らな最大の別の点 (5% 違う)。
- 厳密には次が要るので種 1351009 (計 3029 件、R 29 分、前の 8 種の値は完全に一致): KNOWN 外 2 件 → KNOWN を足して 0:
  (1) confint.clm の profile で R 自身が "profile may be unreliable for x1 because only 5 steps were taken down" (外れ値・少ない行) → **NEW-reg-49** (R のスプラインの限界)。
  (2) scale_test の x1 の行の当て直しで R の対数尤度が低い (−57.95、rStats.js −54.59) → **NEW-reg-34** の種類 (R の当て直しが最大の手前で止まる)。
- **厳密には 10 個目の種が要る (流していない、R 約 30 分)**。

### scripts/fuzz-coverage.mjs (2 段の入れ子のキー)
- 名前つきリストの中の名前つきリスト (geeglm の family = list(family, link = list(power))) の要素も数えるようにした (既存の処理の後に要素を数える処理を
  足しただけで、それまでの数え方は変えていない)。geeglm の family.link.power が 0 → 120 件 (回帰のキーの未照合 85 → 84、組 28449 → 28313、3 個の組 18526 → 18486)。

## 15. 6 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野。13 節の終わり → 今)
- 関数 未照合 13 → **9** (残り: glmnet・cvGlmnet・glmnetCoef・glmnetPredict、btm・btAbilities・countsToBinomial・qvcalc・worstErrors)、
  キー 85 → 54、値 32 → 24、組 未照合 28449 → 20542 (総数 61010 → 60671: mle の error の水準と forbidden)、
  3 個の組 18526 → 18708 (総数 29494 → 37280: mle の groups を手で足したため)、軸の抜け 191 → 148。
- test/fuzzCoverage.test.ts は落ちる (todo.json の項目が網羅された / 減った。todo.json は統合で `--write-todo` を。もう 1 件は前からある descriptive の qcc の groups の問題)。

### exempt に入れたもの
- axes: mle・mleSummary・mleConfint・mleProfile の na (尤度は利用者の関数で、データの欠測はどの点でも NA。両者ともその場で止まる)。
- fn-map: summary.mle → mleSummary、confint.mle → mleConfint、profile.mle → mleProfile (also: mle)。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
- `GeeOptions.epsilon` だけ。

### 既存の試験の期待値を変えた所
- なし。既存の fuzz の試験は KNOWN の追加・写し方の修正だけ (gee: KNOWN の置き換え、tobit: R の NA の除き方と summary.tobit の Wald の写し方、ordinal: KNOWN 3 件)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で回帰の fuzz1351 の全 9 ファイル (robust・nls・loglin・rq・aovtools・ordinal (9 種)・gee・tobit (5 種)・mle)、check1351Fixes-p3b (42 件、+8)、
  geeglm・mle・betareg・tobit を使う既存の試験、fuzz135-models・fuzz135-realdata をまとめて 33 ファイル 420 件: fuzzCoverage の 7 件 (上) 以外すべて通る。
  tsc のエラーは自分のファイルに 0。
- 修正の回帰の試験 8 件はすべて直す前のソースで落ちることを確認。

### 変更したファイル (6 体目)
- src: `src/models/gee.ts` (停止の判定・丸めの揺れ・開始の glm・重みつきの尺度と alpha・中心化・ar1 の探索・QICC・TSDoc)、`src/models/mle.ts` (境界の外の開始値、mleProfile の格子の端)。
- scripts: `scripts/fuzz-coverage.mjs` (2 段の入れ子のキー、足しただけ)。
- 試験: `test/fuzz1351-regression-gee.test.ts` (describe.skip を外し KNOWN を整理)、`test/fuzz1351-regression-tobit.test.ts` (同、写し方の修正、時間の上限)、
  `test/fuzz1351-regression-ordinal.test.ts` (KNOWN 3 件)、新 `test/fuzz1351-regression-mle.test.ts`、`test/check1351Fixes-p3b.test.ts` (+8 件)。
- 実験: `experiments/fuzz1351-regression-{tobit,ordinal}.{R,json}` (種を足した)、新 `experiments/fuzz1351-regression-mle.{R,json}`、写し `oracle/_fuzz1351-regression-{tobit,ordinal,mle}.R`、
  新 `experiments/check1351-p3k-geeprobe{1,2}.{R,txt}`、新 `experiments/check1351-p3k-fixes{1,2}.{R,json}`。
- 表など: `briefs/check-1.35.1/arrays/fuzz1351-regression-{tobit,ordinal}.json` (種)、新 `arrays/fuzz1351-regression-mle.json`、
  `briefs/check-1.35.1/factors/regression.json` (mle の行と $comment)、`briefs/check-1.35.1/{fn-map,exempt}.json` (追記)。
- 記録: `experiments/check1351-p3b-log.md` (11 節)、`experiments/check1351-p3-chatgpt-request.md` (項目 5)、この報告 (14・15 節)。
- 触れていない: oracle/fuzz1351.R・scripts/oracle.sh・test/fixtures/・todo.json・coverage.json (一度 `--help` で書いてしまい HEAD の内容に戻した)・docs/・p3j のファイル。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-mle (stats4、約 1 分)、regression-tobit は 5 種 (AER・betareg、約 7 分)、regression-ordinal は 9 種 (約 30 分)、regression-gee (13 節のまま)。

### 差異 DB の案のまとめ (英文は試験の reason)
- 新: NEW-reg-65 (gee の 1e8 + x)、66 (gee の alpha の上限 0.99)、67 (AER の tobit・betareg が contrasts を無視)、68 (使う行の水準)、69 (tobit の toler.chol)、
  70 (対数尺度の分布と 1e8 の応答)、71 (betareg の R の optim の失敗)、72 (summary.tobit の Wald の失敗)、73 (未解明)、74 (mle の nobs)、75・76 (mle の note)。
- 既存に追記: NEW-reg-59 (scale.fix の確認つき KNOWN)、NEW-reg-61 (絞った: rStats.js 独自の未収束の警告)、D0653 (control の負の値)、D0654 (tobit)、D0987 (重み 1e8・
  打ち切られない応答の少なさ)、D0743・D0104 (gee の分離)、D0106・D0920・D0969・NEW-num-10 (mle)、NEW-reg-41・49・34 (順序)。
- 直したもの (CHANGELOG の案): geeglm の停止の判定・重みつきの尺度と alpha・1e8 + x の列・開始の glm の警告・QICC、mle の境界の外の開始値、mleProfile の格子の端。

### 統合で判断を
- BUG-reg-14 (glm の分離の警告が identity リンクの 1e8 の応答で出る)、BUG-reg-15 (survreg の重み 1e8 で NaN)、BUG-reg-18・19 (betareg の maxit と収束の判定。19 は試験の時間の大半)、
  NEW-reg-69 (toler.chol を R のように効かなくするか)、NEW-reg-61 (geeglm 独自の未収束の警告を残すか)、NEW-reg-74 (mle の小数の nobs を拒むか)、
  NEW-reg-54 (決定どおり今の設計)、NEW-reg-60 (尺度の軸の広い KNOWN: scale.fix の行も含む)。
- 重みつきの ar1・unstructured・userdefined の alpha の対の重みは exchangeable からの類推 (R で未検証)。

### 残り
- 厳密な終わりの条件: tobit の 6 つ目の種、順序・多項の 10 個目の種 (どちらも最後の種で KNOWN 外が出たため。流していない)。
- 未着手: glmnet (4 関数)、BTm ほか (5 関数)。
- mle の実験は R のエラーが多い (778 件中 547): scaleHuge の行と nobs 0.5 をエラーの水準として 1 行ずつにすれば値の比較が増える。
- 外部の読み手への依頼文に項目 5 (survreg の別名の判定、#259) を足した。送るのはユーザー。

# P3b の続き (7 体目 p3l、2026-12-05、土台 35c18e42、docker は `p3l-*`、記録は `experiments/check1351-p3b-log.md` の 12 節)

## 16. 統合の判断待ちの反映 (ユーザー離席中の推奨どおり) と終わりの条件

### 直したもの (回帰の試験 `test/check1351Fixes-p3b.test.ts` +5 件、R の値 `experiments/check1351-p3l-fixes1.{R,json}` と `check1351-p3l-geeprobe1.{R,txt}`。5 件とも直す前のソース (HEAD の src を取り出した木) で落ちることを確かめた)
39. **BUG-reg-19 betareg のさまよい**: 原因は「対数尤度が 1e-12 下がる歩の受け入れ」だけでなく、Fisher scoring が最大の周りで**振動**していたこと (期待情報が観測情報と大きく違う外れ値 0.999 の例で、全歩が方向に沿った根の 2 倍: スコアの符号が毎回反転し大きさが減らない)。方向に沿った目的の傾きの符号が変わるときに割線で歩を切る (2 次なら厳密) → 88 回で収束 (R と 1e-10)。さらに、尤度が端へ上がり続ける退化した当てはめ (R も失敗) は「2^-20 未満の歩で上がらないことが 10 回」で止める。試験 1 本 70 秒 → **45 秒** (上限 600 秒を外した)。重み 1e8 の 2 件だけは 1 歩 1e3 ずつ上がり続けて上限まで回る (7 秒と 6 秒、R は失敗)。
40. **BUG-reg-18 betareg の maxit**: R と同じ意味 (R の最適化の反復の上限で、その後 Fisher scoring が最大 200 回 (fsmaxit) 続く) に。rStats.js は scoring を maxit 回 + 200 回まで。有限の数なら何でも受ける (R と同じく 1 未満・小数も。R の 4 つの maxit は互いに fstol 1e-8 以内で一致)。収束しなければ "the Fisher scoring did not converge" (前から)。**TSDoc 変更**: `BetaregOptions.maxit`。
41. **BUG-reg-14 glm の分離の警告**: 線形予測子が単位を持つリンク (identity・inverse・sqrt・power) では最後の歩を max|eta| に相対で見る (単位のないリンク logit・probit・cauchit・cloglog・log は今までどおり 0.1)。R の glm は geeglm #131 のデータで警告なし (fixes1)。TSDoc の変更なし。
42. **gee の対の順序 (BUG-reg-20、新)**: BUG-reg-13 の確認 (geeprobe1、2 回のうち 1 回で確定) で見つけた。rStats.js はクラスタ内の対を (2,1), (3,1), (3,2), (4,1), … の順に数えていたが geepack は 1:2, 1:3, 1:4, 2:3, … (クラスタ 3 行までは同じ順なので配列では出なかった)。zcor の行の読み方と unstructured の alpha の並びを geepack の順に。直した後、重みあり・なしの ar1・unstructured・userdefined の 6 つの当てはめが R と 1e-14 で一致 → **BUG-reg-13 の対の重み w_j w_k は 3 構造とも正しいことを確認** (コード変更なし)。userdefined はこの例で両者とも周期 2 で maxit まで回り同じ点で止まる。TSDoc の変更なし (GeeOptions.zcor の説明に順序を書く案: 「one row per pair j < k of a cluster's rows, in the order 1:2, 1:3, ..., 2:3, ... (geepack's)」)。
43. **tobit の right = 0 (新)**: interval2 の下限 0・上限 Inf を左打ち切りと読んでいた (対数時間の分布の規則) → 位置尺度の分布では右打ち切りに (`src/models/survreg.ts`)。tobit の 6 つ目の種の #801 で出た。TSDoc の変更なし。
44. **NEW-reg-74 mle の小数の nobs**: R と同じく最適化の後に R の文言でエラー。**TSDoc 変更**: `MleOptions.nobs`。

### 直さなかったもの
- **BUG-reg-15** (survreg、重み 1e8 で NaN): 開始の尺度が重い行で決まる積率から小さすぎ、他の行の極値の項があふれて開始の対数尤度が -Inf、そこからの Newton の歩がすべて NaN。開始の尺度を有限になるまで倍にする修正を試したが、上限のない尤度で -1e246 などの意味のない有限値になるだけなので戻した (R も "Ran out of iterations" で意味のない値)。KNOWN のまま。
- **NEW-reg-69** (tobit の toler.chol): 「R に合わせる」は**できなかった**。R でも toler.chol は別名の判定に効く (p3h の探りは独立な 2 列だったので効果が見えなかった)。探り 3 回 (`check1351-p3l-tobitprobe1..3`、2 回目で形が決まり定数が残ったので 3 回目): R は「その列の前の列への残差平方和 / その列の平方和」が c × toler.chol を下回る列を別名にし、c はおよそ 1.2 / 重みの和 (n 10: 0.11〜0.20、30: 0.034〜0.060、100: 0.0071〜0.0126、300: 0.0036〜0.0064、重み 2 で半分)、列の単位と順序に依らない。0.99 以上では独立な列は残るが反復が 9 桁目で変わる。定数が決まらないので未解明 (依頼文の項目 6)、KNOWN を書き直し、R がすべて別名にする少ない行の例 (R の尺度は最大でない) と toler.chol 0 で x2 = 2x の例 (rStats.js は 0、R は NA、同じ当てはめ) を足した。負の toler.chol は今までどおりエラー (D0653 の拡張)。
- **NEW-reg-61** (geeglm 独自の未収束の警告): 決定どおり残す。差異 DB の設計の違いの案に。
- **NEW-reg-60** (尺度の軸の広い KNOWN): 絞った (x1 が 1e±300 か、R の値に NaN・Inf があるとき、QIC は除く)。外れた 11 件 (2^-20 と退化した軸: R の分散が 1e30 や 1e-13、R の開始の glm の未収束、rStats.js の D0104 と未収束の警告) は R の証拠がないので **NEW-reg-60b (未解明)** として別の KNOWN に分けた。次は fuzz-shrink で @pow2 を戻した R の当てはめと比べる。
- BUG-reg-21 (新、polr、重み 1e8): 14 行で rStats.js が "the matrix is not positive definite"、69 行で逸脱度が R より 3.5e-9 相対だけ大きい (磨きが重みの下で止まる)。KNOWN (未修正)。

### 終わりの条件
- **tobit**: 6 つ目の種 1351006 で KNOWN 外 4 件 (#801 は修正、ほか 3 件は toler.chol ≥ 0.5 の少ない行で R も全部別名 → NEW-reg-69 の種類) → 7 つ目の種 1351007 で KNOWN 外 4 件 (rel.tolerance 0.5 と重みで両者が 1〜2 回で別の点に止まる: **NEW-reg-77 (未解明)**) → **8 つ目の種 1351008 (計 2345 件、R 9 分、前の 7 種の値は完全に一致) で KNOWN 外 0、newBySet 0/…/0: 終わりの条件を満たした**。試験 1 本 56 秒。
- **順序・多項**: 10 個目の種 1351010 (3355 件、R 31 分、前の 9 種の値は完全に一致) で KNOWN 外 7 件 → 4 件は既知の原因に条件を足して (R の clm の code -2 を NEW-reg-34 の clmRFailed に、外れ値での R の数値ヘッセ行列 NEW-reg-43、重み 1e8 での R の開始の失敗 NEW-reg-39 の種類)、3 件は未修正・未解明 (BUG-reg-21 の 2 件、**NEW-reg-78**: 12 行・外れ値・水準 0.9 で R の profile の限界が NA)。newBySet はすべて 0 → **11 個目の種 1351011** (計 3682 件、R 35 分、前の 10 種の値は完全に一致) で **KNOWN 外 3 件** (polr #407: 警告の順序だけが違う、polr #429: rStats.js が "score did not converge" で R は値 (loglog・reltol 1e-4・重み 0)、clm #1729: R の code 2 "nearly unidentifiable" で rStats.js は code 0)。**時間切れで仕分けていない**: 種 1351011 とその条件に限った "UNTRIAGED" の KNOWN 3 件で試験を通している (次の担当が置き換える)。**終わりの条件は未達** (仕分けの後に 12 個目の種)。試験 1 本 57 秒。

## 17. glmnet (glmnet・cvGlmnet・glmnetCoef・glmnetPredict) — 途中 (試験は describe.skip)

- 新 `fuzz1351-regression-glmnet` 3 種で 759 件 (3 回目の実行、R 約 2 分): glmnet 101/102/101 +2、cv.glmnet 119/117/116 +2、coef 8/9/8 +1、predict 23/25/26 +1。
- 探り `check1351-p3l-glmnetprobe1.{R,txt}`: R は alpha の範囲外を警告して丸める、nlambda 0・0.5 は空のモデル (警告)、lambda.min.ratio ≥ 1・lower.limits > 0・upper.limits < 0・負の lambda・pmax < 0 はエラー、制御のキー (dfmax・pmax・maxit・thresh) を引数で渡すとセッションに 1 回だけ非推奨の警告 (→ 実験は control = list(...) で渡す)、cv.glmnet は家族に合わない type.measure を警告して変え、3 分割未満はエラー。
- 経過: 1 回目は x の欠測の行が半分 (すべてエラー) → **na の軸を exempt** (4 関数)。2 回目は KNOWN 外 526 件、うち 418 件は rStats.js 自身の検証 (alpha の範囲外、nlambda、lambdaMinRatio、dfmax、pmax、maxit、fdev、devmax、predict の s ≤ 0) が同じ行に重なったもの、60 件は cv.glmnet の foldid 既定 (R の乱数の分割) → それらの水準を**要因の表で error の水準に** (1 行ずつ)、R の引いた分割を同じ種の 1 回目の呼び出し (keep = TRUE) で記録して rStats.js に渡すようにした。
- 3 回目の照合は**走り切らない**: rStats.js の glmnet が #35 (alpha 0、lower.limits 0・upper.limits 2、x1 が 1e300 付近、5 行) で返らない (**BUG-reg-22**、未修正: maxit 1000 では NaN の係数で未収束、既定の 1e5 では数分以上。限界なしなら 2 ms、R は値を返す)。試験は describe.skip (理由を試験のコメントに)。
- 次の担当へ: BUG-reg-22 を直して (極端な単位の列と係数の限界: 限界を標準化した尺度に移すときのあふれの疑い) 試験を流し、KNOWN を書く。2 回目の残り (値の違い: coef の 10 件ほど (R と 1 桁以上違う、尺度の軸)、predict の nonzero の並び、cv の lambda の数の違い) は 3 回目で見直し。

## 18. 7 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野。15 節の終わり → 今)
- 関数 未照合 9 → **5** (残り: btm・btAbilities・countsToBinomial・qvcalc・worstErrors。glmnet の 4 関数は実験の出力で数えているが試験は describe.skip)、キー 54 → 9、値 24 → 3、
  組 未照合 20542 → 7241 (総数 60671 → 55771: glmnet の error の水準)、3 個の組 18708 → 1868 (37280 → 25838)、軸の抜け 148 → 95。

### exempt に入れたもの
- axes: glmnet・cvGlmnet・glmnetCoef・glmnetPredict の na (glmnet は x の欠測を拒む。R も rStats.js もエラー。1 回目の実行で行の半分を占めた)。
- 要因の表 (`factors/regression.json`、glmnet・cvGlmnet・glmnetPredict の行だけ): error の水準 (alpha <0・≥1、nlambda <0・0・(0,1)、lambdaMinRatio <0・0・≥1、dfmax・pmax・maxit の <0・0・(0,1)、fdev <0、devmax <0・0・≥1、lowerLimits (0,1)・≥1、upperLimits <0、predict の s <0・0)、forbidden (軸の一般の組と、多項の offset given: rStats.js の offset は 1 行 1 値)。groups は変えていない (rqSummary の groupsEdited もそのまま)。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
- `BetaregOptions.maxit` (R の最適化の上限、その後 200 回の scoring、何でも受ける)、`MleOptions.nobs` (整数、小数はエラー)。案: `GeeOptions.zcor` に対の順序 (1:2, 1:3, …, 2:3, …) を足す。

### 既存の試験の期待値を変えた所
- `test/fuzz135-models.test.ts`: influence.glm #1540 (gaussian・inverse・y が 1e-8 付近) の KNOWN を SEP_REASON から TINY_UNITS (D1012) に (influence.glm に TINY_UNITS の行を 1 つ足した)。根拠: R の glm は単位のある eta で分離の警告を出さない (`experiments/check1351-p3l-fixes1.json` の glm)。コメントに記載。
- ほかは KNOWN の追加・書き直し・削除だけ (gee: NEW-reg-60 を絞り NEW-reg-60b を分けた、NEW-reg-61 の理由から BUG-reg-14 の注を削除。tobit: BUG-reg-19・D0401 (maxit) を削除、NEW-reg-69 を書き直し 2 件追加、NEW-reg-77 を追加、上限 600 秒を外した。mle: NEW-reg-74 の小数の nobs の KNOWN を削除 (今は R と同じエラー)。ordinal: clmRFailed に code -2、NEW-reg-43 (外れ値)、NEW-reg-39 の種類、BUG-reg-21、NEW-reg-78 を追加)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で: 直した関数 (betareg・glm・geeglm・survreg/tobit・mle) を使う既存の試験 (grep で 124 ファイル)、回帰の fuzz1351 全ファイル (順序・多項を除く。glmnet は skip)、check1351Fixes-p3b、fuzz135-models・-realdata・-survival をまとめて **127 ファイル 2100 件が通る** (1 skip、142 秒)。順序・多項 (11 種) は単独で通る (57 秒)。p3j の試験のうち glm を使う 3 ファイル (emmixed・emmeans-new・plot-emmip) も読むだけで流して通る。tsc のエラーは自分のファイルに 0。
- 所要時間: tobit 1 本 **56 秒** (前は 70 秒、上限 600 秒)、ordinal 41 秒、gee 4 秒、mle 1 秒。
- 修正の回帰の試験 5 件はすべて直す前のソースで落ちることを確認 (HEAD の src を一時の木に取り出して)。

### 変更したファイル (7 体目)
- src: `src/models/betareg.ts` (割線の歩・停滞の停止・maxit の意味・TSDoc)、`src/models/glm.ts` (単位のあるリンクの分離の判定)、`src/models/gee.ts` (対の順序)、`src/models/survreg.ts` (interval2 の下限 0)、`src/models/mle.ts` (nobs・TSDoc)。
- 試験: `test/check1351Fixes-p3b.test.ts` (+5 件)、`test/fuzz1351-regression-{tobit,gee,mle,ordinal}.test.ts` (KNOWN)、新 `test/fuzz1351-regression-glmnet.test.ts` (describe.skip)、`test/fuzz135-models.test.ts` (KNOWN 1 行)。
- 実験・写し: `experiments/fuzz1351-regression-{tobit,ordinal}.{R,json}` (種を足した: tobit 8 種、ordinal 11 種)、新 `experiments/fuzz1351-regression-glmnet.{R,json}`、`oracle/_fuzz1351-regression-{tobit,ordinal,glmnet}.R`、新 `experiments/check1351-p3l-{fixes1,geeprobe1,tobitprobe1,tobitprobe2,tobitprobe3,glmnetprobe1}.*`。
- 表など: `briefs/check-1.35.1/arrays/fuzz1351-regression-{tobit,ordinal}.json` (種)、新 `arrays/fuzz1351-regression-glmnet.json`、`briefs/check-1.35.1/factors/regression.json` (glmnet・cvGlmnet・glmnetPredict の行)、`briefs/check-1.35.1/exempt.json` (追記)。fn-map は変えていない。
- 記録: `experiments/check1351-p3b-log.md` (12 節)、`experiments/check1351-p3-chatgpt-request.md` (項目 6・7、題名)、この報告 (16〜18 節)。
- 触れていない: oracle/fuzz1351.R・scripts/・test/helpers/・test/fixtures/・todo.json・coverage.json・docs/・p3j のファイル。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-tobit は 8 種 (AER・betareg、約 9 分)、regression-ordinal は 11 種 (約 35 分)、新 regression-glmnet (glmnet、約 2 分。試験が skip の間は不要)。

### 差異 DB の案のまとめ (英文は試験の reason)
- 新: NEW-reg-77 (tobit の rel.tolerance 0.5 と重み、未解明)、NEW-reg-78 (confint.polr の 0.9 の限界 NA、未解明)、NEW-reg-60b (未解明)。
- 書き直し: NEW-reg-69 (R の toler.chol は列の割合 × 約 1.2 / 重みの和で別名を決める、rStats.js は最大の対角に相対: 設計の違い・定数は未解明)、NEW-reg-61 (geeglm 独自の未収束の警告: 設計の違いとして残す)、NEW-reg-60 (絞った)、NEW-reg-74 (削除の案: R と同じになった)。
- 既存に追記: NEW-reg-34 (clm の code -2)、NEW-reg-43 (外れ値で 0.2%)、NEW-reg-39 (重み 1e8 で R の開始が失敗)。
- 直したもの (CHANGELOG の案): betareg の Fisher scoring の振動 (割線) と maxit の意味 (R と同じく最適化の上限、その後 200 回)、glm の分離の警告 (単位のあるリンクで max|eta| に相対)、geeglm の zcor の行と unstructured の alpha の順序 (geepack の 1:2, 1:3, …)、tobit の right = 0、mle の小数の nobs をエラーに。

### 未解明 (依頼文 `experiments/check1351-p3-chatgpt-request.md` に項目 6・7 を足した。送るのはユーザー)
- 項目 6: survreg の toler.chol の判定の式 (NEW-reg-69、探り 3 回)。項目 7: survreg の rel.tolerance 0.5 と重みでの停止 (NEW-reg-77)。NEW-reg-78・NEW-reg-60b は依頼文に入れていない (R の実験で切り分けられる: fuzz-shrink)。

### 残り
- 順序・多項の 11 個目の種の UNTRIAGED 3 件の仕分けと 12 個目の種。glmnet: BUG-reg-22 を直して仕分け (17 節)。BTm ほか 5 関数 (未着手)。BUG-reg-15・21・22 (未修正)。

### 注意 (統合へ)
- 作業中に HEAD が 35c18e42 → **b91ee0c8** (別の担当のコミット) に進み、私の変更のうち `briefs/check-1.35.1/exempt.json` (glmnet の na の 4 行)・`experiments/check1351-p3-chatgpt-request.md` (項目 6・7)・`test/fuzz135-models.test.ts` (influence.glm の TINY_UNITS 1 行) の 3 ファイルがそのコミットに入った。残りは未コミット。exempt.json の glmnet の行は、未追跡の glmnet の実験・試験と一緒に扱う必要がある。

# P3b の続き (8 体目 p3m、2026-12-05、土台 0180cca7、docker は `p3m-*`、記録は `experiments/check1351-p3b-log.md` の 13 節)

## 19. 順序・多項 (polr・clm・multinom と 17 の後続関数) — 終わりの条件は未達 (14 個目の種が要る)

- 種ごとのケース数: 1351001〜1351011 は前のまま (計 3682)、**12 個目 1351012 で計 4008** (R 41 分、前の 11 種の値は完全に一致)。
  newBySet (KNOWN 外の新しい種類): 全種 0。newBySetAll (KNOWN を含む初出の種類): 134/61/44/40/40/26/29/21/18/13/18/**17**。
- **11 個目の種の UNTRIAGED 3 件を仕分け (UNTRIAGED の KNOWN は 0)**:
  - polr #407 (警告の順序): R は 90 件すべてで開始の glm の警告を階数落ちの警告より先に出す → **rStats.js を直した** (下の 45)。
  - polr #429 (rStats.js が "did not converge"、R は値): g = c の正の重みの行がすべて y1 (分離、最大なし)。R の開始の glm が警告しないので
    D0104 の KNOWN (R の警告を条件にする) から漏れた → **D0104 の種類の KNOWN** (水準が端に寄ることを試験で確かめる)。
  - clm #1729 (R の code 2 "very large eigenvalue"): x1 が 1e8 付近・開始値あり。対数尤度・推定値は一致 → **NEW-reg-38 の種類** (R は自分の
    パラメータのヘッセ行列で判定)。
- **BUG-reg-21 (polr、重み 1e8) を片づけた**:
  - 69 行 (#383): **R の誤り**。R が報告する逸脱度 1822.1727480659526 は R 自身の推定値の逸脱度ではない: 60 桁 (mpmath、
    `experiments/check1351-p3m-polrdev1.{py,txt}`) で R の推定値は 1822.1727550675、rStats.js の推定値は 1822.1727545183 (= rStats.js の報告値、
    小さい方)。重い行の丸め × 1e8 → **NEW-reg-79 (r-inaccurate)** の KNOWN に。
  - 14 行・開始値あり (#377): g = a がすべて y1 (分離)。スコアが許容 (総重みあたり、ここでは 0.1) を下回った所でヘッセ行列が正定値でなく、
    共分散で "the matrix is not positive definite" → **rStats.js を直した** (下の 46)。
  - 試したが戻したもの: 許容の下でも Newton の減少量が目的関数の丸めを超える間は続ける・正定値でないときの Levenberg の歩 (#383 は変わらず、
    分離した当てはめの最後のヘッセ行列を不定にした)。
- **12 個目の種で KNOWN 外 2 件** → KNOWN を足して 0:
  - polr #466: x1 の欠測でその行しかない y1 の行が落ちる。R は空の水準を残し (切断点は開始値のまま -11.77)、rStats.js は使う行の水準 → R の長さの
    開始値が 1 つ長い ("length of 'start' must be 5") → **D0979 の種類 (新しい種類)**。
  - confint.polr #1174 (Wald 0.99、外れ値、12 行、幅の 0.4%) → 既存の **NEW-reg-43 (外れ値)** を confint.polr の Wald に広げた。
  - 1 件目が新しい種類なので **13 個目の種 1351013** (計 4336 件、R 約 45 分、前の 12 種の値は完全に一致) → **KNOWN 外 2 件** → KNOWN を足して 0:
    - scale_test #3430: R が "'length = 2' in coercion to 'logical(1)'" で止まる (検定する当てはめの収束の符号が 2 つ (code 2 と "criteria were met") の
      とき、長さ 2 の条件): **NEW-reg-80 (r-fails、新しい種類)**。
    - confint.clm #3219: R の profile の当て直しが "Non-finite log-likelihood at starting value" で止まる (x1 が 1e8 付近・外れ値・14 行) →
      **NEW-reg-39 の種類** (既知の原因) を confint.clm に。
  - newBySet は 13 種すべて 0 (KNOWN を足した後)。ただし 13 個目で新しい種類 (NEW-reg-80) が出たので、**厳密には 14 個目の種が要る (流していない、
    R 約 50 分)**。
- 試験 1 本 52 秒 (13 種)。

### 直したもの (回帰の試験 `test/check1351Fixes-p3b.test.ts` に追加。2 件とも HEAD の src で落ちることを確かめた)
45. **polr の警告の順序**: 開始の glm の警告 → 階数落ちの警告 (R の 90 件と同じ)。`src/models/polr.ts`。TSDoc の変更なし。
46. **polr の分離 (開始値あり) で正定値でないヘッセ行列**: 線形代数のエラーの代わりに "ordinal regression did not converge: the Hessian is not
    positive definite at the last point (separated data? the likelihood has no finite maximum)" (D0104 の設計どおり当てはめのエラー)。TSDoc の変更なし。

## 20. glmnet (glmnet・cvGlmnet・glmnetCoef・glmnetPredict) — BUG-reg-22 は直した、仕分けは途中 (試験は describe.skip のまま)

- ケース数: 3 種で 761 件 (glmnet 101/102/101 +2、cv.glmnet 119/117/116 +2、coef 8/9/8 +1、predict 23/25/26 +1)。実験は変えていない (R は流し直していない)。
  KNOWN に当たるもの 274 件、KNOWN 外 201 件、ほかは一致。新しい種類は数えていない (仕分けの途中)。
- **BUG-reg-22 を直した** (#35 が返らない): x1 が 1e300 付近で尺度の平方和があふれ Infinity → 標準化した x1 が 0、限界 0 × Infinity = NaN で maxit
  (1e5 回の再重みづけ × 2000 掃引) まで回っていた。同じ原因の系統で、ほかに数十秒〜返らないケースが 6 件 (#7・#56・#318・#462・#513・#557・#563)。
  直した後、759 件の呼び出しは計 38 秒 (KNOWN の判定込みで試験 1 本 105 秒: 部分に分ける必要あり)。直したもの (`src/models/glmnet.ts`):
  47. 尺度 (x の標準偏差と gaussian の y の尺度): 素直な和が範囲外 (無限大か 1e-150 以下) のときだけ最大の偏差でくくって計算 (範囲内は従来の丸め:
      regression18-edge のゼロ重みの試験がその丸めを要する)。
  48. 重みつき平均: 重みを先に正規化 (1e308 付近の和があふれて #7 が返らなかった)。
  49. 標準化しない列で大きさが 2^±400 の外のもの: 2 の冪で割って当てはめ、lasso の罰はその冪で、ridge の罰はその 2 乗で割り、限界は冪倍。
  50. KKT の限界の判定: 1e-12 を幅 (1 未満なら) に相対に。sd 1e-307 の列は標準化した尺度で限界の幅が 1e-307 で、0 を下限だけにいると判定し
      どの lambda も収束しなかった (#513・#462)。
  51. maxit は 1 つの lambda の掃引の総数 (再重みづけの回数ではなく) の上限。係数が NaN になったら止める。**TSDoc 変更**: `GlmnetOptions.maxit`
      (「1 つの罰の値あたりの座標降下の掃引の上限 (既定 100000; R は経路全体で数える)」)。
  52. **経路の止め方を R に**: fdev・devmax で止めるのは 5 つ目の lambda から (glmnet.control の文書にある mnlam = 5)。R は与えた lambda (3 個) も
      全部・自動の経路も 5 点以上を返す (60 件)。**TSDoc 変更**: `GlmnetOptions.fdev`・`devmax` に「(from the 5th lambda on, as R's mnlam)」。
  - 回帰の試験 4 件: 1e300 (HEAD では 114 秒で時間切れ)、1e308 の平均 (HEAD で落ちる)、mnlam (HEAD で落ちる)、幅 1e-307 の限界 (HEAD では
    その列を定数として扱うので通る: 47 の修正と組で要る試験)。
- 試験の写し方: cv.glmnet の name は rStats.js では測度のキー、R の実験では表示名 ("Mean-Squared Error"、gaussian の deviance は "Mean-squared Error")
  → 試験でキーを表示名に写す。
- 書いた KNOWN (計 274 件に当たる): rStats.js 自身の検証 (D0401 の種類)、定数の gaussian の y・全部 0 の poisson の y (D0979 の種類)、R が maxit 2 で経路を
  途中で止める (D0959)。
- **残り 201 件 (未仕分け)**: predict の値 32、glmnet の値 22・cv の値 22、経路の長さ 17 + 17 (mnlam の後も: dfmax/pmax・R の止め方)、R の最初の
  lambda が 9.9e35 付近 (nlambda 2 のときの R の番兵の値の疑い) 16 + 15、coef の値 14 (尺度の軸: R は sd が極小の列を係数 0 にする疑い)、
  nullDev 10、"no lambda values satisfy dfmax and pmax" 13 (rStats.js の dfmax/pmax の数え方)、devRatio が 0 対 R の ±1e-16 6、R のエラー 6 ほか。
- R の 9.9e35 の手がかり (実験の出力から、R は流していない): 利用者が lambda を与えない当てはめで、R の最初の lambda が 1e30 超なのは経路が 2 点
  以下のとき 132 件中 122 件 (3 点以上では 124 件中 13 件)。外挿できない短い経路で最初の lambda に内部の「無限大」を返す疑い (glmnet の文書の
  「最初の lambda は外挿」と合う)。
- 次の担当へ: 試験を部分に分け (checkFuzzParts、1 本 120 秒未満)、上の残りを種類ごとに。R の 9.9e35 と dfmax/pmax の数え方は探りが要る。

## 21. BUG-reg-15 (survreg/tobit、重み 1e8 で係数が NaN) — 直していない (原因と R の値の出どころは分かった)

- 探り 3 回 (`experiments/check1351-p3m-survprobe{1,2,3}.{R,txt}`、3 回目で規則が決まった):
  - **R の値は R の対数尤度の床 (-200) から来る**: 行の確率 (密度か生存確率) が 0 にアンダーフローすると、その行の項を -200 (× 行の重み。-log(尺度)
    は付けず、対数時間のヤコビアンはその後に足す) にする。極値分布の正確な行は z が -200 付近より下でも -200 (z = -150 は -150、-250 は -200)。
  - #714 の開始点は R と rStats.js で同じ (切片 0.3162694958878049、尺度 0.000697294)。そこで R の対数尤度は +5.95e8、真の値は約 -1e236。R はこの床が
    作る尖りを登り続け (30 回で尺度 4e-5、"Ran out of iterations")、その途中の値を返している。**R と同じ値にするには R の床を真似るしかなく、
    設計書・記憶の「R の誤りは模倣しない」と「意味のない有限値でごまかさない」に反するので、真似ていない**。
- rStats.js の NaN の原因: 右打ち切りの極値分布の行の 2 階微分を一般式で計算し、ハザード exp(z) の 2 乗を作って打ち消す (z が 355 付近からあふれ、
  18 付近から桁落ち)。閉じた式 (log S = -exp(z)) にすると NaN は消えたが、今度は null の当てはめが開始点で「収束」と報告して止まる (スコアの外積が
  あふれ、歩が 0 のまま収束と判定)。警告なしの意味のない値になり NaN より悪いので**戻した** (src/models/survreg.ts は HEAD のまま)。
- 直すなら: (1) 閉じた式の微分、(2) 歩が 0 のときを収束としない (停滞として警告)、(3) 尺度のくくり出しで外積のあふれを防ぐ、の 3 つを組で。
  そのうえで R とは値が違う (R の床) ので、KNOWN は「NEW-reg-82 (r-inaccurate): R の -200 の床」として書き直す。判断を統合で。
- KNOWN (BUG-reg-15) はそのまま。

## 22. 8 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野。18 節の終わり → 今)
- 関数 未照合 5 → **5** (btm・btAbilities・countsToBinomial・qvcalc・worstErrors)、キー 9 → 9、値 3 → 3、組 未照合 7241 → **7235**、3 個の組
  1868 → **1867**、軸の抜け 95 → 95 (12 個目の種の分)。

### exempt に入れたもの
- なし (fn-map も変えていない)。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
- `GlmnetOptions.maxit`・`GlmnetOptions.fdev`・`GlmnetOptions.devmax`。

### 既存の試験の期待値を変えた所
- なし。既存の試験は KNOWN の追加・置き換えだけ (ordinal: UNTRIAGED 3 件を D0104 の種類・NEW-reg-38 の種類に置き換え、#407 の分は削除、
  BUG-reg-21 を NEW-reg-79 に置き換え、D0979 の種類を追加、NEW-reg-43 の外れ値を confint.polr に拡張。glmnet: KNOWN と name の写し方を追加)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1 で順序・多項 (13 種) **52 秒で通る**。check1351Fixes-p3b (53 件、+6) 通る。polr を使う既存の試験 8 ファイル + fuzz135-models・
  -realdata・-survival (11 ファイル 276 件) 通る。glmnet を使う既存の試験 7 ファイル + fuzz135-models・-realdata (9 ファイル 51 件) 通る。
  tsc のエラーは自分のファイルに 0。glmnet の fuzz は describe.skip (105 秒・KNOWN 外 201)。

### 変更したファイル (8 体目)
- src: `src/models/polr.ts` (警告の順序、正定値でないヘッセ行列のエラー)、`src/models/glmnet.ts` (47〜52、TSDoc)。`src/models/survreg.ts` は試して戻した (変更なし)。
- 試験: `test/fuzz1351-regression-ordinal.test.ts` (KNOWN)、`test/fuzz1351-regression-glmnet.test.ts` (KNOWN・name の写し・コメント、skip のまま)、
  `test/check1351Fixes-p3b.test.ts` (+6 件)。
- 実験・写し: `experiments/fuzz1351-regression-ordinal.{R,json}` (13 種、`fuzz-array.mjs --check` 通る)、
  `oracle/_fuzz1351-regression-ordinal.R`、新 `experiments/check1351-p3m-polrdev1.{py,txt}`、新 `experiments/check1351-p3m-survprobe{1,2,3}.{R,txt}`。
- 表: `briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json` (種 1351012・1351013)。
- 記録: `experiments/check1351-p3b-log.md` (13 節)、この報告 (19〜22 節)。
- 触れていない: oracle/fuzz1351.R・scripts/・test/helpers/・test/fixtures/・todo.json・coverage.json・docs/・exempt.json・fn-map.json・p2i の分野・
  `experiments/check1351-p3-chatgpt-request.md`。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-ordinal は 13 種 (MASS・ordinal・nnet、約 45 分。14 種にするなら約 50 分)。glmnet は試験が skip の間は不要。

### 差異 DB の案 (英文は試験の reason)
- 新: **NEW-reg-79** (r-inaccurate: 重み 1e8 での R の polr の逸脱度が重い行の丸め × 1e8 だけずれる)、**NEW-reg-80** (r-fails: 収束の符号が 2 つの当てはめで R の scale_test が止まる)。案: NEW-reg-82 (r-inaccurate: survreg の -200 の床)。
- 既存に追記: NEW-reg-39 (confint.clm の profile)、D0104 (R の開始の glm が警告しない分離)、NEW-reg-38 (clm の code 2、1e8 付近の x1)、D0979 (欠測で空になった応答の水準)、
  NEW-reg-43 (confint.polr の Wald、外れ値)、D0959・D0401・D0979 (glmnet)。
- 直したもの (CHANGELOG の案): polr の警告の順序と分離した当てはめのエラー、glmnet の極端な単位の列 (1e±300) で返らない・NaN になる誤り、
  幅の小さい限界で収束しない誤り、maxit を掃引の数に、経路を 5 点より前で止めない (R の mnlam)。

### 未解明
- glmnet の R の 9.9e35 の最初の lambda、dfmax/pmax の数え方 (20 節)。依頼文には足していない (R の実験で切り分けられる)。

### 残り
- 順序・多項: 14 個目の種 (13 個目で新しい種類 NEW-reg-80 が出たため)。
- glmnet: 残り 201 件の仕分けと試験の分割 (20 節)。BUG-reg-15: 21 節の 3 つを組で直すか統合で判断。BTm ほか 5 関数: 未着手。

### 注意 (統合へ)
- `src/models/glmnet.ts` の経路の止め方 (mnlam) と maxit の意味は利用者に見える変更 (TSDoc 済み)。BUG-reg-15 は 21 節の判断待ち。

# P3b の続き (9 体目 p3o、2026-12-05、土台 9772738a、docker は `p3o-*`、記録は `experiments/check1351-p3b-log.md` の 14 節)

## 23. BUG-reg-15 (survreg/tobit、重み 1e8) — 直した (KNOWN は NEW-reg-82、原因を試験で確かめる)

- 直したもの (`src/models/survreg.ts`、深刻度: 極端な入力 (重み 1e8 と外れ値・極端な単位) だけ。普通の入力の値は変わらない):
  53. 右打ち切りの極値分布の行の微分を閉じた式に (w = exp(z) > 1e4 のときだけ。常に使うと survreg.fixture の 2 件が R から離れた: 反復回数 1 と、ほぼ分離した当てはめの 4e-8)。
  54. スコア u・情報行列 H・外積 B を、最大の項が 2^900 を超えるときだけ 2 の冪で割って足し、歩と共分散で戻す (あふれて NaN だった)。
  55. 歩がちょうど 0 でスコアが 0 でないとき、収束ではなく停滞 (警告 "Ran out of iterations and did not converge")。
  56. (前の担当の 3 つだけでは #497・#714 が NaN か停滞のまま) 開始点の対数尤度かスコアが範囲外、または最初の歩が 0 のとき、尺度を 16 倍ずつ
      有限になるまで上げ、そのあと 2 倍ずつ対数尤度が上がる間だけ上げる。R は範囲外の行に -200 の床を置いて登るので、開始点は R と同じでも行き先は違う。
- 確かめ (`experiments/check1351-p3o-survfloor1.{R,txt}`、8 行・重み 1e8・外れ値 50): R は "Ran out of iterations"・対数尤度 5.8e8 だが、R の推定値での
  真の対数尤度は -Inf。rStats.js は 6 回で収束、-220188354.245 は推定値での真の値で、位置・尺度を 1e-4 動かすとどれも下がる (R の計算)。
  回帰の試験 2 件 (`test/check1351Fixes-p3b.test.ts`、HEAD では NaN で落ちることを確かめた)。
- **KNOWN の書き換え** (`test/fuzz1351-regression-tobit.test.ts`): BUG-reg-15 → **NEW-reg-82 (r-inaccurate)**。条件は原因の確かめ: 試験の中で対数空間で
  計算した (床のない) 対数尤度で、(R の推定値で確率が倍精度の外 (log < -744.4) の行がある、または R が収束していて R の報告値が R の推定値での真の値と
  1e-6 を超えて違う) かつ (rStats.js が収束したなら、その報告値が自分の推定値での真の値 (1e-8) で、R の推定値の真の値以上)。
  旧 BUG-reg-15 の 14 件: 7 件は NEW-reg-82、残りは既存の別原因の KNOWN (D0654・D0987・NEW-reg-69)。#1164 (rStats.js が収束しなくなり警告) は D0987 の種類。KNOWN 外 0。
- 試験: tobit の fuzz 56 秒。survreg/tobit を使う既存の試験 15 ファイル + fuzz135-survival・-realdata・-models (18 ファイル 735 件) 通る。
- TSDoc の変更なし。既存の試験の期待値の変更なし (KNOWN の置き換えだけ)。
- 差異 DB の案: **NEW-reg-82** (r-inaccurate): R の survreg は確率がアンダーフローした行の対数尤度を -200 にするので、そうした行のある当てはめでは
  R の報告する対数尤度が推定値での尤度ではなく、反復は模型にない尤度を登る。rStats.js は真の尤度を最大化する。CHANGELOG の案: 重み 1e8 と外れ値の
  survreg・tobit で NaN だった誤りを直した。

## 24. 順序・多項 — KNOWN を原因の述語に書き直し、14 個目の種で終わりの条件

- **書き直し** (`test/fuzz1351-regression-ordinal.test.ts`): 入力の軸 (has(axis)) を門にしていた KNOWN を原因の確かめに。
  - SCALEHUGE と clm の NEW-reg-39 の種類 (weightsExtreme) → R のエラー文の種類 (非有限の数) かつ rStats.js の当てはめが収束 (clm は code 0、ほかは収束の警告なし)。
  - scale_test の NEW-reg-48 (smallN) → 違いが R の NA だけで、rStats.js の当て直しが警告しない。
  - NEW-reg-43 の外れ値 (outlier) → 逸脱度が 1e-9 で一致 (同じ最大)。NEW-reg-38 (pow2、#1729 の offset の種類) → R の code 1・2・3 かつ rStats.js が code 0 で R の対数尤度に 1e-8 で一致 (2 つを 1 つに)。
  - polr の NEW-reg-41 の種類 (smallN) → 門を外す (自分の確かめだけ)。NEW-reg-79 (weightsExtreme) → 重みの比 1e6 以上 (丸め × 重みという原因)。
  - **D0104 の種類 (polr とその後続)**: 分離を「切断ごとに積み上げた 2 値データ (行×切断、切断の因子 + x1 + g (+ x3)) の rStats.js の glm が fitted probabilities 0 or 1 を警告する」で確かめる (順序の尤度が下がらない方向は、積み上げた尤度も下がらない方向)。後続の smallN の門 (5 件: summary.polr #532・vcov.polr #683・predict.polr #856・#874・confint.polr #1134、どれもこの確かめで分離) と polr の 2 つの KNOWN (R の開始 glm の警告、端の水準) をこれ 1 つに。
  - NEW-reg-80 を nominal_test (#3299) と「コードの警告に In addition: が続く」一般に広げた (#3299・#3423 は R がエラーなのに pow2 の門の NEW-reg-38 に入っていた)。軸の門が残るのは NEW-reg-78 (未解明、1 件) だけ。
- **14 個目の種 1351014** (計 4664 件、R 45 分 29 秒、前の 13 種の値は完全に一致): KNOWN 外 1 件 = vcov.clm #2425 (g = c が 1 行で最下位の区分: 分離。R は code -1、rStats.js は code 1 で -2logLik は同じ 30.6025523、共分散 NaN)。**既知の原因 (NEW-reg-40、分離)** だが vcov.clm を覆う KNOWN がなかった → 分離を積み上げ glm で確かめる NEW-reg-40 の種類を vcov.clm・confint.clm・scale_test に。その後 KNOWN 外 0、古い KNOWN 0、newBySet は 14 種すべて 0、newBySetAll の 14 個目は 20 (既知の原因の別の現れ)。
  厳密には「14 個目で KNOWN 外 1 件 (既知の原因)」。設計書 5 節の決まり (既知の原因は新しくない) なら終わり。15 個目を流すかは統合で判断を (R 約 48 分)。
- 試験 1 本 57 秒 (14 種)。src の変更なし。

## 25. glmnet — 2 つ直し、実験の誤りを直して流し直し、試験を 3 つに分割 (比較は it.skip のまま)

- **直したもの** (`src/models/glmnet.ts`):
  57. **nullDev** (深刻度: 重みを与えた普通の使い方で値が違った): 重みつきの全件で R と sum(w)/n 倍違った (R は与えた重みで合計、rStats.js は n に正規化した重み)。多項は 1 件あたりで報告していた (sum(w) 倍)。どちらも R の値に。**TSDoc 変更**: `GlmnetScalarResult.nullDev`・`GlmnetMultinomialResult.nullDev`。
  58. **dfmax・pmax で経路を終える規則** (深刻度: 特定の条件 (dfmax・pmax を与えた) だけ): 探り 2 回 (`experiments/check1351-p3o-glmnetprobe{1,2}.{R,txt}`) で R は dfmax で自動の経路だけを 5 点目以降に df > dfmax になった点を含めて終え、与えた lambda は終えない。pmax は一度でも 0 でなかった列の数が超えた lambda の手前で終え、警告 "from glmnet C++ code (error code -1000k); Number of nonzero coefficients along the path exceeds pmax=P at kth lambda value; solutions for larger lambdas returned"。1 点目で超えると R は空の模型 (lambda Inf・a0 0、"an empty model has been returned")、rStats.js はエラーのまま。rStats.js はどの経路も超える前に終えていた → R の規則に。**TSDoc 変更**: `GlmnetOptions.dfmax`・`pmax`。
  - 回帰の試験 3 件 (`test/check1351Fixes-p3b.test.ts`、HEAD で落ちることを確かめた)。
- **実験の誤り**: coef.glmnet の 13 件すべてで R の値が rStats.js の経路の 5 点目と一致。記録したデータを R に単独で当て直すと rStats.js と同じ (`check1351-p3o-glmnetprobe3`)。control 引数だけでは残らない (`probe4`) ので、どこかのケースの失敗で glmnet.control の設定が後のケースに残った (どのケースかは未特定)。実験の各ケースの前に `glmnet.control(factory = TRUE)` を足して流し直し (2 分、761 件中 83 件の値が変わった、`fuzz-array.mjs --check` 通る)。
- **試験側の誤り**: glmOptions が predict の type を数 (NaN) に、s を最初の 1 つにしていた (predict は常に "link" だった) → 直した。
- **KNOWN を足した** (原因を確かめる): NEW-reg-83 (design: 3 点未満の自動の経路で R の最初の lambda が 9.9e35 (gaussian は y の尺度倍)。ほかの欄はその lambda を rStats.js のものに置いて一致)、dev.ratio の丸め (R が 1e-8 未満で差も 1e-8 未満、ほかは一致)、gaussian/poisson の type "class" (設計でエラー)、NEW-reg-84 (design: 当てはめに offset がないとき R は newoffset を無視。rStats.js から offset を除くと R と一致)。
- **分割**: `test/fuzz1351-regression-glmnet.shared.ts` (呼び出しと KNOWN) と 3 本 (fit 56 秒・cv 96 秒・predict 1 秒、どれも 120 秒未満)。**比較は it.skip のまま** (KNOWN 外が残る)。分割の確かめも it.skip (実験が fixture にまだない。FUZZ_FROM_EXPERIMENTS=1 では通る)。
- **残り 151 件** (KNOWN 外、3 種): fit 60 (40 種類)・cv 73 (36)・predict 18 (9)。主な種類: 経路の長さ (R 64・100 対 rStats.js 5・62 など: fdev/devmax と mnlam の残り)、"no lambda values satisfy dfmax and pmax" (R は pmax の 1 点目で空の模型: design として KNOWN 候補)、極端な尺度の列 (scaleHuge・scaleTiny・pow2) で R が係数 0・rStats.js が推定 (a0 が 1e8 ずれる #56・#238 は列の一部が大きく推定に効いている。等変性で確かめる KNOWN か rStats.js の誤りかは未判定)、限界つき (lower/upper) で rStats.js が限界に・R が 0 (#3・#20・#205・#249)、cv の cvm の違い (#449 など、折りの扱い)、multinomial の R エラー "length of 'dimnames'"、devRatio NaN (#246、rStats.js の誤りの疑い)、df 1 対 2 (#156)。

## 26. BTm ほか 5 関数 (btm・btAbilities・countsToBinomial・qvcalc・worstErrors) — 未着手

- R の像に BradleyTerry2 1.1.4・qvcalc 1.0.4 があることだけ確かめた。実験・配列・試験は作っていない。

## 27. 9 体目のまとめ

### 網羅 (`fuzz-coverage.mjs --no-write --from-experiments`、回帰の分野。22 節の終わり → 今)
- 関数 未照合 5 → **5** (btm・btAbilities・countsToBinomial・qvcalc・worstErrors)、キー 9 → 9、値 3 → 3、組 7235 → **7233**、3 個の組 1867 → **1892** (glmnet の src の分岐が変わり、機械で拾う群が変わったため: 「the groups of glmnet / cvGlmnet are not the machine's now」の警告。`--write-factors` は流していない、統合で判断を)、軸の抜け 95 → 95。

### exempt・fn-map
- なし。

### TSDoc を変えた所 (P6 の訳と索引: `node scripts/r-index.mjs` の作り直しが要る)
- `GlmnetOptions.dfmax`・`GlmnetOptions.pmax`・`GlmnetScalarResult.nullDev`・`GlmnetMultinomialResult.nullDev`。survreg は変更なし。

### 既存の試験の期待値を変えた所
- なし (KNOWN の置き換え・追加だけ)。

### 試験
- FUZZ_FROM_EXPERIMENTS=1: tobit 56 秒 (KNOWN 外 0)、ordinal 57 秒 (14 種、KNOWN 外 0)、glmnet は 3 本 56/96/1 秒 (比較は it.skip)。check1351Fixes-p3b 58 件 (+5) 通る。survreg/tobit/glmnet を使う既存の試験 + fuzz135-survival・-realdata・-models (22 ファイル 785 件) 通る。tsc のエラーは自分のファイルに 0。

### 変更したファイル (9 体目)
- src: `src/models/survreg.ts` (53〜56)、`src/models/glmnet.ts` (57・58、TSDoc)。
- 試験: `test/fuzz1351-regression-tobit.test.ts` (NEW-reg-82 と対数空間の対数尤度)、`test/fuzz1351-regression-ordinal.test.ts` (原因の述語、積み上げ glm の分離)、`test/fuzz1351-regression-glmnet.test.ts` (書き換え)、新 `test/fuzz1351-regression-glmnet.shared.ts`・`test/fuzz1351-regression-glmnet-cv.test.ts`・`test/fuzz1351-regression-glmnet-predict.test.ts`、`test/check1351Fixes-p3b.test.ts` (+5)。
- 実験・写し・表: `experiments/fuzz1351-regression-ordinal.{R,json}` と `oracle/_fuzz1351-regression-ordinal.R` (14 種)、`briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json` (種 1351014)、`experiments/fuzz1351-regression-glmnet.{R,json}` と `oracle/_fuzz1351-regression-glmnet.R` (control の初期化、流し直し)、新 `experiments/check1351-p3o-survfloor1.{R,txt}`・`experiments/check1351-p3o-glmnetprobe{1,2,3,4}.{R,txt}`。
- 記録: `experiments/check1351-p3b-log.md` (14 節)、この報告 (23〜27 節)。
- 触れていない: oracle/fuzz1351.R・scripts/・test/helpers/・test/fixtures/・todo.json・coverage.json・docs/・exempt.json・fn-map.json・factors/・`experiments/check1351-p3-chatgpt-request.md`・p3n の分野。

### oracle/fuzz1351.R に足すべき実験とパッケージ
- regression-ordinal は 14 種 (MASS・ordinal・nnet、R 約 46 分)。regression-glmnet (glmnet) は比較が it.skip の間は不要だが、足すなら流し直した版で (各ケースの前の glmnet.control の初期化が要る)。tobit は変更なし。

### 差異 DB の案 (英文は試験の reason)
- 新: **NEW-reg-82** (r-inaccurate: survreg の -200 の床)、**NEW-reg-83** (design: 短い自動の経路の R の最初の lambda 9.9e35)、**NEW-reg-84** (design: 当てはめに offset がないときの newoffset)。
- 既存に追記: NEW-reg-40 (vcov.clm・confint.clm・scale_test の分離)、NEW-reg-80 (nominal_test)、D0104 (積み上げ glm で確かめた分離)。
- CHANGELOG の案: 重み 1e8 と外れ値の survreg・tobit で NaN や開始点での停滞だった誤りを直した。glmnet の重みつきの nullDev を R の値 (与えた重みで合計) に、多項の nullDev を合計に。dfmax・pmax で経路を終える規則を R に (pmax の警告つき)。

### 未解明
- glmnet の実験で control の設定を残したケース (流し直しで消えたので追わない)。glmnet の残り 151 件 (25 節)。依頼文には足していない (R の実験で切り分けられる)。

### 残り
- glmnet の残り 151 件の仕分けと it.skip を外すこと。BTm ほか 5 関数 (未着手)。順序・多項の 15 個目の種 (統合の判断)。factors/regression.json の glmnet・cvGlmnet の群の作り直し (統合の判断)。

### 注意 (統合へ)
- glmnet の nullDev (重みつき) と dfmax の意味 (与えた lambda では経路を終えない) は利用者に見える変更 (TSDoc 済み)。survreg は R の床を真似ないので、重み 1e8 と外れ値では R と値が違う (NEW-reg-82)。

## 28. 10 体目 (p3p、土台 80b79eb4、docker は p3p-*): glmnet — fit・predict は完了 (it.skip を外した)、cv は残り 11 件 (it.skip のまま)

- **群の直し**: factors/regression.json の glmnet・cvGlmnet の groups に機械の ["dfmax","lambda"] を手で足し (groupsEdited は付けない、機械と一致)、配列を作り直して R を流し直し (4 分、この 2 関数の行だけ変化)。`fuzz-coverage` の glmnet・cvGlmnet の警告は消えた (残る警告は p3n の qcc だけ)。
- **ケース数** (3 種、754 件): glmnet 304・cv.glmnet 349・coef.glmnet 26・predict.glmnet 75。KNOWN 外の種ごと (1351001/2/3): glmnet・coef・predict は 0/0/0、cv は 3/3/5 (始めは fit 60・cv 73・predict 18、流し直し後 fit 77・cv 89・predict 18)。
- **直したもの** (`src/models/glmnet.ts`):
  59. **切片なしの標準化** (普通の使い方で値が違った): intercept = FALSE の列の尺度を 0 の周りの二乗平均でなく加重平均の周りの標準偏差に (R: `check1351-p3p-glmnetnoint1`、係数が 0.06〜0.14 ずれていた)。
  60. **cv の重み** (普通の使い方): cvm・cvsd が観測の重みを無視していた → R の式 (加重平均、grouped は折りの重みの和で、`glmnetprobe5` (3) で R と一致を確認)。
  61. **lambda.1se** (普通の使い方): 1SE 以内の**最小**の lambda を返していた → 最大 (?cv.glmnet。largeN の既定の呼び出し #751 で R 0.137 対 0.0084)。既存の試験 `regression18-oracle-all` の参照の計算も同じ誤りの論理 → R の規則に (この fixture では同じ添字)。
  62. **二項の mse・mae は 2 クラス分、多項は総和** (特定の条件): R の cvm の 1/2・1/3 だった (#492・#542・#461)。**多項の nzero** は最後のクラスの df (R: `glmnetprobe6` m_mae)。
  63. **測度の置き換え** (特定の条件): gaussian・poisson の "class"/"auc"、多項の "auc" を R の警告つきで mse/deviance に (誤分類率を計算していた、多項 auc はエラーだった)。警告の順は fit → 置き換え → 折り。
  64. **限界の符号** (警告・文言): 上限 < 0・下限 > 0 を R のエラー文 ("Upper limits should be non-negative" ほか) に (上限 -1 を受け付けていた)。
  65. **多項の収束** (特定の条件で数分の停止): KKT 残差が限界を無視 (#348・#461)、standardize = FALSE の大小の列で近接勾配が停滞 (#610) → 限界を見た KKT、列をその二乗平均で割って当てはめ (罰則を厳密に換算)、限界つき grouped の近接写像を厳密に (中心化で上限 0 の列が全部 0 だった #120、二分法)。cv の試験 96 秒 → 20 秒。
  66. **二項・ポアソンの IRLS の歩の半減** (極端な入力): 1e294 の列と重み 1e8 で係数が 2 点を往復し devRatio が NaN (#206)。
  67. **収束判定に勾配の丸めの床** (極端な入力): 1e308 の列で KKT 7e-10 が thresh 1e-10 に届かず各 lambda 1e5 パス (#542)。
  68. **df が数えない係数は 0** (極端な入力): 最初の lambda の -3e-16 を type "nonzero" が報告 (#744)。
- **KNOWN (原因を試験で確かめる)**: 原因を 1 つずつ取り除いて R と一致するか (`agreesWithout`)、かつ取り除かないと一致しない。NEW-reg-85 (R が 1e154 以上・偏差 1e-60 未満の列を当てはめない、`glmnetprobe5` (2)。R の lambda がその列から来る所は R の lambda を渡す)、NEW-reg-86 (限界がちょうど 0 だと R の経路が fdev で終わらず、制御が session に残る: R の誤り、`glmnetlimits3`)、NEW-reg-83 (cv にも: nlambda 3 で R を流し直して一致、`check1351-p3p-glmnetcv2`)、NEW-reg-87 (ridge の最初の lambda で R が 1e-36 を df に数える、`glmnetprobe5` (6))、NEW-reg-88 (null モデルの dev.ratio 2e-8)、NEW-reg-89 (全部の限界が 0 で R の lambda が NaN/Inf)、NEW-reg-90 (R の cv がエラー: 多項の maxit・2 点未満の折りの経路)、D0538 (R が最適の手前で止まる: 試験の中で ?glmnet の罰則つき目的関数を計算し、rStats.js が R 以下 (評価の丸めの範囲) を確認。thresh 1e-4・maxit を与えた所は rStats.js の thresh 1e-14 の当てはめで。cv は R を thresh 1e-14 で流し直して一致)、丸め (cv の lambda.min の同値)。
- **残り (cv 11 件、it.skip のまま)**: #313・#605 (経路の長さ 100 対 6: 偏差比が丸めの 0 付近で R と rStats.js の止まる点が違う)、#337・#453・#478・#541・#591・#597 (極端な列と短い経路の組、R の流し直しとまだ一致しない)、#348 (多項 cvsd 0 対 8.5e-6)、#437・#537 (多項の nzero、最後のクラスの規則と極端な列の組)。
- **試験** (FUZZ_FROM_EXPERIMENTS=1): fit 7 秒・predict 1 秒・分割の確かめ 通る (it.skip を外した)。cv 25 秒 (it.skip)。`check1351Fixes-p3b` +10 件 (R の値は `glmnetprobe6`・`glmnetnoint1`)、glmnet を使う既存の試験 10 ファイル + fuzz135-models・-realdata 通る。p3m の 4 件は流し直しで添字が変わったので `experiments/check1351-p3p-glmnet-p3mcases.json` (旧い実行の 4 件) を読むように。
- **TSDoc を変えた所**: `GlmnetOptions.standardize`・`lowerLimits`・`upperLimits`、`CvGlmnetOptions.typeMeasure`、`CvGlmnetResult.cvm`・`cvsd`・`nzero`・`warnings`。
- **既存の試験の期待値を変えた所**: `test/regression18-oracle-all.test.ts` の lambda.1se の参照の計算 (根拠: ?cv.glmnet と `experiments/fuzz1351-regression-glmnet.json` の #751)。`test/check1351Fixes-p3b.test.ts` の p3m の glmnet 4 件はデータの読み先だけ (期待値は同じ)。
- **差異 DB の案**: 新 NEW-reg-85 (r-inaccurate)・NEW-reg-86 (r-bug、session に残る制御も)・NEW-reg-87 (r-inaccurate)・NEW-reg-88 (r-inaccurate)・NEW-reg-89 (r-bug)・NEW-reg-90 (r-bug)。D0538 に「thresh・maxit を与えた所も」、NEW-reg-83 に cv の折りの揃え方を追記。CHANGELOG の案: glmnet の切片なしの標準化を R の尺度に、cv.glmnet の重みつきの cvm・cvsd、lambda.1se を最大の lambda に、二項・多項の mse/mae、多項の nzero、測度の置き換えと警告、限界の符号のエラー、多項の限界つきの収束 (数分かかっていた)、極端な列での NaN と停滞を直した。
- **oracle/fuzz1351.R**: regression-glmnet を足すなら流し直した版で。`check1351-p3p-glmnetcv2.R` は試験が experiments/ の json を直接読む (fixture 不要)。

## 29. 順序・多項の 15 個目の種 1351015 — 終わりの条件は未達 (KNOWN 外 2 件、新しい種類 1)

- 4991 件 (R 47 分、前の 14 種の 4664 件は完全に一致)。KNOWN 外 2 件・新しい種類 1 (newBySet 1351015 = 1):
  - **clm #2331** (重み 1e8・equidistant・nominal ~ x2・singular): rStats.js は code 1・対数尤度 -17548.6、R は code 0・-86.96。**rStats.js が最大に届いていない誤り** (深刻度: 極端な入力)。同じ種類の #1792 (種 1351006) は NEW-reg-79 で KNOWN。
  - **polr #568** (weightsFrac・singular): R の開始 glm の警告 "non-integer #successes in a binomial glm!" を rStats.js が出さない (ほかの 84 件では出している)、係数 1.97e7 対 1.79e7 (発散方向)。
- 片づけていないので、repo の順序の実験・配列・oracle の写しは **14 種のまま戻した** (試験が赤にならないように)。15 種の実行は `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p3p/ordinal15/` (配列・R・出力 20 MB) に、2 件の記録は `experiments/check1351-p3p-ordinal-seed15-cases.json`。次の担当: 2 件を片づけてから 15 種を戻し (配列に 1351015 を足して `fuzz-array.mjs`、出力を写すか流し直し)、さらに 16 個目を。

## 30. BTm ほか 5 関数 — 未着手

- 時間切れ。設計の案: 1 実験 `fuzz1351-regression-btm` で btm (要因: model {..・+ home・x[..]・x[..] + (1|..)} を extra、outcome 1 列/2 列、link、refcat、levels。player1・player2 は必須なので factors の default を error に edited)、btAbilities・qvcalc・worstErrors は同じ当てはめから、countsToBinomial は勝敗表。軸は勝数 (ties・constant・na・outlier・smallN) と選手の共変量 (尺度・offset)。

## 31. 10 体目のまとめ

- **網羅** (`fuzz-coverage.mjs --no-write --from-experiments`、回帰): 関数 未照合 5 → 5 (BTm ほか)、キー 9 → 9、値 3 → 3、組 7233 → 7233、3 個の組 1892 → 1892 (glmnet の群を機械に合わせたので警告が消え、流し直しで数は同じ)、軸の抜け 95 → 95。
- **exempt・fn-map**: なし。
- **試験の所要時間** (FUZZ_FROM_EXPERIMENTS=1): glmnet fit 7 秒・predict 1 秒・cv 25 秒 (it.skip)、ordinal 57 秒 (14 種、変更なし)。check1351Fixes-p3b 68 件。glmnet を使う既存の試験 12 ファイル 122 件通る。tsc のエラーは自分のファイルに 0。
- **変更したファイル**: src `src/models/glmnet.ts`。試験 `test/fuzz1351-regression-glmnet.shared.ts`・`test/fuzz1351-regression-glmnet.test.ts`・`-predict.test.ts`・`-cv.test.ts` (コメント)、`test/check1351Fixes-p3b.test.ts` (+10、p3m の 4 件の読み先)、`test/regression18-oracle-all.test.ts` (lambda.1se の参照)。表 `briefs/check-1.35.1/factors/regression.json` (glmnet・cvGlmnet の groups)。実験 `experiments/fuzz1351-regression-glmnet.{R,json}`・`oracle/_fuzz1351-regression-glmnet.R` (流し直し)、新 `experiments/check1351-p3p-glmnet{limits1,limits2,limits3,probe5,probe6,noint1}.{R,txt}`・`check1351-p3p-glmnetcv2.{R,json}`・`check1351-p3p-glmnet-p3mcases.json`・`check1351-p3p-ordinal-seed15-cases.json`。記録 `experiments/check1351-p3b-log.md` (15 節)、この報告 (28〜31 節)。順序の実験・配列・写しは HEAD のまま (一度変えて戻した)。触れていない: oracle/fuzz1351.R・scripts/・test/fixtures/・todo.json・coverage.json・docs/・exempt.json・fn-map.json・`experiments/check1351-p3-chatgpt-request.md`・p3n の分野。
- **oracle/fuzz1351.R に足すべき実験とパッケージ**: regression-glmnet (glmnet、流し直した版、2〜4 分)。fit・predict の試験は it.skip を外したので fixture に要る。`check1351-p3p-glmnetcv2.json` は試験が experiments/ から直接読む。
- **未解明**: glmnet cv の 11 件 (28 節)、順序の 2 件 (29 節)。依頼文には足していない (R の実験で切り分けられる)。
- **残り**: cv の 11 件と it.skip、順序の 2 件と 15・16 個目の種、BTm ほか 5 関数。

## 32. 11 体目 (p3r、土台 79b276f1、docker は p3r-*): 順序・多項の 15〜17 個目の種、glmnet の cv の残り 11 件 — どちらも完了 (BTm ほかは未着手)

- **ケース数と種ごとの新しい種類**: 順序・多項 (15 種 4991 → 16 種 5310 → 17 種 5634 件、polr・clm・multinom と後続 17 関数)。KNOWN 外は 15 個目 2 件 (新しい種類 1)、16 個目 3 件 (新しい種類 2: polr の最大に届かない誤り、R の "Cannot compute Newton step")、**17 個目 0 件 (新しい種類 0: 終わりの条件を満たした)**。glmnet は 3 種 754 件のまま (cv.glmnet 349 件)、cv の KNOWN 外 11 → 0、it.skip を外した。
- **直したもの** (回帰の試験 `test/check1351Fixes-p3b.test.ts` に +5、5 件とも HEAD の src で落ちることを確かめた):
  69. **clm の正則化の 1** (極端な入力: 重み 1e8): H が正定値でないときの H + (|最小固有値| + 1) I の 1 が、平均で割った重みの単位だった (重み 1e8 で 2^-23 倍に縮んだ Hessian に 1 を足し、勾配ほどの歩で反復の上限、code 1・対数尤度 -17548.6 対 R -86.96、種 1351015 #2331)。1 を 2^-wExp (R の重みの単位の 1) に。尺度の前当てはめとプロファイルにも。`src/models/clmCore.ts` (newtonFit の ridge)・`src/models/clm.ts`。
  70. **polr の開始 glm の警告** (警告): 小数の重みで R が開始 glm から出す "non-integer #successes in a binomial glm!" を出していなかった (R は該当 84 件すべてで出す。前の担当の「84 件では出している」は R の側)。fitted probabilities の警告の前に (R の順)。`src/models/polr.ts` (startWarnings)。
  71. **polr が重み 1e8 で最大に届かない** (極端な入力): スコアの許容が 1e-9 × 重みの総和 (この例で 0.1) で、軽い行の方向が収束しないまま止まっていた (種 1351016 #625: 逸脱度 42.40401202 対 R 42.40395913、R の推定値での値は 60 桁で R の報告どおり、`experiments/check1351-p3r-polrdev2.{py,txt}`)。Newton の目標を「最小の正の重み × 行数 × 1e-9 (等しい重みなら従来と同じ)、ただし 64 eps × 総和より下げない」に。誤りの判定は従来の許容のまま。最初の案 (歩が 1e-10 未満になるまで続ける) は分離した後続の 45 件を「Hessian が正定値でない」エラーにしたので戻した。
  72. **cv.glmnet の多項の nzero** (特定の条件: 多項): R の規則を実験で確定 (`check1351-p3r-glmnetnzero{1,2}.{R,txt}`、5 クラス・切片の有無・grouped/ungrouped): ungrouped は**クラスごとの数の中央値** (前の「最後のクラス」は probe6 で偶然一致しただけ、#437 で外れた)、grouped は**どれかのクラスで 0 でない係数行列の行の数 (切片の行を含む)** = 切片ありなら df + 1。#437・#537。**TSDoc 変更**: `CvGlmnetResult.nzero`。
  73. **cv.glmnet が主経路を最短の折りの経路で切っていた** (特定の条件: 折りの経路が主経路より短いとき。普通の使い方でも起きうる): R は切らない (`check1351-p3r-glmnetfoldlen1.{R,txt}`: 主経路 44、折り 44 44 43 45 44、cv 44。cvm は各折りの predict を主経路の lambda で取った平均と 9e-16 で一致)。#313 (R 100 対 6)・#597。**TSDoc 変更**: `CvGlmnetResult.lambda`。
- **KNOWN を足した** (原因を試験の中で確かめる):
  - 順序: polr の分離 (積み上げ glm で確かめ、両方止まり逸脱度が 1e-7 で一致、D0104 の種類、#568)、**NEW-reg-92** (r-fails: R の clm の "Cannot compute Newton step at iteration k"、rStats.js は code 1 で返す。#2507・#2534)。17 個目で足した KNOWN はない。
  - glmnet の cv: R を原因をまとめて除いて流し直し (`experiments/check1351-p3r-glmnetcv3.{R,json}`、各実行は使った x と options を記録し、試験は同じ入力で rStats.js を流す): **NEW-reg-91** (r-inaccurate: 平均が標準偏差の 1e6 倍以上の列 (1e8 付近で偏差 1〜10、切片なし) の R の標準化が桁落ち。#453 の最初の lambda から逆算した分散がちょうど 84 (真値 84.51)。各列を 2 パスの加重標準偏差で割り standardize FALSE で流した R が rStats.js と lambda まで一致: #453・#478)、D0538 + NEW-reg-83 + NEW-reg-85 の組 (#348 tight+nl3、#541 zero+tight: R は当てはめない列の代用係数を pmax に数える、#591 zero+nl3+tight)、丸め (#605: R の全係数 0 の当てはめの dev.ratio が -1.6e-16 と -3.1e-16 を往復し、限界 0 で fdev が 0 として効くので 5 点の後の最初の下がりで経路が終わる、`check1351-p3r-glmnetcv4.txt`)、D0538 の種類で両方が手前 (#337: 重み 1e8・mae・ridge・切片なし。R の cvm は thresh 1e-4→1e-12 で rStats.js の値に近づくが cvsd は 3.90e-4 対 3.67e-4 のまま。R の折りの係数 (thresh 1e-12) と rStats.js のものを罰則つき目的関数で比べると 12 中 11 で rStats.js が 1e-8〜3e-7 低く、1 つで 1.5e-9 高い: 軽い行が目的関数を 1e-7 しか動かさない悪条件の谷で両方が別の点に止まる。R は thresh 1e-14 で最初の lambda から収束しない)。
- **R の誤りと差異 DB の案**: 新 **NEW-reg-91** (r-inaccurate: glmnet の標準化の桁落ち)、新 **NEW-reg-92** (r-fails: clm の Newton 歩の失敗)。既存に追記: D0104 (polr が収束したまま分離、#568)、D0538 (cv で重み 1e8 の悪条件の谷、#337)、NEW-reg-86 (限界 0 で丸めの dev.ratio の下がりで経路が終わる、#605)、NEW-reg-85 (R が当てはめない列の代用係数を pmax に数える、#541)。CHANGELOG の案: clm の重み 1e8 で最大に届かなかった誤り、polr の小数の重みでの開始 glm の警告と重み 1e8 で最大に届かなかった誤り、cv.glmnet の多項の nzero (R の規則) と主経路を最短の折りの経路で切っていた誤りを直した。
- **未解明**: なし (#337 は「両方が手前」として確かめた。依頼文には足していない)。
- **exempt・fn-map**: なし。
- **網羅** (`fuzz-coverage.mjs --no-write --from-experiments`、回帰): 関数 未照合 5 → 5 (BTm ほか)、キー 9 → 9、値 3 → 3、組 7233 → **7229**、3 個の組 1892 → 1892、軸の抜け 95 → 95。問題の警告 0 (cvGlmnet の群は機械と一致。nzero の分岐の文字列 "grouped" が群を作らないように `!== "ungrouped"` と書いた)。
- **試験の所要時間** (FUZZ_FROM_EXPERIMENTS=1、単独): 順序は 3 本に分割 (`test/fuzz1351-regression-ordinal.shared.ts` と 4 本、17 種で polr (polr・summary・vcov・anova と分割の確かめ) 14 秒・新 polr2 (predict・confint) 28 秒・新 clm 37 秒・新 multinom 3 秒、1 本 64 秒だった)。glmnet: fit 7 秒・predict 1 秒、cv は種で 2 本に分割 (cv: 1 個目の種 29 秒、新 cv3: 残り 17 秒。cv3 だけに出る KNOWN は ownerOf で cv3 が持つ)。check1351Fixes-p3b 73 件 (+5)。clm・clmm・polr・glmnet・cvGlmnet・ordinalProb*・emmOrdinal を使う既存の試験 18 ファイル + fuzz135-models・fuzz135-realdata (20 ファイル 467 件) 通る。tsc のエラー 0。
- **TSDoc を変えた所**: `CvGlmnetResult.lambda`・`CvGlmnetResult.nzero` (P6 で `node scripts/r-index.mjs` の作り直しと訳)。
- **既存の試験の期待値を変えた所**: なし (KNOWN の追加・書き換えと試験の分割だけ)。
- **変更したファイル**:
  - src: `src/models/clmCore.ts`、`src/models/clm.ts`、`src/models/polr.ts`、`src/models/glmnet.ts`。
  - 試験: `test/fuzz1351-regression-ordinal.test.ts` (polr・summary・vcov・anova と分割の確かめに書き換え)、新 `test/fuzz1351-regression-ordinal.shared.ts` (呼び出しと KNOWN、旧 test の中身)・`test/fuzz1351-regression-ordinal-polr2.test.ts`・`test/fuzz1351-regression-ordinal-clm.test.ts`・`test/fuzz1351-regression-ordinal-multinom.test.ts`、`test/fuzz1351-regression-glmnet.shared.ts` (KNOWN 4・cv の分割)、`test/fuzz1351-regression-glmnet-cv.test.ts` (it.skip を外す)、新 `test/fuzz1351-regression-glmnet-cv3.test.ts`、`test/check1351Fixes-p3b.test.ts` (+5)。
  - 実験・写し・表: `briefs/check-1.35.1/arrays/fuzz1351-regression-ordinal.json` (種 1351015〜1351017)、`experiments/fuzz1351-regression-ordinal.{R,json}`・`oracle/_fuzz1351-regression-ordinal.R` (17 種)。新 `experiments/check1351-p3r-glmnetnzero{1,2}.{R,txt}`・`check1351-p3r-glmnetfoldlen1.{R,txt}`・`check1351-p3r-glmnetcv3.{R,json}`・`check1351-p3r-glmnetcv4.{R,txt}`・`check1351-p3r-polrdev2.{py,txt}`・`check1351-p3r-ordinal-seed16-cases.json`。
  - 記録: `experiments/check1351-p3b-log.md` (16 節)、この報告 (32 節)。
  - 触れていない: oracle/fuzz1351.R・scripts/・test/helpers/・test/fixtures/・todo.json・coverage.json・docs/・exempt.json・fn-map.json・factors/・`experiments/check1351-p3-chatgpt-request.md`・p3q のファイル。
- **oracle/fuzz1351.R に足すべき実験とパッケージ**: regression-ordinal を 17 種で (MASS・ordinal・nnet、R 約 55 分)。**json の 16・17 個目の種は単独で流して各関数の前の種の後ろに差し込んだもの** (各行が自分の種を持つので値は全体の実行と同じはずだが、全体を流した fixture と `fuzz-fixture-check.mjs` で確かめること)。regression-glmnet は変更なし (fit・predict・cv の試験が fixture に要る)。`check1351-p3r-glmnetcv3.json`・`check1351-p3p-glmnetcv2.json`・`check1351-p3r-ordinal-seed16-cases.json` は試験が experiments/ から直接読む。
- **注意 (統合へ)**: fixture (test/fixtures/fuzz1351/regression.json) は古い種のままなので、FUZZ_FROM_EXPERIMENTS なしでは順序と glmnet の cv の KNOWN が古いと出る可能性がある (fixture の作り直しで解消)。cv.glmnet の lambda の長さが変わる (主経路全体) のは利用者に見える変更 (TSDoc 済み)。
- **残り**: BTm ほか 5 関数 (btm・btAbilities・countsToBinomial・qvcalc・worstErrors、30 節の設計の案のまま未着手)。順序・多項は終わり (17 個目で KNOWN 外 0)。
