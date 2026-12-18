# FormatLocale.terms source inventory

- English source: each English phrase is itself the key in the non-English `terms` maps. `locale.ts` documents the field; the English locale has an empty `terms` map and uses the key unchanged as identity fallback.
- Translation sources: `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- Current branch snapshot: **241 keys in each of the seven non-English dictionaries**.
- Key-set check: all seven dictionaries have exactly the same 241 keys; no locale-only or missing keys.
- The glossary currently contains 166 selected, definition-backed primary term concepts from these 241 keys (core statistical terms, test/procedure names, power/design labels, spectral/forecast terms, and rate-exposure terms), plus 49 separately tracked source-phrase variants. Thus 215 keys are represented and 26 remain unselected. The one-sample, paired, and Welch two-sample TOST phrases are separate concepts, not variants of the pooled-variance two-sample TOST. The `anova` key is a separate ANOVA result-family concept, grounded in `reported("anova", ...)` for sequential and model-comparison tables returned by `anova()`; `aov()` and `aovSummary()` use distinct family identifiers. The remaining keys include method-name variants, parameter/value labels, model-family labels, messages, and near-synonyms. They should be reviewed by context before being added as separate concepts.

## Complete English-key inventory

- `anova`
- `binary`
- `classic`
- `complete`
- `default`
- `euclidean`
- `flexible`
- `hessian`
- `identity`
- `interpolate`
- `logistic`
- `logit`
- `package`
- `right`
- `treatment`
- `variable`
- `varying`
- `weibull`
- `TE`
- `Welch Two Sample t-test`
- ` Two Sample t-test`
- `Two Sample t-test`
- `One Sample t-test`
- `One-sample t-test`
- `Paired t-test`
- `Two-sample z-Test`
- `One-sample z-Test`
- `F test to compare two variances`
- `Welch Two Sample TOST`
- ` Two Sample TOST`
- `Two Sample TOST`
- `One Sample TOST`
- `Paired TOST`
- `Log-transformed Welch Two Sample t-test`
- `Bootstrapped Welch Two Sample t-test`
- `Bartlett test of homogeneity of variances`
- `Fligner-Killeen test of homogeneity of variances`
- `Ansari-Bradley test`
- `Mood two-sample test of scale`
- `Levene's Test for Homogeneity of Variance`
- `One-way analysis of means`
- `One-way analysis of means (not assuming equal variances)`
- `Brunner-Munzel Test`
- `Mauchly's test of sphericity`
- `Tamhane's T2-test for unequal variances`
- `Tamhane's T2'-test for unequal variances`
- `t tests with pooled SD`
- `t test of coefficients`
- `z test of coefficients`
- `Wilcoxon rank sum exact test`
- `Wilcoxon rank sum test with continuity correction`
- `Wilcoxon rank sum test`
- `Wilcoxon signed rank exact test`
- `Wilcoxon signed rank test with continuity correction`
- `Wilcoxon signed rank test`
- `Kruskal-Wallis rank sum test`
- `Friedman rank sum test`
- `Quade test`
- `Jonckheere-Terpstra test`
- `Page's ordered aligned rank sum test`
- `Shirley-Williams test`
- `Williams trend test`
- `Conover's all-pairs test for a two-way balanced complete block design`
- `Nemenyi-Wilcoxon-Wilcox all-pairs test for a two-way balanced complete block design`
- `Nemenyi-Wilcoxon-Wilcox-Miller many-to-one test for a two-way balanced complete block design`
- `Kendall's coefficient of concordance W`
- `Kendall's coefficient of concordance Wt`
- `Runs Test`
- `Exact one-sample Kolmogorov-Smirnov test`
- `Asymptotic one-sample Kolmogorov-Smirnov test`
- `Exact two-sample Kolmogorov-Smirnov test`
- `Asymptotic two-sample Kolmogorov-Smirnov test`
- `Shapiro-Wilk normality test`
- `Shapiro-Francia normality test`
- `Anderson-Darling normality test`
- `Cramer-von Mises normality test`
- `Lilliefors (Kolmogorov-Smirnov) normality test`
- `Pearson chi-square normality test`
- `Jarque Bera Test`
- `Grubbs test for one outlier`
- `Pearson's Chi-squared test`
- `Pearson's Chi-squared test with Yates' continuity correction`
- `Pearson's 'N-1' Chi-squared test`
- `Chi-squared test for given probabilities`
- `Chi-squared Test for Trend in Proportions`
- `Fisher's Exact Test for Count Data`
- `Central Fisher's Exact Test (mid-p version)`
- `One-sided Fisher's Exact Test (mid-p version)`
- `Boschloo's Exact Test`
- `Exact binomial test`
- `Exact Poisson test`
- `Comparison of Poisson rates`
- `McNemar's Chi-squared test`
- `McNemar's Chi-squared test with continuity correction`
- `Cochran's Q test`
- `Cochran-Mantel-Haenszel test`
- `Stuart-Maxwell test`
- `Mantel-Haenszel chi-squared test with continuity correction`
- `Mantel-Haenszel chi-squared test without continuity correction`
- `Exact conditional test of independence in 2 x 2 x k tables`
- `Linear-by-Linear Association Test`
- `1-sample proportions test with continuity correction`
- `1-sample proportions test without continuity correction`
- `2-sample test for equality of proportions with continuity correction`
- `2-sample test for equality of proportions without continuity correction`
- `Log likelihood ratio (G-test) goodness of fit test`
- `Log likelihood ratio (G-test) test of independence without correction`
- `Log likelihood ratio (G-test) test of independence with Williams' correction`
- `Log likelihood ratio (G-test) test of independence with Yates' correction`
- `Pearson's product-moment correlation`
- `Spearman's rank correlation rho`
- `Kendall's rank correlation tau`
- `DeLong's test for two ROC curves`
- `DeLong's test for two correlated ROC curves`
- `Venkatraman's test for two paired ROC curves`
- `Venkatraman's test for two unpaired ROC curves`
- `Bootstrap test for two correlated ROC curves`
- `Bootstrap test for two ROC curves`
- `Specificity test for two correlated ROC curves`
- `Specificity test for two ROC curves`
- `Sensitivity test for two correlated ROC curves`
- `Sensitivity test for two ROC curves`
- `Linear regression test of funnel plot asymmetry`
- `Linear regression test of funnel plot asymmetry (based on sample size)`
- `Linear regression test of funnel plot asymmetry (efficient score)`
- `Linear regression test of funnel plot asymmetry (methods of moment)`
- `Rank correlation test of funnel plot asymmetry`
- `Box-Ljung test`
- `Box-Pierce test`
- `Augmented Dickey-Fuller Test`
- `Phillips-Perron Unit Root Test`
- `Phillips-Ouliaris Cointegration Test`
- `KPSS Test for Level Stationarity`
- `KPSS Test for Trend Stationarity`
- `Two-sample t test power calculation`
- `One-sample t test power calculation`
- `Paired t test power calculation`
- `t test power calculation`
- `Two-sample comparison of proportions power calculation`
- `Balanced one-way analysis of variance power calculation`
- `Chi squared power calculation`
- `Multiple regression power calculation`
- `Mean power calculation for normal distribution with known variance`
- `Difference of proportion power calculation for binomial distribution (arcsine transformation)`
- `Repeated-measures ANOVA analysis`
- `Power for correlation`
- `Power analysis for between-effect test`
- `Power analysis for within-effect test`
- `Power analysis for interaction-effect test`
- `Randomized phase II selection design (Simon, Wittes and Ellenberg 1985)`
- `difference of proportion power calculation for binomial distribution (arcsine transformation)`
- `proportion power calculation for binomial distribution (arcsine transformation)`
- `approximate correlation power calculation (arctangh transformation)`
- `One ROC curve power calculation`
- `Two ROC curves power calculation`
- `Power for McNemar's Exact Test`
- `n is number in *each* group`
- `n is number in each group`
- `N is the number of observations`
- `different sample sizes`
- `same sample sizes`
- `difference in means`
- `mean difference`
- `mean`
- `mean of x`
- `difference in means between group {a} and group {b}`
- `mean in group {a}`
- `mean of y`
- `mean of the differences`
- `mean difference (x - y)`
- `difference in location`
- `location shift`
- `location`
- `(pseudo)median`
- `difference in (pseudo)median`
- `odds ratio`
- `common odds ratio`
- `ratio of variances`
- `ratio of scales`
- `probability of success`
- `correlation`
- `rho`
- `tau`
- `event rate`
- `rate ratio`
- `prop 1`
- `prop 2`
- `p`
- `P(X<Y)+.5*P(X=Y)`
- `difference in proportions`
- `AUC difference`
- `difference in AUC`
- `variance`
- `standard deviation`
- `median of x`
- `gaussian`
- `binomial`
- `poisson`
- `Gamma`
- `inverse.gaussian`
- `quasibinomial`
- `quasipoisson`
- `negative.binomial`
- `Forecasts from {model}`
- `AR ({p}) spectrum`
- `Smoothed Periodogram`
- `Raw Periodogram`
- `Median of Differences`
- `Rank-Biserial Correlation`
- `AUC of {roc}`
- `difference in proportion`
- `median-unbiased estimate & mid-p exact CI`
- `successful convergence`
- `Hessian is numerically singular: parameters are not uniquely determined`
- `Not all thresholds are increasing: fit is invalid`
- `the Hessian is numerically singular`
- `t value`
- `z value`
- `rejected`
- `not rejected`
- `exact`
- `analytical`
- `categorical`
- `numeric`
- `two.sided`
- `one.sided`
- `greater`
- `less`
- `number of successes`
- `number of events`
- `number of trials`
- `test statistic`
- `Brunner-Munzel Test Statistic`
- `num df`
- `denom df`
- `time base`
- `statistic`
- `increasing`
- `decreasing`
- `prop {n}`
- `parameter`


