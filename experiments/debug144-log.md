# デバッグの段階 (1.44.0 の後) の記録

2026-12-12 のユーザーの決定: 機能の追加は 1.44.0 で終える。世に広める前にバグを探してつぶし、信頼性を客観的に示す。
計画は 5 段階: 1 網羅率を全体の試験で測る、2 契約の試験 (R を使わない)、3 独立レビューを危ない分野から 1 体ずつ (2 分野続けて
確認済みの誤りが 0 なら止める)、4 NIST StRD の LRE (R と並べる)、5 信頼性のページ (英日、数はスクリプトで生成、公開後の
バグの履歴も載せる)。公開は段階ごとにまとめて 1.44.x。token を抑えるため、集計はスクリプトで行い、要約だけを読む。
作業ブランチは dev/debug-1.44.x (手元だけ)。

## セッション 75 (2026-12-12)

### 段階 1: 網羅率の道具
- scripts/fuzz-branches.mjs (1.35.1) は、ワーカーごとに src の変換後のソースを丸ごと書き出していた。全体の試験 (1065 ファイル)
  では数 GB になるので、行の網羅への変換をワーカーの中で行う形に直した (scripts/coverage-lines.mjs: V8 の範囲は入れ子で、
  ある位置の数は内側の範囲の数。元の行はインラインの source map が指す位置を持つとき「対応あり」、そのどれかが走ったとき
  「網羅」)。書き出すのは行の番号と関数の呼ばれた / 呼ばれないだけ。
- 計測の開始を beforeAll から setup ファイルの最上位に移した (試験ファイルが src を import する前から数えるため。以前は
  モジュールの最上位のコードが「走らない」に数えられうる)。
- 1.35.1 の合わせ方にあった弱点も直した: V8 は親と同じ数の入れ子の範囲を省くので、あるワーカーで走ったブロックが報告されず、
  別のワーカーの 0 が残ることがありえた。行の単位で「どれかのワーカーで走った」の OR にしたので起きない。
- `--all` で全体、`--out` で出力先 (既定 briefs/debug/coverage.json)。試しに test/nls.test.ts だけで流し、未網羅と出た行
  (nls の self-start の既定値の分岐、記号微分の使われない関数) を目で見て妥当と確認した。

### 段階 2: 契約の試験
- test/helpers/contract.ts。FUZZ_CONTRACT=<file> で checkFuzz が R との照合の代わりに監査する (不変性の監査と同じ差し込み方)。
  性質: 入力の配列の書き換え (fuzz.ts の nums が解読した配列を写しと比べる)、2 回の呼び出しの一致、NA の行 (数の列はすべて NA、
  ほかの列は 1 行目の繰り返し、重みは 1)、重み 0 の行 (2 行目の写し)、data の列や weights などが 1 つ短い、全部空、内部の落ち方
  (エンジンのエラー文)、遅さ。
- 入力は fixture で数が文字列に符号化され、呼び出しのたびに解読されるので、「入力を書き換えない」は解読した配列の側で見る。
  普通の配列と Float64Array の比較は、表の側の解読 (nums) を変えないとできず、表の誤りと区別しにくいので外した。
- 自己試験 (わざと誤りを入れた関数 6 つと正しい関数 1 つ): 入力の書き換え・NA を 0 と数える・重みの無視・短い列を黙って使う・
  空で内部の落ち方・乱数のすべてを検出し、正しい関数からは所見なし。
- 偽の警報の型 (glm.nb の fuzz の表で試して分かった): 表が raw の選択肢を prepareR で受け取る (監査も呼ぶように直した)。
  data の列 w が重みとは限らない (opts.weights が列の名前を指すか input.weighted のときだけ重みとみなす)。表が別の列 (i.w) から
  重みを取る形 (form = "fit") では、選択肢の weights を短くしても呼び出しに届かない。所見は dist の直接の呼び出しで確かめてから
  本物とする (glmNb・thetaMl・thetaMd・thetaMm は、短い重みで正しくエラー、重み 0 の行で結果が同じ)。
- 実行役 scripts/contract-run.mjs (1 ファイルずつ・600 秒・プロセスの群ごと止める・status.tsv で続きから)、集計
  scripts/contract-summary.mjs。出力は experiments/debug144-contract/。

### 段階 4 (先に着手): NIST StRD
- scripts/nist-fetch.mjs で 58 データを test/fixtures/nist/ に取得 (2.0 MB、米国政府の著作物)。置き場所は群で違う (univ/data、
  anova 直下、lls・nls は data/LINKS/DATA)。間違った場所は NIST のトップへの転送で答えるので、転送はたどらない。
- test/helpers/nist.ts: データ・認証値・桁数の読み取り、nls のモデルは NIST の Model の文を機械で式に (** → ^、[ ] → ( )、
  arctan → atan、pi → 数値)、lls の 11 の式は手で。LRE は McCullough の定義、上限は NIST の桁数 (exact・自由度・0 は 15)。
- test/nist.test.ts (86 件: nls は開始値 2 通り)。R 側は scripts/nist-r.mjs が同じモデルの R のスクリプト
  (experiments/nist-r.R、データを埋め込み) を作り、R 4.6.2 のイメージで流す (experiments/nist-r.out →
  test/fixtures/nist/r-estimates.json)。
