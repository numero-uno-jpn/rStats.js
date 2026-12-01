# 1.34.0 組 B (照合と oracle) の報告

担当: briefs/check-2026-12.ja.md の組 B。2-tests の 1a・1b・1d・6a、4-scripts の O1・O2・W2。R はすべて Docker で、実験は
`node scripts/r-experiment-check.mjs` を通してから流した。試行錯誤の記録は `experiments/check134-B-log.md` (時系列、失敗を含む)。
実装 (src/) は変えていない。TSDoc も変えていない。

## 1. イメージの作り直し

| 変更 | 内容 |
|---|---|
| `oracle/Dockerfile.r46` | 末尾に層を 1 つ追加: `BiasedUrn` を入れ、BiasedUrn 2.0.12・metafor 5.2.1・tidyr 1.3.2・tidyselect 1.2.1 でなければ失敗 (O2。tidyr・tidyselect は pivot.R 用の版の確認だけ) |
| `oracle/Dockerfile.experiments` | 層を 4 つ追加: emmeans・estimability・pbkrtest・lmerTest・multcomp / ordinal・ucminf・numDeriv / coxme・bdsmatrix / BiasedUrn / irr・DescTools (libuv)・pROC・BlandAltmanLeh・Exact・dunn.test・nortest・psych・expm。どれも fixture のイメージと同じ版でなければ失敗 (W2) |

- 作り直したもの: `rstats-oracle:4.6.2`、`rstats-oracle-amd64:4.6.2` (`--platform linux/amd64`)、`rstats-experiments:4.6.2`。
  同じ日付のスナップショット (2026-10-23)。r46 は前の層がすべてビルドキャッシュ (CACHED) から来て、新しい層だけが走った。
- **版の前後の比較**: `experiments/check134-B-versions.R` (R・BLAS/LAPACK と 91 package の版) を作り直しの前後で両アーキテクチャに流した。
  前 `experiments/check134-B-versions-before.txt`、後 `experiments/check134-B-versions-after.txt`: **完全に一致** (R 4.6.2、
  OpenBLAS、LAPACK 3.12.0、主な package: mvtnorm 1.4.2、metafor 5.2.1、meta 8.5.0、emmeans 2.0.4、lme4 2.0.6、Matrix 1.7.6、
  ordinal 2026.7.26、coxme 2.2.22、pROC 1.19.1、DescTools 0.99.60、qcc 2.7、forecast 9.0.2、tseries 0.10.63、survival 3.8.12、
  BiasedUrn 2.0.12 ほか)。なお BiasedUrn 2.0.12 は前のイメージにも入っていた (1.27.0 で手で入れたもの。Dockerfile に名前がなかった)。
- experiments のイメージ: `experiments/check134-B-versions-experiments.txt`。検査が許す package はすべて入り、版は fixture のイメージと同じ
  (許さない extraDistr などは入っていない)。
- **fixture の再現**: 新しいイメージ (仮の tag `-new`) で oracle を一時ディレクトリに流し、`generated` 以外を test/fixtures と比べた。
  - gamma (arm64、9 fixture): すべて同一。
  - meta127 (amd64、BiasedUrn を読む、エミュレーションで 23 分): fixture が記録する経過時間 `time` 24 個を除き同一。
  - emmeans124 (amd64): 同一。random (amd64、14 fixture): すべて同一。lmer (arm64、39 分): 同一。
  - ほかに、この作業で流した amd64 の oracle (下の 4 節の 5 本) も新しいイメージで、実験の出力と同じ値を出した。
- 仮の tag を本来の tag に付け替え (`docker tag`、仮の tag は削除)、`docker image prune -f` で古い arm64 のイメージを消した。古い amd64 の
  イメージ (c0612b5768f0) は、その時点で他のエージェントの実験のコンテナが使っていたため残っている。そのコンテナが終われば
  `docker image prune -f` で消える (中身は新しいものと同じ版)。
