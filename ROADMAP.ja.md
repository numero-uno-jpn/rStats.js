# ロードマップ

[English](ROADMAP.md) | 日本語

> この文書は [英語版](ROADMAP.md) の訳です。内容が食い違うときは英語版が正です。

## 目標

R の `stats` パッケージ (と `base` の関連部分) の数値計算の中核を、R と同じ関数名・既定値・数値
結果のまま、素の TypeScript でカバーすること。対象は分布、記述統計、仮説検定、線形モデル、特殊関数、
数値計算、線形代数の基本、さらに医学・生物学・心理学の研究の解析です。
R を oracle とし、すべての関数を R の出力と照合します。R 自身が不正確な箇所では高精度の参照値と
照合します ([docs/ja/accuracy.md](docs/ja/accuracy.md) を参照)。1.35.1 からは、新しい関数をオプションと入力の軸の網羅の
配列でも R と照合し、それを済ませてからその関数を加えた版を公開します ([CONTRIBUTING.ja.md](CONTRIBUTING.ja.md))。

狙いは空白を埋めることです。JavaScript には分布と特殊関数のライブラリ (正確で範囲も広い
[stdlib-js](https://github.com/stdlib-js/stdlib) など) や記述統計のライブラリがあり、R 自体も
WebAssembly (webR) でブラウザ上で動きますが、その代わりに数十 MB のダウンロードが要ります。
欠けているのは、分布からモデルまで、R の `set.seed()` の乱数列も含めて、結果が R と一致すると
信頼できる軽いライブラリです。

優先するのは、医学・生物学・心理学の研究で使われる解析です。R の `stats` にその関数がないときは、
広く使われている CRAN のパッケージ (`car`、`emmeans`、`survival` など) を照合先にし、ほかの
パッケージと同じ日付のスナップショットから oracle のイメージに入れます。

SciPy (`scipy.stats`、`scipy.special`、`scipy.linalg`) は移植元のコードであり、何が役に立つかの
手がかりでもありますが、目標ではありません。R に対応するもののない関数は R と照合できないので、
優先しません。

## 現状

1.52.3: 同じ比較で見つけた誤りの直し。0/1 の共変量のある `lsMeans`、分離したデータの `glmConfint` の限界、対応のある要因の `lmerStep`・
`jointTests`、`scale` のある `clm`。`ppr` の `beta` を R と同じ単位にしました。追加: `pairedPropDiffCI`。

1.52.2: 同じ比較で見つけた誤りの直し。多くは推定値が無限大になる分離したデータ (`glm`・`glmer`・`multinom`・`polr`・`geeglm`・`coxph`・
`coxZph`)。ほかに、尤度の低い山での停止 (`scale` のある `clm`、単位根のそばの `arima`、cauchit リンクの `clmm`)、群の人数が割り切れない
ときの比率の検出力 (`epiSsequb`)。追加: `gamesHowellIntervals`。

1.52.1: 誤りの直しだけ。乱数のデータでの R との比較を昼夜続けて見つけたもの: 尤度の低い山での停止 (`xreg` のある `arima`、`rmaMv`、
cauchit リンクの `clm`・`polr`・`clmm`・`glm`)、尺度の悪いデータでの標準誤差 (`rlm`・`geeglm`・`clm`・`emmeans`)、エラーで止まる
当てはめ (`nls`・`glmNb`・`geeglm`・`structTS`)、`step` の既定の向き。

1.52.0: 数値の探索で解く関数を、多数の開始点と比べて測り、低い山に止まるものを直した (`ets`・`arima`・`holtWinters`・`factanal`・
`structTS`・`omega`・`nls`・`rmaMv`)。`glmnet`・`glmer`・`clmm`・`smoothSpline`・`loess`・`fisherTest` の高速化。

1.51.1: すべての公開関数の呼び出しの R のコード (`/r-code`。947 のうち 871 がコードを返し、残りは理由を返す)。

1.51.0: 呼び出しの R のコード (`/r-code`: `glm`、分割表の効果量、メタ分析、推定周辺平均、混合モデル) と、R との照合で見つけた誤りの
直し (`ets`・`corTest`・`emmeans`、`subset` のある `lmer`・`glmer`)。

1.50.0: 推定した重みを考えに入れた因果推論のモデル (`lmWeightit`・`glmWeightit`・`coxphWeightit`)、`survfit` の `cluster`、長いデータの
平均・分散・検定・並べ替え・`lm` の高速化、R との照合で見つけた誤りの直し (`rq`・`ets`・`smoothSpline`・`loess`・`coxph`・`rma` など)。

1.49.3: 42 の関数 (関数の組を含む) を乱数のデータで R と照合して見つけた誤りの直し (`rlm`、`smoothSpline`、`survreg`、`nls`、
`geeglm`、`coxZph` など) と、`timeROCCompare` の調整済み p 値の約 1000 倍の高速化 (experiments/fuzz-nucbox-2026-12-25.ja.md)。

1.49.2: 誤りの直しだけ。全体の独立レビューと全関数の横断で見つかった約 450 件。黙って受け付けていた誤った入力はエラーにした
(experiments/fix1492/、experiments/review2/)。

1.49.1: 速さだけ (結果はビット単位で同じ)。1 回の呼び出しの中で 2 度計算していた平均・中心化・当てはめ・尤度と、長いデータの並べ替え
(experiments/dup1491-log.md、数える道具は scripts/duplicate-work.mjs)。

1.49.0: 用語と文献。`format` の表示で、英語の語の別の意味に訳されていた語を 8 言語で (英語そのものも) 直した。フォームの文を
rStats-CS の中に 8 言語とも同じ扱いで置き、多義語の意味の表を付けた (spec/rstats-cs/locales)。関数ごとの文献を API のページに
出した (docs/references)。`cumulRmaMh` の `order` の欠測を metafor と同じにした。experiments/usage-na、references、spec-locales、format-terms。

1.48.0: 1.47.0 の残り (briefs/w148/plan.ja.md)。rStats Studio の要望 (`cor`・`cov`・`covWt` のデータフレーム、ネットワーク・メタ分析の
逆変換、`grubbsTest` の両側の p)、lme4・lmerTest の選択肢と関数 (`weights`・`offset`・`subset`・`control`・`start`・Kenward-Roger・`ranova`・`lsMeans`・
`lmerStep`)、Cox モデルの残差・正確な同順位・concordance と、層と計数過程の当てはめからの曲線、pROC の `ci.se`・`ci.sp`・`ci.thresholds`、
metafor の rma.mh・rma.peto の 1 つ抜きと累積の分析、R のほかの乱数の種類と分布の関数の引数の使い回し、wilcox.test の同順位のある正確な区間を
R-devel に、forecast 9.1.0。対応しない項目の台帳に残っていたものはユーザーの決定で絞り、ほかは「対応しない」で閉じた。差異 D1555〜D1593。
experiments/w148-log.md。

1.47.0: 当面の完成版 (briefs/w147/completion-plan.ja.md)。警告の 8 言語の訳 (`translateWarning`、`format` の警告の一覧) と
APA 形式の結果の文 (`report`)。R との照合で残っていた誤りと数の違いを直し、乱数の照合の UNRESOLVED の差は、直すか理由つきで
記録するか絞り込んだ。照合の一覧のすべての選択肢と値を新しい分野 `gaps` で R と照合し、rStats-CS の説明を埋めた。差異 D1495〜D1554。
experiments/w147-log.md。

1.46.0: アプリ (rStats Studio・rstats-ui 0.2.0) のための版。`levels` で、2 値・多値の入力の符号を値で指定する ("dead"/"alive"、対照群、
順序のある応答の並び。64 関数)。`dataUsage` で、すべての検定・当てはめ・当てはめから作る結果が、数えた単位・使った数・除いた数を
理由と行ごとに報告する。rStats-CS に、データの入力の役割と受けられる尺度と、2597 のエラーの条件ごとの実行前の検査の規則
(または規則がない理由。752 はライブラリを流して確認済み) を足した。`format` は glmSummary・予測・cuminc・meta のサブグループ・
trim-and-fill を研究名つき・比の指標は指数変換して並べ、manova・ca・kmeans・尺度構成法の名前つきの表も表として並べる。途中で見つけた
誤り: EM1、DU1〜DU3。設計は briefs/levels/、記録は experiments/levels146-log.md。

1.45.1: デバッグの版 (新しい関数はない)。生存時間の関数の配列版の打ち切りの印を、R の `Surv()` と同じく 0/1・1/2・論理値で
読む (読み方は 1 か所に)。固定の 2 値の監査で見つかった黙って誤る 7 件 (EV1〜EV7)、カテゴリの順序の誤り 6 件 (OR1〜OR6: lda の
groupLevels、naiveBayes・glmnet・lda・loglm の数のクラス、contrast の ref)、分散分析の表の `format` で欠けたセルを空欄に (PF1)。
briefs/levels/audit.md・order-audit.md、experiments/levels-log.md。

1.45.0: rStats-CS (すべての公開関数の、言語に依存しない仕様。spec/rstats-cs、repo の中だけ: 923 の JSON の契約を TypeScript の
宣言と照合。表示名・選択肢の当てはまる条件・値の範囲・エラーの条件は LLM が下書きし、ライブラリを実際に流して確かめた) と、その
確かめで見つかった 19 の誤り (pretty・tabulate がプロセスごと落ちる、選択肢と範囲の検査の抜け。reliability/bugs.json の SI1、
LB1〜LB18)。これを使う設定画面のパッケージは別に出す。experiments/cs145-log.md。

1.44.7: デバッグの版 (新しい関数はない)。ROC 曲線の Obuchowski の分散を論文の式 4 に戻した (pROC と同じ。標本サイズを
保守的にするため A-B の共分散の項を意図して外す。報告 R005 と論文の確認の後、1.28.0 の Choice 16 を取り下げ)。
experiments/r005-obuchowski-paper.md。

1.44.6: デバッグの版 (新しい関数はない)。位置で与えた数の NaN (R の NA): 数の位置の引数すべてに NaN を与えて点検 (省略できる
12 個、122 関数の 293 呼び出し)。ma の order、powerFree1wayTest の n、kpssStatistic の lag、kmeans の centers を修正。
experiments/posnan1446-log.md。

1.44.5: デバッグの版 (新しい関数はない)。NaN を与えた選択肢も、1.44.3 からの null と同じく R の NA としてエラーに (黙って既定値に
なっていた 65 組と中で壊れていた 3 組、契約の監査の option-nan)。experiments/nan1445-log.md。

1.44.4: デバッグの版 (新しい関数はない)。1.44.3 の保留の件を設計した R の probe で決着、特殊関数と時系列の残りを GLM-5.3 Flash で
小さく分けてレビュー、位置の引数の null も選択肢の null と同じくエラーに。cpgram は Nyquist の点だけを除く (D1472)。
experiments/review1444-log.md。

1.44.3: デバッグの版 (新しい関数はない)。CSV の読み込み・混合モデル・回帰・メタ分析・すべての検定の独立レビュー、残りの分野の
GLM-5.3 Flash のレビュー (Claude が点検)、契約の監査の option-null。約 150 件の誤りを直し、選択肢の null は R の NA として
エラーに (分布の母数は NaN のまま)。experiments/review1443-log.md。

1.44.2: 読みやすい出力 (`format`・`print`・locale) のデバッグの版 (新しい関数はない)。利用者のデータの列名をそのまま
出す (訳さない・語に分けない)、例に出るすべての欄に 8 言語の label、機械の点検・Jev (判定の AI) による例と端のケース
85 値の判定・独立レビュー 2 回で見つかった表示の誤りを直した (emmeans の pairwise のリスト、分割表、tapply の配列、
2 つの母数、名前つきの行列)。wilcox.test の条件付き区間の水準は据え置き (R018 に返事)。

1.44.1: デバッグの版。1.44.0 の後のデバッグの段階の最初の版 (新しい関数はない: ユーザー、2026-12-12)。R との照合で見つからな
かった誤りを、独立レビュー (モデルの当てはめの共通部・データファイルの読み込み・emmeans・生存時間解析・版の変更)、公開して
いるすべての関数の契約の監査、NIST の参照データで見つけて直した。`null` で与えた欠測値は、すべての関数の数の入力で欠測値に
なった (約 330 の関数が 0 と数えていた)。新しいページ docs/ja/reliability.md に、確かめ方を数で示し、公開した版で見つかった
誤りをすべて載せる。

1.44.0: 標本サイズと検出力。EZR と ReactiveStat の標本サイズのメニューを覆う (EZR は覆う範囲の参考で、同じ数を出す対象では
ない: ユーザー、2026-12-11)。TrialSize の比較試験 (比率・平均・登録期間のある指数分布のハザード・Cox モデル。差・同等性・
非劣性・優越性) と McNemar 検定、WebPower の反復測定分散分析と相関、ランダム化第 II 相の選択デザイン。R と 5370 件、網羅の
配列 (1962 件、分野 ssize) で照合。分析の手引き 15 章 (EZR と ReactiveStat のメニューとの対応表つき)。あわせて、a が大きく
b が 1.4・1.8 の近くの `pbeta` (最大 3e-9)、t 検定の式の形の名前の `format` の訳 (1.39.0 から) を直し、文書を整備
(JavaScript の開発者のための手引き、API リファレンスの表紙、精度、日本語の用語の統一)。

1.43.0: 欠測値。R の `na.action` ("omit"・"exclude"・"fail") を 24 の当てはめの関数と 13 の検定の式の形に、`naResid`、
群ラベルの欠測を R が因子の NA を除くのと同じく除く、データフレーム・新しいデータ・時系列の欠測値。欠測値の置き場所の網羅の
配列で R と照合 (4664 件)。分析の手引き 14 章。候補として残したもの: `decompose`・`thetaf`・`pp.test` で系列の端の NA を R の
ように受け付けること (D1443)、欠測値が複数のときの `na.interp` の補間 (D1444、未解明)。

1.42.1: glm の反復の点検。一歩の半減が失敗したときは前の反復を返し、一歩の階数が下がったとき (分離したデータ) は半減しない。
0 と 1 の間の `maxit` は 1 回反復。glm の選択肢の網羅の配列で負の二項の分布族を照合。D1419 は R の丸めだと分かった。

1.42.0: 負の二項回帰 (MASS の `glm.nb`・`negative.binomial`・`theta.ml`・`theta.md`・`theta.mm`・`anova.negbin`)。theta を
スコアの根まで求め、尤度の局所的な極大をすべて見つけ、データに過分散がないときは Poisson 極限。glm の当てはめを受ける関数が
その当てはめをそのまま受けます。参照値と網羅の配列で R と照合し、MASS への報告の文案を作りました (R071〜R074)。

1.41.1: double の範囲の端でエラーなしに NaN や誤った値を返す関数の調査 (本物の誤り 2 件を修正: `coxme` の時刻、`tobit` の
Log(scale) の z)、`format` の数値表示の端、独自の描画のための `localeEn` と `resolveText`、R から来た人向けに書き直した分析の
手引き 12 章。1.41.0: 当てはめを受け取る関数のための状態を、結果のフィールド (ただのデータ) に (ほかの言語への移植のため)。
1.40.2: 端のケースの点検 (1.38.0 の関数をすべての軸で R と、R が方法を切り替える大きさ、尺度と平行移動での不変性) と、見つかった
誤りの修正。1.40.1: プログラムを書く人への案内を `format` の文字の外に。1.40.0: `format` の言葉をほかの 6 言語で (`/locales`)。
1.39.0: 結果の読みやすい出力 (`/format`: `format`・`print`・`toBlocks`。英語・日本語・独自の言語)。1.38.1: クリーンルーム前に
書いたコードの棚卸しと、デモの一つ前の版へのフォールバック。1.38.0: 分類とクラスタリング (`silhouette`・`ckmeans`・
`classIntervals`・`naiveBayes`)。
1.37.1: 長いベクトルの `mean`・`variance`・`sd`・`cov`・`cor` を 1.5〜3.8 倍速く (結果のビットは同じ)。
1.37.0: Stata のファイルの読み込み (`readDta`、Stata 4〜19 の形式 104〜121)。Stata 自身の説明から書き、Stata の拡張欠測値とそのラベルにも対応。
haven・foreign・試験が書いたファイルと網羅の配列で haven と照合。haven を超えて、形式 120・121、2 進の strL、`%tC` のうるう秒、古い形式の
文字コードにも対応。1.36.0: データファイルの読み込み、新しい入口 `/io`。SAS (`.sas7bdat`・`.xpt`)・SPSS (`.sav`・`.zsav`・`.por`)・Excel (`.xlsx`) を haven と
readxl と同じく、CSV・TSV を base R の `read.csv` の仲間と同じく読み、網羅の配列で R と照合。R を超えて、日本語の UTF-8・
Shift_JIS・EUC-JP の自動判定と、壊れた CSV を読めるだけ読むこと (R と同じ動きは `strict: true`)。デモの「データファイル」タブで
ファイルやサンプルファイルを読めます。1.35.1: export しているすべての関数 (805 個) の、オプションと入力の軸の網羅の配列での R との照合 (14 分野・約 12 万件) と、
見つかった誤りの修正 (普通の呼び出しの結果が変わったものもあります。CHANGELOG を参照)。1.35.0: それまでの版で決めて含めていなかった 4 分野の残り (推定周辺平均、混合モデル、metafor、診断の精度・生存時間解析・検出力。
新しい関数 22 個と多くの新しいオプション)。1.34.1: 乱数で作った入力とオプションの組み合わせ、R とパッケージの実データでの R との照合 (7 分野・15311 件) と、見つかった誤りの
修正。1.34.0 (2026-12-03): repo 全体の点検 (すべての関数を R か参照値と、退化した入力でも照合、すべての結果に R の警告、どのコードも
実行できるデモ)。それまでに、2026-11-24 の計画の 10 項目 (傾向スコアから描画用のデータまで、1.12.0〜1.21.0) と、2026-11-29 の
計画の 7 項目 (1.22.0 の式、1.23.0 と 1.24.0 の推定周辺平均、1.25.0 の順序のあるモデル、1.26.0 の生存時間解析、1.27.0 のメタ分析の続き、1.28.0 の検定の残り) と、2026-12-01 の計画の 5 つの版 (R 本体の統計の小さくてよく使うもの、1.29.0。平滑化、1.30.0。最適化と尤度、1.31.0。時系列、1.32.0。残り、1.33.0) は済みました。関数の一覧は [README](README.ja.md)、R の関数と
rStats.js の名前の対応は [docs/ja/r-functions.md](docs/ja/r-functions.md)、R との既知の違いは
[docs/ja/differences-from-r.md](docs/ja/differences-from-r.md) にあります。

## 完了した分野

| 分野 | 内容 |
|---|---|
| 特殊関数 | `gamma`、`lgamma`、`beta`、`lbeta`、`choose`、`lchoose`、`factorial`、`lfactorial`、`digamma`、`trigamma`、`psigamma`、Bessel 関数、`erf`、`erfc`、`erfinv`、`erfcinv`、`gammainc`、`perm`、R の C API の `log1pmx`、`lgamma1p`、`log1mexp`、`log1pexp` |
| 確率分布 | R の `stats` の 20 の分布すべての d/p/q (`lowerTail`・`logP` つき、スチューデント化された範囲を含む)、非心 χ²・t・F・ベータ、extraDistr の逆ガンマ・Kumaraswamy・Pareto・三角・Laplace・arcsine、`distSummary`。多変量正規と t (mvtnorm の `pmvnorm`・`pmvt`・`qmvnorm`・`qmvt`、決定的。1.23.0)。2 標本 Smirnov 分布 (`psmirnov`・`qsmirnov`・`rsmirnov`)、`pbirthday`・`qbirthday`・`rWishart` (1.29.0) |
| 乱数 | `set.seed()` と同じ乱数列の Mersenne-Twister、`RNGkind` (L'Ecuyer-CMRG と `parallel` の乱数列、`sample.kind = "Rounding"`)、26 の `r*` 関数、`sample`、`r2dtable`、`mvrnorm` |
| 記述統計とデータ | R の要約 (9 種類の `quantile`、`rank`、`cov`/`cor`、`table`、`cut`、`hist`、`ecdf`、`scale`、`density`、`lowess` など)、e1071 と DescTools の関数 (`skewness`、`kurtosis`、`geometricMean` など)。データフレーム (`completeCases`、`subset`、`merge`、`aggregate`、`pivotLonger`、`pivotWider`、`fromRows` など)。管理図 (qcc: Shewhart 管理図、cusum、ewma、OC 曲線、工程能力、T2。1.18.0)。分割表 (`xtabs`・`ftable`・`addmargins`・`prop.table`・`margin.table`。1.29.0)。`medpolish` (1.33.0) |
| 仮説検定 | R の `htest` の関数 (t・χ²・Fisher・Wilcoxon・相関・二項・Poisson・比率・McNemar・分散・Bartlett・Kruskal-Wallis・Friedman・Quade・Fligner・Mood・Welch の分散分析・Shapiro-Wilk・Mantel-Haenszel・Ansari・Kolmogorov-Smirnov・`pairwise*`・`p.adjust`) と式の入口。Brunner-Munzel、Levene、Jonckheere、Cochran の Q、nortest、TOSTER の同等性の検定 (t、1.35.0 から対数・Wilcoxon・ブートストラップの t も)、Tamhane の T2、Page、Grubbs。分割表と比率 (DescTools と exact2x2 の区間と検定、Boschloo、G 検定、Stuart-Maxwell など)。R 4.6 の `free1way.test` と `rfree1way`・`power.free1way.test` (1.33.0) |
| 多重比較 | PMCMRplus (Steel-Dwass、Dunn、Steel、Dunnett、Games-Howell、Tukey。Kruskal-Wallis と Friedman の後の Conover と Nemenyi の検定、Williams と Shirley-Williams の傾向検定、Scheffé、1.28.0)、DescTools の ScheffeTest (1.28.0)、`dunnTest`、multcomp の Dunnett (厳密)、`TukeyHSD` |
| 効果量・検出力・サンプルサイズ | effectsize (Cohen の d、Hedges の g、η²・ω²・ε² と厳密な限界)、`power.*.test`、pwr。epiR の試験デザインと単純な推定 (1.35.0)、exact2x2 の `powerPaired2x2` と標本サイズの探索 (1.35.0)、powerSurvEpi (パイロットデータ・交互作用・層別の形は 1.35.0)、clinfun の `ph2simon`・`ph2single`・群逐次デザイン (1.35.0)、TrialSize の比較試験と McNemar 検定、WebPower の `wp.rmanova`・`wp.correlation`、ランダム化第 II 相の選択デザイン (1.44.0) |
| モデル式 | すべての式の入口で R の呼び出し (`log()`、`poly()`、`ns()`、`bs()`、`scale()`、`factor()`、`offset()`、変換した応答、`.`) と新しいデータでの safe prediction。coxph・survfit・survreg・coxZph の `Surv()`・`strata()`・`cluster()` (1.22.0。[docs/ja/formulas.md](docs/ja/formulas.md)) |
| 線形モデルと分散分析 | `lm`、`glm` (すべての族とリンク) と要約・残差・影響の指標・予測・プロファイルの `confint`・`anova`。`Error()` の層つきの `aov`、car の `Anova` (II 型と III 型)、afex の `aov_ez`、`mauchly.test`。sandwich の `vcovHC`・`vcovCL` と lmtest の `coeftest`。`step`、`stepAIC`、`drop1`、`add1` (1.15.0)。survey の `svyglm`。影響診断 (`influence.measures`・`dfbeta`・`dfbetas`・`dffits`・`covratio`・`lm.influence`。1.29.0)。`model.tables`・`se.contrast` (`Error()` の層にも)・`proj`・`replications`・`alias`・`dummy.coef` (1.33.0) |
| 推定周辺平均 | emmeans の `emmeans`、`ref_grid`、`contrast` (12 の方法、交互作用の対比と単純効果)、`pairs`、`emtrends`、`joint_tests`、`regrid` と、すべての調整 (tukey・scheffe・sidak・bonferroni・dunnettx・mvt・p.adjust の方法) つきの要約。lm・aov・glm・manova・lmer・glmer に対応。応答の尺度 (確率・率・オッズ比)。pbkrtest の Kenward-Roger の df と調整した共分散 (`kenwardRoger`) (1.23.0、`/emmeans`)。同等性・非劣性・非優越性の検定 (`delta`)、入れ子の因子 (`nesting`)、`exclude`/`include` (1.24.0)。clm・clmm・polr の当てはめと順序のモードに対応 (1.25.0)。coxph・coxme の当てはめに対応 (1.26.0)。偏りを補正した逆変換、両辺の specs、`mult.levs`、反事実、joint tests の "(confounded)" の行、比較の矢印 (1.35.0) |
| 混合モデル | lme4 の `lmer` と `glmer` (Laplace と適応的 Gauss-Hermite) と要約・予測・プロファイルと Wald の `confint`・`simulate` (1.35.0 から `nAGQ > 1` の当てはめのプロファイル、パラメトリック・ブートストラップ、`bootMer`、`simulate` の `newdata` と `newparams` も)。lmerTest の Satterthwaite の検定と I・II・III 型の `anova`。ordinal の `clmm` (1.25.0)。coxme の `coxme` (1.26.0) (`/mixed`) |
| 回帰 | MASS の `polr`・`rlm`・`stepAIC`・`nls` と自己開始モデル、quantreg の `rq`、geepack の `geeglm`、glmnet、nnet の `multinom` (1.14.0)、AER の `tobit`、`betareg`、`loglin`・`loglm` (1.17.0)、MASS の `glm.nb`・`negative.binomial`・`theta.ml`・`theta.md`・`theta.mm`・`anova.negbin` (1.42.0)、BradleyTerry2 の `BTm` と qvcalc (1.18.0)、ordinal の `clm` (名義効果と尺度効果、`nominal_test`・`scale_test`) (1.25.0)。`stats4::mle` とそのプロファイルと区間、`nls` の自己開始モデルと `getInitial` (1.31.0)。Tukey の `line` (1.33.0) (`/regression`) |
| 生存時間解析 | `survdiff`、`survfit` (重みつき・ロバスト・計数過程のデータも)、`coxph` (strata、cluster、ロバスト分散。スコア残差と dfbeta 残差は 1.35.0)、`coxZph`、`survreg`、`clogit` (1.12.0)、cmprsk の `cuminc`・`crr` (1.35.0 から `cengroup` も)、survRM2 の `rmst2`。時間依存 ROC (timeROC、survivalROC。1.19.0。survivalROC の最近傍推定量は 1.35.0)。`survfit` の `scale` (1.35.0)。frailty 項 (gamma と gaussian)、`tt()` 項、層との交互作用、`survSplit`、`tmerge` (1.26.0) |
| 診断の精度と一致 | pROC (`roc`、`auc`、`ci.auc`、`roc.test`、`coords`。部分 AUC の区間と検定、特異度・感度の検定、`var`、`cov`、`power.roc.test`、1.28.0。Venkatraman の検定、平滑化した曲線と多クラスの曲線、`ci.coords`、1.35.0)、epiR の `epi.tests` (Youden 指数と NND は 1.35.0)、Bland-Altman (回帰に基づく一致の限界と反復測定の一致の限界は 1.35.0)、mcr の測定法の比較の回帰 (1.35.0 からすべての方法)。irr の κ・ICC・Kendall の W (1.28.0)、psych の ICC (1.35.0 から欠測した評定も)・α・ω、`polychor`、`polyserial`、`factanal` |
| メタ分析 | metafor の `escalc`、`rma` (14 の推定量。PMM・GENQ・GENQM と利用者の重みは 1.35.0。メタ回帰)、`confintRma`、`predictRma`、`regtest`。meta の `metagen` から `trimfill` まで。netmeta (1.20.0)。metafor の `rma.mh`、`rma.peto`、`rma.glmm`、`rma.mv` (profile・confint・predict・robust・vcalc とともに)、`ranktest`、`emmprep` (1.27.0)。rma.mv の既知の相関行列と CAR・空間・GEN の構造、robust の CR2、vcalc の `time2`・`rvars`、rma.glmm の RR・RD・PLN・PR (1.35.0) |
| 媒介と調整 | mediation の `mediate`、interactions の単純傾斜と Johnson-Neyman、Sobel、モンテカルロ、調整媒介 (1.16.0) |
| 因果推論 | Matching の `Match`、cobalt のバランス表、tableone の SMD (1.12.0)。WeightIt の `weightit` と切り詰め・要約 (1.13.0) (`/causal`) |
| 多変量解析 | `manova`、`lda`、`cancor`、`dist`、`hclust`、`kmeans`、`cmdscale`、ca の `ca` と `mjca`、`sammon`、`isoMDS`。`mahalanobis`・`cov.wt`・`cov2cor`・`princomp`・`varimax`・`promax` (1.29.0) (`/multivariate`) |
| 時系列 | `acf`、`pacf`、`ccf`、`arima`、`ar`、`HoltWinters`、`stl`、`decompose`。forecast の `Arima`・`auto.arima`・`ets` と補助関数。tseries の検定 (1.20.0)。スペクトル (`fft`・`spec.pgram`・`spec.taper`・`spectrum`・`cpgram`・`kernel`・`kernapply`)、ARMA の道具 (`ARMAacf`・`ARMAtoMA`・`acf2AR`・`arima.sim`)、状態空間モデル (`StructTS`・Kalman の関数・`tsSmooth`) (1.32.0) (`/timeseries`) |
| 平滑化 | `loess`・`smooth.spline`・`supsmu`・`ksmooth`・`runmed`・`smooth`・`isoreg` (1.30.0)。splines パッケージ (`bs`・`ns`・`splineDesign`・`interpSpline`・`periodicSpline`・`backSpline` など) と `ppr` (1.33.0) (`/smoothing`) |
| 描画用のデータ | R の図が描く値を、どの描画ライブラリにも渡せる行として: 生存曲線と ROC 曲線、フォレスト・ファンネル・ネットワークの図、Q-Q プロット、密度、箱ひげ図、plot.lm の診断、予測、樹形図、バイプロット (1.21.0)、emmip と周辺平均 (1.23.0)、順序のあるモデルの確率 (1.25.0)、生存表と Cox のフォレストの図 (1.26.0)、L'Abbé と Baujat の図と metafor のほかの当てはめのフォレストの図 (1.27.0)、Bland-Altman プロットと管理図 (1.28.0)、周辺平均の比較の矢印 (1.35.0) (`/plot`) |
| 線形代数と数値計算 | R の行列の関数 (R のピボットつきの `qr`、`chol`、`solve`、`svd`、`eigen`、`lu`、`prcomp`、`ginv`、`schur`、`expm`)。`integrate`、`optimize`、`optim` (6 つの方法、R と同じ反復)、`uniroot`、スプライン、`ode`、numDeriv。`nlm`・`nlminb`・`constrOptim`・`polyroot` (1.31.0) |
| jStat | jStat のすべての関数に置き換えがあります ([docs/ja/migrating-from-jstat.md](docs/ja/migrating-from-jstat.md)) |

## 次の予定

まだ決めていません。各版の範囲 (関数、オプション、Choices) は、始める前にユーザーと決めます。

これまでに済んだ計画: 2026-11-24 の計画 (傾向スコアから描画用のデータまで、1.12.0〜1.21.0)。2026-11-29 の計画 (式、
推定周辺平均、順序のあるモデル、生存時間解析、メタ分析、検定の残り、1.22.0〜1.28.0。[分析の手引き](docs/ja/guide/README.md)
の第 1〜6 章も)。2026-12-01 の計画: R 本体の統計 (base R の stats・splines・stats4) で rStats.js になかったものを 5 つの版で
(小さくてよく使うもの 1.29.0、平滑化 1.30.0、最適化と尤度 1.31.0、時系列 1.32.0、残り 1.33.0。第 7〜11 章も)。`stats` の
457 個の関数のうち [docs/ja/r-functions.md](docs/ja/r-functions.md) にないものの多くは、別の名前 (`summary.lm` に対する
`lmSummary`)、式の中の関数 (`poly`・`ns`・`bs`)、R の仕組みの関数 (総称関数、`model.frame`) です。

候補 (この順。ユーザーの決定、2026-12-05。データファイルを 2026-12-07 に先頭へ。その 1 版目は 1.36.0、2 版目の Stata の `.dta` は 1.37.0): まず **データファイルの読み込み**。
R の haven・foreign・readxl と同じように読む: ファイルの中身 (ArrayBuffer。ブラウザでも動くように) から、値ラベル・変数
ラベルつきのデータフレームを返す。新しい入口 (`/io` など) にして、ほかの分野の大きさを増やさない。読み込み器は同じ作者の
作業用のリポジトリ rDataIO.js (非公開。MIT。クリーンルームの記録もコードと一緒に取り込む。
ReadStat (MIT) を告知つきで移植) で書いたもので、そのリポジトリの履歴は持ち込まずに取り込む。2 つの版で (ユーザーの決定、
2026-12-07: CSV・TSV を 1 版目へ): 先にそこで読める 6 形式 (SAS の `.sas7bdat`、SAS transport の `.xpt` V5・V8、SPSS の
`.sav`・`.zsav`・`.por`、Excel の `.xlsx`) を rStats.js のデータフレームにして、haven・readxl が書いたファイルの網羅の配列
(と公開のファイル) で照合し、日本語 (UTF-8・Shift_JIS。宣言のないファイルは自動で判定。R の上位互換) に対応する。同じ版で
CSV・TSV を base R の `read.csv`・`read.csv2`・`read.delim`・`read.table` と同じように読む (`type.convert`。RFC 4180・R の文書・
実験から新しく書く。結果を変えるオプションを広く入れて網羅の配列で照合する。日本語の扱いは同じで BOM にも対応)。次の版で
Stata の `.dta` (104〜121、1.37.0)。1 版目 (1.36.0、入口 `/io`) で決めたこと (ユーザーの決定、2026-12-07): 関数は haven・readxl
の名前 (`readSas`・`readXpt` (V5・V8 は自動で判定)・`readSav` (`.sav` と `.zsav`)・`readPor`・`readXlsx`、`asFactor`)。値ラベルは
haven と同じく数値の符号のまま返し、ラベルは別に持つ (`asFactor` で文字列の列と水準に)。日付と時刻は R の内部の数値
(Date は 1970-01-01 からの日数、POSIXct は秒、UTC。文字列にもできる)。すべて同期 (解凍は RFC 1951 から新しく書く。
ブラウザの DecompressionStream は使わない)。haven・readxl のオプションのうち結果を変えるものを広く入れ、網羅の配列で照合する。
書き出しと低水準の部品 (解凍・浮動小数点の変換など) は公開しない。
2 版目 (1.37.0、Stata の `.dta`) で決めたこと (ユーザーの決定、2026-12-08): 関数は `readDta` で haven の `read_dta` の
オプション。形式 104〜121: 113〜121 は Stata 自身のプログラマ向けの説明 (online help の `dta`・`dta_113`〜`dta_121`) から書き、
Stata が説明を載せていない 104〜112 は ReadStat (MIT、告知つき) から移植する。haven・foreign が書ける版は R と直接照合し、
残りは試験で書いたファイルを haven に読ませる。120・121 (Stata 18 の別名変数。R は読めない。R の上位互換) は Stata の説明と
だけ照らす。102・103 (説明も照合の相手もない) は理由を述べるエラーで止める。拡張欠測 `.a`〜`.z` はデータでは null にし、種類を別に持つ
(`asFactor` は haven の `as_factor` と同じくその値ラベルを水準にする)。`%td` は日付、`%tc`・`%tC` は日時、週〜年の書式は
haven と同じく数のまま。形式 118 より前 (文字コードを宣言しない) は 1.36.0 の自動判定 (UTF-8・Shift_JIS・EUC-JP・
windows-1252、警告つき) で読み、`encoding: "windows-1252"` で haven と同じに (`readSav`・`readSas` と同じ形)。
次に (ユーザーの決定、2026-12-08) **1.37.1: 長いベクトルの記述統計の速さ**: `mean`・`variance`・`sd`・`cov`・`cor` (と同じ和を使うもの) が、
100 万個でほかの JavaScript のライブラリの 30〜80 倍の時間がかかっていた (2026-12-08 の記事の測定。double-double の和のため)。結果の
ビットを 1 つも変えずに速くする (全体の試験と、乱数の入力での新旧の一致で確かめる)。その後 (1.38.0) **分類とクラスタリング**。[simple-statistics](https://simple-statistics.github.io/) にあって rStats.js の `kmeans`・
`hclust`・`cutree`・`lda` で足りないもの: シルエット幅 (`cluster::silhouette`)、階級の区切り (`classInt::classIntervals`:
Fisher-Jenks・Jenks・等間隔)、単純ベイズの分類器とその予測 (`e1071::naiveBayes`・`predict`: 数値の列は正規分布、
カテゴリの列は Laplace 平滑化つきの度数)、1 次元の最適な k-means (`Ckmeans.1d.dp`。参照のイメージに
足して、関数を呼ぶだけの黒箱として照合する: ユーザーの決定、2026-12-08)。関数 6〜8 個、1 版の大きさ。`classIntervals` は R にある
style をすべて (ユーザーの決定、2026-12-08: 案どおりの範囲)。1.38.0 で済み: `silhouette`・`ckmeans`・`classIntervals` (14 の style すべて。
乱数を使う style も R と同じ乱数の状態を残す)・`naiveBayes`・`naiveBayesPredict`。simple-statistics のパーセプトロンは入れない
(対象外の節)。その後 (1.39.0) 新しい入口 `/format` で**結果の読みやすい出力** (ユーザーの決定、2026-12-08: R の `print` と
同じくらい手軽に、ただし R の書式そのものは写さず、多言語で): どの結果にも使える `format`・`print`・`toBlocks`。検定と
当てはめたモデルは R の表示に近い並べ方、ほかは項目ごと。英語と日本語 (`localeJa`)、または自分で作る言語。1.39.0 で済み。
その後 (1.40.0、ユーザーの決定 2026-12-09) `/locales` でその言語を 6 つ追加: 中国語 (簡体字)・韓国語・スペイン語・ドイツ語・
フランス語・ポルトガル語 (ブラジル)。機械翻訳し、jamovi の訳と照合。1.40.0 で完了。続いて 1.40.1・1.40.2・1.41.0・1.41.1 (現状を参照)。その後 (1.42.0、ユーザーの決定 2026-12-10) 計数データの
回帰: MASS の `glm.nb` とその分布族 (lme4 の `glmer.nb` は含めない)。1.42.0 で完了。2026-12-04 の計画の残りの候補: 相関のある
誤差と反復測定 (nlme の `gls`・`lme`)、ブートストラップ (boot の `boot`・`boot.ci`)、一般化加法モデル (mgcv の `gam`)。この 3 つの
間の順番は未定。1.42.0 で見つかった小さな候補: glm の当てはめに対する car の `Anova` (rStats.js の `Anova` は lm だけ)、負の二項の
分布族の survey の `svyglm` (D1418) (最小の手前で収束と報告するように見えた glm の半減 D1419 は、1.42.1 で R の丸めと分かった)。その後 (1.44.0、ユーザーの決定
2026-12-11) EZR と ReactiveStat のメニューを覆う **標本サイズと検出力**: TrialSize、WebPower、選択デザイン。1.44.0 で完了。
ReactiveStat が次に目指す G*Power の全範囲は、後の版の候補。

## 決めて含めていないもの

各版の挙動の文書 (`oracle/*-behaviour.md` の「Choices」または「rStats.js's choices」) に、含めなかったものとその理由を
記録しています。主なもの:

ここに挙げていたものの大部分は 1.35.0 で足しました (推定周辺平均は残りがありません)。残っているもの:

- **負の二項** (1.42.0): MASS の `rnegbin` と当てはめの `simulate` (rStats.js の `rnbinom` は R の乱数列を引きます)、lme4 の
  `glmer.nb`、glm.nb の control の `epsilon` (theta と係数は最大点まで進めます)。
- **混合モデル**: 分散パラメータのプロファイル (Gamma・逆ガウス・gaussian の glmer の `.sigma` の行。lme4 のラプラスの基準は
  分散パラメータを 1 に固定しているので、プロファイルの基準を先に決める必要がある)。逆ガウス分布の乱数の R との照合 (lme4 が
  使う statmod が参照のイメージにない)。bootMer の semiparametric の型 (lme4 でも試験的)。
- **メタ分析** (metafor): rma.mv の `cvvc` と大圏距離 (`dist = "gcd"`: metafor が使う sp が参照のイメージにない)。`confintRma`
  の type "HT"。robust の CR2 と clubSandwich パッケージとの照合 (参照のイメージにない。rStats.js は論文から CR2 を計算する)。
- **サンプルサイズ**: epiR のほかの族 (出力がヘルプと合わない `epi.sscompb`・`epi.sscompc` と、コホート・症例対照・横断・
  クラスター・層別・診断・サーベイランスの族)、powerSurvEpi の `powerEpiCont`・`ssizeEpiCont` と `powerConLogistic.*`。
- **生存時間解析**: `coxphResiduals` のマルチンゲール・逸脱度・Schoenfeld・partial の残差 (スコア残差と dfbeta 残差は
  1.35.0)。Cox の当てはめの曲線の `scale`。
- **診断の精度と一致**: pROC の `ci.thresholds`・`ci.se`・`ci.sp`、`coords`・`ci.coords` の input sensitivity/specificity、
  `fitdistr`・`logcondens` による平滑化。TOSTER の `boot_log_TOST` (未着手。`boot_t_TOST` は 1.35.0 の
  `bootTTOST`)。

## 対象外

SciPy のうち R に対応するもののない部分 (`scipy.special` の大部分と、`scipy.stats` にしかない分布)。構造方程式モデル
(`lavaan`。確認的因子分析とマルチレベル SEM を含む): それだけで 1 つのライブラリの規模があるためです。同じ理由で、項目反応
理論 [mirt、ltm]、潜在クラス分析 [poLCA]、多重代入 [mice]、混合正規分布モデル [mclust] も対象外です。分布のパラメータの
ベクトルとしてのリサイクル (`rnorm(3, mean = c(0, 10, 100))`): `map` で R と同じ結果と乱数列が得られるためです
([docs/ja/differences-from-r.md](docs/ja/differences-from-r.md#design-choice-random-numbers) を参照)。ほかの RNG の種類 (Wichmann-Hill、
Marsaglia-Multicarry、Super-Duper、Knuth-TAOCP) と正規乱数の種類 (Kinderman-Ramberg、Ahrens-Dieter、Box-Muller):
古いコードの再現にしか使わないためです。R に対応のない学習の手法、たとえば simple-statistics のオンラインの
パーセプトロン (`PerceptronModel`): 照合する相手がないためです。

## 速度

当面の作業は完了。不完全ベータ関数は、両方のパラメータが大きいときは Temme の一様漸近展開を、一方が大きく他方が小さい
ときは DiDonato と Morris の展開を使い、主要な d/p 関数は誤差の上界から不要と分かる double-double の処理を省きます
([docs/ja/performance.md](docs/ja/performance.md) を参照)。残り: どちらの展開も当てはまらないところ (中程度のパラメータ。
そこでは連分数は短い。および遠い裾) で今も double-double のままの連分数。Kenward-Roger の df は観測の n × n の共分散で
計算します (pbkrtest と同じ): n = 1200 で約 0.2 秒。

## サイズ

バンドラを使う利用者には import した関数だけが入るので (`pnorm` だけなら gzip 後 1.6 KB)、関数を増やしても利用者の負担には
なりません。CDN 用には、分野ごとのファイル (`dist/distributions.js`、`dist/tests.js`、`dist/linalg.js`、
`dist/descriptive.js`、`dist/numerics.js`、`dist/special.js`、`dist/mixed.js`、`dist/regression.js`、
`dist/multivariate.js`、`dist/timeseries.js`、`dist/smoothing.js`、`dist/causal.js`、`dist/plot.js`、`dist/emmeans.js`) を esbuild のコード
分割で作り (共通のコードは重複しない)、メインの入口の分野 (distributions・tests・linalg・descriptive・numerics・special) を
含む `dist/rstats.js` (gzip で 495 KB) も残しています。混合モデルは大きいので全部入りのファイルに含めず (2026-11-05 に決定)、
1.7.0 以降に足した分野 (regression・multivariate・timeseries・smoothing・causal・plot・emmeans) もサブパスからだけ import します。
すべての分野はパッケージのサブパスとして import できます (`@numero-uno-jpn/rstats/linalg` など)。大きさは `npm run size`
で確かめられます。

## 移植するコードの出典

- 寛容なライセンスの出典からのみ移植する: SciPy と xsf (BSD-3)、Boost.Math (BSL-1.0)、
  statsmodels (BSD-3)、lifelines (MIT)、LAPACK のリファレンス実装 (修正 BSD)、パブリック
  ドメインのコード (LINPACK、EISPACK、xsf とともに配布されている Cephes)、公表された論文。
- R は、結果を照合する oracle として使う。rStats.js が MIT ライセンスのままでいられるよう、開発は
  クリーンルームで行い、R と GPL のパッケージのソースは読まない、思い出して書かない、写さない
  (2026-11-09 から。それまでは読むことを認めていた)。R の挙動は、文書、そこで引かれている論文、公開されている
  関数の出力から、`experiments/` に記録する R の実験で確かめる (各版の試行錯誤は時系列で `experiments/*-log.md` に、
  作業の履歴は `archive/*` のタグに残す)。
- 移植したファイルにはそれぞれ出典を書き、その出典を
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) に載せる。
  [CONTRIBUTING.ja.md](CONTRIBUTING.ja.md) も参照してください。
