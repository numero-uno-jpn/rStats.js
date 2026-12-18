# Glossary source metadata audit

## Purpose

This report classifies the complete source-metadata patterns in `docs/translation-glossary.json`. It provides the evidence needed before tightening `validate.mjs`; validation rules must match the actual schema rather than a few representative records.

## Primary entry patterns

The current 238 glossary entries fall into three source patterns:

| Pattern | Count | `source.key` | English value |
|---|---:|---|---|
| Explicit FormatLocale label | 53 | Exact label key (for example `pValue`, `confInt`) | `displayText` is the explicit value in `FormatLocale.labels` |
| English identity-fallback label | 19 | `FormatLocale.labels (English identity fallback)` | `translationKey` is the property key and `displayText` is that same key |
| FormatLocale term | 166 | `FormatLocale.terms` | `translationKey` is the exact English term key and `displayText` is the key itself |

All 238 primary entries now include:
- `source.path = "src/format/locale.ts"`;
- a non-empty source key and English display text;
- a locale-specific `translationPaths` entry for each of ja, fr, de, es, zhHans, ko, and ptBR;
- a `source.kind` that identifies the explicit-label, identity-fallback-label, or term-key source pattern.

All 53 explicit label entries now include locale-specific translation paths and an explanatory `kind`. The original 48 entries received these metadata fields earlier; the later `freq`, `varCorr`, `ranef`, `studlab`, and `fixef` concepts were added with exact source paths and translations copied directly from their locale files. No existing locale dictionary value was changed.

## Source-variant patterns

All 49 variants are term-map records:
- `source.path = "src/format/locale.ts"`;
- `source.key = "FormatLocale.terms"`;
- `source.translationKey` and `source.displayText` preserve the exact source phrase;
- all seven locale translation paths are present;
- each variant has its own eight-language translation map and context.

The current `source.kind` text has two established term variants:
- `English source phrase is the map key; English locale uses identity fallback.`
- `Exact English FormatLocale.terms key; English locale uses identity fallback.`

Both describe the same structural lookup mechanism. A future validator may accept both exact strings or the schema may normalize them in a separately reviewed metadata-only change; do not reject one without an explicit schema decision.

## Exact inventory checks

- 238 unique primary concept IDs.
- 72 label concepts (53 explicit labels + 19 English identity-fallback labels).
- 166 primary term concepts.
- 49 unique source variants, all attached to existing concepts.
- 241 term keys partitioned as 166 primary + 49 variants + 26 unselected.
- Every primary and variant has all eight language values.
- Every primary and variant has all seven non-English source paths.

## Validator hardening candidates

The current `validate.mjs` already checks source values, locale paths when present, variant metadata, placeholders, and dictionary key parity. Since all current records now carry source paths, a future validator revision could safely require:

1. `source.path` to equal `src/format/locale.ts` for primary entries and variants.
2. All seven exact `translationPaths` for every primary entry and variant.
3. One of the three primary source patterns above, including the appropriate relationship between `key`, `translationKey`, and `displayText`.
4. One of the two documented source-kind strings for term entries/variants, and the exact source-kind strings for the two label patterns.
5. No duplicate primary term keys, duplicate variant keys, or overlap between primary and variant term keys.
6. The eight-language translation object to have exactly the configured language keys, not merely contain them.

These are candidates, not implemented validator behavior. The validator remains unexecuted in a real repository checkout; do not claim that it passes. Before changing it, obtain a checkout, implement the checks as a small isolated change, and run the validator plus relevant project tests.


## Current validator behavior gaps confirmed by static inspection

Inspection of `validate.mjs` against the complete metadata inventory found several places where its current checks are conditional or incomplete:

- For primary entries, it checks `translationPaths` only when the object is present; it does not currently fail when the field is absent. The metadata update means all current primary entries now have the field, but the validator should eventually require it.
- It does not check the primary `source.path` or validate `source.kind` against the three classified patterns.
- For explicit labels, it derives the expected English value from `localeMaps.en.labels[source.key]` but does not assert that `source.displayText` equals that value.
- For identity-fallback labels and term entries, it does not explicitly assert that `displayText` equals `translationKey`.
- It checks that all configured language values are present/non-empty, but not that the translation object has exactly the configured eight keys.
- It does not detect duplicate primary term keys, duplicate variant keys, or overlap between those key sets.
- It does not validate the allowed `reviewStatus` values.
- It compares placeholders but does not apply the protected-token comparison to glossary translations (the token check currently applies to Japanese API JSON).

These are confirmed static observations, not test failures. The validator remains unchanged and unexecuted because no real checkout/runtime has been established. Implementing these checks should remain a separate, testable tooling change.
