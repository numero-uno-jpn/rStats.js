# Review: time series tools (lib/src/timeseries/, the non-model files)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| T1 | forecastUtils.ts:520-556 | cvLm with linearly dependent or constant columns: CV, AIC, AICc, BIC, AdjR2 wrong or NaN | confirmed | high |
| T2 | forecastSimple.ts:199-203 | rwf with drift and lag > 1: forecasts leave out the drift | confirmed | high |
| T3 | forecastSimple.ts:189-199 | snaive / rwf with non-integer frequency or lag (52.18): forecasts are `undefined` | confirmed | medium |
| T4 | tseries.ts:341, 148, 232; statsTs.ts:59, 357 | unknown option strings silently select another method (runsTest "two-sided" gives the "greater" p) | confirmed | medium |
| T5 | tseries.ts:141 | adfTest with too many lags: NaN, no error or warning | confirmed | medium |
| T6 | tseries.ts:447 | whiteTest with qstar >= q: fewer components used than the df reported | confirmed | medium |
| T7 | spectrum.ts:184 | specPgram / spectrum: a matrix is read as columns; parameter doc and spec say rows | confirmed | medium |
| T8 | forecastUtils.ts:123 | accuracy: observed / fitted of different lengths accepted | confirmed | medium |
| T9 | forecastUtils.ts:537 | cvLm: y shorter than x silently drops rows of x | confirmed | medium |
| T10 | stl.ts:351 | supsmu: x and y of different lengths accepted | confirmed | medium |
| T11 | statsTs.ts:75 | tsFilter recursive: `init` of the wrong length accepted | confirmed | medium |
| T12 | forecastSimple.ts:609 | tslm forecast of a season never observed: baseline season used silently | confirmed | medium |
| T13 | forecastUtils.ts:260 | fourier: fractional n with h is not truncated, against its doc | confirmed | low |
| T14 | forecastUtils.ts:150-163 | ma: docs say `centre` defaults to false; it is true | confirmed | low |
| T15 | stl.ts:189, statsTs decompose, forecastSimple hw | non-integer frequency: "Invalid array length" instead of a clear error | confirmed | low |
| S1 | forecastUtils.ts:122-135 | accuracy: one missing test value makes TheilU NaN; one 0/0 row makes MPE and MAPE NaN; ACF1 pairs errors across a gap | suspected | medium |
| S2 | forecastSimple.ts:84 etc. | level: [0.95] is read as 0.95 % (no error, very narrow interval) | suspected | low |

## Confirmed findings

T1. x = [0.1,0.7,1.3,2.9,3.1,4.6,5.2,6.8], y = [1.2,1.9,3.2,3.8,5.1,5.9,7.3,7.8]
- cvLm(x.map(v=>[v]), y): CV 0.384216, AIC -6.7069, AdjR2 0.95336
- cvLm(x.map(v=>[v,2*v+1]), y): CV 0.356625, AIC -4.7069, AdjR2 0.944032
- [v, v/3] gives CV 0.39989 and [v, 0.1] gives 0.33939; on x=1..6 a duplicated column gives CV NaN.
Expected: the same as one column (same column space, so the same fits and leverages; an aliased column adds no parameter).
Cause: `k = x[0].length` counts aliased columns (AIC, AICc, BIC, AdjR2), and the leverages come from `invertSmall(X'X)` of a singular matrix (rounding noise instead of an error).

T2. y = [10,20,30,40,14,24,34,44,18,28,38,48]; rwf(y,{lag:4,drift:true,h:5})
- got mean [18,28,38,48,18]; fitted is [NaN x4,14,24,34,44,18,28,38,48]
- expected [22,32,42,52,26]: the same call's fitted value is "same season last cycle + 4", so the forecast must add 4 per cycle. The method is also reported as "Seasonal naive method".
Cause: the `lag === 1 ? ... + (i+1)*b : lastOf(...)` branch has no b term. The se for lag > 1 ignores drift too.

T3. snaive(y,{frequency:4.5,h:5}): mean [undefined x5], limits NaN. rwf(y,{lag:2.5}): mean [undefined,undefined,undefined,38,48].
Expected: an error, or the lag rounded. Cause: `y[k]` with fractional k is undefined, and `Number.isNaN(undefined)` is false. Weekly data with frequency 52.18 hits this.

T4. s = [0,0,0,1,1,1,0,0,0,1,1,1]
- runsTest(s) p 0.06928; runsTest(s,{alternative:"two-sided"}) p 0.96536 (the "greater" tail). Expected an error, as dmTest and croston do.
- adfTest(y,{alternative:"explosiv"}) returns the stationary p.
- tsFilter(x,[.5,.5],{method:"conv"}) runs the recursive filter.
- ar(y,{method:"yw"}) returns method "MLE" (order 6 on 10 values).
- boxTest(x,{type:"Box-pierce"}) computes Ljung-Box.
Cause: `x === a ? A : B` with no validation.

