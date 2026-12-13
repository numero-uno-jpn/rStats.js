# rStats.js datasets

This directory contains sample datasets distributed separately from the library source.

## Important: software license and data licenses are separate

**The MIT license in the repository root covers the rStats.js software. It does not automatically cover, relicense, or grant permission to redistribute any dataset in this directory.** Each dataset is a separate work or collection of information and must be used under its own license and source-specific conditions.

- Do not assume a CSV is MIT-licensed because it is stored in this repository.
- Do not apply the repository's MIT license to the contents of `datasets/`.
- Each dataset retains its own license. Follow its terms for copying, modification, redistribution, commercial use, attribution, and change notices.
- The MIT license continues to govern the rStats.js code independently.
- If rights or redistribution terms are unclear, do not include the data file.

## Dataset records

Each dataset directory contains the data file, `metadata.json`, and `NOTICE.md`. Metadata records schema, dimensions, suggested analyses, provenance, and checksums. Notices record citation, license, and transformations.

## Current collection

| ID | Dataset | Rows | Columns | License |
|---|---|---:|---:|---|
| `palmer-penguins` | Palmer Archipelago penguins (simplified) | 344 | 8 | CC0 1.0 |
| `iris` | Iris | 150 | 5 | CC BY 4.0 |
| `wine-quality` | Wine Quality (red + white) | 6,497 | 13 | CC BY 4.0 |
| `student-performance-math` | Student Performance — Mathematics | 395 | 33 | CC BY 4.0 |
| `student-performance-portuguese` | Student Performance — Portuguese | 395 | 33 | CC BY 4.0 |
| `bank-marketing` | Bank Marketing (full) | 45,211 | 17 | CC BY 4.0 |

The Palmer Penguins data remains under CC0 1.0; see its [NOTICE](real/palmer-penguins/NOTICE.md) and [license text](real/palmer-penguins/LICENSE-CC0-1.0.md). The UCI datasets remain under their own CC BY 4.0 terms. None of these data files is relicensed under MIT.

The [machine-readable catalog](catalog.json), [English catalog](../docs/datasets.md), [Japanese catalog](../docs/ja/datasets.md), and [research memo](../docs/ja/dataset-catalog-research.md) provide further details.

## Reproducible curation

The UCI data files are obtained and validated by `scripts/curate-uci-datasets.py`. The script records archive and source-member SHA-256 digests and documents every local transformation. The workflow in `.github/workflows/curate-uci-datasets.yml` runs when the curation script changes on the catalog branch.

The collection does not add runtime dependencies or change the rStats.js API.
