# 組 D (試験の細部) の作業報告 — 1.34.0

- 日付: 2026-12-02。触ったのは `test/` の既存ファイルと `test/helpers/` だけ (新しいファイルは `test/helpers/timing.ts` の 1 つ)。src・差異 DB・CHANGELOG・文書は触っていない。R・Docker は使っていない
- 確認: `npx tsc --noEmit` (自分のファイルに誤りなし。残る誤りは組 B の `test/helpers134.test.ts` と `test/mvt.test.ts` のもの)、変えたテストファイル 83 本をまとめて実行 (結果は末尾)

## 1. 壁時計の時間を測る判定 (7a)

### 仕組み: `test/helpers/timing.ts` (新規)

- `expectWithin(limitMs, f, label, { tries })`: f を測り、上限を超えたら測り直し、**全部の試行で超えたときだけ**失敗する (上限 10 s 未満は 3 回、10 s 以上は 1 回。乱数を引く計算は `tries: 1`)。最初の実行の値を返す
- 上限は**機械の速さで伸ばす**: 試験ファイルごとに 1 度、ライブラリと無関係な基準の計算 (log と sin を 1e6 回、開発機で 30 ms) を 5 回測って最良値を取り、開発機より遅ければその比だけ上限を長くする (`speedFactor()`、1 未満にはしない)。さらに `RSTATS_TIME_FACTOR` で掛けられる (遅い CI 用)
- `RSTATS_TIME_LOG=1` で各計測の時間を出す (上限と実測の距離を見るため。`--silent=false` と一緒に)
- 上限の決め方: 通常の時間の 10 倍以上、かつ防ぎたい失敗 (返らない・反復が上限まで回る・二乗の計算) の時間より下。各箇所のコメントに両方を書いた

### 置き換えた判定 (`expectWithin` 50 か所、うち 3 つは補助関数でループの全呼び出し + distributionProperties)

| ファイル | 旧上限 | 新上限 | 実測 (負荷あり) | 防ぐもの |
|---|---|---|---|---|
| rev25・rev45・rev47 (`quick`) | 100 ms | 500 ms | 0.1〜6.5 ms | 拒否が計算の前に来ること (旧: 5 s〜20 分) |
| rev47 Debye | 100 | 500 | 0.5 ms | 漸化式 (秒単位) |
| rev12 ×2 | 100 | 500 | 0.1 ms | 8 GB の配列・1 値 3.4 s |
| issue123_rev | 100 | 500 | 0.3〜11 ms | 呼び出し回数 0 で見る (時間は補助) |
| issue72_rev | 100 | 500 | 0〜28 ms | 2^31 回の積 |
| review45・46 | 1000 | 1000 | 0.4・5 ms | 50 分・返らない |
| review47 SPEC-007 / SPEC-009 | 200 / 500 | 200 / 500 | 0.1 / 1.2 ms | 1.4 s / 4〜6 s |
| review49・52・57・59 | 500・200・500・200 | 1000 | 0.2〜2.5 ms | 終わらない反復 |
| locationScaleExtremes | 1000 | 1000 | 0.5 ms | 1e9 項の和 |
| extremeAccuracy qt / qbeta | 50 / 100 | 200 / 200 | 0.1 / 9.5 ms | 約 1 s / 800 ms |
| extremeAccuracy qbeta・qf ×3 (返らなかったもの) | 100 | 1000 | 0〜9 ms | 返らない |
| extremeAccuracy qtukey nranges 2 | 500 (負荷で 520 ms で落ちた) | 3000 | 305 ms | 返らない |
| extremeParameters `timed` (全呼び出し) | 1000 | 3000 | 最大 441 ms (初回の ptukey) | 返らない |
| twoByTwo wald・score | 2000 | 2000 | 20・5 ms | 12.2 s・22.1 s |
| glmerEdgeFit A2 / A3 | 5000 / 30000 | 5000 / 60000 (test timeout 60 s → 300 s) | 16 ms / 4.2 s | 上限まで回る探索 / 数分 |
| ts132edge fft 2^20・100003 / structTS | 20000 / 10000 | 60000 / 10000 | 4.2 s・0.6 s / 0.23 s | 二乗の変換 / 止まらない最適化 |
| optim131edge polyroot 200 | 5000 | 5000 | 0.46 s | — |
| fisher 3×5 | 20000 | 20000 | 1.5 s | — |
| rest133edge bs・interpSpline・medpolish / free1way | 5000 / 20000 | 5000 / 60000 | 0.08〜0.3 s / 4.1 s | 二乗の計算 |
| qccbt118Edge btm | 5000 | 20000 | 0.9 s | — |
| tests128edge kwAllPairsConover | 5000 | 10000 | 0.57 s | 2e5 値の対の二乗 |
| wilcox46 拒否 | 3000 | 20000 | 2.1 s (比 1.5 しかなかった) | 正確分布の計算 |
| emmeans124edge nests | 5000 | 5000 | 0.1 s | — |
| emmeans123edge dunnettx / KR | 5000 / 10000 | 20000 / 10000 | 1.0 / 0.32 s | — |
| meta127edge rmaMv | 60000 | 10000 | 0.35 s | 止まらない最適化 |
| boschloo 60000 対 1 | 10000 | 10000 (速さで伸びる) | 1.3 s | 設計上の上限 10 s |
| survival126edge coxme 2e4 行 | 10000 (timeout 60 s) | 30000 (timeout 300 s) | 2.3 s | — |
| edge116117Third tobit 1e5 行 | 10000 | 30000 | 2.7 s | 二乗の計算 |
| tdroc119Edge n = 5000 | 15000 (timeout 60 s) | 30000、tries 1 (timeout 300 s) | 2.0 s | — |
| multinomEdge 20000 行 / 180 係数 | 5 s / 10 s | 5000 / 30000 | 0.16 / 2.0 s | — |

