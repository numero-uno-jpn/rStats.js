# Glossary branch handoff

This file is the compact restart point for continuing the glossary work in a new conversation. Read this file first, then `PROCEDURE.md` and the latest end section of `WORKLOG.md`.

## Repository state

- Repository: `numero-uno-jpn/rStats.js`
- Work branch: `chatgpt/statistical-glossary`
- Base branch: `chatgpt/w147-c1`
- Branch is intentionally documentation-only.
- No pull request has been opened.
- Do not change runtime code, locale dictionaries, or `docs/ja/api/*.json` on this branch. Record proposed corrections in the glossary/audit files; runtime/API edits need separate authorization.
- Last recorded branch tip at the time this handoff was written: `79ffc786f9eb0c5857f8a89602347f06076accc3`. Refresh the branch HEAD before continuing if newer commits exist.

## Language policy (non-negotiable)

- English is the primary development and source language.
- The seven non-English library locales are peers: Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese.
- No non-English locale is a master, pivot, or intermediate translation.
- Collect each locale's existing value from its own source file. Never translate Japanese into another locale or use another non-English locale as a pivot.
- The Japanese API glossary is a Japanese documentation reference only; it does not define runtime language precedence.

## Current glossary coverage

`docs/translation-glossary.json` is schema version 2.

- **200 concepts** total:
  - 67 result-property labels;
  - 133 result terms, statistical test/procedure names, power/design labels, spectral terms, and forecast labels.
- **17 source variants** are attached to existing concepts, preserving distinct exact English keys and locale values without duplicating concepts.
- Languages: English source + seven peer locales.
- Every concept has a definition, context, exact source metadata, eight non-empty language values, and review status `transcribed-not-independently-reviewed`.
- Every source variant has its own exact source key, context, and eight language values.

### Source inventories

- `FORMAT-TERMS-INVENTORY.md`: all 241 English keys from `FormatLocale.terms`. Current coverage is 133 primary concept keys + 17 source variants = 150 keys; **91 keys remain unselected**. Remaining keys include low-value display/method variants and generic values; do not add them mechanically.
- `FORMAT-LABELS-INVENTORY.md`: English labels 698 keys; each non-English labels map 715 keys; union 724. All seven non-English label key sets are identical. Nine English-only keys correctly fall back through the English label map; 26 translation-only keys use the English property key as fallback. Seven generic translation-only keys were deliberately excluded from the concept glossary.

## Manual validation already performed

At the latest check:
- 200 unique concept IDs.
- 17 source variants.
- 217 exact source phrases checked against the locale dictionaries.
- 0 translation/source mismatches.
- 0 placeholder mismatches.
- 0 missing definitions or contexts.
- All eight language values present and non-empty for every concept and variant.
- No duplicate source keys among the selected concepts/variants.
- The seven `FormatLocale.terms` maps have identical 241-key sets.
- The seven non-English `FormatLocale.labels` maps have identical 715-key sets.

Important qualification: `experiments/translation-glossary/validate.mjs` has been written and statically reviewed, but has **not yet been executed in a repository checkout**. Do not claim the script passes until run.

Run from repository root:

```sh
node experiments/translation-glossary/validate.mjs
```

It checks schema v2, exact locale source values, source variants, placeholder parity, locale dictionary key parity, API JSON en/ja fields, and protected-token parity. It explicitly allows the one documented API token exception for `MetaResult.studlab#summary`; do not add further exceptions without source evidence.

## Important terminology findings

- `treatment` in network meta-analysis means an intervention/treatment arm. Japanese API prose mixes 「処理」 and 「治療」; the format term map uses 「処理」. Distinguish this from block-design `treatment` = 「処理」 and `treatment contrasts` = 「処理対比」.
- `TE` in network meta-analysis is a direct treatment-effect contrast, not necessarily a standardized effect size. The current Japanese format label 「効果量」 and Chinese 「效应量」 / Korean 「효과 크기」 may be misleading; API prose uses Japanese 「処理効果」. Candidate Japanese wording: 「治療効果」 or 「介入効果」.
- Spectral `phase` means phase angle, but Japanese 「段階」, Chinese 「阶段」, and Korean 「단계」 mean stage/step. Candidate terms: 「位相」, 「相位」, 「위상」.
- `trend` has Japanese format label 「傾向」 while API prose often uses 「トレンド」.
- `remainder` has Japanese format label 「残り」 while time-series API prose describes a residual component.
- Other context-sensitive labels (scale, frequency, rank, lower/upper) retain notes explaining their domain ambiguity.
- Japanese API glossary audit has source-backed notes for person-time, inactive component/treatments, transition width, matched set, training prefix, wave, network treatment, and treatment effect. See `JAPANESE-TERM-AUDIT.md`.

## Files to read / maintain

1. `docs/translation-glossary.json` — machine-readable concepts and exact translations.
2. `docs/translation-glossary.md` — language policy, provenance, scope, and usage.
3. `docs/ja/api-glossary.md` — Japanese API documentation terminology reference.
4. `experiments/translation-glossary/PROCEDURE.md` — complete step-by-step workflow and validation rules.
5. `experiments/translation-glossary/WORKLOG.md` — chronological findings; use the final “Current restart point” as authoritative.
6. `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md` — all 241 term keys.
7. `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md` — label key asymmetries, fallback behavior, deliberate exclusions.
8. `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md` — unresolved Japanese terminology evidence.
9. `experiments/translation-glossary/validate.mjs` — reproducible validator.

## Next actions

1. Run the validator in a repository checkout; fix defects in the validator rather than weakening checks.
2. Review the 200 concept definitions and 17 source variants, prioritizing TOST/equivalence, variance assumptions, rank-test interpretation, treatment/TE, and spectral terms.
3. Review the remaining 91 `FormatLocale.terms` keys selectively; prefer new concepts over near-duplicate test labels.
4. Continue the Japanese API glossary audit and cross-locale semantic review, recording evidence and candidate terms without changing runtime/API translations.
5. Update this handoff's branch tip and the final worklog restart point after each substantial batch.

## Quality rules

- Exact transcription is not proof of translation correctness. Keep `transcribed-not-independently-reviewed` until a real linguistic/statistical review is done.
- Definitions must describe the statistical concept, not merely restate the English label.
- State sample design, null hypothesis, assumptions, and method distinctions where they affect interpretation.
- Do not infer that rank tests are automatically tests of medians without the required distribution-shape/location-shift assumptions.
- Do not merge source phrases solely because their translations look similar; preserve distinct phrases as source variants when they express the same concept in different result layouts.
- Do not make runtime/API translation changes in this branch.
