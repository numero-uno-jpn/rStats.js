# Development Handoff

This file is the mandatory entry point for every development session on `work/post-merge-por-dta-audit`.

## Current post-merge starting point — 2026-12-06

- Repository: `numero-uno-jpn/rDataIO.js` (private).
- `main` HEAD: `fe9c72f704ff8c797f553e6fcef75bea48043d90` (PR #1 squash merge).
- PR #1: closed and merged; merge commit matches the main HEAD above.
- Latest validation: workflow run #163 (`47649675052`), successful on exact tested HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`; all 41 primary steps passed, including typecheck, 12 Vitest files / 180 tests, browser build, nine checksum manifests, all configured public-API comparisons, and the PSPP-generated POR oracle. Later branch commits are documentation-only.
- Current development branch: `work/post-merge-por-dta-audit`; immediately before this handoff refresh its HEAD was `b9a4e676d1ed57b8b3921cc7aba42ff2b71a81ff` (Steps 170–174, documentation-only after the tested code SHA). This refresh is also documentation-only; fetch the live ref at the next startup. The branch remains based directly on the merged main commit. Do not push directly to main.
- Integration destination remains `numero-uno-jpn/rStats.js`; do not integrate during this work.
- Active package scope: binary readers only (SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV/POR, XLSX, shared binary primitives).
- Open gates: IBM SPSS-produced/external archival POR interoperability; complete official Stata DTA programmer specification and version scope; final legal review of file-level provenance and the legacy text-history limitation. Preliminary active-source inventory is in `PROVENANCE_AUDIT.md`.
- The earlier PR #1/Step 169 notes below are historical records and must not override this post-merge state.

## Latest validated checkpoint

- Workflow: Full validation and statistical format black-box oracle
- Run #163 / ID `47649675052`, conclusion success, exact tested SHA `86f48147e83966b0c7278f4087e315f69f8ec461`.
- All 41 primary steps passed; Vitest 12 files / 180 tests; PSPP 2.0.0 generated and compared an 820-byte 4x4 POR file successfully.
- Current branch HEAD may be later because of documentation-only audit commits. No parser/test/workflow source changed after the tested SHA; do not rerun Actions for docs-only updates.
- Current branch HEAD immediately before this handoff refresh: `b9a4e676d1ed57b8b3921cc7aba42ff2b71a81ff`; this refresh does not change application/test/workflow code.

## Session startup

1. Fetch current GitHub refs and verify `main` and `work/post-merge-por-dta-audit` HEADs.
2. Read this file and `WORKLOG.md` on main, then on the current work branch.
3. Read `CLEAN_ROOM_EVIDENCE.md`, `SOURCE_REGISTER.md`, `ROADMAP.md`, `THIRD_PARTY_NOTICES.md`, and `DEPENDENCY_LICENSES.md` on the current work branch.
4. Resume the next action in the latest WORKLOG entry; actual GitHub state takes precedence over stale notes.
5. At each milestone update WORKLOG, this handoff, and the evidence ledger.

## Repository and mandatory boundaries

- Development branch: `work/post-merge-por-dta-audit`.
- Never modify main directly. Do not merge to main without reporting the work and obtaining explicit approval.
- Do not inspect R or GPL package implementation source, source mirrors, function bodies, debugger output, decompiled output, or the quarantined ReactiveStat corpus.
- Legacy text-input records under `quarantine/legacy-text-input/` are inert `.txt` records. Do not inspect them, compile them, export them, or use them as implementation references.
- ReadStat-derived modules are MIT adaptations only within the exact file/function scope in `THIRD_PARTY_NOTICES.md`; this is not an independent clean-room implementation.
- Do not claim the whole repository is clean-room: historical ReactiveStat influence remains unresolved.
- Keep synthetic fixtures, vendor-generated files, and black-box oracle comparisons distinct.
- DTA remains blocked until complete official technical documentation is available. Do not infer the format from third-party reader source.
- Keep Actions manual and batched. Do not trigger CI on each commit; do not claim a check passed unless its exact tested SHA is confirmed.
- Do not perform rStats.js integration in this phase.

## Historical CI checkpoints — 2026-12-06

The user-provided CI run failed in TypeScript typecheck at `test/spss-sav.test.ts:457-458` because the optional `boundary.columns.long_score` property was indexed without narrowing. This was fixed in commit `4a2265bebc80d44987ef091b715294e82076a900` by checking the column exists before indexing. CI run `47573371974` is associated with that exact head; dependency installation succeeded and typecheck was in progress at the last check. Recheck the run and continue fixing any subsequent failures. Do not infer tests/build/checksum success from the typecheck fix alone.

## Latest CI checkpoint — 2026-12-06

The VAX D boundary test TypeScript error was fixed in `4a2265bebc80d44987ef091b715294e82076a900`; CI run `47573371974` confirms `npm ci` and `npm run typecheck` succeeded. The same run's `npm test` failed with 12 cases: 5 SAS7BDAT synthetic fixture/limit tests, 4 SPSS POR portable signature/limit tests, 2 SPSS SAV multiple-response/very-long-string fixture tests, and 1 XLSX CRC test. The XLSX CRC test was corrected in `64fb98b8133b01c43bb968e7917ad4919ad666a0` to mutate an actual local-entry payload and assert CRC failure; that correction has not yet been validated by a later run. Investigate all remaining failures from the fixtures and format contracts; do not weaken assertions. Build/checksum were skipped because the test step failed. Recheck latest PR head and run a new full CI after corrections.

## Test-fixture corrections awaiting CI — 2026-12-06

- XLSX CRC test: changed to corrupt a byte in the first ZIP local-entry payload and assert CRC mismatch (`64fb98b8133b01c43bb968e7917ad4919ad666a0`).
- SPSS POR tests: the synthetic reverse translation table previously contained CR/LF values that the POR reader correctly treats as line separators. Test-only fixture now remaps those unused control indexes away from CR/LF (`d5bc5f2ca6329bfe1a31770a72c097338eaea93e`).
- Neither correction has been validated by a later CI run. Remaining SAS7BDAT and SPSS SAV failures still need investigation; do not weaken test assertions.

## Latest CI checkpoint — 2026-12-06 (follow-up fixes)

Reviewed failed run `47573371974`: install/typecheck passed; Vitest reported 83 passed and 12 failed; build and checksum steps were skipped. Corrected SAS7BDAT synthetic fixture DataView offsets, SPSS POR fixture portable byte mapping, SPSS SAV tab/NUL width parsing and truncated-count fixture, and XLSX CRC test to corrupt the actually-read workbook entry. Commits: `3f8fb67`, `b7531b5`, `e8f820c`, `99457ce`, `12a8b19`. These changes await a fresh exact-head CI run. Do not treat the prior run as validation of these changes. No merge or main source promotion.

## Current release gates

- Active scope remains binary-only: SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV/POR, XLSX, and shared binary primitives. Legacy text-input material remains quarantined as inert .txt; do not inspect or integrate it.
- The latest completed CI run is 47573371974, testing merge ref 63b9c2e7a1a1847af492e76740732915395c2a36 with work head 4a2265b.... npm ci and npm run typecheck passed; Vitest reported 83 passed / 12 failed; build and checksum verification were skipped.
- A separate Statistical format black-box oracle run (47573927447) passed at work commit 99457ce8ab87112bca58346a92f8b0cb2578909d, including browser build and R public-API comparisons for XPORT V5/V8, SAV/ZSAV, and XLSX. It is not the PR CI workflow and does not run Vitest; it predates the latest XLSX CRC test correction.
- Follow-up fixes are committed on work/basic-text-io through handoff commit 7862d63bef858020632ad797d46eeaa865104a43: SAS7BDAT fixture subarray offsets, SPSS POR portable translation fixture mapping, SAV long-string width separator parsing, SAV truncated-count fixture, and XLSX CRC test targeting. These changes have not yet been validated by a new CI run.
- PR #1 remains Open/Draft. GitHub reports mergeable=false and the work/main histories remain divergent; recheck with compare_commits before any integration. No binary reader implementation has been merged to main.
- GitHub Actions is enabled and the read-only PR workflow exists on main and the work branch. API-authored updates have not generated a run for the latest head; a normal user-originated commit/push from GitHub Web UI to work/basic-text-io is required to trigger the PR synchronize event. After that, inspect the run against the exact merge ref/head and continue fixing failures.
- The fixture archive contains six R/public-API black-box oracle files and three synthetic manual binary files (SAS7BDAT, SPSS POR, VAX D SAV); all nine checksums passed archive-integrity verification. This is not parser validation. Vendor-generated interoperability samples remain missing.
- Manual loading of every archived fixture, build, checksum CI on the current head, vendor interoperability, licensing/provenance review, and main/work history reconciliation remain release gates.

A request to promote to `main` does not waive validation, licensing, provenance, or interoperability requirements. Keep the PR Draft until the active binary tree passes typecheck, tests, build, and manual fixture loading. Then merge through the normal PR flow; do not force-push or rewrite history.


## Latest CI checkpoint — 2026-12-06 (user-triggered run)

- The user made a normal GitHub Web UI commit, and Actions started on exact work head `370daf6df932a916b0b29043f92d27bc16ff36b2` (push event; run `47575493493`).
- `npm ci` passed. `npm run typecheck` failed at `test/xlsx.test.ts:249` with TS2532 because the CRC test indexed a possibly-undefined byte after asserting the offset separately. Vitest, build, and checksum steps were skipped.
- Corrected the test-only mutation to use a non-null assertion on the byte index, preserving the CRC test behavior. Fix commit: `e008fed604dd6722bf1d65cdf1022ec7d6e37447`.
- This fix has not yet been validated by a new CI run. Recheck the exact latest head and Actions after a user-originated push; do not claim typecheck/test/build/checksum success.
- No R/GPL package source or quarantined legacy corpus was accessed. No parser implementation changed. Main remains untouched; PR #1 remains Open/Draft.


## Latest verified CI — 2026-12-06 (all required workflow steps green)

- Exact tested work-branch HEAD: `0d7f0a8112c3d80e11775622fc31cf6b0fbe7e3b`.
- Full PR CI run: `47576019303` (run number 902), conclusion `success`.
- All workflow steps passed: `npm ci`, `npm run typecheck`, `npm test` (11 test files / 95 tests passed), `npm run build`, and all archived R-oracle checksum manifests.
- Root causes fixed on the work branch: POR synthetic encoder now applies the reverse translation table and pads the vanity header with ASCII spaces; POR label fixture uses the base-30 value matching its asserted numeric label key; POR overflow fixture uses valid base-30 exponent digits. SAV long-string width parser now recognizes decimal widths; the synthetic width extension now ends with an actual NUL byte. The temporary diagnostic row-width message includes observed/expected sizes.
- Relevant fix commits include `9221d819`, `bdc8d9db`, `0d419f39`, `5732936c`, `939b1455`, `1812a78b`, `dacc7bac`, and `0d7f0a81`.
- This establishes green automated CI for the exact head only. It does not close the remaining release gates: manual loading of archived fixtures, vendor-generated interoperability samples, licensing/provenance review, and main/work history reconciliation.
- PR #1 remains Open/Draft. Do not merge or promote application code to main without explicit authorization and completion of the remaining gates. No R/GPL implementation source or quarantined legacy text corpus was accessed.


## Latest verified development checkpoint — 2026-12-06

- Exact current work HEAD before this documentation update: `7b5021508cbb4ece94779b178f3c2fd50dd7ed46`.
- Full CI run `47577689015` (#946) passed on that exact SHA: `npm ci`, typecheck, 11 Vitest files / 98 tests, build, and all nine archived R-oracle checksum manifests.
- Format-oracle run `47577680155` (#65) passed on `f1a185d87f6ad2e0974b89fab175442e55c08d2b`:
  - SAS7BDAT via haven 2.6.0 public API: 4 rows × 3 columns.
  - XPORT V5/V8 and SPSS SAV/ZSAV via haven public APIs.
  - Curtin University external SPSS tutorial sample: 10 rows × 7 columns; pinned SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`. Downloaded only in the ephemeral runner; not committed/uploaded; version/license unknown and not IBM-certified.
  - XLSX via readxl public API: 71 rows × 2 columns.
- Oracle artifact `15956542598`, digest `0343fef2879cc4c3dbfeb2ef6b650efb11d9d85daa36355a540a1c9654a252df`, was downloaded; `SHA256SUMS.txt` independently verified. It contains SAS7BDAT, XPT V5/V8, SAV/ZSAV and XLSX files; the external Curtin file is not included.
- Parser fixes driven by real file bytes: SAS7BDAT flagged metadata pointers are distinguished from row payloads, and mixed-page capacity is capped at the remaining declared observations. SPSS SAV now preserves case in short and long variable names.
- The only additional implementation-source consultation was the already approved MIT ReadStat file `src/sas/readstat_sas7bdat_read.c` at pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`; no R/GPL source or quarantined legacy text code/corpus was accessed.
- Branch reconciliation: merge commit `63a4cf672ffd9ea141f4c8bfb077e6193aa9b262` on work includes main as second parent while preserving the work tree. Compare reports behind=0; PR #1 is Open/Draft and mergeable=true. No application code was written to main.
- The previously described manual binary fixture archive is unavailable: no file/path/URL was found in the repo, releases, Library, or prior conversation records. Its README now labels the binary fixture descriptions historical/unavailable; no manual load is claimed.
- Remaining release gates: vendor-produced/authorized files (especially SAS7BDAT, SPSS SAV/ZSAV, POR, XLSX); the missing manual archive or independently recreated files; DTA official programmer specification and 120/121 target decision; broader encodings/compression/page variants; final integration/license review before rStats.js transfer. Do not merge PR #1 without explicit authorization.


## Manual binary fixture replay — 2026-12-06

- Exact work HEAD validated by CI run `47578616469` (#988): `bb647af3b3e7a60bcf91c067b503ebece474e578`; 11 files / 102 tests passed, with typecheck, build, and archived checksums.
- Tests now reconstruct file payloads and load them through the browser `File.arrayBuffer()` path:
  - SAS7BDAT 9,216 bytes, SHA `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd`: exact match to historical archive checksum; loads successfully.
  - SPSS POR 559 bytes, SHA `fed4cb843c0a9ea54b6af7c2c98eac3a1390688e4bc704d09084edd8ddc77b4a`: current equivalent loads and validates values/labels; historical archive hash not reproduced.
  - VAX D SAV 619 bytes, SHA `133f15745ff441edde6ba20215cbbf4993982612ffbc7c94d8aa5b7f056ba369`: current equivalent loads six rows and missing-value/representation cases; historical archive hash not reproduced.
- The original ZIP archive still has no retrievable path/URL. Only SAS7BDAT is byte-identical to the historical record. Do not claim the ZIP or the historical POR/VAX bytes were loaded.
- All fixture bytes are synthetic and project-authored; no new external implementation source was consulted.


## Latest interoperability checkpoint — 2026-12-06

- Format-oracle run `47578979694` (#68) passed: SAS7BDAT (4 × 3), XPORT V5/V8, SAV/ZSAV, Curtin SPSS tutorial sample (10 × 7), readxl `datasets.xlsx` (71 × 2), and Microsoft-distributed Financial Sample workbook (700 × 16).
- External sample checksums are pinned: Curtin SAV `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`; Microsoft XLSX `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196`. Both are downloaded only in the ephemeral workflow runner, not committed or uploaded.
- Oracle artifact `15956699759`, SHA-256 `cc4aeefa08db5ab0d304369ac850d86a07d89d9b7bab0a6a7feb3699ffd0fb16`, was downloaded and its checksum manifest verified.
- Exact-head CI run `47579027872` (#1012) passed on `9b45fe5246fd56bd90267863ba3714bb7e8ff8be`: 11 test files / 102 tests, typecheck, build, and all nine archived checksum manifests. R compatibility probe run `47579027931` (#72) also succeeded.
- Stata DTA remains blocked until the official Stata `help dta` programmer specification is available. StataCorp's public PDF explicitly says that the installed system-help file contains all up-to-date programmer details; source registered as `STATA-DTA-HELP-001`. Do not infer DTA 120/121 from third-party parsers.
- Remaining vendor gates: SAS-vendor SAS7BDAT, IBM SPSS SAV/ZSAV and POR, and Excel-version/vendor-specific workbooks. The Microsoft workbook is Microsoft-distributed but does not certify a specific Excel writer/version. The historical fixture ZIP remains unavailable; only SAS7BDAT payload is byte-identical to its recorded hash.


## Latest SAS interoperability checkpoint — 2026-12-06

- Format-oracle run `47579568204` (#71) passed with the new SAS-distributed sample:
  - SAS Software `Sample_Data_18.sas7bdat`: 15 rows × 3 columns, 64-bit little-endian, uncompressed; SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`.
  - SAS source pinned to `sassoftware/sas-visualanalytics-thirdpartyvisualizations@b53046682b4e17890aa02e1bfb9a9f690454f44f`, file blob `9cb7fa0c4d9a81a9862651d21b270858a40ff2ba`, Apache-2.0 repo license.
  - Other oracle comparisons passed: haven SAS7BDAT 4 × 3, XPORT V5/V8, SAV/ZSAV, Curtin SPSS 10 × 7, readxl XLSX 71 × 2, Microsoft Financial Sample 700 × 16.
- Artifact `15957995812`, digest `7a55bb468999df18aba849a9b599f8b3398be0935be5ad093ffee177c872d71d`, downloaded and checksum manifest verified.
- CI run `47579711381` (#1038) passed exact head `0a26a5a53e4c22fd854bfed200b716036f2a3c6f`: 102 tests / 11 files, typecheck, build, archived checksums. R compatibility probe `47579711370` (#75) succeeded.
- IBM SPSS sample-file docs say sample files are installed with SPSS; the public docs do not provide binary downloads and do not list a POR sample. No IBM sample binary was obtained. Keep IBM-vendor SAV/ZSAV and POR sample gates open.
- SAS sample is SAS-distributed but only one uncompressed 64-bit little-endian file; additional SAS versions, compressed pages, encodings, and missing-value variants remain to validate.


## Latest development checkpoint — 2026-12-06 (structured error API)

- Last fully green baseline before the current change set: CI run `47580264387` (#1076), exact work HEAD `4124cd9969be75b515f6365952569a62f0ca808f`; dependency install, typecheck, Vitest, build, and archived oracle checksums all passed.
- Current work branch includes the shared `ImportResult<Metadata>` / `ImportMetadata` model across binary readers and exports the common types. Roadmap Phase 2A shared import result/metadata item is complete.
- Step 122 added `src/errors.ts` with native-compatible `BinaryFormatSyntaxError` and `BinaryFormatRangeError`, stable format/code, optional offset/section/record/variable fields, and `isBinaryFormatError`. XPORT V5/V8 have partial adoption for record headers, integer fields, row ambiguity, selected padding and resource-limit failures. Tests and docs were added; remaining readers are not yet migrated.
- Current work HEAD after Step 122 documentation: `b4cfd1fa6a8fe34c8c00d07be4d46e07b9321ad7`. This head has not yet been tested by GitHub Actions. The green run above validates only its earlier base `4124cd9...`; do not claim the new error implementation passes CI until a fresh run tests the exact current head.
- PR #1 remains Open/Draft and mergeable; main remains untouched. Keep it Draft and do not merge without explicit authorization.
- Clean-room boundary: the new error API and tests are independently authored. No R/GPL implementation source or quarantined legacy text material was accessed. Existing ReadStat-derived files and notices remain unchanged.
- Exact next action: trigger a normal user-originated push/synchronize event on `work/basic-text-io`, then inspect CI for exact head `b4cfd1f...`. Fix any typecheck/test/build failures without weakening assertions. After green, continue structured-error adoption in SAS7BDAT, SPSS POR/SAV, XLSX, and compression paths.


### Step 122 CI diagnosis — exact-optional metadata typing

- First user-triggered CI for the Step 122 code/docs, run `47580801120`, tested exact HEAD `4adf71bc5defe18c095161cb377e48db78216369`. Dependency installation passed; typecheck failed only in `src/errors.ts` because class properties declared optional were assigned `number | undefined` / `string | undefined` under `exactOptionalPropertyTypes`.
- Corrected class metadata fields to explicit `T | undefined` properties and widened the optional context interface members to `?: T | undefined`, preserving optional call-site fields while satisfying exact-optional typing. Fix commits: `d103d597`, `433f089d`.
- This is a type declaration correction only; parser behavior and test assertions are unchanged. The corrected current head has not yet been run through CI. Tests/build/checksum remain unverified for the Step 122 changes.
- Exact next action remains a fresh user-originated push/synchronize event, followed by inspection of the exact tested SHA.


## Latest verified development checkpoint — 2026-12-06 (structured errors across readers)

- Current work branch HEAD: `706702f911e524d769a344f082bea2ca81f0074a`.
- Exact-head GitHub Actions CI run `47581249972` (#1124) passed: dependency install, TypeScript typecheck, 12 test files / 116 tests, build, and archived R-oracle checksum verification. Push run `47581245148` also passed.
- Shared import result/metadata types are exported and used by the active binary readers. Structured error API `BinaryFormatSyntaxError` / `BinaryFormatRangeError` is exported with a type guard; selected malformed-header, truncation, and resource-limit paths now provide format/code/offset/section/record context in SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, and XLSX.
- Structured-error migration is partial. Remaining parser throw paths and SAS/SPSS compression helpers still need review; do not mark the roadmap gate complete.
- The first Step 122 typecheck failure was due to exact optional property typing and is corrected in commits `d103d597` and `433f089d`; exact-head CI now passes after the fix.
- PR #1 remains Open/Draft; main untouched; do not merge without explicit authorization.
- Next action: continue auditing/migrating compression-helper and remaining parser errors, preserving native SyntaxError/RangeError compatibility and exact offsets only when known.


## Latest verified development checkpoint — 2026-12-06 (compression error context)

- Current work branch HEAD: `cab4096a83c261d1cfbaf8f31e44923d4a51f94f`.
- Exact-head CI run `47581544319` (#1138) passed all steps: Node 22 dependency install, TypeScript typecheck, 12 test files / 118 tests, build, and archived R-oracle checksum verification. Push run `47581542307` also passed.
- Structured errors are now partially adopted in SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and SAS/SPSS compression helpers. Public classes preserve native SyntaxError/RangeError inheritance. Remaining individual parser branches and error-code consistency review are still open.
- Shared import result/metadata model remains complete. Binary vendor-validation gates, Stata DTA source gate, and integration/license review remain open. PR #1 remains Open/Draft; main untouched; do not merge without explicit authorization.
- Next action: audit stable error codes/offset semantics and migrate remaining parser error paths without assigning misleading offsets. Keep exact-head CI green.


## Latest verified checkpoint — 2026-12-06 (XPORT descriptor diagnostics)

- Current work branch HEAD: `5849536e8f5aafbd5485a3774eae21f5d8b3007f`.
- Exact-head CI run `47581849887` (#1154) passed: Node 22 install, TypeScript typecheck, 12 test files / 120 tests, build, and archived R-oracle checksum verification.
- Structured errors are partially adopted across SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and SAS/SPSS compression helpers. XPORT descriptor errors now carry variable-level context where known. The migration gate remains open until remaining native parser exceptions and error-code consistency are audited.
- Shared import result/metadata model is complete. Vendor interoperability gaps and Stata DTA official-specification gate remain open. PR #1 remains Open/Draft; main untouched; do not merge without explicit authorization.
- Next: continue XPORT row-layout/long-label errors and SPSS POR/SAV dictionary and XLSX ZIP64 parser errors; do not assign offsets unless they are accurate relative to the documented input view/substream.


## Latest verified checkpoint — 2026-12-06 (SPSS POR token errors)

- Current work branch HEAD: `f0a3213416c26a566d8092aa9a06915ab76eb920`.
- Exact-head CI run `47582061055` (#1164) passed all gates: Node 22 install, TypeScript typecheck, 12 test files / 121 tests, build, and archived R-oracle checksum verification.
- Structured error migration is still partial but now spans SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and SAS/SPSS compression helpers. POR token-stream errors include offsets relative to the documented token-stream subview. Native SyntaxError/RangeError compatibility is retained.
- Shared import result/metadata model is complete. Vendor-validation gaps and Stata DTA official-specification gate remain open. PR #1 remains Open/Draft; main untouched; do not merge without explicit authorization.
- Next: SPSS SAV dictionary/extension records and XLSX ZIP64 central-directory errors; continue assigning offsets only when their coordinate system is known and documented.


## Documentation-only follow-up — 2026-12-06

- After the Step 126 code validation at `f0a3213416c26a566d8092aa9a06915ab76eb920`, Roadmap, Worklog, clean-room evidence, handoff, and README were updated. Current branch HEAD is now `3693649dd98d65fd7156233fa35c204a57945e98`; these later commits only update documentation.
- Exact current documentation HEAD CI run `47582167372` (#1171) also passed typecheck, 12 test files / 121 tests, build, and archived R-oracle checksum verification.
- Resume from the current branch head, not the earlier code-validation SHA. PR #1 remains Open/Draft; do not merge.


## Exact-head confirmation — 2026-12-06

- Current branch HEAD is `db49b84d6cb7ebf47670a08cbd7307f6c5eb262e` after the documentation-only follow-up.
- Exact-head CI run `47582250300` (#1174) completed successfully: dependency install, typecheck, 12 test files / 121 tests, build, and archived checksum verification.
- The code change set is the one validated at `f0a3213416c26a566d8092aa9a06915ab76eb920`; intervening changes through this HEAD are documentation and handoff updates only.


## Resume instruction — 2026-12-06

- Last code-validation commit: `db49b84d6cb7ebf47670a08cbd7307f6c5eb262e`; exact-head CI run `47582250300` (#1174) passed typecheck, 12 files / 121 tests, build, and archived checksum verification.
- Later changes in this handoff/README are documentation-only. On the next session, inspect the live `work/basic-text-io` ref and exact latest Actions result before editing; do not assume the last code-validation SHA is still the branch HEAD.
- Continue with SPSS SAV dictionary/extension diagnostics and XLSX ZIP64 parser diagnostics; maintain the clean-room boundary, update WORKLOG/evidence, keep PR #1 Draft, and never merge without explicit authorization.


## Latest development checkpoint — 2026-12-06 (Step 127)

- Current work branch contains Step 127 structured-diagnostic changes in SPSS SAV dictionary/information records and XLSX ZIP64 parsing. SAV information records retain source-view offsets and one-based dictionary record ordinals; selected dictionary, machine-info, attribute, very-long-string width, long-string label, and long-string missing-value failures now use stable structured errors.
- XLSX ZIP64 locator/EOCD, extra-field, central-directory, and unsafe 64-bit conversion failures now carry stable codes and input-relative offsets where known.
- Added regression tests for malformed SAV subtype 14/subtype 21 records and ZIP64 EOCD size mismatch, missing ZIP64 extra field, and truncated extra-field header.
- Step 127 is documented in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, specs/binary-reader.md, and ROADMAP.md.
- No new external implementation source was consulted; no R/GPL source or quarantined legacy text material was accessed.
- Previous exact-head CI 47582367076 / 47582363156 passed on c7997afcc20534ad8be2e0e193be5d68b22ffb9b, before Step 127. The Step 127 commits have not yet been validated by Actions. Do not claim typecheck, tests, build, or checksum success for the current head.
- PR #1 remains Open/Draft. All changes are confined to work/basic-text-io; no main application source was changed.

### Resume instruction

- First inspect the live branch HEAD and exact-head Actions result.
- Obtain a normal user-originated push/synchronize event to trigger PR CI for the Step 127 code changes; inspect every workflow step against the exact tested SHA.
- Fix genuine failures without weakening assertions. Then continue the structured-error consistency audit across remaining SPSS SAV and XLSX parser branches. Preserve all repository constraints and keep PR #1 Draft; do not merge without explicit authorization.


## Step 127 CI result — 2026-12-06

- Initial CI run `47583974251` on `531241a2780fb2706cd2410fceace3ea2032c668` found a missing `recordOffset` local in the SAV dictionary loop. Fixed by capturing the record start before reading the record (`22f085c737bf336f72e59ba035f087f2f01331a1`).
- Exact-head CI run `47584028216` passed on `22f085c737bf336f72e59ba035f087f2f01331a1`: install, typecheck, 12 test files / 123 tests, build, and archived checksum verification all green.
- Format-oracle run `47584028204` for the same code head was still in progress at the time of this update. Inspect its final result separately; do not infer success.
- Later documentation-only commits require their own exact-head CI validation.


## Step 128 checkpoint — 2026-12-06

- SAV value-label association and variable-display subtype 11 diagnostics now include stable codes, source-view offsets, and dictionary record ordinals where available. Regression coverage includes malformed display measurement codes.
- Exact-head CI `47584224779` (push) and `47584228172` (PR) passed on `eea17b5f10f1db0dfc2adaa2fc314cf7045fdbab`: install, typecheck, 12 test files / 123 tests, build, and archived checksums.
- Format-oracle run `47584028204` succeeded on earlier code head `22f085c737bf336f72e59ba035f087f2f01331a1`; it predates Step 128 diagnostic-only changes. It covers public-API comparisons for SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV, and XLSX, including the documented external samples.
- Step 128 is recorded in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, specs/binary-reader.md, and ROADMAP.md. No prohibited source or quarantined text material was accessed.
- PR #1 remains Open/Draft. No source changes were made to main.

### Next action

- Inspect current branch HEAD and exact-head Actions results after documentation updates.
- Continue the structured-error consistency audit, prioritizing remaining SPSS SAV header/data-row and XLSX ZIP-directory/local-header failures. Do not invent offsets; retain native error subclass compatibility and add malformed-input tests.


## Step 129 checkpoint — 2026-12-06

- Added selected structured diagnostics for SPSS SAV header/case-data errors and XLSX local ZIP header/payload errors, including stable codes and source-view offsets. Added regression tests for invalid SAV layout/unaligned rows and XLSX local signature/flags/CRC.
- Exact-head CI `47584550395` passed on `955d4db87df9472197cae5bc2f24b411c98b0d88`: install, typecheck, 12 test files / 125 tests, build, and archived checksum verification all green.
- Step 129 is documented in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, specs/binary-reader.md, and ROADMAP.md. No R/GPL source, third-party parser source, or quarantined legacy text material was accessed.
- PR #1 remains Open/Draft. No application code was changed on main.

### Next action

- Inspect live branch HEAD and exact-head Actions after this documentation update.
- Continue with remaining SAV row-decoding and XLSX decompression/metadata error paths; preserve native subclass compatibility and use offsets only when they can be grounded in the input view.


## Step 130 checkpoint — 2026-12-06

- Added structured diagnostics for SAV very-long-string row-segment truncation and XLSX raw-deflate overflow/failure. Uncompressed SAV rows carry a source-view offset and case number; compressed SAV rows omit a byte offset when no exact source mapping exists. XLSX errors identify the compressed ZIP payload start.
- Exact-head CI `47584795707` passed on `f91e81776e301e4960ab9119181f1cb003c84ee1`: install, typecheck, 12 test files / 125 tests, build, and archived checksum verification all green.
- Step 130 is recorded in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, specs/binary-reader.md, and ROADMAP.md. No prohibited source or quarantined text material was accessed.
- PR #1 remains Open/Draft. No application code was promoted to main.

### Next action

- Inspect the live work-branch HEAD and exact-head Actions after the documentation update.
- Continue auditing remaining native error paths in SAV numeric/string decoding and XLSX OOXML part parsing. Keep source-file offsets distinct from decoded/decompressed substream positions.


## Step 131 checkpoint — 2026-12-06

- Added structured diagnostics for SAV variable-set (subtype 5), multiple-response (subtypes 7/19), extra product information (subtype 10), and extended case-count (subtype 16) records. Byte-token grammar failures report precise offsets; decoded multibyte text failures report the enclosing record location only.
- Added regression coverage for malformed variable-set lines and truncated multiple-response counted values.
- Exact-head CI `47585035157` passed on `a4569ab0d581aee0dfd87df911fb358316f78528`: install, typecheck, 12 test files / 126 tests, build, and archived checksums.
- Step 131 is documented in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, specs/binary-reader.md, and ROADMAP.md. No prohibited source or quarantined text material was accessed.
- PR #1 remains Open/Draft. Main has no application-code changes.

### Next action

- Inspect live branch HEAD and exact-head Actions after this documentation update.
- Continue the remaining SAV numeric representation/decoding and XLSX OOXML part/cell-validation audit. Preserve native error subclass compatibility and do not fabricate byte offsets for decoded text positions.

## Current resume checkpoint — 2026-12-06 (Step 132)

This section supersedes the older "Latest CI checkpoint" and "Resume instruction" entries above where they conflict with the later WORKLOG.md and CLEAN_ROOM_EVIDENCE.md entries.

- Active branch: `work/basic-text-io`. PR #1 remains Open/Draft against `main`; do not merge, rebase, force-push, or write application code to `main`.
- The live work branch includes Step 132: structured SPSS SAV VAX D reserved-operand diagnostics and strict XLSX A1 cell-reference / containing-row validation. Regression tests and corresponding format-spec updates are committed.
- Step 132 code commits include `c4c333a`, `7d2bb2a`, `b9e2665`, `a3a23d4`, and the exact-optional typing corrections `aec04c4`, `e8403ff`. Latest documentation commits include WORKLOG `f2658c4`, evidence `83a557c`, and specification updates `d632e9c` / `d8bcda1`.
- CI runs `47588161000` and `47588213837` failed at typecheck because the new optional error-context properties did not initially declare `| undefined` under `exactOptionalPropertyTypes`. Both the `decodeVaxD` and `decodeSpecialNumber` context declarations have now been widened. The latest exact-head CI result for the corrected code/documentation state must be checked before claiming any validation. Do not treat earlier runs as validating the correction.
- No test, build, or checksum result is currently claimed for Step 132. If the latest automatic workflow does not cover the current head, use the required normal user-originated push/synchronize event; do not manually dispatch Actions.
- Clean-room boundary remains unchanged: no R/GPL implementation source or quarantined legacy text material; preserve the exact ReadStat MIT adaptation scope and notices. DTA remains blocked pending the official Stata programmer specification and a 120/121 scope decision.
- Continue with the remaining SPSS SAV numeric representation/decoding error paths and XLSX OOXML part/cell validation. Keep offsets source-relative only where defensible; decoded XML and decompressed streams must not be assigned fabricated source-byte positions.
- Vendor/interoperability and release gates remain open. Keep the distinction between synthetic, R/public-API oracle, and vendor-distributed samples. Do not claim complete vendor interoperability or release readiness.

### Step 132 validation result

- Exact code head `e8403ff4cd6c20496e3df628d0e68960c7cfdac4` passed PR CI `47588281442` (#1280) and push CI `47588275119` (#1279): dependency installation, typecheck, 12 test files / 128 tests, build, and archived checksum verification.
- Format-oracle run `47588275124` (#110) passed browser build and public-API comparisons for SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV, and XLSX, including the documented SAS, Curtin SPSS, and Microsoft workbook samples.
- Step 132 implementation is validated. Documentation updates after the code SHA are separately checked; inspect the exact current work HEAD and its automatic CI before further edits.

## Step 133 checkpoint — 2026-12-06 XLSX ZIP and worksheet values

- Step 133 migrated encrypted ZIP entries, unsupported compression methods, invalid shared-string indexes, invalid boolean values, and invalid/unknown cell style indexes to stable structured errors. Regression tests cover all six paths.
- Exact code/test head CI run `47588573354` (#1298) passed: dependency install, typecheck, 12 test files / 130 tests, build, and archived checksum verification.
- Specification update commit `fde9a84` received successful push CI `47588589682` (#1300); inspect its PR CI and the exact current branch head before further work.
- Next: continue XLSX OOXML package/relationship/required-part validation and remaining SPSS SAV numeric decode error paths. Preserve the rule that decoded XML and decompressed data do not receive fabricated source byte offsets.

## Step 134 checkpoint — 2026-12-06 XLSX package relationships

- Added structured errors for missing required package parts (`MISSING_REQUIRED_PACKAGE_PART`), worksheet declarations without an internal relationship (`MISSING_WORKSHEET_RELATIONSHIP`), and relationship targets escaping the archive root (`PACKAGE_PATH_TRAVERSAL`).
- Exact code/test-head PR CI `47588778201` and push CI `47588772875` passed: 12 test files / 131 tests, typecheck, build, and archived checksum verification.
- Specification-head PR CI `47588791386` and push CI `47588787464` passed. Final documentation/handoff head `4056bdbc1bbc9857f4aab847284f107ec9269a45` also passed push CI `47588875134` and PR CI `47588878680` (12 test files / 131 tests, typecheck, build, archived checksums).
- Next: continue XLSX OOXML relationship/content-type validation and SPSS SAV numeric error-path review. Do not invent source byte offsets for decoded XML.

## Step 135 checkpoint — 2026-12-06 XLSX package relationships

- Added structured validation for duplicate/malformed relationship IDs, external/wrong-type worksheet relationships, workbook sheet names and IDs, internal relationship target URI forms, missing worksheet package parts, and content-type declarations.
- Exact final implementation/test head `e5b86e5b0c4d6ead9e9487d801d7b5422820c0b0` passed CI run `47590447913`: 12 test files / 136 tests, typecheck, build, and archived checksum verification.
- Step 135 documentation and evidence are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check the exact current head's automatic CI after the documentation commits.
- Next: SPSS SAV numeric diagnostic audit, specifically reserved VAX D operands in dictionary missing-value and numeric value-label records. Add exact source offsets, record ordinals, and variable context where defensible. Do not fabricate offsets for compressed/decompressed data.

## Step 136 checkpoint — 2026-12-06 SPSS SAV numeric diagnostics

- Added exact source-view offsets and dictionary record context for reserved VAX D operands in variable missing-value definitions and numeric value-label entries. The header bias field reports offset 84; case-row diagnostics remain unchanged.
- Exact code/test head `a4c40cc61450309a3533922eb16928b9635f1567` passed CI run `47590628682`: 12 test files / 139 tests, typecheck, build, and archived checksum verification.
- Step 135 documentation head passed CI run `47590555551`.
- Next: continue SAV numeric error-path audit for malformed/truncated dictionary numeric fields, then inspect XPORT and SAS7BDAT numeric paths for unstructured errors. Preserve source-view and subview offset semantics.

## Step 137 checkpoint — 2026-12-06 SAS XPORT numeric diagnostics

- IBM hexadecimal float width failures now use `BinaryFormatRangeError`, code `INVALID_IBM_HEX_FLOAT_WIDTH`. XPORT V5/V8 pass source-view observation offsets, physical 80-byte record ordinals, and variable names to the decoder.
- Exact code/test head `72480a163a32e3252920a10495570c467c701f19` passed CI `47590914362`: 12 test files / 140 tests, typecheck, build, archived checksum verification.
- Next: structured SAS7BDAT numeric-width/column metadata validation and a defensive SPSS SAV numeric-field width guard. Test malformed metadata with synthetic fixtures; preserve offset provenance and avoid invented source coordinates.

## Step 138 checkpoint — 2026-12-06 SAS7BDAT and SAV numeric-width diagnostics

- SAS7BDAT column-attribute parsing now retains page-relative source locations and reports invalid numeric widths, invalid column layouts, and unknown types with structured errors. SAV numeric decode has a defensive exact-eight-byte width guard.
- Exact final code/test head `dcccc8f05c47388681209738c484efe993619396` passed CI `47591185785`: 12 test files / 143 tests, typecheck, build, archived checksum verification.
- Step 137 docs head passed CI `47591008087`.
- Next: audit remaining native malformed-file errors, starting with SAS7BDAT page/subheader bounds and XPORT V5/V8 record-alignment/row-count handling. Keep TypeError for caller option mistakes.


## Current resume checkpoint — 2026-12-06 (Step 139)

This checkpoint supersedes earlier resume instructions where they conflict with the dated WORKLOG.md and CLEAN_ROOM_EVIDENCE.md entries.

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Step 139 adds structured malformed-input diagnostics for SAS7BDAT page/subheader/row/pointer and deleted-row handling, XPORT V5/V8 observation-data bounds/padding, and XPORT V8 LABELV8/LABELV9 descriptors. Synthetic regression tests and format-spec updates are committed.
- A TypeScript failure in runs `47591283367` and `47591286826` (Pointer.sourceOffset missing from parsePointer return values) was fixed by changing the parser return type to `Omit<Pointer, "sourceOffset">`. Do not treat those failed runs as validation.
- Exact corrected code head `90c039ef7a70029e31575db22e2da32c9fb9cc13` has push CI `47591450177`, PR CI `47591454748`, and format oracle `47591450191`; inspect the exact-head results and logs before claiming success. Documentation commits after this code head require their own exact-head checks.
- Clean-room boundary remains unchanged. No new external sources were consulted; no R/GPL source, unapproved third-party parser source, or quarantined legacy text material was accessed. Preserve the exact MIT ReadStat adaptation scope and notices. DTA remains blocked pending the official Stata programmer specification and a decision on target versions 120/121.
- Vendor/interoperability and release gates remain open. Distinguish synthetic, R/public-API oracle, and vendor-distributed evidence. Do not claim universal vendor compatibility or release readiness.

### Next action

- Inspect final exact-head CI and format-oracle results for Step 139; fix any real failures without weakening assertions. Continue the structured-error audit across SPSS POR and shared binary/compression primitives. Preserve input-view offset semantics and native TypeError for caller option errors.

## Step 139 checkpoint — 2026-12-06 SPSS POR and ZSAV diagnostics

- SPSS POR dictionary/token errors now use structured codes and physical source offsets where available; cursor offset tracking excludes synthetic line-padding spaces. Invalid caller options use TypeError.
- ZSAV trailer/block validation now reports structured errors with exact trailer field offsets and block ordinals.
- Exact integrated head `de15f44eb63487d04567788d59dcb7cefb649afd` passed CI `47591651933`: 12 test files / 146 tests, typecheck, build, archived checksum verification.
- Step 139 progress and clean-room evidence are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check the exact current documentation head's CI before further edits.
- Next: structured-error sweep in XLSX and SAV remaining malformed cell/row/merged-range and dictionary-name paths; then compression-layer native exceptions. Preserve original input-view offsets and do not fabricate source coordinates for decoded/decompressed buffers.


## Current resume checkpoint — 2026-12-06 (Step 140)

This checkpoint supersedes earlier resume instructions where they conflict with the dated WORKLOG.md and CLEAN_ROOM_EVIDENCE.md entries.

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Step 140 adds structured XLSX worksheet row/column/dimension/merged-range/date-serial diagnostics and SPSS SAV defensive numeric/field-length/name/row-limit diagnostics. Synthetic tests and format-spec updates are committed.
- The initial Step 140 SAV empty-name test expected offset 228; exact-head CI showed the correct source-view offset is 200. Only the test expectation was corrected.
- Exact corrected code/test head `966f5dca337ecd545a3801c4db10a250609fa983` passed CI `47592165508`: install, typecheck, 12 test files / 150 tests, build, and archived checksum verification.
- WORKLOG.md and CLEAN_ROOM_EVIDENCE.md record Steps 139–140. Specifications updated: `specs/xlsx.md`, `specs/spss-sav.md`, and `specs/binary-reader.md`.
- Clean-room boundary unchanged: no new external source was consulted; no R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material was accessed. Preserve ReadStat MIT notices and adaptation scope. Stata DTA remains blocked pending the official programmer specification and target-version decision (120/121).
- Vendor/interoperability and release gates remain open. Distinguish synthetic, R/public-API oracle, and vendor-distributed evidence. Do not claim universal compatibility or release readiness.

### Next action

- Perform the final cross-reader audit of structured error-code uniqueness, subclass inheritance, and source-offset semantics. Inspect whether decoded OOXML parsing can leak raw platform/DOM parser exceptions. Then record any remaining limitations and final exact-head validation. Keep PR #1 Draft and do not merge without explicit authorization.

## Step 140 checkpoint — 2026-12-06 XLSX worksheet and SPSS SAV variable-name diagnostics

- XLSX malformed row/cell/merged-range and limit failures now use structured format errors; decoded XML checks do not claim byte offsets.
- SPSS SAV empty/duplicate variable names now report structured codes, source offsets of the eight-byte short-name fields, and dictionary record ordinals. Duplicate attribution resolves the raw variable record by dictionary index.
- Exact code/test head `966f5dca337ecd545a3801c4db10a250609fa983` passed CI `47592165508`: 12 test files / 150 tests, typecheck, build, archived checksum verification.
- Step 139 SAS7BDAT/XPORT exact head `90c039ef7a70029e31575db22e2da32c9fb9cc13` passed push CI `47591450177`, PR CI `47591454748`, and format oracle `47591450191`.
- Step 140 progress and clean-room evidence are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check the exact documentation head's automatic CI.
- Next: audit shared binary/compression error paths and convert SPSS SAV defensive numeric helper RangeErrors to structured range errors with context where available. Preserve original input-view offsets; no invented decompressed-stream coordinates.


## Current resume checkpoint — 2026-12-06 (Step 141)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Steps 139–141 cover SAS7BDAT/XPORT V5/V8 page, record, observation and label diagnostics; SPSS POR token/dictionary and ZSAV trailer diagnostics; XLSX ZIP/OOXML/worksheet diagnostics; and SAV numeric/name/row diagnostics.
- Exact documentation head before this checkpoint `3a7cfba0443ab1c18c300af6e4825551967aef68` passed push CI `47592303404` and PR CI `47592306991`: 12 test files / 150 tests, typecheck, build, archived checksums. Format oracle `47591450191` passed the registered public-API comparisons on earlier diagnostic code head `90c039ef7a70029e31575db22e2da32c9fb9cc13`; later changes were diagnostic-only.
- Cross-reader throw-site audit found no remaining native `SyntaxError` paths in active format readers. Remaining native `TypeError`/`RangeError` paths are caller options/arguments, runtime API availability, generic BinaryReader bounds, or selected worksheet lookup. Error-code reuse was checked and is semantically consistent within each format. XLSX uses project-owned XML extraction, not DOMParser.
- Clean-room boundary unchanged: no new external source, R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material accessed. Preserve ReadStat MIT notices and exact adaptation scope.
- Vendor/interoperability and release gates remain open. DTA remains blocked pending the official Stata programmer specification and explicit target-version decision (120/121). Do not claim universal vendor compatibility or release readiness.

### Next action

- Inspect ROADMAP.md for the next unblocked release-readiness task and continue without changing the private-branch/clean-room constraints. If DTA is selected, first establish the official specification and obtain the 120/121 scope decision; do not implement by inference.

## Step 141 checkpoint — 2026-12-06 shared binary and SPSS compression errors

- SPSS SAV/ZSAV compression helpers now throw TypeError for invalid caller options and retain structured range errors for valid integer offsets outside the supplied input.
- Generic BinaryReader truncated reads now throw BinaryFormatRangeError (`TRUNCATED_INPUT`) with reader-view offset; caller seek and length/alignment errors retain RangeError/TypeError.
- Exact code/test head `e68911dfdfe8fcce042e1036ddfa7bf66adc093b` passed CI `47592631922`: 12 test files / 153 tests, typecheck, build, archived checksum verification.
- Step 141 progress and clean-room evidence are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check the exact current documentation head's automatic CI.
- Next: public API and malformed-input audit across all reader modules. Verify caller-vs-file error classes and source-view offset coordinates; inspect remaining native error constructors and add regression tests for any reachable malformed-file paths.


## Current resume checkpoint — 2026-12-06 (Step 142)

- Added project-authored end-to-end SAS7BDAT mixed-page fixtures for RLE (`SASYZCRL`) and RDC (`SASYZCR2`), exercising metadata, pointers, compressed payload extraction, decompression, and row decoding.
- Initial RLE fixture command was malformed (16-byte copy with eight bytes supplied); corrected test encoding to `0x87`. Production code and assertions were not weakened.
- Exact code/test head `636af5d876af9f80b413a43ab80726b66925c062` passed push CI `47592772428` and PR CI `47592775236`: 12 test files / 155 tests, typecheck, build, archived checksum verification.
- Step 142 is recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md; `specs/sas7bdat.md` and ROADMAP.md now distinguish synthetic compressed coverage from the still-open vendor-produced compressed-file gate.
- No new external sources or prohibited implementation sources were accessed. Active branch remains `work/basic-text-io`; PR #1 remains Open/Draft; no main write or merge.

### Next action

- Continue the remaining interoperability gates, prioritizing real SPSS POR sample evidence and vendor-generated compressed SAS7BDAT variants. Preserve the distinction between synthetic fixtures, R/public-API black-box comparisons, and vendor-produced files. DTA remains blocked pending official Stata programmer documentation and the 120/121 scope decision.

## Step 142 checkpoint — 2026-12-06 caller-option error classification

- SAS7BDAT invalid resource option ranges now raise TypeError; file-driven limits remain structured BinaryFormatRangeError.
- Source-level audit found no remaining direct SyntaxError or generic Error throws in reader modules. Remaining native RangeError paths are caller-range cases: invalid BinaryReader seek and selecting a nonexistent XLSX sheet.
- Exact code/test head `a8c8615cfb108555922c89deaff041aff6a4a554` passed CI `47592854562`: 12 test files / 156 tests, typecheck, build, and archived checksum verification.
- Step 142 evidence is recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check the exact documentation head's automatic CI.
- Next: audit structured error-code uniqueness, required context, offset coordinates, and public exports. Keep release-readiness, vendor interoperability, DTA scope, and rStats.js integration as separate outstanding gates.

## Step 143 checkpoint — 2026-12-06 error-code and public API consistency

- Scanned 13 TypeScript source modules: 288 structured error-code occurrences / 243 distinct codes. Reused codes are intentionally format-scoped; clients should discriminate by `format` plus `code`.
- Exported the missing public `IbmHexFloatErrorContext` type and added a compile-time public API test.
- No direct native SyntaxError or generic Error throws remain in reader modules. Remaining native RangeError paths are caller-range cases: invalid BinaryReader seek and nonexistent requested XLSX sheet.
- Exact code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed CI `47593053981`: 12 test files / 157 tests, typecheck, build, archived checksum verification.
- Step 143 audit and clean-room evidence are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. Check exact documentation-head CI.
- Next: audit source offsets on XPORT, SAS7BDAT, POR, and SAV error sites; verify public option defaults and limits against their specs. Do not claim release readiness or vendor certification.


## Current resume checkpoint — 2026-12-06 (Step 143)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Public entry-point audit completed. `src/index.ts` explicitly exports all active readers, helper functions, and their relevant types. Public API tests now verify structured error classes/type guard/context types and all runtime reader/helper exports. README's helper description and CI baseline were refreshed.
- Exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` passed push CI `47593144249` and PR CI `47593146526`: 12 test files / 158 tests, typecheck, build, archived checksum verification.
- SPSS POR sample acquisition research: ANES official 1948 page lists a 662-case/65-variable POR, but its download endpoint could not be retrieved. The memisc vignette describes a 67-variable/662-case bundled POR, but data provenance/licensing is unresolved. HRSA NPDB's official POR file requires a Data Use Agreement prohibiting re-identification and reposting; do not acquire/repost it without explicit review. No data file was downloaded or inspected; POR remains synthetic-only.
- Step 143 is recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md; ROADMAP.md records the POR acquisition constraints. External material accessed was limited to dataset-distribution/usage documentation and vignette metadata, not parser implementation code.
- Clean-room boundary unchanged: no R/GPL implementation source, third-party parser source, or quarantined legacy text material accessed. Preserve ReadStat MIT notices and exact adaptation scope.
- Remaining gates: vendor-produced compressed SAS7BDAT samples; real SPSS POR file; DTA official programmer specification and explicit 120/121 target decision; broader vendor/version/encoding evidence; final integration review into rStats.js. Do not claim universal compatibility or release readiness.

### Next action

- Continue with the next unblocked interoperability task. Prefer retrieving the ANES 1948 POR only after its official endpoint becomes accessible and terms are confirmed, or use a user-supplied legally usable POR sample. Keep NPDB excluded unless its agreement is explicitly reviewed. Continue vendor compressed SAS7BDAT and DTA gates independently.


## Step 143 source-register addendum — 2026-12-06

- Dataset acquisition leads are now registered as DATA-FIXTURE-001 (ANES official 1948 POR), DATA-FIXTURE-002 (HRSA NPDB POR; excluded pending agreement review), and DATA-FIXTURE-003 (memisc bundled POR; provenance/license unresolved). No binary file was downloaded or inspected.
- Current documentation-only head is `a592873f79087665633b8f84c8ac0728b245676f`; no new Actions run was created for documentation-only changes. The exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` passed push CI `47593144249` and PR CI `47593146526` with 12 files / 158 tests.


## Step 144 checkpoint — 2026-12-06

- Registered provisional SAS public documentation `SAS-COMPRESS-001` for the COMPRESS= option mapping: the official search-result excerpt states YES/CHAR uses RLE and BINARY uses RDC, but the full page could not be opened. `specs/sas7bdat.md` explicitly labels this reference provisional. Do not use it as a complete SAS7BDAT specification or vendor conformance proof.
- The decompression implementation remains the exact MIT ReadStat adaptation already listed in `THIRD_PARTY_NOTICES.md`; no new implementation source was accessed.
- Step 144 is documentation-only and recorded in WORKLOG.md / CLEAN_ROOM_EVIDENCE.md. No code or tests changed.

## Step 144 checkpoint — 2026-12-06 reader option documentation

- Audited public option defaults/limits against implementation branches for SAS7BDAT, XPORT V5/V8, SPSS POR/SAV, XLSX, and compression helpers.
- Corrected the stale XLSX `maxRows` encoding comment; documented actual limits and clarified POR `maxStringLength` is bytes. Added option comments for SAS7BDAT, XPORT V8, POR, SAV, and ZSAV.
- This step is documentation-only; no runtime behavior changed.
- Step 143 exact code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed CI `47593053981`: 12 test files / 157 tests, typecheck, build, checksum verification.
- Step 144 exact documentation-head CI is pending; inspect it before claiming completion.
- Next: continue final source-offset audit and test ambiguous coordinate conversions. Do not claim release readiness or vendor certification.

## Step 145 checkpoint — 2026-12-06 source-offset audit

- SAS7BDAT invalid subheader pointers now include the source-view offset of the pointer descriptor. Added an exact-offset regression test.
- Reviewed XPORT 80-byte physical record offsets, POR physical-byte tracking excluding synthetic line padding, SAV dictionary offsets, ZSAV trailer offsets, XLSX decoded XML offset omission, and BinaryReader view-relative offsets.
- Exact code/test head `ed3d9fd4f7d9aa51bdd0cf04aa517285247ac17d` passed PR CI `47593664851`: 12 test files / 161 tests, typecheck, build, archived checksum verification.
- Step 145 worklog/evidence are recorded. Check exact documentation-head CI.
- Remaining release gates: vendor-distributed fixture coverage, DTA official specification and scope decision, final license/notice review, and integration into rStats.js. Do not mark release-ready until those gates close.


## Current resume checkpoint — 2026-12-06 (Step 145)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- SAS7BDAT tests now cover deleted-row bitmaps, moved-row references to uncompressed payloads, moved-row references to compressed payloads, and end-to-end RLE/RDC compressed mixed-page rows. Uncompressed page pointers are validated before dereferencing and malformed pointers report `INVALID_SUBHEADER_POINTER` at the pointer field.
- Initial run `47593584893` exposed the missing early pointer validation; this was fixed. Exact code head `de6ea8fa24b714a86917ac841b1e4e3e14765ebc` passed push CI `47593648212` and PR CI `47593651864`: 12 files / 161 tests, typecheck, build, archived checksums.
- Format oracle `47593648257` also passed on that code head. It completed haven public-API SAS7BDAT generation, SAS-distributed `Sample_Data_18.sas7bdat`, R-generated XPORT V5/V8, haven SAV/ZSAV, external Curtin SPSS sample, readxl XLSX, and Microsoft Financial Sample comparisons, plus checksum recording/artifact upload.
- Step 145 is recorded in WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, `specs/sas7bdat.md`, and ROADMAP.md. Vendor-generated compressed SAS7BDAT samples and real SPSS POR remain open. The ANES 1948 POR endpoint is still inaccessible through current tooling; HRSA NPDB data remains excluded due its agreement restrictions.
- Clean-room boundary unchanged. No R/GPL implementation source, unapproved third-party parser implementation, or quarantined legacy text material was accessed. SAS compression documentation reference `SAS-COMPRESS-001` remains provisional because only a search excerpt was accessible.

### Next action

- Continue vendor-produced compressed SAS7BDAT acquisition or obtain a legally usable SPSS POR sample. Do not treat synthetic compressed fixtures or uncompressed SAS-distributed samples as evidence for compressed vendor variants. Keep DTA blocked pending the official Stata programmer specification and explicit 120/121 scope decision.


## Current resume checkpoint — 2026-12-06 (Step 146)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- SAS7BDAT now validates uncompressed pointers before dereferencing, covers deleted-row bitmaps and moved uncompressed/compressed row references, and tests 64-bit little-/big-endian pointer values beyond JavaScript's safe integer range. Such values use `BinaryFormatRangeError`/`INTEGER_OUT_OF_RANGE`.
- `u64`/`parsePointer` source-base propagation was corrected so page-local pointer offsets are added to the page base exactly once. 64-bit page-header unused-length fields also receive the page base.
- Exact code head `eeca51815b807dbbce8a4880d2869f18b9eb991e` passed push CI `47594055055` and PR CI `47594059428`: 12 test files / 163 tests, typecheck, build, archived checksum verification.
- Format oracle `47594055051` was still running when this checkpoint was written; inspect it before claiming validation.
- Step 146 is recorded in WORKLOG.md / CLEAN_ROOM_EVIDENCE.md; `specs/sas7bdat.md`, README, and ROADMAP.md were updated. No new external source or parser implementation was accessed.
- Remaining gates: vendor-generated compressed SAS7BDAT samples; real SPSS POR file; DTA official programmer specification and explicit 120/121 target decision; broader vendor/version/encoding evidence; final rStats.js integration review. Keep synthetic, R/public-API, and vendor sample evidence distinct.

### Next action

- Inspect format-oracle run `47594055051`. If green, continue with compressed SAS7BDAT and SPSS POR acquisition gates; if not, investigate without weakening tests. Do not merge PR #1.

### Step 146 format-oracle result

- Format-oracle run `47594055051` completed successfully on code head `eeca51815b807dbbce8a4880d2869f18b9eb991e`: haven SAS7BDAT, SAS-distributed `Sample_Data_18.sas7bdat`, R-generated XPORT V5/V8, haven SAV/ZSAV, Curtin SPSS, readxl XLSX, and Microsoft Financial Sample comparisons all passed, including checksums/artifact upload.
- Vendor-generated compressed SAS7BDAT, real SPSS POR, and full vendor/version coverage remain open.


## Current resume checkpoint — 2026-12-06 (Step 147)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- SAS7BDAT synthetic end-to-end compressed fixtures now cover RLE/RDC on 32-bit little-endian and 64-bit little-/big-endian files. Tests also cover deleted-row bitmaps, moved uncompressed/compressed row references, and early uncompressed pointer validation.
- 64-bit pointers exceeding JavaScript safe integer range produce `BinaryFormatRangeError`/`INTEGER_OUT_OF_RANGE`; source-base propagation now adds page-local offsets exactly once.
- Exact code/test head `2d4488498eb56ffa14d0be9079e8e99d4348416b` passed push CI `47594230213` and PR CI `47594232524`: 12 test files / 167 tests, typecheck, build, archived checksums.
- Format oracle `47594055051` passed on the immediately preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`; it covered SAS7BDAT via haven and SAS-distributed sample, XPORT, SPSS SAV/ZSAV, Curtin SPSS, and XLSX/readxl/Microsoft sample comparisons. Step 147 changed tests/docs only.
- Steps 145–147 are recorded in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md; `specs/sas7bdat.md`, README, and ROADMAP.md updated. No new external implementation source was accessed.
- Remaining gates: vendor-generated compressed SAS7BDAT samples; real SPSS POR file; DTA official programmer specification and explicit 120/121 target decision; broader vendor/version/encoding evidence; final rStats.js integration review. Keep synthetic, R/public-API, and vendor sample evidence distinct.

### Next action

- Continue with acquisition of a legally usable vendor-generated compressed SAS7BDAT sample or SPSS POR sample. If no public sample can be retrieved, ask for a user-provided file with testing/redistribution permission. Keep DTA blocked until the official Stata programmer specification and version scope are resolved.


## Step 148 clean-room access note — 2026-12-06

- An accidental web-open intended to inspect a compressed SAS7BDAT sample search result instead opened the excluded GitHub mirror of the `cran/sas7bdat` CC BY-SA vignette. Only format-description sections were displayed; no source-code/software-prototype section was opened.
- No information from that document was used in implementation or tests. The initial 64-bit compressed fixtures and pointer-offset code predate this access. Later 64-bit moved-row tests were authored from existing project-owned helpers and parser code without using the excluded vignette. The document remains excluded and is quarantined in SOURCE_REGISTER.md. Do not consult it or derive future work from it.
- This incident is recorded transparently in WORKLOG.md and CLEAN_ROOM_EVIDENCE.md. It does not change the previously validated code/test head `2d4488498eb56ffa14d0be9079e8e99d4348416b` (167 tests) or the prior format-oracle result.

## Step 150 checkpoint — 2026-12-06 ANES POR fixture acquisition research

- Identified official ANES 1948 Time Series and 2010–2012 EGSS Survey 1 POR releases. The EGSS guide states 1,189 completed respondents / 883 variables; the 1948 page states 662 cases / 65 variables.
- Official Data Center terms require research/statistical use, prohibit respondent identification, and request citation. Candidate URLs and terms are recorded in FIXTURE_PROVENANCE.md and SOURCE_REGISTER.md.
- Both POR download endpoints were inaccessible from the available retrieval/container environment. No binary was obtained; this is not fixture or interoperability evidence.
- Step 148's excluded-vignette access incident remains quarantined and was not revisited.
- Next: retry ANES POR acquisition only from a network environment that can reach the official endpoints; otherwise request a legally usable public POR sample. Separately pursue a vendor-generated compressed SAS7BDAT sample. Keep the project private and PR #1 Draft.


## Step 149 clean-room access note — 2026-12-06

- A web search for compressed SAS7BDAT samples surfaced a code excerpt from the pandas SAS7BDAT reader implementation. The page was not opened; the associated `airline.sas7bdat` file was not downloaded or used. No information from the snippet was used in implementation, tests, or format decisions.
- The pandas reader implementation remains excluded and is quarantined in SOURCE_REGISTER.md. Do not consult or derive future work from it. This occurred after the Step 147 code/test head. No implementation-code changes followed; later 64-bit moved-row tests were project-authored from existing project helpers and did not use the surfaced snippet.

## Current resume checkpoint — 2026-12-06 (Step 150)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Latest validated implementation baseline: 64-bit SAS7BDAT RLE/RDC synthetic end-to-end tests on 32-bit and 64-bit little-/big-endian files; exact code/test head `2d4488498eb56ffa14d0be9079e8e99d4348416b` passed 12 files / 167 tests, typecheck, build, archived checksums. Format oracle `47594055051` passed on the preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`.
- Step 148 excluded-vignette and Step 149 pandas-snippet exposures are quarantined and documented. Do not revisit either excluded implementation source; no information from them was used.
- Step 150 ANES POR candidates are recorded in FIXTURE_PROVENANCE.md and SOURCE_REGISTER.md; official download endpoints could not be reached, so no real POR fixture has been acquired.
- Remaining gates: real POR sample, vendor-generated compressed SAS7BDAT sample, DTA official programmer specification and 120/121 scope decision, broader vendor/version/encoding evidence, final license/notice review, and rStats.js integration.
- Next: retry official ANES POR acquisition only from a network environment that can reach its endpoints; otherwise ask for a legally usable user-provided sample. Pursue a vendor-generated compressed SAS7BDAT sample separately. Keep synthetic, R/public-API, and vendor evidence distinct.


## Current resume checkpoint — 2026-12-06 (Step 151)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- SAS7BDAT synthetic coverage now includes 32-bit little-endian RLE/RDC pages; 64-bit little-/big-endian RLE/RDC pages; deleted-row bitmaps; moved-row references to uncompressed payloads; and 64-bit little-/big-endian moved-row references to compressed RLE/RDC payloads.
- Exact code/test head `a57975cc55f6888cbf6d177d2c65222a8771ea92` passed push CI `47594551952` and PR CI `47594554804`: 12 test files / 171 tests, typecheck, build, archived checksums. Format oracle `47594055051` passed on the preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`; Step 151 adds tests only.
- Steps 148–149 excluded-source exposures remain quarantined. The access timeline was corrected: no implementation-code changes followed those exposures; later test-only fixtures were created from existing project-owned helpers/code and did not use excluded material. See SOURCE_REGISTER.md, WORKLOG.md, and CLEAN_ROOM_EVIDENCE.md.
- ANES 1948 and ANES 2010–2012 EGSS POR candidates are recorded in SOURCE_REGISTER.md / FIXTURE_PROVENANCE.md, but the official download endpoints were inaccessible. No POR file has been obtained or inspected. HRSA NPDB POR remains excluded pending its Data Use Agreement review.
- Remaining gates: vendor-generated compressed SAS7BDAT sample; real SPSS POR file; official Stata DTA specification and explicit 120/121 scope decision; broader vendor/version/encoding evidence; final license/notice review; rStats.js integration. Keep synthetic, R/public-API, and vendor sample evidence distinct.

### Next action

- Continue with legally usable vendor-produced compressed SAS7BDAT or SPSS POR evidence only. If official endpoints remain inaccessible, ask for a user-provided file with testing/redistribution permission. Do not use excluded parser/vignette sources. Keep PR #1 Draft and do not merge.


## Actions policy checkpoint — 2026-12-06

- **No per-commit Actions.** Push triggers have been removed from CI and format-oracle workflows.
- CI runs on PR opened/reopened/ready-for-review or explicit manual dispatch. PR synchronize/edited events no longer trigger runs. Manual dispatch is available from the default-branch workflow; choose `work/basic-text-io` as the target ref to test the development branch.
- The heavy format oracle is manual-dispatch only. Do not run it for routine commits; run it only after a coherent format/parser milestone or when external interoperability validation is specifically needed.
- Both workflows use concurrency groups with `cancel-in-progress: true` to avoid wasting runner time on superseded runs.
- The CI workflow was updated on `main` and `work/basic-text-io`; the format-oracle workflow was updated on the work branch and copied to `main` so manual dispatch is available from the default branch. No workflow was manually dispatched as part of this change.
- Keep changes batched and record the exact tested commit SHA. A green run validates only the exact SHA/ref shown by GitHub Actions.


## Current resume checkpoint — 2026-12-06 (Step 152)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft against `main`. Do not merge, rebase, force-push, or write application code to `main`.
- Latest validated code/test head: `a57975cc55f6888cbf6d177d2c65222a8771ea92`; push CI `47594551952` and PR CI `47594554804` passed 12 files / 171 tests, typecheck, build, archived checksums. The format oracle `47594055051` passed on preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`; subsequent changes were tests/docs/workflow only.
- `.github/workflows/format-oracle.yml` now has an optional, non-blocking download/black-box comparison for SAS Institute's official Viya `census.sas7bdat` example. `DATA-FIXTURE-005` and `FIXTURE_PROVENANCE.md` record it as a candidate only; current tooling could not retrieve the file, and compression type is unknown. The sample remains temporary-only in CI and is not uploaded/committed.
- Actions policy: CI triggers only on PR opened/reopened/ready-for-review or explicit workflow dispatch; format oracle is workflow-dispatch only. No manual dispatch was performed. Do not dispatch from this session. A future user-authorized run must target `work/basic-text-io` and record the exact SHA.
- PR #1 is still Draft and mergeable; `main` has advanced relative to this work branch. Do not rebase or merge without explicit authorization.
- Clean-room incidents Steps 148–149 remain quarantined; the timeline was corrected to note later project-authored test-only fixtures, with no use of excluded material. Do not open/consult the excluded vignette or pandas reader implementation.
- Remaining gates: vendor-generated compressed SAS7BDAT sample; real SPSS POR file (ANES official endpoints inaccessible); official Stata DTA specification and 120/121 scope decision; broader vendor/version/encoding evidence; final license/notice review; rStats.js integration.

### Next action

- Wait for a legally usable vendor-produced compressed SAS7BDAT or real SPSS POR file, or a user-authorized CI/oracle run that can reach the official SAS Viya endpoint. Do not treat candidate metadata as file validation. Continue only with approved/project-owned materials and keep PR #1 Draft.

## Step 152 checkpoint — 2026-12-06 SAS Viya sample probe

- Added the official SAS Viya `census.sas7bdat` candidate to SOURCE_REGISTER.md and FIXTURE_PROVENANCE.md. The official listing also names `class.sas7bdat` and `crimestats.sas7bdat`.
- The census binary was inaccessible through current retrieval/container tools; no bytes or compression status were obtained.
- Added an optional non-blocking format-oracle probe that, if the GitHub runner can download it, hashes the file, reads it through haven's public API, and compares it with the JS reader. No sample/TSV is uploaded or committed.
- The format oracle is manual-dispatch only; no dispatch was performed and the current tool set does not expose workflow dispatch. The probe remains pending, not validated.
- Next: user can manually run the format-oracle workflow from GitHub Actions with ref `work/basic-text-io` to test the official endpoint. If unreachable or uncompressed, keep the vendor-compressed SAS7BDAT gate open. Real SPSS POR remains unavailable; ANES official endpoints were also inaccessible.


## Step 153 PR/base divergence note — 2026-12-06

- PR #1 head `90f500d384683d954f2f7d41578c476ee1dde185` is Open/Draft; GitHub currently reports `mergeable=false`. The work branch compares as 1,499 ahead / 4 behind `main`.
- The four `main`-side commits touch only CI/format-oracle workflows and DEVELOPMENT_HANDOFF.md/WORKLOG.md; no application source is in that delta. No rebase, merge, or update-branch action was performed. Do not reconcile without explicit authorization.
- Latest validated code/test head remains `a57975cc55f6888cbf6d177d2c65222a8771ea92` (171 tests, push/PR CI green); current branch head contains documentation/workflow-only commits after it. Per the updated Actions policy, no automatic run was expected for those commits.

## Step 154 checkpoint — 2026-12-06 official Stata DTA specification review

- Added official StataCorp Stata 19 Programming Reference Manual *[P] File formats .dta* (2025) as SPEC-DTA-001 in SOURCE_REGISTER.md.
- The public PDF explicitly says the installed Stata help dta file contains all technical details required by a programmer. The public overview alone is insufficient; no DTA implementation should begin without that full official help specification.
- DTA scope decision for formats 120/121 remains with the user. No format-version assumptions were made and no third-party DTA reader source was consulted.
- No code/tests changed and no Actions were dispatched.

## Current resume checkpoint — 2026-12-06 (Step 154)

- Active branch: `work/basic-text-io`; PR #1 remains Open/Draft. The work branch is 1,499 commits ahead / 4 behind `main`; GitHub reports mergeability false. The four main-side commits are workflow/handoff/worklog only. Do not rebase, merge, update branch, or write application code to main without explicit authorization.
- Latest validated code/test head: `a57975cc55f6888cbf6d177d2c65222a8771ea92`; push CI `47594551952` and PR CI `47594554804` passed 12 test files / 171 tests, typecheck, build, and archived checksums. The format oracle passed on preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e` in run `47594055051`.
- Steps 148–149 excluded-source exposures are quarantined. Do not open, consult, quote, or derive work from the excluded CRAN vignette or pandas SAS7BDAT reader implementation.
- Step 150 ANES 1948 and 2010–2012 EGSS POR endpoints are official candidates but inaccessible; no binary acquired.
- Step 152 optional SAS Viya census sample probe is in the manual format-oracle workflow; current tools could not download the binary and no workflow dispatch was performed. Compression mode is unknown.
- Step 154 confirms the public Stata .dta overview is insufficient: the official PDF directs programmers to the installed Stata `help dta` file for full technical details. DTA implementation remains blocked until that official help specification is available and the user decides 120/121 scope.
- Actions policy: CI runs on PR lifecycle or explicit dispatch; format oracle is manual-dispatch only. Do not dispatch from this session. No new CI is claimed for documentation/workflow-only changes after the latest validated code/test head.
- Remaining gates: vendor-generated compressed SAS7BDAT fixture, real SPSS POR fixture, full Stata DTA specification and 120/121 decision, broader vendor/version/encoding evidence, final license/notice review, and rStats.js integration.

### Next action

- Continue only with project-owned code/tests and approved public format specifications. To close blocked gates, obtain (1) a legally usable vendor-generated compressed SAS7BDAT sample, (2) a real public SPSS POR sample, and (3) the official installed Stata `help dta` specification plus the user's 120/121 scope decision. Keep all candidate sources distinct from validated fixtures and keep PR #1 Draft.

## Step 155 checkpoint — 2026-12-06 MIT attribution consistency

- Reviewed LICENSE, THIRD_PARTY_NOTICES.md, DEPENDENCY_LICENSES.md, package.json, and the five ReadStat-derived source headers.
- Confirmed no runtime dependencies; TypeScript/Vitest are development-only. Lockfile metadata remains 63 packages, no missing license fields.
- Added explicit notice pointers to src/sas-compression.ts and src/spss-compression.ts; the three ReadStat-derived reader files already carried pointers. THIRD_PARTY_NOTICES.md now cross-checks all five.
- This is an attribution consistency check, not legal approval. No tests/runtime changed and no Actions were dispatched.
- Vendor fixture rights/provenance, DTA specification/scope, and rStats.js integration remain open.

## Current resume checkpoint — 2026-12-06 (Step 155)

- Active branch: work/basic-text-io. PR #1 remains Open/Draft. Current head: d7b34ce1fb001ca0ceb292b5288fff17ad367a15. Comparison: 1,516 commits ahead / 4 behind main; GitHub reports mergeable=false. The four main-side commits are workflow/handoff/worklog-only; do not rebase, merge, update branch, or write application code to main without explicit authorization.
- Latest validated code/test head remains a57975cc55f6888cbf6d177d2c65222a8771ea92: 12 test files / 171 tests, typecheck, build, archived checksums passed. Format oracle passed on eeca51815b807dbbce8a4880d2869f18b9eb991e. Later changes are docs/workflow only.
- Actions policy is manual/PR-lifecycle only. Do not dispatch from this session. No CI is claimed for the documentation/workflow-only commits after the validated code/test head.
- Steps 148–149 excluded-source exposures remain quarantined; do not revisit the excluded vignette or pandas reader implementation.
- Step 150 ANES POR candidates and Step 152 SAS Viya SAS7BDAT candidates are documented, but no binary sample has been acquired. The optional SAS Viya probe is in the manual format oracle and has not run.
- Step 154: public Stata .dta overview is insufficient; full official installed help dta file and explicit 120/121 scope decision are still required.
- Step 155: ReadStat MIT attribution pointers and dependency metadata are consistent at repository level; this is not final legal approval.
- Remaining release gates: vendor-generated compressed SAS7BDAT sample, real SPSS POR sample, full DTA specification and 120/121 decision, broader vendor/version/encoding evidence, final legal review, and integration into rStats.js.

### Next action

- Continue only when new approved material or explicit user decisions are available. Obtain the official Stata help dta specification and scope decision, and legally usable vendor-produced SAS7BDAT/POR files. Otherwise retain the current validated implementation baseline, keep PR #1 Draft, and do not claim release readiness.

## Step 156 checkpoint — 2026-12-06 SAS 9.4 compressed vendor-sample probe prepared

- Added DATA-FIXTURE-006: SAS 9.4-generated RLE and RDC SAS7BDAT example binaries from Fred-Wu/anotherSAS7bdat, pinned at commit 31c69efe4b99fb608fbe55a8d9b67eaa35b843ef. Only the binary data files and README/license metadata are approved; do not inspect any parser source in that repository.
- The manual-only format oracle now downloads both raw files by immutable commit, checks sizes, records SHA-256, reads through haven's public API, and compares against readSas7bdat. No files are committed or uploaded. This probe has not been run.
- Parser/test code is unchanged in Step 156. Last validated code/test head remains a57975cc55f6888cbf6d177d2c65222a8771ea92 (12 test files / 171 tests; typecheck, build, archived checksums passed). The new workflow and documentation changes have not been validated on their exact latest head.
- Current development branch is work/basic-text-io; PR #1 remains Open/Draft and mergeability is false due to main/work divergence. Do not merge, rebase, force-push, or update main without explicit authorization.
- Actions policy remains: no per-commit runs; CI only on PR lifecycle/manual dispatch; format oracle manual dispatch only. Do not dispatch from this session.
- Still blocked: real SPSS POR; complete official Stata help dta specification and 120/121 scope decision; further vendor/version/encoding coverage; final legal review; rStats.js integration.

### Next action

- When the user chooses to spend one Actions run, manually dispatch .github/workflows/format-oracle.yml with ref work/basic-text-io to validate the SAS 9.4 RLE/RDC samples. Inspect the exact run and fix any genuine reader failures. Do not treat a successful sample probe as closing SPSS POR, DTA, legal, or integration gates.
- Step 156 documentation/evidence update commits: WORKLOG `593c6a358d66c7e6bf3f248fabd553de3b4ee2c8`; CLEAN_ROOM_EVIDENCE `2645b2adfaca33b10728f1362deb3949fce1426d`. The handoff update itself is the final commit returned for this checkpoint.

## Step 157 checkpoint — 2026-12-06 consolidated manual validation

- The expensive manual format-oracle workflow now includes the normal CI gates: npm ci, TypeScript typecheck, complete Vitest suite, archived R-oracle checksums, and browser build, followed by external format comparisons. One manual dispatch can cover all automated validation for a coherent development milestone.
- Work-branch workflow commit: 8c3bdb6019ab0dfccba4682ad06040e9047207a3. Main workflow-only commit: 00cc1f7922af1c4118667168290674b930982c3f. Main received no application or test source changes.
- The workflow remains manual-dispatch only with concurrency cancellation. No run was dispatched; the combined workflow is not yet validated. Select work/basic-text-io when dispatching from GitHub Actions.
- The work-branch workflow includes SAS 9.4 RLE/RDC sample probes from DATA-FIXTURE-006. Those samples remain candidate-only until the oracle succeeds.
- Parser/test code has not changed since the last validated code/test baseline a57975cc55f6888cbf6d177d2c65222a8771ea92 (171 tests passed). Current branch changes since then are attribution comments, workflow, and documentation; current exact head still requires the one combined run.
- PR #1 remains Open/Draft and mergeable=false due to branch divergence. Do not merge/rebase/force-push. Real SPSS POR, DTA official help/scope, final legal review, and rStats.js integration remain open.

## Latest verified validation — 2026-12-06 (Step 158)

- Exact tested work HEAD: `162ec4392b35f8029fc8a73f9549a7f79c8e724f`.
- User-dispatched consolidated workflow run `47598006328` (#157) completed successfully; all 38 steps passed.
- Automated checks: npm dependency installation, TypeScript typecheck, 12 Vitest files / 171 tests, all nine archived R-oracle checksum manifests, and browser build.
- Black-box interoperability passed for SAS7BDAT (haven-generated; SAS-distributed uncompressed Sample_Data_18; SAS Viya census uncompressed; third-party-hosted SAS 9.4 RLE and RDC samples), XPORT V5/V8, SPSS SAV/ZSAV (none/byte/zlib), external Curtin SAV, and two XLSX datasets (readxl and Microsoft Financial Sample).
- Official SAS Viya census download succeeded in this run: 78 × 8, 64-bit little-endian, uncompressed; SHA-256 `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`. This corrects the earlier candidate-only/inaccessible status. It does not validate compressed SAS-vendor files.
- SAS 9.4-described third-party-hosted samples passed: RLE 120 × 8 (SHA-256 `a2d3a7379d7fd0c98694d377cf04a3efbb70f577266ec659d9ce1bca7dba0b40`) and RDC 120 × 8 (SHA-256 `56ce2381f34aa81ace1b4ce7ab67c274d1e49a5876710ea7cc80f7510019c416`). Only sample data and README/license metadata were used; no parser source was opened.
- Oracle artifact: `xpt-black-box-oracle`, ID `15965448019`, SHA-256 `a8bcf6d4d215a850544ba4e98db15f11f2e5c83722cf2f5bbc3e7ae16988f1cd`.
- This exact SHA is green; later documentation commits do not change the tested SHA. Do not describe the new documentation commits as separately tested.
- Remaining release gates: real SPSS POR sample; complete official Stata `help dta` specification and explicit 120/121 scope decision; broader vendor/version/encoding evidence; final license/provenance review; and rStats.js integration.
- PR #1 remains Open/Draft. Keep the branch private and do not merge, rebase, force-push, or write application code to main without explicit authorization. Actions remain manual/batched; no run is needed for documentation-only commits.

### Resume next

- Resume the binary-reader quality pass using only project-owned code/tests and approved public specifications. Prioritize structured-error consistency and malformed/boundary-case coverage across SPSS SAV/POR, XLSX ZIP/ZIP64, SAS7BDAT, and XPORT. Keep assertions strict and do not inspect R/GPL or excluded parser sources.
- Do not implement Stata DTA until the complete official programmer specification and the 120/121 scope decision are supplied. Do not claim POR interoperability until a real, legally usable POR file is obtained.



## Latest resume checkpoint — 2026-12-06 (Step 159)

- Active branch: `work/basic-text-io`. The last parser/test-source change is test-only commit `1fca9fd65ecd7b2beb66a9eb11ac8e23163a3d43`; the POR spec and later provenance/handoff/roadmap updates are documentation-only. Always fetch the latest PR head before editing; do not treat later documentation commits as validated code.
- PR #1 remains Open/Draft. Current compare: work branch is 1,549 commits ahead and 7 behind `main`; GitHub reports `mergeable=false`. The seven main-only commits touch only `.github/workflows/ci.yml`, `.github/workflows/format-oracle.yml`, `DEVELOPMENT_HANDOFF.md`, and `WORKLOG.md`; no application source is in that main-side delta. Do not rebase, merge, update branch, force-push, or write application code to main without explicit authorization.
- Latest green combined validation: run `47598006328` (#157), exact tested HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`: 12 Vitest files / 171 tests, typecheck, nine archived checksums, browser build, and all configured public-API comparisons passed.
- Since that exact tested SHA, Step 159 added three SPSS POR tests (resource-limit diagnostics, nonzero-offset typed-array view, and structured truncated-token handling) and updated `specs/spss-por.md`, source/provenance records, and logs. These additions have **not** been validated by Actions. The current HEAD must receive one consolidated manual workflow run before claiming the new tests pass.
- DATA-FIXTURE-005: official SAS Viya census sample was downloaded and compared successfully in run `47598006328` (78 × 8, 64-bit little-endian, uncompressed). It does not close compressed vendor SAS coverage.
- DATA-FIXTURE-006: third-party-hosted SAS 9.4-described RLE/RDC samples both passed in run `47598006328` (120 × 8 each). They are not claimed as SAS-vendor-distributed; only binary data and README/license metadata were used, and no redistribution rights are claimed.
- SPSS POR remains synthetic-only. Official ANES 1948 page exposes a POR download and its public terms permit research/statistical use while prohibiting use of respondent identities; the direct endpoint remains inaccessible through available retrieval. No POR bytes or respondent records were obtained. Do not use HRSA NPDB data without explicit review of its data-use restrictions.
- Stata DTA remains blocked pending the complete official installed `help dta` programmer specification and explicit 120/121 scope decision.
- Clean-room boundary remains: no R/GPL implementation source, no third-party parser source, no quarantined ReactiveStat corpus, and no quarantined legacy text-input material. Keep all public-API oracle use separate from implementation source review.
- Actions policy remains manual/batched with concurrency cancellation. Do not run Actions for documentation-only commits; dispatch the single consolidated workflow once the current test batch is ready.

### Resume next

- Run the consolidated full-validation/format-oracle workflow on `work/basic-text-io` when the user is ready to validate the Step 159 POR boundary-test additions. Fix any failure without weakening assertions.
- Continue with approved project-owned binary-reader boundary tests. Do not implement DTA or claim real POR interoperability until the required official specification/data are available.



## Actions budget policy update — 2026-12-06 (Step 160)

- `.github/workflows/r-compat.yml` is now manual `workflow_dispatch` only; its prior push/path trigger caused run `47598752977` (#88) on a source-register-only change. That run succeeded, but archived output was unchanged and no commit was created.
- `.github/workflows/format-oracle.yml` is manual-only. `.github/workflows/ci.yml` runs only for PR opened/reopened/ready-for-review events or manual dispatch, not every push/synchronize.
- Do not dispatch the R compatibility probe for binary-reader work. Run the consolidated full-validation/format-oracle once after the Step 159 POR tests are ready.
- Current Step 159 test additions remain unvalidated. Last green binary-reader validation is still run `47598006328` on exact pre-Step-159 HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`.



## Latest SPSS POR test checkpoint — 2026-12-06 (Step 161)

- Added a fourth SPSS POR regression test for 80-column physical records with CR/LF folding. The three Step 159 tests cover configured resource-limit diagnostics, nonzero-offset typed-array views, and truncated token streams.
- Current test-only change set adds four tests to the previous 171-test suite (expected 175 total); no parser implementation changed. These tests have not yet run in Actions.
- Latest green binary-reader full validation remains run `47598006328` on exact earlier SHA `162ec4392b35f8029fc8a73f9549a7f79c8e724f`. Do not claim the 175-test suite passes until the consolidated manual workflow succeeds on the current head.
- The R compatibility workflow is now manual-only; no automatic push-triggered runs remain for it. Full format-oracle is manual-only; ordinary CI runs only on PR lifecycle events and manual dispatch.
- Last test-source commit: `f46951face6098a0cc602b2f1a8a0168a36f6c89`. Fetch the latest PR head before the next action; subsequent changes are documentation-only.


## Latest resume checkpoint — 2026-12-06 (Step 162)

- Active branch: work/basic-text-io; exact last fully validated HEAD: 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700.
- Full validation/format-oracle run 47599162189 (#158), workflow_dispatch, completed successfully on that exact SHA; all 38 steps green.
- Verified log details: typecheck passed; Vitest 12 files / 175 tests passed; browser build passed; all nine archived checksum manifests passed; all configured public-API format comparisons passed.
- The four new POR boundary tests (limits, typed-array byteOffset, truncated token, 80-column CR/LF folding) are now validated.
- Artifact xpt-black-box-oracle ID 15965984165, SHA-256 f32cf197a463bf0b2ae54edf836a0c0af8a229bd3ed395c4730a35a66a1d970c.
- PR #1 remains Open/Draft. Do not merge/rebase/force-push or write application code to main without explicit authorization. Actions remain manual/batched; documentation-only changes do not require another run.
- Remaining release gates: real legally usable SPSS POR sample and public-API comparison; complete official Stata help dta specification and explicit 120/121 scope decision; broader format/version/encoding evidence; final licensing/provenance review; integration into rStats.js.

### Resume next

- Continue a project-owned boundary/compatibility audit of active binary readers. Prioritize untested SPSS SAV/POR metadata combinations and XLSX ZIP64/relationship/CRC edge cases; add focused tests and record the work.
- Continue seeking a legally usable real SPSS POR file. Do not use restricted HRSA NPDB records or unverified package-bundled samples.
- Do not implement Stata DTA until the complete official programmer specification and target-version decision are available.


## Pending test batch — 2026-12-06 (Step 163)

- Added classic ZIP and ZIP64 regression coverage for XLSX maxEntrySize and maxTotalUncompressedSize, plus invalid negative values.
- Updated specs/xlsx.md. No parser implementation changed.
- These new tests have not yet run in Actions. Last green baseline: run 47599162189 on exact SHA 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, 12 files / 175 tests.
- Continue the active-reader boundary audit and batch further tests before one manual full-validation dispatch. Do not trigger R compatibility for this work.



## Pending validation batch — 2026-12-06 (Step 164)

- XLSX reader now validates local-header CRC and compressed/uncompressed sizes against the central directory when general-purpose bit 3 is clear. ZIP64 local size sentinels are read from the local ZIP64 extra field.
- Bit-3 data-descriptor entries remain supported; local CRC/size fields are not compared because values are deferred.
- Added tests for classic CRC mismatch, classic size mismatch, ZIP64 local-size mismatch, and valid data-descriptor entries. ZIP64 synthetic fixtures now model local extra fields.
- Added structured errors LOCAL_CENTRAL_CRC_MISMATCH and LOCAL_CENTRAL_SIZE_MISMATCH; updated spec/source register.
- These source/test changes have not been validated. Last green baseline: run 47599162189, exact SHA 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, 12 files / 175 tests.
- Continue the focused active-reader audit, then run the consolidated manual validation once for the completed batch. Do not run the R compatibility workflow.



- Step 164 now validates data descriptors for bit-3 entries against central-directory CRC and 32-/64-bit sizes; tests cover valid and corrupted classic ZIP and ZIP64 descriptors. The signature is optional in the parser contract.



## Latest resume checkpoint — 2026-12-06 (Step 164, current work)

- Current PR/work HEAD: c250cc0021b5307e4ba269f1de2cf2ccb0ce067c.
- Last fully green consolidated run: 47599162189 (#158), exact tested HEAD 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700; 12 Vitest files / 175 tests, typecheck, browser build, nine archived checksums, and all registered black-box comparisons passed.
- Since that tested SHA, Step 163 added one XLSX test for classic ZIP/ZIP64 per-entry and aggregate uncompressed-size limits and invalid negative option values.
- Step 164 changed the XLSX parser to validate local-header CRC/sizes against central-directory metadata when bit 3 is clear, resolve local ZIP64 size sentinels, and validate bit-3 data descriptors (CRC and 32-/64-bit sizes; optional signature supported). Stable errors: LOCAL_CENTRAL_CRC_MISMATCH, LOCAL_CENTRAL_SIZE_MISMATCH, DATA_DESCRIPTOR_CRC_MISMATCH, DATA_DESCRIPTOR_SIZE_MISMATCH. Local ZIP64 missing/truncated extra fields are also tested.
- Step 164 added three XLSX tests: local/central metadata mismatches (including classic and ZIP64 and malformed local extra fields), signed classic/ZIP64 descriptor integrity, and unsigned classic descriptor acceptance. Combined with Step 163, the expected suite is now 12 files / 179 tests. These additions have NOT been validated by Actions.
- Source/spec/test provenance is recorded in SOURCE_REGISTER.md, specs/xlsx.md, WORKLOG.md, and CLEAN_ROOM_EVIDENCE.md.
- No Actions push run was triggered by the latest commits (confirmed for current head). Actions remain manual/batched; do not run R compatibility for binary-reader work.
- PR #1 remains Open/Draft; GitHub reports mergeable=false. Do not merge, rebase, force-push, or update main without explicit authorization.

### Next action

- Finish the current ZIP edge-case review, then ask the user to run one Full validation and statistical format black-box oracle workflow on work/basic-text-io. Inspect the exact tested SHA and all 38 steps; fix failures without weakening tests.
- Do not claim the 179-test suite passes until that run is green.
- Continue real SPSS POR acquisition only through a legally usable public or user-supplied file. Do not use restricted NDACAN/HRSA data or unverified bundled package data. Stata DTA remains blocked pending complete official help dta programmer specification and version scope decision.



## Exact branch pointer — 2026-12-06

- Current work branch HEAD at this checkpoint: 054db8bfdf11283685f0afd30f99571c26816a60.
- Last parser implementation commit in the current unvalidated batch: 1d23df94821b222111b7bdd7cc76d792e9367e50.
- Last test-fixture commit in the current unvalidated batch: 1e6bddb395389772f788c2151b1415e1b2c09e6c.
- Last green validation remains run 47599162189 on 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, 12 files / 175 tests.
- Expected current test suite: 12 files / 179 tests. Current branch has no push-triggered Actions run (verified). PR #1 remains Open/Draft, mergeable=false.
- Next: user runs the manual Full validation and statistical format black-box oracle workflow once on work/basic-text-io; inspect exact SHA and fix any failures without weakening assertions.



## Latest checkpoint — Step 165 (2026-12-06)

- Full validation run #159 (`47600017668`) tested exact HEAD `54a225cda5fb2f5ba0a216f73b370b48d17f4cfc`; TypeScript typecheck passed, but Vitest had 1 failure / 179 tests. The failing test was `test/xlsx.test.ts` — deflate output overflow.
- Root cause: the test changed only the central-directory uncompressed size. Step 164 now correctly checks local-header/central-directory agreement, so the malformed fixture was rejected before reaching Deflate.
- Step 165 corrects the fixture by changing both matching size fields, preserving the intended malformed compressed-payload condition. This correction is not yet Actions-validated.
- Current branch remains `work/basic-text-io`; PR #1 remains Open/Draft. Do not merge, rebase, force-push, or modify `main`. Keep Actions manual/batched; do not dispatch another run until the next coherent validation batch is ready.


## Latest resume checkpoint — Step 166 (2026-12-06)

- Active branch: work/basic-text-io; exact latest fully validated HEAD: 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7.
- Full validation/format-oracle run #160 (47600330559), workflow_dispatch, completed successfully on that exact SHA; all 38 steps green.
- Verified log: TypeScript typecheck passed; Vitest 12 files / 179 tests passed; browser build passed; all nine archived checksum manifests passed; all configured public-API black-box comparisons passed.
- This validates Steps 163–165, including XLSX classic ZIP/ZIP64 expansion limits, local-central CRC/size consistency, ZIP64 local extra fields, signed/unsigned data descriptors, and Deflate overflow diagnostics.
- Next: continue active-reader boundary and interoperability audit. Prioritize the remaining SPSS POR real-file gate and SAV metadata combinations; do not claim real POR interoperability without a legally usable real file. DTA remains blocked until the complete official Stata programmer specification and target-version scope decision are available.
- PR #1 remains Open/Draft. Do not merge, rebase, force-push, or modify main without explicit authorization. Keep expensive Actions workflows manual/batched; no rerun is needed for this documentation update.


## Latest resume checkpoint — Step 167 (2026-12-06)

- Last green full-validation run #160 (47600330559) tested exact HEAD 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7: 12 files / 179 tests, typecheck, browser build, nine checksums, and all configured black-box comparisons passed.
- Step 167 updates the SPSS SAV subtype-20 character encoding record validation and adds focused regression coverage for duplicate/malformed/empty/long subtype-20 names. Current expected suite: 12 files / 180 tests. These changes are not yet Actions-validated.
- Current task branch: work/basic-text-io. Run the consolidated manual validation only after the next coherent test batch is complete; do not dispatch automatically or on each commit.
- Continue active-reader audit and real POR acquisition only through a legally usable source. DTA remains blocked pending complete official Stata programmer specification and target-version decision. PR #1 stays Open/Draft; do not merge, rebase, force-push, or modify main without authorization.


## Step 168 — prepare for final consolidated validation and main integration (2026-12-06)

- User confirmed the previous consolidated full-validation run was green: run #160 (47600330559), exact tested HEAD `2f3bd3ac094211de90640b9e0e2bbedb2b4510d7`, all 38 steps, 12 Vitest files / 179 tests, typecheck, browser build, nine archived checksums, and configured public-API black-box comparisons.
- Step 167 then added SPSS SAV subtype-20 character-encoding record validation and regression tests. Current expected suite is 12 files / 180 tests; this exact change set has not yet been validated. The next user-dispatched Full validation and statistical format black-box oracle run must test the then-current branch HEAD.
- Reconciled the seven main-only commits without changing the work tree: merge commit `3e0b21ed92cbc31e99f0fa506c9d0058c10e47b4` has first parent the prior work HEAD and second parent main `42bf44ff0ed4b211ed92fb97a31a0b5c03832b7f`. The main-side changes were limited to workflow and handoff/worklog files; the work branch already had the identical CI workflow and a more complete manual format-oracle workflow plus newer handoff/log entries. No application source or test content was taken from main, and main was not modified.
- Actions were not dispatched. The manual-only workflow remains the single next automated validation gate. No per-commit workflow trigger was added.
- PR #1 remains Open/Draft pending exact-head validation and final review. A green run does not by itself certify universal format compatibility or close the outstanding real SPSS POR, Stata DTA specification/scope, licensing/provenance, and rStats.js integration gates.

### Next action

- User manually dispatches `.github/workflows/format-oracle.yml` (Full validation and statistical format black-box oracle) with ref `work/basic-text-io`. Verify the run's exact head equals the latest branch head and all steps succeed. If green, update the PR validation record and confirm mergeability; do not merge automatically. If red, inspect the failing job and fix without weakening assertions.
- Before any final main integration, complete or explicitly defer the real POR interoperability gate, record DTA as out-of-scope unless the complete official Stata programmer specification and version decision are supplied, and complete the final license/provenance review. Integrate to rStats.js only after the user approves that separate step.


## Step 169 — exact-head final consolidated validation passed (2026-12-06)

- User reported green. Retrieved GitHub Actions run #162 (`47601322692`), workflow `Full validation and statistical format black-box oracle`, event `workflow_dispatch`, conclusion `success`, branch `work/basic-text-io`, exact `head_sha=22a081f559976751dff7facfd524bb75508422d1`. This exactly matches the current branch HEAD and PR #1 head.
- All 38 workflow steps succeeded. Job log confirms TypeScript typecheck passed; Vitest 12 files / 180 tests passed; all nine archived checksum manifests passed; browser build passed; all configured black-box comparisons passed.
- External comparisons confirmed: haven-generated SAS7BDAT 4×3; SAS-distributed Sample_Data_18 15×3; SAS 9.4-described RLE and RDC samples 120×8 each; SAS Viya census 78×8; XPORT V5/V8; SAV/ZSAV none/byte/zlib; Curtin SPSS sample 10×7; readxl XLSX 71×2; Microsoft Financial Sample 700×16.
- This validates Step 167 subtype-20 encoding-record validation and regression tests on the exact current commit, plus all prior configured checks. It does not establish real SPSS POR interoperability, DTA support, every vendor/version/encoding combination, or legal clearance beyond the recorded provenance/notice scope.
- PR #1 currently reports mergeable=true / mergeable_state=clean, remains Open/Draft, and targets main. The PR has been updated with exact validation evidence and the remaining limitations. No merge or main write was performed.
- Next: after user approval, mark PR ready and squash-merge to main using expected head SHA `22a081f559976751dff7facfd524bb75508422d1`. Keep the repository private; rStats.js integration and retirement of this temporary repository are separate steps requiring explicit approval.


## Step 170 — post-merge baseline and current priorities (2026-12-06)

- Current main HEAD is `fe9c72f704ff8c797f553e6fcef75bea48043d90`; PR #1 is closed/merged.
- Active work branch `work/post-merge-por-dta-audit` was created from that exact SHA.
- Run #162 (`47601322692`) is green on exact pre-merge SHA `22a081f559976751dff7facfd524bb75508422d1`, all 38 steps / 12 files / 180 tests.
- Main's prior handoff and worklog ended at pre-merge Step 169. This Step 170 record supersedes their old PR-open state without deleting historical evidence.
- POR real-file comparison remains open. No license-cleared sample was acquired in the initial public-source triage.
- DTA remains unimplemented and blocked on complete official Stata `help dta` documentation. Do not use third-party parser source; versions 120/121 remain undecided.
- Preliminary license/provenance check confirms the active binary-only entry point and five source-level ReadStat MIT notice pointers. It does not resolve historical text-parser provenance or constitute full legal clearance.
- No source/test code changed; no Actions run was dispatched.
- Next: continue lawful POR sample acquisition; obtain full official DTA specification; perform deeper file-by-file provenance and Git-history review. Keep Actions manual/batched and do not integrate into rStats.js.


## Step 171 — PSPP POR oracle harness (2026-12-06)

- New project-authored test harness: `experiments/create-spss-por-oracle-fixture.R` and `experiments/validate-spss-por-oracle.mjs`.
- It creates a synthetic SAV using haven public APIs, converts SAV → POR → SAV using the documented PSPP `pspp-convert` CLI, and compares `readSpssPor()` with haven's read-back values and selected labels.
- The manual format-oracle workflow installs PSPP and runs this comparison after the browser build. Workflow trigger remains `workflow_dispatch` only.
- PSPP is GPLv3-or-later and is an external, transient test executable only; it is not included in the MIT runtime package.
- The oracle has not yet run. The expected output is a PSPP-generated POR file, not an IBM SPSS-produced external file. Keep IBM SPSS file verification open.
- A source-registration order deviation (PSPP public docs opened before being added to SOURCE_REGISTER.md) is explicitly recorded in CLEAN_ROOM_EVIDENCE.md. No PSPP source code was accessed or copied.

- Local validation limitation: `node --check` passed for the validator script; this environment has no `Rscript` or `pspp-convert`, so the R fixture generator and end-to-end POR oracle were not executed. The manual GitHub Actions workflow is the required next execution point.

## Step 172 — latest validated checkpoint (2026-12-06)

- Latest branch HEAD: `86f48147e83966b0c7278f4087e315f69f8ec461`.
- GitHub Actions run #163 / ID `47649675052` completed successfully on this exact HEAD. All 41 primary numbered steps passed; typecheck, 12 files / 180 Vitest tests, nine checksum manifests, browser build, and all format oracles passed.
- PSPP 2.0.0 generated a real 820-byte POR fixture (4 rows x 4 columns). The independent comparison passed against the PSPP→SAV→haven public-API round trip.
- PSPP-generated synthetic-file interoperability is now verified. IBM SPSS-generated POR and external archival POR files remain unverified.
- This is the latest validation point; do not rerun Actions without a substantive code/test/workflow change.
- Resume with external POR sample provenance search, complete official Stata `help dta` specification acquisition, and file-by-file provenance/Git history review. DTA implementation remains blocked until the complete official specification is available.


## Step 173 — file-level provenance audit checkpoint (2026-12-06)

- Added `PROVENANCE_AUDIT.md`, mapping all 13 active TypeScript files to their recorded origin, source basis, and license class.
- Retained pre-squash branch `work/basic-text-io` still exists. Git path history was queried for the active binary modules and legacy text files. Five modules are explicitly MIT-licensed ReadStat adaptations; eight are project-authored binary infrastructure/format/API files, with relevant public documentation source IDs recorded.
- Verified the active `src/types.ts` was newly added after deletion of the original text-input types file; its first binary replacement commit adds only binary DataFrame primitives. Verified the active `src/index.ts` was newly added after deletion of the mixed text/binary entry point and exports only binary readers/helpers.
- The PR #1 description expressly acknowledges unresolved historical ReactiveStat CSV corpus influence. The text parser remains quarantined; this history is not certified clean-room.
- Seven `test/fixtures/manual/` text files are described as independently authored/manual-only/not loaded by Vitest, but individual provenance is not established by current records. Exclude them from rStats.js transfer until re-authored or independently cleared.
- ARK YLT was rechecked as a POR lead. Current dataset page links to SAV (e.g. `ylt03w1.sav`), while older technical notes describe portable availability. No POR file acquired; lead rejected for now.
- No source/test code changed. No Actions rerun is required. Latest validated code/workflow head remains `86f48147e83966b0c7278f4087e315f69f8ec461` (run #163 green); later changes are documentation only.
- Next: continue source/fixture rights audit and seek an IBM SPSS-produced POR file; DTA remains blocked on full official `help dta` documentation.

## Step 174 — external POR sample candidate (2026-12-06)

- Strong candidate identified: University of Southampton LifeLab dataset, DOI `10.5258/SOTON/D1606`, record 448205. Indexed metadata lists a 939 kB `lifelabtrial.por` under CC BY.
- The official landing page, REST metadata endpoint, and OAI-PMH endpoint were inaccessible from this environment; no file ID or validated binary download URL was recovered. No file bytes were acquired. Do not guess a download path.
- This is a rights-cleared candidate, not a test fixture. If later obtained, keep it ephemeral, avoid row-level output/artifact upload, and preserve CC BY attribution. It contains de-identified adolescent trial responses.
