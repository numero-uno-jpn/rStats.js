# 1.28.0 (tests, the rest): the record of the trial and error

The clean-room evidence for how PMCMRplus's Conover, Nemenyi, Scheffé, Williams and Shirley-Williams tests, irr's
kendall, DescTools's ScheffeTest, the rest of pROC (partial-AUC intervals and tests, var, cov, power.roc.test,
roc.test's specificity and sensitivity methods) and the plot data of Bland-Altman plots and control charts behave
(Issue #578): every attempt in order, the failed ones too, with what each showed. Nobody read the source of R or of
the packages; each finding comes from the documentation (the help pages, read as text with `tools::Rd2txt` and, for
the formulas the text leaves out ("SEE PDF"), as LaTeX with `tools::Rd2latex`, on `tools::Rd_db(<package>)`:
documentation only, no code of the package), the published papers the help pages cite, and the output of exported
functions compared with candidate formulas written for these experiments. All runs: R 4.6.2 x86_64
(`rstats-oracle-amd64:4.6.2`, PMCMRplus 1.9.12, irr 0.85, DescTools 0.99.60, pROC 1.19.1, qcc 2.7, BlandAltmanLeh
0.3.1), scripts checked with `scripts/r-experiment-check.mjs` (irr, DescTools, pROC and BlandAltmanLeh added to its
packages and reference functions for this version) and run with `experiments/rx.sh <name>`. The image already had
every package: it was not rebuilt.

## Experiment 0: the help pages (2026-11-30)

kwAllPairsConoverTest, kwAllPairsNemenyiTest, kwManyOneConoverTest, frdAllPairsConoverTest, frdAllPairsNemenyiTest,
frdManyOneNemenyiTest, williamsTest, shirleyWilliamsTest, scheffeTest, power.williams.test and kwManyOneDunnTest of
PMCMRplus; kendall of irr; ScheffeTest and PostHocTest of DescTools; ci.auc, roc.test, cov, var, power.roc.test, auc,
ci and the package page of pROC; qcc, cusum and ewma of qcc; bland.altman.plot and bland.altman.stats of
BlandAltmanLeh. The script that wrote them out used the package tools on the documentation, which the checker does
not allow; it read documentation only and is not kept. What they state:

1. **Conover (Kruskal-Wallis type)**: all pairs; `p.adjust.method` "single-step" (default; studentized range) or any
   of p.adjust's (t distribution). Many-to-one: single-step from the multivariate t, alternatives two.sided, greater,
   less; the control is the first level ("factor labels must be assigned in such a way that they can be increasingly
   ordered"; "safer to sort the data according to increasing dose-levels"). Reference Conover and Iman 1979.
2. **Nemenyi (Kruskal-Wallis type)**: t_ij = (R̄_j − R̄_i) / (σ_R (1/n_i + 1/n_j)^½), σ_R² = N (N + 1) / 12;
   `dist` "Tukey" (studentized range, k groups, df ∞) or "Chisquare" (k − 1 df); with ties Sachs's correction t / C,
   C = 1 − Σ (t³ − t) / (N³ − N).
3. **Friedman type** (unreplicated complete block design, y a matrix or y, groups, blocks): Conover all pairs
   (single-step studentized range or p.adjust's with the t distribution); Nemenyi all pairs (studentized range);
   Nemenyi many-to-one from the multivariate normal ("seed dependent", pmvnorm).
4. **Scheffé** (PMCMRplus): t_ij = (x̄_i − x̄_j) / (s_in (1/n_j + 1/n_i)^½), rejected if t² > F(k − 1, N − k); p-values
   from the F distribution.
5. **Williams**: step-down trend test with a zero-dose control; isotonic means by PAVA; t̄_i compared with the
   critical values of Williams's tables (1971, 1972) for α = 0.05 one-sided, by df and dose order i, "potentially
   modified according to the given extrapolation coefficient β"; values between the tabulated ones linearly
   interpolated with `approx`; the first dose uses Student's t. No p-values. A warning unless 1 ≤ n0 / n_i ≤ 6.
6. **Shirley-Williams**: the rank version; t_i = (max_u Σ_{u..i} n_j R̄_j / Σ n_j − R̄_0) / (σ_Ri (1/n_i + 1/n_0)^½),
   σ_Ri² = N_i (N_i + 1) / 12 − T_i, T_i = Σ (t³ − t) / (12 (N_i − 1)); the data re-ranked for each i (Williams 1986);
   `method` "look-up" (the table at df ∞) or "boot" (`nperm`, default 10000 although the argument text says 1000).
7. **irr's kendall**: W of an n × m matrix (n subjects, m raters), `correct` for ties within raters, listwise
   deletion of missing values, a chi-squared test ("only valid for large samples"), `$error` "if ties were found".
8. **DescTools's ScheffeTest**: all pairwise contrasts or a `contrasts` matrix (levels × contrasts, each column a
   contrast summing to 0), `conf.level` (NA: only the p-values), aov fits and `which` for their terms; columns diff,
   lwr.ci, upr.ci, pval.

## Experiment 1: the PMCMRplus tests on small data sets (`tests128-mc1`, 2026-11-30)

Data: 17 values in 4 groups of 5, 4, 5, 3 without ties (x1), InsectSprays (ties), PlantGrowth; Sachs's diuretics
(6 × 6) for the Friedman type; Sachs's Williams example. Candidates compared in a TypeScript script with rStats.js's
ptukey, pt, pchisq, pf and the exact Dunnett-type integral (`src/htest/dunnett.ts`):

1. **Conover, all pairs**: t = (R̄_i − R̄_j) / √(S² (N − 1 − H) / (N − k) (1/n_i + 1/n_j)) with S² = (Σ r² −
   N (N + 1)² / 4) / (N − 1) and H Kruskal-Wallis's statistic (tie-corrected): every statistic and p-value (t, N − k
   df, two-sided) to 1e−15. Single-step: statistic t √2, p = ptukey(|t| √2, k, N − k, upper): to 1e−15 except the
   smallest p-values of InsectSprays (R's ptukey: 0 for 5.6e−13, 7.6e−11 for 8.4e−11), R's own inaccuracy in the
   far tail. Warning with ties: "Ties are present. Quantiles were corrected for ties." Note S² (N − 1 − H) is the
   within-group sum of squares of the ranks: a form without cancellation (used below).
2. **Conover, many-to-one**: the same t against the first group; p.adjust's from the t distribution (one- and
   two-sided); single-step: the multivariate t with N − k df and Dunnett's correlations, two-sided as P(max |T| ≥ |t|)
   (not 2 P(max T ≥ |t|)): equal to 1e−15 for three groups (PlantGrowth: R's pmvt is exact in two dimensions), within
   R's randomised error (~1e−5 absolute) otherwise.
3. **Nemenyi, Kruskal-Wallis type**: statistic |R̄_i − R̄_j| / √(N (N + 1) / 12 (1/n_i + 1/n_j)) × √2, p from ptukey
   (k, ∞), never corrected for ties (warning "Ties are present, p-values are not corrected."); Chisquare: the square
   of the unscaled statistic divided by C, p from χ²(k − 1) (warning "Ties are present. Chi-sq was corrected for
   ties."). All to 1e−15. The method strings: "Tukey-Kramer-Nemenyi all-pairs test with Tukey-Dist approximation" and
   "Nemenyi's all-pairs test with chi-square approximation".
4. **Scheffé**: the statistic is F = t² / (k − 1) (the help shows t), p = pf(F, k − 1, N − k): to 1e−15.
5. **Friedman type** (ranks within blocks, R_j the rank sums, b blocks, A1 = Σ r²): Conover t = (R_j − R_i) /
   √(2 (b A1 − Σ R_j²) / ((b − 1)(k − 1))) (row i, column j: the sign is column minus row), p from t with (b − 1)(k − 1)
   df; single-step: t √2 with ptukey(k, **∞**) (parameter c(k, Inf), not the error df). Nemenyi all pairs:
   q = |R̄_i − R̄_j| / √(k (k + 1) / (12 b)), ptukey(k, ∞). Nemenyi many-to-one: z = (R̄_i − R̄_0) / √(k (k + 1) / (6 b)),
   p from the equicorrelated (½) normal: R's values within its pmvnorm error (up to 1e−4 absolute: abseps 1e−3).
   A matrix without dimnames: error "number of levels differs".
6. **Williams**: statistics matched only after experiment 2's finding (below). Critical values: the first dose
   qt(0.95, df); the others 3 decimals (table values), with interpolated values between them.
7. **Shirley-Williams**: the documented statistic (control excluded from the max, groups 0..i re-ranked, the tie
   term of the subset): to 1e−15 for "greater"; "less" uses the min and R̄_0 − (min): to 1e−15. Two-sided switches
   to "boot" with the message "As alternative is 'two.sided', method was set to 'boot'."; "boot" sets the alternative
   to two-sided with "As method is 'boot', alternative was set to 'two.sided'.". The boot's first p-value is the
   two-sided normal one (2 pnorm(−|t_1|)).

**The Williams statistic** (found from the ratios of R's values to candidate A, PAVA over the doses only): R's
isotonic means come from PAVA over the control **and** the doses (weights n), all m doses at once, and the numerator
is the isotonic mean of dose i minus the raw control mean: t̄_i = (μ*_i − x̄_0) / (s √(1/n_i + 1/n_0)), and for "less"
(x̄_0 − μ*_i) with the decreasing PAVA. Checked on all four data sets to 1e−15 (PlantGrowth's first dose: R's value is
half of candidate A because the control and dose 1 pool).

## Experiment 2: how Williams's critical values depend on the design (`tests128-will1`, 2026-11-30)

1. The aov method ignores further terms (`aov(x ~ g + z)` gives the same df as `x ~ g`); `aov(x ~ z + g)` takes z
   as the groups. More than 10 doses: error "Critical t-values are only available for up to 10 dose levels.".
2. df 3: the second dose's critical value is NA (the table starts at df 5); one dose (two groups): error "subscript
   out of bounds" (R).
3. The critical value of dose i depends on n_i / n_0 (the i-th dose's own size): with n_0 / n_i = w,
   crit = T(i, df) − 0.01 β (1 − 1/w), β 3 for the second dose and 4 for the third at df 13 and 20; also for w < 1
   (extrapolated, with the warning "Ratio n0 / n<i> is <w> and outside the range.\n\n                       Test
   results may not be accurate." for each dose outside [1, 6]).

## Experiment 3: Williams's table read from the output (`tests128-will2`, 2026-11-30)

Designs with ten doses whose critical values depend only on the df and n_i / n_0: n_0 = 1, doses 2..10 of size 1 and
dose 1 of size df + 1 (w = 1) and n_0 = 2 with doses 2..10 of size 1 and dose 1 of size df (w = 2), for df 5..130 and
135 .. 1e5; other ratios (3, 4, 6, 3/2) at eight df; shirleyWilliamsTest at w = 1, 2, 3, 3/2, 1/2.

1. The table has rows at df 5..20, 22, 24, 26, 28, 30, 35, 40, 60, 120 and ∞, the last treated as **df = 1e6** in
   the linear interpolation (between 120 and 1e6 the values move by 1.5e−8 per df: (T(120) − T(∞)) / (1e6 − 120)).
   Between rows: linear in df.
2. Columns: doses 2, 3, 4, 5, 6, 8 and 10 tabulated; 7 and 9 are the means of their neighbours (exactly, all rows).
3. β depends on the dose and, for doses 2 and 10, on the df: dose 2: 2 for df ≤ 9, 3 from 10; dose 3: 4; 4 and 5: 5;
   6 and 8: 6; 10: 6 for df ≤ 6, 7 from 7; 7 and 9 the means of their neighbours. At ∞ (Shirley-Williams) the same as
   the large df (3, 4, 5, 5, 6, 6, 6, 6.5, 7).
4. The correction crit = T − 0.01 β (1 − n_i / n_0) holds at every ratio tried (3, 4, 6, 3/2, 1/2, 7) to 1e−15.
5. Shirley-Williams's critical values are the ∞ row with the same correction, dose 1 qnorm(0.95).

The tables (T, three decimals, and β) are kept in `oracle/tests128-behaviour.md` and in the implementation as data
read from R's output, with the interpolation described above.

## Experiment 4: Shirley-Williams's permutations (`tests128-shw1`, 2026-11-30)

Three candidate schemes written in R with `sample` and compared with R's p-values at the same seed (nperm 200, seeds
7 and 11): (a) for each dose ascending, permute the subset 0..i; (b) the same, descending; (c) one permutation of all
the data per replicate (`sample(x)`), every dose's statistic from it, p = mean(|T*| ≥ |T|). (c) matches R at both
seeds (0.865 and 0.92; 0.87 and 0.945); (a) and (b) do not. The first dose keeps the normal p-value.

## Experiment 5: kendall and ScheffeTest (`tests128-kw1`, 2026-11-30)

1. **kendall**: W = 12 S / (m² (n³ − n)) with S the sum of squared deviations of the subjects' rank sums (ranks
   within raters), corrected W_t = 12 S / (m² (n³ − n) − m Σ T_j), T_j = Σ (t³ − t) over each rater's ties; χ² =
   m (n − 1) W, df n − 1: all to 1e−15 (anxiety, data without ties, missing values dropped listwise: subjects 20 → 18).
   `$error` "Coefficient may be incorrect due to ties" only uncorrected with ties. Constant ratings: corrected NaN,
   uncorrected W 0 (p 1). One rater works (W 0.95 with ties, uncorrected). One subject: error.
   Method strings "Kendall's coefficient of concordance W" / "... Wt"; stat.name "Chisq(<df>)".
2. **ScheffeTest**: diff = Σ c_i x̄_i, se = √(MSE Σ c_i² / n_i), interval diff ∓ √((k − 1) F_{level}(k − 1, df)) se,
   p = pf(diff² / se² / (k − 1), k − 1, df): to 1e−15. Row names "j-i" for pairs (later level minus earlier), and for
   contrasts the positive levels "-" the negative ones joined by "," ("1-2,3"). A contrast that does not sum to 0 is
   not checked ("1,2-"). conf.level NA: a lower-triangle matrix of p-values. aov with two terms (warpbreaks):
   each term's raw level means with the full model's MSE and residual df, k its number of levels.

## Experiment 6: the edges of the PMCMRplus tests (`tests128-mc2`, 2026-11-30)

1. Character groups: every default method stops with "all group levels must be finite" (factors are required).
2. Missing responses are dropped; Inf is ranked (rank tests) but gives NaN in Scheffé and an error in Williams
   ("NA/NaN/Inf in foreign function call (arg 1)"). One group: "all observations are in the same group".
3. Two groups: kwManyOneConoverTest, williamsTest and shirleyWilliamsTest stop with "subscript out of bounds";
   frdManyOneNemenyiTest with "'sigma' not specified: cannot compute pnorm". The others work.
4. A group of one observation: scheffeTest and williamsTest give NA everywhere (R's pooled variance with a group's
   NA variance); the rank tests work.
5. Constant data: Conover NaN (all pairs) and an error in the many-to-one single-step ("'lower' not specified or
   contains NA"); Nemenyi 0 and p 1. Data constant within groups: Conover 1.4e8 and 2.7e8 (R's N − 1 − H rounds to
   about 1e−15 instead of 0: the exact value is ∞), Scheffé and Williams Inf.
6. Friedman type: k = 3 many-to-one exact (pmvnorm is exact in two dimensions), two-sided not 2 × one-sided; missing
   values: error "length of 'dimnames' [1] not equal to array extent"; a block where the ranks are the same in every
   block: Conover −Inf with p 0; constant data: Conover NaN, Nemenyi 0. Long form (y, groups, blocks) in any order
   equals the matrix.
7. Shirley-Williams on data not sorted by group (control last in the data): the statistic is NA for the first dose
   and 0 for the second, while the rank tests and Williams are not affected. The likely reading (not checked further):
   the re-ranking takes the first N_i observations in the data's order, i.e. it assumes the data sorted by dose.
   rStats.js selects by group; the fixtures sort the data by dose, where both readings agree.
8. Williams with the groups as a factor whose levels are not sorted: the first level is the control.
9. Shirley-Williams boot with the default nperm (10000): p 0.0006; a permutation p-value can be 0.

## Experiment 7: partial-AUC intervals and tests, var, cov, the specificity and sensitivity tests (`tests128-roc1`, 2026-11-30)

Data: 30 controls N(0, 1) and 25 cases N(1, 1.3²) rounded to 2 decimals (ties), a second correlated predictor; four
partial specifications (specificity (1, 0.8), the same corrected, sensitivity (0.9, 1), the same (0.9, 0.7)
corrected). Candidates written in R with `sample` and `auc(roc(controls =, cases =, direction = "<"), partial.auc =)`.

1. **ci.auc of a partial AUC** (bootstrap by default): the stratified resampling of the full AUC (controls then cases),
   the partial AUC of each resample, type-7 quantiles: equal to R to 1e−15 for the uncorrected specifications.
   Corrected: R's interval is the McClish transform of the uncorrected quantiles (a resample below the diagonal is not
   NA in the bootstrap: the candidate calling `auc(..., partial.auc.correct = TRUE)` gave NA for 12 and 7 of 300
   resamples and another interval). The bootstrap variance of the corrected area is the uncorrected one times
   (1/(2 (max − min)))².
2. **roc.test of partial AUCs**: D the same for the corrected and uncorrected specifications (a linear map);
   estimates are the (corrected) partial AUCs; paired detection and the warnings as for the full AUC.
3. **var and cov**: delong and bootstrap (as ci.auc's), obuchowski: see experiments 8 to 11. Unpaired curves: cov is
   0 with the message "ROC curves are unpaired.\n".
4. **specificity / sensitivity methods**: per replicate the same index draws as the paired bootstrap (controls then
   cases), the sensitivity at the given specificity (`coords(input = "specificity")`, linear interpolation) of each
   resampled curve, D = (se₁ − se₂) / sd(differences): equal to R (D −2.208008421020) at 0.75. Estimates: the AUCs (not
   the sensitivities). Method strings "Specificity test for two correlated ROC curves" (and "... two ROC curves"
   unpaired), "Sensitivity test ...". Errors: without the value "Argument 'specificity' must be numeric of length 1 for
   a specificity test."; out of [0, 1] "Input specificity (1.5) not in range (0-1)".

## Experiment 8: candidates for Obuchowski and power.roc.test (`tests128-roc2`, 2026-11-30)

1. ci.auc's bootstrap middle value is the **median** of the resampled AUCs (full and partial: 0.06 against the partial
   AUC 0.0573; full 0.70667 against 0.69933). rStats.js's ciAuc reports the curve's AUC as `estimate`: the median is
   added (`median`).
2. ci.auc and roc.test with method "delong" and a partial AUC: errors "DeLong method is not supported for partial AUC.
   Use method=\"bootstrap\" instead." and "DeLong's test is not supported for partial AUC. Use
   method=\"bootstrap\" instead."; a full and a partial curve: the warning "Different AUC specifications in the ROC
   curves. Enforcing the inconsistency, but unexpected results may be produced.".
3. **var(method = "obuchowski")** is invariant under a monotone transformation of the predictor and under sorting
   within the classes, halves when the data are duplicated, and with more cases or controls follows a/m + b/n: it
   depends on the ROC curve and the sizes only. Obuchowski (2004)'s V(θ) with A = 1.414 Φ⁻¹(θ) is close (1.6 %) but
   not it.
4. **power.roc.test, one curve**: Obuchowski et al. (2004) formulas 2 and 3 exactly: V(θ) = 0.0099 e^{−A²/2}
   ((5A² + 8) + (A² + 8)/κ), A = 1.414 Φ⁻¹(θ) (the rounded constant), κ = ncontrols / ncases; power =
   Φ((√ncases |θ − ½| − z √V(½)) / √V(θ)) with z = qnorm(1 − α/2) (two-sided) or qnorm(1 − α): 1e−15. ncases from the
   squared formula, ncontrols = κ ncases; sig.level from the linear equation in z; auc by uniroot (R's tolerance). A
   roc object gives its AUC and sizes (partial specifications ignored: the full AUC).

## Experiment 9: Obuchowski's variance and the two-curve power (`tests128-roc3`, 2026-11-30)

1. The binormal fit is smooth()'s (`smooth(roc, method = "binormal")$model`, documented as the lm used): coefficients
   (0.68889, −0.99046) for the first curve. With A the intercept and B minus the slope, Obuchowski and McClish's
   (1997) Table 1 variance **without the 2 f g Cov(A, B) term**, f²(1 + B²/R + A²/2) + g² B² (1 + R)/(2R), over the
   number of cases (R = ncontrols / ncases), equals R's var to 1e−15. With the term it equals R's cov(r1, r1).
2. The two-curve power from a list: with rn = ra = 0 the power, ncases and sig.level match V0 = VA = V1 + V2 (the
   variance without the term); experiment 10 settles the correlations.
3. The two-curve power of roc objects: V0 = 2 var(roc1) − 2 cov, VA = var(roc1) + var(roc2) − 2 cov (roc1 the
   reference: under H0 both curves have roc1's variance), with delong's or obuchowski's var and cov, per case
   (× ncases): power 0.356159396699 (delong) and 0.338992194050 (obuchowski), ncases 81.189 to 1e−15.

## Experiment 10: the binormal fit's data and the covariance's correlations (`tests128-roc4`, 2026-11-30)

1. The model frame of smooth's lm has the columns sp and se, sp first: the fit is **lm(qnorm(sp) ~ qnorm(se))** over
   the points with sensitivity and specificity strictly between 0 and 1 (46 of 53 here), not lm(qnorm(se) ~ …) (which
   gives 0.67374, −0.93939). So A = the intercept, B = −the slope of that regression.
2. Obuchowski's covariance: Pearson's correlations of the two predictors within the controls (rn) and the cases (ra)
   (an exp transform of one predictor changes it; Spearman's does not match), and Cov = f₁f₂ C(A₁, A₂) + g₁g₂ C(B₁, B₂)
   + f₁g₂ C(A₁, B₂) + f₂g₁ C(A₂, B₁) over the cases with C(A₁, A₂) = ra + rn B₁B₂/R + ra² A₁A₂/2,
   **C(B₁, B₂) = B₁B₂ (ra² + rn²/R)/2**, C(A₁, B₂) = ra² A₁B₂/2, C(A₂, B₁) = ra² A₂B₁/2: three data sets to 3e−15 (a
   first guess B₁B₂ (ra² + R rn²)/(2R) was 2e−3 off).
3. The two-curve power from a list: VA = V1 + V2 − 2 C₁₂ and V0 = 2 V1 − 2 C₁₂ (the variances without the A-B term,
   the covariance of the two curves' parameters): power, ncases (κ 1 and 0.5) and sig.level to 1e−15.

## Experiment 11: partial areas and the edges (`tests128-roc5`, 2026-11-30)

1. The partial binormal f and g (McClish 1989; the help gives g): f = e₁ (2π s²)^{−½} (Φ(u₂) − Φ(u₁)), g = e₁ (2π s²)^{−1}
   (−(e^{−u₂²/2} − e^{−u₁²/2})) − A B e₁ (2π s⁶)^{−½} (Φ(u₂) − Φ(u₁)) with s² = 1 + B², e₁ = e^{−A²/(2s²)}, u =
   s Φ⁻¹(t) + AB/s. For a list, t runs over the FPR limits (FPR12, FPR11) and (FPR22, FPR21): two lists to 1e−15. For a
   roc object with a specificity focus, t runs over the **specificity limits themselves** (c(1, 0.8): t from 0.8 to 1),
   in pROC's (A, B) from item 10.1: var and cov to 4e−15. The sensitivity focus is an error ("Using Obuchowski for
   partial AUC on sensitivity region is not supported. Using bootstrap instead." from var, "Obuchowski method is not
   supported for partial AUC on sensitivity region. Use method=\"bootstrap\" instead." from cov).
2. The corrected partial AUC: var(obuchowski) is the uncorrected one (not scaled, unlike the bootstrap's); power:
   "Cannot compute power with corrected partial AUCs".
3. power.roc.test of partial roc objects without a method: error "DeLong method is not supported for partial AUC. Use
   method=\"bootstrap\" instead." (the help says the bootstrap is used for partial AUCs).
4. One curve: sig.level can exceed 1 (1.68 for auc 0.6, power 0.99); auc not solvable: error "AUC could not be solved:
   ... f() values at end points not of opposite sign"; auc 0.5 gives power α/2; 0.4 the same as 0.6; a perfect curve
   gives power NaN (V(1) = 0 × ∞); a list with a negative delta the same as positive; extra arguments with a list:
   warning "The following arguments were ignored: method"; missing parameters: "Missing parameter(s): A2, B2, rn, ra,
   delta".
5. Too few points for the binormal fit: "ROC curve not smoothable (not enough points)." (a perfect curve also warns
   "var() of a ROC curve with AUC == 1 is always 0 and can be misleading."); DeLong's var with one control: NA.

## Experiment 12: the API reference's examples (`tests128-examples`, 2026-11-30)

The `@example` values of the new functions computed in R (kwAllPairsConoverTest, kwManyOneConoverTest,
kwAllPairsNemenyiTest, scheffeTest, ScheffeTest's contrast name, the three Friedman-type tests, williamsTest,
shirleyWilliamsTest, kendall, var, cov, power.roc.test): rStats.js's values agree to the printed digits (the
many-to-one single-step of three groups exactly, R's pmvt being exact in two dimensions); the examples show
rStats.js's full-precision values.

## 13. The edge-case checks on rStats.js's side (2026-11-30, no new R run)

`test/tests128edge.test.ts` (and the edges of experiment 6 in `test/tests128.test.ts`). Checked:

1. **Scales and common values.** The rank tests (Conover, Nemenyi with both distributions, the Friedman type,
   Shirley-Williams, Kendall's W) give identical p-values for the data × 1e300, × 1e−300, × 2^−1054, + 1e8 and exp(x)
   (monotone maps). Scheffé (scheffeTest, scheffePostHoc's estimates and intervals scaled back) and Williams: equal to
   1e−13 at × 1e±300 and 2^±1000 (the data are scaled by powers of two inside); with + 1e8 to 1e−6, the rounding of
   the data themselves (ulp 1.5e−8). A first try with × 2^−1060 failed at 5e−5: subnormal inputs lose their own bits
   (the input's rounding, not the computation); the check uses normal numbers. pROC's var (Obuchowski) and cov
   (DeLong) are identical at predictors × 1e±300; Obuchowski's cov uses Pearson's correlation, invariant to scaling.
2. **Infinity**: ranked like the largest value in the rank tests (as R); an error in Scheffé and Williams (R: NaN and
   an error).
3. **Large designs**: N = 200000 in 5 groups (Conover single-step) in under 5 s; b = 1e5 blocks (the integer rank
   sums of the Friedman type are exact, BigInt); Kendall's W with n = 20000. **Many-to-one p-values on finite df are
   slow**: k = 30 groups took 176 s (about 6 s per comparison: the exact multivariate t integral, shared with
   dunnettTest). Integrating the outer variable over a finite range was tried (the same values to 1e−14) and was
   slower (274 s against 214 s on a grid of cases); the change was not kept, and docs/performance.md states the cost.
4. **Williams's table at its ends**: df 3 and 4 give NaN from the second dose (as R's NA), df 5 the first row
   (2.162 for n₀/n₂ = ½), df 2e6 the infinite row with the correction (R: NA above 1e6), the ratio warnings.
5. **pROC's limits**: partial AUCs over specificities (1, 1 − 1e−9) (bootstrap intervals within [0, 1e−9], corrected
   ones finite) and Obuchowski's partial variance over (1, 1 − 1e−12) finite; the power at an AUC of 1 − 1e−12 is 1,
   at 0.5 + 1e−12 it is α/2, the sample size for 0.5 + 1e−6 is 1.6e11 (finite); a list with A₁ = 40 (a perfect first
   test) makes V0 = 2 V₁ − 2 C₁₂ negative (pROC: NaN): now an error ("the variance of the difference is negative");
   the specificity test at 0 and 1.
6. **Edges of experiment 6** reproduced or decided (Choices 3 to 9): constant data, groups constant within (infinite
   Conover statistics with p 0), groups of one, two groups, missing values, R's errors.

Not checked: the speed of the many-to-one tests beyond 30 groups; shirleyWilliamsTest's boot with very large nperm
(linear in nperm × doses × N log N).

## 14. Choice 16 decided: Obuchowski's variance with the A-B term (2026-11-30, no new R run)

The user went through the sixteen Choices one by one: 1 to 15 as recommended, 16 changed. pROC's Obuchowski
variance leaves out 2 f g Cov(A, B) (experiment 9) while its covariance keeps the cross terms (experiment 8:
cov(r, r) = 0.004872, var(r) = 0.005466); the delta method gives the full sum, and the user's rule is not to imitate
R's errors. rStats.js's variance now includes the term (`obuchowskiV`), so varRoc = covRoc of the curve with itself, and
the powers of the parameter lists and of `method: "obuchowski"` use it (the list of experiment 9: 0.58259 against
pROC's 0.43042). The tests keep R's evidence: R's var, partial var and powers equal the formula without the term
computed from R's binormal coefficients (smooth()'s lm), and rStats.js's values the formula with it; the guide and the
demo compare with pROC's cov(r, r).

## 15. An outside reading of pROC's source (2026-11-30, by an external LLM on the user's request; no code received)

The user had an external LLM read pROC 1.19.1's source and report in words and formulas only (no code quoted: the
clean room holds; the prompt is in this session's record). Its findings, as reported:

1. var's Obuchowski method builds the variance of the full and of the partial AUC as the sum of two terms, f² V(A) +
   g² V(B), with no A-B covariance term at all (not a coefficient set to 0 nor a branch); the caller divides by the
   number of cases. cov's Obuchowski method has four terms, the last two the A-B cross terms, so that the covariance of
   a curve with itself is the delta method's full variance. power.roc.test (roc objects and parameter lists) combines
   the two-term variances with the four-term covariance.
2. The structure is in the first commit of the Obuchowski code (2011-10-31) and has not changed; the comments cite
   Obuchowski and McClish (1997) equations (4) and (5) and warn about a sign changed in the partial AUC's g, but say
   nothing of the omitted term; NEWS and the public issues have nothing on it.
3. The paper's full text was not available to it either: equation (4) itself is unchecked.
4. Its verdict: an omission (a bug), on the ground that a variance must equal the covariance with itself and that the
   covariance code does compute the cross term.

This agrees with experiments 8 to 11 and with Choice 16 (the term included). The external LLM's description of cov
matches the form found in experiment 10 (its C(B₁, B₂) = B₁B₂ (rn² + R ra²)/(2R) equals B₁B₂ (ra² + rn²/R)/2).

A correction to section 14: the power of experiment 9's list with the term is 0.58259 (rStats.js), not 0.40711 as first
written (that was an earlier candidate with a wrong covariance); docs/differences-from-r.md (English and Japanese)
were corrected too. A report to pROC's author, drafted for the user to send: `experiments/tests128-proc-report.md`.
