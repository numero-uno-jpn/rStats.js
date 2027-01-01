# R の関数と rStats.js の関数

[English](../r-functions.md) | 日本語

R の関数から、rStats.js でそれに当たる関数を引くための一覧です (`node scripts/r-index.mjs --ja` で生成)。ほかのパッケージの
関数は `package::function()` と書いています。引数の書き方は [JavaScript の開発者のための rStats.js](guide-for-js-developers.md) を、
各関数の詳しい説明は [API リファレンス](https://numero-uno-jpn.github.io/rStats.js/ja/api/) を参照してください。

## Causal inference (`rStats.js/causal`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `cobalt::bal.tab()` | `balTab` | マッチング・重み付けの前後の共変量のバランス (標準化差と分散比) |
| `WeightIt::coxph_weightit()` | `coxphWeightit` | 重みを推定したことまで考えた分散つきの、重み付き Cox 比例ハザードモデル |
| `tableone::ExtractSmd()` | `tableOneSmd` | 2 群の標準化差 (tableone の SMD) |
| `cobalt::get.w()` | `matchWeights` | マッチング後の各単位の重み |
| `WeightIt::glm_weightit()` | `glmWeightit` | 重みを推定したことまで考えた分散つきの、重み付き一般化線形モデル (オッズ比・リスク比) |
| `interactions::johnson_neyman()` | `johnsonNeyman` | 傾きが有意になる調整変数の範囲 (Johnson-Neyman 区間) |
| `WeightIt::lm_weightit()` | `lmWeightit` | 重みを推定したことまで考えた分散つきの、重み付き線形モデル (平均の差) |
| `Matching::Match()` | `match` | 傾向スコアなど 1 つの値での最近傍マッチング (非復元、同点は乱数) |
| `mediation::mediate()` | `mediate` | 因果媒介分析 (準ベイズ近似またはブートストラップによる ACME・ADE・総効果・媒介割合) |
| `interactions::sim_slopes()` | `simSlopes` | 調整変数の値ごとの単純傾斜 (Johnson-Neyman 区間つき) |
| `WeightIt::summary.weightit()` | `weightSummary` | 重みの群ごとの要約 (範囲・変動係数・有効サンプルサイズ) |
| `WeightIt::trim()` | `trimWeights` | 極端な重みの切り詰め (分位点で上下を抑える) |
| `WeightIt::weightit()` | `weightit` | 二値の処置の釣り合いの重み (逆確率重み付け: glm・CBPS・逆確率傾斜・エントロピーバランシング) |
| (R にない) | `mediationMonteCarlo` | 係数の Monte Carlo 法による間接効果・直接効果・総効果・媒介割合の信頼区間 |
| (R にない) | `moderatedMediation` | 調整媒介分析 (調整変数の低・高での効果と index of moderated mediation) |
| (R にない) | `sobelTest` | 間接効果 a b の Sobel 検定 |

## 推定周辺平均と対比 (`rStats.js/emmeans`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `emmeans::confint.emmGrid()` | `emmConfint` | 推定周辺平均・対比の信頼区間 |
| `emmeans::contrast()` | `contrast` | 推定周辺平均の対比 (対比較・対照との比較・多項式など) |
| `emmeans::emmeans()` | `emmeans` | 推定周辺平均 (最小二乗平均) |
| `metafor::emmprep()` | `emmprep` | metafor の当てはめ (式の moderators) を推定周辺平均に渡すための準備 |
| `emmeans::emtrends()` | `emtrends` | 数値の変数に対する傾きの推定周辺平均 |
| `emmeans::joint_tests()` | `jointTests` | モデルの各項の同時検定 (推定周辺平均の対比による) |
| `emmeans::pairs.emmGrid()` | `pairs` | 推定周辺平均の対比較 |
| `emmeans::ref_grid()` | `refGrid` | 参照グリッド (因子の全水準の組と共変量の平均での予測) |
| `emmeans::regrid()` | `regrid` | 推定値を応答の尺度などへ変換し直したグリッド |
| `emmeans::summary.emmGrid()` | `emmSummary` | 推定周辺平均・対比の表 (区間・検定・多重性の調整) |
| `emmeans::test.emmGrid()` | `emmTest` | 推定周辺平均・対比の検定 (同時検定も) |
| `pbkrtest::vcovAdj()`, `pbkrtest::get_Lb_ddf()` | `kenwardRoger` | Kenward-Roger の調整した共分散と分母の自由度 |

## Readable text of results (`rStats.js/format`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| (R にない) | `format` | 結果を読みやすい文字に (検定は R の表示のように、当てはめたモデルは係数の表、ほかは項目ごと) |
| (R にない) | `localeEn` | format と print の英語の辞書 (既定)。toBlocks で独自の描画を書くとき、または独自の言語の出発点に |
| (R にない) | `localeJa` | format と print の日本語の辞書 |
| (R にない) | `print` | format の文字をコンソールに書く |
| (R にない) | `report` | 結果を APA の書式の 1 文に (論文の本文用、8 言語)。結果の数を書くだけで、何も計算しない |
| (R にない) | `resolveText` | toBlocks のブロックの文字を、locale の言葉にして format と同じように書く |
| (R にない) | `toBlocks` | 結果の言語に依らない中間の形 (見出し・行・項目・表)。独自の描画に |
| (R にない) | `translateWarning` | 結果の警告 (英語) を 1 つ、カタログから locale の言語に訳す。カタログにない文はそのまま |

## データファイルの読み込み (`rStats.js/io`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `haven::as_factor()` | `asFactor` | 値ラベルのある列を、haven の as_factor と同じように因子 (文字列の列とその水準) にする |
| `readxl::excel_sheets()` | `excelSheets` | Excel のブックのシートの名前を、readxl の excel_sheets と同じ順で返す |
| `haven::read_dta()` | `readDta` | Stata の .dta (形式 104〜121) を haven の read_dta と同じように読む: データ、変数ラベル、値ラベル、書式、日付は 1970-01-01 からの日数、日時は 1970 年からの秒 (UTC)、拡張欠測 .a〜.z の種類 |
| `readxl::read_excel()` | `readXlsx` | Excel のブックのシートを readxl の read_excel と同じように読む: 名前とその修復、列の型の推定、na、型に合わないセルの変換と readxl の警告 |
| `haven::read_por()` | `readPor` | SPSS の portable ファイルを haven の read_por と同じように読む。ほかは readSav と同じ |
| `haven::read_sas()` | `readSas` | SAS のデータセットを haven の read_sas と同じように読む: データ、変数ラベル、書式、日付は 1970-01-01 からの日数、日時は 1970 年からの秒 (UTC)、時刻は秒 |
| `haven::read_sav()` | `readSav` | SPSS のデータファイルを haven の read_sav と同じように読む: データ、変数ラベル、値ラベル、利用者欠測、書式。日付は 1970-01-01 からの日数、日時は 1970 年からの秒 (UTC)、時刻は秒 |
| `haven::read_xpt()` | `readXpt` | SAS transport ファイルを haven の read_xpt と同じように読む: 最初のメンバーのデータ、ラベル、書式。日付・日時・時刻は readSas と同じ |
| `read.csv()` | `readCsv` | カンマ区切りの値 (CSV) を R の read.csv と同じように読む |
| `read.csv2()` | `readCsv2` | セミコロン区切りで小数点がカンマの値を R の read.csv2 と同じように読む |
| `read.delim()` | `readDelim` | タブ区切りの値 (TSV) を R の read.delim と同じように読む |
| `read.delim2()` | `readDelim2` | タブ区切りで小数点がカンマの値を R の read.delim2 と同じように読む |
| `read.table()` | `readTable` | 区切りのある文字の表を R の read.table と同じように読む: 区切り・引用符・注釈・見出しと行の名前・列の型の変換 (type.convert)。バイト列は UTF-8 か Shift_JIS を自動で判定 |

## The words of format (`rStats.js/locales`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| (R にない) | `localeDe` | format と print のドイツ語の辞書 (rStats.js/locales) |
| (R にない) | `localeEs` | format と print のスペイン語の辞書 (rStats.js/locales) |
| (R にない) | `localeFr` | format と print のフランス語の辞書 (rStats.js/locales) |
| (R にない) | `localeKo` | format と print の韓国語の辞書 (rStats.js/locales) |
| (R にない) | `localePt` | format と print のポルトガル語 (ブラジル) の辞書 (rStats.js/locales) |
| (R にない) | `localeZh` | format と print の中国語 (簡体字) の辞書 (rStats.js/locales) |

## Multivariate analysis (`rStats.js/multivariate`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `as.dist()` | `asDist` | 正方行列の下三角から距離の形を作る |
| `ca::ca()` | `ca` | 単純対応分析 (行・列の座標、慣性、補助の行・列) |
| `ca::cacoord()` | `caCoord` | 対応分析の地図の種類ごとの座標 (主・標準・対称・バイプロットなど) |
| `stats::cancor()` | `cancor` | 正準相関分析 |
| `Ckmeans.1d.dp::Ckmeans.1d.dp()` | `ckmeans` | 1 次元の値の最適な k-means (Ckmeans.1d.dp、動的計画法、BIC による k の選択と重み) |
| `classInt::classIntervals()` | `classIntervals` | 階級区分図などのための数値変数の階級の区切り (classInt の 14 の style) |
| `cmdscale()` | `cmdscale` | 古典的 (計量) 多次元尺度法 |
| `cov.wt()` | `covWt` | 行の重み付き共分散行列 (と相関行列)。 |
| `cov2cor()` | `cov2cor` | 共分散行列から相関行列を作る。対角はちょうど 1。 |
| `cutree()` | `cutree` | 階層クラスタリングの木を、群の数か高さで切って群に分ける |
| `dist()` | `dist` | 行どうしの距離 (非類似度) を下三角の順に計算する |
| `hclust()` | `hclust` | 非類似度による階層クラスタリング (8 つの連結法) |
| `MASS::isoMDS()` | `isoMDS` | Kruskal の非計量多次元尺度法 |
| `kmeans()` | `kmeans` | k-means クラスタリング (Hartigan-Wong・Lloyd・Forgy・MacQueen) |
| `MASS::lda()` | `lda` | 線形判別分析 (moment 法) |
| `mahalanobis()` | `mahalanobis` | 行の (x - center)' cov^-1 (x - center)、平方マハラノビス距離。 |
| `stats::manova()` | `manova` | 多変量分散分析 (逐次の型 I の項) |
| `ca::mjca()` | `mjca` | 多重対応分析 (指示行列・Burt 行列・調整) |
| `e1071::naiveBayes()` | `naiveBayes` | 単純ベイズ分類器 (数値は正規分布、カテゴリは水準の割合、laplace 平滑化) |
| `predict.lda()` | `ldaPredict` | 線形判別分析によるクラス・事後確率・判別得点の予測 |
| `e1071::predict.naiveBayes()` | `naiveBayesPredict` | 単純ベイズ分類器による新しい行の級または事後確率 |
| `predict.princomp()` | `princompPredict` | `princomp` の当てはめの成分での新しい行の得点。 |
| `princomp()` | `princomp` | 共分散行列 (除数 n) または相関行列の固有ベクトルによる主成分分析。 |
| `promax()` | `promax` | 正規化したバリマックスの後の、負荷量行列のプロマックス (斜交) 回転。 |
| `MASS::sammon()` | `sammon` | Sammon の非線形写像 |
| `cluster::silhouette()` | `silhouette` | クラスタのシルエット幅 (各観測値の幅、最も近い他のクラスタ、要約) |
| `summary.ca()` | `caSummary` | 対応分析の要約 (固有値の表、行・列の質・慣性・相関・寄与) |
| `summary.manova()` | `manovaSummary` | 多変量分散分析の検定表 (Pillai・Wilks・Hotelling-Lawley・Roy) |
| `summary.princomp()` | `princompSummary` | `princomp` の当てはめの成分の重要度: 標準偏差、分散の割合、累積の割合。 |
| `varimax()` | `varimax` | 負荷量行列のバリマックス回転。 |

## 描画用のデータ (`rStats.js/plot`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `emmeans::emmip()` | `emmipData` | 交互作用プロットの描画用データ |
| `emmeans::plot.emmGrid()` | `emmPlotData` | 推定周辺平均と信頼区間の描画用データ |
| (R にない) | `acfPlotData` | 自己相関の図の描画用データ |
| (R にない) | `baujatPlotData` | Baujat の図の描画用のデータ: 各研究の Q への寄与と統合推定値への影響 |
| (R にない) | `biplotData` | 主成分のバイプロットの描画用データ |
| (R にない) | `blandAltmanPlotData` | blandAltman の結果から Bland-Altman プロットの描画用のデータ: 対の点、平均の差と一致の限界、その 3 つの信頼区間 |
| (R にない) | `boxplotData` | 箱ひげ図の描画用データ |
| (R にない) | `coefPlotData` | 係数と信頼区間の図の描画用データ |
| (R にない) | `coxphForestData` | Cox モデルのハザード比のフォレストの図 (survminer の ggforest) の描画用のデータ: 係数ごとのハザード比・限界・p 値と因子の基準水準の行 |
| (R にない) | `cumincPlotData` | 競合リスクの累積発生曲線の描画用データ |
| (R にない) | `cusumPlotData` | cusum の結果から CUSUM 管理図の描画用のデータ: 各群の上側・下側の累積和 (標準誤差の単位)、判定の境界 ±h とそれを越えた点 |
| (R にない) | `dendrogramData` | 樹形図の描画用データ |
| (R にない) | `densityPlotData` | カーネル密度曲線の描画用データ |
| (R にない) | `ecdfPlotData` | 経験分布関数の描画用データ |
| (R にない) | `ewmaPlotData` | ewma の結果から EWMA 管理図の描画用のデータ: 群の統計量、指数加重移動平均と各点の管理限界、中心、限界の外の平滑値 |
| (R にない) | `forecastPlotData` | 予測と予測区間の図の描画用データ |
| (R にない) | `forestPlotData` | メタ分析の forest plot の描画用データ |
| (R にない) | `funnelPlotData` | funnel plot の描画用データ (疑似信頼域・等高線) |
| (R にない) | `histPlotData` | ヒストグラムの描画用データ |
| (R にない) | `labbePlotData` | L'Abbé の図の描画用のデータ: 2 群の群ごとの値と点の大きさ、統合効果の線 |
| (R にない) | `lmDiagnosticsData` | 線形モデルの診断図 4 枚の描画用データ |
| (R にない) | `netgraphData` | ネットワーク・メタ分析の網目図の描画用データ |
| (R にない) | `ordinalProbData` | 順序のあるモデルのカテゴリの確率を 1 つの変数 (共変量または因子) に沿って並べた描画用のデータ。ほかの変数は `at` の値に固定し、clm では信頼帯つき |
| (R にない) | `predictionBandData` | 回帰直線と信頼帯・予測帯の描画用データ |
| (R にない) | `qccPlotData` | qcc の結果から Shewhart 管理図の描画用のデータ: 校正データと新しいデータの群の統計量、各群の中心線と管理限界、限界の外の点と連の違反の点 |
| (R にない) | `qqPlotData` | 正規 Q-Q プロットとその直線の描画用データ |
| (R にない) | `rocPlotData` | ROC 曲線の描画用データ |
| (R にない) | `survPlotData` | 生存曲線の描画用データ (段差・打ち切り印・信頼帯・リスク表) |
| (R にない) | `survTableData` | 生存曲線の下の表 (survminer のリスク表・累積事象・累積打ち切り): 層と時刻ごとの at risk、区間と累計の事象数・打ち切り数 |

## R のコード (`rStats.js/r-code`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| (R にない) | `rCode` | rStats.js の呼び出しと同じ計算をする R のコード。R の結果が違うときは、コードの代わりに理由 (rStats.js/r-code) |
| (R にない) | `ref` | rCode の引数の代わりに書く R の式 (データフレームや前の当てはめの名前) |

## Regression models (`rStats.js/regression`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `alias()` | `alias` | 線形モデルの係数の別名関係 (完全・部分)。 |
| `ordinal::anova.clm()` | `clmAnova` | 累積リンクモデルの逸脱度分析: 1 つの当てはめなら位置の項の Wald χ² 検定の I・II・III 型の表、複数なら母数の数の順の尤度比検定 |
| `MASS::anova.loglm()` | `loglmAnova` | 入れ子の対数線形モデルの尤度比検定 (飽和モデルとの比較つき) |
| `nnet::anova.multinom()` | `multinomAnova` | 入れ子の多項ロジスティック回帰の尤度比検定 |
| `MASS::anova.negbin()` | `glmNbAnova` | 入れ子の負の二項回帰の尤度比検定 (それぞれ theta を推定) |
| `anova.nls()` | `nlsAnova` | 入れ子の非線形回帰の当てはめどうしの F 検定 |
| `anova.polr()` | `polrAnova` | 入れ子の順序回帰の当てはめどうしの尤度比検定 |
| `anova.rq()` | `rqAnova` | 分位点回帰の Wald 検定 (入れ子の当てはめどうし、複数の τ での傾きの等しさ) |
| `anova()` | `geeAnova` | 一般化推定方程式の Wald 検定 (項を順に足す表と、入れ子の当てはめどうし) |
| `betareg::betareg()` | `betareg` | ベータ回帰 (0 と 1 の間の割合の回帰、精度 φ も回帰できる、最尤・バイアス補正・バイアス減少) |
| `BradleyTerry2::BTabilities()` | `btAbilities` | Bradley-Terry モデルの対象の能力と標準誤差 |
| `BradleyTerry2::BTm()` | `btm` | Bradley-Terry モデルによる一対比較 (対象の能力、対戦の共変量、対象の共変量と変量効果の PQL) |
| `ordinal::clm()` | `clm` | 累積リンクモデルの当てはめ: 比例オッズモデルと、logit・probit・cloglog・loglog・cauchit のリンク、構造のある閾値、名義効果、尺度効果による拡張 |
| `coef.glmnet()` | `glmnetCoef` | 罰則つき回帰の係数 (経路の外の λ は線形補間) |
| `ordinal::confint.clm()` | `clmConfint` | 累積リンクモデルの信頼区間: プロファイル尤度または Wald |
| `nnet::confint.multinom()` | `multinomConfint` | 多項ロジスティック回帰の係数の Wald 信頼区間 |
| `confint.nls()` | `nlsConfint` | 非線形回帰のパラメータのプロファイルまたは Wald の信頼区間 |
| `confint.polr()` | `polrConfint` | 順序回帰の傾きのプロファイル尤度または Wald の信頼区間 |
| `confint()` | `betaregConfint` | ベータ回帰の係数の Wald 信頼区間 |
| `stats4::confint()` | `mleConfint` | mle の当てはめの自由な母数のプロファイル尤度による信頼区間。 |
| `ordinal::convergence()` | `clmConvergence` | 累積リンクモデルの収束診断: 推定値、標準誤差、勾配、Newton の誤差、ヘッセ行列の固有値 |
| `BradleyTerry2::countsToBinomial()` | `countsToBinomial` | 勝敗の表から対象の組ごとの勝ち数を作る |
| `cv.glmnet()` | `cvGlmnet` | 罰則つき回帰の交差検証 (分割を与える foldid、lambda.min と lambda.1se) |
| `dummy.coef()` | `dummyCoef` | すべての水準に展開した係数。 |
| `geepack::geeglm()` | `geeglm` | 一般化推定方程式 (作業相関 independence・exchangeable・ar1・unstructured・userdefined・fixed、サンドイッチ分散) |
| `getInitial()` | `getInitial` | 自己開始の nls モデルの初期値 (その母数の最小二乗推定値)。 |
| `MASS::glm.nb()` | `glmNb` | 負の二項回帰の当てはめ (形状パラメータ theta を最尤法で推定。式とデータ、または行列) |
| `glmnet::glmnet()` | `glmnet` | 罰則つき一般化線形モデル (lasso・elastic net・ridge) の λ の経路 (gaussian・binomial・poisson・multinomial) |
| `line()` | `line` | Tukey の抵抗性直線 (外側の 3 分の 1 のメディアンを通る直線)。 |
| `loglin()` | `loglin` | 反復比例当てはめによる対数線形モデル (分割表の周辺を指定) |
| `MASS::loglm()` | `loglm` | 式で指定する対数線形モデル (loglin の前処理、データフレームの度数も受ける) |
| `stats4::mle()` | `mle` | 負の対数尤度を optim で最小にする最尤推定。 |
| `model.tables()` | `modelTables` | aov の効果または平均の表。 |
| `nnet::multinom()` | `multinom` | 多項ロジスティック回帰 (基準カテゴリに対するロジット) |
| `MASS::negative.binomial()` | `negativeBinomial` | 形状パラメータを既知とした負の二項の glm の family |
| `nls()` | `nls` | 非線形最小二乗法による回帰 (Gauss-Newton・部分線形の plinear・上下限つきの port、自己開始モデル) |
| `ordinal::nominal_test()` | `clmNominalTest` | 比例オッズの仮定の尤度比検定: 位置の式の各項を 1 つずつ名義の部分へ移す |
| `MASS::polr()` | `polr` | 累積リンクの順序ロジスティック回帰 (と probit・cloglog・loglog・cauchit) の最尤推定 |
| `betareg::predict.betareg()` | `betaregPredict` | ベータ回帰の予測 (平均・線形予測子・精度・分散・密度・分布関数・分位点) |
| `ordinal::predict.clm()` | `clmPredict` | 累積リンクモデルによる予測: カテゴリの確率・クラス・累積確率・線形予測子と、その標準誤差と信頼区間 |
| `predict.geeglm()` | `geePredict` | 一般化推定方程式の線形予測子と平均の予測 (新しいデータも) |
| `predict.glmnet()` | `glmnetPredict` | 罰則つき回帰の予測 (線形予測子・応答・クラス・非ゼロの係数) |
| `nnet::predict.multinom()` | `multinomPredict` | 多項ロジスティック回帰の予測 (確率とクラス) |
| `predict.nls()` | `nlsPredict` | 非線形回帰の当てはめによる、新しいデータでの予測 |
| `predict.polr()` | `polrPredict` | 順序回帰の当てはめによる、新しいデータの水準または各水準の確率の予測 |
| `quantreg::predict.rq()` | `rqPredict` | 分位点回帰の当てはめ値と新しいデータでの予測 |
| `predict.rq()` | `rqPredictInterval` | 分位点回帰の予測の信頼区間 (nid による none と、τ をずらした当てはめの direct) |
| `stats4::profile()` | `mleProfile` | mle の当てはめの自由な母数の尤度のプロファイル (R の格子)。 |
| `proj()` | `proj` | 線形モデルの項への応答の射影。 |
| `MASS::psi.bisquare()` | `psiBisquare` | Tukey の bisquare の psi 関数 (重み・値・微分) |
| `MASS::psi.hampel()` | `psiHampel` | Hampel の 3 段の psi 関数 (重み・値・微分) |
| `MASS::psi.huber()` | `psiHuber` | Huber の psi 関数 (重み・値・微分) |
| `geepack::QIC()` | `geeQIC` | 一般化推定方程式の QIC・QICu・準尤度・CIC |
| `qvcalc::qvcalc()` | `qvcalc` | 準分散 (基準に依らない比較のための準標準誤差) |
| `replications()` | `replications` | 因子の項の繰り返し数。 |
| `betareg::residuals.betareg()` | `betaregResiduals` | ベータ回帰の残差 (quantile・deviance・pearson・response・weighted・sweighted・sweighted2) |
| `MASS::residuals.loglm()` | `loglmResiduals` | 対数線形モデルの残差 (deviance・pearson・response) |
| `MASS::rlm()` | `rlm` | M 推定と MM 推定によるロバストな線形回帰 (反復重み付き最小二乗法) |
| `quantreg::rq()` | `rq` | 分位点回帰 (Barrodale-Roberts の単体法 br と内点法 fn、複数の τ、重み) |
| `ordinal::scale_test()` | `clmScaleTest` | 尺度効果の尤度比検定: 位置の式の各項を 1 つずつ尺度の部分へ足す |
| `se.contrast()` | `seContrast` | 観測の対比の標準誤差。 |
| `simulate.lm()` | `simulateGlm` | 一般化線形モデルの当てはめからシミュレートした応答 (gaussian・poisson・binomial・負の二項) |
| `simulate.lm()` | `simulateLm` | 線形モデルの当てはめからシミュレートした応答 |
| `ordinal::slice.clm()` | `clmSlice` | 累積リンクモデルの対数尤度のスライス: 2 次近似つき |
| `SSasymp()` | `SSasymp` | 漸近回帰のモデルとその勾配。 |
| `SSasympOff()` | `SSasympOff` | ずれのある漸近回帰のモデルとその勾配。 |
| `SSasympOrig()` | `SSasympOrig` | 原点を通る漸近回帰のモデルとその勾配。 |
| `SSbiexp()` | `SSbiexp` | 2 つの指数の和のモデルとその勾配。 |
| `SSfol()` | `SSfol` | 1 次のコンパートメントモデルとその勾配。 |
| `SSfpl()` | `SSfpl` | 4 母数のロジスティックのモデルとその勾配。 |
| `SSgompertz()` | `SSgompertz` | Gompertz のモデルとその勾配。 |
| `SSlogis()` | `SSlogis` | ロジスティックのモデルとその勾配。 |
| `SSmicmen()` | `SSmicmen` | Michaelis-Menten のモデルとその勾配。 |
| `SSweibull()` | `SSweibull` | Weibull の成長のモデルとその勾配。 |
| `betareg::summary.betareg()` | `betaregSummary` | ベータ回帰の要約 (平均と精度の係数の Wald 検定) |
| `ordinal::summary.clm()` | `clmSummary` | 累積リンクモデルの要約: 推定値・標準誤差・Wald の z 統計量・p 値 (R の `coef(summary(fit))`) |
| `summary.geeglm()` | `geeSummary` | 一般化推定方程式の係数・相関・尺度の要約 |
| `nnet::summary.multinom()` | `multinomSummary` | 多項ロジスティック回帰の Wald 検定・オッズ比・擬似 R² |
| `summary.nls()` | `nlsSummary` | 非線形回帰のパラメータの推定値・標準誤差・t 値の表と残差の標準偏差 |
| `summary.polr()` | `polrSummary` | 順序回帰の傾きとカットポイントの推定値・標準誤差・t 値の表 |
| `summary.rlm()` | `rlmSummary` | ロバスト回帰の係数の推定値・標準誤差・t 値の表と残差の尺度 |
| `summary.rq()` | `rqSummary` | 分位点回帰の係数の要約 (順位検定の反転による区間 rank と、局所の疎さによるサンドイッチの nid) |
| `AER::summary.tobit()` | `tobitSummary` | Tobit 回帰の要約 (Wald の表・尺度・回帰の Wald 検定) |
| `stats4::summary()` | `mleSummary` | mle の当てはめの係数表: 自由な母数の推定値と標準誤差、-2 logLik。 |
| `MASS::theta.md()` | `thetaMd` | 逸脱度が残差の自由度に等しくなる theta の推定 |
| `MASS::theta.ml()` | `thetaMl` | 与えた平均に対する負の二項の形状パラメータ theta の最尤推定 (標準誤差つき) |
| `MASS::theta.mm()` | `thetaMm` | Pearson 統計量が残差の自由度に等しくなる theta のモーメント推定 |
| `AER::tobit()` | `tobit` | Tobit 回帰 (下限・上限で打ち切られた応答の回帰、survreg の上に作る) |
| `ordinal::vcov.clm()` | `clmVcov` | 累積リンクモデルの推定値の共分散 |
| `nnet::vcov.multinom()` | `multinomVcov` | 多項ロジスティック回帰の係数の分散行列 |
| `vcov.nls()` | `nlsVcov` | 非線形回帰のパラメータの共分散行列 |
| `vcov.polr()` | `polrVcov` | 順序回帰の傾きとカットポイントの共分散行列 (観測情報量から) |
| `vcov.rlm()` | `rlmVcov` | ロバスト回帰の係数の共分散行列 (Huber の有限標本の補正つき) |
| `vcov()` | `geeVcov` | 一般化推定方程式の係数のサンドイッチ共分散行列 |
| `qvcalc::worstErrors()` | `worstErrors` | 準標準誤差の、すべての対比での最悪の相対誤差 |

## 平滑化 (`rStats.js/smoothing`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `anova.loess()` | `anovaLoess` | 同じデータの入れ子の loess の当てはめを比べる。 |
| `splines::backSpline()` | `backSpline` | 単調なスプラインの逆関数。 |
| `splines::bs()` | `bs` | 区分多項式の B スプライン基底。 |
| `splines::interpSpline()` | `interpSpline` | 自然 3 次の補間スプライン。 |
| `isoreg()` | `isoreg` | プール隣接違反者法による単調 (増加) 最小二乗回帰。 |
| `ksmooth()` | `ksmooth` | 格子の点での Nadaraya-Watson のカーネル回帰。 |
| `loess.smooth()` | `loessSmooth` | x の範囲の等間隔の点での loess の曲線 (R の scatter.smooth の曲線)。 |
| `loess()` | `loess` | 局所多項式回帰 (LOESS)。 |
| `lowess()` | `lowess` | 局所重みつき回帰による平滑化 |
| `.nknots.smspl()` | `nknotsSmspl` | smooth.spline が n 個の異なる x に使う内側の節点の数。 |
| `splines::ns()` | `ns` | 自然 3 次スプラインの基底。 |
| `splines::periodicSpline()` | `periodicSpline` | 周期的な補間スプライン。 |
| `splines::polySpline()` | `polySpline` | スプラインの多項式表現。 |
| `ppr()` | `ppr` | 射影追跡回帰 (Friedman の SMART。R とはおおまかに一致)。 |
| `predict.loess()` | `predictLoess` | loess の当てはめの新しい点での予測。 |
| `predict.ppr()` | `pprPredict` | ppr の当てはめの予測。 |
| `predict.smooth.spline()` | `predictSmoothSpline` | 平滑化スプラインの新しい x での値 (または導関数)。 |
| `predict()` | `predictBasis` | 当てはめた結び目による新しい x での基底。 |
| `predict()` | `predictSpline` | スプラインの値と導関数。 |
| `runmed()` | `runmed` | 奇数の幅 k の移動中央値と Tukey の端の規則。 |
| `smooth.spline()` | `smoothSpline` | 3 次の平滑化スプライン。 |
| `smooth()` | `tukeySmooth` | Tukey の移動中央値による平滑 (3RS3R・3RSS・3RSR・3R・3・S) と twicing。 |
| `smoothEnds()` | `smoothEnds` | 移動中央値の平滑の端を、小さくなる奇数の窓の中央値と Tukey の端点の規則で平滑する。 |
| `splines::splineDesign()` | `splineDesign` | 任意の結び目の B スプラインの計画行列。 |
| `splines::splineKnots()` | `splineKnots` | スプラインの結び目。 |
| `splines::splineOrder()` | `splineOrder` | スプラインの階数。 |
| `supsmu()` | `supsmu` | Friedman のスーパースムーザー |

## 時系列解析 (`rStats.js/timeseries`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `forecast::accuracy()` | `accuracy` | 時系列予測の精度指標 |
| `stats::acf()` | `acf` | 自己相関・自己共分散・偏自己相関 |
| `acf2AR()` | `acf2Ar` | 自己相関の列から Yule-Walker 方程式で求める AR 係数。 |
| `tseries::adf.test()` | `adfTest` | 拡張 Dickey-Fuller 検定 |
| `ar()` | `ar` | 自己回帰モデルの当てはめ |
| `arima.sim()` | `arimaSim` | ARIMA 過程の模擬 (R と同じ乱数の流れ)。 |
| `arima()` | `arima` | ARIMA モデルの当てはめ |
| `forecast::Arima()` | `forecastArima` | Box-Cox 変換とドリフトを用いた ARIMA モデルの当てはめ |
| `arima0()` | `arima0` | 差分系列の最尤法による ARIMA モデルの当てはめ |
| `forecast::arimaorder()` | `arimaorder` | ARIMA モデルの次数と周期 |
| `ARMAacf()` | `armaAcf` | ARMA 過程の理論的な自己相関と偏自己相関。 |
| `ARMAtoMA()` | `armaToMa` | ARMA 過程の無限 MA 表現の重み。 |
| `forecast::auto.arima()` | `autoArima` | 自動 ARIMA モデルの選択と当てはめ |
| `bandwidth.kernel()` | `bandwidthKernel` | 平滑化の核の帯域幅。 |
| `forecast::bizdays()` | `bizdays` | 各月・四半期の営業日数 |
| `Box.test()` | `boxTest` | Box-Pierce 検定・Ljung-Box 検定 |
| `forecast::BoxCox.lambda()` | `boxCoxLambda` | Box-Cox 変換の lambda の選択 |
| `forecast::BoxCox()` | `boxCox` | Box-Cox 変換 |
| `stats::ccf()` | `ccf` | 2 つの系列の相互相関・相互共分散 |
| `forecast::checkresiduals()` | `checkresiduals` | モデル残差の Ljung-Box 検定 |
| `convolve()` | `convolve` | fft による畳み込みと相関 (circular・open・filter)。 |
| `cpgram()` | `cpgram` | 累積ピリオドグラムと白色雑音の 95% の帯 (描く数値)。 |
| `forecast::croston()` | `croston` | 間欠需要に対する Croston 法 |
| `forecast::CV()` | `cvLm` | 線形モデルの交差検証と情報量規準 |
| `decompose()` | `decompose` | 移動平均による古典的季節分解 |
| `df.kernel()` | `dfKernel` | 平滑化の核の等価自由度。 |
| `diffinv()` | `diffinv` | 差分の逆演算 |
| `forecast::dm.test()` | `dmTest` | Diebold-Mariano 検定 |
| `forecast::easter()` | `easter` | 月・四半期ごとのイースター休暇日数 |
| `forecast::ets()` | `ets` | 指数平滑状態空間モデルの選択と当てはめ |
| `fft()` | `fft` | 任意の長さの離散フーリエ変換。 |
| `filter()` | `tsFilter` | 時系列の線形フィルタリング |
| `forecast::findfrequency()` | `findfrequency` | 時系列の卓越周期の推定 |
| `forecast::forecast()` | `forecast` | 時系列・モデルからの予測 |
| `forecast::forecast()` | `forecastEts` | ETS モデルによる予測と予測区間 |
| `forecast::forecast()` | `forecastFromArima` | ARIMA モデルによる予測と予測区間 |
| `forecast::forecast()` | `forecastStlm` | STLM モデルによる予測 |
| `forecast::fourier()` | `fourier` | 時系列の Fourier 項 |
| `forecast::holt()` | `holt` | Holt の線形トレンド法 |
| `HoltWinters()` | `holtWinters` | Holt-Winters 指数平滑化 |
| `forecast::hw()` | `hw` | Holt-Winters 季節法 |
| `forecast::InvBoxCox()` | `invBoxCox` | 逆 Box-Cox 変換 |
| `tseries::jarque.bera.test()` | `jarqueBeraTest` | Jarque-Bera 正規性検定 |
| `KalmanForecast()` | `kalmanForecast` | 状態空間モデルからの予測。 |
| `KalmanLike()` | `kalmanLike` | 状態空間モデルの Kalman フィルタによる尤度。 |
| `KalmanRun()` | `kalmanRun` | Kalman フィルタの実行 (尤度・標準化したイノベーション・フィルタした状態)。 |
| `KalmanSmooth()` | `kalmanSmooth` | 固定区間の平滑化した状態とその分散。 |
| `kernapply()` | `kernapply` | 系列を核で平滑化する。核どうしの畳み込みも。 |
| `kernel()` | `kernel` | 平滑化の核 (Daniell・修正 Daniell・Dirichlet・Fejer、または係数)。 |
| `tseries::kpss.test()` | `kpssTest` | KPSS 検定 |
| `forecast::ma()` | `ma` | 移動平均による平滑化 |
| `makeARIMA()` | `makeArima` | ARIMA モデルの状態空間表現。 |
| `forecast::meanf()` | `meanf` | 平均による時系列予測 |
| `forecast::monthdays()` | `monthdays` | 各月・四半期の日数 |
| `forecast::mstl()` | `mstl` | 多重季節性の STL 分解 |
| `mvfft()` | `mvfft` | 列ごとの離散フーリエ変換。 |
| `imputeTS::na_kalman()` | `naKalman` | 時系列の欠測値をカルマン平滑化で補完 |
| `forecast::na.interp()` | `naInterp` | 時系列の欠測値補間 |
| `forecast::naive()` | `naive` | ナイーブ予測 |
| `forecast::ndiffs()` | `ndiffs` | 定常性に必要な 1 階差分の回数 |
| `nextn()` | `nextn` | 与えた因数の冪の積で n 以上の最小の整数。 |
| `forecast::nsdiffs()` | `nsdiffs` | 必要な季節差分の回数 |
| `forecast::ocsb.test()` | `ocsbTest` | 季節単位根に対する OCSB 検定 |
| `stats::pacf()` | `pacf` | 偏自己相関 |
| `tseries::po.test()` | `poTest` | Phillips-Ouliaris 共和分検定 |
| `tseries::pp.test()` | `ppTest` | Phillips-Perron 検定 |
| `predict.Arima()` | `predictArima` | ARIMA モデルの Kalman フィルタ予測 |
| `predict()` | `predictAr` | 自己回帰モデルの予測 |
| `predict()` | `predictHoltWinters` | Holt-Winters モデルの予測と区間 |
| `forecast::remainder()` | `remainder` | 時系列分解の残差成分 |
| `tseries::runs.test()` | `runsTest` | Wald-Wolfowitz ラン検定 |
| `forecast::rwf()` | `rwf` | ランダムウォーク予測 |
| `forecast::seasadj()` | `seasadj` | 季節調整済み系列 |
| `forecast::seasonal()` | `seasonalComponent` | 時系列分解の季節成分 |
| `forecast::seasonaldummy()` | `seasonaldummy` | 季節ダミー変数 |
| `forecast::ses()` | `ses` | 単純指数平滑法 |
| `forecast::snaive()` | `snaive` | 季節ナイーブ予測 |
| `spec.ar()` | `specAr` | 自己回帰スペクトル |
| `spec.pgram()` | `specPgram` | (平滑化した) ピリオドグラムによるスペクトル密度。複数の系列のコヒーレンスと位相も。 |
| `spec.taper()` | `specTaper` | 分割コサインベルのテーパー。 |
| `spectrum()` | `spectrum` | ピリオドグラムまたは AR の当てはめによるスペクトル密度。 |
| `stl()` | `stl` | loess による季節・トレンド分解 |
| `forecast::stlf()` | `stlf` | STL と ETS による予測 |
| `forecast::stlm()` | `stlm` | 季節調整済み系列に対するモデルを用いた STL 分解 |
| `StructTS()` | `structTS` | 基本構造時系列モデルの最尤推定。 |
| `supsmu()` | `supsmu` | Friedman のスーパースムーザー |
| `tseries::terasvirta.test()` | `terasvirtaTest` | Teraesvirta ニューラルネットワーク検定 |
| `forecast::thetaf()` | `thetaf` | theta 法による時系列予測 |
| `forecast::trendcycle()` | `trendcycle` | 時系列分解のトレンド・周期成分 |
| `forecast::tsclean()` | `tsclean` | 欠測値補間と外れ値置換による時系列のクリーニング |
| `forecast::tsCV()` | `tsCV` | 時系列の交差検証 |
| `tsdiag()` | `tsdiag` | 時系列の当てはめの診断 (標準化残差・自己相関・Ljung-Box の p 値) の数値。 |
| `forecast::tslm()` | `tslm` | トレンドと季節ダミー変数による線形回帰 |
| `forecast::tsoutliers()` | `tsoutliers` | 時系列の外れ値検出と置換 |
| `tsSmooth()` | `tsSmooth` | 構造時系列モデルの平滑化した状態。 |
| `tseries::white.test()` | `whiteTest` | White ニューラルネットワーク検定 |
| (R にない) | `easterSunday` | イースターの日曜日 |
| (R にない) | `kernelCoefficients` | 平滑化の核の -m..m の係数。 |
| (R にない) | `kernelValue` | 平滑化の核の係数 k[i]。 |
| (R にない) | `kpssPValue` | KPSS 表による p 値の補間 |
| (R にない) | `kpssStatistic` | KPSS 検定統計量 |
| (R にない) | `minRootModulus` | 多項式の根の最小絶対値 |
| (R にない) | `ocsbCritical` | OCSB 検定の臨界値 |

## 特殊関数 (`rStats.js/special`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `besselI()` | `besselI` | 第 1 種変形 Bessel 関数 |
| `besselJ()` | `besselJ` | 第 1 種 Bessel 関数 |
| `besselK()` | `besselK` | 第 2 種変形 Bessel 関数 |
| `besselY()` | `besselY` | 第 2 種 Bessel 関数 |
| `beta()` | `beta` | ベータ関数 B(a, b) |
| `choose()` | `choose` | 二項係数 |
| `digamma()` | `digamma` | ディガンマ関数 (`lgamma` の導関数) |
| `pracma::erfcinv()` | `erfcinv` | 相補誤差関数の逆関数: erfc(x) = z となる x (0 <= z <= 2) |
| `pracma::erfinv()` | `erfinv` | 誤差関数の逆関数: erf(x) = y となる x (-1 <= y <= 1) |
| `factorial()` | `factorial` | 階乗 |
| `gamma()` | `gamma` | ガンマ関数 |
| `pracma::gammainc()` | `gammainc` | 正則化しない不完全ガンマ関数 gamma(a, x) と Gamma(a, x)、およびそれらの対数 |
| `lbeta()` | `lbeta` | ベータ関数の絶対値の自然対数 log\|B(a, b)\| |
| `lchoose()` | `lchoose` | 二項係数の絶対値の対数 |
| `lfactorial()` | `lfactorial` | 階乗の対数 |
| `lgamma()` | `lgamma` | ガンマ関数の絶対値の自然対数 log\|Gamma(x)\| |
| `psigamma()` | `psigamma` | ポリガンマ関数 (`digamma` の `deriv` 階導関数) |
| `trigamma()` | `trigamma` | トリガンマ関数 (`lgamma` の 2 階導関数) |
| (R にない) | `erf` | 誤差関数 erf(x) = 2 / sqrt(pi) * (exp(-t^2) の 0 から x までの積分) |
| (R にない) | `erfc` | 相補誤差関数 erfc(x) = 1 - erf(x) (上側の裾でも正確) |
| (R にない) | `lgamma1p` | lgamma(1 + x) = log\|Gamma(1 + x)\| (値が 0 に近くなる x = 0 と x = 1 の付近でも正確) |
| (R にない) | `log1mexp` | x >= 0 での log(1 - exp(-x)) (x が小さくても大きくても正確、引数の符号に注意) |
| (R にない) | `log1pexp` | log(1 + exp(x)) (x が大きくてもオーバーフローせず、絶対値の大きな負の x でも正確) |
| (R にない) | `log1pmx` | log(1 + x) - x (log1p(x) - x では桁落ちする小さな \|x\| でも正確) |
| (R にない) | `perm` | n 個から k 個を選ぶ順列の数 n! / (n - k)! (実数 n >= 0 に対しては Gamma(n + 1) / Gamma(n - k + 1) として定義) |

## 確率分布と乱数 (`rStats.js/distributions`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `dbeta()` | `dbeta` | ベータ分布の密度関数 |
| `dbinom()` | `dbinom` | 二項分布の確率関数 |
| `dcauchy()` | `dcauchy` | コーシー分布の密度関数 |
| `dchisq()` | `dchisq` | カイ二乗分布の密度関数 |
| `dexp()` | `dexp` | 指数分布の密度関数 |
| `df()` | `df` | F 分布の密度関数 |
| `dgamma()` | `dgamma` | ガンマ分布の密度関数 |
| `dgeom()` | `dgeom` | 幾何分布の確率関数 |
| `dhyper()` | `dhyper` | 超幾何分布の確率関数 |
| `extraDistr::dinvgamma()` | `dinvgamma` | 逆ガンマ分布の密度関数 |
| `extraDistr::dkumar()` | `dkumar` | Kumaraswamy 分布の密度関数 |
| `extraDistr::dlaplace()` | `dlaplace` | Laplace 分布の密度関数 |
| `dlnorm()` | `dlnorm` | 対数正規分布の密度関数 |
| `dlogis()` | `dlogis` | ロジスティック分布の密度関数 |
| `dmultinom()` | `dmultinom` | 多項分布の確率関数 |
| `dnbinom()` | `dnbinom` | 負の二項分布の確率関数 |
| `dnorm()` | `dnorm` | 正規分布の密度関数 |
| `extraDistr::dpareto()` | `dpareto` | Pareto 分布の密度関数 |
| `dpois()` | `dpois` | ポアソン分布の確率関数 |
| `dsignrank()` | `dsignrank` | Wilcoxon の符号付き順位統計量の分布の確率関数 |
| `dt()` | `dt` | t 分布の密度関数 |
| `extraDistr::dtriang()` | `dtriang` | 三角分布の密度関数 |
| `dunif()` | `dunif` | 一様分布の密度関数 |
| `dweibull()` | `dweibull` | ワイブル分布の密度関数 |
| `dwilcox()` | `dwilcox` | Wilcoxon の順位和統計量の分布の確率関数 |
| `MASS::mvrnorm()` | `mvrnorm` | 多変量正規分布の乱数 |
| `parallel::nextRNGStream()` | `nextRNGStream` | L'Ecuyer-CMRG の次のストリームの開始状態: 状態を 2^127 ステップ進めたもの |
| `parallel::nextRNGSubStream()` | `nextRNGSubStream` | L'Ecuyer-CMRG の次のサブストリームの開始状態: 状態を 2^76 ステップ進めたもの |
| `pbeta()` | `pbeta` | ベータ分布の分布関数 |
| `pbinom()` | `pbinom` | 二項分布の分布関数 |
| `pbirthday()` | `pbirthday` | n 人のうち `coincident` 人以上が `classes` 個の等確率の分類の同じものに入る確率 (誕生日問題)。 |
| `pcauchy()` | `pcauchy` | コーシー分布の分布関数 |
| `pchisq()` | `pchisq` | カイ二乗分布の分布関数 |
| `pexp()` | `pexp` | 指数分布の分布関数 |
| `pf()` | `pf` | F 分布の分布関数 |
| `pgamma()` | `pgamma` | ガンマ分布の分布関数 |
| `pgeom()` | `pgeom` | 幾何分布の分布関数 |
| `phyper()` | `phyper` | 超幾何分布の分布関数 |
| `extraDistr::pinvgamma()` | `pinvgamma` | 逆ガンマ分布の分布関数 |
| `extraDistr::pkumar()` | `pkumar` | Kumaraswamy 分布の分布関数 |
| `extraDistr::plaplace()` | `plaplace` | Laplace 分布の分布関数 |
| `plnorm()` | `plnorm` | 対数正規分布の分布関数 |
| `plogis()` | `plogis` | ロジスティック分布の分布関数 |
| `mvtnorm::pmvnorm()` | `pbvnorm` | 相関 `rho` の標準 2 変量正規分布に従う (X, Y) が長方形 `lower ≤ (X, Y) ≤ upper` に入る確率 |
| `mvtnorm::pmvnorm()` | `pmvnorm` | 多変量正規分布の矩形の確率 |
| `mvtnorm::pmvt()` | `pmvt` | 多変量 t 分布の矩形の確率 |
| `pnbinom()` | `pnbinom` | 負の二項分布の分布関数 |
| `pnorm()` | `pnorm` | 正規分布の分布関数 |
| `extraDistr::ppareto()` | `ppareto` | Pareto 分布の分布関数 |
| `ppois()` | `ppois` | ポアソン分布の分布関数 |
| `psignrank()` | `psignrank` | Wilcoxon の符号付き順位統計量の分布の分布関数 |
| `psmirnov()` | `psmirnov` | 大きさ m と n の 2 標本の Smirnov 統計量の分布関数: P(D < q) (`lowerTail: false` で P(D >= q))。 |
| `pt()` | `pt` | t 分布の分布関数 |
| `extraDistr::ptriang()` | `ptriang` | 三角分布の分布関数 |
| `ptukey()` | `ptukey` | スチューデント化された範囲の分布の分布関数 |
| `punif()` | `punif` | 一様分布の分布関数 |
| `pweibull()` | `pweibull` | ワイブル分布の分布関数 |
| `pwilcox()` | `pwilcox` | Wilcoxon の順位和統計量の分布の分布関数 |
| `qbeta()` | `qbeta` | ベータ分布の分位点関数 |
| `qbinom()` | `qbinom` | 二項分布の分位点関数 |
| `qbirthday()` | `qbirthday` | `coincident` 人以上が `classes` 個の等確率の分類の 1 つを共有する確率が `prob` 以上となる最小の人数。 |
| `qcauchy()` | `qcauchy` | コーシー分布の分位点関数 |
| `qchisq()` | `qchisq` | カイ二乗分布の分位点関数 |
| `qexp()` | `qexp` | 指数分布の分位点関数 |
| `qf()` | `qf` | F 分布の分位点関数 |
| `qgamma()` | `qgamma` | ガンマ分布の分位点関数 |
| `qgeom()` | `qgeom` | 幾何分布の分位点関数 |
| `qhyper()` | `qhyper` | 超幾何分布の分位点関数 |
| `extraDistr::qinvgamma()` | `qinvgamma` | 逆ガンマ分布の分位点関数 |
| `extraDistr::qkumar()` | `qkumar` | Kumaraswamy 分布の分位点関数 |
| `extraDistr::qlaplace()` | `qlaplace` | Laplace 分布の分位点関数 |
| `qlnorm()` | `qlnorm` | 対数正規分布の分位点関数 |
| `qlogis()` | `qlogis` | ロジスティック分布の分位点関数 |
| `mvtnorm::qmvnorm()` | `qmvnorm` | 多変量正規分布の等座標の分位点 |
| `mvtnorm::qmvt()` | `qmvt` | 多変量 t 分布の等座標の分位点 |
| `qnbinom()` | `qnbinom` | 負の二項分布の分位点関数 |
| `qnorm()` | `qnorm` | 正規分布の分位点関数 |
| `extraDistr::qpareto()` | `qpareto` | Pareto 分布の分位点関数 |
| `qpois()` | `qpois` | ポアソン分布の分位点関数 |
| `qsignrank()` | `qsignrank` | Wilcoxon の符号付き順位統計量の分布の分位点関数 |
| `qsmirnov()` | `qsmirnov` | 正確な 2 標本 Smirnov 統計量の分位点関数。R の定義どおり `psmirnov` の下側の逆: P(D < q) >= p となる台の最小の値 q。 |
| `qt()` | `qt` | t 分布の分位点関数 |
| `extraDistr::qtriang()` | `qtriang` | 三角分布の分位点関数 |
| `qtukey()` | `qtukey` | スチューデント化された範囲の分布の分位点関数 |
| `qunif()` | `qunif` | 一様分布の分位点関数 |
| `qweibull()` | `qweibull` | ワイブル分布の分位点関数 |
| `qwilcox()` | `qwilcox` | Wilcoxon の順位和統計量の分布の分位点関数 |
| `r2dtable()` | `r2dtable` | 行和と列和を与えた 2 元分割表の乱数 |
| `.Random.seed` | `getRandomSeed` | 現在の乱数生成器の状態のコピー (R で `.Random.seed` を読むのに当たる) |
| `.Random.seed` | `setRandomSeed` | 乱数生成器の状態の復元 (種類も含む、R で `.Random.seed` に代入するのに当たる) |
| `rbeta()` | `rbeta` | ベータ分布の乱数 |
| `rbinom()` | `rbinom` | 二項分布の乱数 |
| `rcauchy()` | `rcauchy` | コーシー分布の乱数 |
| `rchisq()` | `rchisq` | カイ二乗分布の乱数 |
| `rexp()` | `rexp` | 指数分布の乱数 |
| `rf()` | `rf` | F 分布の乱数 |
| `rgamma()` | `rgamma` | ガンマ分布の乱数 |
| `rgeom()` | `rgeom` | 幾何分布の乱数 |
| `rhyper()` | `rhyper` | 超幾何分布の乱数 |
| `extraDistr::rinvgamma()` | `rinvgamma` | 逆ガンマ分布の乱数 |
| `extraDistr::rkumar()` | `rkumar` | Kumaraswamy 分布の乱数 |
| `extraDistr::rlaplace()` | `rlaplace` | Laplace 分布の乱数 |
| `rlnorm()` | `rlnorm` | 対数正規分布の乱数 |
| `rlogis()` | `rlogis` | ロジスティック分布の乱数 |
| `rmultinom()` | `rmultinom` | 多項分布の乱数ベクトル |
| `rnbinom()` | `rnbinom` | 負の二項分布の乱数 |
| `MASS::rnegbin()` | `rnegbin` | MASS と同じように作る負の二項分布の乱数 (Gamma 分布に従う平均をもつ Poisson 変量) |
| `RNGkind()` | `RNGkind` | 乱数生成の種類の取得と変更 |
| `rnorm()` | `rnorm` | 正規分布の乱数 |
| `extraDistr::rpareto()` | `rpareto` | Pareto 分布の乱数 |
| `rpois()` | `rpois` | ポアソン分布の乱数 |
| `rsignrank()` | `rsignrank` | Wilcoxon の符号付き順位統計量の分布の乱数 |
| `rsmirnov()` | `rsmirnov` | 帰無仮説のもとでの 2 標本 Smirnov 統計量の乱数 (合併したデータ `z` で同順位も)。 |
| `rt()` | `rt` | Student の t 分布の乱数 |
| `extraDistr::rtriang()` | `rtriang` | 三角分布の乱数 |
| `runif()` | `runif` | 一様分布の乱数 |
| `rweibull()` | `rweibull` | ワイブル分布の乱数 |
| `rwilcox()` | `rwilcox` | Wilcoxon の順位和統計量の分布の乱数 |
| `rWishart()` | `rWishart` | Wishart 分布 W_p(Sigma, df) からの乱数行列。 |
| `sample.int()` | `sampleInt` | `0..n-1` の整数からの無作為抽出 |
| `sample()` | `sample` | 配列の要素からの無作為抽出 |
| `set.seed()` | `setSeed` | 乱数生成器のシードの設定 |
| (R にない) | `darcsine` | (a, b) 上の逆正弦分布の密度関数 f(x) = 1 / (pi sqrt((x - a)(b - x))) |
| (R にない) | `distSummary` | d/p/q/r 関数の名前とパラメータで指定した分布の平均、分散、標準偏差、中央値、最頻値、歪度、超過尖度 |
| (R にない) | `parcsine` | (a, b) 上の逆正弦分布の分布関数 |
| (R にない) | `qarcsine` | (a, b) 上の逆正弦分布の分位点関数 |
| (R にない) | `rarcsine` | (a, b) 上の逆正弦分布の乱数 (逆関数法による) |
| (R にない) | `setWarningHandler` | R の警告を受け取る関数の設定 (前の関数を返す) |

## 検定とモデル (`rStats.js/tests`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `nortest::ad.test()` | `adTest` | Anderson-Darling の正規性検定 |
| `add1()` | `add1` | 項を 1 つずつ加えたモデルの比較 (lm と glm) |
| `psych::alpha()` | `cronbachAlpha` | 項目群の Cronbach の α、標準化 α、Guttman の λ6、項目間相関の平均、各項目を除いたときの α |
| `anova()` | `anova` | 式から当てはめた線形モデルの分散分析 |
| `car::Anova()` | `Anova` | 線形モデルの項の Type II または Type III の検定 |
| `anova()` | `glmAnova` | 1 つの `glm` の当てはめ、または同じデータへの複数の当てはめ (`anova(fit1, fit2, ...)`) の逸脱度分析 |
| `ansari.test()` | `ansariTest` | 2 標本の尺度の違いについての Ansari-Bradley 検定 |
| `afex::aov_ez()` | `aovEz` | long のデータからの反復測定・被験者間・混合計画の分散分析 |
| `aov()` | `aov` | 分散分析 |
| `pROC::auc()` | `auc` | ROC 曲線の下の面積、または 2 つの特異度 (感度) の間の部分面積 |
| `bartlett.test()` | `bartlettTest` | 複数の正規標本の分散が等しいことについての Bartlett 検定 |
| `meta::baujat()` | `baujat` | Baujat プロットの座標 |
| `binom.test()` | `binomTest` | ベルヌーイ試行の成功確率についての単純帰無仮説の正確検定 |
| `DescTools::BinomCI()` | `binomCI` | 二項比率 x/n の信頼区間 |
| `DescTools::BinomDiffCI()` | `binomDiffCI` | 独立な 2 つの比率 x1/n1 と x2/n2 の差 p1 - p2 の信頼区間 |
| `DescTools::BinomRatioCI()` | `binomRatioCI` | 独立な 2 つの比率 x1/n1 と x2/n2 の比 p1/p2 の信頼区間 |
| `BlandAltmanLeh::bland.altman.stats()` | `blandAltman` | 2 つの測定法の Bland-Altman 分析: 差の平均、一致の限界とそれらの信頼区間 |
| `TOSTER::boot_t_TOST()` | `bootTTOST` | t 統計量のブートストラップによる同等性検定 (TOST) と最小効果検定 (1 標本、2 標本、対応のある標本) |
| `lawstat::brunner.munzel.test()` | `brunnerMunzelTest` | 2 標本の相対効果 P(X < Y) + P(X = Y)/2 が 1/2 であることについての Brunner-Munzel 検定 (等分散も分布の形が同じことも仮定しない) |
| `chisq.test()` | `chisqTest` | Pearson のカイ二乗検定 |
| `pROC::ci.auc()` | `ciAuc` | ROC 曲線の下の面積の信頼区間 (DeLong の方法またはブートストラップ) |
| `pROC::ci.coords()` | `ciCoords` | ROC 曲線の座標 (閾値ごと、最良の閾値) のブートストラップ信頼区間 |
| `pROC::ci.se()` | `ciSe` | ROC 曲線の、与えた特異度における感度のブートストラップ信頼区間 |
| `pROC::ci.sp()` | `ciSp` | ROC 曲線の、与えた感度における特異度のブートストラップ信頼区間 |
| `pROC::ci.thresholds()` | `ciThresholds` | ROC 曲線の、与えた閾値における特異度と感度のブートストラップ信頼区間 |
| `survival::clogit()` | `clogit` | 条件付きロジスティック回帰 (マッチした組) |
| `DescTools::CochranQTest()` | `cochranQTest` | 反復のない完全ブロック計画での 2 値応答に対する Cochran の Q 検定 |
| `lmtest::coefci()` | `coefci` | 与えた共分散行列による `lm` または `glm` の当てはめの係数の信頼区間 |
| `lmtest::coeftest()` | `coeftest` | 与えた共分散行列による `lm` または `glm` の当てはめの係数の検定 |
| `pwr::cohen.ES()` | `cohenES` | Cohen による効果量の慣用値 |
| `effectsize::cohens_d()` | `cohensD` | Cohen の d: 2 標本、対応のある標本、または 1 標本と `mu` の平均の差を標準化した値と、非心 t 分布による信頼区間 |
| `timeROC::compare()` | `timeROCCompare` | 同じ対象で測った 2 つのマーカーの時間依存 AUC の比較 (時点ごとの p 値と多重性を調整した p 値) |
| `survival::concordance()` | `concordance` | 生存時間とスコアの一致度、または Cox の当てはめの線形予測子の一致度: 組の数、分散、標準誤差 |
| `timeROC::confint.ipcwsurvivalROC()` | `timeROCConfint` | 時間依存 AUC の点ごとの信頼区間と時点にわたる同時信頼帯 (乗数ブートストラップ) |
| `metafor::confint.rma.mv()` | `confintRmaMv` | 多層・多変量のメタ分析の分散・相関の成分のプロファイル尤度の信頼区間 |
| `metafor::confint.rma()` | `confintRma` | 異質性の信頼区間 |
| `confint()` | `confint` | `lm` で当てはめた線形モデルの係数の信頼区間 |
| `confint()` | `free1wayConfint` | free1way の係数の信頼区間 (検定の反転、PI・OVL)。 |
| `confint()` | `glmConfint` | `glm` で当てはめた一般化線形モデルの係数のプロファイル尤度信頼区間 |
| `cooks.distance()` | `glmCooksDistance` | `glm` の当てはめの Cook の距離 (事前の重みが 0 でない行について) |
| `cooks.distance()` | `lmCooksDistance` | 線形モデルの Cook の距離 |
| `pROC::coords()` | `coords` | ROC 曲線の座標: すべての点、最良の閾値、または与えた閾値での感度、特異度、計数、予測値、尤度比と最良の閾値の基準 |
| `cor.test()` | `corTest` | 対応のある標本間の相関の検定 |
| `pROC::cov()` | `covRoc` | 対になった 2 本の ROC 曲線の下の面積の共分散 |
| `covratio()` | `glmCovratio` | 一般化線形モデルの COVRATIO。1 / ((1 - h) ((d - 1 + t^2) / d)^p)、t は重み付き作業残差を sigma(i) sqrt(1 - h) で割ったもの (二項とポアソンでは sigma(i) は 1)。 |
| `covratio()` | `lmCovratio` | 各行を除いた場合と含めた場合の係数の共分散行列の行列式の比 (COVRATIO)。 |
| `TrialSize::Cox.Equality()` | `coxEquality` | Cox 比例ハザードモデルの対数ハザード比の差の検定の標本サイズ (丸めない値) |
| `TrialSize::Cox.Equivalence()` | `coxEquivalence` | Cox 比例ハザードモデルの対数ハザード比の同等性 (equivalence) の検定の標本サイズ |
| `TrialSize::Cox.NIS()` | `coxNis` | Cox 比例ハザードモデルの対数ハザード比の非劣性または優越性の検定の標本サイズ |
| `survival::cox.zph()` | `coxZph` | 比例ハザード性の検定 (Grambsch と Therneau (1994) のスコア検定) |
| `survival::coxph()` | `coxph` | Cox 比例ハザード回帰 |
| `cmprsk::crr()` | `crr` | Fine-Gray の部分分布ハザードの比例ハザード回帰 |
| `cmprsk::cuminc()` | `cuminc` | 競合リスクの累積発生関数と Gray の検定 |
| `metafor::cumul()` | `cumulRmaMh` | rma.mh または rma.peto の当てはめの累積メタアナリシス: 与えた順に研究を 1 つずつ加えたときの同じ統計量 |
| `nortest::cvm.test()` | `cvmTest` | Cramer-von Mises の正規性検定 |
| `netmeta::decomp.design()` | `decompDesign` | デザイン別の Q 分解 |
| `dfbeta()` | `glmDfbeta` | 各行を除いたときの各係数の近似的な変化 (重み付き最小二乗の 1 段)。 |
| `dfbeta()` | `lmDfbeta` | 各行を除いたときの各係数の変化。 |
| `dfbetas()` | `glmDfbetas` | dfbeta を標準誤差の単位で。 |
| `dfbetas()` | `lmDfbetas` | 各行を除いたときの各係数の変化を、その行を除いた当てはめの標準誤差の単位で。 |
| `dffits()` | `glmDffits` | 一般化線形モデルの DFFITS。重み付き作業残差から。 |
| `dffits()` | `lmDffits` | 各行を除いたときのその当てはめ値の変化を、その標準誤差の単位で (DFFITS)。 |
| `netmeta::discomb()` | `discomb` | 加法的成分ネットワーク・メタ分析 |
| `drop1()` | `drop1` | 項を 1 つずつ除いたモデルの比較 (lm と glm) |
| `PMCMRplus::dscfAllPairsTest()` | `dscfAllPairsTest` | 対ごとの Mann-Whitney 統計量による Dwass-Steel-Critchlow-Fligner の全対比較検定 |
| `dunn.test::dunn.test()` | `dunnTest` | 平均順位のすべての対についての Dunn の検定 |
| `PMCMRplus::dunnettTest()` | `dunnettTest` | プールした分散による、対照群に対する平均の Dunnett の多対一検定 |
| `epiR::epi.ssequb()` | `epiSsequb` | 2 つの比率の同等性 (または差がないこと) の試験の標本サイズまたは検出力 |
| `epiR::epi.ssequc()` | `epiSsequc` | 2 つの平均の同等性 (または差がないこと) の試験の標本サイズまたは検出力 |
| `epiR::epi.ssninfb()` | `epiSsninfb` | 2 つの比率の非劣性試験の標本サイズまたは検出力 |
| `epiR::epi.ssninfc()` | `epiSsninfc` | 2 つの平均の非劣性試験の標本サイズまたは検出力 |
| `epiR::epi.sssimpleestb()` | `epiSssimpleestb` | 単純無作為抽出で割合を推定するための標本サイズ (感度と特異度を考慮) |
| `epiR::epi.sssimpleestc()` | `epiSssimpleestc` | 単純無作為抽出で平均を推定するための標本サイズ |
| `epiR::epi.sssupb()` | `epiSssupb` | 2 つの比率の優越性試験の標本サイズまたは検出力 |
| `epiR::epi.sssupc()` | `epiSssupc` | 2 つの平均の優越性試験の標本サイズまたは検出力 |
| `epiR::epi.tests()` | `diagnosticTests` | 2 値の検査の 2 × 2 表からの感度、特異度、予測値、尤度比、正診率、診断オッズ比、真の有病率と見かけの有病率 (それぞれ信頼区間つき) |
| `effectsize::epsilon_squared()` | `epsilonSquared` | 分散分析表の各項のイプシロン二乗 (反復測定計画にも対応) |
| `pwr::ES.h()` | `esH` | 2 つの比率の効果量 h |
| `pwr::ES.w1()` | `esW1` | 適合度検定の効果量 w `sqrt(sum((p1 - p0)^2 / p0))` |
| `pwr::ES.w2()` | `esW2` | セル確率の行列に対する関連の検定の効果量 w: 行和を r、列和を c として `p0 = r c'`、`sqrt(sum((p - p0)^2 / p0))` |
| `metafor::escalc()` | `escalc` | 研究ごとの効果量と、推定値の分散 (sampling variance) |
| `effectsize::eta_squared()` | `etaSquared` | 分散分析表の各項のイータ二乗と、非心 F 分布による信頼区間 |
| `Exact::exact.test()` | `boschlooTest` | 行が独立な 2 つの二項標本である 2 x 2 表に対する Boschloo の正確な無条件検定 |
| `extractAIC()` | `extractAIC` | モデル選択の規準 (AIC・BIC・Cp) |
| `factanal()` | `factanal` | データ行列、または `options.covmat` を与えたときは共分散行列の最尤因子分析 |
| `fisher.test()` | `fisherTest` | 計数データに対する Fisher の正確検定 |
| `fligner.test()` | `flignerTest` | 分散の均一性についての Fligner-Killeen 検定 |
| `PMCMRplus::frdAllPairsConoverTest()` | `frdAllPairsConoverTest` | Friedman 検定の後の、順位和の Conover の全対比較 |
| `PMCMRplus::frdAllPairsNemenyiTest()` | `frdAllPairsNemenyiTest` | Friedman 検定の後の、平均順位の Nemenyi の全対比較 |
| `PMCMRplus::frdManyOneNemenyiTest()` | `frdManyOneNemenyiTest` | Friedman 検定の後の、平均順位の対照との Nemenyi の多対一比較 |
| `free1way()` | `free1way` | セミパラメトリックな一元配置 (潜在尺度のずれの検定と推定)。 |
| `friedman.test()` | `friedmanTest` | 反復のない完全ブロック計画に対する Friedman の順位和検定 |
| `PMCMRplus::gamesHowellTest()` | `gamesHowellTest` | Welch の標準誤差と自由度による、平均の Games-Howell の全対比較検定 |
| `multcomp::glht()` | `glhtDunnett` | 一元配置分散分析での Dunnett の多対一比較 (同時 p 値つき) |
| `glm()` | `glm` | 反復重み付き最小二乗法による一般化線形モデルの当てはめ (式とデータ、または行列) |
| `DescTools::GoodmanKruskalGamma()` | `goodmanKruskalGamma` | 2 つの順序のある分類の表の Goodman と Kruskal のガンマ (漸近標準誤差と Wald 信頼区間つき) |
| `outliers::grubbs.test()` | `grubbsTest` | 外れ値 1 つについての Grubbs の検定 (type 10) |
| `clinfun::gsdesign.binomial()` | `gsdesignBinomial` | 2 つの割合を比べる群逐次デザイン (有効性と無益性の境界、標本サイズ) |
| `clinfun::gsdesign.normal()` | `gsdesignNormal` | 2 つの平均を比べる群逐次デザイン (有効性と無益性の境界、標本サイズ) |
| `clinfun::gsdesign.survival()` | `gsdesignSurvival` | 2 つの生存曲線を比べる群逐次デザイン (有効性と無益性の境界、イベント数) |
| `DescTools::GTest()` | `gTest` | 分割表の独立性、または計数の与えた確率への適合度についての対数尤度比 (G) 検定 |
| `hatvalues()` | `glmHatvalues` | `glm` の当てはめの、最後の重み付き最小二乗ステップのハット行列の対角成分 (事前の重みが 0 でない行について) |
| `hatvalues()` | `lmHatvalues` | 線形モデルのてこ比 |
| `effectsize::hedges_g()` | `hedgesG` | Hedges の g |
| `irr::icc()` | `icc` | 級内相関係数と、その F 検定および信頼区間 |
| `psych::ICC()` | `ICC` | Shrout と Fleiss の 6 種類の級内相関係数と、その F 検定および信頼区間 |
| `influence.measures()` | `glmInfluenceMeasures` | 一般化線形モデルの影響診断の一覧表と R の印。 |
| `influence.measures()` | `lmInfluenceMeasures` | 線形モデルの影響診断の一覧表: dfbetas、DFFITS、COVRATIO、クックの距離、てこ比と、R の影響の大きい値の印。 |
| `DescTools::JonckheereTerpstraTest()` | `jonckheereTest` | 順序のある対立仮説に対する、分布が等しいことについての Jonckheere-Terpstra 検定 |
| `irr::kappa2()` | `kappa2` | 2 人の評定者に対する Cohen の κ (重みなしまたは重みつき) と、κ = 0 の z 検定 |
| `irr::kappam.fleiss()` | `kappamFleiss` | 複数の評定者に対する Fleiss の κ と、Fleiss の κ についての κ = 0 の z 検定 |
| `irr::kendall()` | `kendallW` | m 人の評定者による n 個の対象の順位付けの Kendall の一致係数 W と、その χ² 検定 |
| `kruskal.test()` | `kruskalTest` | Kruskal-Wallis の順位和検定 |
| `ks.test()` | `ksTest` | Kolmogorov-Smirnov 検定 |
| `PMCMRplus::kwAllPairsConoverTest()` | `kwAllPairsConoverTest` | Kruskal-Wallis 検定の後の、平均順位の Conover の全対比較 |
| `PMCMRplus::kwAllPairsDunnTest()` | `kwAllPairsDunnTest` | 平均順位の Dunn の全対比較検定 (調整済み p 値つき) |
| `PMCMRplus::kwAllPairsNemenyiTest()` | `kwAllPairsNemenyiTest` | Kruskal-Wallis 検定の後の、平均順位の Nemenyi の全対比較 |
| `PMCMRplus::kwManyOneConoverTest()` | `kwManyOneConoverTest` | 平均順位の、対照との Conover の多対一比較 |
| `PMCMRplus::kwManyOneDunnTest()` | `kwManyOneDunnTest` | 対照群に対する平均順位の Dunn の多対一検定 |
| `coin::lbl_test()` | `lblTest` | 2 つの順序のある分類の表に対する漸近的な線形と線形の連関 (linear-by-linear association) の検定 |
| `metafor::leave1out()` | `leave1outRmaMh` | rma.mh または rma.peto の当てはめの 1 つ抜き分析: 研究を 1 つずつ除いたときの推定値、検定、区間、Q、I^2、H^2 |
| `car::leveneTest()` | `leveneTest` | 群間の分散の均一性についての Levene 検定 |
| `nortest::lillie.test()` | `lillieTest` | Lilliefors の正規性検定 |
| `lm.influence()`, `influence()` | `glmInfluence` | 一般化線形モデルの影響診断の基本量 (最後の重み付き最小二乗の段から): てこ比、各行を除いたときの係数の変化、各行を除いた残差標準誤差、重み付き作業残差。 |
| `lm.influence()`, `influence()` | `lmInfluence` | 線形モデルの影響診断の基本量: てこ比、各行を除いたときの係数の変化、各行を除いた残差標準誤差、重み付き残差。 |
| `lm()` | `lm` | 式からの線形モデルの当てはめ |
| `TOSTER::log_TOST()` | `logTOST` | 対数尺度での (幾何) 平均の比についての同等性検定 (TOST) と最小効果検定 |
| `mantelhaen.test()` | `mantelhaenTest` | 層ごとに 1 つずつの分割表の組での条件付き独立性についての Cochran-Mantel-Haenszel のカイ二乗検定 |
| `PMCMRplus::manyOneUTest()` | `manyOneUTest` | Steel の多対一順位検定の正規近似: 各群と対照群の Mann-Whitney 統計量を、対ごとに順位を付け、同順位を補正した分散で標準化したもの |
| `mauchly.test()` | `mauchlyTest` | `M` が張り `X` に直交する対比上での、各被験者の測定値の球面性についての Mauchly 検定 |
| `TrialSize::McNemar.Test()` | `mcnemarSampleSize` | McNemar 検定の標本サイズ (Connor 1987 の近似、丸めない値) |
| `mcnemar.test()` | `mcnemarTest` | 正方の計数表の行と列の対称性についての McNemar のカイ二乗検定 |
| `mcr::mcreg()` | `mcreg` | 測定法の比較の回帰 (最小二乗、Deming、重みつき Deming、Passing-Bablok とその変種、Theil-Sen) と、係数の信頼区間 |
| `meta::metabias()` | `metabias` | ファンネルプロットの非対称性検定 |
| `meta::metabin()` | `metabin` | 二値アウトカムのメタ分析 |
| `meta::metacont()` | `metacont` | 連続アウトカムのメタ分析 |
| `meta::metacor()` | `metacor` | 相関のメタ分析 |
| `meta::metacum()` | `metacum` | 累積メタ分析 |
| `meta::metagen()` | `metagen` | 一般逆分散法によるメタ分析 |
| `meta::metainc()` | `metainc` | 発生率のメタ分析 |
| `meta::metainf()` | `metainf` | 1 件除外メタ分析 |
| `meta::metamean()` | `metamean` | 単一平均のメタ分析 |
| `meta::metaprop()` | `metaprop` | 単一割合の逆分散メタ分析 |
| `meta::metaprop()` | `metapropGlmm` | ランダム切片ロジスティックモデルによる単一割合のメタ分析 |
| `meta::metarate()` | `metarate` | 単一発生率のメタ分析 |
| `meta::metareg()` | `metareg` | メタ回帰 |
| `model.matrix()` | `modelMatrix` | データフレームに対する式のモデル行列 (R の `terms()` の属性つき) |
| `mood.test()` | `moodTest` | 尺度についての Mood の 2 標本検定 |
| `pROC::multiclass.roc()` | `multiclassRoc` | Hand and Till の多クラスの AUC (1 つの説明変数、またはクラスごとのスコア) |
| `naresid()` | `naResid` | 当てはめが除いた入力の行に欠測値を詰めた行ごとの出力 (naAction が "exclude" の当てはめ) |
| `netmeta::netcomb()` | `netcomb` | ネットワークの成分メタ分析 |
| `netmeta::netconnection()` | `netconnection` | ネットワークの連結成分 |
| `netmeta::netleague()` | `netleague` | ネットワークのリーグテーブル |
| `netmeta::netmeasures()` | `netmeasures` | ネットワーク指標 |
| `netmeta::netmeta()` | `netmeta` | 頻度論的ネットワーク・メタ分析 |
| `netmeta::netposet()` | `netposet` | 複数アウトカムにおける治療の半順序 |
| `netmeta::netrank()` | `netrank` | ネットワークメタ分析の P スコア |
| `netmeta::netsplit()` | `netsplit` | 直接・間接エビデンスの分割 |
| `powerSurvEpi::numDEpi.default()`, `powerSurvEpi::numDEpi()` | `numDEpi` | Schoenfeld・Latouche の方法で必要なイベント数 |
| `epitools::oddsratio()` | `oddsRatio` | 2 x 2 表のオッズ比とその信頼区間、独立性の 3 つの p 値 |
| `effectsize::omega_squared()` | `omegaSquared` | 分散分析表の各項のオメガ二乗 (反復測定計画にも対応) |
| `psych::omega()` | `omega` | 斜交 minres 因子解の Schmid-Leiman 変換による McDonald の ω |
| `oneway.test()` | `onewayTest` | 複数の正規標本の平均が等しいことの検定 (等分散を仮定しない場合と仮定する場合) |
| `p.adjust()` | `pAdjust` | 多重比較のための p 値の調整 |
| `PMCMRplus::pageTest()` | `pageTest` | 処理に順序のある対立仮説についての Page の順位和検定 (反復のない完全ブロック計画) |
| `pairwise.prop.test()` | `pairwisePropTest` | 比率が等しいことについての群の対ごとの 2 群検定 (調整済み p 値つき) |
| `pairwise.t.test()` | `pairwiseTTest` | 群間の対ごとの t 検定 (調整済み p 値つき) |
| `pairwise.wilcox.test()` | `pairwiseWilcoxTest` | 群間の対ごとの Wilcoxon 順位和検定 (調整済み p 値つき) |
| `netmeta::pairwise()` | `pairwise` | アーム単位データからの対比生成 |
| `psych::partial.r()` | `partialR` | `x` のほかのすべての列を与えたときの列 `i` と `j` の偏相関 |
| `nortest::pearson.test()` | `pearsonTest` | Pearson のカイ二乗正規性検定 (当てはめた正規分布のもとで等確率の階級による) |
| `outliers::pgrubbs()` | `pgrubbs` | Grubbs の検定統計量の分布関数 (type 10) |
| `clinfun::ph2simon()` | `ph2simon` | Simon の 2 段階第 II 相試験デザインの一覧 |
| `clinfun::ph2single()` | `ph2single` | 正確な 1 段階の第 II 相試験のデザイン |
| `timeROC::plotAUCcurve()` | `timeROCAucCurve` | R の plotAUCcurve が描く値: 時点ごとの AUC と信頼区間・同時信頼帯 |
| `poisson.test()` | `poissonTest` | ポアソン率の正確検定、または 2 つのポアソン率の比較 |
| `polycor::polychor()` | `polychor` | 2 つの順序変数のポリコリック相関 |
| `polycor::polyserial()` | `polyserial` | 数値変数と順序変数のポリシリアル相関 |
| `power.anova.test()` | `powerAnovaTest` | 釣り合い型一元配置分散分析の F 検定の検出力、または与えた検出力に対するほかの量のいずれか |
| `power.free1way.test()` | `powerFree1wayTest` | free1way の Wald 検定の検出力、または必要な大きさやずれ (期待情報量を正確に計算)。 |
| `power.prop.test()` | `powerPropTest` | 2 つの比率の検定の検出力、または与えた検出力に対する標本サイズ、確率の一方、有意水準のいずれか |
| `pROC::power.roc.test()` | `powerRocTest` | ROC 曲線の下の面積の検定の検出力と標本サイズ |
| `powerSurvEpi::power.stratify()` | `powerStratify` | 二値の予測変数と指数生存での層別ログランク検定の検出力 (Palta と Amini の式) |
| `power.t.test()` | `powerTTest` | 1 標本または 2 標本 t 検定の検出力、または与えた検出力に対する標本サイズ、差、標準偏差、有意水準のいずれか |
| `powerSurvEpi::powerCT.default()`, `powerSurvEpi::powerCT()` | `powerCT` | Freedman の方法による臨床試験の検出力 |
| `powerSurvEpi::powerEpi.default()`, `powerSurvEpi::powerEpi()` | `powerEpi` | Schoenfeld・Latouche の方法による Cox モデルの検出力 |
| `powerSurvEpi::powerEpiInt.default0()`, `powerSurvEpi::powerEpiInt.default1()`, `powerSurvEpi::powerEpiInt2()` | `powerEpiInt` | Cox モデルの 2 つの二値共変量の交互作用の検定の検出力 (Schmoor らの式、要約値・セルの割合・パイロットの度数) |
| `exact2x2::powerPaired2x2()` | `powerPaired2x2` | 対応のある 2 値データの McNemar 検定の正確な検出力 |
| `cmprsk::predict.crr()` | `predictCrr` | Fine-Gray の当てはめからの累積発生関数の予測 |
| `metafor::predict.rma()` | `predictRma` | モデレーターの値での平均の効果とその予測区間 |
| `metafor::predict.rma()` | `predictRmaMv` | 多層・多変量のメタ分析の予測値と信頼区間・予測区間 |
| `predict.survreg()` | `survregPredict` | パラメトリック生存時間回帰モデルの予測値と標準誤差 |
| `predict()` | `glmPredict` | `glm` で当てはめた一般化線形モデルの予測値とその標準誤差 |
| `predict()` | `predict` | `lm` で当てはめた線形モデルの、説明変数の新しい値での予測値 (標準誤差と、必要に応じて区間つき) |
| `metafor::profile.rma.mv()` | `profileRmaMv` | 多層・多変量のメタ分析の分散・相関の成分 1 つについての (制限付き) 対数尤度のプロファイル |
| `prop.test()` | `propTest` | 比率が等しいこと、または与えた値であることの検定 |
| `prop.trend.test()` | `propTrendTest` | 比率の傾向についてのカイ二乗検定 |
| `pwr::pwr.2p.test()` | `pwr2pTest` | 標本サイズが等しい 2 つの比率の検定の検出力、または与えた検出力に対する効果量、標本サイズ、有意水準のいずれか |
| `pwr::pwr.2p2n.test()` | `pwr2p2nTest` | 標本サイズが異なる 2 つの比率の検定の検出力、または与えた検出力に対する効果量、標本サイズの一方、有意水準のいずれか |
| `pwr::pwr.anova.test()` | `pwrAnovaTest` | 釣り合い型一元配置分散分析の F 検定の検出力、または与えた検出力に対する群の数、標本サイズ、効果量、有意水準のいずれか |
| `pwr::pwr.chisq.test()` | `pwrChisqTest` | カイ二乗検定の検出力、または与えた検出力に対する効果量、観測数、有意水準のいずれか |
| `pwr::pwr.f2.test()` | `pwrF2Test` | 一般線形モデルの F 検定の検出力、または与えた検出力に対する自由度、効果量、有意水準のいずれか |
| `pwr::pwr.norm.test()` | `pwrNormTest` | 分散が既知の正規分布の平均の検定の検出力、または与えた検出力に対する効果量、標本サイズ、有意水準のいずれか |
| `pwr::pwr.p.test()` | `pwrPTest` | 1 つの比率の検定の検出力、または与えた検出力に対する効果量、標本サイズ、有意水準のいずれか |
| `pwr::pwr.r.test()` | `pwrRTest` | 相関の検定の検出力、または与えた検出力に対する標本サイズ、相関、有意水準のいずれか |
| `pwr::pwr.t.test()` | `pwrTTest` | 平均の t 検定の検出力、または与えた検出力に対する標本サイズ、効果量、有意水準のいずれか |
| `pwr::pwr.t2n.test()` | `pwrT2nTest` | 標本サイズが異なる 2 標本 t 検定の検出力、または与えた検出力に対する標本サイズの一方、効果量、有意水準のいずれか |
| `outliers::qgrubbs()` | `qgrubbs` | Grubbs の検定統計量の分位点 (type 10) |
| `quade.test()` | `quadeTest` | 反復のない完全ブロック計画に対する Quade 検定 |
| `metafor::ranktest()` | `ranktest` | ファンネルプロットの非対称の順位相関検定 (Begg と Mazumdar) |
| `metafor::regtest()` | `regtest` | 回帰モデルによるファンネルプロットの非対称性の検定 |
| `residuals.coxph()` | `coxphResiduals` | Cox の当てはめの、マルチンゲール残差・逸脱度残差・score 残差・dfbeta 残差・dfbetas 残差・Schoenfeld 残差・scaled Schoenfeld 残差・partial 残差 |
| `residuals.survreg()` | `survregResiduals` | パラメトリック生存時間回帰モデルの残差 (応答、deviance、working、dfbeta、影響度など) |
| `residuals()` | `glmResiduals` | `glm` で当てはめた一般化線形モデルの残差 (1 行に 1 つ) |
| `rfree1way()` | `rfree1way` | 半パラメトリックな一元配置からの乱数 (R と同じ乱数の流れ)。 |
| `metafor::rma.glmm()` | `rmaGlmm` | 一般化線形混合モデルによるメタ分析: 研究の固定効果・変量効果 (UM.FS・UM.RS) と条件付きモデル (CM.EL は非心超幾何の厳密な尤度、CM.AL はその二項近似)、率比・ロジット割合・対数率 |
| `metafor::rma.mh()` | `rmaMh` | Mantel-Haenszel 法による等効果のメタ分析: 2x2 表のオッズ比・リスク比・リスク差と、人時データの率比・率差、CMH 検定と Tarone の異質性の検定 |
| `metafor::rma.mv()` | `rmaMv` | 多層・多変量のメタ分析: ~ 1 \| id の項 (入れ子も) と CS・HCS・UN・ID・DIAG・AR・HAR の構造の ~ inner \| outer の項、推定値の誤差の共分散行列 V、ML と REML、成分の固定 |
| `metafor::rma.peto()` | `rmaPeto` | Peto 法によるオッズ比の等効果のメタ分析 (観測と期待の差の和と超幾何分布の分散) |
| `metafor::rma.uni()` | `rma` | 固定効果・ランダム効果のメタ分析 (メタ回帰を含む) |
| `survRM2::rmst2()` | `rmst2` | 制限平均生存時間 (RMST) と制限平均損失時間 (RMTL)、その群間の差と比 |
| `metafor::robust()` | `robustRma` | メタ分析の係数のクラスタロバストな検定と信頼区間 (サンドイッチ推定量、CR1・CR0) |
| `pROC::roc.test()` | `rocTest` | 2 つの ROC 曲線の下の面積の差の検定 (DeLong の方法またはブートストラップ) |
| `pROC::roc()` | `roc` | 2 値の応答に対する数値の予測変数の ROC 曲線 |
| `rstandard()` | `glmRstandard` | `glm` の当てはめの標準化 Pearson 残差 (既定) または標準化逸脱度残差 (事前の重みが 0 でない行について) |
| `rstandard()` | `lmRstandard` | 線形モデルの標準化残差 |
| `rstudent()` | `glmRstudent` | 一般化線形モデルのスチューデント化残差: ピアソン残差を sigma(i) sqrt(1 - h) で割ったもの。 |
| `rstudent()` | `lmRstudent` | 線形モデルのスチューデント化残差 |
| `DescTools::ScheffeTest()` | `scheffePostHoc` | 一元配置の群平均の全対の差または与えた対比についての、Scheffé の同時信頼区間と p 値 |
| `PMCMRplus::scheffeTest()` | `scheffeTest` | 正規誤差・等分散の一元配置での Scheffé の全対検定 |
| `PropCIs::scoreci.mp()` | `pairedPropDiffCI` | 対応のある 2 つの割合の差と、Tango のスコア法による信頼区間 |
| `timeROC::SeSpPPVNPV()` | `seSpPPVNPV` | 閾値「マーカー > c」の時間依存の感度・特異度・陽性的中率・陰性的中率 (timeROC の重み、iid 表現と標準誤差) |
| `nortest::sf.test()` | `sfTest` | Shapiro-Francia の正規性検定 |
| `shapiro.test()` | `shapiroTest` | Shapiro-Wilk の正規性検定 |
| `PMCMRplus::shirleyWilliamsTest()` | `shirleyWilliamsTest` | Williams の傾向検定の Shirley によるノンパラメトリック版 (Williams 1986 の用量ごとの再順位付け) |
| `pROC::smooth()` | `smoothRoc` | 平滑化した ROC 曲線 (二正規、カーネル密度) |
| `powerSurvEpi::ssize.stratify()` | `ssizeStratify` | 二値の予測変数と指数生存での層別ログランク検定の標本サイズ (Palta と Amini の式) |
| `powerSurvEpi::ssizeCT.default()`, `powerSurvEpi::ssizeCT()` | `ssizeCT` | Freedman の方法による臨床試験の標本サイズ |
| `powerSurvEpi::ssizeEpi.default()`, `powerSurvEpi::ssizeEpi()` | `ssizeEpi` | Schoenfeld・Latouche の方法による全体の標本サイズ |
| `powerSurvEpi::ssizeEpiInt.default0()`, `powerSurvEpi::ssizeEpiInt.default1()`, `powerSurvEpi::ssizeEpiInt2()` | `ssizeEpiInt` | Cox モデルの 2 つの二値共変量の交互作用の検定の標本サイズ (Schmoor らの式) |
| `step()` | `step` | AIC による線形・一般化線形モデルの項の段階的選択 |
| `MASS::stepAIC()` | `stepAIC` | AIC による段階的選択 (MASS) |
| `DescTools::StuartMaxwellTest()` | `stuartMaxwellTest` | 正方の表の周辺の一様性についての Stuart-Maxwell 検定 |
| `summary()` | `aovSummary` | `aov` で当てはめた分散分析の表 |
| `summary()` | `free1waySummary` | free1way の係数の表と 4 つの検定。 |
| `summary()` | `glmSummary` | `glm` で当てはめた一般化線形モデルの要約: 分散パラメータ、係数の表、推定値の共分散 |
| `survival::survdiff()` | `survdiff` | 生存曲線の差の検定: Harrington と Fleming の G-rho 族 (`rho = 0` でログランク検定) |
| `survival::survfit.coxph()` | `survfitCoxph` | Cox モデルの共変量の値ごとの予測生存曲線 (調整生存曲線) |
| `survival::survfit()` | `survfit` | 生存関数の Kaplan-Meier 推定、または累積ハザードの指数による推定 (各点での信頼区間、中央値、制限平均つき) |
| `survivalROC::survivalROC()` | `survivalROC` | Heagerty・Lumley・Pepe の Kaplan-Meier 推定量または最近傍推定量による予測時点の時間依存 ROC 曲線と AUC |
| `survival::survreg()` | `survreg` | パラメトリック生存時間回帰モデルを当てはめる |
| `survival::survSplit()` | `survSplit` | 生存データの各行を与えた時刻で分割する: (start, stop] の区間を内側の切断点で分け、事象は最後の区間に |
| `survey::svyglm()` | `svyglm` | 重み付きデータの一般化線形モデル (デザインに基づくサンドイッチ標準誤差) |
| `TOSTER::t_TOST()` | `tTOST` | 1 標本・2 標本・対応のある標本の平均についての同等性検定 (TOST) と最小効果検定、標準化平均差とその区間つき |
| `t.test()` | `tTest` | Student の t 検定 |
| `PMCMRplus::tamhaneT2Test()` | `tamhaneT2Test` | 等分散を仮定しない、平均の Tamhane の T2 (と T2') の全対比較検定 |
| `cmprsk::timepoints()` | `timepoints` | 累積発生関数の曲線を指定した時点で求める |
| `timeROC::timeROC()` | `timeROC` | 打ち切りのある事象時間の時間依存 ROC 曲線と AUC (累積/動的の定義、競合リスクの定義 (i)・(ii)、打ち切りの逆確率の重みは KM・Cox・Aalen、iid 表現と標準誤差) |
| `survival::tmerge()` | `tmerge` | 時間依存の共変量と事象を持つ (tstart, tstop] のデータを作る: tdc・cumtdc・event・cumevent |
| `equivalence::tost()` | `tost` | 2 つの平均の同等性についての 2 つの片側 t 検定 (TOST) |
| `meta::trimfill()` | `trimfill` | Duval-Tweedie の trim-and-fill 法 |
| `TOSTER::tsum_TOST()` | `tsumTOST` | 要約統計量 (平均・標準偏差・標本の大きさ) からの `tTOST` |
| `TukeyHSD()` | `TukeyHSD` | 一元配置分散分析の群平均の間の Tukey の HSD (honest significant differences) |
| `PMCMRplus::tukeyTest()` | `tukeyTest` | 平均の Tukey の全対比較検定 |
| `TrialSize::TwoSampleMean.Equality()` | `twoSampleMeanEquality` | 2 つの平均の差の検定の標本サイズ (正規近似、丸めない値、群 1 の人数) |
| `TrialSize::TwoSampleMean.Equivalence()` | `twoSampleMeanEquivalence` | 2 つの平均の同等性 (equivalence) の検定の標本サイズ (正規近似、丸めない値) |
| `TrialSize::TwoSampleMean.NIS()` | `twoSampleMeanNis` | 2 つの平均の非劣性または優越性の検定の標本サイズ (正規近似、丸めない値) |
| `TrialSize::TwoSampleProportion.Equality()` | `twoSampleProportionEquality` | 2 つの比率の差の検定の標本サイズ (正規近似、丸めない値、群 1 の人数) |
| `TrialSize::TwoSampleProportion.Equivalence()` | `twoSampleProportionEquivalence` | 2 つの比率の同等性 (equivalence) の検定の標本サイズ (正規近似、丸めない値) |
| `TrialSize::TwoSampleProportion.NIS()` | `twoSampleProportionNis` | 2 つの比率の非劣性または優越性の検定の標本サイズ (正規近似、丸めない値) |
| `TrialSize::TwoSampleSurvival.Equality()` | `twoSampleSurvivalEquality` | 登録期間のある指数分布の生存での、2 つのハザードの差の検定の標本サイズ (丸めない値、群 2 の人数) |
| `TrialSize::TwoSampleSurvival.Equivalence()` | `twoSampleSurvivalEquivalence` | 登録期間のある指数分布の生存での、2 つのハザードの同等性 (equivalence) の検定の標本サイズ |
| `TrialSize::TwoSampleSurvival.NIS()` | `twoSampleSurvivalNis` | 登録期間のある指数分布の生存での、2 つのハザードの非劣性または優越性の検定の標本サイズ |
| `var.test()` | `varTest` | 2 つの正規標本の分散が与えた比であることの F 検定 |
| `pROC::var()` | `varRoc` | ROC 曲線の下の面積の分散 |
| `metafor::vcalc()` | `vcalc` | 従属する推定値の推定値の誤差の分散共分散行列: クラスタと部分群、観測と構成概念の種類の相関、時点の自己相関、共有する条件 |
| `sandwich::vcovCL()` | `vcovCL` | `lm` または `glm` の当てはめの係数のクラスター頑健な共分散行列 |
| `sandwich::vcovHC()` | `vcovHC` | `lm` または `glm` の当てはめの係数の不均一分散に頑健な共分散行列 |
| `TOSTER::wilcox_TOST()` | `wilcoxTOST` | Wilcoxon-Mann-Whitney 検定による同等性検定 (TOST) と最小効果検定、順位に基づく効果量つき |
| `wilcox.test()` | `wilcoxTest` | Wilcoxon の符号付き順位検定と順位和検定 |
| `PMCMRplus::williamsTest()` | `williamsTest` | 等分散の正規データで、用量の増加をゼロ用量の対照と比べる Williams の段階的な傾向検定 |
| `WebPower::wp.correlation()` | `wpCorrelation` | 有限標本の補正をした Fisher の z による相関の検定の検出力、または与えた検出力に対する標本サイズ、相関、有意水準のいずれか |
| `WebPower::wp.rmanova()` | `wpRmanova` | 反復測定分散分析の F 検定 (群間、被験者内、交互作用) の検出力、または与えた検出力に対する標本サイズか効果量 |
| `BSDA::z.test()` | `zTest` | 標準偏差が既知の場合の、1 標本の平均または 2 標本の平均の差の z 検定 |
| (R にない) | `binomDiffEquivalenceTest` | 独立な 2 つの比率 x1/n1 と x2/n2 の差が許容幅の内にあること (同等性) の検定 |
| (R にない) | `blandAltmanRegression` | 回帰に基づく一致の限界 (偏りと標準偏差を測定の大きさの一次関数として) |
| (R にない) | `blandAltmanRepeated` | 被験者ごとの反復測定からの一致の限界 |
| (R にない) | `gamesHowellIntervals` | 分散が等しくない群の平均の差と、Games-Howell の同時信頼区間 |
| (R にない) | `genqInterval` | tau2 の一般化 Q 区間 |
| (R にない) | `heterogeneityIntervals` | 異質性指標 H・I2 の区間 |
| (R にない) | `metaSubgroup` | サブグループ解析 |
| (R にない) | `pWeightedChisq` | 重み付きカイ二乗分布の累積確率 |
| (R にない) | `selectionDesign` | ランダム化第 II 相の選択デザイン (Simon, Wittes and Ellenberg 1985): 最良の群を選ぶ確率と各群の人数 |
| (R にない) | `setWarningHandler` | R の警告を受け取る関数の設定 (前の関数を返す) |
| (R にない) | `ssizePaired2x2` | 正確な McNemar 検定で目標の検出力に届く最小の対の数 |
| (R にない) | `timeROCAucDiff` | 2 つの時間依存 AUC の差と点ごとの信頼区間 (R の plotAUCcurveDiff の値) |
| (R にない) | `tmergeCounts` | tmerge の結果を作った操作ごとの一致の種類の計数 (R の属性 tcount) |

## 線形代数 (`rStats.js/linalg`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `-` | `subtract` | R のリサイクルによる要素ごとの差 |
| `*` | `multiply` | R のリサイクルによる要素ごとの積 |
| `%*%` | `matMul` | 行列積 |
| `/` | `divide` | R のリサイクルによる要素ごとの商 |
| `+` | `add` | R のリサイクルによる要素ごとの和 |
| `backsolve()` | `backsolve` | 右辺がベクトルの三角連立方程式 `r y = x` の解 |
| `cbind()` | `cbind` | ベクトルと行列の列としての結合 |
| `chol()` | `chol` | Cholesky 分解 |
| `chol2inv()` | `chol2inv` | Cholesky 因子からの逆行列: `(t(R) R)^-1` の計算 |
| `crossprod()` | `crossprod` | 行列の交差積 `t(x) %*% y` (`y` を省いたときは `t(x) %*% x`) |
| `det()` | `det` | 正方行列の行列式 |
| `determinant()` | `determinant` | 絶対値と符号に分けた行列式 |
| `diag()` | `diag` | 行列の対角成分、対角行列、単位行列 |
| `eigen()` | `eigen` | 正方行列の固有値と固有ベクトル |
| `expm::expm()` | `expm` | 行列指数関数 |
| `forwardsolve()` | `forwardsolve` | 右辺がベクトルの三角連立方程式 `l y = x` の解 |
| `MASS::ginv()` | `ginv` | Moore-Penrose の一般化逆行列 |
| `kappa()` | `kappa` | 行列の条件数 (推定値または厳密な値) |
| `kronecker()` | `kronecker` | Kronecker 積 |
| `Matrix::lu()` | `lu` | 部分ピボット選択つきの LU 分解 `x = P L U` |
| `matrix()` | `matrix` | データを埋めるまでリサイクルした行列の作成 |
| `norm()` | `norm` | 行列ノルム |
| `outer()` | `outer` | 2 つのベクトルの外積: `fun(x[i], y[j])` の行列 |
| `prcomp()` | `prcomp` | `x` の列の主成分 |
| `qr.coef()` | `qrCoef` | ベクトルの応答に対する最小二乗係数 |
| `qr.fitted()` | `qrFitted` | ベクトルの応答に対する最小二乗の当てはめ値: ピボット選択後の最初の `k` 列が張る空間への `y` の射影 |
| `qr.Q()` | `qrQ` | QR 分解からの直交行列 `Q` の復元 |
| `qr.qty()` | `qrQty` | ベクトル `y` に対する `t(Q) %*% y` の計算 |
| `qr.qy()` | `qrQy` | ベクトル `y` に対する `Q %*% y` の計算 |
| `qr.R()` | `qrR` | QR 分解からの上三角行列 `R` の復元 |
| `qr.resid()` | `qrResid` | ベクトルの応答に対する最小二乗残差 |
| `qr.solve()` | `qrSolve` | QR 分解による `a x = b` の最小二乗解 |
| `qr.X()` | `qrX` | QR 分解からの元の行列の再構成 (列は元の順序に戻す) |
| `qr()` | `qr` | QR 分解 |
| `rbind()` | `rbind` | ベクトルと行列の行としての結合 |
| `rcond()` | `rcond` | 行列の逆条件数の推定値 |
| `Matrix::Schur()` | `schur` | 正方行列の実 Schur 分解 |
| `seq()` | `seq` | 規則的な数列 |
| `solve()` | `solve` | 正方行列の逆行列 |
| `svd()` | `svd` | 特異値分解 |
| `t()` | `t` | 転置 |
| `tcrossprod()` | `tcrossprod` | 行列の交差積 `x %*% t(y)` (`y` を省いたときは `x %*% t(x)`) |

## 記述統計 (`rStats.js/descriptive`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `addmargins()` | `addmargins` | 周辺を足した表: 指定した各次元に、その次元の合計を持つ水準 `"Sum"` を、次元ごとに順に足す (2 次元なら隅は総計)。 |
| `aggregate()` | `aggregate` | 各群の値に関数を適用した結果 (データフレームとして) |
| `boxplot.stats()` | `boxplotStats` | 箱ひげ図の統計量 |
| `bw.nrd()` | `bwNrd` | Scott の正規基準の帯域幅 |
| `bw.nrd0()` | `bwNrd0` | Silverman の経験則による帯域幅 |
| `DescTools::CoefVar()` | `cv` | 変動係数 sd / mean |
| `complete.cases()` | `completeCases` | 欠測値を含まない行の判定 |
| `cor()` | `cor` | 2 つのベクトルの相関、または行列の列の相関行列 |
| `cov()` | `cov` | 2 つのベクトルの共分散、または行列の列の共分散行列 |
| `cummax()` | `cummax` | 累積最大値 |
| `cummin()` | `cummin` | 累積最小値 |
| `cumprod()` | `cumprod` | 累積積 |
| `cumsum()` | `cumsum` | 累積和 |
| `qcc::cusum()` | `cusum` | CUSUM 管理図 (標準化した群平均の累積和、決定区間) |
| `cut()` | `cut` | 値が属する区間の番号 (区切りの外では NaN) |
| `density()` | `density` | カーネル密度推定 |
| `diff()` | `diff` | ラグ付きの差分と反復した差分 |
| `ecdf()` | `ecdf` | `x` の経験分布関数: 引数以下の値の割合を返す関数 |
| `qcc::ewma()` | `ewma` | EWMA 管理図 (指数重み付き移動平均と、点ごとの管理限界) |
| `qcc::ewmaSmooth()` | `ewmaSmooth` | 指数重み付き移動平均による平滑化 |
| `findInterval()` | `findInterval` | 各値について、それ以下の区切り点の数 |
| `fivenum()` | `fivenum` | Tukey の五数要約 |
| `ftable()` | `ftable` | 平らな表: 任意の次元の分割表を、いくつかの次元を行、残りを列とする行列として書く。 |
| `DescTools::Gmean()` | `geometricMean` | 幾何平均 exp(mean(log x)) |
| `hist()` | `hist` | ヒストグラムの度数 |
| `IQR()` | `IQR` | 四分位範囲 (0.75 分位点と 0.25 分位点の差) |
| `e1071::kurtosis()` | `kurtosis` | 標本の超過尖度 |
| `lowess()` | `lowess` | 局所重みつき回帰による平滑化 |
| `mad()` | `mad` | 定数倍した中央絶対偏差 |
| `margin.table()`, `marginSums()` | `marginTable` | 指定しない次元について和をとった表。周辺を指定しなければ、次元のない表としての総計。 |
| `mean()` | `mean` | 算術平均 (刈り込み平均も可) |
| `DescTools::MeanAD()` | `meanAD` | 中心からの平均絶対偏差 |
| `median()` | `median` | 中央値 |
| `medpolish()` | `medpolish` | 2 元表の Tukey のメディアンポリッシュ。 |
| `merge()` | `merge` | キー列による 2 つのデータフレームの結合 |
| `DescTools::Mode()` | `modes` | 最も頻度の高い値とその度数 |
| `qcc::mqcc()` | `mqcc` | 多変量管理図 (Hotelling の T2、群のあるデータと個別のデータ) |
| `na.omit()` | `naOmit` | 欠測でない値 |
| `qcc::oc.curves()` | `ocCurves` | 管理図の OC 曲線 (工程が変化したときに検出しない確率) |
| `qcc::pareto.chart()` | `paretoChart` | パレート図の表 (度数の降順と累積の割合) |
| `tidyr::pivot_longer()` | `pivotLonger` | データフレームの wide から long への変形: 選んだ列が行になる |
| `tidyr::pivot_wider()` | `pivotWider` | データフレームの long から wide への変形: `namesFrom` の値が列になり、`valuesFrom` の値で埋まる |
| `car::powerTransform()` | `powerTransform` | 標本の Box-Cox / Yeo-Johnson 変換の lambda の最尤推定 |
| `ppoints()` | `ppoints` | Q-Q プロットの確率点 |
| `pretty()` | `pretty` | `x` の範囲を覆う、約 n + 1 個の等間隔の「きりのよい」値 |
| `qcc::process.capability()` | `processCapability` | 工程能力指数 (Cp・Cp_l・Cp_u・Cp_k・Cpm と信頼区間、規格外の割合) |
| `prod()` | `prod` | 値の積 |
| `prop.table()`, `proportions()` | `propTable` | 表を総計で、または指定しない次元の和で割ったもの (指定した次元の各水準の中の割合)。 |
| `qcc::qcc.groups()` | `qccGroups` | 群の番号でデータを群 × 観測の行列にまとめる |
| `qcc::qcc.overdispersion.test()` | `qccOverdispersionTest` | 二項・ポアソンの計数の過分散の検定 |
| `qcc::qcc()` | `qcc` | シューハート管理図 (xbar・R・S・個別値・p・np・c・u・g、σ の推定法、確率限界、管理外れの点) |
| `qqline()` | `qqline` | Q-Q プロットの四分位点を通る直線 |
| `qqnorm()` | `qqnorm` | 正規 Q-Q プロットの座標 |
| `quantile()` | `quantile` | 標本分位点 |
| `range()` | `range` | 値の `[min, max]` |
| `rank()` | `rank` | 標本の順位 |
| `scale()` | `scale` | 行列の列の中心化と尺度化 |
| `sd()` | `sd` | 標本標準偏差 |
| `qcc::shewhart.rules()` | `shewhartRules` | 管理図の管理外れの点 (管理限界の外と、中心線の片側に続く連) |
| `e1071::skewness()` | `skewness` | 標本歪度 |
| `split()` | `split` | 群に分けた `x` の値 |
| `subset()` | `subset` | 条件を満たすデータフレームの行 (必要に応じて一部の列だけ) |
| `sum()` | `sum` | 値の和 |
| `table()` | `table` | 異なる値の度数表 |
| `tabulate()` | `tabulate` | `bin` に含まれる整数 1..nbins の個数 |
| `tapply()` | `tapply` | 各群の値に関数を適用した結果 |
| `unique()` | `unique` | 重複を除いた値 (最初に現れた順) |
| `var()` | `variance` | 標本分散 |
| `weighted.mean()` | `weightedMean` | 加重平均 `sum(x w) / sum(w)` |
| `xtabs()` | `xtabs` | データフレームの行の、式の変数による分割表: `"~ a + b"` は行を数え、`"n ~ a + b"` は列 `n` を合計する (または `weights`)。 |
| `car::yjPower()` | `yjPower` | Yeo-Johnson 変換 |
| (R にない) | `fromRows` | 行オブジェクトの配列 (JSON や解析した CSV の通常の形) からのデータフレーム |
| (R にない) | `medianChart` | メディアン管理図 (Me-R 管理図、JIS の係数 A4・D3・D4、群の大きさ 2〜10) |
| (R にない) | `toRows` | データフレームの行のオブジェクトの配列 (`fromRows` の逆) |

## 数値計算 (`rStats.js/numerics`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `approx()` | `approx` | 線形補間または定数補間 |
| `pracma::barylag()` | `barylag` | 点を通る重心形式の Lagrange 補間 |
| `constrOptim()` | `constrOptim` | 線形の不等式制約 ui theta - ci >= 0 のもとでの最小化 (optim の周りの適応的な対数障壁)。 |
| `numDeriv::grad()` | `grad` | ベクトルのスカラー関数の勾配 |
| `numDeriv::hessian()` | `hessian` | Richardson 外挿による、ベクトルのスカラー関数のヘッセ行列 |
| `integrate()` | `integrate` | 有限または無限の範囲での 1 変数関数の積分 |
| `numDeriv::jacobian()` | `jacobian` | ベクトルのベクトル関数のヤコビ行列: 第 i 行は i 番目の値の導関数 |
| `nlm()` | `nlm` | 直線探索つきの準ニュートン法による制約のない最小化。 |
| `nlminb()` | `nlminb` | 母数に境界のある関数の最小化。 |
| `deSolve::ode()` | `ode` | 初期値問題 y' = func(t, y, parms)、y(times[0]) = y の解 (`times` の各区間で固定の 1 ステップ) |
| `optim()` | `optim` | 開始点 `par` からの `fn` の汎用の最小化 |
| `optimHess()` | `optimHess` | 勾配の中心差分による、par での fn の数値微分によるヘッセ行列 |
| `optimize()` | `optimize` | Brent の黄金分割探索と放物線探索による、区間上の 1 変数関数の最小値 |
| `polyroot()` | `polyroot` | 多項式 z[0] + z[1] x + ... + z[n] x^n の (複素数の) 根。 |
| `spline()` | `spline` | 与えた点または等間隔の点での 3 次スプライン補間 |
| `splinefun()` | `splinefun` | 点を通る 3 次スプライン (`x` と導関数の階数の関数として) |
| `splinefunH()` | `splinefunH` | 点 `x` で値 `y` と傾き `m` をとる 3 次 Hermite スプライン (`x` と導関数の階数の関数として、データの外では線形) |
| `uniroot()` | `uniroot` | Brent の zeroin による、区間内の 1 変数関数の根 |
| (R にない) | `hermiteInterp` | 値と導関数を与えた n 点を通る 2n - 1 次の多項式の `x` での値 |

## 混合モデル (`rStats.js/mixed`)

| R | rStats.js | 説明 |
| --- | --- | --- |
| `ordinal::anova.clmm()` | `clmmAnova` | 入れ子の累積リンク (混合) モデルの、母数の数の順の尤度比検定 |
| `coxme::anova.coxme()` | `coxmeAnova` | coxme の当てはめの逸脱度分析: 1 つの当てはめでは固定項を順に足す表、複数では coxph・coxme の当てはめどうしの尤度比検定 |
| `lme4::anova()` | `glmerAnova` | glmer の当てはめの固定効果の項の分散分析表 (逐次 Wald 統計量)、または glmer, lmer, glm の当てはめの尤度比検定による比較 |
| `lmerTest::anova()` | `lmerAnova` | lmer の当てはめの Type III, II, I の分散分析表 (Satterthwaite の自由度による F 検定)、または複数の当てはめの尤度比検定による比較 |
| `lme4::bootMer()` | `bootMerGlmer` | glmer の当てはめのパラメトリック・ブートストラップ (R と同じ乱数の流れでシミュレーションし、当てはめ直す) |
| `lme4::bootMer()` | `bootMerLmer` | lmer の当てはめのパラメトリック・ブートストラップ (R と同じ乱数の流れでシミュレーションし、当てはめ直す) |
| `ordinal::clmm()` | `clmm` | 累積リンク混合モデルの当てはめ: 変量効果 `(lhs \| group)` つきの累積リンクモデルを、ラプラス近似または Gauss-Hermite 求積で |
| `lme4::confint.merMod()` | `confintGlmer` | glmer の当てはめの信頼区間 (プロファイル尤度、Wald またはパラメトリック・ブートストラップ) |
| `lme4::confint.merMod()` | `confintLmer` | lmer の当てはめの信頼区間 (プロファイル尤度、Wald またはパラメトリック・ブートストラップ) |
| `lmerTest::contest()` | `lmerContest` | lmer の当てはめの固定効果の対比 L β = rhs の検定 (Satterthwaite または Kenward-Roger の自由度による F 検定または t 検定) |
| `coxme::coxme()` | `coxme` | 変量効果つきの Cox モデルの当てはめ: 変量切片・相関のある変量傾き・入れ子と交差の項・縮小の項、積分部分尤度のラプラス近似を分散について最大化 (R の疎な近似が既定) |
| `lme4::glmer()` | `glmer` | Laplace 近似 (nAGQ = 1)、適応的 Gauss-Hermite 求積 (nAGQ = 2〜100) または罰則付き IRLS の固定効果 (nAGQ = 0) による一般化線形混合モデルの当てはめ |
| `lme4::lmer()` | `lmer` | REML または最尤法による線形混合モデルの当てはめ |
| `lmerTest::ls_means()` | `lsMeans` | lmer の当てはめの固定効果の因子の項の最小二乗平均と、その t 検定と信頼区間: lmerTest の ls_means() |
| `coxme::predict.coxme()` | `coxmePredict` | coxme の当てはめの予測: 使った行の線形予測子 Xβ + Zb (lp、中心化しない) またはその指数 (risk) |
| `lme4::predict()` | `glmerPredict` | glmer の当てはめの予測 (当てはめの行または新しいデータ、選んだ変量効果の項、リンクまたは応答の尺度、標準誤差つきも可) |
| `lme4::predict()` | `lmerPredict` | lmer の当てはめの予測 (当てはめの行または新しいデータ、選んだ変量効果の項、標準誤差つきも可) |
| `lmerTest::ranova()` | `ranova` | lmer の当てはめの変量効果の項の尤度比検定 (項を 1 つずつ縮める、または除く): lmerTest の ranova() |
| `lme4::simulate.merMod()` | `simulateGlmer` | glmer の当てはめからの応答のシミュレーション (R と同じ乱数の流れ) |
| `lme4::simulate.merMod()` | `simulateLmer` | lmer の当てはめからの応答のシミュレーション (R と同じ乱数の流れ) |
| `lmerTest::step()` | `lmerStep` | lmer の当てはめの変量効果の項、次に固定効果の項の後ろ向きの消去: lmerTest の step() |
| `ordinal::summary.clmm()` | `clmmSummary` | 累積リンク混合モデルの要約: 閾値と位置の係数の標準誤差・Wald の z・p 値と、分散成分 |
| `lme4::summary()` | `glmerSummary` | glmer の当てはめの要約 (p 値つきの係数表、固定効果の相関、尺度化された残差の分位点、情報量規準、分散成分、群の数) |
| `lmerTest::summary()` | `lmerSummary` | lmer の当てはめの係数表 (Satterthwaite の自由度と t 検定の p 値つき) |
| `ordinal::vcov.clmm()` | `clmmVcov` | 累積リンク混合モデルの推定値の共分散 |
| (R にない) | `clmmPredict` | 累積リンク混合モデルによる予測: 変量効果を 0 (母集団) またはその条件付き最頻値としたときの確率 |
| (R にない) | `setWarningHandler` | R の警告を受け取る関数の設定 (前の関数を返す) |
