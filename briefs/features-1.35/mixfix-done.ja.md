# 1.35.0: 混合モデルの未解明 3 件を外部の読み手の答えで解く (報告)

作業ツリー `.claude/jobs/e76da9c2/tmp/wt/mixfix`、ブランチ dev/mixfix-1.35 (`e132231d` から)。材料は
`experiments/emmixed135-chatgpt-answer.md` の項目 5〜7 (言葉と数式だけ)。記録は `experiments/feat135-mixfix-log.md`
(時系列、外れた試みを含む)、R の実験は `experiments/feat135-mixfix-kr1.R`・`-slope1.R`・`-agq1.R` (`.json`)、oracle は
`oracle/mixfix135.R` (写し `oracle/_mixfix135-*.R`) → `test/fixtures/mixfix135.json` (実験の出力と同一を確認)、試験は
`test/mixfix135.test.ts` (8 件)。R はすべて r-experiment-check を通し、amd64 のイメージで `--memory 1200m`。
R・GPL のソースは読んでいない (答えの URL も開いていない)。

## 1. 項目ごとの結論

| 項目 | 答えは R と合ったか | 実装 |
| --- | --- | --- |
| 5. NEW-emmixed-3 (KR が 4% 違う) | **合った**。答えの規則 (データの単位の情報行列 I_E、固有値の絶対値の最小が 1e-10 以下なら MASS の ginv、許容 √eps) を rStats.js の情報行列に当てると、R の値が 1e-7 で再現 (829 の x × 1、830・840 の x × 1e-6)。x を × 100・1e4・1e6 にした R の値は rStats.js の値 (単位に依らない) と 1e-7 で一致 | src の計算は変えない (R の不正確さ。模倣しない)。`kenwardRogerAt` に内部の引数 `informationInverse` (試験で R の規則を当てるための差し込み口。当てはめでは使わない) |
| 6. NEW-emmixed-4 (y ~ B + (1 + B \| S) が失敗) | **合った**。θ は 3 つ、始点は対角 1・非対角 0、特異の知らせで失敗にしない。R を θ₃ = 0.5・2 から始めると θ₃ はそのまま、REML 基準は同じ (50.5416704781007)、Bb2 の SE は 0.84・1.23・2.19 (推定値は始点で決まる) | **直した**。原因は最適化の収束の判定: 切片の要素が 0 に固定された後、残りの要素で基準が厳密に平らで、ヘッセ行列が丸めの雑音 (1e-12) なのに相対の許容がそれを曲率とみなし、雑音に沿って 500 回歩いて失敗。lmer (robust でない最小化) だけに「勾配が丸めの水準 (64 eps max(1, \|f\|)) で、ヘッセ行列の固有値がすべてそれを差分の最小の刻みで割った値以下なら収束」を足した。θ (0, −5e-11, 0.99999999999927)、基準・固定効果・SE・σ・Satterthwaite の df が R と 1e-9 以内。違うのはヘッセ行列の警告だけ (D0550) |
| 7. glmer の identity リンク、nAGQ > 1 の範囲外の節点 | **合った**。R の logLik は節点の確率が 1 つでも [0, 1] の外なら −Inf (設計した 6 点のうち 4 点、rStats.js の数えた範囲外の節点の有無と完全に一致)、そうでなければ −D_K / 2 (rStats.js の AGQ 逸脱度と 6e-12)。専用の警告なし。さらに **R の nAGQ = 7 の推定値は nAGQ = 0 の推定値とビット単位で同じ** (設計したデータと rma.glmm の PR のデータ): R の AGQ の最適化は第 1 段階から動いていない | 変えない (1.35.0 fixes の Choice 1、範囲外の節点は尤度 0 のまま)。判断: −Inf はモデルの定義どおりではない (積分の被積分関数は確率が [0, 1] の外で 0、モードの節点は範囲内なので和は正。−Inf は観測されたデータを不可能とすることになり、節点の数にも依る)。R の不具合として報告に書く |

### 1.1 項目 5 の詳細

