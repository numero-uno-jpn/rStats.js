# 1.42.1: a review of glm's core (log)

Branch dev/glm-1.42.1 from 87df143e (1.42.0). Entries in time order; dead ends kept.

## 1. The D0087 knowns of fuzz135-models, tightened (2026-12-11)

test/fuzz135-models.test.ts accepted every difference of a fit with "step size truncated" (rStats.js's halving, D0087)
in glm, residuals.glm, influence.glm, predict.glm and anova.glm (19 cases in the fixture), without checking that
rStats.js's fit is at least as good as R's. Only glm and anova.glm record R's deviance; for the other 10 cases R's glm
was refitted as experiments/fuzz135-models.R fits it (experiments/glm1421-gen1.mjs writes glm1421-probe1.R with the
cases' inputs; output glm1421-probe1.txt; it reproduces the recorded deviances of the 9 glm cases to the last digit).
rStats.js's side: experiments/glm1421-edge1.ts (bundled with esbuild, Node 24).

The knowns now require `truncNotWorse`: the halving warning and rStats.js's deviance <= R's + 1e-9 relative (R's
deviance from the case, or from the table R_DEVIANCE of probe 1 for residuals/influence/predict).

| case | function | family / link | rStats.js deviance | R deviance | R | kind |
|---|---|---|---|---|---|---|
| 1291 | glm | quasi(mu^3) / identity | 0.51867686455 (unconverged, "inner loop 3") | 0.51867677969 | unconverged, maxit 25 | 1.6e-7 relative above |
| 1619 | influence.glm | quasibinomial / cloglog | 46.719650389 (unconverged, "inner loop 3") | 46.719637083 | unconverged, maxit 25 | 2.8e-7 above |
| 1693 | predict.glm | binomial / logit (cbind) | 0.0056377546 (converged, iter 8) | 5.26e-10 | converged, iter 24 | far above (D1419's kind) |

The other 16 are at least as good (1687 Gamma/log within 1.7e-10 relative). Counts by family of the newly failing:
quasi 1, quasibinomial 1, binomial 1.

The other "R stops elsewhere" knowns of glm (D0104 separation, D0088/D0090/D0103 clamping, D1012 tiny units, D0090) were
surveyed the same way on the glm cases (which record R's deviance): all at least as good but two separated fits (861
poisson/log, 1170 quasibinomial/probit) whose deviances are 4e-10 and 6e-10, 1e-14 absolute above R's: both programs
drift towards deviance 0 on separated data and stop by the rule, so the iterate is arbitrary. Left under D0104 unchanged.

## 2. D1419 and the three new failures: causes (2026-12-11)

A temporary trace in irls (each iteration's deviance, the change, the halvings, the full step's deviance; removed after)
on the four cases; R's side by glm.control(trace = TRUE) (probe 2, glm1421-gen1.mjs with PROBE=2 TRACE=1).

**#545 of fuzz1351-regression-glmnb (D1419): not a halving problem, R's deviance is inaccurate.** rStats.js's deviance
wanders at 8.46954e-5 +- 1e-11 (relative) for 111 iterations, halvings on and off (an ill-conditioned fit: rounding of
the working response), and stops when one change happens to be 1.4e-15 relative, an iteration without a halving. Its
deviance at R's fitted values (experiments/glm1421-edge3.ts): by rStats.js's family 8.4695458e-5, ABOVE rStats.js's
8.4695421e-5; by the textbook formula 2 w (y log(y/mu) - (y + theta) log((y + theta)/(mu + theta))) in doubles
8.4667419527801924e-5, R's deviance to the last digit. The row of weight 1e8 has mu within 9e-9 of y = 1: its
contribution is 8e-12 accurately, -2.8e-8 by the textbook formula (the rounding of the log of a ratio near 1 times
2e8). So rStats.js's fit is the better one; D1419 rewritten as r-inaccurate, and its known in
test/fuzz1351-regression-glmnb.test.ts now checks exactly that (R's deviance below rStats.js's, the deviance at R's
fitted values by rStats.js's family not below it; helper devAtRFitted).

**#1291 (quasi mu^3 identity) and #1619 (quasibinomial cloglog): the failure exit of the halving returns the halved
iterate, worse than the previous one.** Both are at a noise floor (nearly collinear columns: coefficients +-107 and
+-232; the deviance's rounding is about 2e-6 relative, R's trace wanders the same way: 0.5186749 to 0.5186779 over
iterations 6 to 25). A full step "increases" the deviance by rounding, 25 halvings do not bring it below the previous
one by the rise (max(epsilon, 1e-10)), and rStats.js stops with "inner loop 3; cannot correct step size", reporting the
last halved coefficients, whose deviance (0.51867686, 46.719650) is above the previous iterate's (0.51867490,
46.719541) and above R's final one (0.51867678, 46.719637). Fix A: on that exit, go back to the previous iterate (the
least-squares step of the iteration was taken at its weights, so the QR reported stays consistent with it).

**#1693 (binomial logit, cbind, x2 + g:x1, separated): a rank drop.** Iterations 1 to 5 drift as on separated data
(intercept 1.1e10, deviance 0.0056). At iteration 6 the working weights of the separated rows underflow far enough that
the QR of the least-squares step aliases a column (rank 5 to 4); its coefficient goes to 0 and the full step moves to
another parametrisation (intercept -1.92) with deviance 0.0343 > 0.0056. rStats.js halved it 17, 25 and 18 times
(points between the two parametrisations, deviance decreasing by 1e-8 relative), and the change after the third fell
below epsilon: "converged" at 0.0056 without the separation warning. R accepts the step (trace: 0.0056, 0.0343, 0.0127,
0.0047, ... 5.3e-10, converged at iteration 24, rank 4). Fix B: no halving in an iteration whose rank fell below the
previous iteration's. With A and B: #1291 0.51867490 (R 0.51867678), #1619 46.719541 (R 46.719637), #1693 5.2572e-10
at iteration 24 with the separation warning (R 5.2573e-10, iteration 24).

**Alternative C (no convergence on the change of a halved step), tested and rejected.** With C (and without B), #1693
ends at maxit unconverged at 0.0056 (still far above R), #545 is unchanged (it stops on an unhalved step), and fits
that now converge at their noise floor after a halving (#851 poisson, #959, #1050, #1120 Gamma inverse, #1082 cauchit)
run to maxit and are reported unconverged where R reports convergence. C would not fix the cases and would make more
fits unconverged.

Decision (Choice 1 of oracle/glm1421-behaviour.md, for the user to confirm): A and B in src/models/glm.ts (irls).
The 10 glm test files (123 tests, fuzz135-models with the tightened knowns included) pass with them.

Afterwards (same day): the full suite on Mac Node 24 passed (1062 files). On Linux Node 22 the 10 glm files gave one
failure: fuzz135-models' known "anova.glm2: D0104" (case 2101, separated data) no longer differs on Linux x86_64 (its
drifting iterates now stop where R's do there, elsewhere on macOS arm64). Marked `optional` (a platform-dependent
known), with a comment.

## 3. The negative binomial family in glm's covering arrays: fuzz1351-regression-glmfam (2026-12-11)

briefs/check-1.35.1/todo.json listed glm's options contrasts, levels, family, start, intercept, family.link.power (and
link, link.power) and the values of glm's top-level `family` (the string form) as uncovered. New experiment
experiments/fuzz1351-regression-glmfam.R (spec briefs/check-1.35.1/arrays/fuzz1351-regression-glmfam.json, made from
the glm.nb spec of fuzz1351-regression-glmnb: the same data and axes): fn "glm", R's family recorded as
family = list(family = "negative.binomial", theta, link) (theta 2, 0.5 or 1000; link a name or list(power)), crossed
with weights, offset, contrasts, levels, start, epsilon (<1e-8, >=1e-8), maxit (<0, 0, (0,1) as error levels of one
row each; >=1 = 2), intercept and the matrix form, and the input axes. 5 seeds, 35 or 36 rows each (1862 tuples),
plus each level alone, single and largeN: 219 cases.

- The factors file entry of glm (briefs/check-1.35.1/factors/tests.json) got the forbidden combinations of glmNb's
  (single/smallN, the weight axes need weights, one scale, ...) and its maxit levels <0, 0, (0,1) marked error
  (edited), as glmNb's.
- scripts/fuzz-coverage.mjs read glm's R option `family` (mapped to the nested key family.family for the string form)
  given as a list only as family.family with an object value (its elements not counted). Now a named list given for an
  option that the map sends to one of its own nested keys counts as the option's own key with its elements as the
  nested keys (family, family.family, family.theta, family.link, family.link.power). Only glm's `family` (and the
  follow-up functions mapped to glm/family.family, all with string values) is mapped that way, so nothing else
  changes.
