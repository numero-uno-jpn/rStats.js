# tsmodels: arima, kalman, autoArima, ets, forecastArima, armaTools, structTS, holtWinters

| id | file:line | fault | status | severity | since |
|---|---|---|---|---|---|
| T1 | arima.ts arimaFit (regScales / optimHess / varCoef) | SEs (and a little the coefficients) depend on the ORIGIN of a regressor: x = dates 45000.. gives a slope SE 6 times too large, NaN, or 20 times too small, no warning; year + year^2 gives negative variances | confirmed | high | older |
| T2 | holtWinters.ts predictHoltWinters, multiplicative branch (`acc` from j = 0 uses psi(0)) | psi_0 must be 1; alpha + gamma(1 - alpha) is used: 95 % intervals cover 33 % at h = 1 | confirmed | high | older (R: same formula, from memory) |
| T3 | autoArima.ts `let dx = zd.filter(isFinite)` before the seasonal differences | missing values are removed before lag-m differencing, so lag m pairs other seasons; d, hence the model and forecasts, wrong | confirmed | medium-high | older (line touched in 1.49.2, fault kept) |
| T4 | ets.ts finish, `sigma2 = sse / (n - p)` | n counts the missing values: sigma2 and all intervals shrink with the share missing (half missing: sigma2 5.9 for about 11) | confirmed | medium-high | older (R probably the same; the docs state n only for the log-likelihood) |
| T5 | arima.ts arimaFit | collinear regressors (both dummies + mean; a duplicated or constant column): NaN SEs, or SE 0 for ma1, no error or warning | confirmed | medium | older |
| T6 | arima.ts expandArma / differencingDelta; autoArima.ts evaluate's catch | non-integer frequency (365.25/7): arima "Invalid array length"; autoArima swallows it and silently drops every seasonal model | confirmed | medium | older |
| T7 | forecastArima.ts boxCox | a negative value with lambda < 0 becomes a number above the transform's upper bound -1/lambda; ets fits it as data | confirmed | medium-low | older |
| T8 | arima.ts kalman, kappa = 1e6 absolute | differenced models depend on the origin of the series once level / sigma reaches about 1e5 | confirmed | low-medium | older (R's prior) |
| T9 | ets, forecastArima, autoArima with lambda 0 | a negative value becomes a missing value without a warning | confirmed | low | older |
| T10 | forecastArima.ts `fittedZ = z - raw` | after a gap `fitted` is not the one-step prediction (the residual is divided by sqrt F) | confirmed | low | older (R's definition, from memory) |
| T11 | structTS.ts (optim's bound) | a negative variance (-1.27e-13) in spite of the bound 0 | confirmed | low | older |
| T12 | autoArima.ts exact-fit shortcut | 1,2,3,NA,4,...,11 is taken as an exact line since the NA is removed first: drift 1, not the ML drift | confirmed | low | older |

Scripts a1..a9, b1 .mjs in this folder. Nile = R's Nile, AP = AirPassengers, lh = R's lh.

## T1
`arima(y, { xreg: [x] })`, order (0,0,0): the ML fit is least squares, so SE = lm's SE * sqrt((n-2)/n). Slope SE:
- y = Nile[0..14], x = 45000..45014 (Excel dates): **48.70** (right 7.807; the same call with x = 0..14 gives 7.80745). n = 20: 4.493 (5.163).
- Nile, n = 100: x = 59000.. (MJD) 0.5021 (0.5163); x = 2460000.. (Julian day) **0.0157** (0.5163). hessian "exact": 0.0101.
- AR(1), n = 15, x = 45000..: NaN SEs for mean and slope (x = 0..: 61.45 and 7.484). n = 20: 8.51 (4.52). Julian day, n = 100: 0.0259 (0.7492).
- x = year, year^2 (1871..1970), order (0,0,0): varCoef diagonal -2.73e9, -2962.8, -2.0e-4 (right SEs 68429, 71.27, 0.018555 by lm); AR(1): all three NaN and the coefficients stop short, loglik -631.0843 against -631.0819 with centred years, forecasts 863.39, 900.11 against 861.22, 897.28 (must be equal: the same model). `warnings` empty.
- forecastArima the same. Old version the same.
Why: subtracting a constant from x with a mean in the model is a reparametrisation; the slope, its SE, the likelihood and the forecasts cannot change. The regressor coordinates are only scaled (regScales), not decorrelated from the mean, so step-1e-3 differences are taken of a nearly singular Hessian. Fix: optimise and difference in an orthogonalised basis of the (differenced) regressors, then map back.

## T2
psi_j is the weight of e_{t+h-j} in the h-step error; e_{t+h} itself has weight 1 (the additive branch starts at `acc = 1`). The code uses psi(0) = alpha + gamma (1 - alpha), so the h = 1 half-width is that times 1.96 sd.
- AP multiplicative: residual sd 11.118, half-width / 1.96 = 10.077 = 0.9064 sd.
- 300 simulated series (n = 80, f = 4, level times seasonal, 4 % noise, beta false), 95 % interval, share containing the true next value: multiplicative **h = 1 33 %, h = 5 46 %**; additive fits of the same series 91 % and 88 %. Example: alpha 0.10, gamma 0.15: width 3.72 where the additive fit's is 15.8.
differences-from-r.md D0799 covers only the cyclic seasonal factors.

## T3
`dx = zd.filter(isFinite)` and then `dx.slice(m) - dx`. After a removed value the next m differences are at lag m + 1. The right input is the seasonal difference with NaN kept, dropped afterwards (`diffNA` in the same function does that; the doc says "d by ndiffs (after the seasonal differences)").
600 simulated series (AR(1) 0.8 + sine season, m = 4 or 12, 8 periods, 1-5 values missing): ndiffs differs in **42**. Example (32 values, m = 4, printed by a6.mjs): right d = 1; autoArima gives ARIMA(1,0,0)(0,1,0)[4], with d = 1 given ARIMA(0,1,0)(2,1,0)[4]; forecasts 101.25, 109.11, 100.98 against 101.30, 110.09, 102.37.

## T4
ets(y, model "ANN") on a simulated local level (n = 400), same series with values removed; arima(0,1,1) is the same model and skips missing values rightly:

| missing | ets sigma2 | arima sigma2 | ets 1-step se | arima se |
|---|---|---|---|---|
| 0 | 11.32 | 11.29 | 3.364 | 3.360 |
| 120 | 8.16 | 11.04 | 2.856 | 3.330 |
| 200 | 5.89 | 10.62 | 2.426 | 3.291 |

SSE is over the observed values only, so the divisor must be too: 5.89 * 397/197 = 11.9.

## T5
arima(Nile, order (1,0,0), xreg [dummy, 1 - dummy]) with a mean: coef 1097.5, -248.05, 1.02, SEs NaN, warnings []. xreg [dummy, dummy]: also ar1's SE NaN. order (0,1,1) with a constant column: SE of ma1 = 0. The coefficients are not identified (the design has rank below its columns), so an error is due (R stops there, from memory).

## T6
forecastArima(y, seasonal (0,1,0), frequency 365.25/7): "Invalid array length" (`arma` is documented to hold the truncated period). autoArima on 90 values with a cycle of 6.09: frequency 6.09 -> ARIMA(2,0,1), 18 of the 26 candidates Infinity, AICc 329.8, warnings []; frequency 6 -> ARIMA(1,0,0)(1,1,0)[6], AICc 298.4 (3 of 26 failed). The AICc of different D are not comparable; the point is that no seasonal candidate can be fitted and nothing says so.

## T7
boxCox([-2, 0, 2], -0.5) = [3.414, NaN, 0.586]; for lambda = -0.5 the transform of positive values is below 2, and invBoxCox gives NaN for 3.414. ets(y with one -1, lambda -0.5) fits it as an observation (first fitted values 15.04 for data 3, 4, ...; no warning).

## T8
arima(lh + K, (0,2,2)): loglik -36.0565 (K = 0), -36.219 (1e5), -45.657 (1e6), ma1 -1.025, -1.018, -0.563. (1,1,1): -30.339, -30.345, -30.732. Differencing removes K, so nothing may change (ARMA(1,1) of the differenced lh: -30.3391). Mean models are unaffected up to 1e7. A regressor + 1e6 in a d = 1 model moves its coefficient 9.047 -> 9.021. Taking the first value out of the series (and of each regressor) when d + D > 0 cures it.

## T9
ets, forecastArima and autoArima with lambda 0 on a series with one -1: results identical to that value missing, warnings [].

## T10
ARIMA(0,1,1) with values 30..39 missing: fitted[40] = -1.7416; the one-step prediction from the data before (predictArima) is -1.9804; y = -1.6667.

## T11
structTS(Nile, { type: "trend" }).coef.slope = -1.27e-13.

## T12
autoArima([1,2,3,NaN,4,...,11]): drift 1, sigma2 0.0556, loglik 0.443; ML of the same model (forecastArima): drift 0.909, sigma2 0.0455, loglik 1.446.

## Read and tested without a fault
All eight files and the whole diff were read. Diff hunks: the differencing on the transformed series / regression residuals, damped true, levels, fvar of simulated intervals, sStart length, nAhead, typed models: no input found that was right before and is wrong now (`xreg: []` gives the old model).
- arima likelihood: equal to the brute-force Gaussian likelihood for ARMA(1,1) with 5 missing values, with a regressor, and with a missing value in the regressor (1e-13); seasonal ARMA(2,1)(1,1)12 + trend (2e-6, my truncation). Leading and trailing missing values with d = 1 and with d = D = 1; forecast after a trailing missing value.
- arima units: lh times 1e-6, 3, 1e6; regressor times 1e-9, 1e9; series + 1e3..1e7 with a mean.
- autoArima: same model, AICc and forecast for the series times 1e-3, 1e4 and + 1e4 (+ 1e6: T8 only).
- kalmanLike, kalmanRun, kalmanSmooth, kalmanForecast against the joint normal distribution (5 states, missing values, nit -1 and 0): 1e-9.
- structTS: units, origin, six other starts, tsSmooth with missing values.
- ets: forecast means and variances of 11 class 1-3 models against my own simulation (40000 paths, h = 1, 2, 13, 26): all within noise; origin to 4e5 and units.
- holtWinters: units and origin; additive intervals. boxCoxLambda: units. armaAcf, acf2Ar, arimaSim (moments).

## Not reached
CSS likelihood with missing values beyond a plausibility run; multiplicative-trend ets only run, not compared; approximation / nmodels / ic paths of autoArima only read; fixed and init only in five cases; minRootModulus's multiple-root logic, invBoxCox biasadj and the ndiffs adf / pp statistics only read; scaledFit at 1e+-200 only read; nothing compared with R itself (statements about R are from memory).
