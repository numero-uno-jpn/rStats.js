# クリーンルーム前のコードの台帳

`node scripts/precleanroom-audit.mjs` の生成物 (HEAD 94c27d4b)。手で直さない。経緯と結論は `experiments/precleanroom-log.md`。

期間: 2026-10-24〜11-09 (JST)。R のソースを読んでよいとした期間で、11-09 からは誰もソースを読まない。

## 要約

- src の行: 163140、期間内の行で今も残るもの: 59470 (221 ファイル)
- ⑤ ソースを読んだクラウドのセッション (session_01SEuAxZnCvKsqSE7TDvmstX) が残す行: 9130 (78 ファイル)、うち移植のファイル (integrate/quadpack.ts・special/incbet.ts・special/besselJY.ts・special/besselIK.ts・special/psigamma.ts・special/igam.ts・special/erf.ts・special/beta.ts) の外: 6901
- ① 仕様書から (⑤ の行を含まないファイル): 62 ファイル、期間内の行 28967
- ② 移植 (⑤ の行を含まないファイル): 4 ファイル、期間内の行 1409
- ③ 論文・定義 (⑤ の行を含まないファイル): 60 ファイル、期間内の行 7675
- ④ 記載なし (⑤ の行を含まないファイル): 17 ファイル、期間内の行 1275

## 期間の前の行

期間の前 (10-24 より前) の行は対象外。rStats.js の最初のコミット (0.5.0、d210cafa) の src は、予備作業の repo
numero-uno-jpn/rStats.js-dev (2026-10-20〜21、v0.1〜v0.5) のコードそのもの (コメントを除いて esbuild で比べ、76 ファイル中
72 が同一、残る 4 つは JSDoc の英訳だけ。2026-12-08 に確認)。予備作業は計画書 §2 で「R のソースコードをコピー・移植しない、
R はオラクルとしてだけ使う」と決め、コメントにも「R の実装は読んでいない」「TOMS 708 と R のコードは使わない」とある。
10-22〜23 (JST) の手元のコミットも同じ決まりの下にある (決まりを変えたのは 10-24 の e972bbee)。

## ⑤ のセッションが残す行

| ファイル | 行 | 扱い | コミットごと |
|---|---|---|---|
| `src/integrate/quadpack.ts` | 544 | 移植 (突き合わせ) | c5f026c9:544 |
| `src/special/incbet.ts` | 534 | 移植 (突き合わせ) | 5ca088ed:60 e1f824df:452 ef9a1684:15 f2ee8109:7 |
| `src/special/besselJY.ts` | 477 | 移植 (突き合わせ) | 2b957cbd:475 fef10e17:2 |
| `src/special/besselIK.ts` | 293 | 移植 (突き合わせ) | 2b957cbd:289 fef10e17:4 |
| `src/special/psigamma.ts` | 288 | 移植 (突き合わせ) | 4c463a48:284 8a94e48b:3 fef10e17:1 |
| `src/distributions/summary.ts` | 270 | 書き直し | 618606ca:270 |
| `src/linalg/ops.ts` | 254 | 書き直し | c900cf80:254 |
| `src/htest/rankTests.ts` | 216 | 書き直し | 5a922cc2:206 3a984a72:10 |
| `src/descriptive/basic.ts` | 208 | 書き直し | f77fb8d2:208 |
| `src/special/incbetTemme.ts` | 208 | 書き直し | f2ee8109:207 ef9a1684:1 |
| `src/numerics/interp.ts` | 206 | 書き直し | 880dea5b:206 |
| `src/htest/core/kolmogorov.ts` | 205 | 書き直し | 260cae70:203 e7a88185:2 |
| `src/htest/ansariTest.ts` | 200 | 書き直し | 2fa2fd37:143 d9179144:48 5c16d4dc:3 3a984a72:6 |
| `src/special/incbetLargeA.ts` | 194 | 書き直し | ef9a1684:194 |
| `src/htest/core/ansari.ts` | 172 | 書き直し | 661be50b:114 2fa2fd37:58 |
| `src/htest/mantelhaenTest.ts` | 171 | 書き直し | a185edf1:167 3a984a72:4 |
| `src/numerics/integrate.ts` | 170 | 書き直し | 880dea5b:170 |
| `src/htest/pairwise.ts` | 164 | 書き直し | d5ba52f1:164 |
| `src/special/choose.ts` | 151 | 書き直し | 6140b1ec:149 fef10e17:2 |
| `src/descriptive/moments.ts` | 149 | 書き直し | f77fb8d2:149 |
| `src/htest/chisqTest.ts` | 149 | 書き直し | f18175c9:148 5c16d4dc:1 |
| `src/numerics/deriv.ts` | 149 | 書き直し | 880dea5b:149 |
| `src/random/rng.ts` | 147 | 書き直し | e1a605a4:147 |
| `src/random/r2dtable.ts` | 146 | 書き直し | f18175c9:146 |
| `src/special/loader.ts` | 146 | 書き直し | e1f824df:146 |
| `src/htest/core/shapiro.ts` | 140 | 書き直し | 1d2d786b:101 3a984a72:39 |
| `src/descriptive/table.ts` | 136 | 書き直し | f77fb8d2:136 |
| `src/models/lm.ts` | 130 | 書き直し | 3911aed7:130 |
| `src/htest/aov.ts` | 128 | 書き直し | 6d21486a:128 |
| `src/descriptive/cov.ts` | 127 | 書き直し | f77fb8d2:127 |
| `src/htest/varTest.ts` | 118 | 書き直し | b595c5b8:114 3a984a72:4 |
| `src/descriptive/hist.ts` | 116 | 書き直し | f77fb8d2:116 |
| `src/htest/ksTest.ts` | 115 | 書き直し | d8a33821:96 3a984a72:19 |
| `src/htest/poissonTest.ts` | 109 | 書き直し | b595c5b8:108 3a984a72:1 |
| `src/htest/binomTest.ts` | 102 | 書き直し | b595c5b8:101 3a984a72:1 |
| `src/htest/onewayTest.ts` | 102 | 書き直し | 5a922cc2:93 3a984a72:9 |
| `src/linalg/lu.ts` | 97 | 書き直し | c900cf80:97 |
| `src/optim/localmin.ts` | 94 | 書き直し | 76c2c244:94 |
| `src/special/extra.ts` | 94 | 書き直し | 0de14094:94 |
| `src/descriptive/quantile.ts` | 92 | 書き直し | f77fb8d2:92 |
| `src/htest/mcnemarTest.ts` | 86 | 書き直し | b595c5b8:84 3a984a72:2 |
| `src/htest/propTest.ts` | 86 | 書き直し | a2f5b1f4:84 3a984a72:2 |
| `src/descriptive/rank.ts` | 81 | 書き直し | f77fb8d2:81 |
| `src/special/log1p.ts` | 79 | 書き直し | 5c16d4dc:79 |
| `src/htest/core/smirnov.ts` | 78 | 書き直し | 260cae70:78 |
| `src/random/streams.ts` | 78 | 書き直し | e1a605a4:78 |
| `src/distributions/kumaraswamy.ts` | 73 | 書き直し | 618606ca:73 |
| `src/distributions/invgamma.ts` | 72 | 書き直し | 618606ca:72 |
| `src/random/lecuyer.ts` | 71 | 書き直し | e1a605a4:71 |
| `src/distributions/laplace.ts` | 66 | 書き直し | 618606ca:66 |
| `src/distributions/triangular.ts` | 62 | 書き直し | 618606ca:62 |
| `src/distributions/pareto.ts` | 58 | 書き直し | 618606ca:58 |
| `src/htest/core/mantelhaen.ts` | 58 | 書き直し | 6ccb2f92:58 |
| `src/distributions/multinomial.ts` | 57 | 書き直し | 50c15b8a:56 fef10e17:1 |
| `src/numerics/ode.ts` | 55 | 書き直し | 880dea5b:55 |
| `src/distributions/arcsine.ts` | 54 | 書き直し | 618606ca:54 |
| `src/special/igam.ts` | 53 | 移植 (突き合わせ) | eb19ab86:52 ef9a1684:1 |
| `src/random/extra.ts` | 52 | 書き直し | 618606ca:52 |
| `src/entries/distributions.ts` | 50 | 書き直し | fb10db36:36 618606ca:9 e1a605a4:4 f18175c9:1 |
| `src/htest/fisherTest.ts` | 49 | 書き直し | f18175c9:49 |
| `src/htest/groups.ts` | 36 | 書き直し | 5a922cc2:36 |
| `src/special/erf.ts` | 32 | 移植 (突き合わせ) | c6cd3a82:32 |
| `src/entries/tests.ts` | 31 | 書き直し | fb10db36:6 f18175c9:7 f77fb8d2:1 6d21486a:16 3911aed7:1 |
| `src/distributions/nbeta.ts` | 26 | 書き直し | e1a3eb43:26 |
| `src/special/besselSeries.ts` | 23 | 書き直し | 2b957cbd:23 |
| `src/distributions/nchisq.ts` | 20 | 書き直し | e1a3eb43:20 |
| `src/distributions/beta.ts` | 19 | 書き直し | e1f824df:19 |
| `src/random/sample.ts` | 19 | 書き直し | e1a605a4:19 |
| `src/htest/core/simulate.ts` | 16 | 書き直し | f18175c9:16 |
| `src/entries/linalg.ts` | 15 | 書き直し | fb10db36:11 c900cf80:4 |
| `src/entries/descriptive.ts` | 13 | 書き直し | f77fb8d2:12 fb10db36:1 |
| `src/entries/special.ts` | 12 | 書き直し | fb10db36:10 0de14094:1 5c16d4dc:1 |
| `src/entries/numerics.ts` | 10 | 書き直し | fb10db36:3 880dea5b:7 |
| `src/index.ts` | 9 | 書き直し | fb10db36:9 |
| `src/special/beta.ts` | 8 | 移植 (突き合わせ) | 6140b1ec:8 |
| `src/htest/types.ts` | 7 | 書き直し | 3a984a72:7 |
| `src/internal/seq.ts` | 3 | 書き直し | f77fb8d2:3 |
| `src/htest/cor.ts` | 2 | 書き直し | f77fb8d2:2 |

