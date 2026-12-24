# Second reading: rlm, rq, nls, nlsFormula, selfStart, mle, splines

Scripts are in this folder. No R was run; expected values are independent calculations (brute force over vertices, identities, concentrated likelihoods).

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| 1 | rq.ts:374, 428 | method "br" returns a non-optimal quantile fit with tied predictor values | confirmed | high |
| 2 | nls.ts:593 | "port" returns the start values as converged when a parameter is small and has a bound | confirmed | high |
| 3 | rq.ts:1064, 1180 | rank intervals use absolute tolerances: wrong, zero-width or infinite at small y or large x | confirmed | high |
| 4 | mle.ts:293 | profile/confint pass the full-length parscale to the reduced optimisation: CI too narrow | confirmed | high |
| 5 | rq.ts:1238 | rqSummary (default "rank") throws on ordinary tied data | confirmed | medium |
| 6 | rq.ts:150 | method "fn" throws "normal equations are not positive definite" on integer data | confirmed | medium |
| 7 | splines.ts:507 | periodicSpline of odd order with an even number of points returns values of 1e15 | confirmed | medium |
| 8 | mle.ts:412 | mleConfint root tolerance has an absolute floor 1e-10: wrong CI for small parameters | confirmed | medium |
| 9 | nlsFormula.ts:182 | derivative of x^p is NaN at x = 0: power, Hill, SSweibull fits fail | confirmed | medium |
| 10 | nlsFormula.ts:181 | logistic derivative overflows far from xmid (NaN), fit refused | confirmed | medium |
| 11 | mle.ts:271 | profiling that finds a better optimum is clamped to z = 0; wrong CI, no error | confirmed | medium |
| 12 | rq.ts:1263 | rqSummary {covariance: true} is silently ignored when se defaults to "rank" | confirmed | low |
| 13 | nls.ts:1231 | nlsConfint of a "port" fit ignores the bounds (upper 2.11 with upper bound 1.9) | suspected | low |
| 14 | rq.ts rqAnova | nested comparison does not check that the responses are equal | suspected | low |
| 15 | rlm.ts robustScale | weight-0 rows enter the MAD as zero residuals (scale 0.63 vs 0.95 without the rows); may match MASS | suspected | low |

## Confirmed

### 1
`rq("y~x",{x:[3,3,0,0,2,1,1,3,0,3,3,3,3,0,0],y:[9.09,6.68,7.81,.25,9.12,.29,8.04,7.13,4.50,1.47,5.48,9.42,6.76,.59,5.75]},{tau:.1})`
gives (0.25, 2.17), rho 11.218, converged, only "Solution may be nonunique". Expected (-0.30, 0.59), rho 7.213 (method "fn"; minimum over all two-point vertices).
Cause: a directional slope of -2.8e-17 (zero in exact arithmetic) counts as descent (`!(slope < 0)`); Bland's rule prefers it to real descents, the basis repeats, and `seen.has(key)` returns the best vertex met as the solution. Random discrete x, n = 20 or 50, tau .1/.25: 3 of 600 non-optimal, loss up to 2.9 times the minimum.

### 2
S = c(1,2,5,10,20,50,100)*1e-9, v = 10*S/(8e-9+S) (1 % noise):
`nls("v~Vm*S/(K+S)",data,{start:{Vm:8,K:5e-8},algorithm:"port",lower:0})` gives Vm 17.14, K 5e-8 (the start), deviance 24.3, converged, 1 iteration, no warning. The default algorithm gives Vm 10.06, K 8.1e-9, deviance 0.0035. Same for a rate 5e-8 per second with lower {a:0,k:0} (deviance 2221 vs 0.76).
Cause: `boundTolerance = 1e-7 * max(1, |value|)` is absolute below 1: K is "at the lower bound 0", is frozen, and Vm alone satisfies the test.

### 3
30 points, tau .25, `rqSummary(fit,{se:"rank"})`; slope (lower, upper) rescaled to the original units: y*1: 1.0188, 1.1781; y*1e-8: 1.0203, 1.2105; y*1e-9: 1.0394, 1.1130; y*1e-10: error "no feasible restricted basis"; y*1e-12: lower = upper = estimate; x*1e12: -Infinity, Infinity. No warnings. The interval is equivariant under a change of units (nid and ker are). Cause: RANK_TOL = 1e-10 used as `RANK_TOL*(1+|y|)` and `RANK_TOL*(1+|b|)`.

### 4
t = [1,2,3,5,8,12,16,20,30,40], y = 500*exp(-.08t)+20+noise (mle3.mjs), Gaussian -logL with sd 3 in a, k, c; `control:{parscale:[1000,1e-4,1]}`. The fit is right (min 2.627053). mleConfint: k [0.08076, 0.08429], a [488.59, 495.23]. Concentrating a and c out by linear least squares gives k [0.07921, 0.08587] (also what parscale [1,1,1] gives).
Cause: `profileAt` passes `st.control` unchanged, so the other parameters get the parscale of the wrong positions (profiling k: c gets 1e-4 and barely moves). Also affects mleProfile, and `fixed` fits at optim.

