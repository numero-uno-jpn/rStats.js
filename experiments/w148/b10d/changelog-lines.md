# B10d changelog lines

## Added
- `stlm` with an `etsModel` whose third letter is not "N" ("AAA", "ZZZ", "MNA") fits the non-seasonal model with forecast 9.1.0's warning, as R (it was an error for "AAA" and a silent non-seasonal fit for "ZZZ").

## Changed
- `autoArima` fits one observed value as forecast 9.1.0 does: ARIMA(0,0,0) with the value as its mean (sigma2 0; it stopped with "Not enough data to proceed."), or without a mean when a missing value follows it. No observed value is still an error.
- `ets` with a model string that is not three characters stops with forecast 9.1.0's message ("`model` must be a three-character string or the output of a previous call to `ets()`.").

## Fixed
- `ocsbTest` lag selection ("AIC", "BIC", "AICc") on short series as forecast 9.1.0: the lags are compared on the common sample, a lag with as many coefficients as rows has the criterion -Inf and is chosen (then its fit stops with "Model did not reach a solution", an error as R's), and AICc no longer leaves out a lag with a non-positive denominator. `nsdiffs(test = "ocsb")` on 10 to 14 values of frequency 4 now gives R's answers (D1555 resolved).
- `ets` with a fixed `alpha` (AAN with alpha 0.3) stopped at a worse point than forecast's (log-likelihood -53.74 against -52.81): the search now also starts from the fit with beta at its lower bound.

## Differences
- D1592 (mjca "adjusted" on a 3-variable table: R stops with "non-conformable arguments"), D1593 (autoArima on a constant series with a missing value after the first observation: R fits a model without a mean); D1555 is now `matched`.

## Warnings (to catalogue in P9)
- "The ETS model must be non-seasonal, ignoring the specified seasonal component." (stlm, an etsModel with a seasonal third letter; src/timeseries/forecastDispatch.ts)