### Reviewed variant decisions

The following four remaining keys are now represented as exact source variants rather than separate concepts:
- **`median of x`** → `median`: identifies which sample's median is displayed.
- **`test statistic`** → `statistic`: explicit wording for the statistic reported by a test.
- **`num df`** → `numerator df`: abbreviated numerator degrees-of-freedom label.
- **`denom df`** → `denominator df`: abbreviated denominator degrees-of-freedom label.

The remaining 44 keys at the earlier inventory checkpoint were not added mechanically. They include generic method/options, explanatory sample-size text, group-indexed proportion labels, hypothesis-direction values, fit-status/error messages, and generic parameter/variable descriptors. Continue to inspect call sites before treating any of these as stable reusable concepts.


### Additional coefficient and probability labels

- **`rho`** is a standalone label for Spearman's rank-correlation coefficient (Spearman's rho, ρ), not a generic Greek-letter parameter. It is represented by the `spearmanRho` concept.
- **`tau`** is a standalone label for Kendall's rank-correlation coefficient (Kendall's tau, τ), based on concordant and discordant pairs. It is represented by the `kendallTau` concept.
- **`p`** is translated as a p-value in all seven locales, so it is recorded as a source variant of the existing `pValue` concept rather than as generic probability.

The locale values for `rho` and `tau` are the same mathematical symbols in all seven dictionaries; the source mapping nevertheless records each locale independently. The seven `terms.p` values are all exactly `p`, as appropriate for the sample-proportion symbol; the p-value translations belong to the separate `labels.p` key.


