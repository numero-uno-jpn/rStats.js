# Review 1.44.6 (GLM-5.3 Flash): diff1 (scripts/glm-review.mjs diff1 --prompt diff --no-r; written as review1443-glm-diff1-diff, renamed)

the change from origin/main, chunk 1. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff1-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/timeseries/forecastArima.ts:354 | The NaN-lag fix in kpssStatistic is half-done: any lag that is not a non-negative integer (negative or fractional) still skips the autocovariance loop (for s = 1; s <= lag never runs) and silently returns the lag-0 statistic — exactly the failure mode the fix's comment says was eliminated. | high | confirmed |
| G2 | src/multivariate/kmeans.ts:301 | The new NaN guard on kmeans' centers was added only inside the `typeof centersInput === "number"` branch; centers given as a matrix containing NaN bypasses it, so the clustering runs on NaN distances instead of getting the same argument error the scalar form now gives. | medium | not_confirmed |
| G3 | src/timeseries/forecastUtils.ts:132 | The change's premise that option values are already covered ("Options are checked by checkOptions") is false for NaN: ma's own centre option given as NaN passes the generated key-set check and, being falsy, silently selects the non-centred smoother — R errors on if (NA). | high | not_confirmed |
| G4 | src/htest/free1way.ts:1247 | The powerFree1wayTest fix rejects only NaN n, but any non-integral n (e.g. 10.5) still reaches new Array(nn) in powerAt and throws the engine's "Invalid array length" error — the same engine-error class the fix's comment says was removed. | medium | confirmed |
| H1 | src/multivariate/kmeans.ts:297 | The NaN guard added to kmeans covers only the positional centers argument; the nstart option of the same function has no NaN check (unlike iterMax two lines above, which is guarded with Number.isFinite), so nstart: NaN survives Math.max(1, Math.trunc(NaN)) = NaN and the clustering silently runs with a single random start where R's kmeans errors on NA nstart. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
The NaN-lag fix in kpssStatistic is half-done: any lag that is not a non-negative integer (negative or fractional) still skips the autocovariance loop (for s = 1; s <= lag never runs) and silently returns the lag-0 statistic — exactly the failure mode the fix's comment says was eliminated.

Expected: A lag that is negative or not an integer should be rejected with an argument error, like the NaN case now is and like ma's new integer/positivity checks; it must not silently return the lag-0 statistic.

```js
const x = [1,2,3,4,5,6,7,8,9,10,11,12];
const lag0 = T.kpssStatistic(x, "level", 0);
const out = { lag0 };
for (const lag of [0.5, -2]) {
  try { out["lag_" + lag] = T.kpssStatistic(x, "level", lag); }
  catch (e) { out["lag_" + lag] = "threw: " + e.message; }
}
return out;
```
Output:
```
{"lag0":1.2083333333333333,"lag_0.5":1.2083333333333333,"lag_-2":1.2083333333333333}
```
Verdict: Output shows kpssStatistic with lag 0.5 and lag -2 both silently return the lag-0 statistic (1.2083...) instead of throwing an argument error.

### G4
The powerFree1wayTest fix rejects only NaN n, but any non-integral n (e.g. 10.5) still reaches new Array(nn) in powerAt and throws the engine's "Invalid array length" error — the same engine-error class the fix's comment says was removed.

Expected: n should be validated (a positive integer, or whatever R does with a non-integral n), giving a proper argument error naming 'n', not the array-length engine error the change claims to have eliminated.

```js
const out = {};
for (const n of [3, 10.5]) {
  try { out["n_" + n] = T.powerFree1wayTest(n, { mu: 0, delta: [0.5, 0.5] }); }
  catch (e) { out["n_" + n] = "threw: " + e.message; }
}
return out;
```
Output:
```
{"n_3":{"n":3,"delta":[0.5,0.5],"mu":[0,0],"sigLevel":0.05,"power":0.06109494373597568,"alternative":"two.sided","link":"logit","warnings":[]},"n_10.5":"threw: Invalid array length"}
```
Verdict: Output shows n=10.5 throws the engine error 'Invalid array length' rather than a proper argument error naming 'n', exactly the failure mode described.

Confirmed by the model: 2 of 5
