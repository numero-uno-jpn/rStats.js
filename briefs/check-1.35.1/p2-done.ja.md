# 1.35.1 P2 の報告 (前半: 特殊関数・線形代数・最適化・多変量)

2026-12-04。ブランチ dev/check-1.35.1 (土台 0cc1a865)。コミットしていない。試行錯誤は `experiments/check1351-p2-log.md`。
同じ作業ツリーで emmeans・混合モデルの担当が動いている (そのファイルには触れていない)。docker は `p2-*` の名前で起こしたものだけ。

## 共通の仕組みの追加 (既存の振る舞いは変えない)
- `test/helpers/fuzz.ts`: FuzzCall に `relTol` (どの大きさでも相対の許容。R の 0 と非正規数は relTol × 2^-1022 で。特殊関数の既存の
  試験と同じ物差し) と `normTol` (欄ごとに最大の絶対値に対する許容。数か、ケースから決める関数。線形代数の normwise)。relTol の
  呼び出しは種類の大きさの桁も相対で数える。どちらもない呼び出しは今までどおり。

---

## 特殊関数 (`/special`) — 完了

### 要因の表と配列
- `factors/special.json`: 18 関数とも単一の数を取るので、ベクトルの軸 (同順位・定数・小さい n・外れ値…) は当てはまらない → axes [] (axesEdited)。
  rCompatible (trigamma・psigamma・choose・lchoose)、exponScaled (besselI・besselK) はそのまま。
- 引数の区分は配列の仕様 `arrays/fuzz1351-special-fns.json` の extra (網羅の数には入らないが 2 個の組で網羅): gamma 類の x は 13 区分
  (負の整数・負の半整数・±0・1e10〜1e300・±1e-300〜1e-100・-1e3〜-1e15 など)、psigamma の deriv 6、choose の n 14 (整数から 1e-8 以内を含む)・
  k 7、Bessel の x 8・nu 9、gammainc の x 7・a 8、erfinv・erfcinv 8。1 引数の関数は rep (2〜4) で各区分を数点ずつ。
- rCompatible は default と true だけ (R の値は true のもの。false は R にない値なので比べられない。真偽値は網羅の「値」に入らないので exempt は不要)。
- 禁止: besselI/K/J の無限大の次数 (R が 7.5 GB を確保しようとして "cannot allocate vector of size 7.5 Gb"、比べる値がない。besselY は受ける)。
- pracma は実験で使える参照パッケージにないので、gammainc・erfinv・erfcinv は oracle/specialextra.R と同じく base R の定義
  (pgamma × gamma とその対数、qnorm) で計算した。
- largeN: スカラーの関数なので該当なし。

### ケース数 (種 1351001/02/03) と種ごとの KNOWN 外の新しい種類
gamma・lgamma・factorial・lfactorial・digamma・trigamma 各 39×3、psigamma 78×3、beta・lbeta 169×3、choose・lchoose 98×3、besselI/K/J 64×3、
besselY 72×3、gammainc 56×3、erfinv・erfcinv 32×3。計 3690 件 (R 38 秒)。**新しい種類 0/0/0**。

### 違いの仕分けの方法 (新)
許容は分野の既定 (相対 1e-14、psigamma 2e-14) のまま。R は多くの領域で 1e-14 より不正確なので、各ケースの数学的な値を mpmath
(60・150・400・1000 桁で 2 つが 1e-20 まで一致するまで、1 件 30 秒まで) で求めて `experiments/fuzz1351-special-fns-mpmath.jsonl` に置き
(作るのは `experiments/fuzz1351-special-fns-mpmath.py`、R・GPL のソースではない)、KNOWN は「違う欄すべてで rStats.js が mpmath から許容内、
R は rStats.js より遠く、かつ許容の半分の外」(rOff) を関数ごとに差異 DB の番号つきで当てる。種を足すときはこの py を流し直す (約 15 分)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2.test.ts`)
1. **gamma (x > 33)**: Stirling の指数の -n + stirlerr(n) を double で丸めていた → 最大 2.3e-14 の相対誤差 (factorial(105.72)、gamma(163.2))。
   倍々精度で足すように直し、(33, 171.6) の 400 点で 3e-16 以下。`test/review47.test.ts` の gamma(-170.5) の期待値を mpmath の値に更新
   (旧 -3.312739521538645e-308 は 1.2e-14 ずれていた)。
2. **gammainc の a = Infinity**: どの x でも lower 0 を返していた (x > 1 の極限は Infinity) → 極限 (lower: x ≤ 1 で 0、それ以上 Infinity。
   upper: Infinity、x = Infinity で 0)。TSDoc に追記。
3. **gammainc の値があふれる所の log**: lgamma(a) + log P が桁落ち (a = 1e243、x = 32 で logLower が 1.5e-14 ずれる) → x < a/2 (lower)・
   x > 2a (upper) では小さい側の log を級数・連分数から倍々精度で。乱数の 100 件で 2.7e-16 以下。

### R の誤りと差異 DB の案
既存の項目で説明がつくもの (試験の理由に番号): D0050・D0051 (choose)、D0052 (factorial)、D0054 (digamma/trigamma/psigamma の負の大きい x)、
D0150 (erfinv の小さい y)、D0151 (gammainc: 二重の丸め、0 × Inf)、D0226・D0227 (psigamma)、D0228〜D0232・D0237・D0238・D0241 (Bessel)。
新項目・追記の案 (仮の番号は試験の理由と同じ):
- **NEW-special-1** (D0052 の拡張、r-inaccurate): (英) "R's gamma loses up to 1e-13 relative above x = 10 and for negative non-integers (its Stirling
  and reflection steps; gamma(-29.03) 1.4e-14, gamma(163.2) 5e-14); rStats.js is within 3e-16" / (日) 「R の gamma は x > 10 と負の非整数で最大 1e-13 の相対誤差
  (gamma(-29.03) で 1.4e-14、gamma(163.2) で 5e-14)。rStats.js は 3e-16 以内」。
- **NEW-special-2** (r-inaccurate): (英) "R's beta loses up to 1e-13 relative where a or b is above about 10 or negative (beta(41, 159.4) 1e-14)" /
  (日) 「R の beta は a か b が 10 程度より大きいか負のとき最大 1e-13 の相対誤差」。
- **NEW-special-3** (r-inaccurate、pracma): (英) "pracma's erfcinv, -qnorm(z/2)/sqrt(2), loses digits where z/2 is subnormal (erfcinv(5.4e-317) 6e-11
  relative)" / (日) 「pracma の erfcinv は z/2 が非正規数のとき桁を失う (erfcinv(5.4e-317) で相対 6e-11)」。
- D0151 に追記: (英) "pracma's lower function at a = Inf is NaN (0 * Inf); rStats.js gives the limits" / (日) 「a = Inf で R の定義の lower は NaN (0 × Inf)。rStats.js は極限」。
- D0229 に追記: besselJ(27.09, 322.92) を R は 0 (値は 3.9e-307)。

### 未解明
- **UNRESOLVED-special-1**: besselJ(107811.7, 82062.0) で R と rStats.js が相対 1.5e-14 違い、mpmath も値を出せない (級数が 1e6 項で収束しない。2 回)。
- **UNRESOLVED-special-2** (rStats.js 側、実験なし): besselJ(27.09, 322.92) = 3.9e-307 で rStats.js が mpmath から 4.7e-14 ずれる (アンダーフロー直前)。
  R は 0 なので KNOWN (D0229) に入っているが、rStats.js の精度の問題として残る。

### exempt に入れたもの
なし (rCompatible の false は真偽値で、網羅の値に数えられない)。

### TSDoc の要る所 (日本語 API の訳を P6 で)
gammainc (a = Infinity の極限の文を追加)。gamma はコメントのみ。

### 網羅の数 (special、`fuzz-coverage.mjs --from-experiments`、coverage.json は毎回元に戻した)
関数 18 → 0、キー 6 → 0、値 0 → 0、2 個の組 4356/4356 → 0/0 (axes [] にしたので組がなくなった。区分の組は配列の extra で網羅)。

---

## 線形代数 (`/linalg`) — 完了 (largeN の 1 件ずつは未作成)

### 要因の表と配列
- `factors/linalg.json` (スクリプトで編集したので字下げが 1。`--write-factors` で整形されてよい): 行列の関数の axes を na・ties・constant・
  single (1×1)・smallN (2〜3 行)・scaleHuge・scaleTiny・pow2・outlier・singular に (largeN は外す)、要素ごとの関数と組み立ての関数は na・
  single・smallN・尺度、seq は []。ありえない軸の組 (single×smallN など 7 組) を理由つきで禁止。個数のオプション (k・size・ncol・nu・nv・
  order・nrow・rank・length.out) の区分を <0・0・1・>=2 に (seq の length.out は非整数 2.5/3.5 も)。norm の type "string" は R がエラーにする区分 (error)。
- **禁止 (R が返らない)**: expm の method Pade・PadeO・Taylor・TaylorO × @scaleHuge (2×2 の 1e300 倍で 60 秒返らない。コンパイル済みのループで
  setTimeLimit も効かない)。
- 配列の仕様 `arrays/fuzz1351-linalg-fns.json`: extra に shape (正方・縦長・横長)、y、rhs (ベクトル・行列)、lapack、matrix (一般・対称)、
  演算の x/y の形 (行列・nrow のベクトル・スカラー・長さ 2)、parts (cbind/rbind)、data、from/to (seq)。dvec・FUN・center・scale は実験が値を作る。
- 比べ方: `normTol` (欄ごとに最大の絶対値に対する 1e-13。解く類は入力の 1-ノルム条件数を掛ける、特異・固有ベクトルは 100 eps / gap、kappa は
  値そのものを掛ける)。svd・eigen・prcomp の列は test/helpers/linalg.ts の規則で両側をそろえ、近い値の列は実験が記録した mask で外す。
  固有値は c(Re, Im) を 1 つの欄に (Schur は並べ替え、T と Q は一意でないので比べない)。rStats.js の警告は呼び出しごとのハンドラで集めて比べる。
- 実験は 1 件 30 秒の上限と関数名を stderr に出す cover() で流す (R 約 4 分)。

### ケース数 (種 1351001/02/03 の合計。2554 件) と種ごとの KNOWN 外の新しい種類
crossprod 12/12/11、tcrossprod 11/13/13、backsolve 20/19/18、forwardsolve 18/19/20、norm 42/41/42、chol 12/14/13、chol2inv 17/17/16、qr 14/15/14、
qr.Q 15/12/13、qr.R 13/14/13、qr.X 18/19/19、qr.coef 11/12/12、qr.qy 13/11/12、qr.qty 13/11/13、qr.resid 11/13/13、qr.fitted 18/17/18、
qr.solve 13/14/14、solve 13/14/14、det 9/10/10、determinant 12/12/13、rcond 16/16/15、svd 28/31/29、kappa 43/41/42、ginv 14/14/14、eigen 14/14/14、
Schur 9/10/8、expm 38/35/36、lu 9/10/10、%*% 12/11/10、+ 17/20/20、- 20/20/20、* 20/20/20、/ 20/20/20、outer 15/15/15、t 8/7/8、diag 101/101/100、
cbind 11/11/10、rbind 11/11/11、matrix 75/75/75、kronecker 8/8/8、seq 30/31/30、prcomp 24/24/26。
**新しい種類 0/0/0**。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2.test.ts`)
1. **add・subtract・multiply・divide**: 長い方が短い方の倍数でないとき R の警告 "longer object length is not a multiple of shorter object length"
   がなかった (ベクトル同士、行列とベクトル)。
