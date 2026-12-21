# 1.35.0: 各分野が範囲外として残した rStats.js の誤りの修正 (報告)

作業ツリー `.claude/jobs/e76da9c2/tmp/wt/fixes`、ブランチ dev/fixes-1.35 (統合のブランチの `533182d5` から)。記録は
`experiments/feat135-fixes-log.md` (時系列、外れた試みを含む)、R の実験は `experiments/feat135-fixes-glmer1〜3.R`
(`.json`)、oracle は `oracle/fixes135.R` (写し `oracle/_fixes135-glmer1〜3.R`) → `test/fixtures/fixes135.json`、試験は
`test/fixes135.test.ts`。R はすべて r-experiment-check を通し、amd64 のイメージで `--memory 1200m` (oracle も
`RSTATS_ORACLE_MEMORY=1200m`)。R・GPL のソースは読んでいない (`devFunOnly` は検査で拒否されたので、R の基準の値は
`maxfun = 1` で始めた当てはめから取った)。

## 1. 誤りごとの結果

| 誤り | 結果 | 主な変更 |
| --- | --- | --- |
| BUG-mixed-1 (Gamma の逆リンクの refit が "the minimisation of the deviance did not converge") | 直した。lme4 の refit と同じ θ 0.12431 (0.124310)。bootstrap の fixture の 5 番目の反復が R と 1e-3 以内で一致し、rStats.js の失敗は 0 件に | glmer.ts: d₀ (nAGQ = 0) が θ の出発点で評価できず固定効果が与えられたとき (glmerFrom、lme4 の refit と同じ)、d₁ をその固定効果から始め、計量はそこのラプラスのモードから |
| BUG-metafor-1 (rmaGlmm の RD (UM.FS)・PR の ML) | 直した (当てはめる)。値は R と違う: RD β −0.0245361 (R −0.0249409)、PR 0.0173766 (R 0.0163236)。R 自身の logLik はその推定値で −Inf (実験 1) | glmerDeviance に `uStart` (u = 0 で pdev が有限でないときの出発点。glmer は θ₀ の d₀ の結合モードを渡す。内部の GlmerInternals に û、プロファイルも使う)。AGQ の節点の確率が [0, 1] の外なら尤度 0 (その節点は寄与しない)。勾配は重み 0 の節点を飛ばす |
| BUG-emmixed-14 の残り (分離したデータ) | 直した。logit・cloglog が当てはまり、probit の有限な係数の SE が有限に。有限な係数・SE・θ・logLik は lme4 と一致 (実験 3、9 件) | glmerDeviance: 結合の PIRLS (nAGQ = 0) で、予測する pdev の減少が丸めの水準 (相対 1e-13) なのに η を 0.01 以上動かす歩みを分離として止める (`separated`)。glmer はそれで分離の警告も出す |
| BUG-emmeans-1 (glm の共変量 × 1e−300 で emmeans の SE が NaN/Inf) | 直した。× 1e±300・1e±150 で SE・対比・反事実の SE が × 1 と 1e-15 で一致 (R は Inf) | emmGrid.ts の glmModel: lm と同じく unscaledFromQR で列の指数を covExp に分けた (summary と同じ scaledView の分解) |
| BUG-diag-2 (coxph の重み × 1e200 で反復 4 → 3、係数 1e-8) | 直した。× 1e±30・1e±100・1e±200・1e−300 がすべて 4 回、係数は × 1 と 7e-16 | coxph.ts: 重みが 2^64 以上か 2^-64 未満のとき、収束の判定を [1, 2) に寄せた重みの対数部分尤度で (L(w) + D cw log 2)。通常の重みは R の判定のまま |
| BUG-diag-1 (crr の共変量の尺度。R も同じ) | 直した。共変量 × 3e-6〜1e−300・1e14〜1e300 がすべて 4 回、係数と z は × 1 と 1e-15。R は × 3e-6 以下で係数 0 (収束と報告)、rStats.js も以前は同じ、1e16 以上は maxiter で未収束 | competingRisks.ts: 列を 2 のべき (列の最大の絶対値の指数) で割って当てはめ (反復はビット単位で同じ)、出力を戻す。判定は 2^-16 以上 2^40 未満の列で R のまま、その外は尺度を戻した列の判定 |

### 1.1 glmer の詳細

- **原因 (BUG-mixed-1)**: 逆リンクの Gamma で、d₀ の結合の PIRLS は出発の η = 1/y からの最初の歩みで負の η を出し、
  半減は β = 0, u = 0 へ向かうので符号が変わらず、すべての θ で "PIRLS loop resulted in NaN value"。nAGQ ≥ 1 では d₀ は
  d₁ の出発点を作るだけだが、1 点も評価できないと最小化に最良点がなく失敗していた。新規の当てはめは lme4 と同じく
  最初の PIRLS で失敗する (変えていない)。
