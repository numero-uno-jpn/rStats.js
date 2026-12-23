# Q13: the findings O1 to O8 of review4, round 4

## O1, BCa of mcreg
Rule: a resample equal to the estimate up to rounding is neither below nor above it. Where two or more pairs of points have the slope next to the estimate (ties in the data), such resamples count half as below it and are set to the estimate for the quantiles; otherwise they are the few exact repeats that mcr counts as not below, and that count is kept. All resamples equal: the bias correction is 0.
- First design (half for ties everywhere): changed ordinary continuous data (an odd number of slopes gives the estimate back in some resamples), so it is limited to data with tied slopes.
- bca.mjs, 199 resamples, n 15 and 30, coverage of the slope now / 1.49.1: whole numbers PaBa .968/.934, PBequi .977/.911, TS .942/.899; tenths .954/.954, .951/.951, .942/.945 (one set of 346); continuous .96/.96, .954/.951, .916/.916; Deming and LinReg identical. Intercept, whole numbers: .954/.905, .960/.922, .948/.916. Intervals without the estimate, whole numbers: 0/24, 0/28, 0/27.
- Bits: on continuous data about 10 % of the BCa intervals of PaBa, TS and PBequi (106 of 1038) differ from 1.49.1, which counted a resample equal to the estimate as below it or not by the last bit of its rounding. The code just before this block has the same bits as now (0 of 300 differ). An interval that does not depend on the unit cannot keep those bits. Deming and LinReg: identical.
- Other BCa and percentile intervals: mediate has the only other BCa; same rule for draws equal to their mean (64 eps), and an acceleration of 0 where all draws are equal (NaN limits before). bootTTOST has studentized, basic and percentile intervals, without a count of the draws below the estimate: nothing to repair.

## O2, O6, the effect of a mediator or a treatment
Rule (src/causal/effectOf.ts): the effect is the change of the prediction of the fitted function when the term m rises by one unit through one column of the data (its carrier), all other columns of the data held; it must be the same number for every row and every value. The carriers of m are tried in order: the columns in which m increases (M of I(M - pre)), then the others. Terms that change in proportion with m are counted in (M beside I(M - pre); I(C - M) beside M), with their covariances. A change that differs with a column which m does not read is an interaction: refused. A change that differs only with the columns that m reads (a ratio, I(w/h^2), and h beside it) leaves the coefficient itself as the effect if m can change while the other terms stay, else it is refused. Only the space of the columns counts, so no spelling or order does.
- First design (the terms that share a column with m, as before, with more cases): gave another answer for each spelling again; given up.
- Second design (one carrier, without proportions): right for the reviewer's pairs, but refused M beside I(M - pre), which 1.49.1 answered.
- ca1 of the reviewer again: no model with a single slope that 1.49.1 answered is refused by sobelTest, and every answer with a single slope is the true one.
- bits.mjs: 12636 calls with ordinary models, 0 differences from 1.49.1 (sobelTest, mediationMonteCarlo, moderatedMediation, simSlopes with its Johnson-Neyman interval). n = 20000 with 19 columns: 0.5 s (0 before).

## O7, simSlopes and johnsonNeyman
Rule: the same definition, with the moderator set to its value. Products of the predictor's own column with other variables, and of other levels of its factor, stay with the caller, which holds those variables at their means. An aliased predictor or interaction is answered where it is a combination of the estimated columns as functions of the data (judged on moved data, so x:z with z constant, or near 1e8 with a spread of 1, is not one), else refused. The usual path, and its bits, stays where nothing else changes with the predictor.
- First version refused factor(X)1:C and scale(M):X (test p7-causal): the products of the own column were taken for dependence on the predictor itself.
- I(x - c) * z + x: 0.4974, 0.4815, 0.4656 in every order (-0.0006, -0.0165, -0.0325 before in one, an error in another).

## O3, callbacks
Rule: a call f(value, key, container) as from Array, Map and Set. A Set passes the value twice, so f(x, x, set) with x an array or number is an error for functions with a second sample, not a test of x against itself; functions of one argument run. callbacks.mjs goes through every export with the three kinds; callbacks.out lists what is left: functions whose second or third number is a parameter of their own (dbinom, pf, quantile with a Map's key), as in R's positional calls.

## O4, O5, powerPropTest
Rule: every root in [0, 1] of the side asked for is found; without one, a root on the other side of the known proportion is returned with R's warning; without any, a RangeError.
- test/powerStats.test.ts, case 52, expects no warning (R gives none) where p1 lies above p2. O5 asks for the warning. The test is not edited and fails.
- test/fuzz1351-tests-Bpower.test.ts: six cases with p1 = 0 and the power given, an error in R (f(lower) is NA) and here before, now have their root in [0, 1]; the power at each of four such roots is the one asked for. They are not in the test's list of known differences; the list is not edited and the test fails.

## O8, analytical intervals of PBequi and TS on whole numbers: kept, documented
mcr-whole.R, .out: mcr's limits of the slope are those of now (PBequi 0.8333 and 1.1667, TS 0.9 and 1.1; 1.49.1 had 0.75 and 1.25 for PBequi), in whole numbers and in tenths. mcr's standard error of the intercept is NaN there: Kendall's tau_b of residuals that are all tied is 0/0. rStats.js gives -Infinity and Infinity with a warning, in every unit; mcr in tenths has numbers made by rounding.
- Tried: tau_b = 0 for such a group. The intercept then has finite limits, but it contradicts mcr's NaN in the fixture mcregEqui (#31), and in a run of 10127 samples a set (sd 0.5) it covered less: PBequi .915, TS .872 (nominal .95). Taken back.
- analytic.mjs, .out: finite intervals only. Whole numbers with sd 0.5: PBequi .930 (1.49.1 .954), TS .890 (.933); with sd 1.5 and 4 at most .010 below 1.49.1. Continuous data: identical. The smaller coverage is that of the definition, and mcr has the same limits for the three data sets compared; the text of mcreg now advises bootstrap or jackknife for such data.
