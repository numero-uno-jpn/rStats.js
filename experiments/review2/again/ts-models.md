# ts-models: second reading (arima, kalman, autoArima, ets, forecastArima, armaTools, structTS, holtWinters)

| id | file:line (lib/src/timeseries) | summary | status | severity |
|----|----|----|----|----|
| T1 | autoArima.ts:196-211 | with xreg, D and d are chosen from y itself, not from y with the regressors removed: over-differencing, wrong model and forecasts | confirmed | high |
| T2 | ets.ts:699 | `damped: true` still considers trend "N" and can return an undamped/trendless model | confirmed | medium |
| T3 | ets.ts:839-842 | forecastEts with lambda + biasadj on a simulated-interval model throws "`fvar` must be provided" | confirmed | medium |
| T4 | arima.ts:917, 954 | predictArima newxreg documented as rows per horizon, read as columns per regressor | confirmed | medium |
| T5 | arima.ts:941-954 | predictArima with newxreg on a fit without xreg returns NaN predictions, no error | confirmed | low |
| T6 | forecastArima.ts:407, ets.ts:906, holtWinters.ts:231 | level out of range (120, -5; predictHoltWinters level 95) gives NaN or inverted limits silently | confirmed | medium |
| S1 | forecastArima.ts:385, ets.ts | level [0.95] taken as 0.95 % (forecast rescales levels in (0,1) to percent, I believe); documented as percentages | suspected | low |
| S2 | arima.ts:668 | CSS nCond = max(nCond, d+Ds+p+Ps), so with d>0 a given nCond does not come on top of the differencing (the variable nCondCss just above holds d+Ds+max(nCond,p+Ps) and is discarded) | suspected | low |
| S3 | autoArima.ts:203 | missing values removed before seasonal differencing, so ndiffs sees differences at lag m+1 across a gap (no changed d found in 60 simulated series) | suspected | low |
| S4 | arima.ts fit | constant xreg column with intercept: arbitrary split, variances 2e8, code 0, no warning | suspected | low |

## T1 (high)
```
setSeed(1); e=rnorm(60); x=i+3*sin(i); y=2+0.5*x+e
autoArima(y,{xreg:[x]})   -> arma (p3, q0, d1): ar1..ar3, xreg 0.46; aicc 173.28
forecastArima(y,{xreg:[x]}) (ARIMA(0,0,0), mean) -> aicc 156.90
```
10 of 10 seeds have ndiffs(y)>0 and ndiffs(lm residuals)=0. With a random-walk regressor, y=10+2x+e (n=100): ARIMA(4,1,2) instead of (0,0,0). Seasonal: y=3+4s+noise, xreg s of period 12: D=1 with sar1, sar2 (aicc 288.3 against 284.5 for D=0).
Why wrong: regression with ARIMA errors: differencing is for the errors; the data were generated with white-noise errors. forecast's auto.arima picks d and D from the regression residuals. The code's comment at line 212 speaks of "R first regresses ..." but the block only checks for complete cases; `dx` and `z0` are never replaced by residuals.

## T2 (medium)
```
setSeed(3); y=rnorm(60,{mean:50,sd:2}); ets(y,{damped:true}).method -> "ETS(M,N,N)"  (same with model "ZZN")
```
Expected a damped-trend model (forecast's help: "If TRUE, use a damped trend"; only NULL tries both). Cause: `dampedSet = trend0 === "N" ? [false] : ...` ignores options.damped for trend N.

## T3 (medium)
```
z_i = 20*1.03^i*(1+0.02 sin 7i), i<40
f=ets(z,{model:"MMN",lambda:0.5,biasadj:true}); forecastEts(f,{h:2,seed:1}) -> Error "`fvar` must be provided when `biasadj = TRUE`."
```
Without biasadj it works. For models without analytic variance `variance` is null and invBoxCox gets biasadj without fvar. forecast returns bias-adjusted forecasts (variance taken from the simulated limits/paths).

## T4 (medium)
```
f=arima(y,{order:[0,0,0],xreg:[x1,x2]})   // y = 1+2x1-3x2
predictArima(f,2,{newxreg:[[1,1],[0,0]]}).pred -> [3.01, 3.01]
```
By the doc comment ("Future regressor rows, one per forecast horizon") the rows are (x1,x2)=(1,1),(0,0), expected [0, 1]. The code reads newx[column][h]. Either the doc or the code is wrong; a square input is silently transposed.

## T5 (low)
`predictArima(arima(y,{order:[1,0,0]}),2,{newxreg:[[1,1]]}).pred` -> [NaN, NaN]; reg[k++] is undefined. Expected an error.

## T6 (medium)
```
forecastFromArima(fit,{h:1,level:[120]}) / forecastEts -> lower NaN, upper NaN
level:[-5]  -> lower 10.29 > upper 10.18
predictHoltWinters(hw,{nAhead:2,predictionInterval:true,level:95}) -> upr [NaN,NaN]
```
No warning in any of them; an error is due (a confidence level outside its range).

## Coverage
Read completely: arima.ts, kalman.ts, armaTools.ts, autoArima.ts, ets.ts, forecastArima.ts, scale.ts, structTS.ts, holtWinters.ts.
Run against independent calculations, all agreeing: arima ML (sigma2, loglik, predictions and se against the brute-force Gaussian), integrated arima against arima of the differences; predictArima; armaAcf, armaToMa, acf2Ar, arimaSim; makeArima, kalmanLike/Run/Forecast/Smooth (with missing) against the conditional Gaussian; structTS loglik and tsSmooth for level/trend/BSM; holtWinters and predictHoltWinters means against own recursion and a grid for the optimum; forecastEts means/variances against 200000 simulated paths (AAA, MAM, MAdM, MNM, ANA, MAA, MAN) and scale by 1e6; forecastArima with drift under change of units.
Run but not independently checked: tsdiag, forecastArima aicc, boxCox paths, ndiffs/nsdiffs.
Not covered: intervals of predictHoltWinters against an independent derivation, boxCoxLambda, kpss/adf/pp statistics, etsFixedInitial, the CSS path numerically.
Known patterns (one line each): holtWinters takes an unknown `seasonal` string as multiplicative in its recursions; short `newxreg` / `sStart` arrays give NaN.

Confirmed: high 1, medium 4 (T2, T3, T4, T6), low 1 (T5).
