# Development handoff

Last updated: 2026-12-06
Repository: `numero-uno-jpn/rDataIO.js` (private)
Purpose: temporary binary-reader development workspace; eventual integration target is `numero-uno-jpn/rStats.js`, but integration is explicitly deferred.

## Current post-merge state

- `main` HEAD: `fe9c72f704ff8c797f553e6fcef75bea48043d90`; PR #1 was squash-merged on 2026-12-06.
- New active branch: `work/post-merge-por-dta-audit`, created from that exact main commit; latest HEAD `5d86860d42f517a51fa730d417546c7d9fbdbbd9` (documentation-only Steps 170–174).
- Latest full validation: run #163 (`47649675052`), exact tested SHA `86f48147e83966b0c7278f4087e315f69f8ec461`; all 41 primary steps green, 12 files / 180 tests, typecheck, build, nine checksums, configured black-box comparisons, PSPP POR oracle.
- Current work has made documentation-only changes after the merge; no parser or test source has changed in this session.
- Active binary formats: SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV/POR, XLSX.
- Open gates: real POR interoperability; complete official Stata DTA programmer specification and target-version decision; final file-level provenance/license audit.
- Keep main untouched; do not merge or integrate into rStats.js without explicit approval.
- GitHub Actions remain manual/batched; no workflow dispatch is needed for documentation-only updates.

## Current next actions

1. Seek an IBM SPSS-produced/external archival POR file with clear test-use terms. PSPP synthetic-file oracle has passed; do not repeat that run without new code changes.
2. DTA: obtain the complete official Stata `help dta` technical specification for a selected target release. The public Stata 19 PDF explicitly says it is only an overview and points to the installed help file. Do not implement from partial/third-party specifications.
3. Continue the legal/provenance audit: resolve or explicitly accept the historical ReactiveStat text-parser influence; clear/recreate manual text fixtures before any transfer; review ReadStat notices and dependency/license obligations.
4. Once a coherent code/test batch exists, run local typecheck/tests/build if the environment is available, then ask for or arrange one manual full Actions validation. No Actions run for documentation-only changes.
5. Record each milestone in this file, DEVELOPMENT_HANDOFF.md, and CLEAN_ROOM_EVIDENCE.md.

## Historical development log

The sections below preserve earlier work-session records. Any old branch/PR status in them is historical and superseded by the current post-merge state above.

## Clean-room evidence status (2026-12-05)
- Added `SOURCE_REGISTER.md` as a restrictive allowlist and `CLEAN_ROOM_EVIDENCE.md` as a step-by-step evidence ledger; strengthened `CLEAN_ROOM.md` to require records for every future step.
- Current work session baseline was HEAD `6db9a7e7b84b606a02e2ddf0d34cbd3083e0be96`; PR #1 was open/draft against main. Baseline CI run `47468032000` passed install, typecheck, tests, and build.
- Consulted only project-owned files, official R API documentation (textual contract only), RFC 4180, and the WHATWG Encoding Standard. No R/package source, function body, mirror, debugger output, or implementation code was accessed in this session.
- ReactiveStat is private and GitHub reports no license; its README describes a copy of the web application. A recursive tree listing showed many CSV data paths and an R generator filename, but no data or R file was opened. The corpus is quarantined pending exact origin and rights verification.
- Historical per-step provenance records do not exist for earlier work. Existing clean-room claims in older WORKLOG entries are not retroactively certified. No new parser behavior is being added until this gap and fixture origins are addressed.

## Implemented foundation
- TypeScript package scaffold and CI workflow.
- UTF-8 / Shift_JIS decoding with automatic selection.
- Delimited parser, quoted fields, doubled quotes, embedded newlines, CSV/TSV readers.
- Whitespace-delimited `readTable()`, line reader, token scanner.
- Basic type inference and missing-value handling.
- Physical record number reporting for short rows after skipped blank lines (fix and regression test).
- `commentChar`: optional comment stripping outside quoted fields in delimited readers; `readTable()` defaults to `#`.
- `dec`: configurable one-character decimal mark for numeric inference.
- Tests and docs for comment/decimal behavior and whitespace around missing tokens.

## Row-name import (new)
- Added optional `DataFrame.rowNames` and `DelimitedOptions.rowNames?: boolean | "auto"`.
- Default `"auto"`: when a header exists and every data record has exactly one more field than the header, extract the first field as row names. The remaining fields are parsed against the header.
- `false` disables detection; `true` explicitly extracts the first field, including when `header=false` (remaining columns get V1, V2, ...).
- Row names remain strings and are excluded from `ncol`.
- Added CSV, no-header, inconsistent-width, header-only, and whitespace-table tests; updated the text-input spec, README, and roadmap.

## Missing-value semantics (new)
- Confirmed and documented `naStrings` as a replacement list: default `["", "NA"]`; `[]` disables textual missing tokens.
- Matching is exact or after trimming surrounding whitespace, including in explicitly typed character columns; non-missing character values retain original whitespace.
- Fixed structural padding so cells added to short rows are always null, even when a custom `naStrings` list excludes the empty string. This is tracked separately from literal empty fields.
- Added tests for replacement behavior, padded tokens, empty character values, and structural padding.

## Column classes (new)
- Added positional `colClasses` entries: `auto`, `character`, `numeric`, `integer`, `logical`, and `skip`; omitted trailing entries default to `auto`.
- Explicit numeric conversion uses `dec`; integer additionally requires a safe integer; logical accepts case-insensitive true/false. Invalid non-missing values throw TypeError with column and data-row context.
- Missing tokens remain null. Character columns preserve source whitespace. Skipped columns are omitted from names/columns/ncol.
- Exported the `ColumnClass` type and documented the positional semantics. Added tests for conversion, skip, numeric decimal mark, invalid values, partial vectors, and length validation.
- Test fixture was corrected to call `readDelimited()` (not `readCsv()`) when supplying a custom separator; fix commit `961dadb1fa7bf787fb5581eeaf0f1e62b67c8cfb`.

## Black-box compatibility experiment harness (new)
- Added `experiments/base-reader-compat.R`, a base-R-only script that records R version, platform, locale, timezone, session info, warnings, and dput results for row-name auto-detection, rectangular CSV, colClasses/skip, custom NA tokens, empty character fields, padded rows, decimal comma, comment markers, and whitespace preservation.
- Added README instructions. This script has **not** been executed in an R runtime yet; do not infer or claim R compatibility from the harness alone. Run it in an R environment and commit the raw output with environment metadata before adjusting behavior.

## CI diagnosis and current status
1. At `1d2c4e7aeb5ec05be3ddc0dd674a2829b7ee4379`, CI typecheck failed because `test/text-input.test.ts` called `readDelimited()` without importing it. The library export already existed.
2. Added the missing import in commit `c3674c098105be39f70c271bc0871ed08a164a34`.
3. CI run `47466695000` confirmed `npm run typecheck` passes. Its test step ran 63 tests: 62 passed, 1 failed.
4. The failing assertion expected a single column to contain both numeric `2` and string `"x#y"`. The implementation deliberately infers a common type per column; because one value is character, the whole column remains character. With `trimFields: false`, the pre-comment whitespace in `"2 "` is preserved. This is consistent with the documented preservation of character-field whitespace; it is not a parser defect.
5. Updated the test to expect the character column `["2 ", "x#y"]` and added a separate regression test confirming that a fully numeric column remains numeric when a comment follows a field. Test adjustment commit: `588e17d6aaa11704c78c3fae38ad1e173d62a134`.
6. The first version of the new numeric-comment regression fixture accidentally contained literal backslash-n text instead of newline escapes, so the test had no `b` column. Corrected the fixture in commit `3358e45c871117681391c599779dde35649adf6d`.
7. GitHub Actions run `47466890068` for code commit `3358e45c...` completed successfully: `npm install`, `npm run typecheck`, `npm test` (64/64), and `npm run build` all passed.

Row-name CI run `47467228171` for code commit `480d83a3...` completed successfully: install, typecheck, all tests, and build passed.

Column-class CI run `47467440723` failed at typecheck because one test passed `sep` to `readCsv()` (whose type intentionally omits that option). The test was corrected to use `readDelimited()` in commit `961dadb1fa7bf787fb5581eeaf0f1e62b67c8cfb`. GitHub Actions run `47467512541` for code commit `961dadb1...` completed successfully: install, typecheck, tests, and build all passed.

Missing-value CI run `47467685220` for code commit `b4f5890962a1ea0eba9152455145db40fb7a1648` completed successfully: install, typecheck, tests, and build all passed.

## Phase 1 roadmap
1. Execute `experiments/base-reader-compat.R` in a real R runtime, commit raw outputs and metadata, and compare observed behavior with the current specification.
2. Expand Japanese encoding fixtures and document supported/unsupported differences.
3. Streaming readers after the eager reader semantics stabilize.

## Important semantics and review points
- Delimited readers: comment handling disabled by default; whitespace table reader: hash comment default.
- Comma decimal mark should normally be paired with a non-comma field separator.
- Character-valued fields preserve original whitespace; trim only for inference and missing-token checks.
- Verify comments after quoted fields, comments inside quotes, comment-only lines, CR/LF/CRLF, final line without newline, and line/record/offset diagnostics.
- Check that `readTable()` comment processing and record metadata remain consistent for blank/comment-only lines.
- Before editing, verify current branch HEAD and file SHAs; preserve the Draft PR and private repository.

## Handoff next action

Dependency/security hardening is complete for the current development toolchain:
- TypeScript pinned to 5.9.3; Vitest upgraded and pinned to 5.1.2.
- Lockfile v3 committed on this branch; 63 package license records inventoried in `DEPENDENCY_LICENSES.md`.
- `npm audit` reports zero known vulnerabilities.
- GitHub Actions are pinned by full commit SHA: checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2; upstream LICENSE files verified as MIT.

Verification after action pinning:
- Push CI `47474171996`: passed lockfile install, audit, typecheck, all 108 tests, build, and all nine oracle checksums.
- PR CI `47474178339`: same success.
- R oracle workflow `47474114819`: succeeded with the pinned checkout action.

Remaining clean-room/MIT gates:
- Historical inline test fixtures with unrecorded origin remain regression-only; the ReactiveStat corpus remains quarantined.
- Runtime dependency count is zero, but exact release integration into rStats.js has not begun.
- Locale/version oracle coverage is currently R 4.3.3 on Ubuntu 24.04 / C.UTF-8.
- Need review legacy tests against approved standards/public docs or replace them with newly authored fixtures.

Next: continue the fixture provenance audit, beginning with the legacy CSV/parser cases and the line/token reader cases. Keep each conclusion linked to a public standard/API source or mark it unverified and replace it. Do not read R/GPL implementation source or quarantined data. All writes explicitly target `work/basic-text-io`; PR #1 remains open/draft; never write to `main`.


## Provenance audit follow-up (2026-12-05)
- Rechecked the current `test/text-input.test.ts` tree and fixture manifest at starting HEAD `4027c43be31a02e2d931b4cb0774dd5772740da2`.
- Confirmed the test suite loads no external CSV fixtures; test inputs are inline strings/byte arrays.
- Preserved narrow approval for cases explicitly tied to the registered public manuals/oracle runs. All other historical cases remain regression-only; no authorship assumptions were made.
- ReactiveStat corpus and its R generator remain quarantined and unopened.
- No code/test behavior changed. Latest CI at the starting HEAD (`47474262825`) was green; no additional Actions run was triggered for this documentation-only audit.
- Follow-up commits: fixture manifest and evidence ledger are recorded in the Git history; see the current HEAD after this update.


## readLines option-validation fix (2026-12-05)
- Starting HEAD: `dc08ffa080542fc0ea1b2a95e41ba054d1a87247` on `work/basic-text-io`.
- Changed `src/lines.ts`: validate `n` before early returns; valid integer semantics are unchanged.
- Added a regression test for `n=0` and fractional `n` on empty/nonempty input.
- Basis: registered public API contract R-DOC-006 plus an independently derived validation invariant. No prohibited source or quarantined data accessed.
- Local JS test execution unavailable in this connected session; GitHub Actions is the required verification and was pending at commit creation.

- Step 025 implementation commit: `b6b14cff18c031f4215336c7dde4812399e46034`.
- Push CI [47493003208](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493003208) and PR CI [47493006865](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493006865) both completed successfully, including typecheck, tests, build, dependency audit, and archived oracle checksum verification.


## Streaming line-reader foundation (2026-12-05)
- Added `readLinesStream()` for lazy iteration over `AsyncIterable<string>` decoded chunks.
- Handles CR/LF/CRLF including split CRLF, interior blank lines, terminal newline behavior, final unterminated lines, `n`, and NUL policies.
- Explicitly does not decode byte chunks or claim streaming CSV/data-frame support; broader streaming readers remain on the roadmap.
- Added tests/spec/README/export/type and clean-room evidence. This is an independent JS extension, not an R-parity claim.
- Starting HEAD: `49da7de8f42fe051f09e7ec48686764aa4100d61`; local tests unavailable, CI pending.


- Initial streaming-reader CI runs [47493365889](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493365889) and [47493371395](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493371395) failed only in the four new tests: test inputs had doubled backslash escapes and therefore did not contain actual line endings/NUL. Typecheck/build and 109 existing tests passed. Corrected the test literals; follow-up CI is required.


- Streaming implementation commit: `39f3b73d921d7c740c0b31da82f83021cdef482d`; test-literal correction: `2cc863e7f151f82869c653f7fe3a21f7cc834996`.
- Initial CI failed due to over-escaped test input literals; corrected without changing the implementation.
- Final push CI [47493480346](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493480346) and PR CI [47493486164](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493486164) passed. The push run confirmed 113/113 tests plus typecheck, build, dependency audit, and archived oracle checksum verification.


## Binary import scope and source audit (2026-12-05)

- Confirmed the intended browser API direction: byte input from ArrayBuffer/typed-array views, common DataFrame output, no runtime dependencies.
- Added Phase 2 format roadmap and explicit initial exclusions (.xls/BIFF, Minitab, Systat, dBase, ARFF, EpiInfo, RDS/workspaces, write-side).
- Registered public Stata overview, SAS XPORT v5/v8 documentation, Library of Congress format descriptions, ECMA-376 and Microsoft SpreadsheetML documentation.
- ReadStat was checked at pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`: MIT LICENSE inspected; README confirms DTA 104–119, XPORT, SAS7BDAT, SPSS SAV/ZSAV/POR support. No implementation source was opened; code-port approval remains pending per-file/dependency review.
- SPSS SAV has no official public specification according to the Library of Congress overview; public summary alone is not enough for an independent complete parser.
- No R/GPL source or quarantined ReactiveStat fixture data accessed.
- Documentation-only; no Actions run triggered. See CLEAN_ROOM_EVIDENCE.md Step 027.


## BinaryReader foundation (2026-12-05)

- Added a browser-native `BinaryReader` over ArrayBuffer / ArrayBufferView with byte-order selection, bounds-checked cursor operations, 8/16/32/64-bit integer reads, float32/float64 reads, byte views, peeking, and bounded child readers.
- Added independently authored unit tests and binary-reader specification; exported the primitive and documented that no statistical file format is parsed yet.
- No runtime dependency added. No R, GPL package, ReadStat implementation source, or third-party parser source accessed.
- Push CI [47494121774](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47494121774) and PR CI [47494124659](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47494124659) both passed install/audit, typecheck, tests, build, and oracle checksum verification.
- See CLEAN_ROOM_EVIDENCE.md Step 028. BinaryReader is a foundation, not yet a format reader.


## ReadStat SAS7BDAT source map (2026-12-05)

- Began the user-authorized MIT ReadStat audit at commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`.
- Listed candidate source paths and inspected only opening snippets of the SAS7BDAT reader, RLE/RDC decompressors, SAS support file, IEEE converter, and public header. No source code copied or translated.
- The SAS7BDAT reader depends on RLE/RDC and shared metadata/conversion/encoding helpers; dependency closure and per-file notices remain to be audited.
- Excluded `src/sas/ieee.c` from the SAS7BDAT candidate because it explicitly says it is modified from SAS TS-140 material; no reuse decision made for that file.
- No R or GPL source accessed. See CLEAN_ROOM_EVIDENCE.md Step 029.


## SAS RLE/RDC decompression (2026-12-05)

- Pinned ReadStat at `0fc1b47a6728ad9f195f535bf9192e0da20e6895`; inspected full RLE and RDC decompressor source files and root MIT license.
- Added a narrowly scoped TypeScript adaptation of the two decompression routines, with exact expected output length, default 64 MiB cap, strict truncation/bounds checks, and browser-only byte APIs.
- Recorded full upstream MIT notice and blob provenance in THIRD_PARTY_NOTICES.md before adding the port. No compressor, parser framework, native I/O, iconv, or allocator code was imported.
- Added synthetic unit tests, public exports, a specification, README and roadmap updates.
- No R/GPL source or external SAS fixture used. This step is an MIT code adaptation, not an independent clean-room algorithm.
- Initial CI exposed one test failure in RLE compact literal-copy command decoding; fixed and expanded coverage. Follow-up workflow run pending at time of this entry.
- See CLEAN_ROOM_EVIDENCE.md Step 030.


## IBM HFP and SAS XPORT V5 (2026-12-05)

- Registered official SAS XPORT V5 record-layout documentation and IBM/SAS HFP representation references.
- Independently implemented IBM hexadecimal float conversion, including truncated numeric fields and special missing markers.
- Implemented a single-member XPORT V5 reader for 80-byte records and 136/140-byte NAMESTR descriptors; returns DataFrame columns plus variable/member metadata and special missing-code metadata.
- Observation-count inference is conservative: because V5 pads the final 80-byte record and the documented headers do not carry a definitive count, the reader requires explicit rowCount when multiple padding interpretations are possible.
- Added synthetic fixture tests, docs, exports, resource limits, malformed input checks, and roadmap update. No R/GPL source or SAS conversion code was used.
- Push CI 47495045995 and PR CI 47495050826 passed dependency audit, typecheck, tests, build, and oracle checksums.
- Real SAS-generated fixture / independent R oracle validation remains open. See CLEAN_ROOM_EVIDENCE.md Step 031.


## SAS XPORT V8 (2026-12-05)

- Registered and consulted SAS Institute's official V8/V9 XPORT record-layout paper, pp. 2–10.
- Added a single-member V8 reader with 32-byte names, 256-byte labels, LABELV8/LABELV9 metadata streams, long format/informat descriptions, IBM HFP numeric decoding, and special missing-value metadata.
- Added synthetic tests for long names/labels and LABELV8/LABELV9 handling; exported API and added spec/README/roadmap documentation.
- No R/GPL or third-party parser source used. No runtime dependencies added.
- Push CI 47495234894 and PR CI 47495240590 passed; 143 tests, typecheck, build, dependency audit, and oracle checksums all green.
- Real SAS-generated fixture and independent R oracle comparison remain open. See CLEAN_ROOM_EVIDENCE.md Step 032.


## Format oracle validation (2026-12-05)

- Added a separate GitHub Actions workflow installing binary `foreign`, `haven`, and `readxl` packages; recorded versions 0.8.86, 2.5.4, and 1.4.3. These are CI oracle packages, not rDataIO dependencies; cloud-r availability remains unverified.
- Generated real XPORT V5/V8 files through the documented `haven::write_xpt` public API and compared parser results. The oracle exposed incorrect V5/V8 header spacing and NAMESTR offsets; corrected them and reran successfully.
- Compared `readXlsx` against `readxl::read_excel` on the bundled `datasets.xlsx` / `chickwts` sheet (71 × 2); all values matched.
- Archived fixtures/checksums in Actions artifact 15922783571. See CLEAN_ROOM_EVIDENCE.md Step 033.
- Recorded an unexpected search-result source excerpt exposure from haven in SOURCE_REGISTER.md; it was excluded and not used.

## SPSS decompression foundation (2026-12-05)

- Added a stateful SAV compressed-row decoder and ZSAV zlib block decompressor, adapting only the MIT ReadStat decompression routine and block framing.
- Uses browser-native DecompressionStream; no runtime dependencies. Full SAV dictionary parser and POR reader are not yet implemented.
- Added tests, documentation, exports, and third-party notices. Main push/PR CI both passed 155 tests. See CLEAN_ROOM_EVIDENCE.md Step 034.


## Current handoff checkpoint (2026-12-05, verified against GitHub)

This section supersedes older "next action" notes above where they conflict.

- Repository: `numero-uno-jpn/rDataIO.js` (private temporary project; eventual integration target is `numero-uno-jpn/rStats.js`).
- Active work branch: `work/basic-text-io`.
- Verified branch HEAD at this checkpoint: `4878606a62c3b8a1d821cb7ee5f2a7ae18ff5898`.
- Draft PR: #1, base `main`, still open and draft. Do not merge or write to `main`.
- Latest recorded workflow runs: push CI `47498350867` and R/oracle workflow `47498350861`; both reported successful in the GitHub Actions run summaries checked for this handoff.
- Exported implementation currently includes text readers, `BinaryReader`, SAS XPORT V5/V8 readers, XLSX reader, SPSS SAV reader, and SPSS SAV/ZSAV decompression primitives.
- Test count recorded in the latest binary-format worklog: 155. Do not assume this is the exact count at a later HEAD without rerunning CI.
- Implemented binary formats: SAS XPORT V5/V8; SPSS SAV core; SPSS ZSAV decompression/core path; XLSX core. These still have documented gaps and/or real-world validation work.
- SAS7BDAT: only the RLE/RDC decompression primitives are implemented; page/header/subheader parsing, row assembly, metadata, and encoding are not yet implemented.
- Not implemented: Stata DTA, SPSS POR, Excel XLS/BIFF, Minitab, Systat, dBase, ARFF, EpiInfo, RDS/RData.
- Important scope correction: the previous conversational summary overstated SAS7BDAT as a likely immediate next target. The roadmap still treats it as a separately gated workstream. Continue from the actual roadmap and source-approval gates, not that conversational suggestion.
- Clean-room constraints remain mandatory. No R or GPL package implementation source may be read by implementers. Public documentation and approved black-box oracle outputs only, except explicitly audited and notice-preserved MIT ReadStat adaptations. Do not expand those adaptations without per-file provenance/dependency review.
- Remaining release gates include fixture-by-fixture provenance audit, SPSS extended records and real-world oracle validation, XLSX extended OOXML/oracle cases, SAS7BDAT parser, Stata specification coverage, structured common metadata/errors, and complete clean-room/MIT audit.
- Next session must first re-fetch the branch ref and verify its HEAD; inspect this `WORKLOG.md`, `ROADMAP.md`, `SOURCE_REGISTER.md`, and the tail/current steps of `CLEAN_ROOM_EVIDENCE.md`. Then resume at the roadmap's next unblocked task. Keep all writes on `work/basic-text-io`, preserve Draft PR #1, and rely on GitHub Actions rather than assuming local test execution.
- This checkpoint was recorded from a live GitHub inspection on 2026-12-05. It is a handoff record, not a claim that every listed feature has passed independent real-world validation.


## Binary-format continuation review (2026-12-05)

- Re-fetched work/basic-text-io through the GitHub Branch API. Current starting HEAD was 331834ed602740392eb7ed907129602f5ea74e4c; its parent is the prior checkpoint 4878606a62c3b8a1d821cb7ee5f2a7ae18ff5898. Draft PR #1 is still open/draft against main.
- Read the Current handoff checkpoint, ROADMAP.md, SOURCE_REGISTER.md, CLEAN_ROOM_EVIDENCE.md, current SPSS SAV/XLSX specifications, and current parser/export/test inventory.
- SPSS POR: registered GNU PSPP's textual Portable File Format chapter and PRONOM fmt/997 as documentation-only sources. POR remains a separate parser; no code has been added yet.
- SAS7BDAT: no official public technical specification was found. The CC BY-SA 3.0 vignette remains excluded. Existing MIT ReadStat approval covers only RLE/RDC decompression, not parser files; parser work is gated pending per-file review and explicit approval for additional MIT adaptations.
- SPSS SAV/ZSAV: current standard reader supports ordinary numeric/fixed-width string dictionary and three compression paths, but very-long strings, long-string labels/missing values, VAX floats, and additional records remain unsupported; real-world oracle validation is pending.
- Stata DTA: official public StataCorp overview explicitly directs programmers to the in-product help dta for the full technical layout. Do not implement until that full official spec is obtained.
- XLSX: current implementation supports core single-sheet OOXML, but merged cells, unusual date formats, large/multi-sheet real-workbook oracle cases remain open.
- This source-gate documentation update made no parser behavior changes. No R/GPL/PSPP parser source or quarantined fixture data was accessed. All writes remain restricted to this branch.

## Current handoff checkpoint (2026-12-05, continuation review)

- Branch: work/basic-text-io; current HEAD after this documentation sequence must be re-fetched before the next write.
- Draft PR #1 remains open/draft; do not merge or write to main.
- Current source gates: SAS7BDAT parser requires per-file MIT source audit/approval; Stata DTA requires full official Stata help dta technical specification; SPSS POR has registered text documentation and is ready for a separate parser implementation; SPSS SAV/ZSAV extensions and XLSX real-workbook coverage remain open.
- Continue using GitHub Actions for typecheck/tests/build/oracle validation. Do not assume local tests ran.


## Parser implementation continuation (2026-12-05)

- Starting HEAD for this work block: `331834ed602740392eb7ed907129602f5ea74e4c`; branch `work/basic-text-io`; PR #1 remains open and Draft against main.
- User explicitly authorized ReadStat MIT source as an implementation/porting source and clarified that routine GitHub Actions CI runs are not needed for parser implementation. No workflow was manually dispatched. Push-triggered automation may run according to repository settings; no result is claimed.
- SAS7BDAT: added `src/sas7bdat.ts`, public export `readSas7bdat`, and synthetic fixture tests. Adapted the pinned MIT ReadStat parser/header state from commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. Added 32-/64-bit and byte-order handling, metadata subheaders, data/mixed pages, deleted-row bitmaps, moved-row pointers, and existing RLE/RDC decompressor dispatch. Source file hashes and MIT attribution are in SOURCE_REGISTER.md and THIRD_PARTY_NOTICES.md. Real SAS vendor fixtures are still required.
- SPSS SAV/ZSAV: implemented subtype 14 very-long-string widths, subtype 21 long-string value labels, and subtype 22 long-string missing values. Long strings reconstruct 255-byte payload groups with per-group padding omitted. Added a synthetic 300-byte long-string fixture with labels and missing values. Vendor-produced real-file validation remains open.
- SPSS POR: added independent `src/spss-por.ts` and public export `readSpssPor`; it is not a SAV wrapper. Supports portable header/translation table, 80-column line handling, base-30 numeric values (BigInt rational rounding), dictionary tags, variable formats, discrete/range missing values, labels, notes, and case data. Added a synthetic POR test. Exact ReadStat MIT source hashes are registered. Vendor-produced POR validation remains open.
- Stata DTA remains blocked until the complete official programmer specification is obtained.
- XLSX remains next after the above parsers receive real-file validation.
- Test files were authored but not executed in this session. Do not claim tests or CI passed.

## Current handoff checkpoint (2026-12-05, parser implementation)

- Branch: `work/basic-text-io`; the current branch HEAD must be fetched before the next code write.
- PR #1 remains Open / Draft against main. Do not merge or write to main.
- Implemented readers: initial SAS7BDAT parser, SAV/ZSAV extended long-string records, standalone SPSS POR parser.
- Immediate next tasks: validate SAS7BDAT/SAV/ZSAV/POR with vendor-produced real files and a black-box reference reader; fix observed differences; then expand XLSX real-workbook support.
- Stata DTA remains gated on the full official Stata help dta programmer specification.
- Do not manually dispatch GitHub Actions CI for ordinary parser edits. Author focused tests and run a deliberate validation pass when appropriate.
- Preserve the pinned ReadStat MIT notices and exact source-file provenance. No GPL package source was consulted or used.


## Current handoff checkpoint (2026-12-05, implementation update 2)

- Branch: `work/basic-text-io`; fetch the GitHub branch ref before the next write. PR #1 remains Open / Draft against main.
- SAS7BDAT: initial reader `readSas7bdat` in `src/sas7bdat.ts`; synthetic fixtures now cover 32-bit and 64-bit little-endian headers/page pointers. Parser includes ordered META/AMD text-blob scan, core metadata subheaders, DATA/MIX pages, deleted bitmaps, moved rows, RLE/RDC dispatch, and expanded SAS encoding-code lookup. Real SAS files and additional byte-order/encoding/page variants remain unverified.
- SPSS SAV/ZSAV: subtype 14/21/22 long-string extension records and 300-byte string reconstruction are implemented, with synthetic coverage. Vendor-produced long-string files and VAX floats remain unverified/unsupported.
- SPSS POR: independent `readSpssPor` parser and synthetic fixture are present. Base-30 values use BigInt rational-to-binary64 ties-to-even rounding. Real POR files and uncommon character translation tables remain unverified.
- Stata DTA: do not implement until full official Stata `help dta` programmer specification is secured.
- XLSX: next implementation target is real workbook coverage (multi-sheet, merged cells, date systems/styles and edge cases).
- Tests were authored but not run. No GitHub Actions workflow was manually dispatched; do not claim CI passed.
- MIT ReadStat source approvals are limited to exact pinned files recorded in SOURCE_REGISTER.md; retain notices. No GPL source was consulted.


## Current handoff checkpoint (2026-12-05, implementation update 3)

- Branch: `work/basic-text-io`; re-fetch branch HEAD before the next write. PR #1 remains Open / Draft against main.
- SAS7BDAT: `readSas7bdat` exported. Synthetic 32-bit little-endian, 32-bit big-endian, and 64-bit little-endian fixtures; parser includes metadata/AMD scan ordering, core subheaders, DATA/MIX rows, deleted bitmap, moved rows, RLE/RDC, expanded charset map. Real SAS fixtures and big-endian/legacy encoding validation remain open.
- SPSS SAV/ZSAV: subtype 14/21/22 very-long-string width, value-label and missing-value records implemented; 300-byte string synthetic fixture. Vendor real-file validation and VAX float support remain open.
- SPSS POR: standalone `readSpssPor` exported; numeric and string case fixtures, value labels and missing values covered synthetically. Vendor POR and unusual translation-table validation remain open.
- XLSX: self-closing empty rows, merged-range metadata, sheet count and non-first worksheet selection, incremental cell limit, and ZIP local/central name/flag checks implemented. Merged values are not expanded. Synthetic fixture extended; real Excel oracle still required.
- Stata DTA remains blocked pending full official Stata `help dta` programmer specification.
- Tests were authored but not executed. No Actions workflow was manually dispatched; do not claim CI passed.
- Preserve MIT notices and exact pinned ReadStat file approvals. No GPL package source was used.


## Current handoff checkpoint (2026-12-05, final implementation state)

- Branch: `work/basic-text-io`; fetch branch HEAD before any further write. PR #1 remains Open / Draft against main.
- SAS7BDAT: `readSas7bdat` exported; 32-bit LE, 32-bit BE and 64-bit LE synthetic fixtures. Supports metadata/AMD scan ordering, core subheaders, DATA/MIX rows, deleted bitmaps, moved rows, RLE/RDC, and expanded charset lookup. See `specs/sas7bdat.md`. Real files and 64-bit BE remain unverified.
- SAV/ZSAV: subtype 14/21/22 long-string records implemented; synthetic 300-byte string fixture includes labels and missing values. VAX floats and vendor real-file validation remain open.
- POR: independent `readSpssPor` parser; synthetic numeric/string cases, value labels and missing values. Vendor POR and unusual translation tables remain unverified.
- XLSX: selected-sheet support plus sheet count, merged-range metadata, self-closing empty rows, incremental cell limits, and local/central ZIP name/flag validation. Merged values are not expanded; real workbook oracle remains open.
- Stata DTA: blocked pending full official Stata `help dta` programmer specification.
- Tests are authored but have not been executed. No GitHub Actions workflow was manually dispatched; do not claim tests/CI passed.
- Preserve all MIT notices and exact source-file approval scope. No GPL package source was used.


- Last verified branch HEAD before this handoff-record update: `1d625b2a046054c9dacf71f5838825594f4cff1e`. PR #1 was rechecked as Open / Draft, base `main`; the PR head matched that SHA. The handoff update itself will advance the branch; fetch the branch ref at the start of the next session.

## Current handoff checkpoint (2026-12-05, binary-reader review and hardening)

- Live starting HEAD for this work block: `5041fc8542169e63c3efa12a0ca95ac3124ae23d`; PR #1 was Open / Draft against `main`. All subsequent writes were explicitly targeted to `work/basic-text-io`.
- Re-reviewed the SAS7BDAT, SPSS SAV, SPSS POR, XLSX readers, their tests/specifications, public exports, source register, third-party notices, roadmap, and clean-room evidence ledger.
- SAS7BDAT: added a synthetic 64-bit big-endian fixture covering 64-bit header fields, page pointers, subheader signatures, metadata references, and numeric row decoding. The four synthetic endian/bitness combinations are now represented in tests. This is not vendor-file validation.
- SPSS POR: corrected overflow conversion so values outside the finite binary64 range become signed infinities rather than being clamped to `Number.MAX_VALUE`; added positive/negative overflow regression cases. The base-30 exponent grammar remains the tested input path.
- XLSX: changed deflate extraction to consume decompressed chunks incrementally and abort as soon as output exceeds the central-directory uncompressed-size declaration. Added a regression case that lowers the declared size while leaving the deflate payload unchanged.
- Documentation: updated SAS7BDAT, POR, and XLSX specifications; reconciled binary-format status in ROADMAP.md; clarified the top-level third-party notice so it no longer contradicts the explicit ReadStat MIT adaptations.
- Provenance: no new external source was consulted in this work block. Existing ReadStat adaptations remain limited to the exact pinned files and blobs already recorded in SOURCE_REGISTER.md and THIRD_PARTY_NOTICES.md. No GPL source was used.
- Validation: no local test runner or TypeScript compiler was executed; no GitHub Actions workflow was manually dispatched. The new tests are authored but unexecuted. No vendor-produced SAS/SAV/ZSAV/POR/XLSX files were available for this pass.
- Remaining priorities: run the focused synthetic tests and typecheck in a deliberate validation pass; obtain anonymized/vendor-produced files for all four formats; inspect SAV/VAX and extended dictionary records; verify POR translation-table variants and base-30 rounding edge cases; continue XLSX OOXML/XML hardening; keep Stata DTA blocked until the complete official Stata `help dta` programmer specification is available.
- PR #1 remains Open / Draft; do not merge or write to `main`. Fetch the live branch ref at the start of the next session because this checkpoint commit itself advances the branch.
- The step evidence for this review was appended in `CLEAN_ROOM_EVIDENCE.md` in commit `0b71c55aacd17d2af4cc9d3c931745c31759c72f`; the live branch ref must still be fetched rather than inferred from this log.

## 2026-12-05 — SPSS SAV VAX D-floating implementation

### Starting state

