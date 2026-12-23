# tstools: acf, fft, forecastDispatch, forecastSimple, forecastUtils, input, kernel, ocsbCritical, scale, spectrum, statsTs, stl, tseries

All findings are older than 1.49.2 (H1, M1 to M5, L1 to L6 were run in lib/old.mjs with the same output, k.mjs, h.mjs; for L7 and S1 the lines are not in the diff). No fault was found in the hunks of 1.49.2, apart from the sibling left out in L2.

| id | file:line | what | status | severity | new? |
|---|---|---|---|---|---|
| H1 | forecastSimple.ts:452, 460 | `thetaf` seasonal: a seasonal index of 0 or below (series with values of both signs) gives lower > upper, or forecasts far outside the data (1.1e14), no warning | confirmed | high | older |
| M1 | statsTs.ts:386 | `ar` method "mle" silently cuts a given `orderMax` to 12 | confirmed | medium | older |
| M2 | forecastUtils.ts:135 | `accuracy` ACF1 with a missing value inside pairs errors that are not neighbours | confirmed | medium | older |
| M3 | stl.ts:269 (and 302) | `supsmu` span "cv", last (or first) x single beside 4+ ties: leave-one-out residual is 0/0, the curve depends on the origin of y | confirmed | medium | older |
| M4 | forecastDispatch.ts:143 | `forecast(y, {frequency > 12})` with missing values differs from `stlf` (stlm does not interpolate the adjusted series, stlf does) | confirmed that they differ | medium | older |
| M5 | forecastUtils.ts:808 | `findfrequency` depends on the unit (threshold 10 on the spectrum) | confirmed; known, "as forecast's" | medium | older |
| L1 | forecastUtils.ts:515 | `dmTest` with a constant loss difference: p = 1e-143 from rounding instead of the error "Variance of DM statistic is zero." | confirmed | low | older |
| L2 | forecastSimple.ts:284 (holt too) | `ses`/`holt` `initial: "simple"` with a missing first (holt: or second) value: "the model could not be fitted"; `hw` was fixed, these two not | confirmed | low | older, incomplete sibling fix |
| L3 | spectrum.ts:394 | `cpgram` of a constant whose mean rounds: a curve from rounding noise | confirmed | low | older |
| L4 | stl.ts:604 | `nsdiffs` gives 0 instead of 1 when a large constant is added (3e8 to a series of sd 3.5) | confirmed; documented tolerance | low | older |
| L5 | forecastSimple.ts:257 | `ses`/`holt` simple with a missing value: `model.sigma2` is NaN (the intervals are right) | confirmed | low | older |
| L6 | statsTs.ts:165 | `boxTest` with fitdf = lag: df 0, p-value 0 | confirmed | low | older |
| L7 | tseries.ts:371 | `terasvirtaTest`/`whiteTest` type "F": denominator df m - df, not m - df - lag - 1: size 0.11 at n = 20, lag 2 | confirmed size; formula documented as R's | low | older |
| S1 | forecastSimple.ts:322 | `holt` damped + "simple" warns that optimal initialisation is required, then uses the simple start; `hw` does the same without a warning | suspected | low | older |

## Evidence (scripts a.mjs .. j.mjs in this folder)

**H1.** Monthly temperatures in Celsius: T = [-6,-5,0,6,12,17,19,18,13,7,1,-4], nz = [.3,-.2,.1,.4,-.5,0,.2], z_i = round(T[i%12] + 2 + nz[i%7], 1), i < 60. `thetaf(z, {frequency: 12, h: 12, level: [95]})`:
month 1: mean -3.76, lower **-3.19**, upper **-4.32**; month 2: -2.86, -2.43, -3.30; month 12: -1.94, -1.64, -2.23. No warning. A lower limit cannot be above the upper one: the bounds of the adjusted series are multiplied by the index, which is negative there, and not exchanged. In 100 simulated series of this kind 100 had crossed limits (i.mjs, g.mjs).
Same series as anomalies (minus its mean 8.55, one decimal): forecasts [-7.3, 4.7, -10, -0.9, 3, 10.1, 7.4, 6.3, **110340870896778.1**, 0.4, -5.6, -11.7]. The data lie between -13 and 13. `decompose(multiplicative)` divides the figure by its mean, which is about 0: figure -8e-13, 5e-13, ..., 12, ... In Kelvin (+273.15) the forecasts are right: -3.87, -2.94, 2.15, ... (less 273.15). Of 100 series with mean about 0, 65 had a forecast more than a full data range outside the data. The multiplicative index has no meaning for such a series. Possible: no seasonal adjustment, an additive one, or an error, when an index is not positive. The doc says the bounds are reseasonalised (D0805); it does not mention this. What R does with such indices was not checked. Same in 1.49.1.

