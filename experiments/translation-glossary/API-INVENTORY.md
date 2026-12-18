# Japanese API translation inventory

Inventory scope: every JSON file returned by the GitHub Contents API for `docs/ja/api/` on branch `chatgpt/statistical-glossary`.

- JSON files: **27**
- Total records (top-level stable keys): **12,201**
- Records missing `en`: **0** in the 11 newly rechecked files; the earlier 16-file audit recorded no missing Japanese entries, but should be rerun with the same detailed validator before final completion.
- Records missing or empty `ja`: **0** in the 11 newly rechecked files; the earlier 16-file audit recorded zero missing Japanese values.
- Equal English/Japanese values in the 11 newly checked files: 247. Manual classification found these to be preserved code examples or inline code tokens (`⟦code1⟧`, `\`alpha\``, or a code-formatted vector of names), not untranslated prose. This distinction matters: string equality alone is not a valid untranslated-text detector.

## File-level inventory

| File | Records | Audit batch |
|---|---:|---|
| `agreement-reliability-and-factor-analysis.json` | 346 | New audit |
| `causal-inference.json` | 284 | Previously checked |
| `data-files.json` | 139 | New audit |
| `data-frames.json` | 127 | New audit |
| `descriptive-statistics.json` | 580 | Previously checked |
| `distributions.json` | 609 | Previously checked |
| `effect-sizes-and-power.json` | 904 | New audit |
| `estimated-marginal-means.json` | 199 | Previously checked |
| `generalized-linear-models.json` | 301 | New audit |
| `hypothesis-tests.json` | 1,211 | Previously checked |
| `linear-algebra.json` | 392 | Previously checked |
| `linear-models-and-anova.json` | 400 | New audit |
| `meta-analysis.json` | 858 | Previously checked |
| `mixed-models.json` | 591 | Previously checked |
| `model-selection.json` | 72 | New audit |
| `multiple-comparisons.json` | 252 | New audit |
| `multivariate-analysis.json` | 529 | Previously checked |
| `numerical-methods.json` | 266 | Previously checked |
| `other.json` | 2 | New audit |
| `output.json` | 68 | New audit |
| `plot-data.json` | 398 | Previously checked |
| `random-numbers.json` | 244 | New audit |
| `regression.json` | 1,340 | Previously checked |
| `smoothing.json` | 332 | Previously checked |
| `special-functions.json` | 122 | Previously checked |
| `survival-analysis.json` | 765 | Previously checked |
| `time-series.json` | 870 | Previously checked |
| **Total** | **12,201** | **27 JSON files** |

The directory also contains `TRANSLATING.md`, which is guidance rather than a translation JSON file.

## New-audit validation details

The following 11 files were fetched from the working branch, parsed as JSON, and checked across every top-level record for presence and non-empty string values of `en` and `ja`:

| File | Records | Missing `en` | Empty `en` | Missing `ja` | Empty `ja` | Equal `en`/`ja` |
|---|---:|---:|---:|---:|---:|---:|
| `agreement-reliability-and-factor-analysis.json` | 346 | 0 | 0 | 0 | 0 | 16 |
| `data-files.json` | 139 | 0 | 0 | 0 | 0 | 7 |
| `data-frames.json` | 127 | 0 | 0 | 0 | 0 | 16 |
| `effect-sizes-and-power.json` | 904 | 0 | 0 | 0 | 0 | 72 |
| `generalized-linear-models.json` | 301 | 0 | 0 | 0 | 0 | 26 |
| `linear-models-and-anova.json` | 400 | 0 | 0 | 0 | 0 | 33 |
| `model-selection.json` | 72 | 0 | 0 | 0 | 0 | 5 |
| `multiple-comparisons.json` | 252 | 0 | 0 | 0 | 0 | 24 |
| `other.json` | 2 | 0 | 0 | 0 | 0 | 0 |
| `output.json` | 68 | 0 | 0 | 0 | 0 | 10 |
| `random-numbers.json` | 244 | 0 | 0 | 0 | 0 | 38 |
| **Total** | **2,855** | **0** | **0** | **0** | **0** | **247** |

All 247 equal-value cases were inspected sufficiently to identify the equality as code-preservation: 242 examples represented by the `⟦code1⟧` placeholder and five code-formatted tokens/identifier lists. They should not be counted as missing Japanese prose. The 11 files use a consistent record shape with `hash`, `en`, and `ja` fields.

## Interpretation and limits

- This inventory establishes complete directory coverage and record counts for the current branch snapshot.
- The 11 new files were checked exhaustively for JSON parsing and `en`/`ja` field presence/non-emptiness.
- The earlier 16 files were previously checked for missing Japanese values and their record counts are retained from the prior work log. A final uniform rerun across all 27 files remains a quality task; do not overstate this inventory as a fresh identical validator run on all files.
- Presence of a Japanese string does not establish translation quality. Semantic review must compare the Japanese text with the English text in context.
- Code examples and literal identifiers must remain unchanged where appropriate. A simplistic English/Japanese equality check will produce false positives.


## Uniform full-directory validation (all 27 files)

A second pass fetched and parsed all 27 JSON files in three bounded batches, using the same checks for each record:
- `en` and `ja` are present, non-empty strings;
- the sorted multiset of protected tokens matches between languages. The token pattern covers `⟦codeN⟧`, `{@link ...}`, and inline-code spans.

Results:
- Files parsed: 27 / 27.
- Records checked: 12,201 / 12,201.
- Missing/empty `en`: 0.
- Missing/empty `ja`: 0.
- Protected-token parity: 12,200 / 12,201.
- The sole mismatch is `meta-analysis.json` → `MetaResult.studlab#summary`. English says “Study labels in the same order as TE and seTE; omitted when not supplied.” without inline-code delimiters around `TE` and `seTE`; Japanese says “`TE` と `seTE` と同じ順序の研究ラベルです。指定しない場合はありません。” and formats the identifiers as inline code. No identifier was lost or altered, but the formatting parity rule in `docs/ja/api/TRANSLATING.md` is not met. Treat this as a documented formatting exception/candidate for a separate translation correction; do not silently edit the API translation as part of this glossary task.

Equal `en`/`ja` values were found in multiple files, but their protected-token content is preserved (examples/code snippets and literal identifiers). Equality is not itself an untranslated-description defect.
