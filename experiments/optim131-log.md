# 1.31.0 preliminary research: optimisation and likelihood (log, in time order)

Prefix `optim131`. Clean room: R's help pages (stats: nlm, nlminb, constrOptim, selfStart, getInitial, SS*; base:
polyroot; stats4: mle, mle-class, profile-methods, profile.mle-class, confint-methods, summary-methods, summary.mle-class,
coef/logLik/vcov/update-methods, read with `tools::Rd2txt`), papers as I know them (Dennis & Schnabel 1983; Gay 1983 and
Dennis, Gay & Welsch 1981 for PORT; Lange 2001 for the adaptive barrier; Jenkins & Traub 1972 for polyroot), and the
output of exported functions called with designed inputs (some `f` record the points at which they are called: a
designed probe, no code is read). R 4.6.2, x86_64.

## 0. What rStats.js already has

- `src/optim/optim.ts`: optim with Nelder-Mead, BFGS, CG, L-BFGS-B, SANN, Brent, which reproduce R's paths and counts
  (oracle/optim-behaviour.md: the algorithms are Nash's and Zhu et al.'s, published); `optimHess`; `src/optim/localmin.ts`
  (optimize), `uniroot`, `src/numerics/deriv.ts` (grad, jacobian, hessian of numDeriv). No nlm, nlminb, constrOptim,
  polyroot, mle, getInitial.
- nls (1.7.0, src/models/nls.ts, nlsFormula.ts): all ten self-starting models are accepted inside formulas with their
  values and gradients; the initial values are rStats.js's own heuristics (oracle/nls-behaviour.md section 6, "need
  not reproduce R's"); `getInitial` is not exported; `algorithm = "port"` is an own bound-constrained Gauss-Newton (D0532).
- Earlier optimisers were compared with R by the optimum, not the path: D0874 (rma.mv/rma.glmm "maximised to the
  optimum", agree to 1e-5 relative; the log-likelihood never below R's), D0765 (survreg), D0739 (multinom BFGS stops
  earlier, rStats.js is exact), D0802 (ets). Only optim's own methods follow R's iterations.

## 1. nlm (optim131-nlm1.R, nlm2, nlm3)

nlm1: defaults and codes on quadratics, Rosenbrock, analytic gradient/hessian attributes, the options, errors.

- Quadratic `sum((x - 1:2)^2)` from (10, 10): estimate (1, 2) within 1e-13, code 1, 2 iterations; gradient reported is the
  numerical one (2.8e-13); hessian = TRUE gives diag(2, 2) (offdiagonal 1.7e-16).
- Rosenbrock from (-1.2, 1): numerical gradient: estimate (0.999998, 0.999996), code 1, 23 iterations, hessian
  [[802.2368, -400.0192], [-400.0192, 200]] (the exact one at that point is 801.9968, -399.9992: see nlm3); with the gradient
  attribute: estimate (1 + 9e-11, 1 + 1.8e-10), 24 iterations, hessian 802.2400; with gradient and hessian: 24 iterations.
- Codes (what produced them): 1 (gradient small) the usual; 2 (iterates within steptol): `nlm(fr, c(-1.2, 1), steptol = 1e-20, gradtol = 1e-20, iterlim = 1000)` gave code 2 (22
  iterations, gradient still 3e-3: the NUMERICAL gradient's noise stops it) and gradtol = 1e-20 alone gave code 3 (24
  iterations); 4: iterlim (iterlim = 1 and 3: code 4, estimate after that many steps); 5: `nlm(function(x) -x^2, 1, stepmax = 1)` (code 5 after
  5 iterations, estimate 6) and the linear function sum(x) (code 5, estimate -7905.7 after 6 iterations).
  My first labels in the script (code3/code2) were guesses and are wrong; the table above is from the output.
- Defaults: typsize 1, fscale 1, ndigit 12, gradtol 1e-6, stepmax max(1000 sqrt(sum((p/typsize)^2)), 1000), steptol 1e-6, iterlim 100.
  The estimate is only gradtol-accurate: its error is about 1e-6 (4e-6 in the Rosenbrock example), the minimum ~1e-12.
- Not validated: typsize = 0, stepmax < 0, fscale <= 0, ndigit < 0 are accepted silently (same result as default, ndigit = -1
  changed the path). Errors (text exact): "invalid iteration limit in nlm" (iterlim = 0), "invalid gradient tolerance in nlm"
  (gradtol < 0), "missing value in parameter" (NA in p), "invalid parameter length" (empty p), "invalid function value in 'nlm' optimizer"
  (f returns a vector of length 2, or NA/NaN at a trial point after the start in some cases), "probable coding error in
  analytic gradient" and "probable coding error in analytic Hessian" (check.analyticals, a gradient (5, 5) at (1, 2)).
- Warnings (exact): a NaN or Inf function value at the START: "NA/NaN replaced by maximum positive value" or "Inf replaced by maximum positive value" (each 3
  times; the result is minimum 1.797693e308, estimate = start, code 1, 0 iterations: nonsense, a candidate difference: rStats.js should raise an error);
  "gradient supplied is of the wrong length or mode, so ignored" and "hessian supplied is of the wrong length or mode, so ignored" (the fit goes on with numerical derivatives).
  With check.analyticals = FALSE a wrong gradient (5, 5) runs on to code 3 at a wrong point.