2. **cbind・rbind**: 結果の長さを割り切らないベクトルの警告 "number of rows (columns) of result is not a multiple of vector length (arg k)" がなかった。
3. **diag**: 行列に nrow・ncol を与えると無視していた → R と同じくエラー ("'nrow' or 'ncol' cannot be specified when 'x' is a matrix")。TSDoc に追記。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
既存の項目: D0290 (kappa exact の特異)、D0306 (prcomp の scale のあふれ)、D0401 (qr.fitted の k < 0)、D0442 (expm の order < 1)、
D0571・D0572・D0573 (入力の NaN)。新項目の案:
- **NEW-linalg-5** (設計・P4 で判断を): 線形代数が R の警告を出さないもの: matrix の 3 種 ("non-empty data for zero-extent matrix"、
  "data length [n] is not a sub-multiple or multiple of the number of rows [m]"、"data length differs from size of matrix")、kappa の
  "norm=... not available here; using norm=\"1\"" と "using 1-norm approximation for approximate 2-norm" (method "direct" では rStats.js は投げる)、
  chol の pivot つきの階数落ち (TSDoc は「rank を返す」と明記)、Matrix の lu の "exactly singular"。**足すかどうかの判断が要る** (matrix の
  警告の条件は R の出力からまだ決めていない)。
- **NEW-linalg-2** (設計): 行のない行列は [] (行の配列には列数がない)。R の 0×k は k 列。
- **NEW-linalg-4** (r-fails): matrix(data, nrow = 0, byrow = TRUE) で R が "data is too long" で止まる (byrow なしは 0×n を返す)。
- **NEW-linalg-6** (両方): 数値的に特異な行列の条件数 (1e15 以上) と rcond (1e-16 未満) は丸めの雑音。
- **NEW-linalg-7** (r-fails): expm の Pade/Taylor と kappa の推定は NA で "NA/NaN/Inf in foreign function call" で止まる。
- **NEW-linalg-8** (両方): 積和があふれる所の Inf と NaN は和の順で決まる (test/linalg.test.ts と同じ扱い)。
- **NEW-linalg-9** (r-fails): prcomp で tol がすべての成分を落とす 1 列・階数 0 の行列で "length of 'dimnames' [2] not equal to array extent"。
- **NEW-linalg-10** (設計): 1×1 行列と長いベクトルの演算は rStats.js ではエラー。R は非推奨の警告つきで循環させる。
- **NEW-linalg-13** (設計): LAPACK の qr に対する qr.qy・qr.qty はベクトルの y に 1 列の行列を返す (LINPACK と rStats.js はベクトル)。
- **NEW-linalg-14** (r-inaccurate): expm の Taylor (order 1) が 2e-3 ずれる (exp(0.3923) = 1.480431 に R 1.476904)。rStats.js は 1e-15 以内。
- 試験の作り方の注記 NEW-linalg-1 (diag() を x も nrow もなしで呼ぶと R は引数の欠落で止まる) は DB に入れなくてよい。
- R が返らない入力 (expm の 4 法 × 1e300) は禁止の理由に書いた (DB に足すかは判断を)。

