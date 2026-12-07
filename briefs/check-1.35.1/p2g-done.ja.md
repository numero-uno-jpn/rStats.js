# 1.35.1 P2g の報告: 多変量の残りと平滑化の残り (2026-12-04)

土台 8e59db5a (コミットしていない)。docker は `p2g-*` だけ。記録は `experiments/check1351-p2g-log.md`。時系列 (p2f) のファイルには触れていない。

## 1. 多変量 (`/multivariate`) — 完了 (関数・値の未照合 0、キーは cmdscale の xRet のみ残る)

### ケース数 (種ごと、末尾の +n は配列外: largeN・R が必ず止まる軸の 1 件ずつ)
- 新 `fuzz1351-multivariate-ca`: ca 20/21/21/21 +3、summary.ca 8/8/8/7 +3、cacoord 99×4 +4、mjca 26/26/27/27 +3 (種 1351001〜04)。
- 新 `fuzz1351-multivariate-mds`: sammon 20/20/20/21/19 +4、isoMDS 22/20/22/23/22 +4 (種 1351001〜05)。
- `fuzz1351-multivariate-models` (配列を作り直し、種 1351001〜09): lda 16〜18、predict.lda 13〜15、summary.manova 9〜13、kmeans 22〜26、
  新 lda.formula (levels) 7〜10、新 manova (tol) 9〜10 (各 +3)。**値を返すケース**: lda 7→28、predict.lda 7→24、kmeans 43→133、
  summary.manova 2→12 (R が必ず止まる軸 na・single (manova は single・scaleHuge) を配列外の 1 件ずつに、R が止まる軸の対を禁止)。
