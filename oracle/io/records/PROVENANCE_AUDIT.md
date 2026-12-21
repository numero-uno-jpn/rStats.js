# File-level provenance and release-scope audit

Audit date: 2026-12-06
Audited branch: `work/post-merge-por-dta-audit`
Audited baseline before this audit: `86f48147e83966b0c7278f4087e315f69f8ec461`
Main integration point: `fe9c72f704ff8c797f553e6fcef75bea48043d90`

## Executive status

This is a source inventory and evidence map, not a legal opinion or blanket clean-room certification.

- Active TypeScript tree: 13 files.
- Explicit MIT ReadStat adaptations: 5 files, each with source-level attribution and exact upstream file/blob scope in THIRD_PARTY_NOTICES.md.
- Project-authored binary infrastructure/format readers: 8 files, with their first creation commits and public-format references listed below.
- The original text parser and initial text tests/spec are absent from the active source tree and preserved as inert `.txt` files under `quarantine/legacy-text-input/`.
- The PR #1 description expressly records unresolved historical influence from the ReactiveStat CSV corpus. That statement remains unresolved; do not call the repository, its complete Git history, or all test material wholly clean-room.
- The repository MIT LICENSE covers project-authored material only. It does not override the separate ReadStat MIT notice obligations, prove third-party fixture redistribution rights, or clear the quarantined legacy material.

## Active source-file inventory

The pre-squash work branch `work/basic-text-io` remains available and was inspected through GitHub path history and commit metadata. Initial creation commits are authored by the repository maintainer. This supports authorship/history traceability but does not by itself prove independent derivation; the restrictions and source register remain controlling.

| Active file | Classification | Initial/current-origin evidence | Registered basis / notice |
|---|---|---|---|
| `src/binary.ts` | Project-authored bounded binary cursor | First added as `d9000db38a` | Project-owned API; no third-party implementation source identified |
| `src/errors.ts` | Project-authored structured error types | First added as `227528a421` | Project-owned error taxonomy; no third-party implementation source identified |
| `src/ibm-hex-float.ts` | Project-authored IBM hexadecimal float decoder | First added as `c7cac717e3` | `IBM-HFP-001`, `SAS-HFP-001`; no SAS sample C routines copied |
| `src/sas-compression.ts` | MIT-licensed adaptation | First added as `4baec64f8f` | Exact ReadStat SAS RLE/RDC source subset and MIT text in THIRD_PARTY_NOTICES.md |
| `src/sas-xpt-v5.ts` | Project-authored V5 reader | First added as `3f67e4f07b` | `SAS-XPT-005`, `IBM-HFP-001`, `SAS-HFP-001`; haven only as documented black-box oracle |
| `src/sas-xpt-v8.ts` | Project-authored V8 reader | First added as `53a8f49550` | `SAS-XPT-008`, V5 numeric representation sources; haven only as documented black-box oracle |
| `src/sas7bdat.ts` | MIT-licensed adaptation | First added as `49b61ad246` | Exact ReadStat SAS7BDAT file/blob scope and MIT text in THIRD_PARTY_NOTICES.md |
| `src/spss-compression.ts` | MIT-licensed adaptation | First added as `d62ff923a3` | Exact ReadStat SAV/ZSAV decompression subset and MIT text in THIRD_PARTY_NOTICES.md |
| `src/spss-por.ts` | MIT-licensed adaptation | First added as `393c67ef0b` | Exact ReadStat POR grammar/translation subset and MIT text in THIRD_PARTY_NOTICES.md |
| `src/spss-sav.ts` | MIT-licensed adaptation | First added as `dcd5859e63` | Exact ReadStat SAV dictionary/row subset and MIT text in THIRD_PARTY_NOTICES.md |
| `src/types.ts` | Fresh project-authored binary result types | The original text-input `src/types.ts` was deleted in `44b7a90ce0`; the active binary-only file was newly added in `63ca5ef322` (13-line initial file), then extended in `1e7a399936` | Active file starts with binary-only types; no legacy text type definitions were retained in the replacement diff |
| `src/xlsx.ts` | Project-authored browser-native OOXML/ZIP reader | First added as `424a750eae` | `OOXML-XLSX-376`, `OOXML-XLSX-MS`, `PKWARE-ZIP64-001`, date-system sources; no readxl source used |
| `src/index.ts` | Fresh project-authored binary-only public entry point | Original mixed text/binary entry point was deleted in `e54935b6b6`; current binary-only entry point was newly added in `b378c85173` | Current entry point exports only active binary readers/helpers; no text reader exports |

