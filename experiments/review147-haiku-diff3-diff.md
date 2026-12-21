# Review (anthropic/claude-haiku-5.5): diff3

the change from origin/main, chunk 3. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff3-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/format/report.ts:0 | regression() filters the coefficient names to the finite coefficients but does not filter the estimate, SE, statistic, p-value or CI arrays, so any regression with an aliased (NA) coefficient fails the length check and throws 'result shape is not supported' instead of reporting the estimable rows. | medium | confirmed |
| H1 | src/format/walk.ts:44 | The new `tableInput` drops every LIST_KEYS property (warnings, messages, notes, ...) before table detection, not only the string lists. A table column that happens to carry one of those names, such as a numeric `notes` column, is removed from the table and never shown. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
regression() filters the coefficient names to the finite coefficients but does not filter the estimate, SE, statistic, p-value or CI arrays, so any regression with an aliased (NA) coefficient fails the length check and throws 'result shape is not supported' instead of reporting the estimable rows.

Expected: Rows whose coefficient is NA should be skipped and the other coefficients reported, with each row's values taken from the same index. The filtered names and the full arrays must be aligned, or the arrays must be filtered the same way.

```js
const r = { coefNames: ["a", "b", "c"], coefficients: [1, NaN, 2], coefTable: { estimate: [1, NaN, 2], stdError: [0.5, NaN, 0.4], tValue: [2, NaN, 5], pValue: [0.04, NaN, 0.001] }, dfResidual: 10 };
return T.report(r);
```
Output:
```
THROWN TypeError The result shape is not supported by report().
```
Verdict: With an NA coefficient, report() throws a TypeError with the 'result shape is not supported' message instead of reporting the estimable rows, which is the failure the finding describes.

### H1
The new `tableInput` drops every LIST_KEYS property (warnings, messages, notes, ...) before table detection, not only the string lists. A table column that happens to carry one of those names, such as a numeric `notes` column, is removed from the table and never shown.

Expected: Only the warning/message/note text arrays should be kept out of table recognition. A genuine data column with a list-key name should stay a table column, so its values are shown.

```js
return T.format({ x: [1, 2, 3], notes: [4, 5, 6] });
```
Output:
```
"   x\n1  1\n2  2\n3  3"
```
Verdict: The formatted output shows only the x column; the numeric notes column is dropped entirely, as the finding claims.

Confirmed by the model: 2 of 2
