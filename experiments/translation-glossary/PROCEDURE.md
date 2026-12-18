# Translation glossary: continuation procedure

This document is the operational handoff for continuing the glossary work in a fresh ChatGPT conversation. Read it before making any changes.

## 1. Repository and branch

- Repository: `numero-uno-jpn/rStats.js`
- Working branch: `chatgpt/statistical-glossary`
- Comparison/base branch: `chatgpt/w147-c1`
- Never work directly on the base branch, the default branch, or unrelated work branches.
- Do not open a pull request unless the repository owner explicitly asks.
- Commit completed, reviewable increments to the working branch. Update the work log in the same increment.
- Before writing, inspect the current branch tip and compare it with the base; never assume a SHA from an earlier conversation is still current.

## 2. Non-negotiable language policy

- English is the primary development language and source language.
- The library's seven non-English locales are equal-status peers: Japanese (`ja`), French (`fr`), German (`de`), Spanish (`es`), Simplified Chinese (`zhHans`), Korean (`ko`), and Brazilian Portuguese (`ptBR`).
- No non-English locale is a master, pivot, or intermediate language for another.
- Japanese API documentation exists for Japanese maintainers/users. This does not confer runtime-locale priority on Japanese.
- Collect each locale's existing translation from its own repository source. Compare each translation directly with the shared concept definition and English source; never translate one locale through another.
- Existing translations are evidence of current project usage, not proof of semantic correctness. Keep transcription status distinct from independently reviewed terminology.
- Never fabricate a translation or silently replace established runtime wording during glossary work.

## 3. Scope boundaries

This branch is a terminology-reference and audit project. Unless the owner gives a new explicit instruction, modify only:
- `docs/translation-glossary.json`
- `docs/translation-glossary.md`
- `docs/ja/api-glossary.md` (Japanese API documentation terminology only)
- `experiments/translation-glossary/**` (work logs, inventories, audit reports, validation aids)

Do not modify runtime implementation, locale dictionaries, API translation JSON, generated files, or tests as a side effect. If an actual product translation defect is discovered, document it separately with source evidence and request/await authorization before changing runtime translations.

## 4. Required continuation workflow

### Step A — Re-establish state
1. Read this procedure and `experiments/translation-glossary/WORKLOG.md`.
2. Fetch the current branch tip and compare `chatgpt/statistical-glossary` against `chatgpt/w147-c1`.
3. Inspect the current contents of all glossary files and any audit/inventory artifacts.
4. Check for changes already made by the repository owner or another contributor. Do not overwrite them.
5. Record the exact current SHA in the work log before continuing.

### Step B — Inventory all Japanese API translation files
1. List the complete contents of `docs/ja/api/` on the working branch.
2. Exclude non-JSON guidance files from translation-entry counts, but record them in the inventory.
3. For every JSON file, parse the complete JSON and identify the schema and every translatable description/label field.
4. Count entries and report missing, empty, or suspiciously untranslated Japanese values separately. Do not assume a field name or schema without inspecting the file.
5. Compare English and Japanese records by stable keys/IDs, not array position unless the schema guarantees position identity.
6. Record file-level totals and the overall total. Clearly distinguish complete inventory from a previously checked subset.
7. Keep large file retrieval bounded and systematic; if a tool truncates content, fetch the file through a method that returns the complete content before drawing conclusions.

### Step C — Audit the Japanese API glossary
1. Read `docs/ja/api-glossary.md` in full, including every section and every item marked `要確認`.
2. For each candidate term, locate real usage in `docs/ja/api/*.json` and its English counterpart.
3. Check context at the API symbol/parameter/result level. A string match alone is insufficient where a term is polysemous.
4. Distinguish concepts that share an English spelling but differ by statistical domain (e.g. rank, scale, treatment, wave, transition).
5. Record evidence paths and keys, conflicting usages, recommended Japanese wording, and confidence. Retain `要確認` where evidence does not settle the terminology.
6. Do not claim independent specialist review when only repository usage has been inspected.

### Step D — Expand the multilingual concept glossary
1. Prioritize reusable concepts that occur across multiple API areas or are important statistical terms, not every incidental word.
2. For every proposed entry, record a stable concept-based ID, English source term, concise definition, statistical domain, context, and exact source path/key.
3. Retrieve each of the seven non-English translations independently from its own source file. Preserve exact strings and identify missing locale coverage honestly.
4. Compare all seven translations against the same concept definition and English source. Do not use Japanese as the pivot.
5. Separate observed translations, reviewed preferred terms, alternatives, and unresolved conflicts in the data model.
6. Avoid duplicate concept entries. If the same English term represents different concepts, create distinct IDs and explain the distinction.
7. Add only evidence-supported entries. Do not inflate the glossary with low-value generic vocabulary.

