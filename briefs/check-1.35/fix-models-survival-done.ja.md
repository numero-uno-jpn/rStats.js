# 1.35.0 models・survival の誤りの修正の報告

土台: dev/check-1.35 の 8038340c (作業開始時に `git log --oneline -3` で確認)。git は読み取りだけ。差異 DB・test/helpers・
oracle・他の分野のファイルには触れていない。R・GPL のソースは読んでいない (公開関数の出力とヘルプだけ)。試行錯誤の記録は
`experiments/check135-fix-log.md` (時系列、外れた試みも)。

## 誤りごとの結果

### BUG-models-1 (glmAnova が列ごとの表) — 直した

- `src/models/glmAnova.ts`: 式からの当てはめ (GlmFormulaResult の `assign`・`termLabels`) では項を順に、その項の列をまとめて
  足す。行名は項のラベル (`NULL, g, x`)。行列からの当てはめは従来どおり列ごと (`x1, x2, ...`)。
- 照合: fuzz の anova.glm 47 件が行数・行名ごと R と一致 (試験の行名の skip も外した)。回帰試験 `y ~ g + x` (poisson) が R の
  表と 1e-8 で一致。
- **互換性**: 式からの当てはめの `rowNames` と行数が変わる (項ごと)。結果のフィールドの形は同じ。

### BUG-models-2 (anova(lm, lm) で大きい方の残差自由度 0) — 直した

