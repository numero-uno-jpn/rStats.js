# 1.35.0 emmeans と混合モデル (lme4・lmerTest・emmeans) の報告

土台: dev/check-1.35 の 8038340c (作業開始時に `git log --oneline -3` で確認)。src・differences・test/helpers・
oracle/fuzz135.R・他の分野のファイルには触れていない。git は読み取りだけ。

## 作ったファイル

- `experiments/fuzz135-emmixed.R` (種 `set.seed(135006)`) と出力 `experiments/fuzz135-emmixed.json` (2.0 MB、985 件)
- 写し `oracle/_fuzz135-emmixed.R` (実験と同一)
- `test/fuzz135-emmixed.test.ts` (CALLS 18 個、KNOWN は理由 36 種を関数ごとに展開。`FUZZ_DUMP` のとき、食い違う各件が
  どの KNOWN に当たったかも `<dir>/fuzz135-emmixed-known.json` に書く)
- 設計した入力の実験 2 本: `experiments/check135-emmixed-probe1.R` / `.json` (proportional の重み、Scheffé の階数、
  lmer の局所解)、`experiments/check135-emmixed-probe2.R` / `.json` (proportional の重みの切り分け)。どちらも最初の実行の
  データを R のスクリプトに書き込んだもの (書き出しに使った ts は一時ディレクトリで、repo には置いていない)
- 記録 `experiments/check135-emmixed-log.md`

`FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts` は通る (100 秒。食い違う件で lmer・glmer・glm を
当てはめ直して条件を判定するため遅い)。`npx tsc --noEmit -p tsconfig.json` で自分のファイルのエラーは 0 (他の分野の
`test/fuzz135-descdist.test.ts` にエラーが 1 つある)。

## 件数と実行時間

R 4.6.2 (x86_64、`rstats-oracle-amd64:4.6.2`)、lme4 2.0.6、lmerTest 3.2.1、emmeans 2.0.4、pbkrtest 0.5.5、Matrix 1.7.6。
本体 8 分 31 秒 (エミュレーションの x86_64 で遅い: emmeans 1 件 0.3〜0.5 秒、Kenward-Roger つきで約 1 秒、glmer 0.65 秒、
profile の confint は 1 件 20〜90 秒なので 5 件だけ)。probe は各 10 秒程度。

| R の関数 (fn) | 件数 | R がエラー | 食い違い (すべて既知) |
| --- | --- | --- | --- |
| emmeans.lm (specs・by・at・weights 5 種、summary の infer・level・adjust 8 種・type) | 100 | 0 | 13 |
| contrast.lm (method 11 種・adjust 11 種・ref・pairs の reverse) | 100 | 4 | 43 |
| emmeans.glm (binomial 0/1 と cbind・poisson・Gamma、link、regrid、type) | 60 | 0 | 22 |
| contrast.glm | 60 | 1 | 41 |
| joint_tests (lm と glm、by) | 50 | 2 | 9 |
| regrid (transform 6 種、pairs) | 40 | 1 | 14 |
| emtrends (max.degree・delta.var・weights、lm と glm) | 50 | 0 | 25 |
| lmer (REML/ML、切片・傾き・`||`・入れ子 `S/N`・交差・`(1 + B \| S)`) の固定効果・SE・theta・VarCorr・尤度・ranef・fitted | 110 | 0 | 16 |
| summary.lmerModLmerTest (Satterthwaite / lme4) | 60 | 0 | 11 |
| anova.lmerModLmerTest (type I・II・III) | 60 | 0 | 9 |
| anova.merMod (入れ子の 2 モデル、refit) | 35 | 0 | 5 |
| confint.merMod (Wald 30、profile 5、level) | 35 | 0 | 11 |
| predict.merMod (newdata・re.form・allow.new.levels・se.fit) | 50 | 13 | 4 |
| emmeans.lmer (lmer.df 3 種・weights) | 45 | 2 | 6 |
| contrast.lmer | 35 | 0 | 13 |
| joint_tests.lmer | 20 | 1 | 5 |
| glmer (binomial logit/probit/cloglog・poisson、nAGQ 0/1/5/9) | 60 | 2 | 41 |
| emmeans.glmer (link/response、pairwise・trt.vs.ctrl) | 15 | 1 | 14 |
| 計 | 985 | 27 | 302 |