## 期間内の仕様書

| 仕様書 | 追加 | 行 | コードの囲み (言語) | コードらしい囲み | 実装 (仕様が先) |
|---|---|---|---|---|---|
| `oracle/agreement-behaviour.md` | 2026-10-26 76a91943 | 83 | 0 () | 0 | `htest/agreement.ts` |
| `oracle/anova-behaviour.md` | 2026-10-25 23dda2b4 | 450 | 1 (ts) | 0 | `models/anovaSequential.ts`, `models/aovEz.ts`, `models/aovStrata.ts`, `models/carAnova.ts`, `models/formula.ts`, `models/mauchly.ts`, `models/modelFrame.ts`, `models/modelMatrix.ts` |
| `oracle/competing-behaviour.md` | 2026-11-09 b1241960 | 395 | 0 () | 0 | `models/competingRisks.ts` |
| `oracle/contingency-behaviour.md` | 2026-11-06 256a64b3 | 627 | 0 () | 0 | `htest/boschlooTest.ts`, `htest/fisherTest.ts` (実装が先), `htest/tableTests.ts` |
| `oracle/coxph-behaviour.md` | 2026-10-26 734a386f | 112 | 0 () | 0 | `models/coxph.ts` |
| `oracle/coxph2-behaviour.md` | 2026-11-09 b1241960 | 447 | 0 () | 0 | `models/coxphResiduals.ts`, `models/survival.ts` (実装が先) |
| `oracle/dataframes-behaviour.md` | 2026-10-26 8bc61f80 | 62 | 0 () | 0 | `descriptive/dataFrames.ts` |
| `oracle/effectsize-behaviour.md` | 2026-10-25 380eeb82 | 224 | 0 () | 0 | `htest/effectSize.ts`, `htest/power.ts`, `htest/pwr.ts` |
| `oracle/factanal-behaviour.md` | 2026-10-26 609a0eec | 46 | 0 () | 0 | `descriptive/factanal.ts` |
| `oracle/formulatests-behaviour.md` | 2026-10-26 36c366e1 | 66 | 0 () | 0 | `descriptive/missing.ts`, `htest/testFormula.ts` |
| `oracle/glm-behaviour.md` | 2026-10-25 6c3aff40 | 130 | 0 () | 0 | `models/glm.ts`, `models/glmAnova.ts`, `models/glmConfint.ts`, `models/glmFamily.ts` |
| `oracle/glmer-behaviour.md` | 2026-11-05 802a077a | 1302 | 6 (ts, plain) | 0 | `models/formula.ts` (実装が先), `models/glmer.ts`, `models/glmerAnova.ts`, `models/glmerDeviance.ts`, `models/glmerFamily.ts`, `models/glmerGradient.ts`, `models/glmerStructure.ts`, `models/glmerSummary.ts`, `models/mixedPredict.ts`, `models/mixedStructure.ts` (実装が先) |
| `oracle/grouping-behaviour.md` | 2026-10-26 7e65c9ab | 50 | 0 () | 0 | `data/grouping.ts` |
| `oracle/lmer-behaviour.md` | 2026-10-26 aae86311 | 398 | 1 (ts) | 0 | `models/formula.ts` (実装が先), `models/lmer.ts`, `models/mixedDeviance.ts`, `models/mixedStructure.ts` |
| `oracle/lmertest-behaviour.md` | 2026-10-26 a2ae5233 | 201 | 0 () | 0 | `internal/fround.ts`, `models/lmerAnova.ts`, `models/lmerHypotheses.ts`, `models/lmerTest.ts`, `models/mixedDerivatives.ts` |
| `oracle/matfn-behaviour.md` | 2026-10-26 d22d2f87 | 82 | 0 () | 0 | `linalg/expm.ts`, `linalg/schur.ts` |
| `oracle/mcomp-behaviour.md` | 2026-10-26 b027f714 | 113 | 0 () | 0 | `htest/multipleComparisons.ts` |
| `oracle/methodcomparison-behaviour.md` | 2026-11-08 9f6cfa0d | 879 | 0 () | 0 | `htest/blandAltman.ts`, `htest/iccPsych.ts`, `htest/mcreg.ts`, `htest/tTOST.ts`, `htest/tostExtra.ts` |
| `oracle/omega-behaviour.md` | 2026-10-26 3d269e89 | 99 | 0 () | 0 | `descriptive/omega.ts` |
| `oracle/optim-behaviour.md` | 2026-10-26 c27a6bc9 | 126 | 0 () | 0 | `optim/optim.ts` |
| `oracle/pivot-behaviour.md` | 2026-10-26 40bf6095 | 88 | 0 () | 0 | `descriptive/pivot.ts` |
| `oracle/polycor-behaviour.md` | 2026-10-26 9ab7e0dc | 88 | 0 () | 0 | `distributions/bvnorm.ts`, `htest/polycor.ts` |
| `oracle/report-0.11.1-behaviour.md` | 2026-10-26 25819bfd | 281 | 0 () | 0 | `internal/levels.ts` |
| `oracle/report-0.14.0-behaviour.md` | 2026-10-27 91a0e2c5 | 235 | 0 () | 0 |  |
| `oracle/rm-tests-behaviour.md` | 2026-10-26 81041c12 | 126 | 0 () | 0 | `htest/effectSize.ts` (実装が先), `htest/leveneTest.ts`, `htest/normalityTests.ts`, `htest/rankTests.ts` (実装が先), `htest/trendTests.ts` |
| `oracle/robust-behaviour.md` | 2026-11-08 2831b0a7 | 492 | 0 () | 0 | `models/coeftest.ts`, `models/coxph.ts` (実装が先), `models/sandwich.ts` |
| `oracle/roc-behaviour.md` | 2026-11-08 9f6cfa0d | 648 | 0 () | 0 | `htest/ciCoords.ts`, `htest/diagnosticTests.ts`, `htest/multiclassRoc.ts`, `htest/roc.ts`, `htest/rocTest.ts`, `htest/rocVenkatraman.ts`, `htest/smoothRoc.ts` |
| `oracle/survfit2-behaviour.md` | 2026-11-09 b1241960 | 410 | 0 () | 0 | `models/rmst2.ts` |
| `oracle/survival-behaviour.md` | 2026-10-26 5e6e8a9a | 59 | 0 () | 0 | `models/survival.ts` |
| `oracle/survreg-behaviour.md` | 2026-11-09 b1241960 | 418 | 3 (plain) | 0 | `models/survreg.ts` |
| `oracle/wilcox46-behaviour.md` | 2026-11-06 f0e35352 | 429 | 0 () | 0 | `htest/wilcoxTest.ts` (実装が先) |

