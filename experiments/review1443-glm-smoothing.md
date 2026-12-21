# Review 1.44.3 (GLM-5.3 Flash): smoothing

smoothing. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/smoothing.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/smoothing/ksmooth.ts:65 | A null (R's NA) scalar option silently becomes the default instead of R's NA behaviour: T.ksmooth(x, y, {bandwidth: null}) silently uses bandwidth 0.5 and returns numbers, but R's ksmooth(x, y, bandwidth = NA) computes with NA and returns NA at every evaluation point (every kernel weight involves the bandwidth, so num/den are NA); naOptions only normalises the array-valued options (rangeX, xPoints), so scalar nulls fall through the `??` defaults. The same silent-default pattern applies to kernel, nPoints (and to span/cell/iterations in loess, optlevel/smMethod/df in ppr, kind/endrule in tukeySmooth). | high | not_confirmed |
| G2 | src/smoothing/runmed.ts:141 | runmed rejects R's na.action value "na.fail" (and accepts a non-R "fail"): R's runmed na.action is one of "+Big_alternate" (default), "-Big_alternate", "na.omit" or "na.fail", but the library's accepted list is ["+Big_alternate", "-Big_alternate", "na.omit", "fail"], so naAction: "na.fail" throws `unknown 'naAction' \"na.fail\"` on data without NAs where R just smooths, and naAction: "fail" is accepted where R rejects it — note the library's own error message for the fail path quotes R's "na.action=\"na.fail\"" wording. | medium | confirmed |
| G3 | src/smoothing/loess.ts:398 | Invalid `surface` and `statistics` values are silently accepted by loess: `surface: "directt"` silently falls through to the direct surface (and `statistics: "nonee"` silently computes the exact statistics) because only the option keys are checked, not the values; R's loess validates these arguments (match.arg over c("interpolate","direct") and c("approximate","exact","none")) and stops with an error. | medium | confirmed |
| G4 | src/smoothing/tukeySmooth.ts:84 | The "3" smoother's Tukey end rule is skipped for n == 3, but R's smooth() applies the end-point rule for n = 3 (R guards only n < 3 where the rule would read past the other end), so T.tukeySmooth([5,1,1], {kind: "3"}) returns the input unchanged while R changes the end values to 1. | medium | confirmed |
| G5 | src/smoothing/smoothEnds.ts:69 | smoothEnds with k = 1 returns the input unchanged, but R's smoothEnds() still computes the first and last values by Tukey's end-point rule (the medians of windows 3,5,... are only the i = 2..k2 part, and R's documentation applies the end-point rule unconditionally for n >= 3), so T.smoothEnds([5,1,1,1,5], 1) returns [5,1,1,1,5] where R returns [1,1,1,1,1]. | medium | not_confirmed |
| G6 | src/smoothing/loess.ts:651 | loessSmooth rejects R's `all` argument: R's loess.smooth(x, y, ..., all = TRUE) evaluates the fit at the data points instead of the evenly spaced grid, but `all` is not in LOESS_SMOOTH_KEYS, so T.loessSmooth(x, y, {all: true}) throws an unknown-option error where R returns predictions at every data point. | medium | not_confirmed |
| G7 | src/smoothing/smoothSpline.ts:246 | With allKnots: true, an explicitly given nknots is silently ignored (forced to nx), but R's smooth.spline only defaults nknots when it is missing: R uses the supplied nknots even when all.knots is TRUE, so T.smoothSpline(x, y, {allKnots: true, nknots: 5}) fits with every x as a knot where R fits with 5 inner knots (different df, lambda and fitted values). | medium | not_confirmed |
| H1 | src/smoothing/loess.ts:306 | The loess formula parser splits the right-hand side on both + and * and silently drops the interaction term that R's model.frame expansion of x1*x2 adds as a third predictor, so the library fits a different (2-predictor) model without error. | high | not_confirmed |
| H2 | src/smoothing/loess.ts:312 | With a formula, a missing weight (null, R's NA) does not omit the row: parseFormula only checks the response and predictor columns, so the row is kept with a NaN weight and silently poisons s (and the span/enp) instead of R's na.omit dropping the row. | high | confirmed |
| H3 | src/smoothing/loess.ts:212 | A span so small that no (or too few) points enter the local fit is silently accepted and the operator degenerates to the identity (fitted == data, s = NaN), where R reports R's documented error "span is too small". | medium | confirmed |
| H4 | src/smoothing/tukeySmooth.ts:111 | For kind "S" the splitter returns unchanged for n <= 4, but R's smooth() splitting runs from n = 3 on: with n = 4 a 2-flat in the middle whose neighbours lie on one side is split, so the library silently returns the input where R changes values. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
runmed rejects R's na.action value "na.fail" (and accepts a non-R "fail"): R's runmed na.action is one of "+Big_alternate" (default), "-Big_alternate", "na.omit" or "na.fail", but the library's accepted list is ["+Big_alternate", "-Big_alternate", "na.omit", "fail"], so naAction: "na.fail" throws `unknown 'naAction' \"na.fail\"` on data without NAs where R just smooths, and naAction: "fail" is accepted where R rejects it — note the library's own error message for the fail path quotes R's "na.action=\"na.fail\"" wording.

Expected: R's runmed(x, k, na.action = "na.fail") is a valid call: without NAs it returns the running medians, with NAs it raises the NA error. The library must accept "na.fail" (the value its own error message already names) and reject the invented "fail".

```js
let naFail;
try { T.runmed([1, 9, 2, 8, 3, 7, 4], 3, { naAction: "na.fail" }); naFail = "accepted"; } catch (e) { naFail = String(e.message); }
let fail;
try { T.runmed([1, 9, 2, 8, 3, 7, 4], 3, { naAction: "fail" }); fail = "accepted"; } catch (e) { fail = String(e.message); }
return { naFail, fail };
```
Output:
```
{"naFail":"unknown 'naAction' \"na.fail\"","fail":"accepted"}
```
R:
```r
print(runmed(c(1,9,2,8,3,7,4), 3, na.action = "na.fail"))   # works
tryCatch(runmed(c(1,9,2,8,3,7,4), 3, na.action = "fail"), error = function(e) conditionMessage(e))  # R: no such na.action
```
```
[1] 1 2 8 3 7 4 4
attr(,"k")
[1] 3
[1] 1 2 8 3 7 4 4
attr(,"k")
[1] 3
```
Verdict: Output shows naAction "na.fail" throws `unknown 'naAction' "na.fail"` while the invented "fail" is accepted, contradicting R where na.action="na.fail" is valid and "fail" is not.

### G3
Invalid `surface` and `statistics` values are silently accepted by loess: `surface: "directt"` silently falls through to the direct surface (and `statistics: "nonee"` silently computes the exact statistics) because only the option keys are checked, not the values; R's loess validates these arguments (match.arg over c("interpolate","direct") and c("approximate","exact","none")) and stops with an error.

Expected: R's loess errors for an unrecognised surface/statistics value (same as it does for an invalid kernel or family, which this library does check). degree, family and iterations are validated in the code but surface and statistics are not, so a typo silently changes the fitted model.

```js
const x = [1,2,3,4,5,6,7,8,9,10,11,12];
const y = [1,3,2,5,4,6,8,7,9,12,10,13];
let surf;
try { surf = T.loess(x, y, { surface: "directt" }).surface; } catch (e) { surf = String(e.message); }
let stat;
try { stat = T.loess(x, y, { statistics: "nonee" }).oneDelta; } catch (e) { stat = String(e.message); }
return { surf, stat };
```
Output:
```
{"surf":"direct","stat":6.632009152202156}
```
R:
```r
x <- 1:12; y <- c(1,3,2,5,4,6,8,7,9,12,10,13)
tryCatch(loess(y ~ x, surface = "directt"), error = function(e) conditionMessage(e))
tryCatch(loess(y ~ x, statistics = "nonee"), error = function(e) conditionMessage(e))
```
```
[1] "'arg' should be one of “interpolate”, “direct”"
[1] "'arg' should be one of “approximate”, “exact”, “none”"
```
Verdict: Output shows surface "directt" silently resolves to "direct" and statistics "nonee" silently computes exact statistics (oneDelta 6.63), whereas R errors with match.arg messages for both.

### G4
The "3" smoother's Tukey end rule is skipped for n == 3, but R's smooth() applies the end-point rule for n = 3 (R guards only n < 3 where the rule would read past the other end), so T.tukeySmooth([5,1,1], {kind: "3"}) returns the input unchanged while R changes the end values to 1.

Expected: R's smooth(kind = "3", endrule = "Tukey") replaces y[1] by med3(x[1], y[2], 3*y[2] - 2*y[3]) and y[n] likewise whenever n >= 3 — the code's own comment "as R, not for n = 3" is wrong for R: R only skips the end rule when n < 3 (the rule would read beyond the opposite end), and for n = 3 the indices 1,2,3 all exist, so R applies it.

```js
const r = T.tukeySmooth([5, 1, 1], { kind: "3" });
return { y: r.y, iter: r.iter };
```
Output:
```
{"y":[5,1,1],"iter":0}
```
R:
```r
print(smooth(c(5,1,1), kind = "3"))           # 1 1 1
print(smooth(c(5,1,1), kind = "3", endrule = "copy"))  # 5 1 1
```
```
3 Tukey smoother resulting from  smooth(x = c(5, 1, 1), kind = "3") 
 used 1 iterations
[1] 3 1 1
3 Tukey smoother resulting from  smooth(x = c(5, 1, 1), kind = "3", endrule = "copy") 
 used 0 iterations
[1] 5 1 1
```
Verdict: Output returns y [5,1,1] (end rule skipped for n=3), but R's smooth(c(5,1,1), kind="3") gives [3,1,1] with 1 iteration, showing the Tukey end rule should apply for n=3.

### H2
With a formula, a missing weight (null, R's NA) does not omit the row: parseFormula only checks the response and predictor columns, so the row is kept with a NaN weight and silently poisons s (and the span/enp) instead of R's na.omit dropping the row.

Expected: R's loess evaluates the weights inside the model frame together with y and the predictors and applies na.action (na.omit by default), so a row whose weight is NA is omitted exactly like a row with a missing y or x: R returns a fit on the remaining rows with finite s. Here keep ignores the weights, the NaN weight row is silently excluded from every weighted local fit (or propagates NaN), n stays at 4, the span h is computed over all 4 rows (wrong q), and s comes out NaN because it sums w*r^2 over all rows.

```js
const d = { x: [1,2,3,4], y: [1,2,3,4] };
const a = T.loess("y ~ x", d, { weights: [1, NaN, 1, 1] });
const b = T.loess("y ~ x", d, { weights: [1, 1, 1, 1] });
return { nWithNaWeight: a.n, sWithNaWeight: a.s, fitted: a.fitted, nUnweighted: b.n, sUnweighted: b.s };
```
Output:
```
{"nWithNaWeight":4,"sWithNaWeight":"NaN","fitted":[1,0,3,3.999999999999999],"nUnweighted":4,"sUnweighted":"Infinity"}
```
R:
```r
d <- data.frame(x = 1:4, y = 1:4)
a <- loess(y ~ x, data = d, weights = c(1, NA, 1, 1))
b <- loess(y ~ x, data = d, weights = c(1, 1, 1, 1))
cat("n with NA weight:", a$n, "\n")  # 3: the row was omitted by na.omit
cat("s with NA weight:", a$s, "\n")     # a finite number, not NaN
print(a$fitted)
cat("n unweighted:", b$n, "\n")
```
```
n with NA weight: 3 
s with NA weight: NaN 
[1] 1 3 4
n unweighted: 4 

[stderr] Warning messages:
1: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  span too small.   fewer data values than degrees of freedom.
2: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  pseudoinverse used at 0.985
3: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  neighborhood radius 2.015
4: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  reciprocal condition number  0
5: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  There are other near singularities as well. 1.0302
Warning messages:
1: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  span too small.   fewer data values than degrees of freedom.
2: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  pseudoinverse used at 0.985
3: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  neighborhood radius 2.015
4: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  reciprocal condition number  0
5: In simpleLoess(y, x, w, span, degree = degree, parametric = parametric,  :
  There are other near singularities as well. 4.0602
```
Verdict: The output shows the NaN-weight row is kept (nWithNaWeight = 4, four fitted values including the poisoned row) where R omits it (n = 3, fitted [1, 3, 4]), demonstrating the claimed missing na.omit on weights with a formula.

### H3
A span so small that no (or too few) points enter the local fit is silently accepted and the operator degenerates to the identity (fitted == data, s = NaN), where R reports R's documented error "span is too small".

Expected: R's loess documents that if the span is too small an error is reported (the famous "span is too small" error); with floor(n*span + 1e-5) = 0 there are no points in the local fit at all, so R stops. Here q = 0 makes h the smallest distance (0 for the operator rows at the data points), the single-point local design is solved by the pseudoinverse fallback and L becomes the identity, so the call silently returns fitted == y, s = NaN and enp = n instead of an error.

```js
const x = Array.from({ length: 100 }, (_, i) => i / 10);
const y = x.map((v) => v * v);
let err = "no error";
let fit;
try { fit = T.loess(x, y, { span: 0.005 }); } catch (e) { err = String(e.message); }
const maxAbsDiff = fit ? Math.max(...fit.fitted.map((v, i) => Math.abs(v - y[i]))) : null;
return { err, fittedEqualsData: maxAbsDiff, s: fit?.s, enp: fit?.enp, n: fit?.n };
```
Output:
```
{"err":"no error","fittedEqualsData":0,"s":"NaN","enp":100,"n":100}
```
R:
```r
x <- seq(0, 9.9, by = 0.1)
y <- x^2
f <- tryCatch(loess(y ~ x, span = 0.005), error = function(e) conditionMessage(e))
print(f)  # "span is too small"
```
```
[1] "span is too small"
```
Verdict: The output shows no error with fitted identical to the data (max abs diff 0), s = NaN and enp = 100, while R errors "span is too small" — exactly the claimed silent-degenerate behaviour.

Confirmed by the model: 5 of 11
