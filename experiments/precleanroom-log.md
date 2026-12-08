# クリーンルーム前のコードの棚卸し (2026-12-08〜、セッション 64〜)

台帳は `briefs/precleanroom-audit.ja.md` (生成物、`node scripts/precleanroom-audit.mjs`)。この記録は経緯と判断を時系列で残す。

## 1. 始めた理由と前提 (2026-12-08)

- 2026-10-24〜11-09 は「R のソースは読んでよい、写さない」期間だった。11-09 に誰もソースを読まないクリーンルームへ移った
  (CONTRIBUTING)。この期間のコードを点検し直した記録はない。外から「L-BFGS-B がクリーンルームを満たすか」と聞かれて判明した
  (L-BFGS-B は作者の Fortran 版 2.1 の移植で、BSD-3。12-07 に NOTICES を直し済み)。
- ユーザーの指示: 「クリーンルーム問題の完全解決」。前提: クリーンルームは一度も破っていない。違反の調査ではなく、手続きの記録を
  完全にする。

## 2. 棚卸し

- git blame (`-w`、author-time、JST) で、期間内に書かれて今も残る行は src 162,914 行のうち 59,470 行 (221 ファイル)。
  timeseries・smoothing・plot・multivariate・meta・io・causal は 0 行 (期間の後に作った)。
- 経路は冒頭の出典の書き方と履歴で分けた:
  - ① 二者分離: ソースを読んだエージェントが散文の仕様 (`oracle/*-behaviour.md`) を書き、読まない別のエージェントが実装
    (HANDOFF のセッション 19 の記録「1.3.0 までの仕様の文書はソースを読んだエージェントが書いたもの」、CONTRIBUTING)。
  - ② 許諾の緩いコードの移植 (xsf/Cephes・Boost・SciPy の QUADPACK・L-BFGS-B・LAPACK・netlib)。
  - ③ 論文・定義から (冒頭に文献)。
  - ④ 出典の記載なし。
  - ⑤ 二者分離のない直接の記述: クラウドのセッション `session_01SEuAxZnCvKsqSE7TDvmstX` (コミットの trailer
    Claude-Session、59 コミット、10-24 02:31〜10-25 15:01 JST)。10-24 09:36 に「読んでよい」方針を書き (e972bbee)、その前後に
    特殊関数・検定・Phase 1〜7 (記述統計・行列・lm・aov・数値計算・分布) を直接書いた。同じ日の 17:24 に手元のセッションが
    「R のソースに表現が沿う」コードを仕様から書き直した (73c42286: propTest・poissonTest・mantelhaen・fisher・wilcox の区間・
    binomTest・zTest・approx/spline・uniroot・seq・pretty・hist・quantile) が、残した部分を点検した記録はない。今も 78 ファイル・
    9,130 行が残る。
- 修正の記録 (docs/review-logs 558 本) は、修正役が「R のソースは読まず、issue の説明と R の出力で確かめた」と書いている
  (issue57・issue101 など)。R のソースに触れていたのは issue を書いた外部のレビュアー側。
- glm (別のクラウドのセッション session_01NaWQv1、834e6d17) は oracle/glm-behaviour.md からの実装で、コミットの本文にも
  "Clean-room implementation from oracle/glm-behaviour.md" とある → ①。
- 期間の後の `experiments/issue579-round2.md` の "Source read" は ChatGPT が R への報告の裏取りで読んだもの。中身は R の再現の
  呼び出しだけで、ソースの写しはない。

## 3. ユーザーの決定 (2026-12-08)

- ⑤ は今のクリーンルームで書き直す (推奨どおり)。最初の提示は Phase 1〜7 (24 ファイル・約 2,950 行) だったが、作業の前の確認で
  同じセッションが前後にも直接書いていたと分かり、範囲をセッション全体に広げた (推奨どおり)。移植のファイル (quadpack・incbet・
  besselJY/IK・psigamma・igam・erf・beta) は移植元と突き合わせ、移植元にない独自の部分だけ書き直す。
- ①〜④ は機械の確認と記録で閉じる (推奨どおり)。④ は出所を確定して冒頭のコメントに書く。

## 4. 予備作業の repo (rStats.js-dev) との突き合わせ (ユーザーの指摘、2026-12-08)

- numero-uno-jpn/rStats.js-dev (手元 ~/repos/EMUYN/rStats.js-dev): 2026-10-20〜21、43 コミット、v0.1〜v0.5。計画書 §2
  「R のソースコード (`src/nmath/` など GPL の部分) をコピー・移植しない。R は『入力に対して何を返すか』を確かめるオラクルとして
  だけ使う」、`lm` のピボット規則も「R の出力を観察して再現する。R のソースは読まない」。コメントにも「R の実装は読んでいない」
  (cor.ts)、「TOMS 708 と R のコードは使わない」(性能.md)。
- rStats.js の最初のコミット (0.5.0、d210cafa) の src と予備作業の a160a69 の src を、esbuild でコメントを除いて比べた: 76 ファイル
  中 72 が同一、残る 4 つ (tukey・fisherTest・poissonMixture・mt) も JSDoc の日本語を英訳しただけ。
- 結論: 期間の前の行 (約 1.4 万行) は「読まない」決まりの下で書かれた予備作業から来ている → 対象外。計画は変えない。
  ④ の注記は、10-21 に作られた 32 ファイルを「予備作業で、R のソースを読まない決まりの下で書いた」と書き分けた。

## 5. ①〜④ の確認 (2026-12-08)

- ① 期間内の仕様書 31 本: コードの囲みは API の型 (ts) と R の出力 (plain) だけで、ループ・代入などコードらしい囲みは 0
  (`scripts/precleanroom-audit.mjs` の codeLikeFences)。仕様より実装が先のファイル (fisherTest・survival・formula・effectSize・
  rankTests・coxph・wilcoxTest) は、既存のファイルに仕様で機能を足したもの。
- ② 移植: 冒頭に移植元を書いた 13 ファイルはすべて THIRD_PARTY_NOTICES.md に項目がある。schur は dlanv2.f (LAPACK) の移植と
  EISPACK/JAMA (パブリックドメイン)。
- ③ 論文・定義から: 冒頭の文献を台帳に写した (⑤ の行を含まない 28 ファイル)。
- ④ 記載なし (⑤ の行を含まない 49 ファイル): 期間内の行のコミットを見ると、外部レビュー・Issue の修正 (極端な値・溢れ・非正規化数・
  オプションの検査)、API の文書 (TSDoc・@category)、仕様の経路の分割 (mixedMinimiser は lmer の最小化の移動) だけ。冒頭に出所の
  注記を足した (コードは変えていない)。

