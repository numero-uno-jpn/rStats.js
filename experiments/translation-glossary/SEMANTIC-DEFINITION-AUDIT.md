# Statistical definition audit

## Purpose and review standard

This report records source-grounded checks of glossary definitions where an incorrect direction, estimand, null hypothesis, design, or method could materially change interpretation. It is separate from translation transcription: a correct locale/source match does not establish that the shared English definition is statistically correct.

For each reviewed entry:
1. identify the producer and result field in rStats.js;
2. inspect the implementation's mathematical definition and sample ordering;
3. distinguish the estimate/estimand from the test statistic and null hypothesis;
4. correct the glossary definition only when the source evidence is unambiguous;
5. preserve locale strings and review status unless a separate translation review justifies a change.

## Corrected: Brunner-Munzel relative effect

**Glossary entry:** `relativeEffect`  
**Source label:** `P(X<Y)+.5*P(X=Y)`  
**Implementation:** `src/htest/brunnerMunzelTest.ts`

### Defect

The previous glossary definition said that the quantity was the probability that an observation from X exceeds one from Y, plus half the tie probability. That reverses the inequality in the displayed formula.

### Source evidence

The implementation's mathematical comment defines the relative effect as

`p = P(X < Y) + P(X = Y)/2`

and the returned result exposes the estimate under the exact name `P(X<Y)+.5*P(X=Y)`. The first sample is X and the second sample is Y. Thus the event counted by the first term is that an observation from Y is greater than an observation from X (for the corresponding independent draws), not the reverse.

The Brunner-Munzel test tests the null value 1/2 for this relative effect. The estimate itself is distinct from the studentized Brunner-Munzel test statistic W and its t-reference inference.

### Correction made

The definition now reads:

> The probability that a randomly selected observation from the second sample (Y) exceeds a randomly selected observation from the first sample (X), plus half the probability of a tie: P(X < Y) + 0.5 P(X = Y). This is the Brunner-Munzel relative effect.

The context now explicitly identifies X as the first sample, Y as the second sample, and 1/2 as the null value tested by the Brunner-Munzel procedure.

No locale translation, runtime source, API JSON, generated file, or test was changed. The translation review status remains `transcribed-not-independently-reviewed`.

## Follow-up audit queue

The source-grounded definition pass has now covered contrast ordering; odds/rate/variance/scale ratios; confidence intervals and levels; standard error versus standard deviation; rank-based relative effects and Hodges–Lehmann estimates; selected test null hypotheses; model coefficients versus QR effects; model-family variance assumptions; major meta-analysis estimands; exact binomial, Fisher, and conditional Mantel–Haenszel tail conventions; G-test correction methods; ROC bootstrap/permutation resampling schemes; and sampleSize versus nobs. Continue with unresolved procedures and assumptions rather than repeating these completed checks.

1. **Procedure-specific inference conventions:** continue checking exact, mid-p, asymptotic, bootstrap, permutation, and Monte Carlo procedures outside the reviewed binomial/Fisher/CMH/G-test and ROC cases. Prioritize where two-sided tail rules, conditioning, continuity corrections, or the resampling unit materially change interpretation.
2. **Model and omnibus tests:** inspect likelihood-ratio, score, Wald, and model-comparison statistics in regression and other model families, including their tested nulls, degrees of freedom, and special cases. The G-test and meta-regression QM have been reviewed; this is not a claim that all model-comparison procedures are covered.
3. **Design-specific assumptions:** continue reviewing tests whose validity depends on pairing, independence, common shape, normality, censoring, or stratification; do not infer assumptions from a test name alone.
4. **Translation candidates:** review each language independently, prioritizing spectralPhase, binomCIUpperSided, treatmentEffectTE, differenceInPseudoMedian, effects, yi, and scale. Use Japanese API documentation only as evidence for Japanese; do not use it as a pivot for other locales. Keep proposals separate from current strings and do not promote review status without independent review.
5. **Unselected labels:** continue checking whether high-value labels have an active built-in producer and a stable concept before adding them. Preserve the 26 unselected term keys unless producer/render-path evidence justifies promotion.
6. **Executable validation:** obtain a real checkout and run the glossary validator, TypeScript compiler, and relevant tests before claiming executable validation. The 2,376-value static source-parity pass and structural recounts are not substitutes.

Do not mark a definition reviewed merely because its wording sounds plausible. Record exact implementation/API evidence and any assumptions required for the interpretation.


## Core inferential and effect-measure definitions refined

A second source-grounded batch tightened definitions that were previously too terse to distinguish concepts reliably:

- **Confidence interval (`confInt`)** now describes an interval estimate and its relationship to repeated-sampling coverage, without implying that the fixed parameter has a probability of lying in the realized interval.
- **Confidence level (`confLevel`)** now explicitly means the nominal long-run coverage target of the interval procedure under its assumptions.
- **Standard error (`se`)** now identifies the sampling variability of an estimator and distinguishes it from dispersion among individual observations.
- **Standard deviation (`sd`)** now identifies the nonnegative square root of variance and states that it is on the same scale as the underlying quantity.
- **Residual standard error (`sigma`)** now describes an estimate of residual standard deviation and gives the ordinary least-squares expression `sqrt(RSS / dfResidual)`, while allowing weighted/specialized model families to use their corresponding fitting quantities.
- **Odds ratio (`oddsRatio`)** now explicitly defines odds as `p / (1 - p)`, makes group ordering explicit, and notes that reversing the groups takes the reciprocal.
- **Event rate (`eventRate`)** now explicitly uses event count divided by exposure and distinguishes a rate from an event probability.
- **Rate ratio (`rateRatio`)** now states the first-group rate divided by the second-group rate and records the `poissonTest` estimate `(x1/T1)/(x2/T2)`; reversing group order takes the reciprocal.

### Implementation evidence

- `src/format/locale.ts` supplies the distinct labels `confidence interval`, `confidence level`, `standard error`, `standard deviation`, and `residual standard error`.
- `src/models/lm.ts` computes residual variance as `rss / dfResidual`, takes its square root for `sigma`, and derives coefficient standard errors from the coefficient covariance diagonal times residual variance.
- `src/htest/poissonTest.ts` defines the two-sample estimate as `(x1 / T1) / (x2 / T2)`, returns the label `rate ratio`, and returns the one-sample estimate as event count divided by its time base.
- `src/htest/fisherTest.ts` identifies the 2×2 Fisher estimate as a conditional maximum-likelihood odds ratio and labels the result accordingly.

Only English definitions and contexts in the glossary changed. Existing locale strings, source metadata, runtime code, API translations, generated files, and tests were not changed. Translation review statuses remain unchanged.


## Ordered contrasts: mean difference and ROC AUC difference

Two further definitions now state the sign convention rather than leaving the direction implicit.

