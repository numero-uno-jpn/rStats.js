# 1.35.1 P3u: the tests area's group C (ROC, survival, meta-analysis, network meta-analysis) on covering arrays

The log of the work of 2026-12-05 (base 49f47b6c), in order, the misses included (briefs/check-1.35.1.ja.md; the report
briefs/check-1.35.1/p3u-done.ja.md). R runs from standard input (`cat experiments/fuzz1351-lib.R experiments/<file>.R |
docker run -i ... Rscript --vanilla -`), containers named `p3u-*`. Another agent (p3t) works on the same tree (free1way,
omega, group B); its files are not touched.

## 1. ROC: pROC (fuzz1351-tests-Croc)

- The factors of auc, ciAuc, coords, varRoc, covRoc, roc and powerRocTest edited in factors/tests.json: the axes of the
  roc experiment (no single, no largeN in the arrays), bootN as ">=1" (100) and the error levels 0 and < 0, the strings
  of focus/method/bestMethod as error levels; roc's controls and cases given together; powerRocTest without input axes,
  its numeric levels per meaning (auc in (0, 1), sizes >= 1 and (0, 1), sigLevel with a level "null" (solved),
  correlations rn/ra with 0 and < 0, FPR limits in [0, 1)), and the pairs of keys of different forms (auc / the curves'
  options / the list's parameters / the sizes) forbidden with their reasons (pROC's help: the three forms).
- The experiment: seeds 1351701 to 1351703, roc 14-15, auc 11-14, ci.auc 20-22, coords 15-17, var 40, cov 41,
  power.roc.test 126-131 per seed, and one largeN case per function with input axes (827 cases; R about 6 minutes,
  the bootstraps of 2000 by default).
- First comparison: 34 kinds (19 / 9 / 6 per seed). roc, coords (all, best, values) and auc agree everywhere apart from
  the invalid strings; ci.auc and DeLong's var and cov too.
- powerRocTest, rStats.js's errors (fixed, test/check1351Fixes-p3u.test.ts):
  1. `correct: true` without `partialAuc` on two curves threw "Cannot compute power with corrected partial AUCs"; pROC
     computes the power of the full AUCs (case 462, power 0.0573). Now refused only with a partial AUC.
  2. One curve with a corrected partial AUC: pROC refuses it ("Cannot compute power with corrected partial AUCs", cases
     454, 486, 489, ...); rStats.js returned the power of the full AUC. Now refused.
  3. `sigLevel: null` without the sizes (number and list forms): pROC "'sig.level' or 'ncases' and 'ncontrols' must be
     provided." (case 787); rStats.js computed the sizes at 0.05. Now an error.
