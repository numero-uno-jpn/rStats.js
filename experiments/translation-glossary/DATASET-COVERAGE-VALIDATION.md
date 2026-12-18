# Translation glossary dataset coverage validation

## Current dataset

The current glossary snapshot contains:

| Check | Result |
|---|---:|
| Glossary concepts | 234 |
| Primary result-property label concepts | 68 |
| Primary statistical/model-output term concepts | 166 |
| Exact source variants | 49 |
| Total `FormatLocale.terms` keys | 241 |
| Unselected term keys | 26 |
| Label dictionary keys per non-English locale | 715 |
| Term dictionary keys per non-English locale | 241 |

The term inventory is fully partitioned:

`166 primary term keys + 49 source-variant keys + 26 unselected keys = 241 term keys`.

The 166 primary term keys and 49 source-variant keys are unique within their respective sets and do not overlap. The glossary has 234 unique concept IDs.

## Static source comparison

A read-only comparison against the seven non-English format locale dictionaries previously checked every selected primary label, primary term, and source variant against its corresponding source map.

**Recorded result: 0 missing translated values and 0 source-value mismatches.**

The original comparison covered 233 primary concepts and 49 source variants. A subsequent targeted comparison checked the newly added `FormatLocale.labels.freq` entry against all seven locale dictionaries; all seven values match their source files. The current total is therefore 234 primary concepts and 49 variants with no missing translated values or source-value mismatches. The seven locale dictionaries each have 715 label keys and 241 term keys, with matching key sets. All 234 primary entries and all 49 source variants now have all seven locale-specific source paths. The 48 original explicit English label entries received provenance paths in an earlier metadata update; the new `spectralFrequency` entry was added with its exact paths at creation.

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