**M1.** `ar(y, {method: "mle", orderMax: 15, aic: false})`, n = 60: order 12, 12 coefficients, orderMax 12, no warning; "burg" gives 15. The doc: "OLS and MLE with aic: false fit the order orderMax alone". 12 should limit only the default.

**M2.** y = rn(20,4) with positions 3, 7, 8, 13 missing, fitted f (c.mjs): `accuracy(...).training.ACF1` = -0.17239; `acf(y - f, {naAction: "pass"})` lag 1 = -0.23901. The acf value was checked with a direct sum over the pairs (t, t+1) both observed (difference 2e-16). ACF1 is documented as the lag-1 autocorrelation of the errors; the code first removes the missing errors and then multiplies neighbours of the shortened list, i.e. errors 2 or 3 steps apart. The test-set row has the same fault.

**M3.** 40 points, x = 20 + floor(i/5) for i < 39 and x = 30 for the last (y in j.mjs). `supsmu(x, y + a).y - a`, last three values: a = 0, 5, 20: 7.505, 7.001, 7.3; a = 10, 50: **7.655, 7.516, 6.956**. A running-line smoother with cross-validated span only uses residuals, so adding a constant to y must add it to the fit (with a fixed span it does, 3e-15). The last window holds four tied x and the single last x: its leverage is 1, res = |y - fit| / (1 - h) is 0/0 or rounding/rounding, and this number is smoothed and chooses the span. 14 of 300 such series changed with +10 (up to 0.51); another design 25 of 199 (up to 0.94). The x of R's `cars` has this shape (24, 24, 24, 24, 25), though there no change was seen for the shifts tried. D0909 says "cv" with ties differs from R because R's rule for these residuals was not found: this point (leverage 1) is a place to look. The same expression is in runLineGeneral.

**M4.** 72 values, period 24, the last three missing (h.mjs): `forecast(y, {frequency: 24, h: 6}).mean` 36.69, 38.03, 39.79, 41.38, 42.65, 42.88 (ETS(A,A,N)); `stlf` 35.58, 36.82, 38.50, 40.00, 41.19, 41.32 (ETS(A,N,N)). Without missing values they are identical. The doc of `forecast` says it uses stlf for a period of 13 or more; stlf interpolates the adjusted series before ets with evidence from R (check1351-ts9-probe1), stlm passes the missing values on. Which one R's `forecast` gives was not run here; by the doc it is stlf's.

**M5.** A clean yearly pattern, 60 values: `findfrequency(x)` 12, `findfrequency(10x)` 12, `findfrequency(0.1x)` **1**. The period of a series does not depend on its unit. The code comment says this is forecast's rule; the entry in differences-from-r.md and the function's doc do not warn the user.

**L1.** `dmTest(Array(10).fill(.3), Array(10).fill(.1))`: statistic 1.7e16, p 3.7e-143. The loss difference is constant (0.08), its variance 0, and the function has an error for that; the mean's rounding avoids `v === 0`.

**L2.** `ses([NaN, ...y], {initial: "simple"})`, `holt` with y_1 or y_2 missing: "ets: the model could not be fitted"; `initial: "optimal"` and `hw` simple work. D1242 says rStats.js fits these.

