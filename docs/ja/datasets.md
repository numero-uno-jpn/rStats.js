# データセット・カタログ

> **重要：ライセンスについて**  
> リポジトリのルートにある MIT ライセンスは rStats.js のソフトウェア本体に適用されます。**このリポジトリに収録されたデータファイルに MIT ライセンスが自動的に適用されるわけではありません。** データセットはそれぞれ独立したライセンス・利用条件に従います。コピー、改変、再配布、商用利用は個々のデータセットの条件に従ってください。[データ収録方針](../../datasets/README.md)も参照してください。

| データセット | 規模 | ライセンス | 主な用途 |
|---|---:|---|---|
| [Palmer Penguins](../../datasets/real/palmer-penguins/data.csv) | 344行 × 8列 | CC0 1.0 | 記述統計、欠損値、相関、群間比較、ANOVA、回帰、PCA、クラスタリング |
| [Iris](../../datasets/real/iris/data.csv) | 150行 × 5列 | CC BY 4.0 | 記述統計、相関、ANOVA、MANOVA、PCA、判別分析、クラスタリング |
| [Wine Quality](../../datasets/real/wine-quality/data.csv) | 6,497行 × 13列 | CC BY 4.0 | 回帰、順序尺度アウトカム、群間比較、外れ値、モデル診断 |
| [Student Performance](../../datasets/real/student-performance/data.csv) | 649行 × 33列 | CC BY 4.0 | 重回帰、ANOVA、交互作用、カテゴリ解析 |
| [Bank Marketing](../../datasets/real/bank-marketing/data.csv) | 45,211行 × 17列 | CC BY 4.0 | クロス集計、カイ二乗検定、ロジスティック回帰、ROC/AUC、クラス不均衡 |

## データセットごとの注意点

- **Palmer Penguins：** 3種のペンギンに関する観察データです。無作為化実験ではありません。
- **Iris：** UCI の公式 CSV に含まれる列名と観測値を保持しています。
- **Wine Quality：** 赤・白の計6,497標本を含み、元データの `color` 列で区別できます。品質スコアは順序尺度としての性質を持ちます。
- **Student Performance：** UCI の公式 CSV はポルトガル語科目の649標本です。数学科目の別ファイルと混同しないでください。G1・G2 を使って G3 を予測する場合は、予測時点に応じた情報漏洩に注意してください。
- **Bank Marketing：** 45,211行の全データを収録しています。観察データであり、予測上の関連を因果効果と解釈しないでください。UCI の欠損表現 `NaN` は保持しています。

各データセットのディレクトリに `metadata.json` と `NOTICE.md` を置き、出典、DOI、ライセンス、加工内容、チェックサムを記録しています。UCI の4データは CC BY 4.0、Palmer Penguins は CC0 1.0 です。いずれのデータにもリポジトリの MIT ライセンスを適用していません。

[英語版カタログ](../datasets.md)と[候補調査・整備記録](dataset-catalog-research.md)も参照してください。
