# rStats.js datasets

This directory contains sample datasets distributed separately from the library source.

## Important: software license and data licenses are separate

**The MIT license in the repository root covers the rStats.js software. It does not automatically cover, relicense, or grant permission to redistribute any dataset in this directory.** A dataset is a separate work or collection of information and must be used under the license or terms stated for that specific dataset.

Consequently:

- Do not assume that a CSV file is MIT-licensed merely because it is stored in this MIT-licensed repository.
- Do not apply the repository's MIT license to the contents of `datasets/`.
- Each dataset retains its own license and any source-specific conditions. Those terms govern copying, redistribution, modification, and commercial use of that dataset.
- When redistributing a dataset, follow its own license and include the required attribution, license text/link, notices, and modification statements.
- The MIT license continues to govern the rStats.js code independently; adding a dataset does not change the license of the library source.
- If a dataset's rights or redistribution terms are unclear, do not include its data file. Record it only as a research candidate until the rights have been verified.

## Dataset records

Every included dataset must have its own directory containing, as applicable:

- the data file;
- `metadata.json` describing the contents, variables, missing values, and suggested analyses;
- `NOTICE.md` recording provenance, citation, license, and any transformations;
- the applicable license text or a link to the authoritative license.

Before inclusion, verify the license of the **data itself**, not merely the software package or hosting website. Check redistribution and commercial-use permissions, source provenance, attribution requirements, and any additional data-provider policies. Pin the upstream version or commit and document transformations.

## Current collection

| ID | Dataset | License |
|---|---|---|
| `palmer-penguins` | Palmer Archipelago penguins (simplified) | CC0 1.0 |

The Palmer Penguins CSV is provided under its own CC0 1.0 terms as documented in its [NOTICE](real/palmer-penguins/NOTICE.md) and [license text](real/palmer-penguins/LICENSE-CC0-1.0.md). It is **not** being relicensed under MIT.

See the [English catalog](../docs/datasets.md), [Japanese catalog](../docs/ja/datasets.md), and [research memo](../docs/ja/dataset-catalog-research.md).

The collection does not add runtime dependencies or change the rStats.js API.
