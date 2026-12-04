# 1.35.1 P2 の報告 (p2f: 時系列 `/timeseries`)

2026-12-04。ブランチ dev/check-1.35.1 (土台 3cdf89a8、作業中に HEAD は 8e59db5a へ。私はコミットしていない)。試行錯誤は `experiments/check1351-p2f-log.md`。
同じ作業ツリーで p2e (numerics・optim・multivariate)、後に p2g (multivariate・smoothing) が動いている (そのファイルには触れていない)。docker は `p2f-*` の名前で起こしたものだけ。
群ごとに区切って書く (終わるたびに更新)。

## 共通
- 要因の表 `factors/timeseries.json` は fuzz-coverage の --write-factors と同じ書式で、timeseries の項目だけをスクリプトで直した。
- 着手した関数の axes から largeN (配列外で関数ごとに 1 件) と optionsCombined (配列の要因でないので組が埋まらない。linalg・numerics と同じ) を外した。
  ありえない軸の組 (single×smallN/ties/constant/outlier、constant×ties/outlier) を禁止。
- 出発点 (timeseries): 関数 94 (未照合 87)、キー 400 (382)、値 146 (129)、2 個の組 84491 (82339)。

---

## 群 1: 自己相関と ARMA の道具 (`fuzz1351-timeseries-acf`) — 完了

acf・pacf・ccf・boxTest (Box.test)・armaAcf (ARMAacf)・armaToMa (ARMAtoMA)・acf2Ar (acf2AR)。

### 要因の表と配列
- lag の区分を <0・0・(0,1)・1..29・>=30 に (acf・pacf・ccf の lagMax、boxTest の lag、armaAcf の lagMax)。
- armaAcf・armaToMa・acf2Ar は係数を取るので axes [] とし、配列の extra に次数 p・q、AR の根 (内側・単位円の近く・非定常)、armaToMa の lag.max、
  acf2Ar の列の種類 (標本 acf・ARMA の acf・正定値でない) と長さ。ccf は extra の side (軸を x・y・両方に)。
- 禁止: armaAcf の pacf true × lagMax 0・(0,1) (R が異常終了する。`experiments/check1351-p2f-acf-probe1.{R,txt}`。D0933 にあるのは 0 だけ、0.5 も)。
- R の ccf には demean がない (... を描画に渡し、常に平均を引く)。demean = FALSE の件は acf(cbind(x, y), demean = FALSE) の交差の部分を記録
  (平均を引く場合に ccf と完全に一致することを probe2 で確認)。

### ケース数 (種 1351001/02/03/largeN) と種ごとの KNOWN 外の新しい種類
acf 33/34/36/1、pacf 23/20/21/1、ccf 36/38/34/1、Box.test 33/36/34/1、ARMAacf 25/24/25、ARMAtoMA 20/20/20、acf2AR 9/9/9 (計 543、R 13 秒)。
**新しい種類 0/0/0** (KNOWN の前は 15/5/1。1351003 の 1 つは既知の原因 D0698)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts`、R の値は `experiments/check1351-p2f-acf-probe2〜4.{R,txt}`)
1. **acf・pacf・ccf の lagMax**: R は n − 1 で抑えてから 0 の方向に切り捨て、その後で確かめる (lagMax −0.5 は lag 0 だけ、1 値の pacf や lagMax 0.5 の pacf は
   "'lag.max' must be at least 1")。rStats.js は切り捨ての前に確かめていた。**TSDoc 変更** (3 つの lagMax)。
2. **naAction "pass" で完全な組のない lag**: R は NA、rStats.js は 0 → NaN。**TSDoc 変更** (naAction)。
3. **ccf の既定の lagMax** floor(10 log10(n/2)) が 1 観測で負: R は止まる、rStats.js は 0 に抑えていた → エラー。**TSDoc 変更**。
4. **相関を [-1, 1] に抑える**: naAction "pass" では組の共分散を各系列自身の分散で割るので 1 を超えうる (ccf([1,NaN,3,NaN,5], 1..5) の lag 0 が 1.1547)。
   R は 1 (y の符号を変えると −1) に抑える (probe4)。acf と ccf の相関に適用 (偏自己相関はそのまま)。**TSDoc 変更** (naAction)。
5. **boxTest の lag**: R は lag を 0 の方向に切り捨て (2.5 は 2 つの lag、自由度 2 − fitdf。fitdf は切り捨てない)、負はエラー ("'lag.max' must be at least 0")、
   lag 0 (0.5 も) と n 以上の lag (1 観測も) は統計量と p 値が NA。rStats.js は有限の値・切り捨てない自由度・1 観測でエラーだった。**TSDoc 変更**。
6. **boxTest の定数の系列**: R は NaN、rStats.js は標準化した系列の平均の丸めの残りで 89.6 → NaN。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
既存: D0698 (1e±300 で R の積和があふれる・消える: acf・pacf・ccf・Box.test の NaN)、D0810 (1e8 + 微小な差で R の平均が桁を失う: ccf・Box.test)、
D0933 (ARMAacf の非定常・lag.max < 1、acf2AR の正定値でない列)。新項目の案:
- **NEW-ts-1** (design): (英) "acf and ccf take ci, the coverage of the band clim, which must be in (0, 1); R's ci is an argument of plot.acf, which acf
  without a plot ignores (R returns no band)." / (日) 「acf と ccf は帯 clim の被覆率 ci を取り、(0, 1) でなければエラー。R の ci は plot.acf の引数で、描画なしの acf は無視する (帯は返さない)」。
- **NEW-ts-2** (design): (英) "acf with type \"partial\" and demean false gives the partial autocorrelations of the covariances about 0; R's acf hands the
  partial type to pacf, which always demeans (acf(u, type = \"partial\", demean = FALSE) is pacf(u))." / (日) 「type "partial" で demean false の acf は 0 の周りの
  共分散からの偏自己相関。R の acf は partial を pacf に渡し、pacf は常に平均を引く」。
- **NEW-ts-3** (r-bug): (英) "The cross-correlation of one observation is NaN (0 / 0); R leaves the cross term unnormalised (ccf(3, 5, lag.max = 0) is 0,
  acf(cbind(3, 5), demean = FALSE) gives the cross correlation 15)." / (日) 「1 観測の相互相関は NaN (0/0)。R は交差の項を正規化しない (ccf(3, 5, lag.max = 0) は 0、
  acf(cbind(3, 5), demean = FALSE) の相互相関は 15)」。
- (D0696 か D0698 の近くに追記の案) R の相関の [-1, 1] への切り詰めは rStats.js も同じにしたので差異ではない。
- (DB に足してよい観察) D0933 に「pacf = TRUE で lag.max が 0.5 でも R は異常終了する」。

### 未解明
なし。

### exempt に入れたもの
なし。

### 網羅の数 (群 1 の 7 関数)
関数・キー・値・2 個の組とも未照合 0 (acf 767・ccf 730・boxTest 517・pacf 372・armaAcf 16 の組。群がないので 3 個の組はない)。
timeseries 全体: 関数 87 → 81、キー 382 → 368、値 129 → 120。

### TSDoc の要る所 (日本語 API の訳を P6 で)
AcfOptions・PacfOptions・CcfOptions の lagMax と naAction、boxTest の説明。

---

## 群 2: フィルタ・FFT・核 (`fuzz1351-timeseries-filter`) — 完了

tsFilter (filter)・diffinv・convolve・fft・mvfft・nextn・kernel・dfKernel (df.kernel)・bandwidthKernel (bandwidth.kernel)・kernapply・specTaper (spec.taper)・ma (forecast)。

### 要因の表と配列
- tsFilter の sides の区分を数 1・2 に (機械の区分は文字列 "1"・"2")。核の関数の name を daniell (既定)・modified.daniell・dirichlet・fejer、m を <0・0・(0,1)・1・>1
  (kernel は "given" = ベクトルも) に。<0・(0,1) は R が必ず止まるので error の区分。係数で与えた核と name・m の組は禁止。fft の re と im は両方そろってだけ。
- nextn・kernel・dfKernel・bandwidthKernel は axes []。extra: filter の長さ、convolve の y の長さ、mvfft の列数と実・複素、nextn の n と因数、kernel の種類、spec.taper の p、ma の次数。
- 入力の 1 段下の名前も網羅で「与えたキー」と数えるので、記録の核の係数は kcoef と書く。fft・mvfft は re と im を 1 つの欄にして normTol 1e-13 (D0922 の精度。1e294 の隣の 1e278 の丸めを要素ごとに比べていた)。

### ケース数 (種 1351001/02/03/largeN) と新しい種類
filter 18/17/18/1、diffinv 30/28/30/1、convolve 22/20/21/1、fft 12/12/12/1、mvfft 13/15/15/1、nextn 24/24/24、kernel 30/30/30、df.kernel 18/19/18、
bandwidth.kernel 18/18/18、kernapply 22/23/24/1、spec.taper 20/20/20/1、ma 17/18/18/1 (計 744、R 26 秒)。**新しい種類 0/0/0** (KNOWN の前は 10/4/3。1351003 の 3 つは上の原因)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts`)
1. **diffinv**: lag か differences が 1 未満 (0.5 も) で R は止まる ("bad value for 'lag' or 'differences'")。rStats.js は値を返していた → エラー。**TSDoc 変更**。
2. **fft・mvfft の欠測**: 欠測が 1 つあると全部 NaN のはず (DFT のどの値もすべての入力による) が、rStats.js はところどころ 0 を返していた → 全部 NaN。
   TSDoc の「as R」は誤りだった (R は一部の値を有限のまま返す) → **TSDoc 変更**。