### Step E — Quality and consistency checks
Before each commit:
- Parse JSON strictly; ensure valid UTF-8 and stable formatting.
- Check unique IDs, required fields, valid locale codes, non-empty definitions, and source references.
- Verify every copied locale string against the exact source file/key.
- Check that all seven locales are represented or explicitly marked unavailable; never silently omit a language.
- Check for duplicate concepts, inconsistent domain labels, contradictory definitions, and unsupported claims.
- Check Markdown links, headings, and consistency with the JSON data.
- Review the diff to ensure only permitted files changed.
- Re-read the changed content as a human reviewer; mechanical validity alone is not completion.
- Do not run unrelated or expensive CI for documentation-only changes. Run a focused validator if one exists or can be added within the permitted scope.

### Step F — Commit and preserve handoff
1. Commit coherent increments rather than one enormous unreviewable change.
2. Update `WORKLOG.md` with completed work, exact counts, evidence, decisions, unresolved questions, validation results, and the new HEAD SHA.
3. Update the “Next actions / exact restart point” section so a new conversation can continue without reconstructing history.
4. Compare the branch to `chatgpt/w147-c1` after commits and confirm no unexpected files or behind commits.
5. Report meaningful progress occasionally, not after every tool call. Report the exact branch HEAD SHA when a commit boundary is reached.

## 5. Quality bar

Do not declare the glossary complete merely because:
- the JSON parses;
- translations match current locale dictionaries;
- an arbitrary initial number of terms has been collected; or
- all current `要確認` labels have been removed.

Completion requires comprehensive inventory, concept-level definitions, source traceability, domain-aware distinctions, consistent seven-locale coverage, explicit uncertainty, reproducible validation, and a usable handoff. If a term cannot be resolved from repository evidence, preserve that uncertainty instead of guessing.

## 6. Current known baseline (must be re-verified)

The previous work log records 48 initial shared result-display concepts transcribed from:
- English: `src/format/locale.ts`
- Japanese: `src/format/ja.ts`
- French: `src/format/fr.ts`
- German: `src/format/de.ts`
- Spanish: `src/format/es.ts`
- Simplified Chinese: `src/format/zh.ts`
- Korean: `src/format/ko.ts`
- Brazilian Portuguese: `src/format/pt.ts`

The previous work log also records a verified subset of 16 API JSON files (9,346 entries, no missing Japanese translations). This is not a complete inventory. Re-check all counts against the current branch before relying on them.

## 7. Immediate next actions

1. Run `node experiments/translation-glossary/validate.mjs` from the repository root. The script has been reviewed but not yet executed in a repository checkout; record the actual output and fix any script defects.
2. Continue the statistical precision review across test/procedure and power/design concepts, especially rank-test interpretation, ROC comparisons, stationarity null hypotheses, funnel-plot diagnostics, and design-specific equivalence procedures.
3. Continue the remaining 33 `FormatLocale.terms` keys selectively; prioritize distinct concepts and avoid adding near-duplicate method labels without contextual justification.
4. Continue tracing any unselected property labels only when they represent stable statistical concepts. The 7 generic translation-only keys have been deliberately excluded; the 9 English-only keys correctly fall back through the English label dictionary.
5. Audit the 224 entries for translation semantics and cross-locale consistency, with particular attention to spectral phase, treatment terminology, trend, remainder, and context-sensitive scale/rank/frequency.
6. Continue the Japanese API glossary audit, keeping API translation JSON and runtime locale dictionaries unchanged on this branch.
7. Update `WORKLOG.md` with each completed review batch and a precise restart point.


## 8. Result terminology dictionary workflow

The repository also has `FormatLocale.terms`, separate from the `labels` map:
- English source strings are the dictionary keys themselves.
- The English locale has an empty `terms` map and uses identity fallback.
- Each of the seven non-English locale files contains translations under the same English keys.
- Current inventory: `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md` records all 241 English keys and confirms that the seven non-English dictionaries have identical key sets.
- When adding one of these terms, copy the exact value independently from all seven locale files. Record the exact English key and all seven source paths in `source.translationKey` / `source.translationPaths`. Do not designate `ja.ts` as a master source.
- The current glossary contains 160 primary `terms` concepts and 67 `labels` concepts (227 total), with 49 exact source variants attached to existing concepts. Of the 241 `FormatLocale.terms` keys, 209 are represented and 32 remain unselected. The remaining keys include test names, method labels, model families, messages, and near-synonyms. Review call sites and statistical context before adding them.
- Keep exact transcription distinct from linguistic/statistical review. In particular, do not merge near-synonymous keys such as `mean difference` and `difference in means` solely because their translations are similar.


