# R の不具合の候補の検証結果 (R-bug-report、2026-12-30)

ソースを読む側 (R-bug-report、R-devel r91194、再現は Windows の R 4.5.2) が、判定だけを知らせてきたもの (claude-code-work の Issue #59〜#78)。ソースの引用や原因の説明は受け取っていない。報告の文面は先方が作り、送るのはユーザー。

| 候補 | 判定 | 根拠 |
|---|---|---|
| R045 `lm.influence` | バグ | ヘルプはてこ比 1 の行の `sigma` と `coefficients` を `NaN` とする。出力は違う |
| R046 `psmirnov` | バグ | 記載どおり |
| R047 `loess` span > 1 | バグ | ヘルプと出力の食い違い (予測変数 1、2、3 個) |
| R048 `smooth` | `do.ends`・`endrule` 属性はバグ、`changed` は修正済み | PR#19280 (R 4.6.2 patched)。`endrule` 属性は 2016 年に既報 |
| R050 `nlm`・`nlminb` | 仕様 | ヘルプが、有限でない値の置き換えを述べている |
| R051 `nlminb` | バグとは言えない | R 4.5.2 (Windows) で再現せず、環境による |
| R052 `constrOptim` | バグ | 記載どおり |
| R053 `nextn` | 整数でない n だけバグ | `nextn(91, c(2,6))` = 128 はヘルプの Note の例。負の n は定義に反しない |
| R054 `convolve` | 長さ 1 の y だけバグ | 2007 年と 2017 年に既報。x より長い y はヘルプに規定がない |
| R055 `StructTS` | バグ | 独立のカルマンフィルタとも違う (欠測 31 個で -611.742 と -441.758) |
| R056 `makeARIMA` | 仕様 | ヘルプの Warning が、検査をほとんどしないと明記 |
| R058 `acf2AR` | 仕様 | 自己相関でない列は、ヘルプの条件を満たさない入力 |
| R059 `splineDesign` | バグ (軽微) | ヘルプは `derivs` を 0 から ord - 1 とする |
| R060 `interpSpline` | x の単位と `period` はバグ、`ord` は仕様 | ヘルプは `ord = 4` だけの実装と述べる |
| R061 `backSpline` | バグ | 台帳の例は単調でなかった。単調な例 (`check.R`) でも誤る。PR#14386 (2010 年) の修正が不完全 |
| R062 `free1way` | バグ | 先方は未実行 (R 4.5.2 に関数がない) |
| R065 `profile(<mle>)` | 仕様 | ヘルプは名前で選べるとは書いていない |
| R077 `smooth("3")` | バグ | 記載どおり |
| R078 `cpgram` | 不明 | ヘルプに規則の説明がない |
| R085 `poisson.test` | バグ | 記載どおり |

`check.R`・`check.txt`: R061 の単調な例、R060 の単位、R045 を R 4.6.2 で確かめたもの。

## 2 回目 (Issue #79〜#122、44 件)

| 候補 | 判定 |
|---|---|
| R010 | バグ (確定) |
| R015 | 修正済み: the -1.727 comes from dwilcox of R 4.6 (PR#19375), corrected in R-devel and not yet in R 4.6.x; DescTools keeps negative values near -4e-16 by rounding |
| R016 | バグ (確定) |
| R017 | バグ (確定): small effect |
| R020 | バグではない: the output follows the formulas of the help page; a request at most |
| R023 | バグ (確定) |
| R024 | バグ (確定) |
| R025 | バグ (確定) |
| R026 | バグ (確定) |
| R027 | バグ (確定): minor |
| R028 | バグ (確定): depends on the platform; another example given (14402, 8728, 1228) |
| R031 | バグ (確定): only with several key columns |
| R032 | バグ (確定): the help page says that the block is removed |
| R033 | バグではない: order 0 of the approximation is the identity; a missing check at most |
| R036 | バグ (確定): both points |
| R037 | バグ (確定): reported on R-devel in July 2019, not corrected |
| R038 | バグ (確定): three points |
| R039 | バグ (確定) |
| R041 | バグ (確定) |
| R042 | バグ (確定) |
| R063 | バグ (確定) |
| R064 | 修正済み: corrected in meta 9.0-0 (2026-11-13; guido-s/meta #103) |
| R070 | バグ (確定): the fault is in class (knn1), not in e1071 |
| R071 | バグ (確定): rare |
| R072 | バグではない: the help page says that missing weights are taken as 1 |
| R073 | バグ (確定): minor |
| R074 | バグ (確定): minor |
| R075 | バグではない: responses between 0 and 1 are outside the distribution |
| R076 | バグ (確定) |
| R084 | バグ (確定) |
| R086 | バグではない: the help page of glm.control gives the default tolerance |
| R087 | バグ (確定) |
| R088 | バグ (確定): the help page says nothing for two groups with p given: the ground is the disagreement with one group |
| R089 | バグ (確定): asked on R-help in May 2003, not corrected |
| R090 | バグ (確定) |
| R092 | バグ (確定): PR#8786 (2006) corrected it in part |
| R093 | バグ (確定) |
| R094 | undecided (a limitation, with a warning); not reported for now |
| R095 | バグではない: a request for an option such as digits.rank |
| R096 | バグ (確定) |
| R097 | バグ (確定) |
| R098 | バグではない: the help page states the tolerance |
| R099 | バグ (確定): minor |
| R128 | バグではない: tol.root is documented |

- R028: 厳密な整数計算では、`qhyper(1 - 1e-15, 14402, 8728, 1228)` は 893、台帳の例は 620 (台帳の 617 は、離散分布の分位点が p に付ける 8 ε の許容つきの値。rStats.js はどちらも許容つきで 891 と 617)。
- R070: `class::knn1` の 1 行の例は、R 4.6.2 (Linux) でも `gc()` で異常終了した。
- R020・R033 は、前の外部の読み手 (2026-11-30) の「バグ」と判定が違う。新しい判定を採った。
