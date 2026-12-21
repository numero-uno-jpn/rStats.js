# Review 1.44.3 (GLM-5.3 Flash): distributions2

probability distributions, 2 of 3. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/distributions2.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/distributions/normal.ts:1071 | ptukey and qtukey ignore the nranges positional parameter: they destructure nranges from options (default 1) instead of using the argument | high | not_confirmed |
| G2 | src/distributions/normal.ts:560 | pnchisq1 with df = 0 and ncp = 0 returns NaN instead of 1: the central chi-squared with 0 df is a point mass at 0, so P[X <= q] = 1 for any q >= 0, but the code calls gammaInc(0, q/2, ...) which is undefined at a = 0 | high | not_confirmed |
| G3 | src/distributions/normal.ts:296 | dnchisq1 with ncp = Infinity returns NaN for most x instead of 0 (or -Infinity for log): the noncentral chi-squared with infinite ncp is concentrated at Infinity, so the density at any finite x is 0 | medium | not_confirmed |
| H1 | src/distributions/normal.ts:57 | scaledExpNegHalfSq multiplies its result by 2^600 but its callers (lowerTailProb and dnorm1) never divide it back out, so the normal density and the far left tail are 2^600 times too large | high | not_confirmed |
| H2 | src/distributions/normal.ts:575 | dt computes the normal density instead of the t density: for the central case it calls dnorm1(v, df, log), passing df as the mean and the log flag as the sd of a normal distribution (dnorm1 takes 4 args but is called with 3) | high | not_confirmed |
| H3 | src/distributions/normal.ts:590 | pt with a noncentral ncp calls pnchisq1 (the noncentral chi-squared CDF) instead of the noncentral t CDF | high | not_confirmed |
| H4 | src/distributions/normal.ts:605 | qt with a noncentral ncp calls qnchisq1 (the noncentral chi-squared quantile) instead of the noncentral t quantile | high | not_confirmed |
| H5 | src/distributions/normal.ts:607 | qt for the central case calls qnorm1(v, df, lowerTail, logP) with 4 arguments for a 5-parameter function, so df becomes the mean and the lowerTail flag becomes the sd | high | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 8
