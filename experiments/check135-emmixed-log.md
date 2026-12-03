# check135-emmixed: emmeans and the mixed models on random inputs (1.35.0)

The log of the experiments of the emmeans and mixed-models area of 1.35.0 (briefs/check-1.35.ja.md), in time order,
failed attempts included. All runs on `rstats-oracle-amd64:4.6.2` (x86_64 R 4.6.2) with `--network none`, lme4 2.0.6,
lmerTest 3.2.1, emmeans 2.0.4, pbkrtest 0.5.5, Matrix 1.7.6. Only the output of exported functions and the help pages
(printed with `print(help(topic, package = "pkg", help_type = "text"))` from scripts that pass
scripts/r-experiment-check.mjs: lmerControl, nloptwrap, predict.merMod) were looked at; no source of R or of the
packages.

## The design

- experiments/fuzz135-emmixed.R (seed 135006), the design of check135-fuzz-log.md: one case per R call,
  `{ fn, input, opts, r }`.
- The lme4 optimiser: D0542 (lmer) and D0555 (glmer) say lme4 stops 1e-9 to 1e-5 relative from the optimum in theta,
  so with lme4's default stopping rules every lmer case would differ beyond the tolerance 1e-6 and be "known". The R
  fits use lme4's default optimiser (nloptwrap's BOBYQA) with tighter stopping rules (xtol_abs 1e-12, ftol_abs 1e-14,
  xtol_rel 1e-12, ftol_rel 1e-15, maxeval 1e5; `lmerControl` and `glmerControl`), so that the comparison sees what is
  not the optimiser.
- The data are recorded as "%.15g" strings (every value rounded to at most 15 significant digits when drawn), the
  results as "%.17g".

## 1. The first runs: the time (2026-12-03)