- 結果 (最小の LRE、rStats.js / R): 1 変量・lls・nls の大半で rStats.js が R 以上 (nls は R の既定の収束判定より深く収束
  するので 8〜11 桁、R は 4〜7 桁)。開始値 1 で収束しない 6 件 (MGH17・MGH09・BoxBOD・MGH10・Eckerle4・Rat43) は R も同じく
  失敗。Filip は両方 0 (10 次の多項式は lm の階数の判定で 1 列が落ちる: R と同じ)。
- **見つけた誤り F1: SmLs07〜09 の anova の平方和が 0、F が NaN** (R は 1.8〜4 桁)。原因は rssWithinRounding
  (src/models/anovaSequential.ts): 残差平方和が応答の 2 乗の和 (中心化なし) の 1e-24 倍未満なら丸めの残りとして 0 にする。
  SmLs07 は y = 1e12 + 0.1 程度で、閾値 189 が本物の 1.8 を捨てる。1e10 の移動までは正しく 1e12 で突然 0 (警告なし)。
  相対 1e-12 は eps の約 4500 倍で、D0458 の「丸めの水準」の説明と合わない。rStats.js の lm の完全な当てはめの丸めの残りを
  測ると、群の平均 (n 6〜18000、移動 0〜1e15) で eps の 0.005 倍未満、連続の共変量・重みつき (n 5〜5000、尺度 1e-3〜1e6)
  で最大 eps の 0.38 倍。案: 閾値を相対 1e-15 (rss < 1e-30 × 2 乗の和、eps の約 4.5 倍) に締める。使う所は
  anovaSequential・aovStrata・carAnova の 3 か所。D0458 を変えるのでユーザーの判断を待つ。

### 段階 2 の結果 (1 回目、189 ファイル、関数ごとに 10 ケース)
- 1 回目は 39 ファイルが 2〜3 秒で落ちた: 摂動したケースから `r` (R の値) を落としていて、表の options 関数が c.r.value を
  読んで落ちた。ケースのほかのフィールドを保つように直して、その 39 本を流し直し (2 回目)。
- 所見 605 件 (crash 165・na-row 402・length-mismatch-silent 30・zero-weight 5・nondeterministic 3) を集計で仕分けた。
  - **F2 (確認、中)**: `regtest(yi, vi, { model: "lm" })` は NA の研究を数えて dfs が 1 増え、zval が NaN (警告 "NaNs produced")。
    metafor は除いて警告 ("1 study with NAs omitted from the test.")、rStats.js の rma の経路は D1335 どおりエラー。lm の経路だけ
    D1335 と食い違う。直し方: lm の経路も D1335 と同じエラーにする。
  - **F3 (確認、高)**: `coxme` は data の列の長さの違いを確かめない。time・status・群 (1 | g) のどれが 1 つ短くても黙って
    当てはめる (n = 11 で係数を返す)。coxph・survreg・survfit・lmer は "variable lengths differ" で止まる。
  - 偽の警報の型 (表の作り): 行列を平らにした入力 (CV の x、ncol つき) の要素に NA を足す。1 つの観測が K 個の値の結果
    (multinom・polr の fitted、exclude の行の埋め) は長さが K 増える。表が weights を別の列から取る (glm.nb・theta の fit の形)。
    data の文字の列は 1 行目の繰り返しなので、文字の列だけを使う関数 (chisq.test・mcnemar.test・pareto.chart) では本物の
    観測が 1 つ増える。時系列 (NA を補間・内挿) と NA も数える関数 (table・rank・ppoints・sample) は変わるのが正しい。
  - R と同じなので誤りではない: rma の QE・QM は重み 0 の研究でも変わる (metafor も逆分散の重みで計算: R で確認)。
    theta.md の重み 0 の行は直接の呼び出しで不変 (R とも一致)。predict.multinom の非決定は R の max.col の同点の乱数を
    真似た意図的なもの (src/models/multinom.ts の説明)。
  - lm・glm・modelMatrix・svyglm は、使う列の長さの違いで正しくエラー (使わない列の長さの違いは通る: 許容)。
  - 未解明 (低): anova.clmm の NA の行の所見。直接の呼び出しでは clmmAnova は大きさの違うモデルを正しく止める
    ("models were not all fitted to the same dataset"、R も止める)。表の側の事情とみて深追いしない。
  - 記録の不備: 監査の index は part で絞った後の位置 (fixture の番号と違う)。次に直す。
- 内部の落ち方 (発生場所つきで 17 本を流し直し): test の表の解読で落ちたもの (fuzzRealdata.ts の行列の組み立て) を除くと、
  src で落ちるのはほぼ「全部空」の入力で、エラーにはなるが文がエンジンのもの ("Cannot read properties of undefined")。
  場所: rq.ts:738 (rq・predict・summary・anova)、betareg.ts:442、cov.ts:82 (cov・cor)、netmeta.ts:31・719 (netmeta の族)、
  manova.ts:273、metaAnalysis.ts:766・838 (rma.mv の族・rma.glmm)、arima.ts:612、splines.ts:55・485。ほかに
  terasvirta.test (tseries.ts:318) は系列がラグ以下の長さで落ちる (R もエラー)。**F4 (低)**: これらに意味のある
  エラー文を出す。mqcc の所見は行列を平らにした入力に要素を足した偽の警報。
- 2 回目の流し直しの新しい所見: holt の非決定は exponential = TRUE の予測区間のシミュレーション (乱数) によるもの。
  clmm の NA の行で係数が大きく変わったのは、モデルが文字の列だけを使い、足した行が本物の観測 (1 行目の写し) になったため
  (6 観測のデータに重複が 1 つ増えて分離)。どちらも誤りではない。
