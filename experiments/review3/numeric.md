# numeric: src/numerics, src/optim, src/integrate (1.49.2)

| id | file:line | what | status | severity | new / older |
|---|---|---|---|---|---|
| N1 | optim/nlminb.ts:274-283 (soft penalty), 382 | `nlminb` returns a point where the objective is NaN, with an invented `objective`, often with convergence 0 | confirmed | high | NEW in 1.49.2 |
| N2 | optim/nlminb.ts:349-359 (improve is not entered), lbfgsb stop | `nlminb` stops far from the minimum of an ordinary regression whose covariates have different units (RSS 9.5 times the minimum), convergence 0, "both X-convergence and relative convergence (5)" | confirmed | high | older, not fixed |
| N3 | optim/nlminb.ts:246 | finite-difference step 1e-9 at a parameter of 0: with y of about 2e7 or more (yen, populations) the gradient is 0 and the start 0 is returned with convergence 0 | confirmed | high | older |
| N4 | optim/nlminb.ts:221-233 | objective above 2^100 at the start: divided by that size, the absolute stop 1e-14 then ends the search far away, convergence 0 | confirmed | medium | older |
| N5 | numerics/interp.ts:861-866 | `splinefun(method "monoH.FC")` is still not monotone for some strictly increasing data | confirmed | medium | older; the 1.49.2 fix is incomplete, D1624 says the curve is kept monotone |
| N6 | numerics/polyroot.ts:145-161, 183 | distinct roots 1 % (up to 6 %) apart returned as exact double roots; worse than the eigenvalues it starts from | confirmed | medium | older |
| N7 | optim/nlm.ts:242 | `nlm` from 0 with y about 5e7: start returned with code 1 (gradient relative to f) | confirmed | medium, R's documented scaling rule, probably the same in R (not run) | older |
| N8 | optim/nlm.ts:251-262 | `nlm` code 2 off the minimum for a regression on the calendar year (2 of 800 random regressions, RSS +0.8 % and +1.3 %; 517 of 800 in 1.49.1) | confirmed | low | older, much reduced |
| N9 | numerics/interp.ts:780 | `splinefun(x, y, {method: "per"})`: no warning that the first and last y differ (`options.method === "periodic"`, not the matched method); `spline` is right | confirmed | low | older |

## Evidence

**N1.** t = [12,31,45,8,77,23,51,19,64,38] (sum 368), exponential log-likelihood:
`nlminb([50], x => -10*Math.log(x[0]) + x[0]*368)` gives par -2.4259, objective 9202.9077, convergence 0,
"X-convergence (3)". The function at par is NaN. Right: 10/368 = 0.0271739 (d/dx = -10/x + 368 = 0), minimum 46.05498.
1.49.1: the start with convergence 1 "false convergence (8)". Also `x - 2*sqrt(x)` from 500: par -865, objective 267.56,
convergence 0 (right 1 and -1).
Cause, from the trace of the calls: the penalty is `currentF + p`, and `currentF` is the last finite trial of the SAME
line search, not the value where the line search began. The search began at 10638.3 (x = 29); a trial at 12.57 gave
4601.45; the next trial at -2.43 gave NaN, got 2 x 4601.45 = 9202.9 < 10638.3 and was accepted as a decrease.
20000 random starts of 7 one- and two-parameter functions (t4.mjs): 1168 results with f(par) = NaN, 242 of them with
convergence 0; none in 1.49.1. (The mended cases are many more: right results 9341 -> 17775.)
Repair idea: penalty above the value at the start of the line search, and never return a point whose f is not finite.

**N2.** pl = [340000,195000,235000,289000,301000,243000,228000,327000],
co = [.009,.013,.02,.019,.009,.02,.018,.009], y = [10.2,11.9,12.3,12.1,9.9,12.8,12.2,10];
`nlminb([0,0,0], b => sum (y - b0 - b1 pl - b2 co)^2)`: par [16.246, -1.7905e-5, 0.5857], objective 3.72297, convergence 0.
Right (normal equations, mpmath 40 digits, ref.py; `lm` and `nlm` agree): [10.915509, -7.390202e-6, 171.145143], RSS 0.391930.
800 random regressions with 1 to 3 covariates among age, income, concentration, sex, platelets, year, BMI, n = 30 (t12.mjs):
62 end off the minimum (relative > 1e-6) with convergence 0; 33 with an analytic gradient. 1.49.1: 66. For two of four such
examples a second nlminb from the point found reaches the minimum; for the other two it says "false convergence (8)",
so the library's own test (`descends`) sees that the point is no minimum but is applied only to a run that lowered nothing.
Box-constrained quadratics against enumeration of the active sets (t11.mjs, 1500, units 1e-3 to 1e3): 6 off with convergence 0;
with `scale` = 1/unit all 1500 right.

