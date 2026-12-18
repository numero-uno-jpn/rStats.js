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
