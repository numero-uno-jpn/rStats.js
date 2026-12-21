# Review (anthropic/claude-haiku-5.5): diff13

the change from origin/main, chunk 13. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff13-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/multivariate/mjca.ts:0 | The adjusted-lambda column correlation for active categories divides by (Q-1)*mass, but the comment added in this change (and its R check, 0.275/6/(4/15) = 0.171875) says the inertia is divided by Q(Q-1) before the mass, so the code is short by a factor of Q. | medium | script_error (twice) |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