- **原因 (BUG-metafor-1)**: identity リンクの二項で、d₁ のモードの反復は u = 0 から始まり、固定部分だけで確率が 0 未満の
  行があると pdev が NaN になって、エラーにならずに NaN の逸脱度を返していた。さらに nAGQ = 7 では外側の節点
  (条件付き sd の ±3.75 倍) の確率が [0, 1] の外で、逸脱残差が NaN になっていた。
- **R との違い (実験 1・2)**: R の nAGQ = 7 の当てはめは logLik −Inf (RD・PR とも、R の推定値・rStats.js の推定値・
  θ × 2・× 4 のどれで始めても −Inf)。rStats.js の AGQ 逸脱度は自分の推定値で R の推定値より低い (RD 84.616 < 84.922、
  PR 90.735 < 90.753)。節点の外れは両方の推定値で起きる (7〜8 組)。節点なしのラプラス近似 (nAGQ = 1) では、
  β は R の SE の 2% 以内、rStats.js の logLik が高い (RD −111.443040 > R −111.443318。R は "Model failed to converge")。
  R の AGQ が範囲外の節点をどう扱うかはソースを読まずには分からないので、実験 2 回で止めた。
- **分離 (実験 3)**: probit・logit・cloglog の nAGQ 0・1、logit の nAGQ 5、poisson の nAGQ 0・1 の 9 件すべて当てはまる。
  有限の係数は相対 4e-4 以内、θ は 5e-3、SE は 1.2e-2 以内、logLik は rStats.js が高い (最大 1.7e-4、lme4 の nAGQ = 0
  の PIRLS が早く止まる)。logit5 は分離した係数の SE (R_X からの 18612650.0146) と R の vcov の代替の警告まで 1e-6 で
  同じ。分離した係数そのものは止まった所 (rStats.js −8.6〜−38.6、R −6.3〜−33.2) で、比べていない。

## 2. Choices (推奨どおりに決めた。ユーザーの確認待ち)

1. **AGQ の範囲外の節点** (BUG-metafor-1): (a) 尤度 0 (節点は寄与しない。観測割合が (0, 1) の中なら連続) — 推奨・採用。
   (b) μ を [eps, 1 − eps] に詰める。(c) エラーにする (以前と同じく当てはめない)。R の値には合わない (R は logLik −Inf)。
2. **分離の止め方**: 予測する pdev の減少が相対 1e-13 以下で、η を 0.01 以上動かす歩みで止める (推奨・採用)。lme4 は
   pdev の相対変化 1e-7。普通の反復でこの小ささの減少なら η は 1e-6 程度しか動かない。
3. **Gamma の refit**: d₀ が出発点で評価できず固定効果が与えられたときだけ、与えられた固定効果から d₁ を始める
   (推奨・採用)。新規の当てはめは lme4 と同じく最初の PIRLS のエラーのまま。
4. **coxph の判定**: 重みが 2^64 以上か 2^-64 未満のときだけ [1, 2) に寄せた重みで判定 (推奨・採用)。最初に「判定後に
   ニュートン法で丸めまで磨く」も入れたが、既存の試験 (2^±1000・2^600・2^1015 の重みが × 1 と 1e-14) が 3e-12 で
   落ちた (磨いた当てはめが × 1 の当てはめより正確になる) ので外した。
5. **crr の判定の境**: 2^-16 未満と 2^40 以上の列だけ尺度を戻した列の判定 (推奨・採用)。その間は R の判定と反復の回数を
   保つ (× 1e3 は今も 5 回、× 1 は 4 回)。境の値は 10 観測の例で R の判定が崩れる所 (3e-6、1e16) から決めた。観測が多い
   と下の崩れる所は上がる (|u(0)| < gtol |loglik|) ので、2^-16 以上でも R と同じく係数 0 になる入力は残りうる。

## 3. 互換性の変化

- glmer: 分離したデータで、logit・cloglog がエラーでなく当てはめを返す。probit の分離した係数は −1e151 でなく有限
  (例で −8.6)、有限の係数の SE は NaN でなく有限。nAGQ = 0 の分離した当てはめも止まる所が変わる。警告の条件に
  「d₀ の PIRLS が分離で止まった」を足した (文は 1.34.1 のまま)。GlmerResult.warnings の TSDoc を「倍精度で 0 か 1」から
  「逸脱度の精度で 0 か 1」に変え、日本語訳を直した。
