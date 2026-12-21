# Review 1.44.3 (GLM-5.3 Flash): distributions1

probability distributions, 1 of 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/distributions1-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/hypergeometric.ts:96 | When k/(m+n) < 2^-60, dhyper delegates to dbinom before checking the support, so an x outside the support (x > m, possible when m < k but n is huge) gets the tiny binomial probability instead of exactly 0. | low | confirmed |
| H1 | src/distributions/nbeta.ts:811 | pnf1 and qnf1 return NaN for df1 = Infinity before the ncp === 0 branch is reached, so the noncentral functions with ncp = 0 give NaN where the central pf/qf (which do handle df1 = Inf, the n/χ²_n limit) give a value; R's pnf/qnf with ncp = 0 compute the central F, whose df1 = Inf case R handles (as the library's own pf1/qf1/dfDensity1 do, and as dnf1's comment records for the density). | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
When k/(m+n) < 2^-60, dhyper delegates to dbinom before checking the support, so an x outside the support (x > m, possible when m < k but n is huge) gets the tiny binomial probability instead of exactly 0.

Expected: dhyper must return 0 for x outside [max(0,k-n), min(k,m)] regardless of any large-population binomial approximation; the binomialLimit shortcut (line 96) returns dbinom1(x, k, whiteFraction(m,n)) before the support check at line 100, so for m=1, n=1e30, k=5, x=3 it returns about 1e-89 where the probability is exactly 0 (only 1 white ball exists, so 3 can never be drawn). The same input with a smaller n takes the exact path and correctly returns 0.

```js
const a = T.dhyper(3, 1, 1e30, 5);
const b = T.dhyper(3, 1, 1e6, 5);
return { a, b };
```
Output:
```
{"a":9.999999999999997e-90,"b":0}
```
R:
```r
print(dhyper(3, 1, 1e30, 5))
print(dhyper(3, 1, 1e6, 5))
```
```
[1] 0
[1] 0
```
Verdict: The output shows dhyper(3, 1, 1e30, 5) returns ~1e-90 while dhyper(3, 1, 1e6, 5) returns 0, and R gives 0 for both; the huge-n case wrongly returns the binomial approximation instead of exactly 0.

Confirmed by the model: 1 of 2
