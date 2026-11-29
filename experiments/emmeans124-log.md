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
