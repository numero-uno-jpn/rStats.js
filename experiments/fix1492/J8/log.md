# Block J8: log (in time order)

## H5 of block J5: shirleyWilliamsTest, two-sided permutation test
Fixed. The two-sided statistic is the larger of the upward and the downward one, so p is the same for x and -x. All values equal: p NaN (was 0). PMCMRplus takes the upward statistic only. Its values are checked in the tests by test/helpers/shirleyUpward.ts on the same random stream: tests128 (5 comparisons), fuzz1351-tests-htestAmc-swt (known difference).

## poissonTest, expected count (htest6 H7; the owner's decision)
n r T1 / (r T1 + T2). Checked with exact rational arithmetic (BigInt), also at the ends of the doubles. 20000 random calls: p, interval and estimate have the same bits, `parameter` too where r = 1. test/issue223 and issue481: only the values that differ. Known differences, `parameter` only, where r != 1 and T1 != T2: R's fixture and fuzz135-htest #1640, 1641, 1652, 1653, 1655, 1660, 1664, 1671, 1682, 1683, 1692, 1707, 1712, 1716. The "SciPy" fixture has the count from the script that made it (R's formula; SciPy has no such number): checked against that formula, then replaced.

## htest5
- H5-1, H5-2, H5-3, H5-12 mcreg: fixed. 01-mcr.R: mcr's own results depend on the unit in the same way (slope 1.04226745804012 for tenths, 1.03333333333333 for whole numbers). test/helpers/pabaAsComputed.ts reproduces what mcr computes, so each registered difference is checked and not only listed. Seen, left: the cusum test with a slope of exactly 0 (its projection is NaN).
- H5-4, H5-13 ICC with missing ratings: fixed (closed form at a residual variance of 0, several starts). New error, see warnings.md.
- H5-5: no change (decided earlier, experiments/fix1492/B/log.md).
- H5-6 fitted Weibull density: fixed (the likelihood equation of the shape by bisection).
- H5-7 cohensD: mostly fixed by J5; the rest (differences equal to mu) fixed here.
- H5-8 omegaSquared of a table without an intercept: left. The table does not say whether the model has one, so there is no safe remedy.
- H5-9 grubbsTest, H5-10 kappa2, H5-11 icc: fixed. degenerate134c agreement.icc_agree registered (bounds 1 for irr's NaN).

## descriptive
- D1 factanal: fixed. 02-factanal.R: R's scores are z R^-1 L, without Phi. Mean squared error against the simulated factors: R 0.437, with Phi 0.198, Bartlett 0.256. Regression scores must have the smallest. R's comparisons (factanal #16, 17; fuzz1351-gaps-models #629, 682) compare R's scores times Phi. **The checker refused the first version of this script** (`unclass`); it was changed before it ran.
- D2, D3, D4, D5, D7, D8, D9, D12, D13 fixed. No existing comparison with R of D7, D8, D9 or D12 changed.
- D5: the first version took the size of all the data also with a center given, and lost the runs of fuzz1351-descriptive-qcc #4211 and #5408 (values near 1e300, center 0.14). Now the size of the point's own group, and of the data only where the center is computed from them.
- D6 Cpm: fixed; qcc's formula lacks a square. Derivation: the sum of squares about the target is sigma^2 times a noncentral chi-square, mean n (1 + d^2), variance 2 n (1 + 2 d^2). Simulated coverage in the test. R's limits are checked against qcc's formula, then replaced (test/helpers/cpmLimits.ts).
- D10 lowess, default delta: **left**. The result for equally spaced decimals was made equal to R's on purpose in 1.47.0 (experiments/w147/w3/07-lowess-ties.R). Both answers are interpolations of the same quality; `delta: 0` does not depend on the unit.
- D11 hist "FD": left, R's documented rule of 5 digits.
- D14 pretty: left, both are valid histograms and R has the same order of operations.
- D15 cusum, ewma: the values stay NaN as qcc's; a warning is new.

## htest4
- H1, H2, H3, H4, H6, H7, H9 fixed. H3, results divided by the unit (L = 1e-3): betweenVar 67.76 before, 1.7218 now; withinVar 1.5e-7 and 7.8404.
- H5 powerStratify, ssizeStratify: the calculation was right, the text wrong. The event probability under uniform entry over a period A and follow-up to T is 1 - (exp(-l (T - A)) - exp(-l T)) / (l A) (Lachin and Foulkes 1986; Kim and Tsiatis 1990); the function's formula is this with A = 1. **Palta and Amini's paper itself was not found freely readable**, so their own wording is not checked; the identity is checked by numerical integration in the test. timeUnit below 1 is now an error (the formula gives late entrants a negative probability of an event); fuzz1351-tests-power power.stratify #791 and ssize.stratify #828, 840, 842, 845 registered.
- H8 wpCorrelation, rho0 < 0: left. Both answers have the power asked for and the documentation says (0, 1) is searched first, as WebPower.
- H10 null as the whole options object: left. It is an error already, only its text is poor.

## An accident
A backup copy failed (a zsh glob error) and the uncommitted source of descriptive and htest4 was overwritten with HEAD's. All edits had been made by scripts and were replayed from the transcript, each applied once; then committed. Nothing outside those 12 files was touched.

## Checks
- Ordinary data (random, no ties; 1500 calls each, factanal and mcreg 150): the bits of quantile, boxplotStats, cut, mean, hist, lowess, grubbsTest, cohensD, qcc, cusum, ewma, icc, ICC, kappa2, factanal (varimax), epiSssupb, powerTTest and powerAnovaTest are those of the base commit. mcreg: only the cusum test of PaBa differs, in 103 of 18000 calls: with an odd n one point is on the line by construction, and rounding put it on one side (H5-3).
- test/specLocales fails for wilcoxTest, wilcoxTOST and jointTests: texts of other blocks, not of J8.
