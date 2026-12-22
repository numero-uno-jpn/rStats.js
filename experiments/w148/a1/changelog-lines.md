# A1 (照合の残り) の CHANGELOG の行 (英語)

## Added

- The comparisons with forecast use forecast 9.1.0 (CRAN, 2026-12-10): the forecast fixtures (ets, forecastSimple,
  autoArima, stl, options134, degenerate134, degenerate134c, sizeedge and the timeseries and na areas of the randomized
  comparisons) are made on the image rstats-oracle-amd64:4.6.2-w147b; `scripts/oracle.sh` reads an oracle's own image
  from a line `# oracle-image: <image>`.

## Changed

- forecast 9.1.0's wording of its messages, which rStats.js gives: "Specified `alpha` value is less than the minimum,
  setting `alpha = 0.01`." (and the maximum), "Seasonality is not supported for data with frequency less than 1,
  ignoring it.", "Seasonal models are not supported for data with frequency greater than 24, fitting a non-seasonal
  model. Try `stlf()` for seasonal forecasts.", "Variance is negative, proceeding with horizon `h = 1`. Try
  `varestimator = "bartlett"`.", "More than one seasonal difference is not recommended. ...", "Three or more differences
  are not recommended. ...", Guerrero's "(`lambda`)", and the final periods of "Not enough data to use damping.",
  "Damped Holt's method requires optimal initialization."; the errors "Forbidden model combination.", "Can't fit a
  seasonal model to non-seasonal data.", "`h` must be positive.", "`x` must be a seasonal time series." (nsdiffs,
  ocsbTest, seasonaldummy), "`y` must be a seasonal time series." (stlm, stlf), "`K` must not be greater than half the
  seasonal period.", "Variance of DM statistic is zero.", "At least two observations are required to estimate the
  trend.", "Non-seasonal data can't be modelled using a seasonal factor.", "`nmse` must be between 1 and 30.", "`fvar`
  must be provided when `biasadj = TRUE`.", "`h` can't be longer than the number of forecast errors.", "`h` must be a
  positive integer." (dmTest), "`alpha` must be between 0 and 1." (croston), "Not enough data to proceed." (autoArima).
- `croston`'s fitted values are missing (NaN) up to and including the first demand, as forecast 9.1.0's (0 before).

## Fixed

- `ets` with missing values and multiplicative errors: the log-likelihood counts log|mu| at the missing times, as R's
  (it already counted them in n of the sum-of-squares term); before, the criteria of multiplicative models were not
  R's and the choice between additive and multiplicative models depended on the scale of the series (D1557).
- `mjca` with `lambda` "adjusted" and `subsetcat`: the total inertia is Q/(Q-1) times the subset Burt matrix's inertia
  less that of its diagonal blocks, as the ca package's ((J_sub - Q_sub)/Q^2 was right only for whole variables).
- `tobit` keeps its inner survreg fit's numeric state, so that `survregPredict` (se.fit) and the dfbeta residuals of a
  covariate near 1e+-300 are accurate (they were NaN or wrong); `autoArima` keeps the chosen fit's scaled fit (its
  forecast intervals were infinite or wrong for a series times 2^+-1000); `arima0` fits a series beyond 2^+-30 divided by
  a power of two (its forecasts moved by up to 1e-3 and its standard errors were infinite at 2^+-1000).

- `trimfill` stopped by `maxiter` before the number of missing studies settles mirrors the filled studies about the
  last iteration's estimate, as meta's `n.iter.max` (it re-estimated after the last update of k0).
- `emmeans` (and `refGrid`, `emmipData`) with `regrid`, `biasAdjust` and `sigma` in the same call: a given sigma is kept
  for the summaries where the regrid made no bias adjustment (an ordinal grid's latent mode: the summary adjusts, as
  R's; it warned "Bias adjustment skipped: No valid 'sigma' provided"), and a regrid that adjusted is not adjusted
  again in the summaries (R's is: D1560).
- `rqSummary` with `se: "rank"` on a response fitted exactly by every row with one residual degree of freedom: the
  estimates as both endpoints, as quantreg's (it stopped with "rank inversion: no feasible restricted basis at the
  estimate"; D1553).

## Differences

- New: D1555 (forecast 9.1.0's ocsb.test stops on a short series with lag selection, r-fails), D1556 (auto.arima's
  CSS-ML candidate fit stopping at a saddle point, LakeHuron's ARIMA(1,1,1), r-inaccurate), D1557 (ets's
  multiplicative log-likelihood with missing values, now as R's, matched), D1558 (mjca's indicator subset analysis mixes
  the full analysis's singular values with the subset's rows, r-bug suspected), D1559 (mjca's Burt subset rows without
  the subset's centring, r-bug suspected), D1560 (emmeans adjusts twice with regrid, bias.adjust and sigma, r-bug
  suspected), D1561 (clm's convergence messages on aliased fits, note), D1562 (R's gamma, lgamma, pgamma, qgamma at hard
  points, r-inaccurate). D0135's verdict confirmed (psych's minres stops above its objective's minimum); D1553 matched;
  D1549 extended to the ordinal probability modes; D0079 (R-devel's new exact intervals with ties: not followed yet).
- forecast 9.1.0 agrees with rStats.js where 9.0.2 did not: croston's forecast and easter (D0805; R009, R040), meanf
  (D0807; R014), dm.test with a missing end (D1442) and two differences (D1257), stlm's bias adjustment (D1247), the
  OCSB lag selection (D0804; R007), auto.arima's stepwise search (D0803), the ets forecasts and amse of D0801 (now
  compared), ses on constant series (D0814); D0957 (no warning in 9.1.0), D1242 ("No model could be fitted.").

## Warnings (to catalogue in P9)

(one line each: the text, the function and condition, the src file)

- No new warning. The English texts of the catalogue entries below changed to forecast 9.1.0's (src/format/warnings/en.ts
  and src/format/warningCatalog.ts, with their patterns; the 7 other languages keep their translations by ID: to be
  checked against the new wording): timeseries.dm.negative-variance, timeseries.auto-arima.guerrero-positive,
  timeseries.auto-arima.multiple-seasonal-differences, timeseries.auto-arima.excessive-differences,
  timeseries.auto-arima.alpha-below-minimum, timeseries.auto-arima.alpha-above-maximum, timeseries.ets.frequency-too-high,
  timeseries.ets.not-enough-data-for-damping, timeseries.holt.damped-requires-optimal-init,
  timeseries.nsdiffs.frequency-too-low (src/timeseries/forecastUtils.ts, autoArima.ts, forecastArima.ts, ets.ts,
  forecastSimple.ts, stl.ts). The warning ledgers experiments/w147/warnings-inventory.json,
  experiments/w147/a/warning-source-classification.json and warning-catalog-supplement.json carry the new texts.
