# 1.35.0 survival (生存時間解析) の報告

土台は dev/check-1.35 の 8038340c (作業開始時に確認)。src・differences・test/helpers・oracle/fuzz135.R は変更していない。
試行錯誤の記録は `experiments/check135-survival-log.md`。

## 作ったファイル

- `experiments/fuzz135-survival.R` (種 `set.seed(135003)`) とその出力 `experiments/fuzz135-survival.json` (4.9 MB)
- `oracle/_fuzz135-survival.R` (実験の写し、同一)
- `experiments/check135-survival-probe1.R` (with id の表の列名)
- `experiments/check135-survival-probe2.R` / `.json` (収束しない Cox の反復の道筋)
- `experiments/check135-survival-probe3.R` / `.json` (survreg の応答の単位、定数の共変量、計数過程の警告)
- `experiments/check135-survival-log.md`、`test/fuzz135-survival.test.ts`、この報告

## 件数と実行環境

- x86_64 R 4.6.2 (2026-10-29)、survival 3.8.12、`rstats-oracle-amd64:4.6.2`、`--network none`。実験 1 回 約 80 秒。
- 1910 件: survfit 380 (うち (start, stop] 80)、survdiff 200、coxph 480 (うち計数過程 60、offset 20)、cox.zph 150、
  survfit.coxph 150、survreg 250、predict.survreg 150、residuals.survreg 150。
- R がエラーの件: survfit 2、survdiff 13、coxph 73、cox.zph 59、survreg 系 20 (rStats.js もエラーで一致するものを含む)。
- 食い違い (既知として理由つき) 353 件、一致 1557 件。関数ごとの一致: survfit 337/380、survdiff 184/200、
  coxph 376/480、cox.zph 135/150、survfit.coxph 130/150、survreg 160/250、predict 116/150、residuals 119/150。
- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-survival.test.ts` は通る。`npx tsc --noEmit -p tsconfig.json`
  で自分のファイルにエラーなし (他の分野の test/fuzz135-models.test.ts にはエラーがある)。
- 範囲外 (rStats.js にないので呼んでいない): coxph の predict・residuals・concordance、Cox への survfit の
  ctype/stype と層、survdiff の層、survreg の cluster()。tt()・frailty() は 1.26.0 の fixture に任せた。

## 食い違いの仕分け

### 4. 試験の写し方の誤り (直した)

- R の summary は曲線が 1 本 (~ 1、または水準が 1 つの群) なら strata がなく、conf.type = "none" なら lower/upper が
  ない (rStats.js は NaN): 試験で空にそろえた。
- 中央値の信頼限界を表の列の位置で記録していた (conf.type = "none" で列がずれる) → 名前で記録するよう実験を直した
  (乱数列は不変)。with id の表は n.max の代わりに n.id (probe 1) → 名前で記録。
- `summary(coxph)$waldtest` の統計量は R が小数 2 桁に丸める (170 件): 試験で rStats.js の値を丸めて比べ、丸めない
  `fit$wald.test` は `wald` として別に比べる。
- `survregPredict` は se.fit なしだと配列そのものを返す: 試験を直した。

### 1. 差異 DB に既にある (理由に D 番号)

| D | 件数 | 内容 |
|---|---|---|
| D0485 | coxph 29+4、cox.zph 14、survfit.coxph 14 | 収束しない fit (R の "Ran out of iterations" / "may be infinite")。probe 2 で、R と rStats.js の反復は最初の 8〜18 回は 1e-16〜1e-12 で一致し、係数が発散して情報行列が特異に近づくところで分かれる (R 自身も iter.max 20 と 40 で最大 4 倍違う)。単一クラスターも D0485 |
| D0621 | coxph 28 | ties = "exact" は未対応 (エラー) |
| D0978 | coxph 1 | 係数がすべて別名: R は Wald 検定を省き、rStats.js は 0 |
| D0274 | coxph 5 | x1 * 1000 と無限大の係数が並ぶと R の Wald 検定が x1 を落とす (分散の対角が 1e12 以上離れる) |
| D0381 | coxph 8 | 対数尤度が 0 のまま (他に誰もリスクにいない事象だけ): R は反復切れ、rStats.js は収束 (係数 NaN) |
| D0625, D0624 | cox.zph 1 | x1 * 1000 と 1e5 付近の時間の identity 変換で R の dgesv が特異と判定 |
| D0382 | survdiff 1 | 特異な分散で R が停止 |
| D0628 | survfit 12 | 整数でない重みと stype 2 (頑健分散) は未対応 (エラー) |
| D0630 | survfit 2 | 最初の時刻より前の数値の rmean で R が停止 |
| D0653 | survreg 系 25 | 事象がないと rStats.js は "initial iteration failed" で止まる |
| D0987, D0657 | survreg 系 95 | 最大値のない尤度 (事象 1 件、事象のない因子の水準、事象 1 件の層): それぞれの反復が止まった所の値 |

### 2. 新しい差異 (R の誤り・失敗・違い) の案

差異 DB には書いていない。試験の理由は仮番号。

- **NEW-survival-1** (unsupported、survfit 29 件): with id の要約表。
  - en: `- **`survfit` with `id`:** R's summary table has `n.id` (the number of subjects) in place of `n.max`; rStats.js's table keeps `n.max` (the largest number at risk) and has no `n.id`.`
  - ja: `- **`id` つきの `survfit`:** R の要約表は `n.max` の代わりに `n.id` (対象者の数) を持ちます。rStats.js の表は `n.max` (リスク集合の最大の大きさ) のままで、`n.id` はありません。`
  - 根拠: probe 1、fuzz の 29 件 (n.id 以外の列と行はすべて一致)。
- **NEW-survival-2** (design-choice、survdiff 15 件): 分散行列がすべて 0 のとき。D0382 の文に足すのがよい。
  - en: `| `survdiff(Surv(c(5, 7), c(0, 1)) ~ c("a", "b"))` and other data whose variance matrix is 0 (the only event with no one else at risk) | chisq 0 and p 1 | chisq 0 on 0 df and p NaN (no information on the groups, as for a singular variance) |`
  - ja: `| `survdiff(Surv(c(5, 7), c(0, 1)) ~ c("a", "b"))` など、分散行列が 0 になるデータ (ほかに誰もリスクにいない事象だけ) | chisq 0、p 1 | chisq 0、自由度 0、p NaN (群について情報がない。特異な分散と同じ) |`
  - 根拠: fuzz の survdiff#384 ほか (R の値 obs (0, 1)、exp (0, 1)、var 0、chisq 0、pvalue 1)。分類は R の失敗ではなく
    値の定義の違い (design-choice)。
- **NEW-survival-3** (r-bug の疑い、coxph 14 件): 収束しない fit で情報のない列の係数。
  - en: `| `coxph(Surv(t, s) ~ x1 + x2)` with x2 constant (or without information in the risk sets) when the fit runs out of iterations (x1 ordering the events) | x2's coefficient 0, counted in the degrees of freedom of the likelihood ratio, score and Wald tests (2 instead of 1); when the fit converges R gives NA and does not count it | NaN and not counted, converged or not |`
  - ja: `| x2 が定数 (またはリスク集合の中で情報がない) の `coxph(Surv(t, s) ~ x1 + x2)` で、fit が反復切れになるとき (x1 が事象を順に並べる) | x2 の係数を 0 とし、尤度比・スコア・Wald 検定の自由度に数える (1 でなく 2)。fit が収束すれば NA で、数えない | 収束してもしなくても NaN で、数えない |`
  - 根拠: probe 3 (b) (同じ x2 定数で、x1 が混ざると R は NA・df 1、x1 が事象を並べると 0・df 2)、fuzz の coxph#715 ほか。
- **NEW-survival-4** (r-inaccurate、survfit.coxph 1 件): 累積ハザードが 1e290 付近の標準誤差。
  - en: `| `survfit(coxph(Surv(t, s) ~ x1), newdata)` with x1 in units of 0.001 and a profile 600 times outside the data (cumulative hazards 1.5e290 to 4e291) | the standard error Inf (its variance beyond the doubles) | finite (4.4e292 at a cumulative hazard of 1.5e290) |`
  - ja: `| x1 が 0.001 の単位で、データの 600 倍外のプロファイルへの `survfit(coxph(Surv(t, s) ~ x1), newdata)` (累積ハザード 1.5e290〜4e291) | 標準誤差が Inf (分散が double の範囲を超える) | 有限 (累積ハザード 1.5e290 で 4.4e292) |`
  - 根拠: fuzz の survfit.coxph#1303 のみ (設計した実験はしていない。rStats.js の値が正しいかは未確認)。
