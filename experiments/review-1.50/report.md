# Independent review of src.diff and earlier-fixes.diff

No high-severity fault. No valid fit was found to be worse than in old.mjs, except in computing time. Scripts are in work/.

## Findings (all reproduced)

### M1 (medium). rq: default walk limit lets tied data block for many seconds
- Where: models/rq.ts:589, `defaultLimits` = max(500, n p); used by rq, the nid/direct refits and the bootstrap.
- Input: n = 400, 12 covariates `Math.floor(R()*4)`, y `Math.floor(R()*6)`, tau 0.1, method "br" (work/misc3.mjs; first run of work/misc.mjs, whose timing block was removed afterwards).
- Obtained: 0.6-15.5 s per fit in misc3 (107-2206 iterations); 18.4 s, 6.5 s, 4.1 s, 4.0 s the slowest in the other run. method "fn" on the same data: 3-20 ms. Optimality of the answers was checked separately (work/rq.mjs).
- old.mjs: an error after about 0.1 s. So new behaviour, an error replaced by a long block. The time is about 5-10 ms per step, not the number of steps alone. By extrapolation (not run) a 200-draw bootstrap on such data would take many minutes to an hour.
- Untied data: n = 3000, p = 20: 3.0 s (old: error after 2.1 s); n = 10000, p = 3: 0.15 s (same as old).
- Likelihood: survey scores with about 10 or more covariates. Suggestion: start br from the fn solution, or fall back to fn after some hundred steps.

### M2 (medium-low). rma: the repair for very precise studies is skipped by its own test in some cases
- Where: models/metaAnalysis.ts, weightedFitCore, `if (k > p && !(tracePNorm > 2 ** -20 * sumWeights && ...))`.
- Cause: the test uses the traces that have already lost their digits. With moderators and a variance ratio of about 1e-12 or less, the rounding garbage in tracePNorm is itself above 2^-20, so projectionByContrasts is not called. In every one of the 288 failing fits of work/rma4.mjs the recomputed trace was above the limit.
- Input: y=[.84,-.66,-.31,-.87,.28,.05,-.7,.74], mods=[[1.13,.82],[2.48,.55],[.09,.02],[-.73,.74],[.24,.8],[-.47,.14],[.43,-.39],[-.82,-.01]], vi=[1e-12,.17,.12,.22,.12,.28,.14,.21], method "DL".
- Obtained: QE 76.84, tau2 6.6e-6, QEp 3.8e-15. Right: QE 26.4926, tau2 0.49227, QEp 7.2e-5 (the value at vi[0] = 1e-7; the limit is smooth). The same class of error was confirmed at 60 digits with mpmath (work/rmacheck.py, e.g. QE 485.49 for 19.762 with ONE precise study and two moderators).
- Frequency, one precise study, 300 fits each (new / old wrong by more than 1%): ratio 1e-12: 4/32, 17/84, 34/131 for 1, 2, 3 moderators; ratio 1e-14: 55/282, 81/298, 97/298. None at 1e-11 or milder, none without moderators.
- old.mjs: same fault, more often. Older fault, incompletely fixed; silent.
- Likelihood: rare (needs a variance 1e12 times below the others). Suggestion: decide from the weights (or from 1 - w_i h_ii), not from the cancelled traces.
- REML tau2 was not affected in this simulation (0 of 6000 off by more than 1e-3).
- Related, SUSPECTED cause: with 2-3 studies of very different tiny variances and p = 3 (ratios to about 1e15) QE is also wrong (5.0e11 for 226.5; reproduced). Besides the test above, `solve` may refuse the matrix M as computationally singular (tol = eps), and projectionByContrasts then returns undefined.

### M3 (medium-low). ets: MAA (also MAN) after an outlier now returns a poor local optimum
- Where: timeseries/ets.ts, the block "Multiplicative errors need positive means".
- Input: 20 values, frequency 4, about 100-115 with y[4] = 5441.36 (work/ets3.mjs), model "MAA", damped false.
- Obtained: loglik -126.307. The likelihood written out by hand reproduces that value and finds, inside the usual bounds, a point with -117.200 (alpha .00185, beta .00079, gamma .974, l 43260, b 136). ets(MNA) gives -117.277.
- Simulation (series of 20 or 32 with one value times 10, 50 or .02 in the first 8): of 105 MAA fits that old refused, 62 are more than 2 below MNA in loglik and 13 more by .3-2; of 26 MAN fits that old refused, 3 are more than 2 below MNN.
- old.mjs: error "no model able to be fitted". Automatic selection chose the better MNA in the case examined, so it matters mainly for an explicitly requested model. No warning is given. Suggestion: also start from the optimum of the model without trend.

### L1 (low). multinom: with decay and an outlier of 1e8 a fit is called converged although the objective is known only to 1e-3..1e-2
- Example: value 7.5703125 reported, 7.5641352 at the optimum (50 digits). Coefficients within .004 standard errors of the optimum in all cases checked. old gave the same inaccurate objective or a worse one, mostly with "did not converge". Without decay all 237 converged fits checked at 50 digits agreed in coefficients and standard errors (1e-3 se).
- The value reported is evaluated in the centred columns, where the penalty cancels. Very unlikely data.

