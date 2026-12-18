# Statistical translation glossary

## Purpose and governing design

This glossary is an audit and terminology-reference layer, not a runtime master dictionary. It records the statistical concepts behind existing format labels and terms, their source locations, and the exact translations already present in each locale.

The project uses selective commonality rather than a unified runtime dictionary. Share concept definitions and useful validation rules where that reduces duplication; preserve feature-specific translation structures where they make maintenance easier. In particular, do not flatten the distinct fallback behavior of FormatLocale labels, terms, messages, warning catalogues, report messages, and API documentation. See the [multilingual foundation design](../experiments/translation-glossary/I18N-FOUNDATION-DESIGN.ja.md) and [architecture audit](../experiments/translation-glossary/I18N-ARCHITECTURE-AUDIT.ja.md) before proposing implementation changes.

## Current scope

[`translation-glossary.json`](translation-glossary.json) is schema version 2 and currently contains:

- **248 concepts**: 82 result-property label concepts and 166 statistical/model-output term concepts.
- **49 exact source variants**, attached to existing concepts where different result layouts or methods use distinct English keys.
- **26 deliberately unselected FormatLocale.terms keys** for which a reusable statistical concept has not yet been established.
- **8 language values** per selected concept and variant: English source text plus Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese.

The 241 `FormatLocale.terms` keys are accounted for as 166 primary concepts + 49 source variants + 26 unselected keys. The seven non-English dictionaries each have 241 term keys and 715 label keys.

The glossary includes result-property labels, statistical estimates and effect measures, test statistics and procedures, model/result-family names, power/design labels, distribution/link-function names, and time-series terms. It does not attempt to turn every generic option value, data-type descriptor, explanatory note, or diagnostic message into a statistical concept.

## Language and provenance policy

English is the development and source language. The seven non-English locales are equal-status peers; no non-English language is a master or pivot. Each translation is copied from its own source dictionary and compared directly with the shared English concept definition. Never translate French, German, Spanish, Chinese, Korean, or Portuguese through Japanese (or through another locale).

Existing locale strings are evidence of current project usage, not proof of semantic correctness. Every entry remains marked `transcribed-not-independently-reviewed`. Do not promote this status without independent linguistic and statistical review. When a translation appears misleading, preserve the current value in the glossary and record a candidate correction with source evidence separately; do not silently change runtime dictionaries on this branch.

The Japanese API-reference glossary at [`docs/ja/api-glossary.md`](ja/api-glossary.md) is a Japanese documentation reference. It does not define runtime locale precedence or serve as a pivot for other languages.

## Using the glossary

1. Read the definition and context before reusing a translated label. Short display strings can be ambiguous outside their result family.
2. Preserve distinctions that affect interpretation: estimand, direction of contrast, null hypothesis, sample design, assumptions, correction method, exact versus asymptotic inference, and interval construction.
3. Do not merge concepts because their translations look similar. Preserve distinct source variants when they represent different methods, designs, alternatives, or result layouts.
4. For every proposed correction, identify the exact source key, producer/result field, current values in all locales, and the statistical or linguistic rationale.
5. Do not change locale dictionaries, API translation JSON, runtime code, generated files, or tests as a side effect of glossary work. Runtime changes require a separately scoped proposal.

The same English display text does not guarantee the same concept: `frequency` is a count of occurrences while `freq` is a spectral-frequency coordinate; `varCorr` is a random-effects variance/correlation structure while `ranef` is a set of group-level conditional estimates. The `studlab` field is a list of study labels, not a study count. `fixef` contains fixed-effect coefficient estimates, distinct from the random-effects fields. Keep these as separate glossary concepts and review their locale values in their own result contexts.

## Validation status and limitations

A static source comparison recorded in [`DATASET-COVERAGE-VALIDATION.md`](../experiments/translation-glossary/DATASET-COVERAGE-VALIDATION.md) found no missing selected translations and no mismatches between the glossary values and the seven source dictionaries. This verifies transcription fidelity only. It does not establish semantic correctness, idiomatic language, native-speaker approval, or runtime behavior.

The reproducible validator is [`validate.mjs`](../experiments/translation-glossary/validate.mjs). It has been reviewed statically but has not been executed in a real repository checkout. Do not claim that it or the TypeScript/test suites pass until they have actually been run.

## Audit references

- [Continuation procedure](../experiments/translation-glossary/PROCEDURE.md)
- [Current handoff](../experiments/translation-glossary/HANDOFF.md)
- [Work log](../experiments/translation-glossary/WORKLOG.md)
- [Format term inventory](../experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md)
- [Format label inventory](../experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md)
- [Source-variant semantic review](../experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md)
- [Statistical definition audit](../experiments/translation-glossary/SEMANTIC-DEFINITION-AUDIT.md)
- [Translation review candidates](../experiments/translation-glossary/TRANSLATION-REVIEW-CANDIDATES.md)
- [Source metadata audit](../experiments/translation-glossary/SOURCE-METADATA-AUDIT.md)
- [Unselected-term audit](../experiments/translation-glossary/UNSELECTED-TERM-AUDIT.md)
- [Japanese API terminology audit](../experiments/translation-glossary/JAPANESE-TERM-AUDIT.md)
- [Network-meta-analysis terminology audit](../experiments/translation-glossary/NETWORK-META-TERMINOLOGY-AUDIT.md)
- [Potential AliasResult label gap](../experiments/translation-glossary/FORMAT-LABEL-GAP-ALIAS-COMPLETE.md)
