# 1.35.1 P3: predict, confint and profile of rma.mv (fuzz1351-tests-Cmvpost) — recorded, not yet sorted (2026-12-05, session 56)

New experiment of the tests area's group C (predictRmaMv, confintRmaMv, profileRmaMv were not started). x86_64 R by
standard input, black-box only. 635 cases; R about 30 minutes.

## Experiment

- Models: list(~ 1 | study, ~ 1 | esid); ~ inner | study (CS); list(~ inner | study, ~ arm | study) (CS, CS); with or
  without the moderator xm. predict: newmods, tau2.levels, gamma2.levels, level, robust (robust(fit, cluster = study);
  rStats.js's robustRma takes the clusters of the rows used, R's the whole data's). confint / profile: one component
  number at a time (forbidden pairs in the factors table: metafor's "Must specify only one of the arguments"), level,
  xlim (around the estimate), steps (its levels below 2 marked error: "Argument 'steps' must be >= 2."). profile with
  steps left at its default runs 5 steps (R's 20 took too long; the test passes 5 too); without a component R profiles
  each and the first is recorded.
- A first run with control rel.tol = 1e-12 left nlminb unconverged in about half of the fits (186 of 381): metafor's
  default tolerance is used (iter.max 1000, eval.max 2000). Recording fixes: as.character on row and column names.

## First summary (FUZZ_FROM_EXPERIMENTS=1): 31 kinds, newBySetAll 11 / 8 / 4. The test is it.skip.

- confintRmaMv given a component the model lacks (302 cases): metafor's "Model does not contain any (estimated) 'X'
  components." (no such kind) or "No such 'X' component in the model." (a number beyond the kind's count); rStats.js
  returns a value. To fix: the same errors (and the same for profileRmaMv).
- metafor's own failures to make KNOWN: "missing value where TRUE/FALSE needed" (37), "subscript out of bounds" (16,
  the component 0.5?), "attempt to select less than one element in get1index" (profile, 4), nlminb not converged.
- predictRmaMv: "Need to specify 'newmods' argument for a model with moderators" thrown by rStats.js where R gives a
  value (R predicts the fitted values of the studies?: to check); "Either specify both of 'tau2.levels' and
  'gamma2.levels' or ..." (R's error, rStats.js gives a value); small differences (1e-6 to 1e-1) in se and pi (look at
  the axes: far from 1, outliers).
- The comparison takes about 240 s (profileRmaMv's refits in rStats.js): split it with checkFuzzPart or reduce the
  profile cases before enabling the test (the design's 40 s per test).

## Sorting (session 57, 2026-12-05)

1. The arrays' levels of sigma2 ... phi are -1, 0, 0.5 and 2: a valid component number came only as 2 of the default
   model's sigma2, so confint had 5 values in 381 cases (the rest metafor's errors for a kind the model lacks or a
   number outside 1 to its count, which are right but say nothing more after the first). And the recording of confint
   without a component failed ("subscript out of bounds", 16 cases): the elements of a list.confint.rma have empty
   names (probe `check1351-cmvpost-probe1.{R,json}`, arm64: names "", "", "digits"), so `ci[setdiff(names(ci),
   "digits")]` took none. Fixed (the elements taken by class), and hand-made cases added at the end of the experiment:
   each estimated component of each model by number (default: sigma2 1 and 2; inner: tau2 1, rho 1; two: tau2, rho,
   gamma2, phi 1), with and without the moderator, on the data as drawn and with the axes na and outlier (48 per
   function, seeds from 1353291, no array set). confint and profile rerun alone in x86_64 R, merged by (fn, seed,
   set) with the hand-made cases appended.
2. Probe 1 also: component number 0 and -1 give "No such 'X' component in the model.", 0.5 "missing value where
   TRUE/FALSE needed", 3 (of 2) "No such ...".
3. predictRmaMv, fixed (src/meta/rmaRobust.ts): without newmods a model with moderators gives its fitted values (R's
   27 values for 27 rows; rStats.js refused: "Need to specify 'newmods'"), the inner levels then ignored with metafor's
   warning "Arguments 'tau2.levels' and 'gamma2.levels' ignored when obtaining fitted values."; an intercept-only model
   with tau2.levels of length 2 gives 2 predictions (R; rStats.js 1); such a model with two inner terms and only one of
   the levels is metafor's error "Either specify both of 'tau2.levels' and 'gamma2.levels' or neither." (only without
   newmods: with newmods, gamma2.levels alone is R's value in test/options134.test.ts; a first version refused it).
4. confintRmaMv and profileRmaMv, fixed (src/meta/rmaMvProfile.ts): metafor's errors for a kind the model has not
   estimated ("Model does not contain any (estimated) 'X' components.") and a number outside 1 to the count ("No such
   'X' component in the model."); a fractional number is an error (R fails inside). The comparison's time fell from
   about 240 s to 21 s (rStats.js no longer profiles a component that is not there).
5. profileRmaMv's default range for an estimate of 0: R's x runs from 0 to 0.1 (cases 601, 624), rStats.js's went to
   the largest variance of the coefficients (a guess of 1.27.0): now est / 4 to max(4 est, 0.1) for every estimate.
6. Known, predict (test/fuzz1351-tests-Cmvpost.test.ts): NEW-Cmv-1 metafor's nlminb not converged (R's error),
   NEW-Cmv-3 a singular cluster-robust covariance (R warns "Could not obtain the cluster-robust omnibus Wald test."
   and its standard errors are NA; rStats.js's are 0 or near it; every such case is also far from 1 or constant),
   NEW-Cmv-2 data far from 1, NEW-Cmv-4 two inner terms: R's components at nlminb's default tolerance move the
   prediction intervals by about 1e-6 (case 69).
7. confint (the rerun, final): the test now writes R's rows ("sigma^2.1" and "sigma.1", "tau^2" and "tau", "rho")
   and cols. Known: NEW-Cmv-6 metafor's bounds at uniroot's default tolerance (eps^0.25: differences up to about 1e-4
   in nearly every case, e.g. case 372: 0.0920693 for R's 0.0920794); NEW-Cmv-7 metafor's upper search ends at
   max(10, 100 est) and reports that end (cases 637: 10, 643: 33.959 = 100 x 0.33959); NEW-Cmv-5 CS's rho: rStats.js
   keeps rho >= -1/(J - 1) (G positive semi-definite), metafor takes any rho in [-1, 1] while M is positive definite
   (probe 3, `check1351-cmvpost-probe3`: case 662's fit at rho -0.9 works in R; case 652's at -0.34 and below fails
   "Final variance-covariance matrix is not positive definite", yet R's lower bound there is -0.288 where the profile at
   -0.3 is still above the cut: its search stops near the boundary); NEW-Cmv-8 two inner terms on the same studies are
   not identified apart (probe 3: case 662's ll is -7.187213237843 from rho -0.9 to 0.276, R's estimate 0.276,
   rStats.js's -0.132); UNRESOLVED-Cmv-1 case 655 (an outlier, tau2 727): rStats.js's own profile is not monotone
   (-1.907 at 1399.9, -0.754 at 1800: the refit at a fixed tau2 starts from the fit's rho and lands on another
   optimum), R's upper bound 1399.9, rStats.js's 2288.6: to look at (the refits' starting values) in P4.
   confint's comparison takes about 20 s alone (each case's result kept for the checks).
8. profile (the rerun, final): the experiment's recording failed for one component ("attempt to select less than one
   element in get1index", 4 array cases and every hand-made one): a profile.rma of one component has `comps` too
   (probe 2, `check1351-cmvpost-probe2`), so the code took its first element (the values) as the profile; now the
   first element is taken only when there is no `ll`. profile rerun alone in x86_64 R (275 cases, 50 changed).
   Known: NEW-Cmv-8 (two inner terms), NEW-Cmv-9 an outlier's large variance component: R's estimate at nlminb's
   default tolerance about 2e-5 off (case 630: 6.16842 for 6.16853), the default range following it.
9. The test is on, split by function (one `it` each; 23 s for the file): predict 21 kinds, confint 17, profile 21, all
   known (newBySet 0 in every seed).

Proposed entries for the differences database (P6): NEW-Cmv-1 (R's failure, nlminb), NEW-Cmv-2 (data far from 1),
NEW-Cmv-3 (design: a singular cluster-robust covariance gives rStats.js's 0 standard errors, R's NA with its warning),
NEW-Cmv-4 / 6 / 9 (R's tolerances: nlminb's default, uniroot's eps^0.25), NEW-Cmv-5 (design: CS's rho >= -1/(J - 1)),
NEW-Cmv-7 (R's limit: confint's upper search ends at max(10, 100 est)), NEW-Cmv-8 (not identified), UNRESOLVED-Cmv-1.

CHANGELOG (results that change): predictRmaMv without newmods on a model with moderators gives the fitted values (it
was an error), and on an intercept-only model one prediction per inner level given; confintRmaMv and profileRmaMv
refuse a component the model lacks or a number outside 1 to the count with metafor's errors (they returned values);
profileRmaMv's default range for an estimate of 0 is 0 to 0.1.

## P4 (session 60, 2026-12-06): UNRESOLVED-Cmv-1 explained (NEW-Cmv-10)

- Case 655 (CS on the 4 inner levels, mods ~ xm, the outlier 134.4 in study 2), rStats.js alone (no R run): the
  profile of tau2 is -0.049 at 800, -1.176 at 1200, -1.907 at 1399.9, -0.310 at 1600, -0.754 at 1800, -1.921 at
  2288.6 (relative to the fit's ll).
- First guess, a refit landing on another local optimum of rho: refits from rho at a quarter and three quarters of its
  range besides the fit's value changed nothing (the change was not kept).
- The likelihood with both fixed (tau2, rho), relative to the fit's maximum: at tau2 1000, rho -0.3 -1.090, -0.33
  -0.694, -0.333 +0.136, -0.3333 +0.316, -0.33333 +0.196, -1/3 +0.171; at tau2 727 (the estimate), rho -0.3333 -0.693.
  So the likelihood rises sharply near CS's bound rho = -1/(J - 1) = -1/3 (the studies' random effects summing to 0)
  and exceeds the fit's maximum there: the fit (R's and rStats.js's, the same tau2 726.96) is a local maximum, and the
  refits at a fixed tau2 reach that narrow ridge or not, which makes the profile jump (1600) and the upper bounds
  different crossings (R 1399.9, rStats.js 2288.6).
- Not changed: finding the ridge would need a search along the bound that neither metafor nor rStats.js makes (metafor
  takes rho beyond -1/3 while M is positive definite, NEW-Cmv-5), for data made by an outlier. The KNOWN entry is now
  NEW-Cmv-10 (both: a local maximum). P6: NEW-Cmv-10 in the differences database (both reach the same local maximum;
  the profile and confint far from it depend on the ridge).
