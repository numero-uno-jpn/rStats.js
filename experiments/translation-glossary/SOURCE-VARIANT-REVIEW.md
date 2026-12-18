# Source-variant semantic audit

## Purpose and limits

This audit reviews all 49 `sourceVariants` in `docs/translation-glossary.json` against the exact English keys and the source implementation where available. It classifies the relationship between each source phrase and its parent concept so that a shared glossary entry is not mistaken for a claim that all phrases are interchangeable synonyms.

This is a semantic-structure review, not an independent native-speaker review of all 7 non-English translations. Locale values remain exact transcriptions of the current dictionaries. No runtime source or locale dictionary is changed.

## Relationship classes

- **Parallel dictionary occurrence** — the same concept and locale wording appears in a second dictionary surface (for example, a result-property label and a term-map key).
- **Display/wording variant** — same underlying reported quantity or procedure, with more explicit, abbreviated, sample-specific, or differently capitalized wording.
- **Method/design variant** — same broad procedure family, but the phrase distinguishes a statistical method, reference calculation, variance assumption, alternative, or dependence design. It must not be treated as an interchangeable synonym.
- **Indexed/sample-specific label** — a reusable display pattern or concrete group instance.
- **Source-form anomaly** — capitalization, whitespace, spelling, or grammar in the exact source key is preserved for traceability and must not be silently normalized.

## Complete review of the 49 variants

