# Numerical tools: independent review

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| N1 | optim/nlm.ts:212, :231 | nlm returns code 2 ("solution") far from the minimum when the parameters' curvatures differ (ordinary regression, also with typsize and/or analytic gradient) | confirmed | high |
| N2 | optim/nlminb.ts:236 | nlminb stops early or returns the start, convergence 0, when the objective is smaller than about 1 | confirmed | high |
| N3 | optim/optim.ts:264-285, :431, :543 | BFGS/CG return a rejected trial point after a failed line search: par infeasible, value NaN or not fn(par), convergence 0 | confirmed | medium |
| N4 | optim/nlm.ts:127, optim/nlminb.ts:237, numerics/ode.ts:85 | an objective or derivative function that writes to its argument changes the solver's state: wrong result, no error | confirmed | medium |
| N5 | numerics/polyroot.ts:61 | a_i/a_n under/overflows before the scaling: roots returned as 0 (or an error) | confirmed | medium |
| N6 | optim/nlm.ts:212 | objective scaled by 1e160 or more: y'y overflows, code 2 far from the minimum | confirmed | medium |
| N7 | optim/nlminb.ts:254 | a parameter more than 1e10 times its start is declared "singular convergence (7)" and the run stops | confirmed | medium |
| N8 | optim/optim.ts:515, :568 | CG: par and value belong to different points (maxit reached; or abstol with one parameter) | confirmed (maxit case may copy R) | medium |
| N9 | numerics/interp.ts:623 | splinefun(...)([NaN], 3) returns a number | confirmed | low |

## N1 nlm, different curvatures
Call: `nlm(x=>(x[0]-3)**2/1e4+(x[1]-1)**2*1e4,[0,0])` -> estimate [5.99e-8, 1], minimum 9e-4, code 2, 2 iterations.
Expected: [3, 1], minimum 0 (by inspection).
Regression: X=1000..6000, Y=50+0.002X+[.3,-.2,.1,-.4,.2,0], `nlm(sse,[0,0])` -> [4.4e-6, 0.013534], SSE 2894, code 2. OLS: [50.08, 0.0019771], SSE 0.331. Same with the analytic gradient. nlminb gets it right.
typsize does not help: `nlm(x=>((x[0]-3e6)/1e6)**2+((x[1]-2e-6)/1e-6)**2,[1e6,1e-6],{typsize:[1e6,1e-6]})` -> [1.8e6, 2e-6], minimum 1.44, code 2; expected [3e6, 2e-6].
Cause: after the first iteration H is replaced by (y'y/s'y) I, ignoring typsize. y'y/s'y is the stiffest curvature, so the step in the flat direction is (flat/stiff) times too small (x0 = 6/1e4/2e4 = 3e-8 per step), and `relStep <= steptol` then reports code 2.
differences D0912/D0914 say nlm agrees with R to about 1e-6 and handles badly scaled problems.

## N2 nlminb, small objective
Call: SSE of an exponential decay with data of size A: y_i = A(2exp(-0.5t) +- 0.01), t=0..7, `nlminb([1,1], p=>sum((y-A p0 exp(-p1 t))^2))`.
A=1 -> [1.99339, 0.49763]. A=1e-6 -> [1.99364, 0.49828] (1e-3 off). A=1e-8 -> [1.000002, 0.999999], convergence 0, "X-convergence (3)", 1 iteration.
Expected: the same parameters for every A.
Also `1e-14*((x0-3)^2+10(x1+2)^2+x0 x1)` from [0,0] -> [0.0006,-0.004] for [4.1026,-2.2051]; Rosenbrock times 1e-12 -> [-1.03,1.07]; times 1e-10 -> [0.99916,0.99831].
Related: `nlminb([1], x=>((x[0]-3e10)/1e10)**2)` returns [1], "both X-convergence and relative convergence (5)".
Cause: lbfgsb's test is (fold-f) <= factr*eps*max(|fold|,|f|,1): absolute (about 1e-14) below 1. D1163 records only 1e-20 and below; D0914 claims 1e-8 converges (1e-8 quadratic is 2e-5 off).

## N3 BFGS/CG after a failed line search
Call: `optim([2], x=>x[0]<1?NaN:x[0], {method:"BFGS", gr:()=>[1]})` -> par [0.9999999999999996], value NaN, convergence 0.
With Infinity in place of NaN: value 1, but fn(par)=Inf. `optim([2,0], x=>x[0]<1?NaN:x[0]+x[1]**2, {method:"CG", gr:x=>[1,2*x[1]]})` -> par[0]=0.999999999999999, value 1, convergence 0.
Expected: a feasible par (x0 >= 1) with value = fn(par) (OptimResult.value: "fn at par").
Cause: `backtrack` leaves the last rejected trial in `point`; neither caller restores `from`. BFGS also sets best = NaN there (`!(value > abstol && ...)` is true for NaN).

