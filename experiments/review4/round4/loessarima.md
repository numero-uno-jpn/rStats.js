# Review of loess.ts, smoothSpline.ts (one hunk), arima.ts, forecastArima.ts (comment only)

Scripts in this folder: h.mjs (three bundles, generator, exact local least squares by QR), a.mjs / fc.mjs (dense Gaussian likelihood
and forecasts of an ARIMA, with gaps), l1-l9 loess, a1-a9 arima, e1-e5 the evidence. Run: `fnm exec --using=v24.19.0 -- node <file>`.

| id | file:line | what | status | severity | kind |
|---|---|---|---|---|---|
| LA1 | smoothing/loess.ts localFit (`isSteady`, the loop `deg--`, the caller's `cell`) | surface "interpolate": where a group of points is followed by a wide gap, the VALUE at the group's last vertex is refitted with a lower degree (down to the plain weighted mean), not only its slope: fitted values at data points are wrong | confirmed | high | new in 1.49.2 (old and mid right) |
| LA2 | smoothing/loess.ts `withoutRounding` / predictLoess | the data are snapped, the points of newdata are not: predictLoess at an observed x gives NaN where the neighbourhood is one tied group | confirmed | medium | new in 1.49.2 (old and mid right) |
| LA3 | timeseries/arima.ts `reportedResiduals`, forecastArima.ts:305 | d + D of 3 or more with a strong AR part: sigma2 and logLik are now those of the differences, but the residuals still come from the filter with the prior; forecastArima's sigma2 (its forecast standard errors, squared) is made of them: up to 6.8 times too large | confirmed | medium | incomplete repair (old and mid wrong too) |
| LA4 | timeseries/arima.ts `highest` / `isSaddle` | the estimates are not always the highest maximum: 0.05 to 1.07 log-likelihood units below in about 4 % (35 of 921) of small random models with ARMA terms on both sides | confirmed | low | older (limit of the repair) |
| LA5 | smoothing/loess.ts RANK_TOL | degree 2 with 2 to 4 nearly collinear predictors (correlation 0.99999 and up): fitted values up to 1 from the exact local least squares though it is well determined (sum of absolute weights below 3) | confirmed | low | older (new is nearer than old) |

## LA1
```js
const x=[],y=[];for(let i=0;i<20;i++){x.push(i*.15);y.push(20+4*i*.15)}for(let i=0;i<20;i++){x.push(720+i*.15);y.push(40)}
loess(x,y,{span:.3,degree:1}).fitted.slice(14,20)
```
Two measuring sessions of 3 hours, 30 days apart; in the first y = 20 + 4 x without noise.
old, mid: 28.4 29 29.6 30.2 30.8 31.4 (s 2e-5). new: 28.4 29 29.6 30.2 **29.98 29.46**, s 0.37, no warning (degree 2: the same, s 0.39).
Right is 28.4 ... 31.4: the neighbours of each of these points (12 nearest) lie exactly on a line, and a local polynomial of degree 1 or 2
reproduces a line. `surface: "direct"` gives 31.4 in the new version too.
- Jump: with the gap G instead of 717, fitted[19] (degree 2) is 31.4000 for G = 287.5369 and 29.4601 for 287.5370.
- Noise 0.3, 30 points at 0.1 steps per session, true 31.6 at x = 2.9: span 0.3 / 0.5 / 0.75: old 31.28 / 31.44 / 31.46, new 29.48 / 27.96 / 25.78; s 0.28 -> 0.43 / 0.63 / 1.27 (e1.mjs).
- Curve 20 + 30x + 40x^2 on [0, 1], gap 190: true 90, old 90.13, new 72.48, s 0.52 -> 3.09 (l3.mjs). For degree 2 the first step (to degree 1) is taken from a gap of 40 widths on: largest error 0.26 -> 0.94.
- Random designs (l4.mjs, y = 20 + 10 log(x + .05), noise 0.3): two sessions: 108 of 240 sets have a data point where new is more than 2 worse than old; exp(2.5 z): 11 of 240; 1/u: 9 of 240.
The cause: `found` takes value and slope together from the lower degree. Only the slope is multiplied by the width of the cell; the value
of the full degree there has a sum of absolute weights of 1 to 3. Suggestion: keep the value of the highest degree whose `growth(v)` is in
bounds, and lower the degree for the slope only (the cell inside the group also uses that slope, so better a slope for each side).
repairs.md line 21 says "the slope at the edge of the group is that of a lower degree"; the value is too.

## LA2
```js
const X=[],Y=[];[.1,.2,.3,.4,.5,.6,.7,.8].forEach((d,k)=>{for(let j=0;j<5;j++){X.push(d===.3&&j%2?.1+.2:d);Y.push(25+10*d+(j-2)/5)}});
const q=loess(X,Y,{span:.1,surface:"direct",degree:1}); q.fitted[11]; predictLoess(q,[.3,.1+.2]).fit
```
fitted[11] (x = 0.1 + 0.2) = 28; predictLoess: old, mid [28, 28]; new [28, **NaN**], no warning. Right is 28: x is one of the observations,
and predict at an observation is its fitted value (the direct surface). The group was moved to 0.3; the point 0.1 + 0.2 is then 5.6e-17
from its 4 nearest neighbours, all at the bandwidth itself, so all weights are 0. Also with two predictors, where "direct" is the only
surface: 15 cells of 4, span 0.05: 6 of 60 predictions at the data NaN, fitted none (l5.mjs). Needs n * span <= the size of the tied group.
Suggestion: snap newdata to the data's groups by the same tolerance.

## LA3
e5.mjs: (2,2,0)(0,2,0)4, 60 values, AR of the simulation (1.94, -0.942), method "ML", seed 2:
arima sigma2 0.504126, equal to the dense likelihood of the 50 differences (0.504126). The residuals after the first 10: -8.07, 9.13, 1.66,
0.29; the standardised innovations of the differences (Cholesky): -1.19, -0.26, 1.66, 0.29; the later ones agree to 1e-7. Their sum of
squares must be nobs * sigma2 (the definition of the concentrated sigma2); it is 6.83 times that. forecastArima: sigma2 3.589, right
0.525 = 25.21 / 48; the forecast standard errors 2.6 times too large. Seed 1: 1.764 for 0.838. (2,2,0)(0,1,0)4 seed 2: 0.687 for 0.537.
Usual size: 20 series each: AR 0.97 with d = D = 2 up to 1.04; (1.94, -0.942) with d = D = 1 up to 1.02; ordinary AR parts 1.000.
arima + predictArima are right (they use sigma2 of the likelihood).

## LA4
a1.mjs, multi-start with the dense likelihood. Seed 1, (0,2,2)(1,1,1)4, n 45: found (0.050, -0.142, 0.684, -0.571), at
(0.098, -0.120, -0.662, 1.000) the log-likelihood is 1.072 higher. Seed 52, (1,1,1)(1,1,0)4 "ML": 1.00 lower than at (1.000, -1.001, 0.373).
Seed 195, (1,1,1): (-0.105, 0.131), 0.27 below (0.920, -0.864). Mostly an MA root on the unit circle, or AR and MA that nearly cancel. The
docs claim "the highest found from the same starting points", which holds; no case where the old estimates were higher in the same likelihood.

## LA5
l8.mjs: p = 2, sd 0.01 about a common t in [0, 10], span 0.75, degree 2: 40 of 360 values differ from the QR solution, up to 0.29 (old 192, 0.60); p = 3: up to 1.03.

## Tested without a fault
- loess, one predictor, direct: 66,710 fitted and predicted values of 1,500 data sets (ties, integers, clusters, log-normal, doses, weights, spans 0.2 to 1.5, degrees 0 to 2): equal to the exact local least squares (1e-5) wherever its sum of absolute weights is at most 100 and the polynomial is determined; beyond that (941 values, none at a data point) near the data where the exact value runs to 1e5.
- Two to four predictors: the same check, 40,254 values: only LA5.
- Doses jittered by 1e-13 to 1e-2 of the range: no values of 1e3 to 1e12 any more. Up to 27 (one predictor) and 78 (two) outside the range of the data remain at jitters of 1e-4 to 1e-3: the limit of 100 allows that.
- y + 45000, y * 1e6, x * 1e-6, 1e6, 0.3937, row order, weights 3 against none, extrapolation outside the range: right (y + 45000 up to 3e-3 in 7 of 400, old 80 of 400; x + 2000 0.08 in one symmetric fit). SEs of weighted fits differ from 1.49.1 on purpose.
- arima: about 920 fits with d, D 0 to 2, periods 1, 4, 12, with and without gaps, at y + 0, 100, 45000: logLik, sigma2, nobs equal to the dense likelihood in every one (0.02; 0.2 %). 394 more with regressors, fixed coefficients and period 7: logLik right, standard errors within 15 % of the dense Hessian where that is stable, never below the old maximum.
- Forecasts and their SEs from the other filter: equal to the exact recursion of the differences to 1e-8 of an SE in 24 series, up to d = D = 2 with period 12 and AR roots near 1 (predictArima).
- method "CSS": sigma2 equal to the definition in 400 fits with gaps; without gaps as 1.49.1.
- The new warning: 484 fits: given exactly where the AR root is below 1.0001 (one case), none on ordinary series.
- autoArima, non-seasonal, stepwise false: 33 series at 0, 100, 45000: the AICc is the lowest of all fits by hand, the choice is that of 1.49.1.
- Time against 1.49.1: arima 1.3 to 2.9 times, up to 4.6 with gaps (airline 191 for 124 ms, with gaps 444 for 152 ms, 1000 values with gaps 181 for 39 ms); seasonal autoArima 5.7 for 4.4 s; loess about the same.
- naCells in predictArima and predictSmoothSpline: "", null and NaN give NaN.

## Not reached
Estimates with period 7 or 12 and seasonal ARMA terms against multi-start; a kappa given; `nCond`; autoArima's seasonal and stepwise search by hand; regressors that are nearly collinear;
one-step fits of forecastArima as such; loess `parametric` / `dropSquare` / `cell`. method "CSS" with a non-invertible MA part ends in local minima that depend on the level of the series (seen in a5.mjs; not followed up, not compared in detail with 1.49.1).
