# 1.35.1 P3j: shortening the comparisons of fuzz1351-distributions-misc and fuzz1351-mixed-new (log)

Continues P3i (briefs/check-1.35.1/p3i-done.ja.md). The owner's decisions taken while away (relayed by the
coordinator): (1) misc's reference probability to abseps 1e-6, (2) misc's heavy budgets out of the arrays into a few
cases outside them, each heavy triple [abseps, maxpts, dimension] once, (3) mixed-new's confint seed with the profile
(R: "unused argument (seed = ...)") left out of the arrays, its error compared by one or two cases outside them.
Later: split the comparisons over test files (parts) where one file stays above 120 s, and sort the new kinds of
mixed-new's new rows (the owner's "(b)").

## 1. misc: the reference probability (decision 1)

- P3i's runs of the five seeds of the previous arrays (tmp, ref-<seed>.json) compared: the 1548 quantile cases have the
  same verdict with the reference to 1e-8 and to 1e-6 (453 differ from R in both: 446 where R stops, 7 known); P at the
  two quantiles moved by at most 1.0e-6; the case closest to its tolerance is 4.3e-5 from it. Taken.
- Tried and not taken: the reference to 1/1000 of each case's tolerance (35 % less time, the same verdicts): not enough
  and not the owner's decision.
- Where R stops the comparison asks only whether rStats.js throws: the reference at rStats.js's quantile is then
  computed to abseps 1 (pmvnorm and pmvt check their arguments before they integrate).

## 2. misc: the heavy budgets (decision 2)

- Measured per case (5 seeds, a busy machine): 921 s, of which 465 s the heavy triples (abseps at its default (rStats.js
  1e-6), below 0, 0 or 1e-6 with maxpts at its default, 25000 or 1e5, in three and five dimensions) and 456 s the rest,
  most of it the two reference probabilities of each quantile (1e-6 in five dimensions: the full 1e6 points).
- The arrays: forbidden (spec) the triples abseps in {default, <0, 0} x maxpts default x dim in {three, five} (6 a
  function, required tuples a seed 976 -> 970 for pmvnorm and the like); the values of the levels in the arrays light
  (abseps (0,1): 1e-3 or 1e-4; maxpts >= 1: 1 or 100). Outside the arrays (heavy_cover, no set): abseps {default, -1, 0,
  1e-6} x maxpts {default, 25000, 1e5} x dim {three, five}, 24 cases a function, the other factors at their defaults
  with corr given.
- R: the experiment rerun whole (45 min); the arrays' other functions gave the same values (873 cases). 11 of the 48
  heavy quantiles hit the 30 s limit: the heavy cases have R's limit 300 s (HEAVY_LIMIT) and were rerun alone (the
  arrays skipped with FZ_SHRINK set to an unknown function), 9 of the 11 then have values, 2 qmvt still stop (known:
  Q_STOPS); the other 85 heavy cases identical; the experiment's output is the arrays' cases of the whole run and the
  heavy cases of that run (the same order and R).
- New kinds of the new rows (4, pmvt, seeds 1351012, -13, -15): far in the upper tail in two dimensions. Case 1811
  (df 89651): R 3.54e-14 where the normal's probability is 1.9151e-14 (pbvnorm) and rStats.js's t 1.9318e-14 (maxpts
  1e6): NEW-misc-10, R inaccurate. Cases 1847, 2223, 2240 (maxpts 0 to 100): rStats.js's quasi-Monte Carlo misses the
  small chi factors that carry the tail and underestimates its error (3.2e-13 with 7.7e-13 for 3.94e-11; with maxpts 1e6
  3.52e-11 with 1.9e-11): NEW-misc-11, rStats.js's limitation.
- Time after: still above 120 s a file for the quantiles (qmvnorm 179 s, qmvt 277 s for the five seeds; the heavy
  cases 354 s), so split into parts (section 4).

## 3. mixed-new (decision 3 and the new kinds)

- factors/mixed.json: confintLmer and confintGlmer forbid seed (any level) with method default or profile (R stops);
  the arrays of confint rebuilt (80 -> 76 rows a seed); outside the arrays two cases (lmer method profile seed 7, glmer
  seed 7) compare the error. R rerun (32 min); the other functions' values identical (361 cases).