- `src/models/anovaSequential.ts` の comparisonTable: 尺度を与えるモデルの残差自由度が 0 なら F・p は NaN、完全当てはめの警告も
  出さない。R と一致 (回帰試験、fuzz の anova.lm2#727)。RSS は rStats.js 8.4e-63・R 0 (丸め残差、許容内。触っていない)。

### BUG-models-3 (重み付き lm の予測区間の警告) — 直した

- `src/models/lm.ts` の predict: 当てはめに重みがあり `interval: "prediction"` のとき R の警告
  "Assuming constant prediction variance even though model fit is weighted\n" (末尾の改行も R の文面) を足す。順序は R と同じ
  (rank 不足の警告の後)。fuzz の 10 件と回帰試験が一致。

### BUG-models-4・5 (glmConfint の再当てはめの失敗と NaN) — 直した (一部は未解明で残る)

- 原因 (一時的な印字で確認、削除済み): (a) 制約付きの当てはめが当てはめの線形予測子 (etastart) からの最初の一歩で無効になり
  "no valid set of coefficients" を投げていた、(b) epsilon 1e-300 から QR の許容が 1e-303 になり、ほぼ共線な列で
  "exact singularity in qrCoef"、(c) 係数が 100 回で落ち着かない当てはめ (x1 + x3 のほぼ共線な完全な当てはめ自体、係数が 1e-6
  で動き続ける cloglog の制約付きの当てはめ、profile の遠い点の probit) を未収束として NaN にしていた。
- 直し方 (`src/models/glmConfint.ts`、`src/models/glm.ts` に irls・refit の `qrTol` を追加):
  - 再当てはめの QR の許容は当てはめ自身のもの min(1e-7, epsilon / 1000)。
  - 係数の規則で収束しなければ、逸脱度の規則 (R の規則、epsilon 1e-10、200 回) で反復し直す (逸脱度は推定値で停留するので
    1e-10 程度の相対精度。尤度比はそれで十分。Rao の score は 1e-5 程度)。
  - 再当てはめが失敗したら、同じ profile の直前の当てはめの係数から、次に当てはめの他の係数から始め直す。それでも失敗したら NaN
    (D0470 どおり。例外は投げない)。
  - 括弧づけの点で失敗したら、内側の最後の点へ向けて半分ずつ戻す (quasi identity mu^2 で 4 標準誤差先に有効な当てはめがなく、
    カットオフは 3.5 先、#1800)。
- R との照合: fuzz の confint.glm で例外は 0 件。probe 3 (`experiments/check135-fix-probe3.R`/`.json`、R の glm.fit を epsilon
  1e-14 で回した尤度比統計量): rStats.js の限界は 1801・1852・1866・1882・1886 (下限)・1907 (切片)・1862 (6 つ中 5)・1911 で |z| =
  カットオフ (4 桁)。R のスプラインは 1886 (2.15、2.21 対 1.96)、1907 (0.42)、1862 (2.571) でずれる (D0514)。回帰試験 (報告の
  #1801・#1882 の再現) は標準誤差単位で R の限界と 1e-3 以内。
- **残ったもの** (試験では「D0470 (unresolved)」で既知): R が限界を返し rStats.js が NaN の 4 件 (#1800 と #1840 は test = "Rao"、
  #1852 x1 + x3、#1907 cloglog)。probe 3 では R 自身の再当てはめもそこで失敗して確かめられない。#1862 の 1 つの下限は両方とも
  z -9.75 (cauchit、未解明)。#1884 は R が "NA/NaN/Inf in 'x'" で失敗し rStats.js が返す (D0471)。実験は 2 回 (probe 3 とその
  直し) で切り上げた。

### BUG-models-6 (応答が 1e-8 付近の glm の収束規則) — 直した (2026-12-03 のユーザーの決定による追加)

- `src/models/glm.ts` の irls: R の規則 |dev − dev_old| / (|dev| + 0.1) < epsilon (と逸脱度の増える一歩を半減する規則) の定数 0.1 を
  逸脱度の単位で取る。分散 mu^p の逸脱度は応答の 2 − p 乗 (binomial は応答の単位なし) と事前の重みの単位を持つので、その単位
  (最大の応答と最大の重みの 2 のべき) が 2^-20 未満なら 0.1 × その単位。応答と重みを 2 のべきで割って当てはめたときと同じ規則に
  なり、係数・逸脱度・AIC・分散などはすべて元の尺度のまま (戻す必要がない)。単位が 2^-20 以上なら 0.1 (R どおり、普通のデータの
  止まる所は R と同じ)。リンクごとに係数を戻す必要のある「全族で応答を尺度で割る」方法は取らなかった (log は切片がずれ、inverse は
  2^k 倍、べきリンクはまた別になるため)。identity の gaussian は従来どおり scaledView の当てはめで、影響なし。
- 照合: 既存の glm の試験 (R の fixture: glm・glmformula・glmAnova・glmConfint・issue・review・degenerate・scaleInvariance) は
  すべて通る。fuzz では 11 件が R と違う (gaussian log 5 件、応答 1e8 付近の inverse.gaussian 3 件、それに基づく residuals・
  predict・anova 各 1 件): rStats.js は最尤、R は 1 回で止まる。回帰試験 (#1099 のデータ) で、R 自身に応答 × 2^27 を epsilon 1e-14
  で当てはめさせた最尤 (切片 − 27 log 2) と係数が 1e-7 で一致 (傾き 0.28104。R の 1 回の値は 0.43497)。maxit 3 の件は R が 1 回で
  「収束」した所で rStats.js は収束しないまま 3 回で止まる (警告 "algorithm did not converge")。
- fuzz の試験の NEW-models-1 は「rStats.js は最尤、R は 1 回で止まる」に書き換えた (glm と residuals.glm・predict.glm・anova.glm。
  判定は試験の中で逸脱度の単位を src と同じに計算)。

### BUG-models-7 (glmAnova の再当てはめが初期値で失敗) — 直した

- 報告の #1949 は BUG-models-1 の修正で解消 (poly() の 1 列目だけの再当てはめがなくなる)。それでも小さいモデルの最初の一歩が
  無効になる場合 (同じ列を行列の当てはめで 1 列ずつ足すとき) のために、`rowOf` は失敗したら切片だけの当てはめの切片 (他の係数 0)
  から始め直す (有効な点から無効な一歩は半減される)。最初は当てはめの線形予測子 (etastart) からを試したが、それも無効だった。
- 照合: #1949 の表が R と 1e-6 で一致。行列版の残差逸脱度 (poly の 2 列の後・x2 の後) が R の式の表と一致。
- **R との違いが新しく出た**: fuzz の #2004 (poisson identity)・#2051 (inverse.gaussian) は R 自身が "no valid set of coefficients"
  で失敗し、rStats.js は表を返す (以前は rStats.js も投げて一致していた)。回帰試験の行列版も R の anova は同じエラーで失敗する。
  試験では NEW-models-7 (R が失敗) で既知にした。最初の列だけのモデルの逸脱度は R で確かめていない。
- #2064 (残差自由度 0 の Gamma、BUG-models-1 で隠れていた) は R だけが "NaNs produced" と警告する (表は一致)。D0975 で既知に。

### BUG-survival-1 (coxph の式の offset() を無視) — 直した

- `src/models/coxph.ts`: survFrame の `design.offset` を fitCoxph (内部の引数を追加) に渡し、欠損の offset の行は落とし、無限大は
  エラー。並べた offset を部分尤度のすべての線形予測子 (右打ち切りと計数過程の両方の evaluate、両方のスコア残差) と当てはめの
  線形予測子に足す。`src/models/coxZph.ts` の eta も (coxZphData の sortedOffset)。
- 線形予測子: R は offset を含め、中心化しない (X b − 中心 + offset)。事象がないとき R は offset − その (重みなしの) 平均
  (fuzz の 1044・1045・1048)。重み付きの事象なしの場合の平均が重み付きかは確かめていない。
- 照合: fuzz の 12 件で係数・分散・検定・lp が一致。回帰試験 (報告の再現) で係数・分散・対数尤度・スコア検定・lp が 1e-9 で一致。
- **残ったもの**: 頑健なスコア検定 (#1041)。R は初期値でのスコア残差から offset を除いている (除くと rStats.js が R の 4.80340 を
  1e-15 で再現。R の通常のスコア検定は offset を含む)。R の不整合と見て模倣しない。試験では NEW-survival-7 で既知に。
- **互換性**: `survfitCoxph` は offset のある当てはめをエラーにする (曲線には各プロファイルの offset が要る。未実装)。frailty・tt()
  と offset の組み合わせもエラー (以前はどちらも黙って offset を無視していた)。

### BUG-survival-2 (survfitCoxph の log-log の限界が s = 1 で NaN) — 直した

- `src/models/survfitCoxph.ts` の limits: s = 1 かつ se = 0 なら [1, 1] (survfit の log-log と同じ)。回帰試験で R と一致。fuzz の
  既知の 5 件のうち残る 1 件は収束しない当てはめ (D0485、後の項目) だった。

### BUG-survival-3 (survreg の gaussian・logistic の尺度) — 直した

- `src/models/survreg.ts`: gaussian・logistic・t・extreme の応答の広がり (offset を引いた有限値の範囲) が 2^±10 を超えるとき、
  2^e で割って当てはめ、正確に戻す (係数・尺度・標準誤差・分散は 2^e 倍、対数尺度は + e log 2、対数尤度は正確な観測の重み付き数
  × e log 2 を引く、score は 2^-e 倍、lp・offset・y・lower・upper は 2^e 倍、対数尺度の行の z・p は計算し直す、predict 用の尺度
  つきの分散も)。反復を止める規則は元の応答の対数尤度に対して適用する (尺度をそろえた対数尤度は定数だけずれるので、その定数を
  足して |1 − ll_old / ll| を計算)。これで反復の止まる所が R と同じになる。
- 照合: probe 3 のデータ (8 観測、k = 1e-6〜1e6) で係数 / k・尺度 / k が R の正しい範囲 (1e-6〜3e4) で R と末尾の桁まで一致、その
  先も同じ値。fuzz の BUG-survival-3 の 31 件 (survreg 15、predict 9、residuals 7) が一致 (#1396 は lp の打ち消しで最初 1.5e-6
  ずれたが、止まる規則を元の対数尤度にした後は R と 1e-15、iter も 3 で一致)。lung の fixture (範囲 1017) は割らない
  (最初 2^±8 にしたら 2.7e-7 ずれたので 2^±10 に)。
- **残ったもの**: #1438・#1460 は R が応答 1e5 付近で警告なしに係数を NA にする (NEW-survival-6)。rStats.js は係数を残し、
  対数尤度が高い (-48.1836 対 -48.1945、-62.1489 対 -62.1780)。試験では NEW-survival-6 で既知に。

### BUG-survival-4 (計数過程の coxph の無限大の係数の警告) — 直した

- `src/models/coxph.ts`: 計数過程でも検査し、R の文面 "Loglik converged before variable  k ; beta may be infinite. "
  ("coefficient" でなく "beta") で警告する。
- 判定の規則 (2 回の実験で決めた): 右打ち切りと同じ規則 (|u'V|_j > eps かつ > toler.inf |β_j|) にすると fuzz の 3 件は一致するが、
  計数過程の fixture #31 (eps 0.01、1 回で収束) に R にない警告が出た。probe 1 (`experiments/check135-fix-probe1.R`): 同じデータで
  右打ち切りは比 0.113 で toler.inf 0.1 から警告、計数過程は 0.01 から。probe 2 (`-probe2.R`): 共変量を 100・10・1・0.1・0.01 倍に
  して toler.inf を細かい格子で動かすと、計数過程の警告の境目は |u'V|_j / (|β_j| + 1) にすべての単位で一致 (例: 1.04e-4 と
  1.84e-4、境目の格子値 1e-4 と 1.78e-4)、絶対の eps の条件はない。よって計数過程は |u'V|_j > toler.inf (|β_j| + 1) (共変量の
  単位で)。右打ち切りは変えていない。fixture・fuzz・回帰試験 (toler.inf 0.02・0.01・0.001 の 3 通り) が R と一致。

### BUG-survival-5 (別名の列のある survreg が 1 回で止まる) — 直した

- 原因 (印字で確認): 最小二乗の初期値で情報行列が不定のため、score の外積 B から一歩を作るが、別名の列で B が特異で inv(B) が
  投げ、一歩 0 で次の「反復」が同じ対数尤度になり収束と判定していた。
- 直し方 (`src/models/survreg.ts`): (1) 設計行列の X'X の Cholesky の許容で別名の列を当てはめごとに一度求め、B は別名でない母数
  だけで逆にする (別名の列は動かさない。別名がなければ従来どおり)。(2) 当てはめが切片だけの当てはめ (同じモデルの一点) より
  低い対数尤度で終わったら失敗とみなし、切片だけの当てはめから当てはめ直して、収束して高ければ採る (maxit 2 以上、init なしのとき
  だけ。それ以外の当てはめは触らないので R の反復のまま)。途中の版 (別名があるときは初期値を比べて良い方から始める) は fixture
  #88 が 2e-11 ずれ、次の版 (maxit を見ない) は maxit 0・1 の fixture #14・15 を変えたので、今の条件にした。
- 照合: loglogistic は R と一致 (3.0699、対数尤度 -4.978)。**weibull は R 自身が反復切れで -296 に止まる** (回帰試験の R の出力で
  判明)。rStats.js は切片だけの当てはめ (-4.808) を返す: 新しい差異 NEW-survival-8 (R の失敗) の案を下に書いた。

## 変えた src のファイル

- `src/models/glmAnova.ts` (BUG-models-1・7)
- `src/models/anovaSequential.ts` (BUG-models-2)
- `src/models/lm.ts` (BUG-models-3)
- `src/models/glm.ts` (BUG-models-6 の deviationGuard、BUG-models-4 の `qrTol`)
- `src/models/glmConfint.ts` (BUG-models-4・5)
- `src/models/coxph.ts` (BUG-survival-1・4)、`src/models/coxZph.ts` (offset)、`src/models/survfitCoxph.ts` (BUG-survival-2、offset の拒否)
- `src/models/survreg.ts` (BUG-survival-3・5)

## 試験

- 書き換えた試験: `test/fuzz135-models.test.ts` (BUG-models-1〜5・7 の既知を削除、anova.glm の行名の比較を戻した、NEW-models-1 を
  書き換え、NEW-models-7・D0975 (#2064)・D0471 (#1884)・D0470 (unresolved) を追加)、`test/fuzz135-survival.test.ts`
  (BUG-survival-1〜5 の既知を削除、NEW-survival-6 (#1438・#1460)・NEW-survival-7 (#1041) を追加)。
- 新しい回帰試験: `test/fix135-models.test.ts` (9)、`test/fix135-survival.test.ts` (12)。期待値は
  `experiments/check135-fix-oracle.R` の R の出力 `experiments/check135-fix-oracle.json` を読む (fixture にまとめるならこの 2 つを
  移す)。計数過程の警告の試験は `test/fixtures/coxphCounting.json` の #31 のデータ。
- `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-models.test.ts test/fuzz135-survival.test.ts`: 通る。
- 関係する既存の試験 (glm・glmformula・glmAnova・glmConfint・issue*・review*・degenerate134-models*・scaleInvariance・anova・lm・
  cox*・surv*・tobit・degenerate134-survival・issue87): すべて通る。
- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- 全体の `npx vitest run` (1 回): 795 ファイル中 4 つが落ち、ほかは通った (8063 passed、34 skipped)。落ちたのは
  `test/fuzz135-models.test.ts`・`test/fuzz135-survival.test.ts` (環境変数なしでは `test/fixtures/fuzz135.json` を読み、まだ
  models・survival の実験がない: "experiment ... is not in test/fixtures/fuzz135.json"。作り直しは私の作業の外)、
  `test/fuzz135-meta.test.ts` (メタ分析のエージェントの作業中のファイル)、`test/differences.test.ts` ("every entry is reviewed":
  `differences/` に私の作業ではない変更がある (git status で M の entries/02・03・07・25 など)。私は差異 DB に触れていない)。

## 差異 DB に載せるべき事柄 (案、英日。試験の理由の仮番号を D 番号に置き換えるとき)

**NEW-models-1** (r-inaccurate、書き換え): 応答が 1e-8 付近の glm。

- en: | `glm` whose deviance is in tiny units (a response near 1e-8 with gaussian, quasi or poisson, near 1e8 and beyond
  with inverse.gaussian; y about 5e-8 in `y ~ g` with the log link) | its rule \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon holds
  after the first iteration, the deviance being about 1e-15: iter 1, `converged`, a slope of 0.435 where the maximum
  likelihood fit has 0.281 (R's own fit of the response times 2^27 finds it) | the maximum likelihood fit: the 0.1 of the
  rule is taken in the deviance's units (the response to the power 2 − p of the variance mu^p, times the prior weights)
  where these are below 2^-20, the same rule as for the response and weights divided by powers of 2; more iterations
  (with `maxit = 3` such a fit may end unconverged where R's stopped after one) |
- ja: | 逸脱度の単位が非常に小さい `glm` (gaussian・quasi・poisson で応答が 1e-8 付近、inverse.gaussian で 1e8 以上。log リンクの
  `y ~ g` で y が約 5e-8) | 規則 \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon が、逸脱度が約 1e-15 のため 1 回目の反復の後で
  成り立つ。iter 1 で `converged`、傾き 0.435 (最尤は 0.281。応答を 2^27 倍した R 自身の当てはめがそれを与える) | 最尤の当てはめ。
  規則の 0.1 を、逸脱度の単位 (分散 mu^p の応答の 2 − p 乗と事前の重み) が 2^-20 未満のときはその単位で取る (応答と重みを 2 の
  べきで割った当てはめと同じ規則)。反復は増える (`maxit = 3` では R が 1 回で止まる所で収束しないまま終わることがある) |
- 根拠: experiments/check135-models-probe2.R (B)、experiments/check135-fix-oracle.R (m6)、fuzz の 11 件。

**NEW-models-7** (r-fails): anova.glm の再当てはめ。

- en: | `anova(glm(...))` where the refit of a smaller model has no valid first step from the family's start (poisson with the
  identity link, inverse.gaussian; a column near 1e8 added alone with Gamma) | error "no valid set of coefficients has been
  found: please supply starting values" | the table: such a refit starts again from the intercept-only fit (its intercept,
  the other coefficients 0), from which an invalid step is halved back |
- ja: | 小さいモデルの再当てはめで族の初期値からの最初の一歩が無効になる `anova(glm(...))` (identity リンクの poisson、
  inverse.gaussian。Gamma で 1e8 付近の列を単独で足すとき) | エラー "no valid set of coefficients has been found: please supply
  starting values" | 表を返す。その再当てはめを切片だけの当てはめ (切片、他の係数 0) から始め直し、無効な一歩は半減する |
- 根拠: fuzz の anova.glm#2004・#2051、experiments/check135-fix-oracle.R (m7columns)。最初の列だけのモデルの逸脱度は R で
  確かめていない。

**NEW-survival-6** (r-fails、survival の報告の案に rStats.js の側を足す):

- en: | `survreg(Surv(t * k, s) ~ x, dist = "gaussian")` (and `"logistic"`) with the response in units of k = 1e5 or more |
  x's coefficient NA without a warning (at 1e6 the intercept too); right up to 3e4 | the fit: a gaussian, logistic, t or
  extreme-value response whose spread is beyond 2^±10 is fitted divided by a power of 2 and taken back exactly (the
  iterations stopped by R's rule on the response's own log-likelihood) |
- ja: | 応答の単位が k = 1e5 以上の `survreg(Surv(t * k, s) ~ x, dist = "gaussian")` (`"logistic"` も) | 警告なしに x の係数が
  NA (1e6 では切片も)。3e4 までは正しい | 当てはめる。gaussian・logistic・t・extreme の応答の広がりが 2^±10 を超えるときは
  2 のべきで割って当てはめ、正確に戻す (反復は応答自身の対数尤度に対する R の規則で止める) |
- 根拠: experiments/check135-survival-probe3.R (a)、fuzz の survreg#1438・#1460 (rStats.js の対数尤度が高い)。
- 併せて D0764 の本文 (tobit の 2^±30) に「survreg 自身も 1.35.0 から広がり 2^±10 を超えると割る」旨を足すのがよい。

**NEW-survival-7** (r-bug の疑い): coxph の頑健なスコア検定と offset。

- en: | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))`'s robust score test | without the offset in the score
  residuals at the initial coefficients (4.8034 in case 1041; rStats.js without the offset gives 4.803402486300744 against
  R's 4.8034024863007456), while its score test, likelihood ratio test and fit include it | with the offset, as the score
  test (4.7593) |
- ja: | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))` の頑健なスコア検定 | 初期値でのスコア残差に offset を
  含めない (case 1041 で 4.8034。rStats.js で offset を除くと 4.803402486300744、R 4.8034024863007456)。スコア検定・尤度比検定・
  当てはめは offset を含む | スコア検定と同じく offset を含める (4.7593) |
- 根拠: fuzz の coxph#1041 (一時的な切り替えで確かめた、experiments/check135-fix-log.md 5 節)。

**NEW-survival-8** (r-fails): 別名の列のある小さな survreg。

- en: | `survreg(Surv(t, s) ~ x2, dist = "weibull")` with x2 constant on 3 observations (t 24.414, 4.455, 19.004; s 1, 0, 1) |
  "Ran out of iterations and did not converge" at a log-likelihood of -296.17, far below the intercept-only fit's -4.808
  (with `"loglogistic"` R converges) | the intercept-only fit (x2 NA): a fit that ends below the intercept-only fit (a
  point of the same model) is fitted again from it |
- ja: | 3 観測で x2 が定数の `survreg(Surv(t, s) ~ x2, dist = "weibull")` (t 24.414, 4.455, 19.004、s 1, 0, 1) | "Ran out of
  iterations and did not converge" で対数尤度 -296.17 に止まる (切片だけの当てはめは -4.808。`"loglogistic"` なら収束する) |
  切片だけの当てはめ (x2 は NA)。切片だけの当てはめ (同じモデルの一点) より低く終わった当てはめは、そこから当てはめ直す |
- 根拠: experiments/check135-fix-oracle.R (s5)。

**未対応 (unsupported) の追記**:

- en: `- **`survfitCoxph` on a fit with an `offset()` term:** an error (the curves would need the offset of each profile); also
  `offset()` together with a frailty or `tt()` term in `coxph`.`
- ja: `- **`offset()` 項のある当てはめへの `survfitCoxph`:** エラーです (曲線には各プロファイルの offset が要ります)。`coxph` で
  `offset()` と frailty・`tt()` 項を一緒に使うこともエラーです。`

**既存の項目の更新**:

- D0621 (coxph の offset を未対応): coxph は 1.35.0 から式の `offset()` に対応 (線形予測子は R と同じく offset を含み中心化しない)。
- D0470 (glmConfint の NaN の限界): 1.35.0 から、再当てはめは当てはめの QR の許容を使い、係数の規則で収束しなければ逸脱度の規則
  (epsilon 1e-10) で、失敗したら別の初期値から、括弧づけの点で失敗したら内側へ戻ってから NaN にする。例外は投げない。
- D0514 (R のスプライン): probe 3 でも 1886 (z 2.15・2.21 対 1.96)、1907 (0.42)、1862 (2.571 対 2.576) と R の限界がずれる。
- glmAnova: 式からの当てはめは項ごと、行列からの当てはめは列ごとの行 (行列のとき R の anova(glm(y ~ X)) は X を 1 項とする。
  既存の項目があればそこに、なければ design-choice として)。