## 9. Result property-label dictionary workflow

The `FormatLocale.labels` dictionaries have a different key structure from `terms`. The current branch inventory is in `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md`:
- English `labels`: 698 keys.
- Each non-English `labels` dictionary: 715 keys; all seven non-English key sets are identical.
- Union: 724 keys.
- Nine keys exist only in English; 26 keys exist in all seven non-English dictionaries but not in English.
- Do not interpret these asymmetries as translation omissions automatically. English-only keys may be symbols/abbreviations; translation-only keys use the property key as the English fallback.
- For a translation-only key, inspect result layouts and call sites before inferring the English display phrase or adding a glossary concept.
- For English-only keys, verify the fallback's displayed spelling/capitalization before assuming the untranslated form is intentional.


## 10. Label-key concepts and review cautions

The glossary currently contains 19 selected concepts from translation-only `labels` keys. For these:
- English display text is the exact property key (identity fallback), not a fabricated English translation.
- Store `source.key: "FormatLocale.labels (English identity fallback)"`, `source.translationKey`, and all seven `source.translationPaths`.
- Definitions must come from API result-property descriptions and formatter context, not the generic property key alone.
- Preserve exact current locale values while recording semantic concerns in notes. Example: `phase` is used for spectral phase in `SpecResult.phase`, but the Japanese locale value is 「段階」; 「位相」 is a candidate, not an authorized runtime change.
- Other context-sensitive terms include `trend` (the locale says 「傾向」 while API prose often says 「トレンド」), `remainder` (locale 「残り」 vs API explanation as residual component), and `seasonal` (short label for seasonal component).


## 11. Statistical test-name entries

The glossary now includes 29 test/procedure names from `FormatLocale.terms`. Before adding more:
- Define the null/alternative or inferential target accurately enough to distinguish the procedure from similarly named tests.
- State the design (one/two sample, paired/independent, repeated/blocked, categorical, time series) in the context field.
- Avoid overclaiming assumptions or interpretation. For example, rank tests are not automatically tests of medians without additional distribution-shape/location-shift assumptions.
- Keep canonical names (e.g. Box-Ljung / Ljung-Box) and locale-specific naming choices as exact transcriptions, with notes when names differ.
- The current 29 entries are definition-backed summaries but still `transcribed-not-independently-reviewed`; do not mark them reviewed solely because the English definition is plausible.


## 12. Reproducible validator

A Node.js validator is available at `experiments/translation-glossary/validate.mjs`. From the repository root, run:

```sh
node experiments/translation-glossary/validate.mjs
```

It uses the repository's TypeScript compiler API to read static locale dictionaries and checks:
- glossary JSON syntax, unique IDs, non-empty definitions/context/language values;
- exact source-value equality for all glossary entries across the eight languages;
- placeholder parity in glossary translations;
- identical seven-locale key sets for `FormatLocale.terms` and non-English `FormatLocale.labels`;
- every `docs/ja/api/*.json` file parses and has non-empty English/Japanese descriptions;
- protected-token parity for API descriptions, with the one documented `MetaResult.studlab#summary` formatting exception.

The script is documentation/experiment tooling only and does not modify source files. If the source maps or API descriptions change, review any new validation failures rather than weakening checks or adding exceptions without evidence.


## 13. Additional test-name clusters

The current glossary includes additional normality, outlier, categorical-association, ROC, time-series, cointegration, and meta-analysis diagnostic tests. For any further test-name additions:
- Prefer a distinct inferential target/design, not merely a capitalization or punctuation variant.
- For ROC procedures, distinguish comparing AUCs (e.g. DeLong) from comparing whole ROC curve shapes (e.g. Venkatraman), and distinguish paired from unpaired samples.
- For stationarity tests, state the null hypothesis explicitly (KPSS level vs trend stationarity; ADF/Phillips-Perron unit-root null).
- For funnel-plot tests, state that they assess asymmetry/small-study effects, not publication bias as a proven cause.
- For goodness-of-fit tests, identify the fitted/estimated parameters and any relevant assumptions when known.