T5. adfTest([3,1,4,1,5,9,2,6,5,3],{k:3}) (also k:4): statistic NaN, pValue NaN, warnings [].
Expected an error: with k=3 the regression has 6 rows and 6 coefficients, with k=4 5 rows and 7.
Cause: the only check is `n - k < 4`; it needs n - k > k + 3.

T6. z = Array.from({length:40},(_,i)=>Math.sin(i*1.7)+((i*7)%11)/10)
- whiteTest(z,{q:2,qstar:1,seed:1}): stat 0.048569, df 1, p 0.82556
- whiteTest(z,{q:2,qstar:2,seed:1}): stat 0.048569, df 2, p 0.97601
Expected an error: only components 2..q exist, so qstar <= q-1. The same regression is judged with 2 df.
Cause: `r.slice(1, qstar + 1)` is silently short.

T7. rows = [[1,5],[3,4],[2,8],[5,1],[4,2],[6,6]]; specPgram(rows,{taper:0})
- got origN 2 and 6 spectra, all 0; expected origN 6 and 2 spectra (what passing the two columns gives).
The TSDoc @param and spec/.../spec-pgram.json say "observations in rows" (type numeric-vector-or-rows); the interface's summary says "given as columns". acf, poTest and cvLm take rows. Either the doc or the code is wrong.

T8. accuracy({y: 8 values, fitted:[1,2,3]}) returns ME 0.333 from the first 3 rows; a test set with 3 y and 1 forecast returns ME 1. Expected an error (dmTest has one). Cause: `pred[i]` undefined is skipped as if missing.

T9. cvLm(six rows, first four of y) returns CV 0.0664, AICc Infinity, no error. Expected an error ("one value per row of x"). Cause: `keep = y0.map(...)` decides the rows. (y longer than x gives a TypeError.)

T10. supsmu([1..8],[1,3,2,5,4,6]) and supsmu([1..6],[1,3,2,5,4,6,100,200]) both return the 6-point fit (the first at most with a "deleted" warning). Expected an error: the pairs are undefined. Cause: no x.length === y.length check (wt is checked).

T11. tsFilter([1..6],[0.5,0.1],{method:"recursive",init:[10]}) returns all NaN; tsFilter([1..6],[0.5],{method:"recursive",init:[10,20,30]}) returns [6,5,5.5,...] ignoring 20 and 30. Expected an error: init has one value per filter coefficient.

T12. tslm([1,2,NaN,4,5,6,NaN,8],{frequency:4}).forecast(4).mean = [9,10,11,12]; season 3 was never observed and has no coefficient. Expected NaN or an error at that horizon; row(t) gives all dummies 0, which means the first season. The data are a line so the numbers look right here; with a real seasonal pattern they are the baseline season's.

T13. fourier({frequency:12,K:1,n:24.5,h:2}) gives S1 [0.7071, 0.9659] (t = 25.5, 26.5); n:24 gives [0.5, 0.866]. The doc says a fraction is truncated. Cause: `t0 = options.n` untruncated.

T14. ma([1..7],4) = [NaN,NaN,3,4,5,NaN,NaN], the centred 2x4 average. The option doc says "Default `false`" and the summary "centred ... when `centre`", while the code has `options.centre ?? true`. Fix the doc.

T15. stl / mstl (frequency 52.18), decompose (4.5), hw (4.5): "Invalid array length". predictAr(fit,0) also returns pred [] but one se (minor).

## Coverage
Read completely: forecastUtils, forecastSimple, statsTs (with arima0), tseries, spectrum, acf, fft, forecastDispatch, kernel, stl, scale, input; ocsbCritical (generated table, long lines cut).
Ran (not all functions): accuracy, ma, fourier, cvLm, findfrequency, naInterp, acf-family (pacf), specPgram, adfTest, runsTest, whiteTest, rwf, snaive, naive, meanf, ses, stlf, tslm, stl, mstl, decompose, hw, supsmu, tsFilter, boxTest, ar, predictAr, dmTest, forecast.
No fault found on reading: acf.ts, fft.ts, kernel.ts, scale.ts, input.ts. spectrum.ts apart from T7.
Not covered: the values of the unit-root, KPSS, Phillips-Ouliaris and OCSB tables and tapers/normalisation against a published reference; kpssPValue / kpssStatistic (forecastArima.ts); calendar holiday rules (bizdays); scale extremes; forecast() on fitted model objects was read, not run.

Confirmed: 2 high, 10 medium, 3 low.
