# Review (anthropic/claude-haiku-5.5): diff15

the change from origin/main, chunk 15. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff15-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/smoothing/ksmooth.ts:0 | The new rule that a missing y only makes points whose window holds its x NaN may be implemented as a weighted sum over all pairs, so a zero weight times NaN poisons every grid point; the change does not show the window test that prevents this. | medium | not_confirmed |
| H1 | src/special/besselJY.ts:577 | For a non-integer order above 1000 with x below the turning point, the new largeOrder shortcut returns y = -Infinity with j = 0, and besselJ then combines that with a sin(pi v) factor. The result is an infinite J where R underflows to 0. | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 2
