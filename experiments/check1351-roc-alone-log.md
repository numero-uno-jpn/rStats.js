# 1.35.1 small remnants: each level alone for Croc and Ctdroc — recorded and sorted (2026-12-06, session 59)

The coverage of pROC's and timeROC's functions lacked the pairs with @optionsCombined = no (p3u-done, P3w). The two
experiments now register their makers (cover(), which also calls fz_cover) and end with fz_alone for each function
(seeds 1359700 + 20 i for Croc, 1359800 + 20 i for Ctdroc). x86_64 R by standard input (Croc 729 s, Ctdroc 156 s): the
cases before are identical to the bit (827 and 292), new 212 (roc 17, auc 15, ci.auc 26, coords 16, var 24, cov 24,
power.roc.test 90) and 95 (timeROC 23, SeSpPPVNPV 21, confint 18, compare 13, plotAUCcurve 20).

## Sorting

Croc: every new case agrees with R or is of a known kind. Ctdroc: one new kind, 2 cases:
- NEW-Ctd-4's kind (degenerate): a fit time where the marker separates the cases from the controls (AUC 1 or 0) has a
  standard error of 0 up to rounding (rStats.js 5.5e-17), so the band's quantile C.alpha is a maximum over ratios with
  0/0: rounding noise in both (case 351, pow2 alone: C.alpha R 2.84, rStats.js 7.32; the intervals agree), or R stops
  where every standard error is exactly 0 (case 381, 5 subjects, AUC 0 at every time: confint and plotAUCcurve with
  conf.int, "missing values and NaN's not allowed if 'na.rm' is FALSE"; experiments/check1351-ctd-probe1.{R,txt}, the
  plain plot works). Predicate perfectAt (rStats.js's iid fit) and, without R's error, only the band and C.alpha differ.

## Coverage left (cannot be reached by rows of one option)

- timeROC and SeSpPPVNPV: cause and otherMarkers with @optionsCombined = no: the experiment always passes times, so one
  of them alone is two options (candidates for exempt.json or the forbidden combinations, P6's check of the exempt).
- var and cov: method x focus x @optionsCombined = no: focus needs partialAuc.
- powerRocTest: sigLevel "null" (77 pairs, 21 triples): the record's null cannot be told from the default (p3u-done:
  an extra factor would change the array and need R again). Not done.

Nothing fixed in rStats.js.
