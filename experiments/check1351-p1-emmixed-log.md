# 1.35.1 P1: emmeans and the mixed models (log, in order, misses included)

2026-12-04. Branch dev/check-1.35.1 on 82939697. Design: briefs/check-1.35.1.ja.md sections 2.1, 3, 4, 5; the tools as
briefs/check-1.35.1/p1-done.ja.md. A second agent works on the tests area in the same tree at the same time.

## The two experiments

1. `fuzz1351-emmeans-new` (9 functions): summary/confint/test of a grid with bias.adjust and sigma (the model as an extra
   factor: log, sqrt and identity lm, logit and probit glm, poisson, Gamma(log), lmer and glmer), emmeans and emtrends
   with two-sided formulas, adjust, sigma, bias.adjust, regrid and counterfactuals, ref_grid with mult.levs (a two- or
   four-column response) and counterfactuals, joint_tests with showconf on fits with one or two empty cells,
   regrid with bias.adjust and sigma (then pairs), plot(comparisons = TRUE, plotit = FALSE) (R's adjust is
   emmPlotData's comparisonAdjust, its int.adjust emmPlotData's adjust). The axes act on the covariate x (ties,
   constant, offset, 1e±300, 2^-20), on the responses (one row missing, one far out) and on n (6 or 8 rows).
   Forbidden (spec): mult.levs without a multivariate response, counterfactuals with one, two counterfactual factors
   without B in the model, the logit regrid of means that are not probabilities, mult.levs with counterfactuals.
2. `fuzz1351-mixed-new` (6 functions): bootMer of lmer (4 formulas, REML and ML) and glmer (binary, cbind, poisson)
   fits with nsim, seed, use.u and re.form; confint of lmer and glmer fits with method, level, nsim, boot.type, seed,
   parm, signames (glmer also nAGQ 5: the profile of 1.35.0); simulate of both with newdata (a new level of S and of
   I among the rows), allow.new.levels, newparams (theta, beta, sigma), use.u, re.form. The statistic of the
   bootstraps is the fixed effects, the terms' sd and correlations, sigma (lmer) and -2 log L, so a replicate that
   differs can be told apart by its fit. rStats.js draws from R's stream, so the replicates are compared one by one;
   a seed level "default" sets both streams to the row's preseed. confint's method boot with R's default nsim (500
   refits) is forbidden in the arrays (minutes in the emulated R) and run once outside them.

## fuzz1351-emmeans-new, first runs (seeds 1351001-3, 992 cases, R 5.5 min)

3. First comparison: 510 of 983 array cases differ (241 kinds). Emulation slips: lm with a matrix response is rStats.js's
   manova fit; counterfactuals look the fit up by name in the global environment (R error "object 'f' not found" until
   the fit was GF); camelOptions reads the strings of an option's vector as numbers (the counterfactual names are now
   also in the input, `cf`); rStats.js's separation warning (D0104) left out of the warnings as fuzz135-emmixed does.
