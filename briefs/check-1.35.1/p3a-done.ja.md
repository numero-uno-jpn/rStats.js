# 1.35.1 P3a の報告: 分布と記述統計を covering array で流し直す (2026-12-04、作業中)

土台 ac340716 (途中で HEAD は 67765ef3、設計書だけ)。コミットしていない。docker は `p3a-*` だけ。記録は `experiments/check1351-p3a-log.md`。
時系列 (p2h) のファイルには触れていない。区切りごとに更新する。R はすべて標準入力で流した (`cat lib 実験 | docker run -i ... Rscript --vanilla -`)。

## 1. 分布の d/p/q (`fuzz1351-distributions-dpq`、R の 20 族 59 関数)

### 要因と配列
- `factors/distributions.json`: 全 121 関数の axes を [] (axesEdited、要素ごとの関数なので標本の軸は当てはまらない。特殊関数と同じ扱い)。
  点と位置の引数の種類は配列の extra に: x (d/p: 本体・遠い裾・対数の裾・台の端と外・NaN/NA/Inf・離散の非整数、q: 本体・裾・0 と 1・[0,1] の外・NaN/NA/Inf、
  log.p では対数で)、位置の引数 (shape・df・size など) は default/small/large/extreme (1e-300〜1e300)/edge (0・Inf・境界)/invalid。名前つきの引数
  (mean・sd・rate・ncp など) は要因の表の区分の中で値を引く (custom)。RNGkind の kind・sampleKind の値 "default" の区分名が既定 (なし) と同じだったので
  `"default"` に改名 (edited)。
- 種 1351011〜13 (1.34.1 は配列なし)、各関数 25〜152 件 (群のある lnorm・gamma・logis・cauchy は 3 個の組で 125〜152)。計 10709 件、R は 756 秒。

### 種ごとの KNOWN 外の新しい種類
- 1.34.1 の KNOWN を写しただけ: 59/30/23 → 下の片づけの後 0/0/0。4 つ目の種 1351014 を流し中 (終わりの条件の確認)。

### 直した rStats.js の誤り
1. **plnorm の sdlog = 0** (src/distributions/lognormal.ts): 点の質量 exp(meanlog) のどちら側かを丸めた Math.log(q) で決めていた。V8 の log は 1 ulp ずれることがあり、
   plnorm(1.6193097853019272, 0.482, 0) が 1 (R 0、mpmath で log q − meanlog = −3.76e-17 なので 0)。log q − meanlog を倍々精度で求めて決める。
   R も丸めた log で決めるので、R が 1 で真の値が 0 の 6 件 (log q − meanlog = −1.6e-17〜−5.2e-17) は R と違うまま (KNOWN の NEW-dist-7)。
   回帰の試験 `test/check1351Fixes-p3a.test.ts`。TSDoc は変わらない (コメントのみ)。

### R の誤り・設計の違い (KNOWN、既存の項目に当たるもの)
D0359 (pbeta の形 0 で台の下: R 0.5・1)、D0197 (df(Inf) で df1 < 2 は R NaN)、D0476 (qgamma の scale ≤ 0・rate < 0 は p = 0・1 でも NaN)、D0475 (qnbinom の負の size)、
D0961 の種類 (qnbinom が平均 1e100 超で 20 秒返らない)、D0414 (qhyper の log p = −Inf)、D0220 (qhyper の裾の確率 1e-12 未満: R の phyper は rStats.js の 4 を支持、
R の qhyper は 12)、D0413・D0973 (qsignrank・qwilcox の遠い裾: R 自身の psignrank・pwilcox が rStats.js の分位点を挟む)、D0419 の種類 (pgamma(Inf, rate = 0) R NaN)、
D0202 ((x/scale)^shape があふれる dweibull で R NaN)、D0200・D0042 (dcauchy の分母 π scale (1 + z²) があふれて 0)、D0049 (qweibull で exp(log p) がアンダーフロー)。
1.34.1 の非心の KNOWN (D1018・D0003・D1019・D1020) と ptukey・qtukey・中心の qf (D1021) はそのままの条件。中心 qt の df < 1 (D1023) と中心 qbeta (D0404) は
この配列では当たらない (KNOWN から外した)。