データ: 群の数 2〜20、群の大きさ 1〜15 (不均衡)、変量効果の SD 0 (特異)・0.001・0.3〜3、因子のセルの欠け (A × B の
1 セルを 10〜15% で削除)、共変量 x の尺度 (正規・0..4 の同点・1e4 倍・1e-4 倍・1000 + N(0, 1))。

**lme4 の最適化について**: D0542 (lmer) と D0555 (glmer) のとおり lme4 の既定の停止規則では最適点の手前で止まり、ほぼ全件が
1e-6 を超えて食い違うので、R の当てはめは lme4 の既定の最適化法 (nloptwrap) のまま停止規則だけ厳しくした
(`optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5)`)。それでも残る
最適化の差は、R の側で各後続関数に当てはめの基準値 (REML 基準か ML の逸脱度) と theta を記録し、試験で rStats.js の基準と
比べて仕分けた (基準が低い → D0542/D0545/D0181、同じで theta が境界 → D0542、同じで theta が 1e-7〜1e-5 ずれ → D0542)。
厳しい停止規則で出る "convergence code -4 from nloptwrap: NLOPT_ROUNDOFF_LIMITED" など lme4 の収束の警告は比べない
(D0542・D0556)。

## 食い違いの仕分け (985 件中 302 件)

### 1. 差異 DB に既にある (153 件)

| 差異 | 件数 | 代表例 |
| --- | --- | --- |
| D0848 (拡張) 単一平均 (`~ 1`) の対比: R は "(nothing)" 行や poly のエラー、rStats.js は 0 行 | 30 | contrast.lm#107 |
| D0542・D0545・D0181 rStats.js の基準が lme4 より低い | 20 | lmer#471 |
| D0542 基準は同じで theta が境界 (0 対 1e-9〜1e-5) か 1e-7〜1e-5 ずれ | 21 | summary#598 |
| D0555 glmer: rStats.js の -2 logLik が同じか低い、SE は R の差分ヘッセ行列 (x の尺度が違うと最大 5 倍) | 41 | glmer#929 (前の実行) |
| D0557 + D0555 nAGQ > 1 の logLik | 11 | glmer#916 |
| D0836 dunnettx (R の近似) | 12 | contrast.lm#106 |
| D0672 lmer の profile の端 (R のスプライン、最大 9e-4 相対) | 4 | confint#756 |
| D0550 lmerTest の Satterthwaite の df (6 桁目) | 3 | summary#574 |
| D0560 lme4 の PIRLS の失敗 ("Downdated VtV is not positive definite") | 3 | emmeans.glmer#978 |
| D0839 推定可能性の判定が R はデータの単位 (x が 1e4・1e-4 の尺度) | 3 | emmeans.lm#54 |
| D0104 glm の分離 | 3 | emmeans.glm#227 |
| D0565 入れ子・交差の predict の se.fit | 1 | predict#770 |
| D0087・D0471 glm の半減ステップ | 1 | emmeans.glm#232 |

許容 (5): R の mvt 調整は Monte Carlo なので、R が mvt で調整した件の p 値と区間は 2e-3 (相対、1 未満は絶対) で比べる
(既存の emmeans123 の試験と同じ扱い)。joint_tests は R が F を小数 3 桁、df2 を 2 桁に丸め、Chisq を丸めた F × df1 から
出すので F 5e-4・df2 5e-3・Chisq 3e-3 (df1 は最大 6) で比べる (D0842)。

既存項目への補足 (DB の本文を直す材料):

- **D0848**: 入れ子だけでなく、`specs = ~ 1` (平均が 1 つ) の pairwise・revpairwise・trt.vs.ctrl・consec・mean_chg でも
  R は "(nothing)" の NA 行を出す。poly は R がエラー ("'degree' must be at least 1")、lmer の eff は
  "system is exactly singular" で失敗。rStats.js は 0 行。
- **D0542**: 停止規則を厳しくしても (xtol_abs 1e-12 など)、lme4 の theta は最適点から 1e-7〜1e-5 相対ずれて止まり、
  境界の最適点 (theta = 0) には 1e-9〜1e-5 で止まる。
- **D0555**: glmer の SE の差は、x が 1e4 倍・1e-4 倍のとき 1.3% を大きく超える (glmer#929 で 4.5 倍、#974 で 3.6 倍、
  前の実行)。

### 2. 新しい差異の案 (R が不正確・失敗する、18 件)