### 5
`rqSummary(rq("y~x",{x:[0,0,0,0,1,1,1,1],y:[1,2,2,3,4,5,5,6]}))` throws "singular design matrix"; x = 0,0,0,1,1,1,2,2,2,3,3,3 with y = 1,2,3,2,3,4,3,4,5,4,5,6 throws "no feasible restricted basis at the estimate". Valid full-rank data with a unique design. Integer x in 0..4 with integer y, n = 30: 273 of 300 throw (rq8.mjs).
Cause (first): `startBasis` is the p smallest residual rows with no rank check (two rows of equal x).

### 6
`rq("y~x", data of fin.mjs (30 rows, x in 0..3), {method:"fn"})` throws "normal equations are not positive definite"; "br" gives (2, 1), and "fn" does with eps 1e-6. About 2 % of such integer data sets (rq5.mjs); 67 of about 1400 small tied data sets (rq1.mjs). The default eps 1e-12 drives weights until the Gram matrix is singular.

### 7
x=[0,1,2,3.5,4,5.2,6,7], y=[1,3,2,5,4,2,3,1], `periodicSpline(x,y,{period:9,ord:3})`: predicted at x misses y by 23; at 0.5 gives -6.6e15. ord 5: 6.4e14. With 7 points both interpolate to 1e-14; ord 2 and 4 are right. An interpolating spline must give y at x; this system is singular (the exact-zero pivot test of `solveDense` misses it). Other data throw "singular".

### 8
`mle(({mu})=>x.reduce((a,v)=>a+.5*(v-mu/s)**2,0),{start:{mu:3*s},control:{parscale:[s]}})`, 12 values, mean 3.5333. mleConfint/s: s=1: 2.967540, 4.099126 (exact: mean -+ 1.959964/sqrt(12)); s=1e-9: 2.988471, 4.078196; s=1e-12: 2.938458, 4.128208.
Cause: `tol: 1e-10 * Math.max(1, |theta|)`.

### 9
`nls("y~a*x^b",{x:[0,1,2,3,4,5,6,7],y:[.05,2.1,2.9,3.4,4.1,4.4,4.9,5.3]},{start:{a:2,b:.5}})` throws "non-finite model value or gradient". The model and its gradient are finite (d/db of a*0^b is 0 for b > 0). Same for v*x^n/(k^n+x^n) (dose 0) and `y~SSweibull(x,...)` with x = 0, though the exported SSweibull() gives gradient 0 there.
Cause: `binary("^",u,v)*(dv*log(u) + v*du/u)` is 0*(-Inf + NaN).

### 10
x = 0,100,...,498..502,...,1000, y = 10/(1+exp((500-x)/1.2)): `nls("y~a/(1+exp((m-x)/s))",data,{start:{a:10,m:500,s:0.7}})` throws "non-finite model value or gradient"; `SSlogis(0,10,500,0.7).gradient` is finite (about 0), and nls with the SS start (s 1.2) converges. Cause: exp(t)*.../(1+exp(t))^2 is Inf/Inf for t > 355.

### 11
`mle(nll normal(mu,s),{start:{mu:0,s:3},control:{maxit:2}})` (mle4.mjs): returns mu 4.71, s 5.1 with no warning (as optim); mleProfile gives z = -2.81, -1.68, -0, -0, -0, -0, -0, 0, 0, 0, .91...; mleConfint mu [-0.10, 7.18]. The data give mean 3.53, se about 0.32 (about [2.9, 4.2]). Points below fit.min show the fit had not converged; `Math.max(0, at.min - fit.min)` hides it. Expected an error or a warning.

### 12
`rqSummary(fit,{covariance:true})` with n <= 1000 returns se "rank" and no `covariance`; so does {se:"rank",covariance:true}. The option is documented as giving the estimated covariance; no warning.

## No fault found
rlm: huber, bisquare, hampel, weighted agree with my own IRLS to 3e-10; case weights equal row replication (all three settings); row order (MM, LTS); units 1e+-12; psi functions. (At 1e+-200 rlmSummary t becomes 0 or Inf: covered by D1405's extreme scales.)
selfStart: all ten gradients against central differences. splines: bs against splineDesign, predictBasis, interp/B-spline/polySpline agreement, periodic ord 2/4, backSpline both directions. nls: plinear against default, weights against replication, nlsAnova F.

## Coverage
Read: rlm.ts, rq.ts, nls.ts, nlsFormula.ts, selfStart.ts, mle.ts, splines.ts (doc comments mostly stripped). splineBasis in formulaExpr.ts not read.
Run: every public function of these files (rlm*, psi*, rq*, nls*, getInitial, SS*, mle*, bs, ns, predictBasis, splineDesign, interpSpline, periodicSpline, polySpline, predictSpline, backSpline, splineKnots, splineOrder).
Not covered: rq nid/ker/boot standard errors against an independent formula (only units); nls profile limits against an independent profile; MM/S estimator optimality.

Confirmed: high 4, medium 7, low 1.
