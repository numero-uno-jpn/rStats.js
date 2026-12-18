# Glossary branch handoff

This file is the compact restart point for continuing the glossary work. Read this file first, then `PROCEDURE.md` and the latest end section of `WORKLOG.md`.

## Repository state

- Repository: `numero-uno-jpn/rStats.js`
- Work branch: `chatgpt/statistical-glossary`; last verified WORKLOG tip: `c337229211bc86bc971748ddf1f473e5c77395e7`
- Base branch: `chatgpt/w147-c1`
- The latest comparison at the WORKLOG tip was 227 commits ahead and 3 behind `chatgpt/w147-c1`; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Verify the live branch ref before the next write.
- No merge or rebase was performed.
- The branch is documentation/reference-only. No pull request has been opened.
- Do not change runtime code, locale dictionaries, API translation JSON, generated files, or tests on this branch.

## Language policy (non-negotiable)

- English is the primary development and source language.
- The seven non-English library locales are peers: Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese.
- No non-English locale is a master, pivot, or intermediate translation.
- Collect each locale's existing value from its own source file. Never translate Japanese into another locale or use another non-English locale as a pivot.
- The Japanese API glossary is a Japanese documentation reference only; it does not define runtime language precedence.
- Existing locale values are evidence of current project usage, not proof of semantic correctness. Keep transcription status distinct from independent terminology review.

## Current glossary coverage

`docs/translation-glossary.json` is schema version 2.

- **227 concepts** total: 67 result-property labels and 160 statistical/model-output terms and procedure concepts.
- **49 source variants** are attached to 36 existing concepts. They preserve distinct exact English keys and locale values without duplicating concepts.
- Languages: English source + seven peer locales.
- Every concept has a definition, context, exact source metadata, eight non-empty language values, and review status `transcribed-not-independently-reviewed`.
- Every source variant has its own exact source key, context, and eight language values.
- Of the 241 `FormatLocale.terms` keys, 209 are represented by 160 primary concepts plus 49 source variants; **32 remain unselected**. Do not add the remaining keys mechanically.

### Recent terminology decision

`Kendall's coefficient of concordance Wt` is a source variant under `kendallConcordanceW`, not a separate agreement concept. The `Wt` label denotes the tie-corrected form; `W` denotes the uncorrected form. The variant context preserves that distinction. The seven locale values were transcribed independently from their own dictionary files.

## Manual validation status

- 227 unique concept IDs.
- 49 source variants.
- 276 primary/variant source records (227 concepts + 49 variants); five term-map keys share their display spelling with corresponding label-map concepts (`mean`, `correlation`, `variance`, `standard deviation`, `statistic`).
- The Brunner-Munzel test statistic is a separate concept from the Brunner-Munzel test procedure and from its relative-effect estimate; its seven locale values were directly checked (7/7).
- The `analysisOfVariance` concept is grounded in the ANOVA result-family call site; its seven locale values were directly checked (7/7).
- The `sampleProportion` concept distinguishes the observed proportion estimate (`p`, `prop 1`, `prop 2`, `prop {n}`) from the p-value label and the null-proportion option.
- The three TOST design/method phrases promoted in the latest review match their seven source dictionaries exactly (21/21 locale comparisons).
- The full direct locale-source comparison covered 276 records × 7 locales = 1,932 values, with 0 mismatches.
- Placeholder parity was checked across all 276 source records × 7 locales; **0 mismatches**.
- No duplicate source keys within either `labels` or `terms` were found when the correct `translationKey` is used.
- No duplicate concept IDs or duplicate keys within the same source map; no missing definitions/contexts.
- The seven `FormatLocale.terms` maps have identical 241-key sets.
- The seven non-English `FormatLocale.labels` maps have identical 715-key sets.
- Japanese API inventory: 27 JSON files, 12,201 records; no missing/empty English or Japanese values; one documented protected-token formatting exception.

**Important:** `experiments/translation-glossary/validate.mjs` has been written and statically reviewed, but has **not been executed in a repository checkout**. Do not claim that it passes. Run from the repository root when a checkout is available:

```sh
node experiments/translation-glossary/validate.mjs
```

