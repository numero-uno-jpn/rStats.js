- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

前の会話の記憶 (ブランチ名・担当・作業) は使わず、この依頼だけを読んで答えてください。

# 依頼 1/2: R 本体の誤りと思われる 16 件の裏取り

統計ライブラリ rStats.js を R の出力と比べる中で、R の側の誤りと思われるものが見つかりました。作者に報告する前に、公開されているソース・NEWS・報告の記録を読んで、下の 1 件ずつについて教えてください。**私の説明が間違っている可能性もあります。**賛成する前に、反対の証拠を探してください。

## 必ず守ること (クリーンルーム)
rStats.js の開発側は、R と GPL のソースを読まない決まりです。答えは言葉と数式だけで書いてください。
- コードを書かない。疑似コードや、直し方のコードも書かない
- ソースの文面とコメントを引用しない
- 内部の関数名・変数名を出さない。公開の関数名と引数名はよい
- 読んでいないことは「未確認」、推測は「推測」と書く

## 1 件ごとに答えること
1. **判定**: 誤り / 意図した仕様 / 説明が間違い / 判断できない。理由を 1〜3 文で
2. **原因**: どの計算がどう違うか。正しい式と、いまの式を数式で
3. **既存の報告と修正**: 同じ報告 (Bugzilla・メーリングリスト・GitHub の Issue) の URL、開発版で修正済みならその版か日付
4. **読んだ版**: ソースの版と日付。CRAN の最新版でなければ、そう書く
5. **報告先**: いまの正しい報告先

件数が多いので、短くてかまいません。途中で終わるときは、どこまで済んだかを書いてください。

## 答えの置き場所
答えは、**この Issue へのコメント**に書いてください。長ければ、いくつかのコメントに分けてください。コメントの先頭に「- 差出人: ChatGPT / R のソースの読み手」と書き、最後のコメントに、上の「必ず守ること」を守ったかを書いてください。ファイル・ブランチ・Pull request は作らず、Issue は open のままにしてください。答えは、こちらで R の出力と照らしてから使います。

## 候補
番号は、こちらの管理番号です。要約は英語です。

### R085 R (stats): poisson.test() with two counts and r other than 1
poisson.test(x, T, r) with two counts returns n r T1 / (T1 + r T2) as the expected count of the first sample; under the null hypothesis it is n r T1 / (r T1 + T2). They agree only for r = 1 or T1 = T2. The p-value, interval and estimate are right.

### R086 R (stats): glm, lm, qr (rank with several nearly equal columns)
an exactly dependent column can be kept: 32 of 100 random data sets with a date beside year, month and day have full rank and coefficients near 1e13.

### R087 R (stats): mauchly.test
the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p.

### R088 R (stats): prop.test (two groups with p given)
the continuity correction is used although it exceeds the difference: prop.test(c(5, 10), c(10, 20), p = c(.5, .5)) gives X-squared 0.15 where the help page asks for 0.

### R089 R (stats): factanal (promax, scores = "regression")
the scores leave out the correlations of the rotated factors: mean squared error against simulated factors 0.437, with them 0.198.

### R090 R (stats): predict.HoltWinters (multiplicative, prediction interval)
the first psi weight is not 1: the interval one step ahead is narrower than the one-step errors (AirPassengers half-width 19.75 for 21.79).

### R091 R (stats): splinefun (method = "monoH.FC")
not monotone for the data 0, 13, 15, 15: 15.032 between the last points.

### R092 R (stats): optim (method = "CG", value and par)
the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024.

### R093 R (stats): loess (weights, one.delta and two.delta)
with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549).

### R094 R (stats): loess (family = "symmetric" with a gross outlier)
a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit.

### R095 R (stats): fligner.test, quade.test (ties)
ranks of computed deviations and ranges are split by rounding: 3.31562 for whole numbers, 3.50597 for the same data / 10; there is no digits.rank as in wilcox.test.

### R096 R (stats): quade.test (all values tied)
a table in which every block is tied gives p 9.9e-08 instead of no test.

### R097 R (stats): quantile (types 1 to 3)
the fuzz is absolute: quantile(1:100, 0.07, type = 1) is 8 where 7/100 is 0.07.

### R098 R (stats): predict.lm, predict.glm (non-estimable predictions)
the check is absolute: no warning for a covariate near 1e-9, a warning for the same data in other units.

### R099 R (stats): psmirnov (missing z)
a missing value gives a number (0.2).

### R128 R (stats): wilcox.test (conf.int = TRUE, normal approximation)
tol.root is absolute (1e-4): for two samples of 10 the interval is [-14, -1]; the same data times 1e-6 give the whole range, [-24, 12] in that unit, with the estimate 12 for -7.5, without a warning. The p-value is right.

## 完了条件

全件の答えがコメントにそろい、macmini.local の側で読み終えたら、こちらで close します。
