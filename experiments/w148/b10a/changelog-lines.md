## Changed
- `wilcoxTest`: the exact conditional confidence interval (ties, or zeros for one sample) follows R-devel r91087 (PR#19404): the tail probabilities come from the null distribution of the original data's scores, one sample uses P(V >= v) with the zeros keeping their ranks, an end at the first or last difference (Walsh average) is reported with tail 0. R 4.6.2 gives other ends and levels in many such cases (D0079). The distribution is built once, so large exact intervals are faster.

## Differences
- D1590: `confintLmer`'s profile endpoint of a random-effect sd near the boundary: lme4's spline gives 0.1387 where the profiled deviance crosses the cutoff at 0.1153 (rStats.js, root-finding).

## Changed
- `glmer`: the error "pwrssUpdate did not converge in (maxit) iterations" now says what it means (an extreme response or prior weight under a non-canonical link, or separated data) and what to do; the message starts as before.

## Differences
- D1591: `glmer` with an extreme response (100 times the median) or prior weight (1e8) stops with an error where lme4 returns a value (mostly unusable ones; a few sensible fits are not reproduced).