## 6. 書き直しの手順 (2026-12-08)

- 対象は session_01SEuAxZn のコミットが残す行を含む関数 (台帳の ⑤)。古い本体は読まない。見てよいのは、公開の型と TSDoc、
  ファイル冒頭の説明 (散文)、試験と fixture、差異の DB、R のヘルプ。読み違えて古い本体の一部 (分布の d 関数の入口の 1〜2 行) が
  grep の出力に出たことが 1 回あった (G2 の対象の kumaraswamy・invgamma・laplace・pareto の `checkOptions` と `vectorize` の
  呼び出し)。式ではなく API の配線なので、書き直しの扱いは変えない。
- 古いコードは黒箱としてだけ使う: 書き直す前に、そのグループの入力の格子 (`test/helpers/precleanroomCases.ts`) の結果を
  `scripts/precleanroom-bits.mjs` で記録し、新しいコードとの差を `scripts/precleanroom-diff.ts` で出す。差は高精度の参照値
  (mpmath、パラメータの double をそのまま) で判定する (`scripts/mpmath/precleanroom_<group>.py`)。新しい方が正確か同等なら
  新しい方を取り、判定の後に新しい結果を "settled" として記録し直す (以後の退行の検出)。
- 既存の試験が古い値をビットで固定していて、新しい値の方が参照値に近い場合は、試験の期待値を参照値 (正しく丸めた値) に直し、
  古い値と理由をコメントに残す。

## 7. G1: distSummary (2026-12-08)

- 新しい `src/distributions/summary.ts`: 閉じた式は「仮数 (double-double) と指数」に分けた数で計算する (積・商で範囲の外に
  出ない、丸めは最後の 1 回)。ほぼすべての閉じた式の値が正しく丸めた値になる。Weibull と Kumaraswamy の中心モーメントは
  s = log(y) (y ~ Exp(1)) の上で積分する。Kumaraswamy は Z = -log(1 - X^a) が率 b の指数分布になることを使い、b に
  よらず同じ滑らかな密度 e^(s - e^s) で積分する (b >= 1 は c = b^(-1/a) を中心に、b < 1 は 1 を中心に)。a が 1e-3 未満は
  生のモーメント b B(1 + r/a, b) の対数から (打ち消しがない)。a = 1 か b = 1 はベータ分布の閉じた式。
- 途中の外れ (時系列): (1) QUADPACK は epsabs 0 で epsrel < 50 eps を無効な入力として 0 を返した → epsabs を 1e-300 に。
  (2) x 変数の積分は 1e-13 しか出ない → 対数の変数。(3) b < 1 の Kumaraswamy で log1p(-exp(-x)) が x の小さい所で桁を落とした
  → x < 0.5 では s - log(b) + log(-expm1(-x)/x)。(4) 形 1e-300 の Weibull で exp の指数が 1e302 になり scExp がほぼ無限に
  回った → |x| > 1e5 は 0 か Infinity。(5) hyper の歪度の分母に N を余計に掛けていた (自分の誤り)。(6) epsrel を 1e-17 まで
  下げても積分の精度は上がらない (被積分関数の丸めが限界) → 2e-16。
- 判定 (3717 件、違う値 1377 か所、参照値のあるもの 1367): 正しく丸めた値 887、古いより悪くない 295、1 ulp 以内 89、
  積分で 30 ulp 以内か閉じた式で 4 ulp 以内 85 (歪度・尖度の 0 に近い値で ulp の数が膨らむもの。絶対誤差は 1e-15 以下)、
  その他 5: nbinom の mu = -1 (無効な引数なので NaN が正しい。古いのは 0) と kumar(a = 1e-300, b = 1e-300) の歪度・尖度
  (新しいのは NaN、古いのは桁の合わない値)。大きく違うもの (相対 1e-14 超) の一覧は `experiments/precleanroom-g1-differences.txt`。
  古い方が誤っていた例: pareto(a = 1e300) の sd 0 (正しくは 3e-301)、hyper(1, 1e300, k) の歪度 NaN、beta(1e-300, 1e300) の
  歪度・尖度 NaN、kumar(1, 1e-300) の分散 5.6e-28 (正しくは 5e-301)、kumar(0.3, 1e300) の歪度が 8000 ulp。
- 既存の試験: distSummary を使う 29 ファイル・469 件。古い値をビットで固定していた 17 か所を参照値 (mpmath 300〜400 桁) に
  直した: issue235・236・237・238・240・241・242・244・245・249・376・385・386・review46。どれも新しい値が正しく丸めた値
  (または積分で参照値の 1e-15 以内) で、古い値は 1 ulp から 4e-14 ずれていた。issue242 の「0.2 と 2e-201 の三角分布の歪度が
  ビットで等しい」は、入力の double が同じ比でないので真の値が 17 桁目で違う → 相対 4e-16 以内に。review46 の
  nbinom(3, 1e-17) の最頻値は floor(2 (1 - p)/p) = 199999999999999983 を丸めた 1.9999999999999997e17 (古いのは 2e17)。

## 8. G2: 標準の R の外の分布と乱数 (2026-12-08〜)

- 古い結果 10392 件 (ef7567c3): d (と log)、p (4 通りの裾)、q (4 通り) を、固定の点と台の内側の割合の点で。乱数は種 1・42・2026
  で 0・1・5 個と、その後の runif(1) (乱数列の消費)。
- 全体の試験 (G1 の後、66f80ceb、別の作業ツリー): 11187 件 緑、1 件 赤 = thresholds の「行に印がある」(④ の注記で行が
  ずれた) → 表の行番号を直した (cb919698)。
- 一つのグループを関数ごとに進めるので、書き直した関数の場合は比較の試験で外し (`inProgress`)、参照値で判定する。
- **dkumar・pkumar・qkumar** (f1a8ccac): 素直な式の最初の版は数十〜数百 ulp ずれた (外れの記録):
  (1) x^(a-1) の a - 1 の丸めが |log x| 倍される (x = 5e-324 で 233 ulp) → 正確な指数 a と b だけを使う (log y - log x)。
  (2) pkumar の a log x の丸め (x が小さいと 100 ulp) → double-double の log。(3) qkumar の log(1 - e^p) を log(-expm1(p))
  で作り、p = -23 で 1e9 ulp → log1mexp の二つの形。(4) 1/a の丸め → log(y)/a を double-double で。(5) ddLog1p が
  y = -1 + 小さな低い部分を -1 と見て -Infinity → 倍精度二重として比べる。(6) 小さな U の級数を U^2/6 で打ち切り、
  |U| = 1e-4 で 1e-14 ずれた → 級数は |U| < 1e-12 だけ。(7) a = 1e-300 で ly = a log x が非正規化数になり桁を失う →
  log(-ly) = log a + log(-log x)。最後に、参照値のある 1081 か所の違いのうち 1071 が正しく丸めた値、9 が 1 ulp 以内か古いより
  悪くない、1 が 4 ulp 以内。Kumaraswamy の既存の試験 872 件 緑。G1 の kumar の中央値 37 か所が 1 ulp 以内で変わった
  (新しい qkumar から) → G1 を記録し直した (5b1e272e)。