## 14. Label fallback and scope exclusions

Before classifying a missing locale label as untranslated, inspect `src/format/render.ts`:
1. selected-locale exact key;
2. English exact key;
3. selected-locale trimmed key;
4. English trimmed key;
5. raw property name.

This means English-only keys may correctly fall back to an English abbreviation, while a key absent from English may fall back to its property name. Do not treat either case as a defect without checking the displayed output.

Generic property names such as `start`, `adjusted`, `note`, `notes`, `exact`, `length`, and result-grouping `inference` may not merit glossary entries. Record deliberate exclusions with API property context so future sessions do not re-audit them unnecessarily.


## 15. Power-analysis and design labels

Power-analysis entries should identify the target test/design and the effect or parameter being powered. Keep distinct:
- one-sample, independent two-sample, and paired designs;
- proportion tests vs mean tests;
- between-subject, within-subject, and interaction effects;
- a single ROC curve vs comparison of two ROC curves;
- a statistical power calculation vs a trial-selection design (e.g. randomized phase II selection).
Do not infer a universal sample-size formula from the display name; the calculation's assumptions and effect-size parameter belong in the definition/context only when established by the API.


## 16. Additional rank, categorical, and rate procedures

The latest glossary batch adds Mood, Tamhane T2, Quade, Page, Williams trend, Kendall concordance, runs, trend-in-proportions, Poisson-rate, exact stratified-independence, G-test, corrected Pearson/Mantel-Haenszel, and one-/two-sample proportion procedures. Keep corrections and design restrictions in the entry definition/context; do not conflate corrected and uncorrected test variants.


## 17. Exact test variants

The latest additions distinguish Campbell's Pearson N-1 chi-squared statistic from ordinary Pearson chi-squared, and exact one-sample Kolmogorov-Smirnov from exact two-sample Kolmogorov-Smirnov. When adding further variants, state the sample design, null model, correction, and whether exactness refers to the p-value calculation rather than a different inferential target.


## 18. Source phrase variants and network-meta-analysis terminology

Some result strings are near-synonyms for one concept but have distinct exact locale values. Store them in `sourceVariants` under the concept entry, not as duplicate concepts. The validator must check each variant against its exact English key and all seven locale files, including placeholder parity.

Network meta-analysis needs explicit terminology care:
- `treatment` means an intervention/treatment arm in a treatment network. The Japanese API docs mix 「処理」 and 「治療」; the result-term map uses 「処理」.
- `TE` is a direct treatment-effect contrast (e.g. log OR, log RR, risk difference, mean difference), not a generic standardized effect size. The Japanese `terms` map uses 「効果量」, while API prose uses 「処理効果」; Simplified Chinese 「效应量」 and Korean 「효과 크기」 may also imply generic effect size.
- Keep these as review flags. Do not modify locale dictionaries on the glossary branch.


## 19. Glossary JSON schema version 2

`docs/translation-glossary.json` now uses `schemaVersion: 2`. Version 2 records explicit provenance for identity-fallback labels and permits `sourceVariants` on a concept entry. Every source variant has its own English key, exact seven-locale translations, source paths, and context. The validator requires schema version 2 and checks variants independently; update it if the schema evolves again.


## 20. Spectral and forecast terminology

The current glossary includes:
- `AR ({p}) spectrum`: spectrum implied by an autoregressive model of order `{p}`;
- `Smoothed Periodogram`: smoothed frequency-domain estimate;
- `Raw Periodogram`: unsmoothed periodogram;
- `Forecasts from {model}`: forecast values generated by the named model.

Keep model-based spectra and periodogram estimates distinct, and preserve `{p}` / `{model}` placeholders exactly in every locale.


## 21. Equivalence and variance-assumption variants

The glossary now distinguishes TOST equivalence procedures, the classical equal-variance two-sample t test, Welch's unequal-variance procedures, and the one-way analysis of means variants. For method labels:
- TOST requires both one-sided tests to reject for equivalence; keep the equivalence bounds explicit.
- Welch and pooled-variance Student procedures are not interchangeable.
- One-way mean analysis has a Welch default and an equal-variance classical F variant.
- Regression coefficient tests may use t or z reference distributions.
- Wilcoxon exact and continuity-corrected asymptotic result labels are source variants of the same rank procedures, not different tests.


## 22. Z tests, distribution/link families, and correction variants

