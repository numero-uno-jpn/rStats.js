# Block J5: departures from R

## Rounding-only differences are ties in the rank tests (deliberate, the owner's decision of 2026-12-23)
wilcoxTest, pairwiseWilcoxTest, wilcoxTOST, flignerTest, quadeTest, ansariTest's exact interval. R ranks the computed differences, deviations and ranges as they are, so its p depends on the unit. R 4.6.2 (01-htest6.txt): fligner.test 3.31562 for integers and 3.50597 for the same data / 10; quade.test 0.77477 and 0.53694; wilcox.test, paired, p 0.033203 and 0.041016. rStats.js gives the first value in both units. `digitsRank: Infinity` gives R's ranks in the three Wilcoxon functions; R's own remedy is digits.rank = 7, which also ties genuinely different values.

## leveneTest, tTest and its relatives, constant up to rounding (deliberate)
Paired differences equal up to the rounding of x and y are "data are essentially constant"; R's t.test gives t = 1.489e14 (mu 0.2: t = -0.537, p 0.608). leveneTest of groups with equal deviations: NaN or Infinity; car gives F from rounding noise.

## Glass's delta, nct and goulet intervals (TOSTER; error of R: confirmed by simulation)
TOSTER multiplies the noncentralities by sqrt(1/n1 + 1/n2) (two samples) or 1/sqrt(n) (paired), right only for equal SDs (paired: correlation 0.5), with n1 + n2 - 2 df (goulet, paired: 2n - 2). tsum_TOST with means 1 and 0, SDs 1 and 3, n 1000 each, glass1: estimate 0.99925, interval [0.3724, 0.5212] (02-packages.txt). rStats.js: [0.8306, 1.1674]; simulated 5% and 95% points 0.833 and 1.170. Coverage: 03-glass-coverage.txt.

## pearsonTest, bootTTOST, shapiroTest: rounding
nortest puts values equal to the mean of decimal data into the class below or above by rounding; TOSTER counts resamples with the observed statistic by rounding; shapiro.test loses digits far from 0 (values of 1e10: W off by 1.35e-8). rStats.js does not.

## propTest, two groups with p given (error of R: against its help page)
prop.test(c(5, 10), c(10, 20), p = c(.5, .5)): X-squared 0.15, p 0.928. The help page: the correction "is used only if it does not exceed the difference between sample and null proportions in absolute value". rStats.js: 0 and 1.

## shirleyWilliamsTest, permutations
PMCMRplus leaves out permutations whose statistic is rounded below the observed one (seed-equal p 0.3275, rStats.js 0.3325).
Kept as PMCMRplus, documented (H5, open): the two-sided permutation test uses the upward statistic only; dose 2: p 0.0705 for x, 0.7628 for -x (02-packages.txt).

## poissonTest, two counts: `parameter` (kept as R, documented)
R's "expected count1" n r T1/(T1 + r T2) is not the expected count for r other than 1 (7.974; the binomial of the test has 11.798).

## Warnings R does not give
bartlettTest, TukeyHSD (constant groups), pairwisePropTest (undefined pair).
