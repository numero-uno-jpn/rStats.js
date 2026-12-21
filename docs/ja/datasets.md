# データセット・カタログ

> **ライセンスに関する重要事項:** リポジトリの MIT ライセンスは rStats.js のソフトウェア本体に適用されます。収録データに MIT ライセンスが自動的に適用されるわけではありません。各データセット固有のライセンス・出典・利用条件に従ってください。[データ収録方針](../../datasets/README.md)も参照してください。

**全12種類 (実データ7種類＋合成データ5種類)**を収録しています。

## 実データ

| データセット | 規模 | ライセンス | 主な用途 |
|---|---:|---|---|
| [Palmer Penguins](../../datasets/real/palmer-penguins/data.csv) | 344行 × 8列 | CC0 1.0 | 記述統計、群間比較、回帰、PCA、クラスタリング |
| [Iris](../../datasets/real/iris/data.csv) | 150行 × 5列 | CC BY 4.0 | ANOVA、MANOVA、PCA、判別分析 |
| [Wine Quality](../../datasets/real/wine-quality/data.csv) | 6,497行 × 13列 | CC BY 4.0 | 回帰、順序尺度、群間比較、モデル診断 |
| [Student Performance](../../datasets/real/student-performance/data.csv) | 649行 × 33列 | CC BY 4.0 | 重回帰、ANOVA、交互作用、カテゴリ解析 |
| [Bank Marketing](../../datasets/real/bank-marketing/data.csv) | 45,211行 × 17列 | CC BY 4.0 | クロス集計、カイ二乗、ロジスティック回帰、ROC/AUC |
| [Metro Interstate Traffic Volume](../../datasets/real/metro-interstate-traffic-volume/data.csv) | 48,204行 × 9列 | CC BY 4.0 | 時系列、トレンド、自己相関、回帰、予測 |
| [Breast Cancer Wisconsin (Diagnostic)](../../datasets/real/breast-cancer-wisconsin-diagnostic/data.csv) | 569行 × 32列 | CC BY 4.0 | 分類、ロジスティック回帰、ROC/AUC、感度・特異度 |

## 合成データ (検証用)

[合成データ生成スクリプト](../../scripts/generate-synthetic-datasets.py)で固定乱数シードから再生成できます。5種類とも CC0 1.0 で公開し、生成条件・真のパラメータ・利用上の注意を各メタデータと NOTICE に記録しています。

| データセット | 規模 | 主な用途 |
|---|---:|---|
| [Synthetic survival cohort](../../datasets/synthetic/survival-cohort/data.csv) | 800行 × 6列 | Kaplan–Meier、Log-rank、Cox回帰、打ち切り |
| [Synthetic longitudinal mixed-model data](../../datasets/synthetic/longitudinal-mixed/data.csv) | 539行 × 7列 | 反復測定、ランダム切片・傾き、群×時間交互作用 |
| [Synthetic binary-outcome meta-analysis](../../datasets/synthetic/meta-analysis/data.csv) | 40研究 × 7列 | 固定効果・ランダム効果、異質性、予測区間、Forest plot |
| [Synthetic numerical stress-test data](../../datasets/synthetic/numerical-stress/data.csv) | 256行 × 8列 | 欠損、外れ値、多重共線性、ランク判定、極端な尺度 |
| [Synthetic Air Quality hourly time series](../../datasets/synthetic/air-quality-timeseries/data.csv) | 9,358行 × 15列 | 時系列、季節性、相関、既知係数の重回帰 |

## データセットごとの注意点

- **Metro Interstate Traffic Volume:** I-94 の時間別交通量と気象・休日情報を含みます。時系列の学習・評価分割では日付時刻と時系列順を保持し、未来情報の漏洩を避けてください。欠損コードはありませんが、等間隔の時系列ではありません。同じ時刻に気象ごとの複数の行があり (重複した時刻 7,629)、抜けた時刻もあるので、`date_time` から時刻の軸を作り、行のまとめ方と補い方を決めてください。`temp` はケルビンで 10 行が 0、`rain_1h` に 9831.3 の値が 1 つあり、どちらも誤りとして扱ってください。`holiday` は休日でない日に文字の `None` です。
- **Iris:** UCI 版は R の `datasets::iris` と 35 行目・38 行目の 3 つの値が異なります (UCI がこの 2 行を注記しています)。R の `iris` を使う例とは結果が完全には一致しません。
- **Breast Cancer Wisconsin (Diagnostic):** 穿刺吸引細胞診画像から抽出された特徴量と診断ラベルを持つ歴史的データです。統計教育・手法検証専用であり、実際の診断や患者管理には使用できません。
- **Student Performance:** 収録した UCI 公式 CSV はポルトガル語科目の649標本です。G1・G2 から G3 を予測する場合は、予測時点に応じた情報漏洩に注意してください。
- **Bank Marketing:** 観察データであり、予測上の関連を因果効果と解釈しないでください。元の `unknown` の水準は文字の `NaN` で書かれています (`job`・`education`・`contact`・`poutcome`)。読み込むときに欠損の文字列として与えてください (例 `readCsv(text, { naStrings: ["NA", "NaN"] })`)。列 `day_of_week` は月の中の日 (1〜31) です。
- **合成データ:** 既知の生成パラメータはシミュレーション検証に利用できますが、有限標本での推定値が真値と一致するわけではありません。現実の母集団を再現するモデルではありません。Air Quality 合成データは新規生成した独立の教育用データで、除外した UCI 実測値の再現ではありません。`CO(GT) ~ T + RH` の OLS 係数 (切片 2.0、T 0.035、RH 0.012) は誤差項を直交化して設計し、`scripts/verify-synthetic-datasets.py` が検証します。

実データ7種類の内訳は CC0 1.0 が1種類、CC BY 4.0 が6種類です。合成データ5種類は CC0 1.0 です。いずれのデータにもリポジトリの MIT ライセンスを適用していません。

[英語版カタログ](../datasets.md)、[データ収録方針](../../datasets/README.md)、[候補調査・整備記録](dataset-catalog-research.md)も参照してください。
