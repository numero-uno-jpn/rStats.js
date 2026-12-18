# Translation glossary work log

## Working branch

- Repository: `numero-uno-jpn/rStats.js`
- Branch: `chatgpt/statistical-glossary`
- Base: `chatgpt/w147-c1` (the branch was created from its then-current tip, not from the older `main`)
- Scope: documentation and glossary data only. No locale dictionaries, API translations, implementation code, or tests have been changed.
- No pull request has been opened.

## Language-policy clarification

The project's language model is now stated explicitly in both glossary files:

- English is the primary development language and the source language for API terminology.
- Japanese documentation is provided because the maintainers are Japanese; this does not make Japanese the preferred runtime locale or the translation pivot.
- Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese are seven equal-status library locales.
- Each locale's established translation must be collected from its own repository source and compared directly with the shared concept definition. Do not translate the other six locales via Japanese, and do not treat the Japanese API glossary as authoritative for them.
- English is recorded as the source-language term; the seven translated locales are explicitly listed as peers in the JSON metadata.

This corrects the earlier wording that suggested the Japanese API glossary should be the source of established terminology choices generally. It is evidence for Japanese documentation terminology only.

## Completed

### 1. Reuse the existing Japanese API glossary

The repository already has `docs/ja/api-glossary.md`. It is a substantial Japanese terminology and style guide for `docs/ja/api/*.json`, and its latest branch version includes a section for terms added while translating the 1.47.0 API descriptions. `src/format/ja.ts` also explicitly refers to this glossary.

Do not create a competing Japanese-only glossary. Keep `docs/ja/api-glossary.md` as the detailed Japanese API-reference standard and link to it from the multilingual reference.

### 2. Add an initial multilingual glossary from existing translations

Created:

- `docs/translation-glossary.json`: 48 selected statistical and model-output labels, with exact English display text and existing Japanese, French, German, Spanish, Simplified Chinese, Korean, and Brazilian Portuguese translations.
- `docs/translation-glossary.md`: scope, source provenance, usage guidance, review status, and update rules.

The entries were copied from the actual `format()` / `print()` locale dictionaries, not generated translations:

- English: `src/format/locale.ts`
- Japanese: `src/format/ja.ts`
- French: `src/format/fr.ts`
- German: `src/format/de.ts`
- Spanish: `src/format/es.ts`
- Simplified Chinese: `src/format/zh.ts`
- Korean: `src/format/ko.ts`
- Brazilian Portuguese: `src/format/pt.ts`

### 3. Verify API translation source coverage

Directly checked these Japanese API translation files:

| File | Entries | Missing Japanese translations |
|---|---:|---:|
| `distributions.json` | 609 | 0 |
| `hypothesis-tests.json` | 1,211 | 0 |
| `regression.json` | 1,340 | 0 |
| `linear-algebra.json` | 392 | 0 |
| `time-series.json` | 870 | 0 |
| `smoothing.json` | 332 | 0 |
| `descriptive-statistics.json` | 580 | 0 |
| `multivariate-analysis.json` | 529 | 0 |
| `causal-inference.json` | 284 | 0 |
| `plot-data.json` | 398 | 0 |
| `mixed-models.json` | 591 | 0 |
| `special-functions.json` | 122 | 0 |
| `numerical-methods.json` | 266 | 0 |
| `meta-analysis.json` | 858 | 0 |
| `survival-analysis.json` | 765 | 0 |
| `estimated-marginal-means.json` | 199 | 0 |
| **Total checked** | **9,346** | **0** |

This is a verified subset of the API areas, not a complete inventory of every file under `docs/ja/api/`.

## Validation performed

- Parsed `docs/translation-glossary.json` as JSON.
- Confirmed 48 entries, 8 language codes, non-empty definitions and source display text, no duplicate IDs, and no missing translations.
- Re-fetched all 8 locale source files and compared every stored translation with its exact source key: no mismatches.
- Compared the working branch with `chatgpt/w147-c1`: only the two glossary files are added; the working branch is ahead and not behind.
- No runtime tests were run because only documentation and data files were added.

## Important distinctions and review cautions

- The 48-entry multilingual set is a starting subset of shared result labels, not an exhaustive statistical glossary.
- Every entry is marked `transcribed-not-independently-reviewed`. Existing translations are evidence of current usage, not automatic proof that they are the best translations.
- `observed` and `expected` are generic English labels whose translations sometimes make the contingency-table count context explicit.
- `scale` is context-sensitive; a measurement scale is not necessarily a distribution's scale parameter.
- `rank` in rank-based tests is not matrix rank. The Japanese glossary distinguishes `順位` from `ランク`.
- `deviance` and `kurtosis` need their precise statistical definitions retained; in particular, the English output label is `excess kurtosis`, not simply `kurtosis`.
- Do not invent translations for languages that do not yet have a repository translation. Add only actual source pairs, and keep proposed translations separate from established ones.

## Audit of uncertain 1.47.0 Japanese API terms

Compared the six terms marked `(要確認)` in the 1.47.0 section with the actual translated API descriptions:

- **person-time**: repeated API descriptions (`EscalcOptions.t1i`, `metainc`, `metarate`, `rmaMh`, and others) consistently use 「人時」. Updated the glossary to 「人時」 and distinguished concrete units such as 人年 and 人月.
- **inactive component**: `discomb#@param options` uses 「不活性成分」. Updated the candidate to that exact wording but retained `(要確認)` because the domain meaning still merits review.
- **inactive treatments**: `netcomb#@param options` uses 「使用されていない処理」. Updated the candidate to the actual wording and retained `(要確認)`; the best rendering of *treatment* is domain-dependent.
- **transition (width, midpoint)**: `SSfpl` uses 「移行の幅」 while `SSlogis` uses 「遷移の幅」. Recorded the inconsistency rather than silently choosing one.
- **matched set**: `clogit#summary` uses 「マッチした組」. Updated the candidate to that wording but retained `(要確認)` pending terminology review.
- **training prefix**: `tsCV#@param forecastFun` uses 「訓練用の前半部分」. Updated the candidate to that wording but retained `(要確認)` pending review of established Japanese terminology.

The `wave` entry was then located in `regression.json`: `geeglm#@param data` calls the data-frame column 「ウェーブ列」, while `GeeOptions.waves` and `GeeResult.waves` describe within-cluster order or wave values as 「時点」. Updated the glossary to distinguish the column from its values and retained `(要確認)` for terminology review. No API translation JSON or implementation file was changed; only glossary row text was aligned with existing translations.

## Next work

1. Continue inventorying the remaining `docs/ja/api/*.json` files and their coverage without assuming the 16 checked files (9,346 entries) are exhaustive.
2. Audit the existing Japanese API glossary against the actual `en`/`ja` descriptions, focusing first on entries marked `(要確認)` and on terms whose meanings vary by domain.
3. Add domain-specific entries to the multilingual glossary only where real locale translations exist; record exact source paths, keys, definitions, and context.
4. Review the selected locale terms for conceptual accuracy and consistency. Keep the initial source transcription intact until a review justifies a change.
5. Add a lightweight validation/schema only after the entry structure has stabilised and there is a concrete audit use for it.


## Continuation procedure and exhaustive API directory inventory

Added `experiments/translation-glossary/PROCEDURE.md` as the durable continuation/runbook. It requires each new session to re-establish branch state, follow the English-source/seven-peer-locale policy, stay within the documentation-only scope, inventory every API translation file, audit concepts in context, validate source traceability, and update the work log with an exact restart point.

Added `experiments/translation-glossary/API-INVENTORY.md` after enumerating the complete `docs/ja/api/` directory on this branch:
- 27 JSON files plus `TRANSLATING.md`.
- 12,201 top-level translation records across the 27 JSON files.
- The 16 previously checked files account for 9,346 records.
- The remaining 11 files account for 2,855 records and were fetched and parsed in this session.
- Across those 11 files, every record had non-empty string `en` and `ja` values: 0 missing/empty English fields and 0 missing/empty Japanese fields.
- There were 247 equal `en`/`ja` values. Inspection identified them as preserved code placeholders, inline code tokens, or identifier lists, not untranslated prose. A plain equality detector would therefore overcount translation defects.
- The prior 16-file results are retained as prior evidence; a uniform final rerun over all 27 files remains required before claiming full validation parity.

### New audit file counts

| File | Records | Missing/empty en | Missing/empty ja | Equal en/ja (code-preservation cases) |
|---|---:|---:|---:|---:|
| agreement-reliability-and-factor-analysis.json | 346 | 0 | 0 | 16 |
| data-files.json | 139 | 0 | 0 | 7 |
| data-frames.json | 127 | 0 | 0 | 16 |
| effect-sizes-and-power.json | 904 | 0 | 0 | 72 |
| generalized-linear-models.json | 301 | 0 | 0 | 26 |
| linear-models-and-anova.json | 400 | 0 | 0 | 33 |
| model-selection.json | 72 | 0 | 0 | 5 |
| multiple-comparisons.json | 252 | 0 | 0 | 24 |
| other.json | 2 | 0 | 0 | 0 |
| output.json | 68 | 0 | 0 | 10 |
| random-numbers.json | 244 | 0 | 0 | 38 |
| **Total** | **2,855** | **0** | **0** | **247** |

The API translation directory is now fully enumerated. The audit does not claim semantic correctness of all 12,201 Japanese descriptions; it establishes structural coverage and the specific checks described above.

## Current restart point

1. Re-fetch current branch HEAD and compare against `chatgpt/w147-c1`.
2. Perform a uniform full validation pass across all 27 API JSON files, including placeholder/link/inline-code token parity and non-empty `en`/`ja` fields.
3. Continue the Japanese API glossary audit, starting with all `(要確認)` rows and other context-sensitive entries. Fetch `docs/ja/api-glossary.md` in bounded line ranges if needed; compare each row with exact English/Japanese API records.
4. Expand the multilingual glossary with high-value concepts only after locating each language's own source string and establishing a precise shared definition.
5. Keep this file and `PROCEDURE.md` updated with every completed batch and the next exact action.


## Uniform full-directory validation result

Completed the same structural and protected-token validation across all 27 API JSON files (12,201 records), in three bounded batches:
- All 27 files parse as JSON.
- Every record has non-empty `en` and `ja` strings: no missing or empty fields.
- Protected token parity (`⟦codeN⟧`, `{@link ...}`, inline-code spans) passed for 12,200 of 12,201 records.
- The single exception is `meta-analysis.json` / `MetaResult.studlab#summary`: the Japanese text formats `TE` and `seTE` as inline code while the English source does not. The identifiers themselves are retained. This is a formatting-rule inconsistency, not a missing translation; leave it unchanged in this glossary-only branch and record it for a separately authorized translation correction if desired.
- Identical English/Japanese values occur in some records because protected code examples and identifiers are retained. Do not flag these by equality alone.

## Japanese glossary audit — current findings

Re-read the 1,137-line `docs/ja/api-glossary.md`. There are six actual terminology rows marked `(要確認)` (excluding the two explanatory occurrences of the phrase in prose):
1. `inactive component` — `discomb#@param options`: “Inactive component and separator used in combination-treatment labels.” / 「組み合わせ治療のラベルで使う、不活性成分と区切り文字。」
2. `inactive treatments` — `netcomb#@param options`: “Controls the display of inactive treatments and comparison labels.” / 「使用されていない処理と比較のラベルの表示を制御します。」
3. `transition (width, midpoint)` — `SSfpl#@param scal` currently 「移行の幅」 and `SSlogis#@param scal` currently 「遷移の幅」; both refer to the width parameter of the logistic transition. The English concept is the same, so the Japanese inconsistency should be resolved deliberately rather than treated as distinct concepts.
4. `wave (column / value)` — `geeglm#@param data` calls it 「ウェーブ列」; `GeeOptions.waves` and `GeeResult.waves` describe within-cluster order or wave values as 「時点」. This is a meaningful distinction between a data column and the ordered values represented by it.
5. `matched set` — existing note cites `clogit#summary` as 「マッチした組」, but the current regression API JSON did not yield a `clogit` record in a targeted key/string scan. Re-verify the exact source path/key before retaining this citation as current evidence.
6. `training prefix` — `tsCV#@param forecastFun`: “Function that fits to a training prefix and returns the next h forecasts.” / 「訓練用の前半部分に当てはめ、次の h 期分の予測値を返す関数です。」

A first contextual pass also surfaced a terminology concern: in the network meta-analysis area, English `treatment` refers to an intervention/therapy, while the Japanese `netcomb#@param options` wording 「使用されていない処理」 uses 「処理」, which can mean a computational process. This should be checked against the glossary's existing use of 「治療」 and against the exact meaning of inactive treatment in the network-combination algorithm before recommending a replacement. Do not auto-normalize every occurrence of `treatment`; the domain context is essential.

## Current restart point

1. Resolve the `clogit#summary` evidence location for “matched set”; do not assume the earlier citation is accurate.
2. Inspect implementation/type documentation for the network-meta-analysis `inactive` component and inactive treatments to determine whether 「不活性成分」 / 「使用されていない処理」 are semantically precise.
3. Decide whether `SSfpl` and `SSlogis` should share one Japanese rendering for transition width, and document the rationale.
4. Determine whether the current distinction between wave column and wave values is sufficiently clear or needs a more natural Japanese term.
5. Review “training prefix” in the time-series cross-validation algorithm; distinguish the training sample/window from a literal prefix if appropriate.
6. Continue expanding the multilingual concept glossary only after checking each locale's own source and the common definition.


## Multilingual result-term expansion

Inspected the eight `format()` locale files and found a separate `FormatLocale.terms` dictionary in each of the seven non-English locales. The English locale leaves `terms` empty and uses each English source phrase as its identity fallback key. The seven non-English dictionaries each contain exactly 241 keys, and their key sets are identical.

Added:
- `experiments/translation-glossary/FORMAT-TERMS-INVENTORY.md`: complete inventory of all 241 English keys, source policy, and verified seven-locale key-set parity.
- 27 definition-backed concepts to `docs/translation-glossary.json`, bringing the glossary from 48 to **75 entries**.
- Exact translation-source paths and English-key provenance for all 27 new entries. No non-English locale is used as a pivot.
- Context notes and definitions for mean differences, group means, location differences/shifts, (pseudo)median, odds ratios, variance/scale ratios, probability of success, event/rate measures, proportion differences, ROC AUC difference, rank-biserial correlation, counts, and distribution-family labels.
- Updated `docs/translation-glossary.md` and `PROCEDURE.md` to explain this second source class and the continuation workflow.

Validation of the current 75-entry JSON:
- 75 entries and 75 unique IDs.
- All eight language values are non-empty for every entry.
- Re-extracted all 48 original `labels` values and all 27 new `terms` values from their respective locale dictionaries and compared them with the glossary: **0 mismatches**.
- All seven `terms` dictionaries have the same 241 keys.
- New entries remain `transcribed-not-independently-reviewed`. The remaining 214 keys are not automatically glossary candidates; many are full test names, model labels, messages, or near-synonyms requiring contextual review.

## Japanese terminology audit corrections

Added `experiments/translation-glossary/JAPANESE-TERM-AUDIT.md` with source-backed findings for all six 1.47.0 `(要確認)` rows. Updated the Japanese glossary wording and evidence notes without changing API JSON or runtime code:
- `inactive component`: clarified as a component treated as inactive and omitted from component-effect estimates; candidate 「不活性として扱う成分」.
- `inactive treatments`: candidate 「非活性の治療」; flagged that the current 「使用されていない処理」 is potentially misleading. The meta-analysis API file itself has inconsistent treatment wording: among 46 records containing English `treatment`, 35 use 「治療」 and 11 use 「処理」. Regression's `treatment contrasts` are a separate concept and should not be conflated.
- `transition`: both `SSfpl#@param scal` and `SSlogis#@param scal` describe the same transition-width parameter. The glossary now recommends 「遷移」 as the common rendering while documenting the existing API inconsistency.
- `wave`: retained the distinction between 「ウェーブ列」 (input column) and 「時点」 (within-cluster wave value/order); clarified that this need not be a calendar timestamp.
- `matched set`: verified the exact source is `docs/ja/api/survival-analysis.json` (`clogit#@param strata`, `clogit#summary`), not `regression.json`. It includes 1:1, 1:M, and multiple-case sets, so the Japanese 「組」 wording remains under review.
- `training prefix`: confirmed `src/timeseries/forecastUtils.ts` passes `y.slice(0, t + 1)` at each CV origin. Updated the candidate to 「訓練データの先頭部分」 and documented the precise prefix semantics.

## Current restart point

1. Continue the conceptual audit of the remaining `FormatLocale.terms` keys in `FORMAT-TERMS-INVENTORY.md`, beginning with reusable statistical concepts and test-name clusters; inspect call sites before merging similar keys.
2. Audit the 715 locale `labels` keys as a separate task: the initial 48 entries are a selected subset, and label dictionaries contain aliases/identifier labels. Establish exact key-set parity and decide which labels are concepts worth defining.
3. Reconcile `treatment` in network meta-analysis with the 35/11 「治療」/「処理」 split and distinguish it from regression treatment contrasts. Keep API JSON untouched until separately authorized.
4. Consider a uniform validator script in the experiment directory to reproduce the 75-entry source checks and 27-file API structural/token checks.
5. Continue Japanese API glossary audit and record any remaining terminology decisions with source path/key and context.


## Result-property label dictionary inventory

Added `experiments/translation-glossary/FORMAT-LABELS-INVENTORY.md` after inspecting all eight `labels` dictionaries:
- English `src/format/locale.ts`: 698 keys.
- Each of the seven non-English locale files: 715 keys; the seven non-English key sets are identical.
- Union of all keys: 724.
- Nine keys are English-only: `aic`, `AIC`, `bic`, `BIC`, `alpha`, `beta`, `auc`, `lambda`, `Q`.
- Twenty-six keys are present in all seven non-English dictionaries but absent from the English dictionary: `times`, `note`, `notes`, `strata`, `seasonal`, `points`, `trend`, `stress`, `band`, `term`, `start`, `adjusted`, `inference`, `lag`, `component`, `stratum`, `phase`, `proportion`, `length`, `series`, `period`, `error`, `iteration`, `exact`, `deviation`, `remainder`.
- These asymmetries are recorded, not automatically classified as defects. The English-only keys may be abbreviations/symbols intended to stay unchanged; translation-only keys use property-name fallback as the English source and need call-site context.

## Current restart point

1. Audit the 26 translation-only label keys by tracing their actual result-property usages and English fallback output. Identify which are stable statistical concepts and which are generic/context-specific labels.
2. Audit the nine English-only label keys for intended fallback behavior and capitalization; do not add translations without evidence.
3. Select additional high-value concepts from the 241 `terms` keys and 715 non-English label keys, keeping definitions and domain context explicit.
4. Re-run source-exact validation for all 75 glossary entries after any edits; keep all seven non-English locales equal.
5. Consider a reproducible validator once the source mapping schema is stable, then continue the Japanese term audit and treatment terminology review.


## Further expansion from property-label fallback keys

Added 19 definition-backed entries from keys that exist in all seven non-English `labels` maps but not in the English `labels` object. For these, English falls back to the property key itself; the JSON records `FormatLocale.labels`, the exact property key, and the seven translation source paths. Added terms include evaluation times, strata/stratum, seasonal and trend components, MDS stress, confidence band, time-series lag, statistical component, spectral phase, proportion, time series, period, deviation, remainder component, coordinate points, model error, iteration, and model term.

