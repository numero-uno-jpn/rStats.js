# B3 (mixed models): CHANGELOG lines for 1.48.0

## Added

- `lmer`: `weights` (prior weights: the residual variance of row i is σ² / w_i) and `offset` (an array or a column
  name), and `offset()` terms in the formula, as lme4's. They carry through `lmerSummary`, `lmerAnova`, `lmerContest`,
  `kenwardRoger` and emmeans, `lmerPredict` (with `newoffset`), `simulateLmer`, `bootMerLmer` and `confintLmer`.
- `lmerSummary`, `lmerAnova` and `lmerContest`: `ddf: "Kenward-Roger"` (lmerTest's, with pbkrtest's adjusted
  covariance, df and scaling of the F statistic; REML fits only, as lmerTest). `kenwardRoger()` gains `fScaling(L)`.
- `lmerPredict`: `newoffset`, as `glmerPredict`'s.

## Changed

## Fixed

## Differences

- D1567: a row of prior weight 0 is left out of lmer's likelihood (lme4 counts it: other estimates, logLik -Inf).
- D1568: simulateLmer draws σ / √w for a weighted fit (lme4 ignores the weights).
- D1569: the profile intervals of a weighted lmer are right (lme4's are NA or too narrow for the fixed effects).
- D1570: Kenward-Roger of a weighted lmer is that of the weighted model (pbkrtest's differs, unresolved).

## Warnings (to catalogue in P9)

(none so far)
