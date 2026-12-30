# R との違い

[English](../differences-from-r.md) | 日本語

> この文書は [英語版](../differences-from-r.md) の訳です。内容が食い違うときは英語版が正です。

rStats.js は R と同じ結果を返すことを目指しています。このページには、そうならない場合をまとめます。
R 自身が不正確か失敗する場合と、rStats.js が意図的に違う動作をする場合です。テストではこれらのケースに
生成される oracle fixture には手を加えず、意図的な差は各テストファイルに別途記録しています。
ケースの比べ方は [accuracy.md](accuracy.md) で説明しています。

このページは違いのデータベース ([differences/](../../differences/README.ja.md)) から生成しています。各項目には番号・分類・
R の誤りかどうかの判定・R やパッケージの作者への報告・確認の状態があります。
[検索と絞り込み](../differences/index.html)、全体の状況は [STATUS.ja.md](../../differences/STATUS.ja.md)。

## このページの読み方

違いは 1 つずつ表の 1 行です。番号 (D0123) は[一覧の画面](../differences/index.html)・[STATUS.ja.md](../../differences/STATUS.ja.md)・
データベースと共通です。節は違いの分類、その中の表は rStats.js の分野です (複数の分野にまたがる項目は最初の分野に置き、
ほかの分野は「関連」に、比べている R のパッケージ、R の誤りでは判定と報告とともに書きます)。値を比べる行には、R の値、
計算した場合は真の値、rStats.js の値を書きます。

- [R の誤り](#r-bug) (163)
- [R が失敗し、rStats.js は値を返す場合](#r-fails) (428)
- [R が不正確で、rStats.js のほうが真値に近い場合](#r-inaccurate) (290)
- [意図的な違い](#design-choice) (735)
- [R に合わせた挙動](#matched) (68)
- [対応していないもの](#unsupported) (35)
- [補足](#note) (39)
- [付録 A: 補足と参照](#appendix-a)
- [付録 B: 例](#appendix-b)

<a id="r-bug"></a>

## R の誤り

R (またはパッケージ) の結果や式が誤っている。rStats.js は正しく計算し、真似ない。

<a id="r-bug-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0192 |  | `qbinom(-1e10, 1e5, 0.01, log.p = TRUE)` | **R:** 37 (探索が途中で止まる)<br>**rStats.js:** 0 (F(0) ≈ e^-1005 は e^-1e10 を超える) | R の誤り: 確定; 報告: R027 |
| D0220 |  | `qhyper(1 - 1e-15, 1e4, 1e5, 5000)` | **R:** 5000<br>**rStats.js:** 617 (厳密には 620。離散分布の分位点が p に付ける 8 ε の許容つき。D0477) | R の誤り: 確定; 報告: R028 |
| D0359 |  | `pbeta(-1, 0, 2)`、`pbeta(-1, 0, 0)` (形状が無限大のときも) | **R:** 1、0.5。点質量を q <= 0 より先に判定するので、台より左で分布関数が正になる<br>**rStats.js:** 0 | R の誤り: 確定; 報告: R036 |
| D0898 | 1.29.0 | psmirnov の log.p | rStats.js は正確な確率の対数を返します (0 のところは -Inf)。R は確率が 0 になる q > 0 が 1 つでもあると、「computation of exact probability failed, returning Monte Carlo approximation」と警告して、ベクトル全体を乱数による近似(B = 2000、種で変わる) に置き換えます (log(0) を失敗とみなすため)。 | R の誤り: 確定; 報告: R046 |
| D0989 | 1.34.0 | `qbeta(p, 0, 0, lower.tail = FALSE)` | (Beta(0, 0): 0 と 1 に 1/2 ずつ): R は下側の答えを返します (p = 0.25 で 0)。rStats.js は上側の分位点を返します (p = 0.25 で 1、p > 1/2 で 0)。 | R: R 本体; R の誤り: 確定; 報告: R036 |
| D1121 | 1.35.1 | クラス数が整数でなく、人数がクラス数より多いときの pbirthday | (`pbirthday`, 1.35.1): R の積 1 − Π(1 − i/c) は負の因子を通って Inf になります (pbirthday(691805, classes = 365.5))。rStats.js は 1 を返します (一致は確実です)。 | R: R 本体; R の誤り: 確定 |

<a id="r-bug-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1190 | 1.35.1 | 整数でない下限を持つ計数値管理図の OC 曲線 | (`ocCurves`, 1.35.1): qcc の beta は、小数の限界での P(X ≤ UCL) − P(X ≤ LCL − 1) なので、floor(LCL) を管理状態として数えます。管理図が信号を出す度数 (LCL 4.33 に対して 4) が検出されないと数えられます (p = 0.05、n = 20 で 0.00257 に対して beta 0.0159)。rStats.js の管理状態の度数は ceiling(LCL) から floor(UCL) です。 丸めの範囲でだけ整数の限界でも同じです (1.49.2)。 | R: qcc; R の誤り: 確定 |
| D1445 | 1.35.1 | use "everything" での欠測のある変数を含む行列の cor | (`cor`、1.43.0): R は欠測のある列 (値がすべて欠測の列も。その列の他の要素は NA、`use = "pairwise.complete.obs"` ではそこが NA) でも対角に 1 を置きます。rStats.js は列の組に欠測があれば、対角も含めて NaN にします。experiments/fuzz1351-na-matrix.R (1.43.0)。 | R の誤り: 疑い |
| D1513 | 1.47.0 | 関数の中で設定した qcc.options | (`qcc` の `runLength`; 1.47.0): 関数の中で qcc.options(run.length = 16) を呼んでも、そのあと qcc が使う連の長さは変わりません (そこで読み返した設定は 7 のままで、qcc は長さ 7 の連を報告する)。トップレベルでは変わります。1.35.1 の網羅の配列はこれを包む関数の中で設定していたので、それらの場合の R の連は連の長さ 7 のものです (場合 665: 中心線より上の 12 点で、R は 7 から 12 の連、runLength 16 の rStats.js はトップレベルの R と同じくなし)。1.47.0 からその実験は qcc.options を大域環境で呼び (do.call の envir = globalenv()。そこでは効く)、fixture を作り直しました。rStats.js は連の長さを引数で受け取ります (D0775)。experiments/w147/w3/11-qcc-runlength.R、11c-qcc-options-scope.R、17-qcc-options-global.R。 | R: qcc; R の誤り: 確定 |
| D1678 | 1.49.2 | Cpm の区間 | (`processCapability`、1.49.2): 自由度は n (1 + d²)² / (1 + 2 d²) です (d は中心と目標の隔たりを標準偏差で割ったもの)。qcc には 2 乗がなく、d = 2 では 95 % の区間がほぼ 100 % 含みます。 | R: qcc; R の誤り: 確定; 報告: R109 |
| D1679 | 1.49.2 | 大きさの違う新しい群のある np 管理図 | (`qcc`、1.49.2): 群ごとに、大きさと較正データの割合の積を中心にします。qcc は較正の中心のままで (中心が 12 の 100 個の群で 6)、偽の連の異常を出します。 | R: qcc; R の誤り: 確定; 報告: R108 |

<a id="r-bug-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0261 |  | 値に "\r" を含む複数キー、または `NA` と文字列 "NA" での `merge()` | **R:** 異なるキーの行が結合される (キーを "\r" で連結するため)<br>**rStats.js:** 等しいキーだけを結合 | R の誤り: 確定; 報告: R031 |

<a id="r-bug-data-files"></a>

### データファイル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1386 | 1.37.0 | readDta | : `%tC` (UTC のうるう秒を数えた 1960 年からのミリ秒) は、1970 年からの秒にする前に 1972 年以降に挿入されたうるう秒を除きます。Stata の `help datetime` の定義どおりです (その例: `%tC` の 1,579,598,146,120 は `%tc` の1,579,598,122,120、2010 年で 24 秒)。haven 2.5.5 は `%tC` を `%tc` と同じに変換するので、時刻が最大 27 秒 (2016 年より後)遅れます。うるう秒の中の時刻は次の日の始まりとして読みます。 | R: haven; R の誤り: 確定 |

<a id="r-bug-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0068 |  | epiR のオッズ比のスコア区間 (`epi.2by2` の `OR.strata.score`) | **R:** 推定値の 1.1 倍 (または 1/1.1 倍) から 0.1% 刻みで進むので、大きな表では区間がちょうど [est/1.1, 1.1 est] になる ([[1000, 2000], [3000, 4000]] で [0.60606, 0.73333]、真値は [0.60962, 0.72905])<br>**rStats.js:** `oddsRatio(method = "score")`: 統計量の根 | R: epiR; R の誤り: 確定; 報告: R016 |
| D0071 |  | Exact の両側 `"square"` の Boschloo 検定 | **R:** 棄却域を Barnard の凸性で補うが、両側の統計量はこの性質を持たない。20/60 対 9/25 では Fisher の p 値が 1 の表 (6, 2) と (54, 23) が棄却域に入り、p 値が 0.785614 でなく 0.785623<br>**rStats.js:** 棄却域を表ごとに判定する | R: Exact; R の誤り: 確定; 報告: R017 |
| D0078 |  | `wilcox.test(x, conf.int = TRUE)` (1 標本または対応あり) の正確法で、同順位かゼロがある場合 (R 4.6 の条件付き区間) | **R:** 下端を P(V > v) <= alpha' で棄却する (狭義の裾。2 標本の区間は P(W >= w))。そのため下端が Walsh 平均 1 つ分高く、-Inf にはならない。また最初や最後の Walsh 平均にある端の裾を 0 と報告する: `x = c(1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30)` で `mu = 0.5` (ゼロが 1 つ) は 0.9609375 の [1.19, 2.37]。データに同順位はなく、古典的な区間は [1.165, 2.37]。`c(1, 2, 2, 3)` は水準 1 の [1, Inf]<br>**rStats.js:** 検定の逆 (D0079): このデータでは古典的な区間 (0.9609375 の [1.165, 2.37])、`c(1, 2, 2, 3)` では (-Inf, Inf)。水準は達成された値 (テストで両方の規則を正確な数え上げと比べる) | R: R 本体; R の誤り: 確定 |
| D0079 |  | `wilcox.test(x, y, conf.int = TRUE)` および 1 標本の `wilcox.test(x, conf.int = TRUE)`、同順位またはゼロがあるときの正確法 (R 4.6 の条件付き区間) | **R:** ずれを差 (Walsh 平均) の間でだけ検定し、端が最初または最後の差にあるとき、その先の裾に正の確率があっても裾 0 として報告します。`x = c(1, 2, 2, 4)`、`y = c(2, 3, 5, 5)` で 0.95 のとき、[-4, 2] が水準 1 で得られます。1 標本の下端は Walsh 平均 1 つ分高すぎ、決して -Inf になりません。R-devel (r91087、PR#19404) は裾を `mu` のデータの帰無分布から求めます。このため mu = 2 の検定の p 値は 0.057 なのに区間は [-4, 1] で、データの符号を変えても区間が対称に裏返りません<br>**rStats.js:** (1.49.2) 検定の逆です: そのずれでの正確な検定が棄却しない最小のずれから最大のずれまでを、差の所とその間の両方で調べます。区間の外の `mu` はすべて棄却され、区間は対称に裏返ります。水準は 1 から両端のすぐ外側の裾を引いた値です ([-4, 2]、0.971)。1.49.1 までは R-devel の規則でした | R: R 本体; R の誤り: 確定; 報告: R018 |
| D0134 |  | nortest の `pearson.test` で、`pnorm` が 1 に丸まる値 (平均より約 8.3 sd 以上大きい外れ値) がある場合 | **R:** その値は k + 1 番目の区間になり、`tabulate` が捨てる。計数の合計が n より小さくなる (0 が 99 個と 1e6 で 1176.13)<br>**rStats.js:** 最後の区間に数える: 1174.26 | R: nortest; R の誤り: 確定; 報告: R025 |
| D0242 |  | タイがあり `exact` を指定しない (または `TRUE`) `ansari.test(conf.int = TRUE)` | **R:** エラー "object 'cint' not found" (両方の標本が 50 未満だと R は正確な方法の分岐に入り、タイがあると区間を飛ばす)<br>**rStats.js:** 正規近似の区間と推定値 (`exact: false` と同じ)。警告は R が止まる前の 2 つ ("cannot compute exact p-value with ties"、"cannot compute exact confidence interval with ties"。R 4.6 より前は "intervals") | R: R 本体; R の誤り: 確定; 報告: R010 |
| D0244 |  | `ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE)` (正確な方法で、標本の比 x / y >= 0 がない: x がすべて 0 の片側、y がすべてその反対側) | **R:** 警告 "cannot compute confidence set, returning NA" のあと、エラー "object 'absigma' not found"<br>**rStats.js:** 区間の端と推定値は NaN。警告は "cannot compute confidence set, returning NA"。統計量と p 値は R が止まる前に計算するものと同じ | R: R 本体; R の誤り: 確定; 報告: R010 |
| D0262 |  | `JonckheereTerpstraTest` (DescTools) の両側 p 値 | **R:** 1 を超えることがある<br>**rStats.js:** 最大 1 | R: DescTools; R の誤り: 確定; 報告: R015 |
| D0263 |  | R 4.6 での `JonckheereTerpstraTest` (DescTools 0.99.60) の正確な p 値 | **R:** 負になる。同順位のない 6 個ずつの 3 群 (デモの例 more-tests の `x`) で -1.727。R 4.5.2 では 9.3277404228e-7<br>**rStats.js:** 正確な p 値 9.327740420177e-7。R 4.6.2 の clinfun の `jonckheere.test` と同じ | R: DescTools, clinfun; R の誤り: 確定; 報告: R015 |
| D0280 |  | 欠測値のあるブロック (行) を含む `quade.test(y)`。例: `y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17), c(13,15,18), c(14,16,20))` | **R:** F = 10、df (2, 8)、p = 0.00666。除いたブロックも b に数える (B = ΣS_j^2 / b、(b − 1) B / (A − B)、df (b − 1)(k − 1)) ので、同じデータの `quade.test(y[-3, ])` (F = 25、df (2, 6)、p = 0.00123) と結果が違う。R のバグ (4.5.2 で実行して確認)<br>**rStats.js:** 完全なブロックだけでの検定: F = 25、df (2, 6)、p = 0.00123 (ブロックを除いたデータと同じ) | R: R 本体; R の誤り: 確定; 報告: R032 |
| D0943 | 1.33.0 | R の free1way と options(contrasts) | Helmert の対比を全体に設定すると、R の並べ替えの統計量は既定の半分になります (Perm Z 0.752対 1.504)。係数とほかの統計量は変わりません。検定統計量が群の符号化に左右されるべきではありません。rStats.js には全体の対比の設定がありません。 | R: R 本体; R の誤り: 確定; 報告: R062 |
| D1067 | 1.35.0 | roc.test の対応のない Venkatraman の検定 | (`method: "venkatraman"` の `rocTest`、1.35.0): pROC は症例の割合を (m₁ + m₂)/(N₁ + N₂) でなく (m₁ + m₂)/(2 N₁) でまとめるため、大きさの違う曲線ではどちらを先に渡すかで統計量が変わります (ある 1 組の 2 つの順で 0.1920 と 0.1639。正しい割合ではどちらも 0.1866)。rStats.js は (m₁ + m₂)/(N₁ + N₂) を使います。N₁ = N₂ なら pROC と同じ値です。 | R: pROC; R の誤り: 確定 |
| D1068 | 1.35.0 | 最良の閾値での ci.coords | (`ciCoords`、1.35.0): best.policy = "omit" で pROC は反復の列をずらします (警告 "'drop' argument will be ignored"、特異度の区間 [0.5, 1, 8])。rStats.js はヘルプのとおりその反復を除き、警告 "NA value(s) produced during bootstrap were ignored." を返します。最良の閾値の同順位は coords と同じく厳密に見つけるため、pROC の丸めた基準が同順位を見落とす反復では別の閾値になることがあります ("random" のある件で下限 −0.31 に対して −0.229)。層別しない反復で対照か症例がないものは同じ警告で除きます (pROC は ci.auc と同じく停止します)。 | R: pROC; R の誤り: 確定 |
| D1082 | 1.35.0 | `bootTTOST` | (TOSTER の `boot_t_TOST`、1.35.0) は、各再標本をそれ自身の標準誤差でスチューデント化します (Efron and Tibshirani 1993 のアルゴリズム 16.2。TOSTER の vignette が引くもの)。TOSTER 0.8.6 は各再標本の分散を、その再標本の平均ではなく帰無仮説へずらした平均 (2 標本では x̄* − x̄ + z̄、1 標本と対では x̄* − x̄) のまわりで取るため、どの再標本の分散にも n(x̄ − z̄)²/(n − 1) または n x̄²/(n − 1) が加わります: p 値が 1 標本や対の位置に依存し (0 から遠いと再標本の統計量が 0 へ縮む: 平均 5.5 の 1 標本で限界 5 と 6 なら、試した 4 つの seed のどれでも両方の限界の p 値が 0。同じデータを −5.5 ずらし限界を −0.5 と 0.5 にすると、seed 12、R = 50 で下側の限界の p 値は 0.02)、2 標本では観測の差に依存します。再標本 (TOSTER と同じ方法で抽出し、同じ seed で同じもの)、反復値、区間、t 検定は TOSTER と同じで、違うのは p 値だけです。 | R: TOSTER; R の誤り: 確定; 報告: R067 |
| D1317 | 1.35.1 | n1 ≠ n2 の対応のある要約統計量 | (TOSTER 方式の検定, 1.35.1): TOSTER の t 検定は小さいほうの n を使います ("Unequal number of pairs; using smallest n") が、標準化された差は n1 を使います (t 検定の df 19 に対して df 39)。rStats.js は全体で小さいほうの n を使います。 | R: TOSTER; R の誤り: 確定 |
| D1328 | 1.35.1 | 段階的減少の傾向検定での最初の用量の置換 p 値 | : PMCMRplus は対立仮説にかかわらず min(1, 2 P(Z ≥ z)) をとり、負の統計量ではすべて 1 になります。rStats.js は両側の正規 p 値 2Φ(−\|z\|) を返します (文書化済み)。 | R: PMCMRplus; R の誤り: 確定 |
| D1353 | 1.35.1 | ブートストラップを使った 2 つの ROC 曲線の検出力 | (`powerRocTest`, 1.35.1): pROC はブートストラップを 1 回だけ引き (その次の一様乱数は最初の曲線の var の後のもの)、差の分散は負または外れています (検出力は "NaNs produced" とともに NaN)。rStats.js は var、var、cov をブートストラップします。 | R: pROC; R の誤り: 確定; 報告: R141 |
| D1431 | 1.35.1 | 欠測のある DescTools の JonckheereTerpstraTest | (`jonckheereTest`、1.43.0): DescTools は x や群に NA のある観測を除きます(p 値はそれを除いたデータの p 値と同じ)。rStats.js も同じです。網羅の配列で見た負の p 値 (-1.74、-0.17) は D0263 (R 4.6 での正確な p 値、報告 R015) のもので、欠測がなくても起きます (同順位のない 3 個ずつの 3 群で -0.196。並べ替えの正確な p 値は 0.0036)。experiments/na143-chatgpt-check2.R、experiments/fuzz1351-na-group.R (1.43.0)。 | R: DescTools; R の誤り: 確定 |
| D1514 | 1.47.0 | glass を指定した boot_t_TOST の SMD の境界 | (`bootTTOST`; 1.47.0): TOSTER の boot_t_TOST は、SMD の尺度で与えた境界を、glass の指定によらず併合 SD (var.equal) か平均 SD で生の尺度に変換します。一方 t_TOST は glass が指す群の SD (glass1 なら第 1 群) を使います。rStats.js の bootTTOST は tTOST・t_TOST と同じく変換するので、glass と SMD の境界では生の境界 (とそれによる検定) が boot_t_TOST と異なります。欠測がなく大きさが等しいと TOSTER の二つの SD が一致し、違いは見えませんでした。experiments/w147/w3/12-boottost-glass.R、12b-ttost-glass.R。 | R: TOSTER; R の誤り: 確定 |
| D1564 | 1.48.0 | Grubbs の検定の両側の p 値 | (`grubbsTest`、`twoSided: true`、1.48.0。rStats Studio の 1.47.0 への意見から): outliers の `grubbs.test(two.sided = TRUE)` は片側の p 値を 2 倍し、1 を超えるときは 2 からそれを引きます(2 min(p, 1 − p))。そのため外れ値の証拠が弱いほど両側の p 値が小さくなり、外れ値のない標本 (片側の p 1) では p 0 になります。type 10・11・20 のどれでも同じです (experiments/w148/b9/01-grubbs-types-two-sided.txt)。rStats.js は min(1, 2p) をとります。片側の p が 0.5 以下のとき (R と一致するところ) は今までと同じです。1.48.0 より前は R と同じ値を返していました。報告 R084 (下書き)。 | R: outliers; R の誤り: 確定; 報告: R084 |
| D1596 | 1.49.2 | PMCMRplus が誤る `manyOneUTest`・`pageTest`・`quadeTest` | : 群の人数が違うと、PMCMRplus の対照群との U 検定は統計量の中心が誤ります (中心は n1 nj / 2)。Page 検定の連続修正は対立仮説によらず同じ側に向きます。Quade 検定は、順位のばらつきがなく統計量が定義できない場合にも p 値を返します (rStats.js は NaN)。 | 多重比較; R: PMCMRplus; R の誤り: 確定; 報告: R096, R102 |
| D1601 | 1.49.2 | 標準偏差が異なる場合と部分面積の Obuchowski の分散 | (`method: "obuchowski"` の `varRoc`、`covRoc`、`rocTest`、`powerRocTest`, 1.49.2): pROC の値は、2 つの標準偏差を入れ替えた A と B、部分面積では特異度の限界を偽陽性率の限界と読んだものに当たります。rStats.js は両正規モデルの定義どおりの A と B と、偽陽性率 1 − 特異度を使います (数値的なデルタ法で確かめた)。以前は pROC と同じ値でした。 | R: pROC; R の誤り: 確定 |
| D1655 | 1.49.2 | Glass のデルタの区間 | (`smdCi` が "nct"・"goulet" の `tTOST`・`tsumTOST`、1.49.2): TOSTER は標準偏差が等しい (対応ありでは相関 0.5) とみなして非心度の尺度を決めるので、等しくないと区間が推定値を含まないことがあります。平均 1 と 0、標準偏差 1 と 3、各 1000 例で 0.999 [0.372, 0.521] です。rStats.js は正しい尺度と、使った標準偏差の自由度 n − 1 を使います: [0.831, 1.167]。模擬で確かめました。 | R: TOSTER; R の誤り: 確定; 報告: R106 |
| D1656 | 1.49.2 | `p` を与えた 2 群の `propTest` の連続修正 | : 1 群のときの R と同じく、修正は隔たりを超えません (`p` を与えた 2 群について、R のヘルプに記述はありません)。`prop.test(c(5, 10), c(10, 20), p = c(.5, .5))` は完全に合うデータで X-squared 0.15 を出しますが、rStats.js は 0、p 1 です。 | R: R 本体; R の誤り: 確定; 報告: R088 |
| D1657 | 1.49.2 | 2 つの率の比較の期待度数 | (2 つの度数と 1 以外の `r` の `poissonTest`、1.49.2): 比が r のとき 1 つ目の度数の期待値は n r T1 / (r T1 + T2) で、R の p 値が使う二項分布もこれです。R の "expected count1" は n r T1 / (T1 + r T2) です (度数 11 と 23、T 800 と 3011、r 2 で、11.798 のところ 7.974)。p 値・区間・推定値は一致します。 | R: R 本体; R の誤り: 確定; 報告: R085 |
| D1723 | 1.52.1 | 丸めだけが違う値のある Kendall の検定 | (`corTest`): rStats.js は渡された値のまま順位を付け、同じ値だけを同順位と数えます (計算で作った 37 個の値で z は 1.2945 で、式どおりの計算と一致)。R の `cor.test(method = "kendall")` は 1.2874 で、統計量と、その分散に入る同順位の数え方がそろっていません。先に 12 桁に丸めて、等しいはずの値を同順位にすると、どちらも 1.4071 です。 | R: R 本体; R の誤り: 疑い; 報告: R130 |

<a id="r-bug-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0990 | 1.34.0 | 2 群 (比較 1 つ) の `dunnettTest` と `williamsTest` | PMCMRplus は "subscript out of bounds" で失敗します。rStats.js はその 1 つの比較を返します。 | R: PMCMRplus; R の誤り: 確定; 報告: R063 |
| D1628 | 1.49.2 | `dunnettTest` の両側の p 値 | : PMCMRplus は min(1, 2 P(max T ≥ \|t\|)) を返します。rStats.js は multcomp の Dunnett 対比と同じ P(max \|T\| ≥ \|t\|) を返します (PMCMRplus が 0.839 の例で 0.777)。2 つのパッケージの出力からの判断で、PMCMRplus のソースは読んでいません。 | R: PMCMRplus, multcomp; R の誤り: 確定; 報告: R103 |
| D1658 | 1.49.2 | `shirleyWilliamsTest` の両側の並べ替え検定 | (`method: "boot"`、1.49.2): 2 つの向きの統計量の大きい方を使うので、x と −x の p は同じです。PMCMRplus は上向きだけを使います (x で p 0.0705、−x で 0.7628)。 | R: PMCMRplus; R の誤り: 確定; 報告: R104 |

<a id="r-bug-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0658 |  | 同等性の検出力 (`epiSsequb`・`epiSsequc`) | epiR の検出力は負になることがあり (`epi.ssequc(0.3, 0.3, sigma = 0.25, delta = 0.05, n = 40)` で -0.666 など、小さい標本の多く)、比率の版は平均の版の式にも従いません。rStats.js は、2 つの片側検定がどちらも棄却する確率を正規近似で求め、0 未満にはしません。標本サイズは epiR の式 ($z_{1-(1-power)/2}$ を使うもの。R と一致) のままなので、両者は厳密には逆算の関係になりません。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0660 |  | 平均の equality の検出力 (`epiSsequc`、`type: "equality"`) | epiR は内部のエラー (`object 'n.treat' not found`)で止まります。rStats.js は両側の検出力を返します。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0661 |  | 割付が不均等な場合の比率の優越性の検出力 (`epiSssupb`) | epiR の値は、出力から見つけたどの式にも従いません。rStats.js は、2 群の二項分布の分散を使う正規近似の式を使います (epiR の平均の版、および `r = 1` の比率の版と同じ式)。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0663 |  | `errbound = 0` の `powerPaired2x2` | exact2x2 の値は正確な検出力ではありません (`pb = 0.5`、`pc = 0.3`、`npairs = 40` で 0.2266969。有理数の計算で確かめた正確な値 0.2266975378 より 6.4e-7 小さい)。rStats.js は正確に計算します。正の `errbound` では exact2x2 と同じく不一致の対の数の両端を省き、rStats.js の値は R の値と `errbound`以内で一致します。 pb > pc では errbound = 0 の値は正確な検出力から大きく外れます (pb = 0.3、pc = 0.1 で npairs = 6 のとき 0、17 のとき 0.0422。正確な検出力、pb と pc を入れ替えた R の値、R の errbound = 1e-12 はいずれも 0.000729 と 0.12935。1.35.0 の `ssizePaired2x2` で確認)。 | R: exact2x2; R の誤り: 確定; 報告: R039 |
| D1076 | 1.35.0 | パイロットデータの powerCT と ssizeCT | : powerSurvEpi は対照群の最初の時間の lambda で、その時間の打ち切りを失敗として数えます ((d_1 + c_1) / n_1。以降の時間は Rosner の定義どおり d_i / n_i)。そのため、対照が最初の時間に打ち切られると pC と pE が違います (4 人中イベント 1・打ち切り 1 で 0.25 でなく 0.5)。rStats.js は d_1 / n_1 を使い、ほかの行、delta、イベント表は R と同じです。 | R: powerSurvEpi; R の誤り: 確定 |
| D1597 | 1.49.2 | 負の r の WebPower の `wp.correlation` | (`wpCorrelation`, 1.49.2): \|r\| をとるので、`rho0` が 0 以外だと r = −0.3 の検出力が 0.3 の値になり、r を解くと失敗します。rStats.js は符号を保ちます (n = 50、`rho0` 0.2: −0.3 で検出力 0.944、0.3 で 0.114)。 | R: WebPower; R の誤り: 確定 |
| D1598 | 1.49.2 | 帰無のオッズ比が 1 でない `powerPaired2x2` | : exact2x2 は裾を `pb` と `pc` の大小で決めます。rStats.js は `pb` と、`pc` に帰無のオッズ比を掛けた値の大小で決めます。 | R: exact2x2; R の誤り: 確定 |
| D1599 | 1.49.2 | 真の差が帰無の側にあるときの標本サイズ | (`epiSssupb`、`epiSssupc`、`epiSsequb`、`epiSsequc`, 1.49.2): epiR は有限の人数を返します (検出力は 1 に近くなります)。rStats.js は非劣性と同じくエラーにします。優越性の検出力は、優越と結論する確率です。epiR は反対向きの棄却も加えます (ずっと劣る治療で 1 に近く、マージン上で α の 2 倍)。 | R: epiR; R の誤り: 確定 |
| D1606 | 1.49.2 | 片側で `sig.level` が 0.5 を超える `pwr.r.test` | (`pwrRTest`, 1.49.2): pwr は臨界の相関を正の平方根にとるので、1 − `sig.level` の検出力になります (r = 0、水準 0.9 で 0.1004。検出力は水準に等しいはず)。rStats.js は符号を保ち (n = 30 で 0.899)、pwr が必ず停止する水準の逆算もできます。 | R: pwr; R の誤り: 確定; 報告: R127 |
| D1683 | 1.49.2 | `powerPropTest` の未知の割合 | : [0, 1] の中の根を返します。既知の割合の通常の側にあればそれを、なければ反対側のものを R の警告つきで、どちらにもなければエラーです。R は警告なしに p1 = 1.0154 を、また p2 = 1.0937 を返すことがあります。 | R: R 本体; R の誤り: 確定 |

<a id="r-bug-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0135 |  | psych の `omega` (minres) で独自因子分散が下限 0.005 に張り付く場合 (Heywood) | **R:** `fa` は L-BFGS-B に、非対角の目的関数ではなく、対角を含めた残差の二乗和の勾配を渡す。2 つの最小は内点では一致するが下限では一致せず、最小より高い点で、多くは convergence 0 で止まる (テストの例では 0.5%〜3.4% 高く、独自因子分散は最大 0.05 ずれる)<br>**rStats.js:** その点から目的関数そのものの勾配で L-BFGS-B を続け (factr 1e3)、最小に届く。下限に張り付かなければ psych と同じビット | R: psych; R の誤り: 確定; 報告: R026 |
| D0136 |  | 項目の相関行列が特異な場合の psych の `alpha` (同じ項目の重複、ほかの項目の和の項目、項目数が被験者数以上。Issue #468) | **R:** G6 を `smc` から求める。擬似逆行列と [0, 1] への切り詰めで、残りの項目で完全に予測できる項目の SMC が 1 でなく 0 になる。同じ項目 2 つで G6 0.5、a = b と c で 0.712 (R² からは 0.956)、項目数が被験者数より多いと負の値 (以前の rStats.js はエラーで、raw・std の alpha も返さなかった)<br>**rStats.js:** 各 SMC を lm(x_i ~ x_-i) の R² (R の QR、tol 1e-7) で求める。G6 は 1 と 0.956。行列が特異でなければ以前どおり逆行列から求める (psych と同じ値。ただし項目がほぼ従属なときは、psych の `Pinv` が小さい特異値を切り捨てるので違う)。項目数が被験者数以上なら、中心化した項目は高々 n - 1 次元に入るので、どの項目も残りで完全に予測でき、G6 は常に 1 になる (標本の上では正しいが、情報はない) | R: psych; R の誤り: 確定; 報告: R026 |
| D1069 | 1.35.0 | 点の少ない "PaBaLarge" の mcreg | : Passing-Bablok の順位区間が定義されない所で、mcr の階級版は数え上げの外を読み、意味のない限界を返します (4 点で、傾き 0.991 に対して傾きの区間 [-0.566, -0.340])。rStats.js は "PaBa" と同じく -Inf と Inf を警告とともに返します。 | R: mcr; R の誤り: 疑い |
| D1677 | 1.49.2 | promax 回転の回帰の得点 | (`factanal`、1.49.2): 回転した因子の相関を入れた Thomson の得点です。R は相関を入れないので、因子から Bartlett の得点より離れます (平均二乗誤差 0.437 と 0.256。相関を入れると 0.198)。 | R の誤り: 確定; 報告: R089 |

<a id="r-bug-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0893 | 1.29.0 | てこ比が 1 の行 | (観測が 1 つの因子の水準): その sigma(i) は rStats.js では s です。R は残差 0 を削除の公式に入れたsqrt(d / (d - 1)) s を返しますが、その行を除くと係数も 1 つ消え、残差平方和も自由度も変わらないので、除いた残差標準偏差はs です (sigma の定義。R のヘルプはこのような行を NaN としますが、R の出力はそれとも違います)。ほかの測度は R と同じです (dfbeta・dfbetas は 0 (残差自由度がなければ dfbetas は NaN。1.34.0)、dffits・covratio・rstudent・Cook の距離は NaN、印は R の NA の代わりに `null`)。 | 一般化線形モデル; R: R 本体; R の誤り: 確定; 報告: R045 |
| D1595 | 1.49.2 | `Error()` のある `aov` の `offset()` | (`aov`, 1.49.2): rStats.js は `Error()` がないときと同じく、応答から offset を引きます。R の `aov` は警告なしに無視します。 | R: R 本体; R の誤り: 確定 |
| D1671 | 1.49.2 | 重みが等しくない loess | : one.delta と two.delta、したがって s・標準誤差・`anovaLoess` の F は重みつき平方和に対応し、span がとても大きいとき s は `lm` の sigma になります。R のものは重みのない作用素のものです (1.0549 のところ s が 1.0447)。当てはめと enp は R と同じです。 | 平滑化; R: R 本体; R の誤り: 確定; 報告: R093 |
| D1697 | 1.49.2 | Mauchly の検定の p 値 | (`mauchlyTest`・`aovEz`、1.49.2): 展開の第 3 項は 3p (p は検定する次元) です。R は測定の数の 3 倍を使うので、同じ仮説を対比で検定すると別の p になります。見つかった p の変化は最大 1.7e-3 で、測定が 2 つか 3 つなら変わりません。 | R の誤り: 確定; 報告: R087 |
| D1722 | 1.52.1 | 誤差の平方和が 2 つ等しいときの一般化イータ二乗 | (`aovEz`、対象者内の 1 因子): 分母には、対象者の平方和と誤差の平方和が両方入ります。5 人で平方和が 0.4 (因子)・5.6 (対象者)・5.6 (誤差) のとき、値は 0.4 / 11.6 = 0.0345 です。afex 1.5.1 の `aov_ez` は 0.0667 = 0.4 / 6.0 で、等しい平方和を 1 度しか数えていないように見えます。 | R: afex; R の誤り: 疑い; 報告: R129 |

<a id="r-bug-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0087 |  | IRLS のステップで deviance が増える `glm` (すべての重みが 1000 の binomial の `y ~ x`) | **R:** `glm.fit` はそのステップを受け入れる。deviance は 7564、89255、144175 と進んでそこで止まり、係数 1e15 で「収束」(最大は 4956)<br>**rStats.js:** deviance が相対 epsilon (既定 1e-8) 以上増えるあいだステップを半分にする (glm2 の規則)。重み 1 と同じ最大に届く。警告 "step size truncated due to increasing deviance" | R の誤り: 確定; 報告: R021 |
| D0101 |  | 重み 0 の行がある gaussian `glm` の `AIC` | **R:** Inf。family の `aic` がその行の重みの log(0) を取り、n にも数える<br>**rStats.js:** その行は尤度に入れない (すべての family)。その行を除いた当てはめの AIC と同じ (重み 1, 1, 1, 0 で 5.84) | R の誤り: 確定; 報告: R022 |
| D0102 |  | 残差自由度のない `residuals(glm, "deviance")` | **R:** すべての行で 0。収束していない当てはめでも 0 (deviance 0.34 で残差 0)<br>**rStats.js:** 各行の寄与から計算する。二乗和が deviance になる (収束した飽和モデルでは丸めの残り) | R: R 本体; R の誤り: 確定; 報告: R023 |
| D1406 | 1.42.0 | 尤度の最大点から離れる theta.ml の Newton 法 | (`thetaMl`・`glmNb`、1.42.0): MASS の theta.ml は n / Σ w (y/mu − 1)^2 から始め、尤度を確かめずに Newton 法の一歩を重ねます (最大点を越えた一歩もそのまま使い、負の theta は絶対値に置き換えます)。theta の尤度が内側の極大と Poisson 極限の 2 つの極大を持つとき (平均が大きく散らばるデータ)、一歩で反対側へ飛び、極限へ登り続けることがあります。y = 1, NA, 0, 3, 14、x = 1.519, −0.933, 0.44, 1.394, 0.27 の poisson の当てはめでは、`theta.ml(fit)` は警告なしに 3.36e8 を返します (対数尤度 −13.359。最大点 0.904 では −9.647)。0 の多いデータで glm.nb は 344446 (Poisson の当てはめ) を返し、最大点は0.113 です。ほかに "iteration limit reached" つきの 1e-20 や 1e250、0 の中に 1 つだけ 1e6 がある計数で根 0.006626 に対して 2.3e20もあります。rStats.js は log(theta) の格子で極大をすべて求め、尤度の最も高いものを返します (glmNb はモーメント推定からも始め、Poisson の当てはめとも比べます)。また `theta.ml(fit, limit = 1)` は "object 'i' not found" で失敗します。 | R: MASS; R の誤り: 確定; 報告: R071, R074 |
| D1408 | 1.42.0 | 逸脱度が dfr に届かないとき 0 を返す theta.md | (`thetaMd`、1.42.0): 過分散がない (Poisson 極限での逸脱度が dfr より小さい) と方程式「逸脱度 = dfr」に根はなく、Newton 法の一歩は上へ進みます (応答がすべて 3 の 40 行、dfr 38 で 1.49, 7.33, 30.9, …, 4.4e12)。1e12 付近で逸脱度の項が桁落ちして一歩の符号が変わり、R は反対の端の 0 を "estimate truncated at zero" とともに返します。R のtheta.md は平均 1e12 で 6e-3 ずれ、1e16 からは誤ります (0.01167 に対して 0.00208)。rStats.js はそこで Infinity を返し (theta.mm と同じ。過分散がない旨の警告つき)、ほかでは根を最後の桁まで求めます。 | R: MASS; R の誤り: 確定; 報告: R073 |

<a id="r-bug-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1167 | 1.35.1 | maxit が 0 または負の Nelder-Mead と CG | (`optim`、`mle`; 1.35.1): R の par は設定されないメモリ (1.36e-312、−1.5e-323、または以前の呼び出しが残した値) で、ヘッセ行列はそこでとられます。rStats.js は歩みを進めず、R の回数、収束、メッセージとともに開始値を返します。 | 数値計算; R: R 本体; R の誤り: 確定 |
| D1263 | 1.35.1 | scaleFix が true のときの geeglm | (`geeglm`, 1.35.1): geepack の scale.fix = TRUE は、そのヘルプページに反して、scale.value が何であっても尺度を開始時の glm の Pearson のモーメントに固定します。rStats.js は scaleValue に固定します (scaleValue を geepack が固定した尺度に設定すると、両者は一致します)。 | R: geepack; R の誤り: 確定 |
| D1296 | 1.35.1 | 重み付きの rq の rho | (`rq`, 1.35.1): R は、最小化している重み付きの目的関数ではなく、解でのチェック損失の重みなしの和を報告します (ヘルプ: "the value(s) of objective function at the solution")。rStats.js は重み付きの目的関数を報告します。 | R の誤り: 確定 |
| D1648 | 1.49.2 | ジャックナイフの標準誤差の当てはめの `geeAnova` | (`stdErr` が "jack"・"j1s"・"fij"、1.49.2): どの行もその当てはめの共分散を使います。geepack の `anova(fit)` はサンドイッチの共分散を使いますが、`anova(a, b)` は当てはめの共分散を使います。 | 線形モデルと分散分析; R: geepack, sandwich; R の誤り: 確定; 報告: R120 |

<a id="r-bug-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1051 | 1.35.0 | 分散パラメータのある family のブートストラップの標準偏差 | (`method: "boot"` の `confintGlmer`、1.35.0): lme4 の `confint(method = "boot")` の既定の統計量は、Gamma・逆ガウス・gaussian の glmer の変量効果の標準偏差に sigma を掛けます (θσ。R の `.sig01` の区間は θσ のもので、R 自身の反復から確認)。`VarCorr` は θ を返し、`simulate` は u ~ N(0, I) で b = Λ_θ u を引きます。rStats.js の統計量は θ (当てはめの `varCorr`) です。 | R: lme4; R の誤り: 確定 |
| D1053 | 1.35.0 | 二項分布の cbind() の応答で newdata を与えた simulate | (`simulateGlmer`、1.35.0): lme4 は試行回数を newdata ではなく当てはめから取ります (当てはめの 56 行で試行回数をすべて +5 した newdata: シミュレーションした対の和は当てはめの試行回数。9 行では当てはめの 56 個を警告 "longer object length is not a multiple of shorter object length" 付きで使い回します)。rStats.js は newdata のものを使います (応答の 2 列の和。当てはめの重みを列名で与えた場合はその列、それ以外は 1)。 | R: lme4; R の誤り: 確定 |
| D1093 | 1.35.1 | ランク落ちの L と 0 でない右辺での lmerTest の contest | (`lmerContest`, 1.35.1): lmerTest は回転した推定値 P'Lβ を P'rhs ではなく右辺そのものと比べるので、整合する仮説を 2 回書くと (L = rbind(l, l)、rhs = c(2, 2)) F は 254.6 になり、1 行では 179.4 になります (lmerTest は "Contrast is rank deficient and test may be affected" とも警告します)。`lmerContest` は 1 行の検定を返します。 | R: lmerTest; R の誤り: 確定 |
| D1096 | 1.35.1 | スカラーの変量項が 1 つの ordinal の clmm は loglog と cloglog のリンクを入れ替える | (`clmm`, 1.35.1): 標準偏差が 0 付近のとき、リンクが "loglog" の R の clmm は cloglog モデルの対数尤度を 8 桁まで返します (逆も同じ)。その clm と、変量項が 2 つの clmm は正しいです。`clmm` は指定したリンクで当てはめます。 | R: ordinal; R の誤り: 確定 |
| D1105 | 1.35.1 | 2 つの変量項のうち最初を残す re.form での simulate と bootMer | (`simulateLmer`、`bootMerLmer`; 1.35.1): re.form が ~ (1 \| S) の y ~ A + (1 \| S) + (1 \| I) では、lme4 は 2 番目の項の効果を最初の項の θ で生成します (I の 2.223 に対して 0.507 なので、その乱数は rStats.js の 0.228 倍)。rStats.js は各項自身の θ を使います。 | R: lme4; R の誤り: 確定; 報告: R138 |
| D1567 | 1.47.0 | 重み 0 の行のある lmer | (`lmer`; 1.48.0): 重み 0 の行は残差の分散が無限大で、情報を持ちません。rStats.js はその行を尤度から除きます: 推定値・対数尤度・検定はその行のない当てはめと同じです (当てはめ値と残差はその行にも出し、`nObs` は正の重みの行を数え、`dataUsage` は "zeroWeight" と記録します)。lme4 2.0.6 はその行を白色化した系のゼロの行として n に数えるため、推定値が変わり (experiments/w148/b3/01-lmer-weights.R のデータで θ は行のない当てはめの 2.915 に対し 3.954、σ は 0.647 に対し 0.566)、対数尤度は -Inf になります。 | R: lme4; R の誤り: 確定 |
| D1568 | 1.47.0 | 重みつき lmer の simulate | (`simulateLmer`; 1.48.0): rStats.js はモデルのとおり行 i の残差を標準偏差 σ / √w_i で引きます。重み 0 の行は NaN です。lme4 2.0.6 は重みが 1 であるかのようにすべての行で σ を使います (experiments/w148/b3/02-lmer-weights-downstream.R の 4000 回の模擬の標準偏差は重み 1 のものです)。乱数は R の列を使うので、重みが 1 の行の値は R と同じです。パラメトリック・ブートストラップ (`bootMerLmer`、method boot の `confintLmer`) もこれに従います。 Gamma と gaussian の `simulateGlmer`、パラメトリックな `bootMerGlmer`、`confintGlmer` のブートストラップも同じです (分散パラメータ σ² / w_i、1.49.2)。これらでの R の挙動は確かめていません。 `newdata` を渡すとき、重みの列のある当てはめでは `newdata` にもその列が要ります (1.49.2)。lme4 はここでも重みを無視します。 | R: lme4; R の誤り: 確定 |
| D1569 | 1.47.0 | 重みつき lmer のプロファイル | (`confintLmer`、method profile; 1.48.0): lme4 2.0.6 の重みつきの当てはめの固定効果のプロファイル区間は誤っています: 切片は NA で、ほかは Wald 区間よりずっと狭くなります (x: Wald の [-0.836, 0.746] に対し [-0.056, 0.057])。分散パラメータの区間は rStats.js と一致します。rStats.js の限界は重みつきのモデルのものです: 各限界で係数をそこに固定した R 自身の当て直し (offset で、列を除く) の ML の逸脱度は、推定値での逸脱度 + qchisq(0.95, 1) に 1e-10 まで一致します (experiments/w148/b3/05-profile-weights-check.R)。 | R: lme4; R の誤り: 確定 |
| D1570 | 1.47.0 | 重みつき lmer の Kenward-Roger | (`ddf: "Kenward-Roger"` の `lmerSummary`・`lmerAnova`・`lmerContest`、`kenwardRoger`、lmer の当てはめの emmeans の既定の df; 1.48.0): rStats.js は重みつきのモデル V = σ² W⁻¹ + Z G Z' の Kenward と Roger の量を計算します (白色化で変わらないので、白色化したデータを式で書いた重みなしの当てはめのものと一致します。test/lmerWeights148.test.ts)。重みつきの当てはめでの pbkrtest の値 (lmerTest と emmeans から) は、これとも、重みを除いた V のものとも、重みを分散とみなしたものとも違います (experiments/w148/b3/04-kr-weights-hypothesis.mts。たとえば切片の df は 10.73 に対し 17.04、Satterthwaite は 10.77)。仮説 2 つで未解明です。重みがない (offset だけの) ときは rStats.js の値は pbkrtest と一致します。 | 推定周辺平均; R: emmeans, lmerTest; R の誤り: 確定; 報告: R142 |
| D1576 | 1.47.0 | 交互作用のある共変量の lmerTest の Type II 検定 | (y ~ x * A + (1 \| S) の `type: "II"` の `lmerAnova`; 1.48.0): lmerTest 3.2.1 の x の検定は x の尺度で変わります。x を 2^-20 倍 (約 5e-6) にすると Sum Sq は 14.34 になり、もとの尺度では 45.74 です (別のデータでは 0.0065 と 1601.26)。A と x:A の行はどちらの尺度でも同じで、当てはめも同じです (experiments/w148/b3b/03-nagq-weight0-typeII.txt)。係数についての仮説の F 検定は x の単位によらないはずです。rStats.js はどの尺度でも、もとの尺度の x の検定を返します。 | R: lmerTest; R の誤り: 確定; 報告: R143 |
| D1580 | 1.47.0 | newdata なしで se.fit つきの変量部分の予測 | (行の欠けた当てはめの `randomOnly: true` と `seFit: true` の `lmerPredict`; 1.48.0): lme4 2.0.6 の se.fit はデータの行ごとに 1 つ (欠けた行も含めて 24) で、fit は使った行ごとに 1 つ (23) です (fuzz1351-mixed-w148)。rStats.js はどちらも使った行ごとに 1 つ返します。 | R: lme4; R の誤り: 疑い |
| D1753 | 1.52.1 | 止まった `glmer` が、渡したデータのオフセットを書き換える | lme4 2.0-6 の `glmer(..., offset = o)` が罰則つき IRLS のエラーで終わると、渡したデータフレームの列 `o` が、何の知らせもなく別の数になります (0.18 が 671.13 になった例)。その後の当てはめはこの値を使うので、前もって取った写しでは収束するモデルも止まります。成功した当てはめと、式の中の `offset(o)` では、データは変わりません。rStats.js は入力を変えません。 | R: lme4; R の誤り: 疑い; 報告: R139 |

<a id="r-bug-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0631 |  | `id` のある区切りの時刻と survival 3.8-12 より前の版 | 計数過程データで `id` を指定したとき、同じ被験者の次の行が始まる時刻で終わる行は、打ち切りでも曲線の時刻でもありません。survival 3.8-12 (R 4.6.2) と同じです。それより前の版は、その時刻をイベントも打ち切りもない行として残すことがありました (R 4.5.2 の survival 3.8.3 では各層の最初の区切りの時刻)。survival の NEWS は、曲線は変わらない小さな誤りとしています。 | R: survival; R の誤り: 確定 |
| D0633 |  | ロバストな Fleming–Harrington 信頼限界 | `ctype` は `stype: 1` の曲線を変えないので、頑健分散のとき `stdErr` は微小ジャックナイフの値で、限界はどの `stype`・`ctype` でも `ctype: 1` のものです。R 4.6.2 は `ctype: 2`・`stype: 1` で生存率の尺度の `std.err` を `logse` TRUE のまま返し、log S の標準誤差とみなして対数尺度の限界を作ります (同じ曲線で下限が 0.39427 でなく 0.46960)。rStats.js も 1.49.1 まで同じで、さらに `stdErr` に S をもう一度掛けていました。 | R: survival; R の誤り: 疑い; 報告: R101 |
| D0866 | 1.26.0 | coxme の疎な近似は既定で R と同じです | (`sparse: [50, 0.02]`)。50 水準以上の最初のランダム項で、行の 2 % 以下の水準どうしの切片の情報行列の要素を 0 とするので、IPL と推定値は R の近似の値になります (rats の 100 腹: 分散1.3174、厳密には 1.3530)。`sparse: false` で厳密な Laplace 近似です。1 つだけ違いが残ります: 疎な水準を持つ相関のある最初の項 (切片と傾き) の罰則付き df (R 60.0852、rStats.js 60.2998)。R の分散行列と罰則から R の中で同じトレースを計算すると 60.2998 で全桁一致するので、この場合の R の df は R 自身の分散行列から出ていません (密な当てはめと疎な切片では一致)。coxme のソースを外部で調べた結果も、疎な表現でのトレースの計算のバグと判断しています。rStats.js はトレースの値のままです (それに伴い R の罰則付きの p 値・AIC・BIC も違います)。IPL・vcov・係数は一致します。 傾きのある項では、疎な水準の切片を共変量の平均でとるので (1.49.2)、当てはめは共変量の原点によりません。R は 0 でとります (傾きの標準偏差は x、x + 3、x + 6 で 0.2258、0.3812、0.2038。厳密には 0.225)。 | R: coxme; R の誤り: 確定; 報告: R004 |
| D1010 | 1.34.1 | x2 が定数 (またはリスク集合の中で情報がない) の `coxph(Surv(t, s) ~ x1 + x2)` で、fit が反復切れになるとき (x1 が事象を順に並べる) | **R:** x2 の係数を 0 とし、尤度比・スコア・Wald 検定の自由度に数える (1 でなく 2)。fit が収束すれば NA で、数えない<br>**rStats.js:** 収束してもしなくても NaN で、数えない | R: survival; R の誤り: 確定 |
| D1014 | 1.34.1 | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))` の頑健なスコア検定 | **R:** 初期値でのスコア残差に offset を含めない (1.34.1 の照合の例で 4.8034。rStats.js で offset を除くと 1e-15 まで同じ)。スコア検定・尤度比検定・当てはめは offset を含む<br>**rStats.js:** スコア検定と同じく offset を含める (4.7593) | R: survival; R の誤り: 確定 |
| D0644 | 1.35.0 | cengroup のある crr の分散 | (1.35.0。それまでは `cengroup` を拒否): cmprsk は打ち切りの群の項で、微分するリスク集合の平均にその群自身の失敗だけを数えます (群の q を、時点 u の群の失敗数 d_g(u) で合計。crr の var から 9 つのデータで 4e-16 まで再現)。失敗時点でのスコアのリスク集合の平均は、失敗の群によらず、その群の競合イベントの重みを通じて群の打ち切り曲線に依存するので、線形化にはすべての失敗 d(u) が要ります。rStats.js は d(u) を使います。1 群のとき、または群の時間が交わらないとき両者は一致し、fixture のほかの件では 0.03% から 1.5% 違います。係数ほかは cmprsk と同じです。 | R: cmprsk; R の誤り: 確定 |
| D1357 | 1.35.1 | 時刻が欠測の行の survSplit の event | (`survSplit`, 1.35.1): R のそこでの event は 0 であるか、同じ呼び出しでも呼び出しごとにその行の status になります。rStats.js は status を保ちます。 | R: R 本体; R の誤り: 確定 |
| D1360 | 1.35.1 | tmerge の cumevent とオプション | (`tmerge`, 1.35.1): R の cumevent は、対象者の開始時点以前の事象を数えますが、そのヘルプページでは破棄されるとあります (event() は無視します)。また、最初の呼び出しで tstart または tstop の名前を変えたデータへの、options = list() を指定した後の呼び出しは停止します ("id2 and y2 have different lengths")。rStats.js はそれらの事象を除外し、呼び出しを受け付けます。 | R: R 本体; R の誤り: 確定 |
| D1525 | 1.47.0 | 観測されたどの時点よりも前の予測時点での survivalROC | (`survivalROC` の `method: "KM"`; 1.47.0): survivalROC はその時点の生存率として、最初の観測時点が事象ならそのあとの Kaplan-Meier の生存率を返します (時点 1〜6 がすべて事象で predict.time 0.5 のとき Survival 0.833 = 5/6、TP は 1, 0, …、FP は 1 未満)。最初の時点が打ち切りなら 1 です。その時点までに事象は起きていないので、rStats.js の生存率は 1、TP は 0/0 (NaN)、FP は切断値を超える全マーカーの割合です。experiments/w147/w3/27-survroc-early.R。 | R: survival, survivalROC; R の誤り: 確定 |
| D1609 | 1.49.2 | `tt()` のある `coxph` の頑健分散 | (`coxph`, 1.49.2): `robust: true` か整数でない重みで `cluster()` がないとき、rStats.js はサンドイッチを対象者ごとに和をとります。R はイベント時刻で分割した行を独立として和をとります (重みつきの既定の se は 0.2888 と 0.1921。対象者ごとでは 0.3066 と 0.2200 で、R も `cluster(id)` をつけるとこの値)。 | R: sandwich; R の誤り: 確定; 報告: R144 |
| D1610 | 1.49.2 | `coxph` の重みつき偏差残差 | (`weighted: true` の `type: "deviance"` の `coxphResiduals`, 1.49.2): rStats.js は重みなしの残差の √w 倍で、2 乗の和が重みつきの逸脱度になります。R は偏差の式にマルチンゲール残差の w 倍を入れます: 打ち切りの行は同じ値、イベントの行は別の値で、それが 1 を超えると警告つきの NaN です。 | R の誤り: 確定 |
| D1696 | 1.49.2 | 頑健な分散の曲線の se(rmean) | (`survfit`、1.49.2): 制限つき平均の標準誤差は、曲線のものと同じく (無限小) ジャックナイフのものです。survival のものは頑健ではありません。 | R: survival; R の誤り: 確定; 報告: R100 |
| D1758 | 1.52.1 | `strata()` で尺度を分けた `survreg` が、警告なしに最大から遠い所で終わることがある | 35 行のふつうのデータ (時間は 1〜56、共変量 1 つ、層 2 つ、Weibull) で、survival は対数尤度 -1584.5、片方の層の尺度 2.8e-151、標準誤差 1e-107 前後を返します。式どおりに書いた尤度の最大は -83.477 (尺度 0.292 と 1.152) で、rStats.js と一致します。この値から始めれば survreg もそこに留まります。survreg の推定値での尤度は 0 (対数は負の無限大) です。D1300 も見てください。 | R: survival; R の誤り: 疑い; 報告: R145 |

<a id="r-bug-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0962 | 1.34.0 | 平均 0 の研究がある `sm: "ROM"` の `metacont` と `sm: "MLN"` の `metamean` | meta はその研究に TE -Inf・重み 0 を与えますが、k には数えます。Q の自由度と tau2 はその研究を除くのに、予測区間の自由度 (k - 1)、Hartung-Knapp の自由度と尺度 (k - 1 で割る)、部分群の df.Q.w は数え、trimfill は止まります ("NA/NaN/Inf in foreign function call")。rStats.js はその研究を k に数えない (k が 1 少ない) ので、予測区間と Hartung-Knapp の区間はその研究を除いたメタ分析のものになります (Q・tau2・併合値は R と同じ)。 | R: meta; R の誤り: 確定; 報告: R064 |
| D1025 | 1.34.1 | `rma(yi, vi, mods = x, intercept = FALSE)` | **R:** QE がモデルの Pearson 残差の二乗和にならない: yi = (0.7372, 0.2152)、vi = (0.02769, 0.03306)、x = (1.38, −2.21) で 0.2368 (当てはめ値 b x、b = 0.10325 の残差では 18.719)。QEp・I2・H2 と QE に基づく推定量 (DL・HS・HSk) もずれる (残差が大きいのに tau2 0)<br>**rStats.js:** QE = sum((yi − x b)² / vi) = 18.719 (R 自身の Pearson 残差の二乗和) | R: R 本体; R の誤り: 確定 |
| D1064 | 1.35.0 | GEN の 1 列の rma.mv の AIC | (`rmaMv`、1.35.0): rmaMv は推定したパラメータを数えます。metafor は 1 列の GEN の項 (<code>~ 0 + x &#124; outer</code>) で 1 つ多く数えます (p = 2・tau2 固定で 3)。 | R: metafor; R の誤り: 確定 |
| D1496 | 1.47.0 | 度数が欠測のときの meta の Mantel-Haenszel 推定値 | (`metabin`・`metainc`、1.47.0): meta の Mantel-Haenszel の和は、和ごとに欠測の項を除くので、一方の群の度数だけが欠測の研究 (他方の群の度数と標本の大きさまたは時間はある) はもう一方の和に残ります。`metabin(e1 = c(12, NA, 20, 5, 15), n1 = c(100, 80, 150, 60, 120), e2 = c(18, 10, 25, 9, 14), n2 = c(100, 85, 150, 62, 118))` の共通効果の対数リスク比は k = 4 で -0.37595 ですが、残りの 4 研究だけの metabin は -0.23881 です。e1 がすべて欠測なら推定値は -Inf です。metainc も同じです (IRR と IRD)。このときその研究の共通効果の重みはもう一方の和の項 (時間が欠測なら NA) で、Q.Cochrane の Q、metainf (e1[3] が欠測のとき、1 番目の研究を除いた値が -0.715。使った研究だけなら -0.147)、metacum にも誤りが及びます。rStats.js はその研究を両方の和から除きます。推定値は欠測のない研究だけの meta の値 (-0.23881) で、その研究の重みは 0 です。experiments/w147/w1num2/01-meta-missing.R、experiments/w147/w1num2/01b-meta-mh-subsets.R。 | R: meta; R の誤り: 確定 |
| D1518 | 1.47.0 | 切片のない rma: yi を中心化したかのような Q_E と τ² | (`rma` の `intercept: false`; 1.47.0): metafor の rma は切片のないモデルの係数を推定しますが、残差の異質性の検定 QE と τ² (DL・REML・ML・PM・SJ。weights = 1/vi でも) は yi − mean(yi) のものです。yi に定数を足しても変わらず (切片のないモデルなら変わるはず)、QE は lm(yi − mean(yi) ~ 0 + x) の重みつき残差平方和に等しくなります (モデルのものは 55.83 のところ 33.47)。外れた推定値を含む fuzz の例では metafor の REML の τ² は 1716.3 で、metafor 自身の制限つき対数尤度は rStats.js の推定値 1879.7 のほうが高くなります。rStats.js は与えたモデルを当てはめます。experiments/w147/w3/20-rema-outlier.R、20c-rema-qe.R、21-rema-shift.R。 | R: metafor; R の誤り: 確定; 報告: R123 |
| D1691 | 1.49.2 | 原点を通る回帰で推定値がすべて等しい場合 | (`intercept: false` の `rma`、1.49.2): Q_E は残差平方和です (例で 1.6667)。metafor は Q_E 0、p 1、τ² 0 を返します。 | R: metafor; R の誤り: 確定; 報告: R123 |

<a id="r-bug-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0845 | 1.24.0 | 同等性の検定の mvt は統計量の相関を使います | (R の誤りは模倣しません)。`delta` と `side` 0 の統計量は (\|Q − θ₀\| − δ)/SE で、境界の近くでは s_j (Q_j − θ_j)/SE_j (s_j は Q_j − θ₀ の符号) のようにふるまうので、相関は s_i s_j ρ_ij です。R は推定値の相関ρ_ij を使い、ρ_ij > 0 で符号が違うときに調整した p 値が小さくなりすぎます (族ごとの第一種の過誤率を守れません)。推定値の符号がそろっていれば同じです (符号の違う 2 つの対比で R は 0.0027574、rStats.js は 0.0025922)。符号は推定値のもので (プラグイン)、θ₀ の近くではデータで変わり、p 値もそれに伴って変わります。 | R: equivalence; R の誤り: 確定; 報告: R003 |
| D1548 | 1.47.0 | clm の emtrends | (`emtrends`; 1.47.0): emmeans の mean.class の傾きは、尺度のモデルがなくても、項の順番によって誤ります。`y ~ x * B` では 1 行だけで 45.41、同じモデルの `y ~ B * x` では差分商どおりの 0.1598 と 0.1975 です (experiments/r-bug-report/emtrends.R)。尺度のモデルがあるとき、emmeans の latent・linear.predictor・mean.class のモードの傾きは、自身の `emmeans` の x0 と x0 + h (`at`) での値の差分商になりません: あるデータで mean.class の傾き−22.7、32.4、−28.2 (標準誤差 18〜65) に対して差分商は −0.0033、0.34、0.23。latent と linear.predictor では尺度のモデルの因子のどの水準にも最初の水準での傾きを返し、平均したのは尺度のモデルの因子なのに注記は傾きの変数を挙げます("averaged over the levels of: x")。cum.prob・exc.prob・prob の傾きは差分商です。rStats.js の傾きはどのモードでも自身の `emmeans` の差分商で、emmeans のそれと一致します (尺度のモデルの因子で平均した linear.predictor は除く。そこでは平均そのものが違い、未解明)。experiments/w147/w4/13-emtrends-clm-scale.txt と 13b-emtrends-clm-scale-365.txt。 | R: emmeans, ordinal; R の誤り: 確定; 報告: R080, R081 |
| D1560 | 1.48.0 | 同じ呼び出しの regrid での emmeans のバイアス調整 | (`regrid`・`biasAdjust`・`sigma` を与えた `emmeans`・`refGrid`・`emmipData`; 1.48.0): emmeans は regrid で逆変換を調整し、さらに regrid した格子の要約のために `bias.adjust` と `sigma` を残すので、要約でもう一度調整します: poisson の当てはめで regrid "log"、bias.adjust、sigma 1.5 のとき、応答の尺度の率は調整なしの値の(1 + 1.5^2/2) の 2 乗倍です (3.312 に対して 14.956。1 回なら 7.038 で、後から emmeans 自身の `regrid()` をかけるとこの値です)。rStats.js は 1 回 (regrid のとき) だけ調整します。regrid で戻す変換がないとき (順序の格子の latent のモード) は、どちらも与えたsigma を残し、要約での新しい尺度の逆変換を調整します (0.2945 に対して 0.4748、同じ値)。experiments/w148/a1/10-emm-regrid-sigma.txt、c14-regrid-sigma.mts。 | 描画用のデータ; R: emmeans, ordinal; R の誤り: 確定 |

<a id="r-bug-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1594 | 1.49.2 | 処置や媒介変数から計算した項の `mediate` | (`mediate`, 1.49.2): rStats.js は `I(M^2)`、`I(X*M)`、`log(M)`、`poly()` などを、処置と媒介変数の設定値について計算し直します。mediation::mediate は観測値のままにします (実験のデータで d0 は 0.7366。手計算と R 自身の予測では 3.822)。式の `offset()` はエラーです。 | R: mediation; R の誤り: 確定 |
| D1708 | 1.50.0 | `coxphWeightit` の標準誤差 | (`coxphWeightit`): `vcov: "asympt"` は `WeightIt::coxph_weightit()` の 2.2.0 と (2e-10 まで) 一致し、2.1.0 とは違います。この分散には、Cox モデルのスコアを重みの母数で (したがって重みで) 微分したものが要ります。WeightIt 2.1.0 は、リスク集合に重みが付いているのに、重みをすべて 1 としたデータのスコア残差をそれに使っていました。WeightIt の NEWS は、これを 2.2.0 で直した誤りとして挙げています。比べた例では 2.1.0 の標準誤差が 0.1〜2.8 % 違います (試験のデータの ATE で 0.19822 に対し 0.19650)。rStats.js の値は、数値微分とも、各対象の数え方を少し変えて当てはめ直した結果とも一致します。エントロピーバランシングでは 2.1.0 も正しい微分を使い、rStats.js と 2e-8 で一致します。そのため、`ebal`・`ipt`・`cbps` の重みが同じになる ATT で、2.1.0 は 2 通りの標準誤差を出しました。係数と `"HC0"` は R と同じです。 | R: WeightIt; R の誤り: 確定 |

<a id="r-bug-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1198 | 1.35.1 | h も与えた複数の k での cutree | (`cutree`, 1.35.1): R のヘルプには k が h より優先されるとありますが、R は列を h で名づけ、その数が異なると停止します ("length of 'dimnames' [2] not equal to array extent")。rStats.js は k でのクラスターを返します。 | R: R 本体; R の誤り: 確定 |
| D1199 | 1.35.1 | 平方距離がオーバーフローするときの algorithm が "MacQueen" の kmeans | (`kmeans`, 1.35.1): 同順位、外れ値、1e294 付近の値があると R のメモリが壊れます (後の gc() が "unknown SEXP type" で停止。R068 として報告)。rStats.js の距離は尺度を保ちます。 | R: R 本体; R の誤り: 疑い; 報告: R068 |
| D1209 | 1.35.1 | 空の宣言された水準があり、すべての水準に事前確率を与える lda | (`lda`, 1.35.1): R はほかの水準の事前確率を再正規化せずに保ち (0.3、0.2)、判別次元を 1 つ多く当てはめます (2 群の当てはめでは 9.66 のところ、特異値は 7.67 と 0.236)。rStats.js は空でない水準の事前確率を再正規化します。 | R の誤り: 確定 |
| D1211 | 1.35.1 | nd が [0, 1) の ca と 1 次元の caCoord | (`ca`、`caCoord`; 1.35.1): R の ca は 1 次元を保ち (その 1:nd は c(1, 0) または 1)、補助点があると停止します ("non-conformable arrays")。rStats.js は次元を残しません (nd は 0 に切り捨てられます)。R の cacoord は、1 次元のスケーリングされた地図では座標をベクトルに落として停止します ("non-conformable arguments")。rStats.js は 1 列を返します。 | R: ca; R の誤り: 確定 |
| D1390 | 1.38.0 | 等しくない重みで値がすべて等しい Ckmeans.1d.dp | (`ckmeans`、1.38.0): 値がすべて同じとき、ただ 1 つの群の大きさが重みの和(17) でなく n × 最初の重み (n = 5、y = 4, 4, 2, 2, 5 で 20) になります。ほかのデータでは重みの和です。rStats.js は重みの和を返します。 | R: Ckmeans.1d.dp; R の誤り: 確定 |
| D1391 | 1.38.0 | 文字列の予測変数と laplace の naiveBayes | (`naiveBayes`、1.38.0): e1071 1.7.17 は条件つき確率を (度数 + laplace) / (n + laplace × 水準の数) で平滑化しますが、文字列の列 (因子でない) では水準の数を 0 とするので、ある級での確率の和が 1 を超えます (1.5 の例も)。因子と論理値は説明どおりです。rStats.js は文字列の列を、その異なる値を水準とする因子と同じに平滑化します。 | R: e1071; R の誤り: 確定 |
| D1393 | 1.38.0 | データの外に区切りを返す classInt の fisher | (`classIntervals`、1.38.0): 小さな値 (1e-5 程度、同順位・外れ値あり、largeN で標本化) で、classInt 0.4.11 の fisher は区切り 0, 5.0e30, -5.0e30, -5.7e-6, 3.8e-4 を返しました。順序が乱れ、データから遠く外れています。rStats.js は同じ標本の最適な区切りを返します。 | R: classInt; R の誤り: 確定 |
| D1400 | 1.38.0 | 1e300 や 1e-300 付近での classInt の bclust | (`classIntervals`、1.38.0): 1e300 付近では hclust が無限大の距離で 2 回止まり、R のメモリが壊れたまま残ります。後の `gc()` で R が abort します (x86_64 の R 4.6.2、classInt 0.4.11、e1071 1.7.17。classInt が渡す jitter した111 個の値では、e1071 の `bclust` 単独でも起きます。報告 R070。原因は class パッケージの `knn1` で、1e200 の値だけでも起きます)。1e-300 付近では距離が 0 になり、"bclust failed after jittering" で失敗します。rStats.js は区切りを返します。 | R: classInt, e1071; R の誤り: 確定; 報告: R070 |
| D1449 | 1.43.0 | 行列に na.omit・na.exclude を渡した MASS の lda | (`lda`、1.43.0): x かグループに欠測があると、`lda(x, grouping, na.action = na.omit)` と `na.exclude` は ("groups p q are empty" の警告の後に) "non-conformable arrays" で止まり、predict を通しても同じです。`na.fail` は "missing values in object"、既定は "infinite, NA or NaN values in 'x'" です。rStats.js の行列の形は "omit" と"exclude" で欠けた行を除き ("exclude" では埋め)、naAction なしと "fail" では R と同じエラーです。experiments/na143-review-probe2.R。 | R: MASS; R の誤り: 確定; 報告: R076 |
| D1529 | 1.47.0 | 能動変数より前にある mjca の補助変数 | (`mjca` の `supcol` と `lambda` "adjusted" または "Burt"; 1.47.0): ca パッケージは補助カテゴリの座標を、Burt 行列のその行の最初の J 列を J 個の能動カテゴリとの交差度数とみなして計算します。補助変数が能動変数より前にあると、その列には補助カテゴリ (自分自身も含む) が入るため、座標が誤ります (case 522: v2:b1 が (−0.211, 0.936)。同じデータで v2 を最後に置くと (−0.211, 0.120))。補助変数が最後にある場合、R の座標は rStats.js と一致します (`lambda` "indicator" については D1668)。rStats.js は順序によらず能動カテゴリの列を使います。experiments/w147/w3/30-mjca-supcol.R。 | R: ca; R の誤り: 確定 |
| D1558 | 1.48.0 | カテゴリの部分集合の mjca の indicator 分析 | (`lambda` "indicator" と `subsetcat` の `mjca`; 1.48.0): ca パッケージは全体の分析の特異値と慣性 (どの部分集合でも同じ) と、部分集合の分析の行の座標 (Greenacre と Pardo, 2006 の部分集合の行列の標準座標) を並べて返すので、出力が 1 つの分析になっていません。rStats.js はすべて部分集合の分析を返します (部分集合の行列の特異値と慣性)。experiments/w148/a1/09-mjca-subset.txt、c10-mjca-subset.mts。 | R: ca; R の誤り: 確定 |
| D1559 | 1.48.0 | カテゴリの部分集合の mjca の Burt 分析: 行 | (`lambda` "Burt" と `subsetcat` の `mjca`; 1.48.0): ca パッケージの行の座標は、部分集合のカテゴリについての sum_k z_ik a_k / (Q sv_d) です (a_k はその標準座標、sv_d は Burt の特異値。部分集合のカテゴリを持たない行は 0)。これは推移式から部分集合の中心化の項 sum_k c_k a_k / (Q sv_d) を除いたもので、その項は変数をまるごと選んだときだけ 0 です。部分集合の行列の標準の行の座標を各次元で定数だけずらした (中心化されていない) ものになり、同じ部分集合の indicator 分析の行とも違います。rStats.js は部分集合の行列の (中心化された) 行の座標を返します。特異値・慣性・列の結果は R と同じです。experiments/w148/a1/09-mjca-subset.txt (R の行を sum_k z_ik a_k / Q で割ると、すべての行と次元で 1 / sv_d)。 | R: ca; R の誤り: 確定 |
| D1616 | 1.49.2 | `mjca` の行の距離と慣性 | (`rowdist`、`rowinertia`, 1.49.2): rStats.js は行のカイ二乗距離と慣性を返し、和が全慣性になります。R の ca は質量で割らずに差の 2 乗の和をとり、√n で割ります (自分の主座標のノルムが 1.0488 のところが 0.1283)。 | R: ca; R の誤り: 確定 |
| D1636 | 1.49.2 | classInt の `fixedBreaks` | (`style: "fixed"` の `classIntervals`、1.49.2): 与えた区切りを `n` によらず使います。classInt は、既定の階級の数が異なる値の数に達すると、警告を出して捨てます。 | R: classInt; R の誤り: 確定; 報告: R114 |
| D1668 | 1.49.2 | `lambda` "indicator" の mjca の補助カテゴリ | (`mjca`、1.49.2): 主座標と相関は、同じ行をもつ能動カテゴリのものと同じです。ca パッケージは特異値をもう 1 回掛けるので、小さすぎます。 | R: ca; R の誤り: 確定; 報告: R111 |

<a id="r-bug-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0799 | 1.20.0 | `predictHoltWinters` | `predictHoltWinters` の乗法の区間: 季節の係数を巡回的にとります (R は固定の位置から読みます。R Bugzilla 19369)。 | R の誤り: 確定; 報告: R001 |
| D0800 | 1.20.0 | `stl` | `stl` の頑健化の重み: \|R\| の正しい中央値の 6 倍 (R は偶数の長さの一部で違う順序統計量をとります。R Bugzilla 19370)。 | R の誤り: 確定; 報告: R002 |
| D0801 | 1.20.0 | `forecastEts` | `forecastEts`: クラス 3 の減衰傾向の h = 1 と、ANA・MNA の区間の係数の季節の項を、模型の定義どおりにします。`ets` の減衰傾向の amse も同じです。forecast 9.1.0 (CRAN、2026-12-10; R008、R044) は 3 点ともそう計算します: その推定値で rStats.js の予測・区間・amse はtest/fixtures/ets.json のすべての当てはめで 1e-12 まで一致します (experiments/w147/w3/c57-ets-f91.mts。fixture は 9.0.2 のもの)。1.48.0 から test/fixtures/ets.json は 9.1.0 のもので、test/ets.test.ts はこの 3 点も照合します。 | R: forecast; R の誤り: 確定; 報告: R008, R044 |
| D0803 | 1.20.0 | `autoArima` | `autoArima` の段階的な探索は、最良の模型そのものの近傍から続けます (R は定数なしの ARIMA(0,d,0) の後、定数なしの近傍を飛ばします)。forecast 9.1.0 はそう探索します (LakeHuron の trace は rStats.js と同じ: test/autoArima.test.ts。候補 1 つが違う: D1556)。 | R: forecast; R の誤り: 確定; 報告: R013 |
| D0804 | 1.20.0 | `ocsbTest` | `ndiffs(test = "pp")` は 1 期前の水準を使う Phillips と Perron の統計量 (urca の ur.pp は今期の値を使います)。ラグの選び方を指定した `ocsbTest` は 0..maxlag を比べ、選んだラグを使います (forecast は 1 つ少ないラグを報告し使います)。そのため`nsdiffs(test = "ocsb", maxD = 2)` は R より 1 回多く差分を取ることがあります (1.34.0 の点検の例で 2 対 1。rStats.js はラグ 3、R はラグ 2)。forecast 9.1.0 はラグ 0..maxlag を比べて選んだものを使い、rStats.js と同じです (R007; test/stl.test.ts、test/options134.test.ts)。短い系列では代わりに止まることがあります (D1555)。 | R: forecast; R の誤り: 確定; 報告: R006, R007 |
| D0805 | 1.20.0 | `croston` | `croston` は最後の観測の後の状態から予測します。四半期の `easter(easterMon = true)` は各四半期に割り当てます。`holt(initial = "simple")` と `hw(initial = "simple")` の区間は模型の beta を使います (R は Holt-Winters の beta* を ets の分散に入れます)。季節調整のある `thetaf` は区間の端を季節に戻し、残差はy − 当てはめ値です。forecast 9.1.0 (CRAN、2026-12-10) は croston を最後の観測の後の状態から予測し、easter は四半期ごとの割合を返し、rStats.js と同じです (R009、R040; test/forecastSimple.test.ts)。1.48.0 から croston の当てはめ値は最初の需要まで (その時点を含む) 欠測で、9.1.0 と同じです (9.0.2 と以前の rStats.js は 0)。 | R: forecast; R の誤り: 確定; 報告: R009, R040, R041, R042 |
| D0807 | 1.20.0 | `meanf` | 欠測のある `meanf`: 区間に観測値の数を使います (R は長さを使います)。forecast 9.1.0 も同じです (R014): 1.48.0 から照合は一致します。 | R: forecast; R の誤り: 確定; 報告: R014 |
| D0923 | 1.32.0 | nextn | R は整数でない n を切り捨て (nextn(10.5) は n より小さい 10)、負の n に 1 を返し、互いに素でない因数では最小でない積を返します (nextn(91, c(2, 6)) は 128。96 = 6 x 2^4 のほうが小さい。R のヘルプにある例)。rStats.js は負や整数でない n と 2 未満の因数を誤りにし、最小の積を返します。 | R: R 本体; R の誤り: 確定; 報告: R053 |
| D0924 | 1.32.0 | convolve の "filter" | R は長さ 1 の y で値を落とし (convolve(1:4, 2, type = "f") が (2, 4, 6, 8) でなく (4, 6))、n = m = 1 とy が x より長いときに空のベクトルを返します。rStats.js は m <= n なら常に中央の n - m + 1 個を返し、m > n は誤りです。和は直接計算します (正確な 0 は 0 のまま。R の値は fft を通るので約 1e-15 の誤差)。複素数の入力は含めません。 | R: R 本体; R の誤り: 確定; 報告: R054 |
| D0929 | 1.32.0 | 欠測のある structTS | R の `loglik` は -0.5 (n / N)(sum log F + sum v^2 / F) - 0.5 N log(2 pi) で、前半が n / N 倍に膨らみます(欠測 3 個の Nile: -642.118、ガウスの値は -625.528)。rStats.js はガウスの対数尤度を返します (当てはめた分散は同じ: 目的関数は R のもの)。欠測がなければ両者は等しくなります。 | R: R 本体; R の誤り: 確定; 報告: R055 |
| D0933 | 1.32.0 | armaAcf と acf2Ar | R の ARMAacf は定常性を確かめず (ARMAacf(1.1) は 1 を超える 1.1^k)、lag.max = 0 で 2 個の値を返し、pacf = TRUEで lag.max = 0 だと R が異常終了します。acf2AR は正定値でない列も受け付けます (意味のない係数)。rStats.js: 非定常な AR 部分は誤り、lagMax 0 で [1] と空の pacf、偏自己相関の絶対値が 1 に達したら誤り。armaToMa は R と同じく確かめません。 | R の誤り: 確定; 報告: R057, R058 |
| D1164 | 1.35.1 | 制御を拒否する L-BFGS-B | (`optim`、`structTS`; 1.35.1): R の L-BFGS-B が目的関数を評価する前に停止する場合 (lmm が 1 未満で "ERROR: M .LE. 0"、"FACTR .LT. 0")、R の値は設定されないメモリ (約 0) で、StructTS の対数尤度はそれから作られます (−0.5 N log(2π)、定数だけ)。rStats.js は両方が停止する開始点での値を返します。 | 数値計算; R: R 本体; R の誤り: 確定 |
| D1233 | 1.35.1 | 観測が 1 つのときの相互相関 | (`ccf`、`acf`; 1.35.1): rStats.js では NaN (0/0) です。R は相互の項を正規化せずに残します (`ccf(3, 5, lag.max = 0)` は 0、`acf(cbind(3, 5), demean = FALSE)` の相互相関は 15)。 | R の誤り: 確定 |
| D1251 | 1.35.1 | h が 1 未満の fourier | (`fourier`, 1.35.1): rStats.js ではエラーです。R の行 n + 1 から n + h は逆順に数えます (h = 0 では行 n + 1 と n、h = −1 では 3 行)。 | R: R 本体; R の誤り: 確定 |
| D1252 | 1.35.1 | lambda·z + 1 < 0 での invBoxCox のバイアス調整 | (`invBoxCox`, 1.35.1): rStats.js の b (1 + fvar (1 − lambda) / (2 (lambda z + 1)²)) は、符号を保つ逆変換の Taylor 調整です。R は b^(2 lambda) で割りますが、その符号は 2 lambda が奇数のとき誤りで、小数のとき NaN です (lambda 1.5、z = −3: R は −2.3287、rStats.js は −2.2817、調整なしは −2.3052)。 | R の誤り: 確定 |
| D1442 | 1.35.1 | 端の誤差が欠測の dm.test | (`dmTest`、1.43.0): forecast の `dm.test` は欠測の差を自己共分散から除きますが、その和を割る数と小標本の補正に欠測を含む長さ (n) を使い、統計量は観測された k 個の差のものの sqrt(k / (k - 1)) 倍になります (k = 47 で 4.93 に対し4.98)。rStats.js は観測された差を使います (meanf の D0807 と同じ)。experiments/fuzz1351-na-ts.R (1.43.0)。forecast 9.1.0 (CRAN、2026-12-10、#1342) は観測された差を使い、統計量はすべての場合で rStats.js のものと一致します(experiments/w147/w3/f91/na-ts-dmtest-9.1.0.json。fixture は 9.0.2 のもの)。1.48.0 から fixture は 9.1.0 のもので、試験はこれらの例をそれと照合します (既知の違いは残っていません)。 | R: forecast; R の誤り: 確定 |
| D1472 | 1.44.4 | cpgram の点の数 | (`cpgram`, 1.44.4): R の図は、ピリオドグラムの点の数 (n %/% 2 + 1) が偶数のとき最後の点を落とします。n ≡ 3 (mod 4) では Fourier 周波数が 1 つ落ち ((n - 1) / 2n、たとえば n = 7 の 3/7)、n ≡ 0 (mod 4) では Nyquist 周波数が残ります (たとえば n = 8 の 4/8)。帯の m (残した点の数 − 1) もそれに従います。rStats.js は n が偶数のとき Nyquist の点を除き、奇数のときすべての Fourier 周波数を残します (ユーザーの決定 2026-12-14。1.44.4 より前は R に合わせていた)。n ≡ 1, 2 (mod 4) では両者は同じです。lh (n = 48) では R が 25 点・m = 24・crit 0.269、rStats.js が 24 点・m = 23・crit 0.275 です。 | R: R 本体; R の誤り: 疑い; 報告: R078 |
| D1444 | 1.47.0 | 偶数の長さの系列の欠測と na.interp | (`naInterp`・`tsclean`・`tsoutliers`・`nsdiffs`、1.43.0。1.47.0 で解明): forecast の na.interp は欠測を回帰 (Fourier の項 K = min(5, floor(m/2)) と次数 min(6, max(1, floor(n/10))) の時間の多項式) で埋め、その系列の頑健な stl (s.window 11) の季節成分を取り、季節調整した系列を線形補間して季節成分を戻します。結果が観測値の [最小 - r/2, 最大 + r/2] (r は範囲) を出るときは線形補間を使い、観測が 2 周期以下なら線形補間です。R の出力で 1 段ずつ確かめ、rStats.js も同じにしました (1.47.0: 次数は 1 以上、一度も観測のない周期の位置は R の階数落ちの当てはめの予測と同じく 0 と数える、範囲の検査、観測値はそのまま)。残る違いは R の stl です。偶数の長さの一部の系列で、頑健化の尺度が一部の反復で \|残差\| の違う順序統計量になり (D0800、R Bugzilla 19370。フィクスチャの 48 個の系列の回帰の埋めでは、1 回目の反復で 6 × 中央値 = 3 (s_24 + s_25) のところ 3 (s_25 + s_18))、na.interp と、それを使う tsclean と nsdiffs は相対 1e-3 まで違うことがあります。奇数の長さの系列では 1e-12 まで一致します。1.47.0 ではほかに、tsoutliers の各反復を前の反復が補間した系列 (外れ値と欠測) で行うようにし (最初の反復で外れ値がなくても 2 回目で見つかることがある)、置き換えの値は最後に補間した値にしました (forecast と同じ)。nsdiffs は欠測をその位置に残します (以前は除いていたので、後の値が別の季節にずれていた)。experiments/fuzz1351-na-ts.R (1.43.0)、experiments/w147/w1num2/02-nainterp-steps.R・02b-nainterp-cases.R・02c-tsoutliers.R・02d-nainterp-range.R・02e-even-fill.R (1.47.0)。 | R: R 本体, forecast, outliers; R の誤り: 確定; 報告: R002 |
| D1659 | 1.49.2 | `predictHoltWinters` | `predictHoltWinters` の乗法の区間 (1.49.2): その時点の誤差の重みは 1 です。R は alpha + gamma (1 − alpha) とするので、1 期先の区間が狭すぎます (AirPassengers で半幅 19.75。残差の標準偏差の 1.96 倍は 21.79)。 | R: R 本体; R の誤り: 確定; 報告: R090 |
| D1660 | 1.49.2 | `ets` | 欠測値のある `ets` (1.49.2): sigma2 は、観測された値の数から母数の数を引いた数で割ります。forecast は系列の長さから引いた数で割るので、欠測の割合だけ sigma2 と区間が小さくなります。 | R: forecast; R の誤り: 確定 |
| D1665 | 1.49.2 | type "F" の `terasvirtaTest` と `whiteTest` の残差の自由度 | : 大きい方の回帰の n − 2 lag − 1 − df です。tseries は n − lag − df を使い、20 個の値では 5 % の検定が 11 % 棄却します。 | R: tseries; R の誤り: 確定; 報告: R110 |
| D1705 | 1.49.3 | MA の項と欠測値のある method "CSS" の `arima` | R は最初の欠測値より後の観測値をすべて使いません (後ろの値を 5 倍しても推定値が変わりません)。rStats.js はすべて使い、欠測の時点のイノベーションは 0 とします。 | R の誤り: 確定 |
| D1730 | 1.52.1 | 平均が負になる乗法誤差のモデル | (`ets`): このモデルでは、1 期先の平均が正でなければなりません。forecast の `ets` は、そうでない当てはめを返すことがあります。正の値 22 個 (3.6e-5 から 0.0100) の "MNN" で水準が -1.04e-6 になり、当てはめ値も負です。その対数尤度は、正しい当てはめの値とは比べられません。モデルの自動選択で、このような当てはめが選ばれることもあります。rStats.js は平均を正に保ちます。 | R: forecast; R の誤り: 疑い; 報告: R131 |
| D1744 | 1.52.1 | `auto.arima` が大きな単位の系列の平均を落とす | (`autoArima`): 9.9e13 から 1.4e14 までの 24 個の値に対し、forecast 9.1.0 は平均 0 の ARIMA(0,0,0) を選びます (AICc 1625.6)。同じ系列を 1e14 で割ると平均が入り、同じ単位に直した対数尤度は 54.5 高くなります。rStats.js はどちらの単位でも平均を入れます (AICc 1518.9)。 | R: forecast; R の誤り: 疑い; 報告: R135 |

<a id="r-bug-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0904 | 1.30.0 | span > 1 の loess | 近傍の半径は、R のヘルプのとおり最大の距離の span^(1/p) 倍です。R は予測変数の数 p によらず sqrt(span) を使います (p = 2 のときだけ同じ。p = 1 と 3 では当てはめが 3e-3 から 1.5e-2 ずれる)。 | R: R 本体; R の誤り: 確定; 報告: R047 |
| D0907 | 1.30.0 | smooth (tukeySmooth) | R 4.6.2 までは、S の段の「変わったか」の印を誤ることがあり、そのときは後の段を飛ばします (3R の段を返す。R 4.6.2 patched で修正、PR#19280)。またendrule "copy" の複合の種類では、S を do.ends を反転して実行します (既定で入り、与えると切れる)。rStats.js は後の段を常に実行し、"copy" は写し、doEnds は与えたとおりです。ヘルプとは違って R は 3 つの平らな箇所を分けませんが、そこは R と同じにしています。 | R の誤り: 確定; 報告: R048 |
| D0908 | 1.30.0 | na.action = "na.omit" の runmed | R 4.6.2 はずれた値と初期化されていないメモリを返します。rStats.js はヘルプにある結果(欠測でない値の平滑を、その位置に) を返します。 | R の誤り: 疑い; 報告: R049 |
| D0936 | 1.33.0 | splineDesign | の負の `derivs`: R は黙って 0 にします。rStats.js は誤りにします。疎な出力 (R の `sparse = TRUE`) は含めません。 | R: splines; R の誤り: 確定; 報告: R059 |
| D0938 | 1.33.0 | 減少するスプラインの backSpline | R の結果は誤りです (x = 1〜6 で y = 20、15、11、8、6、5 のとき、これらの y での逆が 1.02、1.88、2.16、4.78、NA、NA)。rStats.js は正しく逆にします (y -> -y を通して)。増加するスプラインでは R の区間を端まで再現します (R の出力から 52 組で見つけた規則)。 | R: splines; R の誤り: 確定; 報告: R061 |
| D1219 | 1.35.1 | 3 つの値での smooth の種類 "3" | (`tukeySmooth`, 1.35.1): R の Tukey の端の規則はベクトルの外を読みます (`smooth(c(559.78, 18, 12), "3")` は最初の端で 54 = 3 × 18 − 2 × 0 を返し、ほかの実行では端を残す)。rStats.js は種類 "3R" と同じく 3 つの値にも Tukey の規則を当てます (1.44.4。以前は端を残し、experiments/hold1444/probe2.out の設計した 14 例中 7 例で R と違った)。`c(5, 1, 1)` は 1 1 1 (R は 3 1 1) で、結果はデータの平行移動に従います (R は従わない: `c(105, 101, 101)` で R は 105 101 101)。 | R: R 本体; R の誤り: 確定; 報告: R077 |
| D1224 | 1.35.1 | deriv = −1 での周期スプラインの predict | : R は "segfault from C stack overflow" で終わります (R069 として報告)。rStats.js の `predictSpline` は、0 から 3 の外の deriv を、R がほかの種類で行うのと同じく拒否します ("'deriv' must be between 0 and 3")。 | R の誤り: 確定; 報告: R069 |
| D1440 | 1.35.1 | na.action "na.omit" の runmed | (`runmed`、1.43.0): R の説明では欠測を除いて移動中央値を計算し NA を戻しますが、既定の`endrule = "median"` では端の近くの値が、残った値の `runmed` と違います (9.386 と 9.386 に対し 9.545 と 9.6245。端の規則が NAのある系列を見ているようです。`endrule = "keep"` では一致、experiments/na143-probe4.R)。rStats.js は残った値の `runmed` に NaNを戻したものを返します。experiments/fuzz1351-na-ts.R (1.43.0)。 | R: R 本体; R の誤り: 確定 |
| D1429 | 1.47.0 | 欠測値のある ksmooth | (`ksmooth`、1.43.0。1.47.0 で見直し): R の `ksmooth` は、欠測の y の x を核の窓に含む評価点で NA を返します。1.47.0 から rStats.js も同じです (以前はその組を除いていました)。欠測の x は R では最後に並べられ、その組の y が上側の評価点で数えられます。箱型の核ではそこの平均にその y が入り (x = c(1, 2.5, 3, NA, 5, ...)、bandwidth 1 で、12.5 の値がほかの組では 7.7 のところ 5.5。7.7 と x が欠測の 3.3 の平均)、正規の核ではそこが NA です。`n.points` では R は止まります ("'from' must be a finite number"。range(x) から)。rStats.js は x が欠測の組を除きます (評価点の格子は欠測でない x にわたる)。experiments/fuzz1351-na-vec.R (1.43.0)、experiments/w147/w1num2/05-ksmooth.R (1.47.0)。 | R: R 本体; R の誤り: 確定 |
| D1511 | 1.47.0 | 5 点より少ない周期の super smoother | (`supsmu` の `periodic: true`; 1.47.0): 移動直線の窓は少なくとも 5 点です。それより少ない点では R の周期の平滑は局所的な平滑になっていません。固定の span でその行列 (単位ベクトルの平滑) は、2 点では 2 行目がすべて 0 (1e8 の定数の y で 1e8 と 0)、3 点では 2 点目の重みがすべて 3 点目に、4 点では 4 行のうち 3 行で 2 点目の y に重みがありません。交差検証の span では 2 点で NaN です。rStats.js はそこで n 点を窓とします (5 点以上ではその行列は R と 1e-16 まで一致)。experiments/w147/w3/06-supsmu-periodic.R。 | R: R 本体; R の誤り: 確定 |
| D1709 | 1.50.0 | smooth.spline は、曲線がほぼ全点を通る所で GCV の偽の最小を選びます | そこでは残差も 1 - df/n も引き算の丸めだけになり、その比が何桁も小さくなることがあります。10〜100 点の乱数のデータ 600 組のうち 80 組で、R の GCV は spar の格子のどの値よりも 1 % 以上小さい値でした (41 点の例: R は df 40.998 で 2.0e-13、そこでの正しい値は 0.607)。`smoothSpline` はそこの基準を桁落ちなしで計算するので (60 桁の計算で確認)、`crit` と、ときに当てはめが R と違います。基準に谷が 2 つあるときは、探索が局所的なので、どちらも高いほうの谷で止まることがあります (600 組のうち 39 組と 38 組)。 | R の誤り: 疑い |

<a id="r-bug-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0106 |  | `optim(method = "CG")` | **R:** cgmin は放物線を作る前に始点の値を受け入れた値で上書きするので、試す点がいつも受け入れたステップの中点になる (3 変数の二次関数で関数の評価 46 回、値 5.6e-14。(-1.2, 1) からの Rosenbrock は maxit 100 で値 3.1)<br>**rStats.js:** 始点と受け入れた点を通る放物線の最小点を試す (評価 8 回、値 1.8e-25。Rosenbrock は 5.3e-8)。経路は R と違う R の `value` と `par` が合わない場合 (0 から (x − 3)² を `abstol` = 5 で: par 0、値 3.24。f(0) = 9 なのに。Rosenbrock を `maxit` = 5: 値 4.1010、f(par) 4.1065) も、rStats.js は最良の値の点を返し、`value` = f(`par`) です (1.49.2)。 | R: R 本体; R の誤り: 確定; 報告: R024, R092 |
| D0374 |  | `integrate(f, 0, -Inf)`、`integrate(f, Inf, 1)`、`integrate(f, Inf, -Inf)`、`integrate(f, Inf, Inf)` | **R:** (0, Inf)、(-Inf, 1)、(-Inf, Inf)、(-Inf, Inf) での積分。無限大の端点の符号を見ない<br>**rStats.js:** (-Inf, 0)、(1, Inf)、(-Inf, Inf) での積分の符号を反転したもの、および 0 | R の誤り: 確定; 報告: R037 |
| D0574 |  | 3 次 Hermite スプラインの 3 階微分 | (`splinefunH` と、`method: "monoH.FC"` の `splinefun` で`deriv = 3`): rStats.js は数学的に正しい値、幅 h の区間で (6 m_i + 6 m_{i+1} − 12 δ) / h² を返します。R (4.5.2 と R-devel) は h で 1 回しか割らず、その h 倍を返します。R のバグと思われます。幅 1 の区間では両者は一致します。たとえば `splinefunH(c(0, 2), c(0, 0), c(1, 1))(1, deriv = 3)` は、R では6、rStats.js では 3 です。 | R の誤り: 疑い; 報告: R011 |
| D0917 | 1.31.0 | constrOptim | 許された最後の外側の反復で判定が成り立てば convergence 0 (R は 7、"Barrier algorithm ran out of iterations")。長さの違う ci は誤り (R は繰り返して使う)。勾配のない BFGS と CG は明確なメッセージの誤り (R: could not find function "grad")。 | R の誤り: 確定; 報告: R052 |
| D1505 | 1.47.0 | QUADPACK が早く止まる所の integrate のメッセージ | (`integrate`; 1.47.0): 部分区間・値・誤差の推定・数が R と同じでも、部分区間が特異点や跳びで倍精度の分解能に達した所 (c = 1e8 や 1e4 での 1/sqrt\|x - c\|、1/\|x - c\|、log\|x - c\|、階段) では rStats.js は QUADPACK の符号 3 "extremely bad integrand behaviour" を、外挿が改善しなくなった所 (200 分割での (-1.76, 1.79) 上の 1/\|x\|) では符号 4 "roundoff error is detected in the extrapolation table" を返します。R の integrate はこれらを一つ大きい符号で返します ("roundoff error is detected in the extrapolation table" と "the integral is probably divergent")。QUADPACK の文書 (Piessens ほか 1983) は最初の条件に符号 3 を与えており (外挿はその前の段で改善していたので、そこで止まったはずがない)、R の表示は符号の対応の誤りと見ています (出力からの疑い)。1e300 の被積分関数を実数全体で積分すると、13 回目の分割から和がオーバーフローし (面積が Inf、誤差の和が NaN)、そこから両者は別の分割をたどります (R は 100 まで、rStats.js は丸めの数が 10 に達して発散の判定が当てはまる所で止まる)。値と誤差の推定はオーバーフロー前の外挿のもので同じで、R は "maximum number of subdivisions reached"、rStats.js は "the integral is probably divergent" です。experiments/w147/w3/02-integrate-codes.R。 | R: R 本体; R の誤り: 確定 |
| D1506 | 1.47.0 | constrOptim の counts | (`constrOptim`; 1.47.0): R の help は counts を "the sum of all optim()$counts" としていますが、外側の収束の判定でループが終わる所では最後の内側の実行を除きます (外側の反復が 1 回ならスカラーの 0)。help の Rosenbrock の例では外側 4 回の後で 254 と 48 で、最初の 3 回の数です。rStats.js は文書どおりすべての内側の実行を合計します。experiments/w147/w3/03-constroptim.R (外側の反復 1, 2, ... 回での counts)。 | R: R 本体; R の誤り: 確定 |
| D1624 | 1.49.2 | 急な区間の後に平らな区間がある単調な Hermite スプライン | (`method: "monoH.FC"` の `splinefun`, 1.49.2): R はデータ (0, 13, 15, 15) に対し 1.5 と 1.9 の間で 15.032 と 15.0115 を返し、データより上に出て下がります。rStats.js は曲線を単調に保ちます (0 にした傾きの隣で割線の 3 倍を超える傾きは 3 倍にする)。 | R: splines; R の誤り: 疑い; 報告: R091 |

<a id="r-fails"></a>

## R が失敗し、rStats.js は値を返す場合

値があるのに、R が止まる・NA や NaN や Inf を返す・終わらない。

<a id="r-fails-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0023 |  | `dt(1, 10, ncp = 1e9, log = TRUE)` | **R:** -Inf<br>**真値 (Rmpfr):** -4.5454545454545436e17 (Rmpfr)<br>**rStats.js:** 真値と同じ |  |
| D0026 |  | `qt(-1419.5258582683982, 2, ncp = 0.5, lower.tail = FALSE, log.p = TRUE)` | **R:** Inf<br>**真値 (Rmpfr):** 1.7976931348623157e308 (P[T > t] = c/t²、c = (1 + δ²) Φ(δ) + δ φ(δ))<br>**rStats.js:** 1.7976931348622732e308 |  |
| D0034 |  | `df(1e100, 1e-200, 1e200, ncp = 1, log = TRUE)` (df1/df2 がアンダーフロー) | **R:** Inf<br>**真値 (Rmpfr):** -462.40331295992905 (χ² 極限、R の dchisq)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D0035 |  | `pf(1e290, 1, 1e290, ncp = 1, lower.tail = FALSE, log.p = TRUE)`、`df(..., log = TRUE)` (1e290 を超える m q が n と同じ規模) | **R:** -Inf、NaN<br>**真値 (Rmpfr):** -3.4657359027997265e289 (主要項 −n log(2)/2。中心 F の値)<br>**rStats.js:** -3.4657359027997267e289、同じ |  |
| D0036 |  | `df(5e299, 2, 1e308, ncp = 1e300)` (巨大な df2 と巨大な非心度。Issue #202) | **R:** NaN<br>**真値 (Rmpfr):** 約 3.98942279e-151 (非心 χ² の極限 1e-150 / sqrt(2π) から、χ²_df2/df2 のばらつきによる相対 2.5e-9 を引いた値)<br>**rStats.js:** 3.9894228040144464e-151 (非心 χ² の極限。pf が極限を使う条件で使う。修正前は 0) |  |
| D0045 |  | `dnbinom(1, 1e-200, mu = 1e200, log = TRUE)` (size / (size + mu) が double の範囲より下) | **R:** -Inf<br>**真値 (Rmpfr):** -460.51701859880914 (Rmpfr)<br>**rStats.js:** 真値と同じ |  |
| D0047 |  | `pnbinom(0, 5e-324, mu = 1.797693e308)` と `qnbinom(0.5, ...)` (size / (size + mu) が double の範囲より下) | **R:** 0 と NaN<br>**真値 (Rmpfr):** 1 と 0 (比の正確な log からの不完全ベータ関数)<br>**rStats.js:** 真値と同じ |  |
| D0152 |  | `pbinom(36, 1e5, 0.01, log.p = TRUE)` | **R:** -Inf (内部でアンダーフロー、警告あり)<br>**rStats.js:** -851.68… |  |
| D0188 |  | scale が 5.7e307 を超える `dcauchy` (`dcauchy(1.1e308, scale = 1e308)`) | **R:** 0。π × scale が溢れる<br>**rStats.js:** 非正規化数の密度 1.44e-309。その場合は 1/π を先に計算する |  |
| D0193 |  | `qt(1e-320, 2)` (非正規化数の p) | **R:** -Inf<br>**rStats.js:** -7.0711e159 (閉じた式 −sqrt(1/(2p)) と一致) |  |
| D0194 |  | `qbeta(-1e5, 1e-10, 100, lower.tail = FALSE, log.p = TRUE)` | **R:** NaN<br>**rStats.js:** 1 (真の答えを丸めると 1) |  |
| D0195 |  | `qbeta(2.25e-265, 5.68e-37, 5643.4, lower.tail = FALSE)` (極小の shape) | **R:** 1 (警告つき)<br>**rStats.js:** 0.08797712670529832 |  |
| D0196 |  | `df(1.33e-322, 1.04, 206159)` など非正規化数の x | **R:** NaN<br>**rStats.js:** 3.77e153 (m x / n の log から計算) |  |
| D0197 |  | df1 < 2 の `df(Inf, df1, df2)` (`df(Inf, 1, 1)`、`df(Inf, Inf, 1)`) と `df(Inf, df1, finite, ncp)` | **R:** NaN<br>**rStats.js:** 0 (log は -Inf)。密度はどの df1 でも x -> Inf で 0 に近づく (Issue #493) |  |
| D0198 |  | dgamma(1/x) か x^2 が正規化数の範囲を外れる `df(x, Inf, df2)`: `df(1e-300, Inf, 5)`、`df(1e160, Inf, 1)` | **R:** NaN (0 / 0)、0<br>**rStats.js:** 0、3.9894228040143e-241 (Rmpfr は ...433e-241)。そこでは線形の密度を log から計算 (Issue #493) |  |
| D0200 |  | `dcauchy(1e300, log = TRUE)`、`pcauchy(-1e300, scale = 1e-300, log.p = TRUE)` | **R:** -Inf<br>**rStats.js:** -1382.69… |  |
| D0201 |  | `dweibull(1e-300, 3, log = TRUE)` | **R:** -Inf<br>**rStats.js:** -1380.45… |  |
| D0202 |  | `dweibull(1e100, 5, log = TRUE)` | **R:** NaN (∞ − ∞)<br>**rStats.js:** -Inf |  |
| D0203 |  | `pnbinom(30, 1e7, 0.7, log.p = TRUE)` | **R:** -Inf<br>**rStats.js:** -3566376.67… |  |
| D0204 |  | `qcauchy(-1000, 0, 1e-300, log.p = TRUE)` | **R:** -Inf<br>**rStats.js:** -6.27e133 |  |
| D0206 |  | `qlogis(1e-320, lower.tail = FALSE)` | **R:** Inf<br>**rStats.js:** 736.83 |  |
| D0207 |  | `plogis(-745)` など答えが非正規化数になるもの | **R:** 0<br>**rStats.js:** 5e-324 |  |
| D0208 |  | `pwilcox(q, 500, 500)` | **R:** R 4.5 は数 GB を使ってメモリ不足になった (R 4.6 は Löffler の公式で 10 秒で計算する。m = n = 600 では R 4.6.2 は 343 秒の後に "NaNs produced" とともに NaN を返す: experiments/w147/w1num/07-wilcox600.txt)<br>**rStats.js:** 計算できる (メモリは mn/2 に比例して増える)。m = n が約 510 を超えると、中央付近の項が精度を失う (表の各段で、中心より上の誤差が増幅される)。そこは RangeError になる。520 では中央から 1.7 sd 下、1050 では 18 sd 下から先 (裾は計算できる。100 と 20000 のように m が小さい場合は中央まで計算できる) |  |
| D0209 |  | `dwilcox(3, Inf, 5)`、`dsignrank(3, Inf)` | **R:** 割り当てエラーまたはクラッシュ<br>**rStats.js:** NaN |  |
| D0210 |  | `qsignrank(p, 1100)`、`qhyper(0.5, 1e13, 1e13, 1e13)` | **R:** 終わらない<br>**rStats.js:** 計算できる (この大きさの `qhyper` は 2.5 秒ほどかかる。標準偏差が 2^21 を超えると RangeError。D0444 を参照) |  |
| D0211 |  | `qtukey(1e-10, 20, 10)`、中程度の p でも: `qtukey(0.5, 50, 1000)`、`qtukey(0.05, 20, 5, nranges = 3)`、`qtukey(0.05, 50, 30, lower.tail = FALSE)` | **R:** NaN ("convergence failed")<br>**rStats.js:** 有限の答え |  |
| D0212 |  | `qtukey(1.52e-287, 3, 4.67e10, nranges = 2, lower.tail = FALSE)` | **R:** NaN ("convergence failed")<br>**rStats.js:** 51.31849500218445 |  |
| D0213 |  | `ptukey(54.5, 3, Inf, nranges = 2, lower.tail = FALSE, log.p = TRUE)` (1 − W が double の範囲を下回る) | **R:** -Inf<br>**rStats.js:** -744.6488312090673 (log 2 + log(1 − W)) |  |
| D0214 |  | `qbeta(8.7e-285, 1.33e304, 5.89)` (巨大な shape。答えを丸めると 1) | **R:** NaN (`bgrat` の警告つき)<br>**rStats.js:** 1 |  |
| D0215 |  | `pf(2e-323, 0.0121, Inf)` (q df1 が正規化数の範囲を下回る) | **R:** 0<br>**rStats.js:** 0.01091389160021212 |  |
| D0216 |  | `qf(-385.76, 1.05, 1.14e264, ncp = 1.65e262, log.p = TRUE)` | **R:** Inf (警告つき)<br>**rStats.js:** 1.5704712908151466e262 (非心 χ² 極限) |  |
| D0217 |  | `pf(2.5e300, 1827.5, 0.165, ncp = 3.66e307)` | **R:** NaN (警告つき)<br>**rStats.js:** 7.4814091599854485e-292 |  |
| D0218 |  | `qchisq(0.5, 1e308, ncp = 1e308)`、`qchisq(0.5, 1e308, ncp = 7e307)` (df + ncp が溢れる、または分位点が最大の double の近く。Issue #157) | **R:** NaN と警告 (`qchisq(0.5, 5e307, ncp = 5e307)` も)<br>**rStats.js:** Infinity (平均 2e308、標準偏差 2.4e154。分位点は double の範囲を超える)、1.7000000000000001e308 (分布関数がその double で 0 から 1 に飛ぶ)。括りの上端は最大の double で止め、そこで目標に届かなければ Infinity |  |
| D0264 |  | distSummary の `unif(-1e308, 1e308)` の平均、`beta(1e150, 1e150)` の分散、`triang(-1e308, 1e308, 0)` と `triang(0, 3e120, 1e120)` の歪度 | **R:** Inf、0、NaN、NaN<br>**rStats.js:** 0、1.25e-151、0、0.3054 (歪度は 2 の冪で割ったパラメータから) |  |
| D0279 |  | `pnorm(1e308, -1e308, 1.7e308)`、`qnorm(0.9, -1e308, 1.7e308)`、および `plogis`/`qlogis`、`pcauchy`/`qcauchy`、extraDistr の `plaplace`/`qlaplace`/`dlaplace` で、結果は範囲内なのに x − location や scale z が溢れる場合 | **R:** 1、Inf、0、-Inf (pnorm 1、dnorm 0、qnorm Inf を R 4.5.2 で確認)<br>**rStats.js:** 0.8803、1.1786e308 (引き算や積の前に、x と location を半分に、または location と scale を 2 の冪で割る) | R: extraDistr |
| D0336 |  | `pwr.r.test(n = 4, r = 0.5, sig.level = 1e-320)` (t の臨界値 7.07e159 (自由度 2) の 2 乗が溢れる。Issue #269) | **R:** NaN (R の `qt` もこの非正規化数の確率では Inf を返す)<br>**rStats.js:** 0。t が有限で t^2 + n - 2 が溢れるときだけ、臨界相関を 1 / sqrt(1 + ((n - 2) / t) / t) で計算し (ここでは 1)、検出力は 0 にアンダーフローする | 効果量・検出力・標本サイズ; R: pwr |
| D0337 |  | `power.anova.test(groups = 3, n = 1e308, between.var = 1, within.var = 1e308)` ((groups - 1) n が溢れる。非心度は 2。Issue #272) と、そこで `between.var = 0` | **R:** NaN。NaN<br>**rStats.js:** 0.2255449157695638 (非心度 2・自由度 2 の R の `pchisq` は 0.22554491576956397。df2 は Inf)。0.05 (非心度 0)。比を先に計算しても (groups - 1) n between.var / within.var が有限でないときだけ、4 つの因子を 2 の冪でそろえて掛ける | 効果量・検出力・標本サイズ; R: R 本体 |
| D0356 |  | `dhyper(1, 1e308, 1e308, 1)`、`phyper`、`qhyper`、`rhyper(n, 1e308, 1e308, 1)` (m + n が溢れる) | **R:** NaN。rhyper はすべて 0<br>**rStats.js:** 0.5、0.5、…。k / (m + n) が 2^-60 未満なら超幾何分布は倍精度で二項分布 Bin(k, m / (m + n)) と同じなので、それを使う (m / (m + n) は和を作らずに計算)。rhyper は 1 個ごとに一様乱数を 1 個引く (R は引かない) | 乱数 |
| D0357 |  | `dnbinom(0, size = 1e308, mu = 1e308)` | **R:** 1<br>**rStats.js:** 0 (= 0.5^1e308。和が溢れるときは size と mu の比から p と q を求める) |  |
| D0358 |  | `qt(0.5, 10, ncp = Inf)` | **R:** NaN (p によっては Inf)。ただし `pt(t, 10, ncp = Inf)` はすべての有限の t で 0<br>**rStats.js:** Inf。確率はすべて +∞ にある (ncp = -Inf なら -Inf)。df = Inf の場合と同じ |  |
| D0360 |  | 有限の x > 0 での `dweibull(x, shape, scale = Inf)` | **R:** NaN (Inf × 0)<br>**rStats.js:** 0 (log は -Inf)。極限の値 |  |
| D0361 |  | `qnorm(0.5, 3, Inf)`、`qlnorm(0.5, 0, Inf)`、`qlogis(0.5, 3, Inf)`、extraDistr の `qlaplace(0.5, 3, Inf)` (尺度が無限大のときの中央値) | **R:** NaN (Inf × 0)。ほかの p では極限の値 (±Inf、`qlnorm` では 0 と Inf) を返し、`pnorm(3, 3, Inf)` は 0.5<br>**rStats.js:** 位置パラメータ (3、`qlnorm` では exp(meanlog) = 1)。極限の値 | R: extraDistr |
| D0362 |  | `dbeta(0.5, 1e308, 1e308)` など、形状の和が溢れる場合 | **R:** NaN<br>**rStats.js:** 1.128e154 (log は 354.72)。半分の形状で指数を求めて 2 倍する (偏差は同次) |  |
| D0363 |  | `dbeta(1, 1.5e308, 1, ncp = 1.5e308, log = TRUE)` (x = 1 の密度 a + ncp/2 は溢れるが、その log は溢れない) | **R:** -Inf<br>**rStats.js:** 710.0071388583824 |  |
| D0364 |  | `dbeta(0.5, 0.75, 5e-324, ncp = 0.1, log = TRUE)` (サブノーマルの形状) | **R:** -Inf<br>**rStats.js:** -743.5986379456813: 混合の j = 0 の項を残す (a/b を作らずに log(1 + a/b)) |  |
| D0365 |  | `pf(1e150, 1e150, 1e308, lower.tail = FALSE, log.p = TRUE)` と `df(..., log = TRUE)` (m x が 1e290 を超え、n がさらに大きい) | **R:** -Inf<br>**rStats.js:** -4.999999975e299: m x と n をともに 2^600 で割ってベータの座標を作る |  |
| D0366 |  | mvtnorm の `pmvnorm(c(-1e200, -1e200), c(Inf, Inf), corr = ...)` など、2 変量正規の巨大な有限の境界 (`pbvnorm`) | **R:** NaN<br>**rStats.js:** 1 (`c(1e200, 1e200)` では 0): ±40 を超える境界は無限とみなす (Φ(-40) = 3.7e-350) | R: mvtnorm |
| D0367 |  | extraDistr の `qtriang(-1000, 0, 1e308, 0, log.p = TRUE)` (最頻値が端、exp(p) が double の範囲より下) | **R:** -Inf<br>**rStats.js:** 2.5379794487747283e-127 (w exp(p/2)^2 / 2) | R: extraDistr |
| D0368 |  | `dlogis(0, 0, 1.282987806042392e308)` などの x (scale (1 + e)^2 が溢れる) | **R:** 0、log でも -Inf<br>**rStats.js:** 1.95e-309 (log -710.83): 尺度での割り算を最後に |  |
| D0369 |  | 形状の和が溢れる場合の、平均から離れた裾 (`pbeta(0.1, 1e308, 1e308, log.p = TRUE)` など。`lower.tail = FALSE` も) | **R:** -Inf<br>**rStats.js:** -1.0216512475319813e308 (主要因子 x^a (1 - x)^b / (a B(a, b)) の log とビットまで一致、Rmpfr)。線形の値 0 と 1 は R と同じ。E >= 1e22 のとき、半分の形状で求めて 2 倍した偏差 E から -E とする (ほかの因子が log を動かす量は 1 ulp 未満)。ここは NaN だった (Issue #491) |  |
| D0370 |  | 形状の和が溢れる場合の、平均付近の `qbeta` (`qbeta(0.5, 1e308, 1e308)` など)。`pbeta(0.4999999999999999, 1e308, 1e308, log.p = TRUE)` | **R:** NaN ("NaNs produced")。-3.98e276<br>**rStats.js:** 0.5 (対称なベータ分布の中央値)。-4.93e276 = -a log(1 - 4 d^2)、d = 2^-53。不完全ベータ関数の一様漸近展開を半分の形状で計算し、偏差と m を 2 倍する (平均付近の pbeta はここで NaN だった) |  |
| D0371 |  | 小さい x の `pwilcox(x, 1050, 1050, log.p = TRUE)` など、確率が 1e-308 を下回る下側の裾 (`pwilcox(1000, 600, 600, log.p = TRUE)` も) | **R:** -Inf (確率を C(m + n, m) で割り、その値が溢れる)<br>**rStats.js:** -1451.558 (x = 0)、-752.510 (600 の場合)。確率の表を、最大の項が 2^760 を下回ったら 2 の冪で拡大する。dwilcox の log と同じ値 |  |
| D0372 |  | `qcauchy(p, 3, Inf)` | **R:** すべての p で NaN。ただし `dcauchy`・`pcauchy` は極限の値 0 と 0.5 を返す<br>**rStats.js:** 中央値より下・中央値・上で -Inf、3、Inf。`qnorm`・`qlogis` と同じ |  |
| D0382 |  | `survdiff(Surv(c(1, 1), c(1, 1)) ~ c("A", "B"))` など、分散行列が特異になるデータ | **R:** "system is exactly singular"<br>**rStats.js:** 一般化逆行列を使い、自由度は rank(V) (結果の `df`)。群について情報がない (rank 0) ときは chisq 0、df 0、p NaN | 生存時間解析 |
| D0388 |  | `poisson.test(c(1, MAX), T = c(1e-12, MAX))` (MAX は最大の double。T2 / T1 が溢れ、二項の限界が非正規化数の場合の区間) | **R:** [0, 5.571643e12] (R の `qbeta(0.025, 1, MAX)` が 0)<br>**rStats.js:** [2.5317807984e10, 5.571643390939e12]。T2 / T1 が溢れるときは (p / (1 - p)) (T2 / T1) をオッズ、T1、T2 の仮数で計算する (Issue #482)。下側の二項の限界が非正規化数なので、下端は厳密な 2.53178079842899e10 と相対 1.5e-14 ほど違う | 検定; R: R 本体 |
| D0949 | 1.34.0 | 整数でない df の `pmvt` と `qmvt` | mvtnorm の `pmvt`・`qmvt` は整数の `df` しか受け付けません ("'df' is not an integer")。rStats.js は任意の df > 0 で χ 分布について積分します (df 5.5・7.3 で、R の `integrate()` で計算した積分と 3.2e-7 以内)。 | R: mvtnorm |
| D0961 | 1.34.0 | `qnbinom(0.5, 7.3e306, prob = 0.04)`、`qnbinom(0.5, 5e306, prob = 0.04)`、`qnbinom(0.5, 1e308, mu = 1e308)` (分位点が最大の double の近く。R では size + 分位点 がそれより小さい場合も) | **R:** NaN<br>**rStats.js:** 1.7520000000000002e308、1.2000000000000001e308、1e308。平均以上で最小の double (標準偏差は平均の 2^-479 未満)。size + 分位点 が溢れるところでは pnbinom が NaN なので、size / 4 の分位点の 4 倍を使う (\|log p\| が 1e100 を超えるところでは log p / 4)。Infinity になるのは、平均が double を超える場合だけ | R: R 本体 |
| D1117 | 1.35.1 | 多変量正規分布と多変量 t 分布の上側の裾の奥での確率 | (`pmvnorm`, `pmvt`; 1.35.1): 下限がすべて 5 を超え、上限が Inf の矩形では、確率が 2.4e-40 (mpmath) または df = 2 のとき 4.6e-4 であるのに、mvtnorm は NaN を返します (誤差推定も NaN で、状態は "Normal Completion")。rStats.js は値を返します。 | R: mvtnorm |
| D1122 | 1.35.1 | 自由度が 1e-100 未満のときの x = 1e300 での中心 F 分布の密度 | (`df`, 1.35.1): R の対数密度は −Inf です (`df(1e300, 6.1e-117, 4.5e-273, log = TRUE)`; mpmath は −1318.574129436)。rStats.js は値を返します (D0034 と同じ)。 | R: R 本体 |
| D1123 | 1.35.1 | 形状または非心度が非常に大きいときの非心ベータ分布の密度 | (`dbeta`, 1.35.1): 形状が 1e10 以上のとき、R は x = 0 または 1 で NaN になりますが、密度は 0 です (`dbeta(1, 21.2, 1.2e69, ncp = 52531)`)。また ncp が 1e100 を超えると、R はすべての x で NaN になりますが、対数密度は約 −ncp (1 − x) / 2 です (rStats.js は x = 0.75、ncp = 1.18e177 で −1.4694e176)。D0363 および D0036 と同じです。 |  |
| D1138 | 1.35.1 | a · b がオーバーフローするときの extraDistr のクマラスワミ分布の密度 | (`dkumar`, 1.35.1): NaN を返し (`dkumar(c(0, 0.5, 1), 2.59e290, 1.28e131)`)、a > 1 で密度が 0 になる 0 でも NaN です。rStats.js は値を返します。 | R: extraDistr |
| D1140 | 1.35.1 | x = a = c での extraDistr の三角分布の分布関数 | (`ptriang`, 1.35.1): 確率が 0 なのに NaN (0/0、`ptriang(0, 0, 1, 0)`) を返します。rStats.js は 0 (対数尺度では −Inf) を返します。 | R: extraDistr |
| D1422 | 1.35.1 | 欠測の分位点の psmirnov | (`psmirnov`、1.43.0): R の `psmirnov` は `q` に NA や NaN があると止まります ("missing value where TRUE/FALSE needed")。rStats.js はその要素に NaN を、ほかの要素に確率を返します。R の `pnorm` などの分布関数と同じ扱いです。experiments/fuzz1351-na-elem.R (1.43.0)。 | R: R 本体 |

<a id="r-fails-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0253 |  | `runif(n, -1e308, 1e308)` | **R:** Inf (max - min が溢れる)<br>**rStats.js:** 範囲内の値 |  |
| D0281 |  | 自由度が無限大の非心 `rt(n, Inf, ncp = 1)`、`rf(n, Inf, 10, ncp = 2)`、`rf(n, 10, Inf, ncp = 2)` | **R:** NaN ("NAs produced"。非心でない `rt(n, Inf)`、`rf(n, Inf, 10)` は値を返す)<br>**rStats.js:** 極限の分布。t は N(ncp, 1)、F は無限大の自由度の側のカイ二乗/自由度を 1 とする (X / df1、df2 / Y、または 1)。R と同じ乱数を引くので、呼び出し後の乱数の状態も R と同じ |  |
| D0282 |  | `rf(n, 0, 10, ncp = 2)` (非心、df1 = 0)、`rsignrank(n, Inf)` | **R:** 乱数次第で Inf か NaN (df1 = 0 で割る。非心でない `rf` は NaN)。Inf の整数への変換は未定義<br>**rStats.js:** NaN (F は df1, df2 > 0 が必要。R と同じ乱数を引くので、呼び出し後の乱数の状態は R と同じ)。乱数を引かずに NaN |  |
| D0297 |  | `rexp(n, rate = 1e-310)` (正の rate で 1 / rate が溢れる) | **R:** 警告付きの NaN (乱数は引かない)<br>**rStats.js:** 乱数 `exp_rand() / rate` (指数乱数がおよそ 0.018 未満でなければ Inf)。1 個につき指数乱数を 1 個引く |  |
| D0298 |  | `set.seed(7)` の後の `rnorm(1, mean = -1e308, sd = 1e308)` (sd Z は溢れるが mean + sd Z は溢れない。Issue #396) | **R:** Inf<br>**rStats.js:** 1.2872471613405238e308 (mean + sd Z が有限でないときだけ、mean と sd を半分にして同じ和を作り 2 倍する。乱数は同じ) | R: R 本体 |
| D0299 |  | `set.seed(19)` の後の `rweibull(1, shape = 0.001, scale = 2^-1074)` ((-log u)^(1/shape) は溢れるが乱数の値は溢れない。Issue #408) | **R:** Inf<br>**rStats.js:** 103020481.1280669 (冪が溢れるときだけ、scale (-log u)^(1/shape) を double-double の log から作る。一様乱数は同じ) | R: R 本体 |
| D0300 |  | `set.seed(1)` の後の `rgamma(1, 0.001, scale = 2^1023)` と extraDistr の `rinvgamma(1, 0.001, 2^-1023)` (形状が 1 未満で、単位尺度の p^(1/shape) はアンダーフローするが尺度を掛けた値はしない。Issue #409) | **R:** 0 と Inf<br>**rStats.js:** 1.5563963702389774e-268 と 6.4250985103907345e267 (p^(1/shape) が正規化数の範囲より下で scale > 1 のときだけ、scale p^(1/shape) を double-double の log から作る。乱数と採否は同じ) | R: R 本体, extraDistr |
| D0327 |  | `rbeta(n, 1e308, 1e308, ncp = 0)` (2 shape が溢れる) | **R:** NaN<br>**rStats.js:** 0.5 (χ² 乱数を半分にして作る。引く乱数は R と同じ) | R: R 本体 |
| D0328 |  | `rgeom(n, 1e-309)`、`rnbinom(n, 1, prob = 1e-309)`、`rnbinom(n, 0.5, mu = 1e308)` ((1 - p) / p や mu / size が溢れる) | **R:** NA または NaN (その後の乱数を引かない)<br>**rStats.js:** 乱数の値 (`set.seed(4)` なら 1.716e308 など)。指数乱数や尺度 1 のガンマ乱数に 1 - p を掛けて p で割る。平均そのものが溢れるときだけ Inf。Poisson の段の乱数は引くので、R と乱数列がずれるのはこの場合だけ | R: R 本体 |
| D0329 |  | `rmultinom(n, size, c(0.5, 0.5, 1e-16))` (確率の和が double で 1 になる) | **R:** 2 番目の区分が残りをすべて取り (p = 1)、3 番目は引かれない<br>**rStats.js:** 2 番目は 0.5 / (0.5 + 1e-16) の二項乱数 (後ろの区分の確率を後ろから足した和で割る)。R と乱数列がずれるのはこうした場合だけ | R: R 本体 |
| D0353 |  | `rgeom(n, 5e-324)` (約 5.6e-309 未満の prob)、p < 1 の `rnbinom(n, Inf, prob = p)` | **R:** NA。約 9e307 (size = MAX / 2 での値) か NA<br>**rStats.js:** Infinity。値は double の最大値を超える (rgeom は 1e-15 未満の確率を除いて。rnbinom は確率がすべて無限遠にあり、dnbinom・qnbinom と整合)。同じ乱数を引くので、乱数の状態は R と同じ |  |
| D0354 |  | `rbeta(n, 1e308, 1e308)` など、約 1e154 を超える形状 (2ab が溢れる) | **R:** 0 (Algorithm BB の定数が溢れる)<br>**rStats.js:** 平均 a / (a + b)。分布は 1e-77 以内に集中している。同じ一様乱数を引くので、乱数の状態は R と同じ |  |
| D0355 |  | `rbeta(n, 0, 0, ncp = 0)` (ncp > 0 でも Poisson の回数 0 の成分) | **R:** NaN (0 / 0)<br>**rStats.js:** 確率 1/2 ずつ 0 か 1 (Beta(0, 0))。非心でない `rbeta(n, 0, 0)` と同じ。ここで一様乱数を 1 個引く (R は引かない) |  |
| D1480 | 1.45.0 | 小数の n の mvrnorm | (1.45.0 の点検): rStats.js は n を切り捨てます。R の `MASS::mvrnorm` は、floor(p n) 個の正規乱数がfloor(n) 行を埋めるとき (1 次元ではどの n でも、2 次元では n = 2.4) 切り捨てた n と同じ乱数を返し、それ以外では止まります(2 次元の n = 2.5、3 次元の 2.4 で、警告 "data length [5] is not a sub-multiple or multiple of the number of rows [2]" の後に"non-conformable arguments"; experiments/cs145-lib/p7-mvrnorm.txt)。 | R: MASS |

<a id="r-fails-special-functions"></a>

### 特殊関数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0219 |  | `beta(1e-310, 1e-310)` (B(a, a) > 2/a がオーバーフロー) | **R:** NaN (警告つき)<br>**rStats.js:** Inf |  |
| D0226 |  | x < 0 で deriv ≥ 6 の `psigamma(x, deriv)` | **R:** NaN (R では未実装)<br>**rStats.js:** 計算できる (`psigamma(-1.5, 10)` = -156.229596593233) |  |
| D0227 |  | `trigamma(1e-300)`、`psigamma(1e-100, 3)` など結果がオーバーフローするもの | **R:** NaN<br>**rStats.js:** ±Inf |  |
| D0228 |  | `besselI(1000, 1000)` | **R:** Inf<br>**rStats.js:** 2.7234536469108428e229 |  |
| D0229 |  | `besselK(1000, 1000)`、`lfactorial(1e-300)`、`besselI(1e-300, 1)` | **R:** 0<br>**rStats.js:** 1.2981802514667e-233、-5.77e-301、5e-301 |  |
| D0230 |  | `besselJ(1e6, 0)` | **R:** 0<br>**rStats.js:** 3.3104301373987376e-4 |  |
| D0232 |  | `besselJ(1e308, 0)`、`besselY(1e308, 0)`、`besselI(1e308, 0, expon.scaled = TRUE)` (pi x や 2 pi x が溢れる) | **R:** 0 (J は警告 "value out of range")<br>**rStats.js:** -2.4706564120790082e-155、7.5866879552418034e-155、3.989422804014327e-155 (平方根を因子ごとに取る) |  |
| D0233 |  | `gamma(171.6243769563027)` (Γ が有限になる最大の double) | **R:** Inf<br>**rStats.js:** 1.79769313486223e308 |  |
| D0234 |  | `gamma(-171.5)`、`gamma(-172.5)`、… `gamma(-177.5)` まで (結果が非正規化数) | **R:** 0<br>**rStats.js:** 1.9316265431712e-310、-1.1197835032888e-312、…、5e-324 |  |
| D0235 |  | `lbeta(1e308, 1e308)` (a + b が溢れる) | **R:** -Inf<br>**rStats.js:** -1.3862943611198915e308 |  |
| D0236 |  | `besselY(1e-310, 0)`、`besselY(5e-324, 0)` | **R:** -Inf<br>**rStats.js:** -454.49387560035387、-473.99907342300429 |  |
| D0237 |  | `besselK(1, 1e12)`、`besselY(1, 1e12)`、`besselY(10, 1e8)` (大きな次数で、結果が範囲を大きく超える) | **R:** エラー "cannot allocate vector of size 7450.6 Gb"、警告付きの NaN<br>**rStats.js:** Inf、-Inf、-Inf をすぐに返す (次数に比例する漸化式の前に、結果の対数の上界・下界で判定する) |  |
| D0238 |  | `besselK(1e8, 2e8)` | **R:** 0<br>**rStats.js:** Inf |  |
| D0239 |  | `besselI(1e12, 2e5, expon.scaled = TRUE)`・`besselI(1e16, 1e7, expon.scaled = TRUE)` (I_(nu+1) / I_nu の連分数に 1e6 項より多く要る。#492) | **R:** 0<br>**rStats.js:** 3.910426939755009e-7、3.969525474770118e-9 (Debye の一様漸近展開。Rmpfr との差は 1e-15 以内。修正前の rStats.js は連分数を 1e6 項で打ち切り、25%・99.8% 小さい値だった) |  |
| D0240 |  | `besselI(1e308, 1e154, expon.scaled = TRUE)`・`besselK(1e308, 1e154, expon.scaled = TRUE)` (#492) | **R:** 警告 ("ncalc ... Arg. out of range?" と "precision lost in result") のあと、Windows の R 4.5.2 は異常終了 (segmentation fault)<br>**rStats.js:** 2.419707245191434e-155、2.0663656770612464e-154 (Debye の一様漸近展開。Rmpfr との差は 5e-16 以内) |  |
| D0241 |  | `besselJ(1e200, 1e50)`・`besselY(1e200, 1e50)`・`besselJ(1e40, 1e17)` (x が大きい漸近展開。#490) | **R:** NaN と警告 "nu=1e+50 too large for bessel_j() algorithm" (nu が 1e7 を超えるとすべて)<br>**rStats.js:** 6.831382541998361e-102、-7.949547116811557e-101、-6.538328107498253e-22 (Rmpfr との差は 3e-16 以内。nu^2 の冪は溢れるときに比 nu / x の形、nu ≥ 2^52 では nu / 2 + 1/4 の 2 での剰余を nu の 4 での剰余から) |  |

<a id="r-fails-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0059 |  | 1e200 前後の値の分散 | **R:** 二乗がオーバーフロー: 分散 Inf、t = 0、p = 1<br>**rStats.js:** 偏差を 2 のべき乗でスケーリングし、有限の結果 |  |
| D0060 |  | 1e-200 前後の値の相関 | **R:** アンダーフローして NA<br>**rStats.js:** 有限の結果 (D0059 と同じ) |  |
| D0246 |  | `weighted.mean(c(1e308, 1e308), c(1, 1))` など和が溢れる場合。重みの和だけが溢れる `weighted.mean(c(1e-308, 2e-308), c(1e308, 1e308))`。符号付きの重みが打ち消し合う `weighted.mean(c(1e308, 1e308, 1e308), c(1e308, -1e308, 1e-308))`。積がアンダーフローする `weighted.mean(1e-200, 1e-200)` | **R:** Inf。0。NaN。0<br>**rStats.js:** 1e308。1.5e-308。1e308。1e-200 (積の和と重みの和を厳密に求め、商を 1 回だけ丸める) | R: R 本体 |
| D0247 |  | `fivenum(c(1e308, 1e308))`、`hist(...)$mids`、Kaplan-Meier の中央値、`wilcox.test` の Hodges-Lehmann 推定値と midrange、三角分布の既定の最頻値、`splinefun` の `monoH.FC` の傾き (いずれも `(a + b) / 2`) | **R:** a + b が溢れると Inf<br>**rStats.js:** 中点 (a + b が溢れるときは a / 2 + b / 2) |  |
| D0248 |  | `hist(c(-1e308, 1e308), breaks = c(-1e308, 0, 1e308))$counts` (breaks が 3 個以下で、データの範囲が溢れる) | **R:** (2, 0) (数えるときのずらし幅 1e-7 × 範囲が Inf)<br>**rStats.js:** (1, 1): ずらし幅は範囲の半分から求めて 2 倍する |  |
| D0249 |  | `hist(c(-1e308, 1e308), breaks = "Scott")`、`breaks = "FD"` (有限のデータで範囲と Scott または Freedman-Diaconis の幅が溢れる) | **R:** エラー "invalid number of 'breaks'" (Inf / Inf)<br>**rStats.js:** breaks (-1e308, 0, 1e308): 区間数は、データを 2 の冪で割った範囲と幅から求める (FD は先に 5 桁に丸める) |  |
| D0250 |  | `hist(c(-1e308, 1e308), breaks = c(-1e308, 1e308))$density` (区間の幅が溢れる)。`hist(c(0, 1e308), breaks = c(0, 1e308))$density` (n × 幅が溢れる) | **R:** 0。0<br>**rStats.js:** 5e-309。1e-308 (幅かその半分を 2 の冪で割って計算し、丸めは 1 回) |  |
| D0251 |  | 1e150 程度のデータに対する e1071 の `skewness`、`kurtosis` | **R:** NaN (べき乗が溢れる)<br>**rStats.js:** 尺度によらない値 (偏差を 2 のべき乗でスケーリング) | R: e1071 |
| D0252 |  | `scale(c(1e200, 2e200, 3e200))`、`scale(c(1e-200, 2e-200, 3e-200))` | **R:** scale が Inf または 0、標準化値が 0 または ±Inf<br>**rStats.js:** -1, 0, 1 (二乗和をスケーリング) |  |
| D0276 |  | `cov(c(MAX, MAX, -MAX), c(-1e-308, -1e-308, 1e-308))` (`MAX` は double の最大値)、double の最大値に近い符号の異なる値の対応のある `t.test` | **R:** -Inf か NaN (正規化の前に偏差や差がオーバーフロー)<br>**rStats.js:** 約 -2.3969、相関は -1。対応のある検定は他の尺度と同じ結果 |  |
| D0305 |  | `sd(c(-1e308, -1e308, -1e308, -1e308, 1.5e308))` (分散が溢れる)、`sd(c(1e-200, 2e-200, 4e-200))` (分散がアンダーフローする)。そうしたデータの e1071 の `skewness`・`kurtosis` と変動係数 | **R:** Inf、0。NaN または 0<br>**rStats.js:** 1.118e308、1.53e-200 (2^-k の座標の偏差から sd を作る)。積率と変動係数は、どの尺度でも同じ値 | R: e1071 |
| D0306 |  | 同じデータの `scale(x)` と `prcomp(x)` (平均からの偏差 2e308 が溢れる) | **R:** `scale` は NaN、scale は Inf。`prcomp` は svd のエラー<br>**rStats.js:** `scale` は [-0.447, …, 1.789]、scale は 1.118e308。`prcomp` は sdev 1.118e308、範囲外のスコアは Inf (2^-k の座標で計算する) | 線形代数 |
| D0981 | 1.34.0 | 標準偏差 0 で中心が目標に一致するときの `processCapability` の Cpm | rStats.js は (USL − LSL) / (6 · 0) = Inf、R の式の形では 0 / 0 = NaN になります。 | R: qcc |
| D1022 | 1.34.1 | `hist(4, breaks = "Scott")`、`hist(4, breaks = "FD")` (値が 1 つ) | **R:** エラー "missing value where TRUE/FALSE needed" (1 つの値の標準偏差や IQR から幅を作る)<br>**rStats.js:** breaks (0, 5): `hist(4)` (Sturges) と同じ 1 区間 | R: R 本体 |
| D1183 | 1.35.1 | 欠測の度数がある c 管理図 | (`qcc`, 1.35.1): qcc はそのサイズを 0 と数え、サイズが等しくないとして停止します。rStats.js はそれを除外します。 | R: qcc |
| D1187 | 1.35.1 | qcc の推定が NA になる欠測値がある管理図 | (`qcc`、`cusum`; 1.35.1): 個々の値の cusum (そこでは qcc の MR 推定は NA。qcc は欠測の移動範囲を rStats.js と同じく除外する)、sizes または newsizes がある xbar.one (qcc の中心、std.dev が "SD" のときはその sd が NA)、サイズが等しくない np 管理図 (qcc の併合した割合が NA)。rStats.js は欠測値を除外します。 | R: qcc |
| D1188 | 1.35.1 | 欠測値と目標値がある管理図の processCapability | (`processCapability`, 1.35.1): qcc は停止します ("missing value where TRUE/FALSE needed")。LSL = USL = 目標値で標準偏差が 0 のときも同じです。rStats.js は欠測値を除外します。 | R: qcc |
| D1191 | 1.35.1 | サイズを超える度数がある p 管理図の OC 曲線 | (`ocCurves`, 1.35.1): qcc はプロットで停止します ("'x' and 'y' lengths differ"、二項分布からの NaN を伴う)。rStats.js は有効な度数の曲線を返します。 | R: qcc |
| D1192 | 1.35.1 | 中心、共分散、または newdata を与えた type が T2 の mqcc | (`mqcc`, 1.35.1): qcc は停止し ("'names' attribute must be the same length as the vector")、1e-300 付近のデータの共分散は R の solve で "exactly singular" になります。rStats.js は管理図を返します。 | R: qcc |
| D1424 | 1.35.1 | 欠測のあるデータの lowess と loess.smooth | (`lowess`・`loessSmooth`、1.43.0): R の `lowess` は y の NA を扱いません(並べた y を NA のまま、平滑化せずに返す)。`loess.smooth` は 2 値しか残らないと警告 ("span too small") とともに 0 を返します。rStats.js の `lowess` は止まり ("'y' contains missing values")、`loessSmooth` は残った値に当てはめます。experiments/fuzz1351-na-vec.R (1.43.0)。 | 平滑化; R: R 本体 |
| D1428 | 1.35.1 | 欠測のある qcc の個々の値の管理図 | (`qcc`、1.43.0): qcc の `type = "xbar.one"` は値が 1 つ欠測すると中心・標準偏差・管理限界を NA にします。rStats.js は欠測を中心と移動範囲から除きます。experiments/fuzz1351-na-vec.R (1.43.0)。 | R: qcc |

<a id="r-fails-data-files"></a>

### データファイル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1388 | 1.37.0 | readDta | : haven 2.5.5 が読めないファイルも読みます: 形式 120・121 (Stata 18 の別名変数。別名の値は別の frame にあり、欠測として読んで警告)、2 進の strL (GSO の型 129。形式の説明どおり NUL も含めてそのまま)、変数のないファイル。haven 2.5.5 はさらに 2 つを誤って読みます (新しい ReadStat、コミット 0fc1b47a は Stata の説明どおりに読む): 形式 119 の strL の参照はStata の `dta_119` では 3 + 5 バイトですが、haven は 2 + 6 バイトで書いて読みます (rStats.js は Stata の形で読み、haven のファイルも警告つきで読む)。形式 104〜108 の値ラベルを haven は読みません (LSF の 105 は "Unable to allocate memory" で止まる。foreign の `write.dta(version = 6)` のファイルのラベルは rStats.js では残る)。 | R: haven; R の誤り: 確定 |

<a id="r-fails-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0080 |  | `oneway.test` (Welch、既定) で定数の群が 1 つ | **R:** 重み n / 0 が無限で、すべて NaN ([1, 1, 1] と [2, 3, 4] の `oneway.test`)<br>**rStats.js:** その群の分散を 0 に近づけた極限。F = (ほかの群の w_i (m_i - m_z)^2 の和) / ((k - 1)(1 + 2 (k - 2) c))、c = ほかの群の 1 / (n_i - 1) の和 / (k^2 - 1)、df2 = 1 / (3 c)。F 12、自由度 (1, 2)、p 0.0742 で、同じデータの `t.test` (Welch) と同じ。定数の群が 2 つ以上では極限が分散の近づき方で変わるので、エラー "Welch's test is not defined with two or more constant groups" (R は NaN) (#313) |  |
| D0082 |  | 総和に比べて小さい周辺度数がある分割表の `chisq.test(x)$stdres` | **R:** E (1 - r / n)(1 - c / n) を倍精度で計算し、小さい周辺度数を落とす。[[2^52, 0], [0, 0.1]] で NaN、-Inf、-Inf、2^26 (正しくは 4 セルとも絶対値 2^26)。[[1e15, 7], [3, 11]] のような整数の表でも相対 2e-14 誤る<br>**rStats.js:** 補数 1 - r / n、1 - c / n をほかの行・列の和 / n とし、O - E と分散を倍精度 2 倍長で計算して最後に 1 回丸める。4 セルとも 2^26、2 つ目の例は 21912524.504463962 (真の値を丸めたもの)。通常の表でも R と末尾のビットが違うことがある (#382) | R: R 本体 |
| D0085 |  | 尺度が大きく違う群 (ある群の散らばりが最大の値の 2^-1022 倍未満) での `oneway.test` (Welch)、`var.test`、car の `leveneTest` | **R:** [1e200, 2e200]、[0, 1e-100]、[5, 7] の `oneway.test` は NaN (1 群目の分散が溢れる)。`var.test(c(1e308, 1e308), c(0, 1e-100))` は F Inf、p 0 (1 群目の var が Inf)。[1e308, 1e308] と [0, 1e-100] の `leveneTest` は F 6.2e31、p 1.6e-32<br>**rStats.js:** 共通の座標で分散 (や偏差) が正規化数の範囲を下回るときだけ、各群を自分の座標で計算する (`bartlettTest` の #270 と同じ)。F 15、df2 4/3。比 0、F 0、p 0。F Inf、p 0 (偏差が 0 なのは片方の群だけ)。それ以外は以前と同じビット (#393) | R: R 本体, car |
| D0156 |  | `binom.test(0, 1e20)`、`poisson.test(0, r = 1e20)` (2^53 を超えるカウント) | **R:** エラー "result would be too long a vector"<br>**rStats.js:** p 値を返す (二分法は中点が端点に丸まったところで止める。以前は終わらなかった) | R: R 本体 |
| D0157 |  | DescTools の `BinomCI(method = "midp")` の片側水準 0.5 (`sides = "right"`、両側水準 0) | **R:** エラー "f() values at end points not of opposite sign" (根が探索区間の外)<br>**rStats.js:** `binomCI`: 根 (mid-p の中央値) | R: DescTools |
| D0158 |  | epitools の `oddsratio(method = "midp")` でセルに 0 があるか、オッズ比が 1000 を超えるとき (`[[0, 10], [5, 5]]`、`[[100, 1], [1, 100]]`) | **R:** エラー "f() values at end points not of opposite sign"<br>**rStats.js:** `oddsRatio`: 台の端では exact2x2 の約束 (推定値と限界が 0 か Infinity)、それ以外は根 | R: epitools, exact2x2 |
| D0161 |  | `poisson.test(c(5, 5), T = c(1e308, 1e308))`、`T = c(1e-308, 1e-308)` | **R:** p 値 0 (p0 = r T1 / (r T1 + T2) = 0)、期待度数 NaN。率比 NaN<br>**rStats.js:** p 値 1、期待度数 5、率比 1 (和が溢れる・正規の範囲を下回るときは T2 / T1 の比で計算する) | R: R 本体 |
| D0162 |  | `binom.test(5, 10, conf.level = 1 - 1e-16)` と `poisson.test` (alpha が 1e-8 未満) | **R:** 上限を 1 - alpha から求め、桁が落ちる (1 - 1e-16 では 1 と Inf)<br>**rStats.js:** 上限を上側確率 alpha そのものから求める (0.99981、52.549)。alpha が 1e-8 以上なら R と同じ | R: R 本体 |
| D0163 |  | `var.test`、`prop.test`、`mantelhaen.test`、`t.test`、ICC、`cor.test`、一元配置の対比、lm の `confint`・`predict`、glm のプロファイル区間、`coxph`、`survfit`、equivalence の `tost` の区間、TrialSize の標本サイズと WebPower の検出力 (1.44.0。WebPower の根の探索はそこで止まる) も同じ (alpha、標本サイズでは beta も、が 1e-8 未満) | **R:** 1 - alpha や (1 + level) / 2 が 1 に丸まり、限界が 0・NaN・Inf<br>**rStats.js:** 上側確率 alpha を分位点関数に渡す | 効果量・検出力・標本サイズ, 線形モデルと分散分析, 生存時間解析; R: TrialSize, WebPower, equivalence |
| D0164 |  | 度数が 1e150 前後の `mantelhaen.test` (度数の積が溢れる) | **R:** 統計量と p 値が NaN (分散で Inf / Inf)<br>**rStats.js:** その場合だけ比を先に作る。釣り合った表では統計量 0、p 値 1 |  |
| D0165 |  | 度数が 1e103 前後以上の I x J x K の `mantelhaen.test` (t^2 (t - 1) と共分散の積が溢れる)。例: すべてのセルが 1e103 | **R:** エラー "NA/NaN/Inf in foreign function call" (共分散で 0 × Inf)<br>**rStats.js:** その場合だけ共分散の各要素を r_i (d - r_ii / t) (d - c_jj / t) c_j / (t - 1) で作り、層の合計や層をまたぐ和が溢れるときは全度数を 2 の冪で割る。釣り合った表では統計量 0、それ以外も厳密な計算と 1 ulp 以内 |  |
| D0166 |  | 層の合計や層をまたぐ和が溢れる 2 x 2 x K の `mantelhaen.test` (1e308 前後の有限な度数) | **R:** エラー "missing value where TRUE/FALSE needed" (合計が Inf、差が NaN)<br>**rStats.js:** その場合だけ全度数を偶数乗の 2 の冪で割り、統計量はその冪で、対数オッズ比の標準偏差はその平方根で戻す。釣り合った表では統計量 0、推定値 1、それ以外も厳密な計算と数 ulp 以内 |  |
| D0167 |  | D >= 1/2 で p 値が極小の `ks.test(x, "punif", exact = TRUE)` (D = 0.9、n = 20・50・99) | **R:** 0、8.9e-16、2.0e-15 (1 - P(D < d) で桁が落ちる)<br>**rStats.js:** 2.0e-20、2.0e-50、2.05e-99。d >= 1/2 では P(D >= d) = 2 P(D+ >= d) を正の項の和で求める | R: R 本体 |
| D0168 |  | D < 1/2 で p 値が小さい 1 標本・両側の `ks.test(x, F, exact = TRUE)`。例: x = (1:99)/99、F(q) = 0.51 q (D = 0.49) | **R:** 1.998e-15 (1 - P(D < d) で、絶対精度 1e-15 だけ。p = 3e-3 で相対誤差 8e-13)<br>**rStats.js:** 1.9222472248029e-22 (Rmpfr 1.9222472248029365e-22)。2 P(D+ >= d) < 1e-2 のときだけ、P(D >= d) を正の項の和 (境界の間の経験過程の二項分布の遷移) で求める。p 値がそれより大きくなりうるときは R と同じ。その和に 2^28 項より多く要るとき (n が大きく D が小さい) は R と同じ 1 - P(D < d) (#483) | R: R 本体 |
| D0169 |  | 有限なデータの範囲や偏差が溢れる `quade.test`・`fligner.test` (-1e308〜1e308 と -9e307〜9e307 の行) | **R:** どちらも Inf で同順位になり、尺度を変えると結果が変わる<br>**rStats.js:** その場合は共通の 2 の冪で割ってから計算し、どの尺度でも同じ結果 |  |
| D0170 |  | `wilcox.test(c(1e308, 1.1e308, 1.2e308), mu = -1e308)` と 2 標本の `x - mu` (`mu` との差が溢れる有限なデータ) | **R:** 差がどれも Inf で同順位になり、正規近似で V = 6、p = 0.1489 (y = 1:3 に対して W = 9、p = 0.0636)<br>**rStats.js:** その場合だけ差を半分の単位 (x / 2 - mu / 2) で作り、真の差の順位を付ける。正確な p = 0.25 (W = 9 では 0.1) | R: R 本体 |
| D0171 |  | 不一致の度数がない組を含む r x r 表の `mcnemar.test` | **R:** 統計量と p 値が NaN<br>**rStats.js:** その組の寄与を 0 にする (自由度は変えない) |  |
| D0172 |  | `cor.test(c(1, 2), c(1, 2), method = "kendall", exact = FALSE)` (n = 2) | **R:** 統計量と p 値が NaN: 分散の 2 つ目の同順位の項が 0 / 0 (分母に n − 2 = 0)<br>**rStats.js:** z = 1、p = 0.3173: その項を 0 にする (同順位の組はどれも 2 個以下) | R: R 本体 |
| D0173 |  | `cor.test(c(1e-300, 2e-300, 3e-300), c(1, 2, 3))` (Pearson。平方和がアンダーフローする) | **R:** NaN と警告 "the standard deviation is zero"<br>**rStats.js:** r = 1 (データを 2 の冪で正規化する)、警告なし | R: R 本体 |
| D0221 |  | n = 179 の 3 × 5 表に対する `fisher.test` | **R:** 既定の workspace で FEXACT error 7<br>**rStats.js:** 0.2023726720757 (0.65 秒) |  |
| D0222 |  | 非常に大きな n (たとえば 3000) での `wilcox.test(exact = TRUE)` | **R:** `psignrank` が NaN を返す。同順位かゼロがあると、値が約 1024 個を超えると "overflow error: cannot compute exact distribution"<br>**rStats.js:** 計算できる (同順位かゼロがあるときは時間の上限、約 n = 2400 まで: [performance.md](performance.md#上限)) | R: R 本体 |
| D0223 |  | `wilcox.test(x, y, exact = FALSE)` (正規近似) で、すべての値が同じ場合 (`wilcox.test(1, 1, exact = FALSE)` など) | **R:** p が NaN (0 / 0。ここでの R 4.6 の既定である正確な条件付き検定は 1)<br>**rStats.js:** 1 (W はいつも期待値に等しい)。どの alternative でも | R: R 本体 |
| D0243 |  | `ansari.test(c(1, 2), c(-1, -2), exact = FALSE, conf.int = TRUE)` (標本の正の比がない: x がすべて 0 の片側、y がすべてその反対側。#506) | **R:** 警告 "samples differ in location: cannot compute confidence set, returning NA" のあと、エラー "invalid 'xmin' value"<br>**rStats.js:** 区間の端と推定値は NaN (このようなデータでの正確な方法の区間と同じ)。警告は "samples differ in location ..." (その前の R の `min`・`max` の値がないという警告は含めない)。統計量と p 値は R と同じ | R: R 本体 |
| D0245 |  | `ansari.test(c(1e-308, 1.2e308, 1.3e308, 1.4e308, 1.5e308), 1.1e308, conf.int = TRUE)` と `ansari.test(c(-2e-160, -1e-160, 1e-160, 2e-160, 1e140), c(5e-150, -5e-150), conf.int = TRUE)` (有限の比 s で x / s が Inf に溢れるか 0 に潰れ、AB(s) の順位で異なる観測値が同順位になる) | **R:** 推定値 0.6364、区間 [2e-11, 4e-11]<br>**rStats.js:** 推定値 1.3182、区間は NaN (信頼集合なし)。溢れない同じ順序のデータ (`c(1e-308, 1.2, 1.3, 1.4, 1.5)` と 1.1、1e140 の代わりに 1e-140) と同じ。そのときだけ、順序を保つ x / s の比較で順位を付ける (#507) | R: R 本体 |
| D0266 |  | 1e-200 や 1e155 程度のデータでの `t.test`、`oneway.test`、`var.test`、`bartlett.test`、PMCMRplus の `tukeyTest`/`gamesHowellTest`、`pairwise.t.test` | **R:** "data are essentially constant" か NaN (分散が 0 にアンダーフロー、またはその二乗がオーバーフロー)<br>**rStats.js:** 尺度によらず同じ結果 (データを 2 の冪で正規化。丸め誤差なし) | 多重比較; R: PMCMRplus |
| D0268 |  | `chisq.test(c(1e200, 1e200), p = c(0.1, 0.9))`、`chisq.test(matrix(1e200, 2, 2))`、`mcnemar.test`・`prop.test`・`mantelhaen.test` の Pearson 型の項 | **R:** Inf か NaN (偏差の二乗や周辺度数の積がオーバーフロー)<br>**rStats.js:** 3.56e200、0 (必要なときは (d / sqrt(e))^2、(a / n) b の順で計算) | R: R 本体 |
| D0269 |  | `mcnemar.test(matrix(c(0, 8e307, 1e308, 0), 2))` (不一致の組の和がオーバーフロー) | **R:** NaN<br>**rStats.js:** 2.22e306 (その組の項を、差は 2^520、セルは 2^1040 を単位として計算。尺度の変更は厳密で、戻す必要もない) | R: R 本体 |
| D0270 |  | `prop.test(c(6e307, 4e307), c(1e308, 1e308), correct = FALSE)` (試行数の合計がオーバーフロー) | **R:** Inf (プールした割合が 0)<br>**rStats.js:** 8e306 (プールした割合を、両方の合計を 2^s (2^s は群の数以上) を単位にして計算) | R: R 本体 |
| D0271 |  | `chisq.test(c(1e308, 1e308))` など、度数の合計がオーバーフローする適合度検定 | **R:** NaN (期待度数が Inf)<br>**rStats.js:** 統計量 0、期待度数 1e308 (度数を 2^s (2^s はセルの数以上、s は偶数) を単位にして計算し、期待度数と統計量は 2^s 倍、残差は 2^(s/2) 倍で戻す) | R: R 本体 |
| D0272 |  | `chisq.test(c(1, 1), p = c(1e308, 1e308), rescale.p = TRUE)` (有限の重みの合計が溢れる) | **R:** 統計量 Inf、p 値 0 (Inf で割った重みがすべて 0)<br>**rStats.js:** 統計量 0、p 値 1 (重みを 2^e (2^e はセルの数以上) を単位にしてから割る。Issue #303) | R: R 本体 |
| D0275 |  | 1e±200 程度のデータでの `zTest` (BSDA の `z.test`)、effectsize の `cohens_d`/`hedges_g`、irr の `icc`、psych の `alpha`、nortest の `ad.test`/`cvm.test`/`lillie.test`/`sf.test`/`pearson.test`、`aov`、`TukeyHSD`、car の `leveneTest`、`lm`、`anova`、`aov(... + Error())`、afex の `ges`、TOSTER の `t_TOST` と `tsum_TOST` | **R:** NaN、0、±Inf、または異なる検定結果 (データの二乗がオーバーフロー・アンダーフロー)<br>**rStats.js:** 尺度によらず同じ結果 (平均を引く前にデータを 2 の冪で正規化。平方和、MSE、標準誤差、区間は出力時に単位を戻す) | 一致度・信頼性・因子分析, 線形モデルと分散分析, 多重比較; R: BSDA, TOSTER, afex, car, effectsize, irr, nortest, psych |
| D0277 |  | `t.test(x, mu = 1e100)`、`t.test(1:4, mu = 1e6)` (mu が区間より桁違いに大きい) | **R:** 区間が [0, 0]。[0.44573974329978228, 4.5542602567002177] で 1.4e-10 ずれる (mu + (t ± q) stdErr の形で計算。mu が無限大なら NaN)<br>**rStats.js:** 推定値を中心とする区間 (mu に依存しない): [0.44573974323947896, 4.5542602567605215]。mu か t stdErr が abs(推定値) + q stdErr の 16 倍を超えるとき、または R の形の端が有限でないときだけ。それ以外は R の形で R と同じビット | R: R 本体 |
| D0295 |  | `shapiro.test(c(-1e308, 0, 1e308))` (範囲が溢れる) | **R:** NaN<br>**rStats.js:** W = 1。`shapiro.test(c(-1, 0, 1))` と同じ (先にデータを 2 の冪で割る) | R: R 本体 |
| D0387 |  | `poisson.test(c(1e308, 0), r = 2, T = c(1, 1e308))` と `poisson.test(c(1e300, 0), r = 2, T = c(1e-10, 1e308))` (n r T1 と r T2 / T1 が溢れる場合の期待度数) | **R:** NaN (bgrat の警告つき)。0<br>**rStats.js:** 2。2e-18 (1.49.2。D1657)。n r T1 / (r T1 + T2) を n、r、T1、T2 の仮数で計算し、2 の冪を最後に掛ける (Issue #481) | R: R 本体; 報告: R085 |
| D0393 |  | `prop.trend.test(c(5e307, 5e307), c(1e308, 1e308))` と `prop.trend.test(c(1, 0), c(1e300, 1e300))` (度数の合計や重み n / (p (1 - p)) が溢れる場合) | **R:** エラー "NA/NaN/Inf in 'x'" (lm.wfit)<br>**rStats.js:** 統計量 0 (p 値 1) と 1。プールした比率を 2 の冪で割った度数から求め、重み n_i 2^-k で回帰して、統計量に 2^k を掛けて戻す。それ以外は R の式 | R: R 本体 |
| D0395 |  | `bartlett.test(list(c(1e200, 1.000000000000001e200), c(0, 1e-100)))`、`bartlett.test(list(c(1e200, 2e200, 4e200), c(1e-200, 2e-200, 4e-200)))` など、ある群の分散が最大の絶対値の二乗の約 2.2e-308 倍より小さい場合 | **R:** NaN<br>**rStats.js:** 874.084 (p 4.2e-192)、2945.09。共通の尺度で分散がアンダーフローするときだけ、各群の分散をその群の尺度で求め、分散とプールした分散 (log-sum-exp) の log を最大の尺度からの相対で計算する | R: R 本体 |
| D1004 | 1.34.1 | 統計量が 0 のすぐ上の丸めの残り (1e-17〜1e-120。F(x) が丸めを除いて i / n に等しい) のときの `ks.test(x, "pnorm", ..., alternative = "less" または "greater")` (1 標本、正確) | **R:** p 値が NaN<br>**rStats.js:** 1 (D⁺ または D⁻ がほぼ 0 以上である確率) | R: R 本体 |
| D1320 | 1.35.1 | 空の行または列を持つ表のオッズ比のスコア区間 | (method が "score" の `oddsRatio`、epiR の epi.2by2; 1.35.1): epiR は停止します ("missing value where TRUE/FALSE needed"、"f() values at end points not of opposite sign"、"object 'ceval.p' not found")。rStats.js は推定値 NaN と [0, Inf] を返します (0 のセルでは 0 とその上限)。 | R: epiR |
| D1321 | 1.35.1 | R のコードが停止する free1way | (`free1way`, 1.35.1): R の Newton 反復は失敗し ("step size ... has reduced below minstepsize")、最大値の手前で停止し、1e8 の重みでは開始点で止まります。打ち切りのある応答で exact = TRUE は停止します ("invalid 'times' argument")が、rStats.js は "cannot compute exact permutation distribution in free1way" と警告して (3 群での R と同じ)、漸近分布を使います。また歩みのないブロックでは R は停止しますが ("argument must be coercible to non-negative integer")、rStats.js はそれを除外します (シフトについての情報を持たないため)。 | R: R 本体 |
| D1352 | 1.35.1 | 予測変数に欠測値がある 1 つの応答の 2 つの ROC 曲線の共分散 | (`covRoc`, 1.35.1): rStats.js は (rocTest や pROC の roc.test と同じく) 完全な観測で曲線を対にします。pROC の cov は停止する ("incompatible dimensions"、"subscript out of bounds") か、曲線をそのまま取ります (完全な症例での値が rStats.js の 1.1185e-4 のところ、1.6835e-4)。 | R: pROC |
| D1366 | 1.35.1 | R が停止または収束しない場合の TOSTER のブートストラップ検定と Wilcoxon 検定 | (`bootTTOST`, `wilcoxTOST`; 1.35.1): TOSTER は停止します (eqbound_type が SMD のとき "'mu' must be a single number"、その分位点で "'partial' index 0 outside bounds"、"missing values and NaN's not allowed"、"missing value where TRUE/FALSE needed")。また 0 と同順位を含む 1e300 程度のデータでは、R の正規近似の区間の根探索 (絶対許容誤差 1e-4) が 1000 回の反復で収束せず、0 での跳びの付近のどこかで停止します (限界が −2.46e58 になります。尺度 1 では 8.8e-5 です)。rStats.js は結果を返します。 | R: TOSTER |
| D1426 | 1.35.1 | TOSTER の log_TOST と pracma の barylag は欠測で止まる | (`logTOST`・`barylag`、1.43.0): `log_TOST` は x や y に NA が1 つでもあると止まります ("missing value where TRUE/FALSE needed")。TOSTER の `t_TOST` と `wilcox_TOST` は除きます。`barylag` は節点が欠測だと止まります。rStats.js の `logTOST` は `tTOST` と同じく欠測を除き、`barylag` は NaN を返します。experiments/fuzz1351-na-vec.R (1.43.0)。 | 数値計算; R: TOSTER, pracma |
| D1470 | 1.44.3 | x か y が定数の対応のある `tTOST` | (`tTOST`、`logTOST`、1.44.3): 対の相関は定義されません。TOSTER は (cor からの)警告 "the standard deviation is zero" を出したうえで、既定の区間、SMD の境界、反復測定の補正のいずれでも停止し("object 'Best.Low' not found")、goulet と t の区間では標準化差の行全体が NA です。rStats.js は同じ警告を出し、検定と、相関を要しない標準化差 (Hedges's g(z) と nct の区間) を返します。goulet・t・z の区間では推定値はそのままで、標準誤差と区間は NaN になり、理由を述べる警告を付けます。反復測定の補正 (`rmCorrection`) は原因を述べるエラーです (1.44.3 より前は根の探索の "lower < upper is not fulfilled")。experiments/review1443-tests6-fix1.R (1.44.3)。 | R: TOSTER |
| D1487 | 1.45.1 | 空の水準がある clinfun の jonckheere.test | (`variant: "clinfun"` の `jonckheereTest`、1.45.1 の点検): `levels` に挙げた観測のない水準は除きます。DescTools の JonckheereTerpstraTest や PMCMRplus の jonckheereTest と同じです (その水準のないデータと同じ統計量と p 値)。clinfun の `jonckheere.test` は、空の水準を持つ順序因子で止まります (dwilcox の "NaNs produced" の後に "NA/NaN/Inf in foreign function call") (experiments/levels/06-order.txt・07-order-more.txt)。 | R: DescTools, PMCMRplus, clinfun |
| D1325 | 1.47.0 | PMCMRplus の Friedman 型の検定の 1 ブロック | (`frdAllPairsConoverTest`・`frdAllPairsNemenyiTest`・`frdManyOneNemenyiTest`・`pageTest`、1.35.1。1.47.0 で見直し): 1 ブロックでは PMCMRplus の Friedman 型の多重比較は止まります ("dim(X) must have a positive length")。rStats.js は NaN を返します (自由度がないため)。PMCMRplus の pageTest はそのブロックの順位で検定し (順位 1〜4 で z 1.5588、L 30)、rStats.js も同じです。pageTest の欠測値は 1.47.0 から PMCMRplus と同じくそのブロックの最後に順位づけします (D0678。以前はエラー)。 | 多重比較; R: PMCMRplus |
| D1521 | 1.47.0 | 1e300 付近の予測値の 2 曲線の Obuchowski の共分散 | (`covRoc` の `method: "obuchowski"`; 1.47.0): pROC の共分散は NaN です (部分 AUC と McClish の補正の有無によらず。そこでの分散は値を返す)。群ごとの予測値の相関が溢れるためです。予測値を 2^−997 倍すると pROC の部分 AUC (0.8, 1) の補正前の共分散は −1.717e−6 で、rStats.js (単位に依存しない) と同じです。experiments/w147/w3/23b-obu-partial-curve.R。 | R: pROC |
| D1605 | 1.49.2 | "less" で delta を解く `power.free1way.test` | (`powerFree1wayTest`, 1.49.2): R は解けません。rStats.js は対立仮説の側を探します。 |  |

<a id="r-fails-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0267 |  | 1e±150 程度のデータでの `t.test`、`gamesHowellTest`、`cohensD`、ICC の二元配置の限界の Welch 自由度 | **R:** NaN (標準誤差の 4 乗)<br>**rStats.js:** 尺度によらず同じ自由度 | 効果量・検出力・標本サイズ |
| D0887 | 1.28.0 | R が止まるか NA を返す所 | 2 群では kwManyOneConoverTest・williamsTest・shirleyWilliamsTest ("subscript out of bounds")と frdManyOneNemenyiTest ("'sigma' not specified") の代わりに 1 つの比較を計算します。scheffeTest・williamsTest で 1 例だけの群は (R はすべて NA) 併合分散から外します。群のラベルは文字列でも受け付けます (R は "all group levels must be finite")。群の中が一定の場合、scheffeTest・scheffePostHoc・williamsTest はエラーです (tukeyTest と同じく「併合した群内分散が 0」。R は Inf)。ブロック計画の欠測は分かりやすいメッセージのエラーです (R は dimnames についてのエラー)。 | R: R 本体 |
| D1326 | 1.35.1 | 退化した群での多重比較 | (`tukeyTest`、`dunnTest` とそのほかの PMCMRplus 方式の検定, 1.35.1): 統計量が NaN のとき、mvtnorm は停止します ("'upper' (or 'lower') not specified or contains NA")。PMCMRplus のスチューデント化された範囲の p 値は、Welch の自由度が 2 未満のとき NaN になります。その tukeyTest は、値が 1 つの群があるとすべてで NA を返します (rStats.js はほかの群の分散を併合します)。dunn.test はすべての値が等しいと停止します。rStats.js は統計量と p 値を返します (定義されないところでは NaN)。 | R: PMCMRplus, dunn.test, mvtnorm |
| D1430 | 1.35.1 | 値がすべて欠測の群 | (`pairwiseTTest`・`pairwiseWilcoxTest`・`kwManyOneDunnTest`・`dunnettTest`・`kwManyOneConoverTest`・`williamsTest`・`shirleyWilliamsTest`、1.43.0): R は値のない群の水準を残します。`pairwise.t.test` はすべての比較を NA にし (併合した標準偏差が NA)、`pairwise.wilcox.test` と PMCMRplus の多対一の検定は止まります ("not enough 'y' observations"、"subscript out of bounds")。rStats.js はその群を、ラベルが欠測のときと同じく除き、残りを比べます。experiments/fuzz1351-na-group.R (1.43.0)。 | R: PMCMRplus |

<a id="r-fails-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0331 |  | `pwr.chisq.test(w = 1e200, N = 100, df = 3)`、`pwr.f2.test(f2 = 1e308)`、`pwr.anova.test(f = 1e200)` (非心度が溢れる) | **R:** NaN<br>**rStats.js:** 検出力の極限 1。`powerAnovaTest` は、積だけが溢れる場合は between.var / within.var を先に計算する | R: pwr |
| D0332 |  | `pwr.2p2n.test(h = 1e-100, n1 = 1e200, n2 = 1e200)` (n1 n2 が溢れる) | **R:** 1<br>**rStats.js:** 0.10895461755061556。積が溢れる場合 (有限の標本サイズ) は、実効的な標本サイズ n1 n2 / (n1 + n2) を a / (1 + a / b) (a <= b) で作る | R: pwr |
| D0333 |  | `ES.w1(c(0.5, 0.5, 0), c(0.5, 0.5, 0))` や、空の行・列がある `ES.w2` (両方の確率が 0 のセル) | **R:** NaN (0 / 0)<br>**rStats.js:** そのセルは 0 を足す (ここでは 0)。p0 = 0 < p1 は R と同じく Inf | R: pwr |
| D0334 |  | `ES.w1(c(1e-320, 1), c(1e-200, 1))` ((p1 - p0)^2 がアンダーフローする。Issue #264)、`ES.w1(c(0, 1), c(1e-300, 1))` | **R:** 0。NaN (0 / 0)<br>**rStats.js:** 1.0000055664551364e-40 (Rmpfr 1.00000556645513627e-40)。Inf (p0 = 0 < p1。差が大きいときと同じ)。差の 2 乗が正規化数の範囲より小さいときだけ、項を (d / sqrt(p0))^2 で計算する | R: pwr |
| D0335 |  | `ES.w2(matrix(c(1e-200, 0, 0, 1), 2))` (独立のときのセルの確率 r c = 1e-400 がアンダーフローする。Issue #265)、`ES.w2(matrix(c(1e-160, 1e-170, 1e-170, 1), 2))` (r c が非正規化数) | **R:** NaN (0 / 0)。1<br>**rStats.js:** 1。0.9999999998999998 (Rmpfr 0.99999999989999997)。r c が正規化数の範囲より小さいとき (行和・列和は 0 でない) だけ、項を行和・列和の平方根から (p / sqrt(r c) - sqrt(r c))^2 で計算する | R: pwr |
| D0338 |  | `power.anova.test(groups = 1e200, n = 1e200, between.var = 1e8, within.var = 1e308)` (df1 = 1e200、df2 = Inf、非心度 1e100。Issue #272) と `power.anova.test(groups = 1e17, n = 2, between.var = sqrt(1e17) / 1e17, within.var = 1)` (両方の自由度が 1e16 を超える) | **R:** NaN。1 (pnchisq が収束しない警告つき)<br>**rStats.js:** 0.17418726161793208 (pnorm(qnorm(0.95) - 1 / sqrt(2), upper) = 0.1741872616179323 と O(1e-100) まで同じ。修正前は 0.760)。0.2595110241630547 (256 ビットの参照値は 0.25951102181670718。修正前は 0.2595111267699508)。両方の自由度が 1e16 を超えるとき (groups - 1 > 1e16) は、`pwr.anova.test`・`pwr.f2.test` (#200、#202) と同じく F の正規近似の検出力を返す | R: R 本体, pwr |
| D0339 |  | `pwr.f2.test(u = 1e308, v = 1e308, f2 = 1e-308)` (u + v が溢れる。非心度は 2。Issue #202) と `pwr.f2.test(u = 1e24, v = 1e24, f2 = 1e-12)` (両方の自由度が 1e16 を超える) | **R:** NaN。1 (pnchisq が収束しない警告つき)<br>**rStats.js:** 0.04999999999999999 (極限は 0.05 + 1e-155)。0.25951102284186195 (修正前は 0.2591899066123998、1e32 以上では 0)。有限の u + v が溢れるときだけ、非心度を 2 f2 (u / 2 + v / 2 + 0.5) で計算する。両方の自由度が 1e16 を超えると F の臨界値は double で 1 より先の桁が数桁しか残らない (約 1e33 より上では 1 に丸まる) ので、F の正規近似 (平均 1 + ncp / u、分散 2 (1 + 2 ncp / u) / u + 2 (1 + ncp / u)^2 / v) の検出力を返す。近似の誤差は O(1 / sqrt(u)) で、Rmpfr と比べて u = v = 1e17 で 2.3e-9、1e20 で 7e-11 (厳密な経路の pf(qf(...)) はそれぞれ 1e-7、3e-6 ずれていた。R はそこで 1 を返し、警告が出る) | R: pwr |
| D0340 |  | `pwr.anova.test(k = 1e160, n = 1e160, f = 1e-160)` (k n が溢れる。非心度は 1。Issue #200)、`pwr.anova.test(k = 3, n = 1e308, f = 1e-154)`、`pwr.anova.test(k = 1e40, n = 2, f = 1e-10)` (両方の自由度が 1e16 を超える) | **R:** NaN。NaN。1 (pnchisq が収束しない警告つき)<br>**rStats.js:** 0.04999999999999999 (極限は 0.05 + 7e-82)。0.32152403656716766 (n = 1e300、f = 1e-150 の R の値は 0.3215240365671677)。0.259511022841444 (修正前は 0)。有限の値で k n f^2 が有限でないときだけ、4 つの因子を 2 の冪でそろえて掛ける。両方の自由度が 1e16 を超えるとき (k - 1 > 1e16) は、`pwr.f2.test` (#202) と同じく F の正規近似の検出力を返す | R: pwr |
| D0341 |  | df が非常に大きい effectsize の `hedges_g` (Hedges の J を、df log df ほどの 2 つの lgamma の差で計算) | **R:** df = 1e10 で J が 0.99997 (相対誤差 3e-5)、1e14 で 1.28、1e16 で 1e-14。1e6 でも 3e-10 ずれる<br>**rStats.js:** lgamma の差を直接計算する (`lgammaDiff`)。大きな df では丸めの範囲で 1 - 3/(4 df - 1) | R: effectsize |
| D0342 |  | effectsize の `cohens_d(c(1, 1 + eps), mu = -1)` (t = 2^54 で t ± 1 が t に丸まる) と `hedges_g` | **R:** `optim` のエラー "function cannot be evaluated at initial parameters"<br>**rStats.js:** d 1.27e16、区間 [3.99e14, 2.86e16] (非心度の探索を t ± (1〜2 ulp) から始める) | 数値計算; R: effectsize |
| D0343 |  | 1e154 程度のデータの aov の effectsize の `eta_squared`・`omega_squared`・`epsilon_squared` (`Error()` 付きと afex の `aov_ez` も) | **R:** NaN (平方和が溢れる)<br>**rStats.js:** 単位を変えた同じデータと同じ値。当てはめたときの平方和 (応答を 2 の冪で割ったもの) を使い、比をとる前に共通の 2 の冪で割る | R: afex, effectsize |
| D0386 |  | `power.t.test(n = 10, delta = 1e308, sd = 1e308)` など、非心度は有限だが sqrt(n / ts) × delta が溢れる delta・sd | **R:** 検出力 1 (非心度が Inf)<br>**rStats.js:** 0.56198。delta = sd = 1 と同じ検出力 (積が溢れるときだけ比 delta / sd を先に作る) | R: R 本体 |
| D1312 | 1.35.1 | 空の行または列を持つ行列の esW2 | (`esW2`, 1.35.1): rStats.js ではそれらのセル (p0 = p = 0) は何も加えません。R の和には 0/0 があり、NaN になります。 | R: R 本体 |
| D1332 | 1.35.1 | 対照群に相異なる時刻が 1 つのパイロットの生命表 | : powerSurvEpi は停止します ("replacement has length zero"、"non-character argument")。survival の timefix がほぼ等しい時刻を併合する場合も同じです。rStats.js は 1 行の生命表を返します。 | R: powerSurvEpi, survival |
| D1450 | 1.44.0 | gamma = 0 とハザードに等しい gamma での TrialSize の生存の標本サイズ | (`twoSampleSurvivalEquality`、`twoSampleSurvivalEquivalence`、`twoSampleSurvivalNis`、1.44.0): R の `TwoSampleSurvival.Equality`・`.Equivalence`・`.NIS` は、ヘルプが一様な登録と呼ぶ `gamma = 0` (ヘルプの例は 0.00001 を渡す) と、`gamma` が `lam1` か `lam2` に等しいとき (分散が 0/0) に NaN を返し、その近くで桁を失います (gamma = 1e-12 で相対 6e-7、gamma = λ(1 − 1e-12) で最大 2.4e-3)。rStats.js は分散の極限 (一様な登録。gamma = λ では λ² / [1 − λ T0 e^(−λT) / (1 − e^(−λT0))]) を計算し、その近くでも桁を保ちます。それ以外は R と同じ値です。R は 2 つの分散も表示しますが、rStats.js は表示しません。experiments/ssize144-probe1.R、ssize144-log.md (段階 2)。 gamma × taccrual が −700 未満 (登録期間の終わりに登録が集中) でも、R は e^(−γT0) が溢れて NaN を返し、rStats.js は値を返します (1.44.0 の段階 3、experiments/fuzz1351-ssize-trial.R)。 R の事象確率は 1 + a b の形のため、事象の確率 P が小さいところ (ハザードに比べて短い試験) でも相対で約 1e-16/P の桁を失います (λT = 1e-8 で 4e-8)。rStats.js は非負の項の和として計算します (数 ulp 以内)。 | R: TrialSize |
| D1454 | 1.44.0 | 尺度が 2 乗の範囲を超えるときの TrialSize の標本サイズ | (`twoSampleMeanEquality`、`twoSampleMeanEquivalence`、`twoSampleMeanNis`、`twoSampleSurvivalEquality`、`twoSampleSurvivalEquivalence`、`twoSampleSurvivalNis`、`coxEquality`、`coxEquivalence`、`coxNis`、`mcnemarSampleSize`、1.44.0): sigma・マージン・ハザード・試験の長さ・gamma・対数ハザード比・psai の絶対値が 1e150 を超えるか 1e-150 未満だと、R はそれらを 2 乗して Inf・0・NaN、または非正規化数で桁を失った値を返します (sigma 2.85e-160 の `TwoSampleMean.Equality` は 47.99165 に対して 47.99259。psai = 1e300 の `McNemar.Test` は NaN)。rStats.js は先に商を作るので、どの尺度でも同じ大きさを返します。1.44.0 の段階 3、experiments/fuzz1351-ssize-trial.R。 | R: TrialSize |
| D1455 | 1.44.0 | ともに 0 かともに 1 の等しい 2 つの比率 | (`twoSampleProportionEquality`、1.44.0): p1 = p2 がともに 0 かともに 1 のとき、R は 0/0 で NaN を返します。rStats.js は、ほかの p1 = p2 と同じく Infinity を返します (差 0 を検出できる標本サイズはない)。1.44.0 の段階 3、experiments/fuzz1351-ssize-trial.R。 | R: TrialSize |

<a id="r-fails-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0187 |  | 負荷量がすべて 0 の行 (ほかと無相関の変数) がある `varimax` と `factanal` (varimax・promax) | **R:** "infinite or missing values in 'x'"。Kaiser の正規化でその行を 0 で割る<br>**rStats.js:** ほかの行の回転 (R でそれらの行だけを varimax したものと同じ)。0 の行は 0 のまま | R: R 本体 |
| D0296 |  | polycor の `polyserial(x * 1e200, y, std.err = TRUE)` (平方和が溢れる) | **R:** rho 0、chisq NaN<br>**rStats.js:** x のときと同じ値 (たとえば rho 0.589) | R: polycor |
| D0394 |  | polycor の `polychor(matrix(8e307, 2, 2))` と `polychor(matrix(4e307, 2, 2))` (表の合計や対数尤度が溢れる場合) | **R:** 0.999859 ("Inf replaced by maximum positive value" の警告つき)<br>**rStats.js:** -1.67e-16 (すべて 1 の表と同じ値)。合計が 2^1000 以上のときだけ度数を 2 の冪で割る (rho と閾値は度数の単位によらない)。分散・カイ二乗・n は掛け戻す | R: polycor |
| D1318 | 1.35.1 | 退化した表での polychor | (`polychor`, 1.35.1): ML と std.err で相関が polycor の境界 0.9999 で止まるとき、その有限差分のヘッセ行列は特異で、polycor は停止します ("Lapack routine dgesv: system is exactly singular") が、rStats.js は警告つきで 0.9999 を返し、var は NaN です。また ±1 付近では 2 段階の尤度がある区間で 1e-13 まで平坦なので、両者はその区間の別の点で止まります (polycor は最大値より 3.6e-6 下で止まったことがあります)。 (x が定数の polyserial は、polycor が "missing value where TRUE/FALSE needed" で停止するところ、1.44.3 より前は rho NaN を返していました。それ以降は polycor と同じくエラーです。) | R: polycor |
| D1365 | 1.35.1 | Student 区間を使う同変な Passing-Bablok の入れ子のブートストラップ | (`mcreg`, 1.35.1): mcr は停止します ("missing value where TRUE/FALSE needed")。rStats.js は区間を返します。 | R: mcr |
| D1682 | 1.49.2 | 完全に一致する評価者、値が一定の評価者 | (`icc`・`kappa2`、1.49.2): `icc` は限界 1、p 0 です (irr は NaN)。片方の評価者が一定の `kappa2` は kappa 0 で、検定はしません (irr は丸めの z か NaN)。 | R: irr |

<a id="r-fails-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0175 |  | x の列が 1 から遠い (x の 1e-200 倍や 1e200 倍) `summary(lm)`、`summary(glm)`、`confint(glm)` | **R:** 標準誤差が Inf か 0 ((R'R)^-1 が溢れるか 0 に落ちる)、t が 0 か Inf、p が 1 か 0。プロファイル区間も求まらない<br>**rStats.js:** 逆行列の前に R の列を 2 の冪で割る。t、p、区間は x そのものと同じ (尺度を戻さない共分散は、範囲外なら今まで通り Inf か 0) | 回帰; R: stats4 |
| D0177 |  | 重み 0 の行に巨大な応答がある `anova(lm(...))` と car の `Anova`: `y = c(1, 2, 4, 3, 1e308)`、`x = 0:4`、重み 1, 1, 1, 1, 0 | **R:** `anova`: エラー "missing value where TRUE/FALSE needed"。`Anova`: すべて NaN<br>**rStats.js:** 最初の 4 行で当てはめた表 (Sum Sq 3.2 と 1.8、F 3.56)。応答の尺度を重みが正の行だけから決める (Issue #350) | R: car |
| D0178 |  | 重みの和が double の最大を超える重み付き `lm` の car の `Anova` (タイプ II・III): `x = 0:4`、`y = c(1, 2, 1, 3, 1) * 1e-154` の `lm(y ~ x, weights = rep(1e308, 5))` | **R:** エラー "system is computationally singular: reciprocal condition number = 0"<br>**rStats.js:** Sum Sq 0.1 と 3.1、F 0.0968、p 0.776 (`anova` と同じ)。重みの和が溢れるときだけ、重みを偶数の 2 の冪で割る (Issue #347) | R: car |
| D0189 |  | すべての重みが 1e-308 未満の `lm` | **R:** 標準誤差 Inf (5e-324 で NaN)、t 0、p 1<br>**rStats.js:** 重み 1 と同じ値 ((R'R)^-1 を、重みを 2 の冪で割った尺度で作る) |  |
| D0265 |  | 小さな単位の共変量 x (x * 1e-4) での `aov(y ~ x + w + Error(id/w))` | **R:** x の行が消える (層への射影の平方和が 1e-5 を超える列だけを採用するため)<br>**rStats.js:** x の尺度によらず同じ表 (しきい値は列自身の平方和の 1e-14 倍。以前の 1e-5 × 列の平均二乗では、主に被験者間で変動する共変量の小さな被験者内成分も落ちていた) |  |
| D0273 |  | 応答の単位を変えた (1e-4 倍、1e±100 程度) afex の `aov_ez` と `mauchly.test` | **R:** 球面性の補正と Mauchly 検定が消える (car の固有値の絶対しきい値)、または W が NaN<br>**rStats.js:** 尺度によらず同じ ε と W (ランクは最大固有値とデータの平方和に対する相対値で判定。W は det(U / (trace(U)/p)) で計算) | R: afex, car |
| D0278 |  | 応答が 1e±200 程度での car の `Anova` (型 II・III)、`predict(lm)` の標準誤差と区間、gaussian の `glm` とその `summary`・`residuals`・`rstandard`・`cooks.distance`・`predict`・`anova`・`confint`、DescTools の `CoefVar` と `MeanAD` | **R:** Inf、0、NaN、"residual sum of squares is 0"、または "no valid set of coefficients has been found"<br>**rStats.js:** 尺度によらず同じ結果 (応答を 2 の冪で正規化。glm は gaussian と定数分散の quasi の identity link) | 一般化線形モデル; R: DescTools, car |
| D0288 |  | `qr(matrix(1e308, 2, 2))` (`LAPACK = TRUE` も)、x が 1e308 規模の `lm(y ~ x)` (`x = c(1e308, 5e307, 3e307, 8e307)`、`y = c(1, 3, 2, 4)`) | **R:** ランク 2、R[, 2] = -Inf (Householder の積が溢れる)。`lm` は係数が NaN (`glm` はエラー)<br>**rStats.js:** ランク 1、R = [-1.414e308, -1.414e308; 0, 0]。`lm`・`glm` は (2.948, -6.897e-309) (x / 2^1000 で当てはめて戻した値)。有限な行列の分解が有限でないときだけ、[2^-256, 2^256] の外の列をそれぞれ 2 の冪で割って (LINPACK。判定は列ごとの相対)、または行列全体を割って (LAPACK) 分解し直し、R を戻す | 一般化線形モデル, 線形代数 |
| D0309 |  | `x1 = c(1, 0, 1)`、`x2 = c(0, 1, 1)`、`y = c(2, -2, 0)` の `predict(lm(y ~ x1 + x2 - 1), data.frame(x1 = 1e308, x2 = 1e308))` (係数は 2 + 1 ulp と -(2 + 2 ulp)。積が溢れて打ち消す。Issue #195) | **R:** NaN<br>**rStats.js:** -4.440892098500626e292 (この係数での厳密な値、Rmpfr。行列の積と同じ厳密な内積。素朴な和が有限でないときだけ) |  |
| D0310 |  | 重み 0 の行の当てはめ値で、積が溢れて打ち消すもの: `a = c(1, 0, 1, 1e308)`、`b = c(0, 1, 1, 1e308)`、`y = c(1.9, -1.9, 0, 0)` の `lm(y ~ 0 + a + b, weights = c(1, 1, 1, 0))` (R の係数は 1.9 と -(1.9 + 3 ulp)。Issue #193) | **R:** 4 行目の当てはめ値と残差が NaN<br>**rStats.js:** 行列の形 (係数は R と同じ): -6.661338147750939e292 とその符号を変えた値。この係数での厳密な x'b で、`predict` と同じ (素朴な和が有限でないときだけ)。式の形: 0 (double-double の係数がちょうど 1.9 と -1.9) | R: R 本体 |
| D0311 |  | `x1 = c(0.5, 0, 0.5)`、`x2 = c(0, 0.5, 0.5)`、`y = c(2, -2, 0)` の `predict(glm(y ~ x1 + x2, gaussian), data.frame(x1 = 1e308, x2 = 1e308))` (`newdata` を渡した `glmPredict`。傾きは rStats.js で 4 + 2 ulp と -(4 + 1 ulp)、R で 4 + 1 ulp と -(4 + 1 ulp)。積が溢れて打ち消す。Issue #174) | **R:** NaN<br>**rStats.js:** 8.881784197001252e292 (この係数での厳密な値、Rmpfr。lm の `predict` と同じ厳密な内積。素朴な和が有限でないときだけ) | 一般化線形モデル |
| D0312 |  | `crossprod(rep(1e-162, 100))` (`tcrossprod`・`%*%`、新データでの lm・glm の `predict` も。和は表せるのに、各積 1e-162 * 1e-162 が 0 に丸まる。Issue #395) | **R:** 0<br>**rStats.js:** 1e-322 (厳密な内積を 1 回だけ丸めた値。`crossprod(rep(1e-160, 3), rep(3e-161, 3))` は 9e-321、R は 8.997e-321)。上の行の厳密な和は、素朴な和の絶対値が 2^-969 未満で、0 でない因子の積が 2^-1022 未満に落ちたときにも取る (そうした積の誤差は 2^-1075 までで、それより大きな和では丸めに埋もれる)。「2^-1022 未満」は厳密な積で見る。2^-1022 に丸め上がる積も含む (`crossprod(rep(2^-511, 100), rep(2^-511 (1 - 2^-53), 100))` は 0x1.8ffffffffffffp-1016、R は 0x1.9p-1016。Issue #465)。正規化数の範囲で打ち消す和は素朴な値のまま (`crossprod(c(1e16, 1, -1e16), c(1, 1, 1))` は R と同じく 0) | 線形代数 |
| D0313 |  | `x = c(1e-200, 2e-200, 3e-200)`、`y = c(1e-200, 2e-200, 4e-200)` の `predict(lm(y ~ 0 + x), data.frame(x = 1e200), se.fit = TRUE)$se.fit` (残差標準誤差 4.2e-201 を掛ける前に R^-T x が約 1e400。Issue #196) | **R:** NaN (R の残差標準誤差は 0 にアンダーフロー)<br>**rStats.js:** 1.1293848786315636e199 (Rmpfr 1.12938487863156401e199。R^-T x が範囲の外のときだけ、x を 2 の冪で割って解き直す)。`x = c(1e200, 2e200, 3e200)`、`y = c(1e100, 2e100, 4e100)` の `x = 1e-200`: R は 0、rStats.js は 1.129384878631563e-301 | R: R 本体 |
| D0314 |  | `x1 = c(0, 1, 0, 1)`、`x2 = c(0, 0, 1, 1)`、`y = c(0, 1, 1, 2)` の `predict(glm(y ~ x1 + x2, gaussian), data.frame(x1 = 1.5e308, x2 = 1.5e308), se.fit = TRUE, dispersion = 1e-300)$se.fit` (`glmPredict`。sqrt(dispersion) を掛ける前の R^-T x のノルムが約 2.1e308。Issue #175) | **R:** Inf<br>**rStats.js:** 2.1213203435596427e158 (newdata を 2^100 で割った値の 2^100 倍。二乗が溢れたときの受け皿で積が有限でないときだけ、ノルムに先に sqrt(dispersion) を掛ける) | 一般化線形モデル |
| D0315 |  | `x = c(0.7e308, 0.8e308, 0.9e308)`、`y = c(1, 2, 3)` の `lm(y ~ x, weights = c(2, 2, 2))` (sqrt(w) x の列のノルムが 1.97e308。Issue #199) と、同じデータの式の形の `lm(y ~ x)` (double-double の再計算が列を二乗していた) | **R:** 係数が NaN (重みなしでも)<br>**rStats.js:** 式の形で -5.999999999999999 と 1e-307 (Rmpfr -5.99999999999999933、9.99999999999999889e-308)、重みつきの行列の形で -5.999999999999992 と 9.999999999999993e-308。重みつきの分解が有限でないときは、`qr` は重みを 2^qw で割った (最大の重みが [1/4, 1)) 分解で、`predict` はそれを考慮する | 線形代数 |
| D0344 |  | 共変量 x が 1e-200 や 1e200 程度の `aov(y ~ x + W + Error(id))`、共変量 z が 1e-200 程度の `Error(z)` | **R:** x はすべての層から消える (2 乗がアンダーフローする)。z は正しい<br>**rStats.js:** 単位を変えた同じデータと同じ表。処置と誤差モデルの各列を、列ごとの 2 の冪で割る (層は列が張る空間だけで決まる) |  |
| D0345 |  | 残差自由度が次元より少ない `mauchly.test` (`mauchly.test(lm(cbind(c(1, 3), c(2, 7)) ~ 1))`) | **R:** NaN、または W = 0 で p = 1、または W 2e-17 で p 9e-4 (共分散はデータによらず特異)<br>**rStats.js:** エラー。検定には残差自由度が足りない | R: R 本体 |
| D0373 |  | `lm(y ~ x, weights = rep(1e308, n))` (重み付きの平方和が double の範囲を超える) | **R:** R² NaN、F NaN<br>**rStats.js:** 重みを一律に何倍しても同じ値 (テストの例で R² 0.982)。sigma は倍率の平方根に比例する。平方和は重みを 2 の冪で割って作る |  |
| D0384 |  | 小さな単位の説明変数を含む lmerTest の `anova(fit, type = 1)` (type 2 も)。例: <code>lmer(y ~ x1 + I(x2 * 1e-6) + (1 &#124; g))</code> | **R:** x1 の type I の F が type II の F になる (13.96 が 14.45)。Doolittle 分解のピボットと要素を、データの単位のまま 1e-6 と比べるため。lmerTest のバグ (R 4.5.2 で実行して確認)<br>**rStats.js:** 単位によらず同じ検定 (分解を、対角を 1 に正規化した交差積行列で行う) | 混合モデル; R: lmerTest |
| D1260 | 1.35.1 | 応答が欠測の当てはめの seContrast | (`seContrast`, 1.35.1): R のデータの行にわたる群は、当てはめの行と一致しません ("'qr' and 'y' must have the same number of rows")。rStats.js は当てはめの行で群をとります (その値はその行を除いたデータのものです)。 | R: R 本体 |
| D1304 | 1.35.1 | 1 から遠い応答での aovEz | (`aovEz`, 1.35.1; D0733 と同じ): car と afex は失敗する ("infinite or missing values in 'x'" (1e300 付近)、"residual sum of squares is 0") か、絶対許容誤差で判定します (2^-20 による厳密なスケーリングで、rStats.js の GG 補正済みの 1.53 に対して R の未補正の df は 2。1e-300 付近では R の F は NaN)。rStats.js の結果は応答を再スケーリングしたものの結果であり、残差 0 の検査は相対です。 | R: afex, car |
| D1439 | 1.35.1 | 新しい値の欠測で R が止まる予測 | (`predictSmoothSpline`・`predictBasis`・`multinomPredict`、1.43.0): R の`predict.smooth.spline` は x に NA が 1 つでもあると止まり ("missing value where TRUE/FALSE needed"、"vector size cannot be NA")、`bs` の基底の `predict` は新しい x がすべて NA だと、nnet の `predict.multinom` は新しい行がすべて欠測を含むと止まります("subscript out of bounds")。rStats.js はその行に NaN を返します。R の他の予測が NA を返すのと同じです。experiments/fuzz1351-na-newdata.R (1.43.0)。 | 回帰, 平滑化; R: nnet |
| D1736 | 1.52.1 | 欠損値のある `Error()` つきの `aov` | 54 行のうち 2 行で y、3 行で共変量が欠けたデータで、R は "'qr' and 'y' must have the same number of rows" で止まります。その行を先に除くと、rStats.js と同じ表 (対象者内の共変量の F は 4.892) になります。 | R: R 本体; R の誤り: 疑い; 報告: R134 |

<a id="r-fails-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0091 |  | 小さな平均での cloglog リンク `log(-log(1 - mu))` | **R:** 1 − mu が 1 に丸まり、mu = 1e-20 で −Inf (`glm` は "NA/NaN/Inf in 'y'" で止まる)<br>**rStats.js:** `log(-log1p(-mu))` で有限 |  |
| D0092 |  | 1/lambda が範囲外の power リンクの微分 (`power(5e-324)$mu.eta(0.5)`、`power(.Machine$double.xmax)$mu.eta(5e-324)`) | **R:** NaN (Inf × 0) と Inf (eta^-1 が溢れる)<br>**rStats.js:** 最小の double (微分は double の範囲より小さい) と 1.1258999068426242e15 (eta^(1/lambda)/(lambda eta)) |  |
| D0093 |  | (y − mu)² か y mu² が範囲外のときの逆ガウス分布の deviance の寄与 (分散 `mu^3` の quasi も。`inverse.gaussian()$dev.resids(1e-308, 1e308, 1)`、`(0.5, 1e300, 1)`、`(1e-200, 2e-200, 1)`) | **R:** NaN か Inf<br>**rStats.js:** ((y − mu)/mu)²/y: 1e308、2、2.5e199。これも溢れるとき (`(1e200, 1e-200, 1e-300)`、`(1e200, 1e-50, 1e-300)`。R は Inf) は、w (y − mu)² / (y mu²) を w、y − mu、y、mu の仮数で計算し、2 の冪を最後に戻す: 1e300、1 (Issue #480) |  |
| D0094 |  | 平均から 10% より離れたところで y/mu、y log(y/mu)、重みとの積が double の範囲を出るときの poisson の deviance の寄与 (quasipoisson と分散 `mu` の quasi も。`poisson()$dev.resids(1e308, 1e-308, 1e-320)`、`(1e308, 1e-10, 1e-10)`、`(3e-320, 1e-320, 1e308)`) | **R:** Inf<br>**rStats.js:** 2.83e-9、1.46e301、2.59e-12: y と mu を 2 の冪の単位で持ち、比が範囲外なら log(y/mu) を対数の差で作り、重みの指数を外に出す。それ以外は R の式とビット | R: R 本体 |
| D0095 |  | 平均から 10% より離れたところで y/mu が溢れるかアンダーフローするか、2 w が溢れるときの Gamma の deviance の寄与 (分散 `mu^2` の quasi も。`Gamma()$dev.resids(1e308, 1e-308, 1e-320)`、`(1e-308, 1e300, 1e-300)`、`(5, 2, 1e308)`) | **R:** NaN、Inf、Inf<br>**rStats.js:** 2e296、2.8e-297、1.17e308: r = y/mu を仮数と 2 の冪で持って 2 w (r - 1 - log r) とし、重みの指数を外に出す。それ以外は R の式とビット | R: R 本体 |
| D0096 |  | 平均が極小か、重みが double の最大の半分を超えるときの、平均に近いところの binomial の deviance の寄与 (quasibinomial と分散 `mu(1-mu)` の quasi も。y が 1e-300 の 1 ulp 上の `binomial()$dev.resids(y, 1e-300, 1e308)`、`(0.3, 0.3003, 1e308)`) | **R:** Inf (直接の式。この修正の前の rStats.js は NaN と Inf)<br>**rStats.js:** 2.748e-24、4.284e301: deviance か 2 w 倍が double の範囲を出るときだけ、y と mu を 2 の冪の単位にした bd0 で作り、重みの指数を外に出す。それ以外は以前と同じ |  |
| D0174 |  | 二乗が溢れる `predict(glm, newdata, se.fit = TRUE)` (newdata 1e155) | **R:** se.fit が Inf<br>**rStats.js:** 最大の値で割ってからノルムを作る: 1.07e154 |  |
| D0176 |  | 重み 1e308 か、重み 0 の行に無限大の応答がある `glm` (gaussian、切片あり) | **R:** null deviance が NaN (重みの和が溢れる、0 × Inf)<br>**rStats.js:** 5e306 と 4.67。重みを 2 の冪で割り、重み 0 の行を除く |  |
| D0293 |  | `cooks.distance(glm(y ~ x, binomial), dispersion = 1e308)`、(r / (1 - h))^2 が溢れる Cook の距離 (事前の重み 1.5e306 の binomial の当てはめ。R は当てはめられない) | **R:** すべての行で 0 (h / (dispersion p) がアンダーフロー)<br>**rStats.js:** 1.4e-309、…、9.0e-307 (dispersion 1 の距離を 1e308 で割った値) と 1.35e308。二乗が溢れるか h / (dispersion p) が正規化数の下に落ちるときは、残差と dispersion を 2 の冪を単位にして計算する | R: R 本体 |
| D0294 |  | 作業用の重み w mu.eta(eta)^2 / V(mu) の途中が、重みは範囲内なのに溢れるかアンダーフローする `glm`: poisson の `y = c(1e308, 1e308)`、Gamma (inverse リンク) の `y = c(1e308, 1e308)`、平均 1e200 か 1e-200 の inverse.gaussian (log リンク)、平均 1e-320 の poisson (offset `log(1e-320)`) | **R:** "NA/NaN/Inf in 'x'" (poisson、Gamma)。作業用の重み NaN (平均 1e200)。平均を 2.2e-16 に切り上げて収束、deviance 2e200 (平均 1e-200)。平均と重みを 2.2e-16 に切り上げる (1e-320)<br>**rStats.js:** 当てはまる: log(1e308) = 709.196 で null deviance 0、1e-308、重み 1/mu = 1e-200、平均 1e-200、重み 1e-320。mu.eta^2、V(mu)、w mu.eta^2 が正規化数の範囲の外のときだけ、mu.eta = c mu^a と V = mu^p から重みを sqrt(w) abs(c) mu^((2a - p)/2) で作る (identity・log・inverse・sqrt・1/mu^2・power リンク、分散 1・mu・mu^2・mu^3)。作業残差・Pearson 残差も同じ。正の平均で V = mu^p がアンダーフローしても "0s in V(mu)" にしない。null モデルの平均は、重み付きの和が溢れるときだけ応答も 2 の冪で割る。binomial のリンクは R の式のまま。Gamma の例では作業用の重み mu^2 = 1e616 そのものが double で表せないので、重みは Inf、dispersion と標準誤差は NaN | R: R 本体 |
| D0330 |  | `summary(glm(...), dispersion = -1)` (`glmAnova`、`glmPredict`、`glmRstandard`、`glmCooksDistance` も) | **R:** 標準誤差が NaN (警告あり)<br>**rStats.js:** エラー。dispersion は 0 以上の有限値 (0 なら R と同じく標準誤差 0) | 回帰; R: stats4 |
| D0380 |  | 重み 0 の観測の逸脱度の寄与が 0 × Inf になる `glm` (poisson、y = 1e308) | **R:** 逸脱度が NaN<br>**rStats.js:** その観測は 0 を足す (逸脱度残差も 0) |  |
| D0389 |  | y が 1e-6 を 99 個と 5000 の `summary(glm(y ~ 1, Gamma("log"), weights = rep(2e304, 100)))` など、分散パラメータは有限だが Pearson 残差の重みつき平方和が溢れる当てはめ (`glmAnova`・`glmPredict`・`glmRstandard`・`glmCooksDistance` も) | **R:** dispersion が Inf<br>**rStats.js:** 2.0e306。和が溢れるときだけ、各項を (sqrt(w) r)^2 とし、残差とその積を 2 の冪で割って和を取り、残差自由度で割ってから指数を戻す | 回帰; R: stats4 |
| D0390 |  | `anova(glm(1e154 ~ 0, gaussian("log")), test = "Cp")` など、分散パラメータが double の最大値の半分を超える、パラメータのないモデルの Cp | **R:** Cp が NaN (2 × dispersion が溢れて 0 を掛ける)<br>**rStats.js:** 残差逸脱度の 1e308。罰則を 2 (n − df) × dispersion の順に計算する (R の順で溢れない範囲では同じビット) | R: R 本体 |
| D0391 |  | y = 1e154 の `AIC(glm(y ~ 0, gaussian("log")))` など、逸脱度は有限だが 2 pi × 逸脱度が溢れる gaussian の当てはめ | **R:** Inf (`log(2 * pi * dev / n)`)<br>**rStats.js:** 真の値 714.034。2 pi × dev が溢れるときだけ log(2 pi) + log(dev / n)。それ以外は R の式 | R: R 本体 |
| D0392 |  | 事前の重みの和 sw で dev / sw が溢れる inverse Gaussian の AIC (`inverse.gaussian()$aic(1, NULL, 1, 1e-10, 1e308)`) | **R:** Inf (`log(dev / sum(wt) * 2 * pi)`)<br>**rStats.js:** 真の値 2.0000000735。2 pi × dev と dev / sw が溢れるときは log(2 pi) + log(dev) - log(sw)、2 pi × dev だけが溢れるときは log(2 pi) + log(dev / sw) (sw = 1e308、dev = 3e307 では R と同じく 1.634e308、R より 1 ulp 小さい。Issue #479)。それ以外は R の式 | R: R 本体 |
| D0977 | 1.34.0 | 完全に当てはまる Gamma の fit の `glmConfint` | (応答が定数): R のプロファイルは失敗します ("profiling has found a better solution, so original fit had not converged")。rStats.js は推定値から丸めの幅の限界を返します (分散パラメータは丸めの残りで約 1e-31)。 | R: R 本体 |
| D1005 | 1.34.1 | 1e8 付近の列 (1e8 + 雑音) と切片がある `predict(glm(...), se.fit = TRUE)` (どの族でも、`newdata` の有無によらず) | **R:** エラー "singular matrix 'a' in solve" (`se.fit` なしなら予測する。同じ列の `predict.lm` は失敗しない)<br>**rStats.js:** 予測と標準誤差。列を −1e8 ずらした当てはめでの R の標準誤差と約 1e-8 で一致 | R: R 本体 |
| D1006 | 1.34.1 | R の `confint(glm(...))` が失敗するときの `glmConfint` | : 推定する分散の残差自由度が 0 か 1 のとき (quasi、quasipoisson、Gamma)、R は "missing value where TRUE/FALSE needed" で止まります。プロファイルの再当てはめに有効な初期値がないとき (既定のリンクの Gamma と inverse.gaussian) は "no valid set of coefficients has been found: please supply starting values" で止まります。rStats.js は限界を返し、プロファイルが定まらない所は NaN です。 | R: R 本体 |
| D1013 | 1.34.1 | 族の初期値からの最初の一歩がリンクの範囲を出る `glm(...)`、`glm.nb`、`svyglm` と `anova(glm(...))` の再当てはめ (inverse リンクの Gamma で応答が 0 に近いとき、identity・log リンクの poisson と binomial、inverse.gaussian。Gamma で 1e8 付近の列を単独で足すとき) | **R:** エラー "no valid set of coefficients has been found: please supply starting values"<br>**rStats.js:** 当てはめを返す (1.49.2。表は 1.34.1 から)。切片だけの当てはめの一定の線形予測子から始め直し、無効な一歩は半減する。最後の一歩まで範囲に留まるための半減が要るとき (最大が範囲の端にある。identity の binomial、sqrt の poisson に多い) は、最大の手前で止まりうるのでエラーのまま |  |
| D1309 | 1.35.1 | 定数の共変量を持つ glm の影響尺度 | (`glmInfluence`, 1.35.1): R の影響関数は失敗する ("NA/NaN/Inf in foreign function call") か、てこ比 1 の sigma を返します。rStats.js は別名の列を除きます。 | R: R 本体 |
| D1410 | 1.42.0 | 過分散がない場合 | (`thetaMl`・`thetaMd`・`glmNb`・`glmNbAnova`、1.42.0): theta の尤度が Poisson 極限へ増え続けるとき (定数やPoisson に近い応答、少ない行)、R の theta.ml は負や NaN の theta へ進み、"missing value where TRUE/FALSE needed" で止まります(theta.md も。glm.nb と negbin の anova もそれを通して)。飽和モデルや過小分散では、反復の上限で止まった所の theta を返します(1005、126795、440692、2.3e8)。rStats.js は theta = Infinity (Poisson の当てはめ) を、警告 "no overdispersion: the likelihood increases to the Poisson limit, and the estimate of theta is infinite" とともに返します。 | R: MASS |
| D1412 | 1.42.0 | 極端なデータ | (`glmNb`・`negativeBinomial`・`thetaMl`・`thetaMd`・`thetaMm`・`glmNbAnova`、1.42.0): 計数を 1e12 倍すると R の glm.nbは NaN、glm では 1e150 付近の計数で 1 回の反復の後に逸脱度 0 を返し、1e200 付近で失敗します ("NA/NaN/Inf in 'x'")。1e300 付近の応答と平均では theta.* が溢れます ("missing value where TRUE/FALSE needed")。重みを 1e-100 倍すると glm.nb は最初の反復で止まります(1.129 に対して theta 0.983)。x が 1e-300 や 1e300 の単位だと、summary で標準誤差を失う (Inf か 0、z は 0、p は 1 か 0) か、R の最初の一歩で止まります ("object of type 'closure' is not subsettable"、"NA/NaN/Inf in 'x'"、anova では "names() applied to a non-vector")。rStats.js は計数 1e153 まで当てはめ (その先は分散が溢れるのでエラー)、和と列の尺度を調整し、z 統計量は x の単位を変えた同じ当てはめと同じです。 | R: MASS |
| D1413 | 1.42.0 | glm.nb の中の当てはめ直し | (`glmNb`、1.42.0): identity・sqrt・power の link、start を渡したとき、x が極端な単位のとき、新しいtheta での当てはめ直しが、前の当てはめの止まった所から有効な最初の一歩を持たないことがあり ("no valid set of coefficients has been found: please supply starting values"。D1013 の型。1.49.2 からは最初の当てはめでも)、極端なデータでは R が 30 秒以内に返らないこともあります。rStats.js は無効な一歩を半分にし、失敗した当てはめ直しを family の初期値からやり直して、当てはめを返します (収束しないときは glm の警告か"alternation limit reached" つき)。 | R: MASS |
| D1495 | 1.47.0 | 事前の重みが 1 から遠いときの `glmConfint` | : 重みに共通の係数 s を掛けても、プロファイルの形は変わりません。分散が固定のとき (poisson、binomial) は、限界に要る逸脱度の変化が s で割られます。すべての重みが 1e100 の poisson の当てはめで R は "profiling has found a better solution, so original fit had not converged"、すべての重みが 1e-10 では "no valid set of coefficients has been found: please supply starting values" で止まります。rStats.js は重みを 2 のべきで割ってプロファイルを求め、限界を返します。重み 1e100 では限界は倍精度で推定値に等しく (逸脱度の変化 3.8e-100)、重み 1e-10 では当てはめが届く限界を返し (切片だけの poisson の当てはめの上限 22.29)、倍精度で当てはめを計算できる範囲の外にある限界は NaN です (その下限は約 -1.9e9 で、当てはめた平均 exp(b) が 0 になります)。分散を推定するとき (Gamma、quasi の族) は、どの s でも限界は同じです。 | R: R 本体 |
| D1534 | 1.47.0 | 推定値から遠くで閾値に届くプロファイルでの glm と polr の confint | (`glmConfint`・`polrConfint`; 1.47.0): R のプロファイルは推定値から最大 `maxsteps` (10) 歩、1 歩 `del` = zmax/5 標準誤差しか進まない (?profile.glm) ため、約 2 zmax 標準誤差より遠い限界は NA になります。水準 0.99 での 5 つの二項の度数の cauchit の当てはめ (上限は 18.3・17.7・16.7 標準誤差先。R のプロファイルは z 1.69〜1.74 で終わる) と、1e−8 付近の x1 とその 2 乗のロジットの当てはめ (6.6 標準誤差。R のプロファイルは z 1.55 で終わる) がその例です。maxsteps = 200 の R のプロファイルは rStats.js の限界を返します (z 18.347・17.720・16.675 と 6.598)。rStats.js の探索は距離を 2^30 標準誤差まで倍にしていきます。experiments/w147/w3/33-confint-glm.R (fuzz135-models の case 1868・1893)。 `polrConfint` (polr の MASS のプロファイル、同じ既定値) も同じです。x1 の 248 付近の外れ値で x1 のプロファイルが平らになり、10 歩では閾値 −1.645 と −1.96 に対して z −0.95 と −1.13 までしか届かず、R の下限は NA になります。maxsteps = 200 では R のプロファイルは rStats.js の限界で閾値を横切ります (−0.4366、−0.3989: 11 と 12 標準誤差先。experiments/w147/w3/35-polr-profile.R、fuzz1351-regression-ordinal の case 1501・1607)。 | 回帰; R: MASS, ordinal |

<a id="r-fails-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0179 |  | `x = 0:3`、`y = c(0, 1, 2, 4)` の `summary(lm(y ~ x, weights = c(1e308, 1e308, 1e308, 2^-1074)))` (重み付き残差平方和がサブノーマルの範囲) | **R:** sigma 0 (rss / df = 2^-1075 が 0 に丸まる)、標準誤差 0、R^2 と F は NaN<br>**rStats.js:** sigma 2^-537.5 = 1.57e-162、R^2 1、F Inf、標準誤差もこの sigma から。共通の尺度で正の重みがアンダーフローするときだけ、元の重みで 2 の冪を単位にして rss を作る (Issue #388。残差の自由度 1 では R と同じ 2^-537) | R: stats4 |
| D0767 | 1.17.0 |  | 当てはめでは列を中心化して 2 の冪で割り、係数・共分散・バイアスを厳密に戻します。共変量を 1e±150 や 1e±300 倍しても、1e8 の共通の値を足しても、尺度をそろえた当てはめと同じになります (R は "missing value where TRUE/FALSE needed" や "non-finite value supplied by optim" で止まります)。R の精度の初期値が正にならないとき (重みの和が係数の数より小さい、応答が 0 や 1 に近い) は、応答のモーメントから始めて R と同じ当てはめに達します。観測数が係数の数より少ないとエラーです (R は "missing value where TRUE/FALSE needed")。 | R: R 本体 |
| D0763 | 1.18.0 |  | `tobit` と `survreg` は、共通の大きな値を持つ共変量 (x + 1e8) も R と同じく当てはめます (Cholesky の許容誤差で切片と共線と判定されたときは、共変量を中心化して当てはめ直します。以前は NaN でした)。共変量が 1e±300 程度でも標準誤差と`tobitSummary` の Wald 検定は正確です (R は係数が別名になる、または反復が収束しないと報告します)。 |  |
| D0770 | 1.18.0 |  | `betaregSummary`・`betaregConfint` の標準誤差は尺度を合わせた共分散から求めるので、共変量が 1e±300 程度でも正確です(R は "missing value where TRUE/FALSE needed" で止まります)。応答が 1e-300 ならエラーです (R は "NaNs produced" で NaN)。 | R: R 本体 |
| D0953 | 1.34.0 | 入力 0 での `SSweibull` の勾配 | `pwr` についての微分は極限の 0 です。R は NaN (0 · log 0) を返します。 | R: R 本体 |
| D0968 | 1.34.0 | stats4 の `profile(fit, which = "名前")` | は "subscript out of bounds" で失敗します (番号だけが通ります)。`mleProfile` は番号のほか名前も受け付けます。 | R: stats4; R の誤り: 誤りではない; 報告: R065 |
| D0983 | 1.34.0 | 残差 0 のデータの `nls` | (モデルが厳密に当てはまる): R の相対オフセットの収束判定は満たされず、R は止まります ("number of iterations exceeded maximum of 50")。rStats.js は厳密な母数を返します。 | R: R 本体 |
| D0984 | 1.34.0 | R の初期値が失敗する `polr` | R は応答が最初の floor(k/2) 水準より上かどうかのロジスティック回帰から始めます。その分割でデータが分離してその回帰が収束しないと、順序モデル自体は有限の最大点を持つのに (clm は当てはめる) R は止まります ("attempt to find suitable starting values failed")。rStats.js は警告なしで当てはめます。その回帰が当てはめ確率 0 か 1 に収束するときは、どちらも "glm.fit: fitted probabilities numerically 0 or 1 occurred" と警告して当てはめます。 | R: MASS, ordinal |
| D1193 | 1.35.1 | 共変量が能力を飽和させる場合のプレーヤーの変量効果 | (`btm`、`btAbilities`、`qvcalc`; 1.35.1): BTm は sigma を 0.1 と報告し (当てはめがないときの値。rStats.js は NaN)、BTabilities の分散もそれに従い、x が 1 から遠いと失敗するか ("the leading minor of order 1 is not positive")、qvcalc で失敗します ("no valid set of coefficients has been found")。 | R: qvcalc |
| D1195 | 1.35.1 | 1 つの共変量の能力の準分散 | (`qvcalc`, 1.35.1): その共分散はランク 1 で、qvcalc は停止します ("no valid set of coefficients has been found: please supply starting values")。rStats.js は最小二乗の当てはめを返します。 | R: qvcalc |
| D1196 | 1.35.1 | プレーヤーが 1 人の表の countsToBinomial | (`countsToBinomial`, 1.35.1): BradleyTerry2 は停止します ("r > n and repeats.allowed=FALSE")。rStats.js は対を返しません。 | R: BradleyTerry2 |
| D1265 | 1.35.1 | geepack の拒否 | (`geeglm`, 1.35.1): geepack は quasi の分布族と inverse.gaussian ("variance invalid.")、およびリストにないリンク (cauchit、sqrt、λ > 0 の power(λ): "mean.link invalid.") を拒否し、欠測値のあるデータ ("nrow(zsca) and length(y) not match": モデルフレームは行を落とすが、クラスターのデータは落とさない) や、与えた行の zcor で失敗し、2 行のクラスターで unstructured を使うと失敗します ("contrasts can be applied only to factors with 2 or more levels")。rStats.js はこれらを当てはめます (完全な行で。対の 1 つの相関)。 | R: geepack |
| D1267 | 1.35.1 | 恒等でないリンクで共変量が 1e300 付近の geeglm | (`geeglm`, 1.35.1): geepack のコンパイル済みの当てはめは戻らない (またはプロセスが終了する) ことがあります。rStats.js は当てはめます。 | R: geepack |
| D1276 | 1.35.1 | 欠測の度数または 1e300 付近の度数がある表の loglm の残差 | (`loglmResiduals`, 1.35.1): MASS は停止します ("NAs are not allowed in subscripted assignments")。rStats.js は残差を返します (欠測の度数では NaN)。 | R: MASS |
| D1279 | 1.35.1 | 極端なデータでの順序モデルと対数線形モデルの当てはめ | (`polr`、`clm`、`loglm`、`rq`; 1.35.1): R の当てはめは有限でない数で停止します ("infinite or missing values in 'x'"、"NA/NaN/Inf in 'x'"、"non-finite ...": 1e300 付近の共変量、または対数確率が倍精度の範囲を下回る外れ値がある 1e8 の重み)。clm 自身の既定の開始値でも同じです。rStats.js は列を 2 のべきで割り、対数確率を対数尺度でとります (D0684 と同じ)。 | R: R 本体 |
| D1282 | 1.35.1 | R の Gauss-Newton 法または PORT が収束しない場合の nls | (`nls`, 1.35.1; D0532 と同じ): tol が小さい、minFactor が大きい、または反復が少ないとき、R は ("step factor ... reduced below 'minFactor'"、"number of iterations exceeded"、または warnOnly では警告で) 停止しますが、その歩みは進んでいました。また特異な勾配、範囲外で評価されたモデル、(PORT では) 境界の外にあると判定した開始値でも停止します。rStats.js の減衰反復は、最小二乗解に到達する (同順位、外れ値、少数の行) か、別の場所で停止します。 | R: R 本体 |
| D1287 | 1.35.1 | polr の開始値 | (`polr`, 1.35.1): R の開始値は応答を分割した二項 glm で、それが失敗する場合 (分離、行が少ない、重みが 0 または 1e8: "attempt to find suitable starting values failed"、"initial value in 'vmmin' is not finite") R は停止します。rStats.js は累積割合 (傾き 0) から始めて当てはめます。 | R: R 本体 |
| D1288 | 1.35.1 | R が停止する順序モデルの後続関数 | (`polrConfint`、`polrPredict`、`clm`、`clmNominalTest`、`clmScaleTest`; 1.35.1): R のプロファイルは、別名の係数のある当てはめ ("Cannot profile model where standard errors are NA") や NA を含む共分散を拒否します。newdata を指定した predict.polr は、列が落ちた当てはめで失敗します ("non-conformable arguments")。nominal_test と scale_test は、再当てはめに収束メッセージが 2 つあると "'length = 2' in coercion to 'logical(1)'" で停止します。clm は、ヘッセ行列を分解できないと "Cannot compute Newton step at iteration k" で停止します。rStats.js は、推定可能な係数からプロファイルと予測と検定を行い、Newton 法の歩みを正則化します (H + (\|その最小固有値\| + 1) I)。 | R: R 本体 |
| D1294 | 1.35.1 | 完全な行が少ないときの init が "lts" の rlm | (`rlm`, 1.35.1): MASS の lqs は停止します ("'quantile' must be at most ...")。rStats.js の決定的な LTS 探索は当てはめを開始します。 | R: MASS |
| D1297 | 1.35.1 | R が停止またはクラッシュする場合の rq | (`rq`、`rqSummary`、`rqPredict`; 1.35.1): 重みが他の 1e8 倍のとき、R の単体法は フルランクの計画を特異と判定します ("Singular design matrix")。nid または direct の区間は、行が少ない定数または同順位の応答で "singular matrix in 'backsolve'" で停止します。厳密に当てはまる定数の応答の順位区間は停止します ("NA/NaN/Inf in foreign function call (arg 23)")。type が "percentile" で区間なしの predict.rq は R をクラッシュさせます。rStats.js は当てはめ、区間 (順位統計量が臨界値に届かないところでは無限)、予測を返します。 | R: R 本体 |
| D1301 | 1.35.1 | 別名の係数または残差の自由度がない tobit の当てはめの summary | (`tobitSummary`, 1.35.1): AER の summary.tobit は Wald 検定で失敗します ("there are aliased coefficients in the model"、"residual df = 0")。rStats.js は推定可能な係数の表と Wald 検定を返します。 | R: AER |
| D1302 | 1.35.1 | 極端な単位の x または 1e8 + x での betareg | (`betareg`, 1.35.1): R の開始値の optim は失敗する ("non-finite value supplied by optim"、"missing value where TRUE/FALSE needed") か、その共分散が正定値になりません ("the leading minor of order 2 is not positive")。rStats.js は x の単位にもシフトにも依存しません。 | R: betareg |
| D1435 | 1.35.1 | 欠測の共変量で止まる geepack | (`geeglm`、1.43.0): 共変量・因子・クラスタの変数に NA があると、geeglm は既定のna.omit でも止まります ("nrow(zsca) and length(y) not match"。応答の NA は除く)。rStats.js は欠けた行を除きます。experiments/fuzz1351-na-model.R (1.43.0)。 | R: geepack |
| D1471 | 1.44.4 | nd が階数より小さい ca の要約 | (`caSummary`, 1.44.4): 階数 3 の表で R の `summary(ca(x, nd = 2))` は止まります ("non-conformable arguments")。`summary(ca(x))` は 2 軸を示し、qlt と cor は各点の慣性全体に対する割合です (experiments/hold1444/probe2.R の 1 行目で qlt 832)。rStats.js はどちらも同じ表を返します。1.44.4 より前は保持した軸だけで割っていたので、nd が階数より小さいと能動の点の qlt と cor はすべて 1000 でした。補助の点は R と同じく解の軸で測ります (nd が階数より小さいときは nd 本の軸)。 | 多変量解析; R: R 本体, ca, stats4 |
| D1490 | 1.46.0 | factor の応答の geeglm | (応答に `levels` を与えた `geeglm`、1.46.0): rStats.js は、2 つの水準を与えた応答を 0/1 に符号化し (1 番目の水準が 0。glm の二項の factor の応答と同じ)、二項モデルを当てはめます。結果は、応答を 0/1 に直した R の geeglm と同じです。R の `geeglm(factor(y, levels = ...) ~ x, family = binomial)` は止まります (警告 "using type = \"numeric\" with a factor response will be ignored" と "'-' not meaningful for factors" の後に "NA/NaN/Inf in 'y'") (experiments/levels146/02-binary.txt)。 | R: R 本体 |
| D1621 | 1.49.2 | 1e±300 付近のデータの `rq` の順位の区間 | (`rqSummary`, 1.49.2): R は停止します。rStats.js は同じデータを別の単位にしたときの区間を返します。 | R: R 本体 |
| D1640 | 1.49.2 | 0 から遠い共変量と、その 2 乗・積・傾き | (西暦や日付。`coxph`・`survreg`・`crr`・`clogit`・`coxme`・`clm`・`clmm`・`polr`・`rq` と、その当てはめを使う関数、1.49.2): 中心化した列や直交する列で当てはめるので、原点に置いた共変量と同じ結果になります。R は与えた列のまま当てはめます。x + 45000 と x z で coxph は対数尤度 −230.466 (最大は −228.634)、clmm は −80.509 (−76.888) で警告を出して止まります。+ 2000 の尺度の共変量では clm が最大に届かず、+ 200 の変量の傾きでは clmm がエラーになり、coxph と survreg は特異として列を落とします (NA)。rStats.js が列を落とすのは、丸めの範囲でほかの列の組み合わせになるときだけです。ばらつきの 1e8 倍ほど離れると、倍精度では x² は失われます。 | 混合モデル, 生存時間解析; R: coxme; 報告: R115 |
| D1738 | 1.52.1 | 大きな単位の共変量をもつ `polr` の要約 | x が 1e10 前後だと、MASS の `polr` のヘッセ行列に NA が入り、`summary` が止まります ("infinite or missing values in 'x'")。x を 1e10 で割れば表が出ます。rStats.js は、どちらの単位でも表を返します。 | R: MASS |
| D1756 | 1.52.1 | 遠く離れた値が 1 つある共変量の `polr` | 50 行で、x1 が 1000024 前後、1 つだけ 1010024.7 の例では、MASS の `polr` は "initial value in 'vmmin' is not finite" で止まります。x1 を標準化しても、オフセットを除いても同じです。rStats.js は逸脱度 109.73666、係数 -7.65266e-5 (標準誤差 1.56569e-4) を返し、これは式どおりに書いた尤度の最大と一致します。 | R: MASS |

<a id="r-fails-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0180 |  | 応答がふつうのデータの 1e200 倍 (や 1e-200 倍) の `lmer` | **R:** lme4 は固定効果は正しいが sigma が Inf (罰則つき二乗和が溢れる)<br>**rStats.js:** 当てはめでは応答を 2 の冪で割る。theta はもとのデータと同じ。固定効果・sigma・分散成分・ランダム効果・残差は倍率を戻し、対数尤度は −(n または n − p) log c だけずれる | R: lme4 |
| D0181 |  | x の単位が違う <code>lmer(y ~ x + (x &#124; g))</code> (x の 3e5 倍、1e6 倍、1e-5 倍) | **R:** lme4 は別の点に止まり、収束の警告を出す (Issue #11 のデータで REML 基準 101、正しくは 65.9。`autoscale = TRUE` を勧める)<br>**rStats.js:** theta の最適化を、Z の列を 2 の冪で割って行い、theta を戻す。x の単位によらず同じ当てはめ | R: lme4 |
| D0182 |  | 応答の単位が違う (1e6 倍や 1e-6 倍) lmerTest の Satterthwaite の自由度 | **R:** 1e6 倍で x の自由度が 31 から 7.4e8 (1e-6 倍で 0.19) になり、固有値の警告が出る。(theta, sigma) のヘッセ行列を絶対値 1e-8 で切るため<br>**rStats.js:** 尺度をそろえた座標 (theta は Z の列で、sigma は推定値に近い 2 の冪で割る) でヘッセ行列を切る。自由度・t・F・p はもとのデータと同じ | R: lmerTest |
| D0225 |  | 極端な大きさの対比 (`c(0, 1e160)`、`c(0, 1e-200)`、`diag(2) * 1e160`) での lmerTest の `contest` | **R:** 標準誤差が Inf か 0、t が 0 か Inf、df と p が NaN。同時検定は "infinite or missing values in 'x'" か空の表<br>**rStats.js:** 対比そのものの検定 (L と rhs を 2 の冪で割る)。推定値と標準誤差は対比の単位 | R: lmerTest |
| D0673 |  | R がプロファイルできない尺度 | 応答を 1e+100 倍すると R のプロファイルは失敗し ("profiling detected new, lower deviance")、1e-100 倍では警告を出して不正確な端を返します。rStats.js の端は、尺度 1 の端の尺度倍になります。 | R: R 本体 |
| D1052 | 1.35.0 | ブートストラップの当てはめ直し | (`bootMerGlmer`、1.35.0): lme4 が失敗する当てはめ直し (Gamma の反復、"some bootstrap runs failed (1/5)") を rStats.js は当てはめることがあります (当てはめの推定値から始める厳密な最適値)。区間は R より 1 つ多い反復で求めます。 | R: lme4 |
| D1085 | 1.35.0 | 1000 付近の共変量の変量傾きを持つ `lmer` の当てはめの emmeans の Kenward-Roger (pbkrtest、1.35.0) | **R:** エラー "system is computationally singular": 分散パラメータの情報行列をデータの単位で逆にし、両端の固有値の比 (2e-18) が eps 未満<br>**rStats.js:** 条件のよい単位で逆行列 | R: emmeans |
| D1089 | 1.35.1 | 極端な重みまたは退化したデータでの coxme | : R は停止します (1e8 付近の観測値の重みで "No starting estimate was successful"、"missing value where TRUE/FALSE needed")。`coxme` は当てはめを返します。 | R: coxme |
| D1092 | 1.35.1 | 変量項が残らない場合の glmer の変量部分の予測 | (newdata、`randomOnly: true`、`reForm: "~0"` の `glmerPredict`; 1.35.1): lme4 の predict は停止します ("object 'X' not found")。rStats.js は 0 を返し、項がないときの変量部分とします。 | R: lme4 |
| D1094 | 1.35.1 | `joint = FALSE` で行ごとに右辺が 1 つの lmerTest の contest | (`lmerContest`, 1.35.1): lmerTest は停止します ("length(rhs) == 1L is not TRUE": 各行の検定にはベクトル全体が渡される)。`lmerContest` は各行をその行自身の値で検定します。 | R: lmerTest |
| D1097 | 1.35.1 | 退化したデータでの clmm | (少数の行、極端または 0 の重み、定数の共変量、分散が 0; 1.35.1): R の clmm は停止します (nlminb が "terminated with an error" または "failed to converge"、"non-finite likelihood at starting value"、"non-conformable arguments")。`clmm` は当てはめを返します。 | R: R 本体 |
| D1098 | 1.35.1 | 変量項が 2 つの clmm の開始値 | : R の clmm は、ヘルプでは start を c(alpha, beta, tau) としているにもかかわらず、数値の開始値を拒否します ("is.list(start) && length(start) == 2 is not TRUE")。`clmm` は受け付けます。 | R: R 本体 |
| D1099 | 1.35.1 | 共変量が 1e300、1e-300、または 1e8 + x のときの lme4 | (`lmer`、`glmer` とそれらの当てはめに対する関数; 1.35.1): lme4 は当てはめに失敗します ("objective in x0 returns NA"、"Downdated VtV is not positive definite"、"PIRLS loop resulted in NaN value"、"pwrssUpdate did not converge"。1e300 では "Some predictor variables are on very different scales" の後)。x が 1e8 + x のランダム傾きでも同じです。rStats.js は当てはめます (D0560 と同じ)。 | R: lme4 |
| D1100 | 1.35.1 | seed を指定し、方法が boot 以外の混合モデルの confint | (`confintLmer`、`confintGlmer`; 1.35.1): lme4 は seed を profile または Wald 区間に渡し、それらは停止します ("unused argument (seed = ...)")。rStats.js はそこでは seed を無視します。 | R: lme4 |
| D1101 | 1.35.1 | parm が 1 つの名前の混合モデルの confint | (`confintLmer`、`confintGlmer`; 1.35.1): lme4 はすべての方法で停止し (parm が "x" または ".sig01" のとき "attempt to set an attribute on NULL")、glmer の当てはめで数値を与えたときも停止します ("subscript out of bounds")。rStats.js は行を返します。 | R: lme4 |
| D1103 | 1.35.1 | 欠測行のある二項 cbind() の glmer の当てはめのブートストラップ | (`bootMerGlmer`、method が boot の `confintGlmer`; 1.35.1): lme4 の再当てはめはすべて停止し ("replacement has 32 rows, data has 33")、bootMer は NA を返し、confint は停止します ("*all* bootstrap runs failed!")。rStats.js は再当てはめします。 | R: lme4 |
| D1104 | 1.35.1 | glmer の当てはめのプロファイル | (method が profile の `confintGlmer`; 1.35.1): lme4 は停止します (当てはめが途中で止まっていた場合 (D0542) は "profiling detected new, lower deviance"、"Profiling over both the residual variance and fixed effects is not numerically consistent with profiling over the fixed effects only")。rStats.js は限界を返します。 | R: lme4 |
| D1478 | 1.45.0 | nAGQ が 99・100・−100 の clmm | (1.45.0 の点検): R は止まります ("NA/NaN/Inf in foreign function call (arg 13)")。±100 に丸める 100.4 と −100.6 も同じです。nAGQ 50 は動きます (experiments/cs145-lib/p1-crash-arraylen.R のデータで logLik −41.39748508)。rStats.js は当てはめます: 99・100・−100 で logLik −41.3974850785 (R の 50 の値)。1・3.5 (4)・−2.5 (−2) の当てはめは R と同じです (experiments/cs145-lib/p2-distributions.txt)。 | R: ordinal |
| D1574 | 1.47.0 | nAGQ が 0 と 1 の間の glmer | (`glmer`; 1.48.0): lme4 2.0.6 は `nAGQ = 0.5` で "theta size mismatch" のエラーで止まります。一方 1.5 と 2.5 は 1 と 2 として扱います (推定値が同じ。experiments/w148/b3b/03-nagq-weight0-typeII.txt)。rStats.js は整数部分をとるので、0.5 は 0 (`nAGQ = 0` の当てはめ) です。R が −0.5 を 0 とするのと同じです (D0559)。 | R: lme4 |
| D1575 | 1.47.0 | 事前重み 0 の行がある gaussian の glmer | (`glmer`、恒等以外のリンクの gaussian 族; 1.48.0): lme4 2.0.6 の基準はどの θ でも Inf になる (重み 0 の行の対数密度) ので、最適化は出発点 (θ 1、または与えた start) をそのまま返し、警告もメッセージも出しません。固定効果はそこでの penalized IRLS のものです。rStats.js は glm と同じくその行を尤度から除くので、当てはめはその行のないデータの当てはめです (行を除いたデータの lme4: θ 0.33697、行があると 1.00000。experiments/w148/b3b/03-nagq-weight0-typeII.txt)。 | R: lme4 |
| D1578 | 1.47.0 | se.fit と式の re.form による lmer の予測 | (`seFit: true` と <code>reForm: "~(1 &#124; S)"</code> の `lmerPredict`; 1.48.0): lme4 2.0.6 は止まります ("number of rows of matrices must match"、fuzz1351-mixed-w148)。rStats.js は予測とその標準誤差を返します。 | R: lme4 |
| D1579 | 1.47.0 | 0 から遠い共変量での lmerTest の ls_means | (x が 1e8 + x の y ~ A + x + (1 \| S) の `lsMeans`; 1.48.0): lmerTest 3.2.1 はすべての平均・標準誤差・検定を NA にします (x のその位置で推定可能性の判定が失敗する: fuzz1351-mixed-w148 の軸 offset)。x の平均での平均は推定可能です。rStats.js はそれを返します (emmeans の平均で、x の位置によりません)。 | R: emmeans, lmerTest |
| D1752 | 1.52.1 | オフセットと、数百万の大きさの共変量をもつポアソンの `glmer` | x が 3.3e6 から 1.2e7 の 24 行の例で、lme4 は "PIRLS step-halvings failed to reduce deviance" で止まります。x から 7e6 を引いて 1e6 で割ると、対数尤度は -47.84395 です。rStats.js は元の単位のまま -47.84385 で、式どおりに書いた Laplace 近似の最大と一致します。x が 100120 前後の例でも止まります ("Downdated VtV is not positive definite")。 | R: lme4 |

<a id="r-fails-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0274 |  | 単位が大きく違う共変量の `coxph(Surv(time, status) ~ x1 + x2)` (x1 を 1e7 倍や 1e-6 倍、x2 はそのまま) | **R:** Wald 検定で共変量が 1 つ落ちる (3.36 が 0.31 や 3.08 になる。計数過程の fixture の case 55 (x1 を 2^30 倍) では 12.8120 が 4.0108 になる。元の単位の分散の Cholesky 分解で、ピボットが相対許容幅を下回る。それでも自由度は k と表示され、警告も出ない。係数の分散が別の係数の分散の約 1e-12 倍になると起きる。2 値の共変量と、生の大きな単位の共変量を一緒に入れたときがそうで、`lung` で `sex` と `age * 1e5` (SD 9e5。円で表した年収や /µL の血小板数がこの大きさ) を入れると 13.47 が 9.39 (`sex` だけの値) になる。計数過程のデータ `Surv(start, stop, event)` でも同じ。`robust = TRUE` の robust の Wald 検定 (13.59 が 10.27 になる) と robust のスコア検定 `robscore` (13.24 が 3.82 になる) も同じ。尤度比検定は影響を受けない。therneau/survival#353 で報告済み)。x1 を 1e200 倍すると標準誤差がアンダーフローして 0 (z は Inf、p は 0)、1e-160 倍すると "infinite argument in coxph.wtest"<br>**rStats.js:** 尺度によらず同じ z、p、Wald 検定 (分散・z・Wald 検定・無限の係数の判定を、各共変量の尺度の 2 の冪を単位として計算する。係数・分散・標準誤差は出力の直前に元の単位に戻す) | R: survival; 報告: R079 |
| D0347 |  | `stop <= start` の `coxph(Surv(start, stop, event) ~ x)` | **R:** `Surv` は警告して該当行を除外する。全行が除外されると R は "No (non-missing) observations" でエラー<br>**rStats.js:** 選択した rStats.js の API 決定に従い `RangeError: stop time must be > start time` |  |
| D0348 |  | `stop <= start` の `survfit(Surv(start, stop, event) ~ 1)` | **R:** `Surv` は警告して該当行を除外する。全行が除外されると R は "No (non-missing) observations" でエラー<br>**rStats.js:** 設計規則に従い、無効な区間境界は `RangeError: stop time must be > start time` |  |
| D0349 |  | 単調尤度に近い `iter.max = 4` の counting-process `coxph` fixture case 31 のスコア残差 | **R:** R の先頭 2 行の残差は、返された係数で計算した高精度のイベント時点別リスク集合の式と約 2.7e-10、4.7e-11 異なる<br>**rStats.js:** 安定化したリスク集合の和を使ってイベント時点別の式を計算する。重み付き残差の和は最終スコアベクトルと一致する | R: R 本体 |
| D0350 |  | 打ち切り時刻が `Inf` の `coxph(Surv(time, status) ~ x)` | **R:** "NA/NaN/Inf in foreign function call"<br>**rStats.js:** 当てはめを返す (その個体はすべてのイベント時点でリスク集合に入る。最後のイベントより後の打ち切りと同じ) |  |
| D0351 |  | 共変量が 1e308 規模かサブノーマルの `coxph(Surv(time, status) ~ x)` (x の 2^1020 倍、2^1022 倍、2^-1060 倍) | **R:** 2^1020 倍で se 0、2^1022 倍と 2^-1060 倍で "Loglik converged before variable 1; coefficient may be infinite" (中心化・尺度化の和が溢れる)<br>**rStats.js:** x の当てはめと同じ検定と対数尤度、係数と se は 2^-k 倍 (2^-1060 倍では double の範囲外で -Inf と Inf) |  |
| D0352 |  | 線形予測子が exp の範囲を超える初期値の `coxph(Surv(time, status) ~ x)` (x = 0, 1 や 0, 2 で `init = 1000`、`iter.max = 0`) | **R:** 対数尤度 -Inf (x = 0, 1) か "initial values lead to overflow or underflow of the exp function"<br>**rStats.js:** 有限の対数尤度 (-1000、-2000)。リスク集合の和を e^-m 倍で持ち、m は有限の exp(eta) が溢れるときだけ動かす。そのような飽和した値から反復すると、係数は NaN のまま (survival は NA) | R: survival |
| D0381 |  | x = 0 の `coxph(Surv(1, 1) ~ x)` など、対数尤度が 0 のまま変わらない当てはめ | **R:** "Ran out of iterations and did not converge" (判定 1 − 0/0 が NaN)<br>**rStats.js:** 収束 (対数尤度が変わらなければ収束とする) |  |
| D0383 |  | 打ち切り時刻が `Inf` の `survdiff`・`survfit` | **R:** "NA/NaN/Inf in foreign function call"<br>**rStats.js:** その個体は最後までリスク集合に入る (`Inf` でのイベントはエラー) |  |
| D0793 | 1.19.0 |  | R が失敗するところも計算します: 生存者が 1 人だけの時点 (R の競合リスクの iid: "incorrect number of dimensions")、n = 2、定数や共線の共変量または打ち切りのない Cox の重み。 | R: R 本体 |
| D0794 | 1.19.0 |  | NA (NaN) の対象は R と同じく除きます。同じマーカーどうしの `compare` は p 値が NaN です (R は止まります)。 | R: R 本体 |
| D0867 | 1.26.0 | 固定項が複数ある 1 つの coxme の anova | は、項を順に足したモデルを当てはめ直します (R は "need an object with call component" で失敗)。predict に新しいデータはありません (R と同じ)。 | R: coxme |
| D0871 | 1.26.0 | survSplit | 時間が欠測の行はそのまま残り episode は NaN です (R は 2)。切断点がないときは開始時刻の列を足したデータを返します (R は "number of columns of matrices must match" で失敗)。**tmerge** の計数は`tmergeCounts(result)` です (R の属性 tcount)。 | R: R 本体 |
| D1009 | 1.34.1 | x1 が 0.001 の単位で、データの 600 倍外のプロファイルへの `survfit(coxph(Surv(t, s) ~ x1), newdata)` (累積ハザード 1.5e290〜4e291) | **R:** 標準誤差が Inf (分散が double の範囲を超える)<br>**rStats.js:** 有限 (累積ハザード 1.5e290 で 4.4e292。参照値との照合はしていない) | R: survival |
| D1015 | 1.34.1 | 応答の単位が k = 1e5 以上の `survreg(Surv(t * k, s) ~ x, dist = "gaussian")` (`"logistic"` も) | **R:** 警告なしに x の係数が NA (1e6 では切片も)。3e4 までは正しい<br>**rStats.js:** 当てはめる (1.34.1)。gaussian・logistic・t・extreme の応答の広がりが 2^±10 を超えるときは 2 のべきで割って当てはめ、正確に戻す。R が係数を落とす所では対数尤度が R より高い | R: survival |
| D1016 | 1.34.1 | 3 観測で x2 が定数の `survreg(Surv(t, s) ~ x2, dist = "weibull")` (t 24.414, 4.455, 19.004、s 1, 0, 1) | **R:** "Ran out of iterations and did not converge" で対数尤度 -296.17 に止まる (切片だけの当てはめは -4.808。`"loglogistic"` なら収束する)<br>**rStats.js:** 切片だけの当てはめ (x2 は NA)。切片だけの当てはめ (同じモデルの一点) より低く終わった当てはめは、そこから当てはめ直す (1.34.1) | R: survival |
| D1081 | 1.35.0 | 重みを 1e200 倍・1e−200 倍した coxph (1.35.0) | **R:** "infinite argument in coxph.wtest" (× 1e200)、係数 NA (× 1e−200)<br>**rStats.js:** 元の重みの当てはめと同じ。重みが 2^64 以上か 2^−64 未満のとき、収束の判定を [1, 2) に寄せた重みで行う (R の判定は部分尤度の対数で、重みの尺度に依存する) | R: R 本体 |
| D1350 | 1.35.1 | 同順位の時刻での共変量つきの rmst2 | (`rmst2`, 1.35.1): すべての時刻が等しい場合 ("incorrect number of dimensions")、または同じ群で打ち切り時刻が事象時刻に等しい場合 ("invalid 'times' argument"。同順位を 0.01/n でずらすと R は値を返します) に、R は停止します。rStats.js は当てはめを返します。 | R: R 本体 |
| D1355 | 1.35.1 | 丸めを除いて定数の共変量、または 1e±200 の尺度での clogit | (`clogit`, 1.35.1): R は停止します (厳密な尤度では "NA/NaN/Inf in foreign function call"、近似の尤度の Wald 検定はオーバーフロー: "infinite argument in coxph.wtest")。rStats.js は当てはめを返し、定数の共変量は R の近似尤度と同じく別名 (NaN) になります。 | R: R 本体 |
| D1358 | 1.35.1 | 累積発生率が 1 に達するときの rho が 0 未満の Gray の検定 | (`cuminc`, 1.35.1): 重み (1 − F)^rho は無限大になり、R は停止します ("NA/NaN/Inf in foreign function call")。rStats.js は検定を返します。 | R: R 本体 |
| D1359 | 1.35.1 | 時刻が 0、または丸め誤差の範囲で互いに近い場合の crr | (`crr`, 1.35.1): 時刻が 0 のとき、R の crr は独自の当てはめを返し (0 が失敗の時刻で、ほかが同順位のときは "collapsing to unique 'x' values" と警告)、0 を 0.001 または 1e-9 にした当てはめは rStats.js と一致します (0 は最初の正の時刻より前の任意の時刻です)。すべての時刻が互いに丸め誤差の範囲内にあるとき、R は停止しますが ("missing value where TRUE/FALSE needed")、rStats.js は時刻をそのまま当てはめます。 1.47.0 の確認 (experiments/w147/w3/28b-crr-zero.R): 1 つの事象や打ち切りを 0 に移しても crr の当てはめは 0 で連続ですが、関心のある事象・競合する事象・打ち切りがすべて 0 で同順位のときは跳びます (競合する事象は元の時点にあるかのように数えられる)。 | R: R 本体 |
| D1361 | 1.35.1 | 生存の要約での 1e300 付近の差 | : R の標準偏差はオーバーフローします (限界が −Inf、Inf、NaN)。rStats.js のものは有限です。 | R: survival |
| D1367 | 1.35.1 | 最初の時刻より小さい数値の rmean を指定した survfit の制限平均 | (`survfit`, 1.35.1): survival は停止します ("Truncation point for the mean time in state is < smallest survival")。rStats.js はそこまでの制限平均 (1 での曲線の面積) を返します。 | R: survival |
| D1369 | 1.35.1 | 小標本で cengroup を使う cmprsk の crr | (`crr`, 1.35.1): cmprsk は停止します ("missing value where TRUE/FALSE needed": cencode 2、failcode 2、maxiter 2)。rStats.js は当てはめます。 | R: cmprsk |
| D1370 | 1.35.1 | リスク集合の中でマーカーの値が 1 つの survivalROC | (`survivalROC`, 1.35.1): R は停止します (エラー "0")。rStats.js は曲線を返します。 | R: survivalROC |
| D1527 | 1.47.0 | 極端または一定のマーカーでの timeROC の Cox と Aalen の打ち切りの重み | (`timeROC`・`seSpPPVNPV` の `weighting: "cox"` または `"aalen"`; 1.47.0): そこでは R の打ち切りのモデルが失敗します。1e−300 付近のマーカーでは coxph が "Loglik converged before variable 1; coefficient may be infinite" と警告し、1e294 付近では当てはめが止まります ("missing value where TRUE/FALSE needed")。同じマーカーを 2^k 倍すると警告なしに rStats.js の AUC と生存率に全桁で一致します。一定のマーカー (1e8 ですべて同順位) や外れ値のあるずれたマーカーでは Aalen の重みが 1 になり、R の生存率は生存している人の素の割合になります (Aalen の重みつきの生存率 0.6056、Kaplan-Meier の 0.6236 に対し 0.4915 = 29/59)。一定のマーカーでは Cox の重みはしばしば止まります ("invalid formula "NULL": not a call")。rStats.js は打ち切りのモデルをマーカーのまま当てはめます (単位に依存しない)。experiments/w147/w3/29-timeroc-units.R。 | R: survival, timeROC |
| D1695 | 1.49.2 | 基準ハザードが倍精度の範囲を出る Cox モデルの曲線 | (`survfit`・`survfitCoxph`、1.49.2): 1 行だけ離れているときや、交互作用に 2e4 付近の共変量があるとき、R は 1 か 0 の曲線と NaN の標準誤差を返します。rStats.js は積を対数の尺度で作ります (ある例で 0.9419、0.8841、…)。 | R: R 本体 |
| D1735 | 1.52.1 | イベントのない層別 Cox モデルの曲線 | (`coxph` の当てはめの `survfit`): survival 3.8-12 は "subscript out of bounds" で止まります。rStats.js の曲線は 1 のままです。 | R: survival; R の誤り: 疑い; 報告: R133 |
| D1759 | 1.52.1 | 遠く離れた値が 1 つある共変量の、重み付きの `coxph` | 30 行で x1 が 35〜38 の中に 3680 が 1 つあると、survival は "infinite argument in coxph.wtest" で止まります。x1 が 1e12 前後で、群に 1 行だけの行が 1e16 の例では、係数が両方とも NA になります。rStats.js はどちらも、式どおりに書いた部分尤度の最大 (対数尤度 -92.12855 と -78.45019) を返します。2 つ目では、係数が無限大かもしれないと警告します。 | R: survival |

<a id="r-fails-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0875 | 1.27.0 | 極端な尺度の rma.mv | 1e−150 付近の推定値と 1e−300 付近の分散は、2 の冪で単位の尺度にして当てはめてから戻すので、尺度を変えただけの同じ当てはめになります。R はそこで σ² = 0 と誤った対数尤度を返します。 | R: R 本体 |
| D1027 | 1.34.1 | 上限が R の探索区間の端 (100 以上。10 tau2 などのこともある。?confint.rma に「上限がある値より上としか分からないことがある」) を超える `confint(rma(...))` と meta の tau2 区間 (Q-profile・Jackson・BJ) | **R:** 区間の端 (100) を上限として返す (I2・H2 もそこから)<br>**rStats.js:** 定義の方程式の根 (2 研究で R が 100 のところ 7312.35 など) | R: meta, metafor |
| D1028 | 1.34.1 | 尺度 1e-3 の推定値 (標準誤差 1e-4 付近) の `regtest()` (model "rma") と `metabias(method.bias = "Thompson")` | **R:** エラー "Model matrix not of full rank. Cannot fit model."<br>**rStats.js:** 検定を返す。同じデータを 1000 倍した R の値と一致 (z 1.6775538397971 対 R の 1.6775538397970) | R: meta, metafor |
| D1029 | 1.34.1 | 根が `tau2.max` を超える `metagen(..., method.tau = "PM")` | **R:** エラー "Value of 'tau2.max' too low. Try increasing 'tau2.max' or switch to another 'method'."<br>**rStats.js:** 根を返す (探索区間を広げる) | R: meta |
| D1056 | 1.35.0 | R の Q_a の分布が崩れる所の GENQM | (`rma`、1.35.0): 正の重みに重み 0 (か 1e−9) が混じるとき、また例では 200 研究のとき、R の GENQM の推定値は 0、GENQ の区間は空になります。方程式には正の根があります (正の重み 2 つ: dat.bcg で閉じた形 0.272。200 研究: 0.04996、GENQ の推定値は 0.049)。rStats.js は P(Q_a ≤ q_obs \| tau2) = 1/2 を解きます。 (R は τ² = 0 での上側の確率が 1/2 を超えると探索せずに 0 を返し、重み 0 の研究を除くことも Farebrother の異常終了を調べることもしません: 外部の読み手の説明。) | R: metafor |
| D1060 | 1.35.0 | rma の新しい推定量の尺度 | : 他の推定量と同じく、PMM・GENQ・GENQM は 1e−150 から 1e150 (分散 1e±300) と重み × 1e±200 で同変です。R の se.tau2 は 1e300 と重み × 1e±200 で NA、GENQM は 1e−150 で 0 になります。モデレーター + 1e8 では R は "Model matrix not of full rank" で止まり、rStats.js は当てはめます。 | R: metafor |
| D1063 | 1.35.0 | rma.mv の退化した入力 | (`rmaMv`、1.35.0): 空間の range を 0 に固定すると極限 (相関はすべて 0。metafor は NaN)、`R` つきの <code>~ 1 &#124; id</code> の項が 1 水準なら 1 水準の警告で 0 に固定 (metafor は "'V' is not a square numeric matrix" で止まる)、すべて 1 の行列の Rscale "cor0" はエラーです (0/0。metafor は NaN の当てはめ)。 | R: metafor |
| D1065 | 1.35.0 | rma.mv の新しい構造の尺度 | (`rmaMv`、1.35.0): 効果 × 1e−150・分散 × 1e−300 で metafor の R・CAR・SPEXP の当てはめは誤り (分散 0 か相対 1e-8 のずれ)、GEN はエラーです。GEN の列 × 1e±100 も metafor ではエラーです。rmaMv は同じ当てはめを尺度を変えて返します (range と傾きの分散は座標と列に追従)。 | R: metafor |
| D1333 | 1.35.1 | R の当てはめが失敗する場合の baujat | (`baujat`, 1.35.1): 研究が 1 つのとき、meta の baujat は停止します (metagen の "Nothing calculated" の後、"'x' and 'y' lengths differ")。その下の当てはめは、アンダーフローする標準誤差 ("non-positive sampling variances")、PM 推定量の探索 ("Value of 'tau2.max' too low")、または外れ値のある 1e8 付近の効果での REML の Fisher スコアリング ("did not converge") で失敗します。rStats.js は座標を返します。 | R: meta |
| D1340 | 1.35.1 | 失敗する metafor の当てはめ | (glm に基づくモデルの `rma`、`rmaMv`; 1.35.1): metafor の等効果の glm の当てはめは停止し ("0 (non-NA) cases"、"Cannot fit FE model"、"NA/NaN/Inf in foreign function call": PR と RD の恒等リンク、小標本)、その nlminb は収束せず (rel.tol 1e-12、iter.max 1000 でも: 小標本、定数のデータ、または 1e±150 の尺度)、または NaN の係数を返します (尺度 2^-20 での 0 の固定成分)。rStats.js の当てはめは収束します。 | R: metafor |
| D1497 | 1.47.0 | 標本の大きさが欠測の metaprop | (`metaprop`・`metapropGlmm`、1.47.0): meta の metaprop は事象の数が欠測の研究を除きますが (GLMM では metafor の注記つき)、標本の大きさが欠測だと止まります ("'n' must be a positive integer >= 'x'"。事象の数も欠測なら "'x' must be nonnegative and integer")。逆分散法でも GLMM でも同じです。rStats.js は事象の数が欠測のときと同じくその研究を除きます。experiments/w147/w1num2/01-meta-missing.R、experiments/fuzz1351-na-vec.R。 | R: meta, metafor |
| D1499 | 1.47.0 | 欠測の研究のあるメタ分析の baujat | (`baujat`、1.47.0): meta の baujat は、欠測値のために除いた研究のある当てはめで止まります ("invalid 'pos' value"。極端な尺度では "singular matrix 'a' in solve")。metagen でも metabin でも同じです。rStats.js は使った研究の座標を返し、それは欠測の研究を除いた当てはめの R の baujat と一致します。experiments/w147/w1num2/01c-baujat.R、experiments/fuzz1351-tests-Cmeta (ケース 1・21・32・51)。 | R: meta |
| D1520 | 1.47.0 | 倍精度の範囲の端での rvars つきの vcalc | (`vcalc`; 1.47.0): metafor のクラスタごとの行列の正定値性の確認は尺度に依存します。diag(1.81e−301, 1.81e−301) に "The var-cov matrix appears to be not positive definite in cluster k." と警告し、共分散が無限大の行列 (1e299 付近で積が溢れた rvars) では止まります ("infinite or missing values in 'x'")。rStats.js は相関の尺度で確かめ (前者に警告なし)、後者は警告とともに返します。experiments/w147/w3/c21-vcalc.mts。 | R: metafor |
| D1689 | 1.49.2 | 尤度に最大のない空間の構造 | (SPEXP・SPGAU・SPLIN・SPRAT・SPSPH の `rmaMv`、1.49.2): 推定値に座標に沿った傾向があると、分散と範囲を大きくするほど尤度が上がり続けます。metafor は収束しないか、途中のどこかで止まります。rStats.js はとても大きな範囲 (最大の距離の 1e7 倍以上、SPGAU と SPRAT は 3000 倍以上、SPLIN は最大の距離) での当てはめを、極限から 1e-6 ほどの所で警告つきで返します。最小の距離より小さい範囲 (SPLIN・SPSPH) と、分散 0 のときの範囲は 0 とします。`profileRmaMv` のプロファイルと `confintRmaMv` の限界は、ほかの成分について最大化したものです。metafor の点はそれより低いことがあります (−18.2749 のところ −18.3196)。存在しない限界は Infinity です。HCS と組み合わせた SPLIN で、最大に 0.06 届かないデータが 1 組見つかっています。 | R: metafor |
| D1731 | 1.52.1 | 内側の因子が 1 水準だけの `rma.mv` の印字 | (`rmaMv`、struct "UN"): metafor 5.2.1 は rho を 0 に固定して当てはめますが、印字の途中で止まります ("replacement has length zero")。rStats.js は印字できます。 | R: metafor; R の誤り: 疑い; 報告: R132 |
| D1751 | 1.52.1 | metafor の Fisher scoring が収束しない場合の `metagen` と `trimfill` | 効果が 0.35 から 1.1 の 6 研究の例で、meta の `metagen` は "Fisher scoring algorithm did not converge" で止まります。`control = list(stepadj = 0.5)` を付けると tau2 は 0.048006 で、式どおりに書いた REML 尤度の最大、rStats.js の値と一致します。`trimfill` は、収束した当てはめ (DerSimonian-Laird 法のものも含む) の後でも同じメッセージで止まることがあり、`metagen` に渡した control では避けられません。 | R: meta, metafor; R の誤り: 疑い; 報告: R140 |

<a id="r-fails-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0844 | 1.23.0 |  | 推定不能な行を含む群の `emmTest(..., { joint: true })` は NaN と注記 "nonEst" を返します (R はエラーで止まります)。 | R: R 本体 |
| D0848 | 1.24.0 | 入れ子: "(nothing)" の行は作りません | 1 水準の入れ子には対比がありません。R は NA の "(nothing)" の行を足し、joint test に"e" を付けます。rStats.js はその行を作りません。3 段の階層の proportional の重みは段ごとの度数になります (R は "Nonconforming number of weights" で止まります)。入れ子のある数値の重みのベクトルはエラーです (R はどの段の数と比べるか示しません)。`by` と入れ子のある `jointTests` はエラーです (R は NA の "(confounded)" の行だけを返します)。参照グリッドは入れ子の中の組み合わせだけを持ちます (R はほかを重み 0 で持ち、表示しません)。 regrid した 1 つの平均の格子の pairs でも同じです: R は "(nothing)" の NA の行と「still on the <scale> scale」の注記を出し、rStats.js は行なしで注記は R と同じです (1.34.1)。 | R: R 本体 |
| D1031 | 1.34.1 | 推定できない行か標準誤差 0 の行を含む族への emmeans の `adjust = "mvt"` (指定、または consec・mean_chg の既定) | **R:** 族全体の p 値と区間が NA。警告 "'mvt' adjustment not available due to missing values" (標準誤差 0 では mvtnorm の "diag(V) had non-positive or NA entries")<br>**rStats.js:** 推定できる行で調整する | R: emmeans, mvtnorm |
| D1033 | 1.34.1 | lme4 が収束させなかった `lmer` の当てはめ (max\|grad\| 0.52、x が 1e-4 の単位) への emmeans の Kenward-Roger (pbkrtest) | **R:** エラー "system is computationally singular"<br>**rStats.js:** 検定を返す | R: emmeans, lme4 |
| D1043 | 1.34.1 | 空のセルがある `y ~ A * B` の `joint_tests` | **R:** エラー "numbers of columns of arguments do not match"<br>**rStats.js:** 各項をその推定できる部分で検定する (注 `e`。ほかの空セルのあるモデルで R がするのと同じ、D0843) | R: emmeans |
| D1046 | 1.35.0 | 反事実 (counterfactuals) | (`refGrid` の `counterfactuals`、1.35.0): グリッドは R の文書の G 計算です。rStats.js は lmer の当てはめでも計算し (R は失敗: "argument "options" is missing")、R の SE が有限でない尺度でも計算します (応答 × 1e300 で NaN。glm の共変量 × 1e−300 で R の SE は Inf、rStats.js は元の共変量と同じ)。事前の重みがあるとき、平均は R と同じ (各実際の群の重みなしの平均を、群の重みの和で重み付け。1.49.2 からは重み 0 の行を除く。R は数える) で、SE はその平均のデルタ法の SE です。R の SE は違い (例で 1 %)、理由はわかっていません。 外部の読み手が R のソースから読んだ規則 (事前の重みで重み付けた勾配の平均) と照合しましたが、R の SE と一致するのは glm の最初の反事実の水準の行だけでした。 | R: emmeans |
| D1112 | 1.35.1 | 空のセルがあり共変量が 1e300 の当てはめの因子ごとの同時検定 | (`jointTests`, 1.35.1): emmeans の joint_tests(by = "B") は停止します ("factor level [2] is duplicated")。rStats.js は表を返します。 | R: emmeans |
| D1114 | 1.35.1 | 推定できない組み合わせがある当てはめの反事実の平均 | : R はグリッドのすべての平均と対比に NA を返し (NA の行があるグリッドの regrid。D1040 と同じ)、漸近の列があります。rStats.js は推定可能なものを返します。 | R: R 本体 |
| D1229 | 1.35.1 | lmer の当てはめの反事実の平均 | (counterfactuals を指定する `emmeans`, 1.35.1): emmeans は停止します ("argument \"options\" is missing, with no default")。rStats.js は返します。 | R: emmeans |
| D1544 | 1.47.0 | jointTests が検定するところで emmeans の joint_tests が止まる | : `regrid` (どの変換でも) と順序のある応答の確率のモード (cum.prob・exc.prob・prob・mean.class) で R は "numbers of columns of arguments do not match"、`nesting` を与えると "Nonexistent variables specified in 'nesting'" で止まります。rStats.js は項を検定します。experiments/fuzz1351-gaps-emm.R。 | R: emmeans, ordinal |
| D1554 | 1.47.0 | 推定できない行の格子での順序のモード | (`mode` を与えた `clm` の `emmipData`・`emmeans`; 1.47.0): 当てはめの共変量が別名 (定数の x、1e8 と小さな差の x、1e-300 付近の x) で、格子がどの行も推定できない値に置く (`at` の x = 3, 7、`covReduce` のrange や分位点) とき、emmeans は prob・cum.prob・exc.prob・mean.class・linear.predictor のモードで止まります("Argument eta must be a nonempty numeric vector")。モードなし、または x を平均に置けば格子を返します。rStats.js は行を返し、推定できない行は NaN です。experiments/w147/w3/47-clm-emmip-shrink.R。 | 描画用のデータ, 回帰; R: emmeans; 報告: R082 |

<a id="r-fails-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0716 | 1.12.0 |  | 極端な尺度 (`experiments/psm112-edge.R`): `x` が 1e300 付近だと R は止まり (`missing value where TRUE/FALSE needed`)、1e-300 付近だとすべての距離が `distance.tolerance` の中に入るので、R は組を全部乱数で選び、幅 0 のキャリパーでは何もマッチしません。rStats.js は最大の <code>&#124;x&#124;</code> の 2 のべき乗を単位にして計算するので (誤差が無く、同点は同点のまま)、どの尺度でも同じ組を返し、`ecaliper` は `x` の単位で返します。 |  |
| D0755 | 1.16.0 |  | 母数は共分散の対称な平方根で抽出します (R と同じ)。その計算は Jacobi 法で、尺度の大きく違う共分散でも小さな固有値を保ちます。変数が × 1e±150 のとき、準ベイズの抽出は尺度を変えない場合と同じ分布になります (R は壊れます: 媒介割合 5.6e-144、ACME 2e251)。倍精度の範囲を外れる共分散 (変数 × 1e±300) はエラーにして、ブートストラップを勧めます (R もエラー)。ブートストラップはそこでも尺度に対して正確に同変です (R は 1e300 でエラー)。 | R: R 本体 |
| D0760 | 1.18.0 | `johnsonNeyman` | `johnsonNeyman` は 2 次式を尺度を合わせた単位で解くので、結果変数や調整変数が 1e±150 程度でも境界は正確です(R はそこで止まるか、NA の境界を返します)。`sobelTest` の標準誤差は `hypot` で計算します。`sobelTest`・`mediationMonteCarlo`・`moderatedMediation`・`johnsonNeyman` は、係数の分散が倍精度の範囲を出る所 (1e±150 程度より先) では "the ... coefficient covariance is out of the double range (rescale the variables)" のエラーで止まります (R の `lm` はそこで分散を NA か 0 と報告します)。尺度が大きく違う共分散からのモンテカルロの乱数は、尺度 1 のときと値が違い、分布は同じです (R の `mvrnorm` と同じ)。 | R: R 本体 |

<a id="r-fails-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1200 | 1.35.1 | 1e300 または 1e-300 での kmeans | (`kmeans`, 1.35.1): R の平方距離は Inf にオーバーフローするか 0 にアンダーフローするので、クラスターが空になり ("empty cluster: try a better set of initial centers"、Hartigan-Wong ではエラー)、中心は NaN、和は Inf または NaN になります。rStats.js の距離は尺度を保ちます (D0684 と同じ)。 | R: R 本体 |
| D1201 | 1.35.1 | 1e300 または 1e-300 での cmdscale と各種のスケーリング、および k より次元の少ない配置 | (`cmdscale`、`isoMDS`、`sammon`; 1.35.1): R の平方距離はオーバーフローする ("infinite or missing values in 'x'") か 0 にアンダーフローします (すべての固有値が 0、"only 0 of the first 2 eigenvalues are > 0")。rStats.js は尺度を保ちます (D0684、D0692 と同じ)。配置が k より少ない次元しか持たないとき、次の固有値はどちらの符号にもなりうる 0 の丸めなので、R が 1 列を残すところで rStats.js が約 1e-14 の 2 列目を残す、またはその逆になることがあります。固有値、適合度、ほかの列は一致します。 | R: R 本体 |
| D1203 | 1.35.1 | 負荷量が 1e-300 または 1e294 のときの varimax と promax | (`varimax`、`promax`; 1.35.1): R の行の長さ、3 乗、べきがアンダーフローまたはオーバーフローし、停止する ("infinite or missing values in 'x'"、"NA/NaN/Inf in 'x'")、NaN の負荷量を返す、または回転しないままにします。rStats.js は同じ負荷量を 2 のべきでスケーリングしたものとして回転します。 | R: R 本体 |
| D1206 | 1.35.1 | 1e300 または 1e308 付近の値での cancor、lda、manova | : R の交差積または平方和はオーバーフローし、その QR は停止する ("NA/NaN/Inf in foreign function call (arg 1)")、または lda が停止します ("rank = 0: variables are numerically constant")。rStats.js はまず各列を 2 のべきでスケーリングします。 | R: R 本体 |
| D1212 | 1.35.1 | 1 行の表の ca の summary | (`caSummary`, 1.35.1): R は停止します ("subscript out of bounds")。rStats.js は次元のない表を返します。 | R: ca |
| D1215 | 1.35.1 | カテゴリーの部分集合、水準が 1 つの変数、または行が少ない補助変数での mjca | (`mjca`, 1.35.1): ca パッケージは内部エラー ("subscript out of bounds"、"non-conformable arguments"、"invalid 'nrow' value"、"dim(X) must have a positive length") で停止します。rStats.js は当てはめを返します。 | R: ca |
| D1389 | 1.38.0 | 欠測値のある Ckmeans.1d.dp | (`ckmeans`、1.38.0): Ckmeans.1d.dp 4.3.6 は NA を点検せず、残りの値を分けて、NA を含む群の中心・平方和・BIC を NA で返します。rStats.js は欠測値を受け付けません ("x must have finite values only")。 | R: Ckmeans.1d.dp |
| D1396 | 1.38.0 | 1e300 や 1e-300 付近での Ckmeans.1d.dp | (`ckmeans`、1.38.0): 2 乗が溢れるか 0 になり、BIC は NaN・Inf・-Inf になります。1e300 付近では、尺度をかける前のデータで 2〜5 個のクラスターがある所で 1 個を選びます。rStats.js は中央値からの差を 2 の冪で割って計算し、選択は尺度をかける前のデータと同じ、BIC はその BIC から 2 (重みの和) log(尺度) を引いた値になります (データを2^1000 倍した R と照合)。 | R: Ckmeans.1d.dp |
| D1397 | 1.38.0 | 1e154 を超える値での classInt の jenks | (`classIntervals`、1.38.0): 平方和が溢れ、"missing value where TRUE/FALSE needed" で止まります。rStats.js は区切りを返します。 | R: classInt |
| D1399 | 1.38.0 | 1e-300 や 1e300 付近での classInt の dpih | (`classIntervals`、1.38.0): 1e-300 付近では KernSmooth の尺度の推定が 0 になって止まり("scale estimate is zero for input data")、1e300 付近では帯域幅が変わります (143 個の区切りに対して 106 個)。rStats.js の区切りは、尺度をかける前のデータの区切りに尺度をかけたものです。 | R: classInt |
| D1484 | 1.45.1 | 観測されたクラスを除いた `groupLevels` での lda | (`lda`、1.45.1): クラスが `groupLevels` にない観測は欠測とし、その行を落とします (`naAction: "fail"` ではエラー)。R の `lda(g ~ ., data)` で `g = factor(g, levels =)` とした場合と同じです。R の行列の `lda(x, grouping)` にそのような因子を渡すと止まります ("missing value where TRUE/FALSE needed")。1.45.1 より前の rStats.js は、その行をクラスの平均から除きながら n には数えていました (experiments/levels/06-order.txt・07-order-more.txt)。 | R: MASS |
| D1592 | 1.48.0 | 3 変数の表での `lambda` "adjusted" の mjca | (`mjca`、1.48.0): experiments/w148/a1/09-mjca-subset.R の、カテゴリ数 2・3・2 の 3 変数 12 行では、全体の分析も部分集合の分析も、R の adjusted の分析はすべて "non-conformable arguments" で止まります。rStats.js は adjusted の分析を返します (全体の表で特異値 0.2887 と 0)。R の原因は調べていません。09b の 4 変数の表では、どちらも adjusted の次元が 2 つで一致します。R には合わせていません。 |  |
| D1615 | 1.49.2 | 無限大を含む `style: "equal"` の `classIntervals` | : rStats.js は他の style と同じく警告つきで除きます。classInt は停止します ("'from' must be a finite number")。 | R: classInt |
| D1739 | 1.52.1 | 遠く離れた行の、交差検証つきの `lda` | x1 がほぼ 36 のデータの中に 370 の行があると、MASS の `lda(CV = TRUE)` は、その行の事後確率を NaN とします。その行を除いた当てはめで予測すると 1.2e-23、9e-234、1 で、rStats.js の交差検証も同様です。 | R: MASS |

<a id="r-fails-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0945 | 1.32.0 | 尺度を変えた系列やずらした系列の StructTS | R は 1e100 倍した系列で失敗し ("L-BFGS-B needs finite values of 'fn'")、1e-100 倍では間違った分散を返し (0.16 に対して 0.022)、1e12 ずらすと当てはめが動きます (7 %)。Kalman フィルタの分散の積が溢れたりアンダーフローしたりするためです。rStats.js は (y - y[0]) / s (s は標準偏差に近い 2 の冪) を当てはめて元の単位に戻すので、どの尺度でも同じ分散 (の s^2 倍) になります。1e300 倍した x の cpgram も同様です。 |  |
| D0994 | 1.34.0 | 平均なしの ARIMA(0, 1, 0) の `arima0` | (推定する母数がない): R は失敗します ("all parameters were fixed")。rStats.js は `arima` と同じく fit (sigma2 と対数尤度) を返します。 | R: R 本体 |
| D1234 | 1.35.1 | 定数の系列、または 5 個以下の値での ARIMA の当てはめ | (`arima`、`forecastArima`、`autoArima`; 1.35.1): 定数の系列 (差分後も) では、R は最適化または線形代数で停止しますが ("Lapack routine dgesv: system is exactly singular"、"non-finite value supplied by optim"、"initial value in 'vmmin' is not finite"、"system is computationally singular")、rStats.js は定数の当てはめを返します。係数の数と同程度の 5 個以下の値では、尤度は平坦または非有界なので、R の CSS の開始値または最適化は失敗する ("non-stationary AR part from CSS") か、rStats.js とは別の場所で止まります。 | R: R 本体 |
| D1237 | 1.35.1 | 退化した系列の ar | (`ar`, 1.35.1): method が "ols" で、定数の系列または次数に対して値が少なすぎるとき、R は警告し ("model order: k singularities in the computation of the projection matrix")、特異な次数の AIC を Inf にするか失敗します ("argument is not a matrix"、"non-conformable arguments")。method が "mle" で order.max が 1 未満のとき、R は停止します ("argument must be coercible to non-negative integer"、"all parameters were fixed")。rStats.js はこれらを当てはめます (次数 0 では平均)。 | R: R 本体 |
| D1239 | 1.35.1 | 1e±300 付近での分解と単純予測 | (`stl`、`mstl`、`naInterp`、`tsoutliers`、`tsclean`、`findfrequency`、`meanf`、`rwf`、`naive`、`snaive`; 1.35.1): R の loess の和はオーバーフローまたはアンダーフローし (系列を 1e300 で割った当てはめが −9.36 のところ、mstl のトレンドは 1.62e301。1e-300 では "zero-variance series")、または失敗し ("missing value where TRUE/FALSE needed"、"NA/NaN/Inf in foreign function call")、単純予測の区間は −Inf と Inf になります (残差の sd がオーバーフローするため)。rStats.js の結果は尺度に依存しません。 | R: R 本体 |
| D1242 | 1.35.1 | 欠測値のある系列での ets | (`ets`、`ses`、`holt`、`hw`、1.47.0 から `thetaf`; 1.35.1): R は失敗します ("No model able to be fitted"。thetaf では最初の値が欠測の系列で、D1443)。rStats.js は当てはめ、欠測値はフィルタで飛ばします (D0812)。forecast 9.1.0 (1.48.0) の文言は "No model could be fitted." で、これらの系列の一部 (単純な模型、最初の観測に欠測) は当てはめます (experiments/w148/a1/03-ets-na-91.txt)。ほかの系列では今も失敗します (experiments/fuzz1351-na-ts.json)。 | R: forecast |
| D1245 | 1.35.1 | R のコードが停止する場合の forecastArima と autoArima | : ドリフトと、丸めを除いてそれと共線の回帰変数があると、R の最適化は停止します ("non-finite value supplied by optim")。選ばれたモデルに ARMA 係数、平均、ドリフトがないとき (allowmean または allowdrift が false の ARIMA(0,d,0))、auto.arima は失敗します ("attempt to set an attribute on NULL")。nmodels が開始モデルの数より小さいときの段階的探索は失敗しますが ("subscript out of bounds")、rStats.js はそのうち最初の nmodels 個を当てはめます。rStats.js は当てはめを返します。 | R: R 本体 |
| D1248 | 1.35.1 | 1000 年より前の暦 | (`easter`、`bizdays`; 1.35.1): R のその年の日付は解釈できないので ("character string is not in a standard unambiguous format")、easter は停止し、bizdays はほかの日を数えるかスタックがあふれます。rStats.js の暦は先発のグレゴリオ暦です (1000 年から R は一致します)。 | R: R 本体; R の誤り: 誤りではない |
| D1733 | 1.52.1 | 探索が有限でない値に出る Holt-Winters | (`holtWinters`): 24 個の四半期の値の乗法モデルで、R の `HoltWinters` は "L-BFGS-B needs finite values of 'fn'" で止まります。rStats.js は当てはめを返します (SSE 7.294)。 | R: R 本体 |

<a id="r-fails-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0937 | 1.33.0 | x を 1e8 倍・1e-8 倍した interpSpline | R は失敗します ("system is computationally singular")。rStats.js は当てはめます (自然スプラインの三重対角の連立方程式)。R の `period` (R は無視) と `ord` (R では失敗) は含めません。 | R: splines; R の誤り: 確定; 報告: R060 |
| D1222 | 1.35.1 | 1e±300 付近のデータでの平滑化器とスプライン基底 | (`loess`、`smoothSpline`、`bs`、`ns`、`splineDesign`; 1.35.1): R の loess と smooth.spline は停止する ("NA/NaN/Inf in foreign function call") か当てはめを失い、その基底はオーバーフローまたはアンダーフローします ("non-finite knots"、NaN、またはスケーリングしないデータの基底から大きく外れる)。rStats.js の当てはめはそこで厳密で、その基底は尺度で割ったデータのものです (D0684 と同じ)。 (1.49.2: 予測変数 1 つの `loess` はそこで正確です。複数の予測変数ではまだ桁を失うことがあります。D1405 を参照。) | R: R 本体 |
| D1223 | 1.35.1 | 1e±300 付近の予測変数での ppr と、欠測値のある pprPredict | (`ppr`、`pprPredict`; 1.35.1): R の SMART の Fortran は停止します ("NA/NaN/Inf in foreign function call")が、rStats.js は当てはめます。新しい行の欠測値は、rStats.js ではその行が NaN になり、R は停止します。 | R: R 本体 |
| D1734 | 1.52.1 | 幅が 0 の近傍をもつ `loess` | 同じ x の行が多いと、小さい span の近傍にはその x しか入りません。R は "zero-width neighborhood. make span bigger" と警告し、その行の当てはめ値を 0 とします (残差の尺度 292.6)。rStats.js は、その行の平均 (272.6) を返します。 |  |

<a id="r-fails-plot-data"></a>

### 描画用のデータ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1515 | 1.47.0 | nesting 引数つきの emmip | (`emmipData`; 1.47.0): emmeans の emmip は nesting を与えると常に止まります ("invalid argument type"。B %in% A でも list(B = "A") でも)。交差した因子でも、引数なしの emmip が自ら入れ子を検出する入れ子の因子でも同じです。同じ nesting の emmeans() は推定値を返します。rStats.js の emmipData はそれを返します (交差した因子ではセルの推定値)。experiments/w147/w3/13-emmip-nesting.R。 | R: emmeans; R の誤り: 確定 |

<a id="r-fails-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0224 |  | 特異値が最大の double を超える行列の `kappa(exact = TRUE)` と MASS の `ginv` (a = 1.7e308 で `a * matrix(c(1, 1, 1, -1), 2)`) | **R:** NaN (Inf / Inf) と零行列 (閾値 tol × Inf ですべての成分を捨てる)<br>**rStats.js:** 1 と逆行列 (±2.9e-309)。比と閾値を縮めた特異値で求める | R: MASS |
| D0254 |  | 1e308 規模の行列の `kappa()` (例 `1e308 * matrix(c(1, 0, 1, 1), 2)`。既定の QR の推定、`method = "direct", triangular = TRUE`、`exact = TRUE, norm = "1"`) | **R:** エラー ("NA/NaN/Inf in foreign function call")、Inf、エラー ("computationally singular")<br>**rStats.js:** 元の行列の条件数 (3.33、3.33、4)。先に行列を 2 の冪で割る |  |
| D0258 |  | `seq(1, 2, by = Inf)`; `seq(1, 2, by = -Inf)` (`to` と逆向きの刻み) | **R:** NaN; NaN<br>**rStats.js:** 1; エラー "wrong sign in 'by' argument" |  |
| D0259 |  | `seq(-1e308, 1e308, by = 5e307)` | **R:** 中央の値が -1.9958e292<br>**rStats.js:** 0 (端点の差が溢れるので、半分にした端点の値を 2 倍する) |  |
| D0283 |  | expm の `expm(matrix(c(1e308, 0, 0, 0), 2), method = "Higham08")` | **R:** 全要素 NaN (2 乗の段階で Inf × 0)<br>**rStats.js:** diag(Inf, 1)。溢れた要素は有限の巨大な値を表すので、厳密な 0 との積は 0。1-ノルムが溢れる行列でも無限ループしない | R: expm |
| D0284 |  | expm の `expm(matrix(c(0, 1e-308, 1e308, 0), 2), method = "Higham08")` (1e±200 でも。Padé の前の縮小 A / 2^s で要素 1e-308 が正規化数の下に落ちる。Issue #207) | **R:** [[1, 1e308], [0, 1]] (冪零行列の指数関数)<br>**rStats.js:** [[cosh 1, 1e308 sinh 1], [1e-308 sinh 1, cosh 1]] で、既定の "Higham08.b" とビットまで同じ。その縮小で非零の要素が 2^-1022 未満に落ちるときだけ、"Higham08" も内部で平衡化 (dgebal の job "S"、2 の冪の対角の相似変換) をして戻す。それ以外の行列は R と同じく平衡化しない | R: expm |
| D0285 |  | expm の `expm(matrix(c(0, 0, 2^-1074, 0), 2), method = "Taylor")` (order によらない。"TaylorO" も。Issue #404) | **R:** 単位行列 (N = 2^p、p ≥ 5 での縮小で要素が 0 になる。1e-310 も末尾の桁を失い 9.9999999999945e-311)<br>**rStats.js:** [[1, 2^-1074], [0, 1]] (この冪零行列の指数関数 I + A)。1e-310 もそのまま。A / 2^p で非零の要素が 2^-1022 未満に落ちるときだけ、p を 2^p ≥ 16 nu (nu = sqrt(1 ノルム × 無限大ノルム)) を満たす最小の値 (p ≥ 0) にし、下限 p ≥ 5 を外す。"Pade" も同じ p を使う (1e-310 は 1.00000000000005e-310、R は 1.00000000000103e-310) が、2^-1074 は最初の係数 1/2 で半分になり 0 のまま。それ以外の行列は R と同じ p | R: expm |
| D0287 |  | `rcond(matrix(c(1e308, 0, 1e308, 1e308), 2))` など、ノルムが溢れる行列 (`triangular = TRUE` と `solve` の条件数の検査も) | **R:** `dgecon` のエラー -5 (`triangular = TRUE` では 0)。この行列の `solve` は computationally singular (rcond = 0) で止まる<br>**rStats.js:** 0.3。2 の冪で割った行列と同じ値 (逆条件数は尺度によらない)。`solve` は (0, 1e-308) を返す |  |
| D0290 |  | `kappa(matrix(c(1, 2, 2, 4), 2), exact = TRUE, norm = "1")` (厳密に特異、2 以外のノルム) | **R:** "system is exactly singular"<br>**rStats.js:** Inf。ノルム "2" と同じ (計算上特異な行列は R と同じく止まる) |  |
| D0301 |  | `rcond(diag(c(1, 1e-310)))` など、逆行列のノルムが double の範囲を超える正則な行列 (`triangular = TRUE`、正方でない行列、`solve` の条件数の検査も) | **R:** 0<br>**rStats.js:** 1e-310。推定の途中で逆行列との積が溢れたら、すべてのベクトルを 2 の冪で割って (厳密) 推定し直し、結果を戻す。それでも溢れるときだけ 0 |  |
| D0302 |  | `backsolve(diag(1e-308, 2), c(1, 2))`、`forwardsolve(..., transpose = TRUE)` (`solve` も) | **R:** NaN、Inf (溢れた成分との 0 * Inf)。`solve` は rcond = 0 で止まる<br>**rStats.js:** 1e308、Inf。溢れた成分は有限の値の代わりなので、厳密に 0 の係数は飛ばす |  |
| D0303 |  | `solve(1e308 * matrix(c(1, 1, 1, -1), 2), c(1, 0))` と逆行列 (消去で -1e308 - 1e308 が溢れる)、`solve(matrix(c(1, 1, 1, -1), 2), c(1.7e308, -1.7e308))` (代入で溢れる) | **R:** (1e-308, 0)、0 を含む逆行列。-Inf、Inf<br>**rStats.js:** (5e-309, 5e-309)、逆行列 (±5e-309)。(0, 1.7e308)。入力が有限で U か解が有限でないときは、行列を 2 の冪で割った複製 (条件数の検査と同じもの) の LU で解く。必要なら右辺も最大の要素の 2 の冪で割り、最後に 1 回で戻す |  |
| D0304 |  | `prcomp(c(1e308, -1e308, 1e308, -1e308))$sdev` (特異値が溢れる) | **R:** Inf<br>**rStats.js:** 1.1547005383792517e308 (2 の冪で割った行列を分解する) |  |
| D0307 |  | `determinant(diag(c(1e308, 1e308, 1e-308, 1e-308)), logarithm = FALSE)` | **R:** modulus が Inf (途中の積が溢れる)<br>**rStats.js:** 1 (積の 2 の冪の指数を別に持つ) |  |
| D0308 |  | `matrix(c(1e308, 1e308), 1) %*% matrix(c(1e308, -1e308))` と、`x <- matrix(c(1e200, 1e200, 1e200, -1e200), 2)` の `crossprod(x)`・`tcrossprod(x)` の非対角 (積は溢れるが和は溢れない)、`matrix(c(1e308, 1e308, 1e-308), 1) %*% c(1e308, -1e308, 1e308)` (大きな積が打ち消す。Issue #208) | **R:** NaN<br>**rStats.js:** 0、0.9999999999999999 (double の 1e-308 * 1e308)。そうした要素は、各積を「整数 × 2 の冪」として BigInt で厳密に足し、1 回だけ丸めて取り直す (素朴な和が有限でないときだけ) |  |
| D1155 | 1.35.1 | NA を含む行列の kappa の推定 | (`kappa`, 1.35.1): R は停止します ("NA/NaN/Inf in foreign function call")。rStats.js は NaN または数値を返します。 | R: R 本体 |
| D1156 | 1.35.1 | tol により成分が残らない prcomp | (`prcomp`, 1.35.1): 1 列またはランク 0 の行列では R は停止します ("length of 'dimnames' [2] not equal to array extent")。rStats.js は残した成分を返します。 | R: R 本体 |
| D1512 | 1.47.0 | 要素が 1e-300 程度の階数が落ちた行列の qr | (`qr`、`qrQ`、`qrX`、`kappa`; 1.47.0): R の LINPACK の QR は階数より後の qraux に Inf か NaN を残し (丸めの誤差の列のノルムで割るため)、qr.Q・qr.X・kappa はそこで止まります ("NA/NaN/Inf in foreign function call")。rStats.js の結果は、2 の冪で尺度を変えた行列での R の結果と一致します (1e-15 まで。kappa は Inf)。experiments/w147/w3/09-qr-scaled.R。 | R: R 本体 |

<a id="r-fails-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0183 |  | 節点が 1e200 (や 1e-200) 規模の pracma の `barylag` | **R:** 節点の差の積が溢れる (0 に落ちる)。重みがすべて 0 になり、結果は NaN<br>**rStats.js:** 積を指数つきで持ち、重みを共通の 2 の冪でそろえる。0.5e200 での (x / 1e200)^2 は 0.25 | R: pracma |
| D0184 |  | pracma の `barylag(c(-1e308, 1e308), c(-1, 1), 0)` など、有限な節点の範囲が溢れる場合 | **R:** 節点の差が溢れて NaN<br>**rStats.js:** 重みと差を x / 2 の座標で作る (補間値は x の尺度によらない)。0 | R: pracma |
| D0185 |  | pracma の `barylag(c(0, 2^-250, 2^-249, 2^-600), c(1, 0, 0, 0), 2^-1074)` (節点の差の積 2^-1099 がアンダーフローし、重みを点との差で割った項が溢れる。Issue #402) | **R:** NaN<br>**rStats.js:** 1 (範囲の外に出るときだけ、積を 2 つの因子それぞれ m 2^f にして掛け、商の項を m 2^e にして最大の項の 2 の冪で割る) | R: pracma |
| D0186 |  | pracma の `barylag(c(0, 2^-250, 2^-249, 2^-600), c(0, 2^-250, 2^-249, 2^-600), 2^-300)` (y = x。第 2 形の分母の項 -2^300 と 2^300 が厳密に打ち消して 0 になり、残りはその丸め誤差より小さい。Issue #467) | **R:** NaN (以前の rStats.js は Infinity)<br>**rStats.js:** 2^-300 (分母が項の絶対値の和の 2^-100 倍より小さく、分子は自分の絶対値の和の 2^-26 倍以上残るときだけ、第 1 形 l(x) Σ w_j y_j / (x - x_j) を因子を m 2^e にして求める。定数のデータなど分子も打ち消す場合は第 2 形のまま) | R: pracma |
| D0255 |  | `optimHess(0, function(x) 1e200 * x, function(x) 1e200, control = list(parscale = 1e200, fnscale = 1e300))` (解析的な勾配と `parscale` の積が溢れる。尺度を変えた勾配 1e100 は有限) | **R:** NaN (Inf - Inf)<br>**rStats.js:** 0 (そのときだけ勾配を先に `fnscale` で割る。Issue #498)。`optim` の `gr` の尺度変換も同じ |  |
| D0256 |  | `optimHess(0, function(x) 0.5e-200 * x * x, function(x) 1e-200 * x, control = list(parscale = 1e200, ndeps = 1e200))` と `optimHess(0, function(x) 0.5e8 * x * x, function(x) 1e8 * x, control = list(parscale = 1e200, ndeps = 1e100))` (ヘッセ行列は表せるのに、分母 2 step parscale_i parscale_j か尺度を変えた勾配の差が溢れる) | **R:** 0 と Inf<br>**rStats.js:** 1e-200 と 1e8 (そのときだけ、各因子を 2 の冪でそろえて商を作る。Issue #503) |  |
| D0257 |  | `optimize(function(x) x^2, c(-1, 1), tol = 5e-324)` (tol/3 がアンダーフローする tol) | **R:** 返らない (サブノーマルの間でステップが 0 に丸まる)<br>**rStats.js:** 0 (ステップで点が動かなくなったところで終える) |  |
| D0316 |  | `optimize(function(x) (x / 1e308 - 1.05)^2, c(1e308, 1.1e308))` (lower + upper が溢れる) | **R:** 終わらない (中点が Inf)<br>**rStats.js:** 1.05e308 (x/2 の座標で探す) |  |
| D0317 |  | `optimize(function(x) (x / 1e308 + 1.6)^2, c(-1.7e308, 1e306))` (lower + upper は有限だが、端点が `.Machine$double.xmax / 2` を超え、その近くまで狭めた区間の中点が溢れる。Issue #212) | **R:** 終わらない<br>**rStats.js:** -1.5999999916130706e308 (評価 38 回。端点が最大の double の半分を超えるときも x/2 の座標で探す) |  |
| D0318 |  | `approx(c(-1e308, 1e308), c(0, 1), n = 3)`、`approx(c(0, 1), c(-1e308, 1e308), xout = 0.5)`、`spline(c(-1e308, 1e308), c(0, 1), n = 3)` (有限な値の差が溢れる) | **R:** y が 0, 0, 1。Inf。spline は 0, 0, NaN<br>**rStats.js:** 0, 0.5, 1。0。0, 0.5, 1 (差を半分の座標で取る。spline は x / 2^k で作る) |  |
| D0319 |  | `splinefun(c(-1e308, 1e308), c(0, 1))(0)` (全方式)、`splinefun(c(-1.5e308, 0, 1.5e308), c(0, 1, 0), method = "periodic")(0)`、`splinefunH(c(-1e308, 1e308), c(0, 1), c(0, 0))(0)` (節点の範囲が溢れる。Issue #125) | **R:** 0 (fmm、natural)、NaN (hyman、monoH.FC、splinefunH)。periodic は 0<br>**rStats.js:** 0.5。periodic は 1 (x / 2^k で作り、d 階の導関数は 2^(-d k) 倍で戻す。splinefunH は与えた傾きをそのまま使う)。`spline` も同じ条件 (隣の間隔だけでなく範囲) で判定する |  |
| D0320 |  | `spline(c(0, 2), c(-1e308, 1e308), xout = 1)`、`splinefun(c(0, 2), c(-1e308, 1e308))(1)` (節点 2 個の fmm、natural)、`splinefunH(c(0, 2), c(-1e308, 1e308), c(0, 0))(1, deriv = 1)` (y の差が溢れる。Issue #380) | **R:** Inf<br>**rStats.js:** 0。0。1.5e308 (割線の傾きを半分にした y から作る) |  |
| D0321 |  | `splinefun(c(0, 1, 5), c(0, 2e-199, 4e-199), method = "hyman")(5, deriv = 1)` (隣り合う 2 つの割線の積 2.5e-399 がアンダーフローする。Issue #398) | **R:** -7e-200 (リミッタが fmm の傾きの符号を使い、増加するデータで負の微分になる)<br>**rStats.js:** 0 (割線の積ではなく符号どうしを比べる) |  |
| D0322 |  | `splinefunH(c(0, 1e200), c(0, 0), c(1e200, 1e200))(5e199, deriv = 3)` (h^2 が溢れる。Issue #399) | **R:** 12 (R は 3 階微分を h で 1 回しか割らない。D0574 を参照)<br>**rStats.js:** 1.2e-199 (h^2 が正規化数でないときだけ h で 2 回割る。以前は 0) |  |
| D0323 |  | `splinefunH(c(0, 1e200), c(0, 0), c(1e200, 1e200))(1e100)` (基底の因子 1e-100 を掛ける前に h m = 1e400 が溢れる。Issue #400) | **R:** NaN<br>**rStats.js:** 1e300 (その項が有限でないときだけ、h、m、基底の因子を指数を分けて掛ける) |  |
| D0324 |  | `splinefunH(c(0, 1e-200), c(0, 1e200), c(0, 0))(1e-300, deriv = 1)` (基底の因子 6e-100 を掛ける前に割線 1e400 が溢れる。Issue #401) | **R:** Inf<br>**rStats.js:** 6e300 (有限な y で割線が有限でないときだけ、差と基底の因子の積を h で割る計算を指数を分けて行う) |  |
| D0325 |  | `splinefunH(c(0, 1e-200), c(0, 1e200), c(0, 0))(5e-201, deriv = 2)` (基底の因子 6 - 12 t = 0 を掛ける前に割線 1e400 が溢れる。Issue #466) | **R:** NaN<br>**rStats.js:** 0 (#401 の 1 階微分と同じく、差と基底の因子の積を h^2 で割る計算を指数を分けて行う) |  |
| D0326 |  | `splinefun(c(0, 1, 2), c(0, 1e-200, 1e200), method = "monoH.FC")(0.5)` (傾きと割線の比 5e399 が溢れ、Fritsch-Carlson の判定 `Inf < Inf` でリミッタが飛ばされる。Issue #397) | **R:** -6.25e198 (単調でない)<br>**rStats.js:** 1.25e-201 (比やその積が溢れるときだけ、比を共通の 2 の冪で割って判定し、制限した傾きを作る) |  |
| D0375 |  | upper − lower が溢れる `integrate`・`optimize`・`uniroot` (`uniroot(function(x) x, c(-1e308, 1e308))`) と、中点が溢れる `integrate` (`integrate(function(x) 1/x, 1e308, 1.1e308)`) | **R:** `integrate` は "roundoff error was detected" (中点が溢れる場合は、節点がすべて Inf になり、0 と誤差 0)。`optimize`・`uniroot` は警告 ("Inf replaced by maximum positive value")<br>**rStats.js:** x / 2 の座標で、半分にした区間で解く (`uniroot` は 0。以前ここでは -Inf を返し、`optimize` は終わらなかった) |  |
| D0376 |  | deSolve の `ode(1, c(-1e308, 1e308), function(t, y, p) list(0), NULL, method = "euler")` (`"rk4"`、`rkMethod("rk2")` も) など、有限な時刻の差が溢れる場合 | **R:** NaN (1 + Inf × 0)<br>**rStats.js:** 刻みの半分から組み立て、h k を (h/2) k の 2 回の加算にする。傾き 0 なら 1 | R: deSolve |
| D0377 |  | numDeriv の `hessian(function(x) (x[1] / 1e100)^2 + x[1] / 1e100 * x[2] / 1e100, c(1e100, 1e100), method.args = list(d = 2e54))` など、刻みの 2 乗や 2 h_i h_j が溢れる場合 | **R:** 対角は 2.0007e-200 (最初の刻みの商が 0)、非対角は NaN<br>**rStats.js:** 2e-200 と 1e-200。刻みの積が溢れるときは、差を刻みで 1 つずつ割る | R: numDeriv |
| D0378 |  | numDeriv の `hessian(function(x) 1e-92 * x[1]^2, 0, method.args = list(eps = 1e200, r = 2))` と `hessian(function(x) 1e-92 * x[1] * x[2] + 0.5e-92 * x[1]^2, c(0, 0), method.args = list(eps = 1e200, r = 2))` (1e308 に近い有限の値の 2 階差分 f(x + h) - 2 f(x) + f(x - h) が溢れる) | **R:** NaN<br>**rStats.js:** 2e-92、対角・非対角とも 1e-92。そのときだけ、各項を刻みで割ってから足す (Issue #504) | R: numDeriv |
| D0379 |  | f(1) と f(2) が同符号で、その積がアンダーフローする `uniroot(f, c(1, 2), extendInt = "yes")` (1e-300 (x − 5)) | **R:** "f() values at end points not of opposite sign"<br>**rStats.js:** ほかの同符号の値と同じく区間を広げる (5) |  |
| D0914 | 1.31.0 | 尺度の悪い問題での nlm・nlminb・constrOptim | 1e-8 倍した関数や 1e8 ずらした母数では、R は最適点から遠いところで早く止まります(nlm: 最適点 (1, 2) に対して (9.99999, 9.99999))。rStats.js は収束します (nlm は f の尺度が 1 より小さければ f(x0) からとり、最初の割線の段を曲率に合わせる)。 1.49.2 からは、大きさ 1e8 の母数を 0 から始めても `nlminb` は最小に届きます (R は出発点を convergence 0 で返す)。`nlm` は R と同じくそこで止まります。 | R: R 本体 |
| D1158 | 1.35.1 | r = 1 での Richardson の導関数 | (`grad`、`jacobian`; 1.35.1): numDeriv は停止します ("subscript out of bounds")。rStats.js は中心差分を返します。 | R: numDeriv |
| D1159 | 1.35.1 | 1 点に正則化されるデータの "hyman" スプライン | (`spline`、`splinefun`; 1.35.1): R は NA を返します (導関数は 1.4e-312 のような値)。rStats.js は、ほかの方法と同じく定数と 0 の導関数を返します。 | R: R 本体 |
| D1160 | 1.35.1 | 結節点が約 1.3e154 より離れている周期スプライン | (`spline`、`splinefun`; 1.35.1): 間隔の二乗がオーバーフローし、R は Inf、−Inf、または NaN を返します。rStats.js は有限の値を返します。 | R: R 本体 |
| D1165 | 1.35.1 | 最大化中に内側の optim が歩みを進めない constrOptim | (maxit が 0、fnscale が −1 の `constrOptim`; 1.35.1): R の外側の検査は NaN に出会って停止します ("missing value where TRUE/FALSE needed")。rStats.js は開始値を返します。 | R: R 本体 |
| D1166 | 1.35.1 | mu = 0 の constrOptim | (`constrOptim`, 1.35.1): R のバリアの値は NaN です。rStats.js は 0 を返します。 | R: R 本体 |
| D1170 | 1.35.1 | 時刻が 1 つの ode | (`ode`, 1.35.1): deSolve は停止します ("'hmax' must be a non-negative value": 歩みを進める区間がない)。rStats.js は 1 行 [t, y] を返します。 | R: deSolve |
| D1171 | 1.35.1 | 欠測の節点または値がある barylag | (`barylag`, 1.35.1): pracma は停止します ("missing value where TRUE/FALSE needed")。rStats.js は欠測値が届くところで NaN を返します。 | R: pracma |
| D1504 | 1.47.0 | 結節点が約 1e±300 離れたスプライン | (`spline`、`splinefun`; 1.47.0): 結節点の範囲が有限でも [2^-100, 2^100] の外にあると、R の係数と評価で間隔の二乗と三乗がオーバーフローまたはアンダーフローし、R は NaN、無限大、または誤った値を返します (結節点が 1e300 離れた "hyman" のスプラインは値 9.67e299 の結節点で 2.947e300、結節点が 2^-700 離れた natural のスプラインは NaN)。rStats.js は範囲に近い 2^k で割った x / 2^k でスプラインを作り (範囲がオーバーフローする場合の D0319 と同じ)、d 階の導関数を 2^(-d k) で戻します。その値は、その 2 の冪で尺度を変えたデータでの R の値と一致します (網羅の配列の 23 件)。1.47.0 より前の rStats.js はそこで R と同じく誤っていました。experiments/w147/w3/01-spline-scaled.R。 | R: R 本体 |

<a id="r-fails-formulas"></a>

### 式

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0831 | 1.22.0 | 基底は単位によりません | x × 1e300、x × 1e-300、1e15 + x でも、`poly`・`scale`・`ns`・`bs` は x のときの係数と予測を返します。すべての入口 (lm・glm・multinom・polr・rlm・rq・geeglm・betareg・tobit・lmer・glmer・coxph・survreg) で同じです。R はそこで失敗します: poly は止まり ("NA/NaN/Inf in foreign function call"、"0 (non-NA) cases")、scale の係数は NA、ns の係数は変わり、bs は境界の節点の外で NaN を予測します。x × 1e300 では R のモデルの関数の多くが止まり、x × 1e-300 では rq 以外のすべてが止まります。1e15 + x では R の節点と中心が 1e15 の刻みに丸まります (poly の予測が 4e-2、scale の切片が 1e-2 ずれます)。rStats.js は節点と中心を x の最小値からの差で計算します。 | R: betareg |

<a id="r-inaccurate"></a>

## R が不正確で、rStats.js のほうが真値に近い場合

どちらも値を返し、R の方が桁を失う (丸め、近似、早い停止)。高精度の参照値で確かめた。

<a id="r-inaccurate-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0001 |  | 裾の奥 | (確率が 1e-200〜1e-300 程度): R はしばしば相対誤差で 1e-13 程度ずれます。rStats.js は指数部を double-double 演算で計算し、1e-15 程度に収まります。 |  |
| D0002 |  | 大きなパラメータ | (shape が 1e5 程度): R の `pbeta`、`dbeta`、`pgamma` は 1e-13〜1e-11 ずれることがあります。`plnorm`/`dlnorm` は、たとえば meanlog = 700、sdlog = 20 で 1e-13 程度ずれます。 | R: R 本体 |
| D0003 |  | 非心分布 | R は下側の裾だけを計算し、上側は 1 − (下側の裾) として返すため、上側の裾は絶対誤差1e-10 程度より下が失われます。R の非心 t 分布は \|ncp\| > 37.62 で近似に切り替わり、`pf` はdf2 > 1e8 でカイ二乗近似に切り替わり (相対誤差 1e-9 程度)、非心の `qt` と `qchisq` は低い精度で逆算し、裾では打ち切られます。`ncp = 0` のとき、R の F 分布は非心のアルゴリズムを使って精度を落とします (たとえば `pf(1e5, 4, 5, ncp = 0, lower.tail = FALSE)` は 4e-5 ずれます)。rStats.js は`ncp: 0` に対して中心分布と同じ精度の値を返します (端のケースは R の非心分布の動作に従います)。 非心の `pbeta` と `pf` は下側の裾にも 1e-9 程度の絶対誤差があります (D1019)。非心の `qchisq` は小さな答えを DBL_MIN や 1.1e-308 にします。非心の `dt` は、ヘルプのとおり `pt` から作られ、`pt` の誤差を受け継ぎます (`dt(4.3934, 1000, ncp = -2)`: R 6.3512e-10、真値 6.3703e-10)。 | R: R 本体 |
| D0004 |  | 符号付き順位と順位和 | R の `dsignrank`/`psignrank` は n = 500 と 1000 で 1e-14 程度ずれます。n = 1100 では中央の `dsignrank` が Inf になり、`psignrank(1000, 1100)` は 0 になります (真値は2.27e-308)。`dwilcox(·, 200, 200)` は全域で 1.4e-14 ずれ、R 4.6 の`dwilcox`/`pwilcox` (Löffler の公式) は m = n = 49 で既に 1e-14 ずれます。 | R: R 本体 |
| D0005 |  | スチューデント化された範囲 | R の `ptukey` の精度は 8 桁程度、`qtukey` は 4 桁程度です。1e-15 より小さい上側の裾は 0 になります。大きな df (1e5 など) では R は df = ∞ の値を返します。rStats.js は与えられた df での値を計算します。 | R: R 本体 |
| D0006 |  | `dgamma(110000.00000000001, 1e5)` | **R:** 2.4166502895221053e-207<br>**真値 (Rmpfr):** 2.4166502895188551e-207<br>**rStats.js:** 2.416650289518855e-207 |  |
| D0007 |  | `pgamma(1e-100, 3, lower.tail = FALSE, log.p = TRUE)` | **R:** -1.6666666666665175e-301<br>**真値 (Rmpfr):** -1.6666666666666667e-301<br>**rStats.js:** -1.666666666666667e-301 |  |
| D0008 |  | `pbeta(0.99, 1e5, 100)` | **R:** 4.127552829240118e-296<br>**真値 (Rmpfr):** 4.1275528292396704e-296<br>**rStats.js:** 4.1275528292396705e-296 |  |
| D0009 |  | `pnbinom(1e5, 1e-10, 0.001, lower.tail = FALSE)` | **R:** 3.5003255336351424e-56<br>**真値 (Rmpfr):** 3.5003255336350864e-56<br>**rStats.js:** 3.500325533635079e-56 |  |
| D0010 |  | `pnbinom(1e8, 10, mu = 1e6, lower.tail = FALSE, log.p = TRUE)` | **R:** -879.62<br>**真値 (Rmpfr):** -950.61809786317<br>**rStats.js:** -950.6180978631712 |  |
| D0011 |  | `phyper(0, 3, 1e6, 2, log.p = TRUE)` | **R:** -5.999993999861e-6<br>**真値 (Rmpfr):** -5.999994000011999976e-6<br>**rStats.js:** 真値と同じ |  |
| D0012 |  | `ptukey(30, 3, 10, lower.tail = FALSE)` | **R:** 2.880e-9<br>**真値 (Rmpfr):** 3.3124453334e-9<br>**rStats.js:** 真値と同じ |  |
| D0013 |  | `ptukey(3, 1000, 10)` | **R:** 0<br>**真値 (Rmpfr):** 1.3584e-5<br>**rStats.js:** 真値と同じ |  |
| D0014 |  | `ptukey(0.5, 20, 2)` | **R:** 0<br>**真値 (Rmpfr):** 3.427e-8<br>**rStats.js:** 真値と同じ |  |
| D0015 |  | `qtukey(0.999, 3, 2)` | **R:** 42.41 (その値の `ptukey` は 0.99797)<br>**rStats.js:** 60.418 |  |
| D0016 |  | `qtukey(-20, 10, 10, log.p = TRUE)` | **R:** 4.05e-5<br>**rStats.js:** 0.2084 |  |
| D0017 |  | `pchisq(1000, 5, ncp = 10, lower.tail = FALSE)` | **R:** 1.64e-180<br>**真値 (Rmpfr):** 1.7925e-176<br>**rStats.js:** 真値と同じ |  |
| D0018 |  | `pbeta(1 - 1e-10, 2, 3, ncp = 1, lower.tail = FALSE)` | **R:** 1.7e-10<br>**真値 (Rmpfr):** 7.52e-30<br>**rStats.js:** 真値と同じ |  |
| D0019 |  | `pt(-1, 5, ncp = 10)` | **R:** 0<br>**真値 (Rmpfr):** 1.3248e-26<br>**rStats.js:** 真値と同じ |  |
| D0020 |  | `pt(1, 5, ncp = 40)` | **R:** 1.009e-303<br>**真値 (Rmpfr):** 1.0887e-287<br>**rStats.js:** 真値と同じ |  |
| D0021 |  | `pt(1, 1e-300, ncp = 1e4)` | **R:** 0<br>**真値 (Rmpfr):** 3.3623538933995988e-298 (mpmath)<br>**rStats.js:** 3.362353893399793e-298 |  |
| D0022 |  | `pt(1, 10, ncp = 1e9, log.p = TRUE)` | **R:** -4.7619047526190466e17<br>**真値 (Rmpfr):** -4.5454545454545440e17 (Rmpfr)<br>**rStats.js:** 真値と同じ |  |
| D0024 |  | `qt(1e-300, 1e-300, ncp = 1e4)` | **R:** 18961.503816218225<br>**真値 (Rmpfr):** 2.4637413705646497e-146 (mpmath)<br>**rStats.js:** 2.463741370564455e-146 |  |
| D0025 |  | `qt(1e-300, 1e-100, ncp = 1e4)` | **R:** 1.8961503816217974e104<br>**真値 (Rmpfr):** 3.3196830107614348e-48 (mpmath)<br>**rStats.js:** 3.3196830107614347e-48 |  |
| D0027 |  | `dchisq(1e4, 5, ncp = 10, log = TRUE)` | **R:** -2975.1<br>**真値 (Rmpfr):** -4688.08<br>**rStats.js:** 真値と同じ |  |
| D0028 |  | `dchisq(1e-300, 0, ncp = 1)`、`dchisq(1.5e-323, 0, ncp = 1)` | **R:** 0<br>**真値 (Rmpfr):** 0.1516<br>**rStats.js:** 真値と同じ |  |
| D0029 |  | `dchisq(1.5e-323, 2e-323, ncp = 1)` (x と df がサブノーマル) | **R:** 0.6065306597126334<br>**真値 (Rmpfr):** 0.55598643806991397 (Rmpfr)<br>**rStats.js:** 0.5559864380699139 |  |
| D0030 |  | `df(1e10, 5, Inf, ncp = 0, log = TRUE)` | **R:** -1.25e11<br>**真値 (Rmpfr):** -2.5e10<br>**rStats.js:** 真値と同じ |  |
| D0031 |  | `qchisq(-1e10, 5, ncp = 1, lower.tail = FALSE, log.p = TRUE)` | **R:** 2.29e10<br>**真値 (Rmpfr):** 2.00e10 (分布関数で確認)<br>**rStats.js:** 真値と同じ |  |
| D0032 |  | `dbeta(1.05e-231, 0.194, 141.1, ncp = 1.39e-303)` (極小の ncp での非心密度) | **R:** 9.3999238814454927e185<br>**真値 (Rmpfr):** 9.399923881445698e185 (mpmath)<br>**rStats.js:** 真値と同じ (中心分布の密度) |  |
| D0033 |  | `df(2.86e-257, 0.0275, 3, ncp = 5e-324)` | **R:** 1.3617011778446392e251<br>**真値 (Rmpfr):** 1.3617011778446561e251 (mpmath)<br>**rStats.js:** 1.3617011778446567e251 (中心分布の密度) |  |
| D0037 |  | `qf(1.89e-13, 0.0885, 6.01e302)` | **R:** 4.6113445353195029e-287<br>**真値 (Rmpfr):** 4.6113445353197333e-287 (mpmath、χ² 極限)<br>**rStats.js:** 4.611344535319733e-287 |  |
| D0038 |  | `pbeta(0.973, 0.130, 8.15e-322, log.p = TRUE)` | **R:** -736.93128475074695<br>**真値 (Rmpfr):** -736.93155014878607 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0039 |  | `dchisq(1.005e-308, 294.4, ncp = 2.91e304, log = TRUE)` | **R:** -1.0243631212370614e307<br>**真値 (Rmpfr):** -1.4537765239560228e304 (−λ/2。残りは 1e5 程度)<br>**rStats.js:** 真値と同じ |  |
| D0040 |  | `dnorm(-1.59e-321, sd = 3e-323)` | **R:** 0<br>**真値 (Rmpfr):** 5.2576630112522621e-304 (mpmath)<br>**rStats.js:** 5.257663011252932e-304 (対数密度と同じく x / sd を丸めたときの真値どおり) |  |
| D0041 |  | `dcauchy(-2.16543841389836e-309, scale = 1.57817263326e-312)` | **R:** 1.0713040120126725e305<br>**真値 (Rmpfr):** 1.0713040120123239e305 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0042 |  | `dcauchy(1e-10, scale = 5e-324)` | **R:** 0<br>**真値 (Rmpfr):** 1.5726597949504821e-304 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0043 |  | `log(dlogis(-3.5667197e-316, scale = 4.81926e-319))` | **R:** -7.1442431635500565<br>**真値 (Rmpfr):** -7.1442419008923714 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0044 |  | `dnbinom(57, 3.941094207e-315, 0.1246, log = TRUE)` | **R:** -735.57086040999684<br>**真値 (Rmpfr):** -735.57086038617797 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0046 |  | 形状と尺度の差が 2^-20 以内の `dweibull(x, shape, scale, log = TRUE)` (`dweibull(2^52 - 0.5, 2^52, 2^52 - 0.5, log = TRUE)`) | **R:** log(shape/scale) が比の丸めを受ける: -0.99999999999999978<br>**真値 (Rmpfr):** -0.99999999999999989 (厳密な差の log1p)<br>**rStats.js:** 真値と同じ |  |
| D0048 |  | `qexp(-720.6156070081367, 7.378938265185878e-258, log.p = TRUE)` | **R:** 1.4880736486358194e-56<br>**真値 (Rmpfr):** 1.4880736486357560e-56 (mpmath)<br>**rStats.js:** 1.4880736486357558e-56 |  |
| D0049 |  | `qweibull(-720.6156070081367, 1, 1.3552e257, log.p = TRUE)` | **R:** 1.4880642941554512e-56<br>**真値 (Rmpfr):** 1.4880642941553880e-56 (mpmath)<br>**rStats.js:** 真値と同じ |  |
| D0053 |  | `dmultinom` | 度数が大きいと、R は `lgamma` の値を足し合わせるので桁を失います (度数 1e9 で相対 2.8e-6。rStats.js は二項確率を掛け合わせます)。 |  |
| D0089 |  | rate × q が非正規化数の `pexp(q, rate, log.p = TRUE)` (`pexp(1e-20, 1e-300, log.p = TRUE)`) | **R:** 非正規化数に丸めた積の対数: -736.8272408909739 (1.1e-5 ずれる)<br>**rStats.js:** log rate + log q: -736.8272297580946 |  |
| D0142 |  | `pinvgamma`・`pkumar`・`ppareto`・`plaplace`・`ptriang` の裾 | **R:** extraDistr は教科書の式をそのまま計算するので、1 − x^a や 1 − p が桁落ちし、確率がアンダーフローしてから対数を取る (`pkumar(1e-10, 1, 1)` が 8e-8 ずれ、`pinvgamma(1e-300, 1, 1, log.p = TRUE)` が −1e300 でなく −Inf)<br>**rStats.js:** 裾を直接計算 | R: extraDistr |
| D0143 |  | 非正規化数の shape と同じ程度の裾の対数 (`pkumar(0.2015, 0.4224, 1.85e-317, log.p = TRUE)`、`ppareto(318.7, 1.04e-317, 1, log.p = TRUE)`) | **R:** −Inf<br>**rStats.js:** −729.6448082452898、−728.127870954796 (mpmath: −729.64480824528978、−728.12787095479600) |  |
| D0144 |  | `dkumar(0.2015, 0.4224, 1.85e-317, log = TRUE)` | **R:** −728.528830589584 (1.2e-10 ずれ)<br>**rStats.js:** −728.5288305013036 (mpmath: −728.52883050130359) |  |
| D0145 |  | `qkumar(-744.2443613428673, 1.1349, 0.1241, log.p = TRUE)` (log p が正規数の範囲より下) | **R:** 0<br>**rStats.js:** 1.0076418889538287e-284 (mpmath: 1.0076418889538287057e-284) |  |
| D0146 |  | `ptriang(3.0662e-190, 0, 1.2412e133, 5.581e132, log.p = TRUE)` (長さの比が非正規化数) | **R:** −Inf<br>**rStats.js:** −1484.8619589788332 (mpmath: −1484.8619589788330) |  |
| D0147 |  | 遠い裾の分位点 (`qlaplace`・`qkumar`・`qtriang` など) | **R:** 1 − p が丸まる: `qlaplace(1e-300, lower.tail = FALSE)` が Inf<br>**rStats.js:** 正しく丸めた値 (p に戻る) |  |
| D0148 |  | 母数に対して急な密度 (alpha = 100 の `dinvgamma`、端に近い `dtriang`) | **R:** beta / x や b − x の丸めが拡大される (9e-14 まで)<br>**rStats.js:** 割り算を double-double で |  |
| D0149 |  | `weibull` と `kumar` の `distSummary` の歪度・尖度 | **R:** 生のモーメントからの式が桁落ちする (shape 20 で尖度の 9 桁を失う)<br>**rStats.js:** 中心モーメントを直接積分 (3e-14) |  |
| D0153 |  | `pbinom(1e16, 2e16, 0.5)` (2^53 を超え、x + 1 が丸めで x になる) | **R:** 0.5 (対称な I_p(x, x))<br>**rStats.js:** 0.5000000028209479 = 1/2 + dbinom/2 (I_p(x + 1, n - x) = I_p(x, n - x) - (n - x)/n dbinom(x)。n - x も丸めでずれる場合は NaN)。`ppois` もこの範囲で同じ恒等式を使う (R の値と一致) | R: R 本体 |
| D0154 |  | `pnbinom(1e16, 1e16, 0.5)` (2^53 を超え、x + 1 が丸めでずれる) | **R:** 0.5<br>**rStats.js:** 0.5000000028209479 = 1/2 + dnbinom (I_p(size, x + 1) = I_p(size, x) + dnbinom(x))。`qnbinom(0.5, 1e16, 0.5)` は R と同じく 1e16。極端な上側の裾で項が裾に対して分解できない場合は、丸めた x + 1 を使う (そこでは x の 1 の違いが結果の分解能より小さい) |  |
| D0155 |  | `pgeom(2^54, 1e-14, lower.tail = FALSE)` (2^53 を超え、x + 1 が丸めでずれる) | **R:** 0x1.13bd80f2f26d7p-260 (丸めた x + 1 を指数にした q^(x + 1))<br>**rStats.js:** 0x1.13bd80f2f26d2p-260 (q^x q。正しく丸めた値は ...d1p-260。Issue #327) |  |
| D0199 |  | `pf(5.43e-319, 1.04, 206159)` (非正規化数の x) | **R:** 1.0014e-166<br>**rStats.js:** 7.3742e-167 |  |
| D0205 |  | `qcauchy(1e-320, 0, 1e-300)` | **R:** 不正確 (πp が非正規化数)<br>**rStats.js:** scale/p/π として計算した正しい値 |  |
| D0973 |  | p が 1 に極めて近い離散分布の分位点 | `qpois(0.999999999999999, 1e5)` のように 1 − p が 1e-12 より小さい呼び出しでは、R は 1 に近い分布関数の値どうしを比べるため、1 − (小さい値) の丸めによって答えが数単位ずれます。rStats.js は反対側の裾の小さな確率どうしを比べるので、この影響を受けません (`qbinom`、`qpois`、`qnbinom`、`qsignrank`、`qwilcox`)。 | R: R 本体 |
| D0950 | 1.34.0 | 高精度の参照値と比べた `pmvnorm`・`pmvt`・`qmvnorm`・`qmvt` | (mvtnorm 自身の 2 次元の正確な値、TVPACK、Miwa、等相関の行列の積分、特異な行列の閉じた式。`oracle/mvt.R`): rStats.js の決定的な格子法 (D0837。既定の `abseps` は 1e-6、分位点は 1e-5) は確率で 3.1e-6 以内、分位点で相対 4.4e-5 以内です。mvtnorm の乱数による積分 (abseps 1e-3、分位点は ptol 1e-3 で解く) は最大 3.3e-4 と 2.7e-3 ずれます。どのケースでも rStats.js の方が参照値に近いです。 | R: mvtnorm |
| D1018 | 1.34.1 | 裾の `dchisq(x, df, ncp)`: `dchisq(9217.8165131682, 10000, ncp = 100)` (x は 1e-10 分位点)、`dchisq(2335.168263065886, 2, ncp = 0.5, log = TRUE)`、`dchisq(27709.42944606249, 30, ncp = 1e4, log = TRUE)` | **R:** 4.8437e-12 (相対 6e-4)、-973.37、-1881.10<br>**真値 (Rmpfr):** 4.8465e-12、-1137.0382466067715、-2207.9088034601273 (中心の密度のポアソン混合を log の尺度で足したもの)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D1019 | 1.34.1 | 非心の `pbeta` と `pf` の下側の裾 (絶対誤差が 1e-9 程度まで): `pbeta(0.9616271130866543, 10, 0.5, ncp = 1000)`、`pf(0.005030160332868212, 3, 10, ncp = 200)` | **R:** 1e-10、1e-100<br>**真値 (Rmpfr):** 3.9921e-10、2.8582e-47 (中心のベータ確率のポアソン混合)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D1020 | 1.34.1 | `pt(270828261273.24347, 0.1, ncp = 10)`、`pt(2051562953997.5825, 0.1, ncp = 37)` (df が 1 未満、ncp は 37.62 未満) | **R:** 0.95、0.95<br>**真値 (Rmpfr):** 0.9199902371825885、0.9254911193861362 (カイ二乗変数での積分。台形則でも 1e-11 まで一致)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D1021 | 1.34.1 | `qf(1e-30, 3, 10)`、`qf(0.001, 0.5, 1e5)`、`qf(0.999, 0.5, 100, lower.tail = FALSE)` (0 に近い分位点) | **R:** 0、0、2.7533531010703882e-12 (R の `pf` で 0.999 でなく 0.998997)<br>**真値 (Rmpfr):** 7.690668093501075e-21、2.699899406449513e-12、2.720238120866714e-12 (R の `pf` で p に戻る)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D1023 | 1.34.1 | `qt(-1.000000082790371e-10, 0.1, log.p = TRUE)` (p = 1 − 1e-10、df が 1 未満) | **R:** 1.6044377377360633e96 (R の `pt` で上側 1.00000008e-10 から相対 7.5e-7 ずれる)<br>**真値 (Rmpfr):** 1.6044243781593734e96 (R の `pt` で p に戻る)<br>**rStats.js:** 真値と同じ | R: R 本体 |
| D1115 | 1.35.1 | psmirnov の下側確率が 1 のときの対数 | (`psmirnov`, 1.35.1): P(D ≥ z) が 0 のとき、R の下側確率の対数は −2.2e-16 (丸め) になります。rStats.js は 0 を返します。 | R: R 本体 |
| D1116 | 1.35.1 | 相関がちょうど 1 未満のときの 2 変量正規分布 | (`pbvnorm`, 1.35.1): rho = 1 − 8.2e-11 で R は 0.20688134649787 を返し、9.5e-12 ずれます (mpmath は 0.20688134648837963、rStats.js は 0.2068813464883797)。 | R: R 本体 |
| D1118 | 1.35.1 | maxpts が 1000 未満で abseps が 0 以下のときの qmvnorm と qmvt | (`qmvnorm`, `qmvt`; 1.35.1): mvtnorm は最小の点数 (3 次元で 752) で積分し、その分位点での確率は目標から 1e-3 ずれて、許容誤差を超えます。 | R: mvtnorm |
| D1119 | 1.35.1 | df が大きいときの上側の裾の奥での 2 次元 t 分布 | (`pmvt`, 1.35.1): df が 89651、下限が 5.658 と 6.889、rho が 0.5 のとき、mvtnorm は 3.54e-14 (誤差 1e-15) を返しますが、正規分布の確率は 1.9151e-14 で、この df での t 分布の確率はそれより数パーミル大きいだけのはずです (rStats.js は 1.9318277558821670e-14、mpmath は 1.9318277558821732e-14: experiments/w147/w1num/c5-bvt.txt)。 | R: mvtnorm |
| D1120 | 1.35.1 | 2 次元の t 分布 | (`pmvt`、1.35.1。1.47.0 から 1 次元の数値積分): rStats.js の格子則は、シフトあたり 64 から 100 点では上側の裾の奥を担うカイ因子の小さな値を取りこぼしていました (3.94e-11 に対して 3.2e-13、誤差推定は 7.7e-13)。1.47.0 から 2 次元の t 分布 (相関が (-1, 1) の中) は log S 上の E[Φ₂(aS, bS; ρ)] を適応的な Gauss-Kronrod 求積で計算し、abseps と maxpts によらず相対で約 1e-13 の精度で、mpmath と一致します。誤差 1e-15 と報告される mvtnorm の 2 次元の t 分布もそこではずれています: 3.9397709e-11 に対して 3.9397688e-11 (df 21)、2.19e-16 に対して 2.29e-16 (相関 -0.8)、df が 1e5 から 1e6 では相対で 1e-13 から 6e-12 (0.19764658692184025 に対して 0.19764658692178888)。experiments/w147/w1num/c5-bvt.py、06-pmvt.R。 | R: mvtnorm |
| D1124 | 1.35.1 | 一方の端がもう一方の 1e15 倍のときの一様分布の分位点 | (`qunif`, 1.35.1): R の min + p (max − min) は桁落ちします。`qunif(1, -2.5e198, 2.787)` は 0 ですが、rStats.js は 2.787 を返します (R が 0 を返すほかの 2 つの場合、−1.6e135 と −3.4e-73 も同様)。D0407 と同じです。 | R: R 本体 |
| D1125 | 1.35.1 | log p が −300 未満のときの中心 t 分布の分位点 | (`qt`, 1.35.1): R は桁を失います (`qt(-468.0916, 1.66, log.p = TRUE)` は R が −1.7025e122、mpmath と rStats.js が −1.6957486969319e122)。D0193 と同じです。 |  |
| D1126 | 1.35.1 | m または n が 1e10 を超えるときの 0 付近での超幾何分布の対数密度 | (`dhyper`, 1.35.1): R は相対で 4e-6 ずれます (`dhyper(1, 412141592897, 7, 1, log = TRUE)`; mpmath と rStats.js は −1.69844541792945e-11)。 |  |
| D1127 | 1.35.1 | 尺度が非常に小さいときのロジスティック分布の密度 | (`dlogis`, 1.35.1): exp(−\|x − location\| / scale) はアンダーフローしますが、尺度で割った密度はアンダーフローしない場合に、R は 0 を返します (`dlogis(2.05e-185, 0, 2.41e-188)`; mpmath と rStats.js は 9.5767931725e-182)。D0368 と同じです。 | R: R 本体 |
| D1128 | 1.35.1 | sdlog が 0 または 1e-15 未満のときの対数正規分布の分布関数 | (`plnorm`, 1.35.1): R は丸められた log q − meanlog で点質量のどちら側かを決めます (`plnorm(922.41939924003941, 6.827, 0)` は R が 1 で、log q − meanlog は −1.57e-17 であり、rStats.js は 0 を返します)。sdlog が非常に小さいときは、確率が 1 または 8.4e-8188839562352687201473018201778219286817341 (mpmath) の場合に、R は 0.5 を返します。 | R: R 本体 |
| D1129 | 1.35.1 | 形状が 1e-100 未満のときのガンマ分布の密度 | (`dgamma`, 1.35.1): R 自身の対数密度は有限なのに、R は 0 に向かう途中でアンダーフローします (`dgamma(7.98e-282, 1.45e-120, scale = 9.56e-285)` は R が 0、その対数が −463.595033739635 で、rStats.js は e^−463.595)。 |  |
| D1130 | 1.35.1 | x / scale がオーバーフローし、形状が非常に小さいときのワイブル分布の対数上側確率 | (`pweibull`, 1.35.1): 値は −(x / scale)^shape = −1 なのに、R は −Inf を返します (`pweibull(1e300, 2.26e-89, 2.37e-267, lower.tail = FALSE, log.p = TRUE)`)。 | R: R 本体 |
| D1131 | 1.35.1 | df2 が 1e-100 未満のときの中心 F 分布の分布関数 | (`pf`, 1.35.1): df1 q / (df1 q + df2) が丸められて 1 になる場合に、R は 1 を返します (`pf(1e300, 16.653, 8.8e-117, log.p = TRUE)` は R が 0、800 桁の mpmath と rStats.js は −261.0566871132975)。 | R: R 本体 |
| D1132 | 1.35.1 | size が 1e-100 未満で mu が 1e100 を超えるときの 0 での負の二項分布の密度 | (`dnbinom`, 1.35.1): 密度は (size / (size + mu))^size なのに、R は 0 (対数尺度では −Inf) を返します (mpmath と rStats.js では対数が −1.0089864742682863e-196)。 | R: R 本体 |
| D1133 | 1.35.1 | x · sdlog がオーバーフローするときの対数正規分布の密度 | (`dlnorm`, 1.35.1): R は 0 を返し、対数尺度では −Inf を返します (`dlnorm(1e300, 11.927, 8.99e52, log = TRUE)`; mpmath と rStats.js は −813.62493416352314)。D0279 と同じです。 | R: R 本体 |
| D1134 | 1.35.1 | 形状が 1e-100 未満で尺度が 1 を超えるときのガンマ分布の分位点 | (`qgamma`, 1.35.1): 分位点がアンダーフローする場合に、R は最小の正規化数の倍精度値 2.225e-308 を返します (`qgamma(0.912, 9.28e-158, scale = 1.31e17, lower.tail = FALSE)`; 尺度が 1 のときは 0)。rStats.js は 0 です (mpmath の log q は −2.6e157)。 | R: R 本体 |
| D1135 | 1.35.1 | extraDistr の逆ガンマ分布の分布関数で alpha が大きいとき | (`pinvgamma`, 1.35.1): alpha が 1e15 を超えると、extraDistr は丸められた beta / x で計算し、その丸めは最大で eps √alpha 標準偏差分になります。`pinvgamma(1.28e-243, 1.23e244, 15.67, log.p = TRUE)` は確率が 1 なのに 0.5 になり、`pinvgamma(5.0577820892055301e-26, 1.98e25)` は 0.7 % ずれます (R は 1.7781e-244、mpmath と rStats.js は 1.765456058876596e-244)。rStats.js では beta ≤ 0 はエラーです (D0142 と同じ)。 | R: extraDistr |
| D1137 | 1.35.1 | extraDistr の逆ガンマ分布の分位点で alpha が 1e-100 未満のとき | (`qinvgamma`, 1.35.1): 1.3 % 以上ずれます (`qinvgamma(-363.0, 8.5e-116, 5.3e-284, log.p = TRUE)` は R が 5.733e-286、mpmath と rStats.js が 5.6596523345297122e-286)。分位点が Inf になるべき場合には 2^1022 = 4.49e307 を返します。 | R: extraDistr |
| D1139 | 1.35.1 | a が大きいときの extraDistr のパレート分布の密度 | (`dpareto`, 1.35.1): x = b での密度は a / b ですが、extraDistr は a = 1e15 で 1.3997e15 (1.3774e15)、1e16 で 1.17e16、1e20 で 1 を返します (`dpareto(0.726, a, 0.726)`)。rStats.js は a / b を返します。 | R: extraDistr |
| D1502 | 1.47.0 | size が x と mu よりはるかに大きい `dnbinom` | (`dnbinom`、1.47.0): `dnbinom(1e100, size = 1e300, mu = 1e100, log = TRUE)` は R では +4.9999999999999995e-101 で、確率の対数ではありません (正の値)。size が x の 1e200 倍の負の二項分布は O(x^2 / size) = 1e-100 まで Poisson 分布で、rStats.js は dpois の -116.04819318290696 を返します (1.47.0 より前は -3.6e34)。experiments/w147/w1/01-batch.R。 | R: R 本体 |
| D1675 | 1.49.2 | `pweibull` と `pexp` の小さな下側確率の対数 | : `pweibull(1e-5, 1000, log.p = TRUE)` は R では −Inf、rStats.js では −11512.9 です。 |  |

<a id="r-inaccurate-special-functions"></a>

### 特殊関数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0050 |  | `choose` と `lchoose` | n が整数でなく k が大きいとき、R は最大 2.6e-10 ずれます(`choose(10.3, 1e5)`)。 |  |
| D0051 |  | `choose` | k が小さく値がオーバーフローに近いとき、R は n に (n - 1)/2 などを掛けていき、1 段に 2 回丸めます。`choose(1.5e154, 2)` は R で 1.125e308 で、真値から 0.91 ulp ずれます。rStats.js は double-double の積で1.1250000000000002e308 (0.09 ulp) を返します (途中で溢れる場合は n / 2^s の座標で積を取る)。 |  |
| D0052 |  | `factorial` | オーバーフローの近くで、R の `factorial(170)` は 1.2e-13 ずれます。 |  |
| D0054 |  | `digamma`、`trigamma`、`psigamma` | 絶対値の大きい負の x (`trigamma(-100000.25)` は 1.2e-11ずれる)、digamma の正の零点の近く、非常に大きい x (`trigamma(1e300)` は 2.4e-14 ずれる)。 |  |
| D0055 |  |  Bessel 関数 | x や次数が大きいと、R は多くの点で 1e-13〜1e-11 ずれ、大きく外れる点もあります(D0228〜D0241)。 |  |
| D0150 |  | 小さい引数の `erfinv` (pracma の定義 <code>qnorm((1 - &#124;y&#124;) / 2)</code> を通す形) | **R:** y の相対精度が失われる: `erfinv(1e-10)` が 8e-8 ずれ、`erfinv(1e-300)` が −0<br>**rStats.js:** `erf` のニュートン法 | R: pracma |
| D0151 |  | `gammainc` (R の `pgamma(x, a) * gamma(a)`) | **R:** 丸めが 2 回入り、積がオーバーフローすると大きな対数の exp になる (a = 200 で 1e-13)<br>**rStats.js:** x < a では `pow` を使った級数 | R: R 本体 |
| D0231 |  | `besselY(1e6, -2.75)` | **R:** -2.80307539972648e-5 (相対 1.7e-11。2026-11-30 まではこのページに -4.1e-4 とあったが、R 4.6.2 では再現しない)<br>**rStats.js:** -2.8030753997749413e-5 | R の誤り: 誤りではない; 報告: R029 |
| D1145 | 1.35.1 | R の gamma と beta は相対で最大 1e-13 を失います | (`gamma`, `beta`; 1.35.1): gamma は x = 10 超と負の非整数で (Stirling と反射の段階のため。`gamma(-29.03)` は相対で 1.4e-14、`gamma(163.2)` は相対で 5e-14 ずれます)、beta は a または b が約 10 を超えるか負のときです。rStats.js は 3e-16 以内です (D0052 と同じ)。 | R: R 本体 |
| D1146 | 1.35.1 | z / 2 が非正規化数のときの pracma の erfcinv | (`erfcinv`, 1.35.1): pracma は qnorm(z / 2) 経由で計算するため、そこで桁を失います。rStats.js は桁を保ちます。 | R: pracma |
| D1562 | 1.48.0 | 難しい点での R の gamma・lgamma・pgamma・qgamma | (`gamma`、`lgamma`、`pgamma`、`qgamma`; 1.48.0、special1b1 の深い点検):設計した 694 点で rStats.js と R は 1e-13 (相対) まで一致し、違う 16 点では mpmath の値 (60 桁) が rStats.js と約 1 ulp で一致します: R の gamma は -171 より先の極の近くで値が正規の倍精度の数なのに 0 (gamma(-171 + 1e-10) = 8.06e-300)、171 と -170 の近くで548〜658 ulp ずれます。R の lgamma は 1 と 2 の近くで相対の桁を失います (lgamma(1 + 1e-10) は相対 6e-7、lgamma(1 - 1e-15) は 13%)。形 1e10 の pgamma の遠い上側 (5.37e-198、523 ulp)、形 1e-10 の qgamma の p = 1 の近く (600 ulp)。experiments/w148/a1/11-special1b1-deep.txt、c15-special1b1.mts、c15-judge.py と .txt、test/special1b1deep.test.ts。 | 確率分布; R: R 本体 |

<a id="r-inaccurate-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0056 |  | `sum` | で、値が 3 つ以上の桁の帯に分かれ、あとで打ち消し合う場合: R の long double は 64 ビット、rStats.js の double-double は 106 ビットを保つので、ほかよりずっと小さい帯は丸めで消えます。`sum(c(1e308, 1e100, 1, -1e308, -1e100))` は R で -1e100、`sum(c(1e20, 1e3, 1e-10, -1e20, -1e3))` は -1000 で、厳密な値は 1 と 1e-10 です。rStats.js は double-double が失った量の上界を数え、それが丸めた結果を変えうるときだけ和を厳密に (BigInt で) 作って 1 回で丸めます: 1 と 1e-10 (Issue #374)。それ以外の和は変わりません。 | R: R 本体 |
| D0057 |  | `mean` | で同じような値の場合: R の `mean(c(1e308, 1e100, 1, -1e308, -1e100))` は -2.2e99、`mean(c(1e20, 1e3, 1e-10, -1e20, -1e3))` は -360 で、厳密な平均は 0.2 と 2e-11 です。rStats.js は平均 (と、それを使うすべての統計量) にも同じ上界を使い、それが丸めた平均を変えうるときだけ厳密な和から平均を作ります: 0.2 と 2.0000000000000002e-11 (Issue #473)。それ以外の平均は変わりません。 | R: R 本体 |
| D0058 |  | 平均が大きく散らばりが小さいデータ (1e8 + 1e-3 のノイズ) の分散と相関 | **R:** 分散が 1.4e-11、`cor` が 2e-10 ずれる<br>**rStats.js:** double-double で総和 |  |
| D0118 |  | 平均が大きくばらつきの小さいデータの `skewness`・`kurtosis`・`cv` | **R:** e1071 は double に丸めた平均を引くので、歪度が相対 8e-5、尖度が 2e-6 ずれる (1e8 + 1e-3 のノイズ)<br>**rStats.js:** double-double の平均からの偏差。60 桁の値と一致 | R: e1071 |
| D1024 | 1.34.1 | `lowess(c(4.807, 5.816, 1.83), c(3.62, 2.548, 4.998), f = 1)` (局所直線が厳密に通る 3 点。既定の iter = 3) | **R:** 4.998, 2.548, 2.548 (頑健化の重みが丸めの残りで決まり、4.807 の点を落とす)<br>**真値 (Rmpfr):** 4.998, 3.62, 2.548 (データそのもの)<br>**rStats.js:** データそのもの (1.34.1: 残差がすべて y の尺度の丸めの残りなら反復を止める。1.49.2: 残差の中央値がそうであるときも止め、単位で変わらない) | R: R 本体 |
| D1394 | 1.38.1 | `geometricMean` | (R の `exp(mean(log(x)))`、1.38.1): 対数とその平均を丸めてから `exp` を取るので、平均の丸めが対数の大きさを掛けた相対誤差になります。R は `c(1e300, 1e300)` に 9.999999999999763e+299 を返し、正しい 1e300 より 2.4e-14 小さくなります。rStats.js は丸めを 1 回にして 1e300 を返します (記述統計のクリーンルームでの書き直し、experiments/precleanroom-log.md 9)。 | R: R 本体 |
| D1524 | 1.47.0 | 倍精度の範囲の端での ROC 曲線の密度による平滑化 | (`smoothRoc` の `method: "density"`、および `density`; 1.47.0): 帯域幅が [2^−100, 2^100] の外のとき、rStats.js はデータを 2^k 倍した密度を求めて厳密に戻すので、結果は単位に依存しません (1.47.0 より前は 1e306 近いカーネルの 1/bw が溢れて NaN でした)。1e−306 付近の同順位のデータでの R の平滑化した曲線はずれています。データを 2^k 倍したときの R の感度は rStats.js のものと全桁で一致します (1.35.1 の配列の例 34 と 65)。1e8 と 1e294〜1e296 が混ざり n = 20 のときは格子がカーネルより粗く、格子点での密度は両方とも変換の丸め誤差 (1e−296 に対し 1e−312) です。experiments/w147/w3/25-smooth-density-scaled.R、25b-density-case63.R。 | 検定; R: R 本体 |
| D1698 | 1.49.2 | `powerTransform` | (car、1.49.2): 標本 1 つだけです (car は複数の変数やモデルの式も取る)。lambda は最大の点まで正確に求め (car の optim は最大 1.4e-6 ほど手前で止まる)、標準誤差は正確な 2 階微分から、`logLik` は car の `value` が省く定数を含みます。`yjPower` は lambda がちょうど 0 と 2 のときだけ対数を使います。 | R: car |

<a id="r-inaccurate-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0061 |  | `fisher.test` (2 x 2) と `mantelhaen.test(exact = TRUE)` の条件付き最尤推定値と信頼限界 | **R:** psi の [0, 1] か 1/psi の [eps, 1] で、絶対許容誤差 eps^0.25 の uniroot を使う。[[3, 1], [1, 3]] では推定値が 1.7e-6、95% の限界が 1.3e-5 と 0.7% (626.24 が 621.93)、99% の上限が 6% ずれ、99.99% の限界は区間の端 1/eps (3.2e5 が 4.5e15)<br>**rStats.js:** psi の対数の座標で、double の精度まで根を求める (限界で片側確率が alpha、推定値で平均が度数に一致する) | R: R 本体; R の誤り: 確定; 報告: R043 |
| D0062 |  | DescTools の `BinomCI(method = "midp")` | **R:** (0, p) と (p, 1) で絶対許容誤差 1.22e-4 の uniroot を使う。限界は 1e-6 から 1e-4 ずれ、1e-4 より小さい限界は大きく外れる (`BinomCI(5, 1e7, method = "midp")` で [1.832e-7, 1.108e-6] が [0, 1.168e-4])<br>**rStats.js:** `binomCI`: p の対数の座標で、double の精度まで根を求める | R: DescTools |
| D0063 |  | DescTools の `BinomCI(method = "wilson")` と `"wilsoncc"` の x が小さいときの下限、それを使う Newcombe の `BinomDiffCI(method = "score")` | **R:** 中心 - 半幅で求めるので、中心 / 下限 に比例して桁落ちする: 水準 1 - 2^-53 の 1/1e15 で 1.4134451872532935e-17 が 1.4134451872531834e-17 (350 ulp)、`"wilsoncc"` の 95% の 1/1000 で 28 ulp<br>**rStats.js:** `binomCI`: 中心 - 半幅が 1 ビットより多く失うところでは、下限を二次方程式の 2 根の積から求める (数 ulp 以内) | R: DescTools |
| D0064 |  | DescTools の `BinomDiffCI(method = "mn")` と `"mee"`、epiR の寄与危険のスコア区間 | **R:** mn は 1e-7 で止まる二分法 (相対 1e-7 ほどずれる)、mee は許容誤差 1.22e-4 の uniroot (小さい差で最大 8%)、epiR は mn の二分法の 100 倍<br>**rStats.js:** `binomDiffCI`: スコア統計量の根 (制約付き最尤推定値はスコア方程式の根で、Farrington と Manning の閉じた形から始める。閉じた形だけでは絶対精度が eps しかなく、小さい割合の桁を失う。p1 - p2 は double-double) | R: DescTools, epiR |
| D0065 |  | DescTools の `BinomRatioCI(method = "koopman")`、a = N1 か c = N0 での epiR のリスク比のスコア区間 | **R:** 許容誤差 1.22e-4 の uniroot か、境界での 1.0001 倍の刻み (相対 1e-4 ほど)。`1/1` 対 `0/1` の下限が 0.5206 でなく 2<br>**rStats.js:** `binomRatioCI`: Koopman の統計量の根 | R: DescTools, epiR |
| D0066 |  | epitools の `oddsratio(method = "midp")` | **R:** 中央値不偏推定値と mid-p 限界を [0, 1000] 上で許容誤差 1.22e-4 の uniroot で求める。[[30, 2], [1, 40]] の上限が 12475 でなく 11606<br>**rStats.js:** `oddsRatio`: オッズ比の対数の座標での根 | R: epitools |
| D0067 |  | epitools の `midp.exact` の p 値が 1e-16 ほどより小さいとき | **R:** 2 min(m, 1 - m) の 1 - m を m から作るので、[[1000, 2000], [3000, 4000]] で 0<br>**rStats.js:** 両側の裾を直接足す: 小さな真の値 | R: epitools |
| D0069 |  | exact2x2 の `fisher.exact(midp = TRUE)` の信頼限界 | **R:** psi ∈ (0, 1) か 1/psi ∈ (eps, 1) で許容誤差 1.22e-4 の uniroot を使う。[[3, 1], [1, 3]] の 95% 上限が 308.56 でなく 311.44、[[100, 1], [1, 100]] の上限が 198848 でなく端の 1/eps (4.5036e15)<br>**rStats.js:** `fisherTest(midp: true)`: psi の対数の座標での mid-p の裾の根 | R: exact2x2 |
| D0070 |  | Boschloo 検定の p 値 (局外母数 pi についての上限) | **R:** Exact (`exact.test(method = "boschloo")`): 100 点の最大を `optimise` で精密化し 12 桁に丸める。上限より相対で最大 6.3e-9 小さい (80/200 対 100/200)。exact2x2 (`boschloo()`): 98 点の最大で、1e-6 から 2e-4 小さい<br>**rStats.js:** `boschlooTest`: 上限そのもの (逆正弦の座標で等間隔の max(1000, 32 sqrt(n1 + n2)) 点の格子と、候補となるすべての極大での Brent 法。999 点の格子を 1e-13 まで精密化した値と数 ulp 以内で一致) | R: Exact, exact2x2 |
| D0072 |  | DescTools の表に対する `GTest` の p 値 | **R:** `1 - pchisq(G, df)` なので約 1.1e-16 より下で 0: [[500, 300], [300, 500]] で 0 (真値 8.885160398737880e-24)<br>**rStats.js:** `gTest`: 上側の裾 | R: DescTools |
| D0073 |  | DescTools の `GTest` で G が度数に比べて小さいときの統計量 | **R:** x log(x / E) をそのまま足すので桁落ちする: c(50, 49) で 0.01010118187637941 でなく 0.01010118187639042 (相対 1.1e-12。普通の表では数 1e-15)<br>**rStats.js:** `gTest`: E を double-double で持ち、x log(x / E) + E - x (非負の項) を足す逸脱度の形 | R: DescTools |
| D0074 |  | coin の `lbl_test` (漸近) | **R:** Z が相対で最大 2.3e-14 ずれ ([[0, 0, 0], [1, 2, 3], [4, 5, 6]] で -0.50891335780798256 でなく -0.5089133578079946)、p 値は絶対で約 1e-16 ずれる: フィクスチャの 5 x 4 の表の `"greater"` で 1.3023688113411116e-13 でなく 1.3022916078853086e-13<br>**rStats.js:** `lblTest`: スコアの相関からの Z と、正規分布の裾そのもの | R: coin |
| D0075 |  | 同順位のある clinfun の `jonckheere.test` と DescTools の `JonckheereTerpstraTest` (正規近似) | **R:** 同順位のない帰無分散 (sum n_i m_i (n_i + m_i + 1) / 12) を使い、大きすぎる。3 群の c(1, 1, 2, 2, 3, 3) で p = 0.0086<br>**rStats.js:** 同順位を入れた並べ替え分布の分散 (Hollander & Wolfe)。p = 0.0061。同順位がなければパッケージと同じ | R: DescTools, clinfun |
| D0076 |  | clinfun の `jonckheere.test` と DescTools の `JonckheereTerpstraTest` の正規近似で、統計量が大きい正の値 | **R:** 上側を 1 - pnorm(z) で求め、z が約 8.3 を超えると 0 (1:101 を 34、34、33 の順に並んだ群に分けると increasing と両側で p 0)<br>**rStats.js:** 1 - pnorm(z) が 1e-8 未満のときだけ上側を pnorm(z, lower.tail = FALSE) で直接求める。1.4902389037944e-26 (Rmpfr 1.4902389037944002e-26)。1e-8 以上ではパッケージと同じ値 (#280) | R: DescTools, clinfun |
| D0077 |  | `wilcox.test(x, exact = FALSE)` (対応あり、2 標本も) の両側で、大きな正の統計量による小さな p 値 | **R:** 下側確率 F から作った 1 - F の 2 倍で、桁が失われる: `wilcox.test(1:300, exact = FALSE)` は p = 0 (`-(1:300)` は 6.1141368593044447e-51、`alternative = "greater"` は 3.0570684296522223e-51)<br>**rStats.js:** 上側確率が 1/64 未満ではその値そのもの: 6.1141368593044446e-51 (R 自身の片側の値の 2 倍)。1/64 以上では R の 2 (1 - F)。R との差は 1 - F の丸め (絶対値で 1e-17 程度) で、相対 1e-12 を超えるのは p が約 1e-4 未満の場合だけ | R: R 本体 |
| D0107 |  | 完全相関 (たとえば `1:5` とそれ自身) | **R:** r = 1 − 2 ulp。1 − r² が桁落ちし、t と p が大きくずれる (p が 0 でなく 4e-24。1e-4 のノイズがあると p 値が 14% ずれる)<br>**rStats.js:** r と 1 − r² を double-double で計算 |  |
| D0108 |  | Kendall の正確検定の上側の裾 | **R:** 1 − (下側の裾) として計算: n = 30 の完全相関で 3.8e-33 でなく 5.6e-16<br>**rStats.js:** 上側の裾を直接合計 |  |
| D0109 |  | Spearman、n = 2 の完全相関 | **R:** S = 2.2e-16 (0 であるべき)<br>**rStats.js:** 0 |  |
| D0110 |  | rho ≈ ±1 での Spearman の t 近似 | **R:** n = 10 の完全相関で p = 1e-62 (0 であるべき)<br>**rStats.js:** 0 |  |
| D0111 |  | r × c 表の Fisher の正確検定 | **R:** FEXACT の丸め誤差が相対で 1e-11 程度 (`workspace` を変えると値が 2e-13 変わる)<br>**rStats.js:** 厳密な全列挙と一致 |  |
| D0112 |  | `var.test`・`ansari.test`・`mood.test`・lawstat の `brunner.munzel.test` の上側の裾 | **R:** 1 − P の形で求めるので、小さな p 値は相対精度を失う (`var.test` は p = 4e-58 で 0 を返す)<br>**rStats.js:** 裾を直接計算 | R: lawstat |
| D0113 |  | `ansari.test` の正確な p 値 | **R:** 確率の和に丸め誤差が残り、小さな p 値で相対 1e-8 程度までずれる (m = 60、n = 70 で 8.8e-9)<br>**rStats.js:** 部分集合の厳密な数え上げと一致 | R: R 本体 |
| D0114 |  | `ks.test` の漸近的な両側 p 値 | **R:** Kolmogorov の極限分布の級数を許容値 1e-6 で打ち切る (最大 1e-5 ずれる)<br>**rStats.js:** `scipy.special.kolmogorov` と一致 |  |
| D0116 |  | 2 標本の `ks.test` で 0 になる統計量 | **R:** 1/m と −1/n の累積和の丸めの残り (±1e-16、負のこともある)<br>**rStats.js:** 0 |  |
| D0117 |  | `fligner.test`・`prop.test` で 0 になる統計量 | **R:** 丸めの残り (1e-31)<br>**rStats.js:** 0 |  |
| D0123 |  | `M` と `X` で対比を指定した `mauchly.test` | **R:** W が厳密な値から最大 4e-12 ずれ、W ≈ 1 の p 値は 1.3e-12 ずれる<br>**rStats.js:** W を double-double で計算する。厳密な値との差は 1e-15 以内 |  |
| D0133 |  | polycor の最尤推定と標準誤差 (`ML = TRUE`、`std.err = TRUE`) | **R:** Nelder-Mead や BFGS が早めに止まり、ヘッセ行列は差分で求める: 相対で最大 1e-3 ずれる。関連の強い表では 2 段階推定の BFGS が 1 を越え、0.9999 と無限大の分散を返す<br>**rStats.js:** 尤度の厳密な最大値 (160 ビットの値と 4e-15 以内) と解析的なヘッセ行列 | R: polycor |
| D0137 |  | pROC の `coords` (`ret = "all"`) | **R:** 計数を se · m と sp · n から作り直すので整数にならないことがある (32/49 · 49 = 31.999999999999996)。fpr = 1 − sp、lr_pos = se/(1 − sp)、closest.topleft は sp が 1 に近いと桁落ちする (対照 10000 のうち偽陽性 1: fpr 9.9999999999989e-05、lr_pos 10000.0000000011)<br>**rStats.js:** `coords`: すべての列を整数の計数から求め、1 回だけ丸める (fp/n、(tp n)/(m fp)、...) | R: pROC |
| D0138 |  | pROC の `coords(x = "best")` | **R:** 基準 (se + r sp、隅までの距離) を丸めたあと `==` で比べるので、数学的に同点の閾値が落ちる (対照 7, 10, 12, 6, 10, 6、症例 5, 2, 3, 1, 12, 14, 12, 14, 3, 14, 8, 13: 11 と 12.5 がともに se + sp = 4/3 なのに 11 だけ)<br>**rStats.js:** `coords`: 基準を厳密に比べる (重みの厳密な有理数での整数の積)。同点の行をすべて返す | R: pROC |
| D0139 |  | epiR の `epi.tests(method = "exact")` | **R:** Clopper-Pearson の限界を 1 − qbeta(...) として求めるので、小さい限界で桁を失う (se = 1e-7: 下限が相対 4e-9 ずれる)<br>**rStats.js:** `diagnosticTests`: qbeta を直接使う (binomCI の `"clopper-pearson"`) | R: epiR |
| D0140 |  | epiR の `epi.tests`: 特異度が 1 に近いときの陽性尤度比とその限界 | **R:** sp から作った 1 − sp による se/(1 − sp): 180000.9 が 180000.89999939842 ([[9e5, 10], [1e5, 2e6]])<br>**rStats.js:** `diagnosticTests`: 計数から 1 − sp = b/(b + d) (LR− の 1 − se も同様) | R: epiR |
| D0141 |  | epiR の `epi.tests(method = "wilson")`: x = 0 での下限 | **R:** −2.8e-17 (centre − half の丸め)<br>**rStats.js:** 0 (binomCI の Wilson の限界) | R: epiR |
| D0159 |  | `poisson.test(2^53 + 2, r = 2^53 + 2, alternative = "greater")` (2^53 を超え、x - 1 が丸めでずれる) | **R:** 0.50000000980826 (P[X >= x] を丸めた x - 1 の ppois(x - 1, upper) で計算)<br>**rStats.js:** 0.50000000140118 = P[X > x] + dpois(x)。真値は 1 次で 1/2 + 1/(3 sqrt(2 pi x))。両側の p 値の上側の裾も同じ (Issue #323) | R: R 本体 |
| D0160 |  | `binom.test(2^53, 2^54, alternative = "greater")`、`binom.test(2^53 + 2, 2^54 + 4, alternative = "greater")` (2^53 を超え、x - 1 か n - (x - 1) が丸めでずれる) | **R:** 0.5、0.500000011889406 (丸めた引数の pbinom(x - 1, upper))<br>**rStats.js:** 0.5000000029723516 = P[X > x] + dbinom(x) (真値 1/2 + dbinom(n/2)/2)。両側の p 値の上側の裾も同じ (Issue #324) | R: R 本体 |
| D0947 | 1.33.0 | powerFree1wayTest | は、真のずれでの期待 (Fisher) 情報量を、計画の区分の確率から正確に求めます (段は縮約して除く)。R のpower.free1way.test はこれを `nsim` 個の模擬データで近似するので、R の検出力は種によって約 1 % (nsim 100) 揺らぎ、nsim を増やすと rStats.js の値に近づきます (試した計画すべてで 3000 のとき 0.1 % 以内)。R はある検出力でずれの区間を広げられずに失敗します ("did not succeed extending the interval endpoints")。rStats.js は解きます。 | R: R 本体 |
| D1002 | 1.34.1 | Kolmogorov-Smirnov の漸近 p 値 (`ks.test(exact = FALSE)` の 1 標本と 2 標本、大きな標本での既定、`psmirnov(exact = FALSE)`) で z = √n D (2 標本では n = m n / (m + n)) が 1 のすぐ下のとき | **R:** Kolmogorov の極限分布から相対 1.1e-4 までずれる (z = 0.99。0.95 で 3.7e-5、0.9 で 7.9e-6、0.8 で 1.7e-7、0.7 未満で 1e-9 未満。z = 1 からは正確)<br>**rStats.js:** 極限分布 (級数を項が消えるまで足す。教科書の 2 つの級数は 1e-16 まで一致) | 確率分布; R: R 本体 |
| D1322 | 1.35.1 | free1way の最適化の警告と、尤度比および Rao の限界 | (`free1way`, 1.35.1): R は rStats.js と一致する推定値で警告します ("NA/NaN function evaluation"、"unsuccessful optimisation in free1way")。R の尤度比と Rao の限界は rStats.js のものから約 1e-6 離れており、rStats.js のほうが根に近いです。 | R: R 本体 |
| D1523 | 1.47.0 | Venkatraman の並べ替え検定と E のちょうどの同順位 | (`rocTest` の `method: "venkatraman"`; 1.47.0): E は曲線の段差の和なので、並べ替えの E が観測された E とちょうど等しくなることがあります (同順位の多い予測値)。rStats.js はそのような同順位をすべて「観測値以上」と数えます (64 ulp までの比較)。pROC の和は同順位をわずかにどちらかにずらすため、p 値はあるものを数え、あるものを数えません (1.35.1 の配列の例 222: ちょうどの同順位 2 つのうち 1 つだけを数え、p は 0.50、rStats.js は 0.52。fixture の例では 0.60 と 0.61)。1.47.0 より前は rStats.js でも自身の丸めが決めていました (例 185 の同順位を数えず、pROC は数えた)。experiments/w147/w3/c28-venk-mp.mts。 予測値そのものの同順位については D1645。 | R: pROC |
| D1547 | 1.47.0 | Grubbs の検定 (type 10) の裾の p 値 | (`grubbsTest`、issue #551): outliers の `grubbs.test` (type 10) は裾をt² = n(n − 2)G² / ((n − 1)² − nG²) から作り、桁落ちで桁を失います。rStats.js は同じ確率をベータ分布の裾として直接p = (n / 2) I_x((n − 2) / 2, 1 / 2)、x = ((n − 1)² − nG²) / (n − 1)² で求め、80 桁の計算と一致します: R の1.50131933551734e-7 に対して 1.5013193410354187e-7 (相対 3.7e-9)、n = 200 では R の 6.4406587219068e-5 に対して6.4406587212188423e-5 (1.1e-10)。統計量そのものは一致します。試験は R の値を残し、p 値を絶対の許容差 1e-14 で比べます(test/grubbsTest.test.ts)。 | R: outliers |
| D1584 | 1.48.0 | `fitdistr` による平滑化 | (`smoothRoc`、`method: "fitdistr"`; pROC の `smooth(method = "fitdistr")`): 正規、対数正規、指数、幾何、ポアソンの密度は閉じた形で当てはめ、ロジスティック、コーシー、ガンマ、ワイブルは BFGS で尤度の最適値まで当てはめます。R の `fitdistr` は `optim` の既定の許容誤差で最適値の手前で止まります (25 個の値のロジスティックの当てはめ: 位置は 4.11041、最適値は 4.11090、experiments/w148/b2/06)。そのため、それら 4 つの分布で平滑化した感度は R と最大 1e-4 違います。定数の標本の当てはめ (R: NaN の曲線) はエラーです。`t`、負の二項分布、そのほかの `fitdistr` の密度、開始値をもつ密度関数は提供していません。`logcondens` も提供していません。 | 線形代数, 数値計算, 平滑化; R: R 本体, pROC |
| D1651 | 1.49.2 | 漸近的な区間の許容 | (`wilcoxTest`・`wilcoxTOST`・`ansariTest`、1.49.2): データの範囲が 0.1 未満なら、根をその 100 万分の 1 まで求めます。R の `tol.root` は単位によらず 1e-4 なので、1e-6 ほどの値では区間が範囲全体になります。`tolRoot: 1e-4` で R の値になります。 | R: R 本体; R の誤り: 誤りではない; 報告: R128 |
| D1652 | 1.49.2 | 範囲の端での `ansariTest` の推定値 | (正規近似、1.49.2): 統計量が比の範囲の内側で平均を横切るなら、その点が推定値です。R は、統計量が同じく平均になる範囲の端を返すことがあります (1.03 付近で横切るデータで 13)。 |  |
| D1710 | 1.50.0 | ばらつきに比べて 0 から遠いデータの検定 | (`oneway.test`、`t.test`、`pairwise.t.test`、BSDA の `z.test`、effectsize の `cohens_d`、TOSTER の `t_TOST`、`manova`、`prcomp`、`princomp`): R は平均を倍精度に丸めてから引きます。値が 2^30、ばらつきが約 1 のデータでは、t と F が最大 3e-6 ずれました (2^20 では 2e-8)。比べた相手は、同じデータからそのオフセットを誤差なしで引いたときの R 自身の値です。`onewayTest`、`tTest`、`pairwiseTTest`、`zTest`、`cohensD`、`tTOST`、`manova`、`prcomp`、`princomp` は、データの 1 つの値を引いてから平均を取ります。最初の 3 つと `manova` は R のその値と 2e-14 まで一致し、どれもオフセットを引く前と後で同じ結果になります (差の対応のある検定と `var.test` には影響しません)。 | 効果量・検出力・標本サイズ, 線形代数, 多重比較, 多変量解析; R: BSDA, TOSTER, effectsize |
| D1724 | 1.52.1 | すべてのスコアが等しい Mood の検定 | (`moodTest`): 値が 1、2、2、2、1、1 のとき、平均順位からの距離の二乗はすべて同じで、統計量は 0 / 0 です。rStats.js は NaN とします。R の `mood.test` は、2 つの 0 の丸めのために Z = -Inf、p = 0 を返します。 | R: R 本体 |
| D1725 | 1.52.1 | 差の和がちょうど 1/2 のときの連続修正 | (`mantelhaenTest`): 修正した統計量は 0 です。R の `mantelhaen.test` は丸めた和で判断するので、1、2、9、24、6、11、8、17 の 2 x 2 x 2 の表では 0.0871、列を入れ替えただけの同じ表では 0 になります。 | R: R 本体 |
| D1729 | 1.52.1 | 0 から遠い値での `smoothRoc` のガンマ分布の曲線 | pROC の `smooth(method = "fitdistr")` が使う MASS の `fitdistr` は、最大に着く前に止まります。ある群では形状が 97066 (対数尤度 -77.4242) ですが、尤度方程式の解は 104469 (-77.4057) です。rStats.js は最大の点を使います。 | 平滑化; R: MASS, R 本体, pROC |

<a id="r-inaccurate-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0120 |  | `TukeyHSD` | **R:** R の `ptukey`・`qtukey` (D0005)。df = 5 で p 値が 3e-6 ずれる (2 群なら t 分布から決まる)<br>**rStats.js:** 高精度の値と一致 | R: R 本体 |
| D0127 |  | Dunnett 型の p 値 (multcomp の Dunnett、PMCMRplus の `dunnettTest` と single-step の `kwManyOneDunnTest`・`manyOneUTest`) | **R:** mvtnorm の乱数を使う積分で、絶対 1e-3 程度。実行ごとに変わる (種で固定)<br>**rStats.js:** 1 次元積分で厳密に。両側の `dunnettTest` は P(max \|T\| ≥ \|t\|) (PMCMRplus は min(1, 2 P(max T ≥ \|t\|))) | R: PMCMRplus, multcomp, mvtnorm |
| D0128 |  | 多重比較 (Steel-Dwass、Games-Howell、Tukey) のステューデント化範囲の p 値 | **R:** R の `ptukey` は 8 桁程度 (テストで最大 3.4e-8 ずれる)<br>**rStats.js:** 完全な精度 | R: R 本体 |
| D0885 | 1.28.0 | 同時確率は厳密 | 多対一の single-step の p 値 (`kwManyOneConoverTest`・`frdManyOneNemenyiTest`) は多変量 t・正規の確率を厳密に計算します。R は乱数で積分します (pmvt と、abseps 1e−3 の pmvnorm。最大 1e−4 ずれ、乱数の種で変わる。3 群では厳密)。スチューデント化範囲の p 値は rStats.js の ptukey を使います (R のものは約 8 桁、1e−12 程度より小さいと 0)。 | R: Exact |

<a id="r-inaccurate-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0125 |  | 非心分布を使う検出力の計算 (`power.t.test`、`power.anova.test`、`pwr.*`) | **R:** R の非心 t は 1e-12 程度、非心 F は 1e-9 程度の精度 (自由度 4e5 を超える t は近似式) なので、検出力とそこから解いた標本サイズが最大 3e-8 ずれる<br>**rStats.js:** 正確な非心分布。解く量は R と同じ `uniroot` の呼び出し (同じ区間と許容) なので、R の許容の精度のまま。R の根での検出力が指定した値から外れるときだけは正確に求める (D1631) | R: pwr |
| D0126 |  | effectsize の信頼区間 (`cohens_d`、`hedges_g`、`eta_squared` など) | **R:** 非心度を Nelder-Mead (`optim`) で探すので、限界が 1e-9 程度、最大で相対 3e-3 ずれる (偏 η² の上限が 0.25111 でなく 0.25181)<br>**rStats.js:** 厳密な限界 | R: effectsize |
| D0132 |  | TOSTER の標準化平均差の非心 t による限界 (`smd_ci = "nct"`) | **R:** 最適化 (`optimize`、`nlm`) で求めるので相対 1e-9 程度ずれる (テストでは最大 7e-9)<br>**rStats.js:** `cohensD` と同じく非心 t 分布の根。非心度が 37.62 を超えると R の `pt` 自体が正規近似 (Abramowitz and Stegun 26.7.10) を使うので、R の `pt` の根はそこでずれる (非心度 50 で 1%: 8 個の値の 1 標本で g が 11.2 のとき上限 15.96 に対して 15.80) | R: TOSTER |
| D1073 | 1.35.0 | `ph2single` | (clinfun の ph2single、1.35.0): 第 1 種の過誤は二項分布の上側確率です (clinfun の 1 − pbinom は 1e-4 より下で桁を落とします)。clinfun が返らない、デザインのない入力 (pu ≥ pa、ep1 = 0) はエラーです。 | R: clinfun |
| D1074 | 1.35.0 | clinfun の gsdesign.normal・.binomial・.survival | (`gsdesignNormal`・`gsdesignBinomial`・`gsdesignSurvival`、1.35.0): 根は uniroot の既定の許容 (約 1e-4) で、3 回以上の解析では交差確率を mvtnorm のランダム化された pmvnorm (許容 1e-5) で求めます。2 回の解析の境界は約 1e-6 ずれ (clinfun の定数での第 1 種の過誤は 0.0499997)、標本サイズは 2e-5 〜 4e-4 ずれ、3 回以上では実行ごとに 4 桁目が変わります。rStats.js は交差確率を再帰的な数値積分 (約 1e-10) で、根を 1e-13 まで求めます。 | R: clinfun, mvtnorm |
| D1075 | 1.35.0 | power.stratify | (`powerStratify`、1.35.0): powerSurvEpi は (ssize.stratify(power) − n)² を optim で最小化して検出力を求めますが、切り上げた標本サイズが n になる所で目的関数は平らです。そのため台地の 1 点を返し (n = 146 で式の 0.901213 に対して 0.900399)、台地が開始点から遠いと探索範囲の端 0.001 か 0.999 で止まります (fixture の n = 50 と 5000)。rStats.js の powerStratify は式を厳密に解きます。 | R: powerSurvEpi |
| D1077 | 1.35.0 | `epiSssimpleestc` | (epiR の epi.sssimpleestc、1.35.0): N があるとき epiR は Levy と Lemeshow の z² N σ² / (z² σ² + (N − 1) ε²) を使い (ヘルプの n / (1 + n / N) ではない)、rStats.js も同じです。N がないとき epiR は同じ式に N = 10^7 を入れ (z² σ² / ε² = 34.5731294 に対して 34.5730133)、rStats.js は無限母集団の式を使います (相対 3e-6。fixture では丸めた値は同じ)。 | R: epiR |
| D1306 | 1.35.1 | 共通のオフセットが大きいデータでの Cohen の d | (`cohensD` とそのほかの標準化された差, 1.35.1): 1e8 に 1e-5 の値を加えたデータでは、R の d は相対で最大 1.5e-5 ずれます。rStats.js のものは厳密な d です。 | R: R 本体 |
| D1453 | 1.44.0 | WebPower の求めた値 | (`wpRmanova`、`wpCorrelation`、1.44.0): `wp.rmanova` と `wp.correlation` は、省いた n・効果・相関・水準を R の根の探索の既定の許容誤差 (絶対で約 1.22e-4) で求めるので、求めた相関 0.3838 は根から 2e-5、求めた水準 1e-4 は 20 % ずれます。rStats.js は最後の桁まで求めます (その根での検出力は目標と 1e-12 で等しい)。試験は WebPower の求めた値と、相対 1e-4 または絶対 1.3e-4 で比べます。experiments/ssize144-webpower-check.txt。 R の探索の範囲: `wp.rmanova` は、解いた n が探索区間より下にある所 (ng = 1 で n = 1.25、ng = 3 で 3.56 と 6.38) と、n = 1e7 で f を解くとき区間の端の検出力が NA になる所で止まります。rStats.js は区間を広げながら n > ng と f > 0 の範囲を探します (段階 3、experiments/fuzz1351-ssize-wp.R)。 | R: WebPower |
| D1631 | 1.49.2 | 検出力の関数で逆算した量 | (`powerTTest`・`powerPropTest`・`powerAnovaTest` と `pwr*` の関数、1.49.2): R の関数は絶対値で約 1.2e-4 の許容で止まるので、1e-6 の有意水準が 1.1e-4 になり、小さな単位の分散や差では、検出力が指定した値から大きく外れることがあります。rStats.js は、R の根での検出力が指定した値から 0.5 % 以内 (min(検出力, 1 − 検出力) に対して) なら R の根を返し、そうでなければ正確な根まで進みます。`tol` を与えたときは、その値をそのまま使います。 | R: pwr |

<a id="r-inaccurate-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0083 |  | mcr の `mcreg(method.reg = "Deming")`: 誤差比が小さいときの傾き、解析的な標準誤差、2^±500 程度のデータ。約 1e154 を超える範囲にわたるデータでの `method.reg = "WDeming"` | **R:** (λq - u + sqrt((u - λq)² + 4λp²))/(2λp) は λq < u で桁が落ちる。`error.ratio = 1e-300` で傾き 0 (真の値 0.96786)、1e-12 で相対誤差 7e-4、1e300 で Inf。1 - p²/(uq) とジャックナイフの擬似値で最大 7e-14 を失う。和がオーバーフローする (2^520 で NaN) か、検査 sd(x) > 0 がアンダーフローする (2^-540 でエラー)。重み付き Deming の重み 1/m² がオーバーフローする<br>**rStats.js:** `mcreg`: λq < u では同じ根を 2p/(R - (λq - u)) で求める (λ > 1 では方程式を λ で割る)。(uq - p²)/(uq) を倍精度 2 倍長で、ジャックナイフの標準誤差を 1 点除外の推定値の sd の (n - 1) 倍で計算する。x と y をそれぞれ 2 の冪で正規化し (誤差比も合わせて変換)、単位が大きく異なるデータでも平方和を保つ。重み付き Deming は dx/m と dy/m から和を作り、重みを最大のもので割る (出力の 1/m² は範囲を超える所で Infinity) | R: mcr |
| D0084 |  | 被験者と評価者の効果が交互作用よりずっと大きいときの irr の `icc` (two-way) | **R:** 残差の平均平方を全体・被験者・評価者の平方和の引き算で求め、桁が落ちる。効果 1e8、交互作用 ±1 で ICC 1、F Inf、区間 NaN (真の MSE は 3/2)<br>**rStats.js:** その引き算の結果が全体の平方和の 2^-20 未満 (0 以下を含む) のときだけ、残差 x - 行平均 - 列平均 + 総平均 の平方和を倍精度 2 倍長で計算する。ICC 0.9999999999999999、F 2e16。それ以外は以前と同じビット (#392) | R: irr |
| D0129 |  | irr の κ の p 値 | **R:** 2 (1 − Φ(\|z\|)) で作るので、小さい値が桁落ちする (1.7e-16 でなく 2.2e-16)<br>**rStats.js:** 2 Φ(−\|z\|) | R: irr |
| D0130 |  | psych の `ICC` の `lmer = TRUE` (既定) | **R:** 平均平方を lme4 の REML の当てはめから作るが、最適化が早く止まる: どの値も相対 1e-5 から 1e-4 ずれる<br>**rStats.js:** 釣り合った二元配置モデルの REML 推定値を閉じた形で求める (ANOVA の平均平方。分散成分が負になる所では残差の平均平方をその平均平方と併合する: Robertson、Wright、Dykstra の平均平方の単調回帰) | R: lme4, psych |
| D0131 |  | 2^±520 倍したデータ、大きな定数 (1e6) を足したデータ、残差の平均平方が 0 のデータでの psych の `ICC` (`lmer = FALSE`) | **R:** `aov` の平方和: NaN、相対 3e-10 のずれ、F が約 1e31<br>**rStats.js:** 評価から第 1 行、第 1 列、またはその両方を引いた正確な差 (行や列ごとの定数のずれで平方和は変わらない) をそれぞれ 2 の冪で正規化し、平方和を倍精度 2 倍長で計算する。評価者や対象者のずれが評価のばらつきよりはるかに大きくても (1e100) 平方和は崩れない。評価者間の差が定数の評価 (残差がちょうど 0) では F は Infinity、p は 0 | 線形モデルと分散分析; R: psych |
| D1071 | 1.35.0 | 欠測した評定のある psych の ICC | (lmer = TRUE。`ICC`、1.35.0): lme4 の REML の当てはめは早く止まり、最適値から相対で最大 1e-3 ずれます (Shrout-Fleiss のデータに 4 つの欠測: 評定者の分散 5.12158 に対して 5.11697)。rStats.js は同じ REML 基準を約 1e-9 まで最大化します。その基準は、fixture のどの件でも、厳しい許容で当て直した lme4 のものより大きくありません。 | R: lme4, psych |
| D1363 | 1.35.1 | 1e8 のオフセットでの方法比較 | (`mcreg`, 1.35.1): mcr の平均まわりの平方和は桁を失います (切片が相対で 1e-6 から 1e-1 ずれる)。rStats.js はまず基準値を引きます。 | R: mcr |
| D1716 | 1.52.0 | 因子分析の尤度に山が複数ある場合 | (`factanal`、1.52.0): R は既定で 1 つの開始点から探し、その近くの山で止まります。`control.start` の指定がなければ、rStats.js は独自性の 1 つを下限に置いた開始点からも探し (最も高い山の多くはそこにあります)、最も高いものを返します。乱数のデータ 2,514 件で、既定の開始点だけでは 66 件が低い山で止まり、今は 1 件です。R の`control = list(nstart = 15)` は、そうしたデータ 200 件のうち 98 件で最良に着きました。既定の開始点からの探索が途中で終わると、R は "unable to optimize from this starting value" で止まりますが、rStats.js はほかの開始点から続けます (1.52.1)。尤度がほぼ平らな所では、R の探索は既定の許容差だと最大の手前で終わります (`control = list(opt = list(factr = 1000))` とすると rStats.js の値に着きます。1.52.1)。 | R: R 本体 |
| D1719 | 1.52.0 | minres の当てはめに谷が複数ある場合 | (`omega`、1.52.0): psych は 1 つの開始点から探すので、`factanal` (D1716) と同じく、残差平方和が最小ではない谷で止まることがあります。rStats.js は独自性を 1 つずつ下限に置いた点からも始め、残差平方和が最も小さいものを返します。乱数のデータ 6,173 件のうち 45 件で、開始点 1 つでは最小より 0.001 を超えて大きい所に止まりました。1.52.1 からは、3 因子の上の一般因子の当てはめも同じで、許容差は相関の大きさに対する比です。psych の許容差は絶対値なので、因子間の相関がほとんどないと、探索が早く止まります。 | R: psych |

<a id="r-inaccurate-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0119 |  | 平均が大きくばらつきの小さいデータや、値がすべて等しいデータの一元配置 `aov`。完全に当てはまる当てはめの `summary(aov(...))` (`Error()` があれば各層) と `anova(lm(...))` | **R:** R は QR 分解で当てはめるので、平方和が 6e-8 ずれる (1e6 + 1e-3 のノイズ)。値がすべて等しいと丸めの残りから F = 1 や 0.6、群ごとに一定なら 5.9e30 や 3.4e64 (y = 1, 1, 2, 2 の `aov(y ~ g)`)<br>**rStats.js:** 平方和の誤差は数 ulp (応答を [1, 2) に正規化した当てはめの QR)。残差平方和が応答の平方和 (重み付き、中心化しない) の 1e-24 倍未満なら、`Anova` と同じく丸めの水準として 0 とし、その水準の項の平方和も 0 とする: F = Inf と p = 0、値がすべて等しいときは NaN (`aovSummary` (`Error()` のある当てはめでは各層) と `anova` の逐次の表) | 回帰; R: stats4 |
| D0121 |  | ほぼ共線な列の `lm` (1e6 + ノイズと切片) | **R:** 係数が 60 桁の値から 1.7e-9 ずれる<br>**rStats.js:** 3.6e-11 (どちらも eps と条件数の積の範囲) |  |
| D0122 |  | 平均の大きいデータ (1e6 + ノイズ) の formula の `lm` と `anova` | **R:** 係数が厳密な有理数の値から最大 1.5e-11、R² が 2.8e-12 ずれる。0 に近い平方和は相対 1.6e-10 ずれる<br>**rStats.js:** double-double で当てはめる。厳密な値との差は 7e-15 以内 |  |
| D0124 |  | `contr.poly(k)` (rStats.js では lmer の `contrasts: "contr.poly"`) | **R:** 得点のべき乗の QR で作る。要素が k <= 15 で最大 3e-13、k = 16 で 1.3e-12、k = 20 で 6e-11 ずれ、k = 23 からは高次の列がまったく別のベクトル (誤差 0.9。k = 24 では QR の数値的なランクが 22)<br>**rStats.js:** すべての k で、3 項漸化式と全体の再直交化で作る直交多項式。厳密な値との差は 6e-16 以内 (k = 2〜26)。そのため水準が少なくても最終桁は R と違う | R: R 本体 |
| D1261 | 1.35.1 | ANOVA の補助関数、自己開始モデル、rlm での 1e300、1e308、1e-300 付近の応答と入力 | (`seContrast`、`modelTables`、`SSlogis` とそのほかの自己開始モデル、`rlm`; 1.35.1): R の QR、平方和、積はオーバーフローまたはアンダーフローし ("NA/NaN/Inf in foreign function call"、NaN、Inf。勾配で Vm·input / (K + input) が Inf、0·Inf が NaN)、MASS の rlm は精度を失うか停止します。rStats.js の結果は、データを 2 のべきでスケーリングして元に戻したものの結果か、自己開始モデルの極限 (Vm, 0) です (D0684 と同じ)。 1e±300 付近の少ない行にケースの重みを与えると、MASS の rlm は最初の反復の後で止まります(残差についての停止の判定がアンダーフロー・オーバーフローする。同じデータを 2^k 倍すると反復が続き、rStats.js の当てはめになる。1.47.0、experiments/w147/w3/42-rlm-scaled.R)。rStats.js は停止の判定と重みつき最小二乗を 2 のべきで割った列で計算します(1e300 付近の列にケースの重み 1e8 があると止まらず、"'x' is singular" になっていた)。 | 回帰; R: MASS |
| D1694 | 1.49.2 | ちょうど直線に乗るデータの中の外れた 1 点 | (`lmRstudent`・`lmInfluence`・`lmDffits`・`lmCovratio` と glm のもの、1.49.2): その点を除くと sigma は 0 なので、スチューデント化残差は Infinity です。R は NaN か丸めの数 (1.7e8) を返します。 | R: R 本体 |
| D1700 | 1.49.2 | 推定できない予測の警告 | (ランク落ちの当てはめの `predict`・`glmPredict`、1.49.2): 共変量の単位によりません。R の検査は共変量を切片と混ぜて比べるので、共変量が 1e-9 付近だと、同じ予測でも警告が出ません。 | 一般化線形モデル; R: R 本体; R の誤り: 誤りではない; 報告: R098 |
| D1701 | 1.49.2 | 共変量が 0 から遠い `lmer` の当てはめの、lmerTest の `summary` と `anova`。例: x2 が 1000028.1〜1000505 の <code>y ~ x1 + x2 + x2:x1 + (1 &#124; id)</code> (42 行) | **R:** x2 の Satterthwaite の自由度が 7.58、x1:x2 の type III の F が 1.866。x2 から 1000000 を引いた同じデータでは 32.54 と 0.952 になる。どちらも本来 x2 の原点によらない (R 4.6.2)。単純な <code>y ~ x + (1 &#124; g)</code> ではほとんど変わらない (1e6 + x で自由度 22 が 21.99976)<br>**rStats.js:** どちらの原点でも同じ自由度・F・p (32.54 と 0.952) | 混合モデル; R: lmerTest |
| D1749 | 1.52.1 | x が 1e-7 前後の <code>y ~ x * g + (1 &#124; id)</code> での、lmerTest の type I の検定 (`anova(type = 1)`) | **R:** x の F は 2.098。x を標準偏差で割ると 6.470 になる (F は本来、単位によらない)<br>**rStats.js:** どちらの単位でも 6.470 | R: lmerTest; 報告: R143 |

<a id="r-inaccurate-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0088 |  | logit リンクで \|eta\| が 30 を超える `glm` | **R:** C コードが逆リンクと微分を eps の値でクリップする (30 で 1 − 9.4e-14、すぐ先で 1 − 2.2e-16 に跳ぶ)。x = 1、2 で度数 (1e15, 1)、(1, 2) の binomial は deviance 2139 で止まり、収束しない (解は eta = log 1e15)<br>**rStats.js:** 30 の先も厳密な値。1 未満の最大の double と最小の double で止める。deviance 0.013 (1 − y = 1/(1e15 + 1) の表現で決まる)。30 以内は R と同じ |  |
| D0090 |  | 端の値での probit・cauchit・cloglog・power リンクの `glm` | **R:** `make.link` が eta (または mu) を eps の値で、微分を eps でクリップする。Phi(−10) = 7.6e-24、1 − exp(−e^-40) = 4.2e-18、平均 1e-16 (power 0.5) が 2.2e-16 に、−1e9 での cauchit の微分 3.2e-19 も 2.2e-16 になる<br>**rStats.js:** 厳密な値。最小の double と 1 未満の最大の double で (0, 1) に収める。R の範囲内は R と同じ | R: R 本体 |
| D0097 |  | 平均が極小か、重みが double の最大の半分を超えるときの、平均に近いところの poisson の deviance の寄与 (quasipoisson と分散 `mu` の quasi も。y が 1e-300 の 1 ulp 上の `poisson()$dev.resids(y, 1e-300, 1e308)`、`(5.1, 5, 1e308)`) | **R:** 1.1e-8 (直接の式が桁落ち) と Inf (この修正の前の rStats.js は NaN と Inf)<br>**rStats.js:** 2.748e-24、1.987e305: 2 w bd0(y, mu) が double の範囲を出るか bd0 がサブノーマルのときだけ、y と mu を 2 の冪の単位にした bd0 で作り、重みの指数を外に出す。それ以外は以前と同じ |  |
| D0098 |  | `summary.glm`、`predict.glm` に正規化数の範囲より小さい dispersion を与えたとき (x = 0:3 で `summary(glm(y ~ x), dispersion = 2^-1074)`) | **R:** 標準誤差 2^-537 と 0 (丸めたサブノーマルの積 0.7 × 2^-1074、0.2 × 2^-1074 の平方根。`predict(se.fit = TRUE)` は 0)<br>**rStats.js:** sqrt(0.7) 2^-537 と sqrt(0.2) 2^-537: 当てはめの単位での値 (rStats.js は gaussian の応答を 2 の冪で割って当てはめる) が範囲外のときだけ dispersion を m 4^s (m は [1, 4)) で持ち、2 の冪を結果に掛ける。1e308 の応答 (R は当てはめられない) で dispersion 1 を与えた場合もこれで保たれる | 回帰; R: stats4 |
| D0099 |  | y = mu の近くの binomial・poisson・Gamma の deviance の寄与 (quasibinomial・quasipoisson と分散 `mu(1-mu)`・`mu`・`mu^2` の quasi も): `binomial()$dev.resids(0.5, 0.5 + 2^-52, 1)`、`poisson()$dev.resids(1, 1 + 2^-52, 1)`、`Gamma()$dev.resids(1, 1 + 2^-52, 1)`、(1000, 1001)、(0.3, 0.3003) | **R:** 1 次の項が打ち消し合い、t = (y - mu)/mu として相対約 2 eps / abs(t) ずれる: -9.86e-32、0、9.86e-32 (真値 1.97e-31、4.93e-32、4.93e-32)。t = 1e-3 で 6.8e-11・9.0e-11 のずれ<br>**rStats.js:** abs(y - mu) < 0.1 mu (binomial は 0.1 min(mu, 1 - mu)) のときだけ 2 bd0(y, mu)、2 (bd0(y, mu) + bd0(1 - y, 1 - mu))、-2 log1pmx(t) で計算する (R の dpois_raw・dbinom_raw が bd0 に切り替える条件と同じ形)。真値との差は数 ulp。10% の外は R の式・ビットのまま。完全な当てはまりに近い当てはめの deviance と deviance 残差は末尾の桁が変わり (glm の fixture では 69 件の 512 値、ほとんど相対 1e-15〜1e-10)、完全な当てはまりの丸めの残りが負にならない | R: R 本体 |
| D0100 |  | 平均が小さいときの y = 0 の binomial の deviance の寄与 (quasibinomial と分散 `mu(1-mu)` の quasi も): `binomial()$dev.resids(0, 1e-20, 1)` | **R:** 1 − mu を丸めてから -2 log(1 − mu): mu が 1.1e-16 未満で 0 (真値 2e-20)、それより上でも相対約 eps/(2 mu) ずれる<br>**rStats.js:** mu < 0.1 のときだけ -2 log1p(−mu): 2e-20。mu ≥ 0.1 は R の式・ビットのまま。glm の fixture では 31 件の deviance 残差が変わり (ほとんど末尾の桁)、分離した 2 件の当てはめの deviance (約 2e-10) は相対 6e-7 変わる | R: R 本体 |
| D0103 |  | log リンクで eta < −36 の `glm` | **R:** `pmax(exp(eta), eps)`。平均 e^-100 が 2.2e-16 になる<br>**rStats.js:** 最小の double まで exp(eta) |  |
| D0104 |  | 分離したデータの `glm` (x = 1..6 で y = 0, 0, 0, 1, 1, 1 の binomial、度数 0 を含む飽和 Poisson) | **R:** 収束と報告し、係数 (−165, 47) は反復が止まった位置にすぎない。警告はせいぜい "fitted probabilities numerically 0 or 1 occurred"<br>**rStats.js:** `converged` は同じ。警告 "the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)" を付ける (最後のステップで eta が 0.1 より大きく動いた)。厳密な logit リンクでは係数はさらに先まで進む |  |
| D1012 | 1.34.1 | 逸脱度の単位が非常に小さい `glm` (gaussian・quasi・poisson で応答が 1e-8 付近、inverse.gaussian で 1e8 以上。log リンクの `y ~ g` で y が約 5e-8) | **R:** 規則 \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon が、逸脱度が約 1e-15 のため 1 回目の反復の後で成り立つ。iter 1 で `converged`、傾き 0.435 (最尤は 0.281。応答を 2^27 倍した R 自身の当てはめがそれを与える)<br>**rStats.js:** 最尤の当てはめ (1.34.1)。規則の 0.1 を、逸脱度の単位 (分散 mu^p の応答の 2 − p 乗と事前の重み) が 2^-20 未満のときはその単位で取る (応答と重みを 2 のべきで割った当てはめと同じ規則)。反復は増える (`maxit = 3` では R が 1 回で止まる所で収束しないまま終わることがある)。2^-100 (poisson で応答が約 1e-30) では、初期値 y + 0.1 からの反復は log リンクを 1 歩に約 1 しか動かさないため `maxit` 25 で終わる。rStats.js は切片 -27.30 で "glm.fit: algorithm did not converge" と警告し、R は 22 回目で `converged` を返す (-24.30。最尤は約 -68.8。experiments/scalesilent-probe4-alias-glm) | R: R 本体 |
| D1411 | 1.42.0 | 遠くの theta と、大きな theta での R の桁 | (`glmNb`・`glmNbAnova`・`negativeBinomial`、1.42.0): 尤度が Poisson 極限へ増えるとき、R の glm.nb は theta 1e7〜1e17 で止まり ("NaNs produced")、そこでは逸脱度と twologlik が桁を失います (theta 1e12 でのlgamma(theta + y) − lgamma(theta) と log((y + theta)/(mu + theta)): 2 × 対数尤度で 0.3。1e15〜1e17 では −512・0・24・3648)。theta = 1e100 の family の aic は 2 × 階数 (対数尤度 0)、theta = 1e-12 では逸脱度が 1e-4 ずれ、計数 1e7 付近で twologlik が 1.6e-6ずれます。既定の eps (更新幅 1.2e-4 未満) では theta は根から約 1e-7 離れ、SE.theta は一歩前の値です (2e-5)。rStats.js は密度と逸脱度を桁を保つ形で計算し、theta を根まで求めます。 | R: MASS |
| D1419 | 1.42.0 | 応答から 1e-8 以内に当てはまった重み 1e8 の行の R の逸脱度 | (`glm`・`negativeBinomial`、1.42.0、1.42.1 で書き直し): 悪条件の当てはめ(定数の応答 5 行、重み 1e8、1e-300 付近の x、offset。fuzz1351-regression-glmnb の case 545) で、R の逸脱度は 8.4667e-5 で、rStats.js の 8.46954e-5 より相対 3e-4 低くなります。これは R の丸めで、よりよい当てはめではありません。重み 1e8 の行は平均が応答から1e-8 以内にあり、教科書の式 2 w (y log(y/mu) - (y + theta) log((y + theta)/(mu + theta))) を倍精度で計算すると、その行は-2.8e-8 (0 未満) になり、R の逸脱度が最後の桁まで再現されます。R 自身の当てはめ値で rStats.js の寄与を足すと 8.46955e-5 で、rStats.js の当てはめより上です (experiments/glm1421-log.md)。1.42.0 では「glm の半減が最小の手前で収束と報告する」として記録しました。係数は 2e-4 以内で一致します。 | R: R 本体 |
| D1670 | 1.49.2 | 日付とその年・月・日を並べた `glm()` (厳密に従属する列) | **R:** 乱数のデータ 100 組のうち 32 組で列が残る (ランク 5、係数 1e13)。`qr` が 1 段ずつ更新するノルムが許容に届かないため<br>**rStats.js:** 従属する列を落とす (係数は NaN) (1.49.2) | 線形代数; R の誤り: 誤りではない; 報告: R086 |
| D1737 | 1.52.1 | 小さい `epsilon`、すべて 0 の群、ほかの列で決まる列がそろったポアソンの `glm` | `y ~ x1 * g` で、ある群が 1 行だけ、別の群がすべて 0 のとき、最小の逸脱度は残る 1 群だけで決まる 15.1997 です。`epsilon = 1e-10` の R は係数を 1 つ多く数え (階数が 5 ではなく 6)、モデルでは届かない 14.9959 を返します (収束しなかったという警告つき)。1e-8 では 15.1997 で、rStats.js はどちらでもこの値です。 |  |

<a id="r-inaccurate-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0786 | 1.18.0 | `qvcalc` | `qvcalc` は分散の対数の最小二乗を収束まで解きます。R の最適化は 1e-8 ほど手前で止まります。 | R: qvcalc |
| D0954 | 1.34.0 | 下の裾の奥での `SSlogis` の勾配 | `xmid`・`scal` についての微分は真の小さな値です (試験のケースで入力 -1000 のとき -2.7e-290)。R は 0 を返します ((1 + exp(t))² が t > 354 で溢れるため)。 | R: R 本体 |
| D0985 | 1.34.0 | `polr` の最大点 | R の polr は切断点で最大点から 3e-4 離れて止まることがあります (optim の相対許容誤差)。そこでは R の clm は rStats.js と一致します。 | R: MASS, ordinal |
| D1037 | 1.34.1 | `nls` (相対オフセットの収束判定の既定 `tol = 1e-05`) | **R:** 最小二乗解の手前で止まる: 推定値が相対で最大 1e-5 ずれ、残差平方和がわずかに大きい (Puromycin、SSlogis と SSfpl の DNase、Orange、Loblolly、SSfol の Theoph、SSbiexp の Indometh、SSlogis の ChickWeight、cars)。`nls.control(tol = 1e-8)` では推定値が rStats.js の値と 1e-8 で一致<br>**rStats.js:** 最小二乗解 (残差平方和は同じか小さい) | R: R 本体 |
| D1268 | 1.35.1 | 共変量が 1e±300 付近または 1e8 + x の geeglm | (`geeglm` とその anova と QIC; 1.35.1): geepack の反復は 1e±300 付近の列を失い (共分散が NaN、Inf、ゼロで、推定値が大きくずれる)、1e8 + x ではランクの検査がモデル行列を拒否する ("Model matrix is rank deficient; geeglm can not proceed")、Wald 検定の solve が失敗する ("system is computationally singular")、またはサンドイッチ分散が桁を失います (x − 1e8 を geepack 自身で当てはめた標準誤差 0.0050367 に対して 0.0050007)。0 から離れた共変量の積では、もっと早く桁を失います (x1 が 2000 付近、x2 が 1000 付近の x1 * x2 で 0.7% のずれ)。rStats.js は 2 のべきでスケーリングした列を直交した座標で当てはめ (1.52.1 から)、同変です (D0654 と同じ)。 | R: geepack, sandwich |
| D1273 | 1.35.1 | 極端な尺度の列での glmnet | (`glmnet`、`cvGlmnet`; 1.35.1): R は 1e154 付近以上の列 (平方和がオーバーフローする) や、偏差が 1e-60 未満の列 (すべての lambda で係数が 0 または 9.9e35) を当てはめず、平均が標準偏差の百万倍以上の列の標準化では桁を失う (列の 84.51 に対して分散がちょうど 84) ので、lambda とそれ以降のすべてが異なります。rStats.js は列をその大きさで当てはめ、標準化した当てはめは列の単位に依存しません。 | R: glmnet |
| D1275 | 1.35.1 | glmnet の帰無の当てはめ | (`glmnet`、`cvGlmnet`; 1.35.1): すべての係数が 0 のとき、当てはめは帰無モデルで、rStats.js では逸脱度比は 0 ですが、R では切片の 2 つの当てはめの差 (2e-8、3e-10) になります。cv.glmnet の ridge パスの最初の lambda での nzero は、R の 1e-36 付近の係数を数えますが、rStats.js は 0 です。 | R: glmnet |
| D1283 | 1.35.1 | 0 から遠い応答での勾配なしの式の nls の共分散 | (`nls`、`nlsVcov`; 1.35.1): R は前進差分で数値微分し、1e8 + y では桁を失うので、その共分散はずれます (var(b) は 4.73e-4 のところ 2.9e-4。中心差分では 4.75e-4)。rStats.js は式を解析的に微分します。 |  |
| D1285 | 1.35.1 | 途中で止まる polr の当てはめとそのヘッセ行列 | (`polr`、`polrSummary`、`polrConfint`; 1.35.1; D0985 と同じ): R の BFGS は maxit が 1 未満では 1 歩も進まず、reltol が 1e-4 では早く止まり、1e8 付近の共変量や他の 1e8 倍の重みでは相対基準で止まります。その有限差分のヘッセ行列は 3 階微分が大きいところでさらにずれ (標準誤差が 0.2 % 異なる)、重みが 1e8 では重い行の丸めの 1e8 倍だけ逸脱度がずれます。rStats.js は Newton 法の歩みで仕上げ、厳密なヘッセ行列を使います (逸脱度は大きくても相対で 1e-8 だけ大きい)。 |  |
| D1289 | 1.35.1 | R の歩みが少なすぎる場合の clm のプロファイル区間 | (method が profile の `clmConfint`, 1.35.1): R は "profile may be unreliable for x1 because only 5 steps were taken down" と警告し、その限界はそれらの歩みを通るスプラインのものです。rStats.js は厳密な限界を解きます。 |  |
| D1300 | 1.35.1 | survreg の 1 行の対数尤度の下限 | (`survreg`、`tobit`; 1.35.1): 確率がアンダーフローする行の対数尤度を R は −200 とします (開始値の尺度を小さくする 1e8 の重み、外れ値、極端な単位の x)。そのため R の反復はモデルのものではない尤度を登って別の場所で止まります (報告される対数尤度は、R 自身の推定値での真の値ではありません)。rStats.js は真の尤度を保ちます。 | 生存時間解析 |
| D1552 | 1.47.0 | 単位で変わる順位の区間 | (`se: "rank"` の `rqSummary`; 1.47.0): 応答が大きな共通の値と小さな差からなるとき、quantreg の順位の検定の反転による区間はデータの単位で変わります。y ~ x1 + g の 5 行 (残差の自由度 1)、y が 95.367 付近で差が 1e-6、x1 が 1e-5 付近のデータで、水準 0.5 の x1 の区間は推定値だけ (0.2585) ですが、同じデータを 95.367431640625 ずらし x1 を 2^17 倍する (どちらも厳密) と [0.2585, 0.4709] になります。rStats.js の区間はどちらの尺度でも [0.2585, 0.4709] です。残差の自由度が 1の設計したデータでは、両者はどの水準でも一致します。experiments/w147/w3/43-rq-rank-onedf.R。 | R: quantreg |
| D1717 | 1.52.0 | 自己開始モデルの残差平方和に谷が複数ある場合 | (`nls`、`getInitial`、1.52.0): R は 1 つの開始点から当てはめ、その近くの谷で止まるか、エラーになります。`start` の指定がなければ、rStats.js は曲線の形の格子の低い点からも始め、残差平方和が最も小さいものを返します。開始点 1 つでは足りない乱数のデータ 82 件で、R は 38 件で残差平方和が大きく、29 件でエラーでした。rStats.js の推定値から始めると、82 件とも R と一致します。右上がりの `SSweibull` では、`pwr` の符号が逆の解のほうが残差平方和が小さくても、最初の当てはめの符号を保ちます。逆の符号では`Asym` が x = 0 の値になるためです。 | R: pwr |
| D1721 | 1.52.1 | cauchit リンクの最も高い山 | (`clm`・`polr`・`clmm`・二項の `glm`、1.52.1): cauchit リンクの尤度には、当てはまらない行をどう見限るかに応じて、複数の山ができることがあります。R の `clm`・`polr`・`glm` は 1 つの開始点から探すため、共変量に遠く離れた観測値があると、低い山で終わることがあります (60 行のうち 1 行が x = 300 の例で、`clm` の対数尤度は -50.11 に対して -62.41。同じような別の例で、`glm` の逸脱度は 78.76 に対して 82.14)。rStats.js は、共変量の主成分ごとに、最も小さい側、大きい側、または中心から遠い側の半数の行を除いた当てはめからも探し (Peña・Yohai 1999 にならう)、`glm`・`clm`・`polr` で 100 行以下なら、行を復元抽出した 40 組への当てはめからも探して (Wood 2001)、最も高い山を採ります。`start` (または反復回数の上限) を指定したときは、R と同じく 1 回だけ探します。 | 一般化線形モデル, 混合モデル; R: R 本体 |
| D1726 | 1.52.1 | cauchit リンクの `clm` の対数尤度 | 1 行だけ遠く離れた 60 行のデータで、ordinal の `clm` は -50.1192 と報告しますが、その推定値で尤度を式どおり計算すると -50.1150 (rStats.js の値) です。別の山では、-62.4051 のところを -62.4055 と報告します。 | R: ordinal; 報告: R136 |
| D1741 | 1.52.1 | 小さな単位の共変量をもつ `multinom` | x が 1e-4 前後のとき、nnet の `multinom` は逸脱度 77.949 で止まり、傾きは -103 と 63、標準誤差は 3.7e-5 と 4.0e-5 です。x を 1e-4 で割ると 77.002 に着き、元の単位での傾きは -17563 と -2159、標準誤差は 24722 と 26880 です。rStats.js はどちらの単位でもこの値です。 | R: nnet; 報告: R137 |
| D1748 | 1.52.1 | 小さな単位の共変量をもつ `clm` | x が 1e-5 や 1e-9 前後の 6〜40 行ほどのデータで、ordinal は推定値を求めますが、"Hessian is numerically singular" と警告し、標準誤差と Wald 型の区間はすべて NaN になります。x を標準偏差で割ると、同じ尤度ですべて求まります。rStats.js は、どちらの単位でも値を返します。 | R: ordinal |
| D1750 | 1.52.1 | 小さな単位の共変量をもつ `polr` | x が 1e-4 前後でオフセットのある 56 行の例で、MASS の `polr` は逸脱度 125.066、係数 -12344 で止まります (収束の符号は 0 で、メッセージもありません)。x から平均を引いて標準偏差で割ると、逸脱度 124.239、係数 2274 に届きます。これは、元の単位のままの rStats.js の値と同じです。 | R: MASS |
| D1754 | 1.52.1 | 遠く離れた値のある共変量をもつ `polr` の標準誤差 | ほとんどが 100 未満の x の中に 4250 が 1 つある例で、MASS の `polr` の係数の標準誤差は 0.000946 です。x を 100 で割ると、同じ逸脱度で 0.00189 になります。式どおりに書いた尤度のヘッセ行列からも 0.00189 で、rStats.js はどちらの単位でもこの値です。 | R: MASS |
| D1757 | 1.52.1 | 重みの差がとても大きい AR(1) の `geeglm` | 29 行で重みが 0.02 から 127 の例では、geepack は収束せず (エラーコード 1)、推定値が `maxit` で変わります。傾きは 25・100・1000 回で -42.51・-42.70・-42.60 です。どれも、geepack が返す相関のもとでの推定方程式の解 (1000 回の例で -43.13) ではありません。rStats.js は傾き -42.94 に収束し、これは rStats.js の相関 0.2356 のもとでの解です。 | R: geepack |
| D1760 | 1.52.1 | 収束していないのに警告しない `corstr = "ar1"` の `geeglm` | 24 行のふつうのデータ (3 行ずつの 8 クラスター、重みは 1〜3、offset あり) で、geepack は既定の 25 回で止まり、標準誤差は 0.7448 です。収束していないことは `geese$error` の 1 でしか分かりません。相関は反復のたびに行き来します (0.273、0.024、0.249、...)。`maxit = 1000` なら 0.75938 に収束し、これは既定の設定で収束する rStats.js の値です。D1262 も見てください。 | R: geepack |

<a id="r-inaccurate-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1590 |  | 変量効果の sd の境界付近でのプロファイルの区間の端 | (`confintLmer`、`sig01`、1.48.0): lme4 は粗い格子のプロファイル点を通るスプラインで補間します。オフセット付きの 4 群の当てはめ (<code>y ~ x * A + (1 &#124; g)</code>、16 行) では、下端が 0.1387 になります。一方、プロファイルした ML 逸脱度の符号付き平方根が 0.11532 で -1.96 を横切ります (sigma を自由にし sig01 を固定したときの逸脱度を手計算すると、最小値 (0.1153) より 3.8415 上、0.1387 で 3.788 です。experiments/w148/b10a/11-sig01-ml.R)。rStats.js は根を求め、0.1153 になります。 | 回帰; R: R 本体, lme4; R の誤り: 誤りではない |
| D1404 | 1.26.0 | 最大点の手前で止まる coxme の疎な近似 | (`coxme`、1.40.2): 群が 50 以上 (各群が行の 2% 以下) のとき、R の内側の Newton 法は疎な近似の情報行列を使い、相対変化 1e-8 で止まります。これはペナルティ付き部分尤度の最大点の手前です。分散を固定すると、R の係数は最大点 (rStats.js の値、密な計算と同じ) から相対 1e-5 ずれ、`coxme.control(eps = 1e-14)` で当て直すとそこへ近づきます(0.580903789 から 0.580902990。rStats.js は 0.5809029864)。R を内側・外側とも厳しく当て直しても、rStats.js の IPL は同じか高く、IPL が分散についてとても平らなので、分散は相対 3e-4 ほど違うことがあります。D0866 の一致は、R がすぐ収束するデータ (ラットの腹) の場合です。 | R: coxme |
| D1000 | 1.34.0 | `lmer` | 変量効果でほぼ当てはまる応答 (群内の差が 0.001、θ ≈ 1826 に有限の最大点) の `lmer`: lme4 の最適化は θ = 1825.66787 で "unable to evaluate scaled gradient" と退化した Hessian の警告を出して止まります。rStats.js は (1.35.1 から。以前は最小化が失敗 ("did not converge")) 警告なしで 1825.66349 に収束し、その REML 基準は lme4 の値より 2e-11 小さくなります (experiments/w147/w1num/c5-near.mts)。 | R: lme4 |
| D1050 | 1.35.0 | glmer の当てはめのプロファイル区間 | : R の端はプロファイル表の補間で、相対で最大 1.7e-4 ずれます (cbpp の nAGQ 1・5・25、nAGQ 7 の Poisson、nAGQ 3 の Bernoulli)。R の端での offset による当てはめ直しの ζ は 1.96019 (cbpp の period2、nAGQ 1)、−1.960003 / 1.959937 (Bernoulli の x) で、±1.959964 ではありません。rStats.js は ζ の根を 2e-10 まで求めます (自身の offset による当てはめ直しで ζ = ±z を 1e-8 で確認)。1.35.0 から nAGQ > 1 の当てはめのプロファイルも (AGQ の逸脱度で) 計算します。 | R: lme4 |
| D1079 | 1.35.0 | 二項の identity リンクで nAGQ > 1 の glmer (dat.bcg の rma.glmm の RD・PR、ML。1.35.0) | **R:** 有限差分のヘッセ行列の警告つきの推定値で、その点の logLik は −Inf (RD −0.02494、PR 0.01632) R の推定値は nAGQ = 0 のものとビット単位で同じで、警告はありません。R は確率を切り詰めず、[0, 1] の外の節点が 1 つでもあると対数尤度全体が −∞ になります (外部の読み手の説明を設計したデータで確認: experiments/feat135-mixfix-agq1.R)。<br>**rStats.js:** 確率が [0, 1] の外になる求積の節点の尤度を 0 とした AGQ 逸脱度の最適値 (RD −0.02454、PR 0.01738)。R の推定値での逸脱度はこれより高い。ラプラス近似 (nAGQ = 1) の当てはめは lme4 の精度で R と一致 | R: lme4 |
| D1084 | 1.35.0 | 1e-4 付近の単位の共変量の変量傾きを持つ `lmer` の当てはめの emmeans の Kenward-Roger (pbkrtest、1.35.0) | **R:** 分散パラメータの情報行列の固有値の絶対値の最小が 1e-10 以下だと、逆行列から一般化逆行列 (MASS の ginv) に切り替わる (データの単位での絶対の閾値)。傾きの分散が落ち、標準誤差が 4 % 小さい<br>**rStats.js:** どの単位でも逆行列。共変量を 1 に近い単位にした R の値は rStats.js の値 (1e-7) | R: MASS, emmeans |
| D1106 | 1.35.1 | ほぼ厳密に当てはまる少数の行での lmer のブートストラップの再当てはめ | (`bootMerLmer`; 1.35.1): sigma が 0.026 の 5 行で、lme4 は rStats.js より 1.9e-6 小さい −2 log L を報告します。これはプロファイル化した基準の最小値です (lme4 の θ での、および 1e-8 から 1e-2 からの rStats.js の基準は、それより低くありません)。 | R: lme4 |
| D1107 | 1.35.1 | 推定値で変量効果の標準偏差が 0 の当てはめのプロファイル区間 | (method が profile の `confintLmer`、`confintGlmer`; 1.35.1): 推定値から離れると、その標準偏差についての最小値は内側にあり、rStats.js はそれを見つけます。そこでの lme4 の限界は、逸脱度の符号付き平方根の根ではありません (尤度そのものでは、sigma の限界で 1.960 に対して ζ は 1.651、切片の限界で 1.960、2.576、1.645、1.645 に対してそれぞれ 1.905、2.380、1.542、1.584。rStats.js は 5e-8 以内)。 | R: lme4 |
| D1643 | 1.49.2 | 重み 0 の行のある `glmer` | : sigma・BIC・観測の数は、その行を除いたデータのものです。lme4 は数に入れます (sigma は 0.34757 のところ 0.30926)。 | R: lme4; 報告: R118 |
| D1644 | 1.49.2 | 単位の大きく違う係数の F 検定 | (`lmerAnova`・`lmerContest`、1.49.2): 検定は単位によりません。lmerTest は同時検定の自由度を 1 つ失い (単位が 1 と 50000 で NumDF 1、尺度を変えると 2)、因子のある水準で一定の共変量があると、いくつかの項の type III の F がその単位で変わります。 | R: lmerTest; 報告: R119 |
| D1711 | 1.50.0 | どのリスク集合の中でも値が 1 つしかない共変量 | (survival の `coxph` とその `survfit`、cmprsk の `crr`。層を表す変数や、ほかの行と一緒にリスク集合に入らない行だけ値が違う変数): 係数について何の情報もありません。R の答えは平均の丸めしだいで変わります。ある値では NA、別の値では係数 0・標準誤差 1e9〜1e13 (曲線の標準誤差も 1e6 以上) になり、`crr` では 0 と 7e15、またはエラーになります。`coxph` は値そのものを比べるので、いつも NaN を返し、曲線はその共変量がないときと同じです。`crr` と `coxme` は、いつもエラーになります。 | 生存時間解析; R: cmprsk, coxme, survival |
| D1720 | 1.52.1 | cauchit リンクと Laplace 近似での clmm | (`clmm`、1.52.1): cauchit リンクの対数密度は凹でないため、条件付きモードでの情報量が 0 に近づくことがあり、そのとき近似には、尤度にはない偽の山ができます。R の clmm はそこで終わることがあり、対数尤度が数単位高く出ます。探索がそこで終わった場合、`clmm` は観測情報量の代わりに期待情報量を使って当てはめ (Hartmann・Vanhatalo 2019)、警告します。`nAGQ` を 1 より大きくすれば、どちらでもこの近似を避けられます。 | R: R 本体 |
| D1727 | 1.52.1 | Laplace 近似による `clmm` の対数尤度 | `clmm` 自身の推定値での近似の値と違うことがあります。37 行のデータで ordinal は -39.4254 と報告しますが、その推定値で Laplace 近似を式どおり計算すると -39.4286 (rStats.js も同じ) です。報告された値どうしを比べると、R のほうが高く見えることがあります。 | R: ordinal |
| D1728 | 1.52.1 | `clmm` の標準誤差が共変量の単位で変わる | 遠く離れた観測値があるデータで、ordinal の `clmm` の標準誤差は 0.00283 ですが、共変量を標準偏差で割ると 0.00397 (rStats.js の値で、数値積分とも一致) になります。112 行の別のデータでは標準誤差がすべて NaN になり、共変量を標準化するとすべて求まります。 | R: ordinal |
| D1740 | 1.52.1 | 大きな単位の共変量をもつ `glmer` の標準誤差 | x が 1e12 前後のとき、lme4 の標準誤差は切片が 0.342、傾きが 1.99e-6 です。x を 1e12 で割ると 2.745 と 2.18e-12 になり、rStats.js はどちらの単位でもこの値です。推定値は一致し、lme4 は尺度について警告します。 | R: lme4 |
| D1745 | 1.52.1 | `coxme` の分散が最大の手前で止まる | (`coxme`): R は分散 0.0163、積分した対数尤度 -61.98449 で終わりますが、分散を 0.0476 (rStats.js の推定値) に固定した R 自身の値は -61.97915 です。最大が 0 にあるときは、0.0004 前後を返すことがよくあります。 | R: coxme |

<a id="r-inaccurate-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0105 |  | Cholesky 分解で落とされる、ほぼ共線な列 (x2 = x1 + 1e-6 e) のある `coxph` | **R:** survival の cholesky2 がその列の残差の積を残し、chsolve2 と chinv2 がそれを使う。係数と分散が、その列を除いた当てはめと 4e-12 ずれる<br>**rStats.js:** 落とした列を 0 にする。その列を除いた当てはめとビット一致 | R: survival |
| D0865 | 1.26.0 | 境界の分散は 0 です | IPL を u = Λ⁻¹b で計算するので分散 0 (その項のないモデル) でも定義され、R の探索が小さな正の値 (最大が 0 のデータで 4e−4) で止まるところを 0 にします。相関のあるブロックは相関 ±1 に達しえます。1.34.0 の照合 (群間分散が境界にある例) では、rStats.js の最大は分散 0 で coxph の fit の対数尤度 (−15.46991)、R は小さな正の分散で −15.47098 で止まり、予測と尤度比の統計量 (`coxmePredict`・`coxmeAnova`) もその分違います。 | R: R 本体 |
| D1080 | 1.35.0 | 共変量を 1e−150 倍 (10 観測の例では約 3e−6 倍以下)、または 1e16 倍以上した crr (1.35.0) | **R:** 係数 0 で収束と報告 (スコアが共変量の尺度なので β = 0 で判定が通る)。1e16 倍あたりから反復を使い切る<br>**rStats.js:** 元の共変量の係数を倍率で割った値。列を 2 のべきで割って当てはめ、2^−16〜2^40 の外では収束の判定をその列で行う |  |
| D1526 | 1.47.0 | crr と時点の単位 | (`crr`・`predictCrr`; 1.47.0): Fine-Gray の当てはめは時点の順序と同順位だけで決まりますが、crr の当てはめは時点をずらしたり尺度を変えたりすると変わります。1e8 付近で 1e−6〜2e−4 ずつ離れた時点では係数は 0.2018, 1.5772、同じ時点から 1e8 を引くと 0.1454, 1.9722 です (rStats.js はどちらでも後者)。1e−305 付近の時点で 2 回の反復で止めた当てはめは、時点を 2^1013 倍したときのもの (rStats.js のもの) と違います。experiments/w147/w3/28c-crr-offset.R、28d-crr-shift.R、28e-crr-cases.R。 |  |
| D1713 | 1.50.0 | 線形予測子が中心よりずっと大きい行の Cox モデルの曲線 | (`survfit`、`survfitCoxph`。差が約 30 以上のとき。因子と、0 から遠い共変量との交互作用などで起きます): R は、倍精度に丸めた基準の生存率を相対リスクでべき乗します。差が 37.3 の例では、曲線が最後のイベントまで 1 のままで、そこで 0.238 ではなく 0.169 になりました。共変量から 37 を引くと、R も rStats.js と同じ曲線を返します (D1695 は、ハザードが倍精度の範囲を出る場合です)。 | R: survival |

<a id="r-inaccurate-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0670 |  | 大きな標本での `escalc` の `"SMD"` | R の Hedges の補正は、2 つの対数ガンマの値の差で桁を失います (1 群 1e6 で相対誤差約 1e-9、1e9 で約 4e-6)。rStats.js は、自由度が大きいときガンマの比の漸近展開を使います。 |  |
| D0806 | 1.20.0 | `rma` | `rma` は REML と ML の Fisher scoring を metafor と同じく tau2 の変化が絶対値で 1e-5 を下回ると止めますが、それは対数尤度が最大から 1e-5 以内のときだけです (1.49.2)。そうでなければ (1e-5 が大きな変化になる小さな単位の効果)、`control.threshold` を与えない限り最大まで進みます。メタ分析の関数は最大点まで反復します (D0829)。1.34.1 から、0 より下に行く Fisher scoring の一歩は、0 から尤度が下がる (最大が境界にある) なら 0 へ、そうでなければ半減します (?rma.uni の step halving)。それまでは 0 で切っていたため、最大から遠い 0 で止まることがありました (r = 0.99、n = 1000、sm "COR" で最大 0.0275 のところ tau2 0)。R が半減して小さな正の tau2 になり rStats.js が 0 に留まる所では、0 での対数尤度のほうが高くなっています。 | R: meta, metafor |
| D0829 | 1.21.0 | `metagen` | metafor は tau2 の変化が絶対値 1e-5 未満になると Fisher scoring を停止しますが、これは REML 尤度の最大値に達する前です (3 研究の場合は 0.0463221 で停止し、最大値は 0.0463207)。データの尺度を変えると相対的な結果も異なります。1.21.0 からは `metagen` と、それを基にする関数 (`metabin`、`metacont`、...、`trimfill`、`metainf`、`metacum`、`metaSubgroup`) は最大値まで反復します。R の `control = list(threshold = 1e-14)` と一致し (R の `trimfill` は control なしで再当てはめします)、どの尺度でも同じ結果になります。`rma` は、最大の近くで止まる限り metafor の止め方を保ちます (D0806)。 | R: metafor |
| D0874 | 1.27.0 | rma.mv と rma.glmm は最適点まで最大化します | metafor の nlminb (rma.mv) と glmer・nlminb の探索 (rma.glmm) は最適点の手前で止まるため、成分と係数は R と最大で相対 1e−5 違います (rma.glmm の UM.RS の標準誤差は glmer の止まった点でのHessian のため最大 4e−3)。対数尤度は R を下回りません。成分を固定すると、rma.mv の ML・REML の対数尤度・係数・標準誤差はR と全桁一致します。境界の相関はちょうど ±1 (R は 0.99999999999)、0 の成分はちょうど 0 です。 | R: metafor |
| D1026 | 1.34.1 | moderators の有無どちらの tau2 も丸め程度の `rma(..., mods)` (締めた閾値の REML が 6.5e-14 で止まる) | **R:** 二つの丸め残差の比から R2 = 80.8%<br>**rStats.js:** 0 (どちらの tau2 も 0) |  |
| D1055 | 1.35.0 | tau2 の一般化 Q の区間 | (type "GENQ" の `confintRma`、1.35.0。推定量 GENQ・GENQM の既定): rStats.js は P(Q_a ≤ q_obs \| tau2) = 1 − α/2 と α/2 の根を返します (独立の Imhof 積分で 1e-12 まで確認)。R の端は dat.bcg で最大相対 1e-3、乱数のデータで 6e-3 違います (control tol 1e-13 でも。GENQM の推定値 (中央値) は 1e-12 で一致): R の Q_a の分布か根の探索が裾で不正確です。 R の分布関数は CompQuadForm の Farebrother 法 (既定の精度 1e-10) で、R はその異常終了の知らせを調べません (外部の読み手の説明)。control の tol は根の探索の許容にしか効きません。 | R: metafor |
| D1059 | 1.35.0 | rmaGlmm の試験的な尺度 | : RR・RD・PLN・PR は metafor の試験的なモデル (log と identity リンクの二項、警告つき) に従います。metafor の glmer が途中で止まる所 (RR の UM.FS: max\|grad\| 0.0046) では、rStats.js の推定値は最大 2e-4 違います (1.27.0 の Choice 1 と同じく最適点まで最大化)。RD (UM.FS) と PR の ML は、[0, 1] の外になる求積の節点の尤度を 0 とした AGQ 逸脱度で当てはめます。metafor の lme4 の当てはめは、その推定値で対数尤度が −Inf です (D1079)。 | R: lme4, metafor |
| D1062 | 1.35.0 | 空間の range の confintRmaMv | は profile の切断値での根か境界 0・Inf を返します。metafor の区間は探索の端 est/10 と 10 est で終わり、そこではまだ profile が切断値の上です (SPEXP の例: (0.109, 10.9) に対して (0, 1712))。 | R: metafor |
| D1334 | 1.35.1 | 標準誤差が非常に小さく効果が 1e8 付近での baujat と影響 | (`baujat`、`metainf`; 1.35.1): R の等しい効果の寄与と影響は、併合推定値の丸めの雑音です (rStats.js は 0)。効果の差が 1e-4 以下では、TE − TE.common で最大 2 % を失います。rStats.js は効果の差で計算します。 | R: R 本体 |
| D1339 | 1.35.1 | 1e±150 付近の推定値、1e8 のオフセット、または 1e8 の重みでのメタ分析 | (`rma`、`rmaMv` とそのほか, 1.35.1): metafor の和は桁を失います (QM、H²、tau2、標準誤差がずれ、rStats.js が有限のところで NA。rma.mv の係数は 1e133 ずれ、1e-150 では NaN)。rStats.js は 2 のべきでスケーリングし、共通の値を引きます (D0809 と同じ)。 | R: metafor |
| D1342 | 1.35.1 | rma.mv の許容誤差 | (`rmaMv`、`confintRmaMv`、`profileRmaMv`、`predictRmaMv`; 1.35.1): metafor は uniroot の既定の許容誤差 (約 1.2e-4) でプロファイルの限界を見つけ、nlminb の既定の許容誤差で推定値を求めます (大きな成分が 2e-5 ずれ、6.16853 に対して 6.16842 で、プロファイルの既定の範囲もそれに従います。予測区間は約 1e-6 異なります)。rStats.js は 1e-10 までです。 | R: metafor |
| D1343 | 1.35.1 | rma.mv の confint での分散成分の上限 | (`confintRmaMv`, 1.35.1): metafor の探索は max(10, 100 est) で停止し、プロファイルがまだ切断より上にあるのに、警告なしでその端を報告します。rStats.js は交差するまで広げます。 | R: metafor |
| D1517 | 1.47.0 | 事象 0 の研究を含む rma.glmm の異質性の Wald 検定 | (`rmaGlmm` の IRLN; 1.47.0): 事象のない研究の飽和モデルでの推定値は −∞ です。R の glm は収束の判定で止まるまでそこへ向かって進み、metafor の QE.Wld はどこまで進んだかで変わります (glm の既定の epsilon で 6.864587、1e−12 で 6.848826、1e−14 で 7.410518、ダミーの共分散が倍精度で逆行列を持たなくなると NA と "Cannot invert the Hessian for the saturated model."。add = 0, to = "all" でも同じ)。rStats.js は極限の値を返し、そこではその研究の寄与は 0 です (6.864583。CM.EL の D0876 と同じ)。experiments/w147/w3/18-glmm-irln.R、19-glmm-control-rema.R。 | R: metafor |
| D1528 | 1.47.0 | 標準誤差よりはるかに大きい効果での metareg | (`metareg`; 1.47.0): 1e293 付近の等しい効果と 1e−7 付近の標準誤差 (k 10、乱数入力の照合の case 95) では、R の傾きは 1.77e277 で、定数 3.09e293 の丸めの雑音 (相対 5.7e−17) です。そのため z (1.6e284)・p (0)・QM (Inf) も雑音です。rStats.js は、効果と標準誤差に 1 つの尺度を使うと分散がアンダーフローする場合に効果を共通の値からの差として扱い、その値を切片に足し戻します。傾き 0・QM 0 と、R と同じ切片・標準誤差・se(tau2) を返します。効果そのものが標準誤差の約 2^1000 倍を超えて異なる場合 (QE と tau2 が倍精度の範囲を超える)、R は "singular matrix 'a' in solve" で止まり、rStats.js は "metareg: the effects and their standard errors are too far apart in scale (more than 2^1000) for the variances to be represented" で止まります (以前は標本分散が正でないという誤りでした)。 | R: meta, metafor |
| D1687 | 1.49.2 | τ² の尤度に極大が 2 つある場合 | (`rma`、`metagen` とそれを使う関数、`rmaMv`、1.49.2): 初期値 (`rma` では 100 未満の `control.maxiter` も) を与えない限り、高い方を返します。metafor は出発点の近くのものを返します (τ² 0、対数尤度 −4.459。τ² 0.0593 では −1.131)。 | R: metafor; 報告: R122 |
| D1712 | 1.50.0 | ほかの研究より極端に精度の高い研究があるときの `rma` | (係数の数以下の研究で、分散が約 1e6 倍以上違うとき): 射影行列のトレースで桁落ちが起きます。分散を 1e-12 まで小さくした乱数の 120 組のうち、R では 3 組で DerSimonian-Laird などの tau2 や標準誤差がずれ (0 のはずが 0.0037)、REML の 1 組が収束しませんでした。`rma` は、そのときだけ、トレース・Q・射影行列を精度の高い研究との対比から求めます。500 組で 70 桁の計算と 5e-9 まで一致します。 | R: R 本体 |
| D1747 | 1.52.1 | Paule-Mandel 推定の許容差 | (`metabin` など meta の関数の `methodTau: "PM"`): 推定値では、一般化した Q が自由度と等しくなります。6 つの 2 x 2 の表で、meta は tau2 1.923064 で止まりますが、方程式の解は 1.923052 (rStats.js の値) です。データによっては、差がもっと大きくなることがあります。 | R: meta |

<a id="r-inaccurate-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1032 | 1.34.1 | 推定できない行のある族への emmeans の Scheffé 調整 | **R:** 全行の階数 ("with rank (varies)"。6 セル平均の 15 の差で 1 セルが推定不能のとき、臨界値 sqrt(5 F(0.95; 5, 6)) = 4.684。推定できる差の階数は 4)、またはエラー "NA/NaN/Inf in foreign function call"<br>**rStats.js:** 推定できる行の階数 | R: emmeans |
| D1040 | 1.34.1 | inverse リンクの Gamma の当てはめで、参照格子のセル (データのないセル) の線形予測子が負のときの emmeans | **R:** それらのセルの逆変換した予測が Inf (予測子が 0 であるかのように)。`regrid = "response"` では格子の全行が NaN (平均が NaN で標準誤差は有限)<br>**rStats.js:** 1 / η (負の平均) と regrid した平均 | R: emmeans |
| D1041 | 1.34.1 | inverse リンクの Gamma の当てはめで、参照格子のセル (データのないセル) の線形予測子が負のときの emmeans | **R:** それらのセルの逆変換した予測が Inf (予測子が 0 であるかのように)。`regrid = "response"` では格子の全行が NaN (平均が NaN で標準誤差は有限)<br>**rStats.js:** 1 / η (負の平均) と regrid した平均 | R: emmeans |
| D1044 | 1.35.0 | 偏りの補正は厳密な導関数で | (`emmSummary` の `biasAdjust`、1.35.0): 偏りを補正した逆変換 h(η) + h''(η) σ²/2 とその SE は h''・h''' の閉じた形で計算します (R は数値微分: 値が相対 1e−9 程度、逆リンクの 0 の近くで SE が最大 5e−6 ずれ、sqrt の応答では η が 1e75 以上で補正が消えます)。R の log の逆変換は 2.2e−16 で下が止まります (log 応答 × 1e−150 ではどの平均も 2.2e−16)。rStats.js は止めません。片側の区間の無限の端は ±Inf です (R は NaN)。 | R: emmeans |
| D1047 | 1.35.0 | (confounded) の行 | (`jointTests`、1.35.0): rStats.js は "(confounded)" の行の F を丸めない F から計算します。R は 3 桁に丸めた F から計算します (差は最大 2e−3 程度)。df2 は R と同じく、グリッドの隣接対比 (consec) の同時検定のものです。R は df1・df2 を小数 2 桁に丸めます。推定できない方向が 2 つ以上あるとき、項の df2 は零空間の基底によって変わり、R はそれを特異値分解から取るため rStats.js は再現しません (例で 67.07 と R の 67.02)。R が失敗する所 ("numbers of columns of arguments do not match": 一部のモデルで空のセルが 2 つ以上、応答 × 1e−300) と NaN を返す所 (× 1e300) でも、rStats.js は検定を返します。 | R: emmeans |
| D1109 | 1.35.1 | 共変量が 1e±300 の emmeans | : R の lm、glm、emmeans は桁を失います (D0121、D0122、D0839 と同じ)。rStats.js の平均と標準誤差は、共変量を通常の単位にした自前のもので、元に戻したものです。 | R: emmeans |
| D1743 | 1.52.1 | 大きな単位の共変量があるときの、推定できない平均 | (`emmeans`): `y ~ x1 * g + h` で 1 行しかない群の平均は、別の x1 では推定できません。x1 が 2e10 前後だと、emmeans は 0.914 (標準誤差 0.238) を返し、x1 を 1e10 で割ると "nonEst" とします。ほかの平均の標準誤差も変わります (0.0800 と 0.0652)。rStats.js はどちらの単位でも NaN と 0.0652 です。 | R: emmeans |
| D1755 | 1.52.1 | 小さな単位の共変量があるときの、推定できない平均 | (`emmeans`): 上の大きな単位の場合と同じ現象です。x1 が 4e-8 前後で、`y ~ x1 * g + h` に 1 行しかない群があると、emmeans はその群に 0.525 (標準誤差 3.15) を、ほかの群に標準誤差 3.11 と 3.10 を、メッセージなしで返します。x1 を標準偏差で割ると "nonEst"、0.0448、0.137 になり、rStats.js はどちらの単位でもこの結果です。 | R: emmeans |

<a id="r-inaccurate-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1176 | 1.35.1 | 傾向スコアモデルでの 1e±300 付近、または 1e8 に 1e-5 の差を加えた共変量 | (`weightit`、`match`、`balTab`; 1.35.1): R の当てはめは共変量を失います (交差積が範囲外、桁落ち: スコアが 0.5 または処置群の割合になる、または数桁ずれる)。rStats.js は各列を厳密に再スケーリングします (D0719 と同じ)。 | R: R 本体 |

<a id="r-inaccurate-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1392 | 1.38.0 | 大きな共通部分のある値での classInt の jenks | (`classIntervals`、1.38.0): 95.3674404〜95.3674444 のような値 (差は 1e-6 程度)では、classInt 0.4.11 の jenks は平方和の桁を失い、最適でない分け方を選びます (群内平方和 4.33e-12、厳密な計算での最適は3.37e-12。experiments/cluster138-log.md 8)。rStats.js の動的計画法は中央の値からの差で計算し、最適を見つけます。 fisher も同じです (experiments/r-bug-report/fft-classint.R)。 | R: classInt; R の誤り: 確定 |
| D1395 | 1.38.0 | 大きな共通の値を持つ値での Ckmeans.1d.dp | (`ckmeans`、1.38.0): 値に 1e8 や 1e15 を足すと、Ckmeans.1d.dp は平方和をデータの格子に丸めた中心のまわりで取ります。データの群内平方和 248.98385 に対して 248.984375 を返し、BIC は最大 0.2 (1e15) や相対3e-10 (1e8) ずれます。rStats.js は中央値からの差 (そこでは正確) で計算し、共通の値を引いたデータの値を返します。 | R: Ckmeans.1d.dp |
| D1398 | 1.38.0 | 大きな共通の値を持つ値での classInt の dpih と headtails | (`classIntervals`、1.38.0): 1e15 を足すと、dpih は区切りを 1 つだけ返すか (R の `seq` は範囲が値の 100 eps 未満のとき `from` だけを返します)、平均の丸めでずれた帯域幅を使います。headtails は平均の丸めで頭の部分を誤ります。rStats.js はどちらも最小値を引いた値で計算し、共通の値を引いたデータの区切りを返します。 | 線形代数; R: classInt |
| D1403 | 1.38.0 | 1e15 付近の共通の値を持つときの R の `sd` と `var` | (`naiveBayes`、1.38.0): 1e15 付近の値の R の `var` は 5.0546875 で、同じ値から1e15 を引いたもの (正確) の 5.0538194 と違います。e1071 の表もこれを引き継ぎます。rStats.js の標準偏差は、共通の値を引いたデータのものです。 | 記述統計; R: e1071 |

<a id="r-inaccurate-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0802 | 1.20.0 | `ets` | `hw(seasonal = "multiplicative")` と `ets` は最適点まで最適化します (R の最適化はより悪い点で止まることがあり、そのとき rStats.js の対数尤度の方が高く、短い系列では予測が数 % 違うことがあります)。 平滑化係数の最良値が下限にある普通のデータでも違います (1.51.0): `Nile` の最初の 40 個の `holt` は対数尤度 -274.384・予測 889.1、R は -275.105・933.3です (R も alpha と beta を 1e-4 に固定すると -274.384)。 | R: forecast |
| D0955 | 1.34.0 | 他の根の隣に二重根がある `minRootModulus` | R の `polyroot` はそのような二重根を共役でない 2 根として 3e-8〜4e-8 ずらして返します (二重根 2 に対し `min(Mod(polyroot(c(1, -0.7, -0.05, 0.075))))` は 1.99999991)。rStats.js は重根の中心の絶対値を返します。1e-6 離れた 2 実根では、R は厳密な根から 2.5e-9、rStats.js は 7e-11 です。ほかの根が近くにない二重根は R と一致します (どちらも中心を返します)。 | 数値計算; R: R 本体 |
| D1034 | 1.34.1 | `arima` (BFGS、optim の既定の reltol 1e-8) | **R:** 最尤に届かずに止まる: 係数が相対で 1e-7 から 1e-4 ずれる (presidents、lh、LakeHuron、BJsales、WWWusage、lynx、sunspot.year、USAccDeaths、ldeaths、JohnsonJohnson。co2 の ARIMA(1,1,1)(0,1,1) は 4.8e-4)。`optim.control = list(reltol = 1e-14)` では rStats.js の値と 2e-6 以内 (co2 は 8e-6)。LakeHuron の ARIMA(1,1,1) は別の点で、対数尤度 -107.569 (reltol 1e-14 で -107.469)<br>**rStats.js:** 最大値 (LakeHuron の ARIMA(1,1,1) は -107.400、ar 0.498・ma -0.310。R は 0.826・-0.679) | R: R 本体 |
| D1035 | 1.34.1 | `ar(method = "mle")` | **R:** 最適化が最大値に届かずに止まる: 同じ次数の arima の ML 当てはめ (reltol 1e-14) から係数が相対で 1e-6 から 3.5e-4 (lynx) ずれ、x.mean も同じだけずれる (sunspot.year: 48.63、最大値では 49.77)。そのため次数ごとの AIC (WWWusage の次数 8: 93.5) と、探索が尽きた次数の警告 "possible convergence problem: optim gave code = 1" が rStats.js と同じにならない<br>**rStats.js:** 各次数の最大値 (arima の厳しい当てはめと 1.4e-6 以内。WWWusage の次数 8 の AIC は 2.28) | R: R 本体 |
| D1036 | 1.34.1 | `HoltWinters` (L-BFGS-B、optim の既定の factr 1e7) | **R:** SSE の最小に届かずに止まる: alpha・beta・gamma が相対で最大 1e-5 (USAccDeaths、乗法の JohnsonJohnson)、係数が最大 1e-4 ずれる。`optim.control = list(factr = 10)` で USAccDeaths は rStats.js の SSE に届く (2e-12)。JohnsonJohnson はまだ上で止まる (14.3531785277、rStats.js は 14.3531784803)<br>**rStats.js:** 最小値 | R: R 本体 |
| D1243 | 1.35.1 | 1e-305 付近の系列の nsdiffs | (`nsdiffs`, 1.35.1): R は、最初の値の大きさが 1.5e-8 未満の系列を、その値からの平均絶対差が 1.5e-8 未満のとき定数とみなす (all.equal はそこでは絶対的に比較する) ので、そのような系列ではすべて 0 を返します。rStats.js は相対的に比較します (判定は尺度に依存しません)。 |  |
| D1255 | 1.35.1 | 平均を引かず、トレンドも除かない 1e8 付近の系列の平滑化ピリオドグラム | (`specPgram`, 1.35.1): R のカーネル平滑化は fft を通るので、最大値 (1e16) よりずっと小さい値はその丸めです (値が 4.6e-17 のところ −0.133)。rStats.js は直接和をとります。 | R: R 本体 |
| D1556 | 1.48.0 | 鞍点で止まる auto.arima の候補の当てはめ | (`autoArima`; 1.48.0、forecast 9.1.0): LakeHuron で forecast 9.1.0 の探索(今は rStats.js と同じ道筋、D0803) は ARIMA(1,1,1) を Inf と表示します (段階的でない探索でも同じ)。その CSS-ML の当てはめは係数の共分散に負の分散がある点 (固有値 0.0031 と -0.133) で止まり、auto.arima はそれを捨てます。同じ模型の R の ML の当てはめとrStats.js は最大に達します (AICc 221.057。CSS-ML の点は 221.396)。選ばれる模型 ARIMA(2,1,1) は同じです。experiments/w148/a1/07-lakehuron-111.txt、07b-lakehuron-111-search.txt、07c-lakehuron-111-varcoef.txt。 | R: forecast; R の誤り: 誤りではない |
| D1593 | 1.48.0 | 最初の観測値の後に欠測値がある定数の系列の autoArima | (`autoArima`、1.48.0、forecast 9.1.0): R は 5, NA, 5, 5 に平均なしの ARIMA(0,0,0) を当てはめ (sigma2 25、対数尤度 -9.085)、20.1, 20.1, NA にも同じく当てはめます (sigma2 404.01)。観測値が 1 つでその後に NA がある場合も同じです (20.1, NA: sigma2 404.01。rStats.js も R と同じです)。欠測値が最初の観測値より前にだけあるときは定数のモデルになります (NA, 5, 5, 5: 平均 5、sigma2 0)。rStats.js は、観測値がすべて等しく 2 つ以上あるときは、欠測値のない系列と同じく、定数を平均とする ARIMA(0,0,0) を当てはめます (sigma2 0、対数尤度 Inf)。平均なしのモデルはそれ自身の基準でもよいモデルではないので、R には合わせていません。experiments/w148/b10d/04b-autoarima-trailing-na.txt、04c-autoarima-const-trailing-na.txt。 | R: forecast; R の誤り: 確定 |
| D1613 | 1.49.2 | 2018-12-05 と 2025-01-09 のニューヨークの休場 | (`bizdays`, 1.49.2): 取引所は両日とも休場でした。R の forecast パッケージは 2018 年 12 月と 2025 年 1 月の営業日を 1 日多く数えます。 | R: forecast; R の誤り: 確定 |
| D1661 | 1.49.2 | 階差をとるモデルの尤度 | (`arima`・`forecastArima`・`autoArima`、1.49.2): R は過去の水準に平均 0、分散 1e6 の正規の事前分布を置きます。そのため対数尤度・sigma2・傾き・標準誤差が系列の水準や説明変数の原点によって変わり、d = 2 で D = 1 のとき (と D = 2) は過去の水準 1 つ分の項が余分に入り (−82.969 のところ −86.878)、長い欠測の後の観測が尤度から抜けることがあり、forecastArima の sigma2 は水準とともに大きくなります。rStats.js は、事前分布の影響が対数尤度で 0.01 以下、sigma2 で 1 % 以下なら R の値を返し、それを超えると水準によらない階差の尤度を使います。`kappa` を与えたときは R のとおりです。一度も観測されない季節の予測は、最初の観測の水準に置きます (R の事前分布の平均は 0)。 | 線形代数; R: forecast |
| D1662 | 1.49.2 | 単位根のそばで終わる探索 | (d + D が 1 以上で method "ML" の `arima`、1.49.2): R は AR の根が 1 の所で止まることがあります (ar1 1、標準誤差 1e-13。そこでの対数尤度 −89.656 は最初の値を除いたもの)。R 自身の "CSS-ML" は最大 (0.97489、−90.817) を見つけます。rStats.js はどちらの方法でも後者を返し、最大そのものが単位根のそばにあるときは警告します。極大が 2 つあれば、見つけた中で高い方です。 |  |
| D1714 | 1.52.0 | ARMA の尤度に山が複数ある場合 | (`arima`・`forecastArima`、1.52.0): R は条件付き二乗和の推定値 1 つから探し、その近くの山で止まるので、最も高い山でないことがよくあります (Wheeler・Ionides、arXiv 2310.01198)。MA の次数が 1〜5 (季節部分があれば 3 まで、P と Q は 1 以下) で、固定した係数と `init` のないモデルでは、rStats.js はより高い山も探します。乱数の系列 272 件で、R の対数尤度が0.01 より大きく下回ったのは 54 件、上回ったのは 0 件です (季節や差分のある 157 件では 28 件と 1 件、回帰変数・欠損・MA の次数 4 か 5 の239 件では 48 件と 0 件)。rStats.js の推定値での R の尤度は 1e-9 (差分があると 4e-4) まで一致します。`lh` の平均なしMA(2) は -68.5337、R は -68.6566 です (R も `init = c(1.19, 0.99)` なら -68.5337)。LakeHuron の (1,1,1) にドリフトを加えたモデルは-105.41、R は -107.40 です。`autoArima` は、単位円に近い根のあるモデルを捨てるため、R と同じく開始点の近くの山のままです。 | R: R 本体 |
| D1715 | 1.52.0 | 二乗和の極小が複数ある場合 | (`holtWinters`、1.52.0): R は 1 つの開始点 (alpha 0.3、beta と gamma 0.1) から探し、その近くの極小で止まります。rStats.js は係数の格子の低い点からも探し、最も小さいものを返します。乱数の系列 12,587 件で、R と同じ探し方の1.51.1 は 445 件で対数尤度にして 0.01 以上悪い解でしたが、38 件に減りました。rStats.js の係数を `HoltWinters()` に渡すと、R の SSE も同じ値になります。 |  |
| D1718 | 1.52.0 | 分散の探索が途中で止まる場合 | (`structTS`、`naKalman`、1.52.0): R は 1 つの開始点から、var(x) / 100 の 0.001 倍の刻みで探します。この刻みは傾きの分散と同じくらいの大きさなので、最大値の手前や低い山で止まることがあります。`init`・`fixed`・`optimControl` の指定がなければ、rStats.js は分散の比の格子からも始め、対数尤度が 1e-5 (1.52.0 では 0.01) を超えて高い点があればそれを返します。乱数の系列 214 件で、R の当てはめは 15 件で 0.01 を超えて低く、高い例はありませんでした。rStats.js の対数尤度は、214 件とも R 自身のフィルタの値と一致します。 | R: R 本体 |
| D1732 | 1.52.1 | 反転できない MA 部分をもつ、条件つき平方和の当てはめからの予測 | (`arima` の method "CSS"、`predictArima`): 1 期先の標準誤差は sigma \|theta\| です。sigma が 1.99e-5、theta が -1.1145 のとき、rStats.js は 2.21e-5、R の `predict` は 2.2e8 です (R は MA 部分が反転できないと警告します)。 | 線形モデルと分散分析; R: R 本体 |
| D1742 | 1.52.1 | 0 から遠い説明変数をもつ `arima` の標準誤差 | x が 100050 前後のとき、R の標準誤差は AR 係数が NaN、x が 0.000209 です。x から平均を引くと 0.1134 と 0.000239、さらに 1000 で割ると 0.1134 と 0.000211 になります。rStats.js は、原点や単位によらず最後の 2 つの値です。同じ推定値での一般化最小二乗法では 0.000208 です。 | R: R 本体 |
| D1746 | 1.52.1 | 単位根のそばの AR 部分をもち、平均のない `arima` の対数尤度 | (method "ML"): 1000 から始まる 40 点のランダムウォークで、R は ar1 0.9999975 での対数尤度を -48.848 と報告しますが、その推定値で尤度を式どおり計算すると -58.223 です (収束に問題があるかもしれないという警告も出ます)。rStats.js が報告するのはデータの尤度で、ar1 0.99999966 での -55.957 です。 |  |

<a id="r-inaccurate-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1672 | 1.49.2 | 大きな外れ値のまわりの symmetric の loess | : 近くの点の頑健化の重みがすべて 0 の点は、近傍の中央値で判断します。R はそこの当てはめを 0 とみなし、ある例で外れ値のない当てはめから最大 0.29 離れます (rStats.js は 0.03)。 | 報告: R094 |

<a id="r-inaccurate-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1157 | 1.35.1 | 1 次の expm の Taylor 法 | (`expm`, 1.35.1): R は 2e-3 ずれます (exp(0.3923) は 1.480431 ですが、R は 1.476904)。rStats.js は 1e-15 以内です。 | R: expm |

<a id="r-inaccurate-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0915 | 1.31.0 | ちょうど 2 次の目的関数の nlminb | Linux の R 4.6.2 は (Windows の R 4.5.2 では起きない)、最適点にいるのに "false convergence (8)" と convergence 1 を返します。rStats.js は収束(convergence 0) とします。2 次の目的関数の最小点から始めたときも、R は "function evaluation limit reached without convergence (9)" (convergence 1) で終わります。rStats.js はその場で "both X-convergence and relative convergence (5)" として収束します (1.34.0 の照合)。 | R の誤り: 誤りではない; 報告: R051 |
| D0956 | 1.34.0 | 重根での `polyroot` | R の `polyroot` は複素の 2 重・3 重根を 7e-9〜3e-8 割り (`polyroot(c(4, -8, 8, -4, 1))` は 1 + i の二重根に 0.99999998 + 1.00000004i と 1.00000002 + 0.99999996i)、他の根の隣の重根を共役でない 2 根として 1e-8〜1e-7 ずらして返し、根 1 と 1.000001 を持つ 3 次式では虚部を持って 5.6e-8 ずれます。rStats.js は (係数の丸めの範囲で) 重根を同じ値の組で返し、作りの根から 2e-15 以内です。実の重根は R の中心と一致し (2e-10)、他の根に近くない根は D0918 の方法のビットのままです。 | R: R 本体 |
| D1507 | 1.47.0 | constrOptim の barrier.value | (`constrOptim`; 1.47.0): R の barrier.value は内側の optim の値から par での f を引いたもので、f の丸めより上の桁しか残りません (f が 1e300 の隣の 1e-3 の障壁は 0、1e8 のずれでは 1e-9 の誤差)。rStats.js は par での障壁をその式 -mu sum(s_old log s - ui par) から計算します (ほかの所では R と最後の桁まで一致)。experiments/w147/w3/03b-constroptim-value.R。 | R: R 本体 |

<a id="design-choice"></a>

## 意図的な違い

rStats.js が意図して R と違う: 入出力、既定値、より厳しい検査、約束事、範囲、R が近似する所での厳密な方法。

<a id="design-choice-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0401 |  | 意味のない入力はエラーにする | (R は値を返す場合でも)。分布の関数 (d/p/q/r) は対象外で、R と同じく不正な母数にNaN を返します。<br>• 検定・度数・標本: `zTest` の 0 以下の既知標準偏差、`chisqTest` の無限大の確率、`cochranQTest` の二値でないデータ、`propTrendTest`・`polychor` の負の度数、`icc`・`kappamFleiss` の被験者・評価者が 2 未満、`kappa2` の欠測のない組が2 未満 (irr の `kappa2` は z と p が NaN。Issue #309)、`binomTest([0, 0])` (試行が 0。R の `binom.test(c(0, 0))` はp 値 1 を返す。`poissonTest` は事象数 0 どうしの比較を R どおり行う)、`poissonTest` の観察時間 `T` が 0 (R は推定値と区間に NaN や Inf を返す)、`binomTest`・`poissonTest` でカウントの合計が溢れるもの (R は NaN かエラー)、`mantelhaenTest(exact: true)` の小数の度数 (R は結果を返す)、`mcnemarTest` で不一致の組がない表、符号付き順位の`wilcoxTest` で差がすべて 0、`varTest` で両群とも定数。<br>• 定義されない統計量: `tTest` で平均が 0 のときも含めて標準誤差が 0 (0 だけの標本や、対の差がすべて 0。"data are essentially constant"。R の判定はそこで `0 < 0` になり、t が NaN か ±Inf の結果を返す。Issue #314)、`adTest`・`cvmTest`・`lillieTest`・`sfTest`・`pearsonTest` の無限の観測値 (nortest の `pearson.test(c(1:7, Inf))` は空の分類からP = 8、p = 0.0183 を返し、`sf.test` は NaN。ほかはエラー。Issue #304)、`flignerTest` で中央値が無限の群 (偏差がInf - Inf になる。R はその NaN を最後の順位にし、`fligner.test(c(1, Inf, 2, 3), c("a", "a", "b", "b"))` は 2.476、p 0.116。Issue #329)、`propTrendTest` で異なる score が 2 個未満 (score がすべて同じか、score のある群が 1 つ。R の`prop.trend.test` は NA。Issue #318。Issue #50 の NaN を改めた)、`pwrChisqTest` の `df <= 0`。<br>• プールした分散と自由度: `dunnettTest`・`tukeyTest`・`glhtDunnett` で全群が定数 (プールした分散が 0。R の p 値は`TukeyHSD` と PMCMRplus で 0、multcomp の `glht` で 1)、プールした SD の `pairwiseTTest` と `varEqual: true` の`onewayTest` で全群が定数 (R の `pairwise.t.test` は p 0 か、平均が等しければ NaN、`oneway.test` は F Inf と p 0。すべての群が 1 個だけなら "no residual degrees of freedom"、R は NaN)、`TukeyHSD` の [0, 1] の外か NaN の `confLevel` (R は区間の端に NaN を返す。0 と 1 は R と同じく受け付ける)、`TukeyHSD` で各群の値が 1 個 (残差自由度が 0。R は区間の端と p 値に NaN を返す。Issue #315)、`TukeyHSD`・`tukeyTest` で残差自由度が 1 (`ptukey`・`qtukey` のスチューデント化範囲の分布は R と同じく自由度 2 から。R は NaN、PMCMRplus は NA。Issue #315)。<br>• シミュレーション: `chisqTest` のシミュレーションで整数でない `B` や、合計が整数でない適合度検定の度数 (R の p 値は1 を超えることがある)、`fisherTest` のシミュレーションで整数でない `B` (R は trunc(B) 個の表をシミュレーションし、B + 1 で割る。Issue #278)、`chisqTest` の分割表のシミュレーションで小数の度数 (R は NaN を返すか、周辺度数を切り捨てる)。<br>• モデル: 二列形式の二項 `glm` の負の度数、`factanal`・`omega` の `covmat` で、正方・有限・対称 (R の `isSymmetric` と同じ判定)・対角が正のどれかを満たさないもの (R の `factanal` は非対称な行列も分析する)。<br>• 許容誤差と数値計算: 非有限または NaN の許容誤差 (`optim` の `reltol`、`uniroot`、`optimize`、`integrate`、`qr`、`chol`、`solve`、`coxph`、`glm`)、`optim` の SANN で正の有限値でない温度 `temp` (R は 0 で "non-finite value supplied by optim" で止まり、負の値は受け付ける)、`optim`・`optimHess` の無限大の `fnscale` (R の `optim` は開始値をそのまま value NaN、convergence 0 で返し、`optimHess` は NaN を返す。Issue #248)、`optim` (BFGS・CG・L-BFGS-B)・`optimHess` の解析的な勾配 `gr` の NaN・無限大の成分 (数値の勾配の検査と同じく "non-finite value of the gradient [i] supplied by 'gr'"。R は `gr` を確かめず、NaN の勾配では 1 歩も動かずに開始値を convergence 0 で返し、`optimHess` はNaN の行列を返す。Issue #355)、`grad`・`jacobian`・`hessian` の 0 の刻み `eps` や、有限でない `d`・`eps`・`zeroTol` (numDeriv の "simple" 法は `eps = 0` で NaN を返す。`d = 0` は numDeriv でもエラー)、同じ 3 関数で刻み d abs(x[i]) がdouble の範囲を超えるもの (Issue #213) や 0 になるもの (x[i] = 0 で `zeroTol: 0`。Issue #246) (numDeriv は `grad` がf の値の検査でエラー、`jacobian` と `hessian` は NaN)、`approx` の 1・2 以外の `rule` (R は 3、0、1.5 など 1 以外の値をすべて rule 2 として扱う)。<br>• 区切り: `cut` で (NaN を除いて) 2 個未満の区切り (R は NA の区間番号を返す。1 個は R でもエラー "invalid number of intervals"。無限の区切りは R と同じく受け付ける)、`hist` の無限か NaN の区切り (R は無限の幅のセルに密度 0 と無限かNaN の中点を返す)。 | 一致度・信頼性・因子分析, 記述統計, 効果量・検出力・標本サイズ, 一般化線形モデル, 検定, 線形代数, 多重比較, 数値計算, 生存時間解析; R: PMCMRplus, R 本体, irr, multcomp, nortest, numDeriv |
| D0404 |  | `qbeta` の答えがアンダーフローする (たとえば `qbeta(0.5, 1e-10, 2.5)`。`ncp` の有無によらない) | **R:** 2^-1024 (5.56e-309)。2^-1023 (1.11e-308) や DBL_MIN (2.23e-308) のことも<br>**rStats.js:** 0 |  |
| D0405 |  | `qf` の答えがオーバーフローする (たとえば `qf(-1e-300, 1, 1, log.p = TRUE)`) | **R:** 2^1023 付近の有限値<br>**rStats.js:** Inf |  |
| D0406 |  | df = -5e-324 (最小の負の非正規化数) の `dchisq`・`pchisq`・`qchisq` | **R:** df / 2 が -0 に丸められ、0 の 1 点分布になる。Inf、0、1、0<br>**rStats.js:** NaN (負の df は定義されない) |  |
| D0407 |  | max − min がオーバーフローする一様分布 (min = -1e308、max = 1e308) | **R:** Inf / 0 / NaN<br>**rStats.js:** 両端を半分にして計算 (`dunif` は 5e-309、`punif(-1)` は 0.5、`qunif(0.5)` は 0) |  |
| D0408 |  | 重みは有限だが合計がオーバーフローする `dmultinom` (`dmultinom(c(1, 1), prob = c(1e308, 1e308))`) | **R:** 0 (log は -Inf)<br>**rStats.js:** 0.5 (log は -0.693)。重みを 2 の冪で割ってから合計する |  |
| D0409 |  | ある区分の重みの割合が double の範囲より小さい `dmultinom` (`dmultinom(c(1, 0, 0), prob = c(5e-324, 1, 1), log = TRUE)`) | **R:** -Inf<br>**rStats.js:** -745.133 (log 5e-324 − log 2)。その区分の項を割合の log から作る |  |
| D0410 |  | size = Inf の `dnbinom` | **R:** prob < 1 で -1.2e308 のような有限の対数確率。prob = 1 で log P[X = 0] が NaN<br>**rStats.js:** -Inf と 0 |  |
| D0411 |  | size = Inf かつ prob < 1 の `qnbinom` | **R:** p によって Inf または NaN<br>**rStats.js:** 常に Inf (質量は X = ∞ にある。p = 0 と 1 は R と同じ) |  |
| D0412 |  | 答えが 2^53 を超える `qnbinom` | **R:** 分布関数が目標に届かない答え (目標 −32 に対して log p が −31.85)<br>**rStats.js:** 目標を満たす答え |  |
| D0413 |  | p が微小 (1e-15 程度未満)、上側の p が小さい、または log p が深い `qsignrank`、`qwilcox` | **R:** 線形の下側 p に変換して絶対許容幅 10ε で比べるため、0 などを返す (`qsignrank(1e-100, 1000)` は 0)<br>**rStats.js:** 定義どおりの答え (69727) |  |
| D0414 |  | `log.p = TRUE` かつ p = -Inf の `qsignrank`、`qwilcox`、`qhyper` | **R:** NaN<br>**rStats.js:** p = 0 と同じ (台の下端) |  |
| D0415 |  | n = Inf の signrank、m = Inf の wilcox | **R:** クラッシュ<br>**rStats.js:** NaN |  |
| D0416 |  | パラメータが無限大の非心 `qbeta` (たとえば shape2 = Inf) | **R:** NaN 上の探索から 0、0.5、1<br>**rStats.js:** NaN |  |
| D0417 |  | `qchisq(p, 0, ncp = 0)` (質量がすべて 0 にある) | **R:** NaN または Inf<br>**rStats.js:** 0 |  |
| D0418 |  | `qgamma` と `pgamma` (上側の log) で q / scale が double の最大値を超え、答えは有限な場合。shape が約 1e307 以上 (q / scale が最大値をわずかに超えるだけなら約 1e290 以上) で起きる (`qgamma(-1e308, 1e308, scale = 1e-308, lower.tail = FALSE, log.p = TRUE)` の真の値は約 3.146、`pgamma(1.8, 1e308, scale = 1e-308, lower.tail = FALSE, log.p = TRUE)` は約 -2e307) | **R:** Inf、-Inf<br>**rStats.js:** NaN (計算しない。標準化した x が double の範囲の外にある。以前は誤った 1.797 と -Inf、Issue #368)。scale >= 1 なら分位点は R と同じく Inf |  |
| D0419 |  | r が非正規化数 (約 5.6e-309 未満で、1 / r が溢れる) の `pgamma(Inf, shape, rate = r)` | **R:** NaN<br>**rStats.js:** 1 (定義により P[X ≤ Inf] = 1) |  |
| D0420 |  | 0 < q / s < 1 の `pgamma(q, Inf, scale = s)`、つまり 0 < q < 2 の `pchisq(q, Inf)` (質量がすべて +Inf にある) | **R:** NaN<br>**rStats.js:** 極限値: 下側 0、上側 1 (ほかの有限の q で R が返す値と同じ) | R: R 本体 |
| D0421 |  | `df(0, df1, Inf, ncp, log = TRUE)` | **R:** 線形の値の対数にならない (ncp = 0 で −1.386。線形の値は 1)<br>**rStats.js:** 線形の値の対数 |  |
| D0422 |  | 答えが丸めで 0 になる、df2 = Inf の `qf` | **R:** 2e-130 のような意味のない値。log p = -1e-300 で Inf<br>**rStats.js:** 分布関数で確認した値 |  |
| D0423 |  | 整数 k の少し下の q (k − 1e-7 ≤ q < k − 1e-9 max(1, k)。k < 100 の場合だけ) の `pgeom`・`pnbinom`・`ppois`・`pbinom`・`phyper`・`pwilcox`・`psignrank` と `ansari.test` の正確分布 (`pgeom(0.99999999, 0.5)`) | **R:** floor(q + 1e-7) = k なので P[X ≤ k] (0.75)。密度関数はこの q を整数でないとみなす (`dgeom` は 0)<br>**rStats.js:** P[X ≤ k − 1] (0.5)。q 以下の最大の整数 |  |
| D0424 |  | R にない分布 | は extraDistr の名前と母数を使います。`darcsine`・`parcsine`・`qarcsine`・`rarcsine` (extraDistr に無い) はベータ(1/2, 1/2) を (a, b) に移したものです。b − a が溢れる場合 (a = -1e308、b = 1e308) は、半分にした尺度で計算します。無限大の形や位置の母数は極限として扱います。extraDistr の式はその端で NaN や外れた値を返します (`qkumar(0, Inf, 1)` は extraDistr で 1、ここでは 0)。x と無限大の位置が同じ符号の無限大 (`plaplace(Inf, mu = Inf)`) では極限が定まらないので、extraDistr と同じく NaN です。`qinvgamma` は `dinvgamma`・`pinvgamma` と同じく alpha <= 0 で NaN を返します (extraDistr の`qinvgamma` は alpha を確かめません)。乱数は分位関数に合わせます。無限大の形状パラメータ a・alpha は極限(`rkumar` は 1、`rpareto` は b、`rinvgamma` は 0。extraDistr と同じ) で、`rkumar`・`rpareto` の b と`rinvgamma` の beta が無限大なら、密度・分布・分位関数と同じく NaN です (extraDistr は 0 か Inf)。乱数はextraDistr と同じ数だけ引きます。`rlaplace` も同じく、無限大の mu は極限 mu (extraDistr と同じ)、sigma = Inf は符号に応じた極限 -Inf か Inf です (extraDistr、`qlaplace` と同じ。mu も無限大なら NaN)。extraDistr が引く指数乱数と一様乱数は引きます。sigma = Inf の Laplace 分布は、正規・ロジスティック・コーシー分布と同じく極限として扱います。有限の x で密度 0、確率 1/2 (extraDistr と同じ) で、x か mu が無限大なら NaN です。`rtriang` の端点が無限大なら `qtriang` と同じく NaN です (extraDistr は b = Inf で c が有限なら Inf)。extraDistr が引く 2 個の一様乱数は引きます。 | 乱数; R: extraDistr |
| D0425 |  | `distSummary` | の決まり: 存在しないモーメントは NaN、無限のモーメントは Infinity。離散分布で等しい最大が 2 つあれば大きい方を最頻値とし、密度の最大が一意でなければ NaN です。 |  |
| D0444 |  | `phyper`・`qhyper` | は、確率の和に数秒より長くかかる大きさでは、和をとる前に RangeError を投げます (分布関数は不正なパラメータで NaN を返す、の例外です。これらは正しいパラメータです)。和は台を 1 つずつ進み、項の数は標準偏差 sigma の数倍です。`phyper` は正規近似から項の数を見積もります。平均から u 先で始まる裾で約 sqrt(u^2 + 83 sigma^2) - u (83 = 120 ln 2。項が和の 2^-60 を下回るところ)、平均から 1 以内では両方の裾、台の端までの距離が上限です。これが 2^26まで (5〜8 秒ほど。sigma で中央 3.7e6、少し外れて 7.4e6、遠い裾ではもっと大きくてよい) です。`qhyper` は sigma が2^21 まで (5 秒ほど。探索で分布関数を数回計算する) です。m = n = k なら `phyper(5e14, 1e15, 1e15, 1e15)` (sigma 1.1e7、以前は 40 秒ほど) は RangeError、`phyper(5e12, 1e13, 1e13, 1e13)` は 1.3 秒です。台の端、二項分布の極限、p = 0と 1 は今までどおり値を返します。R の `phyper` は double の項をゆるい打ち切りで足します (1e15 の中央で 1.0 秒、1e13 で1.8e-11 ずれる: 0.5000001784124118 に対し 0.5000001783941305)。R の `qhyper` は時間が m + n に比例します (m = n = k = 1e7 で 0.7 秒)。2147483647 を超えるパラメータで `qhyper` の逆関数を使う `rhyper` には上限がありません。 | 乱数; R: R 本体 |
| D0463 |  | `rsignrank` | は、丸めた n が 2^27 以上なら、乱数を引く前に "n must be less than 2^27 (134217728)" を投げます (#407)。順位ごとに一様乱数を 1 個引くので、2^27 で約 4 秒 (L'Ecuyer-CMRG で 8 秒) かかります。上限は `dsignrank` の定義域と同じです。R は 2147483647 まで回し (約 1 分)、整数の範囲を超えると乱数を引かずに 0 を返します。 | 乱数 |
| D0474 |  | 非心の `pbeta` | は、台の端より先にパラメータを確かめます。負の形状、負または無限大の ncp は NaN です (R は q <= 0 や q >= 1なら 0 か 1 を返し、非心でない `pbeta` は NaN)。形状 0 (点質量) は、R と同じく端の値を返します。 | R: R 本体 |
| D0475 |  | `qnbinom` | は、`dnbinom`・`pnbinom` と同じく、負の size や mu で NaN です (R の `qnbinom` は、それを確かめる前に mu = 0 やsize = 0 で 0 を返す)。 | R: R 本体 |
| D0476 |  | `qgamma`・`qchisq` | は、密度や分布関数と同じく、負の形状や自由度、0 以下の scale で、p = 0 と 1 でも NaN です (R はそこで0 と Inf を返す)。 | R: R 本体 |
| D0477 |  | `qgeom` | は、ほかの離散分布の量子関数と同じ許容幅 (p に相対 8ε、log 尺度で 2ε) を、それが 1 段の半分未満のときだけ使い、それ以外は与えられた p に対して厳密な答えを返します。`qnbinom` の size = 1 と一致します。R の閉じた式は log の比から 1e-12を引くので、跳びより相対 1e-12 まで上の p で y − 1 を返します。`qgeom(0.7500000000000866, 0.5)` は R で 1 ですが、P[X <= 1] = 0.75 < p です (ここでは R の `qnbinom(p, 1, 0.5)` と同じ 2)。`qgeom(0.8757104766401955, 1.1843097327690854e-6, lower.tail = FALSE)` は R で 112065 です (p は `pgeom(112064)` で、ここと R の `qnbinom` は 112064)。 | R: R 本体 |
| D0478 |  | `phyper`・`qhyper` | は、台が 2^53 を超えると NaN です。裾の和は整数を 1 つずつ進むので、そこでは進まなくなります(`phyper(5e16, 1e17, 1e17, 1e17)` は終わらなかった)。2^53 未満では時間が標準偏差に比例し、上限があります (RangeError。D0444 を参照)。同じく、m + n が double で厳密でないとき、`dhyper`・`phyper`・`qhyper` は台の中で NaN です (`dhyper(0, 1, 1e16, 1e16)`:母集団 1 + 1e16 が k = 1e16 に丸まり、R は x = 1, 0 で 1, 0 を返す)。台の端と二項分布の極限 (k / (m + n) が 2^-60 未満) は値を返します。 |  |
| D0479 |  | `dwilcox`・`pwilcox`・`qwilcox` | は、mn が 2^53 を超えると NaN です。統計量は 0..mn の整数をとり、そこでは整数がすべてはdouble で表せません (上の `phyper` と同じ)。表は、項が 1 つでも min(m, n) 回の段で作るので、`dwilcox(0, 1e12, 1e12)` は50 分ほどかかるところでした。判定は厳密な積で行います。m = 3、n = 3002399751580331 (mn = 2^53 + 1 で、double では 2^53 に丸まる) も NaN です。同じく **`dsignrank`・`psignrank`・`qsignrank`** は、n(n + 1)/2 が 2^53 を超える n ≥ 2^27 で NaN です (R の `psignrank(5, 134217733)` は 2 分で終わらなかった)。 |  |
| D0897 | 1.29.0 | qsmirnov の p = 0 と、P(D < 台の最大値) を超える p | (p = 1 を含む) は、台の最小値と最大値を返します。R は片側の統計量の 0 で -1、それを超える p で Inf を返します (p = 1 では警告つき、同点があると "no non-missing arguments to min")。答えの候補は、`z` に同点があっても R と同じく格子 i/m - j/n の全体です (1.34.1 から。それまでは z のもとで D が取りうる値だけ)。 | R: R 本体 |
| D0900 | 1.29.0 | pbirthday と qbirthday | は、3 人以上の一致では既定で R の近似 (ヘルプにない式を R の出力から特定: 1 - exp(-n^k e^(-n/c) / (c^(k-1) k! (1 - n / (c (k + 1)))))) を、`exact: true` で正確な確率を返します (ヘルプにある 4 人と10 人の正確な値 187 と 1181)。 | R: R 本体 |
| D0951 | 1.34.0 | `qmvnorm` と `qmvt` の `tail` の既定 | は "both.tails" です。mvtnorm の既定は "lower.tail" です。互換性のために残しています (変えると既存の呼び出しの結果が変わります)。R の既定にするには `tail: "lower.tail"` を渡します。 | R: mvtnorm |
| D0952 | 1.34.0 | `pmvnorm`・`pmvt`・`qmvnorm`・`qmvt` の `maxpts` | はランダムシフト 1 つあたりの最大点数です (12 シフト。既定は約 83,000 で総数 1e6)。mvtnorm の `maxpts` は関数値の総数の上限です (既定 25,000)。同じ数なら rStats.js の予算は 12 倍です。 | R: mvtnorm |
| D1003 | 1.34.1 | q が 1 を超える psmirnov(exact = FALSE) | 統計量は 1 を超えないので、下側確率は 1、上側確率は 0 です。R も rStats.js も同じです (大きさ 10 と 10 で、q = 1 では 9.08e-5、それより上は 0)。Kolmogorov の極限はその先も続きます (z = √(m n / (m + n)) q = 2.4 で 2.0e-5)。違いはありません。1.52.1 より前のこの項目は、R の誤りとしていました。 | R: R 本体; R の誤り: 誤りではない |
| D1136 | 1.35.1 | extraDistr の分位点関数で [0, 1] のすぐ外の値のとき | (`qkumar`、`qlaplace` などすべて, 1.35.1): extraDistr は −1e-300 (または 1e-300 の log p) を台の端として扱い (`qkumar(-1e-300, 260.5, 0.0022, lower.tail = FALSE)` は 1、`qlaplace(1e-300, -19.4, log.p = TRUE)` は Inf)、一部では警告も出ます。rStats.js は R 自身の分位点関数と同じく NaN を返します。 | R: extraDistr |
| D1421 | 1.35.1 | pbvnorm・gammainc・pbirthday・qbirthday の欠測の引数 | (`pbvnorm`・`gammainc`・`pbirthday`・`qbirthday`、1.43.0): rStats.js は NaN を返します。R の d・p・q 関数が欠測の引数に返すのと同じです。mvtnorm の `pmvnorm` は止まり("'lower' not specified or contains NA"、相関が NA なら "missing value where TRUE/FALSE needed")、pracma の `gammainc` も止まり("All arguments must be real numbers.")、R の `pbirthday` と `qbirthday` は人数や確率が欠測なら止まります ("NA/NaN argument"、"missing value where TRUE/FALSE needed")。experiments/fuzz1351-na-elem.R (1.43.0)。 | 特殊関数; R: mvtnorm, pracma |
| D1623 | 1.49.2 | 半正定値でない行列 | (`pmvnorm`、`pmvt`、`qmvnorm`、`qmvt`, 1.49.2): 最小の固有値が −0.005 (k − 1) を下回ればエラーです。それ以上なら、特異な行列を数桁に丸めたものとみなし、元の行列の確率を返します (ある例で 0.94378。mvtnorm は 0)。下限が上限より大きいときは 0 です。mvtnorm は止まります。 | R: mvtnorm; 報告: R107 |
| D1676 | 1.49.2 | `psmirnov`・`qsmirnov`・`rsmirnov` の `z` の欠測値 | : エラーです。R の `psmirnov` は値とみなして数を返します。 | 乱数; R: R 本体; 報告: R099 |

<a id="design-choice-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0396 |  | 添字は 0 始まりです | `sampleInt(n)` は 0..n-1 の値を返します (同じ乱数列から得た R の`sample.int()` から 1 を引いたもの)。`qr()` と `chol(x, { pivot: true })` の `pivot` も 0 始まりです。`sample(array, ...)` は R と同じく要素を返します。 | 全般 (ライブラリ全体); R: R 本体 |
| D0398 |  | 分布のパラメータ | は R と同じくリサイクルします (`r` の関数と `d`・`p`・`q` の関数、1.48.0 から。D0612)。第 1 引数の後に並べるか、オプションのオブジェクトで渡します。1 つのパラメータの位置にオブジェクトを置く `pt(-1, { df: 5 })` は TypeError です (1.49.2)。`setSeed` の後に 1 つずつ引く乱数は、R のリサイクルと同じ順で乱数列を消費するので、結果は R と同じです (例: [B1](#example-b1))。 | R: R 本体 |
| D0426 |  | `sample` | `setSeed(seed)` のあとに任意の `r*` 関数や `sample` を呼ぶと、R の `set.seed(seed)` と同じ乱数列が得られます。離散値、`sample`、消費する一様乱数の個数は完全に一致します。連続値は 1e-13 程度(最大 1e-12) まで一致します。`Math.log`、`Math.exp`、`Math.pow`、`Math.tan` の最後のビットがV8 と glibc で異なるためです。 | R: R 本体 |
| D0427 |  | n min(p, 1 - p) >= 30 (アルゴリズム BTPE) の `rbinom` は、R の乱数列と一致しません | R の rbinom.c の最後の受理判定は、log ix! と log (n - ix)! の Stirling 補正を、引くべきところで足しています (n = 60 で確率比の対数が最大 0.013 ずれる)。rStats.js は正しい符号を使うので、受理・棄却が変わる抽出があり、そこから先の乱数列が R とずれます(`set.seed(439); rbinom(1, 10000, 0.5)` は R が 5023、rStats.js が 4879)。`rmultinom` の二項乱数も同じコードを通ります。 | R: R 本体 |
| D0428 |  | 片方の shape が巨大で、もう片方が 1e32 以下 (2ab が溢れる) の `rbeta` は、R の乱数列と一致しません | R はそこで平均を返します(`set.seed(12); rbeta(5, 1.1, 1e308)` は 1.1e-308 が 5 個。変動係数は 0.95 なのに)。rStats.js は小さい方の shape m のGamma(m) の乱数 G を引いて G / (G + B) を返します (double の精度でベータ乱数そのもの)。そのため、そこから先の乱数列がR とずれます。両方の shape が 1e32 を超えるときは、R と同じく R の乱数列のまま平均を返します。 | R: R 本体 |
| D0429 |  | p が 1.1e-16 未満の `rbinom` | (1 − p が 1 に丸まる): R の逆変換は (1 − p)^n = 1 から始まるので、成功の確率 n p (最大 1e-7) があるのに、どの抽出も 0 になります。rStats.js は exp(n log1p(−p)) から始めます。どちらも 1 回の抽出に一様乱数を 1 個使うので、乱数列は R のままです。一様乱数が exp(n log1p(−p)) を超えたところで、R が 0 のところ 1 を返します。 | R: R 本体 |
| D0430 |  | `qnorm` | 基準は x86_64 版の R です。arm64 版は積和演算を融合 (FMA) するため、`qnorm` の最後のビット、ひいては正規乱数の値が変わります。`set.seed(42); rnorm(3)[2]` は x86_64 で -0.56469817139608869、arm64 で -0.5646981713960888 です。JavaScript には FMA がないので、rStats.js は x86_64 の R と一致します。 | 確率分布; R: R 本体 |
| D0431 |  | `setSeed` | R の RNG の種類のうち、一様乱数の生成器 `"Mersenne-Twister"` (既定) と `"L'Ecuyer-CMRG"`、正規乱数の種類 `"Inversion"`、sample の両方の種類 (既定の `"Rejection"` と `"Rounding"`) に`RNGkind({ kind, sampleKind })` で対応しています。R の `set.seed(seed, kind, sample.kind = ...)` は`RNGkind({ kind, sampleKind })` のあとに `setSeed(seed)` を呼ぶのと同じで、同じ状態になります(R も内部で同じことをしています)。`setSeed` 自体は seed だけを受け取ります。L'Ecuyer-CMRG の生成器を、使わないバンドルに含めないためです。`RNGkind` は R の文字列ベクトルではなくオブジェクト(`{ kind, normalKind, sampleKind }`) を返し、`"Rounding"` を選んでも警告は出ません。 | R: R 本体 |
| D0432 |  | `getRandomSeed` | `getRandomSeed()`/`setRandomSeed()` は R の `.Random.seed` と同じ整数を使います。種類のコード(`10403`、Rounding では `403`、L'Ecuyer-CMRG では `10407`) に続いて、Mersenne-Twister では 625 個、L'Ecuyer-CMRG では 6 個の整数です。R が黙って時計から seed を取り直す場合 (対応していない種類のコード、seed が範囲外か最初の 3 つがすべて 0 の L'Ecuyer-CMRG の状態)、`setRandomSeed` はRangeError を投げます。`nextRNGStream` と `nextRNGSubStream` も同様です (R は確認せずに無意味な状態を計算します)。 | R: R 本体 |
| D0433 |  | `rmultinom` | `rmultinom` は R の K × n 行列ではなく、長さ K の配列 n 個からなる配列を返します。 |  |
| D0434 |  | `r2dtable` | `r2dtable` は R の行列のリストではなく、表 (行の配列) の配列を返します。 | R: R 本体 |
| D0447 |  | `seq`・`approx`・`spline`・`sampleInt` の出力の長さには上限を置きません | (`rnorm` などの乱数の関数と同じ)。長さは呼び出し側の指定どおりで、時間とメモリは長さに比例します (`seq(0, 1e7)` で 0.46 秒、n = 1e7 の `approx`・`spline` で2.7 秒・1.5 秒、`sampleInt(1e7)` で 4.9 秒。R の `sample.int(1e7)` は 5.05 秒)。JavaScript の配列に入らない長さ(約 1.3e8 個) はエラーになります (`seq(0, 2e8, by: 1)` は 11.5 秒ほどかかってから "Invalid array length")。R は確保できる長さなら受け付けます。 | 線形代数, 数値計算; R: R 本体 |
| D0459 |  | `nextRNGStream` | は、`setRandomSeed` が復元できる L'Ecuyer-CMRG の種別コード 10407 と 407 だけを受け付けます (R は末尾が 07 のどのコードも受け付ける)。 |  |
| D0460 |  | 分布を定義しないパラメータの乱数 | は、R が乱数を引くか 0 を返すところで NaN を返します: 負 (または NaN) の shape と scale 0 の`rgamma`・`rweibull`、負の scale の `rlogis`。R が引く一様乱数は同じく引くので、呼び出し後の乱数の状態は R と同じです。 |  |
| D0461 |  | `setRandomSeed` | は、Mersenne-Twister の状態で、位置が負・整数でない・2^31 − 1 を超える (R の整数の `.Random.seed` も持てない) もの、状態語が 32 ビット整数でないものを拒否します。R は負の位置をそのまま受け取り、最初の乱数でその位置の欄自体を状態語として読みます。位置 0 と 624 を超える位置は、R と同じく次の乱数で再生成します。 | R: R 本体 |
| D0462 |  | `rwilcox` | は、R で順位の配列の確保に失敗する場合に "m + n must be at most 2147483647" を投げます。また、n が2^24 を超えると、乱数を引く前に "n must be at most 2^24 (16777216)" を投げます。2 番目の標本の順位 1 つにつき一様乱数を1 つ引くためです (以前は n = 2^24 + 5 で 1 個 3.4 秒。m = 1e9、n = 2^24 では 13 秒)。R は n を整数の範囲まで受け付けます(n = 1e7 で 1 個 4.8 秒)。順位が全部で (m + n) 2^24 個を超えるときは、m + n 個の順位の配列 (以前は 1 個につき最大 8 GB)の代わりに、引いて入れ替わった位置だけを Map に持ちます。乱数と値は配列のときと同じです。 | R: R 本体 |
| D1141 | 1.35.1 | scale が負のときの rlogis | (`rlogis`, 1.35.1): R は鏡像である location + scale · logit(u) を生成しますが、R の dlogis、plogis、qlogis は NaN です。rStats.js は密度と同じく NaN を返します (一様乱数の流れは同じです)。 |  |
| D1142 | 1.35.1 | scale が 0 のときの rweibull | (`rweibull`, 1.35.1): R は形状が何であっても 0 を返します。分布を定めない形状 0 のときも同じです。rStats.js は形状が正でないとき NaN を返します。 | R: R 本体 |
| D1143 | 1.35.1 | df が NaN、または n が正の個数でないときの rWishart | (`rWishart`, 1.35.1): R は df が NaN のとき NaN の行列を返し、n = 0、−1、NA、NaN のときは (乱数を使って) 行列を 1 つ返します。rStats.js は df が NaN のとき停止し ("inconsistent degrees of freedom and dimension"、次元より小さい df と同じ)、n = 0 では行列を返さず、それ以外では停止します。 | R: R 本体 |
| D1238 | 1.35.1 | sd が負のときの正規乱数 | (`rnorm`、`arimaSim`; 1.35.1): どちらも NaN です。R は "NAs produced" と警告しますが、rStats.js の生成器は警告を出しません。 | 時系列 |

<a id="design-choice-special-functions"></a>

### 特殊関数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0445 |  | `besselJ`・`besselY`・`besselI`・`besselK` | は、結果の対数の上界・下界で決まらず (結果が範囲を大きく超えるときはすぐに Inf か 0 を返す)、連分数か漸化式に数秒より長くかかる大きさでは、計算の前に RangeError を投げます。J とY: 漸近展開の外で x が nu より大きいとき、連分数は約 x - nu 項で、2^25 項までです (`besselJ(1e7, 2e5)` は 9.8e6 項で1.6 秒。`besselJ(1e8, 2e6)` は以前はループの上限 1e8 項まで回った)。転回点の近く (x が nu よりわずかに小さい) では漸化式が約 nu 回で、J は 2^31 回まで (1 回 5 ns ほど。`besselJ(1e8 - 1, 1e8)` は 0.5 秒)、Y が要るとき (`besselY` と、負の整数でない次数の `besselJ`) は 2^28 回まで (1 回 45 ns ほど) です。I と K: K の前進漸化式が約 nu 回です。2^28 回を超えるときと、I_(nu+1) / I_nu の連分数が 1e6 項で収束しないとき (x が約 5e10 より大きい) は、次数が 1000 を超えればDebye の一様漸近展開 (u1〜u4。相対誤差は指数 nu eta - x の eps 倍ほど) で求めます (`besselK(3e9, 3e8, expon.scaled = TRUE)` は当初 4.4 秒かけて Inf、その後 #492 までは RangeError だった)。そこで RangeError が残るのは、この指数の項が 2^26 を超え、結果が範囲内のときだけです (nu が 2^28 を超え、x が 0.66 nu に近いときの scaled でない I と K)。R の `besselJ` は nu = 1e6 ほどから警告付きで0 を返し、R の `besselY` はそこでも速く計算します。x が大きい漸近展開 (x が nu の約 90 倍より大きい) では、位相の補正 nu^2 / (2x) が 2^26 を超えると、J と Y は計算の前に RangeError を投げます。double で作るとこの補正の誤差はその約 1e-16 倍で、約 1e13 を超えると結果の桁が残りません (`besselJ(1e200, 1e154)` で 5e107。上限の下では相対誤差は1e-9 程度まで)。R はそこでは警告付きで NaN を返します (nu が 1e7 を超えるとすべて。#490)。 | R: R 本体 |

<a id="design-choice-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0397 |  | 行列の `cor` | は、列の自分自身との相関が定義されない対角を NaN にします。定数の列 (0/0) と、`use: "everything"` で欠測値を含む列です。R は列の中身によらず対角をすべて 1 にします (`cor(cbind(c(1, 1, 1), c(1, 2, 3)))` の [1, 1] が 1)。それ以外の対角は R と同じく 1 です。 |  |
| D0400 |  | `var` は `variance` という名前です | JavaScript では `var` を名前に使えないためです。 |  |
| D0503 |  | `blandAltman` | (BlandAltmanLeh の `bland.altman.stats`) のフィールド名は camelCase です (`meanDiff`、`lowerLimit`、`upperLimit`、`criticalDiff`、`based.on` は `n`)。区間はベクトル `lines`・`CI.lines` ではなく組 (`meanDiffConfInt`、`lowerLimitConfInt`、`upperLimitConfInt`) で返し、完全な組 (`groups`) は返しません。完全な組が 2 未満、無限大の値、[0, 1] の外の水準はエラーです (R は NA や NaN の限界を返し、1 つ目では警告 "less than 2 data pairs after deleting NAs" を出す)。オプション `ciMethod: "exact"` はパッケージにありません: 非心 t 分布による一致の限界の正確な区間(Carkeet 2015) で、小さい n ではパッケージの `limit ± t sqrt(3 s²/n)` より広くなります (n = 17 で 3%、n = 10 で 6%、n = 2 で 2 倍)。2 つの測定法が同一 (s = 0) なら、水準 1 でもすべての区間が点 d̄ です (R はそこで NaN)。R の `sd()` がオーバーフロー・アンダーフローする 2^±500 程度以上のデータでは、2 の冪で割ったデータの結果にその冪を掛けた値を返します。 | 一致度・信頼性・因子分析; R: BlandAltmanLeh |
| D0504 |  | `mcreg` | (mcr の `mcreg`) は 1 つの関数で、オプションは camelCase、`alpha` の代わりに `confLevel` (= 1 - mcr の`alpha`) です。結果は `intercept` と `slope` を `{ estimate, se, confInt }` (mcr の `@para`) として持ち、`xmean`、`weights` (`@weight`)、`jackknife` (`@B0jack`、`@B1jack`)、`bootstrap` (`@B0`、`@B1`、`@sigmaB0`、`@sigmaB1`、`@glob.sigma`、`@nsamples`)、Passing-Bablok では mcr の `calcCUSUM` の統計量を `cusum` (`nPos`、`nNeg`、`maxCusum`。累積和の列は返さない) として持ちます。既定の区間は mcr の 999 個の再標本による乱数のブートストラップではなく`"analytical"` (重みつき Deming では `"jackknife"`) です。`rngSeed` を与えたブートストラップは、同じ `rng.seed` のmcr と同じ再標本 (R の乱数列) になり、与えなければ現在の乱数列から引きます。mcr のすべての方法があります (1.35.0 から `LinReg`、`WLinReg`、`nBins` つきの `PaBaLarge`、`PBequi`、`TS` も)。`PBequi` と `TS` は mcr の解析的な区間 (Dufey 2020) も持ち、既定の区間です。`xmean` は mcr の「重心」(@xmean、分散が最小になる x)、再標本の `sigmaIntercept`・`sigmaSlope` は解析的な標準誤差です。ブートストラップ t 区間は入れ子の再標本のときだけです。測定法や標本の名前はありません。Passing-Bablok の奇数位置の傾きは dy/dx そのものです (mcr は tan(atan(dy/dx)) で数 ulp ずれ、1 が0.99999999999999989 になる)。傾きがちょうど 1 のとき、これで CUSUM が変わることがあります。mcr では直線上の点の残差がごく小さい正の数になり、ここでは 0 です (x = 1..6、y = 1..5, 6.5 で、直線より上の点が mcr では 6 個で最大値 0、ここでは1 個で 0)。Passing-Bablok の区間が定まらないとき (点が少ない。n <= 4 では常に) は mcr と同じく限界を -Inf と Inf にし、警告を出します (mcr は出さない)。Deming の共分散が 0 のデータはエラーです (mcr は NaN)。組が 2 以下、x か y が一定、無限大の値、Passing-Bablok での負の値、重みつき Deming での正でない値もエラーです (mcr の制限を rStats.js のメッセージで)。Passing-Bablok の 1e-12 の同順位の規則は 2 の冪で正規化したデータに適用します (同順位は同じ。mcr の規則は最大の倍精度数の近くでオーバーフローする)。重みつき Deming は mcr と同じく止めます (絶対的な閾値、`iterMax`、mcr の綴りのままの警告 "no konvergence after ... iterations")。そのため、データの単位に対して厳密には不変ではありません。 | 一致度・信頼性・因子分析; R: mcr |
| D0775 | 1.18.0 |  | 値だけを返し、図は描きません。`qcc.options` はありません (d2・d3 は qcc の表、連の長さは `runLength`)。行列は行の配列で、欠測は `null` か `NaN`。管理限界は `{ lcl, ucl }` で、要素が 1 つか、群ごとに 1 つです。 | R: qcc |
| D0776 | 1.18.0 |  | NA の統計量は `beyondLimits` と `violatingRuns` に入れません (qcc は両方に NA を入れます)。 | R: qcc |
| D0777 | 1.18.0 | `processCapability` | qcc と同じにしたこと (意図的): 群の大きさが 25 を超えると xbar 管理図の既定は知らせなく RMSDF に変わり、R 管理図の限界はNA (d2・d3 の表がそこで終わる)。p 管理図は群の大きさが揃っていても群ごとの管理限界。`processCapability` は Cp_l と Cp_u の区間に片側の分位点 qnorm(conf) を使い、規格の片方が欠けると Cp・Cp_k・Cpm は NaN、1e-4 未満の期待割合は 0 と報告します。 | R: qcc |
| D0778 | 1.18.0 | `qccOverdispersionTest` | qcc は群の大きさが揃った p 管理図の確率限界で失敗します ("dims [product 2] do not match ...")。rStats.js は求めます。`qccOverdispersionTest` は p 値をそのまま返します (qcc は有効 5 桁に丸めます)。 | R: qcc |
| D0779 | 1.18.0 | `qtukey` | R 管理図の確率限界と OC 曲線は自由度 Inf の `qtukey` / `ptukey` を使い、R のものより正確です (R はそこで最大 2.5e-7 ほどずれます)。 | R: R 本体 |
| D0780 | 1.18.0 | `mqcc` | `mqcc` は共分散行列が特異ならエラー ("the covariance matrix is singular") です。 |  |
| D0781 | 1.18.0 | `mqcc` | 大きさが 1 から遠いデータ (1e±150 程度より先) でも、rStats.js は R が崩れる所で正確です。`mqcc` は変数ごとに 2 のべき乗で割ります (R は 1e300 で統計量が NaN、1e-300 や 1e400 離れた変数では `solve` が特異と報告します)。`qccOverdispersionTest` は計数を割ります (R は 1e200 で Inf、1e-200 で 0)。`ewma` の管理限界は 1e-300 でも正確です (R は 33% ずれます)。 | 線形代数; R: R 本体 |
| D0782 | 1.18.0 | `ocCurves` | `ocCurves` は、格子が 1e6 点を超える c・u 管理図を断ります (R は確保しようとします。中心線が 1e9 なら 1e9 点)。 |  |
| D0783 | 1.18.0 | `medianChart` | `medianChart` は R にはありません。ReactiveStat のメディアン管理図で、JIS の係数を使います。群の大きさが揃わなければエラーです。 |  |
| D0895 | 1.29.0 | xtabs の文字列の列の水準 | は、rStats.js のほかの因子と同じく符号位置の順です。R はロケールの順に並べます (大文字と小文字の混在や ASCII 以外の文字で違います)。 |  |
| D0940 | 1.33.0 | medpolish | の maxiter 0 は反復しません (R は "1:0" で 2 回まわる)。naRm false での欠測は明確な誤りです (R: "missing value where TRUE/FALSE needed")。経過は返します (R は印刷)。**line** の iter は正の整数です (R は 1 未満で median(y) と傾き 0、2.5 は切り捨て)。 | 回帰; R: R 本体 |
| D1148 | 1.35.1 | n が 1 未満の density | (`density`, 1.35.1): rStats.js ではエラーです ('n' must be a positive number)。R は max(n, 512) 点で推定し、ceiling(n) = 1 点を返します。 |  |
| D1180 | 1.35.1 | (0, 1) の外の qcc の信頼水準 | (`qcc` とそのほかの管理図, 1.35.1): rStats.js ではエラーです (qcc のヘルプ: 0 から 1 の間)。qcc は 0 未満では停止し、1 を超える値はシグマの個数として扱います (限界の関数の conf で、ヘルプに反します。np 管理図は異なります)。限界を与えていて水準を使わない場合も同じです。 | R: qcc |
| D1181 | 1.35.1 | 行列での 2 未満または整数でない群のサイズ | (sizes または newsizes を指定する `qcc`、`cusum`、`ewma`; 1.35.1): rStats.js は停止します ("sizes must be positive integers"、または sigma を推定する場合は "group sizes must be larger than one")。qcc はそこで d2、d3、c4 を読みます (NA、または整数部での表の値: サイズ 3.2 では sigma が 0)。 | R: qcc |
| D1182 | 1.35.1 | xbar.one 管理図の k | (`qcc`, 1.35.1): rStats.js の k は MR 推定の移動範囲の長さです (sd.xbar.one の k。2 以上の整数、そうでなければエラー)。qcc の qcc() は k を使いません (どの k でも k = 2 の推定)。 | R: qcc |
| D1184 | 1.35.1 | 1 つの数として与えたサイズ | (`qcc`、`qccOverdispersionTest`; 1.35.1, 文書化済み): p、np、u 管理図の newsizes は、sizes が 1 つの数のとき sizes が既定になり、newdata なしの newsizes は使われず、qccOverdispersionTest の size はすべての群で 1 つの数でもかまいません。qcc は停止します ("sample sizes must be given"、"dims do not match"、"arguments x and size must be vector of same length")。 | R: qcc |
| D1185 | 1.35.1 | 意味のない入力での管理図 | (`qcc`、`cusum`、`ewma`、`processCapability`; 1.35.1): 値のない R または xbar 管理図の群 (qcc の範囲は警告つきで −Inf、rStats.js は NaN、sigma を推定する場合はエラー)、0 未満の std.dev、または 0 以下の nsigmas (qcc の ewma は絶対値をとって限界を入れ替え、その能力指標は NaN または符号が誤り)、1 群の cusum (qcc は 1 つの統計量に 2 つの値、0 と NaN を返す)、群のサイズを超える中心の np 管理図 (そこでは qcc の確率限界、rStats.js は NaN): rStats.js ではエラーまたは NaN です (D0401 と同じ)。 | R: qcc |
| D1186 | 1.35.1 | sizes を指定した、群ごとに 1 つの値の cusum と ewma | : rStats.js は sigma を個々の値の方法 (既定は MR、SD。標準誤差ではサイズを使う) から取ります。qcc は値を xbar 管理図の群平均として扱い、群の方法 (既定は UWAVE-R) を 1 つの値の群に適用します (sigma は 0)。 | R: qcc |
| D1217 | 1.35.1 | 欠測値のある lowess | (`lowess`, 1.35.1): rStats.js ではエラーです。R は NA を平滑化せずに入力を返します。 | R: R 本体 |
| D1423 | 1.35.1 | 欠測を除くと残りが足りない | (`qqline`・`grubbsTest`・`moodTest`・`brunnerMunzelTest`・`cohensD`・`hedgesG`・`blandAltman`・`ns`・`pairwiseTTest`・`pairwiseWilcoxTest`、1.43.0): 欠測を除くと値が 0 個・1 個になる、または標本が空になるとき、R は NA・NaN や意味のない数を返します (すべて NA のデータの `qqline`、1 値の `grubbs.test`、空の標本の `mood.test` と lawstat の `brunner.munzel.test`、effectsize の `cohens_d` と `hedges_g`、組が 2 つ未満の BlandAltmanLeh、1 値の `ns`、群が 1 つしか残らない `pairwise.t.test` と `pairwise.wilcox.test` の空の表)。rStats.js は、欠測のない同じデータと同じくエラーで止まります (D0401)。experiments/fuzz1351-na-vec.R (1.43.0)。 | 一致度・信頼性・因子分析, 効果量・検出力・標本サイズ, 検定, 多重比較, 平滑化; R: BlandAltmanLeh, effectsize, lawstat |
| D1475 | 1.45.0 | `pretty` と `tabulate` は 2^27 個を超える結果を拒みます | : 確保の前に、`pretty` は "cannot allocate ... values, more than 2^27 (134217728): use a smaller 'n'"、`tabulate` は "cannot allocate a table of ... bins, more than 2^27 (134217728)" (`nbins`、または `nbins` がないときの最大の bin) を投げます。それを超える配列はプロセスごと落としていました(V8 の "invalid table size"・heap out of memory: `pretty(x, { n: 2147483647 })`、`tabulate([1], 2147483647)`)。R はメモリで止まり ("cannot allocate vector of size 13.9 Gb" と "8.0 Gb")、それより下では同じ値です (`pretty(c(0.3, 9.6), n = 1e6)` は930001 個; experiments/cs145-lib/p1-crash-arraylen.txt)。 | R: R 本体 |
| D1494 | 1.46.0 | qccGroups の NaN のサンプルの id | (`qccGroups`、1.46.0): 欠測の id (`null`・`undefined`・NaN) の観測値は、`qcc.groups` のR の NA と同じく除きます。R は NaN の id (NA ではない R の NaN) を "NaN" という名前の 1 つのサンプルにし、最後に並べます。JavaScript では欠測の数を NaN で書くので、rStats.js は R の NA として読みます (1.44.1 から 1.45.1 までは R の NaN と同じくサンプル "NaN" にし、`null` は除いていました)。experiments/levels146/09-fixes/04-qcc-groups.txt。 | R: qcc |
| D1680 | 1.49.2 | 丸めの範囲で境目にある値 | : `quantile` の type 1〜3 (`quantile(1:100, 0.07, type = 1)` は R で 8、rStats.js で 7)、`boxplotStats` (ひげの限界の上の値は外れ値でない)、階級の数を渡す `cut`、`mean` の `trim` (100 個の 0.29 は両端で 29 個ずつ。R は 28)、中心の上にある管理図の統計量 (`qcc`・`shewhartRules`。連はそこで切れる)、epi の関数のちょうど整数の群の大きさ (切り上げない) は、データの単位によらず厳密な計算と同じに決めます。R は計算した倍精度の値で決まります。 | 効果量・検出力・標本サイズ; R: qcc; 報告: R097 |

<a id="design-choice-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0505 |  | `subset` | は条件を、行ごとの真偽値か行を受け取る関数 (`(r) => r.age >= 20`) で受け取ります。R のような式は書けません。`select` は列の名前の配列です。条件が欠測なら、R と同じく偽として扱います。 |  |
| D0506 |  | `split` | は `Map` を返します (群の並びは R と同じ)。普通のオブジェクトだと、整数のような名前が先頭に並べ替えられてしまうためです。 | R: R 本体 |
| D0507 |  | `aggregate` | が要約するのは数値の列で、関数はどの群でも 1 つの数か、同じ個数の値を返す必要があります (R はリストの列も作ります)。 |  |
| D0508 |  | `pivotLonger` と `pivotWider` | はデータフレームを返します。tidyr の警告は任意の `onWarning` コールバックに渡します (ないときは、`pivotLonger` の警告は `setWarningHandler` の handler に渡します)。`pivotWider` で 1 つのセルに複数の行が当たるとエラーにします (tidyr は警告を出してリストの列を作ります)。`valuesFn` で要約してください。`pivotLonger` で、名前 (`namesTransform` の後) が同じキーに同じ `".value"`の列を 2 回与えるとエラーにします (tidyr はそれぞれに行を作ります。Issue #444)。正規表現 (`namesSep`、`namesPattern`) は JavaScript のものです。`namesSep` が長さ 0 で一致したあとは、stringr の `str_split` と同じく1 文字 (コードポイント) 先から探します。`"A😀B"` を `"(?=.)"` で分けると `""`、`"A"`、`"😀"`、`"B"` です。R 4.5.2 のtidyr 1.3.2 (`gregexpr(perl = TRUE)`) は絵文字の UTF-8 のバイトの途中から探し、`""`、`"A"`、`"😀"`、`""`、`""`、`""`、`"B"` になります (Issue #500)。 | 検定; R: tidyr |
| D0509 |  | `merge` と `cbind` | は列の名前が重なるとエラーにします。R は許しますが、列のオブジェクトでは同じ名前の列を2 つ持てないためです。 | 線形代数 |
| D0649 |  | `subset` | 公開 API は `subset` と `na.action = "fail"` を提供しない。呼び出し前に行を抽出すること。欠測行は除外し、その数を `<k> cases omitted due to missing values` という `warnings` で返す。R はこの文を標準出力に表示するが、rStats.js では選択された API に従って warnings に格納する。 |  |
| D1149 | 1.35.1 | 度数の列での pivotWider の values_fill | (長さの `pivotWider` と valuesFn, 1.35.1): values_fill が整数の列に変換できないとき、tidyr は停止します ("Can't convert from `fill` <double> to <integer> due to loss of precision")。rStats.js の列は数値なので、−1.5 の穴埋めが入ります。 | R: tidyr |
| D1432 | 1.35.1 | 完全な行がない aggregate | (`aggregate`、1.43.0): 式の変数のどの行にも欠測があると、R は止まります ("no rows to aggregate")。rStats.js は行のないデータフレームを返します。experiments/fuzz1351-na-model.R (1.43.0)。 | R: R 本体 |

<a id="design-choice-data-files"></a>

### データファイル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1371 | 1.36.0 | readSas・readXpt | 日付・時刻・日時として読む SAS の書式は SAS 自身の一覧 (DATE・DAY・MONYY・YEAR・WORDDATE・JULIAN・YYQ とNLDATE の系統など、TOD・HOUR・MMSS など、DTDATE・E8601DZ など) で、大文字小文字を問いません。haven が日付とするのはより少なく(DATE、DDMMYY・MMDDYY・YYMMDD の系統、ISO 8601 の日付の書式、WEEKDATE)、小文字の名前は認めず、日時の書式 (秒) の DATEAMPM を日付(日数) として読みます。rStats.js は DATEAMPM を日時として読みます。 | R: haven |
| D1372 | 1.36.0 | readSav・readPor | SPSS の QYR・MOYR・WKYR の書式は日付、YMDHMS は日時、MTIME は時間として、SPSS と同じく変換します。haven は数 (1582-10-14 からの秒、または秒) のまま返します。haven が変換する DATE・ADATE・EDATE・JDATE・SDATE・DATETIME・TIME・DTIME は haven と同じに変換します (日付は 1 日未満の端数を丸めません)。 | R: haven |
| D1373 | 1.36.0 | readSas | sas7bdat の書式は、SAS が名前とは別に持つ幅をつけて返します (`BEST12`・`$6`)。haven は名前だけです (`BEST`・`$`)。haven が書いたファイルは書式全体を名前に持つので、どちらも `DATE9` などを返します。 | R: haven |
| D1374 | 1.36.0 | readXpt | transport ファイルの末尾の空白が、詰め物とも空白の文字列だけの行とも読めるとき、haven と同じく詰め物として読み、rStats.js はそのことを警告で知らせます (haven は何も言わず、その行は失われます)。 | R: haven |
| D1375 | 1.36.0 | readSas・readXpt・readSav・readPor・readXlsx | オプションは名前と A1 の範囲だけを受けます。`colSelect` は列名の並び (haven の`col_select` は位置や tidyselect の補助関数も受けます)、`range` は "B3:E6" か "Sheet!B3:E6" (readxl は cellranger の `cell_rows`・`cell_cols` も受けます)、`colNames` は真偽値か名前の並びです。readXlsx は同じ警告を 1 回だけ返します (R はセルごとに繰り返します)。 | R: haven, readxl |
| D1376 | 1.36.0 | readSav・asFactor | `encoding: "windows-1252"` はすべてのバイトを解読します (TextDecoder の WHATWG の符号化)。haven の iconv はそのコードページが定めない 5 つのバイト (0x81・0x8D・0x8F・0x90・0x9D) を拒みます ("Unable to convert string to the requested encoding")。asFactor は値ラベルのない列にも `levels` を当てます (値、"labels" では何もなし)。haven の as_factor が `levels` を受けるのはラベルつきのベクトルだけです ("Arguments in `...` must be used")。 asFactor は日付・日時の列も因子にします (数を水準に。readDta、1.37.0)。haven の as_factor には Date の方法がありません ("no applicable method")。 | R: haven |
| D1377 | 1.36.0 | readXlsx | list の列のセルはただの値です。日付は 1970 年からの秒 (`dates: "iso"` では ISO の文字列) なので、日付だったことはセルに残りません (R の list は POSIXct を保ちます)。`nMax: 0` で列の型に "skip" があると readxl は止まります ("All columns in a tibble must be vectors")。rStats.js は空のデータを返します。 | R: readxl |
| D1378 | 1.36.0 | readSas・readXpt・readSav | (日本語): 文字コードを宣言しないファイル (transport ファイルはすべて、記録のない SPSS・SAS のファイル) は、文字列のバイトが合う UTF-8・Shift_JIS・EUC-JP のどれかで読み、UTF-8 でないときは警告します。少しの壊れたバイト(文字の途中で切れた文字列など) は U+FFFD として警告し、ほかの文字列はそのまま読みます。`encoding: "auto"` は宣言にかかわらず同じことをします。`encoding` は R・iconv の名前 ("CP932"・"SJIS"・"EUC-JP"・"latin1") も受けます。UTF-8 と宣言しているのに文字列が UTF-8 でないファイル (R が Shift_JIS の文字列から書くもの) は `"auto"` で読み、警告します (`encoding: "UTF-8"` で宣言どおりに読めます)。結果は使った文字コードを返します。haven の read_xpt には encoding がなく (Shift_JIS の文字列は壊れたUTF-8 になります)、haven は宣言のない SPSS・SAS のファイルを windows-1252 で、誤った宣言は宣言どおりに読みます。 | R: haven |
| D1379 | 1.36.0 | readTable・readCsv・readCsv2・readDelim・readDelim2 | `checkNames: false` のとき、R は重なった列の名前をそのまま 2 つ残します(`rowNames` でその名前を指すと "subscript out of bounds" で止まります)。rStats.js の列はオブジェクトのキーなので、2 つ目には`checkNames: true` と同じく ".1" が付きます。 | R: R 本体 |
| D1380 | 1.36.0 | readTable・readCsv・readCsv2・readDelim・readDelim2 | 数の `rowNames` は列の位置 (1 から列の数まで) に限ります。R は 1 未満の数をR の添字として読みます (-1 は最初の列を除いて残る列、0 は誤り)。rStats.js は止まります ("no column")。 | R: R 本体 |
| D1381 | 1.36.0 | readTable・readCsv・readCsv2・readDelim・readDelim2 | 複素数の列 (R の type.convert が "1+2i"・"3i" を変換するとき、または`colClasses: "complex"`) は型が "complex" で、値は R の表示の形の文字列 ("1+2i"・"0+3i") です。JavaScript に複素数がないためです。 | R: R 本体 |
| D1382 | 1.36.0 | readTable・readCsv・readCsv2・readDelim・readDelim2 | (日本語): テキストはバイト列でも渡せます。`encoding` がなければ、合うUTF-8・Shift_JIS (Windows-31J)・EUC-JP のどれかで読み、UTF-8 でないときは警告します。少しの壊れたバイトは U+FFFD としてその行を警告で示し、残りはそのまま読みます。UTF-8 としても Shift_JIS としても正しい短いテキスト (半角カナ) は UTF-8 で読んで警告します。どれにも合わないテキストは windows-1252 で読みます。`encoding` を与えたときも、壊れたバイトは U+FFFD として警告します。`encoding` は R・iconv の名前 ("CP932"・"SJIS"・"EUC-JP"・"latin1") も受けます。結果は使った文字コードを返します。R は `fileEncoding` がなければロケールの文字コードで読み、UTF-8 のロケールでは Shift_JIS のファイルが"invalid multibyte string" で止まります (R 4.6.2)。 | R: R 本体 |
| D1383 | 1.36.0 | readTable・readCsv・readCsv2・readDelim・readDelim2 | (壊れたテキスト): 既定では、R が止まるかデータを失う所で、壊れたテキストを読めるだけ読み、その行を警告で示します。閉じない引用符は文字として読みます (R: 最初の数行にあればデータなし、それより後なら残りのテキストが 1 つの欄に入ります)。`fill` のない短い行は埋めます (R: "line N did not have K elements")。列より欄の多い行は V と位置の名前の列を足します (R は次の行に折り返すか止まります)。最初の数行で名前より欄が多いときも同じです (R: "more columns than column names")。`colClasses` に合わない値は欠測にします (R: "scan() expected ...")。欠けた行名は "NA" に、重なった行名は make.unique と同じく一意にします (R: エラー)。`strict: true` で R と同じ動きになります。R が問題なく読むテキストはどちらでも同じ結果です (R との照合は `strict: true` で行います)。 | R: R 本体 |
| D1384 | 1.37.0 | readDta | : 文字列の末尾の空白を残します。Stata の形式の説明は先頭と末尾の空白に意味があるとしています("Leading and trailing blanks are significant")。haven 2.5.5 は str# の列の末尾の空白を落とします (strL の列では残します)。ラベル (変数・値・データセットのラベル) の末尾の空白は haven と同じく落とします。 | R: haven |
| D1385 | 1.37.0 | readDta | : 左寄せの日付の書式 (`%-td`・`%-d`・`%-tc`・`%-tC`) は Stata と同じく日付・日時として読みます ("-" は表示の寄せだけ)。haven 2.5.5 は数のまま返します。週〜年の書式 (`%tw`・`%tm`・`%tq`・`%th`・`%ty`) と営業日の暦 (`%tb`) はどちらも数のままです (ユーザーの決定、2026-12-08: 月は日ではない)。 | R: haven |
| D1387 | 1.37.0 | readDta | (1.37.0、日本語): 形式 118 より前 (Stata 13 以前) のファイルは文字コードを宣言しません。`/io` のほかの読み込みと同じく、文字列のバイトに合う UTF-8・Shift_JIS・EUC-JP で読みます (Shift_JIS と EUC-JP では警告、どれにも合わなければwindows-1252)。haven は windows-1252 として読むので、haven 自身が version 8〜13 で書いた日本語のファイル (UTF-8 のバイト) は読めず ("Unable to convert string to the requested encoding")、日本語版 Stata の Shift_JIS のファイルは文字化けします。`encoding: "windows-1252"` で haven と同じに読みます。 haven の `encoding` は strL には効きません (何を指定しても UTF-8 として返す)。rStats.js はすべての文字列を同じ文字コードで読みます。 | R: haven |
| D1456 | 1.44.3 | readTable・readCsv・readCsv2・readDelim・readDelim2 | (日本語の数、1.44.3): 数の前後の空白は全角 (U+3000) でもよく、全角の数字・符号・小数点・カンマを ASCII として読むと値がすべて数になる列 (１２３・－５・３．１４) は数値の列にして、その列を警告で示します。R はどちらの列も文字列のままです。 | R: R 本体 |
| D1457 | 1.44.3 | readTable・readCsv・readCsv2・readDelim・readDelim2 | (Unicode の形と文字コード、1.44.3): 見た目が同じで Unicode の形が違う名前とテキスト (macOS の NFD と NFC) は、R と同じく別のままにし、R にない警告を出します。`encoding` がなければ、UTF-16 のBOM のあるバイト列 (Excel の「Unicode テキスト」) は UTF-16 として、ISO-2022-JP のエスケープのある 7 ビットのテキストはISO-2022-JP として読み、警告します。`encoding: "UTF-16"` は BOM に従います (ビッグエンディアンも。R の fileEncoding と同じ)。中国語・韓国語の文字コードは推定しません: Shift_JIS や EUC-JP で読んだときの警告で `encoding` ("GB18030"・"Big5"・"EUC-KR") を与えるよう案内します。 | R: R 本体 |
| D1685 | 1.49.2 | 数式の文字列のエスケープと、シート名の引用符 | (`readXlsx`、1.49.2): 数式の結果の文字列にある `_x000D_` も共有文字列と同じく元に戻します (readxl は "a_x000D_b" のまま)。`'John''s'!A1:A3` のような範囲は Excel の書き方どおりに読みます (readxl は止まります)。 | R: readxl; 報告: R126 |
| D1686 | 1.49.2 | "ASCII" とだけ宣言した .sav ファイル | (`readSav`、1.49.2): ASCII でない文字列は、UTF-8 や日本語と明らかに分かるときそれで読み、警告します。haven は windows-1252 として読みます。 | R: haven |

<a id="design-choice-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0081 |  | 不一致の 2 セルの差が 1 未満の小数の度数での `mcnemar.test` (2 x 2、連続性補正) | **R:** (abs(b - c) - 1)^2 / (b + c) で負の補正後の差を二乗するので、補正で統計量が大きくなる。b = 0.5、c = 0.2 で 0.7 (補正なしは 0.129)、b = 1.5、c = 1 で 0.1 (補正なしと同じ)<br>**rStats.js:** 補正後の差を max(0, abs(b - c) - 1) とする。そこでは統計量 0、p 1 (R の `chisq.test` と `prop.test` も補正を同じように止めている)。整数の度数では変わらない | R: R 本体; R の誤り: 誤りではない; 報告: R019 |
| D0086 |  | 同順位の p 値がある dunn.test の段階的な調整 (`holm`、`hs`、`hochberg`、`bh`、`by`) | **R:** 同順位を比較の順に順位付けし、同じ p 値に違う調整値が付く (`holm` で 1、0.828、0.414)。群のラベルを付け替えると変わる<br>**rStats.js:** 同順位の組には、停止規則が判定に使う組の最初の順位を付ける。並び順によらず同じ値で、判定は同じ。同順位がなければ dunn.test と同じ | R: dunn.test; R の誤り: 誤りではない; 報告: R020 |
| D0346 |  | 検定する次元が 1 の `mauchly.test` (`X = ~1` で測定が 2 回、または `M` が `X` より 1 次元だけ大きい) | **R:** データによらず W = 1、p = 1 (1 次元は常に球面性を満たす。χ² の自由度 p (p + 1) / 2 - 1 が 0)<br>**rStats.js:** エラー。検定する次元が 1 で、検定の自由度がない (Issue #342) | R の誤り: 誤りではない; 報告: R035 |
| D0435 |  | 警告 | ("Chi-squared approximation may be incorrect" や "cannot compute exact p-value with ties" など) は、結果の `warnings` に入れて返します (R の文言で、同じ警告は 1 回ずつ、R の順。なければ `[]`)。表示するのは`setWarningHandler` で handler を設定したときだけです (既定では何も表示しません)。結果が NaN になる理由を説明する警告 ("NaNs produced") は入れ、R の分布関数が自身の精度について出す警告 ("full precision may not have been achieved in ...") と、R の引数の型についての警告は入れません。`cronbachAlpha` は psych の `alpha` 自身の警告だけを返し、中で呼ぶ関数 (`principal`、`cor`) の警告は返しません。`pairwisePropTest` と`pairwiseWilcoxTest` は同じ警告を 1 回だけ返します (R は組ごとに繰り返します)。手法名と数値のフィールドはすべて R と一致します。 | 一致度・信頼性・因子分析, 記述統計, 多重比較; R: psych |
| D0436 |  | `brunnerMunzelTest` | は、lawstat の `alpha` の代わりに `confLevel` を受け取ります(`confLevel = 1 - alpha`)。また、lawstat の結果にはない `alternative` のフィールドを返します。空の標本は"not enough 'x' observations" (または 'y') で例外を投げます。lawstat は意味のない数値を返します。順位を`n1 + 1:n2` で取り出しており、`1:0` が `c(1, 0)` になるためです。値が 1 個の標本も同じ例外を投げます。lawstat は統計量・自由度・区間が NaN になります (分散の推定で n − 1 = 0 で割るため。Issue #320)。 | R: lawstat |
| D0438 |  | `fisherTest` (2 × 2) と `mantelhaenTest(exact: true)` の正確検定 | は、度数の台の値の個数が 2^24 を超えると、何も確保する前に RangeError を投げます (`fisherTest` は min(a, d) + min(b, c) + 1、`mantelhaenTest` は層ごとの同じ和に 1 を足したもので、`exact: false` を案内します)。R は大きさによらず台全体を確保します。`fisher.test(matrix(1e7, 2, 2))` (2e7 + 1 個) は 45 秒かかり、度数 1e9 では配列 1 本が 16 GB になります。 | R: R 本体 |
| D0439 |  | `chisqTest` の適合度のシミュレーション (`simulatePValue: true`) | は、B と度数の合計の積が 2^27 (134217728 回の抽出、数十秒) を超えると、抽出の前に RangeError を投げます。それ以下では R の `sample.int` と同じ一様乱数で n 個ずつ引くので、p 値は R と一致します。R は B n 個をまとめて引き、確保できる限り受け付けます(`chisq.test(c(1e9, 1e9), simulate.p.value = TRUE, B = 1)` は 2e9 回の抽出。Issue #287)。 | R: R 本体 |
| D0440 |  | `r2dtable` と、`chisqTest` (分割表) と `fisherTest` のシミュレーションの p 値 | は、表を作るときに総数が 2^24 (16777216) を超えると RangeError を投げます。Patefield の方法が総数 + 1 個の対数階乗の表を使うためです (上限で128 MB。上の正確検定と同じ 2^24)。R は総数 2147483647 まで表を作ります (`r2dtable(1, c(5e8, 5e8), c(5e8, 5e8))` は8 GB)。`r2dtable(0, ...)` は表を作らないので、R と同じく総数 2147483647 まで受け付けます (Issue #285、#286、#336)。 | 乱数 |
| D0441 |  | `ksTest`・`ansariTest`・`corTest` (Kendall)・`jonckheereTest` の正確な p 値と、`pAdjust` の Hommel 法 | は、計算に数秒より長くかかる大きさでは、何も確保する前に RangeError を投げます (上限は開発機での計測から決めました。`ksTest`の n < 100 などの既定の切り替えは、上限よりずっと小さい)。`ksTest(exact: true)` (1 標本、両側、D < 1/2) は大きさm = 2 floor(n D) + 1 の行列を n 乗し、m^3 と行列の積の回数の積が 2^33 まで (n 1023 で m 783、3.6 秒。小さい p 値の和(#483) はそこで 1.4 秒) です。`ansariTest(exact: true)` (同順位なし) は分布に 2 (m + 1) (floor((N + 1)^2 / 4) + 1) 個 (N = m + n) の double を使い、これが 2^24 まで、手数 (その半分の N 倍) が 2^32 まで (m = n = 202 で 5.3 秒) です。`corTest(method: "kendall", exact: true)` (同順位なし) は n が 1290 まで (手数は約 n^3 / 2、4.9 秒。Spearman の正確検定の上限と同じ数) です。`jonckheereTest(exact: true)` (同順位なし) は Mann-Whitney の分布の畳み込みの値の個数が 2^24 まで、積和の回数が2^32 まで (216 個ずつの 3 群で 8.5 秒) です。`exact: false` を案内します。`pAdjust(method: "hommel")` は n が65536 まで (手数は O(n^2)、5.7 秒) です。R は時間がかかっても計算します (Issue #307、#308、#316、#321、#391)。 | 多重比較; R: R 本体 |
| D0446 |  | `dwilcox`・`pwilcox`・`qwilcox` | (と 2 標本の `wilcoxTest` の正確な p 値・区間) は、表を作るのに 2^29 手を超えるときは、表を作る前に RangeError を投げます。手数は、求める値までの小さい側の裾の表の長さ × min(m, n) 段です (6〜8 秒ほど。分布関数は不正なパラメータで NaN を返す、のもう 1 つの例外です)。`pwilcox(2e5, 3000, 3000)` (6e8 手) は 5 秒かかっていてRangeError に、`pwilcox(1e5, 3000, 3000)` は 2.8 秒です。m = n = 1e5 の q = 1e6 は 20 分ほどかかる見込みでした。`wilcoxTest` は正確な分布のエラーに "use exact: false" を付けます。R は 3 次元の表を作り、時間はもっとかかり(`pwilcox(2e4, 200, 200)` で 1.5 秒、ここでは 24 ms)、m = n = 500 ほどを超えるとメモリが足りなくなります。 | 確率分布 |
| D0449 |  | 標本が 1 つだけのリストを渡した `kruskalTest` と `flignerTest` | は、rStats.js のメッセージ"all observations are in the same group" で例外を投げます (R は "'x' must be a list with at least 2 elements")。 |  |
| D0450 |  | 文字列のグループラベル | (`kruskalTest`、`aov`、`TukeyHSD`、`pairwise*` の検定などの `g`) は、C ロケールの順 (コードポイント順) に並べます。R は因子の水準をロケールの照合順序で並べるので、グループの順序と、グループごとに並ぶ結果の順序が異なることがあります (`"a"`、`"b"`、`"B"` は、rStats.js では `"B"`、`"a"`、`"b"`、en_US ロケールの R では `"a"`、`"b"`、`"B"` の順になります)。`chisqTest(x, y)` の 2 つの因子の水準 (表の行と列) も同じです。因子の値は文字列 (欠測値は `null`)でなければなりません。formula の因子 (`modelMatrix`、`lm`、`aov`、`lmer`。`levels` で順序を固定できます) と、`aovEz` の被験者間因子も同じです。`aovEz` の被験者内因子は、afex と同じくデータに現れた順です。 | 線形モデルと分散分析, 混合モデル, 多重比較; R: afex |
| D0452 |  | 当てはめの警告 | (`lm`、`Error()` の有無によらない `aov`。"Error() model is singular" や、`contrasts` に指定した変数が式にない場合など) は、`anova` (比べるすべての当てはめのもの)、car の `Anova`、`aovSummary`、それらから計算した効果量の結果にも、同じ警告を 1 回ずつ引き継ぎます (R は当てはめのときだけ警告を出します。`setWarningHandler` で設定した handler にも、当てはめのときに 1 回だけ渡します)。 | 線形モデルと分散分析; R: car |
| D0468 |  | R が通してしまう意味のない入力 | はエラーです: `chisqTest` の無限大の度数 (R は NaN)、`glm` の無限大の offset (R は作業応答で止まる。rStats.js は係数 0 を返していた)、`ksTest` で [0, 1] の外の値を返す分布関数 (R は 1.5 を返す関数で D = 1.5、p = 0)。 | 一般化線形モデル; R: R 本体 |
| D0484 |  | `poissonTest` | の `T` と `r` は有限値が必要です (R は `Inf` を受け付けます)。1 標本の検定は R と同じく `confLevel` の0 と 1 を受け付けます (2 標本の検定は `binomTest` と同じく 0 < `confLevel` < 1)。 |  |
| D0487 |  | `binomCI`、`binomDiffCI`、`binomRatioCI`、`oddsRatio` | (DescTools の `BinomCI`、`BinomDiffCI`、`BinomRatioCI`、epitools の `oddsratio`) は 1 回の呼び出しで 1 件を扱い (DescTools はベクトルを再利用する)、結果の定まらない入力はエラーにします。x > n、負や整数でない度数、n = 0、(0, 1) の外の水準は例外を投げます。パッケージは NaN や数値を返すか (11/10 の agresti-coull が [0.80, 1])、度数を丸めます (epitools が `fisher.test` を通して)。0.5 未満の両側水準も受け付け (`BinomCI` は "'conf.level' has to be in [0.5, 1]" で止まる)、片側の水準は 0.5 以上(両側水準 1 - 2(1 - c) が 0 以上) とします。`binomRatioCI` は `sides` を他の 2 つと同じく適用します (もう一方の限界は 0 か Infinity)。DescTools は片側の水準を計算しますが、その両側区間の 2 つの限界をそのまま返します。x = 0 とx = n での Wilson の限界は厳密に 0 と 1 です (DescTools は 50% の 10/10 で 0.99999999999999989)。そのためNewcombe の `"score"` で 0/10 対 10/10 の差の下限は -1 です (DescTools は -1.0000000022)。x = 0 か n での`"wilsoncc"` は "NaNs produced" の警告を出しません (DescTools は 0 か 1 で置き換える限界について警告する)。`oddsRatio` は epiR の `epi.2by2` のスコア区間をメソッド `"score"` として持ち (対象のパッケージで他にない)、セルに0 があるときの mid-p の推定値と限界は exact2x2 に合わせ、epitools のメソッド `"small"` はありません。すべて 0 の表はエラーです (epitools は推定値 0、[0, Inf]、p 値 1、カイ二乗の p 値 NaN)。正確な計算の限度を超える表もエラーです (性能の文書: `"midp"` と `"fisher"` で台が 2^23 個を超えるとき)。`"wald"` と `"score"` は 2^31 - 1 を超える度数も受け付けます (epitools は `fisher.test` で失敗する)。`epi.2by2` の他の数値はこれらの関数で得られます: リスク比 (Wald は度数 0 のない所で `"katz.log"`、スコアは `"koopman"`)、オッズ比 (`"wald"`、`"score"`、`"fisher"`)、寄与危険 (`binomDiffCI` の `"wald"` と `"mee"` の 100 倍。`binomDiffCI` は Wald 区間を [-1, 1] に切り詰めるが epiR は切り詰めない)。 | R: DescTools, epiR, epitools, exact2x2 |
| D0488 |  | `fisherTest(midp: true)` | (exact2x2 の `fisher.exact(midp = TRUE)`) は 2 × 2 表に対する `fisherTest` のオプションです (それより大きい表ではエラー)。両側検定は常に central で (exact2x2 は "midp option not supported for tsmethod='minlike' or 'blaker'" で止まる)、`tsmethod` はありません。exact2x2 の mid-p でない検定 (既定の minlike 検定とそれに対応する小数 4 桁に丸めた区間、central 検定) は提供しません。水準 0 はエラーです (exact2x2 は mid-p の中央値での点区間を返す)。推定値は `fisherTest` の条件付き最尤推定値 (根) です (exact2x2 は fisher.test のものを返す)。 | R: exact2x2 |
| D0489 |  | `boschlooTest` | (Exact の `exact.test(method = "boschloo")`) は Exact と同じく、行が群、1 列目が事象の 2 × 2 表をとり、`alternative` も Exact の向きです (`"less"` は pi1 < pi2。exact2x2 の `boschloo()` は群 2 の群 1 に対するオッズ比を使うので逆向き)。既定の両側の方法は `"square"` です (Exact の既定。exact2x2 は `"central"`)。信頼区間、Berger と Boosの局外母数の範囲の制限 (`np.interval`)、mid-p 版、exact2x2 の p 値 (98 点の格子での最大。同順位を浮動小数点の等号で分け、表 (0, 0) と (n1, n2) を除く) は提供しません。棄却域には統計量が観測値の相対 1e-7 以内の表も含めます (Exact は有効数字 12 桁に丸めた統計量を比べる)。`statistic` は丸めません。結果は 1 つの値 `nuisanceParameter` を持ち (Exact の`np` は複数のことがある)、標本の大きさを `parameter` には持ちません。 | R: Exact, exact2x2 |
| D0490 |  | `gTest` | (DescTools の `GTest`) は表かベクトルをとります (2 つ目の因子 `y` はない)。1 行か 1 列の表は DescTools と同じく適合度検定です。Yates の補正は意図して DescTools と同じにしています: `ad - bc` が 0 のときも対角を増やし([[5, 5], [5, 5]] で G が 0 でなく 0.2003)、どのセルも 0 で止めません ([[0, 1], [0, 1]] で NaN と "NaNs produced")。`parameterName` は DescTools の `"X-squared df"` です。自由度は DescTools と同じく空の行と列も数えます。空の行か列のある表での Williams の補正はエラーです (q に 1/0 が入る。DescTools は q = Inf、G = 0、p = 1 を返す。[[10, 0, 3], [2, 0, 8]] など)。`ftResiduals` (与えた度数の Freeman-Tukey 偏差。Yates の補正なし) は DescTools にはありません。 | R: DescTools |
| D0491 |  | `stuartMaxwellTest` | (DescTools の `StuartMaxwellTest`) の自由度は K - 1 で、K は対角の外に度数のないカテゴリを除いた残りの数です。DescTools は元の数から 1 を引いたままです ([[10, 0, 0], [0, 5, 3], [0, 2, 8]] で自由度 1、p = 0.6547。DescTools は自由度 2、p = 0.9048)。対角の外の度数がつながらない組に分かれるカテゴリ (共分散行列が特異)はエラーです。2 つ目の因子 `y` はありません。 | R: DescTools |
| D0492 |  | `goodmanKruskalGamma` | (DescTools の `GoodmanKruskalGamma`) は常に区間 (既定の水準 0.95) と標準誤差 `ase` をオブジェクトで返します。DescTools は `conf.level` がなければガンマだけを返します。水準 0 と 1 はエラーです(DescTools は点と [-1, 1])。一致対も不一致対もなければ、DescTools と同じくガンマは NaN です。分散は数学的に 0 の項(sum x psi)^2 を含めません (DescTools はその丸め誤差、1e-30 未満を引く)。ガンマ = 0 の検定はありません。 | R: DescTools |
| D0493 |  | `lblTest` | (coin の `lbl_test`、漸近) は 2 水準のものも含めすべての因子に 1..k のスコアを付けます。coin は 2 水準の因子を順序なしとして最初の水準の指示変数で表すので Z の符号が逆になり ([[10, 5, 2], [3, 8, 6]] でここではZ = 2.4074、coin では -2.4074 で、`"less"` と `"greater"` も入れ替わる)、2 x 2 表はエラーにしますが、ここでは検定します (Z^2 は 'N - 1' カイ二乗統計量)。スコアは `rowScores` と `colScores` で与えます。漸近分布と表だけです(式やブロックはない)。スコアが観測の上で変化しない表はエラーです。 | R: coin |
| D0494 |  | `chisqTest(nMinus1: true)` | は R にありません: Campbell (2007) の 'N - 1' カイ二乗検定で、連続性補正なしのPearson の統計量に (N - 1)/N を掛けます。2 x 2 表と r x c 表が対象です (method は "Pearson's 'N-1' Chi-squared test")。このとき既定の連続性補正はかけません。`correct: true` を同時に与えること、ベクトル (適合度)、`simulatePValue` はエラーです。合計 N が 1 以下の表もエラーです (係数 (N - 1)/N で統計量が 0 か負になる)。 |  |
| D0495 |  | `chisqTest` | `chisqTest` と `gTest` の **`ftResiduals`** は R にありません: Freeman-Tukey 偏差 `sqrt(O) + sqrt(O + 1) - sqrt(4E + 1)` (Bishop, Fienberg and Holland 1975) を、この式の桁落ちなしに計算します (式のままでは絶対でeps sqrt(O) を失う: [[1e5, 2e5], [3e5, 4e5]] で -31.236670803616877 でなく -31.236670803616562)。変種2 (sqrt(O) - sqrt(E)) は提供しません。 |  |
| D0496 |  | `tost` | (equivalence の `tost`) の結果のフィールド名は他の検定に合わせています: `pValue` (R の `tost.p.value`)、`confInt` と `confLevel` (`tost.interval` とその属性)、`seDiff` (`se.diff`)、`parameter` (自由度)。`result` は R の文字列 `"rejected"` と `"not rejected"` のままです。`null.value` はありません。差、その標準誤差、自由度は `tTest` のものなので (欠測値の扱いも同じ)、値は t 分布の分位点と裾確率の最後の数ビットまで R と一致します (fixture 全体で相対1e-13 以内)。`confLevel` が 0.5 以下、`alpha` が 0.5 以上はエラーです (1 - 2 alpha 区間が点か逆向きになる。R は`conf.level` が (0, 1) にあることだけを確かめる)。正の有限値でない `epsilon` もエラーです。対応のある検定(`paired: true`、method `"Paired TOST"`、推定値の名前は R と同じ "mean of the differences") は tTest の対応のある検定に同じ 2 つの片側検定を当てたものです。 | R: equivalence |
| D0498 |  | `tTOST` | (TOSTER の `t_TOST`) は `mu` を 1 つの規則で扱います: 効果は、どこでも差 (1 標本では平均) から `mu`を引いた Δ - mu です。限界の検定は Δ - mu を [low, high] と比べ、生の差の推定値と区間、標準化平均差も Δ - mu のものです (1 標本、2 標本、対応のある標本のいずれも)。TOSTER の `mu` の扱いは一貫していません: 限界の検定は Δそのものを限界と比べ、生の差の推定値は Δ - mu なのに区間は Δ のもの、2 標本の標準化平均差は Δ + mu のもの、対応のある標本では Δ のものです (Δ - mu のものは 1 標本の標準化平均差だけ)。`mu` が 0 (既定) なら両者は一致します。1 標本の標準化平均差の `"t"` と `"z"` の区間は、他の場合と同じく 1 - 2 alpha の区間です (TOSTER は 1 - alpha)。TOSTER の注意 (`Equivalence interval does not include zero.`、SMD の限界の注意、MET の注意) は警告にし、判定の文は再現しません。`alpha` は (0, 0.5) の値でなければなりません (TOSTER は幅 0 の区間になる 0.5 も受け付ける)。順序が逆の限界もエラーです。対応のある標本の差の標準偏差は差から計算します (TOSTER の sqrt(s1² + s2² - 2 r s1 s2) は r が 1 に近いと桁落ちする)。`smdCi: "goulet"` で差がちょうど 0 のとき、限界は式の連続な極限です (TOSTER はそこで別の式を使う)。 | R: TOSTER |
| D0499 |  | `tsumTOST` | (TOSTER の `tsum_TOST`): 片側の p 値は上側の裾から求めます (TOSTER の `1 - pt(t, df)` は小さい値が桁落ちする)。それ以外は `tTOST` と同じです。対応のある標本には (-1, 1) の `r12` が必要です。 | R: TOSTER |
| D0500 |  | `binomDiffEquivalenceTest` | は R にありません: 計数に対する、2 つの比率の同等性の 2 つの片側スコア検定(既定は Miettinen-Nurminen、Farrington-Manning の `"mee"`、Wald) で、同じ方法の水準 1 - 2 alpha の `binomDiffCI` と双対です。0/1 データには `tost` よりこちらを使うべきです (`tost` の t 近似では、すべて 0 かすべて 1 の群の分散が 0になる)。許容幅は対称な (-margin, margin) で、margin は (0, 1) の値です。 | R: equivalence |
| D0501 |  | `roc`、`auc`、`ciAuc`、`rocTest`、`coords` | (pROC): 曲線、その AUC (計数からの U/(mn) を 1 回だけ丸めたもの。pROC の台形の和とは 1 ulp 違う)、DeLong の区間と検定、ブートストラップ (R の乱数列: `setSeed` のあとは pROC と同じ抽出と値) は pROC と相対 1e-13 以内で一致します。違い:<br>• 予測変数の無限大の値はエラーです (pROC は警告つきで NaN)。`naRm: false` での欠測値もエラーです (pROC は NA)。`{ controls, cases }` の形の曲線は、ほかの曲線と対応があるとはみなしません (比べる応答がない)。<br>• DeLong の区間と検定には対照と症例が 2 つ以上ずつ必要です (pROC は NA、NaN、または R のエラー "missing value where TRUE/FALSE needed")。分散がどちらも 0 の 2 曲線の対応のない DeLong 検定は、AUC が等しければ D = 0、p 値 1 (片側 0.5) を返します (pROC は NaN)。自由度は NaN です。`confLevel` が 1 のとき `ciAuc` は分散が 0 でも pROC と同じく [0, 1] を返します。<br>• `rocTest` は `method` を与えなければ DeLong の検定を使い (pROC は向きの違う曲線では黙ってブートストラップに切り替える)、そのときも `confLevel` を確かめます (pROC は NaN の区間)。`percent`、`ci.se`、`ci.sp`、`ci.thresholds` はありません (感度・特異度の検定は 1.28.0、Venkatraman の検定・平滑化・`ci.coords` は 1.35.0 から: D1067、D1068)。<br>• ブートストラップの `ciAuc` は `estimate` に曲線の AUC を、区間とともに返します (pROC の 3 つの値の中央はブートストラップの AUC の中央値)。層別のブートストラップには対照と症例が 2 つ以上ずつ必要です (pROC は 1 つの値x ≥ 1 を 1, ..., x から抽出し直す)。層別しないブートストラップで対照のない標本は、症例のない標本と同じ警告で捨てます (pROC は "missing value where TRUE/FALSE needed" で止まる)。`rocTest` の "<k> NA value(s) produced during bootstrap were ignored." の数は捨てた反復の数です。<br>• `partialAuc` を与えた `auc`: [0, 1] の外の端はエラーです (pROC は NA)。対角線より下での McClish の補正もエラーです(pROC は警告 "Partial AUC correction not defined for ROC curves below the diagonal." つきで NA)。補正は点の計数から厳密に求めて 1 回だけ丸めるので、対角線上の曲線は下とはみなされず 0.5 になり、0 に近い端でも桁を失いません (丸めた面積を使う pROC とは最後の桁で、0 に近い端ではそれ以上に違うことがあります)。<br>• `coords`: すべての列を整数の計数から求めます (上を参照)。`"best"` は厳密に同点の行をすべて返します。`bestWeights` のコストは正でなければなりません (pROC は確かめない)。`youden` は pROC の se + r·sp で、se + sp − 1 ではありません。列名は camelCase です (`lrPos`、`lrNeg`、`closestTopleft`)。 | 乱数; R: pROC |
| D0502 |  | `diagnosticTests` | (epiR の `epi.tests`) は感度、特異度、予測値、尤度比、正診率、診断オッズ比、2 つの有病率を区間つきで返し、(1.35.0 から) Youden 指数と NND も epiR の限界 (se と sp の限界の和。se + (sp − 1) で計算し、epiR の (se + sp) − 1 は絶対 2^-52 に丸まる) とともに返します。epiR の `p.*` の行は返しません。方法は `"exact"` (epiR の "exact" と"clopper-pearson" を直接計算)、`"wilson"`、`"jeffreys"` です。Jeffreys の区間は binomCI のもので、x = 0 で 0、x = n で 1 です (epiR はそこでもベータ分布の分位点)。推定値を変える epiR の `"agresti"` はありません。行または列の合計が 0、整数でない計数、(0, 1) の外の水準はエラーです (epiR は NaN、計数をそのまま使う、NaN の区間)。0 のセルはepiR と同じく無限大の比と NaN の区間になります。オプション `prevalence` で、その有病率での予測値も返します。 | R: epiR |
| D0676 |  | 非常に大きな尺度での Tamhane の T2 | rStats.js は Welch–Satterthwaite の自由度を求める前に群のモーメントを尺度化します。そのため観測値を 1e100 倍しても自由度と p 値は変わりません。R は計算がオーバーフローし、該当ケースの p 値が NaN になります。 | R: R 本体 |
| D0677 |  | Tamhane の T2 の文字列ラベル | rStats.js は文字列の群ラベルを受け付け、因子の水準順 (文字列はコードポイント順) に並べます。この呼び出しで R は文字列ラベルを拒否します。 |  |
| D0679 |  | Grubbs 検定の type | 1.9.0 で対応するのは type 10 だけです。type 11 と 20 は明示的に未対応です。これらの R の近似値は、実装に使った公開出力から再現できません。type 10 以外を指定すると、検定と p/q 関数はエラーになります。 |  |
| D0680 |  | type 10 の Grubbs 検定の小さな p 値 | rStats.js は 1 − F として計算せず、小さな裾の確率を直接計算するため、非常に小さい確率も丸め落としません。 |  |
| D0681 |  | 定数の Grubbs 標本 | 統計量と p 値は定義されないため、rStats.js は p 値を NaN にします。R は 0 を返します。この 1.9.0 の検定で R の不具合と判断したのは、このケースだけです。 | R: R 本体 |
| D0890 | 1.28.0 | pROC | 部分 AUC のブートストラップは、各反復に McClish の補正を線形の写像として当てます (R と同じ)。ciAuc の `median`は pROC の中央の値 (反復の中央値) です (`estimate` は曲線の AUC のまま)。Obuchowski の分散は、pROC の var と同じくObuchowski と McClish の式 4 です。標本サイズの計画を保守的にするため A-B の共分散の項を意図して外しており (論文の1532・1534 ページ)、そのため曲線自身との covRoc とは違います (pROC の cov は式 5 の交差項を含みます)。全体の AUCでは大きく、部分 AUC では小さくなることもあります。1.28.0 から1.44.6 までの rStats.js は、pROC の省略を見落としとみなしてこの項を入れていました (R005)。1.44.7 から式 4 に戻しました。補正した部分 AUC の Obuchowski の分散と共分散は補正の分だけ尺度を変えます (pROC は補正前の値を返します。experiments/w147/w3/23b-obu-partial-curve.R で、補正前の値は pROC と全桁で一致)。部分 AUC のpowerRocTest は、pROC のヘルプの記述どおり既定でブートストラップを使います (pROC は "DeLong method is not supported for partial AUC" で止まる)。AUC は完全な精度まで解きます (R の uniroot は約 1e−4)。(0, 1) の外の有意水準と負になる差の分散はエラーです (R は 1.68、NaN)。完全な曲線 (対立仮説の下の分散が 0) は 1.34.0 からエラーです (D0992)。 | R: pROC; R の誤り: 誤りではない; 報告: R005 |
| D0941 | 1.33.0 | free1way | 係数・対数尤度・共分散と Permutation・Wald・LRT・Rao の統計量は R と一致します (経験尤度へのニュートン法。事象と同時刻の打ち切りは事象の前: R の出力のとおり)。小数の重みも動きます (R は "NA/NaN gradient evaluation" で失敗)。分離は警告で知らせます (R は巨大な有限の推定値)。無限大の応答は明確な誤りです (R: "'breaks' are not unique")。モンテカルロの p 値 (B > 0) はrStats.js の乱数を独自の方法で使います: 同じ種でも R の値とは違います。 | R: R 本体 |
| D0942 | 1.33.0 | mu が 0 でない free1way | mu のもとでは帰無モデルの残差は交換可能でないので、rStats.js は正確・モンテカルロの並べ替えの p 値を出さず、警告つきで漸近的な p 値だけを返します。分散は mu での情報量によります (1.49.2)。R は残差を並べ替えます。その規則は R の出力から見つからず (候補 6 つ)、free1wayConfint の並べ替えの区間も違います。mu = 0 (既定) の並べ替え検定は R と一致します (logit リンクで Wilcoxon・Kruskal-Wallis・Friedman・McNemar・Mantel-Haenszel の検定)。 |  |
| D0948 | 1.33.0 | free1way の MPL_Jeffreys | は、すべての母数について l + 0.5 c log det I を最大化します (R の出力から特定。vcov も R と同じく罰則つきの推定値で)。度数の少ない区分があると、2 つの段が重なる方向で罰則つきの尤度が平ら (c = 1) か上に有界でなく (c > 1)なり、R の推定値は最適化が止まった所です。そこでは rStats.js の値は違います (警告を出すか、有界でなければ失敗する)。よく定まる場合 (c < 1、または UCBAdmissions のように度数の大きい表) は一致し、rStats.js の罰則つきの logLik の方が R よりわずかに高くなります。 | R: R 本体 |
| D0966 | 1.34.0 | 自由度が残らない `pearsonTest` | (`nClasses: 3` と `adjust`) はエラーにします (自由度のない検定は定義されません)。nortest の pearson.test は自由度 0 のカイ二乗から p = 0 を返します (試験のケースで統計量 0.4)。 | R: nortest |
| D0979 | 1.34.0 | 結果が定義されない退化したデータはエラーにします | (R は NaN・Inf か、反復の止まった点を返す場合でも。1.34.0 の退化データの照合で見つけたもの。それまでのものは D0401): 観測のない応答水準のある `polr` (その切断点が識別されない。R は fit を返す)、1 クラスターで exchangeable の作業相関の `geeglm` (特異。R のサンドイッチは 0) と応答が定数の `geeglm` (R は標準誤差 NaN)、計数がすべて 0 の Poisson の `glmnet` (R は収束せず、警告付きで空のモデルを返す)、応答が定数の `betareg` (R は要約で失敗)、分離したデータの `glmer`、どの群も成功 0 か成功だけの `propTest` (R は NaN。`propTrendTest` と同じ)、変量効果の推定法で推定値の分散 (sampling variance) が 0 の研究がある `rma` (metafor は REML と HE を警告付きで当てはめる)、事象のない、または事象だけの `metapropGlmm`、相関 ±1 (ZCOR。R は Inf に併合) か n = 3 の研究がある `metacor`、群内の併合分散 0 か残差自由度 0 の `scheffeTest`・`williamsTest` (`tukeyTest`・`dunnettTest` と同じ。R は Inf と p 0、または NaN)、対照か症例が 2 未満の DeLong の分散・区間・共分散 (`varRoc`・`ciAuc`・`covRoc`。pROC は NA)、`sigma` = 0 の `epiSssupc` (epiR は n = 0)、応答が定数の `getInitial` (どの自己開始モデルでも。R の SSlogis も止まる。形が識別できない)。 | 効果量・検出力・標本サイズ, メタ分析, 混合モデル, 多重比較, 回帰; R: MASS, PMCMRplus, R 本体, betareg, epiR, geepack, glmnet, lme4, meta, metafor, pROC |
| D0992 | 1.34.0 | 対立仮説の下の分散が 0 の `powerRocTest` | (AUC 0 か 1、完全な曲線。1 曲線・2 曲線・パラメータのどの形でも) は RangeError です ("the variance under the alternative is 0 (an AUC of 0 or 1): the power and the sample size are not defined")。pROC の power.roc.test は NaN (0 / 0) を返します。1.34.0 より前の rStats.js は極限 (検出力 1) を返していました。 | R: pROC |
| D1072 | 1.35.0 | `wilcoxTOST` | (TOSTER の wilcox_TOST、1.35.0): mu は tTOST と同じく適用します (限界の検定は mu + low と mu + high、位置は mu を引いたもの。TOSTER は low と high そのものを検定します)。符号付き順位の効果量は x - y - mu (または x - mu) のもので、TOSTER の 2 標本の順位双列相関と一致確率の定義と同じく、x が y を上回るとき正です。TOSTER の対応ありの rb は y - x - mu の、1 標本の rb は mu なしの -x のものです (逆符号: x - y の符号付き順位で 0.556 の所が -0.556)。"logodds" を提供します (TOSTER は "'row.names' should specify one of the variables" で失敗します)。**`logTOST`** は 0 を拒み (TOSTER: "missing value where TRUE/FALSE needed")、NaN を除きます (TOSTER は失敗します)。 | R: TOSTER |
| D1083 | 1.35.0 | `bootTTOST` | (TOSTER の `boot_t_TOST`、1.35.0): tTOST と同じく `mu` はどこでも効果から引きます (TOSTER は差そのものに対して限界を検定し、差に mu を足したものの SMD を与えます)。`glass` と `rmCorrection` は標準化した差に適用します (TOSTER の boot_t_TOST は受け取って無視します: ラベルも "Hedges's g(av)" と "Hedges's g(z)" のまま)。統計量が求まらない反復 (0/0) は警告を出して p 値から除きます (TOSTER では t 検定が止まります)。R は 2 や 3 でもよい (TOSTER はデータによって失敗します)。p 値の統計量は D1082。 | R: TOSTER |
| D1086 | 1.35.0 | "PBequi" と "TS" の mcreg の解析的な区間 | (mcr の Dufey 2020 による標準誤差): 同順位が曖昧でない所ではmcr と同じ値です。mcr の傾きの SE が 0 になる所 (区間の両端が同じ傾き。4 点や 5 点、ちょうど 1 直線のデータ)、端が垂直の対の所 (mcr は tan(π/2) = 1.6e16 を傾きとする)、切片の SE が NaN の所では、rStats.js は SE を NaN、限界を-Inf と Inf にして警告を出します。x に同順位のある Theil-Sen ではその対を一致対と数え (mcr も多くの場合そうするが、すべてではない)、小数で同じ傾きが多いデータでは同順位を厳密に扱います (mcr の丸めはその一部しか見ない)。重複点を含む再標本の SE は一部しか合わないため、入れ子でない bootstrap-t 区間は拒みます。 | R: mcr |
| D1087 | 1.35.0 | 傾きが数千の大きさの "TS" の mcreg | mcr の既定の準線形のアルゴリズム (methodlarge = TRUE) は、2 点間の傾きの中央値を外すことがあります。20 点で y を 1000 倍すると、190 個の傾きの 95 番目と 96 番目 (1158.043。methodlarge =FALSE もこれ) ではなく 94 番目と 95 番目の平均角の tan (1147.116) を返します。rStats.js は中央値を返します。 | R: mcr; R の誤り: 誤りではない |
| D1305 | 1.35.1 | 応答の欠測で除外された被験者に対する aovEz の警告 | : rStats.js の警告は除外されたことを示します。afex の警告は続けて除外された症例の最初の行を表示します (R のデータフレームの表示)。 | R: afex |
| D1310 | 1.35.1 | powerFree1wayTest のブロックとシフト | (`powerFree1wayTest`, 1.35.1): 層の比が 0 (空のブロック) はエラーですが、R はそのブロックなしで検出力を計算します。rStats.js は与えたシフトを返しますが、R の結果にはしばしば delta がありません (3 群以上では常にありません)。また、求める検出力が有意水準未満で、負のシフトでしか到達できないときのシフトの探索では、rStats.js は正のシフトを探して失敗します ("f() values at end points not of opposite sign"; 制限事項) が、R はシフトを返します。 | R: R 本体 |
| D1316 | 1.35.1 | 定数データ、または第 2 群の指定が半端な場合の TOSTER の t 検定 | (`tsumTOST`, 1.35.1): 定数データはエラーです (t.test と同じく "data are essentially constant")。TOSTER は無限大または NaN の統計量を返します。m2 なしの n2 または sd2、あるいは m2 なしの paired はエラーですが、TOSTER はそれらを無視して 1 標本を検定します。 | R: TOSTER |
| D1319 | 1.35.1 | BSDA の片側区間の開いた端 | (1.35.1, 文書化済み): BSDA は NA を報告し、rStats.js は −Inf または Inf を返します。 | R: BSDA |
| D1323 | 1.35.1 | 評価の欠測がある icc、kappamFleiss、partialR | (1.35.1, 文書化済み): rStats.js ではエラーです。irr は NA を返すか停止し ("subscript out of bounds")、psych の partial.r は対ごとの完全な相関を使います。 | R: irr, psych |
| D1324 | 1.35.1 | 出さない R の警告 | (`cronbachAlpha`、`grubbsTest`、`propTrendTest`; 1.35.1): psych の alpha は 10000 行で "Number of categories should be increased in order to count frequencies" と警告します (反応度数の表について)。outliers の Grubbs の p 値は、G の最大値のところで 0 未満の丸めの残りの平方根をとります ("NaNs produced")。prop.trend.test の内部の anova は、割合がスコアの直線上にあるとき "ANOVA F-tests on an essentially perfect fit are unreliable" と警告します。値は一致します。rStats.js は警告しません。 | 一致度・信頼性・因子分析; R: outliers, psych |
| D1327 | 1.35.1 | 欠測値がある williamsTest と tukeyTest | : PMCMRplus は欠測値を除外しません (その群の統計量は NA で、williamsTest ではすべて NA)。rStats.js はほかの検定と同じく除外します。 | R: PMCMRplus |
| D1330 | 1.35.1 | 台の外での pgrubbs と qgrubbs | : R の pgrubbs は q が NaN のとき 1 で、0 未満では台の外での式の値になり (n = 3 で 0.5)、qgrubbs は p が 0 と 1 のとき NaN です。rStats.js の分布関数は 0 未満で 0 (G は負でない) で、0 と 1 での分位点は G の台の端です。 | R: R 本体 |
| D1354 | 1.35.1 | partialAuc を指定した 2 つの曲線の rocTest | (`rocTest`, 1.35.1): rStats.js は partialAuc を適用します (DeLong の検定では拒否します)。pROC の 2 つの roc オブジェクトの roc.test は各曲線自身の AUC を再利用するので (reuse.auc = TRUE: 曲線は部分 AUC なしで作られている)、全体の AUC を検定します (部分 AUC が 0.02 と 0.054 のところ、推定値は 0.5 と 0.645)。 pROC の var と cov も同じで、部分 AUC なしで作った曲線に partial.auc の引数を与えると全体の AUC の分散と共分散を返します (experiments/w147/w3/23-obu-partial.R)。 | R: pROC |
| D1461 | 1.44.3 | `confLevel` が `NaN` または `null` の `brunnerMunzelTest` | (lawstat の `alpha = NA`) は "confLevel must be a number between 0 and 1" で止まります (`null` は 1.44.3 から欠測値です。それより前は既定の 0.95 として扱っていました)。lawstatは検定を行い、区間を `NA` で返します。experiments/review1443-tests1-fix1.R (1.44.3)。 | R: lawstat |
| D1462 | 1.44.3 | 2 × 2 より大きい表に対する `fisherTest` の正確検定 | は、ネットワーク法の手順が 1e8 回を超えると、`simulatePValue: true` を勧める RangeError で止まります (1.44.3。メモリ約 1.5 GB・約 9 秒です。上限は遅さでなくプロセスが落ちるのを防ぐためのものです)。上限は手順の回数で数えるので、計算機によりません。R の `fisher.test` は `workspace` (既定 200000) が足りないと "FEXACT error 6" や "7" ("Increase workspace or consider using 'simulate.p.value=TRUE'") で止まるため、止まる表がそれぞれ違います。n = 189 の 3 × 5 表は既定のworkspace の R ではエラーで、rStats.js では 0.2023727 を返します。12 と 13 の 4 × 4 表 (n = 200) は R ではすぐに 1 を返し、rStats.js ではエラーです (各度数が 9 の 4 × 4 表、n = 144 は約 5 秒で計算します)。1.44.3 より前は上限が無く、n = 200 の 4 × 4 表は 33 秒かかり、n = 250 の5 × 5 表はメモリを使い切ってプロセスが落ちていました (R は "FEXACT error 6")。experiments/review1443-tests2-fix1.Rと -fix3.R (1.44.3)。 | R: R 本体 |
| D1463 | 1.44.3 | `confLevel` が `NaN` または `null` の、度数 1 つの `poissonTest` | は "confLevel must be a number between 0 and 1"で止まります (`null` は 1.44.3 から欠測値です。それより前は既定の 0.95 として扱っていました)。R の`poisson.test(7, conf.level = NA)` は検定を行い、区間を `NA` で返します。度数 2 つでは R も止まり ("'conf.level' must be a single number between 0 and 1")、rStats.js と同じです。experiments/review1443-tests2-fix1.R (1.44.3)。 | R: R 本体 |
| D1464 | 1.44.3 | 予測変数に欠測値がある 1 つの応答の 2 つの曲線の `powerRocTest(roc1, roc2)` | は、`rocTest` や `covRoc` と同じく対にした曲線 (どちらの予測変数も欠けていない観測で作り直したもの) の分散・共分散・大きさを使います (1.44.3。それより前は分散が与えた曲線のもの、共分散が対にした曲線のものでした)。pROC の `power.roc.test` は曲線をそのまま取ります:完全な症例での値が rStats.js の 0.03166 のところ、検出力 0.0351 です (共分散は D1352 も参照)。experiments/review1443-tests4-fix1.R (1.44.3)。 | R: pROC |
| D1474 | 1.44.6 | powerFree1wayTest の n は正の整数 | : R の `power.free1way.test` は `n = 10.5` を受け、10 と 11 の間の検出力を返します(`delta = 0.5` で 0.1000)。そのときの既定の `prob` は 1 / 10.5 の 10 区分で、和が 1 になりません。rStats.js は止まります("powerFree1wayTest: 'n' must be a positive integer"、`rfree1way` と同じ)。以前は配列の長さの誤りで失敗していました(experiments/posnan1446/probe2.out)。n = NA はどちらもエラーです。 | R: R 本体 |
| D1477 | 1.45.0 | R が無視し rStats.js が検査する引数 | : オブジェクトでない `contrasts` (文字列や配列) は、式をとるどのモデル(`lm`・`glm`・`multinom`・`polr` など) でもエラーです。R の lm と multinom は "non-list contrasts argument ignored" と警告して無視し、polr は失敗します ("variable lengths differ")。rStats.js は文字列の文字を変数名として読んでいました。`powerRocTest`の未知の `focus` はどの形でもエラーです。pROC は部分 AUC を計算しないところでは無視します(`power.roc.test(auc = 0.8, ncontrols = 30, ncases = 25, focus = "bad")` は 0.98785; experiments/cs145-lib/p3-tests-power.txt、p4-models-numerics-ts.txt)。 | 一般化線形モデル, 線形モデルと分散分析, 回帰; R: MASS, nnet, pROC |
| D1516 | 1.47.0 | 一方の群を欠く複製のある ci.coords の層別しないブートストラップ | (`ciCoords` の `bootStratified: false`; 1.47.0): pROC はケースのない複製を残し、対照が決める座標 (specificity・tn・fp。ほかは NaN で、分位点から黙って除く) を使います。対照のない複製では止まります ("missing value where TRUE/FALSE needed")。rStats.js の複製は両方の群の ROC 曲線で、どちらかを欠く複製は警告 "NA value(s) produced during bootstrap were ignored." とともに除きます。小さな標本では限界が異なります (6 個の値で 0.698、pROC は 0.669)。experiments/w147/w3/15-cicoords-oneclass.R。 | R: pROC |
| D1522 | 1.47.0 | 4 つの FPR の限界の一部を与えた二正規のパラメータの powerRocTest | (`powerRocTest` の `FPR11`・`FPR12`・`FPR21`・`FPR22`; 1.47.0): 1〜3 個だけ与えるとエラーです ("FPR11, FPR12, FPR21 and FPR22 must all be given for partial areas (or none of them)")。pROC のヘルプは部分 AUC には 4 つすべてを求めています。pROC は黙って計算し、1.35.1 の配列の 15 例すべてで、そろわない組を除いたときの結果になります (両方の限界を与えた曲線は部分面積、そうでない曲線は全体の面積)。そのため delta は部分面積と全体の面積を比べることになります。1.47.0 より前の rStats.js は欠けた上限を 1、下限を 0 としていました。experiments/w147/w3/24b-power-fpr-cases.R。 | R: pROC |
| D1585 | 1.48.0 | 丸めた順位と pROC の 3 つのブートストラップ区間 | (`wilcoxTest` の `digitsRank`、`ciSe`、`ciSp`、`ciThresholds`; 1.48.0): `confInt` では `exact: false` でない限り `digitsRank` はエラーです (R の丸めた順位の正確な区間は、端点を、3 つの実験では見つけられなかった規則で決めます。1 標本で R は 1.7903 となり、順位を丸めると 1.79005、データでは 1.79015 になります)。`NaN` は、すべてのオプションと同じくエラーです (R は NA を丸めなしとして読みます)。層別なしのブートストラップでは、対照がない、または症例がない反復は、"NA value(s) produced during bootstrap were ignored." という警告を出して除きます。pROC は止まります ("missing value where TRUE/FALSE needed")。これは `ciCoords` と同様です。`ciThresholds` の `"local maximas"` の閾値は、曲線上の点のうち、ステップインで特異度が上がり、ステップアウトで感度が下がる点です (R の出力 experiments/w148/b2/01 と 03 から確かめました)。 | R: pROC |
| D1600 | 1.49.2 | 2 曲線の `power.roc.test` の `kappa` | (`powerRocTest`、全面積の DeLong の方法, 1.49.2): pROC は `kappa` を対照の人数にだけ使い、症例数は `kappa` によらず同じです。rStats.js は分散に入れます (S10 + S01/κ)。ブートストラップ・Obuchowski・部分面積の形は pROC に合わせています。 | 線形代数; R: pROC; R の誤り: 誤りではない |
| D1602 | 1.49.2 | 向きが反対の 2 つの ROC 曲線の共分散 | (`method: "obuchowski"` の `covRoc`、`powerRocTest`, 1.49.2): pROC はマーカーをそのまま相関させるので、片方のマーカーの符号を変えると共分散の符号が変わります (実験のデータで 0.010954 と −0.008094、警告つき)。rStats.js は片方の符号を変えて計算し、どちらも同じ値です。 | R: pROC; R の誤り: 誤りではない |
| D1603 | 1.49.2 | 曲線で決まる値の `powerRocTest` の引数 | : 曲線と一緒の `auc`、2 曲線と一緒の `ncases`・`ncontrols` はエラーです。pROC は無視します。 曲線 1 つでの `partialAuc` は警告です。検出力は pROC と同じく AUC 全体のものです。 | R: pROC |
| D1604 | 1.49.2 | `smoothRoc` の離散の分布 | (poisson・geometric の `method: "fitdistr"`, 1.49.2): pROC は当てはめた確率を最小値と最大値の間の n 点で評価します。rStats.js はその間の整数で評価するので、結果は n によりません。整数でない観測値と、離散と連続の分布の組はエラーです。 | R: pROC |
| D1645 | 1.49.2 | 同順位のある Venkatraman の検定 | (`method: "venkatraman"` の `rocTest`、1.49.2): pROC は予測値の同順位に行の順で順位をつけるので、E と p が行の順で変わり (あるデータで p が 0.156、0.0135、0.669)、対照が先に並ぶと検定が棄却しすぎます (模擬で 5 % の水準に対し、対応ありで最大 35.5 %、対応なしで 24.5 %)。rStats.js は異なる値の間だけで区切り、同じ模擬での棄却は 1.3〜8.0 % でした。同順位がなければ、値も乱数の列も pROC と同じです。 | R: pROC; R の誤り: 誤りではない; 報告: R105 |
| D1646 | 1.49.2 | `ciSe` と `ciSp` の既定の点 | : 小数の 0、0.1、…、1 です。R の `seq(0, 1, 0.1)` は 0.30000000000000004、0.6000000000000001、0.7000000000000001 を含み、曲線の 0.3・0.6・0.7 の点を外します。 | 線形代数; R: R 本体 |
| D1650 | 1.49.2 | 丸めの範囲で等しい値は順位の検定で同順位 | (`wilcoxTest`・`pairwiseWilcoxTest`・`wilcoxTOST`・`flignerTest`・`quadeTest`・`ansariTest`、1.49.2): データの小数で等しい差・偏差・範囲・比は同順位とするので、p は単位によりません。R は計算した倍精度の値に順位をつけます。対応のある `wilcox.test` の p は整数で 0.0332、同じデータの 1/10 で 0.0410、`fligner.test` の統計量は 3.316 と 3.506、`quade.test` は 0.775 と 0.537 です。`digitsRank: Infinity` で Wilcoxon の 3 つの関数は R の順位になります。すでに 2 回丸めたデータ (または Float32Array) は範囲を外れることがあり、そのままの値で順位をつけます。 | 多重比較; R: R 本体; 報告: R095 |
| D1653 | 1.49.2 | 丸めの範囲で一定のデータ | (対応のある `tTest`・`tost`・`tTOST`・`logTOST`・`cohensD`、`leveneTest`、1.49.2): データの小数で等しい対の差は "data are essentially constant" のエラーです (`cohensD` は整数のときと同じ)。R の `t.test` は丸めから t = 1.5e14 を出します。偏差がすべて等しい群の `leveneTest` は NaN か Infinity で、car は丸めの F を出します。 | 効果量・検出力・標本サイズ; R: car |
| D1654 | 1.49.2 | 丸めの範囲で境目にある値と再標本 | (`pearsonTest`・`bootTTOST`・"boot" の `shirleyWilliamsTest`、1.49.2): データの小数で平均に等しい値は整数のときと同じ級に入れ、統計量が観測値に等しい再標本や並べ替えは等しいものとして数えます。nortest・TOSTER・PMCMRplus では丸めで決まります。 | 多重比較; R: PMCMRplus, TOSTER, nortest |

<a id="design-choice-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0191 |  | `p.adjust(p, "BY", n = Inf)`、`"holm"` で `n = Inf` | **R:** "result would be too long a vector"、すべて 1<br>**rStats.js:** エラー (n は有限)。BY で n が 1e6 を超えると調和数を漸近展開で求める | R: R 本体 |
| D0437 |  | `pAdjust` | の Hommel 法は、`n` が整数でないと例外を投げます (R は値を返します)。また、空の `p`で n > 0 のときは空の配列を返します (R は 1 を返します)。 | R: R 本体 |
| D0453 |  | `dunnTest` | は値を数として順位づけます。dunn.test 1.4.2 は、群を文字列のベクトルで渡すと値を文字列として順位づけ (10.06 が 8.88 より前)、因子で渡すと数として順位づけます。`dunnTest` は後者を再現します。 | R: dunn.test |
| D0886 | 1.28.0 | 群の中が一定のときの Conover の統計量 | 分母を順位の群内平方和として計算するので、そこでちょうど 0 になり、統計量は無限大です (R は N − 1 − H が約 1e−15 に丸まり 1.4e8)。p 値はどちらも 0 です。 |  |
| D0888 | 1.28.0 | Shirley-Williams の群はラベルで選びます | R はデータの並び順で先頭の観測を順位付けし直すので、用量の順に並んでいないデータでは NA や 0 になります。並んだデータでは同じ値です。並べ替えの p 値は `setSeed` の後で R の乱数列に従います。 | R: R 本体 |
| D0889 | 1.28.0 | Williams の臨界値 | は PMCMRplus の値です (Williams の表を出力から読み取ったもの: 自由度 5〜120 と ∞、用量 2〜10、n₀/nᵢ の β による補正、自由度での線形補間)。自由度 1e6 を超えると無限大の自由度の値を使います (R は NA)。Friedman 型の検定の行列の形は、群を "1"、"2"、… と呼びます (R は列の名前)。 | R: PMCMRplus |
| D0991 | 1.34.0 | すべて同順位の `manyOneUTest` | U 統計量は NaN です。R の single-step の調整 (pmvnorm) は NaN の限界で失敗し ("'lower' not specified or contains NA")、rStats.js はほかの順位の比較と同じく NaN を返します。 | R: PMCMRplus |
| D1329 | 1.35.1 | 等しい p 値に対する dunnTest の段階的減少と段階的増加の調整 | (`dunnTest`, 1.35.1, 文書化済み): dunn.test は等しい p 値を比較の順に順位づけするので、調整後の値が異なります (hochberg で 0.3663 が 2 つのとき 0.7327 と 1)。rStats.js は等しい p 値の並びに最初の順位を与えます (数 ulp 以内で等しい p 値は、その ulp によって順位づけします)。 | R: dunn.test |
| D1491 | 1.46.0 | 観測のない対照群 | (`levels` を与えた `dunnettTest`・`kwManyOneDunnTest`・`manyOneUTest`・`kwManyOneConoverTest`・`glhtDunnett`・`frdManyOneNemenyiTest`・`williamsTest`・`shirleyWilliamsTest`、1.46.0): 与えた 1 番目の水準が対照群です。それに観測がないとき、rStats.js はエラーにします ("the control group ... has no observations")。PMCMRplus は `factor(g, levels = c("zz", ...))` で空の水準を落とし、次の水準を対照にするので、比較がメッセージなしに変わります (experiments/levels146/03-order.txt)。ほかの位置の空の水準は R と同じく落とします。 | R: PMCMRplus |

<a id="design-choice-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0403 |  | 検出力と効果量の関数 | は、既知の量の NaN (pwr はたいてい "missing value where TRUE/FALSE needed" で止まる。以前は NaN を返していた)、`pwrRTest` の [-1, 1] の外の相関、`esH`・`esW1`・`esW2` の [0, 1] の外の確率 (R は NaN)、`esW2` の空や不整形の行列 (R は 0)、`powerPropTest` の n <= 0 (R は n = 0 で検出力を返し、負なら NaN)、`pwrTTest` のn < 2 (pwr は n = 1 で NaN と "NaNs produced" を返す) をエラーにします。`delta = 0` で `sd` を、`betweenVar = 0` で `withinVar` を求めるときは、検出力がそれによらないことをエラーで伝えます (R は "lower < upper is not fulfilled")。効果がないときに `n` を求める場合(`powerTTest` の `delta = 0`、`powerPropTest` の `p1 = p2`、`powerAnovaTest` の `betweenVar = 0`) も同じです (R は"no sign change found" か "f() values at end points not of opposite sign"。Issue #311)。探索区間が 1 点になる`powerPropTest` の `p2 = 0` での `p1`、`p1 = 1` での `p2` も同じです (R は "lower < upper is not fulfilled"。Issue #312)。`cohensD` は、無限大の値と、(群ごとに) 2 個未満の観測をエラーにします (effectsize は NA)。 | R: effectsize, pwr |
| D0465 |  | (0, 1) の外の信頼水準 | は、lm の `confint` と `predict` (R は NaN の限界、負の水準では別の被覆率の区間を返す) と効果量(`cohensD`、`etaSquared` など。effectsize と同じ) でエラーです。 | 線形モデルと分散分析; R: effectsize |
| D0659 |  | 割付が不均等な場合の比率の equality の標本サイズ (`epiSsequb`、`type: "equality"`) | epiR は処置群の大きさを均等割付の値のままにし、対照群を `r` で割ります。rStats.js は、ほかのデザインと同じく割付比を分散に入れます。 | R: epiR |
| D0662 |  | `power` が 0 か 1 | のときは、rStats.js では独自の文言の `RangeError` です。epiR は power 0 では「Target power is not reachable」で止まり、power 1 では Inf を返します。`n` も与えると内部のエラー `object 'rval' not found` で止まります。 | R: epiR; R の誤り: 誤りではない |
| D0664 |  | `sigLevel = 1` の `powerPaired2x2` | 条件付きの裾の確率がちょうど 1/2 になる所で、exact2x2 の値は、境界を含める規則にも含めない規則にも一致しません。rStats.js は裾の確率が `sigLevel / 2` 以下のとき棄却します (上の例で0.9115873521。R は 0.8826434)。 | R: exact2x2 |
| D0665 |  | 不一致の対が非常にまれな場合の `powerPaired2x2` | `pb = pc = 1e-10`、`npairs = 1000` で、exact2x2 は 2.39e-68 を返します。正確な検出力 (条件付きの二項検定を有理数で計算したもの) は 1.3681730464267324e-45 で、rStats.js はこの値を返します。 | R: exact2x2 |
| D1078 | 1.35.0 | `ssizePaired2x2` | は R の関数ではありません (exact2x2 には検出力 `powerPaired2x2` しかありません)。正確な検出力が目標に届く最初の n です。検出力は n について単調ではないため (pb 0.3、pc 0.6 で n = 7 が 0.0607、8 が 0.0523)、それより大きな n で目標を下回ることがあります。 | R: exact2x2 |
| D1307 | 1.35.1 | 端での効果量 | (`hedgesG`、`etaSquared` とそのほか, 1.35.1): 自由度 1 の Hedges の J は 0 なので、R の片側区間の開いた側は J 倍の無限大、すなわち NaN になりますが、rStats.js は ±Inf を保ちます。また層の残差平方和が 0 の項 (F が無限大) では、rStats.js の限界は F が大きくなるときの極限 (1) ですが、effectsize は NA を返します ("Some CIs could not be estimated due to non-finite F, df, or df_error values.")。 | R: effectsize |
| D1311 | 1.35.1 | 検出力が極限でしか到達しない量の探索 | (`powerTTest`、pwr の関数; 1.35.1): delta (片側) について検出力 0、または sd について水準に等しい検出力は、delta → −∞ または sd → ∞ でしか到達せず、R と rStats.js は探索の別の端で停止します。n = 2 未満で検出力に到達する場合の n は異なります (1.00026 と 1.000007)。R は負の delta と片側対立仮説で負の sd (−1.4e-11) を返しますが、rStats.js は逆向きに探索し、その検出力を持つ sd を返します。求める検出力を持つ有限の効果量がないとき、pwr は区間の端 (1e-10、−5) を返しますが、rStats.js は根がないとします。 | R: pwr |
| D1314 | 1.35.1 | epiR の標本サイズと検出力 | (`epiSsequb`、`epiSssupb`、`epiSsninfb` とそのほかの epiR の標本サイズ, 1.35.1): (0, 1) の外の検出力または alpha、0 以下の r、0 以下、または処理群が 1 以上になるには小さすぎる総 n はエラーですが、epiR は検出力 0 のサイズ、負のサイズ、または NaN を返します。nfractional なしで n を解くとき、rStats.js は各群を整数に切り上げますが、epiR のサイズは一貫しません (454.5 のような半端な値、または r の後に丸めた対照群)。 | R: epiR |
| D1451 | 1.44.0 | 真の差が帰無仮説の側にあるとき | (`twoSampleProportionEquivalence`、`twoSampleProportionNis`、`twoSampleMeanEquivalence`、`twoSampleMeanNis`、`twoSampleSurvivalEquivalence`、`twoSampleSurvivalNis`、`coxEquivalence`、`coxNis`、1.44.0): TrialSize は真の差とマージンの距離を 2 乗するので、対立仮説が成り立ちえない所 (真の差が帰無仮説の側にある非劣性、真の差がマージンの内にない同等性。ヘルプの `Cox.Equivalence` の例の、0.5 に対する log 2 もそう) でも有限の標本サイズを返します。rStats.js は R の値を、警告 "the true difference is on the null side: no sample size reaches the power" とともに返します (ユーザーの決定、2026-12-11)。 | R: TrialSize |
| D1452 | 1.44.0 | R が数か NaN を返す所でのエラー | (TrialSize の関数、`mcnemarSampleSize`、`wpRmanova`、`wpCorrelation`、1.44.0): 検出力が有意水準を超えない (alpha と beta がともに 1 に近く、z(1 − alpha) + z(1 − beta) が正でない。R は 2 乗する) とき。WebPower の退化したデザイン: 群間の効果や交互作用で群が 1 つの `wp.rmanova` (R は qf の警告つきの NaN)、n ≤ ng、nm < 2、nscor が [1/(nm − 1), 1] の外。n ≤ 3 + p (R は 0 か NaN) や r の絶対値が 1 を超える `wp.correlation`。どのエラーも原因を示します。r = ±1 では R と同じく検出力の極限を返します。ユーザーの決定 (2026-12-11、Choice 6)。 alpha が 0 か 1 (`wpRmanova`、`wpCorrelation`) と rho0 = ±1 (`wpCorrelation`) もエラーです。R はそこでも検出力を計算します (段階 3)。 | R: TrialSize, WebPower |
| D1466 | 1.44.3 | 効果がないとき (`f2 = 0`、`f = 0`) に `pwrF2Test` の u か v、`pwrAnovaTest` の k か n を求める場合 | (`pwrF2Test`、`pwrAnovaTest`、1.44.3): 検出力はどの u・v・k・n でも水準に等しいので、rStats.js はほかの pwr の関数と同じく、その量は決まらないとエラーにします (それより前は、検出力が水準に等しいとき探索区間の端を返していました: n 1e9、k 93.43、u と v は1)。pwr は "f() values at end points not of opposite sign" で止まりますが、u だけは検出力の丸めで決まる点で探索が止まります(`pwr.f2.test(v = 50, f2 = 0, power = 0.05)` は u 1.438、v = 20 なら 34.79)。experiments/review1443-tests5-fix1.R (1.44.3)。 | R: pwr |
| D1467 | 1.44.3 | 根が [0, 1] の外にあるときの `powerTTest` の `sigLevel` の探索 | (`powerTTest`、1.44.3): 値は R と同じ (区間の外へ広げた探索。n 20、delta 1、power 0.99999 で 1.7409678) で、R の power.prop.test がこの場合に出す警告 (`powerPropTest` も同じ) "No significance level [0, 1] can be found to achieve the desired power" を返します。R の power.t.test の警告は、探索の試しの点での分布関数からの "NaNs produced" だけです。それより前は警告なしでした。experiments/review1443-tests5-fix1.R (1.44.3)。 | R: R 本体 |
| D1468 | 1.44.3 | 検出力が片側の水準以下のときの `gsdesignNormal`・`gsdesignBinomial`・`gsdesignSurvival` | (両側なら `sigLevel / 2`、片側なら `sigLevel`。1.44.3): 効果がないときの検出力がその水準なので、それ以下の検出力にはドリフトが 0 以下、つまり述べた向きの効果がないことが要ります。rStats.js は "'power' must exceed the one-sided significance level" で止まります。それより前は負のドリフトと非常に小さな大きさを返していました (`ifrac` [0.5, 1]、delta 1、検出力 0.01 で 0.548)。clinfun は一貫せず、検出力 0.01 (0.5479446) と片側の 0.02 (0.6944560) では値を返し、0.025 では止まります ("'upper' not specified or contains NA")。experiments/review1443-tests5-fix1.R (1.44.3)。 | R: clinfun |
| D1684 | 1.49.2 | `powerStratify` と `ssizeStratify` の入力の検査、`powerCT` と `ssizeCT` の 1 を超えるハザード | : 1 未満の `timeUnit` と、合計が小数 2 桁への丸め (最大 0.04) を超えて 1 から外れる割合 `gVec` はエラーです。powerSurvEpi は数か NaN を返します。予備データを使うとき、処置群のハザードは 1 までとします (powerSurvEpi のこの場合は確かめていません)。 | R: powerSurvEpi |

<a id="design-choice-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0480 |  | `omega` | は、minres の当てはめ (L-BFGS-B) が収束しないとき警告を出します ("minres did not converge ...")。psych の `fa` は何も言わずに最後の点から先へ進みます。値は同じです。 | R: psych |
| D0483 |  | `icc`、`cronbachAlpha` など評価行列を受け取る関数 | は、無限大を拒否します ("contains infinite values")。 |  |
| D0486 |  | `omega` | は 1 因子のとき、Schmid-Leiman 行列の群因子の列と群ごとの ω を厳密に 0 と返します。R は丸めの残差の平方根 (1e-8 ほど) を返します。群因子が 4 つ以上だと、データの最終ビットを変えるだけで R 自身の結果が最大 4e-11動くので、その程度で一致します (3 つまでは 1e-12)。 | R: R 本体 |
| D0497 |  | `ICC` | (psych の `ICC`) は REML の経路で欠測した評価を受け付けます (1.35.0 から。交差したモデルの小さな REML で: D1071)。`lmer: false` では欠測のないデータが必要です (psych の ANOVA の経路は失敗するか意味のない表を返す)。すべての評価が等しいデータ、どの被験者の評価も同じデータはエラーです (psych では ICC -8e-16 のような丸め誤差)。被験者か評価者が 2 未満のときもエラーです。残差の平均平方がちょうど 0 のとき (評価者間の差が定数の評価) は F がInfinity、p が 0 で、ICC3、ICC3k とその区間は 1 です。そのとき ANOVA の経路では `aov` の警告 `essentially perfect fit for ‘1’: summary may be unreliable` を残します。lme4 の `boundary (singular) fit` のメッセージは警告にしません。ICC2k の区間は psych のもの (ICC2 の区間を Spearman-Brown で変換) で、`icc` の `unit: "average"` のもの (irr の、McGraw と Wong の式) ではありません: Shrout と Fleiss の 6 × 4 のデータで [0.0711, 0.9272] と [0.0394, 0.9286]。返すのは 6 行と平均平方、(1.35.0 から) 分散成分 (`variances`、psych の `lme`) だけで (`stats` の表、`summary` はない)、`check.keys` はありません。 | 線形モデルと分散分析; R: irr, lme4, psych |
| D0524 |  | 1 から遠いデータ | double のサンドイッチが途中で溢れる・アンダーフローする場合 (重みが 2^±510 程度を超える、gaussian の glm の応答が 2^±256 を超える、x と y が同じ 1e±160 程度の単位、作業用の重みが正規化数の範囲より小さい)は、2 の冪を単位にして計算し、同じデータを 1 に近い単位で与えたときの値を返します。sandwich はそこでInfinity、0、NaN、または「てこ比が 1」というエラーを返します。共分散そのものが表せない場合 (応答が 1e±300 程度)は、その要素は当然 Infinity か 0 ですが、`coeftest` と `coefci` は 2 の冪の単位の形から標準誤差を求めるので、R が Infinity・0・NaN を返すところでも標準誤差・統計量・p 値・区間が正しく出ます。この 2 の冪の単位の形は返した行列のオブジェクトに付いているので、行列をコピーするとコピーが持つ値になります (0 なら se 0、z はInfinity、p は 0)。meat (`sandwich: false`) も同様に、値が double の範囲を超える要素は ±Infinity か 0で、同じ 2 の冪の単位の形を持ちます (double で作ると Infinity − Infinity で NaN でした)。応答が 1 から遠い gaussian の glm に`omega` の関数を与えると、残差の因子を 2 の冪の単位で作り、当てはめの単位で受け取ります (double の W z / phi_sは、2^±512 程度を超えると phi_s が溢れる・アンダーフローするので 0 か Infinity)。`fix` は負の固有値を対角を 1 にそろえた行列で探すので、正定値の共分散は列の単位によらずそのままです。負の固有値は R と同じく最大の分散の単位で 0 にするので、尺度が最大のものより 2^537 程度以上小さい係数の分散は 0 になります (R では 2^26程度離れると正しい桁が残りません)。 | 線形モデルと分散分析; R: sandwich |
| D1446 |  | 欠測のある評定の cronbachAlpha | (`cronbachAlpha`、1.43.0): psych の `alpha` は組ごとに完全な共分散を使い、alpha を返します。rStats.js は止まります ("'x' contains missing values")。icc と同じです (D1323)。experiments/fuzz1351-na-matrix.R (1.43.0)。 | R: psych |
| D1070 | 1.35.0 | `blandAltmanRegression`、`blandAltmanRepeated` | : 参照の R パッケージに実装がありません (SimplyAgree・MethComp・blandr は使いません)。Bland と Altman (1999、2007) に従い、R の lm と aov で同じ式を計算した値と照合しています。反復測定の分散は論文の一元配置分散分析 (REML ではない) で、負の被験者間分散は警告とともに 0 にし。限界の区間は Zou (2013) の MOVER の区間で (`"constant"` と、Zou の推定 `method: "zou"` の `"varying"`)、R の qchisq で論文の式を計算した値と照合し、論文の例を小数 2 桁で再現します (論文についての外部の読み手の説明、experiments/papers135-chatgpt-answer.md)。 | R: R 本体 |
| D1364 | 1.35.1 | 誤差比が正でない Deming 回帰 | (`mcreg`、1.35.1。1.47.0 からエラー): 誤差分散の比として意味がありません。mcr は Deming、WDeming、LinReg では止まり ("error.ratio > 0 is not TRUE")、Passing-Bablok の方法では比を無視します。rStats.js は 0 以下や無限大の比を、どの方法でもエラーにします (D0401 の規則)。experiments/w147/w1num/04-error-ratio.R。 | R: mcr |
| D1469 | 1.44.3 | 2 項目から 1 項目を除いたときの alpha | (`cronbachAlpha`、1.44.3): 項目が 2 つのとき (定数の項目を除いて 2 つ残るときも)、`alphaDrop` は `[NaN, NaN]` です。残る 1 項目の alpha は 0/0 (k = 1 で k/(k − 1)) です。psych の `alpha.drop$raw_alpha` はここで数を返しますが、それは alpha ではなく、確かめた例では 2 項目の共分散を残った項目の分散で割った値でした(`cbind(c(1, 2, 3, 4, 2), c(2, 3, 3, 5, 2))` で 0.8333 と 0.9615)。psych の文書にも説明はありません。experiments/review1443-tests6-fix1.R (1.44.3)。 | R: psych |
| D1492 | 1.46.0 | kappa2 のカテゴリの順序 | (`levels.ratings` を与えた `kappa2`、1.46.0): 重みつきカッパの重みは与えたカテゴリの順序に従い、並べたカテゴリはすべて、評価がなくても重みの尺度に数えます。このとき評価はラベルでもかまいません。irr の `kappa2` は因子の水準を無視し、評価のラベルを文字として並べ替えます (`factor(r, levels = c("c", "a", "b"))` でもラベルそのままと同じ値)。rStats.js の値は、評価を与えた順序の数に直した irr の値と同じです (c、a、b で 0.558011049723757。experiments/levels146/03-order.txt・04-kappa2-order.txt)。`levels` を与えないときは irr と同じです。 | R: irr |
| D1681 | 1.49.2 | 小数のデータの `mcreg` | : データの小数で −1 に等しい傾きや互いに等しい傾きは等しいとみなすので、傾き・区間・cusum 検定・ブートストラップの限界は、どの単位でも整数のときと同じです。mcr は計算した傾きをそのまま比べます。統計量が定まらない再標本 (bootstrap-t の 0/0、Deming 回帰の共分散 0) は除き、後者は警告します。mcr は NaN で止まります。BCa の区間では、傾きに同点があるとき、推定値に等しい再標本の半分を下回るものと数えます。mcr は数えないので、区間が推定値を含まないことがあります。 | R: mcr; 報告: R125 |

<a id="design-choice-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0190 |  | 大きい方のモデルが実質的に完全適合する `anova(fit1, fit2)` (y = 1 + x + z が厳密に成り立つ) | **R:** 警告なしで F 2.6e30、p 4e-16 (1 つのモデルの表は警告する)<br>**rStats.js:** 同じ値に警告 "ANOVA F-tests on an essentially perfect fit are unreliable" を付ける |  |
| D0291 |  | `anova(lm(y ~ x2), lm(y ~ x1 + x3))` や、入れ子でない glm の `anova()` (どちらのモデルも他方の特別な場合でない) | **R:** F 検定 (例では F 1110、p 4.6e-7)、glm では尤度比検定<br>**rStats.js:** 検定しない。F、p 値、検定の列は NaN (`lmerAnova` と同じ)。`offset()` の差が大きいモデルに含まれない lm どうしも同じ (1.49.2。R は F 検定を出す)。入れ子かどうかは、パラメータの少ないモデルの列が他方の列空間に入るかを、正の重みの行で QR のランクで判定する (重み 0 の行は尤度に入らない) | R: R 本体 |
| D0292 |  | offset の違う glm の `anova()` (`glm(y ~ 1, poisson)` と `glm(y ~ x, poisson, offset = log(y) - x/2)`) | **R:** 尤度比検定 (p = 0.000417)<br>**rStats.js:** 検定しない (NaN)。列と同じく、offset の差も大きいモデルの列空間に入るときだけ入れ子とする | 一般化線形モデル |
| D0451 |  | formula | は文字列で、変数名、`.`、`+`、`-`、`*`、`/`、`:`、`%in%`、`^`、括弧、`0` と `1`、`aov` では 1 つの `Error()`、`lmer` では変量効果の項 <code>(lhs &#124; g)</code> と <code>(lhs &#124;&#124; g)</code> に対応します (lme4 2.0 の共分散の構造 `diag()`・`cs()`・`ar1()` には対応しません)。1.22.0 から[モデル式](formulas.md) の呼び出し (`log(x)`、`I(x^2)`、`poly(x, 2)`、`ns()`、`bs()`、`scale()`、`factor()`、`offset()`、変換した応答) に対応します。バッククォートの名前とほかの関数には対応しません。対比は `contr.treatment` (既定)、`contr.sum`、`contr.helmert` です (`lmer` では `contr.poly` も)。解析できない formula は、R の構文エラーの代わりに "invalid formula: ..." を投げます。変数名は、Unicode の文字、文字の数字 (Ⅰ など)、`.`、ASCII 以外の数字のどれかで始まり (`.` と ASCII の数字は数の始まりです。`_` では始められません)、文字、記号でない数字、結合文字、`.`、`_` が続きます (`転帰 ~ 年齢` が使えます)。これは Windows 版 R より広い範囲です。Windows 版 R は、結合文字 (`नमस्ते`、母音記号のあるタイ文字、分解した é) とBMP の外の文字 (`𝐀`、CJK 拡張 B) を名前に含めません。Linux 版 R はどちらも含めます。 | 式, 混合モデル, 平滑化; R: lme4, splines |
| D0454 |  | R がデータの表示で締めくくる `aovEz` のメッセージ | (欠測値で除いた id、被験者内の空のセル、被験者間の空のセル) は、表示の手前で終わります。 |  |
| D0455 |  | `aovEz` の欠測値 | 応答が `null` か `NaN` ならその id を除きます (afex の "Missing values for ... ID(s)")。応答の無限大はエラーです。id や因子が欠測の行は除きます。被験者内の項の誤差 SSP 行列が特異なときは、その p 値が未補正であることを警告します (afex は何も出しません)。被験者内因子が 1 水準なら、被験者間因子と同じくエラーです (afex は空の表を返します)。 | R: afex |
| D0456 |  | `aovEz` で `between` や `within` に同じ因子名が重複するとき、または両方に同じ名前があるとき | はエラーです("duplicated factor names in 'between': A"、"factors in both 'between' and 'within': A")。afex の `aov_ez` は重複を黙って除き (`between = c("A", "A")` は 1 因子の表)、両方にある名前では "No observations remain after removing missing values" で止まります。重複した名前は打ち間違い (別の因子のつもり) なので、小さいモデルとして当てはめません。 | R: afex |
| D0457 |  | 誤差 SSP 行列が特異なときの `aovEz` | (被験者数が測定数より少ない場合など): car は球面性の補正を出しません("Singular error SSP matrix")。rStats.js は補正ごとに条件を判定します。Greenhouse-Geisser の ε = tr(A)^2 / (p tr(A^2))は 0 でない A なら定義できるので出します。Huynh-Feldt は d - p GG > 0 のときだけ出します (それ以外は NaN。`correction: "HF"`のときは GG で補正)。Mauchly 検定は正則なときだけです。出せないものは警告します。誤差 SSP 行列の固有値は、最大固有値の1e-12 倍、またはワイド形式のデータの平方和の 1e-24 倍以下なら 0 とみなします。判定には (P'P)^-1 の計量での行列を使うので、対比の取り方によりません。そのため、データの丸めだけからなる誤差 SSP 行列 (y = s_i + c_j で s_i = 0.3, 1.7, ... のような、小数の加法的なデータ) は 0 とみなし、どの尺度でも補正と Mauchly 検定を出しません。car も通常の尺度では出しませんが、固有値の絶対しきい値のため、同じデータを 1e100 倍すると W = Inf、p = 1 を返します。 | R: car |
| D0464 |  | 当てはめの比較 | (lm の `anova(fit1, fit2)`、複数の当てはめを渡した `glmAnova`) は、使った行・応答の値・重みが同じことを求めます。R は行数だけを比べます (glm では応答の式が違う当てはめを除きます)。`lmerAnova` も同じ確認をします。 | 一般化線形モデル, 混合モデル |
| D0481 |  | `mauchlyTest` | は、`y` に欠測値がある行と `group` が欠測の行を除きます (`lm(y ~ group)` と同じ)。無限大はエラーです。 |  |
| D0482 |  | 残差自由度がないときはエラー | `aovEz` (被験者数が被験者間のパラメータ数以下) と `mauchlyTest` (完全な行の数が群の数以下)。R は NaN を返します。 | R: R 本体 |
| D0510 |  | 重みがすべて 0 の `lm` | は "all weights are zero" で例外を投げます。R は NA の係数を返します。 | R: R 本体 |
| D0511 |  | 無限の重みを持つ `lm` | は "non-finite weights not allowed" で例外を投げます (`glm` と同じ)。R は列のあるモデルでは"NA/NaN/Inf in 'x'" で止まりますが、列のないモデル (`y ~ 0`) では残差 y、sigma Inf を返します (Issue #302)。 | 一般化線形モデル; R: R 本体 |
| D0518 |  | 事前の重み 0 の行は `vcovHC` と `vcovCL` に入れません | 値は、その行を除いた当てはめのものです (n は重みが 0 でない行の数で、すべての行の重みが 0 のクラスターは数えません)。sandwich はその行を n に数えるのに bread には入れないので、どの type も (n_ok / n)² 倍になり、さらに使った行のてこ比をすべての行に対してリサイクルします(R の警告 `longer object length is not a multiple of shorter object length` が出ます)。テストの fixture ではsandwich の値は 9%〜53% ずれます。 | R: sandwich |
| D0521 |  | てこ比が 1 | sandwich が NaN の行列を返す場合 (てこ比がちょうど 1 のときの HC2〜HC5)、`vcovHC` はその観測を示して RangeError を投げます。てこ比が 1 に近いという R の警告は、有限の結果 (HC0、HC1 と、てこ比が 1 未満の場合) では残します。 | R: sandwich |
| D0522 |  | 観測数と係数の数が等しいときの HC1 | 係数 n / (n − k) (`vcovHC`)、(n − 1) / (n − k) (`vcovCL`) が無限大になり、sandwich は NaN の行列を返します。rStats.js は RangeError を投げます。 | R: sandwich |
| D0527 |  | `vcovCL` の既定の type は、lm では HC1、glm では HC0 です | sandwich と同じです (sandwich の判定では glm はlm ではありません)。 | R: sandwich |
| D0528 |  | `coeftest` と `coefci` | 対角が負、NaN、無限大の共分散は RangeError です (R は `NaNs produced` で NaN の標準誤差を返すか、NaN や Infinity をそのまま統計量と p 値に持ち込みます)。[0, 1] の外の `level` も RangeError です(R は NaN の区間を返します)。使うのは対角だけで、R と同じく対称性は確かめません。`vcov` オプションには、行列(位置で対応させます。p × p か、縮退していない係数についての k × k でなければなりません。R はリサイクルします)、`vcovHC` か `vcovCL` の結果 (名前で対応させます)、当てはめの関数のどれかを渡せます。共分散の関数のオプションは、R の `...` の代わりにクロージャーに閉じ込めて渡します。`parm` は 0 始まりの添字を受け付けます。lmtest と同じく、glm では既定で、どの族でも z 検定と正規分布の分位点を使います。 | R: lmtest |
| D1433 |  | naAction "exclude" は NaN で埋める | (`naAction` のある当てはめ関数、`naResid`、1.43.0): R の `na.exclude` は除いた行の残差・当てはめ値・予測・影響の指標を NA にします。rStats.js は NaN にします (NA がないため、D0399)。R が 0 を置く所 (てこ比、dfbeta、`lmInfluence` の係数の変化) は 0、R が当てはめの残差標準誤差を置く所 (`lmInfluence` の sigma) はその値です。oracle/naaction-behaviour.md、test/naaction143.test.ts、experiments/fuzz1351-na-model.R (1.43.0)。 | R: R 本体 |
| D0892 | 1.29.0 | 残差の自由度が 1 | n = p + 1 では 1 行を除いた当てはめはすべて完全に当てはまり、sigma(i) は 0 / 0 です。rStats.js はsigma(i) とそれを使う測度 (dfbetas・dffits・covratio・rstudent、`lmRstudent` も) をすべての行で NaN にします。R は丸めの具合で、行によって NaN、Inf、0 が混ざります。 | R: R 本体 |
| D0939 | 1.33.0 | proj・modelTables・seContrast・alias・dummyCoef | は当てはめの `data` を引数にとります (rStats.js の当てはめはモデルフレームを持たない。proj・modelTables・seContrast は R の aovlist の方法と同じく Error() 層のある当てはめも扱う)。重みつきの当てはめの modelTables は誤りです (R はヘルプと違う表を返す)。数値の列が複数ある項 (poly) の dummyCoef はすべての係数を返します (R の表は欠ける)。重み 0 の観測の proj は 0 の行です (R は失敗)。 | R: R 本体 |
| D0975 | 1.34.0 | 完全に当てはまる fit の統計量は丸めの残りです | 誤差のない fit の残差は R の QR で約 1e-16 (または厳密に 0)、rStats.js の double-double の最小二乗で約 1e-32 なので、t 統計量・R²・F・rstandard・Cook の距離 (emmeans の t と F 比、simSlopes の t も) は残りどうしの比になり、R の値と違います (3 点の y = x で R は NaN、rStats.js は 3.16)。どちらも要約で "essentially perfect fit" と警告します。 当てはめ全体は厳密でなくても、1 行を除くと残りが厳密に当てはまる場合も同じです (lm の影響の尺度: rStats.js では sigma(i) が厳密に 0 なので rstudent・dffits・dfbetas が ±Inf、covratio が 0。R は丸めの残りから NaN や -9.5e7 などになります)。 | 因果推論, 推定周辺平均; R: R 本体, emmeans |
| D0976 | 1.34.0 | 残差自由度のない区間は NaN で、R の警告 "NaNs produced" は出しません | (R は自由度 0 の qt で警告します): lm の `predict` と emmeans の要約 (`emmSummary`)。lm の `confint` は `warnings` を持たないので、R の "essentially perfect fit" (summary.lm から) と "NaNs produced" もそこでは出しません。 | 推定周辺平均; R: R 本体, emmeans |
| D0458 | 1.44.1 | `Anova` (型 II・III) | は、残差平方和が応答の平方和 (重み付き、中心化しない) の 1e-30 倍未満 (残差が応答の大きさの 1e-15未満で、倍精度の丸めの約 4.5 倍、丸めの水準) のとき "residual sum of squares is 0 (within rounding error)" とします。car はsqrt(eps) そのものと比べるので、単位に依存します (残差 0.01 の `y = 1000 x + e / 100` はどちらも表を返し、同じデータを 1e6 で割ると car だけエラー)。逐次の `anova` と `aovSummary` はそのような残差を 0 とします。1.44.1 より前の境は 1e-24 (残差が応答の1e-12 未満) で、データを丸めとみなしていました: NIST の SmLs07〜09 (1e12 付近で小数第 1 位が違う値) で平方和が 0、F が NaN。2 つの境の間では、0 から遠い応答で R の QR が桁を失い (y = 1e8 + 1e-5 程度の項で F が 1e-4 ずれる)、rStats.js は応答を 0 へ移した場合の値を返します。 | R: car |
| D1607 | 1.49.2 | `seContrast` とスプラインの結果のない入力 | : 行が N 個の観測値でない対比の行列 (`seContrast`)、解のない連立方程式 (`periodicSpline`)、位数が 4 を超えるスプライン (`polySpline`) はエラーです。 | 平滑化 |
| D1702 | 1.49.2 | どの対象者でも同じ (丸めを除く) 対比の `mauchly.test` (`m <- outer(c(5.1, 0.3, 7.7, 2.2, 9.4), c(0.3, 1.9, 2.4), "+")`、`mauchly.test(lm(m * u ~ 1), X = ~1)`) | **R:** 丸め誤差。u = 1 で W 1.9e-7・p 8e-11、u = 0.1 と 3 で NaN、u = 1/3 で W 0<br>**rStats.js:** エラー。球面性は決まらない。対比の一部だけが一定なら W = 0・p = 0 (1.49.2) | R: R 本体; R の誤り: 誤りではない |

<a id="design-choice-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0469 |  | `glmAnova` | は、分布族や link が違う当てはめを拒否します (R は最初の当てはめの分布族をすべてに使う)。 | R: R 本体 |
| D0470 |  | `glmConfint` | は、当てはめ、またはプロファイルの制約付き当てはめが収束しないとき、その限界を NaN にします。1.34.1 から、制約付き当てはめは当てはめ自身の QR の許容を使い、係数が落ち着かなければ逸脱度の規則 (epsilon 1e-10、200 回) で反復し直し、失敗したら直前のプロファイルの点、次に当てはめの他の係数から始め直し、括弧づけの点で失敗したら推定値の側へ半分ずつ戻します。それでも駄目なときだけ限界を NaN にします。`glmConfint` は例外を投げません。 |  |
| D0471 |  | 逆ガウス分布族 | は平均が正であることを求めます (R の validmu はどの値も受け付ける)。反復の途中で平均が 0 以下になるステップは半分にします。R はそのまま作業用の重みが NaN になります。 | R: R 本体 |
| D0512 |  | 行列からの `glm` | `glm` は式のほか、説明変数を行列 (またはベクトル) でも受け取り、`intercept` が false でなければ 1 の列を先頭に加えます。応答はベクトル、二項分布の族では (成功数, 失敗数) の行でも渡せます。行列の各列が 1 つの項です。`glmAnova` は列を 1 つずつ加えるので (行 `"x1"`、`"x2"`、...)、複数の列で表した因子は表の複数の行になります (R の `anova(glm(y ~ X))` は行列 X を 1 つの項とします)。式からの当てはめでは `glmAnova` は項を加えます (1.34.1 から。それまでは式からの当てはめも列ごとでした)。係数の番号 (`glmConfint` の `parm`) は 0 始まりで、切片が最初です。 | R: R 本体 |
| D0513 |  | `glmAnova` は収束していないモデルについて警告します | ("model k has not converged: its deviance is not that of the maximum likelihood fit")。表の値は R と同じです。R の `anova` は、そうした当てはめも何も言わずに検定します。 | 線形モデルと分散分析; R: R 本体 |
| D0514 |  | `glmConfint` はプロファイル尤度の厳密な限界を計算します | R の glm の `confint` は、各係数を標準誤差の約 1/5 の刻みで動かし、尤度比 (またはスコア) 統計量の符号付き平方根にスプラインを通して補間します。テストの fixture では、その限界は厳密な値から最大で標準誤差の 4.5e-4 ずれています。rStats.js は z(b) = qnorm((1 ∓ level)/2) を Brent 法で解きます。当てはめとプロファイルの各再当てはめは係数が変わらなくなるまで反復し (R の逸脱度の相対変化による判定では、係数がまだ sqrt(epsilon)程度動く段階で止まります)、分散パラメータも収束した当てはめのものを使います。限界は、テストのfixture の厳密な参照値 (R で同じように収束させた当てはめから計算したもの) と、標準誤差の 1e-14 まで一致します。信頼水準がごく小さいとき (cutoff が 2^-9 未満、level が約 1.6e-3 未満) は、cutoff を sqrt(2) erfinv(level) の級数で求め、限界は z = 0、±2^-9、±2^-8 での限界を通る逆プロファイルの補間で出します。逸脱度の差ではそれより小さい z を分解できないためです (相対誤差は約 epsilon D / z²)。限界は厳密な値と相対 1e-10 程度まで一致します(切片だけの binomial と Poisson の当てはめ)。R は level 1e-20 で [0, 0] (1 + level が 1 に丸まる)、1e-10 で相対 1.6e-4 ずれます。#179 の前の rStats.js は、そこで ±1.2533e-10 に対し [-7.2e-10, 1.5e-8] を返していました。 1.34.1 の乱数のデータでの照合では、R の限界はさらに大きくずれていました: R の限界での尤度比統計量が 1.23 (cutoff 1.96、残差自由度 2 の quasipoisson: 標準誤差の 0.26)、2.15 と 2.21、0.42、2.571 (cutoff 2.576) (experiments/check135-models-probe1.R、check135-fix-probe3.R)。 | 線形モデルと分散分析; R: R 本体 |
| D0515 |  | 警告 | は表示せずに返します (`setWarningHandler` で handler を設定したときは handler にも渡します)。`glm` の結果の `warnings` に R の警告を入れます (各メッセージは 1 回、最初に現れた順)。Poisson の AIC で R の `dpois` が出す警告 (`"non-integer x = 0.500000"`) と、`1/mu^2` リンクの `sqrt` の警告 (`"NaNs produced"`) も含みます。`glmSummary` と `glmAnova` はそれぞれの警告を返します (`"observations with zero weight not used for calculating dispersion"`、`"using F test with a 'binomial' family is inappropriate"`、`glmAnova` の再当てはめの警告)。`glmResiduals`、影響の尺度、`glmPredict` は警告を返しません。offset のあるモデルの null 逸脱度のための切片だけの再当てはめも、その反復の警告を返します (R の `glm.fit` も出します)。 | 確率分布, 検定; R: R 本体 |
| D0516 |  | ないもの | `etastart` と `mustart` (`start` を使ってください)、`method`、`singular.ok = FALSE`、`x`・`y`・`model` の指定 (モデル行列と応答は常に `model` に保存します)。 |  |
| D0519 |  | 推定関数に絶対の閾値を設けません | sandwich は、推定関数のすべての要素の絶対値が 2.2e-16 未満の行で残差の因子を 0 にするので、尺度の小さいデータ (y × 2^-56) ではゼロ行列になります。rStats.js は w e (lm) と W z (glm)をそのまま使います。ほかに変わるのは、残差がほぼ 0 の行の最後のビットだけです。 | R: sandwich |
| D0523 |  | 桁落ちのない 1 − h | てこ比が 1/2 を超える行では、1 − h を「1 からてこ比を引いた値」でなく、Q の後ろの列のその行の二乗ノルムとして求めます。引き算は h の桁を失い、HC2〜HC5 に eps / (1 − h) 程度の誤差が出ていました(R も同じ)。1 − h = 2.7e-5 のてこ比の大きい行があるとき、HC3 は厳密な値から 5e-13 (sandwich は約 1e-11)。クラスター付きの HC2・HC3 のブロック I − H_gg も、H_gg に 1/2 を超える固有値があるときは、その固有値の 1 − λ をQ の後ろの列から求めます (てこ比の大きい行が 2 行のクラスターにあり 1 − λ = 2.5e-11 のとき、HC3 は厳密な値から5e-8。sandwich と同じ引き算では 3e-5)。ほかのブロックは sandwich と同じ形で作ります。 | R: sandwich |
| D0525 |  | クラスター付きの HC2・HC3 は対称な調整を使います | (Bell and McCaffrey 2002、Pustejovsky and Tipton 2018):各クラスターの残差に (I − H_gg)^(−1/2) または (I − H_gg)⁻¹ を掛けます。H_gg は対称なハット行列W^½ X A X' W^½ のブロックです。HC3 では、これはちょうど 1 クラスター除外のジャックナイフです。sandwich は、重み付きの lm とすべての glm でこの調整の転置を使います (lm で重みがないときのように、重みが各クラスター内で一定なら同じ)。テストの fixture では sandwich の値は 1%〜23% ずれます。特異なブロック (クラスターの固定効果) は、sandwich が NaN (HC2) や意味のない数 (HC3) を返すところで、RangeError です。ほかのクラスターに複数の行があるとき、1 − h が大きいブロックと同じ閾値 (eps^(1/1.3)、sandwich では NaN) を下回る 1 行のクラスターもRangeError です (すべてのクラスターが 1 行なら、てこ比がちょうど 1 のときだけ)。 | R: sandwich |
| D0526 |  | クラスターのラベル | 数、文字列、真偽値 (配列、または数の型付き配列) を、当てはめの入力の 1 行に 1 つ与えます (当てはめが欠測値で除いた行はクラスターからも除きます。それ以外の長さは R と同じくエラー)。欠測したラベルも R と同じくエラーです。数のラベルは R の `as.character` と同じく有効数字 15 桁の文字列で比べます(1 と 1 + 2^-52、0.1 + 0.2 と 0.3 は同じクラスター)。G は使った行の中の異なるラベルの数です。R は因子のすべての水準を、使われていないものも数えます。複数のクラスターの次元の交差は、ラベルの組として作ります。R は "_" でつなぐので、("a_b", "c") と ("a", "b_c") が 1 つのクラスターになります。クラスターが 1 つだけなら RangeError (`at least two clusters are needed`) です。R は `non-conformable arrays` で失敗します。 |  |
| D0529 |  | 悪条件のモデル行列 | 値には、R と同じく当てはめ自身の QR 分解の丸めが入ります (条件数 2e12 のモデル行列で、どちらも厳密な値から最大 1e-3 程度ずれます)。 |  |
| D1264 | 1.35.1 | quasi 以外の分布族でのべき乗リンク | (`glm`、`geeglm`、`svyglm`; 1.35.1, 文書化済み): rStats.js ではエラーです ({ power } は quasi だけのものです)。R の分布族は任意のリンクオブジェクトを受け付けます (λ ≤ 0 の power(λ) は対数リンクで、geepack はこれを当てはめます)。 | 回帰; R: geepack |
| D1315 | 1.35.1 | 重み 0 または欠測値のある svyglm | (`svyglm`, 1.35.1): 標本抽出の重み 0 (無限大の逆確率) は rStats.js ではエラーですが、survey はその行なしで当てはめつつ n には数えます。rStats.js は完全な行を取り、n をその数とします。survey のデザインはすべての行を n に残すので、N 行のうち m 行が欠測のとき、survey の標準誤差は rStats.js の √(N (n − 1) / ((N − 1) n)) 倍で、1 行の欠測では √((n² − 1) / n²) 倍 (わずかに小さい) になります。 | R: survey |
| D1407 | 1.42.0 | 重みつきの glm の fit を渡すと重み 1 で推定する theta.ml・theta.md・theta.mm | (`thetaMl`・`thetaMd`・`thetaMm`、1.42.0): fit を渡すと、MASS はその応答と当てはめた平均を使い、prior weights は使いません (引数 `weights` の既定は 1)。一方 glm.nb 自身の推定は prior weights を使うので、重みつきの glm.nb の fit に `theta.ml(fit)` をかけても、その theta になりません (0.264773 に対して0.294826)。rStats.js の thetaMl(fit)・thetaMd(fit)・thetaMm(fit) は fit の事前の重みを使います。重みを渡したデータの形と同じで、glmNb の fit の thetaMl はその theta です (Choice 16)。 | R: MASS; R の誤り: 誤りではない; 報告: R072 |
| D1409 | 1.42.0 | 0 と 1 の間の応答の負の二項の逸脱度 | (`negativeBinomial`・`glmNb`、1.42.0): MASS の逸脱度は飽和モデルの項にy log(max(1, y)/mu) を使い、0 < y < 1 では y log(y/mu) になりません。y = 0.5 の完全な当てはめの逸脱度は 0.693 で、負の逸脱度も出ます (fuzz1351-regression-glmnb の case 9 で −7.65)。rStats.js は y log(y/mu) (y = 0 では 0) を使うので、そこでの逸脱度と null逸脱度が違います。当てはめ・theta・尤度は一致します (2026-12-10 のユーザーの決定)。 | R: MASS; R の誤り: 誤りではない; 報告: R075 |
| D1414 | 1.42.0 | glmNb の階数の許容値 | (`glmNb`、1.42.0): R の glm.fit は階数を許容値 min(1e-7, epsilon/1000) で調べるので、glm.nb の別名の列は`control` しだいです。epsilon 1e-13 以下では完全に別名の列を見つけられず、1e-12 では切片とほぼ同じ列を残します (重み 1e8 の下での、1e-300 の単位の x = 1e8 + x。重みつきの残差はその大きさの約 1e-12。R の既定の control では、この場合 glm.nb が失敗します)。glmNb にepsilon はなく、許容値は glm の既定の 1e-11 で、そのような列は別名になります。 | R: MASS |
| D1415 | 1.42.0 | thetaMl・thetaMd・thetaMm の引数 | (`thetaMl`・`thetaMd`・`thetaMm`・`glmNb`、1.42.0): 欠測値、負の重み、長さの違う y と mu、dfr <= 0 はエラーです (R はそれぞれエラー、黙って使う、値を返す、Newton 法の道筋の値: dfr 0 で 0・92.3・1.4e114)。残差の自由度が0 の fit にはモーメント推定がありません。1e-300 未満の推定値は R の警告 "estimate truncated at zero" とともに 0 (glmNb はエラー)、1e153 を超える計数はエラーで、theta.ml の `limit` と `eps` は選択肢にありません (根を最後の桁まで求めます)。 | R: MASS |
| D1416 | 1.42.0 | 行の違う negbin の anova | (`glmNbAnova`、1.42.0): R は 40 行と 39 行の glm.nb の fit の anova でも警告なしに表を返します。glmNbAnova はエラーで止まります (尤度比検定には同じデータが要ります)。fit が 1 つなら、R と同じく警告 "tests made without re-estimating 'theta'" つきの glm の逐次の表です。 | R: MASS, R 本体 |
| D1417 | 1.42.0 | theta = Inf の family | (`negativeBinomial`、1.42.0): R の `negative.binomial(Inf)` は glm で有効な最初の一歩を持ちません("no valid set of coefficients has been found")。rStats.js の theta = Infinity の family は Poisson の family です (分散 mu。逸脱度と作業用の重みも Poisson の形なので、1e200 付近の計数も poisson と同じく当てはまります)。theta <= 0 はどちらもエラーです。 | R: MASS |
| D1420 | 1.42.1 | glm の半減の二つの出口 | (`glm`、1.42.1。D0087 の規則): 25 回半分にしても一歩の逸脱度が前の反復の値を下回らないとき("inner loop 3; cannot correct step size"。悪条件の逸脱度の丸めの底にある当てはめ)、rStats.js は前の反復、つまり経路で最もよい点を返します (以前は最後に半分にした係数を返し、その逸脱度は前の反復より、また R の当てはめより高くなっていました。fuzz135-models の#1291 quasi、#1619 quasibinomial)。また、最小二乗の階数が前の反復より下がった反復では一歩を半分にしません (分離したデータで作業用の重みがアンダーフローして列が別名になり、一歩が別のパラメータ化へ移る)。そこでは R と同じく一歩を受け入れます (rStats.js は逸脱度 0.0056 で「収束」と止まり、R の当てはめは 5.3e-10 に届いていました。#1693)。R の glm.fit にはどちらの規則もありません (すべての一歩を受け入れる)。experiments/glm1421-log.md、oracle/glm1421-behaviour.md の Choice 1。 | R: R 本体 |
| D1500 | 1.47.0 | プロファイルの根であることを確かめた `glmConfint` の限界 | (`glmConfint`、1.47.0): すべての限界について、見つけた根でプロファイルを計算し直し、それが閾値に届くこと (1e-4 まで) を確かめます。R との照合の試験では、計算したプロファイルが閾値を飛び越えただけの所を 30 個の限界として返していました。分離した、または飽和した二項のデータ (と準分離したロジットの当てはめ) では、尤度比の統計量は当てはめが倍精度の範囲を出るまで 0 のままで、限界はその点でした (exp(-eta) がアンダーフローする 745.14、または 2e13 まで)。rStats.js はそこで無限大の限界を返すようになりました。制約した当てはめが別の出発点から別の極大に達して、計算したプロファイルが閾値を飛び越える所 (cauchit の当てはめ、log リンクの逆ガウス) では NaN です (D0470 と同じ)。閾値より下で平らになるプロファイル (推定値からある距離とその 2 倍の距離で符号つきの根が閾値の 1e-9 まで同じ) では限界は無限大です (1.47.0、W3)。遠くの分離した poisson のデータ (以前は NaN: 閾値 -1.96 で z -2.14 の -4.7e14、当てはめが倍精度の範囲を出た所の飛び) と、群の平均が大きくなるにつれ群の係数のプロファイルが 1.774 < 1.96 にとどまる log リンクの逆ガウス (fuzz135-models の case 1875: 以前は 1178 標準誤差の所。R の限界は NA。experiments/w147/w3/33-confint-glm.R) がその例です。分散を推定する完全な当てはめ (残差が丸めの大きさ、分散 1e-31) では逸脱度がプロファイルを分解できないので、区間が縮むときプロファイルの限界が近づく Wald の限界を返します。R の confint はそこで格子かスプラインの端を返すか、失敗します。experiments/w147/w1num2/log.md (項目 7)、experiments/w147/w1num2/c7-profile.mts。 | R: R 本体 |
| D1583 | 1.48.0 | glmNb に `epsilon` はありません | (`glmNb`、1.48.0): R の `glm.nb(control = glm.control(epsilon = ...))` は、交互の繰り返しの停止規則と、内側の各 glm の収束の両方を決めます。許容誤差が緩い (1e-3 以上) と、R は経路に依る値で 1 回から 3 回の繰り返しの後に止まります (例: theta 1.94906934。繰り返しの結果は 1.94904164 と 1.94993351 で、epsilon 0.1 では Poisson 当てはめの theta.ml を使う最初の負の二項当てはめで止まります)。経路は公開された出力からは再現できず (3 つの実験、experiments/w148/b7/08-10)、glmNb は常に自前の厳しい収束 (theta で 1e-13) まで繰り返します。これは R の既定の epsilon で約 1e-8 までの精度の結果と一致します。 | R: MASS |

<a id="design-choice-model-selection"></a>

### モデル選択

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0746 | 1.15.0 |  | 当てはめと、当てはめに使ったデータフレームを受け取ります (`step(fit, data, options)`)。rStats.js の当てはめはデータを持たないためです。当てはめの options (weights・offset・family・contrasts・levels) は結果の外に覚えておくので、glm の結果の写し、重みのある lm の結果の写しは受け付けません。 |  |
| D0747 | 1.15.0 |  | trace は表示せずに返します (`visits`: 各モデルと並べ替えた表)。`keep` はありません。`scope` は式を文字列で受け取り、`.` は受け付けません (項を並べてください)。 |  |
| D0748 | 1.15.0 |  | lm の規準は RSS の対数から計算するので、応答が 1e±300 でも元のデータと同じ経路になります (R は 1e300 では RSS が溢れて動かず、1e-300 では "AIC is -infinity" で止まります)。応答に大きな共通の値 (1e15) があるとき、rStats.js の規準は丸めたデータの値です (R はそこで 0.4 ずれます)。 | R: R 本体 |
| D0749 | 1.15.0 | `step` | 重み 0 の行のある gaussian の glm: R の AIC は (その行の log 0 のため) Inf で、R の `step` は動きません。rStats.js の glm はその行を尤度から外すので、探索はその行を除いたデータと同じになります。 | R: R 本体 |
| D0751 | 1.15.0 | `glm` | このために `glm` に式の入口を足しました (`glm(formula, data, options)`)。式の文法は `lm`・`glmer` と同じです ([モデル式](formulas.md) の呼び出しが使え、binomial の応答は 2 つの列名の `cbind(successes, failures)`、weights と offset は配列か列名)。binomial の応答の文字列は factor として読みます (最初の水準が失敗)。R の `glm` は文字列の応答を受け付けません。 | 一般化線形モデル, 線形モデルと分散分析; R: R 本体 |
| D1313 | 1.35.1 | 負の scale、または lm で test が "LRT" の step、drop1、add1 | : 負の scale は rStats.js ではエラーですが、R は lm と glm の extractAIC ではこれを無視し、glm の表の逸脱度の変化をこれで割ります。lm の当てはめでの test "LRT" は (glm と同じく) "Chisq" として扱われますが、R の lm の drop1 と add1 は "none"、"Chisq"、"F" だけを受け付けます。 | R: R 本体 |
| D1637 | 1.49.2 | 切片のないモデルの `drop1`・`step`・`stepAIC` | : 項を除いたモデルは、その項のない式のモデルです。R は当てはめの行列からその項の列を抜くので、最初の因子を除くと次の因子の対比の列が残ります (`y ~ h + g - 1` の h で RSS 64.393、F 4.595。式 `y ~ g - 1` では RSS 25.953、F 0.1223)。 |  |

<a id="design-choice-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0520 |  | `type: "const"` は当てはめのモデルに基づく共分散です | (R の `vcov(fit)`。lm では σ̂² (X'WX)⁻¹、glm では`summary.glm` の分散パラメータ × (X'WX)⁻¹)。sandwich の `"const"` がこれになるのは重みのない lm だけです。重み付きのlm では重みのない X'X を、glm では Σ (W z)² / (n − k) を使い、テストの fixture では `vcov(fit)` から 7%〜75%ずれます。`sandwich: false` の meat は、そのサンドイッチが `vcov(fit)` になるものです (omega_i = 分散パラメータ× W_i / phi_s²)。 | R: R 本体, sandwich |
| D0530 |  | 順序ロジスティック回帰 | `polr` の `method: "cauchit"` は標準 Cauchy 分布を使います。MASS 7.3-66 の`cauchit` はこの標準モデルを当てはめません。また、新しいデータの予測では、`lm` や `glm` と同じく式の offset を含めます。MASS 7.3-66 の `predict(fit, newdata)` は、当てはめでは offset を使うのに予測でだけ落とします。MASS の不具合と思われます。観測のない水準 (または重みがすべて 0 の水準) と、入れ子でないモデルの比較はエラーにします。MASS は前者で有限ですが意味のない推定値を返し、後者では負の尤度比統計量を返します。 | 一般化線形モデル, 線形モデルと分散分析; R: MASS |
| D0531 |  | ロバスト回帰 | MM は決定的な S 推定量を出発点に使い、`init: "lts"` は決定的な部分集合の探索を使います。MASS の MM の出発点と LTS の探索は乱数抽出に依ります。`init` は method "MM" では無視されます (R と同じく 1.48.0 から)。観測値の重みを付けた MM はここでは断ります。観測値の半分より多くが厳密に 1 本の直線上にあると、当てはめの尺度は 0 になり、推論は警告付きで NaN になります。MASS は丸め誤差程度の尺度を報告し、そこから標準誤差を計算します。 | R: MASS |
| D0532 |  | 非線形回帰 | 既定の反復は解まで進みます。R の既定の停止規則はその手前で止まることがあります。プロファイル信頼区間は厳密な根ですが、R はプロファイルの格子点を補間するため、最大 0.47% 程度ずれます。完全一致では推定値を返し、推論値は NaN になります (R はエラーで停止します)。初期値がない場合や観測数がパラメータ数以下の場合は、反復前にエラーにします。`port` は PORT ライブラリではなく、独自に実装した境界つき Gauss-Newton 法です。 | R: R 本体 |
| D0533 |  | 同点のあるデータでの rank 区間 | (`se: "rank"` の `rqSummary`。1.49.2 で書き直し): 観測値が同点だと、複数の残差が同時に 0 になるか、2 つの交換が同等になり、順位の反転の経路が決まりません。rStats.js は、同点をごく小さなノイズで離したデータの端点 (いくつかの経路の真ん中) を返します。行の順、共変量の単位や符号にはよりません。quantreg は経路の 1 つを取り、どれになるかは行の順で変わることがあります (あるデータでは −0.20035、−0.08924、0.29386)。共変量の値が 2〜4 種類の同点のあるデータでは、780 個の端点のうち 736 個が一致します。解そのものが一意でないときは、推定値と経路の始まりが R と同じく行の順によることがあります。−y の 1 − tau での端点は、quantreg と同じく、符号を変えたものと違うことがあります。選ばれた解の違いであり、R の不具合ではありません。 | R: quantreg |
| D0534 |  | 未対応 | 要約の標準誤差 `se: "iid"` (R の sparsity の定義を公開された出力から確かめられませんでした。平均の計画行での Siddiqui 推定量でも、残差の分位点の差でも、行の密度の調和平均でもありません。experiments/w148/b7/01-03) と、`iid: false` の場合の順位の区間。これらは明示的な未対応オプションのエラーで断ります。`"rank"`・`"nid"`・`"ker"`・`"boot"` は対応しています。`"ker"` と `"boot"` (1.48.0) は観測値の重みの場合には提供しておらず、`"boot"` は `bsmethod: "xy"` のみを受け付けます (R の pwy・mcmb・wxy・wild・cluster は提供しません)。その反復は、パッケージの乱数列から作られます (R の `set.seed(s)` に対応するのは `setSeed(s)`)。 | R: R 本体 |
| D0535 |  | 固定した尺度 | rStats.js は、`scale.fix` と指定した尺度を固定して、文書化された推定方程式を解きます。R 4.6.2 と geepack 1.3.13 はこの呼び出しでエラーになります (GEE の動作仕様書を参照)。これは geepack の不具合であり、rStats.js が採用した数値上の違いではありません。 | R: geepack |
| D0536 |  | クラスターの行順 (既知の違い) | 同じクラスターの行は連続している必要がありません。rStats.js は内部でまとめ直し、当てはめ値や残差を元の行順で返します。R は、id が連続している区間ごとに別のクラスターとして扱います。 |  |
| D0537 |  | 未対応 | 補助関数 `genZcor` と `fixed2Zcor` は公開していません。検証済みの `zcor` の入力は受け付けます。クラスターを除いた標準誤差 `"jack"`・`"j1s"`・`"fij"` は 1.48.0 から対応しています (`"jack"` と `"j1s"` は R と同じく 1 つの値です。係数・尺度・相関パラメータの数を q とした因子 (K - q) / K を、当てはめの推定値について使います)。ただし `scale.fix` の場合は対応しておらず (R で確かめていません)、`"fij"` は `zcor` の場合に対応しません。 |  |
| D0538 |  | 収束 (既知の違い) | rStats.js は各ペナルティ値について KKT 条件を満たす最適解まで解きます。R の既定の当てはめは、収束していないことがあります。iris の multinomial 例では、既定の係数が厳しい当て直しと最大 2.3 異なり、交差検証の `cvm` は 1.2e-5 異なります。rStats.js は厳しい当て直しと比べます。これは既定の当てはめの収束状態の違いであり、R の不具合ではありません。 |  |
| D0539 |  | lambda 経路 (既知の違い) | R の経路の一部を文書化された方法で再現できない場合、rStats.js は別の経路に置き換えず、実際に当てはめたペナルティ値を返して違いを記録します。 | R: R 本体 |
| D0540 |  | 交差検証と multinomial の範囲 | grouped と ungrouped の両方の CV 要約に対応し、multinomial も grouped と ungrouped のペナルティを使えます。R の既定の当てはめが収束しないデータがあるため、デモでは multinomial を使いません。 |  |
| D0541 |  | 対応していないもの | 乱数による fold の生成 (交差検証では `foldid` を明示します) と、経路外の厳密な再当てはめ (`exact: true`) です。経路外の値は log-lambda 補間で求めます。 |  |
| D0739 | 1.14.0 |  | 係数は尤度の厳密な最大値です (Newton 法で機械精度まで)。nnet の BFGS はそれより早く止まります: 既定では 1e-5 程度手前 (`experiments/multinom114.R` で 6e-5)、`reltol = 1e-16` でも 5e-8 程度です。対数尤度は 17 桁一致します。`maxit` は Newton 法の反復の回数です (既定は 100)。 | R: nnet |
| D0740 | 1.14.0 | `subset` | 式とデータフレームで与えます (応答の行列、`censored`、`subset` はありません。対比は処理対比・和対比・Helmert 対比です)。2 水準のときの係数は 1 行の行列で、`multinomPredict(..., { type: "probs" })` は 2 列を返します (R は 2 番目の水準の確率を返します)。 | データフレーム; R: R 本体 |
| D0741 | 1.14.0 |  | 定数の列や別の列で表せる列は、警告 (`design appears to be rank-deficient, so dropping some coefs`) を出して除き、係数を NaN にします。R はすべての係数を残し、それらは識別できません (逸脱度は同じです)。`edf` は推定した係数の数です。 |  |
| D0742 | 1.14.0 |  | 当てはめの前に各列を中心化し、2 のべき乗で割るので、共変量の尺度や大きな共通の値に依りません。R の当てはめは 1e±150 付近の共変量で崩れ (逸脱度が 45 ずれます)、1e300 付近で止まり (`infinite or missing values in 'x'`)、1e8 や 1e15 の共通の値でも崩れます。1e±200 付近の重みでも R の当てはめは崩れますが、rStats.js の係数は変わりません (`experiments/multinom114-edge.R`)。R の標準誤差は、共通の値が 100 の共変量でもう崩れます (当てはめは正しいのに、x1 の標準誤差が 0.247 ではなく 0.0033、切片が 24.7 ではなく 1e-4 になりました)。rStats.js の標準誤差は、ずらす前の当てはめを厳密に変換したものと一致します (`experiments/multinom114-edge2.R`)。 | R: R 本体 |
| D0743 | 1.14.0 |  | 分離したデータ (最大値が存在しない) では、R は最適化が止まったところで止まります。rStats.js は `converged: false` と警告 `fitted probabilities numerically 0 or 1 occurred: ...` を返します。係数は異なります。 | R: R 本体 |
| D0744 | 1.14.0 | `multinomSummary` | `multinomSummary` には ReactiveStat が計算するものを加えています: Wald の p 値 2(1 − Φ(\|z\|))、オッズ比、擬似 R²。擬似 R² の null モデルは、モデルが使った行での切片だけの当てはめで、n はその重みの合計です。件数を重みで渡しても、行を並べたときと同じ値になります (1.49.2。1.49.1 までは行の数) (ReactiveStat は応答のあるすべての行に当てはめ、`nrow(data)` で割るので、説明変数に欠測値があると異なります)。 |  |
| D0745 | 1.14.0 | `setSeed` | `multinomPredict(type: "class")` は R と同じく同点を決めます (`max.col`: 相対 1e-5 以内、最初の後の同点ごとに一様乱数 1 つ)。そのため同じ `setSeed` の後では R と同じクラスになります。 | 乱数; R: R 本体 |
| D1458 | 1.14.0 | `multinom` | `multinom` は、応答のある水準のすべての行の重みが 0 のとき "group ‘d’ has only rows of weight 0: its coefficients are not identified" と警告します。nnet はその水準を黙って残し、その水準の係数は確率 0 へ向かう方向のどこかで止まります (1.44.3、experiments/review1443-regression1.md の G5)。 | R: nnet |
| D0761 | 1.17.0 | `df` | 式とデータフレームを受け取ります (`tobit(formula, data, { left, right, dist, df, weights })`)。t 分布の自由度は R と同じ `parms` か `df` で受けます (どちらか一方。`survreg` も同じです。R では `df =` はエラーになります)。結果は `survreg` のものに、式の係数名と打ち切りの件数を加えたものです。 |  |
| D0764 | 1.17.0 | `survreg` | 位置・尺度の分布で、応答の大きさが 1 から遠い (2^±30 を超える) ときは、2 の冪で割って当てはめ、厳密に戻します。応答が 1e-150 程度のとき R の当てはめは正しく、`survreg` の反復は正しくありませんでした (R 自身の結果も、尺度をそろえた当てはめと 2e-7 ずれます)。1e150 程度では両方とも失敗します。 1.34.1 からは `survreg` 自身も、gaussian・logistic・t・extreme の応答の広がりが 2^±10 を超えるときは 2 の冪で割って当てはめます (反復は応答自身の対数尤度に対する R の規則で止めます)。約 2e4 からそれまでの当てはめは失敗しており、R は 1e5 から係数を落とします (D1015)。 gaussian の `tobit` で応答が 2^±31 (約 2e9、または 5e-10 未満) を超えると、R はもう要約を出しません ("This model has zero rank"。experiments/scalesilent-probe2-tobit)。 | R: R 本体 |
| D0765 | 1.17.0 |  | 尤度は Fisher scoring で収束するまで最大化します。R の BFGS と scoring はその手前 (最大点から相対で 1e-7 程度) で止まるので、推定値とそれから求める値は R と 1e-6 程度で一致します。反復回数は rStats.js のものです。 | R: R 本体 |
| D0766 | 1.17.0 |  | 応答の 0 や 1 はエラーです。R は台を拡張したベータ分布 ("xbetax"、Kosmidis と Zeileis 2026) に切り替えますが、rStats.js にはありません。オフセット、`phi = FALSE` (精度を局外母数として扱う)、`hessian = TRUE` もありません。 |  |
| D0769 | 1.17.0 | `betaregSummary` | `betaregSummary` は表・AIC・quantile 残差の 5 数要約を返します。R の表示そのものではありません。 | R: R 本体 |
| D0771 | 1.17.0 |  | 表は `{ counts, dim, names, levels }` (counts は R の順) か入れ子の配列です。周辺は名前か 1 始まりの番号で指定します。当てはめとパラメータは常に返します。パラメータの名前は `paramNames` にあります (オブジェクトでは数字の名前が先に並んでしまうため)。`iter` は 1 以上です (R は 0 のとき "incorrect specification of 'table' or 'start'")。 | R: R 本体 |
| D0772 | 1.17.0 |  | 反復は R と同じ (start を合計に合わせる、各周期の偏差は各調整の前にとる、R の緩い既定値 `eps = 0.1`) なので、当てはめは丸めの範囲で R と一致します。度数が 1e300 程度でも統計量を溢れずに計算します (R は NaN)。 | R: R 本体 |
| D0773 | 1.17.0 | `loglm` | データフレームを渡した `loglm` は、`levels` で順序を指定しない限り各因子の水準を並べ替えます (R は因子の水準の順)。 | R: R 本体 |
| D0784 | 1.18.0 |  | `btm(contests, options)` は列名 (`outcome`・`player1`・`player2`)、応答のない式 (`"~ .."`・`"~ .. + home"`・<code>"~ x[..] + (1 &#124; ..)"</code>)、`predictors` の対象の共変量 (水準ごとに 1 行)、`contestCovariates` の対戦の変数 (列の組) を受け取ります。`br = TRUE` (Firth) はありません。 |  |
| D0785 | 1.18.0 |  | PQL は、作業用モデルの REML 尤度を σ が最大にする固定点まで解きます。BTm は許容誤差 (既定 1e-6、σ で固定点から 1e-7 ほど)で止まります。変量効果があるときの逸脱度と AIC は NaN です (BTm の NA)。 |  |
| D0852 | 1.25.0 | 外側の閾値は ±∞ です | R は P(Y = 1) を F(θ₁ − η) − F(−1e5 − η) で計算します。cauchit リンクでは F(−1e5) が3.2e−6 なので、R の外側の確率・対数尤度・推定値がずれます (wine のデータで 3.2e−6、2.8e−4、5e−5)。`type: "linear.predictor"` は外側のカテゴリで ±Infinity (SE 0) を返します (R は ±1e5 − xβ)。 | R: R 本体 |
| D0853 | 1.25.0 | 最適解まで反復します | clm は Newton の歩幅が相対 1e−10 を下回るまで (R は \|勾配\| < 1e−6 で止まり、推定値が1e−13〜1e−9 ずれます)。clmm の内側の Newton は \|勾配\| < 1e−13 まで (R は 1e−4 で、wine のデータでは既定の対数尤度を3.5e−6 ほど大きく出します)、外側の最適化は 1e−8 ほどまで (R の nlminb は 1e−5 近くで止まります)。clmm の共分散は最適解でのRichardson 補外つきの数値 Hessian からです。R は止まった点での数値 Hessian からなので、許容誤差によって標準誤差が 1 % ほど変わります。 | R: R 本体 |
| D0854 | 1.25.0 | 尺度 | 1e±300 の共変量 (位置・尺度・名義)、1e±300 の重み、大きな共通の値でも、尺度 1 のときと同じ当てはめになります(列を 2 の冪で割り、閾値の構造に共通のずれがあるときは位置の列を中心化します)。広がり 10 の x + 1e8 は clm では別名になりません (平均込みのノルムに対する R の QR は落とします)。clmm では R や lme4 と同じく別名になるので、中心化してください。I〜III 型の Wald の表は尺度を外した列で計算します (X'X が桁あふれしません)。倍精度に入らない分散 (1e−300 の共変量) は`clmVcov` でだけ桁あふれし、標準誤差は正確です。 | R: lme4 |
| D0855 | 1.25.0 | 応答を `newdata` に入れた予測 | は、R の文書どおり与えたカテゴリの確率を返します。R 4.6.2 は "non-conformable arguments" で失敗します。**累積確率の区間**は確率の区間と同じくロジット尺度でとります (R は確率の尺度で対称にとるため[0, 1] をはみ出すことがあります)。 | R: R 本体 |
| D0856 | 1.25.0 | プロファイル尤度の限界 | は尤度比統計量の符号付き平方根の厳密な根です (R は約 8 段のプロファイルをスプラインで補間し、1e−5〜1e−4 ずれます)。`parm` は効きます (R は警告を出して無視します)。限界に届かないプロファイルは警告つきで ±Infinity、特異な当てはめでは NaN です。 |  |
| D0857 | 1.25.0 | 特異性の判定は相対的です | (最小の固有値 ≤ √ε × 最大。R の √ε は絶対値なので、重み 1e−6 の当てはめを特異とします)。 |  |
| D0858 | 1.25.0 | nominal_test と scale_test は当てはめの設定で当てはめ直します | R は clm に `control` を渡したとき当てはめ直しに失敗し、表が NA の行になります。 | R: R 本体 |
| D0859 | 1.25.0 | clmm の求積 | Laplace 近似、適応の規則 (nAGQ > 1)、非適応の規則 (nAGQ < −1) は、同じ母数で R と 1e−12 で一致します。R の非適応の規則は、exp(−x²) の規則の節点 x_k を尺度を変えずに使い (b = sd·x_k)、重みを w_k e^{x_k²} φ(x_k) とします。これは正しい規則で、標準正規の規則 (b = sd·z_k) と極限は同じですが、少ない点では値が違います (7 点で −81.554 と−81.669)。rStats.js は R の規則を使います。 | R: R 本体 |
| D0860 | 1.25.0 | clmmPredict | は R にない関数です (R の ordinal には clmm の predict がありません): 変量効果を 0 (母集団、emmeans と同じ) またはその条件付きモードとしたときの確率を返します。 | R: emmeans, ordinal |
| D0861 | 1.25.0 | clmm の vcov | は R の分散の母数 (`ST1`、…: スカラーの項 1 つなら log sd、それ以外は Cholesky 因子の成分で対角が先) を含みます。境界 0 のものは警告つきで外します (R は黙って外します)。 | R: R 本体 |
| D0863 | 1.25.0 | emmeans | latent・linear.predictor・cum.prob・exc.prob・prob・mean.class・scale の各モードは、clm で R と 1e−11 で一致します (尺度モデル、clmm、polr では R の当てはめの精度まで)。名義効果があるとき、latent の平均は名義の計画行列のグリッド平均を使います (wine のデータでの R の値。R は規則を文書にしていません)。 | R: emmeans |
| D0919 | 1.31.0 | getInitial | は自己開始モデルの最小二乗の当てはめを返します (R の初期値はそれと約 1e-7 で一致し、SSfol のものは収束していない始点)。R の初期値の手順が失敗するノイズのないデータも当てはめます。 | R: R 本体 |
| D0920 | 1.31.0 | mle の confint | 既定ではプロファイル尤度の正確な根です。R はプロファイルの格子を補間します (z のスプラインを線形に逆に引く):滑らかな尤度で根から相対 1e-4、境界に近い二項の限界で 87% ずれます。`method: "spline"` で R の補間。プロファイルが届かない側だけ NaN (R は両側で NA)。 | R: stats4 |
| D0958 | 1.34.0 | `typeMeasure: "auc"` の `cvGlmnet` | は、fold の平均が 10 以上でも 10 未満の fold や 1 類だけの fold があると deviance に替えます。R の cv.glmnet はそのとき AUC のままです (替えるのは平均が 10 未満のときだけで、警告を出します。1.34.0 からは rStats.js も同じ)。そのような fold での R の AUC (重み付きの集計) は再現できず、経路の長さも違った (R は 45・52 本、rStats.js は 58・61 本) ので、deviance に替える扱いを残しています。どの尺度を使ったかは結果の `name` で分かります。 | R: glmnet |
| D0959 | 1.34.0 | `maxit` 以内に収束しない lambda での `glmnet` | は経路を最後まで計算し、各 lambda の収束を `converged` に記録します。R の glmnet はその lambda で経路を打ち切って警告します ("Convergence for kth lambda value not reached after maxit=... iterations; solutions for larger lambdas returned")。条件が起きないので、この警告は出しません。 | R: glmnet |
| D0960 | 1.34.0 | 分散が負のときの `mleConfint` | (共分散の対角が負) は R の警告 "NaNs produced" を付けて限界 NaN を返します。R の confint は警告のあとエラーで止まります。 | R: stats4 |
| D0969 | 1.34.0 | `mleProfile` の `maxsteps` | 各側に `del` 標準誤差の歩幅で最大 `maxsteps` 歩です。R は各側の最初の 1 歩だけその歩幅で、その後は小さい歩幅で続けます (maxsteps 2・del 0.5 で R は 13 点、rStats.js は 5 点)。既定の格子 (100 歩以内に zmax に届く) は同じです。 | R: stats4 |
| D1197 | 1.35.1 | 対戦のないプレーヤー | (levels を指定した `btm`、`btAbilities`; 1.35.1): その能力は推定できません (BTm の係数は NA)。BTabilities は分散 0 を、rStats.js は NaN を返します。 |  |
| D1262 | 1.35.1 | maxit での geeglm の警告 | (`geeglm`, 1.35.1): 反復が maxit で止まったとき、rStats.js は "geeglm did not converge in <maxit> iterations" と警告します。geepack は反復がどう止まっても警告しません (値は一致します。geeglm の停止規則は geepack のものです)。 | R: geepack |
| D1266 | 1.35.1 | geeglm のクラスターと zcor | (`geeglm`, 1.35.1): rStats.js は使った行 (欠測値のある行や重み 0 の行は除く) からクラスターをつくるので、zcor はそれらの対ごとに 1 行を持つ必要があり、zcor は userdefined と fixed の構造でだけ使います。geepack は重み 0 の行を残し (その値は NaN か独自の値)、与えた zcor をほかの構造でも読みます (independence: alpha はゼロとして報告。exchangeable と ar1: クラスターごとに 1 行でなければエラー。unstructured: 列ごとに 1 つの alpha)。 | R: geepack |
| D1269 | 1.35.1 | geeglm の後続関数での定数の応答 | (`geeglm` とその後続関数; 1.35.1; D0979 と同じ): 尺度または当てはめ平均が退化します (定数 0 の度数には有限の推定値がなく、定数のガウス応答は尺度が 0)。Wald 統計量、CIC、QICC は、それぞれの反復が止まる場所で Inf、0、NaN になります。 |  |
| D1270 | 1.35.1 | geeglm の alpha のモーメント推定 | (`geeglm`, 1.35.1): rStats.js はこれを [−0.99, 0.99] に制限し、作業相関が正定値のままになるようにします。2 行のクラスターが 3 つあるとき、推定値は境界に達しますが、geepack は alpha が −1 に達する、またはそれを超えることを許します (共分散が 1e-26 付近で alpha が −1.0000000000000002、anova の df が 0 で "NaNs produced")。 そこでの geepack の分散や基準は丸めの雑音で、共変量の単位で変わります (x1 を 2^20 倍すると分散0.8177 が 1.6e-15 になる。1.47.0、experiments/w147/w3/44-gee-pow2.R)。 | R: geepack |
| D1271 | 1.35.1 | オフセットなしの当てはめで newoffset を与えた glmnet の予測 | (`glmnetPredict`, 1.35.1): R の predict.glmnet はそこで newoffset を無視します。rStats.js は与えられたオフセットを加えます (これを与えなければ、rStats.js は R の予測を返します)。 | R: glmnet |
| D1272 | 1.35.1 | 2 点の自動パスでの cvGlmnet | (`cvGlmnet`, 1.35.1): R の master パスの最初の lambda は 9.9e35 なので、各分割は自分自身の帰無の当てはめと 2 番目の lambda にそろえられます。rStats.js は分割を master パスの lambda にそろえるので、cvm、cvsd と選択が異なります (nlambda が 3 では両者は一致します)。 | R: R 本体 |
| D1274 | 1.35.1 | 係数の上下限が 0 の glmnet と、短い分割パスでの cv.glmnet | (`glmnet`、`cvGlmnet`; 1.35.1): ある列の限界がちょうど 0 のとき、R はパスを fdev で終えず (fdev の既定では 62 のところ 100 個の lambda)、制御の設定をセッションに残します。すべての列で下限と上限が 0 のとき、R は自動パスの最初の lambda に NaN、それ以外に Inf を返します。cv.glmnet は分割のパスが短いと失敗します ("length of 'dimnames' [2] not equal to array extent"、"need at least two non-NA values to interpolate")。rStats.js はパスを fdev で終え、帰無の当てはめでの勾配からパスを取り、交差検証します。 | R: glmnet; R の誤り: 誤りではない |
| D1277 | 1.35.1 | 1e300 付近の度数での loglin | (`loglin`, 1.35.1): 絶対の eps 0.1 はその丸めより小さいので、rStats.js の反復比例尺度法は "algorithm did not converge" と警告します。R は警告しません (その偏差がオーバーフローしたため)。 | R: R 本体 |
| D1278 | 1.35.1 | 当てはめ値が 0、またはすべての次元で水準が 1 つの表の loglin のパラメータ | (`loglin`, 1.35.1): 当てはめ値が 0 だと log(fit) には和が 0 の有限なパラメータ化がなく、rStats.js はすべてのパラメータを NaN (R の NA) と報告しますが、R は −Inf、Inf、NaN をいくつか返します。すべての次元で水準が 1 つの表では、R のパラメータは切片だけですが、rStats.js はすべての項を、その唯一のパラメータ 0 とともに列挙します。 | R: R 本体 |
| D1281 | 1.35.1 | nobs が負の mle | (`mle`, 1.35.1): R の BIC は log(nobs) について "NaNs produced" と警告します。rStats.js の BIC は警告なしで NaN です。 |  |
| D1284 | 1.35.1 | SSlogis の getInitial | (`getInitial`, 1.35.1): rStats.js の開始値はすべての行の最小二乗の当てはめです。R の自己開始ルーチンは相異なる x ごとの y の平均で動くので、x に同順位があると値が動き (ここでは最大 0.1)、相異なる x が 4 未満のときは停止します ("too few distinct input values to fit a logistic model")。 | R: R 本体 |
| D1286 | 1.35.1 | 失敗する順序モデルの drop1 と anova の再当てはめ | : どちらも項の行に NaN (R の NA) を返します。rStats.js は警告も出します ("x1: Model failed to converge ..."、"g: Not all thresholds are increasing ...")。 | R: ordinal |
| D1290 | 1.35.1 | 順序モデルの外側の線形予測子、confint の parm、別名の項 | (`clm`、`clmConfint`、`clmAnova`; 1.35.1): 最初と最後のカテゴリーの外側の閾値での線形予測子は ±Infinity です (R は ±1e5 から xβ を引いたもので、無限の閾値の代わりです)。confint.clm は (ヘルプにあるとおり) parm を無視しますが、rStats.js の parm は行を選びます (1 未満の位置、小数、または別名の名前はエラー)。Type I〜III の表は、係数がすべて別名の項を除きますが、R はそれを NA つきで列挙します。 |  |
| D1291 | 1.35.1 | 条件の悪いまたは分離したデータでの順序モデルの当てはめ | (`clm`、`polr`; 1.35.1): R は、自身のパラメータでのヘッセ行列 (列の尺度に依存する) でヘッセ行列が特異、またはモデルがほぼ識別できないと判定します (コード 1〜3、"Rescale variables?")。rStats.js は、中心化して 2 のべきでスケーリングした列で判定します。分離したデータではどちらも収束せず、止まる点が異なります。分離に近いと最大値はある方向にほぼ平坦で、係数はその上の別の点です (逸脱度は 1e-7 以内で一致します)。 |  |
| D1292 | 1.35.1 | clm の maxIter | (`clm`, 1.35.1): maxIter が 0 のとき、歩みなしで開始値でモデルを評価します (与えた推定値で当てはめを評価するのに使います)が、R の clm は Newton 法の歩みを 1 つ進めて "iteration limit reached" と警告します。最大値の手前で maxIter により止まるとき、到達する点は Newton 法の歩みの経路によります。rStats.js は単純なモデルでは R と同じ経路をたどりますが、ステップ半減、尺度モデルの開始値、構造のある閾値では異なります。 | R: R 本体 |
| D1293 | 1.35.1 | rlm のチューニング定数、停止規則、再下降する psi | (`rlm`, 1.35.1): 選んだ psi が使わない定数は黙って無視されます (MASS は "some of ... do not match" と警告)。rStats.js は推定方程式の相対スコアと尺度の相対変化 (acc、既定 1e-10) で停止し、MASS は残差の変化 (既定 1e-4) で停止するので、acc が 1 以上ではそれぞれ別の点で止まります。Hampel と bisquare の psi では、MASS が全歩幅で進むのに対し rStats.js は半歩幅で進み (開始値の吸引域にとどまる)、両者は別の根で終わることがあります (MASS の根は rStats.js の方程式を解きます)。 | R: MASS |
| D1295 | 1.35.1 | 解が一意でない場合の rq | (`rq` とその summary、予測、検定; 1.35.1): R は "Solution may be nonunique" と警告して頂点を返し、rStats.js は同じ最小値 (同じ目的関数) の別の点を返して、退化を自分で検出したときだけ警告します。係数とそこから導かれるものは異なります。 |  |
| D1298 | 1.35.1 | 単体法での rq の eps | (`rq`, 1.35.1): どちらの方法でも受け取ります ("br" は使いません)。R の rq.fit.br はこれを拒否します ("unused argument (eps = ...)")。 | R: R 本体 |
| D1299 | 1.35.1 | betareg と tobit での対比と存在しない水準 | (`betareg`、`tobit`; 1.35.1): R の betareg と tobit には contrasts 引数がありません (渡されても無視されます)が、rStats.js はそれを適用します。また rStats.js の因子の水準は使った行のものですが、R は宣言された水準を保ちます (基準が存在しないと、R のほかの水準は切片と別名になります)。同じ当てはめを別のパラメータ化にしたものです (対数尤度と尺度は一致します)。 | R: betareg |
| D1303 | 1.35.1 | survreg の toler.chol と、対数尺度で 1e8 付近の応答 | (`survreg`、`tobit`; 1.35.1; D0987 と同じ): toler.chol はどちらでも別名の列を決めますが、尺度が異なります (rStats.js: 情報行列のその列自身の対角成分の toler.chol 倍を下回る Cholesky のピボットで、共変量の単位によらない (1.49.2。toler.chol が緩いとき、または行が列より多くないときは最大の対角成分)。R: 前の列に対する列の平方残差が、その平方和に対して、重みの和で割った toler.chol の約 1.2 倍を下回ること)。1e8 付近の応答の対数尺度の分布は尺度が 1e-8 付近で約 1e-7 の条件になり、応答に同順位があると尺度が下がるにつれて尤度が際限なく上がるので、両者は別の点で止まります。 制御がさらに反復を早く止める (maxiter 2、rel.tolerance 0.5 や 2) ときは、別の別名の列やR の tobit が無視する contr.sum (D1299) で初期値と歩みが変わり、止まった当てはめが違います (1.47.0、experiments/w147/w3/c63-tobit-left.mts)。R の設定では経路は R のものです。 | 生存時間解析; R: R 本体 |
| D1434 | 1.35.1 | naAction "exclude" で埋める betareg | (`betareg`・`betaregResiduals`・`betaregPredict`、1.43.0): R の betareg は`na.exclude` を無視します (当てはめ値・残差・予測は使った行だけ)。rStats.js は他の当てはめと同じく、除いた行を NaN で埋めます (oracle/naaction-behaviour.md の Choice 4)。experiments/fuzz1351-na-model.R (1.43.0)。 | R: betareg |
| D1437 | 1.35.1 | 応答の水準が 2 つだけ残る multinom | (`multinom`、1.43.0): 残った行に応答の水準が 2 つしかないと、nnet の当てはめ値は1 列 (2 番目の水準の確率) です。rStats.js は水準ごとに列を持ちます。experiments/fuzz1351-na-model.R (1.43.0)。 | R: nnet |
| D1459 | 1.44.3 | `loglm` | データフレームを渡した `loglm` は、負の度数を `loglin` と同じエラー "the counts must be non-negative numbers" で拒みます(1.44.3)。R の `loglm` はそのまま当てはめます (3 × 2 × 2 の表に度数 -3 があると LR 20.038、自由度 7)。R の `loglin` は負の度数を拒みます。 | R: R 本体 |
| D1620 | 1.49.2 | 結果のない対戦を含むランダム効果の `btm` | : BradleyTerry2 は欠測の結果で停止します。rStats.js はランダム効果のない当てはめと同じく、結果のない対戦とどちらの勝ちもない対戦を除きます。 | R: BradleyTerry2 |
| D1641 | 1.49.2 | 数値の `nominal` の共変量をもつ `clm` の "not all thresholds are increasing" | : rStats.js は、値 0 とデータの行の両方で閾値の順が乱れるとき、当てはめを無効 (コード −3) とします。R は値 0 だけで判定するので、z では有効な当てはめが、尤度の同じ z − 50 では無効になります。 | 報告: R116 |
| D1642 | 1.49.2 | プロファイルが飛ぶ・横ばいになる・極大が複数ある場合 | (プロファイル法の `clmConfint`、1.49.2): 端点は、ほかの母数を見つけた中で最も高い最大に置いたときの尤度比が水準になる点です。プロファイルが水準を飛び越える所 (尺度のモデルで傾き 0) では飛ぶ点を、水準に届かず横ばいになる所では無限大を、たどれない所では NaN を、それぞれ警告つきで返します。R はプロファイルの各点を通るスプラインを使います。これらの場合の比較はしていません。 |  |
| D1647 | 1.49.2 | 重み 0 の行のある `wtMethod: "inv"` の `rlm` | : その行を除きます。MASS はその残差を 0 として尺度に入れるので、尺度と標準誤差が小さくなります (s は 0.4116 のところ 0.2116)。 | R: MASS; R の誤り: 誤りではない; 報告: R121 |
| D1649 | 1.49.2 | 因子の水準と変数が同じ列の名前になる場合 | (g の水準 2 と変数 g2。`polr`・`clm`・`clmm`・`multinom`・`betareg`・`rlm`・`rq`、1.49.2): 結果は名前で引くオブジェクトなので、後の係数を警告つきで g2.1 と呼びます。R はどちらも g2 のままです。 | 混合モデル; R: betareg |
| D1706 | 1.49.3 | 最後に、ある係数を決める行の頑健な重みがすべて 0 になる `rlm` | : その係数の名前を挙げたエラーです。MASS は NA を返します。大きく離れた 2 行だけの群では重みが残るのは片方で、rStats.js は MASS と違う方の行を残すことがあります。ほかの係数と尺度は同じです。 | R: MASS |

<a id="design-choice-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0385 |  | 行数は同じだが使った行や応答が異なる lmer の当てはめの `anova()` | **R:** 尤度比検定を返す<br>**rStats.js:** エラー (lme4 は行数だけを比べる) | R: lme4 |
| D0467 |  | 分散成分が異なる当てはめを比べる `lmerAnova` | は、lme4 と同じくカイ二乗分布を使います。帰無仮説の値 0 が境界にあるのでp 値は保守的です (参照分布はカイ二乗の混合。ランダム切片 1 つなら 0.5 χ²_0 + 0.5 χ²_1)。 | R: lme4 |
| D0472 |  | 入れ子でない当てはめの `lmerAnova` | (小さい当てはめの固定効果の列が大きい当てはめにない、またはランダム効果の項が大きい当てはめの同じグループの項に含まれない。例: <code>(1 &#124; g)</code> と <code>(1 &#124; h)</code>) は Chisq と p 値を返しません。lme4 はどの組にも尤度比検定を返します。AIC と BIC は従来どおり比べられます。 | R: lme4 |
| D0542 |  | `lmer` は厳密な最適点を返します | REML 基準 (または ML の逸脱度) の最適点を、解析的な勾配を使ったニュートン法で求めます。lme4 の最適化は自分の許容誤差を満たしたところで止まり、θ では最適点から相対でおおむね 1e-9〜1e-5 離れています。そのため、θ、分散成分 (`VarCorr`)、標準誤差、変量効果は、lme4 と有効数字 5〜9 桁目あたりで違います。固定効果と対数尤度は、それより多くの桁で一致します (最適点では基準が平らなため)。lme4 の収束の警告 (`Model failed to converge ...`) は出しません。 X の条件が悪いとき (切片と 1000 付近の x)、lme4 の基準には 1e-9 程度の丸めがあり、平らな最適点の近くで theta が 4e-5 違うことがあります (境界では 0 と 2.8e-11) (1.34.1)。 | R: lme4 |
| D0543 |  | 局所解 | 基準には局所的な最小が複数あることがあります (小さなデータ、固定効果の切片がない交差のモデル、共変量の外れ値)。スカラーの変量効果が 1 つ (<code>(1 &#124; g)</code>、<code>(0 + x &#124; g)</code>) の `lmer` の当てはめは大域的な最適点で、theta のすべての値にわたる下界で毎回確かめます (1.49.2)。傾きがある場合や項が複数の場合は、多くの出発点、あらゆる大きさの半直線、スカラーの効果 1 つの特別な場合から探し、共変量の原点や単位によらない基底を使いますが、大域的であることの証明はありません。`glmer` は theta = 1・1/2・2、境界では 1・1/16 と項の入れ替えから始めます。lme4 は高い方の局所解で止まることがあります: 最小が 2 つある小さなデータ 13 組のうち 12 組で低い方の尤度を返し、別の `start` からは rStats.js の値になりました。そのとき rStats.js は同じモデルの別の (よりよい) 当てはめを報告します (特異になることが多いです)。`confintLmer` と `confintGlmer` のプロファイルは各点で最もよい当てはめのものなので、1 つの最小をたどるプロファイルより区間が広くなることがあります。theta を大きくすると基準が限りなく下がるのに報告される最小については D0988。 | R: lme4 |
| D0544 |  | 特異な当てはめは、厳密な最適点で判定します | 最適点が境界上にある θ の要素はちょうど 0 になり、`singular` と message `boundary (singular) fit: see help('isSingular')` はそれに従います。lme4 が境界のすぐ内側 (θ が閾値 1e-4 より大きい所) で止まる場合、lme4 は特異でないと報告しますが、rStats.js は特異と報告します。 theta は 2 の冪で尺度をそろえた列で比べるので (1.49.2)、傾きの共変量の単位で `singular` は変わりません。lme4 はデータの単位のまま比べます (theta 5.35e-5 は特異、同じ当てはめを別の単位にした theta 2.08 は特異でない)。 | R: lme4; 報告: R117 |
| D0545 |  | 列が 2 つ以上の項 | (<code>(x &#124; g)</code>): 先頭の列の分散が 0 に向かうと、共分散の因子の列の符号を変えても基準が変わらないため、lme4 の境界つきの最適化は最小でない点で止まることがあります。rStats.js はその境界なしで最小化し、同じ意味の因子で報告するので、そこでは lme4 より低い基準に達することがあります (同じモデルの、よりよい当てはめです)。 | R: lme4 |
| D0546 |  | 計算は lme4 と同じく疎行列で行いますが、JavaScript なので、 | 当てはめの時間は lme4 のおよそ2.5〜3 倍です ([performance.md](performance.md) を参照)。 | R: lme4 |
| D0547 |  | options を確かめます | R の `lmer` にあって rStats.js が対応していない引数 (`weights`、`offset`、`subset`、`naAction`、`control`、`start` など) はエラーです。知らないキーもエラーです (ほかの関数と同じ RangeError。R のエラーは `unused argument (reml = FALSE)`)。lmerTest の `summary`、`contest`、`anova` は知らない引数を無視しますが (`summary` は警告つき)、`lmerSummary`、`lmerContest`、`lmerAnova` はエラーにします。真偽値の引数 (`REML`、`joint`、`confint`、`refit`) は、R と同じく真偽値と数 (0 は false) を受け付けますが、文字列は受け付けません (R は `"TRUE"`、`"F"` なども受け付けます)。 | データフレーム, 線形モデルと分散分析; R: lmerTest |
| D0548 |  | 固定効果で完全に当てはまる応答 | (切片のあるモデルで応答が一定、または固定効果の数が観測の数と同じ) はエラーです。残差の分散が 0 で、推定値がありません。lme4 は丸め誤差の大きさの σ と +∞ に近い対数尤度を返します (固定効果の数が観測の数と同じときは失敗します)。 | R: lme4 |
| D0549 |  | 列のない変量効果の項 | (<code>(0 &#124; g)</code>、<code>(0 &#124;&#124; g)</code>) は、専用の文言のエラーです。lme4 は内部の文言で失敗します。 | R: lme4 |
| D0550 |  | lmerTest の検定 | (`lmerSummary`、`lmerContest`、`lmerAnova`) は、厳密な最適点で、逸脱度と固定効果の共分散の厳密な (解析的な) 導関数を使います。lmerTest は lme4 の近似の最適点で数値微分します。そのため Satterthwaiteの自由度は lmerTest と有効数字 4〜8 桁目で違い (128 ビットで計算した参照値とは 1e-13 程度で一致します)、p 値もそれに応じて違います。ヘッセ行列の警告 (`Model failed to converge with ...`、`Model may not have converged with ...`) は厳密なヘッセ行列から判定し、当てはめのときではなく、各結果の `warnings` に返します。方法は Satterthwaite だけです (Kenward-Roger と、`lmerAnova` の `ddf = "lme4"` はありません)。`ranova`、`ls_means`、`difflsmeans`、`step` は実装していません。 θ の一部の要素で基準が平らなとき (1 つの群にしかない水準の変量傾き)、lmerTest の数値微分は負の固有値 (−1.2e-4) を出しますが、厳密なヘッセ行列は出しません (1.35.0)。 | モデル選択; R: lme4, lmerTest |
| D0551 |  | `lmerContest` の `joint: false` | は、L の行ごとの右辺 (`rhs: [1, 0, 2]`) を受け付け、各行をそれぞれの値に対して検定します。lmerTest はそこでエラーになります。 | R: lmerTest |
| D0552 |  | `lmerContest` の NaN か無限大の L と rhs | はエラーです (lmerTest は L が無限大なら NaN の行、rhs が無限大なら F が Inf でp が 0、L が NaN なら NA の行、rhs が NaN なら t (F) と p が NA)。`level` は lmerTest と同じく 0 より大きく 1 より小さい値です。 | R: lmerTest |
| D0553 |  | 当てはめどうしの比較 | (`lmerAnova([fit1, fit2])`): REML の当てはめは、最尤法の厳密な最適点へ当てはめ直します(lme4 の当てはめ直しはその手前で止まります)。どの当てはめも、同じデータのオブジェクトに対する `lmer` の結果でなければなりません。当てはめの間にそのオブジェクトの値を変えた場合もエラーです。`lmerAnova` の仮説と当てはめ直しは、R が当てはめ時のモデルフレームを使うのと同じく、当てはめ時のデータの複製から作ります。 | R: lme4 |
| D0554 |  | 結合 F 検定の分母自由度 | で、個々の自由度が無限大の項は、その極限 1 (ν/(ν − 2)) として扱います。すべて無限大なら無限大です (lmerTest の式では NaN になり、すべて無限大だとエラー)。 | R: lmerTest |
| D0555 |  | `glmer` は厳密な最適点を返し、 | 固定効果の共分散行列はその最適点での逸脱度の厳密なヘッセ行列から求めます。lme4 の最適化は固定効果で最大 3e-3 ほど手前で止まり、ヘッセ行列は、罰則つき IRLS が 1e-6 程度の摂動を与える逸脱度の差分で求めます。そのため標準誤差は最大 1.3% ほど違い (cbpp: lme4 は 0.3032、ここでは 0.3066)、lme4 が収束しなかったと警告する場合や、分散が小さい場合はさらに大きく違います (応答がモデルから相対 1e-4 以内にあるlog リンクの Gamma の当てはめで、傾きの標準誤差はここでは 110 ビット演算のヘッセ行列と同じ 1.3565e-5、lme4 は1.951e-5。1e-6 以内では、ここでは 1.357e-7、lme4 は 7.0e-6)。最小化は逸脱度の解析的な勾配を使い、固定効果の共分散の計量で行うため、0 から遠くへずらした説明変数 (西暦年など) や尺度を変えた説明変数でも、変換したとおりの同じ当てはめになります。lme4 では罰則つき IRLS が失敗することがあります (`x + 2000` の binomial: lme4 は`(maxstephalfit) PIRLS step-halvings failed to reduce deviance in pwrssUpdate`)。 | R: lme4 |
| D0556 |  | `glmer` は lme4 の収束とモデルの警告を返しません | (`Model failed to converge ...`、`Model is nearly unidentifiable ...`、<code>Model failed to converge with max&#124;grad&#124; ...</code>)。`lmer` と同じです。データと応答の警告(例: `non-integer #successes in a binomial glm!`) と、共分散行列の代替計算の警告は返します。 | R: lme4 |
| D0557 |  | `nAGQ > 1` の `glmer` では、`logLik`・`AIC`・`BIC` は真の対数尤度です | lme4 の求積による逸脱度は飽和モデルの定数を落とします (ラプラス近似の逸脱度は落としません)。そのため lme4 の `logLik` はラプラス近似や `glm` のものと比べられません (cbpp の `nAGQ = 2`: R は −50.06、ここでは対数尤度 −92.0)。推定値と共分散行列は R と同じです。したがって `nAGQ` の違う当てはめの `glmerAnova` は R と違います (cbpp、ラプラス近似と `nAGQ = 5` で、Chisq はここでは 0.084、R では 84.04)。 | 一般化線形モデル; R: lme4 |
| D0558 |  | `nAGQ > 1` の `glmer` で Gamma・inverse.gaussian・gaussian の族 | は RangeError です。lme4 はこれらの族の求積の逸脱度で分散を 1 に固定するため、推定値が最尤推定になりません。変量効果の項が複数のスカラーの場合も、lme4 の2 つの文言でエラーです。 | R: lme4 |
| D0559 |  | gaussian 族で恒等リンクの `glmer` | (既定の族) は、`lmer` を使うよう伝える RangeError です。R はこの書き方が非推奨だと警告して `lmer` の当てはめを返します。負の `nAGQ` (整数への切り捨ての後で負のもの。−0.5 はR と同じく 0) は RangeError です (R は 0 として扱います)。 | R: R 本体 |
| D0560 |  | lme4 の罰則つき IRLS が失敗する場合も `glmer` は当てはめます | データから遠いオフセット (`log(0.01 x)` のような`log(exposure)` や、定数 −4 のオフセット。R は `Downdated VtV is not positive definite`) は、lme4 の初期値で失敗したとき glm.fit の初期値 (オフセットを足さない線形予測子) から始めます。1.3e154 を超える Gamma の平均(2 乗があふれていました) は、`glm` と同じく作業用の重みを μ のべきから作ります。log リンクの Gamma で 2^-40 未満の応答は lme4 の平均の下限 2^-52 に届くため (R は応答 × 1e-20 で `pwrssUpdate did not converge in (maxit) iterations`、× 1e-150 で θ 0・傾き 0)、応答を 2 のべきで割りオフセットをずらして当てはめます。これは同じモデルなので、与えた応答の当てはめ (切片が尺度の対数だけずれたもの) になります。lme4 の半減ステップの許容誤差は罰則つき逸脱度に対する相対値として使います (lme4 は絶対値 1e-7)。 | 一般化線形モデル; R: lme4 |
| D0561 |  | ラプラス近似の基準が見分けられない応答の尺度の `glmer` | は RangeError です (`... outside what the Laplace criterion can resolve ...`)。lme4 の基準は分散を含まないため、poisson・inverse.gaussian・gaussian では応答や事前の重みの尺度に対して不変ではありません。初期値での変量効果についての情報 (Z の列の Σ W z²) が 2^40 を超えるとき(罰則つきの連立方程式が 53 ビットのうち約 40 ビットを失い、当てはめが収束するかどうかが計算機の最後のビットで決まります)、または 2^-40 未満で当てはめが失敗するか、丸め誤差の範囲で平らな基準の上で項が θ = 0 に終わるときは、lme4 の PIRLS の文言や「収束しなかった」、推定値ではない θ = 0 (log リンクの inverse.gaussian で応答が 1e200。最適点は θ = 1e100 付近) の代わりにこのエラーにします。1〜10 程度のデータでは、ポアソンの度数でおよそ 1e11 まで(事前の重みでおよそ 2^34 まで)、log リンクの inverse.gaussian でおよそ 1e13 まで、log リンクの gaussian でおよそ1e-6〜5e4 が当てはまります。Gamma は応答の尺度による制限はありません。 | R: lme4 |
| D0562 |  | 整数でないポアソンの度数の `glmer` | は、`nAGQ` が 0 と 1 のとき RangeError です。そこでは R の `dpois` が 0なので、ラプラス近似の対数尤度はどのパラメータでも −Inf です。R は `non-integer x = ...` と警告し、初期値(θ = 1) を logLik −Inf で返します。`nAGQ > 1` では推定値は R と同じで警告も返し、`logLik` は −Inf です(真の対数尤度。R はその定数を落とします)。 | 確率分布; R: R 本体 |
| D0563 |  | `glmer` の応答 | `cbind(successes, failures)` は左辺だけで、列名 2 つに限り使えます (`cbind(s, n - s)` のような式はエラーのままです)。二項族の文字列の応答は因子として扱い (R のエラーは `response must be numeric or factor`)、最初の水準を失敗とします (`levels` で順序を指定できます)。`weights` と `offset` は配列か列名です。 | 線形代数 |
| D0564 |  | `glmerAnova` | は glm の当てはめも glmer・lmer の当てはめと比べます (R も比べますが、`nAGQ > 1` の glmer とglm の当てはめはエラーにします。ここでは真の対数尤度なので比べられます)。Chisq の検定は、族・リンク・オフセットが同じ入れ子の当てはめだけに返します。R はどの組にも返し、例えば probit の glm と logit の glmer も比べます。`lmerAnova` は lmer の当てはめだけを受け付けます。 | R: R 本体 |
| D0565 |  | 予測 | (`glmerPredict`、`lmerPredict`): glmer の当てはめのオフセットが列名なら `newdata` から読み、配列ならオプション `newoffset` (既定 0) に置き換えます。R は `glmer` の `offset` 引数を予測では無視して 0 を使います。`newdata` の固定効果の因子に新しい水準があると RangeError です (`factor g has new level c`。R は`non-conformable arguments`)。`newdata` がなければ当てはめの行を返します (R は、当てはめが群の欠測値の行を除いた場合に失敗します)。標準誤差 (`seFit`) は変量効果と固定効果の条件つき共分散から求め、lme4 の `se.fit` が誤る場合でも正しい値です。交差する群や入れ子の群 (lme4 は因子を並べ替えます) と、`re.form` が因子を落とす場合が該当します。2 乗和だけがあふれる場合 (`newdata` が 1e200。R は Infinity) も有限の値です。積があふれても打ち消し合う線形予測子は、lm と glm の `predict` と同じく厳密な内積です (R は NaN)。 | 線形モデルと分散分析; R: lme4 |
| D0671 |  | シミュレーションの部分的な `re.form` (既知の違い) | 変量効果の項が 2 つ以上ある当てはめで部分的な `reForm` を渡すと、rStats.js は選ばれなかった各項の新しい効果を、その項自身の共分散の因子 (その項の `theta` のブロック。相関のある傾きを含む) で引きます。lme4 2.0-6 は、先頭以外の選ばれなかった項に、1 つ前の項の `theta` を使います。項がB、A、C で B を選ぶと、式の順によらず A は B の、C は A のばらつきになります (公開の出力だけで確かめた。Issue #535)。変量効果の乱数の個数と順は R と同じです。値は違い、Poisson の応答では使う一様乱数の個数も R と違うことがあります。 | R: lme4 |
| D0672 |  | プロファイルの区間の端 | rStats.js は、プロファイル化した逸脱度の符号付き平方根の根として端を求めます。R はプロファイルの格子点をスプライン (警告の後は直線) で補間します。境界の近くや群が少ないときは 3〜4 桁目で違います(変量切片の分散が 0 のとき 2e-3、群が 2 つのとき 2e-4)。切れ目が逸脱度の分解能より小さいほど `level` が小さいときは、推定値の近くで符号付き平方根を直線で補間します。 |  |
| D0674 |  | 分散パラメータのある family | R は Gamma・逆ガウス分布の `glmer` のプロファイルを断ります ("can't (yet) profile GLMMs with non-fixed scale parameters")。rStats.js は分散パラメータを局外パラメータとしてほかのパラメータをプロファイルします (R での offset による当て直しで確かめた)。`.sigma` の行は NaN で、警告を出します。 |  |
| D0675 |  | 局所解のプロファイル | 計数がとても少ない Poisson では、Laplace 近似の当てはめが局所解になることがあります (点検で、切片を低く固定すると当てはめより小さい逸脱度になった)。R も rStats.js も警告を出さず、そこでの切片の下端には意味がありません。両者の値は違います (−4.16 と −3.88)。 |  |
| D0988 | 1.34.0 | 固定効果と変量効果で厳密に当てはまる応答 | (各群の点が共通の傾きの直線上にある、または群内で定数) はエラーです。θ を大きくすると基準が限りなく下がり (残差分散が 0 に近づく)、推定値がありません (D0548 と同じ)。lme4 は場合によって違う収束の警告で止まります (nloptwrap の code −4 "NLOPT_ROUNDOFF_LIMITED"、"Model is nearly unidentifiable: very large eigenvalue"、"unable to evaluate scaled gradient" と退化した Hessian)。 基準が境界に局所最小をもつと、lme4 はそこで警告なしに止まることがあります (x が定数の y ~ x + A + (1 \| S) の 5 行の ML: θ 1.8e-8、逸脱度 15.77。θ 1e8 では −53 まで下がる。fuzz1351-mixed-w148)。 1.48.0 からは、θ = ∞ に向かう途中で最小化が止まった場合もこのエラーです (以前は "the minimisation of the criterion over theta did not converge"。experiments/w148/b3/13-ml-four-rows.R)。 このエラーは θ 1e4 と 1e8 (1e8 で評価できなければ 1e6) の基準が見つけた点より低いことを条件にします。θ によらない基準 (D1551) では、1.48.0 より前は 1e8 での丸めからこのエラーになりました。 1.49.2 からは、共変量の原点や単位によらない基底で一度だけ判定します。残差の標準偏差の 1e4 倍の変量効果での基準より低い局所最小があれば、それを返し、その先で基準が限りなく下がることを `messages` に書きます。 | R: lme4 |
| D1001 | 1.34.0 | 分離したデータの clmm | R の clmm は clm と同じ警告 (Hessian が数値的に特異、相対基準を満たさない) を出し vcov を返しません。rStats.js の clmm は反復の止まった所を警告なしで返します (どちらの推定値も任意の大きな値)。 | R: ordinal |
| D1042 | 1.35.0 | 分離したデータ (ある因子の水準で応答がすべて 0) の glmer | **R:** 警告なし。有限の点で止まる (probit −6.3、標準誤差 836。logit −28.7、6.4e5)<br>**rStats.js:** 警告 "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"。固定効果は逸脱度が変わらなくなった所 (−8.6、−38.2)、他の係数とその標準誤差は lme4 と同じ (1.35.0。1.34.1 では probit の係数が −1e151 に達して標準誤差が NaN、logit と cloglog は失敗) | R: lme4 |
| D1054 | 1.35.0 | simulateGlmer の逆ガウス分布の応答 | : lme4 は statmod の rinvgauss を使い、参照のイメージにはありません (R 本体に逆ガウスの生成法はない)。rStats.js は Michael, Schucany and Haas (1976) の生成法で、反復の n 個の標準正規乱数のあと n 個の一様乱数、分散パラメータ σ²/w です。応答の前の変量効果は R の乱数の流れどおりで、応答は R と照合していません。 | R: lme4 |
| D1091 | 1.35.1 | 部分尤度の情報が罰則の約 1e16 倍になるほど大きい観測値の重みでの coxme | : 部分尤度が自由にしている方向の罰則は丸めで失われます。`coxme` は停止します ("the penalized information is numerically singular")。R は積分部分尤度が NaN (分散は無限大) を返します。 | R: coxme |
| D1095 | 1.35.1 | 推定値が溢れる 2^±500 を超える変量効果の列 | (`lmer`、1.35.1。限界): θ は Z の列を 2 のべきで縮尺し直して最小化し、1.47.0 からは θ̂ での解 (基準、変量効果、分散成分) もそこで計算します (データの単位では 1e-301 の列の Z'Z が θ² の 1e600 に対して 0 になり、x が定数 2^-1000 のとき REML 基準は 19.909 の所で 19.56、ML 逸脱度は 19.80 の所で 71.13、傾きの SD は Infinity でした)。データの単位での θ の要素の 2 乗がそれでも溢れるとき (x が 4e-306 付近の定数の y ~ x + (x \| S): 定数の列の変量の傾きは変量切片の繰り返しで θ は識別されず、見つかる尾根の点は 2^1015 付近) は、当てはめを受け取る関数がデータの単位で計算するため、`lmer` は "the estimate of theta overflows in the units of the data ... rescale that predictor" で止まります。lme4 は "Hessian is numerically singular: parameters are not uniquely determined" とともに尾根の別の点を返します (experiments/w147/w1num/05-const-slope.R)。1e300 付近の列も同じエラーです。 | R: lme4 |
| D1102 | 1.35.1 | 1 つか 2 つの行の群からなる少数の 2 値または二項の行の glmer | (`glmer` とそのブートストラップの再当てはめ、1.35.1): lme4 が当てはめを返す所で、rStats.js の逸脱度の最小化は終わりません ("did not converge"。ブートストラップの反復は失敗します)。確かめた失敗の当てはめ (照合の 10 件、1.47.0) はすべて固定効果の部分が分離しており (成功だけ、または失敗だけの水準や x の片側。glm はデータが分離している可能性を警告します)、有限の最大点はありません。lme4 は最適化が止まった所を返します (係数は ±20 付近、標準誤差は 1e3 付近。"Hessian is numerically singular" が出ることもあります)。experiments/w147/w1num/c5-sep.mts。 | R: lme4 |
| D1108 | 1.35.1 | θ が大きくなるにつれ基準が際限なく減少する lmer の当てはめのブートストラップ | (method が boot の `confintLmer`; 1.35.1; D0988 と同じ): 再当てはめには推定値がなく、rStats.js では失敗しますが、lme4 の再当てはめは sd/sigma が 6500 付近で収束の警告つきで停止します。 | R: lme4 |
| D1536 | 1.47.0 | lme4 の penalised IRLS が NaN で止まる `glmer` | (`glmer`; 1.47.0): 1 回の段で平均が分布の範囲の外へ出うるリンク (Gamma と poisson の identity、Gamma の inverse、inverse.gaussian の `1/mu^2`、offset のある gaussian の inverse) で、lme4 は penalised IRLS の段が平均を範囲の外へ出すと "PIRLS loop resulted in NaN value" (または "Downdated VtV is not positive definite") で止まります。rStats.js はその段を (`glm` と同じく) 半分にして当てはめます。どちらの反復も有効な段を見つけられないときは両方ともエラーで止まります (文は違うことがあります)。experiments/fuzz1351-gaps-mixed.R (1.47.0 W4)。 1.49.2 からは、最初の反復が失敗すると theta のより小さい初期値も試し、そのようなデータの多くを当てはめます。 | R: lme4 |
| D1571 | 1.47.0 | 論理値の `subset` の欠測値 | (`lmer`、`glmer`; 1.48.0): rStats.js は R の `subset()` と同じくその行を除きます。lme4 のモデルフレームはそれを NA の行にし、`na.action` がそれを除きます (`na.exclude` では埋めるので、NA を 1 つ含む 14 行の subset で残差が 15 個になります。experiments/w148/b3/07-subset.txt)。当てはめは同じで、`naAction: "exclude"` の rStats.js の行ごとの出力は選んだ行ごとに 1 つです。`subset` のある当てはめの `rows` と `naAction` は絞ったデータに対するものです。 | データフレーム; R: lme4 |
| D1573 | 1.47.0 | 重みつき lmer のセミパラメトリック・ブートストラップ | (`type: "semiparametric"` の `bootMerLmer`; 1.48.0): rStats.js は正の重みの行のピアソン残差 √w r を引き、行き先の行の √w で割ります。こうすると行 i の残差の分散はモデルのとおり σ² / w_i になります。重み 0 の行は NaN です (当て直しはその行を除きます)。lme4 2.0.6 は重みによらずすべての行で生の残差を引きます (experiments/w148/b3/15-bootmer-semiparametric.txt)。重みがなければ、同じ種で R と同じ複製になります。 | R: lme4; R の誤り: 誤りではない |
| D1577 | 1.47.0 | 0 から 1 の外の lmerStep の alpha | (0 未満か 1 を超える `alphaRandom` または `alphaFixed` の `lmerStep`; 1.48.0): RangeError ("alphaRandom must be a number from 0 to 1") です。これらの選択肢は有意水準だからです。lmerTest 3.2.1 の step はどんな数も受け、2 ならどの項も残し、−1 ならどの項も除きます (experiments/w148/b3b/01-probes.txt)。rStats.js では `reduceRandom: false` と `reduceFixed: false`、または水準 1 と 0 で同じ結果になります。 | R: lmerTest |

<a id="design-choice-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0473 |  | `coxph` | は、`survdiff`・`survfit` と同じく、`Inf` での打ち切りを最後までリスク集合に入れ、`Inf` でのイベントを拒否します(R は無限大の時刻があると止まる)。 | R: R 本体 |
| D0485 |  | `coxph` | はクラスターを式の `cluster()` 項か `cluster` オプションで受け取ります (共変量を行列で渡すときはオプションだけです)。頑健分散でクラスターが 1 つだけのときは "at least two clusters are needed for the robust variance" のエラーです (R は共変量が 2 つ以上だと"(subscript) logical subscript too long" で止まります)。15 桁の表記が同じ数値のクラスターのラベルは、層と同じく 1 つのクラスターです。無限大のケースの重みは "'weights' must be finite" のエラーです (R の重みの検査 (> 0) は通します)。2^64 以上の重みは、最大の重みの 2 の冪で割って当てはめます。係数と頑健分散は変わりません (重みの 2^1015 倍や、1 に近い重みの中の 1e308 の重みは、与えた重みのままリスク集合の和を作ると係数が 0 か NaN でした)。対数尤度・スコア検定・通常の分散は元の重みの値に戻します (double の範囲を超える対数尤度は −Inf)。多数の反復で係数が無限大に向かう例では R 自身の結果がプラットフォームで違う (20 回の反復で x86_64 と arm64 の R が 1e-7違う) ので、その程度までしか一致しません。 | R: R 本体 |
| D0623 |  | `coxZph` のイベント時点の非有限変換値 | R はイベント行の変換値が非有限 (`log(0)`、負の時刻の `log`、カスタム変換のオーバーフローなど) の場合、統計量に NaN を返します。選択された rStats.js の API 方針では `RangeError` を投げます。 | R: R 本体 |
| D0624 |  | 時刻を (2^{600}) 倍した `coxZph` の identity 変換 | R は (g^2) の計算でオーバーフローし、統計量が NaN になります。rStats.js は情報行列を作る前に変換値を 2 の冪でスケーリングし、元の時刻での参照値と一致させます。 |  |
| D0625 |  | 共変量を (2^{40}) 倍した `coxZph` | R の `dgesv` は計算上特異な行列としてエラーにしますが、rStats.js は共変量列を内部スケーリングし、尺度不変な参照値を返します。 | R: R 本体 |
| D0626 |  | `coxZph` の退化入力 | イベントなし、異なるイベント時刻が2つ未満、イベント時刻で変換値が一定の場合、R の LAPACK / subscript エラーではなく rStats.js 独自のメッセージでエラーにします。 |  |
| D0627 |  | 極端な有限 RMST 端点 | `survfit` は積分区間全体の端点減算がオーバーフローする場合に限り、端点をスケーリングして制限平均の面積と Greenwood の面積項を計算します。これにより `Number.MAX_VALUE - (-Number.MAX_VALUE)` のような減算の中間オーバーフローを避け、直接減算では Infinity になる有限の数学的結果を返します。 |  |
| D0628 |  | `survfit` のケース重み | 非負です。整数でない重みがあると、R と同じく既定で頑健 (infinitesimal jackknife) 分散になります。整数でない重みと `stype: 2` と頑健分散の組み合わせはエラーです (その曲線は整数の重みでしか確かめていないため)。層内の合計が `Number.MAX_SAFE_INTEGER` を超える場合もエラーです。 |  |
| D0629 |  | 合計重みがゼロの層 | 層の正の重みの合計がゼロ (全重みゼロの fit を含む) の場合、rStats.js はエラーにします。重み付きリスク集合が存在しない曲線は返しません。 |  |
| D0630 |  | 制限平均の下限 | `survfit` は、積分開始点 `min(0, min(time))` から最初の観測時刻までの数値 `rmean` を受け付けます。その区間では生存率が 1 なので面積は定義されますが、R はエラーにします。 | R: survival |
| D0632 |  | ロバストな指数ハザード曲線 | `stype: 2` では、累積ハザードの標準誤差を生存率の標準誤差に変換して要約結果に返し、信頼限界は対数生存率の尺度で計算します。これは survival 3.8-12 の robust-`stype: 2` の扱いを修正します。 | R: survival |
| D0634 |  | 大きな時刻の制限平均 | 積分面積を二乗する前に時刻を 2 の冪でスケーリングし、最終的な標準誤差が表現可能な範囲で中間オーバーフローを防ぎます。 |  |
| D0635 |  | `rmst2` の境界 | 制限時刻が 0 以下、追跡時刻が負、または制限時刻が最初の観測より前の場合はエラーにします。退化した推定値や一貫しない推定値は返しません。時刻・status・arm の欠測値はエラーにし、調整解析では共変量に欠測がある行を除外します。 |  |
| D0636 |  | `rmst2` の p 値 | 両側 p 値は `2 * pnorm(-abs(z))` で計算し、桁落ちする `1 - pchisq(z^2, 1)` は使いません。調整済み・未調整の両方のコントラストに同じ正規分布の裾確率を使います。 |  |
| D0637 |  | `rmst2` の RMTL 比の境界 | 片方の群の RMTL だけが 0 の場合、未調整 RMTL 比は 0 または Infinity を返します。信頼区間と p 値は参照結果どおり NaN です。 |  |
| D0638 |  | 非常に大きな `rmst2` の追跡時刻 | 積分前に時刻を 2 の冪で除し、結果を元の単位に戻します。比と Wald 統計量を数値的に扱いやすい尺度で計算し、時刻の単位は保持します。 |  |
| D0639 |  | 極端な尺度の調整 RMST 共変量 | `rmst2` は既存の `lm` / `glm` の当てはめの前後で、共変量列を 2 の冪でスケーリングし、係数と共分散を元の単位に戻します。有限で尺度等価な設計行列の中間クロス積がオーバーフローする場合でも、極端な入力で有限の結果を保ちます。 |  |
| D0640 |  | 大きなオフセットを持つ Fine–Gray 共変量 | `crr` は、共変量のオフセットがそのばらつきより十分大きい場合、2 つの大きな生モーメントの差ではなく、中心化した重み付き積からリスク集合の情報行列を計算します。これにより `E[Z²] - E[Z]²` が失う小さな正の情報を保持します。 |  |
| D0641 |  | 小さい予測発生率と極端な予測子 | `predictCrr` は累積発生率に `-expm1(-H)` を使い、基準ハザードと線形予測子の積が直接計算でアンダーフローまたはオーバーフローするときは、`log(bfitj) + eta` を先に計算します。`1 - exp(-H)` が 0 に丸める小さな正の発生率や、`exp(eta)` 単独ではオーバーフローする場合の有限な発生率を返せます。 |  |
| D0642 |  | `cuminc` | `cuminc` は負の追跡時間を拒否する。`cmprsk::cuminc` は負の時間を受け入れるが、曲線が時刻 0 から始まった後に時間軸を逆行する。これは rStats.js が採用する非負の生存時間の定義域に反する。 | R: cmprsk, survival |
| D0643 |  |  | Gray 検定の p 値は `1 - pchisq(stat, df)` ではなく、カイ二乗分布の上側確率を直接計算する。これにより上側確率の桁落ちを避ける。対比共分散行列の逆条件数が 1e-12 未満の場合は特異と扱い、自由度は保持したまま統計量と p 値を NaN とする（cmprsk の -1 と 1 という番兵値とは異なる）。 | R: cmprsk |
| D0645 |  | `crr` | `crr` は cmprsk と同様に有限の負の時間を受け入れる。一方、cmprsk が失敗する極端に小さい時間尺度でも、時間単位を 2 の小さな冪倍しても結果が不変になる。打ち切り重みの Kaplan-Meier 推定には検証済みの `survfit` を使い、絶対時間許容差を使わない。 | R: cmprsk |
| D0646 |  | `crr` | `crr` の両側正規 p 値は丸めずに返す。`summary.crr` の丸めは表示上の処理であり、数値結果には含めない。 |  |
| D0647 |  | `crr` | `variance: false` の場合、`crr` は残差を `null` とし、`var`、`inf`、`invinf` は NaN 行列を返す。このモードでは残差を返さない。 |  |
| D0648 |  |  | 係数名は `names` オプションで指定できる。JavaScript では R の引数式の deparse を再現できないためである。既定名は共変量列から生成する。 | R: R 本体 |
| D0650 |  | `survreg` の underflow 処理 | `survival::survreg` と異なり、rStats.js は基本分布の尤度を対数領域で計算し、underflow した尤度を -200 に置き換えたり、それに対応する便宜的な導関数を使ったりしません。`oracle/survreg-behaviour.md` の高精度計算に関する決定に従い、該当ケースは R の代替値ではなく参照値と比較します。 | R: survival |
| D0651 |  | `survreg` の null model | 切片のみのモデルは 20 回で打ち切らず、指定された収束条件まで反復します。そのため `nullIter` の参照ケースでは R と null 尤度が異なる場合があります。 |  |
| D0652 |  | `survregResiduals` の区間打ち切り | 区間打ち切りの導関数と extreme-value の区間中心は、R の既知の誤りではなく数学的に正しい導関数と sigma を含む中心を使います。 | R: R 本体 |
| D0653 |  | `survreg` の control と退化データ | `control.maxiter` が負の場合は拒否します。また、exact event も有限区間イベントもないデータ、または scale を推定できないデータは初期化エラーにします。R がこのような入力で有用でない初期当てはめを返す場合でも、rStats.js は選択した API 方針に従って拒否します。 |  |
| D0654 |  | 極端な単位の説明変数での `survreg` | rStats.js は、重み付き最小二乗と Newton 法の前に計画行列の列の尺度をそろえます。そのため、説明変数の値が正規化数である限り、係数 (元の単位に戻した値)、Wald の z、対数尤度、尺度は説明変数の単位によりません。R (survival 3.8.12) が同じ値を返すのは、列の 2 乗が有限の正規化数に収まる間だけです。`ovarian` の `age * 2^k` (weibull と gaussian) では `2^508` までです。`2^509` 以上では警告なしにその列を落とし (係数は NA、ほかの推定値はその列を除いたモデルの値)、`2^-541` 以下では収束せず `'names' attribute [4] must be the same length as the vector [2]` のエラーになります。rStats.js は `2^-1000` から `2^1010` まで尺度を変えない場合と同じ当てはめを返します。説明変数の値が非正規化数のとき (`2^-1050`) は、推定値が NaN、対数尤度が -Infinity になり、R と同じ警告 `Ran out of iterations and did not converge` を返します。 | R: survival |
| D0655 |  | `survreg` の score の座標系 | rStats.js は `oracle/survreg-behaviour.md` §3 の定義どおり、元の設計行列の座標 `(β, log(scale))` における対数尤度の解析的勾配を返します。R の fixture にある `score` は、未収束の一部の当てはめでこの座標系の勾配と一致しません。rStats.js では R の値を転記せず、自身の対数尤度を有限差分して score を検証します。 |  |
| D0656 |  | `survregPredict` の newdata offset | rStats.js は仕様どおり、新しい線形予測子に `newOffset` を `η = Xβ + offset` として加えます。offset 付きモデルの newdata 予測では R の fixture と異なるため、テストでは `lp`/`uquantile` への加算と、対数時間の response/quantile に対する `exp(newOffset)` の倍率を独立に検証します。 |  |
| D0657 |  | 1 件のイベントしかない分離状態の `survreg` 当てはめ | 反復を続けると情報行列が特異に近づき、個々の係数は反復経路に依存します。そのため該当 fixture では、R の係数との単純な一致ではなく、対数尤度と解析的 score を検証します。 |  |
| D1581 |  | 遠い `init` から `ties = "exact"` の `coxph` を当てはめる場合 | 係数・分散・対数部分尤度は R と 1e-8 まで一致しますが、反復回数 `iter` は違うことがあります (同順位の多いデータで `init = 0.5` から、R の 6 に対して 7)。R の exact の当てはめ関数のステップの半減が、rStats.js が Efron と Breslow の当てはめと共有するものと違うためです。`init` を指定しなければ回数は一致します (experiments/w148/b4/log.md)。反復の上限 (`control.iterMax`) に達する当てはめは、R とは違う点で止まります (比較していません)。 | R: R 本体 |
| D1582 |  | `ties = "exact"` の `coxph` で、ケースの重み、`robust` または `cluster` を指定する場合 | rStats.js は R のメッセージで止まります ("Case weights are not supported for the exact method"。頑健な分散には dfbeta 残差が必要で、それは "not available for the exact method" です)。生存時間の比較のランダムなケースでは、R はこれらの呼び出しの一部で値を返し (ほかの 2 つでは "$ operator is invalid for atomic vectors" で失敗)、手作業では再現しませんでした (experiments/w148/b4/log.md)。 | R: survival |
| D0735 | 1.13.0 | `coxph` | 1e-200 付近の重みでは R の `coxph` の係数が NA になります。rStats.js は尺度を変える前の重みと同じ係数と曲線を保ち、標準誤差も有限です。 | R: R 本体 |
| D0736 | 1.13.0 | `coxph` | 曲線は共変量の尺度を誤差なくそろえた当てはめから求めます。そのため 1e±300 付近の共変量 (R の `coxph` は `infinite argument in coxph.wtest` で止まります) でも尺度を変える前の曲線になり、大きな共通の値 (1e15 + 小さな差) を持つ共変量でも桁を失いません (R の曲線は 6.6e-3、標準誤差は相対 0.43 ずれました)。時点は `coxph` の `timefix` と同じくまとめます (R の `aeqSurv`。絶対の許容 1.5e-8 があるので、1e-300 付近の時点は R と同じく 1 つになります)。 | R: R 本体 |
| D0787 | 1.19.0 | `seSpPPVNPV` | 時点は与えたとおりに使います。R は時点が 1 つのとき 0 を足します (そこは NA)。`iid: true` の `seSpPPVNPV` は症例のない時点について R の警告 ("no non-missing arguments to max; returning -Inf"、"NAs introduced by coercion to integer range") を出します。時点が 1 つのときも出します (R は足した時点 0 で警告します。rStats.js は 0 の値を返しません)。 | R: timeROC |
| D0788 | 1.19.0 | `confint` | iid 表現 (したがって標準誤差・`confint`・`compare`) は時刻の同点を正しく扱います。同点がなければ R と同じです。同点があると R は時刻ごとの跳びと位置ごとの補償子を混ぜ、同点の中のデータの順に依ります (例では標準誤差が 1e-5〜1e-3 ほど違います)。この形は無限小のジャックナイフで確かめました。定義 (ii) の iid は報告する AUC_2 を中心にします (R は N / (F (1 − F))が中心で、t ちょうどに事象があると違います)。`seSpPPVNPV` の Sp2 は対照の重みの合計で割ります (R は 1 − F。t に事象がなければ同じです)。 | R: R 本体 |
| D0789 | 1.19.0 | `confint` | `confint` の限界は丸めません (R はパーセントを小数 2 桁に丸めます)。同じ `setSeed` なら同時信頼帯は R と同じです (競合リスクの 2 つの定義で同じ乱数を使うのも R と同じです)。 |  |
| D0790 | 1.19.0 |  | `compare(adjusted = TRUE)`: 調整した p 値 P(max \|Z\| >= \|z\|) を、決まった方法で正の項の和 (\|Z\| が初めて限界に達する時点で分ける) として計算するので、小さな p 値も相対精度を保ちます (1e-88 やそれ以下まで)。時点が 3 つまでは丸めの誤差まで、4 つからは相対誤差 1e-6 ほどまでです。R は mvtnorm の既定の絶対許容誤差 1e-3 で 1 − P を乱数で積分します (例では R の値が3e-6〜3e-5 ずれていました。小さな p 値は引き算で失われます)。 | R: mvtnorm, timeROC |
| D0791 | 1.19.0 |  | Cox の重みは Efron の同点の扱いで部分尤度の最大値を使います (R の rms `cph` は 5e-7 ほど手前で止まり、重みは 1e-6 ほど以内)。時刻は順序だけを使います (R の `cph` は 1e-300 付近の時刻で値が変わります)。 | R: R 本体 |
| D0792 | 1.19.0 |  | Aalen の重みは同じ時刻の打ち切りをまとめて扱います (R の timereg は同点を乱数で崩すので、そこでは R の重みが種に依ります)。他の列に従属する共変量は外します (R の当てはめは黙って失敗し、重みを 1 にします)。 | R: R 本体 |
| D0795 | 1.19.0 | `timeROCAucCurve` | `timeROCAucCurve` は `plotAUCcurve` が描く値を、`timeROCAucDiff` (R にない関数) は差と点ごとの信頼区間を返します (R の`plotAUCcurveDiff` は同時信頼帯も描きますが、確かめられる値を返しません)。描画はしません。 | R: R 本体 |
| D0798 | 1.19.0 |  | 予測時点が最初の時刻より前なら S = 1 で TP は NaN です (R は代わりに最初の時刻の Kaplan-Meier を読みます)。 |  |
| D0864 | 1.26.0 | coxme の分散は最適解まで求めます | R の optim (BFGS、reltol 1e−5) は積分部分尤度の最大の手前で止まります(分散が 4 桁目で動き、eortc で相対 3e−4)。rStats.js は約 1e−8 まで最大化します。分散を与えたとき (`vfixed`) のIPL・罰則付き尤度・係数・ranef・vcov・df は R の内側の許容の範囲で一致します (R の Newton は PPL の相対変化 1e−8 で止まるため 1e−13〜1e−7)。 | R: coxme |
| D0868 | 1.26.0 | coxme のエラー | 事象がない ("there are no events")、水準が 1 つのグループ (分散が識別できない)、罰則付き情報行列が数値的に特異 (罰則が丸めに埋もれるほど大きな重み 1e200) はエラーです。単調な尤度 (完全分離) では係数が無限大かもしれないという警告を出します。実装していないもの: `varlist`/coxmeMlist (血縁行列)、refine.n、t 分布の frailty。 | R: coxme |
| D0869 | 1.26.0 | frailty 項 | df と aic の方法で R が返す `theta` は外側の反復の次の候補で、当てはめの値は履歴の最後の θ のものです。rStats.js は当てはめの θ を返し、厳密に解きます (df = 10 で df 10、R は 10.016)。当てはめの `coefficients` は固定効果で、frailty の値は `frailty` にあります (R は疎でない当てはめでは `coef` に入れる)。疎でない gaussian frailtyの R の null の loglik は (q/2) log(2πθ) を引いた値で、尤度比検定に入ります。rStats.js の null の loglik は 0 での PLです。frailty 項と tt 項、または頑健分散の組み合わせはエラーです。 | R: R 本体 |
| D0870 | 1.26.0 | tt | は R と同じ計算 (全事象時点でデータを分割し、各区間の終点で共変量を変換) で 1e−15 まで一致します。線形予測子は行の順、次に事象時点の順です (R の順は別)。NaN や ±Infinity を返す tt 関数はエラーです。 | R: R 本体 |
| D0872 | 1.26.0 | Cox モデルの emmeans | は単位を分けた分散を使います (共変量 1e±300 でも平均と標準誤差は同じ。そこでは分散そのものは倍精度の外)。水準が数に見える因子は、どのモデルでも対比のラベルに変数名を付けます (`ecog0 - ecog1`、R と同じ)。 | R: emmeans |
| D0873 | 1.26.0 |  | coxme と frailty の当てはめの**標準誤差**は尺度を分けた分散から求めます (共変量 1e±300 でも正確。`vcov` そのものはcoxph と同じくそこで桁あふれ・アンダーフローします)。 | R: coxme |
| D0974 | 1.34.0 | `survregPredict` の既定の `type` | rStats.js は `type` を省くと線形予測子 (`"lp"`) を返す。R の `predict.survreg` の既定は応答 (`type = "response"`)。既定を変えると既存のコードの結果が変わるので残す。R の既定と同じにするには`type: "response"` を渡す (1.34.0)。 | R: R 本体 |
| D0978 | 1.34.0 | 唯一の係数が aliased の `coxph` | (定数の共変量): rStats.js は Wald 統計量 0 を返し、R は Wald 検定を出しません (NULL)。 | R: survival |
| D1008 | 1.34.1 | `survdiff(Surv(c(5, 7), c(0, 1)) ~ c("a", "b"))` など、分散行列が 0 になるデータ (ほかに誰もリスクにいない事象だけ) | **R:** chisq 0、p 1<br>**rStats.js:** chisq 0、自由度 0、p NaN (群について情報がない。上の特異な分散と同じ) | R: survival |
| D1011 | 1.34.1 | `survreg` の表で分散が 0 の行 | (飽和した fit の対数尺度。母数が事象の数と同じ): R は z を -Inf か Inf、p を 0 とします。rStats.js はどちらも NaN です (推定値 / 0 は検定になりません) (1.34.1)。 | R: survival |
| D0796 | 1.35.0 | method = "NNE" の survivalROC | (1.35.0。それまでは Kaplan-Meier 推定量だけ): 近傍は survivalROC の出力から読んだものです (対称窓はマーカーの尺度で対称で、上端で狭まります。lambda の近傍は Gaussian の重みがアンダーフローしない対象者、\|y − x\| < 27.3 lambda です)。予測時点までにどの近傍にもイベントがないとき TP は NaN です (R は "missing value where TRUE/FALSE needed" で停止します)。負の span、正でない lambda、ほかの窓はエラーです (R は負の span から曲線を返し、ほかは無関係なメッセージで停止します)。span も lambda もなければ method は "KM" です (R の既定の NNE は停止します)。 | R: survivalROC |
| D1088 | 1.35.1 | 0〜4 の coxme の `control.iterMax` (R の `iter.max`) | : どちらも、その回数の Newton-Raphson 反復の後で推定した分散での最終的な当てはめを止め (0: 係数は 0、R の罰則付き尤度は全桁)、どちらも分散の探索をこれで制限しません。1〜4 回の反復後の値は異なります。R の最終的な当てはめは coxph の当てはめの係数から始まり (rStats.js は 0 から)、R の内側の反復は罰則付き尤度の相対変化 1e-8 で止まるので、rStats.js が使い切ったと警告する 2 で、R は収束を報告することがあります。 | R: coxme |
| D1351 | 1.35.1 | 1e8 付近の時刻での共変量つきの rmst2 | (`rmst2`, 1.35.1): R のポアソンの当てはめは "glm.fit: algorithm did not converge" と警告しますが、値は一致します。rStats.js は警告しません。 |  |
| D1356 | 1.35.1 | 丸め誤差の範囲で互いに近い時刻での survSplit | (`survSplit`, 1.35.1): R はまず、丸め誤差の範囲にある時刻と切断点を併合します (timefix = TRUE: 1e-300 付近の時刻、または 1e8 付近で差が約 1.5 未満の時刻)。rStats.js は与えられた値で分割します (R の結果は併合した時刻での rStats.js の結果です)。 | R: R 本体 |
| D1368 | 1.35.1 | survfit の collapse | (`survfit`, 1.35.1): collapse が false のときは行をそのままにしますが、R の collapse はラベルのベクトルで、FALSE は長さ 1 のものです ("Wrong length for 'collapse'")。また rStats.js は、当てはめが時刻の欠測の行を落とした場合に、データの行ごとまたは使った行ごとに 1 つのラベルを受け付けますが、R は使った行ごとに 1 つを求めます。 | R: R 本体 |
| D1465 | 1.44.3 | マーカーの欠測の行が違う 2 つの当てはめの `timeROCCompare` と `timeROCAucDiff` | は "the two fits dropped different subjects with missing values: fit both on the subjects with both markers" で止まります (1.44.3。それより前は残した時間とイベントの指標だけを比べていたので、時間と状態が等しい行なら通っていました)。timeROC の `compare` は iid 表現をそのまま対象ごとに引くので、違う対象どうしを黙って対にします: 共通の行での当てはめでは 0.1107 と 0.5673 のところ、p 値は0.1948 と 0.7002 です。当てはめは確かめのために行の添字 (`timeRocData.kept`) を持ちます。experiments/review1443-tests4-fix1.R (1.44.3)。 | R: timeROC |
| D1481 | 1.45.1 | 配列の形で、どの符号化にも当たらないイベントの値 | (`survfit`・`survdiff`・`coxph`・`survfitCoxph`・`clogit`・`survivalROC`・`survreg`、1.45.1): status (clogit では `y`) は R の `Surv()` と同じく、0/1、1/2 (最大の値が 2 のときの符号化)、true/false として読みます。どの符号化にも当たらない値 (2 と並んだ 0、3、0.5、-1、Infinity) は、見つかった値を示すエラーです。R の `Surv()` はそれを警告 "Invalid status value, converted to NA" とともに NA にし、当てはめはその行を落とします。文字の status (R: "Invalid status value, must be logical or numeric") や、数と論理値が混ざった status もエラーです。式 (survfit・coxph・survreg・coxme・survSplit の `Surv()`) は R と同じく、警告とともに NA にします (experiments/levels/01-surv-codes.txt・02-surv-rule.txt)。 | R: survivalROC |
| D1482 | 1.45.1 | 1/2 で符号化した status での rmst2 の既定の tau | (`rmst2`、1.45.1): survRM2 は曲線では各群の status を `Surv()` と同じく読みます (群の最大の値が 2 なら 2 がイベント) が、既定の tau の規則では生の 1 をイベントとして数えるので、1/2 で符号化した群では打ち切りをイベントとみなします。両群とも最大の時間が打ち切りのデータで、既定の tau は 1/2 の符号化では 2 つのうち大きい方 (60)、同じデータの 0/1 や論理値の符号化では小さい方 (50) になります (experiments/levels/03-functions.txt。別の 1/2 のデータでは "object 'NOTE' not found" で止まります)。rStats.js はどちらでも群の符号化で読むので、3 つの符号化で同じ tau と推定値になります。 | R: survRM2; R の誤り: 誤りではない |
| D1483 | 1.45.1 | 1/2 で符号化した status での survivalROC | (`survivalROC`、1.45.1): rStats.js は status を R の `Surv()` と同じく読みます (0/1、2 をイベントとする 1/2、または true/false)。R の `survivalROC` は 0/1 の status を受け、符号化によらず 1 をイベントとして読むので、1/2 のデータでの結果は status を反転したものの結果になります (同じデータの 0/1 と論理値の符号化で AUC 0.2073 のところ 0.8787。experiments/levels/03-functions.txt・04-more.txt)。 | R: survivalROC |
| D1488 | 1.46.0 | `levels` を与えたときの空文字 | (`levels` オプションを持つすべての関数、1.46.0): 入力や列に `levels` を与えたとき、空文字 `""` は null・undefined・NaN と同じく欠測で、水準として並べることもできません。R の `factor(x, levels = ...)` は `""` をふつうの値として扱います (並べれば水準、並べなければ NA)。ユーザーの決定 (a)-1 (2026-12-16。rStats Studio はデータファイルの空のセルを `""` として読むため) です。`levels` を与えないときは何も変わりません: 文字の列の `""` は R と同じく、それだけで 1 つの水準です。 | R: R 本体 |
| D1489 | 1.46.0 | 配列の形で、並びにない値 | (`survfit`・`survdiff`・`coxph`・`survfitCoxph`・`survreg`・`rmst2`・`survivalROC`・`clogit`・`glm`・`svyglm`・`glmnet`・`cvGlmnet`・`btm`・`match`・`weightit`・`balTab`・`trimWeights`・`cochranQTest`・`ssizeCT`・`powerCT`・`ssizeEpi`・`powerEpi`・`numDEpi`・`cuminc`・`dunnettTest` などの群の検定・`chisqTest`・`mcnemarTest`・`kappa2`・`naiveBayes`・`lda`・`tableOneSmd`・`tapply`・`split`・`aggregate`、1.46.0): 引数に `levels` を与えたとき、欠測でも並びにもない値は、見つかった値とその行の数を示すエラーです (名前が LevelsError の RangeError。翻訳のためのメッセージの識別子つき)。R の `factor(x, levels = ...)` はそのような値を NA にし、関数はその行を落とします (`Surv(time, status == "dead")` のようにすれば、もう一方の値として数えます)。式は R の規則のまま (その行は欠測) です。配列では、書き漏らしたラベルが黙ってデータを変えないように、rStats.js の規則にしました (briefs/levels/design-a-levels.ja.md)。 | 一致度・信頼性・因子分析, 因果推論, データフレーム, 効果量・検出力・標本サイズ, 一般化線形モデル, 検定, 多重比較, 多変量解析, 回帰; R: glmnet, survivalROC |
| D1530 | 1.47.0 | 症例のない時点での SeSpPPVNPV の PPV | (`seSpPPVNPV`; 1.47.0): その時点までに対象の事象を起こした人がいないと、R の PPV は陽性の人の有無によらず NA です (そこでは TP が NA で、PPV は TP から計算されます)。rStats.js の PPV は陽性の人のうち症例の重みつきの割合で、陽性の人がいれば (全員が対照なので) 0、いなければ NaN です。experiments/w147/w3/31-timeroc-small.R (P1〜P4)。 | R: timeROC |
| D1531 | 1.47.0 | 時間依存 ROC が競合リスクとみなす条件 | (`timeROC`・`seSpPPVNPV`; 1.47.0): R は、別の原因の事象が最大の評価時点より厳密に前にある場合だけ競合リスクの形 (AUC_1 と AUC_2、FP_1 と FP_2、NPV_1 と NPV_2、他の事象を含む Stats) を返します。そのような事象がその時点以後にしかないと、競合リスクのない形を返します (事象が 5 のとき、時点 (3, 5) と単一の時点 5 ではなし、(3, 6) と 5.5 ではあり)。rStats.js は時点によらず、データ (別の原因の事象があるか) から競合リスクを判断します。R の形が競合リスクなしのとき、その FP・NPV・AUC は rStats.js の FP_1 = FP_2、NPV_1 = NPV_2、AUC_1 = AUC_2 です。experiments/w147/w3/31-timeroc-small.R (C)。 | R: timeROC |
| D1532 | 1.47.0 | AUC が NA の時点の区間 | (`timeROCConfint`・`timeROCAucCurve`; 1.47.0): R の confint と plotAUCcurve は AUC が NA の時点を区間と信頼帯から除き (case 286 では 3 時点に対して 1 行)、すべての AUC が NA だと空の区間、C.alpha −Inf と警告 "no non-missing arguments to max; returning -Inf" を返します (case 198)。rStats.js は時点ごとに 1 行を保ち、AUC が NaN の行は NaN です (C.alpha は R と同じく他の時点から。時点が 1 つもなければ警告なしで −Inf)。 | R: timeROC |
| D1537 | 1.47.0 | Cox モデルの曲線を指定の時点で読んだときの標準誤差 | (`times` を付けた `survfitCoxph` と Cox の当てはめの `survfit`; 1.47.0): `at.stdErr` は曲線そのものの `stdErr` (R の `survfit(fit)$std.err`) と同じく累積ハザードの標準誤差です。R の `summary(survfit(fit), times)$std.err` は生存率の標準誤差で、それに生存率を掛けたものです (`at.stdErr[c][k] * at.surv[c][k]` で得られます)。時点で読んだ生存率・限界・件数は R と同じです。experiments/w147/w4/06-coxph-control.txt (b)、experiments/fuzz1351-gaps-surv.R (1.47.0 W4)。 | R: survival |

<a id="design-choice-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0666 |  | EB と PM の `tau2` の推定値 | rStats.js は、推定方程式 `Q(tau2) = k - p` を倍精度に近い精度まで解きます。R の EBは Fisher スコアリングで `tau2` の変化が `1e-5` 未満になったところで止め、PM は `uniroot` の既定の絶対許容誤差`eps^0.25` で止めます。Colditz の例では、高い精度で求めた根が `0.31806845220502395618` で、R は EB で`0.31806851577130507`、PM で `0.31809371186301522` を返します。推定量の違いではなく、反復の止め方の違いです。 PMM (1.35.0) も PM と同じです: 根は 1e-14 まで解きます (R の uniroot の eps^0.25 では dat.bcg で相対 6e-5)。 | R: R 本体 |
| D0668 |  | Q-profile と profile likelihood の区間の端 | rStats.js は、区間を決める方程式を倍精度に近い精度まで解きます。R の区間の根の探索は `uniroot` の既定の絶対許容誤差 `eps^0.25` (約 `1.22e-4`) で止まるため、小さい下限では差が目立つことがあります。たとえば BCG のメタ回帰の例では、高い精度で求めた profile likelihood の下限が`0.005806634710718457` で、R は `0.005819022051320988` を返します。差は R の止め方の許容誤差の範囲です。 meta の tau2 区間 (`method.tau.ci` の QP・J・BJ) も同じです (meta はそこへ control を渡しません。1.34.1 の照合で最大 1.21e-4 の差)。 | R: meta |
| D0669 |  | 0 に近い対数の比 (`escalc` の `"RR"`・`"OR"`) | 2 群の比率の差が 1e-12 程度以下のとき、R の対数リスク比・対数オッズ比は 0 に丸められます (正確な対数オッズ比が約 -1e-12 の所で 0 など)。rStats.js は、交差積の差を(2 の冪で尺度を揃えた double-double の演算で) 正確に保ち、0 でない値を返します。 | R: R 本体 |
| D0809 | 1.20.0 | `netmeta` | `netmeta` とその関数は TE と seTE を 1e-300 倍から 1e300 倍しても同変です (R は 1e±10 から特異な連立方程式で失敗します)。メタ分析の関数も同じです (`confintRma` の Q-profile の端は、1.20.0 より前は単位から離れた尺度で誤っていました)。`rma`・`metareg` は、どの尺度の説明変数も、大きな共通の値を含む説明変数も受け付けます。 | R: meta, netmeta |
| D0815 | 1.20.0 | `netmeta` | `netmeta`: 異質性の自由度のない網では tau2 を NaN とします (R の NA)。TE・seTE の欠測した比較と seTE が 0 の比較は、R と同じく netmeta の警告付きで除きます (1.34.0 より前はエラー)。負の seTE と無限大の TE はエラーです。 | R: netmeta |
| D0828 | 1.21.0 | `metagen` | meta と netmeta では、`level` は研究ごとの区間だけを設定します。統合区間には `level.ma`、予測区間には `level.predict` を使い、どちらも `level` の値にかかわらず既定は 0.95 です。1.20.0 では、`metagen` (およびそれを基にする関数)、`metabin` と `metainc` の Mantel-Haenszel 推定値と Peto 推定値、`metapropGlmm`、`netmeta` が `level` を既定値としていました。1.21.0 からは R と同じく 0.95 を既定値とします (`netmeta` には `levelMa` を追加しました)。異質性区間 (I²、H) は 1.27.0 から `levelHetstat` を使います (D0882)。 | R: meta, netmeta |
| D0876 | 1.27.0 | rma.glmm の CM.EL の異質性の Wald 検定は厳密な値です | 各表の条件付き最尤推定値と厳密な分散による Wald 統計量(dat.bcg で 163.089。R 自身が BiasedUrn のモーメントから計算しても同じ値)。R の QE.Wld (既定の最適化で 268.59、bobyqaで 160.17) は飽和モデルの数値的な当てはめに依存します。最初のセルが範囲の端にある表 (推定値が ±∞) の寄与は 0 です。 |  |
| D0877 | 1.27.0 | rma.glmm の UM.RS で `cor: true` | のとき、変量効果の相関を AIC・BIC・AICc のパラメータに数えます (R は数えず、AICが 2 小さい)。 |  |
| D0878 | 1.27.0 | rma.glmm の当てはめの統計量は R のものです | UM.FS・CM.AL・CM.EL (IRR)・PLO・IRLN の glmer の当てはめでは、metaforは変量効果の条件付き最頻値でのデータの対数尤度 (飽和モデルの対数尤度から glmer の deviance の半分を引いたもの)、UM.RSでは lme4 の logLik (nAGQ > 1 では飽和モデルの定数を除く) を報告します。当てはめが最大化する周辺対数尤度ではありませんが、互換性のため R の値を返します。 | R: lme4, metafor |
| D0879 | 1.27.0 | rma.glmm の `drop00: false` | 両群とも事象なし (または全部事象) の表は、UM.FS・CM.EL・CM.AL の当てはめから外し(その研究効果は ±∞ で寄与しない)、k・自由度・UM.FS のパラメータには R と同じく数えます。 |  |
| D0880 | 1.27.0 | confintRmaMv の限界はプロファイル尤度の切断点での根です | R の根の探索は緩く (相対 1e−4。dat.berkey1998 の τ²₂ の小さな下限は 5.47e−5、R は 9.6e−5)。profileRmaMv の既定の範囲は R と同じ (分散は [est/4, max(4 est, 0.1)]。0.1 はデータの尺度に従わないので、小さな分散では`xlim` を指定してください)。 | R: R 本体 |
| D0881 | 1.27.0 | ranktest | は同順位がなければ、推定値が 50 以上でも cor.test の厳密な p 値を返します (R と同じ)。 |  |
| D0882 | 1.27.0 | meta の異質性の区間 | (tau2・tau・H・I2) は R の level.hetstat と同じく `levelHetstat` (既定 0.95) を使い、`level` (研究ごとの区間だけを決める) は使いません (1.20.0〜1.26.0 は `level` を使っていました)。 | R: meta |
| D0883 | 1.27.0 | `mods` に式を渡した rma | は切片を式から決めます (`"~ x - 1"` は切片なし、metafor と同じ。1.27.0 より前は切片を足していました)。 | R: metafor |
| D0963 | 1.34.0 | 重みのある研究が 3 未満の `trimfill` | は RangeError にします ("trimfill: minimal number of three studies for trim-and-fill method")。meta の trimfill は "Minimal number of three studies for trim-and-fill method" と警告して NULL を返します。 | R: meta |
| D0964 | 1.34.0 | どの研究にも重みがないメタ分析 | (`metacont`・`metamean` で sd がすべて 0、`metagen` で seTE がすべて 0、推定値がすべて NA) はエラーにします ("meta: no study with a finite estimate and standard error")。meta は k = 0 ですべて NA を返します。 | R: meta |
| D0967 | 1.34.0 | `netleague` の既定 | は `bracket: "("`・`separator: " to "` ("est (lower to upper)") です。netmeta の既定は "[" と "; " (meta の設定) です。それらを渡せば文字列は R と同じです。 | R: meta, netmeta |
| D1057 | 1.35.0 | rma の weights と vcalc の rvars | : `weights` の NaN は yi・vi と同じくエラーです (metafor はその研究を除きます)。重みがすべて 0 もエラーです ("Model matrix is not full rank."。metafor は "singular matrix 'a' in solve")。`rvars` の `vcalc` は各クラスタ (と部分群) の行が連続していることを求めます (そうでなければエラー。metafor は別のクラスタの行を組にします。ヘルプは連続した行を求めています)。重みが 1e200 付近でも `vcalc` の対比の相関を計算します (1.35.0 より前の rStats.js は NaN。R は計算します)。 | R: metafor |
| D1058 | 1.35.0 | clubSandwich の robust | (`robustRma` の `clubSandwich`、1.35.0): CR2 推定量 (Pustejovsky and Tipton 2018)、Satterthwaite の自由度、HTZ 検定は rStats.js が自分で計算します。metafor が呼ぶ clubSandwich パッケージは参照のイメージにありません。計算は clubSandwich の手順の説明と論文の恒等式 (CR2 の行列が作業モデルの下で厳密に不偏、自由度が正確なモーメント) で確かめました。クラスタ内の分散が等しい所と 1 推定値のクラスタでは sandwich のvcovCL(type = "HC2") と一致し、そうでない所では sandwich の重み付きの HC2 が別の推定量 (作業モデルの下で不偏でない)のため違います (例で 1 %)。 | R: metafor, sandwich |
| D1061 | 1.35.0 | rma.mv の空間の range は複数の初期値から | (`rmaMv`、1.35.0): rmaMv は SPEXP・SPGAU・SPLIN・SPRAT・SPSPH の range を 7 つの初期値 (距離の分位、最小の半分、最大の 2 倍) から当てはめ、`control.rhoInit` を与えない限り尤度の最もよいものを残します。metafor は 1 回で、低い局所最大で止まることがあります (dat.maire2019: −202.63。rho.init = 10 なら metafor も −198.17。ヘルプにもあるとおり)。 | R: metafor |
| D1066 | 1.35.0 | rma.mv の R・dist・sparse | (`rmaMv`、1.35.0): `R` と `dist` の行列の名前は 1 組です (`{ names, values }`。metafor は行名だけ・列名だけも受け、行名と列名の並びが違うと別の当てはめになります)。`sparse` は受け付けて何も変えません (metafor の sparse の当てはめは最適化の許容内で違い、空間の構造では Matrix パッケージの警告が出ます)。乱効果の変数の欠測は metafor と同じくエラーです (1.35.0 より前の rStats.js は水準にしていました)。大圏距離 (`dist = "gcd"`) はありません。距離行列を渡してください。 | R: Matrix, metafor |
| D1335 | 1.35.1 | メタ分析の当てはめでの欠測の推定値、分散、度数 | (`rma`, 1.35.1; D1057 と同じ。meta の関数は 1.47.0 から meta と同じくその研究を除く: D1425): rStats.js ではエラーです ("NA/NaN/Inf in foreign function call"、"One or more counts or times are negative or missing.")。metafor は警告つきでその研究を除外します ("1 study with NAs omitted from model fitting.")。 | R: meta, metafor |
| D1336 | 1.35.1 | 研究の数だけ係数が残るときの tau2 の標準誤差 | (`metareg`, 1.35.1): 冗長なモデレーターが落とされる場合、metafor の tau2 の標準誤差は NA です。rStats.js のものは情報量の逆数です。 | R: metafor |
| D1337 | 1.35.1 | 研究が 1 つ | (GENQ または GENQM を指定する `metabin`、`rma`; 1.35.1): rStats.js は欠測の度数の後に研究が 2 つ必要ですが、metafor の当てはめは失敗し ("Number of parameters to be estimated is larger than the number of observations")、meta は共通効果の当てはめを変量効果として報告します。重みなしの GENQ と GENQM は、研究が 1 つでもエラーですが、metafor は重みを求める前に 1 つの研究を当てはめます。 | R: meta, metafor |
| D1338 | 1.35.1 | R 自身の仕組みの警告 | (`metabin`、`rmaMv`; 1.35.1): R の glm は、小さな研究のそばに 90 % の事象を持つ 5000 の研究があると、値は一致するのに "algorithm did not converge" と警告し、sparse = TRUE では Matrix パッケージが R 自身のオブジェクトについて "Setting class(x) to multiple strings ..." と警告します。rStats.js はどちらも出しません。 | R: Matrix |
| D1341 | 1.35.1 | rma.mv の予測での特異なクラスターロバスト共分散 | (robust を指定する `predictRmaMv`, 1.35.1): 残差が 0 またはほぼ 0 のとき (定数または同順位の効果)、metafor は警告し、その標準誤差は NA です。rStats.js は (ほぼ) 0 の値を返します。 | R: metafor |
| D1344 | 1.35.1 | −1/(J − 1) 未満の CS 相関 | (`rmaMv`、`confintRmaMv`; 1.35.1): rStats.js は −1/(J − 1) 以上に保ちます (G は半正定値)。metafor は周辺共分散が正定値のままである限り [−1, 1] の任意の rho を受け付けるので、その下限は −1 になりえ、境界付近では探索が別の場所で止まります (−0.3 でのプロファイルがまだ切断より上にあるところで −0.288)。 | R: metafor |
| D1347 | 1.35.1 | netmeta のあらかじめ決めた tau2 が負または NaN | (`netmeta`, 1.35.1): rStats.js ではエラーです ("Argument 'tau2' must be larger equal 0.")。R の tau.preset は tau なので、負の tau2 の平方根は NaN で、R はこれを tau 0 として扱います (変量効果は共通効果と同じになります)。 | R: netmeta |
| D1348 | 1.35.1 | netconnection の処置の順序 | (`netconnection`, 1.35.1): rStats.js は処置を整列して並べます。netmeta は連結していないネットワークの処置をサブネットワークごとに並べます。 | R: netmeta |
| D1460 | 1.44.3 | 欠測または無限大のモデレーター | (`rma`・`rmaGlmm`、1.44.3。値で渡しても式の `data` で渡しても同じ): 欠測の推定値・分散・度数と同じくエラーです ("infinite or missing values in 'x'"、"NA/NaN/Inf in 'x'"、D1335)。metafor の `rma` と`rma.glmm` はその研究を除き "1 study with NAs omitted from model fitting." を出します。無限大のモデレーターでは止まり、rStats.js と同じです。`rmaMv` と `metareg` は metafor の `rma.mv`、meta の `metareg` と同じくその研究を除きます (無限大のモデレーターでは R と同じく止まります)。1.44.3 より前は、そのモデレーターの列全体が冗長として落とされ、すべての研究が残っていました。experiments/review1443-meta-fix1.R (1.44.3)。 | R: meta, metafor |
| D1473 | 1.44.5 | null や NaN を与えた選択肢はエラー | (null は 1.44.3、NaN は 1.44.5。ユーザーの決定): そこでの R の NA で、R の多くの関数は NA の引数で止まります。関数と選択肢の約 580 組 (null) と 65 組 (NaN) で黙って既定値になっていました (契約の監査の性質 option-null・option-nan で発見)。R が NA の選択肢を結果に伝える所 でも、rStats.js が NaN を返すのは分布・乱数の母数と src/internal/nullableOptions.ts に挙げた少数の選択肢 (`approx` の `yleft` のような NaN の既定値、`rmaMv` の「推定」、haven の `n_max`、`mad`・`meanAD` の `center`) だけで、ほかはエラーです ("option 'eps' of naiveBayesPredict is NaN (R's NA); leave it out for its default")。関数が自分で選択肢を確かめる所は、その文のままです。既定値にするには選択肢を省いてください。 | 数値計算; R: haven |
| D1498 | 1.47.0 | 欠測値についての meta の注記 | (`metacont`・`metamean`、1.47.0): meta の注記は欠測の標本の大きさを正でない値として数え ("Note, studies with non-positive values for n.e and / or n.c get no weight in meta-analysis."、"Studies with non-positive sample size get no weight in meta-analysis.")、sm が "ROM" や "MLN" のときの欠測の平均を正でない平均として数えます ("Note, studies with negative or zero means get no weight in meta-analysis."、"Studies with negative or zero mean get no weight in meta-analysis.")。rStats.js は欠測値には注記を出さず、`dataUsage` がその研究を変数ごとに欠測として記録します。experiments/w147/w1num2/01-meta-missing.R。 | R: meta |
| D1501 | 1.47.0 | sm "MLN" で平均が 0 の metamean | (`metamean`、1.47.0 の確認): meta はその研究を k に数え (4 つ中 k = 4)、TE は -Inf、重みは 0 です。rStats.js はその研究を除きます (k = 3、`dataUsage` の理由は TE と seTE の nonFinite)。統合の値は同じです: metamean(n = c(10, 12, 15, 9), mean = c(2.1, 0, 3.4, 2.8), sd = c(1, 0.8, 1.2, 1.1), sm = "MLN") の TE.common は 1.0776058、TE.random は 1.0181601 で、どちらも同じです (rStats.js は 1.0776058027967745 と 1.018160145448533)。experiments/w147/w1/01-batch.R。 | R: meta |
| D1533 | 1.47.0 | 対比が閉じない多群試験での netmeta の Q.inconsistency | (`netmeta`・`decompDesign`; 1.47.0): 3 群試験の対比が `tol.multiarm` の範囲で整合しないとき (A−B 0.373、A−C 0.634、B−C 0.262、case 130)、R の Q.inconsistency は、その試験の対比をアルファベット順で最初の治療を基準に閉じた (B−C を (A−C) − (A−B) に置き換えた) デザイン間の Q です。治療の名前で値が変わり (記録のまま 2.145476、A を Z に改名すると 2.140823)、Q.heterogeneity + Q.inconsistency は Q になりません (Q − Q.heterogeneity は 2.145494)。rStats.js の Q.inconsistency は Q − Q.heterogeneity で、名前によりません。experiments/w147/w3/32-netmeta-qinc.R。 | R: netmeta |
| D1546 | 1.47.0 | 基準の群を与えないときの netmeta | (`netmeta`; 1.47.0): netmeta は (処理の順で) 最初の処理を `reference.group` に入れます。rStats.js の `referenceGroup` は null (与えられていない) のままです。与えた基準は netmeta と同じ規則で処理に対応させます。 | R: netmeta |
| D1566 | 1.48.0 | ネットワークメタ分析の逆変換 | (`netmeta`・`netsplit`・`netleague`・`format`、1.48.0。rStats Studio の 1.47.0 への意見から): netmeta の出力・`netsplit`・`netleague` は `backtransf` を受けます (既定は TRUE: 比の指標の `sm` では推定値と区間の exp を出します)。rStats.js の `netmeta` は `sm` を受け (netmeta と同じく当てはめには使わない名札です)、尺度は `format()` の `exponentiate` (netmeta と netsplit: 推定値と区間。標準誤差・z・p・入力の対比は変えません。summary.netmeta の「Original data」と同じ) と、`netleague` 自身の `exponentiate` (結果が文字の表のため) で選びます: `"auto"` (既定) は netmeta の `backtransf = TRUE`、`"never"` は `FALSE`、`"always"` は指標によらず指数変換します (netmeta にはない選択肢。Studio の例には `sm` がありません)。値は netmeta と一致します (experiments/w148/b9/03-netmeta-backtransf.txt。リーグ表は文字まで、網羅の配列 fuzz1351-tests-Cnet の70 件でも: test/netleagueBacktransfFuzz.test.ts)。`format()` のネットワークメタ分析の配置は netmeta の print とは違います (行列をすべて出す)。exp が溢れる推定値は netmeta と同じく "Inf" (digits + 1 文字に詰める) です。大きな exp は double の精度を超える桁まで出るので、その最後の桁が netmeta と違うことがあります (70 件中 1 件: netmeta の 778012582900816384.0000 に対して778012582900832896.0000。推定値の最後のビットが exp で拡大される)。 | R: netmeta |
| D1586 | 1.48.0 | `rmaMv` の `dist: "gcd"` と `cvvc` | : 大円距離 (<code>random: "~ lon + lat &#124; outer"</code>、経度、次に緯度を度で与え、単位はキロメートル) は、WGS84 楕円体上の測地線 (Vincenty の逆公式) です。metafor の `dist = "gcd"` とは、距離の最大 3e-5 (相対) まで違います (赤道上の 2 点は最後の桁まで一致し、子午線に沿った 10 度の弧は、ここでは 1105.8548 km、metafor では 1105.8432 km、真の測地線は 1105.8548 km です。2 点の当てはめの相関から見つけたもので (experiments/w148/b6/03 と 04)、真似てはいません)。そのため gcd での当てはめは、成分と範囲について metafor と約 1e-4 で一致します。赤道から離れた、ほぼ対蹠の 2 点は、反復が収束しないためエラーになります。`cvvc: true` (または `"varcor"`) は、推定された成分の分散共分散行列 `vvc` を与えます。これは推定値における (制限付き) 対数尤度のヘッセ行列の逆行列です。ヘッセ行列は、metafor が numDeriv を使うところで解析的な勾配の中心差分から求めるため、`vvc` は約 1e-3 で一致します (推定値そのものは約 1e-5 違います)。`cvvc: "varcov"` は提供しません。逆行列を計算できないヘッセ行列 (成分が境界上にある場合) は NaN を返し、metafor の警告 "Error when trying to invert the Hessian." を出します。metafor では NA か、境界を越えたステップの数値が出ます。 | R: metafor, numDeriv |
| D1587 | 1.48.0 | `leave1outRmaMh`、`cumulRmaMh` と `confintRma` の `type: "HT"` | : rma.mh と rma.peto の当てはめに対する metafor の `leave1out()` と `cumul()` は、`leave1outRmaMh(fit)` と `cumulRmaMh(fit, { order })` です。これらは当てはめ自身の補正、`drop00`、水準を使って当て直し (ゼロのセルを含む表は、metafor と同じく各部分集合で補正し直します)、推定値 (比の値は対数尺度。metafor の `transf = exp` には `Math.exp` を適用します。`transf` は提供しません)、se、zval、pval、ci.lb、ci.ub、Q、Qp、I2、H2 の配列を返します。`order` は、metafor と同じく研究を並べ替えるための並べ替えキー (研究ごとの年) のベクトルで、位置の並べ替えではありません。入力の欠測の度数は `rmaMh` 自体でエラーになります (metafor では研究を除きます)。そのため、そのような当てはめはこれらの関数に到達しません。`type: "HT"` は、Higgins and Thompson (2002, 方法 III) による tau^2、tau、I^2、H^2 の検定に基づく区間で、metafor と同じです。推定値は当てはめのもので、log H の標準誤差は Q だけから計算し、H^2 の区間は当てはめの H^2 に exp(-/+ 2 z se) を掛けたもので、下端は少なくとも 1 です (DL、HE、REML の当てはめ、水準、k < Q と Q <= k の場合に metafor と 1e-9 で一致します)。調整変数があるとき、または等効果モデルのときはエラーになり、メッセージは metafor と同じです。 | R: metafor |
| D1618 | 1.49.2 | メタ分析の関数のより厳しい入力 | : `netrank` の `smallValues` は "desirable" と "undesirable" だけです (netmeta は省略形、大文字小文字の違い、"good"・"bad" も受け付ける)。イベント数が n を超える `pairwise` はエラーです (netmeta は NA)。`metapropGlmm` の当てはめの `metainf`・`metacum` は `methodTau` と `methodTauCi` を受け付けません。 | R: meta, netmeta |
| D1619 | 1.49.2 | `rma` のスコア法の収束 | : 指定のしきい値がより小さくても、tau² の変化が 1e-10 未満なら収束とします。反復が最大の両側を行き来するとき、metafor はエラーで止まりますが、rStats.js はスコアの符号から最大を求めます (100 未満の `control.maxiter` を指定した `rma` は metafor と同じく止まります)。 | R: metafor |
| D1629 | 1.49.2 | `metareg` の調整変数をベクトルで渡した場合 | : `metareg(m, x)` のベクトルは `rma` と同じように受け取り、係数の名前は "mods" です。meta は変数の名前を使います。 | R: meta |
| D1688 | 1.49.2 | 固定した相関と、同時に現れない水準 | (`rmaMv`、1.49.2): `rho` や `phi` で固定した値がその構造の相関行列にならないときはエラーです。丸め (小数 2 桁) のせいでならないだけのときは、可能な最大の係数を掛けて警告します。metafor はそのまま使います。同時に現れない 2 つの水準の相関は尤度に入りません。UN では metafor の警告つきで 0、GEN では相関行列になる値を返します (metafor は探索の終わった所の値)。 | R: metafor |
| D1690 | 1.49.2 | 列を落とした・動かしたモデルの `newmods` | (`predictRma`・`predictRmaMv`、1.49.2): 行には、渡した調整変数すべての値 (残った列に対応づける) か、残ったものだけの値を書けます。冗長性と合わない行はエラーです。metafor はそのような行をモデルの列とみなし、最初の値を切片にします (0.963 のところ 1.906)。`newmods` の欠測値は欠測の予測になります。 | R: metafor; 報告: R123 |
| D1692 | 1.49.2 | 尤度に有限の最大がない CM.EL の `rmaGlmm` | : すべての表が取りうる範囲の端にあるとき、または調整変数がそのような表をほかから分離するときは、そう書いたエラーになります。metafor がそこで止まるかどうかは試していません。 | R: metafor |
| D1693 | 1.49.2 | 割合がすべて等しい `metapropGlmm` | : 尤度の最大である、τ² 0 の共通効果の当てはめを返します。metafor の ML は失敗し、meta は共通効果の当てはめを報告します。HK 法では rStats.js は t の区間、meta は正規の区間です。 | R: meta, metafor |

<a id="design-choice-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0836 | 1.23.0 | dunnettx は厳密です | R の `adjust = "dunnettx"` は相関 1/2 の Dunnett の分布への独自の近似です。rStats.js はその分布を厳密に (2 重積分で) 計算するので、p 値と区間は R と最大 4 % ほど違います (等しい 5 群で 0.0060985、R は 0.0062717)。 | R: R 本体 |
| D0837 | 1.23.0 | mvt は決定的です | R の `adjust = "mvt"` は mvtnorm のモンテカルロ積分 (絶対誤差は 1e-3 程度、種で変わる) です。rStats.js はシフトを固定した乱数化格子則 (誤差 1e-5 未満) で、毎回同じ値です。1e-4 未満では調整した p 値を調整前の m 倍 (Bonferroni の上界) とします (推定値がほぼ完全に相関していなければ、そこでは厳密な値に近い)。`pmvt`・`pmvnorm`・`qmvt`・`qmvnorm` も同じく決定的です。 | R: mvtnorm |
| D0838 | 1.23.0 | 極端な尺度 | 応答・共変量・重みを 1e±300 倍すると、R の標準誤差は Inf・NaN・0 になります (Tukey の族の大きさも小数になる)。rStats.js は共分散を列の 2 の冪と分けて持ち、どの尺度でも t・p・df・F は同じ、推定値・SE・限界は同じ倍率になります。 | R: R 本体 |
| D0839 | 1.23.0 | 推定不能な傾きは NaN です | 大きな共通部分を持つ共変量 (x + 1e15) は lm の階数の許容で切片と別名になります。R の`emtrends` は傾き 0・SE 0 を返し、rStats.js は NaN を返します。推定可能性は列の尺度をそろえて判定するので、単位によりません。R の `delta.var` が x での浮動小数の間隔より小さいときは、emtrends の刻みをその間隔まで上げます。 | R: R 本体 |
| D0840 | 1.23.0 | 逆変換した値を切り詰めません | R の二項の逆リンクは確率とオッズ比を 2.2e-16 で切り詰めます。rStats.js はしません(exp(−41) のオッズ比は 1.4e-18)。ロジットのモデルから対数の尺度への regrid は log μ = −log(1 + e^−η) を使い、μ がアンダーフローしても正確です。 | R: R 本体 |
| D0841 | 1.23.0 | 1e-8 程度未満の Tukey の p 値 | は rStats.js の ptukey が上側を直接計算します。R の ptukey はそこで相対精度を失います(t = −17.8、df 12、4 平均で R は 3.1151e-9、rStats.js は 2.8909e-9)。 | R: R 本体 |
| D0842 | 1.23.0 | 丸めない表 | R の `joint_tests` はデータフレームで df2 と F を丸めます。`jointTests` は丸めません。 | R: R 本体 |
| D0846 | 1.24.0 | `delta` は要約の選択肢です | (`emmSummary`・`emmTest`)。R は `emmeans()` や `contrast()` に渡した delta も結果の既定として持ちます。負の delta は R と同じく \|δ\| です。ベクトルや NaN はエラーです。 | R: emmeans |
| D0847 | 1.24.0 | exclude/include は値を確かめます | R は知らないラベルや範囲外の位置を黙って無視し、重複では族の大きさが食い違い、残りが 2 水準未満のとき・`poly` (無視する)・交互作用の対比では NA の "(nothing)" の行を返します。rStats.js はどれもエラーにします(重複は 1 つと数えます)。別の `by` の群のラベル (水準の違う入れ子など) は、R と同じくその群にだけ効きます。 |  |
| D0849 | 1.24.0 | 1e-4 程度未満の Tukey の p 値 | df が小さいと R の ptukey はそこで 1 % ずれます (k 5、df 9 で R は 1.6482e-6、rStats.js は1.6336e-6。スチューデント化された範囲の独立な積分と一致)。 1.34.1 の照合ではさらに大きくずれました: df 2 で 3 倍 (`ptukey(66.435, 20, 2, lower.tail = FALSE)`: R 0.001、二重積分 0.0032747)、50 群・nranges 2 で 4 % (R 0.05、0.0519998)、df 3・5 群で 19 % (R 0.001、0.000837)。rStats.js は積分と 1e-14 まで一致します。 | R: R 本体 |
| D0850 | 1.24.0 | 1e±300 の重み | outer の重みが周辺の度数を掛ける前に、度数を 2 の冪で割ります。2 つの因子で平均する lm の重み 1e±200 で NaN になっていたのを直しました (1.23.0 の修正でもあります)。 |  |
| D0851 | 1.24.0 |  | 1.23.0 は "Tests are performed on the … scale" を "P values are …-tailed" の前に出していました。今は R の順です。 |  |
| D1045 | 1.35.0 | 対比と regrid の sigma、multLevs | : R と同じく、対比と regrid したグリッドは sigma を持ちません (その逆変換の偏りの補正には sigma を与えます)。`multLevs` と `multName` の併用はエラーです (R はヘルプに反して最初の因子の名前を変えます)。モデルの変数と同じ名前の `multLevs` の因子もエラー (R は空のグリッド)、重複した水準もエラーです。 | R: emmeans |
| D1110 | 1.35.1 | 共変量が 1e8 + x の emmeans | (1.35.1; 制限事項): グリッドの共分散は、成分が平均の分散の最大 1e16 倍の明示的な行列で保持していたので、l'Vl が桁落ちし、標準誤差は数桁しか保てませんでした (R でも同じで、その lm と glm はそこで桁を失います。D0121、D0122、D0839)。1.52.1 から、lm と glm のグリッドは当てはめの三角行列から分散を求めます。1e6 + x (広がり 0.15) の例で emmeans の標準誤差は 3.2006、rStats.js は 3.2076 で、これは共変量を中心化したときの両者の値でもあります。共変量が切片とほぼ別名になる行 (相対的な広がり 2e-8) は、rStats.js の検査では推定できません。 | R: emmeans |
| D1228 | 1.35.1 | 適用されない emmeans と emmip のオプション | (`emmeans`、`emmipData`; 1.35.1): rStats.js は、当てはめに適用されないオプション (順序の当てはめ以外での mode と rescale、多変量の応答以外での multLevs と multName、順序または多変量の当てはめ、あるいは nuisance、nesting、regrid を伴う counterfactuals) と、式または by が挙げる nuisance 因子で停止します。emmeans はそれらを無視するか組み合わせます。rStats.js は regrid "identity" を受け付けますが、emmeans 2.0.4 は拒否します。 | 描画用のデータ; R: emmeans, ordinal |
| D1538 | 1.47.0 | emmeans の offset 引数を付けた emtrends | (`emtrends`; 1.47.0): emmeans は `offset` の値を傾きに足します (lm でも poisson の glm でも、offset の項の有無にかかわらず、`offset = 0.5` で傾き + 0.5、1 で + 1、−2 で − 2。experiments/w147/w4/11-emtrends-offset.txt)。傾きは微分なので一定の offset では変わりません。rStats.js は offset にかかわらず傾きを返します。 | R: emmeans; R の誤り: 誤りではない |
| D1539 | 1.47.0 | pairwise と revpairwise の contrast での reverse | (`contrast`; 1.47.0): rStats.js は対ごとの差を (`pairs(reverse = TRUE)` と同じく) 逆にします。emmeans の `contrast(method = "pairwise", reverse = TRUE)` は `reverse` を無視します (pairwise.emmc と revpairwise.emmc は受け取らない)。交互作用の対比でも同じです。trt.vs.ctrl・trt.vs.ctrl1・trt.vs.ctrlk・dunnett・consec・mean_chg の `reverse` は 1.47.0 から emmeans と同じです (対照 − 各処理、各水準 − 次の水準、平均の変化の符号を逆に。以前は無視していました)。eff・del.eff・poly・identity は emmeans と同じく無視します。experiments/w147/w4/10-contrast-reverse.txt。 | R: emmeans |
| D1540 | 1.47.0 | regrid の "identity" | (`regrid`、`emmeans`・`refGrid`・`jointTests` の `regrid`; 1.47.0): rStats.js は "identity" を "response" の別名として受け取ります。emmeans の変換に "identity" はなく、エラーで止まります ("'arg' should be one of ...")。 | R: emmeans |
| D1542 | 1.47.0 | 同時検定の自由度 | (`joint: true` と `df` を付けた `emmTest`; 1.47.0): rStats.js は与えた df を同時 F 検定の分母の自由度にします。emmeans の `test(joint = TRUE, df = )` はそれを無視します (モデルの自由度)。1.47.0 から、推定できない行を含む群は emmeans と同じく推定できる部分で検定し、注 "e" を付けます (以前は NaN と注 "nonEst")。 | R: emmeans |
| D1545 | 1.47.0 | 参照グリッドの固定の offset | (`offset` 引数を付けた glm の `refGrid`; 1.47.0): R のグリッドの summary には `.static.offset.` の列がありますが、rStats.js の summary にはありません (予測値は R と同じく offset を含みます)。 | R: emmeans |
| D1549 | 1.47.0 | 同じ呼び出しで regrid を伴う emmeans の offset | (`offset` と `regrid` を与えた `refGrid`・`emmeans`・`emmipData`; 1.47.0): emmeans は格子の推定値を offset なしで regrid し、そのあと新しい尺度の上で offset を足します (標準誤差はoffset 0 のもの)。offset 0.5・regrid "response" の Poisson の当てはめでは、率は offset なしの率に 0.5 を足したもの(exp(eta + 0.5) は 6.42 なのに 3.90 に対して 4.40)、offset 2・regrid "log" (type "response") の logit の当てはめではoffset なしの確率の e^2 倍 (3.97、1 を超える確率)、regrid "sqrt" では (sqrt(mu) + 0.5)^2 になります。同じ格子に後から`regrid()` を適用すると offset は線形予測子に入り (6.42)、同じ呼び出しでもモデルの offset (`offset()` の項) はそうなります。regrid を与えた `ref_grid()` の offset も同じです (6.42)。ヘルプは emmeans の offset を「予測に offset を足す。またはモデルや参照格子の offset を置き換える」とだけ書き、尺度を書いていません。外部の読み手の説明(experiments/w148/c/answer-a.md の A2) と R の出力は、emmeans の offset が regrid の後の今の尺度で格子の予測に足されるという点で一致し、手順の順序であって誤りとは言い切れません (1.48.0 から設計の違いとして記録し、R083 でヘルプに尺度を書くことを提案)。rStats.js はどの場合も offset を regrid の前に線形予測子へ入れます (R の後からの regrid()・R の ref_grid()と同じ)。experiments/w147/w3/38-emm-offset-regrid.R、experiments/w148/c/01-verify-a.R。clm の格子の順序のモード (prob・cum.prob・exc.prob・mean.class) もこの regrid にあたり、emmeans は確率に offset を足します(cum.prob 0.856 + 0.5 = 1.356、experiments/w147/w3/46-clm-emmip-offset.txt)。rStats.js は確率のモードには入れません(1.48.0: test/fuzz1351-plot-emmip.test.ts の clm の例)。 | 描画用のデータ; R: emmeans, ordinal; 報告: R083 |
| D1550 | 1.47.0 | ほかの因子と交互作用する nuisance の因子 | (`nuisance` を与えた `refGrid`・`emmeans`・`emmipData`; 1.47.0): emmeans のヘルプは nuisance の因子がほかの因子と交互作用しないことを求めています。交互作用する因子 (`y ~ A * B + x`の B) を与えると、emmeans は黙ってそれを nuisance の因子から外し (要約に "averaged over the levels of: 0 nuisance factors, B, x")、格子のほかの因子と同じように emmeans の重みで、regrid の後に平均します。rStats.js はそれを nuisanceの因子として平均します (線形予測子を `wtNuis` の重みで、regrid の前に平均。そこでも定義された平均です)。regridなしで重みが等しければ両者は一致し、regrid "response" では違います: 乱数入力の照合の case 179 (対数の尺度の当てはめ)では R の平均は nuisance の因子なしの rStats.js のものとすべての桁で一致し (a1 で 2.7019811、offset 0)、因子ありのrStats.js は 2.8015 です。設計したデータでは R の標準誤差 0.210 は因子なしの rStats.js の 0.2104 です (ありは 0.2111)。experiments/w147/w3/39-emm-offset-cases.R。 | 描画用のデータ; R: emmeans |
| D1632 | 1.49.2 | 重み 0 の行と格子の平均 | (`emmeans`・`refGrid` とそれを使う関数、1.49.2): 格子が共変量を固定する平均、`offset` の引数の平均、`counterfactuals` (D1046) の平均には重み 0 の行を入れないので、その行を除いたデータと同じ結果になります。R の参照格子はこの行も数えます。 | R: emmeans |
| D1633 | 1.49.2 | 順序モデルの `offset` | (`clm`・`clmm`・`polr` の `refGrid`・`emmeans`・`emmipData`、1.49.2): 確率のモード (D1549) 以外では、eta = theta − x beta − o のモデルの offset o を置き換えます。offset の変数を `at` で指定したときと同じです。"linear.predictor" のモードで emmeans は theta − x beta に足し (`at` では −1.66 になる所が 2.34)、"latent" のモードでは止まります。 | 混合モデル, 描画用のデータ, 回帰; R: emmeans, ordinal |
| D1634 | 1.49.2 | 複数の組をまとめた Tukey の補正 | (`by: null` の `emmSummary`・`emmConfint`、1.49.2): 族が複数の対比較の組にまたがるとき、R と同じく注記つきで "sidak" に替えます。`by` を上書きしても各族が 1 つの組に収まるときは "tukey" のままです。R はそこでも替えます。 |  |
| D1703 | 1.49.3 | 知らない `crossAdjust` | (`emmSummary`、`emmConfint`、`emmTest`、1.49.3) は RangeError です。何も調整しない場合 (区間だけ、群が 1 つ、同時検定) も同じです。emmeans 2.0.4 は調整なしとして扱い、p 値を調整するはずの場合はメッセージを出し、ほかの場合は何も出しません。`crossAdjust` が変えるのは emmeans と同じく p 値だけで、信頼区間は変わりません。 | R: emmeans |

<a id="design-choice-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0711 | 1.12.0 |  | `ties = FALSE` と `replace = FALSE` (ReactiveStat の呼び方) だけで、1 つのスコア `x` (例えば logit(PS)) に対してマッチングします。`Weight`・`exact`・`Z` はありません。 |  |
| D0712 | 1.12.0 |  | 同点が無ければ、組、`index.dropped`、`ndrops`、`wnobs`、`ecaliper`、使った乱数は R と同じです (fixture の全 case)。同じ距離の候補が 2 つなら、選び方と使う乱数も R と同じです (`u < 0.5` なら 2 番目の候補)。3 つ以上のときの R の規則は、R の出力から突き止められませんでした。rStats.js は 1 個選ぶごとに、残りの `k` 個のうち添字 `floor(k (1 − u))` の候補を取ります。そのため組とその後の乱数は R と違います。乱数で選んだ候補の集合は `tieSizes` に出ます。定数のスコア (距離がすべて 0 で、候補がすべて同点) もその場合です (1.34.0 の照合)。 | R: R 本体 |
| D0713 | 1.12.0 |  | 距離は `x` の丸めの範囲で等しいとき同点とします (1.49.2。それまではちょうど等しいときだけで、小数の単位で変わりました)。R は `distance.tolerance` (1e-5) 以内の距離も同点として扱います。 |  |
| D0714 | 1.12.0 |  | M ≥ 2 のときは R と同じく、M 番目に小さい距離以内の使える単位がすべて候補になります。そのため M 番目の距離が同点だと、ただ 1 つの最も近い対照が選ばれないことがあります。 |  |
| D0715 | 1.12.0 |  | `M` が 1 未満ならエラーです (R は警告を出して 1 を使います)。何もマッチしないとき、R は警告とともに `NA` を返し、rStats.js は同じ警告とともに空の組を返します。 | R: R 本体 |
| D0717 | 1.12.0 | `balTab` | `balTab` は、`Match` オブジェクトに対する `bal.tab` の `Balance` の列 `Diff.Un`・`Diff.Adj`・`V.Ratio.Un`・`V.Ratio.Adj` と `Observations` の表を扱います。共変量は数値の列で、因子は水準ごとに 0/1 の列を 1 つずつ与えます。対照群の分散が 0 のときの分散比は NaN です (R の `NA`)。 | R: R 本体 |
| D0718 | 1.12.0 | `tableOneSmd` | `tableOneSmd` は 2 群だけを扱います (3 群以上の層での、群の組ごとの平均は扱いません)。 |  |
| D0719 | 1.12.0 | `balTab` | 標準化した差と分散比は尺度にも共通の値にもよりません。rStats.js は列を 2 のべき乗で誤差なく尺度をそろえ、先頭の値を引いてから計算します。R の `bal.tab` は 1e300 付近の共変量で 0 と NaN、1e-300 付近で誤った値を返し、`tableone` は 0 と Inf を返します。大きな共通の値 (1e15 + 小さな差) ではどちらも桁を失います。rStats.js は尺度を変える前のデータと同じ値を返します。1.13.0 から `balTab` は、尺度に左右される cobalt の規則を 1 つだけ取り入れました: 共変量の単位での SD が sqrt(eps) ≈ 1.5e-8 未満なら、標本全体の SD (除数 n − 1) に置き換えます。そのため 1e-300 付近の共変量では、R と同じくその分母になります。 | R: cobalt, tableone |
| D0720 | 1.12.0 |  | `method` は `"exact"` (既定) か `"approximate"` (= `"breslow"`) です。`"efron"` はありません。 |  |
| D0721 | 1.12.0 | `summary` | 共変量は行列で与えます (式はありません)。`waldtest` の Wald 統計量は丸めません (R の `summary()` は小数 2 桁に丸めます)。 | 回帰; R: stats4 |
| D0722 | 1.12.0 |  | 情報を持たない組 (症例だけ、または対照だけ) しか無いとき、R の exact は反復を使い切り、係数 0 と意味のない分散を返します。rStats.js も同じく反復を使い切り、NaN を返します。大きな組 (例えば 2000 人で症例 1000) の正確な尤度では、部分集合の大きさごとに 2 のべき乗を別に持つので、和が overflow しません。 | R: R 本体 |
| D0723 | 1.13.0 | `glm` | 2 値の処置だけです。手法は `glm` (`"ps"` は別名で、`"glm"` と報告します)、`cbps` (ちょうど識別される形。logit と probit)、`ipt` (logit)、`ebal` です。energy・optweight・gbm・bart はありません (ソルバーや乱数に左右され、R と同じ値にならないため)。`s.weights`・`moments`・`int` もありません。 | R: R 本体 |
| D0724 | 1.13.0 |  | 共変量は数値または文字列の列で与えます (文字列は因子で、水準はコードポイント順)。式はありません。欠測値はエラーです (R は手法によって除く、補完する、警告するのいずれかです)。 |  |
| D0725 | 1.13.0 | `glm` | cbps・ipt・ebal は釣り合いの条件を Newton 法で機械精度まで解きます。R の最適化は許容誤差で止まる (ipt の重みの和が 80 ではなく 80.000000014 だった) ので、重みは R と最大の重みの 1e-8 程度で一致します。傾向スコアは R と同じく [2.2e-16, 1 − 2.2e-16] に収めます (glm も同じです。rStats.js の `glm` 自体はそこで正確な値を返します)。 | R: R 本体 |
| D0726 | 1.13.0 |  | 当てはめの前に各共変量を誤差なく尺度をそろえ (2 のべき乗で割り、先頭の値を引きます)、定数の列や別の列で表せる列は、R の当てはめと同じく除きます。R の cbps・ipt・ebal は 1e-150 や 1e-300 付近の共変量で崩れ (重みが最大の重みの 0.78 まで外れます)、R の cbps は大きな共通の値 (1e15 + 小さな差) でも崩れます。rStats.js は尺度を変える前のデータの重みを返します (`experiments/iptw113-edge.R`)。 | R: R 本体 |
| D0727 | 1.13.0 |  | 釣り合いの条件に解が無いとき (分離に近いデータ、片方の群にしかない因子の水準) は、R も rStats.js も警告を出し、釣り合わない重みを返します。そのときの重みは異なります。警告は R の最初の文です。R の「Some extreme weights were generated」は出しません。 | R: R 本体 |
| D0728 | 1.13.0 | `trimWeights` | `trimWeights` は weightit の結果かベクトルを受け取ります。1 以上の `at` は整数でなければなりません。`weightSummary` は R と同じく 1e-10 未満の重みを 0 と数えます。 |  |
| D0729 | 1.13.0 |  | cobalt と同じく、SD が sqrt(eps) ≈ 1.5e-8 未満 (共変量の単位での絶対値) なら標本全体の SD に置き換えます。分離したデータでは、そのため R と同じ `prop.score` の行になります。 | R: cobalt |
| D0730 | 1.13.0 |  | 行は R と同じです: 手法に傾向スコアがあるときは最初に `prop.score`、文字列の共変量は水準ごとに 1 行 (水準が 2 つなら 2 番目の水準の 1 行) です。R の順にするには `levels` で R の因子の水準を与えます。ATO の分母は重複重みで重み付けた標本全体の SD です。`Observations` の行は `Unadjusted` と `Adjusted` (Kish の有効サンプルサイズ) です。 | R: R 本体 |
| D0731 | 1.13.0 |  | R の `bal.tab` は 1e-200 付近の重みで止まります (`All weights are zero`)。rStats.js は尺度を変える前の重みと同じ値を返します。 | R: R 本体 |
| D0733 | 1.13.0 |  | 標準誤差・t 値・p 値は、列 (と gaussian の応答) を 2 のべき乗で割った当てはめから求めます。1e±300 付近の共変量では R の標準誤差は NA になり (分散が 1e∓600 付近で表せない)、1e300 付近の応答では R は係数を求められません。rStats.js は尺度を変える前の値を返します (そのとき分散行列と分散パラメータは、その値のとおり ±Infinity や 0 になることがあります)。 | R: R 本体 |
| D0734 | 1.13.0 |  | 層の無い右側打ち切りのデータだけです。共変量は行列で、`newdata` はその行として与えます。標準誤差には当てはめの係数の分散を使います (R と同じく、当てはめが頑健な分散を使うときはそれを使います)。R の表の制限平均は返しません。 | R: R 本体 |
| D0737 | 1.13.0 |  | 1.13.0 から、逆確率重みは整数でなくてかまいません。R と同じく、そのとき既定は頑健な (無限小ジャックナイフの) 分散です。整数でない重みと `stype: 2` と頑健な分散の組み合わせには対応していません (エラーです)。 |  |
| D0738 | 1.13.0 |  | Greenwood の分散は (d / n) / (n − d) の順で足します。1e-200 付近の重みでは R の分散は NA になります (n (n − d) がアンダーフローするため)。rStats.js はその重みでの分散を返します。 | R: R 本体 |
| D0752 | 1.16.0 | `lm` | 2 つの当てはめと、それに使ったデータフレームを受け取ります (`mediate(modelM, modelY, data, options)`)。`lm`、または 2 項 (logit・probit) かガウスの `glm` の式による当てはめで、同じ行・重みとオフセットなしに限ります。処置・媒介変数・`covariates` は数値の変数です (R は factor の処置も警告つきで受けます)。処置は結果モデルに含まれている必要があります (R: "undefined columns selected")。 |  |
| D0753 | 1.16.0 | `setSeed` | 同じ `setSeed` なら、抽出値・推定値・区間・p 値は R と同じです。例外は丸めだけによる 2 つです。線形の結果モデルの効果は (行の差) × 係数の平均で求めるので、2 つの条件が一致する抽出はちょうど 0 になります。R は予測値の差なので 1e-17 程度の正負の残りが出て、それを p 値で数えます (rStats.js の p 値はそのような抽出 1 つにつき 2 / sims だけ違いえます)。また、理論上ちょうど 0.5 になる 2 値の媒介変数の確率 (logit・probit の切片が 0 のとき。小さな 2 値のデータのブートストラップでよく起きる) は、R と rStats.js で 0.5 ± 1e-16 の別の側に出ることがあり、`rbinom` はその両側で違う値を引きます。 | R: R 本体 |
| D0754 | 1.16.0 | `predict` | `sims` は 2 以上です (R の `sims = 1` はブートストラップなしでエラー、ありでもモデルによってエラー)。ブートストラップでの `robustSE` は R と同じ警告つきで無視します。ブートストラップの当てはめ直しで推定できない係数は、R の `predict` と同じく 0 として予測し、R と同じ警告を出します。 | R: R 本体 |
| D0756 | 1.16.0 |  | 抽出値はそれぞれの効果の `sims` として返します。`summary` の表示・図・`medsens` はありません。 |  |
| D0757 | 1.16.0 |  | 返すのは傾きの表 (`confint = TRUE` のとき) と Johnson-Neyman の境界と印だけで、条件付き切片・図・偽発見率の制御はありません。調整変数は数値です。 |  |
| D0758 | 1.16.0 |  | 3 次元以上では固有ベクトルを Jacobi 法で求め、その符号は LAPACK (dsyevr の MRRR の経路。符号は途中の量で決まる) と違うので、抽出は R と同じ分布ですが同じ値にはなりません。1 次元と 2 次元 (2 × 2 は LAPACK の閉じた形を移植) では R と同じ値です。`empirical` はありません。結果は常に抽出ごとに 1 行です (R は `n = 1` でベクトルを返す)。 | R: R 本体 |
| D0759 | 1.16.0 | `moderatedMediation` | そのため、線形のモデルでの `moderatedMediation` (全係数の Monte Carlo) は ReactiveStat の R と統計的に一致します。2 値の媒介変数か結果のとき (`mediate` を 2 回) は R と同じ値です。 | R: R 本体 |
| D1173 | 1.35.1 | weightit と balTab での共変量の欠測値 | (1.35.1, 文書化済み): rStats.js ではエラーです。WeightIt 2.1.0 と cobalt はこれを受け付けます ("Missing values are present in the covariates": 各方法の欠測の扱い、および bal.tab の欠測値の行)。 | R: WeightIt, cobalt |
| D1177 | 1.35.1 | treat が 1 つの値のベクトルの trimWeights | (`trimWeights`, 1.35.1): rStats.js は treat をその長さを超えて使いません。WeightIt の trim は停止します ("The treatment must have at least two unique values.")。 | R: WeightIt |
| D1178 | 1.35.1 | シミュレーションが 2 未満の mediate | (`mediate`, 1.35.1): rStats.js ではエラーです。mediation のブートストラップは sims = 0 で点推定値と NA の区間を返します。 | R: mediation |
| D1179 | 1.35.1 | 定数の説明変数、または ciWidth や jnAlpha が (0, 1) の外での simSlopes と johnsonNeyman | (1.35.1, 文書化済み): rStats.js ではエラーです (説明変数と交互作用の係数が別名になる)。interactions は NA、または −Inf や NaN の区間を返します。 | R: interactions |
| D1611 | 1.49.2 | `method: "monteCarlo"` の `moderatedMediation` | : 線形モデル用で、線形でないモデルと式の形に合わない項はエラーです (以前は黙って落としました)。 |  |
| D1612 | 1.49.2 | 重みつきの当てはめの `simSlopes` | (`simSlopes`、`johnsonNeyman`, 1.49.2): 調整変数の SD は平均 1 に直した重みで計算します。interactions は (jtools の `wtd.sd` を通して) 与えた重みの和 − 1 で割ります。予測変数と交互作用する共変量は重みつき平均に固定し、interactions の値とは 4 桁目で違います (4.308514 と 4.308350。理由は分かっていない)。 | R: interactions; 報告: R124 |
| D1707 | 1.50.0 | `lmWeightit`・`glmWeightit`・`coxphWeightit` が受け取る重みと対象 | (`lmWeightit`): `vcov: "asympt"` が既定で、使えないとき (切り詰めた重みや変更した重み、logit 以外のリンク、重みの推定が収束しないか群を分離するとき) はエラーです。WeightIt の既定はそこで知らせずに HC0 に変わり、分離した場合も値を返します。アウトカムのモデルに欠損がある対象は、そのモデルから除き、重みの推定に加わった分は残します。WeightIt は止まります。モデルは行列で与え (式・`cluster`・オフセット・ブートストラップはありません)、分布族は gaussian・binomial・quasipoisson です。`coxphWeightit` の同時死亡の扱いは WeightIt と同じく Breslow が既定で、WeightIt にない Efron も選べます。 | R: WeightIt |

<a id="design-choice-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0682 |  | LDA の判別方向 | 特異ベクトルの符号は一意に決まりません。rStats.js は、各方向で絶対値が最大の係数を正にする規則 (同点では先の係数) で符号を決定します。R は同じ方向を反対の符号で返すことがあります。予測クラスと事後確率は変わりません。 |  |
| D0683 |  | 正準相関係数の符号 | 正準相関の各組は、x と y の係数列を同時に反転しても同じです。rStats.js は x の係数列で絶対値が最大の係数を正にし (同点では先の係数)、対応する y の符号は相関が正になるようにします。R は両方の係数列を反転した組を返すことがあります。正準相関自体は変わりません。 |  |
| D0684 |  | 距離の極端な尺度 | `dist` は、直接のべき乗和がオーバーフローまたはアンダーフローするとき、尺度化した計算を使います。R の直接計算は入力を 1e200 倍すると `Inf`、1e-200 倍すると 0 になりえますが、rStats.js は表現可能な距離の尺度同変性を保ちます。 | R: R 本体 |
| D0685 |  | Minkowski 距離の丸め | p が 1・2 以外のとき、JavaScript と R のプラットフォームの数学ライブラリで `pow` の丸めが異なるため、最後の 1 ビットが違うことがあります。 | R: R 本体 |
| D0686 |  | 極端な尺度の k-means | 平方距離がオーバーフローまたはアンダーフローするとき、rStats.js は観測値と初期中心を計算用に正規化し、中心と平方和を元の尺度に戻します。通常の尺度の経路と初期中心の抽選は変わりません。 |  |
| D0687 |  | 有限値の極端な Canberra 項 | 有限の反対符号の値で直接の分子または分母がオーバーフローするとき、rStats.js は数学的に同じ比を尺度化して計算します。通常の計算経路は変わりません。 |  |
| D0688 |  | 階層的クラスタ分析の入力 | 正方行列をそのまま `hclust` に渡すと、`asDist` を使うよう案内する明確なエラーになります。R は後段で内部の欠測値エラーになります。 |  |
| D0689 |  | 極端な尺度の Ward.D2 | rStats.js は二乗距離の更新を尺度化し、1e200 倍でも尺度同変な木を返します。R 4.6.2 はこの入力で失敗することがあります。 |  |
| D0690 |  | 古典的 MDS の符号 | 各座標列で絶対値最大の成分を正にします (同点では先の成分)。R の符号は LAPACK に依存し、反転することがあります。 | R: R 本体 |
| D0691 |  | Cailliez 定数の丸め | 理論上の加算定数が 0 のとき、計算結果は丸め誤差による小さな正の値になることがあります。大きさは固有値計算とプラットフォームに依存します。 |  |
| D0692 |  | 極端な尺度の古典的 MDS | `cmdscale` は Gram 行列を作る前に距離を正規化し、座標・固有値・要求された行列・Cailliez 定数を元の尺度に戻します。Cailliez の固有値問題も正規化した距離で計算します。通常の尺度の計算は変わりません。 |  |
| D0693 |  | 返す要素 | `cmdscale` は常にすべての固有値と 2 つの適合度を返します。R の `eig`・`list.` オプションは不要です。警告は `warnings` に返します。 | R: R 本体 |
| D0699 | 1.11.0 | `caCoord` | 補助行・補助列のインデックスは 1 始まりです。`caCoord` は行・列の布置図の尺度を選ぶ補助関数で、R の描画メソッドそのものではありません。 | R: R 本体 |
| D0700 | 1.11.0 |  | 特異ベクトルの符号は決定的な規則でそろえます。同じ解でも、R が軸の符号を逆にして返す場合があります。 |  |
| D0701 | 1.11.0 |  | 1 行、1 列、独立な表は、特異値 0 のゼロ慣性結果として返します。これらのケースでも要約表を取得できます。 |  |
| D0702 | 1.11.0 |  | 実装している方式は adjusted、indicator、Burt です。JCA は明示的に未対応です。 |  |
| D0703 | 1.11.0 |  | 入力はカテゴリ列からなるデータフレームで、計算済みの分割表ではありません。欠測値または文字列以外を含む行は除外し、件数を `omitted` に返します。 |  |
| D0704 | 1.11.0 |  | 補助変数とカテゴリ部分集合のインデックスは 1 始まりです。特異軸の符号は決定的にそろえるため、R と向きが異なることがあります。 | R: R 本体 |
| D0705 | 1.11.0 | `cmdscale` | どちらもパッケージの `DistResult` を受け取り、既定の初期配置は古典的多次元尺度法 (`cmdscale`) です。 |  |
| D0706 | 1.11.0 | `dist` | 非類似度が同点の対は、非類似度の昇順に並べた後、R の `dist` の圧縮ベクトルに対応する下三角の列優先順を保ちます。各対を個別の観測として isotonic 回帰に渡し、同点の非類似度をまとめません。 | R: R 本体 |
| D0707 | 1.11.0 |  | Sammon の trace は初期値、定期的な更新値、最終停止理由を記録します。極端な非類似度尺度は内部で正規化し、返却座標を元の尺度に戻します。 |  |
| D0708 | 1.11.0 | `isoMDS` | `isoMDS` は Minkowski 距離の指数 `p` と stress trace を公開します。BFGS は元の座標で単位行列から始め、初期座標も逆ヘッセ行列も尺度で正規化しません。そのため最適化の経路は R と同じく初期配置の尺度に依存し、尺度同変性は保証しません。最適化は R の公開出力から推定したもので、MASS のソースコードを移植したものではありません。 | R: MASS |
| D0710 | 1.11.0 |  | 座標軸の符号は決定的な規則でそろえます。SVD/MDS では符号だけの違いは別の配置を意味しません。 |  |
| D0896 | 1.29.0 | princomp の負荷量 | は、各列の絶対値最大の要素が正になる向きにそろえます (`cmdscale` と同じ)。R の符号は LAPACK のものなので、負荷量と得点は列の符号だけ R と違うことがあります。 | R: R 本体 |
| D1205 | 1.35.1 | cancor の係数と lda のスケーリング | (`cancor`、`lda`; 1.35.1): cancor の係数行列は正準対の列だけを持ちます (R は基底の残りを付け加えます)。lda のスケーリングの各列は絶対値が最大の要素が正です (R の符号は SVD のものです)。 | R: R 本体 |
| D1208 | 1.35.1 | オフセット 1e8 で群内で定数の応答の manova | (`manova`, 1.35.1): R の残差のランクの判定は丸めの範囲にあり (1e8 では 35 回の判定のうち 3 回が異なる)、続行したときの統計量は無意味です (Pillai が 1 を超える 1.0000000019、F が −2.7e9、NA の p 値)。rStats.js は停止する ("residuals have rank 1 < 2"、R 自身のメッセージ) か、ランクを保って有限の統計量を返します。 | R: R 本体; R の誤り: 誤りではない |
| D1214 | 1.35.1 | 欠測値のある mjca | (`mjca`, 1.35.1): rStats.js は欠測値のある行を除外します (`omitted` に列挙)。ca パッケージはそれらを残し、欠測のセルはその変数の 0 の指示行になります。 | R: ca |
| D1216 | 1.35.1 | mjca の数値的に 0 の次元 | (`mjca`, 1.35.1): rStats.js は特異値が最大のものの 1e-12 を超える次元を残します。ca パッケージは J − Q 個を残し、数値的に 0 のもの (2.2e-16、5e-9) も任意の座標のまま含みます。 | R: ca |
| D1402 | 1.38.0 | 事後確率が同点のときの e1071 の predict | (`naiveBayesPredict`、1.38.0): 2 つのクラスの事後確率が等しい (0.375 と 0.375) とき、e1071 は対数の事後確率の丸めで一方を選びます。rStats.js は先のクラスを選びます。 | R: e1071 |
| D1617 | 1.49.2 | `lda` の既定の許容値 | : `tol` がなければ、定数の変数の判定は各変数の尺度に対する相対値です。MASS は 1e-4 の絶対値と比べるので、尺度の小さいデータはエラーになります。 | R: MASS |
| D1635 | 1.49.2 | `style: "maximum"` の `classIntervals` での間隔の同点 | : データの小数で等しい間隔は同点とするので、データの単位で階級は変わりません。classInt は計算した間隔をそのまま比べ、丸めで違う値になります。同点のとき指定より多い階級になりうるのは classInt と同じです。 | R: classInt |
| D1666 | 1.49.2 | naiveBayes の predict で 0 にアンダーフローする密度 | (`naiveBayesPredict`、1.49.2): `threshold` や `eps` を与えない限り、密度がアンダーフローする所では対数の密度を使います。e1071 は 0.001 に置き換えますが、これが近いクラスの密度より大きいことがあり、ありえないクラスが選ばれ、答えが単位で変わります。宣言しただけで行のないクラスの事後確率は 0 です。1 行だけのクラスは e1071 と同じ NaN で、警告を出します。 | R: e1071; R の誤り: 誤りではない; 報告: R112 |
| D1667 | 1.49.2 | `ckmeans` の重み 0 と同点 | : k の範囲を渡したとき、重み 0 の値は影響しません。Ckmeans.1d.dp は k を選ぶときに数えます (その値を除くと 1 になるデータで 5 クラスタ)。平方和の等しい分割の中では、rStats.js はどの単位でも最後のクラスタが最も短いものを取ります。Ckmeans.1d.dp は和の丸めで決まり、整数と 1/10 の値で違う分割になることがあります。 | R: Ckmeans.1d.dp; R の誤り: 誤りではない; 報告: R113 |
| D1669 | 1.49.2 | 対称でない正方行列 | (`isoMDS`、1.49.2): 2 つの三角の違いが丸めだけのとき (下三角を使う) を除き、エラーです。MASS は受け付けます。 | R: MASS |

<a id="design-choice-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0694 | 1.11.0 |  | ラグは整数の観測単位です。R の `ts` クラス、暦時間のラグ単位、`frequency` メタデータは表現しません。 |  |
| D0695 | 1.11.0 | `ccf` | `ccf` は同じ長さの数値配列を受け取り、長さの異なる `ts` の期間を自動整列しません。 |  |
| D0696 | 1.11.0 |  | `naAction` は `"fail"` とペア単位の `"pass"` のみです。R の欠測値処理の全選択肢は公開していません。 | R: R 本体 |
| D0697 | 1.11.0 |  | PACF は通常の double 精度による Durbin–Levinson 再帰を使います。`acf_long_partial_exact` fixture では 5,000 点のランダムウォーク系列を独立した 200 ビット参照値と照合し、rStats.js の最大絶対誤差は `1.9e-13`、R 4.6.2 は `5.0e-12` です。 |  |
| D0698 | 1.11.0 |  | 極端な尺度や大きな共通オフセットでは、相関計算を正規化してから行います。共分散は IEEE-754 の表現範囲に従うため、数学的に表現範囲外の値は 0 または無限大になります。 |  |
| D0808 | 1.20.0 | `ets` | `ets`・`hw`・`holtWinters`・`thetaf` と検定は系列の尺度によりません。`arima`・`forecastArima`・`autoArima`・`ar` はふつうの尺度で R と同じ当てはめを返し (R の最適化の許容まで。R の BFGS と reltol 1e-8 は最大の手前で止まることがある。D1034・D1035)、1e±60 を超えても正確です。1e-300 から 2^1000 まで、予測は同変、統計量は不変です。R の ets・hw・HoltWinters は系列を 1e-150 倍すると 2〜40% 動き、R の当てはめと検定の多くは 1e±150 を超えると失敗します。 | R: R 本体 |
| D0810 | 1.20.0 |  | 共通の値によらない統計量 (単位根と定常性の検定、Box.test、acf、tslm の季節の係数) は、系列に 1e15 を足しても正確です。R はそこで桁を失います (acf は + 1e8 で約 1e-9)。 | R: R 本体 |
| D0811 | 1.20.0 | `acf` | 無限大の値は、すべての時系列の関数でエラーです (R はさまざまなメッセージで失敗するか NaN を返します)。ただし`acf`・`pacf`・`ccf` と算術のフィルタ (`tsFilter`・`diffinv`・`ma`) は R と同じに振る舞います。 |  |
| D0812 | 1.20.0 | `arima` | 欠測値は R が受け付けるところで受け付けます: `arima` とその仲間、`ets`・`ses`・`holt`・`hw` (フィルタで飛ばします。対数尤度の n は R と同じく長さ、1.48.0 から乗法誤差では欠測の時点の log\|mu\| も R と同じく数えます: D1557)、`boxTest` (両方観測された対)、`kpssTest`、`mstl`・`stlf` (`naInterp` を通して)、`naive`・`snaive`・`rwf` (同じ季節で最後に観測された値)、`boxCoxLambda`、`ndiffs`・`nsdiffs`、`naInterp`、`tsclean`、`tslm`、1.47.0 から `decompose` (端)・`thetaf` (季節の周期なし)・`ppTest` (末尾に 1 つ; D1443)。そのほかでは R と同じくエラーです。 | R: R 本体 |
| D0814 | 1.20.0 | `ets` | 定数の系列: `ets` はその定数を予測します (指定の模型を出発点のパラメタで)。頑健化した `stl` と `tsoutliers` は完全な当てはめを扱えます (R の結果はそこでは丸め誤差によります)。forecast 9.1.0 (1.48.0) は欠測のあるそうした系列で ses を rStats.js と同じく当てはめます。Box-Cox 変換の後に定数になる系列(lambda 2 か 0.5 で 1e-305 付近の値) もこの種類です (experiments/fuzz1351-timeseries-expsmooth.json)。 | R: forecast |
| D0922 | 1.32.0 | fft | 混合基数と Bluestein のチャープ変換で任意の長さを扱い、角度は正確に約分します。相対誤差は約 1e-15 にとどまり、R の誤差は大きな素因数をもつ長さで約 3e-13 まで増えます (時間はその因数の 2 乗で増える)。両者は相対 1e-12 で一致します。R のインパルスの変換はちょうど 1、ここでは 1e-15 以内です。2 次元以上の配列 (R の行列の fft) は含めず、`mvfft` が列ごとに変換します。 | R: R 本体 |
| D0925 | 1.32.0 | 欠測のある kernapply | R は fft で畳み込むので、1 つの欠測ですべての値が NA になります。rStats.js は直接に和をとり、窓に欠測を含む値だけが NaN です。 |  |
| D0926 | 1.32.0 | bandwidthKernel | は平方根の中の和が負のとき (一部の Dirichlet の核) R と同じく NaN ですが、R の警告 "NaNs produced" は出しません。 | R: R 本体 |
| D0927 | 1.32.0 | specPgram | 変換の前に各系列を 2 の冪で尺度合わせするので、途中の値はあふれません (R は 1e160 あたりのデータから Inf。そこではスペクトル自体も倍精度の範囲を超えるので、得は小さい)。値が 1 つの系列は明確な誤りです (R: "subscript out of bounds")。欠測の扱いはオプション `naAction` です(R の na.action の関数)。自由度には R と同じくゼロ詰めの因子 N0 / N が入ります。 | R: R 本体 |
| D0928 | 1.32.0 | cpgram と tsdiag | は R の図が描く数値を返します (累積ピリオドグラムとその帯。標準化残差、帯つきの自己相関、fitdf 0 の Ljung-Boxの p 値)。描画はしません。cpgram は 4 個以上の値が要ります (それ未満で R は "subscript out of bounds" で失敗)。 | R: R 本体 |
| D0930 | 1.32.0 | structTS | R の目的関数・始点・最適化 (L-BFGS-B) をそのまま使い、分散は相対約 1e-6 で一致します (最大 2e-5: Nile の "level" で 1.6e-5) (R は相対 1e7 eps で止まる)。ただし収束の符号は違うことがあります (log10(UKgas) の "trend": ここでは 52、R は 0、分散は同じ)。R と違い、`init` と `fixed` は分散ごとに 1 つの値が要り、始点は正、一定の系列は明確な誤りです (R: "L-BFGS-B needs finite values of 'fn'")。複数の系列 (mts) は含めません。 | R: R 本体 |
| D0931 | 1.32.0 | Kalman の関数と makeArima | R はほとんど何も確かめず、ヘルプもそう断っています (大きさの違いは繰り返されるか異常終了、nit >= 1 の意味は文書にない、makeARIMAは非定常な AR 部分に負や無限の Pn を与え、知らない SSinit を無視する)。rStats.js: nit は -1 か 0、T・Z・V・a・P・Pn の形を確かめ、makeArima は非定常な AR 部分と知らない ssInit を誤りにします (2 つの SSinit はここでは同じ Pn)。 | R の誤り: 誤りではない; 報告: R056 |
| D0932 | 1.32.0 | arimaSim | R の乱数の流れをそのまま使います (助走の分を先に、次にイノベーション。`setSeed` の後の値は R の `set.seed` の後と同じ)。R と違い、n より短い `innov` (R は NA で埋める)、知らないモデルの項目 (R は `list(phi = 0.5)` で白色雑音を模擬)、整数でない n (R は切り捨て) は誤りです。 | R: R 本体 |
| D0957 | 1.34.0 | 最初の観測に欠測がある `ets` | は警告しません。forecast の ets は、初期状態に使う最初の 10 個の観測に欠測があると "1 missing value deleted" と警告します。rStats.js は初期状態のために欠測を補間する (D0812) ので、R の条件が起きません。forecast 9.1.0 (1.48.0) はそこで警告しません。9.0.2 が当てはめた所では当てはめは同じです(experiments/w148/a1/03-ets-na-91.txt)。照合では欠測の位置でこれらの例を見分けます。 | R: forecast |
| D0970 | 1.34.0 | 季節が "N" の 3 文字でない `etsModel` の `stlm` | ("MAdN" など) はエラーです。R は非季節でなければならないと警告し、3 文字目を置き換えて当てはめます ("MAdN" は ETS(M,A,N))。 | R: forecast |
| D0980 | 1.34.0 | 厳密に当てはまる系列の `holtWinters` | (定数、または `gamma: false` で直線): SSE はどの平滑化定数でも 0 です。R の L-BFGS-B は失敗して初期値 0.3 のまま警告 "optimization difficulties: ERROR: ABNORMAL_TERMINATION_IN_LNSRCH" を出し、rStats.js は警告なしで最小点の 1 つを返します。 | R: R 本体 |
| D0996 | 1.34.0 | 1 種類の値だけの系列の `runsTest` | はエラーです (検定には 2 種類の値が要ります)。R の runs.test は使われない第 2 水準のある factor で NaN を返します。 | R: tseries |
| D1231 | 1.35.1 | acf の ci | (`acf`、`ccf`; 1.35.1): rStats.js の ci は帯 clim の被覆率で、(0, 1) になければなりません。R の ci は plot.acf の引数で、プロットなしの acf はこれを無視します。 | R: R 本体 |
| D1232 | 1.35.1 | demean が false で type が "partial" の acf | (`acf`, 1.35.1): rStats.js は 0 まわりの共分散の偏自己相関を返します。R の acf は partial の type を demean なしで pacf に渡します (`acf(u, type = "partial", demean = FALSE)` は `pacf(u)` です)。 | R: R 本体 |
| D1236 | 1.35.1 | 季節次数があり周期が 1 未満の arima | (`arima`, 1.35.1): rStats.js ではエラーです。R は季節ラグ 0 を当てはめ (季節 AR は AR を繰り返す)、周期 0.5 を切り捨て、季節 AR 部分があって周期が負のときはクラッシュします。 |  |
| D1244 | 1.35.1 | 最初の値がほかの 20 倍の系列での ets の MAM | (`ets`, 1.35.1): R の当てはめは、系列の範囲から大きく外れて負になる値を予測します。rStats.js は減衰のあるモデルを当てはめ、予測は系列と同じ大きさです。1.49.3 までの rStats.js は許容できる当てはめを見つけませんでした ("no model able to be fitted")。 | R: R 本体 |
| D1246 | 1.35.1 | autoArima の最大次数と範囲外の D | (`autoArima`, 1.35.1): 小数の最大次数は rStats.js では上限ですが、R の段階的探索は最大より小さい間は次数を上げるので、それを超える次数に達します (max.p が 0.5 で AR(1))。負の最大次数は 0 です (R のどの試行でもそうですが、max.p と max.q が −1 で allowmean が false のとき、R はモデルを見つけません)。負の D はエラーですが、R は季節でないモデルでは無視し、季節のモデルでは季節差分と平均なしで当てはめるか、失敗します。 | R: R 本体 |
| D1247 | 1.35.1 | Box-Cox の lambda、biasadj、欠測値がある stlm | (`stlm`, 1.35.1): R のバイアス調整は欠測のある残差の分散 (NA) をとるので、すべての当てはめ値が NA になります。rStats.js は観測された残差の分散をとります。forecast 9.1.0 は観測された残差の分散をとり、rStats.js と同じです (1.48.0: experiments/fuzz1351-timeseries-fcstl.json)。 | R: forecast |
| D1249 | 1.35.1 | 観測が 1 つ、または定数の応答での cvLm | (`cvLm`, 1.35.1): 観測が 1 つのとき、自由度調整済み R² は rStats.js では NaN (残差の自由度がない)、R では 0 です。R の QR が厳密に当てはめない定数の応答 (1e8 に定数を加えたもの、2^-k の倍数、1e-300 付近の値) では、rStats.js の残差は 0 (CV 0、基準 −Inf、自由度調整済み R² は NaN で summary.lm の警告つき。厳密な定数での R と同じ) ですが、R の残差は丸めの雑音 (有限の基準) か、1e300 付近ではオーバーフローします。 | R: R 本体; R の誤り: 誤りではない |
| D1250 | 1.35.1 | 1 未満の周波数と逆転した限界 | (`snaive`、`accuracy`、`boxCoxLambda`; 1.35.1): rStats.js ではエラーです。R の snaive はベクトルの周波数を 1 とし (naive の予測)、1 未満ではラグが整数でないと警告して NA を返します。その accuracy は季節ラグ 0.5 を 0 に丸めます (ラグ 1 の尺度では 0.586 のところ、MASE は 0.0196)。lower が upper より大きい BoxCox.lambda は、upper に近い値を返す (Guerrero で "NA/NaN replaced by maximum positive value") か、停止します ("wrong sign in 'by' argument")。 | R: R 本体 |
| D1253 | 1.35.1 | 欠測値のあるベクトルの Fourier 変換 | (`fft`、`mvfft`; 1.35.1): rStats.js ではすべてが NaN です (どの値もすべての入力に依存するため)。R の fft と mvfft は一部の値を有限のままにします (または一部だけ NA)。 | R: R 本体 |
| D1254 | 1.35.1 | 推定には少なすぎる値 | (`structTS`、`specPgram`、単位根検定、`ndiffs`、`nsdiffs`; 1.35.1): rStats.js ではエラーです (structTS と spec.pgram では観測値が 2 つ未満、検定の回帰では少なすぎる場合)。R は NaN、開始値、不足決定の当てはめの値、または 0 (ndiffs、nsdiffs) を返します。 | R: R 本体 |
| D1256 | 1.35.1 | 欠測値のある ar | (`ar`, 1.35.1): rStats.js ではエラーです。R の na.pass を使った Yule-Walker の当てはめは、両方が観測された対の自己共分散を使います。 |  |
| D1257 | 1.35.1 | 定数または厳密に当てはまる系列の単位根検定 | (`kpssTest`、`poTest`、検定の長期分散; 1.35.1): 定数の系列の KPSS 検定は NaN (水準のまわりの分散がない) で、厳密に当てはまる列の poTest はエラーで、丸めを除いて 0 の長期分散は rStats.js では 0 です。R の値は丸めの残りから出ており (1e8 の 3 つの値で 0.833、統計量が −1.02e8)、summary.lm の警告 "essentially perfect fit" が出る場合も出ない場合もあります。 h = 2 の 2 つの差の dm.test の長期分散は forecast 9.1.0 (1.48.0) と一致します (観測された差を使います)。 | R: forecast |
| D1258 | 1.35.1 | 検定が失敗する場合の ndiffs と nsdiffs | : rStats.js は検定には短すぎる系列で黙って差分を止めます。forecast は検定自身のエラーとともに警告します ("The chosen unit root test encountered an error ... From embed(): wrong embedding dimension")。 | R: forecast |
| D1259 | 1.35.1 | dmTest のパラメータ | (`dmTest`, 1.35.1): rStats.js は t の自由度を報告します。forecast 9.0.2 のパラメータは c(h, power) です。 | R: forecast |
| D1441 | 1.35.1 | 欠測のあるデータの fft | (`fft`、1.43.0): R の `fft` は一部の周波数 (48 のうち 2 つ、-7.524) で有限の値を、他で NA を返します。離散フーリエ変換のどの係数もすべての値によるので、rStats.js はすべて NaN を返します。experiments/fuzz1351-na-ts.R (1.43.0)。 有限なのは、欠測値に掛かる係数が 0 になる実部か虚部の一方だけです。そこでも `is.na()` は TRUE なので、R もすべての係数を欠測としています。 | R: R 本体; R の誤り: 誤りではない |
| D1563 | 1.48.0 | 検定が失敗したときの nsdiffs の警告 | (`nsdiffs`; 1.48.0): forecast と同じく、検定が失敗すると差分をそこで止め、警告 "The chosen seasonal unit root test encountered an error when testing for the first difference. From ...(): ... 0 seasonal differences will be used. Consider using a different unit root test." (調べていた差分と、残す差分の数) を出します。OCSB 検定には短すぎる系列 (m + 5 個以下) では、forecast の中の行は長さによって変わる R の内部のエラーを示します (m + 5 個で "<-(): invalid time series parameters specified (1)"、m = 4 の 8 個で "if(): missing value where TRUE/FALSE needed"、forecast 9.1.0 の 5 個で "ts(): 'ts' object must have one or more observations")。rStats.js の行は何が足りないかを示します("ocsbTest(): 9 values are too few for the test with up to 3 lags (more than m + 5 = 9 are needed)")。内側の欠測("na.omit.ts(): time series contains internal NAs") と、2 周期に満たない季節の強さの検定 ("stl(): series is not periodic or has less than two periods") では R と同じ警告です。experiments/w148/a0/01-nsdiffs-ocsb-fail.R (forecast 9.0.2 と 9.1.0)。 | R: forecast |
| D1614 | 1.49.2 | 整数でない頻度やラグ | (`snaive`、`rwf`、`stl`、`mstl`、`decompose`、`hw`, 1.49.2): エラーです。R の `snaive` は "'k' is not an integer" と警告して値か NA を返します。 | R: R 本体 |
| D1630 | 1.49.2 | 予測の先の数 | (`predictArima`・`predictAr`・`predictHoltWinters`・`kalmanForecast`、1.49.2): 整数でない数はエラーです (1 以上、`predictAr` と `kalmanForecast` は 0 以上)。R の `arima`・`ar`・`HoltWinters` の `predict` は 0 と負の数では停止し、1.5 は 1 とします。forecast パッケージの関数、`tsCV`、模擬の回数は R と同じく端数を切り捨てます。 | R: forecast |
| D1663 | 1.49.2 | 共線の説明変数と、欠測値のある "CSS" | (`arima`、1.49.2): 共線の説明変数 ("CSS" では、それが使う階差の中で) は、名前を挙げてエラーにします。R は NaN か意味のない標準誤差を返します。method "CSS" の季節の AR では、1 季節離れた値の対をすべて使います。R は間の値が欠測だとその対を除きます (sar1 は 1.16837 のところ 1.17614)。 | R: R 本体 |
| D1664 | 1.49.2 | 0 以下の値のある季節の系列の `thetaf` | : 季節調整を加法にし、警告します。forecast は乗法の係数で割るので、予測がどんな大きさにもなりえ、下限が上限を超えることもあります。 | R: forecast |
| D1704 | 1.49.3 | CSS の推定値が定常でないときの `arima` | : 既定の method "CSS-ML" は、定常な領域の内側の点 (と method "ML" の出発点) から最尤法の探索を始め、高いほうの最大値を返します。R はエラー "non-stationary AR part from CSS" で止まるか、CSS の探索が別の所で終わります。以前の rStats.js がこのエラーで止まった乱数の系列 169 件のうち、168 件で尤度が R と同じかより高くなりました。 | R: R 本体 |

<a id="design-choice-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0833 | 1.22.0 | 境界の節点の外に節点を与えた `bs()` | 当てはめ値は R と同じですが、係数は同じ空間の別の基底のものです。 | R: splines |
| D0901 | 1.30.0 | smooth.spline は R の内部の近似を再現します | 正確な積分では 1/3 のところを 0.333 とする罰則 (当てはまりは正確な罰則付きスプラインから 1e-4 ずれる)、lambda = r 256^(3 spar - 1) の比を対角の 3 から nk - 3 で計算すること (ヘルプは全体のトレース)、探索の最後の点の当てはめを返すこと (lambda は最良の spar のものから 5.5e-4 ずれる)。spar・lambda・df が R と同じ意味になるようにするためです。R の出力から見つけ、R の出力だけから導き直しました。 | R: R 本体 |
| D0902 | 1.30.0 | loess の統計量は正確な値です | 演算子そのものの trace.hat・one.delta・two.delta (R の `statistics = "exact"`)。R の既定はone.delta と two.delta を近似します (Cleveland と Grosse 1991): 中央値で -0.06%、小さな span では -14% と -19% まで。そのため s・標準誤差・自由度・anova の F は R の既定からその分ずれます。 | R: R 本体 |
| D0903 | 1.30.0 | 2 から 4 個の予測変数の loess は直接の面を使います | R の既定は 2 次元以上でも k-d 木で補間しますが、それは再現していません(直接の面から y の範囲の 1.4% から 6.2%、トレースで最大 10%)。予測変数が 1 個なら補間面は R と同じです (1e-13)。 | R: R 本体 |
| D0905 | 1.30.0 | symmetric 族の loess の s | は Cleveland の擬似値による近似です。R の規則は見つかっていません (cars で R は 13.47)。当てはめ値・頑健化の反復・統計量 (R と同じくガウスの演算子のもの) は R と同じです。 | R: R 本体 |
| D0909 | 1.30.0 | supsmu | 窓は R と同じく min(2k + 1, n) 点です (1.30.0 より前の rStats.js は偶数の n で 1 点少なく、span 1 で 3e-2 ずれた)。同じ x では観測の当てはめを平均します (データの中ほどと終わりでは R と同じ。始まりと重みつきでは R の規則が見つからず違うことがある)。同じ x があり、span が既定の "cv" のときは、結果が R と違います (cars で最大 8.5 %)。狭い帯 (span 0.05) の交差検証の残差がそこで R と違い、その規則は見つかっていません (R の trace で分かる。中間と広い帯の残差、同じ x のある固定の span、同じ x のない "cv" は R と同じ)。 同じ x が多く、span を固定したとき (faithful の eruptions、quakes の depth、airquality の Temp、span 0.3) は、1.34.1 では当てはめが最大 0.4 % ずれました。R は同じ x を y の順に並べ (外部の読み手の説明、experiments/emmixed135-chatgpt-answer.md の項目 8)、rStats.js は入力の順のままでした。1.35.0 から y の順に並べ、これらは R と一致します。 "cv" で同じ x の隣に 1 つだけの x があるとき、除いた残差は 1 つ前のものです (1.49.2)。当てはめは y の原点によりません。 | R: R 本体 |
| D0910 | 1.30.0 | R の偶然の振る舞いの箇所は誤りに | 長さの違う x と y の ksmooth (R は y の先を読む)、減少する range.x の ksmooth (R はすべてNA)、lambda = 0 または 1e10 を超える smooth.spline。3 個未満の値の smoothEnds はその値を返します (R は内部の誤り)。系列より長い k の smoothEnds: R の窓は偶然です(k ≥ 2n + 1 でエラー、それ以外は不規則な値)。rStats.js は runmed と同じく n 以下で最大の奇数を k に使います (1.34.0 の照合)。 | R: R 本体 |
| D0935 | 1.33.0 | bs・ns | R の結び目 (タイプ 7 の分位点、R と同じ小数の df、境界と一致した結び目は最寄りの結び目との間隔の 1/8 だけ内側へ: R の出力から見つけた規則) と基底です。R と違い、境界の外に内部の結び目がある ns は明確な誤りです (R: "NA/NaN/Inf in foreign function call")。(式の中の bs・ns は小数の df をまだ切り捨てます。) | R: splines |
| D0946 | 1.33.0 | ppr | は、Friedman の SMART の説明から rStats.js の平滑化 (supsmu・smoothSpline) で組んでいます。R の当てはめは SMART のFortran の探索で得られ、R のヘルプがコンパイラにきわめて敏感と書いているとおり、データの順序や同順位で動きます (rock では行を逆順にすると R の gof が 40 % 変わる)。同順位のない滑らかなデータでは、rStats.js の gof は R の数パーセント以内です(supsmu で 1〜3 %、df を与えたスプラインで 0.1 %)。`gcvspline` では、リッジ関数の滑らかさを smooth.spline と同じ GCV で選ぶので、R の ppr の中のスプラインより自由度がずっと大きくなることがあります (試験のデータで 20 と 4)。 | R: splines |
| D0982 | 1.34.0 | x が定数の loess | R の局所当てはめは特異になり NaN と警告を返します。rStats.js は y の平均を返します。スパンに比べて点が少ないとき (既定のスパンで 4 点) の当てはめは R と同じですが、R の loess の警告 (スパンが小さすぎる、擬似逆行列を使った) は出しません。 | R: R 本体 |
| D0997 | 1.34.0 | 節点がすべて等しい `splineDesign` | は RangeError です ("the knots are all equal: there is no interval on which the B-splines are defined")。R は最初の関数が 1、ほかが 0 の行を返します。 | R: splines |
| D1038 | 1.34.1 | 同じ x がある smooth.spline(cv = TRUE) | (cars): 交差検証の基準が spar に対して平らで (R の spar 1.478 で 246.40533、rStats.js の 1.449 で 246.40528、1.2 で 246.39695)、二つの探索は別の点で止まる (lambda 12219 と 7606、当てはめは 2e-5 違う)。R はこの交差検証は疑わしいと警告する。 | R: R 本体 |
| D1039 | 1.34.1 | degree 0 の loess | は警告を返しません。R は近似の統計量で "Chernobyl! trL<k <enp>" (数は近似の enp)、`statistics = "exact"` で "degree must be at least 1 for vertex influence matrix" と警告します。どちらも R 自身の近似 (補間の頂点の影響行列) についての警告で、rStats.js が計算する正確な統計量 (D0902) には当てはまりません。その値は R の正確な統計量と 1e-12 で一致します (1.34.1)。 | R: R 本体 |
| D1218 | 1.35.1 | 値が 1 つの smooth | (`tukeySmooth`, 1.35.1): R は属性 iter なしでそれを返します。rStats.js の結果には iter があります。 | R: R 本体 |
| D1220 | 1.35.1 | 評価が (0, 1) の loess.smooth | (`loessSmooth`, 1.35.1): R は x を 1 つ返し y は返しません。rStats.js はその x での当てはめを返します (seq の切り上げ)。 | R: R 本体; R の誤り: 誤りではない |
| D1221 | 1.35.1 | 局所的な当てはめに対して点が少なすぎる、または頂点の影響行列で次数が 0 の loess | (`loess`、`loessSmooth`; 1.35.1; D1039 と同じ): R は警告し ("span too small. fewer data values than degrees of freedom."、"pseudoinverse used at ..."、"degree must be at least 1 for vertex influence matrix")、その擬似逆行列の値 (しばしば 0 または NA) を返します。rStats.js はそれらの警告なしで、自前の最小二乗の値を返します。 1.49.2 からは、近くの点の異なる値が次数に足りないとき、それらで決まる最も高い次数の多項式です (予測変数が複数なら、定数に最も近い最小二乗の当てはめ)。R の擬似逆行列は 0 に引き寄せます。同順位がちょうど帯域の端にあるときは、その最も近い値を等しく数えます。正の重みの点が 1 つもない所だけ警告つきの NaN です。symmetric のロバスト化の反復は残差の絶対値の中央値が 0 になると止まります (そこでの R の規則は分からない)。direct の曲面は、点を中心にした基底が方向を失うとき、データを中心にします。負・NaN・無限大・すべて 0 の重みと、幅の違う `newdata` の行はエラーです。`lowess` では重み 0 の点は局所の当てはめに加わりません。 | R: R 本体 |
| D1225 | 1.35.1 | 逆スプラインの backSpline | (`backSpline`, 1.35.1): R には polySpline のメソッドがありません ("no applicable method for 'backSpline' ...")。rStats.js はこれを多項式形式の任意の単調スプラインと同じく反転し、元の点を通るスプラインを返します。 |  |
| D1226 | 1.35.1 | x が定数、または内部の結節点が境界の結節点の外にあるスプライン基底 | (`bs`、`ns`、`splineDesign`; 1.35.1; D0997 と同じ): x が定数のとき、R は分位点の結節点を境界に置き、警告を出します ("all interior knots match left boundary knot"、"'df' was too small; have used 4")。rStats.js の bs の基底は行ごとに (1, 0, …, 0) で、ns は停止します。内部の結節点が境界の結節点の外にあると、rStats.js の ns ではエラーですが、R は基底を返します (または "NA/NaN/Inf in foreign function call" で停止します)。 | R: R 本体 |
| D1227 | 1.35.1 | 補間スプラインまたは splineDesign のデータの欠測値 | (`interpSpline`、`periodicSpline`、`splineDesign`; 1.35.1): rStats.js ではエラーです ("missing values in object"、"missing values in 'knots' or 'x'")。R は NA の係数または NA の行で当てはめます。 |  |
| D1476 | 1.45.0 | smoothSpline の小数の `nknots` | : R の `smooth.spline(x, y, nknots = 4.5)` は "bvalue() mflag != 0: should never happen!" と警告し、df が nknots によらない当てはめを返します (x = 1:20 で 4.000004・4.5・4.9 のどれも 3.208。nknots 4 は5.99、5 は 6.88。`fit$nk` は小数に 2 を足した値)。3.9 では止まります ("NA lev[]")。rStats.js は止まります ("'nknots' must be an integer")。1.45.0 より前はエンジンの "Invalid array length" で失敗していました (experiments/cs145-lib/p1-crash-arraylen.txt、p2-distributions.txt)。 | R: R 本体; R の誤り: 誤りではない |
| D1673 | 1.49.2 | loess が R の補間面を使わない所 | (予測変数 1 つ、既定の面、1.49.2): ほとんど同じ値 (1e-3 ずれた用量)、極端に偏った x、広い隙間、多くの行が同じ値をとる x では、R の補間はどんな大きさの値にもなり (40〜50 のデータで 3133)、直線さえ外します (1.93)。補間の行が、それが表す局所の当てはめより何倍も不確かな所があれば、当てはめ全体を direct の面 (R の `surface = "direct"`) にし、警告します。結果の `surface` でも分かります。x の値の間で曲線がデータの所よりずっと不確かなときは、別の警告を出します。丸めの範囲で等しい x (0.3 と 0.1 + 0.2) は 1 つの値とし、丸めの範囲で帯域の端にある点の重みは 0、近くの点がほとんど違わない方向は局所の多項式から除きます (direct の面では警告なし)。残る限界: 半分の行が同じ値をとる x の隣の外れ値 1 つが、近くの当てはめを動かすことがあります。 | R: R 本体 |
| D1674 | 1.49.2 | 飽和した loess | (母数と点が同数、1.49.2): one.delta は 0、s と標準誤差は Infinity です。R の one.delta は丸めの残りなので、s は NaN か無意味な数になります。 | R: R 本体 |

<a id="design-choice-plot-data"></a>

### 描画用のデータ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0817 | 1.21.0 | `density` | `density` は丸め誤差の範囲で R の値を返します (ピークの 1e-11 以内)。同じビン分割近似 ( [from − 4 bw, to + 4 bw] 上の 2m 点の格子で線形ビニングし、FFT で畳み込み、線形補間) を使い、カーネル和を厳密には計算しません。カーネル、`adjust`、`weights`、`n`、`from`、`to`、`cut`、`naRm` は R と同じです。メッセージと警告も R と同じです。無限大の値は n に数えますが、その確率質量は失われます (R と同じ)。 | R: R 本体 |
| D0818 | 1.21.0 |  | 帯域幅の規則は `"nrd0"` と `"nrd"` (大文字・小文字を問わない)、または数値です。R の `"ucv"`、`"bcv"`、`"SJ"` は提供していません (エラーになります)。 | R: R 本体 |
| D0819 | 1.21.0 |  | データを 1e-300 倍すると、R の標準偏差は 0 にアンダーフローするため、`bw.nrd0` は \|x[1]\| にフォールバックします (help の例を尺度化した場合は 2.093e-300 ではなく 2.022e-300)。rStats.js は尺度化された帯域幅と密度を返します。 | R: R 本体 |
| D0820 | 1.21.0 |  | R の平滑化は極端な尺度で同変ではありません。データを 1e300 倍すると、尺度化した平滑線と異なり、共通の値 1e8 (1e15) を加えると端点で 0.6 (1e14) ずれます。rStats.js は最初に x と y を中心化するため、尺度 1、尺度化、平行移動のいずれでも同じ平滑線になります。 | R: R 本体 |
| D0821 | 1.21.0 |  | `y` の欠測値はエラーです (R は y を平滑化せずに返します)。`x` の欠測値または無限大の値もエラーです (R のメッセージは delta に関するものです)。 | R: R 本体 |
| D0822 | 1.21.0 | `qqline` | R と同じです。`qqline` は直線の切片と傾きを返します (R は直線を描画します)。小数の n を指定した `ppoints` は、分母には n を使いながら、R と同じく floor(n) 個の点を返します。 |  |
| D0823 | 1.21.0 |  | lm に対する R の hatvalues、rstandard (`type: "predictive"` も含む)、rstudent、cooks.distance と同じです。重みが 0 でない行ごとに 1 つの値を返し、てこ比が 1 の場合は NaN です。残差自由度が 1 のとき、R の rstudent は丸め誤差の影響で NaN または 0 になります。rStats.js も独自の丸めによって同様に NaN または 0 を返します。 | R: R 本体 |
| D0824 | 1.21.0 |  | 1e200 近くの残差も、二乗時にオーバーフローしません (rstudent は残差標準誤差を単位として計算します)。 |  |
| D0825 | 1.21.0 | `qqnorm` | R のプロットの仕様に従います: `plot.survfit` (曲線は (0, 1) から開始、打ち切りの印、`fun`)、`summary.survfit` のリスク表 (R と照合済み)、meta の `forest` (研究ごとの区間とパーセント表示の重み。R と照合済み) と `funnel`、`netgraph` (既定の円形レイアウト)、`qqnorm` / `qqline`、`boxplot`、`plot.ecdf`、`hist`、`plot.lm` (`which = c(1, 2, 3, 5)`、`panel.smooth` の lowess、0.5 と 1 の Cook の距離の等高線、R がラベルを付ける 3 点)、`plot.acf`、forecast の `plot.forecast`、`plot.hclust` (`as.dendrogram` の中点との照合で結合位置を確認、`hang`)、および `biplot.prcomp` (`scale`、`pc.biplot`。ヘルプページに基づく)。 | R: forecast, meta |
| D0826 | 1.21.0 | `survPlotData` | `survPlotData` の `fun: "cumhaz"` は、当てはめ結果の累積ハザードを信頼帯なしで描画します。 |  |
| D1048 | 1.35.0 | 比較の矢印 | (`emmPlotData` の `comparisons`、1.35.0): emmeans が文書にしていない R の規則を出力から特定し、1e−13 で再現します。違い: 重みの d/e を 1e4 で頭打ちにします (R は上限なし。矢印の差は約 1e−9)。範囲の大きさの 1e−12 以内の平均は最低・最高と同点とみなします (R の許容は不明)。平均や誤差の幅が有限でない、または幅が 0 の群には矢印を付けません (NaN。R の結果は未確認)。 | R: emmeans |
| D1049 | 1.35.0 | `emmPlotData` の列 | (1.23.0 から。1.35.0 で確認): df が Inf でも区間の列を lower.CL・upper.CL と呼びます (R は asymp.LCL・asymp.UCL)。type "response" では SE の列が逆変換した SE です (R の plot のデータは線形予測子の SE のまま)。 | R: emmeans |
| D1622 | 1.49.2 | メタ回帰の `funnelPlotData` | : `reference` が数でなければエラーです (metafor の `funnel` は残差を 0 の周りに描きます)。 | R: meta, metafor |

<a id="design-choice-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0260 |  | `matrix(c(1, 3, 2, 4), 2) * 1e-60` のような小さな非対称行列の `eigen()` | **R:** 対称とみなす (平均 \|a\| <= 100 eps で `isSymmetric` が絶対差で比べる) ため固有値が誤る<br>**rStats.js:** 対称判定をどの尺度でも相対的に行う (`isSymmetric()` 自体は R と同じ) | R の誤り: 誤りではない; 報告: R030 |
| D0286 |  | expm の `expm(matrix(c(0, 0, 1, 0), 2), method = "Pade", order = 0)` ("Taylor"、"PadeO"、"TaylorO" も) | **R:** 単位行列 (正しくは [[1, 1], [0, 1]])<br>**rStats.js:** エラー。これらの方法では order は正の整数 (Higham08 系は R と同じく order を無視する)。NaN や無限大を含む 2 × 2 以上の行列は、どの方法でもエラー (Padé・Taylor 系は NaN を返していた) | R: expm; R の誤り: 誤りではない; 報告: R033 |
| D0289 |  | `qr.solve(qr(matrix(c(1, 2, 2, 4), 2), LAPACK = TRUE), c(3, 6))` (ランク落ちの LAPACK の分解) | **R:** (8, -2.5)。LAPACK の分解のランクは常に min(n, p)<br>**rStats.js:** "singular matrix in qrSolve"。abs(R_kk) <= tol abs(R_11) (tol は 1e-7) をランク落ちとする | R: R 本体; R の誤り: 誤りではない; 報告: R034 |
| D0442 |  | `expm` の `"Taylor"`・`"Pade"`・`"TaylorO"`・`"PadeO"` | は、n × n の行列で order と (n^3 + 64) の積が 2^31 を超えると、計算の前に RangeError を投げます。これらの方法は行列によらず order 回の行列の積を計算します (上限は 2 × 2で order 29826161、Taylor で約 5 秒、Padé で約 9 秒。50 × 50 で 17171、Padé で約 9 秒)。既定の order 8 は上限よりずっと小さい値です。R の expm は order 2147483647 まで受け付けます (rStats.js で 2 × 2 なら約 8 分、50 × 50 なら約 13 日かかる大きさ)。 | R: expm |
| D0466 |  | `qr` | は負の `tol` を拒否します (R は受け付け、どの列も従属にならない)。 |  |
| D0566 |  | 行列 | は行の配列として渡します。0 行の行列は 0 × 0 として扱います。 |  |
| D0567 |  | `qrSolve` | は、解の NaN (応答の NaN から生じたもの) を残します。0 にするのは、分解で使わない列 (横長の行列の余り) の係数だけです。R の `qr.solve` は NA と NaN をすべて 0 にします (単位行列と b = (NaN, 1) で (0, 0))。 | R: R 本体 |
| D0568 |  | 固有ベクトルと特異ベクトル | は R と符号が逆になることがありますが、どちらも正しい答えです。複素固有ベクトルは、絶対値が最大の成分が正の実数になるようにスケーリングします (R の `dgeev` はその成分を実数にするだけです)。重複した固有値や特異値に対するベクトルと、min(行数, 列数) を超える特異ベクトルは一意でなく、一般に R と異なります。 | R: R 本体 |
| D0569 |  | アルゴリズム | `svd` は Golub–Reinsch、`eigen` は EISPACK のアルゴリズム `tred2`、`tql2`、`orthes`、`hqr2` を使います (R は LAPACK の `dgesdd`、`dsyevr`、`dgeev` を使います)。値は丸め誤差の範囲で一致します。一般行列の `eigen` は `dgeev` と同じく事前に行列のバランス調整 (`dgebal`) をします。`eigen`・`svd`・`schur` は、要素の最大値が [2^-256, 2^256] の外にある行列を、分解の前に 2 の冪で割ります (厳密)。途中の和がオーバーフローもアンダーフローもしないようにするためです。小さな行列は 1 の近くまで、大きな行列は 2^256 までだけ割り、最大の要素の 2^-1278 倍までの要素が正規化数の範囲に残るようにします (`eigen` は `dgeev` と同じく 2^459 まで割り、バランス調整が最大の 2^-1481 倍までの要素を扱えるようにします。`eigen(matrix(c(1, 1e-200, 1e200, 2), 2))` は R と同じく2.618 と 0.382)。R の LAPACK は約 2^459 まで縮めるので、それより小さな要素は R の `svd` や Schur 分解の方が多くの桁を保ちます。`svd(diag(c(1e308, 1e-80)))` は R で 1e-80、rStats.js で 9.9999999999995e-81 (`ginv(..., tol = 0)` は 1e80 と 1.00000000000005e80) です。最大の 2^-1331 倍より小さな要素 (`diag(c(1e308, 1e-308))`)はどちらでも 0 になります。 | R: R 本体 |
| D0570 |  | 三角行列の `rcond` | は、`dlatrs` (オーバーフローを避けるためにスケーリングし直す) ではなく単純な代入で解くため、オーバーフローぎりぎりの行列では値が異なることがあります。代入が溢れる場合 (LU 分解からの推定でも) は、ベクトルを 2 の冪で割って推定し直します (D0287・D0301)。試した行列ではR は 0 を返します。 | R: R 本体 |
| D0571 |  | `chol` | は対角に NaN があっても失敗せず、NaN を伝播させます (R の OpenBLAS も同じです。参照実装の`dpotf2` は停止します)。`pivot: true` では、ランク落ちの行列に対して警告の代わりに `rank` を返します(残りの部分行列は R 4.6 と同じく 0 にします)。 |  |
| D0572 |  | `solve` | は行列に NaN や Inf があると条件数のチェックなしで解きます (LAPACK 3.12 の `dgecon` はエラーを返しますが、R は無視します)。同じ行列の `rcond` は例外を投げます。 |  |
| D0573 |  | `lu` | は NaN や無限大を含む行列で、`svd`・`qr`・`eigen` と同じく "the matrix contains NaN or infinite values" の例外を投げます。`Matrix::lu` (LAPACK の `dgetrf`) は NaN や無限大を含む因子を返し、それは元の行列に戻るとは限りません(`matrix(c(Inf, 1, 2, 3), 2)` では乗数 1 / Inf が 0 になり、P L U の、元の行列で 1 の位置が NaN (0 × Inf) になります)。 | R: Matrix |
| D1150 | 1.35.1 | x なしの diag | (`diag`, 1.35.1): x も nrow もない R の diag() は停止します (argument "nrow" is missing)。rStats.js の `diag` は常に x を取ります (単位行列は `diag(1, options)`)。 | R: R 本体 |
| D1151 | 1.35.1 | 行のない行列 | : 行のない行列は rStats.js では [] です (行の配列には列数がありません)。R の 0 × k 行列は k 列を保ちます。 |  |
| D1152 | 1.35.1 | 1 × 1 行列と長いベクトル | : rStats.js ではエラーです ("dims do not match")。R は、リサイクルが非推奨であるという警告つきでリサイクルします。 |  |
| D1153 | 1.35.1 | ベクトルを与えた LAPACK 分解の qrQy と qrQty | (`qrQy`、`qrQty`; 1.35.1): R は 1 列の行列を返します (LINPACK ではベクトル)。rStats.js はどちらもベクトルを返します。 | R: R 本体 |

<a id="design-choice-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0443 |  | "Richardson" 法の `grad`・`jacobian`・`hessian` | は、r > 512 で刻みを作る前に "'r' must be at most 512" を投げます(`jacobian` は x での関数の値だけを計算済み)。r = 513 からは外挿の係数 4^512 が溢れて結果はすべて NaN になり (numDerivも同じ)、外挿の O(r^2) の手数は巨大な r では終わりません。512 までは値を変えていません (r = 20 ほどから精度が落ち、既定の `d` では最小の刻みが x の ulp の半分を下回る r = 41 から意味のない値になるのも numDeriv と同じ。Issue #123)。 | R: numDeriv |
| D0448 |  | `optim` の `maxit` には上限を置きません | (R と同じく 2147483647 までの整数)。時間は maxit 回の `fn` の評価に比例します (SANN は必ず maxit 回評価し、軽い `fn` でも 2^31 で 20 分ほど。ほかの方法は収束すると止まる)。`integrate` の`subdivisions`、`uniroot` の `maxiter` と同じく、時間の大半は呼び出し側の関数です。 |  |
| D0912 | 1.31.0 | nlm・nlminb: R の経路ではなく最適点 | R の反復の数と境目の符号 (1・2・3) は再現できません。推定値は R の停止の許容 (nlm で約1e-6、nlminb で 1e-8) まで R と一致し、符号とメッセージは種類で一致します。nlminb は PORT の代わりに境界つきの準ニュートン法(L-BFGS-B、ヘッセ行列があれば射影したニュートンの段) を使います。緩い `steptol` や小さい `ndigit` で nlm が最適点の前に止まるときは、両者は同じ終了コードで違う点に止まります(Rosenbrock 関数を (-1.2, 1) から `steptol` 0.01 で: R は (1.449, 2.100)、rStats.js は (-1.029, 1.068)、コード 2)。 | R: R 本体 |
| D0913 | 1.31.0 | 始点で有限でない nlm と nlminb | R は始点を解として返します (nlm は最大の倍精度数を最小値として符号 1、nlminb は目的関数 Inf でconvergence 0。有限でない値を置き換えることは、ヘルプに書かれています)。rStats.js は誤りにします。 | R: R 本体; R の誤り: 誤りではない; 報告: R050 |
| D0916 | 1.31.0 | nlm のヘッセ行列 | R と同じく刻み (10^-ndigit)^(1/3) max(\|x_i\|, typsize_i) の前進の 2 階差分ですが、R が符号つきの x_i をとるところで \|x_i\| をとります (R の刻みは負の座標で typsize になる)。 | R: R 本体 |
| D0918 | 1.31.0 | polyroot | Jenkins と Traub の方法の代わりにコンパニオン行列の固有値 (変数を 2 の冪で尺度合わせし、ニュートン法で仕上げる):同じ根を絶対値、次に偏角の順に返します (R の順はその方法のもので、おおよそ絶対値の順)。複素数の係数は受け付けません。 | R: R 本体 |
| D0998 | 1.34.0 | `approx`・`spline`・`splinefun` の `ties: "ordered"` | `approx` は同順位の x とその前後で R と同じ値を返します。x が並んでいなければエラーです (R は並んでいるとみなし、探索で行き当たった値を返します)。`spline` と `splinefun` では同順位の x はエラーです (R はすべての点で NaN か Inf)。R のリストの形 `ties = list("ordered", f)` は提供しません (`ties` は文字列か関数)。 | R: R 本体 |
| D1161 | 1.35.1 | typsize または fscale が 0 以下の nlm | (`nlm`, 1.35.1): R はそれらを使います (勾配の検査が開始時に通り、反復 0 回でコード 1 になる、または歩みが負のサイズに従う)。rStats.js は値がない場合と同じく、typsize を 1、fscale を既定とします。 | R: R 本体 |
| D1162 | 1.35.1 | nlm の解析的勾配の検査 | (`nlm`, 1.35.1): rStats.js は与えられた勾配を有限差分と比べません。R の check.analyticals は、両者が食い違う (たとえば 1e8 で) と "probable coding error in analytic gradient" で停止します。 | R: R 本体 |
| D1163 | 1.35.1 | 目的関数の大きさが 1e-20 以下の nlminb | (`nlminb`, 1.35.1、1.49.2 で改訂): R の PORT は 1 回の反復の後に開始点で終わり、"both X-convergence and relative convergence (5)" となります。rStats.js は `abs.tol` がなくても最小値まで進みます (見つけた点からの 2 回目の探索: 1 から 1e-24 (x − 3)² は 3 で終わる)。 | R の誤り: 誤りではない |
| D1168 | 1.35.1 | 勾配が 1e154 を超える L-BFGS-B | (`optim`, 1.35.1): 勾配の積がオーバーフローするところで、R の直線探索は、1e150 未満にスケーリングした同じ問題とは異なる評価回数で終わります (112 に対して 132)。rStats.js はどの尺度でも 132 と数え、R の par、値、収束、メッセージを返します。 | R: R 本体; R の誤り: 誤りではない |
| D1169 | 1.35.1 | maxit が負の SANN | (`optim`, 1.35.1): R は評価を行いませんが、回数として maxit (−1) を報告します。rStats.js は 0 を報告します。 | R の誤り: 誤りではない |
| D1427 | 1.35.1 | 欠測の点での nlminb・hessian・jacobian | (`nlminb`・`hessian`・`jacobian`、1.43.0): 初期値に NA や NaN があると、R の`nlminb` はそれを目的関数 Inf とともに返し (警告 "NA/NaN function evaluation")、numDeriv の `hessian` と `jacobian` はNA の行列を返します。rStats.js は止まります ("missing value in 'start'"、"the step for x[0] is NaN")。`optim`・`nlm`・`optimHess`・`grad` は R も rStats.js も止まります。experiments/fuzz1351-na-vec.R (1.43.0)。 | R: numDeriv |
| D1479 | 1.45.0 | 小数の `maxiter` の uniroot | (1.45.0 の点検): R の `uniroot(function(x) x^2 - 2, c(0, 2), maxiter = 1.5)` は "invalid format '%d'; use format %f, %e, %g or %a for numeric objects" で止まります (収束しない警告の文を作れない)。rStats.js は maxiterを切り捨て (1)、その反復の根を警告 "_NOT_ converged in 1 iteration" とともに返します (experiments/cs145-lib/p4-models-numerics-ts.txt)。 | R: R 本体; R の誤り: 誤りではない |
| D1509 | 1.47.0 | 負の steptol の nlm | (`nlm`; 1.47.0): 負の steptol は反復を終わらせないので、両者とも iterlim まで続けます (code 4)。f が 1e300 の所 (と 1e8 のずれ) では R のその先の反復が f の有限でない値に達して止まります ("non-finite value supplied by 'nlm'"。steptol 0 では code 2 で出発点に留まる)。rStats.js は f が有限のままの所での R と同じく、最後の点を code 4 で返します。experiments/w147/w3/04c-nlm-steptol.R。 | R: R 本体 |
| D1625 | 1.49.2 | `nlm` は差分のヘッセ行列で探索を続ける | : コード 2 か 3 で `steptol` が 1e-6 以下の停止で、そのヘッセ行列のニュートンの段が大きく f を下げるとき、rStats.js はそこから続けます (R にこの段はありません)。そのため `nlm` が f を呼ぶ回数は増えます。 |  |

<a id="design-choice-formulas"></a>

### 式

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0830 | 1.22.0 | 入れ子の呼び出しも予測で safe です | `poly`・`scale`・`ns`・`bs`・`factor` は、どこに現れても当てはめたデータから学んだ値を使い回します。別の呼び出しの中 (`I(scale(x)^2)`・`log(poly(x, 2))`) でも同じです。R は内側の呼び出しを新しいデータから計算し直すので、ある行の予測が新しいデータのほかの行に左右されます。 | R: R 本体 |
| D0832 | 1.22.0 | 式の変数がない新しいデータ | はエラーです (`object 'x' not found`)。R は当てはめた変数を式の環境から見つけ、当てはめた行で予測して警告を出します。 |  |

<a id="design-choice-general"></a>

### 全般 (ライブラリ全体)

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0399 |  | NA は NaN で表します | R は `NA` と `NaN` を区別します (たとえば `table` と `unique` は別々に数える)が、rStats.js には `NaN` が 1 つしかありません。 |  |
| D0402 |  | 計算量の上限 | 1 本の配列に 2^24 個を超える値を確保する呼び出しや、10 秒ほどを超えて走る呼び出しは、確保や計算の前にRangeError を投げます (正確な検定では `exact: false` を案内します)。R はその多くを、時間がかかっても計算するか、メモリが足りなくなります。上限の一覧は [performance.md](performance.md#上限) にあり、R の動作を含めた説明は下の[仮説検定](#design-choice-hypothesis-tests) と [乱数](#design-choice-random-numbers) にあります。 | R: R 本体 |
| D1147 | 1.35.1 | skewness、kurtosis、meanAD、modes は欠測値を除外します | (1.35.1, 文書化済み): DescTools の Skew、Kurt、MeanAD、Mode (na.rm の既定は FALSE) は NA を返します (`Skew(c(0, NA, 0, 3.8e294))`、`Mode(c(1, 1, 2, NA))`)。何も残らないとき、rStats.js の type 2 は e1071 と同じく停止します ("Need at least 3 complete observations.")。 | R: DescTools, e1071 |
| D1626 | 1.49.2 | オプションの位置の引数と知らない選択肢 | (すべての関数, 1.49.2): R は引数を位置で受け取りますが、rStats.js はオプションのオブジェクトで受け取り、そこに数・文字列・真偽値を置くと TypeError です (コールバックの引数、つまり `xs.map(mean)` や lodash の `mapValues` のときだけ通します。Set の forEach では f(x) かエラーになり、標本を自分自身と比べることはありません)。その位置の null は指定なしです。選択肢にない文字列は RangeError です。R の部分一致は効いていた所では残し、接頭辞がメッセージなしに別の方法になっていた所はエラーです。 | R: R 本体 |
| D1627 | 1.49.2 | 数の中の `""` と長さの違う列 | : 数の中の空文字は欠測です (R では `c(1, "")` は文字のベクトルになり、関数は停止します)。ほかの文字列の中ではラベルのままです。予測の新しいデータ、配列で渡す群のラベル・状態・クラスタ・層・ブロックでも同じです。式が指す列の長さが違えばエラーです (R のデータフレームは持てません)。式が指さない列は長さが違っても構いません。 |  |
| D1639 | 1.49.2 | 式の中の因子の大小比較 | (`factor(g) < "b"`、1.49.2): エラーです。R は警告を出して NA を返します。 | R: R 本体 |

<a id="matched"></a>

## R に合わせた挙動

驚くかもしれない所も含めて、rStats.js が意図して R と同じにしたもの。

<a id="matched-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0575 |  |  | 離散分布の分位点探索の許容幅: 線形の p では相対 8ε、log p では 2ε。 |  |
| D0576 |  |  | ベータ分布の点質量は、q ≥ 1、次にパラメータが 0 または ∞、次に q ≤ 0 の順で調べます。 |  |
| D0577 |  | `dhyper` | 超幾何分布と順位の分布は、パラメータを偶数丸め (half to even) します。`dhyper` は整数でない m, n, kに NaN を返し、`phyper` と `qhyper` はそれらを丸めます。signrank/wilcox の n と m は丸められ、≤ 0 なら NaN になります。(q を整数に直す方法は R と違います。意図的な違いを参照) |  |
| D0578 |  | `pbeta` | 非心ベータの `pbeta` は、パラメータが不正でも x ≤ 0 または x ≥ 1 なら 0 または 1 を返します。ncp = Inf の非心カイ二乗分布と非心ベータ分布は NaN を返します (`qchisq` は端点でのみ値を返します)。`pf(·, Inf, df2, ncp)` は NaN です。`df(·, Inf, df2, ncp)` は ncp を無視します。 |  |
| D0579 |  | `dgamma` | rate が約 5.6e-309 未満 (非正規化数) のガンマ分布 (`dgamma`、`pgamma`、`qgamma`) では、scale = 1 / rate がInf に溢れ、分布全体が +Inf にあるものとして扱います。有限の x では `pgamma` も `dgamma` も 0、`qgamma` は Infで、R と同じです (正確な分布では有限になる分位点もあります。たとえば `qgamma(3.3e-160, 0.5, rate = 4.19e-319)`は約 0.3)。`pgamma(Inf, ...)` だけは違います (NaN ではなく 1。意図的な違いの表を参照)。 |  |
| D0580 |  | `ptukey` | `ptukey` は nmeans < 2、df < 2、nranges < 1 で NaN を返します。整数でない nmeans と nranges は受け付けます。nmeans < 2 で R は nmeans を確かめる前に q <= 0 で 0 (上側は 1、対数では -Inf) を返します。rStats.js はどの q でも NaN です (1.34.0 の照合)。 | R: R 本体 |
| D0581 |  | `qcauchy` | 引数を調べる順序 (たとえば scale = 0 の `qcauchy` は p を見る前に location を返す) は R に従います。 |  |

<a id="matched-special-functions"></a>

### 特殊関数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0604 |  | `choose` と `lchoose` で整数に近い n | R は整数から 1e-9 max(1, \|n\|) 以内の n をその整数とみなします。そのため `choose(1e-10, 2)` は 0 (数学的には -4.9999999995e-11)、`choose(5 + 1e-9, 2)` は 10 です。k < 30 の `choose` は積には元の n を使い、結果を丸めます。k ≥ 30 の `choose` と k ≥ 2 の `lchoose` は n そのものを丸め、n < 0 では k − 1 − n で判定します(許容幅はそれに対する相対値)。`lchoose(n, 1)` は丸めずに log\|n\| を返します。 |  |
| D0605 |  | 無限大の引数 | `choose(±Inf, k)` は k ≥ 30 で NaN (それ未満は ±Inf)、`lchoose(±Inf, k)` はk ≥ 2 で NaN です。`choose(n, Inf)` は有限の n ≥ 0 で 0、`lchoose(n, Inf)` は -Inf、それ以外はNaN です。`rCompatible: false` では、`choose(±Inf, k)` はどの k でも ±Inf、`choose(n, Inf)` はNaN です。 |  |
| D0606 |  | `trigamma(-Inf)` と `psigamma(-Inf, deriv)` | R は -Inf を極と同じに扱い、deriv が奇数ならInf、偶数なら NaN を返します (`rCompatible: false` では常に NaN)。 |  |
| D0607 |  | `choose` | `choose` の k と `psigamma` の deriv は偶数への丸めです (`psigamma(x, 2.5)` は `psigamma(x, 2)`)。 |  |

<a id="matched-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1485 | 1.45.1 | qccGroups の標本の順序 | (`qccGroups`、1.45.1 の点検): R の `qcc.groups` と同じく、標本は出現順ではなく並べ替えます (数は数値の順、文字はコードポイント順: "S1"、"S10"、"S2")。そのため管理図の連の規則もこの順序で見ます。時間の順を保つには、数か、ゼロで桁をそろえたラベル ("S01"、…、"S10") を渡してください (experiments/levels/06-order.txt)。 | R: qcc |
| D1503 | 1.47.0 | 標本のラベルがすべて欠測の qccGroups | (`qccGroups`、1.47.0): どちらもエラーです。R の `qcc.groups` は内部のメッセージ ("invalid 'type' (list) of argument") で止まり、rStats.js は "every sample label is missing" で止まります (1.47.0 より前は空の結果を返していた)。experiments/levels146/09-fixes/04-qcc-groups.R. | R: qcc |

<a id="matched-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0582 |  | 欠測値 | 検定が除くのは NaN だけで、Inf は残します (`wilcoxTest`、`corTest`)。対応のある検定ではペアごと除きます。既定の `use: "everything"` の `cor` は、R と同じく、データに NaN があると NaN を返します。 | 記述統計 |
| D0583 |  | 信頼水準のチェック | `tTest` はちょうど 0 と 1 を受け付けます (1 なら ±Inf)。`wilcoxTest` (`confInt` が true のときだけ) と `fisherTest` (常に) は開区間を要求します。`corTest` は Pearson のときだけチェックします。 |  |
| D0584 |  | `tTest` | 標準誤差が平均の絶対値の 10ε 倍より小さいとき、データは「本質的に定数」とみなされエラーになります。等分散の手法名は R と同じく空白で始まります (`" Two Sample t-test"`)。 |  |
| D0585 |  | `chisqTest` | Yates の補正は min(0.5, min \|O − E\|) をすべてのセルから引きます (SciPy はセルごとに補正します)。その量が 0 なら、手法名に Yates は付きません。2 × 2 以上の行列は負の値、NaN、Inf を拒否します。ベクトルと 1 行または 1 列の行列は負の値と NaN を拒否し、Inf では統計量が NaN になります。1 行または 1 列の行列は適合度検定として扱います。`p` の和は sqrt(ε) 以内で 1 でなければならず、正規化し直さずにそのまま使います。`alternative` は返しません。 |  |
| D0586 |  | `fisherTest` | オッズ比の推定値と区間は、定義の方程式の根を倍精度の精度で求めたものです(review 58 以降)。R は ψ ∈ [0, 1] または 1/ψ ∈ [ε, 1] の探索を絶対許容誤差 ε^0.25 で止めるため、根から大きくずれることがあります (紅茶の味見の表の 95% 上限は R で 621.93、根は 626.24。D0061)。両側 p 値は、観測された表の確率の 1 + 1e-7 倍以下の確率をもつ表を合計します。整数でない度数は偶数丸めします。周辺度数に 0 がある 2 × 2 表では p = 1、推定値 0、区間 [0, Inf] になります。r × c 表では `alternative` をチェックせず、与えられたまま返します。`statistic` は返しません。 | 数値計算; R: R 本体 |
| D0587 |  | `wilcoxTest` | R 4.6 と同じく、既定 (`exact` 未指定) では n < 50 (ゼロも数える。2 標本では両方が< 50) で正確法を使います。同順位やゼロがあるときの正確検定は、中央順位を与えたときの条件付き検定です。正確な符号付き順位検定はゼロもデータと一緒に順位を付け、スコアからは除きます (Pratt)。正規近似ではゼロを先に除きます。正確な区間は達成された信頼水準を報告します。正規近似の区間と推定値は R と同じ探索範囲と目的関数を使い、最後の桁まで一致します。`correct` の 1 から 3 は正規近似の p 値に Edgeworth 項を加えます(同順位とゼロがない場合)。 | R: Exact |
| D0588 |  | `corTest` | Spearman の正確検定 (Best and Roberts 1975, AS 89) は、同順位のない n ≤ 1290 で使います (R のヘルプには n < 1290 とありますが、1290 も正確です)。n ≤ 9 では全列挙、それより上ではEdgeworth 級数です。p 値は round(S) を使います。Spearman の `continuity` は t 近似にだけ効き、符号や alternative にかかわらず常に rho を大きくする方向、(rho + d)/(1 + d) (d = 6/(n³ − n)) に動かします。R のバグに見えますが、合わせています。Kendall の正確検定は同順位のない n < 50 で既定となり、`exact: true` で n ≥ 50 でも強制できます。`continuity` は S を sign(S)(\|S\| − 1) に置き換えます。Pearson は 3 ペア以上、Kendall と Spearman は 2 ペア以上が必要で、区間には 4 ペア以上が必要です。定数のデータでは統計量、p 値、推定値が NaN になります。 | R: R 本体 |
| D0589 |  | `ansariTest` の区間 (`confInt: true`) | R 4.6 と同じく位置を 0 として計算します。正確な方法:候補の比は x_i / y_j ≥ 0 で、x / s と y の統計量を隣り合う候補の間 (と最大の候補の 2.01 倍) で評価し、R の `qansari` の分位点を横切る候補を限界とします (`qansari` の累積和には余裕がないので、ちょうど 1/2 の確率が丸めで見逃されることがあり、R と同じです)。限界を作れないときは NaN (R の NA)です。正規近似: 標準化した統計量 (タイがあるときは R 4.6 と同じく、観測したスコアの平均と分散。R 4.5 はタイがないときの平均を使っていました) が正規分位点を横切る点を、正の値どうしの比と、0 以下の x と負の y の比の最小から最大の範囲で `uniroot` (許容誤差 1e-4。範囲が 0.1 未満ならより細かい: D1651。同順位と範囲の端: D1650・D1652) により求めます。s = 0 での 0 / 0 は、R の `rank` が NA を最後に置くのと同じく最後の順位にします。 | 記述統計, 数値計算; R: Exact |
| D0590 |  | シミュレーションによる p 値 | (`chisqTest`、`fisherTest`): (1 + 観測値の (1 − 64ε) 倍以上のシミュレーション統計量の数) / (B + 1)。`fisherTest` では −Σ log(x_ij!) が観測値 / (1 + 64ε) 以下の表を数えます。手法名には R と同じ `" with simulated p-value\n\t (based on B replicates)"` が付き、パラメータは NaN (R の NA) です。`chisqTest` は補正しない統計量を使い、周辺和に 0 があるときはシミュレーションせず通常の検定をします。適合度検定では B n 個のカテゴリをまとめて引き、n 個ずつ数えます (総数 n が整数でないときの、R の floor(n) 行の行列とその再利用も再現します)。`fisherTest` は先に空の行と列を除き、2 × 2 の表では `simulatePValue` を無視します。どちらの関数でも `B` は 1 以上の整数です。R は `B = 0` でシミュレーションをせずに p = (1 + 0) / (0 + 1) = 1 を返しますが、データを使っていない値です (Issue #488・#489)。 | R: R 本体 |
| D0678 | 1.47.0 | Page の検定の欠測値 | (`pageTest`、1.47.0 から PMCMRplus と同じ): 欠測値はそのブロックの観測値の後に順位づけされ、複数ならその順になります (R の `rank(na.last = TRUE)`)。行列・長い形・式の形のどれでも同じで、そのブロックも n に数えます。1.47.0 より前の rStats.js は、欠測値を含むブロックをエラーにしていました。experiments/w147/w1num2/06-pagetest.R。 | R: PMCMRplus |

<a id="matched-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0591 |  | `pAdjust` | `n` の既定値は NaN でない値の個数で、それより小さい `n` はエラーです。[0, 1] の外のp 値も処理し、上端だけを 1 で抑えます。省略した手法名は大文字と小文字を区別します。 |  |

<a id="matched-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1638 | 1.49.2 | 切片のないモデルの `Anova` の type II | (1.49.2 で文書に記載): car と同じ値で、項の順によります (因子 h が最初の項なら自由度 2、F 4.595、最後なら自由度 1、F 0.1223)。 | R: car |

<a id="matched-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0592 |  | リンク | lambda <= 0 の power リンクは log リンク (名前は `"log"`)、lambda = 1 は identity です。それ以外の power リンクの名前は `"mu^"` に lambda を小数 3 桁に丸めたものを続けたものです。逆リンクとその導関数には R の eps (2^-52) のクリップ (\|eta\| > 30 の logit、log リンク、eps の分位点でのprobit と cauchit、cloglog、power) がありません。厳密な値を返し、最小の double と、確率では 1 未満の最大の double で double の範囲に収めます (表の logit、probit・cauchit・cloglog・power、log リンクの行)。 | R: R 本体 |
| D0593 |  | 反復 | 逸脱度が有限でないときと、平均や線形予測子が範囲外のときのステップの半減は、どちらもboundary を設定し、boundary は最後の反復のものを表します。"no observations informative at iteration k" は警告で、収束しないまま反復を終えます。返す作業用の重み (分散パラメータ、影響の尺度、標準誤差に使うもの) は最後の最小二乗のステップのもので、最後の更新の前の平均から計算します。QR の許容誤差は min(1e-7, epsilon/1000) なので、`epsilon: 1e-14` では完全に共線な列も aliased になりません。 |  |
| D0594 |  | AIC | 二項分布の AIC は R の `round` と同じく m y を偶数への丸めで整数にします。事前の重み 0 の行は、すべてのfamily で尤度に入れません (R の gaussian の AIC は無限大になる。D0101)。 | R: R 本体 |
| D0595 |  | `glmAnova` | 逐次表の再当てはめは当てはめと同じ `start` を使うので、小さいモデルでは長さが合わずエラーになります (R と同じです)。既定の検定は、分散パラメータが既知なら `"Chisq"`、そうでなければ`"F"` です (R 4.4.0 以降)。 族の初期値からの最初の一歩が無効な再当てはめは、切片だけの当てはめから始め直します (1.34.1。R はそこで失敗します。D1013)。 |  |
| D1418 | 1.42.0 | 負の二項の分布族の svyglm | (`svyglm`、1.42.0): survey の svyglm は `negative.binomial(theta)` を受け付けます (重み付き glm の係数を、計画の標準誤差とともに求めます)。rStats.js の svyglm は 1.48.0 から、R と同じく quasi 族 (`quasi(link, variance)`) とともにこれを受け付けます。geeglm は geepack と同じく、これを断ります ("variance invalid.")。 | R: MASS, geepack, survey |
| D1447 | 1.43.0 | 重み 0 の行のある nls | (`nls`、1.43.0。1.47.0 から R と同じ): R の nls の当てはめの `residuals()` と `fitted()` は重み 0 の行を含みます (その x での当てはめ値。`na.exclude` では NA は欠測の行だけ)。1.47.0 から rStats.js の `residuals`、`fitted`、`y`、`weights` もそれらの行を含み、`rows` の行ごとに 1 つの値を持ちます (以前はそれらの行を除き、`naAction: "exclude"` では `naResid` が NaN で埋めていました)。`nobs` と残差の自由度は R と同じく正の重みの行を数えます。`naAction.omitted` は欠測の行だけです。experiments/na143-review-probe1.R、experiments/w147/w1num/02-zero-weights.R。 | 回帰; R: R 本体 |
| D0616 | 1.47.0 | `glm` の formula | (1.15.0 から対応): `glm(formula, data, { family, weights, offset, contrasts, levels })` は `lm` と同じ式の言語を受けます。この項目は 1.47.0 まで未対応と書いたままでした。 |  |

<a id="matched-model-selection"></a>

### モデル選択

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0750 | 1.15.0 | `drop1` | R と同じにしている点: 動くかどうかは `drop1` と `add1` の表で決めます。Gamma と inverse.gaussian の glm では、表の AIC は作り直したモデルの AIC ではなく近似 (今の AIC + 逸脱度の差 ÷ 今の分散) です。使う行が変わる動きは "number of rows in use has changed: remove missing values?" で止まります。候補に欠測値があると `add1` は全候補のそろった行で表を計算します (警告 "using the m/n rows from a combined fit")。重み 0 の行があると経路の規準は edf にその行を数えます。lm は RSS < 1e-10 Σ w y² のとき "attempting model selection on an essentially perfect fit is nonsense" と警告します。 |  |

<a id="matched-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0762 | 1.17.0 | `tobitSummary` | R と同じにしたところ: `tobitSummary` の Wald 検定の自由度は p − 1 なので、切片がないと p 個の係数を 1 つ少ない自由度で検定します。 |  |
| D0768 | 1.17.0 |  | R と同じにしたところ: cloglog と loglog のリンクでは、BC と BR のバイアスの項で、逆リンクの 2 階微分が負になるところを 2.2e-16 程度に切り上げます (正確な微分だと推定値が 1e-4 程度変わります)。deviance 残差は対数尤度の差の絶対値をとります (平均 y での飽和の項が大きいとは限らないため)。`"response"` 以外の残差にはケースの重みの平方根を掛けます。 |  |
| D0774 | 1.17.0 | `loglmAnova` | R と同じにしたところ: `loglmAnova` の p 値は `1 - pchisq()` なので、1e-16 程度より小さい p は 0 になり、小さい p は桁を失います。標本ゼロが 0 と当てはめられると Pearson の統計量は NaN になります。 |  |
| D1448 | 1.43.0 | 重み 0 の行のある geeglm | (`geeglm`、1.43.0。1.47.0 から geepack と同じ): geepack の geeglm の当てはめ値は重み 0 の行を含み、その応答の残差と、0 の Pearson 残差 (残差の sqrt(0) 倍) を持ちます。1.47.0 から rStats.js の `fittedValues`、`linearPredictors`、`residuals`、`pearsonResiduals` も同じ値を返します (以前は NaN)。experiments/na143-review-probe1.R、experiments/w147/w1num/02-zero-weights.R。 | R: geepack |
| D1436 | 1.47.0 | geeglm の行ごとのフィールド | (`geeglm`・`geePredict`、1.43.0。1.47.0 から geepack と同じ): `fittedValues`・`linearPredictors`・`residuals`・`pearsonResiduals` はモデルフレームの行 (欠測値のない入力の行。重み 0 の行を含む) ごとに 1 つで、na.omit での geepack の当てはめ値と同じです。新しいデータなしの `geePredict` (と `naResid`) は、`naAction: "exclude"` のとき除いた行を NaN で埋めます (R の na.exclude の当てはめの fitted() と同じ)。1.47.0 より前は `naAction` によらず入力の行ごとに 1 つで、除いた行は NaN でした。experiments/fuzz1351-na-model.R (1.43.0。1.47.0 から照合)。 | R: geepack |
| D1553 | 1.47.0 | すべての行で厳密に当てはまる応答の順位の区間 | (`se: "rank"` の `rqSummary`; 1.47.0、1.48.0 から quantreg と同じ): 定数の応答(すべての行で厳密に当てはまる) で残差の自由度が 1、順位の統計量がすぐに臨界値を超える水準 (0.5) のとき、推定値での制約つきの問題の頂点が退化していて (係数を動かしても行が厳密に当てはまったまま)、そこで双対実行可能な制約つきの基底がありません。rStats.js はquantreg と同じく推定値を両端にします (1.47.0 は "rank inversion: no feasible restricted basis at the estimate" で止まっていました)。より高い水準ではどちらも区間が有界になりません。行が多いと R は代わりに止まります (D1297)。 | R: quantreg |

<a id="matched-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0797 | 1.19.0 |  | R と同じく: 与えた閾値は並べ替え、閾値が 2 つ以上なら最後の点は (0, 0) です。TP と FP は 1 で抑えず、AUC は閾値の順の台形則です。 |  |

<a id="matched-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0667 |  | EB・PM・PMM の `se.tau2` | metafor と同じく、推定値での wᵢ = 1 / (vᵢ + τ²) から sqrt(2) k / (Σ wᵢ · sqrt(k − p)) (k は当てはめに入った研究の数、p は係数の数) です (1.35.0 から。それまでの rStats.js は Q-profile の一次のデルタ法で、乱数のデータでは R の値の最大 36 倍でした)。R との違いは τ² の違いだけで、R の EB と PM は根の手前で止まります (D0666)。 | R: metafor |
| D0965 | 1.34.0 | R と同じく、`rmaGlmm` は内部の glm の当てはめ (等効果・飽和モデル) の警告を返しません | metafor の rma.glmm も出しません (データ・モデル・方法の 46 通りで確認)。内部の glm は、精度のための厳しい収束の設定のために警告しうる ("fitted probabilities numerically 0 or 1 occurred" と、分離したデータへの rStats.js 独自の警告) もので、同じ設定なら R の glm も前者を出しますが、既定の設定の R の glm は出しません。glmer の当てはめと escalc の警告は返します。 | R: metafor |
| D0971 | 1.34.0 | `regtest` | `model: "lm"` のとき、`regtest` の `retFit` は R と同じく (1.48.0)、重み付きの lm の当てはめを返します。`model: "rma"` のときは rma の当てはめを返します。 | R: metafor |
| D1030 | 1.34.1 | Q-profile の信頼集合が空のときの `confintRma` | (tau2 = 0 の Q が下側の分位点より小さい): R と同じく [0, 0] (I2 0、H2 1)、`ci.null` true、符号 "<" です (?confint.rma「空集合 ... または限界 [0,0] の区間」)。1.34.1 より前は上限が NaN でした。 | R: metafor |
| D1486 | 1.45.1 | 文字の inner 変数での AR と HAR | (`rmaMv`、1.45.1 の点検): metafor と同じく、inner の水準を並べ替え (コードポイント順)、その位置を時点とします。そのため "early"、"mid"、"late" は時点 1、3、2 になります (R の `rma.mv` は、その文字とその符号で同じ tau2 と rho を返し、水準を時間の順にした因子では時間の順の当てはめを返します)。時点は数で渡してください (experiments/levels/06-order.txt)。 | R: metafor |
| D1425 | 1.47.0 | 研究の値が欠測の meta の関数と escalc | (`metagen`・`metabin`・`metacont`・`metaprop`・`metapropGlmm`・`metamean`・`metarate`・`metacor`・`metainc`・`escalc`、1.43.0。1.47.0 から meta・metafor と同じ): 推定値・標準誤差・度数・平均・標準偏差・標本の大きさ・時間が欠測の研究は統合から除かれ (k は残りを数え、`dataUsage` の `nInput` が k.all、その研究は変数ごとに欠測として記録)、その TE と seTE は R が NA の所で NaN (metacont と metamean では平均か標本の大きさが欠測なら TE が NA、どれかが欠測なら seTE が NA)、重みは 0 です。すべての研究が欠測なら統合の値は NaN、k は 0 です (R の NA)。`escalc` は欠測の値が入る yi と vi を NaN にします (R の NA。metafor と同じく、平均が欠測の MD や時間が欠測の IRR は vi を保つ)。1.47.0 より前の rStats.js は止まりました ("TE must be finite ..."、"invalid means, standard deviations, or sample sizes"。`metamean` は 1.46.0 より前は平均の欠測を黙って除き、1.46.0 では止まった)。無限大や不正な値は今もエラーです。残る違いは D1496 (Mantel-Haenszel の和)・D1497 (metaprop の n の欠測)・D1498 (meta の注記)・D1499 (baujat)。experiments/fuzz1351-na-vec.R (1.43.0)、experiments/w147/w1num2/01-meta-missing.R (1.47.0)。 | R: meta, metafor |

<a id="matched-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1438 |  | naiveBayes の欠測の既定 | (`naiveBayes`、1.43.0): `naAction` を指定しないと、e1071 の既定 `na.pass` と同じく、変数ごとの表はその変数にある値で作ります (x が欠測の行もクラスの事前確率と他の変数には数える)。`naAction: "omit"` や `"exclude"` は先に欠けた行を除き、`"fail"` は止まります。ユーザーの決定 (2026-12-11、oracle/naaction-behaviour.md の Choice 5)。experiments/fuzz1351-na-model.R (1.43.0)。 | R: e1071 |
| D0709 | 1.11.0 | `isoMDS` | `isoMDS` は MASS の最適化と同じです (1.47.0 から)。Kruskal の stress に対する `reltol` = `tol`、`abstol` 0.01 の optim の BFGS で、不一致度は非類似度の順の単調回帰、勾配はそれを固定して求めます (R が表示する経過は、その stress に対する `optim(method = "BFGS")` のものと 1 行ずつ同じです)。stress 0.01 (百分率) は完全な当てはめとみなされ、R は stress がそれを下回ってから 1〜2 歩で止まります (同点の非類似度がある 3 × 3 の格子では 0.0038、小さな 1 次元の例では 0.0048)。rStats.js も同じ所で止まります (1.47.0 より前は 0 まで進み、`eurodist` を厳しい許容で回すと R が 5.883548 で止まる所を 5.883535 まで進みました)。配置の距離が 0 のとき (例えば同じ値が 2 つある 1 次元の初期値) は勾配が定まらないので、R と同じく動かずに初期値を返します。experiments/w147/w3/34-isomds-bfgs.R、34d-isomds-abstol.R。 | R: MASS |
| D1401 | 1.38.0 | quick-transfer の段が落ち着かない k-means | (`kmeans`、`classIntervals`、1.38.0): 点が非常に近い (大きさの 1e-14 しか離れていない)と、丸めで点が行ったり来たりします。R はその段の 50 n 歩で全体を打ち切り、ifault 4 と警告 "Quick-TRANSfer stage steps exceeded maximum (= 50 n)" を返します。rStats.js も同じです。ただ、どこで止まるかは最後のビットで決まるので、クラスター (classInt のbclust では後の乱数の状態も) が違うことがあります。 | R: classInt |

<a id="matched-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0813 | 1.20.0 | `ets` | 短い系列は R と同じ: `ets` は n ≤ m で季節を落とし、n ≤ (パラメタの数) + 4 の模型は尤度を使わず簡単な初期値で当てはめます。`autoArima` は季節の次数を n / (3m) までにし、4 点未満では AIC を使い、定数や多項式の系列には完全な当てはめ (sigma2 = 0) を返します。`hw` は m + 3 点を要します。R が NA の予測 (2 周期未満での ets の季節の簡単な当てはめ) や NaN の統計量 (3〜5 点の terasvirta と white、3 点の pp、共線な列の po) を返すところは、rStats.js ではエラーです。 | R: R 本体 |
| D1443 | 1.47.0 | decompose・thetaf・pp.test の系列の端の欠測 | (`decompose`・`thetaf`・`ppTest`、1.43.0。1.47.0 から R と同じ): R の decompose は先頭と末尾の欠測を受け付け (移動平均を通じて伝わり、季節の図の平均からは除かれる)、内部の欠測では止まります ("time series contains internal NAs")。forecast の thetaf は季節の周期がなければ欠測値のまま計算し (ets はフィルタで飛ばし、傾きはその値を除き、警告 "1 missing value deleted" を出す。末尾の欠測では予測値は短くした系列と同じで、区間は違う)、季節の周期があると止まります ("missing values in object")。tseries の pp.test は末尾の欠測 1 つを受け付け (回帰はその行を除き、n − 1・分散の割る数・det(X'X) の n はそれを含む長さ)、ほかでは止まります ("missing value where TRUE/FALSE needed")。1.47.0 から rStats.js も同じです (1e-13 まで一致。thetaf は R の最適化の精度 1e-5 まで)。以前はこれらの関数で欠測値を拒んでいました (D0812)。thetaf の下で R の ets が失敗する所 (最初の値が欠測: "No model able to be fitted") では rStats.js は当てはめます (D1242)。experiments/fuzz1351-na-ts.R (1.43.0)、experiments/w147/w1num2/03-end-missing.R、experiments/w147/w1num2/03b-thetaf-alpha.R (1.47.0)。 | R: forecast, tseries |
| D1555 | 1.48.0 | 短い系列での nsdiffs と ocsb.test の遅れの選択 | (`nsdiffs`、`ocsbTest`、1.48.0、forecast 9.1.0): B10d で解消しました。forecast は遅れを共通の標本で比べ、残差の自由度のない遅れは基準が -Inf になって選ばれ、その当てはめは "Model did not reach a solution" で止まります (周期 4 の 13 個の値: nsdiffs は警告して季節の差分を 0 にします)。rStats.js も同じです (experiments/w148/b10d/01-ocsb-aic-short.txt)。値が少なすぎるときの R のほかのエラーは ts() と回帰の内部から出ます ("invalid time series parameters specified (1)"、"subscript out of bounds")。rStats.js は何がいけないかを伝えます。 | R: forecast; R の誤り: 誤りではない |
| D1557 | 1.48.0 | 欠測値のある乗法誤差の ets の対数尤度 | (`ets`; 1.48.0): forecast の ets (9.0.2 も 9.1.0 も) は乗法誤差の模型の対数尤度で、欠測の時点ごとに log\|mu_t\| を数えます (平方和の項の n に欠測の時点を数えるのと同じ: D0812)。R の推定値で、R の値から観測された時点だけの値を引くと、欠測の時点の R の当てはめ値の -log にちょうどなります (experiments/w148/a1/03-ets-na-91.txt の設計した6 つの当てはめのすべて)。1.48.0 から rStats.js は両方を R と同じく数えます (test/etsMissing.test.ts)。1.47.0 は log\|mu_t\| の和だけから欠測の時点を除いていたので、乗法の模型の基準が R と違い、欠測値のある系列で加法と乗法の模型の選択が系列の尺度によっていました (標準化した当てはめの基準と元の基準の差が、2 種類の模型で別の定数になっていました)。 | R: forecast |

<a id="matched-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0596 |  | `qr` の既定のピボット選択 | 列を左から右へ処理します。残りのノルムが元のノルム × tol より小さい列 (元のノルムが 0 なら常に) は右端へ移し、移した列も順番が来れば変換します。rank = min(列数 − 移した列数, 行数)。 |  |
| D0597 |  | `qrFitted`、`qrResid` | k = 0 では y をそのまま返します。1 行の行列の残差は 0 です。 |  |
| D0598 |  | `qrX` | `ncol` の既定値は min(行数, 列数) です。ピボットで列が入れ替わっている場合、列数より小さい `ncol` はエラーです。max(行数, 列数) を超える `ncol` もエラーです (R は 0 の列を足します。X の列でも直交補空間の列でもありません)。`ncol` 0 は R と同じく空の行列です。 |  |
| D0599 |  | `qrSolve` | rank = min(行数, 列数) でなければエラーです。横長の行列では使わない係数は 0 です。`b` を省略できるのは正方行列のときだけです。 |  |
| D0600 |  | `qr(x, { lapack: true })` | `qraux` (tau) は R と同じく反射ごとに 1 つ、min(行数, 列数) 個です。rank は常に min(行数, 列数) で、`qrFitted` と `qrResid` は例外を投げます。NaN や Inf を含む行列も拒否しません (R も意味のない値を返します。値が R と一致する必要はありません)。厳密な計算では 2 つの列がピボットとして同点になる場合 (例: `cbind(a, b, a + b, b)`)、どちらが先になるかは R でもここでも丸めで決まります。参照実装の LAPACK 3.12.1 に従い、R の選択は BLAS とプラットフォームによります (R 4.6.2 でもaarch64 と x86_64 で異なります)。rank、\|diag R\|、Q R P' = X はこの選択によりません。 |  |
| D0601 |  | `kappa` | 既定 (`exact: false`) では、QR 分解の R (横長の行列は転置した後) に LINPACK の`dtrco` の推定を適用します。`norm: "I"` では、R と同じく転置行列の同じ三角部分を使います。`triangular` は `method: "direct"` のときだけ効き、そのときも `dtrco` を使います。R と同じく、三角行列を通すこれらの推定では、無限大ノルムを使うのは `norm: "I"` (`"i"` ではない) のときだけで、ほかのノルムはすべて 1 ノルムになります。ノルムを置き換えたという R の警告は報告しません。特異行列の正確な`kappa` は Inf です。 | R: Exact |
| D0602 |  | `norm` | `type` は 1 文字でなければなりません ("One" はエラー)。`type: "2"` は、行列が NaN を含めば NaN を返し、Inf を含めば例外を投げます。 |  |
| D0603 |  | `eigen` | sum\|A − Aᵀ\| / sum\|A\| ≤ 100ε のとき行列を対称とみなし (`isSymmetric` と同じ)、その場合は下三角だけを使います。一般行列では固有値を絶対値の大きい順に返し、同じ値は元の順序を保ちます(共役のうち虚部が正のものが先)。 |  |

<a id="matched-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0608 |  | 関数は数を受け取る普通の JS の関数 | (`integrate`・`optimize`・`uniroot`)、または配列を受け取る関数 (`grad`・`jacobian`・`hessian`) です。R の `...` にあたる追加の引数はクロージャで渡します。`ode` の `func(t, y, parms)` は導関数を配列で返し (deSolve の `list(dy)`)、結果は行 `[t, y1, y2, ...]`の配列です。 | R: deSolve |
| D0609 |  | 関数の値が R と同じなら、結果も末尾のビットまで R と一致します | R と JS で関数の値が末尾のビットで違うとき (R の `sum` は long double で足す。`exp`・`log`・`sin`・`cos` は別のライブラリ)、`integrate` の誤差の見積もりは数 % まで、平らな最適点は 1e-14 程度、数値微分は相対 1e-9 まで動きます (差分商は関数の丸めを \|f\| / h 倍にする)。 | 記述統計; R: R 本体 |
| D0610 |  | `uniroot` | は区間を広げなかったとき `initIt` を NaN (R の NA) で返します。`maxiter` に達したときはR と同じく `iter` が `maxiter` で、`warnings` に R の `_NOT_ converged in N iterations` が入ります (1.34.0 より前は警告しませんでした)。 | R: R 本体 |
| D0611 |  | `optimize` | は、R と同じく、関数の値の NaN と +Inf を最大の double、-Inf を最小の double として探します。R の警告 ("NA/NaN replaced by maximum positive value" など) は出しません。`objective` はその点の関数の値そのものです (R と同じく NaN や -Inf)。 | R: R 本体 |
| D1508 | 1.47.0 | nlm の ndigit | (`nlm`; 1.47.0、R と同じ): ndigit は整数です (小数は 0 の方向に切り捨て)。0 は R のエラー "minimization function has no good digits in nlm"、負の値は 15 桁を意味します (−1、−2、−100 での R の結果は 15 のもの)。1.47.0 より前の rStats.js は与えられた値をそのまま使っていました (ndigit 0 では刻み 1 の差分)。experiments/w147/w3/04b-nlm-ndigit2.R。 | R: R 本体 |
| D1510 | 1.47.0 | f が逆の向きに動いた所での constrOptim の停止と value | (`constrOptim`; 1.47.0、R と同じ): 収束していない外側の反復ごとに新しい点での f を前の点での f と比べ、障壁の向きに逆らって動いた所 (mu > 0 の最小化では増加、mu < 0 では減少、最大化では逆) でループを止め、convergence 11 と "Objective function increased (decreased) at outer iteration i" を返します (mu 0 では判定なし)。value は par で評価した f です (以前は障壁つきの目的関数から障壁を引いたもので、1e-3 の障壁の隣の 1e-300 の f を失っていた)。1.47.0 より前の rStats.js はそこで続け (mu < 0 では別の点へ)、0 を返していました。experiments/w147/w3/03-constroptim.R、03b-constroptim-value.R。 |  |

<a id="matched-formulas"></a>

### 式

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0835 | 1.22.0 |  | R と同じもの: 当てはめで呼び出しが無限大を作るとエラー (rStats.js のメッセージは変数を示します: `NA/NaN/Inf in 'x': the variable 'log(x)' has infinite values`)、NaN はその行を除いて警告 `NaNs produced`。`Surv()` の status の 0/1 (または 1/2) 以外の値は欠測にして、R と同じ警告 `Invalid status value, converted to NA` を出します。 | R: R 本体 |

<a id="unsupported"></a>

## 対応していないもの

rStats.js にない R の機能。

<a id="unsupported-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0899 | 1.29.0 | `psmirnov` | `psmirnov` と `qsmirnov` は `simulate` と `B` を提供します (モンテカルロ法で、`rsmirnov` と同じ方法で乱数を生成します。`simulate` は `exact` より優先されます)。`qsmirnov` は 1.48.0 から `exact = false` を提供します。シミュレーションによる下側の裾は、R と同じく、m n D の尺度で `q` から 1e-7 を引いた値より小さい統計量を数えます。 |  |

<a id="unsupported-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0612 | 1.48.0 |  | `r` 関数のベクトルの `n` (R はその長さを乱数の個数とします。ここでは `n` は数です)。2026-12-22 の決定で「対応しない」として閉じました。`r` 関数は 1.48.0 から分布の引数を使い回し、`d`・`p`・`q` 関数も 1.48.0 から使い回します (`pnorm(x, { mean: [0, 10], sd: [1, 2, 3] })`)。 |  |
| D0613 | 1.48.0 | `RNGkind` | 正規乱数の `Ahrens-Dieter` の種類と、一様乱数・正規乱数の `user-supplied` の種類 (`RNGkind()` のほかの種類は 1.48.0 から提供しています: Wichmann-Hill、Marsaglia-Multicarry、Super-Duper、Knuth-TAOCP、Knuth-TAOCP-2002、Box-Muller、Kinderman-Ramage)。 |  |
| D1588 | 1.48.0 |  | `rnegbin(n, mu, theta)` には既定値がありません。R の `mu = n` と `theta = runif(n)` (形状を先に乱数で作る) は提供せず、両方の引数が必要です。R と同じく、すべてのガンマ変量を作ってから、すべての Poisson 変量を作ります。 | R: R 本体 |

<a id="unsupported-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1565 | 1.48.0 | データフレームとベクトル・行列を組み合わせた `cor`・`cov` | : R の `cor(d, v)` や `cor(m, d)` は、データフレームとベクトルまたは行列を一緒に受け付け、結果のデータフレームの側にだけ名前を付けます (もう一方の名前は NULL で、`[,1]` と表示されます)。rStats.js はデータフレーム同士 (`cor(d)`・`cor(d1, d2)`: 名前つきの行列) か配列同士を受け付け、組み合わせは受け付けません: TypeError ("give 'x' and 'y' both as data frames, or neither") になります。ベクトルは 1 列のデータフレームにして渡します(`cor(d, { v })`)。experiments/w148/b9/02-cor-dataframe.txt。 | 検定; R: R 本体 |

<a id="unsupported-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0617 |  | `lmer` | `lmer`: lme4 2.0 の共分散の構造 (`diag()`・`cs()`・`ar1()` の項)。lme4 の `profile()` のオブジェクトそのもの (プロファイルの区間は method profile の `confintLmer`。`simulate`・`confint`・`bootMer` は `simulateLmer`・`confintLmer`・`bootMerLmer`)。`verbose` と `devFunOnly`。1.48.0 からは `weights`、`offset` (と `offset()` の項)、`subset`、`start`、`control` は `lmer` のオプションです (`na.action` は 1.43.0 からの `naAction`)。lmerTest の Kenward-Roger 法は `ddf: "Kenward-Roger"`、`ranova`・`ls_means`・`step` は `ranova`・`lsMeans`・`lmerStep` です。 | 線形代数, 線形モデルと分散分析, 混合モデル, モデル選択; R: lme4, lmerTest |
| D0618 |  | `glmer` | `glmer`: quasi 族 (lme4 にもない)。Gamma・逆ガウス・gaussian の当てはめの分散パラメータのプロファイル (D0674。`simulate`・`confint`・`profile` は `simulateGlmer`・`confintGlmer`・`bootMerGlmer` にあります)。セミパラメトリック・ブートストラップ (lme4: "questionable for GLMMs")。`verbose` と `devFunOnly`。`nlmer` ([ROADMAP.ja.md](../../ROADMAP.ja.md) を参照してください)。1.48.0 からは `subset`・`control`・`mustart`・`etastart` は `glmer` のオプションです (`na.action` は 1.43.0 からの `naAction`、θ と固定効果の `start` は前からあります)。 | 線形モデルと分散分析, 混合モデル; R: lme4 |

<a id="unsupported-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0614 |  |  | Fisher の `hybrid` と `workspace`、および正確な区間をともなう Wilcoxon の `digits.rank` (`digitsRank` は、検定と漸近区間の順位を丸めます。1.48.0。R の、丸めた順位の正確な区間は、見つけられなかった規則で端点を選びます。experiments/w148/b2/08)。Kendall の一致数の計算は、64 個の観測値から O(n log n) です (1.48.0)。 | R: R 本体 |

<a id="unsupported-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0891 | 1.28.0 |  | 提供していないもの: 複数の項をもつ aov の当てはめに対する DescTools の ScheffeTest (`which`)、α = 0.01 の Williams の検定 (PMCMRplus にもありません)、power.williams.test、pROC の logcondens による平滑化、プロットそのもの。(pROC の Venkatraman 検定、平滑化した曲線、多クラスの曲線、ci.coords は 1.35.0 で追加しました: D1067、D1068。ci.se、ci.sp、ci.thresholds、coords と ci.coords の入力の sensitivity・specificity、および fitdistr による平滑化は 1.48.0 で追加しました: D1584)。 | R: DescTools, PMCMRplus, pROC |

<a id="unsupported-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0622 |  | `omega` | `omega`: minres 以外の因子抽出法、oblimin 以外の回転、`n.iter` (ブートストラップの区間)、`poly = TRUE`。 |  |

<a id="unsupported-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1589 | 1.48.0 | `simulateGlm` | `simulateGlm` は Gamma と逆ガウスの分布族 (R はその応答を `MASS::gamma.shape` などのパッケージで生成します) と quasi 系の分布族を提供しません。2 列の応答の二項の当てはめは、R が 2 列 (成功数と失敗数) を返すところで成功の比率を返します。Poisson と負の二項の分布族の事前の重みは、R と同じく結果に警告を出したうえで無視されます。 | R: MASS |

<a id="unsupported-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0862 | 1.48.0 | 見送ったもの | 柔軟なリンク (Aranda-Ordaz、log-gamma: リンクがパラメータ lambda を当てはめ、clmm、predict、emmeans に持ち込むことになるため)、`convergence()` の列 `Cor.Dec` と `Sig.Dig` (clmConvergence は推定値、標準誤差、勾配、Newton の誤差、Hessian の固有値、当てはめのメッセージを返します。2 つの列は 1e-13 程度の予測誤差を丸めたもので、R の出力された値からは導けませんでした)、`clm2`・`clmm2`、clmm の尺度効果と名義効果 (R の clmm にもありません)。`slice()` は 1.48.0 から `clmSlice` として提供します (R の slice.clm: 各推定値の周りで、ヘッセ行列の対角成分の平方根の逆数 (条件付き標準誤差) の `lambda` の格子上での対数尤度と、その 2 次近似)。`convergence()` は `clmConvergence` として提供します。 | R: emmeans, ordinal |

<a id="unsupported-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1591 | 1.47.0 | `glmer` の極端な応答または事前の重み | (`glmer`、1.48.0): 応答が中央値の 100 倍のとき (逆ガウス分布で平方根リンクまたは対数リンク)、事前の重み 1e8 のとき (gaussian で平方根リンクまたは logit リンク、Gamma で cloglog リンクまたは logit リンク)、あるいは分離したデータの 5 行のとき、変量効果の最頻値への反復 (または θ についての最小化) は 500 ステップで終わらず (または境界で終わり)、rStats.js は誤りで止まります ("pwrssUpdate did not converge in (maxit) iterations ..."、"the minimisation of the deviance did not converge")。lme4 はそこで値を返します。ほとんどの場合は使えない値です (固定効果が 1e16 付近、基準が -1.7e9、または θ の初期値)。少数の場合は妥当な当てはめになります (1 付近の値の中で 123.6 という応答の逆ガウス分布で平方根リンク: 基準 237.9)。rStats.js は、それら少数の当てはめは行いません (観測情報量による Newton ステップが必要で、Fisher のステップは 1 ステップあたり 1e-3 の減少を伴って振動します)。極端な行を除くか、重みを 5 にすると当てはめられます。 | R: lme4 |

<a id="unsupported-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0621 |  | `coxph` | `coxph`: exact 法の残差のうち martingale・deviance・partial 以外 (R にもありません)、`coxZph`、`ties = "exact"` の frailty 項。frailty 項または `tt()` 項のある当てはめの martingale・deviance・Schoenfeld・scaled Schoenfeld・partial 残差 (1.48.0 からは、ほかの当てはめの分は `coxphResiduals`。score・dfbeta・dfbetas 残差は 1.35.0 から)。`concordance` の `timewt`・`ymin`・`ymax`・`cvar`、計数過程の当てはめの `concordance` (`concordance` 自体は分散とともに 1.48.0 からあります)。(計数過程データ、`tt()` 項、式の `offset()`、1.48.0 からは `ties = "exact"` はサポートされています。`offset()` 項のある当てはめの `survfitCoxph`、および `offset()` と frailty または `tt()` 項の併用はエラーです。曲線には各プロファイルの offset が必要になるためです。) |  |
| D1017 | 1.34.1 | `offset()` 項のある当てはめへの `survfitCoxph` | エラーです (曲線には各プロファイルの offset が要ります)。`coxph` で `offset()` と frailty・`tt()` 項を一緒に使うこともエラーです (1.34.1。それまでは offset を無視していました)。 | R: survival |
| D1493 | 1.46.0 | frailty() や tt() の項と一緒の coxph の `id`、`id` でクラスター化した fit への `survfitCoxph` | : `coxph` の式の形は survival の `coxph(..., id = id)` と同じく `id` を受けます (`nId` と、使った行の中で 2 つ以上のイベントを持つ id があるときの id ごとのロバスト分散。experiments/levels146/09-fixes/02-coxph-id.txt・03-coxph-id-rule.txt)。ただし frailty() やtt() の項とは一緒に使えず、`survfitCoxph` は id でロバスト分散になった fit を、クラスターと同じく受けません (D0834)。どちらもエラーで知らせます。R はどちらも当てはめます (照合していません)。 | R: survival |

<a id="unsupported-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0816 | 1.20.0 | `netmeasures` | 図。`netmeasures` の平均経路長と最小並列性 (直接のエビデンスの割合だけを返します)。`supsmu` は同じ x を別の点として扱います (R は重複のない x を返します)。 | 平滑化; R: R 本体 |
| D0884 | 1.27.0 | `confintRma` | 提供しないもの: rma.mv の `cvvc = "varcov"`、rma.glmm のほかの当てはめパッケージ、1 つ抜きと累積の分析の `transf` 引数、プロットそのもの。(推定量 PMM、GENQ、GENQM、`weights`、rma.mv の `R`・`Rscale`、空間・CAR・GEN の構造と `sparse`、robust の clubSandwich (CR2)、vcalc の `time2`・`rvars`、rma.glmm の試験的な尺度 RR・RD・PLN・PR は 1.35.0 で追加 (D1055〜D1066)。`confintRma` の type "HT"、rma.mv の `cvvc` と `dist = "gcd"`、rma.mh と rma.peto の leave1out と cumul は 1.48.0 で追加 (D1586、D1587)。) |  |

<a id="unsupported-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1111 | 1.35.1 | 応答の数より残差の自由度が少ない多変量 lm の emmeans | : rStats.js の多変量の当てはめは manova のもので、フルランクの残差が必要です。R の lm(cbind()) はグリッドを返します。 | R: emmeans |
| D1113 | 1.35.1 | 空のセルが by の変数の中に因子を入れ子にする場合の by つきの同時検定 | (`jointTests`、1.35.1): rStats.js は止まります ("'by' is not supported with nested factors")。R は表を返します。入れ子の因子のグループ化の因子で by を取ると (y ~ B + B:A、by B)、R はほかの項と、グループごとの (confounded) の行を返します。その F (0.583 と 1.801。rStats.js の B:A は 0.582 と 1.801、最初のグループの p は 0.4550 に対して 0.4554) は入れ子の項そのものの値ではありません。入れ子の因子そのもので by を取ると R はエラーです。未解明です (実験 1 回、experiments/w148/b5/08-joint-by-nested.txt)。R の零空間の基底の問題として残しています (D1048 を参照)。 | R: R 本体 |
| D1230 | 1.35.1 | 他の因子の中にネストした因子として残す共変量 | (covKeep を使う `emmeans`、1.35.1): emmeans は x が A:B の中にネストしていること (各値が 1 つのセルに入る) を検出し、各セル自身の値で平均します。rStats.js はすべての値で平均します (3.1946 に対して 3.1453)。1.48.0 の B5: `emmeans(fit, ~ A * B, covKeep = ["x"])` と lm の `~ A` で、同じグリッドが R と一致します (test/emmeansCovKeepNested.test.ts、experiments/w148/b5/07-covkeep-nested.txt)。emmip の検証の場合 (test/fuzz1351-plot-emmip.test.ts) だけが異なり、そこ以外では再現していません。 | R: emmeans |
| D0843 | 1.48.0 | 未提供 | `fac.reduce` (R の、平均化した因子の線形関数の行を減らす関数)、`weights = "show.levels"` (R は平均化した組み合わせの表を出力し、グリッドではなくデータフレームを返す)、`contr` (R はグリッドと対比の list を返す。`contrast` を使ってください)。`cov.reduce` の式は 1.48.0 から提供します (`covReduce: { z: "z ~ B" }`: 共変量は、グリッドの各行での回帰により予測されます。R の片側式や "median" のような関数名の指定は、R でもエラーです。experiments/w148/b5/05-d0843.txt、06-covreduce-values.txt)。(同等性検定、ネスト、`exclude`/`include` は 1.24.0 で追加しました。`bias.adjust`、反事実、両側の指定、`mult.levs`、同時検定の `(confounded)` の行、`plot(emm, comparisons = TRUE)` の比較の矢印 (`emmPlotData` の `comparisons`) は 1.35.0 で追加しました: D1044 から D1049。) 多変量の応答は manova の当てはめです (rStats.js の lm には行列の応答がありません)。1.34.1 から、推定できない部分を含む項は、推定できる部分で検定します (注 `e`、R と同じ)。 | 描画用のデータ; R: R 本体 |
| D1541 | 1.48.0 | 交互作用の対比、`simple` と `combine` | : `interaction` と合わせた `exclude` と `include` は、emmeans と同じく各変数自身の水準に適用されます (変数の水準を超える位置、または水準のどれでもないラベルは、その変数をそのままにします。どこにもない位置やラベルはエラーです)。変数の集合のリストとしての `simple` (`[["A", "B"], "C"]`、R の `list(c("A", "B"), "C")`) は、すべての部分のグリッドを返します。これは `simple = "each"` と同じです (R ではグリッドのリスト)。`combine: true` は 1 つの族にします (R の rbind: すべての行にわたる `adjust` (既定は bonferroni)。`by` の群はありません)。`simple = "each"` は、各変数の単純対比をまとめた 1 つのグリッドを与えます。これは emmeans が返すグリッドのリストを data frame にしたものに当たります。すべての部分の `by` の列があり、部分が持たない列には "." が入ります。各部分の族と調整も含みます。一部の部分だけの注記は "The following messages apply only to some rows:" の後に続きます。R がこの data frame を表示するのと同じです (その要約には注記が残りません)。`simple = "all"` は emmeans が文書化していませんが、グリッドの変数ではない名前と同じくエラーです (R ではすべての変数で分け、"(nothing)" の行の表になります)。exclude・include により変数の水準が 2 つ未満になる場合はエラーです (R は行を返しません)。experiments/w148/b5/01-interaction-exclude.txt、03-simple-list.txt、04-simple-list-values.txt。 | R: emmeans |

<a id="unsupported-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0732 | 1.13.0 |  | 計画は `svydesign(ids = ~1, weights)` のみです (クラスター、層、有限母集団補正はありません)。共変量は行列で与えます (式は使えません)。quasi 系の分布族は 1.48.0 から使えます。AIC は与えません (R では NA になります)。 | R: R 本体 |
| D1174 | 1.35.1 | weightit のリンク | : method cbps はリンク logit・probit・cauchit・cloglog を受け付けます (後の 2 つは 1.48.0 から)。ipt は logit のみを受け付け、WeightIt は cauchit と cloglog も受け付けます (その重みはリンクに従います)。 | R: WeightIt |

<a id="unsupported-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1213 | 1.35.1 | mjca の lambda が "JCA" | (`mjca`, 1.35.1): 同時対応分析 (Burt 行列の非対角ブロックの反復による当てはめ) は使えません。ca パッケージが当てはめます。 | R: ca |

<a id="unsupported-plot-data"></a>

### 描画用のデータ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0827 | 1.21.0 |  | 提供しないもの: 描画そのもの、`plot.lm` のパネル 4 と 6、survminer の表、R のヒューリスティックによるラベル配置です。 | R: R 本体 |

<a id="unsupported-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0615 |  | `kappa` | `kappa`: 複素行列、および `EISPACK = TRUE` / `LINPACK = TRUE` (`inv_z` は `invZ`、1.48.0)。 |  |

<a id="unsupported-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0619 |  | `grad` | numDeriv の複素数ステップ法 (`method = "complex"`。複素数の引数を受け取る関数が要る) と、`grad`・`jacobian` の `side` 引数。 | R: numDeriv |
| D0620 |  | `ode` | deSolve の適応刻みの解法 (`lsoda`、`ode45` など)。`ode` は固定刻みの `euler`・`rk2`・`rk4` です。 | R: deSolve |

<a id="unsupported-formulas"></a>

### 式

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0834 | 1.22.0 | 対応しないもの | クラスターのある Cox の当てはめからの `survfit` (層と計数過程のデータは 1.48.0 から対応しています。層の変数を含む newdata と、1 人ごとの `id` の曲線には対応しません)、offset のない当てはめでの `offset()` (lmer、rlm、rq、multinom、betareg、tobit、manova: エラーでそう伝えます)、`aggregate()` の中の呼び出し、バッククォートで囲んだ名前、[モデル式](formulas.md) に挙げた以外の関数。(`survreg` の `cluster()` は、ロバスト分散とともに 1.48.0 から対応しています。) | 生存時間解析; R: betareg |

<a id="unsupported-general"></a>

### 全般 (ライブラリ全体)

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0911 | 1.30.0 |  | 含めていないもの: smooth.spline の keep.stuff・auxM、同じ x のある cv = TRUE の厳密な一致 (平らな基準で Brent の経路が R と分かれる)、図としての scatter.smooth (その曲線は loessSmooth)、図の関数、疎な出力。 |  |
| D0921 | 1.31.0 |  | 含めていないもの: nlm の print.level と、段での解析的なヘッセ行列の利用 (勾配だけ受け付ける)。nlminb の step.min・step.max・sing.tol・xf.tol・scale.init・diff.g (受け付けるが効かない)。mle のベクトルの母数・update・plot。複素数の係数の polyroot。 |  |
| D0934 | 1.32.0 |  | 含めていないもの: 2 次元以上の配列の fft、convolve の複素数の入力、複数の系列の spec.ar と StructTS、arima の当てはめの tsSmooth (R にも方法がない)、KalmanLike の nit >= 1、図そのもの (spectrum・cpgram・tsdiag)。 |  |
| D0944 | 1.33.0 |  | 含めていないもの: 複数の応答の ppr (`ww`)、rfree1way の `offset`、interpSpline の式の方法、図。 |  |

<a id="note"></a>

## 補足

背景の説明で、それ自体は違いではない。

<a id="note-distributions"></a>

### 確率分布

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0115 |  | 非心度が巨大 (1e13 以上) で分位点から遠い `pchisq` と `pf` | **R:** 0 と 1 で正しい (ただし、そのような分布の中心付近では R は収束しない)<br>**rStats.js:** 0 と 1 (Chernoff の上界で判定)。中心付近は対象外 |  |

<a id="note-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1144 | 1.35.1 | tol が 1e-8 未満のときの、ほぼ特異な Sigma に対する mvrnorm の検査 | (`mvrnorm`, 1.35.1): 1e-17 程度の固有値の符号で決まり、R の LAPACK と rStats.js とでは丸めが異なるため、一方が受け入れる Sigma を他方が拒否することがあります。 |  |

<a id="note-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1189 | 1.35.1 | 丸めの範囲で管理図の中心にある規格限界 | (`processCapability`, 1.35.1): 指標は数 ulp の差なので異なります (1e294 付近の等しい値の qcc の中心は、その値より 1 ulp 上です。rStats.js の 0 に対して、その Cp_u は −3.8e275)。 | R: qcc |

<a id="note-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0993 | 1.34.0 | 分離した群 (または各群 1 観測) の free1way | 推定値は無限大で、R も rStats.js も任意の大きな値で止まります (試験のケースで 47.6 と 50.1。R は "NA/NaN function evaluation"、rStats.js は独自の警告)。2 観測では R の Hessian が特異になり失敗します ("system is exactly singular")。 | R: free1way |
| D1308 | 1.35.1 | 標準偏差が 1e-6 または数単位で、値が 1e8 のデータ | (`lmInfluence`、`glmInfluence`、`tsumTOST` などすべて, 1.35.1): 計画行列、残差、平均の丸めが倍精度の限界にあり、R の QR と long double の和と、rStats.js とでは丸めが異なります (どちらも t は −0.49908 ですが、厳密な値は −0.48245)。 | 一般化線形モデル, 線形モデルと分散分析 |

<a id="note-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1331 | 1.35.1 | 正定値でない相関行列の omega | (`omega`, 1.35.1): 観測数が項目数より少ないとき、psych は行列を平滑化し、その minres の当てはめはそこで定まりません。R の値は rStats.js の値と 1e-5 から 1e-2 異なり、R 独自の注記と警告が出ます。 | R: psych |

<a id="note-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0517 |  | テストでの R との比較 | よく当てはまるモデルの残差は y − mu で桁落ちするので、max(\|y\|, \|mu\|) (残差の種類ごとに同じ倍率をかけたもの) に対する相対誤差で比べます。逸脱度残差と逸脱度は y/mu の対数の丸めに対して、0 に近い線形予測子は \|x_j b_j\| の和に対して比べます。これを超えて R と 1e-12 より大きく違うのは 3 種類です。完全分離と準完全分離では推定値が無限遠にあり、係数は反復が止まった位置の値です (4e-11 まで一致し、重み exp(−\|eta\|) とそれに依存する量、たとえば hat 値は 1.5e-9 まで)。境界で止まり、平均が値域の端から 1e-8 以内にある当てはめ (mu が 1 に近い log リンクの二項分布、mu が0 に近い identity リンクの Poisson) では、その平均は桁落ちの結果で、eps とその条件数の積までしか決まりません (3.9e-14 の平均に依存する標準誤差で最大 7.3e-4)。gaussian の完全な当てはめの AIC は、丸め誤差だけの逸脱度の n log です。 |  |
| D0894 | 1.29.0 | glm の影響診断は R 4.6 の定義 | 作業残差と重み (`weighted.residuals`) による lm の式、rstudent はピアソン残差から、二項とポアソンでは dfbetas・dffits・rstudent で sigma(i) = 1、covratio の t は重み付き作業残差から。R の以前の版は Williams の尤度残差を使っていました。 |  |

<a id="note-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0986 | 1.34.0 | 一意でない分位点回帰の解 | (どちらも "Solution may be nonunique"): 単体法は最適な集合の別の頂点で止まることがあります (目的関数の値は同じ)。3 点の nid の tau − h (1/3 未満) での再当てはめで R は (0.5, 0.7)、rStats.js は (−0.7, 1.3) で止まり、そのため n = 3 の `rqSummary` の切片の標準誤差は R と違います。 | R: quantreg |
| D0999 | 1.34.0 | "n non-positive fis" の数 | (`se: "nid"`) は、両方の再当てはめ (tau − h と tau + h) が同じ点を通る行の分だけ R と違うことがあります。その行の当てはめの差は厳密には 0、double では ±1e-17 ほどで、R は丸めの符号しだいで数えたり数えなかったりします。rStats.js は厳密な値どおり数えます。密度、したがって標準誤差は一致します。 | R: quantreg |
| D1194 | 1.35.1 | 1e8 付近で差が約 1 の共変量の能力 | (`btAbilities`、`qvcalc`; 1.35.1): 対比の分散 V_ii + V_jj − 2V_ij は、V_ii が約 1e16 var(β) で、どちらでも桁落ちします。qvcalc は 1 つが正でないと停止し、rStats.js は同じ桁落ちの値を返します。 | R: qvcalc |
| D1280 | 1.35.1 | 両方が途中で止まる mle | (`mle`, 1.35.1): maxit で同じ点で止まった場合、そこは最小値ではなく、そこでの数値ヘッセ行列は 1e-3 の範囲でしか一致しません。広がりが 2e-6 付近で 95.367 の標本では、対数尺度での最小値は平方和の丸めまでしか決まらず、2 つの BFGS の実行は 5e-5 離れて止まります。 |  |
| D1405 | 1.41.1 | 値が約 1e±300 に達するデータ | (`princomp`、`cancor`、`cmdscale`、`glmnet`、`polr`、`rlm`、複数の予測変数の `loess`、`arima` など、`experiments/scalesilent-classes.txt` の O の関数 (一覧の時点で 50), 1.41.1): データの 2 乗和や高次の冪が倍精度の範囲を出て、エラーなしに NaN、0 または Infinity を返すことがあります。同じデータを 2^±250 (約 1e±75) に尺度を変えれば正しい値になり、R もおおむね同じ挙動です (関数ごとには確かめていません)。`naiveBayes`、`polySpline`、`predict.spline`、`convolve`、`rma.mv` では、そこでは真の値そのものが範囲を出ます。これらは直していません (実用で効く修正だけをしています): そのようなデータは、分析の前に 1 に近い単位などへ尺度を変えてください。ほかの 43 関数は、そこではエラーで止まります。 1.49.2 からは、lm の影響度の関数と予測変数 1 つの `loess` (x について。y が 1e156 付近では `s` と標準誤差があふれます) はそこでも正確です。 | 多変量解析, 平滑化, 時系列; R: glmnet |
| D1561 | 1.48.0 | 別名の共変量がある当てはめでの clm の収束のメッセージ | (`clm` と、その当てはめの emmeans の格子; 1.48.0): x が定数、1e8 と小さな差、1e±300 付近 (別名) のとき、当てはめのメッセージのコードと 2 行目 ("(1) Hessian is numerically singular: parameters are not uniquely determined" に "In addition: Absolute and relative convergence criteria were met" がつくかどうか、R の "(-1) Model failed to converge ...") はそれぞれの最適化の道筋によります。推定できる部分の推定値と描画のデータは同じです (test/fuzz1351-plot-emmip.test.ts、1.47.0 の UNRESOLVED-plot-2 の例)。 | R: emmeans |
| D1608 | 1.49.2 | 同順位のあるデータの `rq` の "br" | : 複数の頂点の良さが同じでないとき、rStats.js は R の単体法と違う頂点を返すことがあります。損失が R より大きくなることはありません。 頂点が最適かどうかは、年とその 2 乗のようにほとんど平行な列でも確かめます。 | R: parallel |

<a id="note-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1090 | 1.35.1 | coxme で無限大に向かう係数 | (部分尤度が固定効果について単調な場合。たとえば 1 の対象者が全員ほかより先にイベントを起こす 2 値の共変量; 1.35.1): どちらも警告 "Loglik converged before variable j ; coefficient may be infinite." つきで当てはめを返し、積分部分尤度は一致しますが、その係数を別の点で止める (R は対数尤度の相対変化が 1e-8 を下回ったところ) ので、係数、その分散、線形予測子、罰則付き尤度は異なります。どちらも推定値ではありません。1.35.1 より前は `coxme` はそこで "the penalized information is numerically singular" で停止しました。 | R: coxme |
| D1551 | 1.47.0 | 残差の自由度が 1 の REML | (`lmer`; 1.47.0): n − p = 1 では sigma について最大化した REML の基準が theta によりません (1 つの残差の対比の分散 sigma^2 (1 + theta^2 ...) を 2 つのパラメータが分け合う) ので、どの theta も最適で、theta・sigma・固定効果は定まりません。固定効果 6 個の 7 行 (乱数入力の照合の case 269) では theta 0 から 100 まで基準は5.232278068816875 です。lme4 は "Hessian is numerically singular: parameters are not uniquely determined" とともにtheta 1.93 で止まり、rStats.js は 1 (初期値) で止まり、1.48.0 からは警告 "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, ..." を出します (前は警告なし)。どちらの当てはめも同じく正当で、そこから計算した平均と対比が違います。experiments/w147/w3/40-lmer-269-ridge.R。 | R: lme4 |
| D1572 | 1.47.0 | 水準が 1 つのグループ化因子 | (`control: { "check.nlev.gtr.1": "warning" }` または `"ignore"` の `lmer`; 1.48.0): その水準のランダム切片は固定効果の切片と同じなので、REML の基準は θ によりません (log(1 + nθ²) と log det R_X'R_X が打ち消し合う)。lme4 は特異な当てはめのメッセージとともに θ 0 で止まり、rStats.js はメッセージなしで初期値 1 で止まります。固定効果・σ・基準は同じです (experiments/w148/b3/09-control-checks.txt)。ML では基準が θ とともに増えるので、どちらも 0 で止まります。 | R: lme4 |

<a id="note-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0987 | 1.34.0 | 上に有界でない尤度 | (`tobit`・`survreg` で非打ち切りが 1 つ、ほかは片側の打ち切り): どちらも "Ran out of iterations and did not converge" と警告します。R は 30 回反復し、rStats.js は Newton の一歩が作れない所で止まるので、推定値 (止まった所) は違います。 | 回帰; R: AER, survival |
| D1362 | 1.35.1 | マーカーが症例を分離するときの時間依存 AUC の同時バンド | (`timeROCConfint`, 1.35.1): AUC が 1 または 0 の時点では標準誤差は丸めを除いて 0 なので、バンドの分位点 C.alpha は比 0/0 をとり、どちらでも丸めの雑音になります (R では 2.84、rStats.js では 7.32)。またすべての標準誤差がちょうど 0 のとき、R は停止します ("missing values and NaN's not allowed if 'na.rm' is FALSE")。 | R: R 本体 |

<a id="note-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1345 | 1.35.1 | データで定まらない rma.mv の当てはめ | (`rmaMv`、`profileRmaMv`、`confintRmaMv`; 1.35.1): 同じ研究に 2 つの内側の項があると、尤度はそれらの間の分割について平坦になり (rho が −0.9 から 0.276 まで同じ対数尤度)、推定値と区間は各最適化のものです。外れ値があると、CS モデルの尤度は rho = −1/(J − 1) 付近で、両方の当てはめが達する最大値より急に上がることがあり (両方とも同じ局所最大)、プロファイルの再当てはめがその尾根に達するかどうかで上限が異なります。 |  |
| D1349 | 1.35.1 | netleague の −0.00 | (`netleague`, 1.35.1): 0 に丸められる推定値は、一方では "-0.00"、他方では "0.00" です (1e-17 付近の差の符号)。 |  |
| D1519 | 1.47.0 | 標本分散よりはるかに大きな固定成分の rma.mv | (`rmaMv`; 1.47.0): 標本分散が固定成分の 2^−40 倍のとき (推定値 1e−7・分散 1e−14 に σ² 0.05〜2、<code>~ 1 &#124; study</code> または既知の相関行列)、M = V + Z G Z′ は Z G Z′ の階数に近く (条件数は約 1e15)、標準誤差と対数尤度は両方とも丸めの雑音です。厳密な有理数の計算では標準誤差は 0.7071068 (R 0.7068480、rStats.js 0.7074091)、ML の対数尤度は 105.27277 (R 105.27046、rStats.js 105.26752)、相関行列の例では 0.1839555 (R 0.1839603、rStats.js 0.1839661) です。そこではどちらも 3〜4 桁より先は正しくありません。experiments/w147/w3/c19-metamv-exact.py。 |  |

<a id="note-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1543 | 1.47.0 | クラスで平均したクラスの確率 | (`mode: "prob"` の順序のある当てはめの `emmeans`; 1.47.0): その平均はちょうど 1/K で、標準誤差は丸めの残りです。R は 0、rStats.js は 1e-10 程度か、残りが負のとき NaN です。 | R: emmeans, ordinal |

<a id="note-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1175 | 1.35.1 | 退化した重み付け | (`weightit`, 1.35.1): R 自身の最適化が収束しない、スコアが 0 または 1 に達する、または重みがすべて等しい場合、境界でのスコアは各最適化がどこで止まるかによります (rStats.js は条件を Newton 法で解きます)。また R は最適化の警告を加えます (rootSolve の dgefa と steady-state)。 | R: R 本体 |

<a id="note-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1204 | 1.35.1 | すべての行が 1e-4 ラジアン以内で 1 つの方向を向く負荷量の varimax | (`varimax`, 1.35.1): 基準は丸めの範囲で平坦で (項が打ち消し合う)、回転が定まらず、R と rStats.js の反復は別の回転で終わります。 | R: R 本体 |
| D1207 | 1.35.1 | データで定まらない方向 | (`prcomp`、`cancor`、`ca`、`mjca`; 1.35.1): ほぼ等しいまたは 0 の特異値の座標、1e8 のオフセットがある表 (度数の 1e-8 の独立からのずれ)、丸めで 0 の正準相関、または等しい 2 つの正準相関: rStats.js は各次元の摂動の上界 (自身のギャップに対する最初の特異値の 1e-8 倍または 1e-14 倍) の範囲で R と一致し、方向がまったく定まらない (ある対の中の任意の回転) ときは係数が異なります。 | 線形代数; R: ca |
| D1210 | 1.35.1 | 群内の自由度が変数の数以下の lda | (`lda`、CV も含む; 1.35.1): 群内共分散が特異またはほぼ特異で、R の当てはめ (その共線性の警告、CV の NaN の事後確率) と rStats.js の ("appear to be constant within groups") は異なります。 | R: R 本体 |
| D1535 | 1.47.0 | 経路が丸めで決まる isoMDS | (`isoMDS`; 1.47.0): データによっては (1e8 のずれの近くの点と外れ値、同点の非類似度、p = 0.5)、isoMDS の BFGS の経路が stress の計算の最後の桁で変わります。同じ初期値から R の isoMDS と、同じ stress を R で書いた `optim(method = "BFGS")` は 15〜25 回の反復の後に分かれ (乱数入力の照合の case 176 で 50 回後に 0.4095 と 0.5784、case 129 で 0.00578 と 0.00687)、rStats.js の結果も初期値を 1 + 2^−50 倍するとそれと同じほど動きます (case 176 で 0.317 と 0.709)。そこでの値は R でも rStats.js でも丸めの雑音です。experiments/w147/w3/34b-isomds-p.R、34c-isomds-early.R、34d-isomds-abstol.R。 | R: MASS |

<a id="note-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0972 | 1.34.0 | 季節系列での `tsoutliers` と `tsclean` | forecast と同じく、ロバストな MSTL の季節性の強さ 1 − Var(残差) / Var(データ − 傾向) が 0.6 以上のときだけ季節調整し、未満のときは系列をそのまま平滑化します (1.34.1 から。それまで rStats.js は常に季節調整し、R が正しく外れ値としない点まで外れ値としていました: USAccDeaths の 10・40・41 月を変えた系列では強さが 0.41〜0.50)。まだ分からないこと: 10 月と 40 月を外れ値としたときの置換値が R と相対 7e-8 と 8.3e-6 違います (10・40・41 月なら 1e-12 で一致)。同じ系列に欠測を入れた `tsclean` (`replaceMissing: false`) は R と相対 3.3e-3 違います。 | R: forecast |
| D0995 | 1.34.0 | 定数の系列の `boxCoxLambda` (`method: "loglik"`) | 残差平方和は丸めの残りなので、格子上の最大は偶然です (R は −0.6、rStats.js は −0.8)。 | R: forecast |
| D1202 | 1.35.1 | sammon または isoMDS の完全な当てはめ | : R のストレスはその丸めです (rStats.js が 0 のところで 1e-14)。配置は 1e-6 まで一致します。 | R: R 本体 |
| D1235 | 1.35.1 | 1e8 に 1e-5 の差を加えた系列 | (`arima`、`forecastArima`、`stlm` とそのほか, 1.35.1): 水準の丸め (1.5e-8) がイノベーションの目に見える部分になるので、どちらの尤度も粗く、当てはめが異なります (残差が 5 % 異なり、対数尤度が 238.048 と 238.039)。または R の arima0 が系を特異と判定します。 | R: R 本体 |
| D1240 | 1.35.1 | 1e300 付近の定数系列の分解 | (`stl`、`mstl`; 1.35.1): 季節成分と残りの成分は、どちらでも丸めの雑音です (1e294 の値のそばで 2.2e278 と 4.5e278)。 |  |
| D1241 | 1.35.1 | 5 個以下の値での ets と、基準がほぼ並ぶモデル | (`ets`, 1.35.1): きれいな短い系列では、R と rStats.js は同じモデル、警告、予測を返します (設計した 192 回の呼び出しのうち 162 回)。トレンドのある 2 つの値 (二乗誤差は谷に沿って最小で、各最適化がその谷の別の点で止まる: sigma² は等しく、alpha と beta は等しくない)、および m < n < 2m 個の値での AAA (R は開始パラメータを保ち、sigma² は NaN、予測は NA) では異なります。2 つのモデルの基準の差が相対で 1e-4 未満のとき、選択は最適化の最後の桁によります。 |  |
| D1699 | 1.49.2 | `naKalman` | (StructTS を使う imputeTS の `na_kalman`、1.49.2): 扱い方は imputeTS の出力から求めました。値は最適化の許容の範囲で一致します (比べた例で 3e-7)。季節のある系列 (BSM) は R の StructTS とだけ比べました。観測値がすべて等しい系列は、その値で埋めます。 | R: imputeTS |

<a id="note-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0906 | 1.30.0 | x の同じ値が繰り返されるときの loess の補間面 | 1.49.3 までは、x の同じ値が多い所やセルが小さい所 (floor(n span cell) <= 3、例えば span 0.3 の cars) で補間のセルが R と違い、当てはめも違いました (その例で 0.8、乱数のデータで最大で y の範囲の 23%)。1.50.0 からセルは R と同じです。乱数で作った 8,993 通りの x ですべて一致し、3,449 件の当てはめは y の範囲の 1e-13 (family `"symmetric"` では 2e-7) 以内で一致します。 | R: R 本体 |

<a id="note-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1154 | 1.35.1 | 線形代数の端での丸め | (`kappa`、`rcond`、`solve`、`lu`、`crossprod` と積; 1.35.1): 数値的に特異な行列 (1e15 以上) の条件数は、どちらでも丸めの雑音です (どちらも 1/eps より大きいと特異とします)。厳密に特異な行列の消去がちょうど 0 で終わるか、したがって R の警告 "exactly singular" が出るかは、更新の丸めによります (R の BLAS。rStats.js のピボットは、成分が 4e300 のとき 1.5e284 のような丸め誤差になることがあります)。積の和がオーバーフローするとき、Inf になるか NaN (Inf − Inf) になるかは、和をとる順序によります。数値的に階数が落ちた行列の QR (`qr`、`qrQty`; 1.47.0) では、階数とピボットは R と同じでも、階数より後の列は 0 の列の丸めの誤差なので、その Householder ベクトル (`qr`、`qraux`、階数より後の Q'y の行) が異なります。experiments/w147/w3/09-qr-scaled.R。 | R: R 本体 |

<a id="note-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1172 | 1.35.1 | 1e-300 付近の値の関数での求根 | (`uniroot`, 1.35.1): Brent の放物線の歩みにおける差の積は非正規化数または 0 になるので、経路はその丸めに従います。R と rStats.js は、指定した tol 以内の点で停止します。 |  |

<a id="appendix-a"></a>

## 付録 A: 補足と参照

表に組み直す前 (2026-11-30 まで) のこのページで項目の間にあった補足を、元の節とともに載せます: 参照した R のパッケージと版、詳細のファイル、前後の項目にかかる規則。

| 元の節 | 補足 |
|---|---|
| R が不正確で、rStats.js のほうが真値に近い場合 | テストケースが R と一致しないときは、Rmpfr (256〜1300 ビット) または gmp (厳密な有理数) で計算した高精度の参照値と比べます。rStats.js が参照値と一致すれば、そのケースは「R より正確」として合格します。 |
| R が不正確で、rStats.js のほうが真値に近い場合 › 特殊関数 | これらの比較に使う値は Rmpfr ではなく mpmath (100〜800 桁) で計算しています。 |
| R が不正確で、rStats.js のほうが真値に近い場合 › R にない分布 | R 側の参照は extraDistr (invgamma・kumar・pareto・triang・laplace)、R のベータ分布の関数 (arcsine)、R で書いた閉じた形 (`distSummary`) です。rStats.js の値は mpmath の 50 桁の値と一致します (`scripts/mpmath/extradist.py`、`scripts/mpmath/distsummary.py`)。 |
| 意図的な違い › 分布 | 離散分布の分布関数は、P[X ≤ q] を q 以下の最大の整数 k の P[X ≤ k] とします。整数からmin(1e-7, 1e-9 max(1, \|q\|)) 以内の q はその整数とみなします (計算で作った 2.9999999999999996 は 3)。q < 100 では、これは`dpois`・`dgeom`・`dnbinom`・`dhyper`・`dwilcox`・`dsignrank` が x を整数かどうか判定する規則と同じです。q ≥ 100 では幅をR と同じ 1e-7 にとどめ、1000 − 5e-7 のような q を整数とみなしません (`ppois(1000 - 5e-7, 1000)` は R と同じく P[X ≤ 999])。それ以外の q はfloor(q) です。R は floor の前に 1e-7 を足すため、分布関数が整数の 1e-7 手前で段を上がり、密度関数と食い違います。変わるのは整数から 1e-7 以内の q だけです (R 4.5 の `psignrank` は q + 1e-7 を最も近い整数に丸めたため、小数部分が 0.5 以上のすべての q が変わりました。Issue #145・#146。R 4.6 は floor です)。以前の版では `pbinom` のfloor(q + 1e-7) を R と同じ処理として残しましたが、正しい値と密度関数との一致のためにこの判断を改めました。 |
| 意図的な違い › 分布 | 非常に平坦な `qnbinom` のケース (size = 1e-10、p = 1 − 1e-10 など) では、p の丸め幅に数十個の整数が含まれるため、答えが R と数十ずれることがあります。どちらの答えも、分布関数が p から 16ε 以内にあることを確認しています。 |
| 意図的な違い › 分布 | R の `dgeom` と `dnbinom` は、\|x − round(x)\| > 1e-9 max(1, \|x\|) のとき x を整数でないとみなします。rStats.js の `dpois` と `dbinom` は 1e-7 のしきい値を使うため、整数の近くで R と異なる可能性があります(未検証)。 |
| 意図的な違い › 回帰: polr・rlm・nls | 仕様の根拠は [polr](../../oracle/polr-behaviour.md)、[rlm](../../oracle/rlm-behaviour.md)、[nls](../../oracle/nls-behaviour.md) の「rStats.js's choices」にあります。 |
| 意図的な違い › 回帰: rq・geeglm・glmnet | 仕様の根拠は [rq](../../oracle/rq-behaviour.md)、[geeglm](../../oracle/gee-behaviour.md)、[glmnet](../../oracle/glmnet-behaviour.md) の「rStats.js's choices」にあります。以下の範囲と違いは、そこでの最終決定に従います。 |
| R に合わせた動作 | これらは R のドキュメントと観察した出力から決めました (特殊関数は R のソースも参照)。間違えやすいので載せています。 |
| R に合わせた動作 › 特殊関数 | 既定では R と同じ値を返し、`{ rCompatible: false }` を渡すと数学的な値を返します。 |
| 試験デザインの標本サイズと検出力 | 照合先は epiR 3.0.0、exact2x2 1.7.0、powerSurvEpi 0.1.5、clinfun 1.1.6 です。詳細は[oracle/samplesize-behaviour.md](../../oracle/samplesize-behaviour.md) の「rStats.js's choices」にあります。 |
| メタアナリシス | 照合先は metafor 5.2.1 です。詳細は [oracle/meta-behaviour.md](../../oracle/meta-behaviour.md) にあります。 |
| 混合モデルの confint と simulate | 照合先は lme4 2.0-6 です。詳細は [oracle/mixedconfint-behaviour.md](../../oracle/mixedconfint-behaviour.md) と[oracle/mixedsimulate-behaviour.md](../../oracle/mixedsimulate-behaviour.md) にあります。 |
| 小さな検定: Tamhane の T2・Page の検定・Grubbs の検定 | 照合先は PMCMRplus と outliers です。各関数の詳細と決定は[oracle/tamhane-behaviour.md](../../oracle/tamhane-behaviour.md)、[oracle/page-behaviour.md](../../oracle/page-behaviour.md)、[oracle/grubbs-behaviour.md](../../oracle/grubbs-behaviour.md) にあります。 |
| 多変量解析: manova・lda・cancor | 照合先は R の stats と MASS です。詳細と決定は[oracle/manova-behaviour.md](../../oracle/manova-behaviour.md)、[oracle/lda-behaviour.md](../../oracle/lda-behaviour.md)、[oracle/cancor-behaviour.md](../../oracle/cancor-behaviour.md) にあります。 |
| クラスタ分析と古典的多次元尺度法: dist・hclust・kmeans・cmdscale | 照合先は R の `stats` です。実装の決定は[oracle/dist-behaviour.md](../../oracle/dist-behaviour.md)、[oracle/hclust-behaviour.md](../../oracle/hclust-behaviour.md)、[oracle/kmeans-behaviour.md](../../oracle/kmeans-behaviour.md)、[oracle/cmdscale-behaviour.md](../../oracle/cmdscale-behaviour.md) にあります。 |
| 時系列とメタ分析 (1.20.0) | 基準は stats 4.6.2、forecast 9.0.2、tseries、urca、meta、netmeta 3.7.0 (x86_64 の R) です。詳細は[oracle/tsmeta-behaviour.md](../../oracle/tsmeta-behaviour.md) の「Departures from R」にあります。 |
| 描画用のデータ (1.21.0) | R は図を描画しますが、rStats.js は R のプロットが描画する値を返します (別の入口 `/plot`。[結果の描画](plotting.md) を参照)。その基礎となる統計量は `/descriptive` と `/tests` にあります。 |
| モデル式 (1.22.0) | 式の中の呼び出しです ([モデル式](formulas.md) を参照)。R 4.6.2 と照合した動きは[oracle/formula-behaviour.md](../../oracle/formula-behaviour.md) にあります。 |
| 推定周辺平均 (1.23.0) | `/emmeans` の関数 ([分析の手引き 2](guide/02-models-and-means.md) を参照)。R 4.6.2 の emmeans 2.0.4・pbkrtest・lmerTest と照合した挙動は [oracle/emmeans-behaviour.md](../../oracle/emmeans-behaviour.md) にあります。 |
| 推定周辺平均の続き (1.24.0) | 同等性の検定・入れ子の因子・`exclude`/`include`。R 4.6.2 の emmeans 2.0.4 と照合した挙動は[oracle/emmeans-behaviour.md](../../oracle/emmeans-behaviour.md) の「1.24.0」と[experiments/emmeans124-log.md](../../experiments/emmeans124-log.md) にあります。 |
| 順序のあるモデル (1.25.0) | `/regression` と `/mixed` の `clm`・`clmm` とその関数、clm・clmm・polr の当てはめに対する emmeans、`/plot` の`ordinalProbData` ([分析の手引き 3](guide/03-ordinal-responses.md) を参照)。R 4.6.2 の ordinal 2026.7.26 とemmeans 2.0.4 と照合した挙動は [oracle/ordinal-behaviour.md](../../oracle/ordinal-behaviour.md) と[experiments/ordinal125-log.md](../../experiments/ordinal125-log.md) にあります。 |
| 生存時間解析の続き (1.26.0) | `/mixed` の `coxme` とその関数、`coxph` の式の frailty 項・tt 項・層との交互作用、`/tests` の `survSplit`・`tmerge`・`tmergeCounts`、`/plot` の `survTableData`・`coxphForestData`、coxph・coxme の当てはめに対する emmeans ([分析の手引き 4](guide/04-survival.md) を参照)。R 4.6.2 の coxme 2.2.22・survival・emmeans と照合した挙動は[oracle/survival126-behaviour.md](../../oracle/survival126-behaviour.md) と[experiments/survival126-log.md](../../experiments/survival126-log.md) にあります。 |
| メタ分析の続き (1.27.0) | `/tests` の `rmaMh`、`rmaPeto`、`rmaGlmm`、`rmaMv` と `profileRmaMv`・`confintRmaMv`・`predictRmaMv`・`robustRma`・`vcalc`、`ranktest`、`/emmeans` の `emmprep`、`/plot` の `labbePlotData`・`baujatPlotData` と forestPlotData の metaforの当てはめ ([手引き 5](guide/05-meta-analysis.md) も参照)。metafor 5.2.1・meta 8.5.0・lme4・BiasedUrn (R 4.6.2) と照合した挙動は [oracle/meta127-behaviour.md](../../oracle/meta127-behaviour.md) と[experiments/meta127-log.md](../../experiments/meta127-log.md) にあります。 |
| 検定の残り (1.28.0) | `/tests` の `kwAllPairsConoverTest`・`kwManyOneConoverTest`・`kwAllPairsNemenyiTest`・`frdAllPairsConoverTest`・`frdAllPairsNemenyiTest`・`frdManyOneNemenyiTest`・`williamsTest`・`shirleyWilliamsTest`・`scheffeTest`・`scheffePostHoc`・`kendallW`・`varRoc`・`covRoc`・`powerRocTest` と、`ciAuc`・`rocTest` の部分 AUC と座標の検定、`/plot` の`blandAltmanPlotData`・`qccPlotData`・`cusumPlotData`・`ewmaPlotData` ([手引き 6](guide/06-posthoc-agreement-diagnosis.md)も参照)。PMCMRplus 1.9.12・irr 0.85・DescTools 0.99.60・pROC 1.19.1 (R 4.6.2) と照合した振る舞いは[oracle/tests128-behaviour.md](../../oracle/tests128-behaviour.md) と [experiments/tests128-log.md](../../experiments/tests128-log.md)にあります。 |
| R 本体の統計 (小さくてよく使うもの) (1.29.0) | `/tests` の `lmInfluence`・`lmDfbeta`・`lmDfbetas`・`lmDffits`・`lmCovratio`・`lmInfluenceMeasures`・glm の同じもの・`glmRstudent`、`/descriptive` の `xtabs`・`ftable`・`addmargins`・`propTable`・`marginTable`、`/multivariate` の `mahalanobis`・`covWt`・`cov2cor`・`princomp`・`varimax`・`promax`、`/distributions` の `psmirnov`・`qsmirnov`・`rsmirnov`・`pbirthday`・`qbirthday`・`rWishart`。R 4.6.2 と照合した振る舞いは [oracle/core129-behaviour.md](../../oracle/core129-behaviour.md) と[experiments/core129-log.md](../../experiments/core129-log.md) にあります。 |
| 平滑化 (1.30.0) | 新しい入口 `/smoothing` の `runmed`・`smoothEnds`・`tukeySmooth` (R の `smooth`)・`ksmooth`・`isoreg`・`smoothSpline` と`predictSmoothSpline`・`nknotsSmspl`、`loess` と `predictLoess`・`anovaLoess`・`loessSmooth`、`supsmu` (`wt` と `periodic` つき)。R 4.6.2 と照合した振る舞いは [oracle/smooth130-behaviour.md](../../oracle/smooth130-behaviour.md) と[experiments/smooth130-log.md](../../experiments/smooth130-log.md) にあります。 |
| 最適化と尤度 (1.31.0) | `/numerics` の `nlm`・`nlminb`・`constrOptim`・`polyroot`、`/regression` の `mle` と `mleSummary`・`mleProfile`・`mleConfint`、`getInitial` と自己開始モデル (`SSlogis` など)。R 4.6.2 と照合した振る舞いは [oracle/optim131-behaviour.md](../../oracle/optim131-behaviour.md) と[experiments/optim131-log.md](../../experiments/optim131-log.md) にあります。 |
| スペクトル・核・状態空間モデル (1.32.0) | `/timeseries` の `fft`・`mvfft`・`nextn`・`convolve`、核 (`kernel`・`kernapply` など)、`specTaper`・`specPgram`・`spectrum`・`cpgram`・`specAr` (拡張)、`armaAcf`・`armaToMa`・`acf2Ar`・`arimaSim`・`makeArima`、Kalman の関数、`structTS`・`tsSmooth`・`tsdiag`。R 4.6.2 と照合した振る舞いは [oracle/ts132-behaviour.md](../../oracle/ts132-behaviour.md) と[experiments/ts132-log.md](../../experiments/ts132-log.md) にあります。 |
| スプライン・ANOVA の補助・free1way・medpolish・line (1.33.0) | `/smoothing`: splines パッケージ (`bs`・`ns`・`splineDesign`・`interpSpline`・`periodicSpline`・`backSpline` など)。`/regression`: `proj`・`modelTables`・`seContrast`・`replications`・`alias`・`dummyCoef`・`line`。`/tests`: `free1way` と `free1waySummary`・`free1wayConfint`。`/descriptive`: `medpolish`。R 4.6.2 と照合した振る舞いは [oracle/rest133-behaviour.md](../../oracle/rest133-behaviour.md) と[experiments/rest133-log.md](../../experiments/rest133-log.md) にあります。 |

<a id="appendix-b"></a>

## 付録 B: 例

表のセルに入らないコードで、項目から参照されるもの。

<a id="example-b1"></a>

### B1 (D0398)

```ts
[0, 1, 2].map((m) => pnorm(1.96, { mean: m }));         // R: pnorm(1.96, mean = c(0, 1, 2))
setSeed(1);
[0, 10, 100].map((m) => rnorm(1, { mean: m })[0]);      // R: set.seed(1); rnorm(3, mean = c(0, 10, 100))
// [-0.6264538107423324, 10.183643324222082, 99.16437138758995]
```
