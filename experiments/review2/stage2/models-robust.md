# Review: rlm, rq, nls, nlsFormula, selfStart, mle, splines (lib/src/models)

Script names below are in this folder. Each block's data are complete; `x12 = 1..12`, `e = [.1,-.2,.15,-.05,.3,-.25,.05,-.1,.2,-.15,.12,-.07]`, `y = 2+3*x12+e`.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | rlm.ts:916-940 | one huge value (also one the fit rejects) inflates the rounding floor: rlm stops far from the solution, converged, no warning | confirmed | high |
| F2 | rlm.ts:573, 863 | response with large mean or huge outlier: 64 eps*max tolerance ends the iteration before it starts (returns the start / a poor iterate) | confirmed | high |
| F3 | rq.ts:483 | method "br" returns a non-optimal vertex on tied data, no warning | confirmed | high |
| F4 | nls.ts:593 | algorithm "port": a small-scale parameter near a bound is frozen; start returned as "converged" | confirmed | high |
| F5 | rq.ts:1238 | rqSummary se "rank" (the default) fails "singular design matrix" on tied data / factor predictors | confirmed | medium (very common) |
| F6 | rq.ts:142, 220 | method "fn" throws "normal equations are not positive definite" on full-rank tied data | confirmed | medium |
| F7 | splines.ts:374, 507 | periodicSpline with odd ord on an even number of equally spaced points returns garbage (-5.7e13) | confirmed | medium |
| F8 | splines.ts:566 | polySpline of a spline with ord > 4 silently drops the higher terms | confirmed | medium |
| F9 | mle.ts:412 | mleConfint: absolute uniroot tolerance 1e-10; wrong limits for small-scale parameters | confirmed | medium |
| F10 | mle.ts:152, 271 | unconverged mle: no warning; profile finds better points, clamps z to 0 and mleConfint returns limits | confirmed | medium |
| F11 | nlsFormula.ts:182 | `y ~ a*x^b` (and SSweibull) with an x equal to 0: "non-finite model value or gradient" | confirmed | medium |
| F12 | nls.ts:284, 357 | SSlogis on decreasing data fails without start (wrong error) | confirmed | medium |
| F13 | splines.ts:217 | bs/ns with df and boundary knots holding no data: knots NaN, all-zero basis, no error | confirmed | medium |
| F14 | splines.ts:664 | backSpline accepts a spline monotone only at its knots (documented: RangeError) | confirmed | low |
| F15 | nls.ts (nlsAnova) | compares fits of different responses values (negative F, p = 1), no error | confirmed | low |
| S1 | rlm.ts:863-900 (MAD) | rows of weight 0 count as zero residuals: the fit collapses (scale 1e-13) when there are many; MM/LTS throw. Perhaps as MASS | suspected | medium |
| S2 | nls.ts:1082 | nlsConfint (profile) ignores port bounds: limits outside them | suspected | low |
| S3 | rq.ts (rqAnova) | nested test does not compare y; multi-tau test assumes column 0 is the intercept (`y ~ 0 + x1 + x2` would test x2 only) | suspected (not run) | low |

## Confirmed

### F1 (t1.mjs, t2.mjs)
`rlm("y ~ x", {x: x12, y: y with y[5] = V})` (Huber; bisquare alike)
- V=1e6..1e10: (2.0896, 2.9951), scale 0.2001
- V=1e14: (2.795, 2.972), scale 0.910; V=1e17: (781.2, -22.69), scale 926; V=1e20: (779213, -25685). All converged=true, no warnings.
Expected: the V=1e6 result (psi is bounded / redescending: the estimate does not depend on how far the outlier is).
Cause: `scaleFloor`/`scoreFloor` take 4 eps(|y|+|fit|) over all rows, the rejected one included (`rounding.reduce(max)/nextScale`), so the tolerance becomes of order 1.