### 差異 DB の案 (新しい種類。根拠は probe 1 `experiments/check1351-p3a-dpq-probe1.{R,txt}` と記録 2 節の mpmath)
- **NEW-dist-1** (r-fails、D0034 の種類): 中心の df が x = 1e300 で df < 1e-100 のとき −Inf (df(1e300, 6.1e-117, 4.5e-273, log = TRUE)、mpmath −1318.574129436)。
  英 "R's central df at x = 1e300 with a degree of freedom below 1e-100 is -Inf on the log scale where the log density is finite (-1318.57 for df(1e300, 6.1e-117, 4.5e-273, log = TRUE))."
- **NEW-dist-2** (r-fails、D0363・D0036 の種類): 非心の dbeta が x = 0・1 で形 1e10 以上なら NaN (密度は 0)、ncp 1e100 超ではどの x でも NaN (対数密度は約 −ncp (1 − x) / 2)。
- **NEW-dist-3** (rounding、D0407 の種類): qunif を min + p (max − min) で計算するので、|min| と |max| が 1e15 倍以上違うと端の近くで桁が消える (qunif(1, −2.5e198, 2.787) R 0)。
- **NEW-dist-4** (r-inaccurate、D0193 の種類): 中心の qt が log p < −300 で 4e-3 ずれる (qt(−468.0916, 1.66, log.p = TRUE) R −1.7025e122、mpmath −1.6957486969319e122)。
- **NEW-dist-5** (r-inaccurate): dhyper の対数が 0 の近くで m か n が 1e10 超のとき相対 4e-6 ずれる (dhyper(1, 412141592897, 7, 1, log = TRUE)、mpmath −1.69844541792945e-11)。
- **NEW-dist-6** (r-fails、D0368 の種類): dlogis で scale が小さく exp(−|x − loc| / scale) がアンダーフローすると 0 (dlogis(2.05e-185, 0, 2.41e-188)、mpmath 9.5767931725e-182)。
- **NEW-dist-7** (rounding): dlnorm・plnorm で sdlog が 0 か 1e-15 未満のとき、丸めた log x − meanlog (差は 1e-17 程度) で決まる。R は最頻値の密度・0.5・点の質量の誤った側
  (dlnorm(5427558.721880707, 15.507, 5.0e-253) R 1.46e245、mpmath 1.5e-89556081697093514637272…)。rStats.js は倍々精度の log。
- **NEW-dist-8** (r-fails): dgamma が最小の正規数の x で形 1e-100 未満のとき 0 (dgamma(2.2250738585072014e-308, 4.5e-278, rate = 3.4e-54)、mpmath 2.0214874434206255e30)。
- **NEW-dist-9** (r-fails): pweibull で x / scale があふれ形が小さいと log の上側が −Inf (値は −(x/scale)^shape = −1)。
- **NEW-dist-10** (r-fails): 中心の pf で df1 q / (df1 q + df2) が 1 に丸まる (df2 < 1e-100) と 1 (pf(1e300, 16.653, 8.8e-117, log.p = TRUE) R 0、mpmath 800 桁で −261.0566871132975)。
- **NEW-dist-11** (r-fails): dnbinom(1e-9, size = 0, mu) が R は NaN (x = 0 なら 0)。rStats.js は R の非整数の許容で 1e-9 を 0 とみなし 1。
- 既存項目への追記の候補: D0359 に pbeta(−Inf, 0, 3) = 1、D0220 に下側でなく上側の小さい確率 (phyper との不一致)、D0413 に log.p の深い裾 (n = 755 で R 0、正しくは 9357)。

### 未解明
なし (d/p/q)。

(1 節は前の担当。2 節から p3c が引き継いだ分)

## 2. p3c (引き継ぎ、2026-12-04 19:10〜) の報告

記録は `experiments/check1351-p3a-log.md` の 3〜8 節。コミットしていない。docker は `p3c-*` だけ (前の担当の `p3a-*` は終わるのを待っただけ)。
`coverage.json` は網羅の数え直しのたびに元に戻した (スクリプトが必ず書くため。差分なし)。

