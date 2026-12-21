# Review 1.44.3 (GLM-5.3 Flash): numerics

numerical routines. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/numerics.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/numerics/integrate.ts:308 | uniroot treats an option given as null (the library's NA) as absent: fLower/fUpper null silently fall back to evaluating f at the endpoint instead of being treated as NA. | medium | confirmed |
| G2 | src/numerics/interp.ts:278 | approx treats yleft/yright given as null (NA) as not given, silently substituting the rule-2 end value instead of returning NA outside the data. | medium | confirmed |
| G3 | src/numerics/interp.ts:739 | splinefun treats a method option of null (NA) as the default "fmm" instead of reporting R's invalid-method error. | medium | not_confirmed |
| G4 | src/numerics/deriv.ts:102 | grad/jacobian/hessian treat a method option of null (NA) as the default "Richardson" instead of the error R's numDeriv gives for a non-matching method. | medium | confirmed |
| G5 | src/numerics/ode.ts:53 | ode treats a method option of null (NA) as the default "rk4" instead of the error deSolve gives for a method that matches none of its choices. | low | confirmed |
| H1 | src/numerics/interp.ts:529 | spline and splinefun only accept the exact method strings "fmm"/"natural"/"periodic"/"hyman" (plus "monoH.FC" for splinefun), so abbreviated method names that R accepts are rejected with an error. | medium | confirmed |
| H2 | src/numerics/interp.ts:916 | splinefunH silently sorts unsorted x knots instead of raising the error R gives for x that is not strictly increasing. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
uniroot treats an option given as null (the library's NA) as absent: fLower/fUpper null silently fall back to evaluating f at the endpoint instead of being treated as NA.

Expected: Per the library's own convention null in data/options is R's NA. R's uniroot accepts f.lower/f.upper as pre-computed endpoint values and reports an error when such a value is NA ('f.lower = f(lower) is NA' / 'f.upper = f(upper) is NA'); it never silently recomputes f(lower) in that case. Here `options.fLower ?? f(lower)` makes null indistinguishable from undefined, so a call that R rejects returns a root.

```js
try {
  const r = T.uniroot((x) => x - 0.5, 0, 1, { fLower: null });
  return { noError: true, root: r.root };
} catch (e) {
  return String(e.message);
}
```
Output:
```
{"noError":true,"root":0.5}
```
R:
```r
uniroot(function(x) x - 0.5, c(0, 1), f.lower = NA)
# Error in uniroot(...) : f.lower = f(lower) is NA
```
```
[stderr] Error in uniroot(function(x) x - 0.5, c(0, 1), f.lower = NA) : 
  f.lower = f(lower) is NA
Execution halted
```
Verdict: Output shows {noError:true, root:0.5} while R errors with 'f.lower = f(lower) is NA'; the null fLower was silently ignored.

### G2
approx treats yleft/yright given as null (NA) as not given, silently substituting the rule-2 end value instead of returning NA outside the data.

Expected: null is the library's NA. In R, an explicitly supplied yleft/yright is used as-is even when it is NA: with rule = 2 the value left/right of the data is that supplied value, so yleft = NA makes the extrapolated side NA. The generated na-normalization covers only 'xout' and 'rule', so `options.yleft ?? ...` maps null to the default (y[1] or y[n]) and a number is returned where R gives NA.

```js
const r = T.approx([1, 2, 3], [10, 20, 30], { rule: 2, yleft: null, xout: [0, 1.5, 4] });
return r.y;
```
Output:
```
[10,15,30]
```
R:
```r
approx(c(1,2,3), c(10,20,30), xout = c(0, 1.5, 4), rule = 2, yleft = NA)$y
# [1] NA 15 30
```
```
[1] NA 15 30
```
Verdict: Library returned [10,15,30] where R gives [NA,15,30]; the null yleft was replaced by the default y[1]=10 instead of staying NA.

### G4
grad/jacobian/hessian treat a method option of null (NA) as the default "Richardson" instead of the error R's numDeriv gives for a non-matching method.

Expected: null is the library's NA. numDeriv::grad/jacobian match their method argument against the allowed names ("Richardson", "simple", ...); an NA matches nothing and R stops with an error before f is evaluated. `options.method ?? "Richardson"` maps null to the default, so the library silently computes a derivative where R gives an error.

```js
try {
  return T.grad((x) => x[0] * x[0], [2], { method: null });
} catch (e) {
  return String(e.message);
}
```
Output:
```
[3.9999999999740266]
```
R:
```r
library(numDeriv)
grad(function(x) x^2, 2, method = NA)
# Error in match.arg(method) : 'arg' should be one of ...
```
```
[stderr] Error in if (method == "simple") { : 
  missing value where TRUE/FALSE needed
Calls: grad -> grad.default
Execution halted
```
Verdict: Output is [3.9999999999740266], i.e. the derivative was computed with no error, while R's numDeriv::grad stops on method = NA.

### G5
ode treats a method option of null (NA) as the default "rk4" instead of the error deSolve gives for a method that matches none of its choices.

Expected: null is the library's NA. deSolve::ode selects its integrator by matching the method string against its list of methods; an NA matches nothing and R stops with an error before integrating. `options.method ?? "rk4"` maps null to the default, so the library silently solves the system where R gives an error.

```js
try {
  return T.ode([1], [0, 1], (t, y, p) => [-y[0]], [1], { method: null });
} catch (e) {
  return String(e.message);
}
```
Output:
```
[[0,1],[1,0.375]]
```
R:
```r
library(deSolve)
ode(1, c(0, 1), function(t, y, p) -y, parms = 1, method = NA)
# Error : 'arg' should be one of ...
```
```
[stderr] Error in match.arg(method) : 'arg' must be NULL or a character vector
Calls: ode -> match.arg
Execution halted
```
Verdict: Output shows a solved trajectory [[0,1],[1,0.375]] with no error, while deSolve::ode stops on method = NA.

### H1
spline and splinefun only accept the exact method strings "fmm"/"natural"/"periodic"/"hyman" (plus "monoH.FC" for splinefun), so abbreviated method names that R accepts are rejected with an error.

Expected: R's spline() and splinefun() match `method` by partial matching against c("fmm", "periodic", "natural", "monoH.FC", "hyman") and their documentation states the method "can be abbreviated", so a unique prefix such as "nat", "per" or "mono" selects the method and the call succeeds; the library throws RangeError("invalid spline method ...") instead. (approx and uniroot in the same library do implement prefix matching, so this is an inconsistency, not a design rule.)

```js
const out = {};
for (const m of ["nat", "per", "mono"]) {
  try { T.spline([1, 2, 3, 4], [1, 4, 9, 16], { method: m }); out["spline " + m] = "ok"; }
  catch (e) { out["spline " + m] = "error: " + e.message; }
}
try { T.splinefun([1, 2, 3, 4], [1, 4, 9, 16], { method: "nat" }); out["splinefun nat"] = "ok"; }
catch (e) { out["splinefun nat"] = "error: " + e.message; }
return out;
```
Output:
```
{"spline nat":"error: invalid spline method 'nat'","spline per":"error: invalid spline method 'per'","spline mono":"error: invalid spline method 'mono'","splinefun nat":"error: invalid spline method 'nat'"}
```
R:
```r
x <- c(1,2,3,4); y <- c(1,4,9,16)
print(spline(x, y, method = "nat")$y[1:3])
print(spline(x, y, method = "per")$y[1:3])
print(splinefun(x, y, method = "nat")(2.5))
```
```
[1] 1.000000 1.717205 2.483095
[1] 1.000000 0.393689 1.058603
[1] 6.2

[stderr] Warning message:
In spline(x, y, method = "per") :
  spline: first and last y values differ - using y[1] for both
```
Verdict: All abbreviated methods ('nat','per','mono') throw 'invalid spline method' in the library, while R accepts them and returns values (e.g. splinefun nat gives 6.2).

Confirmed by the model: 5 of 7
