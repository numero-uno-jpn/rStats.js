# Glossary branch handoff

## Current repository state

- Repository: `numero-uno-jpn/rStats.js`
- Working branch: `chatgpt/statistical-glossary`
- Last verified work HEAD before this handoff refresh: `1de053870c1a6438b1177c90db115d94bfdf49ba`; this handoff refresh itself will be a subsequent commit. Recheck the live branch ref before writing.
- Last verified base comparison before this handoff refresh: 348 commits ahead / 3 behind `chatgpt/w147-c1`; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`.
- No merge, rebase, or pull request.
- This branch is a terminology/reference branch. Do not change runtime source, locale dictionaries, API translation JSON, generated files, or tests here.
- Recheck the live branch ref and compare it with the base before every write.

## Governing language and architecture policy

- English is the development and source language.
- Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese are equal-status peer locales. Never translate one locale through another.
- Existing locale strings are faithfully transcribed evidence, not proof of semantic correctness.
- Keep `reviewStatus: "transcribed-not-independently-reviewed"` until genuine independent linguistic/statistical review has occurred.
- The glossary is an audit/reference layer, not a runtime source of truth.
- Prefer selective commonality. Do not unify FormatLocale, warning, report, and API translation systems merely for centralization. Preserve partial custom FormatLocale dictionaries and their existing fallback behavior.
- Read `I18N-FOUNDATION-DESIGN.ja.md` and `I18N-ARCHITECTURE-AUDIT.ja.md` before proposing any architecture/runtime change.

## Current dataset

`docs/translation-glossary.json` is schema version 2.

- 233 concepts: 67 result-property labels and 166 statistical/model-output terms.
- 49 exact source variants, attached to existing concepts.
- 241 total `FormatLocale.terms` keys: 166 primary concepts + 49 variants + 26 deliberately unselected keys.
- All 8 language values are populated for each selected concept and variant.
- All 233 primary entries and 49 variants have all seven exact non-English translation source paths.
- A fresh structural recount found no duplicate IDs/term keys, no primary/variant overlap, and no missing definitions, contexts, language values, or source paths.
- All selected source keys and locale values were statically compared with their source dictionaries in the previous coverage pass: 0 missing values and 0 mismatches.
- The seven non-English format dictionaries each contain 241 term keys and 715 label keys.
- All records remain transcribed, not independently reviewed.

Do not treat the static source comparison as semantic review, runtime verification, or a successful execution of `validate.mjs`.

## Latest semantic corrections

The latest source-grounded audits corrected or clarified:
- `relativeEffect`: the source formula `P(X < Y) + 0.5 P(X = Y)` means Y exceeds X, plus half the tie probability; the previous prose reversed the inequality.
- `meanDifference` and `aucDifference`: the sign/order is explicit (x minus y; roc1 minus roc2).
- confidence interval/level, standard error/deviation, residual standard error, odds ratio, event rate, and rate ratio: definitions now distinguish coverage, sampling uncertainty, data dispersion, odds, exposure, and numerator/denominator order.
- `pseudomedian`: defined through the median of Walsh averages used by the signed-rank implementation.

The locale strings, source code, and tests were not changed. Recent audits also clarified rank-biserial/Hodges-Lehmann estimands, model-summary quantities, GLM family variance functions, and the Wilcoxon rank-sum location estimate (median of pairwise x-y differences). See `SEMANTIC-DEFINITION-AUDIT.md` and the latest WORKLOG entries.

## Important open findings

1. Trace the last three unselected keys `categorical`, `numeric`, and `interpolate` through actual producers and formatter paths. Keep them unselected unless a real user-facing result-term producer is demonstrated.
2. Reproduce the possible `AliasResult.complete` label gap in a real checkout; inspect `partial` at the same time. Do not fix runtime code on this branch.
3. Continue semantic audits in small, evidence-based batches. Prioritize statistical distinctions that can change interpretation: effect direction, estimand, null hypothesis, sampling design, assumptions, exact/asymptotic methods, and interval construction.
4. Review current translations as candidate terminology only. Record evidence and proposed corrections separately; do not silently alter locale values or claim native-speaker approval.
5. Classify all schema/source metadata patterns before hardening `validate.mjs`. Do not add speculative validation rules.
6. Obtain a real repository checkout before claiming that the validator, TypeScript compiler, or test suite has run successfully.

## Key reference files

- `docs/translation-glossary.json`, `docs/translation-glossary.md`
- `docs/ja/api-glossary.md`
- `experiments/translation-glossary/PROCEDURE.md`
- `experiments/translation-glossary/WORKLOG.md`
- `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md`
- `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md`
- `experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md`
- `experiments/translation-glossary/SEMANTIC-DEFINITION-AUDIT.md`
- `experiments/translation-glossary/TRANSLATION-REVIEW-CANDIDATES.md`
- `experiments/translation-glossary/SOURCE-METADATA-AUDIT.md`
- `experiments/translation-glossary/UNSELECTED-TERM-AUDIT.md`
- `experiments/translation-glossary/DATASET-COVERAGE-VALIDATION.md`
- `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md`
- `experiments/translation-glossary/NETWORK-META-TERMINOLOGY-AUDIT.md`
- `experiments/translation-glossary/FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`
- `experiments/translation-glossary/validate.mjs`

## Next working sequence

1. Continue the three unresolved term producer traces.
2. Audit high-risk definitions and variant contexts against the implementation and independent statistical references, recording exact evidence.
3. Continue language-specific semantic review without pivot translations or unsupported status promotion.
4. Reconcile coverage/inventory counts whenever the dataset changes.
5. Append the WORKLOG and refresh this handoff after each substantial batch.