### 未解明 (実験していない、条件つきの KNOWN)
- UNRESOLVED-linalg-1: pivot なしの chol で、半正定値 (singular か constant) を 1e-300 倍した行列の主小行列式の正負を R と rStats.js が別に決める (2 件)。
- UNRESOLVED-linalg-2: 1e±300 倍の数値的に特異な行列の qr で LINPACK の限定ピボットの階数の判断が違う、qr.X/qr.Q で R が NaN から止まる (6 件)。
- UNRESOLVED-linalg-3: 外れ値のある特異な行列の svd で特異ベクトルが最大 6e-13 違う (分野の規則 1e-13 か 100 eps / gap を超える。3 件)。

### exempt に入れたもの
なし。

### TSDoc の要る所
diag の nrow・ncol (行列ではエラー、追記済み)。add・subtract・multiply・divide・cbind・rbind の警告 (TSDoc には未記入。P6 で書き足すとよい)。

### 網羅の数 (linalg)
関数 41 → 0、キー 47 → 0、値 44 → 0、2 個の組 15222/15357 → 0/10109、3 個の組 1275 → 0/675 (分母は要因の表の直しで変わる)。
fn-map に qr の LAPACK → lapack、qr.Q の Dvec → dvec、outer の FUN → fun を追記。multivariate は 22 → 21 (prcomp の照合の分)。

---

## 最適化 (`/numerics`)・多変量 (`/multivariate`) — 未着手
時間切れで手をつけていない (要因の表も未編集)。出発点: numerics 関数 18/18・キー 127・値 48・2 個の組 35306 未照合、multivariate 関数 21/25・キー 67・
値 16・2 個の組 13305 未照合。

---

## 全体のまとめ
- 変更したファイル: 新 `experiments/fuzz1351-{special,linalg}-fns.{R,json}`、`oracle/_fuzz1351-{special,linalg}-fns.R`、
  `experiments/fuzz1351-special-fns-mpmath.{py,jsonl}`、`briefs/check-1.35.1/arrays/fuzz1351-{special,linalg}-fns.json`、
  `test/fuzz1351-{special,linalg}-fns.test.ts`、`test/check1351Fixes-p2.test.ts`、`experiments/check1351-p2-log.md`、この報告。
  変更 `briefs/check-1.35.1/factors/{special,linalg}.json`、`briefs/check-1.35.1/fn-map.json` (末尾に 3 件追記)、`test/helpers/fuzz.ts`
  (relTol・normTol・相対の種類の大きさ: 既存の呼び出しは変わらない)、`test/review47.test.ts` (gamma(-170.5) の期待値)、`src/special/{gamma,extra}.ts`、
  `src/linalg/ops.ts`。coverage.json・todo.json は書いていない (数えるたびに元に戻し、`git diff --stat` で差分なしを確認)。
- 試験: FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-special-fns・fuzz1351-linalg-fns、check1351Fixes-p2、review47、unknownOptions、rExperimentCheck、
  特殊関数・分布の試験 16 本、線形代数の試験 21 本が通る。tsc で自分のファイルにエラーなし。
  `test/sampleSize.test.ts` の McNemar の 1 件は私の変更を戻しても落ちる (この担当の前から、またはもう 1 体の変更による)。
- **私が最後にしてほしいこと**: `npm run oracle -- fuzz1351` (oracle/fuzz1351.R の pk に pracma は不要、MASS・Matrix・expm を足すとよい)、
  `fuzz-coverage.mjs --write-todo`。special の mpmath の jsonl は R の出力ではないので oracle では作られない (`experiments/` に置いたまま、
  種を足したら py を流し直す。test/fixtures に移すかは判断を)。
- 残り: numerics・multivariate、linalg の largeN の 1 件ずつ、linalg の配列を要因の表の直し (norm の string を error、seq の非整数) に合わせて
  作り直すこと (今の配列はその上位集合で、--check は通る)、NEW-linalg-5 の判断、未解明 special-1・2、linalg-1〜3。
- 注記: 作業中に HEAD が 0cc1a865 から fb8dea4f (P1 part 4、emmeans・混合) に進んだ (私はコミットしていない)。作業ツリーの
  `briefs/check-1.35.1/factors/plot.json`・`oracle/fuzz1351.R`・`scripts/oracle.sh` の変更は私のものではない。

---

# 1.35.1 P2 後半 (2 人目の担当、2026-12-04)

土台 fb8dea4f (コミットしていない)。docker は `p2b-*` だけ。記録は `experiments/check1351-p2-log.md` の 20 以降。

## 1. McNemar の回帰 (test/sampleSize.test.ts)
- **原因は fixture の作り方**: `oracle/samplesize.R` の {strict: TRUE, tsmethod: "blaker"} の件は、記録する args に strict があるのに
  R の呼び出しに strict = TRUE がなかった (非 strict の 0.2266975 を strict の名前で記録)。9de14577 の規則 (strict の両側は tsmethod の
  両側 p 値で棄却) は正しい: `experiments/check1351-pilot-paired3.R` (1 回) で strict = TRUE の R は 3 つの tsmethod とも 0.2268620693、
  rStats.js 0.2268620927 (errbound 1e-6 の内)。
- 直し: `oracle/samplesize.R` の 125 行の呼び出しに strict = TRUE を足した。一時ディレクトリに流すと変わるのはその 1 件だけ
  (power 0.22686206930293679、method に "including power to reject in the wrong direction")。**fixture の作り直し
  (`npm run oracle -- samplesize`) は統合の担当に**: それまで sampleSize.test.ts の 1 件は落ちたまま。fuzz1351-tests-pilot と
  check1351Fixes は通る。

## 2. NEW-linalg-5: R の警告を足した (条件は R の出力から)
`experiments/check1351-linalg-warn1.R` (1 回、1907 呼び出し): matrix (長さ 0〜7 × nrow × ncol × byrow)、kappa (5 つの形 × exact ×
13 のノルム × method × triangular)、chol(pivot) 9 行列 × tol 6、Matrix::lu の正方・長方の 11 行列。規則はスクリプトで全行と照合
(matrix 672/672、kappa の推定 543/543、chol 54/54、lu 11/11)。
- **matrix**: 値が 2 個以上のときだけ。大きさ 0 の行列なら "non-empty data for zero-extent matrix"。それ以外で data が行列より
  長いか、大きさが長さの倍数でないとき、行数が長さの倍数でも約数でもなければ rows の警告、次に列で同じ、どちらでもなければ
  "data length differs from size of matrix: [n != r x c]"。あわせて **片方を 0、もう片方を省くと R は "data is too long" で止まる**
  (byrow によらない) ので rStats.js も止める (前は [] か "Invalid array length")。NEW-linalg-4 は差でなくなり KNOWN から外した。
- **kappa** (推定): "2" に "using 1-norm approximation for approximate 2-norm"、1/O/I (大小文字) 以外に
  'norm="x" not available here; using norm="1"' (三角の因子を通るすべての経路)。exact = TRUE は警告なし。
  **途中で見つけた誤り**: 正方でない行列は R では method・triangular によらず QR の経路 (縦長 3×2 で 21.9134)。rStats.js は rcond の
  推定 (24.21)・三角 (9)・エラーと違っていた → 直した。
- **chol(pivot = TRUE)**: rank < n のとき "the matrix is either rank-deficient or not positive definite"。
- **lu**: U の対角の最初の厳密な 0 で "LAPACK routine 'dgetrf': matrix is exactly singular, U[i,i]=0, i=k" (長方も)。
- 乱数の照合で新しく 1 種類: **NEW-linalg-15** (両方、丸め): 4e300 の特異な 3×3 で R の U[3,3] は 0 (警告)、rStats.js は 1.5e284
  (消去の丸め。1e300 で割ると両方 0)。条件「R が 0 で、rStats.js が 64 eps max|x| 以下」の KNOWN。
