# Audit of the 32 unselected FormatLocale.terms keys

## Scope and decision rule

This document tracks the 32 exact English keys not yet represented by a concept-backed primary entry or source variant in `docs/translation-glossary.json`. The goal is not to force every dictionary key into a statistical glossary. A key belongs here only when its user-visible role has a stable, reusable statistical meaning and its actual rendering context is known.

The audit uses source call sites and the formatter's rendering rules. A word appearing in a type, comment, API option, or property name does not by itself prove that it is rendered as a term. Where the rendering path is not yet established, the key remains unresolved rather than being promoted or excluded conclusively.

## Findings by key

| Key | Source evidence / observed role | Current decision |
|---|---|---|
| `binary` | `src/htest/sampleSize.ts` defines an internal `EpiMeasure` discriminator (`binary` / `continuous`); `src/meta/netmeta.ts` describes binary outcomes for pairwise meta-analysis. | Data-type descriptor. Keep outside the core statistical concept set unless an actual result layout uses it as a user-facing method/measure label. |
| `classic` | `src/meta/metagen.ts` defines `methodRandomCi` as `classic` (normal reference) or `HK` (Hartung–Knapp, t on k−1); the default is classic. | Method-choice value, not a general concept. If a result displays it, document the CI method context rather than a context-free “classic” term. |
| `complete` | `src/models/aovTables.ts` defines the `complete` component of `alias()` as exact linear dependencies among coefficients, contrasted with `partial` correlations of estimates. | **Candidate requiring formatter-path review.** This is more specific than a generic adjective and may merit a concept entry for complete aliasing if the actual output displays the term as a heading. Do not leave it in the generic bucket without checking rendering. |
| `default` | Used widely in option documentation and defaults; it is not a single statistical procedure or quantity. | Generic option-state descriptor; exclude from the statistical concept glossary. |
| `flexible` | `src/models/clm.ts` and `src/models/clmm.ts` use `flexible` as one threshold-structure option in cumulative-link models. | Model-configuration value; the statistical concept is the threshold structure, not the adjective alone. |
| `interpolate` | `src/timeseries/forecastSimple.ts` documents interpolation of missing values in seasonally adjusted series. | Operation/method descriptor. Consider a time-series/missing-data terminology inventory only if it appears as a displayed result term; not yet a standalone concept entry. |
| `package` | Occurrences inspected so far are source/provenance comments referring to external R packages. | Provenance word, not a statistical concept. No user-facing result call site identified in this pass. |
| `right` | `src/format/families.ts` uses `left`/`right` for trim-and-fill side; that layout emits the side as a label, not as a term. `right` also exists as a result label. | Positional descriptor. The trim-and-fill call site is not evidence for the `terms.right` entry; another term-valued call site remains to be identified. |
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
| `rejected` | Present as a term-map key; the corresponding producer/call site has not yet been identified in the source files inspected. | Unresolved. Do not infer that it is a generic synonym for the `reject` label in `FormatLocale.labels`; locate the actual result value and determine whether it is a decision state or a message. |
| `not rejected` | Present as a term-map key; the corresponding producer/call site has not yet been identified in the source files inspected. | Unresolved. Likely a decision-state value, but this requires direct source evidence and a check of how it differs from “fail to reject”. |
| `exact` | `src/htest/ksTest.ts` documents an exact-p-value option and returns an `exact` flag; exact/asymptotic procedure names are also built into full method strings. | Method/calculation attribute. The exact-vs-asymptotic distinction is already captured in procedure-specific source variants; do not make a context-free concept from the adjective. |
| `analytical` | Present as a term-map key; no direct user-facing producer was established in this pass. | Unresolved method descriptor. Find the result field or method string before excluding or defining. |
| `categorical` | Present as a term-map key; current source scan found related factor/categorical-data concepts but no exact term-valued result producer. | Unresolved data-type descriptor. Do not assume it is interchangeable with “factor” without a call-site check. |
| `numeric` | Appears in source types and model-frame descriptions as a data-column kind; no exact term-valued output producer was established in this pass. | Data-type descriptor; likely generic, but verify whether any output renders it as a user-facing classification. |
| `two.sided` | Used as an alternative value in `src/htest/power.ts`, `src/htest/pwr.ts`, and other test APIs. Htest formatting normally uses alternative-specific message templates. | Hypothesis-direction value, not a standalone test concept. |
| `one.sided` | Used as an alternative value in power/test APIs, including `src/htest/power.ts` and `src/htest/sampleSize.ts`. | Hypothesis-direction value, not a standalone test concept. |
| `greater` | Used as an alternative value in `src/htest/pwr.ts` and test APIs; its meaning depends on the ordering of the tested quantity. | Directional alternative value. Requires the test's parameter/order context; do not define in isolation. |
| `less` | Used as an alternative value in `src/htest/pwr.ts` and test APIs; its meaning depends on the ordering of the tested quantity. | Directional alternative value. Requires the test's parameter/order context; do not define in isolation. |
| `increasing` | `src/htest/trendTests.ts` defines it as a Jonckheere-Terpstra alternative; `src/format/families.ts` explicitly notes that Jonckheere's `increasing` alternative is rendered as a term because there is no sentence template. | Context-specific directional hypothesis value. It is not merely the generic adjective “increasing”; document with the ordered-group trend test if selected. |
| `decreasing` | `src/htest/trendTests.ts` defines it as the opposite Jonckheere-Terpstra alternative. | Context-specific directional hypothesis value; same caution as `increasing`. |

## High-priority follow-up

### 1. Resolve `complete` before finalizing exclusions

The `alias()` API explicitly distinguishes the Complete part (exact linear dependencies among coefficients) from the Partial part (correlations among estimates). This is a meaningful statistical/model-diagnostic concept. The next step is to trace how `AliasResult.complete` is rendered by `format()` and whether the English key is presented as a term or a property label. If it is a visible heading, promote it to a dedicated concept entry with a definition tied to aliasing; do not leave it as a context-free adjective.

### 2. Locate decision-state producers

Find the exact producer and renderer for `rejected` and `not rejected`. Check whether these are decisions from a clinical-trial design, hypothesis test, model selection, or another procedure. Preserve the distinction between rejecting a null hypothesis and “not rejected”; do not translate the latter as proof of no effect.

### 3. Verify the remaining method/data descriptors

Locate actual result producers for `analytical`, `categorical`, `numeric`, `interpolate`, `right`, and `package`. If they are not emitted as term values, document that the keys are legacy/unreached by current result rendering rather than inventing a glossary definition.

### 4. Preserve the note/message boundary

The five sample-size/design strings and four convergence/fit strings have direct producer evidence. They are explanatory notes or complete status messages, not statistical terms. Keep them in their feature-specific message paths. Their inclusion in the terms dictionary is a legacy storage choice, not a reason to merge them into the concept glossary.

## Review status

- Producer or source-role references were identified for most key groups, but this does not mean that the exact `FormatLocale.terms` rendering path has been verified for every key.
- Exact producer/render-path tracing remains open for `complete`, `rejected`, `not rejected`, `analytical`, `categorical`, `numeric`, `interpolate`, `right`, and `package`.
- In particular, the `alias()` result's `complete` field is a property name; that alone does not prove the `terms.complete` value is rendered. The trim-and-fill `right` value is currently emitted through a label node, not a term node.
- No unselected key has been added to the glossary in this pass.
- No locale dictionary, runtime source, generated file, or test has been changed.
- This audit is source-structure work, not an independent translation review.
