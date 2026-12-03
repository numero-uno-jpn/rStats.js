# Estimated marginal means and contrasts: emmeans, contrast, joint tests, Kenward-Roger and the multivariate t (1.23.0)

Reference basis: the documentation of emmeans 2.0.4 (`emmeans`, `ref_grid`, `summary.emmGrid`, `contrast`,
`emmc-functions`, `regrid`, `joint_tests`, `emtrends`, `emmip`), pbkrtest (`vcovAdj`, `get_Lb_ddf`, `KRmodcomp`),
lmerTest and mvtnorm (`pmvt`, `qmvt`), and the papers: M. G. Kenward and J. H. Roger (1997), Biometrics 53, 983-997;
U. Halekoh and S. Højsgaard (2014), Journal of Statistical Software 59(9); A. Genz (1992), JCGS 1, 141-149; A. Genz
and F. Bretz (2009), Computation of Multivariate Normal and t Probabilities (Springer). R 4.6.2 public-call results
(x86_64) in `experiments/emmeans123-*.R`, every attempt (the failed ones too) in `experiments/emmeans123-log.md`
(cited as "log n"), summaries on Issue #573. No R or package source was consulted.

## Scope (decided by the user, 2026-11-29; ROADMAP item 12)

- **emmeans**: the reference grid and the marginal means with SEs, df and intervals; `by`, `at`, the weights (equal,
  proportional, outer, cells, flat, a vector), `cov.reduce`, `cov.keep`, `nuisance`, offsets; multivariate responses.
- **contrast** (pairwise, revpairwise, trt.vs.ctrl, trt.vs.ctrlk, dunnett, consec, poly, eff, del.eff, mean_chg,
  identity, given coefficients; `interaction`, `simple`), **pairs**, **emtrends**, **joint_tests**, `test(joint)`.
- **The response scale** of glm, glmer and transformed responses: `type = "response"`, `regrid`.
- **summary**: `infer`, `level`, `adjust`, `by`, `null`, `side`, `df`, `cross.adjust`.
- **Degrees of freedom**: lm (residual), glm (residual or Inf by family), lmer: Kenward-Roger with the adjusted
  covariance (the default), Satterthwaite, asymptotic; glmer Inf.
- **Adjustments**: tukey, scheffe, sidak, bonferroni, dunnettx, mvt (with the multivariate t distribution), none,
  holm, hochberg, hommel, BH, BY, fdr.
- **Plot data** (`/plot`): emmip and the marginal means with intervals.
- **Docs**: the R-to-rStats.js table continued and the analysis guide's chapter 2, English and Japanese.

## What R does (log 0-6)

**The reference grid (log 0.2, 1.1, 4.2, 6).** The variables are those of the fixed part's terms (inside calls:
`log(x)` gives x, `factor(c)` a factor c with its values as levels). Factors at all their levels; numeric variables
reduced by `cov.reduce` (mean by default; a function returning one or more values) unless kept (`cov.keep`, default
"2": at most two distinct values makes a variable a factor of the grid) or given in `at`. Rows: every combination,
the first variable fastest. `.wgt.` = the frequencies of the factors' (and kept covariates') combinations in the data;
covariates in `at` are not counted. The linear functions are the model-matrix rows of the grid (safe prediction).
Offsets: offset() terms are evaluated on the grid (log(mean(t)) for offset(log(t)) with t at its mean); glm's
`offset` argument contributes the mean of its values; `offset = c` replaces both (log 3.4).

