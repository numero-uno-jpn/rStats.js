# loess (sixth round)
All scripts are in this folder (`fnm exec --using=v24.19.0 -- node X.mjs`; u.mjs = exact local least squares, data kinds).

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| L1 | loess.ts surfaceRow, `trust` / `o.reduced` | a vertex of lower degree hands the value to a local fit at x that is determined but 10-60 times as uncertain as the interpolant | confirmed | high | new (mid and old right) |
| L2 | surfaceRow, `size` against `MAX_RATIO * growth(other)` | the curve of predictLoess / loessSmooth jumps, or passes over within a sliver of x, where old and mid are smooth | confirmed | high | new (mid mostly smooth, old smooth) |
| L3 | surfaceRow, `level()`, `MAX_LOWER` | exact lines and parabolas are no longer reproduced in gaps; surface "direct" does reproduce them | confirmed | medium | new (old right; mid mostly right) |
| L4 | surfaceRow, `level()` | SE about 15 times too small in the part of the gap that uses `level` | confirmed (jump); that it is too small is an argument, no simulation | medium | new |
| L5 | loess(): `others` rows appended to G | n = 3000, skewed x: 156 s against 2.9 s | confirmed | medium | new |

## L1 (d1.mjs)
x=[58,57,40,40,40,40,40,40,40,33,57,62,40,40,23,40,40,40,54,40], y=[26.3,25,24.3,23.8,24.6,23.1,24.1,24.4,23.7,24.1,25.6,25.6,24.2,23.5,23,24,23.6,24.9,24.6,24.35]; predictLoess(loess(x,y),[48,50,51,52],{se:true}).
new 24.27, 29.03, 27.35, 23.59 (se .31 5.69 3.80 1.10); mid 24.27 24.45 24.56 24.68 (se about .33); old 24.28 24.45 24.56 24.69. y was made as 20 + 0.1 x + noise (sd about 0.5): truth 25.0 at 50. max(y) = 26.3.
Cause: the vertex at 40 has two distinct neighbours (`reduced`), trust = 0, and the direct fit at 50 is determined with sum of absolute weights 22. The comparison of sizes only works in one direction: nothing asks whether the local fit is the more uncertain of the two. The doc comment's reason for the design ("a slope can carry the noise of y to any size where the local fit is a mean") is the reverse here.
loessSmooth(x,y,{degree:2,family:"gaussian",span:.75}) shows the same: ... 24.3 30.5 28.9 27.6 23.7 ... for 24.3 24.4 24.5 24.5 24.6 in old.
Fairness: on average the new curve is no worse. rate.mjs (one value repeated in 30-75 % of rows, sd 0.6, 60 fits a row): curves off by more than 5 sd new/mid/old at n=30: 55 % 4/3/3, 65 % 5/4/3, 75 % 5/2/6; n=100: 65 % 0/2/2, 75 % 2/1/0. RMS error similar or slightly smaller.

## L2 (e3.mjs, e6.mjs, j1.mjs)
- Data of L1: at x = 49 new goes 24.350 -> 31.100 within dx = 4e-8. Largest step per 1/2000 of the range: mid and old 0.004.
- Ordinary integers: x=[5,24,24,3,5,10,1,11,11,10], y=[10.79,10.62,10.99,10.95,11.27,9.46,10.34,9.2,9.24,9.6], {degree:1,span:2/3}: at 17 new 9.189 -> 9.952 within 2e-8; mid, old 0.005 a step.
- Normal x, n = 10: x=[60.73,54.72,46.71,54.71,46.13,46.3,59.21,61.55,46.07,57.72], y=[10.75,9.53,9.81,9.63,10.44,10.64,11.07,11.06,9.97,10.12], same options: 8.91 at 50.4, 9.72 at 50.6 (mid, old 8.91, 8.91). Steep, not a true jump.
- One outlier (x = 1..9, 60): 22.08 at 32, 27.01 at 33.
- Rate, default options, noise sd 1, grid of 800, step over 1 (new/mid/old of 126 fits): one outlier kind 70/8/0, repeated value 59/5/5 and 32/0/0, many zeros 48/0/0, doses with 1 % jitter 20/0/0. Uniform, normal, exponential, integers, ages, years 0/0/0 there; with n 10-50, sd 0.3 and a step over .5 (old under .25): 0-2 of about 900 at default spans, up to 8 of 300 at span .5.
Cause: `other` changes at once from the level step (sum of weights 1), or from a fit whose neighbours lose a distinct value, to another; share is judged against its size, so share jumps too. That contradicts repairs.md ("It no longer jumps with the width of the gap", in the curve).

