# 1.23.0 (estimated marginal means and contrasts): the record of the trial and error

The clean-room evidence for how emmeans behaves: every attempt in order, the failed ones too, with what each showed.
Nobody read the source of R or of the packages; each finding comes from the documentation (the help pages, read as
text with `tools::Rd2txt` on `tools::Rd_db("emmeans")` and `tools::Rd_db("pbkrtest")`: documentation only, no code),
the papers (Kenward and Roger 1997; Halekoh and Højsgaard 2014) and from the output of exported functions compared
with candidate formulas written for these experiments. All runs: R 4.6.2 x86_64 (`rstats-oracle-amd64:4.6.2`,
emmeans 2.0.4, pbkrtest, lme4, lmerTest, mvtnorm of the 2026-10-23 snapshot), scripts checked with
`scripts/r-experiment-check.mjs`. Issue #573 has the summaries.

## Experiment 0: the help pages (2026-11-29)

The help pages of emmeans (`emmeans`, `ref_grid`, `summary.emmGrid`, `contrast`, `emmc-functions`, `regrid`,
`joint_tests`, `emtrends`, `emmip`, `mvcontrast`, `untidy`) and pbkrtest (`vcovAdj`) printed as text (the script
uses the package tools, which the checker does not allow; it reads Rd files only and is not kept as an experiment).
What they state and the experiments rely on:

1. **Weights** (`emmeans`): equal; proportional (frequencies in the data of the combinations averaged over); outer
   (product of each factor's marginal frequencies); cells (frequencies of the cells being averaged: different
   weights for each mean); flat (equal weight to cells with data, empty cells ignored); a numeric vector (one per
   prediction averaged) or matrix (rows in turn).
2. **ref_grid**: factors at their levels, covariates reduced by `cov.reduce` (default mean; a function, a list, or a
   two-sided formula fitted by lm and predicted on the grid), `cov.keep` (default "2": a covariate with at most two
   distinct values is kept as a factor, its values in the grid and used in weighting); `at` overrides both;
   `nuisance` factors leave the grid and are averaged over with `wt.nuis` (equal or proportional, from `weights`
   when character); `offset` (a number) replaces the model's offset. The independent variables are `all.vars` of
   the fixed part: `log(rain)` contributes `rain`.
3. **Transformations**: links and response transformations are auto-detected (`sqrt(y)`, `2*sqrt(y + pi)`;
   `y + 1 ~` is not; `I(y + 1)` is "identity"). `type = "response"` back-transforms the estimates (SE by the delta
   method) and the interval limits computed on the linear-predictor scale; tests stay on that scale. `regrid` makes
   the response scale the new linear scale (means of response-scale predictions); `regrid = "log"` with
   `type = "response"` gives geometric means.
4. **Adjustments** (`summary.emmGrid`): tukey (studentized range with the number of means; two-sided only), scheffe
   (sqrt(r qf(1 − α, r, d)), r the rank of the linear functions in the by group), sidak, bonferroni, dunnettx ("our
   own ad hoc approximation" to Dunnett with correlations 0.5; the formula is not given), mvt (the multivariate t,
   Monte Carlo in mvtnorm), none, and p.adjust's holm, hochberg, hommel, BH, BY, fdr for tests (for intervals any
   p.adjust method other than bonferroni and none becomes bonferroni). An inappropriate method is replaced, usually
   by sidak (tukey with one-sided tests or with results that are not pairwise comparisons). The adjustment is per by
   group; non-estimable cases are excluded before the adjustment. `cross.adjust` adjusts across by groups.
5. **test(joint = TRUE)**: the Wald test of L β = null with L the linear functions (of the by group); linearly
   dependent rows allowed when null = 0 (a reduced set is tested); F with df, or chi-square without; the rows tested
   are returned as the attribute `est.fcns`.
6. **joint_tests**: for each term, the (interaction) contrasts of `contrast` tested jointly; from a model, covariates
   are set at mean ± 1 (`cov.reduce = meanint`) so that their terms are tested; rows of est.fcns standardized to
   length 1; terms with no estimable contrasts omitted.
