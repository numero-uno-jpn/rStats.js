- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

前の会話の記憶 (ブランチ名・担当・作業) は使わず、この依頼だけを読んで答えてください。

# 依頼 2/2: R のパッケージの誤りと思われる 28 件の裏取り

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

### R100 survival: summary.survfit (se(rmean) of a robust curve)
the standard error of the restricted mean is not robust: weights times 100 make it 10 times smaller (2.0778, 0.2078) while std.err of the curve is unchanged.

### R101 survival: survfit (stype 1 with ctype 2, robust: std.err and logse)
std.err is on the survival scale while logse is TRUE.

### R102 PMCMRplus: manyOneUTest (sign of the statistic), pageTest (continuity correction)
manyOneUTest: groups larger than the control get a negative z, so "greater" gives p 0.999; pageTest: the correction goes the same way for both directions (z 1.423 for L = 65 and -1.739 for its mirror image L = 55).

### R103 PMCMRplus: dunnettTest (two-sided p)
p is twice the one-sided probability, not that of the largest |T|: 0.8387 for 0.7772 (multcomp).

### R104 PMCMRplus: shirleyWilliamsTest (two-sided permutation test)
only the upward statistic is used: p 0.0705 for x and 0.7628 for -x.

### R105 pROC: roc.test (method = "venkatraman") with ties
tied values are ranked in the order of the rows, so the test depends on that order; size at 5 % up to 35.5 % (paired) and 24.5 % (unpaired).

### R106 TOSTER: smd intervals of Glass's delta (nct, goulet)
the interval can miss the estimate: 0.99925 with [0.3724, 0.5212]; coverage 74 % for 90 %.

### R107 mvtnorm: pmvt, pmvnorm (a singular correlation matrix rounded to 3 or 6 digits)
gives 0 where the probability is 0.94378.

### R108 qcc: qcc (type "np", newdata of another size)
the calibration centre 6 is used for groups whose centre is 12: false violating runs.

### R109 qcc: process.capability (Cpm interval)
the degrees of freedom lack a square: a 95 % interval covers 100 % at a distance of 2 sd from the target.

### R110 tseries: terasvirta.test, white.test (type "F")
the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df.

### R111 ca: mjca (lambda = "indicator" with supcol)
the coordinates of supplementary categories are multiplied by the singular value once too often: a supplementary twin of an active category is elsewhere.

### R112 e1071: predict.naiveBayes (densities that underflow)
an underflowing density is replaced by 0.001, more than the density in nearer classes: the class farther away is predicted.

### R113 Ckmeans.1d.dp: Ckmeans.1d.dp (weights of 0 and the choice of k)
values of weight 0 count in the choice: 5 clusters where the data without them give 1.

### R114 classInt: classIntervals (style "fixed")
fixedBreaks are thrown away when the default number of classes reaches the number of distinct values.

### R115 ordinal: clm (scale covariate far from 0)
stops at log-likelihood -320.875 where the maximum is -318.613 (z + 2000).

### R116 ordinal: clm (nominal covariate) and clmm (random slope), origin of a covariate
the thresholds are judged at the value 0 only ("fit is invalid" for z - 50); clmm fails to converge at t + 200.

### R117 lme4: isSingular (units of a random slope)
theta is compared with 1e-4 in the units of the data: TRUE for x in a unit 1e5 times larger, FALSE for the same fit.

### R118 lme4: glmer (rows of weight 0)
sigma, BIC and nobs count them: sigma 0.30926, without the rows 0.34757.

### R119 lmerTest: anova, contest (joint F of coefficients in very different units)
a degree of freedom is lost: NumDF 1 for units of 1 and 50000, 2 (F 54.497) when rescaled.

### R120 geepack: anova.geeglm (std.err "jack", "j1s", "fij")
anova(fit) uses the san.se covariance, anova(a, b) the fit's own: two answers for one test.

### R121 MASS: rlm (wt.method = "inv", weights of 0)
residuals of rows of weight 0 enter the scale as 0: s 0.2116 for 0.4116.

### R122 metafor: rma (ML, REML with two maxima)
the maximum next to the start is returned: tau2 0 with log-likelihood -4.459 where 0.0593 has -1.131.

### R123 metafor: rma (intercept = FALSE, equal estimates); predict (dropped moderators)
QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model's columns.

### R124 interactions: sim_slopes (weighted fit)
the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale.

### R125 mcr: mcreg (Passing-Bablok, decimals)
slopes are compared exactly, so the slope and its interval change with the unit.

### R126 readxl: read_excel (escapes in formula text, quotes in a sheet name of range)
"a_x000D_b" is left in the text of a formula; the range "'John''s'!A1:A3" is an error.

### R127 pwr: pwr.r.test (one-sided, sig.level above 0.5)
power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level.

## 完了条件

全件の答えがコメントにそろい、macmini.local の側で読み終えたら、こちらで close します。