- **dinvgamma・pinvgamma・qinvgamma** (ed45335a): z = beta / x のガンマ分布で。外れ: (1) exp(log f) の密度は |log f| 倍の誤差
  (1000 ulp) → 密度はガンマの密度との積、log は倍精度二重。(2) z が非正規化数以下で NaN や 0 → z を位取りの数に、小さな z の
  近似 (P[Z < z] = z^alpha / Gamma(alpha + 1))。(3) z の低い部分の補正を log1p で入れ、補正が 1 を超えて NaN → 対数で足す。
  (4) alpha = 1e300 で z の低い部分が密度を桁で変える → log1p(dz/z) を正確に、(alpha - z) r - alpha (r - log1p r) の形で。
  (5) 密度の log が数百の項の差になる所 (既存の試験 extremeParameters、2e-15) → Loader の形 (stirlerr と bd0 を倍精度二重)。
  alpha < 1 は Stirling の形が log alpha の大きさの項を引くので lgamma1p で。(6) alpha > 1e15 の裾 (既存の試験 check1351 の
  P3a): z の低い部分が裾を何十標準偏差も動かす → Temme の一様漸近展開 (Phi(-t) + phi(t) C0 / sqrt(alpha)) で、t^2/2 を
  倍精度二重、Mills の比を連分数で。(7) z が alpha よりずっと小さいと v が -1 に丸まり log1p(v) が -Infinity → 商の log、
  商が範囲の外なら log の差。最後に参照値のある 426 か所のうち 374 が正しく丸めた値、44 が 1 ulp 以内か古いより悪くない、
  1 が 4 ulp 以内。mpmath が計算できない 7 か所 (alpha = 1e300 の裾の log) は古いのが -Infinity、新しいのが有限の値で、
  alpha (log alpha - 1 - log z) と手で合う。既存の試験 875 件 緑。
- **dlaplace・plaplace・qlaplace** (このコミット): TSDoc の例を自分で書き直してしまった (古い TSDoc を見ずに書いたため)。
  日本語の API (docs/ja/api) は TSDoc の文で引くので、元の文に戻した。以後、書き直したファイルの TSDoc は古い版と機械で比べる
  (`/** */` の塊だけを抜き出して diff、kumaraswamy・invgamma・summary も一致を確認)。外れ: sigma = Inf の分位点で
  L = log 2 + log(1/2) が厳密に 0 にならず -Inf → 下側の確率そのもので比べる。issue110 の参照は e^-|z| を double に丸めてから
  割っていた (2 回の丸め) → 倍精度二重の e^-|z| で。参照値のある 964 か所のうち 959 が正しく丸めた値、5 が 1 ulp 以内。
  残りは log 1 の -0 と +0 (新しいのは +0)。既存の試験 1061 件 緑。
- **手続きの事故 (2026-12-08、triangular)**: 元の TSDoc を抜き出すために書いた正規表現 (`/(\/\*\*[\s\S]*?\*\/)\s*\n(export ...)/`)
  が、注釈の終わりを越えて次の export までを一つの塊として拾い、`src/distributions/triangular.ts` の古い本体 (dtriang1・
  tails・logFar・ptriang1・qtriang1、1.35.1 の修正を含む) が出力に出て、私が読んだ。書き直しの決まり (古い本体を読まない)
  に反する。抜き出しは塊の中に "*/" を含まない形に直した。triangular をどう書き直すかはユーザーに相談する (下)。
- **dpareto・ppareto・qpareto**: 外れ: x / b が溢れる所 (1.7e308 / 0.147) で r が Infinity → 比が溢れたら log x - log b。
  a が非正規化数の大きさで -a log r が非正規化数になり下側の裾の log が桁を失う → log a + log log r。参照値のある 1292 か所の
  うち 1286 が正しく丸めた値、6 が 1 ulp 以内。既存の試験 923 件 緑。TSDoc は古い版と一致 (機械で確認)。
- **triangular は独立のエージェントに依頼** (ユーザーの決定、上の事故のため): 依頼文 `briefs/precleanroom-triangular.md`
  (公開の型・元の TSDoc・式・境目の決まり・精度・試験)。別の作業ツリー (古い triangular.ts を消したもの) で書かせ、古い本体と
  R・GPL のソースを開かないことを依頼文で縛る。判定と統合は私がする。
- **darcsine・parcsine・qarcsine**: 外れ: 小さな確率の補数の log を log(1 - exp(log p)) で作り 340 eps を失う → log1p(-p)。
  分位点の log p を double で作り小さな p で桁を失う → 倍精度二重。a = -1e308, b = 1e308 の中央付近で a + w sin^2 が打ち消し
  (古いのも 279 ulp、中央値が -2e292) → 確率が [1/4, 3/4] では中点から (w/2) sin(pi (P - 1/2))。参照値のある 688 か所の
  うち 537 が正しく丸めた値、151 が 1 ulp 以内か古いより悪くない。review24 の固定値 (素直な式の 0.7351051938957228) を
  正しく丸めた 0.7351051938957227 に。既存の試験 658 件 緑。
- **dtriang・ptriang・qtriang** (独立のエージェント): 依頼文どおり、古い本体と R・GPL のソースを開いていないと報告。長さを
  位取りの倍精度二重の数で厳密に、各裾は自分の側から、他方は非負の項の和、分位点は小さい方の確率から端か最頻値を基準に。
  エージェント自身の確かめ: 無作為の 3000 件を mpmath 400 ビットと比べ、すべて正しく丸めた値。私の判定: 参照値のある
  2830 か所のうち 2828 が正しく丸めた値、2 が 1 ulp 以内。端の log 密度 12 か所も手で新しい方が近い。既存の試験 1013 件 緑。
  **未決 (ユーザーに相談)**: ptriang の TSDoc の例 `ptriang(2, { a: 0, b: 4, c: 1 }); // 0.6666666666666667` は素直な
  1 - 1/3 の値で、新しい値は正しく丸めた 2/3 = 0.6666666666666666。TSDoc を変えると日本語の API の訳 (docs/ja/api) が古くなる。
