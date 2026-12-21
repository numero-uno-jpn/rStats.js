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

## 4. Survival, continued (P3w, 2026-12-05): the triage of fuzz1351-tests-Csurv finished

Another agent (p3w) from section 3; p3v works on the same tree (group B), its files untouched.

- survSplit, rStats.js's error (fixed): `end`, `event` and (counting form) `start` given name new variables beside the
  response's plain ones, which keep their values (R also for `end = "tstop"` given explicitly; a name of another
  column replaces it): experiment check1351-p3w-split1 (one option at a time). rStats.js's TSDoc had read the help as
  "only for non-plain variables".
- survSplit: R's event of a row with a missing time is 0 or the row's status from one call to the next of the same
  call (check1351-p3w-split2: 20 repeats); the episode of such a row is R's 2 (D0871). R also splits a row with a
  missing status (the help: copied unchanged; rStats.js follows the help; not in the arrays).
- survSplit: R merges times and cut points within rounding error first (timefix = TRUE, aeqSurv): times near 1e-300
  become one, 100000008.8 becomes 100000008 near 1e8. The predicate recomputes rStats.js on the times and cuts merged
  by mergeTiedTimes (src/models/tiedTimes.ts) and compares: every such case agrees. Kept as a difference (NEW-Csurv-3).
- clogit, rStats.js's errors (fixed): rows with a missing covariate/response/set dropped (R's na.omit; rStats.js
  refused); the tests' degrees of freedom without aliased coefficients (R 1, rStats.js 2 with a constant covariate);
  iterMax < 0 refused (R "Invalid value for iterations"); iterMax 0 without the warning (R none, iter 0).
- clogit, R's failures (check1351-p3w-clogit1, -clogit2, one factor at a time): the exact likelihood stops ("NA/NaN/Inf
  in foreign function call") with a covariate constant at 1.41 (0 and 1 work: a rounding residue of the centring) and
  at scales of 1e±200 and beyond; the approximate one's Wald test overflows at 1e-200 ("infinite argument in
  coxph.wtest"). R's Wald test drops a covariate (D0274) where the variances differ by 1e12 or underflow; D1010 for the
  constant covariate in fits that ran out. The test rounds rStats.js's Wald statistic to 2 decimals (R's summary).