**L3.** `cpgram(Array(11).fill(.1)).cum` = 0, 0.409, 0.724, 0.914, 0.991, 1. The periodogram of a constant is 0, the ratio 0/0; specPgram handles this case (exactly 0), cpgram not.

**L4.** s = 5 sin(2 pi i/12) + noise: nsdiffs(s + 0 .. 1e8) = 1 (both tests), s + 3e8, 1e9, 1.7e9 gives 0. A seasonal difference removes any origin, so the answer should stay 1. nsdiffs' doc states the relative tolerance 1.5e-8 of all.equal.

**L5.** `ses(y with one value missing, {initial: "simple"}).model.sigma2` NaN; the interval gives SSE/39, right for 39 observed values.

**L6.** `boxTest(y, {lag: 2, fitdf: 2})`: statistic 1.54, parameter 0, p 0, i.e. "significant" without degrees of freedom. (fitdf = 3 gives NaN.) R's pchisq with df 0 gives 0 as well.

**L7.** 1500 white-noise series of 20 values, lag 2, "F", level 0.05: 0.112 rejected; with df2 = m - df - 3 (the residual df of the larger regression) 0.036. At n = 200: 0.055.

**S1.** holt(y, {damped: true, initial: "simple"}): l = y_1, b = y_2 - y_1, alpha 1.0000, with the warning "Damped Holt's method requires optimal initialization."; the optimal fit has l 9.459 (y_1 = 9.648). The text suggests that the optimal start should be used.

## Read and tested without a fault
All 13 files and the whole diff were read.
- Unit and origin (x 0.001, 1000, 1e-200, 1e200, +1e3, +-1e6, +1e9, sign): acf, pacf, ccf, boxTest, ar (4 methods), arima0, specPgram, cpgram, specAr, ocsbTest, tsoutliers, adf, kpss, pp, po, jarqueBera, terasvirta, white; decompose, stl, mstl, supsmu (no ties), naInterp, tsclean, meanf, rwf, snaive, ses, holt, hw, tslm, predictAr, thetaf (not seasonal): unchanged or equivariant to rounding. (stlf and forecast of a series can choose another ets model far from the origin; multiplicative models make that legitimate.)
- Missing values at the start / end against the shortened series: rwf, meanf, boxTest, checkresiduals, nsdiffs, findfrequency, specPgram omit / contiguous, spectrum ar, cpgram, tslm, acf, arima0, tsoutliers: equal; kpssTest, ses and thetaf intervals differ (n counts the missing ones, documented). Inside: acf / ccf by brute force, naInterp, mstl, tsclean, nsdiffs, tslm. adfTest, ppTest, ar, stl, croston: errors, documented.
- Against independent computation: fft (13 lengths with 31, 37, 97, 222), convolve direct and by fft, raw periodogram, taper / frequency / spans / padding scaling, coherency in [0, 1], variance = integral of specAr, stl exact on line + periodic, arima0 (delta -1) against arima with forecasts (6 models), ar ols against lm, dmTest h = 1 against tTest, dmTest label exchange, cvLm against 25 refits, ses simple against a grid, ocsbTest against lm, tslm against lm, seasonal random walk with drift, diffinv, ma, croston and accuracy by hand, easter dates, monthdays, bizdays of 2021 and 2022 for New York and London, forecastLevels as fraction or percent, stlm with lambda and biasadj (does not depend on `level`).
- Size under the null (400 series of 200): adf, pp, kpss, po, jb, runs, terasvirta, white, box, dm near 0.05.

## Not reached
R itself was not available: "as R" is from comments and docs only. Critical-value tables (Fuller, Phillips-Ouliaris, KPSS, OCSB) checked only by the simulated size; periodic supsmu and supsmu with zero weights; stl with fractional jumps (2.5 is kept as 2.5); holiday rules before 2021 and of Toronto and Zurich (Toronto counts 27 December 2021 but not the 28th as a holiday: suspected, not verified); forecast of HoltWinters fits; format() of most results; arima0 with missing values and differencing beyond one comparison (its likelihood is of the differenced series, so it differs from arima's: phi 0.112 against 0.151).
