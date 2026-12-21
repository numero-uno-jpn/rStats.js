# Roadmap

> **Active-scope notice (2026-12-06):** The initial text-input implementation and its initial specification/tests have been quarantined because their historical provenance is unresolved. The active package entry point is binary-only. Text/CSV/TSV/line/scan functionality is deferred until independently reimplemented from registered public documentation and standards; historical completion checkboxes below describe prior work, not currently shipped APIs.

## Phase 0 — text input foundation (historical; quarantined)

The following checkboxes record historical work only. The corresponding implementation is excluded from the active package until a fresh independent rewrite is complete.

- [x] TypeScript project scaffold
- [x] UTF-8 / Shift_JIS byte decoding with automatic selection
- [x] Delimited-text parser with quoted fields and escaped quotes
- [x] CSV and tab-delimited convenience functions
- [x] Whitespace-delimited table reader
- [x] Line reader and token scanner
- [x] Initial unit tests

## Phase 1 — text compatibility (historical; quarantined)

The following checkboxes record historical work only. None of these text APIs are exported by the active package.

- [x] Establish approved source register, per-step evidence ledger, and quarantine unverified ReactiveStat corpus
- [x] Add repeatable public-API black-box oracle workflow and archive R 4.3.3 result batches
- [ ] Complete fixture-by-fixture provenance audit; replace any legacy fixture with unknown origin
- [x] Add optional comment handling and configurable decimal conventions
- [x] Add row-name import with automatic width-based detection and explicit override
- [x] Add R-style `checkNames` header repair and row-name `colClasses` slot handling
- [x] Add typed `scan` modes, separators/comments, and `readLines` line-limit/NUL options
- [x] Add scalar, recycled positional, and named column classes, strict conversion, and column skipping
- [x] Implement the documented supported subset of empty/missing-value and scalar conversion semantics using approved oracle evidence
- [x] Add a raw streaming delimited-record iterator over decoded chunks
- [x] Implement typed streaming delimited DataFrame reader over decoded chunks with explicit positional `colClasses`
- [ ] Expand encoding tests with real-world Japanese fixtures
- [x] Document current supported subset and intentional differences against R
- [ ] Expand oracle coverage across additional R versions/locales

## Phase 2 — file-format import

All readers should accept browser-compatible in-memory bytes (`ArrayBuffer` and typed-array views) and return the common `DataFrame` representation plus format metadata where needed. No runtime dependencies are permitted. Development dependencies are allowed and must remain license- and vulnerability-audited.

### 2A — common binary-reader architecture

- [x] Define `BinaryInput` normalization and bounded byte-reader primitives (endianness, offsets, slices, safe bounds checks)
- [x] Define a shared import result/metadata model for variable labels, value labels, formats, user-missing values, and source-format diagnostics
- [ ] Define structured parse errors (format, offset, section/record, variable when known)
  - Partial adoption: shared error classes and public type guard are exported; SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and SAS/SPSS compression helpers now attach format/code plus byte offset or section/record context for selected malformed-input and resource-limit paths. POR base-30 token and byte-stream failures now include additional context; remaining parser branches still need migration and consistency review before this gate is complete.
  - Partial adoption now also covers selected SPSS SAV dictionary and extension-record failures (including machine info, attributes, very-long-string widths/labels/missing values) and XLSX ZIP64 locator/EOCD/extra-field/central-directory validation. Stable codes and source-view offsets are added where the parser has reliable location information; remaining branches still require audit.
  - Additional SAV structured diagnostics now include subtype 11 variable-display validation and value-label association failures, with source offsets and dictionary record ordinals where known. This remains partial adoption; continue the consistency audit.
  - Partial structured diagnostics now include selected SAV header/case-data and XLSX local-header/payload failures in addition to dictionary/extension and ZIP64 checks. Remaining SAV row-decoding and XLSX decompression/metadata branches still require consistency review.
  - Selected SAV long-string row and XLSX raw-deflate errors now carry structured codes and reliable source locations; compressed SAV row diagnostics omit offsets when no exact source mapping exists. Continue the remaining decode/OOXML audit.
  - Structured SAV diagnostics now also cover variable-set, multiple-response, extra-product-info, and extended-case-count records; decoded text locations remain record-level when exact byte mapping is unavailable.





- [ ] Add independently authored minimal binary fixtures with provenance and checksum records
- [ ] Establish resource limits for decompression, row/column counts, string lengths, and malformed-input rejection

### 2B — target formats and order

