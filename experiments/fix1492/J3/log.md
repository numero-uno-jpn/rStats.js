# J3: causal and mixed models (third reading of 1.49.2)

## causal
- Name clashes: `Design.columnParts()` (modelMatrix.ts) and `fitColumns()` (formulaPredict.ts) tell what a column of a fit's model matrix stands for (variable, factor level, coding); simSlopes, johnsonNeyman, sobelTest, mediationMonteCarlo and moderatedMediation no longer split names at ":" or join a name and a level.
- C1 fixed, C9 fixed: by the parts of the columns.
- found with C1: X:Z:G without X:Z has an indicator for every level of G; the slope took 0 for all of them (no level), now 1 for the reference level.
- C2 fixed: refused with "use mediate" where another term reads the variable of a coefficient used AND another variable. X:C in the outcome model is refused by mediationMonteCarlo only (its direct effect), as a*b does not use the treatment's coefficient there.
- C2 open: I(M^2) or I(X^2) (a curve in the variable itself, no interaction) also makes the coefficient the effect at 0; an existing test (B11, "t + m + I(m^2)") wants it accepted, so it is.
- C3 fixed: calls that read the predictor (or the moderator) are evaluated at two values of the predictor. A curve in the moderator: simSlopes evaluates it, johnsonNeyman is an error. A curve in the predictor, or an offset of it: an error.
- C4 fixed: the values of the contrast for "0" and "1" are used, in each model by itself.
- C5, C6 fixed. C7 fixed. C8 fixed (also moderatedMediation). C10 fixed: the text names the call.

## mixed models (mixed1.md)
- M1 fixed (commit 2): the cut at a scaled theta of 100 replaced by a test of the criterion at 8 theta. Probe of 9000 random fits: on the plateau the change to 8 theta is at most 1.6e-4 in size, at true minima at least 5; the limit is 1. Against 1.49.1 on 6200 fits (5000 random, 1200 balanced): worse 1 (seed 2479, sigma 0.0055, the plateau the cut is for), better 13. Reviewer's seeds: 90.38 for 102.24, 99.80 for 100.08, 2479 stays off the plateau.
- M2 fixed: `fixedEffectsDescription` evaluates the calls of the random terms; `||` keeps the call of each variable.
- M3 fixed: src/models/mixedBasis.ts. Terms whose columns are nearly dependent (less than 2e-3 of a column outside the ones before it) are fitted on orthogonal columns and mapped back; other fits are the same to the bit. First tried 2e-4: KR and Satterthwaite of c = 3000 to 10000 were then limited by the fit's own error of 1e-5. 40 data sets, x 0..10: errors at x + 45292 13 to 0, + 1e5 22 to 0, + 2461000 37 errors and 3 wrong fits to 0; the criterion within 1e-9, SE 1e-11.
- M3, found with it: Kenward-Roger's df and F were wrong by up to 100 % from x + 1000 on ((year | g) with the year as it is), Satterthwaite's df by 2e-3 at x + 10000 and by a factor of 8 at x + 45292, with a right fit. Both are now computed on the bases (limits 0.05 and 0.01): within 1e-9.
- M3 in glmer: the same bases. Gamma, x + 2020: the standard errors were up to 35 % off (RX for the Hessian, a false singular); now within 1e-9 of those at x + 0.
- M4 fixed: a first minimisation that fails is made again with a gradient that keeps its digits at a large theta (residuals from u). First version accepted unbounded criteria too (6 tests failed: D0988, D1108): the result must rise at 8 theta and have residuals above 1e-10 of the response. 100 balanced sets each at ratios 1e3 to 5e4: 32 errors to 0, closed form to 2e-8 (2e-6 at 5e4). Open: at ratios of 1e6 and more the closed form is met only to 1e-3, and at 1e8 18 % still end in the error (98 % before).
- M5 fixed in lmer and glmer: singular is judged on theta of the scaled columns. R (04): absolute, in data units.
- M6 half fixed, OPEN: with a retry from theta 1/8 and 1/64 for every fit the errors went from 15 of 150 to 0, but test/glmer.test.ts case 27 expects R's error "PIRLS loop resulted in NaN value" (R gives it for 5 of 40, 02). Rule: stop where an existing test contradicts the fix, so the default is as before; only a `start` of the user is now used there. To finish: drop the line `if (own.length === 0 && ...) throw e` in glmer.ts and decide case 27.
- M7 fixed: sigma, BIC and the RX standard errors do not count rows of weight 0. R counts them (02). nObs is still documented as including them.
- M8 fixed: the rank is that of the rows of positive weight.
- Known differences: 2 entries that no case needed any more are now optional (test/helpers/fuzzEmmixed.ts emmeans.lmer D0542: KR of case 841 went from 1.0e-6 to 9.7e-7 of R's, tolerance 1e-6; test/helpers/fuzzMixedW148.ts bootMer D1108: the refit of case 2122 failed, now sigma 0.00715886, lme4 0.00715890). No expected value was changed.

## lmerTest (mixed2.md)
- X1 fixed. R (03): type I F of the year 158.4906 at 0 and 158.4902 at 2020, so R is right. The factor is taken from Q R where a pivot of X'X is below 1e-4 of its column; otherwise the same to the bit.
- X2 fixed: the refits evaluate scale() and poly() on every row and then drop the rows. (LRT 4.21 for 0 before.)
- X3: R's definition kept (type I and II from the unweighted X'X: 13.18 where lm gives 13.78 at theta 0, R 03), but the rows of weight 0 no longer count.
- X4 fixed: simulateLmer with newdata reads the weights column, as simulateGlmer.
- X5 fixed: R loses the df too (NumDF 1, 03). The rows are scaled only where that raises the rank.
- X6 fixed: entries are set to 0 in the units of their columns where the largest is above 10. A covariate whose spread is below 1e-7 of its mean is still dropped as aliased, as in R.
- X7 fixed: factor(n) and as.factor(n).
- Name clashes: type III matched the columns of two matrices by name; y ~ G + G2 with a level "2" of G gave F 0.073 for 2.420. Now by term and name.

## seen, not changed
- Joined or split names elsewhere: clmm.ts:970, emmGrid.ts:397, dataUsage.ts:483, aovEz.ts:132 and 161 (split at ":"), mixedPredict selectTerms (columns by name), lmerStep droppable (labels split at ":").
- Speed: lmer 1.49.2 (before this block) is 2.5 to 4 times slower than 1.49.1 on 300 rows with (x | g) (20 ms for 5 ms), glmer 2 times: the further starts of 1.49.2. This block does not change it.
- (1 | g) with a fixed x + 2461000: the SE is 3e-5 off (no random slope, so no basis is used); as before.
- Profile intervals of (x | g) at x + 2018 take minutes (before this block too); their time was not measured to the end.
- Repeated after M3 and M4: 3600 fits against 1.49.1: worse 1 (seed 2479 again), better 7; against 1.49.2 before this block, 5 lower and 3 that differ in the last bits only.
- glmer, 400 random fits against the state before this block: 399 the same to the bit, 1 error now a fit, vcov from the Hessian for RX (or the reverse) in 2.
- spec:validate fails at the base commit too: functions/numerics/nlminb.json names test/zz-d.test.ts, which "Remove a leftover debugging test" deleted. With an empty file of that name in its place for the run, its other checks were made (result in the report).
