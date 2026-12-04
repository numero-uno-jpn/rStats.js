# 1.35.1 P1 emmeans・混合モデル分野の報告 (途中で引き渡し)

2026-12-04。ブランチ dev/check-1.35.1 (土台 82939697)。コミットなし。試行錯誤は `experiments/check1351-p1-emmixed-log.md`。
**状態: 途中**。emmeans は 3 種で KNOWN 外の残り 3 件 (glmer の小標本)。mixed は R の再実行 (fitinfo の glmer 基準を -2logL に、nsim の error 区分) が走行中で、その結果での照合が未了。

## 実験とケース数 (種 1351001〜03、+1 は largeN)
- fuzz1351-emmeans-new (992 件): summary.emmGrid 56/57/58+1、confint 30/34/32+1、test 54/51/52+1、emmeans.new 46/43/46+1、emtrends.new 22/23/24+1、ref_grid.new 31/28/29+1、joint_tests.new 16/15/16+1、regrid.new 48/49/45+1、plot.emmGrid 26/25/27+1。
- fuzz1351-mixed-new (初回 908 件): bootMer.lmer 約 31×3+1、bootMer.glmer 約 31×3+1、confint.lmer 80×3+2、confint.glmer 80×3+1、simulate.lmer 約 38×3+1、simulate.glmer 約 40×3+2。再実行で nsim の誤り区分が 1 行ずつになり件数は減る。
- 種ごとの新しい種類: 未確定 (最終の FUZZ_SUMMARY は未取得)。

