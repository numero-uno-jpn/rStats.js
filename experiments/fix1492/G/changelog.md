Now an error (wrong input that gave a number before):

- Every function with an options object (696 functions): a number, string or boolean in its place (R's positional
  call, `pnorm(1, 5, 2)`, `tTest(x, y, "less")`, `cor(x, y, "spearman")`) was ignored and the defaults used; now a
  TypeError naming a key of the function. A number followed by an array (the callback of map, forEach, filter) is let
  through as before. `Array.from(xs, mean)` is now an error: write `Array.from(xs, (x) => mean(x))`.
- An unknown string for an option of literal values silently took another method; now a RangeError. Function and
  options: add1 (test); ansariTest (naAction); arima (hessian); autoArima (ic, seasonalTest); balTab (binary, estimand); bartlettTest (naAction); bizdays (finCenter); boxCoxLambda (method); ciThresholds (bestMethod); classIntervals (scalest); corTest (naAction); coxph (ties); cusum (stdDev); cvGlmnet (typeMeasure, typeMultinomial); drop1 (test); emmConfint (type); emmPlotData (type); emmSummary (type); emmTest (type); emmeans (covReduce, lmerDf, type, wtNuis); emmipData (covReduce, lmerDf, type, wtNuis); emtrends (lmerDf, type, wtNuis); ets (optCrit); flignerTest (naAction); format (as); frdAllPairsConoverTest (pAdjustMethod); frdManyOneNemenyiTest (alternative); free1wayConfint (test); friedmanTest (naAction); geePredict (type); geeVcov (type); glmnet (typeMultinomial); glmnetPredict (type); holt (initial); hw (initial); jointTests (covReduce, lmerDf, mode, regrid, type, wtNuis); kappa (method, norm, uplo); kruskalTest (naAction); ksTest (naAction); loess (naAction, traceHat); loglmResiduals (type); meanAD (center); metaSubgroup (methodRandomCi, methodTau, methodTauCi); mjca (lambda); mleConfint (method); moodTest (naAction); mstl (sWindow); ndiffs (type); netleague (bracket); netrank (smallValues); nsdiffs (test); ocsbTest (lagMethod); onewayTest (naAction); pageTest (alternative, naAction); powerFree1wayTest (alternative); print (as); qcc (stdDev); qccOverdispersionTest (type); qmvnorm (tail); qmvt (tail); quadeTest (naAction); rank (naLast); rcond (uplo); readDta (dates); readPor (dates); readSas (dates); readSav (dates); readXlsx (colTypes, dates); readXpt (dates); refGrid (lmerDf, type, wtNuis); regtest (model, predictor); rmaMv (dfs, dist, struct, test); rocTest (alternative, direction, focus, method); rqPredictInterval (type); ses (initial); specPgram (naAction); spectrum (arMethod, naAction); stl (sWindow); stlm (method, sWindow); survfit (confType, naAction); survfitCoxph (confType, ties); survivalROC (window); survreg (dist, type); tTest (alternative, naAction); terasvirtaTest (type); toBlocks (as); varTest (naAction); whiteTest (type); wilcoxTest (naAction); zTest (alternative); powerRocTest (method).
- loessSmooth, genqInterval (lengths of the vectors), btm (players and outcome), loess, survfit, pageTest and the other
  blocked tests with a formula (columns named by the formula), drop1, add1, step, stepAIC (a data frame whose model
  columns no longer have the rows of the fit): vectors of different lengths returned numbers; now a RangeError.

Now a missing value (was 0 or an error): null and "" among numbers. "" was read as 0 by the functions of numeric
vectors (mean, sum, lm with a matrix, tTest, ...; a matrix or vector of numbers with an empty string); in formula data a
numeric column with "" was an error. null was an error in ssizeCT, powerCT (pilot time, status), ssizeEpi, powerEpi,
numDEpi (pilot x2), and 0 in nlminb's start. completeCases, naOmit, cov, cor and aovEz of data frames, tableOneSmd,
qcc, ewma, classIntervals, btm: "" in a numeric column or vector.

Functions of the first item:

