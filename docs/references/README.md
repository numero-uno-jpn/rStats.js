# Statistical references

This directory contains the bibliographic source of truth, a normalized search index, and a function-level crosswalk for the statistical methods implemented by rStats.js.

## Contents

- [references.yaml](./references.yaml) — annotated bibliography, imported from [ReactiveStat](https://github.com/numero-uno-jpn/ReactiveStat/blob/main/scripts/resources/references.yaml) and extended with verified rStats.js sources.
- [references-index.json](./references-index.json) — normalized machine-readable records with stable citation keys, authors, publication metadata, DOI/PMID/ISBN identifiers, Japanese annotations, canonical URLs, verified API backlinks and implementation-source paths. The rebuilt JSON index contains all 660 YAML records with unique IDs. It has 513 DOI, 117 PMID, and 81 ISBN identifiers; 567 records have verified API backlinks.
- [api-reference-map.json](./api-reference-map.json) — one record for every function in the current rStats-CS catalogue, with verified reference links or an explicit review status.
- [references-index.schema.json](./references-index.schema.json) and [api-reference-map.schema.json](./api-reference-map.schema.json) — JSON Schemas for the machine-readable datasets.
- [clean-room-research.md](./clean-room-research.md) — paper-based research notes already preserved in rStats.js.
- [clean-room-algorithms.md](./clean-room-algorithms.md) — numerical algorithm citations extracted from source comments and linked to implementation files.
- [coverage-and-maintenance.md](./coverage-and-maintenance.md) — scope, coverage boundaries, and rules for adding references.
- [api-coverage-audit.md](./api-coverage-audit.md) — public package entry-point inventory, function-level reference-coverage assessment, and prioritized literature gaps.

## Imported bibliography

The initial import from ReactiveStat contained 152 records across 35 topical sections; after merging one duplicate/collision, 151 imported records remain, with their existing IDs, bibliographic metadata, links, Japanese annotations, and topical organization preserved. The current YAML contains **660 records** (151 imported records and 509 rStats.js-specific records). Earlier 294-record totals are obsolete. Imported record IDs are retained; two existing records were augmented with verified DOI/source details rather than duplicated. No runtime integration is introduced.

The imported bibliography is a valuable starting corpus, not a claim that every rStats.js public method is already covered. Some entries support whole subject areas, while others are method-specific. See the coverage notes before treating a citation as the exact source for a particular implementation.

## How to use it

1. Search the YAML by method name, statistical term, author, DOI, or record ID.
2. Prefer the primary paper or authoritative textbook for the mathematical definition.
3. Use official manuals and package documentation for documented behavior and option semantics, not as a substitute for a methodological source.
4. Check the rStats.js research notes for implementation-specific derivations and black-box verification records.
5. Use `api-reference-map.json` to resolve a public function to verified reference IDs, then resolve those IDs through `references-index.json` or the annotated `references.yaml`.

All imported notes should be checked before publication or reuse in user-facing documentation. In particular, confirm bibliographic details, DOI resolution, edition, and whether a citation supports the exact variant implemented.

## API data model

`references.yaml` is the annotated bibliographic catalogue; `references-index.json` is its normalized lookup representation. Each index record exposes a stable `citationKey`, `noteJa`, `apiFunctions`, `apiAreas`, and `sourceFiles`; the API backlink arrays are derived only from verified entries in the crosswalk. `api-reference-map.json` is keyed by the current 923-function rStats-CS catalogue and stores links by stable reference ID, plus the source files that establish why the link applies. Each link has an `appliesTo` qualifier so method-specific options (for example `method=hyman`) are not mistaken for blanket support of every overload. Any future function whose evidence has not been verified must remain explicitly marked `needs-method-review`; an empty reference list is not evidence that a method has no literature. The 17 regression helpers previously pending review now have scoped official-manual links; `alias`, `proj`, and `replications` also cite the ANOVA designed-experiments chapter, while `getInitial` explicitly distinguishes rStats.js least-squares fitting from R's initializer.

At the inspected branch snapshot, the API map has 923 functions: 805 `linked`, 0 `needs-method-review`, and 118 `not-statistical-method`, with 1,963 function-to-reference links. The JSON index contains all 660 records, including 567 records with API backlinks. All 1,963 API-map reference links resolve through the index. The crosswalk is a conservative working map—not a claim that the full API has been bibliographically covered.