- **distributionProperties** (`test/helpers/properties.ts`): 1 回の呼び出しが上限を超えたら**さらに 2 回測り、3 回とも超えたときだけ** "time" の違反にする。上限は試験側で `1000 * speedFactor()`。上限を 100 ms に下げて流して確かめたところ、最も遅い呼び出しは qtukey の約 110 ms (1 s まで約 9 倍)。fuzz 台本 (`scripts/fuzz-distributions.mjs`) は既定のまま (`timeLimitMs` を渡すので、再計測だけが効く)
- **ログだけの計測** (acf・hclust・kmeans・dist・cmdscale・tamhaneT2Test・rq・grubbsTest・manova・cancor・pageTest・lda・ca-acf-sammon・cluster-mds・regression18-edge) は判定がないのでそのまま
- **重い試験の timeout** (負荷のある実測で 120 s に近いもの): equivalence「is dual to binomDiffCI」80 s、tdroc119Edge「small adjusted p-values」×2 (93 s)、regression18-edge「fits 100000-row rq, GEE, glmnet」83 s → 600 s。mixedConfint (case ループ、sleepstudy の尺度 37 s)、tsEdge120 (ets の短い系列 34 s)、statsTs の ar (mle 31 s)、glmnet 多項 28 s、tests128 kwManyOneConover 26 s → 300 s。autoArima は既に 600 s

## 2. スキップ (thresholds.test.ts) と `where`

- 38 件の skip のうち **3 件を本物の検査に**した (skip は 35 件に):
  - `distributions/nt.ts:1089` (df = 5e-324): pt・dt・qt (ncp 3 通り、全 tail) が df = 1e-323 の値と一致することを確かめる。通る
  - `distributions/t.ts:226` (qt が最大の double を超える): p0 = P[T > 1.8e308] の (1 ∓ 1e-9) 倍で ±Infinity と有限値に分かれることを df = 0.001, 0.1, 0.5、両側で確かめる。通る
  - `distributions/negbinomial.ts:218` (qnbinom の開始値が double を超える): **src の誤りが見つかった** (下の「見つけた問題」)。中央値 24·size が最大の double を超えるときだけ Infinity になるはず、という検査にして、今は失敗するので `KNOWN` (生きている誤りの一覧。直ると「不要」で失敗する) に 1 件入れた
- skip の 38 行の `where` をすべて確かめ、ずれていた 24 行を今の行に直した (incbet 944、gamma 58、nbeta 316/304・292/293/304・522/559・682/917・909、nchisq 618・644・670・524/545、nt 143/299/154/134/293/283/334・1089、t 143/165/243・226、igam 431、loader 444・477、incbet 962、beta 235、negbinomial 218、tukey 520・166/174/951、discrete 92、lognormal 139、weibull 52・99)。skip の理由の文の中の参照 (`incbetTemme.ts:187` → 193、`nchisq.ts:658` → 677) と、それが指す試験の行 2 つ (`incbetTemme.ts:193`・`:199`、`nchisq.ts:677`) も直した
- **`anchors` を追加**: Entry に「`where` の各行にあるはずのコードの一部」を持たせ、表の整合の試験 (`the table is consistent ...`) が src を読んでその行に文字列があることを確かめる。skip の 38 行と上の 3 行 (計 41 行) に付けた。行がずれると試験が落ちる
- **残したもの**: skip でない 280 行の `where` には `anchors` がなく、そのうち 123 行・154 か所は空行・コメント・括弧を指していて古い可能性が高い (検査そのものは公開 API を通すので、行番号は案内だけ)。直すには各行の条件を src で探す必要があり、量が多いので残した。`anchors` を足していけば同じ仕組みで守れる
- **注意 (他の組へ)**: anchors のある 41 行のファイル (src/special/igami・incbet・incbetLargeA・incbetTemme・beta・gamma・igam・loader、src/distributions/nbeta・nchisq・nt・t・beta・negbinomial・tukey・lognormal・weibull、src/internal/poissonMixture・invert・discrete) の行がずれると `thresholds.test.ts` が落ちる。組 E が未使用のコードを消すとき (特に `src/special/gamma.ts` の `stirfXsf`・`MAXSTIR`) は、その行の `where` を直すか、消した枝の項目 (`special/gamma.ts:58` の "dead code" の skip) を表から消す必要がある

