# Audit of the 32 initially unselected FormatLocale.terms keys (26 remain)

## Scope and decision rule

This document records the original set of 32 English keys that were unselected at the first complete term inventory. Six have since been promoted as context-specific concepts; 26 remain unselected. The goal is not to force every dictionary key into a statistical glossary. A key belongs in the concept glossary only when its user-visible role has a stable, reusable statistical meaning and its actual rendering context is known.

The audit uses source call sites and the formatter's rendering rules. A word appearing in a type, comment, API option, or property name does not by itself prove that it is rendered as a term. Where the rendering path is not yet established, the key remains unresolved rather than being promoted or excluded conclusively.

## Findings by key

| Key | Source evidence / observed role | Current decision |
|---|---|---|
| `binary` | `src/htest/sampleSize.ts` defines an internal `EpiMeasure` discriminator (`binary` / `continuous`); `src/meta/netmeta.ts` describes binary outcomes for pairwise meta-analysis. | Data-type descriptor. Keep outside the core statistical concept set unless an actual result layout uses it as a user-facing method/measure label. |
| `classic` | `src/meta/metagen.ts` defines `methodRandomCi` as `classic` (normal reference) or `HK` (Hartung–Knapp, t on k−1); the default is classic. | Method-choice value, not a general concept. If a result displays it, document the CI method context rather than a context-free “classic” term. |
| `complete` | `src/multivariate/hclust.ts` defines `complete` as a linkage method, with cluster distance updated as the maximum of the two distances; the returned `HclustFit.method` is a scalar string and generic formatting resolves scalar strings through terms. `src/multivariate/classIntervals.ts` also uses complete linkage as the default for its hclust style. Separately, `src/models/aovTables.ts` has an `AliasResult.complete` object property. | **Resolved and added** as `completeLinkage` for the hierarchical-clustering method. The alias property is a separate label-path issue: generic property names use labels, so `terms.complete` cannot translate `AliasResult.complete`. |
| `default` | Used widely in option documentation and defaults; it is not a single statistical procedure or quantity. | Generic option-state descriptor; exclude from the statistical concept glossary. |
| `flexible` | `src/models/clm.ts` and `src/models/clmm.ts` use `flexible` as one threshold-structure option in cumulative-link models. | Model-configuration value; the statistical concept is the threshold structure, not the adjective alone. |
| `interpolate` | `src/timeseries/forecastUtils.ts` uses the word in `naInterp` / `tsclean` documentation, parameter descriptions, and error messages. The focused recheck found no built-in scalar result value `"interpolate"` passed to term rendering; `naInterp` returns a numeric series and `tsclean.replaceMissing` is Boolean. | Operation word in API documentation, not a built-in result term. Keep unselected. |
| `package` | `src/htest/blandAltman.ts` defines `BlandAltmanCiMethod = "package" | "exact"`, returns `ciMethod`, and documents the package option as the BlandAltmanLeh approximation using t quantiles and `3s²/n`. Generic formatting renders this scalar through term lookup. | **Resolved and added** as `blandAltmanPackageInterval`. The exact source key is a legacy selector for a specific approximation, not a generic software package concept; current locale translations are literal and may be misleading. |
| `right` | `src/htest/binomCI.ts` defines `CISides` and returns `sides` in `ProportionCIResult`; `sides: "right"` means the upper one-sided limit and the interval is `[0, upper]`. `src/format/generic.ts` resolves scalar strings through term lookup. | **Resolved and added** as `binomCIUpperSided`; the definition makes clear this is the upper one-sided confidence limit, not a direction of effect. The trim-and-fill family uses a label node and is a separate path. |
| `variable` | Used throughout formula/model code for data variables; e.g. `src/models/emmGrid.ts` and `src/models/formula.ts` describe grid/model variables. | Generic data/model descriptor. Do not equate with a specific statistical variable concept without a result-specific definition. |
| `varying` | `src/models/aovTables.ts` describes the first factor “varying fastest” in cell ordering; `src/models/emmGrid.ts` uses the same ordering concept for grid variables. | Array/grid ordering descriptor, not a statistical concept. |
| `parameter` | `src/format/families.ts` uses it as a fallback name when a test result has a parameter but no more specific `parameterName`; the explanation in `src/format/ja.ts` describes null-distribution parameters such as degrees of freedom. | Generic fallback label. More specific concepts such as degrees of freedom and nuisance parameter are already separately represented. |
| `n is number in *each* group` | `src/htest/power.ts` emits this as a note for two-sample t-test power calculations; `src/htest/pwr.ts` uses it for two-sample power calculations. | Explanatory note, not a statistical concept. The asterisks are emphasis markup in the source string and must be preserved for exact matching. |
| `n is number in each group` | `src/htest/pwr.ts` emits it as the note for balanced one-way ANOVA power calculation. | Explanatory note. Distinct exact key because the source omits emphasis markup. |
| `N is the number of observations` | `src/htest/pwr.ts` emits this as a note for chi-squared power calculation. | Explanatory note, not a concept. |
| `different sample sizes` | `src/htest/pwr.ts` emits this as a note for a two-proportion power calculation with different group sizes. | Design annotation, not a concept. |
| `same sample sizes` | `src/htest/pwr.ts` emits this as a note for a two-proportion power calculation with equal group sizes. | Design annotation, not a concept. |
| `successful convergence` | `src/models/clm.ts` and `src/models/clmm.ts` use it as a fit-status message. | Model-fit status/message. Track in a message inventory, not the statistical concept glossary. |
| `Hessian is numerically singular: parameters are not uniquely determined` | `src/models/clm.ts` emits it as a convergence/identifiability status and warning when the Hessian is singular. | Diagnostic status message. Preserve exact message and placeholder/text context in the warning/message system. |
| `the Hessian is numerically singular` | `src/models/clmm.ts` emits it as a model-fit status when the Hessian fails the singularity criterion. | Diagnostic status message. Related to, but not text-identical with, the clm message above. |
| `Not all thresholds are increasing: fit is invalid` | `src/models/clm.ts` emits it when fitted cumulative-link thresholds are not increasing. | Model-validity diagnostic message, not a reusable statistical term. |
| `rejected` | `src/htest/equivalence.ts` uses it in `TostResult.result` and the binomial-difference equivalence result. TOST rejects when the equivalence interval lies inside the margin; the binomial version rejects when both one-sided p-values are below alpha. | **Resolved and added** as `equivalenceDecisionRejected`. It means rejection of the null of non-equivalence, so equivalence is demonstrated. It must not be read as an ordinary rejection of a no-difference null. |
| `not rejected` | `src/htest/equivalence.ts` uses it as the alternative value of `TostResult.result` and the binomial-difference equivalence result when the equivalence criterion is not met. | **Resolved and added** as `equivalenceDecisionNotRejected`. It means equivalence was not demonstrated; it does not establish that the treatments differ or prove no effect. |
| `exact` | `src/htest/ksTest.ts` documents an exact-p-value option and returns an `exact` flag; exact/asymptotic procedure names are also built into full method strings. | Method/calculation attribute. The exact-vs-asymptotic distinction is already captured in procedure-specific source variants; do not make a context-free concept from the adjective. |
| `analytical` | `src/htest/mcreg.ts` defines `McregCiMethod`, sets `methodCi` to `"analytical"` by default except weighted Deming, returns the method field, and computes analytical standard errors with t critical values when selected. | **Resolved and added** as `mcregAnalyticalInterval`; definition is limited to the method-comparison regression interval option and notes that weighted Deming does not support it. |
| `categorical` | Source scans found it in descriptions of categorical response data, but no exact result scalar producer or term-resolution path. | Likely a data-type descriptor rather than a reusable term concept. Keep unselected pending a result-path trace; do not equate it automatically with a factor. |
| `numeric` | Appears as an internal `FrameVariable.kind` value, validation wording, and model-data type in `modelFrame.ts`, `modelMatrix.ts`, `glm.ts`, and related model files. No exact result scalar producer or term-resolution path was found. | Internal data-type descriptor, not a statistical concept. Keep unselected unless a user-facing result field is shown to use it as a term. |
| `two.sided` | Used as an alternative value in `src/htest/power.ts`, `src/htest/pwr.ts`, and other test APIs. Htest formatting normally uses alternative-specific message templates. | Hypothesis-direction value, not a standalone test concept. |
| `one.sided` | Used as an alternative value in power/test APIs, including `src/htest/power.ts` and `src/htest/sampleSize.ts`. | Hypothesis-direction value, not a standalone test concept. |
| `greater` | Used as an alternative value in `src/htest/pwr.ts` and test APIs; its meaning depends on the ordering of the tested quantity. | Directional alternative value. Requires the test's parameter/order context; do not define in isolation. |
| `less` | Used as an alternative value in `src/htest/pwr.ts` and test APIs; its meaning depends on the ordering of the tested quantity. | Directional alternative value. Requires the test's parameter/order context; do not define in isolation. |
| `increasing` | `src/htest/trendTests.ts` defines it as a Jonckheere-Terpstra alternative; `src/format/families.ts` explicitly notes that Jonckheere's `increasing` alternative is rendered as a term because there is no sentence template. | Context-specific directional hypothesis value. It is not merely the generic adjective “increasing”; document with the ordered-group trend test if selected. |
| `decreasing` | `src/htest/trendTests.ts` defines it as the opposite Jonckheere-Terpstra alternative. | Context-specific directional hypothesis value; same caution as `increasing`. |