- **乱数 (rinvgamma・rkumar・rpareto・rtriang・rlaplace・rarcsine)**: 引き方は冒頭の散文と、古い実装の出力 (黒箱) との実験で
  決めた (rlaplace は「指数のあと一様、1/2 未満で負」が 15/15、rinvgamma は 1 / rgamma1(alpha, 1/beta) が 15/15、rtriang は
  二つの一様の最小・最大の混ぜ方の 4 通りがどれもビットでは古いのと合わず、差は 8e-15 以下)。rtriang は混ぜ方を倍精度二重で
  1 回の丸めに。NaN の決まり (引かずに NaN と、R と同じだけ引いてから NaN) は古い出力と既存の試験 (issue 92・428) から。
  乱数列は全件で古いのと同じ (引いた後の runif が一致)。値の違いは書き直した分位点と rtriang の丸めだけ (相対 3.3e-14 以下)。
  既存の試験 103 件 緑 (R の乱数との照合を含む)。G2 を確定として記録し直した (990341c6)。

## 9. G3: 記述統計 (2026-12-08、独立の実装者)

- 古い結果 16355 件 (db90f691): sum・prod・mean (trim)・weightedMean・variance・sd・median・range・cum*・diff・skewness・
  kurtosis・geometricMean・modes・meanAD・cv・scale・tabulate・table・unique・cut・findInterval・cov・cor・pretty・hist・ecdf・
  quantile (9 型)・IQR・fivenum・mad・rank を、37 本の設計したベクトル (空・長さ 1・-0・NaN・±Inf・溢れ・非正規化数・打ち消し・
  同順位・長いもの) と選択肢の格子で。v28 の Scott・FD の hist は (外れ値で数百万の区間になるので) 外した。
- 読み方: 書き直す前に、マスクした表示 (precleanroom-mask.mjs) と古い結果 (黒箱) だけ。誤りの文言も古い結果から取った。
  複数行の返り値の型 (modes・scale・table) は、tsc で一時に出した宣言ファイル (.d.ts、本体なし) の該当の宣言だけを見た。
- **事故 (小)**: pretty の黒箱の探り (下) で、古い pretty が投げた RangeError のスタックトレースに古い hist.ts の 1 行
  (`throw new RangeError("invalid 'min.n' argument");`、72 行目) が出た。文言は黒箱の結果で既に分かっていたもので、式ではない。
  以後の探りは try/catch でメッセージだけを出した。
- basic: 総和と積は倍精度二重 (積は指数を別に、丸めは最後の 1 回を BigInt で厳密に)。違い 30 か所はすべて weightedMean で、
  新しい値はどれも正しく丸めた値 (厳密な有理数の参照値、precleanroom_g3.py)。古い値は相対 4.8e-15 まで外れていた
  (例: weightedMean([0.1, 0.2, 0.3], [1, 1, 1]) は古い 0.19999999999999998、正しくは 0.2)。外れ: (1) mean の trim の検査を
  先にして、空 (naRm の後) の NaN が誤りになった → 古い順 (空なら NaN、次に trim) に。(2) 0 の加重平均の符号 → 0 / sum(w)。
- moments: 中心の和を倍精度二重で、歪度・尖度の比も倍精度二重で 1 回の丸め。違い 109 か所 (skewness 47・kurtosis 47・
  geometricMean 15) は mpmath (120 桁、厳密な有理の積率から) で、正しく丸めた値 101・古いより悪くない 8。外れ: (1) 最初の
  double の版は古いより 1 ulp 悪い所が 78 → 倍精度二重に。(2) 非正規化数のデータで cv の平均が桁を失った → 2 の冪で位取り
  してから。(3) meanAD と scale で x - 中心が溢れた → 半分の座標で (古いのと同じ値)。
- table・cov・quantile・rank: 古いのとビットで同じ。quantile は R の位置の作り方 (1 + (n - 1) p の整数部と端数) と
  (1 - h) a + h b の形でないとビットが合わなかった (最初の a + h (b - a) は 600 か所違った)。型 4〜9 の端数の切り捨ては
  相対の 4 eps (絶対では 37 個の型 8 で 1 か所外れた)。等しい隣は低い方 (-0 と 0 の符号)。findInterval の allInside と
  rightmostClosed の順、空の vec は黒箱から。
- hist・pretty・ecdf: 古いのとビットで同じ。pretty の単位の選び方 (2 は 2b - c < h (c - b)、5 は 5b - c < f (c - 2b)、
  10 は 10b - c < h (c - 5b)) と、小さな幅の判定 (幅 < 3 |x|max (1 + w) max(1, n) eps、w は h5 >= 1.5h + 0.5 なら 1/(1 + h)、
  でなければ 1.5/(1 + h5))、定数の時の 9 + m/10、min.n の足し方、0 から 1e-14 区間以内の点を 0 にすること、細胞の下限
  2^-1042 は、?pretty の説明を式にしたものを古い pretty (黒箱) の設計した入力 (c の格子、偏りの値を変えて、境目を二分) で
  確かめて決めた。hist の includeLowest は与えた区切りにだけ効く (データから作った区切りは常に端を閉じる) のも黒箱から。
  外れ: (1) 範囲が溢れる時の単位が Infinity になり無限ループ → 細胞を最大の double で止める。(2) 非正規化数の範囲で
  単位 0 の無限ループ → 下限。(3) 空のデータの Scott・FD は空の結果 (誤りではない)。
- 判定: 違い 139 か所 (weightedMean 30・skewness 47・kurtosis 47・geometricMean 15)、参照値で正しく丸めた値 131・古いより
  悪くない 8。それ以外の関数は古いのとビットで同じ。