## 期間内の行を含むファイル (⑤ を除く)

| ファイル | 作成 | 期間内の行 / 全体 | 種類 | 冒頭の出典 (抜粋) |
|---|---|---|---|---|
| `src/models/glm.ts` | 2026-10-25 | 1218 / 1500 | ① 仕様書から | Generalized linear models with a matrix interface: R's glm (the fit of glm.fit), summary.glm, the four kinds of residuals, hatvalues, rstandard, cooks.distance  |
| `src/optim/lbfgsb.ts` | 2026-10-26 | 1137 / 1145 | ② 移植 | L-BFGS-B: limited-memory quasi-Newton minimisation with bounds on the variables (the method "L-BFGS-B" of optim). Ported from the Fortran code of C. Zhu, R. H.  |
| `src/models/mixedDeviance.ts` | 2026-10-26 | 1124 / 1124 | ① 仕様書から | The profiled deviance of a linear mixed model (lme4's lmer) at a given θ: the penalised least-squares solution (β̂, û), the random effects b = Λ_θ û, the residu |
| `src/models/sandwich.ts` | 2026-11-09 | 1069 / 1092 | ① 仕様書から | Heteroskedasticity-consistent and clustered covariance matrices of the coefficients of lm and glm fits: the sandwich package's vcovHC and vcovCL. Written for rS |
| `src/htest/pwr.ts` | 2026-10-25 | 1014 / 1047 | ① 仕様書から | Power calculations of the pwr package (Cohen's effect sizes): pwr.t.test, pwr.t2n.test, pwr.2p.test, pwr.2p2n.test, pwr.p.test, pwr.norm.test, pwr.r.test, pwr.c |
| `src/models/coxph.ts` | 2026-10-26 | 959 / 1674 | ① 仕様書から | Cox proportional hazards regression for right-censored and counting-process data with a matrix interface: R's coxph from the survival package (the fit, with Efr |
| `src/htest/mcreg.ts` | 2026-11-09 | 870 / 1415 | ① 仕様書から | Method comparison regression, as mcr's mcreg: Deming regression, weighted Deming regression (constant coefficient of variation) and Passing-Bablok regression, w |
| `src/htest/roc.ts` | 2026-11-09 | 862 / 933 | ① 仕様書から | ROC curves of a numeric predictor of a binary outcome (pROC's roc, auc with the partial AUC, and coords). Written for rStats.js from oracle/roc-behaviour.md (no |
| `src/models/glmer.ts` | 2026-11-05 | 817 / 878 | ① 仕様書から | Generalized linear mixed models fitted by the Laplace approximation, by adaptive Gauss-Hermite quadrature or with the fixed effects from the penalised IRLS (lme |
| `src/htest/wilcoxTest.ts` | 2026-10-21 | 799 / 1067 | ① 仕様書から | Wilcoxon tests (R's wilcox.test, R 4.6): the one-sample / paired signed rank test and the two-sample rank sum test (Mann-Whitney). The statistics and normal app |
| `src/distributions/nt.ts` | 2026-10-21 | 784 / 1219 | ③ 論文・定義 | Density, distribution function and quantile of the noncentral t distribution (ncp = δ). T = (Z + δ) / S with Z ~ N(0, 1), S = sqrt(V / ν), V ~ χ²_ν (Z and V ind |
| `src/optim/optim.ts` | 2026-10-26 | 770 / 801 | ① 仕様書から | General-purpose optimisation, R's optim() and optimHess(): Nelder-Mead, BFGS (variable metric) and CG (conjugate gradients) are J. C. Nash's Algorithms 19, 21 a |
| `src/htest/tableTests.ts` | 2026-11-07 | 748 / 752 | ① 仕様書から | Tests and measures of r x c tables: the G-test (DescTools' GTest), the Stuart-Maxwell test (DescTools' StuartMaxwellTest), Goodman and Kruskal's gamma (DescTool |
| `src/htest/tTOST.ts` | 2026-11-09 | 680 / 695 | ① 仕様書から | Equivalence and minimal-effect t tests with standardised effect sizes (TOSTER's t_TOST and tsum_TOST), from data or from summary statistics. Written for rStats. |
| `src/models/glmFamily.ts` | 2026-10-25 | 674 / 689 | ① 仕様書から | Families and links of R's glm: variance functions, links with their inverses and derivatives (with R's clamps), deviance contributions, the AIC, the checks of t |
| `src/htest/polycor.ts` | 2026-10-26 | 661 / 663 | ① 仕様書から | Polychoric and polyserial correlations (polycor's polychor and polyserial): the two-step estimates (the defaults ML = FALSE, std.err = FALSE), the maximum-likel |
| `src/htest/multipleComparisons.ts` | 2026-10-26 | 639 / 723 | ① 仕様書から | Multiple comparisons after a one-way layout: PMCMRplus's dscfAllPairsTest, kwAllPairsDunnTest, kwManyOneDunnTest, dunnettTest, gamesHowellTest, tukeyTest and ma |
| `src/models/glmerDeviance.ts` | 2026-11-05 | 637 / 701 | ① 仕様書から | The Laplace deviance of a generalised linear mixed model (lme4's glmer) at given parameters: the conditional mode of the spherical random effects by penalised i |
| `src/models/mixedPredict.ts` | 2026-11-05 | 609 / 712 | ① 仕様書から | Predictions of mixed models fitted by lmer and glmer (lme4's predict.merMod): at the fit's rows or at new data, with all, some or none of the random-effects ter |
| `src/htest/effectSize.ts` | 2026-10-25 | 598 / 614 | ① 仕様書から | Effect sizes as the effectsize package computes them: the standardized differences Cohen's d and Hedges' g with their confidence intervals, and eta, omega and e |
| `src/models/lmer.ts` | 2026-10-26 | 585 / 693 | ① 仕様書から | Linear mixed models fitted by REML or maximum likelihood (lme4's lmer): the estimate of θ that minimises the profiled REML criterion or ML deviance, and the fit |
| `src/models/lmerTest.ts` | 2026-10-27 | 581 / 582 | ① 仕様書から | lmerTest's tests for the fixed effects of a linear mixed model fitted by lmer (src/models/lmer.ts): t- and F-tests of contrasts with Satterthwaite's approximati |
| `src/descriptive/pivot.ts` | 2026-10-26 | 573 / 573 | ① 仕様書から | Wide and long formats: tidyr's pivot_longer and pivot_wider. Written for rStats.js (no ported code) from oracle/pivot-behaviour.md. A data frame is the library' |
| `src/htest/rocTest.ts` | 2026-11-09 | 540 / 678 | ① 仕様書から | Confidence intervals of the AUC and tests comparing two ROC curves (pROC's ci.auc and roc.test, DeLong's and bootstrap methods). Written for rStats.js from orac |
| `src/models/aovEz.ts` | 2026-10-25 | 512 / 512 | ① 仕様書から | Repeated-measures and mixed analysis of variance as afex's aov_ez computes it (its anova_table), with car's univariate tests, sphericity corrections and Mauchly |
| `src/htest/agreement.ts` | 2026-10-26 | 504 / 504 | ① 仕様書から | Agreement and reliability: Cohen's kappa for two raters (irr's kappa2, unweighted or weighted), Fleiss' kappa for several raters (irr's kappam.fleiss, with Cong |
| `src/internal/summary.ts` | 2026-10-21 | 502 / 1381 | ③ 論文・定義 | Summary statistics used by the tests (mean, variance, covariance, ranks). R's mean and var accumulate sums in extended precision. Here sums are taken in double- |
| `src/descriptive/dataFrames.ts` | 2026-10-26 | 501 / 501 | ① 仕様書から | Data frame operations: R's merge (merge.data.frame), subset (subset.data.frame), and rbind and cbind of data frames; and fromRows / toRows, the conversion to an |
| `src/models/formula.ts` | 2026-10-25 | 497 / 685 | ① 仕様書から | Model formulas: parsing `response ~ right-hand side` and expanding the right-hand side into terms, as R's terms(). Written for rStats.js (no ported code) from o |
| `src/htest/twoByTwo.ts` | 2026-11-07 | 494 / 494 | ③ 論文・定義 | Two independent binomial proportions and the 2 x 2 table: confidence intervals for the difference (DescTools' BinomDiffCI), the ratio (DescTools' BinomRatioCI)  |
| `src/models/mixedStructure.ts` | 2026-10-26 | 491 / 495 | ① 仕様書から | The structure of a linear mixed model (lme4's lmer): the formula with its random-effects terms `(lhs \| group)` and `(lhs \|\| group)`, the model frame, the fixed- |
| `src/htest/power.ts` | 2026-10-25 | 488 / 497 | ① 仕様書から | Power calculations of R's stats package: power.t.test, power.prop.test and power.anova.test. Written for rStats.js from oracle/effectsize-behaviour.md (no porte |
| `src/models/mixedMinimiser.ts` | 2026-11-05 | 479 / 538 | ④ 記載なし | The minimiser of the mixed models (lmer's criterion over θ, glmer's Laplace deviance over θ or (θ, β)): a trust-region Newton method with lmer's treatment of th |
| `src/htest/core/twoProportions.ts` | 2026-11-07 | 461 / 461 | ③ 論文・定義 | Score statistics of two independent binomial proportions x1/n1 and x2/n2 under a restriction (a given difference, ratio or odds ratio), and the roots that make  |
| `src/descriptive/omega.ts` | 2026-10-26 | 439 / 444 | ① 仕様書から | McDonald's omega, psych's omega() with its defaults (minres factoring, varimax then oblimin, a Schmid-Leiman transformation, items with a negative general loadi |
| `src/linalg/expm.ts` | 2026-10-26 | 427 / 427 | ① 仕様書から | Matrix exponential (the expm package's expm, methods "Higham08.b", "Higham08", "Pade", "Taylor", "PadeO" and "TaylorO"). Written for rStats.js. Sources: the spe |
| `src/data/grouping.ts` | 2026-10-26 | 419 / 419 | ① 仕様書から | Grouped summaries: R's tapply, split and aggregate. Written for rStats.js (no ported code) from oracle/grouping-behaviour.md. Group labels are turned into facto |
| `src/htest/boschlooTest.ts` | 2026-11-07 | 401 / 401 | ① 仕様書から | Boschloo's exact unconditional test of two independent binomial proportions (2 x 2 table, rows fixed). Written for rStats.js from Boschloo (1970, Statistica Nee |
| `src/models/lmerAnova.ts` | 2026-10-27 | 398 / 398 | ① 仕様書から | ANOVA tables of linear mixed models fitted by lmer (src/models/lmer.ts): lmerTest's Type I, II and III tables of one fit (each term's hypothesis tested jointly  |
| `src/htest/iccPsych.ts` | 2026-11-09 | 397 / 613 | ① 仕様書から | The six intraclass correlations of Shrout and Fleiss (psych's ICC): one-way and two-way, single and average raters, with their F tests and confidence intervals, |
| `src/models/lmerHypotheses.ts` | 2026-10-27 | 388 / 392 | ① 仕様書から | The hypothesis matrices of the Type I, II and III ANOVA tables of an lmer fit (lmerTest's anova): one matrix per term of the fixed-effects formula, its rows con |
| `src/models/anovaSequential.ts` | 2026-10-25 | 363 / 378 | ① 仕様書から | Analysis of variance tables of linear models fitted from a formula: R's anova(fit) (sequential sums of squares), anova(fit1, fit2, ...) (comparison of models) a |
| `src/models/mixedDerivatives.ts` | 2026-10-27 | 357 / 357 | ① 仕様書から | The derivatives that lmerTest's Satterthwaite approximation needs (oracle/lmertest-behaviour.md, section 1): the Hessian H of the deviance d(θ, σ) in the varian |
| `src/htest/trendTests.ts` | 2026-10-26 | 350 / 350 | ① 仕様書から | Tests for a trend: the chi-squared test for trend in proportions (R's prop.trend.test) and the Jonckheere-Terpstra test for ordered alternatives (DescTools' Jon |
| `src/models/coeftest.ts` | 2026-11-09 | 333 / 336 | ① 仕様書から | Tests and confidence intervals of the coefficients of lm and glm fits with a given covariance matrix (such as one of vcovHC or vcovCL): the lmtest package's coe |
| `src/models/glmerGradient.ts` | 2026-11-05 | 333 / 333 | ① 仕様書から | The analytic gradient of glmer's deviances at the exact conditional mode: the Laplace deviance d₁(θ, β) (nAGQ = 1) and d₀(θ) (nAGQ = 0, β from the joint mode),  |
| `src/models/modelMatrix.ts` | 2026-10-25 | 333 / 442 | ① 仕様書から | Model matrices from formulas: R's model.matrix(formula, data) with the attributes of terms(). Written for rStats.js (no ported code) from oracle/anova-behaviour |
| `src/htest/binomCI.ts` | 2026-11-07 | 318 / 318 | ③ 論文・定義 | Confidence intervals for one binomial proportion (DescTools' BinomCI), for one case per call. Written for rStats.js from the published intervals and DescTools'  |
| `src/htest/equivalence.ts` | 2026-11-07 | 306 / 306 | ③ 論文・定義 | Tests of equivalence: the two one-sided t tests (TOST) of the package equivalence's tost, and a test of equivalence of two proportions on counts with the score  |
| `src/descriptive/factanal.ts` | 2026-10-26 | 303 / 324 | ① 仕様書から | Maximum-likelihood factor analysis, R's factanal(), with the varimax and promax rotations. Written for rStats.js from the specification oracle/factanal-behaviou |
| `src/models/survival.ts` | 2026-10-26 | 300 / 765 | ① 仕様書から | Survival analysis: the G-rho family of tests (R's survdiff from the survival package: the log-rank test for rho = 0, Peto & Peto for rho = 1) and the Kaplan-Mei |
| `src/models/glmerFamily.ts` | 2026-11-05 | 286 / 286 | ① 仕様書から | The families and links of generalised linear mixed models as lme4's glmer computes them: its own inverse links, their derivatives and the variance functions, wh |
| `src/models/glmAnova.ts` | 2026-10-25 | 261 / 309 | ① 仕様書から | Analysis of deviance for generalized linear models: R's anova for one glm fit (terms added in order) and for a comparison of several fits, with the chi-squared  |
| `src/htest/normalityTests.ts` | 2026-10-26 | 256 / 256 | ① 仕様書から | Tests of normality as the nortest package computes them: Anderson-Darling (ad.test), Cramer-von Mises (cvm.test), Lilliefors' Kolmogorov-Smirnov (lillie.test),  |
| `src/linalg/schur.ts` | 2026-10-26 | 239 / 239 | ② 移植 | Real Schur decomposition (Matrix's Schur, which calls LAPACK's dgees without sorting). Written for rStats.js. Sources: the specification oracle/matfn-behaviour. |
| `src/models/glmConfint.ts` | 2026-10-25 | 233 / 303 | ① 仕様書から | Profile likelihood confidence intervals for the coefficients of a glm (R's confint for a glm fit, MASS's method before R 4.4), with the exact limits instead of  |
| `src/models/aovStrata.ts` | 2026-10-25 | 231 / 255 | ① 仕様書から | Analysis of variance with an Error() term (several error strata): R's aov(y ~ treatment + Error(e), data) and the tables of summary() for it. Written for rStats |
| `src/linalg/qr.ts` | 2026-10-21 | 222 / 827 | ③ 論文・定義 | QR decomposition (R's qr) and the functions that use it (R's qr.Q, qr.R, qr.X, qr.coef, qr.qy, qr.qty, qr.resid, qr.fitted, qr.solve). The default (lapack: fals |
| `src/htest/blandAltman.ts` | 2026-11-09 | 221 / 221 | ① 仕様書から | Bland-Altman analysis of the agreement of two methods of measurement: the mean difference, the limits of agreement d̄ ± two·s and their confidence intervals, as |
| `src/models/glmerAnova.ts` | 2026-11-05 | 217 / 217 | ① 仕様書から | ANOVA of generalized linear mixed models fitted by glmer (src/models/glmer.ts): lme4's table of the fixed-effects terms of one fit (sequential Wald sums of squa |
| `src/distributions/wilcox.ts` | 2026-10-21 | 200 / 451 | ③ 論文・定義 | Distribution of the Wilcoxon rank sum statistic (Mann-Whitney U): dwilcox / pwilcox / qwilcox. W = #{(i, j): y_j < x_i} (0..mn). Under the null hypothesis, P[W  |
| `src/models/mauchly.ts` | 2026-10-25 | 187 / 187 | ① 仕様書から | Mauchly's test of sphericity: R's mauchly.test(lm(y ~ 1 or y ~ group), X, M, idata), and the statistic and p-value shared with the repeated-measures analysis of |
| `src/distributions/f.ts` | 2026-10-21 | 186 / 375 | ③ 論文・定義 | F distribution df / pf / qf. Passing ncp gives the noncentral F (src/distributions/nbeta.ts). The density uses the relation to the binomial probability. With p  |
| `src/models/glmerStructure.ts` | 2026-11-05 | 185 / 191 | ① 仕様書から | The structure of a generalised linear mixed model (lme4's glmer): the structure of the mixed model (with glmer's checks, src/models/mixedStructure.ts), the fami |
| `src/linalg/solve.ts` | 2026-10-21 | 184 / 586 | ③ 論文・定義 | Linear systems and inverses (R's solve), determinants (R's det, determinant) and reciprocal condition number estimates (R's rcond). LU decomposition follows the |
| `src/distributions/gamma.ts` | 2026-10-21 | 183 / 374 | ③ 論文・定義 | Gamma distribution dgamma / pgamma / qgamma. The density uses the relation to the Poisson probability (Loader 2000). With y = x/scale, f(x) = dpois(shape - 1; y |
| `src/htest/diagnosticTests.ts` | 2026-11-09 | 180 / 205 | ① 仕様書から | Diagnostic accuracy of a binary test from its 2 x 2 table (epiR's epi.tests): sensitivity, specificity, predictive values, likelihood ratios, accuracy, the diag |
| `src/models/carAnova.ts` | 2026-10-25 | 178 / 178 | ① 仕様書から | Type II and type III tests of linear models fitted from a formula, as car's Anova(fit, type = 2 or 3). Written for rStats.js (no ported code) from oracle/anova- |
| `src/models/modelFrame.ts` | 2026-10-25 | 176 / 193 | ① 仕様書から | Model frames: the variables of a formula taken from a data frame, with the rows that have a missing value dropped and string and boolean columns turned into fac |
| `src/htest/testFormula.ts` | 2026-10-26 | 174 / 196 | ① 仕様書から | Formula forms of the hypothesis tests (R's formula methods of t.test, wilcox.test, kruskal.test, friedman.test, cor.test, ...): the data a formula selects from  |
| `src/linalg/balance.ts` | 2026-10-27 | 173 / 173 | ③ 論文・定義 | Balancing of a general real matrix: a port of LAPACK 3.12.0's SRC/dgebal.f and SRC/dgebak.f (modified BSD; see THIRD_PARTY_NOTICES.md). Used by expm (jobs "P" t |
| `src/models/glmerSummary.ts` | 2026-11-05 | 164 / 175 | ① 仕様書から | The summary of a generalized linear mixed model fitted by glmer (src/models/glmer.ts): lme4's summary() of a glmer fit, as numbers (the coefficient table with t |
| `src/htest/core/scoreDistribution.ts` | 2026-11-06 | 157 / 157 | ③ 論文・定義 | Exact permutation distributions of sums of scores, for the conditional (tied or Pratt) exact Wilcoxon tests of wilcoxTest. Written for rStats.js from the defini |
| `src/distributions/negbinomial.ts` | 2026-10-21 | 152 / 491 | ③ 論文・定義 | Negative binomial distribution dnbinom / pnbinom / qnbinom (size and prob, or size and mu). Probabilities use the relation to the binomial probability (Loader 2 |
| `src/internal/noncentral.ts` | 2026-10-21 | 146 / 164 | ③ 論文・定義 | Options for noncentral distributions (dchisq / pchisq / qchisq, dt / pt / qt, df / pf / qf, dbeta / pbeta / qbeta), and numerical helpers shared by their implem |
| `src/distributions/hypergeometric.ts` | 2026-10-21 | 138 / 386 | ③ 論文・定義 | Hypergeometric distribution dhyper / phyper / qhyper (same arguments as R: k balls drawn from m white and n black). Probabilities use Loader's (2000) decomposit |
| `src/distributions/bvnorm.ts` | 2026-10-26 | 137 / 137 | ① 仕様書から | Rectangle probabilities of the standard bivariate normal distribution (what mvtnorm's pmvnorm gives in two dimensions). Written for rStats.js from oracle/polyco |
| `src/internal/warnings.ts` | 2026-11-05 | 137 / 141 | ④ 記載なし | R's warnings: the collection of a call's warnings (each once, in order) and the handler that receives them when a public function returns (setWarningHandler). E |
| `src/internal/poissonMixture.ts` | 2026-10-21 | 135 / 528 | ③ 論文・定義 | Building block that sums a Poisson-weighted mixture Σ_j w_j F_j (w_j = μ^j e^-μ / j!) using positive terms only. Used by the distribution functions and densitie |
| `src/distributions/tukey.ts` | 2026-10-21 | 129 / 1090 | ③ 論文・定義 | Studentized range distribution ptukey / qtukey (used by Tukey's HSD). Q = R / s, where R is the range of nmeans samples from the standard normal (the maximum of |
| `src/distributions/t.ts` | 2026-10-21 | 126 / 353 | ③ 論文・定義 | t distribution dt / pt / qt. Passing ncp gives the noncentral t (src/distributions/nt.ts). The density is assembled from Loader's (2000) building blocks. With h |
| `src/linalg/dot.ts` | 2026-11-03 | 126 / 130 | ④ 記載なし | The fallback for an inner product whose plain sum is not finite, or is tiny with products that underflowed (#395), shared by matMul (ops.ts), crossprod and tcro |
| `src/distributions/cauchy.ts` | 2026-10-21 | 118 / 245 | ③ 論文・定義 | Cauchy distribution dcauchy / pcauchy / qcauchy. With z = (x - location) / scale, f(x) = 1 / (π scale (1 + z^2)) and P[X <= x] = 1/2 + atan(z)/π. For \|z\| > 1 th |
| `src/internal/ddexp.ts` | 2026-10-21 | 118 / 209 | ③ 論文・定義 | Double-double building blocks for location-scale distributions (logistic, Cauchy, Weibull, etc.). The relative error of exp(-t) equals the absolute error of t.  |
| `src/distributions/signrank.ts` | 2026-10-21 | 117 / 326 | ③ 論文・定義 | Distribution of the Wilcoxon signed rank statistic: dsignrank / psignrank / qsignrank. V = (sum of the ranks with positive sign). Under the null hypothesis each |
| `src/htest/tTest.ts` | 2026-10-21 | 114 / 268 | ③ 論文・定義 | t-test (R's t.test): one-sample, two-sample (Welch / equal variance) and paired. The statistic and degrees-of-freedom formulas are the same as scipy.stats ttest |
| `src/htest/brunnerMunzelTest.ts` | 2026-10-25 | 111 / 111 | ③ 論文・定義 | Brunner-Munzel test for the relative effect of two samples (lawstat's brunner.munzel.test). Written for rStats.js from the published test (E. Brunner and U. Mun |
| `src/distributions/weibull.ts` | 2026-10-21 | 106 / 235 | ③ 論文・定義 | Weibull distribution dweibull / pweibull / qweibull. With u = x / scale and t = u^shape, P[X > x] = exp(-t) and f(x) = (shape / scale) exp((shape - 1) log u - t |
| `src/special/incbetPrefactor.ts` | 2026-10-28 | 106 / 110 | ④ 記載なし | The factor x^a (1-x)^b / B(a, b) in front of the series, continued fractions and expansions of the incomplete beta function (incbet.ts, incbetLargeA.ts) where L |
| `src/models/ddLeastSquares.ts` | 2026-10-25 | 101 / 101 | ③ 論文・定義 | Least squares in double-double arithmetic for the fits from a formula and their analyses of variance. Written for rStats.js (no ported code): a textbook Househo |
| `src/linalg/eigen.ts` | 2026-10-21 | 100 / 801 | ③ 論文・定義 | Eigendecomposition (R's eigen). Symmetric matrices: tridiagonalise by Householder transformations, then diagonalise by the implicit QL method (same procedure as |
| `src/random/continuous.ts` | 2026-10-21 | 99 / 235 | ③ 論文・定義 | Continuous random variates generated by inversion and similar: runif, rnorm, rexp, rlnorm, rlogis, rcauchy, rweibull. Parameter handling (whether a uniform is c |
| `src/special/dd.ts` | 2026-10-21 | 98 / 781 | ③ 論文・定義 | Double-double arithmetic (about 106 bits of precision from the sum hi + lo of two doubles). When Loader's method computes a probability as exp(-E), the absolute |
| `src/htest/leveneTest.ts` | 2026-10-26 | 96 / 96 | ① 仕様書から | Levene's test of equal variances as car's leveneTest computes it: the one-way analysis of variance of the absolute deviations of the values from the centre (med |
| `src/linalg/kappa.ts` | 2026-10-21 | 96 / 303 | ③ 論文・定義 | Condition number (R's kappa) and generalised inverse (MASS's ginv). How kappa is computed follows R's documentation (?kappa) and observed output. - exact: true  |
| `src/linalg/basic.ts` | 2026-10-21 | 95 / 305 | ③ 論文・定義 | Matrix products (R's crossprod, tcrossprod) and triangular systems (R's backsolve, forwardsolve). Triangular solves follow the same procedure as the LAPACK 3.12 |
| `src/distributions/geometric.ts` | 2026-10-21 | 93 / 192 | ③ 論文・定義 | Geometric distribution dgeom / pgeom / qgeom. P[X = x] = p q^x, P[X > x] = q^(x+1) (q = 1 - p). q^n is computed with Loader's (2000) building blocks (dbinomRawD |
| `src/models/ddMatrix.ts` | 2026-10-25 | 93 / 93 | ③ 論文・定義 | Small dense matrices in double-double: products, traces, inverse and determinant (Gaussian elimination with partial pivoting), for the sums of squares and the s |
| `src/htest/dunnett.ts` | 2026-10-26 | 92 / 103 | ④ 記載なし | Probabilities of Dunnett's many-to-one statistics, computed exactly (to double precision) instead of by randomised multivariate integration. Written for rStats. |
| `src/internal/fround.ts` | 2026-10-27 | 92 / 92 | ① 仕様書から | R's round(x, digits) and zapsmall(x). Written for rStats.js (no ported code) from the description in oracle/lmertest-behaviour.md ("Rounding") and R's documenta |
| `src/internal/discrete.ts` | 2026-10-21 | 89 / 177 | ③ 論文・定義 | Quantile search for discrete distributions (integer support). The quantile is "the smallest integer y with P[X <= y] >= p" (upper tail: "the smallest y with P[X |
| `src/descriptive/missing.ts` | 2026-10-26 | 83 / 83 | ① 仕様書から | Missing values: R's complete.cases and na.omit for arrays and data frames. Written for rStats.js (no ported code) from oracle/formulatests-behaviour.md. A value |
| `src/distributions/lognormal.ts` | 2026-10-21 | 80 / 250 | ③ 論文・定義 | Log-normal distribution dlnorm / plnorm / qlnorm. log X ~ N(meanlog, sdlog^2). z = (log x - meanlog) / sdlog is formed in double-double, and z^2 in exp(-z^2/2)  |
| `src/random/gamma.ts` | 2026-10-21 | 77 / 279 | ③ 論文・定義 | Gamma random variates, and the χ², t and F variates built from them. For shape >= 1, algorithm GD from Ahrens & Dieter (1982) "Generating gamma variates by a mo |
| `src/random/binomial.ts` | 2026-10-21 | 74 / 263 | ③ 論文・定義 | Binomial and multinomial random variates. Kachitvichyanukul & Schmeiser (1988) "Binomial random variate generation" (Comm. ACM 31(2)): algorithm BTPE. When n mi |
| `src/internal/invert.ts` | 2026-10-21 | 68 / 219 | ③ 論文・定義 | Quantiles of continuous distributions from the distribution function and density, via a safeguarded Newton method. The target is "the log probability of one tai |
| `src/models/estimable.ts` | 2026-10-31 | 66 / 70 | ④ 記載なし | Estimability of predictions from a rank-deficient fit (R's predict.lm with rankdeficient = "warnif"). Written for rStats.js: a row x of the model matrix gives a |
| `src/random/beta.ts` | 2026-10-21 | 62 / 170 | ③ 論文・定義 | Beta random variates. Cheng (1978) "Generating beta variates with nonintegral shape parameters" (Comm. ACM 21(4)): algorithm BB (min(a, b) > 1) and BC (min(a, b |
| `src/distributions/binomial.ts` | 2026-10-21 | 60 / 191 | ③ 論文・定義 | Binomial distribution dbinom / pbinom / qbinom. Probabilities use Loader's (2000) dbinomRaw; the distribution function is P[X <= x] = 1 - I_p(x + 1, n - x) (reg |
| `src/distributions/exponential.ts` | 2026-10-21 | 58 / 151 | ③ 論文・定義 | Exponential distribution dexp / pexp / qexp. f(x) = rate exp(-rate x), P[X > x] = exp(-rate x). rate x is formed in double-double (the relative error of exp(-t) |
| `src/random/rank.ts` | 2026-10-21 | 57 / 114 | ③ 論文・定義 | Random Wilcoxon rank statistics: rsignrank and rwilcox. Generated by definition (signs chosen by uniforms; ranks sampled without replacement). Uniform consumpti |
| `src/distributions/normal.ts` | 2026-10-21 | 56 / 243 | ③ 論文・定義 | Normal distribution function pnorm and quantile function qnorm. The building blocks are ports of xsf (Cephes) erf / erfc / ndtri / ndtri_exp (src/special/). Arg |
| `src/random/poisson.ts` | 2026-10-21 | 55 / 250 | ③ 論文・定義 | Poisson random variates, and geometric and negative binomial variates built as gamma-Poisson mixtures. Ahrens & Dieter (1982) "Computer generation of Poisson de |
| `src/distributions/poisson.ts` | 2026-10-21 | 51 / 147 | ③ 論文・定義 | Poisson distribution dpois / ppois / qpois. Probabilities use Loader's (2000) dpoisRaw; the distribution function is P[X <= x] = Q(x + 1, lambda) (regularized u |
| `src/distributions/uniform.ts` | 2026-10-21 | 50 / 139 | ③ 論文・定義 | Uniform distribution dunif / punif / qunif. Formulas follow the definition. Argument handling (min = max, infinite ends, out of range) is matched to R's output. |
| `src/htest/pAdjust.ts` | 2026-10-21 | 50 / 204 | ③ 論文・定義 | p-value adjustment for multiple comparisons (R's p.adjust). Formulas from the papers: Holm (1979), Hochberg (1988), Bonferroni, Benjamini & Hochberg (1995), Ben |
| `src/distributions/logistic.ts` | 2026-10-21 | 49 / 147 | ③ 論文・定義 | Logistic distribution dlogis / plogis / qlogis. With z = (x - location) / scale, a = \|z\|, e = exp(-a), f(x) = e / (scale (1 + e)^2), probability of the larger s |
| `src/internal/levels.ts` | 2026-10-27 | 49 / 49 | ① 仕様書から | Numbers as the levels of a factor, the way R's factor() makes them: the sorted distinct values are written as as.character writes them (15 significant digits, s |
| `src/internal/optionalArgs.ts` | 2026-11-04 | 48 / 52 | ④ 記載なし | Optional arguments that a function takes either by position (R's order) or in an options object: the object in place of the first optional argument, or after th |
| `src/linalg/svd.ts` | 2026-10-21 | 48 / 308 | ③ 論文・定義 | Singular value decomposition (R's svd). Method of Golub & Reinsch (1970, Numer. Math. 14, 403-420): upper-bidiagonalise by Householder transformations, then dia |
| `src/linalg/chol.ts` | 2026-10-21 | 46 / 289 | ③ 論文・定義 | Cholesky decomposition (R's chol) and the inverse from that decomposition (R's chol2inv). Same procedures as the LAPACK 3.12.0 reference implementation: unpivot |
| `src/entries/mixed.ts` | 2026-10-26 | 38 / 68 | ④ 記載なし | Mixed models (rStats.js/mixed): linear mixed models fitted by REML or maximum likelihood, as lme4's lmer, lmerTest's Satterthwaite t- and F-tests and ANOVA tabl |
| `src/distributions/chisq.ts` | 2026-10-21 | 34 / 111 | ③ 論文・定義 | χ² distribution dchisq / pchisq / qchisq, computed as the gamma distribution with shape = df/2, scale = 2. Passing ncp gives the noncentral χ² (src/distribution |
| `src/internal/uniroot.ts` | 2026-10-21 | 34 / 54 | ③ 論文・定義 | Univariate root finding for internal callers (the confidence limits and estimates of fisherTest, wilcoxTest and mantelhaenTest): a thin wrapper around the publi |
| `src/internal/checkOptions.ts` | 2026-11-05 | 32 / 41 | ④ 記載なし | The check that an options object has no key the function does not know: a misspelt key ({ lowertail: false }) would otherwise be ignored and give a wrong result |
| `src/models/tiedTimes.ts` | 2026-11-01 | 31 / 35 | ④ 記載なし | Times that differ by rounding error only, merged as R's survival does by default (timefix = TRUE, aeqSurv): coxph and survfit / survdiff (survival.ts). Provenan |
| `src/special/gamma.ts` | 2026-10-21 | 30 / 265 | ② 移植 | Ported from xsf include/xsf/cephes/gamma.h and include/xsf/cephes/unity.h (lgam1p) (xsf commit c6a3afe). Cephes Math Library Release 2.8, Copyright 1984, 1995,  |
| `src/linalg/matrix.ts` | 2026-10-21 | 28 / 118 | ③ 論文・定義 | Shared linear algebra helpers: matrix input/output format and validation. Matrices in the public API are arrays of rows (number[][], as in chisqTest; rows may a |
| `src/models/inputRows.ts` | 2026-11-09 | 26 / 30 | ④ 記載なし | The number of input rows a fit was given (before the rows with a missing value were dropped), for the functions that take one value per input row of a fit (vcov |
| `src/internal/extremes.ts` | 2026-10-31 | 25 / 29 | ④ 記載なし | Largest and smallest values of an array, as Math.max(...v) and Math.min(...v) (NaN if any value is NaN) but without spreading the array into arguments, which ov |
| `src/internal/scaledInverse.ts` | 2026-11-01 | 22 / 26 | ④ 記載なし | (R'R)^-1 of a triangular factor whose columns may be far from 1 (review 64). Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rSta |
| `src/linalg/norm.ts` | 2026-10-21 | 21 / 135 | ③ 論文・定義 | Matrix norms (R's norm). Computed with the same definitions as the LAPACK 3.12.0 reference SRC/dlange.f (NaN if any NaN). The Frobenius norm divides by the larg |
| `src/internal/covmat.ts` | 2026-11-01 | 18 / 22 | ④ 記載なし | The check of a covariance (or correlation) matrix given as `covmat` (factanal, omega). Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): writte |
| `src/random/hyper.ts` | 2026-10-21 | 18 / 239 | ③ 論文・定義 | Hypergeometric random variates. Kachitvichyanukul & Schmeiser (1985) "Computer generation of hypergeometric random variates" (J. Statist. Comput. Simul. 22): al |
| `src/special/lgammaDiff.ts` | 2026-10-21 | 18 / 55 | ③ 論文・定義 | lgamma(b + a) - lgamma(b), keeping relative accuracy even when a is small compared with b. Direct subtraction loses as many digits as the magnitude of lgamma (1 |
| `src/random/mt.ts` | 2026-10-21 | 16 / 111 | ③ 論文・定義 | Mersenne-Twister (MT19937) with initialisation compatible with R's set.seed(). The generation procedure follows Matsumoto & Nishimura (1998) "Mersenne Twister:  |
| `src/models/scaledTables.ts` | 2026-11-01 | 14 / 18 | ④ 記載なし | Tables of sums of squares in the units of the response as fitted (divided by 2^k, so that 2^2k scales the tables that the functions return), kept by result obje |
| `src/internal/integer.ts` | 2026-10-21 | 13 / 36 | ③ 論文・定義 | Handling of integer parameters and arguments (matched to observed R output). - "Not an integer" means \|x - round(x)\| > 1e-9 max(1, \|x\|) (e.g. R's dhyper(2 + 2e- |
| `src/special/rCompatible.ts` | 2026-10-24 | 12 / 15 | ④ 記載なし | Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its lines from 2026-10-24 to 11-09 are fixes from the  |
| `src/internal/dpq.ts` | 2026-10-21 | 4 / 91 | ③ 論文・定義 | Argument handling shared by the d/p/q functions (lowerTail, logP, endpoints). Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): first written i |
| `src/internal/vectorize.ts` | 2026-10-21 | 4 / 30 | ③ 論文・定義 | Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): first written in the preliminary repository rStats.js-dev (2026-10-20 and 21) under its rule  |
| `src/api-reference.ts` | 2026-10-27 | 3 / 17 | ④ 記載なし | The entry point of the API reference (typedoc.json): the main entry point and the areas that are not in it (/mixed, /regression, /multivariate, /timeseries, /sm |
| `src/special/log1pmx.ts` | 2026-10-21 | 3 / 24 | ② 移植 | Ported from xsf include/xsf/cephes/unity.h (log1pmx) (xsf commit c6a3afe). Cephes Math Library Release 2.8, Copyright 1984, 1995, 2000 by Stephen L. Moshier. xs |