The current glossary adds one- and two-sample z tests with known population standard deviations, Weibull/logistic distribution families, logit/identity links, Euclidean distance, and Fisher's mid-p method. It also records exact/asymptotic KS variants, corrected/uncorrected contingency-test variants, and funnel-regression method variants. Keep the z-test definition tied to known population standard deviations; do not generalize it to all large-sample z approximations.


## 23. Post-Friedman multiple comparisons

Added the Shirley-Williams ordered trend test and three post-Friedman procedures: Conover all-pairs, Nemenyi-Wilcoxon-Wilcox all-pairs, and Nemenyi-Wilcoxon-Wilcox-Miller many-to-one. These are grounded in the corresponding API summaries. Preserve the distinction between all-pairs and treatment-vs-control comparisons and state the complete-block design context.


## 24. ROC coordinate comparison labels

The ROC test implementation in `src/htest/rocTest.ts` establishes:
- `Bootstrap test for two ROC curves`: compares the difference in full or partial AUC; paired curves use shared resamples, unpaired curves use separate resamples.
- `Specificity test for two ROC curves`: fixes a specificity value and compares the corresponding sensitivity.
- `Sensitivity test for two ROC curves`: fixes a sensitivity value and compares the corresponding specificity.
- Each has a correlated/paired source variant.

The names “Specificity test” and “Sensitivity test” are potentially misleading if read as the quantity being compared. Preserve the implementation semantics in definitions and note the fixed coordinate explicitly. The paired/unpaired distinction is based on the curve data and can be overridden by the API option.


## 25. Binomial power and mid-p interval methods

The glossary now distinguishes:
- one-sample binomial-proportion power using the arcsine transformation;
- two-proportion difference power using the arcsine transformation;
- median-unbiased binomial proportion estimation with a mid-p exact confidence interval;
- correlation power using Fisher's arctanh transformation.

Preserve the source spelling `arctangh` as the exact locale key but document that the mathematical transformation is `arctanh`; do not silently normalize the English source string.


## 26. Hessian and t-test method labels

The Hessian entry is grounded in the numerical-methods API, which defines the Hessian matrix as the second-derivative matrix of a scalar-valued function and uses it in optimization.

The t-test method strings include:
- pooled-SD wording and an intentional leading space for R-compatible pooled-variance labels;
- log-transformed Welch two-sample t test;
- bootstrapped Welch two-sample t test.
The leading spaces in `" Two Sample t-test"` and `" Two Sample TOST"` are explicitly documented as intentional in the source implementation. Preserve them in source variants; do not normalize them away.


## 27. Poisson rate exposure and Brunner-Munzel statistic labels

The `time base` label is the positive finite exposure duration associated with each count in a Poisson rate test. It is not merely a generic time unit; the API uses it as the denominator/exposure parameter for a one-sample rate and as a pair of exposures for two-sample rate comparison.

The `Brunner-Munzel Test Statistic` source phrase is tracked under the Brunner-Munzel test concept but must remain distinct from its relative-effect estimate.


## 28. Distinguish labels from terms even when the English key is identical

The same English key may occur in both `FormatLocale.labels` and `FormatLocale.terms` with different translations and different functions. The key `p` is a concrete example: `labels.p` is translated as p-value, while `terms.p` is the observed sample-proportion estimate name in one-sample `propTest` results. Multi-sample `propTest` results use `prop 1`, `prop 2`, or the `prop {n}` pattern for group-specific observed proportions. Never infer a term-map translation or concept from a same-spelled label-map entry; inspect the correct map and its actual result-string call site independently.
## 7. Multilingual foundation design constraint

The owner has explicitly required a cautious design: excessive centralization that makes translation editing less usable is a failure, and broad edits to the existing implementation have a high change cost.

Before changing any translation architecture, read:
- `I18N-FOUNDATION-DESIGN.ja.md`
- `I18N-ARCHITECTURE-AUDIT.ja.md`

Default to preserving independent feature structures. The shared glossary is for concept definitions, provenance, comparison, and terminology review; it is not a runtime dictionary or a master locale. Common language metadata and static validation may be shared if this reduces actual work without coupling unrelated features.

A proposed implementation change must include:
1. the concrete maintenance or correctness problem;
2. the exact affected files and dependency path;
3. evidence that the change makes adding/editing translations easier;
4. preservation checks for public APIs, locale selection, fallback, placeholders, and output;
5. a focused test plan and rollback strategy;
6. an explicit distinction between documentation-only and runtime changes.

Do not perform mass dictionary moves, broad API changes, or runtime refactors in this glossary branch. Such changes require a separate proposal and explicit owner approval.