- **メモリ不足の件** (コーディネーターの指摘): 05:57:07 に OOM で殺された R (約 420 MB) は、/tmp に書いていた 1 回目の meta127 の
  再現 (シェルを止めてもコンテナが残っていたもの。出力は VM 内に消えるので使っていない)。2 回目 (05:49〜06:13) は完全な出力で、
  上の比較はそれによる。05:21 の colima の再起動の後に流したもの (ビルド 3 つ、実験、oracle) はすべて最後まで終わり、出力は完全
  (詳細はログ 6 節)。以後は R のコンテナを 1 つずつ流した。

## 2. 多変量正規・t (pmvnorm・pmvt・qmvnorm・qmvt)

- oracle: `oracle/mvt.R` → `test/fixtures/mvt.json` (arm64、mvtnorm 1.4.2)。試験: `test/mvt.test.ts` (57 件)。
- 各ケースに **R 自身の値** (既定のアルゴリズム、`set.seed(1)`) と **高精度の参照値** を記録:
  - 2 次元: mvtnorm 自身が決定的に計算する (正規、整数の df の t。誤差 1e-15。種を変えても同じビット。実験 mvt1 で確認)
  - 3 次元で下限が -Inf: `TVPACK(abseps = 1e-14)`
  - 正規の一般の箱: `Miwa(steps = 4096)` (GenzBretz の abseps 1e-9 と 2.5e-10 差)
  - 等相関 (ρ ≥ 0): R の `integrate()` による 1 重 (正規)・2 重 (t) 積分 (rel.tol 1e-13 / 1e-12)
  - 特異 (相関 1): 閉じた式。分位点は参照確率の `uniroot(tol = 1e-13)`
- ケース: pmvnorm 22 (2〜10 次元、ρ = -0.999〜0.99、裾 4.5e-11、全平面、片側無限、`sigma`、特異、`abseps` 1e-3・2e-7、`maxpts` 2000)、
  pmvt 15 (df 1〜30、3 次元、8 次元、非整数 df 5.5・7.3、特異、`sigma`)、qmvnorm 11・qmvt 8 (3 つの `tail`、p = 0.1〜0.99、2〜6 次元、`sigma`)。
- 許容: 確率は参照値と `2 × max(abseps, 返した誤差の推定)`、R の値とはそれに R の誤差の推定を足したもの。分位点は参照と
  `1e-4 × max(1, |c|)` (TSDoc の「about 1e-4」)、R とは 3e-3 (R は確率に 1e-3 の誤差、ptol 1e-3)。
- 結果: 確率は参照値と最大 3.1e-6 (既定の maxpts で止まるケース。推定誤差 7.2e-6 の範囲内)。1 件 (pmvt 2 次元 df 10) は実際の誤差
  1.4e-6 が推定 9.9e-7 の 1.43 倍 (推定は統計的なもの)。乱数を使う R の値は参照から 1e-5〜3.3e-4 ずれ、rStats.js はどのケースでも R
  より参照に近い。分位点は参照と相対 4.4e-5 以内、R の qmvnorm/qmvt は参照から最大 2.7e-3。
- 試験の時間: 約 60〜120 秒 (負荷による。分位点の 8 次元・4 次元 t が重い)。testTimeout (120 s) の範囲内だが、全体では重い試験の 1 つ。

### 見つかったこと (実装は変えていない)

1. **バグ: qmvnorm・qmvt に `sigma` を渡すと標準偏差を無視する。** 相関行列にしてその c を返す。R は元の尺度の共通の c。
   最小の再現: `qmvnorm(0.95, { sigma: [[4, 0], [0, 1]], tail: "lower.tail" })` → 1.9545。R
   `qmvnorm(0.95, tail = "lower.tail", sigma = diag(c(4, 1)))$quantile` → 3.29870 (参照 3.298692: Φ(c/2)Φ(c) = 0.95)。qmvt も同じ
   (`qmvt(0.9, 8, {sigma: [[4,0],[0,1]], tail: "lower.tail"})` は 1.08 ずれる)。原因: `qmvt`/`qmvnorm` は `standardise` の `corr` だけを
   `mvtQuantile` に渡し、標準偏差を捨てている。直し方: 尺度の違う座標では等座標の c が相関だけでは決まらないので、確率の関数に
   `lower/upper = ±c / sd` を渡す。試験では 3 件を「まだ相関の c を返す」ことの確認にしてあり、直すと失敗して比較に入れ替えるよう促す。
