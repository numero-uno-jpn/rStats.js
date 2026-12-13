# Review 1.44.3 (GLM-5.3 Flash): diff2

the change from origin/main, chunk 2. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff2-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/htest/free1way.ts:630 | The new null handling of 'mu' routes the option through the scalar naNumber(), so a valid mu array (the documented recycled/per-group form, length K-1) no longer reaches Array.from(options.mu): it is either silently replaced by the default 0 (wrong fit returned without a word) or crashes with a TypeError (Array.from of a non-array NaN). | high | not_confirmed |
| G2 | src/htest/free1way.ts:611 | The weights check was weakened from !(v >= 0) (which rejected any non-number, including strings) to v < 0, so a non-numeric weight (e.g. a string read from a file) is no longer an error: Number.isNaN("...") is false, so the row is silently dropped from the fit and a wrong fit is returned. | medium | confirmed |
| G3 | src/htest/chisqTest.ts:203 | The new checkNotCharacter guard (U4) is applied only to the flat counts form at the top level; a matrix (readonly Counts[]) whose cells are strings is not caught, so the table test goes on and computes with the strings (arithmetic on text) instead of rejecting them as R does. | medium | not_confirmed |
| H1 | src/htest/mantelhaenTest.ts:107 | The U2 null fix in mantelhaenTest was applied only to confLevel; the other two logical options of the same call, `correct` and `exact`, still take their defaults silently via `?? ` (no naNumber/rejectNullOptions), so `exact: null` quietly runs the asymptotic test instead of erroring as the release-wide null rule (and the sibling fixes for paired/varEqual/exact/lmer in this same diff) requires. | medium | not_confirmed |
| H2 | src/htest/free1way.ts:645 | The V1-V5 null handling of the parallel arrays covers null elements of `event`, but a null `event` option itself crashes with a TypeError (`ev.length` on null) instead of the clean missing-value error used for every other null option in this release. | low | not_confirmed |
| H3 | src/htest/ciCoords.ts:131 | The W5/W6 null cleanup of ciCoords covers bestPolicy, confLevel, bootN and bootStratified, but a null `ret` still reaches `Array.from(options.ret)` (only `undefined` is checked) and crashes with a TypeError instead of the intended missing-value error. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
The weights check was weakened from !(v >= 0) (which rejected any non-number, including strings) to v < 0, so a non-numeric weight (e.g. a string read from a file) is no longer an error: Number.isNaN("...") is false, so the row is silently dropped from the fit and a wrong fit is returned.

Expected: A weight that is not a number should still be rejected (R stops on a non-numeric weight); only NaN/null weights are new missing values that drop the row.

```js
const y=[1,2,3,4,5,6,7,8];
const g=["a","a","a","a","b","b","b","b"];
let bad;
try { bad = T.free1way(y, g, { weights: [1,1,1,1,1,1,"abc",1] }).coefficients; }
catch (e) { bad = "ERR: " + e.message; }
const dropped = T.free1way(y, g, { weights: [1,1,1,1,1,1,0,1] }).coefficients;
return { badWeight: bad, sameAsDroppedRow: dropped };
```
Output:
```
{"badWeight":[48.94249812925327],"sameAsDroppedRow":[48.94249812925327]}
```
R:
```r
y <- 1:8; g <- gl(2, 4); w <- c(1,1,1,1,1,1,"abc",1); print(freedom(y, g, weights = w))
```
```
[stderr] Error in freedom(y, g, weights = w) : could not find function "freedom"
Calls: print
Execution halted
```
Verdict: The string weight 'abc' produced no error and the fit is identical to the case where the row is dropped (badWeight === sameAsDroppedRow), showing the non-numeric weight is silently ignored instead of rejected.

Confirmed by the model: 1 of 6
