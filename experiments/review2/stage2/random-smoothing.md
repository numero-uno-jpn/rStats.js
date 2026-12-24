# Random numbers and smoothing: review

Paths are under stage1/lib/. Scripts here: g1.mjs, g2.mjs (+gof.mjs: distributions), p1-p4.mjs (probes).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| S1 | src/smoothing/loess.ts:459-463 | symmetric family: median abs residual 0 gives every robustness weight 0; fit/curve silently 0 | confirmed | high |
| S2 | src/smoothing/loess.ts:571 | predictLoess of a 2+ predictor fit, newdata with too few columns (or a plain vector): returns 0 | confirmed | medium |
| S3 | src/smoothing/loess.ts:221-246 | local fit with no positive weight returns 0, not NaN (zero-weight block; predict at Infinity or very far, direct surface) | confirmed | medium |
| S4 | src/smoothing/smoothSpline.ts:328 | y near 1e±160: criterion Inf or 0 everywhere, a near-straight line is returned (df 2 instead of 20) | confirmed | medium |
| S5 | src/smoothing/tukeySmooth.ts:116 | split test multiplies two differences: underflows, 2-flats not split for tiny data | confirmed | medium |
| S6 | src/smoothing/runmed.ts:173 | Infinity together with NaN: "+Big" is smaller than Infinity, medians become NaN | confirmed | medium |
| S7 | src/random/gamma.ts:323,332; beta.ts:190 | rt/rf/rbeta with ncp: a vector parameter skips the limit cases of the scalar path (NaN or Inf instead) | confirmed | medium |
| S8 | src/smoothing/ppr.ts:194,201 | y near 1e160: gof and fitted NaN; near 1e-200: treated as constant; no warning | confirmed | low |
| S9 | src/smoothing/ksmooth.ts:173-186 | isoreg is O(n^2) | confirmed | low |

## S1
`x = 1..20; y = x.map(i => i <= 11 ? 0 : i - 11)`
`loessSmooth(x, y, {evaluation: 20}).y` -> twenty zeros (data rise 1..9 over x = 12..20).
`loess(x, y, {family: "symmetric", span: 0.5})` -> fitted 7.31, 7.07 at x = 19, 20 (y = 8, 9), s = NaN, warnings [].
Expected: the curve follows the rise. The data there are exactly linear; lowess(x, y) gives 3..9 and family "gaussian" 0..8.97.
Cause: `u = r / (6 * med)` with med = 0 is NaN for r = 0 and Infinity otherwise; both get weight 0, so every local fit is empty (see S3) and gives 0. loessSmooth is symmetric by default, so data with many zeros reach this. No guard for med = 0 (or med negligible against the scale of y).

## S2
`X = 1..20 .map(i => [i, (i*7)%11]); m = loess(X, X.map(([a,b]) => 50+a+b))`
`predictLoess(m, [5, 5]).fit` -> [0, 0]; `predictLoess(m, [[5]]).fit` -> [0]; `predictLoess(m, [[5,5]]).fit` -> [59.99999999999995].
Expected: an error (wrong number of predictors). Cause: no width check; the missing coordinate makes h NaN, all weights 0, value 0. (Too many columns gives NaN.)

## S3
`loess(x, x.map(v => 100+v), {weights: x.map(i => i <= 10 ? 0 : 1), span: 0.3}).fitted.slice(0, 11)` -> 0,0,0,0,0,0,0,0,37,93.4,111 (y is 101..111).
`d = loess(x, 100+x, {surface: "direct"}); predictLoess(d, [Infinity, 1e20, 21], {se: true})` -> fit [0, 0, 121], se [0, 0, 1e-13].
Expected: NaN (or an error/warning): no observation enters the fit, so there is no estimate; 0 with se 0 is not one. For 1e20 all distances round to the q-th one.
Cause: localFit returns all-zero operator rows when `rows` is empty. D1221 covers missing warnings for too-small spans only.

## S4
`x = 1..20; y = sin(x/3)+x/10`; `smoothSpline(x, y)` -> df 20.0, spar -0.618.
`smoothSpline(x, y*1e160)` (or *1e-170, *1e-200) -> df 2.000, spar 1.49996, crit Infinity (0), fitted/1e160 up to 1.10 from the unscaled fit, warnings [].
Expected: the unscaled fit times the factor (GCV scales by its square, the minimiser does not move). *1e±100 and *1e153 are right.
Cause: rss (squares of y) overflows/underflows, so GCV is flat. D1222 says smoothSpline is exact near 1e±300.