2. **既定の `tail` が R と違う。** mvtnorm は `"lower.tail"`、rStats.js は `"both.tails"` (TSDoc にそう書いてある)。規則
   (既定は R と同じ) に反する。変えると既存の呼び出しの結果が変わる (互換性を壊す) ので、残すなら差異 DB に、直すなら 2.0.0 などで。
   試験では既定が both.tails であることを knownDifference として確かめている。
3. 非整数の df: R は「'df' is not an integer」で止まる。rStats.js は計算する (積分の参照と 3.2e-7)。差異 DB の候補 (下)。
4. 推定誤差は 3.5 標準誤差だが、決定的な格子のため実際の誤差が推定を超えることがある (1.43 倍の例)。TSDoc の「absolute error
   below `abseps` (estimated)」は、既定の maxpts で止まると abseps を超える (10 次元で 2.6e-6) ことを書き足すとよい。

## 3. 試験・照合のなかった公開関数

oracle: `oracle/helpers134.R` → `test/fixtures/helpers134.json` (arm64)。試験: `test/helpers134.test.ts` (108 件)。

| 関数 | R の相手 | ケース | 許容 | 結果 |
|---|---|---|---|---|
| `genqInterval` | metafor `confint(rma(yi, vi, weights = a, method = "GENQ"))` の tau² | 6 (重み 3 種、水準 0.9・0.95・0.99、下限 0、k = 3〜8) | 2e-4 × 上限 (metafor の uniroot の既定の tol 約 1.2e-4) | 一致 |
| `heterogeneityIntervals` | meta `metagen(level.hetstat = )` の H・I² と区間 | 8 (k = 2〜12、Q < k、水準 0.8〜0.95) | 1e-13 | k = 2 かつ Q > k の 1 件を除き一致 (下のバグ) |
| `shewhartRules` | qcc `shewhart.rules(object, limits, run.length)` | 8 (xbar.one・点ごとの限界の p 管理図、run.length 1〜7、手で与えた限界) | 完全一致 | beyondLimits は一致。violatingRuns は同じ点だが順序が違う (下) |
| `easterSunday` | forecast `easter()` の月ごとの割合 | 1800〜2199 年、Easter Monday あり・なし | 完全一致 | 一致 (日曜であること、3/22〜4/25 も確認) |
| `kpssStatistic`・`kpssPValue` | tseries `kpss.test` の statistic・parameter・p.value | 6 系列 × Level/Trend × lshort T/F = 24 | 1e-12・1e-14 | 一致 |
| `minRootModulus` | `min(Mod(polyroot(c(1, coef))))` | 19 (次数 1〜8、末尾の 0、単位円の近く) | 1e-12 | 二重根の 1 件だけ 1.3e-8 (下) |
| `ocsbCritical` | forecast `ocsb.test(ts(x, frequency = m))$critical` | m = 2〜13, 24, 52, 100, 365, 399〜401, 450, 500, 600, 730, 1000, 2000, 8766, 10000 | 1e-14 | 表の m は完全一致。表の間と外で最大 1.2e-3 (下) |
| `nknotsSmspl` | `stats::.nknots.smspl(n)` | n = 1〜60 と境目、1e9 まで 77 | 完全一致 | 一致 |
| `SSlogis`・`SSfpl`・`SSmicmen`・`SSasymp`・`SSasympOff`・`SSasympOrig`・`SSbiexp`・`SSfol`・`SSgompertz`・`SSweibull` | R の値と `gradient` 属性 (パラメータをオブジェクトの名前で渡したとき) | 13 (入力 0〜50、±1000、0) | 値 1e-13、勾配は行の最大の 1e-13 | R が誤る 2 か所を除き一致 (下) |

### 見つかったこと