### R の誤り・設計の違いと差異 DB の案
既存: D0922 (fft の精度)、D0923 (nextn の負・端数)、D0924 (convolve "filter" の m = 1・n = m・y が長い)、D0925 (kernapply の欠測)、D0926 (bandwidthKernel の "NaNs produced")。
- **NEW-ts-4** (r-bug): (英) "fft and mvfft of a vector with a missing value are NaN everywhere (every value of the transform depends on every input);
  R's leave some values finite (a complex vector with NA in a real part: finite imaginary parts)." / (日) 「欠測を含むベクトルの fft・mvfft はすべて NaN
  (変換のどの値もすべての入力による)。R は一部の値を有限のまま返す (実部が NA の複素ベクトルでは虚部が有限)」。

### 未解明・exempt
なし。

### 網羅の数 (群 2 の 12 関数)
関数・キー・値・2 個の組・3 個の組 (fft の群 {re, im}) とも未照合 0。timeseries 全体: 関数 81 → 69、キー 368 → 341、値 120 → 113。

### TSDoc の要る所
diffinv の説明、fft の説明 (欠測)。

---

## 群 3: スペクトル (`fuzz1351-timeseries-spec`) — 完了

specPgram (spec.pgram)・spectrum・specAr (spec.ar)・cpgram。

### 要因の表と配列
- spans (<1・1・3・偶数 4・>=5・ベクトル)、taper (<0・0・(0,0.5)・0.5・>0.5)、pad、frequency (<0・0・(0,1)・1・>1。<0・0 は R の ts() が止まるので error)、
  核の m (<0・(0,1) は error) と name (daniell・modified.daniell)。specPgram・spectrum は 2 系列も (extra series)。
- spectrum の AR の選択肢と periodogram の選択肢を互いに禁止したら貪欲法が止まった ("no level of method avoids…") ので禁止をやめた
  (R の spectrum は他方の選択肢を ... で渡し、spec.ar・spec.pgram は無視する)。R の spectrum には AR の方法の引数がない (method が "ar" を取る) ので、
  arMethod のある行は spec.ar を直接呼ぶ。method "ar" の行は核を渡さない (spec.ar は取らない。不正な核で実験が止まっていた)。
- cpgram は描画だけなので、記録した描画 (pdf(NULL)・recordPlot) の階段の線と帯の 2 本の線を記録 (oracle/_ts132-cpgram2.R と同じ方法)。
- 直しで fuzz-coverage の機械の群が変わった (ar: {demean, method}・{method, orderMax}、specPgram・spectrum: {demean, detrend}) ので要因の表を機械の群にし、配列を作り直した。

