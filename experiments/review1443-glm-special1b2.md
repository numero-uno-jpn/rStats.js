# Review 1.44.3 (GLM-5.3 Flash): special1b2

special functions, 1 of 2, split for 1.44.4 (b2: beta, double-double). Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/special1b2.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/special/beta.ts:113 | lbeta returns NaN for any negative argument, but R's lbeta is defined (and behaves) as lgamma(a)+lgamma(b)-lgamma(a+b), which yields finite values (or ±Inf at poles) for negative arguments; the in-code comment "As R: NaN for a negative argument" is simply incorrect for lbeta (it is correct for beta, which does return NaN). | high | not_confirmed |
| G2 | src/special/beta.ts:123 | lbeta returns +Infinity whenever a or b is 0, including the cases lbeta(0,0) and lbeta(0,Inf), where R's documented definition lgamma(a)+lgamma(b)-lgamma(a+b) gives NaN (Inf + Inf - Inf). | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 2