- 全体の試験 (書き直しの後、この作業ツリーで): 11228 件のうち 19 件 赤 → 直した (時系列): (1) cov の kendall・spearman と
  pairwise は R の誤り "cannot handle 'pairwise.complete.obs'" (格子が method と use の組を一部しか持っていなかった)。
  (2) tabulate の nbins は先に 0 の方へ切り捨て (-0.5 は 0)。(3) table の useNA の検査 (issue18)。(4) hist の区切りの数の
  検査は有限の検査より先 (issue229)。(5) quantile の probs は 100 eps 以内なら端に (issue257)。(6) 二分探索の中点を
  `>> 1` で書いた (issue332・333・340 が原文を検査) → Math.floor。(7) scale の不揃いな行の TypeError (issue38)。
  (8) pretty の min.n の足し方: データの端が 0 ちょうどなら 0 の先へは足さない ([0, 3] の 8 区間は 0..4、[-3, 0] は -4..0、
  [0.5, 3] は -0.5..3.5、[1, 10] の 3 区間は -5..10。古い pretty を黒箱に設計した入力で確かめた)。n = -0.2 は切り捨てて 0。
  (9) hist の区間の数は 1e6 まで (古いのと同じ、警告なし)。(10) quantile の型 1〜3 の端数の判定は絶対の 4 eps
  (classIntervals の fuzz で R と 1 か所違った。型 4〜9 は相対のまま)。(11) geometricMean は R の exp(mean(log x)) より
  正確 (c(1e300, 1e300) で 1e300、R は 9.999999999999763e+299、相対 2.4e-14) → descriptive.test.ts の既知の違いに足した
  (差異の DB への登録はまだ)。(12) fuzzCoverage: cut と hist の枝の組を手で保つ (groupsEdited)。
- G3 を確定として記録し直した。
- 確定の後の全体の試験: 11228 件 緑 (34 件は他の環境向けの skip)。

## 10. G4: 線形代数 (ops・lu) (2026-12-08、独立の実装者)

- 古い結果 6983 件 (7c3cb56f): matMul・add・subtract・multiply・divide・kronecker・cbind・rbind を 25 個の被演算子 (スカラー・
  空・長さ 1〜6・NaN と ±Inf・溢れと打ち消し・非正規化数に近い値・1 x 1・行と列・不揃いな行・2 x 0) の全部の組で、t・diag
  (nrow・ncol)、outer (5 つの演算と関数)、matrix (データの長さと次元と byrow)、seq (from・to・by・lengthOut の格子)、lu
  (正方・長方・特異・0・小さな軸・Hilbert)、prcomp (中心・尺度・rank・tol)。警告は setWarningHandler で結果と一緒に記録した。
- lu は LAPACK の dgetf2 (netlib、許諾の緩い) の列ごとの消去 (最初の最大の軸、1/軸 の掛け算、SFMIN より小さければ割り算、
  階数 1 の更新) で、古いのとビットで同じ。prcomp も同じ (svdScaled で特異値の溢れを避け、中心化で溢れる時は 2^k で割って
  から: review49)。
- ops は誤りの順と文言を古い結果 (黒箱) から合わせた: matMul は形を最初の行から決め、形が合ってから不揃いな行の誤り (x が
  行列の時は先に x)。要素ごとの演算は行の数 → x の不揃い → y の不揃い → 列の数。空のベクトルと行列は NaN の行列。cbind・rbind
  は不揃いの検査が先、警告 "number of rows of result is not a multiple of vector length (arg k)" は最初の 1 つだけ、行列が
  0 行 (0 列) の時は警告なし、空のベクトルだけの時は警告。diag は単一の数で恒等行列 (NaN か負は "invalid 'nrow' value (< 0)")、
  空のベクトルに正の nrow は "'x' must have positive length"。kronecker は行ごと (不揃いな行もそのまま)。2 x 0 の行列と
  ベクトルの積は 0 の列。seq の誤りの順 (from を省いた to の有限性が最初、del = 0 かつ to = 0 は by を見る前に [to])。
- 古いのと違うまま残したもの (174 か所、どれも R の挙動に合わせた方): (1) cbind・rbind の行列の次元の誤りの引数番号
  "(see arg 3)" → R と同じ "(see arg 2)" (146 か所。古いのは 1 つずれていた)。(2) outer の "^" で 1^Inf と 1^NaN を 1 に
  (R の ^ の決まり。古いのは NaN、4 か所)。(3) seq の 2^31 を超える長さは R と同じ "'by' argument is much too small"
  (古いのは JavaScript の "Invalid array length"、24 か所)。
- 試験の後で直したもの (時系列): seq の by = ±Infinity (issue274: 向きが逆なら誤り、そうでなければ [from])、差が溢れる
  from・to の by (issue70: 半分の座標で、2 倍して戻す)、lengthOut の (-1, 0) は 0 (issue98)、from・to・by と lengthOut 0 は
  空 (fuzz1351-linalg-fns)、prcomp の 0 行・0 列は "a dimension is zero" (whiteTest の q = 0、R も誤り。古いのは TypeError)。
- 道具: `scripts/precleanroom-mask.mjs` に `--no-regex` を足した (interp.ts の割り算を正規表現と読んで、linearAt から
  ファイルの終わりまでを一つの宣言として隠していた。数だけを出す深さの表で原因を確かめた。本体は見ていない)。
- 全体の試験 (確定の前): 11231 件のうち赤は precleanroomBits の G4 の 2 件だけ (上の 174 か所)。G4 を確定として記録し直した。

## 9b. G3 の直し: quantile と hist の FD (2026-12-08、R との照合の後)

- 調整役が R 4.6.2 (Docker、黒箱) で設計した入力を照合し (memcheck/probe.R)、新しい quantile と hist(breaks = "FD") が R から
  外れ、古いコードは合っていた。ユーザーの決定: 思い出した 5 つの所 (pretty の単位・小さな幅・min.n、quantile の位置、cut、
  nclass.FD、uniroot の extendInt) は「R のヘルプの文と R の出力の観察から導ける規則だけ残す」。pretty (60 の閾値と 7259 の
  出力)・cut (108)・uniroot の拡張 (72) は R と一致で残し、quantile と nclass.FD を ?quantile・?nclass.FD と R の出力だけで直した。
- nclass.FD (?nclass.FD: IQR(signif(x, 5))、0 なら 1/8 ... 1/512 の対称な分位点、それでも 0 なら Scott): 30 の設計のうち 19 が
  R と違った (例: 5 が 199 個と 5.3 で R は 31 区切り、新は 16。n = 1100 で R 61、新 2)。直し: (1) 全部 0 の時は 1 区間ではなく
  Scott。(2) 外側の分位点の差を IQR の確率の幅に直す (差 x 0.5 / (1 - 2 al))。(2) はヘルプにない係数で、R の出力から決めた
  (0.5 なしでは区間の数が半分。ほかの係数 (正規分布の分位点の比など) は区切りの数が合わなかった)。30/30 が R と同じ。
