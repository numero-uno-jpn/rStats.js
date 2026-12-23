# Block B (hypothesis tests and power), 1.49.2

## htest-6 (experiment 01-ranks.R/.out: PMCMRplus and quade.test give the reported values)
- F1 manyOneUTest: fixed (sign of U - n1 nj / 2; same fault in PMCMRplus, recorded). No other function takes a sign from rank sums (grep "rankSum").
- F2 pageTest: fixed (continuity correction by alternative; PMCMRplus has the same fault).
- F3 quadeTest: fixed (A = 0 gives NaN p; R gives (k!)^(1 - b)).
- F4 williamsTest: fixed (reject null where the critical value is NaN; R's critical value is NA). shirleyWilliamsTest uses df = Inf: not affected.
- suspicion shirleyWilliamsTest "boot" on decreasing data: left (two-sided bootstrap uses the increasing statistic as PMCMRplus; documented behaviour of the function "implied by two-sided"; no independent definition to test against).

## htest-4 (03-power.R/.out: WebPower, exact2x2, epiR give the reported values; pROC's kappa leaves ncases)
- P1 wpCorrelation: fixed (sign of r kept when rho0 != 0; r solved beyond rho0 where (0, 1) does not bracket)
- P2 powerPaired2x2: fixed (tail by pb against pc * nullOddsRatio)
- P3 epiSss*/epiSsequ*: fixed (error when solving n with the difference beyond the margin, as non-inferiority does; on the margin itself n stays Infinity as before and as epiR, so the existing degenerate fixture holds; superiority power below the margin is that of declaring superiority). Open remark: with D >= delta and sidedTest 1 epiR's formula still adds the mirrored tail (2 alpha at D = delta); not an item, not changed.
- P4 gsdesign: fixed (panels refined where the next look's law is narrower than 0.03; alpha off by 8.9e-6 at t1 = 0.999999 before, < 5e-10 now; same bits otherwise)
- P5 powerEpiInt/ssizeEpiInt: fixed (p00..p11 must sum to 1 within 0.01)
- P6 pwrChisqTest: fixed (N with w = 0 is an error)

## htest-1
- F1 free1waySummary one-sided permutation p: fixed. The report's expected less/greater are the other way round: free1way's "greater" is a positive shift of the second group (its asymptotic test and the sign of z), which is wilcoxTest's "less" of (first, second).
- (swept) unknown alternative/test/what strings: fixed (errors).
- F3 fractional weights with exact: fixed (warning, no p-value).
- F4 dead block in the exact p-value: fixed.
- F5 exact with probit etc.: fixed (counted by halves above 4e6 partial sums, up to N = 44; above, R's "cannot compute" warning). Same results as the direct count (compared for n = 9..24).
- F6 PI for large shifts: fixed (closed forms above |d| = 8: probit normal, cloglog/loglog logistic).
- F7 PI of NaN limits: fixed (NaN).
- new, found while fixing F4: Monte Carlo p-value ignored the weights (weights all 3, B = 20000: p = 0; the expanded data: 0.069): fixed (hypergeometric counts of the copies; unit weights keep R's stream).
- F2 mantelhaenTest exact underflow: fixed (convolution in logs when a density value is below 1e-280; same bits otherwise).

## htest-3 (ROC)
- F1, F2 fixed: rocData of a formula curve is now over the data's rows (kept = rows used); naRm false with missing values is an error.
- F3 fixed: poisson/geometric on the integers min..max (AUC 0.80474 in the report's example whatever n). Mixed discrete/continuous and non-integer data are now errors. Fixtures rocCi #54, #55 (pROC on n points) are a recorded difference.
- F4 fixed: adjusted p over the finite statistics only. F5 fixed (given sizes used). F6 fixed (error).
- S1 fixed for DeLong's full AUC: S10 + S01/kappa. R (03-power.R) confirmed pROC gives the same ncases at kappa 1 and 4. Bootstrap, Obuchowski and partial AUC left as pROC (no decomposition by group at hand); TSDoc says so. fuzz Croc #714, #775 and tests128 pKappa recorded.

## Unverified-parts check (coordinator addition) and second ROC reading
- H5-1 fixed (search again off the bound). H5-4 fixed (warning). H5-6 left: irr's bounds, mentioned in ICC's TSDoc and pinned by four tests; the argument (the average is a monotone transform of the single coefficient, so its bounds should be too) holds, a decision for the user. A trial change failed agreement #12, fuzz Aagree, iccPsych, options134 and was reverted. H5-5 left: not shown (mcr's rule for the lower rank; mcr not run).
- U1 fixed; same fault (a string y silently used) also in tTest, wilcoxTest, ansariTest: fixed.
- U2 fixed (rows of the table = categories). polycor not run.
- U3 and second reading F2, F4 fixed (A, B exchanged; specificity limits as FPR 1-hi, 1-lo), checked against a numerical delta method of the population's A and B on both ends. D0890's no-covariance-term stays. The list form of powerRocTest takes the user's A and B: unchanged. pROC's numbers are reproduced by test/helpers/procObuchowski.ts. The stale D0890 entry of fuzz Croc (corrected partial AUC) removed: its case is now under the new entry.
- U4 fixed; also "two.sided" searches below mu when the power is not reached above it.
- Second reading: F1, F9, F6 (sizes) = first reader's, fixed; F5 = S1, fixed for DeLong full AUC.
- Not done (length limit of the rules): second reading F3, F6 (auc ignored with a curve), F7, F8; htest-2 F1, F2; tamhaneT2Test levels.

## Second agent (again/htest-3, htest-2, again/htest6, stage2 re-read)
- again/htest-3 F3 (covRoc "obuchowski", opposite directions): fixed (rn, ra negated). R (04-roc.R): pROC gives 0.010954 for a and -0.008094 for -a, with its "different direction" warning; rStats.js had the same numbers without the warning. procObuchowski.ts now refuses two directions.
- again/htest-3 F6 (auc with a curve; ncases/ncontrols with two curves, silently ignored): fixed, errors. pROC ignores them (05-power.R).
- F7 (auc of a smoothRoc curve, partialAuc: TypeError): fixed. F8 (timeROCConfint dataUsage without competing risks): fixed.
- Rerun of verify-roc.mjs on the source: F1 formula = vectors [0.875, 0.75]; F2 obuchowski/bootstrap [1,0.8] 0.004176/0.001886, [0.2,0] 2.9e-6/3.5e-5 (12 observations; each region now has its own value); F3 0.010954281890379917 for a and -a, DeLong 0.0074074074 both. F5 ncases at kappa 0.2/1/10: 2036.4/678.8/373.3. F6 errors / 500 kept. F9 error.
- 04-roc.out, 05-power.out: R. covRoc "delong" of two directions: pROC warns, covRoc does not (rocTest does); left as it is, the value is right.
- htest-2 F1 (polyserial ML/stdErr gives 0.9999 where the maximum is 0.93): fixed (gradient over p before squaring where p^2 underflows; with |start| > 0.99 and correlation 0 more likely, the iterations start at 0). 1497 random samples: none below a 4001-point grid.
- htest-2 F2 (polychor negative variance): fixed. Cells below 1e-9 are integrated in logarithms, with their derivatives over the cell probability. First try (plain doubles) left a 5x5 table with a counted cell of probability < 1e-308: estimate stuck at the underflow edge (-0.99870), negative variance; with logarithms -0.99985, variances positive. 3000 fits of random tables: no negative variance, no NaN. polycor not run.
- again/htest6 H5 (tamhaneT2Test ignored levels in the list form): fixed (error, as the matrix forms of pageTest and frd*Test). Table test over the 22 functions with group labels (test/fix1492-htest-levels.test.ts): reversed levels = renamed labels in all. scheffePostHoc has no levels option (its form is (x, g); a levels option is rejected as unknown): not added. H1-H4 of htest6 = htest-6 F1-F4, fixed by the first agent.
- TSDoc examples of the epi functions after P3: epiSssupc(20, 20, 10, 5, {n: 120, ...}).power gave 7.5e-6 (equal means), replaced by treat 30 (0.8504720865644708, the value epiR gives for 20 against 20; test/sampleSize.test.ts records that case as the known difference). epiSsequb({n: 120}) gave 0, replaced by n 3000 (0.8645). epiSssupb (0.4307) and epiSsequc (0.6571) kept. Changed by hand in src and the two spec/rstats-cs function files; no Japanese file repeats the examples (docs/ja/r-functions.md lists the names only; spec locales not touched). demo/examples.json uses other calls with the treatment beyond the margin.
- H5-6 (icc's average-unit bounds): decided by the coordinator, no change. Coordinator's simulation, 3000 data sets in each of four designs, nominal 0.95: coverage 0.948, 0.936, 0.956, 0.915 for the present bounds, 0.942, 0.921, 0.956, 0.914 for the Spearman-Brown transform of the single bounds.
- again/htest-1 H5 (free1wayConfint returned 113.2 where no upper limit exists): fixed for Permutation, Rao and LRT: a NaN or negative statistic is the fit broken down (the bracket is then searched short of it), a change of sign where the statistic is not at the quantile is not a root. Both limits NaN where one does not exist (the 1.35.1 convention, pinned by check1351Fixes-p3t). loglog Permutation on the report's data was NaN at both ends and stays so (its upper limit does not exist short of the breakdown). H7: already bounded (N=30 3 s, N=44 6 s, N=50 the warning). H1, H2, H4, H6, H8, H9 checked right by the coordinator; H10 left.
- again/htest-2 H1 (bootTTOST paired: interval of the standardised difference changed with the units) and H3 (tTOST y = kx, "z"/"goulet": NaN or width 1e-8): fixed in one place (tTOST.ts pairSpread): rounding noise in place of 0 (constant x or y, equal differences, pairs on a line) is set to 0; at 1 - r = 0 the standard error that is multiplied by sqrt(2 (1 - r)) is its limit 0. Non-degenerate results unchanged to the bit.
- again/htest-2 H2 (aov(x, g) stopped on the label ""): fixed (the internal `levels` is left out where "" is a label).
- again/htest-5 F2 (a missing subject label was a subject): fixed, both paths, dataUsage "missingLabel". F4 (zou, negative between-subject variance): no warning before; now warns, the doc no longer says they agree there; Zou's sd formula kept (not clipped), so components (between clipped at 0) do not add to sd^2 there, said in the warning. F5 (means equal up to rounding): fixed (4 eps). S1 left.
- again/htest-4 F6 (one-sided pwrRTest with sigLevel > 0.5 gives the power of 1 - sigLevel): open, not changed. The fault is real (the critical r loses the sign of t) and it is pwr's: with the sign taken, the R fixtures of pwr.r.test fail in 93 cases and more (sig.level 0.9, 0.99 one-sided, where R gives values the corrected function cannot solve). An existing test contradicts the fix, so stopped (rule 4); a decision for the coordinator (correct and record the difference, or keep pwr's).
- again/htest-4 F3 (wpCorrelation, two r with the same power): TSDoc says which one is returned.
- Sweep of stage2/htest-1..6: htest-2 F3 (offset() silently ignored with Error()): fixed, an error. All other confirmed findings are fixed or explained above. Not counted by the review and left open: leveneTest with Infinity (NaN without a message), onewayTest(x, typedArray) taking g for options. Open: H5-5.
- End of block: typecheck and spec:validate pass; 164 test files that use the changed functions: 4071 passed, 2 skipped, 1 failed: test/specLocales "locales/en is the English of the UI manifest" (stale texts tests epiSsequb:options:help, epiSsequc:options:help, powerPaired2x2:options:help, from the TSDoc of this block). To do after the merge: npm run spec:ui-metadata, locales.mjs --sync, translate, --import (not done here: translations). spec/rstats-cs function files are also not re-scaffolded (spec:scaffold rewrites many other blocks' files); only the two examples were edited by hand.
- After block B2 (coordinator): merged dev/fix-1.49.2 (blocks A, C1). aov with Error() and offset(): block A's fit of y - offset kept, the error taken out. htest-4 F6 (pwrRTest one-sided, level above 0.5) fixed, not copying pwr: 93 cases of fuzz1351-tests-Bpwr and 2 of pwr.json listed as known by one condition (one-sided, level given or found above 0.5, or the level solved for, where R always stops); no case outside it differs.
