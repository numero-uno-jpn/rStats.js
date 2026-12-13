# データセット候補調査・整備記録

この文書は、rStats.js の統計機能を実データで試すための収録方針と、収録済みデータの選定理由を記録します。ソフトウェア本体の MIT ライセンスとデータセット固有のライセンスは分離して扱います。

## 現在の収録状況

| データセット | 規模 | ライセンス | 主な用途 |
|---|---:|---|---|
| Palmer Penguins | 344行 × 8列 | CC0 1.0 | 記述統計、欠損値、相関、ANOVA、回帰、PCA、クラスタリング |
| Iris | 150行 × 5列 | CC BY 4.0 | ANOVA、MANOVA、PCA、判別分析 |
| Wine Quality | 6,497行 × 13列 | CC BY 4.0 | 回帰、順序尺度、群比較、診断 |
| Student Performance — Mathematics | 395行 × 33列 | CC BY 4.0 | 重回帰、ANOVA、交互作用 |
| Student Performance — Portuguese | 395行 × 33列 | CC BY 4.0 | 重回帰、ANOVA、交互作用 |
| Bank Marketing | 45,211行 × 17列 | CC BY 4.0 | 分割表、カイ二乗、ロジスティック回帰、ROC/AUC |

Student Performance は UCI の1データセットに数学・ポルトガル語の2ファイルが含まれるため、解析時の混同を避けて2つのカタログ項目として保持します。Wine Quality は赤・白の2ファイルを結合し、元の区分を示す `wine_type` を追加しています。

## 取得元とライセンス確認

| データ | UCI ページ・DOI | 収録内容 |
|---|---|---|
| Iris | https://archive.ics.uci.edu/dataset/53/iris — DOI: 10.24432/C56C76 | 150標本、3種、4測定値 |
| Wine Quality | https://archive.ics.uci.edu/dataset/186/wine%2Bquality — DOI: 10.24432/C56S3T | 赤1,599標本、白4,898標本、11測定値と品質 |
| Student Performance | https://archive.ics.uci.edu/dataset/320/student%2Bperformance — DOI: 10.24432/C5TG7T | 数学・ポルトガル語それぞれ395標本 |
| Bank Marketing | https://archive.ics.uci.edu/dataset/222/bankmarketing — DOI: 10.24432/C5K306 | 全データ45,211標本、顧客属性・勧誘履歴・契約結果 |

各 UCI データセットの個別ページは CC BY 4.0 を明示しています。CC BY 4.0 は適切なクレジット表示、ライセンスへのリンク、変更点の表示を条件に共有・改変を認めます。各 `NOTICE.md` に作成者・引用・DOI・ライセンス・加工内容を記載しています。

- [CC BY 4.0 のライセンス](https://creativecommons.org/licenses/by/4.0/)
- [UCI Machine Learning Repository](https://archive.ics.uci.edu/datasets)

## 再現可能な取得・加工

`scripts/curate-uci-datasets.py` が UCI の公式アーカイブを取得し、行数・列数を検証したうえで CSV とメタデータを生成します。`.github/workflows/curate-uci-datasets.yml` はこのスクリプトの変更時に実行され、生成されたデータと NOTICE をブランチへコミットします。

各メタデータと NOTICE には、取得日時、元アーカイブの SHA-256、元ファイルの SHA-256、収録 CSV の SHA-256 を記録します。元データの更新があった場合に差分を追跡できます。

### 加工内容

- **Iris：** 元ファイルに列名がないため、5列の説明的な列名を追加。観測値・順序は変更しません。
- **Wine Quality：** セミコロン区切りをカンマ区切りに変換。赤・白を結合し、`wine_type` を追加。測定値と品質値は保持します。
- **Student Performance：** セミコロン区切りをカンマ区切りに変換。数学とポルトガル語を別々に保持し、同一生徒の可能性があるレコードを統合・重複排除しません。
- **Bank Marketing：** セミコロン区切りをカンマ区切りに変換。小規模な `bank.csv` ではなく、45,211行の `bank-full.csv` を収録します。

## 統計的な利用上の注意

- 実データは観察データです。関連や予測性能を因果効果と混同しないでください。
- Student Performance の G1・G2 は最終成績 G3 より前の学期成績です。G3 を予測するときに G1・G2 を使うと、予測時点によっては情報漏洩に近い設定になります。
- Student Performance の数学・ポルトガル語ファイルは同一生徒を含み得ます。2ファイルを独立標本として単純に結合・比較しないでください。
- Bank Marketing はキャンペーン履歴を含み、目的変数のクラス比が偏っています。正解率だけでモデルを評価しないでください。
- Wine Quality の品質スコアは順序尺度としての性質を持ちます。連続量として扱う回帰と順序モデルの前提を区別してください。
- Iris は古典的な小規模データであり、汎化性能の評価では標本数の少なさに注意してください。

## 今後の追加候補

現在の5種類（カタログ項目数は6件）で、記述統計、連続値の群比較、回帰、カテゴリ応答、分類、ROC/AUC、多変量解析の基本例を広く扱えます。一方、生存時間、時系列、反復測定・混合モデル、メタ分析を実データで十分に試すには追加候補が必要です。

| 解析領域 | 必要なデータ | 今後の方針 |
|---|---|---|
| 生存時間解析 | 観察時間、イベント、打ち切り、共変量 | 再配布条件が明確な研究データを探す。難しければ合成コホートを作る |
| 時系列 | 時刻と連続観測、季節性・トレンド | 公的統計など、系列単位のライセンスが明確なデータを探す |
| 反復測定・混合モデル | 個体ID、時点、群、応答値 | 個体内相関と不均衡を含む合成縦断データを作る |
| メタ分析 | 研究単位の効果量、標準誤差または分散 | 公開論文の集計値とデータ共有条件を個別確認する |

## 有名だが、権利確認まで同梱保留

| データ | 説明 URL | 保留理由 |
|---|---|---|
| mtcars | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/mtcars.html | R に付属することだけでは独立再配布条件の確認にならない |
| faithful | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/faithful.html | 元観測データの出典・再配布条件を要確認 |
| airquality | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/airquality.html | 元行政データの権利・加工履歴を要確認 |
| PlantGrowth / ToothGrowth / ChickWeight | R datasets の各説明ページ | 元研究・再配布条件を要確認 |
| Titanic / swiss | R datasets の各説明ページ | 元統計資料の出典・再配布条件を要確認 |
| Boston Housing | https://rdrr.io/cran/MASS/man/Boston.html | 権利確認に加え、差別的な変数を含むため教育利用にも注意 |

## 収録審査の原則

1. ソフトウェアとデータのライセンスを混同しない。リポジトリの MIT はデータに自動適用されません。
2. 商用利用・再配布・改変の可否をデータ単位で確認します。
3. CC BY 等では著者、出典、ライセンス、変更内容を表示します。
4. 許諾が不明ならデータファイルを同梱しません。
5. 元ファイル、取得元、取得時点、ハッシュ値、加工手順を追跡可能にします。
6. 統計的な利用上の注意（観察研究、交絡、欠損、標本抽出、データ漏洩、倫理的な制約）をメタデータに記録します。
7. 適切な実データがなければ、第三者データに依存しない合成データを作り、合成であることと生成方法を明示します。
