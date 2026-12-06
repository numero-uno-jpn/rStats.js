# 1.35.1 P3: the mixed area's post-fit functions (fuzz1351-mixed-post) — recorded and sorted (2026-12-05, session 58)

New experiment for four of the mixed area's functions not yet compared: lme4's summary, anova and predict of glmer
fits (glmerSummary, glmerAnova, glmerPredict) and lmerTest's contest of lmer fits (lmerContest). x86_64 R by standard
input, black-box only; a trial run in arm64 R first (about 8 s).

## Experiment

- Data as fuzz1351-mixed-new (groups S, factor A, items I, covariate x), plus an offset column o for the poisson counts
  and a positive response yg (Gamma, log link). glmer forms: yb ~ x + (1 | S) binomial, cbind(sc, fc) ~ A + (1 | S),
  cnt ~ x + (1 | S) poisson, yg ~ x + (1 | S) Gamma; lmer forms y ~ x, y ~ A + x, y ~ x + (x | S) for contest. R's fits
  tightened (nloptwrap, xtol/ftol 1e-12 to 1e-15) as fuzz1351-mixed-new.
- summary: nAGQ 1 or 5 (extra factor). anova: one fit's table, or the fit against its model without the first fixed
  term (refit, model.names). predict: newdata, re.form (NA, ~0, NULL, ~(1 | S)), allow.new.levels, random.only, type,
  se.fit; the poisson fit's offset as offset(o) in the formula or as glmer's argument. contest: L one row, two rows, or
  three of rank 2 (e1, ep, e1 + ep), rhs, joint, confint, level.
- Seeds 1354001-1354003, each level alone from 1354011; largeN one case per function (n = 10000). 307 cases.
- newoffset (glmerPredict) is rStats.js's own (D0565): exempt; lme4 uses 0 for new rows with glmer's offset argument,
  which is newoffset's default (probe 1).

## Trial and error

1. contest's L from the model matrix had the wrong length where lme4 drops an aliased column (x constant): L is now
   made from the fit's fixef inside run() (run evaluates its expression in the maker's frame, so a plain <- sets the
   maker's L and o; <<- had set globals and the case's o was not found).
2. fz_alone's rows keep the base levels of the extra factors: anova's options alone on a one-fit table and predict's
   offsets alone on the binomial fit made R and rStats.js refuse different things; the base is now mode compare (anova)
   and family poisson (predict).
3. The test fitted the two models of a comparison on two copies of the data: glmerAnova checks that its fits share one
   data object ("all models must be fit to the same data object"), as R's anova; one frame now.
4. Without model.names R's names are its arguments' expressions (f0, fit): passed as names, as fuzzEmmixed does.
5. R's re.form NA is rStats.js's false (not the string "NA").

## Probes

- probe 1 (arm64): predict with the offset as an argument ignores newdata's o (0 for new rows), the formula offset reads
  it; se.fit's warning; contest's columns.
- probe 2 (x86_64): contest with L = rbind(l, l), rhs = c(2, 2) gives F 254.61 = (sqrt(2) b1 - 2)^2 / (2 V11), the one
  row's test 179.39 = (b1 - 2)^2 / V11; with rhs 0 both agree; full rank with rhs agrees with the hand computation;
  joint = FALSE with one rhs per row stops.
- probe 3 (x86_64): five Gamma fits whose -2 log L is not lower in rStats.js (theta 2e-4 to 2e-3 apart): lme4's own
  criterion (devcomp's dev of a refit started at a point with maxeval = 1, the same procedure at both points) is lower
  at rStats.js's estimates in all five, by 1e-6 to 3.5e-5. (glmer(devFunOnly = TRUE) is refused by
  scripts/r-experiment-check.mjs.)

## Sorting: 58 kinds, all known (newBySet 0 / 0 / 0); the test is on (6 s)

- D0542, D0555 (rStats.js's criterion lower), D0542 flat criterion (theta apart by more than 1e-7, the rest within
  1e3 times), D0555 (the same fit, lme4's finite-difference Hessian: standard errors within 1e-3), D0557 (nAGQ 5:
  logLik, AIC, BIC without the saturated constant), D0558 (Gamma with nAGQ > 1 refused), D0988 (contest on 6 rows with
  more coefficients than the data allow), NEW-mixed-1 (lme4 fails at 1e300, 1e-300, 1e8 + x), NEW-mixed-4 (glmer on 6
  rows in groups of two: rStats.js's minimiser stops).
- D0555 for Gamma (probe 3): the -2 log L holds the estimated dispersion, which lme4's criterion leaves out (D0561).
- NEW-mpost-1 (r-fails): predict with newdata, random.only and re.form ~0 stops ("object 'X' not found").
- NEW-mpost-2 (r-bug, probe 2): lmerTest's contest of a rank-deficient L with rhs not 0 compares P'L beta with rhs, not
  P'rhs. Here the rows are rank-deficient where x is constant (its column dropped). A candidate for a report to
  lmerTest (the owner's).
- NEW-mpost-3 (r-fails, probe 2): contest with joint FALSE and one rhs per row stops ("length(rhs) == 1L is not TRUE").
- NEW-mpost-4 (rStats.js's limitation, P4): lmer y ~ x + (x | S) with x a constant near 4e-306: rStats.js's fit stops
  with an internal message ("the penalised least-squares matrix is not positive definite"); lme4 returns theta (0, 0, 1)
  with convergence warnings. Case 234.

Nothing fixed in rStats.js. Proposed entries (P6): NEW-mpost-1 to 4. P4: NEW-mpost-4 (a clearer error, or the fit).

## P4 (session 60, 2026-12-06): NEW-mpost-4

- Case 234 in rStats.js: the minimiser (on Z rescaled by thetaColumnExponents, x's column by 2^-1014) returns theta
  (0.642, -1.683e305, 0) in the data's units; there Λ'Z'ZΛ forms θ² (Infinity) times x² (0, underflowed) and the
  factorisation fails at the check of the estimate (lmerWithCriterion's criterionAt), with the internal message.
- Rescaling the whole fit (the fit's internals are used by lmerTest, confint and predict in the data's units) is a
  large change for a model whose slope variance is not identified on a constant x (lme4's value is its start). Chosen:
  a RangeError that says so, "lmer: the estimate of theta overflows in the units of the data (a column of a
  random-effects term is beyond 2^±500 in size, and theta is minimised on it rescaled): rescale that predictor",
  raised only when that check fails and a column of Z is beyond 2^±500 (otherwise the old error as before). The same
  data with x times 2^1014 fits. test/check1351Fixes-mpost.test.ts; the KNOWN entry follows the new message.
- P6: NEW-mpost-4 as rStats.js's design (an error where lme4 returns its start with warnings); lmer's TSDoc has a
  sentence (the Japanese API's translation in P6).
