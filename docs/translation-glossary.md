# Statistical translation glossary


## Multilingual foundation design

This glossary is an audit and terminology-reference layer, not a runtime master dictionary. The project deliberately uses selective commonality: share concept definitions and useful validation rules, while preserving feature-specific translation structures where they make maintenance easier. See the [design principles](../experiments/translation-glossary/I18N-FOUNDATION-DESIGN.ja.md) and the [current architecture audit](../experiments/translation-glossary/I18N-ARCHITECTURE-AUDIT.ja.md) before proposing changes to the multilingual implementation.

This reference starts from translations that are already present in rStats.js. It supports future translations and terminology audits. It follows the project's language policy: English is the primary development and source language; Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese are equal-status library locales. No non-English locale is the master translation, and the Japanese documentation glossary does not make Japanese the preferred runtime language.

## Sources and scope

- [`translation-glossary.json`](translation-glossary.json) contains 227 selected statistical and model-output concepts: 67 result-property labels and 160 result terms, test/procedure names, and power/design labels, plus 49 source-phrase variants attached to existing concepts. Each entry records the English source key/display text, a definition and context, and the existing translations in all seven non-English locales. All entries are marked as transcribed but not independently reviewed. English is included as the source-language term, not as a claim that its runtime locale has higher status.
- The English labels come from `src/format/locale.ts`; the translations come from `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- These are actual `format()` / `print()` result-display strings, not translations generated for this glossary. The JSON records the source path and key for each entry.

- The glossary now includes 27 additional concepts transcribed from `FormatLocale.terms`: reusable statistical estimates, effect measures, event/count terms, and distribution-family names. The English phrase is the key itself (the English locale uses identity fallback and has an empty `terms` map); each of the seven non-English locale files supplies its own value under that exact key. The JSON records the English key and the locale dictionary source paths without treating Japanese as a source or pivot.
- The seven non-English `terms` dictionaries currently share 241 English keys. The 27 added entries are a selected, definition-backed subset, not an exhaustive transcription of all 241 strings. Some source keys are near-synonyms used in different result contexts (for example, `mean difference` / `difference in means`, and `AUC difference` / `difference in AUC`); they should not be collapsed without inspecting their call sites.

- The Japanese API-reference glossary remains [`docs/ja/api-glossary.md`](ja/api-glossary.md). It is the more detailed Japanese reference for `docs/ja/api/*.json`; this multilingual file complements it rather than replacing it. In the current branch, 16 API translation files were checked directly (distributions, hypothesis-tests, regression, linear-algebra, time-series, smoothing, descriptive-statistics, multivariate-analysis, causal-inference, plot-data, mixed-models, special-functions, numerical-methods, meta-analysis, survival-analysis, and estimated-marginal-means): 9,346 source entries in total, with a Japanese translation present for every entry. This is a verified subset, not a claim that every API area has been inventoried.

## How to use the entries

1. Treat each existing locale translation as evidence of current usage, not automatic proof of correctness. All seven non-English locales have equal standing; none is the pivot language for the others.
2. Read the definition and context before reusing a translation. A short display label may be ambiguous outside its result layout.
3. Keep concept distinctions explicit. For example, *standard error* and *standard deviation* are different; *rank* in a rank test is not the same concept as matrix rank; and *scale* as a measurement scale is not necessarily a distribution's scale parameter.
4. When a preferred translation is selected or changed, record the rationale and the relevant source location. If two translations are both valid in different contexts, keep separate entries or add a context note rather than forcing a single translation.
5. Do not change locale dictionaries as a side effect of glossary work. Translation changes should be proposed separately and reviewed against the affected output.

## Review status

The JSON entries are marked `transcribed-not-independently-reviewed`. They were extracted from the repository's existing locale dictionaries, but this first set has not yet had a full terminology review by language and statistical domain. In particular, context-sensitive labels such as `observed`, `expected`, `scale`, and `rank` need to be interpreted in their source result layouts.

The initial multilingual set is deliberately limited to shared result labels. The Japanese API glossary records choices made for the Japanese documentation and is useful evidence for Japanese usage, but it is not the authority for the other six non-English locales or for runtime-language precedence. For every language, record the established translation from that language's own repository source. Compare all seven translations against the same concept definition and context; do not route translations through Japanese. Do not invent translations where the repository has none. The next expansion should map API concepts and domain-specific result names to real locale entries, retaining source text, context, and a definition for each concept.

## Updating

When adding an entry to `translation-glossary.json`:

- use a stable `id` based on the concept, not on one language's spelling;
- include the exact English source text, the source file and key, and a concise definition;
- copy each locale's translation from its own existing repository source verbatim before proposing edits;
- compare each of the seven non-English translations directly with the shared concept definition and English source, never by translating through Japanese or another intermediate locale;
- mark uncertain or unreviewed entries explicitly; and
- preserve distinctions between concepts even when a language uses the same word for more than one concept.


## Additional terms from result terminology dictionaries

The JSON includes a selected subset of `FormatLocale.terms` entries, beyond the property labels. These cover group means and differences, location shifts, (pseudo)medians, odds and rate ratios, proportions, ROC AUC differences, rank-biserial correlation, event/trial counts, and distribution-family names.

For these entries, the English phrase is the exact dictionary key. `src/format/locale.ts` documents that `terms` translates English strings carried by results; the English locale leaves `terms` empty and therefore uses the key unchanged. Each of the seven non-English locale dictionaries contains the corresponding value under the same English key. This source structure is recorded explicitly in each JSON entry. It does not imply that one non-English locale is a source for another.

The selected 27 additions have concise concept definitions and context notes. They remain marked `transcribed-not-independently-reviewed`: exact extraction and complete locale coverage do not replace independent statistical and linguistic review. Similar-looking keys are retained as separate source phrases until their result contexts establish whether they are true synonyms or distinct reporting labels.

A further 29 entries cover commonly reported statistical tests and procedures, including t tests, variance-homogeneity tests, rank-based tests, normality tests, contingency-table tests, correlation tests, ROC comparisons, and time-series stationarity/diagnostic tests. Each has a concise definition and domain context. Their translations are exact values from the seven locale `terms` maps; all remain marked unreviewed independently. Definitions summarize the statistical purpose and should be checked before any translation is promoted to a preferred term.


A further 19 entries come from property labels whose English locale value is not explicitly present in `locale.ts`; English therefore falls back to the property key itself. Their seven non-English values are copied from the matching key in each locale dictionary. These include time points, strata, seasonal/trend components, MDS stress, confidence bands, lags, proportions, series, periods, deviations, remainders, coordinate points, model errors, iterations, and model terms. Context notes identify the relevant result families. The Japanese locale's `phase` label currently says 「段階」 although the API context is spectral phase; the glossary records 「位相」 as a candidate without changing runtime text.

The label dictionaries are not fully symmetric with English: all seven non-English files share 715 keys, while English has 698; the union has 724. The nine English-only and 26 translation-only keys are recorded in `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md`. A missing locale key may be an intentional identity fallback or an unresolved label, so it must be checked in context rather than automatically treated as an error.



The test/procedure subset was extended with 20 additional entries: Shapiro-Francia, Cramér-von Mises, Lilliefors, Pearson chi-square normality, Jarque-Bera, Grubbs, Boschloo, Cochran-Mantel-Haenszel, Stuart-Maxwell, linear-by-linear association, correlated DeLong and paired/unpaired Venkatraman ROC tests, Box-Pierce, Phillips-Perron, Phillips-Ouliaris, trend-stationarity KPSS, funnel-plot asymmetry tests, and the exact two-sample Kolmogorov-Smirnov test. These additions are also transcribed from the seven locale dictionaries and remain unreviewed independently.


The glossary also includes 19 power-analysis and design labels: one- and two-sample and paired t-test power, proportion comparisons, one-way and repeated-measures ANOVA, chi-squared tests, multiple regression, known-variance normal means, correlation, between/within/interaction effects, ROC performance/comparison, exact McNemar power, and a randomized phase II selection design. Definitions distinguish power calculations from the underlying tests and identify the design context.


The test-name coverage was further extended with 17 procedures: Mood's two-sample scale test, Tamhane T2, Quade, Page's ordered aligned-rank test, Williams trend, Kendall's concordance W, runs test, trend in proportions, exact Poisson and Poisson-rate comparison, exact conditional stratified independence, G tests, Yates-corrected Pearson chi-square, corrected Mantel-Haenszel, and one-/two-sample proportion tests. These entries distinguish the design and correction where the source label specifies one.


Two additional distinctions are now explicit: Campbell's Pearson `N-1` chi-squared variant (scaled by `(N - 1) / N`, without continuity correction) and the exact one-sample Kolmogorov-Smirnov test. These are kept separate from the ordinary Pearson test and the exact two-sample Kolmogorov-Smirnov procedure.


The latest expansion adds the distribution-location parameter, the Brunner-Munzel relative-effect quantity, ROC AUC labels, (pseudo)median differences, t/z statistic labels, and network-meta-analysis `treatment` / `TE` terminology. Thirty-seven concepts also record 51 alternate English source phrases (e.g. `difference in means`, `difference in AUC`) with their own exact seven-locale values. These variants are stored under their shared concept rather than duplicated as separate concepts.

A cross-locale terminology warning is recorded for network meta-analysis: `treatment` and `TE` are not consistently rendered across the API and locale dictionaries. In particular, the Japanese `TE` term currently reads 「効果量」 although the API defines it as a treatment-effect contrast; Simplified Chinese and Korean also use wording closer to generic effect size. This remains an explicit review issue, not a silent translation change.


The JSON is now schema version 2. It records the source kind and exact translation paths for identity-fallback labels and supports `sourceVariants` so alternate source phrases can share one concept without losing their exact locale strings. The validator checks both primary entries and variants.


Four additional time-series terms are included: autoregressive spectrum, smoothed periodogram, raw periodogram, and forecasts from a named model. The spectral entries distinguish a model-based spectrum from smoothed and unsmoothed periodogram estimates.


The latest additions cover equivalence testing (TOST), the classical equal-variance two-sample t test, one-way mean analysis (classical and Welch variants), regression coefficient t/z tests, Tamhane T2', a chi-squared goodness-of-fit test for specified probabilities, and the median of paired differences. A concept-boundary review promoted one-sample, paired, and Welch two-sample TOST labels to separate concepts because they differ in estimand/design or variance model; only the leading-space pooled-variance two-sample method string remains a source variant of the two-sample TOST concept. A further review separated the Brunner-Munzel test statistic from the test procedure itself; the statistic is a studentized rank-based quantity, not the relative-effect estimate. Source-variant contexts now state the exact inferential or display distinction rather than using generic boilerplate.


The latest expansion adds one- and two-sample z tests, Weibull and logistic distribution families, logit and identity link functions, Euclidean distance, and Fisher's mid-p test. Additional source variants preserve exact/asymptotic Kolmogorov-Smirnov methods, continuity-corrected/uncorrected McNemar and proportion tests, corrected G-test and Mantel-Haenszel methods, and the three regression variants for funnel-plot asymmetry.


Four additional post-Friedman procedures are now covered: Shirley-Williams, Conover all-pairs, Nemenyi-Wilcoxon-Wilcox all-pairs, and Nemenyi-Wilcoxon-Wilcox-Miller many-to-one. Their definitions specify the balanced complete-block design and the comparison target/control group, based on the corresponding API summaries.


The ROC comparison cluster now distinguishes bootstrap comparison of AUC/partial AUC, sensitivity at a fixed specificity, and specificity at a fixed sensitivity, each for correlated and unpaired curves. The source method names “Specificity test” and “Sensitivity test” refer to the fixed coordinate, not the quantity being compared; this counterintuitive naming is explicitly documented in the concept notes.


The power-analysis coverage now also includes one-sample binomial-proportion power using the arcsine transformation and the median-unbiased binomial estimate with a mid-p exact interval. A lowercase alternate key for the two-proportion power calculation is retained as a source variant. The correlation-power variant preserves the source spelling “arctangh” while noting that the mathematical transformation is Fisher's arctanh; the source typo is not silently corrected.


A Hessian-matrix concept was added from the numerical-methods API descriptions. The t-test source variants now also preserve pooled-standard-deviation wording, the intentional leading-space R-compatible pooled-test labels, and log-transformed/bootstrap Welch method names. The leading spaces are documented as intentional source output, not silently trimmed.


The Poisson rate-test term `time base` is included as the exposure duration associated with each count. The Brunner-Munzel test entry also tracks the exact result label “Brunner-Munzel Test Statistic” as a source variant, distinguishing the test statistic from the relative-effect estimate.


The Kendall concordance entry also preserves the exact result label “Kendall's coefficient of concordance Wt” as a source variant of the W concept. The `Wt` form denotes the coefficient corrected for tied ranks; it is not a separate agreement construct, but the correction must remain explicit in the variant context.


The inventory also preserves exact output-label variants for `median of x` (the median of the x sample), `test statistic` (an explicit form of the general statistic label), and abbreviated numerator/denominator degrees-of-freedom labels (`num df`, `denom df`). These are variants of existing concepts, not additional statistical constructs.


The coefficient-symbol keys `rho` and `tau` are represented as separate concepts for Spearman's rho and Kendall's tau, respectively. A call-site audit established that `FormatLocale.terms.p` is the observed sample proportion estimate in a one-sample proportion test, not a p-value; the p-value translation belongs to the separate `FormatLocale.labels.p` key. The multi-sample proportion estimate names `prop 1`, `prop 2`, and the dynamic `prop {n}` pattern are recorded as source variants of the sample-proportion concept. The `anova` term is included specifically as the result-family name for sequential and model-comparison tables returned by `anova()`; `aov()` and `aovSummary()` have distinct family identifiers.


Five additional term-map keys (`mean`, `correlation`, `variance`, `standard deviation`, and `statistic`) have the same wording and seven locale values as existing result-property label concepts. They are preserved as term-map source variants under those concepts, so the glossary records both dictionary contexts without duplicating the underlying statistical concepts.


See [SOURCE-VARIANT-REVIEW.md](../experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md) for the semantic audit of all 49 exact source variants. The review distinguishes lexical/display variants from method, design, and alternative-hypothesis variants; it also records source-string defects without silently changing runtime keys.


See [UNSELECTED-TERM-AUDIT.md](../experiments/translation-glossary/UNSELECTED-TERM-AUDIT.md) for source-call-site triage of the 32 terms not yet represented as concept entries. See [NETWORK-META-TERMINOLOGY-AUDIT.md](../experiments/translation-glossary/NETWORK-META-TERMINOLOGY-AUDIT.md) for the source-grounded treatment / TE distinction and API terminology inconsistencies.


See [DATASET-COVERAGE-VALIDATION.md](../experiments/translation-glossary/DATASET-COVERAGE-VALIDATION.md) for the static cross-check of all glossary records against the seven locale dictionaries and the exact accounting of all 241 term keys.
