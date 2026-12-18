# Translation glossary dataset coverage validation

## Current dataset

The current glossary snapshot contains:

| Check | Result |
|---|---:|
| Glossary concepts | 248 |
| Primary result-property label concepts | 82 |
| Primary statistical/model-output term concepts | 166 |
| Exact source variants | 49 |
| Total `FormatLocale.terms` keys | 241 |
| Unselected term keys | 26 |
| Label dictionary keys per non-English locale | 715 |
| Term dictionary keys per non-English locale | 241 |

The term inventory is fully partitioned:

`166 primary term keys + 49 source-variant keys + 26 unselected keys = 241 term keys`.

The 166 primary term keys and 49 source-variant keys are unique within their respective sets and do not overlap. The glossary has 248 unique concept IDs.

## Static source comparison

A read-only comparison against the seven non-English format locale dictionaries previously checked every selected primary label, primary term, and source variant against its corresponding source map.

**Recorded result: 0 missing translated values and 0 source-value mismatches.**

The original comparison covered 233 primary concepts and 49 source variants. Subsequent targeted comparisons checked the added `FormatLocale.labels.freq`, `varCorr`, `ranef`, `studlab`, and `fixef` entries against all seven locale dictionaries; all 40 locale values match their exact source files. The `pseudoRSquared` label was then added from `BetaregResult`/`BetaregSummaryResult`; its eight language values (English plus seven non-English locales) were copied from their exact source dictionaries, and all seven non-English values were checked against their locale files. The current total is 248 primary concepts and 49 variants, with no missing translated values or source-value mismatches. The seven locale dictionaries each have 715 label keys and 241 term keys, with matching key sets. All 248 primary entries and all 49 source variants now have all seven locale-specific source paths. The 48 original explicit English label entries received provenance paths in an earlier metadata update; `spectralFrequency`, `randomEffectsVarianceComponents`, `randomEffectsConditionalModes`, `studyLabels`, `fixedEffects`, `pseudoRSquared`, `adjRSquared`, `I2`, `tau2`, `QE`, `QM`, `yi`, `vi`, `H`, and `H2` were added with exact source paths and values checked against their locale files.

Recent glossary-only work changed English definitions/contexts and source metadata. Existing locale values were not edited; the new `spectralFrequency` translations were copied from and checked against the exact `freq` source values in each locale. The recorded source-value comparison therefore covers the current translation/source mapping.

## Structural and semantic limits

The data has been checked for unique concept IDs, non-empty definitions and contexts, complete eight-language translation maps, source-variant structure, and exact source-key accounting.

This static comparison does **not** establish:
- that translations are idiomatic or semantically correct;
- that statistical definitions are correct in every model/result context;
- native-speaker or specialist approval;
- runtime formatting behavior;
- successful execution of `experiments/translation-glossary/validate.mjs`, TypeScript, or the test suite.

Every entry remains marked `transcribed-not-independently-reviewed`. Do not promote this status merely because source strings match the locale dictionaries.

## Scope

This validation concerns the glossary/reference data and its correspondence with existing locale dictionaries. It does not authorize changing runtime translation architecture or dictionary contents. No runtime source, locale dictionary, API translation JSON, generated file, or test is modified by this report.


## Fresh full source-parity pass — 2026-12-19

Fetched the eight current format dictionaries from the working branch (`src/format/locale.ts` plus `ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`) and compared every glossary translation value against its exact source key.

- 248 primary concepts + 49 source variants = 297 records.
- 8 language values per record = 2,376 comparisons.
- Missing source values: 0.
- Value mismatches: 0.
- Each non-English dictionary has 715 label keys and 241 term keys. English has 698 explicit label keys and no separate terms map; English term phrases and identity-fallback labels correctly use their source keys as the displayed values.

This was a fresh static source-parity check using the branch files. It is not a run of `validate.mjs`, TypeScript, or the test suite; those still require a real repository checkout.
