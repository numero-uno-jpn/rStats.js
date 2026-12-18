# Translation glossary dataset coverage validation

## Result

A read-only static comparison was performed on the current branch data and all seven non-English format locale dictionaries.

**Static source comparison: no missing values or mismatches.**

| Check | Result |
|---|---:|
| Glossary entries | 233 |
| Primary term entries | 166 |
| Primary label entries | 67 |
| Source variants | 49 |
| Unique primary term keys | 165 |
| Unique source-variant term keys | 49 |
| Primary/variant key overlap | 0 |
| Term dictionary keys per locale | 241 |
| Unselected term keys | 26 |
| Label dictionary keys per locale | 715 |
| Missing translated keys among glossary records | 0 |
| Value mismatches against locale source | 0 |
| Duplicate glossary entry IDs | 0 |

The term-key inventory is fully accounted for:

`165 primary term keys + 49 source-variant keys + 27 unselected keys = 241 term keys`.

All 49 source-variant keys are unique and disjoint from the 165 primary term keys. The 27 unselected keys are exactly the remaining keys from the 241-key term dictionaries. The 67 selected label keys are also unique.

## Validation procedure

The current `docs/translation-glossary.json` was parsed as JSON. For each of the seven locale files (`ja`, `fr`, `de`, `es`, `zh`, `ko`, `pt`), a read-only parser extracted the top-level `labels` and `terms` key/value pairs. Every glossary primary record was checked against the correct dictionary surface:
- `FormatLocale.terms` entries against the locale `terms` object using `translationKey`;
- ordinary label entries and English-identity-fallback label entries against the locale `labels` object;
- every `sourceVariant` against the locale `terms` object.

Each extracted locale value was compared byte-for-byte (after source string escape decoding) with the corresponding `translations[locale]` value in the glossary. The parser found 715 labels and 241 terms in each locale file. An initial mismatch was caught in the new `completeLinkage` Chinese value (the glossary draft had 「完全」 while the locale source has 「完整」); the glossary was corrected to match the source, then the full comparison was rerun. The final result has no missing keys or value mismatches.

A separate JSON-structure check found:
- 233 unique entry IDs;
- non-empty IDs, concepts, definitions, contexts, and review statuses;
- all eight language keys present with non-empty values in every primary translation map and variant translation map;
- all 7 non-English translation paths present for each term entry and source variant;
- no duplicate IDs or malformed source-variant records.

## What this does and does not establish

This establishes that the glossary faithfully records the current locale dictionary values for every selected label, selected term, and source variant. It also establishes complete accounting of all 241 term keys: selected primary concepts, explicitly reviewed source variants, and the remaining unselected set.

It does **not** establish that the translations are semantically correct, natural, or approved by native-speaking statistical domain reviewers. All entries retain their existing `transcribed-not-independently-reviewed` status. It also does not establish runtime behavior or execute the project's `validate.mjs`, TypeScript compiler, or test suites. The custom parser is a static source comparison, not a replacement for those checks.

## Scope and changes

This validation made no data or source changes. No runtime source, locale dictionary, API translation JSON, generated file, or test was modified. The result is recorded to make future changes measurable: any later edit to a translation value must update the corresponding locale source and glossary record together, or the comparison will detect the drift.
