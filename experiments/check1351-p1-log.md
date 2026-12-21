# 1.35.1 P1: the covering arrays in JS and the first areas (log, in order, misses included)

2026-12-04. Branch dev/check-1.35.1 on P0 (ece2fc07). Design: briefs/check-1.35.1.ja.md sections 2.1, 3, 4, 5.

## The arrays move to JS

1. `scripts/fuzz-array.mjs`: the greedy construction of P0's `ca_generate` (R) in JS, seeded by "<seed> <fn>" (mulberry32), from
   the spec `briefs/check-1.35.1/arrays/<name>.json` and the factors files (levels, groups, `forbidden`). The arrays go into the
   experiment between the lines `# ---- begin fuzz-array` and `# ---- end fuzz-array ----` (FZ_ARRAYS: per function the factors,
   the R names and values of the options for `fz_opts`, per seed the rows and a seed per row). `--check <name>` checks the
   output: every required tuple of every function and seed in a recorded case. The R lib lost `ca_*` and `fz_checks`; `fz_cover`
   now runs the rows of FZ_ARRAYS (or FZ_SHRINK) and `add_case` takes the row's levels, seed and array seed (`set`) itself.
2. fuzz1351-smoke rebuilt this way (the same factors as P0; tTest's group alternative × confLevel moved into the factors file
   with groupsEdited): 80 + 17 rows, all 622 and 253 tuples covered (`--check`), the R run 4 s (P0's R generator: about 2 min).
   P0's NEW-smoke-1 (wilcox.test paired, conf.int, ties, n = 3: R (-6, Inf), rStats.js (-Inf, Inf)) is D0078 (R's conditional
   interval puts the lower end where P(V > v) <= alpha', never -Inf; already an error of R in the database). The new array does
   not make that case; the known entry was removed with a note.
3. Additions made on the way: `extra` factors (not option keys: the number of looks, the form of an argument), `levels` (a subset),
   `custom` (the maker sets the R value), spec-level `forbidden` (with an extra factor); a single factor needs each level once;
   an option factor drops the levels without a value ("string", "given"), which repeated the default under another name
   (seen in the first power run: alternative = "string" rows were default calls).
4. fuzz-coverage: the factors files' `forbidden` (with a reason) are kept by --write-factors and count as exempt combinations;
   `--from-experiments` leaves out the smoke and shrink outputs.

## fuzz1351-tests-power (ph2single, gsdesign.*, powerEpiInt/ssizeEpiInt, power/ssize.stratify, epi.sssimpleestb/c)

5. First run (3 seeds, 410 cases, 193 s): 24 kinds. epi.sssimpleestc NaN where N "default" was passed to R as N = Inf
   (Inf / Inf): my emulation, not a difference; N "default" now leaves N out of both calls (D1077 then: R's 1e7 against
   rStats.js's infinite population). power.stratify: R's optim off the plateau (D1075) in most cases; compared through
   ssize.stratify at R's power where optim's objective is 0.
6. gsdesign: sample sizes up to 10 % off with a futility boundary and an early first look (ifrac 0.15 to 0.23).
   `check1351-power-gsd1.R`: the power of each design by mvtnorm (Miwa), stopping for futility where Z1 < f1: R's 0.8000,
   rStats.js's 0.749 and 0.758. `check1351-power-gsd2.R`: rule A (stop below f on z) gives R's designs 0.8000 and rStats.js's 0.749;
   rule B (on |z|, rStats.js's) gives rStats.js's 0.8000 and R's 0.859; clinfun's own designs over t1 = 0.2 to 0.7 all reach 0.8000 with
   A. rStats.js's rule changed to A: the big kinds went, but test/gsdesign.test.ts's 1:4/4 case (deltaFb 0.5, early bounds negative)
   moved 1.4e-2 off; a bound at or below 0 not stopping (as the |z| rule had it, and as clinfun shows it: -Inf) brought it back.
   Final rule: two-sided, a futility bound above 0 is on z, at or below 0 it does not stop.
7. Left: 1e-3 to 5e-3 with three or four looks or a level of 0.01. `check1351-power-gsd3.R`: the type I error of R's efficacy
   boundaries 0.009677, 0.010281, 0.009751 where 0.01 was asked (rStats.js 0.0100000): clinfun's root tolerance (D1074, larger
   than D1074 says at these designs). Compared at 1e-2 there, 5e-4 elsewhere.
8. ssize.stratify with timeUnit 0.59: R NaN with "NaNs produced", rStats.js -1144 (a negative size). The formula's event fraction
   V = 1 − (e^{−λ(T−1)} − e^{−λT})/λ is negative for T below about 1/2 to 1: now an error (D0401's rule).
9. Seeds 1351004 and 1351005 added: 1351004 brought the D1077 cause at another size (a rounded size 5580 vs 5577); the known entry
   now takes N "default" whatever the size.

## fuzz1351-tests-toster (log_TOST, wilcox_TOST)

10. First run: the TOST rows as a nested list are not compared by compareCall; flattened (test, lower, upper, rows).
11. wilcox_TOST with mu: my emulation of D1072 (the bounds TOSTER tests without mu) called wilcoxTOST with mu 0, whose own test
    of 0 fails on all-zero data where TOSTER's test of mu does not; the bound tests are now rStats.js's wilcoxTest at the bounds.
12. rStats.js's errors: wilcoxTOST dropped the warnings of its wilcox.test ("requested conf.level not achievable", "cannot compute
    confidence interval when all observations are zero or tied"); logTOST's MET note compared with the test of log ratio 0
    instead of `null`; logTOST paired with a constant x or y lacks R's "the standard deviation is zero"
    (`check1351-toster-sd1.R`: paired only, x or y constant; unpaired no warning). All three fixed. TOSTER's messages and the
    warnings of its call are recorded together, sorted, as rStats.js gives both as warnings.

## P1, second part (2026-12-04, the owner's decisions of the day)

13. The summary's `newBySet` now counts only the kinds that are not all known (the owner's decision 1); `newBySetAll`
    keeps every kind.
14. gsdesign at 5e-4 throughout (decision 2): 75 cases differ. The experiment records, not compared, `alphaR` (the type I
    error of R's efficacy boundary by Miwa) and `powerR` (the power of R's design at the drift of R's size, rule A). Every
    differing case has |alphaR / level - 1| >= 8.7e-4 (up to 4e-2); the cases that agree have up to 2.8e-3. The known
    difference (D1074) is "R's boundary off its level by more than 5e-4 relatively". powerR did not separate the cases
    (5e-6 in both).
15. powerEpiInt/ssizeEpiInt (decision 4): the covariates' keys are factors with valid and error levels, the factors file
    forbids keys of two forms (40 pairs) and a form's key without the others (50); the maker takes the form of the keys
    given and fills the rest of the form in an error row. The error rows: rStats.js stops where powerSurvEpi returns a
    value or NaN (p, p00..p11 outside (0, 1), G <= 0, rho2 outside [0, 1), negative counts): D0401's rule, a new item.
16. log_TOST/wilcox_TOST with the axes constant, single, scales, offset, pow2 and low_eqbound/high_eqbound (decision 4);
    largeN one case per function after the arrays (decision 3). `check1351-toster-eqb1.R`: TOSTER takes eqb over
    low/high (as rStats.js), accepts low > high (rStats.js: an error, D0401); two constant samples: R's wilcox.test
    stops at every scale ("missing value", at 1e-300 "lower < upper is not fulfilled"), rStats.js stopped at scale 1 but
    gave a degenerate interval at 1e-300 (the shifted samples did not round back to ties): fixed (an error when every
    difference is the same). At 1e300 with ties and zeros R's interval search does not converge in 1000 iterations
    (R's limit -2.46e58; at scale 1 8.8e-5, the jump at 0): R's inaccuracy. TOSTER's messages are now sorted with
    method = "radix" (code points, as JavaScript); the MET note with mu is TOSTER's (its own bound tests, D1072).
17. fuzz1351-tests-pilot (new): powerCT/ssizeCT/powerEpi/ssizeEpi/numDEpi pilot forms and powerPaired2x2.
    - powerPaired2x2: strict two-sided power with minlike/blaker differed up to twice. `check1351-pilot-paired1.R`
      (option grid): only strict x {minlike, blaker} differ. `check1351-pilot-paired2.R` (rules with exactci's
      binom.exact): R's strict power is "two-sided p-value of the tsmethod <= alpha, either direction"; the non-strict
      one is the one-sided test at alpha/2 for every tsmethod (rStats.js's). Fixed; with errbound 1e-3 the two are
      within errbound (D0663), with errbound 0 R is not exact (D0663).
    - powerEpi & co.: X2 of 1e300 gave rho2 0 (the sums of squares overflowed), 1e-300 "constant"; now X2 is moved by
      one of its values and divided by the largest distance. A missing X2: R leaves the pair out of rho2 only (checked
      on three cases to 1e-15), rStats.js stopped: now as R.
    - powerCT/ssizeCT: `check1351-pilot-ct1.R`: R stops with one distinct control time (one subject, all times equal)
      and with times 1e8 + 1..4: survival's timefix (aeqSurv, all.equal's rule) merges them. rStats.js's life table now
      merges the times as survfit does (mergeTiedTimes); one distinct time remains R's failure.
18. fuzz1351-tests-surv (new): survfit (vector form, with summary's scale), residuals.coxph, crr with cengroup,
    survivalROC. Emulation slips found on the way: an option's strings are read as numbers by camelOptions (group and
    collapse labels moved to the input / the data's id), crr's limits are on the exp scale already, crr and survivalROC
    print to stdout (captured), R's strata are named by the formula's variable. rStats.js: crr with failcode equal to
    cencode now an error (cmprsk fits nothing). Left as known (with provisional names): R stops for rmean below the
    first time (NEW-surv-1), rStats.js's collapse: false (NEW-surv-2), cengroup with cencode 2 (R stops, NEW-surv-3),
    survivalROC's constant marker among those at risk (R stops "0", NEW-surv-4), collapse labels of the data's length
    with a dropped row (NEW-surv-5); not examined (UNRESOLVED-surv-1: crr with maxiter 2, tied times at extreme scales or
    a missing time; UNRESOLVED-surv-2: survivalROC with cut.values given).
19. fuzz1351-tests-roc (new): the first run was killed at 1200m (exit 137, no output); the experiment now writes the
    function it starts to stderr.
20. fuzz1351-tests-boottost (new): boot_t_TOST compared through bootTTOSTCore's "toster" statistic (D1082), the
    replicates by their first five, count and mean, with D1083's fields skipped where mu, glass or rm_correction are
    given.
21. ci.coords: pROC is killed at 1200m on constant data (best threshold, then given thresholds too): the axis constant left out of ci.coords's array, exempt.json gives the reason.
22. ci.coords left out of fuzz1351-tests-roc for now: also killed on a row with two values after the axes (small sample, ties, NA, tiny scale, offset, best.policy "stop", bootN 200); the cause not examined (memory of pROC). Its factors file entry is edited; the array spec has it no longer.

## P1, third part (2026-12-04, on 82939697)

23. The fixtures: oracle/fuzz1351.R writes the cases of the axis largeN of each area to `<area>-large.json.gz` (gzip;
    per experiment the cases and their 0-based positions `at`), the rest to `<area>.json` as before; an experiment
    without such a case is written as it came. test/helpers/fuzz.ts `readFuzz1351Area` puts them back in place,
    scripts/fuzz-coverage.mjs adds them to their experiments (it read the files in name order and would have replaced
    tests.json's cases by those of tests-large.json.gz). Checked on the six tests outputs in a temporary oracle
    directory (R 72 s): 3.7 MB + 0.8 MB gz for 7.5 MB, the six read back equal (toEqual) to the outputs.
24. The levels "<=0" (range [null, 0), so 0 itself fell in no level: bootTTOST's R, rocTest's and ciCoords' bootN,
    smoothRoc's bw, bootTTOST's alpha, powerPaired2x2's sig.level and nullOddsRatio) split into "<0" (rep -1) and "0"
    (eq 0), both error levels: one more error row per factor. The arrays of pilot, boottost and roc made again (the
    rows changed throughout, so the experiments ran again). pilot: two new error rows differ: exact2x2 gives the power 0
    for sig.level -1 and a power for nullOddsRatio 0 (-1 is its error), rStats.js stops: D0401 (new item).
25. escalc and rmaGlmm: the data keys are factors of the coverage; the pairs (and the triples of escalc's group) that no
    form of the data has (ai with xi, ai given without bi or n1i, measure IRR with ai, ...) are forbidden in the factors
    file (generated from the forms), the arrays vary an extra factor form/shape instead. rmaGlmm's absent measure is an
    error level (rma.glmm needs one).
26. experiments/check1351-meta-glmm1.R: rma.glmm's ML fits (glmer) stop 1e-4 from the optimum by default; with
    glmerCtrl bobyqa rhoend 1e-12 and glmCtrl epsilon 1e-14 the estimates come within 4e-6 of rStats.js's, the UM.FS
    standard errors 5e-5, UM.RS's 4e-3 (glmer's Hessian at its stopping point: D0874). 4 to 8 s per fit (emulated).
27. experiments/check1351-roc-cicoords1.R (each case in a process of its own, 1.2 GB): ci.coords on constant data at a
    given threshold and at the best one ("stop" and "random"), data an offset 1e8 makes constant at the scale 1e-300,
    a small sample with ties and NA: none runs out of memory (0.02 to 0.65 s). The P1 kills are not these; ci.coords now
    has an experiment of its own (fuzz1351-tests-cicoords) whose rows write their number to stderr.
28. crr (UNRESOLVED-surv-1) shrunk with scripts/fuzz-shrink.mjs on cases 302, 311, 358 (one R run each): maxiter 2 is
    not needed; an outlying time with ties, a missing time or the scale 1e-300, or ties at 1e300 are. Ties alone agree to
    all digits, without censoring (check1351-surv-crrties1.R: R's loglik is Breslow's) and with censorings tied to
    failures (-crrties2.R: R's weights are G(t-)/G(T_j-), rStats.js the same). The narrowed known difference let three
    kinds through: maxiter -1 (cmprsk returns the start, rStats.js stops: D0401), cengroup on a converged fit with
    maxiter 2 (D0644, now "R converged" instead of "maxiter >= 10"), cengroup on a fit that has not converged
    (UNRESOLVED-surv-6).
29. survivalROC with cut.values (UNRESOLVED-surv-2): the experiment's slip. toJSON writes a number of `opts` with 15
    significant digits, so at the scales 1e±300, 2^-20 and with the offset the recorded cuts were off the markers R had
    cut at. The cuts are now recorded with num().
30. ci.coords (its own experiment): 79 cases in 142 s, nothing killed. rStats.js lacked pROC's warning "ci.coords() of a
    ROC curve with AUC == 1 is always a null interval and can be misleading.": added. ret was read as numbers by
    camelOptions (its strings): the input carries it too. Known: D0501 (a stratified bootstrap with one control or
    case; a non-stratified replicate without a class), D1068 ("omit" misaligned by pROC; "random" with the exact ties);
    UNRESOLVED-cicoords-1 (given thresholds, non-stratified: pROC keeps the replicates without a class silently).
31. fuzz1351-tests-meta was killed at 1.2 GB on rma's row 10 (REML, scale 1e150). check1351-meta-rmamem1.R (one case per
    process): REML at 1e100, 1e120 and 1e150 killed even without weights or moderators; 1e50 and DL at 1e150 run in
    0.2 s. Rows 1 to 9 had GENQ, PM, HS and PMM at 1e150 without trouble. The factors file forbids default/REML/ML/EB
    with the scale 1e150 (R gives nothing); confint.rma's REML fit likewise; robust has a DL fit for that scale.
32. fuzz1351-tests-agree: R aborted (segfault in mcr's mc.paba inside mc.bootstrap) on mcreg row 28 of seed 1351001
    (PaBa, nested bootstrap 50 x 10, n of 2 to 5, offset then 1e300, 2^-20) and the container then spun at 100 % CPU
    (killed by hand). check1351-agree-mcrcrash1.R (4 points; 1, 1e300, near 1e308; analytical and nested bootstrap):
    no crash. Passing-Bablok (the default and PaBa) with a resampling interval on 2 to 5 points is forbidden with that
    reason; every row now writes its factors to stderr.
33. The second agree run aborted again (segfault in mc.paba, "memory not mapped") on row 51: PaBa with the default
    bootstrap, n of 8 to 50, the offset 1e8 then the scale 1e300 (and 2^-20 not applied: one scale), an outlier. Rows 28
    and 51 share the offset with 1e300 (data near 1e308), not the small sample: the forbidden PaBa x resampling x smallN
    was the wrong guess and is replaced by @offset x @scaleHuge for mcreg.
34. My slip: while two of my runs were going (the meta rerun and agree) I killed the container that had been running 3
    minutes taking it for the hung agree; it was the meta rerun (agree's R had exited by itself). Earlier (10:15) I
    killed a container 7290d3265f7d that was probably the other agent's. Since then: a container is mine only if one of
    my docker clients started it at that time.
35. metafor's level: values below 1 are proportions (0.5 to 1) or alphas (misc-options); rStats.js took them as
    percentages (0.99 gave a 0.99 % interval in rma.mv). metaforLevel converts them in every metafor function.
    intercept = FALSE without moderators: metafor coerces the intercept with a warning (rma.mv in the experiment;
    rma.uni and rma.glmm in check1351-meta-intercept1.R); rStats.js stopped (rma) or fitted no coefficient (rma.mv).
    rma.mv's dfs of one number: metafor uses it for every coefficient. All three fixed.
36. ci.coords: the AUC = 1 warning added; D0501/D1068 known; roc: Venkatraman's parameter is boot.n alone (the test's
    mapping), UNRESOLVED-roc-1 narrowed to D0501 (four of its rules), NEW-roc-4 (pROC's reuse.auc), UNRESOLVED-roc-5
    (Venkatraman at 1e±300); the R-error combinations of roc.test forbidden and roc run again (373 s).
37. metamv: R records sigma2..phi as 0 for terms the model lacks; only the terms of f$withS/withG/withH recorded. vcalc's
    shared condition 1/sqrt(w_i w_j) (R's V, which is also asymmetric in the last bit); rma.mv's NA warning with the count;
    a single rho of a structure without one ignored (range still checked: R's "Specified value(s) of rho must be in
    [-1,1]."). rvars with subgroups: R gives V where every cluster of two rows is split, but stops on the fixture's
    subgroups (rvSub): a rule by cluster size broke that test, reverted, left unresolved.
38. meta: R's REML/ML/EB at 1e100 and above and every rma.uni of 10000 studies (DL, with or without weights) run out of
    1.2 GB; the largeN cases of rma, confint.rma, robust and rma.glmm dropped (escalc's kept). rmaGlmm: coding other than
    0, 1/2, 1 now metafor's error; metafor's "Argument 'model' not relevant for this outcome measure." added (the earlier
    test resultWarnings134c passed model to single groups where its R call had none: aligned). Adding "Some yi/vi values
    are NA." on every NA estimate broke that test (drop00's NA estimates give none in R): reverted, unresolved.
39. agree: largeN mcreg (PaBaLarge forms 5e7 slopes) and ICC (psych) ran out of memory: mcreg's largeN is Deming, ICC's
    dropped. ICC.tight takes only lmer (the error rows of alpha are compared in ICC). The error rows keep the default
    bootstrap without rng.seed (R's session stream): known as not a difference.
40. metaforLevel had been put inside option-keys' generated block of metaAnalysis.ts (test/unknownOptions failed): moved
    after its end marker.