### L2 (low). "Bit for bit" does not hold in two corners
- Exact zeros: for balanced designs with non-integer levels (levels v/10, v*v/7, v+1000.1; n >= 64), cov/cor/corTest give 1e-33..1e-35 where old gave exactly 0 (2508 nonzero against 1682 of 11992 calls), and the reverse. Integer levels: no case in 863 designs. No consequence for p-values.
- Exact ties: the covariance of integers of 26-30 bits lying exactly between two doubles can round the other way (1 case each for old and new in 42529 adversarial data sets; the old one was confirmed as an exact tie with fractions). Neither version rounds ties reliably.

## Slower, not a fault
ets auto 3.0 -> 4.2 s (m = 12, n = 120), about 1.8 times over mixed models; crr +20%.

## Areas checked, no fault found
- **lanes.ts, summary.ts bounds**: derivation of every bound checked by reading (splitSum, cutOf, sumOfCut, splitSquares, splitProducts, over, quickPearson, quickGroups): all are upper bounds, with underflow and n limits covered. mean, sum, variance, cov against exact BigInt values on 42529 adversarial sets (near-ties, n 64..4097): only the tie above. Bound failures: none.
- **old = new bits**: about 690000 calls (mean, variance, sd, sum, rank, median, quantile, skewness, kurtosis, mad, IQR, cummax, trimmed mean, cov, cor, corTest, tTest, onewayTest, wilcoxTest, lm, weighted lm) at lengths 0..2051 around 64 and 512, magnitudes 2^-1074..2^1026, subnormals, signed zero, NaN, Infinity, null, undefined, holes, Float64Array, constant, cancelling and tied data: no difference, including error messages. Further 19820 lm calls (weights, NA, naAction, no intercept, interactions, extreme scales), glm, aov, matrix cov/cor and 12 htest/descriptive functions: no difference.
- **sortNumbers.ts**: read, and covered by the above; no slowdown with ties or skewed data.
- **Data far from 0**: dyadic data and the same data + 2^30 agree to 1e-9 for tTest (all forms), zTest, TukeyHSD, pairwiseTTest, cohensD, tTOST, onewayTest, leveneTest, Tukey/Games-Howell/Dunnett/Scheffe/Tamhane, manova, prcomp, princomp (one score at 1.7e-9), scale, ar (mle to 5e-9). smoothSpline: df and lambda within the flatness of the criterion (old off by up to 100%). Unshifted data: same bits. scheffePostHoc contrasts not summing to 0 correct. manova termSSP, intercept test and no-intercept model: unchanged.
- **coxph**: 3000 small data sets (start, strata, weights, ties efron/breslow/exact) against a brute-force definition of "constant within every risk set": no covariate wrongly NaN, 30 wrong estimates of old now NaN, all other coefficients the same bits. n = 20000 as fast as old. **crr**: 40 new errors, all with a column silent in the risk sets. **coxme**: 250 fits same as old (its new error was not triggered).
- **survfit cluster (earlier fix)**: against the general path (start = 0), 1500 data sets with weights, stype/ctype 1-2: stdErr, stdChaz, seRmean agree. With all rows in one cluster only values that are 0 up to rounding differ. 20000 rows: 0.11 s.
- **minRootModulus (earlier fix)**: 900 polynomials of degree 1-24 against 60-digit roots: worst relative error 2.1e-14. **smoothSpline lambda (earlier fix)**: lambda 0 to 1e300 gives either a finite fit or the error.
- **nls**: 740 fits (4 models, outliers, scales 1e-6 and 1e8, port): no fit lost; 6 newly accepted ones are at the minimum (refits from 12 starts).
- **rq** optimality: 740 data sets, br and fn have the same loss.
- **multinom**: no separated data reported as converged; no valid fit lost.
- **rma** otherwise: tau2, se(tau2), QE against 60 digits for DL, HE, HS, ML, REML, PM, EB; se(tau2) not for HE, HS, SJ. ML/REML tau2 differ by up to 5e-4 relative from the exact root: the old stopping rule.
- **ets** ordinary data: no fit with a lower likelihood than old for the same model (one case differs by the choice damped/undamped); fixed beta 0.95 now fits.
- **holtWinters**: 400 fits same SSE as old. **lda**: differs only at variance ratios near tol, as claimed.

## Not checked, or not decidable here
- Whether the new loess cell rule, lda's n - 1 rule and rma's SJ = 0 are what R does (R not run). The loess rule changes most fits with tied x (3020+188 of 4000); in 188 the interpolated fit is clearly farther from the direct surface than before, once by 0.70 on data with sd about 1 (n = 15, span .3, degree 1).
- The holtWinters guard itself (no data set reached a non-finite SSE) and coxme's new error were only read.
- rmaMv, rmaGlmm, frailty and tt terms, bootTTOST, plinear nls, ets with bounds other than "usual".
