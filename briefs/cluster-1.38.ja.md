# 1.38.0 分類とクラスタリングの設計

範囲はユーザーの決定 (2026-12-08、ROADMAP): simple-statistics にあって rStats.js の `kmeans`・`hclust`・`cutree`・`lda` で足りない
もの。照合の相手は cluster 2.1.8.3・classInt 0.4.11・e1071 1.7.17・KernSmooth・Ckmeans.1d.dp 4.3.6 (参照のイメージ、2026-12-08 に
Ckmeans.1d.dp を足した)。どれも GPL・LGPL なので、関数を呼ぶだけの黒箱 (ソースは読まない)。実装は公開の論文・文書から書く。
実験の記録は `experiments/cluster138-log.md`。

## 関数 (入口 `/multivariate`、kmeans・hclust と同じ)

| R | rStats.js | 材料 |
|---|---|---|
| `cluster::silhouette` (default: 群の番号と dist) と `summary` | `silhouette(clusters, d)` → 行ごとの cluster・neighbor・silWidth と、群ごとの平均幅・大きさ・全体の平均幅 | Rousseeuw (1987) の定義 |
| `classInt::classIntervals` (style: fixed・sd・equal・pretty・quantile・kmeans・hclust・bclust・fisher・jenks・dpih・headtails・maximum・box) | `classIntervals(x, n, { style, ... })` → `{ brks, style, nobs, intervalClosure, parameters }` | 各 style の文献 (Jenks 1977、Fisher 1958、Jiang 2013 の head/tail、Wand 1997 の dpih、e1071 の bclust の文書) と実験 |
| `e1071::naiveBayes` と `predict` | `naiveBayes(formula, data, { laplace })`・`naiveBayes(x, y)` と `naiveBayesPredict(fit, newdata, { type, threshold, eps })` | 単純ベイズの定義 (数値は正規分布、因子は度数と Laplace 平滑化) と実験 |
| `Ckmeans.1d.dp::Ckmeans.1d.dp` | `ckmeans(x, k, { y, method, estimateK })` → cluster・centers・withinss・size・totss・tot.withinss・betweenss・BIC | Wang & Song (2011) の動的計画法と、BIC による k の選び方は文書と実験 |

## 実験でわかったこと (probe 1)

- silhouette: 行列 (cluster・neighbor・sil_width)、`summary` に群ごとの平均幅・大きさ・全体の平均。群が 1 つなら NA。1 点だけの群の
  幅は 0。
- classIntervals: 結果は `var`・`brks` と属性 style・nobs (重複を除いた数)・intervalClosure (既定 "left")・parameters (sd、kmeans、
  hclust、bclust、fisher)。bclust は乱数を使い、小さな入力で「有効な解が見つからない」と止まることがある (jitter の警告)。
- naiveBayes: apriori (度数)、数値の列は群ごとの平均と標準偏差、因子の列は群ごとの比率 (laplace で平滑化)。predict の raw は事後確率
  で、欠測の列は無視される。threshold は 0.001。
- Ckmeans.1d.dp: k の範囲を与えると BIC で選ぶ (警告: k の上限が値の種類より多いと減らす)。

## 照合

oracle/cluster138.R が乱数の種を固定した入力で 4 つの関数と全部の style を流し、fixture に。網羅の配列 fuzz1351-multivariate-cluster
(オプション × 入力の軸: 長さ・同値・尺度・群の数・欠測)。乱数を使う style (kmeans、bclust) は R と同じ乱数列 (setSeed) で同じ結果に
する。

## 決めたこと (ユーザー、2026-12-08: すべて推奨どおり)

1. 1 次元の最適な k-means の名前: `ckmeans` (simple-statistics と同じ名前。R では `Ckmeans.1d.dp`)。
2. 予測は `naiveBayesPredict` (`ldaPredict` と同じ形)。
3. silhouette の入力は群の番号の配列と `dist` の結果 (kmeans の結果の `cluster` もそのまま渡せる)。pam などの分割の結果は対象外
   (cluster の pam は入れない範囲)。
4. classIntervals の `largeN` (大きな入力で一部を抜き出す) と `samp_prop` も R と同じ乱数で入れる。
