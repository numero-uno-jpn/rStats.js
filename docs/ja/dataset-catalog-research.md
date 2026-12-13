# データセット候補調査

この文書は収録候補を整理した調査メモです。掲載は収録許可を意味しません。実ファイルを追加する前に、配布元の最新のライセンス表示とデータ自体の再配布条件を再確認してください。

## 収録済み

| データ | 取得先 | 概要 | 権利 | 推奨する統計処理 |
|---|---|---|---|---|
| Palmer Penguins | [収録CSV](../../datasets/real/palmer-penguins/data.csv) / [上流プロジェクト](https://github.com/allisonhorst/palmerpenguins) | 344羽、3種、3島。測定値・性別・年。 | 上流 README は CC0 と明記。LICENSE.md に CC0 1.0 法文。LTER のデータ方針に基づく旨も記載。 | 記述統計、欠損値、相関、群間比較、ANOVA、回帰、PCA、クラスタリング |

## 優先的な追加調査候補

| データセット | 取得 URL | 概要 | 権利に関する確認事項 | 推奨する統計処理 |
|---|---|---|---|---|
| UCI Iris | https://archive.ics.uci.edu/dataset/53/iris | 150標本、3種、4測定値。 | UCI は CC BY 4.0 を表示。配布ファイルとライセンス、著者・原著・UCI の帰属を照合してから収録。 | 記述統計、相関、ANOVA、MANOVA、PCA、判別分析 |
| UCI Wine Quality | https://archive.ics.uci.edu/dataset/186/wine%2Bquality | 赤・白ワインの測定値と官能評価。 | CC BY 4.0 表示。Cortez らの論文・DOIの帰属を保持。 | 相関、重回帰、順序回帰、ANOVA |
| UCI Bank Marketing | https://archive.ics.uci.edu/dataset/222/bankmarketing | 銀行の電話勧誘と定期預金契約。 | CC BY 4.0 表示と元データの引用を照合。 | クロス集計、カイ二乗、ロジスティック回帰 |
| UCI Student Performance | https://archive.ics.uci.edu/dataset/320/student%2Bperformance | 生徒の成績、学習・家庭環境。 | CC BY 4.0 表示、原著とファイルの確認。 | 重回帰、ANOVA、交互作用 |
| UCI Adult | https://archive.ics.uci.edu/dataset/2/adult | 国勢調査由来の属性と所得区分。 | CC BY 4.0 表示、出典・属性の扱い・引用を確認。 | クロス集計、ロジスティック回帰、欠損値 |
| UCI Heart Disease | https://archive.ics.uci.edu/dataset/45/heart%2Bdisease | 複数施設の心疾患関連測定値。 | CC BY 4.0 表示、複数の元データ・著者・論文の帰属を確認。 | 群間比較、カイ二乗、ロジスティック回帰、ROC/AUC |
| UCI Breast Cancer Wisconsin (Original) | https://archive.ics.uci.edu/dataset/15/breast%2Bcancer%2Bwisconsin | 細胞診所見と良性・悪性分類。 | CC BY 4.0 表示と原著・著者の表示を確認。医療データとしての注意も必要。 | ロジスティック回帰、判別分析、ROC/AUC |
| Gapminder | https://www.gapminder.org/data/ | 国別人口、所得、寿命などの時系列。 | 指標ごとに元提供者・ライセンス・帰属表示が異なる可能性。全体を一括収録しない。 | 時系列、相関、回帰 |
| Our World in Data | https://ourworldindata.org/faqs | 医療、人口、環境、経済など。 | 自作データと第三者データを分け、指標ごとの元ライセンスを確認。 | 時系列、回帰、相関 |

## 有名だが、権利確認まで同梱保留

| データ | 説明 URL | 概要 | 保留理由 | 推奨する統計処理 |
|---|---|---|---|---|
| mtcars | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/mtcars.html | 自動車32車種の燃費・重量・馬力。 | R に付属することだけでは独立再配布条件の確認にならない。 | 相関、重回帰 |
| faithful | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/faithful.html | 間欠泉の噴出時間と待ち時間。 | 元観測データの出典・再配布条件を要確認。 | 相関、混合分布 |
| airquality | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/airquality.html | 1973年NYの大気汚染・気象データ。 | 元行政データの権利・加工履歴を要確認。 | 重回帰、欠損値 |
| PlantGrowth | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/PlantGrowth.html | 3条件の植物乾燥重量。 | 元研究・再配布条件を要確認。 | 一元配置ANOVA、Kruskal–Wallis |
| ToothGrowth | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ToothGrowth.html | モルモットの歯の成長と投与条件。 | 元研究・再配布条件を要確認。 | 二元配置ANOVA、交互作用 |
| ChickWeight | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ChickWeight.html | 鶏の体重を時点・飼料別に測定。 | 元研究・再配布条件を要確認。 | 反復測定、混合モデル |
| Titanic | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/Titanic.html | 乗客の属性と生存状況の集計表。 | 元統計資料の出典・加工・再配布条件を要確認。 | 分割表、カイ二乗 |
| swiss | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/swiss.html | 1888年スイスの地域別社会統計。 | 元資料・再配布条件を要確認。 | 重回帰、偏相関 |
| Boston Housing | https://rdrr.io/cran/MASS/man/Boston.html | ボストン周辺の住宅価格と地域特性。 | 元データの権利確認が必要。差別的な変数を含み、教育利用にも注意。 | 重回帰、ロバスト回帰、影響点 |

## 配布サイトの扱い

| サイト | URL | 調査上の使い方 |
|---|---|---|
| Rdatasets | https://vincentarelbundock.github.io/Rdatasets/ | R パッケージ由来データを探す索引。掲載だけで再配布許可とは判断しない。 |
| OpenIntro | https://www.openintro.org/data/ | 教育用データの探索先。CC BY-SA 等の条件を個別確認。 |
| UCI | https://archive.ics.uci.edu/datasets | データ単位のライセンス・DOI・引用情報を確認。 |
| Gapminder | https://www.gapminder.org/data/ | 指標ごとに元提供者とライセンスを確認。 |
| Our World in Data | https://ourworldindata.org/faqs | 自作データと第三者データを分けて確認。 |

## 審査原則

1. ソフトウェアとデータのライセンスを混同しない。
2. 商用利用・再配布・改変の可否をデータ単位で確認する。
3. CC BY 等では著者、出典、ライセンス、変更内容を表示する。
4. 許諾が不明ならデータファイルを同梱しない。
5. 加工時は元ファイルと加工手順を追跡可能にする。
6. 適切な実データがなければ、第三者データに依存しない架空データを作る。

参考: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.ja)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)、[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.ja)、[UCI Repository](https://archive.ics.uci.edu/datasets)、[Palmer Station LTER Data Policy](https://pallter.marine.rutgers.edu/data/)。
