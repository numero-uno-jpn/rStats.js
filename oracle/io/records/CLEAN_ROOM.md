# Clean-room development rules

This repository is a temporary implementation workspace. Its product destination is rStats.js; it is not intended to become an independently maintained or published package.

## Separation of duties

- The implementer must not read, inspect, quote, or reconstruct source code from R itself or from GPL-licensed R packages.
- Do not use `getAnywhere()`, `body()`, `getS3method()`, debugger output, source mirrors, decompilation, or other ways to expose implementation source.
- Permitted inputs are public API documentation, language and file-format standards, published papers, independently licensed references, and black-box input/output experiments.
- Experiments may execute R functions as an oracle, but must record the exact inputs, outputs, R version, locale, and platform. Do not inspect function bodies or source.
- Keep raw experiment scripts and results in `experiments/`; keep independently written behavioral specifications in `specs/`.

## Implementation provenance

- Every algorithm must have an independently stated rationale and, where relevant, a standards or permissively licensed reference.
- Do not copy implementation structure, comments, identifiers, or distinctive expressions from prohibited sources.
- If a permissively licensed implementation is ever used, record the exact source, version, license, and affected files in `THIRD_PARTY_NOTICES.md` before integrating it.
- Prefer simple implementations derived from standards and published descriptions.

## Integration

When the implementation is ready, move the source, tests, specifications, experiment records, and provenance notices into rStats.js while preserving their history and license notices. Then remove this temporary repository only after the integrated implementation has passed its tests.


## Source admission and step evidence (mandatory)

- `SOURCE_REGISTER.md` is the allowlist. Public availability alone is not permission to use a source.
- `CLEAN_ROOM_EVIDENCE.md` is the append-only step ledger. Record starting HEAD, consulted source IDs, changed files, commit, experiments, test/CI results, and unresolved gaps for every work step.
- Do not read code examples from API documentation when they expose implementation logic. Consult only the documented contract and prose behavior.
- Never inspect R or package source, function bodies, debugger output, source mirrors, generated implementation listings, or decompiled output.
- A black-box experiment may invoke documented public APIs and capture results only. Do not call introspection facilities or retrieve source. The harness itself must be independently authored and its exact inputs/calls must be retained.
- A missing provenance record is a gap, not evidence of compliance. Do not retrospectively certify prior work without supporting records.
- Quarantine unverified legacy fixtures and references until exact origin, authorship, license, and reuse rights are documented.
- Every code change must identify its source-register IDs or explicitly state that it is an independently derived project decision. No source outside the allowlist may be used without first recording and approving it.


## Legacy corpus quarantine

- The legacy ReactiveStat CSV test corpus is quarantined. Do not open it, use it as a behavioral specification, copy its fixtures, or derive new implementation behavior from it unless its exact origin, authorship, license, and reuse rights are documented and the user explicitly approves the scope.
- PR #1's current description claims that the initial text implementation was based in part on this corpus. The description does not identify individual files or cases. The initial text foundation commit introduced src/delimited.ts, src/encoding.ts, src/index.ts, src/lines.ts, src/scan.ts, src/types.ts, specs/text-input.md, and test/text-input.test.ts. Treat those initial parser sources as potentially influenced until the historical claim is resolved.
- The initial 12 active test fixture examples have been re-authored with independent values and registered public-standard/API bases. This does not erase the original blob from Git history or establish provenance for the parser source files.
- Do not claim clean-room compliance or release readiness until the historical PR statement is reconciled and any affected source/fixtures are independently reimplemented, replaced, or excluded as appropriate. Do not rewrite Git history or alter PR metadata without explicit authorization.


## Active-tree mitigation for the legacy text parser (2026-12-06)

The historical PR #1 statement that the initial text parser was informed in part by the ReactiveStat CSV corpus remains unresolved. To prevent that source set from being included in the active package tree, the following files were moved to `quarantine/legacy-text-input/` and renamed with a `.txt` suffix: the original `src/delimited.ts`, `src/encoding.ts`, `src/lines.ts`, `src/scan.ts`, `src/index.ts`, `src/types.ts`, `test/text-input.test.ts`, and `specs/text-input.md`. The quarantined files are archival evidence only; they are excluded from TypeScript/Vitest discovery, are not imported by the active entry point, and must not be used as templates or behavioral references.

A new, minimal `src/types.ts` was independently authored for the binary readers, and `src/index.ts` now exports only the active binary APIs. The active package therefore no longer ships the potentially influenced text parser. This is a scope reduction, not a clean-room rewrite of text input. A future text implementation must start afresh from registered public API documentation and standards with a new specification and tests. No Git history was rewritten, and the repository as a whole must not be described as fully clean-room while the quarantined history remains unresolved.


## Active source inventory

For the current binary-only active tree, maintain the file-by-file classification in `PROVENANCE_AUDIT.md`. That inventory distinguishes exact MIT ReadStat adaptations from project-authored binary modules and identifies the legacy text history that remains unresolved. It is an evidence map, not a declaration that the repository's entire history is clean-room.