| # | Parent concept | Exact source variant | Relationship | Semantic decision |
|---:|---|---|---|---|
| 1 | statistic | `test statistic` | Display/wording | Explicitly names the statistic reported by a test; same reported quantity class as `statistic`. |
| 2 | statistic | `statistic` | Parallel dictionary occurrence | Same English key/value appears in `FormatLocale.terms` as well as the labels surface. |
| 3 | standard deviation | `standard deviation` | Parallel dictionary occurrence | Same measure and locale values as the `sd` result label. |
| 4 | mean | `mean` | Parallel dictionary occurrence | Same arithmetic-mean concept and locale values as the `mean` result label. |
| 5 | median | `median of x` | Display/wording | Names the sample whose median is shown; not a new estimator. |
| 6 | variance | `variance` | Parallel dictionary occurrence | Same dispersion measure and locale values as the `variance` result label. |
| 7 | correlation | `correlation` | Parallel dictionary occurrence | Same association concept and locale values as the `correlation` result label. |
| 8 | numerator degrees of freedom | `num df` | Display/wording | Abbreviated label for numerator degrees of freedom. |
| 9 | denominator degrees of freedom | `denom df` | Display/wording | Abbreviated label for denominator degrees of freedom. |
| 10 | mean difference | `difference in means` | Display/wording | Alternative noun phrase for the difference between two means. |
| 11 | mean difference | `mean difference (x - y)` | Display/wording | Explicitly states the signed order; reversing x and y reverses the sign. |
| 12 | mean difference | `difference in means between group {a} and group {b}` | Indexed/sample-specific | Group labels identify the ordered contrast; placeholders must be retained exactly. |
| 13 | mean in group | `mean of x` | Indexed/sample-specific | Mean of the first sample/variable in a two-sample result. |
| 14 | mean in group | `mean of y` | Indexed/sample-specific | Mean of the second sample/variable in a two-sample result. |
| 15 | difference in proportions | `difference in proportion` | Display/wording | Singular grammatical form of the same two-proportion contrast. |
| 16 | AUC difference | `difference in AUC` | Display/wording | Alternative wording for the numerical contrast between two ROC AUCs. |
| 17 | Welch two-sample t-test | `Log-transformed Welch Two Sample t-test` | Method/design | Same unequal-variance t family applied on the log scale; the estimand/contrast is on the transformed scale. |
| 18 | Welch two-sample t-test | `Bootstrapped Welch Two Sample t-test` | Method/design | Same unequal-variance comparison family, with bootstrap p-value calibration; not merely a stylistic synonym. |
| 19 | one-sample t-test | `One-sample t-test` | Source-form anomaly | Hyphenation/capitalization variant of the one-sample Student t procedure. |
| 20 | Wilcoxon rank-sum test | `Wilcoxon rank sum exact test` | Method/design | Exact p-value calculation for the rank-sum procedure. |
| 21 | Wilcoxon rank-sum test | `Wilcoxon rank sum test with continuity correction` | Method/design | Normal-approximation calculation with continuity correction; distinct from exact calculation. |
| 22 | Wilcoxon signed-rank test | `Wilcoxon signed rank exact test` | Method/design | Exact p-value calculation for the signed-rank procedure. |
| 23 | Wilcoxon signed-rank test | `Wilcoxon signed rank test with continuity correction` | Method/design | Normal-approximation calculation with continuity correction; distinct from exact calculation. |
| 24 | McNemar chi-squared test | `McNemar's Chi-squared test with continuity correction` | Method/design | Same paired-binary association test with a specified continuity correction. |
| 25 | funnel linear-regression test | `Linear regression test of funnel plot asymmetry (based on sample size)` | Method/design | Regression formulation using sample size as the predictor. |
| 26 | funnel linear-regression test | `Linear regression test of funnel plot asymmetry (efficient score)` | Method/design | Efficient-score formulation; not interchangeable with the sample-size formulation. |
| 27 | funnel linear-regression test | `Linear regression test of funnel plot asymmetry (methods of moment)` | Method/design + source-form anomaly | Method-of-moments formulation. The source wording “methods of moment” is grammatically irregular and is preserved as the exact runtime key. |
| 28 | two-sample Kolmogorov-Smirnov test | `Asymptotic two-sample Kolmogorov-Smirnov test` | Method/design | Same two-sample distribution comparison with asymptotic rather than exact p-value calculation. |
| 29 | difference-of-proportions power | `difference of proportion power calculation for binomial distribution (arcsine transformation)` | Source-form anomaly | Lowercase initial letter differs from the primary key; preserve the exact key. |
| 30 | correlation power | `approximate correlation power calculation (arctangh transformation)` | Method/design + source-form anomaly | Approximate power calculation using Fisher's hyperbolic arctangent transformation. The source key misspells `arctanh` as `arctangh`; exact runtime key is retained. |
| 31 | Kendall concordance W | `Kendall's coefficient of concordance Wt` | Method/design | Tie-corrected form; Wt must not be described as identical to uncorrected W. |
| 32 | G-test of independence | `Log likelihood ratio (G-test) test of independence with Williams' correction` | Method/design | G-test with Williams' correction. |
| 33 | G-test of independence | `Log likelihood ratio (G-test) test of independence with Yates' correction` | Method/design | G-test with Yates' correction; distinct correction choice from Williams'. |
| 34 | Mantel-Haenszel chi-squared test | `Mantel-Haenszel chi-squared test without continuity correction` | Method/design | Same stratified test without the correction; primary key specifies correction. |
| 35 | one-sample proportion test | `1-sample proportions test with continuity correction` | Method/design | Same one-sample proportion procedure with the correction enabled. |
| 36 | two-sample equality-of-proportions test | `2-sample test for equality of proportions without continuity correction` | Method/design | Same two-sample equality test with the correction disabled. |
| 37 | one-sample Kolmogorov-Smirnov test | `Asymptotic one-sample Kolmogorov-Smirnov test` | Method/design | Same one-sample goodness-of-fit test with asymptotic rather than exact p-value calculation. |
| 38 | two-sample TOST | ` Two Sample TOST` | Source-form anomaly | Leading space is part of the exact source phrase; do not trim the key or its English identity value. |
| 39 | pooled-variance two-sample t-test | `t tests with pooled SD` | Display/wording | Collective description of t tests using pooled SD under equal-variance assumptions; not a separate estimator. |
| 40 | Student two-sample t-test | ` Two Sample t-test` | Source-form anomaly | Leading space is present in the exact method string inherited from the source implementation. |
| 41 | one-way analysis of means | `One-way analysis of means (not assuming equal variances)` | Method/design | Welch one-way procedure; primary unqualified phrase is emitted when equal variances are assumed. These are distinct variance-assumption procedures within one family. |
| 42 | regression coefficient test | `z test of coefficients` | Method/design | Normal-reference coefficient test; distinguish from the t-reference version. |
| 43 | mid-p Fisher exact test | `One-sided Fisher's Exact Test (mid-p version)` | Method/design | One-sided alternative of the 2-by-2 mid-p procedure; distinct tail from the central two-sided form. |
| 44 | bootstrap ROC comparison | `Bootstrap test for two correlated ROC curves` | Method/design | Paired/correlated resampling uses the same sampled controls and cases for both curves. |
| 45 | fixed-specificity ROC comparison | `Specificity test for two correlated ROC curves` | Method/design | Correlated-curve version; compares sensitivity at a fixed common specificity. “Specificity” names the fixed coordinate. |
| 46 | fixed-sensitivity ROC comparison | `Sensitivity test for two correlated ROC curves` | Method/design | Correlated-curve version; compares specificity at a fixed common sensitivity. “Sensitivity” names the fixed coordinate. |
| 47 | sample proportion | `prop {n}` | Indexed/sample-specific | Pattern label; `{n}` is the original 1-based group index, not a sample size. |
| 48 | sample proportion | `prop 1` | Indexed/sample-specific | Exact display label for group 1's observed proportion. |
| 49 | sample proportion | `prop 2` | Indexed/sample-specific | Exact display label for group 2's observed proportion. |

