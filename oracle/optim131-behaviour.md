# 1.31.0 optimisation and likelihood: reference behaviour (draft, preliminary research)

Prefix `optim131`. Sources: R 4.6.2 help pages (nlm, nlminb, constrOptim, polyroot, selfStart, getInitial, SS*, stats4 mle and
its methods); Dennis & Schnabel (1983) numerical methods for unconstrained optimisation; Schnabel, Koontz & Weiss (1985);
Dennis, Gay & Welsch (1981) and Gay (1983) for PORT; Lange (2001) for the adaptive barrier; Jenkins & Traub (1972)
Algorithm 419 for polyroot; and designed probes (experiments/optim131-*.R, log: experiments/optim131-log.md). No R or package source was read.

## What can be compared with R, and what cannot

R's nlm and nlminb are algorithms whose exact paths cannot be matched without their code (and R's results stop at a loose tolerance).

| | compare | tolerance / note |
|---|---|---|
| optimum (estimate, minimum) | yes, as the exact optimum within R's stopping error | nlm: estimate within about 1e-6 (relative to scale: gradtol 1e-6; 4e-6 on Rosenbrock; 1e-3 after scale or shift problems); nlminb: ~1e-8 (x.tol 1.5e-8, rel.tol 1e-10); constrOptim: the optimum of the barrier problem, to ~1e-5 relative (outer.eps), and 1e-3 off the constrained optimum at the default mu = 1e-4 (the barrier shifts it: compare with the barrier problem, not the boundary) |
| nlm hessian | yes, exactly: R's rule is reproducible (forward second differences, h_i = 10^(-ndigit/3) max(x_i, typsize_i), signed x_i), so given R's estimate the hessian agrees to ~1e-10; given rStats.js's own (more accurate) estimate it agrees to the rule's error O(h f''') | a hessian from the exact second derivative differs by up to 3e-4 relative (Rosenbrock H11 802.2368 against 801.9968) |
| nlm gradient (reported) | no: R reports the finite-difference gradient at its stopping point (1e-6 to 1e-13 noise); compare to the true gradient within gradtol | |
| nlm code | the CATEGORY: 1 or 2 for a normal fit; 4 for iterlim; 5 for stepmax exceeded (unbounded). 1 versus 2 versus 3 depends on the path (the same problem gives 1, 2 or 3 as gradtol/steptol change): do not require equality except when iterlim is hit | |
| nlm iterations | not reproducible (Rosenbrock 23 with numerical gradient, 24 with gradient); report rStats.js's own; tests compare with a range only | |
| nlminb convergence / message | convergence 0 for the normal ends; message strings are PORT's codes and depend on the path ("X-convergence (3)", "relative convergence (4)", "both X-convergence and relative convergence (5)", "absolute function convergence (6)"); require the category (convergence 0 and a message from the set) and exact strings only for 9, 10 (limits) and the range errors | |
| nlminb iterations / evaluations | not reproducible; own counts | |
| polyroot roots | yes as a SET (sorted by modulus and argument) with tolerance 1e-9 for simple roots, eps^(1/m) scale for multiple roots; the order of R is Jenkins-Traub's (smallest modulus first, roughly) and is only matched if the same algorithm is implemented | |
| constrOptim par, value, barrier.value, outer.iterations | par/value yes to 1e-5; barrier.value exact formula (matches R to 8 digits at the same par); outer.iterations reproducible (12 and 4 in two examples with optim's Nelder-Mead/BFGS from rStats.js); counts: close (2 to 7% off), not exact | |
| mle | coef, vcov (hessian by optim's optimHess at the optimum), logLik, AIC, BIC with nobs: yes at the exact optimum within optim's BFGS stopping (1e-5 relative); profile and confint: yes within the interpolation of R's grid (see Choices) | |

Precedent in rStats.js: earlier versions compare iterative fits with the optimum, not R's iterations (D0874 rma.mv, D0765 survreg, D0739 multinom, D0802 ets);
only optim's own methods reproduce R's counts (oracle/optim-behaviour.md).

## nlm

R: `nlm(f, p, ..., hessian = FALSE, typsize = rep(1, length(p)), fscale = 1, print.level = 0, ndigit = 12, gradtol = 1e-6, stepmax = max(1000 * sqrt(sum((p/typsize)^2)), 1000), steptol = 1e-6, iterlim = 100, check.analyticals = TRUE)`.
Returns minimum, estimate, gradient, hessian (if asked), code, iterations. Method: Dennis & Schnabel's line-search (the secant BFGS update, because the points show no hessian differences per iteration unless supplied).
f may return a value with attributes "gradient" and "hessian" (then used). Always the line-search method.

Facts found (experiments nlm1, nlm2, nlm3):
- defaults as above; codes 1-5 as in the help page (1 gradient close to 0, 2 successive iterates within steptol, 3 last global step failed, 4 iteration limit, 5 stepmax exceeded five times).
  Examples: quadratic from (10, 10): code 1, 2 iterations; Rosenbrock from (-1.2, 1): code 1, 23 iterations (no gradient), 24 (gradient), estimate (0.999998, 0.999996) / (1 + 1e-10, ...);
  iterlim = 3 gives code 4; `nlm(function(x) -x^2, 1, stepmax = 1)` code 5; sum(x) code 5 (estimate -7906 after 6 iterations); 1e-8 * f stops after 1 iteration with code 2 far from the optimum (R: fscale = 1 default).
- numerical derivatives: forward gradient, step sqrt(10^-ndigit) * max(|x_i|, typsize_i) (1e-6 relative at ndigit 12), changing to central differences with step (10^-ndigit)^(1/3) max(|x_i|, typsize_i) (1e-4) late in the run (the switch rule is not pinned: Dennis & Schnabel's A5.6.4 says when the forward gradient fails to reduce f; in the outputs it appears at the iteration where the step becomes tiny).
- hessian = TRUE: forward second differences of f (also when an analytic gradient is given): H_ii = (f(x + 2h_i e_i) - 2f(x + h_i e_i) + f(x)) / h_i^2, H_ij = (f(x + h_i e_i + h_j e_j) - f(x + h_i e_i) - f(x + h_j e_j) + f(x)) / (h_i h_j) with h_i = (10^-ndigit)^(1/3) max(x_i, typsize_i) (x_i signed: probes at x = (50, -7) and typsize 1, 10, ndigit 12, 8: steps 5e-3 and 1e-4; 0.1077 and 2.15e-3; 5e-3 and 1e-3). Reproduces R's quartic hessian to 1e-13.
- an analytic hessian attribute is used for Newton steps; the reported hessian with hessian = TRUE is still the finite-difference one (the quadratic with exact hessian 2 I gave 8.8e-17 off-diagonals, not exact zeros).
- check.analyticals: one extra function call at the start compares the analytic gradient with the numerical one; error "probable coding error in analytic gradient" (and ... Hessian); a gradient of the wrong length/mode is ignored with the warning "gradient supplied is of the wrong length or mode, so ignored" (same for the hessian).
- Errors: "invalid iteration limit in nlm" (iterlim 0), "invalid gradient tolerance in nlm" (gradtol < 0), "missing value in parameter", "invalid parameter length", "invalid function value in 'nlm' optimizer" (a vector f, or NA at later points). Not validated (accepted silently): typsize = 0, stepmax < 0, fscale <= 0, ndigit < 0.
- Non-finite f at the start: warnings "NA/NaN replaced by maximum positive value" or "Inf replaced by maximum positive value" (3 times), result minimum 1.797693e308, estimate = start, code 1: nonsense.
- Flat f: minimum 1, code 1, 0 iterations. A start at the optimum: code 1 after 1 iteration. Scales: 1e8 * f fine (error 1e-6); 1e-8 * f stops early (far); a shift of 1e8 in the parameters: code 3 after 1 iteration (far from the optimum): R's results are poor there, rStats.js should converge (candidate differences).

Proposed API:
```ts
nlm(f: (x: number[]) => number | { value: number; gradient?: number[]; hessian?: number[][] }, p: number[], options?: {
  hessian?: boolean; typsize?: number | number[]; fscale?: number; ndigit?: number; gradtol?: number; stepmax?: number;
  steptol?: number; iterlim?: number; checkAnalyticals?: boolean }): { minimum; estimate; gradient; hessian?; code; iterations; warnings }
```
Reuse: `src/optim/optim.ts` (BFGS, vmmin), `src/numerics/deriv.ts` (grad/hessian: not the same rule), linalg (Cholesky).
Implementation: a Dennis-Schnabel line-search quasi-Newton (secant BFGS, finite-difference rules above, the stopping tests with gradtol/steptol/stepmax/iterlim, the five codes) written from the book.

## nlminb

R: `nlminb(start, objective, gradient = NULL, hessian = NULL, ..., scale = 1, control = list(), lower = -Inf, upper = Inf)`; PORT (Gay) routines; control eval.max 200, iter.max 150, trace 0, abs.tol 0, rel.tol 1e-10, x.tol 1.5e-8, xf.tol 2.2e-14, step.min 1, step.max 1, sing.tol rel.tol, scale.init, diff.g.
Returns par, objective, convergence, iterations, evaluations (function, gradient), message.
Facts (nlminb1): see the log. Summary:
- convergence 0 with "X-convergence (3)", "relative convergence (4)", "both X-convergence and relative convergence (5)", "absolute function convergence (6)"; convergence 1 with "singular convergence (7)", "false convergence (8)", "function evaluation limit reached without convergence (9)", "iteration limit reached without convergence (10)", "See PORT documentation.  Code (82)" (lower > upper), "'control' component 'rel.tol' = 1e-16, is out of range" (out-of-range control; 0 iterations).
- Rosenbrock: 35 iterations (no gradient), evaluations (44, 74); (43, 36) with gradient; (33, 26) 25 iterations with gradient and hessian. Result accurate to 1e-9. The gradient count includes finite-difference calls (74).
- bounds: solution on the bound exact with an analytic gradient; with numerical gradient 1e-6 inside the bound (par 1.2e-6, bound 0); start outside the bounds is moved in silently; bound vectors of wrong length are accepted silently.
- exactly quadratic, no gradient: "false convergence (8)", convergence 1 (at the optimum within 1e-8): PORT with a finite-difference gradient fails to detect convergence: candidate difference.
- non-finite at the start: no error, objective Inf, "X-convergence (3)", warnings "NA/NaN function evaluation": nonsense (candidate difference: error). NaN gradient/hessian: errors "NA/NaN gradient evaluation", "NA/NaN Hessian evaluation"; gradient of wrong length: "gradient function must return a numeric vector of length 2"; empty start: "'d' must be a nonempty numeric (double) vector"; unknown control name: warning "unrecognized control element named ‘foo’ ignored".
- unbounded: sum(x) "singular convergence (7)" (par -5e11); exp(-x) after 150 iterations "iteration limit ... (10)". Poor scale: 1e-8 * f and a 1e8 shift stop early (R: X-convergence far from the optimum).

Proposed API:
```ts
nlminb(start: number[], objective: (x: number[]) => number, options?: { gradient?; hessian?; scale?: number | number[];
  control?: { evalMax?; iterMax?; absTol?; relTol?; xTol?; xfTol?; stepMin?; stepMax?; singTol?; scaleInit?; diffG? };
  lower?: number | number[]; upper?: number | number[] }): { par; objective; convergence; message; iterations; evaluations: [number, number]; warnings }
```
Implementation: PORT is Gay's trust-region (double-dogleg) quasi-Newton with bound handling (published: Gay 1983, ACM TOMS 9(4); Dennis, Gay, Welsch 1981): an independent bound-constrained trust-region BFGS/Newton to the optimum with R's tolerance semantics and message mapping. Large (a few hundred lines); precedent: nls "port" is an own implementation (D0532).
Reuse: lbfgsb.ts (bounded quasi-Newton) is NOT suited to give PORT's messages; mixedMinimiser.ts and src/meta rmaMv.ts already use an own bounded minimiser: look at what they use before writing a third.

## constrOptim

R: `constrOptim(theta, f, grad, ui, ci, mu = 1e-4, control = list(), method = if (is.null(grad)) "Nelder-Mead" else "BFGS", outer.iterations = 100, outer.eps = 1e-5, ..., hessian = FALSE)`.
Algorithm (reconstructed from the help page, Lange 2001 p. 185 and probes, matches R's outputs): for outer iteration n, minimise R(theta; theta_n) = f(theta) - mu sum_i [ (ui theta_n - ci)_i log((ui theta - ci)_i) - (ui theta)_i ] with optim (infeasible points return NaN/Inf), starting at theta_n; stop when |obj - obj.old| < (0.001 + |obj|) outer.eps (checked for outer.eps from 1 to 1e-12: outer iterations 1, 2, 2, 2, 3, 3, 3, 3, 4, 18).
Result: optim's result plus `barrier.value` = -mu sum_i [ s_i log s_i - (ui theta)_i ] at the final theta (s = ui theta - ci; matched to 8 digits) and `outer.iterations`; counts = sum of optim's counts.
Facts: errors (exact) "initial value is not in the interior of the feasible region", "initial value in 'vmmin' is not finite", "function cannot be evaluated at initial parameters", "non-conformable arguments"; a ci of the wrong length is silently recycled (candidate: error); BFGS without grad gives `could not find function "grad"`; L-BFGS-B: "L-BFGS-B needs finite values of 'fn'"; one-dimensional Nelder-Mead: the optim warning each outer iteration; convergence 7 + "Barrier algorithm ran out of iterations and did not converge" when the loop reaches outer.iterations even if the last iteration passed the test (candidate difference); outer.eps < 0 never converges; outer.eps = 0 ends in the vmmin error. The test is relative to 0.001 + |obj|: a small objective (1e-8 f) stops after one outer iteration far from the optimum (candidate difference: none needed; same rule is faithful but poor).
Proposed API:
```ts
constrOptim(theta: number[], f: (x: number[]) => number, ui: number[][], ci: number[], options?: { grad?; mu?; control?: OptimControl;
  method?: OptimMethod; outerIterations?; outerEps?; hessian?: boolean }): OptimResult & { outerIterations: number; barrierValue: number }
```
Reuse: `optim` (all of it; BFGS and Nelder-Mead reproduce R's paths so outer iterations agree). Small (about 100 lines).

## polyroot

R: `polyroot(z)`, coefficients in increasing order, real or complex; Jenkins-Traub CPOLY; returns n - 1 complex roots (trailing zeros dropped). See the log (section 4) for the order, the errors "invalid polynomial coefficient" (NA, NaN, Inf), "unimplemented type 'character' in 'polyroot'\n", empty/constant/zero input -> no roots without error, accuracy.
Proposed API: `polyroot(z: number[] | { re: number[]; im: number[] }): { re: number[]; im: number[] }`.
Implementation: Jenkins & Traub's three-stage algorithm for complex polynomials (Algorithm 419), from the paper: gives R's order (smallest modulus first, deflation), and the scale handling (R's roots for 1e150-scaled coefficients are exact; the algorithm scales). Medium (about 300 lines, careful with deflation and tolerances). An alternative (eigenvalues of the companion matrix via `src/linalg/eigen.ts`, which returns real and imaginary parts) is simple but gives another order and is less accurate for Wilkinson-type polynomials.

## Self-starting models, getInitial

- All ten models are already in rStats.js's nls (values and gradients checked); what 1.31.0 adds is `getInitial(formula, data)` (and possibly the SS functions as standalone value-and-gradient functions).
- Facts: R's initial values equal the final nls coefficients to ~1e-7 relative (SSbiexp 3e-6; SSfol 2e-2: its initial values are not converged, nls then needs 3 iterations); noise-free data fail (nls: "number of iterations exceeded maximum of 50"; SSbiexp "singular matrix 'a' in solve"); x = 0 breaks SSmicmen ("NA/NaN/Inf in 'x'"), SSasympOrig, SSweibull gradient; messages "too few distinct input values to fit ..." (list in the log; thresholds logis 4, asymp 3, micmen 3, asympOrig 3, asympOff 4, gompertz 4, fpl 5, weibull 5, biexp 6); duplicated x are averaged; NA responses dropped; scale equivariance holds exactly; `control` given to nls is passed to the initial routine's inner nls (tol = 1e-12 fails).
- The initial routines are R's own (sortedXyData, lm on a transformed response, an inner nls with "plinear", peeling for biexp): their rules are not in the help pages except SSlogis' example; not reproduced.
- rStats.js: getInitial returns the least-squares optimum (what R's returns to 1e-7), computed by rStats.js's nls; exact data are not an error (D0532); SSfol's R value is a non-converged start (do not compare it; compare the fit).

## stats4::mle (experiments mle1 to mle4)

R: `mle(minuslogl, start, optim = stats::optim, method = if (!useLim) "BFGS" else "L-BFGS-B", fixed = list(), nobs, lower, upper, ...)`.
- start defaults to the function's default arguments; start/fixed/lower/upper as a list of vectors or a packed vector; unknown names: error "some named values are not arguments to the supplied log-likelihood"; method L-BFGS-B when bounds are given; `...` (control, ...) go to optim.
- vcov = solve(optim's hessian at the optimum) over the free parameters; a singular hessian is an error at fit time ("Lapack routine dgesv: system is exactly singular: U[2,2] = 0"). coef = the FULL vector (fixed values included); vcov, summary's coefficient matrix and confint only the free parameters. All parameters fixed: no optimisation, vcov empty, df 0.
- logLik = -min, with attributes df (free parameters) and nobs (only if given; else NA); AIC = -2 logL + 2 df; BIC needs nobs (= AIC + (log nobs - 2) df); summary: estimates, standard errors, m2logL.
- Estimates agree between methods only to optim's stopping (6e-4 relative between BFGS and L-BFGS-B on the EC50 example); the log-likelihood agrees to 1e-6.
- A boundary optimum keeps the full 2 x 2 hessian (xhalf on its bound 4: vcov 20.949, -7.712, 3.498).
- **profile**: for each parameter the data frame (z, par.vals.<names>), z = sign(theta - theta_hat) sqrt(2 (min_other(-logL) - min)); the grid is theta_hat + k * del * se (se = summary's standard error, del = zmax / 5 = 0.51516586 with the defaults alpha 0.01 and zmax = 2.5758293), k = 0, then -1, -2, ... and 1, 2, ... in each direction until the first point with |z| >= zmax (included) or the bound, or maxsteps; the other parameters are optimised at each value (the columns show them). maxsteps-limited behaviour adds finer steps (not pinned).
- **confint(fit, parm, level = 0.95)**: for each parameter, `sp <- spline(x = par.vals, y = z)` (fmm cubic spline, n = 3 * length(x)), `approx(sp$y, sp$x, xout = c(-zc, zc))` with zc = qnorm(1 - (1 - level) / 2): a linear inversion on the fine spline grid. Verified to all digits at levels 0.95 and 0.90 for a two-parameter and a binomial profile. NA when the profile does not reach |z| = zc (level 0.999 above, or one-sided profile at a bound); no warning.
- Accuracy against the exact profile limits: 1e-4 to 2e-5 relative on smooth likelihoods; the binomial 1-of-10 lower limit 0.011183 against the exact 0.005991 (87% off).
- confint returns a named length-2 vector for one free parameter, a matrix (rows = parameters, columns "2.5 %" "97.5 %") otherwise; `parm` by name or number; `profile(which = )` by number only (a name fails: "subscript out of bounds").

Proposed API (names as objects):
```ts
mle(minuslogl: (p: Record<string, number>) => number, options?: { start?; fixed?; lower?; upper?; method?; control?: OptimControl; nobs?: number }):
  MleFit { coef (full), fixed, vcov (free), logLik, df, nobs, aic, minuslogl, details (optim result), method }
mleSummary(fit), mleProfile(fit, { which?, maxsteps?, alpha?, zmax?, del? }), mleConfint(fit, { parm?, level? , profile?: ProfileResult }), mleLogLik/AIC/BIC (functions of the fit)
```
Reuse: `optim`, `optimHess` (central differences of the gradient or of fn), `solve` from linalg, `spline` and `approx` from numerics/interp (check that `spline` has the fmm method with n = 3 * length), `qnorm`, `qchisq`.

## Choices (to be decided by the owner)

1. nlm: reproduce R's finite-difference rules (the forward-to-central switch is triggered by a failed line search with the forward gradient; see log section 7) (forward gradient 1e-6, central 1e-4, hessian forward second differences with the signed max) or use better ones.
   Facts: the hessian rule is reproducible exactly (checked at 1e-13); R's hessian is inaccurate by design (3e-4 relative on Rosenbrock, 16 vs 2 at scale 1e4).
   Options: (a) reproduce R's hessian rule (agree with R to 1e-10 at the same estimate; carries R's inaccuracy and the odd signed max), (b) accurate central differences (differences from R up to 3e-4 relative, documented), (c) option `hessianRule: "r" | "accurate"`.
   Recommended: (a) with |x_i| instead of the signed x_i (identical whenever x_i >= -typsize_i... i.e. except for coordinates below -typsize, where R's step is typsize-based; record it as a difference: R's rule looks like a missing abs). Option (c) is cheap if the owner wants both.
2. nlm/nlminb iteration counts and codes: report own counts; require only the code category. Recommended: own counts, documented as not matching R's (as survreg, D0765).
3. nlm and nlminb at a non-finite start, and f flat/linear: R returns a nonsense result (minimum 1.797e308, code 1; objective Inf with convergence 0). Recommended: error ("function value is not finite at the starting point"), not imitated.
4. nlminb on an exactly quadratic function (R: false convergence (8), convergence 1). Recommended: converge (0) with an appropriate message; not imitated.
5. nlminb's message set: reproduce PORT's wording for the codes we can produce (3, 4, 5, 6, 7?, 8?, 9, 10) or a simpler own set. Recommended: the same strings for X-convergence (3), relative convergence (4), both (5), absolute (6), evaluation limit (9) and iteration limit (10); no 7/8 (they are failures of PORT); "See PORT documentation.  Code (82)" replaced by an error for lower > upper.
6. nlm/nlminb/constrOptim poor stops at badly scaled problems (1e-8 f, shift 1e8): R stops early. Recommended: converge to the optimum (as D0874/D0765).
7. constrOptim quirk (convergence 7 although the last outer iteration passed the test). Recommended: convergence 0 if the test holds at the last allowed iteration; document.
8. constrOptim input checks: ci of the wrong length, ui vector (R: silently recycled / treats a vector as a column), BFGS without grad (R's message `could not find function "grad"`). Recommended: errors with clear messages ("ci must have one element per row of ui", "grad is required for method BFGS and CG"); keep R's error for L-BFGS-B ("L-BFGS-B needs finite values of 'fn'").
9. polyroot: Jenkins-Traub from the paper (R's order, smallest modulus first) versus eigenvalues of the companion matrix (another order). Recommended: Jenkins-Traub (R's order and the accuracy on scaled input), compared by sorted set in tests; if the order does not match after implementation, document it.
10. polyroot's tiny imaginary parts for real roots (R: 1e-16, up to 1e-11 for Wilkinson 10). Options: report what the algorithm gives, or clean (exact zero imaginary parts for real roots of real polynomials, exact conjugate pairs). Recommended: report the algorithm's values (tests compare with tolerance, as R's own help page rounds); revisit if the order/accuracy match is poor.
11. getInitial: return the LS optimum (R's to 1e-7) for all ten, with R's "too few distinct values" errors and R's thresholds; SSfol returns the optimum too (R's differs by 2e-2 as it is a non-converged start). Recommended: yes; the thresholds as R's list in the log.
12. Self-start on noise-free (exact) data: R fails ("number of iterations exceeded maximum of 50"); rStats.js nls returns the estimates (D0532). Recommended: keep.
13. mle API: R's likelihood has named arguments (possibly vectors, names joined with a dot: b.(Intercept)). Recommended: a function of an object of named scalar parameters `(p) => number`, `start` (default: required, since JavaScript has no default arguments to read), `fixed`, `lower`, `upper` as objects; vector-valued parameters left out (the user writes b1, b2 names).
14. mle profile and confint. Facts: R's grid is theta_hat + k del se (del = zmax / 5), confint is spline(fmm, n = 3 m) plus a linear inversion: reproducible to all digits once the grid is the same. The profile needs the other parameters optimised at each grid value (with optim from the previous values: only the optimum matters, to 1e-6 in z). The limits are only about 1e-4 relative accurate (the 1-of-10 binomial lower limit 87% off).
   Options: (a) reproduce R's grid and interpolation (agree with R to ~1e-6 given a converged profile), (b) exact roots of the profile likelihood (more accurate, differs from R by the interpolation error up to 1e-4 relative on smooth cases and 87% in the worst), (c) both: `confint` exact by default and `method: "r"` the interpolation; `profile` returns R's grid in all cases.
   Recommended: (c) with the exact roots as the default (consistent with nls D0532 where exact roots were chosen and documented) and R's grid/interpolation through an option, tested against R; NA where the profile (or the exact root search within the bounds) does not reach the level, as R.
15. mle fixed/bounds/method: pass method, lower, upper and control to rStats.js's optim (it reproduces R's BFGS, Nelder-Mead, CG and L-BFGS-B paths, so estimates agree with R to ~1e-12 where the paths are reproduced). Default "BFGS", "L-BFGS-B" when bounds are given; "Brent" for one parameter with bounds. Recommended: yes. Fixed parameters excluded from vcov, summary and confint; coef returns all.
16. vcov: the inverse of optim's `hessian = TRUE` (optimHess central differences of the gradient or fn, ndeps 1e-3); a singular hessian is an error (R: the Lapack message). Recommended: use optimHess (agrees with R at equal estimates); a singular hessian: an error "the Hessian is singular: the likelihood is flat in some direction" (R's text is a Lapack message, not imitated).

## Scope questions

- nlm, nlminb, constrOptim, polyroot are independent; mle depends on optim (done) and optimHess (done). Order of work: constrOptim (small, reuses optim), nlm (medium, from the book), polyroot (medium), getInitial (small after nls), nlminb (largest: PORT-like, bounds), mle (medium; its profile needs the probes first).
- nlm: print.level (no printing: accept and ignore?), the 'hessian'-attribute use in Newton steps (can be cut: use secant BFGS always and only use analytic derivatives for the gradient; cost of keeping: a second code path).
- nlminb: scale, scale.init, diff.g, step.min/max, sing.tol, xf.tol, trace: accept but their effect on the path is not reproducible; implement x.tol, rel.tol, abs.tol, eval.max, iter.max, and treat the others as accepted-ignored? (Cost of full PORT fidelity: very high.)
- constrOptim with method "SANN" or "CG" (random or poor): include (just optim methods) but tests only for Nelder-Mead and BFGS.
- mle: vector-valued parameters, `update`, `plot`/`profile` plotting objects (leave out: `plot` is not an API here), `optim =` custom optimiser argument (leave out).
- getInitial: also `selfStart`, `sortedXyData`, `NLSstClosestX`... (leave out); the SS functions as standalone functions with gradient attributes (cheap: expressions exist in nlsFormula.ts).
- polyroot: complex coefficient input (R supports; rStats.js has no complex type: {re, im} arrays); leave out unless asked.

## Risks and doubts

- mle's `maxsteps`-limited grid (finer steps) is not pinned; the default grid and the confint interpolation are.
- R's nlm and nlminb outputs depend on PORT/Dennis-Schnabel details (e.g. when nlm switches to central differences); rStats.js can only match the optimum, not the code/messages of borderline cases.

## Decisions (2026-12-01)

The owner delegated the decisions to Claude ("この質問も含め、全てあなたが慎重に推薦を決めてその決定に従う"), each
reviewed one by one:

1. nlm's derivatives: R's rules (forward gradient, the switch to central differences, the hessian's forward second
   differences), with |x_i| where R uses the signed x_i (a difference documented: R's step looks like a missing abs).
2. Iteration counts: rStats.js's own; tests compare the optimum and the category of the code. Documented.
3. A non-finite value at the start: an error, not R's nonsense result.
4. nlminb on an exact quadratic: convergence 0 (R: false convergence 8). Documented.
5. nlminb's messages: PORT's wording for 3, 4, 5, 6, 9, 10; lower > upper an error.
6. Badly scaled problems: converge to the optimum (R stops early). Documented.
7. constrOptim: convergence 0 when the last allowed outer iteration passes the test.
8. constrOptim's input checks: clear errors (ci's length, ui as a matrix, a gradient required for BFGS and CG).
9. polyroot: Jenkins-Traub from the paper; tests compare sets. **Revised while implementing (2026-12-01)**: the
   eigenvalues of the companion matrix of the polynomial in a variable scaled by a power of two, polished by Newton steps
   (src/linalg/eigen.ts is tested against R; R's order cannot be compared without its algorithm either way; the scaling
   gives the same range of coefficients as R's, 1e-300 to 1e300). The roots sorted by modulus, then argument.
10. polyroot: the algorithm's values (tiny imaginary parts kept).
11. getInitial: the least-squares optimum for all ten models, with R's "too few distinct values" errors and thresholds.
12. Exact (noise-free) data: nls returns the estimates (D0532), not R's failure.
13. mle: a function of an object of named scalar parameters; `start` required; `fixed`, `lower`, `upper` objects;
    vector-valued parameters left out.
14. mle's confint: the exact roots of the profile likelihood by default, R's grid and spline interpolation through an
    option (`method: "r"`), `profile` returning R's grid; NA where the level is not reached, as R.
15. mle: method, lower, upper and control passed to optim (BFGS by default, L-BFGS-B with bounds, as R; Brent only when
    given: revised while implementing, R does not choose it); fixed parameters out of vcov, summary and confint.
16. mle's vcov: optimHess; a singular hessian an error with a clear message.

Scope: print.level accepted and ignored; nlm's analytic hessian attribute not used in the steps (only the gradient);
nlminb implements x.tol, rel.tol, abs.tol, eval.max, iter.max and accepts the other controls without effect
(documented); constrOptim with every optim method (tests for Nelder-Mead and BFGS); mle's update and plot left out; the SS
functions as standalone functions with their gradients included; polyroot with complex coefficients left out. Order of
work as proposed: constrOptim, nlm, polyroot, getInitial and the SS functions, nlminb, mle.