- **Mean difference (`meanDifference`)** is defined as an ordered signed contrast. The two-sample `tTest` implementation computes the first sample mean minus the second (`mean(x) - mean(y))); paired inference uses the ordered within-pair difference. Formula-based comparisons identify the first and second factor levels, and the exact group-placeholder variant records group {a} minus group {b}.
- **AUC difference (`aucDifference`)** is defined as `AUC(roc1) - AUC(roc2)`. The `rocTest` implementation constructs the two-curve contrast in that order and uses zero as its null value. Reversing the curve order reverses the sign.

### Implementation evidence

- `src/htest/tTest.ts`: paired tests are explicitly on `x - y`; two-sample tests compute the t statistic from `mean(x) - mean(y)`; formula results name the first and second factor levels in order.
- `src/htest/rocTest.ts`: the result identifies `roc1` and `roc2`, sets the null-value name to `difference in AUC`, and forms the contrast as the first curve's AUC minus the second curve's AUC.

The exact locale values and source keys are unchanged. These edits clarify English definitions/contexts only and do not constitute translation review.


## Signed-rank pseudomedian

The `pseudomedian` entry was previously circular ("the median or pseudomedian, depending on the test"). It now defines the estimator used by the built-in signed-rank confidence-interval path.

**Implementation evidence:** `src/htest/wilcoxTest.ts` defines `walshAverages(x)` as the sorted values `(xᵢ + xⱼ)/2` for `i ≤ j`. The exact signed-rank interval uses the order statistics of those Walsh averages and reports their median (Hodges-Lehmann estimate) under the label `(pseudo)median`. The conditional and normal-approximation signed-rank paths also report that label.

The glossary now states that the pseudomedian is the median of the Walsh averages for one-sample or paired signed-rank inference. It notes that this coincides with the population median under a symmetric location model, but is not generally interchangeable with the ordinary sample median.

No locale strings or runtime source changed.


## Variance ratio, scale ratio, and location shift orientation

The following definitions now identify the first/second sample order and the parameter being compared:

- **Variance ratio (`varianceRatio`)**: sample variance of x divided by sample variance of y. `src/htest/varTest.ts` documents and computes the F statistic from `(s_x² / s_y²) / ratio`; the estimate is `s_x² / s_y²`, and the numerator/denominator degrees of freedom correspond to x and y. Reversing the sample order takes the reciprocal.
- **Scale ratio (`scaleRatio`)**: scale(x) divided by scale(y) in the Ansari-Bradley interval/estimate. `src/htest/ansariTest.ts` explicitly evaluates the test statistic for `x / s` against y, with null ratio 1. Reversing the sample order takes the reciprocal.
- **Location shift (`locationShift`)**: a signed shift of the first distribution relative to the second under a location-shift model. `src/htest/wilcoxTest.ts` shifts x by subtracting the candidate d before comparing it with y. The definition explicitly avoids equating this parameter with a difference in arithmetic means and states the location-shift assumption.

No locale strings or runtime source changed.


## Rank-biserial correlation and Hodges-Lehmann location estimates

A further check of `src/htest/tostExtra.ts` found that two definitions needed more than a generic two-group description.

### Rank-biserial correlation

The implementation documents the effect size as the difference between favorable and unfavorable cross-group pairs or signed ranks:
- For two independent samples, it computes `2U/(n1*n2) - 1`, where U is the first sample's Mann-Whitney count with half weight for ties. Positive values favor the first sample relative to the second.
- For one-sample or paired signed ranks, it computes `(T+ - T-) / (n(n+1)/2)`; zero differences receive ranks but contribute to neither signed-rank sum.

The glossary definition and context now cover both independent-sample and signed-rank forms, specify the ordering, and distinguish this effect size from Pearson correlation.

### Difference in (pseudo)median

The previous definition described a difference between sample medians/pseudomedians, and the context incorrectly invoked Hodges-Lehmann estimates without defining them. The implementation documentation in `src/htest/tostExtra.ts` identifies the location estimate as:
- the median of pairwise cross-sample differences for two independent samples;
- the median of within-pair differences for paired data;
- the one-sample pseudomedian, which is the median of Walsh averages.

The glossary now defines this Hodges-Lehmann location estimate and explicitly warns that the independent-sample estimator is **not** generally the difference between the two sample medians. The one-sample pseudomedian is consistent with the separate `pseudomedian` entry.

No locale strings or runtime code changed.


## Basic descriptive terms tightened

The definitions for `median`, `variance`, and `number of successes` were also strengthened:
- Median is now defined as a 0.5 quantile, avoiding the potentially over-narrow phrase “middle order statistic” for distributions and samples.
- Variance is now defined as the expected squared deviation from the mean, with the sample-estimator divisor left procedure-specific.
- Number of successes is defined as a count of trials producing the designated outcome, with an explicit warning not to confuse trials and observations when one observation can contain multiple trials.

These are definition-only edits; the source translations and review statuses are unchanged.


## Core model-summary quantities refined

Further definition checks tightened several commonly displayed result labels:
- `mean` is explicitly the arithmetic average (sum divided by count).
- `F statistic` is identified as a statistic compared with an F reference distribution, typically a ratio of mean squares in ANOVA/regression.
- `degrees of freedom` is described as procedure-specific and linked to the reference distribution, with numerator/denominator/residual forms distinguished.
- `RSS` is defined as squared observed-minus-fitted residuals, with model weights where applicable.
- `deviance` is described as a model-specific likelihood-based lack-of-fit measure; the saturated-versus-fitted log-likelihood interpretation is limited to likelihood-based GLMs, with quasi-deviance noted separately.
- `covariance` now identifies centered cross-products and product units; `correlation` distinguishes Pearson linear association from rank/monotonic coefficients.
- `pValue` now explicitly says it is not the probability that the null hypothesis is true.
- `numberOfEvents` is distinguished from an exposure-adjusted event rate.

These definitions are intentionally general where the same display label is reused across model families. No source translation or runtime implementation changed.


## Generalized linear model families clarified from their variance functions

The model-family entries had been defined largely by repeating their names. They now distinguish the response support and the variance specification implemented in `src/models/glmFamily.ts`:

- Gaussian: continuous normal response with constant variance function.
- Binomial: binary or success/trial response with variance function proportional to `μ(1 − μ)`.
- Poisson: nonnegative count response with mean and variance `μ` before exposure offsets; dispersion fixed at 1.
- Gamma: positive continuous response with variance proportional to `μ²`.
- Inverse Gaussian: positive continuous response with variance proportional to `μ³`.
- Quasi-binomial: quasi-likelihood variance `φ μ(1 − μ)`, allowing non-fixed dispersion and not specifying a full probability distribution.
- Quasi-Poisson: quasi-likelihood variance `φ μ`, allowing estimated dispersion and not specifying a full probability distribution.
- Negative binomial: count response with mean `μ`, shape `θ`, and variance `μ + μ²/θ`; it approaches the Poisson limit as `θ` tends to infinity.

The definitions distinguish quasi-likelihood families from full probability distributions and avoid describing quasi-Poisson/quasi-binomial as ordinary distributions. No locale translations changed.


## Wilcoxon rank-sum location estimate

The `differenceInLocation` entry was previously described only as a difference between location parameters or central positions. The implementation provides a more specific estimand.

**Source evidence:** `src/htest/wilcoxTest.ts` defines the exact rank-sum interval from the order statistics of the pairwise differences `x_i - y_j` and reports their median as the estimate. Its normal-approximation interval shifts the first sample by a candidate d and finds the value where the standardized rank-sum statistic crosses zero. The source-level file comment identifies this as the Hodges-Lehmann location estimate.

The definition now identifies the estimate as the median of all pairwise first-sample-minus-second-sample differences, with the common-shape/location-shift assumption stated. It explicitly distinguishes this estimator from the difference between sample means or sample medians. The related `differenceInPseudoMedian` entry now cross-references the rank-sum wording while retaining the separate paired and one-sample cases.

No locale values or runtime code changed.


## Difference in proportions

The `differenceInProportions` definition now states that it is a signed two-group contrast, ordinarily first-group proportion minus second-group proportion. The context and note make the group ordering explicit and distinguish this additive contrast from a risk ratio, odds ratio, and one-sample proportion estimate. Reversing the group order reverses the sign.

No locale translations or runtime code changed.


## Time-series null hypotheses and normality diagnostics

A focused review of time-series and distributional test definitions made the null hypotheses explicit where they are central to interpretation:

- Box-Ljung: joint null that autocorrelations through the specified lag are zero.
- Augmented Dickey-Fuller and Phillips-Perron: null hypothesis of a unit root; their correction strategies are distinguished (lagged differences versus nonparametric correction for serial correlation/heteroskedasticity).
- Mauchly: null hypothesis of sphericity/equal variances of within-subject contrasts.
- Grubbs: null hypothesis that no single observation is an outlier, under a normal-population assumption.
- Anderson-Darling: null of normality, with stronger weight on tail discrepancies.
- Lilliefors: null of normality when the normal parameters are estimated from the sample; the reference distribution accounts for that estimation.
- Shapiro-Francia: null of normality, based on correlation between ordered observations and expected normal scores.

KPSS definitions already state the opposite null orientation (level or trend stationarity), and Phillips-Ouliaris already states the null of no cointegration. These distinctions are important: ADF/PP and KPSS do not share the same null hypothesis.


## Categorical and ROC test nulls made explicit

A final test-definition pass made the inferential null explicit for several procedures where it is easy to confuse the test family with its target:

- Jarque-Bera: null of normality; the statistic uses sample skewness and kurtosis and has a large-sample chi-squared reference.
- Boschloo: unconditional exact test of independence/equality of two proportions in a 2-by-2 table, using Fisher's exact p-value as the test statistic.
- Cochran-Mantel-Haenszel: null of conditional independence across 2-by-2 strata, controlling for the stratification variable.
- DeLong: null of equal AUCs; the correlated version uses the covariance between the two ROC estimates.
- Pearson with Yates correction: null of independence in a 2-by-2 table.
- G-test of independence: null of independence between categorical variables; the correction choice is part of the method variant.

These clarifications complement the earlier explicit nulls for Fisher, McNemar, Cochran Q, Stuart-Maxwell, and the ROC curve-shape tests. No locale translations or runtime source changed.


### Translation consequence

The current ja/fr/de/es/zhHans/ko/ptBR strings for `differenceInPseudoMedian` all read as a “difference of (pseudo)medians”, which can suggest subtracting two sample medians. That is not the independent-sample Hodges-Lehmann estimator described above. A language-specific candidate review is recorded in `TRANSLATION-REVIEW-CANDIDATES.md`; no locale value was changed.


## Frequency count versus spectral frequency

The English label map contains two distinct keys with the same display text:
- `frequency`: a count of occurrences in descriptive/categorical summaries;
- `freq`: the frequency coordinate of a spectrum or cumulative periodogram, measured in cycles per unit time.

`src/timeseries/spectrum.ts` returns `freq` as Fourier frequencies and documents them as cycles per unit time; `cpgram()` returns the plotted frequencies as well. The glossary previously treated the label `frequency` as both a count and a time-series frequency concept. It now separates the two concepts: `frequency` is the occurrence count, and `spectralFrequency` is the spectral coordinate.

The existing translations for `FormatLocale.labels.freq` duplicate the count-sense translations. This is flagged for language-specific review in `TRANSLATION-REVIEW-CANDIDATES.md`; the locale dictionaries were not changed.


## Meta-analysis study labels versus study counts

The `studlab` property is an array of study labels/identifiers attached to meta-analysis results. `src/meta/studlab.ts` validates a non-empty string for each study/contrast record and intentionally permits duplicate labels; in network meta-analysis, repeated labels group contrasts from the same multi-arm study. The English property label is simply “studies”, which can be mistaken for a count. A separate `studyLabels` concept now records the actual field meaning. The legacy label key `k.all` also displays as “studies”, but no active built-in producer was identified and it remains unselected.


## Fixed effects in mixed models

The `fixef` property in `src/models/lmer.ts` and `src/models/glmer.ts` contains the estimated fixed-effect coefficients (β). Related properties are `fixefNames` (names of fixed-effect design-matrix columns) and `coefTable` (the coefficient table). The glossary now records the fixed-effects concept separately from random-effects variance/correlation parameters (`varCorr`) and group-level conditional modes (`ranef`).


## Linear-model `effects` are QR-transformed response coordinates

The glossary entry for the result label `effects` previously described a generic model effect, estimated contrast, or effect component. Inspection of the actual result type shows that this wording is materially misleading for the built-in linear-model property.

**Source evidence:** `src/models/lm.ts` defines `LmFormulaResult.effects` as the effects `Q'y` of the (weighted) fit, one per row of nonzero weight. The fit is based on the QR decomposition of the model matrix. `src/models/aovTables.ts` likewise distinguishes the fit's QR effects from the term-level projections used to construct ANOVA/model tables. The formatter maps the property name `effects` through `FormatLocale.labels`.

The glossary definition now identifies the vector as the response transformed by the orthogonal factor of the QR decomposition, Qᵀy, and explicitly distinguishes it from regression coefficients, treatment/effect-size estimates, and contrasts. The context is tied to `LmFormulaResult.effects` rather than asserting that every use of the English word “effects” denotes the same statistical quantity.

No locale translation values or runtime files changed. The existing translations remain transcription-only and are flagged for a separate language-specific semantic review because literal “effects” wording may suggest treatment effects or effect sizes.


## Model coefficients are parameter estimates, not generic effects

The glossary's earlier definition “Regression or model coefficients” was too terse to distinguish coefficients from the nearby `effects` label and from substantive effect measures.

**Source evidence:** `src/models/lm.ts` defines `LmResult.coefficients` as the model coefficients in model-matrix order, with the intercept first and `NaN` for aliased columns. Its `coefTable` contains the estimates, standard errors, t statistics, and two-sided p-values for estimable columns. `LmFormulaResult` additionally records `coefNames` as the model-matrix column names. The source therefore supports describing these as fitted-model parameter estimates whose interpretation depends on the design-matrix coding and model parameterization.

The glossary now states that coefficients may represent intercepts, slopes, or coding-dependent contrasts; for a generalized linear model they are ordinarily expressed on the linear-predictor scale. It explicitly cautions that a coefficient is not automatically a marginal or causal effect, and distinguishes coefficients from the QR-transformed `effects` vector and standardized effect sizes.

No locale translation values or runtime files changed. The existing translations remain transcription-only.


## Variance-homogeneity tests: Levene, Fligner–Killeen, and Bartlett

A focused source review separated three procedures that the glossary had described too generically.

- **Levene/Brown–Forsythe:** `src/htest/leveneTest.ts` computes a one-way ANOVA of the absolute deviations from each group's center. The default center is the median (Brown–Forsythe form); `center: "mean"` selects the mean-centered form. The glossary now records both the transformation and the option/default distinction.
- **Fligner–Killeen:** `src/htest/rankTests.ts` centers each group at its median, pools the absolute deviations, ranks them, transforms ranks to normal scores, and computes the group-score statistic with a chi-squared reference on (k-1) degrees of freedom. The glossary now states this construction and its robustness to non-normality.
- **Bartlett:** `src/htest/varTest.ts` defines Bartlett's test for several normal samples. The glossary now makes the independent-normal-population assumption explicit and retains the warning that non-normality can distort the test.

The three definitions now distinguish the mean/median centering choice, the rank-based robust procedure, and Bartlett's normality-sensitive calibration. No locale translation values or runtime files changed.


## Two-sample rank tests of scale: Mood and Ansari–Bradley

The Mood and Ansari–Bradley entries were checked against their implementations to make their rank scores and estimands explicit.

- **Mood:** `src/htest/rankTests.ts` assigns pooled observations squared scores based on their distance in rank position from the center of the pooled ordering. Tied positions receive the average score. The sum for the first sample is standardized using its null mean and variance and compared with the normal distribution. The glossary now identifies this as a two-sample scale/spread test, not a location or mean comparison.
- **Ansari–Bradley:** `src/htest/ansariTest.ts` assigns each pooled rank (r) the symmetric score (min(r, N+1-r)) and sums the scores for the first sample. The glossary now records the score construction and distinguishes the scale comparison from mean/median tests. When its optional interval is requested, the reported estimate is the scale ratio (s_x/s_y), with locations taken as zero; the implementation can return undefined limits when the samples differ in location.

No locale translations or runtime source changed.


## Common odds ratio in the Cochran–Mantel–Haenszel test

The glossary previously defined a common odds ratio only as an estimate across strata under a shared-effect assumption. Inspection of `src/htest/mantelhaenTest.ts` provides a more exact definition and distinguishes the asymptotic and exact procedures.

For a 2 × 2 × K table, the asymptotic Mantel–Haenszel estimate is `sum(aₖ dₖ / nₖ) / sum(bₖ cₖ / nₖ)`, where the four cells and stratum total are defined by the table's row/column ordering. The exact conditional procedure uses the conditional distribution of the sum of the first cells given all margins, with the common odds ratio as the noncentrality parameter, and reports its conditional maximum-likelihood estimate. The glossary now records both estimators and warns that the common odds ratio is not the unweighted arithmetic mean of stratum-specific odds ratios.

The row/column orientation is consequential: reversing one variable's category order reciprocates the odds ratio. No locale translation values or runtime code changed.


## Beta-regression pseudo R-squared is a model-specific measure

The source label `pseudoRSquared` was not yet represented as a selected glossary concept. Its active producer is `src/models/betareg.ts`, which defines `BetaregResult.pseudoRSquared` and `BetaregSummaryResult.pseudoRSquared`. The implementation calculates the squared weighted correlation between the mean-model linear predictor `eta` and `g(y)`, where `g` is the selected mean link (`gy = y.map(v => l1.fun(v))`).

Added the concept `beta-regression pseudo R-squared` with the exact English label and all seven locale values. The definition explicitly says this is not a proportion of variance explained and is not interchangeable with likelihood-based measures such as McFadden's R-squared. This distinction is material: `src/models/tobit.ts` separately documents McFadden's R-squared as `1 - loglik[1] / loglik[0]`, but does not expose that quantity through the `pseudoRSquared` result field.

The locale values were copied directly from `FormatLocale.labels.pseudoRSquared` in each language's source file. No locale dictionary or runtime implementation changed.


## Adjusted R-squared in linear models

The explicit label `adjRSquared` was not previously represented as a selected concept. `src/models/lm.ts` calculates `LmResult.adjRSquared` as `1 - (1 - R²) × ((n - d) / dfResidual)`, where `d` is 1 when an intercept is present and 0 otherwise; `n` counts rows with nonzero weight and `dfResidual = n - rank`. The ordinary R² uses the model's weighted or unweighted sums of squares as appropriate. With an intercept-only model, the implementation returns 0 for both R² measures, as R does.

Added the concept with all seven exact locale values and the implementation-specific formula. The definition distinguishes adjusted R-squared from pseudo-R-squared measures, whose formulas depend on the model family. No locale dictionary or runtime source changed.


## Core meta-analysis labels: I², tau², QE, QM, yi, and vi

A source review of `src/meta/metagen.ts` and `src/models/metaAnalysis.ts` identified six important meta-analysis result fields whose existing labels were not yet represented as concepts.

- **I²:** `heterogeneityIntervals()` defines the Higgins–Thompson measure. `metagen()` returns it as a proportion in [0, 1], using max(0, (Q − (k − 1)) / Q). `rma()` returns I² as a percentage; fixed/equal-effects fits use the QE/df form, while random-effects fits use a tau²-based estimator. The glossary explicitly warns that the same label has different numeric scales across these result families.
- **tau²:** the estimated between-study variance of true effects. It is distinct from tau (the between-study standard deviation) and vi (the within-study sampling variance); the estimator is selected by `methodTau`.
- **QE:** the residual heterogeneity statistic in meta-regression, tested against a chi-squared reference with k − p degrees of freedom; QEp is its upper-tail p-value.
- **QM:** the omnibus Wald statistic for the moderator coefficients, excluding the intercept. Its reference is chi-squared for z tests and F for t/Knapp–Hartung tests; QMp is the p-value.
- **yi:** the vector of study-level effect estimates. Ratio measures such as odds ratios and risk ratios are stored on the log scale; yi is not necessarily a standardized effect size.
- **vi:** the sampling variance paired with each yi estimate, used in inverse-variance weighting. It is not the raw outcome variance and is distinct from tau².

Added all six concepts with their exact `FormatLocale.labels` keys and current locale values. No locale dictionaries or runtime code changed.


## Related but distinct meta-analysis heterogeneity measures H and H²

The same meta-analysis label inventory includes both `H` and `H2`, but they are attached to different result fields and conventions.

- `src/meta/metagen.ts` defines `MetaResult.H` as Higgins and Thompson's H = max(1, sqrt(Q / (k − 1))), at least 1 and NaN with one study.
- `src/models/metaAnalysis.ts` defines `RmaResult.H2` as H²: QE / df for equal-effects/fixed-effects fits, or (tau² + ṽ) / ṽ for random-effects fits, where df = k − p. The implementation reports 1 when df is zero and does not truncate H² below 1.

Added separate `H` and `H2` concepts with the exact locale symbols. Their definitions emphasize the result producer and prevent assuming that H² is always obtained by squaring the displayed H value from a different API.


## Linear-model R-squared: centered versus uncentered definition

The glossary previously identified `rSquared` only as the coefficient of determination. The implementation in `src/models/lm.ts` makes the exact convention explicit.

For `LmResult`, R² is model sum of squares divided by model sum of squares plus residual sum of squares. With an intercept, the model sum of squares is the weighted (or unweighted) sum of squared deviations of fitted values from their weighted (or ordinary) mean. Without an intercept, the implementation uses the uncentered sum of squared fitted values. The fit excludes zero-weight rows and applies observation weights when supplied. The glossary now records these distinctions and cautions against assuming that every model family uses the same R² definition.

No locale translations or runtime source changed.


## The `scale` label spans distribution and robust-residual scales

The previous glossary definition mentioned a generic measurement scale and a distribution scale parameter. A source scan of model result types shows the active uses are more specific:

- `src/models/survreg.ts`: `SurvregResult.scale` is the scale of each parametric survival/AFT error distribution; stratified fits can have one scale per stratum, and the option can fix it.
- `src/models/tobit.ts`: `TobitSummaryResult.scale` is the scale parameter inherited from the Tobit error-distribution fit.
- `src/models/rlm.ts`: `RlmResult.scale` is explicitly the estimated robust residual scale; its estimator may be MAD, Huber, or proposal 2.

The glossary now identifies these producer-specific meanings and removes the unsupported suggestion that this label denotes a nominal/ordinal measurement scale. The shared label does not imply that the underlying parameters or estimators are interchangeable.


### QM single-coefficient exception

A closer read of `src/models/metaAnalysis.ts` found an important qualification to the `QM` definition. When the fitted model has multiple coefficients, the implementation removes the intercept (when present) and tests the moderator coefficients jointly. When there is exactly one coefficient (`p === 1`), it instead tests that sole coefficient; in an intercept-only model this is the overall intercept/effect test. The reference is chi-squared for `test: "z"` and F for `test: "t"` or `"knha"`.

Updated the glossary definition/context/note so it no longer claims that QM always excludes the intercept. This is a producer-level exception that materially changes the tested null hypothesis.


## Exact binomial and Fisher tests: two-sided probability ordering

A focused check of `src/htest/binomTest.ts` and `src/htest/fisherTest.ts` made the two-sided exact-p-value conventions explicit.

- **Exact binomial test:** one-sided p-values are binomial tails under the specified null probability. The two-sided p-value sums the null probabilities of all outcomes no more likely than the observed outcome, with a small relative tolerance so equal-probability outcomes are not split by rounding. Its interval is the equal-tailed Clopper–Pearson interval from beta quantiles. This is not the central rule “twice the smaller tail.”
- **Fisher's exact test:** conditions on the observed row and column margins. For a 2 × 2 table the conditional cell distribution is noncentral hypergeometric, indexed by the odds ratio; the ordinary two-sided p-value sums probabilities of tables no more likely than the observed table. The optional mid-p version is separate: it replaces each one-sided tail with a half-observed-mass mid-p tail and uses the central two-sided rule, twice the smaller tail (capped at 1).

The glossary definitions/contexts/notes now state these distinct conventions. No locale values or runtime code changed.


## ROC bootstrap and Venkatraman permutation procedures

A source-grounded review of `src/htest/rocTest.ts` and `src/htest/rocVenkatraman.ts` found that the glossary's prior descriptions omitted important resampling units and test statistics.

- **Bootstrap AUC comparison:** paired curves resample the same subjects for both predictors; unpaired curves resample each curve independently. The default stratified bootstrap resamples cases and controls separately; the unstratified option resamples all observations together. The test statistic is the observed AUC (or partial-AUC) difference divided by the standard deviation of bootstrap differences, and the p-value uses a normal reference distribution.
- **Fixed-specificity test:** compares sensitivities at the same specified specificity. The statistic is the observed difference divided by its bootstrap standard deviation, with a normal-reference p-value.
- **Fixed-sensitivity test:** compares specificities at the same specified sensitivity, using the corresponding bootstrap-standardized difference.
- **Paired Venkatraman test:** compares the full ROC curves. Its statistic E sums absolute differences in combined false-negative/false-positive counts over all rank cutpoints. Permutations jitter ranks and randomly exchange predictor ranks within subjects; the p-value is the share of permuted E values at least as large as observed.
- **Unpaired Venkatraman test:** compares the full curves using the area between their misclassification-rate curves. Permutations jitter ranks and separately pool/shuffle controls and cases across the two independent samples while preserving group sizes; the p-value is again the exceedance share.

Both Venkatraman variants are two-sided only and do not support partial AUC. The glossary now distinguishes tests of the whole ROC curve from tests of AUC differences and records the paired/unpaired permutation schemes. No locale values or runtime source changed.


## Exact conditional Cochran–Mantel–Haenszel test

The glossary's exact conditional stratified-independence entry was previously described only as an exact test for stratified 2 × 2 tables. `src/htest/mantelhaenTest.ts` and `src/htest/core/mantelhaen.ts` define a more specific conditional distribution.

For 2 × 2 × K tables, the exact procedure conditions on all row and column margins in every stratum. The sum S of the (1, 1) cells has a distribution formed by convolving the stratum-specific noncentral hypergeometric distributions, with the common odds ratio as the noncentrality parameter. Under the null this parameter is 1. One-sided p-values are conditional tails; the two-sided p-value sums null probabilities of S values no more likely than the observed value (relative slack 1e-7). The estimate is the conditional MLE of the common odds ratio, and the interval limits are noncentralities at which a one-sided tail reaches alpha.

The exact option requires integer counts and applies only to 2 × 2 × K tables; it is ignored for other dimensions. The default asymptotic 2 × 2 × K statistic and the generalized I × J × K statistic are separate procedures. The glossary definitions and contexts now record these distinctions.


## G-test: likelihood-ratio statistic and correction methods

A source review of `src/htest/tableTests.ts` refined both G-test entries.

- **Independence:** the uncorrected likelihood-ratio statistic is G = 2 Σ Oᵢⱼ log(Oᵢⱼ/Eᵢⱼ), with expected counts from the row/column margins and chi-squared degrees of freedom (r − 1)(c − 1). Williams correction divides G by a q factor computed from row and column margins. Yates correction changes the observed counts by 0.5 toward expected counts before computing G and is restricted to 2 × 2 tables.
- **Goodness of fit:** the uncorrected statistic is G = 2 Σ Oᵢ log(Oᵢ/Eᵢ), with Eᵢ = n pᵢ and k − 1 degrees of freedom. Williams correction uses q = 1 + (k + 1)/(6n). Yates correction is available only for two categories and modifies the counts toward their expected values.

Both use the upper tail of a chi-squared reference distribution. The glossary now distinguishes the test nulls, degrees of freedom, and the different meanings of Williams versus Yates correction.


## Planned sample size versus observed analysis count

The glossary definitions for `sampleSize` and `nobs` were too close to one another. Source inspection separates a design quantity from a realized analysis count.

- `src/htest/sampleSize.ts` defines study-design outputs such as `EpiResult.nTotal`, `nTreat`, and `nControl`, including rounded and unrounded sizes. These are specified or calculated sample sizes, sometimes per group and sometimes total.
- `src/models/lm.ts` defines `LmFormulaResult.nObs` as the number of rows with nonzero weight; the model fit excludes zero-weight rows from its observation count. Other analyses may also omit missing or unusable observations.

The glossary now distinguishes a planned/calculated design size from the number of observations actually used in the analysis. It also warns that nobs is not necessarily the number of independent subjects in a repeated-measures design.


## Median-unbiased mid-p label belongs to the odds ratio, not a binomial proportion

A critical source mismatch was found in the glossary entry `medianUnbiasedMidPInterval`. Its previous definition described a median-unbiased estimate of a binomial proportion, but the source label is emitted by `src/htest/twoByTwo.ts` for the `oddsRatio()` method selector.

For a 2 × 2 table, the (1, 1) cell X follows Fisher's noncentral hypergeometric distribution conditional on the margins, with the odds ratio ψ as noncentrality. The median-unbiased estimate solves `Pψ(X ≤ a) = Pψ(X ≥ a)`, equivalently making the two mid-p tails equal to 1/2. The mid-p interval limits solve the opposite one-sided mid-p tail equations at α/2. The same result separately reports the two-sided mid-p p-value (twice the smaller one-sided mid-p tail), Fisher's probability-ordering p-value, and Pearson's chi-squared p-value.

Corrected the concept name, definition, context, and note. The previous binomial-proportion interpretation was wrong and has been removed. No locale translation or runtime source changed.


## Pearson chi-squared test: expected counts, Yates, simulation, and N−1

A source review of `src/htest/chisqTest.ts` refined the glossary's generic description of Pearson's chi-squared test.

- **Goodness of fit:** X² = Σ (Oᵢ − Eᵢ)²/Eᵢ, Eᵢ = n pᵢ, df = k − 1.
- **Independence:** Eᵢⱼ = rowᵢ × columnⱼ / N, df = (r − 1)(c − 1). A one-row or one-column matrix is treated as goodness of fit.
- **Yates:** only for 2 × 2 tables. The implementation subtracts a continuity correction from absolute observed-minus-expected deviations, capped at the smallest absolute deviation and 0.5.
- **Simulated p-value:** multinomial samples for goodness of fit and random tables with fixed margins (Patefield's algorithm) for independence. The simulated statistic is uncorrected; p = (1 + number of simulated statistics at least as large as observed)/(B + 1), and df is NaN.
- **N−1 option:** Campbell's statistic, Pearson's uncorrected statistic multiplied by (N − 1)/N, for contingency tables only; it cannot be combined with Yates correction.

The glossary now records the distinct null setups, expected-count formulas, degrees of freedom, and option-specific inference procedures. No locale values or runtime source changed.


## McNemar test: symmetry, marginal homogeneity, and continuity correction

A source review of `src/htest/mcnemarTest.ts` made the distinction between the 2 × 2 and larger square-table cases explicit.

For an r × r table, the null is full symmetry of the off-diagonal counts, nᵢⱼ = nⱼᵢ for every i < j. The statistic sums (nᵢⱼ − nⱼᵢ)²/(nᵢⱼ + nⱼᵢ) over unordered category pairs and uses r(r − 1)/2 degrees of freedom. For 2 × 2 tables this is the usual McNemar test of marginal homogeneity for paired binary outcomes; the continuity-corrected statistic replaces |b − c| by max(0, |b − c| − 1) before squaring and dividing by b + c. The correction is only used for 2 × 2 tables and defaults to true, except that a perfectly symmetric table remains at statistic zero. The p-value is asymptotic chi-squared; there is no exact binomial method in this implementation.

The glossary now states the full symmetry null for multi-category tables and the special 2 × 2 interpretation separately.


## McNemar versus Stuart–Maxwell: symmetry versus marginal homogeneity

A paired-categorical test review compared `mcnemarTest()` in `src/htest/mcnemarTest.ts` with `stuartMaxwellTest()` in `src/htest/tableTests.ts`.

- **McNemar:** for an r × r table, tests full symmetry of every off-diagonal pair (nᵢⱼ = nⱼᵢ), with df = r(r − 1)/2. In 2 × 2 this is equivalent to marginal homogeneity.
- **Stuart–Maxwell:** tests marginal homogeneity, equality of row and column marginal distributions, using d′ S⁻¹ d with d the vector of row-minus-column marginal differences and S their covariance matrix. Categories with no off-diagonal counts in either their row or column are removed; df = K − 1 for the K categories remaining. For 2 × 2 it reduces to the uncorrected McNemar statistic.

For more than two categories, marginal homogeneity is weaker than full symmetry. The glossary now explicitly distinguishes the null hypotheses and degrees of freedom and notes that Stuart–Maxwell is asymptotic in this implementation.


## Cochran's Q: binary Friedman test in a complete-block design

A source review of `src/htest/rankTests.ts` confirmed that `cochranQTest()` validates a binary 0/1 matrix and delegates to `friedmanTest()`. Rows are blocks/subjects and columns are treatments/conditions; the null is equal marginal success probabilities across conditions. Incomplete rows are dropped. The statistic is the tie-corrected Friedman rank statistic with k − 1 degrees of freedom and an asymptotic chi-squared p-value. There is no exact binomial option.

The glossary now makes the binary response, paired complete-block design, null hypothesis, missing-row behavior, and asymptotic reference explicit.


## Quade test: block-range weighting distinguishes it from Friedman

A source review of `src/htest/rankTests.ts` refined the Quade entry. The implementation ranks observations within each complete block, ranks the blocks by their within-block ranges, and weights each block's centered treatment ranks by that range rank. With b complete blocks and k treatments, the reported statistic is F = (b − 1)B/(A − B), with numerator df k − 1 and denominator df (b − 1)(k − 1). Incomplete blocks are dropped before b is counted.

This distinguishes Quade from Friedman, which uses within-block ranks and reports a tie-corrected chi-squared statistic with k − 1 degrees of freedom. The glossary now makes the block-range weighting and F reference explicit.


## Page test: ordered treatment trend and rank-sum statistic

A source review of `src/htest/rankTests.ts` refined Page's ordered aligned rank-sum test.

Within each block, the observations are ranked across treatments; the treatment rank sums Rⱼ are weighted by the prespecified treatment order j, giving L = Σ j Rⱼ. With n blocks and k treatments, the implementation uses E₀(L) = n k(k + 1)²/4, Var₀(L) = n k²(k − 1)(k + 1)²/144, and z = (L − E₀(L) − 0.5)/√Var₀(L). The p-value uses a normal reference for increasing, decreasing, or two-sided alternatives. Treatment order is supplied by levels or sorted labels; missing responses are ranked after observed values within their block, and infinite values are rejected.

The glossary now distinguishes an ordered trend test from an omnibus treatment-difference test and records the implemented statistic and alternative directions.


## Williams and Shirley–Williams dose-trend tests

A source review of `src/htest/williams.ts` refined the two dose-response procedures.

- **Williams:** a parametric step-down multiple-comparison trend test for increasing/decreasing dose levels versus a zero-dose control, assuming normal data and a common variance. It obtains order-restricted means by the pool-adjacent-violators algorithm and computes each dose contrast against the control using the pooled SD. The first dose uses a one-sided Student t critical value; later doses use Williams's tabulated one-sided 5% critical values, interpolated in df and adjusted for the control/dose sample-size ratio. It returns critical values and reject decisions, not p-values; critical values require df ≥ 5 and support up to 10 doses.
- **Shirley–Williams:** a nonparametric version that re-ranks the control and the first i doses separately for each dose comparison, then compares the control mean rank with an extreme weighted mean rank among those doses. The look-up method uses infinite-df Williams critical values and returns no p-values. The bootstrap method permutes all observations and returns p-values; it is two-sided only, and the default two-sided alternative selects it. The first-dose p-value uses a two-sided normal reference, while later p-values are permutation exceedance proportions.

The glossary now distinguishes the parametric normal/common-variance procedure from the nonparametric re-ranking procedure and records the important method/alternative constraints.


## Jonckheere–Terpstra: ordered pairwise ranks and exact/normal inference

A source review of `src/htest/trendTests.ts` made the JT statistic and p-value selection explicit.

The statistic sums Mann–Whitney comparisons over all ordered pairs of groups: each earlier-group observation contributes 1 when smaller than a later-group observation, 0.5 for a tie, and 0 when larger. The null mean is Σ nᵢmᵢ/2, where mᵢ is the number of observations in later groups. Without ties, the variance is Σ nᵢmᵢ(nᵢ + mᵢ + 1)/12; with ties, the implementation uses the variance of the permutation distribution conditional on group sizes and pooled tie-group sizes.

The default DescTools variant uses an exact convolution of Mann–Whitney distributions when there are no ties and total N ≤ 100. With ties it uses the normal approximation and emits a warning. Exact computation also has explicit distribution-length and operation-count limits; an explicitly requested exact computation exceeding them throws. Alternatives are increasing, decreasing, and two-sided.

The glossary now records these inference choices and does not imply that a permutation p-value option is available.


## Mauchly's test: covariance sphericity on a specified contrast space

A source review of `src/models/mauchly.ts` and the repeated-measures path in `src/models/aovEz.ts` refined the glossary entry `mauchlySphericityTest`.

For a tested contrast space of dimension `p`, let `U` be the covariance/cross-product matrix of an orthonormal basis of the within-subject contrasts after projecting out the space specified by `X). Sphericity requires `U` to be proportional to the identity: all orthogonal contrasts in that space have equal variance and zero covariance. In the usual repeated-measures formulation, this is equivalent to equality of the variances of all pairwise differences among the repeated measurements. Mauchly's statistic is

`W = det(U) / (trace(U) / p)^p`,

which is the determinant divided by the p-th power of the mean eigenvalue. It is scale-invariant and lies between 0 and 1 for a positive-definite `U`; values near 1 indicate a covariance matrix close to spherical.

The implementation supports a general tested space: `M` spans the space tested, and `X` spans the subspace projected out. `group`, when supplied, removes between-group means before the within-subject cross-products are formed. The p-value uses an asymptotic chi-squared approximation with a finite-sample correction expansion; it is not an exact test. The implementation rejects a zero-dimensional or one-dimensional tested space and requires at least as many residual degrees of freedom as tested dimensions.

In `aovEz()`, Greenhouse–Geisser and Huynh–Feldt epsilons provide degrees-of-freedom corrections to the univariate repeated-measures F tests. They are not alternative definitions of Mauchly's W and can be computed when the error SSP matrix is singular even when Mauchly's test cannot be computed. The default/reporting path distinguishes these corrections from the sphericity test itself.

Updated the glossary definition and context to state the covariance null, W, the tested contrast-space interpretation, and the role of between-subject groups. No locale values, runtime source, API translations, generated files, or tests changed. The entry remains transcription-only pending independent locale review.


## Greenhouse–Geisser and Huynh–Feldt corrections: epsilon and degrees of freedom

A follow-up review of the within-subject correction loop in `src/models/aovEz.ts` specifies the corrections that accompany Mauchly's test. For a within-subject term with p contrast columns, let A be the error cross-product matrix expressed in the term's contrast coordinates, and let d be the between-subject residual degrees of freedom. The implementation computes the Greenhouse–Geisser epsilon as

`epsilon_GG = trace(A)^2 / (p * trace(A^2))`.

When defined, it lies between 1/p and 1 for a positive-semidefinite nonzero A. The univariate F statistic is retained, while both numerator and denominator degrees of freedom are multiplied by epsilon_GG.

The Huynh–Feldt estimate is

`epsilon_HF = ((d + 1) * p * epsilon_GG - 2) / (p * (d - p * epsilon_GG))`.

The p-value calculation caps epsilon_HF at 1. If the denominator condition `d - p * epsilon_GG > 0` fails, the HF epsilon is undefined; selecting the HF correction then falls back to the GG-adjusted degrees of freedom and emits a warning. These epsilons are degrees-of-freedom corrections to the univariate F test, not alternative test statistics or tests of the sphericity null.

The source also distinguishes computability conditions. GG can be defined for a nonzero error matrix even when it is singular; HF additionally requires its denominator condition. Mauchly's W requires a nonsingular error SSP matrix. Thus a singular error matrix can leave epsilon corrections available while making Mauchly's test unavailable. If the error SSP matrix is zero or only at the rounding level of the data, the implementation reports no sphericity corrections and leaves p-values uncorrected. The source warns when an HF epsilon is undefined and when an HF estimate exceeds 1 (the p-value calculation uses 1).

This supplements the Mauchly entry's distinction between testing sphericity and correcting the univariate F approximation. No new locale term was added: the existing glossary has no selected source concept for the `GG eps` and `HF eps` table headings, and no new concept is justified without a separate source-key/inventory review. No locale values or runtime source changed.


## Satterthwaite degrees of freedom in linear mixed-model inference

A source review of `src/models/lmerTest.ts` and `src/models/lmerAnova.ts` refined the generic `df` entry's context and note. In `lmerSummary()`, each fixed-effect coefficient is tested with a contrast-specific Satterthwaite t reference; in `lmerAnova()`, each fixed-effect term is tested jointly with an F reference and Satterthwaite denominator degrees of freedom. These are not generally the model's residual degrees of freedom and need not be integers.

For a coefficient contrast with estimated variance v, gradient g of that variance with respect to the variance parameters (random-effect covariance parameters and residual scale), and asymptotic covariance matrix A of those variance-parameter estimates, the implementation uses

`df = 2 v^2 / (g' A g)`.

Here A is twice the generalized inverse of the Hessian of the deviance in the variance parameters, evaluated at the fitted optimum. Consequently the approximate degrees of freedom depend on the particular coefficient contrast and the uncertainty/curvature of the estimated variance parameters; two coefficients in the same model can have different denominator df. This is distinct from simply substituting the residual df.

For joint tests, the implementation diagonalizes the covariance of the tested contrasts, tests the resulting independent rotated contrasts, and combines their Satterthwaite degrees of freedom. When those component df differ, the combination uses a further approximation; equal component df reduce to their common value. The result's numerator df is the rank of the hypothesis. A rank-zero hypothesis has no test. The optional `ddf: "lme4"` summary path returns lme4's coefficient table without denominator df or p-values; it is not a second Satterthwaite formula.

The glossary's generic df definition remains generic, but its context/note now warn against interpreting mixed-model denominator df as integer residual df and give the implementation-specific coefficient formula. No locale values or runtime source changed.


## Model ANOVA is not always a sums-of-squares decomposition

A source review of `src/models/lmerAnova.ts` and `src/models/glmerAnova.ts` found that the glossary's former generic definition of `analysisOfVariance` overemphasized partitioning variation into sums of squares. In the model API, the `anova()` result family covers more than classical ANOVA tables: a single fitted model may test terms, while an array of fitted models may compare nested models by likelihood ratios. The table's name alone does not establish that it partitions total observed variation.

For multiple mixed-model fits, `compareModels()` first checks that the fits use the same number of observations; mixed-model fits must also share the same data object and snapshot and the same rows. All compared fits must have the same response and prior weights. REML fits are refitted by maximum likelihood by default; with `refit: false`, mixed REML/ML comparisons are warned about. Models are sorted by parameter count. A likelihood-ratio test is reported only when the preceding smaller model is nested in the next larger one: the family, link, and offset agree; fixed-effect columns are nested by column space; and each smaller random-effect term is contained in a larger term with the same grouping factor. Non-nested pairs still receive log-likelihood, AIC, and BIC values but no likelihood-ratio statistic or p-value.

For a nested pair, the reported statistic is `2 * max(0, logLik_large - logLik_small)`, the degrees of freedom are the difference in parameter counts, and the p-value is the upper tail of the chi-squared distribution. A zero df difference yields no p-value. This is distinct from the one-fit `lmerAnova()` path, which tests each fixed-effect term jointly using Satterthwaite denominator df and an F reference; `glmerAnova()`'s one-fit path reports sequential Wald sums of squares without p-values because the statistics need not follow an F distribution.

Updated the `analysisOfVariance` English definition/context to describe the model API as a family of procedures and explicitly avoid implying that every ANOVA-labelled table is a classical variance partition. No locale values or runtime source changed.

## Regression residuals and influence diagnostics

**Glossary entry:** `residuals`  
**Sources:** `src/models/lm.ts`, `src/models/glm.ts`, `src/models/lmInfluence.ts`, `src/models/influenceMeasures.ts`, and `src/models/coxphResiduals.ts`

### Residuals are model- and type-specific

The generic phrase “observed minus fitted” is correct for the response residual of an ordinary linear model, but is not a safe definition for every model result or even every residual type returned for a GLM.

- For `lm`, the response residual is (e_i = y_i - \hat y_i). In weighted fitting, the fit's raw residual remains on the response scale; influence diagnostics separately use the weighted residual (r_i = \sqrt{w_i}e_i).
- For `glmResiduals()`, the default is the **deviance residual**. Each value is the sign of (y_i-\mu_i) times the square root of that observation's deviance contribution; the squared values sum to the model deviance. The other supported types are response ((y_i-\mu_i)), working (the IRLS working residual), and Pearson (the response discrepancy scaled by its model variance and prior weight). These are not interchangeable.
- Cox-model residuals in `coxphResiduals()` are not simply response-minus-fitted quantities: score residuals are observation-level contributions to the fitted score vector, while DFBETA and DFBETAS are coefficient-influence quantities derived from score residuals and the model-based covariance.

The glossary definition and context were revised to state that residuals are model-defined discrepancies and that the producer and residual type determine their meaning. No locale strings were changed.

### Leverage and linear-model influence measures

For an `lm` fit, leverage (h_i) is the diagonal of the hat matrix, computed from the fitted weighted design's QR decomposition. It measures the observation's geometric extremeness in the predictor/design space; it is not a measure of response outlyingness by itself. A row with leverage 1 completely determines a coefficient direction in the fitted design and makes several deletion diagnostics undefined.

The implementation's diagnostics use weighted residuals (r_i=\sqrt{w_i}e_i), model-matrix rank (p), residual degrees of freedom (d), and residual standard error (s):

- Internally standardized residual: (r_i/[s\sqrt{1-h_i}]).
- Externally studentized residual: the same numerator divided by \(s_{(i)}\sqrt{1-h_i}\), where (s_{(i)}) is the residual standard error after deleting observation (i).
- Cook's distance: the squared internally standardized residual multiplied by (h_i/[(1-h_i)p]). It summarizes the joint change in the fitted coefficient vector under deletion; it is not a p-value or a direct probability that a point is an outlier.
- DFBETA is the coefficient change on deleting one observation; DFBETAS scales that change by its standard error from the deleted fit. DFFITS scales the change in the fitted value at the deleted observation. COVRATIO is the ratio of determinants of coefficient covariance matrices without and with the observation.

The `influence.measures()`-style `isInfluential` flags are implementation-specific screening rules (including fixed cutoffs and sample/rank-dependent thresholds), not formal hypothesis tests or universal definitions of influence. Their thresholds are recorded in the source interface and should not be generalized into the glossary's definition of “influential.”

### GLM diagnostics require a separate interpretation

GLM leverages are the diagonal of the hat matrix from the **last iteratively reweighted least-squares step**, not the ordinary unweighted linear-model hat matrix. The GLM influence implementation likewise derives deletion diagnostics from that last weighted least-squares step. Its DFBETA is explicitly a one-step approximate coefficient change, not necessarily the result of fully refitting the GLM after deleting the row.

The GLM influence implementation distinguishes its weighted working residuals from the Pearson residual used by the GLM externally studentized-residual calculation. For binomial and Poisson families with fixed dispersion 1, the leave-one-out scale used by DFBETAS, DFFITS, and the GLM studentized residual is fixed at 1. This is a specific family/dispersion convention, not a general property of all GLMs.

No separate glossary concepts were added for leverage, Cook's distance, DFBETA, DFFITS, or COVRATIO: the currently selected label inventory does not establish those as independent shared result labels. Their semantics are recorded here to guide interpretation of the model APIs without expanding the glossary beyond its source-key basis.

## Generalized linear-model analysis of deviance

**Glossary entries:** `analysisOfVariance`, `fStatistic`, and `deviance`  
**Implementation:** `src/models/glmAnova.ts`

The GLM interface exposes two distinct table modes:

1. **One fitted model:** the table is sequential. Formula terms are added in formula order, with all design-matrix columns belonging to a factor or interaction tested together. For a matrix fit, predictor columns are added in column order. The first row is the null/intercept-only model (or the empty model without an intercept).
2. **Several fitted models:** the table compares the supplied fits. The implementation requires the same number of rows, response, prior weights, and family/link/variance specification. A likelihood/deviance test is produced only for nested model pairs; non-nested pairs remain untested rather than being assigned a misleading likelihood-ratio p-value. Models with an estimated negative-binomial theta use the separate `glmNbAnova` comparison path.

The available tests are not synonyms:
- `Chisq` / `LRT`: the deviance difference is scaled by dispersion and compared with a chi-squared reference distribution.
- `F`: the deviance difference per difference in degrees of freedom is divided by the selected dispersion estimate and compared with an F reference distribution using the reference model's residual degrees of freedom (infinite denominator df for fixed-dispersion families).
- `Rao`: a score statistic formed from the smaller model's working residuals and working weights, projected onto the larger model's added design directions.
- `Cp`: a model-comparison criterion column, not a hypothesis test or p-value.

The default is `Chisq` for fixed-dispersion families (such as binomial and Poisson) or when a dispersion is supplied, and `F` otherwise. Thus an F statistic in GLM analysis is not necessarily the classical ratio of two sums-of-squares mean squares. The `fStatistic` glossary definition was generalized to distinguish the F reference distribution from the statistic's model-specific construction.

The single-fit and multi-fit paths also differ in what is tested: a sequential term test is conditional on terms preceding it in the formula order, whereas a multi-fit comparison concerns the specified nested models. Neither should be described merely as “the proportion of variance explained by a term.”

## Test statistic and sample-moment estimator definitions

Reviewed `src/htest/types.ts` and `src/descriptive/moments.ts`.

- The generic `statistic` result field is specifically the observed numerical value of the test statistic. The result separately stores `statisticName`, null-distribution parameters, estimate(s), and p-value. The glossary now makes those distinctions explicit rather than defining the term tautologically as “a statistic reported by a test or model.”
- The `estimate` field in hypothesis-test results reports the parameter quantity being tested; it can be one estimate or two ordered estimates. The definition now distinguishes the reported estimate from the estimator (the rule producing it), test statistic, and null value.
- `skewness()` and `kurtosis()` use the e1071 sample-moment estimators with a `type` option. Both default to type 3, not the raw unadjusted moment coefficient. Skewness type 1 is `g1 = m3/m2^(3/2)`, type 2 is `g1*sqrt(n(n−1))/(n−2)`, and type 3 is `g1*((n−1)/n)^(3/2)`. Excess kurtosis type 1 is `g2 = m4/m2^2−3`, type 2 is `((n+1)g2+6)(n−1)/((n−2)(n−3))`, and type 3 is `(g2+3)*((n−1)/n)^2−3`.

Updated the four corresponding English definitions/contexts. The `kurtosis` entry continues to identify the displayed quantity as **excess** kurtosis. No locale values or runtime files changed.

## Descriptive mode and regression intercept/slope labels

Inspected `src/descriptive/moments.ts`, `src/models/lm.ts`, and `src/models/glm.ts`.

- `modes()` returns every observed value tied for the maximum sample frequency, sorted in increasing order. If every observed value occurs once, it returns `[NaN]` with a `NaN` frequency rather than inventing a unique mode. The `mode` definition/context now accommodates ties and the undefined-all-unique case.
- The `intercept` label refers to the constant design-matrix coefficient, not an invariant baseline independent of coding. Its response-scale meaning depends on predictor values/reference levels and, for GLMs, the link and offset. The definition/context now state those dependencies.
- A `slope` in an ordinary identity-link linear model is a response-scale change per predictor unit, holding other predictors fixed; in a GLM it is ordinarily a coefficient on the linear-predictor scale. The glossary no longer implies every slope is a direct response-scale change.

No locale strings or runtime files changed.
