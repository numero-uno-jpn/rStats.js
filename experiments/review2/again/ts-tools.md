# Second reading: lib/src/timeseries (tools part)

Scripts: a.mjs .. e.mjs in this folder. Paths below are under lib/src/timeseries/.
y = Array.from({length:40},(_,i)=>10+i*0.5+3*Math.sin(i*Math.PI/2)+((i*7919)%13)/10)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| T1 | statsTs.ts:563,591 | arima0 with d or D > 0: forecasts are of the differenced series | confirmed | high |
| T2 | forecastSimple.ts:199 | rwf with lag > 1 and drift: forecasts ignore the drift | confirmed | high |
| T3 | forecastUtils.ts:546 | cvLm: normal equations; predictors with a large offset give a wrong CV | confirmed | high |
| T4 | forecastUtils.ts:546,551 | cvLm with collinear/constant columns: CV wrong or NaN, AIC counts aliased columns | confirmed | high |
| T5 | spectrum.ts:175,184,302 | specPgram/spectrum: @param says observations in rows; code reads arrays as series | confirmed | medium |
| T6 | forecastDispatch.ts:183 | forecastStlm ignores the fit's biasadj | confirmed | medium |
| T7 | forecastSimple.ts:185 | non-integer lag/frequency in snaive/rwf: forecasts are undefined | confirmed | medium |
| T8 | stl.ts:190 | non-integer frequency (52.18): "Invalid array length" from stl, mstl, forecast, decompose, naInterp | confirmed | medium |
| T9 | stl.ts:287 | supsmu weighted: a window of zero weights (or all zero/negative wt) gives fit 0 | confirmed | medium |
| T10 | tseries.ts:447 | whiteTest with qstar > q - 1: same statistic, df = qstar, wrong p | confirmed | medium |
| T11 | forecastSimple.ts:359 | hw initial "simple": a missing value in the first period: "could not be fitted" | confirmed | medium |
| T12 | forecastUtils.ts:313 | monthdays/bizdays/easter with startPeriod <= 0: wrong months/years | confirmed | medium |
| T13 | spectrum.ts:213,219,378 | specPgram/cpgram of y + 1e15: mean rounding changes the spectrum (12%) | confirmed | medium |
| T14 | forecastSimple.ts:63 | level outside (0,100) (100, 150, -20): Inf / NaN / crossed limits, no error | confirmed | medium |
| T15 | forecastUtils.ts:154,163 | ma: documented default centre false, actual true | confirmed | low |
| T16 | statsTs.ts:469 | predictAr(fit, 0): pred [] but se has one value | confirmed | low |
| T17 | spectrum.ts:213 | specPgram of values near 1e307: all NaN (the header says each series is scaled first) | confirmed | low |
| S1 | forecastSimple.ts (tslm) | season never observed: forecast silently returns the baseline season's value | suspected | low |
| S2 | forecastSimple.ts (tslm) | fewer rows than columns: forecast() all NaN, no warning | suspected | low |

## Confirmed findings

T1. `r.forecast(r.arima0(y,{order:[1,1,0]}),{h:3}).mean` -> [-0.0860, -0.00205, -0.000049]; with arima: [26.414, 26.412, 26.412] (same coefficient 0.02389). Series ends 30.1, 26.5. `predictArima(arima0(y,{order:[0,1,1]}),2).pred` -> [-1.145, 0]. Seasonal D=1, frequency 4: [1.42,1.34,1.26,1.19] against last values [28.7,32.4,30.1,26.5].
Expected: forecasts of y (levels). Cause: arima0 differences the series itself, calls arima(w, order [p,0,q]) and spreads that fit's model/state into the result (arimaFields(fit)), only arma records d and D.

T2. `r.rwf(y,{lag:4,drift:true,h:6}).mean` -> [28.7,32.4,30.1,26.5,28.7,32.4] = last season, no drift, while fitted values include it (fitted = value 4 back + b). Expected: last season value + (floor(i/4)+1)*b, consistent with fitted. Cause: the lag > 1 branch of `mean` has no b (se has no drift term either).

