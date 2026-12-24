# r5 / timeseries

Run everything with `fnm exec --using=v24.19.0 -- node <file>` in this folder. `or.mjs` is an independent reference for ARIMA: direct Gaussian conditioning (dense covariance of w, flat prior on the past levels, GLS), no Kalman filter.

| id | file:line | what | state | severity | origin |
|---|---|---|---|---|---|
| L1 | smoothing/loess.ts:243-255 (`centredFit`, `spread`, `aroundMean`), called at 342-344 | loess with two predictors, degree 2: values of 1e13 to 1e15 for data at 20 to 40, where all neighbours share one value of a predictor (or lie symmetrically) | confirmed | high | new in the second round (mid and old: finite, but drawn towards 0) |
| L2 | same | same place, two neighbours: the value runs off (-178, 1503, 9665 for about 25 to 35) as their weights approach each other | confirmed | medium | new in the second round |
| A1 | timeseries/arima.ts:487 (`F < 1e4`) | the likelihood counts one past level as an observation for d = 2, D = 1 with period >= 4, d = D = 2, and d = 1, D = 2 with period >= 7: nobs one too many, sigma2 1.5 to 4 % small, logLik 3 to 6 low | confirmed | medium | older (old = mid = new; very likely R's own); the level-free filter keeps it |
| A2 | timeseries/arima.ts:487 | after a gap with d = 2 (20 to 30 steps) an ordinary observation drops out as soon as F passes 1e4; F depends on the AR coefficient, so the likelihood jumps by 6, and the search can stop at the jump: SE NaN | confirmed | medium | older; new is the warning, whose reason is wrong |
| A3 | timeseries/arima.ts:1039-1046 (`isOwnFit`) | two local maxima: R's treatment is kept at the lower one, so a shift of the series still changes the result (logLik by 0.13 to 0.30, sigma2 by 8 %, SE by a factor 2 to 3); 3 of about 610 random models | confirmed | medium | incomplete repair |
| A4 | timeseries/arima.ts:811, 1109 | method "CSS" with gaps: a slope that no complete difference contains is returned as its starting value with SE Infinity, no error and no warning | confirmed | low | older (value 0 before, now another number) |
| A5 | timeseries/arima.ts:562-592 | a season never observed: its forecast is 0 up to some level and the level beyond it (the SE, 285 for sigma 0.35, says it is not determined) | confirmed | low | incomplete repair |

## L1
`node lmin2.mjs`. Two doses, x1 = 1..12 at each, y = 20 + x1 + 3 dose + noise within 0.4:

    const X=[],y=[]; for(let i=1;i<=12;i++) for(const d of [0.2,1.7]) { X.push([i,d]); y.push(20+i+3*d+((i*7+(d===0.2?0:3))%5-2)/5); }
    predictLoess(loess(X,y,{span:0.3}), [[1.5,0.5],[2,0.5]]).fit      // new: -1.00e15, -6.5e14

y lies between 21 and 38, and the surface it comes from is 23.0 and 23.5 there. 46 of the 111 points x1 = 1, 1.1, ..., 12 at dose 0.5 are beyond +-200 (span 0.4: 34; doses 0.7 and 5 at 1, 10 values of x1, span 0.5: 5 of 91). No warning.
`node l3.mjs` counts errors above 5 over 666 predictions: degree 2 new 112 (max 1.3e15), mid 623 (max 23: the pull towards 0 that was to be repaired); with `parametric: [1]` (the usual setting for a two-level predictor) new 447 (max 6.7e15), mid 27 (max 17). Degree 0 and 1: new right.
Fitted values too, for a row of weight 0: `node lp2.mjs`, seed 283 (n 47, span 0.4): -6.5e14 at an observation of 21.6; seed 1015: -5.3e14 at 27.9 (old and mid 6.8 and 8.2).
Why: where all neighbours have x2 = c, the weighted mean of x2 is c only up to rounding, so `spread` is 1e-16 and not 0, and `|| 1` does not catch it. The column becomes a constant +-1, x1 x2 a copy of x1, and at x0 with another x2 the scaled coordinate is 1e15. The same with a square that is constant (x2 at +-1 around the mean): its demeaned column is rounding residue, which `pseudoSolve` scales to length 1. It also shows without an explosion: `node l288.mjs`, weight-0 row 5: 4.6489 with x, 4.4932 with 1000 x + 45000, although loess does not depend on the unit or origin.
Expected: a spread, or a demeaned column, that is rounding beside the size of its values is 0 and is dropped.

## L2
`node lmin.mjs`, last block: x1 = 1..10 at doses 0 and 1, span 0.15, at (x1, 0.1): x1 = 5.3: 24.49; 5.4: 23.59; 5.45: 21.60; 5.499: -177.6 (the surface: 25.6 to 25.8, linear in x1). `lp2.mjs` seed 1424: neighbours (6.4, 0) y 26.94 and (6.1, 0) y 25.51, at (8, 0): 9665; the line through the two gives 34.6. The demeaned square is nearly 0 as the weights become equal, the scaling to a unit diagonal gives it half of the slope, and at x0 it is large. For one predictor the degree goes down (right); for several the loop never does, because `aroundMean` always returns something.

## A1
`node nobs.mjs`: ARIMA(0,d,0)(0,D,0)s without a parameter, 70 values without gaps. The likelihood of the differences is by definition that of 70 - d - D s normal values.

    (0,2,0)(0,1,0)4: new nobs 65, sigma2 1.26925, logLik -104.454;  right: 64, 1.28907 (mean of the squared differences), -98.938
    (0,2,0)(0,1,0)12: 57, 1.32573, -92.323;  right 56, 1.34933, -87.850
    (0,1,0)(0,2,0)12: 46, 1.43853, -78.018;  right 45, 1.47047, -72.528

Not for the other orders tried (periods 2, 3, 4, 6, 7, 12). The prediction variance of the last past level is below 1e4 although it is controlled by the prior (the d + D s variances multiply to about kappa^(d + D s), and the first are above kappa). The state is not affected, so forecasts are right and their SE 1 to 2 % small. In the docs' words "that of the series without its level" is not this value.

## A2
`node last.mjs`, last block; `node gap.mjs`. AR(1) on second differences, n = 90, values 41 to 60 missing, arima(y, {order: [1,2,0]}): ar1 0.4569, varCoef -5.7e-7, warning "no standard error for ar1: the likelihood is not curved downwards at the estimates". Direct conditioning: a smooth maximum at 0.457, logLik -106.726, SE 0.103. With ar1 fixed the library gives -106.726 (nobs 68) at 0.458 and -100.808 (nobs 67) at 0.460: the observation after the gap has left the likelihood. In 4 of the other 5 series of gap.mjs nobs is 1 short and logLik 5.9 to 6.7 too high (AIC 12 to 13 too low), ar1 off by up to 0.02.

## A3
`node loc.mjs 1000`: seed 1078, ARIMA(2,1,1)(0,1,0)4, n 34, no gap: levels 0, 50, 1000, ..., 1e5: ma1 -0.517 (SE 0.464), logLik -43.793; level 300: ma1 -1.000 (SE 0.142), logLik -44.092. Seed 1061, (1,1,1)(0,1,1)4: level 300 logLik -83.384, all others -83.560: there the other levels miss the maximum. `node fa.mjs new 0`, seed 153, (1,1,1)(0,1,0)4 with a gap: level 7000 steps: logLik -138.483, sigma2 1.0565, SE of ma1 2.1 times as large; levels 0, 20, 300, 1e5: -138.352, 0.975. The same differences in all cases, so all must agree. Both checks of `isOwnFit` start from R's estimates and stay in the same local maximum; the logLik of the fit from `start` without the level is never compared. (1061 and 1078 give the same at level 300 in 1.49.1.)

## A4
`node css.mjs`: seeds 458, 735, 672 (d = 2 and D = 2, gaps): coefficient 1.40664, SE Infinity, no warning (old: 0, Infinity). The CSS uses complete differences only, `regressorsIdentified` all observed rows; `!(var >= 0)` lets Infinity pass.

## A5
`node last.mjs`, first block: quarterly series, third quarter never observed, level 3000: forecasts 3006, 3011, 2.9, 3004; level 45000: 45006, 45011, 45006, 45004.

## Tested without a fault
- arima.ts, all hunks: about 610 random models, 370 of them by ML or CSS-ML (d and D 0 to 2, period 2 to 12, gaps at start, inside, end, 0 to 3 regressors with origins to 1e5, a fixed slope, transformPars both) at 4 or 5 levels to -3e5: where nobs is right, logLik, sigma2, forecasts and SE are those of direct conditioning (logLik within 0.02; near a unit root within 0.3), and do not depend on level or origin. Largest effect of the switch between the two treatments on 147 ordinary models: 0.017 SE in a coefficient, 9 % in an SE, 0.006 SE in a forecast (jump.mjs).
- The collinearity error: in the random models only where the rank of (removed series, regressors) over the observed rows is deficient, and always there; dates, dates^2 and ^3, Unix time in s and ms, dummies, Fourier terms, year, prices at 1e8 (reg.mjs): right in all.
- fixed ARMA coefficients, init, hessian "exact", kappa given, tsdiag at 4 levels.
- forecastArima: 382 series at 5 levels, units 0.01 to 50, drift, regressor, gaps: only A3. Exact patterns in autoArima (step per season, gap, 0.1 units, + 45000, line, period 12): right.
- `level`: 0.005, 0.5, 0.95, [0.8, 0.95], 5, [0.5, 95], [5, 0.5, 95], 0, 1, [0.5, 1], 99.99 in forecast (series, ets, arima, forecastArima, stlm, HoltWinters), forecastEts, forecastFromArima, forecastStlm, meanf, naive, rwf, snaive, ses, holt, hw, thetaf, stlf: right.
- arima0 with frequency 4.5, 4.9, 7.45, 1.5, 0.5: as arima.
- loess: 500 designs, one and two predictors, few distinct x, weights with 0, symmetric, degree 0 to 2: y + 2000, 1000 x + 45000, and 8697 points against an independent least squares fit where the polynomial is determined: right, except L1.

## Not reached
- autoArima: only about 18 searches (slow on the loaded machine), 8 of them with d and D given: no fault from the changes. With d = 0 chosen for an I(2) series the model differed by level (many local maxima, no differencing; not followed up).
- CSS estimates of models with few complete differences depend on the level through the search (many local minima); not separated from 1.49.1.
- "Refit to new data" and "simulate from a fit" have no function in the library. structTS is refused by forecast (older).
- Read only: acf.ts, the `alternative` fields of dmTest, adfTest, ppTest and runsTest, forecast level conversion for tslm and croston.
- R itself was not run: "very likely R's own" in A1 is a guess from the unchanged code and its comments.