Anova, ICC, IQR, RNGkind, TukeyHSD, accuracy, acf, add1, addmargins, adfTest, aggregate, alias, ansariTest, aov,
aovEz, approx, ar, arima, arima0, arimaSim, armaAcf, asDist, asFactor, auc, autoArima, backSpline, backsolve,
balTab, bandwidthKernel, bartlettTest, besselI, besselK, betareg, betaregConfint, betaregPredict, betaregResiduals,
binomCI, binomDiffCI, binomDiffEquivalenceTest, binomRatioCI, binomTest, biplotData, bizdays, blandAltman,
blandAltmanRegression, blandAltmanRepeated, bootMerGlmer, bootMerLmer, bootTTOST, boschlooTest, boxCoxLambda,
boxTest, boxplotData, boxplotStats, brunnerMunzelTest, bs, btm, ca, caCoord, cancor, ccf, checkresiduals, chisqTest,
chol, chol2inv, choose, ciAuc, ciCoords, ciSe, ciSp, ciThresholds, ckmeans, classIntervals, clm, clmConfint,
clmNominalTest, clmPredict, clmScaleTest, clmSlice, clmm, clmmPredict, clogit, cmdscale, cochranQTest, coefPlotData,
coefci, coeftest, cohensD, concordance, confint, confintGlmer, confintLmer, confintRma, confintRmaMv, constrOptim,
contrast, convolve, coords, cor, corTest, cov, covRoc, covWt, coxZph, coxme, coxph, coxphResiduals, cpgram, croston,
crr, cuminc, cumulRmaMh, cusum, cut, cutree, cv, cvGlmnet, darcsine, dbeta, dbinom, dcauchy, dchisq, decompose,
dendrogramData, density, densityPlotData, determinant, dexp, df, dfKernel, dgamma, dgeom, dhyper, diag,
diagnosticTests, diff, diffinv, dinvgamma, discomb, dist, dkumar, dlaplace, dlnorm, dlogis, dmTest, dmultinom,
dnbinom, dnorm, dpareto, dpois, drop1, dscfAllPairsTest, dsignrank, dt, dtriang, dummyCoef, dunif, dunnTest,
dunnettTest, dweibull, dwilcox, easter, eigen, emmConfint, emmPlotData, emmSummary, emmTest, emmeans, emmipData,
emmprep, emtrends, epiSsequb, epiSsequc, epiSsninfb, epiSsninfc, epiSssimpleestb, epiSssimpleestc, epiSssupb,
epiSssupc, epsilonSquared, escalc, etaSquared, ets, ewma, ewmaSmooth, expm, extractAIC, factanal, fft, findInterval,
fisherTest, flignerTest, forecast, forecastArima, forecastEts, forecastFromArima, forecastPlotData, forecastStlm,
forestPlotData, format, forwardsolve, fourier, frdAllPairsConoverTest, frdManyOneNemenyiTest, free1way,
free1wayConfint, free1waySummary, friedmanTest, fromRows, ftable, funnelPlotData, gTest, gamesHowellTest, geeAnova,
geePredict, geeSummary, geeVcov, geeglm, geometricMean, ginv, glhtDunnett, glm, glmAnova, glmConfint,
glmCooksDistance, glmNb, glmPredict, glmRstandard, glmSummary, glmer, glmerPredict, glmerSummary, glmnet,
glmnetPredict, goodmanKruskalGamma, grad, grubbsTest, gsdesignBinomial, gsdesignNormal, gsdesignSurvival, hclust,
hedgesG, hessian, hist, histPlotData, holt, holtWinters, hw, icc, integrate, interpSpline, invBoxCox, isoMDS,
jacobian, johnsonNeyman, jointTests, jonckheereTest, kalmanForecast, kalmanLike, kalmanRun, kalmanSmooth, kappa,
kappa2, kappamFleiss, kendallW, kernapply, kernel, kernelCoefficients, kernelValue, kmeans, kpssTest, kruskalTest,
ksTest, ksmooth, kurtosis, kwAllPairsConoverTest, kwAllPairsDunnTest, kwAllPairsNemenyiTest, kwManyOneConoverTest,
kwManyOneDunnTest, labbePlotData, lblTest, lchoose, lda, ldaPredict, leveneTest, line, lm, lmDiagnosticsData,
lmRstandard, lmer, lmerContest, lmerPredict, lmerStep, lmerSummary, loess, loessSmooth, logTOST, loglin, loglm,
loglmResiduals, lowess, lsMeans, ma, mad, mahalanobis, makeArima, manova, manovaSummary, mantelhaenTest,
manyOneUTest, marginTable, match, matrix, mauchlyTest, mcnemarTest, mcreg, mean, meanAD, meanf, median, mediate,
mediationMonteCarlo, medpolish, merge, metaSubgroup, metabias, metabin, metacont, metacor, metacum, metagen,
metainc, metainf, metamean, metaprop, metapropGlmm, metarate, mjca, mle, mleConfint, mleProfile, modelMatrix,
modelTables, moderatedMediation, monthdays, moodTest, mqcc, mstl, multiclassRoc, multinom, multinomConfint,
multinomPredict, mvfft, mvrnorm, naInterp, naive, naiveBayes, naiveBayesPredict, ndiffs, negativeBinomial, netcomb,
netleague, netmeasures, netmeta, netrank, nlm, nlminb, nls, nlsConfint, nlsPredict, norm, ns, nsdiffs, numDEpi,
ocCurves, ocsbTest, oddsRatio, ode, omega, omegaSquared, onewayTest, optim, optimHess, optimize, ordinalProbData,
pAdjust, pacf, pageTest, pairs, pairwise, pairwisePropTest, pairwiseTTest, pairwiseWilcoxTest, parcsine, pbeta,
pbinom, pbirthday, pcauchy, pchisq, pearsonTest, periodicSpline, pexp, pf, pgamma, pgeom, ph2simon, ph2single,
phyper, pinvgamma, pivotLonger, pivotWider, pkumar, plaplace, plnorm, plogis, pmvnorm, pmvt, pnbinom, pnorm, poTest,
poissonTest, polr, polrConfint, polrPredict, polySpline, polychor, polyserial, powerAnovaTest, powerCT, powerEpi,
powerEpiInt, powerFree1wayTest, powerPaired2x2, powerPropTest, powerStratify, powerTTest, ppTest, ppareto, ppoints,
ppois, ppr, prcomp, predict, predictArima, predictHoltWinters, predictLoess, predictRma, predictRmaMv,
predictSmoothSpline, predictSpline, predictionBandData, pretty, princomp, print, processCapability, prod,
profileRmaMv, proj, promax, propTable, propTest, psiBisquare, psiHampel, psiHuber, psigamma, psignrank, psmirnov,
pt, ptriang, ptukey, punif, pweibull, pwilcox, pwr2p2nTest, pwr2pTest, pwrAnovaTest, pwrChisqTest, pwrF2Test,
pwrNormTest, pwrPTest, pwrRTest, pwrT2nTest, pwrTTest, qarcsine, qbeta, qbinom, qbirthday, qcauchy, qcc,
qccOverdispersionTest, qchisq, qexp, qf, qgamma, qgeom, qhyper, qinvgamma, qkumar, qlaplace, qlnorm, qlogis,
qmvnorm, qmvt, qnbinom, qnorm, qpareto, qpois, qqline, qr, qrFitted, qrQ, qrR, qrSolve, qrX, qsignrank, qsmirnov,
qt, qtriang, qtukey, quadeTest, quantile, qunif, qweibull, qwilcox, range, rank, ranktest, ranova, rarcsine, rbeta,
rcauchy, rchisq, rcond, readCsv, readCsv2, readDelim, readDelim2, readDta, readPor, readSas, readSav, readTable,
readXlsx, readXpt, refGrid, regrid, regtest, report, resolveText, rexp, rf, rfree1way, rgamma, rinvgamma, rlaplace,
rlm, rlmSummary, rlmVcov, rlnorm, rlogis, rma, rmaGlmm, rmaMh, rmaMv, rmaPeto, rmst2, rnbinom, rnorm, robustRma,
roc, rocTest, rpareto, rq, rqPredictInterval, rqSummary, rsmirnov, rt, rtriang, runif, runmed, runsTest, rweibull,
rwf, sammon, sample, sampleInt, scale, scheffePostHoc, scheffeTest, sd, seContrast, seSpPPVNPV, seasonaldummy,
selectionDesign, seq, ses, shewhartRules, shirleyWilliamsTest, simSlopes, simulateGlm, simulateGlmer, simulateLm,
simulateLmer, skewness, smoothRoc, smoothSpline, snaive, sobelTest, solve, specAr, specPgram, spectrum, spline,
splineDesign, splineKnots, splineOrder, splinefun, split, ssizeCT, ssizeEpi, ssizeEpiInt, ssizePaired2x2,
ssizeStratify, step, stepAIC, stl, stlf, stlm, structTS, subset, sum, supsmu, survPlotData, survSplit,
survTableData, survdiff, survfit, survfitCoxph, survivalROC, survreg, survregPredict, survregResiduals, svd, svyglm,
tTOST, tTest, table, tableOneSmd, tamhaneT2Test, tapply, terasvirtaTest, thetaMd, thetaMl, thetaMm, thetaf, timeROC,
timeROCAucCurve, timeROCAucDiff, timeROCCompare, timeROCConfint, tmerge, toBlocks, tobit, tost, translateWarning,
trigamma, trimWeights, trimfill, tsCV, tsFilter, tsclean, tsdiag, tslm, tsoutliers, tsumTOST, tukeySmooth,
tukeyTest, uniroot, varRoc, varTest, variance, varimax, vcalc, vcovCL, vcovHC, weightedMean, weightit, whiteTest,
wilcoxTOST, wilcoxTest, williamsTest, wpCorrelation, wpRmanova, xtabs, zTest