T3. x = 12 rows [i+1,(i*37)%11], yy = 2+x0+0.5*x1+((i*7919)%13)/10. `cvLm(x,yy).CV` = 0.178822 = leave-one-out by refitting with lm. Column 0 shifted by 1e7: 0.178892; by 1e8: 33.7252. Expected 0.178822 (CV does not depend on a column's origin). Cause: invertSmall of the raw X'X.

T4. `cvLm(x.map(v=>[v[0],v[1],2*v[0]+v[1]]),yy)` -> CV 0.201986, AIC -16.71; without the redundant column: CV 0.178822, AIC -18.71. A duplicated or constant column: CV NaN. Expected: the same as without it (same column space, same fitted values; lm drops it). Cause: hat values from a singular X'X; k = x[0].length instead of rank - 1.

T5. rows = y.map((v,i)=>[v,z[i]]) (40 x 2): `specPgram(rows)` -> 40 series, freq [0.5], origN 2, no error. `specPgram([y,z])` -> 2 series. The TSDoc @param of specPgram and spectrum says "a matrix of series, with observations in rows" (the guide says array of columns). Either the doc or the code is wrong.

T6. s = 72 monthly values exp(3+0.02i+0.3 sin(2πi/12)+noise). `stlm(s,{frequency:12,lambda:0,biasadj:true})`: fitted differ from biasadj false (20.62 vs 20.07), but `forecastStlm(fit,{h:3}).mean` is [88.4152,108.051,121.028] for both (same with method "arima"). Expected: mean forecasts adjusted, as forecastArima does from a fit with biasadj (forecastArima.ts:413 uses input.biasadj). Cause: invBoxCox called without biasadj/fvar.

T7. `snaive(y,{frequency:2.5,h:4}).mean` -> [undefined,undefined,undefined,30.1]; `rwf(y,{lag:1.5,h:3}).mean` likewise. Expected: an error, or a rounded lag (accuracy rounds the frequency). Cause: y[k] with fractional k is undefined, and !Number.isNaN(undefined) is true.

T8. w = 160 weekly values. `stl(w,{frequency:52.18,sWindow:"periodic"})`, `mstl(w,{frequency:52.18})`, `forecast(w,{frequency:52.18})`, `decompose(w,{frequency:52.18})`, `naInterp(wm,{frequency:52.18})` -> RangeError "Invalid array length" (stlf at 12.5: "naInterp: at least 1 observation is needed"). nsdiffs returns 0 (through the same failure). Expected: a result (52.18 is the usual weekly frequency) or an error naming the frequency. Cause: np used as array length and index step without truncation.

T9. x = 1..20, v = 100+i%3: `supsmu(x,v,{span:0.2,wt:x.map(i=>i<=8?0:1)}).y` starts [0,0,0,0,0,0,100,99,100]; wt all 0 or all -1 -> all 0, no warning. 0 is no smooth of values in [99,102]; expected an error or NaN. Cause: `xm = sw > 0 ? sx/sw : 0, ym = ... : 0`.

T10. `whiteTest(y,{q:3,qstar:2,seed:1})` -> 2.26959, df 2, p 0.3215; `qstar:6` -> 2.26959, df 6, p 0.8933. Only q-1 = 2 components exist; expected an error. Cause: pc slice(1,qstar+1) is shorter than qstar, df = qstar.

T11. a = y with a[2]=NaN: `hw(a,{frequency:4,initial:"simple"})` -> Error "ets: the model could not be fitted"; a[6]=NaN works, initial "optimal" works. The code's comment says a missing value in the first two periods is handled; only l and b use observed values, s = y[:m]-l keeps the NaN.

T12. `monthdays({startYear:2024,startPeriod:-9,n:2})` -> [31,30]; -9 is Feb, Mar 2023 = [28,31]. `bizdays({startYear:2024,startPeriod:0,n:1})` -> 21, the value of startYear 2022 startPeriod 12; 2023 12 gives 20. Cause: (k % f) + 1 is <= 0 for negative k. Expected: the previous year's period (as seasonaldummy does) or an error.

T13. yi = (i*7919)%23, 40 values (yi+1e15 is exact): `specPgram(yi+1e15).spec[0][0..3]` [19.68,0.731,34.95,24.64] vs [19.42,0.650,34.50,24.99] (max relative difference 0.12; 5e-4 at 1e13); cpgram too. Expected: identical after detrending/demeaning (D0810 does this for the tests and acf). Cause: plain sum/n mean, no shift.

T14. `naive(y,{h:1,level:[100,150,-20]})`: lower [-Inf,NaN,27.28], upper [Inf,NaN,25.72] (lower above upper). Same quantile code in meanf, rwf. Expected: an error.

T15. TSDoc: "Default `false`"; `ma(v,4)` equals `ma(v,4,{centre:true})`.
T16. `predictAr(ar(y),0)` -> {pred:[], se:[3.01767]}.
T17. `specPgram(yi.map(v=>v*1e307/23)).spec[0]` -> NaN. Cause: the sum in detrending overflows before the scaling.

## Coverage
Read completely: acf, fft, forecastDispatch, forecastSimple, forecastUtils, input, kernel, scale, spectrum, statsTs, stl, tseries (not the table in ocsbCritical.ts).
Run: every public function of these files except armaCoefficients (one line).
Checked independently: fft and convolve (direct sums), diffinv round trip, ses/croston recursions, jarqueBera, cvLm (leave-one-out), decompose identity, scale invariance of the tests, dmTest mirror.
Not independently verified: stl and supsmu numerics, the unit-root statistics and p tables, ar burg/mle, holiday calendars (e.g. NYSE has no 2018-12-05 closing in the list; not checked against a source).

Confirmed: high 4, medium 10, low 3.
