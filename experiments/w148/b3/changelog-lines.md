# B3 (mixed models): CHANGELOG lines for 1.48.0

## Added

- `lmer`: `weights` (prior weights: the residual variance of row i is σ² / w_i) and `offset` (an array or a column
  name), and `offset()` terms in the formula, as lme4's. They carry through `lmerSummary`, `lmerAnova`, `lmerContest`,
  `kenwardRoger` and emmeans, `lmerPredict` (with `newoffset`), `simulateLmer`, `bootMerLmer` and `confintLmer`.
- `lmer` and `glmer`: `subset` (booleans, one per row, or 0-based row indices), as lme4's; the fit is that of the
  restricted data.
- `lmer` and `glmer`: `control`, lme4's lmerControl() / glmerControl() as an object with R's names: the checking
  options (`check.nlev.gtr.1`, `check.nobs.vs.nlev`, `check.nobs.vs.nRE`, `check.nlev.gtreq.5`, `check.nobs.vs.rankZ`,
  `check.rankX`, `check.scaleX`, glmer's `check.response.not.const`), `check.conv.singular` (the singular-fit
  message's action and tolerance) and, for glmer, `calc.derivs`, `check.conv.nobsmax` and `check.conv.nparmax`
  (whether vcov comes from the Hessian). The options of lme4's optimiser (`optimizer`, `optCtrl`, `restart_edge`, ...)
  are accepted and change nothing: the estimate is the exact optimum.
- `lmer`: `start` (the starting θ). `glmer`: `mustart` and `etastart` (the starting means of the initial PIRLS).
- `lmerSummary`, `lmerAnova` and `lmerContest`: `ddf: "Kenward-Roger"` (lmerTest's, with pbkrtest's adjusted
  covariance, df and scaling of the F statistic; REML fits only, as lmerTest). `kenwardRoger()` gains `fScaling(L)`.
- `ranova`, `lsMeans` and `lmerStep`: lmerTest's `ranova()` (likelihood-ratio tests of the random-effects terms, each
  reduced or removed), `ls_means()` (the least-squares means of the factor terms, emmeans' means with Satterthwaite's
  or Kenward-Roger df, optionally their pairwise differences) and `step()` (backward elimination of the random, then
  the fixed terms).
- `bootMerLmer`: `type: "semiparametric"` (with `useU: true`), lme4's residual bootstrap, with R's replicates for the
  same seed.
- `lmerPredict`: `newoffset`, as `glmerPredict`'s.

## Changed

- `lmer`: a fit whose minimiser stopped on the way to θ = ∞ (a response fitted exactly by the fixed and random effects,
  such as 4 rows of 2 groups under ML) now gives the error "the criterion decreases without bound as theta grows" (D0988)
  instead of "the minimisation of the criterion over theta did not converge".
- `lmer`'s and `glmer`'s R keys `weights`, `offset`, `subset`, `control`, `start`, `mustart` and `etastart` are no longer
  "not supported" errors.

## Fixed

## Differences

- D1567: a row of prior weight 0 is left out of lmer's likelihood (lme4 counts it: other estimates, logLik -Inf).
- D1568: simulateLmer draws σ / √w for a weighted fit (lme4 ignores the weights).
- D1569: the profile intervals of a weighted lmer are right (lme4's are NA or too narrow for the fixed effects).
- D1570: Kenward-Roger of a weighted lmer is that of the weighted model (pbkrtest's differs, unresolved).
- D1571: a missing value in a logical `subset` drops the row (lme4's model frame makes it a row of NA).
- D1572: a grouping factor with one level (checks relaxed): the REML criterion is flat; lme4 θ 0, rStats.js its start.
- D1573: the semiparametric bootstrap of a weighted lmer draws Pearson residuals (lme4 the raw residuals).
- D0617, D0618 rewritten (what is still not supported); D0988 extended; D1000 moved to the mixed models section.

## Warnings (to catalogue in P9)

- "grouping factors must have > 1 sampled level" — lmer, glmer, with `control: { "check.nlev.gtr.1": "warning" }` and
  a grouping factor of one level (src/models/mixedStructure.ts).
- "number of levels of each grouping factor must be < number of observations (problems: g)" — lmer, with
  `"check.nobs.vs.nlev": "warning"` (src/models/mixedStructure.ts).
- "number of observations (=n) <= number of random effects (=q) for term (...); the random-effects parameters and the
  residual variance (or scale parameter) are probably unidentifiable" (glmer: "< ...; the random-effects parameters are
  probably unidentifiable") — lmer, glmer, with `"check.nobs.vs.nRE": "warning"` (src/models/mixedStructure.ts).
- "grouping factors with < 5 sampled levels may give unreliable estimates" — lmer, glmer, with
  `"check.nlev.gtreq.5": "warning"` (src/models/mixedStructure.ts).
- "number of observations (=n) <= rank(Z) (=r); the random-effects parameters and the residual variance (or scale
  parameter) are probably unidentifiable" (glmer "<") — lmer, glmer, with `"check.nobs.vs.rankZ": "warning"` or
  `"warningSmall"` (src/models/mixedStructure.ts).
- "fixed-effect model matrix is rank deficient so dropping k column(s) / coefficient(s)" as a warning — lmer, glmer,
  with `"check.rankX": "warn+drop.cols"` (src/models/mixedStructure.ts; otherwise the existing message).
- "Some predictor variables are on very different scales: auto-rescaled (results NOT adjusted)" — lmer, glmer, with
  `"check.scaleX": "warn+rescale"` (src/models/mixedStructure.ts).
- "boundary (singular) fit: see help('isSingular')" as a warning — lmer, glmer, with
  `"check.conv.singular": "warning"` (src/models/lmer.ts, src/models/glmer.ts; otherwise the existing message).
- "Response is constant" as a warning — glmer, with `"check.response.not.const": "warning"`
  (src/models/glmerStructure.ts; otherwise the existing error).
