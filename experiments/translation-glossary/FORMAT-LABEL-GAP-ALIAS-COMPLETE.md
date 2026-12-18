# Potential format label gap: AliasResult.complete

## Finding

`alias()` returns an `AliasResult` whose optional `complete` property is a named matrix of coefficients that are exact linear combinations of estimable coefficients. The API describes this as the “Complete” part of aliasing, contrasted with the “Partial” correlations of estimates.

The current locale data places the English key `complete` in `FormatLocale.terms`, but the generic formatter treats object property names as labels:

- `src/format/generic.ts` creates property names as label nodes (`{ label: k }`).
- Scalar string values, by contrast, are emitted as term nodes (`{ term: v }`).
- `src/format/render.ts` resolves a label only through `locale.labels`, English labels, trimmed locale labels, and trimmed English labels. It does not fall back to `locale.terms`.

A static check of all eight locale source files found:
- `complete` is absent from the labels section in English and all seven translated locales.
- `complete` exists in the `terms` dictionary in all seven translated locales, but not in English's identity-fallback dictionary.

Therefore the `terms.complete` translation cannot translate the `AliasResult.complete` property name when it is rendered as a generic field/table title. The property may appear as raw `complete` in output. This is a likely label-category gap, not a missing statistical glossary concept.

## Evidence

- `src/models/aovTables.ts`: `AliasResult.complete?: NamedMatrix`; `alias()` populates it when exact coefficient dependencies exist.
- `src/format/generic.ts`: generic property names use label nodes; scalar strings use term nodes.
- `src/format/render.ts`: label resolution does not consult the terms dictionary.
- `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, `pt.ts`: `complete` occurs in the terms object, not the labels object.
- `src/format/locale.ts`: no English `labels.complete` entry.

## Recommendation

Keep the separate `completeLinkage` glossary concept for the hierarchical-clustering method value. Do not reuse it to represent the alias property label. In a separate, narrowly scoped implementation proposal, consider adding `complete` to the labels dictionary in all locales (and English) or providing an explicit alias-result layout that labels the Complete and Partial components correctly.

Before changing runtime code:
1. confirm the actual rendered `format(alias(...))` output for Japanese and the other locales in a real checkout;
2. check whether `partial` has the same issue and whether it is already covered by another label;
3. add a focused regression test for the `alias()` output;
4. change only the label mapping or the relevant layout, not the locale architecture or dictionary storage.

## Scope

This is a source-based static finding. The glossary now includes `completeLinkage` for the hclust method value, with the same exact locale values. That does not change the alias property rendering path. No runtime file, locale dictionary, generated file, or test was changed or executed in this glossary branch. Treat the alias label issue as a candidate until reproduced in the test environment.
