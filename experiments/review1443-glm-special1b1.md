# Review 1.44.3 (GLM-5.3 Flash): special1b1

special functions, 1 of 2, split for 1.44.4 (b1: gamma, incomplete gamma). Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/special1b1.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| H1 | src/special/gamma.ts:87 | For x < -181.6 whose fractional part is tiny (just off a negative-integer pole), gamma() returns -0 instead of the correct subnormal value, contradicting the library's own lgamma() for the same argument. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