### ケース数 (種 1351001/02/03/largeN) と新しい種類
spec.pgram 71/72/70/1、spectrum 74/73/74/1、spec.ar 27/30/27/1、cpgram 28/28/28/1 (計 606、R 23 秒)。**新しい種類 0/0/0** (KNOWN の前は 8/2/2)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts`)
1. **specAr・cpgram の frequency ≤ 0**: R は ts() で止まる。rStats.js は値を返していた → エラー。**TSDoc 変更**。
2. **specPgram の定数の系列** (detrend か demean のとき): 平均の丸めの残りを 2 の冪の尺度でスペクトルにしていた (R は 0 と NaN の coherency、5e293 では Inf vs R 0) → 厳密に 0。
3. **spectrum (method "ar") の naAction**: 無視していた → R の spec.ar と同じく当てはめの前に適用。**TSDoc 変更** (naAction)。
4. **次数 0**: R の spec.ar は OLS・MLE で AR(0) を当てはめ、Yule-Walker・Burg では止まる ("'order.max' must be >= 1")。rStats.js の specAr は次数 0 を拒み、
   ar は Yule-Walker・Burg の 0 を受けていた → R と同じに。**TSDoc 変更** (specAr の order と @throws)。
5. **ar の "zero-variance series"**: 平均を引いた値が厳密に 0 かで判定していたので、平均が丸まる定数 (4.9e-300 × 50、99999993.229 × 15) を当てはめていた → 定数として判定。

### R の誤り・設計の違いと差異 DB の案
既存: D0927 (1e±300 で R の periodogram が NaN・Inf。**cpgram も同じ (R NaN) と追記の案**)、D0810 (1e8 + 微小な差)、D1035 (ar の mle)、D0808 (1e±300 で R の ar が止まる)。新:
- **NEW-ts-6** (design): (英) "specPgram (and spectrum's periodogram) of fewer than two observations is an error; R returns NaN." / (日) 「2 観測未満の specPgram はエラー。R は NaN」。
- **NEW-ts-7** (r-fails): (英) "ar(method = \"ols\") of degenerate series (a constant with a given order, three values): R fails (\"argument is not a matrix\",
  \"non-conformable arguments\"); rStats.js returns the fit." / (日) 「退化した系列 (次数を与えた定数、3 値) の ar(ols) で R は止まる。rStats.js は当てはめを返す」。
  **群 ARIMA で ar を直接照合して確かめる**。
- **NEW-ts-8** (design): (英) "ar takes no missing values (an error); R's Yule-Walker fit with na.action = na.pass uses the autocovariances of the pairs both
  observed (spec.ar and spectrum alike)." / (日) 「ar は欠測を受けない (エラー)。R の Yule-Walker は na.pass で両方観測された組の自己共分散を使う」。
- **NEW-ts-9** (r-inaccurate): (英) "The smoothed periodogram of a series near 1e8 that is neither demeaned nor detrended: R's kernel smoothing goes through fft,
  so values far below the largest (about 1e16) are its rounding, even negative (-0.133 where the value is 4.6e-17); rStats.js sums directly." /
  (日) 「平均も傾向も除かない 1e8 付近の系列の平滑化した periodogram: R の核の平滑化は fft を通るので、最大値 (1e16 程度) よりずっと小さい値は丸めで負にもなる
  (-0.133、値は 4.6e-17)。rStats.js は直接足す」。

### 未解明・exempt
なし。

### 網羅の数 (群 3 の 4 関数)
関数・キー・値・2 個の組・3 個の組とも未照合 0。timeseries 全体: 関数 69 → 65、キー 341 → 307、値 113 → 95。

### TSDoc の要る所
SpecPgramOptions.naAction、CpgramOptions.frequency、SpecArOptions.frequency と order、specAr の @throws。

---

## 群 4: tseries と forecast の検定 (`fuzz1351-timeseries-urtest`) — 完了

adfTest・kpssTest・ppTest・poTest・jarqueBeraTest・runsTest・terasvirtaTest・whiteTest・ndiffs・nsdiffs・ocsbTest・dmTest。

### 要因の表と配列
- ndiffs の alpha を <=0・(0,0.01)・0.01..0.1・>0.1 に、nsdiffs・ocsbTest の frequency を <0・0 (error)・(0,1)・1・2..11・>=12 に。runsTest の軸は na・constant・single・smallN。
- whiteTest は乱数の重みを使う: R の set.seed の後に white.test を呼び、rStats.js に同じ種を渡す (seed が既定の行は行の種を input の rseed に記録)。
  **R と同じ乱数の流れを再現できた** (違いは 1 件もない)。
- ocsb.test は数季節の系列で R が止まる ("'ts' object must have one or more observations" など) ので、季節の系列は 3〜8 季節に。
- dmTest の parameter は比べない: forecast 9.0.2 の dm.test は c(h, power)、rStats.js は t の自由度 n − 1 (test/forecastSimple.test.ts にも明記)。

### ケース数 (種 1351001/02/03/largeN) と新しい種類
adf.test 18/18/19/1、kpss.test 13/15/15/1、pp.test 14/15/15/1、po.test 13/13/14/1、jarque.bera.test 9/9/11/1、runs.test 10/10/10/1、terasvirta.test 18/20/18/1、
white.test 38/41/35/1、ndiffs 29/31/33/1、nsdiffs 29/31/33/1、ocsb.test 33/35/34/1、dm.test 32/28/31/1 (計 802、R 35 秒)。**新しい種類 0/0/0** (KNOWN の前は 25/7/3)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts`)
1. **dmTest**: h < 1 と h > 誤差の数はエラー (forecast の文言)。h > 1 で長期分散が 0 以下なら forecast の警告 "Variance is negative. Try varestimator = bartlett.
   Proceeding with horizon h=1." と h = 1 (2 誤差・h = 2 では R の丸めで負、rStats.js は厳密に 0)。分散 0 はエラー ("Variance of DM statistic is zero"、power 0)。
   欠測の差は R の系列の na.omit と同じく端を落とし、内側はエラー ("time series contains internal NAs")、全部欠測はエラー ("all times contain an NA")。**TSDoc 変更**。
2. **terasvirtaTest**: lag < 1 はエラー ("minimum lag is 1")。定数の系列は NaN (rStats.js は 0)。
3. **runsTest**: 欠測はエラー ("NAs in x")。
4. **kpssTest**: 定数の系列は NaN (平均の丸めの残りを標準化で統計量にしていた: 3e-300 で 0.198 vs R NaN)。
5. **ndiffs**: alpha を [0.01, 0.1] に抑え、forecast の 2 つの警告を出す。**TSDoc 変更**。
6. **nsdiffs**: 欠測のない定数は 0、frequency 1 はエラー ("Non seasonal data")、1 未満は警告と 0。**TSDoc 変更**。
7. **ocsbTest**: frequency ≤ 1 はエラー (forecast の文言)。**TSDoc 変更**。

### R の誤り・設計の違いと差異 DB の案
既存: D0808 (1e±300 で R の回帰があふれる)、D0810 (1e8 + 微小な差)、D0996 (runsTest の 1 値)。新:
- **NEW-ts-10** (design): (英) "A test on too few values for its regression (kpssTest of one value, adfTest too short for k, terasvirtaTest of four values), or
  ndiffs and nsdiffs of a series without an observed value, is an error; R returns NaN, the value of an underdetermined fit, or 0." /
  (日) 「回帰に足りない値の検定 (1 値の kpssTest、k に足りない adfTest、4 値の terasvirtaTest) と、観測のない系列の ndiffs・nsdiffs はエラー。R は NaN・劣決定の当てはめの値・0 を返す」。