- **直した**: F3 (coxme: 式が使う変数と weights の長さを確かめ、"variable lengths differ (found for '…')"。使わない列の
  長さの違いは lm と同じく通す)、F2 (regtest: 推定値・分散の NA/NaN/Inf は rma と同じエラー)。退行の試験は
  test/debug144.test.ts。関係する 20 ファイル (322 件) が通った。

### 段階 3: 独立レビュー 1 体目 (モデルの当てはめの共通部)
- 範囲: modelFrame・naAction・modelMatrix・formula・formulaExpr と、lm・glm の naAction・weights・subset・offset・newdata の
  扱い。依頼文は briefs/debug/review-prompt.md の形。報告は experiments/debug144-review-modelframe.md (約 13.6 万 token)。
- 確認済み 9 件 (M1〜M9)。高 2 件は私も再現した:
  - **M1 (高)**: glm の式の形は、weights・offset の引数の NaN の行を、式の中の呼び出し (scale・poly・ns・bs) の評価の前に
    除く。lm と R の model.frame は全部の行で評価してから除く。`y ~ scale(x)` で lm 9.0575・4.8856、glm 9.2000・5.2590。
  - **M2 (高)**: predict の newdata (データフレーム) の行数を最初の列から取る。モデルが使わない列 id が 1 行だけだと、
    正しい予測 [2.03, 4.03, 6.03] が [2.03, null, null] になる。
  - M3 (中) 行列の newdata で offset() の項を黙って落とす。M4 (中) 新しい水準の判定と model frame の水準の文字が違う
    (Infinity・0.1+0.2 を誤って新しい水準に、1 と "1.0" は判定を通って予測が NaN)。M5 (中) glm の式の形で
    intercept: false を黙って無視。M6 (低) factor(g) と文字の列で水準の並びが違う (UTF-16 と符号位置)。M7 (低)
    evaluateCalls のエラー文が違う変数を名指す。M8 (低) weights の undefined だけ欠損扱いでない。M9 (低) data に
    値が undefined のキーがあると glm が TypeError。
- 修正は報告を要点として渡した新しいエージェント 1 体に任せた (コミットはしない、試験は関係するファイル全部と tsc)。

### 段階 1 の結果: 全体の試験の網羅率 (briefs/debug/coverage.json)
- 1078 ファイル・12343 件 (計測中に私が fuzz.ts などを書き換えていたため 6 ファイル 7 件が落ちた。どれかは記録に残らない
  作りなので、網羅率なしの全体の試験で改めて確かめる)。
- 行の網羅率 98.1% (105,579 行)。関数 6,475 のうち一度も呼ばれないもの 81。分野別に低いのは io 94.6% (125 か所)、
  mixed 95.9%、distributions 96.6%、special 97.0%。未網羅のまとまりの数は regression 127・io 125・tests 123。
  どの試験も読み込まない src のファイルは 5 (distributions 2・format 1・io 1・special 1)。
- レビューの順番をこれで調整: 共通部 (済み) → io (網羅率が最も低く、利用者のファイルという信頼できない入力を読む) →
  emmeans → regression の選択肢の多い関数 → mixed → format → survival → meta。
- 修正 (エージェント、約 13.9 万 token): M1〜M9 すべて。M1 は weights・offset の引数を model frame の変数 "(weights)"・
  "(offset)" にして lm と同じ流れに (M9 もこれで消えた)。M2・M7 は使う変数の行数 (modelMatrix.ts の usedRowCount、
  Design.rowCount)。M3 はエラー、M4 は levelText、M5 は intercept を design に渡す、M6 は compareCodePoints、M8 は
  undefined を欠損に。関係する 322 ファイル (5015 件) と tsc が通った。src の差分 (約 80 行) は私が読んで妥当と判断。
- 私の追加: glmPredict と混合モデルの予測で、fit の offset の列を newdata から読むとき長さを確かめる (短いと足りない分が
  0 になっていた)。関係する 60 ファイル (471 件) が通った。

### 段階 3: 独立レビュー 2 体目 (2 進のデータファイルの読み込み器)
- 範囲: xlsx・spss-sav・sas7bdat・2 つの圧縮・inflate (と binary・errors)。報告は experiments/debug144-review-io.md
  (約 22 万 token)。目隠しの壊し方 (全 fixture の全位置での切断、バイトの反転、inflate の zlib との突き合わせ) ではほぼ
  何も出ず (入力の書き換え・呼び出しの間の状態もなし)。所見は狙って作ったファイルから。
- 確認済み 12 件 (高 8)。私も再現: I4 (xlsx のふりがな `<rPh>` が共有文字列に混ざる: 「山田」→「山田ヤマダ」。日本語の
  ファイルで普通に起きる)、I9 (dates: "iso" で JS の Date の範囲外の日付が "0NaN-NaN-NaN"。既存の fixture
  dta/haven/dates-v13.dta の 5 行目で起きていた)。ほか: I2 XPT V8 が宣言の行数を使わず、80 バイトの境目で切れたファイルを
  黙って少ない行で返す。I3 dta で 1 行 0 バイトのとき nobs 回まわる (2^53-1 で終わらない)。I5 `<t/>` で生の XML が値に。
  I6 閉じタグのない行・セルで 2 乗の時間 (6.4 万行で 52 秒) かつ行を黙って落とす。I7 XFD1 と A20000 の 2.4 KB の xlsx で
  メモリを使い切る。I8 値ラベルの併合が 2 乗 (8 万で 4.5〜7.3 秒)。I10 東アジアの組み込みの日付の書式 27〜36・50〜58 を
  日付と見ない。I1・I11 (中・低) エンジンのエラー、I12 (低) dta の閉じタグの切断を見逃す。I13 (推定) 宣言の大きさで先に確保。
