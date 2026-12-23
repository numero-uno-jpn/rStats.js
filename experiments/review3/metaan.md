# metaan: metaAnalysis, influenceMeasures, lmInfluence, coeftest, sandwich, estimable

| id | place (lib/src/models/) | finding | status | severity | age |
|---|---|---|---|---|---|
| M1 | metaAnalysis.ts weightedFit 373-382, weightedFitCore 490-499, userWeightedFit | `rma` (and regtest, predictRma, confintRma built on it) stops with "Model matrix is not full rank." for a moderator in large units (population 5e5 to 6.7e7) or year + year^2; units change the outcome | confirmed | medium (wrong error, common data) | older |
| M2 | metaAnalysis.ts tauEstimate 765-791 | ML (rarely REML) returns a local maximum, often tau2 = 0, where the likelihood has a much higher one; no warning. The new largestMaximum runs only when the iteration runs out | confirmed | medium (few small studies) | older; the 1.49.2 fix leaves the sibling |
| M3 | metaAnalysis.ts predictRma 1813-1828 | after "Redundant predictors dropped", a newmods row with the original columns can have p entries and its first value is taken as the intercept's 1 | confirmed | medium | older |
| M4 | estimable.ts 61-68 | the "not estimable" warning disappears when another predictor has large units | confirmed | medium | older |
| M5 | sandwich.ts 577-596 (V = A M A) | vcovHC and vcovCL lose digits as (common value / spread)^2 of a covariate | confirmed | low to medium | older |
| M6 | metaAnalysis.ts rma 448, 1507-1527, 1562 | intercept: false with an own column of 1: recognised only as the first column, so QM, QMp, m and R2 depend on the column order | confirmed | low to medium | older |
| M7 | metaAnalysis.ts linearRegression 2014 | regtest model "lm" of a fit with a moderator of large common value loses digits, then a singular error (model "rma" does not) | confirmed | low | older |
| M8 | metaAnalysis.ts 503 | identical estimates and no intercept: QE set to 0 although the residuals are not 0; tau2 of DL and PM 0 | confirmed | low | older |
| M9 | lmInfluence.ts 134, influenceMeasures.ts 136 | an exact line with one wrong value: sigma(i) = 0 gives NaN, Infinity or a finite number for that row as rounding falls; NaN is flagged `null` | confirmed | low | older |

"older": the code is unchanged in the diff; M1, M2, M3, M6 and M8 were also run on lib/old.mjs with the same result.

## Evidence (scripts a.mjs to j.mjs in this folder)

M1 (f.mjs). y = 5 estimates, mods x = [1.2e6, 3.4e6, 5e5, 8.1e6, 6.7e7]: `rma` errors; with x / 10, x / 100 and x / 1e6 QM = 15.7979439577319, and `rmaMv` on the raw x gives the same 15.7979439577319. A change of unit cannot change the rank. b.mjs: k = 14, [year, year^2] errors, [year - 1950, (year - 1950)^2] gives QM 3.29389584442 and the two span the same space. Also regtest with predictor "ni" at ni near 1e8 ("ni" / 1e4 gives z 0.520). Cause: X'WX is formed in the given units and solve() refuses a reciprocal condition below eps; columns are scaled only beyond 2^+-200 and shifted only when the first value exceeds 1024 ranges. Dividing each column by its powerOfTwoScale, and centring when there is an intercept, would remove it.

M2 (c.mjs, f.mjs). y = [0.17023794760393351, 0.14434270274355193, -0.023182466300334503, 0.23223790260190771, -0.38653267654698487], v = [0.09072543651313722, 0.10117420469101349, 0.20761804550948662, 0.0375056460907155, 0.0008851935443619762], method "ML": tau2 0, estimate -0.3615 (se 0.0291). The log-likelihood from its definition: 0.1359 at tau2 = 0, 3.4617 at 0.0562. With tau2Init 0.05 the same function gives tau2 0.05933, estimate -0.0476 (se 0.1515). ML is by definition the larger. metagen(methodTau "ML") gives the same local one, and confintRma "PL" follows the fit: [0, 1.903] against [0.0072, 0.396] from the maximum. Of 1500 random sets of 3 to 7 studies each: ML 14 (with a moderator 8 of another 1500), REML 1 (0 of 1500) are more than 0.001 below the grid maximum (largest 3.3). metafor may do the same (same start and steps); not known. docs D0806 covers the stopping rule, not this.

M3 (h.mjs). mods [x, 2x] (second dropped, warned), newmods [[5, 10]]: 10.822 = 5 b0 + 10 b1; the model with x alone at 5 gives 5.1137, and the row describes the same point. mods [x, 2x, q], newmods [[5, 10, 3]]: 10.673 against 5.102. The vector [5, 10] gives two predictions. rmaMv/predictRmaMv the same (10.822). A row of p entries whose first is not 1 should be an error with an intercept, or the dropped columns should be removed.

