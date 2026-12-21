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

## 3. p3e (misc と qcc 系の仕分け、2026-12-04 21:00〜12-05 01:40) の報告

記録は `experiments/check1351-p3a-log.md` の 11・12 節。コミットしていない。docker は `p3e-*` だけ。途中で HEAD が df821017 (fixture) に進んだ。

### 3.1 関数ごとのケース数と種ごとの新しい種類 (KNOWN 外 / うち新しい原因)
| 実験 | ケース | 種ごと (仕分け前の KNOWN 外の初出種類) | 追加の種 (仕分け後の新しい種類) | 終わりの条件 |
|---|---|---|---|---|
| qcc (8 種、8350 件: qcc 5772・shewhart.rules 112・cusum 619・ewma 613・ewmaSmooth 237・oc.curves 305・process.capability 270・mqcc 126・qcc.overdispersion.test 157・pareto.chart 72・qcc.groups 67) | 3 種は 3124 件 | 114/46/33 | 1351014: 7 (新原因 5)、1351015: 3 (新原因 1)、1351016: 3 (新原因 1、ほか rStats.js の誤り 1 を修正)、1351017: 2 (新原因 1)、1351018: 1 (既知の原因 NEW-qcc-25) | 満たす (最後の種は既知の原因だけ) |
| misc (5 種、3979 件: dmultinom 187・pbirthday 156・qbirthday 135・psmirnov 139・qsmirnov 106・pmvnorm 779・pmvt 779・pbvnorm 150・qmvnorm 773・qmvt 775) | 3 種は 2394 件 | 46/8/8 | 1351014: 2 (新原因 1: NEW-misc-9、qmvt の負の df で R の根探しが止まる)、1351015: 2 (既知の原因 D0898・R の 30 秒) | 満たす |

種は 1 種ずつ流して実験の JSON の関数ごとの後ろに継いだ (2.12 と同じ。行は他の種に依らない)。fixture の作り直しでは全種を一度に流す
(oracle/fuzz1351.R の qcc は 8 種、misc は 5 種。R は 1 種あたり qcc 4〜17 分、misc 6〜8 分、混んだ機械で)。

### 3.2 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p3a.test.ts` に 11 件)
qcc 系 (`src/descriptive/qcc.ts`・`qccTools.ts`、根拠 `experiments/check1351-p3e-qcc-probe1.txt` ほか):
1. np の UCL が n を超えた (qcc は n で頭打ち)。2. g の限界を与えた std.dev から計算していた (qcc は中心から c√(1−1/c))。
3. 欠測の群の大きさが 1 (qcc は 0。sizes なしの全図、newdata も。c 図の等しい大きさの検査は欠測でない群で)。
4. xbar.one・c・g で大きさが違うと限界を群ごとに出していた (限界は大きさに依らない: 1 組)。
5. c 図の newsizes が互いに違っても通した (qcc の検査)。6. `type` が必須だった (qcc は "xbar" を警告つきで仮定: 型を省略可にし同じ警告)。
7. cusum・ewma で newdata なしの newsizes をエラーに (qcc は使わない)。
8. processCapability: 信頼水準を検査しない、仕様限界が両方欠測でも通す、ν の d² があふれて Cpm の区間が NaN。
9. mqcc: center と cov を与えたとき変数の尺度をデータから取り cov を Inf/0 に (「特異」)、信頼水準を検査しない、
   T2.single で center を与えたとき共分散を平均の周りで (qcc は与えた center の周り。probe ではなく case 4007 の R の値)。
10. paretoChart の欠測 (並べ替えの比較が NaN で順が崩れ和が NaN。qcc は欠測を最後に、和から除く)。
11. xbar 図の重みつき中心が等しい値で数 ulp ずれる (残差の 2 回目の和)。
12. D0401 の種類として新しくエラーに: runLength が正の整数でない、nsigmas ≤ 0 (使うとき。qcc も "invalid conf argument")、
    k が 2 以上の整数でない。
misc (`src/distributions/mvt.ts`・`smirnov.ts`、根拠 `experiments/check1351-p3e-misc-probe1.txt`・`-mpmath1.txt`):
13. pmvnorm・pmvt で corr も sigma もないとエラー (mvtnorm は単位行列。qmvt は 1 次元の単位行列、qmvnorm は mvtnorm も止まるのでエラーのまま)。
14. pmvt・qmvt の df = 0 がエラー (mvtnorm の help: 正規)。qmvt の負の df は NaN (mvtnorm と同じ)。
15. maxpts < 1 で NaN や 0 (今は 1 シフトあたり最低 64 点。1 点だと 12 シフトが急な被積分関数の同じ側に落ち、誤差 5.7e-11 に推定 3.5e-16)。
16. シフトの和の丸め (一定の被積分関数を 83000 回足して 1.7e-14: Kahan の和に)、上半分の区間を Φ(b)−Φ(a) で (7.4e-16 の 5 % を失う: 上側の差に)。
17. qmvnorm・qmvt の p = 0・1 がエラー (端の値に。R は 1 次元の qmvnorm だけ値、ほかは止まる)。
18. psmirnov の大きい方の裾が 1 − 3.3e-16 (今は 1 − 小さい方、対数は log1p)。19. qsmirnov の [0, 1] の外がエラー (R と他の分位点関数どおり NaN)。