- Resumed from the mandatory `main` handoff and `WORKLOG.md`; the main worklog's next task was SAV VAX floating-point support.
- Development branch: `work/basic-text-io`. All writes in this step targeted this branch.
- PR #1 remains Open / Draft against `main`; it was not merged or changed.
- Repository comparison after this work: `work/basic-text-io` is 583 commits ahead and 4 behind `main`; comparison base is `e62ea47f7e2dd64f8ddc4065529a10467550230f`, merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`. This is a diverged branch; do not merge `main` as part of this task.

### Specification findings

- SPSS machine integer information code 3 identifies DEC VAX E. The SPSS system-file floating fields are 64-bit; Intel's public VAXD documentation identifies 8-byte REAL as VAX D_float.
- Registered public documentation describes VAX D as a 64-bit format with four 16-bit words, little-endian bytes within each word, an 8-bit excess-128 exponent, a sign bit, and 55 stored fraction bits plus the implicit leading bit.
- Exponent zero/sign zero is zero, including dirty-zero fraction patterns. Exponent zero/sign one is a reserved operand. VAX D does not encode IEEE infinities or NaNs.
- SPSS raw machine floating-point sentinel fields are compared against on-disk bytes before conversion. VAX defaults are supplied when subtype 4 is absent.

### Implementation

- Added `decodeVaxD` in `src/spss-sav.ts`; the decoder reconstructs the 56-bit significand with BigInt and converts to binary64 with one BigInt-to-Number rounding followed by exact power-of-two scaling.
- Added VAX code 3 to metadata (`VAX D`) and accepted only for uncompressed SAV data with little-endian integer layout and compatible machine-info endianness code. VAX with row compression/ZSAV or big-endian layout is explicitly rejected.
- Existing IEEE and IBM hexadecimal paths were left intact.
- Added synthetic test coverage for positive/negative values, true and dirty zero, low and high exponent cases, raw SYSMIS/HIGHEST/LOWEST patterns, reserved operands, and unsupported layout/compression combinations.
- Updated `specs/spss-sav.md`, `ROADMAP.md`, `SOURCE_REGISTER.md`, and `CLEAN_ROOM_EVIDENCE.md`.

### Clean-room and source disclosure

- Public specification sources used as implementation references are registered in `SOURCE_REGISTER.md`: PSPP Developers Guide documentation for SPSS record semantics, the USGS Open-File Report 2005-1424 for VAX format details, and Intel's VAXD format documentation. No conversion implementation was ported.
- During initial web research, two DEC/VSI VAX manuals carrying restrictive/confidential notices were opened and then excluded from the permitted implementation basis. Their status is disclosed in `SOURCE_REGISTER.md`; the implementation facts were cross-checked against the public USGS report and Intel documentation.
- Search-result excerpts from a PSPP implementation-source page and a Rust VAX conversion-source page appeared incidentally; neither source page was opened and neither excerpt was used as implementation input. This exposure is explicitly recorded.
- The existing ReadStat MIT adaptations remain separately attributed and their approved file scope was not expanded. No new third-party code or runtime dependency was added.

### Validation

- A standalone Python arithmetic sanity check exercised encode/decode round trips for 1, 1.5, -1.5, 90, 99, 100, 2^-128, and 2^126; all returned the original values. This is not a project test-suite run.
- Vitest, TypeScript typecheck, and package build were not run because no local repository checkout/runtime was available through the current GitHub-only work path.
- No GitHub Actions workflow was manually dispatched.
- No vendor-produced VAX SAV file or independent-reader comparison has been performed. The synthetic tests are authored but unexecuted.

### Commits in this step

- `ff2c92bf41e503e1b61a5fdf15991df9d7a02aaf` — VAX D decoder and metadata support.
- `4bc53702dc44194ead9937926051b3c6925fd389`, `4aa2a5146287e36327d411788c6d5f2dda0063a1`, `ad0574ee01a1f19d73313b715f31ee7b06f62ed4`, `6a440aefdf110189e01e9851422bc71ad87934b5`, `ea5f1aaa8cd010a8e347638325ae955e7781818e` — VAX synthetic fixtures and regression coverage.
- `078ab2cb4d239f76ca65a34171cd68dd4914f3b5`, `2d104a9dbfdb1fafce1c61fda08954f694de91b3`, `ff6f4bf84226fbe027afe51be6f1e0d74879284b`, `e048ba3b396ed7a8737624ce84dcf8dfeaa220a9` — SAV specification and roadmap updates.
- `664895b6d6db43493137ca364c71d8771b1785e5`, `b54b5bb8ceae7cbdc2e9622082b786aede516361`, `36a121781639ea06be95c5d9b207021e863a61ba`, `c7a592c03b1689bd32e728feed71e9a33572c5ef` — source register/provenance updates.
- `44493866a82bfc7f80f0f642dd2f9ad415ac6b87`, `932122e1819598c592cb999036e3f414e0dff47a`, `4d4e3699f1bc1a8d7dd96f82de58827330d0f035` — clean-room evidence and research-exclusion disclosure.
- `8b4708326b8312c380cdd989e80f9da882a86ace` — validate machine-info endianness for VAX.

### Exact next action

Run `npm test -- test/spss-sav.test.ts` (or the equivalent focused Vitest invocation), `npm run typecheck`, and `npm run build` in a local checkout of the latest branch; fix any failures before claiming VAX support validated. Then obtain a vendor-produced uncompressed VAX SAV fixture and compare values and metadata against an independent licensed reader. Keep VAX compression and big-endian layouts unsupported until separately specified and tested.

**Additional follow-up commits:** `1091094bd9704200043fa54383ea437d1d395357` adds coverage for VAX sentinel defaults when the subtype 4 floating-point-info record is absent; `eac65479e3065b9f3bb7393af59190211777b3e9` removes an obsolete long-string limitation from the SAV specification.

**Ending branch HEAD before this log update:** `eac65479e3065b9f3bb7393af59190211777b3e9` (this WORKLOG update itself will advance the branch).

### Final repository recheck

- Latest comparison: branch `work/basic-text-io` is diverged, 595 commits ahead and 4 behind `main`; `main` HEAD is `e62ea47f7e2dd64f8ddc4065529a10467550230f`, merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`.
- PR #1 was rechecked: Open / Draft. No PR metadata or merge action was changed.
- `SOURCE_REGISTER.md` was clarified in `c53b2b9785326403f6edc9829d3d4f255d24f885` to state that the restrictive DEC/VSI manuals are excluded from the approved source set and that the committed format basis is the registered public USGS and Intel documentation.
- The SAV spec's obsolete long-string limitation was corrected in `eac65479e3065b9f3bb7393af59190211777b3e9`.
- **Latest branch HEAD before this final WORKLOG update:** `c53b2b9785326403f6edc9829d3d4f255d24f885`.

## 2026-12-05 — VAX header bias representation correction

### Starting point
- Read `DEVELOPMENT_HANDOFF.md` and `WORKLOG.md` on `main` before work, as required.
- Re-fetched `work/basic-text-io` and confirmed PR #1 remains Open / Draft, base `main`.
- The main handoff pointed to VAX support, but the development branch already contained Step 044's VAX D decoder, tests, specification, and provenance. Continued with an audit rather than duplicating the feature.

### Finding and changes
- The SPSS file header's `bias` field is itself a 64-bit `flt64`. Public SPSS system-file documentation states that floating fields may use IEEE, IBM, or VAX representation. The reader previously always parsed this header field as IEEE-754, even when machine-info code 3 declared VAX.
- Updated `src/spss-sav.ts` to decode the header bias using VAX D when floating representation code 3 is present. IEEE and IBM paths remain unchanged.
- Updated the synthetic VAX SAV builder in `test/spss-sav.test.ts` to encode the header bias as VAX D and added a reserved-operand regression test for the header field.
- Updated `specs/spss-sav.md` to document representation-aware decoding of the header bias.
- No change was made to the ReadStat MIT-derived code. No incompatible implementation source was consulted.

### Commits
- `21b135652cd6347a0dfcd6045e85afefadc1832b` — decode VAX header bias using VAX D.
- `34aec3a3db52976ee12a46296d48adf271e6a381` — encode VAX bias in synthetic SAV fixtures and add reserved-operand regression coverage.
- `dfb3e4107589589ab2c58c20d60b6009ac2c3f7f` — update SAV specification.
- Clean-room evidence update: `7d2f92ed63bdd37b50079177991b738da8415043`.

### Validation and limits
- Vitest, TypeScript typecheck, and build were not run; this session had GitHub file-edit access but no local repository checkout/runtime.
- No GitHub Actions workflow was manually dispatched.
- No vendor-produced VAX SAV fixture or independent-reader comparison was available.
- VAX remains limited to uncompressed, little-endian SAV. Public PSPP documentation says only IEEE floating-point system files have actually been encountered, so VAX compatibility remains unverified against a real file.

### Exact next action
Obtain or generate a vendor-authentic uncompressed VAX SAV file, then run the focused SAV tests, typecheck, and build in a local checkout. Compare decoded values and raw special sentinels against an independent licensed reader. Do not enable VAX row compression or big-endian VAX without separate format evidence.

**Source-register follow-up:** `SOURCE_REGISTER.md` row `SPSS-SYSFILE-FMT-002` now points to the current public PSPP System File Format page and explicitly records the header `flt64 bias` semantics. Clean-room evidence follow-up commit: `2b810581f26d491e3f29e472ba928f33eeca71d1`.

**Latest branch HEAD before this WORKLOG update:** `2b810581f26d491e3f29e472ba928f33eeca71d1`.

## 2026-12-05 — Strict VAX machine endianness validation

### Finding and change
- Continued from the prior VAX header-bias audit after re-reading the mandatory main handoff/worklog and checking the live PR.
- The registered PSPP system-file documentation defines machine-info endianness code 1 as big-endian and 2 as little-endian. The reader previously accepted code 0 (unspecified) for VAX when the file header integer layout happened to be little-endian.
- Tightened the VAX guard: VAX now requires both little-endian SAV integer layout and explicit machine-info endianness code 2.
- Added a synthetic regression case for code 0. Existing big-endian VAX rejection remains covered.

### Commits
- `ecfbd380d874c1f5be826215d5730934a5c13c86` — require explicit little-endian VAX machine declaration.
- `1f9f5e997d2463c08d2a06337513e7aa5aaf78f5` — add unspecified-endianness rejection test.
- Clean-room evidence: `2188ad87117b34c8c48fae85c90b6ab471caaf00`.

### Validation and limitations
- No local Vitest, TypeScript typecheck, or build was run; the current session has GitHub repository access but no local checkout/runtime.
- No GitHub Actions workflow was manually dispatched.
- Synthetic regression test is authored but unexecuted. No authentic VAX SAV fixture or independent licensed-reader comparison is available.
- VAX remains limited to uncompressed, little-endian SAV with explicit machine-info endianness code 2.

### Exact next action
Audit malformed and duplicate SPSS extension records, especially subtype 3 machine integer info and subtype 4 floating-point info. Reject malformed records rather than silently falling back to IEEE/default sentinels. Then add focused synthetic tests and record the decision before moving to another SAV extension family.

**Latest branch HEAD before this WORKLOG update:** `1f9f5e997d2463c08d2a06337513e7aa5aaf78f5`.

## 2026-12-05 — SPSS machine-info record integrity

### Finding and changes
- Audited subtype 3 and subtype 4 parsing after tightening VAX endianness.
- Previously, subtype 3/4 records with incorrect declared element size/count were silently ignored because the parser checked only data length. This could cause unintended IEEE/default-sentinel fallback. Duplicate records were also silently accepted.
- Subtype 3 now requires size 4/count 8 and subtype 4 requires size 8/count 3. Duplicate subtype 3 and subtype 4 records are rejected. Absence of optional records remains supported.
- Added tests for malformed subtype 3, malformed subtype 4, and duplicate subtype 3; updated the SAV spec.

### Commits
- `1f4910f8e463d25a39a9464552056f4f72559336` — validate machine-info dimensions and uniqueness.
- `42d0811184ec16e65f458fd5546486e17934dd6e` — add malformed/duplicate machine-info tests.
- Spec update: `b2be1442e9cf7a7aa1b3f28f382c556112352cbf`.
- Clean-room evidence: `26c6bffef856d77d68abaf61e4ed32183d52bf11`.

### Validation and limits
- Vitest, typecheck, and build were not run; no local repository runtime was available.
- No GitHub Actions workflow was manually dispatched.
- Tests are authored but unexecuted. No authentic SAV/VAX file or independent reader comparison is available.
- No incompatible implementation source was consulted; only registered public SPSS format documentation was used.

### Exact next action
Audit subtype 3 and subtype 4 handling against the rest of the extension-record parser, including missing subtype 3 behavior, subtype 4 defaults for IEEE/IBM/VAX, and special sentinel comparisons. Add tests for duplicate subtype 4 and ensure IEEE/IBM paths remain unchanged. Then proceed to the next documented SAV extension record family.

**Latest branch HEAD before this WORKLOG update:** `26c6bffef856d77d68abaf61e4ed32183d52bf11`.

## 2026-12-05 — IBM HFP SAV header bias correction

### Finding and changes
- Continued the subtype 3/4 audit and found the header bias was still decoded as IEEE-754 for IBM files. The bias is a `flt64` and must follow the file's declared floating-point representation. This was especially significant for byte-compressed IBM SAV files because the decompressor uses the bias to reconstruct numeric values.
- Updated the header bias path to use the existing IBM HFP decoder for representation code 2, alongside the VAX D decoder for code 3 and IEEE-754 for code 1.
- Added an independently authored IBM HFP fixture encoder for synthetic tests. Test fixtures now encode IBM header bias and numeric data in IBM format.
- Added tests for IBM uncompressed values, IBM byte-compressed values, and duplicate subtype 4 records. Existing IEEE and VAX tests remain in place.
- Updated the SAV specification to document representation-aware bias decoding.

### Commits
- `134459e8150ff6ccea2b4293cdfc6a001135ffbe` — decode IBM HFP header bias.
- `c34ed872c970a1edaf5ea41028bcc9b5f4921aa0` — add IBM HFP and duplicate subtype-4 tests.
- Spec update: `c8deceb7c39af8a00673d7df3ecc3b2c377284d7`.
- Clean-room evidence: `7ba438937cb279df7427bade22ec742c5e5b5114`.

### Validation and limitations
- Vitest, TypeScript typecheck, and build were not run; no local checkout/runtime is available in this session.
- No GitHub Actions workflow was manually dispatched.
- Tests are authored but unexecuted. No vendor-produced IBM SAV file or independent-reader comparison is available.
- IBM HFP uncompressed and compressed compatibility remains synthetic-only.

### Exact next action
Audit the raw special-value defaults for IEEE, IBM, and VAX when subtype 4 is absent. Verify the IBM/VAX sentinel bit patterns from registered public specifications before changing defaults; add fixtures that exercise SYSMIS, HIGHEST, and LOWEST for each representation. Then review subtype 3 absence and bias-based format detection without guessing undocumented variants.

**Latest branch HEAD before this WORKLOG update:** `7ba438937cb279df7427bade22ec742c5e5b5114`.

## 2026-12-05 — SAV representation-specific default sentinels

### Finding and changes
- Audited subtype 3/4 behavior and found that absent subtype 4 always fell back to IEEE-754 raw sentinel bits, even when subtype 3 declared IBM or VAX.
- The SPSS format documentation defines SYSMIS/HIGHEST/LOWEST relative to the active floating-point representation. Added IBM HFP raw defaults: largest negative, largest positive, and second-largest negative. Kept the existing VAX D raw patterns and IEEE defaults.
- Expanded the VAX default test to cover LOWEST and added IBM HFP defaults coverage for SYSMIS/HIGHEST/LOWEST.
- Fixed the synthetic SAV builder's duplicate-subtype support so the duplicate subtype 4 test actually emits two subtype 4 records.
- Updated the SAV specification.

### Commits
- `18bed2020a9697d1ac479eef2d996092b38a2544` — representation-specific IBM default sentinels.
- `5d5f2573a6a870a83f9f9af436a7973eba3a3aae` — IBM defaults, VAX LOWEST, and duplicate subtype 4 regression tests.
- Spec update: `3aeffdee2ee6014b56ac9a244eda72c136b43af6`.
- Clean-room evidence: `36baa267f34b727e58b0ecfe3cfcfcc1bbd982f9`.

### Validation and limitations
- Tests are authored but not executed. Vitest, TypeScript typecheck, and build were not run; no local runtime is available.
- No GitHub Actions workflow was manually dispatched.
- No authentic IBM/VAX SAV files or independent-reader comparisons are available.
- The IBM HFP default patterns are derived from the registered format definition and should be checked against a vendor-produced file before claiming real-world compatibility.

### Exact next action
Review the SAV header's floating-point format detection and the optional subtype 3 machine-info record. The public specification says the header bias can identify floating format and endianness, while subtype 3 may be absent. Determine a safe, evidence-based fallback for the supported 100.0 bias case; do not infer an undocumented layout when the bias is nonstandard. Also test the raw special-value patterns when subtype 4 is present for IBM and VAX.

**Latest branch HEAD before this WORKLOG update:** `36baa267f34b727e58b0ecfe3cfcfcc1bbd982f9`.

## 2026-12-05 — SAV floating-format detection from header bias

### Finding and changes
- Reviewed the optional subtype 3 behavior against the public SPSS specification. The parser defaulted to IEEE if subtype 3 was absent, but the specification explicitly says the conventional header bias 100.0 identifies the floating-point format and endianness; nonstandard bias values fall back to IEEE.
- Added fallback detection from the raw 8-byte bias field when subtype 3 is absent: test IEEE 754, IBM HFP, and little-endian VAX D encodings of 100.0. If none match, retain the documented IEEE fallback.
- When VAX is inferred from the VAX bias encoding, the VAX word layout is explicitly recognized as little-endian.
- Added synthetic cases for IBM and VAX files with subtype 3 omitted, while retaining subtype 4 floating sentinel info.
- Updated the SAV specification. No incompatible implementation source was consulted.

### Commits
- `b907f0135ca69d87d9cc889daf9ee55633725cc0` — infer floating representation from header bias when subtype 3 is absent.
- `52977bcd6b15e638e5cb73b16e4dccccc748b43e` — add no-subtype-3 IBM/VAX fixtures and tests.
- Spec update: `192c56870e0299ac7582de37dc1a6578868f1cd4`.
- Clean-room evidence: `169500256773ff8d8fe0ee2894731bf4f584ebf4`.

### Validation and limitations
- Tests are authored but unexecuted. Vitest, typecheck, and build were not run; no local runtime is available.
- No GitHub Actions workflow was manually dispatched.
- No authentic IBM/VAX SAV file or independent licensed-reader comparison is available.
- Detection is intentionally limited to the documented conventional bias value 100.0. Nonstandard bias values use the documented IEEE fallback.

### Exact next action
Review raw subtype-4 sentinel handling for IBM and VAX using the newly added representation-detection path. Verify the current synthetic subtype-4 fixtures encode all three special values correctly, then add explicit IBM/VAX subtype-4 tests and test the IEEE fallback for a nonstandard bias when subtype 3 is absent. After that, review any additional SAV dictionary extension records.

**Latest branch HEAD before this WORKLOG update:** `169500256773ff8d8fe0ee2894731bf4f584ebf4`.

## 2026-12-05 — IBM/VAX subtype-4 and bias fallback coverage

### Review and changes
- Rechecked representation-specific subtype-4 sentinel patterns for IEEE, IBM HFP, and VAX D against the registered public SPSS format documentation and the registered VAX D references.
- Added explicit IBM subtype-4 tests for SYSMIS, HIGHEST, and LOWEST. VAX subtype-4 tests already cover the same special-value classes.
- Added a test confirming that a nonstandard bias with no subtype 3 follows the documented IEEE fallback.
- Confirmed that the duplicate subtype-4 fixture now emits the duplicate record through the test helper's explicit option.
- Ran a separate Python arithmetic sanity check for IBM HFP encodings of 1, 1.5, 2, 99, 100, and -1.5; all decoded to their input values. This was not a TypeScript test or project validation.

### Commits
- `b907f0135ca69d87d9cc889daf9ee55633725cc0` — bias-based format detection.
- `52977bcd6b15e638e5cb73b16e4dccccc748b43e` — no-subtype-3 IBM/VAX tests.
- `91157a4ec44bfea01a888d032d006f1a17fe7ccc` — explicit IBM subtype-4 sentinel and nonstandard-bias tests.
- Spec update: `192c56870e0299ac7582de37dc1a6578868f1cd4`.
- Clean-room evidence: `9241007763da7405ba1c12386f1cc04289645795`.

### Validation and limits
- No local Vitest, TypeScript typecheck, or build was run.
- No GitHub Actions workflow was manually dispatched.
- Python arithmetic sanity check only; it does not validate the TypeScript implementation.
- No authentic IBM/VAX SAV fixture or independent licensed-reader comparison is available.

### Exact next action
Review the final parser/test diff for consistency, then inspect the remaining documented SAV extension records for low-risk, specification-complete additions. Prioritize metadata-only records with clear record layouts; do not add partially specified data semantics. Preserve the explicit real-file validation gap for VAX/IBM.

**Latest branch HEAD before this WORKLOG update:** `9241007763da7405ba1c12386f1cc04289645795`.

## 2026-12-05 — SPSS variable display parameter metadata

### Specification and implementation
- Inspected the public PSPP System File Format documentation for record 7 subtype 11.
- Implemented the two documented tuple layouts: measure/alignment (2 int32 values per primary variable) and measure/width/alignment (3 values per primary variable). Long-string continuation records are already excluded from the primary variable list, matching the documented tuple ordering.
- Added `SpssSavVariableDisplayMetadata` and nullable `metadata.variables[].display` containing descriptive measurement level, optional display width, and alignment.
- Rejects duplicate subtype 11, malformed count/size, unsupported measurement/alignment codes, and negative widths.
- Added synthetic tests for both layouts and malformed count. Adjusted the fixture builder so subtype 11 appears before subtypes 13 and 20, preserving the documented ascending extension-record order.
- Updated SAV specification and roadmap.

### Commits
- `8d6d05abdc2898e28acf6fff081a4c1d9b4863ed` — parse subtype 11 display metadata.
- `3259295a562b1c40b0e70c1cbb8972ded4f108d6` — add display metadata tests.
- `9b835866a00e1222a67c3376c0f7039ac2e40604` — preserve extension record ordering in fixtures.
- Spec update: `a159e301b8d3b19ef2bfbb07b35c8f3e185fc81d`.
- Roadmap update: `bb5286d424175a030c14b39de999016e80769d3a`.
- Clean-room evidence: `b852632896c32a3264c94faeea68ef64bfbe3f99`.

### Validation and limitations
- Vitest, TypeScript typecheck, and build were not run; no local checkout/runtime was available.
- No GitHub Actions workflow was manually dispatched.
- Synthetic tests are authored but unexecuted. No vendor SAV file has been checked for subtype 11 display conventions.

### Exact next action
Perform a static review of the final source/test diff, check the latest branch HEAD and PR #1, and then decide whether the next metadata-only extension should be subtype 10 (extra product/source text) or subtype 5 (variable sets). Prefer subtype 10 if implementing because its documented byte-string layout is simpler and does not require a new relational metadata model.

**Latest branch HEAD before this WORKLOG update:** `b852632896c32a3264c94faeea68ef64bfbe3f99`.

## 2026-12-05 — SPSS dictionary indices across long-string continuations

### Finding and changes
- Static review found that the parser skipped dummy string-continuation variable records without advancing the dictionary index. SPSS value-label associations use 1-based dictionary indices that include those dummy records.
- Added the original dictionary index to each retained raw/parsed variable. Each skipped continuation record now advances the index. Value-label associations resolve by dictionary index and reject references to unknown or continuation entries.
- Expanded the synthetic very-long-string fixture to include 63 dummy continuation records for the 300-byte variable, then a numeric variable at dictionary index 65. Added a value-label set associated with index 65 and asserted that it is applied to the numeric variable.
- Updated the SAV specification.

### Commits
- `70fb1c9a7f13eeaa4ec9ed1844863a9fb11f4f7a` — preserve dictionary indices through continuation records.
- `d611c77d9c380b8cc3c0de9acb3261b17b9999e4` — narrow value-label index mapping after lookup.
- `4dcad9983877450720f98988b49d7ff21d8f154b` — add continuation-index/value-label regression fixture.
- Spec update: `2e2291bdfa266729e7ff3b4c68d586e5e65cc3df`.
- Clean-room evidence: `a85ba2bdcf6c86096c2be40c4b6a55dfa4db77b8`.

### Validation and limitations
- Vitest, TypeScript typecheck, and build were not run; no local runtime was available.
- No GitHub Actions workflow was manually dispatched.
- The new long-string continuation fixture and association test are authored but unexecuted. No vendor-produced long-string SAV fixture is available.

### Exact next action
Perform a static consistency review of the new dictionary-index mapping and subtype 11 display metadata against the test fixture's true dictionary order. Then implement the simpler metadata-only subtype 10 extra product/source text record if the parser's metadata API can expose it without conflating it with the file label.

**Latest branch HEAD before this WORKLOG update:** `a85ba2bdcf6c86096c2be40c4b6a55dfa4db77b8`.

## 2026-12-05 — SPSS extra product/source information

### Specification and implementation
- Implemented record 7 subtype 10, the optional extra product/source information byte string.
- Added nullable `metadata.extraProductInfo`; text is decoded and preserved verbatim, including line endings and trailing characters.
- Rejects duplicate subtype 10 records and element sizes other than 1 byte.
- Added a CRLF-containing synthetic test. Updated fixture ordering so subtype 10 precedes subtype 11, 13, and 20 as specified.
- Updated SAV specification and roadmap.

### Commits
- `e516c1f8e3fd2744031566769de936f7b4c7aaaf` — parse subtype 10 extra product info.
- `bfb37d7b0dd16d9a7c58f5621c204329de3b7cdc` — add subtype 10 test.
- `964abeddb53e6bc1ea255aee202f529d8de03ea1` — correct CRLF fixture literal.
- Spec update: `289c451a97162143f3568f70da7d7f2b9420d1ad`.
- Roadmap update: `db0af3c8ace0ef4bc00d6f15b15bbd462b72e9fd`.
- Clean-room evidence: `c00e35d99801fcd79158999e734301a5bc195a6a`.

### Validation and limitations
- Vitest, typecheck, and build were not run; no local runtime was available.
- No GitHub Actions workflow was manually dispatched.
- No vendor-generated SAV file was used to verify the exact producer text convention.

### Exact next action
Static-review all changes since the last verified branch checkpoint, especially display metadata, subtype 10, dictionary-index preservation, and floating-format detection. Confirm fixture extension-record order, type shapes, and metadata output. Then fetch live branch/PR state and update the final checkpoint. Do not claim runtime validation.

**Latest branch HEAD before this WORKLOG update:** `c00e35d99801fcd79158999e734301a5bc195a6a`.

## 2026-12-05 — SPSS variable sets metadata

### Specification and implementation
- Implemented record 7 subtype 5 from the public PSPP System File Format documentation.
- Added `SpssSavVariableSetMetadata` and `metadata.variableSets` with each set's name and variable names.
- Supports LF and CRLF line endings, multiple sets, and empty sets. Uses the file's declared text encoding.
- Rejects duplicate subtype 5 records, malformed lines, names without the documented `$` prefix, and duplicate set names.
- Added a synthetic test with three sets (including an empty set) and mixed CRLF/LF endings. Test fixture extension records are kept in ascending subtype order.
- Updated SAV specification and roadmap.

### Commits
- `012f55afa1504cc41a9ab52d0e1fe587f29dfea4` — parse variable sets metadata.
- `0bcfb88c77560e7128c7a4c252102311bc7cdd9b` — correct CRLF/LF parsing regex.
- `8e9300ec82e80753bd5826f2826057be5eed7db6` — add variable sets fixture/test.
- `2492b65248d56d5fb9be23e437312a0d4e4c03ad` — correct line-ending fixture literal.
- Spec update: `eb91cdd07995f30455ab016aafd6857af1da414e`.
- Roadmap update: `e24f4e4c29057772b8f51b8cb5e18c86e39d7f20`.
- Clean-room evidence: `73ac05dfedfdb09d3a09f260324579fd7f48708b`.

### Validation and limitations
- Vitest, typecheck, and build were not run; no local checkout/runtime is available.
- No GitHub Actions workflow was manually dispatched.
- Synthetic tests are authored but unexecuted. No vendor-produced SAV file was used to verify variable set edge cases.

### Exact next action
Perform a static review of all recent SAV additions: bias-based floating detection, representation-specific sentinels, dictionary-index mapping, subtype 5 variable sets, subtype 10 extra product info, and subtype 11 display metadata. Check TypeScript shapes, parser ordering, and fixture construction. Then update the worklog with the latest verified branch HEAD and PR #1 status. Do not claim runtime validation.

**Latest branch HEAD before this WORKLOG update:** `73ac05dfedfdb09d3a09f260324579fd7f48708b`.

## 2026-12-05 — Static review and session checkpoint

### Static review performed
- Re-fetched and reviewed the current SAV source, tests, specification, and roadmap on `work/basic-text-io`.
- Confirmed the bias-based representation detector is called only when subtype 3 is absent; subtype 3/4 shape and duplicate checks remain in place.
- Confirmed the test fixture's extension-record order is ascending: 3, 4, 5, 10, 11, 13, 20.
- Confirmed the very-long-string fixture now includes 63 dummy continuation records, the following numeric variable is dictionary index 65, and its value-label association uses index 65.
- Confirmed display metadata aligns to primary variables only, and the subtype 10 product/source string is preserved without trimming.
- Confirmed the variable-set parser and fixture use LF/CRLF line endings and preserve empty sets.
- This was a static repository review only, not a TypeScript compiler or test run.

### Final repository state
- Development branch: `work/basic-text-io`.
- Latest branch HEAD at this checkpoint: `da68c37ae688488f9c28438382a4c59b00d40c35`.
- Branch comparison: diverged from `main`, 659 commits ahead and 4 behind. Do not merge `main` as part of this work.
- PR #1 remains Open / Draft; no merge or PR metadata change.
- No GitHub Actions workflow was manually dispatched.
- No local Vitest, typecheck, or build was run. No vendor-produced VAX/IBM SAV file or independent-reader comparison is available.

### Exact next action
Audit the documented multiple-response-set extension records (subtypes 7 and 19) as the next metadata-only SAV feature. First read their complete public specification, design a typed metadata representation, and create synthetic fixtures that preserve the required extension-record order. Do not implement undocumented MRSETS variants; retain raw text only if a variant cannot be parsed safely.

**Checkpoint commit reconciliation:** the static-review checkpoint above was committed as `713bdb0e0fb55746c43d912db07dd78dadedd906`. The post-commit comparison is therefore 660 commits ahead and 4 behind `main`; the next fetch remains authoritative for the live HEAD.


## 2026-12-05 — SPSS multiple-response set metadata

### Specification and implementation
- Registered and consulted only the public GNU PSPP System File Format documentation for multiple-response set records (SPSS-SYSFILE-MRSETS-001); no PSPP source or test corpus was inspected.
- Implemented record 7 subtype 7 (C multiple-category and D multiple-dichotomy) and subtype 19 (E multiple-dichotomy with CATEGORYLABELS=COUNTEDVALUES).
- Counted-value and label lengths are parsed as byte counts before decoding in the declared file encoding. The metadata preserves set name, kind, category-label mode, label source, counted value, optional label, and stored lowercase member names.
- Added synthetic cases corresponding to the five documented examples, including empty labels and both label-source codes, plus malformed/truncated input tests. Updated the SAV specification and roadmap.
- No member-name resolution or undocumented variant inference is attempted.

### Commits
- Source registration: e20bc65815e246a67bcbd2ef6c57554a9ba4ff00.
- Parser: 45bd86486aaaa41cf5280a71291ac48b2e061e3e; follow-up validation fixes: be3b85e02ae72ce73403df02535aff6d4b81c92c and c0569091badb695f70d5a9bbce1f5a19924eace0.
- Tests: f6db842a222ab2cce92c68e2fca067a873cb5aca and f35a8f54f47a6e66dec17c796b16ed5db5eccf93.
- SAV specification: cfb7670defe03847415bb0208371833c0ccf32d4; roadmap: b746265c0e0edf9529d97ccaede1ba0dc68ce581.
- Clean-room evidence: Step 056.

### Validation and limitations
- No local Vitest, typecheck, or build was run. No GitHub Actions workflow was manually dispatched. Tests are authored but unexecuted until an automatic run or local validation is observed.
- No vendor-produced SAV file or independent-reader comparison is available. Stored member names are not resolved to long names/output names; undocumented variants remain unsupported.

### Exact next action
Review the new byte-counted parser against the full public specification and static source/test flow, especially the E label-source field, zero-length labels, multiple LF padding, and subtype order. Then check automatic CI results for the code commits; fix any failures without manually dispatching Actions. Keep PR #1 Open/Draft and do not write to main.


## 2026-12-05 — Automatic build diagnosis and strict TypeScript fixes

- Automatic push workflow run [47529106302](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47529106302) failed at `npm run build`. The log identified an uninitialized `highestBits` local in SAV floating-point sentinel parsing and possibly-undefined moved-row pointer dereferences in SAS7BDAT.
- Fixed the SAV sentinel initialization using the existing IEEE default constant and added a defensive guard for missing SAS moved-row pointers. These are strict TypeScript correctness fixes; no external implementation source was consulted.
- Commits: `d056619d1e3cb4b3a964cd0e7eabb1e2ca361976` and `2f6cfed1b6da40fc1de4bcc297e94083b036c04a`.
- Automatic push workflow run [47529193972](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47529193972) was still in progress at the time of this entry. Do not claim the build or tests pass until its conclusion is checked.
- No GitHub Actions workflow was manually dispatched.

### Exact next action
Check run 47529193972 and its build/test results. If compilation passes, run or inspect the SAV test suite through the automatic validation workflow; fix only evidenced failures. Recheck PR #1 and the exact branch HEAD, keeping the PR Open/Draft and never writing to main.


## 2026-12-05 — Reconcile automatic build result and final checkpoint

- Automatic run [47529193972](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47529193972) completed with build failure. It checked out commit `d056619d1e3cb4b3a964cd0e7eabb1e2ca361976`, before the later SAS pointer guard `2f6cfed1b6da40fc1de4bcc297e94083b036c04a` was pushed. Its log showed only the `rp` possibly-undefined diagnostics; it no longer reported the SAV `highestBits` errors. Thus the SAV initialization correction addressed its reported compiler issue, but the run does not validate the later SAS fix or current HEAD.
- No workflow run was returned for the SAS pointer-guard commit at this checkpoint. No local typecheck, build, or Vitest run was performed; no manual Actions workflow was dispatched.
- Latest observed branch checkpoint before this log update: `38c2a7a2bcd29966d97d49b710e87339d8b1adce`.
- PR #1 remains Open / Draft, base `main`, not merged. No `main` write or merge was performed.
- Step 058 was added to `CLEAN_ROOM_EVIDENCE.md`.

### Exact next action
Obtain a real typecheck/build/test result for the current branch HEAD through an automatically triggered or local run. Then inspect and repair only evidenced failures, especially the SAV MRSETS tests. Do not manually dispatch Actions; keep PR #1 Open/Draft and do not write to `main`.

## 2026-12-05 — VAX D canonical word-order regression coverage

### Review and change
- Re-read the mandatory main handoff files, then fetched the live development branch and PR state before editing.
- The live branch at session start was fe6ee00d53a8f1caebc528b88562b8eeae8bfb4d; PR #1 was Open/Draft and not merged.
- Reviewed the current SAV VAX decoder, machine floating-point metadata parsing, header-bias decoding, special-value matching, VAX tests, SAV specification, source register, and clean-room evidence.
- Confirmed the decoder reconstructs the D-floating 55 stored fraction bits in VAX word order, adds the implicit leading bit, applies the excess-128 exponent, and rejects reserved operands. The supported path remains restricted to uncompressed SAV with the VAX little-endian word layout.
- Added an integration test with fixed canonical byte sequences for +1.0, -1.0, +1.5, and +0.5. Unlike the existing round-trip fixtures, these vectors do not call the test encoder and independently exercise word ordering, sign, exponent, and fraction placement.
- Added Step 059 to CLEAN_ROOM_EVIDENCE.md, documenting the public-format basis, independent fixture construction, and validation boundary. No implementation source or conversion library was consulted; no ReadStat-derived source was changed.

### Commits
- 5032ef1926ae28284cb2a32db456ae5aa5bffdcb — canonical VAX D integration vectors.
- fa13a55944d174e39e819a4af42f48154f69084b — clean-room evidence for the vectors.

### Validation and limitations
- The new and existing tests remain authored but unexecuted in this session.
- No Vitest, TypeScript typecheck, or npm build was run. No manual GitHub Actions workflow was dispatched.
- No vendor-produced VAX SAV file or independent-reader oracle was available. Real-world VAX validation remains pending.
- No main commit/push, PR merge, or PR metadata change was performed.

### Exact next action
Continue the SAV VAX review by validating the default SYSMIS/HIGHEST/LOWEST byte patterns and the machine-info subtype-4 raw sentinel handling against the registered public SPSS format documentation. Keep special values matched before numeric conversion. Add only independently derived fixtures where the documentation establishes the exact pattern; otherwise retain the explicit limitation rather than guessing. Then recheck automatic validation status without manually dispatching Actions and record the precise result.

## 2026-12-05 — SPSS shared SYSMIS/LOWEST sentinel semantics

### Finding
- The registered public GNU PSPP System File Format documentation states that SYSMIS is the largest negative value and HIGHEST the largest positive value. LOWEST historically used the second-largest negative value; SPSS 21 and later may use the same raw encoding for LOWEST and SYSMIS.
- The same documentation explains the contextual distinction: LOWEST is used only as the first endpoint of a numeric missing-value range, while case-data SYSMIS remains system-missing. It also cautions that only IEEE 754 files have actually been observed; VAX remains unverified with real files.

### Changes
- Updated SAV numeric missing-value decoding so the first endpoint of a negative-count missing-range record can prefer the LOWEST sentinel when its raw bits coincide with SYSMIS.
- The preference is limited to that first range endpoint. Case data, value-label keys, other missing endpoints, and discrete missing values retain normal SYSMIS precedence.
- Added a synthetic VAX D regression fixture where subtype-4 LOWEST and SYSMIS share the same raw byte pattern. It asserts the range minimum becomes negative infinity and the same pattern in case data remains null.
- Updated specs/spss-sav.md and added Step 060 to CLEAN_ROOM_EVIDENCE.md.

### Commits
- 555f5ed23f6e9b66f9d9bf433dc8efc10847b09d — contextual LOWEST decoding.
- 0c1214be0a823b707aea9a26f3d1060fb13ad4df — shared-sentinel regression fixture.
- 5bba47131a8dd6737a44d21c0b25e683562b0abe — SAV specification update.
- 46af8f711585e44482c5283758f8795e179817cc — clean-room evidence.

### Validation and limitations
- Tests are authored but unexecuted. No local Vitest, TypeScript typecheck, or build was run; no GitHub Actions workflow was manually dispatched.
- No vendor-produced VAX SAV file or independent-reader oracle was available. VAX behavior remains synthetic-only.
- No main write, PR merge, or PR metadata change was performed.

