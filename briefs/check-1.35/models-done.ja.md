# 1.35.0 models (lm と glm) の報告

土台: dev/check-1.35 の 8038340c (作業開始時に確認)。src・differences・test/helpers・oracle/fuzz135.R には触れていない。

## 作ったファイル

- `experiments/fuzz135-models.R` (種 `set.seed(135002)`) と出力 `experiments/fuzz135-models.json` (3.6 MB)
- 写し `oracle/_fuzz135-models.R` (実験と同一)
- `test/fuzz135-models.test.ts` (CALLS 13 個、KNOWN 46 個。`FUZZ_DUMP` のとき、食い違う各件がどの KNOWN に当たったかも
  `<dir>/fuzz135-models-known.json` に書く)
- 設計した入力の実験 2 本: `experiments/check135-models-probe1.R` / `.json` (confint の限界の検算)、
  `experiments/check135-models-probe2.R` / `.json` (predict の失敗、小さな応答の早すぎる収束、原因不明の 4 件の再出発)。
  どちらも入力 (データと rStats.js の値) を R のスクリプトに書き込んだもの (生成に使った tsx は一時ディレクトリで、repo には置いていない)
- 記録 `experiments/check135-models-log.md`

`FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-models.test.ts` は通る (2.5 秒)。`npx tsc --noEmit -p tsconfig.json`
はエラー 0。

## 件数と実行時間

R 4.6.2 (x86_64、`rstats-oracle-amd64:4.6.2`)、パッケージは stats と jsonlite だけ。本体 78 秒、probe 1・2 は各 10 秒程度。

| R の関数 (fn) | 件数 | うち R がエラー |
| --- | --- | --- |
| lm (summary の係数表・sigma・R²・F・df・rank) | 300 | 1 |
| confint.lm | 100 | 2 |
| predict.lm (newdata・se.fit・interval・level) | 150 | 4 |
| anova.lm (逐次) / anova.lm2 (入れ子の 2 モデル) | 120 / 60 | 1 / 0 |
| influence.lm (hat・rstandard sd.1/predictive・rstudent・Cook・dffits・covratio・dfbetas・残差・当てはめ値) | 120 | 0 |
| glm (係数表・分散 (与えた値も)・逸脱度 2 つ・AIC・df 2 つ・iter・converged・boundary) | 500 | 58 |
| residuals.glm (4 種・fitted・線形予測子) | 150 | 20 |
| influence.glm (hat・rstandard deviance/pearson・rstudent・Cook・dffits・covratio) | 150 | 10 |
| predict.glm (link/response、newdata あり/なし、se.fit) | 150 | 32 |
| confint.glm (level、test = LRT/Rao) | 120 | 38 |
| anova.glm (test = Chisq/LRT/Rao/F/Cp) / anova.glm2 | 150 / 80 | 22 / 15 |
| 計 | 2150 | 203 |

glm の族: binomial 322 (0/1・割合 + weights・cbind)、poisson 219、Gamma 213、quasi 126 (variance constant/mu/mu^2/mu^3)、
inverse.gaussian 119、quasibinomial 111、quasipoisson 102、gaussian 88。各族の link を 60% で指定。式は 15 種 (交互作用、
poly、I()、ほぼ共線の x3、丸めの範囲で共線の x4、0 +、log(z)、offset()、g:x1)、対比 (treatment/sum/helmert) を lm の 3 分の 1、
重み (0 を含むことあり)、offset 引数、epsilon、maxit、分離 10%。

## 食い違いの仕分け (2150 件中 231 件)

lm の側はほぼ R と一致した (食い違い 20 件、うち 11 件が rStats.js の誤り)。glm の食い違いの大半は既知の差異。

### 1. 差異 DB に既にある (136 件)

