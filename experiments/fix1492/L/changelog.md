### Added
- `powerTransform(x, options)` (car's powerTransform of one variable): the maximum likelihood lambda of the Box-Cox or
  Yeo-Johnson (`family: "yjPower"`) transformation of a sample, continuous and independent of the order of the values,
  with its standard error, Wald interval (`confLevel`), likelihood ratio tests of lambda = 0 and 1 and the
  log-likelihood (claude-code-work #12).
- `yjPower(x, lambda)`: the Yeo-Johnson transformation (car's).
- `naKalman(x, options)`: missing values of a time series filled by Kalman smoothing on a structural model (imputeTS's
  na_kalman), also with missing values at the start (claude-code-work #13).

### Changed
- `boxCoxLambda`: the documentation says that `x` is treated as a time series (both methods depend on the order;
  "loglik" lies on a grid of 0.05) and points to powerTransform for a sample. No values change.
