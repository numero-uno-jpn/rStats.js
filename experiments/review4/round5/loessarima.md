# loessarima (round 5 of repairs, 1.49.2)

| id | file:line | what | state | severity | new / incomplete / older |
|---|---|---|---|---|---|
| L1 | smoothing/loess.ts:558 (vertexFit), 624 and 658 (MAX_TERMS = 50) | surface "interpolate", degree 2: an OBSERVATION beside a vertex whose slope comes from near-ties gets a fitted value 10 to 47 sd off (-19.13 for data at 26.3 to 28.5); enp 1616 for n = 26; no warning | confirmed | high | new: old.mjs and mid.mjs right (27.50) |
| L1b | same | the same with near-ties of 1e-3 (75.87 for y = 33.1) | confirmed | high | incomplete against 1.49.1 (127.85), new against mid.mjs (33.03) |
| L2 | smoothing/loess.ts:445 (1 - 1e-12) with 499-503 (slope from the normal equations) | surface "interpolate", degree 1 (default of loessSmooth): x such as 2000.1, 2000.2 with ties: the slope row at a vertex does not add up to 0; a constant series of 100 is fitted as 125 | confirmed | high | incomplete repair (old = mid = new here; degree 2 is repaired) |
| L3 | smoothing/loess.ts:142 (trimmedSd) | two or more predictors, normalize: a 0/1 predictor with at most 10% ones gives another fit than the same one coded 1/2 | confirmed | medium | older (same in 1.49.1) |

## L1
`e1.mjs`, `r.mjs`:
x = [1,1.00001,1.99999,2,2,2,2,3,3.00001,3.00001,3.00001,3.00001,3.99999,3.99999,4,4,4,4,4,4,4.00001,5,5,7,7,7]
y = [33.8,32.5,35.1,34.4,33.5,35.2,32,35.8,33.2,36.1,36.2,36.4,32.4,33.4,34,34.6,34.8,33.8,34.4,34.6,35.1,33,33.2,28.5,26.3,27.7]
`loess(x, y)` (all defaults): fitted at x = 7: new -19.133, mid 27.500, old 27.500. enp 1616.2 / 6.00 / 6.99, s 2.005 / 1.072 / 1.098.
predictLoess(fit, [7], {se: true}): new -19.13, se 46.5, df 1.02; old 27.50, se 0.63, df 19.0. anovaLoess: p NaN (old 0.0725). loessSmooth(degree 2, span .75, gaussian) ends at -19.13 too.
Why 27.50 is right: it is the mean of y at x = 7 (the local quadratic at an end dose with three doses in reach passes through its mean), `surface: "direct"` of new.mjs gives 27.500, my own weighted QR gives 27.500, and x rounded to integers (a change of 1e-5) gives 27.500 in all three versions.
Cause: the slope at the vertex 5 is -1.18e5 (absolute weights 1.2e5, decided by the 1e-5 between the near-ties). The observations at 7 are not at a vertex (the last one is at 7.03), so h1 = 4e-4 times that slope enters: the terms are about 50, which MAX_TERMS allows. The limit lets an error of 50 times the noise through also at an observation, where the local fit has absolute weights of about 1. The repair before this one (mid) lowered the degree of such a vertex.
Rate (`h2.mjs`: 4 to 7 doses, unequal numbers, x read to 3 to 5 decimals, n 12 to 36, degree 2): of 19940 data sets 272 (1.4%) have an observation more than 2 off while mid or old is within 1; old within 1 in 155 of them, mid in 245. Largest 47. With equal numbers per dose none in 6000 (`h1.mjs`).
The same between the points, for a nominal dose: seed 9585 of `g3.mjs` (observation at 3.9999644), predictLoess at 4.000001: new 22.47, mid 34.478, old 34.478, exact 34.478 (data 27 to 37). This is beside the point, not in the middle of a gap.
Possible repair: at a point where the local fit itself is well determined (absolute weights of a few), compare the terms of the interpolant with those, not with 50.

L1b: x = [0.998,0.999,1.999,3,3.001,3.998,3.999,4,4,4.002,4.002,4.002,5.001,7,7.002,7.004,9.996,9.999,10], y = [32.1,31.8,33.7,34.5,36.1,34.3,34.1,33.3,34,35.7,35.1,34.6,33.1,30.5,29.1,28,24.7,24.7,24.7], span 0.6: at x = 5.001 (y 33.1) new 75.87, mid 33.03, old 127.85, exact 33.10; enp 597 / 6.2 / 2902.
Between the doses (`f3.mjs`, jitter 1e-3): curve more than 4 from the exact local fit where that is well determined (absolute weights below 5) in 418 of 1418 data sets (mid 14, old 502). So repairs.md line 13 ("doses off by 1e-9 to 1e-3 ... now left out") no longer holds for "interpolate" at 1e-3 and partly 1e-4. If that counts as "the middle of a wide gap" it is the accepted case; L1 is not.

