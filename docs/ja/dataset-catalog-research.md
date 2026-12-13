# データセット候補調査・整備計画

この文書は、rStats.js の機能を利用者が実データで試せるようにするための収録計画です。**候補への掲載は、実ファイルの収録・再配布許可を意味しません。** データファイルを追加する直前に、配布元の個別ページ、実際の配布物、ライセンス、帰属表示、改変履歴を照合します。

## 現在の収録状況

| データセット | 規模 | ライセンス | 状態 | 主な用途 |
|---|---:|---|---|---|
| Palmer Penguins | 344行、8変数 | CC0 1.0 | 収録済み | 記述統計、欠損値、相関、群間比較、ANOVA、回帰、PCA、クラスタリング |

**評価：現状の1種類だけでは不十分です。** ペンギンデータは連続変数と群比較の入門には適していますが、二値応答、大規模カテゴリデータ、時系列、生存時間、反復測定、分割表などの代表的な解析を実データで試すには不足します。

## 追加優先度 A：ライセンス明示済みの UCI データ

以下の UCI 個別ページでは CC BY 4.0 が明示されています。CC BY 4.0 は適切なクレジット表示を条件に共有・改変を認めます。ただし、**本リポジトリへのファイル収録はまだ行っていません**。実ファイルを取得し、ファイル内容・行数・列数・文字コード・欠損表現・出典との一致を確認した後に収録します。

| データセット | 取得元・DOI | 概要 | 推奨する統計処理 | 整備状況 |
|---|---|---|---|---|
| Iris | https://archive.ics.uci.edu/dataset/53/iris — DOI: 10.24432/C56C76 | 150標本、3種、4つの連続測定値 | 記述統計、相関、ANOVA、MANOVA、PCA、判別分析、クラスタリング | 個別ページの CC BY 4.0 を確認。ファイル照合・収録待ち |
| Wine Quality | https://archive.ics.uci.edu/dataset/186/wine%2Bquality — DOI: 10.24432/C56S3T | 赤・白計6,497標本、11の物理化学測定値と品質スコア | 相関、重回帰、順序回帰、外れ値、モデル診断 | 個別ページの CC BY 4.0 を確認。ファイル照合・収録待ち |
| Student Performance | https://archive.ics.uci.edu/dataset/320/student%2Bperformance — DOI: 10.24432/C5TG7T | 649標本、学業成績・学習・家庭環境 | 重回帰、ANOVA、交互作用、カテゴリ解析 | 個別ページの CC BY 4.0 を確認。ファイル照合・収録待ち |
| Bank Marketing | https://archive.ics.uci.edu/dataset/222/bankmarketing — DOI: 10.24432/C5K306 | 約4.5万標本、顧客属性・電話勧誘・契約結果 | クロス集計、カイ二乗、ロジスティック回帰、ROC/AUC、クラス不均衡 | 個別ページの CC BY 4.0 を確認。ファイル照合・収録待ち |

### CC BY 4.0 の収録時に必ず行うこと

- データセットの作成者、正式名称、UCI の DOI・URLを NOTICE に記載する。
- CC BY 4.0 のライセンス名とリンクを記載し、必要なライセンス文書を同梱する。
- 取得した元ファイル名、取得日、元ファイルのハッシュ値を記録する。
- 文字コード・区切り文字・列名・欠損値表現などを変更した場合、その内容を明記する。
- 派生・加工したファイルには変更した旨を明記し、元データと混同させない。
- rStats.js の MIT ライセンスをデータに適用しない。データは CC BY 4.0 のまま扱う。

## 追加優先度 B：解析領域を補う候補

次の領域は、A のデータを収録してもまだ十分には埋まりません。データそのものの再配布条件が確認できるものを優先し、確認できない場合は自作の合成データを用意します。

