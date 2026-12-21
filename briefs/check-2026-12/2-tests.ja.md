# rStats.js テストの点検 (読み取りのみ)

- 対象: `rStats.js` (ブランチ dev/docs-check、HEAD `8d0fd158`)。他のセッションの未コミットの変更 (src のコメント・docs/ja/api、test/gee・rest133strata・rq) は無視した
- 日付: 2026-12-02
- リポジトリのファイルは一切変更していない。R・Docker は動かしていない。R・GPL のソースは読んでいない (oracle/*.R は R の公開関数を呼ぶ台本として読んだ)
- 点検用の台本と中間結果は `briefs/check-2026-12/scripts/` にある (exports.json・table2.json・tol.json・kd.json・opts.json・kd-run.log など)

## 0. 方法 (台本の要約)

1. **公開関数の一覧**: `src/entries/*.ts` 14 本を esbuild で束ね、node で import して `Object.entries` を数えた (`listexports.mjs`)。852 個 (名前の重複 4: `setWarningHandler` が 3 入口、`lowess`・`supsmu` が 2 入口。一意の名前は 848)。すべて関数
2. **関数 → テスト**: `test/**/*.ts` (fixtures と browser を除く) を、コメントを空白に置き換えてから**トップレベルの文** (describe/it/fixtureSuite/htestSuite の呼び出し、const の宣言など) に分け、各文から到達する公開関数を求めた (`map2.mjs`)
   - import の別名、`import * as X` の `X.name`、トップレベルの補助関数・定数を経由する呼び出し、test/helpers の補助関数 (`makeRoc`・`robustFit` など) を経由する呼び出しも追う
   - **R との照合あり** = その関数に到達する文が fixture を読む文である (`loadFixture`・`htestSuite`・`fixtureSuite`・`randomSuite`・`referenceSuite`・`load*Fixture`・`test/fixtures/*.json` や `experiments/*.json` の import/readFileSync、またはそこから作った変数を参照する文)。mpmath の参照値も「参照あり」に数えた
   - 限界: 同じ describe の中に fixture の参照と自己整合の検査が混ざると「照合あり」になる (緩い側に倒れる)。数値を直書きした R の値 (コメントで「R の値」と書いてあるもの) は検出できないので個別に確かめた
3. **スキップ**: `it.skip`・`describe.skip`・`skipIf`・`todo`・`only` を grep し、さらに `hasFixture`・`existsSync` での条件付き登録と早期 return を探した
4. **緩い許容誤差**: 照合ありの文の中で `tolerance:`/`tol =`・`toBeLessThan(x)`・`close(..., x)`・`toBeCloseTo(v, d)` などの数値が 1e-8 を超えるものを拾った (`tol.mjs`)。同じ行か直前 2 行のコメント、it の題名の「within ...」を「理由あり」とした
5. **knownDifference / substitute**: 42 ファイルを実際に流して (`npx vitest run`、448 件すべて通過) 出力の「known differences」の数と理由を集め、差異 DB (`differences/entries/*.json`、948 項目) の `functions`・本文と突き合わせた (`kd.mjs`)
6. **端のケース**: 関数に到達する文が 1e±200〜300・2^±500・`MAX_VALUE`・`SCALES`/`expectScaleInvariant` を含むか、またはその文が読む fixture/実験の JSON にそうした値 (`e+300`・`e-300`・`"Inf"`・5e-324 など) があるかで「尺度」、退化 (定数・同順位・n = 1・空・特異・分離・NaN) の語を含むかで「退化」を判定した
7. **fixture と oracle**: oracle/*.R の `write_*fixture("名前")`・`"/out/名前.json"` を集めて test/fixtures の名前と照合し、動的な名前 (`paste0`) は個別に確かめた。全体のテストを fs の読み込みを記録するフックつきで流した (結果は 6 節)

---

## 1. R・参照値との照合のない公開関数

**数**: 852 (一意 848) のうち、テストのまったく無いもの **8**、テストはあるが R・参照値との照合が無いもの **36** (うち docs/r-functions.md で「not in R」と書かれたもの 27、R にあるもの 13)。さらに、R との照合が `experiments/*.json` (oracle の外、版の情報なし) だけのもの **39**。
全関数の表は末尾の付録 A。

### 1a. テストの無い公開関数 (8)

| 関数 | 入口 | R に | 中から使われる所 | 重さ |
|---|---|---|---|---|
| `genqInterval` | tests | 無し | metagen の tau² の区間 (間接に照合あり) | 中 |
| `heterogeneityIntervals` | tests | 無し | metagen・netmeta・metaother の H/I² 区間 (間接) | 中 |
| `shewhartRules` | descriptive | qcc の `shewhart.rules` | qcc の違反の判定 (間接)。単独の引数 (`lcl`,`ucl`,`runLength`) は未検査 | 中 |
| `easterSunday` | timeseries | 無し | `easter` (間接) | 低 |
| `kpssStatistic`・`kpssPValue` | timeseries | 無し (tseries の内部) | `kpssTest`・`ndiffs` (間接) | 低 |
| `minRootModulus` | timeseries | 無し | arima・autoArima・kalman の定常性の判定 (間接) | 低 |
| `ocsbCritical` | timeseries | 無し | `ocsbTest` (間接) | 低 |

いずれも `@example` も無い (docExamples でも動かない)。
**直し方**: 公開を続けるなら各 1 本の直接のテスト (`shewhartRules` は qcc の fixture から、他は中で使う関数の fixture の値を手で再現) と `@example` を足す。公開する必要が無ければ入口から外す。

### 1b. テストはあるが R・参照値と照合していない (36)

| 関数 | テスト | 内容 | 重さ |
|---|---|---|---|
| `pmvnorm`・`pmvt`・`qmvnorm`・`qmvt` (distributions) | emmeans123edge:284-300 | 閉じた式 (独立の 2 次元)・`qtukey` との関係・`qmvnorm(0.95)` を 2.236 と 1e-3 で比べるだけ。mvtnorm の fixture が無い。emmeans の mvt 調整・tests128 で R の値と間接に照合 (1e-3 程度) | **高** (R にある主要な関数で、`abseps`・`maxpts`・`sigma`・`tail` の検査も無い) |
| `SSasymp`・`SSasympOff`・`SSasympOrig`・`SSbiexp`・`SSfol`・`SSfpl`・`SSgompertz`・`SSlogis`・`SSweibull` (regression) | optim131selfstart:50-80 | 勾配を数値微分と比べるだけ。R の値と照合しているのは `getInitial` と nls の当てはめだけ | 中 (R の `SSlogis(x, ...)` の値と `gradient` 属性は fixture にしやすい) |
| `nknotsSmspl` (smoothing) | smooth130spline:47 | 直書きの表 `[49, 49, 62, ...]` (題名は「R's table」、出典の記録なし) | 低 |
| `binomDiffEquivalenceTest` (tests) | equivalence:121- | 独立に書いた score 方程式と比べる自己整合。R に無い (D0500) | 低 (方針どおり。双対の `binomDiffCI` とは照合あり) |
| `rarcsine` (distributions) | extradist:128 | 分布関数との適合。R に無い (コメントあり) | 低 |
| `fromRows`・`toRows` (descriptive) | dataRows 他 | データの形の変換。R に無い | 低 |
| `setWarningHandler` (3 入口) | warningHandler・htestWarnings | 仕組みの検査 | 低 |
| plot の 16 関数 (`acfPlotData`・`boxplotData`・`coefPlotData`・`densityPlotData`・`ecdfPlotData`・`forecastPlotData`・`histPlotData`・`lmDiagnosticsData`・`predictionBandData`・`qqPlotData`・`rocPlotData`・`blandAltmanPlotData`・`cusumPlotData`・`ewmaPlotData`・`qccPlotData` ほか) | plot・plotEdge121・quality128 | もとの関数の結果の並べ替えとして検査 (R の描画は値を返さないと明記)。`boxplotData` の `doConf`・`doOut`、`histPlotData` の `breaks` などは `boxplot.stats`・`hist` の値と比べられるが、fixture は plotdata/plotstats の一部だけ | 低〜中 |

### 1c. 重要なオプションの未照合 (候補)

`checkOptions` の生成済みの鍵 (`src/**` の `*_KEYS`、570 関数・1845 鍵) のうち、**照合ありのテストファイルにも fixture/実験の JSON の鍵にも現れない**もの 39 鍵 (33 関数)。照合ありのテストファイルに名前の出ないものまで広げると 187 鍵 (106 関数) だが、fixture の引数を機械的に渡す suite が多いので誤検出を含む。

確度の高いもの:
- `pmvnorm`・`pmvt`・`qmvnorm`・`qmvt` の `abseps` (と `maxpts`・`sigma`・`tail`)
- 数値微分 `grad`・`jacobian`・`hessian` の `zeroTol` (と `eps`・`d`・`r`)、`nlm` の `steptol` (と `fscale`・`ndigit`)、`uniroot` の `fLower`・`fUpper`、`integrate` の `absTol`
- `forecastEts` の `npaths`、`ndiffs`・`nsdiffs` の `maxD`、`stlm` の `etsModel`、`tsclean` の `replaceMissing`・`iterate`、`tsoutliers` の `iterate`
- `mleProfile` の `which`・`maxsteps`、`dummyCoef` の `useNa`、`clmNominalTest`・`clmScaleTest` の `scope`、`clmmPredict` の `conditional`
- `icc` の `r0`、`pearsonTest` の `nClasses`、`regtest` の `retFit`、`rfree1way` の `strataRatio`、`predictRmaMv` の `gamma2Levels`、`netleague` の `bracket`・`separator`
- `pretty` の `shrinkSml`、`bs` の `warnOutside`
- plot の `boxplotData` (`doConf`,`doOut`)、`lmDiagnosticsData` (`idN`,`cookLevels`)、`funnelPlotData` (`contourCentre`)、`labbePlotData` (`plim`)、`biplotData` (`variableNames`)

**重さ**: 中 (`abseps`・`steptol`・`zeroTol`・`maxD` は結果を変える)、表示用のものは低。**直し方**: 既存の R の実験に 1 ケースずつ足す (同じ oracle で値を取る)。

### 1d. R の値が `experiments/*.json` だけにある関数 (39)

`rsmirnov`、`glmCovratio`・`glmDfbeta`・`glmDfbetas`・`glmDffits`・`glmInfluence`・`lmCovratio`・`lmDfbetas`・`lmDffits`、`alias`・`dummyCoef`・`mleProfile`・`proj`、`princompPredict`、`bandwidthKernel`・`convolve`・`dfKernel`・`kalmanLike`・`kalmanRun`・`kalmanSmooth`・`kernapply`・`kernel`・`kernelCoefficients`・`kernelValue`・`makeArima`・`mvfft`・`nextn`・`specAr`・`specTaper`・`tsdiag`、`bs`・`periodicSpline`・`polySpline`・`pprPredict`・`predictBasis`・`smoothEnds`・`splineDesign`・`splineKnots`・`splineOrder`。

テストが読む experiments の JSON は 57 本 (文字列で書かれたもの)。`r_version`・`generated` が無く、`npm run oracle` で作り直せない。`experiments/` に対応する `.R` が見当たらないもの: `optim131-mle1..4`・`ts132-structts1..4`・`tsmeta120-tsedge2..5` (名前の付け方が「1..4」で、実際の台本名と対応が取れない)。CONTRIBUTING の「fixture は oracle/*.R が test/fixtures に書く」と食い違う。
**重さ**: 中。**直し方**: CONTRIBUTING に「1.29.0 以降は実験の JSON も照合元にする」と規則を書き、各 JSON に R の版と生成元の台本名を入れる (または test/fixtures に移す)。

---

## 2. スキップされたテスト (38 件)

**すべて `test/thresholds.test.ts:4801` の `it.skip` 1 か所**から出ている。表 `ENTRIES` のうち `skip:` を持つ 38 項目 (方式の切り替わる境目のうち、検査しない理由のあるもの) が、題名に理由をつけてスキップとして登録される。他に `describe.skip`・`skipIf`・`todo`・`only` は 0。

全体の傾向:
- **理由の中身はおおむね今も妥当** (「両側とも 0」「開始値だけで答えは同じ」「到達しない」「作業量の上限」)。テストではなく「検査しない境目の記録」なので、スキップとして数えるより `it` で理由の文を確かめる形のほうが誤解が少ない
- **問題: `where` の行番号の多くが古い**。`where` は「file:line (最後に変えた時点)」で、テストは中身を確かめない。HEAD の該当行を見ると、空行・コメント・無関係な行を指すものが少なくとも 18 件ある (下の表の「ずれ」)。理由が今も当てはまるかを人が追えない。**重さ: 中**。**直し方**: 行番号の代わりに条件の一部の文字列 (例 `"lx0 > 709.79"`) を持たせ、テストでその文字列がファイルにあることを確かめる

| 行 | where | 理由 (要約) | 行番号 | 妥当か |
|---|---|---|---|---|
| 526 | special/igami.ts:108 | |1 - w/a| < 1e-6 は p > 1/2 でしか成り立たず、次の判定が同じ w を返す | 合う | 妥当 |
| 702 | special/incbet.ts:919 | Temme の m ≥ 25 が a, b ≥ 25 を含むので近道だけ | ずれ (`return r[0] + r[1]`) | 妥当 |
| 913 | special/incbetLargeA.ts:226 | x が 1 に丸まる所以外は到達しない | 合う | 妥当 (3944 行と extremeParameters で値を検査) |
| 967 | special/beta.ts:61, :122 | 到達しない (lbetaAsymp は a > 1e6 が必要) | 合う | 妥当。**到達しない枝なら src から消すか assert にする** (低) |
| 1178 | special/gamma.ts:52 | **死んだコード: `stirfXsf` と `MAXSTIR` はどこからも呼ばれない** | 1 行ずれ (53) | 理由は今も正しい。**src の死んだコードを消すべき** (低) |
| 1913 | distributions/nbeta.ts:308, :296 | W の分布関数、両側の丸めまで | :296 が空行 | おそらく妥当、要確認 |
| 2000 | nbeta.ts:284, :285, :296 | 小さな b の閉じた形 | ずれ (コメント・空行) | 要確認 |
| 2011 | nbeta.ts:514, :551 | 積分の停止則 | ずれ | 妥当 (作業量) |
| 2021 | nbeta.ts:667, :868 | nchisq.ts:658 と同じ探索 | ずれ (引数の検査の行) | 要確認 |
| 2098 | internal/poissonMixture.ts:455 | LONG_WALK の再起動は入力で動かせない | 合う | 妥当 |
| 2140 | poissonMixture.ts:170, :384 | 指数が 3 以上離れると 0、2^53 超で打ち切り | 合う | 妥当 |
| 2343 | internal/invert.ts:105 | Halley/Newton の選択は経路だけ | 合う | 妥当 |
| 2670 | distributions/nchisq.ts:600 | Chernoff 限界の 2 形は同じ | ずれ (コメント) | 妥当 |
| 2680 | nchisq.ts:626 | Newton の受け入れ判定 | ずれ (空行) | 妥当 |
| 2690 | nchisq.ts:652 | Newton の開始値だけ | ずれ | 妥当 |
| 2723 | nchisq.ts:506 | x0 e^v を log から作るだけ | ずれ | 妥当 |
| 2904 | distributions/nt.ts:115 ほか 6 か所 | 積分の各点の同値な形 | ずれ (コメント・空行) | 妥当 |
| 3052 | nt.ts:828 | |δ| > 1e145 でしか範囲に入らない | 合う | 妥当 |
| 3062 | nt.ts:414 | 誤差限界で決まる (issue66 で Rmpfr と照合) | 合う | 妥当 |
| 3072 | nt.ts:193, :306, :624, :801, :807 | 同じ量の別の形 | 合う | 妥当 |
| 3082 | nt.ts:615, :976 | double の範囲外では使わない | 合う | 妥当 |
| 3249 | nt.ts:716 | df = 5e-324 の 1 点だけ | ずれ | **テストに直せる**: `pt(x, 5e-324)` と `pt(x, 1e-323)` が等しいことを 1 行で確かめられる (低) |
| 3257 | distributions/t.ts:137, :159, :237 | t = ∞ の極限と開始値 | ずれ (`}` など) | 妥当 |
| 3388 | special/incbet.ts:75 | 境目として到達しない | 合う | 妥当 |
| 3854 | special/igam.ts:306 | 両側とも 0 | ずれ (`break`) | 妥当 |
| 3889 | special/loader.ts:428 | 両側とも 0 | ずれ (実際は :431/:444) | 妥当 |
| 3908 | loader.ts:448 | 両側とも 0 | ずれ (実際は :477 の `expLogDD`) | 妥当 |
| 3944 | incbet.ts:934 ほか | 他の方式が NaN になる所だけ (extremeParameters で値を検査) | 合う | 妥当 |
| 3962 | distributions/beta.ts:215 | 開始値だけ | ずれ (実際は :235) | 妥当 |
| 3970 | distributions/negbinomial.ts:137 | 分位点が double を超える | ずれ (実際は :210) | **テストに直せる** (∞ を返すことの 1 点の検査) |
| 3986 | distributions/tukey.ts:511 | 積分の log が M の丸めより小さい | ずれ (コメント) | 妥当 |
| 3998 | tukey.ts:150 ほか | 作業量と探索経路 | ずれ | 妥当 |
| 4158 | distributions/t.ts:220 | 分位点が最大の double を超える | ずれ (実際は :226) | **テストに直せる** (±∞ の 1 点の検査) |
| 4226 | distributions/lognormal.ts:126 | R と同じ不連続 (fixture の dlnorm(1e-100, -100, 3) = 0 で検査済み) | 近い | 妥当 |
| 4281 | distributions/weibull.ts:46 | 両側同じ値 | 要確認 | 妥当 |
| 4291 | weibull.ts:85 | 両側とも 0 | 要確認 | 妥当 |
| 4546 | internal/invert.ts:54, :67 | 探索の中の残差の切り替え (extremeAccuracy の qgamma で検査) | 合う | 妥当 |
| 4619 | distributions/nbeta.ts:860 | 探索の開始値だけ | 合う | 妥当 |

### 2b. スキップとして数えられない条件付きの省略

| 場所 | 内容 | 重さ | 直し方 |
|---|---|---|---|
| test/htest-basic.test.ts:195-505 (18 か所)、bessel:27、psigamma:10、choose:9、multinom:14 | `if (hasFixture(name))` で R との照合を登録。fixture は今すべて存在するが、消えたり名前が変わったりすると**照合が黙って消えて全部通る** | 中 | `hasFixture` の分岐を外す (fixture が無ければ読み込みで失敗させる)。mpmath だけで済ませた時代の名残 |
| test/audit.test.ts:45、audit_q.test.ts:24 | `if (existsSync(path)) referenceSuite(...)` 同上 | 低 | 同上 |
| test/rest133powerfree1way.test.ts:63-65 | 実験の JSON が無い・空なら `return` して通る (ファイルはコミット済み) | 低 | 早期 return を外す |

---

## 3. 緩い許容誤差 (R との照合で 1e-8 より緩いもの)

**数**: 照合ありの文の中で 496 か所 (78 ファイル)。1e-8〜1e-6: 98、1e-6〜1e-4: 214、1e-4〜1e-2: 137、1e-2 以上: 47 (このうち `tol: 0.5` などの引数や 0.95 などの水準の誤検出を含む)。同じ行か直前のコメントに理由があるのは 75 か所だけ。ただし多くのファイルは**先頭のコメントにまとめて理由** (R の最適化の停止の許容誤差、R の乱数による誤差) を書いているので、「理由なし」は「その行に理由が無い」の意味。全件は `scripts/tol.json`。

反復で解くモデル (nls・mle・ordinal・meta・coxme・structTS・glmnet など) では、R 自身が 1e-6〜1e-4 程度で止まるので緩い許容誤差は避けられない。問題は (a) 理由がその行に無い、(b) R の停止点より正確な値 (rStats.js の値や厳しく解き直した R) と比べる仕組みが一部 (regression18-oracle-all の `closeWithROracleUncertainty`) にしか無いこと。

### 3a. 1e-3 以上で特に気になるもの (実際に R の値と比べている箇所を手で選んだ)

| 場所 | 値 | 比べるもの | 理由の記載 | 重さ |
|---|---|---|---|---|
| test/glmerAgq.test.ts:321 | `toBeCloseTo(-92.0, 0)` (±0.5) | AGQ 2 点の logLik | なし | 中 |
| test/rest133ppr.test.ts:18-28 | 0.05・0.1・0.01 | ppr の gof・方向 | 先頭と題名にあり (SMART がデータの順序に敏感) | 低 |
| test/rest133powerfree1way.test.ts:42-48 | 0.003〜0.03 | R のシミュレーションの検出力 | describe の題名に「約 1 %」 | 低 (R がシミュレーション) |
| test/rest133powerfree1way.test.ts:68-76 | 0.001〜0.002 | 長い R の実行 | 一部 | 低 |
| test/optim131polyroot.test.ts:42, 44 | 0.1、1e-3 | 重根の polyroot | なし (重根は条件が悪いのは当然だが書いていない) | 低 |
| test/emmeans123.test.ts:169-171, 275-276, 414-416 | 1e-3 絶対、0.006、相対 0.05 | mvt の p 値、df2、F | 169・275・416 にあり、171・276・414 になし | 中 (R の pmvt の乱数誤差なら、同じ値を mpmath/格子で厳密に求めた参照と比べられる) |
| test/emmeans124.test.ts:107 | 1e-3 絶対 | F 比 | なし | 中 |
| test/forecastArima.test.ts:27 | se の 1e-2 倍 | 係数 | あり | 低 |
| test/forecastSimple.test.ts:258 | 1e-3 | ts_z24 の予測平均 | なし | 中 |
| test/formula122.test.ts:149 | 1e-3 (確率は 1e-4) | multinom の係数 | なし | 中 (nnet の停止。rStats.js の最適値と比べる形にできる) |
| test/formula122edge2.test.ts:163 | 5e-3 | multinom の係数 | なし | 中 |
| test/guide05.test.ts:66、guide09.test.ts:28, 31、guide11.test.ts:58, 74 | 1e-3〜0.03 | 手引きの例 | なし | 低 |
| test/meta127.test.ts:89-90, 156, 169, 179-181, 235-238 | 1e-3〜1e-2 (`rel` の第 3 引数は分母の下限で、実際の比較は `tol` = 2e-5 程度) | rma.mv | 82 行にあり (R の nlminb は最適点の近くで止まる) | 低 (誤検出に近い) |
| test/meta127edge.test.ts:202 | 1e-3 | PLO の beta | なし | 中 |
| test/optim131mle.test.ts:36, 59-60, 69 | 1e-3 | vcov (R の数値ヘッセ行列)、spline の区間 | 63 行にあり、36 行になし | 低 |
| test/optim131nlm.test.ts:24, 36 | 2e-3、1e-3 | nlm のヘッセ行列 | 24 にあり | 低 |
| test/survival126.test.ts:131, 216, 218 | 1e-3、1e-3、1e-2 | coxme の境界の分散、frailty の θ | 128 行の題名に一部 | 中 (218 の 1e-2 は大きい) |
| test/timeROC.test.ts:81 | 1e-3 | sd | なし | 中 |
| test/timeROC.test.ts:156 | 0.1 | 漸近と厳密の sd の比 | なし | 低 (R と比べていない) |
| test/ts132structts.test.ts:27, 67 | 1e-3 絶対 | 残差、平滑化の分散 | 27 にあり | 低 |
| test/tests128.test.ts:134 | 1e-3 絶対 | frdManyOneNemenyi の p 値 | 題名にあり (R の pmvnorm) | 低 |
| test/mediationProcedures.test.ts:80, 82、mediationEdge.test.ts:54 | 0.15 sd、0.03 | モンテカルロ | 先頭にあり | 低 |
| test/edge116117Third.test.ts:56 | 0.03 | 3 回の平均 | あり | 低 |
| test/review18.test.ts:9 | `toBeCloseTo(-1e308 ln2, -300)` (相対 7e-9) | dnbinom の log | なし | 低 |
| test/nls.test.ts:466 | `toBeCloseTo(210, 0)` | 15 万点の nls | なし (R と比べていない) | 低 |

### 3b. 1e-6〜1e-3 が多く理由が行に無いファイル

ordinal125 (31 か所、うち理由なし 29)、guide05 (16/16)、meta127 (16/12)、survival126 (16/15)、optim131mle (13/11)、meta127edge (12/10)、forecastSimple (11/8)、guide09 (11/7)、multinomEdge (10/10)、regression117Edge (10/9)、multinomreg (9/9)、optim131edge (9/9)、ts132structts (9/6)、guide03・guide04 (8)、formula122 (6/6)、optim131nlm (6/6)、rest133free1way2 (6/5)、rest133aov:51-53 (5e-4)、grubbsTest:121-122 (5e-4)、polr:152 (5e-4)、meta:71-72 (1.3e-4・5e-4)、rlm:326, 329 (1e-4)。

**重さ**: 中 (全体として)。**直し方**: (1) ファイルごとに「なぜこの許容誤差か」を 1 行ずつ書く (R の停止の許容誤差 reltol など、出典の数値つき)。(2) 反復で解くモデルは、regression18-oracle-all の `closeWithROracleUncertainty` のように R を厳しい許容誤差で解き直した値 (「tight」) を fixture に持たせ、それと 1e-8 程度で比べる。

---

## 4. knownDifference / substitute と差異のデータベース

**数**: テストの中の `knownDifference`/`substitute` は 38 ファイル・87 か所 (`substitute` 43)。suite 単位で 85 個。実行すると 448 件すべて通り、known differences は 197 行出力された。

### 4a. 差異 DB に見当たらないもの

DB の `functions` と本文 (英語) を関数名・理由の語句で検索した。ほとんどは別名 (R の関数名・パッケージ名) で DB にあった (例: epiR → D0661/D0662、exact2x2 → D0664/D0665、simulate.p.value と B = 0 → D0439/D0590、C locale → 「Character group labels」の項)。見当たらなかったのは次の 2 件。

| 場所 | 理由の文 | 重さ | 直し方 |
|---|---|---|---|
| test/htest-basic.test.ts:419-431 (ansariTest、実行で 3+3 件) | "R's exact Ansari-Bradley probabilities carry rounding (the values here agree with exact counts)" (最大 8.8e-9 相対) | 低〜中 | DB の「R が不正確」の節に 1 項目 (ansari.test の正確分布の丸め) を足す |
| test/gamma.test.ts:7 `nearOne` (qpois・qbinom・qbeta などで使用、beta.test.ts:39, 58 も同様)、rank.test.ts (qsignrank 11 件、qwilcox 12 件) | "p is close to 1 and R's comparison is decided by rounding" / "R's decision is determined by rounding" | 低 | 差異というより「R の答えも正しい境目」。DB の「Comparisons with R in the tests」の項 (D0517) に追記する |

### 4b. 一度も働かない knownDifference (理由がもう当てはまらない疑い)

実行で除外が 0 件だったもの:
- test/nbinom.test.ts:63 `qgeom` の `knownDifference: nearOne` — 0 件
- test/specialextra.test.ts:71 `erfcinv` の `refDifference("erfcinv")` — 0 件 (pracma の erfcinv は loses digits しない)
- test/extradist.test.ts:115-117 の `darcsine_regions` など (mpmath の領域の fixture) — 0 件
- test/random.test.ts:33, 44 (`rother` の rlogis 負の scale、`rnbinom` の size = Inf): `randomSuite` は known の数を**集めるが出力しない** (test/helpers/random.ts:80-122) ので、働いたかどうか分からない

**仕組みの問題 (中)**: `distributionKnown.ts` は「使われなくなった項目でテストが失敗する」が、`knownDifference`/`substitute` には同じ仕組みが無い。R の版が変わったり実装を直したりして当てはまらなくなった理由が残り続ける。
**直し方**: suite ごとに「除外の数が 0 なら失敗」(または `expectKnown: true` の宣言) を helpers/suite.ts・htest.ts・random.ts に足す。`randomSuite` は `known` を `console.log` に含める。

### 4c. 差異 DB からテストへの参照

DB の本文・links・evidence に書かれた `test/...`・`experiments/...` のパス 95 個はすべて存在する (問題なし)。

---

## 5. 端のケースの検査の無い公開関数 (領域ごと)

判定は 0 節の 6 (テストの文か、その文が読む JSON に極端な尺度があるか、退化の語があるか)。一意の 848 のうちテストのある 840 について:
- **尺度の検査が見当たらない: 221**、**退化の検査が見当たらない: 114**、**どちらも無い: 54**

| 領域 | 関数の数 | 尺度なし | どちらも無い (関数名) |
|---|---|---|---|
| special | 25 | 2 (`erf`、`log1mexp`) | `log1mexp` |
| distributions | 127 | 14 (`pmvnorm`・`pmvt`・`qmvnorm`・`qmvt`・`pbirthday`・`qbirthday`・`psmirnov`・`qsmirnov`・`rsmirnov`・`rWishart`・`rarcsine`・`sample`・`nextRNGSubStream`・`setWarningHandler`) | `nextRNGSubStream` |
| tests | 249 | 37 | `boschlooTest`、`dscfAllPairsTest`、`dunnettTest`、`kappamFleiss`、`kwAllPairsDunnTest`、`kwManyOneDunnTest`、`manyOneUTest`、`metapropGlmm`、`powerFree1wayTest`、`rfree1way` |
| linalg | 42 | 11 | `add`、`subtract`、`multiply`、`divide`、`diag`、`matrix`、`kronecker`、`chol2inv` |
| descriptive | 71 | 39 (`median`・`quantile`・`mad`・`IQR`・`fivenum`・`cumsum`・`cumprod`・`range`・`geometricMean` など。descriptive の fixture に極端な値が無いため) | `completeCases`、`ewmaSmooth`、`ppoints` |
| numerics | 19 | 0 | — |
| mixed | 21 | 3 | `clmmAnova`、`coxmeAnova`、`coxmePredict` |
| regression | 85 | 38 (`geeAnova`・`geePredict`・`geeQIC`・`geeSummary`・`geeVcov`・`glmnetCoef`・`glmnetPredict`・`cvGlmnet`・`multinomAnova`・`multinomConfint`・`multinomPredict`・`multinomSummary`・`multinomVcov`・`polrAnova`・`polrConfint`・`mle`・`mleConfint`・`loglmAnova`・`betaregResiduals` など。当てはめ本体は検査済みで、付随の関数が抜けている) | `SSasymp`・`SSasympOff`・`SSasympOrig`・`SSbiexp`・`SSfol`・`SSgompertz`、`mleSummary`、`modelTables`、`proj`、`seContrast`、`polrVcov` |
| multivariate | 25 | 12 (`ca`・`caCoord`・`caSummary`・`mjca`・`princomp`・`princompPredict`・`princompSummary`・`cov2cor`・`covWt`・`mahalanobis`・`promax`・`varimax`) | — |
| timeseries | 97 | 42 (`stl`・`mstl`・`decompose`・`forecast`・`naive`・`snaive`・`croston`・`tsCV`・`kalmanRun`・`kalmanSmooth`・`kalmanForecast`・`arimaSim`・`armaAcf`・`mvfft`・`tsFilter` など) | `arima0`、`boxCox`、`invBoxCox`、`diffinv`、`forecastStlm`、`stlm`、`seasadj`、`runsTest` |
| smoothing | 25 | 14 (`loess`・`predictLoess`・`anovaLoess`・`loessSmooth`・`ppr`・`pprPredict`・`polySpline`・`splineKnots` など) | `nknotsSmspl`、`predictSmoothSpline`、`smoothEnds` |
| causal | 13 | 2 (`matchWeights`、`trimWeights`) | `matchWeights` |
| plot | 29 | 5 | `blandAltmanPlotData`、`coxphForestData`、`cusumPlotData`、`ewmaPlotData`、`qccPlotData` |
| emmeans | 12 | 0 | — |

注意: 判定は語と数値の有無だけなので、退化の検査が実際は弱いもの・逆に別の名前の変数で尺度を回しているものを取り違えることがある。上の「どちらも無い」の 54 は手で数件確かめ、少なくとも `pmvnorm` 系・`SS*`・`loess`・`kalman*`・`dunnettTest`・`kwAllPairsDunnTest` はその通りだった。
**重さ**: 中 (R の照合の無い関数・付随の関数に集中している)。**直し方**: CONTRIBUTING の「端のケース」の軸 (尺度・ずらし・退化・大きな n・重み・同順位) を、上の関数に `test/helpers/scaleInvariance.ts` の `expectScaleInvariant` で 1 行ずつ足す。付随の関数 (summary・predict・vcov・anova) は本体の端のケースの fit を再利用すれば安い。

---

## 6. fixture と oracle の対応

- test/fixtures: 593 ファイル = 基本 426 + `.mpmath`/`.ref`/`.scipy` 167。`.mismatch.json` (作業用) はコミットされていない (問題なし)
- oracle/*.R (先頭が `_` でないもの) 202 本

### 6a. 生成元の oracle が無い fixture

動的な名前 (`paste0("d", name)` の extradist、descriptive の `basic(...)`・`for (fn in c("cumsum", ...))`、`corMatrix`) を除くと、本当に生成元の無いものは次のとおり。

| fixture | 状況 | 重さ | 直し方 |
|---|---|---|---|
| `metaRma.json`・`metaEgger.json`・`metaEscalc.json`・`metaIntervals.json` (test/metaAnalysis.test.ts が読む) | 2026-11-17 の `82d01390` で oracle/meta.R が作ったが、1.20.0 (`433d54bd`) で meta.R が書き直されて `meta.json` だけを書くようになった。**この 4 本は今の oracle では作り直せない** (`npm run oracle -- meta` で消えはしないが更新もされない) | 中 | 旧 meta.R の `run_cases(...)` の部分を `oracle/metaRma.R` などとして戻す (git の `82d01390:oracle/meta.R` にある) |
| `nls-stage3.json` | NIST StRD の認証値 (R ではない)。生成の台本も出典の記録も JSON の `source` 以外に無い | 低 | CONTRIBUTING か fixture の先頭に「NIST StRD、手で写した」と書く |
| `jstat-api.json` | scripts/jstat-guide.mjs が作る (R ではない) | 低 | 問題なし (記録だけ) |
| `iris.json`・`mtcars.json` | データセット。生成元なし | 低 | 生成の 1 行を oracle に置く |

### 6b. fixture を作らない oracle

`demo.R`・`demoplots.R` (デモ用の `/demo/*.json` を書く。問題なし)。`extradist.R` は動的な名前で書く (問題なし)。テストの読まない fixture、fixture の無い oracle は無かった。

### 6c. テストが読まない fixture

全体のテスト (753 ファイル) を、fs の読み込み (`readFileSync`・`readFile`・`fs.promises.readFile`) を記録するフック (`NODE_OPTIONS=--import scripts/fshook.mjs`) をつけて流した。**test/fixtures の 593 ファイルはすべて実行中に読まれた** (`.ref.json` は `loadFixture` が、`.mpmath.json` は `referenceSuite` が読む)。読まれない fixture は 0。experiments の JSON は 92 本が読まれた。

---

## 7. その他の問題

### 7a. 壁時計の時間を測るテスト (CI で不安定) — 高

- **test/distributionProperties.test.ts (test/helpers/properties.ts:627-640)**: 1 回の呼び出しが `timeLimitMs` (既定 1000 ms) を超えると "time" の違反として失敗する。CI で落ちた検査。乱数で選ぶ数千回の呼び出しのうち 1 回でも GC・他のプロセスで 1 秒を超えると落ちる。`distributionKnown.ts` の "time" は除外の分類にあるだけで、実行機の速さを考えていない
- 他に `performance.now()`/`Date.now()` で経過時間を上限と比べるテストが **48 ファイル・約 55 か所**。特に上限が小さいもの (実行機の負荷で簡単に超える):
  - 50 ms: extremeAccuracy:328
  - 100 ms: extremeAccuracy:561, 568, 609, 622, 630、issue123_rev:28、issue72_rev:24、rev12:52, 65、rev25:9、rev45:9、rev47:12, 36
  - 200 ms: review47:91、review52:35、review59:101
  - 500 ms: extremeAccuracy:637、review47:112、review49:51、review57:50
  - 1000 ms: locationScaleExtremes:101、review45:42、review46:32
- HANDOFF (3080 行付近) の教訓「時間を測るテストの上限は実行機の速さでなく設計上の上限で決める」(boschloo で 3 s → 10 s) が、上の小さい上限には適用されていない
- **実際に落ちた**: この点検で全体のテストを流したとき (2026-12-02 04:49-04:57、他のセッションが同時に vitest を 2 本流していて負荷が高かった)、7215 件中 **4 件が失敗** (38 件スキップ)。すべて負荷による時間切れで、実装の誤りではない
  - test/extremeAccuracy.test.ts:637 (qtukey/ptukey、nranges = 2): 520 ms > 上限 500 ms
  - test/equivalence.test.ts "is dual to binomDiffCI at 1 - 2 alpha": 151 s で testTimeout (120 s) 超え
  - test/tdroc119Edge.test.ts "small adjusted p-values keep their relative accuracy": 161 s で時間切れ
  - test/regression18-edge.test.ts "fits 100000-row rq, GEE, and 20-predictor glmnet workloads and records elapsed time": 123 s で時間切れ
  - ほかに 40 s を超えたもの: autoArima "usacc_full" 241 s (専用の timeout で通過)、mixedConfint 77 s、statsTs の sunspot/lakehuron/lh mle 43〜74 s、tsEdge120 48〜70 s、glmnet 43 s、tests128 41 s。重いテストは負荷のある実行機 (CI) で testTimeout に近づく
- **直し方**: (1) 「止まらない」ことの検査は時間でなく反復回数・表の大きさ (`needs too large a table` の RangeError と同じ考え方) で確かめる。(2) 時間で確かめるなら、開始時に基準の計算を測って倍率をかける (実行機の速さで割る) か、`RSTATS_TIME_FACTOR` のような環境変数で CI だけ緩める。(3) distributionProperties の "time" は 5 s (fuzz 台本の既定と同じ考え方) にするか、違反を 2 回測って両方超えたときだけ報告する

### 7b. 失敗しえない検査

| 場所 | 内容 | 重さ | 直し方 |
|---|---|---|---|
| test/emmeans123edge.test.ts:273 | `for (...) if (...) expect(true).toBe(true)` — 何も確かめていない。題名は「他の群は単独で調整」で、本来は g1 の対比の p 値や調整の数を確かめるはず | 中 | 該当行の p 値が NaN でなく、調整の族の大きさが 1 であることなどを確かめる |
| test/htest-basic.test.ts の `if (hasFixture(...))` 22 か所ほか (2b 節) | fixture が消えると照合が消えて通る | 中 | 2b 節 |
| test/rest133powerfree1way.test.ts:63-65 | ファイルが無い・空なら return | 低 | 2b 節 |
| test/helpers/random.ts:80-122 | `known` を集めるが出力も検証もしない | 低 | 4b 節 |

### 7c. thresholds.test.ts の `where` が古い — 中

2 節のとおり。38 項目のうち少なくとも 18 項目で行番号がずれている。スキップでない項目にも同じ欄があり、`describe` の題名に使われるので、テスト名からソースの場所に飛べない。

### 7d. 死んだコード (テストの記録から分かったもの) — 低

`src/special/gamma.ts:25, 53` の `MAXSTIR`・`stirfXsf` はどこからも呼ばれない (thresholds.test.ts:1178 の理由のとおり、grep でも確認)。

### 7e. その他 (低)

- 同じファイルの中で同じ題名の `it` が 7 組ある (equivalence の "gives the documented example"・"rejects input without a defined result (choice 16)"、lmerReport014、numberLevels、plotstats の "edge cases as R"、qccbt118Edge の "errors"、rest133tukey の "R's fixtures")。describe は違うので動作上の問題は無いが、失敗の報告で区別しにくい
- テストファイルの中身が同一のものは無い (md5 で確認)。`revNN` と `reviewNN` は別の内容 (改訂版と初版)
- CONTRIBUTING は「R 4.5.2 の Docker イメージ」を書くが、fixture の多くは R 4.6.2 (2026-10-29) で作られ、テストの理由の文にも「R 4.6.2」とある (wilcox.test.ts:198 など)。CONTRIBUTING の記述は 1.0.0 までの説明として正しいが、今の版がどれかが読み取りにくい

---

## まとめ (数)

| 項目 | 数 |
|---|---|
| 公開関数 (一意) | 848 (852) |
| 全体のテストの実行 (負荷が高い状態) | 7215 件、通過 7173、失敗 4 (すべて時間)、スキップ 38 |
| テストの無いもの | 8 |
| R・参照値との照合の無いもの | 36 (うち R にある関数 13: `pmvnorm` 系 4、`SS*` 9 ほか) |
| R の値が experiments の JSON だけ | 39 |
| 照合の無い重要なオプション (確度の高いもの) | 39 鍵 / 33 関数 |
| スキップ | 38 (すべて thresholds.test.ts の `ENTRIES`、行番号のずれ 18 以上、テストに直せるもの 3) |
| 条件付きで照合が消えるもの | `hasFixture` 22、`existsSync` 3 |
| 緩い許容誤差 (照合の文の中、1e-8 超) | 496 (1e-3 以上 約 100、手で選んだ要注意 25 件) |
| knownDifference/substitute | 87 か所。DB に無い理由 2、働かないもの 3 (+ 出力されない randomSuite 2) |
| 端のケース | 尺度なし 221、退化なし 114、どちらも無し 54 |
| 生成元の無い fixture | 4 (metaRma・metaEgger・metaEscalc・metaIntervals) + R 以外の 4。読まれない fixture は 0 |
| 壁時計のテスト | 約 55 か所 / 48 ファイル (100 ms 以下 14) |
| 失敗しえない検査 | 1 (emmeans123edge:273) |

---

## 付録 A: 公開関数 → テスト → R・参照値との照合

列: 入口 | 関数 | 呼ぶテストファイルの数 | 照合ありのテスト (最初の 2 本) | 端のケース (尺度・退化)。判定の方法と限界は 0 節。

| 入口 | 関数 | テスト数 | 照合ありのテスト | 端 |
|---|---|---|---|---|
| special | `besselI` | 5 | bessel | 尺度・退化 |
| special | `besselJ` | 5 | bessel | 尺度・退化 |
| special | `besselK` | 5 | bessel | 尺度・退化 |
| special | `besselY` | 6 | bessel | 尺度・退化 |
| special | `beta` | 4 | special | 尺度・退化 |
| special | `choose` | 3 | choose | 尺度・退化 |
| special | `digamma` | 2 | psigamma | 尺度・退化 |
| special | `erf` | 3 | erf | —・退化 |
| special | `erfc` | 4 | erf | 尺度・退化 |
| special | `erfcinv` | 3 | specialextra | 尺度・退化 |
| special | `erfinv` | 2 | specialextra | 尺度 |
| special | `factorial` | 2 | choose | 尺度・退化 |
| special | `gamma` | 5 | special | 尺度・退化 |
| special | `gammainc` | 4 | specialextra | 尺度 |
| special | `lbeta` | 7 | special | 尺度・退化 |
| special | `lchoose` | 6 | choose, glmerAgq | 尺度・退化 |
| special | `lfactorial` | 2 | choose | 尺度・退化 |
| special | `lgamma` | 8 | glmerAgq, optim131mle 他1 | 尺度・退化 |
| special | `lgamma1p` | 2 | log1p | 尺度・退化 |
| special | `log1mexp` | 1 | log1p | — |
| special | `log1pexp` | 2 | log1p | 尺度 |
| special | `log1pmx` | 3 | log1p | 尺度・退化 |
| special | `perm` | 3 | specialextra | 尺度・退化 |
| special | `psigamma` | 1 | psigamma | 尺度・退化 |
| special | `trigamma` | 1 | psigamma | 尺度・退化 |
| distributions | `RNGkind` | 3 | random-kinds | 尺度 |
| distributions | `darcsine` | 4 | extradist | 尺度 |
| distributions | `dbeta` | 11 | audit, beta 他1 | 尺度・退化 |
| distributions | `dbinom` | 12 | audit, beta 他1 | 尺度・退化 |
| distributions | `dcauchy` | 5 | simple | 尺度・退化 |
| distributions | `dchisq` | 8 | gamma, nchisq | 尺度・退化 |
| distributions | `dexp` | 4 | simple | 尺度・退化 |
| distributions | `df` | 10 | beta, nf | 尺度・退化 |
| distributions | `dgamma` | 11 | audit, gamma 他1 | 尺度・退化 |
| distributions | `dgeom` | 4 | nbinom | 尺度・退化 |
| distributions | `dhyper` | 7 | hyper, review58 | 尺度・退化 |
| distributions | `dinvgamma` | 6 | extradist | 尺度・退化 |
| distributions | `distSummary` | 29 | extradist | 尺度・退化 |
| distributions | `dkumar` | 5 | extradist | 尺度・退化 |
| distributions | `dlaplace` | 7 | extradist | 尺度・退化 |
| distributions | `dlnorm` | 6 | simple | 尺度・退化 |
| distributions | `dlogis` | 4 | simple | 尺度・退化 |
| distributions | `dmultinom` | 6 | multinom | 尺度・退化 |
| distributions | `dnbinom` | 9 | audit, nbinom | 尺度・退化 |
| distributions | `dnorm` | 8 | special | 尺度・退化 |
| distributions | `dpareto` | 5 | extradist | 尺度・退化 |
| distributions | `dpois` | 9 | audit, gamma 他1 | 尺度・退化 |
| distributions | `dsignrank` | 2 | rank | 尺度・退化 |
| distributions | `dt` | 7 | audit, beta 他1 | 尺度・退化 |
| distributions | `dtriang` | 4 | extradist | 尺度・退化 |
| distributions | `dunif` | 2 | simple | 尺度 |
| distributions | `dweibull` | 7 | simple | 尺度・退化 |
| distributions | `dwilcox` | 6 | rank | 尺度・退化 |
| distributions | `getRandomSeed` | 7 | acf, mixedSimulate 他1 | 尺度・退化 |
| distributions | `mvrnorm` | 2 | mediationEdge, mediationProcedures | 尺度 |
| distributions | `nextRNGStream` | 2 | random-kinds | 尺度 |
| distributions | `nextRNGSubStream` | 1 | random-kinds | — |
| distributions | `parcsine` | 4 | extradist | 尺度・退化 |
| distributions | `pbeta` | 13 | audit, beta 他1 | 尺度・退化 |
| distributions | `pbinom` | 10 | audit, beta | 尺度・退化 |
| distributions | `pbirthday` | 2 | core129distributions, guide07 | —・退化 |
| distributions | `pbvnorm` | 6 | polycor, tdroc119Edge | 尺度・退化 |
| distributions | `pcauchy` | 4 | simple | 尺度・退化 |
| distributions | `pchisq` | 18 | audit, competingRisks 他7 | 尺度・退化 |
| distributions | `pexp` | 4 | htest-basic, simple | 尺度 |
| distributions | `pf` | 13 | audit, beta 他2 | 尺度・退化 |
| distributions | `pgamma` | 11 | audit, gamma | 尺度・退化 |
| distributions | `pgeom` | 6 | nbinom | 尺度・退化 |
| distributions | `phyper` | 9 | audit, hyper | 尺度・退化 |
| distributions | `pinvgamma` | 5 | extradist | 尺度・退化 |
| distributions | `pkumar` | 4 | extradist | 尺度・退化 |
| distributions | `plaplace` | 4 | extradist | 尺度・退化 |
| distributions | `plnorm` | 4 | simple | 尺度・退化 |
| distributions | `plogis` | 1 | simple | 尺度・退化 |
| distributions | `pmvnorm` | 1 | **なし** | —・退化 |
| distributions | `pmvt` | 1 | **なし** | —・退化 |
| distributions | `pnbinom` | 9 | audit, nbinom | 尺度・退化 |
| distributions | `pnorm` | 25 | audit, htest-basic 他8 | 尺度・退化 |
| distributions | `ppareto` | 5 | extradist | 尺度・退化 |
| distributions | `ppois` | 9 | audit, gamma | 尺度・退化 |
| distributions | `psignrank` | 3 | rank | 尺度・退化 |
| distributions | `psmirnov` | 2 | core129distributions, guide07 | —・退化 |
| distributions | `pt` | 13 | audit, beta 他3 | 尺度・退化 |
| distributions | `ptriang` | 5 | extradist | 尺度・退化 |
| distributions | `ptukey` | 9 | tukey-quantile, tukey | 尺度・退化 |
| distributions | `punif` | 5 | htest-basic, htestWarnings 他1 | 尺度 |
| distributions | `pweibull` | 3 | simple | 尺度 |
| distributions | `pwilcox` | 6 | rank | 尺度・退化 |
| distributions | `qarcsine` | 4 | extradist | 尺度・退化 |
| distributions | `qbeta` | 9 | audit_q, beta 他1 | 尺度・退化 |
| distributions | `qbinom` | 7 | audit_q, beta | 尺度・退化 |
| distributions | `qbirthday` | 2 | core129distributions, guide07 | —・退化 |
| distributions | `qcauchy` | 5 | simple | 尺度・退化 |
| distributions | `qchisq` | 12 | gamma, guide07 他2 | 尺度・退化 |
| distributions | `qexp` | 5 | simple | 尺度・退化 |
| distributions | `qf` | 8 | beta, nf 他1 | 尺度・退化 |
| distributions | `qgamma` | 10 | audit_q, gamma | 尺度・退化 |
| distributions | `qgeom` | 5 | nbinom | 尺度・退化 |
| distributions | `qhyper` | 8 | hyper | 尺度・退化 |
| distributions | `qinvgamma` | 4 | extradist | 尺度・退化 |
| distributions | `qkumar` | 4 | extradist | 尺度・退化 |
| distributions | `qlaplace` | 2 | extradist | 尺度・退化 |
| distributions | `qlnorm` | 5 | simple | 尺度・退化 |
| distributions | `qlogis` | 3 | simple | 尺度・退化 |
| distributions | `qmvnorm` | 1 | **なし** | —・退化 |
| distributions | `qmvt` | 1 | **なし** | —・退化 |
| distributions | `qnbinom` | 10 | nbinom | 尺度・退化 |
| distributions | `qnorm` | 18 | audit_q, plot 他6 | 尺度・退化 |
| distributions | `qpareto` | 4 | extradist | 尺度・退化 |
| distributions | `qpois` | 7 | audit_q, gamma | 尺度・退化 |
| distributions | `qsignrank` | 3 | rank | 尺度・退化 |
| distributions | `qsmirnov` | 2 | core129distributions, guide07 | —・退化 |
| distributions | `qt` | 12 | audit_q, beta 他2 | 尺度・退化 |
| distributions | `qtriang` | 5 | extradist | 尺度・退化 |
| distributions | `qtukey` | 7 | tukey-quantile | 尺度・退化 |
| distributions | `qunif` | 2 | simple | 尺度 |
| distributions | `qweibull` | 4 | simple | 尺度・退化 |
| distributions | `qwilcox` | 6 | rank | 尺度・退化 |
| distributions | `r2dtable` | 5 | random | 尺度・退化 |
| distributions | `rWishart` | 2 | core129distributions, guide07 | —・退化 |
| distributions | `rarcsine` | 1 | **なし** | —・退化 |
| distributions | `rbeta` | 5 | random-kinds, random | 尺度・退化 |
| distributions | `rbinom` | 6 | random-kinds, random | 尺度・退化 |
| distributions | `rcauchy` | 2 | random-kinds, random | 尺度・退化 |
| distributions | `rchisq` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rexp` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rf` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rgamma` | 5 | random-kinds, random | 尺度・退化 |
| distributions | `rgeom` | 5 | random-kinds, random | 尺度・退化 |
| distributions | `rhyper` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rinvgamma` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rkumar` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rlaplace` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rlnorm` | 2 | random-kinds, random | 尺度・退化 |
| distributions | `rlogis` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rmultinom` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rnbinom` | 4 | random-kinds, random | 尺度・退化 |
| distributions | `rnorm` | 16 | acf, optim131selfstart 他8 | 尺度・退化 |
| distributions | `rpareto` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rpois` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rsignrank` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `rsmirnov` | 1 | core129distributions | —・退化 |
| distributions | `rt` | 2 | random-kinds, random | 尺度・退化 |
| distributions | `rtriang` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `runif` | 46 | chisq, core129distributions 他10 | 尺度・退化 |
| distributions | `rweibull` | 5 | random-kinds, random | 尺度・退化 |
| distributions | `rwilcox` | 3 | random-kinds, random | 尺度・退化 |
| distributions | `sample` | 3 | random-kinds | —・退化 |
| distributions | `sampleInt` | 9 | kmeans, random-kinds 他1 | 尺度・退化 |
| distributions | `setRandomSeed` | 6 | acf, mixedSimulate 他1 | 尺度・退化 |
| distributions | `setSeed` | 84 | acf, balance 他33 | 尺度・退化 |
| distributions | `setWarningHandler` | 2 | **なし** | —・退化 |
| tests | `Anova` | 7 | carAnova, etaSquared | 尺度・退化 |
| tests | `ICC` | 1 | iccPsych | 尺度・退化 |
| tests | `TukeyHSD` | 8 | anova, guide01 | 尺度・退化 |
| tests | `adTest` | 3 | moreTests | 尺度・退化 |
| tests | `add1` | 2 | step | 尺度・退化 |
| tests | `anova` | 14 | anovaLm, etaSquared 他1 | 尺度・退化 |
| tests | `ansariTest` | 8 | formulaTests, htest-basic 他1 | 尺度・退化 |
| tests | `aov` | 19 | anova, anovaLm 他7 | 尺度・退化 |
| tests | `aovEz` | 13 | aovEz, etaSquaredRm | 尺度・退化 |
| tests | `aovSummary` | 13 | anova, anovaLm 他3 | 尺度・退化 |
| tests | `auc` | 2 | roc | 尺度・退化 |
| tests | `bartlettTest` | 6 | formulaTests, guide01 他1 | 尺度・退化 |
| tests | `baujat` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `binomCI` | 2 | binomCI, diagnosticTests | 尺度・退化 |
| tests | `binomDiffCI` | 2 | twoByTwo | 尺度・退化 |
| tests | `binomDiffEquivalenceTest` | 1 | **なし** | —・退化 |
| tests | `binomRatioCI` | 1 | twoByTwo | 尺度・退化 |
| tests | `binomTest` | 6 | htest-basic | 尺度・退化 |
| tests | `blandAltman` | 3 | blandAltman, guide06 | 尺度・退化 |
| tests | `boschlooTest` | 1 | boschloo | — |
| tests | `brunnerMunzelTest` | 3 | htest-basic | 尺度・退化 |
| tests | `chisqTest` | 17 | chisq, htestWarnings 他2 | 尺度・退化 |
| tests | `ciAuc` | 6 | guide06, roc 他2 | 尺度・退化 |
| tests | `clogit` | 2 | causalEdge, clogit | 尺度・退化 |
| tests | `cochranQTest` | 1 | moreTests | —・退化 |
| tests | `coefci` | 2 | coeftest | 尺度・退化 |
| tests | `coeftest` | 2 | coeftest | 尺度・退化 |
| tests | `cohenES` | 2 | pwr | 尺度 |
| tests | `cohensD` | 7 | cohensD, htestWarnings | 尺度・退化 |
| tests | `confint` | 4 | guide01, lm 他1 | 尺度 |
| tests | `confintRma` | 3 | metaAnalysis | 尺度・退化 |
| tests | `confintRmaMv` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `coords` | 1 | roc | 尺度・退化 |
| tests | `corTest` | 7 | cor, formulaTests 他1 | 尺度・退化 |
| tests | `covRoc` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `coxZph` | 3 | coxZph, formula122 他1 | 尺度・退化 |
| tests | `coxph` | 21 | coxZph, coxph 他7 | 尺度・退化 |
| tests | `cronbachAlpha` | 5 | agreement, htestWarnings | 尺度・退化 |
| tests | `crr` | 2 | competingRisks | 尺度・退化 |
| tests | `cuminc` | 3 | competingRisks, plot | 尺度・退化 |
| tests | `cvmTest` | 3 | moreTests | 尺度・退化 |
| tests | `decompDesign` | 2 | metaEdge120, netmeta | 尺度・退化 |
| tests | `diagnosticTests` | 2 | diagnosticTests | 尺度・退化 |
| tests | `discomb` | 1 | netmeta | —・退化 |
| tests | `drop1` | 2 | step | 尺度・退化 |
| tests | `dscfAllPairsTest` | 1 | mcompPMCMR | — |
| tests | `dunnTest` | 3 | mcompDunn | —・退化 |
| tests | `dunnettTest` | 2 | mcompPMCMR | — |
| tests | `epiSsequb` | 2 | sampleSize | 尺度・退化 |
| tests | `epiSsequc` | 2 | sampleSize | 尺度・退化 |
| tests | `epiSsninfb` | 2 | sampleSize | 尺度・退化 |
| tests | `epiSsninfc` | 2 | sampleSize | 尺度・退化 |
| tests | `epiSssupb` | 2 | sampleSize | 尺度・退化 |
| tests | `epiSssupc` | 2 | sampleSize | 尺度・退化 |
| tests | `epsilonSquared` | 3 | etaSquared, etaSquaredRm | 尺度・退化 |
| tests | `esH` | 2 | pwr | 尺度・退化 |
| tests | `esW1` | 4 | pwr | 尺度・退化 |
| tests | `esW2` | 4 | pwr | 尺度・退化 |
| tests | `escalc` | 5 | guide05, meta127 他2 | 尺度・退化 |
| tests | `etaSquared` | 7 | etaSquared, etaSquaredRm | 尺度・退化 |
| tests | `extractAIC` | 1 | step | 尺度・退化 |
| tests | `factanal` | 4 | factanal | 尺度・退化 |
| tests | `fisherTest` | 12 | boschloo, fisher 他4 | 尺度・退化 |
| tests | `flignerTest` | 4 | formulaTests, htest-basic | 尺度・退化 |
| tests | `frdAllPairsConoverTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `frdAllPairsNemenyiTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `frdManyOneNemenyiTest` | 2 | tests128 | 尺度・退化 |
| tests | `free1way` | 4 | guide11, rest133free1way 他1 | 尺度・退化 |
| tests | `free1wayConfint` | 3 | guide11, rest133free1way 他1 | —・退化 |
| tests | `free1waySummary` | 3 | guide11, rest133free1way 他1 | —・退化 |
| tests | `friedmanTest` | 5 | formulaTests, guide06 他1 | —・退化 |
| tests | `gTest` | 1 | tableTests | 尺度・退化 |
| tests | `gamesHowellTest` | 3 | mcompPMCMR | 尺度・退化 |
| tests | `genqInterval` | 0 | **なし** | — |
| tests | `glhtDunnett` | 6 | mcompDunnett | 尺度・退化 |
| tests | `glm` | 67 | coeftest, core129influence 他19 | 尺度・退化 |
| tests | `glmAnova` | 15 | glmAnova, glmformula | 尺度・退化 |
| tests | `glmConfint` | 6 | glmConfint | 尺度・退化 |
| tests | `glmCooksDistance` | 5 | glm | 尺度 |
| tests | `glmCovratio` | 1 | core129influence | 尺度 |
| tests | `glmDfbeta` | 1 | core129influence | 尺度 |
| tests | `glmDfbetas` | 1 | core129influence | 尺度 |
| tests | `glmDffits` | 1 | core129influence | 尺度 |
| tests | `glmHatvalues` | 3 | glm | 尺度・退化 |
| tests | `glmInfluence` | 1 | core129influence | 尺度 |
| tests | `glmInfluenceMeasures` | 2 | core129influence, guide07 | 尺度・退化 |
| tests | `glmPredict` | 10 | formula122, formula122edge2 他2 | 尺度・退化 |
| tests | `glmResiduals` | 10 | glm | 尺度 |
| tests | `glmRstandard` | 5 | glm | 尺度 |
| tests | `glmRstudent` | 2 | core129influence, guide07 | 尺度・退化 |
| tests | `glmSummary` | 10 | glm, glmConfint 他2 | 尺度・退化 |
| tests | `goodmanKruskalGamma` | 1 | tableTests | 尺度・退化 |
| tests | `grubbsTest` | 1 | grubbsTest | 尺度・退化 |
| tests | `hedgesG` | 4 | cohensD, htestWarnings | 尺度・退化 |
| tests | `heterogeneityIntervals` | 0 | **なし** | — |
| tests | `icc` | 5 | agreement, iccPsych | 尺度・退化 |
| tests | `jonckheereTest` | 9 | moreTests | 尺度・退化 |
| tests | `kappa2` | 3 | agreement | 尺度・退化 |
| tests | `kappamFleiss` | 2 | agreement | — |
| tests | `kendallW` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `kruskalTest` | 8 | formulaTests, guide01 他2 | —・退化 |
| tests | `ksTest` | 9 | formulaTests, guide07 他2 | 尺度・退化 |
| tests | `kwAllPairsConoverTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `kwAllPairsDunnTest` | 2 | guide06, mcompPMCMR | — |
| tests | `kwAllPairsNemenyiTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `kwManyOneConoverTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `kwManyOneDunnTest` | 1 | mcompPMCMR | — |
| tests | `lblTest` | 1 | tableTests | 尺度・退化 |
| tests | `leveneTest` | 3 | moreTests | 尺度・退化 |
| tests | `lillieTest` | 3 | moreTests | 尺度・退化 |
| tests | `lm` | 68 | anovaLm, carAnova 他24 | 尺度・退化 |
| tests | `lmCooksDistance` | 2 | plotstats | 尺度 |
| tests | `lmCovratio` | 1 | core129influence | —・退化 |
| tests | `lmDfbeta` | 2 | core129influence, guide07 | —・退化 |
| tests | `lmDfbetas` | 1 | core129influence | —・退化 |
| tests | `lmDffits` | 1 | core129influence | —・退化 |
| tests | `lmHatvalues` | 2 | plotstats | 尺度 |
| tests | `lmInfluence` | 2 | core129influence, guide07 | —・退化 |
| tests | `lmInfluenceMeasures` | 2 | core129influence, guide07 | —・退化 |
| tests | `lmRstandard` | 2 | plotstats | 尺度 |
| tests | `lmRstudent` | 1 | plotstats | 尺度 |
| tests | `mantelhaenTest` | 6 | htest-basic, review58 | 尺度・退化 |
| tests | `manyOneUTest` | 1 | mcompPMCMR | — |
| tests | `mauchlyTest` | 6 | mauchlyTest | 尺度・退化 |
| tests | `mcnemarTest` | 7 | htest-basic, tableTests | 尺度・退化 |
| tests | `mcreg` | 2 | mcreg | 尺度・退化 |
| tests | `metaSubgroup` | 1 | meta | —・退化 |
| tests | `metabias` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `metabin` | 3 | meta, meta127 他1 | 尺度・退化 |
| tests | `metacont` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `metacor` | 2 | meta | 尺度・退化 |
| tests | `metacum` | 1 | meta | —・退化 |
| tests | `metagen` | 7 | meta, meta127 他2 | 尺度・退化 |
| tests | `metainc` | 3 | meta, metaEdge120 | 尺度・退化 |
| tests | `metainf` | 1 | meta | —・退化 |
| tests | `metamean` | 2 | meta | 尺度・退化 |
| tests | `metaprop` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `metapropGlmm` | 3 | glmerRare120, meta | — |
| tests | `metarate` | 2 | meta | 尺度・退化 |
| tests | `metareg` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `modelMatrix` | 7 | modelMatrix | —・退化 |
| tests | `moodTest` | 2 | formulaTests, htest-basic | —・退化 |
| tests | `netcomb` | 1 | netmeta | —・退化 |
| tests | `netconnection` | 1 | netmeta | —・退化 |
| tests | `netleague` | 1 | netmeta | —・退化 |
| tests | `netmeasures` | 2 | metaEdge120, netmeta | 尺度・退化 |
| tests | `netmeta` | 5 | metaEdge120, netmeta 他1 | 尺度・退化 |
| tests | `netposet` | 1 | netmeta | —・退化 |
| tests | `netrank` | 2 | metaEdge120, netmeta | 尺度・退化 |
| tests | `netsplit` | 2 | metaEdge120, netmeta | 尺度・退化 |
| tests | `numDEpi` | 2 | sampleSize | 尺度・退化 |
| tests | `oddsRatio` | 1 | twoByTwo | 尺度・退化 |
| tests | `omega` | 4 | omega | 尺度・退化 |
| tests | `omegaSquared` | 4 | etaSquared, etaSquaredRm | 尺度・退化 |
| tests | `onewayTest` | 10 | formulaTests, htest-basic | 尺度・退化 |
| tests | `pAdjust` | 8 | padjust | 尺度・退化 |
| tests | `pWeightedChisq` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `pageTest` | 2 | pageTest | 尺度・退化 |
| tests | `pairwise` | 1 | netmeta | —・退化 |
| tests | `pairwisePropTest` | 2 | htest-basic, htestWarnings | 尺度・退化 |
| tests | `pairwiseTTest` | 6 | htest-basic | 尺度・退化 |
| tests | `pairwiseWilcoxTest` | 4 | htest-basic, htestWarnings | 尺度・退化 |
| tests | `partialR` | 1 | agreement | —・退化 |
| tests | `pearsonTest` | 5 | moreTests | 尺度・退化 |
| tests | `pgrubbs` | 1 | grubbsTest | 尺度・退化 |
| tests | `ph2simon` | 2 | sampleSize | 尺度・退化 |
| tests | `poissonTest` | 9 | htest-basic | 尺度・退化 |
| tests | `polychor` | 4 | polycor, polycorML | 尺度・退化 |
| tests | `polyserial` | 4 | polycor, polycorML | 尺度・退化 |
| tests | `powerAnovaTest` | 4 | powerStats | 尺度・退化 |
| tests | `powerCT` | 2 | sampleSize | 尺度・退化 |
| tests | `powerEpi` | 2 | sampleSize | 尺度・退化 |
| tests | `powerFree1wayTest` | 2 | guide11, rest133powerfree1way | — |
| tests | `powerPaired2x2` | 2 | sampleSize | 尺度・退化 |
| tests | `powerPropTest` | 4 | powerStats | 尺度・退化 |
| tests | `powerRocTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `powerTTest` | 4 | powerStats | 尺度・退化 |
| tests | `predict` | 14 | formula122, formula122edge2 他3 | 尺度・退化 |
| tests | `predictCrr` | 2 | competingRisks | 尺度・退化 |
| tests | `predictRma` | 3 | guide05, metaAnalysis | 尺度・退化 |
| tests | `predictRmaMv` | 1 | meta127 | 尺度 |
| tests | `profileRmaMv` | 1 | meta127 | 尺度 |
| tests | `propTest` | 5 | htest-basic, htestWarnings 他1 | 尺度・退化 |
| tests | `propTrendTest` | 8 | moreTests | 尺度・退化 |
| tests | `pwr2p2nTest` | 3 | pwr | 尺度・退化 |
| tests | `pwr2pTest` | 2 | pwr | 尺度 |
| tests | `pwrAnovaTest` | 4 | pwr | 尺度・退化 |
| tests | `pwrChisqTest` | 2 | pwr | 尺度・退化 |
| tests | `pwrF2Test` | 3 | pwr | 尺度・退化 |
| tests | `pwrNormTest` | 2 | pwr | 尺度 |
| tests | `pwrPTest` | 2 | pwr | 尺度 |
| tests | `pwrRTest` | 3 | pwr | 尺度・退化 |
| tests | `pwrT2nTest` | 2 | pwr | 尺度・退化 |
| tests | `pwrTTest` | 2 | pwr | 尺度・退化 |
| tests | `qgrubbs` | 1 | grubbsTest | 尺度・退化 |
| tests | `quadeTest` | 3 | formulaTests, htest-basic | 尺度・退化 |
| tests | `ranktest` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `regtest` | 3 | guide05, metaAnalysis | 尺度・退化 |
| tests | `rfree1way` | 2 | guide11, rest133powerfree1way | — |
| tests | `rma` | 8 | guide05, meta127 他3 | 尺度・退化 |
| tests | `rmaGlmm` | 3 | guide05, meta127 他1 | 尺度 |
| tests | `rmaMh` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `rmaMv` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `rmaPeto` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `rmst2` | 3 | survival2.fixture | 尺度・退化 |
| tests | `robustRma` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `roc` | 8 | guide06, roc 他2 | 尺度・退化 |
| tests | `rocTest` | 5 | guide06, rocTest 他1 | 尺度・退化 |
| tests | `scheffePostHoc` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `scheffeTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `seSpPPVNPV` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `sfTest` | 4 | moreTests | 尺度・退化 |
| tests | `shapiroTest` | 2 | htest-basic | 尺度・退化 |
| tests | `shirleyWilliamsTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `ssizeCT` | 2 | sampleSize | 尺度・退化 |
| tests | `ssizeEpi` | 2 | sampleSize | 尺度・退化 |
| tests | `step` | 2 | step | 尺度・退化 |
| tests | `stepAIC` | 2 | step | 尺度・退化 |
| tests | `stuartMaxwellTest` | 1 | tableTests | 尺度・退化 |
| tests | `survSplit` | 3 | guide04, survival126 他1 | 尺度・退化 |
| tests | `survdiff` | 7 | guide04, survfitCounting 他1 | 尺度・退化 |
| tests | `survfit` | 20 | formula122, formula122edge2 他8 | 尺度・退化 |
| tests | `survfitCoxph` | 3 | formula122, iptwEdge 他1 | 尺度・退化 |
| tests | `survivalROC` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `survreg` | 6 | formula122, formula122edge2 他3 | 尺度・退化 |
| tests | `survregPredict` | 4 | formula122, formula122edge2 他1 | 尺度・退化 |
| tests | `survregResiduals` | 2 | survreg.predict-residual.fixture | 尺度 |
| tests | `svyglm` | 2 | iptwEdge, svyglm | 尺度 |
| tests | `tTOST` | 2 | tTOST | 尺度・退化 |
| tests | `tTest` | 20 | formula122, formulaTests 他5 | 尺度・退化 |
| tests | `tamhaneT2Test` | 2 | tamhaneT2Test | 尺度・退化 |
| tests | `timeROC` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `timeROCAucCurve` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `timeROCAucDiff` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `timeROCCompare` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `timeROCConfint` | 2 | tdroc119Edge, timeROC | 尺度・退化 |
| tests | `timepoints` | 1 | competingRisks | 尺度・退化 |
| tests | `tmerge` | 3 | guide04, survival126 他1 | 尺度・退化 |
| tests | `tmergeCounts` | 1 | survival126 | —・退化 |
| tests | `tost` | 1 | equivalence | —・退化 |
| tests | `trimfill` | 2 | meta, metaEdge120 | 尺度・退化 |
| tests | `tsumTOST` | 2 | tTOST | 尺度・退化 |
| tests | `tukeyTest` | 6 | mcompPMCMR | 尺度・退化 |
| tests | `varRoc` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `varTest` | 8 | formulaTests, htest-basic 他1 | 尺度・退化 |
| tests | `vcalc` | 3 | guide05, meta127 他1 | 尺度・退化 |
| tests | `vcovCL` | 4 | coeftest, sandwich | 尺度・退化 |
| tests | `vcovHC` | 4 | coeftest, sandwich | 尺度・退化 |
| tests | `wilcoxTest` | 13 | formulaTests, guide01 他3 | 尺度・退化 |
| tests | `williamsTest` | 3 | guide06, tests128 | 尺度・退化 |
| tests | `zTest` | 4 | anova | 尺度・退化 |
| linalg | `add` | 2 | matrix-ops | — |
| linalg | `backsolve` | 3 | linalg | 尺度・退化 |
| linalg | `cbind` | 5 | dataFrames, matrix-ops | —・退化 |
| linalg | `chol` | 4 | chol | 尺度・退化 |
| linalg | `chol2inv` | 1 | chol | — |
| linalg | `crossprod` | 6 | linalg | 尺度・退化 |
| linalg | `det` | 3 | solve | 尺度・退化 |
| linalg | `determinant` | 3 | solve | 尺度・退化 |
| linalg | `diag` | 3 | matrix-ops | — |
| linalg | `divide` | 1 | matrix-ops | — |
| linalg | `eigen` | 11 | eigen | 尺度・退化 |
| linalg | `expm` | 6 | expm | 尺度・退化 |
| linalg | `forwardsolve` | 3 | linalg | 尺度・退化 |
| linalg | `ginv` | 3 | svd | 尺度・退化 |
| linalg | `kappa` | 5 | svd | 尺度・退化 |
| linalg | `kronecker` | 1 | matrix-ops | — |
| linalg | `lu` | 3 | matrix-ops | —・退化 |
| linalg | `matMul` | 8 | matrix-ops | 尺度・退化 |
| linalg | `matrix` | 2 | matrix-ops | — |
| linalg | `multiply` | 1 | matrix-ops | — |
| linalg | `norm` | 4 | linalg, svd | 尺度・退化 |
| linalg | `outer` | 4 | matrix-ops | 尺度 |
| linalg | `prcomp` | 4 | matrix-ops, plot | 尺度・退化 |
| linalg | `qr` | 11 | qr | 尺度・退化 |
| linalg | `qrCoef` | 1 | qr | 尺度・退化 |
| linalg | `qrFitted` | 1 | qr | 尺度・退化 |
| linalg | `qrQ` | 2 | qr | 尺度・退化 |
| linalg | `qrQty` | 1 | qr | 尺度・退化 |
| linalg | `qrQy` | 1 | qr | 尺度・退化 |
| linalg | `qrR` | 3 | qr | 尺度・退化 |
| linalg | `qrResid` | 2 | qr | 尺度・退化 |
| linalg | `qrSolve` | 5 | qr | 尺度・退化 |
| linalg | `qrX` | 2 | qr | 尺度・退化 |
| linalg | `rbind` | 4 | dataFrames, matrix-ops | —・退化 |
| linalg | `rcond` | 6 | solve | 尺度・退化 |
| linalg | `schur` | 3 | schur | 尺度・退化 |
| linalg | `seq` | 5 | matrix-ops | 尺度・退化 |
| linalg | `solve` | 11 | core129multivariate, guide09 他1 | 尺度・退化 |
| linalg | `subtract` | 2 | matrix-ops | — |
| linalg | `svd` | 8 | lm, svd | 尺度・退化 |
| linalg | `t` | 3 | matrix-ops | 尺度・退化 |
| linalg | `tcrossprod` | 5 | linalg | 尺度・退化 |
| descriptive | `IQR` | 1 | descriptive | —・退化 |
| descriptive | `addmargins` | 2 | core129tables, guide07 | —・退化 |
| descriptive | `aggregate` | 4 | grouping | —・退化 |
| descriptive | `boxplotStats` | 2 | plotstats | 尺度・退化 |
| descriptive | `bwNrd` | 1 | plotstats | 尺度・退化 |
| descriptive | `bwNrd0` | 1 | plotstats | 尺度・退化 |
| descriptive | `completeCases` | 2 | formulaTests | — |
| descriptive | `cor` | 7 | cor, descriptive | 尺度・退化 |
| descriptive | `cov` | 8 | core129multivariate, descriptive 他1 | 尺度・退化 |
| descriptive | `cummax` | 1 | descriptive | —・退化 |
| descriptive | `cummin` | 1 | descriptive | —・退化 |
| descriptive | `cumprod` | 2 | descriptive | —・退化 |
| descriptive | `cumsum` | 2 | descriptive | —・退化 |
| descriptive | `cusum` | 3 | qcc, qccbt118Edge | 尺度・退化 |
| descriptive | `cut` | 3 | descriptive | —・退化 |
| descriptive | `cv` | 2 | descriptive | 尺度・退化 |
| descriptive | `density` | 2 | plotstats | 尺度・退化 |
| descriptive | `diff` | 2 | descriptive | —・退化 |
| descriptive | `ecdf` | 4 | descriptive | —・退化 |
| descriptive | `ewma` | 4 | guide06, qcc 他1 | 尺度・退化 |
| descriptive | `ewmaSmooth` | 1 | qcc | — |
| descriptive | `findInterval` | 2 | descriptive | —・退化 |
| descriptive | `fivenum` | 1 | descriptive | —・退化 |
| descriptive | `fromRows` | 4 | **なし** | —・退化 |
| descriptive | `ftable` | 2 | core129tables, guide07 | —・退化 |
| descriptive | `geometricMean` | 2 | descriptive | —・退化 |
| descriptive | `hist` | 11 | descriptive | 尺度・退化 |
| descriptive | `kurtosis` | 2 | descriptive | 尺度・退化 |
| descriptive | `lowess` | 2 | plotstats | 尺度・退化 |
| descriptive | `mad` | 2 | descriptive | —・退化 |
| descriptive | `marginTable` | 2 | core129tables, guide07 | —・退化 |
| descriptive | `mean` | 8 | descriptive, grouping 他2 | 尺度・退化 |
| descriptive | `meanAD` | 3 | descriptive | 尺度・退化 |
| descriptive | `median` | 3 | descriptive, grouping | —・退化 |
| descriptive | `medianChart` | 1 | qccbt118Edge | —・退化 |
| descriptive | `medpolish` | 3 | guide11, rest133tukey | 尺度・退化 |
| descriptive | `merge` | 7 | dataFrames | —・退化 |
| descriptive | `modes` | 2 | descriptive | —・退化 |
| descriptive | `mqcc` | 2 | qcc, qccbt118Edge | 尺度・退化 |
| descriptive | `naOmit` | 3 | formulaTests | —・退化 |
| descriptive | `ocCurves` | 2 | qcc, qccbt118Edge | 尺度・退化 |
| descriptive | `paretoChart` | 2 | qcc, qccbt118Edge | —・退化 |
| descriptive | `pivotLonger` | 13 | pivot | —・退化 |
| descriptive | `pivotWider` | 10 | pivot | —・退化 |
| descriptive | `ppoints` | 1 | plotstats | — |
| descriptive | `pretty` | 3 | pretty | 尺度・退化 |
| descriptive | `processCapability` | 2 | qcc, qccbt118Edge | 尺度・退化 |
| descriptive | `prod` | 2 | descriptive | —・退化 |
| descriptive | `propTable` | 2 | core129tables, guide07 | —・退化 |
| descriptive | `qcc` | 4 | guide06, qcc 他1 | 尺度・退化 |
| descriptive | `qccGroups` | 3 | guide06, qcc 他1 | —・退化 |
| descriptive | `qccOverdispersionTest` | 2 | qcc, qccbt118Edge | 尺度・退化 |
| descriptive | `qqline` | 2 | plotstats | 尺度・退化 |
| descriptive | `qqnorm` | 2 | plotstats | 尺度・退化 |
| descriptive | `quantile` | 5 | descriptive | —・退化 |
| descriptive | `range` | 3 | descriptive, grouping | —・退化 |
| descriptive | `rank` | 2 | descriptive | —・退化 |
| descriptive | `scale` | 3 | descriptive | 尺度・退化 |
| descriptive | `sd` | 5 | descriptive, grouping | 尺度・退化 |
| descriptive | `shewhartRules` | 0 | **なし** | — |
| descriptive | `skewness` | 2 | descriptive | 尺度・退化 |
| descriptive | `split` | 3 | grouping | —・退化 |
| descriptive | `subset` | 3 | dataFrames | —・退化 |
| descriptive | `sum` | 5 | descriptive, grouping 他1 | 尺度・退化 |
| descriptive | `table` | 2 | descriptive | 尺度・退化 |
| descriptive | `tabulate` | 4 | descriptive | 尺度・退化 |
| descriptive | `tapply` | 3 | grouping | —・退化 |
| descriptive | `toRows` | 3 | **なし** | —・退化 |
| descriptive | `unique` | 2 | descriptive | 尺度・退化 |
| descriptive | `variance` | 3 | descriptive, htest-basic | 尺度・退化 |
| descriptive | `weightedMean` | 4 | descriptive | 尺度・退化 |
| descriptive | `xtabs` | 2 | core129tables, guide07 | —・退化 |
| numerics | `approx` | 4 | numerics | 尺度・退化 |
| numerics | `barylag` | 6 | numerics | 尺度・退化 |
| numerics | `constrOptim` | 3 | guide09, optim131constr 他1 | 尺度・退化 |
| numerics | `grad` | 6 | numerics | 尺度・退化 |
| numerics | `hermiteInterp` | 4 | numerics | 尺度・退化 |
| numerics | `hessian` | 8 | numerics | 尺度・退化 |
| numerics | `integrate` | 8 | numerics | 尺度 |
| numerics | `jacobian` | 6 | numerics | 尺度・退化 |
| numerics | `nlm` | 3 | guide09, optim131edge 他1 | 尺度・退化 |
| numerics | `nlminb` | 3 | guide09, optim131edge 他1 | 尺度・退化 |
| numerics | `ode` | 7 | numerics | 尺度・退化 |
| numerics | `optim` | 14 | optim, optimSANN 他1 | 尺度・退化 |
| numerics | `optimHess` | 7 | optim | 尺度・退化 |
| numerics | `optimize` | 7 | numerics | 尺度・退化 |
| numerics | `polyroot` | 3 | guide09, optim131polyroot | 尺度・退化 |
| numerics | `spline` | 5 | numerics | 尺度・退化 |
| numerics | `splinefun` | 7 | numerics | 尺度 |
| numerics | `splinefunH` | 10 | numerics | 尺度 |
| numerics | `uniroot` | 5 | numerics | 尺度 |
| mixed | `clmm` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| mixed | `clmmAnova` | 1 | ordinal125 | — |
| mixed | `clmmPredict` | 1 | ordinal125edge | 尺度・退化 |
| mixed | `clmmSummary` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| mixed | `clmmVcov` | 2 | ordinal125, ordinal125edge | 尺度・退化 |
| mixed | `confintGlmer` | 1 | mixedConfint | 尺度・退化 |
| mixed | `confintLmer` | 1 | mixedConfint | 尺度・退化 |
| mixed | `coxme` | 3 | guide04, survival126 他1 | 尺度・退化 |
| mixed | `coxmeAnova` | 2 | guide04, survival126 | — |
| mixed | `coxmePredict` | 1 | survival126 | — |
| mixed | `glmer` | 15 | emmeans123, formula122 他10 | 尺度・退化 |
| mixed | `glmerAnova` | 2 | glmerAnova | 尺度・退化 |
| mixed | `glmerPredict` | 4 | formula122, formula122edge2 他1 | 尺度・退化 |
| mixed | `glmerSummary` | 2 | glmerSummary | 尺度・退化 |
| mixed | `lmer` | 34 | emmeans123, emmeans123edge 他12 | 尺度・退化 |
| mixed | `lmerAnova` | 9 | lmerCompare, lmerTest | 尺度・退化 |
| mixed | `lmerContest` | 6 | lmerTest | 尺度・退化 |
| mixed | `lmerPredict` | 4 | formula122, formula122edge2 他1 | 尺度・退化 |
| mixed | `lmerSummary` | 5 | lmerTest | 尺度・退化 |
| mixed | `simulateGlmer` | 1 | mixedSimulate | 尺度 |
| mixed | `simulateLmer` | 1 | mixedSimulate | 尺度 |
| regression | `SSasymp` | 1 | **なし** | — |
| regression | `SSasympOff` | 1 | **なし** | — |
| regression | `SSasympOrig` | 1 | **なし** | — |
| regression | `SSbiexp` | 1 | **なし** | — |
| regression | `SSfol` | 1 | **なし** | — |
| regression | `SSfpl` | 2 | **なし** | 尺度 |
| regression | `SSgompertz` | 1 | **なし** | — |
| regression | `SSlogis` | 2 | **なし** | 尺度 |
| regression | `SSmicmen` | 3 | guide09 | 尺度 |
| regression | `SSweibull` | 2 | **なし** | 尺度 |
| regression | `alias` | 1 | rest133aov | —・退化 |
| regression | `betareg` | 5 | betareg, edge116117Third 他3 | 尺度・退化 |
| regression | `betaregConfint` | 2 | betareg, edge116117Third | 尺度・退化 |
| regression | `betaregPredict` | 5 | betareg, edge116117Third 他3 | 尺度・退化 |
| regression | `betaregResiduals` | 1 | betareg | —・退化 |
| regression | `betaregSummary` | 2 | betareg, edge116117Third | 尺度・退化 |
| regression | `btAbilities` | 2 | bradleyterry, qccbt118Edge | —・退化 |
| regression | `btm` | 2 | bradleyterry, qccbt118Edge | 尺度・退化 |
| regression | `clm` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| regression | `clmAnova` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| regression | `clmConfint` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| regression | `clmNominalTest` | 2 | guide03, ordinal125 | 尺度・退化 |
| regression | `clmPredict` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| regression | `clmScaleTest` | 2 | guide03, ordinal125 | 尺度・退化 |
| regression | `clmSummary` | 3 | guide03, ordinal125 他1 | 尺度・退化 |
| regression | `clmVcov` | 2 | ordinal125, ordinal125edge | 尺度・退化 |
| regression | `countsToBinomial` | 1 | bradleyterry | —・退化 |
| regression | `cvGlmnet` | 2 | glmnet, regression18-oracle-all | —・退化 |
| regression | `dummyCoef` | 1 | rest133aov | —・退化 |
| regression | `geeAnova` | 2 | regression18-oracle-all | —・退化 |
| regression | `geePredict` | 4 | formula122, formula122edge2 他1 | —・退化 |
| regression | `geeQIC` | 2 | regression18-oracle-all | —・退化 |
| regression | `geeSummary` | 2 | regression18-oracle-all | —・退化 |
| regression | `geeVcov` | 2 | regression18-oracle-all | —・退化 |
| regression | `geeglm` | 5 | formula122, formula122edge2 他1 | 尺度・退化 |
| regression | `getInitial` | 3 | guide09, optim131selfstart | 尺度 |
| regression | `glmnet` | 3 | glmnet, regression18-oracle-all | 尺度・退化 |
| regression | `glmnetCoef` | 2 | glmnet, regression18-oracle-all | —・退化 |
| regression | `glmnetPredict` | 2 | glmnet, regression18-oracle-all | —・退化 |
| regression | `line` | 3 | guide11, rest133tukey | 尺度・退化 |
| regression | `loglin` | 2 | loglin, regression117Edge | 尺度・退化 |
| regression | `loglm` | 3 | edge116117Third, loglin 他1 | 尺度・退化 |
| regression | `loglmAnova` | 1 | loglin | —・退化 |
| regression | `loglmResiduals` | 1 | loglin | —・退化 |
| regression | `mle` | 3 | guide09, optim131edge 他1 | —・退化 |
| regression | `mleConfint` | 2 | guide09, optim131mle | —・退化 |
| regression | `mleProfile` | 1 | optim131mle | —・退化 |
| regression | `mleSummary` | 3 | guide09, optim131edge 他1 | — |
| regression | `modelTables` | 3 | guide11, rest133aov 他1 | — |
| regression | `multinom` | 4 | formula122, formula122edge2 他2 | 尺度・退化 |
| regression | `multinomAnova` | 1 | multinomreg | —・退化 |
| regression | `multinomConfint` | 1 | multinomreg | —・退化 |
| regression | `multinomPredict` | 3 | formula122, formula122edge2 他1 | —・退化 |
| regression | `multinomSummary` | 1 | multinomreg | —・退化 |
| regression | `multinomVcov` | 1 | multinomreg | —・退化 |
| regression | `nls` | 2 | guide09, nls | 尺度・退化 |
| regression | `nlsAnova` | 1 | nls | 尺度・退化 |
| regression | `nlsConfint` | 1 | nls | 尺度・退化 |
| regression | `nlsPredict` | 1 | nls | 尺度・退化 |
| regression | `nlsSummary` | 1 | nls | 尺度・退化 |
| regression | `nlsVcov` | 1 | nls | 尺度・退化 |
| regression | `polr` | 4 | formula122, formula122edge2 他2 | 尺度・退化 |
| regression | `polrAnova` | 1 | polr | —・退化 |
| regression | `polrConfint` | 1 | polr | —・退化 |
| regression | `polrPredict` | 3 | formula122, formula122edge2 他1 | 尺度・退化 |
| regression | `polrSummary` | 1 | polr | 尺度 |
| regression | `polrVcov` | 1 | polr | — |
| regression | `proj` | 2 | rest133aov, rest133strata | — |
| regression | `psiBisquare` | 1 | rlm | 尺度・退化 |
| regression | `psiHampel` | 1 | rlm | 尺度・退化 |
| regression | `psiHuber` | 1 | rlm | 尺度・退化 |
| regression | `qvcalc` | 2 | bradleyterry, qccbt118Edge | 尺度・退化 |
| regression | `replications` | 2 | guide11, rest133aov | —・退化 |
| regression | `rlm` | 3 | formula122, formula122edge2 他1 | 尺度・退化 |
| regression | `rlmSummary` | 1 | rlm | 尺度・退化 |
| regression | `rlmVcov` | 1 | rlm | 尺度 |
| regression | `rq` | 5 | formula122, formula122edge2 他2 | 尺度・退化 |
| regression | `rqAnova` | 2 | regression18-oracle-all, rq | 尺度・退化 |
| regression | `rqPredict` | 4 | formula122, formula122edge2 他2 | 尺度・退化 |
| regression | `rqPredictInterval` | 2 | regression18-oracle-all, rq | 尺度・退化 |
| regression | `rqSummary` | 3 | regression18-oracle-all, rq | 尺度・退化 |
| regression | `seContrast` | 3 | guide11, rest133aov 他1 | — |
| regression | `tobit` | 5 | edge116117Third, formula122 他3 | 尺度・退化 |
| regression | `tobitSummary` | 2 | edge116117Third, tobit | 尺度・退化 |
| regression | `worstErrors` | 2 | bradleyterry, qccbt118Edge | —・退化 |
| multivariate | `asDist` | 5 | cmdscale, dist 他2 | 尺度・退化 |
| multivariate | `ca` | 2 | ca | —・退化 |
| multivariate | `caCoord` | 2 | ca | —・退化 |
| multivariate | `caSummary` | 2 | ca | —・退化 |
| multivariate | `cancor` | 1 | cancor | 尺度・退化 |
| multivariate | `cmdscale` | 4 | cmdscale, isoMDS 他1 | 尺度・退化 |
| multivariate | `cov2cor` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `covWt` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `cutree` | 1 | hclust | 尺度・退化 |
| multivariate | `dist` | 7 | cmdscale, dist 他3 | 尺度・退化 |
| multivariate | `hclust` | 4 | hclust, plot | 尺度・退化 |
| multivariate | `isoMDS` | 2 | isoMDS | 尺度・退化 |
| multivariate | `kmeans` | 2 | kmeans | 尺度・退化 |
| multivariate | `lda` | 2 | formula122, lda | 尺度・退化 |
| multivariate | `ldaPredict` | 1 | lda | 尺度・退化 |
| multivariate | `mahalanobis` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `manova` | 3 | emmeans123, manova | 尺度・退化 |
| multivariate | `manovaSummary` | 1 | manova | 尺度・退化 |
| multivariate | `mjca` | 2 | mjca | —・退化 |
| multivariate | `princomp` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `princompPredict` | 1 | core129multivariate | —・退化 |
| multivariate | `princompSummary` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `promax` | 2 | core129multivariate, guide07 | —・退化 |
| multivariate | `sammon` | 2 | sammon | 尺度・退化 |
| multivariate | `varimax` | 2 | core129multivariate, guide07 | —・退化 |
| timeseries | `accuracy` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `acf` | 5 | acf, tsEdge120 | 尺度・退化 |
| timeseries | `acf2Ar` | 3 | guide10, ts132arma 他1 | —・退化 |
| timeseries | `adfTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `ar` | 4 | forecastSimple, statsTs 他2 | 尺度・退化 |
| timeseries | `arima` | 5 | arima, forecastSimple 他2 | 尺度・退化 |
| timeseries | `arima0` | 1 | statsTs | — |
| timeseries | `arimaSim` | 3 | guide10, ts132arma 他1 | —・退化 |
| timeseries | `arimaorder` | 1 | forecastSimple | —・退化 |
| timeseries | `armaAcf` | 3 | guide10, ts132arma 他1 | —・退化 |
| timeseries | `armaToMa` | 3 | guide10, ts132arma 他1 | —・退化 |
| timeseries | `autoArima` | 2 | autoArima, tsEdge120 | 尺度・退化 |
| timeseries | `bandwidthKernel` | 1 | ts132kernel | —・退化 |
| timeseries | `bizdays` | 1 | forecastSimple | —・退化 |
| timeseries | `boxCox` | 1 | forecastArima | — |
| timeseries | `boxCoxLambda` | 2 | forecastArima, tsEdge120 | —・退化 |
| timeseries | `boxTest` | 3 | guide10, statsTs 他1 | 尺度・退化 |
| timeseries | `ccf` | 2 | acf | 尺度・退化 |
| timeseries | `checkresiduals` | 1 | forecastSimple | —・退化 |
| timeseries | `convolve` | 2 | ts132edge, ts132fft | 尺度・退化 |
| timeseries | `cpgram` | 3 | guide10, ts132spectrum | 尺度・退化 |
| timeseries | `croston` | 2 | forecastSimple, tsEdge120 | —・退化 |
| timeseries | `cvLm` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `decompose` | 2 | statsTs, tsEdge120 | —・退化 |
| timeseries | `dfKernel` | 2 | ts132kernel | 尺度・退化 |
| timeseries | `diffinv` | 1 | statsTs | — |
| timeseries | `dmTest` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `easter` | 1 | forecastSimple | —・退化 |
| timeseries | `easterSunday` | 0 | **なし** | — |
| timeseries | `ets` | 2 | ets, tsEdge120 | 尺度・退化 |
| timeseries | `fft` | 3 | guide10, ts132edge 他1 | 尺度・退化 |
| timeseries | `findfrequency` | 2 | forecastSimple, tsEdge120 | —・退化 |
| timeseries | `forecast` | 2 | forecastSimple | —・退化 |
| timeseries | `forecastArima` | 2 | forecastArima, tsEdge120 | 尺度・退化 |
| timeseries | `forecastEts` | 3 | ets, forecastSimple 他1 | 尺度・退化 |
| timeseries | `forecastFromArima` | 2 | forecastArima, tsEdge120 | 尺度・退化 |
| timeseries | `forecastStlm` | 1 | forecastSimple | — |
| timeseries | `fourier` | 1 | forecastSimple | —・退化 |
| timeseries | `holt` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `holtWinters` | 3 | forecastSimple, statsTs 他1 | 尺度・退化 |
| timeseries | `hw` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `invBoxCox` | 1 | forecastArima | — |
| timeseries | `jarqueBeraTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `kalmanForecast` | 2 | guide10, ts132kalman | —・退化 |
| timeseries | `kalmanLike` | 2 | ts132edge, ts132kalman | 尺度・退化 |
| timeseries | `kalmanRun` | 1 | ts132kalman | —・退化 |
| timeseries | `kalmanSmooth` | 2 | ts132kalman, ts132structts | —・退化 |
| timeseries | `kernapply` | 2 | ts132kernel | 尺度・退化 |
| timeseries | `kernel` | 3 | ts132kernel, ts132spectrum | 尺度・退化 |
| timeseries | `kernelCoefficients` | 2 | ts132kernel | 尺度・退化 |
| timeseries | `kernelValue` | 1 | ts132kernel | —・退化 |
| timeseries | `kpssPValue` | 0 | **なし** | — |
| timeseries | `kpssStatistic` | 0 | **なし** | — |
| timeseries | `kpssTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `ma` | 1 | forecastSimple | —・退化 |
| timeseries | `makeArima` | 2 | ts132edge, ts132kalman | 尺度・退化 |
| timeseries | `meanf` | 3 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `minRootModulus` | 0 | **なし** | — |
| timeseries | `monthdays` | 1 | forecastSimple | —・退化 |
| timeseries | `mstl` | 3 | forecastSimple, stl 他1 | —・退化 |
| timeseries | `mvfft` | 1 | ts132fft | —・退化 |
| timeseries | `naInterp` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `naive` | 2 | forecastSimple, tsEdge120 | —・退化 |
| timeseries | `ndiffs` | 2 | forecastArima, tsEdge120 | 尺度・退化 |
| timeseries | `nextn` | 2 | ts132edge, ts132fft | 尺度・退化 |
| timeseries | `nsdiffs` | 2 | stl, tsEdge120 | 尺度・退化 |
| timeseries | `ocsbCritical` | 0 | **なし** | — |
| timeseries | `ocsbTest` | 2 | stl, tsEdge120 | 尺度・退化 |
| timeseries | `pacf` | 2 | acf | 尺度・退化 |
| timeseries | `poTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `ppTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `predictAr` | 2 | statsTs, tsEdge120 | 尺度・退化 |
| timeseries | `predictArima` | 2 | arima, tsEdge120 | 尺度 |
| timeseries | `predictHoltWinters` | 2 | statsTs, tsEdge120 | 尺度 |
| timeseries | `remainder` | 1 | forecastSimple | —・退化 |
| timeseries | `runsTest` | 1 | tseries | — |
| timeseries | `rwf` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `seasadj` | 1 | stl | — |
| timeseries | `seasonalComponent` | 1 | forecastSimple | —・退化 |
| timeseries | `seasonaldummy` | 1 | forecastSimple | —・退化 |
| timeseries | `ses` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `snaive` | 2 | forecastSimple, tsEdge120 | —・退化 |
| timeseries | `specAr` | 2 | ts132spectrum, tsEdge120 | —・退化 |
| timeseries | `specPgram` | 3 | guide10, ts132spectrum | 尺度・退化 |
| timeseries | `specTaper` | 1 | ts132spectrum | 尺度・退化 |
| timeseries | `spectrum` | 3 | guide10, ts132spectrum | 尺度・退化 |
| timeseries | `stl` | 2 | stl, tsEdge120 | —・退化 |
| timeseries | `stlf` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `stlm` | 1 | forecastSimple | — |
| timeseries | `structTS` | 3 | guide10, ts132edge 他1 | 尺度・退化 |
| timeseries | `supsmu` | 4 | guide08, smooth130supsmu 他2 | 尺度・退化 |
| timeseries | `terasvirtaTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| timeseries | `thetaf` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `trendcycle` | 1 | forecastSimple | —・退化 |
| timeseries | `tsCV` | 1 | forecastSimple | —・退化 |
| timeseries | `tsFilter` | 2 | statsTs, tsEdge120 | —・退化 |
| timeseries | `tsSmooth` | 3 | guide10, ts132edge 他1 | 尺度・退化 |
| timeseries | `tsclean` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `tsdiag` | 1 | ts132structts | 尺度 |
| timeseries | `tslm` | 2 | forecastSimple, tsEdge120 | 尺度・退化 |
| timeseries | `tsoutliers` | 1 | forecastSimple | —・退化 |
| timeseries | `whiteTest` | 2 | tsEdge120, tseries | 尺度・退化 |
| smoothing | `anovaLoess` | 2 | guide08, smooth130loess | —・退化 |
| smoothing | `backSpline` | 3 | guide11, rest133splines | 尺度・退化 |
| smoothing | `bs` | 2 | rest133splines | 尺度・退化 |
| smoothing | `interpSpline` | 3 | guide11, rest133splines | 尺度・退化 |
| smoothing | `isoreg` | 2 | guide08, smooth130ksmooth | 尺度・退化 |
| smoothing | `ksmooth` | 2 | guide08, smooth130ksmooth | 尺度・退化 |
| smoothing | `loess` | 2 | guide08, smooth130loess | —・退化 |
| smoothing | `loessSmooth` | 2 | guide08, smooth130loess | —・退化 |
| smoothing | `nknotsSmspl` | 1 | **なし** | — |
| smoothing | `ns` | 3 | guide11, rest133splines | 尺度・退化 |
| smoothing | `periodicSpline` | 2 | rest133splines | 尺度・退化 |
| smoothing | `polySpline` | 1 | rest133splines | —・退化 |
| smoothing | `ppr` | 2 | guide11, rest133ppr | —・退化 |
| smoothing | `pprPredict` | 1 | rest133ppr | —・退化 |
| smoothing | `predictBasis` | 1 | rest133splines | —・退化 |
| smoothing | `predictLoess` | 2 | guide08, smooth130loess | —・退化 |
| smoothing | `predictSmoothSpline` | 2 | guide08, smooth130spline | — |
| smoothing | `predictSpline` | 3 | guide11, rest133splines | 尺度・退化 |
| smoothing | `runmed` | 2 | guide08, smooth130runmed | 尺度・退化 |
| smoothing | `smoothEnds` | 1 | smooth130runmed | — |
| smoothing | `smoothSpline` | 2 | guide08, smooth130spline | 尺度 |
| smoothing | `splineDesign` | 1 | rest133splines | 尺度 |
| smoothing | `splineKnots` | 1 | rest133splines | —・退化 |
| smoothing | `splineOrder` | 1 | rest133splines | —・退化 |
| smoothing | `tukeySmooth` | 2 | guide08, smooth130tukey | —・退化 |
| causal | `balTab` | 4 | balance, causalEdge 他2 | 尺度・退化 |
| causal | `johnsonNeyman` | 2 | edge116117Third, simSlopes | 尺度 |
| causal | `match` | 3 | balance, causalEdge 他1 | 尺度・退化 |
| causal | `matchWeights` | 1 | balance | — |
| causal | `mediate` | 2 | mediate, mediationEdge | 尺度・退化 |
| causal | `mediationMonteCarlo` | 2 | edge116117Third, mediationProcedures | 尺度 |
| causal | `moderatedMediation` | 2 | edge116117Third, mediationProcedures | 尺度 |
| causal | `simSlopes` | 2 | mediationEdge, simSlopes | 尺度 |
| causal | `sobelTest` | 2 | edge116117Third, mediationProcedures | 尺度 |
| causal | `tableOneSmd` | 2 | balance, causalEdge | 尺度・退化 |
| causal | `trimWeights` | 2 | iptwEdge, weightit | —・退化 |
| causal | `weightSummary` | 2 | iptwEdge, weightit | 尺度・退化 |
| causal | `weightit` | 4 | iptwEdge, survfitCoxph 他2 | 尺度・退化 |
| plot | `acfPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `baujatPlotData` | 1 | meta127 | 尺度・退化 |
| plot | `biplotData` | 2 | plot | 尺度・退化 |
| plot | `blandAltmanPlotData` | 1 | **なし** | — |
| plot | `boxplotData` | 3 | **なし** | 尺度・退化 |
| plot | `coefPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `coxphForestData` | 1 | survival126 | — |
| plot | `cumincPlotData` | 2 | plot | 尺度・退化 |
| plot | `cusumPlotData` | 1 | **なし** | — |
| plot | `dendrogramData` | 2 | plot | 尺度・退化 |
| plot | `densityPlotData` | 3 | **なし** | 尺度・退化 |
| plot | `ecdfPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `emmPlotData` | 2 | emmeans123, emmeans123edge | 尺度・退化 |
| plot | `emmipData` | 2 | emmeans123, emmeans123edge | 尺度・退化 |
| plot | `ewmaPlotData` | 1 | **なし** | — |
| plot | `forecastPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `forestPlotData` | 4 | meta127, plot | 尺度・退化 |
| plot | `funnelPlotData` | 3 | plot | 尺度 |
| plot | `histPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `labbePlotData` | 2 | meta127, meta127edge | 尺度・退化 |
| plot | `lmDiagnosticsData` | 3 | **なし** | 尺度・退化 |
| plot | `netgraphData` | 2 | plot | 尺度 |
| plot | `ordinalProbData` | 2 | guide03, ordinal125edge | 尺度・退化 |
| plot | `predictionBandData` | 2 | **なし** | 尺度・退化 |
| plot | `qccPlotData` | 1 | **なし** | — |
| plot | `qqPlotData` | 3 | **なし** | 尺度・退化 |
| plot | `rocPlotData` | 2 | **なし** | 尺度・退化 |
| plot | `survPlotData` | 3 | plot | 尺度・退化 |
| plot | `survTableData` | 3 | guide04, survival126 他1 | 尺度・退化 |
| emmeans | `contrast` | 5 | emmeans123, emmeans123edge 他3 | 尺度・退化 |
| emmeans | `emmConfint` | 2 | emmeans123, emmeans124 | 尺度・退化 |
| emmeans | `emmSummary` | 13 | emmeans123, emmeans123edge 他11 | 尺度・退化 |
| emmeans | `emmTest` | 5 | emmeans123, emmeans123edge 他3 | 尺度・退化 |
| emmeans | `emmeans` | 13 | emmeans123, emmeans123edge 他11 | 尺度・退化 |
| emmeans | `emmprep` | 2 | guide05, meta127 | 尺度・退化 |
| emmeans | `emtrends` | 5 | emmeans123, emmeans123edge 他3 | 尺度・退化 |
| emmeans | `jointTests` | 6 | emmeans123, emmeans123edge 他4 | 尺度・退化 |
| emmeans | `kenwardRoger` | 1 | emmeans123edge | 尺度・退化 |
| emmeans | `pairs` | 10 | emmeans123, emmeans123edge 他8 | 尺度・退化 |
| emmeans | `refGrid` | 6 | emmeans123, emmeans123edge 他4 | 尺度・退化 |
| emmeans | `regrid` | 4 | emmeans123, emmeans123edge 他1 | 尺度・退化 |
