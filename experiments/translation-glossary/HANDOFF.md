# Glossary branch handoff

This file is the compact restart point for continuing the glossary work. Read this file first, then `PROCEDURE.md` and the latest end section of `WORKLOG.md`.

## Repository state

- Repository: `numero-uno-jpn/rStats.js`
- Work branch: `chatgpt/statistical-glossary`; last full content-audit tip before the final WORKLOG/HANDOFF refresh: `2870d4f7eed3c2ca6a3d8783e47b2614c0796c85`
- Base branch: `chatgpt/w147-c1`
- Last verified pre-batch tip: `4df73b4932258562984413c719ea3f82400344bb`; the current batch adds documentation-only commits after that checkpoint. Verify the live branch ref before the next write.
- At that checkpoint the branch was 148 commits ahead and 3 behind the base; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Do not merge or rebase without explicit authorization.
- The branch is documentation/reference-only. No pull request has been opened.
- Do not change runtime code, locale dictionaries, API translation JSON, generated files, or tests on this branch.

## Language policy (non-negotiable)

- English is the primary development and source language.
- The seven non-English library locales are peers: Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese.
- No non-English locale is a master, pivot, or intermediate translation.
- Collect each locale's existing value from its own source file. Never translate Japanese into another locale or use another non-English locale as a pivot.
- The Japanese API glossary is a Japanese documentation reference only; it does not define runtime language precedence.
- Existing locale values are evidence of current project usage, not proof of semantic correctness. Keep transcription status distinct from independent terminology review.

## Current glossary coverage

`docs/translation-glossary.json` is schema version 2.

- **225 concepts** total: 67 result-property labels and 158 statistical/model-output terms and procedure concepts.
- **47 source variants** are attached to 37 existing concepts. They preserve distinct exact English keys and locale values without duplicating concepts.
- Languages: English source + seven peer locales.
- Every concept has a definition, context, exact source metadata, eight non-empty language values, and review status `transcribed-not-independently-reviewed`.
- Every source variant has its own exact source key, context, and eight language values.
- Of the 241 `FormatLocale.terms` keys, 205 are represented by 158 primary concepts plus 47 source variants; **36 remain unselected**. Do not add the remaining keys mechanically.

### Recent terminology decision

`Kendall's coefficient of concordance Wt` is a source variant under `kendallConcordanceW`, not a separate agreement concept. The `Wt` label denotes the tie-corrected form; `W` denotes the uncorrected form. The variant context preserves that distinction. The seven locale values were transcribed independently from their own dictionary files.

## Manual validation status

- 225 unique concept IDs.
- 47 source variants.
- 272 primary/variant source records (225 concepts + 47 variants); one term-map key shares its display spelling with a label-map key.
- The Brunner-Munzel test statistic is a separate concept from the Brunner-Munzel test procedure and from its relative-effect estimate; its seven locale values were directly checked (7/7).
- The three TOST design/method phrases promoted in the latest review match their seven source dictionaries exactly (21/21 locale comparisons).
- 0 source mismatches and 0 placeholder mismatches in the manual checks.
- No duplicate concept IDs or duplicate keys within the same source map; no missing definitions/contexts.
- The seven `FormatLocale.terms` maps have identical 241-key sets.
- The seven non-English `FormatLocale.labels` maps have identical 715-key sets.
- Japanese API inventory: 27 JSON files, 12,201 records; no missing/empty English or Japanese values; one documented protected-token formatting exception.

**Important:** `experiments/translation-glossary/validate.mjs` has been written and statically reviewed, but has **not been executed in a repository checkout**. Do not claim that it passes. Run from the repository root when a checkout is available:

```sh
node experiments/translation-glossary/validate.mjs
```

It checks schema v2, exact locale source values, source variants, placeholder parity, locale dictionary key parity, API JSON en/ja fields, and protected-token parity. It allows only the documented API token exception for `MetaResult.studlab#summary`.

## Important terminology findings

- Network-meta-analysis `treatment` means an intervention/treatment arm. Keep it distinct from block-design `treatment` and `treatment contrasts`.
- Network-meta-analysis `TE` is a direct treatment-effect contrast, not necessarily a standardized effect size. Japanese 「効果量」 and Chinese 「效应量」 / Korean 「효과 크기」 may be misleading.
- Spectral `phase` means phase angle, not stage/step. Candidate terms: Japanese 「位相」, Chinese 「相位」, Korean 「위상」.
- `trend` and `remainder` have context-sensitive Japanese format labels; preserve the distinction between trend and residual components.
- ROC “Specificity test” fixes specificity and compares sensitivity; “Sensitivity test” fixes sensitivity and compares specificity. The Japanese API glossary explains the fixed coordinate explicitly.
- The exact source spelling `arctangh` is preserved in the locale key; the mathematical transformation is Fisher's `arctanh`.
- The Japanese API glossary retains unresolved specialist terminology flags for inactive components/treatments, treatment/TE, transition width, matched set, and other context-sensitive terms. See `JAPANESE-TERM-AUDIT.md`.

## Files to maintain

1. `docs/translation-glossary.json` — machine-readable concepts and exact translations.
2. `docs/translation-glossary.md` — language policy, provenance, scope, and usage.
3. `docs/ja/api-glossary.md` — Japanese API terminology reference.
4. `experiments/translation-glossary/PROCEDURE.md` — operational workflow and validation rules.
5. `experiments/translation-glossary/WORKLOG.md` — chronological findings; the final restart point is authoritative.
6. `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md` — all 241 term keys.
7. `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md` — label key asymmetries and fallback behavior.
8. `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md` — unresolved Japanese terminology evidence.
9. `experiments/translation-glossary/validate.mjs` — reproducible validator.