### Exact next action
Perform a static review of the shared-sentinel branch and the three call sites of decodeSpecialNumber, ensuring only the first endpoint of a numeric range receives LOWEST precedence. Then re-fetch the live branch HEAD, PR #1 state, and automatic validation status. Do not manually dispatch Actions; update this log with exact evidence and preserve the PR as Open/Draft.

## 2026-12-05 — Session closeout: VAX D and shared sentinel review

- Final live development branch HEAD: 8eaf981b08821d290d04e4a163c342855eabfeb0.
- Branch remains diverged from main; the live comparison showed commits on both sides. Re-fetch exact ahead/behind counts at next startup. Do not merge or rebase main as part of this task.
- PR #1 remains Open / Draft, base main, not merged. No PR metadata was changed.
- Re-fetched the source and confirmed the three decodeSpecialNumber call sites: only the first endpoint of a numeric missing-range record passes preferLowest=true; value-label keys and case data use the default false.
- Re-fetched the test and confirmed the canonical fixed-byte VAX D test and shared SYSMIS/LOWEST test are present.
- Automatic workflow lookup for the final HEAD returned no push or pull_request runs. Combined commit status returned no status entries. Therefore there is no CI result to report.
- No local Vitest, TypeScript typecheck, or build was run. No vendor-produced VAX SAV file was available. No manual Actions dispatch, main write, PR merge, or rebase was performed.

### Exact next action
The VAX D implementation now has independent canonical word-pattern coverage and contextual shared-sentinel handling, but remains synthetic-only. Next, obtain a vendor-produced VAX SAV/ZSAV sample or an independent licensed-reader oracle before expanding VAX compatibility claims. If no such fixture is available, proceed to the next documented SAV/ZSAV dictionary feature while retaining the explicit VAX real-file validation limitation.


## 2026-12-05 — SPSS data-file and variable attributes preservation

- Rechecked the live branch and PR before continuing. VAX D has canonical synthetic byte-pattern coverage and contextual sentinel handling, but no vendor-produced VAX file or independent licensed-reader oracle was located. Public PSPP format documentation explicitly says only IEEE floating-point system files have actually been encountered; VAX remains a theoretical/legacy format. Accordingly, no broader VAX compatibility claim was added.
- Followed the documented fallback in the prior exact-next-action: implemented the next documented SAV dictionary feature, record 7 subtypes 17 and 18 (data-file and variable attributes).
- Added `metadata.dataFileAttributes` and `metadata.variableAttributes`. Payloads are decoded with the file's existing text decoder and preserved without trimming or reserialization. Subtype 17 duplicates are rejected; repeated subtype 18 records are retained in order to support documented Stata writers.
- Added a synthetic test with multiline attribute values, multiple subtype-18 records, and the documented `$@Role` attribute.
- Updated `specs/spss-sav.md`, `ROADMAP.md`, and `CLEAN_ROOM_EVIDENCE.md`. Only public GNU PSPP Developers Guide format documentation was used for this feature; no implementation source was consulted or copied.

### Validation and limitations
- The synthetic test is authored but not executed. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched.
- No vendor-generated SAV file containing attributes was available. The implementation intentionally preserves opaque decoded text and does not parse attribute grammar or resolve variable names.
- No main write, PR merge, or PR metadata change was performed.

### Exact next action
Check the automatically triggered CI run for the attribute-record commit. If successful, continue with the documented SPSS extended number-of-cases record (subtype 16), first verifying its interaction with the header's 32-bit case count, data bounds, and row limits. Keep PR #1 Open/Draft and do not write to main.


- Test-fixture review after commit `1fd67bd19561c6c459d98776edf549520a24e0fd` found that the new attribute test used literal backslash-n sequences. Corrected the fixture source to use actual LF characters at runtime; the format payload is now genuinely multiline as documented. The initial attribute commit's automatic CI runs are queued; this correction has its own push-triggered validation run.


## 2026-12-05 — Attribute preservation checkpoint

- Latest branch HEAD at this checkpoint: `0c18557ec27f9538d5023368e223d5754b81431e`.
- Attribute feature commit: `1fd67bd19561c6c459d98776edf549520a24e0fd`; test fixture LF correction: `996586abf449c7306b00c7b5fe8e1b3c81fd375e`; source-register table formatting: `0c18557ec27f9538d5023368e223d5754b81431e`.
- The R black-box compatibility workflow for the feature commit completed successfully (run 47530125237). This is not evidence that Vitest, typecheck, or build passed.
- The format-oracle workflow for the feature commit (run 47530125164) was still in progress at the last check. The current HEAD had no completed status entries; a new R black-box run was queued for the latest commit (run 47530204377).
- No unit tests, TypeScript typecheck, or npm build were run locally. No GitHub Actions workflow was manually dispatched.
- PR #1 remains Open/Draft against main and is not merged. The branch comparison is diverged: 690 commits ahead and 4 behind main. Do not merge, rebase, or write to main without a separate explicit task.

### Exact next action
Recheck runs 47530125164 and 47530204377 plus the CI workflow status for HEAD `0c18557ec27f9538d5023368e223d5754b81431e`. Diagnose any evidenced failure. If typecheck, tests, and build pass, continue with SPSS extension record subtype 16 (64-bit case count), validating its interaction with the 32-bit header count, data bounds, and row limits before implementing. Keep PR #1 Open/Draft.


## 2026-12-05 — Final CI reconciliation

- The format-oracle workflow for attribute implementation commit `1fd67bd19561c6c459d98776edf549520a24e0fd` completed successfully (run 47530125164). Its workflow includes dependency installation and the browser-library build, followed by XPORT, SPSS SAV/ZSAV, and XLSX oracle comparisons. This validates that commit's build and oracle job, but does not run the Vitest suite.
- The R black-box compatibility workflow for the same implementation commit also completed successfully (run 47530125237).
- The follow-up LF fixture correction is commit `996586abf449c7306b00c7b5fe8e1b3c81fd375e`; the source-register formatting and worklog checkpoint commits followed. The R black-box workflow for commit `0c18557ec27f9538d5023368e223d5754b81431e` was still in progress at the last check (run 47530204377). No completed run was observed for the final worklog-only HEAD.
- Therefore the attribute feature's implementation commit has a successful build/oracle run, but the corrected multiline test itself remains unexecuted. Vitest/typecheck status for the final HEAD is unknown; no local test/typecheck was run and no workflow was manually dispatched.
- Ending branch HEAD before this final log update: `ffeed7a8207169164ab3b27f876e1adcba59b060`. PR #1 remains Open/Draft, base `main`, not merged. The branch remains diverged (692 ahead, 4 behind); do not rebase or merge.

### Exact next action
Check the result of run 47530204377 and determine why the normal CI workflow has no visible run for the current head. Once Vitest/typecheck/build are validated on the corrected test fixture, continue with extension record subtype 16 (64-bit case count). Preserve the explicit synthetic-only limitation for VAX D. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-05 — SPSS subtype 16: extended 64-bit case count

- Rechecked the main handoff and main worklog at session start, then re-fetched the development branch and PR #1. Branch HEAD at edit start: `c8903ad45b71813151b9383181852f4606fab6c1`; PR #1 remained Open/Draft against main.
- Rechecked automatic validation: Format Oracle run 47530125164 completed successfully, including dependency installation, browser build, XPORT oracle, SPSS SAV/ZSAV vs haven, and XLSX vs readxl. R black-box run 47530204377 also completed successfully. These runs validate their respective historical SHAs, not the corrected test suite on the final branch HEAD; the repository's normal CI workflow still has no observed run for the latest branch commits.
- Consulted the public GNU PSPP Developers Guide subtype-16 description. It defines size=8, count=2, marker int64=1, and signed int64 case count. The guide says -1 is a plausible unknown value, but not observed in the wild.
- Implemented subtype-16 parsing with duplicate/dimension/marker/negative-value validation. Known extended counts override an unknown header count; if both are known they must agree. Unknown extended counts fall back to the header, and both unknown retain existing stream inference. Counts are checked against maxRows before Number conversion and row processing.
- Added synthetic tests for 64-bit count override, unknown fallback, count conflict, over-limit count above 2^31, malformed dimensions, duplicate records, and invalid marker. Updated SAV specification, source register, clean-room evidence, and roadmap.
- Clean-room boundary: only public GNU PSPP format documentation was consulted; no implementation source was read or copied.

### Validation and limitations
- Tests are authored but not executed. No local Vitest, TypeScript typecheck, or npm build was run. No GitHub Actions workflow was manually dispatched.
- No real vendor-produced file with an extended count or >2^31 cases was available.
- No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Review the newly authored subtype-16 tests and parser changes for fixture correctness and edge cases. Then run the repository's normal CI only through the existing automatic push trigger (never manual dispatch); if no CI run appears, diagnose the repository workflow state without manually dispatching. Keep PR #1 Open/Draft and do not write to main.


- Follow-up static review added a big-endian subtype-16 fixture and an invalid negative count (-2) fixture. The subtype-16 payload uses the file's integer byte order; the unknown sentinel is accepted only as -1.
- Investigated the missing standard CI run: the repository reports the CI workflow state as disabled_manually. It was not re-enabled and no workflow was manually dispatched, consistent with the handoff rule. The active Format Oracle and R black-box workflows were automatically triggered by the implementation push and subsequently completed successfully for implementation commit `162ffe2df1df03c53a6a3859bcdae8ea8b1b77c0`.


- Static fixture review caught that subtype-16 case counts are signed int64 values; the first test helper draft encoded them with an unsigned DataView method, which cannot encode the documented -1 unknown sentinel. Replaced it with a signed-int64 fixture writer before relying on these tests. This correction is included in the next push.


## 2026-12-05 — Subtype 16 implementation review and validation checkpoint

- Final implementation commit: `162ffe2df1df03c53a6a3859bcdae8ea8b1b77c0`; subsequent test-coverage commit: `bff826e6b0dc13ecaad821c1d5190b7500f80e05`; signed-int64 fixture correction: `ceb29cde893b04c75742f2ff75d98b64b204cd7c`.
- Static review verified the parser validates subtype 16 dimensions, marker, duplicate records, and signed count; applies file integer byte order; handles unknown `-1`; reconciles a known 32-bit header count; checks maxRows before Number conversion; and uses the existing data bounds, row-width, and cell-count checks.
- Synthetic test coverage includes three-row count override, big-endian encoding, unknown-count fallback, header conflict, >32-bit count limit, malformed element size, duplicate records, invalid marker, and invalid negative count.
- The Format Oracle run for implementation commit `162ffe2df1df03c53a6a3859bcdae8ea8b1b77c0` (run 47530710336) completed successfully. Its steps include npm dependency installation and `npm run build`, then XPORT, SPSS SAV/ZSAV, and XLSX black-box comparisons. It does not execute Vitest or the standalone typecheck script.
- The R black-box workflow for the same implementation commit (run 47530710704) completed successfully. It is unrelated to subtype-16 parser unit tests.
- The later test-only commits `bff826e6b0dc13ecaad821c1d5190b7500f80e05` and `ceb29cde893b04c75742f2ff75d98b64b204cd7c` did not trigger Format Oracle because the workflow's path filter excludes test-only and worklog-only changes. No completed check runs exist for final HEAD.
- The repository's normal `CI` workflow is `disabled_manually`. It was not re-enabled and no workflow was manually dispatched. Therefore Vitest/typecheck remain unverified; the test fixture correction is only statically reviewed.
- No vendor-generated SAV file with subtype 16 or more than 2^31 cases was available. No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Continue by reviewing the public SAV/ZSAV specification for another extension record with sufficiently complete semantics. Do not implement subtypes whose structure or meaning is undocumented (for example, date-info or display-XML records) by guessing. If no suitable subtype exists, move to the next well-specified pending format item in ROADMAP.md. Preserve the VAX real-file validation limitation, keep PR #1 Open/Draft, and do not write to `main`.


## 2026-12-05 — XLSX bounded ZIP64 support

- Started from subtype-16 completion checkpoint `1ee884729bc42bdb0433b03a590de06e8227e6e6`; PR #1 remained Open/Draft and the branch was not rebased or merged.
- Reviewed the next SAV extension-record options. Public documentation did not provide enough semantics for date-info or display-XML records, so those were not implemented by guesswork.
- Moved to the next fully specified pending format item: ZIP64 support for XLSX. Consulted PKWARE APPNOTE 6.3.10, sections 4.3.14–4.3.16 and 4.5.3 only. Implemented single-disk ZIP64 EOCD/locator parsing and central-directory 64-bit sizes/offsets from conditional 0x0001 extra-field values.
- Added synthetic ZIP64 workbook fixture coverage, plus rejection tests for missing required ZIP64 extra data, entry sizes beyond maxEntrySize, and multi-disk locators. Updated XLSX specification, source register, clean-room evidence, and roadmap.
- Existing entry and total uncompressed size limits are enforced before inflation; 64-bit values outside JavaScript's safe integer range are rejected. ZIP64 version-2/encrypted metadata remains unsupported.

### Validation and limitations
- Tests are authored but unexecuted. The repository's normal CI workflow remains `disabled_manually`; no local Vitest/typecheck/build was run and no Actions workflow was manually dispatched.
- The earlier Format Oracle run validated the preceding source snapshot, not this ZIP64 change. No vendor-produced ZIP64 XLSX workbook was available.
- No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Perform a static review of ZIP64 EOCD bounds, central extra-field ordering, and the synthetic archive builder. If sound, continue with additional ZIP64 edge cases or XLSX date/locale compatibility using official OOXML documentation and independent fixtures. Keep PR #1 Open/Draft and do not write to `main`.


- Implementation follow-up: the preceding documentation/test commit had omitted the parser source file from its change list. Added the actual ZIP64 reader implementation now; the current source validates ZIP64 EOCD/locator, 64-bit directory metadata, conditional per-entry extra fields, safe bounds, and configured limits.


- Added the final ZIP64 edge-case fixtures for a mismatched ZIP64 EOCD record size, missing locator, and configured entry-count limit. These remain synthetic tests pending an available test runner.


- ZIP64 fixture review corrected the local/central header version-needed fields to 4.5 for ZIP64 entries. Hardened EOCD discovery to validate that the comment length reaches the actual end of the byte stream, avoiding a false signature inside a ZIP comment.


- Added a bound that every local-header offset must precede the central directory, including offsets decoded from ZIP64 extra fields, plus a synthetic regression test for an offset redirected into the central directory.


## 2026-12-05 — ZIP64 static review and automatic build checkpoint

- Static review confirmed the ZIP64 EOCD locator is required when classic fields are saturated, the EOCD record size spans exactly to the locator, the ZIP64 and classic fields are reconciled when both are populated, and 64-bit counts/sizes/offsets are checked before conversion or use.
- Central-directory ZIP64 extra fields are decoded in the documented conditional order (uncompressed size, compressed size, local-header offset, disk start). Local-header offsets must precede the central directory. EOCD discovery now verifies the declared comment reaches the end of the archive.
- Added tests for ZIP64 archive reading, missing extra fields, expanded-size limits, multi-disk locator rejection, malformed EOCD size, missing locator, entry-count limit, and local-header offset overlap. The fixture sets ZIP64 version-needed to 4.5.
- Format Oracle run 47531234582 for commit `48bd8db6bcad3778ce72efe1972f6eabfd2bed0e` completed successfully, including dependency installation, browser build, and the XPORT/SAV/ZSAV/XLSX readxl black-box comparisons.
- Format Oracle run 47531278010 for latest source commit `181cf624fc800a361bb0eb8adf52b2870fa0abcd` was queued/in progress at the last check. It was triggered automatically by the source change; no workflow was manually dispatched.
- The final test-only changes have not been run. The normal CI workflow remains `disabled_manually`; no Vitest or standalone typecheck result is available. No vendor-produced ZIP64 XLSX file was available.

### Exact next action
Recheck automatic Format Oracle run 47531278010. If it succeeds, keep the current bounded ZIP64 implementation and move to the next well-specified pending roadmap item, prioritizing CSV/TSV compatibility or XLSX date/locale behavior. Do not implement the Stata DTA reader until the full official Stata programmer specification is obtained. Keep PR #1 Open/Draft; never write to `main`.


## 2026-12-05 — CSV compatibility: quoted empty single-field records

- Rechecked the ZIP64 Format Oracle run 47531278010: completed successfully for source commit `181cf624fc800a361bb0eb8adf52b2870fa0abcd`, including `npm run build` and the external XPORT/SAV/ZSAV/XLSX comparisons.
- Reviewed the archived R 4.3.3 compatibility results and the registered public read.table/read.csv documentation. Found a concrete mismatch: with default blank-line skipping, R drops a one-field quoted empty record (`""`) in a character column; when blank-line skipping is disabled, it retains the empty string.
- Updated CSV record blank classification to match this behavior without dropping delimiter-only records. Added regression tests for both default skip and explicit retention. Updated the text-input specification and clean-room evidence.
- No R or parser source was consulted; the evidence is the archived black-box output from R's public API.

### Validation and limitations
- Tests are authored but unexecuted. No local Vitest or standalone typecheck was run. The normal CI workflow remains `disabled_manually`; the Format Oracle workflow is push-triggered and was not manually dispatched.
- No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Check the automatically triggered Format Oracle run for the CSV change. If the build passes, continue auditing the remaining documented CSV/TSV compatibility gaps against archived R 4.3.3 observations, keeping any intentional differences explicit in `specs/r-compat-decisions.md`. Keep PR #1 Open/Draft and do not write to `main`.


- Follow-up test-source inspection corrected an over-escaped newline in the two new CSV fixtures so they pass actual LF-delimited text to readCsv rather than literal backslash-n characters.


- Corrected the Step 064 validation record after inspecting the active workflow path filters: the Format Oracle does not include `src/delimited.ts`, so no automatic run was triggered. No Actions workflow was manually dispatched. Added the quoted-empty-row observation to the compatibility decision table.


## 2026-12-05 — Streaming delimited-record iterator

- Completed the archived R 4.3.3 oracle/test coverage audit for the supported CSV/TSV subset. The only newly identified mismatch was the one-field quoted empty record under default blank-line skipping; this was corrected and recorded in the decision table.
- Began the next roadmap item: streaming delimited input. Added `readDelimitedRecordsStream`, an async generator over already-decoded string chunks that yields raw field arrays. It handles chunk-split CRLF, escaped quotes split across chunks, quoted delimiters/newlines, comments, blank rows, and trailing empty fields.
- Kept the API explicitly low-level: it does not infer column classes or construct DataFrames, since that requires column-wide information and would defeat bounded-memory streaming. Updated exports, option types, documentation, roadmap, and clean-room evidence.
- No third-party source was consulted; implementation follows the project's written grammar and test behavior.

### Validation and limitations
- Tests are authored but unexecuted. No local Vitest/typecheck/build was run. The Format Oracle excludes text-reader paths; the normal CI workflow remains `disabled_manually`. No workflow was manually dispatched.
- This is a raw record stream, not yet a streaming DataFrame/typed CSV API. Encoding/byte-stream decoding is the caller's responsibility.
- No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Static-review the async iterator state machine for quote lookahead, CRLF handling, comment termination, blank-record handling, and EOF behavior. Then add any missing edge-case tests. Keep PR #1 Open/Draft and do not write to `main`.


## 2026-12-05 — Streaming delimited-record state-machine review

- Reviewed the streaming parser's one-character quote lookahead across arbitrary chunk boundaries, CR/LF/CRLF handling, comment state, quoted newlines, trailing empty fields, blank-record policy, and end-of-input behavior.
- Added leading UTF-8 BOM handling and an async-iterator `finally` that closes the upstream chunk source when the consumer exits early.
- Added tests for quote escaping across chunks, embedded newlines, split CRLF, comments, trimFields, quote disabling, BOM, early cancellation, malformed quotes, and validation before source consumption. Corrected the test fixture newline escapes during source review.
- Exported the raw record iterator and its option type. The API intentionally yields raw string arrays; it does not claim typed DataFrame inference or whole-file R parity.
- No test workflow ran: the Format Oracle path filter excludes `src/delimited.ts` and `test/text-input.test.ts`; normal CI remains `disabled_manually`. No workflow was manually dispatched.

### Validation and limitations
- State-machine review is static only; Vitest, typecheck, and build have not been executed for these text-reader changes.
- Input must already be decoded into string chunks. The stream API does not currently construct DataFrames or infer column classes.
- No main write, PR merge, rebase, or PR metadata change was performed.

### Exact next action
Define and document the contract for a typed streaming CSV/DataFrame API before implementing it. In particular, decide whether type inference requires an explicit `colClasses` declaration, a bounded sampling phase, or a two-pass source; do not silently infer per chunk because that can change a column's type mid-stream. Keep the raw record iterator as the stable low-level primitive. Keep PR #1 Open/Draft and do not write to `main`.


## 2026-12-05 — Session closeout checkpoint

- Development branch HEAD immediately before this checkpoint: `9b2c5e3bbaf79419be45a15a88cf2051eb32e74f`.
- Current work includes SPSS attribute records (subtypes 17/18), SPSS extended 64-bit case counts (subtype 16), bounded single-disk ZIP64 support in XLSX, the R-observed quoted-empty CSV record fix, and a raw decoded-chunk delimited-record async iterator.
- The XLSX ZIP64 source build and external format-oracle comparisons passed in run 47531278010 for source commit `181cf624fc800a361bb0eb8adf52b2870fa0abcd`. The subtype-16 implementation's build/format-oracle run passed in run 47530710336. The R black-box workflow passed in run 47530710704 for the subtype-16 source snapshot.
- The CSV and streaming text changes did not trigger those workflows because their path filters exclude `src/delimited.ts` and text-input tests. Normal CI remains `disabled_manually`; Vitest and standalone typecheck have not been run. Do not claim the new text tests passed.
- The current raw stream API is `readDelimitedRecordsStream(chunks, options)`, exported from `src/index.ts`. It yields raw string-field arrays, supports BOM, quotes, escaped quotes, comments, CR/LF/CRLF, trimFields, blank-record policy, and upstream cancellation. It deliberately does not infer classes or construct DataFrames.
- Latest branch state verified: PR #1 Open/Draft, base `main`, not merged. Branch comparison at this checkpoint: 716 commits ahead and 4 behind main; do not rebase or merge. No writes to main were made.
- Clean-room evidence updated for each feature. Consulted public format specifications/API documentation and archived R 4.3.3 black-box results only; no incompatible implementation source was consulted or copied.

### Exact next action
Design the streaming DataFrame contract before implementing it. Decide whether typed streaming requires explicit `colClasses`, bounded sampling, or a replayable/two-pass input; never infer a column independently per chunk. Preserve the raw-record iterator as the low-level API. Keep PR #1 Open/Draft, do not manually dispatch Actions, and never write to `main`.


### Post-closeout Git state refresh

- Branch HEAD before this note: `71b403f260a82942c5114d26c8073a692c56f483`.
- PR #1 remains Open/Draft against `main`, not merged.
- Branch comparison at this refresh: 718 commits ahead and 4 behind main. This is a diverged branch; do not rebase or merge.
- No additional tests were run after the previous checkpoint.


## 2026-12-05 — typed streaming DataFrame contract

- Re-read the mandatory main handoff and main work log, then refreshed the development branch, PR, and branch-specific work log before continuing. The main handoff's VAX task is already implemented on the development branch (Steps 059–060); the branch-specific latest next action is the streaming DataFrame contract. VAX support remains limited to uncompressed little-endian SAV and synthetic fixtures; no vendor-produced VAX file is available.
- Confirmed PR #1 remains Open/Draft. The branch comparison remains diverged from main (719 ahead, 4 behind); do not rebase or merge and do not write to main.
- Defined the initial typed-stream contract in `specs/text-input.md`: `readDelimitedDataFrameStream` will resolve one complete DataFrame, require an exact positional `colClasses` array, disallow `auto` inference/recycling/named maps/row names initially, convert incrementally, and retain typed output rather than a second raw-record matrix. The final DataFrame still occupies memory; this is not out-of-core storage.
- Updated ROADMAP and CLEAN_ROOM_EVIDENCE Step 066. This is documentation/design only; no runtime code changed.
- Clean-room boundary: derived solely from project-owned API behavior and memory constraints; no R/GPL/third-party implementation source was consulted.
- Validation: no tests, typecheck, build, real-file validation, or GitHub Actions workflow was run. No workflow was manually dispatched.

### Exact next action
Implement `readDelimitedDataFrameStream` according to the contract in `specs/text-input.md`. Reuse `readDelimitedRecordsStream` for grammar handling; convert each row using explicit classes and enforce header width, missing-token semantics, row/cell limits, and no-partial-result error behavior. Add focused synthetic tests for chunk boundaries, explicit conversions, skipped columns, malformed rows, and limit enforcement. Keep PR #1 Open/Draft and never write to main.


## 2026-12-05 — typed streaming DataFrame reader implementation

- Implemented `readDelimitedDataFrameStream(chunks, options)` on `work/basic-text-io`, reusing the raw decoded-chunk record iterator. Added the public options type and export.
- The initial implementation requires one explicit positional class per column (`character`, `numeric`, `integer`, `logical`, or `skip`); it does not infer types, recycle classes, accept named maps, or extract row names. It supports header/generated names, name repair, missing tokens, decimal marks, short-row padding or rejection, extra-field rejection, and incremental row/cell limits.
- Added synthetic tests for chunk-split CRLF and quoted delimiters, typed conversion, missing values, skipped columns, generated names, ragged rows, invalid classes/values, limits, and header-only input. A test-source review corrected over-escaped line-ending literals.
- Updated the text-input specification, README, roadmap, and clean-room evidence Step 067.
- Clean-room boundary: project-owned streaming grammar/conversion helpers only; no R/GPL/third-party implementation source consulted or copied.
- Validation: tests are authored but unexecuted. No local Vitest, typecheck, build, real-file validation, or GitHub Actions run was performed. The normal CI workflow remains manually disabled; no workflow was manually dispatched.

### Exact next action
Perform a static review of the new reader for option validation, missing-value parity, chunk/EOF behavior, empty/header-only input, and resource-limit arithmetic. Then run Vitest, typecheck, and build locally if a suitable runtime is available; otherwise record the limitation and continue with focused static checks. Keep PR #1 Open/Draft, do not manually dispatch Actions, and never write to main.


## 2026-12-05 — typed streaming reader static review and closeout

- Static-reviewed the implementation, types, exports, tests, and specification. Fixed class-vector validation to use the defensive copy, added empty-input/class-vector validation, checked maxCells arithmetic for safe-integer overflow, and corrected the empty-input test to inspect the null-prototype columns record safely.
- Clarified header semantics: the first record yielded by the raw iterator is the header. Leading blank physical lines are omitted by default; if `skipEmptyLines: false`, a retained empty record may become the header.
- Final code/test commit observed: `a2e35982b3e98c8f6c31588c51764b5538cc0891`. No local repository checkout/runtime was available. Vitest, typecheck, and build were not run. GitHub returned no push or PR workflow runs for this commit; no workflow was manually dispatched.
- Pre-closeout branch HEAD: `244499edf7c56134ee0209559af7c71a36995465` (documentation closeout commit). The current branch comparison is 740 commits ahead and 4 behind `main`, status diverged. Do not rebase or merge. PR #1 remains Open/Draft; no main-branch write or PR metadata change was made.

### Exact next action
When a local repository/runtime is available, run the complete Vitest suite, `npm run typecheck`, and `npm run build` on `work/basic-text-io`; fix any failures without manually dispatching Actions. Then add tests for comment handling and custom decimal marks in the typed stream API. Keep PR #1 Open/Draft and never write to main.


## 2026-12-05 — typed streaming comments and decimal marks

- Continued from the branch-specific closeout pointer after re-reading the mandatory main handoff and work log. The branch's latest state already contains VAX D support (Steps 044–046) and the typed streaming DataFrame reader (Steps 066–068); the main work log's VAX pointer was therefore already completed on this branch.
- Added a focused regression test for the typed streaming reader covering leading/intervening comment lines, inline trailing comments, preservation of a # inside a quoted field, semicolon delimiters, trimFields, and comma decimal conversion. The test deliberately splits line endings and comment text across decoded chunks.
- Updated CLEAN_ROOM_EVIDENCE.md with Step 069. Only project-owned implementation, tests, and specifications were consulted; no external implementation source was used.
- Validation remains incomplete: the new test is authored but unexecuted. No local checkout/runtime is available through this session, so Vitest, typecheck, and build were not run. No GitHub Actions workflow was manually dispatched. No real-file validation applies.
- No write to main, rebase, merge, or PR metadata change was performed. PR #1 remains Open/Draft.

### Exact next action
When a local checkout/runtime is available, run the focused test/text-input.test.ts suite first, then the complete Vitest suite, npm run typecheck, and npm run build. Fix any failures without manually dispatching Actions. Keep PR #1 Open/Draft and never write to main.


## 2026-12-06 — typed-stream comment fixture correction

- Re-read main DEVELOPMENT_HANDOFF.md and main WORKLOG.md first. The main work log's VAX pointer is stale relative to the development branch: the branch-specific log records VAX D-floating implementation in Steps 044–046. The active branch's latest task was Step 069, typed-stream comment/decimal regression coverage.
- Rechecked the current branch source and Step 069 test. Found that the new test's \\r / \\n sequences were double-escaped in TypeScript source and therefore represented literal backslash text rather than line endings. Corrected the fixture so CR, LF, CRLF, and quoted-field delimiters are delivered as intended across chunks.
- Added CLEAN_ROOM_EVIDENCE Step 070. Only project-owned source, tests, and specifications were inspected; no incompatible implementation source was consulted or copied.
- Test correction commit: 31a4d4b675ce3499d160fcc8e7f7e7ca43d6182c.
- Validation: not run. This connected session has no local checkout/runtime. Vitest, typecheck, build, and real-file validation remain outstanding. No GitHub Actions workflow was manually dispatched.
- PR #1 remains Open/Draft, base main, not merged. Branch remains intentionally diverged from main; do not rebase or merge. No write to main was made in this session.

### Exact next action
Run test/text-input.test.ts, then the complete Vitest suite, npm run typecheck, and npm run build from a local checkout of work/basic-text-io. Fix any failures without manually dispatching Actions. Keep PR #1 Open/Draft and never write to main.


## 2026-12-06 — typed-stream static review and custom missing-value coverage

