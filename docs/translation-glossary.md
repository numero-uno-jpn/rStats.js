# Statistical translation glossary

This reference starts from translations that are already present in rStats.js. It supports future translations and terminology audits. It follows the project's language policy: English is the primary development and source language; Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese are equal-status library locales. No non-English locale is the master translation, and the Japanese documentation glossary does not make Japanese the preferred runtime language.

## Sources and scope

- [`translation-glossary.json`](translation-glossary.json) contains 48 selected statistical and model-output concepts. Each entry records the English source label and the existing translations in all seven non-English locales. English is included as the source-language term, not as a claim that its runtime locale has higher status.
- The English labels come from `src/format/locale.ts`; the translations come from `src/format/ja.ts`, `fr.ts`, `de.ts`, `es.ts`, `zh.ts`, `ko.ts`, and `pt.ts`.
- These are actual `format()` / `print()` result-display strings, not translations generated for this glossary. The JSON records the source path and key for each entry.
- The Japanese API-reference glossary remains [`docs/ja/api-glossary.md`](ja/api-glossary.md). It is the more detailed Japanese reference for `docs/ja/api/*.json`; this multilingual file complements it rather than replacing it. In the current branch, 16 API translation files were checked directly (distributions, hypothesis-tests, regression, linear-algebra, time-series, smoothing, descriptive-statistics, multivariate-analysis, causal-inference, plot-data, mixed-models, special-functions, numerical-methods, meta-analysis, survival-analysis, and estimated-marginal-means): 9,346 source entries in total, with a Japanese translation present for every entry. This is a verified subset, not a claim that every API area has been inventoried.

## How to use the entries

1. Treat each existing locale translation as evidence of current usage, not automatic proof of correctness. All seven non-English locales have equal standing; none is the pivot language for the others.
2. Read the definition and context before reusing a translation. A short display label may be ambiguous outside its result layout.
3. Keep concept distinctions explicit. For example, *standard error* and *standard deviation* are different; *rank* in a rank test is not the same concept as matrix rank; and *scale* as a measurement scale is not necessarily a distribution's scale parameter.
4. When a preferred translation is selected or changed, record the rationale and the relevant source location. If two translations are both valid in different contexts, keep separate entries or add a context note rather than forcing a single translation.
5. Do not change locale dictionaries as a side effect of glossary work. Translation changes should be proposed separately and reviewed against the affected output.

## Review status

The JSON entries are marked `transcribed-not-independently-reviewed`. They were extracted from the repository's existing locale dictionaries, but this first set has not yet had a full terminology review by language and statistical domain. In particular, context-sensitive labels such as `observed`, `expected`, `scale`, and `rank` need to be interpreted in their source result layouts.

The initial multilingual set is deliberately limited to shared result labels. The Japanese API glossary records choices made for the Japanese documentation and is useful evidence for Japanese usage, but it is not the authority for the other six non-English locales or for runtime-language precedence. For every language, record the established translation from that language's own repository source. Compare all seven translations against the same concept definition and context; do not route translations through Japanese. Do not invent translations where the repository has none. The next expansion should map API concepts and domain-specific result names to real locale entries, retaining source text, context, and a definition for each concept.

## Updating

When adding an entry to `translation-glossary.json`:

- use a stable `id` based on the concept, not on one language's spelling;
- include the exact English source text, the source file and key, and a concise definition;
- copy each locale's translation from its own existing repository source verbatim before proposing edits;
- compare each of the seven non-English translations directly with the shared concept definition and English source, never by translating through Japanese or another intermediate locale;
- mark uncertain or unreviewed entries explicitly; and
- preserve distinctions between concepts even when a language uses the same word for more than one concept.