- [ ] (Deferred; quarantined) Reimplement CSV/TSV compatibility independently from registered public API documentation and standards; do not reuse quarantined parser code or fixtures
- [ ] Stata `.dta` releases 102–119: use official StataCorp format documentation; cover byte order, typed values, labels, strL, release-specific layouts, and extended missing values .a–.z
- [x] SAS transport `.xpt` V5: single-member reader, 136/140-byte NAMESTR, IBM HFP, special missing values, metadata, and explicit/ambiguity-checked row count
- [x] SAS transport `.xpt` V8: single-member reader, long names/labels, LABELV8/LABELV9 formats and informats, IBM HFP, and ambiguity-checked row count
- [x] SPSS `.sav` / `.zsav` core reader: dictionary, numeric/string variables up to 255 bytes, variable/value labels, user-missing values, long names, and compression modes 0/1/2
- [ ] SPSS extended records: additional dictionary records and real-world oracle validation
- [x] SPSS `.por`: separate legacy portable-format reader and synthetic numeric/string tests; vendor-file and translation-table validation remain open
- [x] Excel `.xlsx` core reader: ZIP stored/deflate, workbook relationships, shared/inline strings, sparse cells, styles/date formats, 1900/1904 serials, browser-native decompression, resource limits, sheet selection, merged-range metadata, bounded deflate output
- [ ] Excel `.xlsx` vendor-produced workbook oracle validation and extended OOXML cases (merged cells, unusual date formats, large/multi-sheet workbooks)
- [x] SAS `.sas7bdat`: initial header/page/subheader/row parser implemented using the approved pinned MIT ReadStat adaptation; synthetic fixtures cover 32-/64-bit and little-/big-endian layouts. Vendor-file validation, legacy encodings, special missing values, and uncommon page variants remain open
- [ ] Verify every format with independently created fixtures and (where possible) black-box outputs from licensed reference software; do not use GPL package source as implementation input

### Explicitly out of initial scope

- Excel legacy `.xls` / BIFF
- Minitab, Systat, dBase, ARFF, EpiInfo, and other legacy formats exposed by `foreign`
- RDS and R workspace formats (separate future project)
- Write-side functions

## Phase 3 — streaming and scale

- [x] Streaming raw delimited records over decoded chunks
- [x] Typed streaming CSV/table DataFrame reader over decoded chunks (explicit positional colClasses; final DataFrame remains in memory; not out-of-core)
- [ ] Streaming/decompression design for large binary formats where the format permits it
- [ ] Browser memory/performance benchmarks with documented fixture sizes

## Clean-room and MIT release gates

- [ ] Every normative document and implementation source is listed in `SOURCE_REGISTER.md` with version, license/status, and permitted use
- [ ] Every implementation step has a `CLEAN_ROOM_EVIDENCE.md` entry
- [ ] Any permitted MIT code port has exact upstream commit/file provenance and preserved notices in `THIRD_PARTY_NOTICES.md`
- [x] Potentially influenced initial text parser files and tests are excluded from the active package tree and preserved only as non-compilable quarantine records; their historical Git objects remain and are not release inputs
- [ ] No unapproved or unknown-provenance code/data is carried into the MIT release
- [ ] Runtime dependency count is zero; development dependency licenses and vulnerabilities are audited
- [ ] Third-party notices are complete (or explicitly confirm no third-party code)

## Integration

This repository is temporary. Once the implementation and tests are ready, integrate them into `numero-uno-jpn/rStats.js` and retire this repository.


## Binary-format source gates (2026-12-05)

**Historical status note (2026-12-06):** This section records the pre-approval gate state. The SAS7BDAT container parser was subsequently approved for the exact MIT ReadStat file scope in SOURCE_REGISTER.md and implemented; SPSS POR was subsequently implemented as a separate reader from the registered public format documentation. Their current limits and remaining vendor-validation gaps are recorded in the implementation-status and binary-fixture sections below. The Stata DTA gate remains active.

- SPSS POR: textual format documentation is now registered (SPSS-POR-PSPP-001) with a PRONOM signature cross-check. The standalone parser is now implemented; vendor-produced files and independent translation-table validation remain open.
- SAS7BDAT: at the time of this entry, parser implementation was gated. This was superseded by the later exact-file MIT approval and implementation documented in SOURCE_REGISTER.md and THIRD_PARTY_NOTICES.md. The CC BY-SA 3.0 sas7bdat vignette remains excluded.
- Stata DTA: the public StataCorp PDF is only an overview and explicitly points to the in-product help dta for the programmer-level layout. Do not start DTA implementation until that official technical specification is obtained and registered.