- A flat function f = 1: minimum 1, code 1, 0 iterations, hessian zeros. Start at the minimum: 1 iteration (0 if gradient exactly 0 with
  numerical: 1 iteration in the output), code 1.
- Scale: 1e8 * f gives code 2 after 3 iterations with the estimate (0.9999995, 1.999999) (error 1e-6); 1e-8 * f stops after 1 iteration at (9.9999998, 9.9999998)
  with code 2: far from the minimum (1, 2) (the function is almost flat on the scaled gradient test): R stops far from the optimum when f is small (fscale defaults to 1; fscale = 1e-8 would fix it).
  A shift of 1e8 in the parameters: the first step does not move properly: code 3 after 1 iteration, estimate (100000010, 100000010) (an error of R: typsize 1 vs the shift; the optimum is at (1e8 + 1, 1e8 + 2)).

nlm2: the points at which f is called (designed probe of the finite-difference rule):
- Forward gradient differences with step 1e-6 * max(|x_i|, typsize_i) = sqrt(10^-ndigit) * max(|x_i|, typsize_i) (3 -> 3.000003, 4 -> 4.000004; ndigit 6: 1e-3 relative; ndigit 15: 3.2e-8 would be... the points show 1e-7 (the noise floor sqrt(eps)=1.5e-8 is not the rule: rnoise = max(10^-ndigit, eps)? ndigit 15 gave step 1e-7 = sqrt(1e-14): consistent with 10^-ndigit)).
- Central differences with step 1e-4 * max(|x_i|, typsize_i) = (10^-ndigit)^(1/3) appear later (near the minimum), once forward differences are no longer good
  enough (the switch rule itself is not pinned: it happens at iteration 2 for the quadratic, at the iteration where the step is tiny).
- The function is called twice at the start point (an extra check), then 2 more for the forward gradient: the first four points are [x0, x0, x0 + h1 e1, x0 + h2 e2].
- With an analytic gradient the counts: 1 iteration of the quadratic needs 6 calls (check.analyticals adds 2: 4 calls without it); hessian = TRUE adds the final difference points.
- Iterations count: the quadratic in 2 variables takes 2 iterations with 18 calls (no gradient), 21 with hessian = TRUE (+ 5: the second differences at the end: (x+h1 e1, x+h2 e2, x+2h1 e1, x+h1 e1+h2 e2, x+2h2 e2)).

