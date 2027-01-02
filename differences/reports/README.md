# Reports to R and to package authors

Generated from differences/reports.json by `node scripts/differences.mjs render`; do not edit. One page per report: the text to send, its grounds, the record of the submission and of the answers. The workflow: [../README.md](../README.md#the-workflow).

## draft (39)

a draft exists; not sent

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R010](R010.md) | R (stats) | ansari.test | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0242, D0244 |
| [R016](R016.md) | epiR | epi.2by2 (OR.strata.score) | e-mail: the maintainer of epiR (Mark Stevenson, address in DESCRIPTION) |  | D0068 |
| [R017](R017.md) | Exact | exact.test(method = "boschloo"), two-sided "square" | e-mail: the maintainer of Exact (Peter Calhoun, address in DESCRIPTION) |  | D0071 |
| [R023](R023.md) | R (stats) | residuals.glm (type = "deviance") without residual df | R Bugzilla (https://bugs.r-project.org), product R, component Models |  | D0102 |
| [R024](R024.md) | R (stats) | optim(method = "CG") (cgmin) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0106 |
| [R025](R025.md) | nortest | pearson.test | e-mail: the maintainer of nortest (Uwe Ligges, address in DESCRIPTION) |  | D0134 |
| [R026](R026.md) | psych | fa (minres gradient), smc (for alpha's G6) | e-mail: the maintainer of psych (William Revelle, address in DESCRIPTION) |  | D0135, D0136 |
| [R027](R027.md) | R (stats) | qbinom with log.p = TRUE and a deep log p | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0192 |
| [R028](R028.md) | R (stats) | qhyper near p = 1 | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0220 |
| [R031](R031.md) | R (base) | merge on several keys | R Bugzilla (https://bugs.r-project.org), product R, component Language |  | D0261 |
| [R032](R032.md) | R (stats) | quade.test with a missing value | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0280 |
| [R036](R036.md) | R (stats) | pbeta and qbeta with a shape 0 or Inf | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0359, D0989 |
| [R037](R037.md) | R (stats) | integrate over reversed infinite ranges | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0374 |
| [R038](R038.md) | epiR | epi.ssequb, epi.ssequc, epi.sssupb | e-mail: the maintainer of epiR (Mark Stevenson, address in DESCRIPTION) |  | D0658, D0660, D0661 |
| [R039](R039.md) | exact2x2 | power of the paired 2 x 2 test with errbound = 0 | e-mail: the maintainer of exact2x2 (Michael Fay, address in DESCRIPTION) |  | D0663 |
| [R041](R041.md) | forecast | hw(initial = "simple") intervals | GitHub issues: https://github.com/robjhyndman/forecast/issues |  | D0805 |
| [R042](R042.md) | forecast | thetaf with a seasonal adjustment | GitHub issues: https://github.com/robjhyndman/forecast/issues |  | D0805 |
| [R045](R045.md) | R (stats) | lm.influence (sigma of a row with leverage 1) | R Bugzilla (https://bugs.r-project.org), product R, component Models |  | D0893 |
| [R046](R046.md) | R (stats) | psmirnov(log.p = TRUE) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0898 |
| [R047](R047.md) | R (stats) | loess with span > 1 | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0904 |
| [R048](R048.md) | R (stats) | smooth (kind "S" and the compound kinds) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0907 |
| [R052](R052.md) | R (stats) | constrOptim (convergence at the last outer iteration) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0917 |
| [R053](R053.md) | R (stats) | nextn | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0923 |
| [R054](R054.md) | R (stats) | convolve(type = "filter") | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0924 |
| [R055](R055.md) | R (stats) | StructTS with missing values (loglik) | R Bugzilla (https://bugs.r-project.org), product R, component Models |  | D0929 |
| [R059](R059.md) | R (splines) | splineDesign with a negative derivs | R Bugzilla (https://bugs.r-project.org), product R, component Add-ons |  | D0936 |
| [R060](R060.md) | R (splines) | interpSpline (scale of x, period, ord) | R Bugzilla (https://bugs.r-project.org), product R, component Add-ons |  | D0937 |
| [R061](R061.md) | R (splines) | backSpline of a decreasing spline | R Bugzilla (https://bugs.r-project.org), product R, component Add-ons |  | D0938 |
| [R062](R062.md) | R (stats) | free1way (permutation statistic and options(contrasts)) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0943 |
| [R063](R063.md) | PMCMRplus | dunnettTest, williamsTest (two groups) | e-mail: the maintainer of PMCMRplus (Thorsten Pohlert, address in DESCRIPTION) |  | D0990 |
| [R070](R070.md) | class | knn1() on values whose squared distances overflow (reached through e1071's bclust) | e-mail: the maintainer of e1071 (David Meyer, address in DESCRIPTION) |  | D1400 |
| [R071](R071.md) | MASS | theta.ml (and glm.nb through it) | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1406 |
| [R073](R073.md) | MASS | theta.md | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1408 |
| [R074](R074.md) | MASS | theta.ml | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1406 |
| [R076](R076.md) | MASS | lda (matrix method), predict.lda | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1449 |
| [R077](R077.md) | R (stats) | smooth (kind "3", endrule "Tukey", three values) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D1219 |
| [R078](R078.md) | R (stats) | cpgram (the frequencies plotted and the band) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D1472 |
| [R084](R084.md) | outliers | grubbs.test() with two.sided = TRUE (types 10, 11 and 20) | e-mail: the maintainer of outliers (Lukasz Komsta, address in DESCRIPTION) |  | D1564 |
| [R085](R085.md) | R (stats) | poisson.test() with two counts and r other than 1 | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0387, D1657 |

## candidate (51)

worth reporting; nothing drafted or decided yet

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R080](R080.md) | emmeans | emtrends with mode "latent" or "linear.predictor" on a clm with scale = ~ ... | https://github.com/rvlenth/emmeans/issues |  | D1548 |
| [R082](R082.md) | emmeans | emmeans with mode "prob", "cum.prob", "exc.prob" or "mean.class" on a clm grid without estimable rows | https://github.com/rvlenth/emmeans/issues |  | D1554 |
| [R087](R087.md) | R (stats) | mauchly.test |  |  | D1697 |
| [R088](R088.md) | R (stats) | prop.test (two groups with p given) |  |  | D1656 |
| [R089](R089.md) | R (stats) | factanal (promax, scores = "regression") |  |  | D1677 |
| [R090](R090.md) | R (stats) | predict.HoltWinters (multiplicative, prediction interval) |  |  | D1659 |
| [R092](R092.md) | R (stats) | optim (method = "CG", value and par) |  |  | D0106 |
| [R093](R093.md) | R (stats) | loess (weights, one.delta and two.delta) |  |  | D1671 |
| [R094](R094.md) | R (stats) | loess (family = "symmetric" with a gross outlier) |  |  | D1672 |
| [R096](R096.md) | R (stats) | quade.test (all values tied) |  |  | D1596 |
| [R097](R097.md) | R (stats) | quantile (types 1 to 3) |  |  | D1680 |
| [R099](R099.md) | R (stats) | psmirnov (missing z) |  |  | D1676 |
| [R100](R100.md) | survival | summary.survfit (se(rmean) of a robust curve) |  |  | D1696 |
| [R102](R102.md) | PMCMRplus | manyOneUTest (sign of the statistic), pageTest (continuity correction) |  |  | D1596 |
| [R103](R103.md) | PMCMRplus | dunnettTest (two-sided p) |  |  | D1628 |
| [R104](R104.md) | PMCMRplus | shirleyWilliamsTest (two-sided permutation test) |  |  | D1658 |
| [R106](R106.md) | TOSTER | smd intervals of Glass's delta (nct, goulet) |  |  | D1655 |
| [R108](R108.md) | qcc | qcc (type "np", newdata of another size) |  |  | D1679 |
| [R109](R109.md) | qcc | process.capability (Cpm interval) |  |  | D1678 |
| [R110](R110.md) | tseries | terasvirta.test, white.test (type "F") |  |  | D1665 |
| [R111](R111.md) | ca | mjca (lambda = "indicator" with supcol) |  |  | D1668 |
| [R114](R114.md) | classInt | classIntervals (style "fixed") |  |  | D1636 |
| [R119](R119.md) | lmerTest | anova, contest (joint F of coefficients in very different units) |  |  | D1644 |
| [R120](R120.md) | geepack | anova.geeglm (std.err "jack", "j1s", "fij") |  |  | D1648 |
| [R124](R124.md) | jtools, interactions | sim_slopes (weighted fit) |  |  | D1612 |
| [R126](R126.md) | cellranger, readxl | read_excel (escapes in formula text, quotes in a sheet name of range) |  |  | D1685 |
| [R127](R127.md) | pwr | pwr.r.test (one-sided, sig.level above 0.5) |  |  | D1606 |
| [R129](R129.md) | afex |  |  |  | D1722 |
| [R130](R130.md) | R (stats) |  |  |  | D1723 |
| [R132](R132.md) | metafor |  |  |  | D1731 |
| [R133](R133.md) | survival |  |  |  | D1735 |
| [R134](R134.md) | R (stats) |  |  |  | D1736 |
| [R135](R135.md) | R (stats) |  |  |  | D1744 |
| [R136](R136.md) | ordinal |  |  |  | D1726 |
| [R145](R145.md) | survival |  |  |  | D1758 |
| [R146](R146.md) | survival |  |  |  | D1761 |
| [R150](R150.md) | car |  |  |  | D1769 |
| [R151](R151.md) | survival |  |  |  | D1770 |
| [R152](R152.md) | survival |  |  |  | D1771 |
| [R153](R153.md) | emmeans |  |  |  | D1772 |
| [R157](R157.md) | stats |  |  |  | D1746 |
| [R158](R158.md) | epiR |  |  |  | D1781 |
| [R160](R160.md) | outliers |  |  |  | D1787 |
| [R161](R161.md) | lmerTest |  |  |  | D1788 |
| [R162](R162.md) | emmeans |  |  |  | D1791 |
| [R163](R163.md) | emmeans |  |  |  | D1792 |
| [R165](R165.md) | survival |  |  |  | D1794 |
| [R167](R167.md) | mcr |  |  |  | D1796 |
| [R168](R168.md) | metafor |  |  |  | D1797 |
| [R173](R173.md) | lmerTest |  |  |  | D1804 |
| [R175](R175.md) | survival |  |  |  | D1808 |

## sent (16)

sent; no answer yet

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R001](R001.md) | R (stats) | predict.HoltWinters | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-11-27 | D0799 |
| [R002](R002.md) | R (stats) | stl (stlrwt) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-11-27 | D0800, D1444 |
| [R004](R004.md) | coxme | sparse trace (penalized df) | e-mail: the maintainer of coxme (Terry Therneau, address in DESCRIPTION) | 2026-11-29 | D0866 |
| [R006](R006.md) | urca | ur.pp (use.lag = 0, the lagged level) | e-mail: the maintainer of urca (Bernhard Pfaff, address in DESCRIPTION) | 2026-11-27 | D0804 |
| [R011](R011.md) | R (stats) | splinefunH / splinefun(method = "monoH.FC") | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-12-01 | D0574 |
| [R012](R012.md) | MASS | predict.polr | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) | 2026-11-20 |  |
| [R021](R021.md) | R (stats) | glm.fit (step control) | R Bugzilla (https://bugs.r-project.org), product R, component Models | 2026-12-06 | D0087 |
| [R049](R049.md) | R (stats) | runmed(na.action = "na.omit") | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-12-06 | D0908 |
| [R068](R068.md) | R (stats) | kmeans(algorithm = "MacQueen") with overflowing squared distances | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-12-06 | D1199 |
| [R081](R081.md) | emmeans | emtrends with mode "mean.class" on a clm | https://github.com/rvlenth/emmeans/issues | 2026-12-30 | D1548 |
| [R123](R123.md) | metafor | rma (intercept = FALSE, equal estimates); predict (dropped moderators) |  | 2026-12-30 | D1518, D1690, D1691 |
| [R142](R142.md) | pbkrtest |  |  | 2026-12-30 | D1570 |
| [R143](R143.md) | lmerTest |  |  | 2026-12-30 | D1576, D1749 |
| [R144](R144.md) | survival |  |  | 2026-12-30 | D1609 |
| [R164](R164.md) | meta |  |  | 2027-01-02 | D1793 |
| [R172](R172.md) | lmerTest |  |  | 2027-01-02 | D1803 |

## acknowledged (1)

the maintainer answered and accepts it, or it is under discussion

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R079](R079.md) | survival | coxph (the overall Wald test, the robust Wald and robust score tests) |  | 2026-11-15 | D0274 |

## fixed (9)

fixed in R or the package (record the version)

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R003](R003.md) | emmeans | mvt adjustment of equivalence tests | GitHub issues: https://github.com/rvlenth/emmeans/issues | 2026-11-29 | D0845 |
| [R008](R008.md) | forecast | forecast.ets: the damping of class 3 models (ETS(M,Ad,M)) |  | 2026-11-27 | D0801 |
| [R018](R018.md) | R (stats) | wilcox.test (exact conditional interval with ties, R 4.6) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-12-06 | D0079 |
| [R043](R043.md) | R (stats) | fisher.test (2 x 2): conditional MLE and confidence limits | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-11-09 | D0061 |
| [R044](R044.md) | forecast | forecast.ets: the seasonal variance term of ETS(A,N,A) and ETS(M,N,A) |  | 2026-11-27 | D0801 |
| [R057](R057.md) | R (stats) | ARMAacf (lag.max = 0, pacf; stationarity) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses | 2026-12-06 | D0933 |
| [R069](R069.md) | R (splines) | predict of a pbSpline (periodicSpline) with deriv = -1 | R Bugzilla (https://bugs.r-project.org), product R, component Add-ons | 2026-12-06 | D1224 |
| [R138](R138.md) | lme4 | simulate.merMod, bootMer (re.form keeping some of the random terms) |  | 2026-11-18 | D1105 |
| [R141](R141.md) | pROC |  |  | 2026-12-30 | D1353 |

## wont-fix (1)

the maintainer declined

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R005](R005.md) | pROC | var(method = "obuchowski"), power.roc.test | e-mail: the maintainer of pROC (Xavier Robin, address in DESCRIPTION) | 2026-11-30 | D0890 |

## withdrawn (58)

not to be reported (decided against)

| Report | Package | Component | Send to | Submitted | Entries |
|---|---|---|---|---|---|
| [R007](R007.md) | forecast | ocsb.test lag selection |  |  | D0804 |
| [R009](R009.md) | forecast | croston |  |  | D0805 |
| [R013](R013.md) | forecast | auto.arima stepwise search |  |  | D0803 |
| [R014](R014.md) | forecast | meanf |  |  | D0807 |
| [R015](R015.md) | DescTools | JonckheereTerpstraTest | GitHub issues: https://github.com/AndriSignorell/DescTools/issues (maintainer: Andri Signorell) |  | D0262, D0263 |
| [R019](R019.md) | R (stats) | mcnemar.test (continuity correction) |  |  | D0081 |
| [R020](R020.md) | dunn.test | step-wise adjustments (holm, hs, hochberg, bh, by) | e-mail: the maintainer of dunn.test (Alexis Dinno, address in DESCRIPTION) |  | D0086 |
| [R022](R022.md) | R (stats) | gaussian()$aic with prior weights 0 |  |  | D0101 |
| [R029](R029.md) | R (base) | besselY for large x and fractional order |  |  | D0231 |
| [R030](R030.md) | R (base) | isSymmetric (used by eigen) |  |  | D0260 |
| [R033](R033.md) | expm | expm(method = "Pade" \| "Taylor" \| ..., order = 0) | e-mail: the maintainers of expm (expm-developers@lists.R-forge.R-project.org) |  | D0286 |
| [R034](R034.md) | R (base) | qr.solve of a LAPACK QR |  |  | D0289 |
| [R035](R035.md) | R (stats) | mauchly.test with one tested dimension |  |  | D0346 |
| [R040](R040.md) | forecast | easter(easter.mon = TRUE) |  |  | D0805 |
| [R050](R050.md) | R (stats) | nlm and nlminb at a non-finite start | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0913 |
| [R051](R051.md) | R (stats) | nlminb on an exactly quadratic objective | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0915 |
| [R056](R056.md) | R (stats) | makeARIMA (non-stationary phi, SSinit) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0931 |
| [R058](R058.md) | R (stats) | acf2AR (a sequence that is not positive definite) | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0933 |
| [R064](R064.md) | meta | metacont(sm = "ROM"), metamean(sm = "MLN") with a mean of 0 | GitHub issues: https://github.com/guido-s/meta/issues |  | D0962 |
| [R065](R065.md) | R (stats4) | profile(<mle>, which = "name") | R Bugzilla (https://bugs.r-project.org), product R, component Analyses |  | D0968 |
| [R066](R066.md) | forecast | tsoutliers (seasonal series, adjacent outliers) | GitHub issues: https://github.com/robjhyndman/forecast/issues |  |  |
| [R067](R067.md) | TOSTER | boot_t_TOST (the studentized resampled statistic) |  |  | D1082 |
| [R072](R072.md) | MASS | theta.ml, theta.md, theta.mm with a fitted model | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1407 |
| [R075](R075.md) | MASS | negative.binomial()$dev.resids, glm.nb | e-mail: the maintainer of MASS (Brian Ripley, address in DESCRIPTION) |  | D1409 |
| [R083](R083.md) | emmeans | the help of emmeans()'s offset argument | https://github.com/rvlenth/emmeans/issues |  | D1549 |
| [R086](R086.md) | R (stats) | glm, lm, qr (rank with several nearly equal columns) |  |  | D1670 |
| [R091](R091.md) | R (stats) | splinefun (method = "monoH.FC") |  |  | D1624 |
| [R095](R095.md) | R (stats) | fligner.test, quade.test (ties) |  |  | D1650 |
| [R098](R098.md) | R (stats) | predict.lm, predict.glm (non-estimable predictions) |  |  | D1700 |
| [R101](R101.md) | survival | survfit (stype 1 with ctype 2, robust: std.err and logse) |  |  | D0633 |
| [R105](R105.md) | pROC | roc.test (method = "venkatraman") with ties |  |  | D1645 |
| [R107](R107.md) | mvtnorm | pmvt, pmvnorm (a singular correlation matrix rounded to 3 or 6 digits) |  |  | D1623 |
| [R112](R112.md) | e1071 | predict.naiveBayes (densities that underflow) |  |  | D1666 |
| [R113](R113.md) | Ckmeans.1d.dp | Ckmeans.1d.dp (weights of 0 and the choice of k) |  |  | D1667 |
| [R115](R115.md) | ordinal | clm (scale covariate far from 0) |  |  | D1640 |
| [R116](R116.md) | ordinal | clm (nominal covariate) and clmm (random slope), origin of a covariate |  |  | D1641 |
| [R117](R117.md) | lme4 | isSingular (units of a random slope) |  |  | D0544 |
| [R118](R118.md) | lme4 | glmer (rows of weight 0) |  |  | D1643 |
| [R121](R121.md) | MASS | rlm (wt.method = "inv", weights of 0) |  |  | D1647 |
| [R122](R122.md) | metafor | rma (ML, REML with two maxima) |  |  | D1687 |
| [R125](R125.md) | mcr | mcreg (Passing-Bablok, decimals) |  |  | D1681 |
| [R128](R128.md) | R (stats) | wilcox.test (conf.int = TRUE, normal approximation) |  |  | D1651 |
| [R131](R131.md) | forecast |  |  |  | D1730 |
| [R137](R137.md) | nnet |  |  |  | D1741 |
| [R139](R139.md) | lme4 |  |  |  | D1753 |
| [R140](R140.md) | meta |  |  |  | D1751 |
| [R147](R147.md) | quantreg |  |  |  | D1766 |
| [R148](R148.md) | survival |  |  |  | D1767 |
| [R149](R149.md) | survival |  |  |  | D1768 |
| [R154](R154.md) | survival |  |  |  | D1773 |
| [R155](R155.md) | geepack |  |  |  | D1774 |
| [R156](R156.md) | stats |  |  |  | D1778 |
| [R159](R159.md) | stats |  |  |  | D1786 |
| [R166](R166.md) | pROC |  |  |  | D1795 |
| [R169](R169.md) | lme4 |  |  |  | D1798 |
| [R170](R170.md) | metafor |  |  |  | D1799 |
| [R171](R171.md) | stats |  |  |  | D1800 |
| [R174](R174.md) | metafor | rma (ML with two maxima) |  |  | D1806 |