**N3.** y = [.8,.9,1,1.05,1.25]*2e7; `nlminb([0], x => sum (y - x)^2)` returns [0], convergence 0; right: mean(y) = 2e7.
At 1e7 it is right. Line through [3.1,3.3,3.6,3.9,4.2,4.8,5.1,5.9,6.6,7.4]*1e7 on x = [1,2,4,5,7,9,12,15,18,22] from [0,0]:
[0, 4046563], RSS 2.69e15, convergence 0; `lm`: [28404439.5, 2052164.3], RSS 7.67e12. With the gradient given nlminb is right.
Reason: at 0 the step is 1e-6 * 1e-3 = 1e-9, the change of f, about 2e-9 * sum(y), is below one unit in the last place of f.
Same cause: `(x/1e7 - 2)^2 + (y-1)^2` from [0,0] ends at [0,1].

**N4.** `nlminb([100], x => exp(x) - 2x)`: 67.19, objective 1.5e29, convergence 0; right log 2 = 0.6931 (from 60 it is found).
`cosh(x-1) + (y-2)^2` from [80,0]: [46.5, 0], convergence 0; right [1,2].

**N5.** x = [0,1,3,7], y = [0,17,22,23]: 21.93156 at 2.4, 21.90925 at 2.7 (the curve falls); slopes 17, 9.75, 0.7379, 0.1342.
On [1,3] the secant is 2.5: alpha = 3.9, beta = 0.295, outside Fritsch and Carlson's region
(alpha - (2 alpha + beta - 3)^2 / (3 (alpha + beta - 2)) = -0.04 < 0). The interval [3,7] lowers the slope at 3 after [1,3]
was tested. The 1.49.2 loop repairs only the case where that slope is 0. 4 of 60000 random integer data sets, at most 0.1 % of the range.

**N6.** `polyroot` of the product of (x - k), k = 100..106 (integer coefficients below 2^53, exact in doubles; mpmath gives
the integers): 100.322 twice, 102.469 twice, 104.596 twice, 106.0006. Largest error 0.68; plain eigenvalues of the companion
matrix (the library's `eigen`) 0.138. k = 1..20: 17.665 twice for 17 and 18 (error 1.04; plain 0.09; coefficients rounded there).
k = 1000..1004: 1001.456 twice, 1003.644 twice. The doc comment promises merging only for roots closer than about 2e-7 of their size.
The merged polynomial is within rounding of the given one (backward error), so this is a loss of accuracy, not a blunder.

**N7.** The line of N3 with y*1e7: `nlm` returns [3.8e-8, 4.4e-7], code 1. |g| max(|x|,1)/|f| = 4e-8 < gradtol.
With y*1e5 and 1e6 it ends with code 5 (honest).

## R's own rules, dependent on units (seen, not counted as faults)
optim's BFGS, CG, Nelder-Mead and L-BFGS-B without parscale/fnscale; the absolute tolerance of integrate, uniroot and optimize
(`integrate` of 1e-6 |sin 20x| on (0,3) is 2 % off with "OK"); integrate misses a narrow peak (dnorm on 0..1e5, or mean 100 on the
whole line: 0); constrOptim's mu is absolute (Rosenbrock times 1e-6 with gradient: [0.515, 0.262], convergence 0);
grad's step 1e-4 and hessian's d = 0.1 (hessian of exp(-(x-100)^2/2) at 100: -0.86 for -1).

## Read completely and tested without a fault
All 12 files read, and every hunk of the diff.
- spline / splinefun fmm, natural, periodic, hyman (3000 random sets, units 1e-6 to 1e6): interpolation, continuity, end conditions,
  derivatives 1 to 3, row order, missing pairs, duplicated rows, extrapolation, periodicity, monotone hyman, cubic reproduced.
- approx linear / constant / ordered, rule, f, ties against a direct computation; barylag and hermiteInterp against polynomials (values 1e-150 to 1e150).
- integrate on 15 integrals; uniroot with every extendInt; optimize; ode: orders 1, 2, 4, unequal and backward times.
- grad, jacobian, hessian against closed forms; the grad hunk (derivatives 1e-15 to 1e-30) is right.
- polyroot: 20000 random polynomials of degree 1 to 7, close pairs, and the hunk (1e-200 - 1e200 x^2: +-1e-200).
- optim: value = f(par) for all methods with maxit, abstol, type, fnscale, parscale; start next to a NaN region; L-BFGS-B with bounds
  (1500 enumerated quadratics); Brent; Hessians. constrOptim: minimise, maximise, gradient, CG, a linear programme.
- nlm: 8000 random starts, analytic gradient, objective times 1e-200 to 1e200; nlminb with gradient, hessian, bounds, scale, absTol, limits, wrong gradient.
- functions that write to their argument.

## Not reached
splinefunH only by reading (it shares evalHermite); knots 1e+-300 apart; SANN's distribution; optim's parscale of negative sign with bounds;
subdivisions above 100 in integrate; the effect of N2 to N4 on `iccPsych` (the only internal user of nlminb).
R itself was not run: where I say "R's rule" it is from the documentation, not from output.
Scripts: t1.mjs to t14.mjs, ref.py in this folder.
