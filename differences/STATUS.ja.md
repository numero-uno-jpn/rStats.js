# R との違い: 状況

このディレクトリのデータベースから `node scripts/differences.mjs render` で生成しています。直接は編集しません。仕組みは [README.ja.md](README.ja.md)、文書は [docs/ja/differences-from-r.md](../docs/ja/differences-from-r.md)、[一覧の画面](../docs/differences/index.html)。

項目 1805 件 (箇条書き 1358、表の行 447)、報告 174 件。

## 分類ごと

| 分類 | 件数 | 意味 |
|---|---|---|
| `r-inaccurate` | 309 | R の数値が不正確 (rStats.js の方が真の値に近い) |
| `r-fails` | 433 | R が止まる・NA などを返す (rStats.js は値を返す) |
| `r-bug` | 179 | R の誤り (疑い・確定)。rStats.js は真似ない |
| `design-choice` | 742 | rStats.js の設計上の選択 |
| `matched` | 68 | R に合わせたもの (R の癖も含む) |
| `unsupported` | 35 | rStats.js にない R の機能 |
| `note` | 39 | 背景の説明 |

## R の誤りの判定

| 判定 | 件数 | 意味 |
|---|---|---|
| `n/a` | 1554 | 該当しない |
| `suspected` | 26 | 疑い |
| `confirmed` | 171 | 確定 |
| `not-a-bug` | 54 | 誤りではない |
| `undecided` | 0 | 調査中 |

## 確認

確認済み 1805 件、未確認 0 件 (取り込み時の分類と判定は、確認するまでは節と語からの推定です)。

## 元の節ごと (表に組み直す前の文書の節)

| 節 | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| R が不正確で、rStats.js のほうが真値に近い場合 | 217 | 162 | 32 | 17 | 5 |  |  | 1 |
| R が失敗し、rStats.js が値を返す場合 | 267 | 11 | 232 | 13 | 11 |  |  |  |
| 意図的な違い | 370 | 33 | 36 | 30 | 252 | 6 | 2 | 11 |
| R に合わせた動作 | 38 |  |  |  |  | 38 |  |  |
| 未対応 | 33 | 1 |  | 3 | 16 | 1 | 12 |  |
| 競合リスク | 15 | 1 | 3 | 1 | 10 |  |  |  |
| パラメトリック生存時間回帰 | 11 |  |  |  | 10 |  |  | 1 |
| 試験デザインの標本サイズと検出力 | 36 | 6 | 5 | 11 | 14 |  |  |  |
| メタアナリシス | 5 | 1 |  |  | 3 | 1 |  |  |
| 混合モデルの confint と simulate | 23 | 5 | 8 | 3 | 7 |  |  |  |
| 小さな検定: Tamhane の T2・Page の検定・Grubbs の検定 | 16 |  | 2 | 5 | 8 | 1 |  |  |
| 多変量解析: manova・lda・cancor | 12 |  | 2 | 2 | 5 |  |  | 3 |
| クラスタ分析と古典的多次元尺度法: dist・hclust・kmeans・cmdscale | 33 | 4 | 7 | 7 | 14 | 1 |  |  |
| 自己相関・対応分析・非計量の尺度法 (1.11.0) | 36 |  | 4 | 7 | 21 | 1 | 1 | 2 |
| 傾向スコアのマッチングと条件付きロジスティック回帰 (1.12.0) | 14 | 1 | 2 |  | 11 |  |  |  |
| 逆確率重み付け (1.13.0) | 23 |  |  | 1 | 19 |  | 2 | 1 |
| 多項ロジスティック回帰 (1.14.0) | 8 |  |  |  | 8 |  |  |  |
| 変数選択 (1.15.0) | 9 |  |  |  | 7 | 2 |  |  |
| 媒介分析と調整分析 (1.16.0) | 14 |  | 2 | 1 | 11 |  |  |  |
| Tobit 回帰・ベータ回帰・対数線形モデル (1.17.0) | 51 | 9 | 9 | 5 | 24 | 4 |  |  |
| 管理図と一対比較 (1.18.0) | 39 | 1 | 9 | 4 | 21 | 2 |  | 2 |
| 時間依存 ROC (1.19.0) | 21 |  | 4 | 1 | 14 | 1 |  | 1 |
| 時系列とメタ分析 (1.20.0) | 93 | 17 | 8 | 17 | 40 | 3 | 1 | 7 |
| 描画用のデータ (1.21.0) | 17 | 3 | 1 |  | 12 |  | 1 |  |
| モデル式 (1.22.0) | 9 |  | 2 | 1 | 3 | 1 | 2 |  |
| 推定周辺平均 (1.23.0) | 39 | 4 | 6 | 4 | 20 |  | 4 | 1 |
| 推定周辺平均の続き (1.24.0) | 20 |  | 4 | 2 | 12 |  | 1 | 1 |
| 順序のあるモデル (1.25.0) | 60 | 22 | 14 | 3 | 20 |  | 1 |  |
| 生存時間解析の続き (1.26.0) | 37 | 2 | 9 | 5 | 19 |  | 1 | 1 |
| メタ分析の続き (1.27.0) | 63 | 12 | 11 | 4 | 29 | 4 | 1 | 2 |
| 検定の残り (1.28.0) | 34 | 5 | 5 | 8 | 15 |  | 1 |  |
| R 本体の統計 (小さくてよく使うもの) (1.29.0) | 10 |  |  | 2 | 6 |  | 1 | 1 |
| 平滑化 (1.30.0) | 29 | 1 | 2 | 8 | 16 |  | 1 | 1 |
| 最適化と尤度 (1.31.0) | 35 | 5 | 5 | 4 | 16 | 2 | 1 | 2 |
| スペクトル・核・状態空間モデル (1.32.0) | 17 | 1 | 1 | 5 | 9 |  | 1 |  |
| スプライン・ANOVA の補助・free1way・medpolish・line (1.33.0) | 29 | 2 | 7 | 4 | 14 |  | 1 | 1 |
| データファイルの読み込み (1.36.0、1.37.0) | 22 |  | 1 | 1 | 20 |  |  |  |

## 分野ごと