### 2.1 実験ごとのケース数と種ごとの新しい種類 (初出 / うち KNOWN 外)
| 実験 | ケース | 種ごと (初出 / KNOWN 外) | 終わりの条件 |
|---|---|---|---|
| dpq (前の担当の 4 種 + 5 種目 1351015) | 17875 | 59/30/23/15/17, KNOWN 外 0 | 5 種目の新しい種類 1 は既知の原因 (D0197 の種類) |
| extra (新: extraDistr 5 族 d/p/q/r と nextRNGStream・SubStream) | 4781 | 22/9/2/6/4/4/3 (7 種) | 7 種目は 3 種類とも既知: 満たす |
| random (4 種目 1351014 を追加) | 4499 | 7/1/2/0 | 満たす |
| tables | 449 | 4/0/0 | 満たす |
| basic | 2356 | 25/6/6 | 3 種目の 6 種類は既知の原因 (D0305 など)。4 種目 1351014 は R が 1200m で 2 回とも落ちた (exit 137) ので配列から外して 3 種に戻した: 残り |
| pivot (新: tidyr の pivot_longer・pivot_wider) | 142 | 1/0/1 | 3 種目の 1 種類は D0508 (既知) |
| misc | 2394 | 46/8/8 (62 種類、982 件が KNOWN 外) | 未整理 (2.6): 試験は it.skip |
| qcc (新: qcc 系 11 関数) | 3124 | 114/46/33 | 未整理 (2.8): 試験は it.skip |

関数ごとのケース数は各実験の JSON から数えた (dpq は 1 関数 125〜758、extra は 84〜390、random 12〜501、basic 28〜130、tables 29〜89、pivot 51/91、qcc は qcc 2166 ほか)。

### 2.2 直した rStats.js の誤り (回帰の試験は `test/check1351Fixes-p3a.test.ts` に 8 件追加)
1. **qtriang** (`src/distributions/triangular.ts`): 部分の割合が 1 の丸めより小さいと (b = 3.4e-35、c = 0、上側)、最頻値のどちら側かを丸めた 1 で決めて b/2 や c を返していた。小さい部分の側で決め、最頻値の近くの 1 − t は絶対誤差の小さい組から。
2. **ddExp の −0** (`src/internal/ddexp.ts`): e^-746 未満で exp(hi)(1 + lo) が −0 になり、rinvgamma(極小の alpha) が −Inf だった。0 を返す。
3. **dinvgamma・pinvgamma の alpha > 1e15** (`src/distributions/invgamma.ts`): 丸めた z = β/x で計算していたため、z が alpha に近いと密度 Inf (正しくは e^-6.05e173)、確率 0.5 (正しくは 0 か 1)。z を倍々精度で u = z/α − 1 にし、密度は Stirling の厳密な形、裾は Temme の一様展開 (c0 まで)。mpmath と gamma の関数で確認。
4. **df の小さい形** (`src/distributions/f.ts`): q < 1e-20 で log p を倍々精度の 1 − q から取って 0 にしていた (df(2.15e-218, 6.58e121, 2.31e-216, log) が 3.99、正しくは −49.84)。
5. **rmultinom** (`src/random/binomial.ts`): 残りの確率を R は拡張精度で持つ (確率の和から引く)。(1/3)/(1 − 1/3) が 0.49999999999999994 になり件数が 1 ずれた。倍々精度にした (probe で R の連鎖と一致を確認)。
6. **xtabs の dropUnusedLevels** (`src/descriptive/xtabs.ts`): 欠測のある行の水準も使われた水準に数える (R と同じ。probe で確認)。TSDoc も直した。
7. **medpolish の中央値** (`src/models/tukeyEda.ts`): 1e308 付近で (a + b)/2 があふれて overall が Inf。
8. **pmvnorm・pmvt・qmvnorm・qmvt に corr と sigma の両方** (`src/distributions/mvt.ts`): エラーだったのを mvtnorm と同じく sigma を無視して警告に (R が意味のある値を返すため、統合の決定どおり)。TSDoc も直した。
9. **ewmaSmooth** (`src/descriptive/qcc.ts`): lambda が [0, 1] の外でもエラーにしなかった。qcc の文言でエラーに (注: R は −1〜0 の間は値を返し、−1.4 ではこのエラー)。TSDoc に一文。

