# データセット候補調査・整備記録

rStats.js のショーケースと統計計算の検証に必要なデータを、実データと合成データに分けて整備します。ソフトウェア本体の MIT ライセンスとデータセット固有のライセンスは分離します。

## 最終構成

**12種類: 実データ7種類＋合成データ5種類。**

### 実データ

| データ | 規模 | ライセンス | 主な解析領域 | 出典 |
|---|---:|---|---|---|
| Palmer Penguins | 344 × 8 | CC0 1.0 | 記述統計、群間比較、回帰、PCA | palmerpenguins |
| Iris | 150 × 5 | CC BY 4.0 | ANOVA、MANOVA、PCA、判別分析 | UCI DOI 10.24432/C56C76 |
| Wine Quality | 6,497 × 13 | CC BY 4.0 | 回帰、順序尺度、診断 | UCI DOI 10.24432/C56S3T |
| Student Performance | 649 × 33 | CC BY 4.0 | 重回帰、ANOVA、交互作用 | UCI DOI 10.24432/C5TG7T |
| Bank Marketing | 45,211 × 17 | CC BY 4.0 | 分割表、ロジスティック回帰、ROC/AUC | UCI DOI 10.24432/C5K306 |
| Metro Interstate Traffic Volume | 48,204 × 9 | CC BY 4.0 | 時系列、トレンド、自己相関、回帰、予測 | UCI DOI 10.24432/C5X60B |
| Breast Cancer Wisconsin (Diagnostic) | 569 × 32 | CC BY 4.0 | 分類、ロジスティック回帰、ROC/AUC | UCI DOI 10.24432/C5DW2B |

### 合成データ

| データ | 規模 | 生成上の既知条件 | 主な検証対象 |
|---|---:|---|---|
| Synthetic survival cohort | 800 × 6 | 指数ベースラインハザード、既知の共変量係数、独立打ち切り | Kaplan–Meier、Log-rank、Cox |
| Synthetic longitudinal mixed-model data | 539行 × 7列 | ランダム切片・傾き、固定効果、群×時間交互作用、不均衡な測定 | 反復測定、線形混合モデル |
| Synthetic binary-outcome meta-analysis | 40 × 7 | 研究間効果の平均と異質性 τ が既知 | 固定・ランダム効果、Q、I²、Forest plot |
| Synthetic numerical stress-test data | 256 × 8 | 極端な尺度、近似重複列、ほぼ定数の列、外れ値、欠損 | 数値安定性、ランク判定、欠損処理 |
| Synthetic Air Quality hourly time series | 9,358 × 15 | 時間単位の季節性、センサー風変数、既知の回帰係数 | 時系列、相関、重回帰、トレンド可視化 |

## UCI データの出典・ライセンス

UCI の各データセットページは CC BY 4.0 を明示しています。適切なクレジット、ライセンスへのリンク、変更内容の表示を行います。

- Iris: https://archive.ics.uci.edu/dataset/53/iris — DOI 10.24432/C56C76
- Wine Quality: https://archive.ics.uci.edu/dataset/186/wine%2Bquality — DOI 10.24432/C56S3T
- Student Performance: https://archive.ics.uci.edu/dataset/320/student%2Bperformance — DOI 10.24432/C5TG7T
- Bank Marketing: https://archive.ics.uci.edu/dataset/222/bankmarketing — DOI 10.24432/C5K306
- Metro Interstate Traffic Volume: https://archive.ics.uci.edu/dataset/492/metro%2Binterstate%2Btraffic%2Bvolume — DOI 10.24432/C5X60B
- Breast Cancer Wisconsin (Diagnostic): https://archive.ics.uci.edu/dataset/17/breast-cancer-wisconsin-diagnostic — DOI 10.24432/C5DW2B

Metro Interstate Traffic Volume の公式 data.csv はヘッダーを除く48,204行・9列で、欠損コードはありません (9,358行・欠損コード -200 は、除外した UCI Air Quality の値です)。同じ時刻の複数の行 (重複した時刻 7,629)、抜けた時刻、`temp` が 0 K の 10 行、`rain_1h` の 9831.3 の 1 行があり、カタログの注意点に書きました。Bank Marketing の `NaN` (元の `unknown`) と `day_of_week` (月の中の日)、Iris の UCI 版と R の `iris` の違い (35 行目・38 行目、R 4.6.2 で確認) も同じく注意点に書きました。Breast Cancer Wisconsin (Diagnostic) は歴史的な分類用データであり、医療上の診断用途を明確に禁止する注意書きを置きます。

## 合成データの設計

合成データは第三者のデータを再配布せずに、統計手法の既知条件を検証する目的で作成しました。生成スクリプトは固定シードを使い、CSV・メタデータ・NOTICE を再現可能に生成します。

- 生存時間: 既知の対数ハザード比、指数ベースライン、独立右打ち切りを設定。
- 縦断データ: 個体ごとのランダム切片・傾き、固定効果、治療×時間交互作用、測定時点の欠測を設定。
- メタ分析: 研究単位の真の効果を正規分布から生成し、二値イベント数と標準誤差を作成。
- 数値ストレス: 近似共線性、ほぼ定数、極端な尺度、外れ値、欠損を含める。
- Air Quality 代替: 9,358時間・15列の新規合成時系列。日内・季節周期を持ち、`CO(GT) = 2.0 + 0.035*T + 0.012*RH + error` とする。誤差項は切片・T・RH と直交化し、有限標本の OLS 係数が既知値を再現する。

合成データの既知パラメータは、一般には有限標本の推定値が一致すべき「正解値」ではなく、シミュレーションのデータ生成条件です。ただし Air Quality 合成データは回帰検証用に誤差項を説明変数と直交させており、指定した OLS 係数を意図的に再現します。検証スクリプト `scripts/verify-synthetic-datasets.py` は標本数・列数・時刻の連続性と、`CO(GT) ~ T + RH` の係数を確認します。

## 再現方法

リポジトリのルートで次を実行します。

```sh
python scripts/curate-uci-datasets.py
python scripts/generate-synthetic-datasets.py
python scripts/verify-synthetic-datasets.py
```

スクリプトは手元で流します (CI の workflow はありません。整備に使った枝の workflow は main に入れていません)。UCI のスクリプトは catalog.json を実データだけで書き直すので、合成データのスクリプトより先に流します。UCI データには元ファイルと収録ファイルの SHA-256、合成データには固定シード・生成条件・収録ファイルの SHA-256 を記録します。

## 今後の拡張候補

今回の12種類で、基礎統計、回帰、分類、ROC、時系列、生存時間、縦断・混合モデル、メタ分析、数値ストレスの主要領域をカバーします。次の追加は、単に有名なデータを増やすのではなく、未カバーの統計手法が明確になった時点で行います。特に多状態モデル、競合リスク、複雑な欠測機構、ベイズ階層モデルなどは、必要な機能と検証計画を定義してから候補を選びます。

## 収録審査の原則

1. ソフトウェア MIT とデータライセンスを混同しない。
2. 商用利用・再配布・改変の可否をデータ単位で確認する。
3. CC BY では著者、出典、ライセンス、変更内容を表示する。
4. 権利が不明ならデータファイルを同梱しない。
5. 元ファイル、取得元、取得時点、ハッシュ、加工手順を追跡可能にする。
6. 観察データの因果解釈、欠損コード、情報漏洩、医療用途の制約を明記する。
7. 合成データには生成スクリプト、固定シード、真の生成条件、制約を添える。