- quantile (?quantile: j = floor(np + m)、g = np + m - j、fuzz = 4 eps で j を守る、型ごとの m と gamma): R と 40 か所ほど
  違った (型 2・4・8)。直し: (1) j の fuzz は np に比例 (相対 4 eps。R は p = 29/101 の np = 28.999999999999996 を 29 とする。
  絶対の 4 eps では 28)。(2) |g| < 4 eps は 0 (絶対。np = 6.000000000000001 の g = 8.9e-16 は R では 0 でない)、負の g も 0。
  (3) 連続の型の np + m は Hyndman と Fan の a + p (n + 1 - a - b) の形 (m = (p + 1)/3 などの形では 1 ulp ずれた)。
  (4) 等しい隣は上の方を返す (-0 と 0 の符号が R に近い: R と違う所が 33 から 16 に。古いコードは 27)。1080 の照合で、違うのは
  符号だけの 0 が 16 (並べ替えで -0 と 0 の順が R と違う)。格子では古い結果とビットで同じ (v12 の -0/0 の 66 か所を除く)。
- 試験に足した入力 (precleanroomCases の G3): quantileR (n = 1..12, 17, 30, 101、k/n と k/101、9 型) と histFD (照合と同じ
  形の 30 の設計)。G3 を確定として記録し直した (16520 件)。
- 手続きの事故 (未遂): 比較の命令に誤って `git show <書き直し前のコミット>:src/descriptive/quantile.ts` を含め、権限の分類器
  に止められた (出力はなく、古い本体は見ていない)。
- 全体の試験: 11234 件のうち 5 件が赤 (glmnet-cv・clm・tobit・smoothing・tdroc の重い照合)、単独で流し直して 50 件すべて緑 (同時に動いていた別の処理による時間切れ)。


## 11. 5 つの「前から知っていた」決まりの確かめ (2026-12-08、私が R と照合)

- 1 体目の実装者が、R の内部の決まりのうち 5 つ (pretty の単位の選び方、quantile の位置の式、cut の区切り、nclass.FD、
  uniroot の extendInt) を作業の前から知っていたと申告した。ユーザーの決定: 「ヘルプの文章と R の観測だけで導けるかを
  確かめ、導けない所だけ相談する」。
- ヘルプ (Docker の R 4.6.2 の `tools::Rd2txt`): ?pretty は単位の選び方を "........." で省き、式は書いていない。?quantile は
  9 型の式、?cut は 0.1% の広げ方、?nclass.FD は極端な分位点から Scott へ移る順、?uniroot は区間の広げ方の向きだけを書く。
- R の観測 (設計した入力、`~/.claude/jobs/e76da9c2/tmp/memcheck/probe.R`。新しいコードとの照合は compare.mts):
  - pretty: high.u.bias・u5.bias を 20 通りに変えて単位の境目 60 個を二分した。どれも式 (k + j h)/(1 + h) から相対
    2.5e-16 以内で、式は観測だけで決まる。出力 7259 件が R と同じ。
  - cut 108/108 件、uniroot の extendInt 72/72 件 (f を呼ぶ点の列と init.it) が R と同じ。
  - quantile と hist の FD は、書き直した版が R から外れていた。古いコードは一致していた (FD は設計 30 件のうち 19 件、
    quantile は約 40 か所)。古いコードとの比較のケースにこの形が無かったため、見落としていた。→ 9b で R の観測を仕様に直した。
    直した後、FD 30/30、quantile 1072/1080 (残り 8 件は 0 の符号だけ) が R と同じ。
- 教訓: 古いコードとのビット比較だけでなく、R そのものとも設計した入力で照合する。

## 12. G5〜G9: 記録で閉じる (2026-12-08、ユーザーの決定)

- ユーザー: 「本当に必要な部分だけ書き直す方針にしたい。そもそも、もともとクリーンルームは破っていない」。token の節約も
  理由。2 体目の実装者は G5 の途中で止めた (コミットなし)。
- 線引き (ユーザーの決定): 書き直すのは、R が GPL のコードで独自に実装していて、書き方が一通りに決まらないものだけ。
  残りのファイルを、伏せた表示の冒頭のコメント (本体は見ない) で読んだ。どれも出典 (論文、教科書の式、パブリックドメインや
  BSD の移植元) を挙げ、「移植したコードはない」と書いている。R に合わせた所 (乱数の種の作り方など) も、「R のヘルプと
  観測した出力で確かめた」とある。→ G5〜G9 は書き直さず、①〜④ と同じく出典の記録で閉じる (ユーザーの決定、推奨どおり)。
- G5 の書き直し (1 体目、未コミット: numerics の deriv・integrate・interp・ode と special/extra、mpmath のスクリプト 2 つ) は
  捨てて HEAD に戻した (ユーザーの決定)。その時点で既存の試験 37 ファイルが赤だった。写しは `$TMPDIR/pcr/g5wip2` に置いた。
  G5 のケースと古い結果のコミット (201ea559・e32e0331) は、回帰の見張りとして残す。
- 移植のファイル (quadpack・incbet・besselJY・besselIK・psigamma・igam・erf・beta) は、移植元 (SciPy・xsf・Boost・Cephes)
  と THIRD_PARTY_NOTICES.md の項目がある (台帳の②)。独自の部分の書き直しも、同じ理由で行わない。
- 残るファイルとその出典 (`node scripts/precleanroom-audit.mjs --check` の行数。出典は冒頭のコメントから機械で抜き出した。
  G1〜G4 で書き直したファイルは除く。entries と index は再輸出だけ):