M4 (h.mjs). lm on [a, 2a, q c], predict at (1, 5, 3c), which breaks b = 2a: nonEstimable [0] for c = 1, 1e3, 1e7; none, and no warning, for c = 1e8 and 1e9, with the same prediction 1.1651. Estimability does not depend on units (the null vector is (2, -1, 0) for every c). glmPredict the same. The test |x n| > tol |x| |n| uses the norm of the whole row; the columns where n is 0 should not count, or columns should be scaled. R's documented test has the same form, so R probably does the same (not run).

M5 (d.mjs, n = 40, weighted lm). Standard error of the slope for x, x + 2000, x + 1e6: HC0 0.480836421, 0.480836420, 0.48077895; the slope's variance cannot change with the origin, and type "const" stays 0.31571609 (1e-10). glm (binomial), x + 1e7: HC0 0.5547 for 0.5480, two-way clusters 0.311 for 0.375. Years are safe (1e-9). Forming V from Q (R^-1 Q' ...) instead of A M A avoids it.

M6 (j.mjs, i.mjs). Same model, columns (1, x, q) and (x, 1, q), intercept: false: QM tests 2 coefficients in the first and 3 in the second, and R2 of EE is 0 in the second. For 8 studies: QM 5.53 (p 0.063) against 31.78 (p 5.8e-7), R2 of EE 77.2 against 0. metafor is said to look for the intercept in any column (from memory, not checked). The fits (coefficients, tau2, QE) are the same.

M7 (b.mjs, h.mjs). regtest(rma(y, v, {mods: q + h}), {model: "lm"}).zval: 0.09252259 (h = 0), 0.09253107 (1e6), 0.09608601 (2e7), "computationally singular" (1e8). The predictor's coefficient does not depend on h.

M8 (a.mjs, h.mjs). rma([.5,.5,.5,.5], [.1,.1,.1,.1], {method: "EE", intercept: false, mods: [1,2,3,4]}): QE 0, p 1. b = 1/6, residuals 1/3, 1/6, 0, -1/6, so QE = 10 (1/9 + 1/36 + 1/36) = 1.6667 (lm's weighted residual sum of squares: 1.6667; and 1.66666666 with the last y + 1e-9). With v = 0.01 and DL tau2 0 for 0.04556.

M9 (h.mjs). x = 1..8, y = 2x with y[4] = 80: lmRstudent Infinity, sigma 0; y = 0.1x + 0.3 with one value + 5: 2.5e8 and sigma 1.9e-8. Over 774 such cases: NaN 278, Infinity 205, finite 291. The fit without the row is exact, so sigma(i) = 0 and the studentized residual is infinite. R computes from the same formula and probably varies likewise (not run).

## Read and tested without a fault
- All six files read completely; every hunk of metaan.diff.
- rma: row and column permutation, factor reference level, moderator origin (+1e6, +1e9), extreme scale of y (1e+-70), weights = 1/(v + tau2) against the default, user weight 0 against the study removed (EE), knha, 9 estimators, k = 1 and 2, typed-array moderators, all grid checks of the REML/ML maximum except M2.
- confintRma QP: Q at the upper bound is the 2.5 % quantile; PL and QP under a shift of the moderator; GENQ with 1/v equals DL.
- predictRma: the new predictionSe with and without weights and knha, shifts 0 / 1e4 / 1e7.
- escalc: RR, OR, RD, PETO, MD, SMD, PLO, PLN, PR, IRR, IRD with each `to`, new errors and recoding.
- New kind errors: rmaMh and rmaGlmm fits were an internal TypeError before, nothing valid lost.
- vcovHC HC0/HC3 and vcovCL (one and two way, HC0 to HC3): against the definition (lm, Gamma log and inverse, poisson, gaussian), HC3 = delete-one and delete-one-cluster jackknife, weight 0 and missing rows against rows removed, units of a covariate.
- lmInfluence: coefficients and sigma against refits without each row (1e-15); weight 0 and missing rows against removal (lm, glm).
- Known and documented, not counted: REML and ML of rma change by 0.4 % of tau2 with the unit of y (absolute threshold, D0806); `fix: true` of vcovCL depends on units (in the notes of vcovCL).

## Not reached
- glm influence measures against a one-step refit; negative binomial fits; vcovCL multi0; omega with extreme data; `sandwich: false`; escalc drop00 and IRLN values; confint type "HT" values; rlm fits given to the lm functions; naAction "exclude" padding; format of the results. No comparison with R was possible.