- glmer: identity リンクの二項 (と、u = 0 で平均が範囲外になる当てはめ) が当てはまるように。AGQ の範囲外の節点を
  尤度 0 に。以前当てはまっていた当てはめは変わらない (u = 0 で pdev が有限なら出発点は同じ。節点がすべて範囲内なら
  同じ)。
- glmerFrom (bootMerGlmer・confint の boot): 以前失敗した refit が当てはまる (Gamma の例で failures 1 → 0、R の
  "some bootstrap runs failed" の警告が出ない場合がある)。
- rmaGlmm: RD (UM.FS)・PR の ML が当てはまる (以前はエラー)。
- emmeans (glm): 極端な尺度の共変量で SE が有限に。通常の尺度ではビット単位で同じ (列の指数が 0)。
- coxph: 重みが 2^64 以上か 2^-64 未満のとき反復の回数と係数 (1e-8 程度) が変わりうる。それ以外は同じ。
- crr: 列の最大の絶対値が 2^-16 未満か 2^40 以上のとき、反復の回数と係数が変わる (R の誤った 0 や未収束から正しい値へ)。
  それ以外は同じ反復 (2 のべきの尺度は厳密なので、値もビット単位で同じ。既存の crr の試験はすべて通った)。

## 4. 残ったもの

1. identity リンクの RD のプロファイル区間: `confintGlmer(..., { method: "profile" })` で intrcpt が NaN と
   "NAs detected in profiling"。intrcpt を −0.01 動かすと、どの u でも確率が [0, 1] に収まらない行がある (事象率 0.0003
   程度の行)。パラメータ空間の端なので追っていない。
2. poisson の分離 (nAGQ 1) の有限な係数の SE は R と 0.4%・1.2% 違う: rStats.js はヘッセ行列が分離の方向で特異になり
   R_X から (vcov の代替の警告つき)、R は分離した係数が −19.3 で止まりヘッセ行列から。
3. R の AGQ (identity リンク) が範囲外の節点をどう扱うかは不明 (R の logLik は −Inf)。
4. Gamma の逆リンクで、glmer を新規に当てはめると最初の PIRLS で失敗する (lme4 と同じ。変えていない)。
5. crr: 2^-16 以上でも、観測が多いと R の判定が β = 0 で通ってしまう入力 (R と同じく係数 0) は残りうる (Choice 5)。

## 5. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0 (GlmerResult.warnings#summary を訳し直した)。
- `node scripts/option-keys.mjs --dry-run`: 変更 0。
- 全体の `npx vitest run`: 817 ファイル中 816 が通過、8457 件通過・34 件 skip・1 件失敗。失敗は `test/demo.test.ts` の
  「every export of the areas appears in some example」で、`bootMerLmer` が CHANGELOG の Unreleased にない (統合で直る、
  依頼文どおり)。

## 6. 差異 DB の本文の案

**(新) glmer の identity リンクの AGQ** (分類 r-inaccurate、節は「Mixed models」相当。根拠: 実験 1・2)

- en: `| glmer with the identity link of the binomial and nAGQ > 1 (rma.glmm's RD and PR with ML, dat.bcg) | estimates with the warning about the finite-difference Hessian, and logLik −Inf at them (RD −0.02494, PR 0.01632) | the optimum of the AGQ deviance in which a quadrature node whose probability is outside [0, 1] has likelihood 0 (RD −0.02454, PR 0.01738); its deviance at R's estimates is higher. The Laplace fits (nAGQ = 1) agree with R's to lme4's accuracy |`
- ja: `| 二項の identity リンクで nAGQ > 1 の glmer (dat.bcg の rma.glmm の RD・PR、ML) | 有限差分のヘッセ行列の警告つきの推定値で、その点の logLik は −Inf (RD −0.02494、PR 0.01632) | 確率が [0, 1] の外になる求積の節点の尤度を 0 とした AGQ 逸脱度の最適値 (RD −0.02454、PR 0.01738)。R の推定値での逸脱度はこれより高い。ラプラス近似 (nAGQ = 1) の当てはめは lme4 の精度で R と一致 |`

**(1.34.1 の案の書き換え) glmer の分離の警告** (design-choice、fix-emmixed-done.ja.md の案を置き換える)

- en: `| glmer on separated data (a level of a factor with every response 0) | no warning; stops at a finite point (probit −6.3 with standard error 836, logit −28.7 with 6.4e5) | the warning "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"; the fixed effect where the deviance stopped changing (−8.6, −38.2), the other coefficients and their standard errors as lme4's |`
- ja: `| 分離したデータ (ある因子の水準で応答がすべて 0) の glmer | 警告なし。有限の点で止まる (probit −6.3、標準誤差 836。logit −28.7、6.4e5) | 警告 "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"。固定効果は逸脱度が変わらなくなった所 (−8.6、−38.2)、他の係数とその標準誤差は lme4 と同じ |`