## 3. fixture があるときだけの照合 (2b)

- `hasFixture` の分岐 22 か所 (htest-basic 18、bessel・psigamma・choose・multinom 各 1) を外し、照合を無条件にした (fixture が無ければ読み込みで失敗する)。使われなくなった `hasFixture` は `test/helpers/fixture.ts` から消した
- audit・audit_q の `existsSync` を外した (28 の mpmath fixture はすべてコミット済み)
- rest133powerfree1way の「長い R の実行が記録されていれば」の早期 return 2 つを外した (`experiments/rest133-power-free1way3.json` はコミット済み)
- 本当に省略してよいものとして残したのは `test/helpers/fixture.ts` の `.ref.json` の `existsSync` だけ (R が不正確な関数にだけ置く高精度の参照値なので、無いのが普通)

## 4. 緩い許容誤差 (3)

計測の方法: 対象 25 ファイルの比較に一時的に記録を差し込んで流し、各行の実測の最大誤差を集めた (差し込みは元に戻した)。反復で解くモデルは、実測より緩くても R の停止点で決まる幅を残した (停止点は Math.log などの最後の桁で動きうる。guide09 のコメントにある Node の版で 6e-10 と 6e-8 の例)。

### 締めたもの (旧 → 新、実測)

| 場所 | 旧 | 新 | 実測 |
|---|---|---|---|
| glmerAgq「logLik is the log-likelihood」 | `toBeCloseTo(-92.0, 0)` (±0.5) | Laplace の logLik との差 < 0.1 | 9.1e-3 (K = 2 と Laplace の差) |
| review18 dnbinom の log | `toBeCloseTo(.., -300)` (相対 7e-9) | 相対 4ε | 2.2e-16 |
| forecastSimple ts_z24 (stlf) | 1e-3 | 3e-4 | 2.8e-5 |
| formula122 multinom 係数 | 1e-3 | 5e-4 | 4.7e-5 |
| meta127edge PLO の beta | 1e-3 | 2e-5 | 1.5e-6 |
| ts132structts 残差 | 1e-3 | 1e-4 | 7.7e-6 |
| survival126 frailty df の θ | 1e-3 | 3e-4 | 2.4e-5 |
| guide05 rma・予測・moderators・emmeans・regtest (8 行) | 1e-6〜1e-4 | 1e-10 | 9e-14 以下 |
| guide05 rma.mv UN の分散 | 1e-4 | 1e-5 | 1.0e-6 |
| guide04 Tukey の p 値 / coxmeAnova の χ² | 1e-6 / 1e-5 | 1e-10 / 1e-9 | 8.6e-13 / 8.5e-12 |

### 理由を書いたもの (値は変えず)

- 行に書いた: glmerAgq、guide05 (rma.glmm の停止 2e-5、rma.mv の停止 3e-8 と profile の 5e-4、robust)、guide09 (印字の 5 桁、nlm の差分ヘッセ行列)、guide11 (R の検出力はシミュレーション、ppr)、emmeans124 (R の表は F を小数 3 桁に丸める: 121.836)、formula122edge2 (nnet の停止)、meta127edge (rma.glmm の停止)、ts132structts (平滑化は各自の当てはめ)、survival126 (境界の分散、frailty の AIC 4.2e-3)、timeROC (同順位の iid の形 2.3e-4、漸近と厳密の比は R との比較でない)、rest133powerfree1way (R のモンテカルロ誤差)、optim131polyroot (重根は ε^(1/m) 動く: 1e-2・6e-6・1e-4)、optim131mle (optim の差分ヘッセ行列)、optim131nlm (gradtol 1e-6、1e8 での絶対 1e-3)、nls (R と比べていない)、rest133aov (model.tables の印字 3 桁)、grubbsTest (R と比べていない、ずらしで桁が落ちる)、polr (optim の差分ヘッセ行列)
- ファイルの先頭に「Tolerances:」の段落を書いた (実測の範囲つき): ordinal125、meta127、survival126、meta127edge、multinomEdge、guide03、guide04、formula122、rest133free1way2、regression117Edge
- 既に理由があったので触らなかった: emmeans123 (168・273・410 行のコメントが 171・276・414 も覆う)、forecastArima、tests128、mediation、edge116117Third、rest133ppr、meta (63 行)、multinomreg・optim131edge・optim131nlm・optim131mle・ts132structts の先頭

