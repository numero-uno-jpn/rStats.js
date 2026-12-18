# Statistical translation glossary

This directory-level reference starts from translations that are already present in rStats.js. It is intended to support future translations and terminology audits; it is not a claim that every existing translation is already the preferred or final one.

## Sources and scope

- [`translation-glossary.json`](translation-glossary.json) contains 48 selected statistical and model-output terms, with the exact English display label and the existing translations in Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese.
- The English labels come from `src/format/locale.ts`; the translations come from `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- These are actual `format()` / `print()` result-display strings, not translations generated for this glossary. The JSON records the source path and key for each entry.
- The Japanese API-reference glossary remains [`docs/ja/api-glossary.md`](ja/api-glossary.md). It is the more detailed Japanese reference for `docs/ja/api/*.json`; this multilingual file complements it rather than replacing it. In the current branch, 16 API translation files were checked directly (distributions, hypothesis-tests, regression, linear-algebra, time-series, smoothing, descriptive-statistics, multivariate-analysis, causal-inference, plot-data, mixed-models, special-functions, numerical-methods, meta-analysis, survival-analysis, and estimated-marginal-means): 9,346 source entries in total, with a Japanese translation present for every entry. This is a verified subset, not a claim that every API area has been inventoried.

## How to use the entries

1. Treat the existing translation as evidence of current usage, not automatic proof of correctness.
2. Read the definition and context before reusing a translation. A short display label may be ambiguous outside its result layout.
3. Keep concept distinctions explicit. For example, *standard error* and *standard deviation* are different; *rank* in a rank test is not the same concept as matrix rank; and *scale* as a measurement scale is not necessarily a distribution's scale parameter.
4. When a preferred translation is selected or changed, record the rationale and the relevant source location. If two translations are both valid in different contexts, keep separate entries or add a context note rather than forcing a single translation.
5. Do not change locale dictionaries as a side effect of glossary work. Translation changes should be proposed separately and reviewed against the affected output.

## Review status

The JSON entries are marked `transcribed-not-independently-reviewed`. They were extracted from the repository's existing locale dictionaries, but this first set has not yet had a full terminology review by language and statistical domain. In particular, context-sensitive labels such as `observed`, `expected`, `scale`, and `rank` need to be interpreted in their source result layouts.

The initial multilingual set is deliberately limited to shared result labels. The Japanese API glossary already records terminology used in translated API descriptions; it should be treated as the Japanese source of established choices, then checked against the corresponding `en`/`ja` records when adding or revising entries. Other languages should be added only when an actual repository translation exists; do not fill gaps by inventing translations. The next expansion should map API concepts and domain-specific result names to real locale entries, retaining the exact source text, context, and a definition for each concept.

## Updating

When adding an entry to `translation-glossary.json`:

- use a stable `id` based on the concept, not on one language's spelling;
- include the exact English source text, the source file and key, and a concise definition;
- copy translations from existing repository sources verbatim before proposing edits;
- mark uncertain or unreviewed entries explicitly; and
- preserve distinctions between concepts even when a language uses the same word for more than one concept.
