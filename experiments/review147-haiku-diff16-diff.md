# Review (anthropic/claude-haiku-5.5): diff16

the change from origin/main, chunk 16. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff16-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/timeseries/stl.ts:586 | nsdiffs now passes the NaN-containing series straight to centred()/standardise() instead of the observed values. If centred() takes a plain mean, one missing value turns every element of y into NaN, so the seasonal test sees an all-NaN series and silently returns 0 for a clearly seasonal series. | medium | not_confirmed |
| H1 | src/timeseries/tseries.ts:205 | ppTest now feeds a NaN in the last position into centred()/standardise(); if they take a plain mean, every element of y becomes NaN, so the statistic is NaN and ppTest throws 'series is too short' for a series that R accepts with a trailing NA. | medium | not_confirmed |
| H2 | src/timeseries/stl.ts:603 | The missing-value handling in nsdiffs is applied only to the 'seas' test. With test 'ocsb' the NaN-containing series goes straight into ocsbTest, which fails, and tryDiff turns that failure into 'no differencing', so a missing value silently gives 0 where the same series without the NA gives 1. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### H2
The missing-value handling in nsdiffs is applied only to the 'seas' test. With test 'ocsb' the NaN-containing series goes straight into ocsbTest, which fails, and tryDiff turns that failure into 'no differencing', so a missing value silently gives 0 where the same series without the NA gives 1.

Expected: Either the ocsb branch also handles missing values (as the seas branch now does) or it is an explicit error. It should not silently return 0 when the observed data are seasonal.

```js
const full = [];
for (let i = 0; i < 48; i++) full.push(10 + i * 0.1 + [0, 5, 2, -3][i % 4] + ((i * 37) % 11) / 10);
const withNa = full.slice(); withNa[20] = NaN;
const a = T.nsdiffs(full, { frequency: 4, test: "ocsb" });
let b; try { b = T.nsdiffs(withNa, { frequency: 4, test: "ocsb" }); } catch (e) { b = String(e); }
return { complete: a, withMissing: b };
```
Output:
```
{"complete":1,"withMissing":0}
```
Verdict: The output is {"complete":1,"withMissing":0}: with ocsb and one NaN, nsdiffs returns 0 where the complete seasonal series gives 1, which is the silent wrong value described.

Confirmed by the model: 1 of 3