### 残したもの

- rlm:326, 329 (正確な S 推定との 1e-4): 決定的な S の初期値がなぜ 1e-4 なのかを src を読まずに確かめられなかった
- 3b のうち forecastSimple の他の行、guide09 の残り、optim131edge の行ごとの理由: 実測では許容誤差の 1/10〜1/100 で、どれも R の最適化の停止に由来する (先頭や近くのコメントにある)。行ごとの理由までは書いていない
- 実測で 100 倍以上緩いが反復の停止点に依るもの (optim131mle の係数、ordinal125 の一部、multinomEdge、meta127 など): 締めると Node の版で落ちうるので締めなかった

## 5. knownDifference (4)

- **使われなくなったものは失敗する仕組みを入れた**: `fixtureSuite` (`test/helpers/suite.ts`)、`htestSuite` (`htest.ts`、`knownDifference` と `substitute`)、`randomSuite` (`random.ts`、`knownDifference` と `streamDifference`) は、渡された除外が 1 件も働かないと失敗する (`distributionKnown.ts` と同じ考え方)。fixture も計算も決まっているので不安定にはならない。42 ファイル 448 件を流して、働かないものを次のように片づけた:
  - nbinom `qgeom` の `nearOne`: 0 件 (境目は `discreteCdf` が受ける) → 外した
  - specialextra `erfcinv` の `refDifference`: 0 件 → 外した
  - extradist `dtriang`・`dlaplace` (ループで全部に渡していた `differenceFrom`): 0 件 → この 2 つにだけ渡さないようにした (`exactDensity`)。報告の「darcsine_regions」は referenceSuite で knownDifference を持たない (調査の台本の取り違え)
  - **新たに見つかった 2 件**: binomCI の wilsoncc の打ち消し (x = 1, n = 1000, 0.999999 で 1.7e-13 だったもの、今は許容誤差の内) → 外した。cor の `substitute` (1e-200 のデータで R 4.5.2 が出した "the standard deviation is zero") → fixture (R 4.6.2) にその警告がもう無いので外した
- **randomSuite** は除外の数と理由を他と同じ形で出す (`rother: ..., 1 excluded as known differences (rlogis with a negative scale: NaN, R draws)` など。rother・rbinom・rnbinom で働いている)

### 差異 DB への提案 (differences/ は触っていない)

1. **D0113 に関数名を足す** (内容は既にある): `functions: ["ansariTest"]`、`rFunctions: ["ansari.test"]`。htest-basic の ansariTest の knownDifference "R's exact Ansari-Bradley probabilities carry rounding" はこの項目。調査で「DB に無い」とされたのは functions が空だったため
2. **「p が 1 に極めて近い離散分布の分位点」を項目にする**: 今は文書 (`differences/document.json`) の見出しと地の文 (`qpois(0.999999999999999, 1e5)` …) だけで、項目 ID も関数名もない。提案:
   - section: ["Where R is inaccurate and rStats.js is closer to the truth", "Discrete quantiles with p extremely close to 1"] / ["R が不正確で rStats.js の方が真の値に近いもの", "p が 1 に極めて近い離散分布の分位点"]
   - class: `r-inaccurate`、functions: `qbinom`、`qpois`、`qnbinom`、`qsignrank`、`qwilcox`、rFunctions: `qbinom`、`qpois`、`qnbinom`、`qsignrank`、`qwilcox`
   - en: "For calls such as `qpois(0.999999999999999, 1e5)`, where 1 − p is below 1e-12, R compares distribution-function values close to 1, and the rounding of 1 − (small value) shifts the answer by a few units. rStats.js compares the small probabilities of the opposite tail and is not affected."
   - ja: 「`qpois(0.999999999999999, 1e5)` のように 1 − p が 1e-12 より小さい呼び出しでは、R は 1 に近い分布関数の値を比べ、1 − (小さな値) の丸めで答えが数単位ずれます。rStats.js は反対側の小さな確率を比べるので影響を受けません。」 (今の地の文と同じ)
   - (試験の理由の文 "p is close to 1 and R's decision is determined by rounding" は gamma・beta・nbinom・rank が使う)

