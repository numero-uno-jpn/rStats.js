# 1.35.0 診断・生存・検出力の続き (一致と検出力の残り): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/diag` (ブランチ dev/diag-1.35、土台 `1cfbb527`)。
R 4.6.2 (mcr 1.3.3.1、TOSTER 0.8.6、psych、lme4、clinfun、mvtnorm)。乱数の oracle は `rstats-oracle-amd64:4.6.2`。
クリーンルーム: R・mcr・TOSTER・psych・lme4・clinfun のソースは読んでいません。見たのはヘルプ (`print(help(...,
help_type = "text"))`、`feat135-diag2-help1.R` 〜 `help3.R`、`gsd1.R` の先頭)、公開関数の出力、論文 (Bland and Altman
1999・2007、Bates et al. 2015、Wang and Tsiatis 1987、Pampallona and Tsiatis 1994、Jennison and Turnbull 2000、
Casagrande, Pike and Smith 1978、Fleiss, Tytun and Ury 1980、Schoenfeld 1983、Kerby 2014、Raymaekers and Dufey 2022 の
arXiv 版の要旨と本文) と rStats.js 自身のソース・挙動の文書だけです。TOSTER の vignette "robustTOST" はヘルプが参照
していますが、コンテナ内のファイルになるので読んでいません。試行錯誤の記録は `experiments/feat135-diag2-log.md`
(時系列、外れた試みも)。R の実験で返らない入力には当たりませんでした (コンテナを止めたことはありません)。

範囲の優先順 (1)〜(4) は終わり (ただし (1) の PBequi・TS の解析的区間と (2) の boot_t_TOST は見送り)、(5) は群逐次
デザインだけ終えました。

## 1. 足した関数・オプション

| 対象 | 追加 | R |
|---|---|---|
| `mcreg` | `methodReg` に `"LinReg"`・`"WLinReg"`・`"PaBaLarge"`・`"PBequi"`・`"TS"`、オプション `nBins` (mcr の `NBins`)。型 `McregMethod` を拡張 | `mcr::mcreg()` |
| `logTOST(x, y, { eqb, hypothesis, paired, varEqual, alpha, null })` (新規、`/tests`) | 対数変換の TOST (比の同等性)。型 `LogTOSTOptions`・`LogTOSTResult` | `TOSTER::log_TOST()` |
| `wilcoxTOST(x, y?, { eqb, lowEqbound, highEqbound, hypothesis, paired, ses, alpha, mu })` (新規) | Wilcoxon の TOST と順位双列相関・一致確率・WMW オッズ (と対数)。型 `WilcoxTOSTOptions`・`WilcoxTOSTResult`・`WilcoxTOSTTest` | `TOSTER::wilcox_TOST()` |
| `ICC` | 欠測した評定 (`NaN`) を REML の経路で受け付ける。結果に `variances` (被験者・評定者・残差の分散成分) | `psych::ICC()` の lmer 経路 |
| `blandAltmanRegression(x, y, { two, mode })` (新規) | 回帰に基づく一致限界 (Bland and Altman 1999 §3.2)。型 `AgreementLine`・`BlandAltmanRegressionOptions`・`BlandAltmanRegressionResult` | (R の対応なし。lm で照合) |
| `blandAltmanRepeated(x, y, subject, { trueValue, ySubject, two, mode })` (新規) | 反復測定の一致限界 (1999 §5、2007、真の値が変わる・一定の 2 型)。型 `BlandAltmanRepeatedOptions`・`BlandAltmanRepeatedResult` | (R の対応なし。aov で照合) |
| `gsdesignNormal`・`gsdesignBinomial`・`gsdesignSurvival` (新規) | 群逐次デザイン (Wang-Tsiatis の有効性の境界、拘束力のない無益性の境界、標本サイズ・イベント数、`drift`)。型 `GsdesignOptions`・`GsdesignNormalOptions`・`GsdesignBinomialOptions`・`GsdesignResult` | `clinfun::gsdesign.normal()` ほか |

