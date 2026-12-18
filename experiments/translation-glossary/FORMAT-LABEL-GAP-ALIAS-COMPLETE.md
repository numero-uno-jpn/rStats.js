# Potential format label gaps: AliasResult.complete and AliasResult.partial

## Finding

`alias()` returns an `AliasResult` with optional `complete` and `partial` named-matrix properties. `complete` contains coefficients that are exact linear combinations of estimable coefficients. `partial` contains correlations of the estimates above the diagonal. The API describes these as the “Complete” and “Partial” parts of aliasing.

The current locale data places the English key `complete` in `FormatLocale.terms`, but the generic formatter treats object property names as labels:

- `src/format/generic.ts` creates property names as label nodes (`{ label: k }`).
- Scalar string values, by contrast, are emitted as term nodes (`{ term: v }`).
- `src/format/render.ts` resolves a label only through `locale.labels`, English labels, trimmed locale labels, and trimmed English labels. It does not fall back to `locale.terms`.

A static check of all eight locale source files found:
- `complete` is absent from the labels section in English and all seven translated locales; it exists only in the seven non-English `terms` dictionaries.
- `partial` is absent from both the labels and terms maps in all eight locales.

Therefore neither property has a matching label translation. The `terms.complete` value cannot translate the `AliasResult.complete` property name because generic object properties use label lookup, not term lookup. Both property names may appear raw as `complete` and `partial` in output. This is a likely label-category gap, not a missing statistical glossary concept.

## Evidence

- `src/models/aovTables.ts`: `AliasResult.complete?: NamedMatrix` and `AliasResult.partial?: NamedMatrix`; `alias()` populates them when exact coefficient dependencies or nonzero estimate correlations exist.
- `src/format/generic.ts`: generic property names use label nodes; scalar strings use term nodes.
- `src/format/render.ts`: label resolution does not consult the terms dictionary.
- `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, `pt.ts`: `complete` occurs in the terms object, not the labels object.
- `src/format/locale.ts`: no English `labels.complete` entry.

## Recommendation

Keep the separate `completeLinkage` glossary concept for the hierarchical-clustering method value. Do not reuse it to represent the alias property label. In a separate, narrowly scoped implementation proposal, consider adding both `complete` and `partial` to the labels dictionary in all locales (and English), or providing an explicit alias-result layout that labels the Complete and Partial components correctly.

Before changing runtime code:
1. confirm the actual rendered `format(alias(...))` output for Japanese and the other locales in a real checkout, with both `complete` and `partial` populated;
2. add focused regression assertions for both property labels;
3. change only the label mapping or the relevant layout, not the locale architecture or dictionary storage.

## Scope

This is a source-based static finding. The glossary now includes `completeLinkage` for the hclust method value, with the same exact locale values. That does not change either alias property rendering path. No runtime file, locale dictionary, generated file, or test was changed or executed in this glossary branch. Treat the alias label issue as a candidate until reproduced in the test environment.


## Reproduction and regression-test fixture guidance

The implementation makes it possible to exercise both properties independently:

- **Complete:** fit a formula model with an exact linear dependency among predictor columns (so `qr.rank < p`). With the default `complete: true`, `alias()` should populate `complete` with the aliased coefficient rows and estimable coefficient columns.
- **Partial:** fit a full-rank model with correlated estimable predictors and call `alias(fit, { partial: true })`. The implementation populates `partial` only when at least one off-diagonal estimate correlation is nonzero beyond its tolerance.

The focused regression test should format each populated result under every locale and assert that the displayed property headings use the intended localized labels, not raw `complete` or `partial`. Also verify that omitted properties remain omitted when no aliasing exists or when `partial` is not requested/has no nonzero correlations. These are test-design recommendations only; no fixture was executed in this documentation branch.
