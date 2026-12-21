# 1.35.1 P3: Kenward-Roger and emmprep (fuzz1351-emmeans-krprep) — recorded and sorted (2026-12-06, session 58)

New experiment for the emmeans area's two functions not yet compared: kenwardRoger (pbkrtest's vcovAdj and
get_Lb_ddf of lmer fits) and emmprep (metafor's, then emmeans and its summary). x86_64 R by standard input, black-box
only; a trial run in arm64 R first (about 8 s).

## Experiment

- vcovAdj: the data of fuzz1351-mixed-new, forms y ~ x, y ~ A + x, y ~ x + (x | S), y ~ A + (1 | S) + (1 | I), REML or
  ML; recorded the adjusted covariance, the df of each fixed effect alone and of all jointly.
- emmprep: rma(yi, vi, mods = ~ alloc + x) of 5 to 30 studies; emmprep's df, sigma, measure; emmeans(~ alloc) and its
  summary on the link or the response scale.
- Seeds 1354601-1354603, each level alone from 1354631; largeN one case per function (n = 2000 for vcovAdj; 2000
  studies). 148 cases.

## Trial and error

1. metafor's emmprep has no measure argument (it went to the ... and was ignored: R gave the link scale where
   rStats.js back-transformed, and one message fewer): R is now given the transformation of an OR fit, tran = "log";
   the record keeps rStats.js's option measure. Then they agree.

## Sorting: 6 kinds, all known; the test is on (2 s)

- D1060's kind: x in units far from 1 (1e300, 1e-300, 2^-20, 1e8 +): metafor drops it as redundant or stops, so
  emmprep stops; rStats.js's rma does not depend on the units.
- NEW-mixed-1 (lme4 fails at extreme scales), D0542 (lme4's convergence warnings not returned).
- D1084's kind: pbkrtest's df depend on the units where the variance parameters' information is nearly singular (case
  18: R's Inf and 1.02 for 3.11 and 8.28).
- emmprep's df at or below 0: NaN limits in both; R's qt warns "NaNs produced", rStats.js does not (a candidate for an
  added warning in P4/P6).
- D1057's kind: a missing yi is an error in rStats.js's rma; metafor leaves the study out.

Nothing fixed. Proposed entries (P6): the qt warning (or add it), D1060/D1084's kinds extended to emmprep and
kenwardRoger.

## P4 (session 60, 2026-12-06): emmprep's df at or below 0

- Not added: R's qt warning "NaNs produced" where emmprep's df is 0 or below (both give NaN limits). The same choice
  as D0926 (bandwidthKernel) and NEW-ts-50 (the owner's decision of 12-06 for BoxCox at lambda 0): the NaN is the
  result, R's warning comes from its qt and is not added. P6: a differences entry of D0926's kind for emmprep.