| 解析領域 | 必要なデータの形 | 候補・方針 |
|---|---|---|
| 生存時間解析 | 観察時間、イベント発生、打ち切り、群・共変量 | 生存時間データの再配布条件が明示された研究データを探す。未確認なら合成コホートを作る |
| 時系列 | 日付・時刻と連続観測、季節性・トレンド | 公的統計など、系列単位のライセンスが明確なものを探す |
| 反復測定・混合モデル | 個体ID、時点、群、応答値 | 個体内相関と不均衡データを含む合成縦断データを用意する |
| 分割表・カテゴリ解析 | 複数のカテゴリ変数、二値アウトカム | Bank Marketing と Student Performance で一部をカバー |
| メタ分析 | 研究単位の効果量、標準誤差または分散 | 公開論文の集計値・データ共有条件を個別確認。合成研究セットも用意する |
| クラスタリング・多変量 | 複数の連続変数、群構造、尺度差 | Iris、Penguins、Wine Quality で基本をカバー |

合成データは第三者の実データを再配布しないため権利処理が明快ですが、**必ず合成データであることを明示**し、生成方法・乱数シード・想定した構造・用途・限界を記録します。実在の患者・個人・企業の記録であるかのように表示してはいけません。

## 有名だが、権利確認まで同梱保留

| データ | 説明 URL | 概要 | 保留理由 |
|---|---|---|---|
| mtcars | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/mtcars.html | 自動車32車種の燃費・重量・馬力 | R に付属することだけでは独立再配布条件の確認にならない |
| faithful | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/faithful.html | 間欠泉の噴出時間と待ち時間 | 元観測データの出典・再配布条件を要確認 |
| airquality | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/airquality.html | 1973年NYの大気汚染・気象データ | 元行政データの権利・加工履歴を要確認 |
| PlantGrowth | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/PlantGrowth.html | 3条件の植物乾燥重量 | 元研究・再配布条件を要確認 |
| ToothGrowth | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ToothGrowth.html | モルモットの歯の成長と投与条件 | 元研究・再配布条件を要確認 |
| ChickWeight | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/ChickWeight.html | 鶏の体重を時点・飼料別に測定 | 元研究・再配布条件を要確認 |
| Titanic | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/Titanic.html | 乗客の属性と生存状況の集計表 | 元統計資料の出典・加工・再配布条件を要確認 |
| swiss | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/swiss.html | 1888年スイスの地域別社会統計 | 元資料・再配布条件を要確認 |
| Boston Housing | https://rdrr.io/cran/MASS/man/Boston.html | ボストン周辺の住宅価格と地域特性 | 元データの権利確認が必要。差別的な変数を含み、教育利用にも注意 |

## 配布サイトの扱い

| サイト | URL | 調査上の使い方 |
|---|---|---|
| Rdatasets | https://vincentarelbundock.github.io/Rdatasets/ | R パッケージ由来データを探す索引。掲載だけで再配布許可とは判断しない |
| OpenIntro | https://www.openintro.org/data/ | 教育用データの探索先。CC BY-SA 等の条件を個別確認 |
| UCI | https://archive.ics.uci.edu/datasets | データ単位のライセンス・DOI・引用情報を確認 |
| Gapminder | https://www.gapminder.org/data/ | 指標ごとに元提供者とライセンスを確認 |
| Our World in Data | https://ourworldindata.org/faqs | 自作データと第三者データを分けて確認 |

## 収録審査の原則

1. ソフトウェアとデータのライセンスを混同しない。リポジトリの MIT はデータに自動適用されない。
2. 商用利用・再配布・改変の可否をデータ単位で確認する。
3. CC BY 等では著者、出典、ライセンス、変更内容を表示する。
4. 許諾が不明ならデータファイルを同梱しない。
5. 元ファイル、取得元、取得時点、ハッシュ値、加工手順を追跡可能にする。
6. 統計的な利用上の注意（観察研究、交絡、欠損、標本抽出、データ漏洩、倫理的な制約）をメタデータに記録する。
7. 適切な実データがなければ、第三者データに依存しない合成データを作る。

参考: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.ja)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)、[UCI Repository](https://archive.ics.uci.edu/datasets)、[Palmer Station LTER Data Policy](https://pallter.marine.rutgers.edu/data/)。