- **NEW-ts-11** (design): (英) "poTest of columns that fit exactly (a constant first column) is an error; R's value comes from residuals of rounding noise." /
  (日) 「完全に当てはまる列 (定数の第 1 列) の poTest はエラー。R の値は丸めの残差から」。
- **NEW-ts-12** (r-inaccurate): (英) "kpssTest of a constant series is NaN (no variance about the level); R's statistic comes from the rounding residues of the
  fitted level (0.833 for three values of 1e8) or is NaN." / (日) 「定数の系列の kpssTest は NaN。R の統計量は当てはめた水準の丸めの残差から (1e8 × 3 で 0.833) か NaN」。
- **NEW-ts-13** (design): (英) "dmTest's parameter is the degrees of freedom n - 1 of its t distribution; forecast's dm.test (9.0) returns c(h, power)." /
  (日) 「dmTest の parameter は t 分布の自由度 n − 1。forecast 9.0 の dm.test は c(h, power)」。
- **NEW-ts-14** (both, 丸め): (英) "dmTest of two differences with h = 2: the long-run variance is 0 up to rounding; R's is a tiny positive number (the statistic
  -1.02e8), rStats.js's exactly 0 (horizon 1 with forecast's warning, as R where its rounding is negative)." / (日) 「2 つの差で h = 2 の dmTest: 長期分散は丸めを除いて 0。
  R は微小な正 (統計量 −1.02e8)、rStats.js は厳密に 0 (forecast の警告と h = 1。R も丸めが負なら同じ)」。