**NEW-emmixed-1** (r-fails、6 件): mvt 調整 (指定、または consec・mean_chg の既定) の族に推定できない行か SE 0 の行が
あると、R は族全体の p 値と区間を NA にし、警告 "'mvt' adjustment not available due to missing values" (SE 0 では
mvtnorm の "diag(V) had non-positive or NA entries") を出す。rStats.js は推定できる行で調整する。
- en: `| emmeans' adjust = "mvt" (given, or the default of consec and mean_chg) in a family with a non-estimable row or a row of standard error 0 | NA p-values and intervals for the whole family, with the warning "'mvt' adjustment not available due to missing values" (mvtnorm's "diag(V) had non-positive or NA entries" for a standard error 0) | the adjustment over the estimable rows |`
- ja: `| 推定できない行か標準誤差 0 の行を含む族への emmeans の adjust = "mvt" (指定、または consec・mean_chg の既定) | 族全体の p 値と区間が NA。警告 "'mvt' adjustment not available due to missing values" (標準誤差 0 では mvtnorm の "diag(V) had non-positive or NA entries") | 推定できる行で調整する |`
- 根拠: emmeans.lm#1・#92、contrast.lm#156・#186・#191、contrast.glm#278。

**NEW-emmixed-2** (r-inaccurate または r-fails、1 件 + probe 1): 推定できない行のある族の Scheffé 調整で、R は全行の階数を
使う ("rank (varies)")。probe 1 (6 セル平均の 15 の差、1 セルが推定不能): R の臨界値は全行 4.68368 = sqrt(5 F(0.95; 5, 6))、
推定できる差の階数は 4 (rStats.js の 4.2585)。別の件では R が失敗する ("NA/NaN/Inf in foreign function call",
contrast.lm#137)。
- en: `| emmeans' Scheffe adjustment of a family with non-estimable rows | the rank of all the rows ("with rank (varies)"; 15 differences of 6 cell means, one not estimable: critical value sqrt(5 F(0.95; 5, 6)) = 4.684 where the estimable differences have rank 4), or the error "NA/NaN/Inf in foreign function call" | the rank of the estimable rows |`
- ja: `| 推定できない行のある族への emmeans の Scheffé 調整 | 全行の階数 ("with rank (varies)"。6 セル平均の 15 の差で 1 セルが推定不能のとき、臨界値 sqrt(5 F(0.95; 5, 6)) = 4.684。推定できる差の階数は 4)、またはエラー "NA/NaN/Inf in foreign function call" | 推定できる行の階数 |`
- 証拠: experiments/check135-emmixed-probe1.json (scheffe)。

**NEW-emmixed-3** (未解明、6 件): 1e-4 尺度の x の変量傾き (`(0 + x | S)`、theta ≈ 1e4) の emmeans で、Kenward-Roger の
SE と df が rStats.js と最大 4% 違う (基準は 1e-8 で一致、theta の差 1e-6 以下)。pbkrtest が単位のまま計算するためと推測
(D0181・D0182 と同類) だが確かめていない。emmeans.lmer#818・#829・#830 ほか。

**NEW-emmixed-4** (未解明、1 件): `lmer(y ~ B + (1 + B | S))` で B の第 2 水準が 1 群にしかないとき、rStats.js は失敗
("the minimisation of the criterion over theta did not converge")、lme4 は theta (0, 0, 1) と lmerTest の固有値の警告を
返す。基準が傾きの方向に平らなので一意の推定がない。D0979 (定義のない結果はエラー) か D1000 (未対応) として載せるかの判断が
要る。summary#595。

**NEW-emmixed-6** (未解明、1 件 + probe 2): weights = "proportional" で、平均の因子と交互作用する共変量 x に `at` で 2 値を
与えたとき (y ~ A + B + A:x) だけ、R の平均は各水準自身の度数で平均したもの ("cells" と同じ 11.95130)。x を平均値・1 値に
したとき、交互作用のないモデルでは R も周辺度数 (rStats.js と同じ)。help は "proportional to the marginal frequencies"。
2 回の probe で理由は決まらない。emmeans.lm#25。

**NEW-emmixed-7** (r-fails、1 件): pbkrtest の Kenward-Roger が失敗 ("system is computationally singular"、forceSymmetric
から)。lme4 が収束していない当てはめ (max|grad| 0.52、x が 1e-4 尺度)。rStats.js は検定を返す。joint_tests.lmer#902。

**NEW-emmixed-8** (r-fails、2 件): y ~ A * B で空のセルがあるとき、R の joint_tests が失敗 ("numbers of columns of
arguments do not match")。rStats.js は空の表 (BUG-emmixed-16 も参照)。joint_tests#320・#341。

(**NEW-emmixed-5**、前の実行だけ: glmer binomial cloglog の 1 件で、lme4 の Laplace 逸脱度 147.7345228 が rStats.js の
147.7345244 より 1.1e-8 相対低い。固定効果は 2.5e-5 ずれ。probit では rStats.js の方が低い。最終の実行に該当がなく試験に
項目はない。未解明。)

### 3. rStats.js の誤り (131 件。src は直していない)

| 番号 | 件数 | 内容 |
| --- | --- | --- |
| BUG-emmixed-1 | 37 | `emmeans`・`refGrid`・`jointTests` の `regrid` オプションを受け付けて無視する |
| BUG-emmixed-2 | 23 | `emtrends` の `maxDegree > 1` で次数 `degree` を平均してしまう |
| BUG-emmixed-3 | 15 | "contrasts are still on the <link> scale" の注記が type = "response" のときだけで、順序も違う |
| BUG-emmixed-4 | 12 | 調整の注記: 族の大きさが群で違うと R は "varying numbers"、行が 1 に縮むと "for 1 tests"、単一の対比の scheffe で rStats.js だけ "rank 1" |
| BUG-emmixed-5 | 7 | 平均化の注記: `at` で複数値の共変量を R は "averaged over ... x" に含め、`at` で 1 水準にした因子は含めない |
| BUG-emmixed-6 | 12 | x ≈ 1000 (1000 + N(0, 1)) で lmer が失敗 |
| BUG-emmixed-7 | 2 | 単一平均の `del.eff` が平均そのものを返す |
| BUG-emmixed-8 | 9 | 推定できない行のある格子の `regrid` で全行の SE が NaN |
| BUG-emmixed-9 | 5 | `y ~ A + B + A:x` の `jointTests` で A:x の df1 が 1 少ない |
| BUG-emmixed-10 | 1 | 応答尺度の検定の `null` 列を、逆変換した帰無値が 0 (sqrt リンク) でも出す |
| BUG-emmixed-11 | 2 | `regrid(transform = "log" など)` の後 type = "response" で R は列名 `response`、rStats.js は prob/rate |
| BUG-emmixed-12 | 1 | weights = "flat" で平均しないセルにデータがないと NaN |
| BUG-emmixed-13 | 1 | 階数落ちの lmer (空セルの A * B) の emmeans が推定できないセルに値を出す |
| BUG-emmixed-14 | (前の実行) | 分離した glmer で、例外か -5e151 の係数と NaN の SE を警告なしで返す |
| BUG-emmixed-15 | 1 | lmer `(x || S)` が境界の非最小点で止まる |
| BUG-emmixed-16 | 3 | 空セルのあるモデルの `jointTests` が非推定部分のある項を落とす (D0843 の "(confounded)" 行と別に) |

各項目の最小の再現・違い・推定される原因・直し方の案:

- **BUG-emmixed-1** (`regrid` オプションの無視): `emmeans(glm("cbind(sc, fc) ~ A + B", d, { family: { family: "binomial", link: "probit" } }), "A", { weights: "flat", regrid: "response" })`
  が probit 尺度の `emmean` を返す。R の `emmeans(fit, "A", weights = "flat", regrid = "response")` は列 prob で
  0.6875, 0.55982, 0.34398 (参照格子を先に逆変換してから平均するので `regrid(emmeans(...))` の 0.55997 とも違う、
  emmeans.glm#240 の前の実行)。原因: `RefGridOptions.regrid` は option-keys の表にあるが、`src/models/emmGrid.ts` の
  buildGrid も `emmeans()` も読まない (`emtrends` は分割代入で捨てている)。案: buildGrid の最後で
  `regrid(grid, { transform })` を適用してから平均する。
- **BUG-emmixed-2** (`emtrends` の次数): `emtrends(glm("cnt ~ A * x", d, { family: { family: "poisson" } }), "A", { var: "x", maxDegree: 3 })`
  が 3 行 (次数で平均、R の linear 0.0592 を 3 で割った 0.0197)。R は A × degree の 9 行。原因: emmeans.ts 1681 行で
  `emmeans(out, specs, ...)` に "degree" を加えていない。案: maxDegree > 1 のとき specs に "degree" を足す (R の行の順は
  A が速く degree が遅い)。
- **BUG-emmixed-3** (still on 注記): Gamma 逆リンクの `contrast(emmeans(fit, "A"), "pairwise")` の summary (type 既定) で
  R は "Note: contrasts are still on the inverse scale. ..." を出し、rStats.js は出さない。type = "response" でも R は
  "Results are averaged over ..." の後、rStats.js は前。原因: emmeans.ts 918 行の `type === "response"` 条件と push の順。
  案: 条件を外し、平均化の注記の後に置く (R は log・logit 以外のリンクの対比で常に出す)。
- **BUG-emmixed-4** (調整の注記): `emmeans(lm("y ~ A * B * C", d), "~ A | B")` で B の群ごとに推定できる行が 2・1・1 個の
  とき、R は "P value adjustment: holm method for varying numbers of tests"、rStats.js は "for 1 tests"。eff の 2 水準
  (階数 1) で R は "sidak method for 1 tests"、rStats.js は無し。p 値と区間は一致。案: 族の大きさを群ごとに集め、違えば
  "varying numbers of tests/estimates" (Tukey は "varying family sizes")、行数 > 1 なら大きさ 1 でも注記を出し、
  単一の対比の scheffe は出さない。
- **BUG-emmixed-5** (平均化の注記): `emmeans(lm("y ~ A * x", d), "~ A", { at: { x: [2, 3] } })` で R は
  "Results are averaged over the levels of: x"、rStats.js は無し。`at: { B: ["b1"] }` で R は B を挙げず rStats.js は挙げる。
  案: avgdOver を grid の変数 (at で 2 値以上の共変量を含む) から作り、1 水準の変数を除く。
- **BUG-emmixed-6** (x ≈ 1000 で lmer 失敗): 前の実行の case 492:
  `lmer("y ~ x + (1 | S)", { y: [5.968, 3.958, 4.241, 4.729, 5.299, 6.144, 3.191, 3.724], x: [999.737, 998.444, 1000.358, 999.518, 999.02, 1000.424, 998.902, 999.581], S: ["s01","s01","s01","s01","s01","s01","s02","s02"] })`
  が "the minimisation of the criterion over theta did not converge"。R の theta 1.0889098、REML 基準 19.19234。x − 1000
  にすると rStats.js も theta 1.0889096 で当てはまる。推定: 固定効果の列が切片とほぼ共線 (条件数 1e6 級) のため、
  theta の最小化での収束判定 (勾配か R_X の分解) が満たされない。案: X の列を中心化・尺度化した座標で最小化し、係数を戻す
  (D0181 の Z 側と同じ発想)。最終の実行で 12 件 (lmer・summary・anova・confint・predict・contrast.lmer)。
- **BUG-emmixed-7** (del.eff): `contrast(emmeans(lm("y ~ A + x", d), "~ 1"), "del.eff")` の estimate が平均 10.395 (R は NA)。
  原因: emmeans.ts 427 行で k = 1 のとき対角が 1。案: k = 1 なら係数を NaN (R の k/(k − 1) × eff)。
- **BUG-emmixed-8** (regrid の NA): 推定できない行が 1 つある `regrid(emmeans(glm(...), "~ A | B", { weights: "cells" }))`
  で rStats.js は全行の SE・区間・検定が NaN、R はその行だけ NA。推定: regrid の D に推定できない行の muEta(NaN) = NaN が
  入り、scaledCovariance の尺度の計算で全体に広がる。案: 推定できない行の D を 0 にする。
- **BUG-emmixed-9** (jointTests の A:x): `jointTests(lm("y ~ A + B + A:x", d))` で A:x の df1 が R は A の水準数 (4)、
  rStats.js は 3。x の主効果がないので項 A:x は全傾きを含む。R の F 6.492 対 rStats.js 3.715 (前の実行の case 345)。
  案: 項の検定を「その項の列が張る空間のうち、より低次の項に含まれない部分」で作る (x の主効果がなければ傾き全体)。
- **BUG-emmixed-10** (`null` 列): poisson sqrt リンクの emmeans、type = "response"・検定ありで rStats.js は列 `null` (値 0) を
  加える。R は逆変換した帰無値が 0 でないときだけ出す (log 1、inverse Inf、probit 0.5 では出す)。案: emmeans.ts 1105 行の
  条件を「options.null 指定か、逆変換した帰無値に 0 でないものがある」にする。
- **BUG-emmixed-11** (regrid の列名): `regrid(emmeans(glm(... binomial ...), ...), { transform: "cloglog" })` の summary
  (type = "response") で R の列名は `response`、rStats.js は `prob`。案: transform が response・identity 以外なら逆変換の
  名前を "response" にする。
- **BUG-emmixed-12** (flat): `emmeans(glm("yg ~ A + B", d, Gamma identity), "~ A | B", { weights: "flat" })` で、データの
  ないセル a3 b2 (加法モデルで推定可能) が rStats.js で NaN、R は 5.5072。原因: emmeans.ts 233 行で平均する組み合わせが
  1 つでもセル度数 0 なら重み 0 → 0/0。案: 重みがすべて 0 の対象は equal にする。
- **BUG-emmixed-13** (lmer の推定可能性): `y ~ A * B + (1 | S)` で 1 セルが空 (交互作用の列が落ちる) の
  `emmeans(fit, "~ A * B")` で、rStats.js は空のセルに 5.65 (SE 0.558、df 33.6) を出し、R は NA (前の実行 emmeans.lmer#859、
  最終は contrast.lmer#860)。lm では推定可能性を判定しているので、lmer の格子で非推定の判定 (nullBasis) が作られていない
  と推測。案: lmer の固定効果の X から lm と同じ零空間の基底を作る。
- **BUG-emmixed-14** (分離した glmer、前の実行だけ): binomial probit で A の 1 水準がすべて 0 のとき、rStats.js は係数
  −4.9e151 と SE NaN を警告なしで返す (case 957)、または "the minimisation of the deviance did not converge" で失敗
  (case 961・993)。lme4 は有限の係数 (−14.9) と巨大な SE (2.9e31)。案: glm の D0104 と同じく分離を検出して警告を出し、
  止めた所の値を返すかエラーの文面で分離を示す。
- **BUG-emmixed-15** (局所解): lmer#567 (前の実行の case 557、同じデータ) `y ~ x + (x || S)` で rStats.js は theta
  (0, 0.11652)、REML 基準 119.92711。lme4 は (1.0317, 0.3003) で 119.83301。probe 1: lme4 自身が rStats.js の点で
  119.92711 と評価する (maxeval = 1 の当てはめ)。D0543 は項 3 つ以上の場合の注意だが、ここは同じ群の項 2 つ。推定:
  境界の点 (切片の項を外したモデル) から始めた後、境界から離れる方向を試していない。案: 境界の解で、外した項の theta を
  正にする方向の勾配 (片側微分) が負なら内部へ戻して最小化し直す。
- **BUG-emmixed-16** (jointTests と空セル): `jointTests(lm("y ~ A * B * C", d))` で空セルがあると rStats.js は 0 行
  (R は A・A:B・A:C・A:B:C を note "e" つきで検定し、"(confounded)" 行を加える)。"(confounded)" 行は D0843 で未対応だが、
  項ごとの検定まで落とすのは別。案: 各項の対比のうち推定可能な部分空間で検定し、note "e" を付ける。

### 4. 試験の写し方の誤り (直した)

`input.family` が null の lm の件を glm として当てはめていた、anova の 2 つの当てはめに別々のデータを渡していた (D0553)、
ML の REMLcrit (R は記録しない)、`(x || S)` の 2 項目の群名 (lme4 の "S.1")、`contrast(reverse = TRUE)` は R では無視
されるので `pairs(reverse = TRUE)` に変更、joint_tests の note の詰め物 ("   e")、lmerTest の当てはめ時の Hessian の警告
(rStats.js は lmerSummary の warnings)。詳細は記録の 2 節。

## 試行錯誤

`experiments/check135-emmixed-log.md` に時系列で書いた (最初の 2160 件は 45 分かかる見込みで中止、profile の confint が
1 件 20〜90 秒、件数を 3 回減らした、`devFunOnly` は r-experiment-check に止められ maxeval = 1 の当てはめで代用、など)。

## 注意 (作業環境)

- 一時ファイルは最初 `$CLAUDE_JOB_DIR/tmp` の直下に置き、そこには他のセッションのファイルが既にあった。上書きした可能性が
  あるのは `tmp/h/`・`tmp/run1.err`・`tmp/run2.err`・`tmp/show.cjs`・`tmp/one.test.ts` (削除)・`tmp/vt.log`・`tmp/timing/`
  (いずれも作業用の一時ファイルの名前)。途中から `$CLAUDE_JOB_DIR/tmp/emmixed/` に移した。
- R の実行のうち 2 回 (最初の 2160 件と 12 分の回) は他の分野の実行と重なった。