## Source evidence and high-risk distinctions

### One-way analysis of means

`src/htest/onewayTest.ts` sets `varEqual = options.varEqual ?? false`. It emits `One-way analysis of means` when `varEqual` is true and `One-way analysis of means (not assuming equal variances)` otherwise. The latter uses Welch's weighted statistic and Satterthwaite degrees of freedom. The glossary definition now explicitly describes both branches and the note warns that they are distinct variance-assumption procedures.

### Regression coefficient tests

The source dictionary contains both `t test of coefficients` and `z test of coefficients`. The previous glossary definition described only a t-reference test while attaching the z phrase as a variant. The definition has been broadened to coefficient inference with t or normal reference distributions, and the context explains that the method string identifies the reference distribution.

### Fisher mid-p

`src/htest/fisherTest.ts` documents the mid-p tail calculation and identifies the central two-sided form and one-sided form separately. The glossary definition previously described only the central two-sided form while including the one-sided phrase as a variant. The definition now describes the shared 2-by-2 mid-p procedure and explicitly names both supported alternative forms.

### ROC fixed-coordinate methods

`src/htest/rocTest.ts` uses the `specificity` method to fix specificity and compare sensitivity, and the `sensitivity` method to fix sensitivity and compare specificity. The source method labels name the fixed coordinate, not the response being compared. The glossary notes now state this distinction for both concepts. This is important because literal translations such as “specificity test” can mislead readers about the tested quantity.

### Exact versus asymptotic and correction variants

`src/htest/ksTest.ts` emits exact/asymptotic method strings for one- and two-sample KS tests. `src/htest/wilcoxTest.ts` distinguishes exact from continuity-corrected normal-approximation methods. `src/htest/propTest.ts` constructs method labels from whether the continuity correction is active. These are method distinctions, not merely spelling variants; their translations should retain the modifier.

### Source-string anomalies

- `src/htest/pwr.ts` contains the exact key `approximate correlation power calculation (arctangh transformation)`; the mathematical term is *arctanh*. Do not change the dictionary key in this glossary-only branch.
- `src/htest/pwr.ts` also emits the exact phrase `Linear regression test of funnel plot asymmetry (methods of moment)`; the English grammar is irregular. Preserve the runtime phrase and document the source issue.
- Leading spaces in ` Two Sample t-test` and ` Two Sample TOST` are source-significant for exact dictionary lookup. Do not trim source keys or translation values.
- Case differences in the power-calculation phrase are exact source-key differences and must remain separate lookup keys.

## Dataset corrections made in this audit

The following English definitions/notes in `docs/translation-glossary.json` were refined without changing any translation values:

1. `fisherMidPTest`: broadened from central two-sided only to the shared 2-by-2 mid-p procedure, explicitly covering central two-sided and one-sided alternatives.
2. `regressionCoefficientTest`: broadened to cover t-reference and normal-reference coefficient tests.
3. `welchTwoSampleTTest`: clarified that transformed-scale and bootstrap-calibrated variants are supported.
4. `oneWayAnalysisMeans`: explicitly distinguishes classical equal-variance and Welch unequal-variance branches.
5. `fixedSpecificityRocTest` / `fixedSensitivityRocTest`: added notes identifying which coordinate is fixed and which quantity is compared.
6. `funnelLinearRegressionTest` / `correlationPower`: documented source wording defects without changing exact keys.

The seven non-English translation values and all source keys remain unchanged. All affected entries retain their existing `reviewStatus`; this semantic audit does not constitute independent translation validation.

## Remaining work

- Maintain the 26 deliberately unselected term keys; the focused recheck of `categorical`, `numeric`, and `interpolate` found no built-in scalar result producer. Promote any key only when a concrete source call site and term-render path are demonstrated.
- Continue independent review of locale values in small, conceptually coherent batches; prioritize high-risk terms whose meaning differs by statistical design or reference distribution.
- Consider a typed relationship field for variants only after a schema proposal and a validator migration plan. The current free-text `kind` describes source origin and should not be overloaded to encode semantic relationships.
- Execute the validator and relevant tests in a real checkout before claiming a passing state.