- 修正の方針 (私の判断): I2 は宣言の行数を使い不足は切断のエラー、I3 は 0 バイトの行で回さない、I4 はふりがなを除く、
  I6 は 1 回の走査で閉じタグの欠けはエラー、I7 は 2^27 セル超で範囲を示すエラー、I8 は Map、I9 は Date を使わない整数の
  暦の計算 (範囲内は今と同じ文字列)、I10 は 27〜36・50〜58 を日付に、I13 は deflate の最大の伸び (1032 倍) を超える宣言を
  エラー。修正は新しいエージェント 1 体に任せた。
- 修正 (エージェント、約 21 万 token): I1〜I13 すべて。io の 27 ファイル (1366 件) と tsc が通った。判断 2 つ:
  I2 は blankend-v8.xpt (宣言 3 行、haven は 2 行: D1374) のため、宣言の行数で曖昧さを決めるのは既定の
  ambiguousRows: "error" のときだけにし、readXpt と "fewest" は haven の読みのまま (エージェントの案を採用)。
  I9 の範囲外の年の書き方: R は 0 埋めしない ("-1-12-31"、"0-01-01": R 4.6.2 で確認) が、"iso" は JavaScript 向けの
  書式なので Date.prototype.toISOString と同じ規則にした (0〜9999 年は 4 桁、ほかは符号と 6 桁以上: "+012345"、
  "-000001")。Date の範囲内は 1.44.0 と同じ文字列 (試験は Date の全範囲の 4000 日で toISOString と一致)。
- 修正の差分 (src 約 170 行) の独立レビューは、公開の前に 1.44.0 からの src の差分全体へまとめて 1 回かける。
- reliability/bugs.json (公開後のバグの台帳) に F1〜F3・M1〜M9・I1〜I13 を記入。scripts/reliability.mjs (信頼性のページの
  数の生成) を下書き。

### F1 の修正 (ユーザーの決定 2026-12-12: 相対 1e-15 に締める)
- rssWithinRounding の境を 1e-24 から 1e-30 に (残差が応答の 1e-15 未満、倍精度の丸めの約 4.5 倍)。anova・aovSummary・
  car の Anova が共有。D0458 を英日で書き直した (1.44.1、2 つの境の間では R の QR が桁を失う)。
