# 1.35.0 (estimated marginal means, the rest): the record of the trial and error

The clean-room evidence for the parts of emmeans added in 1.35.0: bias.adjust and sigma, two-sided specs, mult.levs,
counterfactuals, the (confounded) rows of joint_tests, and the comparison arrows of plot(comparisons = TRUE) (studied,
not implemented). Every attempt in order, the failed ones too. Nobody read the source of R or of the packages: the
findings come from the help pages (printed with `print(help(topic, package = "emmeans", help_type = "text"))` in
scripts that passed `scripts/r-experiment-check.mjs`, not kept), the vignettes as published on CRAN (xplanations,
transformations, messy-data: their text, read on the web; documentation only) and the output of exported functions
compared with candidate formulas. All runs: R 4.6.2 x86_64 (`rstats-oracle-amd64:4.6.2`, emmeans 2.0.4, lme4 of the
2026-10-23 snapshot), `--network none --memory 1200m`. Cited as "log135 n".

## Experiment 0: the documentation (2026-12-03)

Help pages emmeans, ref_grid, summary.emmGrid, plot.emmGrid, joint_tests, contrast, regrid, update.emmGrid,
emm_options and emm_list (summary.emm_list), and the vignettes:

1. **bias.adjust** (summary.emmGrid, "Bias adjustment when back-transforming"): back-transformed estimates "are adjusted
   by adding 0.5 h''(u) sigma^2, where h is the inverse transformation and u is the linear predictor" (a second-order
   Taylor expansion). `sigma`: "Error SD assumed for bias correction ... If not specified, object@misc$sigma is used,
   and a warning is issued if it is not found or not valid. Note: sigma may be a vector". ref_grid's `sigma`: "If not
   specified, we use sigma(object), if available ... This applies only when the family is "gaussian"; for other
   families, sigma is set to NA and cannot be overridden." regrid has `bias.adjust` and `sigma` too. The vignette
   transformations ("Bias adjustment"): pigs, "Bias adjustment applied based on sigma = 0.11513"; with a poisson glm
   bias.adjust is skipped with a warning; for GLMMs a total SD from VarCorr; the bias-adjusted SEs are "slightly
   larger".
2. **Two-sided specs** (emmeans, Overview): "~ specs | by" or "contr ~ specs | by"; the left side "should be the name of
   a contrast family (e.g., pairwise)"; the result is an emm_list; `adjust` "is applied to the emmeans results only if
   there are no contrasts specified, otherwise it is passed only to contrast".
3. **mult.levs** (ref_grid): "A named list of levels for the dimensions of a multivariate response. If there is more
   than one element, the combinations of levels are used, in expand.grid order. The (total) number of levels must
   match the number of dimensions. If mult.name is specified, this argument is ignored."
4. **Counterfactuals** (ref_grid, emmeans; vignette messy-data, "Counterfactuals and G-Computation"): the rows of the
   entire dataset under each combination of counterfactual levels, "always converted to the response transformation
   scale and averaged over the actual factor levels"; factors `actual_A`; emmeans ignores `weights` and uses "cells";
   "if factors A, B are specified as counterfactuals, ... we exclude all cases where B != actual_B" when computing the
   means of A; not supported for grids needing post-processing (ordinal `mode = "prob"`).
5. **(confounded)** (joint_tests `showconf`; vignette xplanations): "we test any remaining effects that are not purely
   due to contrasts of a single term ... labeled (confounded)". The vignette's warpbreaks example without the cell
   B:H: the confounded F is "(4 × 4.332 − 2 × 6.398) / (4 − 2) = 2.266", from the joint test of all the pairwise cell
   comparisons (df 4) and that of the estimable functions of the rows above (df 2), "F ratios can't simply be pooled".
