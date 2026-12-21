# Review 1.44.3 (GLM-5.3 Flash): causal

causal inference. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/causal-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| H1 | src/causal/mediate.ts:439 | The bootstrap resample indices are off by one: `sampleInt(n, ...)` returns R's 1-based sample values (1..n, as R's `sample(n, ...)`, which the comment says is followed), but they are used directly as 0-based positions into `m.rows` (the fit's row array, which for a complete fit is [0..n-1], as shown by `col[r]` being indexed with these rows elsewhere), so every resample is shifted by one row and the value n reads past the end (`m.rows[n]` is undefined). | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