Important contextual findings:
- `phase` in `time-series.json` (`SpecResult.phase#summary`) is spectral phase, but the current Japanese format label is 「段階」. 「位相」 is the semantically appropriate candidate; runtime locale text remains untouched.
- `trend` is 「傾向」 in the format locale, while API prose often uses 「トレンド」.
- `remainder` is 「残り」 in the format locale, while API descriptions explain it as a residual component.
- These are evidence-backed review flags, not silent corrections.

The glossary now has **94 entries** (48 initial labels + 27 result terms + 19 fallback property labels). Re-extracted all source maps and compared all eight language values for all 94 entries: 0 mismatches; 94 unique IDs; all eight translations are non-empty.

## Current restart point

1. Continue tracing the remaining translation-only label keys in `FORMAT-LABELS-INVENTORY.md` to their API property definitions; do not infer generic meanings from key names alone.
2. Audit the nine English-only keys for intended identity fallback and capitalization.
3. Review the 94 entries for conceptual precision, especially `phase`, `trend`, `remainder`, `seasonal`, and `inactive treatment` wording.
4. Continue selecting high-value concepts from the remaining `FormatLocale.terms` keys and API property labels, with source context and independent locale extraction.
5. Add reproducible validation only after deciding whether the current JSON schema is stable enough.


## Statistical test and procedure terminology

Added 29 test/procedure entries from the shared `FormatLocale.terms` source keys. Coverage includes:
- Welch, one-sample, and paired t tests;
- F, Bartlett, Fligner-Killeen, Ansari-Bradley, and Levene variance/scale procedures;
- Brunner-Munzel, Mauchly sphericity, Wilcoxon, Kruskal-Wallis, Friedman, and Jonckheere-Terpstra tests;
- Shapiro-Wilk and Anderson-Darling normality tests;
- Pearson chi-squared, Fisher exact, exact binomial, McNemar, and Cochran Q tests;
- Pearson, Spearman, and Kendall correlations;
- DeLong ROC comparison;
- Box-Ljung, augmented Dickey-Fuller, and KPSS level-stationarity tests.

Each entry has a definition, design/domain context, and exact translations extracted from all seven non-English `terms` maps. The definitions avoid treating rank tests as automatic median tests and distinguish paired/independent or repeated designs. The Brazilian Portuguese locale's `Box-Ljung test` rendering uses the canonical name `Ljung-Box`; this is recorded as a locale naming choice rather than silently normalized.

The glossary now has **123 entries** (48 initial result labels + 27 core result terms + 19 property-label fallback terms + 29 statistical tests/procedures). Re-extracted the eight locale sources and compared every stored value for all 123 entries: 0 mismatches, 123 unique IDs, and all eight language values present/non-empty. Every entry remains explicitly marked `transcribed-not-independently-reviewed`.

## Current restart point

1. Review the 29 new test definitions for statistical correctness and scope, especially Brunner-Munzel, Ansari-Bradley, Fligner-Killeen, DeLong, and the rank-based procedures.
2. Continue selecting high-value concepts from the remaining `FormatLocale.terms` inventory; avoid adding low-value duplicate method-name variants without a reason.
3. Continue tracing translation-only label keys and audit the nine English-only label fallbacks.
4. Consider a reproducible validator for the 123-entry glossary and API translation inventory; keep it under `experiments/translation-glossary/` and avoid runtime changes.
5. Continue resolving Japanese terminology issues and maintain explicit review status.


## Reproducible validation tooling

Added `experiments/translation-glossary/validate.mjs` and documented its use in `PROCEDURE.md`. Run from the repository root with:

```sh
node experiments/translation-glossary/validate.mjs
```

The script uses the TypeScript compiler API (already a project dev dependency) to read the static locale maps and checks:
- glossary JSON shape, unique IDs, required definitions/context, and all eight non-empty language values;
- exact source string equality for glossary entries;
- placeholder parity across translations;
- seven-locale `FormatLocale.terms` and `FormatLocale.labels` key-set parity;
- every Japanese API JSON file for parsing and non-empty English/Japanese text;
- protected-token parity, preserving the single documented `MetaResult.studlab#summary` inline-code formatting mismatch as an explicit exception.

The script has been reviewed against the source object shapes and the manual checks performed in this session, but it has **not yet been executed in a repository checkout**. Do not report it as a passing test until it is run locally or in CI. If it fails, inspect the precise source/value mismatch rather than broadening exceptions.

## Current restart point

1. Run `node experiments/translation-glossary/validate.mjs` from the repository root and fix script defects (not source translations) if any.
2. Independently review the 29 test definitions and the 19 fallback-label definitions, especially the context-sensitive notes.
3. Continue auditing the remaining term dictionary entries and translation-only label keys.
4. Audit the nine English-only labels and the treatment terminology inconsistency in meta-analysis.
5. Keep the branch documentation-only unless a separate explicit authorization is given to change API translation JSON or runtime locale dictionaries.


## Further test-name expansion

Added 20 more test/procedure entries from the shared `FormatLocale.terms` dictionaries:
- Normality and outlier tests: Shapiro-Francia, Cramér-von Mises, Lilliefors, Pearson chi-square normality, Jarque-Bera, and Grubbs.
- Categorical association: Boschloo exact, Cochran-Mantel-Haenszel, Stuart-Maxwell, and linear-by-linear association.
- ROC comparison: correlated DeLong and paired/unpaired Venkatraman tests.
- Time series and econometrics: Box-Pierce, Phillips-Perron unit-root, Phillips-Ouliaris cointegration, and KPSS trend-stationarity.
- Meta-analysis diagnostics: linear-regression and rank-correlation funnel-plot asymmetry tests.
- Distribution comparison: exact two-sample Kolmogorov-Smirnov.

Definitions explicitly distinguish ROC AUC comparison from whole-curve comparison, paired from unpaired ROC designs, and the null hypotheses of unit-root vs level/trend stationarity tests. Funnel-plot tests are described as asymmetry/small-study-effect diagnostics, not proof of publication bias.

The glossary now contains **143 entries**. A fresh extraction from all eight locale files confirms 143 unique IDs and exact translation-value parity for all 143 entries (0 mismatches). All remain `transcribed-not-independently-reviewed`.

## Current restart point

1. Review the 49 test/procedure definitions (29 + 20) for statistical correctness, especially ROC tests, normality tests, funnel-plot diagnostics, and stationarity tests.
2. Continue adding only distinct, high-value test names from the remaining `FormatLocale.terms` inventory; avoid duplicate variants unless they serve a distinct result context.
3. Trace remaining translation-only label keys and review the nine English-only labels.
4. Run the validator in a repository checkout and reconcile any script/runtime differences.
5. Review glossary concepts and Japanese API terminology for domain consistency; do not alter API translation JSON or runtime locales on this branch.


## Core glossary context completion

A structural review found that the original 48 result-label entries had definitions but no explicit context field, while the 95 later entries did. Added a context sentence to each of the original 48 entries, describing the result family and how the label is used. This makes the JSON schema consistent and allows the validator's required-context check to apply to every entry.

Current structural check:
- 143 entries.
- 143 unique IDs.
- 143 non-empty definitions.
- 143 non-empty contexts.
- All eight language values are present and non-empty for every entry.
- No missing source or language fields detected in this structural pass.

The contexts are descriptive, not specialist approval. In particular, context-sensitive labels such as `scale`, `frequency`, `rank`, `lower`, and `upper` explicitly retain their ambiguity and direct reviewers to the result context.


## Property-label fallback semantics and excluded generic keys

Inspected `src/format/render.ts` to establish actual label resolution: selected-locale exact key → English exact key → selected-locale trimmed key → English trimmed key → raw property name. Consequently, the nine English-only labels (`aic`, `AIC`, `bic`, `BIC`, `alpha`, `beta`, `auc`, `lambda`, `Q`) correctly fall back to the English display label, including uppercase `AIC`/`BIC`/`AUC`; their absence from non-English maps is not itself a defect.

Reviewed the seven remaining translation-only label keys and documented why they are not standalone glossary concepts:
- `note` / `notes`: presentation annotations;
- `start`: starting values or times, depending on the result;
- `adjusted`: generic adjective whose adjustment target varies;
- `inference`: a result grouping for iid representations/standard errors, not the general concept of statistical inference;
- `length`: JavaScript array length;
- `exact`: a flag indicating exact p-value computation.
These are intentional scope exclusions. Updated `FORMAT-LABELS-INVENTORY.md` with source-backed rationale.



## Multi-locale phase terminology flag

The `spectralPhase` entry now records a cross-locale semantic concern. The API key `SpecResult.phase` describes the phase of each pair in spectral analysis, i.e. a phase angle. Current Japanese 「段階」, Simplified Chinese 「阶段」, and Korean 「단계」 denote a stage/step and may be incorrect for this concept. Candidate terms are Japanese 「位相」, Chinese 「相位」, and Korean 「위상」. French, German, Spanish, and Brazilian Portuguese use cognates of phase. This is a review finding only; no runtime locale dictionary was changed.


## Power-analysis and trial-design terminology

Added 19 entries from `FormatLocale.terms` for power calculations and design methods:
- One-/two-sample and paired t-test power.
- Two-proportion comparison, one-way ANOVA, chi-squared, multiple regression, and normal-mean power with known variance.
- Binomial proportion-difference power using the arcsine transformation.
- Repeated-measures ANOVA and between-/within-subject/interaction effect power.
- Correlation and one-/two-ROC-curve power.
- Exact McNemar power.
- Randomized phase II selection design (Simon, Wittes and Ellenberg 1985).

Definitions separate test power calculations from the underlying tests and distinguish paired vs independent samples, within- vs between-subject effects, and ROC performance vs ROC comparison. The glossary now has **162 entries**. Exact extraction and validation across all eight locale values found 0 source mismatches and 0 placeholder mismatches; all 162 IDs are unique, and all entries have non-empty definitions and contexts.

## Current restart point

1. Review the statistical definitions for the 49 test/procedure entries and 19 power/design entries, particularly the assumptions and distinctions noted in `PROCEDURE.md`.
2. Continue reviewing the remaining `FormatLocale.terms` keys, but prioritize distinct statistical concepts over additional minor test-label variants.
3. Audit the existing 162 entries for translation consistency and semantic concerns, including the spectral-phase issue.
4. Run `validate.mjs` in a real repository checkout and record its output; it has not yet been executed.
5. Keep this branch documentation-only; runtime and API translation corrections require separate authorization.


## Validator source-kind correction

During a schema review, noticed that the 19 English-identity fallback label entries use the explicit source discriminator `FormatLocale.labels (English identity fallback)`, not the shorter `FormatLocale.labels` string. Updated `validate.mjs` to recognize the exact discriminator and validate those keys against the non-English `labels` maps while confirming the key is absent from English `labels`. Updated the procedure to record the exact discriminator. This was a validator defect found by static review; the glossary data itself was already manually source-checked with the correct map selection.


## Test-definition semantic review against API descriptions

Cross-checked 12 test definitions against their actual API summary descriptions in `docs/ja/api/hypothesis-tests.json` and sharpened the English definitions/context fields:
- Brunner-Munzel: explicit relative-effect null (P(X<Y)+P(X=Y)/2=1/2), without equal-variance or equal-shape assumptions.
- Friedman and Cochran Q: unreplicated complete-block design; Cochran Q is the Friedman rank test on a binary response matrix.
- Jonckheere-Terpstra: equal-distribution null against ordered alternatives.
- Pearson chi-squared: distinguishes goodness-of-fit for a count vector from independence in a contingency table.
- Kruskal-Wallis: equal-distribution null, with a caution that a location interpretation requires shape assumptions.
- Fisher exact: exact conditional association test given table margins.
- McNemar and Stuart-Maxwell: clarify symmetry/marginal-homogeneity targets and paired square tables.
- Linear-by-linear association: ordered-by-ordered contingency-table association.
- Pearson chi-square normality: equal-probability classes under the fitted normal distribution.
- Fligner-Killeen: median-centered rank-based homogeneity-of-variance test.

These edits improve the definitions, not the locale translations. The corresponding entries remain marked `transcribed-not-independently-reviewed`; the source-backed semantic refinement does not constitute specialist approval of the translations.


## Additional rank, categorical, and rate procedures

Added 17 more `FormatLocale.terms` entries:
- Mood two-sample scale test and Tamhane T2 unequal-variance multiple comparison.
- Quade, Page ordered aligned rank sum, and Williams trend tests.
- Kendall's coefficient of concordance W and the runs test.
- Chi-squared trend in proportions.
- Exact Poisson test and comparison of Poisson rates.
- Exact conditional independence test for stratified 2 x 2 x k tables.
- G-test goodness of fit and independence.
- Yates-corrected Pearson chi-squared, corrected Mantel-Haenszel, and one-/two-sample proportion tests.

The glossary now has **179 entries**: 67 property labels and 112 terms/procedures. The 241-key `FormatLocale.terms` inventory therefore has 129 keys not yet selected. Source extraction and placeholder parity were rechecked for all 179 entries: 0 mismatches, 179 unique IDs, no missing definitions or contexts, and all eight language values present.

## Current restart point

1. Review the definitions for the latest 17 procedures, especially Mood/Tamhane scale and unequal-variance procedures, Quade/Page/Williams blocked/ordered designs, and the exact conditional stratified test.
2. Continue selectively through the remaining 129 `FormatLocale.terms` keys; do not add superficial variants simply to increase coverage.
3. Review cross-locale semantic flags (spectral phase, treatment wording, trend/remainder, and test-name variants).
4. Run `validate.mjs` in a real repository checkout; it remains unexecuted here.
5. Reconcile the procedure/worklog after any further batch and preserve the exact branch tip.


## Exact test-variant distinctions

Added two source-backed entries:
- Campbell's Pearson `N-1` chi-squared test: Pearson's statistic scaled by `(N - 1) / N), without continuity correction; kept distinct from ordinary Pearson chi-squared.
- Exact one-sample Kolmogorov-Smirnov test: kept distinct from the exact two-sample KS test and from asymptotic p-value variants.

The glossary now contains **181 entries** (67 labels + 114 result terms/procedures/power-design labels). The 241-key terms inventory has 127 unselected keys. A source-exact pass across all 181 entries found no locale mismatches or placeholder mismatches; all IDs are unique and all definitions/contexts are non-empty.

## Current restart point

1. Review the newest two test variants and the broader test/power definitions for statistical precision.
2. Select further high-value entries from the 127 remaining term keys only where they represent distinct concepts or materially different designs.
3. Review the 181 entries for cross-locale semantic issues and document candidates without modifying runtime locale dictionaries.
4. Run the validator from a real repository checkout and record its actual output.
5. Keep the API inventory, procedure, and work log synchronized.


## Treatment, effect, and source-phrase variant audit

Added eight concepts from the shared `FormatLocale.terms` dictionaries:
- `treatment` in network meta-analysis (intervention/treatment arm);
- `TE` as a direct treatment-effect contrast;
- distribution `location` parameter;
- the Brunner-Munzel relative-effect quantity (P(X<Y)+P(X=Y)/2);
- `AUC of {roc}`;
- difference in (pseudo)medians;
- t and z statistic values.

Attached seven exact source-phrase variants to existing concepts instead of duplicating concepts:
- `mean difference`: `difference in means`, `mean difference (x - y)`, and `difference in means between group {a} and group {b}`;
- `mean in group {a}`: `mean of x` and `mean of y`;
- `AUC difference`: `difference in AUC`;
- `difference in proportions`: `difference in proportion`.

The validator was extended to check every `sourceVariants` entry against its exact English key and all seven locale dictionaries, including placeholder parity and exact source paths. Manual validation checked 189 concept entries plus 7 variants: 196 source phrases, 0 source-value mismatches, 0 placeholder mismatches, 189 unique IDs, and no missing definitions/contexts.

### Network meta-analysis terminology finding

The API source confirms:
- `netmeta#@param TE` is “Direct treatment-effect estimates” comparing `treat1` with `treat2`.
- `pairwise.treat1` and `pairwise.treat2` are explicitly described as treatments.
- Japanese API descriptions mix 「処理」 and 「治療」 for the same network-meta-analysis concept.
- The runtime `terms` dictionary uses Japanese 「処理」 for `treatment`, while `TE` is translated 「効果量」; API prose translates TE as 「処理効果」. Simplified Chinese `TE` is 「效应量」 and Korean is 「효과 크기」, both closer to generic effect size than treatment effect.

These are potentially material semantic inconsistencies. The glossary records the source evidence and leaves the terms marked for review; no API JSON or runtime locale dictionary was changed.

The glossary now contains **189 concepts** (67 labels + 122 terms), with 7 source-phrase variants attached to existing concepts. The `FormatLocale.terms` inventory has 119 keys not yet selected.

## Current restart point

1. Review the new treatment/TE/relative-effect entries and the seven source variants; decide whether the source-variant representation is sufficiently clear.
2. Review the 49 test/procedure and 19 power/design definitions for assumptions and terminology.
3. Continue with the 119 unselected `FormatLocale.terms` keys, prioritizing concepts not just method-name variations.
4. Recheck cross-locale flags: treatment/TE, spectral phase, trend/remainder, and any new discrepancies.
5. Run `validate.mjs` in a repository checkout; it now includes source-variant validation but remains unexecuted.
6. Update this work log and procedure after the next review batch; keep the branch documentation-only.


## Japanese API glossary: network treatment and treatment-effect terms

Added two further `要確認` rows to the 1.47.0 Japanese API glossary:
- `treatment (network meta-analysis)`: candidate 「治療」 with 「介入」 as a broader alternative. This is distinct from block-design `treatment` = 「処理」 and `treatment contrasts` = 「処理対比」.
- `treatment effect (TE)`: candidate 「治療効果」 / 「介入効果」. The API defines TE as a direct contrast of `treat1` and `treat2`; current Japanese API prose says 「処理効果」, but the format `TE` label says 「効果量」, which risks conflating a treatment effect with a standardized effect size.

Added source-backed detail to `JAPANESE-TERM-AUDIT.md`. The six earlier unresolved rows remain under review; these two additions make eight context-sensitive network/analysis terminology rows in the 1.47.0 section. No API translation JSON or runtime locale dictionary was modified.


## Glossary schema version 2

Bumped `docs/translation-glossary.json` to `schemaVersion: 2` to formalize two additive capabilities:
- explicit provenance for English identity-fallback labels;
- `sourceVariants`, preserving alternate exact English keys and all seven translations under one shared concept.

Updated `validate.mjs` to require schema version 2, validate every source variant's exact locale strings and placeholders, and report the variant count. The script remains unexecuted in a repository checkout; manual source extraction verified 189 concepts plus 7 variants.


## Spectral and forecast terminology expansion

Added four terms from `FormatLocale.terms`:
- `AR ({p}) spectrum`: spectral density implied by an autoregressive model of order `{p}`;
- `Smoothed Periodogram`: smoothed periodogram estimate;
- `Raw Periodogram`: unsmoothed periodogram;
- `Forecasts from {model}`: forecast values produced by the named model.

Definitions/context distinguish model-based spectra from periodogram estimates and preserve the source placeholders. The glossary now contains **193 concepts** (67 labels + 126 terms) plus 7 source variants. Manual extraction validated 200 source phrases across all eight languages: 0 mismatches, 193 unique IDs, no missing definitions or contexts.

## Current restart point

