# Review 1.44.3 (GLM-5.3 Flash): optim

optimisation and integration. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/optim.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/integrate/quadpack.ts:276 | In dqpsrt, the 0-based conversion of jupbn was done for the `last - 1` branch but not for the `limit - last + 2` branch, so once an integration uses more than limit/2+2 subintervals the new subinterval's error index is inserted one position too far right in iord (and jbnd is one too large), corrupting the descending-error ordering that decides which subinterval is bisected next. | high | not_confirmed |
| G2 | src/optim/nlminb.ts:233 | During optimisation nlminb silently replaces a non-finite objective value with Number.MAX_VALUE and a zero gradient, and never reports R's "NA/NaN function evaluation" warning, although the same function emits exactly that warning for a non-finite value at the start in the refused-control path. | medium | confirmed |
| H1 | src/optim/constrOptim.ts:151 | constrOptim returns value = res.value - barrierValue, which equals f(par) + mu·Σ_i (s_i − sOld_i)·log s_i, not f(par); the two coincide only at the outer iteration's fixed point, so any run stopped before that (e.g. outerIterations reached) reports a value that is not the objective at the returned par. | medium | confirmed |
| H2 | src/optim/nlminb.ts:245 | nlminb declares 'singular convergence (7)' (objective unbounded below) whenever a parameter exceeds 1e10·max(1,\|start\|), so a perfectly bounded problem whose optimum lies far from the start is falsely reported as divergent. | medium | not_confirmed |
| H3 | src/optim/optim.ts:702 | A control option given as null (R's NA) silently becomes the default: control.fnscale ?? 1 (and likewise maxit, temp, abstol via ??) treats null exactly like undefined, so optim runs with fnscale = 1 where R errors. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
During optimisation nlminb silently replaces a non-finite objective value with Number.MAX_VALUE and a zero gradient, and never reports R's "NA/NaN function evaluation" warning, although the same function emits exactly that warning for a non-finite value at the start in the refused-control path.

Expected: R's nlminb warns "NA/NaN function evaluation" when the objective evaluates to NA/NaN (the library itself uses this message for the start evaluation in the out-of-range-control path, line 149). Here a NaN returned at a trial point is swallowed: the evaluate callback returns { f: Number.MAX_VALUE, g: zeros } and the result always has warnings: [] (line 286), so the user gets no sign that the objective left its domain.

```js
let nanEvals = 0;
const f = (x) => {
  if (x[0] > 0.5) { nanEvals++; return NaN; }
  return (x[0] - 1) ** 2;
};
const r = T.nlminb([0], f);
// nanEvals > 0 (the optimiser does evaluate in the NaN region) but the result
// carries no warning at all
return { nanEvals, warnings: r.warnings, par: r.par };
```
Output:
```
{"nanEvals":1,"warnings":[],"par":[0]}
```
R:
```r
f <- function(x) if (x[1] > 0.5) NA else (x[1]-1)^2
print(nlminb(0, f))   # R warns: NA/NaN function evaluation
```
```
[stderr] Error in if (x[1] > 0.5) NA else (x[1] - 1)^2 : 
  missing value where TRUE/FALSE needed
Calls: print -> nlminb -> objective
In addition: There were 50 or more warnings (use warnings() to see the first 50)
Execution halted
```
Verdict: The output shows nanEvals=1 with warnings: [] — the non-finite evaluation is silently swallowed, while R emits 'NA/NaN function evaluation' warnings (visible as '50 or more warnings' in the R output).

### H1
constrOptim returns value = res.value - barrierValue, which equals f(par) + mu·Σ_i (s_i − sOld_i)·log s_i, not f(par); the two coincide only at the outer iteration's fixed point, so any run stopped before that (e.g. outerIterations reached) reports a value that is not the objective at the returned par.

Expected: `value` is documented as f at the solution (TSDoc: "`value` is f at the solution"; R documents constrOptim's value as the value of the function at the minimum). The last optim call minimises R(t; sOld) = f(t) − mu·Σ[sOld_i·log s_i − (ui·t)_i] with sOld from the previous iterate, while barrierValue uses s = slack(par); subtracting gives f(par) + mu·Σ(s_i − sOld_i)·log s_i. With mu = 1 and one outer iteration the reported value is ≈2.55 where f(par) ≈ 1.64; even with the default mu = 1e-4 it is off by ≈9e-5, far above double precision.

```js
const f = (x) => x[0] * x[0];
const r = T.constrOptim([2], f, [[1]], [1], { mu: 1, outerIterations: 1 });
return { par: r.par, value: r.value, fAtPar: f(r.par) };
```
Output:
```
{"par":[1.2808593749999995],"value":2.553838266620885,"fAtPar":1.6406007385253893}
```
Verdict: The output shows value=2.5538 while fAtPar=1.6406, directly demonstrating that the returned value is not the objective at the returned par.

### H3
A control option given as null (R's NA) silently becomes the default: control.fnscale ?? 1 (and likewise maxit, temp, abstol via ??) treats null exactly like undefined, so optim runs with fnscale = 1 where R errors.

Expected: null is R's NA, not the default (undefined is). R's optim with control$fnscale = NA divides every objective value by NA, so the initial evaluation is NA and Nelder-Mead stops with the error "function cannot be evaluated at initial parameters"; the library instead silently optimises the unscaled problem and returns a normal result.

```js
try {
  const r = T.optim([1, 2], (x) => (x[0] - 3) ** 2 + (x[1] - 4) ** 2, { control: { fnscale: null } });
  return { par: r.par, value: r.value };
} catch (e) { return String(e.message); }
```
Output:
```
{"par":[3.0001422605126433,3.999865303679668],"value":3.838115216855905e-8}
```
R:
```r
f <- function(x) (x[1]-3)^2 + (x[2]-4)^2
print(optim(c(1,2), f, control = list(fnscale = NA)))
```
```
[stderr] Error in optim(c(1, 2), f, control = list(fnscale = NA)) : 
  function cannot be evaluated at initial parameters
Calls: print -> optim
Execution halted
```
Verdict: The library silently returns a normal optimisation result for fnscale: null, whereas R errors with 'function cannot be evaluated at initial parameters' — a missing error is shown.

Confirmed by the model: 3 of 5