1. **バグ: `heterogeneityIntervals` (と metagen) が k = 2 で H・I² の区間をいつも NaN にする。** Higgins & Thompson の log H の
   標準誤差は Q > k なら k = 2 でも定義され、meta は値を返す。最小の再現: `metagen([0.1, 0.9], [0.1, 0.2])` の lower.H は null。R
   `metagen(c(0.1, 0.9), c(0.1, 0.2))$lower.H` = 1.933432、upper.H = 6.620352。Q ≤ k の k = 2 は R も NA (一致)。原因は
   `src/meta/metagen.ts` の `if (k > 2)`。直し方: Q > k なら k = 2 でも最初の式を使い、Q ≤ k かつ k = 2 だけ NaN。1.20.0 のログ
   (tsmeta120-log 1227 行) の「two studies (H / I2 intervals NA)」は Q < k の例だけを見ていた。試験は「まだ NaN」を確かめる形。
2. **`shewhartRules` (と qcc の violations) の violatingRuns の順序。** qcc は中心より上の連の点を先に、下の連の点を後に並べる
   (beyond.limits と同じ)。rStats.js は時間順。点の集合は同じ。中心の両側に連があるときだけ違う (qcc の既存の fixture にはその例が
   なかった)。直し方: 上の連と下の連を別に集めて連結。試験は集合の一致と「qcc の順序に並べ替えると R と同じ」を確かめる形。
3. `minRootModulus` は伴侶行列の固有値をそのまま使い、二重根で桁を半分失う (`[-1.8, 0.81]` → 1.11111109621、R 1.1111111111)。
   定常性の判定 (1 と比べる) には影響しない。`polyroot` (Newton で磨く) を使えば R と同じ精度になる。試験はこのケースだけ 1e-7。
4. `ocsbCritical` は R の値の表 (m = 2〜400, 500, 730, 1000, 8766) の間を log m で線形補間し、8766 より先は最後の値。R の臨界値は
   m の滑らかな関数で、m = 401: 2.4e-6、450: 5.3e-5、600: 1.3e-4、2000: 1.2e-3、10000: 6.9e-5 ずれる。判定 (統計量との比較) が変わるのは
   統計量が臨界値のごく近くのときだけ。直し方の案: 表に m を足す (500〜10000 の格子) か、R の出力から関数形を当てはめる (実験で)。
   試験は表の外を 2e-3 の knownDifference。
5. R が誤る所 (knownDifference): `SSweibull` の pwr の微分は入力 0 で R が 0 × log 0 = NaN、rStats.js は極限 0。`SSlogis` の xmid・scal の
   微分は入力 -1000 で R が 0 ((1 + exp(t))² が t > 354 で溢れる)、rStats.js は真の値 -2.7e-290。

### 照合を足さなかった関数と理由

- `fromRows`・`toRows` (データの形の変換)、`setWarningHandler` (仕組み): R に相当するものがない。
- plot の 16 関数: R の描画関数は値を返さない (`boxplotData` と `boxplot.stats`、`histPlotData` と `hist` のように一部は比べられるが、
  依頼どおり残した)。
- `rarcsine`: R にも参照 package にも arcsine 分布がない (分布関数との適合の検査のみ)。
- `binomDiffEquivalenceTest`: R に相当する検定がない (D0500)。双対の `binomDiffCI` は照合済み。
- `tsEdge120` が読む `tsmeta120-tsedge*.json`・`tsmeta120-netedge.json` は 1d の 39 関数の照合元ではない (specAr は ts132 側で照合)
  ので移していない。他にも experiments の JSON を読む試験は残る (2-tests 6c の 92 本のうち今回移したのは 37 本)。

## 4. experiments/*.json だけにあった R の値 (1d の 39 関数)

- 39 関数の照合元の 16 試験ファイルが読む実験の出力 37 本を、版ごとの oracle にした:
  `oracle/core129.R` (5 本)、`oracle/smooth130.R` (2)、`oracle/optim131.R` (3)、`oracle/ts132.R` (14)、`oracle/rest133.R` (13)。
  それぞれ `test/fixtures/<group>.json` を書く (amd64、`# oracle-platform: amd64`)。