## N4 function that writes to its argument
f = x=>{x[0]-=3; x[1]+=4; return x[0]**2+x[1]**2} (minimum at (3,-4)).
`nlm(f,[0,0])` -> [-3,4], minimum 25, code 3. `nlminb([0,0],f)` -> [3.0024,-4.0032], convergence 0. `constrOptim([1,1],f,[[1,0]],[-100])` -> par (-3e-4,-2e-4), value 1.4e-7 (f there is 25). optim is right (it passes copies).
`ode([1],[0,1],(t,y)=>{const v=y[0];y[0]=99;return [-v]})` -> y(1)=41.2 for 0.375 (euler [1,98,1] for [1,0,0]).
Expected: as for the non-writing function (R passes values).
Cause: the solver's own array is passed to the user function (nlm `call`, nlminb `objective(x)`, constrOptim `f(th)`, ode `k1 = deriv(t, state)`).

## N5 polyroot range
`polyroot([1e-200,0,1e200])` -> re [0,0], im [0,0]; expected +-1e-200 i (x^2 = -1e-400).
`polyroot([1e200,0,1e-200])` -> "the matrix contains NaN or infinite values"; expected +-1e200 i.
Cause: `scale2(v / a[n]!, ...)` divides first. The file header says 1e-300..1e300 stay in range.

## N6 nlm, huge scale
`nlm(x=>1e200*((x[0]-3)**2+(x[1]-1)**4),[0,0])` -> [0.6,0.4], code 2; at 1e150 it gives [3, 1.000006]. Expected the same. Cause: `yy` overflows to Inf, H = Inf, step 0. (1e-200: code 3 at [0.6,0.4], flagged.)

## N7 nlminb, the runaway guard
`nlminb([1], x=>(Math.log(x[0])-Math.log(5e11))**2, {lower:1e-3})` -> par 1.34e10, convergence 1, "singular convergence (7)". Expected to go on to 5e11 (the objective is bounded below by 0). Cause: `Math.abs(v) > 1e10*max(1,|x0|)` sets `unbounded`. Flagged, not silent.

## N8 CG, par and value
fr = Rosenbrock: `optim([-1.2,1],fr,{method:"CG",control:{maxit:5}})` -> value 2.862, fr(par) = 3.189.
`optim([0],x=>(x[0]-3)**2,{method:"CG",control:{abstol:5}})` -> par [0], value 1.7e-24, convergence 0; fn(par)=9.
Expected value = fn(par). Cause: `par: from` is the point of the last gradient, `value: best` of a later point. The code comment says this is intended for maxit; if so it needs documenting; the abstol case is plainly wrong.

## N9
`splinefun([1,2,3,4],[1,4,9,17])([NaN],3)` -> [1]; derivatives 0-2 give NaN, and so does monoH.FC. Expected NaN. Cause: `default: return 6 * di` does not look at h.

## Swept patterns (one line each)
- nlm: `typsize` of the wrong length accepted (`{typsize:[1]}` with two parameters returns the start [0,0]).
- nlminb (scale, lower, upper) and optim (parscale, ndeps, lower, upper): wrong lengths recycled silently.
- Unknown option strings are rejected everywhere looked at; `lower:[NaN,0]` in optim is taken as no bound.

## Coverage
Read completely: numerics/interp.ts, integrate.ts, deriv.ts, polyroot.ts, ode.ts; optim/optim.ts, nlm.ts, nlminb.ts, constrOptim.ts, localmin.ts, lbfgsb.ts; integrate/quadpack.ts.
Run: approx, spline, splinefun (all five methods), barylag, hermiteInterp, integrate, optimize, uniroot, grad, jacobian, hessian, ode, polyroot, optim (all methods), nlm, nlminb, constrOptim. splinefunH and optimHess only indirectly or not at all.
No fault found: quadpack.ts, localmin.ts, deriv.ts; lbfgsb.ts (200 random bounded quadratics match coordinate descent to 2e-15, also through nlminb); polyroot backward error 2e-16 on 2000 random real-root polynomials; spline derivatives/continuity/unsorted x; approx rules and ties; integrals over infinite, reversed and singular ranges.
Not covered: comparison with R; extreme-scale paths of interp.ts; dqagie/dqelg line by line against QUADPACK beyond reading; nlm's `hessian` at extreme scales.
Scripts: t1.mjs..t7.mjs in this folder.

Confirmed findings: 2 high, 6 medium, 1 low.
