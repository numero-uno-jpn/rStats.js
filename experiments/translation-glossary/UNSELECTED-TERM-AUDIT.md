# Audit of the 32 initially unselected FormatLocale.terms keys

## Scope and decision rule

This document tracks the 32 exact English keys not yet represented by a concept-backed primary entry or source variant in `docs/translation-glossary.json`. The goal is not to force every dictionary key into a statistical glossary. A key belongs here only when its user-visible role has a stable, reusable statistical meaning and its actual rendering context is known.

The audit uses source call sites and the formatter's rendering rules. A word appearing in a type, comment, API option, or property name does not by itself prove that it is rendered as a term. Where the rendering path is not yet established, the key remains unresolved rather than being promoted or excluded conclusively.

## Findings by key

| Key | Source evidence / observed role | Current decision |
|---|---|---|
| `binary` | `src/htest/sampleSize.ts` defines an internal `EpiMeasure` discriminator (`binary` / `continuous`); `src/meta/netmeta.ts` describes binary outcomes for pairwise meta-analysis. | Data-type descriptor. Keep outside the core statistical concept set unless an actual result layout uses it as a user-facing method/measure label. |
| `classic` | `src/meta/metagen.ts` defines `methodRandomCi` as `classic` (normal reference) or `HK` (Hartung–Knapp, t on k−1); the default is classic. | Method-choice value, not a general concept. If a result displays it, document the CI method context rather than a context-free “classic” term. |
| `complete` | `src/models/aovTables.ts` defines `AliasResult.complete` as a matrix of exact linear dependencies among coefficients. However, this is an object property name, not a scalar string value. `src/format/generic.ts` renders property names as labels, while term lookup is used for scalar string values. `complete` is not present in the English `FormatLocale.labels` map; Japanese has it only in `terms`. | **Likely misplaced/unused term key; possible label-coverage defect.** Do not add it as a term concept. Record a separate candidate finding: `alias()` may show the property name `complete` untranslated because it needs a label, not a term. Runtime correction requires a separate scoped proposal. |
| `default` | Used widely in option documentation and defaults; it is not a single statistical procedure or quantity. | Generic option-state descriptor; exclude from the statistical concept glossary. |
| `flexible` | `src/models/clm.ts` and `src/models/clmm.ts` use `flexible` as one threshold-structure option in cumulative-link models. | Model-configuration value; the statistical concept is the threshold structure, not the adjective alone. |
| `interpolate` | `src/timeseries/forecastSimple.ts` documents interpolation of missing values in seasonally adjusted series, but the scan did not find an exact scalar result value `"interpolate"` passed to term rendering. | Operation word in documentation, not yet a demonstrated result term. Keep unselected pending a producer/render-path match. |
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

The `alias()` API explicitly distinguishes the Complete part (exact linear dependencies among coefficients) from the Partial part (correlations among estimates). The source field is an object property, and `generic()` renders property names with label lookup while terms are applied to scalar string values. `complete` is absent from the English labels map and is present only in locale term maps. Therefore `terms.complete` does not translate this property name; it is likely misplaced/unused as a term. Record a narrow possible missing-label issue for a separate runtime proposal. Do not promote it to a concept entry or change runtime code in this glossary branch.

### 2. Verify the remaining data/method descriptors

The producers for `analytical`, `right`, and `package` have now been found and documented as context-specific concepts: mcreg analytical intervals, upper-sided binomial confidence intervals, and the BlandAltmanLeh interval method. The remaining data/method descriptors to trace are `categorical`, `numeric`, and `interpolate`. If no result-term producer is found, document them as legacy/unreached rather than inventing a glossary definition.

### 3. Preserve the note/message boundary

The five sample-size/design strings and four convergence/fit strings have direct producer evidence. They are explanatory notes or complete status messages, not statistical terms. Keep them in their feature-specific message paths. Their inclusion in the terms dictionary is a legacy storage choice, not a reason to merge them into the concept glossary.

## Review status

- Producer or source-role references were identified for most key groups, but this does not mean that the exact `FormatLocale.terms` rendering path has been verified for every key.
- A source scan covered 176 TypeScript modules under `src/htest/`, `src/models/`, and `src/format/` for exact producers of the remaining keys.
- Exact producer/render-path tracing remains open for `complete`, `categorical`, `numeric`, and `interpolate`.
- `complete` is likely a label-path issue, not a term concept: `AliasResult.complete` is a property name and generic rendering uses labels for property names. The locale term key does not translate that field.
- Five formerly unselected keys (`rejected`, `not rejected`, `right`, `package`, `analytical`) were added as context-specific concepts; 27 unselected keys remain.
- No locale dictionary, runtime source, generated file, or test has been changed.
- This audit is source-structure work, not an independent translation review.
