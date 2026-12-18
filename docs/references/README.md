# Statistical references

This directory is a standalone, API-independent reference library for the statistical methods implemented by rStats.js.

## Contents

- [references.yaml](./references.yaml) — imported bibliographic records from [ReactiveStat](https://github.com/numero-uno-jpn/ReactiveStat/blob/main/scripts/resources/references.yaml).
- [clean-room-research.md](./clean-room-research.md) — paper-based research notes already preserved in rStats.js.
- [clean-room-algorithms.md](./clean-room-algorithms.md) — numerical algorithm citations extracted from source comments and linked to implementation files.
- [coverage-and-maintenance.md](./coverage-and-maintenance.md) — scope, coverage boundaries, and rules for adding references.
- [api-coverage-audit.md](./api-coverage-audit.md) — public package entry-point inventory, reference-coverage assessment, and prioritized literature gaps.

## Imported bibliography

The initial bibliography was copied from ReactiveStat with its existing record IDs, bibliographic metadata, DOI/PMID/URL links, Japanese annotations, and topical section headings preserved: **152 imported records across 35 topical sections**. A further **58 rStats.js-specific records** were added from existing clean-room research notes and explicit source-code citations, bringing the current total to **210 records**. The imported source records remain intact; no API annotations or runtime integration are introduced.

The imported bibliography is a valuable starting corpus, not a claim that every rStats.js public method is already covered. Some entries support whole subject areas, while others are method-specific. See the coverage notes before treating a citation as the exact source for a particular implementation.

## How to use it

1. Search the YAML by method name, statistical term, author, DOI, or record ID.
2. Prefer the primary paper or authoritative textbook for the mathematical definition.
3. Use official manuals and package documentation for documented behavior and option semantics, not as a substitute for a methodological source.
4. Check the rStats.js research notes for implementation-specific derivations and black-box verification records.
5. Keep API-to-reference relationships out of this directory's initial scope; that schema will be designed separately.

All imported notes should be checked before publication or reuse in user-facing documentation. In particular, confirm bibliographic details, DOI resolution, edition, and whether a citation supports the exact variant implemented.
