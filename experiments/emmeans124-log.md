# 1.24.0 (estimated marginal means, continued: delta, nesting, exclude/include): the record of the trial and error

The clean-room evidence for how emmeans behaves in the parts added in 1.24.0 (Issue #574): every attempt in order,
the failed ones too, with what each showed. Nobody read the source of R or of the packages; each finding comes from
the documentation (the help pages, read as text with `tools::Rd2txt` on `tools::Rd_db("emmeans")`, and the vignettes'
text in `system.file("doc", package = "emmeans")`: documentation only, no code of the package) and from the output
of exported functions compared with candidate formulas written for these experiments. All runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, emmeans 2.0.4, mvtnorm of the 2026-10-23 snapshot), scripts checked with
`scripts/r-experiment-check.mjs` and run with `experiments/rx.sh <name>`.

## Experiment 0: the help pages and vignettes (2026-11-29)

The help pages `summary.emmGrid`, `emmc-functions`, `contrast`, `ref_grid`, `emmeans`, `joint_tests` printed as text,
and the vignettes `messy-data.Rmd` (section "Nested fixed effects") and `confidence-intervals.Rmd` (section "Testing
equivalence, noninferiority, and nonsuperiority") read as text (the scripts use the package tools and readLines on
the documentation, which the checker does not allow; they read documentation only and are not kept as experiments).
What they state:

1. **delta** (summary.emmGrid): "Numeric value (on the linear-predictor scale). If zero, ordinary tests of
   significance are performed. If positive, this specifies a threshold for testing equivalence (using the TOST or
   two-one-sided-test method), non-inferiority, or non-superiority, depending on side." **side**: left-tailed (-1,
   "-", "<", "left", "nonsuperiority"); right-tailed (1, "+", ">", "right", "noninferiority"); two-sided (0, 2, "!=",
   "two-sided", "both", "equivalence", "="). The section "Tests of significance, nonsuperiority, noninferiority, or
   equivalence": with θ₀ the null and Q the estimate, nonsuperiority t = (Q − θ₀ − δ)/SE with the lower-tail p;
   noninferiority t = (Q − θ₀ + δ)/SE with the upper-tail p; equivalence t = (|Q − θ₀| − δ)/SE with the
   **lower**-tail p ("t is the maximum of t_nonsup and −t_noninf": the less significant of the two one-sided
   tests). The note: null and delta are on the linear-predictor scale whatever `type`; with type = "response" the
   null shown is back-transformed, delta is not.
2. **exclude / include** (emmc-functions): pairwise, revpairwise, opoly, trt.vs.ctrl, eff, del.eff, consec,
   mean_chg, helmert and identity take `exclude` (integer indices or level labels "to exclude from consideration.
   These levels will receive weight 0 in all contrasts") or `include` (the complement; both given is an error).
   poly.emmc (equally spaced) has no exclude in its usage; opoly's default scores are subsetted. trt.vs.ctrl: an
   overlap of `ref` and `exclude` is an error. eff/del.eff weights may be the length of the levels or of the
   included ones. identity: "the identity matrix ... minus any columns specified in exclude". The example:
   `pairs(warp.emm, exclude = 2)` is the same as `exclude = "M"`, `include = c("L", "H")`, `include = c(1, 3)`.
3. **Nesting** (ref_grid, emmeans, contrast; vignette messy-data): "Having a nesting structure affects marginal
   averaging in emmeans in that it is done separately for each level (or combination thereof) of the grouping
   factors." Detected in two ways: "first, by identifying factors whose levels appear in combination with only one
   level of another factor; and second, by examining the terms attribute of the fixed effects. In the latter
   approach, if an interaction A:B appears in the model but A is not present as a main effect, then A is deemed to
   be nested in B." A message is displayed when nesting is detected. `nesting` overrides the detection: a named list
   (factor = its grouping factors), a character string "A %in% B, C %in% (A*B)" (parentheses optional, several
   separated by commas or as elements of a vector), or NULL (no nesting). emmeans "insists on carrying along any
   grouping factors that a factor is nested in"; in contrast, "any grouping factors involved are forced into service
   as by variables, and the contrasts are thus computed separately in each nest"; with a `by` the contrast itself
   becomes a nested factor in the result. joint_tests "is flaky with models having nested fixed effects".

## Experiment 1: delta and side (2026-11-29)

`emmeans124-delta.R` → `emmeans124-delta.json` (passed the checker first time). The lm of 1.23.0's experiment 2
(`y ~ G + H + z`, 4 groups, df 12), its means and pairs; a poisson glm `cnt ~ G + H`.

1. **The candidates of the help page are exact** (t and p of equivalence, noninferiority, nonsuperiority with
   adjust = "none", `candidates` in the JSON).
2. **side spellings**: 0, 2, "!=", "two-sided", "both", "equivalence", "=" and no side give the equivalence test with
   delta > 0; -1, "-", "<", "left", "nonsuperiority" nonsuperiority; 1, "+", ">", "right", "noninferiority"
   noninferiority.
3. **Annotations** (attr "mesg"), in this order: averaging, the P value adjustment, "Statistics are tests of
   equivalence with a threshold of 1" (nonsuperiority, noninferiority), "P values are left-tailed" (right for
   noninferiority; equivalence is left-tailed), then "Tests are performed on the log scale" with type = "response"
   (glm). The threshold printed with 5 significant digits (log(1.25) → 0.22314).