4. rStats.js's errors found and fixed (test/check1351Fixes-emmixed.test.ts):
   - rowsCovariance scaled a grid row by its largest entry over all columns, an aliased covariate's too (covariance 0):
     a constant x of 1e294 made every SE 0 (R: the SEs without x). Columns of covariance 0 no longer set the scale.
   - summary of a reference grid showed intervals; R's summary(ref_grid(fit)) shows neither intervals nor tests (also
     regrid of it, ref_grid with regrid, counterfactuals, mult.levs; emmeans of it intervals, pairs tests):
     check1351-emmixed-refinfer1.R. refGrid's grids (and regrid of them) now default to infer [false, false].
   - the null column was shown whenever null was given; R shows it only where a null is not 0 on the scale shown
     (null = 0 given: no column; a negative null on the sqrt response scale: none, as it back-transforms to 0).
   - the sqrt transformation's inverse: R's is max(0, x)^2 (response, SE and limits 0 below 0, bias adjustment too;
     check1351-emmixed-sqrtneg1.R), and its numerical second derivative at the kink 0 is 1, so a bias-adjusted null 0
     is sigma^2 / 2 (check1351-emmixed-null1.R: nulls 1, 2 give 1 + sigma^2, 4 + sigma^2; log: second order 1.08 at
     sigma 0.4). rStats.js had x^2 throughout (null sigma^2). Now as R, NaN kept NaN.
   - emmPlotData with type response gave the SE of the response scale; R's plot data keep the linear predictor's SE
     beside the back-transformed means and limits.
   - jointTests: an empty table lacked the column Chisq that R's empty table has.
   - emmeans of a manova fit (mlm) with a covariate at 1e-300 or 1e300: (X'X)^-1 was unscaled (overflow, SE NaN); now in
     the scaled columns' units with the scales as the grid's covExp.
5. R's side, kept as known (see the test): D0104 (separation), D0839/D0121/D0122 and a new item for x at 1e±300 where
   rStats.js's result is the same with x in ordinary units and R's is not (`invariant`: the means at the covariate's
   mean, contrasts and tests do not depend on its units; trends scale), lme4 failing at 1e±300, D1031 (mvt), D0836
   (dunnettx), D1047/D1043 (joint_tests), D0575 (NaNs produced at df < 2), R's all-NA counterfactual grid with a
   non-estimable combination, joint_tests by B failing at 1e300 ("factor level [2] is duplicated"), plot's alpha
   outside (0, 1) (an error in rStats.js, D0401).
6. Left as rStats.js's limitations (known, P4 candidates): x at 1e8 + x: the explicit grid covariance cancels (1e16
   times the variance) and rStats.js's SEs, like R's, keep few digits, and the nearly aliased covariate makes rows
   non-estimable (`invariant` fails for rStats.js itself; measured: 104 of 400 offset cases differ by over 1e-2 from
   rStats.js's own in-units result); emmeans of an mlm needs manova's full-rank residuals; jointTests by with nested
   factors; glmer of a binary response on 6 to 8 rows stops ("did not converge").

## The second agent (continued, 2026-12-04, same base 82939697, nothing committed)

7. `fuzz1351-emmeans-new` rerun with the fit's record (fit.crit, fit.theta) as written (5.5 min): 992 cases, every
   required tuple present (fuzz-array --check). Compared: no difference outside the known ones; the summary's kinds not
   all known, per seed 1351001/2/3: 0/0/0 (186 kinds). The three glmer smallN cases left by the first agent are
   NEW-mixed-4 (rStats.js's glmer stops on 6 or 8 binary rows; a limitation, not changed here).
8. Stale known differences: those given to every function were narrowed to the functions where they show: the mixed fit
   (D0542/D0555) to summary, test, emmeans, joint_tests, regrid; D0575 to summary, confint, regrid; D0104 to summary,
   test, emtrends; lme4's failure at 1e±300 to summary, confint, test, emmeans, joint_tests, regrid. The confounded row
   (D1047) caught the cases where rStats.js throws for a factor nested in by (so NEW-emm-9 was stale): D1047 now
   requires rStats.js's table, and NEW-emm-9 takes the throws.
9. simulate's newparams.sigma (the owner's decision while away, the recommended one): a negative sigma is an error
   (D0401; it gave NaN simulations, R simulates as with |sigma|, the residuals' signs flipped); sigma for a binomial or
   poisson glmer fit was already R's error (the first agent's note that it was ignored does not hold at 82939697).
   Regression tests in test/check1351Fixes-emmixed.test.ts; factors/mixed.json marks newparams.sigma "<0" as an error
   level (its own row in the arrays).
10. `fuzz1351-mixed-new` rerun as written by the first agent (15 min; 869 cases, every tuple present): 82 differences
    outside the known ones. The previous known list matched cases far too widely (the "flat theta" item matched R's
    errors where rStats.js's theta was 0, and differences up to 1e1 at theta gaps of 1e-8); rewritten (11-16).
11. rStats.js's errors found and fixed:
    - lmer's minimiser on y ~ 1 + (1 | S) by ML on 5 rows with one far out (theta 124; cases 47 and its refit, 174,
      207, 273, 665): at the optimum the Newton step equalled the smallest trust radius and was taken as a trust-region
      step, back and forth between two points 1e-13 apart until the limit of iterations ("did not converge"). A step
      at the smallest radius with a small gradient now ends the minimisation (as glmer's robust one did), and 20
      iterations in a row with the gradient at its noise and a positive definite Hessian too (a first version that
      stopped at once on that changed bits of issue09/issue11 and a theta of lmer.test's case 6 by 1e-9: replaced).
      D1000 (theta 1826, within-group differences of 0.001) now fits as well (theta 1825.66, R 1826).
    - simulateLmer warned "some parameters not specified in setParams()" for newparams without sigma; R does not
      (check1351-emmixed-mixedprobe1 P1: theta + beta: no warning, lmer as glmer; R's warning call shows
      requireSigma = objectMissing). 1.35.0's experiment feat135-mixed-sim1 had the same (its 4 warnings were beta,
      theta, sigma and the length error's).
12. Tried and withdrawn: reporting a failed minimisation on a criterion decreasing over theta 1, 1e2, 1e4, 1e6 as
    D0988's error (case 3: crossed terms on 6 rows, criterion -3.1 at 1e6, lme4 stops at theta 9e6 with a warning).
    It changed lmerReport014's expected message ("keeps the existing error"), a file outside this task; the test's
    known item does the same check instead, and the change is proposed in the report.
13. check1351-emmixed-mixedprobe1 (R, the cases' own data):
    - P2 (case 102): a binomial cbind() glmer fit with a row missing: refit(fit, simulate(fit)[[1]]) stops
      "replacement has 32 rows, data has 33"; bootMer gives NA throughout ("number of items to replace ..."), without
      the row it works. R's failure (NEW-mixed-5); confint's "*all* bootstrap runs failed!" is the same.
    - P3 (cases 302, 175): profile(delta.cutoff = 1/32, 1/128): R's .sig01 lower of 175 moves 0.772362 -> 0.767355 ->
      0.767284 (rStats.js 0.767280): R's spline interpolation (D0672).
    - P4 (case 620): glmer(nAGQ 5) with x = 1e8 + x: lme4 drops x and reports an intercept of -1.9e-16 that every
      refit keeps (p = 0.5 throughout); with x - 1e8 the fit is ordinary. R's loss at the offset.
    - P5 (case 734): simulate with re.form ~(1 | S) of y ~ A + (1 | S) + (1 | I): R's draws of I are 0.228 times
      rStats.js's for the same normal deviates, 0.228 = theta_S / theta_I: lme4 draws the term left out with the first
      term's theta (NEW-mixed-7, an R bug). The scaling by newparams sigma is the same in both. The first agent's
      unresolved #738 is this.
14. check1351-emmixed-mixedprobe2 (case 523): glmer nAGQ 5, x near 1e-6, Wald: R's Hessian is singular and its vcov
    falls back to RX's; with x times 2^20 or 1e5 R's limits scaled back are rStats.js's to 1e-6 (rStats.js's do not
    depend on x's units). NEW-mixed-8 (r-inaccurate).
15. The nAGQ > 1 fits' criteria differ by the saturated model's constant (D0557), so the fit's criterion is not
    compared there (theta only). bootMer's "N warning(s): ..." of the refits are R's message, not a warning: left out
    of the compared warnings (rStats.js lists them under warnings; proposal in the report).
16. confint's method boot: the experiment now records the replicates behind the interval (bootMer with the same nsim
    and seed or preseed, statistic stat_of, not compared) so a replicate whose refit differs can be told apart.
    newparams.sigma "<0" is an error level of factors/mixed.json (one row of its own); arrays regenerated.
17. Rerun with the replicates recorded (17 min): 10 differences outside the known ones, nearly all confint's method
    boot without seed. check1351-emmixed-mixedprobe3 (case 248): R's confint after set.seed(295237) gives rStats.js's
    interval exactly; the experiment's record did not, because boot_record's argument (the interval) was a promise
    forced only after the replicates' bootMer had moved the stream (my slip in the experiment). force(r) first; rerun.
18. Third run (17 min, 862 cases, every tuple present): 3 differences left: a lmer refit on a flat criterion that moves
    the limits by 1e-6 (the replicates' equality now 1e-9, so such a refit is compared by its criterion), a glmer
    nAGQ 5 refit (criteria not comparable, D0557: estimates within 1e-4 accepted), and case 620 (R's intercept -1.9e-16
    at x = 1e8 + x, NEW-mixed-9). Then one more: bootMer.lmer case 37's second replicate, where R's -2 log L is 1.9e-6
    below rStats.js's on 5 rows with sigma 0.026; rStats.js's criterion at theta_I 0, 1e-8, 1.7e-8 (R's), 1e-6 ...
    1e-2 is -5.844336490923 or higher (increasing), so rStats.js's 0 is the minimum and R's value lies below it
    (NEW-mixed-10, r-inaccurate). The same refit with the minimiser's two new rules switched off gives the same
    deviance (the rules did not cause it).
19. Final: fuzz1351-mixed-new 862 cases, 78 kinds, kinds not all known per seed 0/0/0, no stale known item;
    fuzz1351-emmeans-new 992 cases, 186 kinds, 0/0/0. (A careless cleanup of the debug hook cut the mixed test file;
    restored from vitest's cache source map of the last run, then the hook removed; the result above is after that.)
