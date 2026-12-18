# Translation glossary: continuation procedure

Read this document and `experiments/translation-glossary/HANDOFF.md` before continuing work in a fresh conversation. Recheck the live branch tip before every write.

## 1. Repository, branch, and scope

- Repository: `numero-uno-jpn/rStats.js`
- Working branch: `chatgpt/statistical-glossary`
- Comparison/base branch: `chatgpt/w147-c1`
- Do not work on the base/default branch or unrelated branches.
- Do not open a pull request unless the repository owner explicitly asks.
- This branch is a glossary, terminology-reference, and audit project.

Permitted changes:
- `docs/translation-glossary.json`
- `docs/translation-glossary.md`
- `docs/ja/api-glossary.md` (Japanese API documentation terminology only)
- `experiments/translation-glossary/**` (inventories, audits, work logs, handoff, validation aids)

Do not change runtime implementation, locale dictionaries, API translation JSON, generated files, or tests on this branch. If a product translation defect is found, document it with source evidence and keep any runtime translation change for a separately scoped, explicitly authorized task.

## 2. Non-negotiable language and architecture policy

- English is the development and source language.
- Japanese (`ja`), French (`fr`), German (`de`), Spanish (`es`), Simplified Chinese (`zhHans`), Korean (`ko`), and Brazilian Portuguese (`ptBR`) are equal-status peer locales.
- No non-English locale is a master, pivot, or intermediate language for another.
- Retrieve every locale's current translation directly from its own source file. Compare it with the same English concept definition.
- Existing translations are evidence of current project usage, not proof of semantic correctness.
- Keep `reviewStatus: "transcribed-not-independently-reviewed"` until genuine independent linguistic/statistical review occurs.
- Never fabricate a translation or silently replace established runtime wording during glossary work.

The owner explicitly rejects excessive centralization that makes translation editing less usable. The glossary is an audit/reference layer, not a runtime master dictionary. Preserve feature-specific translation structures and fallback behavior. Before proposing any architecture/runtime change, read:
- `I18N-FOUNDATION-DESIGN.ja.md`
- `I18N-ARCHITECTURE-AUDIT.ja.md`

Any architecture proposal must identify the concrete maintenance/correctness problem, affected dependency path, evidence of improved translation editing, public API/fallback/placeholder compatibility, focused tests, and rollback strategy. Do not perform mass dictionary moves or broad runtime refactors in this branch.

## 3. Current glossary dataset

`docs/translation-glossary.json` is schema version 2 and currently contains:

| Dataset element | Count |
|---|---:|
| Total concepts | 248 |
| Result-property label concepts | 82 |
| Statistical/model-output term concepts | 166 |
| Exact source variants | 49 |
| Selected term keys (166 primary + 49 variants) | 215 |
| Deliberately unselected `FormatLocale.terms` keys | 26 |
| Total `FormatLocale.terms` keys | 241 |

The 82 label concepts comprise 63 explicit English `FormatLocale.labels` values and 19 selected identity-fallback label keys. The seven non-English label dictionaries each contain 715 keys; the English label dictionary contains 698. There are 9 English-only keys and 26 keys present in all seven non-English dictionaries but absent from English. Do not infer omissions solely from these asymmetries.

All 248 primary entries and all 49 variants have:
- an exact source path in `src/format/locale.ts`;
- complete eight-language translation maps;
- all seven non-English translation source paths;
- a non-empty statistical definition and context.

All entries remain transcription-only, not independently reviewed. The term-key accounting is exact: 166 primary + 49 variants + 26 unselected = 241.

## 4. Source and fallback semantics

### FormatLocale.terms

- English term strings are dictionary keys.
- The English locale's `terms` map is empty and uses identity fallback.
- Each non-English locale contains the corresponding English keys with its own translated values.
- Preserve exact keys and source variants, including punctuation, capitalization, placeholders, and intentional leading spaces.
- Different source keys may be lexical variants, but they may also represent different methods, estimands, designs, alternatives, or result layouts. Do not merge them merely because translations look similar.

### FormatLocale.labels