| 差異 | 件数 | 代表例 |
| --- | --- | --- |
| D0104 分離 (反復が止まった所の係数) | glm 9、residuals 7、influence 7、confint 7、anova.glm2 1 | glm#974 (binomial、係数 1e-5 相対) |
| D0087 逸脱度が増えるステップの半減 (経路が違う) | glm 8、residuals 2、influence 2、predict 4、anova 1 | glm#851 (poisson、iter 5 対 R 9) |
| D0088・D0090・D0103 R がリンクを eps で切る | glm 3 (+ D0090 単独 1)、residuals 1、influence 1、predict 3 | influence#1516 (quasi log、exp(-65) を R は 2.2e-16) |
| D0513 未収束の警告 | anova.glm 17、anova.glm2 12 | anova.glm#1984 |
| D0892 残差自由度 1 | influence.lm 5、influence.glm 7 | influence.lm#828 |
| D0893 てこ比 1 の行 | influence.glm 4 | influence.glm#1513 (rstudent NaN 対 R -Inf) |
| D0975 厳密な当てはめの丸め残差 | lm 1、glm 3 (df 0 の Gamma/inverse.gaussian の AIC)、influence.lm 1 (下の拡張) | lm#183 |
| D0514 confint のスプライン / 収束させてからの profile | confint 13 (うち未収束 9) | confint#1854 |
| D0515 影響の尺度・predict に警告なし | influence.glm 4、predict 1 | influence.glm#1563 |
| D0471 inverse.gaussian の負の平均 (R は失敗) | glm 1、residuals 1、influence 1 | glm#1029 (R "NA/NaN/Inf in 'x'") |
| D0121 ほぼ共線 (1e8 付近の列) | influence 1、confint 4 | influence#1594 (3 回目の反復が 3e-8 相対違い、rStats.js の逸脱度が小さい) |
| D0976 df 0 の区間の "NaNs produced" | confint.lm 2 | |
| D0101 重み 0 の gaussian の AIC (R Inf) | glm 1 | glm#943 |

既存項目への補足 (DB の本文を直す材料):