### 2.3 R の誤りと差異 DB の案 (新しい種類。既存の項目に当たるものは試験の reason に D 番号)
- NEW-dist-12 dlnorm で x·sdlog があふれると 0/−Inf。NEW-dist-13 qgamma の形 < 1e-100 で最小の正規数 2.225e-308 (真は 0)。NEW-dist-2 の広げ (非心 dbeta は ncp ≥ 1e10 で NaN)、NEW-dist-8 の広げ (dgamma の形 < 1e-100 で 0、R の log = TRUE は有限)。
- NEW-extra-1 invgamma の beta ≤ 0 (extraDistr の d・q・r は値、p は NaN、rStats.js は全部 NaN)。NEW-extra-2 extraDistr の dinvgamma・pinvgamma の alpha > 1e15 (丸めた β/x: 対数密度 +5.07e172、確率 0.5 が真は 1)。NEW-extra-3 extraDistr の分位点関数が p = −1e-300 や log p = 1e-300 を端とみなす。NEW-extra-4 ptriang(x = a = c) が NaN。NEW-extra-5 qinvgamma の alpha < 1e-100 (1.3 % ずれ、Inf の代わりに 2^1022)。NEW-extra-6 dkumar で a·b があふれると NaN。NEW-extra-7 dpareto の大きい a (a = 1e20 で 1)。D0142 の種類として dkumar・qkumar・rkumar の 1 − x^a / 1 − u^(1/b) の桁落ち。
- NEW-rand-1 rlogis の負の scale で値を返す。NEW-rand-2 rweibull の scale 0 は shape 0 でも 0。NEW-rand-3 rWishart の df NaN で NaN 行列。NEW-rand-4 rWishart(n ≤ 0 / NA) が 1 個返す。NEW-rand-5 mvrnorm の tol < 1e-8 と特異な Sigma (1e-17 の固有値の符号)。
- NEW-desc-1 (意図的) pivot_wider で values_fn = length の整数列に −1.5 の fill を tidyr は拒む。NEW-desc-2 (意図的、文書済み) skewness・kurtosis・meanAD・modes は NA を落とす (DescTools は NA)。**所有者の判断が要る** (統合の「R が意味のある値なら合わせる」に当たるが、文書にある挙動で、変えると API が変わるため直していない)。NEW-desc-3 density の n < 1 (R は 1 点を返す、rStats.js はエラー)。
- 「R だけが止まる」(D0401 の種類) として KNOWN: pmvnorm の 1 次元で corr だけ、pmvt の整数でない df、pbvnorm・pmvnorm の lower > upper (misc、2.6)、ftable の 1 次元、marginSums の margin なし (全次元 1 か 1 次元)、addmargins の margin を名前で (R は番号だけ)、tapply の全 NA の index、hist の Scott/FD で 1 値、mvrnorm の整数でない n、rWishart の特異な Sigma。
- 判断の根拠 (統合の一覧): subset の select と merge の by・by.x は試験の作りの誤り (文字列の列が数として渡っていた) で、直したら違いなし (merge の by と by.x の併用は R でも by.x が使われる: probe)。marginTable の次元名も作りの誤り (R の表は常に A, B, … の名前を持つ)。medpolish の maxiter −1・0・0.5 は D0940 (R の 1:maxiter)。pbirthday の classes 0 (R は NaN か 1、0.5 では −1.19e30) は値に意味がないので KNOWN (2.6)。

### 2.4 未解明
- UNRESOLVED-desc-1: density で from = to (重みつき、n = 2) の y が 1.4e-5 相対ずれる。実験 0 回。
- qcc 系の未整理 (2.8) と、rStats.js の dgamma が形 1e16 の最頻値付近で mpmath に対し対数で 1e-8 ずれる (試験の許容内なので未着手)、qf(1.19e-46, 3.68e236, 2139.3) が 1 (pf(1, …) は 0.496。distributionProperties の既知の違いを外したので今はどの試験も触れない)。

### 2.5 exempt に入れたもの (`briefs/check-1.35.1/exempt.json` options)
pbirthday・qbirthday の exact (rStats.js だけ)、pivotLonger の onWarning (rStats.js だけ)。fn-map に pivot_longer・pivot_wider のオプション名、pmvnorm・pbvnorm・.Random.seed・.Random.seed<- を追加。

