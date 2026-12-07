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

- [R の誤り](#r-bug) (102)
- [R が失敗し、rStats.js は値を返す場合](#r-fails) (369)
- [R が不正確で、rStats.js のほうが真値に近い場合](#r-inaccurate) (214)
- [意図的な違い](#design-choice) (574)
- [R に合わせた挙動](#matched) (47)
- [対応していないもの](#unsupported) (33)
- [補足](#note) (31)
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
| D0220 |  | `qhyper(1 - 1e-15, 1e4, 1e5, 5000)` | **R:** 5000<br>**rStats.js:** 617 (定義どおり) | R の誤り: 確定; 報告: R028 |
| D0359 |  | `pbeta(-1, 0, 2)`、`pbeta(-1, 0, 0)` (形状が無限大のときも) | **R:** 1、0.5。点質量を q <= 0 より先に判定するので、台より左で分布関数が正になる<br>**rStats.js:** 0 | R の誤り: 確定; 報告: R036 |
| D0898 | 1.29.0 | psmirnov の log.p | rStats.js は正確な確率の対数を返します (0 のところは -Inf)。R は確率が 0 になる q > 0 が 1 つでもあると、「computation of exact probability failed, returning Monte Carlo approximation」と警告して、ベクトル全体を乱数による近似(B = 2000、種で変わる) に置き換えます (log(0) を失敗とみなすため)。 | R の誤り: 疑い; 報告: R046 |
| D0989 | 1.34.0 | `qbeta(p, 0, 0, lower.tail = FALSE)` | (Beta(0, 0): 0 と 1 に 1/2 ずつ): R は下側の答えを返します (p = 0.25 で 0)。rStats.js は上側の分位点を返します (p = 0.25 で 1、p > 1/2 で 0)。 | R: R 本体; R の誤り: 確定; 報告: R036 |
| D1003 | 1.34.1 | psmirnov(exact = FALSE, lower.tail = FALSE) | R は z = √(m n / (m + n)) q が 2.4 以上で 0 を返します (Kolmogorov の極限は z = 2.4 で 2.0e-5、z = 3 で 3.0e-8)。同じ z で `ks.test` の漸近 p 値は極限どおりで、z = 2.2 以下では R の上側確率も正しい値です。rStats.js は極限を返します。 | R: R 本体; R の誤り: 疑い |
| D1121 | 1.35.1 | `pbirthday` | (未訳) **pbirthday with a non-integer number of classes and more people than classes** (`pbirthday`, 1.35.1): R's product 1 − Π(1 − i/c) runs through negative factors and gives Inf (pbirthday(691805, classes = 365.5)); rStats.js gives 1 (a coincidence is certain). | R: R 本体; R の誤り: 疑い |

<a id="r-bug-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1190 | 1.35.1 | `ocCurves` | (未訳) **OC curves of attribute charts with a lower limit that is not an integer** (`ocCurves`, 1.35.1): qcc's beta is P(X ≤ UCL) − P(X ≤ LCL − 1) at fractional limits, so it counts floor(LCL) as in control: a count the chart signals (4 below LCL 4.33) is counted as not detected (beta 0.0159 for 0.00257 at p = 0.05, n = 20); rStats.js's in-control counts are ceiling(LCL) to floor(UCL). | R: qcc; R の誤り: 疑い |

<a id="r-bug-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0261 |  | 値に "\r" を含む複数キー、または `NA` と文字列 "NA" での `merge()` | **R:** 異なるキーの行が結合される (キーを "\r" で連結するため)<br>**rStats.js:** 等しいキーだけを結合 | R の誤り: 確定; 報告: R031 |

<a id="r-bug-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0068 |  | epiR のオッズ比のスコア区間 (`epi.2by2` の `OR.strata.score`) | **R:** 推定値の 1.1 倍 (または 1/1.1 倍) から 0.1% 刻みで進むので、大きな表では区間がちょうど [est/1.1, 1.1 est] になる ([[1000, 2000], [3000, 4000]] で [0.60606, 0.73333]、真値は [0.60962, 0.72905])<br>**rStats.js:** `oddsRatio(method = "score")`: 統計量の根 | R: epiR; R の誤り: 確定; 報告: R016 |
| D0071 |  | Exact の両側 `"square"` の Boschloo 検定 | **R:** 棄却域を Barnard の凸性で補うが、両側の統計量はこの性質を持たない。20/60 対 9/25 では Fisher の p 値が 1 の表 (6, 2) と (54, 23) が棄却域に入り、p 値が 0.785614 でなく 0.785623<br>**rStats.js:** 棄却域を表ごとに判定する | R: Exact; R の誤り: 確定; 報告: R017 |
| D0078 |  | `wilcox.test(x, conf.int = TRUE)` (1 標本または対応あり) の正確法で、同順位かゼロがある場合 (R 4.6 の条件付き区間) | **R:** 下端を P(V > v) <= alpha' で棄却する (狭義の裾。2 標本の区間は P(W >= w))。そのため下端が Walsh 平均 1 つ分高く、-Inf にはならない。また最初や最後の Walsh 平均にある端の裾を 0 と報告する: `x = c(1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30)` で `mu = 0.5` (ゼロが 1 つ) は 0.9609375 の [1.19, 2.37]。データに同順位はなく、古典的な区間は [1.165, 2.37]。`c(1, 2, 2, 3)` は水準 1 の [1, Inf]<br>**rStats.js:** 下端を P(V >= v) で決め、端の裾はそこで棄却した確率: 同順位のないデータでは古典的な区間 (0.9609375 の [1.165, 2.37])、`c(1, 2, 2, 3)` では (-Inf, Inf)。水準は達成された値 (テストで両方の規則を正確な数え上げと比べる) | R: R 本体; R の誤り: 確定 |
| D0079 |  | `wilcox.test(x, y, conf.int = TRUE)` の正確法で、同順位がある場合 (R 4.6 の条件付き区間) | **R:** 最初や最後の差にある端の裾を 0 と報告し、水準を過大にする: `wilcox.test(c(1, 2, 3), c(3, 4, 5), conf.int = TRUE, alternative = "greater", conf.level = 0.92)` は水準 1 の [-4, Inf]<br>**rStats.js:** 端は同じで、その外で棄却した確率を裾とする (-4 より下では P(W >= 9) = 1/20): 水準 0.95 (テストで両方の規則を正確な数え上げと比べる) | R: R 本体; R の誤り: 確定; 報告: R018 |
| D0086 |  | 同順位の p 値がある dunn.test の段階的な調整 (`holm`、`hs`、`hochberg`、`bh`、`by`) | **R:** 同順位を比較の順に順位付けし、同じ p 値に違う調整値が付く (`holm` で 1、0.828、0.414)。群のラベルを付け替えると変わる<br>**rStats.js:** 同順位の組には、停止規則が判定に使う組の最初の順位を付ける。並び順によらず同じ値で、判定は同じ。同順位がなければ dunn.test と同じ | R: dunn.test; R の誤り: 確定; 報告: R020 |
| D0134 |  | nortest の `pearson.test` で、`pnorm` が 1 に丸まる値 (平均より約 8.3 sd 以上大きい外れ値) がある場合 | **R:** その値は k + 1 番目の区間になり、`tabulate` が捨てる。計数の合計が n より小さくなる (0 が 99 個と 1e6 で 1176.13)<br>**rStats.js:** 最後の区間に数える: 1174.26 | R: nortest; R の誤り: 確定; 報告: R025 |
| D0242 |  | タイがあり `exact` を指定しない (または `TRUE`) `ansari.test(conf.int = TRUE)` | **R:** エラー "object 'cint' not found" (両方の標本が 50 未満だと R は正確な方法の分岐に入り、タイがあると区間を飛ばす)<br>**rStats.js:** 正規近似の区間と推定値 (`exact: false` と同じ)。警告は R が止まる前の 2 つ ("cannot compute exact p-value with ties"、"cannot compute exact confidence interval with ties"。R 4.6 より前は "intervals") | R: R 本体; R の誤り: 確定; 報告: R010 |
| D0244 |  | `ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE)` (正確な方法で、標本の比 x / y >= 0 がない: x がすべて 0 の片側、y がすべてその反対側) | **R:** 警告 "cannot compute confidence set, returning NA" のあと、エラー "object 'absigma' not found"<br>**rStats.js:** 区間の端と推定値は NaN。警告は "cannot compute confidence set, returning NA"。統計量と p 値は R が止まる前に計算するものと同じ | R: R 本体; R の誤り: 確定; 報告: R010 |
| D0262 |  | `JonckheereTerpstraTest` (DescTools) の両側 p 値 | **R:** 1 を超えることがある<br>**rStats.js:** 最大 1 | R: DescTools; R の誤り: 確定; 報告: R015 |
| D0263 |  | R 4.6 での `JonckheereTerpstraTest` (DescTools 0.99.60) の正確な p 値 | **R:** 負になる。同順位のない 6 個ずつの 3 群 (デモの例 more-tests の `x`) で -1.727。R 4.5.2 では 9.3277404228e-7<br>**rStats.js:** 正確な p 値 9.327740420177e-7。R 4.6.2 の clinfun の `jonckheere.test` と同じ | R: DescTools, clinfun; R の誤り: 確定; 報告: R015 |
| D0280 |  | 欠測値のあるブロック (行) を含む `quade.test(y)`。例: `y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17), c(13,15,18), c(14,16,20))` | **R:** F = 10、df (2, 8)、p = 0.00666。除いたブロックも b に数える (B = ΣS_j^2 / b、(b − 1) B / (A − B)、df (b − 1)(k − 1)) ので、同じデータの `quade.test(y[-3, ])` (F = 25、df (2, 6)、p = 0.00123) と結果が違う。R のバグ (4.5.2 で実行して確認)<br>**rStats.js:** 完全なブロックだけでの検定: F = 25、df (2, 6)、p = 0.00123 (ブロックを除いたデータと同じ) | R: R 本体; R の誤り: 確定; 報告: R032 |
| D0890 | 1.28.0 | pROC | 部分 AUC のブートストラップは、各反復に McClish の補正を線形の写像として当てます (R と同じ)。ciAuc の `median`は pROC の中央の値 (反復の中央値) です (`estimate` は曲線の AUC のまま)。**Obuchowski の分散には A-B の共分散の項を入れます** (pROC の二正規の当てはめ lm(qnorm(sp) ~ qnorm(se)) でのデルタ法の f² V(A) + g² V(B) + 2 f g Cov(A, B))。pROC の varはこの項を落とし、cov は交差項を含むので、pROC では cov(r, r) ≠ var(r) です。rStats.js の varRoc は曲線自身との covRoc (pROC の cov(r, r)) と等しく、pROC の var より約 10 % 小さくなります (実験 8 で 0.004872 と 0.005466)。Obuchowski の分散を使う powerRocTest (パラメータのリスト、`method: "obuchowski"`) の検出力もそれに応じて変わります (実験 9 で pROC の 0.4304に対して 0.5826)。補正した部分 AUC の Obuchowski の分散は補正の分だけ尺度を変えます (pROC は補正前の値を返します)。部分 AUC の powerRocTest は、pROC のヘルプの記述どおり既定でブートストラップを使います (pROC は "DeLong method is not supported for partial AUC" で止まる)。AUC は完全な精度まで解きます (R の uniroot は約 1e−4)。(0, 1) の外の有意水準と負になる差の分散はエラーです (R は 1.68、NaN)。完全な曲線 (対立仮説の下の分散が 0) は 1.34.0 からエラーです (D0992)。 | R: pROC; R の誤り: 確定; 報告: R005 |
| D0943 | 1.33.0 | R の free1way と options(contrasts) | Helmert の対比を全体に設定すると、R の並べ替えの統計量は既定の半分になります (Perm Z 0.752対 1.504)。係数とほかの統計量は変わりません。検定統計量が群の符号化に左右されるべきではありません。rStats.js には全体の対比の設定がありません。 | R: R 本体; R の誤り: 疑い; 報告: R062 |
| D1067 | 1.35.0 | roc.test の対応のない Venkatraman の検定 | (`method: "venkatraman"` の `rocTest`、1.35.0): pROC は症例の割合を (m₁ + m₂)/(N₁ + N₂) でなく (m₁ + m₂)/(2 N₁) でまとめるため、大きさの違う曲線ではどちらを先に渡すかで統計量が変わります (ある 1 組の 2 つの順で 0.1920 と 0.1639。正しい割合ではどちらも 0.1866)。rStats.js は (m₁ + m₂)/(N₁ + N₂) を使います。N₁ = N₂ なら pROC と同じ値です。 | R: pROC; R の誤り: 疑い |
| D1068 | 1.35.0 | 最良の閾値での ci.coords | (`ciCoords`、1.35.0): best.policy = "omit" で pROC は反復の列をずらします (警告 "'drop' argument will be ignored"、特異度の区間 [0.5, 1, 8])。rStats.js はヘルプのとおりその反復を除き、警告 "NA value(s) produced during bootstrap were ignored." を返します。最良の閾値の同順位は coords と同じく厳密に見つけるため、pROC の丸めた基準が同順位を見落とす反復では別の閾値になることがあります ("random" のある件で下限 −0.31 に対して −0.229)。層別しない反復で対照か症例がないものは同じ警告で除きます (pROC は ci.auc と同じく停止します)。 | R: pROC; R の誤り: 疑い |
| D1082 | 1.35.0 | `bootTTOST` | (TOSTER の `boot_t_TOST`、1.35.0) は、各再標本をそれ自身の標準誤差でスチューデント化します (Efron and Tibshirani 1993 のアルゴリズム 16.2。TOSTER の vignette が引くもの)。TOSTER 0.8.6 は各再標本の分散を、その再標本の平均ではなく帰無仮説へずらした平均 (2 標本では x̄* − x̄ + z̄、1 標本と対では x̄* − x̄) のまわりで取るため、どの再標本の分散にも n(x̄ − z̄)²/(n − 1) または n x̄²/(n − 1) が加わります: p 値が 1 標本や対の位置に依存し (0 から遠いと再標本の統計量が 0 へ縮む: 平均 5.5 の 1 標本で限界 5 と 6 なら、試した 4 つの seed のどれでも両方の限界の p 値が 0。同じデータを −5.5 ずらし限界を −0.5 と 0.5 にすると、seed 12、R = 50 で下側の限界の p 値は 0.02)、2 標本では観測の差に依存します。再標本 (TOSTER と同じ方法で抽出し、同じ seed で同じもの)、反復値、区間、t 検定は TOSTER と同じで、違うのは p 値だけです。 | R: TOSTER; R の誤り: 疑い; 報告: R067 |
| D1087 | 1.35.0 | 傾きが数千の大きさの "TS" の mcreg | mcr の既定の準線形のアルゴリズム (methodlarge = TRUE) は、2 点間の傾きの中央値を外すことがあります。20 点で y を 1000 倍すると、190 個の傾きの 95 番目と 96 番目 (1158.043。methodlarge =FALSE もこれ) ではなく 94 番目と 95 番目の平均角の tan (1147.116) を返します。rStats.js は中央値を返します。 | R: mcr; R の誤り: 確定 |
| D1317 | 1.35.1 |  | (未訳) **Paired summary statistics with n1 ≠ n2** (the TOSTER-style tests, 1.35.1): TOSTER's t test uses the smaller n ("Unequal number of pairs; using smallest n") but its standardized difference uses n1 (df 39 against the t test's 19); rStats.js uses the smaller n throughout. | R: TOSTER; R の誤り: 疑い |
| D1328 | 1.35.1 |  | (未訳) **The permutation p-value of the first dose in the step-down trend tests** (1.35.1): PMCMRplus takes min(1, 2 P(Z ≥ z)), 1 for every negative statistic, whatever the alternative; rStats.js gives the two-sided normal p-value 2Φ(−\|z\|) (documented). | R: PMCMRplus; R の誤り: 疑い |
| D1353 | 1.35.1 | `powerRocTest` | (未訳) **The power of two ROC curves with the bootstrap** (`powerRocTest`, 1.35.1): pROC draws one bootstrap only (its next uniform is that after var of the first curve) and its variance of the difference is negative or off (power NaN with "NaNs produced"); rStats.js bootstraps var, var and cov. | R: pROC; R の誤り: 疑い |

<a id="r-bug-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0990 | 1.34.0 | 2 群 (比較 1 つ) の `dunnettTest` と `williamsTest` | PMCMRplus は "subscript out of bounds" で失敗します。rStats.js はその 1 つの比較を返します。 | R: PMCMRplus; R の誤り: 確定; 報告: R063 |

<a id="r-bug-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0658 |  | 同等性の検出力 (`epiSsequb`・`epiSsequc`) | epiR の検出力は負になることがあり (`epi.ssequc(0.3, 0.3, sigma = 0.25, delta = 0.05, n = 40)` で -0.666 など、小さい標本の多く)、比率の版は平均の版の式にも従いません。rStats.js は、2 つの片側検定がどちらも棄却する確率を正規近似で求め、0 未満にはしません。標本サイズは epiR の式 ($z_{1-(1-power)/2}$ を使うもの。R と一致) のままなので、両者は厳密には逆算の関係になりません。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0660 |  | 平均の equality の検出力 (`epiSsequc`、`type: "equality"`) | epiR は内部のエラー (`object 'n.treat' not found`)で止まります。rStats.js は両側の検出力を返します。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0661 |  | 割付が不均等な場合の比率の優越性の検出力 (`epiSssupb`) | epiR の値は、出力から見つけたどの式にも従いません。rStats.js は、2 群の二項分布の分散を使う正規近似の式を使います (epiR の平均の版、および `r = 1` の比率の版と同じ式)。 | R: epiR; R の誤り: 確定; 報告: R038 |
| D0663 |  | `errbound = 0` の `powerPaired2x2` | exact2x2 の値は正確な検出力ではありません (`pb = 0.5`、`pc = 0.3`、`npairs = 40` で 0.2266969。有理数の計算で確かめた正確な値 0.2266975378 より 6.4e-7 小さい)。rStats.js は正確に計算します。正の `errbound` では exact2x2 と同じく不一致の対の数の両端を省き、rStats.js の値は R の値と `errbound`以内で一致します。 pb > pc では errbound = 0 の値は正確な検出力から大きく外れます (pb = 0.3、pc = 0.1 で npairs = 6 のとき 0、17 のとき 0.0422。正確な検出力、pb と pc を入れ替えた R の値、R の errbound = 1e-12 はいずれも 0.000729 と 0.12935。1.35.0 の `ssizePaired2x2` で確認)。 | R: exact2x2; R の誤り: 確定; 報告: R039 |
| D1076 | 1.35.0 | パイロットデータの powerCT と ssizeCT | : powerSurvEpi は対照群の最初の時間の lambda で、その時間の打ち切りを失敗として数えます ((d_1 + c_1) / n_1。以降の時間は Rosner の定義どおり d_i / n_i)。そのため、対照が最初の時間に打ち切られると pC と pE が違います (4 人中イベント 1・打ち切り 1 で 0.25 でなく 0.5)。rStats.js は d_1 / n_1 を使い、ほかの行、delta、イベント表は R と同じです。 | R: powerSurvEpi; R の誤り: 疑い |

<a id="r-bug-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0135 |  | psych の `omega` (minres) で独自因子分散が下限 0.005 に張り付く場合 (Heywood) | **R:** `fa` は L-BFGS-B に、非対角の目的関数ではなく、対角を含めた残差の二乗和の勾配を渡す。2 つの最小は内点では一致するが下限では一致せず、最小より高い点で、多くは convergence 0 で止まる (テストの例では 0.5%〜3.4% 高く、独自因子分散は最大 0.05 ずれる)<br>**rStats.js:** その点から目的関数そのものの勾配で L-BFGS-B を続け (factr 1e3)、最小に届く。下限に張り付かなければ psych と同じビット | R: psych; R の誤り: 調査中; 報告: R026 |
| D0136 |  | 項目の相関行列が特異な場合の psych の `alpha` (同じ項目の重複、ほかの項目の和の項目、項目数が被験者数以上。Issue #468) | **R:** G6 を `smc` から求める。擬似逆行列と [0, 1] への切り詰めで、残りの項目で完全に予測できる項目の SMC が 1 でなく 0 になる。同じ項目 2 つで G6 0.5、a = b と c で 0.712 (R² からは 0.956)、項目数が被験者数より多いと負の値 (以前の rStats.js はエラーで、raw・std の alpha も返さなかった)<br>**rStats.js:** 各 SMC を lm(x_i ~ x_-i) の R² (R の QR、tol 1e-7) で求める。G6 は 1 と 0.956。行列が特異でなければ以前どおり逆行列から求める (psych と同じ値。ただし項目がほぼ従属なときは、psych の `Pinv` が小さい特異値を切り捨てるので違う)。項目数が被験者数以上なら、中心化した項目は高々 n - 1 次元に入るので、どの項目も残りで完全に予測でき、G6 は常に 1 になる (標本の上では正しいが、情報はない) | R: psych; R の誤り: 確定; 報告: R026 |
| D1069 | 1.35.0 | 点の少ない "PaBaLarge" の mcreg | : Passing-Bablok の順位区間が定義されない所で、mcr の階級版は数え上げの外を読み、意味のない限界を返します (4 点で、傾き 0.991 に対して傾きの区間 [-0.566, -0.340])。rStats.js は "PaBa" と同じく -Inf と Inf を警告とともに返します。 | R: mcr; R の誤り: 疑い |

<a id="r-bug-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0893 | 1.29.0 | てこ比が 1 の行 | (観測が 1 つの因子の水準): その sigma(i) は rStats.js では s です。R は残差 0 を削除の公式に入れたsqrt(d / (d - 1)) s を返しますが、その行を除くと係数も 1 つ消え、残差平方和も自由度も変わらないので、除いた残差標準偏差はs です (ヘルプの定義)。ほかの測度は R と同じです (dfbeta・dfbetas は 0 (残差自由度がなければ dfbetas は NaN。1.34.0)、dffits・covratio・rstudent・Cook の距離は NaN、印は R の NA の代わりに `null`)。 | 一般化線形モデル; R: R 本体; R の誤り: 疑い; 報告: R045 |

<a id="r-bug-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0087 |  | IRLS のステップで deviance が増える `glm` (すべての重みが 1000 の binomial の `y ~ x`) | **R:** `glm.fit` はそのステップを受け入れる。deviance は 7564、89255、144175 と進んでそこで止まり、係数 1e15 で「収束」(最大は 4956)<br>**rStats.js:** deviance が相対 epsilon (既定 1e-8) 以上増えるあいだステップを半分にする (glm2 の規則)。重み 1 と同じ最大に届く。警告 "step size truncated due to increasing deviance" | R の誤り: 確定; 報告: R021 |
| D0101 |  | 重み 0 の行がある gaussian `glm` の `AIC` | **R:** Inf。family の `aic` がその行の重みの log(0) を取り、n にも数える<br>**rStats.js:** その行は尤度に入れない (すべての family)。その行を除いた当てはめの AIC と同じ (重み 1, 1, 1, 0 で 5.84) | R の誤り: 確定; 報告: R022 |
| D0102 |  | 残差自由度のない `residuals(glm, "deviance")` | **R:** すべての行で 0。収束していない当てはめでも 0 (deviance 0.34 で残差 0)<br>**rStats.js:** 各行の寄与から計算する。二乗和が deviance になる (収束した飽和モデルでは丸めの残り) | R: R 本体; R の誤り: 確定; 報告: R023 |

<a id="r-bug-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1167 | 1.35.1 | `optim` | (未訳) **Nelder-Mead and CG with maxit 0 or negative** (`optim`, `mle`; 1.35.1): R's par is memory never set (1.36e-312, −1.5e-323, or values left by earlier calls) and its Hessian is taken there; rStats.js takes no step and returns the start, with R's counts, convergence and message. | 数値計算; R: R 本体; R の誤り: 疑い |
| D1263 | 1.35.1 | `geeglm` | (未訳) **geeglm with scaleFix true** (`geeglm`, 1.35.1): geepack's scale.fix = TRUE holds the scale at the starting glm's Pearson moment whatever scale.value, against its help page; rStats.js holds scaleValue (with scaleValue set to the scale geepack held, the two agree). | R: geepack; R の誤り: 疑い |
| D1274 | 1.35.1 | `glmnet` | (未訳) **glmnet with coefficient limits of 0, and cv.glmnet on short fold paths** (`glmnet`, `cvGlmnet`; 1.35.1): with a limit of exactly 0 on some column R does not end its path by fdev (100 lambdas against 62 at fdev's default) and leaves its control settings in the session; with lower and upper limits 0 on every column R returns NaN for the first lambda of its automatic path and Inf for the others; and cv.glmnet fails where its folds' paths are short ("length of 'dimnames' [2] not equal to array extent", "need at least two non-NA values to interpolate"). rStats.js ends the path by fdev, takes the path from the gradient at the null fit and cross-validates. | R: glmnet; R の誤り: 疑い |
| D1296 | 1.35.1 | `rq` | (未訳) **rq's rho with weights** (`rq`, 1.35.1): R reports the unweighted sum of the check losses at its solution, not the weighted objective it minimises (its help: "the value(s) of objective function at the solution"); rStats.js reports the weighted objective. | R の誤り: 疑い |

<a id="r-bug-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1051 | 1.35.0 | 分散パラメータのある family のブートストラップの標準偏差 | (`method: "boot"` の `confintGlmer`、1.35.0): lme4 の `confint(method = "boot")` の既定の統計量は、Gamma・逆ガウス・gaussian の glmer の変量効果の標準偏差に sigma を掛けます (θσ。R の `.sig01` の区間は θσ のもので、R 自身の反復から確認)。`VarCorr` は θ を返し、`simulate` は u ~ N(0, I) で b = Λ_θ u を引きます。rStats.js の統計量は θ (当てはめの `varCorr`) です。 | R: lme4; R の誤り: 疑い |
| D1053 | 1.35.0 | 二項分布の cbind() の応答で newdata を与えた simulate | (`simulateGlmer`、1.35.0): lme4 は試行回数を newdata ではなく当てはめから取ります (当てはめの 56 行で試行回数をすべて +5 した newdata: シミュレーションした対の和は当てはめの試行回数。9 行では当てはめの 56 個を警告 "longer object length is not a multiple of shorter object length" 付きで使い回します)。rStats.js は newdata のものを使います (応答の 2 列の和。当てはめの重みを列名で与えた場合はその列、それ以外は 1)。 | R: lme4; R の誤り: 疑い |
| D1093 | 1.35.1 | `lmerContest` | (未訳) **lmerTest's contest with a rank-deficient L and a right-hand side not 0** (`lmerContest`, 1.35.1): lmerTest compares the rotated estimates P'Lβ with the right-hand side itself, not with P'rhs, so a consistent hypothesis written twice (L = rbind(l, l), rhs = c(2, 2)) gives F 254.6 where the one row gives 179.4 (lmerTest also warns "Contrast is rank deficient and test may be affected"). `lmerContest` gives the one row's test. | R: lmerTest; R の誤り: 疑い |
| D1096 | 1.35.1 | `clmm` | (未訳) **ordinal's clmm with one scalar random term swaps the loglog and cloglog links** (`clmm`, 1.35.1): at a standard deviation near 0 R's clmm with link "loglog" gives the cloglog model's log-likelihood to 8 digits (and the other way round); its clm, and its clmm with two random terms, are right. `clmm` fits the link asked for. | R: ordinal; R の誤り: 疑い |
| D1105 | 1.35.1 | `simulateLmer` | (未訳) **simulate and bootMer with re.form keeping the first of two random terms** (`simulateLmer`, `bootMerLmer`; 1.35.1): for y ~ A + (1 \| S) + (1 \| I) with re.form ~ (1 \| S), lme4 draws the second term's effects with the first term's θ (0.507 for I's 2.223, so its draws are 0.228 times rStats.js's); rStats.js uses each term's own θ. | R: lme4; R の誤り: 疑い |

<a id="r-bug-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0631 |  | `id` のある区切りの時刻と survival 3.8-12 より前の版 | 計数過程データで `id` を指定したとき、同じ被験者の次の行が始まる時刻で終わる行は、打ち切りでも曲線の時刻でもありません。survival 3.8-12 (R 4.6.2) と同じです。それより前の版は、その時刻をイベントも打ち切りもない行として残すことがありました (R 4.5.2 の survival 3.8.3 では各層の最初の区切りの時刻)。survival の NEWS は、曲線は変わらない小さな誤りとしています。 | R: survival; R の誤り: 確定 |
| D0866 | 1.26.0 | coxme の疎な近似は既定で R と同じです | (`sparse: [50, 0.02]`)。50 水準以上の最初のランダム項で、行の 2 % 以下の水準どうしの切片の情報行列の要素を 0 とするので、IPL と推定値は R の近似の値になります (rats の 100 腹: 分散1.3174、厳密には 1.3530)。`sparse: false` で厳密な Laplace 近似です。1 つだけ違いが残ります: 疎な水準を持つ相関のある最初の項 (切片と傾き) の罰則付き df (R 60.0852、rStats.js 60.2998)。R の分散行列と罰則から R の中で同じトレースを計算すると 60.2998 で全桁一致するので、この場合の R の df は R 自身の分散行列から出ていません (密な当てはめと疎な切片では一致)。coxme のソースを外部で調べた結果も、疎な表現でのトレースの計算のバグと判断しています。rStats.js はトレースの値のままです (それに伴い R の罰則付きの p 値・AIC・BIC も違います)。IPL・vcov・係数は一致します。 | R: coxme; R の誤り: 確定; 報告: R004 |
| D1010 | 1.34.1 | x2 が定数 (またはリスク集合の中で情報がない) の `coxph(Surv(t, s) ~ x1 + x2)` で、fit が反復切れになるとき (x1 が事象を順に並べる) | **R:** x2 の係数を 0 とし、尤度比・スコア・Wald 検定の自由度に数える (1 でなく 2)。fit が収束すれば NA で、数えない<br>**rStats.js:** 収束してもしなくても NaN で、数えない | R: survival; R の誤り: 疑い |
| D1014 | 1.34.1 | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))` の頑健なスコア検定 | **R:** 初期値でのスコア残差に offset を含めない (1.34.1 の照合の例で 4.8034。rStats.js で offset を除くと 1e-15 まで同じ)。スコア検定・尤度比検定・当てはめは offset を含む<br>**rStats.js:** スコア検定と同じく offset を含める (4.7593) | R: survival; R の誤り: 疑い |
| D0644 | 1.35.0 | cengroup のある crr の分散 | (1.35.0。それまでは `cengroup` を拒否): cmprsk は打ち切りの群の項で、微分するリスク集合の平均にその群自身の失敗だけを数えます (群の q を、時点 u の群の失敗数 d_g(u) で合計。crr の var から 9 つのデータで 4e-16 まで再現)。失敗時点でのスコアのリスク集合の平均は、失敗の群によらず、その群の競合イベントの重みを通じて群の打ち切り曲線に依存するので、線形化にはすべての失敗 d(u) が要ります。rStats.js は d(u) を使います。1 群のとき、または群の時間が交わらないとき両者は一致し、fixture のほかの件では 0.03% から 1.5% 違います。係数ほかは cmprsk と同じです。 | R: cmprsk; R の誤り: 疑い |
| D1357 | 1.35.1 | `survSplit` | (未訳) **survSplit's event of a row with a missing time** (`survSplit`, 1.35.1): R's event there is 0 or the row's status from one call to the next of the same call; rStats.js keeps the status. | R: R 本体; R の誤り: 疑い |
| D1360 | 1.35.1 | `tmerge` | (未訳) **tmerge's cumevent and options** (`tmerge`, 1.35.1): R's cumevent counts the events at or before a subject's start, which its help page says are discarded (and event() ignores); and a later call with options = list() on data whose first call renamed tstart or tstop stops ("id2 and y2 have different lengths"). rStats.js leaves those events out and takes the call. | R: R 本体; R の誤り: 疑い |

<a id="r-bug-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0962 | 1.34.0 | 平均 0 の研究がある `sm: "ROM"` の `metacont` と `sm: "MLN"` の `metamean` | meta はその研究に TE -Inf・重み 0 を与えますが、k には数えます。Q の自由度と tau2 はその研究を除くのに、予測区間の自由度 (k - 1)、Hartung-Knapp の自由度と尺度 (k - 1 で割る)、部分群の df.Q.w は数え、trimfill は止まります ("NA/NaN/Inf in foreign function call")。rStats.js はその研究を k に数えない (k が 1 少ない) ので、予測区間と Hartung-Knapp の区間はその研究を除いたメタ分析のものになります (Q・tau2・併合値は R と同じ)。 | R: meta; R の誤り: 確定; 報告: R064 |
| D1025 | 1.34.1 | `rma(yi, vi, mods = x, intercept = FALSE)` | **R:** QE がモデルの Pearson 残差の二乗和にならない: yi = (0.7372, 0.2152)、vi = (0.02769, 0.03306)、x = (1.38, −2.21) で 0.2368 (当てはめ値 b x、b = 0.10325 の残差では 18.719)。QEp・I2・H2 と QE に基づく推定量 (DL・HS・HSk) もずれる (残差が大きいのに tau2 0)<br>**rStats.js:** QE = sum((yi − x b)² / vi) = 18.719 (R 自身の Pearson 残差の二乗和) | R: R 本体; R の誤り: 確定 |
| D1064 | 1.35.0 | GEN の 1 列の rma.mv の AIC | (`rmaMv`、1.35.0): rmaMv は推定したパラメータを数えます。metafor は 1 列の GEN の項 (<code>~ 0 + x &#124; outer</code>) で 1 つ多く数えます (p = 2・tau2 固定で 3)。 | R: metafor; R の誤り: 疑い |

<a id="r-bug-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0845 | 1.24.0 | 同等性の検定の mvt は統計量の相関を使います | (R の誤りは模倣しません)。`delta` と `side` 0 の統計量は (\|Q − θ₀\| − δ)/SE で、境界の近くでは s_j (Q_j − θ_j)/SE_j (s_j は Q_j − θ₀ の符号) のようにふるまうので、相関は s_i s_j ρ_ij です。R は推定値の相関ρ_ij を使い、ρ_ij > 0 で符号が違うときに調整した p 値が小さくなりすぎます (族ごとの第一種の過誤率を守れません)。推定値の符号がそろっていれば同じです (符号の違う 2 つの対比で R は 0.0027574、rStats.js は 0.0025922)。符号は推定値のもので (プラグイン)、θ₀ の近くではデータで変わり、p 値もそれに伴って変わります。 | R: equivalence; R の誤り: 確定; 報告: R003 |

<a id="r-bug-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1198 | 1.35.1 | `cutree` | (未訳) **cutree with several k and h also given** (`cutree`, 1.35.1): R's help says k overrides h, but R names the columns by h and stops where their numbers differ ("length of 'dimnames' [2] not equal to array extent"); rStats.js returns the clusters for k. | R: R 本体; R の誤り: 疑い |
| D1199 | 1.35.1 | `kmeans` | (未訳) **kmeans with algorithm "MacQueen" where squared distances overflow** (`kmeans`, 1.35.1): with ties, an outlier and values near 1e294 R's memory is corrupted (a later gc() stops with "unknown SEXP type"; reported as R068); rStats.js's distances keep their scale. | R: R 本体; R の誤り: 疑い; 報告: R068 |
| D1208 | 1.35.1 | `manova` | (未訳) **manova of a response constant within groups on an offset of 1e8** (`manova`, 1.35.1): R's decision of the residual rank is at the rounding (3 of 35 decisions differ at 1e8) and its statistics where it goes on are garbage (Pillai 1.0000000019, above 1, an F of −2.7e9 and NA p-values); rStats.js stops ("residuals have rank 1 < 2", R's own message) or keeps the rank with finite statistics. | R: R 本体; R の誤り: 疑い |
| D1209 | 1.35.1 | `lda` | (未訳) **lda with a declared level that is empty and a prior for every level** (`lda`, 1.35.1): R keeps the other levels' priors without renormalising them (0.3, 0.2) and fits one discriminant dimension too many (singular values 7.67 and 0.236 where the two-group fit has 9.66); rStats.js renormalises the priors of the non-empty levels. | R の誤り: 疑い |
| D1211 | 1.35.1 | `ca` | (未訳) **ca with nd in [0, 1) and caCoord of one dimension** (`ca`, `caCoord`; 1.35.1): R's ca keeps one dimension (its 1:nd is c(1, 0) or 1) and stops with supplementary points ("non-conformable arrays"), where rStats.js keeps none (nd truncated to 0); R's cacoord of a scaled map with one dimension drops the coordinates to a vector and stops ("non-conformable arguments"), where rStats.js returns the one column. | R: ca; R の誤り: 疑い |

<a id="r-bug-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0799 | 1.20.0 | `predictHoltWinters` | `predictHoltWinters` の乗法の区間: 季節の係数を巡回的にとります (R は固定の位置から読みます。R Bugzilla 19369)。 | R の誤り: 確定; 報告: R001 |
| D0800 | 1.20.0 | `stl` | `stl` の頑健化の重み: \|R\| の正しい中央値の 6 倍 (R は偶数の長さの一部で違う順序統計量をとります。R Bugzilla 19370)。 | R の誤り: 確定; 報告: R002 |
| D0801 | 1.20.0 | `forecastEts` | `forecastEts`: クラス 3 の減衰傾向の h = 1 と、ANA・MNA の区間の係数の季節の項を、模型の定義どおりにします。`ets` の減衰傾向の amse も同じです。 | R の誤り: 確定; 報告: R008, R044 |
| D0803 | 1.20.0 | `autoArima` | `autoArima` の段階的な探索は、最良の模型そのものの近傍から続けます (R は定数なしの ARIMA(0,d,0) の後、定数なしの近傍を飛ばします)。 | R の誤り: 確定; 報告: R013 |
| D0804 | 1.20.0 | `ocsbTest` | `ndiffs(test = "pp")` は 1 期前の水準を使う Phillips と Perron の統計量 (urca の ur.pp は今期の値を使います)。ラグの選び方を指定した `ocsbTest` は 0..maxlag を比べ、選んだラグを使います (forecast は 1 つ少ないラグを報告し使います)。そのため`nsdiffs(test = "ocsb", maxD = 2)` は R より 1 回多く差分を取ることがあります (1.34.0 の点検の例で 2 対 1。rStats.js はラグ 3、R はラグ 2)。 | R: forecast; R の誤り: 確定; 報告: R006, R007 |
| D0805 | 1.20.0 | `croston` | `croston` は最後の観測の後の状態から予測します。四半期の `easter(easterMon = true)` は各四半期に割り当てます。`holt(initial = "simple")` と `hw(initial = "simple")` の区間は模型の beta を使います (R は Holt-Winters の beta* を ets の分散に入れます)。季節調整のある `thetaf` は区間の端を季節に戻し、残差はy − 当てはめ値です。 | R の誤り: 確定; 報告: R009, R040, R041, R042 |
| D0807 | 1.20.0 | `meanf` | 欠損のある `meanf`: 区間に観測値の数を使います (R は長さを使います)。 | R: R 本体; R の誤り: 確定; 報告: R014 |
| D0923 | 1.32.0 | nextn | R は整数でない n を切り捨て (nextn(10.5) は n より小さい 10)、負の n に 1 を返し、互いに素でない因数では最小でない積を返します (nextn(91, c(2, 6)) は 128。96 = 6 x 2^4 のほうが小さい)。rStats.js は負や整数でない n と 2 未満の因数を誤りにし、最小の積を返します。 | R の誤り: 疑い; 報告: R053 |
| D0924 | 1.32.0 | convolve の "filter" | R は長さ 1 の y で値を落とし (convolve(1:4, 2, type = "f") が (2, 4, 6, 8) でなく (4, 6))、n = m = 1 とy が x より長いときに空のベクトルを返します。rStats.js は m <= n なら常に中央の n - m + 1 個を返し、m > n は誤りです。和は直接計算します (正確な 0 は 0 のまま。R の値は fft を通るので約 1e-15 の誤差)。複素数の入力は含めません。 | R: R 本体; R の誤り: 疑い; 報告: R054 |
| D0929 | 1.32.0 | 欠測のある structTS | R の `loglik` は -0.5 (n / N)(sum log F + sum v^2 / F) - 0.5 N log(2 pi) で、前半が n / N 倍に膨らみます(欠測 3 個の Nile: -642.118、ガウスの値は -625.528)。rStats.js はガウスの対数尤度を返します (当てはめた分散は同じ: 目的関数は R のもの)。欠測がなければ両者は等しくなります。 | R: R 本体; R の誤り: 疑い; 報告: R055 |
| D0931 | 1.32.0 | Kalman の関数と makeArima | R は何も確かめません (大きさの違いは繰り返されるか異常終了、nit >= 1 の意味は文書にない、makeARIMAは非定常な AR 部分に負や無限の Pn を与え、知らない SSinit を無視する)。rStats.js: nit は -1 か 0、T・Z・V・a・P・Pn の形を確かめ、makeArima は非定常な AR 部分と知らない ssInit を誤りにします (2 つの SSinit はここでは同じ Pn)。 | R の誤り: 疑い; 報告: R056 |
| D0933 | 1.32.0 | armaAcf と acf2Ar | R の ARMAacf は定常性を確かめず (ARMAacf(1.1) は 1 を超える 1.1^k)、lag.max = 0 で 2 個の値を返し、pacf = TRUEで lag.max = 0 だと R が異常終了します。acf2AR は正定値でない列も受け付けます (意味のない係数)。rStats.js: 非定常な AR 部分は誤り、lagMax 0 で [1] と空の pacf、偏自己相関の絶対値が 1 に達したら誤り。armaToMa は R と同じく確かめません。 | R の誤り: 疑い; 報告: R057, R058 |
| D1164 | 1.35.1 | `optim` | (未訳) **L-BFGS-B refusing its control** (`optim`, `structTS`; 1.35.1): where R's L-BFGS-B stops before evaluating the objective ("ERROR: M .LE. 0" for lmm below 1, "FACTR .LT. 0"), R's value is memory never set (about 0), and StructTS's log-likelihood is made from it (−0.5 N log(2π), the constant alone); rStats.js gives the value at the start, where both stop. | 数値計算; R: R 本体; R の誤り: 疑い |
| D1233 | 1.35.1 | `ccf` | (未訳) **The cross-correlation of one observation** (`ccf`, `acf`; 1.35.1): NaN (0/0) in rStats.js; R leaves the cross term unnormalised (`ccf(3, 5, lag.max = 0)` is 0, `acf(cbind(3, 5), demean = FALSE)` has the cross-correlation 15). | R の誤り: 疑い |
| D1249 | 1.35.1 | `cvLm` | (未訳) **cvLm on one observation or on a constant response** (`cvLm`, 1.35.1): of one observation the adjusted R² is NaN in rStats.js (no residual degrees of freedom), 0 in R; of a constant response that R's QR does not fit exactly (1e8 plus a constant, multiples of 2^-k, values near 1e-300) rStats.js's residuals are 0 (CV 0, criteria −Inf, adjusted R² NaN and summary.lm's warning, as R for an exact constant), where R's are rounding noise (finite criteria) or overflow near 1e300. | R: R 本体; R の誤り: 疑い |
| D1251 | 1.35.1 | `fourier` | (未訳) **fourier with h below 1** (`fourier`, 1.35.1): an error in rStats.js; R's rows n + 1 to n + h count down (h = 0 gives the rows n + 1 and n, h = −1 three rows). | R: R 本体; R の誤り: 疑い |
| D1252 | 1.35.1 | `invBoxCox` | (未訳) **invBoxCox's bias adjustment where lambda·z + 1 < 0** (`invBoxCox`, 1.35.1): rStats.js's b (1 + fvar (1 − lambda) / (2 (lambda z + 1)²)) is the Taylor adjustment of the sign-preserving inverse; R divides by b^(2 lambda), whose sign is wrong for an odd 2 lambda and NaN for a fractional one (lambda 1.5, z = −3: R −2.3287, rStats.js −2.2817, unadjusted −2.3052). | R の誤り: 疑い |

<a id="r-bug-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0904 | 1.30.0 | span > 1 の loess | 近傍の半径は、R のヘルプのとおり最大の距離の span^(1/p) 倍です。R は予測変数の数 p によらず sqrt(span) を使います (p = 2 のときだけ同じ。p = 1 と 3 では当てはめが 3e-3 から 1.5e-2 ずれる)。 | R: R 本体; R の誤り: 疑い; 報告: R047 |
| D0907 | 1.30.0 | smooth (tukeySmooth) | R は S の段の「変わったか」の印を誤ることがあり、そのときは後の段を飛ばします (3R の段を返す)。またendrule "copy" の複合の種類では、S を do.ends を反転して実行します (既定で入り、与えると切れる)。rStats.js は後の段を常に実行し、"copy" は写し、doEnds は与えたとおりです。ヘルプとは違って R は 3 つの平らな箇所を分けませんが、そこは R と同じにしています。 | R: R 本体; R の誤り: 疑い; 報告: R048 |
| D0908 | 1.30.0 | na.action = "na.omit" の runmed | R 4.6.2 はずれた値と初期化されていないメモリを返します。rStats.js はヘルプにある結果(欠測でない値の平滑を、その位置に) を返します。 | R の誤り: 疑い; 報告: R049 |
| D0936 | 1.33.0 | splineDesign | の負の `derivs`: R は黙って 0 にします。rStats.js は誤りにします。疎な出力 (R の `sparse = TRUE`) は含めません。 | R: splines; R の誤り: 疑い; 報告: R059 |
| D0938 | 1.33.0 | 減少するスプラインの backSpline | R の結果は意味がありません (先頭に NA の行、3.4 のところで 76 のような値)。rStats.js は正しく逆にします (y -> -y を通して)。増加するスプラインでは R の区間を端まで再現します (R の出力から 52 組で見つけた規則)。 | R: splines; R の誤り: 疑い; 報告: R061 |
| D1219 | 1.35.1 | `tukeySmooth` | (未訳) **smooth's kind "3" on three values** (`tukeySmooth`, 1.35.1): R's Tukey end rule reads beyond the vector (`smooth(c(559.78, 18, 12), "3")` gives 54 = 3 × 18 − 2 × 0 at the first end; other runs leave the ends); rStats.js leaves the ends of three values. | R: R 本体; R の誤り: 疑い |
| D1220 | 1.35.1 | `loessSmooth` | (未訳) **loess.smooth with evaluation in (0, 1)** (`loessSmooth`, 1.35.1): R returns one x and no y; rStats.js the fit at that x (seq's rounding up). | R: R 本体; R の誤り: 疑い |
| D1224 | 1.35.1 | `predictSpline` | (未訳) **predict of a periodic spline with deriv = −1** (1.35.1): R ends with "segfault from C stack overflow" (reported as R069); rStats.js's `predictSpline` refuses a deriv outside 0 to 3, as R does for the other kinds ("'deriv' must be between 0 and 3"). | R の誤り: 確定; 報告: R069 |

<a id="r-bug-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0286 |  | expm の `expm(matrix(c(0, 0, 1, 0), 2), method = "Pade", order = 0)` ("Taylor"、"PadeO"、"TaylorO" も) | **R:** 単位行列 (正しくは [[1, 1], [0, 1]])<br>**rStats.js:** エラー。これらの方法では order は正の整数 (Higham08 系は R と同じく order を無視する)。NaN や無限大を含む 2 × 2 以上の行列は、どの方法でもエラー (Padé・Taylor 系は NaN を返していた) | R: expm; R の誤り: 確定; 報告: R033 |

<a id="r-bug-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0106 |  | `optim(method = "CG")` | **R:** cgmin は放物線を作る前に始点の値を受け入れた値で上書きするので、試す点がいつも受け入れたステップの中点になる (3 変数の二次関数で関数の評価 46 回、値 5.6e-14。(-1.2, 1) からの Rosenbrock は maxit 100 で値 3.1)<br>**rStats.js:** 始点と受け入れた点を通る放物線の最小点を試す (評価 8 回、値 1.8e-25。Rosenbrock は 5.3e-8)。経路は R と違う | R の誤り: 確定; 報告: R024 |
| D0374 |  | `integrate(f, 0, -Inf)`、`integrate(f, Inf, 1)`、`integrate(f, Inf, -Inf)`、`integrate(f, Inf, Inf)` | **R:** (0, Inf)、(-Inf, 1)、(-Inf, Inf)、(-Inf, Inf) での積分。無限大の端点の符号を見ない<br>**rStats.js:** (-Inf, 0)、(1, Inf)、(-Inf, Inf) での積分の符号を反転したもの、および 0 | R の誤り: 確定; 報告: R037 |
| D0574 |  | 3 次 Hermite スプラインの 3 階微分 | (`splinefunH` と、`method: "monoH.FC"` の `splinefun` で`deriv = 3`): rStats.js は数学的に正しい値、幅 h の区間で (6 m_i + 6 m_{i+1} − 12 δ) / h² を返します。R (4.5.2 と R-devel) は h で 1 回しか割らず、その h 倍を返します。R のバグと思われます。幅 1 の区間では両者は一致します。たとえば `splinefunH(c(0, 2), c(0, 0), c(1, 1))(1, deriv = 3)` は、R では6、rStats.js では 3 です。 | R の誤り: 疑い; 報告: R011 |
| D0913 | 1.31.0 | 始点で有限でない nlm と nlminb | R は始点を解として返します (nlm は最大の倍精度数を最小値として符号 1、nlminb は目的関数 Inf でconvergence 0)。rStats.js は誤りにします。 | R: R 本体; R の誤り: 疑い; 報告: R050 |
| D0915 | 1.31.0 | ちょうど 2 次の目的関数の nlminb | R は最適点にいるのに "false convergence (8)" と convergence 1 を返します。rStats.js は収束(convergence 0) とします。2 次の目的関数の最小点から始めたときも、R は "function evaluation limit reached without convergence (9)" (convergence 1) で終わります。rStats.js はその場で "both X-convergence and relative convergence (5)" として収束します (1.34.0 の照合)。 | R の誤り: 疑い; 報告: R051 |
| D0917 | 1.31.0 | constrOptim | 許された最後の外側の反復で判定が成り立てば convergence 0 (R は 7、"Barrier algorithm ran out of iterations")。長さの違う ci は誤り (R は繰り返して使う)。勾配のない BFGS と CG は明確なメッセージの誤り (R: could not find function "grad")。 | R の誤り: 疑い; 報告: R052 |
| D1163 | 1.35.1 | `nlminb` | (未訳) **nlminb of an objective of size 1e-20 or below** (`nlminb`, 1.35.1): R's PORT ends at the start after one iteration with "both X-convergence and relative convergence (5)"; with abs.tol above 0 rStats.js steps to the minimum and reports absolute function convergence (without abs.tol it also stays at the start). | R の誤り: 疑い |
| D1168 | 1.35.1 | `optim` | (未訳) **L-BFGS-B with gradients above 1e154** (`optim`, 1.35.1): R's line search ends after another number of evaluations than on the same problem scaled below 1e150 (112 against 132), where products of the gradients overflow; rStats.js counts 132 at every scale, with R's par, value, convergence and message. | R: R 本体; R の誤り: 疑い |
| D1169 | 1.35.1 | `optim` | (未訳) **SANN with a negative maxit** (`optim`, 1.35.1): R makes no evaluation but reports maxit (−1) as its count; rStats.js reports 0. | R の誤り: 疑い |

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
| D0208 |  | `pwilcox(q, 500, 500)` | **R:** R 4.5 は数 GB を使ってメモリ不足になった (R 4.6 は Löffler の公式で 10 秒で計算する)<br>**rStats.js:** 計算できる (メモリは mn/2 に比例して増える)。m = n が約 510 を超えると、中央付近の項が精度を失う (表の各段で、中心より上の誤差が増幅される)。そこは RangeError になる。520 では中央から 1.7 sd 下、1050 では 18 sd 下から先 (裾は計算できる。100 と 20000 のように m が小さい場合は中央まで計算できる) |  |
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
| D1117 | 1.35.1 | `pmvnorm` | (未訳) **Multivariate normal and t probabilities far in the upper tail** (`pmvnorm`, `pmvt`; 1.35.1): mvtnorm returns NaN (with an error estimate NaN and "Normal Completion") for rectangles whose lower limits are all above 5 and upper limits Inf, where the probability is 2.4e-40 (mpmath) or 4.6e-4 for df = 2; rStats.js gives the values. | R: mvtnorm |
| D1122 | 1.35.1 | `df` | (未訳) **The central F density at x = 1e300 with a degree of freedom below 1e-100** (`df`, 1.35.1): R's log density is −Inf (`df(1e300, 6.1e-117, 4.5e-273, log = TRUE)`; mpmath −1318.574129436); rStats.js gives the value (as D0034). | R: R 本体 |
| D1123 | 1.35.1 | `dbeta` | (未訳) **The noncentral beta density with huge shapes or noncentrality** (`dbeta`, 1.35.1): R is NaN at x = 0 or 1 with a shape of 1e10 or more, where the density is 0 (`dbeta(1, 21.2, 1.2e69, ncp = 52531)`), and at every x with an ncp above 1e100, where the log density is about −ncp (1 − x) / 2 (rStats.js −1.4694e176 at x = 0.75, ncp = 1.18e177); as D0363 and D0036. |  |
| D1138 | 1.35.1 | `dkumar` | (未訳) **extraDistr's Kumaraswamy density where a · b overflows** (`dkumar`, 1.35.1): NaN (`dkumar(c(0, 0.5, 1), 2.59e290, 1.28e131)`), also at 0 where the density is 0 for a > 1; rStats.js gives the values. | R: extraDistr |
| D1140 | 1.35.1 | `ptriang` | (未訳) **extraDistr's triangular distribution function at x = a = c** (`ptriang`, 1.35.1): NaN (0/0, `ptriang(0, 0, 1, 0)`) where the probability is 0; rStats.js 0 (−Inf on the log scale). | R: extraDistr |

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
| D1183 | 1.35.1 | `qcc` | (未訳) **A c chart with a missing count** (`qcc`, 1.35.1): qcc counts its size as 0 and stops on unequal sizes; rStats.js leaves it out. | R: qcc |
| D1187 | 1.35.1 | `qcc` | (未訳) **Charts with a missing value where qcc's estimate becomes NA** (`qcc`, `cusum`; 1.35.1): cusum of individual values (qcc's MR estimate NA there; its qcc leaves the missing moving ranges out, as rStats.js), xbar.one with sizes or newsizes (qcc's center, and with std.dev "SD" its sd, NA), and an np chart with unequal sizes (qcc's pooled proportion NA); rStats.js leaves the missing values out. | R: qcc |
| D1188 | 1.35.1 | `processCapability` | (未訳) **processCapability of a chart with a missing value and a target** (`processCapability`, 1.35.1): qcc stops ("missing value where TRUE/FALSE needed"), also with LSL = USL = the target and a standard deviation of 0; rStats.js leaves the missing values out. | R: qcc |
| D1191 | 1.35.1 | `ocCurves` | (未訳) **OC curves of a p chart with a count above its size** (`ocCurves`, 1.35.1): qcc stops in its plot ("'x' and 'y' lengths differ", with NaN from the binomial); rStats.js gives the curves of the valid counts. | R: qcc |
| D1192 | 1.35.1 | `mqcc` | (未訳) **mqcc of type T2 with a center, a covariance or newdata given** (`mqcc`, 1.35.1): qcc stops ("'names' attribute must be the same length as the vector"), and the covariance of data near 1e-300 is "exactly singular" in R's solve; rStats.js gives the chart. | R: qcc |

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
| D0163 |  | `var.test`、`prop.test`、`mantelhaen.test`、`t.test`、ICC、`cor.test`、一元配置の対比、lm の `confint`・`predict`、glm のプロファイル区間、`coxph`、`survfit`、equivalence の `tost` の区間も同じ (alpha が 1e-8 未満) | **R:** 1 - alpha や (1 + level) / 2 が 1 に丸まり、限界が 0・NaN・Inf<br>**rStats.js:** 上側確率 alpha を分位点関数に渡す | 線形モデルと分散分析, 生存時間解析; R: equivalence |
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
| D0387 |  | `poisson.test(c(1e308, 0), r = 2, T = c(1, 1e308))` と `poisson.test(c(1e300, 0), r = 2, T = c(1e-10, 1e308))` (n r T1 と r T2 / T1 が溢れる場合の期待度数) | **R:** NaN (bgrat の警告つき)。0<br>**rStats.js:** 1。1e-18。n r T1 / (T1 + r T2) を n、r、T1、T2 の仮数で計算し、2 の冪を最後に掛ける。n と r が正で n r T1 が 0 にアンダーフローする場合も同じ (最大・最小の double で `poisson.test(c(0, MAX), T = c(MIN, MAX), r = MIN)`: R は 0、rStats.js は `Number.MIN_VALUE`。Issue #481) | R: R 本体 |
| D0393 |  | `prop.trend.test(c(5e307, 5e307), c(1e308, 1e308))` と `prop.trend.test(c(1, 0), c(1e300, 1e300))` (度数の合計や重み n / (p (1 - p)) が溢れる場合) | **R:** エラー "NA/NaN/Inf in 'x'" (lm.wfit)<br>**rStats.js:** 統計量 0 (p 値 1) と 1。プールした比率を 2 の冪で割った度数から求め、重み n_i 2^-k で回帰して、統計量に 2^k を掛けて戻す。それ以外は R の式 | R: R 本体 |
| D0395 |  | `bartlett.test(list(c(1e200, 1.000000000000001e200), c(0, 1e-100)))`、`bartlett.test(list(c(1e200, 2e200, 4e200), c(1e-200, 2e-200, 4e-200)))` など、ある群の分散が最大の絶対値の二乗の約 2.2e-308 倍より小さい場合 | **R:** NaN<br>**rStats.js:** 874.084 (p 4.2e-192)、2945.09。共通の尺度で分散がアンダーフローするときだけ、各群の分散をその群の尺度で求め、分散とプールした分散 (log-sum-exp) の log を最大の尺度からの相対で計算する | R: R 本体 |
| D1004 | 1.34.1 | 統計量が 0 のすぐ上の丸めの残り (1e-17〜1e-120。F(x) が丸めを除いて i / n に等しい) のときの `ks.test(x, "pnorm", ..., alternative = "less" または "greater")` (1 標本、正確) | **R:** p 値が NaN<br>**rStats.js:** 1 (D⁺ または D⁻ がほぼ 0 以上である確率) | R: R 本体 |
| D1320 | 1.35.1 | `oddsRatio` | (未訳) **The score interval of the odds ratio of a table with an empty row or column** (`oddsRatio` with method "score", epiR's epi.2by2; 1.35.1): epiR stops ("missing value where TRUE/FALSE needed", "f() values at end points not of opposite sign", "object 'ceval.p' not found"); rStats.js gives the estimate NaN and [0, Inf] (0 and its upper limit for the zero cell). | R: epiR |
| D1321 | 1.35.1 | `free1way` | (未訳) **free1way where R's code stops** (`free1way`, 1.35.1): R's Newton iterations fail ("step size ... has reduced below minstepsize") and stop below the maximum, at the start with a weight of 1e8; exact = TRUE with censored responses stops ("invalid 'times' argument"), where rStats.js warns "cannot compute exact permutation distribution in free1way" (as R for three groups) and uses the asymptotic distribution; and a block with no steps stops R ("argument must be coercible to non-negative integer"), where rStats.js leaves it out (it carries no information on the shifts). | R: R 本体 |
| D1352 | 1.35.1 | `covRoc` | (未訳) **The covariance of two ROC curves of one response with a missing predictor value** (`covRoc`, 1.35.1): rStats.js pairs the curves on the complete observations (as rocTest and pROC's roc.test); pROC's cov stops ("incompatible dimensions", "subscript out of bounds") or takes the curves as they are (1.6835e-4, where its value on the complete cases is rStats.js's 1.1185e-4). | R: pROC |
| D1366 | 1.35.1 | `bootTTOST` | (未訳) **TOSTER's bootstrap and Wilcoxon tests where R stops or does not converge** (`bootTTOST`, `wilcoxTOST`; 1.35.1): TOSTER stops ("'mu' must be a single number" with eqbound_type SMD, "'partial' index 0 outside bounds" in its quantiles, "missing values and NaN's not allowed", "missing value where TRUE/FALSE needed"), and on data of about 1e300 with zeros and ties the root search of R's normal-approximation interval (absolute tolerance 1e-4) does not converge in 1000 iterations and stops anywhere near the jump at 0 (a limit −2.46e58 where at scale 1 it is 8.8e-5); rStats.js gives the results. | R: TOSTER |

<a id="r-fails-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0267 |  | 1e±150 程度のデータでの `t.test`、`gamesHowellTest`、`cohensD`、ICC の二元配置の限界の Welch 自由度 | **R:** NaN (標準誤差の 4 乗)<br>**rStats.js:** 尺度によらず同じ自由度 | 効果量・検出力・標本サイズ |
| D0887 | 1.28.0 | R が止まるか NA を返す所 | 2 群では kwManyOneConoverTest・williamsTest・shirleyWilliamsTest ("subscript out of bounds")と frdManyOneNemenyiTest ("'sigma' not specified") の代わりに 1 つの比較を計算します。scheffeTest・williamsTest で 1 例だけの群は (R はすべて NA) 併合分散から外します。群のラベルは文字列でも受け付けます (R は "all group levels must be finite")。群の中が一定の場合、scheffeTest・scheffePostHoc・williamsTest はエラーです (tukeyTest と同じく「併合した群内分散が 0」。R は Inf)。ブロック計画の欠測は分かりやすいメッセージのエラーです (R は dimnames についてのエラー)。 | R: R 本体 |
| D1326 | 1.35.1 | `tukeyTest` | (未訳) **Multiple comparisons on degenerate groups** (`tukeyTest`, `dunnTest` and the other PMCMRplus-style tests, 1.35.1): mvtnorm stops ("'upper' (or 'lower') not specified or contains NA") where a statistic is NaN; PMCMRplus' studentized-range p-values are NaN for Welch degrees of freedom below 2; its tukeyTest gives NA everywhere with a group of one value (rStats.js pools the other groups' variance); dunn.test stops on all values equal. rStats.js returns the statistics and p-values (NaN where they are not defined). | R: PMCMRplus, dunn.test, mvtnorm |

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
| D1312 | 1.35.1 | `esW2` | (未訳) **esW2 of a matrix with an empty row or column** (`esW2`, 1.35.1): those cells (p0 = p = 0) add nothing in rStats.js; R's sum has 0/0 and gives NaN. | R: R 本体 |
| D1332 | 1.35.1 |  | (未訳) **Pilot life tables with one distinct time in the control group** (1.35.1): powerSurvEpi stops ("replacement has length zero", "non-character argument"), also where survival's timefix merges nearly equal times; rStats.js gives the one-row life table. | R: powerSurvEpi, survival |

<a id="r-fails-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0187 |  | 負荷量がすべて 0 の行 (ほかと無相関の変数) がある `varimax` と `factanal` (varimax・promax) | **R:** "infinite or missing values in 'x'"。Kaiser の正規化でその行を 0 で割る<br>**rStats.js:** ほかの行の回転 (R でそれらの行だけを varimax したものと同じ)。0 の行は 0 のまま | R: R 本体 |
| D0296 |  | polycor の `polyserial(x * 1e200, y, std.err = TRUE)` (平方和が溢れる) | **R:** rho 0、chisq NaN<br>**rStats.js:** x のときと同じ値 (たとえば rho 0.589) | R: polycor |
| D0394 |  | polycor の `polychor(matrix(8e307, 2, 2))` と `polychor(matrix(4e307, 2, 2))` (表の合計や対数尤度が溢れる場合) | **R:** 0.999859 ("Inf replaced by maximum positive value" の警告つき)<br>**rStats.js:** -1.67e-16 (すべて 1 の表と同じ値)。合計が 2^1000 以上のときだけ度数を 2 の冪で割る (rho と閾値は度数の単位によらない)。分散・カイ二乗・n は掛け戻す | R: polycor |
| D1318 | 1.35.1 | `polychor` | (未訳) **polychor on degenerate tables** (`polychor`, 1.35.1): with constant x polycor stops ("missing value where TRUE/FALSE needed") where rStats.js returns rho NaN; with ML and std.err where the correlation stops at polycor's bound 0.9999 its finite-difference Hessian is singular and it stops ("Lapack routine dgesv: system is exactly singular") where rStats.js returns 0.9999 with its warnings and var NaN; and near ±1 the two-step likelihood is flat to 1e-13 over an interval, so the two stop at different points of it (polycor's once 3.6e-6 below the maximum). | R: polycor |
| D1365 | 1.35.1 | `mcreg` | (未訳) **The nested bootstrap of equivariant Passing-Bablok with Student intervals** (`mcreg`, 1.35.1): mcr stops ("missing value where TRUE/FALSE needed"); rStats.js gives the intervals. | R: mcr |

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
| D1260 | 1.35.1 | `seContrast` | (未訳) **seContrast of a fit with a missing response** (`seContrast`, 1.35.1): R's groups over the rows of the data do not match the fit's rows ("'qr' and 'y' must have the same number of rows"); rStats.js takes the groups on the fit's rows (its value is that of the data without the row). | R: R 本体 |
| D1304 | 1.35.1 | `aovEz` | (未訳) **aovEz on a response far from 1** (`aovEz`, 1.35.1; as D0733): car and afex fail ("infinite or missing values in 'x'" near 1e300, "residual sum of squares is 0") or judge with absolute tolerances (an exact scaling by 2^-20 gives R's uncorrected df 2 for rStats.js's GG-corrected 1.53; near 1e-300 R's F is NaN); rStats.js's results are those of the response rescaled, and its check of a zero residual is relative. | R: afex, car |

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
| D0294 |  | 作業重み w mu.eta(eta)^2 / V(mu) の途中が、重みは範囲内なのに溢れるかアンダーフローする `glm`: poisson の `y = c(1e308, 1e308)`、Gamma (inverse リンク) の `y = c(1e308, 1e308)`、平均 1e200 か 1e-200 の inverse.gaussian (log リンク)、平均 1e-320 の poisson (offset `log(1e-320)`) | **R:** "NA/NaN/Inf in 'x'" (poisson、Gamma)。作業重み NaN (平均 1e200)。平均を 2.2e-16 に切り上げて収束、deviance 2e200 (平均 1e-200)。平均と重みを 2.2e-16 に切り上げる (1e-320)<br>**rStats.js:** 当てはまる: log(1e308) = 709.196 で null deviance 0、1e-308、重み 1/mu = 1e-200、平均 1e-200、重み 1e-320。mu.eta^2、V(mu)、w mu.eta^2 が正規化数の範囲の外のときだけ、mu.eta = c mu^a と V = mu^p から重みを sqrt(w) abs(c) mu^((2a - p)/2) で作る (identity・log・inverse・sqrt・1/mu^2・power リンク、分散 1・mu・mu^2・mu^3)。作業残差・Pearson 残差も同じ。正の平均で V = mu^p がアンダーフローしても "0s in V(mu)" にしない。null モデルの平均は、重み付きの和が溢れるときだけ応答も 2 の冪で割る。binomial のリンクは R の式のまま。Gamma の例では作業重み mu^2 = 1e616 そのものが double で表せないので、重みは Inf、dispersion と標準誤差は NaN | R: R 本体 |
| D0330 |  | `summary(glm(...), dispersion = -1)` (`glmAnova`、`glmPredict`、`glmRstandard`、`glmCooksDistance` も) | **R:** 標準誤差が NaN (警告あり)<br>**rStats.js:** エラー。dispersion は 0 以上の有限値 (0 なら R と同じく標準誤差 0) | 回帰; R: stats4 |
| D0380 |  | 重み 0 の観測の逸脱度の寄与が 0 × Inf になる `glm` (poisson、y = 1e308) | **R:** 逸脱度が NaN<br>**rStats.js:** その観測は 0 を足す (逸脱度残差も 0) |  |
| D0389 |  | y が 1e-6 を 99 個と 5000 の `summary(glm(y ~ 1, Gamma("log"), weights = rep(2e304, 100)))` など、分散パラメータは有限だが Pearson 残差の重みつき平方和が溢れる当てはめ (`glmAnova`・`glmPredict`・`glmRstandard`・`glmCooksDistance` も) | **R:** dispersion が Inf<br>**rStats.js:** 2.0e306。和が溢れるときだけ、各項を (sqrt(w) r)^2 とし、残差とその積を 2 の冪で割って和を取り、残差自由度で割ってから指数を戻す | 回帰; R: stats4 |
| D0390 |  | `anova(glm(1e154 ~ 0, gaussian("log")), test = "Cp")` など、分散パラメータが double の最大値の半分を超える、パラメータのないモデルの Cp | **R:** Cp が NaN (2 × dispersion が溢れて 0 を掛ける)<br>**rStats.js:** 残差逸脱度の 1e308。罰則を 2 (n − df) × dispersion の順に計算する (R の順で溢れない範囲では同じビット) | R: R 本体 |
| D0391 |  | y = 1e154 の `AIC(glm(y ~ 0, gaussian("log")))` など、逸脱度は有限だが 2 pi × 逸脱度が溢れる gaussian の当てはめ | **R:** Inf (`log(2 * pi * dev / n)`)<br>**rStats.js:** 真の値 714.034。2 pi × dev が溢れるときだけ log(2 pi) + log(dev / n)。それ以外は R の式 | R: R 本体 |
| D0392 |  | 事前の重みの和 sw で dev / sw が溢れる inverse Gaussian の AIC (`inverse.gaussian()$aic(1, NULL, 1, 1e-10, 1e308)`) | **R:** Inf (`log(dev / sum(wt) * 2 * pi)`)<br>**rStats.js:** 真の値 2.0000000735。2 pi × dev と dev / sw が溢れるときは log(2 pi) + log(dev) - log(sw)、2 pi × dev だけが溢れるときは log(2 pi) + log(dev / sw) (sw = 1e308、dev = 3e307 では R と同じく 1.634e308、R より 1 ulp 小さい。Issue #479)。それ以外は R の式 | R: R 本体 |
| D0977 | 1.34.0 | 完全に当てはまる Gamma の fit の `glmConfint` | (応答が定数): R のプロファイルは失敗します ("profiling has found a better solution, so original fit had not converged")。rStats.js は推定値から丸めの幅の限界を返します (分散パラメータは丸めの残りで約 1e-31)。 | R: R 本体 |
| D1005 | 1.34.1 | 1e8 付近の列 (1e8 + 雑音) と切片がある `predict(glm(...), se.fit = TRUE)` (どの族でも、`newdata` の有無によらず) | **R:** エラー "singular matrix 'a' in solve" (`se.fit` なしなら予測する。同じ列の `predict.lm` は失敗しない)<br>**rStats.js:** 予測と標準誤差。列を −1e8 ずらした当てはめでの R の標準誤差と約 1e-8 で一致 | R: R 本体 |
| D1006 | 1.34.1 | R の `confint(glm(...))` が失敗するときの `glmConfint` | : 推定する分散の残差自由度が 0 か 1 のとき (quasi、quasipoisson、Gamma)、R は "missing value where TRUE/FALSE needed" で止まります。プロファイルの再当てはめに有効な初期値がないとき (既定のリンクの Gamma と inverse.gaussian) は "no valid set of coefficients has been found: please supply starting values" で止まります。rStats.js は限界を返し、プロファイルが定まらない所は NaN です。 | R: R 本体 |
| D1013 | 1.34.1 | 小さいモデルの再当てはめで族の初期値からの最初の一歩が無効になる `anova(glm(...))` (identity リンクの poisson、inverse.gaussian。Gamma で 1e8 付近の列を単独で足すとき) | **R:** エラー "no valid set of coefficients has been found: please supply starting values"<br>**rStats.js:** 表を返す。その再当てはめを切片だけの当てはめ (切片、他の係数 0) から始め直し、無効な一歩は半減する |  |
| D1309 | 1.35.1 | `glmInfluence` | (未訳) **Influence measures of a glm with a constant covariate** (`glmInfluence`, 1.35.1): R's influence functions fail ("NA/NaN/Inf in foreign function call") or give the leverage-1 sigma; rStats.js leaves the aliased column out. | R: R 本体 |

<a id="r-fails-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0179 |  | `x = 0:3`、`y = c(0, 1, 2, 4)` の `summary(lm(y ~ x, weights = c(1e308, 1e308, 1e308, 2^-1074)))` (重み付き残差平方和がサブノーマルの範囲) | **R:** sigma 0 (rss / df = 2^-1075 が 0 に丸まる)、標準誤差 0、R^2 と F は NaN<br>**rStats.js:** sigma 2^-537.5 = 1.57e-162、R^2 1、F Inf、標準誤差もこの sigma から。共通の尺度で正の重みがアンダーフローするときだけ、元の重みで 2 の冪を単位にして rss を作る (Issue #388。残差の自由度 1 では R と同じ 2^-537) | R: stats4 |
| D0767 | 1.17.0 |  | 当てはめでは列を中心化して 2 の冪で割り、係数・共分散・バイアスを厳密に戻します。共変量を 1e±150 や 1e±300 倍しても、1e8 の共通の値を足しても、尺度をそろえた当てはめと同じになります (R は "missing value where TRUE/FALSE needed" や "non-finite value supplied by optim" で止まります)。R の精度の初期値が正にならないとき (重みの和が係数の数より小さい、応答が 0 や 1 に近い) は、応答のモーメントから始めて R と同じ当てはめに達します。観測数が係数の数より少ないとエラーです (R は "missing value where TRUE/FALSE needed")。 | R: R 本体 |
| D0763 | 1.18.0 |  | `tobit` と `survreg` は、共通の大きな値を持つ共変量 (x + 1e8) も R と同じく当てはめます (Cholesky の許容誤差で切片と共線と判定されたときは、共変量を中心化して当てはめ直します。以前は NaN でした)。共変量が 1e±300 程度でも標準誤差と`tobitSummary` の Wald 検定は正確です (R は係数が別名になる、または反復が収束しないと報告します)。 |  |
| D0770 | 1.18.0 |  | `betaregSummary`・`betaregConfint` の標準誤差は尺度を合わせた共分散から求めるので、共変量が 1e±300 程度でも正確です(R は "missing value where TRUE/FALSE needed" で止まります)。応答が 1e-300 ならエラーです (R は "NaNs produced" で NaN)。 | R: R 本体 |
| D0953 | 1.34.0 | 入力 0 での `SSweibull` の勾配 | `pwr` についての微分は極限の 0 です。R は NaN (0 · log 0) を返します。 | R: R 本体 |
| D0968 | 1.34.0 | stats4 の `profile(fit, which = "名前")` | は "subscript out of bounds" で失敗します (番号だけが通ります)。`mleProfile` は番号のほか名前も受け付けます。 | R: stats4; 報告: R065 |
| D0983 | 1.34.0 | 残差 0 のデータの `nls` | (モデルが厳密に当てはまる): R の相対オフセットの収束判定は満たされず、R は止まります ("number of iterations exceeded maximum of 50")。rStats.js は厳密な母数を返します。 | R: R 本体 |
| D0984 | 1.34.0 | R の初期値が失敗する `polr` | R は応答が最初の floor(k/2) 水準より上かどうかのロジスティック回帰から始めます。その分割でデータが分離してその回帰が収束しないと、順序モデル自体は有限の最大点を持つのに (clm は当てはめる) R は止まります ("attempt to find suitable starting values failed")。rStats.js は警告なしで当てはめます。その回帰が当てはめ確率 0 か 1 に収束するときは、どちらも "glm.fit: fitted probabilities numerically 0 or 1 occurred" と警告して当てはめます。 | R: MASS, ordinal |
| D1193 | 1.35.1 | `btm` | (未訳) **Random player effects where the covariates saturate the abilities** (`btm`, `btAbilities`, `qvcalc`; 1.35.1): BTm reports sigma 0.1 (its value without a fit; rStats.js NaN) and BTabilities' variances with it, and fails where x is far from 1 ("the leading minor of order 1 is not positive") or in qvcalc ("no valid set of coefficients has been found"). | R: qvcalc |
| D1195 | 1.35.1 | `qvcalc` | (未訳) **Quasi-variances of the abilities of one covariate** (`qvcalc`, 1.35.1): their covariance is of rank 1 and qvcalc stops ("no valid set of coefficients has been found: please supply starting values"); rStats.js returns its least-squares fit. | R: qvcalc |
| D1196 | 1.35.1 | `countsToBinomial` | (未訳) **countsToBinomial of a table of one player** (`countsToBinomial`, 1.35.1): BradleyTerry2 stops ("r > n and repeats.allowed=FALSE"); rStats.js returns no pairs. | R: BradleyTerry2 |
| D1265 | 1.35.1 | `geeglm` | (未訳) **geepack's refusals** (`geeglm`, 1.35.1): geepack refuses the quasi families and inverse.gaussian ("variance invalid.") and links it does not list (cauchit, sqrt, power(λ) with λ > 0: "mean.link invalid."), fails on data with a missing value ("nrow(zsca) and length(y) not match": its model frame drops the row, its cluster data do not) or a zcor of the rows given, and fails with the unstructured structure on clusters of two rows ("contrasts can be applied only to factors with 2 or more levels"); rStats.js fits them (the complete rows; the one correlation of the pair). | R: geepack |
| D1267 | 1.35.1 | `geeglm` | (未訳) **geeglm on a covariate near 1e300 with a non-identity link** (`geeglm`, 1.35.1): geepack's compiled fit does not return (or its process ends); rStats.js fits. | R: geepack |
| D1276 | 1.35.1 | `loglmResiduals` | (未訳) **loglm residuals of a table with a missing count or counts near 1e300** (`loglmResiduals`, 1.35.1): MASS stops ("NAs are not allowed in subscripted assignments"); rStats.js gives the residuals (NaN with a missing count). | R: MASS |
| D1279 | 1.35.1 | `polr` | (未訳) **Ordinal and log-linear fits on extreme data** (`polr`, `clm`, `loglm`, `rq`; 1.35.1): R's fit stops on a non-finite number ("infinite or missing values in 'x'", "NA/NaN/Inf in 'x'", "non-finite ...": a covariate near 1e300, or a weight of 1e8 with an outlier that puts a log-probability below the doubles), also at clm's own default start; rStats.js divides the columns by powers of 2 and takes the log-probabilities on the log scale (as D0684). | R: R 本体 |
| D1282 | 1.35.1 | `nls` | (未訳) **nls where R's Gauss-Newton or PORT run does not converge** (`nls`, 1.35.1; as D0532): with a small tol, a large minFactor or a few iterations R stops ("step factor ... reduced below 'minFactor'", "number of iterations exceeded", or with warnOnly a warning) where its steps were, and it stops on a singular gradient, a model evaluated out of range or (PORT) a start it finds outside the bounds; rStats.js's damped iteration reaches the least-squares solution (ties, an outlier, a few rows) or stops elsewhere. | R: R 本体 |
| D1287 | 1.35.1 | `polr` | (未訳) **polr's start** (`polr`, 1.35.1): R's start is a binomial glm of a split of the response, and where that fails (separation, few rows, weights of 0 or 1e8: "attempt to find suitable starting values failed", "initial value in 'vmmin' is not finite") R stops; rStats.js starts from the cumulative proportions (slopes 0) and fits. | R: R 本体 |
| D1288 | 1.35.1 | `polrConfint` | (未訳) **Ordinal follow-up functions where R stops** (`polrConfint`, `polrPredict`, `clm`, `clmNominalTest`, `clmScaleTest`; 1.35.1): R's profile refuses a fit with an aliased coefficient ("Cannot profile model where standard errors are NA") or a covariance with NA; predict.polr with newdata fails on a fit with a dropped column ("non-conformable arguments"); nominal_test and scale_test stop with "'length = 2' in coercion to 'logical(1)'" where a refit has two convergence messages; and clm stops with "Cannot compute Newton step at iteration k" where its Hessian cannot be factorized. rStats.js profiles and predicts from the estimable coefficients, tests, and regularises the Newton step (H + (\|its smallest eigenvalue\| + 1) I). | R: R 本体 |
| D1294 | 1.35.1 | `rlm` | (未訳) **rlm with init "lts" on a few complete rows** (`rlm`, 1.35.1): MASS's lqs stops ("'quantile' must be at most ..."); rStats.js's deterministic LTS search starts the fit. | R: MASS |
| D1297 | 1.35.1 | `rq` | (未訳) **rq where R stops or crashes** (`rq`, `rqSummary`, `rqPredict`; 1.35.1): with a weight 1e8 times the others R's simplex judges the full-rank design singular ("Singular design matrix"); its nid or direct interval stops on "singular matrix in 'backsolve'" for a constant or tied response with few rows; its rank intervals of an exactly fitted constant response stop ("NA/NaN/Inf in foreign function call (arg 23)"); and predict.rq with type "percentile" and no interval crashes R. rStats.js returns the fit, the intervals (unbounded where the rank statistic cannot reach the critical value) and the predictions. | R: R 本体 |
| D1301 | 1.35.1 | `tobitSummary` | (未訳) **The summary of a tobit fit with an aliased coefficient or no residual df** (`tobitSummary`, 1.35.1): AER's summary.tobit fails in its Wald test ("there are aliased coefficients in the model", "residual df = 0"); rStats.js gives the table and the Wald test of the estimable coefficients. | R: AER |
| D1302 | 1.35.1 | `betareg` | (未訳) **betareg on x of extreme units or of 1e8 + x** (`betareg`, 1.35.1): R's optim of the starting values fails ("non-finite value supplied by optim", "missing value where TRUE/FALSE needed") or its covariance is not positive definite ("the leading minor of order 2 is not positive"); rStats.js does not depend on x's units nor shift. | R: betareg |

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
| D1089 | 1.35.1 | `coxme` | (未訳) **coxme on extreme weights or degenerate data** (1.35.1): R stops ("No starting estimate was successful" with case weights near 1e8, "missing value where TRUE/FALSE needed"); `coxme` returns the fit. | R: coxme |
| D1092 | 1.35.1 | `glmerPredict` | (未訳) **glmer predictions of the random part with no random terms left** (`glmerPredict` with newdata, `randomOnly: true` and `reForm: "~0"`; 1.35.1): lme4's predict stops ("object 'X' not found"); rStats.js returns 0, the random part of no terms. | R: lme4 |
| D1094 | 1.35.1 | `lmerContest` | (未訳) **lmerTest's contest with `joint = FALSE` and one right-hand side per row** (`lmerContest`, 1.35.1): lmerTest stops ("length(rhs) == 1L is not TRUE": each row's test is given the whole vector); `lmerContest` tests each row against its own value. | R: lmerTest |
| D1097 | 1.35.1 | `clmm` | (未訳) **clmm on degenerate data** (few rows, extreme or zero weights, a constant covariate, a variance at 0; 1.35.1): R's clmm stops (nlminb "terminated with an error" or "failed to converge", "non-finite likelihood at starting value", "non-conformable arguments"); `clmm` returns the fit. | R: R 本体 |
| D1098 | 1.35.1 | `clmm` | (未訳) **clmm's start with two random terms** (1.35.1): R's clmm refuses a numeric start ("is.list(start) && length(start) == 2 is not TRUE") although its help gives start as c(alpha, beta, tau); `clmm` takes it. | R: R 本体 |
| D1099 | 1.35.1 | `lmer` | (未訳) **lme4 on covariates at 1e300, 1e-300 or 1e8 + x** (`lmer`, `glmer` and the functions on their fits; 1.35.1): lme4 fails to fit ("objective in x0 returns NA", "Downdated VtV is not positive definite", "PIRLS loop resulted in NaN value", "pwrssUpdate did not converge"; at 1e300 after "Some predictor variables are on very different scales"), also with a random slope of x at 1e8 + x; rStats.js fits (as D0560). | R: lme4 |
| D1100 | 1.35.1 | `confintLmer` | (未訳) **confint of a mixed model with a seed and a method other than boot** (`confintLmer`, `confintGlmer`; 1.35.1): lme4 passes seed on to profile or the Wald intervals, which stop ("unused argument (seed = ...)"); rStats.js ignores the seed there. | R: lme4 |
| D1101 | 1.35.1 | `confintLmer` | (未訳) **confint of a mixed model with parm one name** (`confintLmer`, `confintGlmer`; 1.35.1): lme4 stops for every method ("attempt to set an attribute on NULL" for parm "x" or ".sig01"), and with numbers for a glmer fit ("subscript out of bounds"); rStats.js gives the rows. | R: lme4 |
| D1103 | 1.35.1 | `bootMerGlmer` | (未訳) **The bootstrap of a binomial cbind() glmer fit with a missing row** (`bootMerGlmer`, `confintGlmer` with method boot; 1.35.1): every lme4 refit stops ("replacement has 32 rows, data has 33"), so bootMer gives NA and confint stops ("*all* bootstrap runs failed!"); rStats.js refits. | R: lme4 |
| D1104 | 1.35.1 | `confintGlmer` | (未訳) **The profile of a glmer fit** (`confintGlmer` with method profile; 1.35.1): lme4 stops ("profiling detected new, lower deviance" where its fit had stopped short, D0542; "Profiling over both the residual variance and fixed effects is not numerically consistent with profiling over the fixed effects only"); rStats.js gives the limits. | R: lme4 |

<a id="r-fails-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0274 |  | 単位が大きく違う共変量の `coxph(Surv(time, status) ~ x1 + x2)` (x1 を 1e7 倍や 1e-6 倍、x2 はそのまま) | **R:** Wald 検定で共変量が 1 つ落ちる (3.36 が 0.31 や 3.08 になる。計数過程の fixture の case 55 (x1 を 2^30 倍) では 12.8120 が 4.0108 になる。元の単位の分散の Cholesky 分解で、ピボットが相対許容幅を下回る。それでも自由度は k と表示され、警告も出ない。係数の分散が別の係数の分散の約 1e-12 倍になると起きる。2 値の共変量と、生の大きな単位の共変量を一緒に入れたときがそうで、`lung` で `sex` と `age * 1e5` (SD 9e5。円で表した年収や /µL の血小板数がこの大きさ) を入れると 13.47 が 9.39 (`sex` だけの値) になる。計数過程のデータ `Surv(start, stop, event)` でも同じ。`robust = TRUE` の robust の Wald 検定 (13.59 が 10.27 になる) と robust のスコア検定 `robscore` (13.24 が 3.82 になる) も同じ。尤度比検定は影響を受けない。therneau/survival#353 で報告済み)。x1 を 1e200 倍すると標準誤差がアンダーフローして 0 (z は Inf、p は 0)、1e-160 倍すると "infinite argument in coxph.wtest"<br>**rStats.js:** 尺度によらず同じ z、p、Wald 検定 (分散・z・Wald 検定・無限の係数の判定を、各共変量の尺度の 2 の冪を単位として計算する。係数・分散・標準誤差は出力の直前に元の単位に戻す) | R: survival |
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
| D1350 | 1.35.1 | `rmst2` | (未訳) **rmst2 with covariates on tied times** (`rmst2`, 1.35.1): R stops where every time is equal ("incorrect number of dimensions") or where a censoring time equals an event time in the same arm ("invalid 'times' argument"; with the ties broken by 0.01/n R gives a value); rStats.js gives the fit. | R: R 本体 |
| D1355 | 1.35.1 | `clogit` | (未訳) **clogit with a covariate constant but for rounding, or on a scale of 1e±200** (`clogit`, 1.35.1): R stops (the exact likelihood: "NA/NaN/Inf in foreign function call"; the approximate one's Wald test overflows: "infinite argument in coxph.wtest"); rStats.js gives the fit, a constant covariate aliased (NaN) as in R's approximate likelihood. | R: R 本体 |
| D1358 | 1.35.1 | `cuminc` | (未訳) **Gray's test with rho below 0 where a cumulative incidence reaches 1** (`cuminc`, 1.35.1): the weight (1 − F)^rho is infinite and R stops ("NA/NaN/Inf in foreign function call"); rStats.js gives the test. | R: R 本体 |
| D1359 | 1.35.1 | `crr` | (未訳) **crr on times of 0 or within rounding error of each other** (`crr`, 1.35.1): with times of 0 R's crr gives a fit of its own (and warns "collapsing to unique 'x' values" when 0 is a failure time and others are tied), unlike its fits with the zeros at 0.001 or 1e-9, which agree with rStats.js's (0 is any time before the first positive one); where every time is within rounding error of the others R stops ("missing value where TRUE/FALSE needed"), rStats.js fits the times as they are. | R: R 本体 |
| D1361 | 1.35.1 |  | (未訳) **Differences near 1e300 in the survival summaries** (1.35.1): R's standard deviation overflows (limits −Inf, Inf and NaN); rStats.js's is finite. | R: survival |
| D1367 | 1.35.1 | `survfit` | (未訳) **survfit's restricted mean with a numeric rmean below the first time** (`survfit`, 1.35.1): survival stops ("Truncation point for the mean time in state is < smallest survival"); rStats.js gives the restricted mean up to it (the area of the curve at 1). | R: survival |
| D1369 | 1.35.1 | `crr` | (未訳) **cmprsk's crr on small samples with cengroup** (`crr`, 1.35.1): cmprsk stops ("missing value where TRUE/FALSE needed": cencode 2, failcode 2, maxiter 2); rStats.js fits. | R: cmprsk |
| D1370 | 1.35.1 | `survivalROC` | (未訳) **survivalROC where the marker has one value among those at risk** (`survivalROC`, 1.35.1): R stops (error "0"); rStats.js gives the curve. | R: survivalROC |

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
| D1333 | 1.35.1 | `baujat` | (未訳) **baujat where R's fit fails** (`baujat`, 1.35.1): on one study meta's baujat stops ("'x' and 'y' lengths differ", after metagen's "Nothing calculated"), and the fit under it fails on standard errors that underflow ("non-positive sampling variances"), the PM estimator's search ("Value of 'tau2.max' too low") or REML's Fisher scoring on effects near 1e8 with an outlier ("did not converge"); rStats.js gives the coordinates. | R: meta |
| D1340 | 1.35.1 | `rma` | (未訳) **metafor fits that fail** (`rma` with its glm-based models, `rmaMv`; 1.35.1): metafor's equal-effects glm fits stop ("0 (non-NA) cases", "Cannot fit FE model", "NA/NaN/Inf in foreign function call": the identity link of PR and RD, small samples), its nlminb does not converge (also with rel.tol 1e-12 and iter.max 1000: small samples, constant data or the scales 1e±150), or it returns NaN coefficients (fixed components of 0 at a scale of 2^-20); rStats.js's fits converge. | R: metafor |
| D1346 | 1.35.1 | `netmeta` | (未訳) **netmeta with a missing contrast of a multi-arm study** (`netmeta`, 1.35.1): R fails inside ("object 'allstudies' not found"); rStats.js leaves the contrast out with netmeta's warning, as for a two-arm study. | R: netmeta |

<a id="r-fails-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0844 | 1.23.0 |  | 推定不能な行を含む群の `emmTest(..., { joint: true })` は NaN と注記 "nonEst" を返します (R はエラーで止まります)。 | R: R 本体 |
| D0848 | 1.24.0 | 入れ子: "(nothing)" の行は作りません | 1 水準の入れ子には対比がありません。R は NA の "(nothing)" の行を足し、joint test に"e" を付けます。rStats.js はその行を作りません。3 段の階層の proportional の重みは段ごとの度数になります (R は "Nonconforming number of weights" で止まります)。入れ子のある数値の重みのベクトルはエラーです (R はどの段の数と比べるか示しません)。`by` と入れ子のある `jointTests` はエラーです (R は NA の "(confounded)" の行だけを返します)。参照グリッドは入れ子の中の組み合わせだけを持ちます (R はほかを重み 0 で持ち、表示しません)。 regrid した 1 つの平均の格子の pairs でも同じです: R は "(nothing)" の NA の行と「still on the <scale> scale」の注記を出し、rStats.js は行なしで注記は R と同じです (1.34.1)。 | R: R 本体 |
| D1031 | 1.34.1 | 推定できない行か標準誤差 0 の行を含む族への emmeans の `adjust = "mvt"` (指定、または consec・mean_chg の既定) | **R:** 族全体の p 値と区間が NA。警告 "'mvt' adjustment not available due to missing values" (標準誤差 0 では mvtnorm の "diag(V) had non-positive or NA entries")<br>**rStats.js:** 推定できる行で調整する | R: emmeans, mvtnorm |
| D1033 | 1.34.1 | lme4 が収束させなかった `lmer` の当てはめ (max\|grad\| 0.52、x が 1e-4 の単位) への emmeans の Kenward-Roger (pbkrtest) | **R:** エラー "system is computationally singular"<br>**rStats.js:** 検定を返す | R: emmeans, lme4 |
| D1043 | 1.34.1 | 空のセルがある `y ~ A * B` の `joint_tests` | **R:** エラー "numbers of columns of arguments do not match"<br>**rStats.js:** 各項をその推定できる部分で検定する (注 `e`。ほかの空セルのあるモデルで R がするのと同じ、D0843) | R: emmeans |
| D1046 | 1.35.0 | 反事実 (counterfactuals) | (`refGrid` の `counterfactuals`、1.35.0): グリッドは R の文書の G 計算です。rStats.js は lmer の当てはめでも計算し (R は失敗: "argument "options" is missing")、R の SE が有限でない尺度でも計算します (応答 × 1e300 で NaN。glm の共変量 × 1e−300 で R の SE は Inf、rStats.js は元の共変量と同じ)。事前の重みがあるとき、平均は R と同じ (各実際の群の重みなしの平均を、群の重みの和で重み付け) で、SE はその平均のデルタ法の SE です。R の SE は違い (例で 1 %)、理由はわかっていません。 外部の読み手が R のソースから読んだ規則 (事前の重みで重み付けた勾配の平均) と照合しましたが、R の SE と一致するのは glm の最初の反事実の水準の行だけでした。 | R: emmeans |
| D1112 | 1.35.1 | `jointTests` | (未訳) **joint tests by a factor of a fit with an empty cell and a covariate at 1e300** (`jointTests`, 1.35.1): emmeans' joint_tests(by = "B") stops ("factor level [2] is duplicated"); rStats.js gives the table. | R: emmeans |
| D1114 | 1.35.1 |  | (未訳) **Counterfactual means of a fit with non-estimable combinations** (1.35.1): R gives NA for every mean and contrast of the grid (the regrid of a grid with an NA row, as D1040), with asymptotic columns; rStats.js gives the estimable ones. | R: R 本体 |
| D1229 | 1.35.1 | `emmeans` | (未訳) **Counterfactual means of an lmer fit** (`emmeans` with counterfactuals, 1.35.1): emmeans stops ("argument \"options\" is missing, with no default"); rStats.js gives them. | R: emmeans |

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
| D0709 | 1.11.0 | `isoMDS` | `isoMDS` は R と同じ反復をたどりますが、R が最小でない所で止まる場合は先へ進みます。同点の非類似度がある 3 × 3 の格子と小さな 1 次元の例では、R は stress 0.0038 と 0.0048 (百分率) で止まり、rStats.js は 0 (完全に単調な当てはめ) に着きます。`eurodist` を厳しい許容で回すと、R は平らな谷の途中の 5.883548 で止まり、rStats.js は 5.883535 に着きます。このとき配置はR と違います。配置の距離が 0 のとき (例えば同じ値が 2 つある 1 次元の初期値) は勾配が定まらないので、R と同じく動かずに初期値を返します。 | R: R 本体 |
| D1200 | 1.35.1 | `kmeans` | (未訳) **kmeans at 1e300 or 1e-300** (`kmeans`, 1.35.1): R's squared distances overflow to Inf or underflow to 0, so its clusters empty ("empty cluster: try a better set of initial centers", an error with Hartigan-Wong), its centres are NaN and its sums Inf or NaN; rStats.js's distances keep their scale (as D0684). | R: R 本体 |
| D1201 | 1.35.1 | `cmdscale` | (未訳) **cmdscale and the scalings at 1e300 or 1e-300, and configurations of fewer dimensions than k** (`cmdscale`, `isoMDS`, `sammon`; 1.35.1): R's squared distances overflow ("infinite or missing values in 'x'") or underflow to 0 (every eigenvalue 0, "only 0 of the first 2 eigenvalues are > 0"), where rStats.js keeps their scale (as D0684, D0692). Where the configuration has fewer dimensions than k, the next eigenvalue is a rounding of 0 of either sign, so R may keep one column where rStats.js keeps a second of about 1e-14, or the reverse; the eigenvalues, the goodness of fit and the other columns agree. | R: R 本体 |
| D1203 | 1.35.1 | `varimax` | (未訳) **varimax and promax of loadings of 1e-300 or 1e294** (`varimax`, `promax`; 1.35.1): R's row lengths, cubes or powers underflow or overflow, and it stops ("infinite or missing values in 'x'", "NA/NaN/Inf in 'x'"), returns NaN loadings or leaves them unrotated; rStats.js rotates them as the same loadings scaled by a power of 2. | R: R 本体 |
| D1206 | 1.35.1 |  | (未訳) **cancor, lda and manova of values near 1e300 or 1e308** (1.35.1): R's cross-products or sums of squares overflow, and its QR stops ("NA/NaN/Inf in foreign function call (arg 1)") or lda stops ("rank = 0: variables are numerically constant"); rStats.js scales each column by a power of 2 first. | R: R 本体 |
| D1212 | 1.35.1 | `caSummary` | (未訳) **The summary of ca of a one-row table** (`caSummary`, 1.35.1): R stops ("subscript out of bounds"); rStats.js gives the tables of no dimension. | R: ca |
| D1215 | 1.35.1 | `mjca` | (未訳) **mjca on supplementary variables with a subset of categories, a variable of one level or a few rows** (`mjca`, 1.35.1): the ca package stops with internal errors ("subscript out of bounds", "non-conformable arguments", "invalid 'nrow' value", "dim(X) must have a positive length"); rStats.js returns the fit. | R: ca |

<a id="r-fails-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0945 | 1.32.0 | 尺度を変えた系列やずらした系列の StructTS | R は 1e100 倍した系列で失敗し ("L-BFGS-B needs finite values of 'fn'")、1e-100 倍では間違った分散を返し (0.16 に対して 0.022)、1e12 ずらすと当てはめが動きます (7 %)。Kalman フィルタの分散の積が溢れたりアンダーフローしたりするためです。rStats.js は (y - y[0]) / s (s は標準偏差に近い 2 の冪) を当てはめて元の単位に戻すので、どの尺度でも同じ分散 (の s^2 倍) になります。1e300 倍した x の cpgram も同様です。 |  |
| D0994 | 1.34.0 | 平均なしの ARIMA(0, 1, 0) の `arima0` | (推定する母数がない): R は失敗します ("all parameters were fixed")。rStats.js は `arima` と同じく fit (sigma2 と対数尤度) を返します。 | R: R 本体 |
| D1234 | 1.35.1 | `arima` | (未訳) **ARIMA fits of a constant series or of at most five values** (`arima`, `forecastArima`, `autoArima`; 1.35.1): on a constant series (also after differencing) R stops in its optimiser or its linear algebra ("Lapack routine dgesv: system is exactly singular", "non-finite value supplied by optim", "initial value in 'vmmin' is not finite", "system is computationally singular"), where rStats.js returns the fit of the constant; on at most five values, about as many as the coefficients, the likelihood is flat or unbounded, so R's CSS start or optimiser fails ("non-stationary AR part from CSS") or stops elsewhere than rStats.js. | R: R 本体 |
| D1237 | 1.35.1 | `ar` | (未訳) **ar of degenerate series** (`ar`, 1.35.1): with method "ols" on a constant series or too few values for the order R warns ("model order: k singularities in the computation of the projection matrix"), gives the singular orders an AIC of Inf or fails ("argument is not a matrix", "non-conformable arguments"); with method "mle" and order.max below 1 R stops ("argument must be coercible to non-negative integer", "all parameters were fixed"). rStats.js fits them (the mean for order 0). | R: R 本体 |
| D1239 | 1.35.1 | `stl` | (未訳) **Decompositions and simple forecasts near 1e±300** (`stl`, `mstl`, `naInterp`, `tsoutliers`, `tsclean`, `findfrequency`, `meanf`, `rwf`, `naive`, `snaive`; 1.35.1): R's loess sums overflow or underflow (mstl's trend 1.62e301 where its fit of the series divided by 1e300 gives −9.36; "zero-variance series" at 1e-300) or fail ("missing value where TRUE/FALSE needed", "NA/NaN/Inf in foreign function call"), and the intervals of the simple forecasts are −Inf and Inf (the sd of the residuals overflows); rStats.js's results do not depend on the scale. | R: R 本体 |
| D1242 | 1.35.1 | `ets` | (未訳) **ets on series with missing values** (`ets`, `ses`, `holt`, `hw`; 1.35.1): R fails ("No model able to be fitted"); rStats.js fits, the missing values skipped by the filter (D0812). |  |
| D1245 | 1.35.1 |  | (未訳) **forecastArima and autoArima where R's code stops** (1.35.1): with a drift and a regressor collinear with it up to rounding R's optimiser stops ("non-finite value supplied by optim"); where the chosen model has no ARMA coefficient, mean or drift (ARIMA(0,d,0) with allowmean or allowdrift false) auto.arima fails ("attempt to set an attribute on NULL"); and its stepwise search with nmodels below the number of its starting models fails ("subscript out of bounds"), where rStats.js fits the first nmodels of them. rStats.js returns the fits. | R: R 本体 |
| D1248 | 1.35.1 | `easter` | (未訳) **Calendars of the years before 1000** (`easter`, `bizdays`; 1.35.1): R's dates of those years do not parse ("character string is not in a standard unambiguous format"), so easter stops and bizdays counts other days or overflows its stack; rStats.js's calendar is the proleptic Gregorian one (from the year 1000 R agrees). | R: R 本体; R の誤り: 疑い |

<a id="r-fails-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0937 | 1.33.0 | x を 1e8 倍・1e-8 倍した interpSpline | R は失敗します ("system is computationally singular")。rStats.js は当てはめます (自然スプラインの三重対角の連立方程式)。R の `period` (R は無視) と `ord` (R では失敗) は含めません。 | R: splines; 報告: R060 |
| D1222 | 1.35.1 | `loess` | (未訳) **Smoothers and spline bases of data near 1e±300** (`loess`, `smoothSpline`, `bs`, `ns`, `splineDesign`; 1.35.1): R's loess and smooth.spline stop ("NA/NaN/Inf in foreign function call") or lose the fit, and its bases overflow or underflow ("non-finite knots", NaN, or bases far from those of the unscaled data); rStats.js's fits are exact there and its bases are those of the data divided by the scale (as D0684). | R: R 本体 |
| D1223 | 1.35.1 | `ppr` | (未訳) **ppr on predictors near 1e±300, and pprPredict with a missing value** (`ppr`, `pprPredict`; 1.35.1): R's SMART Fortran stops ("NA/NaN/Inf in foreign function call"), where rStats.js fits; a missing value in a new row gives NaN for that row in rStats.js, where R stops. | R: R 本体 |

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
| D1155 | 1.35.1 | `kappa` | (未訳) **kappa's estimate of a matrix with NA** (`kappa`, 1.35.1): R stops ("NA/NaN/Inf in foreign function call"); rStats.js gives NaN or a number. | R: R 本体 |
| D1156 | 1.35.1 | `prcomp` | (未訳) **prcomp where tol leaves no component** (`prcomp`, 1.35.1): of a one-column or rank-0 matrix R stops ("length of 'dimnames' [2] not equal to array extent"); rStats.js gives the components it keeps. | R: R 本体 |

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
| D0914 | 1.31.0 | 尺度の悪い問題での nlm・nlminb・constrOptim | 1e-8 倍した関数や 1e8 ずらした母数では、R は最適点から遠いところで早く止まります(nlm: 最適点 (1, 2) に対して (9.99999, 9.99999))。rStats.js は収束します (nlm は f の尺度が 1 より小さければ f(x0) からとり、最初の割線の段を曲率に合わせる)。 | R: R 本体 |
| D1158 | 1.35.1 | `grad` | (未訳) **Richardson's derivative with r = 1** (`grad`, `jacobian`; 1.35.1): numDeriv stops ("subscript out of bounds"); rStats.js returns the central difference. | R: numDeriv |
| D1159 | 1.35.1 | `spline` | (未訳) **The "hyman" spline of data that regularize to one point** (`spline`, `splinefun`; 1.35.1): R gives NA (and values such as 1.4e-312 for the derivatives); rStats.js gives the constant and derivatives 0, as for the other methods. | R: R 本体 |
| D1160 | 1.35.1 | `spline` | (未訳) **The periodic spline with knots more than about 1.3e154 apart** (`spline`, `splinefun`; 1.35.1): the square of a spacing overflows and R gives Inf, −Inf or NaN; rStats.js gives finite values. | R: R 本体 |
| D1165 | 1.35.1 | `constrOptim` | (未訳) **constrOptim whose inner optim makes no step while maximising** (`constrOptim` with maxit 0 and fnscale −1; 1.35.1): R's outer test meets NaN and stops ("missing value where TRUE/FALSE needed"); rStats.js returns the start. | R: R 本体 |
| D1166 | 1.35.1 | `constrOptim` | (未訳) **constrOptim with mu = 0** (`constrOptim`, 1.35.1): R's barrier value is NaN; rStats.js gives 0. | R: R 本体 |
| D1170 | 1.35.1 | `ode` | (未訳) **ode with one time** (`ode`, 1.35.1): deSolve stops ("'hmax' must be a non-negative value": no interval to take a step from); rStats.js returns the one row [t, y]. | R: deSolve |
| D1171 | 1.35.1 | `barylag` | (未訳) **barylag with a missing node or value** (`barylag`, 1.35.1): pracma stops ("missing value where TRUE/FALSE needed"); rStats.js returns NaN where the missing value reaches. | R: pracma |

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
| D1115 | 1.35.1 | `psmirnov` | (未訳) **psmirnov's log of a lower tail of 1** (`psmirnov`, 1.35.1): where P(D ≥ z) is 0, R's log of the lower tail is −2.2e-16 (a rounding); rStats.js gives 0. | R: R 本体 |
| D1116 | 1.35.1 | `pbvnorm` | (未訳) **The bivariate normal at a correlation just below 1** (`pbvnorm`, 1.35.1): at rho = 1 − 8.2e-11 R gives 0.20688134649787, 9.5e-12 off (mpmath 0.20688134648837963; rStats.js 0.2068813464883797). | R: R 本体 |
| D1118 | 1.35.1 | `qmvnorm` | (未訳) **qmvnorm and qmvt with maxpts below 1000 and abseps of 0 or below** (`qmvnorm`, `qmvt`; 1.35.1): mvtnorm integrates with its minimum number of points (752 in three dimensions), and its probability at its quantile is 1e-3 off the target, more than its tolerances. | R: mvtnorm |
| D1119 | 1.35.1 | `pmvt` | (未訳) **A two-dimensional t far in the upper tail with a large df** (`pmvt`, 1.35.1): for df 89651, lower limits 5.658 and 6.889 and rho 0.5 mvtnorm gives 3.54e-14 (error 1e-15), where the normal's probability is 1.9151e-14 and the t's can be only a few per mille above it at that df (rStats.js 1.9318e-14). | R: mvtnorm |
| D1124 | 1.35.1 | `qunif` | (未訳) **Uniform quantiles where one end is 1e15 times the other** (`qunif`, 1.35.1): R's min + p (max − min) cancels: 0 for `qunif(1, -2.5e198, 2.787)`, where rStats.js gives 2.787 (and −1.6e135 and −3.4e-73 in two more cases R gives 0 for); as D0407. | R: R 本体 |
| D1125 | 1.35.1 | `qt` | (未訳) **The central t quantile at a log p below −300** (`qt`, 1.35.1): R loses digits (`qt(-468.0916, 1.66, log.p = TRUE)` R −1.7025e122, mpmath and rStats.js −1.6957486969319e122); as D0193. |  |
| D1126 | 1.35.1 | `dhyper` | (未訳) **The hypergeometric log density near 0 with m or n above 1e10** (`dhyper`, 1.35.1): R is 4e-6 relative off (`dhyper(1, 412141592897, 7, 1, log = TRUE)`; mpmath and rStats.js −1.69844541792945e-11). |  |
| D1127 | 1.35.1 | `dlogis` | (未訳) **The logistic density with a tiny scale** (`dlogis<code>, 1.35.1): where exp(−&#124;x − location&#124; / scale) underflows but the density, divided by the scale, does not, R gives 0 (</code>dlogis(2.05e-185, 0, 2.41e-188)`; mpmath and rStats.js 9.5767931725e-182); as D0368. | R: R 本体 |
| D1128 | 1.35.1 | `plnorm` | (未訳) **The log-normal distribution function with sdlog 0 or below 1e-15** (`plnorm`, 1.35.1): R's rounded log q − meanlog decides the side of the point mass (`plnorm(922.41939924003941, 6.827, 0)` R 1, where log q − meanlog is −1.57e-17 and rStats.js gives 0), and for a tiny sdlog R gives 0.5 where the probability is 1 or 8.4e-8188839562352687201473018201778219286817341 (mpmath). | R: R 本体 |
| D1129 | 1.35.1 | `dgamma` | (未訳) **The gamma density with a shape below 1e-100** (`dgamma`, 1.35.1): R underflows on the way to 0 where its own log density is finite (`dgamma(7.98e-282, 1.45e-120, scale = 9.56e-285)` R 0, its log −463.595033739635; rStats.js e^−463.595). |  |
| D1130 | 1.35.1 | `pweibull` | (未訳) **The Weibull log upper tail where x / scale overflows and the shape is tiny** (`pweibull`, 1.35.1): R gives −Inf where the value is −(x / scale)^shape = −1 (`pweibull(1e300, 2.26e-89, 2.37e-267, lower.tail = FALSE, log.p = TRUE)`). | R: R 本体 |
| D1131 | 1.35.1 | `pf` | (未訳) **The central F distribution function with df2 below 1e-100** (`pf`, 1.35.1): where df1 q / (df1 q + df2) rounds to 1 R gives 1 (`pf(1e300, 16.653, 8.8e-117, log.p = TRUE)` R 0; mpmath at 800 digits and rStats.js −261.0566871132975). | R: R 本体 |
| D1132 | 1.35.1 | `dnbinom` | (未訳) **The negative binomial density at 0 with a size below 1e-100 and mu above 1e100** (`dnbinom`, 1.35.1): R gives 0 (−Inf on the log scale) where the density is (size / (size + mu))^size (log −1.0089864742682863e-196 by mpmath and rStats.js). | R: R 本体 |
| D1133 | 1.35.1 | `dlnorm` | (未訳) **The log-normal density where x · sdlog overflows** (`dlnorm`, 1.35.1): R gives 0 and −Inf on the log scale (`dlnorm(1e300, 11.927, 8.99e52, log = TRUE)`; mpmath and rStats.js −813.62493416352314); as D0279. | R: R 本体 |
| D1134 | 1.35.1 | `qgamma` | (未訳) **The gamma quantile with a shape below 1e-100 and a scale above 1** (`qgamma`, 1.35.1): where the quantile underflows R returns the smallest normal double 2.225e-308 (`qgamma(0.912, 9.28e-158, scale = 1.31e17, lower.tail = FALSE)`; 0 with scale 1); rStats.js 0 (mpmath log q −2.6e157). | R: R 本体 |
| D1135 | 1.35.1 | `pinvgamma` | (未訳) **extraDistr's inverse gamma distribution function for a large alpha** (`pinvgamma`, 1.35.1): for alpha above 1e15 extraDistr works at the rounded beta / x, whose rounding is up to eps √alpha standard deviations: 0.5 for `pinvgamma(1.28e-243, 1.23e244, 15.67, log.p = TRUE)` where the probability is 1, 0.7 % off at `pinvgamma(5.0577820892055301e-26, 1.98e25)` (R 1.7781e-244, mpmath and rStats.js 1.765456058876596e-244); beta ≤ 0 is an error in rStats.js (as D0142). | R: extraDistr |
| D1137 | 1.35.1 | `qinvgamma` | (未訳) **extraDistr's inverse gamma quantile with alpha below 1e-100** (`qinvgamma`, 1.35.1): 1.3 % off or more (`qinvgamma(-363.0, 8.5e-116, 5.3e-284, log.p = TRUE)` R 5.733e-286, mpmath and rStats.js 5.6596523345297122e-286), and 2^1022 = 4.49e307 where the quantile is Inf. | R: extraDistr |
| D1139 | 1.35.1 | `dpareto` | (未訳) **extraDistr's Pareto density for a large a** (`dpareto`, 1.35.1): at x = b the density is a / b, but extraDistr gives 1.3997e15 for a = 1e15 (1.3774e15), 1.17e16 for 1e16 and 1 for 1e20 (`dpareto(0.726, a, 0.726)`); rStats.js a / b. | R: extraDistr |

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
| D1145 | 1.35.1 | `gamma` | (未訳) **R's gamma and beta lose up to 1e-13 relative** (`gamma`, `beta`; 1.35.1): gamma above x = 10 and for negative non-integers (its Stirling and reflection steps: `gamma(-29.03)` 1.4e-14, `gamma(163.2)` 5e-14 relative off), beta where a or b is above about 10 or negative; rStats.js is within 3e-16 (as D0052). | R: R 本体 |
| D1146 | 1.35.1 | `erfcinv` | (未訳) **pracma's erfcinv where z / 2 is subnormal** (`erfcinv`, 1.35.1): pracma computes it through qnorm(z / 2) and loses digits there; rStats.js keeps them. | R: pracma |

<a id="r-inaccurate-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0056 |  | `sum` | で、値が 3 つ以上の桁の帯に分かれ、あとで打ち消し合う場合: R の long double は 64 ビット、rStats.js の double-double は 106 ビットを保つので、ほかよりずっと小さい帯は丸めで消えます。`sum(c(1e308, 1e100, 1, -1e308, -1e100))` は R で -1e100、`sum(c(1e20, 1e3, 1e-10, -1e20, -1e3))` は -1000 で、厳密な値は 1 と 1e-10 です。rStats.js は double-double が失った量の上界を数え、それが丸めた結果を変えうるときだけ和を厳密に (BigInt で) 作って 1 回で丸めます: 1 と 1e-10 (Issue #374)。それ以外の和は変わりません。 | R: R 本体 |
| D0057 |  | `mean` | で同じような値の場合: R の `mean(c(1e308, 1e100, 1, -1e308, -1e100))` は -2.2e99、`mean(c(1e20, 1e3, 1e-10, -1e20, -1e3))` は -360 で、厳密な平均は 0.2 と 2e-11 です。rStats.js は平均 (と、それを使うすべての統計量) にも同じ上界を使い、それが丸めた平均を変えうるときだけ厳密な和から平均を作ります: 0.2 と 2.0000000000000002e-11 (Issue #473)。それ以外の平均は変わりません。 | R: R 本体 |
| D0058 |  | 平均が大きく散らばりが小さいデータ (1e8 + 1e-3 のノイズ) の分散と相関 | **R:** 分散が 1.4e-11、`cor` が 2e-10 ずれる<br>**rStats.js:** double-double で総和 |  |
| D0118 |  | 平均が大きくばらつきの小さいデータの `skewness`・`kurtosis`・`cv` | **R:** e1071 は double に丸めた平均を引くので、歪度が相対 8e-5、尖度が 2e-6 ずれる (1e8 + 1e-3 のノイズ)<br>**rStats.js:** double-double の平均からの偏差。60 桁の値と一致 | R: e1071 |
| D1024 | 1.34.1 | `lowess(c(4.807, 5.816, 1.83), c(3.62, 2.548, 4.998), f = 1)` (局所直線が厳密に通る 3 点。既定の iter = 3) | **R:** 4.998, 2.548, 2.548 (頑健化の重みが丸めの残りで決まり、4.807 の点を落とす)<br>**真値 (Rmpfr):** 4.998, 3.62, 2.548 (データそのもの)<br>**rStats.js:** データそのもの (1.34.1: 残差がすべて y の尺度の丸めの残りなら反復を止める) | R: R 本体 |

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
| D1322 | 1.35.1 | `free1way` | (未訳) **free1way's optimiser warnings and likelihood-ratio and Rao limits** (`free1way`, 1.35.1): R warns ("NA/NaN function evaluation", "unsuccessful optimisation in free1way") at an estimate that agrees with rStats.js's; R's likelihood-ratio and Rao limits are about 1e-6 from rStats.js's, which are closer to the roots. | R: R 本体 |

<a id="r-inaccurate-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0120 |  | `TukeyHSD` | **R:** R の `ptukey`・`qtukey` (D0005)。df = 5 で p 値が 3e-6 ずれる (2 群なら t 分布から決まる)<br>**rStats.js:** 高精度の値と一致 | R: R 本体 |
| D0127 |  | Dunnett 型の p 値 (multcomp の Dunnett、PMCMRplus の `dunnettTest` と single-step の `kwManyOneDunnTest`・`manyOneUTest`) | **R:** mvtnorm の乱数を使う積分で、絶対 1e-3 程度。実行ごとに変わる (種で固定)<br>**rStats.js:** 1 次元積分で厳密に | R: PMCMRplus, multcomp, mvtnorm |
| D0128 |  | 多重比較 (Steel-Dwass、Games-Howell、Tukey) のステューデント化範囲の p 値 | **R:** R の `ptukey` は 8 桁程度 (テストで最大 3.4e-8 ずれる)<br>**rStats.js:** 完全な精度 | R: R 本体 |
| D0885 | 1.28.0 | 同時確率は厳密 | 多対一の single-step の p 値 (`kwManyOneConoverTest`・`frdManyOneNemenyiTest`) は多変量 t・正規の確率を厳密に計算します。R は乱数で積分します (pmvt と、abseps 1e−3 の pmvnorm。最大 1e−4 ずれ、乱数の種で変わる。3 群では厳密)。スチューデント化範囲の p 値は rStats.js の ptukey を使います (R のものは約 8 桁、1e−12 程度より小さいと 0)。 | R: Exact |

<a id="r-inaccurate-effect-sizes-and-power"></a>

### 効果量・検出力・標本サイズ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0125 |  | 非心分布を使う検出力の計算 (`power.t.test`、`power.anova.test`、`pwr.*`) | **R:** R の非心 t は 1e-12 程度、非心 F は 1e-9 程度の精度 (自由度 4e5 を超える t は近似式) なので、検出力とそこから解いた標本サイズが最大 3e-8 ずれる<br>**rStats.js:** 正確な非心分布。解く量は R と同じ `uniroot` の呼び出し (同じ区間と許容) なので、R の許容の精度のまま | R: pwr |
| D0126 |  | effectsize の信頼区間 (`cohens_d`、`hedges_g`、`eta_squared` など) | **R:** 非心度を Nelder-Mead (`optim`) で探すので、限界が 1e-9 程度、最大で相対 3e-3 ずれる (偏 η² の上限が 0.25111 でなく 0.25181)<br>**rStats.js:** 厳密な限界 | R: effectsize |
| D0132 |  | TOSTER の標準化平均差の非心 t による限界 (`smd_ci = "nct"`) | **R:** 最適化 (`optimize`、`nlm`) で求めるので相対 1e-9 程度ずれる (テストでは最大 7e-9)<br>**rStats.js:** `cohensD` と同じく非心 t 分布の根。非心度が 37.62 を超えると R の `pt` 自体が正規近似 (Abramowitz and Stegun 26.7.10) を使うので、R の `pt` の根はそこでずれる (非心度 50 で 1%: 8 個の値の 1 標本で g が 11.2 のとき上限 15.96 に対して 15.80) | R: TOSTER |
| D1073 | 1.35.0 | `ph2single` | (clinfun の ph2single、1.35.0): 第 1 種の過誤は二項分布の上側確率です (clinfun の 1 − pbinom は 1e-4 より下で桁を落とします)。clinfun が返らない、デザインのない入力 (pu ≥ pa、ep1 = 0) はエラーです。 | R: clinfun |
| D1074 | 1.35.0 | clinfun の gsdesign.normal・.binomial・.survival | (`gsdesignNormal`・`gsdesignBinomial`・`gsdesignSurvival`、1.35.0): 根は uniroot の既定の許容 (約 1e-4) で、3 回以上の解析では交差確率を mvtnorm のランダム化された pmvnorm (許容 1e-5) で求めます。2 回の解析の境界は約 1e-6 ずれ (clinfun の定数での第 1 種の過誤は 0.0499997)、標本サイズは 2e-5 〜 4e-4 ずれ、3 回以上では実行ごとに 4 桁目が変わります。rStats.js は交差確率を再帰的な数値積分 (約 1e-10) で、根を 1e-13 まで求めます。 | R: clinfun, mvtnorm |
| D1075 | 1.35.0 | power.stratify | (`powerStratify`、1.35.0): powerSurvEpi は (ssize.stratify(power) − n)² を optim で最小化して検出力を求めますが、切り上げた標本サイズが n になる所で目的関数は平らです。そのため台地の 1 点を返し (n = 146 で式の 0.901213 に対して 0.900399)、台地が開始点から遠いと探索範囲の端 0.001 か 0.999 で止まります (fixture の n = 50 と 5000)。rStats.js の powerStratify は式を厳密に解きます。 | R: powerSurvEpi |
| D1077 | 1.35.0 | `epiSssimpleestc` | (epiR の epi.sssimpleestc、1.35.0): N があるとき epiR は Levy と Lemeshow の z² N σ² / (z² σ² + (N − 1) ε²) を使い (ヘルプの n / (1 + n / N) ではない)、rStats.js も同じです。N がないとき epiR は同じ式に N = 10^7 を入れ (z² σ² / ε² = 34.5731294 に対して 34.5730133)、rStats.js は無限母集団の式を使います (相対 3e-6。fixture では丸めた値は同じ)。 | R: epiR |
| D1306 | 1.35.1 | `cohensD` | (未訳) **Cohen's d of data with a large common offset** (`cohensD` and the other standardized differences, 1.35.1): on 1e8 plus values of 1e-5 R's d is up to 1.5e-5 relative off; rStats.js's is the exact d. | R: R 本体 |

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
| D1363 | 1.35.1 | `mcreg` | (未訳) **Method comparison on an offset of 1e8** (`mcreg`, 1.35.1): mcr's sums of squares about the means lose their digits (intercepts 1e-6 to 1e-1 relative off); rStats.js subtracts a reference value first. | R: mcr |

<a id="r-inaccurate-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0119 |  | 平均が大きくばらつきの小さいデータや、値がすべて等しいデータの一元配置 `aov`。完全に当てはまる当てはめの `summary(aov(...))` (`Error()` があれば各層) と `anova(lm(...))` | **R:** R は QR 分解で当てはめるので、平方和が 6e-8 ずれる (1e6 + 1e-3 のノイズ)。値がすべて等しいと丸めの残りから F = 1 や 0.6、群ごとに一定なら 5.9e30 や 3.4e64 (y = 1, 1, 2, 2 の `aov(y ~ g)`)<br>**rStats.js:** 平方和の誤差は数 ulp (応答を [1, 2) に正規化した当てはめの QR)。残差平方和が応答の平方和 (重み付き、中心化しない) の 1e-24 倍未満なら、`Anova` と同じく丸めの水準として 0 とし、その水準の項の平方和も 0 とする: F = Inf と p = 0、値がすべて等しいときは NaN (`aovSummary` (`Error()` のある当てはめでは各層) と `anova` の逐次の表) | 回帰; R: stats4 |
| D0121 |  | ほぼ共線な列の `lm` (1e6 + ノイズと切片) | **R:** 係数が 60 桁の値から 1.7e-9 ずれる<br>**rStats.js:** 3.6e-11 (どちらも eps と条件数の積の範囲) |  |
| D0122 |  | 平均の大きいデータ (1e6 + ノイズ) の formula の `lm` と `anova` | **R:** 係数が厳密な有理数の値から最大 1.5e-11、R² が 2.8e-12 ずれる。0 に近い平方和は相対 1.6e-10 ずれる<br>**rStats.js:** double-double で当てはめる。厳密な値との差は 7e-15 以内 |  |
| D0124 |  | `contr.poly(k)` (rStats.js では lmer の `contrasts: "contr.poly"`) | **R:** 得点のべき乗の QR で作る。要素が k <= 15 で最大 3e-13、k = 16 で 1.3e-12、k = 20 で 6e-11 ずれ、k = 23 からは高次の列がまったく別のベクトル (誤差 0.9。k = 24 では QR の数値的なランクが 22)<br>**rStats.js:** すべての k で、3 項漸化式と全体の再直交化で作る直交多項式。厳密な値との差は 6e-16 以内 (k = 2〜26)。そのため水準が少なくても最終桁は R と違う | R: R 本体 |
| D1261 | 1.35.1 | `seContrast` | (未訳) **Responses and inputs near 1e300, 1e308 or 1e-300 in the ANOVA helpers, the self-starting models and rlm** (`seContrast`, `modelTables`, `SSlogis` and the other self-starting models, `rlm`; 1.35.1): R's QR, sums of squares and products overflow or underflow ("NA/NaN/Inf in foreign function call", NaN, Inf; Vm·input / (K + input) Inf and 0·Inf NaN in a gradient), and MASS's rlm loses accuracy or stops; rStats.js's results are those of the data scaled by a power of 2 and scaled back (as D0684), or the limits (Vm, 0) of a self-starting model. | 回帰; R: MASS |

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
| D1012 | 1.34.1 | 逸脱度の単位が非常に小さい `glm` (gaussian・quasi・poisson で応答が 1e-8 付近、inverse.gaussian で 1e8 以上。log リンクの `y ~ g` で y が約 5e-8) | **R:** 規則 \|dev − dev_old\| / (\|dev\| + 0.1) < epsilon が、逸脱度が約 1e-15 のため 1 回目の反復の後で成り立つ。iter 1 で `converged`、傾き 0.435 (最尤は 0.281。応答を 2^27 倍した R 自身の当てはめがそれを与える)<br>**rStats.js:** 最尤の当てはめ (1.34.1)。規則の 0.1 を、逸脱度の単位 (分散 mu^p の応答の 2 − p 乗と事前の重み) が 2^-20 未満のときはその単位で取る (応答と重みを 2 のべきで割った当てはめと同じ規則)。反復は増える (`maxit = 3` では R が 1 回で止まる所で収束しないまま終わることがある) | R: R 本体 |

<a id="r-inaccurate-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0786 | 1.18.0 | `qvcalc` | `qvcalc` は分散の対数の最小二乗を収束まで解きます。R の最適化は 1e-8 ほど手前で止まります。 | R: qvcalc |
| D0954 | 1.34.0 | 下の裾の奥での `SSlogis` の勾配 | `xmid`・`scal` についての微分は真の小さな値です (試験のケースで入力 -1000 のとき -2.7e-290)。R は 0 を返します ((1 + exp(t))² が t > 354 で溢れるため)。 | R: R 本体 |
| D0985 | 1.34.0 | `polr` の最大点 | R の polr は切断点で最大点から 3e-4 離れて止まることがあります (optim の相対許容誤差)。そこでは R の clm は rStats.js と一致します。 | R: MASS, ordinal |
| D1037 | 1.34.1 | `nls` (相対オフセットの収束判定の既定 `tol = 1e-05`) | **R:** 最小二乗解の手前で止まる: 推定値が相対で最大 1e-5 ずれ、残差平方和がわずかに大きい (Puromycin、SSlogis と SSfpl の DNase、Orange、Loblolly、SSfol の Theoph、SSbiexp の Indometh、SSlogis の ChickWeight、cars)。`nls.control(tol = 1e-8)` では推定値が rStats.js の値と 1e-8 で一致<br>**rStats.js:** 最小二乗解 (残差平方和は同じか小さい) | R: R 本体 |
| D1268 | 1.35.1 | `geeglm` | (未訳) **geeglm on covariates near 1e±300 or of 1e8 + x** (`geeglm` and its anova and QIC; 1.35.1): geepack's iterations lose the column near 1e±300 (NaN, Inf or zero covariances, estimates far off), and at 1e8 + x its rank check refuses the model matrix ("Model matrix is rank deficient; geeglm can not proceed"), its Wald test's solve fails ("system is computationally singular") or its sandwich loses digits (a standard error 0.0050007 against 0.0050367 of geepack's own fit of x − 1e8); rStats.js fits the column scaled by its power of 2 and is equivariant (as D0654). | R: geepack, sandwich |
| D1273 | 1.35.1 | `glmnet` | (未訳) **glmnet on columns of extreme scale** (`glmnet`, `cvGlmnet`; 1.35.1): R does not fit a column near 1e154 or larger (its sums of squares overflow) or whose deviations are below 1e-60 (the coefficient 0, or 9.9e35, at every lambda), and its standardization of a column whose mean is a million times its standard deviation or more loses digits (a variance of exactly 84 for the column's 84.51), so the lambdas and all that follows differ; rStats.js fits the column by its size, the standardized fit not depending on the column's units. | R: glmnet |
| D1275 | 1.35.1 | `glmnet` | (未訳) **glmnet's null fits** (`glmnet`, `cvGlmnet`; 1.35.1): where every coefficient is 0 the fit is the null model and its deviance ratio 0 in rStats.js, where R's is the difference between its two fits of the intercept (2e-8, 3e-10); cv.glmnet's nzero at the first lambda of a ridge path counts R's coefficients near 1e-36, where rStats.js has 0. | R: glmnet |
| D1283 | 1.35.1 | `nls` | (未訳) **nls's covariance of a formula without a gradient on a response far from 0** (`nls`, `nlsVcov`; 1.35.1): R differentiates numerically by forward differences, which lose digits on 1e8 + y, so its covariance is off (var(b) 2.9e-4 where it is 4.73e-4; 4.75e-4 with central differences); rStats.js differentiates the formula analytically. |  |
| D1285 | 1.35.1 | `polr` | (未訳) **polr's fits that stop short and its Hessian** (`polr`, `polrSummary`, `polrConfint`; 1.35.1; as D0985): R's BFGS takes no step with maxit below 1, stops early with reltol 1e-4, and on a covariate near 1e8 or a weight 1e8 times the others stops on its relative criterion; its finite-difference Hessian is further off where the third derivatives are large (a standard error 0.2 % apart), and with a weight of 1e8 its deviance is off by the heavy row's rounding times 1e8; rStats.js polishes with Newton steps and takes the exact Hessian (its deviance the larger by at most 1e-8 relative). |  |
| D1289 | 1.35.1 | `clmConfint` | (未訳) **clm's profile intervals where R took too few steps** (`clmConfint` with method profile, 1.35.1): R warns "profile may be unreliable for x1 because only 5 steps were taken down" and its limits are those of a spline through those steps; rStats.js solves for the exact limits. |  |
| D1300 | 1.35.1 | `survreg` | (未訳) **survreg's floor on a row's log-likelihood** (`survreg`, `tobit`; 1.35.1): R puts −200 for the log-likelihood of a row whose probability underflows (a weight of 1e8 that makes the start's scale tiny, an outlier, x of extreme units), so its iterations climb a likelihood that is not the model's and stop elsewhere (its reported log-likelihood is not the true one at its own estimates); rStats.js keeps the true likelihood. | 生存時間解析 |

<a id="r-inaccurate-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1050 | 1.35.0 | glmer の当てはめのプロファイル区間 | : R の端はプロファイル表の補間で、相対で最大 1.7e-4 ずれます (cbpp の nAGQ 1・5・25、nAGQ 7 の Poisson、nAGQ 3 の Bernoulli)。R の端での offset による当てはめ直しの ζ は 1.96019 (cbpp の period2、nAGQ 1)、−1.960003 / 1.959937 (Bernoulli の x) で、±1.959964 ではありません。rStats.js は ζ の根を 2e-10 まで求めます (自身の offset による当てはめ直しで ζ = ±z を 1e-8 で確認)。1.35.0 から nAGQ > 1 の当てはめのプロファイルも (AGQ の逸脱度で) 計算します。 | R: lme4 |
| D1079 | 1.35.0 | 二項の identity リンクで nAGQ > 1 の glmer (dat.bcg の rma.glmm の RD・PR、ML。1.35.0) | **R:** 有限差分のヘッセ行列の警告つきの推定値で、その点の logLik は −Inf (RD −0.02494、PR 0.01632) R の推定値は nAGQ = 0 のものとビット単位で同じで、警告はありません。R は確率を切り詰めず、[0, 1] の外の節点が 1 つでもあると対数尤度全体が −∞ になります (外部の読み手の説明を設計したデータで確認: experiments/feat135-mixfix-agq1.R)。<br>**rStats.js:** 確率が [0, 1] の外になる求積の節点の尤度を 0 とした AGQ 逸脱度の最適値 (RD −0.02454、PR 0.01738)。R の推定値での逸脱度はこれより高い。ラプラス近似 (nAGQ = 1) の当てはめは lme4 の精度で R と一致 | R: lme4 |
| D1084 | 1.35.0 | 1e-4 付近の単位の共変量の変量傾きを持つ `lmer` の当てはめの emmeans の Kenward-Roger (pbkrtest、1.35.0) | **R:** 分散パラメータの情報行列の固有値の絶対値の最小が 1e-10 以下だと、逆行列から一般化逆行列 (MASS の ginv) に切り替わる (データの単位での絶対の閾値)。傾きの分散が落ち、標準誤差が 4 % 小さい<br>**rStats.js:** どの単位でも逆行列。共変量を 1 に近い単位にした R の値は rStats.js の値 (1e-7) | R: MASS, emmeans |
| D1106 | 1.35.1 | `bootMerLmer` | (未訳) **A bootstrap refit of lmer on a few rows fitted nearly exactly** (`bootMerLmer`; 1.35.1): on 5 rows with sigma 0.026 lme4 reports a −2 log L 1.9e-6 below rStats.js's, which is the minimum of the profiled criterion (rStats.js's criterion at lme4's θ and from 1e-8 to 1e-2 is not lower). | R: lme4 |
| D1107 | 1.35.1 | `confintLmer` | (未訳) **The profile intervals of a fit whose random-effect standard deviation is 0 at the estimate** (`confintLmer`, `confintGlmer` with method profile; 1.35.1): away from the estimate the minimum over that standard deviation is inside, where rStats.js finds it; lme4's limits there are not roots of the signed root of the deviance (by the likelihood itself, ζ 1.651 for 1.960 at its sigma limit, 1.905, 2.380, 1.542 and 1.584 at its intercept limits for 1.960, 2.576, 1.645 and 1.645; rStats.js's within 5e-8). | R: lme4 |

<a id="r-inaccurate-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0105 |  | Cholesky 分解で落とされる、ほぼ共線な列 (x2 = x1 + 1e-6 e) のある `coxph` | **R:** survival の cholesky2 がその列の残差の積を残し、chsolve2 と chinv2 がそれを使う。係数と分散が、その列を除いた当てはめと 4e-12 ずれる<br>**rStats.js:** 落とした列を 0 にする。その列を除いた当てはめとビット一致 | R: survival |
| D0865 | 1.26.0 | 境界の分散は 0 です | IPL を u = Λ⁻¹b で計算するので分散 0 (その項のないモデル) でも定義され、R の探索が小さな正の値 (最大が 0 のデータで 4e−4) で止まるところを 0 にします。相関のあるブロックは相関 ±1 に達しえます。1.34.0 の照合 (群間分散が境界にある例) では、rStats.js の最大は分散 0 で coxph の fit の対数尤度 (−15.46991)、R は小さな正の分散で −15.47098 で止まり、予測と尤度比の統計量 (`coxmePredict`・`coxmeAnova`) もその分違います。 | R: R 本体 |
| D1080 | 1.35.0 | 共変量を 1e−150 倍 (10 観測の例では約 3e−6 倍以下)、または 1e16 倍以上した crr (1.35.0) | **R:** 係数 0 で収束と報告 (スコアが共変量の尺度なので β = 0 で判定が通る)。1e16 倍あたりから反復を使い切る<br>**rStats.js:** 元の共変量の係数を倍率で割った値。列を 2 のべきで割って当てはめ、2^−16〜2^40 の外では収束の判定をその列で行う |  |

<a id="r-inaccurate-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0670 |  | 大きな標本での `escalc` の `"SMD"` | R の Hedges の補正は、2 つの対数ガンマの値の差で桁を失います (1 群 1e6 で相対誤差約 1e-9、1e9 で約 4e-6)。rStats.js は、自由度が大きいときガンマの比の漸近展開を使います。 |  |
| D0806 | 1.20.0 | `rma` | `rma` は REML と ML で metafor の止め方を保ちます (tau2 の変化が絶対値で 1e-5 を下回るまでの Fisher scoring。最大の手前で小さな正の tau2 が残ることがあります)。メタ分析の関数は最大点まで反復します (D0829)。1.34.1 から、0 より下に行く Fisher scoring の一歩は、0 から尤度が下がる (最大が境界にある) なら 0 へ、そうでなければ半減します (?rma.uni の step halving)。それまでは 0 で切っていたため、最大から遠い 0 で止まることがありました (r = 0.99、n = 1000、sm "COR" で最大 0.0275 のところ tau2 0)。R が半減して小さな正の tau2 になり rStats.js が 0 に留まる所では、0 での対数尤度のほうが高くなっています。 | R: meta, metafor |
| D0829 | 1.21.0 | `metagen` | metafor は tau2 の変化が絶対値 1e-5 未満になると Fisher scoring を停止しますが、これは REML 尤度の最大値に達する前です (3 研究の場合は 0.0463221 で停止し、最大値は 0.0463207)。データの尺度を変えると相対的な結果も異なります。1.21.0 からは `metagen` と、それを基にする関数 (`metabin`、`metacont`、...、`trimfill`、`metainf`、`metacum`、`metaSubgroup`) は最大値まで反復します。R の `control = list(threshold = 1e-14)` と一致し (R の `trimfill` は control なしで再当てはめします)、どの尺度でも同じ結果になります。`rma` は metafor の既定を維持します。 | R: metafor |
| D0874 | 1.27.0 | rma.mv と rma.glmm は最適点まで最大化します | metafor の nlminb (rma.mv) と glmer・nlminb の探索 (rma.glmm) は最適点の手前で止まるため、成分と係数は R と最大で相対 1e−5 違います (rma.glmm の UM.RS の標準誤差は glmer の止まった点でのHessian のため最大 4e−3)。対数尤度は R を下回りません。成分を固定すると、rma.mv の ML・REML の対数尤度・係数・標準誤差はR と全桁一致します。境界の相関はちょうど ±1 (R は 0.99999999999)、0 の成分はちょうど 0 です。 | R: metafor |
| D1026 | 1.34.1 | moderators の有無どちらの tau2 も丸め程度の `rma(..., mods)` (締めた閾値の REML が 6.5e-14 で止まる) | **R:** 二つの丸め残差の比から R2 = 80.8%<br>**rStats.js:** 0 (どちらの tau2 も 0) |  |
| D1055 | 1.35.0 | tau2 の一般化 Q の区間 | (type "GENQ" の `confintRma`、1.35.0。推定量 GENQ・GENQM の既定): rStats.js は P(Q_a ≤ q_obs \| tau2) = 1 − α/2 と α/2 の根を返します (独立の Imhof 積分で 1e-12 まで確認)。R の端は dat.bcg で最大相対 1e-3、乱数のデータで 6e-3 違います (control tol 1e-13 でも。GENQM の推定値 (中央値) は 1e-12 で一致): R の Q_a の分布か根の探索が裾で不正確です。 R の分布関数は CompQuadForm の Farebrother 法 (既定の精度 1e-10) で、R はその異常終了の知らせを調べません (外部の読み手の説明)。control の tol は根の探索の許容にしか効きません。 | R: metafor |
| D1059 | 1.35.0 | rmaGlmm の試験的な尺度 | : RR・RD・PLN・PR は metafor の試験的なモデル (log と identity リンクの二項、警告つき) に従います。metafor の glmer が途中で止まる所 (RR の UM.FS: max\|grad\| 0.0046) では、rStats.js の推定値は最大 2e-4 違います (1.27.0 の Choice 1 と同じく最適点まで最大化)。RD (UM.FS) と PR の ML は、[0, 1] の外になる求積の節点の尤度を 0 とした AGQ 逸脱度で当てはめます。metafor の lme4 の当てはめは、その推定値で対数尤度が −Inf です (D1079)。 | R: lme4, metafor |
| D1062 | 1.35.0 | 空間の range の confintRmaMv | は profile の切断値での根か境界 0・Inf を返します。metafor の区間は探索の端 est/10 と 10 est で終わり、そこではまだ profile が切断値の上です (SPEXP の例: (0.109, 10.9) に対して (0, 1712))。 | R: metafor |
| D1334 | 1.35.1 | `baujat` | (未訳) **baujat and influence on effects near 1e8 with tiny standard errors** (`baujat`, `metainf`; 1.35.1): R's contributions and influences of equal effects are rounding noise of the pooled estimate (rStats.js's 0), and for effects 1e-4 or less apart they lose up to 2 % in TE − TE.common; rStats.js works on the effects' differences. | R: R 本体 |
| D1339 | 1.35.1 | `rma` | (未訳) **Meta-analyses of estimates near 1e±150, with an offset of 1e8 or a weight of 1e8** (`rma`, `rmaMv` and the rest, 1.35.1): metafor's sums lose their digits (QM, H², tau2 and the standard errors off, NA where rStats.js is finite; rma.mv's coefficients 1e133 apart, NaN at 1e-150); rStats.js scales by powers of 2 and subtracts the common value (as D0809). | R: metafor |
| D1342 | 1.35.1 | `rmaMv` | (未訳) **rma.mv's tolerances** (`rmaMv`, `confintRmaMv`, `profileRmaMv`, `predictRmaMv`; 1.35.1): metafor finds the profile bounds with uniroot's default tolerance (about 1.2e-4) and its estimates at nlminb's default tolerance (a large component 2e-5 off, 6.16842 for 6.16853, with the profile's default range following it; prediction intervals about 1e-6 apart); rStats.js's are to 1e-10. | R: metafor |
| D1343 | 1.35.1 | `confintRmaMv` | (未訳) **The upper bound of a variance component in confint of rma.mv** (`confintRmaMv`, 1.35.1): metafor's search stops at max(10, 100 est) and reports that end, without a warning, where the profile is still above the cut; rStats.js widens until it crosses. | R: metafor |

<a id="r-inaccurate-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1032 | 1.34.1 | 推定できない行のある族への emmeans の Scheffé 調整 | **R:** 全行の階数 ("with rank (varies)"。6 セル平均の 15 の差で 1 セルが推定不能のとき、臨界値 sqrt(5 F(0.95; 5, 6)) = 4.684。推定できる差の階数は 4)、またはエラー "NA/NaN/Inf in foreign function call"<br>**rStats.js:** 推定できる行の階数 | R: emmeans |
| D1040 | 1.34.1 | inverse リンクの Gamma の当てはめで、参照格子のセル (データのないセル) の線形予測子が負のときの emmeans | **R:** それらのセルの逆変換した予測が Inf (予測子が 0 であるかのように)。`regrid = "response"` では格子の全行が NaN (平均が NaN で標準誤差は有限)<br>**rStats.js:** 1 / η (負の平均) と regrid した平均 | R: emmeans |
| D1041 | 1.34.1 | inverse リンクの Gamma の当てはめで、参照格子のセル (データのないセル) の線形予測子が負のときの emmeans | **R:** それらのセルの逆変換した予測が Inf (予測子が 0 であるかのように)。`regrid = "response"` では格子の全行が NaN (平均が NaN で標準誤差は有限)<br>**rStats.js:** 1 / η (負の平均) と regrid した平均 | R: emmeans |
| D1044 | 1.35.0 | 偏りの補正は厳密な導関数で | (`emmSummary` の `biasAdjust`、1.35.0): 偏りを補正した逆変換 h(η) + h''(η) σ²/2 とその SE は h''・h''' の閉じた形で計算します (R は数値微分: 値が相対 1e−9 程度、逆リンクの 0 の近くで SE が最大 5e−6 ずれ、sqrt の応答では η が 1e75 以上で補正が消えます)。R の log の逆変換は 2.2e−16 で下が止まります (log 応答 × 1e−150 ではどの平均も 2.2e−16)。rStats.js は止めません。片側の区間の無限の端は ±Inf です (R は NaN)。 | R: emmeans |
| D1047 | 1.35.0 | (confounded) の行 | (`jointTests`、1.35.0): rStats.js は "(confounded)" の行の F を丸めない F から計算します。R は 3 桁に丸めた F から計算します (差は最大 2e−3 程度)。df2 は R と同じく、グリッドの隣接対比 (consec) の同時検定のものです。R は df1・df2 を小数 2 桁に丸めます。推定できない方向が 2 つ以上あるとき、項の df2 は零空間の基底によって変わり、R はそれを特異値分解から取るため rStats.js は再現しません (例で 67.07 と R の 67.02)。R が失敗する所 ("numbers of columns of arguments do not match": 一部のモデルで空のセルが 2 つ以上、応答 × 1e−300) と NaN を返す所 (× 1e300) でも、rStats.js は検定を返します。 | R: emmeans |
| D1109 | 1.35.1 |  | (未訳) **emmeans with a covariate at 1e±300** (1.35.1): R's lm, glm and emmeans lose digits (as D0121, D0122, D0839); rStats.js's means and standard errors are its own with the covariate in ordinary units, scaled back. | R: emmeans |

<a id="r-inaccurate-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1176 | 1.35.1 | `weightit` | (未訳) **Covariates near 1e±300 or of 1e8 plus differences of 1e-5 in the propensity models** (`weightit`, `match`, `balTab`; 1.35.1): R's fits lose the covariate (cross products out of range, lost digits: scores of 0.5 or the treated share, or a few digits off); rStats.js rescales each column exactly (as D0719). | R: R 本体 |

<a id="r-inaccurate-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0802 | 1.20.0 | `ets` | `hw(seasonal = "multiplicative")` と `ets` は最適点まで最適化します (R の最適化はより悪い点で止まることがあり、そのとき rStats.js の対数尤度の方が高く、短い系列では予測が数 % 違うことがあります)。 | R: R 本体 |
| D0955 | 1.34.0 | 他の根の隣に二重根がある `minRootModulus` | R の `polyroot` はそのような二重根を共役でない 2 根として 3e-8〜4e-8 ずらして返します (二重根 2 に対し `min(Mod(polyroot(c(1, -0.7, -0.05, 0.075))))` は 1.99999991)。rStats.js は重根の中心の絶対値を返します。1e-6 離れた 2 実根では、R は厳密な根から 2.5e-9、rStats.js は 7e-11 です。ほかの根が近くにない二重根は R と一致します (どちらも中心を返します)。 | 数値計算; R: R 本体 |
| D1034 | 1.34.1 | `arima` (BFGS、optim の既定の reltol 1e-8) | **R:** 最尤に届かずに止まる: 係数が相対で 1e-7 から 1e-4 ずれる (presidents、lh、LakeHuron、BJsales、WWWusage、lynx、sunspot.year、USAccDeaths、ldeaths、JohnsonJohnson。co2 の ARIMA(1,1,1)(0,1,1) は 4.8e-4)。`optim.control = list(reltol = 1e-14)` では rStats.js の値と 2e-6 以内 (co2 は 8e-6)。LakeHuron の ARIMA(1,1,1) は別の点で、対数尤度 -107.569 (reltol 1e-14 で -107.469)<br>**rStats.js:** 最大値 (LakeHuron の ARIMA(1,1,1) は -107.400、ar 0.498・ma -0.310。R は 0.826・-0.679) | R: R 本体 |
| D1035 | 1.34.1 | `ar(method = "mle")` | **R:** 最適化が最大値に届かずに止まる: 同じ次数の arima の ML 当てはめ (reltol 1e-14) から係数が相対で 1e-6 から 3.5e-4 (lynx) ずれ、x.mean も同じだけずれる (sunspot.year: 48.63、最大値では 49.77)。そのため次数ごとの AIC (WWWusage の次数 8: 93.5) と、探索が尽きた次数の警告 "possible convergence problem: optim gave code = 1" が rStats.js と同じにならない<br>**rStats.js:** 各次数の最大値 (arima の厳しい当てはめと 1.4e-6 以内。WWWusage の次数 8 の AIC は 2.28) | R: R 本体 |
| D1036 | 1.34.1 | `HoltWinters` (L-BFGS-B、optim の既定の factr 1e7) | **R:** SSE の最小に届かずに止まる: alpha・beta・gamma が相対で最大 1e-5 (USAccDeaths、乗法の JohnsonJohnson)、係数が最大 1e-4 ずれる。`optim.control = list(factr = 10)` で USAccDeaths は rStats.js の SSE に届く (2e-12)。JohnsonJohnson はまだ上で止まる (14.3531785277、rStats.js は 14.3531784803)<br>**rStats.js:** 最小値 | R: R 本体 |
| D1243 | 1.35.1 | `nsdiffs` | (未訳) **nsdiffs of a series near 1e-305** (`nsdiffs`, 1.35.1): R takes a series whose first value is below 1.5e-8 in size as constant when its mean absolute difference from that value is below 1.5e-8 (all.equal compares absolutely there), so it gives 0 for any such series; rStats.js compares relatively (the decision does not depend on the scale). |  |
| D1255 | 1.35.1 | `specPgram` | (未訳) **The smoothed periodogram of a series near 1e8 neither demeaned nor detrended** (`specPgram`, 1.35.1): R's kernel smoothing goes through fft, so the values far below the largest (1e16) are its rounding (−0.133 where the value is 4.6e-17); rStats.js sums directly. | R: R 本体 |

<a id="r-inaccurate-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1157 | 1.35.1 | `expm` | (未訳) **expm's Taylor method of order 1** (`expm`, 1.35.1): R is off by 2e-3 (exp(0.3923) is 1.480431, R 1.476904); rStats.js is within 1e-15. | R: expm |

<a id="r-inaccurate-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0956 | 1.34.0 | 重根での `polyroot` | R の `polyroot` は複素の 2 重・3 重根を 7e-9〜3e-8 割り (`polyroot(c(4, -8, 8, -4, 1))` は 1 + i の二重根に 0.99999998 + 1.00000004i と 1.00000002 + 0.99999996i)、他の根の隣の重根を共役でない 2 根として 1e-8〜1e-7 ずらして返し、根 1 と 1.000001 を持つ 3 次式では虚部を持って 5.6e-8 ずれます。rStats.js は (係数の丸めの範囲で) 重根を同じ値の組で返し、作りの根から 2e-15 以内です。実の重根は R の中心と一致し (2e-10)、他の根に近くない根は D0918 の方法のビットのままです。 | R: R 本体 |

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
| D0424 |  | R にない分布 | は extraDistr の名前と母数を使います。`darcsine`・`parcsine`・`qarcsine`・`rarcsine` (extraDistr に無い) はベータ(1/2, 1/2) を (a, b) に移したものです。b − a が溢れる場合 (a = -1e308、b = 1e308) は、半分にした尺度で計算します。無限大の形や位置の母数は極限として扱います。extraDistr の式はその端で NaN や外れた値を返します (`qkumar(0, Inf, 1)` は extraDistr で 1、ここでは 0)。x と無限大の位置が同じ符号の無限大 (`plaplace(Inf, mu = Inf)`) では極限が定まらないので、extraDistr と同じく NaN です。`qinvgamma` は `dinvgamma`・`pinvgamma` と同じく alpha <= 0 で NaN を返します (extraDistr の`qinvgamma` は alpha を確かめません)。乱数は分位関数に合わせます。無限大の形の母数 a・alpha は極限(`rkumar` は 1、`rpareto` は b、`rinvgamma` は 0。extraDistr と同じ) で、`rkumar`・`rpareto` の b と`rinvgamma` の beta が無限大なら、密度・分布・分位関数と同じく NaN です (extraDistr は 0 か Inf)。乱数はextraDistr と同じ数だけ引きます。`rlaplace` も同じく、無限大の mu は極限 mu (extraDistr と同じ)、sigma = Inf は符号に応じた極限 -Inf か Inf です (extraDistr、`qlaplace` と同じ。mu も無限大なら NaN)。extraDistr が引く指数乱数と一様乱数は引きます。sigma = Inf の Laplace 分布は、正規・ロジスティック・コーシー分布と同じく極限として扱います。有限の x で密度 0、確率 1/2 (extraDistr と同じ) で、x か mu が無限大なら NaN です。`rtriang` の端点が無限大なら `qtriang` と同じく NaN です (extraDistr は b = Inf で c が有限なら Inf)。extraDistr が引く 2 個の一様乱数は引きます。 | 乱数; R: extraDistr |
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
| D1120 | 1.35.1 | `pmvt` | (未訳) **pmvt in two dimensions far in the upper tail with maxpts below 1000** (`pmvt`, 1.35.1; a limitation): for probabilities of 1e-11 to 1e-8 rStats.js's quasi-Monte Carlo with 64 to 100 points a shift misses the small values of the chi factor that carry the tail, and its value and error estimate are too small (3.2e-13 with 7.7e-13 for R's 3.94e-11; with maxpts 1e6 3.52e-11); mvtnorm computes the two-dimensional t exactly. | R: mvtnorm |
| D1136 | 1.35.1 | `qkumar` | (未訳) **extraDistr's quantile functions just outside [0, 1]** (`qkumar`, `qlaplace` and the others, 1.35.1): extraDistr takes −1e-300 (or a log p of 1e-300) as an end of the support (`qkumar(-1e-300, 260.5, 0.0022, lower.tail = FALSE)` 1, `qlaplace(1e-300, -19.4, log.p = TRUE)` Inf), with a warning for some; rStats.js gives NaN, as R's own quantile functions. | R: extraDistr |

<a id="design-choice-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0396 |  | 添字は 0 始まりです | `sampleInt(n)` は 0..n-1 の値を返します (同じ乱数列から得た R の`sample.int()` から 1 を引いたもの)。`qr()` と `chol(x, { pivot: true })` の `pivot` も 0 始まりです。`sample(array, ...)` は R と同じく要素を返します。 | 全般 (ライブラリ全体); R: R 本体 |
| D0398 |  | 分布のパラメータはスカラーです | ベクトルとしてリサイクルはしません。第 1 引数には数値、配列、`Float64Array` を渡せます。ベクトルのパラメータには `map` を使います。`setSeed` の後に 1 つずつ引く乱数は、R のリサイクルと同じ順で乱数列を消費するので、結果は R と同じです (例: [B1](#example-b1))。 | R: R 本体 |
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
| D1141 | 1.35.1 | `rlogis` | (未訳) **rlogis with a negative scale** (`rlogis`, 1.35.1): R draws location + scale · logit(u), the mirror image, where its dlogis, plogis and qlogis are NaN; rStats.js gives NaN, as its density (the stream of uniforms is the same). |  |
| D1142 | 1.35.1 | `rweibull` | (未訳) **rweibull with scale 0** (`rweibull`, 1.35.1): R gives 0 whatever the shape, also for shape 0, which defines no distribution; rStats.js gives NaN for a shape that is not positive. | R: R 本体 |
| D1143 | 1.35.1 | `rWishart` | (未訳) **rWishart with df NaN or n not a positive count** (`rWishart`, 1.35.1): R returns NaN matrices for df NaN, and one matrix (using its draws) for n = 0, −1, NA or NaN; rStats.js stops for df NaN ("inconsistent degrees of freedom and dimension", as for any df below the dimension), returns no matrix for n = 0 and stops for the others. | R: R 本体 |
| D1238 | 1.35.1 | `rnorm` | (未訳) **Random normal values with a negative sd** (`rnorm`, `arimaSim`; 1.35.1): NaN in both; R warns "NAs produced", rStats.js's generators give no warning. | 時系列 |

<a id="design-choice-special-functions"></a>

### 特殊関数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0445 |  | `besselJ`・`besselY`・`besselI`・`besselK` | は、結果の対数の上界・下界で決まらず (結果が範囲を大きく超えるときはすぐに Inf か 0 を返す)、連分数か漸化式に数秒より長くかかる大きさでは、計算の前に RangeError を投げます。J とY: 漸近展開の外で x が nu より大きいとき、連分数は約 x - nu 項で、2^25 項までです (`besselJ(1e7, 2e5)` は 9.8e6 項で1.6 秒。`besselJ(1e8, 2e6)` は以前はループの上限 1e8 項まで回った)。転回点の近く (x が nu よりわずかに小さい) では漸化式が約 nu 回で、J は 2^31 回まで (1 回 5 ns ほど。`besselJ(1e8 - 1, 1e8)` は 0.5 秒)、Y が要るとき (`besselY` と、負の整数でない次数の `besselJ`) は 2^28 回まで (1 回 45 ns ほど) です。I と K: K の前進漸化式が約 nu 回です。2^28 回を超えるときと、I_(nu+1) / I_nu の連分数が 1e6 項で収束しないとき (x が約 5e10 より大きい) は、次数が 1000 を超えればDebye の一様漸近展開 (u1〜u4。相対誤差は指数 nu eta - x の eps 倍ほど) で求めます (`besselK(3e9, 3e8, expon.scaled = TRUE)` は当初 4.4 秒かけて Inf、その後 #492 までは RangeError だった)。そこで RangeError が残るのは、この指数の項が 2^26 を超え、結果が範囲内のときだけです (nu が 2^28 を超え、x が 0.66 nu に近いときの scaled でない I と K)。R の `besselJ` は nu = 1e6 ほどから警告付きで0 を返し、R の `besselY` はそこでも速く計算します。x が大きい漸近展開 (x が nu の約 90 倍より大きい) では、位相の補正 nu^2 / (2x) が 2^26 を超えると、J と Y は計算の前に RangeError を投げます。double で作るとこの補正の誤差はその約 1e-16 倍で、約 1e13 を超えると結果の桁が残りません (`besselJ(1e200, 1e154)` で 5e107。上限の下では相対誤差は1e-9 程度まで)。R はそこでは警告付きで NaN を返します (nu が 1e7 を超えるとすべて。#490)。 | R: R 本体 |

<a id="design-choice-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0397 |  | 行列の `cor` | は、列の自分自身との相関が定義されない対角を NaN にします。定数の列 (0/0) と、`use: "everything"` で欠損値を含む列です。R は列の中身によらず対角をすべて 1 にします (`cor(cbind(c(1, 1, 1), c(1, 2, 3)))` の [1, 1] が 1)。それ以外の対角は R と同じく 1 です。 |  |
| D0400 |  | `var` は `variance` という名前です | JavaScript では `var` を名前に使えないためです。 |  |
| D0503 |  | `blandAltman` | (BlandAltmanLeh の `bland.altman.stats`) のフィールド名は camelCase です (`meanDiff`、`lowerLimit`、`upperLimit`、`criticalDiff`、`based.on` は `n`)。区間はベクトル `lines`・`CI.lines` ではなく組 (`meanDiffConfInt`、`lowerLimitConfInt`、`upperLimitConfInt`) で返し、完全な組 (`groups`) は返しません。完全な組が 2 未満、無限大の値、[0, 1] の外の水準はエラーです (R は NA や NaN の限界を返し、1 つ目では警告 "less than 2 data pairs after deleting NAs" を出す)。オプション `ciMethod: "exact"` はパッケージにありません: 非心 t 分布による一致限界の正確な区間(Carkeet 2015) で、小さい n ではパッケージの `limit ± t sqrt(3 s²/n)` より広くなります (n = 17 で 3%、n = 10 で 6%、n = 2 で 2 倍)。2 つの測定法が同一 (s = 0) なら、水準 1 でもすべての区間が点 d̄ です (R はそこで NaN)。R の `sd()` がオーバーフロー・アンダーフローする 2^±500 程度以上のデータでは、2 の冪で割ったデータの結果にその冪を掛けた値を返します。 | 一致度・信頼性・因子分析; R: BlandAltmanLeh |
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
| D1148 | 1.35.1 | `density` | (未訳) **density with n below 1** (`density`, 1.35.1): an error in rStats.js ('n' must be a positive number); R estimates on max(n, 512) points and returns ceiling(n) = 1 point. |  |
| D1180 | 1.35.1 | `qcc` | (未訳) **qcc's confidence level outside (0, 1)** (`qcc` and the other charts, 1.35.1): an error in rStats.js (qcc's help: between 0 and 1); qcc stops below 0 and takes a value above 1 as a number of sigmas (its limits functions' conf, against its help; not so for the np chart), also where limits are given and the level is not used. | R: qcc |
| D1181 | 1.35.1 | `qcc` | (未訳) **Group sizes below 2 or not integers with a matrix** (`qcc`, `cusum`, `ewma` with sizes or newsizes; 1.35.1): rStats.js stops ("sizes must be positive integers", or "group sizes must be larger than one" where sigma is estimated); qcc reads d2, d3 and c4 there (NA, or the table's value at the integer part: sigma 0 for sizes 3.2). | R: qcc |
| D1182 | 1.35.1 | `qcc` | (未訳) **k of an xbar.one chart** (`qcc`, 1.35.1): rStats.js's k is the length of the moving ranges of the MR estimate (sd.xbar.one's k; an integer of at least 2, else an error); qcc's qcc() does not use k (the estimate of k = 2 for any k). | R: qcc |
| D1184 | 1.35.1 | `qcc` | (未訳) **Sizes given as one number** (`qcc`, `qccOverdispersionTest`; 1.35.1, documented): newsizes of p, np and u charts default to sizes when that is one number, newsizes without newdata are not used, and qccOverdispersionTest's size may be one number for all groups; qcc stops ("sample sizes must be given", "dims do not match", "arguments x and size must be vector of same length"). | R: qcc |
| D1185 | 1.35.1 | `qcc` | (未訳) **Control charts on input without a meaning** (`qcc`, `cusum`, `ewma`, `processCapability`; 1.35.1): a group of an R or xbar chart without values (qcc's range −Inf with warnings; rStats.js NaN, or an error where sigma is estimated), a std.dev below 0 or nsigmas of 0 or below (qcc's ewma takes the absolute value and swaps its limits; its capability indices are NaN or of the wrong sign), cusum of one group (qcc gives two values, 0 and NaN, for the one statistic) and an np chart with a center above a group's size (qcc's probability limits there; rStats.js's NaN): errors or NaN in rStats.js, as D0401. | R: qcc |
| D1186 | 1.35.1 |  | (未訳) **cusum and ewma of one value per group with sizes** (1.35.1): rStats.js takes sigma from the methods of individual values (MR by default, SD; the sizes in the standard errors); qcc takes the values as group means of an xbar chart and applies the methods of groups (UWAVE-R by default) to groups of one value (sigma 0). | R: qcc |
| D1217 | 1.35.1 | `lowess` | (未訳) **lowess with a missing value** (`lowess`, 1.35.1): an error in rStats.js; R returns the input with its NA unsmoothed. | R: R 本体 |

<a id="design-choice-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0505 |  | `subset` | は条件を、行ごとの真偽値か行を受け取る関数 (`(r) => r.age >= 20`) で受け取ります。R のような式は書けません。`select` は列の名前の配列です。条件が欠測なら、R と同じく偽として扱います。 |  |
| D0506 |  | `split` | は `Map` を返します (群の並びは R と同じ)。普通のオブジェクトだと、整数のような名前が先頭に並べ替えられてしまうためです。 | R: R 本体 |
| D0507 |  | `aggregate` | が要約するのは数値の列で、関数はどの群でも 1 つの数か、同じ個数の値を返す必要があります (R はリストの列も作ります)。 |  |
| D0508 |  | `pivotLonger` と `pivotWider` | はデータフレームを返します。tidyr の警告は任意の `onWarning` コールバックに渡します (ないときは、`pivotLonger` の警告は `setWarningHandler` の handler に渡します)。`pivotWider` で 1 つのセルに複数の行が当たるとエラーにします (tidyr は警告を出してリストの列を作ります)。`valuesFn` で要約してください。`pivotLonger` で、名前 (`namesTransform` の後) が同じキーに同じ `".value"`の列を 2 回与えるとエラーにします (tidyr はそれぞれに行を作ります。Issue #444)。正規表現 (`namesSep`、`namesPattern`) は JavaScript のものです。`namesSep` が長さ 0 で一致したあとは、stringr の `str_split` と同じく1 文字 (コードポイント) 先から探します。`"A😀B"` を `"(?=.)"` で分けると `""`、`"A"`、`"😀"`、`"B"` です。R 4.5.2 のtidyr 1.3.2 (`gregexpr(perl = TRUE)`) は絵文字の UTF-8 のバイトの途中から探し、`""`、`"A"`、`"😀"`、`""`、`""`、`""`、`"B"` になります (Issue #500)。 | 検定; R: tidyr |
| D0509 |  | `merge` と `cbind` | は列の名前が重なるとエラーにします。R は許しますが、列のオブジェクトでは同じ名前の列を2 つ持てないためです。 | 線形代数 |
| D0649 |  | `subset` | 公開 API は `subset` と `na.action = "fail"` を提供しない。呼び出し前に行を抽出すること。欠損行は除外し、その数を `<k> cases omitted due to missing values` という `warnings` で返す。R はこの文を標準出力に表示するが、rStats.js では選択された API に従って warnings に格納する。 |  |
| D1149 | 1.35.1 | `pivotWider` | (未訳) **pivotWider's values_fill in a counted column** (`pivotWider` with valuesFn length, 1.35.1): tidyr stops where values_fill cannot be cast to the integer column ("Can't convert from `fill` <double> to <integer> due to loss of precision"); rStats.js's columns are numbers, so a fill of −1.5 goes in. | R: tidyr |

<a id="design-choice-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0081 |  | 不一致の 2 セルの差が 1 未満の小数の度数での `mcnemar.test` (2 x 2、連続性補正) | **R:** (abs(b - c) - 1)^2 / (b + c) で負の補正後の差を二乗するので、補正で統計量が大きくなる。b = 0.5、c = 0.2 で 0.7 (補正なしは 0.129)、b = 1.5、c = 1 で 0.1 (補正なしと同じ)<br>**rStats.js:** 補正後の差を max(0, abs(b - c) - 1) とする。そこでは統計量 0、p 1 (R の `chisq.test` と `prop.test` も補正を同じように止めている)。整数の度数では変わらない | R: R 本体; R の誤り: 誤りではない; 報告: R019 |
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
| D0678 |  | Page の検定の欠測値 | ブロック内に欠測値がある場合、rStats.js はエラーにします。R はそのブロック内で欠測値を最後の順位として扱います。 |  |
| D0679 |  | Grubbs 検定の type | 1.9.0 で対応するのは type 10 だけです。type 11 と 20 は明示的に未対応です。これらの R の近似値は、実装に使った公開出力から再現できません。type 10 以外を指定すると、検定と p/q 関数はエラーになります。 |  |
| D0680 |  | type 10 の Grubbs 検定の小さな p 値 | rStats.js は 1 − F として計算せず、小さな裾の確率を直接計算するため、非常に小さい確率も丸め落としません。 |  |
| D0681 |  | 定数の Grubbs 標本 | 統計量と p 値は定義されないため、rStats.js は p 値を NaN にします。R は 0 を返します。この 1.9.0 の検定で R の不具合と判断したのは、このケースだけです。 | R: R 本体 |
| D0941 | 1.33.0 | free1way | 係数・対数尤度・共分散と Permutation・Wald・LRT・Rao の統計量は R と一致します (経験尤度へのニュートン法。事象と同時刻の打ち切りは事象の前: R の出力のとおり)。小数の重みも動きます (R は "NA/NaN gradient evaluation" で失敗)。分離は警告で知らせます (R は巨大な有限の推定値)。無限大の応答は明確な誤りです (R: "'breaks' are not unique")。モンテカルロの p 値 (B > 0) はrStats.js の乱数を独自の方法で使います: 同じ種でも R の値とは違います。 | R: R 本体 |
| D0942 | 1.33.0 | mu が 0 でない free1way | 並べ替えの統計量はオフセット mu つきの帰無モデルの残差のものです。R のものは違います (規則は R の出力から見つからなかった: 候補 6 つ)。free1wayConfint の並べ替えの区間も同様に違います。mu = 0 (既定) の並べ替え検定は R と一致します(logit リンクで Wilcoxon・Kruskal-Wallis・Friedman・McNemar・Mantel-Haenszel の検定)。 | R: R 本体 |
| D0948 | 1.33.0 | free1way の MPL_Jeffreys | は、すべての母数について l + 0.5 c log det I を最大化します (R の出力から特定。vcov も R と同じく罰則つきの推定値で)。度数の少ない区分があると、2 つの段が重なる方向で罰則つきの尤度が平ら (c = 1) か上に有界でなく (c > 1)なり、R の推定値は最適化が止まった所です。そこでは rStats.js の値は違います (警告を出すか、有界でなければ失敗する)。よく定まる場合 (c < 1、または UCBAdmissions のように度数の大きい表) は一致し、rStats.js の罰則つきの logLik の方が R よりわずかに高くなります。 | R: R 本体 |
| D0966 | 1.34.0 | 自由度が残らない `pearsonTest` | (`nClasses: 3` と `adjust`) はエラーにします (自由度のない検定は定義されません)。nortest の pearson.test は自由度 0 のカイ二乗から p = 0 を返します (試験のケースで統計量 0.4)。 | R: nortest |
| D0979 | 1.34.0 | 結果が定義されない退化したデータはエラーにします | (R は NaN・Inf か、反復の止まった点を返す場合でも。1.34.0 の退化データの照合で見つけたもの。それまでのものは D0401): 観測のない応答水準のある `polr` (その切断点が識別されない。R は fit を返す)、1 クラスターで exchangeable の作業相関の `geeglm` (特異。R のサンドイッチは 0) と応答が定数の `geeglm` (R は標準誤差 NaN)、計数がすべて 0 の Poisson の `glmnet` (R は収束せず、警告付きで空のモデルを返す)、応答が定数の `betareg` (R は要約で失敗)、分離したデータの `glmer`、どの群も成功 0 か成功だけの `propTest` (R は NaN。`propTrendTest` と同じ)、変量効果の推定法で推定値の分散 (sampling variance) が 0 の研究がある `rma` (metafor は REML と HE を警告付きで当てはめる)、事象のない、または事象だけの `metapropGlmm`、相関 ±1 (ZCOR。R は Inf に併合) か n = 3 の研究がある `metacor`、群内の併合分散 0 か残差自由度 0 の `scheffeTest`・`williamsTest` (`tukeyTest`・`dunnettTest` と同じ。R は Inf と p 0、または NaN)、対照か症例が 2 未満の DeLong の分散・区間・共分散 (`varRoc`・`ciAuc`・`covRoc`。pROC は NA)、`sigma` = 0 の `epiSssupc` (epiR は n = 0)、応答が定数の `getInitial` (どの自己開始モデルでも。R の SSlogis も止まる。形が識別できない)。 | 効果量・検出力・標本サイズ, メタ分析, 混合モデル, 多重比較, 回帰; R: MASS, PMCMRplus, R 本体, betareg, epiR, geepack, glmnet, lme4, meta, metafor, pROC |
| D0992 | 1.34.0 | 対立仮説の下の分散が 0 の `powerRocTest` | (AUC 0 か 1、完全な曲線。1 曲線・2 曲線・パラメータのどの形でも) は RangeError です ("the variance under the alternative is 0 (an AUC of 0 or 1): the power and the sample size are not defined")。pROC の power.roc.test は NaN (0 / 0) を返します。1.34.0 より前の rStats.js は極限 (検出力 1) を返していました。 | R: pROC |
| D1072 | 1.35.0 | `wilcoxTOST` | (TOSTER の wilcox_TOST、1.35.0): mu は tTOST と同じく適用します (限界の検定は mu + low と mu + high、位置は mu を引いたもの。TOSTER は low と high そのものを検定します)。符号付き順位の効果量は x - y - mu (または x - mu) のもので、TOSTER の 2 標本の順位双列相関と一致確率の定義と同じく、x が y を上回るとき正です。TOSTER の対応ありの rb は y - x - mu の、1 標本の rb は mu なしの -x のものです (逆符号: x - y の符号付き順位で 0.556 の所が -0.556)。"logodds" を提供します (TOSTER は "'row.names' should specify one of the variables" で失敗します)。**`logTOST`** は 0 を拒み (TOSTER: "missing value where TRUE/FALSE needed")、NaN を除きます (TOSTER は失敗します)。 | R: TOSTER |
| D1083 | 1.35.0 | `bootTTOST` | (TOSTER の `boot_t_TOST`、1.35.0): tTOST と同じく `mu` はどこでも効果から引きます (TOSTER は差そのものに対して限界を検定し、差に mu を足したものの SMD を与えます)。`glass` と `rmCorrection` は標準化した差に適用します (TOSTER の boot_t_TOST は受け取って無視します: ラベルも "Hedges's g(av)" と "Hedges's g(z)" のまま)。統計量が求まらない反復 (0/0) は警告を出して p 値から除きます (TOSTER では t 検定が止まります)。R は 2 や 3 でもよい (TOSTER はデータによって失敗します)。p 値の統計量は D1082。 | R: TOSTER |
| D1086 | 1.35.0 | "PBequi" と "TS" の mcreg の解析的な区間 | (mcr の Dufey 2020 による標準誤差): 同順位が曖昧でない所ではmcr と同じ値です。mcr の傾きの SE が 0 になる所 (区間の両端が同じ傾き。4 点や 5 点、ちょうど 1 直線のデータ)、端が垂直の対の所 (mcr は tan(π/2) = 1.6e16 を傾きとする)、切片の SE が NaN の所では、rStats.js は SE を NaN、限界を-Inf と Inf にして警告を出します。x に同順位のある Theil-Sen ではその対を一致対と数え (mcr も多くの場合そうするが、すべてではない)、小数で同じ傾きが多いデータでは同順位を厳密に扱います (mcr の丸めはその一部しか見ない)。重複点を含む再標本の SE は一部しか合わないため、入れ子でない bootstrap-t 区間は拒みます。 | R: mcr |
| D1305 | 1.35.1 |  | (未訳) **aovEz's warning for subjects removed for a missing response** (1.35.1): rStats.js's warning names the removal; afex's goes on to print the first rows of the removed cases (R's print of a data frame). | R: afex |
| D1310 | 1.35.1 | `powerFree1wayTest` | (未訳) **powerFree1wayTest's blocks and shifts** (`powerFree1wayTest`, 1.35.1): a strata ratio of 0 (an empty block) is an error, where R computes the power without that block; rStats.js returns the shifts given, where R's result often has no delta (always with more than two groups); and solving for the shift where the power asked for is below the significance level, which only a negative shift reaches, rStats.js searches positive shifts and fails ("f() values at end points not of opposite sign"; a limitation), where R returns a shift. | R: R 本体 |
| D1316 | 1.35.1 | `tsumTOST` | (未訳) **TOSTER's t tests on constant data or with a second group half given** (`tsumTOST`, 1.35.1): constant data are an error ("data are essentially constant", as t.test), where TOSTER gives infinite or NaN statistics; n2 or sd2 without m2, or paired without m2, is an error, where TOSTER ignores them and tests one sample. | R: TOSTER |
| D1319 | 1.35.1 |  | (未訳) **The open end of BSDA's one-sided intervals** (1.35.1, documented): BSDA reports NA; rStats.js −Inf or Inf. | R: BSDA |
| D1323 | 1.35.1 |  | (未訳) **icc, kappamFleiss and partialR with missing ratings** (1.35.1, documented): an error in rStats.js; irr gives NA or stops ("subscript out of bounds"), psych's partial.r uses pairwise complete correlations. | R: irr, psych |
| D1324 | 1.35.1 | `cronbachAlpha` | (未訳) **R's warnings not given** (`cronbachAlpha`, `grubbsTest`, `propTrendTest`; 1.35.1): psych's alpha of 10000 rows warns "Number of categories should be increased in order to count frequencies" (its table of response frequencies); outliers' Grubbs p-value at G's largest value takes the square root of a rounding residue below 0 ("NaNs produced"); prop.trend.test's internal anova warns "ANOVA F-tests on an essentially perfect fit are unreliable" where the proportions lie on the line of the scores. The values agree; rStats.js does not warn. | 一致度・信頼性・因子分析; R: outliers, psych |
| D1325 | 1.35.1 | `pageTest` | (未訳) **pageTest with a missing value or one block** (`pageTest`, 1.35.1): PMCMRplus ranks NA as the largest value of its block and stops on one block ("dim(X) must have a positive length"); rStats.js stops on a missing value ("missing or non-finite values are not allowed in a block") and returns NaN for one block (no degrees of freedom). | R: PMCMRplus |
| D1327 | 1.35.1 |  | (未訳) **williamsTest and tukeyTest with a missing value** (1.35.1): PMCMRplus does not drop it (the statistics of its group, for williamsTest all, are NA); rStats.js drops it, as the other tests. | R: PMCMRplus |
| D1330 | 1.35.1 |  | (未訳) **pgrubbs and qgrubbs outside their support** (1.35.1): R's pgrubbs at q NaN is 1 and below 0 comes from its formula outside the support (0.5 for n = 3), and qgrubbs at p 0 and 1 is NaN; rStats.js's distribution function is 0 below 0 (G is not negative) and its quantiles at 0 and 1 are the ends of G's support. | R: R 本体 |
| D1354 | 1.35.1 | `rocTest` | (未訳) **rocTest of two curves with partialAuc** (`rocTest`, 1.35.1): rStats.js applies partialAuc (and refuses it with DeLong's test); pROC's roc.test of two roc objects reuses each curve's own AUC (reuse.auc = TRUE: the curves were made without a partial AUC), so it tests the full AUCs (estimates 0.5 and 0.645 where the partial AUCs are 0.02 and 0.054). | R: pROC |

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
| D1329 | 1.35.1 | `dunnTest` | (未訳) **dunnTest's step-down and step-up adjustments of equal p-values** (`dunnTest`, 1.35.1, documented): dunn.test ranks equal p-values in the order of the comparisons, so they get different adjusted values (0.7327 and 1 for two p-values of 0.3663 with hochberg); rStats.js gives a run of equal p-values its first rank (p-values equal to a few ulps are ranked by those ulps). | R: dunn.test |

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
| D1307 | 1.35.1 | `hedgesG` | (未訳) **Effect sizes at the edges** (`hedgesG`, `etaSquared` and the others, 1.35.1): Hedges' J of 1 degree of freedom is 0, so R's open side of a one-sided interval is J times an infinity, NaN, where rStats.js keeps it ±Inf; and a term whose stratum has a residual sum of squares of 0 (F infinite) has rStats.js's limits as F grows (1), where effectsize gives NA ("Some CIs could not be estimated due to non-finite F, df, or df_error values."). | R: effectsize |
| D1311 | 1.35.1 | `powerTTest` | (未訳) **Solving for a quantity the power reaches only in a limit** (`powerTTest`, the pwr functions; 1.35.1): a power of 0 for delta (one-sided) or equal to the level for sd is reached only as delta → −∞ or sd → ∞, and R and rStats.js stop at different ends of their searches; n where the power is reached below n = 2 differs (1.00026 and 1.000007); R returns a negative sd (−1.4e-11) for a negative delta and a one-sided alternative, where rStats.js searches the other way and returns the sd with that power; and where no finite effect size has the power asked for, pwr returns an end of its interval (1e-10, −5) where rStats.js says there is no root. | R: pwr |
| D1314 | 1.35.1 | `epiSsequb` | (未訳) **epiR's sample sizes and powers** (`epiSsequb`, `epiSssupb`, `epiSsninfb` and the other epiR sample sizes, 1.35.1): a power or alpha outside (0, 1), an r of 0 or less, and a total n of 0 or less or too small for a treatment group of at least one are errors, where epiR returns sizes for power 0, negative sizes or NaN; solving for n without nfractional, rStats.js rounds each group up to an integer, where epiR's sizes are inconsistent (halves such as 454.5, or the control group rounded after r). | R: epiR |

<a id="design-choice-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0480 |  | `omega` | は、minres の当てはめ (L-BFGS-B) が収束しないとき警告を出します ("minres did not converge ...")。psych の `fa` は何も言わずに最後の点から先へ進みます。値は同じです。 | R: psych |
| D0483 |  | `icc`、`cronbachAlpha` など評価行列を受け取る関数 | は、無限大を拒否します ("contains infinite values")。 |  |
| D0486 |  | `omega` | は 1 因子のとき、Schmid-Leiman 行列の群因子の列と群ごとの ω を厳密に 0 と返します。R は丸めの残差の平方根 (1e-8 ほど) を返します。群因子が 4 つ以上だと、データの最終ビットを変えるだけで R 自身の結果が最大 4e-11動くので、その程度で一致します (3 つまでは 1e-12)。 | R: R 本体 |
| D0497 |  | `ICC` | (psych の `ICC`) は REML の経路で欠測した評価を受け付けます (1.35.0 から。交差したモデルの小さな REML で: D1071)。`lmer: false` では欠測のないデータが必要です (psych の ANOVA の経路は失敗するか意味のない表を返す)。すべての評価が等しいデータ、どの被験者の評価も同じデータはエラーです (psych では ICC -8e-16 のような丸め誤差)。被験者か評価者が 2 未満のときもエラーです。残差の平均平方がちょうど 0 のとき (評価者間の差が定数の評価) は F がInfinity、p が 0 で、ICC3、ICC3k とその区間は 1 です。そのとき ANOVA の経路では `aov` の警告 `essentially perfect fit for ‘1’: summary may be unreliable` を残します。lme4 の `boundary (singular) fit` のメッセージは警告にしません。ICC2k の区間は psych のもの (ICC2 の区間を Spearman-Brown で変換) で、`icc` の `unit: "average"` のもの (irr の、McGraw と Wong の式) ではありません: Shrout と Fleiss の 6 × 4 のデータで [0.0711, 0.9272] と [0.0394, 0.9286]。返すのは 6 行と平均平方、(1.35.0 から) 分散成分 (`variances`、psych の `lme`) だけで (`stats` の表、`summary` はない)、`check.keys` はありません。 | 線形モデルと分散分析; R: irr, lme4, psych |
| D0524 |  | 1 から遠いデータ | double のサンドイッチが途中で溢れる・アンダーフローする場合 (重みが 2^±510 程度を超える、gaussian の glm の応答が 2^±256 を超える、x と y が同じ 1e±160 程度の単位、作業重みが正規化数の範囲より小さい)は、2 の冪を単位にして計算し、同じデータを 1 に近い単位で与えたときの値を返します。sandwich はそこでInfinity、0、NaN、または「てこ比が 1」というエラーを返します。共分散そのものが表せない場合 (応答が 1e±300 程度)は、その要素は当然 Infinity か 0 ですが、`coeftest` と `coefci` は 2 の冪の単位の形から標準誤差を求めるので、R が Infinity・0・NaN を返すところでも標準誤差・統計量・p 値・区間が正しく出ます。この 2 の冪の単位の形は返した行列のオブジェクトに付いているので、行列をコピーするとコピーが持つ値になります (0 なら se 0、z はInfinity、p は 0)。meat (`sandwich: false`) も同様に、値が double の範囲を超える要素は ±Infinity か 0で、同じ 2 の冪の単位の形を持ちます (double で作ると Infinity − Infinity で NaN でした)。応答が 1 から遠い gaussian の glm に`omega` の関数を与えると、残差の因子を 2 の冪の単位で作り、当てはめの単位で受け取ります (double の W z / phi_sは、2^±512 程度を超えると phi_s が溢れる・アンダーフローするので 0 か Infinity)。`fix` は負の固有値を対角を 1 にそろえた行列で探すので、正定値の共分散は列の単位によらずそのままです。負の固有値は R と同じく最大の分散の単位で 0 にするので、尺度が最大のものより 2^537 程度以上小さい係数の分散は 0 になります (R では 2^26程度離れると正しい桁が残りません)。 | 線形モデルと分散分析; R: sandwich |
| D1070 | 1.35.0 | `blandAltmanRegression`、`blandAltmanRepeated` | : 参照の R パッケージに実装がありません (SimplyAgree・MethComp・blandr は使いません)。Bland と Altman (1999、2007) に従い、R の lm と aov で同じ式を計算した値と照合しています。反復測定の分散は論文の一元配置分散分析 (REML ではない) で、負の被験者間分散は警告とともに 0 にし。限界の区間は Zou (2013) の MOVER の区間で (`"constant"` と、Zou の推定 `method: "zou"` の `"varying"`)、R の qchisq で論文の式を計算した値と照合し、論文の例を小数 2 桁で再現します (論文についての外部の読み手の説明、experiments/papers135-chatgpt-answer.md)。 | R: R 本体 |

<a id="design-choice-linear-models-and-anova"></a>

### 線形モデルと分散分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0190 |  | 大きい方のモデルが実質的に完全適合する `anova(fit1, fit2)` (y = 1 + x + z が厳密に成り立つ) | **R:** 警告なしで F 2.6e30、p 4e-16 (1 つのモデルの表は警告する)<br>**rStats.js:** 同じ値に警告 "ANOVA F-tests on an essentially perfect fit are unreliable" を付ける |  |
| D0291 |  | `anova(lm(y ~ x2), lm(y ~ x1 + x3))` や、入れ子でない glm の `anova()` (どちらのモデルも他方の特別な場合でない) | **R:** F 検定 (例では F 1110、p 4.6e-7)、glm では尤度比検定<br>**rStats.js:** 検定しない。F、p 値、検定の列は NaN (`lmerAnova` と同じ)。入れ子かどうかは、パラメータの少ないモデルの列が他方の列空間に入るかを、正の重みの行で QR のランクで判定する (重み 0 の行は尤度に入らない) |  |
| D0292 |  | offset の違う glm の `anova()` (`glm(y ~ 1, poisson)` と `glm(y ~ x, poisson, offset = log(y) - x/2)`) | **R:** 尤度比検定 (p = 0.000417)<br>**rStats.js:** 検定しない (NaN)。列と同じく、offset の差も大きいモデルの列空間に入るときだけ入れ子とする | 一般化線形モデル |
| D0451 |  | formula | は文字列で、変数名、`.`、`+`、`-`、`*`、`/`、`:`、`%in%`、`^`、括弧、`0` と `1`、`aov` では 1 つの `Error()`、`lmer` では変量効果の項 <code>(lhs &#124; g)</code> と <code>(lhs &#124;&#124; g)</code> に対応します (lme4 2.0 の共分散の構造 `diag()`・`cs()`・`ar1()` には対応しません)。1.22.0 から[モデル式](formulas.md) の呼び出し (`log(x)`、`I(x^2)`、`poly(x, 2)`、`ns()`、`bs()`、`scale()`、`factor()`、`offset()`、変換した応答) に対応します。バッククォートの名前とほかの関数には対応しません。対比は `contr.treatment` (既定)、`contr.sum`、`contr.helmert` です (`lmer` では `contr.poly` も)。解析できない formula は、R の構文エラーの代わりに "invalid formula: ..." を投げます。変数名は、Unicode の文字、文字の数字 (Ⅰ など)、`.`、ASCII 以外の数字のどれかで始まり (`.` と ASCII の数字は数の始まりです。`_` では始められません)、文字、記号でない数字、結合文字、`.`、`_` が続きます (`転帰 ~ 年齢` が使えます)。これは Windows 版 R より広い範囲です。Windows 版 R は、結合文字 (`नमस्ते`、母音記号のあるタイ文字、分解した é) とBMP の外の文字 (`𝐀`、CJK 拡張 B) を名前に含めません。Linux 版 R はどちらも含めます。 | 式, 混合モデル, 平滑化; R: lme4, splines |
| D0454 |  | R がデータの表示で締めくくる `aovEz` のメッセージ | (欠測値で除いた id、被験者内の空のセル、被験者間の空のセル) は、表示の手前で終わります。 |  |
| D0455 |  | `aovEz` の欠測値 | 応答が `null` か `NaN` ならその id を除きます (afex の "Missing values for ... ID(s)")。応答の無限大はエラーです。id や因子が欠測の行は除きます。被験者内の項の誤差 SSP 行列が特異なときは、その p 値が未補正であることを警告します (afex は何も出しません)。被験者内因子が 1 水準なら、被験者間因子と同じくエラーです (afex は空の表を返します)。 | R: afex |
| D0456 |  | `aovEz` で `between` や `within` に同じ因子名が重複するとき、または両方に同じ名前があるとき | はエラーです("duplicated factor names in 'between': A"、"factors in both 'between' and 'within': A")。afex の `aov_ez` は重複を黙って除き (`between = c("A", "A")` は 1 因子の表)、両方にある名前では "No observations remain after removing missing values" で止まります。重複した名前は打ち間違い (別の因子のつもり) なので、小さいモデルとして当てはめません。 | R: afex |
| D0457 |  | 誤差 SSP 行列が特異なときの `aovEz` | (被験者数が測定数より少ない場合など): car は球面性の補正を出しません("Singular error SSP matrix")。rStats.js は補正ごとに条件を判定します。Greenhouse-Geisser の ε = tr(A)^2 / (p tr(A^2))は 0 でない A なら定義できるので出します。Huynh-Feldt は d - p GG > 0 のときだけ出します (それ以外は NaN。`correction: "HF"`のときは GG で補正)。Mauchly 検定は正則なときだけです。出せないものは警告します。誤差 SSP 行列の固有値は、最大固有値の1e-12 倍、またはワイド形式のデータの平方和の 1e-24 倍以下なら 0 とみなします。判定には (P'P)^-1 の計量での行列を使うので、対比の取り方によりません。そのため、データの丸めだけからなる誤差 SSP 行列 (y = s_i + c_j で s_i = 0.3, 1.7, ... のような、小数の加法的なデータ) は 0 とみなし、どの尺度でも補正と Mauchly 検定を出しません。car も通常の尺度では出しませんが、固有値の絶対しきい値のため、同じデータを 1e100 倍すると W = Inf、p = 1 を返します。 | R: car |
| D0458 |  | `Anova` (型 II・III) | は、残差平方和が応答の平方和 (重み付き、中心化しない) の 1e-24 倍未満 (残差が応答の大きさの 1e-12未満で、丸めの水準) のとき "residual sum of squares is 0 (within rounding error)" とします。car は sqrt(eps) そのものと比べるので、単位に依存します (残差 0.01 の `y = 1000 x + e / 100` はどちらも表を返し、同じデータを 1e6 で割ると car だけエラー)。 | R: car |
| D0464 |  | 当てはめの比較 | (lm の `anova(fit1, fit2)`、複数の当てはめを渡した `glmAnova`) は、使った行・応答の値・重みが同じことを求めます。R は行数だけを比べます (glm では応答の式が違う当てはめを除きます)。`lmerAnova` も同じ確認をします。 | 一般化線形モデル, 混合モデル |
| D0481 |  | `mauchlyTest` | は、`y` に欠測値がある行と `group` が欠測の行を除きます (`lm(y ~ group)` と同じ)。無限大はエラーです。 |  |
| D0482 |  | 残差自由度がないときはエラー | `aovEz` (被験者数が被験者間のパラメータ数以下) と `mauchlyTest` (完全な行の数が群の数以下)。R は NaN を返します。 | R: R 本体 |
| D0510 |  | 重みがすべて 0 の `lm` | は "all weights are zero" で例外を投げます。R は NA の係数を返します。 | R: R 本体 |
| D0511 |  | 無限の重みを持つ `lm` | は "non-finite weights not allowed" で例外を投げます (`glm` と同じ)。R は列のあるモデルでは"NA/NaN/Inf in 'x'" で止まりますが、列のないモデル (`y ~ 0`) では残差 y、sigma Inf を返します (Issue #302)。 | 一般化線形モデル; R: R 本体 |
| D0518 |  | 事前重み 0 の行は `vcovHC` と `vcovCL` に入れません | 値は、その行を除いた当てはめのものです (n は重みが 0 でない行の数で、すべての行の重みが 0 のクラスターは数えません)。sandwich はその行を n に数えるのに bread には入れないので、どの type も (n_ok / n)² 倍になり、さらに使った行のてこ比をすべての行に対してリサイクルします(R の警告 `longer object length is not a multiple of shorter object length` が出ます)。テストの fixture ではsandwich の値は 9%〜53% ずれます。 | R: sandwich |
| D0521 |  | てこ比が 1 | sandwich が NaN の行列を返す場合 (てこ比がちょうど 1 のときの HC2〜HC5)、`vcovHC` はその観測を示して RangeError を投げます。てこ比が 1 に近いという R の警告は、有限の結果 (HC0、HC1 と、てこ比が 1 未満の場合) では残します。 | R: sandwich |
| D0522 |  | 観測数と係数の数が等しいときの HC1 | 係数 n / (n − k) (`vcovHC`)、(n − 1) / (n − k) (`vcovCL`) が無限大になり、sandwich は NaN の行列を返します。rStats.js は RangeError を投げます。 | R: sandwich |
| D0527 |  | `vcovCL` の既定の type は、lm では HC1、glm では HC0 です | sandwich と同じです (sandwich の判定では glm はlm ではありません)。 | R: sandwich |
| D0528 |  | `coeftest` と `coefci` | 対角が負、NaN、無限大の共分散は RangeError です (R は `NaNs produced` で NaN の標準誤差を返すか、NaN や Infinity をそのまま統計量と p 値に持ち込みます)。[0, 1] の外の `level` も RangeError です(R は NaN の区間を返します)。使うのは対角だけで、R と同じく対称性は確かめません。`vcov` オプションには、行列(位置で対応させます。p × p か、縮退していない係数についての k × k でなければなりません。R はリサイクルします)、`vcovHC` か `vcovCL` の結果 (名前で対応させます)、当てはめの関数のどれかを渡せます。共分散の関数のオプションは、R の `...` の代わりにクロージャーに閉じ込めて渡します。`parm` は 0 始まりの添字を受け付けます。lmtest と同じく、glm では既定で、どの族でも z 検定と正規分布の分位点を使います。 | R: lmtest |
| D0892 | 1.29.0 | 残差の自由度が 1 | n = p + 1 では 1 行を除いた当てはめはすべて完全に当てはまり、sigma(i) は 0 / 0 です。rStats.js はsigma(i) とそれを使う測度 (dfbetas・dffits・covratio・rstudent、`lmRstudent` も) をすべての行で NaN にします。R は丸めの具合で、行によって NaN、Inf、0 が混ざります。 | R: R 本体 |
| D0939 | 1.33.0 | proj・modelTables・seContrast・alias・dummyCoef | は当てはめの `data` を引数にとります (rStats.js の当てはめはモデルフレームを持たない。proj・modelTables・seContrast は R の aovlist の方法と同じく Error() 層のある当てはめも扱う)。重みつきの当てはめの modelTables は誤りです (R はヘルプと違う表を返す)。数値の列が複数ある項 (poly) の dummyCoef はすべての係数を返します (R の表は欠ける)。重み 0 の観測の proj は 0 の行です (R は失敗)。 | R: R 本体 |
| D0975 | 1.34.0 | 完全に当てはまる fit の統計量は丸めの残りです | 誤差のない fit の残差は R の QR で約 1e-16 (または厳密に 0)、rStats.js の double-double の最小二乗で約 1e-32 なので、t 統計量・R²・F・rstandard・Cook の距離 (emmeans の t と F 比、simSlopes の t も) は残りどうしの比になり、R の値と違います (3 点の y = x で R は NaN、rStats.js は 3.16)。どちらも要約で "essentially perfect fit" と警告します。 当てはめ全体は厳密でなくても、1 行を除くと残りが厳密に当てはまる場合も同じです (lm の影響の尺度: rStats.js では sigma(i) が厳密に 0 なので rstudent・dffits・dfbetas が ±Inf、covratio が 0。R は丸めの残りから NaN や -9.5e7 などになります)。 | 因果推論, 推定周辺平均; R: R 本体, emmeans |
| D0976 | 1.34.0 | 残差自由度のない区間は NaN で、R の警告 "NaNs produced" は出しません | (R は自由度 0 の qt で警告します): lm の `predict` と emmeans の要約 (`emmSummary`)。lm の `confint` は `warnings` を持たないので、R の "essentially perfect fit" (summary.lm から) と "NaNs produced" もそこでは出しません。 | 推定周辺平均; R: R 本体, emmeans |

<a id="design-choice-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0469 |  | `glmAnova` | は、分布族や link が違う当てはめを拒否します (R は最初の当てはめの分布族をすべてに使う)。 | R: R 本体 |
| D0470 |  | `glmConfint` | は、当てはめ、またはプロファイルの制約付き当てはめが収束しないとき、その限界を NaN にします。1.34.1 から、制約付き当てはめは当てはめ自身の QR の許容を使い、係数が落ち着かなければ逸脱度の規則 (epsilon 1e-10、200 回) で反復し直し、失敗したら直前のプロファイルの点、次に当てはめの他の係数から始め直し、括弧づけの点で失敗したら推定値の側へ半分ずつ戻します。それでも駄目なときだけ限界を NaN にします。`glmConfint` は例外を投げません。 |  |
| D0471 |  | 逆ガウス分布族 | は平均が正であることを求めます (R の validmu はどの値も受け付ける)。反復の途中で平均が 0 以下になるステップは半分にします。R はそのまま作業重みが NaN になります。 | R: R 本体 |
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
| D1264 | 1.35.1 | `glm` | (未訳) **A power link with a family other than quasi** (`glm`, `geeglm`, `svyglm`; 1.35.1, documented): an error in rStats.js ({ power } is quasi's only); R's families take any link object (power(λ) with λ ≤ 0 is the log link, which geepack fits). | 回帰; R: geepack |
| D1315 | 1.35.1 | `svyglm` | (未訳) **svyglm with a weight of 0 or missing values** (`svyglm`, 1.35.1): a sampling weight of 0 (an infinite inverse probability) is an error in rStats.js, where survey fits without the row but counts it in n; rStats.js takes the complete rows and n their number, where survey's design keeps every row in its n, so with m of N rows missing survey's standard errors are √(N (n − 1) / ((N − 1) n)) times rStats.js's, √((n² − 1) / n²) for one missing row (slightly smaller). | R: survey |

<a id="design-choice-model-selection"></a>

### モデル選択

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0746 | 1.15.0 |  | 当てはめと、当てはめに使ったデータフレームを受け取ります (`step(fit, data, options)`)。rStats.js の当てはめはデータを持たないためです。当てはめの options (weights・offset・family・contrasts・levels) は結果の外に覚えておくので、glm の結果の写し、重みのある lm の結果の写しは受け付けません。 |  |
| D0747 | 1.15.0 |  | trace は表示せずに返します (`visits`: 各モデルと並べ替えた表)。`keep` はありません。`scope` は式を文字列で受け取り、`.` は受け付けません (項を並べてください)。 |  |
| D0748 | 1.15.0 |  | lm の規準は RSS の対数から計算するので、応答が 1e±300 でも元のデータと同じ経路になります (R は 1e300 では RSS が溢れて動かず、1e-300 では "AIC is -infinity" で止まります)。応答に大きな共通の値 (1e15) があるとき、rStats.js の規準は丸めたデータの値です (R はそこで 0.4 ずれます)。 | R: R 本体 |
| D0749 | 1.15.0 | `step` | 重み 0 の行のある gaussian の glm: R の AIC は (その行の log 0 のため) Inf で、R の `step` は動きません。rStats.js の glm はその行を尤度から外すので、探索はその行を除いたデータと同じになります。 | R: R 本体 |
| D0751 | 1.15.0 | `glm` | このために `glm` に式の入口を足しました (`glm(formula, data, options)`)。式の文法は `lm`・`glmer` と同じです ([モデル式](formulas.md) の呼び出しが使え、binomial の応答は 2 つの列名の `cbind(successes, failures)`、weights と offset は配列か列名)。binomial の応答の文字列は factor として読みます (最初の水準が失敗)。R の `glm` は文字列の応答を受け付けません。 | 一般化線形モデル, 線形モデルと分散分析; R: R 本体 |
| D1313 | 1.35.1 |  | (未訳) **step, drop1 and add1 with a negative scale or test "LRT" for lm** (1.35.1): a negative scale is an error in rStats.js, where R ignores it for lm and extractAIC of a glm and divides the glm tables' changes of deviance by it; test "LRT" for an lm fit is taken as "Chisq" (as for glm), where R's drop1 and add1 for lm accept only "none", "Chisq" and "F". | R: R 本体 |

<a id="design-choice-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0520 |  | `type: "const"` は当てはめのモデルに基づく共分散です | (R の `vcov(fit)`。lm では σ̂² (X'WX)⁻¹、glm では`summary.glm` の分散パラメータ × (X'WX)⁻¹)。sandwich の `"const"` がこれになるのは重みのない lm だけです。重み付きのlm では重みのない X'X を、glm では Σ (W z)² / (n − k) を使い、テストの fixture では `vcov(fit)` から 7%〜75%ずれます。`sandwich: false` の meat は、そのサンドイッチが `vcov(fit)` になるものです (omega_i = 分散パラメータ× W_i / phi_s²)。 | R: R 本体, sandwich |
| D0530 |  | 順序ロジスティック回帰 | `polr` の `method: "cauchit"` は標準 Cauchy 分布を使います。MASS 7.3-66 の`cauchit` はこの標準モデルを当てはめません。また、新しいデータの予測では、`lm` や `glm` と同じく式の offset を含めます。MASS 7.3-66 の `predict(fit, newdata)` は、当てはめでは offset を使うのに予測でだけ落とします。MASS の不具合と思われます。観測のない水準 (または重みがすべて 0 の水準) と、入れ子でないモデルの比較はエラーにします。MASS は前者で有限ですが意味のない推定値を返し、後者では負の尤度比統計量を返します。 | 一般化線形モデル, 線形モデルと分散分析; R: MASS |
| D0531 |  | ロバスト回帰 | MM 推定の初期値は決定的な S 推定、`init: "lts"` は決定的な部分集合探索から求めます。MASS の MM と LTS は乱数による探索です。MM とケース重みの組み合わせはエラーにします。観測の過半数が直線上にある場合は、尺度 0、標準誤差と t 値は NaN、警告を返します。MASS は丸め誤差程度の尺度から標準誤差を計算します。 | R: MASS |
| D0532 |  | 非線形回帰 | 既定の反復は解まで進みます。R の既定の停止規則はその手前で止まることがあります。プロファイル信頼区間は厳密な根ですが、R はプロファイルの格子点を補間するため、最大 0.47% 程度ずれます。完全一致では推定値を返し、推論値は NaN になります (R はエラーで停止します)。初期値がない場合や観測数がパラメータ数以下の場合は、反復前にエラーにします。`port` は PORT ライブラリではなく、独自に実装した境界つき Gauss-Newton 法です。 | R: R 本体 |
| D0533 |  | 同点のあるデータでの rank 区間 (既知の違い) | 観測値が同点になると双対問題が退化し、最適化の経路が別の最適頂点を通ることがあります。そのため、信頼区間の端点が R と異なる場合があります。選択された解の違いであり、R の不具合ではありません。 |  |
| D0534 |  | 対応していないもの | summary の標準誤差 `se: "iid"`・`"ker"`・`"boot"` と、rank 区間の `iid: false` です。公開出力から定義を確定できませんでした。指定すると未対応のエラーになります。`"rank"` と `"nid"` は使えます。 |  |
| D0535 |  | 固定した尺度 | rStats.js は、`scale.fix` と指定した尺度を固定して、文書化された推定方程式を解きます。R 4.6.2 と geepack 1.3.13 はこの呼び出しでエラーになります (GEE の動作仕様書を参照)。これは geepack の不具合であり、rStats.js が採用した数値上の違いではありません。 | R: geepack |
| D0536 |  | クラスターの行順 (既知の違い) | 同じクラスターの行は連続している必要がありません。rStats.js は内部でまとめ直し、当てはめ値や残差を元の行順で返します。R は、id が連続している区間ごとに別のクラスターとして扱います。 |  |
| D0537 |  | 対応していないもの | R の公開共分散出力と一致させられなかった削除クラスター標準誤差 `"jack"`・`"j1s"`・`"fij"` です。使える推定量は sandwich の `"san.se"` です。`genZcor` や `fixed2Zcor` などのヘルパーも export しません。検証済みの `zcor` 入力は使えます。 | R: sandwich |
| D0538 |  | 収束 (既知の違い) | rStats.js は各ペナルティ値について KKT 条件を満たす最適解まで解きます。R の既定の当てはめは、収束していないことがあります。iris の multinomial 例では、既定の係数が厳しい当て直しと最大 2.3 異なり、交差検証の `cvm` は 1.2e-5 異なります。rStats.js は厳しい当て直しと比べます。これは既定の当てはめの収束状態の違いであり、R の不具合ではありません。 |  |
| D0539 |  | lambda 経路 (既知の違い) | R の経路の一部を文書化された方法で再現できない場合、rStats.js は別の経路に置き換えず、実際に当てはめたペナルティ値を返して違いを記録します。 | R: R 本体 |
| D0540 |  | 交差検証と multinomial の範囲 | grouped と ungrouped の両方の CV 要約に対応し、multinomial も grouped と ungrouped のペナルティを使えます。R の既定の当てはめが収束しないデータがあるため、デモでは multinomial を使いません。 |  |
| D0541 |  | 対応していないもの | 乱数による fold の生成 (交差検証では `foldid` を明示します) と、経路外の厳密な再当てはめ (`exact: true`) です。経路外の値は log-lambda 補間で求めます。 |  |
| D0739 | 1.14.0 |  | 係数は尤度の厳密な最大値です (Newton 法で機械精度まで)。nnet の BFGS はそれより早く止まります: 既定では 1e-5 程度手前 (`experiments/multinom114.R` で 6e-5)、`reltol = 1e-16` でも 5e-8 程度です。対数尤度は 17 桁一致します。`maxit` は Newton 法の反復の回数です (既定は 100)。 | R: nnet |
| D0740 | 1.14.0 | `subset` | 式とデータフレームで与えます (応答の行列、`censored`、`subset` はありません。対比は処理対比・和対比・Helmert 対比です)。2 水準のときの係数は 1 行の行列で、`multinomPredict(..., { type: "probs" })` は 2 列を返します (R は 2 番目の水準の確率を返します)。 | データフレーム; R: R 本体 |
| D0741 | 1.14.0 |  | 定数の列や別の列で表せる列は、警告 (`design appears to be rank-deficient, so dropping some coefs`) を出して除き、係数を NaN にします。R はすべての係数を残し、それらは識別できません (逸脱度は同じです)。`edf` は推定した係数の数です。 |  |
| D0742 | 1.14.0 |  | 当てはめの前に各列を中心化し、2 のべき乗で割るので、共変量の尺度や大きな共通の値に依りません。R の当てはめは 1e±150 付近の共変量で崩れ (逸脱度が 45 ずれます)、1e300 付近で止まり (`infinite or missing values in 'x'`)、1e8 や 1e15 の共通の値でも崩れます。1e±200 付近の重みでも R の当てはめは崩れますが、rStats.js の係数は変わりません (`experiments/multinom114-edge.R`)。R の標準誤差は、共通の値が 100 の共変量でもう崩れます (当てはめは正しいのに、x1 の標準誤差が 0.247 ではなく 0.0033、切片が 24.7 ではなく 1e-4 になりました)。rStats.js の標準誤差は、ずらす前の当てはめを厳密に変換したものと一致します (`experiments/multinom114-edge2.R`)。 | R: R 本体 |
| D0743 | 1.14.0 |  | 分離したデータ (最大値が存在しない) では、R は最適化が止まったところで止まります。rStats.js は `converged: false` と警告 `fitted probabilities numerically 0 or 1 occurred: ...` を返します。係数は異なります。 | R: R 本体 |
| D0744 | 1.14.0 | `multinomSummary` | `multinomSummary<code> には ReactiveStat が計算するものを加えています: Wald の p 値 2(1 − Φ(&#124;z&#124;))、オッズ比、擬似 R²。擬似 R² の null モデルは、モデルが使った行での切片だけの当てはめで、n はその行数です (ReactiveStat は応答のあるすべての行に当てはめ、</code>nrow(data)` で割るので、説明変数に欠測値があると異なります)。 |  |
| D0745 | 1.14.0 | `setSeed` | `multinomPredict(type: "class")` は R と同じく同点を決めます (`max.col`: 相対 1e-5 以内、最初の後の同点ごとに一様乱数 1 つ)。そのため同じ `setSeed` の後では R と同じクラスになります。 | 乱数; R: R 本体 |
| D0761 | 1.17.0 | `df` | 式とデータフレームを受け取ります (`tobit(formula, data, { left, right, dist, df, weights })`)。t 分布の自由度は R と同じ `parms` か `df` で受けます (どちらか一方。`survreg` も同じです。R では `df =` はエラーになります)。結果は `survreg` のものに、式の係数名と打ち切りの件数を加えたものです。 |  |
| D0764 | 1.17.0 | `survreg` | 位置・尺度の分布で、応答の大きさが 1 から遠い (2^±30 を超える) ときは、2 の冪で割って当てはめ、厳密に戻します。応答が 1e-150 程度のとき R の当てはめは正しく、`survreg` の反復は正しくありませんでした (R 自身の結果も、尺度をそろえた当てはめと 2e-7 ずれます)。1e150 程度では両方とも失敗します。 1.34.1 からは `survreg` 自身も、gaussian・logistic・t・extreme の応答の広がりが 2^±10 を超えるときは 2 の冪で割って当てはめます (反復は応答自身の対数尤度に対する R の規則で止めます)。約 2e4 からそれまでの当てはめは失敗しており、R は 1e5 から係数を落とします (D1015)。 | R: R 本体 |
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
| D1197 | 1.35.1 | `btm` | (未訳) **Players with no contest** (`btm` with levels, `btAbilities`; 1.35.1): their abilities are not estimable (BTm's coefficients NA); BTabilities gives them variance 0, rStats.js NaN. |  |
| D1262 | 1.35.1 | `geeglm` | (未訳) **geeglm's warning at maxit** (`geeglm`, 1.35.1): rStats.js warns "geeglm did not converge in <maxit> iterations" where its iterations stop at maxit; geepack gives no warning however its iterations stop (the values agree: geeglm's stopping rule is geepack's). | R: geepack |
| D1266 | 1.35.1 | `geeglm` | (未訳) **geeglm's clusters and zcor** (`geeglm`, 1.35.1): rStats.js forms the clusters from the rows used (a row with a missing value or a weight of 0 left out), so a zcor must have one row per pair of those, and uses zcor only with the userdefined and fixed structures; geepack keeps the rows of weight 0 (its values there NaN or its own) and reads a given zcor with the other structures too (independence: alpha reported as zeros; exchangeable and ar1: an error unless one row per cluster; unstructured: one alpha per column). | R: geepack |
| D1269 | 1.35.1 | `geeglm` | (未訳) **A constant response in geeglm's follow-up functions** (`geeglm` and its follow-up functions; 1.35.1; as D0979): the scale or the fitted means are degenerate (a constant count of 0 has no finite estimate; a constant gaussian response a scale of 0); the Wald statistics, CIC and QICC are Inf, 0 or NaN where each one's iterations stop. |  |
| D1270 | 1.35.1 | `geeglm` | (未訳) **geeglm's moment estimate of alpha** (`geeglm`, 1.35.1): rStats.js bounds it to [−0.99, 0.99], so the working correlation stays positive definite; on three clusters of two rows the estimate reaches the bound where geepack lets alpha reach −1 or pass it (alpha −1.0000000000000002 with covariances near 1e-26 and anova's df 0 with "NaNs produced"). | R: geepack |
| D1271 | 1.35.1 | `glmnetPredict` | (未訳) **glmnet's predictions with newoffset of a fit without an offset** (`glmnetPredict`, 1.35.1): R's predict.glmnet ignores newoffset there; rStats.js adds the offset given (without it rStats.js gives R's predictions). | R: glmnet |
| D1272 | 1.35.1 | `cvGlmnet` | (未訳) **cvGlmnet on an automatic path of 2 points** (`cvGlmnet`, 1.35.1): R's first lambda of the master path is 9.9e35, so each fold is lined up at its own null fit and second lambda; rStats.js lines the folds up at the master path's lambdas, so cvm, cvsd and the choices differ (with nlambda 3 both agree). | R: R 本体 |
| D1277 | 1.35.1 | `loglin` | (未訳) **loglin on counts near 1e300** (`loglin`, 1.35.1): the absolute eps 0.1 is below their rounding, so rStats.js's iterative proportional scaling warns "algorithm did not converge"; R's does not (its deviation overflowed). | R: R 本体 |
| D1278 | 1.35.1 | `loglin` | (未訳) **loglin's parameters with a fitted 0 or of a table of one level in every dimension** (`loglin`, 1.35.1): a fitted value of 0 leaves log(fit) without a finite zero-sum parameterisation, and rStats.js reports every parameter NaN (R's NA) where R gives some −Inf, Inf or NaN; of a table with one level in every dimension R's parameters are the intercept only, where rStats.js lists every term with its single parameter 0. | R: R 本体 |
| D1281 | 1.35.1 | `mle` | (未訳) **mle with a negative nobs** (`mle`, 1.35.1): R's BIC warns "NaNs produced" for log(nobs); rStats.js's BIC is NaN without a warning. |  |
| D1284 | 1.35.1 | `getInitial` | (未訳) **getInitial of SSlogis** (`getInitial`, 1.35.1): rStats.js's start is the least-squares fit of every row; R's self-starting routine works on the means of y at each distinct x, so its values move where x has ties (here by up to 0.1), and it stops with fewer than four distinct x ("too few distinct input values to fit a logistic model"). | R: R 本体 |
| D1286 | 1.35.1 |  | (未訳) **The drop1 and anova refits of ordinal models that fail** (1.35.1): both give NaN (R's NA) for the term's row; rStats.js also warns ("x1: Model failed to converge ...", "g: Not all thresholds are increasing ..."). | R: ordinal |
| D1290 | 1.35.1 | `clm` | (未訳) **Ordinal models' outer linear predictors, confint's parm and aliased terms** (`clm`, `clmConfint`, `clmAnova`; 1.35.1): the linear predictors at the first and last categories' outer thresholds are ±Infinity (R's ±1e5 less xβ, its stand-in for the infinite thresholds); confint.clm ignores parm (its help) where rStats.js's parm selects rows (a position below 1, a fraction or an aliased name an error); and the Type I–III tables leave out a term whose coefficients are all aliased, which R lists with NA. |  |
| D1291 | 1.35.1 | `clm` | (未訳) **Ordinal fits on ill-conditioned or separated data** (`clm`, `polr`; 1.35.1): R judges the Hessian singular or the model nearly unidentifiable (codes 1 to 3, "Rescale variables?") on the Hessian in its own parameters, which depends on the scale of the columns, where rStats.js judges on the columns centred and scaled by powers of 2; on separated data neither converges and the points where they stop differ; near separation the maximum is almost flat along a direction and the coefficients are other points of it (the deviances agree within 1e-7). |  |
| D1292 | 1.35.1 | `clm` | (未訳) **clm's maxIter** (`clm`, 1.35.1): maxIter 0 evaluates the model at the start without a step (used to evaluate a fit at given estimates), where R's clm takes one Newton step and warns "iteration limit reached"; stopped by maxIter before the maximum, the point reached depends on the path of the Newton steps, which rStats.js follows as R on a simple model but not with step halving, a scale model's start or structured thresholds. | R: R 本体 |
| D1293 | 1.35.1 | `rlm` | (未訳) **rlm's tuning constants, stopping rule and redescending psi** (`rlm`, 1.35.1): a constant the chosen psi does not use is ignored silently (MASS warns "some of ... do not match"); rStats.js stops on the estimating equations' relative score and the scale's relative change (acc, default 1e-10), MASS on the change of the residuals (default 1e-4), so with acc 1 or more they stop at different points; for Hampel's and the bisquare psi rStats.js takes half steps (staying in the start's basin) where MASS takes full steps, and the two can end at different roots (MASS's solves rStats.js's equations). | R: MASS |
| D1295 | 1.35.1 | `rq` | (未訳) **rq where the solution is not unique** (`rq` and its summary, predictions and tests; 1.35.1): R warns "Solution may be nonunique" and returns a vertex, rStats.js another point of the same minimum (the same objective) and warns only where it detects the degeneracy itself; the coefficients and what follows from them differ. |  |
| D1298 | 1.35.1 | `rq` | (未訳) **rq's eps with the simplex method** (`rq`, 1.35.1): taken by both methods ("br" does not use it); R's rq.fit.br refuses it ("unused argument (eps = ...)"). | R: R 本体 |
| D1299 | 1.35.1 | `betareg` | (未訳) **Contrasts and absent levels in betareg and tobit** (`betareg`, `tobit`; 1.35.1): R's betareg and tobit have no contrasts argument (passed on and ignored), where rStats.js applies them, and rStats.js's factor levels are those of the rows used, where R keeps the declared levels (with the baseline absent, R's other levels are aliased with the intercept): the same fit in another parameterization (the log-likelihoods and scales agree). | R: betareg |
| D1303 | 1.35.1 | `survreg` | (未訳) **survreg's toler.chol and responses near 1e8 on a log scale** (`survreg`, `tobit`; 1.35.1; as D0987): toler.chol decides which columns are aliased in both, on different scales (rStats.js: Cholesky pivots below toler.chol times the largest diagonal entry of the information; R: a column's squared residual on the earlier columns relative to its sum of squares, below about 1.2 toler.chol divided by the sum of the weights); a log-scale distribution of a response near 1e8 is conditioned to about 1e-7 with a scale near 1e-8, and with tied responses the likelihood rises without bound as the scale falls, so the two stop at different points. | 生存時間解析 |

<a id="design-choice-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0385 |  | 行数は同じだが使った行や応答が異なる lmer の当てはめの `anova()` | **R:** 尤度比検定を返す<br>**rStats.js:** エラー (lme4 は行数だけを比べる) | R: lme4 |
| D0467 |  | 分散成分が異なる当てはめを比べる `lmerAnova` | は、lme4 と同じくカイ二乗分布を使います。帰無仮説の値 0 が境界にあるのでp 値は保守的です (参照分布はカイ二乗の混合。ランダム切片 1 つなら 0.5 χ²_0 + 0.5 χ²_1)。 | R: lme4 |
| D0472 |  | 入れ子でない当てはめの `lmerAnova` | (小さい当てはめの固定効果の列が大きい当てはめにない、またはランダム効果の項が大きい当てはめの同じグループの項に含まれない。例: <code>(1 &#124; g)</code> と <code>(1 &#124; h)</code>) は Chisq と p 値を返しません。lme4 はどの組にも尤度比検定を返します。AIC と BIC は従来どおり比べられます。 | R: lme4 |
| D0542 |  | `lmer` は厳密な最適点を返します | REML 基準 (または ML の逸脱度) の最適点を、解析的な勾配を使ったニュートン法で求めます。lme4 の最適化は自分の許容誤差を満たしたところで止まり、θ では最適点から相対でおおむね 1e-9〜1e-5 離れています。そのため、θ、分散成分 (`VarCorr`)、標準誤差、変量効果は、lme4 と有効数字 5〜9 桁目あたりで違います。固定効果と対数尤度は、それより多くの桁で一致します (最適点では基準が平らなため)。lme4 の収束の警告 (`Model failed to converge ...`) は出しません。 X の条件が悪いとき (切片と 1000 付近の x)、lme4 の基準には 1e-9 程度の丸めがあり、平らな最適点の近くで theta が 4e-5 違うことがあります (境界では 0 と 2.8e-11) (1.34.1)。 | R: lme4 |
| D0543 |  | 局所解 | 基準には局所的な最小が複数あることがあります (たとえば固定効果の切片がない交差のモデルで、ある項が切片の代わりをする場合)。rStats.js は局所的な最小化の後で、変量効果の項を 1 つ外した (その分散を 0 にした)境界の点を、ほかの項について最小化したものと比べ、低ければそこから続けます。交差した項が 2 つの普通の場合はこれで大域的な最小が見つかりますが、大域的な最適化ではありません。項が 3 つ以上あると、2 つの項が役割を入れ替える(切片の代わりをする項が入れ替わる) ことがあり、そのときは項を 1 つ外したモデルより基準が高いまま止まることがあります。lme4 が高い方の局所解で止まり rStats.js は止まらない場合、rStats.js は同じモデルの別の (よりよい) 当てはめを報告します (特異になることが多いです)。 | R: lme4 |
| D0544 |  | 特異な当てはめは、厳密な最適点で判定します | 最適点が境界上にある θ の要素はちょうど 0 になり、`singular` と message `boundary (singular) fit: see help('isSingular')` はそれに従います。lme4 が境界のすぐ内側 (θ が閾値 1e-4 より大きい所) で止まる場合、lme4 は特異でないと報告しますが、rStats.js は特異と報告します。 | R: lme4 |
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
| D0560 |  | lme4 の罰則つき IRLS が失敗する場合も `glmer` は当てはめます | データから遠いオフセット (`log(0.01 x)` のような`log(exposure)` や、定数 −4 のオフセット。R は `Downdated VtV is not positive definite`) は、lme4 の初期値で失敗したとき glm.fit の初期値 (オフセットを足さない線形予測子) から始めます。1.3e154 を超える Gamma の平均(2 乗があふれていました) は、`glm` と同じく作業重みを μ のべきから作ります。log リンクの Gamma で 2^-40 未満の応答は lme4 の平均の下限 2^-52 に届くため (R は応答 × 1e-20 で `pwrssUpdate did not converge in (maxit) iterations`、× 1e-150 で θ 0・傾き 0)、応答を 2 のべきで割りオフセットをずらして当てはめます。これは同じモデルなので、与えた応答の当てはめ (切片が尺度の対数だけずれたもの) になります。lme4 の半減ステップの許容誤差は罰則つき逸脱度に対する相対値として使います (lme4 は絶対値 1e-7)。 | 一般化線形モデル; R: lme4 |
| D0561 |  | ラプラス近似の基準が見分けられない応答の尺度の `glmer` | は RangeError です (`... outside what the Laplace criterion can resolve ...`)。lme4 の基準は分散を含まないため、poisson・inverse.gaussian・gaussian では応答や事前の重みの尺度に対して不変ではありません。初期値での変量効果についての情報 (Z の列の Σ W z²) が 2^40 を超えるとき(罰則つきの連立方程式が 53 ビットのうち約 40 ビットを失い、当てはめが収束するかどうかが計算機の最後のビットで決まります)、または 2^-40 未満で当てはめが失敗するか、丸め誤差の範囲で平らな基準の上で項が θ = 0 に終わるときは、lme4 の PIRLS の文言や「収束しなかった」、推定値ではない θ = 0 (log リンクの inverse.gaussian で応答が 1e200。最適点は θ = 1e100 付近) の代わりにこのエラーにします。1〜10 程度のデータでは、ポアソンの度数でおよそ 1e11 まで(事前の重みでおよそ 2^34 まで)、log リンクの inverse.gaussian でおよそ 1e13 まで、log リンクの gaussian でおよそ1e-6〜5e4 が当てはまります。Gamma は応答の尺度による制限はありません。 | R: lme4 |
| D0562 |  | 整数でないポアソンの度数の `glmer` | は、`nAGQ` が 0 と 1 のとき RangeError です。そこでは R の `dpois` が 0なので、ラプラス近似の対数尤度はどのパラメータでも −Inf です。R は `non-integer x = ...` と警告し、初期値(θ = 1) を logLik −Inf で返します。`nAGQ > 1` では推定値は R と同じで警告も返し、`logLik` は −Inf です(真の対数尤度。R はその定数を落とします)。 | 確率分布; R: R 本体 |
| D0563 |  | `glmer` の応答 | `cbind(successes, failures)` は左辺だけで、列名 2 つに限り使えます (`cbind(s, n - s)` のような式はエラーのままです)。二項族の文字列の応答は因子として扱い (R のエラーは `response must be numeric or factor`)、最初の水準を失敗とします (`levels` で順序を指定できます)。`weights` と `offset` は配列か列名です。 | 線形代数 |
| D0564 |  | `glmerAnova` | は glm の当てはめも glmer・lmer の当てはめと比べます (R も比べますが、`nAGQ > 1` の glmer とglm の当てはめはエラーにします。ここでは真の対数尤度なので比べられます)。Chisq の検定は、族・リンク・オフセットが同じ入れ子の当てはめだけに返します。R はどの組にも返し、例えば probit の glm と logit の glmer も比べます。`lmerAnova` は lmer の当てはめだけを受け付けます。 | R: R 本体 |
| D0565 |  | 予測 | (`glmerPredict`、`lmerPredict`): glmer の当てはめのオフセットが列名なら `newdata` から読み、配列ならオプション `newoffset` (既定 0) に置き換えます。R は `glmer` の `offset` 引数を予測では無視して 0 を使います。`newdata` の固定効果の因子に新しい水準があると RangeError です (`factor g has new level c`。R は`non-conformable arguments`)。`newdata` がなければ当てはめの行を返します (R は、当てはめが群の欠測値の行を除いた場合に失敗します)。標準誤差 (`seFit`) は変量効果と固定効果の条件つき共分散から求め、lme4 の `se.fit` が誤る場合でも正しい値です。交差する群や入れ子の群 (lme4 は因子を並べ替えます) と、`re.form` が因子を落とす場合が該当します。2 乗和だけがあふれる場合 (`newdata` が 1e200。R は Infinity) も有限の値です。積があふれても打ち消し合う線形予測子は、lm と glm の `predict` と同じく厳密な内積です (R は NaN)。 | 線形モデルと分散分析; R: lme4 |
| D0671 |  | シミュレーションの部分的な `re.form` (既知の違い) | 変量効果の項が 2 つ以上ある当てはめで部分的な `reForm` を渡すと、rStats.js は選ばれなかった各項の新しい効果を、その項自身の共分散の因子 (その項の `theta` のブロック。相関のある傾きを含む) で引きます。lme4 2.0-6 は、先頭以外の選ばれなかった項に、1 つ前の項の `theta` を使います。項がB、A、C で B を選ぶと、式の順によらず A は B の、C は A のばらつきになります (公開の出力だけで確かめた。Issue #535)。変量効果の乱数の個数と順は R と同じです。値は違い、Poisson の応答では使う一様乱数の個数も R と違うことがあります。 | R: lme4 |
| D0672 |  | プロファイルの区間の端 | rStats.js は、プロファイル化した逸脱度の符号付き平方根の根として端を求めます。R はプロファイルの格子点をスプライン (警告の後は直線) で補間します。境界の近くや群が少ないときは 3〜4 桁目で違います(変量切片の分散が 0 のとき 2e-3、群が 2 つのとき 2e-4)。切れ目が逸脱度の分解能より小さいほど `level` が小さいときは、推定値の近くで符号付き平方根を直線で補間します。 |  |
| D0674 |  | 分散パラメータのある family | R は Gamma・逆ガウス分布の `glmer` のプロファイルを断ります ("can't (yet) profile GLMMs with non-fixed scale parameters")。rStats.js は分散パラメータを局外パラメータとしてほかのパラメータをプロファイルします (R での offset による当て直しで確かめた)。`.sigma` の行は NaN で、警告を出します。 |  |
| D0675 |  | 局所解のプロファイル | 計数がとても少ない Poisson では、Laplace 近似の当てはめが局所解になることがあります (点検で、切片を低く固定すると当てはめより小さい逸脱度になった)。R も rStats.js も警告を出さず、そこでの切片の下端には意味がありません。両者の値は違います (−4.16 と −3.88)。 |  |
| D0988 | 1.34.0 | 固定効果と変量効果で厳密に当てはまる応答 | (各群の点が共通の傾きの直線上にある、または群内で定数) はエラーです。θ を大きくすると基準が限りなく下がり (残差分散が 0 に近づく)、推定値がありません (D0548 と同じ)。lme4 は場合によって違う収束の警告で止まります (nloptwrap の code −4 "NLOPT_ROUNDOFF_LIMITED"、"Model is nearly unidentifiable: very large eigenvalue"、"unable to evaluate scaled gradient" と退化した Hessian)。 | R: lme4 |
| D1001 | 1.34.0 | 分離したデータの clmm | R の clmm は clm と同じ警告 (Hessian が数値的に特異、相対基準を満たさない) を出し vcov を返しません。rStats.js の clmm は反復の止まった所を警告なしで返します (どちらの推定値も任意の大きな値)。 | R: ordinal |
| D1042 | 1.35.0 | 分離したデータ (ある因子の水準で応答がすべて 0) の glmer | **R:** 警告なし。有限の点で止まる (probit −6.3、標準誤差 836。logit −28.7、6.4e5)<br>**rStats.js:** 警告 "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)"。固定効果は逸脱度が変わらなくなった所 (−8.6、−38.2)、他の係数とその標準誤差は lme4 と同じ (1.35.0。1.34.1 では probit の係数が −1e151 に達して標準誤差が NaN、logit と cloglog は失敗) | R: lme4 |
| D1054 | 1.35.0 | simulateGlmer の逆ガウス分布の応答 | : lme4 は statmod の rinvgauss を使い、参照のイメージにはありません (R 本体に逆ガウスの生成法はない)。rStats.js は Michael, Schucany and Haas (1976) の生成法で、反復の n 個の標準正規乱数のあと n 個の一様乱数、分散パラメータ σ²/w です。応答の前の変量効果は R の乱数の流れどおりで、応答は R と照合していません。 | R: lme4 |
| D1091 | 1.35.1 | `coxme` | (未訳) **coxme with case weights so large that the partial likelihood's information is about 1e16 times the penalty's** (1.35.1): the penalty in the directions the partial likelihood leaves free is lost to rounding; `coxme` stops ("the penalized information is numerically singular"), R returns an integrated partial likelihood of NaN (and an infinite variance). | R: coxme |
| D1095 | 1.35.1 | `lmer` | (未訳) **A random-effects column beyond 2^±500 whose estimate overflows** (`lmer<code>, 1.35.1; a limitation): θ is minimised on the column rescaled, but where an element of θ near 2^±1000 overflows in the units of the data (y ~ x + (x &#124; S) with x a constant near 4e-306) </code>lmer` stops with "the estimate of theta overflows in the units of the data ... rescale that predictor"; lme4 returns its start, θ (0, 0, 1), with convergence warnings (the slope's variance is not identified there). | R: lme4 |
| D1102 | 1.35.1 | `glmer` | (未訳) **glmer on a few binary or binomial rows in groups of one or two** (`glmer` and its bootstrap refits; 1.35.1; a limitation): rStats.js's minimiser of the deviance does not finish ("did not converge"; a bootstrap replicate fails) where lme4 returns a fit, often on separated data. | R: lme4 |
| D1108 | 1.35.1 | `confintLmer` | (未訳) **The bootstrap of an lmer fit whose criterion decreases without bound as θ grows** (`confintLmer` with method boot; 1.35.1; as D0988): a refit has no estimate and fails in rStats.js, where lme4's refits stop at sd/sigma near 6500 with a convergence warning. | R: lme4 |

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
| D0633 |  | ロバストな Fleming–Harrington 信頼限界 | `ctype: 2` では、対数尺度の区間に選択された IJ influence（`stype: 1` は KM、`stype: 2` は累積ハザード）を使います。fit が `logse` を使う場合も、公開する `stdErr` は生存率尺度に戻します。 | R: survival |
| D0634 |  | 大きな時刻の制限平均 | 積分面積を二乗する前に時刻を 2 の冪でスケーリングし、最終的な標準誤差が表現可能な範囲で中間オーバーフローを防ぎます。 |  |
| D0635 |  | `rmst2` の境界 | 制限時刻が 0 以下、追跡時刻が負、または制限時刻が最初の観測より前の場合はエラーにします。退化した推定値や一貫しない推定値は返しません。時刻・status・arm の欠損値はエラーにし、調整解析では共変量に欠損がある行を除外します。 |  |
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
| D1088 | 1.35.1 |  | (未訳) **coxme's `control.iterMax` (R's `iter.max`) of 0 to 4** (1.35.1): both stop the final fit at the estimated variances after that many Newton-Raphson iterations (0: coefficients 0, R's penalized likelihood to all digits) and neither limits the search over the variances by it. The values after 1 to 4 iterations differ: R's final fit starts from its coxph fit's coefficients (rStats.js's from 0) and R's inner iterations stop at a relative change of 1e-8 of the penalized likelihood, so R may report convergence at 2 where rStats.js warns that it ran out. | R: coxme |
| D1351 | 1.35.1 | `rmst2` | (未訳) **rmst2 with covariates on times near 1e8** (`rmst2`, 1.35.1): R's Poisson fits warn "glm.fit: algorithm did not converge" where the values agree; rStats.js does not warn. |  |
| D1356 | 1.35.1 | `survSplit` | (未訳) **survSplit on times within rounding error of each other** (`survSplit`, 1.35.1): R merges times and cut points within rounding error first (timefix = TRUE: times near 1e-300, or near 1e8 apart by less than about 1.5); rStats.js splits at the values given (R's result is rStats.js's on the merged times). | R: R 本体 |
| D1368 | 1.35.1 | `survfit` | (未訳) **survfit's collapse** (`survfit`, 1.35.1): collapse false leaves the rows as they are, where R's collapse is a vector of labels and FALSE one of length 1 ("Wrong length for 'collapse'"); and rStats.js takes one label per data row or per row used where the fit dropped a row with a missing time, where R wants one per row used. | R: R 本体 |

<a id="design-choice-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0666 |  | EB と PM の `tau2` の推定値 | rStats.js は、推定方程式 `Q(tau2) = k - p` を倍精度に近い精度まで解きます。R の EBは Fisher スコアリングで `tau2` の変化が `1e-5` 未満になったところで止め、PM は `uniroot` の既定の絶対許容誤差`eps^0.25` で止めます。Colditz の例では、高い精度で求めた根が `0.31806845220502395618` で、R は EB で`0.31806851577130507`、PM で `0.31809371186301522` を返します。推定量の違いではなく、反復の止め方の違いです。 PMM (1.35.0) も PM と同じです: 根は 1e-14 まで解きます (R の uniroot の eps^0.25 では dat.bcg で相対 6e-5)。 | R: R 本体 |
| D0668 |  | Q-profile と profile likelihood の区間の端 | rStats.js は、区間を決める方程式を倍精度に近い精度まで解きます。R の区間の根の探索は `uniroot` の既定の絶対許容誤差 `eps^0.25` (約 `1.22e-4`) で止まるため、小さい下限では差が目立つことがあります。たとえば BCG のメタ回帰の例では、高い精度で求めた profile likelihood の下限が`0.005806634710718457` で、R は `0.005819022051320988` を返します。差は R の止め方の許容誤差の範囲です。 meta の tau2 区間 (`method.tau.ci` の QP・J・BJ) も同じです (meta はそこへ control を渡しません。1.34.1 の照合で最大 1.21e-4 の差)。 | R: meta |
| D0669 |  | 0 に近い対数の比 (`escalc` の `"RR"`・`"OR"`) | 2 群の比率の差が 1e-12 程度以下のとき、R の対数リスク比・対数オッズ比は 0 に丸められます (正確な対数オッズ比が約 -1e-12 の所で 0 など)。rStats.js は、交差積の差を(2 の冪で尺度を揃えた double-double の演算で) 正確に保ち、0 でない値を返します。 | R: R 本体 |
| D0809 | 1.20.0 | `netmeta` | `netmeta` とその関数は TE と seTE を 1e-300 倍から 1e300 倍しても同変です (R は 1e±10 から特異な連立方程式で失敗します)。メタ分析の関数も同じです (`confintRma` の Q-profile の端は、1.20.0 より前は単位から離れた尺度で誤っていました)。`rma`・`metareg` は、どの尺度の説明変数も、大きな共通の値を含む説明変数も受け付けます。 | R: meta, netmeta |
| D0815 | 1.20.0 | `netmeta` | `netmeta`: 異質性の自由度のない網では tau2 を NaN とします (R の NA)。TE・seTE の欠損した比較と seTE が 0 の比較は、R と同じく netmeta の警告付きで除きます (1.34.0 より前はエラー)。負の seTE と無限大の TE はエラーです。 | R: netmeta |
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
| D1066 | 1.35.0 | rma.mv の R・dist・sparse | (`rmaMv`、1.35.0): `R` と `dist` の行列の名前は 1 組です (`{ names, values }`。metafor は行名だけ・列名だけも受け、行名と列名の並びが違うと別の当てはめになります)。`sparse` は受け付けて何も変えません (metafor の sparse の当てはめは最適化の許容内で違い、空間の構造では Matrix パッケージの警告が出ます)。乱効果の変数の欠測は metafor と同じくエラーです (1.35.0 より前の rStats.js は水準にしていました)。大圏距離 (`dist = "gcd"`) はありません。距離行列を渡してください。 | R: Matrix, metafor; R の誤り: 疑い |
| D1335 | 1.35.1 | `rma` | (未訳) **A missing estimate, variance or count in the meta-analysis fits** (`rma` and the meta functions, 1.35.1; as D1057): an error in rStats.js ("NA/NaN/Inf in foreign function call", "One or more counts or times are negative or missing."); metafor leaves the study out with its warning ("1 study with NAs omitted from model fitting."). | R: meta, metafor |
| D1336 | 1.35.1 | `metareg` | (未訳) **The standard error of tau2 with as many coefficients as studies left** (`metareg`, 1.35.1): where redundant moderators are dropped metafor's standard error of tau2 is NA; rStats.js's is the inverse of the information. | R: metafor |
| D1337 | 1.35.1 | `metabin` | (未訳) **One study** (`metabin`, `rma` with GENQ or GENQM; 1.35.1): rStats.js needs two studies after a missing count, where metafor's fit fails ("Number of parameters to be estimated is larger than the number of observations") and meta reports the common-effect fit as the random one; GENQ and GENQM without weights are an error also for one study, where metafor fits the single study before it asks for the weights. | R: meta, metafor |
| D1338 | 1.35.1 | `metabin` | (未訳) **Warnings of R's own machinery** (`metabin`, `rmaMv`; 1.35.1): R's glm warns "algorithm did not converge" for a study of 5000 with 90 % events beside small ones where the values agree, and with sparse = TRUE the Matrix package warns "Setting class(x) to multiple strings ..." about R's own objects; rStats.js gives neither. | R: Matrix |
| D1341 | 1.35.1 | `predictRmaMv` | (未訳) **A singular cluster-robust covariance in rma.mv's predictions** (`predictRmaMv` with robust, 1.35.1): where the residuals are 0 or nearly (constant or tied effects) metafor warns and its standard errors are NA; rStats.js gives the (near) zero ones. | R: metafor |
| D1344 | 1.35.1 | `rmaMv` | (未訳) **A CS correlation below −1/(J − 1)** (`rmaMv`, `confintRmaMv`; 1.35.1): rStats.js keeps it at or above −1/(J − 1) (G positive semi-definite); metafor takes any rho in [−1, 1] while the marginal covariance stays positive definite, so its lower bound can be −1, and near the boundary its search stops elsewhere (−0.288 where the profile at −0.3 is still above the cut). | R: metafor |
| D1347 | 1.35.1 | `netmeta` | (未訳) **netmeta's preset tau2 negative or NaN** (`netmeta`, 1.35.1): an error in rStats.js ("Argument 'tau2' must be larger equal 0."); R's tau.preset is tau, so the square root of a negative tau2 is NaN, which R takes as tau 0 (the random effects those of the common ones). | R: netmeta |
| D1348 | 1.35.1 | `netconnection` | (未訳) **netconnection's order of the treatments** (`netconnection`, 1.35.1): rStats.js lists the treatments sorted; netmeta orders those of a disconnected network by subnetwork. | R: netmeta |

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
| D1110 | 1.35.1 |  | (未訳) **emmeans with a covariate at 1e8 + x** (1.35.1; a limitation): the grid's covariance is held as an explicit matrix whose entries are 1e16 times the variances of the means, so l'Vl cancels and the standard errors keep only a few digits (in R too, whose lm and glm lose digits there, D0121, D0122, D0839), and rows whose covariate is nearly aliased with the intercept (a relative spread of 2e-8) are not estimable in rStats.js's check. | R: emmeans |
| D1228 | 1.35.1 | `emmeans` | (未訳) **emmeans and emmip options that do not apply** (`emmeans`, `emmipData`; 1.35.1): rStats.js stops on options that do not apply to the fit (mode and rescale but for ordinal fits, multLevs and multName but for multivariate responses, counterfactuals of ordinal or multivariate fits or with nuisance, nesting or regrid) and on a nuisance factor that the formula or by names; emmeans ignores or combines them. rStats.js takes regrid "identity", which emmeans 2.0.4 refuses. | 描画用のデータ; R: emmeans, ordinal |

<a id="design-choice-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0711 | 1.12.0 |  | `ties = FALSE` と `replace = FALSE` (ReactiveStat の呼び方) だけで、1 つのスコア `x` (例えば logit(PS)) に対してマッチングします。`Weight`・`exact`・`Z` はありません。 |  |
| D0712 | 1.12.0 |  | 同点が無ければ、組、`index.dropped`、`ndrops`、`wnobs`、`ecaliper`、使った乱数は R と同じです (fixture の全 case)。同じ距離の候補が 2 つなら、選び方と使う乱数も R と同じです (`u < 0.5` なら 2 番目の候補)。3 つ以上のときの R の規則は、R の出力から突き止められませんでした。rStats.js は 1 個選ぶごとに、残りの `k` 個のうち添字 `floor(k (1 − u))` の候補を取ります。そのため組とその後の乱数は R と違います。乱数で選んだ候補の集合は `tieSizes` に出ます。定数のスコア (距離がすべて 0 で、候補がすべて同点) もその場合です (1.34.0 の照合)。 | R: R 本体 |
| D0713 | 1.12.0 |  | 距離はちょうど等しいときだけ同点とします。R は `distance.tolerance` (1e-5) 以内の距離も同点として扱います。 |  |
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
| D1173 | 1.35.1 |  | (未訳) **Missing covariate values in weightit and balTab** (1.35.1, documented): an error in rStats.js; WeightIt 2.1.0 and cobalt take them ("Missing values are present in the covariates": each method's handling of missingness, and bal.tab's rows for the missing values). | R: WeightIt, cobalt |
| D1177 | 1.35.1 | `trimWeights` | (未訳) **trimWeights of a vector with treat of one value** (`trimWeights`, 1.35.1): rStats.js does not use treat beyond its length; WeightIt's trim stops ("The treatment must have at least two unique values."). | R: WeightIt |
| D1178 | 1.35.1 | `mediate` | (未訳) **mediate with fewer than 2 simulations** (`mediate`, 1.35.1): an error in rStats.js; mediation's bootstrap with sims = 0 returns the point estimates with NA intervals. | R: mediation |
| D1179 | 1.35.1 |  | (未訳) **simSlopes and johnsonNeyman on a constant predictor, or with ciWidth or jnAlpha outside (0, 1)** (1.35.1, documented): errors in rStats.js (the predictor's and the interaction's coefficients are aliased); interactions gives NA, or intervals of −Inf or NaN. | R: interactions |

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
| D1205 | 1.35.1 | `cancor` | (未訳) **The coefficients of cancor and the scaling of lda** (`cancor`, `lda`; 1.35.1): cancor's coefficient matrices have the columns of the canonical pairs only (R appends the rest of a basis), and each column of lda's scaling has its largest absolute element positive (R's signs are those of its SVD). | R: R 本体 |
| D1214 | 1.35.1 | `mjca` | (未訳) **mjca with missing values** (`mjca`, 1.35.1): rStats.js drops the rows with a missing value (listed in `omitted`); the ca package keeps them, the missing cell an indicator row of zeros for that variable. | R: ca |
| D1216 | 1.35.1 | `mjca` | (未訳) **mjca's numerically zero dimensions** (`mjca`, 1.35.1): rStats.js keeps the dimensions whose singular value is above 1e-12 of the largest; the ca package keeps J − Q of them, numerically zero ones (2.2e-16, 5e-9) too, with their arbitrary coordinates. | R: ca |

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
| D0812 | 1.20.0 | `arima` | 欠損値は R が受け付けるところで受け付けます: `arima` とその仲間、`ets`・`ses`・`holt`・`hw` (フィルタで飛ばします。対数尤度の n は R と同じく長さ)、`boxTest` (両方観測された対)、`kpssTest`、`mstl`・`stlf` (`naInterp` を通して)、`naive`・`snaive`・`rwf` (同じ季節で最後に観測された値)、`boxCoxLambda`、`ndiffs`・`nsdiffs`、`naInterp`、`tsclean`、`tslm`。そのほかでは R と同じくエラーです。 | R: R 本体 |
| D0814 | 1.20.0 | `ets` | 定数の系列: `ets` はその定数を予測します (指定の模型を出発点のパラメタで)。頑健化した `stl` と `tsoutliers` は完全な当てはめを扱えます (R の結果はそこでは丸め誤差によります)。 | R: R 本体 |
| D0922 | 1.32.0 | fft | 混合基数と Bluestein のチャープ変換で任意の長さを扱い、角度は正確に約分します。相対誤差は約 1e-15 にとどまり、R の誤差は大きな素因数をもつ長さで約 3e-13 まで増えます (時間はその因数の 2 乗で増える)。両者は相対 1e-12 で一致します。R のインパルスの変換はちょうど 1、ここでは 1e-15 以内です。2 次元以上の配列 (R の行列の fft) は含めず、`mvfft` が列ごとに変換します。 | R: R 本体 |
| D0925 | 1.32.0 | 欠測のある kernapply | R は fft で畳み込むので、1 つの欠測ですべての値が NA になります。rStats.js は直接に和をとり、窓に欠測を含む値だけが NaN です。 |  |
| D0926 | 1.32.0 | bandwidthKernel | は平方根の中の和が負のとき (一部の Dirichlet の核) R と同じく NaN ですが、R の警告 "NaNs produced" は出しません。 | R: R 本体 |
| D0927 | 1.32.0 | specPgram | 変換の前に各系列を 2 の冪で尺度合わせするので、途中の値はあふれません (R は 1e160 あたりのデータから Inf。そこではスペクトル自体も倍精度の範囲を超えるので、得は小さい)。値が 1 つの系列は明確な誤りです (R: "subscript out of bounds")。欠測の扱いはオプション `naAction` です(R の na.action の関数)。自由度には R と同じくゼロ詰めの因子 N0 / N が入ります。 | R: R 本体 |
| D0928 | 1.32.0 | cpgram と tsdiag | は R の図が描く数値を返します (累積ピリオドグラムとその帯。標準化残差、帯つきの自己相関、fitdf 0 の Ljung-Boxの p 値)。描画はしません。cpgram は 4 個以上の値が要ります (それ未満で R は "subscript out of bounds" で失敗)。 | R: R 本体 |
| D0930 | 1.32.0 | structTS | R の目的関数・始点・最適化 (L-BFGS-B) をそのまま使い、分散は相対約 1e-6 で一致します (最大 2e-5: Nile の "level" で 1.6e-5) (R は相対 1e7 eps で止まる)。ただし収束の符号は違うことがあります (log10(UKgas) の "trend": ここでは 52、R は 0、分散は同じ)。R と違い、`init` と `fixed` は分散ごとに 1 つの値が要り、始点は正、一定の系列は明確な誤りです (R: "L-BFGS-B needs finite values of 'fn'")。複数の系列 (mts) は含めません。 | R: R 本体 |
| D0932 | 1.32.0 | arimaSim | R の乱数の流れをそのまま使います (助走の分を先に、次にイノベーション。`setSeed` の後の値は R の `set.seed` の後と同じ)。R と違い、n より短い `innov` (R は NA で埋める)、知らないモデルの項目 (R は `list(phi = 0.5)` で白色雑音を模擬)、整数でない n (R は切り捨て) は誤りです。 | R: R 本体 |
| D0957 | 1.34.0 | 最初の観測に欠測がある `ets` | は警告しません。forecast の ets は、初期状態に使う最初の 10 個の観測に欠測があると "1 missing value deleted" と警告します。rStats.js は初期状態のために欠測を補間する (D0812) ので、R の条件が起きません。 | R: forecast |
| D0970 | 1.34.0 | 季節が "N" の 3 文字でない `etsModel` の `stlm` | ("MAdN" など) はエラーです。R は非季節でなければならないと警告し、3 文字目を置き換えて当てはめます ("MAdN" は ETS(M,A,N))。 | R: forecast |
| D0980 | 1.34.0 | 厳密に当てはまる系列の `holtWinters` | (定数、または `gamma: false` で直線): SSE はどの平滑化定数でも 0 です。R の L-BFGS-B は失敗して初期値 0.3 のまま警告 "optimization difficulties: ERROR: ABNORMAL_TERMINATION_IN_LNSRCH" を出し、rStats.js は警告なしで最小点の 1 つを返します。 | R: R 本体 |
| D0996 | 1.34.0 | 1 種類の値だけの系列の `runsTest` | はエラーです (検定には 2 種類の値が要ります)。R の runs.test は使われない第 2 水準のある factor で NaN を返します。 | R: tseries |
| D1231 | 1.35.1 | `acf` | (未訳) **acf's ci** (`acf`, `ccf`; 1.35.1): rStats.js takes ci, the coverage of the band clim, which must be in (0, 1); R's ci is an argument of plot.acf, which acf without a plot ignores. | R: R 本体 |
| D1232 | 1.35.1 | `acf` | (未訳) **acf of type "partial" with demean false** (`acf`, 1.35.1): rStats.js takes the partial autocorrelations of the covariances about 0; R's acf hands the partial type to pacf without demean (`acf(u, type = "partial", demean = FALSE)` is `pacf(u)`). | R: R 本体 |
| D1236 | 1.35.1 | `arima` | (未訳) **arima with a seasonal order and a period below 1** (`arima`, 1.35.1): an error in rStats.js; R fits a seasonal lag of 0 (the seasonal AR repeats the AR), truncates a period of 0.5, and crashes for a negative period with a seasonal AR part. |  |
| D1244 | 1.35.1 | `ets` | (未訳) **ets's MAM on a series whose first value is 20 times the others** (`ets`, 1.35.1): rStats.js finds no admissible fit ("no model able to be fitted"); R's fit forecasts values that go negative. | R: R 本体 |
| D1246 | 1.35.1 | `autoArima` | (未訳) **autoArima's maximum orders and D out of range** (`autoArima`, 1.35.1): a fractional maximum order is a bound in rStats.js, where R's stepwise search raises an order while it is below the maximum and so reaches one above it (AR(1) for max.p 0.5); negative maximum orders are 0 (R's choice in every probe, but R finds no model with max.p and max.q −1 and allowmean false); a negative D is an error, which R ignores for a model that is not seasonal, fits without the seasonal difference and the mean for a seasonal one, or fails on. | R: R 本体 |
| D1247 | 1.35.1 | `stlm` | (未訳) **stlm with a Box-Cox lambda, biasadj and a missing value** (`stlm`, 1.35.1): R's bias adjustment takes the variance of the residuals with the missing one (NA), so every fitted value is NA; rStats.js takes the variance of the observed residuals. | R: R 本体 |
| D1250 | 1.35.1 | `snaive` | (未訳) **Frequencies below 1 and inverted bounds** (`snaive`, `accuracy`, `boxCoxLambda`; 1.35.1): errors in rStats.js; R's snaive takes a vector's frequency 1 (the naive forecasts) and below 1 warns that the lag is not an integer and returns NA, its accuracy rounds a seasonal lag of 0.5 to 0 (a MASE of 0.0196 where the lag-1 scale gives 0.586), and BoxCox.lambda with lower above upper returns a value near upper (Guerrero, with "NA/NaN replaced by maximum positive value") or stops ("wrong sign in 'by' argument"). | R: R 本体 |
| D1253 | 1.35.1 | `fft` | (未訳) **The Fourier transform of a vector with a missing value** (`fft`, `mvfft`; 1.35.1): NaN everywhere in rStats.js (every value depends on every input); R's fft and mvfft leave some values finite (or NA only in part of them). | R: R 本体 |
| D1254 | 1.35.1 | `structTS` | (未訳) **Too few values for the estimate** (`structTS`, `specPgram`, the unit-root tests, `ndiffs`, `nsdiffs`; 1.35.1): an error in rStats.js (fewer than two observed values for structTS and spec.pgram, too few for a test's regression); R returns NaN, the start, a value of an underdetermined fit, or 0 (ndiffs, nsdiffs). | R: R 本体 |
| D1256 | 1.35.1 | `ar` | (未訳) **ar with missing values** (`ar`, 1.35.1): an error in rStats.js; R's Yule-Walker fit with na.pass uses the autocovariances of the pairs both observed. |  |
| D1257 | 1.35.1 | `kpssTest` | (未訳) **Unit-root tests of constant or exactly fitted series** (`kpssTest`, `poTest`, the tests' long-run variance; 1.35.1): the KPSS test of a constant series is NaN (no variance about the level), poTest of columns that fit exactly is an error, and a long-run variance that is 0 up to rounding is 0 in rStats.js; R's values come from the rounding residues (0.833 for three values of 1e8; a statistic of −1.02e8), with or without summary.lm's warning "essentially perfect fit". | R: R 本体 |
| D1258 | 1.35.1 |  | (未訳) **ndiffs and nsdiffs where the test fails** (1.35.1): rStats.js stops the differencing silently on a series too short for the test; forecast warns with the test's own error ("The chosen unit root test encountered an error ... From embed(): wrong embedding dimension"). | R: forecast |
| D1259 | 1.35.1 | `dmTest` | (未訳) **dmTest's parameter** (`dmTest`, 1.35.1): rStats.js reports the t's degrees of freedom; forecast 9.0.2's parameter is c(h, power). | R: forecast |

<a id="design-choice-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0833 | 1.22.0 | 境界の節点の外に節点を与えた `bs()` | 当てはめ値は R と同じですが、係数は同じ空間の別の基底のものです。 | R: splines |
| D0901 | 1.30.0 | smooth.spline は R の内部の近似を再現します | 正確な積分では 1/3 のところを 0.333 とする罰則 (当てはまりは正確な罰則付きスプラインから 1e-4 ずれる)、lambda = r 256^(3 spar - 1) の比を対角の 3 から nk - 3 で計算すること (ヘルプは全体のトレース)、探索の最後の点の当てはめを返すこと (lambda は最良の spar のものから 5.5e-4 ずれる)。spar・lambda・df が R と同じ意味になるようにするためです。R の出力から見つけ、R の出力だけから導き直しました。 | R: R 本体 |
| D0902 | 1.30.0 | loess の統計量は正確な値です | 演算子そのものの trace.hat・one.delta・two.delta (R の `statistics = "exact"`)。R の既定はone.delta と two.delta を近似します (Cleveland と Grosse 1991): 中央値で -0.06%、小さな span では -14% と -19% まで。そのため s・標準誤差・自由度・anova の F は R の既定からその分ずれます。 | R: R 本体 |
| D0903 | 1.30.0 | 2 から 4 個の予測変数の loess は直接の面を使います | R の既定は 2 次元以上でも k-d 木で補間しますが、それは再現していません(直接の面から y の範囲の 1.4% から 6.2%、トレースで最大 10%)。予測変数が 1 個なら補間面は R と同じです (1e-13)。 | R: R 本体 |
| D0905 | 1.30.0 | symmetric 族の loess の s | は Cleveland の擬似値による近似です。R の規則は見つかっていません (cars で R は 13.47)。当てはめ値・頑健化の反復・統計量 (R と同じくガウスの演算子のもの) は R と同じです。 | R: R 本体 |
| D0909 | 1.30.0 | supsmu | 窓は R と同じく min(2k + 1, n) 点です (1.30.0 より前の rStats.js は偶数の n で 1 点少なく、span 1 で 3e-2 ずれた)。同じ x では観測の当てはめを平均します (データの中ほどと終わりでは R と同じ。始まりと重みつきでは R の規則が見つからず違うことがある)。同じ x があり、span が既定の "cv" のときは、結果が R と違います (cars で最大 8.5 %)。狭い帯 (span 0.05) の交差検証の残差がそこで R と違い、その規則は見つかっていません (R の trace で分かる。中間と広い帯の残差、同じ x のある固定の span、同じ x のない "cv" は R と同じ)。 同じ x が多く、span を固定したとき (faithful の eruptions、quakes の depth、airquality の Temp、span 0.3) は、1.34.1 では当てはめが最大 0.4 % ずれました。R は同じ x を y の順に並べ (外部の読み手の説明、experiments/emmixed135-chatgpt-answer.md の項目 8)、rStats.js は入力の順のままでした。1.35.0 から y の順に並べ、これらは R と一致します。 | R: R 本体 |
| D0910 | 1.30.0 | R の偶然の振る舞いの箇所は誤りに | 長さの違う x と y の ksmooth (R は y の先を読む)、減少する range.x の ksmooth (R はすべてNA)、lambda = 0 または 1e10 を超える smooth.spline。3 個未満の値の smoothEnds はその値を返します (R は内部の誤り)。系列より長い k の smoothEnds: R の窓は偶然です(k ≥ 2n + 1 でエラー、それ以外は不規則な値)。rStats.js は runmed と同じく n 以下で最大の奇数を k に使います (1.34.0 の照合)。 | R: R 本体 |
| D0935 | 1.33.0 | bs・ns | R の結び目 (タイプ 7 の分位点、R と同じ小数の df、境界と一致した結び目は最寄りの結び目との間隔の 1/8 だけ内側へ: R の出力から見つけた規則) と基底です。R と違い、境界の外に内部の結び目がある ns は明確な誤りです (R: "NA/NaN/Inf in foreign function call")。(式の中の bs・ns は小数の df をまだ切り捨てます。) | R: splines |
| D0946 | 1.33.0 | ppr | は、Friedman の SMART の説明から rStats.js の平滑化 (supsmu・smoothSpline) で組んでいます。R の当てはめは SMART のFortran の探索で得られ、R のヘルプがコンパイラにきわめて敏感と書いているとおり、データの順序や同順位で動きます (rock では行を逆順にすると R の gof が 40 % 変わる)。同順位のない滑らかなデータでは、rStats.js の gof は R の数パーセント以内です(supsmu で 1〜3 %、df を与えたスプラインで 0.1 %)。`gcvspline` では、リッジ関数の滑らかさを smooth.spline と同じ GCV で選ぶので、R の ppr の中のスプラインより自由度がずっと大きくなることがあります (試験のデータで 20 と 4)。 | R: splines |
| D0982 | 1.34.0 | x が定数の loess | R の局所当てはめは特異になり NaN と警告を返します。rStats.js は擬似逆行列で y の平均を返します。スパンに比べて点が少ないとき (既定のスパンで 4 点) の当てはめは R と同じですが、R の loess の警告 (スパンが小さすぎる、擬似逆行列を使った) は出しません。 | R: R 本体 |
| D0997 | 1.34.0 | 節点がすべて等しい `splineDesign` | は RangeError です ("the knots are all equal: there is no interval on which the B-splines are defined")。R は最初の関数が 1、ほかが 0 の行を返します。 | R: splines |
| D1038 | 1.34.1 | 同じ x がある smooth.spline(cv = TRUE) | (cars): 交差検証の基準が spar に対して平らで (R の spar 1.478 で 246.40533、rStats.js の 1.449 で 246.40528、1.2 で 246.39695)、二つの探索は別の点で止まる (lambda 12219 と 7606、当てはめは 2e-5 違う)。R はこの交差検証は疑わしいと警告する。 | R: R 本体 |
| D1039 | 1.34.1 | degree 0 の loess | は警告を返しません。R は近似の統計量で "Chernobyl! trL<k <enp>" (数は近似の enp)、`statistics = "exact"` で "degree must be at least 1 for vertex influence matrix" と警告します。どちらも R 自身の近似 (補間の頂点の影響行列) についての警告で、rStats.js が計算する正確な統計量 (D0902) には当てはまりません。その値は R の正確な統計量と 1e-12 で一致します (1.34.1)。 | R: R 本体 |
| D1218 | 1.35.1 | `tukeySmooth` | (未訳) **smooth of one value** (`tukeySmooth`, 1.35.1): R returns it without the attribute iter; rStats.js's result has iter. | R: R 本体 |
| D1221 | 1.35.1 | `loess` | (未訳) **loess with too few points for the local fits, or degree 0 with the vertex influence matrix** (`loess`, `loessSmooth`; 1.35.1; as D1039): R warns ("span too small. fewer data values than degrees of freedom.", "pseudoinverse used at ...", "degree must be at least 1 for vertex influence matrix") and gives the values of its pseudoinverse (often 0 or NA); rStats.js gives its own least-squares values without those warnings. |  |
| D1225 | 1.35.1 | `backSpline` | (未訳) **backSpline of a back spline** (`backSpline`, 1.35.1): R has no method for a polySpline ("no applicable method for 'backSpline' ..."); rStats.js inverts it as any monotone spline in polynomial form, giving the spline through the original points. |  |
| D1226 | 1.35.1 | `bs` | (未訳) **Spline bases with a constant x or an interior knot outside the boundary knots** (`bs`, `ns`, `splineDesign`; 1.35.1; as D0997): for a constant x R places the quantile knots on the boundary with its warnings ("all interior knots match left boundary knot", "'df' was too small; have used 4"), where rStats.js's bs basis is (1, 0, …, 0) per row and its ns stops; an interior knot outside the boundary knots is an error in rStats.js's ns, where R returns a basis (or stops with "NA/NaN/Inf in foreign function call"). | R: R 本体 |
| D1227 | 1.35.1 | `interpSpline` | (未訳) **A missing value in the data of an interpolating spline or splineDesign** (`interpSpline`, `periodicSpline`, `splineDesign`; 1.35.1): an error in rStats.js ("missing values in object", "missing values in 'knots' or 'x'"); R fits with NA coefficients or NA rows. |  |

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

<a id="design-choice-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0260 |  | `matrix(c(1, 3, 2, 4), 2) * 1e-60` のような小さな非対称行列の `eigen()` | **R:** 対称とみなす (平均 \|a\| <= 100 eps で `isSymmetric` が絶対差で比べる) ため固有値が誤る<br>**rStats.js:** 対称判定をどの尺度でも相対的に行う (`isSymmetric()` 自体は R と同じ) | R の誤り: 誤りではない; 報告: R030 |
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
| D1150 | 1.35.1 | `diag` | (未訳) **diag without x** (`diag`, 1.35.1): R's diag() with neither x nor nrow stops (argument "nrow" is missing); rStats.js's `diag` always takes x (`diag(1, options)` for an identity). | R: R 本体 |
| D1151 | 1.35.1 |  | (未訳) **Matrices with no rows** (1.35.1): a matrix of no rows is [] in rStats.js (an array of rows has no column count); R's 0 × k matrix keeps its k columns. |  |
| D1152 | 1.35.1 |  | (未訳) **A 1 × 1 matrix with a longer vector** (1.35.1): an error in rStats.js ("dims do not match"); R recycles it with a warning that the recycling is deprecated. |  |
| D1153 | 1.35.1 | `qrQy` | (未訳) **qrQy and qrQty of a LAPACK decomposition with a vector** (`qrQy`, `qrQty`; 1.35.1): R returns a one-column matrix (with LINPACK a vector); rStats.js returns a vector for both. | R: R 本体 |

<a id="design-choice-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0443 |  | "Richardson" 法の `grad`・`jacobian`・`hessian` | は、r > 512 で刻みを作る前に "'r' must be at most 512" を投げます(`jacobian` は x での関数の値だけを計算済み)。r = 513 からは外挿の係数 4^512 が溢れて結果はすべて NaN になり (numDerivも同じ)、外挿の O(r^2) の手数は巨大な r では終わりません。512 までは値を変えていません (r = 20 ほどから精度が落ち、既定の `d` では最小の刻みが x の ulp の半分を下回る r = 41 から意味のない値になるのも numDeriv と同じ。Issue #123)。 | R: numDeriv |
| D0448 |  | `optim` の `maxit` には上限を置きません | (R と同じく 2147483647 までの整数)。時間は maxit 回の `fn` の評価に比例します (SANN は必ず maxit 回評価し、軽い `fn` でも 2^31 で 20 分ほど。ほかの方法は収束すると止まる)。`integrate` の`subdivisions`、`uniroot` の `maxiter` と同じく、時間の大半は呼び出し側の関数です。 |  |
| D0912 | 1.31.0 | nlm・nlminb: R の経路ではなく最適点 | R の反復の数と境目の符号 (1・2・3) は再現できません。推定値は R の停止の許容 (nlm で約1e-6、nlminb で 1e-8) まで R と一致し、符号とメッセージは種類で一致します。nlminb は PORT の代わりに境界つきの準ニュートン法(L-BFGS-B、ヘッセ行列があれば射影したニュートンの段) を使います。緩い `steptol` や小さい `ndigit` で nlm が最適点の前に止まるときは、両者は同じ終了コードで違う点に止まります(Rosenbrock 関数を (-1.2, 1) から `steptol` 0.01 で: R は (1.449, 2.100)、rStats.js は (-1.029, 1.068)、コード 2)。 | R: R 本体 |
| D0916 | 1.31.0 | nlm のヘッセ行列 | R と同じく刻み (10^-ndigit)^(1/3) max(\|x_i\|, typsize_i) の前進の 2 階差分ですが、R が符号つきの x_i をとるところで \|x_i\| をとります (R の刻みは負の座標で typsize になる)。 | R: R 本体 |
| D0918 | 1.31.0 | polyroot | Jenkins と Traub の方法の代わりにコンパニオン行列の固有値 (変数を 2 の冪で尺度合わせし、ニュートン法で仕上げる):同じ根を絶対値、次に偏角の順に返します (R の順はその方法のもので、おおよそ絶対値の順)。複素数の係数は受け付けません。 | R: R 本体 |
| D0998 | 1.34.0 | `approx`・`spline`・`splinefun` の `ties: "ordered"` | `approx` は同順位の x とその前後で R と同じ値を返します。x が並んでいなければエラーです (R は並んでいるとみなし、探索で行き当たった値を返します)。`spline` と `splinefun` では同順位の x はエラーです (R はすべての点で NaN か Inf)。R のリストの形 `ties = list("ordered", f)` は提供しません (`ties` は文字列か関数)。 | R: R 本体 |
| D1161 | 1.35.1 | `nlm` | (未訳) **nlm with typsize or fscale 0 or below** (`nlm`, 1.35.1): R uses them (its gradient test passes at the start, code 1 after 0 iterations, or its steps follow the negative sizes); rStats.js takes typsize 1 and its default fscale there, as for no value. | R: R 本体 |
| D1162 | 1.35.1 | `nlm` | (未訳) **nlm's check of an analytic gradient** (`nlm`, 1.35.1): rStats.js does not compare a given gradient with finite differences; R's check.analyticals stops with "probable coding error in analytic gradient" where they disagree (at 1e8, say). | R: R 本体 |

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
| D1147 | 1.35.1 |  | (未訳) **skewness, kurtosis, meanAD and modes drop missing values** (1.35.1, documented): DescTools' Skew, Kurt, MeanAD and Mode (na.rm = FALSE by default) return NA (`Skew(c(0, NA, 0, 3.8e294))`, `Mode(c(1, 1, 2, NA))`); with nothing left rStats.js's type 2 stops as e1071 ("Need at least 3 complete observations."). | R: DescTools, e1071 |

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

<a id="matched-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0582 |  | 欠損値 | 検定が除くのは NaN だけで、Inf は残します (`wilcoxTest`、`corTest`)。対応のある検定ではペアごと除きます。既定の `use: "everything"` の `cor` は、R と同じく、データに NaN があると NaN を返します。 | 記述統計 |
| D0583 |  | 信頼水準のチェック | `tTest` はちょうど 0 と 1 を受け付けます (1 なら ±Inf)。`wilcoxTest` (`confInt` が true のときだけ) と `fisherTest` (常に) は開区間を要求します。`corTest` は Pearson のときだけチェックします。 |  |
| D0584 |  | `tTest` | 標準誤差が平均の絶対値の 10ε 倍より小さいとき、データは「本質的に定数」とみなされエラーになります。等分散の手法名は R と同じく空白で始まります (`" Two Sample t-test"`)。 |  |
| D0585 |  | `chisqTest` | Yates の補正は min(0.5, min \|O − E\|) をすべてのセルから引きます (SciPy はセルごとに補正します)。その量が 0 なら、手法名に Yates は付きません。2 × 2 以上の行列は負の値、NaN、Inf を拒否します。ベクトルと 1 行または 1 列の行列は負の値と NaN を拒否し、Inf では統計量が NaN になります。1 行または 1 列の行列は適合度検定として扱います。`p` の和は sqrt(ε) 以内で 1 でなければならず、正規化し直さずにそのまま使います。`alternative` は返しません。 |  |
| D0586 |  | `fisherTest` | オッズ比の推定値と区間は、定義の方程式の根を倍精度の精度で求めたものです(review 58 以降)。R は ψ ∈ [0, 1] または 1/ψ ∈ [ε, 1] の探索を絶対許容誤差 ε^0.25 で止めるため、根から大きくずれることがあります (紅茶の味見の表の 95% 上限は R で 621.93、根は 626.24。D0061)。両側 p 値は、観測された表の確率の 1 + 1e-7 倍以下の確率をもつ表を合計します。整数でない度数は偶数丸めします。周辺度数に 0 がある 2 × 2 表では p = 1、推定値 0、区間 [0, Inf] になります。r × c 表では `alternative` をチェックせず、与えられたまま返します。`statistic` は返しません。 | 数値計算; R: R 本体 |
| D0587 |  | `wilcoxTest` | R 4.6 と同じく、既定 (`exact` 未指定) では n < 50 (ゼロも数える。2 標本では両方が< 50) で正確法を使います。同順位やゼロがあるときの正確検定は、中央順位を与えたときの条件付き検定です。正確な符号付き順位検定はゼロもデータと一緒に順位を付け、スコアからは除きます (Pratt)。正規近似ではゼロを先に除きます。正確な区間は達成された信頼水準を報告します。正規近似の区間と推定値は R と同じ探索範囲と目的関数を使い、最後の桁まで一致します。`correct` の 1 から 3 は正規近似の p 値に Edgeworth 項を加えます(同順位とゼロがない場合)。 | R: Exact |
| D0588 |  | `corTest` | Spearman の正確検定 (Best and Roberts 1975, AS 89) は、同順位のない n ≤ 1290 で使います (R のヘルプには n < 1290 とありますが、1290 も正確です)。n ≤ 9 では全列挙、それより上ではEdgeworth 級数です。p 値は round(S) を使います。Spearman の `continuity` は t 近似にだけ効き、符号や alternative にかかわらず常に rho を大きくする方向、(rho + d)/(1 + d) (d = 6/(n³ − n)) に動かします。R のバグに見えますが、合わせています。Kendall の正確検定は同順位のない n < 50 で既定となり、`exact: true` で n ≥ 50 でも強制できます。`continuity` は S を sign(S)(\|S\| − 1) に置き換えます。Pearson は 3 ペア以上、Kendall と Spearman は 2 ペア以上が必要で、区間には 4 ペア以上が必要です。定数のデータでは統計量、p 値、推定値が NaN になります。 | R: R 本体 |
| D0589 |  | `ansariTest` の区間 (`confInt: true`) | R 4.6 と同じく位置を 0 として計算します。正確な方法:候補の比は x_i / y_j ≥ 0 で、x / s と y の統計量を隣り合う候補の間 (と最大の候補の 2.01 倍) で評価し、R の `qansari` の分位点を横切る候補を限界とします (`qansari` の累積和には余裕がないので、ちょうど 1/2 の確率が丸めで見逃されることがあり、R と同じです)。限界を作れないときは NaN (R の NA)です。正規近似: 標準化した統計量 (タイがあるときは R 4.6 と同じく、観測したスコアの平均と分散。R 4.5 はタイがないときの平均を使っていました) が正規分位点を横切る点を、正の値どうしの比と、0 以下の x と負の y の比の最小から最大の範囲で `uniroot` (許容誤差 1e-4) により求めます。s = 0 での 0 / 0 は、R の `rank` が NA を最後に置くのと同じく最後の順位にします。 | 記述統計, 数値計算; R: Exact |
| D0590 |  | シミュレーションによる p 値 | (`chisqTest`、`fisherTest`): (1 + 観測値の (1 − 64ε) 倍以上のシミュレーション統計量の数) / (B + 1)。`fisherTest` では −Σ log(x_ij!) が観測値 / (1 + 64ε) 以下の表を数えます。手法名には R と同じ `" with simulated p-value\n\t (based on B replicates)"` が付き、パラメータは NaN (R の NA) です。`chisqTest` は補正しない統計量を使い、周辺和に 0 があるときはシミュレーションせず通常の検定をします。適合度検定では B n 個のカテゴリをまとめて引き、n 個ずつ数えます (総数 n が整数でないときの、R の floor(n) 行の行列とその再利用も再現します)。`fisherTest` は先に空の行と列を除き、2 × 2 の表では `simulatePValue` を無視します。どちらの関数でも `B` は 1 以上の整数です。R は `B = 0` でシミュレーションをせずに p = (1 + 0) / (0 + 1) = 1 を返しますが、データを使っていない値です (Issue #488・#489)。 | R: R 本体 |

<a id="matched-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0591 |  | `pAdjust` | `n` の既定値は NaN でない値の個数で、それより小さい `n` はエラーです。[0, 1] の外のp 値も処理し、上端だけを 1 で抑えます。省略した手法名は大文字と小文字を区別します。 |  |

<a id="matched-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0592 |  | リンク | lambda <= 0 の power リンクは log リンク (名前は `"log"`)、lambda = 1 は identity です。それ以外の power リンクの名前は `"mu^"` に lambda を小数 3 桁に丸めたものを続けたものです。逆リンクとその導関数には R の eps (2^-52) のクリップ (\|eta\| > 30 の logit、log リンク、eps の分位点でのprobit と cauchit、cloglog、power) がありません。厳密な値を返し、最小の double と、確率では 1 未満の最大の double で double の範囲に収めます (表の logit、probit・cauchit・cloglog・power、log リンクの行)。 | R: R 本体 |
| D0593 |  | 反復 | 逸脱度が有限でないときと、平均や線形予測子が範囲外のときのステップの半減は、どちらもboundary を設定し、boundary は最後の反復のものを表します。"no observations informative at iteration k" は警告で、収束しないまま反復を終えます。返す作業重み (分散パラメータ、影響の尺度、標準誤差に使うもの) は最後の最小二乗のステップのもので、最後の更新の前の平均から計算します。QR の許容誤差は min(1e-7, epsilon/1000) なので、`epsilon: 1e-14` では完全に共線な列も aliased になりません。 |  |
| D0594 |  | AIC | 二項分布の AIC は R の `round` と同じく m y を偶数への丸めで整数にします。事前重み 0 の行は、すべてのfamily で尤度に入れません (R の gaussian の AIC は無限大になる。D0101)。 | R: R 本体 |
| D0595 |  | `glmAnova` | 逐次表の再当てはめは当てはめと同じ `start` を使うので、小さいモデルでは長さが合わずエラーになります (R と同じです)。既定の検定は、分散パラメータが既知なら `"Chisq"`、そうでなければ`"F"` です (R 4.4.0 以降)。 族の初期値からの最初の一歩が無効な再当てはめは、切片だけの当てはめから始め直します (1.34.1。R はそこで失敗します。D1013)。 |  |

<a id="matched-model-selection"></a>

### モデル選択

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0750 | 1.15.0 | `drop1` | R と同じにしている点: 動くかどうかは `drop1` と `add1` の表で決めます。Gamma と inverse.gaussian の glm では、表の AIC は作り直したモデルの AIC ではなく近似 (今の AIC + 逸脱度の差 ÷ 今の分散) です。使う行が変わる動きは "number of rows in use has changed: remove missing values?" で止まります。候補に欠損値があると `add1` は全候補のそろった行で表を計算します (警告 "using the m/n rows from a combined fit")。重み 0 の行があると経路の規準は edf にその行を数えます。lm は RSS < 1e-10 Σ w y² のとき "attempting model selection on an essentially perfect fit is nonsense" と警告します。 |  |

<a id="matched-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0762 | 1.17.0 | `tobitSummary` | R と同じにしたところ: `tobitSummary` の Wald 検定の自由度は p − 1 なので、切片がないと p 個の係数を 1 つ少ない自由度で検定します。 |  |
| D0768 | 1.17.0 |  | R と同じにしたところ: cloglog と loglog のリンクでは、BC と BR のバイアスの項で、逆リンクの 2 階微分が負になるところを 2.2e-16 程度に切り上げます (正確な微分だと推定値が 1e-4 程度変わります)。deviance 残差は対数尤度の差の絶対値をとります (平均 y での飽和の項が大きいとは限らないため)。`"response"` 以外の残差にはケースの重みの平方根を掛けます。 |  |
| D0774 | 1.17.0 | `loglmAnova` | R と同じにしたところ: `loglmAnova` の p 値は `1 - pchisq()` なので、1e-16 程度より小さい p は 0 になり、小さい p は桁を失います。標本ゼロが 0 と当てはめられると Pearson の統計量は NaN になります。 |  |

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
| D1030 | 1.34.1 | Q-profile の信頼集合が空のときの `confintRma` | (tau2 = 0 の Q が下側の分位点より小さい): R と同じく [0, 0] (I2 0、H2 1)、`ci.null` true、符号 "<" です (?confint.rma「空集合 ... または限界 [0,0] の区間」)。1.34.1 より前は上限が NaN でした。 | R: metafor |

<a id="matched-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0813 | 1.20.0 | `ets` | 短い系列は R と同じ: `ets` は n ≤ m で季節を落とし、n ≤ (パラメタの数) + 4 の模型は尤度を使わず簡単な初期値で当てはめます。`autoArima` は季節の次数を n / (3m) までにし、4 点未満では AIC を使い、定数や多項式の系列には完全な当てはめ (sigma2 = 0) を返します。`hw` は m + 3 点を要します。R が NA の予測 (2 周期未満での ets の季節の簡単な当てはめ) や NaN の統計量 (3〜5 点の terasvirta と white、3 点の pp、共線な列の po) を返すところは、rStats.js ではエラーです。 | R: R 本体 |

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
| D0899 | 1.29.0 |  | 含めていないもの: psmirnov と qsmirnov の `simulate` と `B` (モンテカルロ)、qsmirnov の極限分布 (`exact = FALSE`)。 |  |

<a id="unsupported-random-numbers"></a>

### 乱数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0612 |  |  | 分布パラメータのリサイクル (`rnorm(3, mean = c(0, 10, 100))`)。 |  |
| D0613 |  |  | R の既定以外の RNG の種類。 | R: R 本体 |

<a id="unsupported-data-frames"></a>

### データフレーム

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0617 |  | `lmer` | `lmer`: lme4 2.0 の共分散の構造 (`diag()`・`cs()`・`ar1()` の項)、`weights`、`offset`、`subset`、`na.action` (欠測値のある行は常に除きます)、`start`、`control`。`simulate`、`confint`、`profile`。lmerTest のKenward-Roger 法、`ranova`、`ls_means`、`step`。 | 線形代数, 線形モデルと分散分析, 混合モデル, モデル選択; R: lme4, lmerTest |
| D0618 |  | `glmer` | `glmer`: `subset`、`na.action` (欠測値のある行は常に除きます)、`control`、`mustart`、`etastart` (θ と固定効果の`start` は使えます)、quasi 族。Gamma・逆ガウス・gaussian の当てはめの分散パラメータのプロファイル (D0674。`simulate`・`confint`・`profile` は `simulateGlmer`・`confintGlmer`・`bootMerGlmer` にあります)。`nlmer` ([ROADMAP.ja.md](../../ROADMAP.ja.md) を参照してください)。 | 線形モデルと分散分析, 混合モデル |

<a id="unsupported-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0614 |  |  | Fisher の `hybrid` と `workspace`、Wilcoxon の `digits.rank`。Kendall の一致ペアの数え上げは O(n²) です。 |  |

<a id="unsupported-multiple-comparisons"></a>

### 多重比較

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0891 | 1.28.0 |  | 含めていないもの: DescTools の ScheffeTest の複数の項をもつ aov の当てはめ (`which`)、α = 0.01 の Williams の検定(PMCMRplus にもない)、power.williams.test、pROC の ci.se・ci.sp・ci.thresholds と coords・ci.coords の input sensitivity/specificity、fitdistr・logcondens による平滑化、図そのもの。(pROC の Venkatraman の検定、平滑化した曲線、多クラスの曲線、ci.coords は 1.35.0 で足しました: D1067、D1068。) | R: DescTools, PMCMRplus, pROC |

<a id="unsupported-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0622 |  | `omega` | `omega`: minres 以外の因子抽出法、oblimin 以外の回転、`n.iter` (ブートストラップの区間)、`poly = TRUE`。 |  |

<a id="unsupported-generalized-linear-models"></a>

### 一般化線形モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0616 |  | `glm` | `glm` の formula (説明変数は行列で渡します。[ROADMAP.ja.md](../../ROADMAP.ja.md) を参照してください)。 |  |

<a id="unsupported-regression"></a>

### 回帰

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0862 | 1.25.0 | 含めなかったもの | 柔軟なリンク (Aranda-Ordaz、log-gamma)、`convergence()`、`slice()`、`clm2`/`clmm2`、clmm の尺度効果と名義効果 (R の clmm にもありません)。 | R: R 本体 |

<a id="unsupported-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1000 | 1.34.0 | `lmer` | 変量効果でほぼ当てはまる応答 (群内の差が 0.001、θ ≈ 1826 に有限の最大点) の `lmer`: rStats.js の最小化は失敗します ("did not converge")。lme4 は "unable to evaluate scaled gradient" と退化した Hessian の警告付きで推定値を返します。 | R: lme4 |

<a id="unsupported-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0621 |  | `coxph` | `coxph`: `ties = "exact"`、マルチンゲール・逸脱度・Schoenfeld・partial の残差 (スコア・dfbeta・dfbetas の残差は 1.35.0 から `coxphResiduals` にあります)、concordance。 (計数過程のデータ、`tt()` の項、1.34.1 からは式の `offset()` に対応しています。`offset()` 項のある当てはめへの `survfitCoxph` と、`offset()` と frailty・`tt()` 項の組み合わせはエラーです。曲線には各プロファイルの offset が要るためです。) |  |
| D1007 | 1.34.1 | `id` つきの `survfit` | R の要約表は `n.max` の代わりに `n.id` (対象者の数) を持ちます。rStats.js の表は `n.max` (リスク集合の最大の大きさ) のままで、`n.id` はありません (1.34.1)。 | R: survival |
| D1017 | 1.34.1 | `offset()` 項のある当てはめへの `survfitCoxph` | エラーです (曲線には各プロファイルの offset が要ります)。`coxph` で `offset()` と frailty・`tt()` 項を一緒に使うこともエラーです (1.34.1。それまでは offset を無視していました)。 | R: survival |

<a id="unsupported-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0816 | 1.20.0 | `netmeasures` | 図。`netmeasures` の平均経路長と最小並列性 (直接のエビデンスの割合だけを返します)。`supsmu` は同じ x を別の点として扱います (R は重複のない x を返します)。 | 平滑化; R: R 本体 |
| D0884 | 1.27.0 | `confintRma` | 提供しないもの: rma.mv の `cvvc` と大圏距離 (`dist = "gcd"`: 距離行列を渡す)。`confintRma` の type "HT"。rma.glmm のほかの当てはめのパッケージ。rma.mh・rma.peto の leave1out と cumul。図そのもの。(推定量 PMM・GENQ・GENQM、`weights`、rma.mv の `R`・`Rscale`・空間・CAR・GEN の構造・`sparse`、robust の clubSandwich (CR2)、vcalc の `time2`・`rvars`、rma.glmm の試験的な尺度 RR・RD・PLN・PR は 1.35.0 で足しました: D1055〜D1066。) |  |
| D0971 | 1.34.0 | `regtest` | 提供しないもの: `model: "lm"` での `regtest` の `retFit` (R は lm の当てはめを返します)。`model: "rma"` では R と同じく rma の当てはめを返します。 | R: metafor |

<a id="unsupported-estimated-marginal-means"></a>

### 推定周辺平均

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0843 | 1.23.0 | 用意していないもの | `fac.reduce`、`weights = "show.levels"`、`cov.reduce` の式や関数名 (関数は受け付けます)、`contr` (両辺の式か `contrast` を使う)。(同等性の検定・nesting・`exclude`/`include` は 1.24.0、`bias.adjust`・counterfactuals・両辺の specs・`mult.levs`・joint tests の `(confounded)` の行・`plot(emm, comparisons = TRUE)` の比較の矢印 (`emmPlotData` の `comparisons`) は 1.35.0 で足しました: D1044〜D1049。) 多変量応答は manova の当てはめで扱います (rStats.js の lm には行列の応答がありません)。1.34.1 から、推定できない部分のある項はその推定できる部分で検定します (注 `e`)。R と同じです。 | 描画用のデータ |
| D1111 | 1.35.1 |  | (未訳) **emmeans of a multivariate lm with fewer residual degrees of freedom than responses** (1.35.1): rStats.js's multivariate fit is manova's, which needs residuals of full rank; R's lm(cbind()) gives the grid. | R: emmeans |
| D1113 | 1.35.1 | `jointTests` | (未訳) **joint tests with by where the empty cells nest a factor in the by variable** (`jointTests`, 1.35.1): rStats.js stops ("'by' is not supported with nested factors"); R gives the table. | R: R 本体 |
| D1230 | 1.35.1 | `emmeans` | (未訳) **A covariate kept as a factor that is nested in the other factors** (`emmeans` with covKeep, 1.35.1): emmeans detects that x is nested in A:B (each value in one cell) and averages over each cell's own values; rStats.js averages over all values (3.1946 against 3.1453). | R: emmeans |

<a id="unsupported-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0732 | 1.13.0 |  | デザインは `svydesign(ids = ~1, weights)` だけです (クラスター、層、有限母集団修正はありません)。共変量は行列で与えます (式はありません)。quasi 族は使えません。AIC は返しません (R は NA を返します)。 | R: R 本体 |
| D1174 | 1.35.1 |  | (未訳) **weightit's links** (1.35.1): method cbps takes the links logit and probit, ipt logit only; WeightIt takes cauchit and cloglog too. | R: WeightIt |

<a id="unsupported-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1213 | 1.35.1 | `mjca` | (未訳) **mjca's lambda "JCA"** (`mjca`, 1.35.1): joint correspondence analysis (an iterative fit of the Burt matrix's off-diagonal blocks) is not available; the ca package fits it. | R: ca |

<a id="unsupported-plot-data"></a>

### 描画用のデータ

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0827 | 1.21.0 |  | 提供しないもの: 描画そのもの、`plot.lm` のパネル 4 と 6、survminer の表、R のヒューリスティックによるラベル配置です。 | R: R 本体 |

<a id="unsupported-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0615 |  | `kappa` | `kappa` の `inv_z`、複素行列、`EISPACK = TRUE` / `LINPACK = TRUE`。 |  |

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
| D0834 | 1.22.0 | 対応しないもの | `survreg` の `cluster()` (その頑健な分散)、層・クラスター・計数過程のデータのある Cox の fit への `survfit`、オフセットのない fit (lmer・rlm・rq・multinom・betareg・tobit・manova: エラーで知らせます) の `offset()`、`aggregate()` の中の呼び出し、バッククォートの名前、[モデル式](formulas.md) にない関数。 | 生存時間解析; R: betareg |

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
| D1144 | 1.35.1 | `mvrnorm` | (未訳) **mvrnorm's check of a nearly singular Sigma with tol below 1e-8** (`mvrnorm`, 1.35.1): it is decided by the sign of eigenvalues of the order of 1e-17, which R's LAPACK and rStats.js round differently, so either may accept a Sigma the other refuses. |  |

<a id="note-descriptive-statistics"></a>

### 記述統計

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1189 | 1.35.1 | `processCapability` | (未訳) **A specification limit at the center of the chart to rounding** (`processCapability`, 1.35.1): the indices are differences of a few ulps, so they differ (qcc's center of equal values near 1e294 is one ulp above the value: its Cp_u −3.8e275 for rStats.js's 0). | R: qcc |

<a id="note-hypothesis-tests"></a>

### 検定

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0993 | 1.34.0 | 分離した群 (または各群 1 観測) の free1way | 推定値は無限大で、R も rStats.js も任意の大きな値で止まります (試験のケースで 47.6 と 50.1。R は "NA/NaN function evaluation"、rStats.js は独自の警告)。2 観測では R の Hessian が特異になり失敗します ("system is exactly singular")。 | R: free1way |
| D1308 | 1.35.1 | `lmInfluence` | (未訳) **Data of 1e8 with spreads of 1e-6 or a few units** (`lmInfluence`, `glmInfluence`, `tsumTOST` and the others, 1.35.1): the design, the residuals or the rounding of the means are at the limit of the doubles, and R's QR and long double sums and rStats.js's round differently (a t of −0.49908 in both where the exact one is −0.48245). | 一般化線形モデル, 線形モデルと分散分析 |

<a id="note-agreement-reliability-and-factor-analysis"></a>

### 一致度・信頼性・因子分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1331 | 1.35.1 | `omega` | (未訳) **omega of a correlation matrix that is not positive definite** (`omega`, 1.35.1): with fewer observations than items psych smooths the matrix and its minres fit is ill-determined there; R's values differ from rStats.js's by 1e-5 to 1e-2, with R's notes and warnings of its own. | R: psych |
| D1364 | 1.35.1 | `mcreg` | (未訳) **Deming regression with a negative error ratio** (`mcreg`, 1.35.1): the ratio has no meaning; mcr and rStats.js both return Deming fits, which differ (rStats.js may make it an error, as D0401). | R: mcr |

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
| D1194 | 1.35.1 | `btAbilities` | (未訳) **Abilities of a covariate near 1e8 with differences about 1** (`btAbilities`, `qvcalc`; 1.35.1): the contrasts' variances V_ii + V_jj − 2V_ij, with V_ii about 1e16 var(β), cancel in both; qvcalc stops where one is not positive, rStats.js gives the values of the same cancellation. | R: qvcalc |
| D1280 | 1.35.1 | `mle` | (未訳) **mle where both stop short** (`mle`, 1.35.1): stopped at maxit at the same point, not a minimum, the numerical Hessian there agrees within 1e-3 only; on a sample at 95.367 with a spread near 2e-6 the minimum in the log scale is resolved only to the rounding of its sums of squares, and the two BFGS runs stop 5e-5 apart. |  |

<a id="note-mixed-models"></a>

### 混合モデル

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1090 | 1.35.1 | `coxme` | (未訳) **A coefficient that tends to infinity in coxme** (a partial likelihood monotone in a fixed effect, such as a binary covariate whose subjects with 1 all fail first; 1.35.1): both return the fit with the warning "Loglik converged before variable j ; coefficient may be infinite." and agree on the integrated partial likelihood, but stop that coefficient at other points (R where the relative change of its log-likelihood falls below 1e-8), so the coefficient, its variance, the linear predictors and the penalized likelihood differ. Neither is an estimate. Before 1.35.1 `coxme` stopped there with "the penalized information is numerically singular". | R: coxme |

<a id="note-survival-analysis"></a>

### 生存時間解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0987 | 1.34.0 | 上に有界でない尤度 | (`tobit`・`survreg` で非打ち切りが 1 つ、ほかは片側の打ち切り): どちらも "Ran out of iterations and did not converge" と警告します。R は 30 回反復し、rStats.js は Newton の一歩が作れない所で止まるので、推定値 (止まった所) は違います。 | 回帰; R: AER, survival |
| D1362 | 1.35.1 | `timeROCConfint` | (未訳) **The simultaneous band of time-dependent AUCs where the marker separates the cases** (`timeROCConfint`, 1.35.1): at a time with AUC 1 or 0 the standard error is 0 up to rounding, so the band's quantile C.alpha takes a ratio 0/0, rounding noise in both (2.84 in R, 7.32 in rStats.js), or R stops where every standard error is exactly 0 ("missing values and NaN's not allowed if 'na.rm' is FALSE"). | R: R 本体 |

<a id="note-meta-analysis"></a>

### メタ分析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1345 | 1.35.1 | `rmaMv` | (未訳) **rma.mv fits that the data do not determine** (`rmaMv`, `profileRmaMv`, `confintRmaMv`; 1.35.1): with two inner terms on the same studies the likelihood is flat in the split between them (the same log-likelihood for rho from −0.9 to 0.276), so the estimates and intervals are each optimiser's; and with an outlier the likelihood of a CS model can rise sharply near rho = −1/(J − 1) above the maximum both fits reach (both are the same local maximum), so the refits of the profile reach that ridge or not and the upper bounds differ. |  |
| D1349 | 1.35.1 | `netleague` | (未訳) **netleague's −0.00** (`netleague`, 1.35.1): an estimate that rounds to 0 is "-0.00" in one and "0.00" in the other (the sign of a difference near 1e-17). |  |

<a id="note-causal-inference"></a>

### 因果推論

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1175 | 1.35.1 | `weightit` | (未訳) **A degenerate weighting** (`weightit`, 1.35.1): where R's own optimiser does not converge, the scores reach 0 or 1 or the weights are all equal, the scores at the bounds depend on where each optimiser stops (rStats.js solves the conditions by Newton's method), and R adds warnings of its optimisers (rootSolve's dgefa and steady-state). | R: R 本体 |

<a id="note-multivariate-analysis"></a>

### 多変量解析

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1204 | 1.35.1 | `varimax` | (未訳) **varimax of loadings whose rows all point within 1e-4 radians of one direction** (`varimax`, 1.35.1): the criterion is flat to rounding (its terms cancel), so the rotation is not determined and R's and rStats.js's iterations end at different rotations. | R: R 本体 |
| D1207 | 1.35.1 | `prcomp` | (未訳) **Directions that the data do not determine** (`prcomp`, `cancor`, `ca`, `mjca`; 1.35.1): coordinates of nearly equal or zero singular values, tables on an offset of 1e8 (departures from independence of 1e-8 of the counts), a canonical correlation of 0 to rounding or two equal ones: rStats.js agrees with R within the perturbation bound of each dimension (1e-8 or 1e-14 times the first singular value over the gap of its own), and where a direction is not determined at all (any rotation within a pair) the coefficients differ. | 線形代数; R: ca |
| D1210 | 1.35.1 | `lda` | (未訳) **lda with no more within-group degrees of freedom than variables** (`lda`, also with CV; 1.35.1): the within-group covariance is singular or nearly so, and R's fits (its collinearity warning, NaN posteriors of CV) and rStats.js's ("appear to be constant within groups") differ. | R: R 本体 |

<a id="note-time-series"></a>

### 時系列

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0972 | 1.34.0 | 季節系列での `tsoutliers` と `tsclean` | forecast と同じく、ロバストな MSTL の季節性の強さ 1 − Var(残差) / Var(データ − 傾向) が 0.6 以上のときだけ季節調整し、未満のときは系列をそのまま平滑化します (1.34.1 から。それまで rStats.js は常に季節調整し、R が正しく外れ値としない点まで外れ値としていました: USAccDeaths の 10・40・41 月を変えた系列では強さが 0.41〜0.50)。まだ分からないこと: 10 月と 40 月を外れ値としたときの置換値が R と相対 7e-8 と 8.3e-6 違います (10・40・41 月なら 1e-12 で一致)。同じ系列に欠測を入れた `tsclean` (`replaceMissing: false`) は R と相対 3.3e-3 違います。 | R: forecast |
| D0995 | 1.34.0 | 定数の系列の `boxCoxLambda` (`method: "loglik"`) | 残差平方和は丸めの残りなので、格子上の最大は偶然です (R は −0.6、rStats.js は −0.8)。 | R: forecast |
| D1202 | 1.35.1 |  | (未訳) **A perfect fit of sammon or isoMDS** (1.35.1): R's stress is its rounding (1e-14 where rStats.js has 0); the configurations agree to 1e-6. | R: R 本体 |
| D1235 | 1.35.1 | `arima` | (未訳) **A series of 1e8 plus differences of 1e-5** (`arima`, `forecastArima`, `stlm` and the others, 1.35.1): the level's rounding (1.5e-8) is a visible part of the innovations, so both likelihoods are rough and the fits differ (residuals 5 % apart, log-likelihoods 238.048 and 238.039), or R's arima0 finds its system singular. | R: R 本体 |
| D1240 | 1.35.1 | `stl` | (未訳) **The decomposition of a constant series near 1e300** (`stl`, `mstl`; 1.35.1): the seasonal and remainder components are rounding noise in both (2.2e278 and 4.5e278 beside values of 1e294). |  |
| D1241 | 1.35.1 | `ets` | (未訳) **ets on at most five values, and models whose criteria nearly tie** (`ets`, 1.35.1): on clean short series R and rStats.js give the same model, warnings and forecasts (162 of 192 designed calls); they differ on two values with a trend (the squared errors are minimal along a valley and each optimiser stops at another point of it: sigma² equal, alpha and beta not) and for AAA on m < n < 2m values (R keeps its starting parameters with sigma² NaN and NA forecasts). Where two models' criteria differ by less than 1e-4 relative, the choice follows the optimisers' last digits. |  |

<a id="note-smoothing"></a>

### 平滑化

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D0906 | 1.30.0 | 同順位が多い小さなセルの loess の補間面 | (floor(n span cell) <= 3、例えば span 0.3 の cars): R の頂点は見つかっておらず、当てはめが違います (その例で 0.8)。セルあたり 4 点以上なら R と同じです。 | R: R 本体 |

<a id="note-linear-algebra"></a>

### 線形代数

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1154 | 1.35.1 | `kappa` | (未訳) **Rounding at the edges of linear algebra** (`kappa`, `rcond`, `solve`, `lu`, `crossprod` and the products; 1.35.1): the condition number of a numerically singular matrix (1e15 and above) is rounding noise in both (both call it singular above 1/eps); whether the elimination of an exactly singular matrix ends on an exact 0, and so R's warning "exactly singular", depends on the rounding of the updates (R's BLAS; rStats.js's pivot may be a rounding error such as 1.5e284 for entries of 4e300); and where a sum of products overflows, Inf or NaN (Inf − Inf) depends on the order of the summation. | R: R 本体 |

<a id="note-numerical-methods"></a>

### 数値計算

| 番号 | 版 | 対象 | 違い | 関連 |
|---|---|---|---|---|
| D1172 | 1.35.1 | `uniroot` | (未訳) **Root finding on a function of values near 1e-300** (`uniroot`, 1.35.1): the products of their differences in Brent's parabolic step are subnormal or 0, so the path follows their rounding; R and rStats.js stop at points within the requested tol of each other. |  |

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
| 意図的な違い › 分布 | R の `dgeom` と `dnbinom<code> は、&#124;x − round(x)&#124; &gt; 1e-9 max(1, &#124;x&#124;) のとき x を整数でないとみなします。rStats.js の </code>dpois` と `dbinom` は 1e-7 のしきい値を使うため、整数の近くで R と異なる可能性があります(未検証)。 |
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
