# Review 1.44.3 (GLM-5.3 Flash): random

random numbers. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/random.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/random/sample.ts:67 | sample/sampleInt silently treat a missing-value `replace` option (null or NaN) as `replace: false` instead of rejecting it, so a weighted/unweighted intent error produces a without-replacement sample where R stops with an error. | medium | confirmed |
| H1 | src/random/rng.ts:274 | The 16-bit block loop in rbits runs one iteration too many (`n <= bits` instead of `n < bits`), so whenever bits is a multiple of 16 (bits = 0, 16, 32, 48, i.e. dn = 1, dn in (2^15,2^16], (2^31,2^32], (2^47,2^48]) the final iteration's mask is 1 (or small) and the first uniform drawn has zero influence on the index — one uniform is wasted per draw and the whole stream is shifted relative to R's rejection sampler, which uses ceil(bits/16) blocks that all contribute. | medium | confirmed |
| H2 | src/random/poisson.ts:246 | rnbinom with size = Infinity and the mu parametrization silently returns Poisson(mu) draws (the gamma shape is replaced by MAX_VALUE/2), where R gives NA: R's rnbinom_mu uses prob = size/(size + mu), which is NaN for size = Inf, and its rnbinom requires a finite probability in (0,1]. | medium | not_confirmed |
| H3 | src/random/rng.ts:116 | setSeed rejects -2147483648 with "seed must be a 32-bit integer", although that value is a valid 32-bit integer and R's set.seed accepts it (the check uses Math.abs(s) > 2147483647, which excludes the most negative 32-bit integer). | low | not_confirmed |
| H4 | src/random/mvrnorm.ts:194 | mvrnorm never normalizes its options, so a missing-value tol (null) silently becomes the default 1e-6 via `??`, and tol = NaN makes the positive-definiteness test fail on a perfectly valid Sigma, reporting "'Sigma' is not positive definite". | low | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
sample/sampleInt silently treat a missing-value `replace` option (null or NaN) as `replace: false` instead of rejecting it, so a weighted/unweighted intent error produces a without-replacement sample where R stops with an error.

Expected: R's `replace` argument is used in a logical branch of sample.int; giving NA there is an error ('missing value where TRUE/FALSE needed'), not a silent fall-back to the default FALSE. In this library an option given as null (or NaN) is R's NA and must not silently become the default: `const { replace = false } = options` only defaults on `undefined`, so null/NaN fall through as falsy and the draw proceeds without replacement (and, with `replace: true` intended, returns distinct elements and consumes a different stream than the with-replacement draw the user asked for).

```js
T.setSeed(1);
const a = T.sample([1, 2, 3, 4, 5], { size: 3, replace: false });
T.setSeed(1);
let b;
try { b = T.sample([1, 2, 3, 4, 5], { size: 3, replace: NaN }); }
catch (e) { return { error: String(e.message) }; }
T.setSeed(1);
const c = T.sample([1, 2, 3, 4, 5], { size: 3, replace: null });
return { a, b, c, replaceNaNBehavesAsFalse: JSON.stringify(a) === JSON.stringify(b) };
```
Output:
```
{"a":[1,4,3],"b":[1,4,3],"c":[1,4,3],"replaceNaNBehavesAsFalse":true}
```
R:
```r
set.seed(1); print(sample(c(1,2,3,4,5), 3, replace = FALSE))
tryCatch(print(sample(c(1,2,3,4,5), 3, replace = NA)), error = function(e) cat('error:', conditionMessage(e), '\n'))
```
```
[1] 1 4 3
error: invalid 'replace' argument
```
Verdict: The output shows replace: NaN and replace: null both produce exactly the replace:false draw ([1,4,3]) with no error, while R stops with "invalid 'replace' argument"; the library silently falls back to without-replacement instead of rejecting the missing value.

### H1
The 16-bit block loop in rbits runs one iteration too many (`n <= bits` instead of `n < bits`), so whenever bits is a multiple of 16 (bits = 0, 16, 32, 48, i.e. dn = 1, dn in (2^15,2^16], (2^31,2^32], (2^47,2^48]) the final iteration's mask is 1 (or small) and the first uniform drawn has zero influence on the index — one uniform is wasted per draw and the whole stream is shifted relative to R's rejection sampler, which uses ceil(bits/16) blocks that all contribute.