## Binary-format implementation status (2026-12-05)

- **SAS7BDAT:** `src/sas7bdat.ts` now handles headers, page/pointer/subheader metadata, mixed-page row data, deleted rows, moved rows, and RLE/RDC dispatch. Synthetic coverage includes 32-/64-bit and both byte orders. A haven 2.6.0 public-API SAS7BDAT file (4 × 3) now passes end-to-end; this is not a SAS-vendor-generated fixture. Uncommon variants, legacy encodings, and special missing values remain open.
- **SPSS SAV/ZSAV:** record 7 subtypes 5, 7, 10, 11, 14, 16, 17, 18, 19, 21, and 22 are parsed for variable sets, multiple-response sets, extra product/source text, display parameters, attributes, extended case counts, very-long-string widths, long-string value labels, and long-string missing values. Short and long variable-name case is preserved. Haven public-API SAV/ZSAV comparisons and an external Curtin instructional SAV sample (10 × 7) pass; the sample is not IBM-certified. VAX D remains limited to uncompressed little-endian files.
- **SPSS POR:** a separate `src/spss-por.ts` reader is now present and exported as `readSpssPor`. It parses the portable header/translation table, base-30 numbers, dictionary tags, labels, missing values, notes, and cases. Synthetic tests are present; vendor-produced POR validation and unusual translation tables remain open.
- **Stata DTA:** still blocked pending the full official Stata programmer specification for targeted releases.
- **XLSX:** ZIP64 single-disk support, sheet selection, merged-range metadata, styles/date serials, shared/inline strings, bounded ZIP/deflate, and CRC checks are implemented. A readxl public-API sample workbook (71 × 2) passes; vendor-produced workbook validation and broader OOXML/date/locale cases remain open.

GitHub Actions CI is an active required gate: pushes to `work/basic-text-io` and PR events against `main` run Node 22, `npm ci`, typecheck, Vitest, build, and archived checksum verification. Do not manually dispatch routine runs; inspect the exact tested SHA.


## XLSX continuation (2026-12-05)

The first coverage expansion is implemented: self-closing empty rows are retained; merged ranges and workbook sheet count are exposed as metadata; non-first sheet selection is covered; parsed-cell limits are enforced incrementally; ZIP local/central entry names and flags are compared. Merged values are not filled across cells. Vendor-produced workbook comparison, ZIP64, unusual locale/date formats and additional real-world edge cases remain open.


- ZIP64 single-disk end records, locators, and per-entry 64-bit size/offset fields are now implemented under existing safe-integer and uncompressed-size limits. Multi-disk and encrypted ZIP64 variants remain unsupported.


## Text-reader status and release gate (2026-12-06)

- The current text-input suite contains 132 test cases in 764 lines (test/text-input.test.ts, blob e3d4f431854bacc181f8cf809982eb8fcfafb4d9). The 12 initial baseline fixture examples have been re-authored with new values; the original blob remains in Git history. Inputs are inline strings/byte arrays; no external CSV/TSV fixture files are loaded.
- Implemented scope: UTF-8/Shift_JIS-compatible decoding; delimited/CSV wrappers; whitespace tables; line reading; scalar token scanning; raw decoded-chunk record streaming; typed decoded-chunk DataFrame streaming with exact positional classes. Typed streaming returns a complete in-memory DataFrame at EOF and is not out-of-core.
- Recent documented corrections: scan hexadecimal numeric parsing; delimited hexadecimal numeric inference; R 4.3.3 scan integer overflow error (the current R-DOC-002 text conflicts and the discrepancy is documented); newline-separator scan CR/LF/CRLF handling, blank-line policy, and quote defaults.
- Explicit scan gaps remain: list-valued what, n/nmax/nlines, skip, flush, fill, multi.line, skipNul, quiet, allowEscapes, file/connection inputs, complex/raw modes, and C-style escape processing. The blankLinesSkip option is currently scoped to newline-separated input.