- **D0514**: 「最大で標準誤差の 4.5e-4」は小さすぎる。probe 1 で R の限界の尤度比統計量はカットオフ 1.95996 に対し 1.2325
  (confint#1854、quasipoisson、df 2: 標準誤差 0.26 の差)、cauchit で 1.70・1.83・9.75 (#1862)、2.571〜2.579 対 2.57583
  (#1898)。rStats.js の限界はいずれもカットオフ通り。
- **D0975**: 全体の当てはめは厳密でなくても、1 行を除くと残りが厳密に当てはまる場合 (influence.lm#776、g * h で 2 行のセルの
  片方を除く) も同じ: sigma(i) が rStats.js では厳密に 0 (rstudent・dffits・dfbetas ±Inf、covratio 0)、R は丸め残差
  (NaN や -9.5e7)。
- **D0104**: rStats.js の警告「the linear predictor was still changing at convergence」は分離のほか、応答が 1e-8 付近で R の
  規則が 1 回で止める当てはめ (下の NEW-models-1) でも出る (log・inverse リンクの gaussian、Gamma、inverse.gaussian で 30 件
  ほど)。警告そのものは正しい (実際に最大に届いていない) が、文面の「分離」は当たらない。

### 2. 新しい差異の案 (R が不正確・失敗する、22 件)

**NEW-models-1** (r-inaccurate、rStats.js も同じ値): 応答が 1e-8 付近の glm は 1 回の反復で止まる。

- en: | `glm` of a response near 1e-8 (gaussian with the log or inverse link, Gamma, inverse.gaussian; `y ~ g` with
  y about 5e-8) | its rule \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon holds after the first iteration, as the deviance is
  about 1e-15: iter 1, `converged`, a slope of 0.435 where the maximum likelihood fit has 0.282 (−0.063 against 0.184 in
  another case) | the same values with the log and inverse links (rStats.js follows R's rule; see the report); with the
  identity link the response is fitted divided by a power of 2: iter 2, the same coefficients |
- ja: | 応答が 1e-8 付近の `glm` (log・inverse リンクの gaussian、Gamma、inverse.gaussian。y が約 5e-8 の `y ~ g`) | 規則
  \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon が、逸脱度が約 1e-15 のため 1 回目の反復の後で成り立つ。iter 1 で `converged`、
  傾き 0.435 (最尤は 0.282。別の例で −0.063 対 0.184) | log・inverse リンクでは同じ値 (rStats.js も R の規則に従う。報告を参照)。
  identity リンクでは応答を 2 のべきで割って当てはめるので iter 2、係数は同じ |
- 根拠: probe 2 B (case 1099、1221: 応答に 2^27 を掛けると 5 回・10 回反復して最尤に着き、切片から 27 log 2 を引くと epsilon
  1e-14 で当てはめた値に一致)。fuzz の glm#1023・1105・1201・1205・1290 は iter だけが違う (identity)。
- 試験では「NEW-models-1」で既知にした。**rStats.js が R の止まり方を写していること自体は R の誤りの模倣**なので、直し方の案を
  下の BUG-models-6 に書いた。

**NEW-models-2** (r-fails): x1 が 1e8 付近 (1e8 + 雑音) で切片のある glm の `predict(se.fit = TRUE)` が失敗する。

- en: | `predict(glm(...), se.fit = TRUE)` with a column near 1e8 (1e8 + noise) and an intercept, every family, with or
  without `newdata` | error "singular matrix 'a' in solve" (without `se.fit` it predicts; `predict.lm` of the same columns
  does not fail) | the predictions and standard errors; on the column shifted by −1e8 R's standard errors agree with them
  to about 1e-8 |
- ja: | 1e8 付近の列 (1e8 + 雑音) と切片がある `predict(glm(...), se.fit = TRUE)` (どの族でも、`newdata` の有無によらず) |
  エラー "singular matrix 'a' in solve" (`se.fit` なしなら予測する。同じ列の `predict.lm` は失敗しない) | 予測と標準誤差。
  列を −1e8 ずらした当てはめでの R の標準誤差と約 1e-8 で一致 |
- 根拠: fuzz の predict.glm 10 件すべて (#1652 ほか)、probe 2 A。2 件 (x1 + I(x1^2)、x1 + x2 + x4) は R でもずらすと rank が
  変わる (元の列で rank 2・3、ずらすと 3・4)。rStats.js は元の列での R の rank と同じ。

**NEW-models-3** (r-fails): R の glm の `confint` が失敗する。

- en: | `confint(glm(...))` with no or one residual degree of freedom of an estimated dispersion (quasi, quasipoisson,
  Gamma), or whose profile refits have no valid start (Gamma and inverse.gaussian with their default links) | error
  "missing value where TRUE/FALSE needed", or "no valid set of coefficients has been found: please supply starting values" |
  the limits; NaN where the profile is not defined |
- ja: | 推定する分散の残差自由度が 0 か 1 の `confint(glm(...))` (quasi、quasipoisson、Gamma)、または profile の再当てはめに
  有効な初期値がないもの (既定リンクの Gamma と inverse.gaussian) | エラー "missing value where TRUE/FALSE needed"、または
  "no valid set of coefficients has been found: please supply starting values" | 限界を返す。profile が定まらない所は NaN |
- 根拠: confint#1808・1843・1910 (前者)、#1904・1918 (後者)。rStats.js の値の正しさは確かめていない (2 回の上限のため)。

**NEW-models-6** (未解明): confint で R が NA、rStats.js が限界を返す (logit・cauchit、#1868・1893)。probe 1 で rStats.js の
限界における R の尤度比統計量は 12〜30 (カットオフ 1.96・2.58) だが、R の glm.fit は |eta| > 30 でリンクを切るので
(D0088・D0090)、両者が一致する下限 (#1893) でも −8.2 になる。R では確かめられない。差異 DB の本文は書かない。

### 3. rStats.js の誤り (src は直していない、72 件)

**BUG-models-1** glmAnova (1 つの当てはめ) が式の項でなくモデル行列の列ごとに逐次表を作る。

- 再現: `glmAnova(glm("y ~ g + x", { y: [1,3,2,5,4,6,8,7,9,6], g: ["a","b","c","a","b","c","a","b","c","a"], x: [1,...,10] }, { family: "poisson" }))`
  → rowNames `NULL, x1, x2, x3` (Df 1, 1, 1)。R の `anova(glm(y ~ g + x, poisson))` は `NULL, g, x` (Df 2, 1)。
- fuzz: anova.glm で 3 水準以上の因子・poly()・因子との交互作用を含む 47 件が行数から違う。1 列の項だけの式でも行名が
  `x1, x2, ...` (R は項のラベル)。行名は比較から外した。
- 原因: src/models/glmAnova.ts の 1 つの当てはめの分岐が `nTerms = 列数 - 切片` で列を 1 本ずつ足す (行名 `x${k}`)。
  GlmFormulaResult の `assign` と `termLabels` を使っていない。
- 直し方: 式からの当てはめなら `assign` で列を項にまとめ、項ごとに再当てはめ (Df = その項の列のうち aliased でない数)、行名は
  `termLabels`。行列の入口では今のまま。

**BUG-models-2** 大きい方のモデルの残差自由度が 0 の `anova(fit0, fit1)` (lm)。

- 再現: `anova(lm("y ~ x1", d), lm("y ~ x1 + g", d))`、d = { y: [0.517, -0.723, 1.087, 2.452, 2.082],
  x1: [17500000, 6900000.000000001, 157100000, -32100000, 54600000.00000001], g: ["a","c","d","b","d"] } →
  2 行目 [0, 8.4e-63, 3, 6.448, F 0, NaN] と警告 "ANOVA F-tests on an essentially perfect fit are unreliable"。
  R は RSS 0、F NaN、Pr NaN、警告なし (anova.lm2#727)。
- 原因: src/models/anovaSequential.ts の comparisonTable で scale = rss / rdf が 8.4e-63 / 0 = Infinity になり F = 0。
- 直し方: `rdf[big] === 0` なら F (と p) を NaN にし、完全当てはめの警告も出さない (R に合わせる)。

**BUG-models-3** 重み付き lm の `predict(interval = "prediction")` に R の警告がない。

- 再現: `predict(lm("y ~ x", { y: [1,2,4,3,6], x: [1,2,3,4,5] }, { weights: [1,2,1,2,1] }), { x: [6] }, { interval: "prediction" })`
  → warnings なし。R は "Assuming constant prediction variance even though model fit is weighted\n" (末尾の改行も R の文面)。
  ?predict.lm に「重み付きで newdata があるとき既定は一定の予測分散を仮定し、警告する」とある。区間の値は R と一致
  (predict.lm の 10 件)。
- 直し方: 当てはめに weights があり、newdata を与えて interval = "prediction" のとき、この警告を足す。

**BUG-models-4** glmConfint が profile の再当てはめの失敗で例外を投げる (D0470 は NaN の限界を約束)。

- 再現 (confint#1801): `glmConfint(glm("y ~ x1 + x3", d, { family: "binomial", link: "cloglog", maxit: 50 }))`、
  d = y [0,0,1,0,1,1,1,1,1,1]、x1 = [-5.73e-9, -5.56e-9, -1.154e-8, -4.11e-9, 1.125e-8, 1.662e-8, -3.02e-9, -4.6e-10, 1.037e-8, 5.19e-9]、
  x3 = [-0.00100000573, 0.00099999444, -1.154e-8, -4.11e-9, 0.00100001125, 0.00100001662, -0.00100000302, 0.00099999954, 1.037e-8, 0.00100000519]
  → "no valid set of coefficients has been found: please supply starting values"。R は限界 (zl −1.99 など) を返す。
- fuzz: 7 件 (#1800 quasi identity、#1801・1886・1900・1907 cloglog、#1875 inverse.gaussian log、#1911 poisson sqrt)。うち 3 件は
  "exact singularity in qrCoef"。
- 推定原因: 再当てはめ (glm.ts の irls) が最初の反復で無効な η になると投げ、glmConfint がそれを捕まえていない。qrCoef の方は
  CONVERGED の epsilon 1e-300 から QR の許容が min(1e-7, 1e-303) になり、ほぼ共線な列を外さないため (推定)。
- 直し方: profile の各点の再当てはめの例外を捕まえて、その側の限界を NaN にする (D0470 どおり)。できれば初期値を直前の
  profile 点の係数にする。QR の許容は元の当てはめのもの (min(1e-7, epsilon / 1000)) を保つ。

**BUG-models-5** glmConfint が、profile がカットオフに届き R の限界が正しい所で NaN を返す。

- 再現 (confint#1882): `glmConfint(glm("y ~ log(z) + x2", { y: [1,1,0,0,1,1,1,1,1,0], x2: [1.843,-0.904,-1.231,0.937,1.057,1.543,0.485,0.596,0.025,0.79], z: [1.292,2.548,4.68,0.738,0.271,0.337,3.73,3.886,2.029,0.851] }, { family: "binomial", link: "probit", maxit: 50 }))`
  → upper[0] NaN。R は 1.3374 で、probe 1 でそこでの尤度比統計量は 1.96001 (カットオフ 1.95996)。
- fuzz: 6 件 (#1852 inverse.gaussian、#1866 poisson + offset、#1882、#1862 cauchit の上限 2 つ、#1840 Rao (未検算)、#1825 df 0 の
  cloglog: こちらは R の限界が誤り (統計量 −22〜28) で rStats.js の NaN は妥当かもしれない)。
- 推定原因: 再当てはめが「係数が止まるまで、最大 100 回」の規則で収束しないと NaN にする (D0470)。ほぼ共線な x1 + x3 や
  ブラケットを 2 倍ずつ広げた先の点で起きている可能性。未確認。
- 直し方の案: 収束しない点でも逸脱度が R の規則 (相対 1e-8 程度) で落ち着いていれば使う、またはブラケットの外側の失敗だけなら
  内側で根を探す。

**BUG-models-6** (案) glm が R の不正確な収束規則を写している (NEW-models-1)。

- 応答が 1e-8 付近で log・inverse リンクのとき、rStats.js も 1 回の反復で止まり R と同じ (最尤から遠い) 係数を返す。
  identity リンクだけは応答を 2 のべきでスケールして当てはめている。
- 直し方の案: すべての族で応答の尺度に依らない判定にする (例えば逸脱度を応答のスケールで割った値で判定するか、
  scaledView を他のリンクにも広げる)。その場合 iter と係数が R と違うので差異 DB に r-inaccurate として載せる。

**BUG-models-7** glmAnova の再当てはめが初期値で失敗して例外。

- 再現 (anova.glm#1949): `glmAnova(glm("y ~ poly(x1, 2) + x2", { y: [0.14,0.661,5.542,0.068,2.681,0.271], x1: [100000000.995,99999999.645,100000000.483,99999998.231,100000000.181,99999999.702], x2: [-2.304,-1.481,-0.969,-1.67,-0.203,1.135] }, { family: "Gamma", epsilon: 1e-6, maxit: 50 }), { test: "Chisq" })`
  → "no valid set of coefficients has been found: please supply starting values"。R は表を返す (Deviance 10.817、0.786)。
- 推定原因: glmAnova.ts の rowOf が `start: undefined` で再当てはめ、Gamma の inverse リンクで最初の WLS の η が負になる。R の
  anova.glm の再当てはめがどの初期値を使うかは確かめていない (ソースは読めないので、公開の出力から調べるなら別の実験が要る)。
- 直し方の案: 失敗したら当てはめの fitted values を mustart にして再試行する。

### 4. 試験の写し方の誤り (試験を直した)

- confint.glm を限界そのもので比べていた (86 件): D0514 に従い、推定値から標準誤差単位の zl・zu を 1e-3 で比べ、lower・upper は
  比較から外した。
- anova.glm の行名 (BUG-models-1 で常に違う) を比較から外した。
- rStats.js 独自の警告 (D0104) を glm・anova の警告の比較から外した (度数 45 件が警告だけの違い)。

### 5. 許容 (1 件)

- anova.glm#2007 (Gamma inverse、x1 + x3 で x3 aliased、重みあり) の F と p だけが 7e-6 相対違う (逸脱度は一致)。逸脱度の
  規則で止めた当てはめの Pearson の分散と考えられるが未確認。この 1 件だけを理由つきで既知にした (全体の許容は緩めていない)。

## 試験の KNOWN の番号の置き換え先

- NEW-models-1、NEW-models-2、NEW-models-3、NEW-models-6 (未解明): 上の案を D 番号にするときに置き換える。
- BUG-models-1〜5、7: 直すときに既知から外れる (stale で落ちる) ので、そのとき KNOWN を消す。
