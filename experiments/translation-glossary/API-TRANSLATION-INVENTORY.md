# Japanese API translation inventory

This inventory covers every JSON file under `docs/ja/api/` on `chatgpt/statistical-glossary`.

## Coverage

| File | Records |
|---|---:|
| `agreement-reliability-and-factor-analysis.json` | 346 |
| `causal-inference.json` | 284 |
| `data-files.json` | 139 |
| `data-frames.json` | 127 |
| `descriptive-statistics.json` | 580 |
| `distributions.json` | 609 |
| `effect-sizes-and-power.json` | 904 |
| `estimated-marginal-means.json` | 199 |
| `generalized-linear-models.json` | 301 |
| `hypothesis-tests.json` | 1,211 |
| `linear-algebra.json` | 392 |
| `linear-models-and-anova.json` | 400 |
| `meta-analysis.json` | 858 |
| `mixed-models.json` | 591 |
| `model-selection.json` | 72 |
| `multiple-comparisons.json` | 252 |
| `multivariate-analysis.json` | 529 |
| `numerical-methods.json` | 266 |
| `other.json` | 2 |
| `output.json` | 68 |
| `plot-data.json` | 398 |
| `random-numbers.json` | 244 |
| `regression.json` | 1,340 |
| `smoothing.json` | 332 |
| `special-functions.json` | 122 |
| `survival-analysis.json` | 765 |
| `time-series.json` | 870 |
| **Total** | **12,201** |

## Manual validation

All 27 files were fetched and parsed from the branch. Across 12,201 records:
- 0 missing or empty `en` values.
- 0 missing or empty `ja` values.
- 1 protected-token mismatch, documented below.

### Known token-format exception

`meta-analysis.json` → `MetaResult.studlab#summary`

- English: “study labels (TE and seTE)”
- Japanese: “研究ラベル（`TE` および `seTE`）”
- The English source writes TE/seTE as plain text; Japanese wraps them in inline code. The token checker therefore sees one formatting mismatch, but the identifiers are preserved and no placeholder/code token is lost.
- This is the only permitted exception in `validate.mjs`. Do not add exceptions without a specific source-backed rationale.

## Scope and cautions

- This is a completeness/token-format inventory, not a review of translation quality.
- API JSON translations were not changed on the glossary branch.
- The earlier 16-file, 9,346-record check is a subset and is superseded by this complete 27-file inventory.
- The validator script includes checks for these fields and protected tokens but has not yet been executed in a repository checkout. The counts above come from direct file retrieval and manual parsing, not a claim that the script ran.