**(新) coxph の重みの尺度** (分類 r-fails。根拠: feat135-diag-surv2.txt と記録 3 節)

- en: `| coxph with weights times 1e200 or 1e−200 | "infinite argument in coxph.wtest" (× 1e200), NA coefficients (× 1e−200) | the fit of the weights as given: its test of convergence is on the weights brought to [1, 2) where they are 2^64 or more or below 2^−64 (R's test on the log partial likelihood depends on the scale of the weights) |`
- ja: `| 重みを 1e200 倍・1e−200 倍した coxph | "infinite argument in coxph.wtest" (× 1e200)、係数 NA (× 1e−200) | 元の重みの当てはめと同じ。重みが 2^64 以上か 2^−64 未満のとき、収束の判定を [1, 2) に寄せた重みで行う (R の判定は部分尤度の対数で、重みの尺度に依存する) |`

**(新) crr の共変量の尺度** (分類 r-inaccurate。根拠: feat135-diag-surv2.txt と記録 4 節)

- en: `| crr with a covariate times 1e−150 (or about 3e−6 and below on 10 observations), or times 1e16 and above | coefficient 0, reported as converged (the score is of the covariate's scale, so the test passes at β = 0); from about 1e16 the iterations run out | the coefficient of the covariate as given divided by the factor: the columns are scaled by powers of 2, and outside 2^−16 to 2^40 the test of convergence is that of the scaled column |`
- ja: `| 共変量を 1e−150 倍 (10 観測の例では約 3e−6 倍以下)、または 1e16 倍以上した crr | 係数 0 で収束と報告 (スコアが共変量の尺度なので β = 0 で判定が通る)。1e16 倍あたりから反復を使い切る | 元の共変量の係数を倍率で割った値。列を 2 のべきで割って当てはめ、2^−16〜2^40 の外では収束の判定をその列で行う |`

**(emmeans の報告の案の追記) glm の反事実・emmeans の SE の尺度**: emmeans-done.ja.md の尺度の行 (反事実の SE が NaN/Inf)
は、glm の共変量 × 1e−300 について「rStats.js も有限でない (BUG-emmeans-1)」と書いた所があれば、「rStats.js は × 1 と同じ」
に直す。en: `a glm covariate times 1e−300: R's standard errors Inf; rStats.js's those of the covariate as given (1.35.0)`、
ja: `glm の共変量 × 1e−300: R の標準誤差は Inf、rStats.js は元の共変量と同じ (1.35.0)`。

## 7. CHANGELOG の案 (英語)

- `glmer` fits the identity link of the binomial (where the fixed part alone gives probabilities outside [0, 1]); with `nAGQ > 1` a quadrature node outside [0, 1] has likelihood 0. `rmaGlmm`'s RD (UM.FS) and PR with ML now fit (they stopped with "the minimisation of the deviance did not converge").
- `glmer` on separated data: the logit and cloglog links fit (they failed with "pwrssUpdate did not converge"), the probit link stops at a finite coefficient, and the other coefficients have finite standard errors (they were NaN), as lme4's; the separation warning is also given where the penalised IRLS stopped on separated data.
- `bootMerGlmer` and `confintGlmer(method = "boot")`: refits of Gamma fits with the inverse link whose penalised IRLS from the starting means fails start from the given fixed effects (as lme4's `refit`).
- `emmeans` of `glm` fits: the standard errors with covariates of extreme scale (× 1e−300) are finite (the covariance's column exponents kept apart, as for `lm`).
- `coxph` with weights of 2^64 or more or below 2^−64: the test of convergence no longer depends on the scale of the weights (weights × 1e200 stopped one iteration early).
- `crr` with covariates of extreme scale: fitted on columns scaled by powers of 2; covariates × 1e−150 gave the coefficient 0 (as R), × 1e16 and above ran out of iterations.

README・ROADMAP: 変更の案なし (新しい関数・オプションはない)。

## 8. コミット (dev/fixes-1.35)

- `0f688d56` glmer: identity リンクの二項 (BUG-metafor-1)、Gamma の refit (BUG-mixed-1)、分離したデータ (BUG-emmixed-14)
- `913c8a0e` emmeans: glm の共分散の列の指数を分ける (BUG-emmeans-1)
- `b922b340` coxph: 極端な重みの収束の判定 (BUG-diag-2)
- `13df4eca` crr: 列を 2 のべきで割る (BUG-diag-1)
- (この報告・GlmerResult.warnings の TSDoc と訳): 最後のコミット