## High-priority follow-up

### 1. Track the `complete` label-path finding separately

The `complete` term is now correctly represented for complete-linkage clustering. Separately, `AliasResult.complete` is an object property, and `generic()` renders property names with label lookup while terms are applied to scalar string values. `complete` is absent from the labels map in all locales, so the term entry does not translate this property name. Keep the `completeLinkage` concept and track the alias property as a possible narrow missing-label issue for a separate runtime proposal.

### 2. Verify the remaining data/method descriptors

The producers for `analytical`, `right`, and `package` have been found and documented as context-specific concepts: mcreg analytical intervals, upper-sided binomial confidence intervals, and the BlandAltmanLeh interval method. The focused recheck of `categorical`, `numeric`, and `interpolate` found no built-in scalar result producer or term-render path. Keep them unselected unless new concrete producer evidence appears.

### 3. Preserve the note/message boundary

The five sample-size/design strings and four convergence/fit strings have direct producer evidence. They are explanatory notes or complete status messages, not statistical terms. Keep them in their feature-specific message paths. Their inclusion in the terms dictionary is a legacy storage choice, not a reason to merge them into the concept glossary.

## Review status

- Producer or source-role references were identified for most key groups, but this does not mean that the exact `FormatLocale.terms` rendering path has been verified for every key.
- A source scan covered 336 TypeScript modules across `src/htest/`, `src/models/`, `src/format/`, `src/timeseries/`, `src/meta/`, `src/causal/`, `src/descriptive/`, `src/data/`, `src/multivariate/`, `src/smoothing/`, `src/io/`, `src/entries/`, `src/internal/`, and `src/plot/` for exact producers of the remaining keys.
- The focused producer/render-path recheck for `categorical`, `numeric`, and `interpolate` is complete; no built-in scalar result producer was found. Keep these keys unselected unless new source evidence appears.
- `complete` is a valid term concept for the `hclust` complete-linkage method. Its separate use as the `AliasResult.complete` property name is a possible label-path issue; the term entry does not translate that property.
- Six formerly unselected keys (`rejected`, `not rejected`, `right`, `package`, `analytical`, `complete`) were added as context-specific concepts; 26 unselected keys remain.
- No locale dictionary, runtime source, generated file, or test has been changed.
- This audit is source-structure work, not an independent translation review.