### Term keys shared with result-property labels

The following five English keys also occur as existing `FormatLocale.labels` concepts. Their seven non-English `FormatLocale.terms` values were checked individually and exactly match the label translations. They are recorded as term-map source variants under the existing concepts, rather than as duplicate statistical concepts:
- **`mean`** → `mean`
- **`correlation`** → `correlation`
- **`variance`** → `variance`
- **`standard deviation`** → `sd`
- **`statistic`** → `statistic`

This preserves the distinction between dictionary provenance and concept identity. The source key `statistic` already has the separate `test statistic` variant; the additional `statistic` term-map key is not a duplicate within the same dictionary because the host primary entry comes from the label map.


### Current coverage after the latest audit

The complete English-key inventory above remains exactly **241 keys**. The glossary currently covers **209** term keys: 160 primary term concepts plus 49 source variants. **32 keys remain unselected**. The decision bullets below this inventory are explanatory annotations, not additional inventory keys.


## Triage of the 32 currently unselected keys

The remaining keys have been inspected as a set, but they are not promoted solely because their translations exist. Their present classification is:

- **Generic descriptors or object labels (11):** `binary`, `classic`, `complete`, `default`, `flexible`, `interpolate`, `package`, `right`, `variable`, `varying`, and `parameter`. These words can describe different models, data types, algorithms, or options; a stable statistical concept cannot be inferred from the key alone.
- **Sample-size and design explanations (5):** `n is number in *each* group`, `n is number in each group`, `N is the number of observations`, `different sample sizes`, and `same sample sizes`. These are explanatory annotations or design descriptors, not procedure names; the two `n` strings differ only by emphasis markup.
- **Convergence, fit, and threshold messages (4):** `successful convergence`, `Hessian is numerically singular: parameters are not uniquely determined`, `the Hessian is numerically singular`, and `Not all thresholds are increasing: fit is invalid`. These belong in a warning/message inventory rather than being treated as reusable statistical terms.
- **Decision/status labels (2):** `rejected` and `not rejected`. They describe a test decision, but their output context and whether they are paired result statuses need a call-site check before assigning a shared concept.
- **Method, data-type, or direction descriptors (10):** `exact`, `analytical`, `categorical`, `numeric`, `two.sided`, `one.sided`, `greater`, `less`, `increasing`, and `decreasing`. These are method attributes, data-type labels, or alternative/direction values; their meaning depends on the API option or result field.