- 回帰の試験: `test/check1351Fixes-p2.test.ts` に 3 件。TSDoc: matrix・kappa (norm と method)・chol (pivot の多重定義)・lu に追記。

## 3. linalg の残り
- 配列の作り直し: 要因の表から作り直すと、変わるのは seq の lengthOut の noninteger の値 (2.5 → 3.5、作り手はもともと 3.5) だけで、
  どの関数の行も同じ。
- largeN: 配列の後に関数ごと 1 件 (作り手を MAKERS に覚え、全要因を既定にした行で LARGE = 40: 40 次の行列・長さ 40 のベクトル、
  seq は length.out 10000)。42 件 1.9 MB。R との違いなし。実験全体 2 分 25 秒、2596 件 (配列の 2554 件は前と同一)。

- 追記 (kappa の直しの続き): 新しい分岐で要因の表の kappa の群が {method, triangular} になった (fuzz-coverage の指摘)。群を直して
  kappa の配列だけ作り直し (種ごと 117 行)、実験を流し直し (2821 件、2 分 40 秒)。新しく 3 件: D0571/D0572 (NA を含む行列の exact の
  F ノルム、R NA・rStats.js Inf) と UNRESOLVED-linalg-2 と同じ原因 (1e-300 の階数落ちの行列で R の QR が NaN になり推定が止まる)。
  条件を絞った KNOWN にして **新しい種類 0/0/0**。linalg の網羅は関数・キー・値・2 個の組・3 個の組とも未照合 0。

## 4. 最適化 (`/numerics`) — 8 関数まで (残り 10)

### 要因の表と配列
- `factors/numerics.json` (fuzz-coverage の書式で): 補間 (approx・spline・splinefun・splinefunH・barylag・polyroot) の axes を
  na・ties・constant・single・smallN・尺度・offset・outlier に (largeN は配列の外で 1 件)、禁止 7 組。approx の n・rule (1・2・組・
  無効の 0)・f・yleft/yright (NaN を含む)、spline の n、xmin/xmax は既定/与える (内か外かは配列の extra の ends)。integrate・
  optimize・uniroot は na (ある点より上で NaN)・尺度 (値)・offset (範囲を 1e8 動かす)。integrate の subdivisions、uniroot の maxiter
  の区分を直した。optionsCombined はこれらの軸から外した (配列の要因でないので組が埋まらない。linalg と同じ)。
- 実験 2 本: `fuzz1351-numerics-interp` (x と y に軸、splinefun/splinefunH は deriv 0〜3 の extra、ties の関数は {fun: "sum"}
  で記録) と `fuzz1351-numerics-roots` (関数は名前と数で記録し、試験が同じ演算で作る。fn と range の extra)。
- **pracma (barylag) と deSolve (ode) は r-experiment-check.mjs の参照パッケージにない** ので流していない (判断が要る:
  ALLOWED_PACKAGES に足すか exempt に)。