- **NEW-ts-15** (design): (英) "ndiffs and nsdiffs stop the differencing silently where the test fails (a series too short for it); forecast warns with the test's own
  error (\"The chosen unit root test encountered an error ... From embed(): wrong embedding dimension\")." / (日) 「検定が失敗する所 (短すぎる系列) で ndiffs・nsdiffs は
  黙って差分を止める。forecast は検定自身のエラーつきで警告する」。

### 未解明
- **UNRESOLVED-ts-2** (事例の表を 1 回見ただけ、実験なし): frequency < 2 の nsdiffs で R は上の規則 (定数は 0、1 はエラー、1 未満は警告) にほぼ従うが、最初の実行で 5 件が外れる
  (警告なしの 0、max.D ≤ 0 で frequency 1 の 0、欠測つき定数のエラー)。KNOWN は frequency < 2 の nsdiffs に限定。

### exempt
なし。

### 網羅の数 (群 4 の 12 関数)
関数・キー・値・2 個の組とも未照合 0。timeseries 全体: 関数 65 → 53、キー 307 → 274、値 95 → 66。

### TSDoc の要る所
dmTest・nsdiffs・ocsbTest・ndiffs・terasvirtaTest・runsTest・kpssTest の説明 (いずれも追記済み)。

---

## 群 5: 分解と系列の掃除 (`fuzz1351-timeseries-decomp`) — 完了

stl・mstl・decompose・seasadj・seasonalComponent (seasonal)・trendcycle・remainder・findfrequency・naInterp (na.interp)・tsoutliers・tsclean。

### 要因の表と配列
- frequency は群 4 と同じ区分 (<0・0 は error)、stl の窓 (periodic・偶数 8・<1・1..6・7..20・>20) と飛び (<1・1・>1)。季節の系列は 3〜8 季節 (または 1 値・2〜5 値)。
  seasadj・seasonal・trendcycle・remainder は周期 4 か 12 の系列の mstl を取る。

### ケース数 (種 1351001/02/03/largeN) と新しい種類
stl 57/58/55/1、mstl 38/42/41/1、decompose 20/19/22/1、seasadj 9/10/9/1、seasonal 10/10/10/1、trendcycle 9/9/11/1、remainder 9/10/9/1、findfrequency 9/9/9/1、
na.interp 19/20/18/1、tsoutliers 30/32/34/1、tsclean 32/32/30/1 (計 752、R 47 秒)。**新しい種類 0/0/0** (KNOWN の前は 19/6/3)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts`、R の値は `experiments/check1351-p2f-decomp-probe1.{R,txt}`)
1. **mstl**: 2 周期以下の季節の系列 (m = 4 で n = 8。9 は分解する) は forecast と同じくエラー ("series is not periodic or has less than two periods")。
   frequency ≤ 0 と、欠測があって観測が 2 未満もエラー。**公開の関数だけ**: nsdiffs・stlf・stlm・na.interp・tsoutliers の中の分解は従来の当てはめ
   (`mstlFit`、@internal、stl.ts に追加) のまま。**TSDoc 変更**。
2. **decompose**: frequency を与えないと検査を素通りしていた (undefined <= 1 が false) → エラー。
3. **stl**: 窓 < 1 は 1、飛び < 1 は 1 (飛び 0 は "Invalid array length" で落ちていた)、inner・outer は切り捨て (inner < 1 は成分 0、outer < 0 は 0)、
   s.window は必須 (R の "argument \"s.window\" is missing, with no default")。**TSDoc 変更** (StlOptions の窓・飛び・回数)。
   **stl.ts は平滑化の担当が supsmu を直したばかり: 私の変更は stl() の窓・飛び・回数・sWindow の検査と mstl/mstlFit・nsdiffs・ocsbTest で、supsmu には触れていない。**
4. **tsoutliers・tsclean の iterate < 1**: R は 1 回 (実行の全ケースで rStats.js の 1・2・3 回と照合)。rStats.js は 0 回で外れ値なしだった → 1 回。**TSDoc 変更**。
5. **naInterp・tsoutliers**: frequency ≤ 0 はエラー、tsoutliers は欠測があって観測が 2 未満でエラー (na.interp の文言)。**TSDoc 変更**。

### R の誤り・設計の違いと差異 DB の案
既存: D0814 (定数の stl の頑健な重み)、D0810 (tsoutliers の四分位)、D0800 (na.interp・tsoutliers・tsclean の中の頑健な mstl、largeN の偶数の長さ 10008)。新:
- **NEW-ts-16** (r-fails): (英) "stl's loess fits near 1e±300 (and so mstl, trendcycle, tsoutliers, tsclean and findfrequency's spec.ar): R's sums overflow
  (mstl's trend 1.62e301 where its fit of the series divided by 1e300 gives -9.36; rStats.js -9.36e300) or underflow (no outliers, \"zero-variance
  series\" at 1e-300), or R fails (\"missing value where TRUE/FALSE needed\"); rStats.js's do not depend on the scale." /
  (日) 「1e±300 付近の stl の loess (と mstl・trendcycle・tsoutliers・tsclean・findfrequency の spec.ar): R の和があふれる (mstl の trend が 1.62e301、1e300 で割った
  系列の当てはめは −9.36、rStats.js は −9.36e300) か消える (外れ値なし、1e-300 で "zero-variance series")、または R が止まる。rStats.js は尺度によらない」。
- **NEW-ts-17** (both): (英) "A constant series near 1e300 decomposes into rounding noise in both (seasonal and remainder of 2.2e278 and 4.5e278 next to
  values of 1e294)." / (日) 「1e300 付近の定数の系列は両方とも丸めの雑音に分解される (1e294 の値の隣に 2.2e278 と 4.5e278)」。
- D0816 か mstl の項目に追記の案: (英) "mstl of a seasonal series of at most two periods is an error, as forecast's; the functions that decompose inside keep the
  trend alone." / (日) 「2 周期以下の季節の系列の mstl は forecast と同じくエラー。中で分解する関数は傾向だけの分解のまま」(差異ではないので不要なら省く)。

### 未解明・exempt
なし。

### 網羅の数 (群 5 の 11 関数)
関数・キー・値・2 個の組とも未照合 0。timeseries 全体: 関数 53 → 44、キー 274 → 253、値 66 → 59。

### TSDoc の要る所
mstl、StlOptions (sWindow・tWindow・lWindow・sJump・tJump・lJump・inner・outer)、tsoutliers、naInterp。

---

## 群 6: forecast の道具と単純な予測 (`fuzz1351-timeseries-fcutil`) — 完了 (p2h が続けた。土台 79cc734e)

boxCox・invBoxCox・boxCoxLambda・fourier・seasonaldummy・monthdays・easter・bizdays・meanf・rwf・naive・snaive・accuracy・cvLm (CV)・checkresiduals・tsCV。

### 要因の表・配列・実験の直し
- 試験の写し方の誤り: seasonaldummy の値は列のリスト (試験は行として読み、ncol を列の長さにしていた)、bizdays の R の FinCenter を finCenter で渡す (fn-map にも追記)。
- 実験の誤り: test_rec を使う後で定義していた (checkresiduals の全件が R の "could not find function")。accuracy の検証の系列が素のベクトルで、R は Theil's U を出さない (7 列) → 学習の続きの ts に (8 列)。
- R の checkresiduals は系列に対して df を無視する (probe2: df 0〜4・−1・0.5 で parameter 3) ので、実験は df を渡さない。**exempt** に checkresiduals の df (rStats.js の df はモデルの残差で test/forecastSimple.test.ts が照合)。
- 直しで機械の群が増えた (boxCoxLambda {lower, upper}、fourier・seasonaldummy {h, n}) ので要因の表に入れ、この 3 関数の配列だけ作り直した (生成器は関数名で種を決めるので他の行は変わらない)。

### ケース数 (種 1351001/02/03/largeN) と新しい種類
BoxCox 17/17/16/1、InvBoxCox 90/90/90/1、BoxCox.lambda 127/127/127/1、fourier 102/102/102、seasonaldummy 102/102/102、monthdays 25/26/25、easter 26/25/26、bizdays 33/31/32、
meanf 16/16/17/1、rwf 22/23/25/1、naive 16/17/17/1、snaive 32/31/32/1、accuracy 17/17/17、CV 12/12/12/1、checkresiduals 30/32/29/1、tsCV 17/18/17/1 (計 2066、R 約 100 秒)。
**新しい種類 0/0/0** (KNOWN の前は 23/6/5)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts` の「forecast's utilities」、R の値は `experiments/check1351-p2f-fcutil-probe{1,2}.{R,txt}`)
1. **invBoxCox**: lambda < 0 で lambda z + 1 < 0 は NaN (R の NA。rStats.js は符号を保っていた)。biasadj で fvar なしはエラー (R の文言)。**TSDoc 変更**。
2. **boxCoxLambda**: 2 周期以下は欠測を含む長さで判定して 1 (全部欠測でも。rStats.js は「2 観測以上」でエラーにしていた)、frequency ≤ 0 はエラー、lower > upper はエラー。
   非正の値: R の警告 "Guerrero's method ... strictly positive data" を出し、平均が 0 以下の群を除く (rStats.js は基準が NaN で上限 1.99992 に)。**TSDoc 変更**。
3. **meanf・rwf・naive・snaive**: h < 1 はエラー、端数は切り捨て (meanf は "Invalid array length" で落ちていた)。系列が欠測で終わると最後に観測された同じ季節の値から予測 (rStats.js は NaN。
   drift は系列の終わりから数える: rwf(c(1, 3, NA), drift) は 5, 7)。観測が少なくても R と同じく値を返す (残差がなければ区間 NaN、観測がなければ予測も NaN。rStats.js はエラー)。
   drift で観測された差がなければ R の lm のエラー "0 (non-NA) cases"。snaive は frequency が必須 (なしで h = 2 × undefined の空の予測だった)。**TSDoc 変更**。
4. **fourier**: K なし・K < 1・n < 1・h < 1・frequency ≤ 0 はエラー (R の文言か同等)。**TSDoc 変更**。
5. **seasonaldummy**: frequency ≤ 1 は "Non-seasonal time series"、n < 1・h < 1 はエラー、start ≤ 0 は前の周期 (JS の負の剰余で start 0 だけ偶然合っていた)。**TSDoc 変更**。
6. **monthdays・easter・bizdays**: n < 1 はエラー。**0〜99 年が 1900〜1999 年になっていた** (Date.UTC の仕様) → setUTCFullYear で正しい年に (0 年は閏年)。
7. **accuracy**: 季節の lag は frequency の偶数丸め (1.5・2.5 → 2。rStats.js は y[t − 1.5] で NaN)、frequency < 1 はエラー、観測された誤差がない行はエラー (R は止まる)。**TSDoc 変更**。
8. **tsCV**: h < 1 はエラー、端数は切り捨て。
9. **cvLm**: 欠測の行を除く (lm と同じ。CV と n が数えていた)、定数の応答は残差を厳密に 0 (CV 0・基準 −Inf・調整 R² NaN と summary.lm の警告。R の厳密な定数 5 と同じ)、
   係数の数 ≥ 行の数で CV NaN、残差の自由度 0 以下で調整 R² NaN (rStats.js は丸めで 0 や 1)。lm の警告を伝える。**TSDoc 変更**。
10. **checkresiduals**: 欠測は端を落とし内側を naInterp で補間 (R の統計量と一致。rStats.js は捨てていた)、全部欠測・df < 0・frequency ≤ 0 はエラー。**TSDoc 変更**。

### R の誤り・設計の違いと差異 DB の案
既存: D0807 (meanf の欠測で R は長さを使う)、D0995 (定数の loglik)、D0808 (尺度)、D0698 (Box.test の 1e300)、D0810 (1e8 + 微小な差)。新:
- **NEW-ts-18** (r-fails): (英) "The intervals of meanf, rwf, naive and snaive near 1e300: R's sd of the residuals overflows (intervals -Inf and Inf); rStats.js scales by a power of two." / (日) 「1e300 付近の meanf・rwf・naive・snaive の区間: R の残差の sd があふれる (区間 ±Inf)。rStats.js は 2 の冪で尺度を変える」。
- **NEW-ts-19** (r-fails): (英) "easter and bizdays before the year 1000: R's dates of those years do not parse (\"character string is not in a standard unambiguous format\"): easter stops, bizdays counts other days or overflows its stack; rStats.js uses the proleptic Gregorian calendar (from 1000 R agrees)." / (日) 「1000 年より前の easter・bizdays: R はその年の日付を解釈できない (easter は止まり、bizdays は別の日数かスタックのあふれ)。rStats.js は先発グレゴリオ暦 (1000 年からは R と一致)」。
- **NEW-ts-20** (r-bug): (英) "cvLm of one observation: the adjusted R^2 is NaN; R's is 0." / (日) 「1 観測の cvLm の調整 R² は NaN。R は 0」。
- **NEW-ts-21** (design): (英) "snaive requires a frequency of at least 1; R takes the series' (1 for a vector) and, below 1, warns that the lag is not an integer and returns NA." / (日) 「snaive は 1 以上の frequency が必須。R は系列のもの (ベクトルは 1) を使い、1 未満では lag が整数でないと警告して NA」。
- **NEW-ts-22** (design): (英) "accuracy with a frequency below 1 is an error; R's seasonal lag rounds 0.5 to 0 and gives a meaningless MASE." / (日) 「frequency < 1 の accuracy はエラー。R の季節の lag は 0.5 を 0 に丸め、意味のない MASE を返す」。
- **NEW-ts-23** (design): (英) "boxCoxLambda with lower above upper is an error; R's Guerrero search returns a value near upper (with a warning), its log-likelihood grid stops." / (日) 「lower > upper の boxCoxLambda はエラー。R の Guerrero は upper 付近の値 (警告つき)、対数尤度の格子は止まる」。
- **NEW-ts-24** (r-bug): (英) "fourier with h below 1 is an error; R's rows n + 1 to n + h count down (h = 0 gives two rows, h = -1 three)." / (日) 「h < 1 の fourier はエラー。R の行 n + 1〜n + h は逆に数える (h = 0 で 2 行、−1 で 3 行)」。
- **NEW-ts-25** (r-bug): (英) "invBoxCox's bias adjustment where lambda z + 1 < 0 (lambda > 0) is the Taylor adjustment b (1 + fvar (1 - lambda) / (2 (lambda z + 1)^2)) of the sign-preserving inverse; R divides by b^(2 lambda), whose sign is wrong for an odd 2 lambda and NaN for a fractional one (lambda 1.5, z = -3: R -2.3287, rStats.js -2.2817, unadjusted -2.3052)." / (日) 「lambda z + 1 < 0 (lambda > 0) の invBoxCox の偏りの補正は符号を保つ逆変換の Taylor の補正。R は b^(2 lambda) で割り、2 lambda が奇数で符号が逆、端数で NaN」。
- **NEW-ts-26** (r-inaccurate): (英) "cvLm of a constant response that R's QR does not fit exactly (1e8 + a constant, multiples of 2^-k, near 1e-300): rStats.js's residuals are 0 (CV 0, the criteria -Inf, adjusted R^2 NaN, the perfect-fit warning, as R's for an exact 5); R's are rounding noise or overflow." / (日) 「R の QR が厳密に当てはめない定数の応答の cvLm: rStats.js の残差は 0 (R の厳密な定数 5 と同じ)。R は丸めの雑音かあふれ」。
- (DB に足す案、差異ではない) R の checkresiduals は系列に対して df を無視する (rStats.js の df はモデルの係数の数)。D0812 に「checkresiduals (端の欠測を落とし内側を補間)」の追記の案。
- (KNOWN だが DB に要らない) Guerrero の基準が平ら (2 群で一方の sd が 0) のとき探索の終わりは丸めしだい (both)。

### 未解明
- **UNRESOLVED-ts-3** (実験 2 回): 非正の群平均を含む系列 (largeN、10000 値のうち 8362 が負) の Guerrero で R は 1.0584858、rStats.js は平均 ≤ 0 の群を除いて 1.0584951 (NaN の群を除いても同じ。絶対値の平均 1.014、正の値だけ 0.971)。
  R の除き方か基準の計算の細部。KNOWN は boxCoxLambda の largeN に限定。外部の読み手に聞く候補 (「Guerrero の方法で群平均が 0 以下の群をどう扱うか」)。

### exempt に入れたもの
checkresiduals の df (理由は上)。

### 網羅の数 (timeseries)
値の未照合 51 → **46** (bizdays の finCenter)、3 個の組の未照合 7060 → **6845** (群の配列を作り直した)。関数 28・キー 206 は変わらず (群 6 は前の担当の時点で数えられていた。df は exempt で、finCenter が届いた)。
fuzz-coverage の problems は timeseries で 0。「values in no level」に accuracy の fitted=undefined が 8 件 (R の予測が失敗した行に fitted がない。前からの残り)。

### TSDoc の要る所 (日本語 API の訳を P6 で)
invBoxCox・boxCoxLambda・meanf・rwf・snaive・accuracy・fourier・seasonaldummy・cvLm・checkresiduals の説明 (追記済み)。

---

## 群 7: 指数平滑 (`fuzz1351-timeseries-expsmooth`) — 途中 (試験は skip、p2h)

holtWinters (HoltWinters)・predictHoltWinters (predict.HoltWinters)・ets・forecastEts (forecast.ets)・ses・holt・hw・croston・thetaf。

- 要因の表: 9 関数の axes から largeN・optionsCombined を外し、ありえない軸の組を禁止 (群 1 と同じ)。h・n.ahead は rwf の区分、frequency は nsdiffs の区分、start.periods (<2・>2)、npaths (<1・1..9・>=10)。
  直しで ets の機械の群が {alpha, beta}・{alpha, gamma}・{damped, phi} になったので要因の表に入れた (**ets の配列は未再生成**)。
- 実験・配列・試験を新規に作った (992 件、R 140 秒)。ets はある選択肢の組で試したモデルを標準出力に印字して JSON を壊したので capture.output で包んだ。fn-map に predict.HoltWinters・forecast.ets を追記。
- 最初の比較 63 種類 → 直した後 60 種類 (種ごと 30/14/11)。`test/fuzz1351-timeseries-expsmooth.test.ts` は理由つきで describe.skip。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2f.test.ts` の「exponential smoothing」、R の値は `experiments/check1351-p2f-expsmooth-probe1.{R,txt}`)
1. **ets の damped 未指定**: R は trend の文字を与えても両方 (damped と非 damped) を試す (help の "If NULL, both damped and non-damped trends will be tried"。largeN の ets(model = "AAA") は R が ETS(A,Ad,A))。rStats.js は Z のときだけ試していた。**TSDoc 変更** (EtsOptions.damped)。
2. **ets の固定した平滑化パラメータ**: 通常の範囲の外 (alpha 0・1・2・−1、phi 0.5、beta > alpha、gamma > 1 − alpha) は R と同じく当てはめられない ("No model able to be fitted")。rStats.js は当てはめていた。
3. **ets の nmse**: 1〜30 の外は "nmse out of range" (R の文言)。
4. **forecastEts・ses・holt・hw・thetaf・croston の h**: h ≤ 0 と 1 未満はエラー、端数は切り捨て。
5. **holtWinters**: alpha・beta・gamma が [0, 1] の外、alpha 0 はエラー (R の文言)。**croston**: alpha が [0, 1] の外はエラー。

### 残り (次の担当へ)
- 誤りの水準 (nmse < 1、平滑化パラメータの範囲外、h < 1) を要因の表で error に印をつけ、配列を作り直して流し直す (ets の新しい群も入る)。いまの配列は不正な値の組が多く、ets の行の大半がエラーか範囲外。
- R の検査の残り: HoltWinters の開始値 ("need at least 2 periods to compute seasonal start values" など)、hw の frequency ≤ 1、thetaf の欠測 (R は値を返す、rStats.js はエラー) と短い系列、ets の "Forbidden model combination"・"Nonseasonal data"・"Unable to estimate a model"。
- ets の値の違い (モデルの選択と最適値、1e-1〜1e0) を fuzz-shrink で縮める。forecast.ets の method の違い (6 件) と予測の違い。
- **UNRESOLVED-ts-4** (2 回見た): nmse < 1 で R はモデル未指定の定数・ごく短い系列で検査せずに ses 風の当てはめ ("Simple exponential smoothing") を返すことがあり、そうでないことも (n ≤ 6 の非定数で 15 件エラー・5 件値)。rStats.js は常にエラー。
- 差異 DB の案は仕分けの後 (いまは NEW-ts の番号を振っていない)。

---

## UNRESOLVED-ts-2 (frequency < 2 の nsdiffs) — 解決 (p2h)

- R が frequency 1 で 0 を返し rStats.js が "Non seasonal data" で止まった件は、1e8 + 相対 1e-12 の差 (case 517) と 1e-305 付近の系列 (573・591)。1e294 の系列 (542) と [9.5e295, 0, 0] (510) は R も止まる。
  **R の「定数」は all.equal の比較** (最初の値と比べ、許容 1.5e-8、|x_1| がそれより大きければ相対、小さければ絶対) と分かった (実験の事例から。新しい実験は要らなかった)。
- **直した** (`src/timeseries/stl.ts` の nearlyConstant): 相対の部分だけ (絶対の部分を入れると 1e-300 と 2^1000 で nsdiffs・autoArima が変わり test/tsEdge120.test.ts が落ちた)。frequency ≤ 0 もエラーに (R の ts())。**TSDoc 変更**。
- KNOWN: 群 4 の UNRESOLVED-ts-2 の項目を外し、**NEW-ts-27** (r-inaccurate) を足した: (英) "R's nsdiffs takes a series as constant when its mean absolute difference from the first value is below 1.5e-8 and that value is below 1.5e-8 in size (all.equal compares absolutely there): 0 for any series near 1e-305, also at frequency 1; rStats.js compares relatively, so the decision does not depend on the scale." / (日) 「R の nsdiffs は最初の値が 1.5e-8 より小さいと絶対の差で定数と判定する (all.equal の比較): 1e-305 付近の系列はどれも 0 (frequency 1 でも)。rStats.js は相対で比べ、判定は尺度によらない」。観測のない系列は既存の NEW-ts-10 が覆う。urtest は KNOWN 外 0/0/0 のまま。

---

## 全体のまとめ

### 網羅の数 (timeseries、`fuzz-coverage.mjs --from-experiments` 相当を coverage.json を書かずに数えた)
関数 94 → 未照合 87 → **28**、キー 400 → 382 → **206**、値 146 → 129 → **51**、2 個の組 84491 → 82339 → **42938/70867**、3 個の組 → 6773/8471 (群 6 を含む。分母は要因の表の直しで変わる)。
coverage.json・todo.json は書いていない (git diff で差分なし)。fuzz-coverage の problems は timeseries では 0。

### 変更したファイル (正確に)
- src (変更): `src/timeseries/acf.ts`、`fft.ts`、`forecastArima.ts` (ndiffs、reportWarnings の import)、`forecastDispatch.ts` (mstlFit の import と呼び出し)、`forecastSimple.ts` (rwf の lag、mstlFit)、
  `forecastUtils.ts` (dmTest・specAr・naInterp・tsoutliers・mstlFit の呼び出し)、`spectrum.ts`、`statsTs.ts` (boxTest・diffinv・ar・decompose)、`stl.ts` (stl の窓・飛び・回数・sWindow、mstl/mstlFit、
  nsdiffs、ocsbTest。**supsmu は変えていない**)、`tseries.ts` (kpssTest・terasvirtaTest・runsTest)。
- 要因の表: `briefs/check-1.35.1/factors/timeseries.json` (着手した関数だけ。fuzz-coverage の書式)。
- 新規: `briefs/check-1.35.1/arrays/fuzz1351-timeseries-{acf,filter,spec,urtest,decomp,fcutil}.json`、`experiments/fuzz1351-timeseries-{acf,filter,spec,urtest,decomp,fcutil}.{R,json}`、
  `oracle/_fuzz1351-timeseries-{acf,filter,spec,urtest,decomp,fcutil}.R`、`test/fuzz1351-timeseries-{acf,filter,spec,urtest,decomp,fcutil}.test.ts`、`test/check1351Fixes-p2f.test.ts`、
  `experiments/check1351-p2f-{acf-probe1,acf-probe2,acf-probe3,acf-probe4,decomp-probe1}.{R,txt}`、`experiments/check1351-p2f-log.md`、この報告。
- 書いていない: fn-map.json・exempt.json (追記なし)、test/helpers/fuzz.ts・scripts・fuzz1351-lib.R、test/fixtures、oracle/fuzz1351.R、coverage.json・todo.json。

### 試験
FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-timeseries-{acf,filter,spec,urtest,decomp} と check1351Fixes-p2f が通る (fcutil は skip)。変えた関数を使う既存の試験
(acf・statsTs・ts132fft/spectrum/kernel/edge・tseries・forecastSimple・forecastArima・autoArima・stl・degenerate134-ts/134c-ts2・tsEdge120・resultWarnings134/134b・options134・guide10・
fuzz135-realdata・compare134・plot 系など) が通る。tsc で自分のファイルにエラーなし (p2e/p2g の `test/fuzz1351-multivariate-ca.test.ts` に 1 件)。

### oracle/fuzz1351.R に足すべき実験とパッケージ
実験 `fuzz1351-timeseries-{acf,filter,spec,urtest,decomp}` (fcutil は仕分け後)。パッケージ: forecast・tseries (spec の cpgram は grDevices の pdf(NULL)・recordPlot)。
いずれも 1 分以内 (fcutil は約 90 秒)。

### 差異 DB の案 (まとめ)
NEW-ts-1〜4、6〜17 (各群の節)。既存への追記の案: D0933 (pacf = TRUE で lag.max 0.5 でも R が異常終了)、D0927 (cpgram も)。

### 未解明
UNRESOLVED-ts-2 (nsdiffs の frequency < 2 の 5 件)。UNRESOLVED-ts-1 は NEW-ts-14 に置き換えた (dm.test の欠測は R の na.omit と同じに直した)。

### 残り
群 6 の仕分け、群 7 指数平滑 (holtWinters・predictHoltWinters・ets・forecastEts・ses・holt・hw・croston・thetaf)、群 8 ARIMA と状態空間 (arima・predictArima・arima0・ar・predictAr・
makeArima・kalmanLike/Run/Smooth/Forecast・arimaorder・tsdiag・structTS・tsSmooth・arimaSim: arimaSim は R の乱数の流れの再現を確かめる、D0932)、群 9 予測 (forecastArima・
forecastFromArima・autoArima・stlf・stlm・forecastStlm・forecast・tslm)。NEW-ts-7 (ar の OLS の退化) は群 8 で ar を直接照合して確かめる。

---

## p2h の追記 (群 6・7、UNRESOLVED-ts-2。土台 79cc734e、作業中に HEAD は 67765ef3 へ。コミットしていない)

### 網羅の数 (timeseries、fuzz-coverage --from-experiments。coverage.json は HEAD に戻した)
関数の未照合 28 → **20**、キー 206 → **155**、値 46 → **29**、2 個の組 32942/69052、3 個の組 5882/12796 (群 7 は仕分け前なので「照合済み」とは言えない)。
problems: なし (ets の群は要因の表に入れた)。「values in no level」に accuracy の fitted=undefined 8 件 (前からの残り)。

### 変更したファイル (p2h、正確に)
- src: `src/timeseries/forecastArima.ts` (invBoxCox・boxCoxLambda)、`forecastSimple.ts` (horizonOf、meanf・rwf・snaive・ses・holt・hw・thetaf・croston)、`forecastUtils.ts` (accuracy・fourier・seasonaldummy・暦の関数・cvLm・checkresiduals・tsCV)、
  `ets.ts` (damped、fixedFeasible、nmse、forecastEts の h)、`holtWinters.ts` (パラメータの検査)、`stl.ts` (nsdiffs の nearlyConstant と frequency ≤ 0)。
- 要因・配列: `briefs/check-1.35.1/factors/timeseries.json` (boxCoxLambda・fourier・seasonaldummy・ets の群、群 7 の 9 関数の axes・禁止・区分)、`briefs/check-1.35.1/arrays/fuzz1351-timeseries-expsmooth.json` (新規)。
- fn-map・exempt (追記だけ): `fn-map.json` に bizdays (統合のコミットに入った)・predict.HoltWinters・forecast.ets、`exempt.json` に checkresiduals の df。
- 実験: `experiments/fuzz1351-timeseries-fcutil.{R,json}` (test_rec、accuracy の ts、checkresiduals の df、3 関数の配列)、`experiments/fuzz1351-timeseries-expsmooth.{R,json}` (新規)、
  `oracle/_fuzz1351-timeseries-{fcutil,expsmooth}.R` (写し)、`experiments/check1351-p2f-{fcutil-probe1,fcutil-probe2,expsmooth-probe1}.{R,txt}` (新規。標準入力で流し直して同じ出力を確認)。
- 試験: `test/fuzz1351-timeseries-fcutil.test.ts` (skip を外し KNOWN、seasonaldummy・bizdays の写し方)、`test/fuzz1351-timeseries-expsmooth.test.ts` (新規、skip)、
  `test/fuzz1351-timeseries-urtest.test.ts` (UNRESOLVED-ts-2 の KNOWN を外し NEW-ts-27)、`test/check1351Fixes-p2f.test.ts` (回帰の試験を追加)。
- 記録: `experiments/check1351-p2f-log.md` (28〜40)、この報告。
- **既存の試験の期待値は変えていない** (変えたのは今回の fuzz1351 の KNOWN だけ)。

### 試験
変えた関数名を使う test/*.test.ts 全部と fuzz135-realdata (88 ファイル、3217 件) が通る (負荷で時間切れの 2 ファイル fuzz135-realdata・tdroc119Edge は単独で通る)。
FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-timeseries-{acf,filter,spec,urtest,decomp,fcutil} と check1351Fixes-p2f が通る (expsmooth は skip)。tsc で自分のファイルにエラーなし。

### oracle/fuzz1351.R に足すべき実験とパッケージ
`fuzz1351-timeseries-fcutil` (約 100 秒、forecast)。`fuzz1351-timeseries-expsmooth` は仕分けの後 (140 秒、forecast と stats)。標準入力で流す (lib と連結)。

### 差異 DB の案 (p2h の分)
NEW-ts-18〜27 (群 6 と UNRESOLVED-ts-2 の節)。既存への追記の案: D0812 に checkresiduals (端の欠測を落とし内側を補間)。

### 未解明
UNRESOLVED-ts-3 (Guerrero の非正の群平均、1e-5 の差)、UNRESOLVED-ts-4 (ets の nmse の検査の有無)。UNRESOLVED-ts-2 は解決。

### 残り
群 7 の仕分け (上の「残り」)、群 8 ARIMA と状態空間 (arimaSim の乱数の流れ、NEW-ts-7 の確認を含む)、群 9 予測 — 未着手。