**emmeans (log 1.2-1.4).** The mean of a combination of `specs` (and `by`) is the weighted average of the grid rows
over the other variables: equal; proportional (the marginal frequencies of the combinations averaged over); outer
(the product of each variable's marginal frequencies); cells (the frequencies of the cells of that mean); flat (1 for
cells with data). nuisance factors are averaged out of the grid at once with `wt.nuis`. Estimate L b + offset, SE
sqrt(L V L'), df of L. R prints "NOTE: Results may be misleading due to involvement in interactions" when a variable
averaged over interacts with a variable of the means.

**contrast (log 2.1-2.5).** The coefficients of each method (log 2.1), the default adjustments (tukey for pairwise,
dunnettx for trt.vs.ctrl, mvt for consec and mean_chg, fdr for eff and del.eff, none otherwise), labels ("a - b",
"a effect", "a|b", "linear"), interaction contrasts with columns `<var>_<method>` and products of coefficients,
`simple` = the other variables as by, by groups as families.

**Summaries (log 1.5, 2.3-2.4, 3.1-3.6).** Columns: the grid variables, the estimate (`prediction`, `emmean`,
`estimate`, `<var>.trend`, or the back-transformed label `prob`, `rate`, `response`, `odds.ratio`, `ratio`), `SE`,
`df`, `lower.CL`/`upper.CL` (`asymp.LCL`/`asymp.UCL` when df are infinite), `null`, `t.ratio` (`z.ratio`),
`p.value`. Intervals and tests on the linear-predictor scale; back-transformed estimates with delta-method SEs and
back-transformed limits (swapped for decreasing inverses). Contrasts of a log or logit scale become ratios ("a / b")
on the response scale; contrasts of other scales stay on them with R's note. The adjustments (log 2.3): tukey
ptukey(√2|t|, k, df) with k the means of the family, scheffe pf(t²/r, r, df) with r the rank of the rows, sidak,
bonferroni, p.adjust's methods; intervals with qtukey/√2, sqrt(r qf), Šidák's and Bonferroni's quantiles, the
step-wise methods becoming bonferroni; tukey on non-pairwise rows or one-sided tests becomes sidak. The annotations
in R's order: averaging, "Results are given on the … (not the response) scale.", the confidence level, the
conf-level adjustment, "Intervals are back-transformed from the … scale", the p-value adjustment, "Tests are
performed on the … scale".

**glm (log 3.5).** df: the residual df for gaussian, Gamma and inverse.gaussian, Inf for binomial, poisson and the
quasi families. Labels: prob (binomial), rate (poisson), response.

**Response transformations (log 3.6).** log, log2, log10, sqrt, `log(y + c)` ("log(mu + c)"), exp, I() ("identity").

**lmer (log 4-5).** Kenward-Roger by default: SEs from the adjusted covariance, the df of each row from Kenward and
Roger's moment matching (= get_Lb_ddf); Satterthwaite: lmerTest's df and the unadjusted covariance; asymptotic: Inf.
An ML fit: the variance parameters' P, Q, W and Φ_A from the REML refit, but Φ of the ML fit in the df (log,
implementation 1: this reproduces get_Lb_ddf for ML fits to 1e-8). Joint tests: F with the covariance of the method and
df2 = the smallest df of the rows of an orthonormal basis of the hypothesis (Gram-Schmidt in the rows' order), which
depends on the basis (log 5).

**joint_tests (log 0.6, 4.4).** Covariates at mean ± 1; per term (in the model's order) the joint test of its
consecutive (interaction) contrasts; F with df1 the rank and df2, chi-square columns when df2 is infinite.

**emtrends (log 0.7, 6.1).** The forward difference quotient (f(x + h) − f(x))/h of the grid predictions, h = 0.001 ×
the range; `var = "g(x)"` by the chain rule; `max.degree` d > 1: a factor `degree` ("linear", "quadratic", ...) with
the Newton divided differences f[t_0..t_m] at x0 + (j − d/2) h. A variable kept as a factor (two values) stays one.

**The edges (log 7).** One-sided intervals and "P values are right-tailed"; a family of one row is not adjusted;
empty cells give NA means, excluded from the family (tukey's k) and from joint tests (note "e"); lm's weights are the
frequencies of the grid; regrid of an lmer grid keeps each row's df (a contrast the smallest of its rows').

# Choices (decided by me as recommended, 2026-11-29, the user's instruction: "推奨で決めて記録"; reviewed by the user the same day)

The user's review (2026-11-29, after the release): 5 (dunnettx exact), 2 (the columns' form), 3 (a reference to the
data) and 13 (no size limit for mvt) kept as they are, chosen by the user; 9: `delta` (equivalence, non-inferiority
and non-superiority tests), `nesting` (nested factors) and `exclude`/`include` of the contrast methods to be added in
1.24.0 (the user's decision; the other items of 9 stay out). The others (1, 4, 6, 7, 8, 10, 11) were presented as
"keep as they are" and no change was asked for.

1. **Names and entry.** `refGrid`, `emmeans`, `contrast`, `pairs`, `emtrends`, `jointTests`, `regrid`,
   `emmSummary`, `emmConfint`, `emmTest` in a new entry `rStats.js/emmeans` (they need lm, glm, lmer and glmer
   together; the main entry stays small); `pmvt`, `pmvnorm`, `qmvt`, `qmvnorm` in `/distributions`. Options in camel
   case (`covReduce`, `covKeep`, `wtNuis`, `lmerDf`, `deltaVar`, `maxDegree`, `crossAdjust`).
2. **Summaries** are `{ columns, data, messages }`: R's column names, one array per column, R's
   annotations as strings (R prints them under the table).
3. **The data of a fit.** emmeans recovers the data from the fit: lm and glm keep a reference to their
   data frame (not a copy) and the rows they used; lmer and glmer their snapshot. Changing the data frame after an lm
   or glm fit changes its grid (R's recover_data has the same property).
4. **mvt is deterministic.** The multivariate t by a randomised lattice rule with fixed shifts (error
   below 1e-5 for the probabilities); R's is Monte Carlo (absolute error about 1e-3, changing with the seed). Below
   1e-4 the adjusted p value is m × the unadjusted one (Bonferroni's bound, which the exceedance probability
   approaches when the estimates are not almost perfectly correlated; 1 − P has no digits there in either program).
5. **dunnettx is exact.** R's dunnettx is "our own ad hoc approximation" (its formula not documented)
   to Dunnett's distribution with correlations 1/2; it differs from the exact values by up to about 4 % (log 6.6).
   rStats.js computes the exact distribution (a double integral, relative error about 1e-15) for the p values and
   the critical values, so its dunnettx values are not R's. (The alternative, finding R's approximation by probes,
   would reproduce an approximation of a quantity rStats.js can compute exactly.)
6. **KR for ML fits** as pbkrtest (above), not a full REML analysis.
7. **Joint df of lmer fits** as emmeans (the smallest df of the orthonormal basis), not KRmodcomp's
   ddf; lmerContest keeps lmerTest's joint df.
8. **Unrounded tables.** R's joint_tests rounds df2 (2 decimals) and F (3 or 4 digits) in its data frame;
   rStats.js gives the full values.
9. **Not supported** (an error or not offered): `delta` (equivalence tests), `bias.adjust`,
   counterfactuals, `nesting`, `fac.reduce`, `weights = "show.levels"`, a formula or external function in
   `cov.reduce`, two-sided specs (`pairwise ~ A`: use contrast), `contr` in emmeans, `exclude`/`include` of the
   contrast methods, `transform` names beyond those listed, the `(confounded)` rows of joint_tests.
10. **Non-estimable rows** (rank-deficient lm and glm): NaN, no note column (R's data frame, log 7.5);
    `emmTest(joint: true)` of a group with a non-estimable row: NaN with note "nonEst" (R throws an error).
11. **emtrends** uses R's forward difference quotient (the documented definition), not the exact
    derivative, so that the values are R's.
12. **regrid's df** (R's, log 7.10): each new row keeps its df; a contrast of regridded rows takes the smallest df of
    the rows it involves.
13. **mvt has no size limit** (as R): 29 consecutive contrasts take about 13 s; tukey, sidak and dunnettx
    stay fast.

# Departures from R (R's errors are not imitated; the user, 2026-11-27)

- **Scales** (log 7.8): with the response, a covariate or the weights scaled by 1e±300, R's SEs become Inf, NaN or 0
  (and its tukey family "2.56155 estimates"); rStats.js keeps the covariance with column exponents and gives the same
  t, p, df and F and proportionally scaled estimates, SEs and limits for every scale (also where R is right but
  inaccurate: x × 1e−300, SE 0.2728 in R, 0.1125 the true value).
- **Non-estimable slopes** (log 7.8): x + 1e15 is aliased with the intercept in lm; R's emtrends reports 0 with SE
  0, rStats.js NaN (not estimable; the estimability checked in scaled columns).
- **Clamped back-transformations** (log 7.7): R's binomial linkinv floors probabilities and odds ratios at 2.2e-16;
  rStats.js does not (an odds ratio of exp(−41) is 1.4e-18).
- **tukey p values below about 1e-8**: rStats.js's ptukey computes the upper tail directly; R's loses relative
  accuracy there (log 2.3: 3.1151e-9 in R, 2.8909e-9 in rStats.js for t = −17.8, df 12, k 4).
- **mvt** (Choice 4) and **dunnettx** (Choice 5).
- The step of emtrends below the spacing of floating-point numbers at x is raised to it (R's quotient is 0).

# Implementation (2026-11-29)

- `src/models/emmGrid.ts`: the model of a fit (coefficients, the covariance as sd² × C so that squares of extreme
  scales do not overflow, the null basis of aliased columns, the data at the rows used, the df, the links and
  transformations, the terms) and `refGrid`.
- `src/models/emmeans.ts`: emmeans, contrast, pairs, the summaries and adjustments, emmTest (joint), jointTests,
  regrid, emtrends.
- `src/models/kenwardRoger.ts`: vcovAdj and the df, from Kenward and Roger with V linear in the variance parameters,
  on a standardised problem (σ² = 1, columns divided by powers of two).
- `src/distributions/mvt.ts`: pmvt, pmvnorm, qmvt, qmvnorm (Genz's separation of variables with his ordering,
  singular matrices by the rows attached to their last free variable, the χ factor of the t from a table).
- `src/models/mixedPredict.ts`: `mixedFixedRows` (the fixed-effects rows of new data for lmer and glmer).
- `src/models/formulaPredict.ts`: the formula information keeps the data and the rows; manova fits keep it too
  (multivariate responses as R's mlm).
- `src/plot/emmeans.ts`: emmipData and emmPlotData.

# Edge-case plan (from the start; every published function on every axis)

Scales 1e±300 of the response, of covariates and of weights; covariates with a large common part (1e15 + x); empty
cells and non-estimable means (rank-deficient fits), one-level factors, a single mean in a family, families of one
row; singular lmer fits (a variance of 0), KR with tiny and huge variance ratios; glm with separation (huge
estimates), probabilities near 0 and 1 on the response scale (back-transformation underflow/overflow, the delta
method), log scales with huge contrasts (ratio overflow); mvt with perfectly correlated rows, many rows, one-sided
tests; dunnettx and tukey at tiny and at large p; weights with zeros; missing values in the data; large n (KR's
n × n cost); every function with every option.

# 1.24.0: delta, nesting, exclude/include (Issue #574)

Scope decided by the user in the review of 1.23.0's Choices (2026-11-29): summary's `delta` (equivalence,
non-inferiority and non-superiority tests), nested factors (`nesting`) and `exclude`/`include` of the contrast
methods. R 4.6.2 public-call results (x86_64) in `experiments/emmeans124-*.R`, every attempt in
`experiments/emmeans124-log.md` (cited as "log124 n"). No R or package source was consulted.

## What R does

**delta (log124 0.1, 1, 1b).** With δ > 0: nonsuperiority (side −1) t = (Q − θ₀ − δ)/SE, lower-tail p;
noninferiority (side 1) t = (Q − θ₀ + δ)/SE, upper-tail p; equivalence (side 0, the default) t = (|Q − θ₀| − δ)/SE,
lower-tail p (TOST). The equivalence test counts as one-sided for the adjustments (tukey, scheffe and dunnettx become
sidak); the intervals are not affected (two-sided for side 0, with the adjustment as given). Negative δ is taken as
|δ|; a vector or NA is an error; δ = 0 gives the ordinary tests. joint tests ignore δ. Annotations, after the
P-value and cross-group adjustments: "Statistics are tests of equivalence with a threshold of 1"
("nonsuperiority", "noninferiority"; δ with 5 significant digits), then "P values are left-tailed" (right for
noninferiority), then "Tests are performed on the … scale". mvt for equivalence uses the correlation of the estimates.
Also without δ, R puts "P values are …-tailed" before "Tests are performed on the … scale" (log124 1b.1; 1.23.0 had
the reverse order).

**Nesting (log124 0.3, 2, 2b).** Detected (1) from the data: a factor A is nested in B when every level of A occurs
with a single level of B (all levels; the first of two relabelings only), (2) from the terms: in an interaction term,
the factors without a main effect are nested in the term's factors that have one. R prints "NOTE: A nesting structure
was detected in the fitted model:\n    drug %in% route" (several: "state %in% country, city %in% (country*state)",
grouping factors in the grid's order). `nesting` overrides: a string "A %in% B, C %in% (A*B)" (or a vector of them),
a named list, NULL (none); unknown variables: an error. The reference grid shows only the combinations of a nested
factor and its grouping factors that occur. emmeans carries the grouping factors of a nested factor in the means
(`drug route`, after specs and by), and averages in stages: first the factors averaged over that group no other
averaged factor (in the grid's order), then their grouping factors, and so on, each stage with the weights rule on
the previous stage's grid (equal and flat: hierarchical means; proportional, outer, cells: frequencies). Contrasts of
means of a nested factor with its grouping factor as by: per nest, columns by first; without by: across all
nests, labels "drug route". tukey uses each by group's own number of means; the annotation names the last group's;
scheffe "rank (varies)" when the groups' ranks differ. joint_tests: a term with a nested factor is labelled with its
grouping factors ("route:drug") and tests the contrasts of the nested factor within each nest.

**exclude / include (log124 0.2, 3).** The method on the included levels only (0 elsewhere), for pairwise,
revpairwise, trt.vs.ctrl (ref a position among all levels or a label; ref excluded: error "'exclude' set cannot
overlap with 'ref'"), trt.vs.ctrlk (ref the last level), dunnett, consec, mean_chg, eff, del.eff, identity; families
of the included levels (tukey) or the tests. Both given: error. poly ignores them; unknown labels and invalid indices
are silently ignored; duplicates give inconsistent families; fewer than two levels left: "(nothing)" rows.

# Choices of 1.24.0 (decided by me as recommended, 2026-11-29, the user's instruction "推奨で決めて記録"; reviewed by the user one by one the same day)

The user's review (2026-11-29): 14, 16, 18, 19, 20 and 21 kept as they are; 15 decided separately (below); 17 kept,
except that `nesting` given together with a grid (ignored before) is now an error.

14. **delta in the summaries only** (kept, the user): `delta` is an option of emmSummary and emmTest (`side` as before,
    with the spellings "equivalence", "noninferiority", "nonsuperiority", "both", 2, "+", "-"); R also stores a delta
    given to emmeans() or contrast() as a default (not offered). Negative δ as R (|δ|); a vector, NaN or ±Infinity
    other than +Infinity: an error ("'delta' must be a single non-negative number"... R accepts Inf: allowed).
15. **mvt for equivalence uses the correlation of the statistics** (R's error not imitated; the user's decision,
    2026-11-29, after an outside review). (|Q_j − θ₀| − δ)/SE_j behaves near the boundary as s_j (Q_j − θ_j)/SE_j with
    s_j the sign of Q_j − θ₀, so its correlation is s_i s_j ρ_ij; R uses ρ_ij (log124 1b.2: 0.0027574 in R, 0.0025922
    here for a pair of estimates of opposite signs; the same when the signs agree). The review (log124 9) found no
    sign handling in R's code for this case and points out that with ρ_ij > 0 and opposite signs R's adjusted p values
    are too small (the FWER is not controlled). The signs are the estimates' (a plug-in, as the review recommends over
    R's; the maximum over all sign patterns, which bounds the FWER strictly but costs 2^(k−1) evaluations and is more
    conservative, was not chosen). Reported by the user: rvlenth/emmeans#598 (answer awaited).
16. **The order of the annotations** without δ follows R (fix of 1.23.0; kept, the user).
17. **nesting** (kept, the user, with the change at the end): an option of refGrid/emmeans/emtrends/jointTests: a string (or strings) "A %in% B,
    C %in% (A*B)", a record `{ C: ["A", "B"] }` (a string for one grouping factor), or null (none); detected as R
    otherwise, the note in the grid's `messages`. The grid keeps only the combinations in the nests (R keeps the
    others with weight 0 and hides them). `nesting` on an EmmGrid result: the grid's own (no re-detection); `nesting`
    given with a grid (emmeans or jointTests of a grid) is an error (it was silently ignored; the user, 2026-11-29).
18. **Weights with nesting** (kept, the user): in stages as R; "proportional" for a hierarchy of three levels gives the
    staged frequencies (R: error "Nonconforming number of weights -- need 0"); a numeric weights vector with nesting:
    an error (R's check is against an unspecified stage).
19. **jointTests with nesting and `by`** (kept, the user): an error (R: only "(confounded)" rows with NA). Nested terms combined with
    factors other than their grouping factors: the contrasts of the nested factor within each nest times the
    consecutive contrasts of the others.
20. **exclude/include** (kept, the user): options of contrast and pairs (positions 1-based among the levels of a by
    group, or labels); unknown labels, positions out of range or not integers: an error (R ignores them silently);
    duplicates count once (R's family is inconsistent); fewer than two levels left (one for identity): an error (R:
    NA rows); with poly or with interaction contrasts: an error (R ignores them, or gives NA rows).
21. **Interval columns when no df is finite** (all NaN; kept, the user): asymp.LCL/asymp.UCL as R (log124 2.8).

# 1.35.0: bias.adjust, two-sided specs, mult.levs, counterfactuals, (confounded) (the rest of ROADMAP's list)

Scope (the plan of 2026-12-03, session 54): the items of ROADMAP's "決めて含めていないもの" for emmeans: `bias.adjust`
(and `sigma`), counterfactuals, two-sided specs, `mult.levs`, the `(confounded)` rows of joint_tests and the comparison
arrows of `plot(emm, comparisons = TRUE)`. R 4.6.2 public-call results (x86_64) in `experiments/feat135-emmeans-*.R`,
every attempt in `experiments/feat135-emmeans-log.md` (cited as "log135 n"). No R or package source was consulted;
the help pages and the CRAN vignettes (xplanations, transformations, messy-data) were read as documentation.

## What R does

**bias.adjust (log135 0.1, 1, 2.3, 4.2).** With `type = "response"` and a transformation h (the inverse link and/or
response transformation): estimate h(η) + h''(η) σ²/2, SE |h'(η) + h'''(η) σ²/2| × SE, the interval limits that
function of the link-scale limits (all rows swapped when the first row's come out decreasing), the null column the
function at the null; tests unchanged; the annotation "Bias adjustment applied based on sigma = 0.095538" last
("(various values)" for a vector, recycled over the rows with R's recycling warning). σ: given to the summary, else
the grid's: sigma(fit) for lm, lmer and gaussian glm fits (also with a log link), else none; given to ref_grid/emmeans
it is used for any family. No valid σ (none, negative, NA): "Bias adjustment skipped: No valid 'sigma' provided\n(And
perhaps bias.adjust should NOT be used; see ? summary.emmGrid)" and no adjustment. Contrasts and regridded grids have
no σ. `regrid(bias.adjust = TRUE)` regrids the adjusted values (also before a new scale); ref_grid's `regrid` with
`bias.adjust` the same. R differentiates numerically (1e−9 relative off the closed forms; its adjustment vanishes for
η of 1e75 and more under sqrt).

**Two-sided specs (log135 0.2, 2.1, 4.5).** `method ~ specs | by` gives the list (emmeans, contrasts) (emtrends:
emtrends, contrasts) with `contrast(means, method)`; `adjust` given to emmeans goes to the contrasts (one-sided: to the
means); an unknown method is an error.

**mult.levs (log135 0.3, 2.2).** The factors of a multivariate response after the model's variables, the combinations
in expand.grid order (the first fastest) one per response; `.wgt.` the frequencies of the model's factors; a wrong
total: an error; with mult.names R renames the first factor (its help page says it ignores mult.levs); joint_tests: the
terms of (model terms) × M1 × M2 … ordered by degree (one factor too: G, H, rep.meas, G:H, …).

**Counterfactuals (log135 0.4, 3.1-3.6, 4.3).** The grid `actual_A …, A …` (the actual factors first, then the
counterfactual variables, the first fastest), each row the mean over the observations with those actual levels of
h(x_i(c) β), x_i(c) the observation's row with the counterfactual variables set to c, on the response scale (no
transformation left); `.wgt.` the summed prior weights of each actual group (with prior weights R's means are the
unweighted means within each group). emmeans: cells weights whatever is given; a counterfactual variable outside the
specs is kept at its actual level (rows with A != actual_A left out); the note on interactions for the variables
averaged over the observations; `at` on a counterfactual factor restricts its actual levels too. A covariate: its
reduced value, no actual factor. lmer: R fails.

**(confounded) (log135 0.5, 3.6, 4.4).** Per by group, F = (r_all F_all − r_terms F_terms) / (r_all − r_terms) with
F_all the joint test of all the estimable contrasts of the grid and F_terms that of the terms' rows together, when
r_all > r_terms; R computes it from its F values rounded to 3 decimals; `showconf = FALSE` drops it. Two or more empty
cells in some models: R fails ("numbers of columns of arguments do not match").

**Comparison arrows (log135 0.6, 3.7; experiments/feat135-arrows-log.md, "arrows" 1-4).** Found from R's outputs
(emmeans documents only the aim and "an ad hoc weighted regression"). Within each by group, with the means sorted,
e_ij the margin of error of the pairwise comparison (the CI half-width of `pairs()` with plot's `adjust`, default
tukey, at level 1 − `alpha`, on the linear-predictor scale) and d_ij = m_j − m_i: the arrows minimize
Σ_{i<j} w(d_ij/e_ij) (R_i + L_j − e_ij)² + Σ_i [(L_i − T_i)² + (R_i − T_i)²], T_i = min_j e_ij / 2 (over every other
mean of the group), with w(x) = [x · max(3, 13 − 20 (x − 1)²)]² (so w(0) = 0: tied means do not count). Then an
arrow whose tip passes the lowest (highest) mean is set to the end of the range widened by 2% of the range at that
end (not merely cut there). The left arrows of the means tied with the lowest and the right arrows of those tied with
the highest are NA (also for means differing by 5e−16). Only the d_ij and e_ij matter (not the individual SEs, not
the order of the levels); there is no special case for equal e (it is the limit). Each pair whose arrows contradict
the comparison (significant d > e with R_i + L_j ≥ d, or not significant with R_i + L_j < d) gives the warning
`Comparison discrepancy in group "g", A - B:\n    Target overlap = t, overlap on graph = o`, t = (e − d)/e and
o = (R_i + L_j − d)/(R_i + L_j) rounded to 4 decimals, A the level earlier in the grid; a negative arrow stops with
`Aborted -- Some comparison arrows have negative length!\n(in group "g")`. With `type = "response"` the ends are
back-transformed (`lcmpl` = h(η − L), `rcmpl` = h(η + R)); `int.adjust` changes only the intervals. Reproduced to
1e−13 on every case of the three experiments.

# Choices of 1.35.0 (decided by me as recommended, 2026-12-03: 推奨どおりに決めた (ユーザーの確認待ち))

22. **Names**: `biasAdjust` and `sigma` (emmSummary/emmConfint/emmTest, refGrid/emmeans/emtrends, regrid), `multLevs`,
    `counterfactuals`, jointTests' `showconf`, emmeans' and emtrends' `adjust`; the types `EmmList` and `EmtrendsList`.
    A two-sided formula is a string ("pairwise ~ A"): the overloads of emmeans and emtrends return the list for string
    literals with a "~" after a name (a `string` variable is typed as a grid: the runtime value is the list). R's
    `contr` argument is not offered (R recommends against it; the formula does the same).
23. **Closed-form derivatives** h'' and h''' for every named link and response transformation (and their compositions;
    central differences of dμ/dη only for power links and ordinal links), not R's numerical ones: R's values differ by
    about 1e−9 relative (up to 5e−6 in the SE of the inverse link at 0.1) and its adjustment is lost at large η
    (NEW-emmeans-1). (Alternative: imitate a numerical derivative whose step is not documented.)
24. **Limits of a bias-adjusted function**: as R, all rows swapped when the first row's limits are decreasing (one
    case, σ = 3 on a logit, where the function is not monotone). One-sided intervals: the infinite limit is ±Inf (R's
    numerical derivative at Inf gives NaN).
25. **sigma**: the fit's for lm, lmer and gaussian glm fits, none otherwise (glmer included: the vignette's advice is a
    total SD from VarCorr, which the user gives); a sigma given to refGrid/emmeans is used for every family (as R does,
    not as its help page says); contrasts and regridded grids have none (R's warning when a bias adjustment is asked).
    A vector σ is recycled over the rows with R's warning when the rows are not a multiple of its length.
26. **regrid's biasAdjust**: an option of regrid (default false, not the grid's), and refGrid's `regrid` option uses
    refGrid's `biasAdjust`, as R.
27. **adjust** in emmeans/emtrends options: the contrasts' with a two-sided formula, the means' otherwise (R's
    documented rule); not in emmipData's options.
28. **multLevs with multName**: an error (R renames the first factor, contrary to its help page); a name of a model
    variable: an error (R: an empty grid); duplicate levels: an error; for non-multivariate fits: an error. The order of
    jointTests' terms of a multivariate response follows R (a fix of 1.23.0 for models with interactions).
29. **counterfactuals**: an error for ordinal and multivariate fits and with nuisance, nesting or regrid (R: not
    supported or "no guarantees"); lmer and glmer fits are allowed (R fails for lmer: its value is the
    G-computation the documentation defines; for lm/lmer it equals the proportional-weights means, checked); a
    covariate is allowed (its reduced value); `weights` given to emmeans are ignored on a counterfactual grid (as R,
    documented); with prior weights the estimates are R's and the SEs the delta-method SEs of those estimates (R's are
    not, NEW-emmeans-2; the outside reader's rule was checked and does not give R's SEs: Choice 34).
30. **(confounded)** from the unrounded F values (Choice 8; R's from its rounded ones: up to about 2e−3 in F); df2 that
    of the joint test of all the consecutive contrasts of the grid, its estimable part made as R's (Choice 35; R's df2
    rounded to 2 decimals, not imitated); shown by default (showconf true), as R.
    Where R fails (two empty cells, scales 1e−300, three factors with three empty cells) rStats.js gives the tests.
31. **Comparison arrows: implemented by R's rule found from its outputs** (推奨どおりに決めた (ユーザーの確認待ち); replaces "not implemented"; two more
    designed experiments, feat135-arrows-log.md, found the weights and the targets). emmPlotData's options
    `comparisons` (default false), `comparisonAdjust` (R's `adjust` of plot; default tukey; a new name because
    emmPlotData's `adjust` already is R's `int.adjust`) and `alpha` (default 0.05); the columns `lcmpl` and `rcmpl`
    (NaN for R's NA); R's warnings in `meta.warnings` (a new field, an empty array otherwise) with R's text; a negative
    arrow throws R's message. (Alternatives: no arrows; arrows of a documented method of our own, which would not be
    R's.)
32. **Details of the arrows not fixed by R's outputs** (decided as recommended): (a) a mean is tied with the lowest
    (highest) when it differs by at most 1e−12 × max(|lowest|, |highest|, range) (R's own tolerance is not known; it
    treats 5e−16 as a tie); (b) d/e is capped at 1e4 in the weight (w ≤ 9e8) so that the normal equations stay well
    conditioned (R's arrows were seen up to d/e = 20; above the cap the comparison is a constraint met to about 1e−9
    and the arrows change by about that much); (c) a group with a mean or margin that is not a finite number, or a
    margin 0 (a non-estimable mean, a perfect fit), gets no arrows (NaN) instead of an error (R not checked);
    (d) with `type: "response"` the ends are the inverse link of the ends on the linear-predictor scale, not swapped
    for a decreasing inverse (R checked only for the log link); (e) the check counts a comparison as significant when
    d > e (the vignette's rule), so pairs with d = e to rounding may or may not warn, as in R.

# Departures from R (1.35.0)

- Comparison arrows: the weight's d/e capped at 1e4 (Choice 32b); the tie tolerance of the missing arrows (32a); no
  arrows instead of an error for non-finite means or margins (32c). Unchanged since 1.23.0 and seen again with the
  arrows: emmPlotData names the limits `lower.CL`/`upper.CL` also for df Inf (R: `asymp.LCL`/`asymp.UCL`), and with
  `type: "response"` its `SE` is the back-transformed one (R's plot data keep the linear predictor's SE).

- Bias adjustment: closed-form derivatives (Choice 23); R's adjustment lost for sqrt at η ≥ 1e75; R's log
  back-transformation floors at 2.2e−16 (the values of a response × 1e−150 are all 2.2e−16 in R); one-sided limits Inf
  (R NaN).
- Counterfactuals: lmer allowed (R fails); SEs with prior weights (NEW-emmeans-2); scales (R's SEs NaN for a response
  × 1e300).
- (confounded): unrounded F; df2 unrounded (R: 2 decimals); computed where R fails. With several non-estimable
  directions the df2 of a term can differ slightly from R's (Choice 35).
- multLevs with multName and with a model variable's name: errors (Choice 28).

# Implementation (2026-12-03)

- `src/models/emmGrid.ts`: the transformations' second and third derivatives (`transformDerivatives`, `linkDerivatives`,
  the chain rule for a link with a response transformation), the grid's `sigma`, `biasAdjust`, `multVars` and
  `counterfactuals`, `multLevs` and the call of the counterfactual grid in buildGrid.
- `src/models/emmeans.ts`: the bias adjustment of the summaries and of regrid (`biasOf`), two-sided specs
  (`twoSidedSpecs`, the overloads), the counterfactual grid (`counterfactualGrid`) and its averaging in emmeans, the
  (confounded) rows of jointTests, the estimable part without rounding residues, the terms of a multivariate response.

# 1.35.0, emmfix: the four unresolved items against the outside reader's answer (2026-12-03)

The answer (experiments/emmixed135-chatgpt-answer.md, items 1-4: the outside reader read emmeans' source and wrote the
rules in words and formulas; the clean room kept: I read only the answer, R's outputs and help pages) was checked
against R in five experiments (`experiments/feat135-emmfix-1.R` to `-5.R`, the help pages in `-help.R` and
`-help2.R`; the record `experiments/feat135-emmfix-log.md`, with the candidates that failed). The fixture
`test/fixtures/emmeans135.json` holds them as `emmfix1` to `emmfix5` (oracle copies `oracle/_emmeans135-emmfix*.R`).

## What R does

- **Nesting of covariates** (log 1.3, 2.3): the terms' rule of the nesting detection (an interaction's variables
  without a main effect are nested in those with one) counts a covariate with two values or more in the grid as a
  factor: `y ~ A + B + A:x` with x at two values has "x %in% A" (R's note), `y ~ x + A:x` "A %in% x"; with x at one
  value, or `y ~ A:x` (no main effect), none. The grid keeps every combination (the covariate's values are the
  grid's, not the data's).
- **Weights within nests** (NEW-emmixed-6, log 1.2): with x %in% A the means of A with `weights = "proportional"`
  (and "outer") have each level's own frequencies of B (the cells' weights), x equally weighted: the frequencies of the
  combinations averaged over are counted within each level of the grouping factor, not summed over it. The means of B
  (A and x averaged over) have A's marginal frequencies. With `y ~ A + B + B:x` (x %in% B) the means of A have B's
  marginal frequencies. The answer's rule ("the two values of x equally weighted, the levels of the factors in
  proportion to the data's frequencies") holds for x, but the frequencies are those within the nest.
- **The effects of joint_tests** (log 1.1, 2.2, 3.1): every set of the grid's variables (two values or more, not `by`)
  within some model term, by their number of variables, then in the grid's order (`y ~ A:x` tests A, x, A:x;
  `y ~ A:x + B` A, x, B, A:x; `y ~ A:x:B` all seven; `y ~ x:z` x, z, x:z); a nested variable is tested with its
  grouping factors and the effect placed by that size (C %in% (A*B): A, B, A:B, A:B:C; the hierarchy city in state in
  country with trt and x: country, trt, x, country:state, country:state:city). The covariates at x̄ ± 1 (any symmetric
  interval gives the same F); `cov.reduce = symmint(0)` drops A of `y ~ A:x` (its contrasts are 0 at 0). This is the
  answer's item 3 (the variables of an interaction tested alone too, the covariate at x̄ ± 1), completed by the nesting
  above: with a main effect the nested variable is not tested alone (`y ~ A + B + A:x`: A, B, A:x with 3 df).
- **The (confounded) df2** (NEW-emmeans-3, log 2.1): R's df2 is that of its joint test of all the consecutive
  contrasts of the grid (6.52 = test(contrast(rg, "consec"), joint = TRUE)), as the answer says; pairs give 6.12 and
  eff 6.73 (the df depends on the basis: the smallest df of the rows of est.fcns, log 5.5 of 1.23.0). The est.fcns of
  a set of rows with non-estimable ones are the Gram-Schmidt basis of the rows c'L, the c's the columns of the complete
  Q of the Householder QR of M = L N (N the null basis) after its first rank(M) columns: the consec rows c2, c3, c4, c1
  for one empty cell (rStats.js took the projections of the unit vectors: c1, c2, c3, c4, df 6.29). Reproduced for
  consec, pairs and eff (signs aside) and two fits (at the boundary and not). With three non-estimable directions
  (ubds) R's null basis is that of an SVD (the help page of nonest.basis), another basis of the null space than
  rStats.js's, and the df2 of the term A:B:C differs (67.02 against 67.07; with R's null basis the construction gives
  R's rows); the other rows agree.
- **Counterfactuals with prior weights** (NEW-emmeans-2, log 2.4): the answer's gradient (aᵢ = wᵢ h'(ηᵢ) /
  (Σ_G w / |G|), L_G = Σ aᵢ Xᵢ / |G|: the prior-weighted mean of the gradients) gives R's SEs only for the rows of the
  first counterfactual level of glm fits (poisson, binomial), not for the others, and for no row of an lm. Without the
  1/|G| the SEs are |G| times larger. R's estimates are the unweighted means (as found before). Not explained; not
  implemented.

# Choices of 1.35.0, emmfix (decided by me as recommended, 2026-12-03: 推奨どおりに決めた (ユーザーの確認待ち))

33. **Nesting of covariates and the weights within nests**: as R (above), for refGrid/emmeans/jointTests and every
    function built on the grid (R's note in the grid's messages; `nesting: null` turns the detection off as before).
    `proportional` and `outer` count the frequencies within the levels of the kept grouping factors of a nested
    variable averaged over (with nested factors `proportional` is unchanged; `outer` with nested factors now also takes
    the margins within the nests, as R: experiment 5, C %in% A with B crossed). jointTests' `by` is allowed when no `by` variable is nested
    or groups a nested one (`y ~ A + B + A:x` by B, as R); otherwise an error as before (R: rows of NA). A covariate
    kept with `cov.keep` and nested keeps the combinations of the data (not checked against R). (Alternative: no
    nesting of covariates; R's means differ as in NEW-emmixed-6.)
34. **Counterfactual SEs with prior weights**: unchanged (the delta-method SE of the estimate). The answer's rule was
    checked and gives R's SEs for one block of rows only; R's SEs are not those of its estimates. (Alternative:
    imitate an unexplained rule.)
35. **The estimable part of a set of rows**: the c's from the Householder QR of M (LINPACK's conventions), as R; with
    several non-estimable directions the null basis is rStats.js's (R's comes from an SVD, not reproduced), so a joint
    test's df2 for lmer fits can differ slightly (0.05 in the example). R's rounding of df2 (2 decimals) and F (3
    decimals) is not imitated.
36. **The effects of jointTests**: R's rule (above). The 1.34.1 rule (a factor of a term whose complement is not a term
    tested by its levels, BUG-emmixed-9) is replaced by the nesting of covariates, which gives the same tests in the
    cases it was made for (fuzz cases 339, 342, 345, 346, 358 and probe 1).

## Implementation (emmfix)

- `src/models/emmGrid.ts`: the covariates with two values or more in the terms' rule of `detectNesting`; no data
  combinations for a nest with a covariate.
- `src/models/emmeans.ts`: the weights within nests (`averageStage`), the effects of `jointTests` (every set within a
  term, ordered), `by` with nesting, `nestedTermTest` per `by` group, `estimablePart` from the QR.
- `src/models/emmLinalg.ts`: `householderComplement`.