- Fixture replacement does not resolve the PR #1 statement that the implementation itself was informed by the ReactiveStat corpus. Historical source influence for the initial text parser files remains unverified; do not claim clean-room release status until reconciled.
- **Validation gate not passed:** current changes have not been run through Vitest, TypeScript typecheck, or build in a local project runtime. No current-format real-world Japanese fixture suite or cross-version/locale R oracle matrix has been completed. Do not describe the text reader as fully validated.
- **Provenance gate not passed:** the historical inline fixtures still contain unknown-origin cases; the fixture manifest distinguishes documented/oracle-backed behavior from project-only regression cases. The existing PR #1 description claims the ReactiveStat CSV corpus was used as an implementation source, while the current policy quarantines it and the fixture manifest excludes it from new work. Historical access/derivation has not been reconciled; do not claim the corpus was never opened or used until that conflict is resolved.
- PR #1 remains Open/Draft. Merge commit `63a4cf672ffd9ea141f4c8bfb077e6193aa9b262` on the work branch includes the current main tip as second parent while preserving the work tree; compare reports behind=0 and GitHub reports mergeable=true. No application code was promoted to `main`; do not merge the Draft PR without explicit authorization.



## Stata DTA specification gate (2026-12-06)

- StataCorp's public File formats .dta PDF is only an overview and explicitly directs programmers to the installed help dta file for complete technical details. The online help.cgi?dta_119 endpoint could not be accessed through the available browser interface.
- StataCorp's documentation page confirms that complete manuals are shipped with Stata installations and accessed through the Help menu. The official StataNow 19 installation qualification report lists dta_120.sthlp and dta_121.sthlp as installed help files, in addition to earlier version-specific files.
- **DTA implementation remains blocked.** Do not infer binary layout details from pandas, haven, pyreadstat, Dataverse, Library of Congress, or other third-party implementations/descriptions. Do not inspect R/GPL source. Obtain the official Stata help/specification files for the intended target versions before implementing.
- The previously recorded target range 102–119 needs a scope decision: the official StataNow 19 installation report shows version-specific help files 120 and 121. Do not silently expand or truncate the supported range; confirm whether the project targets 102–119 or also 120/121.
- This is a source-availability gate, not an implementation failure. No DTA parser code was changed.



## Binary fixture and interoperability gate (2026-12-06)