- First run, with 2160 cases (emmeans on lm 250, contrasts 250, ...; confint 90 with Wald or profile): stopped after
  more than 8 minutes without output. A copy of the script at 1/25 of the counts, with a time stamp per section
  (in the job's temporary directory, not kept), took 1 min 50 s: per case about 0.45 s for emmeans of lm, 0.3 s for
  contrasts, 0.4 s for lmer, 0.9 s for emmeans of lmer (Kenward-Roger), 0.65 s for glmer, 1.3 s for emmeans of glmer,
  and **18 s for confint** (3 cases). The full run would have taken about 45 minutes (the area of meta-analysis was
  running at the same time).
- A second copy timed 8 confint cases: Wald 0.2 to 1.2 s; the profile 20 to 90 s a case (y ~ x + (x || S) with 41
  rows 32 s; y ~ A * x + (1 | S) + (1 | I) with 13 rows 90 s).
- The counts were cut to 1290 cases, and the profile to 10 cases of y ~ x + (1 | S) and y ~ 1 + (1 | S) (30 cases
  Wald of any formula).

## 2. The first comparison (the run of 2160 cases cut to 1100, 11 min 29 s)

- 544 of 1100 cases differed. The test's own mistakes, fixed in the test or the script:
  - `input.family` of the lm cases is JSON null, not undefined: the lm cases of joint_tests and emtrends were fitted
    as glm ("unknown family null").
  - anova of two lmer fits needs the fits of one data object (D0553): the test made a frame per fit.
  - REMLcrit is recorded NULL for ML fits (R's REMLcrit is for REML fits); lme4 names the second term of
    `(x || S)` "S.1" in VarCorr, rStats.js's group is the factor's name: the test numbers repeated groups as
    make.unique does.
  - `contrast(e, "pairwise", reverse = TRUE)`: R ignores `reverse` there (it is an argument of `pairs`, ?contrast);
    the script now calls `pairs(e, reverse = TRUE)` and the test `pairs(grid, { reverse: true })`.
  - R pads the "note" column of joint_tests ("   e"); the script records the labels with trimws.
  - lmerTest's lmer gives the Hessian's warnings when it fits ("Model may not have converged with 1 eigenvalue
    close to zero"), rStats.js with the tests (D0550): the test adds lmerSummary's warnings to the fit's.
- What remained pointed at the fit for most of the mixed cases: the script records, with every follow-up of an
  lmer fit, the fit's criterion and theta (fitinfo), so that the test can tell a difference of the fit from one of
  the follow-up. The tighter stopping rules give lme4's warning "convergence code -4 from nloptwrap:
  NLOPT_ROUNDOFF_LIMITED" in some fits: these and lme4's other convergence warnings are not compared (D0542, D0556).
- Probe 1 (experiments/check135-emmixed-probe1.R, the data of cases 25, 133 and 557 written in):
  - weights(ref_grid(fit, at = list(x = c(4.174, 5.668)))) are the factor frequencies repeated for each value of x
    (also for values not in the data); yet R's emmeans with weights = "proportional" is 11.9513 for a1, which is
    the average with a1's own frequencies of B ("cells"), where rStats.js gives 11.8771 (the marginal frequencies of
    B). Not settled by probe 1: probe 2.
  - Scheffe with a non-estimable row (case 133): R's critical value 4.68368 for every row = sqrt(5 F(0.95; 5, 6))
    (R says "rank (varies)"); the 14 estimable differences of 5 estimable means have rank 4 (rStats.js's 4.2585).
    (The probe's r4 and r5 came out NA: it took df from the first row, which is NA; computed by hand.)
  - lmer(y ~ x + (x || S)) (case 557): lme4's REML criterion at its theta (1.0317, 0.3003) is 119.83301; at
    rStats.js's theta (0, 0.11652), evaluated by lme4 itself (a fit started there with maxeval = 1, which stayed
    there), 119.92711, rStats.js's own value. rStats.js stops on the boundary above the minimum: BUG-emmixed-15.
    (`lmer(devFunOnly = TRUE)` was refused by r-experiment-check; the maxeval = 1 fit replaced it.)

## 3. The runs with the fit's criterion recorded (1013 cases, then 985)

- Run of 1013 cases (the regrid() cases added; the follow-ups of lmer with fitinfo): 9 min 56 s. The triage in
  the test sorted the differences by conditions on the case: which fields differ (`differing`, `onlyIn`), R's
  annotations against rStats.js's (`mesgDiff`), rStats.js's lmer criterion against R's (`jsBetter`: below by
  more than 1e-8 relative; `jsWorse`; `boundary`: the same criterion, theta exactly 0 in rStats.js where R's is
  not; `thetaGap`: theta 1e-7 to 1e-5 apart at the same criterion), glmer's -2 logLik against R's.
- The emmeans of glmer recorded no likelihood, so a fit at theta (0.0016, ...) in rStats.js against lme4's
  (0.997, ...) (case 1004) could not be judged: the script records logLik there too (the cases unchanged, the
  same seed). With it, rStats.js's -2 logLik is the same or lower in every differing case (D0555).
- That run took 12 min 13 s (the machine shared with another area's run): the counts of the last sections were
  cut (profile confint 8 to 5, emmeans of lmer 50 to 45, its contrasts 40 to 35, glmer 70 to 60, emmeans of glmer
  20 to 15): 985 cases, 8 min 31 s. The cases after the confint section were drawn anew; the conditions of the
  test sorted them without change but for the joint tests (below) and case 567 (the local minimum of probe 1, now
  case 567).
- Probe 2 (experiments/check135-emmixed-probe2.R, the data of case 25): R's emmeans with weights = "proportional"
  equals the average with the marginal frequencies of B (rStats.js's) with x at its mean, at one value, and in the
  model without A:x at two values; only y ~ A + B + A:x at two values of x gives the average with each level's own
  frequencies (11.95130, as "cells"). Two probes did not settle why (the help pages say "proportional to the
  marginal frequencies"): NEW-emmixed-6, unresolved.
- Joint tests: R rounds F to 3 decimals and computes Chisq from the rounded F (0.052 x 2 = 0.104 for 0.10465):
  the test allows Chisq 3e-3 (df1 up to 6), F 5e-4, df2 5e-3 (D0842). With an empty cell R adds "(confounded)" and
  tests the estimable part of each term (note "e"); rStats.js leaves out the terms (BUG-emmixed-16, with D0843);
  for y ~ A * B with an empty cell R fails ("numbers of columns of arguments do not match", NEW-emmixed-8).
- The final comparison: 302 of 985 cases differ, all of them known (the counts in
  briefs/check-1.35/emmixed-done.ja.md). `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-emmixed.test.ts`
  passes.

## 4. Not settled, or seen only in an earlier run

- BUG-emmixed-14 (glmer on data separated by a level of A) and NEW-emmixed-5 (cloglog, lme4's deviance 1.1e-8
  below rStats.js's) were seen in the run of 1013 cases (glmer cases 957, 961, 993 and 923 of that run); the final
  run has no such case, so the test has no entry for them.
- BUG-emmixed-6 (lmer fails with x near 1000): case 492 of the first run (y ~ x + (1 | S), 8 rows) fits with
  x - 1000 (theta 1.0889096, R 1.0889098); the final run has 12 such cases.