### 3.3 R の誤りと差異 DB の案 (試験の reason の仮番号。英文は試験の文字列がそのまま案)
- R の誤り・失敗: NEW-qcc-13 (標準偏差 0 で Cpm が NaN)、NEW-qcc-15 (中心が仕様限界に丸めの範囲で一致: 指数が数 ulp の差、qcc の中心が 1 ulp ずれる)、
  **NEW-qcc-17 (r-bug、要報告の候補)** p・np・c・u の OC 曲線が端数の LCL で floor(LCL) を管理内に数える (p = 0.05, n = 20 で β 0.0159、正しくは 0.00257)、
  NEW-qcc-23 (cusum の MR が欠測で NA)、NEW-qcc-25 (xbar.one の中心が sizes・newsizes と欠測で NA)、
  NEW-misc-5 (psmirnov の log の丸め −2.2e-16)、NEW-misc-6 (pbvnorm で ρ = 1 − 8.2e-11 のとき 9.5e-12 ずれる)、
  NEW-misc-7 (pmvnorm・pmvt が上側の遠い矩形で NaN)、NEW-misc-8 (maxpts < 1000 と abseps ≤ 0 の分位点が最小点数で 1e-3 ずれる)。
- R だけが止まる (D0401 の種類): lower > upper (pmvnorm・pmvt・pbvnorm)、1 次元で corr だけ (pmvnorm・qmvnorm)、両側の p < 0.5・p = 0, 1・1 次元の sigma ≠ 1 (qmvnorm・qmvt)、
  pbirthday(NaN)、NEW-qcc-7 (c 図の欠測)、NEW-qcc-14 (processCapability の欠測と target)、NEW-qcc-18 (OC 曲線の欠測・p > 1)、NEW-qcc-20 (mqcc の T2 の names、1e-300 の特異)、qmvt の負の df の一部、R の 30 秒超え。
- R の値に意味がない (rStats.js はエラーか自分の式): NEW-misc-1〜4 (pbirthday・qbirthday の classes < 1・整数でない coincident・p の外、dmultinom の整数でない x、
  psmirnov・qsmirnov の不正な sizes)、NEW-misc-9 (整数でない classes で n > c: R Inf)、NEW-qcc-1 (run.length)、NEW-qcc-2 (confidence.level の外)、NEW-qcc-5 (0 以下・端数の sizes)、
  NEW-qcc-9 (値のない群)、NEW-qcc-11・-12・-19・-22・-24・-26、NEW-qcc-21 (ewmaSmooth の lambda −1〜0、課題 2 の決定: R は値を返すが符号の交互する重みで意味がないので KNOWN、rStats.js はエラーのまま)。
- 設計 (所有者の判断を仰ぐもの): **NEW-qcc-3** (行列の sizes: rStats.js は qcc の help どおり行の値の数、qcc は与えた sizes を使う)、
  **NEW-qcc-6** (k: rStats.js は sd.xbar.one の k を使う、qcc の qcc() は k を無視する)、NEW-qcc-8・-16 (newsizes・size の既定は文書済み)、
  NEW-qcc-10 (cusum・ewma の 1 値の群と sizes)、**NEW-qcc-27** (np の大きさ違いと与えた center の解釈: qcc は p = center/n_i と平均の p、
  rStats.js は p = center/n_1。どちらも根拠が弱い。`experiments/check1351-p3e-qcc-probe2.txt`)。
- qcc の読み方を試験の呼び出しで再現したもの (残りは比べる): run.length の不正は除いて runs を比べない (NEW-qcc-1)、confidence.level > 1 は nsigmas、limits ありでは不使用 (NEW-qcc-2)、
  nsigmas ∈ (0, 1) は信頼水準 (NEW-qcc-4: qcc の limits 関数の conf の読み。nsigmas の help と食い違う R の誤り)。
- 既存の項目: D0897 (qsmirnov の端)、D0898、D1002、D0949。