## L3 (e2.mjs, p1.mjs)
x=[.01,.01,.1,.1,1,1,10,10,100,100], y=x, defaults, predict at 40: new 33.241; mid 40, old 40, new with surface "direct" 40. At 30: 29.812, at 50: 47.410. x=[1..9,60], y=x at 30: new 27.753, others 30. The right value is x itself: any fit of degree 1 or 2 reproduces a line, and repairs.md says "every row of the fit reproduces constants and lines".
Why "direct" is right: localFit accepts the line up to a sum of weights of 100, surfaceRow only up to 3 (MAX_LOWER), then `level`, which reproduces constants only.
Rate at default span (10-60 rows), curve wrong by over 2 % of the range of y where old is exact: one outlier 76 of 160 (line) and 85 of 170 (parabola), two groups 24/160 and 26/150, log doses 140/170 and 120/140, lognormal 1/180 and 2/150. The values at the observations are exact wherever old's are, in all the cases listed.

## L4 (e4.mjs)
Outlier data, y=[1.3,1.8,3.4,3.7,5.2,6.4,6.6,8.3,8.8,40]: se at 25, 28, 32, 33: 4.35, 0.30, 0.29, 4.55 (old 4.35 4.55 4.58 4.55). The point 28 is 19 units from any observation; se .30 is below the se at the observation x = 9 (.41). `level` is a mean of the two ends and its row says nothing of the bias.

## L5 (t3.mjs, t4.mjs)
loess(x,y), x = exp(2 z): n=1000 2095 ms (mid 200, old 288); n=3000 155.7 s (old 2.9; another of my runs was active for part of it). x = exp(z), n=3000: 12.3 s against 2.8 s. The cost is m^2 n with m = 2 vertices + number of points not on the interpolant (176 of 1000 here); with statistics "none" 2.2 s against 0.5. loessSmooth, 70 % one value, n=1000: 3.9 s against 0.39.
Ordinary x, n=3000: 2.3 against 2.1 s (uniform), 2.3 against 1.7 (exponential).

## Ordinary data: exceptions at the observations (e5.mjs, n 6-200, spans .3-1, degree 1, 2)
fits with a change / fits, observations changed: uniform 0/584; normal 1/582 (1 point, .19); exponential 5/586 (5, max 5.2); integers 0-9 80/587 (405 points); integers 0-29 4/589 (8, .39); ages 1/591 (2, .39); years 2/599 (4, .18); lognormal 60/596 (187, max 6.4). All nearer the exact fit, except 93 points of integers 0-9 and 3 of integers 0-29. I did not list those 96 one by one; the farther cases I did look at (s2.mjs, other data) were at most 0.04, at levels where the full degree is not determined, with mid the same.
On a grid between observations the curve changed in 51/584 uniform, 84/582 normal, 132/586 exponential, 169/587, 81/589, 75/591, 89/599, 210/596 fits; 85 to 95 % of the points nearer the direct fit.

## Tested without a fault
- withoutRounding / `rounding` / trimmedSd: two to four predictors, 79,526 determined points against my own least squares (normalize, parametric, dropSquare, weights, spans to 1.6): 0 differ (mid and old: 3037 differ, up to 11.8). mp.mjs. A further 5 predictions whose exact row has weights over 100 differ by design.
- One predictor, surface "direct": equal to my exact fit to 1e-12.
- normalRows / orthogonalRows / centredFit: constants exact everywhere; unit 1e-6, 1e6, origin +45000, row order, affine y: 0 of 2200 fits change (old up to 380). i1.mjs. Reflection of x changes the interpolated fit in new, mid and old (k-d tree).
- Operator: rows, trace, enp, oneDelta, twoDelta, s, SE at the observations equal to those built from fits of unit vectors, with weights, cell, 1-4 predictors, both surfaces; symmetric family = Gaussian fit with weights times robustness. op.mjs.
- Fitted values at the observations when one x moves in steps of 0.1 % of the range: no more jumps than old, much smaller ones (cc.mjs), except two cases of a repeated value (1.0 and 1.7, old 0.01 or less) not followed up.
- NaN in new for finite old: only points without any neighbour of positive weight that I looked at (documented, D1221).

## Not reached
- op.mjs: a few fits with 3-4 predictors and undetermined quadratics change with the unit of a predictor (15 fits) or the scale of the weights (1 fit, 1e-4); not compared with old.
- anovaLoess only on one pair (F 1.424, mid 1.471, old 1.463; it follows the new enp and deltas). loessSmooth symmetric only for time and by i1's fits; R itself; n = 3000 for the 70 % spike.