nlm3: the Hessian rule (designed minimum far from 0, signed coordinates):
- hessian = TRUE: forward second differences of f (with a numerical OR an analytic gradient: the points are f values in both cases) with step
  h_i = (10^-ndigit)^(1/3) * max(x_i, typsize_i), where **x_i is signed, not |x_i|** (x = (50, -7): steps 5e-3 and 1e-4, not 7e-4; ndigit 8: 0.1077 and 2.15e-3; typsize 10: 5e-3 and 1e-3). An odd
  rule (the gradient steps use |x_i|); recorded as R's behaviour and the rStats.js recommendation is to match it for compatibility only if the owner wants the hessian to agree
  (its error is O(h f''') so it is visible: Rosenbrock's H11 802.2368 against the exact 801.9968).
- The formula reproduces R's hessian to 1e-13 relative on the quartic: H_ii = (f(x + 2 h_i e_i) - 2 f(x + h_i e_i) + f(x)) / h_i^2, H_ij = (f(x + h_i e_i + h_j e_j) - f(x + h_i e_i) - f(x + h_j e_j) + f(x)) / (h_i h_j)
  (checked in node against optim131-nlm3.json: R 1.02479363301006, -5.7878859e-5, 0.170998732187992; my 1.024793633128, -5.7878859e-5, 0.1709987321879).
- Large coordinates make the hessian poor: a minimum at m = 1e4 of (x - m)^4 + (x - m)^2 gives 16.03 against the exact 2.00002.

## 2. nlminb (optim131-nlminb1.R)

- Result fields: par, objective, convergence (0 or 1), iterations, evaluations (c(function, gradient); the gradient count includes the finite-difference function calls: Rosenbrock without gradient 44 and 74), message.
- Messages (exact) with the convergence they come with: "X-convergence (3)", "relative convergence (4)", "both X-convergence and relative convergence (5)",
  "absolute function convergence (6)" (all convergence 0); "singular convergence (7)", "false convergence (8)", "function evaluation limit reached without convergence (9)",
  "iteration limit reached without convergence (10)" (convergence 1); "See PORT documentation.  Code (82)" (lower > upper: convergence 1, 0 iterations); "'control' component 'rel.tol' = 1e-16, is out of range" (rel.tol too small, convergence 1, 0 iterations).
- Rosenbrock from (-1.2, 1): par (1 - 1.6e-10, 1 - 3.3e-10) objective 2.8e-20, 35 iterations, X-convergence (3); with gradient 35 iterations 43/36 evaluations; with gradient and Hessian 25 iterations, objective 0 exactly.
  The default tolerances give estimates accurate to ~1e-9 (par) and the optimum to rel.tol 1e-10.
- Exactly quadratic sum((x - 1)^2) from a random start: convergence 1 "false convergence (8)" (!), par within 1e-8 of the optimum: PORT fails to declare convergence on an exact quadratic with numerical gradients. Candidate difference (rStats.js: convergence 0).
- Bounds: a bound that is not active far from the start gives the free optimum; the solution on a bound is exact (par[1] 6.9e-18 with gradient, 1.2e-6 without: the numerical gradient leaves the variable near the bound: 1e-6 error); start outside the bounds is moved in (no error, no warning); lower recycled; wrong length of bounds is NOT an error (lower = c(0, 0) for 3 parameters ran, result at 1: the bound ignored or recycled).
  The 25-dimensional flb example: par[24] = 2.109093 and others at 2 or 4, objective 368.1059, 6 iterations, evaluations 10/177, "relative convergence (4)".
- Controls: iter.max = 1: convergence 1 message (10), iterations 1; eval.max = 5: message (9); eval.max = 1: par = start, objective 24.2, evaluations (1, 2). abs.tol = 1e-3: "absolute function convergence (6)" at objective 4.6e-4 (convergence 0). rel.tol 1e-3, xf.tol: same path as default for Rosenbrock (no effect there); x.tol = 1e-2 stops early at (0.9973, 0.9946); scale and step.min/step.max change the path only slightly. Unknown control names: warning "unrecognized control element named ‘foo’ ignored".
- Non-finite values: NaN at the start: convergence 0, objective Inf, "X-convergence (3)", warnings "NA/NaN function evaluation" x5 (nonsense, candidate difference: error). Inf at the start: objective Inf, no warning, same nonsense. A NaN gradient: error "NA/NaN gradient evaluation"; NaN Hessian: error "NA/NaN Hessian evaluation"; a gradient of wrong length: error "gradient function must return a numeric vector of length 2". Empty start: error "'d' must be a nonempty numeric (double) vector". NA in start: runs with par NA (nonsense).
- Unbounded functions: sum(x): convergence 1, "singular convergence (7)", par -5e11; exp(-x): "iteration limit reached without convergence (10)" after 150 iterations at x = 101.7. Flat function: "both X-convergence and relative convergence (5)", 1 iteration. Start at the minimum: "X-convergence (3)", 1 iteration.
- Names of start are passed to objective (names(x) are a, b) and kept in par.
- Scale of f: 1e8 * f: converges (23/14 evaluations); 1e-8 * f: stops after 1 iteration at (9.9999998, 9.9999998) (R stops far from the optimum, "X-convergence (3)": the function is flat on the x.tol test scale), a candidate difference; a shift of 1e8: stops after 2 iterations at (1e8, 1e8): objective 0.151 (the optimum is 0).

## 3. constrOptim (optim131-constr1.R, constr2, constr3)

- Reproduced rule (from outputs, then checked by a prototype in node on top of rStats.js's optim, /tmp only): the adaptive log barrier of Lange (2001):
  R(theta; theta_n) = f(theta) - mu * sum_i [ (u_i theta_n - c_i) log(u_i theta - c_i) - u_i theta ], minimised by optim from theta_n (infeasible trial points give NaN/Inf);
  barrier.value = -mu * sum_i [ s_i log s_i - u_i theta ] at the result with s = ui theta - ci (matched exactly: -7.1812699e-6 and -1.9999999e-4 in constr3, where sum(ui theta) is not 0; constr2's two checks were poorly designed, the sum was 0: the term "- u_i theta" needs a design where the sum is nonzero).
  Gradient of the barrier term: g - mu * sum_i (s_n,i / s_i - 1) u_i.
- Outer stop rule: the loop stops when |obj - obj.old| < (0.001 + |obj|) * outer.eps where obj = the value of the barrier objective returned by optim and obj.old the previous one (the first obj.old = f + barrier at the start);
  checked by outer.eps = 1, 0.1, ..., 1e-12 (outer iterations 1, 2, 2, 2, 3, 3, 3, 3, 4, 18).
- **R's quirk**: convergence 7 and the message "Barrier algorithm ran out of iterations and did not converge" are returned whenever the loop reaches outer.iterations, even when the last iteration satisfied the test (outer.iterations = 3 -> convergence 7 with the same par as outer.iterations = 4 -> convergence 0, outer.iterations 3). Candidate difference: recommend convergence 0 when the test holds at the last allowed iteration.
- counts = sum of optim's counts (NA for the gradient with Nelder-Mead); for the first examples: box_bfgs counts (297, 94), 12 outer iterations; halfspace_bfgs (254, 48), 4; the prototype on rStats.js's optim gave the same par to 1e-9 and the same outer iterations (12, 4) but counts (302, 95) and (271, 49): the handling of trial points outside the feasible region (and where optim is first called) is not pinned (the counts differ by about 2 to 7%).
- Methods: Nelder-Mead (default without grad), BFGS (with grad), CG works (4 outer iterations, but stopped poorly: par (0.833, 0.334, 0.667), value -1.04 against -2.38: a poor stop by CG's maxit), SANN works (random), L-BFGS-B: error "L-BFGS-B needs finite values of 'fn'". BFGS without grad: error `could not find function "grad"` (R's own wrong message; recommend an error "gradient needed for BFGS"). Nelder-Mead with grad given: runs (grad ignored).
- Errors (exact): "initial value is not in the interior of the feasible region" (start on the boundary or outside); "initial value in 'vmmin' is not finite" (outer.eps = 0: runs until a point on the boundary); "function cannot be evaluated at initial parameters" (f NaN at start); "non-conformable arguments" (ui with the wrong number of columns); ci of the wrong length is NOT an error (recycled with a warning from `%*%`, or ignored when length 1): recommend an error. outer.iterations = 0: error "argument is of length zero". outer.eps < 0: never converges, convergence 7 after 100 outer iterations. A one-dimensional Nelder-Mead gives the warning "one-dimensional optimization by Nelder-Mead is unreliable:\nuse \"Brent\" or optimize() directly" once per outer iteration.
- mu: smaller mu = closer to the boundary optimum but more iterations; mu = 0 runs (value 3e-33, no error in the example), mu < 0 runs (nonsense: moves away from the boundary).
- Large and small objectives: the outer test is relative to 0.001 + |obj|, so 1e-8 * f stops after one outer iteration at (0.5, 0.5) with value 1.25e-7 (the optimum on the boundary is (1, 1) value 8e-8 * ...): R stops far from the optimum for small objective scales. 1e8 * f works (2 outer iterations).
- Maximisation with control = list(fnscale = -1) works (value 2.38, barrier +6.2e-4 sign flipped).
- hessian = TRUE: the optim hessian of the barrier-augmented function at the optimum (not of f).
- The interior optimum (quadratic with minimum inside): outer.iterations 3, barrier value 1.03e-4 (value -mu sum s log s at the optimum), par within 1e-8.

## 4. polyroot (optim131-polyroot.R)

- Returns n - 1 complex roots; trailing zero coefficients are dropped (c(1, 2, 1, 0, 0) = c(1, 2, 1)); zero constant terms give exact zeros first (c(0, 0, 0, 2, 1): 0, 0, 0, -2); constant or empty or all-zero input: length-0 result with no error and no warning.
- The order is that of the Jenkins-Traub algorithm: roughly increasing modulus (smallest first) but not sorted: 1:6 gives conjugate pairs with the real root last (-0.670 at the end); Wilkinson's 1..10 gives 1, 2, 3, 4, 5, 7, 6, 8, 9, 10. A conjugate pair comes with the positive imaginary part first for 1:3 (-1/3 +/- 0.4714i: + first), but in c(5, -2, 1) it is 1+2i then 1-2i, and in 1+x^2: +i then -i.
  Real roots come with a nonzero imaginary part at the 1e-16 level (1e-19 for cubic_real; as large as 1e-11 for Wilkinson 10, 1e-8 for Wilkinson 15), not exact zeros.
  The order cannot be matched without the same algorithm; compare as sorted sets (by modulus/argument with a tolerance) and say so.
- Accuracy: well-separated roots 1e-15; multiple roots: (x - 1)^3 -> 1 +/- 1e-16 (surprisingly good: the roots come back with imaginary parts ~7e-16, real error < 1e-15); (x+1)^8 (binom8): real parts -1 within 1e-12; the same with 12: roots spread to a ring of radius ~0.02 around -1 (real errors up to 2e-2, imaginary 0.02): R's polyroot is inaccurate for multiple roots (a property of the problem: the sensitivity of a root of multiplicity m is eps^(1/m): 1e-16^(1/12) = 0.04; a correct root-finder cannot do better, so compare by a tolerance of eps^(1/m)).
  Wilkinson 15: real errors up to 3e-6, imaginary 1e-7 (a problem property: sensitivity).
  cluster (1, 1 + 1e-4, 1 + 2e-4, 3): errors of 2e-7: the sensitivity of the cluster.
- Scale: coefficients 1e150, 1e-150, 1e300 give the right roots (1, 2) (imaginary 3.6e-20 in all: a scaling is applied); c(1e-200, 1, 1e200): -5e-201 +/- 8.66e-201 i (correct); c(1, 2, 1e-20): -0.5 and -2e20 (correct); c(1, 1e-300): -1e300.
- Errors (exact): NA, NaN or Inf coefficient: "invalid polynomial coefficient"; character: "unimplemented type 'character' in 'polyroot'\n" (with the newline); integer and logical are accepted (coerced).
- Complex coefficients are accepted (c(1i, 1, 1)); roots returned complex.
- Degree 20 and 50: roots on the unit circle at 1e-12; degree 100 with random coefficients: modulus range (0.61, 1.42).

## 5. Self-starting models (optim131-ss1.R, ss2, ss3, ss4)

ss1 (first run; x = seq(0, 10, 15) including x = 0): noise-free data failed for every model; noisy data failed for SSmicmen (x = 0: "NA/NaN/Inf in 'x'"), SSasympOrig ("Missing value or an infinity produced when evaluating the model") and SSweibull (the fit: "NA/NaN/Inf in foreign function call (arg 1)": the gradient has log(x) at x = 0).
ss2 (x = seq(0.5, 10, 15)): the same models on noise-free data all fail: "number of iterations exceeded maximum of 50" (zero-residual data: R's relative-offset criterion cannot converge), SSbiexp: "singular matrix 'a' in solve", SSfol: getInitial works but nls fails. With noise sd 0.05-0.15 all work: getInitial values equal the final nls coefficients, with 0 iterations (convInfo$finIter 0, isConv TRUE), except SSfol (3 iterations).
ss3: edges (messages exact):
- "too few distinct input values to fit a logistic model" (SSlogis, < 4 distinct x), "... an asymptotic regression model" (SSasymp), "... a Michaelis-Menten model" (SSmicmen), "... the 'asympOrig' model", "... the 'asympOff' model", "... the Gompertz model", "... a four-parameter logistic" (SSfpl), "... the Weibull growth model", "... a biexponential".
  Thresholds: logis 4, asymp 3 (but 3 gives garbage: Asym -Inf, R0 NaN, lrc -Inf and no error: candidate difference: error), micmen 3 (3 and 4 points: nls error "step factor 0.000488281 reduced below 'minFactor' of 0.000976562"), asympOrig 3 (then "singular gradient"), asympOff 4, gompertz 4, fpl 5, weibull 5, biexp 6 ("singular gradient" or "step factor" failures even with 5-6 points).
- Duplicated x are averaged first (sortedXyData): the same fit as the averaged data for equal values (logis_dup differs because the replicates differ; logis_dup_avg equals the plain fit).
- x = 0 is fine for SSlogis (the 0 row costs nothing) and SSweibull in the starting phase (weibull_x0 worked in the shifted design: start (10.0166, 7.9966, -3.0128, 2.0031)), an error for SSmicmen ("NA/NaN/Inf in 'x'"); x < 0 fine for logis and micmen. Decreasing curves: SSlogis gives scal < 0 and Asym = 10.02 for y = 10 - logistic (the same curve family); SSfpl gives A > B (A = 9.97, B = 0.103).
- NA in y: the row is dropped (df 11 of 14 rows, nobs 14); a constant response: SSlogis error "0 (non-NA) cases" (NaN from the logit), SSmicmen returns Vm = 3, K = 7e-17.
- Linear data: SSasymp error "step factor ... reduced below 'minFactor'", SSmicmen the same.
- Scale invariance: a response times 1e6 or 1e-6 and x times 1e6 or 1e-6 give the exactly scaled parameters (Asym, xmid, scal).
- control passed to nls (tol = 1e-12) is passed on to the starting routine's own nls: `nls(y ~ SSlogis(...), control = nls.control(tol = 1e-12))` fails with "step factor ... reduced below 'minFactor'" (R quirk; tol = 1e-8 works).
ss4: how far getInitial is from the tight optimum (tol 1e-10 refit): relative max difference of the initial values from the tight fit: SSlogis 4.7e-8, SSasymp 3.3e-8, SSasympOff 2.9e-8, SSasympOrig 7.4e-8, SSfpl 7.0e-9, SSgompertz 3.9e-8, SSmicmen 2.1e-10, SSweibull 5.3e-8, SSbiexp 3.2e-6, **SSfol 2.0e-2** (its initial values are a first estimate; the fit takes 3 iterations, to 6 for the tight one).
Rules found from the help page (SSlogis example only): sortedXyData (average y per distinct x, sorted), the logit of (y - min + 0.05 range)/(1.1 range), lm of x on it, then nls with algorithm "plinear" from those. The other nine routines' rules are not in the help pages: not reproduced (see Choices: getInitial returns the LS optimum).

## 6. stats4::mle (optim131-mle1.R run by the coordinator after "stats4" was added to the checker; mle2, mle3, mle4 mine)

mle1 (basic):
- Poisson one-parameter (EC50 data) lambda = 11.545455, vcov 1.0495868 (se 1.0244934), logLik -42.72678 with attributes df = 1 and nobs = 11 (only when `nobs` is given; otherwise `nobs` is NA and the attribute is absent),
  AIC 87.453561, BIC 87.851456 (= AIC + (log 11 - 2) * 1), AIC(k = 3) 88.453561; optim counts BFGS (14, 8). method "Brent" gives the same estimate (counts NA, NA).
- Two parameters (ymax, xhalf, NA outside the positive region): estimate (24.993092, 3.0570622), vcov [[17.845906, -3.7205716], [-3.7205716, 1.0708023]], BFGS counts (25, 18), logLik -28.604056; the bounded fit (lower = c(0, 0), L-BFGS-B) (24.99942, 3.0557789), vcov [[17.859296, ...]]: the optimum differs by 6e-4 relative between methods (optim's stopping), the log-likelihood to 1e-6; Nelder-Mead (24.999725, 3.0552454) counts 63; CG ends with convergence 1 at (24.9967, 3.0564).
  A control = list(maxit = 3) is passed to optim (convergence 1, estimate (17.83, 6.74)). In the log-parametrisation vcov [[0.028576, -0.048702], [-0.048702, 0.114573]].
- vcov is the inverse of optim's hessian at the optimum (checked: h [[0.20331, 0.70642], [0.70642, 3.38839]] inverts to the vcov); a warning "NaNs produced" appears when the hessian is evaluated across the region where the function is NA.
- Fixed parameters: `fixed = list(xhalf = 6)`: coef(fit) is the FULL vector (ymax 19.28809, xhalf 6), vcov only the free one (2.9293735, names "ymax"), logLik df 1; all parameters fixed: vcov empty, df 0, details empty, no optimisation, logLik at the fixed values; fixed with a lower bound on the other: coef (23, 4), vcov 0.695 (a boundary optimum xhalf = 4 gets a hessian with respect to the free parameter only).
- Boundary optimum (lower = c(0, 4)): estimate (22.387076, 4), vcov full 2 x 2 (20.949, -7.712; -7.712, 3.498) (hessian over both, although xhalf sits on its bound), se 4.577, 1.870.
- start: list, vector or partial are all accepted (a partial start takes the other values from the function's defaults); the default start is the function's default arguments (a function without defaults and no start: error "non-finite value supplied by optim" at the first evaluation).
  Errors (exact): "some named values are not arguments to the supplied log-likelihood" (unknown name in start or fixed).
- A vector argument b = c(0, 0) of the function: coefficient names "b.(Intercept)", "b.x" (names of the vector joined with a dot), sigma; the fit equals the ML regression (0.0926666, 0.9460606, sigma 0.7039195 (ML sigma 0.7039183)); vcov off-block 1e-9.
- Probabilities near the bounds: the binomial with bounds (1e-16, 1 - 1e-16) works with L-BFGS-B (0.40000028, counts 7, 7); without bounds BFGS gives 0.39999996 with the warnings "NaNs produced" (twice); a boundary maximum (0 of 10) with bounds (0.005, 0.995) gives p = 0.005 (the bound).
- A flat/singular hessian (a parameter that does not enter): error "Lapack routine dgesv: system is exactly singular: U[2,2] = 0" at the time of fitting (the vcov is computed with solve).

mle2 (profile and confint, the EC50 two-parameter likelihood, a Binomial and others):
- profile(fit)@profile is a list over the parameters; each element a data frame with z and the columns par.vals.<name> (for all parameters: the profiled one and the others optimised at that value; the columns are named par.vals.ymax, par.vals.xhalf; for one parameter just par.vals).
- **The grid**: the parameter steps are exactly del * se_i, with se_i the standard error from the summary (vcov diagonal) and del = zmax / 5 = 0.51516586 (zmax = sqrt(qchisq(1 - alpha, 1)) = 2.5758293 for alpha = 0.01); ratio step/se = 0.51516586070978 for all steps (checked for ymax: 12 equal steps of 2.17628802544704 = 0.5151658607 * 4.2244414691). The profile includes the centre row (z = 0, the estimate) and steps k = -1, -2, ... and +1, +2, ... in each direction until the first step with |z| >= zmax (that point is included): ymax gets 5 points below (z from -0.538 to -3.328) and 7 above (up to z = 2.895); xhalf 4 below (to -4.136) and 11 above (to 2.629: the last z < zmax = 2.5758 is 2.5084 at k = 10, then k = 11 gives 2.629 >= zmax) ... consistent with "until |z| >= zmax".
  del = 0.1: more points with step 0.1 * se; zmax = 1: stops after the first |z| >= 1 (ymax 5 below, 6 above); alpha = 0.05 gives zmax = 1.95996 and stops sooner. One-parameter models: the same with one column.
  maxsteps = 3: the grid is no longer the plain one: after two steps the steps shrink (0.4353 = del*se/5 and then smaller) and the profile ends at z = -1.7058 / 1.3456, short of zmax: the details of this adaptive part are not pinned (not important: only the default is used in practice); maxsteps = 100 is never reached in the examples.
- z is the signed root of the likelihood ratio: z = sign(theta - theta_hat) * sqrt(2 (min over the other parameters of -logL - min)); checked against my own optimisation of the other parameter (agreement to 7 digits: -3.3281431 ... 2.8952007).
- `which` as a number selects a parameter; `which = "xhalf"` (a name) fails: "subscript out of bounds" (at least in this form; use numbers).
- **confint interpolation (decisive probe, mle3 and mle4)**: for each parameter, `sp <- spline(x = par.vals, y = z)` (cubic spline with method "fmm" and the default n = 3 * length(x): 39 points for 13 grid points), then `approx(sp$y, sp$x, xout = c(-zc, zc))` (LINEAR inversion on the fine grid), where zc = qnorm(1 - (1 - level) / 2) (level 0.95: 1.959964). This reproduced confint exactly (to all digits) for ymax at levels 0.95 and 0.90 and the binomial (17.884514282669, 34.6193869649065; 18.8796540473647, 32.8843882902048; 0.0111830762568427, 0.371641030879682), while 5 other candidates (spline of par on z fmm or natural, linear interpolation of the profile, a spline of z on the parameter with other n or natural) did not: for example fmm n = 13 (the grid size) gave 17.9068, natural n = 39 gave 17.8819.
  A level beyond the profile's range (0.999: |z| = 3.29 > the largest |z| 2.9) gives NA at both ends with no warning; a profile that stops at a bound (one side only) gives NA at that side (xhalf with lower = 4: NA lower limit, upper 6.9109).
- Accuracy of the intervals against exact roots of the profile likelihood (solved by my own nested optimisation, uniroot to 1e-10): ymax (17.884514, 34.619387) against exact (17.881511, 34.618629): 3.0e-3 and 7.6e-4 absolute (1.7e-4, 2.2e-5 relative); xhalf (1.6615508, 6.4791809) against (1.6614239, 6.4784498): 1.3e-4 and 7.3e-4. Coarser del = 1.2 gives (17.891651, 34.623212), finer del = 0.05 (17.881529, 34.618643). The one-parameter Poisson: (9.6524033, 13.671613) against exact (9.6521655, 13.671481). The Binomial 1 of 10: R (0.011183, 0.371641) against exact (0.0059911, 0.3716358): the lower limit is 87% off (the profile near the bound has few points).
- Fixed parameters: only the free parameters are profiled and given by confint (a one-row result is returned as a named vector c("2.5 %", "97.5 %"), without a row name); the fixed one is absent.
- Bounds: with lower = c(0, 4) the profile of xhalf has only the upper side (z from 0), and the optimum on the bound; confint(ymax) (17.446, 26.508) and xhalf (NA, 6.9109); the profile steps are del * se with se from the full vcov.
- The result of confint for one parameter is a named numeric vector of length 2, for several a matrix with rows = parameters and columns "2.5 %", "97.5 %" (level-dependent names such as "5 %", "95 %"); `parm` accepts a name or a number (for confint, unlike `which` in profile: confint(fit, parm = "xhalf") works).
- Log-scale parametrisation: profile intervals (2.8838, 3.5444; 0.5077, 1.8686) for (lymax, lxhalf) against Wald (2.8875, 3.5502; 0.4536, 1.7804): exp(confint) is the interval for the original.

## 7. nlm's forward-to-central switch (optim131-nlm2.R trace of rosen)

The trace shows, at x = (0.99987, 0.99973) after 20 forward-difference iterations: the forward gradient (3 points), then a line search with a few tiny backtracking trial points (6 points moving towards the base, steps shrinking by factors about 2 to 5), and then at the SAME x the gradient is recomputed by central differences (4 points, +-1e-4), after which the step goes on and all later gradients are central (each iteration 4 points). So the switch is triggered by a failed line search with the forward gradient (the step shrinks to the minimum), and central differences are kept thereafter. In the quadratic the same sequence occurs at iteration 2 (x near 0). This is the textbook rule (Dennis & Schnabel: change to central differences when the forward-difference gradient cannot give a descent step).

## 8. SS models' initial rules (optim131-ss5.R)

- SSfol on exact data (true lKe -2.5, lKa 0.4, lCl -3; times 0.25...24): start (-2.5346429, 0.42265984, -3.0231888): not the truth: an approximate construction.
  Equivariances (exact): y x 2 changes only lCl by -log 2; Dose x 2 with the response doubled (the exact model) leaves all three unchanged; Time x 2 shifts lKe and lKa by -log 2 and not lCl... (time_x2 (-3.2278, -0.2705, -3.7163) for the exact doubled-time data has lCl also -log 2: consistent with lCl = log(Dose / (something with the area under the curve)) which scales with time). Swapping the roles (flip-flop: lKe 0.4, lKa -2.5) gives the same start (the two rates are ordered: lKe < lKa).
  lKe is identical when the first observation is dropped and changes when the last is dropped (-2.5779) or when the sampling is denser (lKa 0.445): lKe comes from the terminal phase (the late points) and lKa from the early points. A plain log-linear regression on the last n points does not give -2.5346 for any n (it gives -2.5000 for n = 2 to -2.5163 for n = 8 on exact data): the rule is not found (it likely uses a residual-peeling or a first nls step). Not reproduced.
- SSbiexp: exact (noise-free) data fail ("singular matrix 'a' in solve", "number of iterations exceeded maximum of 50", "step factor ... reduced below 'minFactor'") for the rates apart/close and doubled time; data with 0.1% noise work: (3.99453, -0.00124, 1.49905, -2.00040) (true 4, 0, 1.5, -2): the start is the converged fit to 1e-6 (peeling then plinear nls).
- The rules of the other eight initial routines (initial = converged LS fit to 1e-7) are not reproduced; getInitial can return the optimum.

## Time and what is left

About 2.5 hours. Left: mle's maxsteps-limited grid details, nlm's switch rule (now described: triggered by a failed line search),
nlminb's PORT-specific ties (not reproducible), constrOptim's trial-point counts, getInitial's rules for the nine other routines except for what the help page says, polyroot's order (only the property "smallest modulus first, roughly").

## 9. The edge cases of every public function (2026-12-01, session 52)

Probes on rStats.js, then the same problems in R (optim131-edge.R, edge2, edge3) to tell R's limits from rStats.js's:

- **nlm**: without typsize a minimum at 1e8 (or 1e+-100) stops at the start with code 1, in R and rStats.js alike (the
  gradient test is relative to max(|x|, typsize)); with typsize both solve 1e+-8 and 1e+-100 (rStats.js to 5e-14). An
  objective scaled by 1e+-300 fails in both (R: errors "non-finite value supplied by 'nlm'"); a shift of 1e8 with unit
  curvature: both stop at the start (code 3, the forward-difference step 1.5 against a curvature of 1).
- **nlminb**: `scale` had no effect in rStats.js (documented in D0921 as accepted without effect), while R's PORT works
  on scale * x: with scale = 1 / c R solves c = 1e+-8 and 1e+-100 exactly, rStats.js stopped at the start. **Fixed**:
  the minimisation over u = scale * x (bounds, gradient and hessian transformed), now exact to 1e-10 at every scale, with
  bounds too (R is 7e-9 off at 1e100). Without scale both stop at the start (R: "both X-convergence and relative
  convergence (5)").
- **constrOptim** on a box scaled by c: R and rStats.js give the same (Nelder-Mead: (0.499221, 2) for c = 1, the start
  (1, 1) unchanged for c = 1e8 and 1e100, also with parscale in R: the barrier's mu is absolute). Unchanged.
- **mle**: scaled data need parscale in R (without: "NaNs produced" from the finite differences of 1e-3); with parscale
  R and rStats.js solve 1e8 (R's standard errors 1 % off, rStats.js 4 %: numerical hessians), both fail at 1e-8.
- **getInitial / nls's self-starting models**: R's starting routines give the same fit for x and y scaled by 1e+-8,
  1e+-100, x by 2^900 and 1e300 (all ten models except SSweibull at the largest x), failing only for y near 1e-271
  ("number of iterations exceeded"). rStats.js failed for SSlogis as soon as x or y was scaled by 1e8 ("singular
  gradient"). Three causes found and fixed:
  1. **nls's generic starting values took x and y swapped** (`initialValue(name, rawY, x)` for `(name, x, y)`): unseen
     while x and y had about the same range (the test data: both 0 to 10). Present since nls's self-starting models
     (1.7.0); it also affected `nls()` without `start`.
  2. The log rates (lrc, lrc1, lrc2, lKe, lKa, lCl) and b3 started from constants tuned to x spanning 9.5 (11.75,
     23.75): they now move with the range of x (the same values at the reference ranges); the floors of the range,
     Drop and K are relative to the data.
  3. The Gauss-Newton normal equations squared the Jacobian's columns (under- and overflow at 1e+-100): the columns are
     now scaled by powers of two first (also in the covariance's column norms). And getInitial divides x and y by
     powers of two near their largest values and maps the fitted parameters back by each model's rule (location and
     scale with x, amplitudes with y, log rates by -log of the x scale, SSweibull's lrc by -pwr log, SSgompertz's b3 to
     the power 1 / scale, SSfol's lCl also by -log of the y scale): every model gives the same fit (to 1e-7) for x and y
     scaled by 1e+-8, 1e+-100, 2^+-900 and 1e300, beyond R (y 2^-900).
- **The self-starting models' gradients** at extreme inputs: SSlogis and SSfpl gave NaN where exp((xmid - x) / scal)
  overflowed (the limit is 0), SSmicmen Infinity and NaN at x = 1e308 (Vm x overflowed), SSweibull NaN at x = 1e300
  (0 * Infinity): fixed by the logistic weights computed without overflow, x / (K + x) first, and 0 where the Weibull
  exponential is 0. SSfol with lKe = lKa is 0 / 0 (NaN), as R's formula: kept.
- **polyroot**: coefficients scaled by 1e+-300 and 1e-320, roots of 1e+-150, leading and all zeros, NaN and Inf
  (R's error), degree 200 (0.24 s, roots of unity to 2e-16); degree 1000 takes 11 s (the companion matrix's QR is
  O(n^3); R's Jenkins-Traub is O(n^2)): recorded, not changed.
- Wrong input: nlm (NaN start, empty p), nlminb (empty start, non-finite start, NaN away from the start avoided),
  constrOptim (start on the boundary), polyroot, getInitial (too few observations, no self-starting model): errors as
  documented.

The checks are test/optim131edge.test.ts (23 tests).
- **nlminb's precision on a flat optimum** (found writing the guide's chapter 9: a gamma distribution fitted to R's
  `precip`): rStats.js stopped 7e-6 (relative) from the exact optimum (from log(a) - digamma(a) = log(mean) -
  mean(log x)), R's PORT 6e-8, both with the objective within rel.tol: L-BFGS-B stopped when its relative reduction
  fell below rel.tol. Its factr is now rel.tol * 1e-4 / eps: 6e-10 from the optimum (20 iterations, 28 + 104
  evaluations), the tests of 1.31.0 unchanged. (nlm there: rStats.js 1.4e-7 from the optimum, R 1.6e-5, both within
  gradtol.)