- varRoc's warning "NA value(s) produced during bootstrap were ignored." lacked pROC's count ("8 NA value(s) ...", case
  195; ci.auc's has no count in pROC, oracle/roc-behaviour.md, so only var changed; cov had no case).
- Experiment check1351-p3u-powboot1 (power.roc.test of two curves with the bootstrap, against var/cov in several
  orders): pROC's power is NaN ("NaNs produced" in sqrt(v0) and sqrt(va)) and its next uniform equals that after one
  var() bootstrap of the first curve: it draws one bootstrap only. Every two-curve bootstrap case differs (9);
  NEW-Croc-1, the predicate checks that R's next uniform is the one after varRoc of the first curve. Not resolved
  further (what pROC computes for the variances is not in its output).
- Experiment check1351-p3u-covna1 (case 413, 326, 390): with a missing value in one predictor, pROC's cov of the two
  curves is "incompatible dimensions", "subscript out of bounds" or a value on unpaired curves (413: 1.6835e-4); on the
  complete cases R gives 1.1185e-4, rStats.js's value (it pairs on the complete observations as roc.test):
  NEW-Croc-2. Case 390 (boot.n = 0, no partial AUC): R NA, because pROC switches to the bootstrap for curves of
  different directions (as its roc.test, D0501), and boot.n = 0 then gives NA.
- Obuchowski's var (D0890): pROC's recorded cov(r, r, "obuchowski") was NaN in every case (not usable); the predicate
  instead checks that R's var is rStats.js's without the A-B term f g A B / m (binormalFit, binormalFg of
  src/htest/rocVar.ts), uncorrected. Every Obuchowski var case with a value matches it to 1e-9.
- Experiment check1351-p3u-covobu1 (case 394): pROC's Obuchowski cov of two partial AUCs is NaN with and without the
  correction (var gives values): UNRESOLVED-Croc-3.
- power.roc.test with a list: the A-B term (D0890) explains every case with all four FPR limits or none (the predicate
  recomputes the formula without the term). With some but not all of them given (pROC's help: all four must be set)
  13 cases fit no rule tried (rStats.js's 0/1 defaults, "all or none", "per curve", tried on the recorded values in a
  script, not in R): UNRESOLVED-Croc-2.
- The rest: D0890 (sig.level outside (0, 1) or NaN in R, an error in rStats.js; the bootstrap by default for partial
  curves where pROC stops with DeLong; the Obuchowski variances of two curves, checked by the formula without the
  term), D0501 (two controls and cases, McClish below the diagonal, a non-stratified resample without controls),
  NEW-Croc-3 (an invalid focus or bestMethod is an error also where it is not used).
- After: KNOWN outside 0 / 0 / 0 per seed; the test 1.9 s.

## 2. Time-dependent ROC: timeROC (fuzz1351-tests-Ctdroc)

- Factors edited: times (single / several; its default, missing, an error level), cause (default / 1 / 2; the default
  passes cause = 1 to R, which has none), level, nSim (>= 1 as 300, 0 and < 0 errors); the marker axes; extra factors
  cr (competing risks) and timeTies. Seeds 1351711 to 1351713 (292 cases with largeN; R about 4 minutes).
- First run: the output had lines printed by the Cox weights ("X matrix deemed to be singular"): the calls wrapped in
  capture.output and run again.
- Test-side mistakes found on the way: other_markers (camelOptions keeps the underscore), FP recorded as the string of
  its level, R's TP and FP of a single NA with ROC = FALSE, R's confint limits rounded to 2 decimals of a percent
  (compared rounded; src/htest/timeROC.ts says so).
- rStats.js's error (fixed): timeROCAucCurve and timeROCAucDiff drew definition (i) of the AUC by default; R's
  plotAUCcurve and plotAUCcurveDiff have FP = 2 (their help). Case 239: R's AUC 0.8097 at the first time, rStats.js
  0.8229 (AUC_1). Default now 2 (TSDoc).
- Experiment check1351-p3u-aalen1 (case 73, Aalen weights, marker of 1e-300): R's survProb is the raw proportion of
  subjects beyond t; with the marker times 1e300 R's values change (cumInc 0.3288 instead of 0.3167): R's Aalen weights
  depend on the scale of the marker, which the model should not. rStats.js's values are close to R's at scale 1e300 but
  not equal: UNRESOLVED-Ctd-1 (with the Cox weights' failures, D0793).
- The rest: D0788 (tied times: only the iid fields differ, the predicate compares the fields), D0793 (R's "incorrect
  number of dimensions"), NEW-Ctd-3 (otherMarkers with marginal weights, nSim <= 0: errors in rStats.js), NEW-Ctd-4
  (a constant marker: standard errors 0 up to rounding, C.alpha noise in both), UNRESOLVED-Ctd-2 (4 or 5 subjects
  with a missing or constant marker or no event of cause 1; not examined).
- After: KNOWN outside 0 / 0 / 0; the test 1.1 s.

## 3. Survival: clogit, cuminc, timepoints, predict.crr, survSplit, tmerge, bland.altman.stats (fuzz1351-tests-Csurv)

- Seeds 1351721 to 1351723 (385 cases; R about 1 minute). The first output had cmprsk's printed line "1 cases omitted
  due to missing values" before the JSON (it broke scripts/fuzz-coverage.mjs --from-experiments for everyone for a few
  minutes: replaced by a placeholder at once, then the experiment run again with the printing captured and recorded as
  `printed`, compared as a warning of rStats.js).
- rStats.js's error (fixed): tmerge's first call with tstart and no tstop: survival stops ("argument \"tstop\" is
  missing, with no default", 18 cases); rStats.js took the event times as the stops. Now the same error. The machine
  groups of tmerge became [tstart, tstop] (factors/tests.json updated).
- Not finished (the test is skipped): about 110 differing cases. Seen so far, not yet examined:
  clogit with a missing covariate (rStats.js refuses, R drops the row), R's summary rounding logtest/waldtest/sctest to
  2 digits, a constant covariate (R drops it: df 1 against 2), method exact at 1e±300 (R "NA/NaN/Inf in foreign
  function call"), iter.max < 0 (R refuses, rStats.js runs); survSplit with end/event names given for plain Surv
  variables (R adds the new columns beside time and status, rStats.js does not: its TSDoc says the names are used only
  for non-plain variables), R's cut points at an offset of 1e8 (R splits at 100000008 for a cut of 100000008.8),
  the episode of a missing time (R 2, not imitated: test/survival126.test.ts); tmerge's cumtdc with tdcstart (R adds
  tdcstart to the sum?), na.rm with NA values; cuminc's Gray test stat -1 (R) against NaN with cencode 9 and strata,
  a curve with a stratum (R 38 points against 4); timepoints' warning of omitted cases and one case of 1e-1;
  predict.crr at 1e-2 and R's "collapsing to unique 'x' values"; bland.altman.stats at 1e300 (R Inf and NaN).