It checks schema v2, exact locale source values, source variants, placeholder parity, locale dictionary key parity, API JSON en/ja fields, and protected-token parity. It allows only the documented API token exception for `MetaResult.studlab#summary`.

## Important terminology findings

- Network-meta-analysis `treatment` means an intervention/treatment arm. Keep it distinct from block-design `treatment` and `treatment contrasts`.
- Network-meta-analysis `TE` is a direct treatment-effect contrast, not necessarily a standardized effect size. Japanese 「効果量」 and Chinese 「效应量」 / Korean 「효과 크기」 may be misleading.
- Spectral `phase` means phase angle, not stage/step. Candidate terms: Japanese 「位相」, Chinese 「相位」, Korean 「위상」.
- `trend` and `remainder` have context-sensitive Japanese format labels; preserve the distinction between trend and residual components.
- ROC “Specificity test” fixes specificity and compares sensitivity; “Sensitivity test” fixes sensitivity and compares specificity. The Japanese API glossary explains the fixed coordinate explicitly.
- The exact source spelling `arctangh` is preserved in the locale key; the mathematical transformation is Fisher's `arctanh`.
- The Japanese API glossary retains unresolved specialist terminology flags for inactive components/treatments, treatment/TE, transition width, matched set, and other context-sensitive terms. See `JAPANESE-TERM-AUDIT.md`.

## Files to maintain

1. `docs/translation-glossary.json` — machine-readable concepts and exact translations.
2. `docs/translation-glossary.md` — language policy, provenance, scope, and usage.
3. `docs/ja/api-glossary.md` — Japanese API terminology reference.
4. `experiments/translation-glossary/PROCEDURE.md` — operational workflow and validation rules.
5. `experiments/translation-glossary/WORKLOG.md` — chronological findings; the final restart point is authoritative.
6. `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md` — all 241 term keys.
7. `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md` — label key asymmetries and fallback behavior.
8. `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md` — unresolved Japanese terminology evidence.
9. `experiments/translation-glossary/validate.mjs` — reproducible validator.

## Next actions

1. Review all 47 remaining source variants for semantic and contextual correctness, especially corrected/uncorrected, exact/asymptotic, and design-specific labels.
2. Review the 36 unselected `FormatLocale.terms` keys in actual result contexts; add only distinct statistical concepts or meaningful variants.
3. Continue the Japanese API glossary audit and cross-locale semantic review, recording evidence and candidate terms without changing runtime/API translations.
4. Run the validator only in a real repository checkout and record its actual output.
5. Refresh this handoff and the work log after each substantial batch.

## Quality and clean-room rules

- Exact transcription is not proof of translation correctness. Keep `transcribed-not-independently-reviewed` until real linguistic/statistical review is done.
- Definitions must describe the statistical concept, not merely restate the English label.
- State sample design, null hypothesis, assumptions, tie/correction method, and inferential target where they affect interpretation.
- Do not infer that rank tests are automatically tests of medians without the required distribution-shape/location-shift assumptions.
- Do not merge source phrases solely because translations look similar; preserve distinct phrases as source variants when they express the same concept in different result layouts.
- Use public documentation and papers for statistical definitions; do not read, copy, or rely on R/R-package/GPL implementation source.
- Do not make runtime/API translation changes in this branch.


## Latest selective-inventory increment

Four exact source phrases were added as variants of existing concepts:
- `median of x` → `median`
- `test statistic` → `statistic`
- `num df` → `numerator df`
- `denom df` → `denominator df`

Counts at that checkpoint: 219 concepts (67 labels + 152 primary terms), 45 source variants attached to 32 concepts; 197 of the 241 term keys were represented (152 + 45), and 44 remained unselected. The remaining 44 are intentionally not promoted without stronger call-site evidence.

The four new variants were checked against the seven locale dictionaries individually. The two df variants currently have exactly the same seven translated strings as their full-label host concepts; they are still useful to preserve the exact source-key inventory and label-specific provenance. The 45 variants have not all undergone an independent specialist-language review.



A final JSON recount confirmed that the 45 variants are attached to **32** concepts (not 31). The displayed overview, work log, and handoff now use the verified count. Concept, variant, and selected-key totals are unchanged.