- First run: 82 of 219 R errors, 18 of them the experiment's: a start whose length counted the levels of g that the
  few rows fitted do not have (glm's model frame drops them; fixed with droplevels in the count). Second run: 73 R
  errors (x in extreme units: "NA/NaN/Inf in 'x'", "no valid set of coefficients", "cannot find valid starting
  values"; maxit 0 and below; 2 "contrasts can be applied only to factors with 2 or more levels" on 3 to 5 rows; two
  internal errors of R).
- test/fuzz1351-regression-glmfam.test.ts (the form of the glmnb test): 74 differences in 31 kinds at first
  (FUZZ_SUMMARY).
  - **rStats.js wrong, fixed**: maxit in (0, 1) (6 cases): rStats.js floored it to 0 and threw "maximum number of
    iterations must be > 0"; R's glm.control accepts it (> 0) and its loop 1:maxit runs one iteration (1:0.5 is 1).
    glm now runs max(1, floor(maxit)) iterations for a positive maxit (src/models/glm.ts).
  - D1412 (r-fails), x in units of 1e-300 or 1e300: R's standard error of x overflows (Inf; t 0, p 1) while the
    coefficients agree; checked by zInvariant (the same fit with x rescaled by a power of 2) or, where the fit moves
    with the units (epsilon 1e-4, maxit 2, unconverged), by the rest of the table agreeing with R's. Also R's internal
    errors there ("object of type 'closure' is not subsettable" with a start on an aliased column, "attempt to set an
    attribute on NULL").
  - D0975 / D1419's kind: exact fits of a constant response (1 to 3 residual df): rStats.js's deviance 0 or below
    1e-12; R's rounding residue (up to 9e-8, or negative: -1.1e-5 with a weight of 1e8, -2.2e-8).
  - D0087's kind: R stops elsewhere (unconverged at maxit, "NaNs produced" on power links, steps accepted where the
    deviance rises) or rStats.js halves; rStats.js's deviance is not above R's nor above the deviance at R's fitted
    values (fitBetter, as D1419 showed R's deviance can be the inaccurate one).
  No new kind of difference with R: the knowns cite D1412, D0975, D1419, D0087; D1420 records the halving's exits of
  section 2.
- Coverage with the experiment (fuzz-coverage --from-experiments): glm's keys contrasts 63, levels 60, family 219,
  start 78, intercept 68, family.link.power 96; pairs uncovered 1255 of 3689 (were 2482 of 3960). Still uncovered:
  glm's top-level `link` and `link.power` (rStats.js's own shortcut, R's glm has no link argument; R's family's link is
  counted as family.link) and the values of the string form of the top-level `family` (the R option is mapped to
  family.family: the comparisons pass the family as { family }; negative.binomial needs theta, so the string form is
  not a call R and rStats.js share). These stay in todo.json.

### The fixture and the tests (2026-12-11)

- `FUZZ1351_ONLY='^fuzz1351-regression-' npm run oracle -- fuzz1351` (about 1 h 40 min): the 12 other experiments of
  test/fixtures/fuzz1351/regression.json and regression-large.json.gz are identical case by case to the copies taken
  before (mle too); glmfam added (218 + 1 largeN cases). `node scripts/fuzz-fixture-check.mjs`: glmfam "same"; the
  DIFF lines are the known ones (regression-mle 3 and the other areas' of R's own reasons).
- `node scripts/fuzz-coverage.mjs --write-todo` after the commit: glm's contrasts, levels, family, start, intercept and
  family.link.power left todo.json; glm's uncovered pairs 2482 to 1255. test/fuzzCoverage.test.ts passes.
- The second full suite (Mac, Node 24) found two consequences: test/fuzz1351-tests-Bsvy.test.ts had a known for
  svyglm's maxit in (0, 1) ("an error in rStats.js; R runs one iteration"), which the maxit fix resolved: the known was
  removed (the cases now agree with R); and D1420 needed its review mark.
- Linux x86_64 (scripts/linux-test.sh): Node 22 and 24 pass the 10 glm files, fuzz1351-regression-glmfam,
  fuzz1351-tests-Bsvy, fuzzCoverage and differences (one Node 24 run was killed for memory, exit 137, while a Node 22
  container ran beside it; run again alone, it passed).