### 2.6 misc (未完)
前の担当の流しを受けて比べた (rStats.js の準モンテカルロが重く 1 回 12〜27 分)。直したのは pmvnorm 系の corr と sigma の併用 (2.2 の 8) と、
試験の qmvnorm・qmvt の参照確率が不正な df で例外を投げて試験ごと止まっていたこと (NaN に)。残る 62 種類の大半は配列の不正な水準で、
統合の方針での分類案: R だけが止まる → KNOWN (pmvnorm・pmvt・pbvnorm の lower > upper 約 230 件、1 次元で corr だけ、整数でない df、
qmvt の two.sided で p < 0.5、dmultinom の非整数 x は逆に R が値)、R の値に意味がない → KNOWN (pbirthday・qbirthday の classes 0・
coincident 0 や 0.5、df 0 の pmvt・qmvt、psmirnov・qsmirnov の不正な sizes や p)。**rStats.js の誤りの候補 (未確認)**: maxpts が 0・0.5・−1 の
とき 1 次元で NaN や 0 や 2 倍の値 (pmvt(−Inf, −0.379, df = Inf, sigma 0.767, maxpts 0.5) が 0.665、R 0.333 = pnorm)、corr と sigma の両方で
corr が特異なとき NaN (R 1)、qmvnorm・qmvt が分散の大きい sigma で離れる (0.125 対 0.214)、qsmirnov の p = 0・1 の端 (R −1・Inf、
rStats.js 0・1) と psmirnov の exact = FALSE で 4e-6、log.p の裾 (R 0 対 rStats.js e^-764)。試験は `it.skip` にし、理由をコメントに書いた。
既定の試験の時間 (120 s) では終わらないので 30 分の上限を付けた。

### 2.7 網羅の数の変化 (`--from-experiments` で数え、coverage.json は元に戻した)
distributions: 未照合の関数 57 → 0、キー 109 → 0、値 15 → 0、組 45828 → 40、3 つ組 20983 → 0。descriptive: 関数 28 → 0、キー 114 → 0、値 41 → 0、組 29673 → 1415、3 つ組 8431 → 301 (残りは qcc・cusum・ewma・pivot・merge など。qcc は試験を飛ばしているので数は参考)。

### 2.8 qcc 系 (未完)
実験 `fuzz1351-descriptive-qcc` (11 関数、3 種、3124 件) と試験を作ったが、1680 件 193 種類が違い、整理は途中。多くは配列の不正な水準 (負の sizes、範囲外の confidence.level、NA の limits、1 未満の run.length) を qcc が受け付けて rStats.js が拒むもの。直した試験の作り: NA を beyond・runs から除く (D 文書どおり)、oc.curves は型ごとの関数を呼ぶ (総称関数は p・c 系で n を nsigmas に部分一致させる)。rStats.js の誤りの候補 (未確認): processCapability の indices が R のちょうど 2 倍 (−7.53e275 対 −3.77e275)、paretoChart の同数の並びと 1e8 で NaN、ewma の lambda 0 で sigma NaN (R 0)、mqcc が対角の cov を特異と判定、oc.curves の u の裾が 2.5 倍、cusum の newsizes 0 での長さ。試験は `it.skip` (理由をコメントに)。

### 2.9 TSDoc の要る所 (英文を直したので P6 で訳の更新)
`XtabsOptions.dropUnusedLevels`、`MvtOptions.corr`、`ewmaSmooth` の説明。

### 2.10 既存の試験の期待値を変えた所と根拠
- `test/extradist.test.ts` "inverse gamma: huge alpha, a subnormal gamma quantile": 期待値 0.5 (丸めた z での pgamma) → 1。根拠 `experiments/check1351-p3c-extra-mpmath1.txt` (β/x が alpha の 2.03e17 標準偏差下)。
- `test/helpers/distributionKnown.ts`: F の "extreme df" の既知の違いを削除 (df の修正で使われなくなった)。根拠 `experiments/check1351-p3c-dpq-mpmath1.txt`。その例の qf の問題は 2.4 に。