- fuzz の fixture で KR_UNITS に入っていたのは 4 件 (1.34.1 の報告の 6 件ではない): 829 (x ≈ 1e-4、本題)、830・840
  (x ≈ 1000、R が "system is computationally singular" で失敗)、831 (x ≈ 1000、変量傾きなし。θ の差 3.6e-6 による
  SE の差 1.3e-6 = D0542。D0542 の KNOWN の関数の一覧に emmeans.lmer が無かっただけ)。
- 830・840 の R の失敗: 最小の固有値は 1e-10 より大きい (2.7e-3、2.9e-5) ので切り替えず solve が呼ばれ、I_E の両端の
  固有値の比 (2.154e-18、2.357e-18) が R のエラーの reciprocal condition number (2.15317e-18、2.35712e-18) と 1e-3 で
  一致。D1033 と同じ系統 (単位のままの情報行列) と分かった。
- 未解明で残したもの: 830・840 を x × 1e-3 にすると、切り替えは起きない (最小の固有値 1.3e-3、1.5e-5) のに R の SE が
  rStats.js と 5.7e-4 違う (R 自身の θ で rStats.js を評価しても同じ)。x ≈ 1 ± 1e-3 は切片とほぼ共線で、rStats.js 自身の
  値は単位を変えても 2e-6 しか動かない。実験 2 回の規則で深追いしていない (ログ 2 節)。

### 1.2 試験 (test/mixfix135.test.ts)

- 項目 5: (a) 829 の rStats.js の値 = R の x × 100・1e4・1e6 の値 (SE 1e-7、df 1e-7)、rStats.js 自身も各単位で 1e-9、
  R の × 1 は 4% 以上違う; (b) R の 829 × 1、830・840 × 1e-6 の値 = 試験の中の pbkrtest の規則を R の θ で当てた値
  (SE 1e-7、df 1e-6)、最小の固有値 < 1e-10; (c) 830・840 × 1 の R のエラーの条件数 = I_E の固有値の比 (1e-3)、rStats.js は
  有限の値。データは fuzz の fixture から R の値で引き当てる。
- 項目 6: REML の当てはめが R と一致 (θ 1e-9、基準 1e-14、逸脱度・σ・固定効果・SE・df)、特異の知らせ; R の始点 0.5・2 の
  当てはめが同じ基準、`profiledDeviance` も θ₃ に依らない; ML は θ 0 で R の逸脱度。
- 項目 7: R の logLik は範囲外の節点がある点でちょうど −Inf、ない点で −D_K / 2; R の nAGQ 7 の推定値 = nAGQ 0 の推定値
  (2 つのデータ)、logLik −Inf、警告なし; rStats.js の当てはめは有限の logLik で、その D_K は R の推定値での値より低い。

### 1.3 fuzz135-emmixed の KNOWN

- `NEW_SLOPE1` (NEW-emmixed-4) を削除。595 は今は警告だけが違うので、`SLOPE1_HESSIAN` (D0550、式と `onlyIn("warnings")`
  で限定) に。
- `KR_UNITS` (NEW-emmixed-3) は理由を「explained」に書き換え、条件を `(0 + x | S)` かつ x が 1e-2 未満に限定 (829 だけ)。
- 830・840 は D1033 (`NEW_KR_FAIL`) に emmeans.lmer を足して移し、理由に x ≈ 1000 の場合と条件数の説明を追記。
- 831 は D0542 (`MIXED_THETA`) の関数の一覧に emmeans.lmer を足して移した。
- 実行で未使用の KNOWN なし、未知の差なし。

## 2. Choices (推奨どおりに決めた。ユーザーの確認待ち)

oracle/lmer-behaviour.md と oracle/glmer-behaviour.md の末尾の 1.35.0 の節に書いた。

1. **KR の単位** (項目 5): (a) 標準化した尺度の厳密な逆行列のまま (単位に依らない。R の値は共変量を 1 に近い単位にしたもの)
   — 推奨・採用。(b) pbkrtest のデータの単位での閾値を模倣 (R の値になるが単位に依り、R の失敗も出る)。