6. **Comparison arrows** (plot.emmGrid; vignette xplanations): with the ordered estimates m_1 ≤ … ≤ m_k and
   e_ij = t SE(d_ij), arrows L_i (left) and R_i (right) with R_i + L_j = e_ij for i < j; "an ad hoc weighted regression"
   gives greater weight to pairs with d_ij close to e_ij; a warning "Comparison discrepancy in group ..." when the
   overlap does not reproduce the significance, an error "Aborted -- Some comparison arrows have negative length!";
   `plotit = FALSE` gives columns `lcmpl` and `rcmpl` (the help page says `ucmpl`); the smallest estimate has no left
   arrow and the largest no right arrow (NA).

## Experiment 1: bias.adjust and sigma (2026-12-03)

`feat135-emmeans-bias.R` → `.json` (passed the checker first time). lm with log, sqrt, log(y + 1), log10, log2 and no
transformation; glm logit, probit, cloglog, poisson, Gamma (inverse), gaussian(log), gaussian with log(y),
quasibinomial; lmer and glmer.

1. **The estimate** is h(η) + h''(η) σ²/2 and **the SE** |h'(η) + h'''(η) σ²/2| × SE (the derivative of the adjusted
   function; for the log both candidates coincide, the logit with σ = 3 tells them apart: SE 0.0013 where h' alone gives
   0.17). The **limits** are the adjusted function at the link-scale limits; the **null** column the adjusted function
   at the null. **Annotation** "Bias adjustment applied based on sigma = 0.095538" (5 significant digits; "(various
   values)" for a vector), the last line. sigma = 0 is applied (the message with "sigma = 0"); negative or NA: the
   warning "Bias adjustment skipped: No valid 'sigma' provided\n(And perhaps bias.adjust should NOT be used; see ?
   summary.emmGrid)" and no adjustment; `type = "link"` or no bias.adjust: nothing.
2. **Limits with a decreasing function:** the inverse link swaps them as before. The logit with σ = 3 (the adjusted
   function not monotone): first candidate, "swap the rows where the adjusted function decreases at the estimate":
   wrong for the third row. Second candidate, "swap all rows when the first row's limits come out decreasing": R's
   three rows (two of them end up in decreasing order). Taken; not probed further.
3. **Contrasts lose sigma:** pairs/eff of a log scale with `type = "response", bias.adjust = TRUE` give R's warning and
   no adjustment; with `sigma` given to the summary the ratios are adjusted (exp, null 1 + σ²/2).
4. **regrid(bias.adjust = TRUE)**: the adjusted values and their derivative become the new estimates (emmeans of a
   bias-adjusted regridded grid are the means of the adjusted predictions); `emmeans(fit, "G", regrid = "response",
   bias.adjust = TRUE)` is the same as regrid of the reference grid with bias.adjust; `transform = "log"` with
   bias.adjust: the log of the adjusted values.
5. **The default sigma**: lm and lmer sigma(fit); glm only for the gaussian family (sigma(fit) = sqrt of the
   dispersion, also with a log link); poisson, binomial, quasibinomial, Gamma and glmer: none (the warning).