### 2.11 変更したファイル (p3c)
- src: `distributions/invgamma.ts`、`distributions/triangular.ts`、`distributions/f.ts`、`distributions/mvt.ts`、`random/binomial.ts`、`internal/ddexp.ts`、`descriptive/xtabs.ts`、`descriptive/qcc.ts`、`models/tukeyEda.ts`
- 試験: `test/fuzz1351-distributions-{dpq,misc,random,extra}.test.ts`、`test/fuzz1351-descriptive-{basic,tables,pivot,qcc}.test.ts`、`test/check1351Fixes-p3a.test.ts`、`test/extradist.test.ts`、`test/helpers/distributionKnown.ts`、`test/helpers/fuzz.ts` (keepStrings の追加だけ)
- 実験: `experiments/fuzz1351-distributions-{extra}.R`・`fuzz1351-descriptive-{pivot,qcc}.R` (新)、`fuzz1351-distributions-{random,dpq}.R` と `fuzz1351-descriptive-{tables,basic}.R` (直し・種の追加)、出力 `experiments/fuzz1351-{distributions-dpq,distributions-misc,distributions-random,distributions-extra,descriptive-basic,descriptive-tables,descriptive-pivot,descriptive-qcc}.json`、probe と mpmath `experiments/check1351-p3c-{dpq-probe1,extra-probe1,errors-probe1,random-probe1,tables-probe1}.{R,txt}`、`experiments/check1351-p3c-{extra,dpq}-mpmath1.{py,txt}`、記録 `experiments/check1351-p3a-log.md`
- oracle の写し: `oracle/_fuzz1351-{distributions-dpq,distributions-random,distributions-extra,descriptive-tables,descriptive-basic,descriptive-pivot,descriptive-qcc}.R`
- briefs: `arrays/fuzz1351-{distributions-extra,descriptive-pivot,descriptive-qcc}.json` (新)、`arrays/fuzz1351-{distributions-dpq,distributions-random}.json` (種の追加)、`fn-map.json`、`exempt.json`、この報告
- `scripts/r-experiment-check.mjs` (extraDistr・parallel・tidyr と公開関数の一覧。全実験と oracle で問題の変化は library() の 5 行が消えただけ)

### 2.12 oracle/fuzz1351.R に足すべき実験とパッケージ
実験 `fuzz1351-distributions-extra` (extraDistr, parallel)、`fuzz1351-descriptive-pivot` (tidyr)、`fuzz1351-descriptive-qcc` (qcc)。種を足した `fuzz1351-distributions-dpq` (5 種)・`-random` (4 種)。basic は 3 種のまま。experiments/ の JSON の 5 種目・4 種目は 1 種だけの流しを関数ごとに後ろへ継いだもの (行は他の種に依らない)。fixture の作り直しでは全種を一度に流す。

### 2.13 残り
misc と qcc 系の整理 (2.6・2.8、どちらも試験は it.skip)、basic の 4 種目 (メモリ)、UNRESOLVED-desc-1、NEW-desc-2 の判断。
新しい試験 (extra・pivot・qcc) は fixture がまだないので、fixture を作るまでは FUZZ_FROM_EXPERIMENTS=1 でだけ通る (統合の決まり (1))。


### 2.14 全体の試験 (Node 24、2026-12-04 21:0x、p3b の変更も含む作業ツリー)
9108 通過、15 失敗、37 飛ばし。失敗の内訳: fixture のない fuzz1351 の試験 (distributions・descriptive の 6 本は `test/fixtures/fuzz1351/{distributions,descriptive}.json.gz` がないため。`FUZZ_FROM_EXPERIMENTS=1` ではすべて通る)、p3b の回帰の 3 本、`fuzzCoverage.test.ts` 5 件 (regression の factors と、exempt に入れた pbirthday・qbirthday の exact で todo の組の数が変わったため: きれいな作業ツリーで `--write-todo`)、`fuzz135-realdata` は負荷で 120 s を超えただけ (単独では 71 s で通過)。変更した関数を使う既存の試験 (grep で拾った約 80 本、fuzz135-descdist を含む) はすべて通過。`npx tsc --noEmit` は p3b の 1 件だけ。