- 方式: 実験の台本を `oracle/_<name>.R` に **そのまま** 写し (clean-room の検査を通る)、oracle がそれぞれを別の Rscript の
  プロセスで流し (experiments/rx.sh と同じ x86_64・イメージのロケール)、出力 (1 行 1 文書の JSON) を `"experiments"` の下に
  **変えずに** 入れる (2 つ目の文書は `"<name>#2"`)。fixture には R の版・arch・生成日時・台本の場所が入る。meta127.R・tests128.R
  (写しを sys.source で流す) と違い別プロセスにしたのは、乱数の状態・options・読み込んだ package が前の実験から持ち越されないように
  するため (実験は 1 本ずつ別に流されていた)。
- 再現の確認: 一時ディレクトリに作り、実験の JSON と文字列で比べた。37 本のうち 31 本は文字列が同一。残り 6 本の違いはすべて
  試験が比べない値: 時間 (ts132-edge の fftBig.time、ts132-fft の seconds)、種のない乱数 (core129-distributions の `psmirnov_log`: R が
  「exact probability failed, returning Monte Carlo approximation」で乱数に落ちる。同じイメージで 2 回流しても値が違う。ts132-specar の
  nonstationary_fit は rnorm に種がない)、R の初期化されないメモリ (smooth130-runmed・runmed2 の NA と na.omit の先頭の 1e-312 程度の値)。
- 試験の切り替え: 新しい補助 `test/helpers/experimentFixture.ts` の `experimentR(name)` が fixture から読む。読み込みの行だけを替えた
  15 ファイル: core129distributions・core129influence・core129multivariate・rest133aov・rest133strata・rest133splines・rest133ppr・
  optim131mle・ts132kernel・ts132edge・ts132fft・ts132kalman・ts132structts・ts132spectrum・smooth130runmed (145 件すべて通る)。
  試験の許容と中身は変えていない。experiments/ の JSON は clean-room の記録として残した。
- 39 関数の対応: rsmirnov (core129)、glm/lm の影響の 8 関数 (core129)、alias・dummyCoef・proj (rest133)、mleProfile (optim131)、
  princompPredict (core129)、カーネル・FFT・Kalman・スペクトルの 15 関数 (ts132)、splines の 8 関数と pprPredict (rest133)、
  smoothEnds (smooth130)。

## 5. metafor の 4 つの fixture (6a、O1)

- `git show 82d01390:oracle/meta.R` を `oracle/metafor.R` として戻した (本体はそのまま、先頭のコメントだけ書き直し)。
- 一時ディレクトリに作り直し、metaEscalc・metaRma・metaIntervals・metaEgger の 4 本が `generated` 以外 **バイト単位で同一** であることを
  確認。fixture 自体は書き換えていない。`oracle/meta-behaviour.md` の先頭に oracle の名前を書いた。

## 6. 確認

- `npx tsc --noEmit`: 通る。
- `npx vitest run test/mvt.test.ts` (57)、`test/helpers134.test.ts` (108)、切り替えた 15 ファイル (145)、`test/differences.test.ts` (8): すべて通る。

## 7. 提案

### CHANGELOG (案)

- The multivariate normal and t (`pmvnorm`, `pmvt`, `qmvnorm`, `qmvt`) are compared with mvtnorm 1.4.2 and with
  high-precision references (mvtnorm's exact bivariate and TVPACK values, Miwa, integrals for equicorrelated matrices;
  `oracle/mvt.R`): within 3.1e-6 for the probabilities and 1e-4 for the quantiles, closer than R's randomised values
  in every case.