### Attribution check

The five MIT-adapted modules contain source-level pointers to THIRD_PARTY_NOTICES.md. The scope in that notice is file/function-specific; do not expand it by implication. No other active source file is classified as a ReadStat port in this audit.

### Legacy files and text fixtures

- `quarantine/legacy-text-input/` contains the old delimited/encoding/line/scan/types/index implementation, its original tests, and its initial text specification as inert `.txt` records. Do not open, compile, copy, or use them as references.
- Git path history on `work/basic-text-io` shows the original `src/types.ts` and `src/index.ts` were deleted before the fresh binary-only replacements were added. The active replacements are separate new-file commits, not in-place edits retaining the old text implementation.
- `test/fixtures/manual/` contains seven text fixtures described by its README as independently authored, manual-only, and not loaded by Vitest. Their individual authorship/license provenance is not independently established by the current records. Exclude this directory from the binary-only rStats.js transfer unless its fixture provenance is separately confirmed or the fixtures are recreated. It is not part of the active binary reader test suite.
- The active Vitest suite consists of 12 binary-reader/infrastructure test files. Tests primarily build in-memory synthetic binary payloads; external binary samples used by the workflow are fetched ephemerally and are not committed or uploaded.
- The historical text corpus influence remains unresolved even though the parser is quarantined. The quarantine is a mitigation, not a retroactive clean-room certification of history.

## Non-source assets and dependency inventory

- `package.json` declares TypeScript and Vitest as development-only dependencies; runtime dependency count is zero.
- `DEPENDENCY_LICENSES.md` records 63 lockfile package records, all with license metadata. This is metadata inventory, not a review of every upstream license text or of redistribution of generated artifacts.
- GitHub Actions dependencies are pinned by full commit SHA and separately inventoried in THIRD_PARTY_NOTICES.md.
- GNU PSPP is a transient external GPLv3-or-later CLI oracle in the manual workflow only. It is not copied, linked, bundled, or shipped in the runtime package. Run #163 confirms execution, not incorporation.
- R/foreign/haven/readxl are invoked only through public APIs as black-box oracles; their implementation source is prohibited and was not used as source for the active parser modules in this audit.
- Binary data from external providers is not committed as fixture content; workflow downloads are ephemeral and documented in FIXTURE_PROVENANCE.md.

## Open release gates

1. Resolve or explicitly accept the PR #1 historical ReactiveStat corpus influence limitation; do not rewrite history or alter PR metadata without user authorization.
2. Recreate or separately provenance-clear the manual text fixtures before any repository-wide source redistribution; exclude them from rStats.js transfer in the meantime.
3. Review exact upstream MIT notice placement and all five adapted modules against the pinned ReadStat source file/blob lists before transfer.
4. Review dependency and CI action license texts/notice requirements if build artifacts or tool code are ever redistributed.
5. Keep vendor-file compatibility limitations separate from license/provenance status.
6. Do not transfer quarantined text files or treat them as source for future readers.

## Audit method and limitations

The audit used repository tree metadata, the retained pre-squash work branch's Git path histories, commit metadata/diffs for the fresh `src/types.ts` and `src/index.ts` replacements, active source file headers, and the existing source/notice/fixture registers. It did not open any quarantined file contents, R or GPL package implementation source, third-party parser source beyond the already authorized ReadStat MIT scope, or external oracle implementation source. It did not perform a lawyer's review of the full MIT/GPL/MPL license texts or every dependency artifact.