## S5
`t = [1,2,5,5,3,0,4,4,7,9,2,2]`; `tukeySmooth(t, {kind:"S", doEnds:true}).y` -> [1,2,4,5,3,...]; for t*1e-200 (divided back) -> [1,2,5,5,3,...].
Also [4,1,3,6,6,4,1,6,2,4,2] with the default kind: [3,3,3,3,4,4,4,4,2,2,2]; times 1e-200: [3,3,3,6,6,4,4,4,2,2,2].
Expected: median smoothers are scale equivariant. Cause: `(x[i-1]-x[i]) * (x[i+2]-x[i+1]) > 0` underflows to 0; compare the signs.

## S6
`runmed([1,2,Infinity,NaN,Infinity,6,7], 3).y` -> [1.5, 2, NaN, Infinity, NaN, 7, 7].
Expected at positions 3 and 5 (1-based): Infinity. The one NaN becomes +Big, larger than any value, so those windows are (2, Inf, Big) and (Big, Inf, 6), each with median Inf.
Cause: B = 2 * largest finite |x| (14) is below Infinity, so the median is B and is then turned into NaN.

## S7
`rt(2, Infinity, {ncp:1})` -> numbers; `rt(2, [Infinity], {ncp:1})` and `rt(2, Infinity, {ncp:[1]})` -> NaN, NaN.
`rf(2, 3, Infinity, {ncp:1})` -> numbers; `rf(2, [3], Infinity, {ncp:1})`, `rf(2, [Infinity], 3, {ncp:1})` -> NaN.
`rf(4, 0, 3, {ncp:5})` -> NaN; `rf(4, [0], 3, {ncp:5})` -> Infinity x4.
`rbeta(3, 0, 0, {ncp:0})` -> 0/1; with [0] -> NaN. `rbeta(3, 1e308, 1e308, {ncp:1})` -> 0.5; with [1e308] -> NaN.
Expected: same as the scalar call (the doc: vectors are recycled; D0281, D0282, D0327, D0355 describe the scalar values).
Cause: rtRecycled, rfRecycled, rbetaRecycled repeat the formula without the special cases.

## S8
100 rows, `ppr(X, y*1e160, {nterms:1})` -> gof NaN, fitted NaN; `y*1e-200` -> gof 0, ys 0, fitted = mean.
Expected: fit scaled by the factor (y is standardised). Cause: the sum of squares for ys over/underflows. D1223 covers predictors only; D1405 is general about 1e±300.

## S9
`isoreg([0..n-1])`: n = 1e4 0.18 s, 2e4 0.9 s, 4e4 3.6 s. PAVA is O(n). Cause: `ends.find(e => e > k)` and a scan of all later ends for every knot.

## Checked without fault
- Distributions of 1e5 draws (chi-square on PIT or pmf): rgamma (all GS/GD switches), rbeta (BB/BC; 0.01,0.02 fails the test only because many draws round to 1), rpois (0.01..1e6), rbinom (inversion/BTPE, both sides), rhyper (HIN/H2PE), rnbinom, rgeom, rsignrank, rwilcox, all seven uniform kinds, three normal kinds, rexp, rlogis, rcauchy, rlnorm, rweibull, central and noncentral chisq/t/F/beta, the extraDistr-type ones, rarcsine, weighted sample (K = 5..500, both sample kinds), weighted without replacement, rmultinom, r2dtable, mvrnorm covariances, rWishart mean. No fault found in the generators' distributions.
- runmed interior against brute force (3000 cases); pprPredict(fit, X) = fitted; predictSmoothSpline at the data = fitted.

## Seen, not counted
- loess with x times 1e±80..1e±200 gives a wrong fit (differences up to 3): D1405 lists loess, but D1222 says it is exact there; the two entries disagree.
- Patterns swept elsewhere: pprPredict accepts rows shorter than the fit's predictors (returns a number); sample/sampleInt take replace: "FALSE" as true.
- ppr with one predictor column times 1e6: 1-term gof 0.790 against 0.762 (within the documented "roughly"; suspected cause: ridge relative to the largest diagonal in solve()).

## Coverage
Read completely: all 21 files of src/random/, all 6 of src/smoothing/.
Run: the r* generators above, sample/sampleInt, mvrnorm, rWishart, RNGkind, setSeed; loess, predictLoess, loessSmooth, smoothSpline, predictSmoothSpline, ppr, pprPredict, runmed, tukeySmooth, isoreg, lowess.
Not covered: agreement of streams with R (no R); get/setRandomSeed and nextRNG(Sub)Stream not run; rnegbin, rinvgauss, anovaLoess, ksmooth, smoothEnds, nknotsSmspl read only; helpers (supsmu, bsplineValues, localMin, chol, qbinom) not reviewed. The Walker threshold (nc > 200) not verified against documentation.

Confirmed: high 1, medium 6, low 2.
