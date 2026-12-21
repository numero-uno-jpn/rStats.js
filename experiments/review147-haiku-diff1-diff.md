# Review (anthropic/claude-haiku-5.5): diff1

the change from origin/main, chunk 1. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff1-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/negbinomial.ts:0 | The new large-size Poisson shortcut in dnbinomMu1 is gated on a remainder bound (c²(x+mu) < 1e-17) that is stricter than the rounding it is meant to avoid, so for sizes near 1e16 with an odd x and a large mu the call still takes the lossy binomial path that the comment says is wrong. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 1