- Labels are result-object property names; terms are scalar string values. These are separate maps and can use the same English spelling for different concepts.
- The labels map can also contain different property keys with the same English display text but different meanings. For example, `frequency` is an occurrence count while `freq` is a spectral-frequency coordinate; keep these as separate concepts. Likewise, `varCorr` is a random-effects variance/correlation structure while `ranef` is the group-level conditional modes/estimates; their English display text is the same, but the statistical objects differ. The `studlab` property is a list of study labels/identifiers, not a count of studies. The `fixef` field contains fixed-effect coefficients, distinct from the `varCorr` covariance structure and `ranef` group-level estimates.
- The generic formatter resolves object property names through labels and scalar strings through terms.
- English-only keys may fall back to their English spelling; translation-only keys may fall back to the raw property name if no English label exists.
- Inspect `src/format/render.ts`, result producers, and API property descriptions before classifying a missing translation as a defect.
- The current glossary has 19 selected identity-fallback label concepts. Generic translation-only keys without stable statistical meaning remain excluded.

## 5. Statistical and translation review workflow

For every definition or terminology candidate:

1. Identify the exact source key and the built-in result producer/field, if any.
2. Read the relevant implementation, API type/docstring, and formatter path.
3. Determine the statistical target: estimand, effect direction, null hypothesis, design, assumptions, sampling unit, and method.
4. Distinguish estimate, test statistic, p-value, interval, model family, and option value.
5. Preserve the current locale values exactly in the glossary.
6. If a translation seems misleading, record the current value, evidence, and a candidate correction in a separate review report. Do not silently change locale dictionaries.
7. Keep uncertainty explicit. Do not mark entries independently reviewed based on plausible English definitions or exact source matching alone.

Prioritize distinctions that can reverse interpretation:
- first versus second group/curve and signed contrast direction;
- odds ratio, risk ratio, rate ratio, variance ratio, and scale ratio;
- standard deviation versus standard error;
- confidence interval versus confidence level;
- median, pseudomedian, and Hodges-Lehmann median of pairwise differences;
- rank-based relative effects and their sign conventions;
- exact, mid-p, asymptotic, bootstrap, and permutation inference;
- equivalence versus failure to reject a null hypothesis;
- level versus trend stationarity;
- paired versus unpaired ROC curves and AUC versus curve-shape comparisons.

## 6. Current audit findings and review flags

Read the reports before re-auditing these topics:

- `SEMANTIC-DEFINITION-AUDIT.md`: source-grounded corrections/refinements for relative effect, ordered mean/AUC/proportion contrasts, confidence interval/level, standard error/deviation, odds/rate/variance/scale ratios, pseudomedian, rank-biserial correlation, Hodges-Lehmann location estimates, GLM families, core model-summary quantities, Mauchly and GG/HF repeated-measures corrections, Satterthwaite degrees of freedom, model ANOVA comparisons, regression residuals/influence measures, GLM analysis of deviance, test-statistic/estimate distinctions, sample skewness/kurtosis estimator types, and descriptive mode/intercept/slope semantics.
- `TRANSLATION-REVIEW-CANDIDATES.md`: spectral phase, upper one-sided binomial interval option, network-meta-analysis TE, BlandAltmanLeh package method, complete linkage, trend, and remainder translations.
- `SOURCE-VARIANT-REVIEW.md`: all 49 exact variants and their method/design distinctions.
- `UNSELECTED-TERM-AUDIT.md`: the 26 deliberately unselected term keys, including focused rechecks of `categorical`, `numeric`, and `interpolate`.
- `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`: possible untranslated `AliasResult.complete` property label; reproduce in a real checkout and inspect `partial` before proposing any runtime change.
- `NETWORK-META-TERMINOLOGY-AUDIT.md`: treatment/intervention wording and the interpretation of TE.
- `JAPANESE-TERM-AUDIT.md`: Japanese API terminology conflicts and candidates.

The Japanese API docs mix 「処理」 and 「治療」 for network-meta-analysis treatment. TE is a direct pairwise treatment-effect contrast (e.g. log OR, log RR, risk difference, or mean difference), not a generic standardized effect size. Preserve current runtime translations pending a coordinated review.