## 直した rStats.js の誤り (回帰の試験 test/check1351Fixes-emmixed.test.ts、19 件通過)
1. emmeans の SE: 別名の (共分散 0 の) 共変量の列が行の尺度を決めていた → 定数 x=1e294 で SE がすべて 0。共分散 0 の列を尺度から除外 (src/models/emmeans.ts rowsCovariance)。
2. refGrid の要約の既定: R は区間も検定も出さない (regrid・regrid オプション・counterfactuals・multLevs も同じ。check1351-emmixed-refinfer1.R) → refGrid の格子 (と regrid したもの) の既定 infer を [false,false] に (WeakSet REFERENCE_GRIDS)。
3. null 列: null を与えると常に出していた → R と同じく表示の尺度で 0 でない null があるときだけ。
4. sqrt 変換の逆: R は max(0,x)^2 (0 未満は応答・SE・限界・偏り補正とも 0。0 での二階微分は 1 = 両側の平均、偏り補正した null 0 は σ²/2。check1351-emmixed-sqrtneg1.R・-null1.R)。
5. emmPlotData の type "response": SE を応答尺度にしていた → R は線形予測子の SE (src/plot/emmeans.ts、TSDoc に追記済み)。
6. jointTests: 空の表に Chisq 列 (R の空の表と同じ)。
7. manova (mlm) の格子: (X'X)⁻¹ を尺度で割り戻して 1e-300 であふれた → 尺度を covExp に。
8. bootMerLmer/Glmer: useU と reForm を両方与えるとエラー → R の bootMer は reForm に従い useU を無視 (TSDoc の useU を「reForm があれば無視」に変更)。

## R の誤り・失敗・rStats.js の限界 (KNOWN、差異 DB の案。本文は試験の reason に英文)
- NEW-emm-3 (r-inaccurate): x が 1e±300 で R の lm/glm/emmeans が桁を失う。rStats.js は x を単位に戻した自分の結果と一致 (`invariant` で確認) が条件。D0121/D0122/D0839 と並べる。
- NEW-emm-4 (D0401 への追加): emmPlotData の alpha が (0,1) の外はエラー (R は NA の矢印)。plot.json の alpha の "<0"・"0"・">=1" に error の印を付ける案。
- NEW-emm-5 (rStats.js の限界、P4 候補): x が 1e8+x で格子の陽な共分散が 1e16 倍で打ち消し、SE が数桁しか残らない・ほぼ別名の行が推定不能。offset の 400 件中 104 件が自分の単位版から 1e-2 超ずれる。直すには共分散を因子 (R⁻¹) で持つ改造が要る。
- NEW-emm-6 (unsupported): mlm の emmeans は manova の当てはめで、残差の階数不足 (応答数 > 残差 df) でエラー。R は値。
- NEW-emm-7 (r-fails): joint_tests(by="B") が空セル+1e300 で "factor level [2] is duplicated"。
- NEW-emm-8 (r-fails): 推定不能な組を含む counterfactuals で R は格子全体が NA (D1040 と同類)。
- NEW-emm-9 (unsupported): 空セルで入れ子になったとき jointTests の by はエラー。
- 既存: D0104 (分離)、D0542/D0555 (lme4 の最適化)、D1031 (mvt)、D0836 (dunnettx)、D1047・D1043 (joint_tests)、D0575 (df<2 の NaNs produced)、D0672 (profile)、D1052 (refit の失敗)、D0988/D1000 (小標本の lmer)。
- mixed の新顔: NEW-mixed-1 (lme4 が 1e±300 で当てはめに失敗)、NEW-mixed-2 (confint の seed を boot 以外で与えると R が "unused argument")、NEW-mixed-3 (confint の parm 1 個の名前・glmer の数字で R が停止)、NEW-mixed-4 (rStats.js の glmer が 6〜8 行の 2 値で収束しない、限界)、R の glmer profile の失敗 ("Profiling over both…"、"non-monotonic profile")。
- simulate: newparams の sigma が負で R は値、rStats.js は NaN → D0401 でエラーにする案 (未実装)。binomial/poisson の newparams.sigma は R がエラー、rStats.js は無視 → エラーにする案 (未実装、R 外の 1 件を実験に追加済み)。
- **未解明**: simulate.lmer #738 (crossed・re.form "~(1 | S)"・newdata・newparams で値が 1e-2 違う。flatTheta で当たっているが要確認)、confint.glmer #558 (boot の区間 R 1e-16 対 -0.79)、#581 (glmer profile 4.56 対 22.0、R は profile 警告)。

## 共有ファイルへの変更の案
- fn-map.json: summary.emmGrid→emmSummary (also emmeans)、confint.emmGrid→emmConfint、test.emmGrid→emmTest、emmeans.new→emmeans (also emmSummary、contrast; options specs:null)、emtrends.new→emtrends、ref_grid.new→refGrid (mult.levs→multLevs)、joint_tests.new→jointTests、regrid.new→regrid、plot.emmGrid→emmPlotData (int.adjust→adjust、adjust→comparisonAdjust)、bootMer.lmer→bootMerLmer、bootMer.glmer→bootMerGlmer、confint.lmer→confintLmer、confint.glmer→confintGlmer、simulate.lmer→simulateLmer、simulate.glmer→simulateGlmer (re.form→reForm、use.u→useU、allow.new.levels→allowNewLevels、newparams→newparams/*)。いずれも also に lm/glm/lmer/glmer/manova。
- exempt.json: simulateGlmer の inverse.gaussian (statmod が参照イメージにない)、confint の boot で nsim 既定 (500) は配列外の 1 件のみ、simulateGlmer の newparams.sigma は binomial/poisson では R のエラーのみ。
- plot.json: emmPlotData の alpha の誤り区分 (上記)。
- oracle/fuzz1351.R の pk に lmerTest・pbkrtest・boot を足す案 (版の記録)。

## 英文 (TSDoc) を直した所・書き足すべき所
- 直した: emmPlotData (SE は線形予測子の尺度)、MixedBootOptions.useU。
- 書き足すべき: emmSummary の既定 infer (refGrid の格子は区間も検定もなし)、null 列の表示条件、sqrt 変換の逆 (0 未満は 0)。日本語の訳は P6。

## 変更したファイル
新: briefs/check-1.35.1/arrays/fuzz1351-{emmeans,mixed}-new.json、experiments/fuzz1351-{emmeans,mixed}-new.{R,json}、oracle/_fuzz1351-{emmeans,mixed}-new.R、experiments/check1351-emmixed-{null1,refinfer1,sqrtneg1}.{R,txt}、test/fuzz1351-{emmeans,mixed}-new.test.ts、test/check1351Fixes-emmixed.test.ts、experiments/check1351-p1-emmixed-log.md、この報告。
変更: src/models/emmeans.ts、src/models/emmGrid.ts、src/plot/emmeans.ts、src/models/mixedBoot.ts、briefs/check-1.35.1/factors/mixed.json (nsim の "<0"・"0"・"(0,1)" に error、元の書式のまま)。
注意: fuzz-coverage.mjs は書き込みなしの形でも coverage.json を書く (内容は HEAD と同じだった)。

## 残り
1. mixed の再実行 (走行中、出力 /tmp/emmixed/mixed-new.json) を experiments/ に写し、KNOWN を見直す (glmer の crit が -2logL になったので MIXED_BETTER の判定が変わる)。
2. emmeans の R を fitrec つきで再実行 (oracle 写し済み、未実行) → MIXED_FIT の KNOWN を確認、残り 3 件 (glmer smallN) を GLMER_FAIL で確認。
3. 全関数に配った KNOWN のうち当たらない関数の分を外す (stale になる)。
4. 未解明 3 件の実験、simulate の sigma の扱い、終わりの条件 (最後の種で KNOWN 外 0) の確認。
5. 既存の試験: fuzz135-emmixed・mixedBoot・mixed135Edge・mixedSimulate(New)・emmeans123/124/135(edge)・arrows135・demo・docExamples が通る。tsc は自分のファイルにエラーなし (他の担当の scratch 試験に 1 件)。

---

# 続き (2 人目の担当、2026-12-04、土台 82939697 → 途中で HEAD 0cc1a865 (tests 分野のコミット)、コミットなし)

**状態: 完了** (emmeans・mixed とも最後の種まで KNOWN 外 0、当たらない KNOWN 0)。記録は `experiments/check1351-p1-emmixed-log.md` の 7〜19。

## 種ごとの KNOWN 外の新しい種類 (1351001/02/03)
- fuzz1351-emmeans-new (R 再実行、992 件、186 種類): **0/0/0**。前の担当の残り 3 件は NEW-mixed-4 (rStats.js の glmer の限界)。
- fuzz1351-mixed-new (R 3 回流し直し、862 件、78 種類): **0/0/0**。1 回目は KNOWN の条件が広すぎて (flat theta が R のエラーの件や 1e1 の差まで拾っていた) 作り直した。

## 直したもの (回帰の試験は test/check1351Fixes-emmixed.test.ts、計 32 件通過)
1. **lmer の最小化** (src/models/mixedMinimiser.ts): 外れ値 1 つの 5 行の ML などで最適点の両側を 1e-13 で往復して "did not converge" (mixed 6 件 + refit)。最小の信頼半径で勾配が小さいとき終了 (glmer と同じ) と、勾配が雑音の水準で Hessian が正定値の反復が 20 回続いたら終了、の 2 つ。既存の lmer/glmer 関係 67 ファイルは通る (issue09・issue11 のビット一致の試験を含む)。**D1000 (θ≈1826) も当てはまるようになった**。
2. **simulate の newparams.sigma** (src/models/mixedSimulate.ts): 負はエラー (D0401、決定どおり)。binomial/poisson で sigma は HEAD で既に R と同じエラーだった (前の担当の「無視」は誤り)。
3. **simulateLmer の警告**: sigma を省いただけで "some parameters not specified" を出していた → R は theta か beta の省略のときだけ (probe1 P1)。1.35.0 の誤り。TSDoc 修正済み。
4. 実験の修正: confint の boot の裏の反復を記録 (比較しない) して refit の違いを判定。R の遅延評価で記録が区間の乱数を先に進めていた私の誤りも直した (probe3)。newparams.sigma "<0" を誤りの水準に (factors/mixed.json、配列を作り直し)。

## R の誤り・限界と差異 DB の案 (前の担当の案との合計)
- emmeans (前の担当): NEW-emm-3 (1e±300、r-inaccurate)、NEW-emm-4 (emmPlotData の alpha、D0401)、NEW-emm-5 (1e8+x、限界)、NEW-emm-6 (mlm の階数、unsupported)、NEW-emm-7・8 (r-fails)、NEW-emm-9 (入れ子の by、unsupported)。
- mixed: NEW-mixed-1 (lme4 が 1e±300 と 1e8+x の傾きで失敗、r-fails)、NEW-mixed-2 (seed の unused argument)、NEW-mixed-3 (parm 1 つの名前は **全 method で** 停止、glmer の数字)、NEW-mixed-4 (rStats.js の glmer が少数の 2 値で収束しない、限界、P4 候補)、**NEW-mixed-5** (cbind+欠測行で bootMer の refit が全部失敗 "replacement has 32 rows"、r-fails)、**NEW-mixed-6** (glmer の profile が "new, lower deviance"/"Profiling over both" で停止)、**NEW-mixed-7** (r-bug: 交差 2 項で re.form が 1 項目を残すと 2 項目を 1 項目の θ で生成、probe1 P5)、**NEW-mixed-8** (nAGQ>1・x≈1e-6 の Wald: R の数値 Hessian が特異で RX に退避、単位を変えると R も rStats.js の値、probe2)、**NEW-mixed-9** (glmer の x=1e8+x で lme4 が x を落とし切片 -1.9e-16 のまま、probe1 P4)、**NEW-mixed-10** (ほぼ完全な当てはめの refit で R の -2logL が真の最小より 1.9e-6 下)。
- 既存の項目の更新: D0401 に simulate の負の sigma を追加 (実装済み)。**D1000 は解消** (unsupported → 直った、版 1.35.1)。D0672 の大きさを「6e-3 まで、細かい格子で R が rStats.js に近づく (probe1 P3)」に。D1052 は confint の boot にも当たる。D0557 (nAGQ>1 の logLik) で fit の基準は比べない。D0988・D1053・D1042 はそのまま使用。
- CHANGELOG の案: lmer の最小化の修正 (D1000 を含む)、simulate の sigma の負はエラー、simulateLmer の sigma 省略で警告しない。

## 未解明
- 前の担当の 3 件はすべて説明がついた: #738 → NEW-mixed-7、#558 (boot の区間 R 1e-16) → NEW-mixed-9、#581 (glmer profile) → R の "non-monotonic profile / bad spline fit" による直線補間 (D0672 の KNOWN、細かい格子での数値確認はしていない)。
- 新しい未解明はなし。限界として NEW-mixed-4 (glmer の小標本の収束) が残る。

## 共有ファイル・他の担当のファイルへの変更の案 (最終版、前の担当の案はそのまま有効)
- fn-map.json・exempt.json・plot.json・oracle/fuzz1351.R の pk: 前の担当の案どおり。
- src/models/lmer.ts: 最小化が失敗したとき θ=1,1e2,1e4,1e6 で基準が単調に下がるなら D0988 のエラー文 (今は "did not converge")。入れると test/lmerReport014.test.ts の "keeps the existing error" の期待文を D0988 の文に変える必要がある (試して戻した。今は試験側の KNOWN で同じ判定)。
- test/degenerate134b-models.test.ts の "lmer.near" の理由文 (rStats.js が失敗) が古い (いまは当てはまる。試験は通る)。
- src/models/mixedBoot.ts: refit の警告の集計 "N warning(s): ..." は R では message (警告ではない)。warnings から messages へ移すか TSDoc に明記する案 (今は試験で除外)。
- 注意: test/unknownOptions.test.ts が src/models/metaAnalysis.ts (tests/P2 側の変更) で失敗 (option-keys の生成が 1 ファイル変わる)。私の変更ではない。

## TSDoc
- 直した: MixedSimulateOptions.newparams と sigma (負はエラー、binomial/poisson はエラー、警告は theta/beta の省略のみ)。
- 書き足すべき (前の担当の分に加えて): MixedBootResult.warnings の "N warning(s)" の扱い。日本語の訳は P6。

## 変更したファイル (この続きで)
src/models/mixedMinimiser.ts、src/models/mixedSimulate.ts、test/fuzz1351-{emmeans,mixed}-new.test.ts、test/check1351Fixes-emmixed.test.ts、experiments/fuzz1351-mixed-new.{R,json}・oracle/_fuzz1351-mixed-new.R (同一)、experiments/fuzz1351-emmeans-new.json、experiments/check1351-emmixed-mixedprobe{1,2,3}.{R,txt} (新)、briefs/check-1.35.1/factors/mixed.json、記録と本報告。src/models/lmer.ts は試して元に戻した (差分なし)。

## 残り
- 照合は FUZZ_FROM_EXPERIMENTS=1 で通る。fixture (`npm run oracle -- fuzz1351`) への取り込みと fuzz-coverage は未実行 (分担どおり)。
- 上の共有ファイルの案、差異 DB・CHANGELOG の記入、NEW-mixed-4 の改良 (P4)。
