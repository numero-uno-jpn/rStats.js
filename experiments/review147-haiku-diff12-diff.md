# Review (anthropic/claude-haiku-5.5): diff12

the change from origin/main, chunk 12. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff12-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| H1 | src/models/rlm.ts:0 | The power-of-2 column scale in weightedLeastSquares and columnScales rounds log2 of a column maximum above about 1.27e308 to 1024, so 2 ** 1024 is Infinity; the column is then divided to zero and rlm throws a false 'x is singular' error for valid finite data. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### H1
The power-of-2 column scale in weightedLeastSquares and columnScales rounds log2 of a column maximum above about 1.27e308 to 1024, so 2 ** 1024 is Infinity; the column is then divided to zero and rlm throws a false 'x is singular' error for valid finite data.

Expected: A column whose largest finite magnitude is near 1.5e308 should be scaled by a finite power of 2 (for example 2^1023) and fitted like any other column. The comment says the scaling exists to keep the decomposition from overflowing, so it must work across the finite range.

```js
const fit = T.rlm("y ~ x", { y: [1, 2, 3, 4, 5], x: [1.5e308, 1.6e308, 1.5e308, 1.7e308, 1.6e308] });
return { coefficients: fit.coefficients };
```
Output:
```
THROWN Error 'x' is singular: singular fits are not implemented in 'rlm'
```
Verdict: The script on finite data (x values about 1.5e308 to 1.7e308) throws "'x' is singular: singular fits are not implemented in 'rlm'". A valid, non-singular fit should return coefficients, so the false singular error is the wrong behaviour described. The output does not confirm the power-of-2 scaling mechanism itself.

Confirmed by the model: 1 of 1