### F2 (t4.mjs)
x12; y = 2+3x + [0,.05,-.05,...], y[11] += 4; then add 1e13 (data resolution 0.002):
- offset 0 and 1e11: (1.981, 3.005), scale 0.0558
- offset 1e13: (1.896, 3.024), scale 0.127, converged, 2 iterations; method "MM": 0 iterations, the S start returned (scale 0.0643 vs 0.0637).
- MM with y[5]=1e13 and no offset: iterations 0, S start returned as the MM estimate.
Expected: translation equivariance / the M step. Cause: `majorityExactResiduals` tolerance 64 eps*max(|y|,|fit|) (= 0.14 here) marks ordinary residuals "exact"; line 863 then sets converged before iterating.

### F3 (q1-q3.mjs, against enumeration of all p-row vertices)
`rq("y ~ x1 + x2", {y:[2,2,1,1,1,1,1,0], x1:[1,0,0,1,0,2,1,1], x2:[1,2,2,2,1,0,1,0]}, {tau:0.25})`
-> coefficients (1,0,0), rho 1.25, no warning. Minimum is 1.125 (enumeration; method "fn" gives (0,0,0.5), 1.125).
Frequency: Likert-type y (5 values), x1 1..5, x2 0/1: br worse than fn in 8/300 data sets at n=30 (up to 16 % in rho), 1/300 at n=100.
Cause: at a degenerate vertex `fitBr` only tries single zero-length exchanges that expose a descent at once; otherwise returns.

### F4 (n1.mjs)
`nls("y ~ k*x", {x:[1e9,2e9,3e9,4e9,5e9], y:[1.02,1.98,3.01,3.97,5.02]}, {start:{k:5e-8}, algorithm:"port", lower:0})`
-> k = 5e-8 (the start), deviance 132056, converged true, 0 iterations, no warning. Expected k = 9.998e-10 (algorithm "default"; interior of the bound). Also Michaelis-Menten with K ~ 1e-8 (molar units), lower 0: K stays at start 5e-8, deviance 2954 vs 0.71.
Cause: `boundTolerance = max(16 eps, 1e-7) * max(1, |value|)` is absolute 1e-7 for |value| < 1; the parameter counts as at the bound and is dropped from the free set.

### F5 (q3.mjs, q4.mjs)
`rqSummary(rq("y ~ g", {y:[1,1,1,2,3,4,5,6], g:["a","a","a","a","b","b","b","b"]}))` -> RangeError "singular design matrix". Same for `y ~ x` with y:[1,1,2,3,4,5], x:[1,1,2,3,4,5]. The fit itself succeeds and the design is full rank. On random integer data with a 3-level factor about half of the calls failed this way (also "no feasible restricted basis").
Expected: intervals. Cause: the start basis is the p smallest residuals (`order.slice(0, p)`), which with several zero residuals can be rank deficient.

### F6 (q1.mjs, q2.mjs)
`rq("y ~ x1 + x2", {y:[1,0,0,1,1,0,52,0,0,0,50], x1:[0,0,1,1,0,1,1,1,1,1,0], x2:[1,0,2,1,2,0,2,2,0,0,2]}, {method:"fn"})` -> "normal equations are not positive definite"; method "br" fits (rho 51.5). 227 of ~5900 random small tied data sets; none on 400 continuous ones. Cause: unguarded Cholesky in `dualDirection` as the weights degenerate near a non-unique optimum.

### F7 (s2.mjs)
xs = -pi + i 2pi/12 (i=1..12), ys = sin+0.3cos2x+0.01x; `periodicSpline(xs, ys, {ord:5})`; predictSpline at 0.3 -> -5.745e13 (true about 0.543), max |coef| 2.8e14, interpolation error 0.36. ord 3 throws "singular"; n=11 works for all ord.
Cause: the system is singular (odd order, even n, knots at data) but `solveDense` rejects only an exactly zero pivot (line 374).

### F8 (s2.mjs, s3.mjs)
n=11 version of the above, ord 5: `polySpline(p)` has 4 coefficients per knot; predictSpline at 1.7: B form 0.70138, polynomial form 0.70226; polynomial form misses the data by 0.026 (B form 7e-16). Same for ord 6. Expected: equal (same function) or an error. Cause: derivatives 0..3 only (`[0,1,2,3].map`).

