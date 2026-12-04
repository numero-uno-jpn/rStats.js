# 1.35.1 P2 (third part): causal inference, plot data, smoothing, time series on random inputs

The log of the trials of 1.35.1 P2 for the areas causal, plot, smoothing and timeseries, in the order they were made
(briefs/check-1.35.1.ja.md; the report briefs/check-1.35.1/p2c-done.ja.md). Branch dev/check-1.35.1 at 542042c4, not
committed. R 4.6.2 x86_64 in rstats-oracle-amd64:4.6.2 (`--network none --memory 1200m`), containers named p2c-*.
Another agent works on numerics, multivariate, linalg and sampleSize in the same tree.

## Causal inference (`/causal`)

1. The factors file (briefs/check-1.35.1/factors/causal.json): largeN out of the axes of every function (one case per
   function outside the arrays), the impossible axis pairs forbidden (single x smallN/ties/constant/outlier, constant
   x ties/outlier). A probe (experiments/check1351-p2c-causal-probe1.R, one run) of the option classes R refuses:
   trim's at < 0 ("`at` must be greater than or equal to 0."); johnson_neyman's and sim_slopes' alpha <= 0 ("missing
   value where TRUE/FALSE needed"); mediate's sims < 0 and in (0, 1) (errors for both quasi-Bayesian and bootstrap;
   sims 0 errs only without the bootstrap, sims 1 too); weightit's stabilize without ATE for ps/glm and ATO with ipt
   and ebal (errors of combinations: forbidden in the arrays, five rows of their own). Match takes M < 1 with the
   warning "User set 'M' to less than 1.  Resetting to the default which is 1." (rStats.js: an error, documented in
   its TSDoc). sim_slopes takes ci.width outside (0, 1) (values -Inf or NaN) and jnalpha >= 1. johnson_neyman has no
   robust argument: rStats.js's robust "HC3" is R's vmat = sandwich::vcovHC(fit, type = "HC3"); its level true was
   removed (the option is false or "HC3"). The required strings (mediate's treat and mediator, the pred and modx of
   sim_slopes and johnson_neyman) have their default marked an error level (R stops without them).