6. **R differentiates numerically:** against the closed-form h'' and h''', R's adjusted estimates differ by up to a few
   1e-9 relative (constant per transformation: about 1.8e-9 for the log, 1.9e-9 for log10), its SEs by up to 5e-6
   (the inverse link at η = 0.1: growing like η^-4), the square of sqrt exact (a polynomial). One look at the step (a
   central difference with an absolute step of about 7e-4 fits the log and inverse cases, not log10): not pursued,
   rStats.js uses the closed forms.

## Experiment 2: two-sided specs, mult.levs, sigma of the grid (2026-12-03)

`feat135-emmeans-specs.R`. The first run summarised the emm_list with `lapply`, which iterated over something other than
its elements (the summaries were of the objects' slots); rewritten with `[[i]]` and run again.

1. **Two-sided specs** give a list with names `emmeans` and `contrasts` (emtrends: `emtrends`, `contrasts`); the
   contrasts are `contrast(means, method)` with the means' by; `adjust` given to emmeans goes to the contrasts; `by`
   given as an argument joins the formula's; `pairwise ~ 1` gives the "(nothing)" row; type = "response" carries to the
   contrasts (ratios); an unknown method: "Contrast function 'nosuchmethod.emmc' not found". `contr = "pairwise"` with
   one-sided specs gives the same list.
2. **mult.levs**: the factors after the model's variables, in the list's order, the first fastest; `.wgt.` of each row
   the frequency of its model factors' combination; one element renames the levels; numeric levels stay numeric;
   unnamed elements are named Var1, Var2; a total different from the number of responses: "supplied 'mult.levs' is of
   different length than that of multivariate response"; **with mult.names**, R does not ignore mult.levs as its help
   page says: the first factor is renamed (`resp`, U); a name of a model variable (G) gives an empty grid.
   joint_tests: the terms G, T, U, G:T, G:U, T:U, G:T:U.
3. **sigma given to ref_grid/emmeans** is used, also for a poisson glm (although the help page says it "cannot be
   overridden"); pairs and regrid(transform = "log") lose it (the warning); emtrends has no transformation (nothing).

## Experiment 3: counterfactuals, (confounded), comparison arrows, the terms of an mlm (2026-12-03)

`feat135-emmeans-cf.R`. The checker refused the first version: the data set `ubds` named without a call; loaded with
`data("ubds", package = "emmeans", envir = e)` instead. The oracle copy failed at first in its own environment
(`object 'g1' not found`: the counterfactual code looks for the fit's data in the global environment); the oracle runs
the copies in the global environment.

1. **The counterfactual grid**: variables `actual_G` (first, fastest) and `G`; `.wgt.` the number of observations of
   each actual level; the estimate of (a, c) is the mean of h(x_i(c) β) over the observations with G = a (checked: the
   cell weights of the means give emmeans' values); the grid is on the response scale (no "Intervals are
   back-transformed"; `type = "link"` changes nothing); estimate name `prob` (glm), `response` (log response),
   `emmean` (lm).
2. **emmeans**: `weights` ignored (cells); "Results are averaged over the levels of: actual_G"; with two
   counterfactuals G and H the means of G are those with H only (the rows with H != actual_H left out, as the help
   page says); `~ G | actual_G` and `actual_G` alone (the rows with G = actual_G); emmeans of an emmeans result the same.
3. **The note on interactions** appears when a variable averaged over the observations (not in the grid) interacts
   with one of the means' variables (cnt ~ G * H, counterfactual G); not with G * H both counterfactual.
4. A variable not among the counterfactuals (H): "No variable named H in the reference grid". A covariate as
   counterfactual (z): its reduced value, no actual factor.
5. **lm**: the counterfactual means equal the proportional-weights means (as the vignette says).
6. **(confounded)**: warpbreaks without B:H, ubds (R's example) with and without by, a covariate, a glm (chi-square).
   R's joint_tests rounds F to 3 decimals and computes the confounded F from those rounded values (2.2940000000000005,
   and 4-decimal values such as 8.6555); with by: a row per group where the terms leave df; showconf = FALSE drops it;
   an additive model: none. Two empty cells (y ~ G * H): R fails ("numbers of columns of arguments do not match").
   While testing, rStats.js's own joint tests of the two-empty-cell model gave G 2 df: the estimable part of the span
   kept rounding residues of the projection (vectors of norm 1e-17 normalised to directions) — fixed (log135 3.4).
7. **Comparison arrows** (`arrows(n, m)`: lm(y ~ A) with group sizes n and means m, the plot data and the pairs):
   2 means: R_1 = L_2 = e_12/2. Equal SEs: all arrows e/2. Otherwise the residuals R_i + L_j − e_ij are not 0 even
   where an exact solution exists (k = 3 and 4: residuals up to 1.5e-3), so R's system is not the documented one alone
   (with unknowns R_1..R_{k−1}, L_2..L_k the system has rank k(k−1)/2 for k = 3 and is singular by one for k = 4, so the
   weights would not matter there); for widely spaced non-significant means (arr_wide) the arrows are linear in the
   means (R_i + L_j = d_ij + 0.26), unlike any least-squares fit of e. Not explained; not implemented (Choice 31).
8. **joint_tests of an mlm** `cbind(y, y2) ~ G * H`: G, H, rep.meas, G:H, G:rep.meas, H:rep.meas, G:H:rep.meas — the
   terms by degree (the terms of `(G * H) * rep.meas`); rStats.js gave G, H, G:H, rep.meas, ... (fixed).

## Implementation checks against experiments 1-3 (2026-12-03, in the tests)

1. Counterfactuals with **prior weights** (poisson with weights w): candidate "unweighted means, unweighted across the
   actual groups" 5.0538 (R 5.0315); "weighted means, weighted across" 5.1406; "unweighted means within each actual
   group, the groups weighted by their summed weights (the .wgt. convention of 1.23.0 log 7.12)" 5.031509560 = R's.
   R's SEs: neither the delta-method SE of that estimate (0.7291 vs R's 0.7354) nor J with prior-weighted gradients
   (1.118; per weight sum: matches the first row only) — two candidates, stopped: NEW-emmeans-2.
2. **lmer (confounded) df2** (experiment 4): R 6.52, rStats.js 6.29 (the joint test of all the contrasts). Candidates:
   the smallest df of an orthonormal basis of the rest (orthogonal to the terms' rows): 6.94; of the estimable
   pairwise rows in their order: 6.29. Stopped: NEW-emmeans-3.

## Experiment 4: the edges (2026-12-03)

`feat135-emmeans-edge.R` (32 s).

1. `adjust` given to emmeans with one-sided specs is the means' (the conf-level adjustment "sidak method for 3
   estimates").
2. **Scales**: log response × 1e−150 or 1e−300: R's back-transformed values are all 2.220446e−16 (its exp floors at
   the machine epsilon), rStats.js gives the values (as those of the response × 1e150 scaled). sqrt response × 1e150
   and 1e300: R's adjustment is lost (the unadjusted values: its numerical h'' of the square is 0 at η of 1e75 and
   1e150, cancellation; × 1e−150 and 1e−300 fine): NEW-emmeans-1. A huge sigma (1e200): Inf as R. A sigma vector of
   4 for 6 rows: recycled, R's warning "longer object length is not a multiple of shorter object length".
3. **Counterfactuals**: response × 1e300 (lm): R's SEs NaN, rStats.js's those of y × 1e300; a glm covariate × 1e−300:
   R's SEs Inf, rStats.js's not finite either — glm's covariance is not scaled by columns, as in its ordinary means
   (BUG-emmeans-1, outside the counterfactuals); a covariate 1e15 + z (poisson): R's values; zero prior weights: as
   NEW-emmeans-2 (the estimates R's); separation: probabilities 1e−9 and 1 − 1e−9, R's to 1e−6; **lmer**: R fails
   ("argument "options" is missing, with no default"), rStats.js computes (lm's and lmer's G-computation means equal the
   proportional-weights means: checked); a kept two-valued covariate: actual_sx and sx; **at on the counterfactual
   factor** (G in g1, g3): R averages over the observations of those actual levels only (first implementation: all
   observations, 1.4e−4 off; fixed: the actual levels are the grid's); 3000 observations × 30 levels: R 4.4 s,
   rStats.js within the test's 10 s (about 1 s).
4. **(confounded)**: lmer (df2 above); response × 1e300: R NaN, rStats.js the F of y; × 1e−300 and three factors with
   three empty cells: R's error "numbers of columns of arguments do not match"; rStats.js's df add up to the cells
   with data minus 1.
5. Two-sided specs with nesting (`pairwise ~ drug | route`): R's "(nothing)" row of the one-drug nest is not given
   (as pairs in 1.24.0); `pairwise ~ 1 | H`. mult.levs with `by = "U"` in joint_tests; `~ 1`.
