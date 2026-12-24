# Independent review of the change set (experiments/review2/final), 2026-12-23
Part a (a-models.md), all seven reproduced from the code and fixed; tests test/fix1492-review-models.test.ts.
- A1 (new in 1.49.2, not published): SSfpl started with a negative scal on falling data and gave A and B exchanged. The sign follows the trend for SSlogis only.
- A2 (new): rlm's test of exact rows was relative to the row itself, so a response of 0 was never exact and mostly-zero data ran to the limit. A 0 now has the size of the middle non-zero response.
- A3 (new): glmnetPredict type "nonzero" asked for the offset.
- A4 (new): F = 1 from two rounding errors for an exact fit; now Inf or NaN.
- A5 (new): polynomial contrasts with the binomial coefficients of 23 and more levels had length 1; now exact integers up to 1e9.
- A6 (older): geeSummary's p-value 2 (1 - pnorm) was 0 beyond z = 8.3.
- A7 (older): polrConfint's first distance had a floor of 1e-6 in the unit of the covariate.

Part c (c-tests-multivariate.md); tests test/fix1492-review-tests.test.ts.
- C1 (older; the tails new): free1way's exact p-value lost ties when the statistic is near 0 (tolerance 1e-7 of a unit of scores rounded to a unit). Now N units of 1e-9.
- C2 (new): looks close together took 14 to 30 s; panels of 3 SD of the narrow law and a reach of 9 SD: 1 s, the same values to 1e-9.
- C3 (older): looks closer than 1e-6 of the information gave a wrong type I error; now an error.
- C4 (older, fix incomplete): mjca's row distances with subsetcat run over the subset.
- C5 (older, fix incomplete): the power of epiSssupb/c on and above the margin counted rejections in the other direction.

Part b (b-mixed-survival-causal.md); tests test/fix1492-review-causal.test.ts.
- B1 (new): bootstrap replicates of mediate with scale()/poly() used the fit's centre and basis; now the replicate's.
- B2, B3, B10 (new): moderatedMediation refuses terms by their variables, not by the text of the coefficient names.
- B4 (older), B5, B6 (new): simSlopes/johnsonNeyman find factors by the fit's levels; scale() is held at its mean.
- B7 (older): scaledsch and dfbetas of a robust coxph with a covariate near 1e200 (varUnits.naive).
- B8 (older): survregPredict's se of a tobit fit with a response near 1e200 (numericState.yExponent).
- B9 (older): btm's contestCovariates of another length.
- B11 left as it is: sobelTest and mediationMonteCarlo take a * b whatever other terms the models have (documented procedures; a choice for the owner).

Part d (d-meta-series-format.md); tests test/fix1492-review-meta.test.ts.
- D1 (older), D2 (new): the scoring steps of REML and ML can cycle; metagen kept the last iterate (p 5.1e-6 for 0.033), rma threw. After the iterations the maximum is bracketed by the sign of the score. rma with control.maxiter given keeps metafor's error.
- D3 (older, fix incomplete): "" in a row or vector of nothing else is missing, unless another row holds text.
- D4 (new): the p-value of loglmAnova's deltaDeviance is labelled as a p-value again.
- D5 (older): options given as undefined to metainf, metacum, trimfill and metaSubgroup.
- D6 (new): hw without frequency.
- D7: rmaMv's HCS, HAR and UN are slower for more starts (a correct fix); listed under Changed.

Second review, of block I and of the corrections above (e-block-i-and-corrections.md).
- E1 (from A1, not published): SSfpl on falling data also needs A = ymax, B = ymin as starts; without them half of the fits failed.
- E2 (new in 1.49.2): the pass for "" was quadratic in columns with many empty cells before the first text; decided once per array and per matrix.
- E3: a vector of nothing but "" stays as it is (labels); a row of it in a matrix of numbers is missing.
- E4: where the scoring cycles, the largest of the likelihood's maxima on a grid.
- E5, E6 (older): aggregate, loglin, loglm, Kenward-Roger ddf with typed arrays. E7 (new): simSlopes with scale() and a level of an unused row. E8 (older): poly contrasts from 21 levels in integers. E10 (older): labels in the place of a sample in brunnerMunzelTest, corTest, cohensD, hedgesG, pairwiseWilcoxTest.
- E9 left: predictArima(fit, 0) stops, as R's; predictAr(fit, 0) stays empty (an existing test).
