# Block M3 (K7, K8, K9, K13, K15 of experiments/fix1492/K/findings.md), in order of time

- K7 fixed (lmerAnova.ts, lmerHypotheses.ts). Also wrong for an offset that is NaN, without weights. Types II and III,
  Kenward-Roger, emmeans, jointTests and glmerAnova were already right (compared with the data without the row).
- K8 fixed (arima.ts). The error came from the refit inside the invertible region: the reflected seasonal MA is within
  the gradient step of -1, outside which the objective is Infinity. Only where that throws, the free MA blocks are
  searched by partial autocorrelations. "0.04 below R at + 45000" is not a fault: R's prior (T8), ours is the fit at 0.
- K13 fixed (forecastArima.ts, arima.ts: FAR_LEVEL). First ratio 1000 for every model failed for a seasonal difference
  (12 residuals of the past levels, ratio of sigma2 1.35): now 1000 / sqrt(number of lags).
- K9 fixed (nls.ts). Two causes: the square of the derivative by b3 = 1e-220 overflowed, so no nuisance step was taken;
  and lrc and pwr of SSweibull are correlated 0.98, so a start from the last point was lost. First version of the
  second search (moved starts) gave 3 wrong finite limits of 63 gained (a ridge of lower objective): now the unmoved
  start must not end lower. All 60 gained limits were checked by 60 refits each with the parameter fixed (scratch).
  b3 of SSgompertz at x * 0.001 stays NaN with a warning (its variance underflows).
- K15 fixed (glmer.ts): X is fitted on a basis where a column is below 1e-4 outside the ones before it, also without a
  random slope. Open: confintGlmer "profile" at x + 2.46e6 still stops ("pwrssUpdate did not converge"; Wald is right);
  emmeans' SE there differ by 2e-5; at x + 1e8 the column is dropped as aliased (as before, R's rank rule).
- Failures of docExamples (naKalman, powerTransform) and fix1492-args-strings (naKalman) are there at ee0eb6de3 too.