1. Review the 193 concept definitions and seven source variants for precision, especially treatment/TE, spectral phase, and spectral/periodogram terminology.
2. Continue selectively through the 115 remaining `FormatLocale.terms` keys; prioritize distinct statistical concepts.
3. Continue the Japanese API glossary audit and cross-locale semantic review.
4. Run the validator in a repository checkout; it now checks schema v2 and source variants but has not yet been executed.
5. Preserve the documentation-only scope and keep the procedure/work log current.


## Equivalence, variance, and coefficient test terminology

Added seven concepts from `FormatLocale.terms`:
- TOST equivalence testing;
- classical equal-variance two-sample Student t test;
- one-way analysis of means;
- regression coefficient test;
- Tamhane T2' unequal-variance multiple comparison;
- chi-squared goodness-of-fit test for specified probabilities;
- median of paired differences.

Added ten more exact source variants under six shared concepts:
- TOST: one-sample, paired, and Welch two-sample;
- one-way analysis: explicit unequal-variance wording;
- regression coefficient test: z-test wording;
- one-sample t test: hyphenated English label;
- Wilcoxon rank sum: exact and continuity-corrected result labels;
- Wilcoxon signed rank: exact and continuity-corrected result labels.

Cross-checked the TOST and one-way analysis definitions against `tTOST#summary`, `tost#summary`, and `onewayTest(0)#summary` in `hypothesis-tests.json`. Definitions now state that TOST requires both one-sided tests to reject for equivalence, and distinguish pooled Student from Welch and the one-way Welch default from the equal-variance F variant.

The glossary now has **200 concepts** (67 labels + 133 terms) plus **17 source variants**. Manual extraction validated 217 source phrases across all eight locales: 0 source mismatches, 0 placeholder mismatches, 200 unique IDs, no missing definitions/contexts, and no duplicate source keys.

## Current restart point

1. Review the new TOST, one-way, coefficient, and Wilcoxon variant definitions for correctness and source-variant clarity.
2. Continue selectively through the 91 unselected `FormatLocale.terms` keys; prioritize meaningful concepts over duplicate wording.
3. Continue semantic review of the 200 concepts, especially treatment/TE, spectral phase, and any context-sensitive effect-size terminology.
4. Run `validate.mjs` in a real repository checkout; schema v2 and source-variant checks are implemented but still unexecuted.
5. Keep the branch documentation-only and preserve the latest worklog/procedure restart point.


## Z tests, family/link terms, and correction variants

Added eight concepts:
- one-sample and two-sample z tests, explicitly defined for known population standard deviations (confirmed against `zTest#summary`);
- Weibull and logistic distribution families;
- logit and identity link functions;
- Euclidean distance;
- Fisher's central mid-p exact-test method, with a note that mid-p is less conservative but does not retain the same strict exact-test size guarantee.

Added 12 exact source variants:
- asymptotic one- and two-sample Kolmogorov-Smirnov methods;
- continuity-corrected McNemar;
- continuity-corrected one-sample proportion and uncorrected two-sample proportion methods;
- Williams- and Yates-corrected G tests;
- three linear-regression funnel-asymmetry formulations;
- one-sided Fisher mid-p;
- uncorrected Mantel-Haenszel.

Generalized the associated concept definitions so exact/asymptotic and corrected/uncorrected renderings are variants of the same underlying procedure, rather than duplicated concepts.

The glossary now contains **208 concepts** (67 labels + 141 terms) and **29 source variants** attached to 19 concepts. The 241-key `FormatLocale.terms` inventory has 71 unselected keys. Manual validation checked 237 source phrases across all eight locales: 0 source mismatches, 0 placeholder mismatches, 208 unique IDs, no duplicate source keys, and no missing definitions or contexts.

## Current restart point

1. Review the new z-test, distribution/link, Euclidean, and Fisher mid-p definitions.
2. Review the 29 source variants for whether each variant belongs under its base concept and whether the context text is specific enough.
3. Continue selectively through the 71 unselected `FormatLocale.terms` keys; avoid low-value generic labels and punctuation/capitalization-only variants.
4. Continue cross-locale semantic review of treatment/TE, spectral phase, and other potentially misleading terms.
5. Run `validate.mjs` in a repository checkout; it now checks schema v2 and all source variants but has not yet been executed.


## Post-Friedman multiple-comparison methods

Added four procedures whose English labels and API summaries were cross-checked in `multiple-comparisons.json`:
- Shirley-Williams: nonparametric ordered dose-trend test based on Shirley's method and Williams's reranking approach.
- Conover all-pairs: post-Friedman pairwise comparisons in a balanced complete-block design.
- Nemenyi-Wilcoxon-Wilcox all-pairs: post-Friedman all-pairs mean-rank comparisons.
- Nemenyi-Wilcoxon-Wilcox-Miller many-to-one: post-Friedman comparisons of each treatment against the control/first group.

Definitions include the design and comparison target. The glossary now contains **212 concepts** (67 labels + 145 terms) and 29 source variants. Of the 241 term keys, 174 are represented by 145 primary keys plus 29 source variants; **67 remain unselected**. Manual validation checked 241 total source phrases (212 concepts + 29 variants) across all eight locales with 0 source/placeholder mismatches and no missing definitions/contexts.

## Current restart point

1. Review the four new post-Friedman procedure definitions against the API descriptions, especially the control-group convention in the many-to-one procedure.
2. Review the 29 source variants for design/correction specificity.
3. Continue with the 67 unselected term keys only where they add a distinct statistical concept or result interpretation.
4. Continue cross-locale review of treatment/TE, spectral phase, and other terminology concerns.
5. Run `validate.mjs` in a repository checkout; it remains unexecuted here.
6. Refresh the handoff branch tip after the next substantial batch.


## ROC bootstrap and fixed-coordinate test terminology

Added three concepts and three correlated-curve source variants after tracing the actual implementation in `src/htest/rocTest.ts` and `src/htest/roc.ts`:
- Bootstrap test for two ROC curves: compares full or partial AUCs; correlated curves use shared resamples, unpaired curves separate resamples.
- Specificity test for two ROC curves: fixes a specificity coordinate and compares sensitivity at that coordinate.
- Sensitivity test for two ROC curves: fixes a sensitivity coordinate and compares specificity at that coordinate.
- Each concept has a correlated/paired source variant.

Important naming caveat: the source method names “Specificity test” and “Sensitivity test” name the fixed coordinate, not the statistic being compared. The definition notes make this explicit to prevent a false interpretation across all locales.

The glossary now contains **215 concepts** (67 labels + 148 terms) and **32 source variants** attached to 22 concepts. Of the 241 `FormatLocale.terms` keys, 180 are represented (148 primary keys + 32 variants); **61 remain unselected**. Manual source extraction validated 247 source phrases across eight languages: 0 mismatches, 0 placeholder mismatches, 215 unique IDs, no duplicate source keys, and no missing definitions or contexts.

## Current restart point

1. Review the ROC coordinate-test definitions against the implementation, especially the fixed-coordinate interpretation and paired/unpaired resampling.
2. Review the 32 source variants and their contexts for design specificity.
3. Continue through the 61 unselected term keys selectively; do not add generic display labels or unverified variants.
4. Continue cross-locale semantic review of treatment/TE, spectral phase, and ROC labels.
5. Run `validate.mjs` in a repository checkout; it remains unexecuted.
6. Update `HANDOFF.md` with the current branch tip and counts after the next batch.


## Japanese glossary: ROC fixed-coordinate test names

Added three Japanese API glossary rows for bootstrap ROC comparison, specificity-at-fixed-specificity, and specificity-at-fixed-sensitivity semantics. The implementation in `rocTest.ts` confirms that `method: "specificity"` fixes specificity and compares sensitivity, while `method: "sensitivity"` fixes sensitivity and compares specificity. The literal method labels are potentially misleading in all locales; the Japanese documentation now explains the fixed coordinate and the compared quantity separately. No locale dictionary was modified.


## Current authoritative restart point (after ROC terminology audit)

- Glossary: **215 concepts** (67 labels + 148 terms) and **32 source variants** attached to 22 concepts.
- The 241 `FormatLocale.terms` keys have 180 selected keys (148 primary + 32 variants); **61 remain unselected**.
- Manual source check: 247 phrases across all eight locales; 0 translation/source mismatches, 0 placeholder mismatches, 215 unique IDs, no duplicate source keys, no missing definitions/contexts.
- ROC fixed-coordinate definitions are now grounded in `src/htest/rocTest.ts` and `src/htest/roc.ts`; Japanese API glossary explains the counterintuitive fixed-coordinate naming.
- Network meta-analysis treatment/TE and spectral phase issues remain documented review flags.
- `validate.mjs` includes schema v2, source variants, placeholder parity, label/term key parity, API JSON completeness, and protected-token parity, but has not been run in a repository checkout.

Next:
1. Review the ROC method definitions and Japanese wording.
2. Continue the remaining 61 term keys only where they add a distinct statistical concept.
3. Review 32 source variants for semantic/context specificity.
4. Run the validator in a repository checkout and record its actual output.
5. Update `HANDOFF.md` with the exact current branch HEAD before ending the session.


## Full Japanese API translation inventory recheck

Fetched and checked all 27 `docs/ja/api/*.json` files from the branch:
- 12,201 records total.
- 0 missing/empty English descriptions.
- 0 missing/empty Japanese descriptions.
- 1 protected-token mismatch: `meta-analysis.json:MetaResult.studlab#summary`, where English mentions TE/seTE as plain text but Japanese wraps both in inline code. This is the existing documented exception and is not a placeholder/code-block token loss.

The validation batches sum to 12,201 records (896 + 2,593 + 3,452 + 1,121 + 2,382 + 1,757). The full 27-file inventory is now covered, superseding the earlier 16-file subset.

Attempted to run `validate.mjs` in a container checkout, but cloning the repository failed because the container cannot resolve `github.com`. Therefore the script remains unexecuted; the manual GitHub-source checks above are not being represented as an execution of the script.

## Current authoritative restart point

- Branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`.
- Glossary: 215 concepts (67 labels + 148 terms), 32 source variants attached to 22 concepts.
- `FormatLocale.terms`: 241 keys; 180 covered (148 primary + 32 variants); 61 remain unselected.
- Source/placeholder validation: 247 phrases, 0 mismatches, 215 unique IDs, no duplicate source keys, no missing definitions or contexts.
- API translation inventory: 27 files, 12,201 records, no missing English/Japanese values, one documented protected-token formatting exception.
- Validator script exists but remains unexecuted due the unavailable container network.
- Current review flags: treatment/TE, spectral phase, ROC fixed-coordinate naming, trend/remainder, and selected Japanese API glossary terms.

Next:
1. Review 61 remaining term keys selectively.
2. Review the 32 source variants and definitions for context precision.
3. Continue cross-locale terminology review.
4. If a repository checkout becomes available, run `node experiments/translation-glossary/validate.mjs` and record its output.
5. Refresh `HANDOFF.md` with the current exact branch HEAD.


## Binomial power and mid-p interval methods

Added two concepts:
- one-sample binomial-proportion power calculation using the arcsine transformation;
- median-unbiased binomial proportion estimate with a mid-p exact confidence interval.

Added two source variants:
- lowercase `difference of proportion power calculation for binomial distribution (arcsine transformation)` under the existing two-proportion difference power concept;
- `approximate correlation power calculation (arctangh transformation)` under the correlation power concept. The English key contains the apparent typo `arctangh`; the mathematical transformation is Fisher's `arctanh`. The exact key and locale values are preserved and the likely typo is explicitly flagged.

The glossary now contains **217 concepts** (67 labels + 150 terms) and **34 source variants**. The 241 `FormatLocale.terms` keys have 184 selected keys (150 primary + 34 variants); **57 remain unselected**. Manual validation checked 251 source phrases across eight languages with 0 source mismatches, 0 placeholder mismatches, 217 unique IDs, no duplicate source keys, and no missing definitions/contexts.

## Current authoritative restart point

- Branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`.
- Glossary: 217 concepts (67 labels + 150 terms), 34 source variants attached to 22 concepts.
- `FormatLocale.terms`: 241 keys; 184 covered (150 primary + 34 variants); 57 remain unselected.
- Source/placeholder validation: 251 phrases, 0 mismatches, 217 unique IDs, no duplicate source keys, no missing definitions or contexts.
- API translation inventory: 27 files, 12,201 records, no missing English/Japanese values, one documented protected-token formatting exception.
- `validate.mjs` includes schema v2 and source variant checks, but remains unexecuted because a repository checkout could not be obtained in the container.
- Known review flags: network-meta-analysis treatment/TE, spectral phase, ROC fixed-coordinate labels, source spelling `arctangh`, trend/remainder, and context-sensitive Japanese API terms.

Next:
1. Review the 34 source variants and their contexts.
2. Continue selectively through the 57 unselected term keys.
3. Continue cross-locale semantic review of the flagged terms.
4. Run the validator if a repository checkout becomes available.
5. Refresh `HANDOFF.md` with the exact current branch HEAD before ending.


## Hessian and t-test method labels

Added the Hessian matrix concept, grounded in `hessian#summary` and optimization API descriptions: it is the matrix of second-order partial derivatives of a scalar-valued function and is used to characterize curvature and refine/assess optima.

Added five source variants:
- `t tests with pooled SD` under the pooled-variance Student t-test concept;
- `" Two Sample t-test"` under the pooled-variance Student t-test;
- `" Two Sample TOST"` under the pooled-variance two-sample TOST;
- `Log-transformed Welch Two Sample t-test`;
- `Bootstrapped Welch Two Sample t-test`.

The two leading-space strings are intentionally emitted by the implementation for R-compatible pooled-variance method labels; source comments explicitly state that the leading space is intentional. They are not treated as accidental whitespace to be trimmed.

The glossary now has **218 concepts** (67 labels + 151 terms) and **39 source variants** attached to 22 concepts. Of the 241 term keys, 190 are covered (151 primary + 39 variants), leaving **51 unselected**. Manual validation checked 257 source phrases across eight locales: 0 source mismatches, 0 placeholder mismatches, 218 unique IDs, no duplicate source keys, and no missing definitions or contexts.

## Current authoritative restart point

- Branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`.
- Glossary: 218 concepts (67 labels + 151 terms), 39 source variants attached to 22 concepts.
- `FormatLocale.terms`: 241 keys; 190 covered (151 primary + 39 variants); 51 remain unselected.
- Source/placeholder validation: 257 phrases, 0 mismatches, 218 unique IDs, no duplicate source keys, no missing definitions or contexts.
- API translation inventory: 27 files, 12,201 records, no missing English/Japanese values, one documented protected-token formatting exception.
- `validate.mjs` includes schema v2 and source variant checks, but remains unexecuted because the container cannot clone the repository.
- Known review flags: treatment/TE, spectral phase, ROC fixed-coordinate names, `arctangh` source typo, trend/remainder, and context-sensitive Japanese API terms.

Next:
1. Review the 39 source variants for semantic and contextual correctness.
2. Continue through the 51 remaining term keys selectively.
3. Continue cross-locale review of the flagged terms.
4. Run `validate.mjs` if a repository checkout becomes available.
5. Refresh `HANDOFF.md` with the exact current branch HEAD.


## Poisson rate exposure and Brunner-Munzel statistic labels

Added the `time base` concept from the Poisson test API. `PoissonTestOptions.T` is the positive finite exposure duration associated with each count; one-sample rate tests use one time base, and two-sample tests may use one per sample. This is more precise than describing it as a generic time unit.

Added `Brunner-Munzel Test Statistic` as a source variant under the Brunner-Munzel test concept. The context explicitly distinguishes the test statistic from the relative-effect estimate (P(X<Y)+P(X=Y)/2).

The glossary now contains **219 concepts** (67 labels + 152 terms) and **40 source variants** attached to 22 concepts. Of 241 term keys, 192 are covered (152 primary + 40 variants), leaving **49 unselected**. Manual validation checked 259 source phrases across eight locales with 0 source mismatches, 0 placeholder mismatches, 219 unique IDs, no duplicate source keys, and no missing definitions/contexts.

## Current authoritative restart point

- Branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`.
- Glossary: 219 concepts (67 labels + 152 terms), 40 source variants attached to 22 concepts.
- `FormatLocale.terms`: 241 keys; 192 covered (152 primary + 40 variants); 49 remain unselected.
- Source/placeholder validation: 259 phrases, 0 mismatches, 219 unique IDs, no duplicate source keys, no missing definitions or contexts.
- API translation inventory: 27 files, 12,201 records, no missing English/Japanese values, one documented protected-token formatting exception.
- `validate.mjs` includes schema v2 and source variant checks but remains unexecuted because a repository checkout could not be obtained in the container.
- Review flags: treatment/TE, spectral phase, ROC fixed-coordinate labels, `arctangh` source typo, trend/remainder, and context-sensitive Japanese API terms.

Next:
1. Review the 40 source variants for semantic/context precision.
2. Review the 49 unselected term keys and deliberately exclude generic labels, status messages, and whitespace-only artifacts where appropriate.
3. Continue cross-locale semantic review of the flagged concepts.
4. Run `validate.mjs` if a repository checkout becomes available.
5. Refresh `HANDOFF.md` with the exact branch HEAD before ending.


## Kendall tie-corrected concordance coefficient label

Reviewed the remaining `Kendall's coefficient of concordance Wt` key against the existing `kendallConcordanceW` concept and the seven locale dictionaries. This is not a separate agreement construct: it is the tie-corrected rendering of Kendall's coefficient of concordance, whereas the `W` label is the uncorrected form. The public DescTools reference manual documents that Kendall's W can be corrected for ties and that the tie-corrected output uses `Wt` (the `correct` option); this supports retaining the exact `Wt` phrase as a source variant while explicitly recording the correction in its context. The manual was used as documentation only; no package implementation/source was consulted or copied.

Added `Kendall's coefficient of concordance Wt` as a source variant under `kendallConcordanceW`. Its exact English key and all seven existing locale values were independently read from their respective `src/format/*.ts` dictionaries. The main concept note now distinguishes `Wt` (tie-corrected) from `W` (uncorrected). No locale dictionary or runtime/API translation was changed.

The branch's `src/htest/rankTests.ts` implementation was also checked for its Friedman rank-sum treatment of ties; this is supporting statistical context, not evidence that rStats.js implements a standalone Kendall-W procedure. The glossary entry is cataloguing the existing format-term key, not claiming a new API function or call site.

Clean-room note: a web search result also surfaced an R source excerpt for an unrelated package. It was not read as evidence, used, or copied. The terminology decision above relies on the public help documentation and the repository's own locale dictionaries only.

The glossary now contains **219 concepts** (67 labels + 152 terms) and **41 source variants** attached to 23 concepts. Of the 241 `FormatLocale.terms` keys, 193 are represented (152 primary + 41 variants); **48 remain unselected**. The previous manual source check covered 259 phrases; the additional Wt phrase was checked against all seven locale dictionaries, giving 260 checked phrases in total. No source mismatch, placeholder mismatch, duplicate selected key, or missing definition/context was found in this increment. `validate.mjs` remains unexecuted in a repository checkout; this is a manual source audit, not a claim that the script passes.

## Current authoritative restart point