## 7. Inventory and validation status

- `FORMAT-TERMS-INVENTORY.md` accounts for all 241 term keys.
- `FORMAT-LABELS-INVENTORY.md` records the label key-set asymmetry and selected/unselected fallback cases.
- `SOURCE-METADATA-AUDIT.md` classifies all current source metadata patterns and lists validator hardening candidates.
- `DATASET-COVERAGE-VALIDATION.md` records the static comparison of selected glossary translations with the seven non-English dictionaries: 0 missing values and 0 source-value mismatches.
- A fresh custom structural recount found 248 entries, 166 primary terms, 82 labels, 49 variants, 215 selected term keys, and 26 unselected keys, with no duplicate IDs/term keys, no primary/variant overlap, and no missing definitions, contexts, language values, or locale source paths.

These checks are not equivalent:
- Static source comparison verifies transcription fidelity, not translation quality.
- The custom structural recount is not the repository validator.
- `experiments/translation-glossary/validate.mjs` has been inspected but **has not been executed in a real repository checkout**.
- TypeScript, runtime tests, and project CI have not been claimed as passing.

Validator hardening candidates are documented in `SOURCE-METADATA-AUDIT.md`: require source paths/kinds, validate displayText relationships, exact locale key sets, unique primary/variant term keys, valid review statuses, and protected-token parity for glossary translations. Do not modify the validator until a real checkout is available and the changes can be run and tested.

## 8. Japanese API glossary and inventory

The Japanese API glossary is a documentation reference for Japanese maintainers/users; it does not make Japanese a runtime pivot. Continue checking:
- exact API symbol/parameter/result context;
- English/Japanese records by stable keys/IDs;
- statistical distinctions behind polysemous English words (rank, scale, treatment, wave, transition);
- conflicting usages and confidence.

The previous API inventory records a verified subset of 16 JSON files (9,346 entries, no missing Japanese translations), not a complete inventory. Recheck all counts against the current branch before relying on them. Do not treat a previously checked subset as complete.

## 9. Operational workflow for each continuation

1. Read this procedure, `HANDOFF.md`, and the latest `WORKLOG.md`.
2. Fetch the live branch ref and compare with `chatgpt/w147-c1`.
3. Inspect relevant source files and current glossary/audit records before writing.
4. Make a coherent, reviewable batch; do not overwrite concurrent owner changes.
5. Parse JSON strictly and perform a custom structural recount after data changes.
6. Compare all displayed translations against their exact source files when values change.
7. Review the diff and ensure only permitted documentation/glossary files changed.
8. Append the WORKLOG with exact evidence, changes, limits, and unresolved work.
9. Refresh HANDOFF and compare branch/base after commits.
10. Report meaningful progress occasionally; do not claim tests or independent reviews that did not occur.

Do not run unrelated or expensive CI for documentation-only changes. The owner prefers autonomous progress with fewer unnecessary questions, but do not guess when a source interpretation is genuinely unresolved.

## 10. Immediate next actions

1. Continue the semantic definition audit across the remaining model families and design-specific tests; prioritize definitions whose interpretation depends on conditioning, sampling unit, null parameter, or contrast direction.
2. Review every high-priority item in `TRANSLATION-REVIEW-CANDIDATES.md` against its source producer and each locale independently. Keep candidate corrections separate from current locale values until qualified language/statistical review is obtained.
3. Preserve the 26 unselected term keys unless new concrete built-in producer/render-path evidence appears. The focused recheck of `categorical`, `numeric`, and `interpolate` found no such producer; do not re-audit them mechanically.
4. Reproduce both `AliasResult.complete` and `AliasResult.partial` label gaps in a real checkout using the fixture guidance in `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md`. Do not change runtime code in this branch.
5. Execute `validate.mjs` and any relevant focused tests in a real checkout. If a checkout cannot be obtained, report that limitation explicitly; never infer success from static checks.
6. Keep all audit counts and this procedure synchronized with the current dataset.