## Latest coefficient-symbol increment

- The `FormatLocale.terms` key `p` is now a `sampleProportion` source concept: `propTest` uses it as the observed one-sample proportion estimate name, not a p-value. `FormatLocale.labels.p` remains the distinct p-value label. `prop 1`, `prop 2`, and `prop {n}` are group-specific estimate-name variants.
- `rho` is the Spearman rank-correlation coefficient symbol, represented as `spearmanRho`.
- `tau` is the Kendall rank-correlation coefficient symbol, represented as `kendallTau`.

Historical checkpoint before the TOST and Brunner-Munzel concept-boundary reviews: 221 concepts (67 labels + 154 primary terms), 46 variants attached to 33 concepts; 200 of 241 term keys covered; 41 remained unselected. Exact source values were checked in all seven locale dictionaries. The symbols `rho` and `tau` are identical across locales; definitions and context distinguish their statistical meanings.


## Latest cross-map key reconciliation

Five `FormatLocale.terms` keys share their exact wording and all seven locale translations with existing label concepts: `mean`, `correlation`, `variance`, `standard deviation`, and `statistic`. They are preserved as term-map source variants, not duplicate concepts. Current totals: 221 concepts (67 labels + 154 primary term concepts), 51 source variants attached to 37 concepts; 205 of 241 term keys covered; 36 remain unselected. Source records total 272 (221 primary + 51 variants); there are 271 distinct English display strings because the `statistic` term key shares its spelling with the label-map host. The five new variants passed 35 direct locale-to-host comparisons. The validator has not been executed in a repository checkout.


## Latest concept-boundary and variant-context audit

- The source phrases `One Sample TOST`, `Paired TOST`, and `Welch Two Sample TOST` were promoted from variants of `Two Sample TOST` to separate concepts. Their inferential targets/designs differ: a one-sample mean versus a reference, a paired mean difference, and two independent means under unequal variances. The remaining leading-space ` Two Sample TOST` key is explicitly the pooled-variance two-sample method label.
- The three promoted entries retain their exact source metadata and locale strings. Direct comparison against the seven locale dictionaries passed for all 21 values.
- Sixteen source-variant contexts were rewritten to state the relevant contrast direction, sample/design, exact-versus-approximate p-value method, or model/reference-distribution distinction. The generic boilerplate variant-context count is now zero.
- Current totals after the ANOVA result-family addition: 227 concepts (67 labels + 160 primary terms), 49 source variants attached to 36 concepts; 209 of 241 term keys represented (160 + 49), 32 unselected. There are 276 source records and 271 distinct English display strings; five exact English strings occur once in the label map and once in the term map.
- The latest branch comparison is 205 commits ahead / 3 behind `chatgpt/w147-c1`; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Do not merge/rebase without explicit authorization.
- No runtime source, locale dictionary, API translation JSON, generated file, or test was changed. The validator remains unexecuted because this connector workflow does not provide a repository checkout.


### Brunner-Munzel test/statistic distinction

The exact result label `Brunner-Munzel Test Statistic` is now a separate concept (`brunnerMunzelStatistic`), not a variant of the test procedure. The test procedure's inferential target is the relative effect P(X<Y)+.5*P(X=Y), whereas the reported statistic is the studentized W statistic evaluated against a t reference distribution with Satterthwaite degrees of freedom. The separate `relativeEffect` concept already represents the estimate itself. The seven locale values for the statistic label were directly compared with their own dictionaries (7/7 matched).


### Correction: `FormatLocale.terms.p` is not the p-value label

A full source-map audit found that the earlier p-value classification read the wrong map. `FormatLocale.labels.p` is translated as p-value (for example, Japanese 「p 値」), but the distinct `FormatLocale.terms` key `p` has the literal value `p` in all seven locale dictionaries. The glossary's prior `p` source variant under `pValue` was therefore incorrect and was removed. A subsequent call-site audit of `src/htest/propTest.ts` established that `terms.p` is the observed one-sample proportion estimate name; it is now recorded under `sampleProportion`, not left unselected.

