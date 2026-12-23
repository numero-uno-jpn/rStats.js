# Review: time series models (lib/src/timeseries)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| T1 | autoArima.ts:203-227 | with `xreg`, d and D are chosen from the raw series, not from the regression residuals | confirmed | high |
| T2 | autoArima.ts:193-211 | with `lambda`, d and D are chosen from the untransformed series | confirmed (identity; R not run) | high |
| T3 | arima.ts:939-957 | `predictArima`: short `newxreg` column, or `newxreg` for a fit without regressors, gives NaN with no error | confirmed | medium |
| T4 | forecastArima.ts:407, ets.ts:906, holtWinters.ts:231 | a level outside its range gives NaN, ±Inf or swapped limits with no error | confirmed | medium |
| T5 | holtWinters.ts:97,141 | any `seasonal` other than "additive" (also "add", "Additive") is fitted as multiplicative | confirmed | medium |
| T6 | holtWinters.ts:133 | `sStart` shorter than the period: SSE and all coefficients NaN, no error | confirmed | medium |
| T7 | ets.ts:842 | `forecastEts` with lambda + biasadj fails for every simulated model (MMN, AAM, ...) | confirmed | medium |
| T8 | arima.ts:917 | doc comment says `newxreg` is rows, code (and spec JSON) reads columns; rows in a square shape give wrong forecasts | confirmed | low |
| S1 | arima.ts (fixed + transformPars false) | non-stationary fixed AR (1.2): sigma2, loglik, se NaN, no warning or error | suspected (R not known) | low |
| S2 | forecastArima.ts:385 | `level: [0.95]` is a 0.95 % interval; forecast may read fractions as 95 % | suspected | low |

## T1 (xreg differencing)
x = random walk (100), y = 10 + 3x + N(0,1) noise (ts-models/t4.mjs).
`autoArima(y,{xreg:[x]})` -> ARIMA(3,1,0), sigma2 1.370, AR -0.64 -0.46 -0.28 (over-differenced noise).
`autoArima(y,{xreg:[x],d:0})` -> ARIMA(0,0,0), sigma2 1.085, coef 9.99, 3.03.
Expected d = 0: in regression with ARIMA errors, d is a property of the errors. ndiffs(y) = 1, ndiffs(residuals) = 0.
Same with a trend regressor (t2.mjs): y = 10 + 0.5t + noise gives ARIMA(3,1,0); the truth is d = 0.
Seasonal case: 11 monthly dummies, frequency 12: D = 1 is chosen, every dummy differences to 0, the 11 dummy
coefficients are reported as 0, sigma2 1.74 against 1.08 with D = 0, no warning.
Cause: `dx` for nsdiffs/ndiffs comes from `z0`/`x`. The block at 214-222 differences y and xreg only to raise
"0 (non-NA) cases"; its comment says R regresses first, but no residuals are ever computed.
The fuzz cases against R with xreg and no d (39 run) agree in d, D: they evidently do not separate the two.

## T2 (lambda differencing)
yy = exp(0.06 t + 0.4 noise), 120 values. `autoArima(yy,{lambda:0})` -> ARIMA(5,2,0), no constant, sigma2 0.243,
5th forecast 2676. `autoArima(log yy)` -> ARIMA(5,1,0) with drift, sigma2 0.175, exp of 5th forecast 1839.
Expected the same model: a Box-Cox lambda means modelling the transformed series (lambda 0 = log).
Cause: `z0 = x`; `lambda` is applied only inside `forecastArima`, after d and D are fixed.
59 fuzz cases with lambda agree with R in d, D; please run one such series in R before fixing.

## T3 (newxreg)
`predictArima(arima(y,{xreg:[x]}),3,{newxreg:[[1]]})` -> pred [13.02, NaN, NaN], warnings [].
`predictArima(arima(y,{order:[1,0,0]}),2,{newxreg:[[1,2]]})` -> pred [NaN, NaN], warnings [].
Expected an error (as forecastFromArima gives). Cause: only the column count is checked, and only when the fit has
regressors; `newx[c][h]` / `reg[k++]` run past the end.

## T4 (level)
`forecastFromArima(fit,{h:1,level:[L]})`: 100 -> [-Inf, Inf]; 150 -> NaN; -5 -> lower -0.66 > upper -1.08.
`forecastEts(ANN fit,{h:1,level:[150]})` -> NaN; -5 -> lower 142.16 > upper 141.65.
`predictHoltWinters(fit,{predictionInterval:true,level:95})` -> upr NaN, lwr NaN.
Expected a range error; simulated ETS models already throw ("'probs' outside [0,1]"). Cause: qnorm of an unchecked level.

## T5 (seasonal string)
monthly 48 values, alpha .3 beta .1 gamma .1: "additive" SSE 151.8; "multiplicative", "add", "Additive" all SSE 264.2,
and the result's `seasonal` is "add". Expected an error for an unknown value. Cause: `add` and the recursions test
`=== "additive"`; no validation.

## T6 (sStart)
`holtWinters(hw,{frequency:12,sStart:[1,2,3],alpha:.3,beta:.1,gamma:.1})` -> SSE NaN, 14 NaN coefficients.
Expected an error. Cause: `season[sIdx]` is undefined beyond the given values; the length is never checked.

## T7 (ets lambda + biasadj)
`f = ets(hw,{frequency:12,model:"MMN",lambda:0.5,biasadj:true}); forecastEts(f,{h:2,seed:1,npaths:200})`
-> "`fvar` must be provided when `biasadj = TRUE`." (also AAM with restrict:false; ZZZ fits can choose such models).
Expected forecasts: the user cannot supply fvar here; class 1-3 models work. Cause: `variance` is null for simulated
models and `biasadj` is still passed to invBoxCox.

## T8
`predictArima(fit2,2,{newxreg:[[1,100],[2,200]]})` for regressors (x, x^2), rows as the doc comment says:
pred [13.0, 314.1]; h = 2 uses x = 100, not 2. spec/.../predict-arima.json says columns, so fix the comment.

## Coverage
Read completely: arima, forecastArima, autoArima, kalman, armaTools, ets, holtWinters, structTS (.ts), scale, input.
Run: arima, predictArima, forecastArima, forecastFromArima, autoArima, ndiffs, nsdiffs, ets, forecastEts,
holtWinters, predictHoltWinters.
Read only, no fault found by reading: kalman*, makeArima, armaAcf, armaToMa, acf2Ar, arimaSim, structTS, tsSmooth,
tsdiag. No fault found in kalman.ts, armaTools.ts, structTS.ts.
Not covered: scale tests beyond what the code does, boxCoxLambda numerics, the helpers (optim, stl's nsdiffs,
decompose), comparison with R.

Confirmed: high 2, medium 5, low 1.