- `fuzz1351-multivariate-basic`: 種 1351004 を追加 (計 1165 件)。
- KNOWN 外の新しい種類: ca 24/17/9 → 片づけ → **1351004 で 0**。mds 14/7/1 → 1351004 で 2 (片づけ) → **1351005 で 0**。models は配列を
  作り直したので全種で分類 → 1351008 で 1 (片づけ) → **1351009 で 0**。basic **1351004 で 0**。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2g.test.ts`、R の値は `experiments/check1351-p2g-fixes1.{R,txt}`)
1. **caCoord**: 既定の type が "symmetric" だった → R と同じ "standard"。symbiplot が standard だった → 両側を sqrt(sv) 倍。rows/cols は
   R と同じく「両方なし・両方 true で両側、rows: true で行、それ以外 (rows: false・cols: false も) は列」。**TSDoc 変更** (type・rows・cols)。
2. **lda の階数の規則を ?lda どおりに** (tol は単位分散の結合の分散 tol² = 標準偏差 tol): 群内行列の固有値を tol と比べていた (R にない
   "variables are collinear")、QR の階数の試験が sqrt(tol)、判別方向の打ち切りが固有値比 tol だった (R の値を返す外れ値の群で止まった・次元を落とした)。
   **TSDoc 変更** (tol)。
3. **ldaPredict**: dimen が次元数を超えるとエラー → R と同じく全次元。**TSDoc 変更** (dimen)。
4. **isoMDS**: 与えた y を中心化し、最後に列の符号を回していた → R と同じくしない (maxit 0 で y をそのまま、cmdscale の始点の向きのまま)。
5. **sammon**: niter 0 でも中心化 → 反復したときだけ。停止則が「20 回目から 1 回ごとの減少 < tol」→ R の trace のとおり「10 回ごとに 10 回前との
   減少 < tol」(`check1351-p2g-mdstrace1`)。**TSDoc 変更** (tol)。

### R の誤り・設計の違いと差異 DB の案 (仮の番号は試験の理由と同じ)
- **NEW-mv-15** (r-bug): ca の nd が [0, 1) で R は 1 次元を残し (1:nd)、補助点があると "non-conformable arrays"。rStats.js は 0 次元。
- **NEW-mv-16** (r-bug): cacoord で次元 1 つ (dim の長さ 1) の尺度つきの図は R が行列を落として "non-conformable arguments"。
- **NEW-mv-17** (r-fails): 1 行の表の summary.ca で R が "subscript out of bounds"。(1〜2 行の ca も R が止まる: 配列外の 1 件)
- **NEW-mv-18** (design): mjca は lambda "JCA" に対応しない。**NEW-mv-19** (D0401 に追記): mjca の nd < 1・端数、sammon の niter < 0・端数と
  magic が (0, 0.5] の外、isoMDS の maxit < 0・端数と p < 0 はエラー (R は値を返す。isoMDS の p = 0 は R が 3 分以上返らない)。
- **NEW-mv-20** (r-fails、D0684 の種類): sammon・isoMDS の 1e±300 で R の距離があふれる・二乗が 0 ("Infs not allowed"・"zero or negative distance")。
- **NEW-mv-21** (rounding): 完全な当てはめで R の stress は丸め (1e-14 と 0)。**NEW-mv-25** (rounding): ほぼ 1 次元の配置で R の cmdscale の 2 番目の
  固有値が 0 以下 ("invalid initial configuration")、rStats.js は正の丸め。
- **NEW-mv-22** (design): mjca は欠測のある行を除く。ca パッケージは残す (その変数の指示行が 0)。**NEW-mv-23** (r-fails): ca パッケージの mjca が
  補助変数と部分の組・1 水準の変数・1 行で内部のエラー。**NEW-mv-24** (rounding): ca パッケージは J − Q 次元を数値的に 0 のものまで返す。
- **NEW-mv-29** (r-bug): lda で宣言した水準が空、prior を全水準に与えると R は残りの prior を正規化せず (0.3, 0.2)、判別次元が 1 つ多い
  (`check1351-p2g-ldaprior1`)。rStats.js は正規化する。
- **NEW-mv-30** (ill-posed): 群内の自由度が変数の数以下 (CV は 1 つ少ない)。**NEW-mv-28** (ill-posed): 群内で定数の応答で rStats.js は
  "residuals have rank" で止まり、R は NaN の統計量。NEW-mv-6・7・14 の条件を ca・cacoord・summary.ca・lda.formula・manova・summary.manova に
  広げた (1e8 のずれ: 各次元の摂動の上限 10·eps·sv1/gap、eps は 1e-8)。
- 既存: D0690 (cmdscale の符号: R の列を回して比べる)、D0709 (R の isoMDS が最小でない所で止まる)。
- NEW-mv-13 (kmeans の番号の入れ替わり) は新しい配列では起きない (KNOWN を外した。DB の案は p2e のまま)。

### 未解明 (実験 2 回以内で決まらず)
- **UNRESOLVED-mv-1**: isoMDS が tol の判定で R より早く止まる (11 回で 3.2603、R は 20 回超で 3.2155。10 回目まで反復は一致) と、1e8 のずれで反復が分かれる。
- **UNRESOLVED-mv-2**: mjca の subsetcat (R は全体の J − Q 次元、rStats.js は部分の J − Q。修正の慣性も違う、空の水準で rStats.js が止まる)。
- **UNRESOLVED-mv-3**: mjca の adjusted の colcor が 1 を超える (1.427、R 0.908) と、補助カテゴリの座標 (Burt でも)。
- **UNRESOLVED-mv-4**: 1e8 のずれの表の補助点の座標が最大 14 % 違う (sv は 1e-6 で一致。高精度の検算はしていない: mpmath がない)。

## 2. 平滑化 (`/smoothing`) — ppr と splines の 11 関数を照合 (関数・キーの未照合 0、値 1 つ残る)

### ケース数 (種 1351001〜04、+n は配列外)
- 新 `fuzz1351-smoothing-splines`: bs 23/24/22/25 +1、ns 18/18/17/19 +1、predict.basis 8×4 +1、splineDesign 24/23/26/23 +1、interpSpline 9×4 +4、
  periodicSpline 14×4 +4、polySpline 5/6/6/5 +1、predict.spline 7/9/9/7 +6、backSpline 5/7/5/5 +1、splineKnots 5/4/4/8 +1、splineOrder 4/8/6/6 +1。
  spline オブジェクトの関数は R 自身のオブジェクト (種類ごとに interpSpline・periodicSpline・その polySpline・単調な backSpline) を入力にして、
  関数ごとに独立に比べる。
- 新 `fuzz1351-smoothing-ppr`: ppr 45/43/44/45 +1、predict.ppr 8×4 +1。**ppr で R が値を返すのは 178 件中 19 件** (nterms 省略 = R のエラーが配列の水準、
  R が止まる軸が重なる)。
- KNOWN 外の新しい種類: splines 18/3/4 → 片づけ → **1351004 で 0**。ppr 4/0/0 → **1351004 で 0**。

### 直した rStats.js の誤り (回帰の試験 `test/check1351Fixes-p2g.test.ts` の最後)
6. **interpSpline の B-spline 形 (nbSpline) の端の外の結び目**: 端で鏡映していた → R と同じく最初の 3 つを x[4] − x[1] だけ下へ、最後の 3 つを
   x[n] − x[n−3] だけ上へずらす (間隔が等しいときだけ一致していた)。**src/models/splines.ts** (平滑化の関数だが置き場所は models。時系列とは
   重ならない)。npolySpline と当てはめの関数は不変。TSDoc は変わらない (先頭のコメントを直した)。

### R の誤り・設計の違いと差異 DB の案
- **NEW-smooth-8** (r-bug、R への報告の候補): `predict(periodicSpline(...), x, deriv = -1)` で R が "segfault from C stack overflow" で落ちる
  (他の種類は "'deriv' must be between 0 and 3"。`check1351-p2g-splinederiv1`)。配列から外し、他の種類の deriv −1 を配列外で 1 件ずつ。
- **NEW-smooth-9** (design、D0997 の仲間): 定数の x で R は境界に結び目を置き警告 ("all interior knots match left boundary knot"・"'df' was too small")
  と独自の基底。rStats.js は 1 行 (1, 0, …)、ns は止まる。**NEW-smooth-11** (design): ns の内部の結び目が境界の外はエラー (TSDoc どおり)、R は基底を返す。
- **NEW-smooth-10** (design): 補間スプラインと splineDesign の欠測はエラー。R は NA の係数・行 (periodicSpline)、NA を含むオブジェクトで 0 か NA。
- **NEW-smooth-12** (D0401): predictSpline の端数の deriv はエラー (R は切り捨て)。**NEW-smooth-17** (D0401): ppr の max.terms < nterms はエラー。
  **NEW-smooth-19** (D0401): ppr のスプライン平滑で射影の異なる値が 4 未満なら rStats.js は smoothSpline のエラー、R は NA。
- **NEW-smooth-13** (r-fails、D0684 の種類・D0937): 1e±300 で R の基底・補間スプラインがあふれる ("NA/NaN/Inf in foreign function call"・
  "C stack usage … too close to the limit"・NaN)。基底は「データを尺度で割った基底と一致」を試験で確かめる。
- **NEW-smooth-16/18** (design / r-fails): pprPredict の新しい行の欠測は NaN (R は止まる)、1e±300 で R の SMART が止まる。
- D0946 (既存): ppr は構造 (R のエラー、yb・ys、各欄の長さ) が一致する場合に限って KNOWN。

### 未解明
- **UNRESOLVED-smooth-3**: 4〜5 点の 1e8 のずれ (2^-20 倍) の上の backSpline で R の最初の行が NA・最後が 0、rStats.js は有限と NaN (調べていない)。

## exempt に入れたもの
なし (R が落ちる・必ず止まる組は配列の禁止の組か配列外の 1 件に理由つき)。

## TSDoc の要る所 (P6 の訳)
caCoord (type・rows・cols)、LdaOptions.tol・LdaPredictionOptions.dimen、SammonOptions.tol (停止則)。isoMDS・sammon の y の扱い、interpSpline の結び目はコメントのみ。

## 変更したファイル
- src: `src/multivariate/{ca,lda,isoMDS,sammon}.ts`、`src/models/splines.ts` (interpSpline の nbSpline の結び目のみ)。
- 仕組み: `scripts/fuzz-coverage.mjs` (495 行: 既定の水準のない要因で値がないときの文言の JSON.stringify(undefined).slice の落ちを String(...) に。数え方は不変)。
- 要因・配列・対応: `briefs/check-1.35.1/factors/{multivariate,smoothing}.json`、`briefs/check-1.35.1/arrays/fuzz1351-multivariate-{basic,models}.json` (種の追加・
  models は軸と関数の追加)、新 `arrays/fuzz1351-{multivariate-ca,multivariate-mds,smoothing-splines,smoothing-ppr}.json`、`briefs/check-1.35.1/fn-map.json`
  (末尾に lda.formula・bs・ns・predict.basis・predict.spline・predict.ppr の 6 件)。exempt.json は書いていない。
- 実験: `experiments/fuzz1351-multivariate-{basic,models}.{R,json}` (再生成・再実行)、新 `experiments/fuzz1351-{multivariate-ca,multivariate-mds,smoothing-splines,smoothing-ppr}.{R,json}`、
  新 `experiments/check1351-p2g-{probe1,cacoord1,mdstrace1,ldaprior1,fixes1,splinederiv1}.{R,txt}`。写し `oracle/_fuzz1351-{multivariate-basic,multivariate-models,multivariate-ca,multivariate-mds,smoothing-splines,smoothing-ppr}.R`。
- 試験: `test/fuzz1351-multivariate-models.test.ts`、新 `test/fuzz1351-{multivariate-ca,multivariate-mds,smoothing-splines,smoothing-ppr}.test.ts`、新 `test/check1351Fixes-p2g.test.ts`。
- 記録: 新 `experiments/check1351-p2g-log.md`、この報告。coverage.json・todo.json は毎回 HEAD に戻した (`git diff --quiet` で確認)。
- 私のものでない: `experiments/check1351-p2e-kmeans-macqueen1.txt.tmp` (p2e の消し忘れ、未追跡、触っていない)、timeseries と `*p2f*`。

## 試験
FUZZ_FROM_EXPERIMENTS=1 で fuzz1351-multivariate-{basic,models,ca,mds}・fuzz1351-smoothing-{fns,models,splines,ppr}・check1351Fixes-p2{,c,g} (11 ファイル 60 件) が通る。
変更した関数を使う既存の試験 (ca・mjca・sammon・isoMDS・lda・manova・kmeans・cmdscale・cancor・rest133splines・rest133ppr・rest133edge・formula122・guide11・
degenerate134*・resultWarnings134*・fuzz135-realdata・unknownOptions・rExperimentCheck、25 ファイル 282 件) が通る。tsc のエラー 0。

## 網羅の数 (`fuzz-coverage.mjs --from-experiments`)
- multivariate: 関数 25 → 未照合 0、キー 70 → 1 (cmdscale の xRet、依頼の 6 関数の外)、値 16 → 0、2 個の組 541/8330、3 個の組 157/879 (cmdscale 435・cancor 64・
  cutree 32+157・lda 9・ca 1)。
- smoothing: 関数 27 → 0 (前 13)、キー 104 → 0 (前 51)、値 63 → 1 (backSpline の kind "polySpline")、2 個の組 713/16654 (前 11040)、3 個の組 117/2507。
  残りの多いもの: predictSmoothSpline 180・nknotsSmspl 165 (P2c の残り)、splineDesign 70、smoothSpline 54、loess 44、spline オブジェクトの関数 19〜32 (+3 個の組 14〜26)。

## oracle/fuzz1351.R に足すべき実験とパッケージ
- multivariate-ca (ca)、multivariate-mds (MASS)、multivariate-models と multivariate-basic は種が増えたので作り直し (stats・MASS)。
- smoothing-splines (splines)、smoothing-ppr (stats)。

## 残り
- 組の網羅: spline オブジェクトの関数は R でオブジェクトが作れない行 (y の欠測・1e±300) が記録されず組が欠ける → それらの関数の軸から na を外す (作れないので
  意味がない) か、作れない行を R の失敗として記録する。backSpline の kind "polySpline" の値。predictSmoothSpline・nknotsSmspl・smoothSpline・loess の組 (P2c の残り)。
  cmdscale の xRet と組 (多変量)。
- ppr の値を返すケースが少ない (19 件): nterms の既定 (省略) を配列の外の 1 件にし、R が止まる軸の対を禁止して流し直す。
- 未解明 UNRESOLVED-mv-1〜4・UNRESOLVED-smooth-3 は外部の読み手への質問の候補 (mjca の subset・adjusted の colcor と補助カテゴリ、isoMDS の停止則)。
- 差異 DB: 上の NEW-mv-15〜30・NEW-smooth-8〜19 の本文 (英日)、D0401 への追記 (NEW-mv-19・NEW-smooth-12・17・19)。NEW-smooth-8 (R の segfault) は R への報告の候補。