A complete manual source check now compares every glossary primary record and source variant against the correct map in each locale: **276 records × 7 locales = 1,932 exact comparisons, zero mismatches**. The seven locale dictionaries also parse to identical key-set sizes (241 `terms` and 715 `labels` each). Current coverage is 209/241 term keys (160 primary concepts + 49 variants); 32 remain unselected. There are 227 unique concept IDs, 36 variant-host concepts, and 271 distinct English display strings among 276 source records (five repeated strings are the cross-map label/term pairs listed above).


### Sample-proportion estimate-name call-site

The earlier decision to leave `FormatLocale.terms.p` unselected was revisited after locating `src/htest/propTest.ts`. The one-sample result sets `estimateNames` to `p`; multi-sample results set it to `prop ${i + 1}` for each retained original group index. `src/format/render.ts` resolves exact term keys first and then matches placeholder templates, explaining why both `prop 1` / `prop 2` and `prop {n}` are present. The glossary now records `p` as the primary source phrase for the observed sample-proportion concept and the other three as variants. This is distinct from the p-value property label in `FormatLocale.labels.p` and from the hypothesized proportion option `p`.


### ANOVA result-family term

The previously unselected `anova` key is now a distinct `analysisOfVariance` concept. The call site `src/models/anovaSequential.ts` returns sequential and model-comparison tables through `reported("anova", ...)`. `aov()` and `aovSummary()` use distinct family identifiers and are not grouped under this key. The definition describes analysis of variance as partitioning variation across model terms and residuals. Its seven locale values were checked directly against their dictionaries (7/7 matched).
## Multilingual foundation design decision (2026-12-18)

The owner explicitly cautioned that over-centralization must not make translation work harder and that broad runtime changes would be expensive. This is now the governing design constraint.

Read these documents before proposing any i18n implementation change:
- `I18N-FOUNDATION-DESIGN.ja.md`: principles, centralize-vs-independent boundaries, change criteria, phased plan, and prohibited changes.
- `I18N-ARCHITECTURE-AUDIT.ja.md`: source-verified current architecture and open audit items.

Current decision: pursue selective commonality, not a unified runtime dictionary. Share language metadata, terminology definitions, placeholder/key validation rules where useful; preserve feature-specific data structures for FormatLocale, warning catalogue, report messages, and API documentation. The multilingual glossary is an audit/reference layer, not a runtime source of truth.

The architecture audit confirmed distinct fallback semantics:
- format labels resolve locale exact key, English exact key, locale trimmed key, English trimmed key, then raw property name;
- format terms resolve exact/trimmed key, then placeholder-pattern key, then source text;
- format messages resolve locale message, English message, then message key;
- unknown warning text is intentionally returned unchanged.

Do not flatten these into one generic fallback without proving equivalence. Do not change runtime files, locale dictionaries, API translation JSON, generated files, or tests on this branch.

Latest verified HEAD after the two design/audit documents: `369dbaca2e1a91d186a4ac95e15b1efdd83c05a4`. Branch comparison: 230 ahead / 3 behind `chatgpt/w147-c1`, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. No merge/rebase or PR.


## Latest continuation checkpoint (2026-12-18)

The latest architecture audit now also records:
- warning dictionaries: 402 IDs in each of eight locales, with 0 key mismatches; `warningCatalog.ts` already enforces ID-set parity at module initialization;
- report dictionaries: 18 keys in each of eight locales, with 0 key mismatches and 0 placeholder-set mismatches in static source comparison;
- partial custom FormatLocale is an intentional supported workflow; missing labels/messages/terms fall back to English, and explain falls back per family/property to English then empty;
- report uses first-subtag locale lookup; warnings use exact BCP-47 tag lookup. Do not conflate them.

Existing tests reviewed: `format.test.ts`, `format1442.test.ts`, `formatLocales.test.ts`, `formatDictionaries.test.ts`, and `report-w147.test.ts`. Partial custom locale behavior is already tested. Report's 8-language output is tested; the complete key/placeholder parity was additionally checked statically.

The glossary validator was reviewed statically but not run. Candidate hardening: verify primary source paths, clarify required translationPaths, and validate source kind/review status/metadata only after classifying every schema pattern. Do not change validator until this classification is complete and an execution checkout is available.