### ケース数と種ごとの新しい種類 (+1 は largeN)
approx 42/43/43+1、spline 35/35/34+1、splinefun 39/42/43+1、splinefunH 15/14/14+1、polyroot 11/10/10+1 (計 435、R 14 秒)、
integrate 81/83/82、optimize 17/15/17、uniroot 37/35/36 (計 403)。**新しい種類 0/0/0 (両実験とも)**。8 関数は網羅の
キー・値・2 個の組・3 個の組とも未照合 0。numerics 全体: 関数 18 → 未照合 10、キー 127 → 100、値 48 → 21。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2.test.ts`、TSDoc 追記済み)
1. **approx・spline・splinefun**: R の警告 "collapsing to unique 'x' values" (ties を与えず、NA のない組で x が重なる) と
   periodic の "spline: first and last y values differ - using y[1] for both" (splinefun は y[1L]) がなかった。
   (mle の confint の spline 法は内部で spline・approx を呼ぶので unreported で包んだ: `src/models/mle.ts`)
2. **optimize・uniroot**: f が NaN・Inf・-Inf のときの R の警告 ("NA/NaN replaced by maximum positive value"、"Inf replaced by
   maximum positive value"、"-Inf replaced by maximally negative value"。optimize は探す値 (maximum では -f) で、uniroot は端も)
   がなかった (`experiments/check1351-numerics-nanwarn1.R`)。

### R の誤りと差異 DB の案
既存: D0998 (ties "ordered")、D0401 (approx の rule 0、polyroot の NA)、D0918 (polyroot の根の順)。新:
- **NEW-num-1** (r-fails): (英) "spline and splinefun with method \"hyman\" on data that regularize to one point: R gives NA (or values
  such as 1.4e-312 for the derivatives); rStats.js gives the constant and derivatives 0, as for the other methods" / (日) 「1 点に
  まとまるデータの hyman で R は NA (導関数は 1.4e-312 などの値)。rStats.js は定数と導関数 0 (ほかの方法と同じ)」。
- **NEW-num-2** (r-fails、D0319 への追記でもよい): (英) "The periodic spline with knots more than about 1.3e154 apart (the square of a
  spacing overflows): R gives Inf, -Inf or NaN" / (日) 「節点の間隔が約 1.3e154 を超える periodic で R は Inf・-Inf・NaN」。
- **NEW-num-3** (両方、丸め): (英) "optimize on a function of values about 1e-300: the products in the parabolic step are subnormal or 0,
  so R and rStats.js stop at different points within tol" / (日) 「値が 1e-300 程度の関数の optimize は放物線の段の積が非正規数か 0 で、
  R と rStats.js は tol の内で別の点に止まる」。
- **NEW-linalg-15** (両方、丸め): 上の 2 節。

### 未解明
- **UNRESOLVED-num-1** (実験なし): integrate で値と誤差の推定は同じで QUADPACK のメッセージだけ違う 3 件 (範囲を 1e8 動かした sing・osc、
  stop.on.error = FALSE: R "roundoff error is detected in the extrapolation table" / rStats.js "extremely bad integrand behaviour"、
  R "maximum number of subdivisions reached" / rStats.js "the integral is probably divergent")。
- **UNRESOLVED-num-2** (両方が誤り、実験 1 回): 節点の範囲が 2^100 を超える (または 2^-100 未満の) spline・splinefun は R も rStats.js も
  3 乗のあふれで誤る (1e300 の hyman で節点の値 9.67e299 が 2.947e300 になる。2^-996 倍のデータでは両方正しい)。knotScale を
  [2^-100, 2^100] の外にも広げると rStats.js は全尺度で自分と一致したが、1e±300 の 20 件が R から離れ、1 件ずつ R の縮めた
  データでの確認が要るので戻した。**rStats.js の誤りとして残る** (直すなら次の担当で: 広げて、離れた件を R の 2^k 倍の実験で確かめ、
  R の失敗として D0319 に)。

### TSDoc の要る所 (P6 の訳)
approx・spline・splinefun (警告)、optimize (警告)、UnirootResult.warnings、matrix・kappa (KappaOptions の norm と method)・
chol (pivot)・lu。

---

## P2 後半のまとめ
- **変更したファイル**: src `src/linalg/{ops,kappa,chol,lu}.ts`、`src/numerics/{interp,integrate}.ts`、`src/models/mle.ts`
  (unreported だけ)。oracle `oracle/samplesize.R` (125 行の strict = TRUE)、写し `oracle/_fuzz1351-{linalg-fns,numerics-interp,numerics-roots}.R`。
  実験 `experiments/fuzz1351-linalg-fns.{R,json}` (largeN・kappa の配列)、新 `experiments/fuzz1351-numerics-{interp,roots}.{R,json}`、
  `experiments/check1351-{pilot-paired3,linalg-warn1,numerics-nanwarn1,numerics-hyman1}.{R,txt}`、`experiments/check1351-p2-log.md` (20〜30)。
  要因・配列 `briefs/check-1.35.1/factors/{linalg,numerics}.json` (fuzz-coverage の書式に整形)、`briefs/check-1.35.1/arrays/fuzz1351-linalg-fns.json`
  (変更なし)、新 `arrays/fuzz1351-numerics-{interp,roots}.json`。試験 `test/fuzz1351-linalg-fns.test.ts`、新
  `test/fuzz1351-numerics-{interp,roots}.test.ts`、`test/check1351Fixes-p2.test.ts`。fn-map・exempt・test/helpers・fixture は書いていない。
  coverage.json・todo.json は数えるたびに元に戻した。
- **試験**: FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-linalg-fns・numerics-interp・numerics-roots・tests-pilot、check1351Fixes-p2、unknownOptions、
  線形代数を呼ぶ試験 34 本、補間 12 本、uniroot/optimize の呼び手 24 本が通る。tsc で自分のファイルにエラーなし。
  **sampleSize.test.ts の McNemar の 1 件は fixture の作り直しまで落ちる**。
- **統合の担当にしてほしいこと**: `npm run oracle -- samplesize`、oracle/fuzz1351.R に numerics-interp・numerics-roots を足す
  (パッケージは stats のみ)、`fuzz-coverage.mjs --write-todo`。
- **残り**: numerics の grad・hessian・jacobian・optim・optimHess・nlm・nlminb・constrOptim (要因の表は未編集)、barylag・ode
  (参照パッケージの判断)、UNRESOLVED-num-1・2、多変量 (未着手、関数 25 のうち未照合 21)。

---

# P2 の続き (p2d): 最適化の残りと多変量 (2026-12-04)

土台 542042c4 (コミットしていない)。docker は `p2d-*` だけ。記録は `experiments/check1351-p2-log.md` の 31〜38。

## 1. pracma (barylag) と deSolve (ode)
参照イメージに入っている (pracma 2.4.6、deSolve 1.42)。`scripts/r-experiment-check.mjs` の許すパッケージに足し、両方の export を
参照関数に (mcr・TOSTER と同じ形)。既存の実験が変数名・文字列・データ名に使う 9 語 (pracma の cd・disp・eps・midpoint・null・psi・
rats・size、deSolve の rk) は外した (全 experiments/*.R が通ることを確認)。exempt は不要。

## 2. 最適化 (`/numerics`) — 完了 (網羅: 関数・キー・値・2 個の組・3 個の組とも未照合 0)

### ケース数 (種ごと、+1 は largeN) と新しい種類
- `fuzz1351-numerics-deriv`: grad 39/38/37+1、hessian 39/40/39+1、jacobian 37/39/38+1。数値の違いは relTol 1e-12 で 0。新しい種類 (KNOWN 前) 5/1/0。
- `fuzz1351-numerics-pkg`: barylag 11/11/12+1、ode 22/22/24+1。新しい種類は 3 種とも KNOWN に入った (数値の違い 0)。
- `fuzz1351-numerics-optim` (種 5 つ): optim 268/270/267/271/270+1、optimHess 70/71/70/71/70+1。
- `fuzz1351-numerics-nlm` (種 6 つ): nlm 49/46/44/46/45/45+1、nlminb 216×6+1、constrOptim 97/97/95/92/93/93+1。
- optim・nlm 系は種 4〜6 を足すたびに 1〜4 種類 (D0912・NEW-num-10・ヘッセ行列の丸めの変種) が出て、KNOWN を広げた。
  その後ベクトルの選択肢を custom にして配列を作り直したので、**最後の KNOWN の後に新しい種は流していない** (残り参照)。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2.test.ts`、R の値は experiments/check1351-p2d-*)
1. **grad の 1e-20 の規則**: 中心差分が 1e-20 未満なら以後を 0 にしていた → numDeriv は 1 座標では全部の差分を保つ
   (show.details の表、zero1〜3)。2 座標以上では規則を残した (Rosenbrock (1,1) が R と一致。numDeriv の正確な規則は未解明)。
2. **grad・hessian・jacobian の検査**: zeroTol < 0 を拒んでいた (numDeriv は 0 と同じ扱い) → 受ける。Richardson の d = 0・
   eps = 0 を一律に拒んでいた → 刻みが 0 になるときだけエラー (d = 0 は従来のメッセージ)。TSDoc (zeroTol) 追記。
3. **L-BFGS-B の失敗した直線探索**のメッセージ: "ABNORMAL_TERMINATION_IN_LNSRCH" → R の "ERROR: ABNORMAL_TERMINATION_IN_LNSRCH"。
4. **optim の Brent** が optimize の警告 ("Inf replaced by maximum positive value" など) を落としていた → optim の warnings に
   (内部用 `optimizeWarned`、@internal)。
5. (多変量) **cov2cor** の警告 "diag(V) had non-positive or NA entries; the non-finite result may be dubious"、**princomp** の
   "both 'x' and 'covmat' were supplied: 'x' will be ignored" がなかった → 追加 (TSDoc: cov2cor)。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
- **NEW-num-4** (design、D0401 の種類): Richardson の r が整数でない (2.5) とエラー。numDeriv は値を返す。
- **NEW-num-5** (r-fails): numDeriv は r = 1 で "subscript out of bounds"。rStats.js は中心差分を返す。
- **NEW-num-6** (design、D0401): x の NA 座標は刻み NaN でエラー (numDeriv の grad は停止、jacobian・hessian は NA)。
- **NEW-num-7** (r-fails): deSolve の ode は時刻 1 つで "`hmax' must be a non-negative value"。rStats.js はその 1 行。
- **NEW-num-8** (r-fails): pracma の barylag は NA で "missing value where TRUE/FALSE needed"。rStats.js は NaN。
- **NEW-num-9** (r-bug): L-BFGS-B が入力を拒む (M .LE. 0、NO FEASIBLE SOLUTION、FACTR .LT. 0) と R の value は未設定の
  メモリ (6.8e-313 など、実行ごとに違う)。rStats.js は 0。constrOptim の value・barrier.value にも波及。
- **NEW-num-10** (r-bug): Nelder-Mead・CG の maxit ≤ 0 で R の par は未設定のメモリ ("0 0"、1.36e-312 など)。rStats.js は開始値。
- **NEW-num-12** (design、D0401): nlminb の scale ≤ 0 と lower > upper はエラー (R の PORT は点を返す)。
- **NEW-num-13** (D0921 の追記): nlminb の diff.g・sing.tol・xf.tol・step.min・step.max・x.tol は効果なしで受けるので、R の PORT が
  範囲外 (diff.g が (0,1) の外、sing.tol・xf.tol が [0,1] の外、step.min・step.max ≤ 0、x.tol < 0) を拒んで開始値を
  convergence 1・"'control' component 'diff.g' = 2, is out of range" で返す所でも走る。**R に合わせて検査するかは判断を**。
