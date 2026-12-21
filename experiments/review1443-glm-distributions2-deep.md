# Review 1.44.3 (GLM-5.3 Flash): distributions2

probability distributions, 2 of 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/distributions2-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/summary.ts:595 | distSummary("nbinom", ...) accepts both `prob` and `mu` but silently uses `mu` and ignores `prob`, whereas the library's own dnbinom/pnbinom/qnbinom throw a TypeError when both are given ("specify exactly one of prob and mu"), so one of two interacting parameters is silently overridden on this input form. | low | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
distSummary("nbinom", ...) accepts both `prob` and `mu` but silently uses `mu` and ignores `prob`, whereas the library's own dnbinom/pnbinom/qnbinom throw a TypeError when both are given ("specify exactly one of prob and mu"), so one of two interacting parameters is silently overridden on this input form.

Expected: Giving both `prob` and `mu` should be rejected (as dnbinom does), not silently resolved in favour of `mu`; negbinomial() in this file branches on `mu !== undefined` first and never looks at `prob` in that branch, so a caller who specifies the parameterization by `prob` gets the `mu` distribution's mean/variance/mode with no warning.

```js
const both = T.distSummary("nbinom", { size: 5, prob: 0.5, mu: 100 });
const muOnly = T.distSummary("nbinom", { size: 5, mu: 100 });
const probOnly = T.distSummary("nbinom", { size: 5, prob: 0.5 });
let dnbinomThrows = false;
try { T.dnbinom(1, 5, { prob: 0.5, mu: 100 }); } catch (e) { dnbinomThrows = true; }
return { bothMean: both.mean, muOnlyMean: muOnly.mean, probOnlyMean: probOnly.mean, dnbinomThrows };
// bothMean === muOnlyMean === 100: the given prob: 0.5 (mean 5) is silently ignored,
// while dnbinom with the same two parameters throws.
```
Output:
```
{"bothMean":100,"muOnlyMean":100,"probOnlyMean":5,"dnbinomThrows":true}
```
Verdict: Output shows distSummary with both prob and mu returns mean 100 (same as mu-only) instead of 5 (prob-only), silently ignoring prob, while dnbinom with the same parameters throws as expected.

Confirmed by the model: 1 of 1
