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

## 群 6: forecast の道具と単純な予測 (`fuzz1351-timeseries-fcutil`) — 途中 (試験は skip)

boxCox・invBoxCox・boxCoxLambda・fourier・seasonaldummy・monthdays・easter・bizdays・meanf・rwf・naive・snaive・accuracy・cvLm (CV)・checkresiduals・tsCV。

- 実験と配列は完成 (種ごと: BoxCox 17/17/16/1、InvBoxCox 90/90/90/1、BoxCox.lambda 34/32/34/1、fourier 30/28/29、seasonaldummy 28/32/28、monthdays 25/26/25、
  easter 26/25/26、bizdays 33/31/32、meanf 16/16/17/1、rwf 22/23/25/1、naive 16/17/17/1、snaive 32/31/32/1、accuracy 17/17/17、CV 12/12/12/1、checkresiduals 30/32/29/1、
  tsCV 17/18/17/1、計 1348、R 約 90 秒)。**仕分けは未了**: 最初の比較で 41 種類 (`test/fuzz1351-timeseries-fcutil.test.ts` は理由つきで describe.skip)。
- 直したもの: **rwf の lag < 1** (lag 0 で同じ季節の前の値の探索が終わらず試験が止まった。R は止まる) → エラー (回帰の試験あり)。snaive の frequency < 1 もこれでエラーになる。
- 残りの種類 (次の担当へ): bizdays の R の選択肢 FinCenter が網羅でキーに届かない (fn-map に `FinCenter → finCenter` の追記か試験で写す)、accuracy の列数 (Theil's U)、
  R の h の検査 (0・0.5 で "invalid 'times' argument")、fourier の K > m/2、seasonaldummy・snaive の frequency < 1、InvBoxCox の biasadj に fvar なし、暦の関数の n = 0、
  InvBoxCox の範囲外の NA、極端な尺度と offset (meanf の −Inf、BoxCox.lambda の警告)、1 観測の CV。
- 注意: 網羅の数は実験を数えるので、この 16 関数は「照合済み」に数えられるが、仕分け前なので照合済みとは言えない (p2d の multivariate-basic と同じ)。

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
