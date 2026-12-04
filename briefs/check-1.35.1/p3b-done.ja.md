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
