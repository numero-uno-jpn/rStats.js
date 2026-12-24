# Review of timeseries.diff (1.49.2)

Run a script with `fnm exec --using=v24.19.0 -- node <file>` in this folder. `repro.mjs` (output `repro.txt`) holds TS1-TS4.

| id | place | fault | status | severity | kind |
|---|---|---|---|---|---|
| TS1 | arima.ts:552 `differenced`, 787 `farLevel` | One missing value blanks all lags of the difference, also those of coefficient 0. A monthly series with a gap in each year has no "step" left, the far-level rule is never true, and forecastArima's sigma2 grows with the level (1.13 -> 594 at +45000) | confirmed | high | incomplete repair (K13, T8) |
| TS2 | arima.ts:787 | The far-level rule looks at the residual series of the STARTING coefficients. With a date regressor the final coefficients give another level: sigma2 4.29 for 1.23 | confirmed | high | incomplete repair (K13) |
| TS3 | autoArima.ts:279 | Exact seasonal pattern with a yearly step: the drift is given the seasonal difference (2 per YEAR) as the step per period. Forecast 38 for 16. With a missing value inside, 1.49.1 was right | confirmed | high | new with a gap; older without |
| TS4 | arima.ts:552, 745-758 | Same blanking: with D = 1 and gaps the starting values and scales of the regressors come from 0-3 rows, the optimiser stops far from the maximum: code 0, no warning, SE NaN | confirmed | high | older (1.49.1 the same) |
| TS5 | arima.ts:749-766 | A `fixed` slope on a date regressor: the start of the intercept is from the regression with the slope free; 40 of 60 fits stop below the maximum (some at ar1 = 1) | confirmed | high | incomplete repair (T1) |
| TS6 | arima.ts:775 `farRatio` 1e4 | `arima` with d = 2, D = 1: likelihood, sigma2 and forecast SE depend on the level up to 1e4 steps, then jump back | confirmed | medium | incomplete repair (T8) |
| TS7 | arima.ts:775, 787 | Same models with a date regressor: slope and SE depend on its origin (SE 0.0177 for 0.107) | confirmed | medium | incomplete repair (T1) |
| TS8 | loess.ts:326 | family symmetric, few distinct x, one outlier: fit 667 for data at 2000, no warning | confirmed | medium | older, left by the repair |
| TS9 | forecastDispatch.ts:250 (`forecastEts` call), `forecast()` | `forecast(y, { level: [0.005] })`: the fraction rule is applied twice; the column named 0.5 % holds the 50 % limits | confirmed | low | new |
| TS10 | statsTs.ts:560 `arima0` | A frequency that is not an integer still gives "Invalid array length" | confirmed | low | older, left by the repair |
| TS11 | arima.ts:787 | forecastArima: sigma2 jumps where the level passes the threshold: (0,1,0), n = 12, 0.9416 at 990 steps, 0.8646 at 1010 | confirmed | low | new, by design |
| TS12 | autoArima.ts | Two dummies that sum to 1: "no suitable ARIMA model found", which does not name the collinearity (1.49.1 gave a fit with coefficients near 5219) | confirmed | low | new message |

## Evidence

**TS1** (`repro.mjs`, `g9.mjs`). y: 60 monthly values, missing at t = 5, 17, 29, 41, 53, (0,1,1)(0,1,1)12. sigma2 / width of the 95 % interval at h = 1: level 0: 1.134 / 4.63; +2000: 2.317 / 6.58; +45000: 594 / 98.7. Without gaps +45000 gives 1.1206 / 4.597. Right: the model has d + D > 0, a constant drops out of its differences, so sigma2 is that of level 0. Random: 8 % missing, n = 48: 16 of 283 series change sigma2 by more than 20 %, up to 543 times. Cause: `z - dk * v[...]` is NaN for dk = 0 and v missing. Lags of coefficient 0 should be skipped.

**TS2** (`repro.mjs`, `c2.mjs`, `c3.mjs`). (0,1,1)(0,1,1)4, xreg = dates about 30 days apart. sigma2 4.291 with the dates, 1.226 with dates - 45000; sigma2Mle 1.1484 and 1.1476. Right: the origin of a regressor drops out of the differences; the two maximum likelihood variances agree. 15 of 199 random series are off by more than 20 % (the case above: 3.5 times); with (0,1,1) and includeDrift 14 of 152 by more than 5 % (one case 1.9 times).

**TS3** (`repro.mjs`, `d2.mjs`). 36 months, a fixed pattern + 2 per year, one value (t = 17) missing: 1.49.2 drift 2, sigma2 528, forecasts 38, 40, 43; 1.49.1 drift 0.1667, forecasts 16, 18, 21, the true continuation. Without a missing value both versions give 38, 40, 43. Right drift: seasonal difference / m = 2 / 12.

**TS4** (`repro.mjs`, `g5.mjs`, `g6.mjs`, `g8.mjs`). n = 21, (1,0,0)(0,1,0)4, missing at 4, 10, 14. xreg step + noise: log-likelihood -20.32. Adding a third regressor: -25.33, SEs NaN, code 0, no warnings. A model that contains another cannot have a lower maximum; at (0.34, -0.0134, 3.4, 0.195) the log-likelihood is -19.52. 60 of 60 noise columns gave NaN SEs. Monthly, 8 % missing, two regressors: 15 of 283 fits worse than the nested one or with NaN SEs. (`g8.mjs`: 3 of 17 rows were used, 12 are complete.)