- New rows: 18 differences in 11 kinds and 2 stale known differences (NEW-mixed-8, -9: their rows are gone; no case
  outside the arrays has them: removed). Sorted:
  - Probe 1 (finer profile grids) and probe 2 (case 154, the ML likelihood itself): rStats.js's profile kept a random
    effect's standard deviation at 0 when it was 0 at the (ML) estimate; away from the estimate the minimum over it is
    inside. rStats.js's limits were not roots (zeta -1.654 and +-1.839 for 1.960). Fixed (src/models/mixedConfint.ts
    profileAt: tried at 0.03 to 3 times its scale and released where lower). Cases 154, 168, 186, 199, 271, 335, 427, 455,
    500 then agree with R.
  - The fix moved rStats.js's limits away from R's in cases 311, 393, 410, 467, 563, 592 (they agreed before). Probe 3
    (the likelihood itself for lmer; offset refits for glmer, devFunOnly is refused by the experiment check): rStats.js's
    new limits are roots (|zeta| within 5e-8), R's are not (1.651 for 1.960, 1.542 for 1.645 ...): NEW-mixed-11, R
    inaccurate (592 not checked: lme4's offset refits fail).
  - Case 155: the profile of sigma reached sigma 0 (theta 0/0, an uncaught RangeError): sigma's lower boundary has an
    infinite deviance; profileLimit brackets the limit there. Then 0.058466 = R's at the finer grid.
  - Case 197 (probe 4): the ML criterion has two minima (46.64 at theta 0, 36.79 near 74.5); lme4's and rStats.js's ML
    fits stop at 0, R's profile of the REML fit is around the inner one. rStats.js's ML refit for the profile now starts
    from the REML estimate too (src/models/lmer.ts extraStart, internal); then rStats.js's limits are R's.
  - Cases 142, 240, 266 (level 0.5; probes 1 and 5): R's spline through its default grid; finer grids move R's limits to
    rStats.js's: D0672 (PROFILE_GRID).
  - Cases 172, 329: D0988 (the criterion decreases without bound, 5 rows): the known difference of bootMer extended to
    confint.lmer.
  - Case 174 (bootstrap, 6 rows): the criterion decreases toward a limit as theta grows (no minimum); rStats.js's refits
    fail where lme4's stop at sd/sigma near 6500: NEW-mixed-12 (D0988's kind).
  - Case 434 (Wald, glmer nAGQ 1, 2.4e-6 relative): lme4's finite-difference Hessian (probe 5 P2): D0555.
- Probe 1 was stopped after an hour in case 197 (its finer grids of an x near 4e-6 took longer than the rest); probe 5
  is its remainder (240, 266 and its P2).
- Time: rStats.js's profile of case 460 (glmer cbind, nAGQ 5, R stops on a lower deviance) takes 50 s alone: with the
  other glmer profiles with nAGQ > 1 where R stops and the cases outside the arrays in the part heavy.

## 4. Parts (FuzzPart, test/helpers/fuzz.ts)

checkFuzz takes an optional part (a selection of the cases; the summary named <experiment>.<part>); checkFuzzPart
compares one part with the known differences of its functions, each checked for staleness in one part only (its owner;
elsewhere optional); checkFuzzParts (in the first test file of the experiment) checks that every case is in exactly one
part, every part has a case, and every known difference's owner has its function. The owners: the first part of the
function, except NEW-mixed-2 (heavy): a run of every part with all its known differences checked showed where each
occurs.

- misc: arrays (the univariate functions, pbvnorm, pmvnorm, pmvt), qmvnorm by seeds (1351011-12, 1351013-14, 1351015),
  qmvt by seed (5), heavy by function and dimension (heavy-p; qmvnorm and qmvt in three dimensions, in five with
  maxpts at its default, in five with 25000 and 1e5): 16 files.
- mixed-new: main (bootMer, confint.lmer, simulate), glmer (confint.glmer), heavy (outside the arrays, the glmer
  profiles with nAGQ > 1 where R stops): 3 files.
