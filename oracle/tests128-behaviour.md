# How PMCMRplus's Conover, Nemenyi, Scheffé and Williams tests, irr's kendall, DescTools's ScheffeTest and the rest of pROC behave (1.28.0)

The behaviour that rStats.js reproduces, as established by the experiments of
[experiments/tests128-log.md](../experiments/tests128-log.md) (R 4.6.2 x86_64, PMCMRplus 1.9.12, irr 0.85,
DescTools 0.99.60, pROC 1.19.1; Issue #578). Nobody read the source of R or of the packages: the help pages, the
papers they cite and the output of exported functions. The fixture `test/fixtures/tests128.json` comes from
`oracle/tests128.R`, which runs copies of the experiments (`oracle/_tests128-*.R`). The tests are
`test/tests128.test.ts` and `test/quality128.test.ts`.

## Conover and Nemenyi (log 1, 6)

- One-way (Kruskal-Wallis type): ranks of all the observations (average ranks for ties), mean ranks R̄_i.
  Conover: t = (R̄_i − R̄_j)/√(SSW_r/(N − k) (1/n_i + 1/n_j)), SSW_r the within-group sum of squares of the ranks
  (= S² (N − 1 − H)); "single-step": statistic t√2, p from the studentized range (k, N − k), parameter c(k, N − k),
  dist "q"; otherwise t with two-sided t p-values on N − k df adjusted by p.adjust (column by column), dist "t". Many
  to one (the first level the control): the same t; single-step from the multivariate t with Dunnett's correlations
  (two-sided P(max |T| ≥ |t|)), parameter c(k − 1, N − k); p.adjust's from one- or two-sided t p-values. Warning with
  ties "Ties are present. Quantiles were corrected for ties.".
- Nemenyi (one-way): |R̄_i − R̄_j|/√(N (N + 1)/12 (1/n_i + 1/n_j)) × √2 with ptukey(k, ∞) (warning with ties "Ties are
  present, p-values are not corrected."); "Chisquare": the square of the unscaled statistic over Sachs's
  C = 1 − Σ(t³ − t)/(N³ − N), χ²(k − 1) (warning "Ties are present. Chi-sq was corrected for ties.").
- Blocks (Friedman type; y a matrix or y, groups, blocks): ranks within blocks, R_j the rank sums, A₁ = Σ r².
  Conover: t = (R_j − R_i)/√(2 (b A₁ − Σ R_j²)/((b − 1)(k − 1))) (row i, column j); single-step: t√2 with ptukey(k, ∞)
  (parameter c(k, Inf)); otherwise t on (b − 1)(k − 1) df. Nemenyi all pairs: |R̄_i − R̄_j|/√(k (k + 1)/(12 b)) with
  ptukey(k, ∞). Many to one: (R̄_i − R̄₀)/√(k (k + 1)/(6 b)), the equicorrelated (½) normal.
- Method strings: "Conover's all-pairs test", "Conover's many-to-one test", "Tukey-Kramer-Nemenyi all-pairs test with
  Tukey-Dist approximation", "Nemenyi's all-pairs test with chi-square approximation", "Conover's all-pairs test for a
  two-way balanced complete block design", "Nemenyi-Wilcoxon-Wilcox all-pairs test for a two-way balanced complete
  block design", "Nemenyi-Wilcoxon-Wilcox-Miller many-to-one test for a two-way balanced complete block design".

## Scheffé (log 1, 5, 6)

- PMCMRplus's scheffeTest: F = (x̄_i − x̄_j)²/(s² (1/n_i + 1/n_j))/(k − 1), pf(k − 1, N − k); "Scheffe's test".
- DescTools's ScheffeTest: diff = Σ c x̄, se = √(MSE Σ c²/n), interval diff ∓ √((k − 1) F_level) se, p of
  (diff/se)²/(k − 1); names "j-i" (pairs in combn order) or the positive levels "-" the negative ones (comma-joined).

## Williams and Shirley-Williams (log 1 to 4, 6)

- Williams: PAVA over the control and the doses (weights n), t̄_i = (μ*_i − x̄₀)/(s √(1/n_i + 1/n₀)); "less" the
  decreasing fit and x̄₀ − μ*_i. Critical values: dose 1 qt(0.95, df); doses 2..10 from Williams's table read from
  R (rows df 5..20, 22, 24, 26, 28, 30, 35, 40, 60, 120, ∞ = 1e6; columns 2, 3, 4, 5, 6, 8, 10, 7 and 9 the means
  of their neighbours; linear in df), corrected T − 0.01 β (1 − n_i/n₀) with β 2 (dose 2, df ≤ 9) or 3, 4, 5, 5, 6, 6,
  6 (dose 10, df ≤ 6) or 7; NA below df 5; at most 10 doses ("Critical t-values are only available for up to 10 dose
  levels."); a warning "Ratio n0 / n<i> is <w> and outside the range.\n\n                       Test results may not
  be accurate." for each dose outside 1 ≤ n₀/n_i ≤ 6. No p-values.
- Shirley-Williams: groups 0..i re-ranked for dose i; t_i = (max_u Σ_{u..i} n_j R̄_j/Σ n_j − R̄₀)/√((N_i (N_i + 1)/12 −
  T_i)(1/n_i + 1/n₀)) ("less": min and R̄₀ − min); look-up: the ∞ row with the same correction, dose 1
  qnorm(0.95); two-sided switches to "boot" with a message, "boot" forces two-sided with a message; boot: per
  replicate one `sample(x)` of all the data, every dose's statistic, p = mean(|t*| ≥ |t|), the first dose 2 pnorm(−|t₁|).

## Kendall's W (log 5)

W = 12 S/(m² (n³ − n)), corrected 12 S/(m² (n³ − n) − m Σ T_j); χ² = m (n − 1) W on n − 1 df; listwise deletion;
"Coefficient may be incorrect due to ties" (irr's `$error`) uncorrected with ties; methods "Kendall's coefficient of
concordance W" / "Wt".

## pROC (log 7 to 11)

- Partial AUCs: the bootstrap resamples as for the full AUC, each replicate's partial area; corrected: McClish's
  linear map of the uncorrected area without NA. ci.auc's middle value is the median of the replicates (for the full
  AUC too). DeLong with a partial AUC: errors (ci.auc "DeLong method is not supported for partial AUC. Use
  method=\"bootstrap\" instead.", roc.test "DeLong's test is not supported for partial AUC. ...").
- roc.test's "specificity"/"sensitivity": the bootstrap's draws, the other coordinate at the given value
  (upper-left-most point at an exact match, else linear interpolation), D = (c₁ − c₂)/sd; estimates the AUCs.
- var/cov: delong (placements), bootstrap (variance/covariance of the replicates), obuchowski: pROC's binormal fit
  (lm(qnorm(sp) ~ qnorm(se)) over the points inside the square: A the intercept, B minus the slope), Table 1 of
  Obuchowski and McClish (1997) per case without the 2 f g Cov(A, B) term in pROC's variance (rStats.js includes it:
  Choice 16), the full cross terms in the
  covariance with C(B₁, B₂) = B₁B₂ (ra² + rn²/R)/2 and Pearson's rn, ra; partial areas with McClish's f and g over the
  specificity limits (sensitivity focus: an error). Unpaired cov: 0 with "ROC curves are unpaired.".
- power.roc.test: one curve Obuchowski (2004) formulas 2-3 (A = 1.414 Φ⁻¹(θ)); two roc objects V0 = 2 v₁ − 2 c and
  VA = v₁ + v₂ − 2 c per case; a list: the binormal variances (without the A-B term) and covariance, V0 = 2 V₁ − 2 C₁₂,
  VA = V₁ + V₂ − 2 C₁₂, partial areas over the FPR limits. ncontrols = κ ncases.

## Plot data

`blandAltmanPlotData`, `qccPlotData`, `cusumPlotData`, `ewmaPlotData` (`/plot`): the values the plots draw (R's
plots return nothing): the points and lines of bland.altman.plot (with the intervals of conf.int), the statistics,
center, limits and violation statuses of plot.qcc, the cumulative sums and decision boundaries of a cusum chart, the
smoothed values and their limits of an ewma chart.

## Choices (R not imitated, or decided for rStats.js)

All sixteen confirmed by the user on 2026-11-30, one by one: 1 to 15 as recommended, 16 changed (the A-B term included).

1. **[decided 2026-11-30: as recommended] Character group labels are accepted** (PMCMRplus stops with "all group levels must be finite"
   unless the groups are a factor); the groups are in the order of the sorted labels, the first the control (as the
   other PMCMRplus functions of rStats.js). Recommended: keep.
2. **[decided 2026-11-30: as recommended] Exact simultaneous probabilities** for the many-to-one single-step p-values (kwManyOneConoverTest,
   frdManyOneNemenyiTest): R integrates them at random (pmvt, pmvnorm with abseps 1e−3: up to 1e−4 off; exact for
   three groups). Recommended: keep (as dunnettTest, kwManyOneDunnTest).
3. **[decided 2026-11-30: as recommended] Conover's denominator from the within-group sum of squares of the ranks**: R forms S² (N − 1 − H)
   and gets 1.4e8 instead of ∞ when every group is constant (rounding to 1e−15 instead of 0). Recommended: keep (the
   exact value; p 0 in both).
4. **[decided 2026-11-30: as recommended] Two groups** where R stops (kwManyOneConoverTest, williamsTest, shirleyWilliamsTest "subscript out of
   bounds"; frdManyOneNemenyiTest "'sigma' not specified"): the single comparison is computed. Recommended: keep.
5. **[decided 2026-11-30: as recommended] A group of one observation** in scheffeTest and williamsTest: R gives NA everywhere (its pooled
   variance takes the group's NA variance); rStats.js pools the other groups. Recommended: keep.
6. **[decided 2026-11-30: as recommended] Constant groups in scheffeTest, scheffePostHoc and williamsTest are an error** ("the pooled
   within-group variance is 0", as tukeyTest; R: Inf). Recommended: keep the convention.
7. **[decided 2026-11-30: as recommended] Shirley-Williams selects the groups by label**: R re-ranks the first N_i observations in the data's
   order (NA and 0 for unsorted data). Recommended: keep (equal to R for data sorted by dose).
8. **[decided 2026-11-30: as recommended] Williams's critical values above df 1e6** use the infinite-df row (R: NA from approx's range).
   Recommended: keep (the limit).
9. **[decided 2026-11-30: as recommended] Missing values in a block design are an error** (PMCMRplus: an error about dimnames; friedmanTest drops
   the block). Recommended: keep the error, with a clear message.
10. **[decided 2026-11-30: as recommended] The matrix form of the Friedman-type tests labels the groups "1", "2", ...** (R: the column names;
    without dimnames R stops with "number of levels differs"). Long data give the labels. Recommended: keep.
11. **[decided 2026-11-30: as recommended] scheffePostHoc's name and scope**: DescTools's ScheffeTest as `scheffePostHoc` (scheffeTest is
    PMCMRplus's); one-way data only (DescTools's aov fits with several terms left out); `confLevel: null` for p-values
    only (rows with NaN intervals instead of R's matrix). Recommended: keep.
12. **[decided 2026-11-30: as recommended] Obuchowski's variance of a corrected partial AUC is scaled by the correction** (1/(2 (max − min)))²;
    pROC returns the uncorrected variance (while its bootstrap variance is scaled). Recommended: scale (R not
    imitated; documented).
13. **[decided 2026-11-30: as recommended] power.roc.test of partial roc objects uses the bootstrap by default**, as pROC's help says (pROC
    stops: "DeLong method is not supported for partial AUC"). Recommended: keep.
14. **[decided 2026-11-30: as recommended] power.roc.test's AUC is solved to full precision** (R's uniroot: about 1e−4); a significance level
    outside (0, 1) is an error (R returns 1.68); a perfect curve gives power 1, its limit (R: NaN). Recommended: keep.
15. **[decided 2026-11-30: as recommended] ciAuc's bootstrap keeps `estimate` the curve's AUC and adds `median`** (pROC's middle value).
    Recommended: keep (not breaking).
16. **[decided 2026-11-30: the term included, not as R] Obuchowski's variance without the A-B covariance term** (pROC's var and the variances of its
    power calculations; its covariance has the cross terms, so that cov(r, r) = 0.004872 ≠ var(r) = 0.005466 in
    experiment 8). The delta method of the binormal area gives f² V(A) + g² V(B) + 2 f g Cov(A, B), so pROC's variance
    looks like an omission; the paper was not at hand to confirm its equation. Implemented as R (every value matches
    R to 1e−15). Alternative: include the term (var then equals cov(r, r), about 10 % below R's values, and the powers
    change). The user's rule "do not imitate R's errors" may favour the alternative: to be decided, with the paper.
    **Withdrawn in 1.44.7 (2026-12-15, the user's decision):** the paper's equation 4 leaves out the term on purpose,
    so that planned sample sizes are conservative (pp. 1532 and 1534; also for partial areas), and pROC documents
    it (its issue #168); checked in the paper by the outside reader (experiments/r005-obuchowski-paper.md). rStats.js
    is as R again.
    **Decision (the user, 2026-11-30): include the term.** rStats.js's Obuchowski variance is f² V(A) + g² V(B) +
    2 f g Cov(A, B) with Cov(A, B) = A B/2 per case: it equals covRoc of the curve with itself (pROC's cov(r, r), which
    has the cross terms), and the variances of powerRocTest (lists and roc objects with method "obuchowski") use it.
    The tests check both readings: R's values equal the formula without the term on R's binormal coefficients, and
    rStats.js's the formula with it (log 14).