- **NEW-num-15** (D0921 の追記): nlm の解析的勾配の検査 (check.analyticals) をしない (R は 1e8 などで "probable coding error")。
- **NEW-num-16** (design): nlm の typsize ≤ 0・fscale ≤ 0 は 1 と既定値に (R はそのまま使い開始点で止まる)。
- **NEW-num-18** (r-fails): constrOptim の mu = 0 で R の barrier.value は NaN。rStats.js は 0。
- **NEW-num-19** (r-bug): SANN の maxit < 0 で R の counts が -1。
- **NEW-num-20** (r-fails): constrOptim で内側が 1 歩も動かず最大化 (fnscale -1) のとき R は "missing value where TRUE/FALSE needed"。
- **D0401 への追記の案**: (英) "In \"Richardson\", d = 0 or eps = 0 is an error only where a step d |x[i]| (+ eps) is 0; a zeroTol
  of 0 or below gives no coordinate the step eps, as numDeriv." / (日) 「Richardson で d = 0・eps = 0 がエラーになるのは刻み
  d |x[i]| (+ eps) が 0 になる座標があるときだけ。0 以下の zeroTol は numDeriv と同じくどの座標にも eps を使わない」。
- 既存で説明がつくもの: D0401、D0106、D0183、D0912〜D0914、D0917、D0921。

### 未解明
- **UNRESOLVED-num-3** (実験 2 回: zero4・zero5): numDeriv の grad の 2 座標以上での 0 にする規則 (最初の差分が 1e-15 の座標まで全段 0)。
- **UNRESOLVED-num-4** (実験 1 回: optimhess1、刻みは R と同じと確認): optim/optimHess のヘッセ行列の末尾の桁。差分の丸めの雑音
  16 eps (|f| / (ndeps² parscale) + |gr| / ndeps + |H| (1+|x|) / (ndeps parscale)) 以内を KNOWN に。
- **UNRESOLVED-num-5** (実験なし、`experiments/fuzz1351-numerics-optim-shrink200.*` で再現): 折れ線の abs で L-BFGS-B の経路が違う
  (最小の組: lower ≥ 1、fnscale (0,1)、ndeps 1e-5、abs)。最終の配列には出ない。
- **UNRESOLVED-num-6/9/11/12** (実験なし): nlm の ndigit ≤ 0・steptol < 0 で R が止まるか、constrOptim の counts が 1 要素、
  外側 2 回などで止まる点、40 変数で 501 回多く数える。

## 3. 多変量 (`/multivariate`) — 途中 (時間切れ)
- 要因の表: dist・asDist・hclust・cutree・mahalanobis・covWt・cov2cor・princomp(と Predict・Summary)・varimax・promax・cancor の
  axes をデータ行列に、dist と hclust の method を文字の値に (不正な名前はエラーの区分)、cutree の k、promax の m を直した。
- 実験 `fuzz1351-multivariate-basic` (880 件、33 秒) を 2 回流した。直したのは上の 5 (cov2cor・princomp の警告) と実験の誤り
  (labels は R では行名、cancor の tol は R にない → exempt)。**353 件・37 種類が未分類のため試験は skip**
  (`test/fuzz1351-multivariate-basic.test.ts`、理由をコメントに)。主なもの: NA や 1e300 (D0684 の Inf) で R の hclust・cutree・
  cov.wt・varimax・promax がエラー、rStats.js は返す (R に合わせて止めるか判断を)、labels を数として比べている (試験の誤り)、
  hclust・cutree の同順位、cancor の係数行列の大きさ、cutree の "length of 'dimnames'" (R の失敗)、promax の m ≤ 1 (rStats.js エラー)。
- 未着手: lda・ldaPredict・manovaSummary・kmeans・ca・caSummary・caCoord・mjca・sammon・isoMDS (10 関数)。kmeans の始点の
  乱数の再現は未確認。網羅の数は basic の実験を数えるので未照合 10 関数と出るが、分類前なので照合済みとは言えない。

## exempt に入れたもの
- cancor の tol (rStats.js 独自。R の cancor に引数がない)。

## TSDoc の要る所 (P6 の訳)
DerivOptions.zeroTol (d・eps = 0 と負の zeroTol)、cov2cor (警告)。optim の Brent の警告・L-BFGS-B のメッセージはコメントのみ。

## 変更したファイル
- src: `src/numerics/deriv.ts`、`src/numerics/integrate.ts` (optimizeWarned)、`src/optim/optim.ts` (Brent)、`src/optim/lbfgsb.ts`、
  `src/multivariate/princomp.ts`。
- 仕組み: `scripts/r-experiment-check.mjs` (pracma・deSolve)、`test/helpers/fuzz.ts` (FuzzCall.prepareR を追加: R の記録を比べる前に
  写しで変える。既存の振る舞いは不変)。
- 要因・配列・除外: `briefs/check-1.35.1/factors/{numerics,multivariate}.json` (fuzz-coverage の書式、$comment に追記)、新
  `briefs/check-1.35.1/arrays/fuzz1351-{numerics-deriv,numerics-pkg,numerics-optim,numerics-nlm,multivariate-basic}.json`、
  `briefs/check-1.35.1/exempt.json` (cancor tol)。fn-map.json は書いていない (git status の変更は私のものではない)。
- 実験: 新 `experiments/fuzz1351-{numerics-deriv,numerics-pkg,numerics-optim,numerics-nlm,multivariate-basic}.{R,json}`、
  `experiments/fuzz1351-numerics-optim-shrink200.{R,json}`、`experiments/check1351-p2d-{deriv-probe1,deriv-zero1..5,optim-fix1,
  optim-maxit0,optimhess1}.{R,txt}`、写し `oracle/_fuzz1351-{numerics-deriv,numerics-pkg,numerics-optim,numerics-nlm,multivariate-basic}.R`。
- 試験: 新 `test/fuzz1351-{numerics-deriv,numerics-pkg,numerics-optim,numerics-nlm,multivariate-basic}.test.ts`、
  `test/check1351Fixes-p2.test.ts` (P2d の 4 件)。記録 `experiments/check1351-p2-log.md` (31〜38)、この報告。
- coverage.json・todo.json は毎回元に戻した。`test/iptwEdge.test.ts` の変更は私のものではない。

## 試験
FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-numerics-{deriv,pkg,optim,nlm,interp,roots}、check1351Fixes-p2、rExperimentCheck、categories、
unknownOptions、最適化・数値微分・時系列 (L-BFGS-B を使う) の既存試験、多変量の既存試験が通る (multivariate-basic は skip)。
tsc で自分のファイルにエラーなし。fixture のない fuzz1351 の試験は FUZZ_FROM_EXPERIMENTS なしでは落ちる (従来どおり)。

## 統合の担当にしてほしいこと・残り
- oracle/fuzz1351.R に numerics-deriv (numDeriv)・numerics-pkg (pracma・deSolve)・numerics-optim・numerics-nlm を足す。
  multivariate-basic は分類が終わるまで足さない方がよい。
- optim・nlm にもう 1 つ種を足して新しい種類 0 を確かめる (最後の KNOWN の変更の後に新しい種を流していない)。
- 多変量: basic の 37 種類の分類と残り 10 関数。NEW-num-13 (nlminb の制御値の範囲) の判断。

# P2 の続き (p2e): 最適化の仕上げと多変量 (2026-12-04)