The glossary overview now links the design and architecture documents. No runtime implementation, locale dictionaries, API translation JSON, generated files, or tests were changed.

At the previous verified checkpoint, HEAD was `060c4916d03e49de82bac212d875269e3028f5e2`; comparison to `chatgpt/w147-c1` was 240 ahead / 3 behind, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Recheck live HEAD before writing. No merge, rebase, or PR.

### Exact next work

1. Classify all glossary entry/variant source metadata shapes before changing validator rules.
2. Review the remaining 49 source variants in semantic clusters, not by string similarity alone.
3. Inspect call sites for the 32 unselected term keys; add only terms with a stable statistical concept and clear reusable context.
4. Continue API terminology review, particularly unresolved network-meta-analysis treatment / TE and other domain-specific polysemy.
5. Keep the branch documentation/reference-only.


## Refreshed branch status

- Live HEAD verified after the prior work-log checkpoint: `fc933f96aa8caa601863be9dbddeeb25e28e447f`.
- Compared with `chatgpt/w147-c1`: 242 commits ahead / 3 behind; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`.
- Compare output lists only the existing glossary/API documentation and audit/tooling files on this branch; no runtime implementation, locale dictionary, generated file, or test changes.
- Do not merge/rebase; preserve the current branch-only scope.


## Semantic source-variant audit checkpoint (2026-12-18)

- Added `experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md`: all 49 variants classified with exact source phrase, relationship class, and semantic rationale.
- Corrected English definitions/notes for Fisher mid-p, regression coefficient inference (t/z), Welch two-sample t, one-way analysis of means (equal variance vs Welch), and the interpretation of fixed-coordinate ROC method names.
- Documented source text defects without changing keys: `arctangh` typo, irregular `methods of moment`, leading spaces, and case differences.
- Current glossary count remains 227 entries / 49 variants. All seven non-English translation values remain unchanged. No runtime files, locale dictionaries, or tests changed.
- These are semantic data-definition improvements, not independent native-speaker validation. Existing `reviewStatus` values were not promoted.
- JSON was parsed and counts checked; the project validator and tests remain unexecuted because no repository checkout was available.

### Next tasks
1. Source-call-site audit of all 32 unselected term keys.
2. Independent, language-by-language translation review in coherent statistical concept batches.
3. Deepen network-meta-analysis terminology review (`treatment`, `TE`, direct/indirect estimates, reference treatment) against source implementation and API docs.
4. Reassess validator hardening only after classifying every metadata pattern; preserve current schema until a tested migration is available.


## Additional terminology audits (2026-12-18)

- `UNSELECTED-TERM-AUDIT.md` provides source-call-site triage of all 32 unselected term keys. It avoids promoting generic adjectives/options/notes/messages into statistical concepts. Exact term-render tracing remains open for nine keys: `complete`, `rejected`, `not rejected`, `analytical`, `categorical`, `numeric`, `interpolate`, `right`, and `package`.
- `NETWORK-META-TERMINOLOGY-AUDIT.md` traces `treatment` / `TE` through implementation and API documentation. TE is a direct contrast estimate on the selected measure's scale, not automatically a standardized effect size. Japanese API text mixes 「処理」 and 「治療」; current format terms use 「処理」 and 「効果量」. The glossary notes record this; runtime locale/API values were not changed.
- Glossary overview and inventories link both audits.

Next: verify actual term-resolution call paths for the nine unresolved keys; then review core locale translations in coherent statistical batches. Keep proposed corrections separate from current dictionary values and preserve the no-runtime-change boundary.


## Equivalence decision terminology resolved (2026-12-18)

- Source tracing in `src/htest/equivalence.ts` confirmed that `rejected` / `not rejected` are result states for TOST and binomial-difference equivalence tests.
- Added `equivalenceDecisionRejected` and `equivalenceDecisionNotRejected` to the glossary. Definitions explicitly state that the null is non-equivalence: rejection supports equivalence; non-rejection means equivalence was not demonstrated, not that treatments are necessarily different.
- `src/format/generic.ts` confirms scalar result strings are resolved through the term dictionary.
- Exact current translations copied for all seven non-English locales; no runtime locale value changed. Both entries retain the unreviewed translation status.
- Glossary now has 229 entries / 49 variants; 30 unselected term keys remain. Seven term keys still need exact producer/render-path tracing: `complete`, `analytical`, `categorical`, `numeric`, `interpolate`, `right`, `package`.


## Further unselected-term resolutions (2026-12-18)

- Added `binomCIUpperSided`: `right` means the upper one-sided proportion interval `[0, upper]`.
- Added `blandAltmanPackageInterval`: `package` selects the BlandAltmanLeh approximate limits-of-agreement interval, not a generic software package.
- Added `mcregAnalyticalInterval`: `analytical` is the analytical standard-error/t-quantile interval method in method-comparison regression; weighted Deming does not support it.
- Identified a likely label-path issue for `AliasResult.complete`: it is an object property, so generic formatting uses label lookup, not term lookup. The term entry `complete` does not solve this; record as a possible narrow runtime issue and do not change code in this glossary branch.
- The 32 initially unselected keys have now yielded 6 concepts; 26 remain. Current glossary: 233 entries / 49 variants.
- Three keys still require producer/render-path tracing: `categorical`, `numeric`, and `interpolate`.


## Potential label-path issue recorded

- Added `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`: `AliasResult.complete` is an object property (label lookup), but `complete` is present only in locale terms dictionaries, not labels. The term translation cannot resolve the property name. This may be a small label-category gap; reproduce `format(alias(...))` in a checkout, inspect `partial`, and add a focused regression test before any runtime fix. No code was changed.


## Full dataset coverage validation (2026-12-18)

- Added `DATASET-COVERAGE-VALIDATION.md` with a read-only comparison of all selected glossary entries and source variants against the seven non-English locale dictionaries.
- 233 unique entries: 166 primary term concepts + 67 labels. 49 unique source variants. Each locale has 241 terms and 715 labels.
- Exact term accounting: 166 primary + 49 variants + 26 unselected = 241.
- All 233 primary records and 49 source variants matched their locale dictionary values exactly: 0 missing values, 0 mismatches. All translation paths present. No duplicate IDs.
- This was custom static comparison, not execution of the project validator, TypeScript, or tests. It proves source fidelity, not translation correctness or native-speaker review. Review statuses were not promoted.


## Complete-linkage term and final coverage checkpoint

- Added `completeLinkage` after tracing `complete` through `hclust` and the hclust style of `classIntervals`. It is a true scalar method value resolved through `FormatLocale.terms`.
- `AliasResult.complete` is a separate object property rendered as a label; its possible missing-label issue remains documented in `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`.
- Current glossary counts: 233 entries = 166 primary term concepts + 67 labels; 49 source variants; 26 unselected term keys. Term accounting: 166 + 49 + 26 = 241.
- Reran the full static dictionary comparison after the addition. One initial Chinese value discrepancy was found and corrected (`completeLinkage.zhHans`: source 「完整」); final comparison: 0 missing values, 0 mismatches.
- All records remain marked not independently translation-reviewed. This static comparison is not runtime validation or native-speaker review.


## Current continuation instructions (2026-12-18)

1. Continue tracing the last three unselected keys (`categorical`, `numeric`, `interpolate`) and keep them unselected unless a real result-term producer is found.
2. Continue language-specific semantic review in small batches. Preserve current locale values in the glossary; record candidate corrections and their evidence separately. Do not promote `reviewStatus` without actual independent review.
3. Reproduce the possible `AliasResult.complete` label issue in a real checkout; inspect `partial` at the same time. Do not modify runtime code in this branch.
4. Review the glossary validator hardening candidates, but do not change validator rules until the complete metadata schema is understood and the script can be executed.
5. Recheck the live branch HEAD before every write. No merge/rebase. Keep the branch documentation/data-only.


## Live branch state at handoff update

- Verified branch HEAD before this handoff edit: `aecb2920748d59247323cc7fd67cb826695422df`.
- Compared with `chatgpt/w147-c1`: 295 commits ahead / 3 behind; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`.
- Compare output contains only documentation/glossary data/validator files; no `src/` or `test/` paths changed relative to the comparison base.
- No merge, rebase, PR, or runtime change. Recheck live HEAD before any further write.