**TS5** (`s1.mjs`, `r1.mjs`). y = 10 + 0.02 (date - 45000) + 0.8 z + AR(1), n = 40, `fixed: [NaN, NaN, 0.02, NaN]`, method ML. Seed 2: ar1 1, intercept -1018.13, log-likelihood -50.86; with date - 45000: ar1 0.555, intercept 10.10, -47.77. The two are the same model with another intercept, so the maxima are equal. 40 of 60 seeds lose more than 0.1, no warning; the same in 1.49.1. With `init` near the solution the fit is right.

**TS6** (`a5.mjs`). (1,2,0)(0,1,0)4, n = 36. At +0, 5000, 10000, 20000, 30000: log-likelihood -75.91, -83.35, -95.15, -112.81, -75.91; sigma2 5.81, 9.39, 20.1, 63.1, 5.81; SE at h = 4 9.6, 12.3, 18.2, 33.7, 9.6. The level drops out of the differences. forecastArima is right at every level here. (0,1,1)(0,1,1)12 moved by 0.36 in the log-likelihood in the series I looked at. The authors record that below 1e4 the results are meant to be R's; this shows what that costs.

**TS7** (`s1.mjs`, `a4.mjs`). (1,2,1)(0,1,0)4: slope 0.001395, SE 0.1074 with the date from 0; 0.000287, SE 0.01765 with the date from 45000. In `a4.mjs`, against GLS of the differenced series, all 114 of 114 such fits (d = 2, D = 1, dates) disagree (SE 5-6 times too small); d = 1 agrees.

**TS8** (`p3.mjs`). x integers 0..10, n = 30, one y = 30, others sin(x) + noise, span 0.5, degree 2, symmetric. Adding 2000 to y: fit 667.07 at x = 6 where y is 1999.98; y without 2000 gives -0.18. A constant added to y must be added to the fit. 229 of 400 data sets have a fit more than 5 away from its y (237 in 1.49.1). Without an outlier, tied x and span 0.3 also do it (`p2.mjs`). Cause (from reading, not isolated by a run): fewer distinct x with weight than coefficients; `centredFit` gives nothing and the pseudoinverse stays, which does not reproduce a constant.

**TS9** (`s1.mjs`). `forecast([5,7,6,8,9,7,8,10,9,11,10,12], { h: 1, level: [0.005] })` upper 12.567, the same as `level: [0.5]` (50 %); forecastEts alone gives 11.870.

**TS10** (`q1.mjs`). `arima0(y, { order: [0,1,1], seasonal: [0,1,1], frequency: 4.35 })`; arima and forecastArima truncate to 4 now.

## Tested without a fault
- arima forecasts and SEs against direct Gaussian conditioning (`a1.mjs`, 1071 random models, missing values at the start, inside, at the end, regressors). Differences only near unit roots, where my truncated covariance is not exact.
- arima slopes and SEs against GLS for d = 1, 2 and for d = D = 1 (`a2.mjs`, `a4.mjs`); regressionBasis with ML, CSS, CSS-ML, init, one fixed noise slope, scales 1e-6 to 2^300 (`r1.mjs`); the collinearity error on 335 cases, each truly not identified (`g1.mjs`); four seasonal models at 0 to 45000 (`k1.mjs`: 1 of 74 shifted fits, at +5000, stopped 2.7 lower in the log-likelihood than at level 0; 1.49.1 does no better).
- naKalman against direct conditioning: 1002 series, level, trend, BSM, 4e-8 (`e1.mjs`).
- ses and holt with a simple start and gaps, against the recursions (`m1.mjs`). hw, rwf with lag and drift, snaive, meanf, thetaf, stlf, ar, HoltWinters, forecastArima under scale, shift, null and "" (`b1.mjs`, `m1.mjs`). ets, holt and theta sometimes stop at another local optimum after a shift: older.
- bias adjustment of forecastStlm; psi_0 of predictHoltWinters; ACF1 of accuracy with gaps; thetaf additive (shift); bizdays 2018-12; F degrees of freedom of whiteTest and terasvirtaTest; findfrequency at 1e200.
- loess with weights (s, SE, fit against lm), order of rows, units; supsmu; specPgram, cpgram; smoothSpline at 2^300 (at 1e6, 8 of 1993 data sets changed by more than 0.1 %, not looked into); cvLm against refitting (`p1.mjs`).

## Not reached
- Seen, not judged: supsmu without weights differs from 1.49.1 in 12 of 1993 data sets (up to 0.29); arima0 differs from arima ML in 6 of 150 fits, all with other estimates (MA at -1 or another optimum).
- Read only: ppr, ksmooth, runmed, tukeySmooth, kernel, fft beyond one call, anovaLoess, loess enpTarget, holidays other than two, dmTest, tslm's new error, whiteTest qstar.
- The new fallback for "non-finite value supplied by optim" was not isolated: no model of `k1.mjs` failed in 1.49.1.
- autoArima: order choice was checked only on a few series and against its own trace; ocsb with gaps on one; with date regressors 25 series (one sigma2 off by more than 20 %, as TS2).
- The likelihood of ets with missing values (n against the observed count) was not derived.
