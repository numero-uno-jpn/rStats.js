# Block J8: departures from R

## poissonTest, two counts: `parameter` (error of R; corrects D0387)
R's "expected count1" is n r T1 / (T1 + r T2). Under a rate ratio of r the first count is binomial with probability r T1 / (r T1 + T2), the one R's own p-value uses, so the expected count is n r T1 / (r T1 + T2). They agree for r = 1 or T1 = T2. poisson.test(c(11, 23), T = c(800, 3011), r = 2): R 7.974, rStats.js 11.798.

**New text of D0387**: `poisson.test(c(1e308, 0), r = 2, T = c(1, 1e308))` and `poisson.test(c(1e300, 0), r = 2, T = c(1e-10, 1e308))` (the expected count). R: NaN (with bgrat warnings); 0. rStats.js: 2; 2e-18: n r T1 / (r T1 + T2), from the mantissas of n, r, T1 and T2 with their powers of 2 applied last. The third example (T = c(MIN, MAX), r = MIN) must go: the right value there is 0, as R's.

## shirleyWilliamsTest, two-sided permutation test (error of R)
PMCMRplus uses the upward statistic only: p 0.0705 for x and 0.7628 for -x (experiments/fix1492/J5/02-packages.txt). rStats.js: the larger of the two directions. Replaces J5's note "kept as PMCMRplus". All values equal: NaN (R 0).

## mcreg (mcr; rounding, deliberate)
mcr compares computed slopes with -1 and with each other exactly, so slope, interval and cusum test depend on the unit (01-mcr.txt). rStats.js gives the result of the whole numbers in every unit. Few points: an interval exists where mcr gives -Inf to Inf.

## factanal, promax, regression scores (error of R)
R: z R^-1 L; Thomson's scores are z R^-1 L Phi, Phi = (U' U)^-1 with U = rotmat. R's scores are farther from the factors than Bartlett's (mean squared error 0.437, 0.256; with Phi 0.198; 02-factanal.txt) and are not the unrotated scores turned with the factors. R's scores times Phi are rStats.js's.

## processCapability, Cpm's interval (error of qcc)
qcc's degrees of freedom are n (1 + d^2) / (1 + 2 d^2); the two moments give n (1 + d^2)^2 / (1 + 2 d^2). qcc's 95 % interval covers 100 % at d = 2, rStats.js's 95 %.

## Values on a border up to rounding (deliberate)
- quantile, types 1 to 3: `quantile(1:100, 0.07, type = 1)`: R 8, rStats.js 7 (7/100 is 0.07).
- boxplotStats: a value on the fence is no outlier in any unit; boxplot.stats decides it by rounding for decimals.
- cut with a number of intervals: a value on a computed break belongs to it in every unit.
- mean, trim: `mean(x, trim = 0.29)` of 100 values trims 29 at each end, R 28.
- qcc, shewhartRules: a statistic on the center up to rounding ends a run.
- epi functions: a whole group size up to rounding is not rounded up; a true difference on the margin has the size Infinity (epiR: about 1e33).
(What R gives in these cases follows from its use of the computed doubles; only the cases in the existing fixtures were run.)

## icc, kappa2 (irr)
Raters who agree everywhere: bounds 1 (irr NaN). One rater constant: kappa 0, no test.

## powerCT, ssizeCT with a pilot data set
RR lambda is limited to 1. powerSurvEpi's behaviour there was not run.

## powerAnovaTest, powerTTest (extends D1631)
A variance, standard deviation or difference below 0.0125 is refined to the doubles; R stops at an absolute 1.2e-4. A `tol` given to powerTTest is used as it is.

## powerStratify, ssizeStratify
timeUnit below 1 and gVec not summing to 1 are errors; R returns a number or NaN.

## Warnings R does not give
cusum, ewma: a missing statistic (see warnings.md).