土台 95e042b1 (コミットしていない)。docker は `p2e-*` だけ。記録は `experiments/check1351-p2-log.md` の 39〜42。

## 1. 最適化 (`/numerics`) — 完了 (網羅: 関数・キー・値・2 個の組・3 個の組とも未照合 0)
- ケース数 (種ごと、+1 は largeN): optim 268/270/267/271/270/270/272+1、optimHess 70/71/70/71/70/70/68+1 (種 7 つ)。
  nlm 49/46/44/46/45/45/49/45/45/47+1、nlminb 216×10 (+1)、constrOptim 97/97/95/92/93/93/98/94/94/96+1 (種 10 個)。
- 新しい種類 (KNOWN 外): optim は 1351006 で 4 → 片づけ → **1351007 で 0**。nlm は 1351007 で 1、1351008 で 1、1351009 で 1
  (それぞれ片づけ) → **1351010 で 0**。
- 直したもの (回帰の試験 `test/check1351Fixes-p2.test.ts`、TSDoc 済み):
  1. **NEW-num-13 (決定どおり)**: nlminb が R の範囲外の制御値を R と同じく拒む。範囲は R の出力の二分探索
     (ctl1〜3): diffG [eps, 1]、relTol [eps, 0.1]、xTol・xfTol・singTol [0, 1]、stepMin・stepMax (0, Inf)、scaleInit [-10, Inf)、
     absTol [0, Inf)、NaN は拒む (evalMax・iterMax は検査なし)。R と同じ順 (diff.g, scale.init, sing.tol, step.max, step.min,
     xf.tol, x.tol, rel.tol, abs.tol) で 1 つを %g の値で名指し、開始値をそのまま (境界に寄せず)、objective 0・convergence 1・
     反復 0・評価 [0,0]。NA の開始値・lower > upper より先、scale ≤ 0 より後。目的関数を開始値で 1 回評価し NA なら R の警告
     "NA/NaN function evaluation" (ctl4)。
  2. **optim の SANN が gr を無視していた**: R は gr を次の候補を作る関数に使う (?optim、sann-gr1 で評価点と一様乱数の消費を確認)。
  3. **optimHess の点の作り方**: 下の点を (centre + step) − 2 step で作り、座標を + step で戻す (centre に戻さない) と R の
     ビットに一致 (1e8 付近 parscale 2.92 で H44: R 0.3947、旧 −287.9)。fuzz1351-numerics-optim の全ヘッセ行列が厳密に一致し、
     **UNRESOLVED-num-4 は解決** (雑音の上限の KNOWN を削除)。`test/issue498.test.ts` の期待値 (rStats.js 自身のビット) を更新
     (R の値は optimhess2 に。x^3 を x*x*x にすると R と全桁一致)。
  4. **nlminb が 1e150 以上の目的関数で評価上限まで走った** (勾配の積のあふれ、R は 9 回で収束): 開始値で 2^100 を超える目的
     関数は 2 の冪で割って最小化し値を戻す (2^100 以下は不変)。
- R の誤りと差異 DB の案 (仮の番号は試験の理由と同じ):
  - **NEW-num-21** (r-bug): nlminb は大きさ 1e-20 以下の目的関数で開始点のまま "both X-convergence and relative convergence (5)"
    (abstol1)。rStats.js は abs.tol > 0 のとき最小点へ進む (abs.tol なしでは R と同じく開始点)。
  - **NEW-num-22** (r-bug): L-BFGS-B で勾配が 1e154 を超えると R の直線探索の評価回数が変わる (|x|×1e300 で 112、1e150 以下は 132。
    lbfgsb-abs1)。rStats.js はどの尺度でも 132、par・value・message は R と同じ。
  - D0106 (既存): CG の Rosenbrock で R は maxit で止まり rStats.js は収束 (D0106 の本文の例どおり。旧の条件は実はヘッセ行列の
    雑音に当たっていた)。D0912 (既存): 1e8 の折れ線 abs で R の "false convergence (8)"、rStats.js は R 以下の値の別の点。
  - D0921 への追記の案 (NEW-num-13 を入れたので): (英) "nlminb checks the control values that it accepts without effect
    against R's ranges and refuses a value out of range as R does (the start, convergence 1, R's message)." /
    (日)「nlminb は効果のない制御値も R の範囲で検査し、範囲外は R と同じく拒む (開始値、convergence 1、R のメッセージ)」。
- 未解明: UNRESOLVED-num-3・5・6・9・11・12 は p2d のまま (num-4 は解決)。

## 2. 多変量 basic (`fuzz1351-multivariate-basic`) — 完了 (skip を外した。880 件、種類 37 → KNOWN 外 0)
- ケース数 (種 1351001/02/03 +1): dist 41/39/40、as.dist 13/14/14、hclust 30/30/30、cutree 79/75/76、mahalanobis 12/12/11、cov.wt
  17/17/16、cov2cor 10/10/9、princomp 20/20/20、predict 11/9/11、summary 9/9/9、varimax 13/13/14、promax 17/17/17、cancor 21/23/19。
  新しい種類は種ごとに 30/4/3 (分類前)。分類と修正の後は KNOWN 外 0。**分類のために新しい種は足していない** (残り)。
- 試験の誤りを直した: labels (camelOptions が文字列を数にする: R の行名 r1.. を作り直す。as.dist の行列は as.matrix(dist) の
  dimnames 1..n を持つ)、cancor の名前、sdev は分散で比べる (0 に近い固有値の平方根は sqrt(eps) しか決まらない)、cancor の
  相関は絶対で (1 を足して)、cancor の係数は正準相関の列まで (NEW-mv-4)。
- 直した rStats.js の誤り (回帰の試験・TSDoc 済み): covWt が非有限の x で止まる ("'x' must contain finite values only"、決定どおり)、
  cor を R の cov.wt の式で ((1/sd_i) cov_ij (1/sd_j)、対角 1.0000000000000002、分散 0・Inf で NaN。covwt1)、中心を double-double
  の和で (定数列の中心がその値に)。varimax・promax が NA・Inf で止まる ("infinite or missing values in 'x'"、決定どおり)、2^±100
  を超える負荷は 2 の冪で尺度を戻して回転 (旧: 1e-300 の行が 0 になっていた)。cancor を QR (Q と R^-1 u) で計算 (旧: 交差積で
  条件数が二乗になり、ほぼ共線の列で "rank reduction failed"。R の値と 1e-12 で一致)。promax の m ≤ 1 は R が全部 NA なので D0401。
- R の誤り・設計と差異 DB の案:
  - D0684 (既存): dist の 1e±300 で R が Inf・0 (canberra は |x+y| のあふれで 0)、それによる hclust・cutree の停止と順の違い。
  - **NEW-mv-1** (r-bug): cutree に 2 つ以上の k と h を与えると、?cutree は k が優先と言うのに R は列名に h を使い長さが違うと
    "length of 'dimnames' [2] not equal to array extent" で止まる (cutree1)。
  - **NEW-mv-2** (r-fails): varimax・promax の負荷 1e-300・1e294 で R の行の長さ・3 乗・m 乗があふれ、止まる・NaN・回転しない。
  - **NEW-mv-3** (ill-posed): 行がほぼ同じ向き (1e-4 rad 以内) の負荷では varimax の基準が丸めで平ら、回転が定まらない。
  - **NEW-mv-4** (design): cancor の係数は正準相関の数の列だけ (R は x・y の階数ぶんの列、残りは基底の補完)。
  - **NEW-mv-5** (r-fails): cancor の 1e308 付近で R が止まる。**NEW-mv-6** (ill-conditioned): 1e8 のずれの上のデータは中心化で
    1e-8 の丸め、係数・事後確率はその桁まで一致。**NEW-mv-7** (ill-posed): 相関 0 や 2 つ等しい相関の係数は定まらない。
  - D0401 (既存): cancor の 1 行。