- **NEW-survival-5** (design-choice、survreg 3 件): 分散 0 の行の z。
  - en: `- **`survreg`'s table, a row whose variance is 0** (the log scale of a saturated fit, as many parameters as events): R gives z -Inf or Inf and p 0; rStats.js gives NaN for both (z = estimate / 0 is not a test).`
  - ja: `- **`survreg` の表で分散が 0 の行** (飽和した fit の対数尺度。母数が事象の数と同じ): R は z を -Inf か Inf、p を 0 とします。rStats.js はどちらも NaN です (推定値 / 0 は検定になりません)。`
  - 根拠: fuzz の survreg#1379・#1430・#1448・#1607 (se はどちらも 0 で一致、src/models/survreg.ts の z は分散 0 で NaN と意図して書かれている)。
- **NEW-survival-6** (r-fails、試験の既知には入れていない: BUG-survival-3 と同じ件に重なる): R の survreg が大きな応答で係数を落とす。
  - en: `| `survreg(Surv(t * k, s) ~ x, dist = "gaussian")` (and `"logistic"`) with the response in units of k = 1e5 or more | x's coefficient NA without a warning (at 1e6 the intercept too); right up to 3e4 | (see BUG-survival-3: rStats.js fails from 2e4) |`
  - ja: `| 応答の単位が k = 1e5 以上の `survreg(Surv(t * k, s) ~ x, dist = "gaussian")` (`"logistic"` も) | 警告なしに x の係数が NA (1e6 では切片も)。3e4 までは正しい | (BUG-survival-3 を参照: rStats.js は 2e4 から失敗) |`
  - 根拠: probe 3 (a)。D0764 は rStats.js が 2^30 を超える応答を 2 の冪で割ると書くが、R が失敗するのはずっと手前。

### 3. rStats.js の誤り (src は直していない。試験では BUG 番号で既知)

- **BUG-survival-1** (coxph 12 件): 式の `offset()` を黙って無視する。
  - 再現: `coxph("Surv(t, s) ~ x1 + offset(o)", { t: [5, 3, 8, 1, 9, 4, 6, 2], s: [1, 1, 0, 1, 0, 1, 1, 1], x1: [0.1, 1, -0.3, 1.2, 0, 0.5, -1, 2], o: [0, 1, 0, 1, 0, 1, 0, 0] })`
    の係数が `offset` なしと同じ 1.79838 (src で確認)。fuzz の coxph#1046 では `x2 + offset(x2)` の x2 の係数が R とちょうど 1 違う
    (-0.8089 と R -1.8089)。
  - 原因: src/models/coxph.ts の `coxphFormula` が `survFrame` の `f.design.offset` を `fitCoxph` に渡していない
    (`CoxphOptions` に offset がない)。D0621 は offset を未対応とし、D0834 は offset のない fit で `offset()` をエラーにすると書くが、
    coxph は黙って通す。
  - 直し方: offset を線形予測子に足す (評価・スコア・情報・残差の eta に加える) か、少なくとも D0834 のようにエラーにする。
- **BUG-survival-2** (survfit.coxph 5 件): `conf.type = "log-log"` の限界が曲線 1 の所 (最初の事象より前) で NaN、R は 1。
  - 再現: `const fit = coxph("Surv(t, s) ~ x", { t: [1, 2, 3, 4, 5, 6, 7, 8], s: [0, 1, 1, 0, 1, 1, 0, 1], x: [0.5, -0.2, 1.1, 0.3, -0.7, 0.9, 0.1, -0.4] }); survfitCoxph(fit, { confType: "log-log" })`
    の時刻 1 の lower/upper が NaN (log と plain は 1)。fuzz の survfit.coxph#1233 では R の lower/upper が 1。
  - 原因: src/models/survfitCoxph.ts の `limits` が `if (s === 1) return [NaN, NaN]`。survfit の log-log は
    `S === 1` で `seS === 0 ? S : NaN` としていて R と一致する。
  - 直し方: s = 1 で se = 0 なら [1, 1] を返す (survfit と同じ扱い)。