### F9 (m1.mjs)
y = [4.1,5.2,6.3,4.8,5.9,5.1,4.4,5.6,6.1,4.9]*s, nll = sum 0.5((v-mu)/(0.7s))^2, `mle(nll,{start:{mu:4s},control:{parscale:[s],reltol:1e-14}})`, mleConfint:
s=1: [4.80614, 5.67386] (= mean +- 1.96 sd/sqrt(10)); s=1e-9 or 1e-12: [4.7839, 5.6961]*s. Expected [4.80614, 5.67386]*s.
Cause: `tol: 1e-10 * Math.max(1, |theta|)` is absolute for |theta| < 1.

### F10 (m1.mjs)
z as above (s=1), nll = sum log s + 0.5((v-mu)/s)^2, start {mu:0,s:3}, control {maxit:1}: fit.warnings [] although details.convergence 1; mleProfile z = [-2.92,-2.08,0,0,0,0,0,0,0,0,1.75,2.71] (eight points lie below the "minimum", clamped to 0); mleConfint returns mu [-2.11, 12.60] (the MLE interval is near [4.8, 5.8]), only "NaNs produced" from the variance.
Expected: a warning/error that the fit is not at the minimum.

### F11 (n4.mjs)
`nls("y ~ a*x^b", {x:[0,1,2,3,4,5,6], y:[0.1,2.1,5.8,10.2,16.1,22.1,29.6]}, {start:{a:1,b:1.5}})` -> "non-finite model value or gradient". The model value and derivative are finite (d/db 0^b = 0 for b>0); SSweibull() itself returns that limit (D0953) but nls with SSweibull and x containing 0 fails too.
Cause: symbolic `u^v*(log u*dv + v*du/u)` = 0*(-Inf) + 0/0.

### F12 (n2.mjs, n4.mjs)
`nls("y ~ SSlogis(x,Asym,xmid,scal)", {x:1..8, y:[98,92,77,52,26,11,4,1.5]})` -> "step factor reduced below minFactor"; with start {100,4,-1} it converges to (101.71, 4.039, -0.915). getInitial fails the same way. A noisy decreasing SSfpl (n2.mjs) also failed ("singular gradient"). Cause: `initialValue` gives scal = +range/4 and Asym = max, no allowance for a negative slope.

### F13 (s1.mjs)
`bs([1,2,3,4,5], {df:5, boundaryKnots:[10,20]})` -> knots [NaN,NaN], basis rows all 0, only the "beyond boundary knots" warning; ns with df:3 likewise. Expected: an error (no x inside to take quantiles from). Cause: `inside` empty.

### F14 (s1.mjs)
`s = interpSpline([1..6],[0,.1,5,5.1,10,10.1])` (values at knots increase; s(3.25)=5.23 > s(4)=5.1): backSpline(s) succeeds; b(s(3.25)) = 4.05 instead of an error. Cause: monotonicity tested on knot values only.

### F15 (n4.mjs)
nls "y ~ a*x" on y and "y ~ a*x+b" on 3y+(i%2): nlsAnova gives F = -4.0, p = 1, no error/warning.

## The three swept patterns (one line each)
- nls: an unknown parameter name in a `lower`/`upper` object is silently ignored (seen in code, not run).
- rqAnova / nlsAnova: "same observations" is judged by length/rows/weights, not response values.

## Checked and found right
rlm estimating equations for 3 psi x MAD/proposal 2 x inv/case weights (400 random sets, < 1e-10 when converged); nls profile limits with weights, zero weights and missing rows against direct minimisation (549 limits, 0 off); self-starting models on shuffled x (others than the decreasing cases); predictions with ns/bs terms in lm and rq equal the fitted values; ns linear beyond the boundary; rank intervals contain the estimate where computed; splines interpolate for even ord.

## Coverage
Read completely: rlm.ts (except interface boilerplate at the top), selfStart.ts, mle.ts, nlsFormula.ts. Read the computing parts: rq.ts (from line 100), nls.ts (from line 150), splines.ts (from line 30). Not covered/only lightly: rqPredictInterval and rqAnova numerics, rq se "nid"/"ker"/"boot" values, nls plinear profile and port convergence with several active bounds, rlm summary/vcov values, splineBasis itself (in formulaExpr.ts), psi functions on extreme input. Scripts: t1-t5, q1-q4, n1-n4, m1-m2, s1-s3 (.mjs).

Confirmed: high 4, medium 9, low 2.