7. **emtrends**: the difference quotient (f(x + h) − f(x))/h of the reference-grid predictions, h = `delta.var`,
   default 0.001 × the range of the variable in the data; `max.degree` adds a factor `degree` (Newton divided
   differences over degree + 1 points h apart centred at x₀); `var = "log(x)"` uses the chain rule.

## Experiment 1: the reference grid and the weights (lm) (2026-11-29)

`emmeans123-grid.R` → `emmeans123-grid.json`. First run refused by the checker: a list element named `se` (the
name of a reference function); renamed. Unbalanced 3 × 2 with a covariate x; `lm(y ~ A * B + x)`.

1. **ref_grid**: all combinations of the factor levels (first factor fastest), the covariate at its mean
   (3.1733…); `.wgt.` = the cell counts; the linfct rows are the model-matrix rows of the grid; df = the residual df.
2. **emmeans ~ A**: L = the weighted average of the grid rows of each level of A. My candidates (L b, sqrt(L V L'))
   equal R exactly for equal weights (1/2 over B) and proportional weights (the marginal frequencies of B, 9/15 and
   6/15). outer = proportional for one factor averaged over. cells: the weights of B within each level of A (a1:
   2/5, 3/5; ...). flat: equal over the non-empty cells (here all cells, so = equal).
3. by = B gives the cell predictions in tables by B; `at = list(x = 2)`, `at = list(B = "b2")` (B fixed: no
   averaging), `cov.reduce = median`, `cov.reduce = range` (x a two-level variable in the grid); `nuisance = "B"`
   equals averaging over B with equal weights, `weights = "proportional"` with it the proportional result.
4. A covariate interacting with A (`y ~ A * x`): means at mean(x); R prints the note "Results may be misleading due to
   involvement in interactions" (a message, also for `~ A` in `y ~ A * B + x`).
5. **summary**: level 0.90; `infer = c(TRUE, TRUE), null = 15`: columns null, t.ratio, p.value after the limits;
   `side = ">"`: one-sided p = P(T > t). The interval columns are lower.CL and upper.CL with df.

## Experiment 2: contrast methods and adjustments (lm) (2026-11-29)

`emmeans123-contrast.R` → `emmeans123-contrast.json`. First run refused: the strings "pairwise" and "poly" (method
names of contrast) are also names of reference functions (meta's pairwise, stats' poly). The checker now allows
these two strings (a string alone reaches no code; get and match.fun stay forbidden). 4 groups (unbalanced), a second
factor and a covariate; `lm(y ~ G + H + z)`, df 12.

1. **Coefficients** (coef of the contrast, over the means in order): pairwise "g1 - g2", ... (i < j, mean i minus
   mean j); revpairwise "g2 - g1", ordered by the second index then the first ("g2 - g1", "g3 - g1", "g3 - g2",
   "g4 - g1", ...); `pairs(reverse = TRUE)` = revpairwise; trt.vs.ctrl "g2 - g1", ... (ref = 1 default, `ref = 3`
   gives "g1 - g3", "g2 - g3", "g4 - g3"); trt.vs.ctrlk (the last level the reference, "g1 - g4"); dunnett =
   trt.vs.ctrl; consec "g2 - g1", "g3 - g2", ...; poly: the integer orthogonal polynomial coefficients (k = 4:
   −3 −1 1 3; 1 −1 −1 1; −1 3 −3 1) labelled linear, quadratic, cubic (quartic, degree 5, ... beyond); eff "g1
   effect" (1 − 1/k at the level, −1/k elsewhere); del.eff (the mean of the others: 1 at the level, −1/(k − 1)
   elsewhere), label "g1 effect"; mean_chg "g1|g2" (the mean of levels after minus the mean of levels up to: column j
   = −1/j for the first j, 1/(k − j) for the rest); identity (the means themselves, labels the levels); a named list
   of coefficient vectors (labels the names).
2. **Default adjustments**: pairwise, revpairwise: tukey; trt.vs.ctrl, trt.vs.ctrlk, dunnett: dunnettx; consec and
   mean_chg: mvt; eff and del.eff: fdr; poly, identity and given coefficients: none. Messages: "P value adjustment:
   tukey method for comparing a family of 4 estimates", "... sidak method for 6 tests", "... scheffe method with rank
   3", "... mvt method for 3 tests"; intervals: "Conf-level adjustment: ... for 6 estimates".
3. **Adjusted p values**: my candidates equal R: tukey ptukey(√2 |t|, k, df, upper) with k the number of means;
   sidak 1 − (1 − p)^m; bonferroni min(1, m p); scheffe pf(t²/r, r, df, upper) with r = 3 (the rank of the six
   pairwise rows); holm, hochberg, hommel, BH, BY, fdr = p.adjust of the unadjusted p values. **Intervals**: tukey
   qtukey(0.95, k, df)/√2; sidak qt(1 − (1 − 0.95^(1/m))/2, df); bonferroni qt(1 − 0.05/(2m), df); scheffe
   sqrt(r qf(0.95, r, df)); holm, hochberg, hommel, BH, BY, fdr use bonferroni ("Conf-level adjustment: bonferroni").
4. **Replacements**: tukey on trt.vs.ctrl becomes sidak ("sidak method for 3 tests"); tukey for the means
   (`confint(emm, adjust = "tukey")`) becomes sidak for 4 estimates. scheffe on poly and on eff: rank 3. The means
   with bonferroni: 4 estimates.
5. **by**: pairs of `~ G | H`: per H a family (tukey, 4 means); `by = NULL` in summary pools the 12 tests
   (bonferroni for 12). Interaction contrasts (`interaction = "pairwise"`): labels "g1 - g2" and "h1 - h2" in two
   columns `G_pairwise`, `H_pairwise`, coefficients the products, no adjustment; `interaction = c("poly",
   "consec")`. `simple = "G"` = pairs by H; `contrast(emm, "consec", by = "H")`: mvt per H.
6. **dunnettx** differs from Dunnett's exact values in the third digit (0.0040511 next to tukey 0.0038911 for the
   same pairwise t); **mvt** p values (seeded) differ from tukey in the second digit for the smallest p (Monte Carlo
   with absolute error about 1e-3): checked against the multivariate t in experiment 6.