- 関係する 186 ファイルのうち fuzz1351-tests-Banova の 1 ケース (#45、y = 1e8 + 1e-5 程度、type II の Anova) が新しく R と
  ずれた: 以前はエラー、今は値。rStats.js の F は y と y - 1e8 (誤差なしの移動) でビット単位で同じ 0.5835334043953352、
  R は 0.583584342974735 (相対 1e-4、R の桁落ち)。既知の違いに D0458 (1.44.1) として足した。
- NIST: SmLs07〜09 の最小の LRE が 4.0・3.9・3.9 (R 3.6・3.5・1.8)。データ自身の 10 進の丸めで決まる限界の近く。
  test/fixtures/nist/floors.json に各データの下限 (今の LRE の切り捨て - 1) を置き、試験はそれを下回ると落ちる。

### 段階 3: 独立レビュー 3 体目 (emmeans)
- 範囲: emmeans・emmGrid・emmOrdinal・emmRma・kenwardRoger (約 4500 行)。報告は experiments/debug144-review-emmeans.md
  (約 20.5 万 token)。確認済み 12 件・推定 1 件。
- 私も再現: **E1 (高)** 参照グリッドが fit の `levels` の指定を無視し、水準を符号位置の順に並べ直す (fit は lo・mid・hi、
  グリッドは hi・lo・mid)。poly・consec・trt.vs.ctrl・mean_chg と行の順が誤る。lm・lmer・clm で。
- ほかの高: E2 glmer の配列の offset をグリッドで 0 に (式の offset() や glm は平均を使う)、E4 emtrends の regrid が
  "response" 以外だと黙って無視 (logit の尺度の傾き)、E6 emmConfint の未知の adjust ("Tukey"・"tukye") で調整なしの区間に
  「Tukey」の注記。中: E3 glmer の列名の offset でエラー、E5 emtrends の regrid "response" と maxDegree 2 以上で全部 NaN、
  E7 グリッドに対する emmeans が refGrid の選択肢を黙って無視。低: E8・E9・E10 水準や因子が多いときの 2 乗・指数の時間
  (pairs 400 水準が 3 分で終わらない、jointTests 6 因子で 4 分超)、E11・E12 誤解を招くエラー。
- 修正は新しいエージェント 1 体に任せた (方針: 黙って誤る数は出さない。小さければ正しく実装、大きければはっきりしたエラー)。
- 修正 (エージェント、約 22 万 token): E1〜E10・E12 は方針どおり。E1 は fit が記録する水準 (xlevels、clm の info、polr の
  factorLevels、lmer・glmer は fixedPartDesign に fit の levels) を使う。E4・E5・E12 ははっきりしたエラー。E8〜E10 は線形の
  時間 (400 水準 0.65 秒、6 因子 22 ミリ秒、出力は旧コードとハッシュで一致)。E11 は NA にすると R との照合 3 ケースが
  落ち、R もエラー ("Provide a nonzero value of 'delta.var'") と分かったので、理由を述べるエラーにした (R と同じ挙動:
  私が採用)。E13 (推定) は 2 行以上の変更になるので見送り。102 ファイル (3417 件) と tsc が通った。
- エージェントが新しく見つけた **E14 (高)**: regrid "response" の emtrends が var "log(x)" の変換を無視して dμ/dx を返す。
  私が直した (応答の尺度の枝も g'(x) で割る)。emtrends に関係する 12 ファイル (302 件) が通った。
- 残り (所見なし): emmSummary の大きな対比のグリッド (3200 行・p 324) で 30 秒。

### 全体の試験 (bb9be736 の作業木、Node 24)
- 1082 ファイル・12,444 件すべて通った (34 は thresholds.test.ts の既知の skip)。網羅率の計測中の 7 件の失敗は、計測中の
  私の書き換えの影響だった。Node 22 と Linux は公開の前に。

### 段階 3: 独立レビュー 4 体目 (生存時間解析)
- 範囲: survivalFormula・coxph・coxphResiduals・survfitCoxph・survreg・survival (約 4300 行 + survival.ts)。報告は
  experiments/debug144-review-survival.md (約 17 万 token)。確認済み 11 件 (黙って誤る数 6)・推定 1 件。
- 高: S1〜S3 ベクトルの形の survdiff・coxph・survfitCoxph・survreg が null・undefined を欠損と見ず 0 (や "null" という層)
  として数える (JavaScript の Number(null) は 0)。S4 survreg の層の水準を除いた行も含めて作る。S5 survregPredict が
  seFit なしだと exclude の埋めをしない。S6 survfitCoxph が fit の除いた行も含めて同時刻をまとめる。中: S7 survfit の式の
  形で重み・id の欠損の行を naAction に記録しない、S8 Inf の打ち切りで既定の rmean がエラー、S9 rmean の分散などが n の
  3 乗・2 乗の時間 (n = 2000 で 3.4 秒)。低: S10・S11、S12 (推定) survSplit の 1/2 の符号化。
- 修正は新しいエージェント 1 体に任せた。
- **S1〜S3 の型 (null を 0 と数える) はライブラリ全体にありうる**: fuzz の表は fixture の NA を nums で NaN に解読するので、
  R との照合も契約の試験も null を渡していなかった。契約の試験に性質 null-vs-nan を足した (FUZZ_CONTRACT の間、nums が
  欠損を null で渡す切り替えを持ち、NA の行の結果を NaN の場合と比べる)。自己試験で null を 0 と数える関数を検出した。
- 修正 (エージェント、約 26 万 token): S1〜S11。null の型は tmerge・survregPredict の newX・survfitCoxph の newdata でも直した。
  S8 は R の定義 (最大の観測時間) に合わせ、Inf のときは NaN と警告。S9 は n = 8000 で約 25 ミリ秒 (以前は数分)、頑健な分散は
  300 被験者までは旧来のループ (ビット同一)、超えると速い道 (旧と 2.7e-15 以内)。S12 は文書に根拠がなく見送り。関係する
  136 ファイル (2872 件) と tsc が通った。乱数の 4800 呼び出しで前後を比べ、300 被験者超の頑健な分散 4 件 (2.7e-15) を除き
  ビット同一。残り: survfit・survreg が n = 300000 で "Maximum call stack size exceeded" (Math.max(...配列) の展開の上限と
  推定)。→ ライブラリ全体の型として次に扱う。

### 配列の展開の上限 (ライブラリ全体の型、生存時間解析の修正のエージェントが見つけた)
- survfit・survreg が n = 300000 で "Maximum call stack size exceeded"。原因は `Math.max(...配列)` の展開 (引数は約 1e5 個が
  上限)。src に `Math.max(...)`・`Math.min(...)` が 70 ファイルにあり、既存の src/internal/extremes.ts の maxOf・minOf
  (展開しない、同じ結果) を使っていない所が多い。機械の変換 (括弧・文字列・コメントを見る、入れ子は変わらなくなるまで、
  既存の import に名前を足す) で 208 か所を maxOf・minOf に置き換える。`push(...)` の展開 19 か所のうちデータの行数に
  なりうるのは linalg/ops.ts:407-408 (rbind・cbind) と multivariate/lda.ts:216 で、これはループに直す。
- 適用は null-vs-nan の契約の監査 (experiments/debug144-contract2/) の後 (src の書き換えで監査が乱れないように)。

### ユーザーの決定 (2026-12-12、6 件、すべて推奨どおり)
1. 1.44.1 は今の修正で出す (null の監査と展開の修正を終えたら公開の手順へ)。残りの分野は 1.44.2 以降。
2. F4 (空の入力でエンジンのエラー、約 12 か所) は 1.44.1 に入れる。
3. S12 (survSplit の 1/2 の符号) は R で確かめて R に合わせる。
4. E13 (nuisance と交互作用の注記) は R で確かめて R に合わせる (注記の重複も整える)。
5. I9 の範囲外の年は toISOString の規則のまま。
6. S9 の頑健な分散は速い計算に 1 本化 (小さなデータの最後の桁が変わりうる。全体の試験と R との照合で確かめる)。
- 適用: 77 ファイル 208 か所を maxOf・minOf に (nls は同じ意味の局所の maxOf があったので import を外した)。rbind・cbind・
  lda の push(...) をループに。tsc が通り、survfit の 30 万件 (419 ミリ秒) と rbind の 20 万行が通った。全体の試験は
  null の修正の後でまとめて。

### null と NaN の契約の監査 (experiments/debug144-contract2/、189 ファイル)
- 所見 3,682 件のうち null-vs-nan が 2,792 件・**328 関数** (分野: 分布・記述・時系列・検定・回帰・平滑化・数値・線形代数・
  メタ)。mean・sum・median・quantile・t.test・cor.test・dnorm などが数の配列の null を 0 と数える。dbeta は null の引数で
  止まらない (2 ファイルが 600 秒で時間切れ)。null による内部の落ち方も増えた (crash 362)。
- 文書 (docs/guide-for-js-developers.md 2 節) は「欠損値は null、数の列では NaN でもよい」と約束し、/io の読み込みも欠損を
  null で返すので、「SPSS を読んで mean に渡すと欠損が 0 として平均に入る」。
- **ユーザーの決定 (2026-12-12): 全関数で null = 欠損に (推奨)**。型 (Sample・number[]・行列・number) から機械で、公開関数の
  先頭に null・undefined を NaN にする 1 行を生成する (checkOptions と同じ作り、null が無ければ写さない)。1.44.1 に入れ、
  監査を流し直して 0 件を確かめる。

### S12・E13 を R 4.6.2 で確認 (ユーザーの決定 3・4)
- S12: R の survSplit(Surv(time, status) ~ ., cut = c(4, 7)) は 1/2 の状態を 0/1 に直して書く (イベント 2 → 最後の行 1、
  打ち切り 1 → 0、分けた行は 0)。0/1 のデータでも同じ出力。rStats.js はこれに合わせる。
- E13: R の ref_grid(f, nuisance = "B") (f = lm(y ~ A * B)) の emmeans(r, "A") は、普通の平均と同じ注記
  "NOTE: Results may be misleading due to involvement in interactions" を出す (平均の行は "Results are averaged over the
  levels of: 0 nuisance factors, B" という R の表示)。rStats.js は同じ注記を出す (重複しないように)。
- どちらも null の正規化 (エージェント) の後に入れる。

### ユーザーの決定 (2026-12-12、続き 4 件、すべて推奨どおり)
- 版は 1.44.1 (挙動が変わる点は CHANGELOG の "Changed results" 節にまとめる)。
- 信頼性のページの NIST の表は rStats.js と R を並べ、R は既定の設定 (nls の収束判定 1e-5) であること、厳しくすれば桁が
  上がることを注記する。
- 公開後のバグの台帳は今回から。過去分は「CHANGELOG の Fixed 節を参照」とし、件数だけスクリプトで数える。
- 1.44.1 の後のレビューの順: CSV の読み込み → 混合モデル → 回帰の各関数 → メタ分析 → /format。

### null = 欠損の修正 (エージェント、約 25 万 token、83 分)
- src/internal/missing.ts (naNumbers・naNumber・naOptions、null が無ければ同じオブジェクトを返す) と scripts/na-normalize.mjs
  (option-keys.mjs と同じ作り、`--check`・`--list`・`--verbose`、自分の行を消してから書く、option-keys と順不同で安定)。
  923 の公開関数のうち 660 に 1218 行 (naNumber 408、naNumbers(naNumber()) 120、naNumbers 505、naOptions 185)。
  設計からの拡張 2 点: 数の配列と配列でないもの (式・選択肢・データフレーム) の和の型には naNumbers だけ、選択肢の型の
  数の配列のキー (weights・start・escalc の ai など) には naOptions。手で 15 か所 (ecdf・splinefun の返す関数、qcc の族、
  chisqTest の度数、roc、nls・getInitial・nlsPredict の列、fft、asTable、netmeta の pairwise)。
- 全体の試験 (1083 ファイル) は unknownOptions.test.ts だけ落ちた → **原因は私の展開の一括修正 (f8cbbbd1)**: maxOf の import を
  option-keys の生成の区画 (begin〜end) の中に入れていた (option-keys を流すと消える)。67 ファイルで区画の前へ移した。
  option-keys --dry-run は変更 0、na-normalize --check も安定、tsc と unknownOptions が通る。教訓: 生成器の区画を持つファイルに
  機械で挿入するときは区画を避ける。
- 試験の変更 2 つ: tTOSTScale (null が TypeError → NaN と同じ結果。tTOST の @throws の文を直したので /ja/api の訳の
  やり直しが要る)、thresholds.test.ts (挿入した行で動いた where の行番号 10 個)。
- 監査 (experiments/debug144-contract3): null-vs-nan 2,792 件・328 関数 → 72 件・38 関数、null の行での落ち方 93 件・22 関数
  → 14 件・2 関数 (どちらも NaN でも同じ)、時間切れ 2 → 0。残る 38 関数のうち 13 は試験の側の事情 (表が呼ぶ前に入力を
  計算する、mle の自前の関数、非公開の bootTTOSTCore、tapply の利用者の関数、手で作ったスプラインの係数)。
- 本物の残り 25 関数 (分布の関数): 選択肢の数が null (dnorm(1, { mean: null })) だと ?? で既定値になる。R は NA。
  **ユーザーの決定 (2026-12-12): null は NaN** (undefined は既定値のまま)。naOptions を数の選択肢 (スカラー) に広げる。次のセッションで。

## セッション 76 (2026-12-12)

### 選択肢の数の null (次にやること 1)
- 生成器を全関数の数の選択肢に広げると 463 関数 (level・confLevel・tol・maxit・skip・nrows など) に及ぶと分かった。監査が
  null を入れて確かめたのは分布の母数だけで、maxit などが NaN だと止まらないループの恐れもある。**ユーザーの決定
  (2026-12-12): 分布の母数だけ** (src/distributions と src/random の d/p/q/r。計算の設定 abseps・maxpts・tol と sample の
  size は除く)。ほかの関数の数の選択肢の null は今のまま既定値。
- naOptions(options, keys, numberKeys) の第 3 引数 (null を NaN に、undefined は既定値のまま)。na-normalize.mjs は
  分布の関数にだけ numberKeys を書く: 77 関数・77 行 (既存の 1218 行は不変、--check で安定、option-keys --dry-run は変更 0)。
- 退行の試験 test/debug144-na-options.test.ts (77 関数の各母数で null と NaN が同じ結果、既定値とは違う、選択肢の
  オブジェクトを書き換えない; 129 件)。分布・乱数・debug144 の 53 ファイル (316 件) と tsc が通った。
- 監査 4 回目 (experiments/debug144-contract4、189 ファイル、約 25 分): null-vs-nan は 38 → 13 関数 (消えたのはちょうど
  分布の 25 関数、残りは記録どおり試験の側の 13)。ほかの性質は 3 回目と同じ (na-row +1・nondeterministic -1 は holt の
  予測区間の乱数)。

### S12・E13・S9 (次にやること 2 の 3 件)
- R 4.6.2 で確かめ直した (experiments/debug144-s12e13-probe.R・.txt、debug144-s12-probe2.R・.txt)。
- **S12**: R の survSplit は Surv の読み方で状態を 0/1 に書く。1/2 のほかに (a) TRUE/FALSE も数の 1/0、(b) 時間があって
  状態だけ NA の行も区切りで分ける (前の行 0、最後の行 NA)。**ユーザーの決定 (2026-12-12): 3 つとも R に合わせる**。
  1/2 の判定は survivalFormula.ts と同じ (すべて 1 か 2 で 2 がある)。時間が NA の行の状態は R が安定しない (既存の試験の
  注記) ので、その行の状態 (0/1 に直したもの) を書く。event に別名を与えたとき元の状態の列はそのまま (R と同じ)。
  未対応で記録だけ: 0/1/2 の状態を R は 1/2 とみて 0 を NA にし警告 ("Invalid status value, converted to NA")、
  rStats.js は直さずに書く (survivalFormula.ts の Surv の読み方も同じ規則。1.44.1 の後に Surv 全体で見る候補)。
- **E13**: R は nuisance の因子 (や前の emmeans で平均した因子) が平均の変数と交互作用を持つと注記を出す。ただし by を
  与えると出さない (B は同じく平均されているのに)。**ユーザーの決定 (2026-12-12): 一貫した規則で by のときも出す**
  (R の不整合は真似ない)。注記の判定に g.avgdOver を加え、grid の messages に既にあれば足さない (2 段がけの重複)。
  probe の 8 ケースのうち by の 1 つだけ R と違う。emmeans の 15 ファイル (312 件) が通った。
- **S9**: 300 被験者以下の旧来のループを消し、速い計算に 1 本化。iptwEdge.test.ts の重みの尺度 (1e200・1e-200) の試験が
  NaN で落ちた: 打ち切りだけで id なしの速い道は w^2 の和と共通の和の 2 乗を別々に持つので桁あふれ・桁落ちする
  (**旧来から 300 被験者超で同じ誤り**)。開いた行の w^2 を 2 の冪で、共通の和をその逆数で揃えて直した (正確)。
  survfit を使う 34 ファイル (503 件) が通った。400 被験者・尺度 1e±200 の退行の試験を足し、旧コードで NaN になるのを確認。

### F4: 空の入力でエンジンのエラー (次にやること 2)
- 監査 4 回目の crash の所見を発生場所でまとめ (12 か所、mqcc と fuzzRealdata.ts は既知の偽の警報・試験の側)、R 4.6.2 の
  空の入力での挙動を probe した (experiments/debug144-f4-probe.R・.txt)。R の文がある所は R の文にした。
- cov・cor: 列のない行列 ([[]]) は R と同じく空の行列 (R は 0 x 0、p x 0)。netmeta・discomb: netmeta の文 "Missing data for
  estimates ... No network meta-analysis possible." (全部の比較が欠損のときも同じ)。betareg: "empty model"。rq: 既存の
  "singular design matrix" (R も同じ文)。rma.mv: 計画行列を作る前に "Processing terminated since k <= 1."。rma.glmm:
  rma.mh と同じ "Processing terminated since k = 0." (R は escalc の文)。manova: lm の "0 (non-NA) cases"。
  terasvirtaTest: ラグの行がないときも少し長い系列と同じ "too short"。
- arima: 空の order は R の "'order' must be a non-negative numeric vector of length 3" (seasonal も "'seasonal$order'")。
  **ついでに見つけた誤り**: 負の order (-1, 0, 0) を黙って当てはめていた → 同じエラー。1.5 はエンジンのエラーだった →
  R と同じく切り捨て (1)。
- predictSpline・polySpline: 手で作ったスプラインの節点・係数の数が合わない (空を含む) と "not a valid spline object (...)"。
  本物のスプラインの数の関係 (B 形式は係数 = 節点 - 次数、多項式形式は節点ごとに 4 つ) を確かめてから書いた。
- 退行の試験は test/debug144.test.ts の F4 (25 件が通った)。
- 全体の試験 (Node 24、1084 ファイル・12,609 件): fuzzCoverage.test.ts だけ落ちた。網羅の組み合わせの「群」は src の条件式から
  機械で作るので、checkSplineObject の条件 (kind と period、coefficients と knots) がスプラインの 5 関数に新しい群を作った。
  オブジェクトの欄の整合の検査 (エラーだけ) で選択肢の組み合わせではないので、群は前のまま groupsEdited の印をつけ、理由を
  factors/smoothing.json の $comment に書いた。注意: `fuzz-coverage.mjs --write-factors` は人の書いた $comment を消し、
  ほかの 9 ファイルも書き換えるので、使ったら git で戻した。fuzzCoverage.test.ts は通った。

### 1.44.0 からの src の差分の独立レビュー (公開の前、エージェント約 28 万 token)
- 範囲: `git diff 88045d55 HEAD -- src` の機械的でない 73 ファイル (約 1060 行)、生成行と maxOf の置き換えは約 45 か所を
  抜き取り (問題なし)。1.44.0 を別の場所で作り、乱数の入力で新旧を比べて、意図した変更のほかの違いがないことも確かめた。
  報告は experiments/debug144-review-diff144.md。確認済み 4 件:
  - **D1 (高、まれな入力)**: readxl の層 (decodeRawCell) で空の `<v/>` が "" になり、共有文字列のセルで Number("") = 0 から
    最初の文字列を返した (I5 の修正の副作用)。decodeCell と同じく空の値は null に。
  - **D2 (中)**: qccGroups に手で書いた naNumbers(sample) が null のラベルを NaN にし、NaN は === で一致しないので空の
    "NaN" の群ができて値が消えた。R は NA のラベルの行を落とし、NaN のラベルは最後の "NaN" の群 (experiments/
    debug144-d2-probe.R・.txt)。その通りに。
  - **D3 (低)**: `dates: "iso"` で通し番号が約 1.1e304 以上 (秒が Infinity) のとき BigInt のエンジンのエラー。欠測と警告に。
  - **D4 (中)**: M2 の修正 (newdata の行数を使う変数から) が lmerPredict・glmerPredict に及んでいなかった (1.44.0 より前
    から)。usedRowCount で直した。
- 退行の試験は test/debug144.test.ts と test/io/debug144-io.test.ts (旧コードで D2・D4 が落ちるのを確認)。io・qcc・
  混合モデルの予測の 35 ファイル (2076 件)、fuzzCoverage・unknownOptions、tsc が通った。
- 全体の試験 Node 22 (7be3c884 の後): 落ちたのは既知の precleanroomBits.test.ts の 4 件だけ。

### R018 (PR#19404) への返事 (2026-12-11、Torsten Hothorn)
- wilcox.test の同順位のある正確な条件付き区間で、端が最初 (最後) の差にあるとき conf.level が 1 になる件。返事: conf.level は
  達成された水準で、**元のデータの同順位の形で決まる帰無分布**で測る。ずらしたデータは同順位の形が変わり帰無分布も変わるので、
  その p 値 (こちらの報告の 0.05) で水準を判定できない。元の分布では -4 の外の裾が 0 なので水準 1 は正しい。ユーザーも納得。
- **ユーザーの決定 (2026-12-12): 方針どおり (1.44.1 の公開の後、1.44.2 で)**: (1) R の規則を設計した probe で確かめる (端が内側・
  片側と両側・1 標本の Walsh 平均。言葉と R の出力だけ、返事の中の内部関数の呼び出しも使わない)、(2) rStats.js の
  conditionalCI (src/htest/wilcoxTest.ts、今はずらした点の帰無分布で裾を取り 0.95) をその規則に合わせ、コメントと文書を直す、
  (3) D0079 を r-bug から外し (合わせた規則として書き直すか、違いがなくなれば消す)、R018 に `report reply` で返事を記録して
  状態を withdrawn (こちらの誤解) に。

### 1.44.1 の公開 (2026-12-12)
- main 3c0bac40 + 5fd14238、タグ v1.44.1、npm 承認済み。CI の browser が 2 回続けて「R のコードの行が 90 文字以内」で落ちた
  (12-09 の 5b4aa183 でも一度)。デモは R のコードを 80 文字で一度並べ、枠が表示されると枠の幅 (40〜100) で並べ直すので、
  試験の読む時点で結果が変わる。ユーザーの了承で試験の上限を 100 (デモの設計の上限) に直して 2 つ目のコミットに。
- Linux x86_64 (Node 22) の 8 ファイル: 値の 269 件は通過、落ちた 3 件はエミュレーションの遅さによる 60 秒の時間切れ
  (emmeans の 400 水準・320 群、coxme の nested eortc)。
- 公開後の確認はすべて済み (HANDOFF の「公開の記録」)。

### Jev による /format の点検の試走 (ユーザーの提案、2026-12-12)
- TYPESAFE AI の Jev (判定だけのモデル) を、Etymo の docs/jev_audit と同じやり方で /format に。道具と結果は
  experiments/jev-format144/ (README に結果)。鍵は ~/.config/typesafe/key (ユーザーが記入、私は大きさだけ確認)。