The call-site audit has already resolved three meaningful groups that were previously unselected: `p` / `prop {n}` / `prop 1` / `prop 2` are observed sample-proportion estimate names, and `anova` is the result-family name used by ANOVA model tables. Those keys are now selected and are not part of the 32 above. Do not reduce the unselected count by inventing a generic meaning for the remaining keys; inspect their emitting result or API field first.



## Source-variant semantic audit

All 49 source variants are now listed and classified in [SOURCE-VARIANT-REVIEW.md](SOURCE-VARIANT-REVIEW.md). The review distinguishes parallel dictionary occurrences, display/wording variants, method/design variants, indexed/sample-specific labels, and source-form anomalies. This classification matters: a source variant may share a broad procedure family without being an interchangeable synonym.

High-risk concept definitions were refined in the glossary data:
- Fisher mid-p now covers both central two-sided and one-sided alternatives.
- Regression coefficient inference now covers both t-reference and normal-reference z tests.
- Welch two-sample t-test now explicitly allows transformed-scale and bootstrap-calibrated forms.
- One-way analysis of means explicitly distinguishes classical equal-variance and Welch unequal-variance procedures.
- Fixed-specificity/fixed-sensitivity ROC notes clarify that the named coordinate is held fixed and the other coordinate is compared.

The exact source keys and all seven non-English dictionary values remain unchanged. The entries remain marked as not independently translation-reviewed.


## Unselected-term source audit

The 26 unselected keys have a separate source-call-site audit in [UNSELECTED-TERM-AUDIT.md](UNSELECTED-TERM-AUDIT.md). Do not add them mechanically: several are power-calculation notes, fit-status messages, option values, or generic descriptors rather than reusable statistical concepts. The exact term-render path is still unresolved for a small set, including `complete`, `rejected`, and `not rejected`.

The network-meta-analysis `treatment` and `TE` concepts are already selected glossary entries. Their implementation meaning and API translation inconsistency are documented in [NETWORK-META-TERMINOLOGY-AUDIT.md](NETWORK-META-TERMINOLOGY-AUDIT.md).


## Equivalence decision terms added to the glossary

Source-call-site tracing resolved the former unselected keys `rejected` and `not rejected`. Both are values of the `result` field in `src/htest/equivalence.ts` (TOST and binomial-difference equivalence testing), and generic formatting resolves scalar strings through the locale term dictionary.

They are now represented by:
- `equivalenceDecisionRejected`: rejects the null hypothesis of non-equivalence; equivalence is demonstrated within the specified margin.
- `equivalenceDecisionNotRejected`: the null of non-equivalence is not rejected; equivalence has not been demonstrated. This does not prove that the treatments differ or that there is no effect.

These meanings are deliberately context-specific. Do not reuse the definitions as generic interpretations of every “rejected” or “not rejected” label in all hypothesis tests. The unselected-term audit now tracks 26 remaining keys.


## Further source-call-site resolutions

The source audit resolved three additional keys:
- `right` is the upper one-sided interval selector in `binomCI` (`sides: "right"`, interval `[0, upper]`); added as `binomCIUpperSided`.
- `package` is the legacy `BlandAltmanResult.ciMethod` value selecting the BlandAltmanLeh approximation for limits-of-agreement intervals; added as `blandAltmanPackageInterval`, with a warning that literal translations of “package” may mislead.
- `analytical` is the analytical standard-error/t-quantile interval method in `mcreg`; added as `mcregAnalyticalInterval`, noting weighted Deming does not support it.

The 32 initially unselected keys now have 6 context-specific entries added, leaving 26 unselected. A separate possible rendering issue was identified for `complete`: `AliasResult.complete` is an object property and should be resolved as a label, not a term. The `terms.complete` entry is not evidence that the property label is translated.


## Complete-linkage method resolved

The `complete` key is now represented as `completeLinkage`. Source evidence:
- `src/multivariate/hclust.ts` defines `HclustMethod` with `complete`, uses the maximum of the two cluster distances for the update, and returns the selected method as a scalar result field.
- `src/multivariate/classIntervals.ts` uses complete linkage as the default method for the `hclust` style.
- Generic scalar-string formatting uses term resolution, so this is a genuine term-map use.

This is distinct from `AliasResult.complete`, which is an object property and needs label resolution. The possible alias label gap is tracked separately in `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`.

The 32 initially unselected keys have now yielded six context-specific glossary entries; 26 remain unselected.
