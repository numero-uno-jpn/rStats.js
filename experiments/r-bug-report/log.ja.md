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

## 3 回目 (Issue #123〜#151、29 件)

| 候補 | 判定 |
|---|---|
| R067 | 新しくは報告しない: corrected in the development version 0.9.0, not on CRAN (0.8.6; read, not run) |
| R080 | バグ (確定) |
| R081 | バグ (確定): wider than recorded: no scale model is needed, and it depends on the order of the terms; also seen here on R 4.6.2 |
| R082 | バグ (確定): minor |
| R083 | バグではない: the output follows the help page; at most a request for a clearer one |
| R100 | バグ (確定) |
| R102 | バグ (確定): both points |
| R103 | バグ (確定) |
| R104 | バグ (確定) |
| R105 | バグではない: ties.method = "first" is the documented default; at most a request for another default |
| R106 | バグ (確定): also in the development version 0.9.0 |
| R108 | バグ (確定) |
| R109 | バグ (確定) |
| R110 | バグ (確定) |
| R111 | バグ (確定) |
| R112 | バグではない: threshold and eps work as documented |
| R113 | バグではない: the help page advises against weights of 0 (read, not run) |
| R114 | バグ (確定): minor |
| R116 | バグではない: a numerical weakness, with warnings |
| R117 | バグではない: tol is documented |
| R118 | 新しくは報告しない: known: lme4/lme4 #880 (corrected in the development version) and #1060 (open, gaussian glmer); look at glmer's sigma in the next release |
| R119 | バグ (確定) |
| R120 | バグ (確定) |
| R121 | バグではない: inv.var is documented as the inverse of the variance; weights near 0 have the same limit |
| R123 | バグ (確定): the newmods point (D1690) is documented and left out |
| R124 | バグ (確定): the fault is in jtools (wtd.sd); a supplement to jacob-long/interactions #74 |
| R125 | バグではない: rounding of decimals (read, not run) |
| R126 | バグ (確定): minor; the fault is in cellranger (as.cell_limits) |
| R127 | バグ (確定): minor |