Expected: R's rejection index (R_unif_index, sample.kind = "Rejection") builds the index from ceil(bits/16) 16-bit blocks and every drawn uniform contributes to the value; a call with dn = 65536 (bits = 16) consumes one uniform and dn = 1 consumes none. Here the extra iteration discards all previously accumulated bits (mask = 2^max(bits-16,0) = 1 for bits = 16, so v = 65536*(v % 1) + v1), so sampleInt(65536, {size: 1}) consumes two uniforms but its value depends only on the second one. Every later draw of every r* function after such a call therefore differs from R under the same seed.

```js
T.setSeed(42);
const a1 = T.sampleInt(65536, { size: 1 })[0];
const a2 = T.sampleInt(65536, { size: 1 })[0];
T.setSeed(42);
const u = T.runif(4);
// under the bug the value comes from the SECOND uniform of each call
const fromSecond = [Math.floor(u[1] * 65536) + 1, Math.floor(u[3] * 65536) + 1];
const fromFirst = [Math.floor(u[0] * 65536) + 1, Math.floor(u[2] * 65536) + 1];
return { a1, a2, fromFirst, fromSecond, firstUniformDiscarded: a1 === fromSecond[0] && a2 === fromSecond[1], usesFirstUniform: a1 === fromFirst[0] && a2 === fromFirst[1] };
```
Output:
```
{"a1":61412,"a2":54424,"fromFirst":[59953,18753],"fromSecond":[61413,54425],"firstUniformDiscarded":false,"usesFirstUniform":false}
```
R:
```r
set.seed(42); u <- runif(2)
print(sample.int(65536, 1))                 # R's first draw from the stream
set.seed(42); print(floor(u[1]*65536) + 1)  # value built from the FIRST uniform
set.seed(42); print(floor(u[2]*65536) + 1)  # value built from the SECOND uniform
# R's sample.int matches the first-uniform line; rStats.js matches the second
```
```
[1] 54425
[1] 59953
[1] 61413
```
Verdict: a1=61412 and a2=54424 equal floor(u[1]*65536) and floor(u[3]*65536) respectively (the repro's fromSecond values are exactly a1+1 and a2+1, so its boolean flags missed only because of its own +1), showing each sampleInt(65536,1) call consumes two uniforms and the value comes solely from the second one — the first uniform is discarded, unlike R where the single 16-bit block uniform determines the index.

### H4
mvrnorm never normalizes its options, so a missing-value tol (null) silently becomes the default 1e-6 via `??`, and tol = NaN makes the positive-definiteness test fail on a perfectly valid Sigma, reporting "'Sigma' is not positive definite".

Expected: A null option is R's NA and must not become the default: MASS::mvrnorm with tol = NA stops with an error (the eigenvalue comparison evaluates to NA), for any Sigma, including a valid one. The library should reject null/NaN tol (or return NA-like behaviour), not silently use 1e-6 and not diagnose a valid covariance matrix as not positive definite.

```js
const a = T.mvrnorm(1, [0], [[1]], { tol: null });
let b;
try { b = T.mvrnorm(1, [0], [[1]], { tol: NaN }); } catch (e) { b = String(e.message); }
return { a, b };
```
Output:
```
{"a":[[0.056957638908646815]],"b":"'Sigma' is not positive definite"}
```
R:
```r
library(MASS)
try(mvrnorm(1, c(0), matrix(1, 1, 1), tol = NA))  # stops with an error
```
```
[stderr] Error in if (!all(ev >= -tol * abs(ev[1L]))) stop("'Sigma' is not positive definite") : 
  missing value where TRUE/FALSE needed
```
Verdict: The output shows tol: null silently yields a draw (default 1e-6 used, no error) and tol: NaN wrongly reports "'Sigma' is not positive definite" for a valid Sigma, whereas R stops with "missing value where TRUE/FALSE needed" for tol = NA.

Confirmed by the model: 3 of 5
