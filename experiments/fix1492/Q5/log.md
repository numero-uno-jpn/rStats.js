# Block Q5 (review6 outlinrank, O1 to O8)

In order of time.

- O1: reproduced with test/fix1492-q5-boot.test.ts. Fixed in bootTTOST: a resample's standard error within `noise` is 0 (the rule of the p-values), for the pivots of both intervals and for the SDs of the standardised difference.
- O1, other bootstraps: the same gap in mcreg bootstrap-t (nested: inner estimates that agree up to rounding; LinReg: residual variance of two distinct points) and in rqSummary se = "boot" (data on a line). Fixed. rocTest bootstrap: variance() of equal replicates was 0 exactly in the probe, and D = 1e16 and Inf give the same p: left. mediate, mixedBoot, confint, ciRoc do not divide by a replicate standard error.
- mcreg BCa counts replicates below the estimate with exact comparisons: rounding ties may count differently between units. Not a standard error: left, not checked.
- O2, O4, O5: fixed. Cause 1: naNumbers leaves an array of nothing but "" (it could be labels). Cause 2: a data-frame column of nothing but "" was read as strings. Cause 3: checkNewLevels took "" beside given levels as a new level. naCells for numeric new data, blankCells for data frames. The table-driven test found the same in qcc, cusum, ewma and mqcc newdata (a chart of groups gave 0 and mqcc 3.68 for [["",""]]) and in newoffset: fixed.
- Not changed: "" in `data` of a fit or chart (not new data). A column of strings used in a call of a fit that keeps no data (betareg, multinom, polr), where "" is a value that no factor has as a level, is now missing in newdata (not tried).
- O3: fixed. Above 65536 ratios of distinct values, the ratios at the sampled ranks are found by counting and bisection; 16th, then 4th, then every step. Tied data build only the ratios of the distinct values (same steps, same results). Continuous data above the limit: estimates within 7e-5 (relative) of the old ones, inside the root's tolerance 1e-4; identical in most sets. Lognormal samples, where the coarse search finds no pair, still evaluate all 256 steps: 3 s at 8000 per group (100 s before; 1.49.1 0.1 s): open in part.
- O6, O8: fixed.
- O7: open. With the total capped at 0.02, test/fix1492-p7-tests.test.ts fails: it lets eight proportions of 0.13 (sum 1.04, rounded to two decimals) through. Contradiction with an existing test: reverted, the choice (a cap of 0.04 to 0.05 would pass it and refuse 0.55) is left to the user.
- fuzzCoverage: "fn Arima" came from forecastArima's TSDoc sentence no longer ending in "in R." (fixed in the sentence); factor groups of clm and mqcc written again; the stale clm triples entry taken out. Open: clm (160 triples) and mqcc (11) have uncovered triples that need new comparisons with R; not added to todo.json, so "leaves no triples uncovered" still fails.

## Checks
- typecheck, spec:validate, na-normalize --check, option-keys --dry-run (0 changed files): pass.
- 361 test files that call a changed function: 8342 passed, 2 failed, 1 skipped. The failures: the O7 contradiction (reverted afterwards, its file passes) and the 5 s time limit of mcreg135Edge "is fast for large data" (machine load 16; the same call takes 4.7 s with the code before and after).
- Known or open failures: specLocales (not of this block), fuzzCoverage "no triples uncovered" (clm, mqcc).
- The generated files of spec/rstats-cs were not rebuilt for the changed TSDoc of predict, bootTTOST and forecastArima.
