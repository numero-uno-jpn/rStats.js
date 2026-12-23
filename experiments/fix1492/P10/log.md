# Block P10 (TS1 to TS12 of experiments/review4/timeseries.md), in order of time

Scripts: bundle.sh, util.mjs, items.mjs (the calls of the review), same.mjs (ordinary series against another build), levels.mjs (random search over levels and origins),
conditioning.mjs (direct Gaussian conditioning, nested models), loess.mjs. results.txt: before and after.

- First version: the filter always on the series and regressors less the part the differencing removes (removedParts: the
  solution of the difference equation through the first rows that determine it; an identity for the likelihood of the
  differences). Right everywhere, but R's fixtures were missed: USAccDeaths airline 7e-5 in a coefficient, LakeHuron
  (1,1,1) with drift 4e-5, log AirPassengers 8e-6 (tolerance 5e-6), the airline model at + 2000 to + 5000 (K8 of M3) 7e-4
  to 1e-3, the trace of auto.arima for LakeHuron 8e-4 in the AICc; R's own first residuals are the level / 1000. So a limit
  had to stay.
- Second version: the fit without levels first; at its maximum the log-likelihood with the levels in (R's) is compared, and
  only within the limit is R's maximum taken (searched from there). Limit 0.02, then 0.01. A difference in the
  log-likelihood alone let (0,1,1) at + 1e6 through (0.005): the old limit of 1e4 steps stays beside it.
- Third: TS7 stayed (slope 0.0014 for 0.00029, SE 0.107 for 0.018): at a slope near 0 the origin does not matter, at any
  other it does, so the comparison is also made 3 standard errors to each side of every slope.
- Fourth (kept): the second version reached R's maximum from another start, so ordinary results moved in the seventh digit
  (demo ts-auto-arima 2e-7, ts-accuracy-cv 5e-6 for a tolerance of 1e-6; a model of USAccDeaths' full search 1.55 in the
  AICc). Now R's fit is made first as in 1.49.2 and kept if the level does not matter at its estimates nor at those without
  the level found from them; else the fit without the level starts again from the beginning. same.mjs: 122 of 122 ordinary
  series equal 1.49.2 to the last bit. Cost: autoArima takes 10 to 40 % longer on 72 monthly values.
- TS11: the residuals of the past levels are R's up to 1 % of the sum of squares, so the jump is at most 1 %.
- A constant series after the differencing has an unbounded likelihood without levels: it stays with R's prior (D1234).
- TS4: a missing value at a lag of coefficient 0 no longer blanks a difference; with gaps the starting regression, the
  scales and the basis come from the innovations of the filter without ARMA terms (every value used).
- TS5: the regressors with a fixed coefficient are taken off the series before the starting regression.
- TS3: drift = seasonal difference / period. TS12: the error of the regressors is passed on; not at d = 0, where models
  without a mean are determined and one is chosen. TS9: also in ses, holt, hw, thetaf, stlf, forecastStlm. TS10 as arima.
- TS8: cause as the review supposed, and two more: a point at the distance h with a weight of 1e-45 from rounding (now 0),
  and the rounding of the weighted mean beside weights of 1e-16 (value weights now add up to 1). First version (lower
  degree only) left 1 of 400 sets shifted; now 0 of 400. In p2.mjs of the review 5 of about 8000 fits still move by more
  than 1e-3 (643 before): not looked into. 8 of 400 sets have a fit more than 5 from its y at level 0 too: few points
  left beside the outlier, not a matter of the level.
- "Below another start" in the first run of levels.mjs (6 of 150, the same in 1.49.2) is no fault of the search: next to a
  unit root R's rule leaves out values of prediction variance 1e4 and more, so the two likelihoods have different numbers
  of terms (nobs 38 and 37). The script compares equal nobs only.
- No R was run.