- Repository: `numero-uno-jpn/rStats.js`.
- Working branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`.
- Starting branch tip for this increment: `4df73b4932258562984413c719ea3f82400344bb`.
- At that comparison, the work branch was 148 commits ahead and 3 behind the base branch (merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`). No merge/rebase was performed.
- Glossary: 219 concepts (67 labels + 152 terms), 41 source variants attached to 28 concepts.
- `FormatLocale.terms`: 241 keys; 193 covered (152 primary + 41 variants); 48 remain unselected.
- Source/placeholder audit: 260 phrases checked across eight languages; 0 mismatches; 219 unique IDs; no duplicate selected keys; no missing definitions or contexts.
- Japanese API translation inventory: 27 files and 12,201 records; no missing English/Japanese values; one documented protected-token formatting exception.
- `validate.mjs` has not been executed in a repository checkout. Do not report it as passing.
- Outstanding semantic review flags: network-meta-analysis treatment/TE, spectral phase, ROC fixed-coordinate naming, source spelling `arctangh`, trend/remainder, and context-sensitive Japanese API terms.
- The 48 unselected term keys remain deliberately unselected pending call-site review; do not add generic labels, parameter/value names, status strings, warnings, or near-duplicate labels mechanically.

Next:
1. Review the 41 source variants for semantic/context precision.
2. Review the 48 remaining term keys in their actual result contexts; add only distinct statistical concepts or genuinely informative variants.
3. Continue cross-locale semantic review of the flagged concepts.
4. Run `node experiments/translation-glossary/validate.mjs` only when a repository checkout is available, and record the actual output.
5. Refresh this handoff's verified content checkpoint and the work log after each substantial batch.


### Restart-count correction

A structural recount of `docs/translation-glossary.json` found that the 41 source variants are attached to **28** concept entries, not 23 as stated in the immediately preceding restart note. The concept count, variant count, selected-key count, and remaining-key count are unchanged. The current summary and handoff have been corrected to use the JSON-derived host count.


## Selective review of remaining FormatLocale.terms keys

Re-established the branch at `13813c25d10581600bdf916e0f0e9eed1e61e6b6` before writing. The branch was 157 commits ahead and 3 behind `chatgpt/w147-c1` at that point; no merge or rebase was performed.

Reviewed the remaining inventory as a classification problem rather than a quota. Four exact keys were judged useful as distinct display phrasings of existing concepts, not as new statistical constructs:

- `median of x` → `median`: makes the sample being summarized explicit.
- `test statistic` → `statistic`: names the inferential role of the reported statistic.
- `num df` → `numerator df`: abbreviated label for the numerator degrees of freedom.
- `denom df` → `denominator df`: abbreviated label for the denominator degrees of freedom.

Added these as source variants under `median`, `statistic`, `numdf`, and `dendf`. Exact locale strings were read independently from the seven corresponding dictionaries; no locale was used as a pivot. The existing translations for the degrees-of-freedom abbreviations are identical to their full-label concepts in all seven locales; this is recorded as exact transcription, not independent linguistic review.

The other 44 unselected keys were retained as exclusions for now. They are predominantly generic option/method names, explanatory sample-size text, group-indexed labels, hypothesis-direction values, status/error messages, and generic parameter/variable descriptors. These should not be promoted to concepts without evidence of stable statistical meaning and actual result context. The remaining-key inventory remains intact so later call-site review can make a reasoned decision.

Current glossary totals after this increment: 219 concepts (67 labels + 152 selected terms), 45 source variants attached to 32 concepts; 197 of 241 `FormatLocale.terms` keys are represented (152 primary terms + 45 variants); **44 remain unselected**.

Manual checks: 264 unique source phrases (219 primary entries include labels as well as terms; selected terms comprise 152 primary term keys plus 45 variants, while label coverage is tracked separately). No duplicate selected source keys were introduced. `validate.mjs` has still not been run in a repository checkout; this increment is not a test-pass claim.

## Current restart point

- Branch: `chatgpt/statistical-glossary`.
- HEAD after this increment: `11a2c9ec91213de56114ba83f1d92f4f2ef4e23c` before this count-correction commit.
- Latest inventory decision: four source variants added; 44 unselected term keys retained for contextual review.
- Next: continue the 44-key call-site audit, then audit the 45 source variants for semantic/context precision. Continue the cross-locale semantic review flags and Japanese API glossary audit. Run the validator only in an actual checkout and record its real output.


## Coefficient-symbol and p-value label review

Reviewed three further unselected keys by checking their exact values in all seven locale dictionaries:

- `p` is rendered as a p-value in every locale (`p 値`, `valeur p`, `p-Wert`, `valor p`, `p 值`, `p 값`, `valor-p`). It is therefore a compact source variant of the existing `pValue` concept, not a generic probability parameter.
- `rho` is retained as the standalone coefficient symbol for Spearman's rank correlation coefficient (Spearman's rho, ρ). Added the `spearmanRho` concept.
- `tau` is retained as the standalone coefficient symbol for Kendall's rank correlation coefficient (Kendall's tau, τ), based on concordant/discordant pairs. Added the `kendallTau` concept.

All seven locale dictionaries render `rho` and `tau` unchanged, as expected for these mathematical symbols. The concepts distinguish them by their statistical definitions and output context; they are not generic Greek-letter parameters. No runtime locale files were modified.

The inventory now has 221 concepts: 67 labels and 154 primary term concepts, plus 46 source variants. Thus 200 of 241 term keys are represented (154 + 46); **41 remain unselected**. The three decisions above are evidence-backed and do not imply that the other generic method/status/option labels should be added.

Manual audit: 267 unique source phrases (221 primary entries + 46 source variants). No duplicate IDs or source keys were introduced. Validator execution remains pending a repository checkout.



## Cross-map label/term key reconciliation

The remaining-key audit identified five term keys whose display wording is also represented by an existing result-property label concept: `mean`, `correlation`, `variance`, `standard deviation`, and `statistic`. These are not new statistical concepts, but they are real, distinct keys in `FormatLocale.terms`. I fetched the seven locale dictionaries and compared each term-map value directly with the corresponding existing label concept translation. All five matched exactly in all seven locales.

Added each term-map key as a source variant under its existing concept:
- `mean` → `mean`
- `correlation` → `correlation`
- `variance` → `variance`
- `standard deviation` → `sd`
- `statistic` → `statistic`

The `statistic` term-map key coexists with the `test statistic` variant on the same concept; the host primary `statistic` comes from the label dictionary, while both variants are exact term-map keys. This is a cross-map provenance distinction, not a duplicate within one map.

The glossary now has 221 concepts (67 labels + 154 primary term concepts) and 51 source variants attached to 37 concepts. It represents 205 of 241 term keys (154 + 51), leaving **36** unselected. There are 272 primary/variant source records (221 concepts + 51 variants); 271 distinct English display strings because the term-map `statistic` key shares its spelling with the label-map host. No duplicate concept IDs or duplicate keys within the same source map were introduced.

Manual source checks compared all five new term-map values against the corresponding seven locale dictionaries and the host translations; all 35 comparisons matched. Validator execution remains pending a repository checkout.


## Authoritative restart point — current

- Repository: `numero-uno-jpn/rStats.js`.
- Branch: `chatgpt/statistical-glossary`; comparison branch: `chatgpt/w147-c1`.
- Verified starting tip for this final audit batch: `5e9574fc1628e94bf73c625cb492a2c843455626`.
- The branch comparison at that tip was 179 commits ahead and 3 behind the comparison branch; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. No merge or rebase was performed.
- Current glossary: 221 unique concepts (67 label concepts + 154 primary term concepts), 51 source variants attached to 37 concepts.
- The 241 `FormatLocale.terms` keys: 205 covered (154 primary term keys + 51 variants); **36 remain unselected**.
- Source records: 272 (221 primary concept records + 51 variants); 271 distinct English display strings because the `statistic` term-map key shares its spelling with the label-map host. There are no duplicate concept IDs or duplicate keys within the same source map.
- Five cross-map keys (`mean`, `correlation`, `variance`, `standard deviation`, `statistic`) were compared with their label concepts; all 35 locale-to-host comparisons matched.
- The three coefficient/probability labels (`p`, `rho`, `tau`) were checked in all seven locale dictionaries and classified as one p-value variant and two distinct coefficient concepts.
- The four additional display variants (`median of x`, `test statistic`, `num df`, `denom df`) were checked in all seven locale dictionaries.
- `validate.mjs` has not been executed in a repository checkout. Do not report it as passing.
- No runtime code, locale dictionaries, API translation JSON, generated files, or tests were modified in this increment.

Next:
1. Review the remaining 36 keys in their actual call-site contexts; do not add generic options, statuses, messages, or parameter labels without statistical value.
2. Review all 51 source variants for semantic/context precision, especially corrected/uncorrected, exact/asymptotic, design-specific labels, and map-crossing variants.
3. Continue the cross-locale semantic audit of treatment/TE, spectral phase, trend/remainder, ROC fixed-coordinate labels, and Japanese API terminology flags.
4. Run the validator only in an actual repository checkout and record its real output.


## Final checkpoint after inventory-file integrity repair

- Last full content-audit tip immediately before the final WORKLOG/HANDOFF refresh: `2870d4f7eed3c2ca6a3d8783e47b2614c0796c85`.
- At that content-audit tip, branch comparison was 183 commits ahead and 3 behind `chatgpt/w147-c1`; merge base remains `c78ef2610949a9b676c9eda27c5de31a4016ac27`. No merge/rebase.
- Re-parsed the complete inventory section independently: exactly 241 unique English keys. The decision annotations are now formatted separately and cannot be mistaken for inventory rows.
- Verified 154 primary term concepts + 51 term source variants = 205 covered keys; 36 unselected keys remain.
- Verified 221 unique concept IDs, 37 variant-host concepts, 272 source records, and no duplicate keys within either source map.
- The source inventory, overview, handoff, and glossary JSON agree on all current totals. The final WORKLOG/HANDOFF refresh commits follow this content-audit checkpoint; the current branch tip is reported in the chat response.


## Concept-boundary and source-variant context audit