| ファイル | セッションの行 | 冒頭に書かれた出典 |
|---|---:|---|
| distributions/beta.ts | 19 | The density uses the relation to the binomial probability (Loader 2000) (dbetaCore). The distribution function uses the incomplete beta function (src/special/incbet.ts), and quantiles use Newton's method in u = log x (src/internal/invert.ts). Upper-tail quant |
| distributions/multinomial.ts | 57 | + p_K), each from Loader's dbinomRawDD with q_k and 1 - q_k = (p_(k+1) + ... + p_K) / (p_k + ... + p_K) formed separately. The sums of the weights are kept in double-double: q_k is raised to the power x_k, so a rounded sum would give an error of x_k ε (1e-9 a |
| distributions/nbeta.ts | 26 | The noncentral F is computed from the fact that X = m F / (n + m F) follows the noncentral beta (m/2, n/2, λ). Its density is f_F(q) = Σ_j w_j e_j (a + j) / q (dx/dq and x (1 - x) cancel). x and 1 - x are formed as a double-double pair (rounding is amplified |
| distributions/nchisq.ts | 20 | The density components can be written dpois(a + j; y) (a + j) / y. Quantiles use Newton's method starting from Patnaik's (1949) approximation (c χ²_ν, c = (k + 2λ)/(k + λ), ν = (k + λ)^2/(k + 2λ)). With a huge λ the mixture is slow and inaccurate far from the |
| entries/descriptive.ts | 13 | Descriptive statistics (rStats.js/descriptive): R's summaries of vectors and matrices, with naRm for missing values |
| entries/distributions.ts | 50 | Probability distributions and random numbers (rStats.js/distributions): d/p/q/r functions with R's names |
| entries/linalg.ts | 15 | Linear algebra (rStats.js/linalg): matrices are arrays of rows |
| entries/numerics.ts | 10 | Numerical methods (rStats.js/numerics): integration, optimisation, root finding, interpolation, ODEs and numerical derivatives |
| entries/special.ts | 12 | Special functions (rStats.js/special): gamma, beta and Bessel functions, erf, ... |
| entries/tests.ts | 31 | Hypothesis tests and models (rStats.js/tests): R's htest results as plain objects |
| htest/ansariTest.ts | 200 | Written for rStats.js from the published test (Ansari and Bradley, Ann. Math. Stat. 31, 1960; no ported code). Scores min(r, N + 1 - r) of the pooled ranks r (average ranks for ties); the statistic is the sum over the first sample. Small samples without ties |
| htest/aov.ts | 128 | Written for rStats.js from the textbook formulas. The sums of squares of the one-way table and of TukeyHSD are accumulated in double-double: between groups sum n_i (m_i - m)^2, within groups sum (x - m_i)^2, so a within sum that is exactly 0 stays 0 (F = Inf; |
| htest/binomTest.ts | 102 | Written for rStats.js from the textbook construction and R's documented behaviour. The two-sided p-value adds the probabilities of all outcomes no more likely than the observed one, with a relative slack of 1e-7 on that comparison so that outcomes of equal pr |
| htest/chisqTest.ts | 149 | int with prob) and counts them n at a time; contingency tables are drawn with Patefield's algorithm (src/random/r2dtable.ts). The statistic is then the uncorrected one, and the parameter is NaN (R's NA). Tables with a zero margin are not simulated (ordinary te |
| htest/cor.ts | 2 | Sources and basis: - Pearson's t statistic, the Fisher z interval and Kendall's tie-corrected variance use the same formulas as scipy.stats pearsonr (scipy/stats/_stats_py.py) and kendalltau (scipy/stats/_mstats_basic.py; SciPy commit a087e61, BSD-3-Clause, s |
| htest/core/ansari.ts | 172 | Written for rStats.js from the definition (Ansari and Bradley, Annals of Mathematical Statistics 31, 1960; no ported code). The N = m + n pooled observations get the scores a_i = min(i, N + 1 - i) by rank, and the statistic is the sum of the scores of the fir |
| htest/core/kolmogorov.ts | 205 | Written for rStats.js from the published methods (no ported code): - Exact distribution: Marsaglia, Tsang and Wang, "Evaluating Kolmogorov's distribution", Journal of Statistical Software 8(18), 2003. P(D_n < d) = n! / n^n (H^n)_(k,k) with k = floor(n d) + 1 |
| htest/core/mantelhaen.ts | 58 | Written for rStats.js from the textbook construction and R's behaviour. With all margins fixed, the (1, 1) cell of stratum k follows Fisher's noncentral hypergeometric distribution with noncentrality psi, the common odds ratio (Mantel and Haenszel, JNCI 22, 1 |
| htest/core/shapiro.ts | 140 | Written for rStats.js from the published approximations (no ported code): Royston, "Approximating the Shapiro-Wilk W-test for non-normality", Statistics and Computing 2, 1992, and Royston, "Remark AS R94: A remark on Algorithm AS 181: The W-test for normality |
| htest/core/simulate.ts | 16 | Shared pieces of the Monte Carlo p-values of chisqTest and fisherTest. |
| htest/core/smirnov.ts | 78 | Written for rStats.js from the published method (no ported code). Under the null hypothesis every arrangement of the m + n pooled observations is equally likely, i.e. every lattice path from (0, 0) to (m, n) (i steps for x, j steps for y). The statistic is th |
| htest/fisherTest.ts | 49 | 2x2 tables, written for rStats.js from the textbook construction and R's documented behaviour: with the margins fixed, the (1, 1) cell follows Fisher's noncentral hypergeometric distribution, the central hypergeometric density tilted by psi^x (noncentrality p |
| htest/groups.ts | 36 | ts); the group's label is the smallest of them, written as R writes it ("1e+15", "0.333333333333333"). When the labels mix numbers and strings, all are text, as R coerces such a vector to character (2 and "2" are one group); levels are then ordered by code poi |
| htest/ksTest.ts | 115 | Written for rStats.js (no ported code); the distributions are in src/htest/core (kolmogorov.ts, smirnov.ts). One sample: D+ = max(i/n - F(x_(i))), D- = max(F(x_(i)) - (i - 1)/n); exact p-values (by default for n < 100 without ties) from Marsaglia, Tsang and W |
| htest/mantelhaenTest.ts | 171 | Written for rStats.js from the published methods and R's behaviour: - 2 x 2 x K: the Mantel-Haenszel statistic (/sum a - sum E(a)/ - c)^2 / sum Var(a) with E(a) = r1 c1 / t and Var(a) = r1 r2 c1 c2 / (t^2 (t - 1)) per stratum (Mantel and Haenszel, JNCI 22, 19 |
| htest/mcnemarTest.ts | 86 | Written for rStats.js from the textbook construction (McNemar, Psychometrika 12, 1947; no ported code): sum over i < j of (n_ij - n_ji)^2 / (n_ij + n_ji), chi-squared with r (r - 1) / 2 degrees of freedom. For a 2 x 2 table the continuity correction replaces |
| htest/onewayTest.ts | 102 | Written for rStats.js from the published formulas (no ported code). oneway.test: with equal variances the classical F = (sum n_i (m_i - m)^2 / (k - 1)) / (sum (n_i - 1) s_i^2 / (N - k)); otherwise Welch's (Biometrika 38, 1951) weighted statistic with w_i = n_ |
| htest/pairwise.ts | 164 | Written for rStats.js (no ported code). Every pair of groups (i, j), i after j in the order of the sorted labels, is compared, and the p-values of the lower triangle are adjusted together with pAdjust. The pooled-SD t tests use the standard deviation pooled o |
| htest/poissonTest.ts | 109 | Written for rStats.js from the textbook construction and R's documented behaviour. One sample: the two-sided p-value adds the probabilities of all counts no more likely than the observed one (relative slack 1e-7, as in binomTest), the tail on the far side of |
| htest/propTest.ts | 86 | Written for rStats.js from the textbook construction and R's documented behaviour (groups with a missing count are dropped; a given p has one value per group before dropping). The statistic is Pearson's chi-squared on the k x 2 table of successes and failures |
| htest/rankTests.ts | 216 | Written for rStats.js from the published statistics (no ported code), with ties handled by average ranks: - Kruskal and Wallis (JASA 47, 1952): H = (12 / (N (N + 1)) sum R_i^2 / n_i - 3 (N + 1)) / (1 - sum (t^3 - t) / (N^3 - N)), chi-squared with k - 1 degree |
| htest/types.ts | 7 | Test results (plain objects corresponding to R's htest). R's named values (statistic, parameter, estimate, null.value) are split into separate number and name fields. Only an estimate with two values |
| htest/varTest.ts | 118 | Written for rStats.js from the textbook formulas (no ported code). var.test: F = (s_x^2 / s_y^2) / ratio with (n_x - 1, n_y - 1) degrees of freedom, and the interval for the ratio from F quantiles. Both tails of the p-value are computed directly (not as 1 - P |
| index.ts | 9 | rStats.js: R's numerical core in TypeScript. Each area is also available on its own as a subpath export (rStats.js/distributions, /tests, /linalg, /descriptive, /numerics, /special; see src/entries/). |
| internal/seq.ts | 3 |  |
| models/lm.ts | 130 | Written for rStats.js (no ported code). The fit is the QR decomposition of the model matrix (a column of ones first unless `intercept` is false, rows scaled by sqrt(weights)) with R's LINPACK pivoting (src/linalg/qr.ts, tolerance 1e-7): columns that are linea |
| numerics/deriv.ts | 149 | Written for rStats.js from the textbook methods (no ported code); the defaults and the choice of steps follow numDeriv's documentation so the results agree with it. Richardson: central differences with steps h, h/2, ..., h/2^(r-1), h = d /x_i/ (eps where /x_i |
| numerics/integrate.ts | 170 | Written for rStats.js (the integration core is src/integrate/quadpack.ts, ported from SciPy's QUADPACK, and the minimiser src/optim/localmin.ts). integrate uses QUADPACK's dqags on finite ranges and dqagi on infinite ones with R's defaults (100 subdivisions, |
| numerics/interp.ts | 206 | Sources. The "fmm" coefficients are a port of the public-domain netlib routine fmm/spline.f (Forsythe, Malcolm and Moler, "Computer Methods for Mathematical Computations", 1977, section 4.4): the end third derivatives are those of the cubics through the first |
| numerics/ode.ts | 55 | Written for rStats.js from the textbook formulas (no ported code). The step is the spacing of `times` (one step per interval), as in deSolve's fixed-step methods. rk2 is Heun's method (deSolve's rkMethod("rk2")): the slopes at the start and at the Euler predi |
| optim/localmin.ts | 94 | One-dimensional minimisation without derivatives (localmin from Brent 1973, "Algorithms for Minimization without Derivatives", chapter 5), the algorithm behind R's optimize(). Golden-section search combined with successive parabolic interpolation. The procedur |
| random/lecuyer.ts | 71 | L'Ecuyer's MRG32k3a combined multiple recursive generator (R's RNGkind("L'Ecuyer-CMRG")). The recurrences and their constants are those of P. L'Ecuyer (1999) "Good parameters and implementations for combined multiple recursive random number generators" (Operat |
| random/r2dtable.ts | 146 | Written for rStats.js from Patefield, W. M. (1981), "Algorithm AS 159: An efficient method of generating random R x C tables with given row and column totals", Applied Statistics 30, 91-97 (no ported code). The table is filled row by row, left to right. Given |
| random/rng.ts | 147 | The default is R's RNGkind("Mersenne-Twister", "Inversion", "Rejection"); the uniform generator can be switched to "L'Ecuyer-CMRG" and the sample kind to "Rounding" (R before 3.6.0). The procedures were verified against R's ?RNG and ?Random documentation and |
| random/sample.ts | 19 | Random sampling: sample and sampleInt. Uses uniforms the same way as R (with sample.kind "Rejection", the default, or "Rounding") and returns the same results as R. Weighted sampling sorts the weights |
| random/streams.ts | 78 | Independent streams and substreams of L'Ecuyer-CMRG: R's parallel::nextRNGStream() and nextRNGSubStream(). Jumping ahead by 2^127 (stream) or 2^76 (substream) steps multiplies each component's state vector by a power of its transition matrix, modulo the compon |
| special/besselSeries.ts | 23 | The power-series prefix shared by the Bessel functions I and J (besselIK.ts, besselJY.ts). |
| special/choose.ts | 151 | Written for rStats.js from the definitions (no ported code): choose(n, k) = n (n - 1) ... (n - k + 1) / k! for integer k >= 1, 1 for k = 0, 0 for k < 0, with n any real number. For small k the product is formed in double-double. For larger k it is choose(n, k |
| special/extra.ts | 94 | Written for rStats.js from the definitions (no ported code). - gammainc: gamma(a) times the regularized P(a, x) and Q(a, x) of src/special/igam.ts. Where the product over- or underflows but the value does not (a above 171.6), the smaller tail is x^a e^-x time |
| special/incbetLargeA.ts | 194 | Written from A. R. DiDonato and A. H. Morris, "Algorithm 708: Significant digit computation of the incomplete beta function ratios", ACM TOMS 18 (1992) 360-373, eq. 9 to 9.6 (the published formulas; no code was taken from TOMS 708 or R), and N. M. Temme, "Spe |
| special/incbetTemme.ts | 208 | Written from the method of N. M. Temme, "Incomplete Laplace integrals: uniform asymptotic expansion with application to the incomplete beta function", SIAM J. Math. Anal. 18 (1987) 1638-1663, and Temme, "Special Functions: An Introduction to the Classical Fun |
| special/loader.ts | 146 | The method follows Catherine Loader (2000) "Fast and Accurate Computation of Binomial Probabilities". b(x; n, p) is split into the form exp(-[difference of stirlerr(n)] - bd0(x, np) - bd0(n-x, nq)) / sqrt(2 pi x (n-x) / n) and the error term of Stirling's app |
| special/log1p.ts | 79 | log1pexp follows the switching points of Maechler (2012), "Accurately computing log(1 - exp(-/a/))", the Rmpfr package vignette. |
