# loessarima: review of the third round (new.mjs), against mid.mjs and old.mjs

| id | file:line | what | status | severity | kind |
|---|---|---|---|---|---|
| L1 | arima.ts `maximise` (1017 ff.), `isOwnFit` (1093) | ML with d + D >= 1 next to a unit root still ends at ar1 = 1 - 1e-10, 3 to 7 log-likelihood units below the maximum; often no warning, se 1e-13. The repair ("the search ended there") holds for d = 0 only | confirmed | high | incomplete (one gapped case new: old right, mid and new wrong) |
| L2 | loess.ts `localFit` / `centredFit` (`isConstant` only for p > 1) | one predictor: 0.3 mixed with 0.1 + 0.2 gives predictions of 1e14, no warning | confirmed | high | surface "interpolate": older; "direct": new (old drawn to 0: 14.5, now -1.6e14); mid = new |
| L3 | arima.ts `cssResiduals` 505, `identifiedInCss` 643 | method CSS, seasonal difference, a missing value: differences whose two values are both observed are thrown away (0 * NaN), sigma2 wrong; the new check assumes they are used, so it lets an undetermined slope through (its starting value, variance Infinity) | confirmed | medium | sigma2: older; the check: incomplete |
| L4 | loess.ts `centredFit` 245 (`isConstant` is unweighted) | two predictors: neighbours at one dose up to 1e-9..1e-7 plus one neighbour of tiny weight at another dose: 1e5 to 1e8 | confirmed | medium | incomplete |
| L5 | arima.ts `diffuse` with kappa = 1e6 | "the likelihood is that of the differences" is not so for d = 2 with D >= 1 and D = 2, period 12, AR from 0.95: off by 0.2 to 7, sigma2 up to 16 % | confirmed | low | incomplete (better than old and mid) |
| L6 | arima.ts `isOwnFit` | which of two stationary points is returned still depends on the level (0 or +100) | confirmed | low | incomplete (A3) |
| L7 | loess.ts, degree 2, doses that vary by 1e-6 to 1e-5 | runs off by 1e9 to 1e11 where old was off by 21 to 1e4: it is the exact least squares fit of a hardly determined square | confirmed numbers, a matter of decision | low | new in 1.49.2 (mid = new) |

All calls: `fnm exec --using=v24.19.0 -- node <file>` in this folder. `dense.mjs` is the independent reference for arima: exact ARMA autocovariances (Yule-Walker system), integrated, the null space of the differencing eliminated from the observed rows, dense Cholesky.

## L1 (a7.mjs, a5.mjs, a6.mjs)
`arima(y, { order: [1,1,0], method: "ML" })`, y the 60 values printed by a7.mjs (49.198, 48.379, ... 136.416):

- new: ar1 0.9999999999998, nobs 59, logLik -96.061, aic 196.12, se 1.2e-13, warnings []
- old, mid: the same ar1, nobs 58, logLik -88.137
- `method: "CSS-ML"` in the same new.mjs: ar1 0.97489, logLik -90.817, aic 185.63, se 0.0234

Right: 0.975, -90.817. The dense likelihood of the differences on a grid has its maximum there; the library's own other method reaches 5.2 units more, and a maximum likelihood estimate cannot have a lower likelihood than another point. So it is an overshoot of BFGS on the atanh scale into a flat region.

More: n = 30, (1,1,0): new 0.9999999995, -49.852; maximum -44.566 at 0.966 (CSS-ML is an error there, "non-stationary AR part from CSS", so ML is what a user has). n = 120, (1,1,0): -183.561 for -178.659 at 0.984. n = 120, (1,2,0): -180.795 for -177.094 at 0.985, se 1.2e-10, no warning. (1,1,1), n = 120: -180.232 for -173.589.

Frequency (a5.mjs; n = 27 differences, AR 0.8, 0.95 or 1, method ML, 60 series a cell): new 0 to 3 of 60 at d = 1 or 2 and up to 5 of 60 at d = 1, D = 1, period 4; d = 0: new 0 of 60, old and mid 1 of 60 (the repair works there). With a missing value every fit is ML, so the default method is hit too.

New in 1.49.2 (`node a4.mjs d21.json 100`, case 907: (1,2,0), n = 29, the first four values missing): old ar1 0.97011, dense -30.99; mid and new ar1 1, reported -32.751, se 2e-7, no warning. Case 171 ((1,1,1)(0,0,1)12, first four missing): new ar1 1, logLik -45.683, variances 0, 1.8e-5, 3.2e-5; the point ar1 0.9456, ma1 -0.0269, sma1 0.1552 has -41.408.

## L2 (f12.mjs, l7.mjs)
x = 0.1, 0.2, ..., 0.7, six values each, y = 20 + 30 x + noise below 0.4; the second x has 0.1 + 0.2 = 0.30000000000000004 for three of the six 0.3 (and the like). `predictLoess(loess(x, y, { span: 0.3, degree: 1 }), [0.25, 0.29, 0.32, 0.35])`

- exact doses: 27.5, 28.916, 29.312, 30.5
- the other: 9.76e13, 6.3e13, -1.0e14, -9.8e13 (old, mid and new, default surface), no warning
- surface "direct" at 0.29 and 0.32: old 14.5, 14.5; mid, new 7.8e13, -1.56e14; with exact doses 29, 29