- tmerge, rStats.js's errors (fixed; check1351-p3w-cumtdc1): cumtdc's sum starts at init, else tdcstart (0 when
  missing; rStats.js started at 0); a value kept missing (na.rm FALSE) makes the sum missing from there on (rStats.js
  added 0); a count (no values) starts at 0 whatever init. delay < 0 refused (R "delay option must be a number >=
  0"). A later call without operations gives data1's rows (R; rStats.js refused: ops now optional).
- tmerge, R's: cumevent counts the events at or before a subject's start (early, leading edge) in its running count,
  where the help page says they are discarded and event() ignores them (check1351-p3w-cumevent1): kept as R's error
  (NEW-Csurv-10); an empty `options = list()` in a later call after renamed tstart/tstop stops R ("id2 and y2 have
  different lengths", check1351-p3w-cumevent2; without the empty list R gives the value): NEW-Csurv-9.
- cuminc, rStats.js's error (fixed): its Kaplan-Meier curve came from survfit, which merges times within rounding
  error (1.5 apart near 1e8); cmprsk merges none (timepoints case 133 of the first run: R 0.1429, rStats.js 0.0714).
  Now the curve of the ranks of the distinct times. check1351-p3w-timepoints1 first tried a tolerance in timepoints
  (none; the probe at a cause-2 jump was mis-designed and run again at a cause-1 jump).
- crr: keeping the censoring curve unmerged too was tried and was wrong: R's predict.crr on times near 1e8 apart by
  0.1 to 15 agrees with survfit's merging (the 1.35.0 code), so crr was put back. Times of 0: R's fit differs from its
  fit with the zeros at 0.001 or 1e-9 (those agree with each other and rStats.js: check1351-p3w-crr2), NEW-Csurv-7.
  Times all within rounding (near 1e-300, or 1e8 apart by 1e-6): R stops ("missing value where TRUE/FALSE needed"),
  NEW-Csurv-8; times 1e8 apart by 1e-6 to 2e-4 with values: UNRESOLVED-Csurv-1 (check1351-p3w-crr1).
- cuminc: Gray's test -1/1 (D0643); rho < 0 with an incidence reaching 1: R stops (NEW-Csurv-4; check1351-p3w-cuminc1
  rules out the missing time and the strata). bland.altman.stats near 1e300: R's sd overflows (NEW-Csurv-5).
- The test's side: timepoints drops cmprsk's printed "cases omitted" (the experiment discards it there).
- Seeds 1351724 and 1351725 and each level alone (fz_alone; tmerge from no options and from id and ops given) added:
  795 cases (R 40 s). First new kinds per seed 13 / 6 / 5 / 4 / 3, after the triage KNOWN outside 0 on all five.
  Coverage: clogit, cuminc, survSplit, tmerge, blandAltman, timepoints, predictCrr: 0 pairs and triples open (two
  combos of two options with optionsCombined no exempted).

## 5. rmst2 (survRM2; fuzz1351-tests-Crmst, P3w)

- survRM2 is allowed by scripts/r-experiment-check.mjs (p3v added it). Factors edited: tau as default / < 0 and 0
  (errors) / given (a time inside both arms' follow-up, so the levels hold under the scale axes); axes without single
  and largeN (largeN one case apart); forbidden covariateNames without covariates. confLevel recorded as conf.level and
  passed to R as alpha = 1 - conf.level.
- Seeds 1351741 to 1351747 (14 rows each) and each level alone from no options and from covariates given (132 cases,
  R 10 s). First run: most cases with covariates were R errors, and rStats.js threw on covariateNames (the test read
  the names as numbers: keepStrings), which hid R's failures: after that fix 20 R errors with rStats.js values.
- rStats.js's error (fixed): with covariates on times near 1e8 (the offset axis alone), the censoring weights came from
  survfit, which merges times within rounding error; survRM2 does not (experiment check1351-p3w-rmst1: R's adjusted
  difference is the same on the times less 1e8 - 10, -0.2119, rStats.js gave -1.506 and on the shifted times R's
  value). Now the unmerged curve (src/models/kaplanMeierUnmerged.ts, shared with cuminc). The unadjusted curves keep
  survfit (they agree with R on the offset axis).
- rStats.js's error (fixed): times near 1e-300 with covariates: the Poisson fits stopped ("did not converge"); the
  times are now divided by a power of two below 2^-500 as above 2^500 (R's own values there are not usable: variances
  underflow, ratios stay 1).
- R's failures: every time equal with covariates ("incorrect number of dimensions"); a censoring tied with an event in
  the same arm with covariates ("invalid 'times' argument": check1351-p3w-rmst2, tau, the last status, the arms and
  each covariate alone change nothing, the ties broken by 0.01 / n give a value); near 1e8 R's glm warns of
  non-convergence where the values agree. D0635 (tau <= 0), D0638/D0639 (overflow and, new, underflow).
- After: new kinds per seed 5 / 0 / 1 / 1 / 0 / 1 / 0, KNOWN outside 0 on all seven; coverage 0 pairs open.

## 6. meta: baujat, metareg, metaprop's GLMM (fuzz1351-tests-Cmeta, P3w)

- Arrays: baujat and metareg with the input axes and extra factors (the fit's tau2 method; one or two moderators),
  metapropGlmm with its options (methodRandomCi, the four levels, the "percent" level an error in meta) and the axes
  that apply to counts (na, ties, constant, smallN, outlier: factors edited). R gets meta's tight control (D0829) and,
  for the GLMM, glmer/glm to their optimum (bobyqa rhoend 1e-12, as experiments/fuzz1351-tests-meta.R).
- First run (194 cases, R 2 min): the test's metareg call left out the warnings (rStats.js's "Redundant predictors
  dropped from the model." is R's): fixed in the test.
- metapropGlmm, rStats.js's errors (fixed): (1) statistic and p-value of the pooled proportions were tests against a
  logit of 0; meta has no null effect by default (NA), now NaN; (2) methodRandomCi "HK" was ignored: the random
  interval is now t on k - 1 (R's case: the ratio of the half-widths was qt / qnorm); (3) a study with a missing count
  was an error; now left out of the fits with metafor's two notes, TE NaN there (R); (4) levels outside (0, 1) were
  accepted (qnorm of NaN); now meta's error "Argument 'level' must be a numeric between 0 and 1." (level, level.ma,
  level.predict, level.hetstat). Not changed: the other meta functions take the levels unchecked too (not in this
  experiment's functions; a candidate).
- baujat, rStats.js's rounding (fixed): x and y now from the effects less the first one (they depend on differences
  only); effects near 1e8 apart by 1e-4 lost up to 2% in TE - TE.common, as R still does (NEW-Cmeta-7).
- R's failures: one study (baujat stops), standard errors under/overflowing, PM's tau2.max, REML's Fisher scoring near
  1e8; metareg's se.tau2 NA with redundant moderators; equal effects (slopes and contributions are rounding noise);
  GLMM: equal proportions (metafor's ML fit fails, meta falls back to the common effect; rStats.js stops), one study
  left after a missing count, R's glm and bobyqa warnings where the values agree; D0874 for the GLMM's 1e-5 to 1e-4.
- UNRESOLVED-Cmeta-1: metareg on effects near 1e294 (scaleHuge with pow2) or one study near 1e300: rStats.js's metagen
  stops ("non-positive sampling variances") where R gives values, or the reverse; not examined.