## Next actions

1. Review all 47 remaining source variants for semantic and contextual correctness, especially corrected/uncorrected, exact/asymptotic, and design-specific labels.
2. Review the 36 unselected `FormatLocale.terms` keys in actual result contexts; add only distinct statistical concepts or meaningful variants.
3. Continue the Japanese API glossary audit and cross-locale semantic review, recording evidence and candidate terms without changing runtime/API translations.
4. Run the validator only in a real repository checkout and record its actual output.
5. Refresh this handoff and the work log after each substantial batch.

## Quality and clean-room rules

- Exact transcription is not proof of translation correctness. Keep `transcribed-not-independently-reviewed` until real linguistic/statistical review is done.
- Definitions must describe the statistical concept, not merely restate the English label.
- State sample design, null hypothesis, assumptions, tie/correction method, and inferential target where they affect interpretation.
- Do not infer that rank tests are automatically tests of medians without the required distribution-shape/location-shift assumptions.
- Do not merge source phrases solely because translations look similar; preserve distinct phrases as source variants when they express the same concept in different result layouts.
- Use public documentation and papers for statistical definitions; do not read, copy, or rely on R/R-package/GPL implementation source.
- Do not make runtime/API translation changes in this branch.


## Latest selective-inventory increment

Four exact source phrases were added as variants of existing concepts:
- `median of x` → `median`
- `test statistic` → `statistic`
- `num df` → `numerator df`
- `denom df` → `denominator df`

Counts at that checkpoint: 219 concepts (67 labels + 152 primary terms), 45 source variants attached to 32 concepts; 197 of the 241 term keys were represented (152 + 45), and 44 remained unselected. The remaining 44 are intentionally not promoted without stronger call-site evidence.

The four new variants were checked against the seven locale dictionaries individually. The two df variants currently have exactly the same seven translated strings as their full-label host concepts; they are still useful to preserve the exact source-key inventory and label-specific provenance. The 45 variants have not all undergone an independent specialist-language review.



A final JSON recount confirmed that the 45 variants are attached to **32** concepts (not 31). The displayed overview, work log, and handoff now use the verified count. Concept, variant, and selected-key totals are unchanged.


## Latest coefficient-symbol increment

- `p` is a compact p-value source variant under `pValue` (all seven locale values explicitly mean p-value).
- `rho` is the Spearman rank-correlation coefficient symbol, represented as `spearmanRho`.
- `tau` is the Kendall rank-correlation coefficient symbol, represented as `kendallTau`.

Current totals: 221 concepts (67 labels + 154 primary terms), 46 variants attached to 33 concepts; 200 of 241 term keys covered; 41 remain unselected. Exact source values were checked in all seven locale dictionaries. The symbols `rho` and `tau` are identical across locales; definitions and context distinguish their statistical meanings.


## Latest cross-map key reconciliation

Five `FormatLocale.terms` keys share their exact wording and all seven locale translations with existing label concepts: `mean`, `correlation`, `variance`, `standard deviation`, and `statistic`. They are preserved as term-map source variants, not duplicate concepts. Current totals: 221 concepts (67 labels + 154 primary term concepts), 51 source variants attached to 37 concepts; 205 of 241 term keys covered; 36 remain unselected. Source records total 272 (221 primary + 51 variants); there are 271 distinct English display strings because the `statistic` term key shares its spelling with the label-map host. The five new variants passed 35 direct locale-to-host comparisons. The validator has not been executed in a repository checkout.


## Latest concept-boundary and variant-context audit

- The source phrases `One Sample TOST`, `Paired TOST`, and `Welch Two Sample TOST` were promoted from variants of `Two Sample TOST` to separate concepts. Their inferential targets/designs differ: a one-sample mean versus a reference, a paired mean difference, and two independent means under unequal variances. The remaining leading-space ` Two Sample TOST` key is explicitly the pooled-variance two-sample method label.
- The three promoted entries retain their exact source metadata and locale strings. Direct comparison against the seven locale dictionaries passed for all 21 values.
- Sixteen source-variant contexts were rewritten to state the relevant contrast direction, sample/design, exact-versus-approximate p-value method, or model/reference-distribution distinction. The generic boilerplate variant-context count is now zero.
- Current totals: 225 concepts (67 labels + 158 primary terms), 47 source variants attached to 37 concepts; 205 of 241 term keys represented (158 + 47), 36 unselected. The 272 source records and 271 distinct English display strings are unchanged.
- No runtime source, locale dictionary, API translation JSON, generated file, or test was changed. The validator remains unexecuted because this connector workflow does not provide a repository checkout.


### Brunner-Munzel test/statistic distinction

The exact result label `Brunner-Munzel Test Statistic` is now a separate concept (`brunnerMunzelStatistic`), not a variant of the test procedure. The test procedure's inferential target is the relative effect P(X<Y)+.5*P(X=Y), whereas the reported statistic is the studentized W statistic evaluated against a t reference distribution with Satterthwaite degrees of freedom. The separate `relativeEffect` concept already represents the estimate itself. The seven locale values for the statistic label were directly compared with their own dictionaries (7/7 matched).