- 未解明: なし (実験 2 回以内で決まった)。

## 3. 多変量 models (`fuzz1351-multivariate-models`、新) — lda・ldaPredict・manovaSummary・kmeans 完了
- 要因の表 (`factors/multivariate.json` の 4 関数を edited に): 同じ軸、lda・ldaPredict の method は対応する値だけ、lda の tol < 0 と
  ldaPredict の dimen < 1 はエラーの区分、kmeans の algorithm (不正な名前はエラー)・iter.max (< 1 エラー)・nstart、extra は manova の
  共変量の有無と kmeans の centers (2・3・行列)。kmeans の乱数の始点は R の流れを再現できる (setSeed、全ケースで一致)。
- ケース数 (種 1351001〜06 +1): lda 15/17/16/17/14/16、predict.lda 13/13/15/12/13/13、summary.manova 13/14/15/14/14/13、
  kmeans 26/27/24/24/27/25。新しい種類 13/1/1/0/1 → 片づけ → **1351006 で 0**。
  **注意: 値を返す R のケースが少ない** (414 件中 61。NA・1 行・尺度の軸が同じ行に重なり R がエラー)。エラーの一致は照合済み。
- 直した rStats.js の誤り: **manova の残差の階数**を R と同じ判定に (?summary.manova の "see qr": 各応答を全平方和で割った残差 SSP の
  QR の階数)。旧は残差を単位長に正規化していたため、項で決まる応答 (残差 1e-29) でも値を返した (R は "residuals have rank 1 < 2")。
  manova-rank1 の 35 の判定のうち 32 で R と一致 (残り 3 は 1e8 のずれの丸めで残差 5e-15 の境目)。回帰の試験済み。
- R の誤り・設計と差異 DB の案:
  - **NEW-mv-8** (r-bug、照合から除外): kmeans の MacQueen を 1e294 付近の同順位と外れ値のデータに使うと R のメモリが壊れ、後の
    gc() が "GC encountered a node ... with an unknown SEXP type" で止まる (kmeans-macqueen1 で再現)。配列の forbidden で除外。
    **R への報告の候補**。
  - **NEW-mv-9** (r-fails): 1e300 (1e308) で R の lda ("rank = 0") と manova の QR が止まる。**NEW-mv-10** (r-fails、D0684 の種類):
    kmeans の 1e±300 で R の距離があふれ、空のクラスタ・NaN の中心・Inf の和。**NEW-mv-12** (design): lda の scaling の列の符号は
    最大の絶対値の要素が正 (R は SVD の符号。D0896 と同じ形)。**NEW-mv-13** (ties): nstart ≥ 2 で同じ分割の始点の和が末尾で違い、
    クラスタ番号が入れ替わる。**NEW-mv-14** (r-bug): 1e8 のずれの上の summary.manova の切片の行で R の根が丸めで崩れる (Pillai
    0.9951、厳密値 0.9999999999991971。manova-exact1 で有理数計算、rStats.js は 1e-10 で一致)。
  - D0401 (既存): lda の tol < 0、ldaPredict の dimen < 1。
- 網羅 (`fuzz-coverage.mjs --from-experiments`、coverage.json は戻した): numerics は全部 0。multivariate は未照合 6 関数 (下の残り)・
  キー 26 (残り 6 関数のキー、lda の levels、manova の tol)・値 14 (caCoord の type など)。

## exempt に入れたもの
- なし (kmeans × MacQueen × 1e300 は除外ではなく配列の forbidden に理由つき)。

## TSDoc の要る所 (P6 の訳)
NlminbControl (範囲と拒み方)、nlminb の @throws、OptimOptions.gr (SANN)、CovWtResult.cor、covWt の @throws、varimax・promax
(尺度同変と @throws)。

## 変更したファイル
- src: `src/optim/nlminb.ts`、`src/optim/optim.ts`、`src/multivariate/princomp.ts`、`src/multivariate/cancor.ts`、`src/multivariate/manova.ts`。
- 要因・配列: `briefs/check-1.35.1/factors/multivariate.json` (lda・ldaPredict・manovaSummary・kmeans)、
  `briefs/check-1.35.1/arrays/fuzz1351-{numerics-optim,numerics-nlm}.json` (種の追加)、新 `arrays/fuzz1351-multivariate-models.json`。
- 実験: `experiments/fuzz1351-{numerics-optim,numerics-nlm}.{R,json}` (配列の再生成と再実行)、新 `experiments/fuzz1351-multivariate-models.{R,json}`、
  新 `experiments/check1351-p2e-{nlminb-ctl1..4,nlminb-abstol1,sann-gr1,optimhess2,lbfgsb-abs1,covwt1,cutree1,kmeans-macqueen1,manova-rank1}.{R,txt}`、
  `experiments/check1351-p2e-manova-exact1.{py,txt}`。写し `oracle/_fuzz1351-{numerics-optim,numerics-nlm,multivariate-models}.R`。
  **消し忘れ**: `experiments/check1351-p2e-kmeans-macqueen1.txt.tmp` (私の一時ファイル、未追跡。削除してよい)。
- 試験: `test/fuzz1351-{numerics-optim,numerics-nlm,multivariate-basic}.test.ts`、新 `test/fuzz1351-multivariate-models.test.ts`、
  `test/check1351Fixes-p2.test.ts` (P2e の 13 件)、`test/issue498.test.ts` (期待値のビットのみ。分担外だが optimHess の修正で必要)。
- 記録: `experiments/check1351-p2-log.md` (39〜42)、この報告。fn-map.json・exempt.json・todo.json・coverage.json は書いていない
  (coverage.json は fuzz-coverage が書いたので HEAD の内容に戻した)。

## 試験
FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-numerics-{optim,nlm,deriv,pkg,interp,roots}、fuzz1351-multivariate-{basic,models}、
check1351Fixes-p2、manova・cancor・lda・kmeans・factanal・omega・optim 系・arima 系など変更した関数を使う既存の試験 43 ファイル
(477 件) が通る。tsc で自分のファイルにエラーなし。

## oracle/fuzz1351.R に足すべき実験とパッケージ
- numerics-deriv (numDeriv)・numerics-pkg (pracma・deSolve)・numerics-optim・numerics-nlm (p2d の報告どおり、最終の種の数で)。
- multivariate-basic (stats)・multivariate-models (stats・MASS)。

## 残り
- 多変量の未着手 6 関数: ca・caSummary・caCoord・mjca (ca パッケージ)・sammon・isoMDS (MASS)。sammon・isoMDS は cmdscale の始点で
  乱数なし。lda の levels (式の形の因子の水準) と manova (当てはめ) の tol も未照合。
- multivariate-basic に分類後の新しい種 (1351004) を流して KNOWN 外 0 を確かめる。
- models の値を返すケースが少ない (NA・1 行・尺度の軸が重なる): NA などを単独の行にする工夫か種の追加を検討。
- 差異 DB: 上の NEW-num-21・22、NEW-mv-1〜14 の本文 (英日) と D0921 の追記。NEW-mv-8 は R への報告の候補。