## 6. 失敗しえない検査 (7b)

- emmeans123edge「all means of a by group non-estimable」(題名を「all contrasts of a by group non-estimable (only g1 left in h2)」に): `expect(true).toBe(true)` をやめ、h2 の 3 つの対比の推定値と p 値が NaN であること、h1 の 3 つの p 値が h1 の 3 平均だけの Tukey (ptukey(|t|√2, 3, df)) と 1e-12 で一致すること (NaN の行が族を大きくしない) を確かめる
- 同じ題名の it 7 組の題名を変えた: equivalence (tost / binomDiffEquivalenceTest)、lmerReport014 (exact fit / term without columns)、numberLevels、plotstats (6 つに関数名)、qccbt118Edge (control chart / Bradley-Terry)、rest133tukey (medpolish / line)。全ファイルで同じファイル内の重複題名が 0 になったことを確かめた

## 7. 死んだコード (7d)

`src/special/gamma.ts` の `MAXSTIR` (25 行) と `stirfXsf` (53 行、58 行で MAXSTIR を使う) はどこからも呼ばれない (grep で確認)。組 E に任せる。消すときは thresholds.test.ts の `special/gamma.ts:58` の項目 ("dead code") も消すこと (anchors の検査が落ちる)

## 見つけた問題 (src、直していない)

- **qnbinom が最大の double の近くで NaN と誤った Infinity を返す**: prob < 0.05 の開始値 g / −log(1 − prob) (ガンマ近似) は prob = 0.04 で中央値 24·size より約 2 % 大きく、先に double を超える。そのため size = 7.34e306〜7.49e306 (中央値 1.762e308〜1.798e308 は最大の double より下) で `Infinity`、size = 7.2e306〜7.33e306 で `NaN` を返す (`qnbinom(0.5, 7.3e306, { prob: 0.04 })` は NaN、正しくは約 1.752e308)。`src/distributions/negbinomial.ts:210-218` (開始値の溢れを答えの溢れとみなしている) と、その下の探索 (NaN になる側) の問題。thresholds.test.ts の `KNOWN` に記録した (直すと「不要」で試験が落ちるので、その項目を消す)。組 C か次の版で

## CHANGELOG の案

- Tests: time limits no longer depend on the machine: a timed computation is timed again before it fails, and the limits (guards far above the normal time, with the failure they guard against in a comment) grow with the speed of the machine, measured against a reference computation (`test/helpers/timing.ts`; `RSTATS_TIME_FACTOR` for a slower runner, `RSTATS_TIME_LOG` to print the times). distributionProperties' "time" violation needs three slow calls in a row. Heavy tests near the 120 s default have their own timeouts.
- Tests: a comparison with R no longer disappears when its fixture is missing (`hasFixture` and `existsSync` removed); a `knownDifference`, `substitute` or `streamDifference` that no case needs fails its suite, and the five that no longer applied were removed; randomSuite prints its known differences.
- Tests: thresholds.test.ts: the line numbers of the skipped entries brought up to date, checked by `anchors` (a piece of the code on each line); three skipped entries are tests now, one of them recording a bug of qnbinom near the largest double (`KNOWN`).
- Tests: tolerances against R have their reasons next to them (R's optimisers stopping early, Monte Carlo, rounding in R's printed tables), and ten were tightened to about ten times the observed error; a check that could not fail (emmeans123edge) now checks the NaN rows and the size of the Tukey family; duplicated test titles renamed.
- (src の誤り) qnbinom near the largest double: NaN or Infinity where the quantile is below it — 直したときに。

## TSDoc・CONTRIBUTING

src の TSDoc は変えていない。CONTRIBUTING (組 A) に足すとよいもの: 「時間を測る試験は `test/helpers/timing.ts` の `expectWithin` で、上限は通常の 10 倍以上かつ防ぐ失敗の時間より下 (コメントに両方)」「`knownDifference`・`substitute` は使われなくなると失敗する」。

## 試験の実行

- 変えた 83 ファイルをまとめて (`--maxWorkers=4`、他の組の作業と同時で負荷あり): 2022 件中 1987 通過、失敗 0、skip 35 (thresholds の残り)
- `npx tsc --noEmit`: 自分のファイルに誤りなし (組 B の helpers134・mvt の誤りが残る)
- 全体の試験は流していない (規則どおり)
