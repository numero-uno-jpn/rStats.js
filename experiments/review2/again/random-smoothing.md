# random/ and smoothing/ (second reading)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | smoothing/loess.ts, robustness loop of loess() (`const u = v / (6 * med)`) | family "symmetric": when the median |residual| is 0, every robust weight becomes 0 (0/0 too) and the fit is 0 everywhere | confirmed | high |
| F2 | random/gamma.ts rtRecycled, rfRecycled; random/beta.ts rbetaRecycled | vector parameters give NaN where the scalar call gives the documented limit (noncentral, infinite df; beta(0,0); huge shapes) | confirmed | medium |
| F3 | smoothing/loess.ts pseudoSolve (tol 1e-10), used by localFit | predictLoess, direct surface, far from the data: an exact quadratic is not reproduced; no warning | confirmed | medium |
| F4 | random/extra.ts rpareto option docs and @param | a and b documented the wrong way round ("a scale, b shape"; a is the shape, b the scale) | confirmed | medium |
| F5 | smoothing/loess.ts loess(): weights not checked | all-zero weights give fitted 0, s 0; a NaN weight (vector input) or a negative one is silently dropped from the fit; Inf gives all NaN | confirmed | medium |
| F6 | smoothing/loess.ts localFit/pseudoSolve | x scaled by 1e±80 or more: wrong fit, silently, although D1222 says loess is exact near 1e±300 | confirmed | low |
| S1 | smoothing/ppr.ts (ys, sums of squares) | y * 1e-200 returns the mean as the fit with gof 0; y * 1e200 gives NaN gof; no error (class of D1405, ppr not named there) | confirmed, known class, not counted | low |
| P  | smoothing/ppr.ts pprPredict | newx with fewer columns than the fit is accepted (length pattern) | pattern | - |

## F1
`x = 0..29; y = x.map(i => i < 20 ? 0 : i - 19)`
- `loess(x, y, {family:"symmetric", degree:0}).fitted` -> all 0 (also at x = 29, y = 10), s NaN. Gaussian fit there: 4.24.
- `y = x.map(i => i < 20 ? 0 : i); loess(x, y, {family:"symmetric", degree:1, span:0.3}).fitted` -> 30 zeros; data at x >= 20 are 20..29 and exactly linear.
- `y = x.map(i => i % 7 === 3 ? 50 : 5); loess(x, y, {family:"symmetric", degree:0, span:0.6})` -> fitted 0 0 0 ... (iterations 3 gives 5, 4 (default) gives 0).
Expected: a residual of exactly 0 is a perfect fit and has bisquare weight 1; a fit of 0 to data that are 5 and 50 is not a weighted mean of them.
Cause: med = 0 -> u = 0/0 (NaN) or r/0 (Inf); `Math.abs(u) < 1 ? ... : 0` gives 0 for all; localFit then has no rows and returns a zero operator.
Also: constant y, degree 0 -> fitted 5 but s NaN (6*med = 0 in the pseudovalues), expected 0.

## F2
- `rt(3, Infinity, {ncp:1})` -> [0.37, 1.18, 0.16]; `rt(3, [Infinity], {ncp:1})` and `rt(3, Infinity, {ncp:[1,1]})` -> NaN NaN NaN.
- `rf(3, Infinity, 5, {ncp:1})` -> numbers; `rf(3, [Infinity], 5, {ncp:1})` NaN. Same for `rf(3, [3], Infinity, {ncp:1})`.
- `rbeta(3, 0, 0, {ncp:0})` -> [0,0,1]; `rbeta(3, [0], 0, {ncp:0})` NaN. `rbeta(3, 1e308, 1e308, {ncp:1})` -> 0.5; with `[1e308]` NaN.
Expected: recycling a length-1 array equals the scalar (D0281, D0327, D0355 promise the limits).
Cause: the recycled paths call rchisq (NaN for infinite df) and divide without the scalar path's special cases.

## F3
`x = 0..19 / 19; q = 1 + 2x - 3x^2; f = loess(x, q, {surface:"direct"})`
`predictLoess(f, [v]).fit`: exact up to v = 20; v = 25 -> -33.6 (true -1824); 30 -> -40.7 (true -2639); 50 -> -69.1 (true -7399).
Two predictors (always direct): 6x6 grid on [0,1]^2, y = 1+a+b+a^2-ab: at (10,10) 21 (exact), at (30,30) 111.4 (true 61).
Expected: a local quadratic fit reproduces a quadratic exactly at any point where it is determined.
Cause: design centred at the far point is nearly collinear; normal equations, eigenvalues below 1e-10 of the largest are dropped. Far extrapolation only.

## F4
`setSeed(1); rpareto(1e5, {a:5, b:2})` -> min 2.00002, mean 2.503: the support starts at b and the mean is a b/(a-1) = 2.5, so a = shape, b = scale (dpareto and distributions/pareto.ts say the same). extra.ts says "a: Positive scale parameter; b: Positive shape parameter".

## F5
`x = 0..19/19, q = 1+2x-3x^2`
- `loess(x, q, {weights: x.map(()=>0)})` -> fitted 0 0 0 ..., s 0. Expected an error or NaN.
- weight NaN at row 3 (vector input) -> fitted finite, s NaN, no error (the formula form drops the row).
- weight -1 at row 3 -> accepted, row treated as weight 0 in the fit; no error.
- weight Infinity -> all NaN, no error.

## F6
`f = loess(x.map(v => v*s), q)` (same x, q): max|residual| 4e-15 at s = 1e8 or 1e-8; 0.018 at 1e-80; 0.114 at 1e-90/1e-100; 1.33 (enp 0) at 1e80/1e100. Cause: (x - x0)^2 and its square leave the double range in ZtWZ; pseudoSolve then drops the column.

## Coverage
Read in full (comment lines stripped for the long files): all 21 files of random/, ksmooth, loess, ppr, runmed, smoothSpline, tukeySmooth.
Ran against an independent calculation: every r* sampler (moments, 2e5 draws; no fault besides the above), rmultinom, r2dtable, rWishart, mvrnorm, all uniform and normal kinds (moments, state save/restore), Mersenne Twister against the MT19937 reference, nextRNGStream/SubStream against BigInt matrix powers, ksmooth (brute force), isoreg (own PAVA), runmed/tukeySmooth (mirror, direct medians), smoothEnds, smoothSpline/predict (scale, weights, numeric derivatives), nknotsSmspl, loess family, ppr/pprPredict.
No fault found: sample/sampleInt, rank.ts, rng/kinds/lecuyer/mt/streams, ksmooth, isoreg, runmed, tukeySmooth, smoothSpline (cases run).
Not covered: exact stream agreement with R (no R); supsmu (not in these folders); loess statistics (oneDelta, twoDelta) against an independent calculation; ppr's fit against an independent optimiser.

Confirmed: 1 high, 4 medium, 1 low (plus S1, known class).