- R054 (既報 PR#16135) と R097 (関連 PR#15811) に、既報の調査の追記があった。
- R081: `emtrends.R` を R 4.6.2 で動かし、尺度のモデルなしで誤ること、`x * B` と `B * x` で違うことを確かめた。rStats.js は 3 つの式とも差分商どおり。
- R124: `jtools::wtd.sd` の 3 つの値も R 4.6.2 で同じ。

## 4 回目 (Issue #152〜#187、36 件、D 番号の項目)

| 項目 | 判定 | 要点 |
|---|---|---|
| D0078 | 修正済み | corrected in R-devel (r91005; R018) |
| D0631 | 修正済み | corrected in survival 3.8-12 |
| D0644 | バグ | confirmed (read, not run) |
| D1003 | バグではない | R is right: D is at most 1, and q was above 1 |
| D1010 | バグ | confirmed, minor, only when the iterations run out |
| D1014 | 修正済み | corrected in the development version of survival (therneau/survival #358, #362) |
| D1025 | バグ | confirmed, the same as R123 |
| D1051 | バグ | confirmed |
| D1053 | 修正済み | corrected in the development version of lme4 (#336; read, not run) |
| D1064 | バグ | confirmed |
| D1066 | 未確定 | not examined: no example of the one doubtful point (row and column names in different orders) |
| D1067 | バグ | confirmed |
| D1068 | バグ | confirmed |
| D1069 | 未確定 | strongly suspected, not run yet; on hold |
| D1076 | バグ | confirmed (read, not run) |
| D1087 | バグではない | the precision of a fast approximation (read, not run; an earlier outside reading: a bug) |
| D1093 | バグ | confirmed |
| D1096 | バグ | confirmed, already reported (runehaubo/ordinal #76, open; #77, not merged) |
| D1105 | 修正済み | corrected in the development version of lme4 (#1025, R138) |
| D1121 | バグ | confirmed, minor |
| D1163 | バグではない | bad scaling; scale and abs.tol are there for it |
| D1164 | バグ | confirmed, minor |
| D1167 | バグ | confirmed; the par of R is not to be compared |
| D1168 | バグではない | overflow |
| D1169 | バグではない | an invalid argument |
| D1190 | バグ | confirmed |
| D1198 | バグ | confirmed, minor |
| D1208 | バグではない | rounding of degenerate data |
| D1209 | バグ | confirmed, minor |
| D1211 | バグ | confirmed, minor, for cacoord of one dimension; nd below 1 is a wrong argument |
| D1220 | バグではない | an invalid argument |
| D1233 | バグ | confirmed, minor |
| D1248 | バグではない | years before 1000 |
| D1249 | バグではない | degenerate data |
| D1251 | バグ | confirmed, minor |
| D1252 | バグ | confirmed, minor |

- D1003: R 4.6.2 と rStats.js の値は、q = 0.9〜1.5、片側・両側、上側・下側、正確・極限のすべてで一致した。台帳の説明だけが誤りだった。
- D1105: 2026-11-18 に出した lme4 #1025。R138 として加えた。

## 5 回目 (Issue #188〜#210、23 件、D 番号の項目)

| 項目 | 判定 | 要点 |
|---|---|---|
| D1263 | バグ | confirmed, already reported (hojsgaard/geepack #8, #9, open; #27, not merged) |
| D1274 | バグではない | stopping no path early at a limit of 0 is intended; the settings left behind and the NaN were not seen in glmnet 5.1; cv.glmnet not examined |
| D1296 | バグ | confirmed |
| D1317 | バグ | confirmed, minor (read, not run) |
| D1328 | バグ | confirmed, to go with R104 |
| D1353 | バグ | confirmed, wider than recorded: the power depends on the seed and more replicates do not help |
| D1357 | バグ | confirmed; R's value is not to be compared |
| D1360 | バグ | confirmed, both points |
| D1386 | バグ | confirmed, minor (read, not run) |
| D1388 | バグ | confirmed for the strLs of format 119 (corrected in the development version); formats 120 and 121 are not supported, no fault; 104 to 108 not examined |
| D1390 | バグ | confirmed, minor (read, not run) |
| D1391 | バグ | confirmed (read, not run) |
| D1392 | バグ | confirmed, minor, also for fisher |
| D1393 | バグ | confirmed |
| D1429 | バグ | confirmed, minor, for a missing x; NA for a missing y is no fault |
| D1431 | バグ | confirmed, the same as R015 |
| D1440 | バグ | confirmed; endrule keep is corrected in R 4.6.2 patched (PR#19300), median is left |
| D1441 | バグではない | R is right: is.na() is TRUE there, only one part of the number is finite |
| D1442 | 修正済み | corrected in forecast 9.1.0 |
| D1445 | 未確定 | a disagreement with the help page, perhaps intended; to be reported as a matter of the documentation |
| D1476 | バグではない | an invalid argument |
| D1479 | バグではない | an invalid argument |
| D1482 | バグではない | a coding outside the help page |

- D1441・D1392: `fft-classint.R` を R 4.6.2 で動かし、指摘のとおりと確かめた。

## 6 回目 (Issue #211〜#229、19 件、D 番号の項目)

| 項目 | 判定 | 要点 |
|---|---|---|
| D1496 | バグ | confirmed, also in meta 9.0-0 (read) |
| D1505 | バグ | confirmed, on finite intervals; the value and the error estimate are right |
| D1506 | バグ | confirmed, minor |
| D1511 | バグ | confirmed, minor |
| D1513 | バグ | confirmed; qcc.options may be deprecated in 3.0 (#65) |
| D1514 | バグ | confirmed (read, not run) |
| D1515 | バグ | confirmed, minor |
| D1525 | バグ | confirmed, minor |
| D1529 | バグ | confirmed |
| D1538 | バグではない | the help page advises against offset in emtrends |
| D1555 | バグではない | resolved before: the same behaviour now |
| D1556 | バグではない | a limit of the optimiser; auto.arima drops such fits and the model chosen is the same |
| D1558 | バグ | confirmed |
| D1559 | バグ | confirmed (read, not run) |
| D1560 | バグ | confirmed |
| D1567 | 修正済み | known, the same as R118: lme4/lme4 #880, corrected in the development version |
| D1568 | 修正済み | corrected (lme4/lme4 #1057; read, not run) |
| D1569 | 修正済み | corrected in the development version of lme4 (#192, #1021) |
| D1570 | バグ | confirmed; the fault is in pbkrtest, so lmerTest and emmeans have it too |

## 7 回目 (Issue #230〜#239、10 件、D 番号の項目)

| 項目 | 判定 | 要点 |
|---|---|---|
| D1573 | バグではない | the help page describes it so and calls it experimental (read, not run) |
| D1576 | バグ | confirmed; not the same as R119 |
| D1580 | 未確定 | seen in lme4 2.0-6; on hold until the next release (its NEWS has a correction of the length of se.fit under na.exclude) |
| D1590 | バグではない | the precision of an interpolated profile |
| D1593 | バグ | confirmed, minor |
| D1594 | バグ | confirmed, already reported (kosukeimai/mediation #95, open) |
| D1595 | バグ | confirmed; no word of it in the help page |
| D1597 | バグ | confirmed; no effect with rho0 = 0 |
| D1598 | バグ | confirmed |
| D1599 | バグ | confirmed, to go with R038 |

## 8 回目 (Issue #240〜#247 の 8 件と、R067 の項目 D1082)

| 項目 | 判定 | 要点 |
|---|---|---|
| D1082 | 修正済み | corrected in the development version 0.9.0 of TOSTER (R067; read, not run) |
| D1600 | バグではない | the help page describes it so; at most a request |
| D1601 | バグ | confirmed; small where the two standard deviations are equal |
| D1602 | バグではない | a limitation with a warning |
| D1609 | バグ | confirmed; cluster with the subjects avoids it |
| D1610 | バグ | confirmed |
| D1613 | バグ | confirmed as missing data, minor; the fault is in timeDate (holidayNYSE) |
| D1616 | バグ | confirmed |
| D1660 | バグ | confirmed, minor |

## 9 回目 (Issue #248〜#252、5 件、D 番号の項目)

| 項目 | 判定 | 要点 |
|---|---|---|
| D1683 | バグ | confirmed, minor; what PR#17345 (corrected) left |
| D1702 | バグではない | rounding of degenerate data |
| D1705 | バグ | confirmed; the help page says only that many innovations may be missing, so it may be judged as intended |
| D1708 | 修正済み | corrected in WeightIt 2.2.0 |
| D1709 | 未確定 | a numerical weakness, minor; on hold (judged from our output, the source not read yet) |

## 報告済みになったもの (2026-12-30)

公開の issue はソースの引用を含むので開かない。返事と修正された版は、R-bug-report が知らせる。

| 項目 | 報告 | 報告先 | 状態 |
|---|---|---|---|
| D1353 | R141 | pROC の GitHub の #265 | 取り下げ。開発版 1.19.9999 で修正済み、未リリース (1.19.1 では再現) |
| D1570 | R142 | pbkrtest の GitHub の #22 | 未解決。開発版でも再現 |
| D1518 など | R123 | metafor の GitHub の #115 | 未解決。5.2-1 と開発版 5.3-7 で再現 |
| D1548 | R081 | emmeans の GitHub の #600 | 未解決。2.0.4 と開発版 2.0.6 で再現。`mode = "prob"` でも、共変量が因子より前にあると誤る |
| D1576、D1749 | R143 | lmerTest の GitHub の #74 | 未解決。3.2-1 と開発版で再現。Type I の F も単位で変わる |
| D1609 | R144 | survival の GitHub の #382 | 未解決。3.8-3 と開発版 3.8-15 で再現。整数でない重みなら `robust` なしでも起きる |
| D1601 | なし | 報告しない | pROC の開発版 1.19.9999 で修正済み、未リリース (1.19.1 では再現) |

## 再現の実行の依頼 (#256・#257・#258、2026-12-30)

R 4.6.2 と R-devel r91079 で実行し、出力を返信した。版で違ったのは次の 3 つ。

- **D1440** (`runmed` の `na.omit`): r91079 では再現しない。**R048** (`smooth` の `changed`): 4.6.2 は FALSE、r91079 は TRUE。
- **D1511** (`supsmu` の `periodic`、4 点): #258 では 4.6.2 が NaN、r91079 が 0.429 と 0.357。ただし #256 と単独の実行では 4.6.2 も有限の値で、同じ版でも前に実行した内容によって変わる。版の違いとは言えない。
- #255: 公開中の 5 件 (D1570・R123・R081・D1576・D1609) は、2026-12-30 の開発版ですべて再現 (R-bug-report の確認)。

## 判定の訂正 (#247、2026-12-30)

**D1660** (欠測のある `ets` の `sigma2`): 「バグ (確定、軽微)」から「不明 (仕様の可能性が高い)」に訂正され、報告は保留。forecast には投稿しない。分類を r-bug から design-choice に変え、「欠測の割合だけ区間が狭くなる」という説明も直した。rStats.js の計算は変えていない。

rStats.js での模擬実験 (`experiments/ets-missing-sigma2/`、alpha ごとに 1,500 回 × 2) は先方の表とほぼ同じ。欠測の直後の残差の二乗を 1 + (直前の欠測の数) × alpha^2 で割ってから観測数で割ると (`scaled`)、sigma2 の平均はどの alpha でも 1.01〜1.03 になる。ただし、末尾の欠測による次の値の不確かさは別なので、区間に入る割合は alpha が大きいと 95% に届かない (90.1〜93.7%)。取り入れるかはユーザーの判断待ち。

#263 (R090・R061 の差し替えの例): R 4.6.2 と R-devel r91079 で同じ出力。返信済み (2026-12-30)。

## 新しい候補 19 件の検証 (#264、2026-12-31)

| 判定 | 報告の候補 |
|---|---|
| バグ | R129・R134・R135・R145・R150。軽微: R130・R132・R133・R136・R151・R152。極端なデータだけ: R146 |
| バグだが新しく報告しない | R148 (既報。survival の公開 issue 326 番)、R139 (lme4 2.1.0 では起きない)、R140 (meta 9.1-0 でおおむね解消) |
| 報告しない | R131 (仕様の可能性)、R137 (既知の制限)、R147 (仕様の範囲)、R149 (極端なデータだけで、警告が出る) |

- 後ろの 2 行の 7 件は、報告の一覧で `withdrawn` にした。残る 12 件は `candidate` のまま。投稿はユーザーが行う。
- **R135** は forecast ではなく R 本体の `optimHess`。パッケージと題名を直した。
- **D1736** (`aov`) と **D1769** (`aov_ez`) に、先方が見つけた例を足した。どちらも手元で再現した (`issue265.txt`、`aov-pvalue-na.txt`)。

#265 (R130・R134・R135 の再現): R 4.6.2 と R-devel r91079 で、版の行のほかは同じ出力。返信済み (2026-12-31)。

### 判定の更新 (#264 の 2 回目の返信、2026-12-31)

- **R151 (D1770)**: 軽微ではなく、独立した報告にする。survival 3.8-3 では動き、3.8-13 と 3.8-15 で止まる。手元の 3.8-12 でも `cox.zph`・`residuals(type = "score")`・`basehaz`・`model.matrix` が止まるのを確かめた (`residuals` の既定と `predict` は動く)。
- **R133 (D1735)**: 原因は層別ではなく、共変量の欠測値。手元でも確かめ、記述を直した。先方の返信では R152 と書かれているが、R152 (D1771) は欠測値がなくても因子と `newdata` があれば起きる。番号を返信で確かめた。
- **R135**: 既報 (R-devel のメーリングリスト、2005 年と 2023 年)。**R130**: 送らないことを勧めるとのこと。**R129**: 平方和が等しくても、誤るのは約半分。

#266 (forecast の開発版 9.1.0.9000、コミット 7da38d6 での R041・D1252・D1660 の再現): R 4.6.2 で実行し、出力は版の行のほかは CRAN の 9.1.0 と同じ。返信済み (2026-12-31)。導入は使い捨てのコンテナの中だけで、ソースは読んでいない。エミュレーションの `tar` はフォルダを作れないので、R の `untar(tar = "internal")` で展開する。

### #264 の 3 回目の返信 (2026-12-31)

- 番号は手元の指摘のとおりだった (欠測値が原因なのは R133)。**R133 と R152 は 1 件**にまとめ、両方の例を入れる。**R151 は別の 1 件**。どれも未登録で、survival に先に出した報告への反応を待つ。

#278 (D1746、`arima` の対数尤度の再現): R 4.6.2 と R-devel (2026-12-13 r91079) で実行し、`co2` の当てはめの 9〜10 桁目と版の行のほかは同じ。単位根のそばでは定義の式の値とずれる (AR(1)、phi 0.99999: -653.887 と -658.795)。返信済み (2026-12-31)。

#277 (`arima` の 5 例): 原因と直し方の依頼は取り下げた。先方も原因と直し方は控え、数値と判定だけを返した (ユーザーの了承を得て読んだ)。D1746 は R のバグと確認 (R157)。

#278 の差し替えのスクリプト: どちらの版でも `phi = 0.99996` の `arima()` が標準誤差の計算 (`solve.default`) でエラーになり止まる。ループを `try()` で囲んだ出力も添えて返信 (2026-12-31)。`co2` の `c(3, 0, 0)` は `arima` -522.473、`arima0` -525.512。欠測 30 個と d = 2 の例は、報告値 -228.242、正確な値 -232.604。

## 2027-01-01: #282 (D1772〜D1783、R153〜R158)

候補 5 件を CRAN の現行版 (emmeans 2.0.5、epiR 3.0.3、survival 3.8-13、geepack 1.3.13) と R 4.6.2 で確かめて伝え、判定を受け取った。作者への報告はまだ 0 件。

- **R158** (D1781、epiR): バグ。報告の準備済み。整数にならないことを中心にする
- **R153** (D1772、emmeans): バグ (軽微)。開発版 2.0.6 と `warpbreaks` でも起きる。準備済み、保留
- **R154** (D1773)・**R155** (D1774)・**R156** (D1778): 極端なデータか、推定できないデータだけなので報告しない。R155 は、乱数のデータではクラスター 6・係数 6 の 14% だけで起き、クラスター 7 以上では 0 回
- **D1780** (`pwilcox`): R-devel で直っているので報告しない

## 2027-01-02: #282 の 3 回目の返信 (R161〜R173)

13 件の判定を差異 DB に反映した。バグと確認 10 件 (R161〜R168・R172・R173)、R の仕様か最適化の限界 3 件 (R169〜R171)。作者への報告は R164 (meta #138) と R172 (lmerTest #75) の 2 件 (どちらも先方が 2027-01-02 に送った)。R165 は R145 と同じ不具合、R166 は pROC の開発版で直っている。

報告先の issue の本文にはソースの引用と修正案があるので、**開かない**。R174 (D1806) はまだ伝えていない (push の後)。

訂正の返信 (同じ日): R167 は軽微ではない。既定の標本の数でも、x に重なりがあれば止まる (8 点で 8 回中 7 回)。止まらずに誤った区間を返すこともある。メンテナーへのメールは用意済みで、まだ送っていない。

訂正の返信 (同じ日、2 回目): R162 (D1791) は影響が大きい。`emmeans()` でも、空のセルの平均に `nonEst` でなく値が出る (共変量の平均が 10,000 を超えるあたりから)。文面は用意済みで、まだ送っていない。

rStats.js 1.52.3 の `emmeans` で、空のセルのある 2 × 3 の配置 400 組 (共変量の平均 1〜1e10、基準の水準も変更) を調べた。推定できない平均は 400 組とも `NaN`、ほかの平均のずれは最大 1.4e-14 (`experiments/fuzz-judge-1523/focus3/non-estimable.mjs`)。