- The active Vitest suite has 102 tests across 11 files. Binary unit tests include File API replay of reconstructed manual-style fixtures: the SAS7BDAT payload matches its historical SHA-256 exactly; POR and VAX D equivalents are newly generated and separately checksummed. The format-oracle workflow also compares generated/downloaded real bytes against documented public APIs.
- SAS7BDAT covers 32/64-bit and little/big-endian synthetic page layouts, plus project-authored end-to-end RLE/RDC compressed mixed-page fixtures. Vendor-generated compressed SAS7BDAT files across versions and encodings remain an open interoperability gate. The haven 2.6.0 public-API file (4 × 3) and SAS Software GitHub-distributed `Sample_Data_18.sas7bdat` (15 × 3) both pass. The latter is 64-bit little-endian, uncompressed, 131,072 bytes, SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`; it is a SAS-distributed sample, not proof for every SAS version/compression mode. The 9,216-byte manual SAS7BDAT payload also matches its historical SHA-256 and loads through the browser File API.
- XPORT V5/V8 and SAV/ZSAV pass haven public-API comparisons; an external Curtin University SPSS tutorial sample (10 × 7) also passes with its SHA-256 pinned. XLSX passes the readxl `datasets.xlsx` sample (71 × 2) and Microsoft-distributed Financial Sample workbook (700 × 16; pinned SHA-256, downloaded only in CI). This is not Excel-version certification. SPSS POR still has synthetic fixtures only; a 559-byte manual-equivalent POR file is loaded through the browser File API but does not match the unavailable archive's historical hash. The VAX D SAV manual-equivalent file also loads, but its hash differs from the historical archive record. IBM's official sample-file documentation says `.sav` samples are installed with the product and provides no public binary download; it does not list a `.por` sample. These results are not full vendor-version certification.
- **Binary validation gate not passed:** acquire vendor-produced files (or a vendor-authorized reproducible generation procedure) for each supported format and representative versions, encodings, metadata, missing-value, and compression modes. Verify redistribution permission or keep the files outside the repository with a documented reproducible test procedure.
- Do not substitute files generated by unapproved third-party readers as vendor evidence. Do not use the quarantined ReactiveStat corpus.
- DTA remains separately blocked pending the official Stata programmer help/specification and a decision about format versions 120/121.



## CI workflow consistency audit (2026-12-06)

- The CI workflow's Node 22 runtime matches package.json's Node >=22 engine. Its typecheck/test/build commands match the declared scripts, and npm ci consumes the committed lockfile. The automatic lockfile commit is restricted to work/basic-text-io; no workflow writes to main.
- The format-oracle workflow generates/compares SAS7BDAT via haven 2.6.0 and a pinned SAS Software GitHub sample, XPORT V5/V8 and SAV/ZSAV via haven public APIs, the external Curtin SPSS sample via haven, XLSX via readxl, and the Microsoft-distributed Financial Sample workbook via readxl. It does not generate SPSS POR.
- The R compatibility workflow is a separate black-box probe workflow; it is not a substitute for the normal CI test/typecheck/build gate.
- No workflow was manually dispatched. Automatic push/PR CI and the separate format-oracle workflow have run successfully on the exact commits recorded below.



### Existing black-box artifact reviewed (run 47537942487)

- Successful format-oracle run 47537942487 (artifact 15940122911) generated XPORT V5/V8 and SPSS SAV none/byte/ZSAV files through haven 2.5.4 public APIs and compared them successfully. It also compared the readxl package's datasets.xlsx sample (71 × 2) through readxl 1.4.3; that comparison passed.
- All six archived file checksums were verified. This provides reproducible R/public-API black-box evidence for those exact cases, but not vendor-generated evidence.
- The artifact contains no SAS7BDAT or SPSS POR file. Those gaps remain open; do not infer that the successful oracle run validates them.



## Current automated validation state (2026-12-06)

- CI is active. Latest exact-head run `47579711381` (#1038) passed on `0a26a5a53e4c22fd854bfed200b716036f2a3c6f`: `npm ci`, typecheck, 11 test files / 102 tests, build, and all nine archived R-oracle checksum manifests.
- Format-oracle run `47579568204` (#71) passed on workflow SHA `ded04a30a551974be2d686757a668d639d0a05ce`: SAS7BDAT via haven (4 × 3) and SAS-distributed sample (15 × 3, 64-bit little-endian, uncompressed), XPORT V5/V8, SAV/ZSAV, Curtin SPSS sample (10 × 7), readxl XLSX sample (71 × 2), and Microsoft Financial Sample (700 × 16). SAS SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`, Curtin SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`, and Microsoft SHA-256 `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196` were verified. Artifact digest: `7a55bb468999df18aba849a9b599f8b3398be0935be5ad093ffee177c872d71d`.
- Oracle artifact `15957995812` was downloaded and its `SHA256SUMS.txt` manifest independently verified. It contains the haven-generated SAS7BDAT, XPORT V5/V8, SAV/ZSAV, and readxl XLSX fixture; the SAS-distributed sample, external Curtin `.sav`, and Microsoft Financial Sample workbook were intentionally not included.
- The latest R compatibility workflow run `47579027931` (#72) succeeded on exact work HEAD `9b45fe5246fd56bd90267863ba3714bb7e8ff8be`; it is a black-box probe, not a parser test/typecheck/build.
- Current branch head has green exact-head CI. Remaining gates are recovery of the original historical fixture ZIP (SAS7BDAT payload is byte-identical and loaded; POR/VAX D equivalents are loaded but not byte-identical), broader SAS-version/compression/encoding samples, IBM SPSS sample files from a licensed installation (the public docs only say they are installed with the product), SPSS POR real-file validation, Excel-version-specific evidence beyond the Microsoft-distributed workbook, Stata DTA official programmer specification and 120/121 target decision, full format/edge-case coverage, and integration review before rStats.js transfer. PR #1 remains Open/Draft; do not merge without explicit authorization.



- Structured malformed-input diagnostics now cover additional SAS7BDAT page/subheader/row/pointer paths and XPORT V5/V8 observation-data and V8 long-label sections. This remains an incremental error-surface migration; SPSS POR and shared binary/compression primitives still need review.


- Structured diagnostic coverage has been extended through XLSX worksheet row/merge/dimension validation and SPSS SAV numeric/name paths. The active parser throw-site audit now distinguishes malformed-file diagnostics from caller-option and runtime-availability errors. Continue the final cross-reader code/offset consistency audit; vendor interoperability and release gates remain open.


- Step 141 completed the active-reader structured-error consistency audit. Remaining native errors are caller-option/runtime/generic-cursor conditions; malformed-format errors use structured subclasses. Next work should target the next unblocked interoperability/release gate, not declare completion. DTA remains blocked pending official Stata programmer documentation and a 120/121 scope decision.


## SPSS POR real-file acquisition note (2026-12-06)

- ANES official 1948 Time Series page lists a POR download (662 cases, 65 variables), but its linked download endpoint was inaccessible through the available tooling. No file was obtained.
- A memisc vignette describes a bundled NES1948.POR sample (67 variables, 662 cases), but bundled-data provenance/licensing and its difference from the official ANES release are unresolved. Do not use it until those are confirmed; no package archive/source was accessed.
- HRSA NPDB offers an SPSS portable public-use file, but the official Data Use Agreement prohibits re-identification and reposting. Do not acquire or include it as a fixture without explicit review.
- POR remains synthetic-only. Prefer the ANES 1948 sample if a lawful retrieval route is established; otherwise obtain a user-provided sample with redistribution/testing permission.


- Step 145 adds synthetic end-to-end coverage for deleted-row bitmaps, moved uncompressed/compressed row references, and early uncompressed pointer validation. Exact CI passed 12 files / 161 tests. Format-oracle run `47593648257` passed all registered haven/readxl/SAS-distributed/Curtin/Microsoft sample comparisons. Vendor-generated compressed SAS7BDAT and real SPSS POR remain open gates.


- Step 146 adds 64-bit little-/big-endian malformed pointer range tests and source-offset base propagation; out-of-safe-range values use `INTEGER_OUT_OF_RANGE` with the exact input-view field offset. Exact CI passed 12 files / 163 tests; format-oracle run `47594055051` remains pending at this checkpoint.


- Step 147 adds 64-bit little-/big-endian SAS7BDAT end-to-end RLE/RDC compressed mixed-page fixtures. Exact CI passed 12 files / 167 tests. The preceding format-oracle run `47594055051` passed all registered black-box comparisons; Step 147 itself changes tests/docs only. Vendor-generated compressed SAS7BDAT remains open.


- Step 151 adds synthetic 64-bit little-/big-endian moved-row references to compressed RLE/RDC payloads. Exact CI passed 12 files / 171 tests. The prior format oracle passed on the preceding implementation head; Step 151 changes tests only. Vendor-generated compressed SAS7BDAT remains open.


## SAS 9.4 compressed interoperability candidates (2026-12-06)

- Registered two SAS 9.4-generated sample files from `Fred-Wu/anotherSAS7bdat` at pinned commit `31c69efe4b99fb608fbe55a8d9b67eaa35b843ef`: one RLE (`COMPRESS=CHAR`) and one RDC (`COMPRESS=BINARY`). The upstream README states each contains 120 rows with numeric, Unicode, date/time, label, and ordinary/special missing-value examples.
- Only the two raw binary data files and README/license metadata are admitted. The upstream repository contains ReadStat-derived parser code; that code is explicitly excluded and must not be inspected or used. No source archive is downloaded.
- Added both files to the manual-only format-oracle workflow. It downloads raw files by immutable commit, records file sizes and SHA-256, compares haven public API output against `readSas7bdat`, and does not upload or commit the sample data.
- **Pending:** the manual workflow has not been dispatched. Do not mark SAS 9.4 compressed interoperability as passed until the exact run succeeds. Real SPSS POR and Stata DTA official-help/scope gates remain open.

## Consolidated manual validation workflow (2026-12-06)

- The manual format-oracle workflow now includes the normal CI gates: locked dependency installation, TypeScript typecheck, complete Vitest suite, archived R-oracle checksum verification, and browser build, followed by the external interoperability probes.
- User-dispatched run `47598006328` (#157) passed on exact HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`: typecheck, 12 Vitest files / 171 tests, nine archived checksum manifests, browser build, and all configured public-API comparisons.
- The run verified SAS 9.4-described third-party-hosted RLE/RDC samples (120 × 8 each) and the official SAS Viya census sample (78 × 8, 64-bit little-endian, uncompressed; SHA-256 `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`). The Viya file is vendor-distributed but uncompressed; the SAS 9.4 sample files are not claimed as vendor-distributed.
- XPORT V5/V8, SPSS SAV/ZSAV, Curtin SAV, readxl datasets.xlsx, and Microsoft Financial Sample comparisons also passed. Detailed checksums and limits are recorded in WORKLOG Step 158 and CLEAN_ROOM_EVIDENCE Step 158.
- The workflow remains manual-only with concurrency cancellation. No additional run is needed for documentation-only changes. Real SPSS POR, compressed SAS-vendor sample, official Stata help/scope, final legal review, and rStats.js integration remain open.