- The exported helpers without a test are compared with R: `genqInterval` (metafor's GENQ interval),
  `heterogeneityIntervals` (meta), `shewhartRules` (qcc), `easterSunday` (forecast's easter), `kpssStatistic` and
  `kpssPValue` (tseries), `minRootModulus` (polyroot), `ocsbCritical` (forecast's ocsb.test), `nknotsSmspl`
  (.nknots.smspl), and the self-start models' values and gradients (`oracle/helpers134.R`).
- R's values that the tests of 1.29.0 to 1.33.0 read from `experiments/*.json` are now fixtures with R's version
  (`oracle/core129.R`, `smooth130.R`, `optim131.R`, `ts132.R`, `rest133.R` run the experiments unchanged and keep their
  output), so that `npm run oracle` regenerates them.
- The generator of the metafor fixtures (`metaEscalc`, `metaRma`, `metaIntervals`, `metaEgger`) is back as
  `oracle/metafor.R` (it regenerates them byte for byte).
- `oracle/Dockerfile.r46` installs BiasedUrn (the meta-analysis oracles of 1.27.0 load it), and
  `oracle/Dockerfile.experiments` has every package that `scripts/r-experiment-check.mjs` allows, at the versions of
  the fixtures.
- (バグを直す場合) qmvnorm and qmvt with `sigma` use the standard deviations (they returned the quantile of the
  correlation); the H and I² intervals of two studies are given where Q > k (they were NaN); `violatingRuns` lists the
  runs above the center before those below, as qcc.

### 差異 DB の候補 (追加はしていない)

| 関数 | 分類 | en | ja |
|---|---|---|---|
| `pmvt`, `qmvt` | r-fails | mvtnorm's `pmvt` and `qmvt` take an integer `df` only ("'df' is not an integer"); rStats.js integrates over the chi distribution for any df > 0. | mvtnorm の `pmvt`・`qmvt` は整数の `df` しか受け付けない (「'df' is not an integer」)。rStats.js は任意の df > 0 で χ 分布について積分する。 |
| `pmvnorm`, `pmvt`, `qmvnorm`, `qmvt` | design-choice | Deterministic: a randomised lattice rule with fixed shifts and a default `abseps` of 1e-6 (1e-5 for the quantiles), where mvtnorm integrates at random with abseps 1e-3 (results changing with the seed; its quantiles solve to ptol 1e-3). Against high-precision references rStats.js is within 3.1e-6, R up to 3.3e-4 (probabilities) and 2.7e-3 (quantiles). | 決定的: 固定のずらしの格子法で、既定の `abseps` は 1e-6 (分位点は 1e-5)。mvtnorm は abseps 1e-3 の乱数の積分 (種で値が変わる。分位点は ptol 1e-3)。高精度の参照値に対し rStats.js は 3.1e-6 以内、R は確率で最大 3.3e-4、分位点で 2.7e-3。 |
| `qmvnorm`, `qmvt` | design-choice (残す場合) | The default `tail` is "both.tails"; mvtnorm's is "lower.tail". | 既定の `tail` は "both.tails"。mvtnorm は "lower.tail"。 |
| `SSweibull`, `SSlogis` | r-fails / r-inaccurate | The gradients at the limits: SSweibull's derivative in pwr at input 0 is 0 (R: 0 · log 0 = NaN); SSlogis' derivatives in xmid and scal far in the lower tail are the tiny true values (R: 0, as (1 + exp(t))² overflows beyond t = 354). | 極限での勾配: SSweibull の pwr の微分は入力 0 で 0 (R は 0 · log 0 = NaN)。SSlogis の xmid・scal の微分は下の裾の奥で真の小さな値 (R は t > 354 で (1 + exp(t))² が溢れて 0)。 |
| `ocsbCritical`, `ocsbTest`, `nsdiffs` (直さない場合) | design-choice | The critical value is R's at m = 2..400, 500, 730, 1000 and 8766, interpolated linearly in log m between them and constant beyond 8766: up to 1.2e-3 from R's (m = 2000). | 臨界値は m = 2〜400, 500, 730, 1000, 8766 で R の値、その間は log m で線形補間、8766 より先は一定。R から最大 1.2e-3 (m = 2000)。 |

### その他の提案

- CONTRIBUTING (組 A の範囲): 「1.29.0〜1.33.0 の実験の値は oracle/<版>.R が実験を写しのまま流して fixture にする」と、
  `test/helpers/experimentFixture.ts` を書く。Dockerfile.r46 の package の一覧に BiasedUrn を足す。
- W2 の「許可リストとイメージの package を比べる試験」は scripts の範囲 (組 A)。`experiments/check134-B-versions-experiments.txt` が
  その時点の一覧。
- 残りの experiments の JSON (tsEdge120 などが読む 55 本) も同じ方式で移せる。
- 新しい oracle の名前 (`core129` など) は fixture の名前でもある。`npm run oracle -- ts132` は amd64 のエミュレーションで約 5 分。