- Re-read the mandatory `main` handoff and work log, then re-read the active branch's latest work log, implementation, options types, text-input specification, tests, and clean-room evidence.
- Refreshed branch comparison: `work/basic-text-io` remains intentionally diverged from `main` (747 commits ahead, 4 behind). Do not rebase or merge. PR #1 remains Open/Draft, base `main`, not merged.
- Static-reviewed `readDelimitedRecordsStream` and `readDelimitedDataFrameStream`: option validation, BOM handling, quote lookahead across chunk boundaries, CR/LF/CRLF transitions, comment handling outside quoted fields, blank-record policy, EOF finalization, upstream iterator cleanup, class-vector validation, conversion, skip columns, row/cell limits, and error/no-partial-result behavior. No implementation defect was established in this review.
- Added a focused typed-stream regression test for custom `naStrings`, quoted character whitespace preservation, trimmed unquoted whitespace-only character values, numeric missing values, and blank logical values across split line-ending chunks. Test commit: `e4a8c77331ab8203ed0f2c755d6d06273a701ed6`.
- Added CLEAN_ROOM_EVIDENCE Step 071 in commit `a008e2d287a040615f76e83a948814b70b936db0`. Only project-owned source/specification/tests were consulted; no prohibited implementation source was accessed.
- Validation: no local checkout/runtime is available through this session. Focused Vitest, full Vitest, typecheck, build, and real-file checks remain unrun. No GitHub Actions workflow was manually dispatched. Do not describe the new test as passing.
- No write to `main), no rebase/merge, and no PR metadata change.

### Exact next action
Continue the Phase 1 fixture-provenance audit, starting with the legacy text-reader cases in `test/text-input.test.ts`: map each test group to an approved public specification/API contract or mark it regression-only/unverified; do not open quarantined ReactiveStat data or R/GPL implementation sources. Replace any test whose origin cannot be approved with a newly authored standards-derived fixture. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — streaming fixture provenance continuation

- Continued the required Phase 1 fixture-provenance audit after completing Step 071. Re-read `CLEAN_ROOM.md`, `SOURCE_REGISTER.md`, `FIXTURE_PROVENANCE.md`, and the current text-input test suite.
- Found that the fixture manifest's original 512-line / 108-test inventory referred to an older snapshot and did not account for the later streaming tests. The current test file is 741 lines with 128 test cases; all inputs are inline strings or byte arrays, with no external CSV/TSV fixture files loaded.
- Updated `FIXTURE_PROVENANCE.md` to preserve the original baseline as historical, classify current raw-stream, line-stream, and typed-stream test ranges, and explicitly prevent these project API tests from being represented as R compatibility proof. Historical unverified cases remain regression-only; no retroactive certification was made.
- Added CLEAN_ROOM_EVIDENCE Step 072 in commit `abd5b3be82c725b0ebd43e723901cd104f653b8f`; the manifest update itself is commit `e62b9df8828b004b88bb61fcb8fd569cafe393db`.
- No quarantined ReactiveStat data/generator, R source, GPL package source, third-party parser, or external implementation was opened.
- Validation: documentation-only. No tests, typecheck, build, real-file validation, or manual Actions dispatch was performed.
- PR #1 remains Open/Draft. Branch comparison remains diverged (747 ahead, 4 behind); do not rebase or merge. No main write or PR metadata change.

### Exact next action
Continue the historical fixture audit with the baseline CSV structure/parser cases (original manifest lines 6–66 and 131–165): map only behavior actually stated by RFC 4180 or registered R API documentation to those sources; leave all other cases explicitly regression-only. Do not use examples/code from API documentation or inspect implementation sources. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — historical CSV parser fixture audit

- Continued the Phase 1 provenance audit for the historical CSV structure/parser groups (original fixture manifest lines 6–66 and 131–165).
- Consulted only approved public documentation prose: R-DOC-001 arguments/Details/Value, STD-CSV-001 RFC 4180 §§2–3, and STD-ENC-001 WHATWG Encoding Standard §§4.2 and 12.3.1. No code examples, source links, function bodies, or implementation sources were accessed.
- Classified quoted commas/newlines/doubled quotes and optional final record line ending against the RFC 4180 common profile; mapped documented header, blank-line, fill, and comment behavior to R-DOC-001. Marked mixed line endings, empty-input behavior, offsets, trailing empty fields, NUL/control round-tripping, and strict option validation as project-specific or only partially covered. In particular, the empty-input test is an intentional divergence from R-DOC-001's documented behavior.
- Updated `FIXTURE_PROVENANCE.md` (commit `89d98fa24963e7b5aa736d6fe940458c22595c25`), `SOURCE_REGISTER.md` (commit `bfc3023ae0f34047bd60088eb81ab5bdbee31a3a`), and CLEAN_ROOM_EVIDENCE Step 073 (commit `38e02c3d75d01cebe1a5f52dfdb8092869e26ddf`). No implementation or test behavior changed.
- Historical inline fixture authorship remains unverified; the audit supports only the precise behavior claims documented in the source table. ReactiveStat remains quarantined and unopened.
- Validation: documentation/provenance only. No tests, typecheck, build, real-file validation, or manual Actions dispatch was performed.
- PR #1 remains Open/Draft; branch remains diverged from main; no rebase/merge or main write occurred.

### Exact next action
Audit the encoding tests in the historical baseline against STD-ENC-001, distinguishing normative UTF-8/Shift_JIS decoder behavior from the library-specific UTF-8-first auto-detection heuristic and platform decoder dependencies. Record any tests that cannot be normatively justified as regression-only. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — historical encoding fixture audit

- Audited the eight historical encoding tests against registered STD-ENC-001, consulting only WHATWG Encoding Standard documentation text in §§4.2, 5, 7.1–7.2, 8.1, and 12.3.1.
- Confirmed normative support for UTF-8/Shift_JIS decoder behavior, encoding labels, fatal malformed-input errors, UTF-8 BOM handling, and the standard's Shift_JIS mapping. Classified the project's UTF-8-first auto-detection/fallback and string-input BOM stripping as independent wrapper behavior, not standard requirements.
- Updated `FIXTURE_PROVENANCE.md` (commit `1cb7b1252363708d39f112b9a17552f0ead2dcd1`), `SOURCE_REGISTER.md` (commit `f929de8c32c5ac34440e8d5c68684dbd7dffd142`), and CLEAN_ROOM_EVIDENCE Step 074 (commit `48cb6eb34e1e0a86b0d214af2056b617e91a6ce4`). No implementation or test behavior changed.
- No R/GPL source, third-party decoder implementation, or quarantined data was accessed. Historical inline fixture authorship remains unverified.
- Validation: documentation/provenance only; no tests, typecheck, build, or manual Actions dispatch.
- PR #1 remains Open/Draft; branch remains diverged from main; no rebase/merge or main write occurred.

### Exact next action
Audit the historical row-name and column-name repair tests against R-DOC-001 and R-DOC-004, distinguishing documented behavior from the library's deliberate deviations (including duplicate-key disambiguation and name repair details). Use only textual API documentation and existing black-box oracle records; do not inspect R source or examples that reveal implementation. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — historical name and row-name fixture audit

- Audited the historical name-repair and row-name test groups against R-DOC-001 and R-DOC-004, using only textual API contract sections. No R examples, source links, implementation source, or function bodies were consulted.
- Confirmed documented support for invalid-character replacement, leading prefixes, reserved-word handling, name uniqueness, locale-dependent letter classification, first-data-row width-based row-name detection, and inclusion of row-name columns in colClasses.
- Classified boolean `rowNames` controls, JavaScript-safe object-key handling, duplicate disambiguation when `checkNames: false`, and Unicode behavior across locales as project-specific or environment-limited. Kept exact duplicate-collision ordering tied to existing oracle run 47470991018 rather than inferring it from implementation.
- Updated `FIXTURE_PROVENANCE.md` (commit `ecfdc1189e594c8bbad78c3356458bff04c81667`), `SOURCE_REGISTER.md` (commit `a393d23678b3410a0ffe8bdfcb26b794eb8dc30e`), and CLEAN_ROOM_EVIDENCE Step 075 (commit `ff8e73086ba90424a8eff8f53526ff297fc7538a`). No implementation or test behavior changed.
- No prohibited source or quarantined data was accessed. Historical inline fixture authorship remains unverified.
- Validation: documentation/provenance audit only. No tests, typecheck, build, real-file validation, or manual Actions dispatch.
- PR #1 remains Open/Draft; branch remains diverged from main; no rebase/merge or main write occurred.

### Exact next action
Audit the historical missing-value and scalar conversion tests against R-DOC-001/R-DOC-002 and the existing black-box oracle ledger. Separate documented NA/blank/colClasses behavior from project-specific strict conversion, 32-bit integer bounds, type inference choices, and JS null representation. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — scan numeric compatibility correction

- Continued the historical missing-value/scalar-conversion audit. Re-opened only registered R-DOC-002 (`scan`) and added R-DOC-007 (*Numeric Constants*), using documentation prose only.
- Found two documented `scan()` mismatches: hexadecimal numeric constants with optional binary exponents were not accepted, and out-of-range integer tokens threw instead of becoming `NA_integer_`.
- Updated `src/scan.ts` to parse hexadecimal mantissas with optional `p`/ `P` exponents and return `null` for integer values outside the signed 32-bit range. Malformed integer tokens still throw. This change is intentionally limited to `scan()`; explicit integer conversion in delimited DataFrames remains strict.
- Added regression tests for hexadecimal integer/fractional values, binary exponents, and positive/negative integer overflow. Updated `specs/text-input.md`, README, `specs/r-compat-decisions.md`, `FIXTURE_PROVENANCE.md`, and `SOURCE_REGISTER.md`.
- Code commit: `94026910ee4149517f196f83172d027df633b39a`; test commit: `ed5858d8bbf78177ceb7920c9c82eea824b3be86`; specification commit: `2fa764cc95785620ccf5a36f59f59d0213cc3873`; README commit: `e355bd50bcac249d197b3294959bc0748c53a908`; source-register commit: `5997c9b7eaa410ea00a8cccf58f2319c5d8fd628`; compatibility decision commit: `52b1afd9260f791570afc6c1e7224d034357930f`; fixture manifest commit: `a8bf8768d2f328d67a6dd755cf8b3ade10ffc91c`; CLEAN_ROOM_EVIDENCE Step 076 commit: `20553cc3c438bdbbbd60c92f9a48ef8f592da2fc`.
- Clean-room boundary: public documentation and independently authored JavaScript only; no R/GPL source, third-party implementation, or quarantined data accessed.
- Validation remains outstanding: no local project checkout/runtime; no focused/full Vitest, typecheck, build, real-file validation, or manual Actions dispatch. Do not claim these tests passed.
- PR #1 remains Open/Draft; branch remains intentionally diverged from main; no rebase/merge, PR metadata change, or main write.

### Exact next action
Continue the audit of the remaining historical missing-value/type-inference tests. Check whether the current compatibility decision table accurately separates documented R behavior, R 4.3.3 black-box observations, and intentional project differences; correct documentation gaps before making further parser changes. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — scan newline-separator default alignment

- Continued the R-DOC-002 audit of scan defaults and found another documented mismatch: when `sep = "\\n"`, R's default quote set is empty, while the library previously retained single/double quote parsing.
- Updated `src/scan.ts` so newline-separated scanning disables default quotes; an explicit quote option still takes precedence. Added a regression test and corrected its fixture after source review revealed over-escaped newline sequences.
- Implementation commit: `f5c8bbb024cf647e681741f2b780febc7e661b0f`; initial test commit: `19e1cfcc646b22d2c64635b047f2e6ae2e0947e5`; corrected test fixture commit: `2618b1873de864df209b23b7802ccdc875bbcca5`; specification commit: `ec1864194d9956199c6124e6b9d4ab0e079849e0`; CLEAN_ROOM_EVIDENCE Step 077 commit: `35764220f740944cdaf00cb59ed98ea557646a43`.
- Clean-room boundary: public API documentation and project-owned code/tests only; no R/GPL source or third-party implementation was accessed.
- Validation: not run. No local project checkout/runtime; Vitest, typecheck, build, and manual Actions dispatch remain outstanding.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Review the remaining documented `scan()` differences and missing options (notably NUL handling and unsupported list-valued `what`, `nmax`, `skip`, `flush`, and C-style escapes). Record which are intentionally deferred, then continue the fixture audit for the remaining missing-value and scalar conversion cases. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — scan API surface audit and deferred-option documentation

- Reviewed remaining `scan()` differences against R-DOC-002's usage declaration and argument prose. Confirmed the newline-separator quote default (implemented in Step 077) and catalogued unsupported API options.
- Explicitly documented that the current scan API does not implement list-valued `what`, `n`/`nmax`/`nlines`, `skip`, `flush`, `fill`, `multi.line`, `skipNul`, `quiet`, `allowEscapes`, file/connection inputs, complex/raw modes, or C-style escapes. These remain scope gaps, not compatibility claims.
- Updated `specs/text-input.md` (commit `50e354f609427dfd18c5e7fd42e4a62880903b7d`), `specs/r-compat-decisions.md` (commit `026a636615233cbdc9abf4f01932588c5e4d2806`), `FIXTURE_PROVENANCE.md` (commit `f74652d9faecc74a1a5cdc1bc78cd59f2c550c2a`), and CLEAN_ROOM_EVIDENCE Step 078 (commit `8edfe8750778636592c7789ddaf39312095a1903`).
- No implementation changes in this step. No R/GPL source or third-party implementation was accessed.
- Validation: documentation-only; no tests, typecheck, build, or manual Actions dispatch.
- PR #1 remains Open/Draft; branch remains diverged from main; no rebase/merge or main write occurred.

### Exact next action
Return to the delimited missing-value/type-inference audit. Verify that every claimed behavior in `specs/r-compat-decisions.md` has either a specific R-DOC source or a named archived black-box run, and identify any remaining unsupported numeric syntax (including whether hexadecimal constants belong in delimited readers or only `scan()`). Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — delimited hexadecimal numeric support

- Continued the delimited missing-value/type-inference audit. Added R-DOC-008 (`type.convert`) to the approved source register and consulted only its Description/Arguments/Details prose, together with R-DOC-001 and R-DOC-007.
- Found that R's documented automatic `read.table` conversion accepts hexadecimal numeric constants through `type.convert`, while the delimited reader accepted only decimal/scientific forms and special values.
- Extended `src/delimited.ts` to recognize signed hexadecimal mantissas with optional binary `p`/`P` exponents in automatic inference and explicit numeric columns. Added a new independent regression test. Explicit integer columns remain signed-decimal-only; complex values and `L` suffixes remain unsupported.
- Code commit: `97a20e1839fee8eabeb67335d4cb95044d216a06`; initial test commit: `dde82ebaaec94d34fbf7b8187cedbe396870c9ab`; corrected test fixture commit: `860861b065b526865762fba6038c946f76722e38`; text spec commit: `4c98240f2df00bd4c668e81424556348e8e1bc5e`; README commit: `7bf274593cc6f4ac6927a8a727f475a38044852a`; source register commit: `f4801a32d42a7bf2b5fc32016adeed566f83e881`; compatibility decision commit: `f2a74d4c7db85c9415a5c6f65505b2487ce12eda`; fixture manifest commit: `1870fd11a27d901a6718b5bd1734657ca1212c1e`; CLEAN_ROOM_EVIDENCE Step 079 commit: `1dd7833f5b58525c736be0fc146c0c40bd09b08f`.
- Clean-room boundary: approved public documentation and independently authored implementation/tests only. No R/GPL source, third-party parser, or quarantined data was accessed.
- Validation remains outstanding: no local project checkout/runtime, Vitest, typecheck, build, real-file validation, or manual Actions dispatch. Do not claim passing tests.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Perform a final static audit of the modified numeric parsers and fixtures: verify the hexadecimal grammar/line-ending fixtures, check that delimited and scan APIs document their distinct overflow and class semantics, and confirm the work log and evidence ledger accurately describe all unexecuted validation. Then proceed to the next historical missing-value test group. Keep PR #1 Open/Draft and never write to `main`.


## 2026-12-06 — numeric parser static audit and provenance reconciliation

- Completed the static audit of the recent scan/delimited numeric changes. The `parseNumeric` implementations in `src/scan.ts` and `src/delimited.ts` are currently identical. Re-read hexadecimal, integer-overflow, and newline-separator test fixtures; the new fixture strings use actual JavaScript newline escapes, not doubled backslash-n data.
- Confirmed the API distinction: `scan(what: "integer")` returns `null` for out-of-range values per R-DOC-002; explicit delimited DataFrame integer conversion remains strict, tied to R-DOC-001 and R 4.3.3 oracle observations. No behavior was generalized between the two APIs.
- Updated the compatibility decision table with source IDs and named oracle runs. Step 064's archived `base-reader-compat-round9.txt` is still missing its workflow run ID in the evidence entry; this gap is explicitly marked rather than guessed.
- Fixed newline-separator scanning to recognize CR, LF, and CRLF as line boundaries; added a mixed-ending regression test. Implementation `0fed4c913bf6ceedcb4fa842bdeb5056f33cb804`, test `c49c5694423f805e85534b859557b7879d7cf436`, text spec `4c73208991e30cc0b64315bceb428768106df409`, fixture manifest `35b5d8ecb57a2b35baaf4796cf06bd53163bad48`, and CLEAN_ROOM_EVIDENCE Step 080 `482761afda14031bd8e0f19d44820a38e1c28dab`.
- Rechecked PR #1 and branch comparison: PR remains Open/Draft, base `main`, unmerged; at the check the branch was 801 commits ahead and 4 behind. No rebase/merge, PR metadata change, or main write was made.
- **Release-gate inconsistency:** the existing PR description still claims the ReactiveStat CSV test corpus was used as an implementation source, while current clean-room policy/provenance records quarantine that corpus and prohibit using it as a source. Left PR metadata untouched; this must be reconciled before release/readiness review.
- Validation remains unrun: no local project test runtime; no Vitest, typecheck, build, real-file validation, or manual Actions dispatch. Do not claim tests passed.

### Exact next action
Continue auditing the remaining historical missing-value/type-inference cases and resolve the Step 064 oracle-run metadata gap from the archived workflow/artifact record if available. Keep the corpus quarantined, PR #1 Open/Draft, and never write to `main`.


## 2026-12-06 — correct scan integer overflow to match archived R oracle

- Re-opened the archived round-9 raw oracle output and result index. The exact public `base::scan(..., what = integer())` probe records a `simpleError` for `2147483648`. Identified the corresponding successful R workflow run as `47472811212` (archive commit `a7b7c07cd84cb56d70d5798ab32c4ce17bfdb8cd`).
- This contradicts R-DOC-002's current statement that out-of-range integer values become `NA_integer_`. Since the project targets observed R 4.3.3 behavior, reverted the Step 076 change: `scan(what: "integer")` again throws TypeError for out-of-range values. Updated the test accordingly. The documentation/runtime discrepancy is now explicit; Step 076 is historical and superseded by Step 081.
- Resolved Step 064's missing workflow-run metadata and added run `47472811212` to `CLEAN_ROOM_EVIDENCE.md`, `FIXTURE_PROVENANCE.md`, and `specs/r-compat-decisions.md`.
- Code commit: `5971bd0ecfb60cbac7a4378e0ce9050924175e81`; test commit: `9952b0504584d821d3ca2164a3c59fb9618b20a9`; text spec: `b9ffdd0bceb343353d71bca85c5bb90f8a0061d0`; README: `e341d0e5a617f6dc7b760cde500c1538ba95cbd2`; compatibility decision: `1e6ec7fb9940292190c0d34742edbba1277dd48a`; fixture manifest: `6471e642db2e39d3ee875855afb42ce15dd72e2c`; evidence/reference commits: `4c01ba16b3f247094d0267118d8e60a56e463e4c`, `8201fa44ce824d0b5bacd0ae6221120a4de564d9`, `820a9c29ce6972a45cec96d6e44f2dfd29a9d0ed`, and Step 081 `1f8fa8ef39d8f739d6eda9a1d169ea0943ca0b2b`.
- Clean-room boundary: only public API documentation and archived public R API output; no R source or third-party implementation.
- Validation remains outstanding. No local runtime, Vitest, typecheck, build, or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Finish the scan/missing-value audit by checking all round-9 observed scan cases against current `src/scan.ts`, tests, and docs; mark any unsupported behavior explicitly. Then perform a final cross-check of the text-input compatibility decision table and continue the next format-specific work only after the text reader's validation gate is documented. Keep the corpus quarantined, PR #1 Open/Draft, and never write to `main`.


## 2026-12-06 — finish round-nine scan behavior audit

- Re-read the archived round-nine raw R output and result index. Verified the observed scan behaviors for default numeric/NA tokens, logical tokens, integer overflow errors, empty character fields, comment handling outside quotes, and the whitespace separator set. The exact R workflow run for the archive is `47472811212`.
- Corrected the earlier Step 076 decision: R-DOC-002's text says out-of-range integer values become `NA_integer_`, but the R 4.3.3 black-box run records an error. The implementation and test now follow the observed runtime; the documentation/runtime discrepancy is explicit in the spec and provenance manifest. Step 081 records this correction.
- Added `blankLinesSkip?: boolean` to `ScanOptions`. In `sep: "\\n"` mode, blank physical lines are skipped by default, retained with `blankLinesSkip: false`, and comment-only lines remain ignored. Fixed terminal-EOL phantom tokens and preserved CR/LF/CRLF recognition. Added regression coverage for these cases.
- Type commit: `d4a462424d5046c111971c5494fb40d2077936e6`; initial implementation `c6c9ad2967f47cc4a73007cc7c1028797718d52c`; comment-line correction `c1696918dc9e1a15a5e95c88300670f5176190f3`; tests `a00e485e46cc3f00e33e0bdd7e153f3d68ed2003`; spec `607f1163160a64fdcea93c78e813522e3ef5a5b9`; fixture manifest `a2ece013d37ea98572558462eec8e51b2f975e18`; compatibility decision `46349f48c12c0e1feb475febf5bf225fb9d1af9b`; evidence Step 082 `7930cec550c93e6124a2457eb49d604ba51deef3`.
- Clean-room boundary: public documentation and archived public R output only; no R/GPL source or third-party implementation.
- Validation remains outstanding: no local project runtime, Vitest, typecheck, build, real-file validation, or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Review the final scan parser for edge cases introduced by `blankLinesSkip` (quoted empty records, comments at EOF, CRLF boundaries, and trailing separators), then verify that the public types and documentation expose the same supported option set. Continue the text-reader audit only after recording any remaining limitations. Keep PR #1 Open/Draft, keep ReactiveStat quarantined, and never write to `main`.


## 2026-12-06 — final static edge review of scan tokenizer

- Re-read `src/scan.ts`, `ScanOptions`, current scan tests, README, and text-input specification after adding `blankLinesSkip`.
- Static-reviewed CR/LF/CRLF transitions, CRLF single-boundary consumption, terminal EOL (no phantom token), default blank-line skipping, explicit blank-line retention, comment-only lines including EOF, quoted empty values with an explicit quote override, and trailing empty fields for non-newline separators.
- Added a trailing-empty-field assertion to protect existing delimited scan behavior. Test commit `b257be4f720836df8443e67bbc1d645836ebb9bc`; provenance `25f5f549a80b69a5ca540024649516ae3ec9f1c8`; CLEAN_ROOM_EVIDENCE Step 083 `cacba21fa086e9a6371157445acf67ec1bef7468`.
- No additional runtime change in this step. Tests remain unexecuted; no Vitest, typecheck, build, or manual Actions dispatch.
- Clean-room boundary preserved; no R/GPL source, third-party implementation, or quarantined corpus accessed.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Cross-check the remaining text-reader public API declarations and tests against the documented supported subset, then mark the text-reader phase's outstanding validation/provenance gates clearly in the roadmap. After that, move to the next format-specific gap only if the required test environment and approved fixtures can be established. Keep PR #1 Open/Draft, keep ReactiveStat quarantined, and never write to `main`.


## 2026-12-06 — text-reader API and roadmap cross-check

- Cross-checked `src/index.ts`, `src/types.ts`, `package.json`, `test/text-input.test.ts`, `FIXTURE_PROVENANCE.md`, and `ROADMAP.md`. Confirmed public exports for `scan()`, `ScanOptions`, raw-record streaming, and typed DataFrame streaming; `blankLinesSkip` is present in the public type and documented for newline-separated scan input.
- Current text test snapshot remains 762 lines / 132 cases, blob `a227a34fdca140742e9727e25e34216a76ccf501`; the fixture manifest and roadmap agree. All inputs are inline strings/byte arrays. Unknown historical fixture authorship remains unresolved.
- Updated `ROADMAP.md` to mark typed DataFrame streaming complete within the explicit-class/in-memory scope and to record the text-reader release gates: no current test/typecheck/build run, no real Japanese fixture set, no multi-version/locale oracle matrix, incomplete historical provenance, and the stale PR #1 ReactiveStat corpus claim. Roadmap commit `bb571e70a908f2243b09be25eb1f258df156c537`; CLEAN_ROOM_EVIDENCE Step 084 `9a69ed077cb40b46dabf62cee001b1056be5978e`.
- Clean-room boundary maintained; no prohibited source or quarantined data was accessed.
- Validation remains outstanding; no Vitest, typecheck, build, real-file check, or manual Actions dispatch.
- PR #1 remains Open/Draft. No main write, rebase, merge, or PR metadata change.

### Exact next action
Investigate whether StataCorp publishes a sufficiently detailed, approved programmer specification for DTA releases 102–119. If not, leave DTA blocked and continue the release-gate audit without implementing from unofficial sources. Keep PR #1 Open/Draft, keep ReactiveStat quarantined, and never write to `main`.


## 2026-12-06 — Stata DTA official specification gate

- Investigated official StataCorp DTA documentation availability. The public File formats .dta PDF is explicitly an overview and directs programmers to installed help dta for full technical details. StataCorp's documentation page confirms the complete manuals ship with each installation and are accessed through Help.
- The official StataNow 19 installation qualification report lists dta_120.sthlp and dta_121.sthlp alongside earlier version-specific help files. The official online help.cgi?dta_119 endpoint was inaccessible through the available browser interface.
- DTA implementation remains blocked; no binary layout or parser code was inferred from third-party readers or R/GPL sources. The recorded target range 102–119 needs a scope decision in light of help versions 120/121.
- Added STATA-DTA-001–003 to SOURCE_REGISTER (commit `2b7dc2bdfee5361b703d02cf1e52a59da35a4450`), documented the gate in ROADMAP (commit `4f2d438f256cd66c6297f2018abc7b9a89e1cd56`), and added CLEAN_ROOM_EVIDENCE Step 085 (commit `4916726f8d4f1b739f916339433757882285fde2`).
- No DTA implementation code changed. Documentation/source gate only; no tests or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Obtain the official Stata help/specification files for the intended DTA versions (for example, from a licensed Stata installation) and confirm whether 120/121 are in scope. Until then, keep DTA blocked and continue only with source-approved audit/documentation tasks. Keep PR #1 Open/Draft, keep ReactiveStat quarantined, and never write to `main`.


## 2026-12-06 — MIT notices and dependency metadata consistency review

- Re-read THIRD_PARTY_NOTICES, SOURCE_REGISTER, DEPENDENCY_LICENSES, LICENSE, package.json, package-lock.json, and ReadStat-adapted TypeScript entry points.
- Recounted package-lock metadata: 63 non-root records; MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1; zero missing license fields. This matches DEPENDENCY_LICENSES.md. Runtime dependencies remain zero; direct development dependencies are TypeScript 5.9.3 and Vitest 5.1.2.
- Corrected stale tool versions in THIRD_PARTY_NOTICES and recorded a 2026-12-06 metadata-only recheck. No package or lockfile changes were made; the last npm audit result remains the CI run from 2026-12-05.
- Added explicit ReadStat MIT notice pointers to src/spss-sav.ts and src/spss-por.ts. Added a chronology note to SOURCE_REGISTER so initial "not yet approved" ReadStat statements are not confused with later exact-file approvals. DTA ReadStat files remain unapproved; no DTA code was ported.
- Commits: SAV attribution 46508fa9ba97ce662fd02353c3929c654590b61e; POR attribution 395f5b104bd24119468931df468f5f66cc430f4e; notices 00e010a33a3e2578f6bd215c7243f183d82e75d4; dependency inventory 8cff0a156ba039acb8e8d51d1167ce560800283b; source register 44e4ba92fc07b745d5270de730f37d5ec8bb69a3; CLEAN_ROOM_EVIDENCE Step 086 fe763b508b18cc140fa820812ea67a4222f3517f.
- This was metadata/attribution review only, not a new full legal audit. No tests, typecheck, build, npm audit, or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Continue the source/provenance audit only within the already approved ReadStat file list. Verify that all TypeScript files using adapted routines have matching notices, and that excluded upstream files (notably SAS IEEE conversion helpers) are not imported or ported. Do not use DTA ReadStat sources without explicit scope approval and the official Stata format specification. Keep PR #1 Open/Draft and never write to main.


## 2026-12-06 — ReadStat import and excluded-helper provenance audit

- Enumerated src/ and statically reviewed imports and ReadStat/IEEE/TS-140 references. Confirmed the only ReadStat-adapted TypeScript files are src/sas7bdat.ts, src/sas-compression.ts, src/spss-compression.ts, src/spss-sav.ts, and src/spss-por.ts; each is listed in THIRD_PARTY_NOTICES and has an in-file notice pointer.
- Confirmed these modules import only project-local modules/platform APIs; no ReadStat C runtime, C I/O, iconv, allocator, CKHashTable, or external runtime dependency is imported.
- Confirmed src/ibm-hex-float.ts and SAS XPORT readers are separate project modules; no ReadStat IEEE helper or TS-140 code is imported/ported. Excluded src/sas/ieee.c remains excluded.
- Confirmed no DTA reader module/import exists; ReadStat DTA files remain unapproved candidates.
- Added CLEAN_ROOM_EVIDENCE Step 087 (commit 7147bb6056e2bc71239ca4be7e0758a08a9ee3fb). No implementation changes in this step.
- Validation: static import/provenance audit only; no tests, typecheck, build, npm audit, or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Review the current binary-reader source register against the exact files named in THIRD_PARTY_NOTICES and verify that no unlisted MIT source or derived fixture has entered the repository. Then review the binary-format test provenance and identify where vendor-produced real files are still missing. Keep DTA blocked pending official help files, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — binary fixture provenance and vendor-file gap inventory

- Listed the complete test directory and reviewed all binary test files. There is no test/fixtures directory or external binary file read; all 93 binary tests build in-memory byte fixtures.
- Counts: binary primitives 6; IBM hex float 4; SAS RLE/RDC 12; XPORT V5 5; XPORT V8 3; SAS7BDAT 6; SPSS SAV/ZSAV 31; SPSS compression 9; SPSS POR 4; XLSX 13.
- Confirmed zero vendor-produced real files across SAS, SPSS, Stata, and Excel. SAS7BDAT RLE/RDC are unit-tested separately but not end-to-end through a compressed SAS7BDAT file. Other binary-format synthetic fixtures likewise do not establish vendor interoperability.
- Added binary fixture inventory and real-file release gate to FIXTURE_PROVENANCE.md (commit 54928a99cd68e6d492b9450046feabbb7c8ca030); clarified the historical Step 076 scan overflow expectation was superseded by Step 081 (commit 68d09b3dcee03fdd043bedd2b6bcd1da9528e273); CLEAN_ROOM_EVIDENCE Step 088 commit fb0fd6b18408d667d9d7cd6d006feafc0b87308b.
- Clean-room boundary: repository test sources and provenance docs only; no vendor binaries, third-party reader outputs, R/GPL source, or quarantined data accessed.
- Validation: inventory only; no tests, typecheck, build, or manual Actions dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Update the roadmap with the new binary-fixture gate and confirm the PR state after the accumulated commits. Then decide whether any remaining work can proceed without vendor-generated fixtures or the official DTA specification; do not claim binary formats validated. Keep PR #1 Open/Draft, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — binary fixture gate and PR state confirmation

- Added the binary vendor-fixture/interoperability gate to ROADMAP (commit a2ad5582e4f6823a03ff74d63e1eea57e792541d): 93 synthetic binary tests, zero vendor-produced files, and no end-to-end compressed SAS7BDAT fixture.
- Required evidence before claiming binary interoperability: vendor-produced files or a vendor-authorized reproducible generation procedure, with redistribution permission documented. Do not substitute third-party reader output or quarantined ReactiveStat files.
- Rechecked PR #1: Open/Draft, base main, head work/basic-text-io, unmerged. Branch comparison is 851 commits ahead and 4 behind main. No rebase/merge was attempted.
- Confirmed the PR description still explicitly claims that the ReactiveStat CSV test corpus was used as an implementation source. This conflicts with the current quarantine/clean-room policy. PR metadata was not changed; reconciliation remains a release gate.
- CLEAN_ROOM_EVIDENCE Step 089 commit 4d5d5b23c30df559019993e3d024a36203e91e97.
- No tests, typecheck, build, npm audit, or manual Actions dispatch.

### Exact next action
Continue the release-readiness audit by checking whether the current CI workflows and lockfile match the actual test/typecheck/build scripts, without triggering workflows. If the workflow configuration is stale, update only the workflow/docs on work/basic-text-io and preserve PR #1 Open/Draft. Keep DTA blocked, keep vendor-file gaps explicit, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — CI workflow and format-oracle coverage audit

- Reviewed ci.yml, format-oracle.yml, r-compat.yml, package.json, package-lock.json, and test inventory. CI Node 22 matches package engine >=22; typecheck/test/build commands match package scripts; npm ci uses the committed lockfile. The automatic lockfile commit is restricted to work/basic-text-io.
- Format-oracle currently covers XPORT V5/V8, SPSS SAV/ZSAV, and XLSX via public R API generation/comparison. It does not generate/validate SAS7BDAT or SPSS POR. Those formats remain synthetic-test-only with no independent/vendor-generated fixtures.
- The R compatibility workflow is a separate black-box probe, not a substitute for Vitest/typecheck/build. No workflow was manually dispatched; automatic status is not evidence that current changes pass.
- Added workflow coverage/gap summary to ROADMAP (commit aac99ec39d995feab98337d45e6f63e4e01cecad); CLEAN_ROOM_EVIDENCE Step 090 commit c4b6fd08fd1c1aea69a02067fa530d056162e22f.
- No workflow or package script changed. Static review only; no CI, tests, typecheck, build, npm audit, or manual dispatch.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Review the automatic format-oracle artifacts already produced for the supported formats and determine whether they provide enough reproducible black-box evidence to fill the missing vendor-file gaps without reading third-party source. Do not manually dispatch workflows; do not treat R-generated fixtures as vendor-generated. Keep DTA blocked, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — review existing R-generated binary oracle artifact

- Reviewed the existing successful format-oracle run 47537942487 (job 145729497103, artifact 15940122911, head commit 46508fa9ba97ce662fd02353c3929c654590b61e). Downloaded the ZIP and verified all six SHA-256 entries.
- XPORT V5/V8 comparisons passed using files generated by haven 2.5.4 public write_xpt API. SPSS SAV uncompressed/byte/ZSAV comparisons passed using haven public APIs. XLSX comparison passed at 71x2 using the readxl 1.4.3 package sample workbook. Artifact lists foreign 0.8.86, haven 2.5.4, readxl 1.4.3.
- This is reproducible R/public-API black-box evidence, not vendor-produced evidence. The readxl workbook's original vendor provenance is not established. No SAS7BDAT or SPSS POR file is present. The artifact was not copied into test fixtures.
- Recorded exact artifact/checksum data in FIXTURE_PROVENANCE (commit 35bb6f26cc11ccf89711132a676e0bcc42f73c4a), SOURCE_REGISTER (commit 70c807dce82cbfbf33e6e3072485ec49a212da9f), ROADMAP (commit 9b852cfcf3cdc826d2d3862fb570d0499cf2dd70), and CLEAN_ROOM_EVIDENCE Step 091 (commit 6789bd00261da75227cb460dc248ab999d4c9fb1).
- No new workflow was triggered. No package source or third-party parser code was opened. No current Vitest/typecheck/build was run.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Inspect whether the successful format-oracle run's artifact and logs are sufficient to validate the exact binary format features claimed in README/ROADMAP, and compare those claims with the generator scripts and actual fixture contents. Narrow any overclaims and leave vendor-file gaps open. Keep PR #1 Open/Draft, DTA blocked, and never write to main.


## 2026-12-06 — reconcile README with implemented format readers

- Compared the full README with src/index.ts, format specifications, roadmap, test inventory, and the successful format-oracle artifact. Found stale claims that no binary parser existed, SAS7BDAT was not implemented, XPORT V8 was unsupported, SPSS SAV/ZSAV was only a compression primitive, POR/very-long strings were unsupported, ZIP64 was unsupported, and typed delimited streaming did not exist.
- Updated README current scope and format sections to list current exports and limits: SAS7BDAT initial reader, XPORT V5/V8, SPSS SAV/ZSAV, SPSS Portable, XLSX, raw/typed delimited streaming, and scan. Added a validation summary distinguishing R/public-API oracle passes from missing vendor-generated files. Stata DTA remains explicitly blocked.
- README commit e5d90003e6993abd96e96471121bb50c62bec644; CLEAN_ROOM_EVIDENCE Step 092 commit 4a4d83fcc555208925a56ea2b82828614463bb31.
- Documentation-only; no tests, typecheck, build, or Actions workflow was run. No external implementation source or quarantined corpus was consulted.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Check whether the current SPSS SAV/ZSAV and XPORT readers are tested against the exact features described in README, and identify any gaps between the synthetic suite, the archived oracle artifact, and the source/format specifications. Then update any overbroad claims and keep the vendor-file validation gate open. Keep PR #1 Open/Draft, DTA blocked, ReactiveStat quarantined, and never write to main.


## 2026-12-06 — cross-check format claims against tests and oracle artifacts

- Compared README/spec claims against actual test names/builders and archived format-oracle run 47537942487. Counts: XPORT V5 5 tests, V8 3, SPSS SAV 31, SPSS compression 9, SPSS POR 4, XLSX 13, SAS7BDAT 6, plus SAS RLE/RDC tests.
- XPORT V5/V8 oracle files each contain two variables and three rows and pass explicit rowCount; they do not validate automatic row-count inference. SAV/ZSAV oracle covers a small labelled numeric/string dataset and none/byte/zlib compression, not long strings, VAX D, or multiple-response metadata. XLSX oracle covers readxl chickwts 71x2, not ZIP64/date/merged-cell edge cases.
- SAS7BDAT and SPSS POR have no format-oracle artifact or vendor-produced file. Their current tests are synthetic.
- Corrected stale statements in V5, SAV, XLSX specs and roadmap; added a detailed format/test/oracle coverage matrix to FIXTURE_PROVENANCE.
- Commits: V5 spec 08021b918eb5a5b4ca18c5610622f1a6bdc01a44; SAV spec df49726c3a2b70cf80b56b5d04b0cb246cf36684; XLSX spec f73f7f90634118a0951e2340fc99acf403e96127; roadmap cfd61a4b927a382979876d4facfc42087f38c824; fixture matrix 511db17da58740414dc4a6de4eaec87c7f22cd4e; CLEAN_ROOM_EVIDENCE Step 093 120e309ade001bce8cb29ca46dc87737bfdb0b0c.
- Clean-room boundary maintained; no third-party source or quarantined data opened. No current tests, typecheck, build, or new workflow run.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Check for any remaining stale format status claims in README/ROADMAP/specs, then inspect the current test/CI run history to distinguish older successful binary-oracle runs from unexecuted current text changes. Do not trigger new workflows. Keep vendor-file and DTA gates open, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — final stale binary status cleanup

- Searched README, ROADMAP, and format specifications for stale statements that no binary readers existed or that implemented formats were still future work.
- Updated BinaryReader spec to distinguish the low-level cursor from format-specific readers; corrected XPORT V5 spec to point to separate V8 reader; clarified SAV/POR separation and R-oracle-vs-vendor status; updated XLSX readxl-sample vs vendor validation status.
- Marked the 2026-12-05 SAS7BDAT/POR source-gate section in ROADMAP as historical and superseded by later exact-file approval/implementation; DTA remains blocked.
- Commits: BinaryReader spec 89d97b084d2e10e2dc955553abcf49da8d6e0215; ROADMAP 3cf7f33b45660ac2c8abb48ea3ec425dfd6d5c1b; CLEAN_ROOM_EVIDENCE Step 094 f2cada0d7cfa30c32fe43669ae0cb495eea5bc8d.
- Documentation-only; no tests, typecheck, build, or workflow run. No external source or quarantined data accessed.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Inspect current automatic CI history and identify which commit each successful run actually tested. Do not trigger any workflows. Mark the current text-parser changes as unvalidated unless a run on the exact current head exists. Keep vendor-file and DTA gates open, keep ReactiveStat quarantined, and never write to main.


## 2026-12-06 — current automated validation history audit

- Queried Actions workflow state and run history. CI workflow state is disabled_manually (updated 2026-12-05 18:08:37 +09:00); did not enable or dispatch it.
- Latest CI run 47502690290 on early text-input commit 18793133d8731b7ae990044aed1f83b3c3314f56 failed at typecheck due invalid characters in src/index.ts line 9; tests/build were skipped. Current line 9 is a normal export, but no later CI verifies current branch.
- Latest format-oracle run 47537942487 succeeded for XPORT V5/V8, SPSS SAV/ZSAV, and readxl XLSX sample on an older commit. Latest R-compat run 47538458733 succeeded on a docs/source-register commit; it does not test parser code.
- No CI test/typecheck/build result exists for current branch head. Workflow state and history were recorded in ROADMAP (commit 0a4e25f61f98f038b91a6efb7deaf2fdc5a0f123) and CLEAN_ROOM_EVIDENCE Step 095 (commit 9edeb4c074f967bc30f24b0fe814753044116005).
- No workflow was enabled/dispatched. No current test/typecheck/build/npm audit.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Review the initial CI typecheck failure's history to confirm the malformed src/index.ts line was corrected before the workflow was disabled, and identify the exact fixing commit. Do not re-enable CI. Then decide whether a separate non-CI local validation environment can be established without changing project dependencies or repository policy. Keep PR #1 Open/Draft, vendor-file and DTA gates open, and never write to main.


## 2026-12-06 — identify CI typecheck fix and validation blocker

- Inspected CI run 47502690290 logs. Typecheck failed on src/index.ts line 9 because multiple export statements were embedded in one source line separated by literal backslash-n text, producing TS1127/TS1435/TS2457. npm test/build were skipped.
- Exact correction commit: a6ce4c356fdfc60824b67dd641405c0782b6da94, "fix: normalize public reader exports" (2026-12-05 09:13:06 UTC). Its patch replaces the malformed line with separate valid exports; current line 9 is a normal readSpssPor export.
- CI was disabled manually at 2026-12-05 18:08:37 JST, before the fix commit at 18:13:06 JST. Therefore the correction has no subsequent CI verification.
- The available GitHub connection supports text-file and Actions-artifact retrieval but not a repository archive/checkout. No complete local project/dependency environment could be established. Do not invent local test results or re-enable CI.
- CLEAN_ROOM_EVIDENCE Step 096 commit cf0cf2e952d8ac9ae7908c8d3e81e60c88118198. Current typecheck/test/build status remains unverified.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Continue non-executing source and documentation review only. Do not attempt a local test by reconstructing a partial project. Obtain a full authorized checkout or explicit approval to re-enable CI before validation. Keep PR #1 Open/Draft, vendor-file and DTA gates open, ReactiveStat quarantined, and never write to main.


## 2026-12-06 — correct overbroad ReactiveStat provenance wording

- Rechecked PR #1 body and found it explicitly claims the ReactiveStat CSV test corpus was used as an implementation source. This is not reconciled with current quarantine/policy statements. Do not claim the corpus was never opened or used historically.
- No corpus or generator was opened in this session. Updated ROADMAP and FIXTURE_PROVENANCE to state that historical access/derivation is unresolved and that clean-room release status cannot be claimed until affected inline fixtures are traced/replaced/excluded.
- ROADMAP commit d42f2e8a7aba59083a06ed3f160839bd409e3846; FIXTURE_PROVENANCE commit d63af1349fc019c23da28da7ffb6d5bdb63bc8d1; CLEAN_ROOM_EVIDENCE Step 097 commit 8f1acefd09286ccd17d77ea2e849bd3f6fa1dc11.
- PR metadata unchanged. No code, test, typecheck, build, or workflow change.
- PR #1 remains Open/Draft; no main write, rebase, or merge.

### Exact next action
Continue the clean-room audit without opening the quarantined corpus: inspect historical commit messages and the PR description to identify which files/fixtures were claimed to derive from it, then replace or exclude only those fixtures if their provenance cannot be established. Do not assert a clean-room release claim until the conflict is resolved. Keep PR #1 Open/Draft, DTA/vendor gates open, and never write to main.


## 2026-12-06 — identify initial corpus-claim scope and replace active baseline fixtures

- Read PR #1's full description and initial foundation commit d496936486b2398643ae1702b5bd481c1b9a670d. PR description says the implementation was based partly on the ReactiveStat CSV test corpus. The commit introduced src/delimited.ts, src/encoding.ts, src/index.ts, src/lines.ts, src/scan.ts, src/types.ts, specs/text-input.md, and test/text-input.test.ts. The PR description does not identify specific files/cases; treat the initial parser source files as potentially influenced until resolved.
- Re-authored the 12 initial inline tests with new values based on WHATWG Encoding, RFC 4180, and registered R-DOC-001/002/005 contracts: UTF-8/Shift_JIS, BOM, quoting, type inference, tab delimiter, line endings, scan, whitespace tables, strict rows, and unterminated quotes. The active file no longer contains the original Japanese names/age values or original strict-row/unterminated-quote literals.
- The original test blob e1e624aa4c279007fddbee8ece1ba0ef3b74a78f remains in Git history. Replacing active fixture literals does not remove history or establish clean-room provenance for the parser source files. No corpus or generator was opened; PR metadata unchanged.
- Commits: initial re-authoring e97aac38a9496a786a0fef6c61d3e7b5b7ca8721; BOM expectation 3149d808cc3d37cea50c583459a812897da4ad64; error fixtures 80cb242f7f0ad35e034c63bf23a615983131cd93; fixture snapshot c5605e9fd359dccbcb75d1576ea47ec0f7baeb7c; roadmap snapshot 7a09bb5dcf199afa79a0a3446a98da1a73f6368f; fixture comment 6cb3eee381517220f755aef27fd524de5af33b00; CLEAN_ROOM_EVIDENCE Step 098 0a6cc436892f55568f61db159e962ca167f68a29.
- New Shift_JIS byte sequences were checked with platform TextDecoder. Test file is 763 lines / 132 cases. Project tests/typecheck/build remain unexecuted.
- PR #1 remains Open/Draft; no main write, rebase, merge, or PR metadata change.

### Exact next action
Do not make a clean-room claim for the text parser. Determine whether the user wants the initial text-parser source files to be retained with an explicit provenance caveat, or replaced by a fresh implementation developed only from registered standards/docs. Until resolved, keep the source files flagged as potentially influenced and keep PR #1 Open/Draft. Do not open the quarantined corpus or rewrite Git history.


## 2026-12-06 — formalize legacy corpus quarantine

- Added a dedicated section to CLEAN_ROOM.md recording the ReactiveStat CSV corpus quarantine, the unresolved PR #1 claim, and the potentially affected initial text parser files: src/delimited.ts, src/encoding.ts, src/index.ts, src/lines.ts, src/scan.ts, src/types.ts, specs/text-input.md, and test/text-input.test.ts.
- Recorded that the 12 active baseline fixtures have been re-authored, but the original Git blob remains in history and parser-source provenance is unresolved. No clean-room/release claim is permitted until the historical claim is reconciled and affected materials are replaced/excluded as appropriate.
- Commit CLEAN_ROOM.md c7b4e31a724418c634f88e4b65c5e0a0dd649b25; CLEAN_ROOM_EVIDENCE Step 099 569f3adcf3a8f9fe21e89580d466226a51a99163.
- No corpus, generator, or derivative file opened. No PR metadata or Git history changed. No tests/typecheck/build/workflow run.
- PR #1 remains Open/Draft; no main write, rebase, or merge.

### Exact next action
Review whether any remaining historical test fixtures in the initial text test file still match the initial commit's literal values. If none remain, record the active fixture replacement as complete but retain the parser-source provenance gate. Do not open the quarantined corpus or rewrite Git history. Keep PR #1 Open/Draft, DTA/vendor gates open, and never write to main.


## 2026-12-06 — verify active baseline fixture replacement

- Compared all string literals in the initial test blob e1e624aa4c279007fddbee8ece1ba0ef3b74a78f with current test/text-input.test.ts. Original Japanese name/age records, Shift_JIS byte sequences, quoted-field values, line/token examples, and original malformed-row/unterminated-quote inputs are no longer active.
- Remaining shared literals are imports, test descriptions, encoding labels, empty/NA sentinels, and a generic a,b pair used by later option-validation tests; they are not the original baseline data records.
- Current test blob e3d4f431854bacc181f8cf809982eb8fcfafb4d9: 764 lines, 132 cases. Updated FIXTURE_PROVENANCE (commit 146e5b2e032e4c108373ffc2c70e2f57d06d9392) and CLEAN_ROOM_EVIDENCE Step 100 (commit d0cb5f93cf3372284f4d68f09642088c952b2a81).
- Active fixture replacement is complete. Original blob remains in Git history; initial parser source files remain potentially influenced under PR #1's historical corpus claim. Clean-room status remains unverified.
- Static comparison only; no tests/typecheck/build/workflow. No corpus accessed.

### Exact next action
At this point, remaining substantive work requires either (a) a full authorized checkout to validate the code, or (b) an explicit decision on whether to retain or replace the potentially influenced initial text parser source files. Continue only with non-executing review and documentation until one of those prerequisites is available. Keep PR #1 Open/Draft, do not rewrite history, keep DTA/vendor gates open, and never write to main.


## 2026-12-06 — session-end development state snapshot

- Working branch: work/basic-text-io. PR #1 remains Open/Draft, unmerged, base main; comparison is diverged, 906 commits ahead / 4 behind. No rebase, merge, force-push, PR-body edit, or main write.
- CI remains disabled_manually; no workflow was enabled or manually dispatched. Current branch has no Vitest/typecheck/build result.
- Active initial text fixture replacement is complete: test/text-input.test.ts is 764 lines / 132 cases, blob e3d4f431854bacc181f8cf809982eb8fcfafb4d9. The original blob remains in history.
- Initial text parser source provenance remains unresolved because PR #1 claims the ReactiveStat corpus informed the implementation. Do not claim clean-room compliance until that conflict is resolved.
- Binary black-box oracle evidence exists for XPORT V5/V8, SAV/ZSAV, and the readxl sample; no vendor-generated files are present. SAS7BDAT and POR have no format-oracle artifact. Stata DTA remains blocked pending official programmer help and version-scope decision.
- Session-end state recorded in CLEAN_ROOM_EVIDENCE Step 101 (commit 6c288cc055365563d10e071c3cb3299ae1f8e07a). All session work is on work/basic-text-io; main is untouched.

### Exact next action
A meaningful next implementation step now requires either a full authorized repository checkout to run tests/typecheck/build, or an explicit decision to replace the potentially influenced initial text parser source files with a fresh implementation derived only from registered standards and documentation. Do not open the quarantined ReactiveStat corpus, do not rewrite Git history, do not enable CI, and keep PR #1 Open/Draft.


## 2026-12-06 — recover handoff and add manual reader fixture set

- Read `main/DEVELOPMENT_HANDOFF.md` and `main/WORKLOG.md`, then read the latest `work/basic-text-io/WORKLOG.md`. The work branch did not contain `DEVELOPMENT_HANDOFF.md`; both likely capitalization variants returned 404. Added a branch-specific `DEVELOPMENT_HANDOFF.md` so future sessions have the required entry point.
- Re-fetched PR #1 after the previous session's interruption. It is Open/Draft, base `main`, head `work/basic-text-io`, current head at the time of inspection `92de53802f424455e2ea9922e347a0f8f7160a8d`, 917 commits, and GitHub reports `mergeable=false`. The PR description still claims the initial implementation was informed by the ReactiveStat CSV corpus.
- Added manual text-reader smoke fixtures under `test/fixtures/manual/`: UTF-8 Japanese CSV, semicolon/decimal-comma CSV, tab-separated TSV with a quoted tab, whitespace table with comments, LF line input with an interior blank line, scan tokens, and an intentional unterminated-quote negative case. Added a README with suggested readers and expected observations. Added their origin/scope to `FIXTURE_PROVENANCE.md`.
- These manual fixtures are not loaded by Vitest and were not executed in this session. They are not vendor-generated binary files. No SAV/ZSAV/POR/XPORT/SAS7BDAT/XLSX vendor fixtures were created. No R/GPL implementation source or quarantined ReactiveStat data was accessed.
- Added `DEVELOPMENT_HANDOFF.md` to the work branch. The manual fixture README's line-ending description was corrected to match the actual LF file content.
- No tests, TypeScript typecheck, build, npm audit, or workflow were run. CI remains recorded as manually disabled; no workflow was enabled or dispatched.
- The user's explicit request to promote to `main` supersedes the previous no-merge instruction as a requested destination. It does not resolve the documented clean-room provenance issue, establish current test/build success, supply vendor files, or make the current diverged PR mergeable. No main write or merge was performed because those release gates remain open and the available GitHub interface does not provide a full checkout for safe rebase/conflict resolution and local validation.

### Exact next action
Obtain a full authorized checkout/runtime (or explicit authorization to enable CI) and resolve the initial text-parser provenance gate by independently replacing/excluding potentially influenced source as needed. Then run typecheck, all tests, build, and fixture smoke tests; acquire permitted vendor-generated binary fixtures; reconcile the 4-commit divergence against current `main`; only then promote the verified branch. Do not claim release readiness before those gates pass.


## 2026-12-06 — package archived binary oracle samples for manual loading

- Downloaded the already-recorded format-oracle artifact 15940122911 from successful run 47537942487 (head commit `46508fa9ba97ce662fd02353c3929c654590b61e`). Extracted the artifact and verified all six binary SHA-256 entries in its `SHA256SUMS.txt` successfully.
- Packaged the independently authored manual text fixtures together with the archived R/public-API oracle files into a user-deliverable archive `rDataIO-test-fixtures.zip` (SHA-256 `b18554a24812251c4de3b548b45e0c019612db6c7817333c5a646b6a1bd6e850`). The archive includes haven 2.5.4-generated XPORT V5/V8 and SAV/ZSAV files, the readxl 1.4.3 sample XLSX, and their archived reference outputs/versions/checksums.
- The binary samples are **not vendor-produced**; they are public-API/R-generated oracle examples. They do not establish SAS/SPSS/Excel vendor interoperability. No SAS7BDAT or SPSS POR binary sample exists in that artifact.
- Rechecked branch comparison after the documentation/fixture commits: `main` HEAD `e62ea47f7e2dd64f8ddc4065529a10467550230f`; `work/basic-text-io` HEAD `7fa968449d9e200e1c636d2d8e575098d0bb1cf5`; status diverged, 921 ahead / 4 behind; PR #1 remains Open/Draft and GitHub reports `mergeable=false`. No push or merge to main was performed.
- Queried push workflow runs for the exact current head `7fa968449d9e200e1c636d2d8e575098d0bb1cf5`: none were returned. No current tests, typecheck, build, or CI result is available.

### Exact next action
Resolve the four-commit divergence with a full authorized Git checkout, resolve the historical text-parser provenance issue, then run the full validation suite and manually load the text and binary sample files. Do not merge or force-update `main` until those steps are complete.


## 2026-12-06 — session closeout after interrupted-work recovery

- Last fully inspected branch head before this closeout update: `3c5649dd023f9ff540e5d0da9a9717658aaed9e7` (Step 103 evidence commit). The final closeout commit SHA is returned by the GitHub update operation and must be re-fetched at the next session start.
- Current `main` HEAD: `e62ea47f7e2dd64f8ddc4065529a10467550230f`. Current work branch is 921 commits ahead and 4 behind; merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`. PR #1 remains Open/Draft; GitHub reports non-mergeable.
- Main handoff and worklog were read. The work branch lacked its own `DEVELOPMENT_HANDOFF.md`; one is now present on the work branch. Main remains unchanged.
- Manual text smoke fixtures are committed under `test/fixtures/manual/`; the fixture provenance manifest and clean-room evidence ledger were updated. A separate downloadable archive combines these with checksum-verified archived XPORT/SAV/ZSAV/XLSX public-API oracle samples.
- No rDataIO tests, typecheck, build, npm audit, or manual reader smoke test was executed. No push workflow run exists for the previously inspected exact head; CI remains manually disabled. Artifact SHA-256 verification passed for all six archived binary samples.
- Clean-room provenance for the initial text parser remains unresolved due to the PR's historical ReactiveStat corpus claim. Binary vendor interoperability is not established; SAS7BDAT and SPSS POR still lack real-file samples. Stata DTA remains blocked.
- The user's explicit destination change to `main` is acknowledged. Promotion is still blocked by the current branch divergence, lack of a safe rebase/merge environment, absent current code validation, and unresolved provenance/release gates. No force update or merge was attempted.