## SPSS POR boundary coverage expansion (2026-12-06)

- Added regression coverage for input-byte, string-length, and cell-count limits; invalid column-limit options; nonzero-offset typed-array input views; and truncated portable-token streams. The spec records these guarantees.
- This change is test/spec only; parser implementation is unchanged. The three new tests have not yet been run by Actions.
- The latest green consolidated workflow remains run `47598006328` on exact earlier HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f` (12 files / 171 tests, typecheck, checksums, build, and oracle comparisons). Run the single manual workflow against the current branch after the test batch is complete.
- A real SPSS POR sample remains unavailable. The official ANES 1948 page exposes a POR download, but its direct endpoint remains inaccessible through available retrieval; no data file was acquired. The ANES public-use terms require research/statistical use, prohibit use of respondent identities, and request citation.
- DATA-FIXTURE-006 is classified as third-party-hosted SAS 9.4-described data, not vendor-distributed. Both RLE and RDC comparisons passed in Step 158; no redistribution claim is made.



## Actions budget policy (2026-12-06)

- `.github/workflows/r-compat.yml` was changed to manual `workflow_dispatch` only after a push-triggered run (#88) proved unnecessary for source-register-only changes; that run succeeded with no oracle-output change.
- `.github/workflows/format-oracle.yml` remains manual-only. `.github/workflows/ci.yml` runs on PR opened/reopened/ready-for-review events and manual dispatch, not every push or synchronize.
- Do not run the R compatibility probe for binary-reader work. Batch the full format oracle once after a coherent code/test set is complete.



- Step 161 adds synthetic 80-column CR/LF folding coverage to the SPSS POR reader. Together with Step 159, four new POR tests are pending the next consolidated manual run; no parser implementation changed.


## Latest consolidated validation — 2026-12-06 (Step 162)

- Run 47599162189 (#158) passed all 38 steps on exact work HEAD 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700.
- Vitest: 12 files / 175 tests; typecheck, browser build, nine archived checksums, and all configured black-box format comparisons passed.
- This validates the four new SPSS POR boundary tests added in Steps 159/161. It does not close the real POR sample gate or certify untested vendor/version combinations.
- Artifact 15965984165, SHA-256 f32cf197a463bf0b2ae54edf836a0c0af8a229bd3ed395c4730a35a66a1d970c.
- Keep Actions manual/batched. No additional run is needed for documentation-only updates.



- Step 163 adds explicit classic ZIP and ZIP64 tests for per-entry and aggregate uncompressed-size limits, including invalid option values. Test/spec-only; pending the next batched full validation.



- Step 164 closes a ZIP-reader consistency gap: local and central CRC/size fields are now checked when bit 3 is clear, including ZIP64 local size extra fields. Data-descriptor entries remain supported. New structured diagnostics and regression tests are pending the next consolidated manual run.



- Step 164 also validates bit-3 data descriptors (CRC-32 and 32-/64-bit sizes) against the central directory for classic ZIP and ZIP64. Valid and corrupted descriptor fixtures are included; pending the next manual full-validation run.


- Step 164 test batch is complete and ready for one consolidated manual validation: expected 12 test files / 179 tests. Includes local/central header CRC and size consistency, ZIP64 local extra validation, and signed/unsigned data descriptor integrity. No Actions run has been dispatched for these changes.



## Latest consolidated validation — 2026-12-06 (Step 166)

- Run #160 (47600330559) passed all 38 steps on exact work HEAD 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7.
- Vitest: 12 files / 179 tests; typecheck, browser build, nine archived checksums, and all configured black-box format comparisons passed.
- This validates the Step 163–165 XLSX ZIP expansion-limit, local/central consistency, ZIP64 extra-field, data-descriptor, and Deflate overflow regression coverage.
- It does not close real SPSS POR interoperability, Stata DTA official specification/version scope, complete version/encoding coverage, legal review, or rStats.js integration.
- Actions remain manual/batched; documentation-only updates do not require another run.


## 2026-12-06 — final-validation preparation (Step 168)

The work branch now includes the latest main history through a non-force-forward merge commit while preserving the work-branch tree. The next single manual consolidated workflow must validate the current exact HEAD, including Step 167 SPSS SAV character-encoding record tests (expected 12 files / 180 tests). A green run is necessary but not sufficient for release: real SPSS POR interoperability, DTA specification/scope decision, final license/provenance review, and separate rStats.js integration remain explicit gates.


## Latest consolidated validation — 2026-12-06 (Step 169)

- Run #162 (`47601322692`) passed all 38 steps on exact work HEAD `22a081f559976751dff7facfd524bb75508422d1` (workflow_dispatch).
- Vitest: 12 files / 180 tests; TypeScript typecheck, browser build, nine archived checksum manifests, and all configured black-box comparisons passed.
- Confirmed comparisons include SAS7BDAT public/haven samples (including RLE/RDC), XPORT V5/V8, SPSS SAV/ZSAV, external Curtin SAV, readxl XLSX, and Microsoft Financial Sample XLSX.
- Step 167 SPSS SAV subtype-20 encoding-record validation is now included in the exact-head green run.
- Remaining limitations: real SPSS POR interoperability, DTA not implemented pending official programmer specification and version scope, broader format/version/encoding coverage, final legal review, and separate rStats.js integration. Do not overstate the run as universal conformance.
- PR #1 reports mergeable=true / clean. The exact run and limitations are recorded in the PR. No merge/main write was performed; documentation-only updates do not require another Actions run.


## Post-merge roadmap checkpoint — 2026-12-06

The PR #1 binary-reader implementation is now integrated into `main` by squash merge `fe9c72f704ff8c797f553e6fcef75bea48043d90`. The exact pre-merge work head `22a081f559976751dff7facfd524bb75508422d1` passed full workflow run #162 (`47601322692`): all 38 steps, 12 Vitest files / 180 tests, typecheck, browser build, nine archived checksum manifests, and configured public-API comparisons. This is a validated checkpoint, not universal format certification.

### Remaining priority gates

1. **SPSS POR real-file interoperability:** parser and synthetic tests exist; no legally cleared real POR file has yet been acquired. Public sample routes screened on 2026-12-06 did not establish an unrestricted file. Continue acquisition; if no eligible file can be found, explicitly leave the gate open and do not claim real-file compatibility.
2. **Stata DTA:** not implemented. Stata's official Release 19 PDF directs implementers to the complete installed `help dta` file. Obtain and register that official technical specification before selecting a target release or implementing. Versions 120/121 remain an unresolved scope decision.
3. **License/provenance:** complete file-by-file audit of active project-authored modules, exact ReadStat MIT adaptations, dependency notices, fixtures, workflow dependencies, and Git history. The quarantined legacy text-parser provenance remains unresolved; do not label the entire repository clean-room.
4. **Further compatibility/security:** after the gates above, continue format-version/encoding coverage, malformed/truncated inputs, resource limits, and public-API comparisons with authorized samples.
5. **rStats.js integration:** separate future task requiring explicit approval; not part of this phase.

No Actions run is required for this documentation-only checkpoint. Keep workflows manual/batched.


### POR oracle harness added — 2026-12-06

A manual-only black-box test now creates a real PSPP-written `.por` file from a project-authored synthetic dataset and compares the TypeScript reader against the PSPP→SAV→haven public-API round trip. This adds an independent writer/reader path without importing third-party dataset content. The harness is committed but unexecuted. It does not close the IBM SPSS vendor-file gate; that remains open until an externally distributed, rights-cleared POR sample is tested.

### Validation update — 2026-12-06

The manual full validation run #163 (`47649675052`) passed on `work/post-merge-por-dta-audit` HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`. All 41 primary steps passed, including 12 Vitest files / 180 tests, typecheck, browser build, nine checksum manifests, and all configured format oracles. The new PSPP 2.0.0 POR oracle passed on a generated 820-byte, 4x4 POR fixture. Mark only PSPP-generated synthetic-fixture interoperability as verified; IBM SPSS-produced and archival POR coverage remain open.


### File-level provenance audit — 2026-12-06

Added `PROVENANCE_AUDIT.md` with an inventory of all 13 active TypeScript files, first-creation Git history on the retained pre-squash work branch, the exact five ReadStat MIT adaptations, and the fresh binary-only replacements for `src/types.ts` and `src/index.ts`. The original text parser remains quarantined and historical corpus influence remains unresolved. The seven manual text fixtures are not loaded by Vitest and are excluded from rStats.js transfer pending independent provenance confirmation. This is a preliminary evidence map, not legal certification.

### External POR acquisition lead — 2026-12-06

A strong CC BY candidate is now identified at University of Southampton ePrints (LifeLab trial, DOI 10.5258/SOTON/D1606; 939 kB `lifelabtrial.por`). The official page/API is currently blocked from this environment, so no bytes were obtained. This is not yet an acquired fixture. Retry only with a verified official download URL or a user-provided file; keep it ephemeral and preserve CC BY attribution.
