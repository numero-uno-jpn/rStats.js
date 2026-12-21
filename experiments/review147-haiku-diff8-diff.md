# Review (anthropic/claude-haiku-5.5): diff8

the change from origin/main, chunk 8. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff8-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/meta/metabin.ts:60 | A study with a missing count is said to be left out of the pooled values, but the Mantel-Haenszel common effect is not filtered for it. The missing study is still kept by `keep` (NaN comparisons are false, so it is not a double-zero), so the MH sums that use its counts become NaN. | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