2. **θ の残りで平らな基準** (項目 6): (a) 勾配が丸めの水準で、ヘッセ行列が雑音の水準なら収束 (平らな要素は lme4 と同じ
   始点のまま) — 推奨・採用。(b) 推定値が一意でないとしてエラー (Bb2 の SE が始点に依るため)。(c) 平らな要素を 0 に。
   glmer・coxme の最小化 (robust) は対象外 (変わらない)。
3. **AGQ の範囲外の節点** (項目 7): 尤度 0 のまま (1.35.0 fixes の Choice 1 を維持) — 推奨・採用。他は R の −Inf と
   nAGQ 0 の推定値、エラー。

## 3. 互換性の変化

- lmer: 基準が残りの θ の要素で平らな当てはめ (例: 1 つの群にしかない水準の変量傾き、REML) が、エラーでなく当てはめを
  返す。その要素は始点のまま。それ以外の当てはめは同じ (既存の lmer・glmer・emmeans・fuzz の試験はすべて同じ結果。
  最初の版 (相対 1e-8 |f|) は glmer の重み 2^30 と lmer のエラーの文言を変えたので捨てた)。
- kenwardRoger・emmeans・glmer の値は変わらない (TSDoc に単位と範囲外の節点の説明を足しただけ)。

## 4. TSDoc と日本語訳

- `lmer` (平らな要素は始点のまま)、`kenwardRoger` (値は単位に依らない、pbkrtest は依る)、`GlmerOptions.nAGQ` (identity
  リンクの範囲外の節点は尤度 0、R は −Inf で nAGQ 0 の推定値) の 3 か所。docs/ja/api/mixed-models.json (2)・
  estimated-marginal-means.json (1) を訳し直した (stale 0、未訳 0)。
- src のコメント: lmer.ts の冒頭 (平らな基準の収束)、mixedMinimiser.ts (FLAT_GRADIENT と判定)、kenwardRoger.ts
  (`informationInverse` は試験用)。

## 5. 確認

`npx tsc --noEmit -p tsconfig.json` (0)、`npx vitest run` (全体: 下の「全体の試験」)、`npx --yes typedoc@0.28.20 --emit none`
(警告 0)、`node scripts/api-ja-extract.mjs` (未訳 0・stale 0)、`node scripts/option-keys.mjs --dry-run` (変更 0)、
`node scripts/r-index.mjs` (docs/r-functions.md は変わらない)。

全体の試験: 834 ファイル・8896 件通過 (34 件 skip)。その後の TSDoc・訳・試験の型の修正の後、関係する 10 ファイル (fuzz135-emmixed、mixfix135、docExamples、comparisons、unknownOptions など) 829 件通過。

## 6. 残ったもの

1. 830・840 を x × 1e-3 にしたときの R と rStats.js の SE の 5.7e-4 の差 (切り替えなし、R の θ で評価しても同じ)。未解明。
2. `experiments/emmixed135-chatgpt-answer.md` の「Claude の照合」の節には書いていない (もう 1 体のエージェントも項目 1〜4
   を同じ所に追記しうるので衝突を避けた)。統合のときに、本報告の 1 節の 3 行を項目 5〜7 として写すのがよい。
3. `briefs/check-1.35/emmixed-done.ja.md` の NEW-emmixed-3・-4 は「未解明」のまま (過去の報告なので変えていない)。
4. 1.34.1 の報告の NEW-emmixed-3 の「6 件」と今の fixture の 4 件 (本題は 1 件) の食い違いは、fixture が作り直されたため
   と思われるが確かめていない。

## 7. 差異 DB の案 (英日。統合のときに)

- **D1033 に追記** (02-where-r-fails): en "Also emmeans of lmer fits with a random slope of a covariate near 1000: pbkrtest
  inverts the information of the variance parameters in the units of the data with solve, which stops when its
  reciprocal condition number (the ratio of the extreme eigenvalues, 2e-18 here) is below eps (1.35.0)." / ja 「1000 付近の
  共変量の変量傾きを持つ lmer の当てはめの emmeans でも起きます。pbkrtest はデータの単位の分散パラメータの情報行列を solve で
  逆にし、その reciprocal condition number (両端の固有値の比、ここでは 2e-18) が eps 未満だと止まります (1.35.0)。」