## Experiment 3: glm and transformed responses (2026-11-29)

`emmeans123-glm.R` → `emmeans123-glm.json` (passed the checker first time).

1. **Binomial logit**: means on the logit scale, df Inf, columns `asymp.LCL`, `asymp.UCL`, test column `z.ratio`;
   message "Results are given on the logit (not the response) scale.". `type = "response"`: column `prob`, SE =
   p(1 − p) SE(η) (my candidate, exact), limits plogis of the link limits, message "Intervals are back-transformed
   from the logit scale"; with tests, `null` 0.5 shown on the response scale (the test of η = 0) and "Tests are
   performed on the logit scale". Pairs on the response scale: `odds.ratio` "a1 / a2" = exp(difference), SE =
   ratio × SE, null 1, "Tests are performed on the log odds ratio scale"; the limits exp of the link limits.
   trt.vs.ctrl "a2 / a1", eff "a1 effect" also ratios.
2. **Probit, cloglog**: `prob`, back-transformed; contrasts on these scales are not ratios: the estimate stays on the
   link scale with the note "Note: contrasts are still on the probit scale. Consider using regrid() if you want
   contrasts of back-transformed estimates.".
3. **regrid**: the means become `prob` with SE by the delta method and symmetric limits (p ± z SE, may leave [0, 1]);
   pairs are differences of probabilities; `regrid(transform = "log")`: log of the probabilities, then
   `type = "response"` contrasts are `ratio` (relative risks); `transform = "logit"` back to the logit; "response" =
   the default.
4. **Poisson with offset(log(tt))** in the formula: the grid has tt at its mean (2.2167) and `.offset.` =
   log(mean(tt)); the estimate is η + offset; label `rate`; `offset = 0` and `at = list(tt = 1)` give the rate per
   unit; pairs: `ratio` (the offset cancels). The offset as glm's argument (`offset = log(tt)`): `.static.offset.`
   = mean(log(tt)) (the mean of the offset values, not the log of the mean); `offset = 0` replaces it.