### 3.4 未解明
なし (NEW-qcc-27 は解明済みだが方針が未決)。

### 3.5 exempt・fn-map
追加なし。

### 3.6 網羅の数の変化 (`--from-experiments --no-write`、coverage.json は書かない)
fixture だけ → 実験の JSON (`--extra`) を足して: descriptive の組の未照合 1415 → 1386、3 つ組 479 → 417 (qcc の 5 種の追加分)。distributions は 40 / 0 のまま
(misc の 2 種で変わらず)。関数・キー・値の未照合は両分野とも 0 のまま。coverage.json は書いていない (`--no-write`)。

### 3.7 TSDoc を変えた所
`QccOptions.type` (省略可、既定 xbar と警告)・`QccOptions.runLength`・`QccOptions.nsigmas`・`QccOptions.k`、`qcc` の options 既定 {}、
`ProcessCapabilityOptions.confidenceLevel`、`MqccOptions.center`・`MqccOptions.confidenceLevel`、`ParetoChartResult.names`、
`MvtOptions.corr`・`MvtOptions.maxpts`、`pmvt` の @param df、`qmvt` の説明 (df 0・負)、`QmvtOptions.tail` (p = 0, 1)、`qsmirnov` (@throws を削り NaN の文)。

### 3.8 既存の試験の期待値を変えた所と根拠
- `test/qccbt118Edge.test.ts` "runs, nsigmas 0, labels, decision interval at the boundary": nsigmas 0 の限界 (中心で lcl = ucl) → エラー。根拠 `experiments/check1351-p3e-qcc-probe1.txt` ("xbar.one nsigmas = 0": invalid conf argument)。
- `test/emmeans123edge.test.ts` "infinite limits, empty intervals, a covariance matrix, errors": `pmvnorm([0, 0], [1, 1], {})` のエラー → 0.11651623566859806。根拠 `experiments/check1351-p3e-misc-probe1.txt`。

### 3.9 変更したファイル (p3e)
- src: `src/descriptive/qcc.ts`、`src/descriptive/qccTools.ts`、`src/distributions/mvt.ts`、`src/distributions/smirnov.ts`
- 試験: `test/fuzz1351-descriptive-qcc.test.ts`、`test/fuzz1351-distributions-misc.test.ts` (どちらも it.skip を外した。misc の上限 60 分)、`test/check1351Fixes-p3a.test.ts`、`test/qccbt118Edge.test.ts`、`test/emmeans123edge.test.ts`
- 実験: `experiments/fuzz1351-descriptive-qcc.{R,json}` (8 種)、`experiments/fuzz1351-distributions-misc.{R,json}` (5 種)、新 `experiments/check1351-p3e-{qcc-probe1,qcc-probe2,misc-probe1}.{R,txt}`・`experiments/check1351-p3e-misc-mpmath1.{py,txt}`、記録 `experiments/check1351-p3a-log.md` (11・12 節)
- oracle の写し: `oracle/_fuzz1351-descriptive-qcc.R`、`oracle/_fuzz1351-distributions-misc.R`
- briefs: `arrays/fuzz1351-descriptive-qcc.json` (種 1351014〜18)、`arrays/fuzz1351-distributions-misc.json` (種 1351014〜15)、この報告

### 3.10 確認した試験
`FUZZ_FROM_EXPERIMENTS=1` で qcc (8 種 8350 件、KNOWN 外 0) と misc (5 種 3979 件、KNOWN 外 0) が通過。変えた関数を使う既存の試験 83 本 (grep で
pmvnorm・pmvt・qmvnorm・qmvt・pbvnorm・emmeans・gsDesign・polychor・timeROC・glht・smirnov・ksTest・qcc 系・birthday・dmultinom を使うもの、3085 件) が通過。
`npx tsc --noEmit` はエラーなし。Node 22 は流していない。

### 3.11 残り・注意
- fixture (`test/fixtures/fuzz1351/{descriptive,distributions}.json`) は 3 種のまま: 作り直すまで qcc・misc の試験は FUZZ_FROM_EXPERIMENTS=1 でだけ通る (copy の検査と件数)。
- misc の試験は 5 種で混んだ機械で 49 分 (2936 s、通過。上限 60 分)。全体の試験の時間に効く: fixture では分けて流すか上限の見直しを。
- mvt の変更で 5 % ほど遅くなった (tdroc119Edge の pmaxAbsExceed 単独 44.5 → 46.9 s)。その試験は混んだ機械で 120 s の上限に一度かかった (HEAD でも単独 44 s)。
- NEW-qcc-17 は qcc の作者への報告の候補 (送るのはユーザー)。NEW-qcc-3・-6・-27 は所有者の判断。