- **新規 (R が不正確、Kenward-Roger)**: en "- **Kenward-Roger in the units of the data** (`kenwardRoger`, emmeans of lmer
  fits): pbkrtest switches from the inverse of the information of the variance parameters to a generalised inverse
  (MASS's ginv) when its smallest absolute eigenvalue is at most 1e-10, an absolute threshold in the units of the data.
  With a random slope of a covariate near 1e-4 the slope's variance is dropped and the standard errors are a few
  percent lower (4% here); with the covariate in units near 1 R's values are rStats.js's, which do not depend on the
  units (1.35.0)." / ja 「- **データの単位での Kenward-Roger** (`kenwardRoger`、lmer の当てはめの emmeans): pbkrtest は、
  分散パラメータの情報行列の固有値の絶対値の最小が 1e-10 以下のとき、逆行列から一般化逆行列 (MASS の ginv) に切り替えます。
  閾値はデータの単位での絶対値です。1e-4 付近の共変量の変量傾きでは傾きの分散が落ち、標準誤差が数 % (ここでは 4%) 小さく
  なります。共変量を 1 に近い単位にした R の値は rStats.js の値で、rStats.js の値は単位に依りません (1.35.0)。」
- **新規 (R が不正確、glmer)**: en "- **glmer with the identity link of the binomial and nAGQ > 1**: where a node of the
  quadrature has a probability outside [0, 1], R's `logLik()` is −Inf and its estimates are those of nAGQ = 0, without a
  warning. rStats.js gives such nodes likelihood 0 (the integrand is 0 there) and returns the optimum of that criterion,
  with a finite log-likelihood (1.35.0)." / ja 「- **二項分布の identity リンクで nAGQ > 1 の glmer**: 求積の節点の確率が
  [0, 1] の外になると、R の `logLik()` は −Inf になり、推定値は警告なしに nAGQ = 0 のものになります。rStats.js はその節点の
  尤度を 0 (被積分関数がそこで 0) とし、その基準の最適点と有限の対数尤度を返します (1.35.0)。」 (BUG-metafor-1 の
  fixes の項目と統合してよい)
- **D0542 に追記なし**。**D0550 に追記** (任意): en "Where the criterion is flat in some elements of θ (a random slope
  of a level in one group only), lmerTest's finite differences give a negative eigenvalue (−1.2e-4) that the exact
  Hessian does not (1.35.0)." / ja 「θ の一部の要素で基準が平らなとき (1 つの群にしかない水準の変量傾き)、lmerTest の
  数値微分は負の固有値 (−1.2e-4) を出しますが、厳密なヘッセ行列は出しません (1.35.0)。」
- R への報告 (pbkrtest、lme4) の候補: pbkrtest の単位に依る切り替え、lme4 の AGQ の −Inf と第 1 段階のままの推定値。
  送るかどうかはユーザー。

## 8. CHANGELOG の案 (英語)

- lmer: a fit whose criterion does not depend on some elements of θ at the estimate (a random slope of a level that
  occurs in one group only, once the intercept's element is 0) is returned with those elements at the start, as
  lme4's, instead of the error "the minimisation of the criterion over theta did not converge" (NEW-emmixed-4).
- Documented (no change of values): kenwardRoger's values do not depend on the units of the data, pbkrtest's do
  (its switch to a generalised inverse below 1e-10; NEW-emmixed-3); glmer with the identity link of the binomial and
  nAGQ > 1: R's logLik is −Inf where a node leaves [0, 1] and its estimates are nAGQ = 0's.

README・ROADMAP: 変更の案なし (新しい関数・オプションはない)。

## 9. コミット

- `9f8b105c` experiments: mixfix (NEW-emmixed-3, NEW-emmixed-4, AGQ nodes outside [0, 1]) checked against R; oracle mixfix135
- `863c164e` lmer: converge where the criterion is flat in the remaining elements of theta (NEW-emmixed-4); KR units and AGQ -Inf explained (tests, KNOWN, Choices, TSDoc)
- (この報告) briefs: mixfix report
