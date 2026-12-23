# Review: numeric (src/numerics, src/optim, src/integrate)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| N1 | optim/nlminb.ts:236 (+ optim/lbfgsb.ts:1122) | objective much below 1 (1e-12, 1e-14): stops far from the minimum, convergence 0 | confirmed | high |
| N2 | optim/nlminb.ts:285-295 | a failed line search (ABNORMAL task) is reported as success (convergence 0), often at the start | confirmed | high |
| N3 | optim/nlminb.ts:242 | objective returning Inf/NaN outside its domain: the first infeasible trial kills the search; start returned | confirmed | medium (convergence 1) |
| N4 | optim/nlm.ts:182-192 | line search: after a non-finite first trial the cubic step is NaN; f is then called with NaN | confirmed | medium (code 3) |
| N5 | numerics/interp.ts:813-830 | monoH.FC: monotone data give a non-monotone curve when a flat interval follows | confirmed (R may do the same: not checked) | medium |
| N6 | numerics/deriv.ts:144 | grad with 2+ coordinates, derivative below 1e-20: returns a negative number of wrong size | confirmed | low |
| N7 | numerics/interp.ts:960 | splinefunH([],[],[]) is accepted and returns NaN | confirmed | low |

## N1
    t=[1..6]; y=t.map(v=>2e-7*Math.exp(-0.3*v))
    nlminb([1e-7,0.1], q=>sum((y_i - q0*exp(-q1*t_i))^2))
    -> par [1.17e-7, 0.1000], objective 4.0e-15, convergence 0, "X-convergence (3)", 1 iteration
Expected [2e-7, 0.3] (objective 0 there). Also 1e-14*rosenbrock from [-1.2,1] -> [-1.036, 1.072], convergence 0 (expected [1,1]; k*f has the minimiser of f). 1e-12*((x-1)^2+(y-2)^4) from [10,10] -> [1.0008, 1.755].
Cause: lbfgsb stops on fold-f <= tol*max(|fold|,|f|,1): absolute for |f|<1. relTol is documented as relative. The message falls to "X-convergence (3)" although neither lastRel nor lastStep passes. D1163 covers only size <= 1e-20; D0914 claims scaled problems converge. scale= does not help (it scales x only).

## N2
    nlminb([3,3], x=>(x0-1)^2+(x1-2)^2, {gradient: x=>[-2(x0-1), -2(x1-2)]})
    -> par [3,3], objective 5, convergence 0, "both X-convergence and relative convergence (5)"
    nlminb([1e8], x=>Math.exp(x0-1e8)-2*(x0-1e8))
    -> par [1e8], objective 1, convergence 0, iterations 0, "X-convergence (3)"
Expected: minimum 0.614 at 1e8+0.693 for the second, or convergence 1 "false convergence (8)" for both.
Cause: r.task "ERROR: ABNORMAL_TERMINATION_IN_LNSRCH" falls through to the final else (convergence stays 0) unless the objective was non-finite or a limit was hit. In the second call the central step 1e-6*|x| = 100 also makes the gradient meaningless.

## N3
    nlminb([20], x => x0<=0 ? Infinity : 0.5*x0 - Math.log(x0))
    -> par [20], convergence 1, "false convergence (8)", 0 iterations
Expected 2 (convex on the domain). Same with NaN. 104 of 154 such runs (a in .5..100, starts .01..1000) end away from 1/a; none with convergence 0.
Cause: the non-finite value is passed to the line search as f = Number.MAX_VALUE with gradient 0; the interpolation overflows.

## N4
    nlm(x => x0<=0 ? Infinity : 10*x0 - Math.log(x0), [100])
    -> estimate 0.109, gradient 0.84, code 3; f called 137 times, 114 of them with x = NaN
Expected 0.1.
Cause: first trial Inf -> prevF = Infinity; at the next trial (finite) r2 = Inf, a = Inf, b = -Inf, next = NaN, and Math.max(NaN, 0.1*lambda) = NaN for all remaining trials. The quadratic step is needed when prevF is not finite.

## N5
    f = splinefun([0,1,2,3],[0,13,15,15],{method:"monoH.FC"})
    f([0,1,2,3],1) -> [13, 7.5, 0, 0];  f([1.5,1.8,1.9,1.95,2]) -> [14.94, 15.032, 15.0115, 15.0033, 15]
Expected non-decreasing and <= 15: on [1,2] the secant is 2 and alpha = 7.5/2 = 3.75 > 3 with beta = 0, outside Fritsch-Carlson's region.
Cause: slopes at flat intervals are zeroed inside the same left-to-right loop, after the interval on their left was tested with the old non-zero slope (the paper zeroes them first). 61 of 20000 random monotone integer data sets were non-monotone.

## N6
    grad(x=>1e-25*(x0+x1), [1,1]) -> [-3.53e-29, -3.53e-29]
Expected 1e-25 (or 0, the zeroing rule stated in the comment). With one coordinate or in jacobian the value is right. Cause: the later differences are replaced by 0 but a[0] is kept, and the extrapolation of [a0,0,0,0] is a0 times a small negative factor.

## N7
    splinefunH([],[],[])([1,2]) -> [NaN, NaN] ; expected an error (splinefun says "zero non-NA points").

## Coverage
Read completely: deriv, polyroot, integrate, ode, interp, optim, lbfgsb, localmin, constrOptim, nlm, nlminb, quadpack (all files of the part).
Run: grad, jacobian, hessian, integrate, optimize, uniroot, ode, polyroot, approx, spline, splinefun, splinefunH, barylag, hermiteInterp, optim (all methods), optimHess, nlm, nlminb, constrOptim (localMin and quadpack through these).
Independent checks without fault: polyroot from known roots (3000 sets); approx, barylag, fmm/natural/periodic/hyman under reordering and change of units (600 sets); spline continuity and derivatives; hyman monotonicity; bounded quadratics for optim L-BFGS-B and nlminb against coordinate descent; ODE rotation; constrOptim against the analytic optimum; parscale/fnscale equivalence.
Not covered: SANN and CG iterates against an independent reference; lbfgsb line-by-line against the Fortran (no source used); the other modules' calls into these routines.

Confirmed: high 2, medium 3, low 2.