4. **Adjustments**: the equivalence test counts as one-sided: tukey, scheffe and dunnettx become sidak (R prints a
   note "adjust = "tukey" was changed to "sidak" because "tukey" is not appropriate for one-sided inferences" as a
   message); sidak, bonferroni and the p.adjust methods act on the one-sided p values; mvt is kept (left-tailed).
5. **Intervals are not affected by delta**: `summary(pw, infer = c(TRUE, TRUE), delta = 1)` keeps the two-sided
   tukey intervals (the conf-level adjustment "tukey method for comparing a family of 4 estimates") while the tests
   are sidak; with side ">" the intervals are one-sided (upper Inf) as without delta. `confint(pw, delta = 1)` is
   the plain confint.
6. **null with delta**: t = (|Q − null| − δ)/SE; the null column is shown when null is given (or with type =
   "response", back-transformed); a vector null per row.
7. **delta 0** = the ordinary tests (side as given). **delta negative**: R uses |δ| (−1 gives the same as 1 and the
   annotation "threshold of 1"). **A vector delta** (length 6 or 2): error "the condition has length > 1". **NA**:
   error "missing value where TRUE/FALSE needed". **1e300**: t ≈ −5e300, p 0; **1e-300**: the ordinary t shifted by
   nothing; **Inf**: t = −Inf, p 0.
8. **joint = TRUE ignores delta** (the ordinary F test, note d).
9. glm (df Inf): z.ratio, the same formulas; type = "response": ratios "g1 / g2" with null 1; for the means the
   null log(6) shown as 6.
10. delta (and null) given to emmeans() or contrast(): the delta is kept as a default of the object (the null given
    to emmeans was not used in the later test). (rStats.js takes delta in the summaries only.)

## Experiment 1b: the order of annotations without delta, mvt with estimates of opposite signs (2026-11-29)

`emmeans124-delta2.R` → `emmeans124-delta2.json` (passed the checker first time).

1. **Order without delta** (one-sided, type = "response", glm): "P values are right-tailed" comes **before** "Tests
   are performed on the log scale" (and with intervals: "Confidence level used", "Conf-level adjustment",
   "Intervals are back-transformed ...", "P value adjustment", "P values are right-tailed", "Tests are performed
   ..."). 1.23.0's emmSummary put "Tests are performed" first: a mistake in 1.23.0 (not covered by its fixtures),
   to be fixed.