### Next required action
Use a full authorized checkout or restore a validation workflow, resolve the initial parser provenance issue, run typecheck/tests/build and manual fixture checks, obtain permitted vendor-generated binary samples, then reconcile the four main-only commits and promote through a verified merge. Keep the repository private until those gates are satisfied.


## 2026-12-06 — VAX D conversion boundary regression coverage

- Re-read the current work-branch handoff, work log, SAV decoder, SAV tests/specification, source register, and clean-room policy before continuing. The recorded VAX D implementation was checked against the already-approved USGS Open-File Report 2005-1424 (VAX D 64-bit format, word ordering, exponent bias 128, zero/dirty-zero and reserved-operand handling) and the registered PSPP system-file description (representation code 3, format-specific special values, and header bias semantics).
- Added a focused SAV integration regression test using five literal VAX byte sequences. The values are exact halfway cases between adjacent IEEE binary64 numbers at 1.0; expected results exercise ties-to-even in both directions and both signs. This avoids relying on the test helper's floating-point encoder for the critical low-fraction bits.
- Changed file: `test/spss-sav.test.ts`; commit `d86caf2581b7b7661452933eeca8aa6de9c9e282`.
- No production decoder code changed: static review found the current significand assembly and power-of-two scaling consistent with the documented VAX D representation. This test documents the project's binary64 conversion behavior; it does not claim SPSS vendor-specific rounding policy beyond the project's defined JavaScript numeric conversion.
- No tests, typecheck, build, or vendor-generated VAX file were run. The regression test is authored but unexecuted. No R/GPL/PSPP/ReadStat implementation source or quarantined corpus was accessed. The source references were existing registered documentation only.
- Remaining: run Vitest/typecheck/build in a real checkout; obtain a permitted VAX SAV fixture or independently reproducible vendor-generated fixture; resolve the quarantined initial text-parser provenance issue before release.

### Exact next action
Continue a static API/security review of the binary readers and test fixture coverage while preserving the clean-room boundary; then obtain a real execution environment for full validation. Do not promote to main until validation and provenance gates pass.


## 2026-12-06 — add synthetic VAX D SAV manual-load fixture

- Constructed a 619-byte complete SAV file independently from the registered public SAV system-file record descriptions and VAX D format description. It contains a little-endian header, VAX D bias, numeric and string variable records, numeric value labels, subtype-3 machine metadata, subtype-4 raw special sentinels, long names, UTF-8 marker, dictionary terminator, and six data rows.
- Fixture: `synthetic-vax-d.sav`; SHA-256 `b51a47e8f826f26945387aa1dc8dff8969c02edcb5092cddb437478644fbf425`. Added to downloadable archive `rDataIO-test-fixtures-v2.zip`; archive SHA-256 `141c58024ff30a304ca571533339fc3178029922655d6c66b4326d0e80a29f17`.
- Independently checked its binary structure with a small format-record walk: header fields, dictionary record order, record dimensions, termination offset, and six row payloads all matched the intended layout. Decoded the six numeric values from the published VAX D formula; expected numeric source values are 1, 1.5, -1.5, 2^-128, 2^126, and 99; group values A–E and NA. The reader's expected output is [1, 1.5, -1.5, 2^-128, 2^126, null] and [A, B, C, D, E, null] because 99 and NA are declared missing.
- Updated `test/fixtures/manual/README.md` and `FIXTURE_PROVENANCE.md` to document the fixture, origin, checksum, and limitations. Documentation commits: `7f8cd5b0346e11ad4bc06d126ed377d913136d1b` and `e5fbeae7de47aa2ee24e5e039946195f6dbaa6f0`.
- This is synthetic, not IBM SPSS-produced; it has not been read by `readSpssSav()` in this session. The structural checker is not the project reader. No vendor interoperability or test pass is claimed. No prohibited source or corpus was consulted.

### Exact next action
Perform further static review of binary readers and fixture manifests, then obtain an execution-capable checkout to run the complete test/typecheck/build suite and load the synthetic VAX SAV file. Do not promote while tests or clean-room provenance gates remain open.


## 2026-12-06 — quarantine legacy text parser from active package

- The unresolved PR #1 statement that the initial text parser was informed by the ReactiveStat CSV corpus prevented a defensible clean-room release. Rather than certify or reuse the affected implementation, moved its source, initial entry point/types, initial tests, and initial specification into `quarantine/legacy-text-input/` as archival `.txt` records: `src/delimited.ts`, `src/encoding.ts`, `src/lines.ts`, `src/scan.ts`, `src/index.ts`, `src/types.ts`, `test/text-input.test.ts`, and `specs/text-input.md`. Original Git history is preserved; no rewrite was performed.
- Recreated `src/types.ts` as a minimal independent shared binary result type module and `src/index.ts` as a binary-only public entry point. Binary readers remain under `src/`; text parser modules are no longer compiled or exported. The quarantined text tests are renamed `.txt` and are not discovered by Vitest.
- Rewrote README to accurately describe the active binary-only package, changed package description, updated ROADMAP to defer text input until a fresh independent implementation, and documented the mitigation in CLEAN_ROOM.md.
- This is an explicit scope reduction to protect provenance; it is not a clean-room rewrite of the text APIs. The private temporary repository still contains archival text in quarantine and Git history; do not publish or copy those records into rStats.js. A future text implementation must start from registered documentation and standards without consulting the quarantined source/spec/tests.
- No test, typecheck, build, npm audit, or GitHub Actions workflow was run. The new shared types and entry point have not been compiled. No R/GPL/PSPP/ReadStat source or quarantined ReactiveStat corpus was opened. Only the previously known potentially influenced text implementation/spec/test files were moved as inert text records.
- Main remains unchanged. PR #1 remains Open/Draft; promotion is not authorized by the current repository release gates until the active binary tree is validated and the PR history/description is reconciled. Vendor real-file gaps remain.

### Exact next action
Audit the active binary tree for unresolved imports and type references to the removed text modules, update the handoff and documentation, then run typecheck/tests/build in an execution-capable environment. Do not claim completion or promote until those commands pass and the active binary scope has been reviewed.


## 2026-12-06 — audit binary-only active dependency graph

- Inspected imports for all active source modules and binary test files after the text quarantine. No active source or test imports `delimited.js`, `encoding.js`, `lines.js`, or `scan.js`; all binary reader modules import only the shared binary primitives, the replacement binary `types.ts`, and binary compression/number helpers.
- Added `test/public-api.test.ts` to verify that the new binary-only `src/index.ts` exports the active reader functions and shared primitives. Commit `3dc547949f917056ae0aab608715a45fe77b1e93`.
- This is a static dependency/import audit only. The public API test has not been executed; typecheck/build have not been run. No local repository checkout/runtime is available through the current GitHub content interface.
- No main write, PR merge, or workflow dispatch. No prohibited implementation source or quarantined corpus accessed.

### Exact next action
Obtain a full authorized checkout or execution environment and run `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`; fix any failures before promotion.


## 2026-12-06 — verify expanded fixture archive and normalize roadmap

- Re-opened `rDataIO-test-fixtures-v2.zip` and verified all six original R/public-API oracle binary checksums (XPORT V5/V8, SAV none/byte/ZSAV, XLSX) plus the new synthetic VAX D SAV checksum. All seven checks passed.
- New VAX SAV fixture SHA-256: `b51a47e8f826f26945387aa1dc8dff8969c02edcb5092cddb437478644fbf425`. Archive SHA-256: `141c58024ff30a304ca571533339fc3178029922655d6c66b4326d0e80a29f17`.
- Corrected literal escaped newline sequences in `ROADMAP.md` and labelled Phase 0/1 as historical quarantined text work, not active package functionality. Commit `f5612e89a8798fd54d87c495d3ed565e8eb63677`.
- Checksum verification and Markdown text review only; no project parser test, typecheck, build, or vendor interoperability test was run.

### Exact next action
Review binary reader format-specific limits and public API exports; then execute the active suite in a full checkout. Do not merge while the current active tree remains uncompiled/unexecuted.


## 2026-12-06 — synchronize main handoff records; merge conflict remains