どの項目にも `area:` のタグが 1 つ以上あります。名前の出る関数の API のカテゴリです ([README.ja.md](README.ja.md#タグ))。

| 分野 | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| 確率分布 (`distributions`) | 210 | 87 | 63 | 7 | 44 | 7 | 1 | 1 |
| 乱数 (`random-numbers`) | 46 |  | 15 |  | 27 |  | 3 | 1 |
| 特殊関数 (`special-functions`) | 33 | 11 | 16 |  | 2 | 4 |  |  |
| 記述統計 (`descriptive-statistics`) | 72 | 9 | 22 | 5 | 29 | 5 | 1 | 1 |
| データフレーム (`data-frames`) | 15 |  |  | 1 | 12 |  | 2 |  |
| データファイル (`data-files`) | 22 |  | 1 | 1 | 20 |  |  |  |
| 検定 (`hypothesis-tests`) | 216 | 48 | 48 | 28 | 78 | 10 | 2 | 2 |
| 多重比較 (`multiple-comparisons`) | 36 | 5 | 7 | 4 | 18 | 1 | 1 |  |
| 効果量・検出力・標本サイズ (`effect-sizes-and-power`) | 65 | 11 | 21 | 11 | 22 |  |  |  |
| 一致度・信頼性・因子分析 (`agreement-reliability-and-factor-analysis`) | 42 | 9 | 7 | 6 | 18 |  | 1 | 1 |
| 線形モデルと分散分析 (`linear-models-and-anova`) | 89 | 13 | 26 | 7 | 39 | 1 | 2 | 1 |
| 一般化線形モデル (`generalized-linear-models`) | 99 | 16 | 30 | 7 | 35 | 7 | 1 | 3 |
| モデル選択 (`model-selection`) | 11 | 1 |  |  | 8 | 1 | 1 |  |
| 回帰 (`regression`) | 173 | 32 | 36 | 4 | 85 | 7 | 1 | 8 |
| 混合モデル (`mixed-models`) | 117 | 21 | 27 | 14 | 49 |  | 3 | 3 |
| 生存時間解析 (`survival-analysis`) | 143 | 10 | 34 | 16 | 76 | 1 | 4 | 2 |
| メタ分析 (`meta-analysis`) | 101 | 20 | 16 | 8 | 46 | 6 | 2 | 3 |
| 推定周辺平均 (`estimated-marginal-means`) | 61 | 8 | 11 | 7 | 29 |  | 5 | 1 |
| 因果推論 (`causal-inference`) | 49 | 1 | 3 | 2 | 40 |  | 2 | 1 |
| 多変量解析 (`multivariate-analysis`) | 79 | 5 | 15 | 15 | 35 | 3 | 1 | 5 |
| 時系列 (`time-series`) | 107 | 17 | 9 | 23 | 46 | 4 |  | 8 |
| 平滑化 (`smoothing`) | 50 | 3 | 6 | 13 | 25 |  | 1 | 2 |
| 描画用のデータ (`plot-data`) | 22 |  | 2 | 1 | 17 |  | 2 |  |
| 線形代数 (`linear-algebra`) | 64 | 6 | 22 |  | 24 | 8 | 2 | 2 |
| 数値計算 (`numerical-methods`) | 79 | 6 | 34 | 9 | 19 | 8 | 2 | 1 |
| 式 (`formulas`) | 6 |  | 1 |  | 3 | 1 | 1 |  |
| 全般 (ライブラリ全体) (`general`) | 11 |  |  |  | 7 |  | 4 |  |

## R のパッケージごと

`pkg:` のタグ: 比べているパッケージ (`base-r` は R 本体の base と stats)。

| パッケージ | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| `base-r` | 510 | 81 | 118 | 41 | 241 | 13 | 8 | 8 |
| `lme4` | 75 | 12 | 15 | 9 | 34 |  | 3 | 2 |
| `metafor` | 58 | 15 | 12 | 4 | 21 | 6 |  |  |
| `emmeans` | 55 | 9 | 12 | 6 | 22 |  | 4 | 2 |
| `MASS` | 46 | 8 | 14 | 3 | 17 | 2 | 1 | 1 |
| `survival` | 42 | 5 | 11 | 10 | 13 |  | 2 | 1 |
| `meta` | 34 | 5 | 7 | 3 | 18 | 1 |  |  |
| `forecast` | 32 | 5 | 1 | 8 | 13 | 3 |  | 2 |
| `pROC` | 28 | 5 | 2 | 5 | 15 |  | 1 |  |
| `qcc` | 26 |  | 7 | 4 | 12 | 2 |  | 1 |
| `lmerTest` | 21 | 4 | 6 | 4 | 6 |  | 1 |  |
| `ordinal` | 21 | 6 | 4 | 3 | 6 |  | 1 | 1 |
| `DescTools` | 20 | 8 | 3 | 3 | 5 |  | 1 |  |
| `PMCMRplus` | 20 | 1 | 5 | 5 | 7 | 1 | 1 |  |
| `epiR` | 19 | 6 | 1 | 6 | 6 |  |  |  |
| `geepack` | 19 | 5 | 3 | 2 | 6 | 3 |  |  |
| `mvtnorm` | 17 | 6 | 5 |  | 6 |  |  |  |
| `psych` | 16 | 4 | 1 | 3 | 7 |  |  | 1 |
| `pwr` | 16 | 3 | 9 | 1 | 3 |  |  |  |
| `TOSTER` | 16 | 2 | 4 | 4 | 6 |  |  |  |
| `car` | 14 | 1 | 7 | 1 | 4 | 1 |  |  |
| `haven` | 14 |  | 1 | 1 | 12 |  |  |  |
| `ca` | 13 |  | 3 | 6 | 2 |  | 1 | 1 |
| `coxme` | 13 | 3 | 3 | 1 | 5 |  |  | 1 |
| `sandwich` | 13 | 1 |  | 2 | 10 |  |  |  |
| `extraDistr` | 12 | 4 | 6 |  | 2 |  |  |  |
| `stats4` | 12 | 2 | 6 |  | 4 |  |  |  |
| `exact2x2` | 11 | 2 | 1 | 2 | 6 |  |  |  |
| `classInt` | 10 | 2 | 3 | 3 | 1 | 1 |  |  |
| `e1071` | 10 | 2 | 2 | 2 | 3 | 1 |  |  |
| `effectsize` | 10 | 2 | 4 |  | 4 |  |  |  |
| `glmnet` | 10 | 3 |  |  | 6 |  |  | 1 |
| `mcr` | 10 | 2 | 1 | 2 | 5 |  |  |  |
| `netmeta` | 10 |  |  |  | 10 |  |  |  |
| `afex` | 9 |  | 4 | 1 | 4 |  |  |  |
| `pracma` | 9 | 2 | 6 |  | 1 |  |  |  |
| `splines` | 9 |  | 1 | 3 | 5 |  |  |  |
| `betareg` | 8 | 1 | 2 |  | 4 |  | 1 |  |
| `irr` | 8 | 2 | 2 |  | 4 |  |  |  |
| `numDeriv` | 8 |  | 3 |  | 4 |  | 1 |  |
| `timeROC` | 8 |  | 1 |  | 7 |  |  |  |
| `clinfun` | 7 | 4 | 1 | 1 | 1 |  |  |  |
| `Exact` | 7 | 2 |  | 1 | 1 | 3 |  |  |
| `cmprsk` | 6 | 1 | 1 | 1 | 3 |  |  |  |
| `expm` | 6 | 1 | 3 |  | 2 |  |  |  |
| `nnet` | 6 | 1 | 1 |  | 4 |  |  |  |
| `quantreg` | 6 | 2 |  |  | 1 | 1 |  | 2 |
| `survivalROC` | 6 |  | 1 | 1 | 4 |  |  |  |
| `TrialSize` | 6 |  | 4 |  | 2 |  |  |  |
| `Ckmeans.1d.dp` | 5 | 1 | 2 | 1 | 1 |  |  |  |
| `nortest` | 5 |  | 1 | 1 | 3 |  |  |  |
| `outliers` | 5 | 1 |  | 3 | 1 |  |  |  |
| `WeightIt` | 5 |  |  | 1 | 3 |  | 1 |  |
| `deSolve` | 4 |  | 2 |  |  | 1 | 1 |  |
| `dunn.test` | 4 |  | 1 |  | 3 |  |  |  |
| `epitools` | 4 | 2 | 1 |  | 1 |  |  |  |
| `equivalence` | 4 |  | 1 | 1 | 2 |  |  |  |
| `lawstat` | 4 | 1 |  |  | 3 |  |  |  |
| `polycor` | 4 | 1 | 3 |  |  |  |  |  |
| `powerSurvEpi` | 4 | 1 | 1 | 1 | 1 |  |  |  |
| `qvcalc` | 4 | 1 | 2 |  |  |  |  | 1 |
| `WebPower` | 4 | 1 | 1 | 1 | 1 |  |  |  |
| `BSDA` | 3 | 1 | 1 |  | 1 |  |  |  |
| `cobalt` | 3 |  |  |  | 3 |  |  |  |
| `Matrix` | 3 |  |  |  | 3 |  |  |  |
| `multcomp` | 3 | 1 |  | 1 | 1 |  |  |  |
| `readxl` | 3 |  |  |  | 3 |  |  |  |
| `tseries` | 3 |  |  | 1 | 1 | 1 |  |  |
| `AER` | 2 |  | 1 |  |  |  |  | 1 |
| `BlandAltmanLeh` | 2 |  |  |  | 2 |  |  |  |
| `BradleyTerry2` | 2 |  | 1 |  | 1 |  |  |  |
| `coin` | 2 | 1 |  |  | 1 |  |  |  |
| `interactions` | 2 |  |  |  | 2 |  |  |  |
| `mediation` | 2 |  |  | 1 | 1 |  |  |  |
| `survey` | 2 |  |  |  | 1 | 1 |  |  |
| `survRM2` | 2 | 1 |  |  | 1 |  |  |  |
| `tidyr` | 2 |  |  |  | 2 |  |  |  |
| `free1way` | 1 |  |  |  |  |  |  | 1 |
| `imputeTS` | 1 |  |  |  |  |  |  | 1 |
| `lmtest` | 1 |  |  |  | 1 |  |  |  |
| `parallel` | 1 |  |  |  |  |  |  | 1 |
| `tableone` | 1 |  |  |  | 1 |  |  |  |

## 性質ごと

`topic:` のタグ: 分野を横断する性質。本文への決まったパターンで付け、漏れや誤りは手で直します。

| 性質 | 件数 | 意味 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|---|
| `tail` | 108 | 遠い裾と非常に小さい確率 | 56 | 25 | 6 | 20 |  | 1 |  |
| `cancellation` | 98 | 引き算や近い値による桁落ち | 43 | 17 | 7 | 21 | 3 |  | 7 |
| `overflow` | 329 | 倍精度の範囲を超える桁あふれ・アンダーフロー | 52 | 197 | 4 | 70 | 2 |  | 4 |
| `scale` | 200 | 単位への不変性: 10 や 2 の冪倍したデータ、大きな共通の値 | 38 | 106 | 5 | 49 |  |  | 2 |
| `ties` | 83 | 同順位 | 7 | 12 | 9 | 43 | 6 | 3 | 3 |
| `degenerate` | 287 | 退化した入力: 分散 0、定数、完全な当てはめ、特異行列、1 群・1 観測、空 | 30 | 69 | 25 | 133 | 13 | 1 | 16 |
| `missing` | 184 | 欠測値 (データの NA・NaN) | 3 | 62 | 21 | 85 | 11 |  | 2 |
| `infinite-input` | 18 | データの無限大 |  | 3 |  | 14 | 1 |  |  |
| `validation` | 242 | 入力の検査: 一方でエラー、他方で通るもの | 7 | 29 | 15 | 175 | 10 | 4 | 2 |
| `convergence` | 288 | 反復と最適化: 止まる所、最大点、初期値 | 75 | 56 | 16 | 110 | 11 | 4 | 16 |
| `random` | 163 | 乱数: R の乱数列、乱数を使う算法、シミュレーション、ブートストラップ、並べ替え | 23 | 20 | 20 | 86 | 3 | 8 | 3 |
| `exact` | 54 | 一方が近似する所での厳密な計算 (厳密な分布、有理数、double-double) | 21 | 8 | 3 | 15 | 4 | 2 | 1 |
| `large` | 79 | 大きな規模: 速さ、メモリ、大きさの上限 | 10 | 14 | 10 | 43 | 1 |  | 1 |
| `interface` | 132 | 入出力: 名前、引数、オプション、結果の形 | 1 | 24 | 8 | 85 | 5 | 9 |  |
| `output` | 279 | メッセージ、警告、表示、ラベル | 19 | 50 | 25 | 160 | 10 | 5 | 10 |
| `intervals` | 176 | 信頼区間と予測区間 | 20 | 39 | 29 | 71 | 9 | 6 | 2 |
| `p-values` | 115 | p 値と検定統計量 | 23 | 15 | 18 | 53 | 6 |  |  |
| `r-version` | 100 | R やパッケージの版による | 37 | 12 | 25 | 20 | 4 |  | 2 |
| `platform` | 9 | 環境による (FMA、libm、x86_64 と arm64、BLAS) |  |  | 1 | 6 | 1 |  | 1 |
| `lookup-table` | 1 | 定数や臨界値の表 |  |  |  | 1 |  |  |  |
| `weights` | 189 | 重み (ケース・度数・抽出) | 17 | 41 | 20 | 90 | 11 | 7 | 3 |
| `dates-calendar` | 7 | 日付と暦 | 1 | 2 | 1 | 2 |  |  | 1 |

## 版ごと

| 版 | 件数 | `r-inaccurate` | `r-fails` | `r-bug` | `design-choice` | `matched` | `unsupported` | `note` |
|---|---|---|---|---|---|---|---|---|
| 1.11.0 | 17 |  |  |  | 16 | 1 |  |  |
| 1.12.0 | 12 |  | 1 |  | 11 |  |  |  |
| 1.13.0 | 16 |  |  |  | 15 |  | 1 |  |
| 1.14.0 | 8 |  |  |  | 8 |  |  |  |
| 1.15.0 | 6 |  |  |  | 5 | 1 |  |  |
| 1.16.0 | 8 |  | 1 |  | 7 |  |  |  |
| 1.17.0 | 12 |  | 1 |  | 8 | 3 |  |  |
| 1.18.0 | 15 | 1 | 3 |  | 11 |  |  |  |
| 1.19.0 | 11 |  | 2 |  | 8 | 1 |  |  |
| 1.20.0 | 18 | 2 |  | 7 | 7 | 1 | 1 |  |
| 1.21.0 | 13 | 1 |  |  | 11 |  | 1 |  |
| 1.22.0 | 6 |  | 1 |  | 3 | 1 | 1 |  |
| 1.23.0 | 8 |  | 1 |  | 7 |  |  |  |
| 1.24.0 | 7 |  | 1 | 1 | 5 |  |  |  |
| 1.25.0 | 11 |  |  |  | 11 |  |  |  |
| 1.26.0 | 11 | 2 | 2 | 1 | 6 |  |  |  |
| 1.27.0 | 11 | 1 | 1 |  | 8 |  | 1 |  |
| 1.28.0 | 7 | 1 | 1 |  | 4 |  | 1 |  |
| 1.29.0 | 9 |  |  | 2 | 5 |  | 1 | 1 |
| 1.30.0 | 11 |  |  | 3 | 6 |  | 1 | 1 |
| 1.31.0 | 10 | 1 | 1 | 1 | 6 |  | 1 |  |
| 1.32.0 | 14 |  | 1 | 4 | 8 |  | 1 |  |
| 1.33.0 | 13 | 1 | 1 | 3 | 7 |  | 1 |  |
| 1.34.0 | 52 | 6 | 9 | 3 | 26 | 2 |  | 6 |
| 1.34.1 | 40 | 16 | 14 | 3 | 5 | 1 | 1 |  |
| 1.35.0 | 47 | 14 | 8 | 9 | 16 |  |  |  |
| 1.35.1 | 300 | 44 | 89 | 27 | 115 |  | 5 | 20 |
| 1.36.0 | 13 |  |  |  | 13 |  |  |  |
| 1.37.0 | 5 |  | 1 | 1 | 3 |  |  |  |
| 1.38.0 | 14 | 4 | 4 | 4 | 1 | 1 |  |  |
| 1.38.1 | 1 | 1 |  |  |  |  |  |  |
| 1.41.1 | 1 |  |  |  |  |  |  | 1 |
| 1.42.0 | 14 | 2 | 3 | 2 | 6 | 1 |  |  |
| 1.42.1 | 1 |  |  |  | 1 |  |  |  |
| 1.43.0 | 3 |  |  | 1 |  | 2 |  |  |
| 1.44.0 | 6 | 1 | 3 |  | 2 |  |  |  |
| 1.44.1 | 1 |  |  |  | 1 |  |  |  |
| 1.44.3 | 14 |  | 1 |  | 13 |  |  |  |
| 1.44.4 | 2 |  | 1 | 1 |  |  |  |  |
| 1.44.5 | 1 |  |  |  | 1 |  |  |  |
| 1.44.6 | 1 |  |  |  | 1 |  |  |  |
| 1.45.0 | 6 |  | 2 |  | 4 |  |  |  |
| 1.45.1 | 7 |  | 2 |  | 3 | 2 |  |  |
| 1.46.0 | 7 |  | 1 |  | 5 |  | 1 |  |
| 1.47.0 | 82 | 9 | 17 | 18 | 23 | 9 | 1 | 5 |
| 1.48.0 | 26 | 4 | 1 | 4 | 6 | 2 | 8 | 1 |
| 1.49.2 | 109 | 16 | 7 | 30 | 53 | 1 |  | 2 |
| 1.49.3 | 4 |  |  | 1 | 3 |  |  |  |
| 1.50.0 | 7 | 4 |  | 2 | 1 |  |  |  |
| 1.52.0 | 6 | 6 |  |  |  |  |  |  |
| 1.52.1 | 52 | 28 | 14 | 9 | 1 |  |  |  |
| 1.52.2 | 16 | 7 | 1 | 5 | 3 |  |  |  |
| 1.52.3 | 19 | 7 | 1 | 9 | 2 |  |  |  |

## R やパッケージの作者への報告

| 番号 | パッケージ | 表題 | 状態 | 送付 | 最後の確認 | 項目 |
|---|---|---|---|---|---|---|
| [R001](https://bugs.r-project.org/show_bug.cgi?id=19369) | R (stats) | Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models | 送付済み | 2026-11-27 | 2026-12-15 | D0799 |
| [R002](https://bugs.r-project.org/show_bug.cgi?id=19370) | R (stats) | Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls | 送付済み | 2026-11-27 | 2026-12-15 | D0800, D1444 |
| [R003](https://github.com/rvlenth/emmeans/issues/598) | emmeans | mvt adjustment for equivalence tests (delta > 0, side 0) uses the wrong correlation of the statistics | 修正済み | 2026-11-29 | 2026-12-15 | D0845 |
| R004 | coxme | The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix | 送付済み | 2026-11-29 | 2026-12-15 | D0866 |
| R005 | pROC | var(method = "obuchowski") omits the A-B covariance term (var(r) != cov(r, r)) | 修正しない | 2026-11-30 | 2026-12-15 | D0890 |
| R006 | urca | ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0) | 送付済み | 2026-11-27 | 2026-12-15 | D0804 |
| R007 | forecast | ocsb.test compares lags 1..maxlag on a common sample and reports and uses one lag less (off by one) | 取り下げ |  | 2026-12-21 | D0804 |
| [R008](https://github.com/robjhyndman/forecast/issues/1339) | forecast | Bug in forecast.ets: Damping parameter phi is delayed by one step for analytical forecasts in Class 3 models (ETS(M,Ad,M)) | 修正済み | 2026-11-27 | 2026-12-21 | D0801 |
| R009 | forecast | croston() forecasts from the state before the last observation | 取り下げ |  | 2026-12-21 | D0805 |
| R010 | R (stats) | ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found" | 文案あり |  | 2026-12-30 | D0242, D0244 |
| [R011](https://bugs.r-project.org/show_bug.cgi?id=19388) | R (stats) | The third derivative divides by h once instead of h^2 | 送付済み | 2026-12-01 | 2026-12-15 | D0574 |
| R012 | MASS | predict.polr ignores the offset of newdata | 送付済み | 2026-11-20 | 2026-12-15 |  |
| R013 | forecast | auto.arima skips the neighbours without the constant after ARIMA(0,d,0) without one | 取り下げ |  | 2026-12-01 | D0803 |
| R014 | forecast | meanf with missing values uses the length instead of the number of observed values | 取り下げ |  | 2026-12-21 | D0807 |
| R015 | DescTools | JonckheereTerpstraTest: two-sided p-values above 1 and negative exact p-values on R 4.6 | 取り下げ |  | 2026-12-30 | D0262, D0263 |
| R016 | epiR | epi.2by2 (OR.strata.score): The score interval of the odds ratio is searched in steps from 1.1 times the estimate | 文案あり |  | 2026-12-30 | D0068 |
| R017 | Exact | exact.test(method = "boschloo"), two-sided "square": The rejection region is completed by Barnard's convexity | 文案あり |  | 2026-12-30 | D0071 |
| [R018](https://bugs.r-project.org/show_bug.cgi?id=19404) | R (stats) | wilcox.test: exact conditional interval with ties reports conf.level 1 when a limit is the smallest or largest difference | 修正済み | 2026-12-06 | 2026-12-14 | D0079 |
| R019 | R (stats) | mcnemar.test (continuity correction): With fractional counts whose discordant cells differ by less than 1 | 取り下げ |  | 2026-11-30 | D0081 |
| R020 | dunn.test | step-wise adjustments (holm, hs, hochberg, bh, by): Tied p-values are ranked in the order of the comparisons | 取り下げ |  | 2026-12-30 | D0086 |
| [R021](https://bugs.r-project.org/show_bug.cgi?id=19403) | R (stats) | binomial glm with large prior weights reports converged = TRUE at coefficients of 1e15 (no separation): the default start depends on the weights | 送付済み | 2026-12-06 | 2026-12-15 | D0087 |
| [R022](https://bugs.r-project.org/show_bug.cgi?id=16008) | R (stats) | gaussian()$aic with prior weights 0: The gaussian family's aic takes log | 取り下げ |  | 2026-11-30 | D0101 |
| R023 | R (stats) | residuals.glm (type = "deviance") without residual df: The deviance residuals are 0 for every row when there are no resi | 文案あり |  | 2026-12-30 | D0102 |
| R024 | R (stats) | optim(method = "CG") (cgmin): cgmin overwrites the start's value with the accepted one before fitting the parabola | 文案あり |  | 2026-12-30 | D0106 |
| R025 | nortest | pearson.test: A value whose pnorm rounds to 1 falls in class k + 1 | 文案あり |  | 2026-12-30 | D0134 |
| R026 | psych | fa (minres gradient), smc (for alpha's G6): fa passes L-BFGS-B the gradient of an objective with the diagonal | 文案あり |  | 2026-12-30 | D0135, D0136 |
| R027 | R (stats) | qbinom with log.p = TRUE and a deep log p: qbinom | 文案あり |  | 2026-12-30 | D0192 |
| R028 | R (stats) | qhyper near p = 1: qhyper | 文案あり |  | 2026-12-30 | D0220 |
| R029 | R (base) | besselY for large x and fractional order: besselY | 取り下げ |  | 2026-11-30 | D0231 |
| R030 | R (base) | isSymmetric (used by eigen): isSymmetric compares absolutely when mean \|a\| <= 100 eps | 取り下げ |  | 2026-11-30 | D0260 |
| R031 | R (base) | merge on several keys: The keys of several columns are pasted with "\r" | 文案あり |  | 2026-12-30 | D0261 |
| R032 | R (stats) | quade.test with a missing value: A block with a missing value is dropped but still counted in b | 文案あり |  | 2026-12-30 | D0280 |
| R033 | expm | expm(method = "Pade" \| "Taylor" \| ..., order = 0): order = 0 silently returns the identity matrix instead of an error or | 取り下げ |  | 2026-12-30 | D0286 |
| R034 | R (base) | qr.solve of a LAPACK QR: A LAPACK QR always reports rank min | 取り下げ |  | 2026-11-30 | D0289 |
| R035 | R (stats) | mauchly.test with one tested dimension: With one tested dimension W = 1 and p = 1 whatever the data | 取り下げ |  | 2026-11-30 | D0346 |
| R036 | R (stats) | pbeta and qbeta with a shape 0 or Inf: the point masses are checked before q <= 0, and qbeta(lower.tail = FALSE) at shapes 0, 0 gives the lower tail | 文案あり |  | 2026-12-30 | D0359, D0989 |
| R037 | R (stats) | integrate over reversed infinite ranges: integrate | 文案あり |  | 2026-12-30 | D0374 |
| R038 | epiR | epi.ssequb, epi.ssequc, epi.sssupb: Sample size and power for trial designs | 文案あり |  | 2026-12-30 | D0658, D0660, D0661 |
| R039 | exact2x2 | power of the paired 2 x 2 test with errbound = 0: The power at errbound = 0 is not the exact power | 文案あり |  | 2026-12-30 | D0663 |
| R040 | forecast | easter(easter.mon = TRUE) misplaces the Easter shares depending on the start of the series | 取り下げ |  | 2026-12-21 | D0805 |
| R041 | forecast | hw(initial = "simple"): the intervals put the Holt-Winters beta* into the ets variance as beta | 文案あり |  | 2026-12-30 | D0805 |
| R042 | forecast | thetaf with a seasonal adjustment: the interval width is not reseasonalised | 文案あり |  | 2026-12-30 | D0805 |
| [R043](https://bugs.r-project.org/show_bug.cgi?id=19293) | R (stats) | fisher.test: 2x2 confidence limits and conditional MLE are inaccurate because uniroot() is called with its default tolerance | 修正済み | 2026-11-09 | 2026-12-07 | D0061 |
| [R044](https://github.com/robjhyndman/forecast/issues/1340) | forecast | Bug in forecast.ets: Seasonal variance term enters one step too early for non-trend additive-seasonal models (ETS(A,N,A) and ETS(M,N,A)) | 修正済み | 2026-11-27 | 2026-12-21 | D0801 |
| R045 | R (stats) | lm.influence: sigma(i) of a row with hat value 1 is sqrt(d/(d-1)) s instead of s | 文案あり |  | 2026-12-30 | D0893 |
| R046 | R (stats) | psmirnov(log.p = TRUE) replaces the whole result by a Monte Carlo approximation when one probability is 0 | 文案あり |  | 2026-12-30 | D0898 |
| R047 | R (stats) | loess: for span > 1 the neighbourhood is the largest distance times sqrt(span) for every number of predictors, not span^(1/p) | 文案あり |  | 2026-12-30 | D0904 |
| R048 | R (stats) | smooth: the 'changed' flag of the S step is sometimes FALSE after S changed values, so 3RS3R skips its last stage | 文案あり |  | 2026-12-30 | D0907 |
| [R049](https://bugs.r-project.org/show_bug.cgi?id=19300) | R (stats) | runmed(na.action = "na.omit"): the end rule is applied after the NAs are put back (the uninitialised value was PR#19300, fixed in r90890) | 送付済み | 2026-12-06 | 2026-12-15 | D0908 |
| R050 | R (stats) | nlm and nlminb return the start as a converged solution when the objective is NaN or Inf there | 取り下げ |  | 2026-12-30 | D0913 |
| R051 | R (stats) | nlminb reports "false convergence (8)" at the optimum of an exactly quadratic function | 取り下げ |  | 2026-12-30 | D0915 |
| R052 | R (stats) | constrOptim reports convergence 7 when the outer test holds at the last allowed outer iteration | 文案あり |  | 2026-12-30 | D0917 |
| R053 | R (stats) | nextn: a non-integer n is truncated (nextn(10.5) is 10 < n) and non-coprime factors give a product that is not the smallest | 文案あり |  | 2026-12-30 | D0923 |
| R054 | R (stats) | convolve(type = "filter") drops values when y has length 1 and returns an empty vector when n = m = 1 | 文案あり |  | 2026-12-30 | D0924 |
| R055 | R (stats) | StructTS: with missing values loglik multiplies the Gaussian part by n/N | 文案あり |  | 2026-12-30 | D0929 |
| R056 | R (stats) | makeARIMA accepts a non-stationary phi (negative or infinite Pn) and an unknown SSinit without an error | 取り下げ |  | 2026-12-30 | D0931 |
| [R057](https://bugs.r-project.org/show_bug.cgi?id=19400) | R (stats) | ARMAacf(0.8, lag.max = 0, pacf = TRUE) crashes R (segfault); lag.max = 0 gives two values | 修正済み | 2026-12-06 | 2026-12-29 | D0933 |
| R058 | R (stats) | acf2AR accepts a sequence that is not an autocorrelation (not positive definite) and returns meaningless coefficients | 取り下げ |  | 2026-12-30 | D0933 |
| R059 | R (splines) | splineDesign silently treats a negative derivs as 0 | 文案あり |  | 2026-12-30 | D0936 |
| R060 | R (splines) | interpSpline fails for x scaled by 1e8 or 1e-8; its 'period' is ignored and 'ord' other than 4 fails | 文案あり |  | 2026-12-30 | D0937 |
| R061 | R (splines) | backSpline of a decreasing interpolation spline returns a meaningless inverse | 文案あり |  | 2026-12-30 | D0938 |
| R062 | R (stats) | free1way: the permutation statistic depends on options(contrasts) (halved under Helmert contrasts) | 文案あり |  | 2026-12-30 | D0943 |
| R063 | PMCMRplus | dunnettTest and williamsTest fail with two groups | 文案あり |  | 2026-12-30 | D0990 |
| R064 | meta | ROM and MLN with a mean of 0: the study is left out of Q and tau2 but counted in k | 取り下げ |  | 2026-12-30 | D0962 |
| R065 | R (stats4) | stats4: profile() of an mle fit with 'which' given by name fails with "subscript out of bounds" (a request: accept names, as confint does, or give a clear error) | 取り下げ |  | 2026-12-30 | D0968 |
| R066 | forecast | tsoutliers: the first pass is not monotone with adjacent outliers | 取り下げ |  |  |  |
| R067 | TOSTER | boot_t_TOST: each resample's variance is taken about the null-shifted mean, not its own mean (p-values depend on the location) | 取り下げ |  | 2026-12-30 | D1082 |
| [R068](https://bugs.r-project.org/show_bug.cgi?id=19401) | R (stats) | kmeans(algorithm = "MacQueen") corrupts R's memory when squared distances overflow | 送付済み | 2026-12-06 | 2026-12-15 | D1199 |
| [R069](https://bugs.r-project.org/show_bug.cgi?id=19402) | R (splines) | splines: predict() of a periodicSpline with deriv = -1 crashes R | 修正済み | 2026-12-06 | 2026-12-07 | D1224 |
| R070 | class | bclust() on data near 1e300 corrupts R's memory (a later gc() segfaults) | 文案あり |  | 2026-12-30 | D1400 |
| R071 | MASS | theta.ml() keeps Newton steps that leave the maximum of the likelihood and returns far from it without a warning | 文案あり |  | 2026-12-30 | D1406 |
| R072 | MASS | theta.ml(), theta.md() and theta.mm() ignore the prior weights of a weighted glm fit | 取り下げ |  | 2026-12-30 | D1407 |
| R073 | MASS | theta.md() returns 0 when the deviance stays below dfr (no root), the opposite end | 文案あり |  | 2026-12-30 | D1408 |
| R074 | MASS | theta.ml(limit = 1) fails with "object 'i' not found" | 文案あり |  | 2026-12-30 | D1406 |
| R075 | MASS | The negative binomial deviance takes y log(max(1, y)/mu): not a deviance for 0 < y < 1 | 取り下げ |  | 2026-12-30 | D1409 |
| R076 | MASS | lda on a matrix with na.action = na.omit or na.exclude stops with non-conformable arrays | 文案あり |  | 2026-12-30 | D1449 |
| R077 | R (stats) | smooth(x, kind = "3") on three values: the left end does not follow Tukey's end-point rule and does not shift with the data | 文案あり |  | 2026-12-30 | D1219 |
| R078 | R (stats) | cpgram drops the last ordinate when their number is even, not the Nyquist ordinate when the length is even; the band's m follows | 文案あり |  | 2026-12-30 | D1472 |
| [R079](https://github.com/therneau/survival/issues/353) | survival | coxph: Wald test silently drops a covariate measured in large units, but still reports df = k | 受理・議論中 | 2026-11-15 | 2026-12-15 | D0274 |
| R080 | emmeans | emtrends of a clm with a scale model: latent and linear.predictor trends leave out the scale | 候補 |  | 2026-12-30 | D1548 |
| R081 | emmeans | emtrends of a clm in mode mean.class: wrong trends, one row, the trend variable named as averaged | 送付済み | 2026-12-30 | 2026-12-30 | D1548 |
| R082 | emmeans | ordinal modes of a clm stop with 'Argument eta must be a nonempty numeric vector' when no row of the grid is estimable | 候補 |  | 2026-12-30 | D1554 |
| R083 | emmeans | Documentation: the scale on which emmeans()'s offset is added when regrid is given | 取り下げ |  | 2026-12-30 | D1549 |
| R084 | outliers | grubbs.test(two.sided = TRUE): a one-sided p-value above 0.5 is reflected, so a sample without outliers gets p = 0 | 文案あり |  | 2026-12-30 | D1564 |
| R085 | R (stats) | poisson.test(): the "expected count1" of the two-sample test is wrong when r != 1 | 文案あり |  | 2026-12-30 | D0387, D1657 |
| R086 | R (stats) | glm, lm, qr (rank with several nearly equal columns): an exactly dependent column can be kept | 取り下げ |  | 2026-12-30 | D1670 |
| R087 | R (stats) | mauchly.test: the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p | 候補 |  | 2026-12-30 | D1697 |
| R088 | R (stats) | prop.test (two groups with p given): the continuity correction is used although it exceeds the difference | 候補 |  | 2026-12-30 | D1656 |
| R089 | R (stats) | factanal (promax, scores = "regression"): the scores leave out the correlations of the rotated factors | 候補 |  | 2026-12-30 | D1677 |
| R090 | R (stats) | predict.HoltWinters (multiplicative, prediction interval): the first psi weight is not 1 | 候補 |  | 2026-12-30 | D1659 |
| [R091](https://bugs.r-project.org/show_bug.cgi?id=19344) | R (stats) | splinefun (method = "monoH.FC"): not monotone for the data 0, 13, 15, 15 | 取り下げ |  |  | D1624 |
| R092 | R (stats) | optim (method = "CG", value and par): the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024 | 候補 |  | 2026-12-30 | D0106 |
| R093 | R (stats) | loess (weights, one.delta and two.delta): with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549) | 候補 |  | 2026-12-30 | D1671 |
| R094 | R (stats) | loess (family = "symmetric" with a gross outlier): a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit | 候補 |  | 2026-12-30 | D1672 |
| R095 | R (stats) | fligner.test, quade.test (ties): ranks of computed deviations and ranges are split by rounding | 取り下げ |  | 2026-12-30 | D1650 |
| R096 | R (stats) | quade.test (all values tied): a table in which every block is tied gives p 9.9e-08 instead of no test | 候補 |  | 2026-12-30 | D1596 |
| R097 | R (stats) | quantile (types 1 to 3): the fuzz is absolute | 候補 |  | 2026-12-30 | D1680 |
| R098 | R (stats) | predict.lm, predict.glm (non-estimable predictions): the check is absolute | 取り下げ |  | 2026-12-30 | D1700 |
| R099 | R (stats) | psmirnov (missing z): a missing value gives a number (0.2) | 候補 |  | 2026-12-30 | D1676 |
| R100 | survival | summary.survfit (se(rmean) of a robust curve): the standard error of the restricted mean is not robust | 候補 |  | 2026-12-30 | D1696 |
| R101 | survival | survfit (stype 1 with ctype 2, robust: std.err and logse): std.err is on the survival scale while logse is TRUE | 取り下げ |  |  | D0633 |
| R102 | PMCMRplus | manyOneUTest (sign of the statistic), pageTest (continuity correction): manyOneUTest | 候補 |  | 2026-12-30 | D1596 |
| R103 | PMCMRplus | dunnettTest (two-sided p): p is twice the one-sided probability, not that of the largest \|T\| | 候補 |  | 2026-12-30 | D1628 |
| R104 | PMCMRplus | shirleyWilliamsTest (two-sided permutation test): only the upward statistic is used | 候補 |  | 2026-12-30 | D1658 |
| R105 | pROC | roc.test (method = "venkatraman") with ties: tied values are ranked in the order of the rows, so the test depends on that order; size at 5 % up to 35.5 % (paired) and 24.5 % (unpaired) | 取り下げ |  | 2026-12-30 | D1645 |
| R106 | TOSTER | smd intervals of Glass's delta (nct, goulet): the interval can miss the estimate | 候補 |  | 2026-12-30 | D1655 |
| R107 | mvtnorm | pmvt, pmvnorm (a singular correlation matrix rounded to 3 or 6 digits): gives 0 where the probability is 0.94378 | 取り下げ |  |  | D1623 |
| R108 | qcc | qcc (type "np", newdata of another size): the calibration centre 6 is used for groups whose centre is 12 | 候補 |  | 2026-12-30 | D1679 |
| R109 | qcc | process.capability (Cpm interval): the degrees of freedom lack a square | 候補 |  | 2026-12-30 | D1678 |
| R110 | tseries | terasvirta.test, white.test (type "F"): the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df | 候補 |  | 2026-12-30 | D1665 |
| R111 | ca | mjca (lambda = "indicator" with supcol): the coordinates of supplementary categories are multiplied by the singular value once too often | 候補 |  | 2026-12-30 | D1668 |
| R112 | e1071 | predict.naiveBayes (densities that underflow): an underflowing density is replaced by 0.001, more than the density in nearer classes | 取り下げ |  | 2026-12-30 | D1666 |
| R113 | Ckmeans.1d.dp | Ckmeans.1d.dp (weights of 0 and the choice of k): values of weight 0 count in the choice | 取り下げ |  | 2026-12-30 | D1667 |
| R114 | classInt | classIntervals (style "fixed"): fixedBreaks are thrown away when the default number of classes reaches the number of distinct values | 候補 |  | 2026-12-30 | D1636 |
| R115 | ordinal | clm (scale covariate far from 0): stops at log-likelihood -320.875 where the maximum is -318.613 (z + 2000) | 取り下げ |  |  | D1640 |
| R116 | ordinal | clm (nominal covariate) and clmm (random slope), origin of a covariate: the thresholds are judged at the value 0 only ("fit is invalid" for z - 50); clmm fails to converge at t + 200 | 取り下げ |  | 2026-12-30 | D1641 |
| R117 | lme4 | isSingular (units of a random slope): theta is compared with 1e-4 in the units of the data | 取り下げ |  | 2026-12-30 | D0544 |
| R118 | lme4 | glmer (rows of weight 0): sigma, BIC and nobs count them | 取り下げ |  | 2026-12-30 | D1643 |
| R119 | lmerTest | anova, contest (joint F of coefficients in very different units): a degree of freedom is lost | 候補 |  | 2026-12-30 | D1644 |
| R120 | geepack | anova.geeglm (std.err "jack", "j1s", "fij"): anova(fit) uses the san.se covariance, anova(a, b) the fit's own | 候補 |  | 2026-12-30 | D1648 |
| R121 | MASS | rlm (wt.method = "inv", weights of 0): residuals of rows of weight 0 enter the scale as 0 | 取り下げ |  | 2026-12-30 | D1647 |
| R122 | metafor | rma (ML, REML with two maxima): the maximum next to the start is returned | 取り下げ |  |  | D1687 |
| R123 | metafor | rma (intercept = FALSE, equal estimates); predict (dropped moderators): QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model's columns | 送付済み | 2026-12-30 | 2026-12-30 | D1518, D1690, D1691 |
| R124 | jtools, interactions | sim_slopes (weighted fit): the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale | 候補 |  | 2026-12-30 | D1612 |
| R125 | mcr | mcreg (Passing-Bablok, decimals): slopes are compared exactly, so the slope and its interval change with the unit | 取り下げ |  | 2026-12-30 | D1681 |
| R126 | cellranger, readxl | read_excel (escapes in formula text, quotes in a sheet name of range): "a_x000D_b" is left in the text of a formula; the range "'John''s'!A1 | 候補 |  | 2026-12-30 | D1685 |
| R127 | pwr | pwr.r.test (one-sided, sig.level above 0.5): power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level | 候補 |  | 2026-12-30 | D1606 |
| R128 | R (stats) | wilcox.test (conf.int = TRUE, normal approximation): the limits depend on the unit of the data | 取り下げ |  | 2026-12-30 | D1651 |
| R129 | afex | aov_ez: the generalized eta squared leaves out one of two equal error sums of squares (0.0667 for 0.0345) | 候補 |  | 2026-12-31 | D1722 |
| R130 | R (stats) | cor.test (method = "kendall"): the statistic and the ties in its variance follow different rules for values that differ only by rounding (z 1.2874; 1.2945 by the formula) | 候補 |  | 2026-12-31 | D1723 |
| R131 | forecast | ets: a multiplicative-error fit with one-step means below 0 is returned, with a log-likelihood that is not comparable | 取り下げ |  | 2026-12-31 | D1730 |
| R132 | metafor | print of an rma.mv fit (struct = "UN") whose inner factor has one level stops: replacement has length zero | 候補 |  | 2026-12-31 | D1731 |
| R133 | survival | survfit of a coxph fit without events and with a missing covariate value stops (NA/NaN/Inf in foreign function call; subscript out of bounds) | 候補 |  | 2026-12-31 | D1735 |
| R134 | R (stats) | aov with Error() and missing values stops: 'qr' and 'y' must have the same number of rows | 候補 |  | 2026-12-31 | D1736 |
| R135 | R (stats) | optimHess: the Hessian depends on the scale of the parameters, with parscale too (16 and 20 for 12), so auto.arima (forecast) leaves out the mean of a series near 1e14 | 候補 |  | 2026-12-31 | D1744 |
| R136 | ordinal | clm (link = "cauchit"): the log-likelihood reported is not that of its estimates (-50.1192 for -50.1150) | 候補 |  | 2026-12-31 | D1726 |
| R137 | nnet | multinom with a covariate near 1e-4: standard errors of 3.7e-5 for 24722, and a search that stops at a deviance of 77.949 for 77.002 | 取り下げ |  | 2026-12-31 | D1741 |
| [R138](https://github.com/lme4/lme4/issues/1025) | lme4 | simulate(re.form = <partial>) draws the omitted random effects with another term's theta | 修正済み | 2026-11-18 | 2026-12-30 | D1105 |
| R139 | lme4 | glmer(offset = o) that stops with a PIRLS error overwrites the offset column of the caller's data frame | 取り下げ |  | 2026-12-31 | D1753 |
| R140 | meta | trimfill stops with 'Fisher scoring algorithm did not converge' after a metagen fit that converged, also with method.tau = "DL" | 取り下げ |  | 2026-12-31 | D1751 |
| R141 | pROC | power.roc.test of two curves with method = "bootstrap": the power is off and depends on the seed | 修正済み | 2026-12-30 | 2026-12-30 | D1353 |
| R142 | pbkrtest | Kenward-Roger degrees of freedom of a weighted lmer fit are wrong | 送付済み | 2026-12-30 | 2026-12-30 | D1570 |
| R143 | lmerTest | Type I and II tests of a covariate in an interaction depend on its units | 送付済み | 2026-12-30 | 2026-12-30 | D1576, D1749 |
| R144 | survival | Robust variance of coxph with tt(): the rows split at the event times are taken as independent | 送付済み | 2026-12-30 | 2026-12-30 | D1609 |
| R145 | survival | survreg with strata() ends at a log-likelihood of -1584.5 for a maximum of -83.5, without a warning | 候補 |  | 2026-12-31 | D1758 |
| R146 | survival | coxph: the robust standard error beside a far value of the covariate is off by a factor of 5 and changes with the units | 候補 |  | 2026-12-31 | D1761 |
| R147 | quantreg | summary.rq(se = "rank"): the interval of a slope changes when a constant is added to y (untied data) | 取り下げ |  | 2026-12-31 | D1766 |
| R148 | survival | survfit.coxph(newdata=): surv is 0 throughout, or moves in steps, while cumhaz is right (year * group) | 取り下げ |  | 2026-12-31 | D1767 |
| R149 | survival | coxph: with one far covariate value the reported loglik is above the maximum of the partial likelihood | 取り下げ |  | 2026-12-31 | D1768 |
| R150 | car | summary.Anova.mlm: the sphericity corrections and their p-values depend on the unit of the response (p = 0 for F = 4.9) | 候補 |  | 2026-12-31 | D1769 |
| R151 | survival | survfit.coxph(newdata=): "factor g has new levels" for a level that only incomplete rows of the data have | 候補 |  | 2026-12-31 | D1770 |
| R152 | survival | survfit.coxph(newdata=) fails for a fit with a factor and no events: the fit has no xlevels | 候補 |  | 2026-12-31 | D1771 |
| R153 | emmeans | adjust = "scheffe": the rank can be too high, and so the intervals too wide and the p-values too large | 候補 |  | 2027-01-01 | D1772 |
| R154 | survival | coxph reports a log-likelihood above the maximum when the coefficients diverge | 取り下げ |  | 2027-01-01 | D1773 |
| R155 | geepack | geeglm(corstr = "exchangeable"): standard errors of 1e-15 without a warning when alpha is -1/(m - 1) | 取り下げ |  | 2027-01-01 | D1774 |
| R156 | stats | glm(binomial(link = "cauchit")) drops a linearly independent column on separated data | 取り下げ |  | 2027-01-01 | D1778 |
| R157 | stats | arima() reports too high a log-likelihood beside a unit root | 候補 |  |  | D1746 |
| R158 | epiR | epi.ssequc() rounds up twice and can return group sizes that are not whole numbers | 候補 |  | 2027-01-01 | D1781 |
| R159 | stats | anova.loess() drops the sign of F: a larger model that fits worse can look better | 取り下げ |  |  | D1786 |
| R160 | outliers | grubbs.test() gives a p-value of 0 for constant data | 候補 |  |  | D1787 |
| R161 | lmerTest | ls_means() stops with 'subscript out of bounds' for a model with character columns | 候補 |  |  | D1788 |
| R162 | emmeans | joint_tests(): degrees of freedom change, or NaN, when a covariate is multiplied by 1000 (empty cells) | 候補 |  |  | D1791 |
| R163 | emmeans | test(joint = TRUE): df1 1 instead of 4 for the means with a covariate near 1e12 | 候補 |  |  | D1792 |
| R164 | meta | Q.b.random 0 and p 1 between subgroups when one subgroup has standard error 0 | 候補 |  |  | D1793 |
| R165 | survival | survreg() stops after 2 iterations at scale 6e-93 without a warning on ordinary data, no strata | 候補 |  |  | D1794 |
| R166 | pROC | ci.thresholds() and ci.se() stop with boot.stratified = FALSE when a replicate has no case | 候補 |  |  | D1795 |
| R167 | mcr | mcreg(): the nested bootstrap-t interval stops when a resample has one x value | 候補 |  |  | D1796 |
| R168 | metafor | regtest(predictor = "ninv") stops with "Model matrix not of full rank" for sample sizes near 1000 | 候補 |  |  | D1797 |
| R169 | lme4 | lmer's default optimizer ends at a variance of 0 where the REML criterion is not least (psych::ICC takes it) | 候補 |  |  | D1798 |
| R170 | metafor | rma with REML sets tau2 to 0 where its own restricted log-likelihood is higher at a positive tau2 | 候補 |  |  | D1799 |
| R171 | stats | nlm stops short of the minimum, or with an error, on a sum of exponentials | 候補 |  |  | D1800 |
| R172 | lmerTest | drop1 and step test a factor beside its coarsening with the df of the order of the terms | 候補 |  |  | D1803 |
| R173 | lmerTest | ls_means fails, or has a row for the covariate, where a covariate is transformed in the formula | 候補 |  |  | D1804 |
| R174 | metafor | rma with method = "ML" ends on the lower of two maxima of the likelihood without a warning | 候補 |  |  | D1806 |

## R の誤りが疑われる・確かめられた項目

| 番号 | 判定 | パッケージ | 報告 | 本文 |
|---|---|---|---|---|
| D1431 | 確定 | DescTools |  | 欠測のある DescTools の JonckheereTerpstraTest (jonckheereTest、1.43.0): DescTools は x や群に NA のある観測を除きます (p … |
| D1440 | 確定 | base-r |  | na.action "na.omit" の runmed (runmed、1.43.0): R の説明では欠測を除いて移動中央値を計算し NA を戻しますが、既定の endrule = "median" … |
| D1442 | 確定 | forecast |  | 端の誤差が欠測の dm.test (dmTest、1.43.0): forecast の dm.test は欠測の差を自己共分散から除きますが、その和を割る数と 小標本の補正に欠測を含む長さ (n) … |
| D1445 | 疑い |  |  | use "everything" での欠測のある変数を含む行列の cor (cor、1.43.0): R は欠測のある列 (値がすべて欠測の列も。その列の 他の要素は NA、use = … |
| D1121 | 確定 | base-r |  | クラス数が整数でなく、人数がクラス数より多いときの pbirthday (pbirthday, 1.35.1): R の積 1 − Π(1 − i/c) は負の因子を通って Inf になります … |
| D0061 | 確定 | base-r | R043 | fisher.test (2 x 2) と mantelhaen.test(exact = TRUE) の条件付き最尤推定値と信頼限界 — psi の [0, 1] か 1/psi の [eps, 1] … |
| D0068 | 確定 | epiR | R016 | epiR のオッズ比のスコア区間 (epi.2by2 の OR.strata.score) — 推定値の 1.1 倍 (または 1/1.1 倍) から 0.1% 刻みで進むので、大きな表では区間がちょうど … |
| D0071 | 確定 | Exact | R017 | Exact の両側 "square" の Boschloo 検定 — 棄却域を Barnard の凸性で補うが、両側の統計量はこの性質を持たない。20/60 対 9/25 では Fisher の p 値が 1 の表 … |
| D0078 | 確定 | base-r |  | wilcox.test(x, conf.int = TRUE) (1 標本または対応あり) の正確法で、同順位かゼロがある場合 (R 4.6 の条件付き区間) — 下端を P(V > v) <= alpha' … |
| D0079 | 確定 | base-r | R018 | wilcox.test(x, y, conf.int = TRUE) および 1 標本の wilcox.test(x, conf.int = TRUE)、同順位またはゼロがあるときの正確法 (R 4.6 … |
| D0087 | 確定 |  | R021 | IRLS のステップで deviance が増える glm (すべての重みが 1000 の binomial の y ~ x) — glm.fit はそのステップを受け入れる。deviance は … |
| D0101 | 確定 |  | R022 | 重み 0 の行がある gaussian glm の AIC — Inf。family の aic がその行の重みの log(0) を取り、n にも数える — その行は尤度に入れない (すべての … |
| D0102 | 確定 | base-r | R023 | 残差自由度のない residuals(glm, "deviance") — すべての行で 0。収束していない当てはめでも 0 (deviance 0.34 で残差 0) — 各行の寄与から計算する。二乗和が … |
| D0106 | 確定 | base-r | R024, R092 | optim(method = "CG") — cgmin は放物線を作る前に始点の値を受け入れた値で上書きするので、試す点がいつも受け入れたステップの中点になる (3 変数の二次関数で関数の評価 46 回、値 … |
| D1025 | 確定 | base-r |  | rma(yi, vi, mods = x, intercept = FALSE) — QE がモデルの Pearson 残差の二乗和にならない: yi = (0.7372, 0.2152)、vi = (0.02769 … |
| D0134 | 確定 | nortest | R025 | nortest の pearson.test で、pnorm が 1 に丸まる値 (平均より約 8.3 sd 以上大きい外れ値) がある場合 — その値は k + 1 番目の区間になり、tabulate … |
| D0135 | 確定 | psych | R026 | psych の omega (minres) で独自因子分散が下限 0.005 に張り付く場合 (Heywood) — fa は L-BFGS-B に、非対角の目的関数ではなく、対角を含めた残差の二乗和の勾配を渡す。2 … |
| D0136 | 確定 | psych | R026 | 項目の相関行列が特異な場合の psych の alpha (同じ項目の重複、ほかの項目の和の項目、項目数が被験者数以上。Issue #468) — G6 を smc から求める。擬似逆行列と [0, 1] … |
| D0192 | 確定 |  | R027 | qbinom(-1e10, 1e5, 0.01, log.p = TRUE) — 37 (探索が途中で止まる) — 0 (F(0) ≈ e^-1005 は e^-1e10 を超える) |
| D0220 | 確定 |  | R028 | qhyper(1 - 1e-15, 1e4, 1e5, 5000) — 5000 — 617 (厳密には 620。離散分布の分位点が p に付ける 8 ε の許容つき。D0477) |
| D0242 | 確定 | base-r | R010 | タイがあり exact を指定しない (または TRUE) ansari.test(conf.int = TRUE) — エラー "object 'cint' not found" (両方の標本が 50 未満だと R … |
| D0244 | 確定 | base-r | R010 | ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE) (正確な方法で、標本の比 x / y >= 0 がない: x がすべて 0 の片側、y … |
| D0261 | 確定 |  | R031 | 値に "\r" を含む複数キー、または NA と文字列 "NA" での merge() — 異なるキーの行が結合される (キーを "\r" で連結するため) — 等しいキーだけを結合 |
| D0262 | 確定 | DescTools | R015 | JonckheereTerpstraTest (DescTools) の両側 p 値 — 1 を超えることがある — 最大 1 |
| D0263 | 確定 | DescTools, clinfun | R015 | R 4.6 での JonckheereTerpstraTest (DescTools 0.99.60) の正確な p 値 — 負になる。同順位のない 6 個ずつの 3 群 (デモの例 more-tests の x) で … |
| D1780 | 疑い | base-r |  | 1 回の呼び出しの中で大きさが変わる pwilcox・dwilcox・qwilcox。例は pwilcox(29, 6, c(9, 7)) (R 4.6.2。R 4.5.2 と R-devel … |
| D0280 | 確定 | base-r | R032 | 欠測値のあるブロック (行) を含む quade.test(y)。例: y <- rbind(c(10,12,15), c(11,14,16), c(12,NA,17), c(13,15,18) … |
| D0359 | 確定 |  | R036 | pbeta(-1, 0, 2)、pbeta(-1, 0, 0) (形状が無限大のときも) — 1、0.5。点質量を q <= 0 より先に判定するので、台より左で分布関数が正になる — 0 |
| D0374 | 確定 |  | R037 | integrate(f, 0, -Inf)、integrate(f, Inf, 1)、integrate(f, Inf, -Inf)、integrate(f, Inf, Inf) — (0, Inf)、(-Inf … |
| D1010 | 確定 | survival |  | x2 が定数 (またはリスク集合の中で情報がない) の coxph(Surv(t, s) ~ x1 + x2) で、fit が反復切れになるとき (x1 が事象を順に並べる) — x2 の係数を 0 … |
| D1014 | 確定 | survival |  | summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE)) の頑健なスコア検定 — 初期値でのスコア残差に offset を含めない (1.34.1 … |
| D1444 | 確定 | base-r, forecast, outliers | R002 | 偶数の長さの系列の欠測と na.interp (naInterp・tsclean・tsoutliers・nsdiffs、1.43.0。1.47.0 で解明): forecast の na.interp は欠測を回帰 … |
| D1449 | 確定 | MASS | R076 | 行列に na.omit・na.exclude を渡した MASS の lda (lda、1.43.0): x かグループに欠測があると、lda(x, grouping, na.action = na.omit) と … |
| D1735 | 確定 | survival | R133 | イベントがなく、共変量に欠測値のある Cox モデルの曲線 (coxph の当てはめの survfit。層別の有無によらない): survival 3.8-12 は "NA/NaN/Inf in foreign … |
| D1731 | 確定 | metafor | R132 | 内側の因子が 1 水準だけの rma.mv の印字 (rmaMv、struct "UN"): metafor 5.2.1 は rho を 0 に固定して当てはめますが、印字の途中で止まります ("replacement … |
| D0989 | 確定 | base-r | R036 | qbeta(p, 0, 0, lower.tail = FALSE) (Beta(0, 0): 0 と 1 に 1/2 ずつ): R は下側の答えを返します (p = 0.25 で 0)。rStats.js … |
| D1429 | 確定 | base-r |  | 欠測値のある ksmooth (ksmooth、1.43.0。1.47.0 で見直し): R の ksmooth は、欠測の y の x を核の窓に含む評価点で NA を返します。1.47.0 から rStats.js … |
| D1769 | 確定 | car | R150 | 応答の単位で変わる aov_ez の球面性の補正 (aovEz): 5 人・4 条件で応答が 1e8〜3e8 のとき、F = 4.919 なのに p = 0 になります。同じデータを 2.35e8 で割ると、自由度 3 … |
| D1803 | 疑い | base-r, lmerTest | R172 | 粗い分け方を一緒に入れた要因の検定が、lmerTest の drop1 と step では項の順で変わる (lmerStep; 1.52.3): 10 人の 60 個の観測で、要因 site (4 水準) と、site … |
| D1804 | 疑い | emmeans, lmerTest | R173 | 式の中で変換した共変量があるときの lmerTest の ls_means (lsMeans; 1.52.3): y ~ log(x) + g + (1 — id) や、poly(x, 2)、scale(x) … |
| D1656 | 確定 | base-r | R088 | p を与えた 2 群の propTest の連続修正 (1.49.2): 1 群のときの R と同じく、修正は隔たりを超えません (p を与えた 2 群について、R … |
| D1657 | 確定 | base-r | R085 | 2 つの率の比較の期待度数 (2 つの度数と 1 以外の r の poissonTest、1.49.2): 比が r のとき 1 つ目の度数の期待値は n r T1 / (r T1 + T2) で、R の p … |
| D1798 | 疑い | lme4, psych | R169 | lme4 が分散 0 で止まるときの psych の ICC (1.52.3): 2〜8 点の 6 x 4 の評価の表で、既定 (lmer = TRUE) は ICC(3,1) 0.5879、F 6.7059 … |
| D1800 | 疑い | base-r | R171 | 最小値の手前で止まる nlm (nlm, 1.52.3): f(p) = sum exp(s (p - c)) - s p、s = (1.8, 3.94, 1.81)、c = (1.74, -1.79, -1.31) … |
| D1697 | 確定 |  | R087 | Mauchly の検定の p 値 (mauchlyTest・aovEz、1.49.2): 展開の第 3 項は 3p (p は検定する次元) です。R は測定の数の 3 倍を使うので、同じ仮説を対比で検定すると別の p … |
| D1722 | 確定 | afex | R129 | 誤差の平方和が 2 つ等しいときの一般化イータ二乗 (aovEz、対象者内の 1 因子): 分母には、対象者の平方和と誤差の平方和が両方入ります。5 人で平方和が 0.4 (因子)・5.6 (対象者)・5.6 (誤差) … |
| D1082 | 確定 | TOSTER | R067 | bootTTOST (TOSTER の boot_t_TOST、1.35.0) は、各再標本をそれ自身の標準誤差でスチューデント化します (Efron and Tibshirani 1993 のアルゴリズム … |
| D1796 | 疑い | mcr | R167 | x の値が 1 つだけの標本で、mcr の入れ子のブートストラップ t 法が止まる (methodCi: "nestedbootstrap"、methodBootstrapCi: "tBoot" の … |
| D1069 | 疑い | mcr |  | 点の少ない "PaBaLarge" の mcreg (1.35.0): Passing-Bablok の順位区間が定義されない所で、mcr の階級版は数え上げの外を読み、意味のない限界を返します (4 点で、傾き … |
| D1514 | 確定 | TOSTER |  | glass を指定した boot_t_TOST の SMD の境界 (bootTTOST; 1.47.0): TOSTER の boot_t_TOST は、SMD の尺度で与えた境界を、glass の指定によらず併合 … |
| D1655 | 確定 | TOSTER | R106 | Glass のデルタの区間 (smdCi が "nct"・"goulet" の tTOST・tsumTOST、1.49.2): TOSTER は標準偏差が等しい (対応ありでは相関 0.5) … |
| D1317 | 確定 | TOSTER |  | n1 ≠ n2 の対応のある要約統計量 (TOSTER 方式の検定, 1.35.1): TOSTER の t 検定は小さいほうの n を使います ("Unequal number of pairs; using … |
| D1648 | 確定 | geepack, sandwich | R120 | ジャックナイフの標準誤差の当てはめの geeAnova (stdErr が "jack"・"j1s"・"fij"、1.49.2): どの行もその当てはめの共分散を使います。geepack の anova(fit) … |
| D1263 | 確定 | geepack |  | scaleFix が true のときの geeglm (geeglm, 1.35.1): geepack の scale.fix = TRUE は、そのヘルプページに反して、scale.value … |
| D1296 | 確定 |  |  | 重み付きの rq の rho (rq, 1.35.1): R は、最小化している重み付きの目的関数ではなく、解でのチェック損失の重みなしの和を報告します (ヘルプ: "the value(s) of objective … |
| D1567 | 確定 | lme4 |  | 重み 0 の行のある lmer (lmer; 1.48.0): 重み 0 の行は残差の分散が無限大で、情報を持ちません。rStats.js はその行を尤度から除きます … |
| D1568 | 確定 | lme4 |  | 重みつき lmer の simulate (simulateLmer; 1.48.0): rStats.js はモデルのとおり行 i の残差を標準偏差 σ / √w_i で引きます。重み 0 の行は NaN … |
| D1569 | 確定 | lme4 |  | 重みつき lmer のプロファイル (confintLmer、method profile; 1.48.0): lme4 2.0.6 の重みつきの当てはめの固定効果のプロファイル区間は誤っています: 切片は NA … |
| D1570 | 確定 | emmeans, lmerTest | R142 | 重みつき lmer の Kenward-Roger (ddf: "Kenward-Roger" の lmerSummary・lmerAnova・lmerContest、kenwardRoger、lmer の当てはめの … |
| D1576 | 確定 | lmerTest | R143 | 交互作用のある共変量の lmerTest の Type II 検定 (y ~ x * A + (1 — S) の type: "II" の lmerAnova; 1.48.0): lmerTest 3.2.1 の x … |
| D1788 | 疑い | lmerTest | R161 | 文字列の列を使うモデルでの lmerTest の ls_means (lsMeans、1.52.3): y ~ x + g + h + (1 — id) の群が文字列の列だと、lmerTest 3.2.1 は … |
| D1580 | 疑い | lme4 |  | newdata なしで se.fit つきの変量部分の予測 (行の欠けた当てはめの randomOnly: true と seFit: true の lmerPredict; 1.48.0): lme4 2.0.6 の … |
| D1093 | 確定 | lmerTest |  | ランク落ちの L と 0 でない右辺での lmerTest の contest (lmerContest, 1.35.1): lmerTest は回転した推定値 P'Lβ を P'rhs … |
| D0574 | 疑い |  | R011 | 3 次 Hermite スプラインの 3 階微分 (splinefunH と、method: "monoH.FC" の splinefun で deriv = 3): rStats.js は数学的に正しい値、幅 h … |
| D1624 | 疑い | splines | R091 | 急な区間の後に平らな区間がある単調な Hermite スプライン (method: "monoH.FC" の splinefun, 1.49.2): R はデータ (0, 13, 15, 15) に対し 1.5 と … |
| D1505 | 確定 | base-r |  | QUADPACK が早く止まる所の integrate のメッセージ (integrate; 1.47.0): 部分区間・値・誤差の推定・数が R と同じでも、部分区間が特異点や跳びで倍精度の分解能に達した所 (c = … |
| D1610 | 確定 |  |  | coxph の重みつき偏差残差 (weighted: true の type: "deviance" の coxphResiduals, 1.49.2): rStats.js は重みなしの残差の √w 倍で、2 … |
| D0631 | 確定 | survival |  | id のある区切りの時刻と survival 3.8-12 より前の版: 計数過程データで id を指定したとき、同じ被験者の次の行が始まる時刻で終わる行は、打ち切りでも曲線の時刻でもありません。survival … |
| D0633 | 疑い | survival | R101 | ロバストな Fleming–Harrington 信頼限界: ctype は stype: 1 の曲線を変えないので、頑健分散のとき stdErr は微小ジャックナイフの値で、限界はどの stype・ctype でも … |
| D0644 | 確定 | cmprsk |  | cengroup のある crr の分散 (1.35.0。それまでは cengroup を拒否): cmprsk は打ち切りの群の項で、微分するリスク集合の平均にその群自身の失敗だけを数えます (群の q を、時点 u … |
| D0658 | 確定 | epiR | R038 | 同等性の検出力 (epiSsequb・epiSsequc): epiR の検出力は負になることがあり (epi.ssequc(0.3, 0.3, sigma = 0.25, delta = 0.05, n = 40) … |
| D1781 | 確定 | epiR | R158 | epi.ssequc の群の人数 (epiR 3.0.0、1.52.2): epiR は切り上げを 2 度行い、整数でない人数を返すことがあります。epi.ssequc(21, 21, 10, 5, n = NA … |
| D0660 | 確定 | epiR | R038 | 平均の equality の検出力 (epiSsequc、type: "equality"): epiR は内部のエラー (object 'n.treat' not found) で止まります。rStats.js … |
| D0661 | 確定 | epiR | R038 | 割付が不均等な場合の比率の優越性の検出力 (epiSssupb): epiR の値は、出力から見つけたどの式にも従いません。 rStats.js は、2 群の二項分布の分散を使う正規近似の式を使います (epiR … |
| D1599 | 確定 | epiR |  | 真の差が帰無の側にあるときの標本サイズ (epiSssupb、epiSssupc、epiSsequb、epiSsequc, 1.49.2): epiR は有限の人数を返します (検出力は 1 … |
| D0663 | 確定 | exact2x2 | R039 | errbound = 0 の powerPaired2x2: exact2x2 の値は正確な検出力ではありません (pb = 0.5、pc = 0.3、 npairs = 40 で … |
| D1598 | 確定 | exact2x2 |  | 帰無のオッズ比が 1 でない powerPaired2x2 (1.49.2): exact2x2 は裾を pb と pc の大小で決めます。rStats.js は pb と、pc … |
| D1076 | 確定 | powerSurvEpi |  | パイロットデータの powerCT と ssizeCT (1.35.0): powerSurvEpi は対照群の最初の時間の lambda で、その時間の打ち切りを失敗として数えます ((d_1 + c_1) / … |
| D1597 | 確定 | WebPower |  | 負の r の WebPower の wp.correlation (wpCorrelation, 1.49.2): \|r\| をとるので、rho0 が 0 以外だと r = −0.3 の検出力が 0.3 の値になり、r … |
| D1606 | 確定 | pwr | R127 | 片側で sig.level が 0.5 を超える pwr.r.test (pwrRTest, 1.49.2): pwr は臨界の相関を正の平方根にとるので、1 − sig.level の検出力になります (r = … |
| D1683 | 確定 | base-r |  | powerPropTest の未知の割合 (1.49.2): [0, 1] の中の根を返します。既知の割合の通常の側にあればそれを、なければ反対側のものを R の警告つきで、どちらにもなければエラーです。R … |
| D1051 | 確定 | lme4 |  | 分散パラメータのある family のブートストラップの標準偏差 (method: "boot" の confintGlmer、1.35.0): lme4 の confint(method = "boot") … |
| D1053 | 確定 | lme4 |  | 二項分布の cbind() の応答で newdata を与えた simulate (simulateGlmer、1.35.0): lme4 は試行回数を newdata ではなく当てはめから取ります (当てはめの 56 … |
| D1105 | 確定 | lme4 | R138 | 2 つの変量項のうち最初を残す re.form での simulate と bootMer (simulateLmer、bootMerLmer; 1.35.1): re.form が ~ (1 — S) の y ~ A … |
| D1564 | 確定 | outliers | R084 | Grubbs の検定の両側の p 値 (grubbsTest、twoSided: true、1.48.0。rStats Studio の 1.47.0 への意見から): outliers の … |
| D1787 | 疑い | outliers | R160 | すべて同じ値のデータの Grubbs の検定 (grubbsTest、1.52.2): 値がすべて等しいと統計量は 0/0 です。outliers の grubbs.test は G を NaN、p 値を 0 … |
| D1328 | 確定 | PMCMRplus |  | 段階的減少の傾向検定での最初の用量の置換 p 値 (1.35.1): PMCMRplus は対立仮説にかかわらず min(1, 2 P(Z ≥ z)) をとり、負の統計量ではすべて 1 になります。rStats.js … |
| D1596 | 確定 | PMCMRplus | R096, R102 | PMCMRplus が誤る manyOneUTest・pageTest・quadeTest (1.49.2): 群の人数が違うと、PMCMRplus の対照群との U 検定は統計量の中心が誤ります (中心は n1 nj … |
| D1658 | 確定 | PMCMRplus | R104 | shirleyWilliamsTest の両側の並べ替え検定 (method: "boot"、1.49.2): 2 つの向きの統計量の大きい方を使うので、x と −x の p は同じです。PMCMRplus … |
| D1677 | 確定 |  | R089 | promax 回転の回帰の得点 (factanal、1.49.2): 回転した因子の相関を入れた Thomson の得点です。R は相関を入れないので、因子から Bartlett の得点より離れます (平均二乗誤差 … |
| D1209 | 確定 |  |  | 空の宣言された水準があり、すべての水準に事前確率を与える lda (lda, 1.35.1): R はほかの水準の事前確率を再正規化せずに保ち (0.3、0.2)、判別次元を 1 つ多く当てはめます (2 … |
| D1198 | 確定 | base-r |  | h も与えた複数の k での cutree (cutree, 1.35.1): R のヘルプには k が h より優先されるとありますが、R は列を h で名づけ、その数が異なると停止します ("length of … |
| D1199 | 疑い | base-r | R068 | 平方距離がオーバーフローするときの algorithm が "MacQueen" の kmeans (kmeans, 1.35.1): 同順位、外れ値、1e294 付近の値があると R のメモリが壊れます (後の … |
| D1390 | 確定 | Ckmeans.1d.dp |  | 等しくない重みで値がすべて等しい Ckmeans.1d.dp (ckmeans、1.38.0): 値がすべて同じとき、ただ 1 つの群の大きさが重みの和 (17) でなく n × 最初の重み (n = 5、y = 4 … |
| D1391 | 確定 | e1071 |  | 文字列の予測変数と laplace の naiveBayes (naiveBayes、1.38.0): e1071 1.7.17 は条件つき確率を (度数 + laplace) / (n + laplace × … |
| D1392 | 確定 | classInt |  | 大きな共通部分のある値での classInt の jenks (classIntervals、1.38.0): 95.3674404〜95.3674444 のような値 (差は 1e-6 程度) では、classInt … |
| D1393 | 確定 | classInt |  | データの外に区切りを返す classInt の fisher (classIntervals、1.38.0): 小さな値 (1e-5 程度、同順位・外れ値あり、largeN で 標本化) で、classInt … |
| D1636 | 確定 | classInt | R114 | classInt の fixedBreaks (style: "fixed" の classIntervals、1.49.2): 与えた区切りを n によらず使います。classInt … |
| D1400 | 確定 | classInt, e1071 | R070 | 1e300 や 1e-300 付近での classInt の bclust (classIntervals、1.38.0): 1e300 付近では hclust が無限大の距離で 2 回止まり、 R … |
| D1233 | 確定 |  |  | 観測が 1 つのときの相互相関 (ccf、acf; 1.35.1): rStats.js では NaN (0/0) です。R は相互の項を正規化せずに残します (ccf(3, 5, lag.max = 0) は … |
| D1211 | 確定 | ca |  | nd が [0, 1) の ca と 1 次元の caCoord (ca、caCoord; 1.35.1): R の ca は 1 次元を保ち (その 1:nd は c(1, 0) または … |
| D1616 | 確定 | ca |  | mjca の行の距離と慣性 (rowdist、rowinertia, 1.49.2): rStats.js は行のカイ二乗距離と慣性を返し、和が全慣性になります。R の ca は質量で割らずに差の 2 … |
| D1558 | 確定 | ca |  | カテゴリの部分集合の mjca の indicator 分析 (lambda "indicator" と subsetcat の mjca; 1.48.0): ca パッケージは全体の分析の 特異値と慣性 … |
| D1559 | 確定 | ca |  | カテゴリの部分集合の mjca の Burt 分析: 行 (lambda "Burt" と subsetcat の mjca; 1.48.0): ca パッケージの行の座標は、 部分集合のカテゴリについての sum_k … |
| D1529 | 確定 | ca |  | 能動変数より前にある mjca の補助変数 (mjca の supcol と lambda "adjusted" または "Burt"; 1.47.0): ca パッケージは補助カテゴリの座標を、Burt … |
| D1668 | 確定 | ca | R111 | lambda "indicator" の mjca の補助カテゴリ (mjca、1.49.2): 主座標と相関は、同じ行をもつ能動カテゴリのものと同じです。ca パッケージは特異値をもう 1 回掛けるので、小さすぎます。 |
| D1708 | 確定 | WeightIt |  | coxphWeightit の標準誤差 (coxphWeightit): vcov: "asympt" は WeightIt::coxph_weightit() の 2.2.0 と (2e-10 まで) … |
| D1594 | 確定 | mediation |  | 処置や媒介変数から計算した項の mediate (mediate, 1.49.2): rStats.js は I(M^2)、I(X*M)、log(M)、poly() … |
| D1758 | 確定 | survival | R145 | strata() で尺度を分けた survreg が、警告なしに最大から遠い所で終わることがある: 35 行のふつうのデータ (時間は 1〜56、共変量 1 つ、層 2 つ、Weibull) で、survival … |
| D1794 | 疑い | base-r, survival | R165 | strata() のない survreg も、警告なしで最大から遠く離れた所で終わることがある (1.52.3。層のある場合は D1758): ふつうの 40 行 (時間 0.23〜23.64、共変量 2 … |
| D1406 | 確定 | MASS | R071, R074 | 尤度の最大点から離れる theta.ml の Newton 法 (thetaMl・glmNb、1.42.0): MASS の theta.ml は n / Σ w (y/mu − 1)^2 から 始め、尤度を確かめずに … |
| D1408 | 確定 | MASS | R073 | 逸脱度が dfr に届かないとき 0 を返す theta.md (thetaMd、1.42.0): 過分散がない (Poisson 極限での逸脱度が dfr より小さい) と 方程式「逸脱度 = … |
| D1723 | 確定 | base-r | R130 | 丸めだけが違う値のある Kendall の検定 (corTest): rStats.js は渡された値のまま順位を付け、同じ値だけを同順位と数えます (計算で作った 37 個の値で z は 1.2945 … |
| D1513 | 確定 | qcc |  | 関数の中で設定した qcc.options (qcc の runLength; 1.47.0): 関数の中で qcc.options(run.length = 16) を呼んでも、そのあと qcc … |
| D1678 | 確定 | qcc | R109 | Cpm の区間 (processCapability、1.49.2): 自由度は n (1 + d²)² / (1 + 2 d²) です (d は中心と目標の隔たりを標準偏差で割ったもの)。qcc には 2 … |
| D1679 | 確定 | qcc | R108 | 大きさの違う新しい群のある np 管理図 (qcc、1.49.2): 群ごとに、大きさと較正データの割合の積を中心にします。qcc は較正の中心のままで (中心が 12 の 100 個の群で … |
| D1190 | 確定 | qcc |  | 整数でない下限を持つ計数値管理図の OC 曲線 (ocCurves, 1.35.1): qcc の beta は、小数の限界での P(X ≤ UCL) − P(X ≤ LCL − 1) なので、floor(LCL) … |
| D1525 | 確定 | survival, survivalROC |  | 観測されたどの時点よりも前の予測時点での survivalROC (survivalROC の method: "KM"; 1.47.0): survivalROC … |
| D0799 | 確定 |  | R001 | predictHoltWinters の乗法の区間: 季節の係数を巡回的にとります (R は固定の位置から読みます。R Bugzilla 19369)。 |
| D1659 | 確定 | base-r | R090 | predictHoltWinters の乗法の区間 (1.49.2): その時点の誤差の重みは 1 です。R は alpha + gamma (1 − alpha) とするので、1 期先の区間が狭すぎます … |
| D0800 | 確定 |  | R002 | stl の頑健化の重み: \|R\| の正しい中央値の 6 倍 (R は偶数の長さの一部で違う順序統計量をとります。R Bugzilla 19370)。 |
| D0801 | 確定 | forecast | R008, R044 | forecastEts: クラス 3 の減衰傾向の h = 1 と、ANA・MNA の区間の係数の季節の項を、模型の定義どおりにします。 ets の減衰傾向の amse も同じです。 forecast 9.1.0 … |
| D0803 | 確定 | forecast | R013 | autoArima の段階的な探索は、最良の模型そのものの近傍から続けます (R は定数なしの ARIMA(0,d,0) の後、定数なしの 近傍を飛ばします)。 forecast 9.1.0 はそう探索します … |
| D1593 | 確定 | forecast |  | 最初の観測値の後に欠測値がある定数の系列の autoArima (autoArima、1.48.0、forecast 9.1.0): R は 5, NA, 5, 5 に平均なしの ARIMA(0,0,0) を当てはめ … |
| D0804 | 確定 | forecast | R006, R007 | ndiffs(test = "pp") は 1 期前の水準を使う Phillips と Perron の統計量 (urca の ur.pp は今期の値を使います)。 ラグの選び方を指定した ocsbTest は … |
| D0805 | 確定 | forecast | R009, R040, R041, R042 | croston は最後の観測の後の状態から予測します。四半期の easter(easterMon = true) は各四半期に割り当てます。 holt(initial = "simple") と hw(initial … |
| D1518 | 確定 | metafor | R123 | 切片のない rma: yi を中心化したかのような Q_E と τ² (rma の intercept: false; 1.47.0): metafor の rma … |
| D1691 | 確定 | metafor | R123 | 原点を通る回帰で推定値がすべて等しい場合 (intercept: false の rma、1.49.2): Q_E は残差平方和です (例で 1.6667)。metafor は Q_E 0、p 1、τ² 0 を返します。 |
| D0807 | 確定 | forecast | R014 | 欠測のある meanf: 区間に観測値の数を使います (R は長さを使います)。 forecast 9.1.0 も同じです (R014): 1.48.0 から照合は一致します。 |
| D1613 | 確定 | forecast |  | 2018-12-05 と 2025-01-09 のニューヨークの休場 (bizdays, 1.49.2): 取引所は両日とも休場でした。R の forecast パッケージは 2018 年 12 月と 2025 年 1 … |
| D1251 | 確定 | base-r |  | h が 1 未満の fourier (fourier, 1.35.1): rStats.js ではエラーです。R の行 n + 1 から n + h は逆順に数えます (h = 0 では行 n + 1 と n、h = … |
| D1252 | 確定 |  |  | lambda·z + 1 < 0 での invBoxCox のバイアス調整 (invBoxCox, 1.35.1): rStats.js の b (1 + fvar (1 − lambda) / (2 (lambda … |
| D1665 | 確定 | tseries | R110 | type "F" の terasvirtaTest と whiteTest の残差の自由度 (1.49.2): 大きい方の回帰の n − 2 lag − 1 − df です。tseries は n − lag − df … |
| D1746 | 確定 |  | R157 | 単位根のそばの AR 部分をもち、平均のない arima の対数尤度 (method "ML"): 1000 から始まる 40 点のランダムウォークで、R は ar1 0.9999975 での対数尤度を -48.848 … |
| D1705 | 確定 |  |  | MA の項と欠測値のある method "CSS" の arima: R は最初の欠測値より後の観測値をすべて使いません (後ろの値を 5 倍しても推定値が変わりません)。rStats.js … |
| D1744 | 確定 | forecast | R135 | auto.arima が大きな単位の系列の平均を落とす (autoArima): 9.9e13 から 1.4e14 までの 24 個の値に対し、forecast 9.1.0 は平均 0 の ARIMA(0,0,0) … |
| D0962 | 確定 | meta | R064 | 平均 0 の研究がある sm: "ROM" の metacont と sm: "MLN" の metamean: meta はその研究に TE -Inf・重み 0 を与えますが、k には数えます。Q の自由度と … |
| D1751 | 確定 | meta, metafor | R140 | metafor の Fisher scoring が収束しない場合の metagen と trimfill: 効果が 0.35 から 1.1 の 6 研究の例で、meta の metagen は "Fisher … |
| D1799 | 疑い | meta, metafor | R170 | tau2 = 0 で終わる metafor の REML の推定 (metarate、REML の rma と metagen; 1.52.3): 10 研究の発生率 (発生数 60, 6, 0, 2, 0, 5 … |
| D1806 | 疑い | metafor | R174 | 低い山で止まる、metafor の tau2 の ML 推定 (rma、method.tau = "ML" の metarate・metainc・metaprop・metacum・metainf、1.52.3) … |
| D1696 | 確定 | survival | R100 | 頑健な分散の曲線の se(rmean) (survfit、1.49.2): 制限つき平均の標準誤差は、曲線のものと同じく (無限小) ジャックナイフのものです。survival のものは頑健ではありません。 |
| D1548 | 確定 | emmeans, ordinal | R080, R081 | clm の emtrends (emtrends; 1.47.0): emmeans の mean.class の傾きは、尺度のモデルがなくても、項の順番によって誤ります。 y ~ x * B では 1 行だけで … |
| D1791 | 疑い | emmeans | R162 | 因子と、数千の大きさの共変量の交互作用がある joint_tests (jointTests、1.52.3): 空のセルがあると、emmeans の自由度は共変量を 1000 倍しただけで変わります (因子が 2 … |
| D1792 | 疑い | emmeans | R163 | 1e10 以上の共変量があるときの、平均の同時検定 (joint: true の emmTest、1.52.3): emmeans の test(joint = TRUE) は 4 群の平均を一次従属とみなします … |
| D1772 | 確定 | emmeans | R153 | emmeans の Scheffé の調整は、階数を大きく数えすぎることがあります (emmeans 2.0.4 と 2.0.5): 対比に残る 1e-16 ほどの丸めが 0 とみなされず、区間も p … |
| D0845 | 確定 | equivalence | R003 | 同等性の検定の mvt は統計量の相関を使います (R の誤りは模倣しません)。delta と side 0 の統計量は (\|Q − θ₀\| − δ)/SE で、 境界の近くでは s_j (Q_j − … |
| D1515 | 確定 | emmeans |  | nesting 引数つきの emmip (emmipData; 1.47.0): emmeans の emmip は nesting を与えると常に止まります ("invalid argument type"。B … |
| D1560 | 確定 | emmeans, ordinal |  | 同じ呼び出しの regrid での emmeans のバイアス調整 (regrid・biasAdjust・sigma を与えた emmeans・refGrid・emmipData; 1.48.0): emmeans は … |
| D1761 | 確定 | survival | R146 | 遠く離れた値のある共変量での coxph の頑健標準誤差: 26 行で、重みは 0.003〜22、x1 はほとんどが 65 以下で 1 つだけ 149 の例です。survival は x1 に 0.3923 … |
| D1096 | 確定 | ordinal |  | スカラーの変量項が 1 つの ordinal の clmm は loglog と cloglog のリンクを入れ替える (clmm, 1.35.1): 標準偏差が 0 付近のとき、リンクが "loglog" の R の … |
| D1753 | 確定 | lme4 | R139 | 止まった glmer が、渡したデータのオフセットを書き換える: lme4 2.0-6 の glmer(..., offset = o) が罰則つき IRLS のエラーで終わると、渡したデータフレームの列 o … |
| D1736 | 確定 | base-r | R134 | 欠損値のある Error() つきの aov: 54 行のうち 2 行で y、3 行で共変量が欠けたデータで、R は "'qr' and 'y' must have the same number of rows" … |
| D1726 | 確定 | ordinal | R136 | cauchit リンクの clm の対数尤度: 1 行だけ遠く離れた 60 行のデータで、ordinal の clm は -50.1192 と報告しますが、その推定値で尤度を式どおり計算すると -50.1150 … |
| D0866 | 確定 | coxme | R004 | coxme の疎な近似は既定で R と同じです (sparse: [50, 0.02])。50 水準以上の最初のランダム項で、行の 2 % 以下の 水準どうしの切片の情報行列の要素を 0 とするので、IPL と推定値は … |
| D1357 | 確定 | base-r |  | 時刻が欠測の行の survSplit の event (survSplit, 1.35.1): R のそこでの event は 0 であるか、同じ呼び出しでも呼び出しごとにその行の status … |
| D1360 | 確定 | base-r |  | tmerge の cumevent とオプション (tmerge, 1.35.1): R の cumevent は、対象者の開始時点以前の事象を数えますが、そのヘルプページでは破棄されるとあります (event() … |
| D1767 | 確定 | survival | R148 | 基準の人が新しい人から遠い Cox モデルの生存曲線 (survfit(fit, newdata)): R は、平均の位置の人の生存率を相対リスクで累乗します。0 から遠い共変量 (西暦や体温) と群の交互作用などで … |
| D1770 | 確定 | base-r | R151 | 文字の列の水準が、欠測で除かれる行にしかないときの、coxph の当てはめの survfit: newdata にその水準がなくても、R は "factor g has new levels c" で止まります … |
| D1771 | 確定 | base-r | R152 | 事象が 1 件もなく、因子のあるデータの coxph の当てはめに newdata を渡した survfit: R は止まります ("contrasts can be applied only to factors … |
| D1609 | 確定 | sandwich | R144 | tt() のある coxph の頑健分散 (coxph, 1.49.2): robust: true か整数でない重みで cluster() がないとき、rStats.js はサンドイッチを対象者ごとに和をとります。R … |
| D1064 | 確定 | metafor |  | GEN の 1 列の rma.mv の AIC (rmaMv、1.35.0): rmaMv は推定したパラメータを数えます。metafor は 1 列の GEN の項 (~ 0 + x — outer) で 1 … |
| D1496 | 確定 | meta |  | 度数が欠測のときの meta の Mantel-Haenszel 推定値 (metabin・metainc、1.47.0): meta の Mantel-Haenszel … |
| D1797 | 疑い | metafor | R168 | regtest(model = "rma", predictor = "ninv") が、ふつうの大きさの研究で止まる (1.52.3): 標本の大きさが 1500・1200・1700 のとき、予測変数 1/n が … |
| D1793 | 疑い | meta | R164 | 標準誤差が 0 の群がある、群間の検定 (metaSubgroup、1.52.3): ある群の効果量がすべて同じで method.random.ci = "HK" のとき、その群の変量効果の標準誤差は 0 … |
| D1601 | 確定 | pROC |  | 標準偏差が異なる場合と部分面積の Obuchowski の分散 (method: "obuchowski" の varRoc、covRoc、rocTest、powerRocTest, 1.49.2): pROC … |
| D1595 | 確定 | base-r |  | Error() のある aov の offset() (aov, 1.49.2): rStats.js は Error() がないときと同じく、応答から offset を引きます。R の aov は警告なしに無視します。 |
| D1067 | 確定 | pROC |  | roc.test の対応のない Venkatraman の検定 (method: "venkatraman" の rocTest、1.35.0): pROC は症例の割合を (m₁ + m₂)/(N₁ + N₂) … |
| D1068 | 確定 | pROC |  | 最良の閾値での ci.coords (ciCoords、1.35.0): best.policy = "omit" で pROC は反復の列をずらします (警告 "'drop' argument will be … |
| D1795 | 疑い | pROC | R166 | boot.stratified = FALSE で、片方の群がない標本を引いたときの pROC の ci.thresholds と ci.se (ciThresholds・ciSe、1.52.3。ci.coords は … |
| D0990 | 確定 | PMCMRplus | R063 | 2 群 (比較 1 つ) の dunnettTest と williamsTest: PMCMRplus は "subscript out of bounds" で失敗します。rStats.js はその 1 … |
| D1628 | 確定 | PMCMRplus, multcomp | R103 | dunnettTest の両側の p 値 (1.49.2): PMCMRplus は min(1, 2 P(max T ≥ \|t\|)) を返します。rStats.js は multcomp の Dunnett … |
| D1353 | 確定 | pROC | R141 | ブートストラップを使った 2 つの ROC 曲線の検出力 (powerRocTest, 1.35.1): pROC はブートストラップを 1 回だけ引き (その次の一様乱数は最初の曲線の var … |
| D0893 | 確定 | base-r | R045 | てこ比が 1 の行 (観測が 1 つの因子の水準): その sigma(i) は rStats.js では s です。R は残差 0 を削除の公式に入れた sqrt(d / (d - 1)) s … |
| D0898 | 確定 |  | R046 | psmirnov の log.p: rStats.js は正確な確率の対数を返します (0 のところは -Inf)。R は確率が 0 になる q > 0 が 1 つでもあると、 「computation of … |
| D0904 | 確定 | base-r | R047 | span > 1 の loess: 近傍の半径は、R のヘルプのとおり最大の距離の span^(1/p) 倍です。R は予測変数の数 p によらず sqrt(span) を 使います (p = 2 のときだけ同じ。p … |
| D1671 | 確定 | base-r | R093 | 重みが等しくない loess (1.49.2): one.delta と two.delta、したがって s・標準誤差・anovaLoess の F は重みつき平方和に対応し、span がとても大きいとき s は lm … |
| D0907 | 確定 |  | R048 | smooth (tukeySmooth): R 4.6.2 までは、S の段の「変わったか」の印を誤ることがあり、そのときは後の段を飛ばします (3R の段を返す。R 4.6.2 patched … |
| D0908 | 疑い |  | R049 | na.action = "na.omit" の runmed: R 4.6.2 はずれた値と初期化されていないメモリを返します。rStats.js はヘルプにある結果 (欠測でない値の平滑を、その位置に) を返します。 |
| D1511 | 確定 | base-r |  | 5 点より少ない周期の super smoother (supsmu の periodic: true; 1.47.0): 移動直線の窓は少なくとも 5 点です。それより少ない点では R … |
| D1709 | 疑い |  |  | smooth.spline は、曲線がほぼ全点を通る所で GCV の偽の最小を選びます: そこでは残差も 1 - df/n も引き算の丸めだけになり、その比が何桁も小さくなることがあります。10〜100 … |
| D1219 | 確定 | base-r | R077 | 3 つの値での smooth の種類 "3" (tukeySmooth, 1.35.1): R の Tukey の端の規則はベクトルの外を読みます (smooth(c(559.78, 18, 12), "3") … |
| D0917 | 確定 |  | R052 | constrOptim: 許された最後の外側の反復で判定が成り立てば convergence 0 (R は 7、"Barrier algorithm ran out of iterations")。 長さの違う ci … |
| D1164 | 確定 | base-r |  | 制御を拒否する L-BFGS-B (optim、structTS; 1.35.1): R の L-BFGS-B が目的関数を評価する前に停止する場合 (lmm が 1 未満で "ERROR: M .LE. … |
| D1167 | 確定 | base-r |  | maxit が 0 または負の Nelder-Mead と CG (optim、mle; 1.35.1): R の par は設定されないメモリ … |
| D1506 | 確定 | base-r |  | constrOptim の counts (constrOptim; 1.47.0): R の help は counts を "the sum of all optim()$counts" … |
| D0923 | 確定 | base-r | R053 | nextn: R は整数でない n を切り捨て (nextn(10.5) は n より小さい 10)、負の n に 1 を返し、互いに素でない因数では最小でない積を 返します (nextn(91, c(2, 6)) は … |
| D0924 | 確定 | base-r | R054 | convolve の "filter": R は長さ 1 の y で値を落とし (convolve(1:4, 2, type = "f") が (2, 4, 6, 8) でなく (4, 6))、n = m = 1 と … |
| D1472 | 疑い | base-r | R078 | cpgram の点の数 (cpgram, 1.44.4): R の図は、ピリオドグラムの点の数 (n %/% 2 + 1) が偶数のとき最後の点を落とします。n ≡ 3 (mod 4) では Fourier 周波数が … |
| D0929 | 確定 | base-r | R055 | 欠測のある structTS: R の loglik は -0.5 (n / N)(sum log F + sum v^2 / F) - 0.5 N log(2 pi) で、前半が n / N 倍に膨らみます (欠測 … |
| D0933 | 確定 |  | R057, R058 | armaAcf と acf2Ar: R の ARMAacf は定常性を確かめず (ARMAacf(1.1) は 1 を超える 1.1^k)、lag.max = 0 で 2 個の値を返し、pacf = TRUE で … |
| D0936 | 確定 | splines | R059 | splineDesign の負の derivs: R は黙って 0 にします。rStats.js は誤りにします。疎な出力 (R の sparse = TRUE) は含めません。 |
| D0937 | 確定 | splines | R060 | x を 1e8 倍・1e-8 倍した interpSpline: R は失敗します ("system is computationally singular")。rStats.js は当てはめます (自然 … |
| D0938 | 確定 | splines | R061 | 減少するスプラインの backSpline: R の結果は誤りです (x = 1〜6 で y = 20、15、11、8、6、5 のとき、これらの y での逆が … |
| D0943 | 確定 | base-r | R062 | R の free1way と options(contrasts): Helmert の対比を全体に設定すると、R の並べ替えの統計量は既定の半分になります (Perm Z 0.752 対 … |
| D1224 | 確定 |  | R069 | deriv = −1 での周期スプラインの predict (1.35.1): R は "segfault from C stack overflow" で終わります (R069 として報告)。rStats.js の … |
| D1386 | 確定 | haven |  | readDta (1.37.0): %tC (UTC のうるう秒を数えた 1960 年からのミリ秒) は、1970 年からの秒にする前に 1972 年以降に挿入された うるう秒を除きます。Stata の help … |
| D1388 | 確定 | haven |  | readDta (1.37.0): haven 2.5.5 が読めないファイルも読みます: 形式 120・121 (Stata 18 の別名変数。別名の値は別の frame にあり、 欠測として読んで警告)、2 進の … |

## 対応が必要なもの

- R001 sent 2026-11-27: check for an answer (R (stats): Incorrect coefficient indexing for prediction intervals in multiplicative seasonal models)
- R002 sent 2026-11-27: check for an answer (R (stats): Incorrect median calculation in robustness weights for even-length series due to consecutive psort calls)
- R003 fixed in emmeans development version (GitHub main, merged 2026-12-01); not on CRAN: update rStats.js's documents and fixtures if they depend on the old behaviour
- R004 sent 2026-11-29: check for an answer (coxme: The penalized df of a correlated first term with sparse levels does not follow from coxme's own variance matrix)
- R006 sent 2026-11-27: check for an answer (urca: ur.pp builds the statistic with y_t instead of y_{t-1} (and a 1:0 loop with use.lag = 0))
- R008 fixed in forecast 9.1.0 on CRAN (2026-12-10); compared and agreeing on 2026-12-21 (experiments/w147/w3/c57-ets-f91.mts): update rStats.js's documents and fixtures if they depend on the old behaviour
- R010 draft: decide whether to send (R (stats): ansari.test(conf.int = TRUE) with ties and an exact test: error "object 'cint' not found")
- R011 sent 2026-12-01: check for an answer (R (stats): The third derivative divides by h once instead of h^2)
- R012 sent 2026-11-20: check for an answer (MASS: predict.polr ignores the offset of newdata)
- R016 draft: decide whether to send (epiR: epi.2by2 (OR.strata.score): The score interval of the odds ratio is searched in steps from 1.1 times the estimate)
- R017 draft: decide whether to send (Exact: exact.test(method = "boschloo"), two-sided "square": The rejection region is completed by Barnard's convexity)
- R018 fixed in R-devel svn r91087 (2026-12-14); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R021 sent 2026-12-06: check for an answer (R (stats): binomial glm with large prior weights reports converged = TRUE at coefficients of 1e15 (no separation): the default start depends on the weights)
- R023 draft: decide whether to send (R (stats): residuals.glm (type = "deviance") without residual df: The deviance residuals are 0 for every row when there are no resi)
- R024 draft: decide whether to send (R (stats): optim(method = "CG") (cgmin): cgmin overwrites the start's value with the accepted one before fitting the parabola)
- R025 draft: decide whether to send (nortest: pearson.test: A value whose pnorm rounds to 1 falls in class k + 1)
- R026 draft: decide whether to send (psych: fa (minres gradient), smc (for alpha's G6): fa passes L-BFGS-B the gradient of an objective with the diagonal)
- R027 draft: decide whether to send (R (stats): qbinom with log.p = TRUE and a deep log p: qbinom)
- R028 draft: decide whether to send (R (stats): qhyper near p = 1: qhyper)
- R031 draft: decide whether to send (R (base): merge on several keys: The keys of several columns are pasted with "\r")
- R032 draft: decide whether to send (R (stats): quade.test with a missing value: A block with a missing value is dropped but still counted in b)
- R036 draft: decide whether to send (R (stats): pbeta and qbeta with a shape 0 or Inf: the point masses are checked before q <= 0, and qbeta(lower.tail = FALSE) at shapes 0, 0 gives the lower tail)
- R037 draft: decide whether to send (R (stats): integrate over reversed infinite ranges: integrate)
- R038 draft: decide whether to send (epiR: epi.ssequb, epi.ssequc, epi.sssupb: Sample size and power for trial designs)
- R039 draft: decide whether to send (exact2x2: power of the paired 2 x 2 test with errbound = 0: The power at errbound = 0 is not the exact power)
- R041 draft: decide whether to send (forecast: hw(initial = "simple"): the intervals put the Holt-Winters beta* into the ets variance as beta)
- R042 draft: decide whether to send (forecast: thetaf with a seasonal adjustment: the interval width is not reseasonalised)
- R043 fixed in R-devel (Bug 19293 closed 2026-12-07); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R044 fixed in forecast 9.1.0 on CRAN (2026-12-10); compared and agreeing on 2026-12-21 (experiments/w147/w3/c57-ets-f91.mts): update rStats.js's documents and fixtures if they depend on the old behaviour
- R045 draft: decide whether to send (R (stats): lm.influence: sigma(i) of a row with hat value 1 is sqrt(d/(d-1)) s instead of s)
- R046 draft: decide whether to send (R (stats): psmirnov(log.p = TRUE) replaces the whole result by a Monte Carlo approximation when one probability is 0)
- R047 draft: decide whether to send (R (stats): loess: for span > 1 the neighbourhood is the largest distance times sqrt(span) for every number of predictors, not span^(1/p))
- R048 draft: decide whether to send (R (stats): smooth: the 'changed' flag of the S step is sometimes FALSE after S changed values, so 3RS3R skips its last stage)
- R049 sent 2026-12-06: check for an answer (R (stats): runmed(na.action = "na.omit"): the end rule is applied after the NAs are put back (the uninitialised value was PR#19300, fixed in r90890))
- R052 draft: decide whether to send (R (stats): constrOptim reports convergence 7 when the outer test holds at the last allowed outer iteration)
- R053 draft: decide whether to send (R (stats): nextn: a non-integer n is truncated (nextn(10.5) is 10 < n) and non-coprime factors give a product that is not the smallest)
- R054 draft: decide whether to send (R (stats): convolve(type = "filter") drops values when y has length 1 and returns an empty vector when n = m = 1)
- R055 draft: decide whether to send (R (stats): StructTS: with missing values loglik multiplies the Gaussian part by n/N)
- R057 fixed in R-devel svn r91184 (2026-12-29); not yet in a release: update rStats.js's documents and fixtures if they depend on the old behaviour
- R059 draft: decide whether to send (R (splines): splineDesign silently treats a negative derivs as 0)
- R060 draft: decide whether to send (R (splines): interpSpline fails for x scaled by 1e8 or 1e-8; its 'period' is ignored and 'ord' other than 4 fails)
- R061 draft: decide whether to send (R (splines): backSpline of a decreasing interpolation spline returns a meaningless inverse)
- R062 draft: decide whether to send (R (stats): free1way: the permutation statistic depends on options(contrasts) (halved under Helmert contrasts))
- R063 draft: decide whether to send (PMCMRplus: dunnettTest and williamsTest fail with two groups)
- R068 sent 2026-12-06: check for an answer (R (stats): kmeans(algorithm = "MacQueen") corrupts R's memory when squared distances overflow)
- R069 fixed in R-devel svn r91041 (2026-12-07); backport to R-patched planned: update rStats.js's documents and fixtures if they depend on the old behaviour
- R070 draft: decide whether to send (class: bclust() on data near 1e300 corrupts R's memory (a later gc() segfaults))
- R071 draft: decide whether to send (MASS: theta.ml() keeps Newton steps that leave the maximum of the likelihood and returns far from it without a warning)
- R073 draft: decide whether to send (MASS: theta.md() returns 0 when the deviance stays below dfr (no root), the opposite end)
- R074 draft: decide whether to send (MASS: theta.ml(limit = 1) fails with "object 'i' not found")
- R076 draft: decide whether to send (MASS: lda on a matrix with na.action = na.omit or na.exclude stops with non-conformable arrays)
- R077 draft: decide whether to send (R (stats): smooth(x, kind = "3") on three values: the left end does not follow Tukey's end-point rule and does not shift with the data)
- R078 draft: decide whether to send (R (stats): cpgram drops the last ordinate when their number is even, not the Nyquist ordinate when the length is even; the band's m follows)
- R079 acknowledged: check whether it is fixed (survival: coxph: Wald test silently drops a covariate measured in large units, but still reports df = k)
- R080 candidate: decide whether to send (emmeans: emtrends of a clm with a scale model: latent and linear.predictor trends leave out the scale)
- R081 sent 2026-12-30: check for an answer (emmeans: emtrends of a clm in mode mean.class: wrong trends, one row, the trend variable named as averaged)
- R082 candidate: decide whether to send (emmeans: ordinal modes of a clm stop with 'Argument eta must be a nonempty numeric vector' when no row of the grid is estimable)
- R084 draft: decide whether to send (outliers: grubbs.test(two.sided = TRUE): a one-sided p-value above 0.5 is reflected, so a sample without outliers gets p = 0)
- R085 draft: decide whether to send (R (stats): poisson.test(): the "expected count1" of the two-sample test is wrong when r != 1)
- R087 candidate: decide whether to send (R (stats): mauchly.test: the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p)
- R088 candidate: decide whether to send (R (stats): prop.test (two groups with p given): the continuity correction is used although it exceeds the difference)
- R089 candidate: decide whether to send (R (stats): factanal (promax, scores = "regression"): the scores leave out the correlations of the rotated factors)
- R090 candidate: decide whether to send (R (stats): predict.HoltWinters (multiplicative, prediction interval): the first psi weight is not 1)
- R092 candidate: decide whether to send (R (stats): optim (method = "CG", value and par): the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024)
- R093 candidate: decide whether to send (R (stats): loess (weights, one.delta and two.delta): with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549))
- R094 candidate: decide whether to send (R (stats): loess (family = "symmetric" with a gross outlier): a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit)
- R096 candidate: decide whether to send (R (stats): quade.test (all values tied): a table in which every block is tied gives p 9.9e-08 instead of no test)
- R097 candidate: decide whether to send (R (stats): quantile (types 1 to 3): the fuzz is absolute)
- R099 candidate: decide whether to send (R (stats): psmirnov (missing z): a missing value gives a number (0.2))
- R100 candidate: decide whether to send (survival: summary.survfit (se(rmean) of a robust curve): the standard error of the restricted mean is not robust)
- R102 candidate: decide whether to send (PMCMRplus: manyOneUTest (sign of the statistic), pageTest (continuity correction): manyOneUTest)
- R103 candidate: decide whether to send (PMCMRplus: dunnettTest (two-sided p): p is twice the one-sided probability, not that of the largest |T|)
- R104 candidate: decide whether to send (PMCMRplus: shirleyWilliamsTest (two-sided permutation test): only the upward statistic is used)
- R106 candidate: decide whether to send (TOSTER: smd intervals of Glass's delta (nct, goulet): the interval can miss the estimate)
- R108 candidate: decide whether to send (qcc: qcc (type "np", newdata of another size): the calibration centre 6 is used for groups whose centre is 12)
- R109 candidate: decide whether to send (qcc: process.capability (Cpm interval): the degrees of freedom lack a square)
- R110 candidate: decide whether to send (tseries: terasvirta.test, white.test (type "F"): the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df)
- R111 candidate: decide whether to send (ca: mjca (lambda = "indicator" with supcol): the coordinates of supplementary categories are multiplied by the singular value once too often)
- R114 candidate: decide whether to send (classInt: classIntervals (style "fixed"): fixedBreaks are thrown away when the default number of classes reaches the number of distinct values)
- R119 candidate: decide whether to send (lmerTest: anova, contest (joint F of coefficients in very different units): a degree of freedom is lost)
- R120 candidate: decide whether to send (geepack: anova.geeglm (std.err "jack", "j1s", "fij"): anova(fit) uses the san.se covariance, anova(a, b) the fit's own)
- R123 sent 2026-12-30: check for an answer (metafor: rma (intercept = FALSE, equal estimates); predict (dropped moderators): QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model's columns)
- R124 candidate: decide whether to send (jtools, interactions: sim_slopes (weighted fit): the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale)
- R126 candidate: decide whether to send (cellranger, readxl: read_excel (escapes in formula text, quotes in a sheet name of range): "a_x000D_b" is left in the text of a formula; the range "'John''s'!A1)
- R127 candidate: decide whether to send (pwr: pwr.r.test (one-sided, sig.level above 0.5): power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level)
- R129 candidate: decide whether to send (afex: aov_ez: the generalized eta squared leaves out one of two equal error sums of squares (0.0667 for 0.0345))
- R130 candidate: decide whether to send (R (stats): cor.test (method = "kendall"): the statistic and the ties in its variance follow different rules for values that differ only by rounding (z 1.2874; 1.2945 by the formula))
- R132 candidate: decide whether to send (metafor: print of an rma.mv fit (struct = "UN") whose inner factor has one level stops: replacement has length zero)
- R133 candidate: decide whether to send (survival: survfit of a coxph fit without events and with a missing covariate value stops (NA/NaN/Inf in foreign function call; subscript out of bounds))
- R134 candidate: decide whether to send (R (stats): aov with Error() and missing values stops: 'qr' and 'y' must have the same number of rows)
- R135 candidate: decide whether to send (R (stats): optimHess: the Hessian depends on the scale of the parameters, with parscale too (16 and 20 for 12), so auto.arima (forecast) leaves out the mean of a series near 1e14)
- R136 candidate: decide whether to send (ordinal: clm (link = "cauchit"): the log-likelihood reported is not that of its estimates (-50.1192 for -50.1150))
- R138 fixed in lme4 (development version): update rStats.js's documents and fixtures if they depend on the old behaviour
- R141 fixed in pROC 1.19.9999 (development version, not released): update rStats.js's documents and fixtures if they depend on the old behaviour
- R142 sent 2026-12-30: check for an answer (pbkrtest: Kenward-Roger degrees of freedom of a weighted lmer fit are wrong)
- R143 sent 2026-12-30: check for an answer (lmerTest: Type I and II tests of a covariate in an interaction depend on its units)
- R144 sent 2026-12-30: check for an answer (survival: Robust variance of coxph with tt(): the rows split at the event times are taken as independent)
- R145 candidate: decide whether to send (survival: survreg with strata() ends at a log-likelihood of -1584.5 for a maximum of -83.5, without a warning)
- R146 candidate: decide whether to send (survival: coxph: the robust standard error beside a far value of the covariate is off by a factor of 5 and changes with the units)
- R150 candidate: decide whether to send (car: summary.Anova.mlm: the sphericity corrections and their p-values depend on the unit of the response (p = 0 for F = 4.9))
- R151 candidate: decide whether to send (survival: survfit.coxph(newdata=): "factor g has new levels" for a level that only incomplete rows of the data have)
- R152 candidate: decide whether to send (survival: survfit.coxph(newdata=) fails for a fit with a factor and no events: the fit has no xlevels)
- R153 candidate: decide whether to send (emmeans: adjust = "scheffe": the rank can be too high, and so the intervals too wide and the p-values too large)
- R157 candidate: decide whether to send (stats: arima() reports too high a log-likelihood beside a unit root)
- R158 candidate: decide whether to send (epiR: epi.ssequc() rounds up twice and can return group sizes that are not whole numbers)
- R160 candidate: decide whether to send (outliers: grubbs.test() gives a p-value of 0 for constant data)
- R161 candidate: decide whether to send (lmerTest: ls_means() stops with 'subscript out of bounds' for a model with character columns)
- R162 candidate: decide whether to send (emmeans: joint_tests(): degrees of freedom change, or NaN, when a covariate is multiplied by 1000 (empty cells))
- R163 candidate: decide whether to send (emmeans: test(joint = TRUE): df1 1 instead of 4 for the means with a covariate near 1e12)
- R164 candidate: decide whether to send (meta: Q.b.random 0 and p 1 between subgroups when one subgroup has standard error 0)
- R165 candidate: decide whether to send (survival: survreg() stops after 2 iterations at scale 6e-93 without a warning on ordinary data, no strata)
- R166 candidate: decide whether to send (pROC: ci.thresholds() and ci.se() stop with boot.stratified = FALSE when a replicate has no case)
- R167 candidate: decide whether to send (mcr: mcreg(): the nested bootstrap-t interval stops when a resample has one x value)
- R168 candidate: decide whether to send (metafor: regtest(predictor = "ninv") stops with "Model matrix not of full rank" for sample sizes near 1000)
- R169 candidate: decide whether to send (lme4: lmer's default optimizer ends at a variance of 0 where the REML criterion is not least (psych::ICC takes it))
- R170 candidate: decide whether to send (metafor: rma with REML sets tau2 to 0 where its own restricted log-likelihood is higher at a positive tau2)
- R171 candidate: decide whether to send (stats: nlm stops short of the minimum, or with an error, on a sum of exponentials)
- R172 candidate: decide whether to send (lmerTest: drop1 and step test a factor beside its coarsening with the df of the order of the terms)
- R173 candidate: decide whether to send (lmerTest: ls_means fails, or has a row for the covariate, where a covariate is transformed in the formula)
- R174 candidate: decide whether to send (metafor: rma with method = "ML" ends on the lower of two maxima of the likelihood without a warning)
- D1431 r-bug (confirmed) without a report: - **DescTools' JonckheereTerpstraTest with a missing value** (`jonckheereTest`, 
- D1440 r-bug (confirmed) without a report: - **runmed with na.action "na.omit"** (`runmed`, 1.43.0): R's documentation says
- D1442 r-bug (confirmed) without a report: - **dm.test with a missing error at an end** (`dmTest`, 1.43.0): forecast's `dm.
- D1445 r-bug (suspected) without a report: - **cor of a matrix with a variable that is missing, under use "everything"** (`
- D1121 r-bug (confirmed) without a report: - **pbirthday with a non-integer number of classes and more people than classes*
- D0078 r-bug (confirmed) without a report: | `wilcox.test(x, conf.int = TRUE)` (one sample or paired), exact with ties or z
- D1025 r-bug (confirmed) without a report: | `rma(yi, vi, mods = x, intercept = FALSE)` | QE is not the sum of the model's 
- D1780 r-bug (suspected) without a report: | `pwilcox`, `dwilcox`, `qwilcox` with sizes that change within one call, `pwilc
- D1010 r-bug (confirmed) without a report: | `coxph(Surv(t, s) ~ x1 + x2)` with x2 constant (or without information in the 
- D1014 r-bug (confirmed) without a report: | `summary(coxph(Surv(t, s) ~ x1 + f + offset(x2), robust = TRUE))`'s robust sco
- D1429 r-bug (confirmed) without a report: - **ksmooth with a missing value** (`ksmooth`; 1.43.0, revised in 1.47.0): R's `
- D1069 r-bug (suspected) without a report: - **mcreg with "PaBaLarge" and too few points** (1.35.0): where Passing-Bablok's
- D1514 r-bug (confirmed) without a report: - **boot_t_TOST's SMD bounds with glass** (`bootTTOST`; 1.47.0): TOSTER's boot_t
- D1317 r-bug (confirmed) without a report: - **Paired summary statistics with n1 ≠ n2** (the TOSTER-style tests, 1.35.1): T
- D1263 r-bug (confirmed) without a report: - **geeglm with scaleFix true** (`geeglm`, 1.35.1): geepack's scale.fix = TRUE h
- D1296 r-bug (confirmed) without a report: - **rq's rho with weights** (`rq`, 1.35.1): R reports the unweighted sum of the 
- D1567 r-bug (confirmed) without a report: - **lmer with a prior weight of 0** (`lmer`; 1.48.0): a row of weight 0 has infi
- D1568 r-bug (confirmed) without a report: - **simulate of a weighted lmer** (`simulateLmer`; 1.48.0): rStats.js draws the 
- D1569 r-bug (confirmed) without a report: - **The profile of a weighted lmer** (`confintLmer`, method profile; 1.48.0): lm
- D1580 r-bug (suspected) without a report: - **predict of the random part with se.fit, without newdata** (`lmerPredict` wit
- D1093 r-bug (confirmed) without a report: - **lmerTest's contest with a rank-deficient L and a right-hand side not 0** (`l
- D1505 r-bug (confirmed) without a report: - **integrate's message where QUADPACK stops early** (`integrate`; 1.47.0): with
- D1610 r-bug (confirmed) without a report: - **Weighted deviance residuals of `coxph`** (`coxphResiduals`, `type: "deviance
- D0631 r-bug (confirmed) without a report: - **Split points with `id` and survival before 3.8-12:** with counting-process d
- D0644 r-bug (confirmed) without a report: - **crr with cengroup, the variance** (1.35.0; before it `cengroup` was refused)
- D1599 r-bug (confirmed) without a report: - **Sample sizes for a true difference on the side of the null** (`epiSssupb`, `
- D1598 r-bug (confirmed) without a report: - **`powerPaired2x2` with a null odds ratio other than 1** (1.49.2): exact2x2 ta
- D1076 r-bug (confirmed) without a report: - **powerCT and ssizeCT with pilot data** (1.35.0): powerSurvEpi's lambda at the
- D1597 r-bug (confirmed) without a report: - **WebPower's `wp.correlation` with a negative r** (`wpCorrelation`, 1.49.2): i
- D1683 r-bug (confirmed) without a report: - **An unknown proportion of `powerPropTest`** (1.49.2): a root in [0, 1], on th
- D1051 r-bug (confirmed) without a report: - **The bootstrap's standard deviations for families with a dispersion** (`confi
- D1053 r-bug (confirmed) without a report: - **simulate with newdata for a binomial cbind() response** (`simulateGlmer`, 1.
- D1328 r-bug (confirmed) without a report: - **The permutation p-value of the first dose in the step-down trend tests** (1.
- D1209 r-bug (confirmed) without a report: - **lda with a declared level that is empty and a prior for every level** (`lda`
- D1198 r-bug (confirmed) without a report: - **cutree with several k and h also given** (`cutree`, 1.35.1): R's help says k
- D1390 r-bug (confirmed) without a report: - **Ckmeans.1d.dp on equal values with unequal weights** (`ckmeans`, 1.38.0): wh
- D1391 r-bug (confirmed) without a report: - **naiveBayes with a character predictor and laplace** (`naiveBayes`, 1.38.0): 
- D1393 r-bug (confirmed) without a report: - **classInt's fisher with breaks outside the data** (`classIntervals`, 1.38.0):
- D1233 r-bug (confirmed) without a report: - **The cross-correlation of one observation** (`ccf`, `acf`; 1.35.1): NaN (0/0)
- D1211 r-bug (confirmed) without a report: - **ca with nd in [0, 1) and caCoord of one dimension** (`ca`, `caCoord`; 1.35.1
- D1616 r-bug (confirmed) without a report: - **Distances and inertias of the rows in `mjca`** (`rowdist`, `rowinertia`, 1.4
- D1558 r-bug (confirmed) without a report: - **mjca's indicator analysis of a subset of categories** (`mjca` with `lambda` 
- D1559 r-bug (confirmed) without a report: - **mjca's Burt analysis of a subset of categories: the rows** (`mjca` with `lam
- D1529 r-bug (confirmed) without a report: - **mjca's supplementary variables before an active one** (`mjca` with `supcol` 
- D1708 r-bug (confirmed) without a report: - **The standard errors of `coxphWeightit`** (`coxphWeightit`): `vcov: "asympt"`
- D1594 r-bug (confirmed) without a report: - **Terms computed from the treatment or the mediator in `mediate`** (`mediate`,
- D1513 r-bug (confirmed) without a report: - **qcc.options set inside a function** (`qcc` with `runLength`; 1.47.0): qcc.op
- D1190 r-bug (confirmed) without a report: - **OC curves of attribute charts with a lower limit that is not an integer** (`
- D1525 r-bug (confirmed) without a report: - **survivalROC with a prediction time before every observed time** (`survivalRO
- D1251 r-bug (confirmed) without a report: - **fourier with h below 1** (`fourier`, 1.35.1): an error in rStats.js; R's row
- D1252 r-bug (confirmed) without a report: - **invBoxCox's bias adjustment where lambda·z + 1 < 0** (`invBoxCox`, 1.35.1): 
- D1705 r-bug (confirmed) without a report: - **`arima` with method "CSS", an MA part and missing values**: R leaves out eve
- D1560 r-bug (confirmed) without a report: - **emmeans' bias adjustment with regrid in the same call** (`emmeans`, `refGrid
- D1096 r-bug (confirmed) without a report: - **ordinal's clmm with one scalar random term swaps the loglog and cloglog link
- D1357 r-bug (confirmed) without a report: - **survSplit's event of a row with a missing time** (`survSplit`, 1.35.1): R's 
- D1360 r-bug (confirmed) without a report: - **tmerge's cumevent and options** (`tmerge`, 1.35.1): R's cumevent counts the 
- D1064 r-bug (confirmed) without a report: - **AIC of rma.mv with one GEN column** (`rmaMv`, 1.35.0): rmaMv counts the esti
- D1496 r-bug (confirmed) without a report: - **meta's Mantel-Haenszel estimate with a missing event count** (`metabin`, `me
- D1601 r-bug (confirmed) without a report: - **Obuchowski's variance with unequal standard deviations and partial areas** (
- D1595 r-bug (confirmed) without a report: - **`offset()` in `aov` with `Error()`** (`aov`, 1.49.2): rStats.js subtracts th
- D1067 r-bug (confirmed) without a report: - **roc.test's unpaired Venkatraman test** (`rocTest` with `method: "venkatraman
- D1068 r-bug (confirmed) without a report: - **ci.coords at the best threshold** (`ciCoords`, 1.35.0): with best.policy = "
- D1511 r-bug (confirmed) without a report: - **The periodic super smoother on fewer than 5 points** (`supsmu` with `periodi
- D1709 r-bug (suspected) without a report: - **smooth.spline chooses a false minimum of GCV where the curve goes through ne
- D1164 r-bug (confirmed) without a report: - **L-BFGS-B refusing its control** (`optim`, `structTS`; 1.35.1): where R's L-B
- D1167 r-bug (confirmed) without a report: - **Nelder-Mead and CG with maxit 0 or negative** (`optim`, `mle`; 1.35.1): R's 
- D1506 r-bug (confirmed) without a report: - **constrOptim's counts** (`constrOptim`; 1.47.0): R's help page says the count
- D1386 r-bug (confirmed) without a report: - **readDta** (1.37.0): `%tC` (milliseconds since 1960 counting UTC's leap secon