## L2
`e2.mjs`:
x = [2000,2000.1,2000.1,2000.1,2000.2,2000.2,2000.2,2000.2,2000.2,2000.2,2000.3,2000.4,2000.5,2000.5], y = [100,102,99,103,101,103,102,102,103,102,104,106,106,104]
`loess(x, y, {degree: 1})`: fitted at 2000.3 is 129.52 (data 99 to 106) in new, mid and old. With (x - 2000) * 10 all three give 103.52. A shift and a change of unit of x must not matter. With y = 100 everywhere the value is 125.00, where every least squares fit gives 100. loessSmooth (defaults) of that constant: 100, 114.58, 75.51, 110.50, 101.75, 100, 100, 100.
Cause: a point at the bandwidth is at u = 1 - 7e-12 through the rounding of 2000.1 - centre, just past the guard 1 - 1e-12, and gets a weight of about 1e-34. The normal equations scaled to a unit diagonal then have off-diagonals of 1e-17, taken as 0 by the Jacobi rotations; nothing is "dropped", so centredFit (which corrects the sum) is not used, and the slope row adds up to -10 and +10 (= 1 / 0.1) instead of 0. (The sum of the rows at the vertices was printed; the size of the weight and the step in the rotations are from reading.)
Rate (`e3.mjs`, constant series, n 15 to 40, 6 to 13 values, span 0.3 to 0.75, degree 1): step 0.1 at 2000 or 2020: 60 of 699 wrong, up to 25%; 0.1 at 1000: 34; 0.02 at 500: 39; 0.01 at 300: 13 (up to 0.3%). Degree 2: 0 (old 139: repaired). Steps 1/12 and 1/4 at 2000, and 0.1 at 45000: 0.
Possible repair: a guard that grows with the rounding of x (about 4 eps max|x| / h), or the slope row corrected to the sum 0 as in centredFit.

## L3
`d1.mjs`, `r.mjs`: n = 30, second predictor 1 for the first three rows, else 0; `loess(rows, y, {degree: 1})`: fitted 47.170, 46.816, 43.814, 39.788; coded 1/2, 2/3 or 5/6: 47.120, 46.754, 43.900, 39.825. A constant added to a predictor must not matter. The scale of that predictor is 2.8e-17 in the first coding and 1 in the others: the trimmed sd of the centred, all equal values is rounding instead of 0. 121 of 399 random data sets with 1 to 3 ones of 30; differences up to 0.1 to 0.5 sd where looked at. In one set of `m1.mjs` (seed 2447, four predictors, two of them binary) a point was NaN (old 0) for this reason (suspected, not traced).

## Looked at, not reported as faults
- Skewed predictors (lognormal, sdlog 1.5 to 2; `e1.mjs`): in 68 and 181 of 699 fits an observation at the top is more than 3 sd from its local fit, up to 59 sd, the same in old and new: R's interpolant below the limit of 50. In populations (seed 2831 of `one.mjs`) 218.8 for y = 90.9 (old 231.9, local fit 90.9, enp 102 at degree 1). Older, as R; the limit catches little of it.
- A group of ties at least as large as span n at the end of the data: NaN with a warning (old: near 0), D1221. 11 of 699 of the constant series.

## Hunks tested without a fault
- localFit, neighbourhood, centredFit, orthogonalColumns, share and shortest, direct surface: 5667 random fits (`m1.mjs`; 1 to 4 predictors, degree 0 to 2, span 0.3 to 2, weights with 0, normalize, parametric, dropSquare, correlated at 0.99999) against my own QR: equal to 1e-5 wherever the polynomial is determined (but the L3 set); better than mid and old for collinear predictors.
- L = H G with the extra rows, enp, traceHat, oneDelta, s, SEs, predict at the data, points between two near-ties, data 1e-10 apart, rounding ties, offsets 2000 and 45000: 2966 fits (`i1.mjs`) against the operator rebuilt from unit responses: no difference.
- snapper: predict(x) = fitted(x) in all of these.
- shareOf, surfaceRow: no jumps under changes of 1e-8 (old has 38 in near-tied data, new 1), units 1e-6 and 1e6 (`j1.mjs`, 8743 fits).
- arima, innovationsGivenLevels, residualsWithoutPrior, the border PRIOR_SHARE: 68813 fits with fixed coefficients (`a3.mjs`; d 0 to 2, D 0 to 2, period 3, 4, 6, AR -0.8 to 0.999, MA, gaps, regressor, levels 0 to 1e4) against innovations computed from the covariance matrix of the contrasts: sigma2 within 1.2%, nobs sigma2 = the sum of the squared residuals within 1.6% (both the documented 1% share), single residuals within 0.6 sd (mid up to 3.3, old up to 53); NaN only at missing values.
- arima with estimated coefficients, forecastArima's sigma2 and fitted, tsdiag, boxTest, units 1e-6 and 1e6: consistent (`a4.mjs`, `c1.mjs`). With kappa = 1e5 and nCond given the results equal mid in the 11 cases printed.

- Spans 0.1 to 2, `cell` 0.05 to 1, weights 1 to 1e-4: 1554 operator checks (`i3.mjs`) without a difference in L, enp, one.delta, s or the SEs; 2204 comparisons with old and the exact local fits (`k1.mjs`) on ordinary data: nowhere is new worse than old.
- autoArima (d = 2, D = 1) and accuracy, four series (`c2.mjs`): equal to mid; RMSE = that of the fitted values.

## Not reached
- More than one regressor in arima; gaps that leave a season unobserved, with the new residuals.
- ppr and stl have their own smoothers and do not call loess; loessSmooth is the only function that does.