2. **mvt for equivalence**: two custom contrasts a = g2 − g1 (estimate 0.867) and b = g1 − g3 (−1.906), correlation
   −0.476, δ = 1.6, t = (−3.7526, 1.3747). Candidate 1: the left-tailed adjusted p 1 − P(T₁ > t, T₂ > t) with the
   correlation of the estimates Q: (0.0027574, 0.99829). Candidate 2: the correlation of |Q| (signs flipped by the
   signs of the estimates, +0.476): (0.0025922, 0.96820). R gives **candidate 1 to all digits for five seeds** (the
   bivariate case of mvtnorm is computed without Monte Carlo). So R's mvt for equivalence uses the correlation of
   the estimates, not of the statistics |Q − θ₀| (see the spec's Choice on this).
3. **by groups**: each H a family; cross.adjust = "bonferroni" across the groups after the sidak within ("Cross-group
   P-value adjustment: bonferroni method for 2 tests" before "Statistics are tests ...").
4. **side as numbers with intervals**: −1: intervals (−Inf, upper); 2: two-sided intervals and the equivalence
   test; "equivalence" with level 0.9 and bonferroni: two-sided intervals with bonferroni for 6 estimates.

## Experiment 2: nesting (2026-11-29)

`emmeans124-nest.R` → `emmeans124-nest.json` (passed the checker first time). The cows data of the vignette (drug
nested in route, `resp ~ route + drug`), a crossed 3 × 2 layout fitted as `y ~ A + A:B` and `y ~ A / B`, a
three-level hierarchy (city in state in country, 24 rows, a crossed factor trt and a covariate x), a poisson glm and
an lmer fit of the cows data. One extraction failed (`@` on joint_tests' summary; redone in 2b).

1. **Detection message** (an R message, not in "mesg"): "NOTE: A nesting structure was detected in the fitted
   model:\n    drug %in% route"; three levels: "state %in% country, city %in% (country*state)" (the grouping
   factors in the grid's order, joined by `*` in parentheses when more than one). No message when `nesting` is given.
2. **The reference grid**: R's grid object keeps the full crossing with `.wgt.` 0 for the combinations outside the
   nests, but the summary shows only the combinations that occur (5 rows for cows; 16 for the hierarchy: the 8
   cities × trt), in the crossing's order (first variable fastest).
3. **emmeans of a grouping factor** (route): the mean of the drugs within each route: injection = (Bovineumab +
   Charloisazepam)/2, linfct [1, 0, 0.5, 0.5, 0, 0]; "Results are averaged over the levels of: drug".
   proportional = cells = outer = the frequencies of the drugs within the route (38 and 29, the data means); flat =
   equal here.
4. **emmeans of a nested factor** (drug): the grouping factor is carried along as a second variable of the means
   (`drug route`), only the 5 combinations in the nests, drug fastest. `by = "route"`: the same table.
5. **The overall mean** (`~ 1`): 33.472 = the mean of the two route means (linfct [1, 0.5, 0.25, 0.25, 1/6, 1/6]), not
   the mean of the five cells (32.38): the averaging is hierarchical. "Results are averaged over the levels of:
   drug, route".
6. **Order of the averaged factors in the annotation** (hierarchy): country: "city, trt, state"; trt: "city, state,
   country"; trt | country: "city, state"; city: "trt". So R averages in stages: first the factors that group no
   other averaged factor (city, trt, in the grid's order), then state, then country.
7. **Contrasts**: `pairs(emmeans(, "route"))` the usual; `pairs(emmeans(, "drug"))` without by: all 10 pairs of the
   5 means, labels "Bovineumab injection - Charloisazepam injection", tukey for a family of 5 (the grouping factor is
   a primary variable of the means, so it is not forced into by in 2.0.4); `by = NULL` the same; trt.vs.ctrl and eff
   over the 5 means. With `by = "route"`: per route (injection 1 pair, oral 3), columns **route first, then
   contrast**; tukey with each group's own number of means (injection: k = 2, the two-sided t test), one annotation
   "tukey method for comparing a family of 3 estimates" (see 2b for which group it names).
8. **nesting = NULL**: the route means average over all drugs including the empty combinations: NA (not
   estimable), and the interval columns become asymp.LCL/asymp.UCL (df NA). `"drug %in% route"` and `list(drug =
   "route")` give the detected result (without the message).
9. **Terms-based detection**: `y ~ A + A:B` and `y ~ A / B` on crossed data: "B %in% A"; the grid keeps all 6 cells;
   emmeans of B carries A (6 means `b1 a1`, ...); pairs of those: 15 pairs, tukey for 6; `nesting = NULL`: the usual
   B means (averaged over A, with the interaction note). emmeans of A: "averaged over B" with the interaction note.
   The crossed fit `y ~ A * B`: no nesting.
10. **Hierarchy**: state means carry country (`state country`), city means carry country and state (`city country
    state`); `nesting = "state %in% country, city %in% (state*country)"` gives the detected result; a partial nesting
    `"city %in% state"` (country then crossed) gives NA means (country averaged over combinations without data).
    `weights = "proportional"` for state: R's error "Nonconforming number of weights -- need 0".
11. glm (type = "response": rates, pairs of the 5 drug means as ratios) and lmer (Kenward-Roger df) behave the same.

## Experiment 2b: weights, family sizes, detection probes, joint tests with nesting (2026-11-29)

`emmeans124-nest2.R` → `emmeans124-nest2.json`. First run: the output was not JSON (`weights = "show.levels"` prints
its table); that line removed.

1. **Weights for the overall mean** (cows): equal 33.472 and flat 33.472 (both hierarchical); proportional, outer and
   cells 32.214 (the data mean). Consistent with averaging in stages, each stage with the weights rule on the
   previous stage's grid (frequencies summed): stage 1 drugs within routes, stage 2 the routes (flat: routes with
   data equally; outer/proportional/cells: the route frequencies 5 and 9). A numeric weights vector: errors ("need 2"
   for 5 values, "need 3" for 2 values: R checks against a stage).
2. **Family sizes with by groups of different sizes** (route levels reordered so that oral, 3 drugs, comes first):
   tukey p values per group with the group's own k (oral 3, injection 2), the annotation "family of 2 estimates":
   **the last group's** size; mvt "for 1 tests", dunnettx (trt.vs.ctrl) "for 1 tests", bonferroni "2 estimates", "2
   tests": also the last group's; scheffe: "scheffe method with rank (varies)" when the groups' ranks differ.
3. **joint_tests**: cows: terms "route" (df1 1, F = t² of the route contrast) and "route:drug" (df1 3: the drug
   contrasts within the routes, 1 + 2); est.fcns rows of length 1. `y ~ A * B + A:B:C` (C %in% (A*B)): A, B, A:B
   (averaged over C within the cells) and "A:B:C" with df1 6 (C within each of the 6 cells). The nested term is
   labelled with its grouping factors in the grid's order. `joint_tests(cows.lm, by = "route")`: only
   "(confounded)" rows with NA (the help: "joint_tests is flaky with models having nested fixed effects").
4. emmeans of a reference grid or of the drug means keeps the nesting (the route means as in 1). `test(pairs(drug |
   route), joint = TRUE)`: injection df1 1, oral df1 2 (note d).
5. **Detection probes (the data rule)**: P with levels p1, p2 only in g1, p3 only in g2 and p4 in both: no nesting
   (every level must occur with a single level of the other factor). Q a relabeling of g (both 2 levels, each level
   with one of the other): "g %in% Q" only (one direction: the first factor of the grid in the second). A factor
   crossed with a 3-level factor: nothing.
6. **Detection probes (the terms rule)**: `y ~ A:B` (neither main effect): no nesting. `y ~ A * B + A:C`: "C %in% A".
   `y ~ A * B + A:B:C`: "C %in% (A*B)". So: in an interaction term, the factors without a main effect are nested in
   the term's factors that have one (none when no factor of the term has a main effect).
7. A covariate with nesting (`y ~ g + P + x`): the grid has x at its mean; the g means average P within g. emtrends:
   `emtrends(, "P", var = "x")` carries g (`P g`); `"g"` averages P.
8. **nesting given** for a crossed fit (`y ~ A + B + C`, "B %in% A"): B means carry A (all 6 combinations exist);
   A means "averaged over the levels of: B, C" (one stage, the grid's order). `list(C = c("A", "B"))`: C means carry
   A and B (`C A B`, the list's order). A variable not in the grid ("B %in% Z"): error "Nonexistent variables
   specified in 'nesting'".

## Experiment 3: exclude and include (2026-11-29)

`emmeans124-excl.R` → `emmeans124-excl.json`. First run refused by the checker: a variable named `methods` (the name
of a base package's function); renamed `meths`. 5 groups (unbalanced) × H, `lm(y ~ G * H)`, the G means.

1. **Coefficients**: the method is applied to the included levels only, the excluded levels get 0 in every
   contrast: pairwise with exclude = 2: the 6 pairs of g1, g3, g4, g5; revpairwise, consec ("g3 - g1", "g4 - g3",
   ...), mean_chg ("g1|g3": the mean of the later included levels minus the earlier ones), eff (1 − 1/k and −1/k
   over the k included), del.eff (1 and −1/(k − 1)), identity (the rows of the included levels), trt.vs.ctrl
   (each included level minus the reference), trt.vs.ctrlk (minus the last level g5), dunnett, trt.vs.ctrl1, tukey
   (= pairwise). `exclude = 2`, `exclude = c("g2", "g4")`, `include = c(1, 3, 5)` and include by labels in any order
   (`c("g5", "g1", "g3")`, used in the levels' order) behave as expected; exclude by labels and include of the
   complement are identical.
2. **Families**: tukey compares a family of the included levels (4 or 3); dunnettx, mvt, fdr: the number of tests;
   scheffe: the rank of the rows (2 for the pairs of 3 levels, 3 for eff of 4). Intervals with tukey: family of 3.
3. **trt.vs.ctrl's ref** is a position among **all** the levels (ref = 3 with exclude = 2 is g3), or a label;
   `ref` excluded (ref = 2, exclude = 2) or not included (ref = 1, include = 2:3): error "'exclude' set cannot
   overlap with 'ref'". trt.vs.ctrlk: the last level of all.
4. **poly ignores exclude and include** (its usage has no exclude; the full 5-level polynomials are returned
   silently).
5. **Errors and odd inputs**: both given: error "Cannot specify both 'exclude' and 'include'". An unknown label ("zz"),
   an index out of range (9), negative (−1), zero and fractional (2.5): **silently ignored** (nothing excluded).
   Duplicates (exclude = c(2, 2)): the coefficients keep 4 levels (6 pairs) but the family is 3 (inconsistent).
   Everything excluded, a single level left (pairwise with include = 3) and an empty include: one row "(nothing)"
   with NA. eff with one level left: "g3 effect" with coefficients 0 and NaN. A logical vector: TRUE taken as the
   index 1.
6. **by groups**: the exclusion within each group (pairs by H without g3; trt.vs.ctrl by H without g2, g5).
   `simple = "G"` the same. **Interaction contrasts** with exclude (`interaction = c("consec", "pairwise")`):
   garbage ("(nothing)" rows with NA).
7. `reverse = TRUE` with trt.vs.ctrl, consec and mean_chg reverses those too (not part of 1.24.0: rStats.js's
   `reverse` stays for pairwise only).

## 4: checks while implementing (2026-11-29)

1. **R's ptukey in the far tail.** Comparing rStats.js with experiment 2 (lmer pairs of the 5 drug means, k = 5,
   df 7.0604 by Kenward-Roger) gave 1.4578e-5 for R's 1.4807e-5 (1.5 %); with lm (df 9) 1.6336e-6 for R's 1.6482e-6
   (0.9 %). An independent integration written for this check (P(Q > q) = ∫ f_ν(s) k ∫ φ(z) [Φ(z)^(k−1) −
   (Φ(z) − Φ(z − qs))^(k−1)] dz ds, the upper tail of the range directly, midpoint rule with steps 0.002 and 0.001
   agreeing to 15 digits) gives 1.45782109737645e-5 and 1.63357368835303e-6: rStats.js's values. R's ptukey loses
   relative accuracy below about 1e-4 (as noted in 1.23.0's log 2.3); the tests compare tukey p values with an
   absolute tolerance there.
2. **Annotation of families with a one-row group** (2b.2): R names the method of the adjusted groups with the last
   group's count even when that group has one row (mvt "for 1 tests", tukey "family of 2"); rStats.js keeps the
   method of an earlier adjusted group in the annotation.
3. The dunnettx p values of exclude/include differ from R's by up to 0.007 (R's approximation; Choice 5).

## Experiment 5: edge cases (2026-11-29)

`emmeans124-edge.R` → `emmeans124-edge.json` (passed the checker first time). The cows data with a third route
(topical) holding one drug.

1. **A nest of one level**: the grid, the route means (topical = its drug), the overall mean (hierarchical over 3
   routes). `pairs(drug | route)`: a row "(nothing)" with NA for topical and the annotation "tukey method for
   varying family sizes"; joint_tests: route:drug df1 3 with note "e". exclude = "Mollycoddle" (a drug of oral only)
   with `by = "route"`: applied in oral, the other nests unchanged, no annotation (all families of one test).
2. **Missing values** in drug and resp: the rows dropped, nesting still detected, the means as expected.
3. **A kept two-valued covariate** (sex 0/1) next to the nesting: crossed with the nests in the grid (12 rows);
   "averaged over the levels of: drug, sex".
4. **delta with responses × 1e300 and × 1e-300** (and delta scaled alike): R's SEs become Inf and NaN (× 1e300) or 0
   (× 1e-300), the t ratios 0, NaN, ±Inf. rStats.js keeps its scale invariance (tests: t and p unchanged).
5. **A non-estimable mean with delta**: NA estimate, SE, t and p; null shown.
6. **Weights 1e300** (lm weights): proportional, outer and cells with nesting give the data means (R fine).

## Experiment 5b: "varying family sizes" (2026-11-29)

`emmeans124-edge2.R` → `emmeans124-edge2.json`. Pairs within nests of sizes (3, 2) → "family of 2", (2, 3) → 3,
(2, 3, 1) → "varying family sizes", (3, 2, 2) → 2, (2, 2, 3) → 3, (2, 2) → no annotation, (3, 4) → 4, (4, 3) → 3.
So the annotation names the last group's family, "varying family sizes" when the last group has no contrast, and
nothing when every group has a single test.

## 6: checks of the edge plan in rStats.js (2026-11-29)

1. **Products of frequencies**: outer weights multiply the margins of the averaged factors; with lm weights of
   1e±200 and two averaged factors the product left the range (Inf/Inf or 0/0 = NaN), also in 1.23.0. Fixed: the
   frequencies divided by the power of two of the largest (exact), each margin likewise (also for nuisance's
   proportional weights).
2. A by group with a single level among nests (topical) and exclude/include: the group is left as without them
   (first version: the error "fewer than 2 levels left" for that group).
3. A test scaling the response by 1e300 and a covariate by 1e-300 at once failed: the slope 1e600 is not a double
   (lm's coefficient Inf). Not a defect; the test scales them separately.
4. **manova with a rank-deficient design** (a multivariate response with nested factors, `cbind(resp, y2) ~ route +
   drug`): every mean NaN; the aliased coefficients (NaN) entered the inverse of X'X (also in 1.23.0). Fixed: the
   aliased columns are left out of the inverse, their coefficients set to 0 and the estimability checked with the null
   basis of each response's block, as for lm (the first response's route means equal the univariate lm's).
5. regrid, glmer and lmer with nesting: checked (regrid's route rates are the means of their drugs' rates).
6. **Demo examples.** A first version of the nesting example excluded "Mollycoddle" from the pairs of the drug
   means without by; there the labels are "Mollycoddle oral", and R silently ignored the unknown label (rStats.js
   threw an error: Choice 20). The example now uses "Mollycoddle oral". Its tukey p values differ from R's by up to
   3e-4 relative (9.33957e-6 against R's 9.33676e-6 for k 3, df 9: the independent integration of 4.1 gives
   9.339572507598e-6, rStats.js's), and R's Šidák p near 3.5e-8 differs in the 9th digit (R's 1 − (1 − p)^m loses
   digits; rStats.js uses expm1 and log1p): the examples' tolerances are 5e-4 and 1e-7.

## 7: the mvt correlation of equivalence tests matched to R (2026-11-29)

Reviewing Choice 15 with the user: rStats.js first used the correlation of the statistics (signs flipped by the
estimates, 1b.2); since it is not certain that R's choice is an error (an approximation either way), the user decided
to follow R (the correlation of the estimates) and to report the point to emmeans' developer later, deciding again
with the answer. The test of 1b.2 now checks R's value (0.0027574, 0.99829).

## 8: speed of Kenward-Roger with nesting (2026-11-29)

lmer `y ~ route + drug + (1 | S)` (20 drugs nested in 4 routes, 30 subjects crossed, simulated): the first summary
(which computes KR's adjusted covariance, then reused) takes 21, 54, 190 and 728 ms for n = 200, 600, 1200 and 2400
(about n², KR's n × n matrices as in 1.23.0, the nesting adds nothing); the pairs within the routes (40 rows) 10-15 ms
and the joint tests 4-8 ms afterwards. A first design made the subjects identical to the drugs (both functions of
i mod 20): lmer did not converge, as expected for a random effect confounded with a fixed one; not a defect.

## 9: an outside review of R's code for the mvt correlation (2026-11-29)

The user asked another LLM to read emmeans' source and answer in prose without quoting code (the prompt asked for no
code, no pseudo-code; the answer was given to me as text, and no source was read here). Its findings: summary.emmGrid
computes the correlation of the estimates (cov2cor of their covariance) and passes it unchanged to pmvt for the
equivalence test, after turning the statistic into (|Q − θ₀| − δ)/SE and the direction into a lower one-sided test;
no sign handling, no comment or NEWS entry about an approximation: very likely an oversight (the two-sided and the
one-sided cases are unaffected by the signs, only equivalence combines the absolute value with a one-sided
evaluation). Statistically: with ρ > 0 and opposite boundary signs R's p values are too small (FWER not controlled);
the plug-in of the estimates' signs is a reasonable first-order correction; the strict alternative is the maximum
over all sign patterns. Decision (the user, 2026-11-29): treat it as R's error, use the plug-in (rStats.js's first
implementation, log 7 reverted); the report to the developer remains to be written.

## 10: the reproduction for the report (2026-11-29)

`emmeans124-report.R` (PlantGrowth, `lm(weight ~ group)`): trt2 − ctrl (+0.494) and trt1 − ctrl (−0.371), correlation
+0.5, δ = 0.8. R's mvt p values (0.2283, 0.1159) equal pmvt with the correlation of the estimates; with the
sign-aligned correlation (−0.5) they are (0.2790, 0.1351). R's mvt values are **smaller than Bonferroni's** (0.2821,
0.1355), which bounds the familywise error rate: R's adjustment is anti-conservative here, as the review (9) said. A
first version (the user's script with contrasts trt2 − ctrl and ctrl − trt1) gave estimates of one sign (0.494,
0.371), for which both correlations agree: no difference.

Reported by the user to emmeans' developer on 2026-11-29: https://github.com/rvlenth/emmeans/issues/598 (with this
reproduction). The answer is awaited.
