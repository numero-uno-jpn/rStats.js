# Changes of block J8

- shirleyWilliamsTest ("boot", two-sided): the p-value depended on the sign of the data; now the same for x and -x.
- poissonTest, two counts with r other than 1: `parameter`, the expected first count, had r on the other time base (`poissonTest([11, 23], { T: [800, 3011], r: 2 })`: 7.974; now 11.798). p, interval and estimate are unchanged.
- mcreg (Passing-Bablok): slopes of -1 up to rounding were counted, so slope and interval changed with the unit (1.0423; now 1.0333 as in whole units); the same for ties of "TS" and "PBequi", points on the line in the cusum test, and the interval of very few points.
- ICC with missing ratings: could stop at a local minimum of the criterion, or miss the limit of no residual variation.
- smoothRoc with a fitted Weibull density: wrong for values far from 0 relative to their spread.
- cohensD (paired): differences equal to `mu` up to rounding give NaN, as in whole units.
- grubbsTest: two ends equally far from the mean give the highest in every unit.
- kappa2: one rater constant gives kappa 0 with the test NaN (z was 0, NaN or -4e-8). icc: perfect agreement gives the bounds 1 and p 0 (were NaN).
- factanal: regression scores of a promax rotation left out the factors' correlations. Rows as integer typed arrays gave truncated scores.
- processCapability: Cpm's interval was too wide away from the target (it covered 100 % for 95 %).
- paretoChart (named form), xtabs (weights): "" was glued on as text or summed as 0; now missing.
- qcc, shewhartRules: a point on the center up to rounding ends a run. qcc, cusum, ewma: newdata may have typed-array rows. cusum, ewma: a warning where a missing value ends the chart.
- quantile types 1 to 3, boxplotStats, cut (number of intervals), mean with trim: a value on a border up to rounding is on it.
- powerCT, ssizeCT with a pilot data set: no error when every control has the event; with RR above 1 the hazard is limited to 1.
- powerAnovaTest, powerTTest: a variance, standard deviation or difference below 0.0125 is solved exactly (could be wrong by a factor of 39).
- epi functions: a whole group size is not rounded up (5 + 16; now 6 + 15); a true difference on the margin in decimals gives Infinity.
- powerStratify, ssizeStratify: the documentation described the entry period wrongly. `timeUnit` is the study length in units of the entry period; below 1 it is an error, as is a `gVec` that does not sum to 1.
- pwrT2nTest, pwr2p2nTest: sizes as strings are an error (they were joined).