その他: `scripts/r-experiment-check.mjs` の ALLOWED_PACKAGES に mcr と TOSTER、REFERENCE_FUNCTIONS に両者のヘルプ索引の
関数 (データと S4 メソッドを除く) を足し、注釈に「1.35.0、ユーザーの離席中に推奨どおり (ユーザーの確認待ち)」と
書いた。新しい export はすべて `test/demo.test.ts` の `NOT_IN_DEMO_YET`、`test/comparisons.json` の台帳、日本語 API
(docs/ja/api/ の agreement-reliability-and-factor-analysis.json・hypothesis-tests.json・effect-sizes-and-power.json)
に入れた。

## 2. Choices と決め方

すべて「推奨どおりに決めた (ユーザーの確認待ち)」。詳細は `oracle/methodcomparison-behaviour.md` の 1.35.0 の節
(2.8 の後の「1.35.0: the rest of mcr's methods」、4.6、3.4、1.3) と `oracle/samplesize-behaviour.md` の最後の節。

mcr (挙動の文書の Choices 1〜7):

1. 5 つの方法をすべて `mcreg` に。`nBins` は既定 1e6、上限 1e8 (mcr と同じ)。
2. **PBequi・TS の解析的区間は出さない** (RangeError)。既定の `methodCi` はジャックナイフ (WDeming と同じ)。mcr の区間は
   b ± qt(1 − α/2, n − 2) SE で、SE は Dufey (2020) の分散 (`mc.PBequi` の sez・vartau・covtx・x0) によるが、ヘルプにも
   公開の論文 (Raymaekers and Dufey 2022 の arXiv 版) にも切片の式がなく、Dufey 2020 は読めない。傾きの半幅は傾きの
   2 つの順序統計量の差の半分に一致したが、順位の規則が決まらず、切片は合わなかった (ログ 4)。mcr も n = 4、5 で NaN、
   `methodlarge = FALSE` で別の値を返す。ブートストラップ t も (解析的 SE が要るので) 拒む。
3. PaBaLarge の区間が定義されない所 (点が少ない) は PaBa と同じく ±Inf と警告 (mcr は意味のない値を返す: n = 4 で傾きの
   区間 [−0.566, −0.340])。
4. WLinReg は x か y の 0 をエラー (mcr と同じ。負の値は受け付ける)。
5. PaBaLarge は nBins ≤ 2^24 なら階級の数を数えるだけ (5793 点の上限なし)、それより大きければ階級を並べる。
6. PBequi・TS は差を厳密に比べる (mcr の出力どおり 1e-12 の同順位規則なし)。x と y を 1 つの 2 のべきで縮尺。
7. rStats.js にない欄: PBequi・TS の `xmean` (mcr の x0) と再標本の解析的 SE (NaN)、WLinReg の `@weight` (1/x²)。

TOSTER (4.6 の Choices 1〜6):

1. 新規 `logTOST`・`wilcoxTOST`。`tTOST` は変えない。注記は警告、alpha は (0, 0.5)。
2. logTOST: 0 と負の値は RangeError (TOSTER は 0 で無関係なエラー)、NaN は除く (TOSTER は失敗)、1 標本は TypeError
   (TOSTER もなし)。
3. wilcoxTOST の `mu`: tTOST の 2026-11-09 の追記と同じ規則 (限界の検定は mu + low と mu + high、位置の推定と区間は mu を
   引く、SES は x − mu または x − y − mu)。mu = 0 なら TOSTER と同じ。
4. 符号付き順位の SES の符号: x が y (または mu) を上回るとき正 (TOSTER の 2 標本と同じ、TOSTER の一致確率の定義どおり)。
   TOSTER は対応ありで y − x − mu、1 標本で −x (mu を使わない) の rb を返す (2 標本と逆符号)。ゼロは順位を持ち、どちらの
   和にも入れない (TOSTER と同じ)。
5. `"logodds"` を出す (TOSTER は `'row.names' should specify one of the variables` で失敗)。
6. boot_t_TOST は見送り (5 節)。

ICC (3.4 の Choices 1〜5):

1. `/tests` の中に 2 成分の交差モデル専用の小さな REML (混合モデルを全部入りに含めない 2026-11-05 の決定を守る)。
2. Bates et al. (2015) の式 42 のプロファイル REML 基準を θ ≥ 0 で最小化。被験者のブロック (対角) を先に消去し、(k + 1)
   次の Cholesky だけ。nlminb の後に差分のニュートン法で磨く (完全データの閉じた形と 2e-10)。
3. 照合: R の lme4 を厳しい許容 (bobyqa、rhoend 1e-14) で当て直した参照の REML 基準より rStats.js の基準 (テストの中で
   密な行列で計算) が大きくない (12 件すべて)。成分は参照と全分散の 1.7e-7 以内 (参照自身の精度)、psych の 6 行とは
   1.6e-3 以内 (psych の lme4 の当てはめは 1 件で 1e-3 ずれる)。
4. 欠測ありで `lmer: false` は RangeError (psych の ANOVA の経路は失敗するか意味のない表)。
5. 新しい欄 `variances` (psych の `lme`)。完全データの REML の経路でも返す。

一致限界 (1.3 の Choices 1〜5):

1. 新規 `blandAltmanRegression`・`blandAltmanRepeated`。`blandAltman` は変えない。
2. 反復測定の分散は論文の一元配置分散分析 (モーメント法)。REML (lme4 や SimplyAgree の混合モデル) ではない。負の
   被験者間分散は 0 にして警告。
3. 平均の差: 真の値が変わる型ではすべての対の平均、一定の型では被験者の平均の差の平均。
4. 限界の信頼区間は出さない (1999 年の回帰型には論文になし、反復測定の Zou 2013 の MOVER は後回し)。
5. 一定の型で反復がない場合は通常の限界に帰着 (エラーにしない)。変わる型で反復がまったくなければエラー。

群逐次デザイン (samplesize-behaviour.md の Choices 1〜3):

1. 3 関数。標本サイズは両群の合計 (clinfun のヘルプは "per arm" と書くが、出力は合計)。`tol` と pmvnorm への "..." は
   出さない。`drift` (θ) を新しく返す。
2. 交差確率は再帰的数値積分 (Jennison and Turnbull 19 章、複合 Gauss-Legendre) で約 1e-10、根は 1e-13。clinfun の根は
   許容 1e-4 程度 (2 回の解析で境界 1e-6、標本サイズ 2e-5 〜 4e-4 ずれる)、3 回以上ではランダムな pmvnorm で実行ごとに
   4 桁目が変わる (同じ呼び出しで 3.1790 と 3.1811)。→ r-inaccurate として差異 DB に (案は 6 節)。
3. 両側で 0 以下の無益性の境界は clinfun と同じく −Inf と表示。

## 3. R との照合の結果

| 試験 (fixture、oracle) | 内容 | 結果 |
|---|---|---|
| `test/mcreg.test.ts` (既存 `mcreg` と新規 `mcreg2`、`oracle/mcreg2.R`、amd64、159 件) | LinReg・WLinReg (解析的・ジャックナイフ・4 種のブートストラップ・入れ子)、PaBaLarge (13 データ、tangent、NBins 10〜1e8、α、ジャックナイフ、ブートストラップ)、PBequi・TS (13 データのジャックナイフ、tangent、ブートストラップ)、エラー | すべて 1e-13 (再標本の SE は大域の SE に対して: 2 点だけの再標本は SE 0 で R は 1e-15 の雑音)。既存 fixture の PaBaLarge 9 件も一致 (n = 3 の 1 件と mcreg2 の n = 4 の 1 件は R の区間が意味なし → ±Inf)。R が内部で失敗する 4 件 (2 点の PBequi/TS、退化した再標本) は rStats.js が計算 |
| `test/tosterExtra.test.ts` (`tosterExtra`、`oracle/tosterextra.R`、50 件) | log_TOST (Welch・合併・対応あり・eqb の形・MET・null・α・エラー)、wilcox_TOST (3 型 × rb/odds/cstat、MET、mu、ゼロ、分離、大きな n、エラー) | 1e-12。mu ≠ 0 の限界の検定は「ずらしたデータで mu = 0」と一致、符号付き順位の SES は TOSTER の符号を反転して一致 |
| `test/iccMissing.test.ts` (`iccMissing`、`oracle/iccmissing.R`、12 件) と既存 `test/iccPsych.test.ts` の欠測 2 件 | 欠測 1〜20 個、評定 1 つだけの被験者、評定のない行、被験者・評定者の分散が 0、α、オフセット、縮尺、完全データ | 2 節の 3 のとおり |
| `test/loaMore.test.ts` (`loaMore`、`oracle/loamore.R`、16 件) | 回帰型 (mode、two、NA、n = 3)、反復 (変わる: 非平衡・平衡・負の被験者間分散・NA、一定: 反復数の違い・片方反復なし) | R の lm・aov で組んだ値と 1e-12 |
| `test/gsdesign.test.ts` (`gsdesign`、`oracle/gsdesign.R`、26 件、Miwa の参照付き) | 正規・二値 (CPS、合併、r)・生存、1〜5 回の解析、無益性 (両側・片側、Δf 0/0.5) | clinfun と 5e-4 (2 回)、3e-3 (3 回以上) 以内 (clinfun の精度)。α は独立な 1 次元積分で 1e-12、検出力と 3・4 回の α は rStats.js の pmvnorm で 1e-6 (pmvnorm 自身の精度)。公表された Pocock・O'Brien-Fleming の定数と 3 桁 |

## 4. 端の点検

点検済み:

- mcreg (`test/mcreg135Edge.test.ts`): 5 方法 (+ tangent・nBins・ブートストラップ BCa/tBoot/入れ子) の 2^±1000・2^±540・
  2^±150 の縮尺 (傾きと警告がビット単位で同じ、切片は縮尺倍)、最小二乗で x と y を別々の単位 (2^±900、重みが 1e-160 の
  点)、行の並べ替え、PBequi の y の縮尺と x・y の入れ替え (1/b) と負の相関、TS の y の縮尺、nBins を細かくすると正確な
  PaBa に近づく (半階級以内)、nBins = 1 はエラー、x が 3 値だけの同順位、垂直な傾きが多数派 (tan(π/2)、PaBa と同じ)、
  正確な直線 (SE 0)、1e8 のオフセット、負の値、欠測、3000 点の PaBaLarge と TS (5 秒以内)、6000 点の PaBaLarge (PaBa は
  エラー)。
- logTOST・wilcoxTOST (`test/tosterExtraEdge.test.ts`): 1e±300・2^±1000 の縮尺、x と y の入れ替え (比の逆数、rb の符号)、
  null の働き、0・負・不正な eqb・α 0.5・null 0・y なし・定数データのエラー、eqb 1、e と 1/e、NaN の除去 (対応ありの対)、
  1e6 の共通オフセット、1e±300 の縮尺 (位置の推定は 1e300 だけ: 下の未点検)、mu = データのずらし、cstat = (rb + 1)/2、
  完全分離 (rb −1、区間 [−1, −1]、odds 0)、ゼロだけの符号付き順位、2 万点 × 2 群。
- ICC: 縮尺 2^±600・1e±150、1e6 のオフセット、空の行を足した完全データ = 閉じた形、lmer: false・被験者 1 人分・全部同じ
  評定・無限大のエラー、300 × 8 の 10% 欠測を 5 秒以内。
- 一致限界: 2^±1000 の縮尺、1e8 のオフセット、一定の差 (傾き 0、SD 0)、反復なし (変わる型はエラー、一定の型は通常の
  限界 = blandAltman の SD)、被験者の付け替えと並べ替え、2^±900、2 万点 500 被験者を 3 秒以内、エラー。
- 群逐次: 無益性が有効性の境界を変えない (Δf 0 と 0.5 でビット単位で同じ)、最後の解析で境界が一致、delta・HR の符号、
  sd と delta の同時縮尺 1e-100、ifrac の不正 (空・1 で終わらない・減少・0・1 超)、確率・HR・sigLevel・alternative の
  エラー、10 回の解析と無益性を 10 秒以内。

未点検:

- wilcoxTOST の位置の推定と区間 (wilcoxTest の Hodges-Lehmann の根) は R と同じく絶対許容 1e-4 で求めるので、大きさ
  1e-4 以下のデータでは意味をなさない (TSDoc に記載。wilcoxTest 自体の性質)。
- mcreg の PBequi・TS の大きな n (5793 点の上限まで) の速さ、PaBaLarge の nBins > 2^24 での大きな n のメモリ。
- ICC の REML で評定者数 k が大きい (数百) 場合の速さ ((k + 1) 次の Cholesky を評価ごと)。
- gsdesign の 3 回以上の解析は R がランダムなので 3e-3 でしか照合していない (2 回は独立の積分で 1e-12)。
- 一致限界の重み付き・極端な不平衡 (1 被験者に大半の対) の挙動は R と同じ式なので照合のみ。

点検で見つけたもの: `docs/ja/api/hypothesis-tests.json` の `smoothRoc#summary` (先のエージェントの訳) でインライン
コード `` `adjust` `` が en と ja で食い違う (ja に無い)。今回の範囲の外なので直していない。

## 5. 残ったもの

- **mcr の PBequi・TS の解析的区間** (2 節の mcr 2)。Dufey (2020) の本文が手に入れば、`sez`・`vartau`・`covtx`・`x0` の式
  から組める。傾きの半幅が順序統計量の差に一致することまでは分かった (ログ 4)。
- **TOSTER の boot_t_TOST**: 再標本の順序 (2 標本: x の行列、次に y の行列、ともに nrow = B。1 標本: 同じ。対応あり:
  反復ごとに差の sample) と Raw の SE = sd(raw)、パーセンタイル型の限界が boot パッケージの `norm.inter` であることまで
  確定。p 値 (1/B の倍数) は Efron-Tibshirani の studentized 統計量でも、観測 SE で割った raw 分布でも全設計には合わず、
  stud の区間も未確定 (ログ 10・11)。vignette "robustTOST" を読む許可があれば早い (ユーザーの判断)。
- 範囲 (5) のうち未着手: survivalROC の最近傍の推定量 (`method = "NNE"`)、epiR のほかの族、McNemar の検定の
  サンプルサイズの探索、powerSurvEpi のパイロットデータ・交互作用・層別の形。
- 反復測定の一致限界の信頼区間 (Zou 2013 の MOVER)、REML による反復測定の限界。
- CHANGELOG に新しい名前が無いので `test/demo.test.ts` の「CHANGELOG に新しい名前がある」の検査は落ちる
  (先のエージェントの分と同じく、統合で通る)。

## 6. 差異 DB の本文の案

節の想定: NEW-diag2-1〜3 は「Diagnostic accuracy and agreement」(「診断の精度と一致」)、NEW-diag2-4 は「Hypothesis
tests」(「仮説検定」)、NEW-diag2-5 は「Sample size and power」(「サンプルサイズと検出力」)、NEW-diag2-6 は
「Agreement」。

**NEW-diag2-1** (design-choice) mcreg の PBequi・TS
- en: `- **mcreg with "PBequi" and "TS"** (mcr's equivariant Passing-Bablok and Theil-Sen): the point estimates are
  mcr's; mcr's analytical interval (from Dufey's 2020 variance estimates) is not offered, so the default interval is
  the jackknife and the bootstrap-t interval is refused. mcr's "center of gravity" (@xmean) and its resamples'
  analytical standard errors are not returned.`
- ja: `- **"PBequi" と "TS" の mcreg** (mcr の等変 Passing-Bablok と Theil-Sen): 点推定値は mcr と同じです。mcr の
  解析的な区間 (Dufey 2020 の分散の推定による) は提供しないため、既定の区間はジャックナイフで、ブートストラップ t 区間は
  拒みます。mcr の「重心」(@xmean) と再標本の解析的な標準誤差は返しません。`

**NEW-diag2-2** (r-bug) mcreg の PaBaLarge の未定義の区間
- en: `- **mcreg with "PaBaLarge" and too few points:** where Passing-Bablok's rank interval is not defined, mcr's
  binned version reads past its counts and returns arbitrary limits (4 points: a slope interval [-0.566, -0.340]
  around a slope of 0.991); rStats.js returns -Inf and Inf with a warning, as for "PaBa".`
- ja: `- **点の少ない "PaBaLarge" の mcreg:** Passing-Bablok の順位区間が定義されない所で、mcr の階級版は数え上げの外を
  読み、意味のない限界を返します (4 点で、傾き 0.991 に対して傾きの区間 [-0.566, -0.340])。rStats.js は "PaBa" と同じく
  -Inf と Inf を警告とともに返します。`
- 根拠: `test/fixtures/mcreg2.json` の n4、`experiments/feat135-diag2-mcr2.txt`。

**NEW-diag2-3** (r-inaccurate) psych の ICC の欠測あり
- en: `- **psych's ICC with missing ratings** (lmer = TRUE): lme4's REML fit stops early, up to 1e-3 (relative) from
  the optimum (four missing ratings of the Shrout-Fleiss data: rater variance 5.11697 instead of 5.12158). rStats.js
  maximises the same REML criterion to about 1e-9; its criterion is not above that of lme4 refitted with a tight
  tolerance in any case of the fixture.`
- ja: `- **欠測した評定のある psych の ICC** (lmer = TRUE): lme4 の REML の当てはめは早く止まり、最適値から相対で最大
  1e-3 ずれます (Shrout-Fleiss のデータに 4 つの欠測: 評定者の分散 5.12158 に対して 5.11697)。rStats.js は同じ REML 基準を
  約 1e-9 まで最大化します。その基準は、fixture のどの件でも、厳しい許容で当て直した lme4 のものより大きくありません。`
- 根拠: `oracle/iccmissing.R`、`test/iccMissing.test.ts`。

**NEW-diag2-4** (design-choice と r-bug) TOSTER の log_TOST・wilcox_TOST
- en: `- **wilcoxTOST** (TOSTER's wilcox_TOST): mu is applied as in tTOST (bound tests at mu + low and mu + high, the
  location minus mu; TOSTER tests low and high themselves); the signed-rank effect sizes are those of x - y - mu (or
  x - mu), positive where x exceeds y, as TOSTER's two-sample rank-biserial correlation and its definition of the
  concordance. TOSTER's paired rb is that of y - x - mu and its one-sample rb that of -x without mu (the opposite
  sign: -0.556 where the signed ranks of x - y give 0.556). "logodds" is offered (TOSTER fails with "'row.names'
  should specify one of the variables"). **logTOST** refuses zeros (TOSTER: "missing value where TRUE/FALSE
  needed") and drops NaN (TOSTER fails).`
- ja: `- **wilcoxTOST** (TOSTER の wilcox_TOST): mu は tTOST と同じく適用します (限界の検定は mu + low と mu + high、位置は
  mu を引いたもの。TOSTER は low と high そのものを検定します)。符号付き順位の効果量は x - y - mu (または x - mu) のもの
  で、TOSTER の 2 標本の順位双列相関と一致確率の定義と同じく、x が y を上回るとき正です。TOSTER の対応ありの rb は
  y - x - mu の、1 標本の rb は mu なしの -x のものです (逆符号: x - y の符号付き順位で 0.556 の所が -0.556)。"logodds"
  を提供します (TOSTER は "'row.names' should specify one of the variables" で失敗します)。**logTOST** は 0 を拒み
  (TOSTER: "missing value where TRUE/FALSE needed")、NaN を除きます (TOSTER は失敗します)。`
- 根拠: `oracle/tosterextra.R`、`test/tosterExtra.test.ts`、ログ 8・9。報告するなら TOSTER の作者に符号と mu
  (ユーザーが別 LLM で)。

**NEW-diag2-5** (r-inaccurate) clinfun の gsdesign
- en: `- **clinfun's gsdesign.normal, .binomial, .survival:** the roots are found to uniroot's default tolerance (about
  1e-4) and, from three looks, the crossing probabilities by mvtnorm's randomised pmvnorm (tolerance 1e-5): the
  boundaries of two looks are about 1e-6 off (the type I error at clinfun's constant is 0.0499997), the sample sizes
  2e-5 to 4e-4, and with three or more looks the values change between runs in the fourth digit. rStats.js computes
  the crossing probabilities by recursive numerical integration (about 1e-10) and the roots to 1e-13.`
- ja: `- **clinfun の gsdesign.normal・.binomial・.survival:** 根は uniroot の既定の許容 (約 1e-4) で、3 回以上の解析では
  交差確率を mvtnorm のランダム化された pmvnorm (許容 1e-5) で求めます。2 回の解析の境界は約 1e-6 ずれ (clinfun の定数
  での第 1 種の過誤は 0.0499997)、標本サイズは 2e-5 〜 4e-4 ずれ、3 回以上では実行ごとに 4 桁目が変わります。rStats.js は
  交差確率を再帰的な数値積分 (約 1e-10) で、根を 1e-13 まで求めます。`
- 根拠: `oracle/gsdesign.R`、`test/gsdesign.test.ts`、`experiments/feat135-diag2-gsd2.txt`。

**NEW-diag2-6** (design-choice) 一致限界の回帰型・反復測定
- en: `- **blandAltmanRegression, blandAltmanRepeated:** no R package in the reference set implements them
  (SimplyAgree, MethComp, blandr are not used); they follow Bland and Altman (1999, 2007) and are checked against the
  same formulas with R's lm and aov. The repeated-measures variances are the papers' one-way analysis of variance
  (not REML), a negative between-subject variance is set to 0 with a warning, and no confidence intervals of the
  limits are given.`
- ja: `- **blandAltmanRegression、blandAltmanRepeated:** 参照の R パッケージに実装がありません (SimplyAgree・MethComp・
  blandr は使いません)。Bland と Altman (1999、2007) に従い、R の lm と aov で同じ式を計算した値と照合しています。
  反復測定の分散は論文の一元配置分散分析 (REML ではない) で、負の被験者間分散は警告とともに 0 にし、限界の信頼区間は
  出しません。`

既存の D0497 (ICC は完全データのみ) は「lmer: false でのみ完全データが必要」に書き換え、D0504 (mcreg) の「PaBaLarge,
LinReg, WLinReg, PBequi, TS are not offered」を削る必要がある。

## 7. CHANGELOG の案 (英語)

```
### Added

- `mcreg`: the rest of mcr's methods, `methodReg` "LinReg" and "WLinReg" (least squares, weights 1/x²), "PaBaLarge"
  (Passing-Bablok with binned angles, option `nBins`) and "PBequi" and "TS" (equivariant Passing-Bablok, Theil-Sen;
  jackknife and bootstrap intervals, not mcr's analytical one).
- `logTOST`: TOST of the ratio of means on the log scale (TOSTER's `log_TOST`).
- `wilcoxTOST`: TOST with Wilcoxon-Mann-Whitney tests, the Hodges-Lehmann estimate and the rank-biserial correlation,
  concordance or WMW odds (TOSTER's `wilcox_TOST`; the signed-rank effect sizes are positive where x exceeds y, see
  the differences from R).
- `ICC`: missing ratings on the REML path (psych's default), by a small REML of the crossed model; `variances` in the
  result.
- `blandAltmanRegression` and `blandAltmanRepeated`: regression-based limits of agreement and limits from repeated
  measurements (Bland and Altman 1999, 2007).
- `gsdesignNormal`, `gsdesignBinomial`, `gsdesignSurvival`: group sequential designs with Wang-Tsiatis efficacy and
  non-binding futility boundaries (clinfun's `gsdesign.*`), with exact crossing probabilities.
```

## 8. README・ROADMAP の更新の案

- README.md「Diagnostic accuracy and agreement」: 「mcr's Deming and Passing-Bablok regression」を「mcr's method
  comparison regression (all methods; the analytical intervals of PBequi and TS left out)」に、「Bland-Altman」の後に
  「(also regression-based and repeated-measures limits)」、psych の ICC に「(with missing ratings)」。README.ja.md も同様。
- README の「Hypothesis tests」: 「TOSTER's equivalence tests」に「(t, log and Wilcoxon TOST)」。
- README の検出力の行 (clinfun): 「`gsdesign.*`」を足す。
- ROADMAP.md「Left out by decision」の Diagnostic accuracy and agreement: 「regression-based and repeated-measures limits
  of agreement; mcr's `PaBaLarge`, `LinReg`, `WLinReg`, `PBequi`, `TS`; `ICC` with missing ratings; TOSTER's
  `log_TOST`, `wilcox_TOST`, `boot_t_TOST`」を「the analytical intervals of mcr's PBequi and TS (Dufey 2020's
  variances); TOSTER's `boot_t_TOST`; intervals of the repeated-measures limits (Zou 2013)」に置き換える。Sample size の
  行から群逐次デザインを削る (あれば)。ROADMAP.ja.md も同じ (「mcr の PBequi・TS の解析的区間 (Dufey 2020 の分散)、TOSTER
  の `boot_t_TOST`、反復測定の一致限界の区間 (Zou 2013)」)。

