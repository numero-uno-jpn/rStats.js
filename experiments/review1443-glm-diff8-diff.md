# Review 1.44.3 (GLM-5.3 Flash): diff8

the change from origin/main, chunk 8. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff8-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/smoothing/loess.ts:358 | In the formula form, the new missing-weight filter builds keepW from wIn and filters X/Y with keepW[i], so weights shorter than the data (previously a 'weights must have one value per observation' error) now silently truncate the fit to the first length(weights) rows. | high | not_confirmed |
| G2 | src/smoothing/loess.ts:368 | The fix 'a row with a missing weight is omitted' was implemented only in the formula branch; in the vector/matrix form (x, y, weights) a NaN weight is not filtered, so it flows into the local fits and the result contains NaN silently. | medium | not_confirmed |
| G3 | src/models/polr.ts:713 | The new offset handling computes the required offset length as dataRowCount(data, [parsed.response]) ?? 0, which is 0 when the response is computed in the formula (e.g. factor(g)), so a valid offset option is rejected with a length error for a model R fits. | medium | not_confirmed |
| H1 | src/models/nls.ts:866 | The new missing-weight (NaN/null) row drop is applied after the infinite-value check in the row loop, so a row with a missing weight and an infinite predictor (or response) is rejected with 'NA/NaN/Inf in the response or the predictors', where R drops the row (weights are a column of the model frame, so na.omit removes it before nls sees the data) and fits the remaining rows. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### H1
The new missing-weight (NaN/null) row drop is applied after the infinite-value check in the row loop, so a row with a missing weight and an infinite predictor (or response) is rejected with 'NA/NaN/Inf in the response or the predictors', where R drops the row (weights are a column of the model frame, so na.omit removes it before nls sees the data) and fits the remaining rows.

Expected: A row whose weight is missing should be dropped before the infinite-value check (or the infinite check should only run on rows that survive the missing-weight drop), so that nls fits as R does instead of erroring on a model R fits.

```js
const data = { x: [1, 2, Infinity], y: [1, 2.1, 3] };
try {
  const fit = T.nls('y ~ a * x', data, { start: { a: 1 }, weights: [1, 1, null] });
  return { fitted: fit.coefficients };
} catch (e) {
  return { threw: e.message };
}
```
Output:
```
{"threw":"NA/NaN/Inf in the response or the predictors: row 3 has an infinite value"}
```
R:
```r
w <- c(1, 1, NA)
d <- data.frame(x = c(1, 2, Inf), y = c(1, 2.1, 3))
coef(nls(y ~ a * x, d, start = c(a = 1), weights = w))
```
```
a 
1.04
```
Verdict: The output shows nls throws 'NA/NaN/Inf in the response or the predictors: row 3 has an infinite value' while R fits the remaining rows (coef a = 1.04), confirming the missing-weight row is not dropped before the infinite-value check.

Confirmed by the model: 1 of 4