Re-established the work branch at `930d14da4a69d2a5ec51f53978f60f021947a7e1`; the comparison branch remains `chatgpt/w147-c1`. The branch is still 3 commits behind the comparison branch (merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`). No merge or rebase was performed.

### TOST concept boundary correction

The previous glossary grouped `One Sample TOST`, `Paired TOST`, and `Welch Two Sample TOST` as source variants of `Two Sample TOST`. That was too broad: the labels denote different inferential targets/designs or variance assumptions, not just alternative renderings of one two-sample procedure. The glossary now gives them separate concept entries:

- `One Sample TOST`: one population mean assessed against a fixed reference value and prespecified equivalence bounds.
- `Paired TOST`: the population mean of within-pair differences assessed against equivalence bounds.
- `Welch Two Sample TOST`: two independent population means assessed without assuming equal variances.
- The original `Two Sample TOST` entry is explicitly the pooled-variance independent two-sample procedure. The exact source key with a leading space (` Two Sample TOST`) remains a source variant because it is the R-compatible method string for that pooled-variance procedure.

This separates the equivalence-test framework from the design-specific estimand and variance model. It avoids implying that a one-sample or paired equivalence test is merely a display spelling of the pooled two-sample test.

The promoted entries preserve the exact original source metadata and all seven existing locale translations. Each of the 21 locale values (3 source keys × 7 locales) was compared directly against its own `src/format/*.ts` dictionary; all 21 matched. No locale was used as a translation pivot.

### Source-variant context precision

Replaced generic “alternate result phrase” and “method/design variant” boilerplate with specific descriptions for:
- mean differences, including the sign convention of `mean difference (x - y)` and the group ordering in `difference in means between group {a} and group {b}`;
- sample-specific means of x and y;
- difference-in-proportion and AUC-difference wording;
- one-sample t-test spelling variant;
- log-transformed and bootstrap Welch two-sample t-test labels;
- exact and continuity-corrected Wilcoxon rank-sum and signed-rank variants;
- Welch-type one-way analysis without equal-variance assumption;
- z-reference regression-coefficient testing.

The audit confirms **zero remaining source variants with the generic boilerplate context patterns**. This does not mean every translation has received independent specialist-language review; all entries retain the honest status `transcribed-not-independently-reviewed`.

### Structural and source checks

- 224 concepts: 67 result-property labels + 157 primary `FormatLocale.terms` concepts.
- 48 source variants attached to 37 concepts.
- 205 of 241 term keys represented (157 primary + 48 variants); 36 intentionally remain unselected.
- 272 primary/variant source records (224 + 48); 271 distinct English display strings because the term-map `statistic` key shares its spelling with the label-map host.
- 224 unique IDs; no missing IDs, empty primary contexts, or empty primary translations in the structural check.
- All 48 source variants have non-empty, non-boilerplate contexts.
- No runtime source, locale dictionary, API translation JSON, generated file, or test was modified.

### Validation limits

The 21 newly promoted locale values were directly compared with the seven source dictionaries. The JSON structure and variant-context patterns were checked through the connector-returned file content. The repository validator `experiments/translation-glossary/validate.mjs` was **not run**: there is no actual repository checkout/runtime in this workflow. Do not treat the manual checks as a validator pass or as a full independent linguistic review.

### Authoritative restart point

- Work branch: `chatgpt/statistical-glossary`.
- Latest branch HEAD after this batch: `0d265437fac1e088f3437267733148b75e314bcd` (the HANDOFF refresh; WORKLOG is being updated in the following commit).
- Base: `chatgpt/w147-c1`; branch was last compared at the starting tip as 187 commits ahead / 3 behind, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. No merge/rebase.
- Current totals: 224 concepts, 48 variants, 205/241 term keys covered, 36 unselected.
- Next: inspect the remaining unselected term keys at actual call sites; review the Brunner-Munzel test/statistic boundary and remaining source-variant concept boundaries; continue the cross-locale semantic audit for treatment/TE, spectral phase, trend/remainder, and ROC fixed-coordinate terminology. Do not change runtime/API translations on this branch.
- Validator remains unexecuted; do not claim it passes.


## Brunner-Munzel test/statistic concept boundary

The previous glossary placed the exact source phrase `Brunner-Munzel Test Statistic` under the `Brunner-Munzel Test` concept as a source variant. This conflated the test procedure with the numerical test statistic it reports. The repository's `src/htest/brunnerMunzelTest.ts` API documentation and result construction make the distinction explicit: the procedure tests the null relative effect P(X<Y)+P(X=Y)/2 = 1/2; `statisticName` is `Brunner-Munzel Test Statistic`; and `estimateNames` is the separate `P(X<Y)+.5*P(X=Y)` relative-effect estimate. The implementation's published-formula comment describes W as a studentized statistic evaluated against a t reference distribution with Satterthwaite degrees of freedom.

The phrase is now a separate `brunnerMunzelStatistic` concept. The original `brunnerMunzelTest` entry remains the test procedure and retains its relative-effect inferential target; the existing `relativeEffect` concept continues to represent the estimate. This produces three correctly separated concepts: procedure, test statistic, and effect estimate.

All seven locale translations of `Brunner-Munzel Test Statistic` were directly compared with their own source dictionaries; all 7 matched. No locale dictionary or runtime/API translation was changed.

Updated totals: **225 concepts** (67 labels + 158 primary term concepts), **47 source variants** attached to 37 concepts; 205 of 241 term keys covered (158 + 47), **36 remain unselected**. The total source-record count remains 272 and there are 271 distinct English display strings.

The repository validator remains unexecuted because there is no checkout/runtime in this workflow. This was a direct source-dictionary comparison and concept audit, not a validator pass or independent linguistic review.


## Correction: distinguish the `labels.p` and `terms.p` source maps

A complete source-map audit exposed an error in the earlier coefficient-symbol review. The `p` label was incorrectly read from `FormatLocale.labels` and then attributed to the separate `FormatLocale.terms` key. These are distinct dictionaries and, despite sharing the English key, their values differ in every non-English locale:

- `FormatLocale.labels.p`: p-value translations (`p 値`, `valeur p`, `p-Wert`, `valor p`, `p 值`, `p 값`, `valor-p`).
- `FormatLocale.terms.p`: the literal `p` in all seven locales.

The `pValue` primary concept remains correct because it is sourced from the result-property label `pValue`. The erroneous `p` source variant has been removed. The term-map key `p` is now correctly left among the unselected inventory keys pending a call-site that establishes whether it denotes a probability parameter, a result-name symbol, or something else. No speculative concept was created.

This correction also triggered a full source-to-glossary audit. I fetched all seven locale dictionaries and parsed their `labels` and `terms` objects separately, then compared every primary entry and source variant against its exact source map and translation key:

- 225 unique concept IDs; 67 label concepts and 158 primary term concepts.
- 46 source variants attached to 35 concepts.
- 271 source records × 7 locales = **1,897 exact comparisons; zero mismatches**.
- The seven dictionaries each have 241 `terms` keys and 715 `labels` keys; all seven term key sets are identical.
- 204 of 241 term keys are covered (158 primary + 46 variants); **37 remain unselected**, including the term-map `p` key.
- There are 271 source records and 266 distinct English display strings. Exactly five strings are shared across the label and term maps: `mean`, `correlation`, `variance`, `standard deviation`, and `statistic`. These are separate source-map records, not duplicate keys within a map.
- No missing concept IDs, empty primary contexts, or empty primary locale values were found.

The earlier statement that the term-map `p` key is a p-value variant is superseded and must not be reused. The source-map distinction is now documented in `FORMAT-TERMS-INVENTORY.md` and `PROCEDURE.md`, and the current counts are refreshed in the overview and handoff.

Validation boundary: this was a direct, programmatic comparison of the connector-fetched source dictionary objects against the glossary. It is not execution of `validate.mjs` in a repository checkout and is not an independent specialist-language review. The validator remains unexecuted.

### Current restart point after source-map audit

- Branch: `chatgpt/statistical-glossary`; comparison branch: `chatgpt/w147-c1`.
- Latest preceding commit before this WORKLOG entry: `2c1c467c667c7585e8f4e343d34e0c6c2ff632df`.
- Current totals: 225 concepts (67 labels + 158 primary terms), 46 variants attached to 35 concepts, 271 source records, 266 distinct English display strings.
- Term coverage: 204/241; 37 unselected, including `p` pending actual call-site context.
- Direct locale audit: 1,897 comparisons, zero mismatches; validator not executed.
- Next: inspect actual source call sites for the remaining 37 term keys; continue checking concept boundaries and specialist terminology. Preserve the distinction between `FormatLocale.labels` and `FormatLocale.terms` throughout all audits.


## Sample-proportion estimate names: call-site resolution of `p`

The prior source-map correction correctly established that `FormatLocale.terms.p` is not translated as a p-value, but the key had been left unselected pending its call-site. I located the actual result construction in `src/htest/propTest.ts`:

- For one group, `names` is the exact string `p`.
- For multiple groups, `names` is built as `prop ${i + 1}` for each retained original group index.
- The result stores those names in `estimateNames`, alongside the observed proportion estimates (`phat`).

`src/format/render.ts` confirms how the dynamic term key works: it first resolves exact keys, then checks placeholder templates such as `prop {n}`. Thus `prop 1` and `prop 2` are exact localized estimate-name keys, while `prop {n}` handles other group indices. The `{n}` placeholder is the original 1-based group index, not a sample size.

The glossary now adds `sampleProportion` with `p` as the primary source phrase and `prop {n}`, `prop 1`, and `prop 2` as source variants. Its definition is the observed success proportion x/n. The context and note explicitly distinguish this from (a) the p-value property label `FormatLocale.labels.p` and (b) the hypothesized population proportion supplied through the `propTest` option `p`. This corrects the earlier uncertainty without conflating the two dictionaries.

The four source strings and their seven locale translations were checked directly against `src/format/{ja,fr,de,es,zh,ko,pt}.ts`; all 28 comparisons matched. The full glossary-to-source comparison was then rerun:

- 226 unique concepts: 67 label concepts + 159 primary term concepts.
- 49 source variants attached to 36 concepts.
- 275 source records × 7 locales = **1,925 exact comparisons, zero mismatches**.
- Placeholder parity across all 1,925 locale values: **zero mismatches**.
- No duplicate source keys within either dictionary map after resolving each entry's exact `translationKey`.
- 208 of 241 term keys represented (159 primary + 49 variants); **33 remain unselected**.
- 275 source records and 270 distinct English display strings; five strings are intentionally shared across label and term maps (`mean`, `correlation`, `variance`, `standard deviation`, `statistic`).

No runtime source, locale dictionary, API translation JSON, generated file, or test was modified. The repository validator remains unexecuted because no checkout/runtime is available through this workflow. This manual source check does not claim independent specialist-language review.

### Current restart point after sample-proportion audit

- Branch: `chatgpt/statistical-glossary`; base: `chatgpt/w147-c1`; do not merge/rebase without explicit authorization.
- Current content: 226 concepts, 49 variants, 275 source records; 208/241 term keys covered and 33 unselected.
- Source audit: 1,925 exact locale comparisons, zero mismatches; placeholder parity zero mismatches; no duplicate source keys within either map.
- `FormatLocale.terms.p` is the observed sample-proportion estimate name, not a p-value. Keep it distinct from `FormatLocale.labels.p` and from the `propTest` null-proportion option.
- Next: continue call-site review of the remaining 33 term keys, then audit the unresolved treatment/TE, spectral phase, trend/remainder, and Japanese API terminology flags. Do not change runtime/API translations on this branch.


## ANOVA result-family term and remaining-key triage

The previously unselected `anova` term was promoted to `analysisOfVariance`. The call site in `src/models/anovaSequential.ts` returns sequential and model-comparison ANOVA tables through `reported("anova", ...)`; the corresponding model APIs are `anova()` and `aovSummary()`. The concept definition describes analysis of variance as partitioning variation across model terms and residuals; the context is deliberately restricted to the ANOVA result family, not every test comparing group means. Its seven translations were checked directly against the locale dictionaries (7/7 matched).

The 32 remaining unselected `FormatLocale.terms` keys were triaged by function rather than translated mechanically:
- 11 generic descriptors/object labels;
- 5 sample-size/design explanatory strings;
- 4 convergence/fit/threshold messages;
- 2 decision/status labels;
- 10 method, data-type, or direction descriptors.

The detailed exact-key grouping and rationale are now recorded in `FORMAT-TERMS-INVENTORY.md`. This is a conservative triage, not a claim that every one of the 32 call sites has been traced. The remaining meaningful candidates (`rejected`/`not rejected`, `exact`, `analytical`, etc.) should only be promoted after the source result field that emits them is confirmed. The already-resolved `p`/`prop {n}`/`prop 1`/`prop 2` and `anova` keys are excluded from this remainder.

Totals after the ANOVA addition: **227 concepts** (67 labels + 160 primary term concepts), **49 variants** attached to 36 concepts; **209/241** term keys represented and **32 remain unselected**. The new `anova` source phrase was added without changing any runtime source or locale dictionary. The latest full direct locale comparison should be rerun after this new entry before claiming updated all-entry validation.


### Full source audit after ANOVA addition

The all-entry comparison was rerun after adding `analysisOfVariance`; the prior audit count is superseded. Results:

- 227 unique concept IDs; 160 primary term concepts and 67 result-label concepts.
- 49 source variants attached to 36 concepts; 276 primary/variant source records.
- **1,932 locale source comparisons (276 × 7), zero mismatches.**
- **1,932 placeholder-set comparisons, zero mismatches.**
- Zero duplicate source keys within either source map when using the exact `translationKey`.
- Zero missing definitions, contexts, or locale translations.
- Each of the seven locale dictionaries has exactly 241 term keys and 715 label keys.
- The 241-key inventory has 209 selected keys (160 primary + 49 variants) and 32 unselected keys.

This is a complete manual/programmatic source comparison over the connector-fetched files, not execution of the repository's `validate.mjs`. The validator remains unexecuted in a checkout. Independent specialist-language review also remains outstanding.


## ANOVA family-scope correction and final checkpoint

A second read of the ANOVA call sites narrowed the `analysisOfVariance` context. `src/models/anovaSequential.ts` returns sequential and model-comparison tables via `reported("anova", ...)`. However, `src/htest/aov.ts` wraps `aov()` results with family `"aov"`, and `src/models/anovaSequential.ts` wraps `aovSummary()` results with family `"aovSummary"`. The glossary context has been corrected to apply the `anova` term only to the `anova()` result family; `aov()` and `aovSummary()` are explicitly excluded from this key. The concept definition remains the general statistical definition of analysis of variance.

This was a context-only correction; no source metadata, locale translation, or key coverage changed. The complete source audit after adding `analysisOfVariance` remains valid: 276 records × 7 locales = 1,932 exact comparisons, zero mismatches; 1,932 placeholder comparisons, zero mismatches; zero duplicate source keys; zero missing definitions, contexts, or translations. Current totals remain 227 concepts (67 labels + 160 primary terms), 49 variants attached to 36 concepts, 209/241 term keys covered, and 32 unselected.

The latest branch state before this WORKLOG append was `eece464812c6fc4ec5966f91ee126166bb4f8961`; comparison with `chatgpt/w147-c1` was 226 commits ahead / 3 behind, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. No merge or rebase was performed. Validator `validate.mjs` remains unexecuted in a repository checkout; no runtime code or locale dictionaries were modified.
## 2026-12-18 — Multilingual foundation design and source audit

The owner clarified that centralization must not become an end in itself: a unified system that makes translation editing harder is unacceptable, and existing implementation changes could span many files. This is now a binding design constraint.

Added:
- `experiments/translation-glossary/I18N-FOUNDATION-DESIGN.ja.md`: design principles, boundaries, decision criteria, phased improvement plan, and prohibited changes.
- `experiments/translation-glossary/I18N-ARCHITECTURE-AUDIT.ja.md`: read-only audit of format locales, warning catalogue, report messages, and API translation JSON.

Source findings:
- FormatLocale separates labels, messages, terms, and explain; their roles and fallback rules differ.
- Warning translations use a separate stable-ID catalogue and exact-match lookup; unknown warning text remains unchanged.
- report() has its own locale message modules with report-specific phrase fragments and placeholders.
- API documentation JSON is keyed by API symbol/member and stores English/Japanese documentation text; it is not the runtime format locale.
- The multilingual glossary is a concept/provenance audit layer and must not become the runtime source of truth.

No runtime code, locale dictionary, API translation JSON, generated file, or test was changed. No test or validator was executed in a repository checkout. The audit is deliberately partial: full warning/report locale parity, complete fallback construction, explain fallback, and API translation generation/stale-hash workflow remain to be examined.

Current branch HEAD at this work-log checkpoint: `369dbaca2e1a91d186a4ac95e15b1efdd83c05a4`. Comparison with `chatgpt/w147-c1`: 230 ahead / 3 behind; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Do not merge or rebase.

### Next exact steps

1. Complete the read-only audit of warning catalogue key parity, report locale key/placeholder parity, and `completeLocale` / `explain` fallback behavior.
2. Review the existing `validate.mjs` statically for false positives, missing invariants, and consistency with the actual schema; do not claim execution.
3. Continue concept-level review of the 49 source variants and the 32 unselected term keys using call-site evidence. Do not add entries mechanically.
4. Update the glossary overview, inventories, work log, and handoff consistently after each coherent batch.
5. Keep implementation changes out of this branch unless the owner explicitly authorizes a separate scoped change.


## 2026-12-18 — Warning/report parity and locale fallback audit

Completed the next read-only audit batch:

- All eight warning dictionaries contain exactly 402 stable IDs; no missing, extra, or duplicate IDs were found. `warningCatalog.ts` already checks the complete ID set against `warningTemplates` at module initialization and rejects duplicate English templates. Pattern warnings also validate unique matching and placeholder kinds before substitution.
- All eight report dictionaries contain exactly 18 keys; no missing or extra keys were found. A static comparison found zero placeholder-set mismatches against English.
- `completeLocale` fills missing `labels`, `messages`, and `terms` with empty objects only when needed; it does not fill `explain`. Explain lookup falls back per family/property to English and then to an empty string.
- `report()` selects its own dictionary by the first locale-tag subtag and uses English for unsupported tags. Warning lookup instead uses the full BCP-47 tag. These are different, deliberate lookup paths and must not be flattened.

These checks were static comparisons of the checked-in source files; they were not runtime tests. No runtime source, dictionaries, tests, generated files, or API translation JSON were changed. The audit document now records the measured counts and the implications.

The result reinforces selective commonality: warning parity already has a runtime invariant, and report parity currently holds without sharing its dictionary with FormatLocale. There is no evidence that a single runtime registry would improve maintainability.

### Next exact steps

1. Inspect existing tests for report locale behavior and identify whether the 18-key / placeholder parity is already asserted; only propose a small test if a real gap remains.
2. Inspect tests for custom FormatLocale partial dictionaries and explain fallback; preserve the current partial-override capability.
3. Review the glossary validator for actual schema assumptions and false-positive risks.
4. Resume semantic review of source variants and unselected term keys with real call-site evidence.


## 2026-12-18 — Existing locale test coverage reviewed

Reviewed the relevant existing test files without executing them:

- `test/format.test.ts` covers partial custom locales and English fallback.
- `test/format1442.test.ts` covers labels-only partial locale, copied locale objects, own-key lookup, and missing explain fallback.
- `test/formatLocales.test.ts` covers six additional locale tags, dictionary key parity, empty values, message placeholders, and representative output.
- `test/formatDictionaries.test.ts` checks labels and terms used by generated example result blocks across all eight locales, with explicit fixture allowlists for intentional untranslated values.
- `test/report-w147.test.ts` exercises report() in all eight bundled locales. It does not appear designed as a complete dictionary schema/parity test; the static 18-key / placeholder comparison supplements it.
- Warning-related test suites already exist, and warning catalogue initialization itself checks all 402 IDs in all eight dictionaries.

No clear reason was found to alter the runtime API or force complete custom locales. The current ability to supply only selected dictionaries is an intentional usability feature and must be preserved. A report dictionary parity test may be a small future candidate, but first check all existing report-related tests for equivalent assertions.

No source or test files were changed or executed.


## 2026-12-18 — Glossary validator static review

Reviewed `experiments/translation-glossary/validate.mjs` without executing it. It uses the TypeScript AST for locale object extraction and checks glossary IDs, definitions/contexts, language coverage, exact dictionary values, source variants, placeholder parity, locale key parity, API en/ja fields, and protected-token parity.

Potential hardening items were identified: validate primary `source.path`; clarify whether primary `translationPaths` are required; validate `source.kind`, review status, and glossary metadata against the configured locale/source inventory. These are not yet changed because the full set of source metadata variants must be classified first. Do not tighten the schema based on a few examples, and do not claim the validator passes: it remains unexecuted in a repository checkout.

Updated `docs/translation-glossary.md` to link the design principles and architecture audit. This makes the non-centralization decision visible to future glossary maintainers.


## Final checkpoint for continuation — 2026-12-18

- Refreshed `experiments/translation-glossary/HANDOFF.md` with the design decision, architecture audit measurements, existing test coverage, validator caveats, and exact next tasks.
- Latest preceding HEAD before this work-log update: `3865e10ea932bb43cb8a30449f7f605d604ec6b2`.
- The branch remains documentation/reference-only; no runtime or test changes were made.
- Live branch comparison immediately before the handoff refresh: 240 ahead / 3 behind `chatgpt/w147-c1`; merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. Recheck after this commit.
- The validator remains unexecuted. Static comparisons performed in this session: warning dictionaries 402 keys × 8 locales with full parity; report dictionaries 18 keys × 8 locales with full key and placeholder parity. These are source inspections, not runtime test results.


## Final branch handoff verification

- Updated handoff with the live ref `fc933f96aa8caa601863be9dbddeeb25e28e447f` and comparison 242 ahead / 3 behind.
- The handoff refresh itself committed as `c0104a684ed263a99c3be9eb83353e8ad26209ea`.
- The next conversation must verify the live ref again before any write. No runtime/test files were changed; validator execution is still pending a real checkout.


## 2026-12-18 — Semantic audit of all 49 source variants

Re-read all 49 `sourceVariants` in `docs/translation-glossary.json` and classified their relationship to the parent concept. Added `experiments/translation-glossary/SOURCE-VARIANT-REVIEW.md`, which records each exact key, its relationship class, and the semantic reason for retaining it as a variant.

Important data-definition defects found and corrected:
- `fisherMidPTest` previously defined only the central two-sided form while attaching a one-sided method phrase. Its definition/context now cover the shared 2-by-2 mid-p procedure and distinguish the central two-sided and one-sided alternatives.
- `regressionCoefficientTest` previously defined only a t-reference test while attaching a z-reference phrase. Its definition now covers t and normal-reference coefficient inference.
- `welchTwoSampleTTest` now clarifies transformed-scale and bootstrap p-value variants.
- `oneWayAnalysisMeans` now explicitly distinguishes the classical equal-variance F branch from the default Welch unequal-variance branch.
- Fixed-specificity and fixed-sensitivity ROC concepts now explain that the method name identifies the fixed coordinate, while the other coordinate is compared.
- Source defects are documented: `arctangh` is a misspelling of `arctanh`; `methods of moment` is grammatically irregular; leading spaces and capitalization remain exact lookup data.

The source review checked implementation evidence in `src/htest/onewayTest.ts`, `tTest.ts`, `tTOST.ts`, `wilcoxTest.ts`, `ksTest.ts`, `propTest.ts`, `rocTest.ts`, `fisherTest.ts`, and `pwr.ts`. No runtime source, locale dictionary, or test was changed. No translation value was changed. All affected records retain their prior review status; this audit is not a native-speaker review of translations.

The glossary remains 227 entries / 49 variants. JSON parsing and counts were checked through the GitHub file response; the project validator and tests were not executed because no repository checkout is available in this session.

### Next exact work

1. Inspect the complete set of 32 unselected term keys at source call sites; distinguish generic labels, messages, options, and genuine concepts.
2. Review source-language definitions and translations in small semantic batches, beginning with inferential terms that are easy to conflate (standard error vs standard deviation, confidence level vs confidence interval, odds ratio vs risk/rate ratio, treatment vs treatment effect).
3. Review the API terminology audit's network-meta-analysis `treatment` and `TE` entries against the netmeta implementation and all relevant API descriptions.
4. Only after source-pattern classification, propose any validator/schema enhancement. Do not overload the existing free-text source `kind` field.
5. Obtain a real checkout and execute validator/tests before claiming a clean validation result.


## 2026-12-18 — Unselected terms and network-meta-analysis terminology

Added two focused audits:

- `UNSELECTED-TERM-AUDIT.md` records source roles for the 32 terms not yet represented by concept entries. It distinguishes option values, generic descriptors, power-calculation notes, fit-status messages, and directional alternatives. It explicitly leaves producer/render-path tracing open for `complete`, `rejected`, `not rejected`, `analytical`, `categorical`, `numeric`, `interpolate`, `right`, and `package`. No key was promoted or excluded solely by lexical intuition.
- `NETWORK-META-TERMINOLOGY-AUDIT.md` traces `treatment` and `TE` through `src/meta/netmeta.ts` and `docs/ja/api/meta-analysis.json`. It confirms that TE is a direct treatment-effect contrast on the selected measure's scale, not necessarily a standardized effect size. Japanese API records inconsistently use 「処理」 and 「治療」; the locale dictionary currently uses 「処理」 for treatment and 「効果量」 for TE. The glossary notes now record this without changing runtime translations.

The glossary overview and format-term inventory now link these audits. No runtime source, locale dictionary, API translation JSON, generated file, or test was changed. The 227-entry / 49-variant glossary data count is unchanged; only definitions/notes were refined. All translation review statuses remain unchanged.

### Next exact work

1. Trace actual rendering of the remaining unselected term keys; particularly verify whether `complete` is a visible term or merely an object property, and locate producers for `rejected` / `not rejected`.
2. Inspect `FormatLocale.terms` usage in formatter families and generic rendering to determine which keys are ever passed through term resolution, rather than relying on dictionary presence.
3. Continue a language-by-language review of core statistical labels and the highest-risk method variants. Record proposed corrections separately from current runtime values.
4. Draft a scoped Japanese proposal for network-meta-analysis `treatment` / `TE` across the exact API records and locale key; do not apply it to the runtime branch without a separate approval.
5. Obtain a real checkout for validator and test execution.


## 2026-12-18 — Resolved equivalence decision terms

A targeted source scan found the producers for the previously unresolved `rejected` and `not rejected` keys in `src/htest/equivalence.ts`:

- `TostResult.result` is `rejected` when the equivalence confidence interval lies wholly inside the equivalence bounds; otherwise it is `not rejected`.
- The binomial-difference equivalence result is `rejected` when both one-sided p-values are below alpha; otherwise it is `not rejected`.
- `src/format/generic.ts` renders scalar string values through `{ term: v }`, confirming that these values use the locale term dictionary.

Added two entries to `docs/translation-glossary.json`:
- `equivalenceDecisionRejected`: rejection of the null of non-equivalence, supporting equivalence.
- `equivalenceDecisionNotRejected`: failure to demonstrate equivalence, not evidence that the treatments differ or proof of no effect.

The existing eight locale values were copied exactly from the current dictionaries; no locale dictionary changed. The entries remain `transcribed-not-independently-reviewed`. This avoids the dangerous ambiguity of interpreting “rejected” as rejection of a no-difference null.

Counts now: 229 entries / 49 source variants; 30 unselected term keys remain. JSON parse and structural counts will be rechecked after the documentation updates.


## 2026-12-18 — Additional term producer tracing

A source scan across the relevant TypeScript modules found and verified three further user-facing scalar term producers:

- `right`: `src/htest/binomCI.ts` returns `ProportionCIResult.sides`; `right` is the upper one-sided interval, with interval `[0, upper]`. Added `binomCIUpperSided`.
- `package`: `src/htest/blandAltman.ts` returns `BlandAltmanResult.ciMethod`; `package` selects the BlandAltmanLeh approximation (t quantiles, n−1 df, standard error based on 3s²/n), distinct from the exact noncentral-t interval. Added `blandAltmanPackageInterval`; noted that literal translations of “package” may mislead.
- `analytical`: `src/htest/mcreg.ts` returns `methodCi`; analytical intervals use analytical standard errors and t critical values where defined, and weighted Deming does not support this method. Added `mcregAnalyticalInterval`.

The scan also clarified `complete`: `AliasResult.complete` is an object property containing exact linear dependencies. Generic formatting renders property names as labels, whereas terms are applied to scalar string values. `complete` is not in the English labels map and is present only in locale terms; this may be an untranslated label-path defect, not a missing glossary concept. It is recorded for a separate narrow runtime proposal, not changed here.

The 32 initially unselected keys have now yielded five new glossary concepts (`rejected`, `not rejected`, `right`, `package`, `analytical`); 27 remain unselected. Current glossary count: 232 entries / 49 variants. No runtime files, locale dictionaries, API JSON, generated files, or tests changed.


## 2026-12-18 — Alias complete label-gap finding

Added `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md` after tracing `AliasResult.complete` through the generic formatter and renderer. The `complete` key is absent from the labels section in all eight locales but present in the seven translated terms dictionaries. Generic object property names are labels, not terms; therefore the term translation cannot fix this property heading. This is a likely small label-category gap, not evidence for centralizing the dictionaries.

The finding is explicitly provisional: actual rendered output has not been reproduced in a checkout, and no runtime code or test was changed. A separate narrow proposal should first confirm the output, inspect `partial`, then add a focused regression test and a label-only fix if needed.


## 2026-12-18 — Full glossary-to-locale static coverage check

Added `DATASET-COVERAGE-VALIDATION.md` after comparing every selected glossary record with all seven non-English format locale dictionaries.

Results:
- 232 unique glossary entries: 165 primary term concepts and 67 label entries.
- 49 unique source variants, with no overlap with primary term keys.
- Each locale has 241 term keys and 715 label keys.
- Exact term inventory accounting: 165 primary + 49 source variants + 27 unselected = 241.
- All 232 primary translation maps and all 49 variant translation maps matched the corresponding locale dictionary values exactly; 0 missing values and 0 mismatches.
- All seven locale translation paths were present for every term entry and variant.
- JSON structural check: 232 unique IDs; all required strings and translation values non-empty; no malformed variants.

This was a custom static source comparison, not execution of `validate.mjs`, TypeScript, or the test suite. It proves dataset-to-current-dictionary fidelity, not semantic correctness or native-speaker approval. All records retain their existing unreviewed translation status. No source or locale dictionary was changed.


## 2026-12-18 — Complete-linkage term and second coverage pass

Further source tracing found that `complete` is a genuine term value for hierarchical clustering:
- `src/multivariate/hclust.ts` defines the complete-linkage method and updates inter-cluster distance as the maximum of the two distances.
- `HclustFit.method` returns the canonical method as a scalar string, which generic formatting resolves through `FormatLocale.terms`.
- `src/multivariate/classIntervals.ts` uses complete linkage as the default method for its hclust style.

Added `completeLinkage` with a method-specific definition and a note that the locale values are adjective-only and may merit a full method-name translation review. The same key's use as `AliasResult.complete` remains a separate label-path issue; the new term entry does not fix it.

The full static coverage comparison was rerun after the addition. It caught one glossary-source mismatch in the Chinese value for `completeLinkage`: the draft used 「完全」 but `src/format/zh.ts` contains 「完整」. The glossary was corrected to 「完整」 and the complete comparison rerun with 0 missing values and 0 mismatches.

Current counts: 233 entries (166 primary term concepts + 67 labels), 49 source variants, 26 unselected term keys. Exact term accounting: 166 + 49 + 26 = 241. All 7 locale dictionaries contain 241 terms and 715 labels. No runtime files, locale dictionaries, API JSON, generated files, or tests changed.


## Final quality checkpoint for this continuation — 2026-12-18

The glossary dataset now contains 233 entries (166 primary term concepts + 67 labels), 49 unique source variants, and 26 explicitly unselected term keys. The 241 term keys are fully partitioned: 166 primary + 49 variants + 26 unselected.

The source-grounded additions in this continuation were:
- equivalence decision states `rejected` / `not rejected`, correctly interpreted against the null of non-equivalence;
- `right` as the upper one-sided binomial confidence interval option;
- `package` as the BlandAltmanLeh approximation for limits-of-agreement intervals;
- `analytical` as the mcreg analytical interval method;
- `complete` as the complete-linkage hierarchical clustering method.

Important caveats are recorded: the literal translations of `right` and `package` may be unclear; `complete` as an hclust method is a term, while `AliasResult.complete` is a separate property-label issue; `completeLinkage.zhHans` was corrected to the exact source value 「完整」 after the static comparison caught the mismatch.

The final full dictionary comparison after the latest data addition found 0 missing keys and 0 value mismatches across all 233 entries and 49 variants in seven locales. The custom static comparison is not the project validator or runtime tests. All records remain `transcribed-not-independently-reviewed`.

No runtime source, locale dictionary, API translation JSON, generated file, or test was changed. The branch remains documentation/data-only. Next: trace the last three unselected keys (`categorical`, `numeric`, `interpolate`), continue careful language-specific semantic review, and keep any runtime fix for the alias label issue separate.


## Live branch status — 2026-12-18

At the preceding checkpoint, branch HEAD was `aecb2920748d59247323cc7fd67cb826695422df`; comparison with `chatgpt/w147-c1` was 295 ahead / 3 behind, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. The handoff update committed as `f85ad54a4ff8428336eca620be8978aeff957863`. Recheck the live ref after this work-log commit. No merge or rebase.


## 2026-12-19 — Corrected relative-effect direction and reconciled glossary records

A high-risk semantic review found that the `relativeEffect` definition reversed the inequality in its own source formula. The old prose described the probability that X exceeds Y, while the exact result key and `src/htest/brunnerMunzelTest.ts` define `P(X < Y) + P(X = Y)/2`. With X as the first sample and Y as the second, the event is that Y exceeds X, plus half the tie probability. The Brunner-Munzel null value is 1/2.

Corrected the definition and context in `docs/translation-glossary.json`; no locale values or runtime code changed. Added `SEMANTIC-DEFINITION-AUDIT.md` to preserve the source evidence, correction rationale, and follow-up audit queue. The entry retains `transcribed-not-independently-reviewed`; correcting the statistical definition does not constitute independent language review.

Also reconciled stale documentation with the live dataset:
- 233 concepts (67 labels + 166 primary term concepts);
- 49 source variants;
- 215 selected term keys and 26 unselected keys, accounting for all 241 `FormatLocale.terms` keys;
- 715 label keys and 241 term keys in each non-English locale dictionary.

Refreshed `HANDOFF.md`, `DATASET-COVERAGE-VALIDATION.md`, `FORMAT-TERMS-INVENTORY.md`, and `docs/translation-glossary.md`. The earlier coverage comparison remains a static source-value comparison (0 mismatches); it is not runtime validation or independent translation review. No runtime source, locale dictionary, API translation JSON, generated file, or test was changed.


## 2026-12-19 — Core estimand, contrast, and interpolation-term audits

Continued the source-grounded semantic audit after correcting the Brunner-Munzel relative-effect direction.

### Core inferential terms refined

Clarified the English definitions of:
- confidence interval and confidence level, explicitly distinguishing interval estimation from the long-run coverage target;
- standard error and standard deviation, distinguishing estimator sampling uncertainty from dispersion of observations;
- residual standard error, including the ordinary least-squares expression `sqrt(RSS / dfResidual)`;
- odds ratio, defining odds as `p / (1 - p)` and recording group-order reciprocity;
- event rate and rate ratio, defining the exposure denominator and the first-group/second-group orientation. The Poisson implementation computes `(x1 / T1) / (x2 / T2)`.

### Ordered contrasts refined

- `meanDifference` now states that the contrast is signed and follows the sample/group order; `tTest` computes `mean(x) - mean(y)`, and paired inference uses ordered `x - y` differences.
- `aucDifference` now states the contrast as `AUC(roc1) - AUC(roc2)`; `rocTest` uses the first curve minus the second and tests against zero.

### Pseudomedian clarified

The previous `(pseudo)median` definition was circular. `src/htest/wilcoxTest.ts` defines Walsh averages as `(x_i + x_j)/2` for `i <= j`; the exact signed-rank interval uses their order statistics and reports their median (the Hodges-Lehmann estimate). The glossary definition now records this estimator and explains that the pseudomedian is not generally interchangeable with the ordinary sample median; they coincide under a symmetric location model.

### Remaining generic term keys rechecked

Rechecked `categorical`, `numeric`, and `interpolate`:
- `numeric` is an internal model-frame variable-kind discriminator and appears in model-matrix/GLM input validation, not as a built-in scalar result term.
- `categorical` has no built-in scalar result producer or term-render path in the audited source; model-frame categorical predictors are represented as factors/level codes.
- `interpolate` appears in time-series function documentation and error text; `naInterp` returns a numeric series, `tsoutliers` returns indices/replacements, and `tsclean.replaceMissing` is Boolean. No built-in result returns the string value `"interpolate"` for term lookup.
- All three remain unselected. The audit now records the exact source paths and the limits of this conclusion.

Updated `FORMAT-TERMS-INVENTORY.md` to reconcile the current 215 selected / 26 unselected split. The earlier 32-key triage is retained only as historical context.

Only glossary English definitions/contexts and audit documentation changed. No locale translation, runtime source, API translation JSON, generated file, or test changed. All review statuses remain `transcribed-not-independently-reviewed`.


## 2026-12-19 — Translation-risk candidates and complete source provenance

### Context-sensitive translation risks recorded

Created `TRANSLATION-REVIEW-CANDIDATES.md` without changing any locale dictionary. The report prioritizes:
- spectral `phase`: Japanese 「段階」, Chinese 「阶段」, and Korean 「단계」 denote a stage, while `src/timeseries/spectrum.ts` returns the phase angle of a cross-spectral quantity using `atan2`; candidates are 「位相」, 「相位」, and 「위상」;
- binomial CI `right`: all seven non-English dictionaries literally translate the right-hand direction, while the API uses it for an upper one-sided confidence limit;
- network-meta-analysis `TE`: ja/zh/ko values can be read as generic/standardized effect size, while the source defines a direct treatment-effect contrast;
- `package` and `complete` method values: current translations are literal package/adjective words rather than clear interval-method or complete-linkage names;
- time-series `remainder` and `trend`: candidates need to be assessed as decomposition-component labels, not generic words.

The candidate report separates clear semantic mismatches from labels that merely need a fuller context-specific phrase. It does not mark any translation as independently reviewed.

### Source metadata completeness

A complete schema-pattern recount found 233 primary entries in four metadata subpatterns:
- 48 explicit `FormatLocale.labels` entries;
- 19 English identity-fallback label entries;
- 166 `FormatLocale.terms` entries, with two established explanatory `source.kind` strings.

All 48 explicit label entries previously lacked locale-specific `translationPaths` and an explanatory `source.kind`. Added the seven exact locale source paths and the kind description to those records. No translation value changed. All 233 primary entries and all 49 variants now carry all seven non-English translation paths.

Created `SOURCE-METADATA-AUDIT.md` with the full schema classification and validator-hardening candidates. The validator itself was not changed: it remains unexecuted in a real repository checkout.

### Static structural recount

A fresh read-only JSON check after the metadata update found:
- 233 entries (67 labels + 166 primary terms);
- 49 variants;
- 215 unique selected term keys and 26 unselected keys (215 + 26 = 241);
- no duplicate IDs, primary term keys, or variant keys;
- no primary/variant key overlap;
- all primary/variant definitions, contexts, eight-language translation maps, and seven locale source paths present;
- zero structural errors in this custom check.

This structural recount is not the project validator, source-dictionary value comparison, runtime test, or native-speaker review. The prior exact glossary-to-locale source-value comparison remains the recorded result for translation fidelity; the metadata-only change did not alter translation values.


## 2026-12-19 — Rank-based effect sizes and Hodges-Lehmann estimands

A targeted review of `src/htest/tostExtra.ts` exposed two further concept-definition issues.

- `rankBiserialCorrelation` was described only as a generic two-group effect size. It is now defined for both independent samples (`2U/(n1*n2) - 1`, with U counting first-sample wins and half ties) and one-sample/paired signed ranks (`(T+ - T-)/sum(ranks)`). The context and note state the sign convention and distinguish it from Pearson correlation. The implementation's independent-sample convention also gives `r_rb = 1 - 2p` for the Brunner-Munzel relative effect `p = P(X < Y) + 0.5 P(X = Y)`.
- `differenceInPseudoMedian` previously described a difference between sample medians, which is not generally the Hodges-Lehmann estimator for two independent samples. It now distinguishes the median of all pairwise x-y differences (independent samples), the median of within-pair differences (paired data), and the one-sample pseudomedian (median of Walsh averages).

The same pass strengthened basic definitions for the median (0.5 quantile), variance (expected squared deviation from the mean), and number of successes (count of trials producing the designated outcome).

Implementation evidence is recorded in `SEMANTIC-DEFINITION-AUDIT.md`. No locale translation or runtime code changed; all entries retain their existing transcription-only review status.


## 2026-12-19 — Core model definitions and GLM family semantics

Continued the semantic audit of commonly displayed model quantities and family labels.

- Refined `mean`, `F statistic`, and `degrees of freedom` to state their mathematical role and procedure-specific limits.
- Clarified `RSS` as the sum of squared observed-minus-fitted residuals, allowing model weights.
- Clarified GLM `deviance`: the saturated-versus-fitted log-likelihood difference for likelihood-based GLMs, while keeping quasi-deviance distinct.
- Refined covariance (centered cross-products and product units), correlation (Pearson linear versus rank/monotonic coefficients), and p-value (explicitly not the probability that the null is true).
- Distinguished event count from exposure-adjusted event rate.
- Replaced circular/underspecified family definitions with the variance-function semantics from `src/models/glmFamily.ts`: Gaussian constant variance, binomial `μ(1−μ)`, Poisson `μ`, Gamma `μ²`, inverse Gaussian `μ³`, quasi-binomial/quasi-Poisson dispersion functions, and negative-binomial `μ + μ²/θ`.

The semantic evidence is recorded in `SEMANTIC-DEFINITION-AUDIT.md`. No locale translations, runtime code, or tests changed.


## 2026-12-19 — Wilcoxon estimands and rank-based effect-size cross-check

Reviewed the Wilcoxon/Mann-Whitney paths and their use in `wilcox_TOST`.

- `differenceInLocation` is now defined as the Hodges-Lehmann location-shift estimate for two independent samples: the median of all pairwise `x_i - y_j` differences. The exact interval uses the order statistics of those differences; the normal approximation shifts x by d and finds the shift where the rank-sum statistic crosses zero.
- `differenceInPseudoMedian` now distinguishes the independent-sample median of cross-sample differences, paired median of within-pair differences, and one-sample pseudomedian. It explicitly warns that the independent-sample estimator is not generally the difference between the two sample medians.
- `rankBiserialCorrelation` now covers the implementation's independent-sample Mann-Whitney U form and the one-sample/paired signed-rank form, including sign conventions and its relationship to the Brunner-Munzel relative effect.

The audit cites `src/htest/wilcoxTest.ts` and `src/htest/tostExtra.ts`. No locale translations or runtime code changed.


## 2026-12-19 — Final contrast and validator-gap checks in this batch

- Clarified `differenceInProportions` as an ordered signed contrast, ordinarily first-group proportion minus second-group proportion, and distinguished it from risk/odds ratios and one-sample estimates.
- Added the exact static-inspection gaps in the current `validate.mjs` to `SOURCE-METADATA-AUDIT.md`: optional primary translation paths, unchecked source path/kind/displayText relationships, non-exact translation key sets, missing duplicate-key/overlap checks, unvalidated review status, and no protected-token comparison for glossary translations.
- The validator remains unchanged and unexecuted pending a real checkout. These are documented hardening candidates, not reported test failures.


## 2026-12-19 — Reconciled operational handoff and legacy inventory notes

Found and corrected stale operational documentation that still described the initial 227-concept/160-term/32-unselected checkpoint:
- Rewrote `PROCEDURE.md` around the current 233-concept dataset, current source/validation limits, design constraints, audit references, and actual next actions.
- Updated `FORMAT-LABELS-INVENTORY.md` to identify the current 67 selected label concepts (48 explicit English labels + 19 identity-fallback labels).
- Updated `UNSELECTED-TERM-AUDIT.md` to distinguish the historical 32-key starting set from the current 26 unselected keys, replace the old `forecastSimple.ts` interpolation reference with the focused `forecastUtils.ts` trace, and mark the three generic/data-type rechecks as complete.
- Updated `FORMAT-TERMS-INVENTORY.md` and `HANDOFF.md` so the resolved `complete`, `rejected`, and `not rejected` concepts are no longer incorrectly described as unresolved; the remaining 26 keys are retained unless new producer evidence appears.

No glossary translations or runtime code changed.


## 2026-12-19 — Final consistency pass for this continuation

Additional definition work:
- `differenceInProportions` now states the usual signed first-group-minus-second-group contrast.
- `differenceInLocation` now identifies the Wilcoxon rank-sum Hodges-Lehmann estimate as the median of pairwise `x_i - y_j` differences, not a difference between sample means/medians.
- Rechecked `differenceInPseudoMedian`, `rankBiserialCorrelation`, and their relationship to the Brunner-Munzel relative effect.

Documentation consistency work:
- Rewrote `PROCEDURE.md` to remove the obsolete 227/160/32 dataset checkpoint, clarify current source/validation limits, and give accurate next actions.
- Corrected the label inventory's selected-concept count (67 = 48 explicit English labels + 19 identity-fallback labels).
- Updated the unselected-term audit and term inventory so resolved keys are not described as open; the 26 current exclusions remain documented with source rationale.
- Updated HANDOFF after the focused producer recheck.

The custom structural recount remains clean: 233 concepts, 67 labels, 166 primary terms, 49 variants, 215 selected term keys, 26 unselected keys; no duplicate IDs/keys or primary/variant overlap; all definitions, contexts, language maps, and locale source paths present. The exact glossary-to-source translation comparison previously recorded 0 missing values and 0 mismatches; this continuation did not change any locale translation values.

No runtime source, locale dictionary, API translation JSON, generated file, or test changed. The repository validator, TypeScript compiler, and test suite were not executed in a real checkout.


## 2026-12-19 — Expanded AliasResult label-path audit

The earlier possible `AliasResult.complete` label gap was rechecked together with `partial`, as requested in the handoff. The source confirms:
- `AliasResult.complete` is populated when the model matrix is rank-deficient and exact coefficient dependencies exist.
- `AliasResult.partial` is populated when `partial: true` is requested and nonzero off-diagonal estimate correlations exist.
- Both are object properties, so generic formatting uses `labels`.
- `complete` is absent from all labels maps (though it exists in non-English terms maps); `partial` is absent from both labels and terms maps in all eight locale files.

Updated `FORMAT-LABEL-GAP-ALIAS-COMPLETE.md` and `FORMAT-LABELS-INVENTORY.md` to record both gaps and give precise regression-test fixture guidance. This remains a source-based candidate, not a reproduced runtime failure. No label dictionaries, runtime code, or tests changed.


## 2026-12-19 — Hypothesis-test nulls and design assumptions reviewed

Continued the source-grounded definition audit across time-series, normality, categorical, and ROC procedures.

- Made the unit-root null explicit for Augmented Dickey-Fuller and Phillips-Perron, and contrasted it with the level/trend stationarity nulls of KPSS.
- Made the no-autocorrelation null explicit for Box-Ljung; the sphericity null explicit for Mauchly; the no-single-outlier null explicit for Grubbs; and the normality null explicit for Anderson-Darling, Lilliefors, and Shapiro-Francia.
- Clarified Jarque-Bera's normality null and skewness/kurtosis basis.
- Clarified Boschloo's unconditional exact null of independence/equal proportions, Cochran-Mantel-Haenszel's conditional-independence null, DeLong's equal-AUC null, Pearson-Yates's 2-by-2 independence null, and the G-test independence null.

These refinements are in `docs/translation-glossary.json` and are documented in `SEMANTIC-DEFINITION-AUDIT.md`. They do not change any locale translation or runtime implementation.


## 2026-12-19 — Identified a high-risk Hodges-Lehmann translation ambiguity

After refining `differenceInPseudoMedian` to the actual Hodges-Lehmann estimand, compared the current locale wording with that definition. All seven non-English strings read literally as a “difference of (pseudo)medians”, which can imply subtracting two sample medians. For independent samples the implementation's estimate is instead the median of all pairwise cross-sample differences; paired data use within-pair differences; one-sample inference uses the pseudomedian (median of Walsh averages).

Added a language-by-language candidate table to `TRANSLATION-REVIEW-CANDIDATES.md` and a note to the glossary entry. No locale values were changed; proposed replacements remain provisional pending independent statistical-language review.


## 2026-12-19 — Split frequency-count and spectral-frequency label concepts

A source-context audit found two different English `FormatLocale.labels` keys with the same display text:
- `frequency` is a frequency count in descriptive/categorical summaries;
- `freq` is the spectral-frequency coordinate (cycles per unit time) returned by `spectrum()` and `cpgram()`.

The existing translations for `freq` duplicate the count-sense wording (ja `度数`, fr `effectif`, de `Häufigkeit`, zh `频数`, ko `도수`), which is misleading for a frequency-domain coordinate. Added a distinct `spectralFrequency` glossary concept with the exact `FormatLocale.labels.freq` source key and direct source translations. Scoped the existing `frequency` concept to occurrence counts. Added locale-specific candidate wording to `TRANSLATION-REVIEW-CANDIDATES.md`; no runtime locale values changed.

This raises the glossary to 234 concepts: 68 labels (49 explicit English labels + 19 identity-fallback labels) and 166 terms, with the same 49 term variants and 26 unselected term keys. The new `freq` label was checked against all seven non-English source files and matched exactly.


## 2026-12-19 — Split mixed-model random-effects label concepts

A duplicate-English-label audit found that `FormatLocale.labels.varCorr` and `FormatLocale.labels.ranef` both display “random effects”, but their result properties are not synonyms:
- `varCorr` contains random-effects variance/correlation parameters (standard deviations and correlation matrices), corresponding to `VarCorr()`;
- `ranef` contains group-level conditional modes/estimates, corresponding to `ranef()`.

Added separate `randomEffectsVarianceComponents` and `randomEffectsConditionalModes` glossary concepts. Their eight-language values were checked directly against all locale source files (zero mismatches). Added candidate locale wording; Chinese already distinguishes the variance-covariance structure, while six locales currently use the same generic label for both.

The dataset now contains 236 concepts: 70 labels (51 explicit English labels + 19 identity-fallback labels) and 166 terms, plus 49 term variants and 26 unselected term keys. The term-key accounting is unchanged.


## 2026-12-19 — Added meta-analysis study-label concept

A source review of duplicate English label values found that `studlab` displays as “studies” but is a string array of study labels/identifiers, not a numeric count. `src/meta/studlab.ts` validates one non-empty label per study/contrast record and intentionally permits duplicates; in network meta-analysis repeated labels group contrasts from the same multi-arm study.

Added the `studyLabels` concept and a locale-review candidate for clearer wording (e.g. Japanese 「研究ラベル」). The legacy `k.all` label also displays as “studies”, but no current built-in producer was found, so it remains outside the glossary.

The dataset now contains 237 concepts: 71 labels (52 explicit English labels + 19 identity-fallback labels) and 166 terms, with 49 term variants and 26 unselected term keys.


## 2026-12-19 — Duplicate English label-value audit

A source-label scan found that duplicate English display strings are not uniformly aliases. It identified and separated four context-specific result fields:
- `frequency` (occurrence count) versus `freq` (spectral frequency);
- `varCorr` (random-effects variance/correlation parameters) versus `ranef` (group-level conditional estimates);
- `studlab` (study labels/identifiers) versus the possible numeric-count reading of “studies” (legacy `k.all`, with no current producer identified).

Added `spectralFrequency`, `randomEffectsVarianceComponents`, `randomEffectsConditionalModes`, and `studyLabels` as distinct label concepts. Their locale values were transcribed from the exact source keys. Candidate wording for ambiguous locale values is recorded separately. The label inventory now states the split criterion and notes that true aliases (e.g. p-value, correlation, lower/upper bound key variants) should not be mechanically split.

Current dataset: 237 concepts (71 labels + 166 terms), 49 term variants, 26 unselected term keys. All 237 entries have all seven locale source paths and eight-language values.


## 2026-12-19 — Added fixed-effects concept alongside mixed-model random effects

The mixed-model source inspection showed `fixef` contains the estimated fixed-effect coefficients β; `fixefNames` contains design-matrix column names and `coefTable` contains the coefficient table. Added a `fixedEffects` glossary concept with the exact `fixef` source key and source translations. Documented the related fields without treating their different data representations as separate statistical concepts.

The glossary now contains 238 concepts: 72 labels (53 explicit English labels + 19 identity-fallback labels) and 166 terms, plus 49 term variants and 26 unselected term keys. The eight `fixef` locale values were read directly from the source dictionaries.


The glossary concept name for `differenceInPseudoMedian` was also changed to **Hodges-Lehmann location estimate** while preserving the exact source display text/key. The translation-review candidates now prefer the established local-language name for the Hodges-Lehmann estimator over wording that can imply subtracting two sample medians.


The Japanese Hodges-Lehmann candidate was aligned with the existing `docs/ja/api-glossary.md` convention: keep the eponym in English and use 「Hodges-Lehmann 推定値」 rather than transliterating the name. The current runtime label remains unchanged.


## 2026-12-19 — Corrected the linear-model meaning of the `effects` label

A source-grounded review found that the existing glossary definition “Effects in a model or analysis” conflated several unrelated concepts. The `effects` property of `LmFormulaResult` is explicitly defined in `src/models/lm.ts` as the effects (Q'y) of the (weighted) fit, one per row of nonzero weight: the response transformed by the orthogonal factor of the model-matrix QR decomposition. It is not the regression coefficient vector, a treatment effect, or an effect-size estimate. `src/models/aovTables.ts` confirms the distinction between the fit's QR effects and the term-level projections used to form model tables.

Updated the `effects` definition, context, and note in `docs/translation-glossary.json` to identify this exact result field and distinguish coefficients, fixed effects, and meta-analytic effect sizes. Added the source evidence to `SEMANTIC-DEFINITION-AUDIT.md` and recorded all seven current locale strings and their semantic risks in `TRANSLATION-REVIEW-CANDIDATES.md`.

No locale dictionary, runtime source, API translation JSON, generated file, or test changed. No translation is promoted to independently reviewed. This is a definition correction and a candidate flag, not a runtime translation fix.


## 2026-12-19 — Distinguished fitted-model coefficients from effects and effect sizes

Inspected `src/models/lm.ts` to ground the glossary's `coefficients` concept. `LmResult.coefficients` is the model-matrix coefficient vector (intercept first, with `NaN` for aliased columns); `coefTable` reports estimates, standard errors, t statistics, and two-sided p-values for estimable columns. `LmFormulaResult.coefNames` supplies the corresponding model-matrix column names.

Expanded the glossary definition and context: coefficients are fitted-model parameter estimates whose interpretation depends on design-matrix coding and parameterization; in GLMs they are ordinarily on the linear-predictor scale. Added an explicit distinction from the QR-transformed `effects` vector and from standardized or causal/treatment effects. Recorded the source evidence in `SEMANTIC-DEFINITION-AUDIT.md`.

No translations, runtime code, API translation JSON, generated files, or tests changed. The locale strings remain transcribed and not independently reviewed.


## 2026-12-19 — Refined variance-homogeneity test definitions from implementations

Reviewed `src/htest/leveneTest.ts`, `src/htest/rankTests.ts`, and `src/htest/varTest.ts` together to avoid treating all tests of equal variances as interchangeable.

- Levene's test applies one-way ANOVA to absolute deviations from group centers; the implementation defaults to the median (Brown–Forsythe form) and accepts the mean as an alternative.
- Fligner–Killeen uses absolute deviations from group medians, pooled ranks, normal-score transforms, and a chi-squared reference with (k-1) degrees of freedom; its rank-based construction is robust to non-normality.
- Bartlett's test is for equal variances in independent normal populations and is sensitive to departures from normality.

Updated the three definitions and contexts in `docs/translation-glossary.json`, and recorded the source comparison in `SEMANTIC-DEFINITION-AUDIT.md`. No locale values, runtime source, API translation JSON, generated files, or tests changed.


## 2026-12-19 — Refined Mood and Ansari–Bradley scale-test definitions

Reviewed `src/htest/rankTests.ts` and `src/htest/ansariTest.ts`.

- Mood's two-sample test uses pooled rank positions, squared scores by distance from the center of the pooled ordering, average scores for ties, and a normal approximation based on the exact null mean and variance of the first-sample score sum.
- Ansari–Bradley uses symmetric pooled-rank scores `min(r, N + 1 - r)` and sums the first sample's scores. Its optional estimate/interval concerns the first-to-second scale ratio with locations taken as zero; limits can be undefined when the samples differ in location.

Updated both glossary definitions and contexts and recorded the implementation evidence in `SEMANTIC-DEFINITION-AUDIT.md`. No translations, runtime code, API translation JSON, generated files, or tests changed.


### Translation source parity check for the variance/scale-test batch

Directly compared the current glossary values with the exact keys in each locale's `src/format/{ja,fr,de,es,zh,ko,pt}.ts` dictionary for `bartlettTest`, `flignerKilleenTest`, `leveneTest`, `moodScaleTest`, and `ansariBradleyTest`: all 35 locale/source pairs matched. This verifies transcription fidelity only; it is not an independent linguistic review.


## 2026-12-19 — Specified the Mantel–Haenszel common odds-ratio estimand

Reviewed `src/htest/mantelhaenTest.ts` and refined `commonOddsRatio` beyond the generic “shared effect across strata” wording. For asymptotic 2 × 2 × K tables, the Mantel–Haenszel estimate is `Σ(aₖdₖ/nₖ) / Σ(bₖcₖ/nₖ)`. The exact conditional version instead reports the conditional maximum-likelihood estimate for the common odds-ratio noncentrality parameter in the conditional distribution given all margins. The result is not an unweighted mean of the separate stratum odds ratios, and its orientation follows the table's row/column order.

Updated the glossary definition, context, and note, and recorded the exact source formula and estimator distinction in `SEMANTIC-DEFINITION-AUDIT.md`. No locale translations or runtime source changed.


## 2026-12-19 — Added the missing beta-regression pseudo R-squared concept

A source audit of explicit `FormatLocale.labels` fields found `pseudoRSquared` was not yet selected in the glossary. Its producer is `src/models/betareg.ts`: `BetaregResult` and `BetaregSummaryResult` expose the field, and the implementation computes the squared weighted correlation between the mean-model linear predictor and the response transformed by the selected mean link. This differs from McFadden's likelihood-based R-squared; `src/models/tobit.ts` documents McFadden's formula separately and does not expose the same result field.

Added `betaRegressionPseudoRSquared` concept semantics under the stable source-field ID `pseudoRSquared`, with the exact English label, all seven locale values, source paths, definition, context, and a note preventing conflation with other pseudo-R-squared measures. All seven non-English values were read directly from their respective `src/format/*.ts` dictionaries. Added the concept to the label inventory and recorded the source distinction in the semantic audit and translation-review candidates.

Updated current dataset counts from 238 to 239 concepts and from 72 to 73 selected labels (54 explicit English labels + 19 identity-fallback labels). The 166 term concepts, 49 variants, 215 selected term keys, and 26 unselected term keys are unchanged. No runtime source, locale dictionary, API translation JSON, generated file, or test changed.


## 2026-12-19 — Added the adjusted R-squared result concept

A source inventory found that the explicit `FormatLocale.labels.adjRSquared` label was not represented in the glossary. `src/models/lm.ts` exposes `LmResult.adjRSquared` and computes it as `1 - (1 - R²) × ((n - d) / dfResidual)`, with `d = 1` for an intercept and 0 otherwise, `n` the number of nonzero-weight rows, and `dfResidual = n - rank`. The ordinary R² is based on the model's weighted or unweighted sums of squares as appropriate; the intercept-only result is 0, as in R.

Added the `adjRSquared` concept with the exact English display label, seven locale values, source paths, definition, and context. Recorded the formula and distinction from pseudo-R-squared in the semantic audit and label inventory. No runtime source, locale dictionary, API translation JSON, generated file, or test changed.


## 2026-12-19 — Added six core meta-analysis result concepts

Inspected `src/meta/metagen.ts` and `src/models/metaAnalysis.ts` and added six previously unselected but high-value explicit result labels:

- `I2`: Higgins–Thompson heterogeneity statistic; documented the important scale difference (proportion in `metagen()`, percentage in `rma()`) and the producer-specific estimators.
- `tau2`: estimated between-study variance, distinguished from tau (standard deviation) and vi (sampling variance).
- `QE`: residual heterogeneity statistic in meta-regression, with k − p degrees of freedom.
- `QM`: omnibus Wald test statistic for moderator coefficients, with chi-squared versus F reference depending on the selected test.
- `yi`: study-level effect estimates, including raw or log-scale measures and not necessarily standardized effects.
- `vi`: within-study sampling variances paired with yi and used for inverse-variance weighting.

Added exact source keys, all seven locale values and source paths, detailed definitions/contexts, and an explicit locale-review candidate for the broad “effect sizes” wording of yi. Updated all current dataset counts and the label/coverage inventories. No runtime code, locale dictionaries, API translation JSON, generated files, or tests changed.


## 2026-12-19 — Added the related H and H² heterogeneity measures

Inspected the `H` result in `src/meta/metagen.ts` and the `H2` result in `src/models/metaAnalysis.ts`. `metagen()` reports H = max(1, sqrt(Q / (k − 1))) and returns NaN with one study. `rma()` reports H² as QE/df for equal-effects/fixed-effects fits or (tau² + ṽ)/ṽ for random-effects fits, with its own zero-df convention. Added separate glossary concepts, exact symbols, locale source paths, definitions, and contexts. No locale dictionaries or runtime source changed.

A direct locale-source check of the six previously added meta-analysis labels (I2, tau2, QE, QM, yi, vi) found all 42 non-English values matched their exact source entries. The H and H2 symbols were also confirmed in all seven locale dictionaries.


## 2026-12-19 — Specified the linear-model R-squared convention

Reviewed `src/models/lm.ts` around the calculation of `LmResult.rSquared`. The implementation uses model sum of squares divided by model sum of squares plus residual sum of squares. With an intercept, model sum of squares is centered on the weighted or unweighted fitted-value mean; without an intercept, it is the uncentered sum of squared fitted values. The fit counts only rows with nonzero weight and respects observation weights.

Updated the `rSquared` definition, context, and note to make the linear-model convention explicit and to distinguish it from adjusted R-squared and model-specific pseudo-R-squared measures. Recorded the source evidence in the semantic audit. No locale values or runtime files changed.


## 2026-12-19 — Refined the context-sensitive `scale` label

A source scan of model result types found three active result contexts for `FormatLocale.labels.scale`: `SurvregResult.scale` is the parametric survival/AFT error-distribution scale (per stratum where stratified); `TobitSummaryResult.scale` is the Tobit error-distribution scale; and `RlmResult.scale` is the estimated robust residual scale, using the selected MAD/Huber/proposal-2 estimator. The earlier suggestion that this result label might denote a nominal/ordinal measurement scale was unsupported by these producers.

Updated the glossary definition/context/note to record the actual result families and distinguish their meanings. Added a locale-specific review candidate for the existing translations (ja 「尺度」, fr `échelle`, de `Skala`, es `escala`, zhHans 「尺度」, ko 「척도」, ptBR `escala`) without proposing unreviewed replacements. No locale values or runtime code changed.


## 2026-12-19 — Corrected the QM single-coefficient interpretation

A line-by-line review of the QM calculation in `src/models/metaAnalysis.ts` found that the initial glossary wording “tests moderator coefficients, excluding the intercept” was too absolute. For multiple coefficients, the implementation excludes the intercept and jointly tests the moderator coefficients. For a one-coefficient model (`p === 1`), it tests that sole coefficient; with an intercept-only model, this is the overall intercept/effect test. The reference distribution is chi-squared for z tests and F for t/Knapp–Hartung tests.

Corrected the `moderatorOmnibusStatisticQM` definition, context, and note and documented the exception in the semantic audit. No translations or runtime code changed.


## 2026-12-19 — Clarified two-sided exact-test conventions

Reviewed `src/htest/binomTest.ts` and `src/htest/fisherTest.ts`.

- The exact binomial test uses exact one-sided binomial tails and a probability-ordering two-sided p-value: sum probabilities of all outcomes no more likely than the observed outcome, with a relative tolerance for equal-probability outcomes. Its interval is the equal-tailed Clopper–Pearson interval.
- Fisher's exact test conditions on fixed margins; the ordinary two-sided p-value uses probability ordering over tables. The optional 2 × 2 mid-p procedure instead uses half-mass mid-p tails and the central two-sided rule (twice the smaller tail, capped at 1).

Updated both glossary entries and recorded the distinctions in the semantic audit. This avoids treating every “two-sided exact” test as the same tail construction. No translations or runtime code changed.


## 2026-12-19 — Refreshed the semantic-audit queue

Updated the follow-up queue to distinguish completed source-grounded topics from the remaining work. The exact binomial and Fisher two-sided tail conventions, QM single-coefficient case, major effect-measure ordering, standard-error/standard-deviation distinction, and principal meta-analysis fields are now covered. Remaining priorities are procedure-specific bootstrap/permutation/Monte Carlo and mid-p conventions, model-comparison tests, design-specific assumptions, independent locale review of the recorded candidates, and a real-checkout execution of the validator and tests.


## 2026-12-19 — Specified ROC bootstrap and Venkatraman resampling schemes

Reviewed `src/htest/rocTest.ts` and `src/htest/rocVenkatraman.ts`.

- Bootstrap AUC tests preserve subject pairing when curves are correlated; unpaired curves are resampled independently. The default stratified option resamples cases and controls separately; the unstratified option resamples all observations. The statistic is the observed AUC/partial-AUC difference divided by the bootstrap SD, with a normal-reference p-value.
- The fixed-specificity method compares sensitivity at a common specificity; the fixed-sensitivity method compares specificity at a common sensitivity. Both use bootstrap-standardized differences and normal-reference p-values.
- Paired Venkatraman uses a rank-cutpoint sum of absolute differences in misclassification counts and permutes by jittering and exchanging predictor ranks within subjects.
- Unpaired Venkatraman uses the area between misclassification-rate curves and permutes by jittering ranks and separately shuffling controls and cases across samples. Both are two-sided only and compare whole-curve shape, not AUC alone.

Updated the five ROC method definitions/contexts/notes and recorded the implementation details in the semantic audit. No locale translations or runtime source changed.


## 2026-12-19 — Specified the exact conditional Mantel–Haenszel procedure

Reviewed `src/htest/mantelhaenTest.ts` and `src/htest/core/mantelhaen.ts`. For 2 × 2 × K tables, the exact test conditions on all margins; the sum of the (1, 1) cells has a distribution formed by convolving stratum-specific noncentral hypergeometrics with the common odds ratio as noncentrality. Under H0 the noncentrality is 1. One-sided p-values use conditional tails; the two-sided p-value uses probability ordering over the sum statistic. The estimate is the conditional MLE, and interval limits solve one-sided tail equations. Exact mode requires integer counts and is only applied to 2 × 2 × K tables.

Refined the exact conditional and general Cochran–Mantel–Haenszel glossary entries and recorded the source distinction from the asymptotic/generalized procedures in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Refined G-test definitions and correction distinctions

Reviewed `src/htest/tableTests.ts`.

- For contingency-table independence, G = 2 Σ Oᵢⱼ log(Oᵢⱼ/Eᵢⱼ), df = (r − 1)(c − 1); Williams correction divides by a q factor derived from row/column margins, while Yates changes the 2 × 2 counts by 0.5 toward expected counts.
- For goodness of fit, G = 2 Σ Oᵢ log(Oᵢ/Eᵢ), Eᵢ = n pᵢ, df = k − 1; Williams uses q = 1 + (k + 1)/(6n), while Yates is available only for two categories.

Updated both G-test definitions/contexts/notes and recorded the exact distinctions in the semantic audit. No locale values or runtime source changed.


## 2026-12-19 — Distinguished sampleSize from nobs

Reviewed `src/htest/sampleSize.ts` and `src/models/lm.ts`. Study-design outputs such as `EpiResult.nTotal`, `nTreat`, and `nControl` represent specified or calculated sample sizes (total or per group, sometimes rounded/unrounded). By contrast, `LmFormulaResult.nObs` counts rows with nonzero weight actually included in the fit; other procedures may omit missing or unusable observations.

Updated `sampleSize` to describe a planned/calculated design quantity and `nobs` to describe the realized analysis count. Added the distinction and repeated-measures caveat to the semantic audit. No translations or runtime code changed.


## 2026-12-19 — Corrected a misidentified median-unbiased mid-p concept

A source cross-check of `src/htest/twoByTwo.ts` found that `medianUnbiasedMidPInterval` had been incorrectly described as a binomial-proportion estimate/interval. The label `median-unbiased estimate & mid-p exact CI` is the default `method: "midp"` of `oddsRatio()` for a 2 × 2 table.

The median-unbiased odds-ratio estimate is the noncentrality ψ of the conditional noncentral hypergeometric distribution for the (1, 1) cell that equalizes the lower and upper mid-p tails. The mid-p interval limits solve the corresponding opposite-tail equations at α/2. The result separately reports mid-p, Fisher exact probability-ordering, and Pearson chi-squared p-values. Corrected the glossary concept/definition/context/note and recorded the error in the semantic audit. No locale values or runtime source changed.


### Locale source parity for the median-unbiased mid-p method label

After correcting the concept's statistical referent to the 2 × 2 odds ratio, rechecked the seven non-English values against the exact `FormatLocale.terms` key in each locale source. All seven values match exactly. This confirms transcription fidelity only, not independent linguistic review.


## 2026-12-19 — Fresh full source-parity verification

Fetched all eight current format dictionary files from `chatgpt/statistical-glossary` and performed a fresh direct comparison of every primary concept and source variant against its exact locale source key. The 248 concepts plus 49 variants produced 2,376 language-value comparisons. All 2,376 matched; there were zero missing keys/values and zero mismatches. The check handled English's identity fallback for term phrases and fallback labels, and confirmed the expected dictionary sizes (698 explicit English labels; 715 labels and 241 terms in each non-English dictionary).

This is static source-parity verification only. The repository validator, TypeScript compiler, and tests have not been executed because a real checkout is not available in the working environment.


## 2026-12-19 — Cross-checked Japanese translation candidates against API documentation

Used the existing Japanese API descriptions to corroborate five high-risk candidate referents: spectral phase uses 「位相」; binomCI `right` means 「上側の限界」; the median-unbiased mid-p method is an odds-ratio method; beta-regression pseudo R-squared is a squared weighted correlation; and `LmFormulaResult.effects` is Q'y. Added these evidence references to the Japanese term audit and translation-review candidate record. This is Japanese-only source corroboration, not independent translation review and not evidence for the other locales. No translation values or runtime files changed.


## 2026-12-19 — Qualified the Japanese review concern for the QR-effects label

The Japanese API description `LmFormulaResult.effects#summary` in `docs/ja/api/linear-models-and-anova.json` already uses 「効果 Q'y」 and explains the QR-transformed response field. Updated the translation candidate note: 「効果」 is an established project rendering of the R-style field and should not be replaced mechanically; the remaining concern is whether the isolated short label is clear enough without its result context. Other locales still require independent review.


## 2026-12-19 — Refreshed the remaining audit priorities

Revised the semantic-audit queue to account for the work completed in this session: exact binomial/Fisher/conditional CMH procedures, G-test correction methods, ROC bootstrap and paired/unpaired Venkatraman permutations, the QM single-coefficient case, and the sampleSize/nobs distinction. Remaining work is explicitly limited to other procedure-specific inference conventions, unreviewed model-comparison tests, design-specific assumptions, independent locale review, unselected-label evidence, and executable validation in a real checkout.


## 2026-12-19 — Refined Pearson chi-squared test definition

Reviewed `src/htest/chisqTest.ts`. Recorded the separate goodness-of-fit and independence expected-count formulas and degrees of freedom; the 2 × 2-only Yates correction (capped at 0.5 and the smallest absolute O − E); simulated p-values using multinomial samples or fixed-margin random tables with the +1 correction; and Campbell's N−1 statistic, which scales uncorrected Pearson X² by (N−1)/N for contingency tables and cannot be combined with Yates.

Updated the `pearsonChiSquaredTest` definition, context, and note and documented the source evidence in the semantic audit. No locale values or runtime source changed.


## 2026-12-19 — Refined McNemar test definition

Reviewed `src/htest/mcnemarTest.ts`. For an r × r table, the test is of full symmetry of all off-diagonal pairs, with statistic Σ(i<j) (nᵢⱼ − nⱼᵢ)²/(nᵢⱼ + nⱼᵢ) and df = r(r−1)/2. Only in the 2 × 2 case is this the usual paired-binary marginal-homogeneity test; the continuity correction replaces |b−c| by max(0, |b−c|−1), is applied only to 2 × 2, and defaults to true except for an exactly symmetric table. The p-value is asymptotic chi-squared; there is no exact binomial option.

Updated the `mcnemarChiSquaredTest` definition/context/note and recorded the source details in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Distinguished Stuart–Maxwell marginal homogeneity from McNemar symmetry

Reviewed `src/htest/tableTests.ts` and compared it with `src/htest/mcnemarTest.ts`. Stuart–Maxwell tests equality of row and column marginal distributions using d′S⁻¹d, with d the first K−1 row-minus-column marginal differences and S their covariance matrix. Categories without off-diagonal counts in either their row or column are removed; df = K−1. For 2 × 2 it equals uncorrected McNemar. For more than two categories it is not equivalent to McNemar's full off-diagonal symmetry null, which has df r(r−1)/2.

Updated the Stuart–Maxwell definition/context/note and added the contrast to the McNemar note and semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Refined Cochran's Q test definition

Reviewed `src/htest/rankTests.ts`. `cochranQTest()` validates binary 0/1 responses and delegates to `friedmanTest()`: rows are blocks/subjects, columns are treatments/conditions, the null is equal marginal success probabilities, incomplete rows are dropped, and the tie-corrected Friedman statistic is evaluated against chi-squared with k−1 degrees of freedom. The implementation has no exact binomial variant.

Updated the `cochranQTest` definition/context/note and recorded the source in the semantic audit. No locale values or runtime source changed.


## 2026-12-19 — Refined Quade test definition

Reviewed `src/htest/rankTests.ts`. Quade ranks observations within each complete block and separately ranks blocks by their within-block ranges; the block range rank weights the centered treatment ranks. The implementation reports F = (b−1)B/(A−B), df1 = k−1, df2 = (b−1)(k−1), with b counting complete blocks after missing rows are dropped. This differs from Friedman's tie-corrected chi-squared statistic.

Updated the `quadeTest` definition/context/note and recorded the distinction in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Specified Page's ordered rank-sum test

Reviewed `src/htest/rankTests.ts`. Within each block the responses are ranked across treatments; rank sums are weighted by the prespecified treatment order, L = Σ jRⱼ. The implementation uses E₀(L) = nk(k+1)²/4, Var₀(L) = nk²(k−1)(k+1)²/144, and z = (L−E₀(L)−0.5)/√Var₀(L), with normal-reference p-values for increasing, decreasing, or two-sided alternatives. Treatment order comes from levels or sorted labels; missing responses are ranked last within blocks.

Updated the Page test definition/context/note and recorded the source details in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Specified Williams and Shirley–Williams dose-trend tests

Reviewed `src/htest/williams.ts`.

- Williams is a parametric step-down test for ordered doses versus a zero-dose control under normality/common variance. It uses PAVA isotonic means, pooled-SD t-like contrasts, one-sided 5% critical values (Student t for the first dose; Williams tables thereafter), and returns critical values/reject decisions rather than p-values. Critical values require df ≥ 5 and support at most 10 doses.
- Shirley–Williams is nonparametric and re-ranks the control plus the first i doses for each comparison. The look-up method uses infinite-df Williams critical values and no p-values; the bootstrap method permutes all observations, is two-sided only, and is implied by the default two-sided alternative. The first-dose p-value is normal; later p-values are permutation exceedance proportions.

Updated both glossary definitions/contexts/notes and recorded the distinctions in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Specified Jonckheere–Terpstra statistic and p-value methods

Reviewed `src/htest/trendTests.ts`. JT sums Mann–Whitney counts over ordered pairs of groups (1 for an earlier observation smaller than a later one, 0.5 for a tie, 0 otherwise). The null mean is Σ nᵢmᵢ/2; the no-tie variance is Σ nᵢmᵢ(nᵢ+mᵢ+1)/12, while the tied variance conditions on group sizes and pooled tie groups. The default DescTools variant uses an exact convolution when there are no ties and N ≤ 100; with ties it uses a normal approximation and warning. Exact computation has explicit length/work limits. Alternatives are increasing, decreasing, or two-sided.

Updated the `jonckheereTerpstraTest` definition/context/note and recorded the source behavior in the semantic audit. No locale values or runtime code changed.


## 2026-12-19 — Refined Mauchly's test of sphericity

Reviewed `src/models/mauchly.ts` and the repeated-measures correction path in `src/models/aovEz.ts`. The glossary's previous definition only said that contrast variances are equal and did not state the covariance null or identify the statistic.

For a tested orthonormal contrast space of dimension p, the covariance/cross-product matrix U must be proportional to the identity under sphericity: equal variances and zero covariances among the tested orthogonal contrasts. Mauchly's W is det(U) / (trace(U) / p)^p, the determinant normalized by the p-th power of the mean eigenvalue. It is scale-invariant; W near 1 indicates sphericity. In the usual repeated-measures formulation this is equivalent to equal variances of all pairwise differences among repeated measurements.

The source permits a general contrast space: M spans the tested space and X spans the subspace projected out. Optional group labels remove between-group means before the within-subject cross-products. The p-value is an asymptotic chi-squared approximation with a finite-sample correction expansion, not an exact test. Zero/one-dimensional tested spaces and insufficient residual degrees of freedom are rejected. In aovEz, Greenhouse–Geisser and Huynh–Feldt epsilons correct the univariate F-test degrees of freedom; they are distinct from Mauchly's W and may remain defined when the error SSP matrix is singular and Mauchly's test is unavailable.

Updated the English definition/context and added the source-grounded distinctions to SEMANTIC-DEFINITION-AUDIT.md. No locale strings, runtime code, API translations, generated files, or tests changed. Review status remains transcription-only. Validator/compiler/tests remain unrun in a real checkout.


## 2026-12-19 — Specified Greenhouse–Geisser and Huynh–Feldt epsilon corrections

Followed the Mauchly review into `src/models/aovEz.ts`. For a within-subject term with p contrast columns, the implementation computes GG epsilon as tr(A)^2 / [p tr(A²)], where A is the error cross-product matrix in the term's contrast coordinates. Both numerator and denominator degrees of freedom of the univariate F test are multiplied by this epsilon.

The HF estimate is ((d + 1) p GG − 2) / [p(d − p GG)], with d the between-subject residual degrees of freedom. The p-value calculation caps HF epsilon at 1. If d − p GG is not positive, HF is undefined; requesting HF then falls back to GG and warns. GG can be defined for a nonzero singular error matrix, whereas Mauchly's W requires a nonsingular matrix. A zero/rounding-level error matrix yields no sphericity corrections. These are degrees-of-freedom corrections, not alternative tests of sphericity.

Added the formulae, bounds/conditions, fallback, and distinction from Mauchly's test to SEMANTIC-DEFINITION-AUDIT.md. No locale values, runtime source, API translations, or tests changed. No new glossary concept was added because the GG/HF table headings are not currently selected source concepts; any promotion requires a separate source-key/inventory review.


## 2026-12-19 — Clarified Satterthwaite degrees of freedom in linear mixed models

Reviewed `src/models/lmerTest.ts` and `src/models/lmerAnova.ts`. `lmerSummary()` uses a separate Satterthwaite t test for each fixed-effect coefficient; `lmerAnova()` tests each fixed-effect term jointly with an F test and Satterthwaite denominator df. The denominator df are contrast-specific approximations, not generally the integer residual df.

For a coefficient contrast with estimated variance v and gradient g with respect to the variance parameters, the implementation uses df = 2v²/(g′Ag), where A is the asymptotic covariance of the variance-parameter estimates (twice the generalized inverse of the deviance Hessian at the optimum). For joint tests it rotates the hypothesis through the eigenvectors of L V L′, tests the independent rotated contrasts, and combines their df; the numerator df is the rank of the hypothesis. The optional lme4 summary path omits df and p-values rather than supplying an alternative approximate df.

Updated the df glossary context/note with this important interpretation warning and added the full implementation evidence to SEMANTIC-DEFINITION-AUDIT.md. No locale values, runtime source, API translations, or tests changed. Review status remains transcription-only.


## 2026-12-19 — Distinguished model ANOVA tables from classical sums-of-squares decomposition

Reviewed `src/models/lmerAnova.ts` and `src/models/glmerAnova.ts`. The `anova()` model API result family includes multiple table types: one-fit term tests and multi-fit nested-model likelihood-ratio comparisons. A table called ANOVA therefore does not necessarily partition total observed variation.

For multiple mixed-model fits, the implementation checks common observations/data rows, response, and prior weights. REML fits are refitted by ML by default; disabling refit warns when REML and ML fits are mixed. Fits are sorted by parameter count. A likelihood-ratio test is emitted only for consecutive nested pairs with matching family, link, offset, nested fixed-effect column spaces, and nested random-effect terms within the same grouping factor. Non-nested pairs still receive AIC/BIC/logLik but no LR statistic or p-value. For nested pairs, Chisq = 2 max(0, logLik_large − logLik_small), df is the parameter-count difference, and p is the upper-tail chi-squared probability; zero df gives no p-value.

The one-fit `lmerAnova()` path instead tests each fixed-effect term jointly with Satterthwaite denominator df and an F reference. The one-fit `glmerAnova()` path reports sequential Wald sums of squares without p-values because its statistics need not be F-distributed. Updated the `analysisOfVariance` definition/context and added the distinctions to SEMANTIC-DEFINITION-AUDIT.md. No locale values or runtime source changed.

### Regression residuals and influence diagnostics

Inspected `lm`, `glm`, `lmInfluence`, `influenceMeasures`, and Cox residual implementations. Tightened the shared `residuals` definition: “observed minus fitted” applies to response residuals, but GLMs expose response, working, Pearson, and signed deviance residuals with distinct constructions; Cox score/DFBETA residuals have still different meanings. The default GLM residual is deviance residual, and its squared values sum to the model deviance.

Recorded the hat-matrix leverage interpretation, weighted residual conventions, internally versus externally studentized residuals, Cook's distance, DFBETA/DFBETAS, DFFITS, COVRATIO, and the fact that `influence.measures()` flags are screening rules rather than inferential tests. Also recorded that GLM leverages and influence measures come from the final IRLS weighted least-squares step, GLM DFBETA is a one-step approximation, and the studentized residual calculation uses Pearson residuals while other influence quantities use weighted working residuals.

No new concepts were added because the selected source-label inventory does not support separate primary glossary entries for these diagnostic measures. No locale dictionaries, runtime code, API translation files, generated files, or tests were changed.

### Generalized linear-model analysis of deviance

Reviewed `src/models/glmAnova.ts` in detail. Documented the sequential one-fit table (formula terms added in order, factor/interaction columns grouped) versus multi-fit model comparison; same-response, same-prior-weight, same-family/link/variance requirements; nested-pair-only likelihood tests; the separate negative-binomial comparison path when theta is estimated; and the distinct Chisq/LRT, F, Rao score, and Cp columns. Corrected the `fStatistic` glossary definition so an F reference distribution is not conflated with a classical mean-square ratio: GLM F tests use a dispersion-scaled deviance difference per numerator df. No locale strings or runtime files were changed.

### Follow-up consistency and execution checks

After the residual/influence and GLM deviance batches, performed a fresh JSON parse and structural recount: 248 primary entries, 8 language codes, 49 source variants, no duplicate IDs, no duplicate primary term keys, no duplicate variant keys, no primary/variant overlap, and no missing definitions, contexts, or language values. All 248 entries remain correctly marked `transcribed-not-independently-reviewed`.

Corrected a stale count typo in `PROCEDURE.md`: the label concepts are 82 (63 explicit English labels + 19 selected identity-fallback labels), not 72. Updated its semantic-audit index and immediate next actions to include the new audits and current validation requirements.

Attempted to obtain a real checkout for executable validation, but the execution environment cannot resolve GitHub (network/DNS unavailable), and the archive download route was not accessible. Consequently `validate.mjs`, TypeScript, and project tests remain unexecuted; no passing status is claimed. This limitation does not invalidate the JSON parse and custom structural recount above, but it prevents claiming repository-level executable validation.

The branch comparison against `chatgpt/w147-c1` reports 632 commits ahead / 3 behind, with merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. The compared file set consists only of the glossary/documentation and experiment files in this branch; no runtime source, locale dictionary, API translation JSON, generated file, or test file appears in the cumulative diff.

### Test statistic and sample-moment definitions

Refined `statistic` and `estimate` using `src/htest/types.ts`: the former is the observed value of the test statistic, separate from its name, null-distribution parameters, estimate, and p-value; the latter is the reported parameter quantity, distinct from the estimator rule. Inspected `src/descriptive/moments.ts` and made `skewness`/`kurtosis` definitions estimator-specific, including e1071 type 3 defaults and types 1/2 alternatives. Preserved the explicit excess-kurtosis convention. No locale strings or runtime files changed.

### Descriptive mode and regression coefficient labels

Clarified `mode` from `src/descriptive/moments.ts`: all tied highest-frequency values are returned, and no mode is reported when every value occurs once. Clarified `intercept` as the constant design-matrix coefficient whose interpretation depends on coding, link, and offset; clarified `slope` as a linear-predictor coefficient in GLMs rather than automatically a response-scale marginal effect. No locale strings or runtime files changed.

### Final structural and scope verification checkpoint

Re-fetched the current branch files and repeated the structural checks after all definition edits. Confirmed: 248 entries (82 labels, 166 terms), 49 source variants, 8 languages, no duplicate IDs or term keys, no primary/variant key overlap, no missing definitions/contexts/translations/locale paths, and no placeholder mismatches across primary entries or variants. The latest semantic audit, WORKLOG, HANDOFF, and corrected PROCEDURE are present on the branch. All 248 entries remain explicitly transcription-only pending independent review.

The cumulative compare with `chatgpt/w147-c1` now reports 643 commits ahead / 3 behind, merge base `c78ef2610949a9b676c9eda27c5de31a4016ac27`. The changed-file list is confined to the glossary/reference documentation and `experiments/translation-glossary/**`; no implementation, locale, API translation, generated, or test files are included. Executable validation and alias-label reproduction remain unverified because a local checkout could not be obtained in this environment.