2. bal.tab: match, weightit and weights are alternatives (pairs of them forbidden); the weight axes need weights
   (forbidden with weights left out and with match or weightit given: the greedy generator stopped with "no level of
   weights avoids the forbidden combinations" until the latter were added).
3. The experiment experiments/fuzz1351-causal-fns.R (Match with get.w, bal.tab, ExtractSmd, weightit with summary,
   trim, mediate, sim_slopes, johnson_neyman; arrays/fuzz1351-causal-fns.json). First run (about 6 min, 1367 cases):
   harness errors of the R side: summary.weightit's groups are named "Treated" and "Control" (not lower case: every
   case "subscript out of bounds"); mediate, sim_slopes and johnson_neyman evaluate the fit's call again, so a fit made
   inside a function with a formula or family in a local variable failed ("object 'fam' not found", "object 'm' not
   found", "object 'f' not found"): the fits are now made on a data frame in the global environment with literal
   formulas and families. The axis single gave 128 of 474 weightit rows (every one R's error "The treatment must have
   at least two unique values."): single is out of the arrays of the two-group designs (one case per function after
   the arrays). WeightIt's cli messages are wrapped at the console width ("\n" inside): options(cli.width = 10000).
4. rStats.js's errors seen in the first run (fixed): tableOneSmd gave 0 where a group has one value and the means
   are equal (tableone: NA, no SD with divisor n - 1); weightit's warning for equal weights was given only for weights
   of 1 ("All weights are 1, ..."): R gives it for any common value with its first weight in 15 significant digits
   ("All weights are 0.500000000029131, ...": the range of the weights below 1e-8; a range of 1.2e-9 warns, one of
   1e-8 does not); glm's warning is relayed by WeightIt as "(from `glm()`): glm.fit: algorithm did not converge.".
5. A second run hung in R for more than 15 minutes with no output (killed: container p2c-causal stopped); the third run
   prints the function and the row's seed on stderr before each row (cover() in the experiment) and finished in about
   30 minutes (mediate about 7 s a row: the bootstrap with 1000 simulations). 1495 cases (Match 90, get.w 36, bal.tab
   92, ExtractSmd 30, weightit 472, summary.weightit 463, trim 51, mediate 120, sim_slopes 83, johnson_neyman 58).
6. rStats.js's errors fixed after the third run: balTab without a Match or weightit object and without an estimand
   used the treated SD (ATT); cobalt says "Note: `s.d.denom` not specified; assuming \"pooled\"" (largeN: 0.00861 vs
   R 0.00860); balTab's Observations without weights were the five matched rows of NaN (cobalt: one row "All") and
   with given weights the matched rows (cobalt: "Unadjusted", "Adjusted"); a constant covariate was "Contin." (cobalt:
   "Binary"); a two-valued covariate other than 0/1 is named by its larger value ("x2_7"); levels of a string
   covariate without units are dropped (cobalt's rows); tableOneSmd of a categorical variable with a group of only
   missing values threw (ginv of NaN; tableone NaN); trimWeights of a vector with treat gave the overall text for
   weights equal within each group, and did not trim-check per group ("Weights are all the same in each treatment
   group and will not be trimmed."); trimWeights of a weightit result checked equal weights before at >= the number
   of units to trim (R the other way, with the text "... the number of units for which treat is not 1."; the
   expectation of test/iptwEdge.test.ts had the text without the group, against experiments/iptw113-edge2.json).
   R's values for the regression tests: experiments/check1351-p2c-causal-fixes.R (one run).
7. mediate's p-values of a bootstrap with probit models (case 1270) differed by 0.06 with the same estimates and
   intervals. check1351-p2c-mediate-bca1.R: R's p-value is 2 min(mean(x > 0), mean(x < 0)) of its draws for bca and
   perc alike (6 fits x 4 effects, lm models). check1351-p2c-mediate-bca2.R (case 1270 again, the draws printed): 3
   of R's 100 draws of d0 are exactly 0, rStats.js's are -6e-17, -3.5e-68 and -1.1e-87 (R's binomial links clamp the
   probabilities at eps; rStats.js's glm gives the exact values: D0592). Known.
8. A harness pitfall: an empty opts is recorded as [] and `c.opts.at === undefined` is false for an array
   (Array.prototype.at); Object.hasOwn instead.
9. Result: every difference known; KNOWN-unmatched kinds 0/0/0 by seed. The known differences: D0592, D0712, D0713,
   D0715, D0716, D0719, D0728, D0760 and NEW-causal-1 to -5, -10, -11, -13 to -15 (see the report).

## Plot data (`/plot`): emmipData

10. The factors file: emmipData's axes without largeN, single and the weight axes (a fit of one row is impossible;
    observation weights are not an input of emmipData, its weights are emmeans' averaging); constant x ties forbidden.
    The experiment experiments/fuzz1351-plot-emmip.R: seven fits (y ~ A * B + x by lm, its log, logit and Poisson
    glm, lmer, a bivariate lm, clm of an ordered response) x four formulas x the 22 options of emmeans and ref_grid.
11. First run (241 cases, 2 min): 141 R errors, most from options that do not apply together. A probe of one option
    level at a time on each fit (check1351-p2c-plot-probe1.R) found R's single errors: regrid "identity" (not among
    emmeans 2.0.4's), nesting on crossed factors ("invalid argument type"), counterfactuals "A" with B in the
    formula, nuisance B with B in the formula, mode on an lmer fit (read as lmer.df), mode "scale" without a scale model,
    counterfactuals of an lmer fit ("argument \"options\" is missing"). Marked: regrid identity and the nesting levels
    as error levels; the others forbidden with an extra factor (and option pairs that no fit takes: mode or rescale
    with mult.levs or mult.name); the generator stopped twice ("no level of model avoids the forbidden combinations":
    mode "scale" had no model left; the forbid of scale x clm was removed).
12. A harness pitfall: the test's reading of opts (camelOptions) turns vectors of strings into numbers (NaN): the
    vectors of strings (nuisance, by, counterfactuals, cov.keep) are also recorded in the input as sopts.
13. rStats.js's errors fixed: emmipData with the option by (variables not in the formula) ordered the rows with the by
    variables slowest and their columns among the others; R's emmip varies them fastest and puts their columns last
    (rows a1 b1, a1 b2, a2 b1, ...; columns A, x, B); emmipData returned no warnings (the summary's, e.g. "Bias
    adjustment skipped: No valid 'sigma' provided ..."): meta.warnings added.
14. check1351-p2c-plot-probe2.R (the probe of 11 recorded as cases, FUZZ_CASES_FILE): one rStats.js gap shows for every
    fit: cov.keep = "x" (a continuous covariate kept as a factor; each value in one cell of A:B): emmeans detects that x
    is nested in A:B and averages over each cell's own values (3.1946 = the cell mean of y), rStats.js averages over
    all values (3.1453). Known (NEW-plot-6), for the emmeans owner.
15. Result: 312 cases, KNOWN-unmatched kinds 0/0/0 by seed, with 49 cases left unexamined as UNRESOLVED-plot-2 (41 clm
    fits under combined options) and -3 (8 degenerate fits of 8 to 10 rows or a missing row near 1e±300).

## Smoothing (`/smoothing`)

16. Two experiments: experiments/fuzz1351-smoothing-fns.R (runmed, smoothEnds, smooth, ksmooth, isoreg, lowess,
    supsmu, loess.smooth, .nknots.smspl) and -models.R (smooth.spline with predict, loess with predict and anova). The
    axes on y; x sorted (ties: rounded). Factors: largeN and separation out of the axes; impossible axis pairs forbidden;
    loess's parametric and drop.square only with two predictors; the weight axes only with weights.
17. The degree levels of loess and loess.smooth were the strings "0", "1", "2" (option-keys' literal type): R's loess
    with degree "2" stops in some paths ("non-numeric argument to binary operator", "specified the square of a factor
    predictor") and loess.smooth takes it. The levels are now numbers (edited) and both experiments were run again.
18. smooth was recorded as "smooth", which fn-map.json maps to smoothRoc (pROC's): renamed smooth.stats (fn-map entry).
    The rename gave the function new arrays; its seed 1351003 brought one new kind (kind "3" on three values: R's Tukey
    end rule reads beyond the vector, 54 = 3 x 18 - 2 x 0), so seed 1351004 was added: no new kind (two supsmu cases of
    a known cause, D0909).
19. rStats.js's errors fixed: supsmu gave no warning for the observations it leaves out (R: "1 observation with NA, NaN
    or Inf deleted", "2 observations with NAs, NaNs and/or Infs deleted": check1351-p2c-smooth-probe1.R) and returned
    for no finite observation (R: "no finite observations"); ksmooth truncated a fractional n.points and took a negative
    one (R's seq: rounded up, an error); loessSmooth stopped on a missing value (R leaves the pair out), took a
    negative evaluation, truncated a fraction and fitted one point (R: "span is too small"); loess with a formula left
    out the rows with a missing value but not their weights ("'weights' must have one value per observation"), fitted
    one observation and did not check iterations for the Gaussian family (R: as.integer(iterations) > 0 for either);
    smoothSpline took a negative df.offset, a penalty of 0 and control.spar's maxit <= 0 (R checks maxit first:
    "invalid 'control.spar'" whatever else is wrong); isoreg's knots were only the ends of groups of tied x (R ends a
    block at every equal value: constant y over 50 tied x has 50 knots).
20. Result: smoothing-fns 829 cases (4 seeds), smoothing-models 550 (3 seeds); KNOWN-unmatched kinds 0 by seed.
    Not done: ppr and predict.ppr, the splines functions (bs, ns, predict, splineDesign, interpSpline, periodicSpline,
    polySpline, backSpline, splineKnots, splineOrder).

## Time series (`/timeseries`)

21. Not started (94 functions).