- As explicitly requested by the user to prepare promotion, copied the current work-branch `DEVELOPMENT_HANDOFF.md` and `WORKLOG.md` to `main` so both branches carry the same handoff state. Main documentation commits: handoff `ce843ac5b2ecb93226f0b01e30f8476131bd0920`, work log `03c0570b08b854319503cc11e832c202234c5f34`.
- Rechecked refs afterward: main/work files are byte-identical for those two paths, but GitHub still reports the PR non-mergeable. The branch history remains diverged (work branch 963 commits ahead, main 6 commits ahead/behind as reported by compare; common merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`). No source code was promoted to main and no merge was attempted.
- The documentation sync did not remove the need for a proper merge/rebase operation. A full Git checkout is still required to reconcile the add/add history safely. No force push or history rewrite.


## 2026-12-06 — clarify third-party notices after text quarantine

- Added an explicit section to `THIRD_PARTY_NOTICES.md` stating that the legacy text parser and initial text tests/spec are excluded from the active binary-only package and preserved only as inert quarantine records. It clarifies that the ReadStat MIT notices apply only to the exact binary files enumerated below and that quarantined records must not be integrated into an MIT release.
- Third-party notice commit on work branch: `c7ace0ab2c3bf8d14fce67d57baab83bfa4cbac2`.
- No source code or license text changed. No test, typecheck, build, or npm audit run.


## 2026-12-06 — extend manual fixture archive to SAS7BDAT and SPSS POR

- Added two more synthetic binary files to `rDataIO-test-fixtures-v3.zip`: a 9,216-byte 32-bit little-endian uncompressed SAS7BDAT sample and a 559-byte SPSS Portable sample. They were generated from the project's own independently authored in-memory test builders, not vendor applications.
- SAS7BDAT SHA-256: `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd`; POR SHA-256: `392bb6dcb1e4037b5a10b2334f20e3289628353c8e6e3e05f069bfdeaab8d0b9`; archive SHA-256: `41cd804f4379d545ba23c5486084c83db6f5cd01353cf184f950b30df08b8092`.
- Rechecked the six original R/public-API oracle checksums plus all three synthetic SAV/SAS7BDAT/POR file checksums; all nine passed. This validates archive integrity only, not reader compatibility.
- Updated `test/fixtures/manual/README.md` and `FIXTURE_PROVENANCE.md` to document expected observations, origins, and limitations.
- No production code changed; no parser, typecheck, build, or vendor interoperability test was run. The synthetic files have not been loaded by the production readers in this session.


## 2026-12-06 — v3 fixture integrity and PR mergeability recheck

- Expanded fixture archive: `rDataIO-test-fixtures-v3.zip`, SHA-256 `41cd804f4379d545ba23c5486084c83db6f5cd01353cf184f950b30df08b8092`. It contains six archived R/public-API oracle files, manual text fixtures, and synthetic VAX D SAV, SAS7BDAT, and SPSS POR binary files. All nine binary SHA-256 checks passed.
- Additional structural sanity checks passed for the synthetic SAS7BDAT header/page/data offsets and POR 464-byte header/translation/signature/version fields. These checks do not invoke the TypeScript readers.
- Updated the work/main `DEVELOPMENT_HANDOFF.md` identically with current scope and gates.
- Rechecked PR #1: Open/Draft, GitHub `mergeable=true`, head `3fb69dc5e309408c49e79c3ceae2b28fc2fb5441` before this handoff update. Branch comparison: divergent, work 972 ahead / main 9 behind, merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`. No code merge to main.
- No current-head Actions runs/statuses. A private git clone attempt in the execution container failed because github.com DNS was unavailable; no local checkout exists. No npm install, typecheck, Vitest, build, or manual reader execution was possible.


### Exact next action after 2026-12-06 session

The branch is prepared for a normal PR merge (`mergeable=true` at the last check), but **must not be merged yet** because the active binary-only tree has not been compiled or tested after the quarantine/API changes. Obtain an execution-capable full checkout or restore repository Actions, then run in order: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and manual reader loads for every fixture in `rDataIO-test-fixtures-v3.zip`. Fix any failures and update the fixture/test evidence. Then obtain vendor-generated samples where feasible, review licensing/provenance, mark PR #1 ready, and merge it to `main` using the normal PR merge flow. Do not bypass failed/missing validation, force-push, or claim completion until these gates are met.


## 2026-12-06 — CI restoration and exact-head validation trigger

- The repository owner confirmed that GitHub Actions has been re-enabled. The current PR #1 head at session start is `40377276ea71c09129179a6cb69943318fec8f18`; the PR remains Open/Draft and GitHub reports `mergeable=true`.
- Queried push and pull_request workflow runs for that exact SHA and the combined commit status; GitHub returned no runs and no statuses. Re-enabling Actions does not retroactively create a run for an existing commit, so a new documentation-only push is being made to `work/basic-text-io` to trigger the CI workflow on the current tree.
- The CI workflow is configured to run `npm ci`, typecheck, Vitest, build, and archived R-oracle checksum verification. It also has a push-only step that may commit a changed lockfile back to this development branch; any resulting bot commit must be treated as the new exact HEAD and revalidated.
- No test result is claimed yet. Main remains untouched by this trigger. Do not merge until the exact post-trigger HEAD has green checks and remaining provenance/vendor gates have been reviewed.


## 2026-12-06 — install PR CI workflow on the base branch

- The repository Actions workflow metadata reports .github/workflows/ci.yml as active, but no runs or statuses appeared for the work-branch head after Actions was re-enabled and a new push was made. Inspection of the PR diff showed the workflow file existed only on the PR branch, not on main; GitHub therefore had no base-branch PR workflow definition to execute.
- Added a minimal PR-only CI workflow to main (commit 182390d0216a4840148e5f3463094b5a790edc40) and aligned the work-branch copy. It runs Node 22, npm ci, typecheck, all Vitest tests, build, and the nine archived R-oracle checksum manifests. Permissions are read-only; it does not push commits or mutate the lockfile.
- This main commit changes only the CI workflow; no application source was promoted. A subsequent work-branch documentation commit is required to generate a PR synchronize event and trigger the workflow using the base-branch definition.
- No validation result is available yet. Inspect the exact run/head after the synchronize event; do not merge on workflow activation alone.


## 2026-12-06 — CI workflow activated on main; trigger still pending

- User confirmed GitHub Actions was re-enabled. Workflow metadata for .github/workflows/ci.yml reports state active.
- Added the read-only PR validation workflow to main (initial commit 182390d0216a4840148e5f3463094b5a790edc40; trigger update 9855c35b92e21d3d9ce6c090e3e133384e0a4dd8) and aligned the work-branch workflow (latest workflow commit 72da116ba6f369ffd06f12bbd9b160ffd060911f). The workflow runs npm ci, typecheck, Vitest, build, and all nine R-oracle checksum manifests. It runs for PR opened/synchronize/reopened/edited events and uses read-only contents permission.
- Updated PR #1 description to record that validation is pending. PR remains Draft. The exact latest work head at this checkpoint is 72da116ba6f369ffd06f12bbd9b160ffd060911f.
- Queried push and pull_request runs and combined status for the latest head after the base workflow was installed and the PR metadata was edited. GitHub returned no runs and no statuses. The connector exposes only GET for workflow resources and no dispatch/enable action. No test/typecheck/build success is claimed.
- Static review continued for the binary entry point, shared types, BinaryReader bounds checks, SAS7BDAT row/page limits, SAV row/data limits, POR file/cell limits, XLSX ZIP entry/expanded-size limits, and CRC verification. This was inspection only; it does not substitute for execution and did not change reader code.
- Main contains only CI workflow changes from this session; no application source or tests have been promoted. PR mergeability currently reports false after branch divergence increased; do not merge or force-update.

### Exact next action
Obtain a normal user-originated push to work/basic-text-io (or dispatch the CI workflow from GitHub Actions UI) so the base-branch PR workflow runs. Inspect the resulting run for the exact head SHA, fix failures, and repeat until install/typecheck/tests/build/checksums pass. Then manually load the archived fixtures and resolve the main/work divergence and provenance/vendor gates before considering merge.
\n

## 2026-12-06 — fix TypeScript narrowing failure and rerun CI

- User supplied the failed CI output: `npm run typecheck` reported TS18048 at `test/spss-sav.test.ts:457-458`, because `boundary.columns.long_score` is optional in the public result type.
- Updated the VAX D exponent-boundary regression test to capture the column, explicitly throw if it is absent, and only then index it. This preserves the test's runtime intent and makes the type narrowing explicit.
- Fix commit: `4a2265bebc80d44987ef091b715294e82076a900`. The new exact PR head matches this commit.
- GitHub Actions run `47573371974` was created for this exact head. Dependency installation succeeded; Typecheck was in progress at the last inspection. Vitest, build, and archived R-oracle checksum verification were still pending. No overall success is claimed until the run completes.
- No R/GPL implementation source or quarantined text-parser material was accessed. No changes were made to main or to binary reader implementation.
\n

## 2026-12-06 — first full test run exposed fixture and reader failures

- CI run `47573371974` on commit `4a2265bebc80d44987ef091b715294e82076a900`: `npm ci` succeeded and `npm run typecheck` succeeded after the VAX D test narrowing fix. `npm test` failed with 12 test failures; build and checksum steps were skipped.
- Failure groups from the job log:
  - SAS7BDAT: 5 failures in the synthetic 32/64-bit fixture readers and configured row/page limit tests (signature, byte-order/header sizing, and row-limit expectations).
  - SPSS POR: 4 failures in synthetic portable fixtures (portable signature decoding and row-limit expectation).
  - SPSS SAV: 2 failures in malformed multiple-response error precedence and very-long-string nominal case-width fixture.
  - XLSX: 1 failure because the CRC test mutated a byte near the archive trailer rather than an entry payload.
- Corrected the XLSX CRC regression test in commit `64fb98b8133b01c43bb968e7917ad4919ad666a0`: it now locates the first local-entry payload and corrupts that byte, asserting a CRC-32 mismatch. This is a test-fixture correction, not evidence that the XLSX parser passed.
- The GitHub Actions run was for code commit `4a2265b...`; it is not a validation of the later CRC test correction. No subsequent CI run was returned for the new head at the time of this entry.
- Next: inspect each failing synthetic fixture against the format contracts and correct fixture construction or parser behavior as appropriate; do not weaken assertions to silence failures. Re-run CI on the latest head. No R/GPL implementation source or quarantined text-parser material was accessed.
\n

## 2026-12-06 — correct SPSS POR synthetic translation-table fixture

- Further review of the POR failure showed the synthetic fixture's 256-byte translation table contained literal CR/LF byte values at indexes 10 and 13. The POR cursor treats CR/LF as physical record separators, so the fixture corrupted its own translation table before the signature check.
- Updated the test-only reverse table to map those two unused control indexes to non-separator bytes. The encoded printable characters and test assertions remain unchanged.
- Commit: `d5bc5f2ca6329bfe1a31770a72c097338eaea93e`. Not yet validated by a subsequent CI run.
- The prior XLSX CRC fixture correction is in `64fb98b8133b01c43bb968e7917ad4919ad666a0`; it too remains unvalidated by a later run.
- Remaining SAS7BDAT and SAV failures still require root-cause investigation. No parser assertions have been weakened; no R/GPL source or quarantined text corpus was accessed.


## 2026-12-06 — fix synthetic fixture construction and SAV width parsing

- Re-read the failing CI job log for run `47573371974` (merge ref `63b9c2e7a1a1847af492e76740732915395c2a36`). The failure set was 12/95 tests; `npm ci` and `npm run typecheck` passed. The log confirmed:
  - SAS7BDAT fixtures wrote into the underlying ArrayBuffer at offsets relative to zero even when the target was a page subarray. Updated every test helper DataView to include `byteOffset` and `byteLength`.
  - SPSS POR fixture had incorrectly built a transformed ASCII table rather than encoding bytes as portable-table indices. Rebuilt the synthetic table as byte-index -> portable-codepoint and encode values with their table index; reserved CR/LF table positions are remapped to avoid line-separator collisions.
  - SAV very-long-string width parsing used a regex that matched literal backslash sequences instead of actual tab/NUL separators. Corrected the parser to split on tab and NUL, restoring the `vlong=300\0` extension record. This is a production parser fix.
  - SAV malformed counted-value test data had a complete 3-byte field followed by a malformed separator; changed the fixture to contain only two bytes after a declared length of three, so it specifically exercises truncation.
  - XLSX CRC test corrupted the first ZIP entry, which the workbook reader does not need to open. Changed it to locate and corrupt `xl/workbook.xml`, which is read, so CRC validation is exercised.
- Changes were made in commits `3f8fb6790469fcd847ffd518acdacada2495b9bf` (SAS fixture), `b7531b5e96166ebd432558cccbd9991b17e49c83` (POR fixture), `e8f820c5b3c8f66578f4e7e4e08a627d0f00158c` (SAV malformed fixture), `99457ce8ab87112bca58346a92f8b0cb2578909d` (SAV parser), and `12a8b19240f7778c9554bacf334351a7fdd0d084` (XLSX CRC test).
- These changes have not yet been run through a new CI job. Do not claim tests pass. Next action: trigger CI on the exact latest head and inspect typecheck/test/build/checksum outcomes; then continue fixing any failures without weakening assertions.
- No R/GPL package source or quarantined text parser/corpus was accessed. Main has not received application or test changes.


## 2026-12-06 — distinguish successful format-oracle run from pending PR CI

- Rechecked recent Actions runs. Run `47573927447` on commit `99457ce8ab87112bca58346a92f8b0cb2578909d` succeeded, but its workflow is `.github/workflows/format-oracle.yml` (Statistical format black-box oracle), not the main PR CI workflow. It successfully built the browser library and completed XPORT V5/V8, SAV/ZSAV, and XLSX public-API oracle comparisons. It does not execute the Vitest suite or validate the later XLSX CRC-test commit `12a8b19...`.
- The PR CI workflow still has only the failed run `47573371974` for the earlier merge ref. No run exists for the current work head `9e2a60c6e80b24cb7826a2e4f051eb97f5494a65`; editing PR metadata through the GitHub API did not produce a synchronize event.
- A normal user-originated GitHub Web UI commit to `work/basic-text-io` is still required to trigger the base-branch PR CI workflow. Do not mistake the green format-oracle workflow for a green full CI run.


## 2026-12-06 — user-triggered CI run and XLSX test type correction

- The user made a normal GitHub Web UI commit. Exact tested work head: `370daf6df932a916b0b29043f92d27bc16ff36b2`; push-triggered CI run: `47575493493`.
- `npm ci` passed. Typecheck failed only at `test/xlsx.test.ts:249`: TS2532, because the CRC corruption test's indexed byte was considered possibly undefined under strict indexed access. Vitest, build, and archive checksum verification were skipped.
- Updated the byte mutation to `corrupted[payloadOffset] = corrupted[payloadOffset]! ^ 0xff;`. This is a test-only type-narrowing correction; it does not weaken the CRC assertion or alter production code.
- Fix commit: `e008fed604dd6722bf1d65cdf1022ec7d6e37447`. No Actions run has yet been verified for this new commit. Do not infer success.
- No R/GPL implementation source or quarantined legacy corpus was accessed. Main remains untouched; PR #1 remains Open/Draft.
- Exact next action: obtain one user-originated push to `work/basic-text-io` to trigger CI for the fix commit, then inspect the exact-head run through typecheck, tests, build, and all archived checksum checks. Continue fixing genuine failures without weakening tests.


## 2026-12-06 — all automated CI gates green

- Exact tested HEAD before this log entry: `0d7f0a8112c3d80e11775622fc31cf6b0fbe7e3b`.
- GitHub Actions CI run `47576019303` (run 902) completed successfully. Every step passed: checkout/setup, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and archived R-oracle checksum verification.
- Vitest result: 11 test files passed; 95 tests passed; 0 failures.
- Root-cause fixes in the preceding commits:
  - POR test fixture now encodes each portable character through the reverse translation table; vanity file-label bytes are plain ASCII and space-padded; label fixture uses the intended base-30 key; overflow exponent uses valid base-30 digits.
  - SAV long-string width parser uses a decimal-digit matcher; test extension data terminates with an actual NUL byte rather than a literal backslash-zero sequence.
  - TypeScript narrowing for XLSX CRC mutation and prior fixture corrections remain validated by this full run.
- Clean-room boundary maintained: no R/GPL implementation source or quarantined legacy text-parser material was accessed. All changes were confined to `work/basic-text-io`; no application code was promoted to main.
- The docs update itself creates a new branch HEAD and therefore requires another exact-head CI check. Do not claim this documentation commit is validated until its CI run completes.
- Remaining non-CI release gates: manual loading of every archived fixture, vendor-generated interoperability samples where feasible, licensing/provenance review, and reconciliation of divergent main/work histories. PR #1 remains Open/Draft; do not merge without explicit authorization.


## 2026-12-06 — SAS7BDAT/SAV oracle expansion, 98-test CI, and branch reconciliation

- Full CI: run `47577689015` (#946), exact HEAD `7b5021508cbb4ece94779b178f3c2fd50dd7ed46`, success. Steps passed: `npm ci`, typecheck, 11 Vitest files / 98 tests, build, and all nine archived R-oracle checksum manifests.
- Format oracle: run `47577680155` (#65), workflow SHA `f1a185d87f6ad2e0974b89fab175442e55c08d2b`, success. It compared SAS7BDAT (haven 2.6.0 public API, 4 × 3), XPORT V5/V8, SPSS SAV/ZSAV, an external Curtin SPSS tutorial sample (10 × 7), and XLSX (readxl, 71 × 2).
- External sample: downloaded only in the ephemeral runner; not committed or uploaded. SHA-256 pinned and verified: `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`. Its exact SPSS version and redistribution license are unstated; do not describe it as IBM-certified.
- Oracle artifact `15956542598`, digest `0343fef2879cc4c3dbfeb2ef6b650efb11d9d85daa36355a540a1c9654a252df`; downloaded and `SHA256SUMS.txt` verified. Contains SAS7BDAT and expected TSV, XPT V5/V8, SAV/ZSAV, XLSX; external Curtin sample is not in the artifact.
- SAS7BDAT fixes: metadata subheaders carrying the pointer data flag are still parsed as metadata; flagged metadata pointers are not mistaken for row payloads; mixed-page capacity is capped at the remaining header-declared observations. Actual haven-generated SAS7BDAT now passes.
- SPSS SAV fix: preserve original case for both short and long variable names; added unit regressions. External sample validates 10 rows × 7 columns.
- Failure/fix history: run `47576601694` exposed R library permissions, fixed with runner-owned `R_LIBS_USER`; run `47576813592` exposed metadata pointer handling; run `47576906885` exposed mixed-page capacity vs total row count; initial Curtin URL host was corrected and curl timeout bounded; SPSS name-case fix and unit test corrected a test's user-missing sentinel. No test was weakened to hide a parser defect.
- Source boundary: the only additional implementation-source consultation was the already approved MIT ReadStat file `src/sas/readstat_sas7bdat_read.c` at pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. No R/GPL source, PSPP implementation source, or quarantined legacy text parser/corpus was accessed.
- Branch reconciliation: work-branch merge commit `63a4cf672ffd9ea141f4c8bfb077e6193aa9b262` adds main as second parent with the work tree preserved; compare behind=0, PR #1 mergeable=true. PR remains Open/Draft; main was not modified.
- Historical manual binary fixture archive was not located in repository releases, Library, or prior conversation records. `test/fixtures/manual/README.md` now labels its binary descriptions unavailable; no manual archive load is claimed.
- Still open: vendor-produced/authorized samples for SAS7BDAT, SAV/ZSAV, POR and XLSX; SPSS POR translation-table validation; SAS uncommon pages/encodings/special missing values; XLSX vendor workbooks and broader OOXML; Stata DTA official programmer spec and 120/121 scope decision; final integration/release review. Do not merge PR #1 without explicit authorization.


## 2026-12-06 — manual binary fixture replay and 102-test CI

- Exact work HEAD validated by CI run `47578616469` (#988): `bb647af3b3e7a60bcf91c067b503ebece474e578`; `npm ci`, typecheck, 11 test files / 102 tests, build, and archived checksum verification all passed.
- Added file-like replay tests using the browser `File.arrayBuffer()` path, without adding Node-only test dependencies:
  - SAS7BDAT: 9,216 bytes; SHA-256 `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd`; matches the historical manual-archive checksum exactly and loads as `score=[12.5,-3.25]`.
  - SPSS POR: 559 bytes; current reconstructed SHA-256 `fed4cb843c0a9ea54b6af7c2c98eac3a1390688e4bc704d09084edd8ddc77b4a`; loads and validates numeric values, variable label and value labels. It does not match the historical archive checksum `392bb6...`.
  - VAX D SAV: 619 bytes; current reconstructed SHA-256 `133f15745ff441edde6ba20215cbbf4993982612ffbc7c94d8aa5b7f056ba369`; loads six rows, VAX D metadata, numeric/string missing values. It does not match the historical archive checksum `b51a47...`.
- The original ZIP archive remains unavailable. The exact SAS7BDAT payload is reproduced byte-for-byte; POR and VAX D are newly reconstructed equivalent payloads, not byte-identical historical files. No claim that the original ZIP was downloaded or loaded.
- No R/GPL source or additional third-party implementation source was accessed in this step. Fixture builders are project-authored and synthetic.


## 2026-12-06 — Microsoft-distributed XLSX sample and Stata specification gate

- Format-oracle run `47578979694` (#68), workflow SHA `020b6c3beb5f39af6524fc0ac0222caf48f9926b`, passed all steps:
  - SAS7BDAT via haven 2.6.0: 4 × 3.
  - XPORT V5/V8 and SAV/ZSAV via haven public APIs.
  - Curtin SPSS tutorial sample: 10 × 7; SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`.
  - readxl `datasets.xlsx`: 71 × 2.
  - Microsoft-distributed Financial Sample workbook: 700 × 16; SHA-256 pinned and verified: `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196` (83,418 bytes). The workbook is downloaded only to the ephemeral runner, not committed or uploaded.
- Oracle artifact `15956699759`, digest `cc4aeefa08db5ab0d304369ac850d86a07d89d9b7bab0a6a7feb3699ffd0fb16`; downloaded and `SHA256SUMS.txt` independently verified. The artifact contains the generated SAS7BDAT, XPT V5/V8, SAV/ZSAV, and readxl XLSX fixtures; neither external workbook/sample is redistributed in the artifact.
- Full CI run `47579027872` (#1012), exact HEAD `9b45fe5246fd56bd90267863ba3714bb7e8ff8be`, passed: 11 test files / 102 tests, typecheck, build, and archived checksums. R black-box compatibility workflow `47579027931` (#72) also succeeded.
- Stata DTA remains blocked for a documented reason: StataCorp's public PDF `File formats .dta` explicitly says the installed `help dta` file contains all programmer details for the up-to-date format. The official PDF is now registered as `STATA-DTA-HELP-001`; do not implement DTA 120/121 from third-party code or inference. Obtain the official help file from a licensed installation and confirm target releases first.
- No R/GPL or third-party implementation source was consulted in this step. Microsoft and Curtin binaries are fetched only for black-box validation and are not redistributed.


## 2026-12-06 — SAS-distributed real-file oracle and vendor sample availability

- Format-oracle run `47579568204` (#71) passed all steps, including the pinned SAS-distributed binary:
  - haven-generated SAS7BDAT: 4 × 3.
  - SAS Software GitHub sample `Sample_Data_18.sas7bdat`: 15 × 3; parser reports 64-bit, little-endian, uncompressed.
  - XPORT V5/V8, SPSS SAV/ZSAV, Curtin SPSS sample (10 × 7), readxl workbook (71 × 2), Microsoft Financial Sample (700 × 16).
- SAS sample source: SAS Software repository `sassoftware/sas-visualanalytics-thirdpartyvisualizations`, pinned commit `b53046682b4e17890aa02e1bfb9a9f690454f44f`, blob `9cb7fa0c4d9a81a9862651d21b270858a40ff2ba`, repository Apache-2.0. Downloaded only to the ephemeral runner; SHA-256 pinned/verified: `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`. Not committed or uploaded.
- Oracle artifact `15957995812`, digest `7a55bb468999df18aba849a9b599f8b3398be0935be5ad093ffee177c872d71d`, downloaded; `SHA256SUMS.txt` independently verified. The artifact contains the haven-generated fixtures but not the SAS/Curtin/Microsoft external samples.
- Full CI run `47579711381` (#1038) passed on exact head `0a26a5a53e4c22fd854bfed200b716036f2a3c6f`: 11 test files / 102 tests, typecheck, build, and all nine archived checksum manifests. R compatibility probe `47579711370` (#75) also passed.
- IBM SPSS official sample-file docs (registered as `IBM-SPSS-SAMPLE-001`) state that sample files are installed under the product's Samples directory; the public documentation page provides descriptions but no direct binary downloads, and does not list a POR sample. No IBM sample binary was obtained; the Curtin sample remains the only external SAV sample.
- No R/GPL implementation source or third-party implementation code was read in this step. Only public vendor documentation and binary sample data were used.


## Step 122 — 2026-12-06 structured binary errors and shared result model

- Starting validated base: work branch CI run `47580264387`, exact HEAD `4124cd9969be75b515f6365952569a62f0ca808f`; install, TypeScript typecheck, Vitest, build, and archived R-oracle checksum verification all passed.
- Completed the shared binary import result model across the active reader return types: common DataFrame shape, typed `ImportResult<Metadata>`, and reusable variable/diagnostic metadata. Exported the common metadata types from the public entry point; Roadmap Phase 2A shared-result item is now complete.
- Added project-authored `src/errors.ts`: `BinaryFormatSyntaxError` extends `SyntaxError`; `BinaryFormatRangeError` extends `RangeError`; both expose stable format/code plus optional offset, section, one-based record, and variable fields. Added `isBinaryFormatError` and public exports. Constructor validation rejects invalid offsets/record numbers.
- Migrated selected SAS XPORT V5/V8 record-header, integer-field, ambiguous-row-count, file-length, row/cell-limit, and padding failures to structured errors while preserving native `SyntaxError`/`RangeError` compatibility. Added focused unit tests for error class compatibility, field validation, XPORT V5/V8 record locations, and resource-limit context.
- Updated `specs/binary-reader.md`, README, and ROADMAP. The structured-error roadmap item remains open because SAS7BDAT, SPSS POR/SAV, XLSX, and shared compression paths have not yet been migrated.
- Clean-room evidence: error types, codes, and tests were independently authored from the project API requirements. No R/GPL source, third-party parser implementation, or quarantined legacy text-input material was accessed.
- New commits: `227528a` (error model), `149a360` (public exports), `3401f70` (error tests), `fa5c815` (XPORT V5), `fa13dc7` (XPORT V8), `522be2e` / `c525dda` (reader tests). Documentation commits are recorded by their resulting SHAs in the Git history.
- CI status for the new Step 122 changes: pending a fresh user-originated push/synchronize event. Do not infer typecheck, test, or build success from static review. Keep PR #1 Open/Draft and main untouched.
- Next: inspect the exact latest branch head and CI; fix any failures without weakening assertions. Then migrate structured error context to SAS7BDAT, SPSS POR/SAV, XLSX, and compression modules, with exact offsets/sections only where known.


### Step 122 CI diagnosis — exact-optional metadata typing

- First user-triggered CI for the Step 122 code/docs, run `47580801120`, tested exact HEAD `4adf71bc5defe18c095161cb377e48db78216369`. Dependency installation passed; typecheck failed only in `src/errors.ts` because class properties declared optional were assigned `number | undefined` / `string | undefined` under `exactOptionalPropertyTypes`.
- Corrected class metadata fields to explicit `T | undefined` properties and widened the optional context interface members to `?: T | undefined`, preserving optional call-site fields while satisfying exact-optional typing. Fix commits: `d103d597`, `433f089d`.
- This is a type declaration correction only; parser behavior and test assertions are unchanged. The corrected current head has not yet been run through CI. Tests/build/checksum remain unverified for the Step 122 changes.
- Exact next action remains a fresh user-originated push/synchronize event, followed by inspection of the exact tested SHA.


## Step 123 — 2026-12-06 structured error adoption across binary readers

- Validated starting base: exact work HEAD `f90a3d80ac23528de0eed28be4970c8f1b722242`; CI run `47580942922` (#1108) passed typecheck, all tests, build, and archived R-oracle checksum verification. The earlier exact-optional typing issue was fixed without changing parser behavior.
- Extended structured errors into SAS7BDAT (signature, byte-order marker, header dimensions, page-count/truncation limits, text references, pointers), SPSS POR (signature and input/row/cell limits), SPSS SAV (header truncation, signature, compression code, cell limits), and XLSX (bounded ranges, missing ZIP end record, central-directory signature, ZIP-entry limit). SAS XPORT V5/V8 remain migrated for selected record, integer-field, padding, row/cell-limit paths.
- Added format-specific tests asserting stable format/code/offset/section/record context and preserving native `SyntaxError` / `RangeError` compatibility. The structured error constructors also validate offsets and one-based record numbers.
- Exact current HEAD `706702f911e524d769a344f082bea2ca81f0074a` passed CI run `47581249972` (#1124): Node 22 dependency install, TypeScript typecheck, 12 test files / 116 tests, build, and archived R-oracle checksum verification all passed. Push run `47581245148` also passed.
- The structured-error roadmap item remains open: not every parser throw path is converted, and SAS/SPSS compression helper errors are not yet annotated with source-file context. Do not claim complete migration.
- Clean-room: only independently authored error API code, tests, and the repository's already registered format requirements were used. No new R/GPL source, third-party parser implementation, or quarantined legacy corpus was accessed.
- Next: inspect remaining native throws and migrate shared compression paths where reliable file offsets/sections can be supplied by callers; then audit each public reader's error-code stability and malformed-input coverage. Keep PR #1 Open/Draft and do not merge.


## Step 124 — 2026-12-06 structured errors in compression helpers

- Validated starting point: exact HEAD `83106245293a0ac40830341948832c2a262b7b1c`, CI run `47581378743` (#1131) passed before compression changes.
- SAS RLE/RDC helpers now use structured RangeError/SyntaxError subclasses for truncated compressed input, output overflow/length mismatch, reserved RLE commands, invalid RDC back-references, and output-allocation limits. Error fields identify SAS7BDAT, stable codes, input/output offsets where known, and compression sections.
- SPSS SAV/ZSAV helpers now provide structured context for compressed-row truncation, control groups/literals, end markers inside rows, row/output/block limits, ZSAV size mismatch, zlib failures, and selected ZSAV header/trailer bounds. Existing native error compatibility is preserved through subclasses.
- Added tests for SAS reserved-command/truncated-input context and SPSS compressed-literal truncation context.
- Exact current HEAD `cab4096a83c261d1cfbaf8f31e44923d4a51f94f` passed CI run `47581544319` (#1138): Node 22 install, TypeScript typecheck, 12 test files / 118 tests, build, and archived R-oracle checksum verification all passed. Push run `47581542307` also passed.
- Clean-room: only existing approved format requirements and project-authored error design/tests were used. No R/GPL source, third-party parser source, or quarantined legacy text data was accessed.
- Structured-error roadmap gate remains open because many individual parser branches still use native exceptions; a final consistency audit and stable-code inventory remain.
- Next: review public error-code consistency and ensure all structured offsets are relative to the documented input view/substream; migrate the remaining high-value malformed-input paths, then run exact-head CI.


## Step 125 — 2026-12-06 XPORT descriptor diagnostics

- Starting verified base: HEAD `9fe22b62826dd3aa07d5482e62d9819c226a194f`, CI run `47581680048` (#1147) passed before this step.
- Extended structured diagnostics across SAS XPORT V5/V8 NAMESTR validation: unsupported descriptor sizes, empty datasets, column limits, truncated descriptor sections, unsupported variable types, empty/duplicate names, invalid widths/lengths, invalid positions, and V8 label-length limits now report stable codes and descriptor/header offsets. Variable-level failures include the variable name or one-based descriptor index where known.
- Added V5/V8 tests that mutate the first NAMESTR type code and assert format, code, offset, section, record, and variable context.
- Exact current HEAD `5849536e8f5aafbd5485a3774eae21f5d8b3007f` passed CI run `47581849887` (#1154): Node 22 install, typecheck, 12 test files / 120 tests, build, and archived R-oracle checksum verification all passed.
- No test assertions were weakened. Native SyntaxError/RangeError compatibility remains through subclasses.
- Clean-room: changes were independently authored from the already approved project format requirements; no external parser source, R/GPL source, or quarantined legacy corpus was used.
- Structured-error migration remains partial: several parser branches still use native exceptions and require stable-code/offset review. Next prioritize remaining XPORT row-layout/long-label paths and SPSS POR/SAV dictionary and XLSX ZIP64 paths, without inventing source offsets.


## Step 126 — 2026-12-06 SPSS POR token-stream diagnostics

- Validated starting base: exact HEAD `91f39f8a022a818d9dcc922593c129d052fe640e`, CI run `47581980786` (#1160) passed before this step.
- Added a read-only cursor position accessor to the project-authored POR parser and structured diagnostics for invalid base-30 digits/numbers, invalid read lengths, truncated input, overlong numeric tokens, out-of-range integer fields, invalid string lengths, and unexpected end markers in dictionary records. Cursor offsets are relative to the POR token-stream subview after the fixed header/translation table; sections identify token/dictionary context.
- Added a malformed base-30 case-value regression test that asserts format, stable code, section, and native SyntaxError compatibility.
- Exact current HEAD `f0a3213416c26a566d8092aa9a06915ab76eb920` passed CI run `47582061055` (#1164): Node 22 install, TypeScript typecheck, 12 test files / 121 tests, build, and archived R-oracle checksum verification all passed.
- No test assertions were weakened. No new external sources were consulted; the work used existing approved format requirements and independently authored tests.
- Remaining SPSS POR parser branches and all other format error paths still need consistency review. Next prioritize SPSS SAV dictionary/extension records and XLSX ZIP64 central-directory validation.


## Step 127 — 2026-12-06 SPSS SAV dictionary and XLSX ZIP64 diagnostics

- Added source-relative byte offsets and one-based dictionary-record ordinals to parsed SPSS SAV information records. Migrated selected dictionary failures (truncation, unsupported record types, malformed variable/value-label/document records, missing terminator, and machine-info layout/duplication) to native-compatible structured errors with stable codes and section context.
- Extended diagnostics for SAV info subtypes 14, 17, 18, 21, and 22: very-long-string width records, file/variable attributes, long-string value labels, and long-string missing values now report the information-record subtype, source byte offset, and dictionary record number for selected malformed payloads.
- Added structured XLSX ZIP64 diagnostics for extra-field structure, missing/duplicate ZIP64 extra data, ZIP64 EOCD/locator validation, count/size/offset mismatches, unsupported version, split-disk entries, central-directory overlap, and unsafe 64-bit-to-number conversions. Offsets refer to the original input view.
- Added regression tests asserting stable error class, code, offset, section, and dictionary record context for malformed SAV extension records; added ZIP64 EOCD/extra-field structured-error tests. Existing assertions and valid ZIP64 behavior were retained.
- No new external source was consulted. Work used the existing registered SPSS/PKWARE specifications and project-authored tests only; no R/GPL implementation source, third-party parser source, or quarantined legacy text material was accessed.
- Changes are confined to `work/basic-text-io`. The current code/test commits have not yet been validated by a new Actions run. The previous exact-head CI success does not validate these edits; typecheck, tests, build, and checksum verification remain pending.
- Next: obtain a normal user-originated push/synchronize event, inspect CI for the exact resulting HEAD, and fix any failures without weakening tests. Then continue the structured-error consistency audit across remaining SAV and XLSX parser branches.


### Step 127 CI correction and exact-head verification

- First CI on the Step 127 documentation/code snapshot (run `47583974251`, tested head `531241a2780fb2706cd2410fceace3ea2032c668`) failed at typecheck because the dictionary record offset local was referenced but not captured in the parser loop. `npm ci` passed; tests/build/checksum were skipped.
- Added `const recordOffset = offset` before reading each dictionary record in `src/spss-sav.ts` (fix commit `22f085c737bf336f72e59ba035f087f2f01331a1`). No assertion was weakened.
- Exact-head CI run `47584028216` passed on `22f085c737bf336f72e59ba035f087f2f01331a1`: dependency install, TypeScript typecheck, 12 test files / 123 tests, build, and all archived checksum manifests passed.
- Statistical format black-box oracle run `47584028204` was started for the same head; its final result remains pending at this log update. Do not claim oracle success until its completed conclusion is inspected.
- This validates the Step 127 code/test change set at `22f085c...`; subsequent documentation-only commits still require an exact-head CI check. No R/GPL or quarantined legacy source was accessed.


## Step 128 — 2026-12-06 SPSS SAV display and value-label diagnostics

- Extended the SAV raw value-label set model with its source-view offset and one-based dictionary-record ordinal. Invalid value-label associations (unknown/continuation variable index, empty association, mixed variable types) now report stable structured errors at the source value-label record.
- Migrated SPSS SAV variable-display metadata failures: duplicate/malformed subtype 11 records and invalid measurement, alignment, or width values now include stable codes, the offending source offset, subtype section, and dictionary record number.
- Added a regression test for an invalid display measurement code, asserting native SyntaxError compatibility and structured metadata. Existing valid display and value-label behavior tests remain intact.
- Exact-head Push CI `47584224779` and PR CI `47584228172` passed on `eea17b5f10f1db0dfc2adaa2fc314cf7045fdbab`: dependency installation, typecheck, 12 test files / 123 tests, build, and archived checksum verification all green.
- Statistical format oracle run `47584028204` completed successfully on earlier code head `22f085c737bf336f72e59ba035f087f2f01331a1`, covering SAS7BDAT (including SAS-distributed sample), XPORT V5/V8, SAV/ZSAV, external Curtin SAV, and XLSX (including Microsoft Financial Sample) through public APIs. This oracle predates Step 128's diagnostic-only changes; it is not described as exact-head validation.
- No external implementation source or GPL source was consulted; no quarantined legacy text material was accessed. Changes remain on work/basic-text-io; PR #1 remains Open/Draft.


## Step 129 — 2026-12-06 SPSS SAV header/case-data and XLSX local-header diagnostics

- Migrated selected SAV header validation to structured errors: unsupported layout/floating-point representations, VAX layout/compression restrictions, invalid compression bias, no variables, nominal case-size mismatch, extended case-count disagreement/limits, row-width/data-size limits, unaligned uncompressed rows, truncated declared case data, and decoded/header row-count mismatch. Offsets identify the header field, dictionary boundary, or first offending case-data byte where known.
- Migrated XLSX local ZIP header and payload checks: invalid local signature, local/central method/flags mismatch, local name mismatch, duplicate ZIP entries, expanded total-size limits, uncompressed-size mismatch, and CRC-32 mismatch now expose structured errors and source-view offsets.
- Added regression tests for SAV invalid layout and unaligned case data, and XLSX invalid local signature, local/central flag mismatch, and CRC mismatch. No assertions were weakened.
- Exact-head CI run `47584550395` passed on `955d4db87df9472197cae5bc2f24b411c98b0d88`: dependency install, TypeScript typecheck, 12 test files / 125 tests, build, and all archived checksum manifests passed.
- No new external source was consulted. No R/GPL implementation source, third-party parser source, or quarantined legacy text material was accessed. All changes remain on work/basic-text-io; PR #1 remains Open/Draft and main remains without application-code changes.
- Next: continue auditing remaining SAV row-decoding and XLSX decompression/metadata failure paths; use structured offsets only when they are source-relative and defensible.


## Step 130 — 2026-12-06 SPSS SAV row and XLSX deflate diagnostics

- Added source-aware structured context to SPSS SAV very-long-string row-segment truncation. Uncompressed rows report the corresponding original file offset and one-based case number; compressed rows deliberately omit a byte offset because decompressed row bytes do not map to a single source-file position, while retaining section/case context.
- XLSX raw-deflate failures now use structured range/syntax errors. Declared-output overflow, decompressor range failures, and malformed deflate streams report stable codes and the compressed-entry payload start offset; the worksheet/package part name remains in the message.
- Updated the XLSX deflate-overflow regression test to assert the structured error class/code/offset/section.
- Exact-head CI run `47584795707` passed on `f91e81776e301e4960ab9119181f1cb003c84ee1`: install, typecheck, 12 test files / 125 tests, build, and archived checksum verification all passed.
- No new external source was consulted. No R/GPL implementation source, third-party parser source, or quarantined legacy text material was accessed. Changes remain on work/basic-text-io; PR #1 remains Open/Draft.
- Next: audit remaining native error paths in SPSS SAV numeric/string decoding and XLSX OOXML part parsing; retain the distinction between source offsets and decompressed/decoded substream offsets.


## Step 131 — 2026-12-06 SPSS SAV variable-set and multiple-response diagnostics

- Migrated SPSS SAV subtype 5 variable-set validation, subtype 7/19 multiple-response set parsing, subtype 10 extra product information, and subtype 16 extended case-count validation to structured errors. Failures now include stable codes and info-record subtype/dictionary record context; byte-oriented multiple-response grammar errors include precise source-view offsets, while decoded variable-set text reports the enclosing record offset because character positions do not necessarily map to byte positions under multibyte encodings.
- Added regression tests for malformed variable-set lines and truncated multiple-response counted values, asserting error class, stable code, offset, section, and dictionary record ordinal.
- Exact-head CI run `47585035157` passed on `a4569ab0d581aee0dfd87df911fb358316f78528`: dependency install, TypeScript typecheck, 12 test files / 126 tests, build, and archived checksum verification all passed.
- No new external source was consulted. No R/GPL implementation source, third-party parser source, or quarantined legacy text material was accessed. Changes remain on work/basic-text-io; PR #1 remains Open/Draft and main has no application-code changes.
- Next: continue auditing remaining SAV numeric representation/decoding errors and XLSX OOXML part/cell validation; do not invent byte offsets for decoded text positions.

## Step 132 — 2026-12-06 SPSS SAV numeric and XLSX worksheet-cell diagnostics

- SPSS SAV: VAX D reserved operands encountered during uncompressed case-row decoding now raise the native-compatible `BinaryFormatSyntaxError` with stable code `VAX_D_RESERVED_OPERAND`. When the decoder is called from a case row, the error includes the original input-view byte offset, one-based case number, and variable name. Detection of the floating representation still catches reserved patterns without treating them as proof of VAX encoding.
- XLSX: worksheet cell references are now parsed as complete A1 references (column letters plus a positive decimal row). A malformed reference raises `INVALID_CELL_REFERENCE`; a cell whose reference row differs from its containing worksheet row raises `CELL_REFERENCE_ROW_MISMATCH`. No byte offset is claimed because these checks operate on decoded XML text.
- Added regression tests for a reserved VAX D operand (including offset/case/variable context), malformed A1 reference `A0`, and a row mismatch (`row r="1"` with cell `A2`). Existing assertions were not weakened.
- Updated `specs/spss-sav.md` and `specs/xlsx.md` with the new diagnostic contracts.
- Code/test commits: `c4c333a` (XLSX A1 parser), `7d2bb2a` (XLSX tests), `b9e2665` (SAV VAX diagnostics), `a3a23d4` (SAV test), `aec04c4` and `e8403ff` (exact-optional context typing corrections). Specification commits: `d632e9c`, `d8bcda1`.
- CI diagnosis: run `47588161000` and follow-up run `47588213837` failed at typecheck because `decodeSpecialNumber` still declared optional context properties without explicit `| undefined` under `exactOptionalPropertyTypes`. The second declaration was corrected in `e8403ff`. The latest exact-head Actions result for `e8403ff` had not appeared at the time of this entry; do not claim typecheck, tests, build, or checksum success. Runs against earlier commits are not validation of this fix.
- Clean-room boundary: only project-owned TypeScript, tests, and registered project specifications were inspected/modified. No R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed. No new external source was consulted.
- PR #1 remains Open/Draft; all changes are confined to `work/basic-text-io`; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect automatic Actions for the exact current work HEAD after `e8403ff`; diagnose and fix any typecheck/test/build/checksum failure without weakening assertions. Then continue the remaining SPSS SAV numeric decode/error-path audit and XLSX OOXML part/cell validation, preserving source-offset coordinate distinctions.

### Step 132 exact-head validation follow-up

- Corrected both optional SAV decoder context declarations to explicitly allow `undefined` under `exactOptionalPropertyTypes` in commit `e8403ff4cd6c20496e3df628d0e68960c7cfdac4`.
- Exact-head PR CI run `47588281442` (#1280) passed on that code SHA: dependency installation, TypeScript typecheck, all 12 test files / 128 tests, build, and archived R-oracle checksum verification.
- Push CI run `47588275119` (#1279) passed the same steps on the same code SHA.
- Statistical format black-box oracle run `47588275124` (#110) also passed: browser build and public-API comparisons for SAS7BDAT (haven and SAS-distributed sample), XPORT V5/V8, SPSS SAV/ZSAV (including the external Curtin sample), and XLSX (readxl and Microsoft Financial Sample). This is black-box interoperability evidence for the covered samples, not universal vendor/version certification.
- Documentation commits `f2658c4` and `83a557c` each received successful push CI (runs `47588337301` and `47588357943` respectively). The final handoff synchronization commit is `c3cf7b9`; its automatic CI was still running when this note was prepared and must be checked separately.
- Step 132 code is validated. Do not infer that the final handoff-only commit's workflow has passed until its exact-head run is complete.

## Step 133 — 2026-12-06 XLSX ZIP and worksheet value diagnostics

- Migrated encrypted ZIP-entry and unsupported compression-method failures to structured XLSX syntax errors: `ENCRYPTED_ZIP_ENTRY` and `UNSUPPORTED_COMPRESSION_METHOD`. Both identify the central-directory-entry field offset and section.
- Migrated invalid shared-string indexes, invalid boolean cell values, invalid style indexes, and style indexes outside `cellXfs` to structured errors: `INVALID_SHARED_STRING_INDEX`, `INVALID_BOOLEAN_CELL_VALUE`, `INVALID_CELL_STYLE_INDEX`, and `UNKNOWN_CELL_STYLE_INDEX`. These worksheet-cell diagnostics intentionally omit byte offsets because validation occurs after XML decoding.
- Added regression tests for all six conditions. Existing assertions and valid workbook behavior were retained.
- Updated `specs/xlsx.md` with the structured diagnostic contract.
- Implementation/test commits: `15b17de` and `6c5c558`; specification commit: `fde9a84`.
- Exact code/test-head push CI run `47588573354` (#1298) passed: dependency installation, TypeScript typecheck, 12 test files / 130 tests, build, and archived R-oracle checksum verification.
- Specification update push CI run `47588589682` (#1300) and exact-head PR CI run `47588593856` (#1301) both passed all required steps.
- Clean-room boundary: only project-owned XLSX implementation, tests, and registered project specification were inspected/modified. No R/GPL source, third-party parser implementation, or quarantined legacy text material was accessed. No new external source was consulted.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Confirm the exact-head PR CI for the Step 133 specification commit. Then continue the XLSX OOXML package/relationship/required-part error audit and remaining SPSS SAV numeric decoding diagnostics. Preserve byte-offset coordinate boundaries and keep PR #1 Draft.

## Step 134 — 2026-12-06 XLSX package-part and relationship path validation

- Required package parts now fail with structured code `MISSING_REQUIRED_PACKAGE_PART`; worksheet declarations without a usable internal relationship target fail with `MISSING_WORKSHEET_RELATIONSHIP`.
- Relationship target normalization now rejects traversal above the ZIP archive root with `PACKAGE_PATH_TRAVERSAL`. Relative targets that legitimately move from `xl/` to the package root remain supported.
- Added tests for a missing workbook part, a worksheet with an empty relationship target, and a target escaping the archive root. Existing valid relative worksheet targets remain covered.
- Updated `specs/xlsx.md` with the package-part and relationship validation contract.
- Implementation/test commits: `28fa080`, `b447c57`, `309013f`; specification commit: `bc12d87`.
- Exact code/test-head PR CI `47588778201` and push CI `47588772875` passed: dependency install, typecheck, 12 test files / 131 tests, build, and archived checksum verification.
- Specification-head PR CI `47588791386` and push CI `47588787464` also passed all required steps.
- Clean-room boundary: project-owned XLSX source/tests/specification and already registered OOXML/ZIP requirements only. No R/GPL source, third-party parser implementation, or quarantined legacy text material was accessed; no new external source was consulted.
- PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Continue the XLSX OOXML structural audit (duplicate/malformed relationship IDs, workbook sheet declarations, content-type consistency, and required worksheet parts) and the remaining SPSS SAV numeric error-path audit. Do not assign byte offsets to decoded XML positions. Keep PR #1 Draft.

### Step 134 exact documentation-head validation

- The final documentation/handoff head `4056bdbc1bbc9857f4aab847284f107ec9269a45` passed push CI `47588875134` (#1320) and PR CI `47588878680` (#1321): dependency install, typecheck, 12 test files / 131 tests, build, and archived checksum verification.
- PR #1 remains Open/Draft. Branch comparison is 1,265 commits ahead and 0 behind `main`; no main write, rebase, or merge was performed.

## Step 135 — 2026-12-06 XLSX relationship, worksheet identity, and content-type validation

- Workbook relationship parsing now rejects missing Id/Type/Target declarations, duplicate relationship IDs, and invalid TargetMode values. Workbook sheet relationships must be internal worksheet relationships; external targets and wrong relationship types receive stable structured codes.
- Workbook sheet declarations now validate required name/sheetId/relationship attributes, worksheet-name syntax and case-insensitive uniqueness, and positive unsigned 32-bit sheet IDs with numeric duplicate detection.
- Internal worksheet targets reject URI-style forms, root traversal, and missing package parts. The package content-types document is parsed for Default/Override entries; duplicate declarations, missing/unsupported workbook content type, and invalid worksheet content types are rejected.
- Added synthetic regression coverage for duplicate/malformed relationships, external and wrong-type sheet relationships, duplicate/invalid sheet identities, missing workbook content type, duplicate overrides, missing worksheet parts, and URI-style internal targets. Updated fixtures to declare relationship types and OOXML part content types explicitly.
- Code commits: `70b4a86` (relationship/content-type parser), `46764e0` (fixture declarations), `bc345cb` (relationship/content-type tests), `f283235` (regex escape correction), `582a410` (TargetMode normalization), `e45c680` (empty-target expectation), `7e582cf` (worksheet identity/target validation), `e386113` (identity/target tests), `d3c60de` (name validation), `bdb104c` / `6029ee7` (type narrowing), and `e5b86e5` (validated worksheet name result).
- CI diagnosis: first relationship/content-type CI attempts exposed escaped-regex syntax, an incorrect TargetMode property casing, test expectation semantics for an empty Target, worksheet-name validation escaping, and TypeScript narrowing of optional attributes. Each was corrected without weakening existing valid-workbook assertions.
- Exact final code/test head `e5b86e5b0c4d6ead9e9487d801d7b5422820c0b0` passed push CI `47590447913` (#1350): dependency install, typecheck, 12 test files / 136 tests, build, and archived R-oracle checksum verification.
- Clean-room boundary: only project-owned XLSX implementation/tests and the registered project OOXML specification were used. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Continue the SPSS SAV numeric diagnostic audit: attach source offsets and dictionary record/variable context to VAX D reserved operands encountered in variable missing-value definitions and numeric value-label records, not only case rows. Then add targeted synthetic regression tests and run the full exact-head CI. Preserve the distinction between raw source-view offsets and decompressed/compressed logical positions.

## Step 136 — 2026-12-06 SPSS SAV dictionary numeric diagnostic locations

- Extended VAX D reserved-operand context beyond case rows:
  - Variable user-missing definitions now report the exact 8-byte dictionary field offset, dictionary record ordinal, and variable name.
  - Numeric value-label entries now report the exact 8-byte value-field offset and value-label record ordinal. Variable name is intentionally omitted because one label set may apply to multiple variables.
  - The header compression-bias field now reports offset 84 and section `file-header`.
- Added source-relative offsets to raw variable missing-value fields and each raw numeric value-label entry during dictionary parsing. Case-data offset behavior remains unchanged; no compressed/decompressed source offsets were invented.
- Added three synthetic VAX D regression tests for missing-value, value-label, and header-bias reserved operands. Existing case-row test remains.
- Implementation/test commits: `c7090f0`, `a4c40cc`; specification commit: `0e9d9f2`.
- Exact code/test-head push CI `47590628682` (#1362) passed: install, typecheck, 12 test files / 139 tests, build, and archived checksum verification.
- Step 135 exact-head documentation CI `47590555551` (#1358) also passed all required steps.
- Clean-room boundary: project-owned SPSS SAV source/tests/specification and the already registered SPSS format requirements only. No new external source, R/GPL source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Continue the SAV numeric error-path audit for invalid/truncated dictionary numeric fields and ensure every structured VAX/IBM/IEEE failure has the most precise defensible source location. Then inspect the XPORT and SAS7BDAT numeric paths for any remaining native unstructured errors. Keep all offsets relative to the supplied source view or the explicitly documented subview.

## Step 137 — 2026-12-06 SAS XPORT IBM hexadecimal numeric diagnostics

- `decodeIbmHexFloat` now emits `BinaryFormatRangeError` with stable code `INVALID_IBM_HEX_FLOAT_WIDTH` when a field falls outside the supported 1–8 byte range. The helper accepts optional source context.
- SAS XPORT V5/V8 numeric observation readers now pass the source-view byte offset, physical 80-byte record ordinal, and variable name into the IBM decoder. Valid short numeric fields continue to decode as before.
- Added a regression assertion for the structured error context; existing 1–8 byte vectors and special missing-value cases remain covered.
- Implementation commits: `d12b701`, `18d7833`, `caae7b2`; test commit: `72480a1`; specification commits: `39ef2b3`, `0dc15b1`.
- Exact code/test-head push CI `47590914362` (#1377) passed: dependency install, typecheck, 12 test files / 140 tests, build, and archived checksum verification.
- Step 136 documentation/handoff head `50493301...` passed CI run `47590724968`.
- Clean-room boundary: project-owned IBM/XPORT implementation/tests/specifications only. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Continue structured error migration in SAS7BDAT column metadata/numeric-width validation and the SAV defensive numeric-field width guard. Add synthetic malformed-width tests where the format permits constructing such metadata. Then inspect remaining reader entry points for native SyntaxError/RangeError leaks in malformed-file paths.

## Step 138 — 2026-12-06 SAS7BDAT and SAV numeric-width diagnostics

- SAS7BDAT page objects now retain their source-view page offsets. Column metadata retains the source offsets of the attribute, column-offset, and width fields.
- SAS7BDAT invalid numeric storage widths now use `INVALID_NUMERIC_STORAGE_WIDTH` with the exact width-field offset; invalid column layout uses `INVALID_COLUMN_LAYOUT` with the column-offset field location; unknown types use `UNKNOWN_COLUMN_TYPE`. Oversized string storage widths use `STRING_STORAGE_WIDTH_LIMIT`.
- SPSS SAV's defensive numeric decoder now rejects any field not exactly eight bytes with structured code `INVALID_NUMERIC_FIELD_WIDTH`, preserving supplied context. Normal parser paths already validate these widths before decoding.
- Added SAS7BDAT synthetic malformed metadata tests for invalid numeric width and row-layout overflow. The first test run caught validation-order overlap because width 9 also exceeded the row length; the fixture was corrected to width 2 so it isolates numeric-width validation. No production assertion was weakened.
- Implementation commits: `3a5c0ab` (SAS7BDAT source offsets and errors), `ac068db` (SAV defensive width guard); test commits: `2ccf111`, `dcccc8f`; specification commits: `619f355`, `b4f021b`.
- Exact final code/test head `dcccc8f05c47388681209738c484efe993619396` passed CI `47591185785` (#1405): install, typecheck, 12 test files / 143 tests, build, and archived checksum verification.
- Step 137 documentation/handoff head `e833989640091d3b9096bde352efa17722908865` passed CI `47591008087` (#1386).
- Clean-room boundary: project-owned SAS7BDAT/SAV code, tests, and registered specifications only. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Audit remaining native errors across all readers, starting with SAS7BDAT page/subheader bounds and XPORT V5/V8 record-alignment and row-count paths. Convert only malformed-file errors to structured format errors; retain TypeError for invalid caller options. Add tests with precise offsets where the source location is known.


## Step 139 — 2026-12-06 SAS7BDAT and XPORT structured parser diagnostics

- Continued the structured-error audit across SAS7BDAT and SAS XPORT V5/V8. XPORT V5/V8 now report structured malformed observation-data truncation and excess 80-byte padding. V8 LABELV8/LABELV9 processing now reports structured errors for truncated descriptor headers/text, invalid variable indexes, long-label name mismatches, nonblank label padding, and a missing declared label section. Caller option/encoding errors remain native TypeError.
- SAS7BDAT checked-field bounds failures now use `TRUNCATED_OR_INVALID_FIELD`; page pointer-table, column-text/row-size subheader, column-count, excess metadata-entry, and missing/implausible layout errors have stable codes. Page-level checks carry source offsets; page subview checks omit offsets if their source origin is unavailable rather than claiming a false file position.
- SAS7BDAT row/pointer validation now structures decoded-row width and resource limits, moved-row references/pointers, unsupported compression markers, deleted-row bitmap coverage, and final deleted/live row-count mismatches. Direct uncompressed row records carry their input-view offset; compressed rows do not claim a decompressed-to-source byte mapping.
- Added synthetic tests for XPORT V5/V8 truncated observation data and excess padding, XPORT V8 invalid LABELV8 index and nonblank padding, and SAS7BDAT truncated pointer tables, truncated row-size subheaders, and invalid column counts.
- Updated `specs/sas-xpt-v5.md`, `specs/sas-xpt-v8.md`, and `specs/sas7bdat.md` with the structured diagnostic contract.
- CI run `47591283367` / PR run `47591286826` exposed a TypeScript issue after adding source offsets to the SAS7BDAT pointer shape; fixed by making `parsePointer` return the pre-annotation shape (`Omit<Pointer, "sourceOffset">`). Do not count those failed runs as validation.
- Exact current-head CI and format-oracle runs are `47591450177` (push CI), `47591454748` (PR CI), and `47591450191` (format oracle), all associated with current code head `90c039ef7a70029e31575db22e2da32c9fb9cc13`; inspect completion and logs before claiming validation.
- No new external source was consulted. Only project-owned source/tests/specs and already registered format requirements were used. No R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material was accessed. PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Complete exact-head CI and format-oracle inspection for Step 139; fix any genuine failures without weakening assertions. Then continue the remaining structured-error audit across SPSS POR and shared binary/compression primitives. Keep source offsets tied to original input coordinates, and retain native TypeError for caller-option errors.

## Step 139 — 2026-12-06 SPSS POR token/dictionary and ZSAV trailer diagnostics

- SPSS POR's remaining dictionary/token `SyntaxError` paths were migrated to `BinaryFormatSyntaxError` with stable codes and sections: duplicate/empty variable count, variable records out of order, excess/empty/duplicate variable names, invalid discrete/range missing-value records, labels before variables, mixed value-label types, invalid record tags, dictionary count mismatch, and end markers inside a case.
- POR cursor now tracks the first physical source byte contributing to a read. Base-30 numeric token errors carry the token start offset; dictionary errors carry the source tag offset; header date/time errors carry the field start. Synthesized line-padding bytes do not receive fabricated source offsets.
- Invalid POR caller option combinations now throw `TypeError`.
- ZSAV trailer parsing now emits structured errors with exact field offsets and one-based block ordinals for block count/size, uncompressed continuity, negative sizes, compressed overlap/range, missing payload, total-size limits, and unsafe 64-bit values.
- Added POR regression assertions for malformed dictionary tag, creation date, and base-30 token offsets. Existing portable fixtures and line-wrapping behavior remain covered.
- POR commits: `b88cab7` (structured dictionary/token errors), `21b8934` (case end-marker paths), `c60221f` (offset regression tests). ZSAV structured trailer commit: `de15f44`. Specification commits: `351133e`, `a1acb04`.
- Exact integrated head `de15f44eb63487d04567788d59dcb7cefb649afd` passed CI `47591651933` (#1440): install, typecheck, 12 test files / 146 tests, build, and archived checksum verification.
- Clean-room boundary: project-owned POR/ZSAV parser, tests, and registered specifications only. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Continue the structured-error sweep in XLSX and SPSS SAV: convert remaining malformed cell/row/merged-range and SAV dictionary-name failures, keeping caller-option TypeError separate. Then inspect compression-layer native exceptions and make sure source offsets refer to the original input view, not decoded/decompressed buffers.


## Step 140 — 2026-12-06 XLSX worksheet and SPSS SAV diagnostic sweep

- XLSX worksheet parsing now uses structured errors for invalid worksheet row numbers, row/column bounds, parsed-cell and worksheet dimension limits, malformed/out-of-bounds merged ranges, and date serials outside the JavaScript Date range. These checks run after XML decoding and intentionally omit source ZIP-byte offsets.
- SPSS SAV now uses structured errors for invalid computed field lengths, defensive truncated numeric/64-bit/IBM HFP/VAX D fields, empty/duplicate resolved variable names, and decoded compressed-row limits. Variable-name diagnostics retain the original name-field offset and dictionary record ordinal. Existing source context is preserved by numeric guards.
- Audit of remaining native exceptions: active parser malformed-input paths in XLSX, SAV, POR, SAS7BDAT, XPORT V5/V8, and SAS compression now use structured format errors. Remaining native `TypeError`/`RangeError` paths are caller-option/environment validation or caller-selected worksheet-not-found behavior; generic shared binary reader errors remain ordinary API argument/range checks. SPSS compression retains `RangeError` for invalid caller-supplied missing-value bit patterns.
- Added synthetic tests for XLSX invalid row numbers, row limits, invalid merged ranges, merged-range bounds, and SAV empty/duplicate variable names. No existing assertions were weakened.
- The first SAV name-offset test expectation was corrected from 228 to 200 after CI demonstrated the actual name-field source offset; this was a test expectation correction, not a production-code change.
- Exact corrected code/test head `966f5dca337ecd545a3801c4db10a250609fa983` passed CI run `47592165508`: dependency installation, TypeScript typecheck, 12 test files / 150 tests, build, and archived R-oracle checksum verification.
- Specification updates are recorded in `specs/xlsx.md` and `specs/spss-sav.md`. No new external source was consulted; only project-owned source/tests/specifications and registered format requirements were used. No R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft. No main write, merge, rebase, force-push, or manual Actions dispatch.

### Exact next action

- Perform a final cross-reader audit of structured error-code uniqueness, error subclass inheritance, and source-offset semantics; check whether any direct platform/DOM parser exception can leak from decoded OOXML parsing. Then record the final validation and unresolved vendor/specification/release gates. Do not merge PR #1 without explicit authorization.

### Step 139 exact-head validation closure

- SAS7BDAT/XPORT Step 139 exact code head `90c039ef7a70029e31575db22e2da32c9fb9cc13` passed push CI `47591450177`, PR CI `47591454748`, and format-oracle run `47591450191`. The oracle covered the existing SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV, and XLSX public-API comparisons; all jobs completed successfully.
- This closes the earlier Step 139 handoff's pending-validation note. The two Step 139 tracks (SAS7BDAT/XPORT and POR/ZSAV) are both recorded separately above.

## Step 140 — 2026-12-06 XLSX worksheet and SPSS SAV variable-name diagnostics

- XLSX worksheet validation now uses structured errors for malformed cell references, out-of-range Excel dates, invalid row numbers, row/column/cell limits, and malformed/out-of-bounds merged-cell ranges. Decoded worksheet XML errors intentionally do not claim source byte offsets. Requested-but-absent sheet selection remains a caller selection error.
- Added regression tests for invalid worksheet row numbers, row limits (including row ordinal), malformed merged ranges, and merged ranges beyond worksheet limits.
- SPSS SAV variable-name validation now uses structured codes `EMPTY_VARIABLE_NAME` and `DUPLICATE_VARIABLE_NAME`, with the source-view offset of the eight-byte short-name field and the dictionary record ordinal.
- Corrected the short-name field offset to `recordOffset + 24` (4-byte record type plus 20-byte fixed-record prefix). Duplicate-name diagnostics locate the raw record by dictionary index rather than assuming array position, because string continuation records advance dictionary indexes without adding a raw variable record.
- Added tests for exact empty/duplicate name offsets. An intermediate test assertion had been changed to 228 based on the prior incorrect offset calculation; the actual source field starts at 200 in the synthetic first variable record, and the assertion was corrected to 200. No production behavior or assertions were weakened.
- XLSX implementation/test commits: `25c67e8`, `e80e863`; SAV offset implementation/test commits: `69785d7`, `e53cd7a`, `980a2a7`, `966f5dc`; spec commits: `d4f17d0`, `9bb12d8`.
- Exact final code/test head `966f5dca337ecd545a3801c4db10a250609fa983` passed push CI `47592165508`: install, typecheck, 12 test files / 150 tests, build, and archived checksum verification.
- Clean-room boundary: project-owned XLSX/SAV code, tests, and registered specifications only. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect the latest documentation-head CI. Continue with remaining shared binary/compression error paths and then migrate SPSS SAV's remaining defensive numeric helper RangeErrors to structured range errors, preserving the original source-view context where available.


## Step 141 — 2026-12-06 cross-reader structured-error consistency audit

- Completed a static throw-site audit of the active readers and shared compression modules: SAS7BDAT, XPORT V5/V8, SPSS SAV/POR/ZSAV, XLSX, SAS RLE/RDC, IBM HFP, and shared binary primitives.
- Remaining native `TypeError`/`RangeError` paths are caller input/options, unsupported runtime `DecompressionStream` availability, generic `BinaryReader` argument/bounds checks, or the caller-selected XLSX worksheet-not-found condition. No remaining native `SyntaxError` path was found in the active format readers; malformed-file checks use `BinaryFormatSyntaxError` or `BinaryFormatRangeError`.
- Reviewed repeated stable codes. Reuse is intentional for identical semantics within a format: SAS7BDAT `INVALID_NUMERIC_STORAGE_WIDTH`; SAV/POR resource-limit codes; XLSX `INVALID_CELL_REFERENCE`; SAS RLE/RDC `DECOMPRESSED_LENGTH_MISMATCH`. Codes are scoped by the `format` field and error subclass.
- Confirmed `BinaryFormatSyntaxError` extends native `SyntaxError`, `BinaryFormatRangeError` extends native `RangeError`, and `isBinaryFormatError` narrows both; `test/errors.test.ts` covers inheritance and invalid context rejection.
- XLSX worksheet/package parsing uses project-owned token/regex extraction rather than DOMParser; there is no raw DOM parser exception path to normalize. Decoded OOXML diagnostics intentionally omit source ZIP byte offsets.
- Format-oracle run `47591450191` passed public-API comparisons for generated and documented SAS7BDAT/XPORT/SAV/ZSAV/XLSX inputs, including the SAS-distributed sample, external SPSS sample, and Microsoft Financial Sample workbook. It ran on code head `90c039ef7a70029e31575db22e2da32c9fb9cc13`; later changes were diagnostic-only. Do not interpret this as complete coverage of all vendor versions or encodings.
- Exact final documentation head `3a7cfba0443ab1c18c300af6e4825551967aef68` passed push CI `47592303404` and PR CI `47592306991`: install, typecheck, 12 test files / 150 tests, build, and archived checksum verification.
- No new external source was consulted. No R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material was accessed. PR #1 remains Open/Draft; main remains untouched.

### Next action

- Continue the release-readiness audit rather than treating structured errors as project completion: inspect the current roadmap gates, identify the next unblocked format/version evidence task, and keep DTA blocked until the official Stata programmer specification and explicit 120/121 scope decision are available. Preserve the clean-room rules and do not merge without authorization.

## Step 141 — 2026-12-06 shared binary and SPSS compression error contracts

- SPSS SAV/ZSAV compression helpers now treat invalid caller options consistently as `TypeError`: unsupported `byteOrder`, non-bigint/out-of-range `missingValueBits`, and invalid caller-provided `dataStart`. A valid nonnegative `dataStart` whose required header is outside the input remains a structured `BinaryFormatRangeError` with source-view offset.
- Added regression tests for invalid byte order, non-bigint missing-value patterns, negative/oversized bit patterns, invalid dataStart, and an in-range-type dataStart beyond the supplied input.
- Generic `BinaryReader` now reports truncated reads as `BinaryFormatRangeError` with format `Binary`, code `TRUNCATED_INPUT`, section `binary-reader`, and reader-view cursor offset. Invalid seek positions remain `RangeError`; invalid lengths/alignment remain `TypeError`.
- Added tests confirming the structured truncation details while preserving RangeError compatibility.
- Code/test commits: `b4c794a` (SAV compression option type), `09023d7` (complete option validation), `4d64396` (option tests), `6f7d70b` (BinaryReader structured bounds), `e68911d` (BinaryReader tests). Specification commits: `60bba06`, `07b83f8`, `fe3af6b`.
- Exact code/test head `e68911dfdfe8fcce042e1036ddfa7bf66adc093b` passed push CI `47592631922`: install, typecheck, 12 test files / 153 tests, build, and archived checksum verification.
- Step 140 documentation head `3a7cfba0443ab1c18c300af6e4825551967aef68` passed push CI `47592303404`.
- Clean-room boundary: project-owned compression/binary source, tests, and registered specifications only. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect the latest specification/handoff commit's CI. Then perform a final public API and malformed-input audit: distinguish caller TypeError/RangeError from file-format SyntaxError/RangeError, verify every offset is in the documented source-view coordinate system, and review remaining native error constructors in all reader modules.


## Step 142 — 2026-12-06 SAS7BDAT compressed end-to-end fixtures

- Added project-authored end-to-end SAS7BDAT compressed-page fixtures for both RLE (`SASYZCRL`, COMPRESS=CHAR) and RDC (`SASYZCR2`, COMPRESS=BINARY). Each fixture exercises dictionary compression metadata, mixed-page pointer parsing, compressed payload extraction, decompression, and numeric row decoding.
- The first RLE fixture attempt encoded a 16-byte copy command while providing eight bytes; CI correctly rejected the malformed synthetic stream. The fixture command was corrected from `0x8F` to `0x87` (eight-byte literal copy). No production decoder changes or weakened assertions were made.
- Exact code/test head `636af5d876af9f80b413a43ab80726b66925c062` passed push CI `47592772428` and PR CI `47592775236`: install, typecheck, 12 test files / 155 tests, build, and archived checksum verification.
- Updated `specs/sas7bdat.md` and corrected the roadmap: synthetic RLE/RDC end-to-end coverage now exists, but vendor-generated compressed SAS7BDAT samples remain an open gate.
- No external source was consulted. Fixtures are project-authored from the already implemented format model; no R/GPL or third-party parser implementation was accessed. Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft, and main remains untouched.

### Exact next action

- Continue interoperability coverage on the next unblocked gap: SPSS POR real-file evidence or vendor-generated compressed SAS7BDAT variants. Keep synthetic, R/public-API, and vendor-produced evidence separate. Do not infer vendor compatibility from these synthetic compressed-page tests.

## Step 142 — 2026-12-06 final caller-option error classification audit

- SAS7BDAT resource options `maxColumns`, `maxPageSize`, and `maxPages` now consistently raise `TypeError` when outside their permitted option ranges. File-driven limit exceedances remain structured `BinaryFormatRangeError` instances.
- Added regression tests for zero/out-of-range column limits, undersized page-size options, and zero page-count options. Existing file-driven row/page limit tests remain unchanged.
- Final source scan across all TypeScript reader modules found no remaining direct `throw new SyntaxError` or `throw new Error` paths. Remaining native `RangeError` uses are caller-range cases: `BinaryReader.seek` with an invalid cursor position and XLSX selection of a nonexistent requested sheet. Malformed binary reads, compressed streams, format metadata, and row/cell limits use structured format errors.
- Code/test commits: `928e714`, `a8c8615`; specification commit: `bf54217`.
- Exact code/test head `a8c8615cfb108555922c89deaff041aff6a4a554` passed push CI `47592854562`: install, typecheck, 12 test files / 156 tests, build, and archived checksum verification.
- Step 141 code/test head `e68911dfdfe8fcce042e1036ddfa7bf66adc093b` passed CI `47592631922`: 12 test files / 153 tests, typecheck, build, and checksum verification.
- Clean-room boundary: project-owned source/tests/specs only; no new external sources or prohibited implementation material were accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect exact documentation-head CI, then run a final consistency audit of error-code uniqueness, required error context fields, offset coordinates, and public exports. Do not declare release readiness; vendor interoperability, DTA scope, documentation completeness, and integration into rStats.js remain separate gates.

## Step 143 — 2026-12-06 structured error-code and public API consistency audit

- Scanned all 13 TypeScript source modules and extracted 288 structured error-code occurrences across 243 distinct codes. Repeated codes were reviewed as intentional format-scoped reuse for equivalent failures (e.g. duplicate/empty variable names, truncated records, and row/cell limits); `format` plus `code` is the discriminator, not a global code-only namespace.
- Reconfirmed `BinaryFormatSyntaxError` and `BinaryFormatRangeError` validate nonempty format/code, nonnegative safe offsets, and positive one-based record ordinals.
- Public API audit found `IbmHexFloatErrorContext` was used by the exported `decodeIbmHexFloat` signature but not re-exported from `src/index.ts`. Added the missing type export and a compile-time public API test.
- Confirmed no direct native `SyntaxError` or generic `Error` throws remain in the reader source modules. Remaining native `RangeError` paths are intentional caller-range cases: invalid BinaryReader seek positions and requesting a nonexistent XLSX sheet selection.
- Added `specs/binary-reader.md` conventions: codes are scoped by format; offsets are zero-based relative to the relevant supplied input view; records are one-based; decoded XML and unmapped decompressed streams omit offsets.
- Code/test commits: `3a3b251` (public context type export), `5f8bb83` (public API type test). Specification commit: `cd174b5`.
- Exact code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed push CI `47593053981`: install, typecheck, 12 test files / 157 tests, build, and archived checksum verification.
- Step 142 documentation head `85a0415d7acee50ec0b96e5836fe648e9313596b` passed push CI `47592954179`.
- Clean-room boundary: project-owned source/tests/specifications only; no new external sources or prohibited implementation material were accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect exact documentation-head CI. Then perform a final source-offset audit on the newly structured error sites (especially XPORT physical record ordinals, SAS7BDAT page/subheader fields, POR physical-byte tracking, and SAV dictionary offsets) and verify public option defaults/limits match the documented contracts. Keep vendor interoperability, DTA, and rStats.js integration as separate gates.


## Step 143 — 2026-12-06 public API export audit and SPSS POR acquisition research

- Audited `src/index.ts` against the active reader/helper modules. The entry point explicitly exports all active reader functions, associated option/result/metadata types, shared `BinaryReader`, structured error classes/type guard/context types, IBM HFP decoder/context/result, SAS RLE/RDC helpers, and SPSS SAV/ZSAV decompression helpers.
- Added public-entry-point tests for `BinaryFormatSyntaxError`, `BinaryFormatRangeError`, `isBinaryFormatError`, `BinaryFormatErrorContext`, and `BinaryFormatErrorDetails`; existing runtime/type checks cover the IBM HFP context export and all reader/helper functions. README now describes the low-level helper exports and the current verified CI baseline.
- Exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` passed push CI `47593144249` and PR CI `47593146526`: install, typecheck, 12 test files / 158 tests, build, and archived checksum verification.
- Investigated real SPSS POR acquisition using public dataset-distribution metadata only. ANES's official 1948 Time Series page lists a POR download and reports 662 cases / 65 variables; its download endpoint `https://electionstudies.org/anes1948por/` was inaccessible through the available download/browser tools, so no file was obtained. The memisc vignette separately describes a bundled `NES1948.POR` sample (67 variables / 662 cases); its bundled-data provenance/licensing and difference from the ANES release have not been reconciled, so it was not downloaded or used.
- HRSA's official NPDB page also offers an SPSS-format public-use file but requires agreement to restrictions including no re-identification and no reposting; it is not suitable as a repository fixture without explicit review and should not be downloaded or redistributed. No user agreement was accepted.
- External material consulted was limited to official dataset-distribution/usage documentation and package vignette metadata; no parser implementation source, R/GPL source, or third-party parser source was opened. No sample data file was downloaded, inspected, or added.
- SPSS POR real-file validation therefore remains open; current POR validation remains synthetic only. Vendor-generated compressed SAS7BDAT samples, DTA official specification/version scope, vendor interoperability, and rStats.js integration remain separate gates.
- PR #1 remains Open/Draft. No main write, merge, rebase, force-push, or manual Actions dispatch.

### Exact next action

- Continue the unblocked test/evidence work without treating public documentation as binary validation. The ANES 1948 POR is the best small real-file candidate if its download can be retrieved and its public-use terms confirmed; otherwise ask the user to provide a legally usable POR sample. Keep the NPDB file excluded unless its Data Use Agreement is explicitly reviewed. Continue vendor-produced compressed SAS7BDAT validation and DTA specification gating separately.


### Step 143 addendum — source-register admission

- Registered the dataset-distribution research as DATA-FIXTURE-001 (ANES official 1948 POR candidate), DATA-FIXTURE-002 (HRSA NPDB POR, excluded pending agreement review), and DATA-FIXTURE-003 (memisc bundled POR lead, not approved pending data provenance/license review) in SOURCE_REGISTER.md. These are metadata-only leads, not implementation sources.
- Documentation-only head `a592873f79087665633b8f84c8ac0728b245676f` has no new Actions run; the exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` remains validated by push/PR runs `47593144249` / `47593146526` (158 tests).


## Step 144 — 2026-12-06 SAS compression public-contract reference admission

- Added provisional source-register entry `SAS-COMPRESS-001` for SAS 9.4 Data Set Options Reference, `COMPRESS= Data Set Option`. The available official search-result excerpt states `COMPRESS=YES/CHAR` uses RLE and `COMPRESS=BINARY` uses RDC; the full page could not be opened through the available tools.
- Updated `specs/sas7bdat.md` to describe the mapping as a provisional public-contract reference, not a complete format specification or vendor conformance claim. The actual decompressor implementation remains covered by the existing exact-file MIT ReadStat notices.
- No implementation source was changed. No SAS parser source, R/GPL source, or third-party implementation source was accessed. This documentation step does not change test/CI results.

## Step 144 — 2026-12-06 public reader option documentation audit

- Cross-checked public option interfaces against implementation defaults and hard limits for SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and SAS/ SPSS decompression helpers.
- Corrected a stale XLSX interface comment that incorrectly described an encoding override on the `maxRows` property. Documented actual worksheet row/column/cell and ZIP entry/size defaults.
- Added/expanded option comments for SAS7BDAT, XPORT V8, SPSS POR, SPSS SAV, and ZSAV data helpers. Clarified that POR `maxStringLength` is measured in encoded bytes, not decoded characters, and that SAS7BDAT encoding defaults to the file's declared encoding or UTF-8.
- No runtime behavior changed in this documentation-only step. The documented defaults were checked against the current implementation constants and validation branches.
- Documentation commits: `07eb8f5`, `ab370fe`, `f1bf56f`, `5bbb80c`, `fb5683b`, `fcf25c9`, `0eaf04e`, `9de5f32`.
- Step 143 code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed CI `47593053981`: 12 test files / 157 tests, typecheck, build, archived checksum verification.
- Step 143 documentation head `cdf0989616bd95bf48ec238a4cabdb1d506fbc3a` passed CI `47593177458`.
- Clean-room boundary: project-owned interfaces, implementations, and specifications only; no new external sources or prohibited implementation material were accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Inspect the exact Step 144 documentation-head CI. Then continue the final source-offset audit with tests for any remaining ambiguous coordinate conversions. Keep release readiness and vendor certification as separate, uncompleted gates.

## Step 145 — 2026-12-06 source-offset coordinate audit

- Completed a cross-format source-offset review for SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, ZSAV, XLSX, and BinaryReader:
  - SAS7BDAT page/subheader offsets are input-view-relative; page pointer descriptors use `page.sourceOffset + pageHeaderSize + pointerIndex * pointerSize`.
  - XPORT observation offsets use `dataStart + rowOffset + variablePosition`; physical record ordinals use the 80-byte record coordinate.
  - POR offsets track actual physical source bytes; synthesized 80-column line-padding spaces do not receive fabricated offsets.
  - SAV dictionary variable-name, missing-value, and value-label offsets are input-view-relative. Compressed case streams do not claim an unmapped source offset.
  - ZSAV trailer offsets are input-view-relative; XLSX decoded XML validation intentionally omits byte offsets; BinaryReader offsets are relative to its supplied view.
- Found that SAS7BDAT `validatePointer` emitted `INVALID_SUBHEADER_POINTER` without the already-tracked pointer descriptor source offset. Added `p.sourceOffset` to the structured error and a regression assertion.
- Initial pointer test mutated the first pointer (a text-blob reference) and correctly failed earlier as `INVALID_TEXT_REFERENCE`; corrected the fixture to mutate the fifth/column-attribute pointer so the test exercises the intended `INVALID_SUBHEADER_POINTER` path. No production behavior was weakened.
- Added the pointer-offset contract to `specs/sas7bdat.md`.
- Code/test commits: `75c48c3`, `c2f710d`, `a2fe0c8`, `ed3d9fd`; specification commit: `aeb0680`.
- Exact final code/test head `ed3d9fd4f7d9aa51bdd0cf04aa517285247ac17d` passed PR CI `47593664851`: install, typecheck, 12 test files / 161 tests, build, and archived checksum verification.
- Clean-room boundary: project-owned source/tests/specifications only; no new external sources or prohibited implementation material were accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Check exact Step 145 documentation-head CI. Then review the final handoff and repository state for remaining unclosed technical gates; do not mark the library release-ready while vendor-distributed fixture coverage, DTA specification/scope, integration into rStats.js, and final licensing review remain outstanding.


## Step 145 — 2026-12-06 SAS7BDAT pointer, deleted-row, and moved-row coverage

- Added synthetic end-to-end SAS7BDAT fixtures for deleted-row bitmaps, moved-row references to uncompressed row payloads, and moved-row references to compressed row payloads. Existing synthetic compressed-page tests cover both RLE (`SASYZCRL`) and RDC (`SASYZCR2`).
- The first CI run `47593584893` exposed that an out-of-range uncompressed subheader pointer was not rejected at the pointer layer and instead surfaced later as `INVALID_TEXT_REFERENCE`. Added early page-pointer validation against the pointer-table boundary and page payload bounds, producing `INVALID_SUBHEADER_POINTER` at the pointer field's original input-view offset. The compressed moved-row and deleted-row fixtures passed after the fix.
- Exact code head `de6ea8fa24b714a86917ac841b1e4e3e14765ebc` passed push CI `47593648212` and PR CI `47593651864`: install, typecheck, 12 test files / 161 tests, build, and archived checksum verification.
- Format-oracle run `47593648257` was triggered on the same code head and was still running at this checkpoint; inspect its final result before claiming oracle validation.
- Updated `specs/sas7bdat.md` and the roadmap. No external sources or parser implementations were consulted; fixtures are project-authored synthetic bytes. No R/GPL or third-party parser source was accessed.
- PR #1 remains Open/Draft; no main write, merge, rebase, force-push, or manual Actions dispatch.

### Exact next action

- Inspect format-oracle run `47593648257` and record its result. Then continue with vendor-produced compressed SAS7BDAT evidence or SPSS POR real-file acquisition only when a legally usable file can be obtained. Do not infer vendor compatibility from synthetic fixtures.


### Step 145 validation addendum — format oracle completed

- Format-oracle run `47593648257` completed successfully on code head `de6ea8fa24b714a86917ac841b1e4e3e14765ebc`. All stages passed: haven-generated SAS7BDAT public-API round-trip, SAS-distributed `Sample_Data_18.sas7bdat`, R-generated XPORT V5/V8, haven SAV/ZSAV, external Curtin SPSS sample, readxl XLSX, and Microsoft Financial Sample workbook; checksums and artifact upload succeeded.
- This validates the current valid-file paths against the registered black-box references and samples. It does not cover vendor-generated compressed SAS7BDAT, every SAS/SPSS release, or the unresolved POR real-file gap.


## Step 146 — 2026-12-06 SAS7BDAT 64-bit pointer range and offset correctness

- Added 64-bit little-endian and big-endian malformed pointer tests. A pointer value beyond JavaScript's safe integer range is correctly a `BinaryFormatRangeError` with code `INTEGER_OUT_OF_RANGE`, rather than a syntax error.
- Updated `u64` to accept a containing-view source base and preserve the original input-view offset. `parsePointer` now receives the page base; the pointer field's local offset is added exactly once. The 64-bit page-header unused-length field likewise receives the page base.
- The first CI attempt `47593840334` correctly exposed that the new test expected `BinaryFormatSyntaxError` for an out-of-safe-range integer. The test was corrected to expect `BinaryFormatRangeError`/`INTEGER_OUT_OF_RANGE`; no production assertion was weakened. A follow-up code correction removed double-counting of the source offset.
- Exact code head `eeca51815b807dbbce8a4880d2869f18b9eb991e` passed push CI `47594055055` and PR CI `47594059428`: install, typecheck, 12 test files / 163 tests, build, and archived checksum verification.
- Format-oracle run `47594055051` was still running at the time of this entry; inspect and record its final result separately.
- Updated `specs/sas7bdat.md` and README's latest verified CI baseline. No external source or parser implementation was consulted.

### Step 146 validation addendum — format oracle completed

- Format-oracle run `47594055051` completed successfully on code head `eeca51815b807dbbce8a4880d2869f18b9eb991e`. All stages passed: haven-generated SAS7BDAT public-API round-trip, SAS-distributed `Sample_Data_18.sas7bdat`, R-generated XPORT V5/V8, haven SAV/ZSAV, external Curtin SPSS sample, readxl XLSX, and Microsoft Financial Sample workbook; checksums and artifact upload succeeded.
- This does not close vendor-generated compressed SAS7BDAT, real POR, or every-vendor-version coverage.


### Step 146 validation addendum

- Format-oracle run `47594055051` completed successfully on code head `eeca51815b807dbbce8a4880d2869f18b9eb991e`. All registered SAS7BDAT/haven, SAS-distributed sample, XPORT, SPSS SAV/ZSAV, Curtin SPSS, and XLSX/readxl/Microsoft comparisons and checksum artifact steps passed.

## Step 147 — 2026-12-06 64-bit SAS7BDAT RLE/RDC end-to-end fixtures

- Added project-authored 64-bit little-endian and big-endian SAS7BDAT compressed mixed-page fixtures for both RLE and RDC. Each test exercises 64-bit header/page pointers, 64-bit metadata subheaders, compression text references, compressed pointer extraction, decompression, and numeric row decoding.
- Exact code/test head `2d4488498eb56ffa14d0be9079e8e99d4348416b` passed push CI `47594230213` and PR CI `47594232524`: install, typecheck, 12 test files / 167 tests, build, and archived checksum verification.
- The format oracle passed on the immediately preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e` (`47594055051`); Step 147 changes are test-only fixture additions and documentation, not reader implementation changes.
- Updated `specs/sas7bdat.md` and README's verified CI baseline. No external source or parser implementation was consulted; fixtures are project-authored.
- Vendor-generated compressed SAS7BDAT remains an open gate despite the synthetic 32-/64-bit RLE/RDC coverage.

## Step 150 — 2026-12-06 official ANES SPSS POR sample acquisition research

- Located two official ANES public-use POR candidates:
  - 1948 Time Series, May 3, 1999 release, 662 cases × 65 variables: `https://electionstudies.org/data-center/1948-time-series-study/`, POR endpoint `https://electionstudies.org/anes1948por/`.
  - 2010–2012 EGSS Survey 1, July 11, 2011 release, 1,189 completed respondents / 883 variables: `https://electionstudies.org/data-center/2010-2012-evaluations-of-government-and-society-study/`, POR endpoint `https://electionstudies.org/anes2010_2012egss1por/`.
- ANES's official Data Center terms require research/statistical use, prohibit use of respondent identities, and request citation of ANES data/documentation. The EGSS user guide states the data are downloadable free of charge and describes the Survey 1 sample.
- Acquisition attempt: both official POR endpoints returned inaccessible errors through the current retrieval tool; the container environment could not resolve `electionstudies.org`. No POR bytes were downloaded, hashed, inspected, or committed. These are documented candidates only, not fixtures or interoperability evidence.
- Recorded candidate URLs, sample metadata, usage terms, failed-access status, and retry procedure in `FIXTURE_PROVENANCE.md`.
- No code or test behavior changed. No respondent-level data or identities were accessed. No R/GPL or third-party parser implementation source was consulted.
- Step 146 exact code head `eeca51815b807dbbce8a4880d2869f18b9eb991e` passed push CI `47594055055`, PR CI `47594059428`, and format-oracle run `47594055051`.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Check the exact Step 150 documentation-head CI. Retry the official ANES POR download only from a network environment that can reach the endpoints; if unavailable, retain the explicit gap. Continue seeking a legally usable vendor-generated compressed SAS7BDAT sample separately. Do not claim vendor interoperability from synthetic fixtures.


## Step 148 — 2026-12-06 excluded SAS7BDAT vignette access incident

- A web-open action intended to inspect a search result for a compressed SAS7BDAT sample instead opened the excluded GitHub mirror of the `cran/sas7bdat` CC BY-SA vignette. The browser displayed format-description sections; no source-code/software-prototype section was opened.
- No information from that document was used in implementation or tests. The initial 64-bit RLE/RDC fixtures and pointer-offset code predated the access. Later 64-bit moved-row tests were authored only from existing project-owned test helpers and parser code; they did not use the excluded vignette. The document remains excluded and is now explicitly quarantined in SOURCE_REGISTER.md. Do not consult or derive implementation work from it.
- This is recorded for audit transparency. It does not change the validation results for code head `2d4488498eb56ffa14d0be9079e8e99d4348416b` (167 tests passing) or the earlier approved format-oracle run.


## Step 149 — 2026-12-06 pandas SAS7BDAT parser snippet exposure

- A web search for a small compressed SAS7BDAT sample surfaced a code excerpt from the pandas SAS7BDAT reader implementation. The implementation page was not opened; only the search-result snippet was displayed. The sample data link was not downloaded.
- No information from the snippet was used in implementation, tests, or format decisions. The reader implementation remains excluded and is quarantined in SOURCE_REGISTER.md. Do not consult or derive future work from it.
- This occurred after Step 147's code/test head. No implementation-code changes followed; later 64-bit moved-row tests were project-authored from existing helpers and did not use the surfaced snippet. The incident is recorded for clean-room audit transparency.


## Step 151 — 2026-12-06 64-bit compressed moved-row references

- Added synthetic end-to-end SAS7BDAT moved-row references for compressed payloads in 64-bit little-endian and big-endian files, covering both RLE and RDC. Each fixture resolves a `reference` pointer to a `rowMoved` target pointer and decodes the payload using file-level compression metadata.
- Exact code/test head `a57975cc55f6888cbf6d177d2c65222a8771ea92` passed push CI `47594551952` and PR CI `47594554804`: install, typecheck, 12 test files / 171 tests, build, archived checksum verification.
- Format oracle `47594055051` passed on the immediately preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`; Step 151 adds test fixtures only and does not change parser implementation.
- Updated `specs/sas7bdat.md` and README's verified CI baseline. The clean-room timeline was corrected to distinguish the two excluded-source exposures from subsequent project-authored test-only additions; no information from the excluded sources was used.
- ANES 1948 and 2010–2012 EGSS POR candidates are now registered, but their official endpoints remain inaccessible in the current environment; no data file was obtained. SPSS POR remains synthetic-only.
- Vendor-generated compressed SAS7BDAT, real POR, DTA specification/version scope, and broader vendor/version/encoding evidence remain open. No merge or main write.


## 2026-12-06 — GitHub Actions batching policy

- User requested reducing Actions consumption; workflows were revised so ordinary commits/pushes no longer start CI or the format oracle.
- `.github/workflows/ci.yml`: removed the work-branch push trigger and removed PR `synchronize`/`edited` triggers. Full CI now runs for PR `opened`, `reopened`, or `ready_for_review`, and by explicit `workflow_dispatch`. Added concurrency cancellation so a newer run for the same PR/ref cancels an older in-progress run.
- `.github/workflows/format-oracle.yml`: removed all push/path triggers. The expensive R + external-format black-box oracle is now manual-dispatch only, with concurrency cancellation. Added the workflow file to `main` as well as the work branch so GitHub exposes manual dispatch from the default branch; select `work/basic-text-io` as the run ref when validating current development code.
- Workflow-only changes do not alter parser code or test assertions. No Actions run was intentionally dispatched. Subsequent validation must be batched: finish a coherent group of changes, then manually run CI; run the format oracle only when format behavior or interoperability evidence materially changes.


## Step 152 — 2026-12-06 SAS Viya sample probe and Actions policy checkpoint

- Added a non-blocking optional download/black-box comparison step for SAS Institute's official Viya `census.sas7bdat` example to `.github/workflows/format-oracle.yml`. If the runner can retrieve it, the workflow records SHA-256, reads it through haven's public `read_sas` API, and compares it with `readSas7bdat`; the file remains in runner temporary storage and is not uploaded or committed.
- Registered the official SAS Viya example datasets as `DATA-FIXTURE-005` and documented the candidate URL/status in `FIXTURE_PROVENANCE.md`. The current environment could not retrieve the binary; compression type remains unknown. No file has been inspected or used.
- Actions policy now avoids per-commit CI: CI triggers on PR opened/reopened/ready-for-review or explicit workflow dispatch; the heavy format oracle is workflow-dispatch only. The workflow definitions are present on the development branch; no manual dispatch was performed. The last validated code/test head remains `a57975cc55f6888cbf6d177d2c65222a8771ea92` (171 tests, push/PR CI green).
- PR #1 remains Open/Draft. Main has advanced relative to the work branch; no rebase/merge was performed. Preserve the exact SHA when reporting validation.
- No implementation code or tests changed. Only official SAS sample-distribution metadata and the existing project workflow were used; no parser implementation source was accessed.

### Exact next action

- When a coherent format milestone is ready, the user may mark PR #1 Ready for Review or explicitly dispatch CI/format-oracle against `work/basic-text-io`. Do not trigger Actions manually from this session. If the SAS Viya download succeeds in a future oracle run, record its checksum, compression mode, haven comparison, and source terms before promoting it from candidate to verified sample.

## Step 152 — 2026-12-06 SAS Viya official sample probe

- Located SAS Institute's official *Example Data Sets for the SAS Viya Platform* page, which lists vendor-distributed `census.sas7bdat`, `class.sas7bdat`, and `crimestats.sas7bdat` files for SAS Viya programming-guide examples and states that the files are provided "as is": `https://support.sas.com/documentation/onlinedoc/viya/examples.htm`.
- Verified the exact census candidate URL: `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/census.sas7bdat`. The web retrieval tool and container downloader could not retrieve the binary; no file bytes, checksum, or compression metadata were obtained.
- Added an optional, non-blocking probe to `.github/workflows/format-oracle.yml`: if a runner can download the official sample, it records the SHA-256, reads the data through haven's public API, and compares it with `readSas7bdat`, logging the actual compression mode. The file and TSV remain in runner temporary storage and are not uploaded or committed. If download fails, the optional probe skips without failing the existing oracle.
- Registered the candidate in `SOURCE_REGISTER.md` and `FIXTURE_PROVENANCE.md`.
- The format-oracle workflow is manual-dispatch only under the repository's Actions batching policy. No dispatch was performed; the current tool set does not expose a workflow-dispatch action. Therefore the optional probe is **not yet executed or validated**.
- No parser implementation or third-party source code was consulted. No binary sample was acquired.
- Step 151 moved-row fixture code/test head `a57975cc55f6888cbf6d177d2c65222a8771ea92` passed push CI `47594551952` and PR CI `47594554804`: 12 test files / 171 tests, typecheck, build, archived checksums.
- PR #1 remains Open/Draft; no main write, merge, rebase, or manual Actions dispatch.

### Exact next action

- Run the format-oracle workflow manually from GitHub's Actions UI with ref `work/basic-text-io` when an explicit validation run is desired. This will determine whether the SAS Viya census file is reachable and whether it is RLE/RDC-compressed. If it is not compressed or remains inaccessible, keep the vendor-compressed SAS7BDAT gate open and request a legally usable vendor-produced file. Continue not to use excluded parser/vignette sources.


## Step 153 — 2026-12-06 PR/base divergence checkpoint

- Read-only comparison shows PR #1 head `90f500d384683d954f2f7d41578c476ee1dde185` remains Open/Draft. The work branch is 1,499 commits ahead and 4 commits behind `main`; GitHub currently reports `mergeable=false`.
- The four commits on `main` relative to the work branch touch only `.github/workflows/ci.yml`, `.github/workflows/format-oracle.yml`, `DEVELOPMENT_HANDOFF.md`, and `WORKLOG.md`; no application source appears in that comparison. No rebase, merge, or update-branch action was performed.
- The latest validated code/test head remains `a57975cc55f6888cbf6d177d2c65222a8771ea92` (171 tests, push/PR CI green). The current branch head includes documentation/workflow changes after that validation; Actions are now manual/PR-lifecycle only, so no new run was triggered.
- This is a repository-state checkpoint only. No code or tests changed.

## Step 154 — 2026-12-06 official Stata DTA specification availability review

- Reviewed StataCorp's current official *[P] File formats .dta* entry in the Stata 19 Programming Reference Manual (2025): `https://www.stata.com/manuals/pfileformatsdta.pdf`.
- The official public PDF describes the cross-platform native/foreign dataset model and notes that .dta formats evolve, but explicitly directs programmers to the installed Stata `help dta` system-help file for all technical details. The PDF is therefore an overview, not a sufficient implementation specification.
- Registered the official overview as `SPEC-DTA-001` in `SOURCE_REGISTER.md`. No third-party Stata reader source, parser code, or implementation was consulted.
- DTA remains blocked until the full official `help dta` technical specification is available and the user decides the supported version scope, especially formats 120 and 121. No assumptions about version-to-release mapping or field layout were made.
- No code/tests changed. No Actions run was triggered; repository policy keeps CI and format-oracle manual/PR-lifecycle only.
- PR #1 remains Open/Draft; the work branch is 1,499 ahead / 4 behind main and GitHub reports mergeability false. No rebase, merge, or update-branch action was performed.

## Step 155 — 2026-12-06 ReadStat MIT source-attribution cross-check

- Reviewed the project MIT LICENSE, THIRD_PARTY_NOTICES.md, DEPENDENCY_LICENSES.md, package.json, and source-file headers for the five ReadStat-adapted modules.
- Confirmed the project declares no runtime dependencies; TypeScript and Vitest are development-only. The lockfile inventory remains 63 package records with complete license metadata (MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1).
- Confirmed the ReadStat MIT adaptation scope is explicitly enumerated by pinned upstream commit and source-file blob in THIRD_PARTY_NOTICES.md. Added source-level pointers to the notice in src/sas-compression.ts and src/spss-compression.ts, matching existing attribution in src/sas7bdat.ts, src/spss-sav.ts, and src/spss-por.ts.
- Added an attribution cross-check section to THIRD_PARTY_NOTICES.md. No upstream code, dependency source code, or additional third-party implementation was opened or incorporated.
- This is a repository-level notice consistency check, not legal advice or final legal approval. Vendor sample rights and unresolved fixture provenance remain separate gates.
- No tests or runtime behavior changed. Per the Actions batching policy, no CI or format-oracle run was dispatched.
- PR #1 remains Open/Draft; no main write, rebase, or merge occurred.

## Step 156 — 2026-12-06 SAS 9.4 compressed vendor-sample probe preparation

- Registered DATA-FIXTURE-006: two SAS7BDAT example binaries from Fred-Wu/anotherSAS7bdat at immutable commit 31c69efe4b99fb608fbe55a8d9b67eaa35b843ef. The upstream README explicitly states that example_rle.sas7bdat and example_rdc.sas7bdat were generated with SAS 9.4 using RLE (COMPRESS=CHAR) and RDC (COMPRESS=BINARY), respectively, with 120 rows and mixed numeric/Unicode/date/time/missing-value content.
- Scope is limited to the two raw binary files plus README/license metadata. The upstream repository contains ReadStat-derived parser code; that code remains explicitly excluded and was not opened, downloaded, or used. No source archive was downloaded.
- Updated the manual-only .github/workflows/format-oracle.yml to fetch the two binaries directly from raw.githubusercontent.com at the pinned commit, assert their documented byte lengths, record SHA-256, compare haven's public read_sas output with readSas7bdat, and keep all sample bytes in runner temporary storage (not committed or uploaded).
- Updated SOURCE_REGISTER.md, FIXTURE_PROVENANCE.md, README.md, and ROADMAP.md. Source register explicitly states the per-file licensing limitation and no redistribution claim.
- No parser implementation or unit test code changed. No Actions workflow was dispatched under the user's batching policy. The new vendor interoperability probe is pending and is not evidence of a pass.
- Other blockers remain: real SPSS POR sample; complete official Stata help dta specification and user decision on versions 120/121; broader format/version/encoding evidence; final legal review; and authorized rStats.js integration.
- No main write, merge, rebase, or force-push. PR #1 remains Open/Draft.
- Step 156 change commits: `27a37ce1ccdf758de4771e1ce779961aeaa0b3f1` (source registration), `295f67c35f3be68abdb9f4bd63011f61f9336185` (fixture provenance), `af8977ac2bf514813d7df82d9ef45361359d4ff4` (manual oracle workflow), `d98ba7c84b65615b442e8896f62d5d421ac1d217` (source-register table formatting), `f8742900ae839f9fe0a8513f71084bca912822f6` (README), `da01f6350da952be7f3358d8e65fc2458ea1629c` (roadmap), `eea2ebe1d75c2635bd8d51aa8b1f7b4f48a04a85` (work log), `126b376de2782b1f9cef400ef730b6a37993009e` (clean-room evidence), `49b5ed1091469dec7c144809e26ad5297005052d` (handoff), and `b8045a7557b71a5e175dd37961235b07bd671996` (experiment protocol). PR metadata was updated separately; no Actions run was triggered.

## Step 157 — 2026-12-06 consolidate final validation into one manual Actions run

- User requested reducing GitHub Actions consumption. The manual format-oracle workflow now also runs the full TypeScript typecheck, complete Vitest suite, archived R-oracle checksum verification, and browser build before external interoperability comparisons.
- Added npm dependency caching and increased the timeout to 45 minutes. The workflow remains workflow_dispatch-only with concurrency cancellation; it does not run on each commit.
- Applied the same full-validation steps to the main-branch workflow definition so the workflow is available from the default branch. The work-branch workflow also includes the newly registered SAS 9.4 RLE/RDC sample probes.
- Workflow commits: work branch 8c3bdb6019ab0dfccba4682ad06040e9047207a3; main 00cc1f7922af1c4118667168290674b930982c3f. The main change is workflow configuration only; no parser/test/application source was promoted.
- A single manual dispatch against work/basic-text-io now covers typecheck, all tests, build, archived checksums, and the registered format-oracle comparisons. No Actions run was dispatched during this change. The combined workflow has not yet been executed.
- No parser implementation or unit test code changed. PR #1 remains Draft; no merge, rebase, or force-push occurred.

## Step 158 — 2026-12-06 consolidated full validation and format-oracle success

- User manually dispatched **Full validation and statistical format black-box oracle** from GitHub Actions with ref `work/basic-text-io`.
- Run `47598006328` (#157), event `workflow_dispatch`, tested exact PR/work HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`; conclusion: success. All 38 job steps completed successfully.
- Automated gates passed: dependency installation, TypeScript typecheck, complete Vitest suite (12 files / 171 tests), all nine archived R-oracle checksum manifests, and browser build.
- Black-box comparisons passed:
  - haven-generated SAS7BDAT: 4 rows × 3 columns.
  - SAS-distributed `Sample_Data_18.sas7bdat`: 15 × 3, 64-bit little-endian, uncompressed; SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`.
  - SAS 9.4-described RLE sample: 120 × 8, 32-bit little-endian; SHA-256 `a2d3a7379d7fd0c98694d377cf04a3efbb70f577266ec659d9ce1bca7dba0b40`.
  - SAS 9.4-described RDC sample: 120 × 8, 32-bit little-endian; SHA-256 `56ce2381f34aa81ace1b4ce7ab67c274d1e49a5876710ea7cc80f7510019c416`.
  - Official SAS Viya `census.sas7bdat` was successfully downloaded by the runner (the prior candidate was not inaccessible as previously recorded): 78 × 8, 64-bit little-endian, uncompressed; SHA-256 `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`; comparison passed. This is vendor-distributed but does not cover compression.
  - XPORT V5/V8, SPSS SAV/ZSAV (none/byte/zlib), external Curtin SPSS SAV (10 × 7; SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`), readxl XLSX (71 × 2), and Microsoft Financial Sample XLSX (700 × 16; SHA-256 `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196`) all passed.
- Uploaded artifact `xpt-black-box-oracle`, artifact ID `15965448019`, SHA-256 `a8bcf6d4d215a850544ba4e98db15f11f2e5c83722cf2f5bbc3e7ae16988f1cd`; expires 2027-03-06. The artifact contains the workflow's archived generated comparison fixtures, not the temporary external/vendor downloads.
- This run validates the exact SHA above. It does not certify all vendor versions/encodings or close the real SPSS POR, Stata DTA specification/scope, final legal review, and rStats.js integration gates. The SAS 9.4 RLE/RDC samples are third-party-hosted sample data described as SAS 9.4-generated; do not call them SAS-vendor-distributed. Only their binary data and README/license metadata were used; no parser source from that repository was opened.
- No parser or test code changed in this validation step. No R/GPL implementation source or quarantined legacy text material was consulted. PR #1 remains Open/Draft; no merge, rebase, force-push, or main application-source write.
- Actions policy remains manual/batched; do not dispatch another run for documentation-only changes.



## Step 159 — 2026-12-06 SPSS POR boundary-test expansion and source-status correction

- Added three project-authored tests to `test/spss-por.test.ts`:
  - Stable diagnostics for configured input-byte, string-length, and cell limits, plus TypeError for an invalid column-limit option.
  - Correct parsing from a nonzero-byteOffset typed-array view.
  - Structured `TRUNCATED_INPUT` diagnostics when the portable signature token is incomplete.
- Updated `specs/spss-por.md` to record these boundary guarantees. No parser implementation changed.
- Corrected DATA-FIXTURE-006's classification in `SOURCE_REGISTER.md` and `FIXTURE_PROVENANCE.md`: the RLE/RDC samples are third-party-hosted binary data described by their README as SAS 9.4-generated; they are **not** claimed as SAS-vendor-distributed. Their black-box comparisons passed in Step 158, but no separate per-file redistribution license is claimed.
- Revisited the official ANES 1948 study page, which exposes a POR download link for the 662-case / 65-variable release, and the official ANES Data Center terms. The terms limit use to research/statistical purposes, prohibit use of respondent identities, and request citation. The direct POR endpoint `https://electionstudies.org/anes1948por/` remains inaccessible through the available retrieval tool. No data bytes were downloaded, no respondent-level records were inspected, and the sample remains candidate-only.
- Consulted only the public haven reference manual for the `read_por` API signature and `user_na` behavior. A search result incidentally surfaced a haven source-page result containing documentation comments; the page/function body was not opened and no source implementation information was used. R/GPL implementation source remains excluded.
- No Actions run was triggered after these test additions. The latest green validation remains run `47598006328` on exact pre-Step-159 HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f` (12 files / 171 tests). The current branch's three added tests and subsequent documentation changes are **not yet validated**; run the single consolidated manual workflow once the next coherent batch is ready.
- PR #1 remains Open/Draft. No merge, rebase, force-push, or main application-source write.



## Step 160 — 2026-12-06 eliminate remaining push-triggered R oracle runs

- Trigger audit found `.github/workflows/r-compat.yml` still ran on pushes touching `experiments/base-reader-compat.R`, the workflow file, `SOURCE_REGISTER.md`, or `CLEAN_ROOM.md`. This caused run `47598752977` (#88) after the DATA-FIXTURE-006 provenance correction.
- Run #88 completed successfully. The documented base-R black-box probe output was unchanged; the workflow reported "Archived output is unchanged" and created no additional commit. This run did not validate the binary readers or the Step 159 POR tests.
- Changed `.github/workflows/r-compat.yml` to `workflow_dispatch` only. The full format-oracle workflow is also manual-only. `ci.yml` remains limited to PR opened/reopened/ready_for_review events plus manual dispatch; it does not run on every push or synchronize event.
- No parser/test source changed in this step. The workflow trigger change itself was not run (and should not auto-trigger because the new workflow definition has no push event).
- Actions are now batched: PR lifecycle CI, manually dispatched R compatibility probe, and manually dispatched full validation/format oracle. Do not dispatch the R compatibility probe for ordinary binary-reader work.
- PR #1 remains Open/Draft; no merge, rebase, force-push, or main application-source write.



## Step 161 — 2026-12-06 SPSS POR physical line-folding coverage

- Added a fourth project-authored SPSS POR regression test that wraps a valid synthetic portable stream into physical 80-column lines with CR/LF terminators and verifies identical decoded columns.
- Updated `specs/spss-por.md` to state this test coverage.
- No parser implementation changed. The new line-folding test, along with the three Step 159 boundary tests, remains pending Actions validation.
- The last green binary-reader full-validation run remains `47598006328` on exact earlier HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`; do not claim the new POR tests have passed until the next consolidated manual run.
- No Actions were dispatched in this step. PR #1 remains Open/Draft.


## Step 162 — 2026-12-06 consolidated validation of SPSS POR boundary tests

- User confirmed the manual Full validation and statistical format black-box oracle run was green.
- GitHub Actions run 47599162189 (#158), event workflow_dispatch, exact head 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, conclusion success; all 38 workflow steps passed.
- TypeScript typecheck, browser build, all nine archived checksum manifests, and all registered black-box comparisons passed.
- Vitest log confirms 12 test files / 175 tests passed. This includes the four recently added SPSS POR boundary tests (resource limits, nonzero-offset typed-array view, truncated token, and 80-column CR/LF folding).
- Oracle comparisons passed for SAS7BDAT (haven-generated, SAS-distributed uncompressed, SAS Viya uncompressed, third-party-hosted SAS 9.4-described RLE/RDC), XPORT V5/V8, SPSS SAV/ZSAV (none/byte/zlib), Curtin SAV, readxl XLSX, and Microsoft Financial Sample XLSX.
- Artifact xpt-black-box-oracle ID 15965984165, SHA-256 f32cf197a463bf0b2ae54edf836a0c0af8a229bd3ed395c4730a35a66a1d970c; expires 2027-03-06. External downloads remain ephemeral and are not in the artifact.
- This validates exact head 474c2c4...; subsequent documentation-only updates are not separately tested. No parser implementation changed in this validation step. PR #1 remains Open/Draft; no merge or main application-source write.
- Actions policy remains manual/batched; do not dispatch another run for documentation-only changes.



## Step 163 — 2026-12-06 XLSX ZIP expansion-limit regression coverage

- Added a focused test that verifies both per-entry and aggregate uncompressed-size limits produce stable structured range errors for classic ZIP and ZIP64 archives.
- Added invalid negative-option checks for maxEntrySize and maxTotalUncompressedSize.
- Updated specs/xlsx.md to explicitly document the classic ZIP/ZIP64 expansion-limit regression coverage.
- No parser implementation changed. The new test is not yet validated by Actions; current last green baseline is Step 162, run 47599162189 on exact HEAD 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700 (12 files / 175 tests).
- Keep Actions manual/batched. Do not dispatch a run until the next coherent test batch is complete.



## Step 164 — 2026-12-06 XLSX local/central ZIP header consistency

- Reviewed the project-owned ZIP reader against the already registered PKWARE APPNOTE local-header, general-purpose flag, CRC/size, and ZIP64 field descriptions.
- Fixed a validation gap: when general-purpose bit 3 is clear, the reader now requires local-header CRC-32 and compressed/uncompressed sizes to agree with the central directory. ZIP64 local size sentinels are resolved from the local 0x0001 extra field. When bit 3 is set, the local CRC/size fields are correctly deferred and are not compared at this stage.
- Added stable structured diagnostics LOCAL_CENTRAL_CRC_MISMATCH and LOCAL_CENTRAL_SIZE_MISMATCH.
- Extended synthetic ZIP fixtures to use proper local ZIP64 size sentinels/extra fields and to model bit-3 data descriptors. Added tests for classic CRC mismatch, classic size mismatch, ZIP64 local-size mismatch, and valid descriptor-based entries.
- Updated specs/xlsx.md and SOURCE_REGISTER.md with the validation contract and approved public-spec scope.
- Parser and tests changed; this batch is not yet validated by Actions. Last green baseline is run 47599162189 on exact HEAD 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700 (12 files / 175 tests).
- Keep Actions manual/batched; do not dispatch another run until the next test batch is ready.



- Follow-up coverage also verifies a ZIP64 compressed-size mismatch, a truncated local ZIP64 extra payload, and a missing local ZIP64 extra field. The local ZIP64 parser now distinguishes the local-file-extra section in structured diagnostics.



- Follow-up Step 164 implementation now validates bit-3 data descriptors against the central directory, including CRC-32 and 32-/64-bit sizes. Regression tests exercise valid and corrupted descriptors for both classic ZIP and ZIP64. The descriptor signature remains optional per the format; the parser accepts signed and unsigned layouts.



- Added an unsigned classic ZIP data-descriptor fixture to verify the optional signature is handled; signed and unsigned descriptor layouts are now both covered.


## Step 164 batch completion note — 2026-12-06

- The XLSX ZIP consistency batch now covers local/central CRC and classic size mismatch; local ZIP64 compressed and uncompressed size mismatch; missing/truncated local ZIP64 extra values; valid signed classic/ZIP64 descriptors; corrupted descriptor CRC and size; and unsigned classic descriptors.
- Current expected suite: 12 test files / 179 tests. No test run has been started for this batch. Last green baseline remains run 47599162189 on exact SHA 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700 (175 tests).
- Current branch head before this note is c250cc0021b5307e4ba269f1de2cf2ccb0ce067c; PR #1 remains Draft. Manual validation is the next gate.



## Step 165 — 2026-12-06 XLSX deflate overflow fixture consistency

- Full validation run #159 failed one legacy regression test because it reduced only the central-directory uncompressed size. The new Step 164 local/central consistency check correctly rejected that malformed archive before decompression.
- Corrected the synthetic overflow fixture to reduce both the local-header and central-directory uncompressed sizes, preserving their required agreement while leaving the actual Deflate output unchanged. This now isolates the intended DEFLATE_OUTPUT_OVERFLOW behavior without weakening assertions.
- The run confirmed typecheck passed and all other 178 tests passed; the corrected test remains pending a later consolidated manual validation. No Actions rerun was started.


## Step 166 — 2026-12-06 consolidated XLSX ZIP validation

- User confirmed the manual Full validation and statistical format black-box oracle run was green. Retrieved run #160 (47600330559), event workflow_dispatch, conclusion success, on exact branch head 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7.
- All 38 workflow steps passed, including TypeScript typecheck, complete Vitest suite (12 files / 179 tests), browser build, nine archived checksum manifests, and all configured public-API black-box comparisons.
- This validates the Step 163 XLSX expansion-limit tests, Step 164 local/central CRC and size consistency plus classic/ZIP64 data descriptors, and Step 165 corrected Deflate overflow fixture.
- Black-box comparisons passed for haven-generated and public SAS7BDAT samples (including SAS 9.4-described RLE/RDC), XPORT V5/V8, SPSS SAV/ZSAV, Curtin SAV, readxl XLSX, and Microsoft Financial Sample XLSX.
- No parser/test source changed during this validation step. The run proves only the exact tested SHA and listed fixtures; it does not close the real SPSS POR, official Stata DTA specification/scope, or universal compatibility gates.
- PR #1 remains Open/Draft. No merge, rebase, force-push, or main application-source write. Actions remain manual/batched.


## Step 167 — 2026-12-06 SPSS SAV character-encoding record validation

- The active-reader audit found that subtype 20 was accepted only when its payload happened to be 1–63 bytes long; malformed element sizes and duplicate records were silently tolerated, and longer encoding names were silently ignored.
- Based on the registered public PSPP System File Format documentation, subtype 20 is a byte-counted character-encoding name record with element size 1 and may be absent in older files. The reader now validates nonempty byte-element layout, rejects duplicate subtype-20 records and empty names with structured diagnostics, and no longer imposes the unexplained 63-byte acceptance cutoff.
- Added project-authored regression coverage for duplicate subtype 20, element size 2, empty payload/name, and a 64-byte unknown encoding name that must reach TextDecoder rather than being silently ignored. Updated specs/spss-sav.md and SOURCE_REGISTER.md.
- This parser/test batch is not yet validated by Actions. Last green full-validation run #160 (47600330559) tested exact prior HEAD 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7 (12 files / 179 tests).
- No PSPP or ReadStat implementation source, test corpus, R/GPL implementation source, or quarantined material was opened. Only public format documentation and project-owned code/tests were used.


## Step 168 — prepare for final consolidated validation and main integration (2026-12-06)

- User confirmed the previous consolidated full-validation run was green: run #160 (47600330559), exact tested HEAD `2f3bd3ac094211de90640b9e0e2bbedb2b4510d7`, all 38 steps, 12 Vitest files / 179 tests, typecheck, browser build, nine archived checksums, and configured public-API black-box comparisons.
- Step 167 added SPSS SAV subtype-20 character-encoding record validation and regression coverage. The expected suite is now 12 files / 180 tests; this change set is not yet Actions-validated.
- Reconciled main into the work branch using merge commit `3e0b21ed92cbc31e99f0fa506c9d0058c10e47b4` (first parent prior work HEAD; second parent main `42bf44ff0ed4b211ed92fb97a31a0b5c03832b7f`). The work tree was preserved exactly; main was not changed. Main-only deltas were limited to CI/workflow/handoff/worklog files, with equivalent or newer versions already present on the work branch.
- No Actions were dispatched. Keep the single consolidated workflow manual-only; do not run R compatibility separately for this batch.
- Next gate: user dispatches Full validation and statistical format black-box oracle on `work/basic-text-io`; verify exact tested HEAD and every step. If green, confirm PR mergeability and update its evidence. Do not merge automatically.
- Remaining non-CI release gates: real legally usable SPSS POR sample/public-API comparison; complete official Stata programmer specification and explicit DTA scope decision (otherwise defer DTA); final licensing/provenance review; and separate approved integration into rStats.js. A green CI run is not a universal compatibility or release certification.


## Step 169 — 2026-12-06 exact-head consolidated validation passed

- Verified user-reported green run #162 (`47601322692`): manual workflow_dispatch, exact branch `work/basic-text-io`, exact tested HEAD `22a081f559976751dff7facfd524bb75508422d1`; current branch and PR #1 heads match.
- All 38 workflow steps succeeded. Logs confirm typecheck, Vitest 12 files / 180 tests, browser build, nine archived checksum manifests, and all configured public-API black-box comparisons.
- Passed format comparisons: haven SAS7BDAT 4×3; SAS-distributed sample 15×3; SAS 9.4-described RLE/RDC 120×8 each; SAS Viya census 78×8; XPORT V5/V8; SAV/ZSAV (none/byte/zlib); Curtin SAV 10×7; readxl XLSX 71×2; Microsoft Financial Sample 700×16.
- Step 167 SAV subtype-20 encoding record validation is now Actions-validated. This does not close real POR interoperability, Stata DTA support/specification, universal vendor/version/encoding coverage, or the final legal review.
- PR #1 is mergeable=true / clean, still Open/Draft. PR description records the exact run and scope limitations. No merge or main write was performed; Actions were not rerun after this documentation-only update.

## Step 170 — 2026-12-06 post-squash-merge restart and initial audit

- Verified private repository metadata, default branch `main`, and PR #1 merged state. Current main HEAD is `fe9c72f704ff8c797f553e6fcef75bea48043d90`.
- Created `work/post-merge-por-dta-audit` from the exact merge commit. No main write or merge was performed.
- Verified successful Actions run #162 (`47601322692`) on exact tested SHA `22a081f559976751dff7facfd524bb75508422d1`; all 38 steps passed, including 12 files / 180 tests, typecheck, build, nine checksum manifests, and configured public-API comparisons.
- Read the seven required development/provenance records on main. Their latest checkpoint was Step 169 and still described PR #1 as open/draft; appended this new post-merge state while preserving the prior chronological record.
- Confirmed active binary-only exports in `src/index.ts`, TS include scope in `tsconfig.json`, development-only TypeScript/Vitest dependencies in `package.json`, and source-level notice pointers in the five ReadStat-adapted modules. No runtime dependency is declared.
- POR sample research screened Library of Congress, Finnish Social Science Data Archive, Princeton/Roper Center, and public conversion-service information. No file with clear direct access and unrestricted test/reuse rights was established. No POR data file was downloaded or committed.
- Rechecked official Stata Release 19 .dta overview: complete programmer details are in installed `help dta`; the public PDF is insufficient. No DTA code was written and versions 120/121 remain unresolved.
- Preliminary notices review confirms the five named ReadStat adaptation files and pinned MIT scope, but full file-by-file Git-history/provenance review remains open. The quarantined legacy text-parser origin remains unresolved; do not call the whole repository clean-room.
- No application or test code changed; no Actions workflow was dispatched. Next actions are lawful POR sample acquisition, obtaining full official DTA specification, and deeper provenance review.

## Step 171 — 2026-12-06 PSPP public-API POR oracle harness

- Added an independent application-generated POR test path. A repository-authored synthetic SAV fixture is written with haven's public `write_sav()` API, converted to POR and back to SAV with the documented PSPP `pspp-convert` public CLI, then read through haven's public `read_sav()` API for expected values.
- Added `experiments/create-spss-por-oracle-fixture.R` and `experiments/validate-spss-por-oracle.mjs`. The validator compares names, dimensions, numeric/string values, system missing values, variable labels, and value labels.
- Added PSPP installation/version reporting and the oracle steps to `.github/workflows/format-oracle.yml`. It remains manual-only; no push or pull_request trigger was added.
- Registered PSPP CLI/output docs, the GNU PSPP GPLv3-or-later license page, and haven SAV public API docs in SOURCE_REGISTER.md. PSPP is a separate test executable, not copied, linked, bundled, or shipped in the runtime package.
- Process-order deviation: PSPP CLI docs were opened during discovery before their new IDs were entered into SOURCE_REGISTER.md. This is explicitly recorded in CLEAN_ROOM_EVIDENCE.md; no implementation source was accessed or copied.
- Validation status: harness committed but not run. Do not claim success. It is a PSPP-generated POR file, not an IBM SPSS vendor-generated file. IBM SPSS-origin real-file coverage remains open.
- No Actions run, no main write, no PR merge, no rStats.js integration.

- Local validation limitation: `node --check` passed for the validator script; this environment has no `Rscript` or `pspp-convert`, so the R fixture generator and end-to-end POR oracle were not executed. The manual GitHub Actions workflow is the required next execution point.

## Step 172 — 2026-12-06 full Actions validation passed

- User reported the manual workflow was green; independently verified run #163 / ID `47649675052`, conclusion success, on branch HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`.
- Fetched all job steps and logs. All 41 primary numbered steps succeeded, including TypeScript typecheck, 12 Vitest files / 180 tests, nine checksum manifests, browser build, and all existing format oracle comparisons.
- New PSPP step succeeded: GNU PSPP 2.0.0 generated a 4x4 POR fixture (820 bytes), and `readSpssPor()` matched the PSPP→SAV→haven public-API round trip. Log: `SPSS POR black-box comparison passed against PSPP public CLI: 4 rows x 4 columns; 820 bytes.`
- Automated PSPP-writer POR interoperability for the authored synthetic fixture is now passed. IBM SPSS-generated and archival POR sample compatibility remain separate open gates.
- No source code changed after this tested HEAD. No new Actions run, no main update, no merge, no rStats.js integration.
- Next priorities: seek a rights-cleared IBM SPSS-produced POR sample; obtain the complete official Stata `help dta` specification; continue the per-file provenance and Git-history audit.

## Step 173 — 2026-12-06 active-source provenance audit

- Created `PROVENANCE_AUDIT.md` with the 13-file active TypeScript source inventory, first creation commits, exact ReadStat MIT adaptation list, and project-authored binary source map.
- Inspected Git path history on retained pre-squash branch `work/basic-text-io` for active binary modules, the old text parser path, and manual fixtures. The original text parser files were removed from active paths and renamed into quarantine; active binary `src/types.ts` and `src/index.ts` were new files added after the old files were deleted. Their diffs show binary-only types and exports.
- Confirmed PR #1 description explicitly says the repository must not be described as wholly clean-room because of unresolved ReactiveStat corpus influence. This limitation remains open.
- Identified seven `test/fixtures/manual/` text data files. README describes them as independently authored, manual-only, and not loaded by Vitest, but individual provenance is not independently recorded. Exclude them from rStats.js transfer pending confirmation or recreation.
- Rechecked ARK YLT: current official download page links to SAV datasets; 2024 technical notes mention portable files, but no POR bytes or clear current endpoint were found. Registered ARK sources and recorded the discrepancy. No data file was downloaded or committed.
- Access-order deviation: the ARK public pages/search results were inspected before the new ARK IDs were appended to SOURCE_REGISTER.md. This was discovery-only, not implementation input; no parser/source code was consulted. Recorded explicitly.
- A limited fetch_commit diff request for the original text foundation commit returned the opening portion of its project-authored initial text specification while reviewing later replacement history. No quarantined parser source body was opened, no legacy material was used, and the specification excerpt is excluded from further work. This access deviation is recorded rather than omitted.
- No application/test code changed; no Actions run was dispatched. Run #163 remains the latest validated code checkpoint.

## Step 174 — 2026-12-06 rights-cleared POR candidate

- Identified a University of Southampton ePrints CC BY candidate: LifeLab trial dataset DOI 10.5258/SOTON/D1606; landing-page record lists `lifelabtrial.por` (939 kB) under Creative Commons Attribution.
- Registered the landing page, REST metadata endpoint, and OAI-PMH endpoint in SOURCE_REGISTER.md. The dataset was discovered by search before registration; this order deviation is recorded.
- Official page, REST metadata, and OAI-PMH endpoints were blocked/inaccessible from the current web/container environment. No verified binary URL or file ID was obtained; no data bytes were downloaded or inspected. No guessed URL.
- The candidate contains de-identified adolescent trial responses. If acquired later, use only ephemerally, do not expose row-level data or upload artifacts, and preserve CC BY attribution.
- Status: strong legal candidate, acquisition unresolved. Not yet a test fixture.
- No code changes or Actions dispatch.