## Focused recheck of the remaining generic/data-type keys (2026-12-19)

The three keys called out in the previous handoff were checked again against the current branch's source tree and formatter behavior:

- **`numeric`**: `src/models/modelFrame.ts` uses this as the internal discriminant `FrameVariable.kind` for numeric model-frame columns. `src/models/modelMatrix.ts` and `src/models/glm.ts` branch on that internal kind and use “numeric” in input/type validation. These are data representation and API-validation roles, not a scalar result value passed to `FormatLocale.terms`. Keep unselected.
- **`categorical`**: the prior source scan found this in descriptions of categorical response data, but no exact scalar result producer or term-resolution path. The model-frame implementation represents categorical predictors as factors/level indices rather than emitting a general `categorical` result value. Keep unselected; do not equate it with every factor or categorical outcome.
- **`interpolate`**: `src/timeseries/forecastUtils.ts` uses the word in the `naInterp` / `tsclean` API descriptions, parameter documentation, and error messages. `naInterp` returns a numeric time series, while `tsoutliers` returns indices and replacement values; neither returns the scalar string `"interpolate"` for term rendering. The `tsclean` option `replaceMissing` is Boolean. Keep unselected.

The generic formatter confirms the distinction: object property names are rendered through label lookup, scalar strings through term lookup, and arrays of numeric values are data rather than term strings. The focused checks therefore do not justify promoting any of these three keys.

This does not claim that every possible third-party/custom result can never contain these strings. It records that no built-in result producer was found in the audited source. Keep the terms unselected unless a concrete built-in producer and rendering path are later demonstrated.