- **BUG-survival-3** (survreg 15、predict 9、residuals 7 件): gaussian・logistic で応答が 2e4 程度より大きいと係数が NaN
  (別名扱い)、1e-4 程度より小さいと反復が早く止まる。
  - 再現 (src で確認): `survreg("Surv(t, s) ~ x", { t: [1.2, 2.3, 2.9, 4.1, 5.5, 5.9, 7.4, 8.8].map((v) => v * k), s: [1, 1, 1, 1, 1, 1, 1, 1], x: [0, 1, 0, 1, 0, 1, 0, 1] }, { dist: "gaussian" })`
    は k = 1e-5〜1e4 で係数/k (4.25, 1.025)・尺度/k 2.389 (R と同じ) だが、k = 2e4 で x が NaN、3e4 で両方 NaN、k = 1e-6 で尺度/k が 4.887。
    R (probe 3) は 1e-6〜3e4 で正しい (1e5 から R も落とす: NEW-survival-6)。
  - 原因 (推定): `cholFactor` の許容が最大の対角要素 (対数尺度の情報、約 2n) に対する相対値 1e-10 で、係数の情報
    (約 n/σ²) が σ が 1e5 程度で下回り、列が落ちる。小さい応答では収束判定 (対数尤度が大きな正の値) で早く止まるらしい。
    D0764 の応答のスケーリングは 2^±30 を超えたときだけ。
  - 直し方: 位置尺度型の分布では応答 (と時間の区間) を常にその大きさの 2 の冪で割って当てはめ、正確に戻す (D0764 の仕組みを
    閾値なしに)。または情報行列の対数尺度の行と列を尺度に合わせて正規化してから分解する。
- **BUG-survival-4** (coxph 3 件): 計数過程のデータで無限大の係数の検査をしない。R は
  `"Loglik converged before variable  4 ; beta may be infinite. "` と警告し、rStats.js は何も言わない。
  - 再現: fuzz の coxph#981 (`Surv(start, t, s) ~ x1 + x2 + f`、ties breslow) と #987。
  - 原因: src/models/coxph.ts の警告の分岐 `} else if (start === undefined) {` (1355 行付近) で計数過程を除いている。
  - 直し方: 計数過程でも同じ検査をし、R の文言 ("beta may be infinite") で警告する。
- **BUG-survival-5** (survreg 1 件): 別名の列 (定数の x2) があり、反復が何回か要る fit (3 観測) で、1 回で止まり、
  対数尤度が切片だけのモデルより下がる。
  - 再現 (src で確認): `survreg("Surv(t, s) ~ x2", { t: [24.414, 4.455, 19.004], s: [1, 0, 1], x2: [1, 1, 1] }, { dist: "loglogistic" })`
    は係数 (2.787, NaN)、loglik (-4.978, -8.366)、iter 1。R は (3.0699, NA)、loglik (-4.978, -4.978)。weibull では loglik -389。
    8 観測の同じ形は正しい。
  - 原因 (推定): 列が落ちたヘッセ行列からの最初の一歩を、対数尤度が下がっても受け入れて収束と判定している (fitCore の
    `stalled` か初回の `stepAt` の扱い)。
  - 直し方: 落ちた列を除いた部分系で解き、対数尤度が開始点より下がる一歩は半減させる。

### 5. 許容

- 設けていない (全体の許容 1e-6 のまま、フィールドごとの許容もなし)。waldtest の丸めは写し方の対応 (4)。

## 差異 DB の古い記述 (気づいた点)

- D0621: coxph の計数過程 (`Surv(start, stop, event)`) を未対応とするが、今は対応しており、fuzz の 60 件は (警告の
  BUG-survival-4 と収束しない fit を除いて) R と一致する。
- D0485: 「共変量を行列で受け取る (formula はない)」とするが、今は式があり `cluster()` も使える。
- D0628: survfit の整数でない重みを一律に拒むとするが、今は stype 2 (頑健分散) のときだけエラーで、ほかは R と一致する。
- D0764: 応答の 2 の冪のスケーリングが 2^±30 からなので、gaussian・logistic は 2e4 程度ですでに失敗する (BUG-survival-3)。