## 9. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0。
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0。
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0。
- `node scripts/option-keys.mjs --dry-run`: 変更 0 (`--write` で mcreg の `nBins`、logTOST、wilcoxTOST、
  blandAltmanRegression、blandAltmanRepeated、gsdesign* を生成済み)。
- 全体の `npx vitest run`: 814 ファイル中 811 通過、8313 試験通過・34 skip・5 失敗。失敗のうち 4 件
  (`test/rNames.test.ts` の 2 件: blandAltmanRegression・blandAltmanRepeated に R の対応の決まった 1 文がなかった、
  `test/rIndexDoc.test.ts` の 2 件: docs/r-functions.md と docs/ja/r-functions.md が古い) は直し (TSDoc に「Not an R
  function.」、`docs/ja/r-functions.json` に 7 関数の説明と mcreg の説明の更新、両 md を再生成)、その 4 ファイルと
  docExamples を流し直して通過。残る 1 件は `test/demo.test.ts` の「`coxphResiduals` is not new in CHANGELOG.md's
  Unreleased section」(NOT_IN_DEMO_YET の新しい名前が CHANGELOG にまだ無いため。先のエージェントの分と同じく統合で通る)。

## 10. コミットの一覧 (dev/diag-1.35、1cfbb527 の後)

```
66742ef9 1.35.0 diag2: mcreg's LinReg, WLinReg, PaBaLarge, PBequi and TS (mcr's help and output; PBequi/TS without mcr's analytical interval, PaBaLarge's undefined interval as PaBa); mcr and TOSTER allowed in the experiments (as recommended, the owner's confirmation pending)
ca89a5d7 1.35.0 diag2: logTOST and wilcoxTOST (TOSTER's log_TOST and wilcox_TOST from its help and output; mu as tTOST, signed-rank effect sizes positive where x exceeds y, logodds offered); boot_t_TOST's resamples identified, its p-values not (left out)
2780b352 1.35.0 diag2: ICC with missing ratings (a small REML of the crossed model in /tests: the profiled criterion of Bates et al. 2015, the subjects' block eliminated; not above lme4's tight fit's criterion in all cases, psych to its optimiser's 1e-3); variances in the result
3a03d681 1.35.0 diag2: blandAltmanRegression and blandAltmanRepeated (Bland and Altman 1999 and 2007 from the papers, checked against the same formulas with R's lm and aov)
45a4b7e8 1.35.0 diag2: gsdesignNormal, gsdesignBinomial, gsdesignSurvival (clinfun's group sequential designs; exact crossing probabilities by recursive integration where clinfun's are randomised and its roots 1e-4 loose)
(この報告のコミット)
```
