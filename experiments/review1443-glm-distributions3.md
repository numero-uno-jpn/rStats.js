# Review 1.44.3 (GLM-5.3 Flash): distributions3

probability distributions, 3 of 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/distributions3.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/wilcox.ts:396 | Null boolean options (R's NA) are silently taken as false in dwilcox/pwilcox/qwilcox: dwilcox uses `options.log ?? false` (null becomes the default false) and pwilcox/qwilcox destructure `lowerTail`/`logP` without any NA handling, so a null `lowerTail` is falsy and silently produces the OPPOSITE tail. | high | confirmed |
| G2 | src/distributions/uniform.ts:99 | null in the boolean options `log`, `lowerTail`, `logP` is not mapped to R's NA (naOptions is called with an empty NA list and the destructured defaults leave null in place as a falsy value), so dunif silently returns the plain density and punif/qunif silently return the opposite tail. | high | confirmed |
| G3 | src/distributions/weibull.ts:186 | Same as uniform.ts: null in `log`, `lowerTail`, `logP` is not treated as R's NA (naOptions only lists "scale"), so dweibull silently returns the plain density and pweibull/qweibull silently return the opposite tail. | high | confirmed |
| H1 | src/distributions/weibull.ts:97 | dweibull returns 0 (log: -Inf) whenever (x/scale)^shape overflows to +Infinity, even when (shape-1)*log(x/scale) also overflows to +Infinity, where R's defining formula gives NaN (Inf - Inf). | medium | confirmed |
| H2 | src/distributions/weibull.ts:85 | dweibull with scale = Infinity returns 0 for any x > 0 without regard to shape, so shape = Infinity gives 0 where R's formula gives NaN (shape/scale = Inf/Inf). | low | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
Null boolean options (R's NA) are silently taken as false in dwilcox/pwilcox/qwilcox: dwilcox uses `options.log ?? false` (null becomes the default false) and pwilcox/qwilcox destructure `lowerTail`/`logP` without any NA handling, so a null `lowerTail` is falsy and silently produces the OPPOSITE tail.

Expected: An option given as null is R's NA and must not silently become the default or its opposite: the result should be NA (NaN). In particular pwilcox(5, 4, 6, {lowerTail: null}) must not return P[W>5] = 0.9142857... (R gives NA, or at worst the lower-tail value 0.08571428... since a NA logical is never the upper tail), and dwilcox(5, 4, 6, {log: null}) must not return the plain density 0.02857142857142857 (R gives NA, or at worst the log density -3.557). Note wilcox.ts calls no naOptions at all, unlike uniform.ts/weibull.ts which at least NA-ify their numeric options.

```js
const out = {};
try { out.p = T.pwilcox(5, 4, 6, { lowerTail: null }); } catch (e) { out.p = 'error: ' + e.message; }
try { out.d = T.dwilcox(5, 4, 6, { log: null }); } catch (e) { out.d = 'error: ' + e.message; }
try { out.q = T.qwilcox(0.9, 4, 6, { lowerTail: null }); } catch (e) { out.q = 'error: ' + e.message; }
return out;
```
Output:
```
{"p":0.9142857142857143,"d":0.02857142857142857,"q":6}
```
R:
```r
pwilcox(5, 4, 6, lower.tail = NA)
dwilcox(5, 4, 6, log = NA)
qwilcox(0.9, 4, 6, lower.tail = NA)
```
```
[1] 0.08571429
[1] -3.555348
[1] 18
```
Verdict: Output shows pwilcox(5,4,6,{lowerTail:null})=0.9142857 (opposite tail; R gives 0.08571429), dwilcox log:null gives plain density 0.0285714 (R gives -3.555348), and qwilcox lowerTail:null gives 6 (R gives 18) — null silently acts as false instead of NA.

### G2
null in the boolean options `log`, `lowerTail`, `logP` is not mapped to R's NA (naOptions is called with an empty NA list and the destructured defaults leave null in place as a falsy value), so dunif silently returns the plain density and punif/qunif silently return the opposite tail.

Expected: A null option is R's NA and must not silently act as false: dunif(0.5, {min:0, max:2, log:null}) should give NA (NaN), not the plain density 0.5 (R gives NA, or at worst the log density -0.6931, since a NA logical is never FALSE); punif(0.3, {lowerTail:null}) should give NA (NaN), not the upper-tail 0.7 (R gives NA, or at worst the lower tail 0.3).

```js
const out = {};
try { out.d = T.dunif(0.5, { min: 0, max: 2, log: null }); } catch (e) { out.d = 'error: ' + e.message; }
try { out.p = T.punif(0.3, { lowerTail: null }); } catch (e) { out.p = 'error: ' + e.message; }
try { out.q = T.qunif(0.75, { lowerTail: null }); } catch (e) { out.q = 'error: ' + e.message; }
return out;
```
Output:
```
{"d":0.5,"p":0.7,"q":0.25}
```
R:
```r
dunif(0.5, 0, 2, log = NA)
punif(0.3, lower.tail = NA)
qunif(0.75, lower.tail = NA)
```
```
[1] -0.6931472
[1] 0.3
[1] 0.75
```
Verdict: Output shows dunif log:null returns 0.5 (R: -0.6931472), punif lowerTail:null returns 0.7 (R: 0.3), qunif lowerTail:null returns 0.25 (R: 0.75) — null booleans silently take the wrong/default behaviour instead of NA.

### G3
Same as uniform.ts: null in `log`, `lowerTail`, `logP` is not treated as R's NA (naOptions only lists "scale"), so dweibull silently returns the plain density and pweibull/qweibull silently return the opposite tail.

Expected: A null option is R's NA: dweibull(1, 2, {log:null}) should give NA (NaN), not the plain density 0.7357588823428847 (R gives NA, or at worst the log density -0.3066); pweibull(1, 2, {lowerTail:null}) should give NA (NaN), not the upper-tail 0.36787944117144233 (R gives NA, or at worst the lower tail 0.6321205588285577).

```js
const out = {};
try { out.d = T.dweibull(1, 2, { log: null }); } catch (e) { out.d = 'error: ' + e.message; }
try { out.p = T.pweibull(1, 2, { lowerTail: null }); } catch (e) { out.p = 'error: ' + e.message; }
try { out.q = T.qweibull(0.9, 1.5, { scale: 3, lowerTail: null }); } catch (e) { out.q = 'error: ' + e.message; }
return out;
```
Output:
```
{"d":0.7357588823428847,"p":0.36787944117144233,"q":0.6692265769107513}
```
R:
```r
dweibull(1, 2, log = NA)
pweibull(1, 2, lower.tail = NA)
qweibull(0.9, 1.5, scale = 3, lower.tail = NA)
```
```
[1] -0.3068528
[1] 0.6321206
[1] 5.231165
```
Verdict: Output shows dweibull log:null returns 0.7357588823428847 (R: -0.3068528), pweibull lowerTail:null returns 0.36787944117144233 (R: 0.6321206), qweibull lowerTail:null returns 0.6692265769107513 (R: 5.231165) — null options silently act as false rather than NA.

### H1
dweibull returns 0 (log: -Inf) whenever (x/scale)^shape overflows to +Infinity, even when (shape-1)*log(x/scale) also overflows to +Infinity, where R's defining formula gives NaN (Inf - Inf).

Expected: R evaluates the exponent (shape-1)*log(x/scale) - (x/scale)^shape. When both terms overflow to +Inf (e.g. shape = 1e308, x/scale = 10, so (shape-1)*log u = 2.3e308 = Inf and u^shape = Inf), the exponent is Inf - Inf = NaN and R returns NaN. The code's own comment at lines 100-102 shows R propagates the exponent difference ((shape-1)*log u = -Inf gives -Inf there), so the +Inf/+Inf case must give NaN too; but the early return at line 97 (t[0] === Infinity -> d0) fires before e = m - t is ever formed, silently replacing R's NaN with 0. Without that early return the DD subtraction would produce NaN, matching R; the return is only needed for the case where m stays finite, which lines 106/109 already handle correctly.

```js
const a = T.dweibull(10, 1e308);
const b = T.dweibull(10, 1e308, { log: true });
return { a, b };
```
Output:
```
{"a":0,"b":"-Infinity"}
```
R:
```r
print(dweibull(10, 1e308))
print(dweibull(10, 1e308, log = TRUE))
```
```
[1] NaN
[1] NaN

[stderr] Warning message:
In dweibull(10, 1e+308) : NaNs produced
Warning message:
In dweibull(10, 1e+308, log = TRUE) : NaNs produced
```
Verdict: Output shows dweibull(10, 1e308) returns 0 and log:true returns -Infinity, while R returns NaN (with a NaNs-produced warning) for both, confirming the early return replaces R's Inf-Inf=NaN with 0.

### H2
dweibull with scale = Infinity returns 0 for any x > 0 without regard to shape, so shape = Infinity gives 0 where R's formula gives NaN (shape/scale = Inf/Inf).

Expected: The comment's limit argument (shape*(x/scale)^(shape-1)/scale -> 0) only holds for finite shape. With shape = Inf and scale = Inf, R's formula has the factor shape/scale = Inf/Inf = NaN (and (shape-1)*log(x/scale) = Inf*finite = ±Inf meeting (x/scale)^shape), so R returns NaN for every x > 0. The branch at line 85 returns d0(log) = 0 before shape is ever considered, silently giving 0 instead of NaN.

```js
const a = T.dweibull(1, Infinity, { scale: Infinity });
const b = T.dweibull(1, Infinity, { scale: Infinity, log: true });
return { a, b };
```
Output:
```
{"a":0,"b":"-Infinity"}
```
R:
```r
print(dweibull(1, Inf, Inf))
print(dweibull(1, Inf, Inf, log = TRUE))
```
```
[1] NaN
[1] NaN

[stderr] Warning message:
In dweibull(1, Inf, Inf) : NaNs produced
Warning message:
In dweibull(1, Inf, Inf, log = TRUE) : NaNs produced
```
Verdict: Output shows dweibull(1, Infinity, {scale: Infinity}) returns 0 (and -Infinity on log scale), while R returns NaN for both, confirming the scale=Infinity branch ignores the shape=Infinity NaN case.

Confirmed by the model: 5 of 5