5. **df by family**: gaussian and Gamma (estimated dispersion): the residual df (t, `lower.CL`); binomial, poisson,
   quasipoisson: Inf (quasipoisson's estimated dispersion is in the SE but the df is Inf). Gamma log: `response`;
   Gamma inverse: `response`, the limits reversed by the decreasing inverse (lower from the upper link limit).
6. **Response transformations in lm**: log(y): `response` = exp, pairs `ratio` "c1 / c2"; sqrt(y): `response` =
   η² (SE 2η SE), contrasts stay on the sqrt scale with the note; log(y + 1): "log(mu + 1)" scale, response
   exp(η) − 1; log10, log2: back-transformed, pairs (not run) ratios; I(y/10): "identity" (no rescaling, the values
   on the y/10 scale); 1/y: not detected (no transformation); exp(y) ~: "exp" scale (response log(η)).

## Experiment 4: lmer and glmer (2026-11-29)

`emmeans123-lmer.R` → `emmeans123-lmer.json`. 8 subjects × condition A (3) × t (0, 1), items crossed, 5 rows
dropped. Fits: (1 | S); A * t + (1 + t | S); (1 | S) + (1 | I); ML with (1 | S).

1. **Kenward-Roger is the default** (`emmeans(fit, ~ A)` = `lmer.df = "kenward-roger"`). The SEs use pbkrtest's
   adjusted covariance vcovAdj, the df of a mean = `get_Lb_ddf(fit, l)` (equal to 1e-12). Satterthwaite: the
   unadjusted covariance and lmerTest's df; asymptotic: unadjusted, df Inf.
2. t has two values, so (cov.keep 2) it is a factor of the grid and `~ A` averages over t = 0, 1 (with the
   interaction note for the slope model).
3. vcovAdj's attributes: P (a list of matrices), W (the covariance of the variance parameters), condi.
4. **joint_tests**: F = the Wald F with the adjusted covariance (KR) or the unadjusted (Satterthwaite), but df2 is
   neither KRmodcomp's ddf (32.19) nor lmerTest's: 32.07 ≈ the smallest df of the pairwise contrasts. KRmodcomp's
   F.scaling (0.99999) is not applied. Asymptotic: df2 Inf, columns `F.ratio` and `Chisq` (= df1 × F).
5. **ML fit**: vcovAdj equals that of the REML refit exactly (and W too), but get_Lb_ddf gives other dfs (14.15
   against 10.63 for REML); emmeans' KR means use the ML estimates with these. (Experiment 5.)
6. glmer: df Inf, `type = "response"` as glm; joint tests chi-square.

## Experiment 5: the df of joint tests (2026-11-29)

`emmeans123-joint.R` → `emmeans123-joint.json`. First run refused by the checker twice: reading the data of
experiment 4 from its JSON (files may not be read: the data now come from the same generator and seed) and list
elements named `m` (nls's element; renamed `meth`).

1. The joint df2 is the same for pairwise, trt.vs.ctrl (ref 1 or 3), consec, poly and given rows c1 = (1, 0, −1),
   c2 = (1, −2, 1), and for c1 scaled by 10, but changes when the given rows are reversed (32.07 → 32.09 KR,
   32.02 → 32.05 Satterthwaite; slope model 23.45 → 23.89). So it depends on the basis, not only on the space.
2. KRmodcomp's ddf (32.19) is the same for pairwise and poly (it depends on the space only, as Kenward and Roger).
3. W (2 × 2 for (1 | S): the variance of S and the residual variance; 4 × 4 for (1 + t | S): two variances, the
   covariance and the residual).

`emmeans123-joint2.R` → `emmeans123-joint2.json` (experiment 5b): the rows actually tested (est.fcns) and the df of
each (get_Lb_ddf, lmerTest's contest1D).

4. **est.fcns** is an orthonormal basis of the rows obtained in their order (Gram-Schmidt: pairwise gives (0, 1, 0,
   0), (0, 0, 1, 0) in β; the reversed given rows (0, 2, −1, 0)/√5 and (0, −1, −2, 0)/√5, the second orthogonal to the
   first), signs aside.
5. **df2 = the smallest df of the rows of est.fcns**: KR: min(32.0655, 32.1920) = 32.07, reversed min(32.2222,
   32.0943) = 32.09; slope model 23.4549, reversed 23.8931; Satterthwaite the same with lmerTest's dfs (32.0163,
   32.0453, 23.3939, 23.8433); the term t (one row) its own df. Every case of joint_tests matches (A, t, A:t).
