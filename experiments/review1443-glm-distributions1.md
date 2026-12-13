# Review 1.44.3 (GLM-5.3 Flash): distributions1

probability distributions, 1 of 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/distributions1.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/beta.ts:268 | `qbeta1` (hence `qbeta`) returns the distribution function's values instead of quantiles when a shape is 0: the point-mass branch is a copy of `pbeta1`'s, returning `dt1`/`dt0` (the CDF's 1/0) where the quantile is the location of the point mass. | high | not_confirmed |
| G2 | src/distributions/beta.ts:273 | For ordinary shapes `qbeta1` ends with `return betaInc(a, b, q, 1 - q, lowerTail, logP)` — the incomplete beta (a probability, at an undefined `q` rather than the `p` it was given) — so the quantile function returns a distribution function value (NaN/garbage) instead of inverting it. | high | not_confirmed |
| G3 | src/distributions/beta.ts:146 | `pbeta1` tests `q < 0` before the point-mass branch, so for a degenerate shape and a negative quantile it returns `dt0` = 0 where (by the function's own comment) R checks the point masses first and returns the mass there. | medium | confirmed |
| G4 | src/distributions/beta.ts:187 | `qarcsine1` computes the arcsine distribution function, not the quantile: it returns `nearTail(u, v)` (the probability (2/π)·atan(√(u/v))) and `1 - t.p`, and tests `q <= a` / `q >= b` against the support ends, so `qarcsine` returns P[X <= p] instead of the quantile. | high | not_confirmed |
| G5 | src/distributions/beta.ts:40 | `dbinom1` forms the success probability `pd` for prob <= 0.5 as `twoSum(1, -(1 - prob))` = 1 − fl(1 − prob), which is prob plus the low part q_lo of the double-double 1 − prob (up to 2⁻⁵⁴ ≈ 5.6e-17 absolute) instead of the exact `prob` it already has. | medium | not_confirmed |
| H1 | src/distributions/binomial.ts:33 | `dbinom1` treats `size = Infinity` as valid and returns a point mass at 0 when `prob = 0`, but R's `dbinom` rejects a non-finite `size` (it is not a valid number of trials) and returns NaN for every `x`, including `dbinom(0, Inf, 0)`. | high | not_confirmed |
| H2 | src/distributions/binomial.ts:33 | `dbinom1`'s `size = Inf` branch is reached before `badParams`, so `dbinom(0, Inf, 1)` returns 0 instead of NaN, and the branch also swallows `prob` values that `badParams` would reject. | medium | not_confirmed |
| H3 | src/distributions/beta.ts:106 | `dbeta1`'s point-mass branch for `a === 0 && b === 0` returns `Infinity` at `x = 0` and `x = 1` and 0 elsewhere, but Beta(0, 0) is improper: R's `dbeta` returns NaN for every `x` when both shapes are 0. | high | not_confirmed |
| H4 | src/distributions/beta.ts:104 | `dbeta1` returns `Infinity` at `x = 0` whenever `a === 0`, including `b = Infinity`, but Beta(0, Inf) is a point mass at 0 only in the limit; R's `dbeta(0, 0, Inf)` is NaN because the parameters are invalid (a shape of 0 with an infinite shape is not a valid beta distribution). | medium | not_confirmed |
| H5 | src/distributions/beta.ts:106 | `dbeta1`'s final point-mass fallback (`x === 0.5 ? Infinity : d0(log)`) is reached for `a = Infinity, b = Infinity`, but also for `a = Infinity, b = 0` and `a = 0, b = Infinity` that the earlier branches mis-route, and it returns Infinity at x = 1/2 where R gives NaN for these invalid parameter pairs. | medium | not_confirmed |
| H6 | src/distributions/beta.ts:104 | `dbeta1`'s condition `b / a === Infinity` also fires when `a` is a positive finite number and `b` is `Infinity`, routing Beta(a, Inf) to the point-mass-at-0 branch; combined with the `b === 0 \|\| a / b === Infinity` branch this leaves `a = Infinity, b = Infinity` falling through to the x = 1/2 case, so the three branches do not partition the (a, b) parameter space the way R's NaN-for-invalid-parameters does. | low | not_confirmed |
| H7 | src/distributions/binomial.ts:42 | `dbinom1` calls `dbinomRawDD(xr, n, pd, qd, log, n)` passing `n` twice (as the size and as the final argument), while the imported `twoSum` used on lines 40-41 is not among the imported names from `../special/dd.js` (only `ddAdd, ddLog, ddMul, ddNeg, ddSub` are), so the module as shown does not compile and the last argument is a duplicated size. | low | not_confirmed |
| H8 | src/distributions/beta.ts:103 | `dbeta1` returns the raw `Infinity` for the point masses at x = 0/1 without honouring `log`: in log mode R's `dbeta(0, 0.5, 0.5, log = TRUE)` is `Inf` (log of Infinity) but for the a = b = 0 case the library returns the linear `Infinity` where R gives NaN, and for `a = 0, b > 0` at x = 0 it returns linear `Infinity` where R's log density is also `Inf` — the branch never consults `log`, unlike every other return path in the function. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G3
`pbeta1` tests `q < 0` before the point-mass branch, so for a degenerate shape and a negative quantile it returns `dt0` = 0 where (by the function's own comment) R checks the point masses first and returns the mass there.

Expected: The comment on the very next line states R's order: "R checks the point masses before q <= 0, so that pbeta(-1, 0, 2) was 1 and pbeta(-1, 0, 0) 0.5". With shape1 = 0 the mass sits at 0 and R's pbeta is 1 for every q including negative ones; the code returns `dt0` = 0 for q < 0 (only q = 0 reaches the point-mass branch). Same for shape1 = shape2 = 0, where R gives 0.5 and the code gives 0.

```js
const a = T.pbeta(-1, 0, 2);
const b = T.pbeta(-1, 0, 0);
return { a, b };
```
Output:
```
{"a":0,"b":0}
```
R:
```r
pbeta(-1, 0, 2); # 1
pbeta(-1, 0, 0); # 0.5
```
```
[1] 1
[1] 0.5
```
Verdict: The library returns {a:0,b:0} while R returns [1] 1 and [1] 0.5, so pbeta(-1,0,2) and pbeta(-1,0,0) give the wrong value exactly as described (q<0 checked before the point-mass branch).

Confirmed by the model: 1 of 13