Right: 29 and near it. A change of a predictor by 5.6e-17 must not change the answer, and the data lie on 20 + 30 x. Also with degree 2 (the default) and span 0.3 or 0.4: 180 of 240 predictions off (l7.mjs); not from span 0.5. In 1e-9 units of spread: l6.mjs, p = 1. Cause: the slope of a cluster 1e-17 wide. `isConstant` compares with the distance from x0 and is asked only for p > 1; at a vertex inside the cluster that distance is 1e-17 too, so the comparison has to be with the range of the predictor.

## L3 (c3.mjs, c1.mjs)
y = 5,9,2,7,6,11,3,9,8,NaN,5,10,8,14,6,13,11,15,9,14,12,18,10,16; `arima(y, { order: [0,0,0], seasonal: { order: [0,1,0], period: 4 }, method: "CSS" })`

- old, mid, new: sigma2 3.9333, residuals NaN at positions 10 to 14 (1-based)
- right: 3.5556. A model without ARMA terms has the differences y_t - y_(t-4) as residuals; 18 of them have both values (all but t = 10 and 14), their mean square is 64/18. Position 11 is 5 - 3 = 2, not NaN. Line 505 multiplies y_(t-1..t-3) by delta = 0, and 0 * NaN is NaN.
- with `xreg: [x]`, x = 1 from position 11 on: mid and new return 1.32275 with the variance Infinity (method ML: 1.2857, 0.943). The differences at 11, 12 and 13 determine it. `identifiedInCss` leaves out the lags with delta 0, `cssResiduals` does not. 14 of 2500 random models reach this; in none was the new error thrown where the coefficient is determined (1703 determined, all fitted).

## L4 (l5.mjs, l6.mjs)
Doses 1, 2, 3, each off by up to 1e-9, a second predictor uniform on 0..10, y = 20 + a + 3 dose + noise 0.4, `{ span: 0.25, degree: 1 }`, case r = 2, point (8, 1.3): old 15.4, mid and new 229601; right about 31.9 (exact doses: 32). Seven neighbours at 1 +- 1e-9 and one at dose 2 of weight 2.75e-16. `isConstant` sees the one at 2, so the dose is no constant; in the weighted, centred basis its column is the noise of 1e-9, which the scaling to a unit diagonal makes 1. Degree 2: 4.0e7. Of 300 points (l6.mjs, span 0.4, two doses): 5 off by more than 10 at 1e-9, 26 at 1e-7 (up to 3.6e6), none with exact doses.

## L5 (a2.mjs, k1.mjs)
Fixed parameters, (1,2,0)(0,2,0)12, n = 66, ar1 0.95: new differs from the dense likelihood by up to 3.6 (4 series), at 0.99 by 7.3; (1,2,0)(0,1,0)12 at 0.95 by 0.26 (-53.670, sigma2 0.8127; dense -53.410, 0.7980). With `kappa: 1e9` new gives -53.4106 and 0.79808, so it is the finite prior beside large variances. Case 112 of d21.json: sigma2 0.5918, that of the differences at the same coefficients 0.5099. (0,...) models agree to 1e-8.

## L6
Case 725 of d21.json, (1,1,1)(0,0,1)2 with a regressor, n = 28, last four missing: y gives ar1 0.7227, logLik -27.554 and negative variances (a saddle, with the warning); y + 100 gives ar1 0.99984, logLik -27.084. mid the same.

## L7 (l4.mjs)
Two predictors, span 0.25, doses off by up to 1e-6, point at dose 1.1, degree 2: largest error old 21, new 2.2e11 (exact weighted least squares: 2.2e11). At 1e-5: 1.4e4 and 2.2e9. The fit is the exact one, so rule (a) holds and rule "(b) does not run off" does not.

## Tested without a fault
- loess, `shortestFit` and `centredFit`: 700 random designs, one to four predictors, degree 0 to 2, parametric, dropSquare, normalize, zero weights, duplicated points: 3833 points with a well conditioned design equal an independent QR fit to 1e-6, standard errors too; no point off by more than 200 (mid: 40); invariance to shift and unit of y and every predictor and to row order, 0 of 5600 (mid 48).
- 400 fits with the symmetric and gaussian family: enp, trace, s, two.delta, anovaLoess the same after shift, units and row order, but for F of two equal fits (0/0) and one saturated symmetric fit (n = 12 for 15 coefficients, robustness weights from rounding: 0.6 of 68; low, not pursued).
- arima: about 3000 random models, d and D 0 to 2, periods 2 to 12, gaps at the start, inside, long, at the end, levels 0 to 1e6, regressors: nobs always that of the reference; logLik, sigma2 right but for L1 and L5; aic consistent. d = 0 near a unit root is now the exact stationary likelihood.
- kappa given: from 1e6 on nobs 64, below 65 for (0,2,0)(0,1,0)4 (logLik -69.39 and -74.45 at 1e6 and 999999): as documented.
- forecasts of a season never observed (d, D, period 4 and 12, levels 0, 3000, 1e6): follow the level; the other seasons unchanged; the se says it is not determined (1300 up).
- autoArima (exhaustive, few series): no comparison of different nobs seen, no worse choice than the candidates allowed.
- the `arguments` hunks (all other files): 48 functions with 6 wrong second arguments, the same result or message as mid.

## Not reached
autoArima with approximation and gaps, stepwise paths; arima0; Box-Cox and drift in forecastArima with gaps; loess timing for large n.
