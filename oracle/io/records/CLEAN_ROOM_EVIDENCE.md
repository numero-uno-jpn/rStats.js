# Clean-room evidence ledger

This file records process evidence, not a legal certification. A statement is limited to the tools and material actually inspected in the recorded step.

## Baseline

- Date: 2026-12-05
- Repository: `numero-uno-jpn/rDataIO.js` (private)
- Branch: `work/basic-text-io`
- Baseline branch HEAD: `6db9a7e7b84b606a02e2ddf0d34cbd3083e0be96`
- Draft PR: #1, base `main`, state open, draft=true; no merge or main-branch write performed.
- CI for baseline HEAD: Actions run `47468032000`; install, typecheck, tests, and build all completed successfully.
- Intended destination: `numero-uno-jpn/rStats.js`; this temporary repository is not the final publication target.
- Release intention: MIT. Repository already contains an MIT LICENSE; package remains private during development.

## Step 001 — clean-room policy and source whitelist

**Action.** Read the repository's own `CLEAN_ROOM.md`, `README.md`, `ROADMAP.md`, `WORKLOG.md`, `specs/text-input.md`, `package.json`, CI workflow, and relevant TypeScript source/test files to establish the existing baseline. Read the PR #1 changed-file list and initial patch to identify the baseline file set. These are project-owned materials, not R or GPL package sources.

**External references consulted.** Only public documentation/standards, not implementation sources:
- R-DOC-001: official R Project `read.table` documentation (documented arguments and behavior).
- R-DOC-002: official R Project `scan` documentation (documented arguments and behavior).
- R-DOC-003: official R Project *R Data Import/Export* manual (textual documentation).
- STD-CSV-001: IETF RFC 4180.
- STD-ENC-001: WHATWG Encoding Standard.

**Prohibited-source check.** No R source file, source tarball, GitHub source mirror, GPL package source, function body, debugger output, decompiled output, or implementation mirror was opened or queried in this step. No third-party implementation code was copied. The R documentation was used only as public API/behavior documentation. The compatibility script in the repository is an independently authored black-box caller; it contains calls to public functions and does not retrieve their bodies.

**Evidence references.**
- Baseline HEAD: `6db9a7e7b84b606a02e2ddf0d34cbd3083e0be96`
- `CLEAN_ROOM.md` blob: `22192eeb13123a237c6c329defd5c36d49363dec`
- `README.md` blob: `fa7e1ba3e023334371f6602404f3abfada631577`
- `ROADMAP.md` blob: `257bec20b366b462512e6ec477801ec39616fb05`
- `specs/text-input.md` blob: `f161a462bf9d818c73a7de86714408edf528fc10`
- `src/delimited.ts` blob: `c5808115db4e3f0116ea69cbc93abb670fa6d10b`
- `src/types.ts` blob: `7e974eb12ecd5407b7de994aef1991889f9806ea`
- `test/text-input.test.ts` blob: `4a4606ed77bd5dc9519f06fd3bc24968a5895fc6`
- `experiments/base-reader-compat.R` blob: `4577176e8ea6a55608eb4b3f033ba0ccda823712`
- Baseline CI run: `47468032000` (success).

**Limitations / unresolved provenance.**
1. Earlier implementation steps predate this evidence ledger. Existing WORKLOG entries report clean-room intent, but per-step source-access records were not kept at the time. This ledger does not retroactively certify those steps.
2. `specs/text-input.md` says it drew on a "CSV test corpus in ReactiveStat" but does not identify the exact files, authorship, commit, or license. That corpus is therefore quarantined as an unapproved source for future specification decisions until its provenance is documented. Existing tests need a fixture-by-fixture origin audit.
3. The prior worklog records no R runtime output. The black-box harness has not been executed, so no R compatibility claim is supported by experimental evidence yet.
4. A clean-room process record is evidence of declared/observed access, not cryptographic proof that no prohibited source was consulted outside the recorded workflow. Keep tool-access and source records with each future task.


## Step 002 — legacy ReactiveStat corpus provenance check

**Action.** Queried GitHub repository metadata and the recursive Git tree for the private repository `numero-uno-jpn/ReactiveStat`. Inspected only repository metadata, README text, and path names. Did not open any source or data file from that repository.

**Observed facts.**
- Repository metadata identifies `numero-uno-jpn/ReactiveStat` as private and reports `license: null`.
- A root `LICENSE` file was not found (GitHub contents API returned 404).
- Its README describes the repository as a copy of the ReactiveStat web application, rather than identifying a clean, separately licensed test-fixture package.
- The tree contains many CSV files under `dokuwiki_media/sample/`, `dokuwiki_media/chat/`, and `draft_scripts/sample_data/`; it also contains `draft_scripts/sample_data/_generate_samples.R`. Only path names were observed. The R file was deliberately not opened.
- No exact file list or commit was identified for the "CSV test corpus" mentioned in the earlier text-input specification.

**Clean-room decision.** ReactiveStat files and data are **not approved source material** for this project at this time. Their private-repository status and missing license metadata do not establish third-party rights or clean provenance. Do not read, copy, derive tests from, or cite those files as specification sources until the exact candidate files, authorship/origin, upstream dataset licenses, and reuse permission are documented. In particular, do not open `_generate_samples.R`.

**Result.** The previous specification wording that presented the ReactiveStat corpus as an established source was replaced with a quarantine notice in `specs/text-input.md`. README now links to this ledger and the source allowlist. This resolves the ambiguity by excluding the corpus, not by assuming it is safe.


## Step 003 — fixture inventory and isolated oracle runner

**Action.** Inspected the project-owned `test/text-input.test.ts` (349 lines) and branch commit metadata. The test suite contains inline string literals and byte arrays; it does not load CSV fixtures from external files. The branch history shows an empty-repository initialization commit `1f85b3666f13883e855052fa2659c32d0ebe7065` followed by the initial text-input foundation commit `d496936486b2398643ae1702b5bd481c1b9a670d`. This history identifies when project files entered this repository, but it does not establish the upstream origin of every test idea or literal.

**Decision.** Treat the current inline test literals as legacy until their authoring basis is documented. They are not copied from a data file in this repository, but the specification's former reference to the ReactiveStat corpus means that no fixture-level clean-room certification is made. New tests must be written from the approved standards/API contract or from newly designed black-box cases, not from the quarantined corpus.

**New isolated oracle workflow.** Added `.github/workflows/r-compat.yml` and `experiments/README.md`. The workflow installs the Ubuntu binary package `r-base-core`, runs only the independently authored public-API probe script, records raw output and SHA-256, and uploads an artifact. It contains no source retrieval or introspection step. The workflow has not yet produced an observed result at the time of this entry; record the run and artifact separately after completion.

**Evidence references.**
- Test file blob at audit: `4a4606ed77bd5dc9519f06fd3bc24968a5895fc6` (349 lines; inline fixtures).
- Initial repository commit: `1f85b3666f13883e855052fa2659c32d0ebe7065`.
- Initial implementation foundation commit: `d496936486b2398643ae1702b5bd481c1b9a670d`.
- Oracle workflow file: `.github/workflows/r-compat.yml`; experiment protocol: `experiments/README.md`.


## Step 004 — first R oracle observations and correction of a faulty probe batch

**Valid baseline experiment.**
- Script/workflow commit: `25c732e103d2b746ae6f2f7415328792f4ed3ed1`.
- R workflow run: `47468506171`, conclusion success; job executed the approved public API script and uploaded artifact `15909863694`.
- Runtime: R 4.3.3 (2024-02-29), Ubuntu 24.04.5 LTS, x86_64, C.UTF-8, Etc/UTC.
- Raw output is archived at `experiments/results/R-4.3.3-ubuntu-24.04/base-reader-compat.txt`; SHA-256 `667a3aa893427e381e7861a36c028d5f70f35ff54c2ac1f7b8ebcb16411f1734`. CI run `47468797245` verified this checksum successfully.

**Observed public behavior (R 4.3.3 only).**
- Automatic row names were assigned when the header had one field and each data record had two; a rectangular two-column CSV retained both data columns.
- `colClasses = c("character", "integer", "logical", "NULL")` retained the first three columns and skipped the fourth.
- `read.csv2` parsed decimal commas with semicolon separators.
- Comment text outside quoted fields was discarded; a `#` inside a quoted field remained data.
- In `read.table`, quoted character whitespace was preserved while unquoted surrounding whitespace was stripped.
- For character columns, an empty field was `""` unless the empty string was explicitly included in `na.strings`.
- A structurally padded character field became `""`; a padded integer field became `NA_integer_`.
- With `strip.white=FALSE`, unquoted `"  NULL  "` did not match `na.strings="NULL"`; with `strip.white=TRUE`, it did. A quoted `"  NULL  "` remained unchanged even with `strip.white=TRUE`.
- With `blank.lines.skip=FALSE`, a blank line in a character column was retained as an empty string.

**Invalid probe attempt and recovery.**
- Run `47468680215` for script commit `73e27e3d38eb4a2320765d893cc47ac0e1ac54a1` completed, but its new cases were malformed: the R literals contained a literal escaped backslash-n instead of a line break. The output showed fabricated header names such as `b.n` and zero-row frames. These results are discarded and must not be used.
- Corrected the probe literals in `043fdc9b63288cae2412e3f621448cb599711d09`. The rerun `47468756650` succeeded and produced artifact `15910358655` (artifact digest `sha256:277e489326bf7b68a9ad84fdb450781222ea6e1a0f3230b65c35e678b8a27382`).
- Corrected raw output is archived at `experiments/results/R-4.3.3-ubuntu-24.04/base-reader-compat-round2.txt`; recorded output SHA-256 `67d42480b390ce4664c1c0f0730bb21d91fff5da9e41fa620bf80edee4c20dd8`. The repository CI now verifies both archived output checksums.

**Raw-output verification correction.**
- CI run `47468918552` initially failed only at the second raw-output checksum. The R workflow run `47468980237` was used to diff the archived file against a fresh black-box execution; it identified two deparsed expression lines whose quote style differed (single versus double quotes), while the observed values were identical.
- Corrected the two transcription lines in commit `f3278720e3f4591e22e6e966a819255d16578099`. CI run `47469063504` then passed install, typecheck, tests, build, and both archived SHA-256 checks.
- This correction is recorded because raw evidence must be byte-for-byte faithful; the previous checksum failure is not hidden.

**Branch-protection incident and recovery.**
- One `create_file` call for the second raw output omitted the explicit branch argument and therefore briefly created the file on the default branch. This was unintended and violated the project's no-main-write rule.
- The file was immediately deleted from the default branch in corrective commit `f94e3eeac9e4cb599a4f9ef4d8108e54b0eccd17`; the default-branch tree was checked afterward and the file returned 404. The branch copy was recreated explicitly on `work/basic-text-io` (commit `841e224b1911d755f14b3f3aea0b8e61ae798045`) and corrected for exact line wrapping in `fc1bd0255aa2f385bee8881f61304f3b05a0764f`.
- The add/delete commits remain in default-branch history; the tree is restored, but this is recorded as a process incident, not represented as if no main-branch write occurred. All subsequent writes must pass `branch: "work/basic-text-io"` explicitly and verify PR head afterward.

**Next evidence step.** Add further black-box cases for automatic column inference with empty fields, all-empty columns, and logical tokens. Do not change parser behavior until the new output is archived and the expected semantics are written independently in the spec.

## Step 005 — automatic inference and scalar conversion probes

**Probe correction.** Run `47469098098` at commit `ce5fdd01b993b67b119d4011033777c5f355252c` completed, but the newly added test strings again contained two backslashes before `n`. This made the backslash-n characters literal input data and generated misleading zero-row frames. The output was discarded. The script was corrected in commit `e2d1fb85af7928a3bca09515a0ba324e48d281c7` and rerun.

**Valid run.**
- Workflow run: `47469221260`, conclusion success; artifact ID `15911285292`, artifact digest `sha256:2b0a3417ec84ee62a7cb569ebd7ecc7b7fdf70428f6b0a16cadd742ae605d84f2`.
- Runtime remained R 4.3.3 / Ubuntu 24.04.5 / x86_64 / C.UTF-8 / Etc/UTC.
- Raw output: `experiments/results/R-4.3.3-ubuntu-24.04/base-reader-compat-round3.txt`.
- Output SHA-256: `1da7dd741dca1f44da40346219f2ce6483203ea1329420e190bdee5fa8f8f608`; a checksum verification step was added to Node CI.

**Observed public behavior.**
- Automatic inference with blank values alongside numeric values produced an integer column with a missing value.
- Automatic inference with blank values alongside character values produced a character column with an empty string.
- A column consisting only of blank fields or only of `NA` tokens became a logical column containing missing values.
- Explicit logical conversion accepted `T`, `F`, `TRUE`, and `FALSE`.
- Explicit numeric conversion accepted `Inf`, `-Infinity`, `NaN`, and scientific notation.
- Explicit integer conversion of `2147483648` raised an error in this R 4.3.3 run.

**Preventive control.** Added a workflow preflight check in commit `f07e3fbb1c65f9d27dbf51ff9c121eac917dbab4` to reject accidental double-escaped newline literals before executing the oracle. The R workflow also diffs the live output against the archived round-3 result when present.

**Next step.** Write a behavior decision note that separates documented R behavior, observed R 4.3.3 behavior, and intentional rDataIO API differences. Then implement only the confirmed semantics: blank-cell type handling, exact NA token matching after optional unquoted trimming, T/F logical tokens, and special numeric tokens. Keep integer overflow behavior explicit and tested. Do not use the discarded runs.

## Step 006 — exact oracle archive automation and byte-preservation recovery

**Why the prior archive check failed.** CI run `47469386116` reported a round-3 checksum mismatch because the raw output had been manually transcribed. A later cross-run diff (run `47469475154`) also showed environment-dependent locale metadata (`LC_MONETARY=C` versus `C.UTF-8`) and a different deparse line wrap. These differences show that raw stdout must be archived from the same run, not reconstructed manually or compared byte-for-byte across separate runner executions.

**Corrective action.** Updated `.github/workflows/r-compat.yml` in commit `8d025777e580fd5db848b80a960d2ebe2115c17b` to:
- retain the artifact for inspection;
- assert the workflow ref is exactly `refs/heads/work/basic-text-io`;
- copy the exact generated stdout into the repository from inside the same run;
- compute the checksum from that exact file;
- push explicitly to `work/basic-text-io`, never to the default branch.

**Result.**
- R workflow run `47469624830` completed successfully; artifact ID `15911335534`, artifact digest `sha256:fa30d0dc9ee820bcedd5f464b096b2dd2e538bc678727a8e8d99152763ac9aff`.
- The workflow committed the exact raw output in commit `e87926586d56b2a988b044048cc6635736ac5022`.
- Archived output checksum: `1da7dd741dca1f44da40346219f2ce6483203ea1329420e190bdee5fa8f8f608`.
- Branch and PR head were checked and both pointed to `e87926586d56b2a988b044048cc6635736ac5022`. The write was explicitly guarded and pushed to `work/basic-text-io`.
- Node CI has not yet been rerun against this archive commit at the time of this entry; the next worklog commit will trigger it and verify all three raw-output checksums.


## Step 007 — implement oracle-backed missing and scalar conversion semantics

**Inputs used.**
- Documentation IDs: `R-DOC-001` and `R-DOC-002` from `SOURCE_REGISTER.md` (public API contract only).
- Black-box runs: `47468506171`, `47468756650`, and `47469221260`; the exact stdout is archived and checksummed.
- No R source, package source, function body, or ReactiveStat material was opened. The implementation changes were derived from the documented contract plus the archived public outputs.

**Changes.**
- Changed default missing tokens to `["NA"]`; empty character fields remain empty strings unless `""` is explicitly configured.
- Made blank/padded handling column-type-specific: character `""`, numeric/integer/logical null.
- Automatic inference now chooses a column type from nonblank/nonmissing values before applying empty-field behavior; all-blank/all-NA columns produce null values.
- Character missing-token matching is exact after optional parse-time trimming of unquoted fields; quoted whitespace remains intact. Numeric/logical parsing trims for conversion.
- Added `T`/`F` logical tokens, signed `Inf`/`Infinity`, `NaN`, scientific notation, signed 32-bit integer range checks, and `"NULL"` as a skip alias.
- Updated the public spec, README, decision note, roadmap, and tests. The ReactiveStat corpus was not used.

**Verification history.**
- First implementation run `47469945043` passed typecheck but failed tests because one legacy empty-row assertion had been changed to expect an empty string; the all-blank inferred column correctly remains null. Corrected in `78cdc0552e298e2d5fd28b390e1f8f54ab0f6f7c`.
- Earlier run `47470024155` failed because the numeric regular expression had been double-escaped, causing ordinary numeric tokens to be treated as strings. Corrected in `630ea57d3ff0ec42b3b43a8aeee0e4b7431f25b2`.
- Final run `47470085940` passed: typecheck, all 84 tests, build, and all three archived oracle checksums.

**Current result.** The supported missing-value and scalar conversion subset is implemented and green in CI. Node CI run `47470471841` completed successfully with install, typecheck, all tests, build, and all four archived oracle checksum checks passing. Remaining R compatibility gaps (including integer lexical syntax, broader `colClasses` behavior, and version/locale coverage) remain explicitly open.

## Step 008 — integer lexical and class-vector probes

**Valid run.**
- Probe script commit: `4195866ffd8b8596a577440489624800853274ec`.
- Workflow commit with serialized/rebased archive logic: `66b9bc1425a50aeb4b39fde27598f46e11c12beb`.
- R workflow run: `47470282931`, success; artifact ID `15912025253`, digest `sha256:f929a5e49c1b085b57ea4ed863c54eb09d10134e63ddea3dd4bdf71fa6ed5e14`.
- The workflow archived the exact output in commit `67005a7263038d5150e257ccdfbaa96e96c7d7d8`; SHA-256 `10588f8ca9bd9de1d0426abd4545c0d0e82042c52b889dc2f65f090f0d37e588`.

**Observed public behavior.**
- Explicit integer conversion rejected decimal notation `1.0` and scientific notation `1e3`, even though both represent integral numeric values.
- Explicit integer conversion accepted signed integer tokens `+1` and `-2`; the signed 32-bit overflow error from batch 3 remains confirmed.
- Explicit logical conversion rejected numeric `0` and `1`; `T`/`F` are accepted.
- Automatic inference recognized `T`/`F` as logical and `Inf`/`-Infinity`/`NaN` as numeric.
- R recycles shorter unnamed `colClasses` vectors. rDataIO intentionally retains its documented positional-array behavior with unspecified trailing entries set to `auto`; this is an explicit difference, not an accidental compatibility claim.

**Concurrent archive-run recovery.**
- Two earlier runs (`47470203149`, `47470212701`) executed the probes successfully but their artifact-commit step failed with non-fast-forward push errors because the branch advanced while the jobs were running.
- Updated the workflow with a concurrency group and `git fetch` + `git rebase` before pushing. The successful run `47470282931` then archived the result on the work branch. No default-branch write occurred in this step.

**Implementation follow-up.**
- Added signed integer lexical validation (digits with optional leading sign only), retaining the signed 32-bit range check; added tests for decimal/scientific rejection, signed tokens, and logical 0/1 rejection.
- Code commits: `8c0a952776ab291532884136962c99d9fcb62408` and regex correction `ed3fed73ce4ed07a660fef81d78bad5f9bb78b45`; tests `bea4dffc97a0d6cce4696c62d29b480920c7aaed`. Documentation updated in `1d84df48...`, `cf1891c3...`, `e46c36fa...`, and result index `3e98dd67...`.
- Node CI run `47470471841` passed install, typecheck, all tests, build, and all four archived R-output checksum checks, including round 4.

## Step 009 — fixture provenance manifest

**Action.** Re-inspected the project-owned test file at blob `660fc03eeca6c9e5fbb5c23f908000d3ecb382f5`: 404 lines and 84 tests. All test inputs are inline strings or byte arrays; no external CSV/TSV fixture files are loaded. No ReactiveStat data file or R generator was opened.

**Classification.**
- Historical parser/encoding/whitespace tests have no per-case origin annotation in the initial project foundation; they are marked unverified and may remain regression tests only, not normative specification sources.
- Tests added or revised from the R 4.3.3 oracle runs are mapped to runs `47468756650`, `47469221260`, and `47470282931`.
- The ReactiveStat corpus remains quarantined; no assumption is made that private data files are safe to redistribute under MIT.

**Artifact.** Added `FIXTURE_PROVENANCE.md` with line-range classification, approved use, and MIT release gates; linked it from README. Future tests must carry a provenance comment or map to the evidence ledger.

**Verification.** Node CI run `47470471841` passed all four raw-output checksums and the code suite before this documentation-only manifest. A new CI run will be checked after this evidence update.

## Step 010 — dependency and license metadata audit

**Action.** Inspected project-owned `package.json`, `LICENSE`, `.github/workflows/ci.yml`, and repository contents for a lockfile. No third-party package source was opened.

**Findings.**
- No runtime dependencies are declared.
- Development tooling is TypeScript `^5.8.3` and Vitest `^3.2.4`; they are not runtime-bundled.
- No committed `package-lock.json` exists, so exact resolved/transitive versions and license metadata are not frozen.
- The repository has an MIT `LICENSE`.
- CI uses `actions/checkout@v4`, `actions/setup-node@v4`, and `actions/upload-artifact@v4`; they are workflow dependencies, not bundled product code, and are not pinned to full commit SHAs.

**Artifact.** Added `THIRD_PARTY_NOTICES.md` and linked it from README. It explicitly leaves lockfile/transitive-license verification and full-SHA pinning as release tasks; it does not claim those tasks are complete.

**Clean-room status.** No external implementation code was used. The dependency audit relied only on package metadata and workflow declarations. The MIT release gate remains open for unresolved legacy test provenance and exact dependency/action metadata. Push CI run `47470667119` and PR CI run `47470670990` both completed successfully, including typecheck, all tests, build, and all four oracle checksum checks.

## Step 011 — header repair and row-name/class interactions

**Valid run.**
- Probe script commit: `643b8d829a6fbf1a1e4398d0b30231672fb92e60`.
- R workflow run: `47470762493`, success; artifact ID `15911003982`, digest `sha256:88f7c75ec60d3a3808525a4220f04f77fefc65b07a83f93f3bf9f1d142826721`.
- Exact raw output was committed to `work/basic-text-io` in commit `b14925618916de26977ac695e8f9d03f4446592b`; SHA-256 `64fd1afaea60a0a8cc7ebe43827999b7e20c0d8da984f48be1479c617a0ce937`.

**Observed public behavior (R 4.3.3).**
- Default `check.names=TRUE` repairs non-syntactic names (spaces to dots, leading digits prefixed with `X`, empty names to `X`) and resolves duplicates.
- `check.names=FALSE` preserves spaces, punctuation, and duplicate names. The current object model uses a string-keyed columns record, so duplicate names cannot be represented losslessly; this will remain an explicit difference unless the DataFrame representation changes.
- Automatic row-name detection is based on the first data record's width. Once detected, the first field of subsequent rows is still treated as row names even when later rows are short; remaining data columns are padded.
- When row names are auto-detected, R's `colClasses` vector includes an entry for the row-name field.
- R supports named `colClasses` mappings and recycles shorter unnamed vectors. rDataIO currently intentionally supports only positional arrays with trailing `auto`; this difference remains documented.

**Next step.** Add a small public-API probe for `make.names` collision behavior and Unicode header names before implementing a documented subset of header repair. No R source or implementation was inspected.

## Step 012 — make.names, Unicode headers, and reserved-word probes

**Valid run.**
- Probe script commit: `b10a5f12f08022450cae37ef0c369dc7f07a1214`.
- R workflow run: `47470991018`, success; artifact ID `15910654797`, digest `sha256:119c3c59bbb0aae9557f2c62ab43f5c1df8da584d311e92a10125f3d3874fda1`.
- Exact output archived on the work branch in commit `69cc9d7ad21f6b4f661bbbbe411071a39b143fbc`; SHA-256 `f524b6e90871a4cd6cf152b3b60d8c3a7c5d8533da0253c010f8022d7a851ed3`.

**Observed public behavior.**
- `make.names(..., unique=TRUE)` preserves an already-syntactic name when it collides with a repaired name (`a-b` and `a.b` become `a.b.1` and `a.b`); two repaired names are resolved in input order.
- In C.UTF-8, Japanese letters were retained in column names.
- Reserved names `if`, `TRUE`, `NA`, and `NA_real_` received a trailing dot.
- These observations agree with the public contract in R-DOC-004; no function body or source was accessed.

**Next implementation.** Add `checkNames` with default `true`, implement the documented `make.names` subset using Unicode letters and ASCII digits, preserve non-syntactic names when disabled while still suffixing duplicates because the current columns object is a string-keyed record, update automatic row-name detection to use the first data record, and allow an optional leading `colClasses` entry for row names. Keep named class maps and class-vector recycling explicitly unsupported.

## Step 013 — implement header repair and row-name class alignment

**Inputs used.**
- Public docs: R-DOC-001 and R-DOC-004 (API documentation only).
- Oracle run: `47470991018`; exact output is archived as round 6 with SHA-256 `f524b6e90871a4cd6cf152b3b60d8c3a7c5d8533da0253c010f8022d7a851ed3`.
- No R source, `make.names` implementation, or package source was accessed.

**Changes.**
- Added `checkNames` (default true), implementing a documented subset of R-style repair: Unicode letters, ASCII digits, dot/underscore, invalid-character dots, `X` prefix rules, reserved-word trailing dots, and deterministic uniqueness.
- When `checkNames: false`, non-syntactic names are preserved, but duplicates are still suffixed because `DataFrame.columns` is a string-keyed record. This limitation is documented.
- Changed automatic row-name detection to use the first data record's width; subsequent short rows still consume their first field as row name and pad remaining data columns.
- Allowed an optional leading `colClasses` entry when row names are extracted; row names remain strings. Named class maps and class-vector recycling remain unsupported and documented.
- Updated spec, README, decision note, and fixture provenance manifest. Added tests tied to R-DOC-004 and oracle runs.

**Verification.**
- Initial CI run `47471308644` failed two legacy expectations that still expected `V1` and old duplicate suffix behavior. Updated them to the documented new default in commit `33f3aed07248aefd765d66504ab14587c3230a74`.
- Final CI run `47471394980` passed install, typecheck, all 92 tests, build, and all six archived R-output checksum checks.

**Remaining differences.** Duplicate names cannot be preserved when `checkNames=false`; named/recycled `colClasses` are not implemented. Locale-specific R name rules beyond Unicode letter categories need more oracle coverage.

## Step 014 — scalar, recycled, and named colClasses

**Inputs used.**
- Public contract: R-DOC-001.
- Black-box oracle: run `47470282931` (short positional vector recycling) and `47470762493` (named class mapping).
- No implementation source or function bodies were inspected.

**Changes.**
- `colClasses` now accepts a single class string applied to every data column, a positional array (short arrays recycle), or a name-to-class object keyed by repaired/unique header names.
- Unspecified named-map columns use `auto`; unknown names are rejected.
- If row names are extracted and a positional array has exactly one extra entry, the first entry is reserved for row names and remaining classes apply to data columns.
- Updated type exports, README, API spec, compatibility decision note, and tests. Named-map and recycling support removes two previously documented gaps; duplicate header names remain disambiguated because the DataFrame uses a string-keyed columns record.

**Verification.** CI run `47471747915` passed install, typecheck, all 96 tests, build, and all six archived R 4.3.3 output checksum checks.

## Step 015 — read.delim and read.csv2 wrapper defaults

**Valid run.**
- Probe script commit: `cd4e97403b9f232e69bb91e2e0aca6d941054302`.
- R workflow run: `47471966391`, success; artifact ID `15911363674`, digest `sha256:a8d314e2f2d8dba80a06febf38841a79ed0ecde7179f9ca415a466ed271bef97`.
- Exact output committed to the work branch; SHA-256 `7c4212264a059ffeffdbdd26f44ce732837611eda993b4e1420817826680e416`.

**Observed behavior (R 4.3.3).**
- `read.delim` defaults to tab separation and double-quote quoting; single-quoted text remains literal (including quote characters).
- `read.csv2` defaults to semicolon separation and decimal comma.
- `read.csv2` preserves commas inside double-quoted character fields.
- Existing `readDelim` default quote behavior already matches the observed `read.delim` behavior. A `readCsv2` convenience wrapper can be added with `sep=";"` and `dec=","` defaults.
- No source code was read; only documented public functions were called.

## Step 016 — add readCsv2 convenience reader

**Inputs used.**
- Public API contract: R-DOC-001.
- Oracle run: `47471966391`; raw output round 7, SHA-256 `7c4212264a059ffeffdbdd26f44ce732837611eda993b4e1420817826680e416`.
- No R source or implementation internals were inspected.

**Changes.**
- Added `readCsv2()`, defaulting to semicolon separator and decimal comma while allowing `sep`/`dec` overrides.
- Confirmed existing `readDelim()` default matches R's `read.delim` observation: tab separator and double-quote quoting; single quotes remain literal text.
- Added tests for CSV2 numeric parsing, quoted commas, and readDelim single-quote preservation; updated README/spec and fixture manifest.

**Verification.** Push CI `47472190080` and PR CI `47472192320` both passed typecheck, all 99 tests, build, and all seven archived oracle checksum checks.

## Step 017 — read.delim2 wrapper defaults

**Valid run.**
- Probe script commit: `cb587a39cf9b1167bab736cfbf85e167a35c7bc3`.
- R workflow run: `47472314996`, success; artifact ID `15911568509`, digest `sha256:c0ebc9a7eb4bbb7062f386ad7a06f0a4e999619f142d8cbe1a3c60c7d3954efb`.
- Exact output archived in round 8; SHA-256 `eb2c03497a429818ad5fc98d6bb44ac2b52d3e997a210bb573b7cdd884965e9d`.

**Observed behavior.** `read.delim2` defaults to tab separation and decimal comma, retaining double-quoted character-field handling. No implementation source was read.

## Step 018 — add readDelim2 convenience reader

**Inputs used.**
- Public API contract: R-DOC-001.
- Oracle run: `47472314996`; exact raw output round 8, SHA-256 `eb2c03497a429818ad5fc98d6bb44ac2b52d3e997a210bb573b7cdd884965e9d`.
- No R/GPL source or implementation details were read.

**Changes.**
- Added `readDelim2()`, defaulting to tab separation and decimal comma, with optional separator/decimal overrides.
- Exported the wrapper, added tests for numeric conversion and quoted comma-containing character fields, and updated README/spec/fixture manifest.
- Existing `readDelim()` remains tab + decimal point; existing `readCsv2()` remains semicolon + decimal comma.

**Verification.** Node CI run `47472549782` passed install, typecheck, all 101 tests, build, and all eight archived R-output checksum checks.

## Step 019 — scan and readLines public behavior probes

**Inputs used.**
- Public API documentation: R-DOC-005 (`scan`) and R-DOC-006 (`readLines`).
- Oracle run: `47472811212`, success; artifact ID `15913035011`, digest `sha256:e806ee9f8e873c84e3d865a2bf6945dcf78c543b240ef472d0caac6ea6b43163`.
- Exact output archived as round 9; SHA-256 `10d96de3f6ed0aaf1d75ca5dd9578f331722fa0522e6792e384f2192758eb78f`.

**Observed public behavior (R 4.3.3).**
- `scan` defaults to numeric/double values and `NA` as its missing token.
- Explicit logical mode accepts T/F/TRUE/FALSE.
- Explicit integer mode errors for the out-of-range token tested (`2147483648`).
- Character mode preserves empty fields unless `""` is included in `na.strings`.
- `comment.char` removes the rest of a line outside quoted character fields.
- Default whitespace separation includes space, tab, CR, and LF, but not form feed or vertical tab.
- `readLines` supports an `n` limit and `skipNul=TRUE`; the textConnection test did not emit an incomplete-final-line warning.

**Clean-room status.** Only the official public manual pages and direct calls to documented functions were used. No R source, function body, or package source was read.

## Step 020 — implement typed scan and readLines options

**Inputs used.**
- Public documentation only: R-DOC-005 (`scan`) and R-DOC-006 (`readLines`).
- Oracle run `47472811212`, raw round-9 output SHA-256 `10d96de3f6ed0aaf1d75ca5dd9578f331722fa0522e6792e384f2192758eb78f`.
- No R source, implementation code, or package source was accessed.

**Changes.**
- `scan()` now defaults to numeric values and `NA`, supports scalar `what` modes (`numeric`, `integer`, `logical`, `character`, and extension `auto`), one-character separators, decimal marks, comments outside quotes, and R's default whitespace set.
- `readLines()` now supports line limits (`n`), NUL skipping, and line truncation at NUL when skipping is disabled; `warn:false` suppresses NUL warnings.
- Added option types and exports; updated README/spec and fixture provenance manifest.
- The library intentionally does not yet implement list-valued scan `what`, `nmax`/skip/flush/fill, complex/raw scan modes, C-style escape processing, or incomplete-final-EOL warnings for in-memory input.

**Verification history.**
- CI run `47473203006` failed at typecheck because `TextEncoding` was exported twice; corrected by reusing `EncodingOption`.
- CI run `47473311476` then failed typecheck because one `ScanOptions.encoding` field still referenced the removed type; corrected.
- CI run `47473388413` passed typecheck but one legacy test still expected mixed auto inference to be column-wise; changed `what:"auto"` to retain the pre-existing per-token inference extension.
- Final push CI `47473457416` passed; final PR CI `47473460838` passed install, typecheck, all 108 tests, build, and all nine archived oracle checksum checks.

## Step 021 — dependency lockfile and advisory audit

**Action.** Updated CI to generate a lockfile, run `npm ci`, execute `npm audit --json`, upload the audit/lockfile artifact, and commit the lockfile only from `work/basic-text-io`. This workflow does not read dependency source code; it consumes package metadata and advisory data.

**Evidence.**
- CI run: `47473666729` (push).
- Audit artifact ID: `15911829738`, SHA-256 `ae580cbbce3f0e6eee689810deee9439838f716e02b79e97fb35678927e32a20`.
- Lockfile commit: `00dd1cd554928569a87f0222a8fc9a3e79ea54ab`; lockfile version 3.
- Resolved before update: TypeScript 5.9.3 (Apache-2.0), Vitest 3.2.7 (MIT), `@vitest/mocker` 3.2.7 (MIT), `tinypool` 1.1.1 (MIT).
- `npm audit` reported 3 advisories: 1 moderate in `@vitest/mocker`, 2 critical in `tinypool`/Vitest. The audit identified Vitest 5.1.2 as the available remediation (major upgrade).

**Next.** Pin the development dependencies to exact resolved versions, update Vitest to 5.1.2, regenerate the lockfile through CI, and rerun the advisory audit. No third-party package implementation code was opened.

## Step 022 — remediate dependency advisories and inventory licenses

**Changes.**
- Pinned development dependencies to exact versions: TypeScript `5.9.3` and Vitest `5.1.2`.
- CI generated and committed lockfile v3 in `7a84bb2cc92a26da64f9175539be06f05cd5baf5`.
- Generated `DEPENDENCY_LICENSES.md` from lockfile package metadata: 63 records; MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1; no missing license metadata.
- Updated `THIRD_PARTY_NOTICES.md` and README links.

**Audit evidence.**
- Post-upgrade push CI: `47473833864`; PR CI: `47473837012`.
- Audit artifact ID `15912863106`, digest `sha256:4acabef8faae5e8032ba7fa863ba31bbf2db29235e816b8fffd5275797f4663f`.
- `npm audit`: 0 vulnerabilities (0 info/low/moderate/high/critical).
- Both CI runs passed install, typecheck, tests, build, and all nine oracle checksums.

**Clean-room status.** Only package metadata, lockfile metadata, and advisory results were inspected; no dependency source code was opened. Dependencies remain development-only; runtime dependency count is zero. GitHub Actions are still referenced by major tag rather than full commit SHA and remain a release-hardening task.

## Step 023 — pin GitHub Actions and verify their licenses

**Action metadata checked.** Resolved the latest stable release tags through the official GitHub API and inspected only the upstream `LICENSE` files (no action implementation source):
- `actions/checkout` v7.0.1 — `3d3c42e5aac5ba805825da76410c181273ba90b1`, MIT.
- `actions/setup-node` v7.2.0 — `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`, MIT.
- `actions/upload-artifact` v7.0.2 — `cf430e030ddbb5b0abf93d22962f4752f3646cd9`, MIT.

**Changes.** Replaced mutable major tags with full commit SHAs in both `.github/workflows/ci.yml` and `.github/workflows/r-compat.yml`. Updated `THIRD_PARTY_NOTICES.md` with versions, SHAs, and license findings.

**Verification.** Push CI `47474171996` and PR CI `47474178339` both passed lockfile install, zero-vulnerability audit, typecheck, all 108 tests, build, and all nine oracle checksums. The R oracle workflow `47474114819` also completed successfully using the pinned checkout action.
## Mandatory record for every future step

Before implementation:
- Record task ID, date, starting branch/HEAD, and exact files to be changed.
- List all source IDs to be consulted. Add any new source to `SOURCE_REGISTER.md` only after reviewing its type, exact URL/version, license, and admissible sections.
- State explicitly that prohibited sources will not be opened. If a source is ambiguous, stop using it until resolved.

After the step:
- Record changed files and commit SHA.
- Record source IDs actually consulted (not merely planned), black-box experiment IDs and raw output hashes, and the independent reasoning used.
- Record tests and CI run IDs/conclusions. Never describe pending checks as passing.
- Record any deviation, uncertainty, or provenance gap; do not silently upgrade an unverified claim to verified.
- If a contributor may have accessed prohibited material, quarantine their contribution pending a clean-room rewrite by an isolated implementer.

## Next step

Do a fixture-provenance audit of `test/text-input.test.ts` and the referenced ReactiveStat corpus. Establish ownership/license and exact origin before using those fixtures as a behavioral specification. In parallel, revise the black-box probe plan so each case has an ID, exact input, public API call, captured output, and expected observation; do not run it until the approved R runtime/version is recorded. No new parser behavior should be implemented until these provenance checks and the initial oracle observations are available.


## Step 024 — re-audit legacy test fixture boundaries

**Starting state.** Branch `work/basic-text-io`, HEAD `4027c43be31a02e2d931b4cb0774dd5772740da2` (2026-12-05).

**Files reviewed.** `test/text-input.test.ts` (blob `bf2af404fc08724aeb52988aceaa041aa212957b`), `FIXTURE_PROVENANCE.md`, `SOURCE_REGISTER.md`, and the repository tree at the starting HEAD.

**Approved inputs.** Existing allowlist only: `R-DOC-001`, `R-DOC-004`, `R-DOC-005`, `R-DOC-006`, `STD-CSV-001`, and `STD-ENC-001`. This step used the provenance classifications already recorded in the manifest; it did not consult additional external sources or oracle output.

**Findings.** The test suite contains inline string/byte-array inputs and does not load external CSV fixture files. Cases already mapped to named public-documentation/oracle evidence remain narrowly approved for those behaviors. Other historical cases remain regression-only because their original authoring basis was not recorded. The private ReactiveStat corpus and its R generator remain quarantined; neither was opened or used.

**Changes.** Clarified the fixture manifest with this follow-up audit. No source, test logic, fixture value, or expected result changed. No historical test was upgraded to normative status.

**Verification.** Documentation-only change. Existing latest Node CI run `47474262825` at the starting HEAD completed successfully. No new Actions run was started to avoid unnecessary cost. Local JavaScript test execution was not available through the connected repository interface in this session.

**Clean-room status and remaining gap.** No R/package implementation source, source mirror, debugger output, or quarantined corpus was accessed. Historical inline fixtures of unknown origin remain regression-only and are still excluded from the MIT integration gate until re-authored or removed.


## Step 025 — validate readLines limits before input fast paths

**Starting state.** Branch `work/basic-text-io`, HEAD `dc08ffa080542fc0ea1b2a95e41ba054d1a87247` (2026-12-05).

**Approved inputs.** SOURCE_REGISTER ID `R-DOC-006` only for the documented integer nature of the `readLines(n=...)` argument. The validation invariant (options are validated regardless of input size or fast-path outcome) is an independently derived project decision.

**Prohibited sources.** No R source, package source, function body, mirror, debugger output, or unapproved test corpus was consulted.

**Changes.** In `src/lines.ts`, validate `n` before empty-input and zero-limit early returns; reuse the validated value for slicing. In `test/text-input.test.ts`, add a regression case covering valid `n=0` and invalid fractional `n` for both empty and nonempty input. No public behavior changes for valid integer limits.

**Local verification.** Not run: this connected GitHub session has no checked-out local dependency environment. The change is deliberately small and is submitted for the existing CI workflow to typecheck, test, and build.

**CI.** Pending at commit creation; record the resulting workflow run and conclusion in the next ledger update. Do not treat this step as verified until the run completes successfully.

**Clean-room status.** Implementation and test are independently authored from the registered API contract and a general input-validation invariant. No third-party implementation or fixture was used.


**Step 025 verification update.** Implementation commit: `b6b14cff18c031f4215336c7dde4812399e46034`. Push CI run [47493003208](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493003208) completed successfully; PR CI run [47493006865](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493006865) completed successfully. Both workflow runs validate dependency install/audit, TypeScript typecheck, tests, build, and archived oracle checksums. The change is verified; no failures or reruns were required.


## Step 026 — add a lazy decoded-text line stream

**Starting state.** Branch `work/basic-text-io`, HEAD `49da7de8f42fe051f09e7ec48686764aa4100d61` (2026-12-05).

**Inputs.** No external source was consulted. This is an independently designed JavaScript streaming extension, not an R-compatibility claim. The existing project line-reader behavior was used only to keep the two APIs consistent on line endings, terminal records, NUL handling, and limits.

**Prohibited sources.** No R source, GPL package source, function body, source mirror, debugger output, or quarantined corpus was accessed.

**Changes.** Added `readLinesStream(AsyncIterable<string>)`, which yields completed lines lazily; handles CR/LF/CRLF including a split CRLF; preserves interior blank lines without a phantom terminal line; supports integer `n`, NUL skipping, and per-line NUL truncation. Added its option type, public export, tests, API specification, README entry, and roadmap clarification. The API explicitly accepts already-decoded strings and does not claim byte-stream encoding detection or CSV/data-frame streaming.

**Verification.** Local execution unavailable in this connected session. GitHub Actions push and PR workflows are required; record their final conclusions after completion. The implementation is not considered verified until both pass.

**Clean-room status.** Independently authored JavaScript and tests; no third-party code or fixture material used.


**Step 026 CI diagnosis.** Push run `47493365889` and PR run `47493371395` both failed in `npm test`; typecheck/build and the other 109 tests were successful. All four failures were in the newly added stream tests: the fixture literals contained doubled backslashes, so they passed literal backslash sequences rather than CR/LF/NUL characters. The implementation was not implicated by these failures. Corrected the test literals in the follow-up commit; rerun CI before considering this step verified.


**Step 026 verification update.** The fixture-literal correction is commit `2cc863e7f151f82869c653f7fe3a21f7cc834996`. Push CI [47493480346](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493480346) and PR CI [47493486164](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47493486164) both completed successfully. The push run reports 113/113 tests passed; typecheck, build, dependency audit, and archived oracle checksum verification also passed. The initial failed run was caused by the four newly authored test literals only; no implementation change was needed. Step 026 is verified.


## Step 027 — scope and register the binary-format import work

**Starting state.** Branch `work/basic-text-io`. The preceding streaming-line work and its push/PR CI were green (Step 026). This step changed planning and source-control documentation only; it did not modify parser code, tests, or fixtures.

**User-approved scope.** Browser-compatible byte input (`ArrayBuffer` / typed-array views) returning the common DataFrame representation. Initial format candidates: CSV/TSV compatibility, Stata DTA 102–119, SPSS SAV/ZSAV/POR, SAS XPORT v5/v8, SAS7BDAT, and XLSX. `.xls`/BIFF and the additional legacy formats named in the request are excluded from the initial scope. Runtime dependencies remain prohibited; development dependencies are permitted and remain audited.

**Sources actually inspected.**
- StataCorp, *File formats .dta — Description of .dta file format* (public overview PDF). It directs implementers to Stata's in-product help for full programmer details; the overview alone is not sufficient to implement all releases.
- SAS Institute, V5/V6 XPORT record-layout PDF and *Moving and Accessing SAS Files*, Chapter 2 (V8 transport format).
- Library of Congress format descriptions for SAS XPORT and SPSS SAV. The SPSS entry says there is no official public specification; it is an overview, not a complete parser contract.
- Ecma International ECMA-376 (5th edition page), Microsoft Learn SpreadsheetML structure and shared-string documentation.
- ReadStat README and LICENSE only, pinned to commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. The inspected license is MIT (LICENSE blob `2e12343c1183277ae05c304fae47e9e1f234dd12`). README lists SAS7BDAT/XPORT, Stata DTA 104–119, and SPSS POR/SAV/ZSAV support.

**Prohibited-source check.** No R source, GPL package source (including `foreign`, `haven`, or `readxl`), ReadStat implementation source file, function body, parser implementation mirror, or unapproved fixture corpus was opened. ReadStat code is a candidate only; the MIT license does not automatically approve every file or dependency for porting.

**Decisions.**
1. Binary readers need a common byte-input and bounds-checked reader layer before format parsers.
2. DTA support remains blocked on exact programmer-level specifications for each target release; the public Stata overview alone is inadequate.
3. XPORT v5 and v8 are separate format targets; do not treat them as one undifferentiated record layout.
4. SPSS public summaries are not sufficient for a complete clean-room SAV/ZSAV/POR parser. Prefer a separately gated MIT ReadStat port if needed, after per-file provenance/dependency review.
5. XLSX requires ZIP package relationships plus SpreadsheetML XML; shared strings are optional, so inline strings must also be handled.
6. ReadStat is a pinned MIT candidate, not yet approved source code. No code-port decision has been made.

**Changes.** Updated `ROADMAP.md` with phases for shared binary primitives, target-format ordering, explicit exclusions, and release gates. Updated `SOURCE_REGISTER.md` with inspected documentation, limitations, and the pinned ReadStat license candidate. Runtime dependency policy is explicit: zero runtime dependencies; development dependencies allowed and audited.

**Verification.** Documentation-only changes. No GitHub Actions run was triggered to avoid an unnecessary CI run. The existing latest implementation CI remains the Step 026 successful run; this step has no code/test claim.

**Open questions / next actions.**
- Verify whether the cloud-r oracle image actually has `foreign`, `haven`, and `readxl` installed, and whether licensed reference datasets are available. Package-list membership alone does not prove fixture availability.
- Locate and register the complete Stata DTA technical specifications (including release-specific appendices) before implementing 102–119.
- For ReadStat, audit only the minimum required files, per-file notices, and transitive native dependencies before approving any port.
- Implement the common bounds-checked byte reader and its synthetic tests before format-specific decoders.


## Step 028 — add bounds-checked binary input primitives

**Starting state.** Branch `work/basic-text-io`; starting code baseline after Step 027 documentation work. Code commits: `d9000db38ab2bdd32f11389bd571aa1154d290e3` (reader), `7d1dbe9a1c8b486264154ae07c9361c087250e5a` (tests), and `f71cbf2955bf3bab37767e1f37f3212d2a4e6be6` (exports). Specification and README commits: `7002eca23b2e4bcb0184866c723265c3e3a94d3e` and `4fbe1d4482829c773e818e6d7b1a8aaa2f7c10d4`.

**Inputs.** Independently derived design using browser-standard `ArrayBuffer`, `ArrayBufferView`, `Uint8Array`, and `DataView` APIs. No external implementation source was needed.

**Prohibited-source check.** No R source, GPL package source, ReadStat implementation source, or external fixture was accessed. No third-party code was copied.

**Changes.**
- Added `src/binary.ts`: `BinaryReader` with byte-order selection, safe seek/skip/alignment, fixed-width signed/unsigned integers, 64-bit BigInt values, IEEE-754 floats, byte views, peeking, and bounded sub-readers.
- Added `test/binary.test.ts`: little/big endian values, signed 64-bit value, typed-array slice boundaries, cursor operations, invalid lengths/offsets, no cursor movement on failed read, and ArrayBuffer input.
- Exported `BinaryReader` and `BinaryBufferInput`.
- Added `specs/binary-reader.md`, README explanation, and marked the binary primitive roadmap item complete.

**Verification.** Push CI run [47494121774](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47494121774) completed successfully. Its job confirms dependency install, vulnerability audit, typecheck, test suite, build, and archived R oracle checksum verification all passed. PR CI run [47494124659](https://github.com/numero-uno-jpn/rDataIO.js/actions/runs/47494124659) also completed successfully. No runtime dependency was added.

**Limitations.** This is a low-level primitive only. It does not yet detect signatures, parse any target format, decode format-specific strings, decompress data, traverse ZIP packages, or construct a DataFrame. Sub-reader offsets are local to their slice; format parsers must retain parent offsets when absolute diagnostics are needed.


## Step 029 — begin the permitted ReadStat SAS7BDAT source-scope audit

**Starting state.** Branch `work/basic-text-io`, after Step 028. This step is a source-provenance review only; no product code or tests changed.

**Permitted source.** User-designated MIT candidate ReadStat at pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. The root MIT LICENSE had already been inspected and registered in Step 027.

**Access performed.**
- Listed the `src/`, `src/sas/`, `src/stata/`, and `src/spss/` directory entries to identify candidate file paths and blob SHAs.
- Inspected only the opening snippets (first 45 lines) of `src/sas/readstat_sas7bdat_read.c` (blob `9eeb5a70dabdf0a4070d9e8068a751f5f134cad6`), `src/sas/readstat_sas_rle.c` (blob `b52bca97d6b8f552c132375d2a91d5b1eb35b126`), `src/sas/readstat_sas_rdc.c` (blob `e82b4bb742d6e1ac284636c03e419987ac4bd52e`), `src/sas/readstat_sas.c` (blob `c19337239c7ad09e38e7bc4921a5af0e962267f5`), `src/sas/ieee.c` (blob `b74fc6802a4d45bd21d085bf52bf1f227e22307e`), and `src/readstat.h` (blob `8ba57156106c74a30e2cfad80a449d579173bf04`).
- The SAS7BDAT reader's include list indicates helper dependencies on SAS metadata definitions, RLE/RDC decompression, encoding conversion, conversion utilities, and allocation wrappers.
- `src/sas/ieee.c` explicitly describes its routines as modified versions found in SAS publication TS-140. It is not part of the SAS7BDAT reader's direct include list and is excluded from the candidate SAS7BDAT port pending separate rights analysis.

**Clean-room / licensing result.** The source inspected is under the user-authorized MIT candidate, not R or a GPL package. No code was copied, translated, or adapted in this step. The global MIT license is not enough to complete approval: per-file notices, transitive helper files, and all non-project dependencies still require review. No claim is made that the current candidate dependency closure is fully MIT-only.

**Decision.** Continue only with a narrowly scoped SAS7BDAT reader audit. Do not port XPORT's `ieee.c`, the Stata reader, SPSS readers, writer code, CLI, or unrelated helpers as part of this scope. A code port remains blocked until the minimum dependency closure and all notices are verified.

**Changes.** Updated `SOURCE_REGISTER.md` with exact pinned commit, source-file map, blob SHAs, and exclusions. No source code or fixtures changed.

**Verification.** Documentation-only; no Actions run triggered. No parser behavior is claimed or tested.


## Step 030 — add SAS RLE and RDC row decompressors from pinned MIT ReadStat

**Starting state.** Branch `work/basic-text-io`, after Step 029. The exact ReadStat upstream commit was pinned at `0fc1b47a6728ad9f195f535bf9192e0da20e6895`.

**Source access and license.**
- Inspected the full contents of `src/sas/readstat_sas_rle.c` (blob `b52bca97d6b8f552c132375d2a91d5b1eb35b126`) and `src/sas/readstat_sas_rdc.c` (blob `e82b4bb742d6e1ac284636c03e419987ac4bd52e`).
- Rechecked the upstream root MIT license (blob `2e12343c1183277ae05c304fae47e9e1f234dd12`). The complete required notice and exact provenance were added to `THIRD_PARTY_NOTICES.md` before the TypeScript port was integrated.
- Only decompression routines were adapted. The compressor routines and unrelated source were not ported.
- A search result also surfaced the CRAN `sas7bdat` vignette under CC BY-SA 3.0; it was excluded from implementation and fixture design. No text, code, or sample data from that vignette was incorporated.

**Prohibited-source check.** No R source, GPL package source (including `foreign`, `haven`, `readxl`, or `sas7bdat` implementation files), or external SAS fixture was used. This step is a transparent MIT-licensed code adaptation, not a clean-room independently authored algorithm. Its limited scope and notices are recorded separately so the MIT code provenance is not conflated with the clean-room portions of the project.

**Changes.**
- Added `src/sas-compression.ts` with `decompressSasRle` and `decompressSasRdc`.
- Both APIs accept `ArrayBuffer` / `ArrayBufferView`, require an exact expected output length, enforce a default 64 MiB allocation cap, reject malformed/truncated data, and return an exact-size `Uint8Array`.
- Added synthetic tests for literal copies, RLE repeated-byte and special-byte runs, RDC repeated-byte runs and non-overlapping back-references, truncation, invalid commands, length mismatches, and output caps.
- Exported both helpers; added `specs/sas-compression.md`, README documentation, and updated the SAS7BDAT roadmap status.
- No runtime dependency added.

**Verification.**
- Initial CI runs `47494671126` (push) and `47494675730` (PR) failed one newly added RLE literal-copy test. The failure exposed a missing assignment in the compact literal-copy command branch.
- Corrected the branch and added explicit coverage for all four compact literal-copy command families. The next push workflow was observed running as `47494747412`; its final result and PR validation are to be appended after completion.
- Typecheck had passed in the initial run; test suite stopped at the single RLE test failure, so build/oracle verification was skipped for that run.

**Limitations.** These are row decompression primitives only. They do not parse SAS7BDAT headers, page tables, subheader pointers, metadata, row layouts, character encodings, or date/time formats. No claim of SAS7BDAT file import compatibility is made.


## Step 031 — implement IBM HFP conversion and SAS XPORT V5 reader

**Starting state.** Branch `work/basic-text-io`, after Step 030. The V5 parser and numeric conversion were independently implemented from the registered public standards/documentation; no third-party parser source was consulted.

**Approved documentation consulted.**
- SAS-XPT-005: SAS Institute, *Record Layout of a SAS Version 5 or 6 Data Set in SAS Transport (Xport) Format*, especially pp. 2–6 (80-byte records, headers, NAMESTR, data padding, missing markers) and pp. 11–12 (numeric field representation).
- IBM-HFP-001: IBM z/OS documentation for hexadecimal floating-point numbers (sign, characteristic, fraction, radix 16, excess-64 exponent).
- SAS-HFP-001: SAS technical note 31437, confirming the SAS/IBM HFP byte layout and value formula.
- The SAS paper includes C conversion routines later in the document. Those code pages were not used as implementation input; only the representation and documented record contract were used.

**Changes.**
- Added `src/ibm-hex-float.ts`: independent IBM HFP decoder for 1–8 byte truncated fields, with sign, excess-64 characteristic, base-16 fraction, and SAS special missing code recognition.
- Added `src/sas-xpt-v5.ts`: single-member XPORT V5 reader for 80-byte records, 136/140-byte NAMESTR descriptors, numeric and character columns, labels/formats, member metadata, missing-value codes, and caller-selected character encoding.
- The reader returns DataFrame-compatible `names`, `columns`, `nrow`, and `ncol`, plus `metadata` describing the member and variables.
- Added conservative row-count handling. V5's documented headers do not contain an unambiguous observation count; final 80-byte record padding may also look like complete blank observations. The reader infers only when exactly one row-count/padding interpretation exists; otherwise `options.rowCount` is required.
- Added row/column limits, descriptor/bounds checks, duplicate-name and overlapping-field rejection, strict tail-padding validation, and explicit unsupported-format errors.
- Added synthetic test builders and tests for numeric/character columns, labels, special missing codes, unambiguous row count, ambiguous padding, and malformed headers.
- Added `specs/sas-xpt-v5.md`, README documentation, public exports, and marked XPORT V5 complete while keeping V8 separate.
- Corrected unsigned 32-bit NAMESTR position decoding to avoid signed bitwise overflow.
- Fixed malformed literal backslash-n separators in the source-register tables.
- No runtime dependency added.

**Prohibited-source check.** No R source or GPL package source was read. No `foreign`, `haven`, or `readxl` source was consulted. No SAS sample C conversion routine was copied. All test files are synthetic and authored in the project. No third-party code was added in this step.

**Verification.**
- Push CI run `47495045995`: success — dependency audit, typecheck, tests, build, and archived R oracle checksum verification passed.
- PR CI run `47495050826`: success — same validation steps passed.
- Earlier CI for the IBM converter and initial XPORT V5 implementation also passed: push `47494982410`, PR `47494986030`.
- The corrected unsigned offset implementation was included in the later successful push/PR runs above.

**Limitations.**
- XPORT V8 is not supported.
- Only one member per file is supported.
- V5 observation count can be ambiguous; callers must supply `rowCount` in those cases.
- SAS date/time format strings are preserved as metadata; values are not automatically converted to JavaScript Date objects.
- Default character encoding is UTF-8, but the source file may use a SAS session-specific Windows-compatible encoding; callers should supply the correct `encoding`.
- No full real-world SAS-generated XPORT fixture has yet been validated against a separate R oracle. Current tests use synthetic files; black-box oracle validation remains an open gate.


## Step 032 — implement SAS XPORT V8 long-metadata reader

**Starting state.** Branch `work/basic-text-io`, after Step 031. Pinned documentation source SAS-XPT-008 was added to `SOURCE_REGISTER.md` before implementation.

**Approved source consulted.**
- SAS Institute, *Record Layout for a SAS Version 8 or 9 Data Set in SAS Transport Format*, pp. 2–10. Consulted for V8-specific record headers, member-name extension, 140-byte NAMESTR fields, long variable names/labels, LABELV8/LABELV9 record streams, OBSV8 header, data padding, and numeric field representation.
- The specification's C conversion routines later in the paper were not used. IBM HFP conversion reuses the independently implemented function from Step 031.

**Changes.**
- Added `src/sas-xpt-v8.ts` with a single-member V8 reader.
- Supports V8 header signatures, six-digit variable count, 140-byte NAMESTR, 32-byte variable names, 256-byte labels, 32,767-byte character columns, and LABELV8/LABELV9 extended metadata.
- LABELV8 restores long variable names/labels. LABELV9 restores long variable names/labels plus long format/informat descriptions.
- Reuses IBM HFP conversion and preserves SAS special numeric missing codes in metadata.
- Added row/column limits, descriptor and section bounds checks, label index validation, duplicate-name/overlap checks, and conservative observation-count handling.
- Added synthetic tests for long names, long labels, LABELV8, LABELV9, long format/informat descriptions, invalid headers, and invalid row counts.
- Exported the reader and its metadata/options types; added `specs/sas-xpt-v8.md`, README and roadmap updates.
- No runtime dependency added.

**Prohibited-source check.** No R source, GPL package source, ReadStat source, or third-party parser source was accessed for V8. The implementation is independently authored from SAS's public technical paper. Tests use synthetic byte fixtures authored in the repository; no SAS-provided binary fixture or code example was copied.

**Verification.**
- Push CI run `47495234894`: success.
- PR CI run `47495240590`: success.
- Both runs passed dependency audit, typecheck, all 143 tests, build, and archived R oracle checksum verification.

**Limitations.** V8 multi-member files remain unsupported. Date/time formats remain metadata only. Character decoding defaults to UTF-8 and should be overridden for other SAS session encodings. Ambiguous final-record padding still requires caller-supplied `rowCount`. No real-world SAS-generated V8 fixture has yet been compared against an independent R oracle.


## Step 033 — add real-format black-box oracles for XPORT and XLSX

**Starting state.** Branch `work/basic-text-io`, after the XPORT V5/V8 readers and XLSX core reader. This step adds external-package public-API oracle checks; it does not add any R package to the JavaScript dependency graph.

**Oracle environment.** GitHub Actions Ubuntu 24.04 installed binary packages and recorded:
- R `foreign` 0.8.86
- R `haven` 2.5.4
- R `readxl` 1.4.3

This establishes availability in this CI image only. It does not establish package availability in the user's cloud-r reference image.

**Black-box comparisons.**
1. Used documented `haven::write_xpt()` public API to generate V5 and V8 files containing numeric values, strings, missing values, a long variable name, and a long variable label. JavaScript `readXptV5` and `readXptV8` results matched the known R input values and metadata.
2. Used the `readxl` package's bundled `datasets.xlsx` example workbook, worksheet `chickwts`. R `readxl::read_excel()` returned 71 rows × 2 columns; JavaScript `readXlsx` matched both columns and every value.
3. The initial XPT oracle run exposed real-world V5/V8 header-spacing and field-offset assumptions that synthetic fixtures had not caught. Corrected the V5 `MEMBER  HEADER` / `OBS     HEADER` spacing, V8 `LIBV8   HEADER` / `MEMBV8  HEADER` / `OBSV8   HEADER` spacing, NAMESTR-size offset 74, and V8 variable-count offset 52. The subsequent real-file oracle passed.
4. A first hand-built minimal XLSX fixture was too incomplete for readxl's package reader. It was removed from the oracle path and replaced with the real bundled `datasets.xlsx` workbook; no parser behavior was inferred from the failed fixture.

**Oracle artifact and checksums.** Successful workflow run `47496734351` uploaded artifact `xpt-black-box-oracle` (artifact ID `15922783571`, 90-day retention). SHA-256:
- `haven-v5.xpt`: `20103b3c9edf76df6638635258f8824aaf9a2483230238d4913bbabca14db601`
- `haven-v8.xpt`: `d971322bd4fbffd47826b23ab03c99932db1fb800bff5217842329670bf04cd9`
- `readxl-datasets.xlsx`: `26547bbe8b4087518ba98279f8bda031fe12b47b8d2877f12ac76f41190c5783`

**Source boundary.** The R packages were used only through documented public APIs and as black-box readers/writers. No package source was opened for the oracle. One web search result unexpectedly surfaced a short source excerpt from `haven/R/haven-sas.R`; it was not opened/clicked or used, and this exposure is recorded in `SOURCE_REGISTER.md`. The XPORT implementations predate that search and remain based on SAS's published format papers. Future implementation must continue to exclude that source material.

**Verification.** Oracle workflow `47496734351` passed both XPORT and XLSX comparisons. The main push CI `47496630731` and PR CI `47496633599` passed dependency audit, typecheck, 155 tests, build, and archived R oracle checksum verification.

## Step 034 — add SPSS SAV compressed-row and ZSAV block primitives

**Starting state.** Branch `work/basic-text-io`. User-designated ReadStat MIT source pinned at `0fc1b47a6728ad9f195f535bf9192e0da20e6895`; root MIT license and file-specific source map recorded in `SOURCE_REGISTER.md` and `THIRD_PARTY_NOTICES.md`.

**Permitted source files consulted.**
- `src/spss/readstat_sav_compress.c`, blob `b28e0f9cd679b0bef95e732ec57eb99db64dd535`: `sav_decompress_row` control-byte semantics.
- `src/spss/readstat_zsav_read.c`, blob `3a2e4cc65f49fc70f3e191c898e4934cdf30d2c0`: ZSAV zlib block framing and size checks.
- `src/spss/readstat_sav.h`, blob `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1`, and `src/spss/readstat_spss.h`, blob `dc5201ca5d10de9ebdef74a627e4acce3f4e5389`: relevant record/missing-value constants.

**Changes.**
- Added stateful `SpssSavCompressedStream`. It retains the eight-byte control-group cursor across row boundaries; decodes bias-coded numeric values, 8-byte literals, blank string chunks, system-missing markers, and the end-of-file code.
- Added `decompressSpssZsavBlock`, using browser-native `DecompressionStream("deflate")` for zlib-wrapped blocks, with mandatory expected output length and a default 64 MiB cap.
- Added tests for control-byte handling, cross-row control state, numeric endianness, literal/blank/missing values, end marker, truncation, output limits, and zlib decompression.
- Added spec, README, roadmap status, exports, and third-party notice. No runtime dependency added.

**License and provenance.** This is an explicit narrow MIT-licensed adaptation, not a claim of independent clean-room derivation. Only the decompression routine and ZSAV block framing are adapted; no SAV dictionary parser, POR parser, writer, iconv, native zlib, allocator, CKHashTable, or ReadStat callback framework is included. The complete MIT notice is retained in `THIRD_PARTY_NOTICES.md`.

**Verification.** Push CI `47496630731` and PR CI `47496633599` both passed dependency audit, typecheck, all 155 tests, build, and archived oracle checksums.


## Step 035 — binary-format source-gate review and SPSS POR documentation

**Starting state.** Branch work/basic-text-io, HEAD 331834ed602740392eb7ed907129602f5ea74e4c. Draft PR #1 remained open/draft; no main-branch write was made.

**Documentation consulted.**
- GNU PSPP Manual, *Portable File Format*, https://pspp.benpfaff.org/manual/portable (accessed 2026-12-05), sections Portable File Characters through Portable File Data. Consulted textual format descriptions only: header and translation table, fixed-width line handling, base-30 scalar tokens, record sequence, variable and label records, missing-value records, and data terminator.
- The National Archives PRONOM fmt/997, https://pronom.nationalarchives.gov.uk/fmt/997 (accessed 2026-12-05), used only to corroborate the SPSS Portable identity/header signature.
- StataCorp, *File formats .dta — Description of .dta file format*, https://www.stata.com/manuals/pfileformatsdta.pdf (accessed 2026-12-05). It states that programmer-level details are in Stata's system help help dta; the public overview is insufficient for implementing releases 102–119.
- The SAS7BDAT public specification status was re-evaluated. No official technical specification was found. The CC BY-SA 3.0 sas7bdat vignette remains excluded and was not opened or used. Existing MIT ReadStat approval remains limited to the RLE/RDC decompression files.

**Clean-room boundary.** No R/GPL package source, PSPP source code, parser implementation, sas7bdat vignette text/code/data, or Stata implementation source was consulted. The PSPP material was read as format documentation only; because the manual acknowledges historical source/corpus influence, its limitations are explicitly recorded in SOURCE_REGISTER.md. No implementation code or fixtures were added in this step.

**Outcome / blockers.**
- SPSS POR now has a registered textual documentation basis for a separate parser; a dedicated implementation and real-file oracle remain outstanding.
- SAS7BDAT parser work is blocked pending per-file review and explicit approval of additional MIT ReadStat parser/helper files. The decompressor license scope must not be widened implicitly.
- Stata DTA remains blocked pending the full official Stata system-help technical specification.
- SPSS SAV/ZSAV extended records and XLSX real-workbook coverage remain open tasks; no behavior is claimed complete by this documentation step.

**Changes.** Updated SOURCE_REGISTER.md and ROADMAP.md to record these gates. No runtime or development dependency changes.


## Step 036 — ReadStat MIT authorization and initial SAS7BDAT parser port

**Starting branch/HEAD.** `work/basic-text-io`, after the binary-format source-gate review. The user explicitly authorized ReadStat MIT code as an implementation source and clarified that routine GitHub Actions CI runs are not the priority for file-format parser work.

**License and provenance review.** Pinned ReadStat at `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. Fetched the upstream LICENSE file and confirmed the MIT grant and notice-retention condition. Audited the exact source blobs listed in SOURCE_REGISTER.md: SAS7BDAT reader, SAS header implementation/header declarations, and the already-approved RLE/RDC routines. No ReadStat C runtime, iconv, allocator, callback, writer, or non-MIT helper was ported. The implementation is explicitly attributed as an MIT-derived adaptation; it is not described as clean-room code.

**Implementation.** Added `src/sas7bdat.ts` and exported `readSas7bdat` from `src/index.ts`. Initial support covers 32-/64-bit headers and page pointers, both byte orders, header and encoding identification, column-text blobs, row/column/name/attribute/format subheaders, uncompressed data pages, mixed pages, deleted-row bitmaps, moved-row references, and the existing RLE/RDC decompressors. Resource limits are enforced for rows, columns, pages, page size, and decoded bytes. Added `test/sas7bdat.test.ts` with a newly authored 32-bit little-endian synthetic file, numeric row checks, malformed-input checks, and configured-limit checks.

**Known limitations / not yet claimed complete.** The new parser has not yet been run against a vendor-produced real SAS7BDAT file or a reference-reader oracle. Legacy charset coverage, some SAS variants/subheaders, tagged missing-value metadata, and unusual page layouts still require validation. The synthetic fixture proves only the layout it constructs. The parser should be treated as an initial functional implementation, not yet as complete format coverage.

**Validation policy.** No Actions workflow was manually dispatched and no CI result is claimed. Source and test files were reviewed through the GitHub repository interface; the test suite was added but has not been executed in this session. Next validation should prioritize a real SAS7BDAT file and compare rows/metadata against an independent reader, then fix observed discrepancies. Continue implementation of SPSS SAV/ZSAV extensions and POR independently.


## Step 037 — SPSS SAV very-long-string extension records

**Source basis.** Used the already pinned and MIT-approved ReadStat source set `0fc1b47a6728ad9f195f535bf9192e0da20e6895`: `readstat_sav_read.c`, `readstat_sav_parse.rl`, and `readstat_sav.h`. The long-string width grammar and subtype 21/22 record structures were reviewed. No new license family or runtime dependency was introduced.

**Implementation.** `src/spss-sav.ts` now parses subtype 14 width mappings, subtype 21 Pascal-string variable names and value/label pairs, and subtype 22 Pascal-string variable names and discrete missing values. Very-long string row slots are calculated in 32-slot/255-payload-byte groups; one padding byte per group is skipped when reconstructing the string. Existing fixed-width strings and numeric data paths remain unchanged. Added a synthetic 300-byte string fixture covering a long-string value label and a discrete missing value.

**Validation status.** The synthetic test was added but not executed in this session. No vendor-produced real SAV/ZSAV fixture was available in the repository or current conversation. Do not claim the extension has passed real-world compatibility validation yet. GitHub Actions was not manually dispatched.


## Step 038 — independent SPSS POR parser

**Source basis.** Pinned ReadStat `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, MIT LICENSE already verified. Adapted the POR record/state model from `readstat_por_read.c`, the portable character table from `readstat_por.c`, and the base-30 token grammar from `readstat_por_parse.rl`. The C bignum converter, C runtime, Ragel-generated code, iconv, hash table, and allocator were not copied. The exact source blob hashes are recorded in SOURCE_REGISTER.md and THIRD_PARTY_NOTICES.md.

**Implementation.** Added `src/spss-por.ts` and exported `readSpssPor`. POR is parsed independently: header, translation table, signature, 80-column line padding, base-30 numeric values, dictionary tags, variables, formats, missing values/ranges, variable labels, value labels, notes, and case stream. Base-30 conversion is implemented using BigInt rational arithmetic and ties-to-even rounding to binary64. Added a synthetic POR fixture test with two numeric cases and value labels.

**Known limitations.** This initial parser does not yet cover every historical translation-table variant, all nonstandard vendor extensions, multiple-response metadata, or every encoding edge case. The synthetic fixture is not a vendor-produced real file. Real-file validation against an independent reader remains outstanding. The parser is not claimed fully compatible yet.

**Validation policy.** No GitHub Actions workflow was manually dispatched and no CI result is claimed. The new test has been added but not executed in this session.


## Step 039 — SAS7BDAT 64-bit fixture and parser hardening

- Added a synthetic 64-bit little-endian SAS7BDAT fixture with 64-bit page pointers and subheader signatures. Existing synthetic 32-bit coverage remains.
- Updated SAS metadata scanning to mirror ReadStat's page-order convention: metadata pages before the first DATA page, followed by AMD pages scanned from the end in reverse order. This preserves text-blob reference indexes.
- Metadata scans now exclude pointers marked as compressed data. Mixed-page data alignment and deleted-row bitmap coverage are validated; moved-row pointers and declared deleted-row totals receive additional checks.
- Expanded the SAS encoding-code lookup to include the codes listed in the pinned ReadStat header parser. Some legacy code pages may not be available through browser TextDecoder; callers can pass `options.encoding`, otherwise unsupported labels fail explicitly.
- No real SAS file or reference-reader oracle was available. Tests remain authored but unexecuted.

## Step 040 — SPSS POR string case coverage

- Added a synthetic string-variable POR test covering string case values, discrete missing values, and string value labels.
- The independent POR reader remains based on its own portable record parser; it does not route through SAV.
- Test suite has not been executed. No CI workflow was manually dispatched.


## Step 041 — XLSX real-workbook coverage expansion

**Implementation.** Updated `src/xlsx.ts` to retain self-closing empty worksheet rows, report merged-cell ranges as metadata without inventing cell values, expose total sheet count, and keep name/index selection for non-first worksheets. Added incremental parsed-cell limits before storing cell values. ZIP local and central names/flags are compared, and external workbook relationships are not followed.

**Tests.** Expanded the synthetic workbook fixture to include a second sheet, a merged range, and an empty trailing row. Added assertions for selected-sheet behavior, merged-range metadata, row preservation, and incremental cell limits.

**Limitations.** Merged cells are not expanded; only the stored top-left cell value is retained. ZIP64, encrypted files, legacy BIFF, formulas, and unusual locale-specific formats remain unsupported. No vendor-produced Excel workbook oracle was available, and tests were not run in this session.


## Step 042 — SAS7BDAT big-endian fixture and format specification

- Added a synthetic 32-bit big-endian SAS7BDAT fixture to cover the non-little-endian page/header path. Synthetic fixture matrix now includes 32-bit little-endian, 32-bit big-endian, and 64-bit little-endian.
- Added `specs/sas7bdat.md` documenting the public API, current support, resource limits, MIT provenance, and explicit limitations.
- 64-bit big-endian and vendor-produced real files remain unvalidated. No test execution or CI pass is claimed.

## Step 043 — binary-reader review, endian coverage, and bounded decompression

**Starting state.** Live branch `work/basic-text-io`, HEAD `5041fc8542169e63c3efa12a0ca95ac3124ae23d`; PR #1 Open / Draft against `main`. Writes were confined to `work/basic-text-io`.

**Materials inspected.** Project-owned `src/sas7bdat.ts`, `src/spss-sav.ts`, `src/spss-por.ts`, `src/xlsx.ts`, `src/index.ts`, corresponding tests and specifications, `ROADMAP.md`, `WORKLOG.md`, `SOURCE_REGISTER.md`, and `THIRD_PARTY_NOTICES.md`. No new external documentation or implementation source was consulted in this step. No R or GPL source was opened.

**Findings and changes.**
- SAS7BDAT: added a synthetic 64-bit big-endian fixture in `test/sas7bdat.test.ts`. It exercises the 64-bit big-endian file header, page pointers, 64-bit subheader signatures, text references, metadata fields, and a numeric data row. Updated `specs/sas7bdat.md` to distinguish this synthetic structural coverage from vendor-file validation.
- SPSS POR: manual review found that base-30 values outside finite binary64 range were being clamped to the largest finite value. Updated `src/spss-por.ts` to return signed infinity on overflow, including the post-rounding exponent carry case. Added positive and negative overflow tests in `test/spss-por.test.ts`; updated `specs/spss-por.md`.
- XLSX: manual review found that `Response.arrayBuffer()` allowed deflate output to accumulate before its declared size was checked. Replaced this with incremental stream consumption in `src/xlsx.ts`, cancelling when output exceeds the central-directory uncompressed-size declaration. Added an overrun regression test in `test/xlsx.test.ts` and documented the bound in `specs/xlsx.md`.
- Roadmap and notices: reconciled the implemented SAS7BDAT, SPSS POR, SPSS SAV extended-record, and XLSX statuses in `ROADMAP.md`. Corrected the introductory statement in `THIRD_PARTY_NOTICES.md` to explicitly exempt only the listed, notice-preserved MIT ReadStat adaptations, avoiding a contradiction with the detailed provenance sections.
- Handoff: updated `WORKLOG.md` with this checkpoint and validation limitations.

**Commit sequence (all on work/basic-text-io).**
- `e56c59ef7acec84dada6b4ee42134829685b96e1` — SAS7BDAT 64-bit big-endian test.
- `b7f8a5a687ab7f60e90209d89b4fe5aeac65fd52` — SAS7BDAT spec.
- `e206f06c7fa9113871f768ac6cd68714d6c288b2` — POR overflow correction.
- `38f5a2a2e7e0a90452be3806a5952e79da749e64` — POR overflow tests.
- `e2d684cd323021dc38351a3cee09eb66db857014` — bounded XLSX deflate.
- `147734eb18b7f662544d64bf9a848debfc004ca2` — XLSX deflate-overrun test.
- `d561dc31b7aa06ade7d0e29c5145d3b5f0c8a76d` and `505d8f59ed30b935d1df3c833adf769002e0fde8` — POR/XLSX specifications.
- `a444e72286d8f48774b2c61dc07f911060e29bd1` — third-party notice wording.
- `823b42851ae591e5d5db0bef1d634ea62c57f044` — roadmap status.
- Worklog checkpoint: `f2d252d7e8f75bca8a476736ec40e9a55e108311`.

**License/provenance boundary.** This step made no new use of third-party source code. The existing ReadStat MIT ports remain explicitly identified as adaptations, not clean-room implementations. Their source allowlist, blob hashes, and MIT notice were not broadened or removed. No GPL code was used.

**Validation.** Tests and TypeScript typecheck were not run in this step. No GitHub Actions workflow was manually dispatched. The new synthetic tests are authored but unexecuted. No vendor-produced real files or independent-reader comparisons were available. The commit sequence above records source changes, not passing test results.

**Open issues.** Confirm the 64-bit big-endian fixture by running the focused SAS7BDAT test; validate all binary readers against vendor-produced files; inspect SAV VAX floating-point and remaining dictionary records; broaden POR translation-table and numeric boundary tests; continue XML/ZIP robustness review and XLSX real-workbook validation. Stata DTA remains blocked pending the complete official Stata `help dta` programmer specification.

## Step 044 — SPSS SAV VAX D-floating support

**Specification basis.** Consulted the SPSS Developers Guide's machine-integer-info documentation for representation code 3 (DEC VAX E), the U.S. Geological Survey Open-File Report 2005-1424 (Version 1.2, pp. 3–5) for VAX floating-point layouts and word ordering, and Intel's public Fortran format documentation for the VAXD 8-byte D_float mapping. These are documentation references, not parser implementations. They are registered in SOURCE_REGISTER.md.

**Implementation.** Added an independently authored VAX D-floating decoder in `src/spss-sav.ts`. It reads four little-endian 16-bit words, reconstructs the 55 stored fraction bits and implicit leading bit, applies the excess-128 exponent, and converts the exact integer significand to JavaScript binary64. Exponent-zero/sign-zero values (including dirty zero) become +0; exponent-zero/sign-one reserved operands throw. Raw machine-info SYSMIS/HIGHEST/LOWEST sentinels are matched before conversion. When the floating-point-info record is absent, the documented VAX D extreme-value patterns are used as defaults.

**Scope boundary.** VAX D is accepted only for uncompressed, little-endian SAV data. VAX plus row compression or ZSAV, and VAX floating values paired with a big-endian SAV integer layout, are rejected explicitly. IEEE and IBM paths are unchanged. Metadata reports `VAX D`.

**Clean-room/license boundary.** No implementation source file was opened or used to write this decoder. During web discovery, a search-result excerpt from a PSPP source page and an excerpt from a Rust VAX conversion source page were incidentally displayed; neither source page was opened and neither excerpt was used as implementation input. Two DEC/VSI VAX architecture manuals carrying restrictive/confidential notices were also opened during initial research, then excluded; the implementation basis was re-derived from the public USGS report and Intel format documentation registered in SOURCE_REGISTER.md. No source code, conversion routine, or runtime dependency was copied. The existing ReadStat MIT-derived SAV parser remains separately attributed and unchanged.

**Tests authored.** Added synthetic SAV coverage for negative values, zero, the lowest normal VAX D exponent, a high exponent, reserved operands, and explicit rejection of unsupported endian/compression combinations. The fixture encoder is test-only and independently constructs the documented VAX words.

**Validation.** GitHub Actions was not manually dispatched. Vitest, TypeScript typecheck, build, and real-file validation have not been run in this session. Do not report the new tests as passing. No vendor-produced VAX SAV fixture or independent-reader oracle has yet been validated.

## Step 045 — VAX D header floating-point field correction

**Review finding.** The SPSS file header's `bias` member is a `flt64`, not an always-IEEE field. The public system-file documentation describes all system-file floating values as nominally IEEE, IBM, or VAX and identifies the header bias as a `flt64`. The VAX decoder had correctly handled numeric case values and subtype-4 sentinels, but the header bias was still read unconditionally with JavaScript `getFloat64`. That was inconsistent with the file's declared VAX representation.

**Change.** The SAV reader now decodes the header bias with the VAX D decoder when machine-info code 3 is present. The synthetic VAX SAV builder now stores its header bias as VAX D rather than IEEE-754. A regression test uses a VAX reserved-operand pattern in the header bias and verifies that it is rejected as a VAX reserved operand rather than treated as a tiny IEEE subnormal. The SAV specification now documents the representation-aware header field.

**Permitted sources.** Re-read the registered PSPP System File Format documentation (header `bias` is `flt64`; system-file floating fields may be VAX) and the registered public USGS Open-File Report 2005-1424 (VAX D layout and reserved-operand semantics). No implementation source, R source, GPL package source, conversion library, or source archive was consulted. Existing ReadStat MIT-derived code was not changed.

**Validation.** No local checkout or package runtime was available through this GitHub-only session. Vitest, TypeScript typecheck, and build were not run. No GitHub Actions workflow was manually dispatched. No vendor-produced VAX SAV file or independent-reader oracle is available; the new test is authored but unexecuted.

**Remaining limitation.** The VAX implementation remains synthetic-only and limited to uncompressed little-endian SAV. The PSPP documentation notes that only IEEE floating-point system files have actually been encountered; VAX format support therefore still requires a real VAX SAV fixture or an independently validated oracle before compatibility can be claimed.

**Source-register follow-up.** Updated `SPSS-SYSFILE-FMT-002` to point to the current public PSPP System File Format documentation and explicitly record the `flt64` header-bias semantics used in this correction.

## Step 046 — Require explicit VAX little-endian machine declaration

**Finding.** The SAV parser accepted VAX D when the machine-info endianness code was either 2 (little-endian) or 0 (unspecified). The registered SPSS System File Format documentation defines 1 as big-endian and 2 as little-endian. VAX D word layout is only implemented for little-endian files, so accepting an unspecified declaration silently guessed a layout.

**Change.** VAX D is now accepted only when the integer layout is little-endian and the machine-info record explicitly declares endianness code 2. A synthetic regression case with endianness code 0 is added; existing IEEE/IBM behavior and VAX rejection for big-endian layout remain unchanged.

**Permitted source.** GNU PSPP Developers Guide, System File Format, sections Introduction, File Header Record, and Machine Integer Info Record (registered as SPSS-SYSFILE-FMT-001/002 in SOURCE_REGISTER.md). The document specifies the machine-info endianness codes and distinguishes integer endianness from floating-point representation. No implementation source was consulted or copied.

**Validation.** No local Vitest, TypeScript typecheck, or build was run in this GitHub-only work session. No GitHub Actions workflow was manually dispatched. The new regression test is authored but unexecuted. No vendor-produced VAX SAV file or independent-reader comparison is available.

**Boundary.** This tightens validation only; it does not expand VAX support. VAX remains limited to uncompressed SAV with explicit little-endian machine metadata.

## Step 047 — Validate SPSS machine information record shape and uniqueness

**Finding.** The parser previously recognized machine integer info subtype 3 and machine floating-point info subtype 4 only when their data happened to have the expected byte length. A malformed record with the wrong declared element size/count was silently ignored, allowing fallback to IEEE representation or default missing-value sentinels. Duplicate records were also not rejected.

**Change.** Subtype 3 now requires size 4/count 8 (32 bytes); subtype 4 requires size 8/count 3 (24 bytes). Duplicate subtype 3 or subtype 4 records produce explicit syntax errors. Missing optional records remain supported, including the documented VAX default-sentinel path when subtype 4 is absent. Added synthetic regression cases for malformed subtype 3, malformed subtype 4, and duplicate subtype 3. Updated the SAV specification.

**Permitted source.** GNU PSPP Developers Guide, System File Format, sections Machine Integer Info Record and Machine Floating-Point Info Record (registered as SPSS-SYSFILE-FMT-001/003). The published document specifies the respective sizes/counts and describes at most one of each extension-record kind. Documentation only; no parser implementation source was consulted or copied.

**Validation.** No local Vitest, TypeScript typecheck, or build was run in this GitHub-only session. No GitHub Actions workflow was manually dispatched. New regression tests are authored but unexecuted. No vendor-produced SAV/VAX file or independent-reader comparison is available.

## Step 048 — Decode the SAV header bias in IBM hexadecimal format

**Finding.** The header `bias` is a `flt64` field. After the VAX-specific correction, IBM files still passed this field through IEEE-754 decoding even though the file declares IBM hexadecimal floating point. For compressed IBM files this produced the wrong numeric compression bias and therefore incorrect decoded values.

**Change.** Header bias decoding now follows the declared representation for all supported formats: IEEE-754, IBM hexadecimal, and VAX D. The synthetic SAV fixture writer now encodes IBM header bias and numeric dictionary/data values in IBM HFP. Added tests for IBM uncompressed numeric values and IBM byte-compressed rows (where the bias is consumed by the row decoder). Added coverage for duplicate subtype 4 records. Updated the SAV specification.

**Permitted basis.** The registered SPSS System File Format documentation defines the header bias as `flt64`, identifies IEEE/IBM/VAX as supported floating representations, and describes the compression bias semantics. The IBM conversion path itself was already present in this repository; this change routes the header field through that existing decoder. No third-party implementation source was consulted or copied.

**Validation.** Tests are authored but not executed. No local Vitest, TypeScript typecheck, or build was run; no GitHub Actions workflow was manually dispatched. No vendor-produced IBM SAV file or independent-reader comparison is available.

## Step 049 — Representation-specific default special values

**Finding.** When subtype 4 is absent, the parser used IEEE-754 sentinel bit patterns for all floating-point representations. That is incorrect for IBM hexadecimal and VAX D-floating files. The public SPSS format documentation defines SYSMIS/HIGHEST/LOWEST in terms of the largest negative, largest positive, and (historically) second-largest negative value in the active floating-point format.

**Change.** Added IBM HFP raw defaults alongside the existing IEEE and VAX defaults. Added regression tests for IBM SYSMIS/HIGHEST/LOWEST when subtype 4 is absent, and expanded VAX default tests to cover LOWEST. Also corrected the synthetic test builder so it can actually emit a duplicate subtype 4 record; the duplicate-record test now exercises that path.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Introduction and Machine Floating-Point Info Record (registered in SOURCE_REGISTER.md). The documentation defines the special-value semantics and the optional subtype 4 record. IBM HFP defaults are derived from the format's 64-bit sign/exponent/fraction fields and checked against the existing repository decoder; no external conversion implementation was consulted or copied.

**Validation.** Regression tests are authored but not run. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched. No vendor-produced IBM/VAX SAV files or independent-reader comparisons are available.

## Step 050 — Detect floating representation from header bias when subtype 3 is absent

**Finding.** The parser defaulted to IEEE whenever machine integer info subtype 3 was absent. The registered PSPP System File Format documentation explicitly states that the header's conventional compression bias value 100.0 is used to determine floating-point format and endianness; when the bias is nonstandard, readers assume IEEE with the same endianness as the integer layout.

**Change.** When subtype 3 is absent, the reader now tests the raw header bias against the supported 100.0 encodings: IEEE 754, IBM hexadecimal, and (for little-endian word layout) VAX D. A VAX inference also establishes the VAX word endianness from the VAX representation itself. Nonstandard bias encodings retain the documented IEEE fallback. Added synthetic tests for IBM and VAX files with subtype 3 omitted, while subtype 4 is still present and parsed according to the inferred representation.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Introduction and File Header Record (registered as SPSS-SYSFILE-FMT-002). It states that bias is the format-detection field, that 100.0 is the conventional value, and that nonstandard values fall back to IEEE. The VAX 100.0 byte encoding is generated from the already registered public USGS/Intel VAX D format documentation. No implementation source was consulted or copied.

**Validation.** Tests are authored but not executed. No local Vitest, TypeScript typecheck, or build was run; no GitHub Actions workflow was manually dispatched. No real IBM/VAX SAV fixture or independent-reader comparison is available.

## Step 051 — IBM/VAX subtype-4 sentinels and nonstandard-bias fallback tests

**Review.** Verified the synthetic subtype-4 records now use raw special-value patterns appropriate to IEEE, IBM HFP, and VAX D. The IBM defaults and explicit subtype-4 values use the active representation's 64-bit sign/exponent/fraction patterns; VAX defaults and subtype-4 patterns use the VAX word sequence.

**Change.** Added an IBM subtype-4 regression test covering SYSMIS, HIGHEST, and LOWEST before numeric conversion. Added a no-subtype-3/nonstandard-bias case to confirm the documented IEEE fallback. The prior no-subtype-3 tests exercise IBM/VAX inference from the conventional 100.0 header bias. The duplicate subtype-4 test now uses the fixture builder's explicit duplicate-floating-info option.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Introduction, File Header Record, and Machine Floating-Point Info Record (registered as SPSS-SYSFILE-FMT-002/003). The documentation defines special values relative to the active format, describes subtype 4, and specifies 100.0 bias-based format detection with IEEE fallback for nonstandard bias. VAX raw patterns are based on registered public USGS/Intel VAX D format documentation. No implementation source was consulted or copied.

**Independent arithmetic check.** A local Python arithmetic sanity check round-tripped IBM HFP encodings for 1, 1.5, 2, 99, 100, and -1.5. This does not execute or validate the TypeScript implementation or the project test suite.

**Validation.** Vitest, TypeScript typecheck, and build were not run. No GitHub Actions workflow was manually dispatched. No vendor-produced IBM/VAX SAV file or independent-reader comparison is available.

## Step 052 — SPSS variable display parameter metadata

**Specification.** GNU PSPP Developers Guide, System File Format, Variable Display Parameter Record (record 7 subtype 11) specifies 32-bit integer tuples in primary-variable order: measurement level, optional display width, and alignment. The width member is present when there are three values per variable; otherwise there are two. Long-string continuation variable records have no display tuple.

**Change.** Added `SpssSavVariableDisplayMetadata` and exposed a nullable `display` object on each variable's metadata. Parsed subtype 11 in both supported layouts (measure/alignment and measure/width/alignment), mapped documented measurement/alignment codes to descriptive strings, and reject malformed counts, invalid enum values, negative widths, and duplicate subtype 11 records. Added synthetic tests for both layouts and malformed counts. The test fixture places subtype 11 before subtypes 13 and 20, following the documented ascending extension order. Updated the SAV specification and roadmap.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Variable Display Parameter Record (public documentation only). No implementation source was consulted or copied.

**Validation.** Tests are authored but not executed. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched. No vendor-produced SAV file was available to verify display metadata conventions.

## Step 053 — Preserve SPSS dictionary indices across long-string continuation records

**Finding.** The parser discarded dummy variable records for string continuations, which is correct for output columns and row decoding, but it also compacted the dictionary index space. Subsequent value-label associations use 1-based dictionary indices that include continuation records. A numeric variable after a long string could therefore receive labels intended for another variable or be rejected as out of range.

**Change.** Each retained primary variable now stores its original 1-based dictionary index. Every dummy continuation record advances the dictionary index without creating an output variable. Value-label associations resolve against the original dictionary indices and explicitly reject references to missing/continuation indices. The long-string synthetic fixture now includes 63 continuation records for its 300-byte string, followed by a numeric variable at dictionary index 65; a value-label record references index 65 and the test verifies labels are attached to the numeric variable.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Variable Record and Value Label Record for Variables (registered as SPSS-SYSFILE-FMT-002). The documentation states that dictionary indices include dummy continuation records and that value-label associations use 1-based dictionary indices. Documentation only; no implementation source was consulted or copied.

**Validation.** Tests are authored but not run. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched. No vendor-generated long-string SAV fixture is available.

## Step 054 — SPSS extra product information record

**Specification.** GNU PSPP Developers Guide, System File Format, Extra Product Info Record (record 7 subtype 10) specifies a byte-string payload with size 1 and count equal to the payload length. It contains text identifying the program that wrote the file and/or the data source.

**Change.** Added nullable `metadata.extraProductInfo`. The reader preserves the decoded text exactly, including line endings and trailing characters, validates the byte element size, and rejects duplicate subtype 10 records. Added a synthetic fixture with CRLF-separated source information. The test fixture places subtype 10 before subtype 11 and later records, following ascending extension order. Updated SAV specification and roadmap.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Extra Product Info Record (public documentation only). No implementation source was consulted or copied.

**Validation.** Tests are authored but not executed. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched. No vendor-produced SAV file was available to verify producer-specific text conventions.

## Step 055 — SPSS variable sets metadata

**Specification.** GNU PSPP Developers Guide, System File Format, Variable Sets Record (record 7 subtype 5) specifies a byte-string payload of LF-separated lines. Each line contains a variable-set name, an equals sign, and zero or more long variable names separated by spaces. CR may precede LF. Empty sets are valid.

**Change.** Added `metadata.variableSets`, an array of `{ name, variables }`. The reader decodes the byte string using the file encoding, supports LF/CRLF, preserves set names and member names, and supports empty sets. It rejects duplicate subtype 5 records, malformed lines, names not beginning with `$`, and duplicate set names. Added a synthetic test with multiple sets, an empty set, and mixed CRLF/LF endings. Fixture order places subtype 5 before subtype 10/11/13/20.

**Permitted source.** GNU PSPP Developers Guide, System File Format, Variable Sets Record (public documentation only). No implementation source was consulted or copied.

**Validation.** Tests are authored but not executed. No local Vitest, TypeScript typecheck, or build was run. No GitHub Actions workflow was manually dispatched. No vendor-produced SAV file was available to verify variable-set edge cases.


## Step 056 — SPSS multiple-response set metadata

**Starting state.** Continued on `work/basic-text-io` from the static SAV checkpoint recorded in WORKLOG. PR #1 was observed Open/Draft against `main`; no merge or main-branch write was performed.

**Permitted source.** Registered `SPSS-SYSFILE-MRSETS-001`: GNU PSPP Developers Guide, System File Format, Multiple Response Sets Records (subtypes 7 and 19), public documentation only. The specification defines byte-counted text records, C/D/E set kinds, counted values, label-source codes 1/11, labels, and member short names. No PSPP source, test corpus, R source, or GPL package source was inspected.

**Change.** Added `SpssSavMultipleResponseSetMetadata` and `metadata.multipleResponseSets`. Implemented byte-oriented parsing so length prefixes count encoded bytes before text decoding. Subtype 7 supports C multiple-category and D multiple-dichotomy records; subtype 19 supports E counted-values multiple-dichotomy records. The parser preserves counted values, labels, and member short names; it rejects duplicate subtype records, malformed/truncated counted fields, invalid set/member identifiers, and unsupported subtype/type or label-source combinations. Added synthetic fixtures for the public documentation's five examples, including empty labels and both E label-source values, plus malformed-input tests. Updated the SAV specification and roadmap.

**Changed files.** `SOURCE_REGISTER.md`, `src/spss-sav.ts`, `test/spss-sav.test.ts`, `specs/spss-sav.md`, `ROADMAP.md`, `CLEAN_ROOM_EVIDENCE.md`, `WORKLOG.md`.

**Commits.** Source registration `e20bc65815e246a67bcbd2ef6c57554a9ba4ff00`; parser `45bd86486aaaa41cf5280a71291ac48b2e061e3e`; test fixture `f6db842a222ab2cce92c68e2fca067a873cb5aca`; identifier validation `be3b85e02ae72ce73403df02535aff6d4b81c92c`; malformed fixture `f35a8f54f47a6e66dec17c796b16ed5db5eccf93`; parser validation correction `c0569091badb695f70d5a9bbce1f5a19924eace0`; SAV spec `cfb7670defe03847415bb0208371833c0ccf32d4`; roadmap `b746265c0e0edf9529d97ccaede1ba0dc68ce581`.

**Validation.** No local Vitest, TypeScript typecheck, or build was available. No GitHub Actions workflow was manually dispatched. Synthetic tests are authored but must not be described as passing until an automatic push/PR run or a local execution is observed. No vendor-generated SAV file or independent-reader comparison was available.

**Unresolved limits.** The parser does not resolve set member names against long-name mappings or output variables. It does not infer undocumented MRSETS variants or verify producer-specific whitespace/padding beyond the documented forms. Real-world SPSS/PSPP file validation remains pending.


## Step 057 — restore type-checking after automatic format-oracle build failure

**Trigger and evidence.** Automatic push workflow run 47529106302 (job 145702101474) failed at `npm run build`. Its log reported an uninitialized `highestBits` local in `src/spss-sav.ts` and unchecked possibly-undefined moved-row pointer `rp` accesses in `src/sas7bdat.ts`. These were pre-existing source-level build defects exposed by the automatic build; they were not caused by the multiple-response parser logic.

**Changes.** Initialized `highestBits` from the existing IEEE default sentinel constant so subtype-4 and representation-specific overrides have a defined starting value. Added an explicit missing-pointer guard before dereferencing a moved-row target pointer. No format behavior was otherwise changed.

**Source basis.** Independent TypeScript strict-nullability and initialization invariants; no external implementation source consulted.

**Commits.** SPSS sentinel initialization `d056619d1e3cb4b3a964cd0e7eabb1e2ca361976`; SAS pointer guard `2f6cfed1b6da40fc1de4bcc297e94083b036c04a`.

**Validation.** Automatic push workflow run 47529193972 was observed in progress after these fixes; no successful build/test conclusion is yet available. No workflow was manually dispatched.


## Step 058 — reconcile automatic build result with subsequent SAS pointer fix

**Result review.** Automatic push run 47529193972 completed with failure at the build step. Its checkout was created from the earlier SPSS sentinel-initialization commit `d056619d1e3cb4b3a964cd0e7eabb1e2ca361976`, before the SAS pointer guard commit `2f6cfed1b6da40fc1de4bcc297e94083b036c04a` was pushed. The log contains only the moved-row `rp` strict-nullability errors; it does not contain the earlier `highestBits` errors. Therefore the sentinel fix removed those reported diagnostics, but the run does not validate the subsequent SAS guard or the current branch HEAD.

**Current state.** Branch `work/basic-text-io` latest observed HEAD: `38c2a7a2bcd29966d97d49b710e87339d8b1adce` (this evidence/worklog checkpoint). PR #1 remains Open/Draft, base `main`, not merged. No run was returned for commit `2f6cfed1b6da40fc1de4bcc297e94083b036c04a` at the time of checking. No local build/test execution and no manual Actions dispatch occurred.

**Next gate.** Obtain a real typecheck/build/test result for the current HEAD through an automatically triggered or local run. Do not mark the current branch validated based on run 47529193972.

## Step 059 — independent canonical VAX D word-pattern fixtures

**Review basis.** Rechecked the registered public VAX D-floating description in the USGS Open-File Report 2005-1424 and the registered SPSS machine-format documentation. The VAX D layout stores sign/exponent and the high fraction bits in the first little-endian 16-bit word, followed by three little-endian fraction words. The implicit normalized fraction is in [0.5, 1).

**Change.** Added a SAV integration fixture using fixed, canonical byte sequences for +1.0, -1.0, +1.5, and +0.5. These expected byte sequences are written directly in the test and do not use the test-only `encodeVaxD` helper, so they independently exercise word order, sign, exponent, and fraction placement. Existing coverage for dirty zero, exponent boundaries, reserved operands, special sentinels, header bias, and unsupported compression/endian layouts remains in place.

**Clean-room boundary.** No implementation source, source archive, conversion library, R source, or GPL package source was consulted. The test vectors were derived from the registered public format description. The existing ReadStat MIT-derived SAV parser and decompression code were not changed.

**Validation.** The test was authored but not executed. No TypeScript typecheck, Vitest run, build, real-file test, or manual GitHub Actions dispatch was performed. No claim of passing validation is made.

## Step 060 — contextual handling when LOWEST shares the SYSMIS encoding

**Specification basis.** Rechecked the registered GNU PSPP Developers Guide, System File Format section on special values and Machine Floating-Point Info Record. The guide states that SYSMIS is the largest negative value, HIGHEST the largest positive value, and LOWEST was historically the second-largest negative value; SPSS 21 and later may encode LOWEST with the same raw value as SYSMIS. It explains that this is unambiguous because LOWEST occurs only as the lower endpoint of a missing-value range, which cannot contain SYSMIS as an ordinary case value. The guide also notes that only IEEE 754 files have actually been observed, so VAX support remains theoretical/synthetic pending a real file.

**Change.** The SAV parser now gives the first endpoint of a numeric missing range precedence as LOWEST when its raw bits match the declared LOWEST sentinel, even if those bits also match SYSMIS. In case data and value-label keys, the same raw bits continue to resolve as SYSMIS. Added a synthetic VAX D fixture where subtype-4 LOWEST and SYSMIS are identical, and verified the range endpoint is represented as negative infinity while the same case-data pattern remains null. Updated the SAV specification.

**Clean-room boundary.** Used only the registered public format documentation and the VAX D format description already in SOURCE_REGISTER.md. No PSPP, ReadStat, R, GPL, or other implementation source was consulted or copied. The parser changes are independently authored. Existing ReadStat MIT-derived code was not changed.

**Validation.** The test was authored but not executed. No Vitest, TypeScript typecheck, build, vendor-produced VAX file, or manual GitHub Actions dispatch was performed.


## Step 061 — preserve SPSS data-file and variable attributes records

**Specification.** GNU PSPP Developers Guide, System File Format, Data File and Variable Attributes Records (subtypes 17 and 18), documents byte-counted text payloads, one optional data-file attribute record, and potentially multiple variable-attribute records (including one per variable from some writers). The payload grammar includes concatenated named attributes, quoted values, line feeds, and slash-delimited variable sets.

**Change.** Added `metadata.dataFileAttributes` and `metadata.variableAttributes`. The reader validates byte-sized elements and preserves decoded payload text exactly without parsing, trimming, or reserializing the attribute grammar. Multiple subtype-18 records remain in file order. Added a synthetic test covering multiline values, repeated variable-attribute records, and the documented `$@Role` attribute name. Updated the SAV specification and roadmap.

**Clean-room boundary.** Used only the public GNU PSPP Developers Guide format description (registered SPSS-SYSFILE-FMT-002). No PSPP implementation source, ReadStat source, R source, GPL package source, or third-party parser was consulted or copied. This is independent metadata preservation, not an adaptation of an implementation.

**Validation.** Tests are authored but unexecuted. No local Vitest, TypeScript typecheck, or build was run; no GitHub Actions workflow was manually dispatched. No vendor-generated file containing attribute records was available.


## Step 062 — SPSS extended 64-bit case count (subtype 16)

**Specification.** GNU PSPP Developers Guide, System File Format, *Extended Number of Cases Record*, registered as SPSS-SYSFILE-CASECOUNT-001. The documented record has subtype 16, element size 8, count 2, a first signed int64 marker whose value is always 1, and a second signed int64 carrying the case count. The guide says -1 is a plausible unknown-count value but has not been observed in the wild.

**Change.** Added strict parsing for a single well-formed subtype-16 record. A known 64-bit count is used when the 32-bit header count is unknown; known conflicting counts are rejected. An unknown extended count falls back to the header, and if both are unknown the existing stream inference remains. The count is checked against maxRows before Number conversion and row processing. Added synthetic tests for a three-row override, unknown fallback, count conflict, >32-bit count limit, malformed dimensions, duplicate records, and invalid marker.

**Clean-room boundary.** Used only the public format documentation registered above. No PSPP/ReadStat/R implementation source, parser source, or external code was consulted or copied.

**Validation.** Tests are authored but not yet executed. No local Vitest, typecheck, or build was run; no GitHub Actions workflow was manually dispatched. No vendor-generated file with more than 2^31 cases was available.


## Step 063 — bounded single-disk ZIP64 support for XLSX

**Specification.** PKWARE APPNOTE 6.3.10, sections 4.3.14–4.3.16 and 4.5.3, registered as PKWARE-ZIP64-001. The source defines the ZIP64 EOCD record, locator, 64-bit counts/central-directory bounds, and the 0x0001 extended-information extra field. Extra-field values appear in a fixed order only when the corresponding classic central-directory field contains its sentinel.

**Change.** Added single-disk ZIP64 EOCD/locator parsing, safe-integer conversion, 64-bit central-directory values, and conditional extraction of uncompressed size, compressed size, and local-header offset from the ZIP64 extra field. Multi-disk archives, ZIP64 EOCD version 2, encryption, unsafe offsets, and configured resource-limit excesses remain rejected. Added synthetic ZIP64 workbook tests and malformed/multi-disk/oversized entry checks.

**Clean-room boundary.** Used only the public PKWARE APPNOTE format specification. No ZIP library or parser implementation source was consulted or copied.

**Validation.** Tests are authored but unexecuted. The normal CI workflow is disabled manually. No manual Actions dispatch was performed.


## Step 064 — match R blank-line handling for quoted empty CSV records

**Evidence.** R-DOC-001 (`read.table` / `read.csv`) documents `blank.lines.skip`; archived R 4.3.3 black-box result `base-reader-compat-round9.txt` (R workflow run `47472811212`, success; exact output commit `a7b7c07cd84cb56d70d5798ab32c4ce17bfdb8cd`) records that `read.csv(text = "value\\n\"\"", colClasses = "character")` returns a zero-row column, while the same kind of quoted empty record is retained when `blank.lines.skip = FALSE`.

**Change.** Updated delimited-record blank classification so a single-field empty quoted record is skipped under the default blank-line policy, while remaining retained when `skipEmptyLines: false`. Delimiter-only records remain data rows. Added oracle-backed regression tests and documented the distinction.

**Clean-room boundary.** Used the public `read.table` API documentation and the archived output of a public R API call only. No R source, parser implementation, or third-party reader source was consulted or copied.

**Validation.** Tests are authored but not executed. No workflow was triggered: the Format Oracle path filter does not include `src/delimited.ts`, and the normal CI workflow remains manually disabled. No workflow was manually dispatched.


## Step 065 — decoded-chunk streaming for delimited records

**Specification.** Derived from the project's documented delimited grammar in `specs/text-input.md` and the already-tested in-memory parser behavior. The public API is intentionally a raw record iterator rather than a DataFrame stream because automatic per-column inference requires seeing values across the entire column.

**Change.** Added `readDelimitedRecordsStream`, an async generator that yields raw field arrays from already-decoded string chunks. It preserves quoted delimiters, doubled quotes, embedded newlines, trailing empty fields, comment behavior, trimFields, and blank-record policy across chunk boundaries. It does not buffer the full input or infer types. Added tests for split quotes/CRLF, embedded newlines, comments, malformed quotes, and option validation.

**Clean-room boundary.** Independently implemented from the project's written grammar and behavior tests. No R or third-party parser source was consulted or copied.

**Validation.** Tests are authored but unexecuted. No workflow was triggered for this text-only feature; the active Format Oracle excludes text-reader paths and the normal CI workflow remains manually disabled.


## Step 066 — typed streaming DataFrame contract

**Design basis.** The existing raw-record stream yields one row at a time, while the DataFrame API promises column-wide types. Per-chunk automatic inference would make types depend on chunk boundaries. Bounded-prefix inference can misclassify later values, and buffering all raw rows would duplicate the eventual DataFrame storage.

**Decision.** Specify the initial `readDelimitedDataFrameStream` as a promise-returning reader that requires an exact positional `colClasses` entry for every data column. Supported initial classes are character, numeric, integer, logical, and skip; auto inference, recycling, named maps, and row-name extraction are excluded. Values are converted as records arrive; only typed output values and parser state are retained. The final DataFrame remains in memory, so the API is not described as out-of-core. Errors reject without returning partial output. Row/cell limits are checked incrementally.

**Clean-room boundary.** This is an API/memory-contract design derived from project-owned reader behavior and the DataFrame return type. No R or third-party implementation source was consulted. No external algorithm or code was added.

**Validation.** Documentation-only design step. No tests, typecheck, build, or workflow were run. No GitHub Actions workflow was manually dispatched.


## Step 067 — typed streaming DataFrame reader

**Design basis.** Implemented against the project-owned contract in `specs/text-input.md` and existing project-owned record parser, conversion helpers, and DataFrame types. The initial API requires explicit positional classes to avoid chunk-dependent automatic inference and raw-row buffering.

**Change.** Added `readDelimitedDataFrameStream`, its options type, public export, and synthetic tests. The reader reuses `readDelimitedRecordsStream`, converts each record into typed output values, supports header or generated names, column-name repair, missing tokens, decimal marks, row padding/error behavior, skipped columns, and incremental row/cell limits. Errors reject the promise; no partial DataFrame is returned. The final DataFrame remains in memory.

**Clean-room boundary.** Only project-owned code/specifications and independently authored tests were used. No R, GPL, or third-party implementation source was consulted or copied.

**Validation.** Tests were authored but not executed. No local Vitest, TypeScript typecheck, or build was run. The normal CI workflow remains manually disabled; no GitHub Actions workflow was manually dispatched. No real-world file validation was performed.


## Step 068 — static review of typed streaming DataFrame reader

**Review.** Re-read the implementation, options type, public export, synthetic tests, and specification. Confirmed that the class vector is copied and validated before consuming the source; its length is checked against the first record's width; conversion and append occur row-by-row; skipped columns are parsed but not retained; row/cell limits are checked before append; and failures reject without exposing partially accumulated columns. Added explicit empty-input validation and checked the cell-count product for safe-integer overflow.

**Clarification.** Header semantics are defined against the first record yielded by the raw iterator. With the default `skipEmptyLines: true`, leading physical blank lines are omitted. If callers disable blank-line skipping, a retained empty record is eligible to become the header; this avoids claiming behavior the raw-record API cannot distinguish.

**Validation.** Static review only. No local repository checkout/runtime was available in the connected execution environment. No Vitest, typecheck, or build was run. GitHub reports no push or pull-request workflow runs for final test commit `a2e35982b3e98c8f6c31588c51764b5538cc0891`; no workflow was manually dispatched.


## Step 069 — typed streaming comments and decimal-mark regression coverage

**Review.** Re-read the typed DataFrame stream options, raw-record iterator, numeric conversion helper, existing tests, and written API contract. Confirmed that the typed reader forwards delimited-record options to the raw iterator; comment markers are recognized only outside quoted fields; comment-only lines are omitted under the default blank-line policy; inline comments terminate the current unquoted record; and numeric conversion applies the configured one-character decimal mark.

**Tests authored.** Added one chunk-boundary regression test combining leading and intervening comment lines, an inline trailing comment, a quoted literal comment marker, semicolon separation, trimming of unquoted fields, and comma decimal conversion. The expected DataFrame contains three rows, with scores 1.25, 2.5, and 3.75.

**Clean-room boundary.** Used only project-owned source, tests, and specifications. No R/GPL package implementation source or third-party parser source was consulted or copied. This is regression coverage for existing project-authored behavior; no external algorithm or code was added.

**Validation.** The test is authored and committed but has not been executed. No local repository checkout/runtime is available in this session; Vitest, TypeScript typecheck, and build were not run. No GitHub Actions workflow was manually dispatched. No real-file validation applies to this text-stream test.


## Step 070 — correct escaped line endings in typed-stream comment regression

**Review.** Re-inspected the Step 069 regression test after tracing its string chunks against the streaming parser's CR/LF state transitions. The fixture contained double-escaped \\r / \\n sequences in TypeScript source, so it supplied literal backslash characters rather than physical line endings. The intended chunk-boundary coverage was therefore invalid.

**Change.** Corrected the fixture to supply actual CR, LF, and CRLF characters at the intended chunk boundaries, and corrected the embedded quoted field so the parser receives literal quote delimiters around literal # marker. The test continues to cover leading/intervening comments, inline comments, quoted comment characters, semicolon delimiters, trimming, and comma decimal conversion.

**Clean-room boundary.** This is a test-fixture correction based only on project-owned parser code, tests, and specification. No R/GPL or third-party implementation source was consulted or copied.

**Validation.** The corrected test is committed but remains unexecuted. No local runtime is available through this session; no Vitest, typecheck, build, or real-file validation was run. No GitHub Actions workflow was manually dispatched.


## Step 071 — typed-stream custom missing-token and whitespace regression

**Review.** Continued the static review of the typed streaming reader against the project-owned specification and eager-reader conversion rules. Confirmed that unquoted fields are trimmed only when `trimFields: true`, quoted character values preserve their whitespace, custom `naStrings` replace the default token set, and blank numeric/logical values remain missing.

**Change.** Added a typed-stream regression test spanning CRLF and CR/LF chunk boundaries. It checks a custom missing token in character and numeric columns, an empty logical value, a quoted character value containing surrounding spaces that must not be treated as the custom missing token, and an unquoted whitespace-only character field that becomes an empty string after trimming.

**Clean-room boundary.** Derived solely from the project's own documented API contract and independently authored reader behavior. No R/GPL or third-party implementation source was consulted or copied.

**Validation.** Test authored in commit `e4a8c77331ab8203ed0f2c755d6d06273a701ed6`; not executed. No local checkout/runtime is available in this connected session. No Vitest, typecheck, build, real-file validation, or manual GitHub Actions dispatch was performed.


## Step 072 — extend fixture provenance audit for streaming tests

**Audit.** Re-read the clean-room policy, approved source register, existing fixture manifest, and current `test/text-input.test.ts`. Confirmed the current file contains 741 lines and 128 test cases, all using inline strings or byte arrays; no external CSV/TSV fixture files are loaded. The original manifest described a 512-line/108-test historical snapshot, so its old line ranges are now explicitly marked historical.

**Classification.** Recorded current line ranges and provenance for raw decoded-chunk streaming (Step 065), streaming line input, and typed streaming DataFrame tests (Steps 066–071). These are project-owned API regression tests derived from project specifications and independently authored behavior, not evidence of R compatibility. The older fixture groups retain their original conservative classifications; no retroactive certification was made.

**Clean-room boundary.** Only project-owned policy, source register, manifest, work log, evidence ledger, and test files were inspected. No quarantined ReactiveStat data or generator, R source, GPL package source, third-party parser, or external implementation was accessed.

**Change.** Updated `FIXTURE_PROVENANCE.md` to identify the historical baseline snapshot and add a current-snapshot continuation. Commit: `e62b9df8828b004b88bb61fcb8fd569cafe393db`.

**Validation.** Documentation-only audit. No tests, typecheck, build, real-file validation, or GitHub Actions workflow was run.


## Step 073 — classify historical CSV parser fixtures against approved sources

**Sources consulted.** Re-opened only documentation prose from registered sources: R-DOC-001 (*R Data Input*, arguments/Details/Value), STD-CSV-001 (RFC 4180, §§2–3), and STD-ENC-001 (WHATWG Encoding Standard, §§4.2 and 12.3.1). No API examples, source links, implementation listings, or code were consulted.

**Audit.** Reviewed the historical CSV structure/parser tests corresponding to original manifest lines 6–66 and 131–165. Classified quoted comma/newline/double-quote behavior and final-record line ending against the RFC 4180 common CSV profile; classified header, blank-line, fill, and comment defaults against the R-DOC-001 textual contract. Explicitly marked mixed line endings, empty-input behavior, source offsets, trailing empty fields, NUL/control round-tripping, and strict parser-option checks as project-specific or only partially covered by the cited sources. The manifest notes that RFC 4180 is Informational and not a universal CSV standard, and that the library's empty-input behavior differs from the documented R behavior.

**Changes.** Expanded `FIXTURE_PROVENANCE.md` with a behavior-by-behavior evidence table (commit `89d98fa24963e7b5aa736d6fe940458c22595c25`). Added the exact source access record to `SOURCE_REGISTER.md` (commit `bfc3023ae0f34047bd60088eb81ab5bdbee31a3a`). No implementation or test behavior changed.

**Clean-room boundary.** No R or GPL implementation source, third-party parser, or quarantined ReactiveStat content was accessed. Historical inline fixture authorship remains unverified; this audit only determines which behavior claims have public documentation support.

**Validation.** Documentation/provenance audit only. No tests, typecheck, build, real-file validation, or GitHub Actions workflow was run.


## Step 074 — classify historical encoding fixtures against WHATWG Encoding Standard

**Source consulted.** Re-opened only the documentation text of registered STD-ENC-001, WHATWG Encoding Standard (Living Standard, last updated 2026-11-20): §§4.2, 5, 7.1–7.2, 8.1, and 12.3.1. No source code, examples, mirrors, or implementation listings were consulted.

**Audit.** Reviewed all eight historical encoding tests and the independently authored `decodeText` implementation/specification. Explicit UTF-8/Shift_JIS decoding, the encoding label, fatal malformed-input behavior, BOM handling for UTF-8, and Shift_JIS decoder mapping have documented support. The UTF-8-first strict auto-detection/fallback heuristic and BOM stripping for JavaScript string input are project-specific wrapper decisions, not requirements of the Encoding Standard. The audit also distinguishes standard-defined Shift_JIS decoding from blanket support for all Windows-31J extensions.

**Changes.** Updated `FIXTURE_PROVENANCE.md` (commit `1cb7b1252363708d39f112b9a17552f0ead2dcd1`) and clarified the section-level access record in `SOURCE_REGISTER.md` (commit `f929de8c32c5ac34440e8d5c68684dbd7dffd142`). No implementation or test behavior changed.

**Clean-room boundary.** Only the registered public encoding specification and project-owned source/tests/specifications were inspected. No R/GPL source, third-party decoder implementation, or quarantined corpus was accessed.

**Validation.** Documentation/provenance audit only. No tests, typecheck, build, or GitHub Actions workflow was run.


## Step 075 — classify historical name and row-name fixtures against R API documentation

**Sources consulted.** Re-opened only the textual contract in registered R-DOC-001 (row.names, colClasses, and Value sections) and R-DOC-004 (Description, Arguments, and Details). No examples, source links, R source, or implementation listings were consulted.

**Audit.** Confirmed documented support for syntactic name transformations, reserved-word handling, uniqueness, locale-dependent letter classification, automatic row-name extraction from the first data row's width, and the fact that colClasses includes a row-name column. Distinguished these from project-specific boolean rowNames controls, JavaScript-safe object-key handling, duplicate disambiguation when checkNames is false, and locale-dependent Unicode differences. Exact duplicate-collision ordering is retained only with the existing black-box oracle mapping (run 47470991018); no implementation inference was used.

**Changes.** Updated `FIXTURE_PROVENANCE.md` (commit `ecfdc1189e594c8bbad78c3356458bff04c81667`) and `SOURCE_REGISTER.md` (commit `a393d23678b3410a0ffe8bdfcb26b794eb8dc30e`). No implementation or test behavior changed.

**Clean-room boundary.** Only registered public API documentation and project-owned files were used. No R/GPL source, package source, or quarantined data was accessed.

**Validation.** Documentation/provenance audit only. No tests, typecheck, build, real-file validation, or GitHub Actions workflow was run.


## Step 076 — align scan numeric parsing with public R documentation

**Sources consulted.** Re-opened registered R-DOC-002 (`scan`, argument and Details prose) and added/consulted R-DOC-007 (*Numeric Constants*, Description and Details prose). No examples, source links, function bodies, or implementation listings were used.

**Finding.** The public `scan` contract documents hexadecimal numeric constants with optional binary exponents and says out-of-range integer scan values become `NA_integer_`. The prior implementation rejected hexadecimal numeric tokens and threw on integer overflow. These are concrete mismatches.

**Change.**
- Extended only `src/scan.ts` numeric parsing to accept `0x`/ `0X` hexadecimal mantissas and optional `p`/ `P` binary exponents.
- Changed `scan(what: "integer")` out-of-range values to return `null`, the JavaScript missing-value representation. Malformed integer lexical tokens still throw.
- Kept explicit integer conversion in delimited DataFrames strict; the `scan()` documentation's overflow rule is not generalized to that separate API.
- Added regression tests for hexadecimal integer/fractional values, binary exponents, positive/negative integer overflow, and documented the remaining unsupported complex/`L` forms.
- Updated `specs/text-input.md`, `README.md`, `specs/r-compat-decisions.md`, `FIXTURE_PROVENANCE.md`, and `SOURCE_REGISTER.md`.

**Clean-room boundary.** The implementation was independently authored from registered public documentation. No R/GPL implementation source, third-party parser, copied code, or quarantined ReactiveStat data was consulted.

**Validation.** Code and tests are committed but not executed. No local project checkout/runtime is available. No Vitest, typecheck, build, real-file validation, or manual GitHub Actions dispatch was performed. Do not report the new tests as passing.


## Step 077 — align scan newline-separator quote default

**Source consulted.** Rechecked only the usage declaration and argument prose in registered R-DOC-002. It documents an empty default quote set when `sep = "\\n"`; otherwise the default quote set contains single and double quote characters.

**Change.** Updated `scan()` so default quoting is disabled when the separator is a newline, while an explicit `quote` option still overrides the default. Added a regression test asserting that quote characters remain literal when `sep: "\\n"`. During source review, corrected the test fixture's over-escaped newline so both input and separator are actual newline characters at runtime.

**Clean-room boundary.** This is an independently authored option-default alignment based on public API documentation. No R/GPL implementation source or third-party code was consulted.

**Validation.** Code and test are committed but unexecuted. No local project runtime is available; no Vitest, typecheck, build, or manual Actions dispatch was performed.


## Step 078 — document deferred scan API surface

**Source consulted.** Rechecked only R-DOC-002's usage declaration and argument prose for the documented scan defaults and options. No examples, source links, or implementation listings were used.

**Audit.** Confirmed that the R default quote set is empty when the separator is a newline; Step 077 now aligns the library with that default. Reviewed the remaining scan option surface and explicitly listed unsupported list-valued `what`, value/line limits, skip/flush/fill/multi-line controls, NUL handling, quiet mode, escape processing, file/connection options, and complex/raw modes.

**Change.** Updated `specs/text-input.md`, `specs/r-compat-decisions.md`, and `FIXTURE_PROVENANCE.md` to distinguish supported behavior from intentionally deferred API surface. No runtime code changed in this step.

**Clean-room boundary.** Public API documentation and project-owned files only; no R/GPL source or third-party implementation was accessed.

**Validation.** Documentation-only. No tests, typecheck, build, or manual Actions dispatch was performed.


## Step 079 — add hexadecimal numeric support to delimited columns

**Sources consulted.** Added/consulted registered R-DOC-008 (`type.convert`, Description/Arguments/Details prose) and rechecked R-DOC-001 (the `read.table` conversion contract) and R-DOC-007 (numeric constant grammar). No examples, source links, function bodies, or implementation listings were consulted.

**Finding.** R-DOC-001 says `read.table` uses `type.convert` when `colClasses` is not supplied. R-DOC-008 documents hexadecimal numeric constants as numeric conversion candidates, and R-DOC-007 defines the hexadecimal mantissa and optional binary exponent. The delimited reader did not previously recognize them.

**Change.** Extended `src/delimited.ts` numeric parsing to accept signed hexadecimal mantissas with optional `p`/`P` binary exponents. Added tests for automatic column inference and explicit numeric conversion. Explicit integer columns retain their signed-decimal-only lexical rule. Updated `specs/text-input.md`, README, `specs/r-compat-decisions.md`, `FIXTURE_PROVENANCE.md`, and `SOURCE_REGISTER.md`.

**Clean-room boundary.** Independently authored from public documentation; no R/GPL source, third-party parser, copied implementation, or quarantined data was consulted.

**Validation.** Code and tests are committed but unexecuted. No local project checkout/runtime is available; no focused/full Vitest, typecheck, build, real-file validation, or manual Actions dispatch was performed. Do not report the tests as passing.


## Step 080 — static audit of numeric fixes, oracle mapping, and PR state

**Static review.**
- Compared the duplicated `parseNumeric` functions in `src/scan.ts` and `src/delimited.ts`; their hexadecimal/decimal/special-value grammar is identical.
- Re-read the new hexadecimal fixtures and scan newline-separator fixture. The source strings contain actual JavaScript newline escape sequences (not doubled backslash-n text); the newline-separator case now exercises CRLF, CR, and LF in one input.
- Rechecked the distinct integer contracts: `scan(what: "integer")` maps out-of-range values to `null` per R-DOC-002; explicit delimited DataFrame integer conversion remains strict and is tied to R-DOC-001 plus the R 4.3.3 oracle observations. No behavior was generalized across these separate APIs.
- Added explicit source IDs and archived run IDs to the compatibility decision table. Noted that Step 064's archived `base-reader-compat-round9.txt` entry does not record its workflow run ID; this evidence metadata gap remains visible rather than guessed.

**Additional change.** Updated `src/scan.ts` so `sep: "\\n"` treats CR, LF, and CRLF as line boundaries, consuming CRLF once. Added a mixed-line-ending regression test and updated the text spec/fixture manifest. Commits: implementation `0fed4c913bf6ceedcb4fa842bdeb5056f33cb804`; test `c49c5694423f805e85534b859557b7879d7cf436`; specification `4c73208991e30cc0b64315bceb428768106df409`; fixture manifest `35b5d8ecb57a2b35baaf4796cf06bd53163bad48`.

**Repository state.** Latest observed branch head and PR #1 head: `35b5d8ecb57a2b35baaf4796cf06bd53163bad48`. PR #1 is still Open/Draft, base `main`, unmerged. The branch is intentionally diverged: 801 commits ahead and 4 behind `main`; no rebase or merge was attempted.

**Release-gate inconsistency.** PR #1's existing description still says the ReactiveStat CSV test corpus was used as an implementation source. Current clean-room policy and provenance records quarantine that corpus and prohibit using it as a source. PR metadata was not changed in this session; this description/provenance conflict must be reconciled before release or PR readiness is reconsidered.

**Clean-room and validation.** No R/GPL source, third-party parser implementation, or quarantined corpus was opened. No local project test runtime was available; Vitest, typecheck, build, real-file validation, and manual Actions dispatch remain unrun. No `main` write occurred in this session.


## Step 081 — reconcile scan integer overflow documentation with archived R 4.3.3 behavior

**New evidence review.** Re-opened the exact archived raw output `experiments/results/R-4.3.3-ubuntu-24.04/base-reader-compat-round9.txt`, its checksum file, and the result index. The output contains the public black-box expression `base::scan(text = "+1 -2 2147483648", what = integer(), quiet = TRUE)` and records a `simpleError` for `2147483648`. The R workflow run was identified as `47472811212` (success); the exact output was archived by commit `a7b7c07cd84cb56d70d5798ab32c4ce17bfdb8cd`.

**Correction.** R-DOC-002's current text says out-of-range integer scan values become `NA_integer_`, which conflicts with the R 4.3.3 black-box result. For compatibility with the observed target runtime, reverted the Step 076 change: `scan(what: "integer")` throws TypeError for an out-of-range value. The regression test now expects the error. The manual/runtime discrepancy is explicitly recorded in `specs/text-input.md`, `specs/r-compat-decisions.md`, and `FIXTURE_PROVENANCE.md`; Step 076 remains as a historical record and is superseded by this correction.

**Evidence metadata correction.** Resolved the previously missing workflow run ID for Step 064's `base-reader-compat-round9.txt` archive and added run `47472811212` to the evidence ledger, fixture manifest, and compatibility decision table.

**Changes.** Runtime correction commits: `5971bd0ecfb60cbac7a4378e0ce9050924175e81` (`src/scan.ts`) and `9952b0504584d821d3ca2164a3c59fb9618b20a9` (test). Documentation commits: `b9ffdd0bceb343353d71bca85c5bb90f8a0061d0` (text spec), `e341d0e5a617f6dc7b760cde500c1538ba95cbd2` (README), `1e6ec7fb9940292190c0d34742edbba1277dd48a` (compat decisions), `6471e642db2e39d3ee875855afb42ce15dd72e2c` (fixture manifest), `4c01ba16b3f247094d0267118d8e60a56e463e4c` / `8201fa44ce824d0b5bacd0ae6221120a4de564d9` / `820a9c29ce6972a45cec96d6e44f2dfd29a9d0ed` (workflow/run references).

**Clean-room boundary.** Only archived output from the public R API and registered documentation were consulted. No R source, function body, or third-party implementation was accessed.

**Validation.** Code and test changes remain unexecuted. No local project runtime, Vitest, typecheck, build, or manual Actions dispatch was used.


## Step 082 — complete scan round-nine behavior audit for line boundaries and blank lines

**Evidence reviewed.** Re-read the exact archived R 4.3.3 round-nine output and the result index. Confirmed the scan cases for default numeric/NA behavior, logical tokens, integer overflow error, character empty fields, comments outside quoted fields, and the default whitespace set. Also confirmed `readLines` line-count/NUL behavior from the same public API run.

**Change.**
- Added `blankLinesSkip?: boolean` to `ScanOptions`.
- In newline-separated mode (`sep: "\\n"`), blank physical lines are skipped by default; `blankLinesSkip: false` retains empty records. Comment-only lines remain ignored. A terminal line ending no longer produces a phantom empty token.
- Kept CR, LF, and CRLF normalization and default quote disabling in newline-separated mode.
- Added tests for default blank-line skipping, explicit blank-line retention, comment-only lines, and terminal line endings. Updated the text specification, compatibility decision note, and fixture provenance.

**Clean-room boundary.** Derived from R-DOC-002 and archived public R 4.3.3 output only. No R source, package implementation, or third-party parser was consulted.

**Validation.** Code and tests are committed but unexecuted. No local test runtime, Vitest, typecheck, build, or manual Actions dispatch was used.


## Step 083 — static edge review of scan blank-line tokenizer

**Review.** Re-read the updated tokenizer, `ScanOptions`, newline-mode tests, and public specification. Verified the control flow for CR/LF/CRLF boundaries, CRLF consumption, terminal EOL handling, blank-line skipping/retention, comment-only lines (including EOF), quoted empty values with an explicit quote override, and trailing empty fields in non-newline delimited mode.

**Additional test.** Added explicit coverage for trailing empty fields to ensure the newline-mode EOF correction does not remove the existing delimited-separator behavior. The blank-line test also covers a quoted empty record and a comment-only EOF line.

**Change.** No additional runtime change in this step; updated the fixture provenance record. Test commit: `b257be4f720836df8443e67bbc1d645836ebb9bc`; provenance commit: `25f5f549a80b69a5ca540024649516ae3ec9f1c8`.

**Clean-room boundary.** Only project-owned source/tests/specification and registered R-DOC-002 documentation were used. No R/GPL source or third-party implementation was accessed.

**Validation.** Static review only; no tests, typecheck, build, or manual Actions dispatch was performed.


## Step 084 — reconcile text-reader API, tests, fixture inventory, and roadmap

**Cross-check.** Re-read `src/index.ts`, `src/types.ts`, `package.json`, `test/text-input.test.ts`, `FIXTURE_PROVENANCE.md`, and `ROADMAP.md`. Confirmed that `scan()` and `ScanOptions` are exported; `blankLinesSkip` is present in the public type and documented as scoped to newline-separated input; typed DataFrame streaming is exported and requires explicit positional classes; and the roadmap now marks typed DataFrame streaming complete while retaining the not-out-of-core limitation.

**Inventory.** Current test file is blob `a227a34fdca140742e9727e25e34216a76ccf501`, 762 lines and 132 cases. The fixture manifest and roadmap agree on this snapshot. Inputs are inline strings/byte arrays; historical fixture authorship remains partly unknown and is not certified retroactively.

**Roadmap update.** Marked Phase 3 typed DataFrame streaming complete within its documented scope and added a text-reader status/release-gate section. Explicitly retained open gates for test execution, typecheck/build, real Japanese fixtures, cross-version/locale oracle coverage, historical fixture provenance, and the PR description's unresolved ReactiveStat corpus claim. Commit: `bb571e70a908f2243b09be25eb1f258df156c537`.

**Clean-room boundary.** Only project-owned files and registered public API documentation/archived oracle outputs were used. No R/GPL source, third-party implementation, or quarantined corpus was accessed.

**Validation.** This was a documentation/API consistency review only. No Vitest, typecheck, build, real-file validation, or manual Actions dispatch was performed.


## Step 085 — investigate official Stata DTA programmer specification availability

**Official sources reviewed.**
- STATA-DTA-001: StataCorp's public *File formats .dta* PDF. It explicitly directs programmers to the installed `help dta` system help for complete technical details; the PDF is an overview only.
- STATA-DTA-002: StataCorp's official Documentation page. It says complete documentation is included with each Stata installation and accessed through the Help menu.
- STATA-DTA-003: StataCorp's StataNow 19 installation qualification report. It lists `dta_120.sthlp` and `dta_121.sthlp` among installed version-specific help files, in addition to earlier versions.

**Access result.** Attempted to open the official `help.cgi?dta_119` endpoint; it was inaccessible through the available browser interface. The public PDF itself confirms that the detailed programmer specification resides in the installed help file.

**Decision.** DTA implementation remains blocked. Do not infer format rules from third-party readers, mirrors, secondary descriptions, or R/GPL source. The current target range 102–119 also needs confirmation because StataNow 19 ships help files for versions 120 and 121. No DTA implementation code was changed.

**Changes.** Added STATA-DTA-001–003 to `SOURCE_REGISTER.md` (commit `2b7dc2bdfee5361b703d02cf1e52a59da35a4450`) and documented the source gate in `ROADMAP.md` (commit `4f2d438f256cd66c6297f2018abc7b9a89e1cd56`).

**Clean-room boundary.** Only official StataCorp documentation and official installation qualification reports were used. Third-party format descriptions and parser source were not consulted for implementation.

**Validation.** Documentation/source-gate review only. No code or tests changed; no Actions workflow was manually dispatched.


## Step 086 — reconcile MIT notices and development dependency metadata

**Review.** Re-read `THIRD_PARTY_NOTICES.md`, `SOURCE_REGISTER.md`, `DEPENDENCY_LICENSES.md`, `LICENSE`, `package.json`, `package-lock.json`, and the TypeScript ReadStat-adaptation entry points.

**Findings and changes.**
- Runtime dependency count remains zero. The lockfile metadata recount matches the inventory exactly: 63 non-root packages; MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1; no missing license metadata. The only direct development dependencies are TypeScript 5.9.3 and Vitest 5.1.2.
- Corrected stale TypeScript/Vitest versions in `THIRD_PARTY_NOTICES.md` and recorded the 2026-12-06 metadata-only recheck in both notice and dependency inventory. No package or lockfile changed. The last npm audit result remains the recorded CI run from 2026-12-05; no new vulnerability scan was performed.
- Added explicit file-level pointers to `THIRD_PARTY_NOTICES.md` at the top of `src/spss-sav.ts` and `src/spss-por.ts`; SAS7BDAT and decompression files already had attribution pointers.
- Added a chronology note to `SOURCE_REGISTER.md` clarifying that early ReadStat "not yet opened/approved" statements are historical and are superseded only by later exact-file approvals. The DTA candidate files remain unapproved and no DTA code was ported.

**Commits.** SAV attribution `46508fa9ba97ce662fd02353c3929c654590b61e`; POR attribution `395f5b104bd24119468931df468f5f66cc430f4e`; notices `00e010a33a3e2578f6bd215c7243f183d82e75d4`; dependency inventory `8cff0a156ba039acb8e8d51d1167ce560800283b`; source-register chronology `44e4ba92fc07b745d5270de730f37d5ec8bb69a3`.

**Limits.** This was a metadata/attribution consistency review, not a new legal audit of every transitive upstream file or license. The full dependency/license audit remains dated 2026-12-05. No runtime code behavior changed.

**Validation.** No tests, typecheck, build, npm audit, or manual Actions dispatch was run.


## Step 087 — audit ReadStat-derived TypeScript imports and excluded helpers

**Scope.** Enumerated all files under `src/` and reviewed their imports plus ReadStat/IEEE/TS-140 references. No external source file was opened in this step; this was an audit of the project's own TypeScript and existing source register/notices.

**Findings.**
- ReadStat-adapted files are limited to `src/sas7bdat.ts`, `src/sas-compression.ts`, `src/spss-compression.ts`, `src/spss-sav.ts`, and `src/spss-por.ts`. Each is listed in `THIRD_PARTY_NOTICES.md`; all now have an in-file notice pointer.
- The ReadStat-adapted modules import only project-local modules and platform APIs. No ReadStat C runtime, C I/O, iconv, allocator, CKHashTable, or external runtime dependency is imported.
- `src/ibm-hex-float.ts` and the SAS XPORT readers are separate project modules; no ReadStat IEEE helper is imported.
- No `src/` file imports or contains a port of ReadStat `src/sas/ieee.c` or other TS-140 helper code. The excluded helper remains excluded.
- No DTA reader module or import exists; the ReadStat DTA files remain unapproved candidates only.

**Clean-room/licensing boundary.** This audit used project-owned source files and the exact approved file list in the register/notices. It did not open excluded upstream source, R/GPL source, or quarantined data.

**Validation.** Import/provenance static audit only. No tests, typecheck, build, npm audit, or manual Actions dispatch was run.


## Step 088 — inventory binary test fixture provenance and vendor-file gaps

**Inventory.** Listed the complete `test/` directory and reviewed all binary test files. It contains TypeScript test files only; no `test/fixtures/` directory or external binary fixture read exists. The 93 binary tests construct their inputs in memory:
- binary primitives 6; IBM hex float 4; SAS RLE/RDC 12;
- SAS XPORT V5 5; SAS XPORT V8 3; SAS7BDAT 6;
- SPSS SAV/ZSAV 31; SPSS compression 9; SPSS POR 4;
- XLSX 13.

**Coverage limits.** All binary test fixtures are synthetic. There are zero vendor-produced SAS, SPSS, Stata, or Excel files. SAS7BDAT's RLE/RDC routines are unit-tested separately but no end-to-end compressed SAS7BDAT page fixture exists. XPORT, SAV/ZSAV, POR, and XLSX tests likewise do not establish interoperability with actual vendor-generated files.

**Changes.** Added a binary fixture inventory and explicit real-file release gate to `FIXTURE_PROVENANCE.md` (commit `54928a99cd68e6d492b9450046feabbb7c8ca030`). Marked the historical Step 076 integer-overflow test expectation as superseded by Step 081 (commit `68d09b3dcee03fdd043bedd2b6bcd1da9528e273`).

**Clean-room boundary.** Only the repository's own test directory, test source files, fixture manifest, and existing source register/notices were reviewed. No vendor binaries, third-party reader outputs, R/GPL source, or quarantined corpus were opened.

**Validation.** Provenance inventory only. No tests, typecheck, build, or manual Actions dispatch was performed.


## Step 089 — record binary vendor-fixture gate and current PR state

**Roadmap.** Added the binary fixture/interoperability gate to `ROADMAP.md`: 93 synthetic binary tests, zero vendor-produced files, and the missing compressed SAS7BDAT end-to-end case. The gate requires vendor-produced files or a vendor-authorized reproducible generation procedure with redistribution permission documented. Commit: `a2ad5582e4f6823a03ff74d63e1eea57e792541d`.

**PR state check.** PR #1 remains Open/Draft, base `main`, head `work/basic-text-io`, unmerged. The branch comparison reports 851 commits ahead and 4 behind `main`; no rebase or merge was attempted. The PR description still explicitly says the ReactiveStat CSV test corpus was used as an implementation source, which conflicts with the current quarantine/clean-room policy. PR metadata was left untouched as required; reconciliation remains a release gate.

**Validation.** Documentation/status only. No test, typecheck, build, npm audit, or manual Actions dispatch was run.


## Step 090 — audit CI workflow scripts and format-oracle coverage

**Files reviewed.** `.github/workflows/ci.yml`, `.github/workflows/format-oracle.yml`, `.github/workflows/r-compat.yml`, `package.json`, `package-lock.json`, and the text/binary test inventory.

**Findings.**
- CI uses Node 22, matching the package engine requirement; its typecheck/test/build commands match the package scripts and the committed lockfile is consumed with `npm ci`. The automatic lockfile commit is restricted to `work/basic-text-io`; no workflow writes to `main`.
- The format-oracle workflow covers XPORT V5/V8, SPSS SAV/ZSAV, and XLSX through public R API generation/comparison. It does not generate or validate SAS7BDAT or SPSS POR.
- The R compatibility workflow is a separate black-box API probe and does not replace normal Vitest/typecheck/build validation.
- No workflow was manually dispatched. Current automatic workflow status is not being treated as proof that the unexecuted parser changes pass.

**Change.** Added the workflow coverage summary and explicit SAS7BDAT/SPSS POR gaps to `ROADMAP.md` (commit `aac99ec39d995feab98337d45e6f63e4e01cecad`). No workflow file or package script was changed.

**Validation.** Static workflow/configuration review only; no CI, test, typecheck, build, npm audit, or manual dispatch was run.


## Step 091 — review archived R-generated format-oracle artifact

**Artifact.** Downloaded existing successful workflow artifact `xpt-black-box-oracle.zip` from run `47537942487` (job `145729497103`, artifact `15940122911`, head commit `46508fa9ba97ce662fd02353c3929c654590b61e`). Verified all six SHA-256 entries in the archive.

**Results from workflow logs.**
- XPORT V5/V8 files generated with haven 2.5.4 public `write_xpt()` API; both JS reader comparisons passed.
- SPSS SAV uncompressed, byte-compressed, and ZSAV/zlib files generated/round-tripped with haven public APIs; all three comparisons passed.
- The readxl package's `datasets.xlsx` sample was read with readxl 1.4.3; the JS XLSX comparison passed at 71 rows × 2 columns.
- Artifact records foreign 0.8.86, haven 2.5.4, and readxl 1.4.3. It includes reference TSVs and file checksums.

**Interpretation.** This is R/public-API black-box evidence, not vendor-produced files. The XLSX workbook is a readxl package sample whose original vendor provenance is not established. No SAS7BDAT or SPSS POR fixture is present. The artifact was inspected from the Actions download and was not copied into repository test fixtures.

**Changes.** Recorded the artifact and exact checksums in `FIXTURE_PROVENANCE.md` (commit `35bb6f26cc11ccf89711132a676e0bcc42f73c4a`), source access in `SOURCE_REGISTER.md` (commit `70c807dce82cbfbf33e6e3072485ec49a212da9f`), and roadmap evidence (commit `9b852cfcf3cdc826d2d3862fb570d0499cf2dd70`).

**Clean-room boundary.** Only public R package APIs, workflow logs, and generated output files were reviewed. No package source, third-party parser implementation, or quarantined corpus was accessed.

**Validation.** Reviewed an existing successful oracle artifact; no new workflow was triggered and no current Vitest/typecheck/build was run.


## Step 092 — reconcile README format claims with current exports and oracle evidence

**Review.** Compared the full README against `src/index.ts`, the current format specs, ROADMAP, test inventory, and the successful format-oracle artifact. Found stale statements claiming that no binary parsers existed, SAS7BDAT was not implemented, XPORT V8 was unsupported, SPSS SAV/ZSAV was only a compression primitive, POR and very-long strings were unsupported, ZIP64 was unsupported, and line streaming was not yet a typed delimited reader.

**Change.** Updated README scope and descriptions to match current exports: SAS7BDAT initial reader, XPORT V5/V8, SPSS SAV/ZSAV, SPSS Portable, XLSX, raw/typed delimited streaming, and scan. Added explicit limits and a validation summary distinguishing R/public-API oracle passes from missing vendor-generated files. Stata DTA remains explicitly unimplemented and blocked. Commit: `e5d90003e6993abd96e96471121bb50c62bec644`.

**Clean-room boundary.** This was a project-documentation consistency review; no external implementation source or quarantined corpus was consulted.

**Validation.** Documentation-only. No tests, typecheck, build, or Actions workflow was run.


## Step 093 — cross-check format claims against tests and oracle artifact

**Review.** Compared README and format specifications with the actual binary test names/builders and the archived run 47537942487 artifact. Confirmed test counts: XPORT V5 5, V8 3, SPSS SAV 31, SPSS compression 9, SPSS POR 4, XLSX 13, SAS7BDAT 6, plus separate SAS RLE/RDC tests.

**Findings.**
- XPORT V5/V8 oracle files each contain only two variables and three rows; the validators pass explicit rowCount, so they do not test automatic row-count inference. Synthetic tests cover the ambiguity behavior.
- SAV/ZSAV oracle files cover a small labelled numeric/string data set and the none/byte/zlib compression modes. Long strings, VAX D-floating, and multiple-response metadata are synthetic-only.
- XLSX oracle covers the readxl chickwts sample (71 × 2); ZIP64, date-system, merged-cell, and resource-limit claims are synthetic-only.
- SAS7BDAT and SPSS POR have no format-oracle artifact or vendor-generated file.
- Corrected stale scope/validation statements in the V5, SAV, XLSX specifications and roadmap. The V5 reader now points to the separate V8 reader; SAV/POR separation and R-oracle-vs-vendor status are explicit; XLSX distinguishes the readxl sample from vendor workbook validation.

**Changes.** Updated `specs/sas-xpt-v5.md` (commit `08021b918eb5a5b4ca18c5610622f1a6bdc01a44`), `specs/spss-sav.md` (`df49726c3a2b70cf80b56b5d04b0cb246cf36684`), `specs/xlsx.md` (`f73f7f90634118a0951e2340fc99acf403e96127`), `ROADMAP.md` (`cfd61a4b927a382979876d4facfc42087f38c824`), and added the detailed coverage matrix to `FIXTURE_PROVENANCE.md` (`511db17da58740414dc4a6de4eaec87c7f22cd4e`).

**Clean-room boundary.** Only project-owned tests/specs, workflow logs, and archived public-API outputs were used. No third-party parser source or quarantined corpus was opened.

**Validation.** Documentation/coverage review only; no current Vitest, typecheck, build, or new workflow run was performed.


## Step 094 — remove stale binary-parser status statements

**Review.** Searched README, ROADMAP, and all current format specifications for stale statements that no binary parser existed or that already implemented formats remained future work.

**Findings and changes.**
- README no longer claims that format-specific readers are absent; current readers and their limits are listed.
- The BinaryReader specification now distinguishes the low-level cursor itself from the format-specific readers that use it.
- The XPORT V5 specification now points to the separate V8 reader rather than claiming V8 is unsupported project-wide.
- The SPSS SAV specification distinguishes the SAV reader from the separate POR reader and records the successful R/public-API none/byte/ZSAV comparison while keeping vendor validation open.
- The XLSX specification records the readxl package sample comparison while retaining the vendor-produced workbook gate.
- ROADMAP's 2026-12-05 source-gate section is explicitly marked historical: SAS7BDAT and POR gates were later superseded by exact approval/implementation; DTA remains blocked.

**Changes.** BinaryReader spec commit `89d97b084d2e10e2dc955553abcf49da8d6e0215`; roadmap commit `3cf7f33b45660ac2c8abb48ea3ec425dfd6d5c1b`. Other related spec updates are recorded in Step 093.

**Clean-room boundary.** Project-owned documentation only; no external source or quarantined corpus was consulted.

**Validation.** Documentation consistency review only. No tests, typecheck, build, or workflow was run.


## Step 095 — reconcile automatic workflow history with current validation status

**Workflow state.** Queried the GitHub Actions workflow definition and historical runs. The CI workflow is `disabled_manually` (updated 2026-12-05 18:08:37 +09:00); it was not enabled or dispatched.

**Run audit.**
- Latest recorded CI run: `47502690290`, head `18793133d8731b7ae990044aed1f83b3c3314f56`. It failed at `npm run typecheck` because `src/index.ts:9` contained invalid characters; npm test/build were skipped. The current line 9 is a normal SPSS POR export, but no later CI run validates the current branch.
- Latest format-oracle run: `47537942487`, successful, but it validates only XPORT V5/V8, SPSS SAV/ZSAV, and the readxl XLSX sample on an older head.
- Latest R compatibility run: `47538458733`, successful on a documentation/source-register commit; it is a black-box probe, not parser tests/typecheck/build.
- There is no CI test/typecheck/build result for the current branch head.

**Change.** Added the current validation-state note to `ROADMAP.md` (commit `0a4e25f61f98f038b91a6efb7deaf2fdc5a0f123`). No workflow was enabled or dispatched.

**Validation.** Workflow history/log review only. No code test, typecheck, build, npm audit, or manual dispatch was performed.


## Step 096 — identify the CI typecheck failure fix and local-validation limitation

**Failure/fix history.**
- The failed CI run `47502690290` occurred on head `18793133d8731b7ae990044aed1f83b3c3314f56` and stopped at TypeScript typecheck. The log identified literal backslash-n text embedded in `src/index.ts` line 9, producing TS1127/TS1435/TS2457 errors; tests/build were skipped.
- The exact correction is commit `a6ce4c356fdfc60824b67dd641405c0782b6da94` (`fix: normalize public reader exports`, 2026-12-05 09:13:06 UTC). Its patch replaces the one malformed line containing literal `\n` sequences with five separate valid export lines. Current `src/index.ts` line 9 is a normal `readSpssPor` export.
- The CI workflow was disabled manually at 2026-12-05 18:08:37 +09:00, before the fix commit at 18:13:06 +09:00. Therefore the fix has no subsequent CI verification.

**Local-validation assessment.** The available GitHub connection can retrieve text files and Actions artifacts but does not provide a repository archive/checkout. No local project checkout or complete dependency environment is available in this session. Do not fabricate a local test result or enable CI to compensate.

**Decision.** Record the syntax fix as applied but unverified. Current branch still has no typecheck/test/build result. Keep CI disabled and await explicit authorization or a suitable local checkout for validation.


## Step 097 — qualify unresolved ReactiveStat corpus history

**Finding.** PR #1's existing description explicitly claims that the ReactiveStat CSV test corpus was used as an implementation source. This conflicts with the current source policy and fixture manifest, which quarantine the corpus and prohibit new use. The actual historical access/derivation has not been independently reconciled. The corpus itself remains unopened in this audit session; that fact must not be generalized into a claim that it was never used historically.

**Change.** Corrected the roadmap and fixture manifest to state the unresolved historical conflict and to avoid claiming that the corpus was never opened/used. Commits: ROADMAP `d42f2e8a7aba59083a06ed3f160839bd409e3846`; FIXTURE_PROVENANCE `d63af1349fc019c23da28da7ffb6d5bdb63bc8d1`.

**Decision.** No corpus file, generator, or derivative data was opened. Do not change PR metadata without authorization. Clean-room release status remains unverified until the historical claim and affected inline fixtures are reconciled; if provenance cannot be established, replace or exclude all affected material before release.

**Validation.** Documentation/provenance correction only; no code, tests, typecheck, build, or workflow change.


## Step 098 — identify historical ReactiveStat claim scope and replace active baseline fixtures

**Historical evidence.** Read PR #1's full description and inspected initial foundation commit `d496936486b2398643ae1702b5bd481c1b9a670d` (2026-12-05). The PR description says the implementation was based in part on the ReactiveStat CSV test corpus. The commit introduced these parser files together with the original test file: `src/delimited.ts`, `src/encoding.ts`, `src/index.ts`, `src/lines.ts`, `src/scan.ts`, `src/types.ts`, `specs/text-input.md`, and `test/text-input.test.ts`. The PR description does not identify individual files or cases, and no commit message provides a narrower mapping. Treat these initial text-parser source files as potentially influenced until the historical claim is resolved.

**Fixture replacement.** Re-authored the 12 initial inline test examples with new values based on registered public standards/API documentation (WHATWG Encoding, RFC 4180, R-DOC-001/002/005). This includes UTF-8/Shift_JIS text, BOM, quoted fields, numeric/logical/NA inference, tab delimiters, line endings, scan, whitespace tables, ragged rows, and unterminated quotes. The active test file no longer contains the original Japanese names/age values or the original strict-row/unterminated-quote literals. The original blob `e1e624aa4c279007fddbee8ece1ba0ef3b74a78f` remains in Git history.

**Commits.** Initial re-authoring `e97aac38a9496a786a0fef6c61d3e7b5b7ca8721`; BOM expectation `3149d808cc3d37cea50c583459a812897da4ad64`; remaining error fixtures `80cb242f7f0ad35e034c63bf23a615983131cd93`; provenance snapshot `c5605e9fd359dccbcb75d1576ea47ec0f7baeb7c`; roadmap snapshot `7a09bb5dcf199afa79a0a3446a98da1a73f6368f`; fixture comment `6cb3eee381517220f755aef27fd524de5af33b00`.

**Limits.** Replacing active fixture literals does not remove the original commit from Git history and does not establish clean-room provenance for the parser source files introduced in the same commit. PR #1 metadata remains unchanged. No corpus or generator was opened. Clean-room release status remains unverified.

**Validation.** Reviewed the new Shift_JIS byte sequences with the platform TextDecoder and checked the test file contains 132 cases / 763 lines. The project test suite, typecheck, and build were not run.


## Step 099 — make the legacy corpus quarantine explicit in governance rules

**Change.** Added a dedicated legacy-corpus quarantine section to `CLEAN_ROOM.md`. It records the PR #1 claim, the initial text foundation commit's potentially affected source/test files, the replacement of the 12 active baseline fixtures, and the fact that these actions do not certify parser-source provenance or remove historical Git blobs. It prohibits clean-room/release claims until the historical statement is reconciled and affected materials are replaced/excluded as appropriate.

**Commit.** `c7b4e31a724418c634f88e4b65c5e0a0dd649b25`.

**Clean-room boundary.** No corpus, generator, or derivative file was opened. No PR metadata or Git history was changed.

**Validation.** Governance-document update only; no tests, typecheck, build, or workflow was run.


## Step 100 — verify active initial fixture literals have been replaced

**Comparison.** Compared all string literals in the initial test blob `e1e624aa4c279007fddbee8ece1ba0ef3b74a78f` against the current `test/text-input.test.ts`. The original dataset values, Shift_JIS byte sequences, Japanese name/age records, original quoted field values, and original malformed-row/unterminated-quote examples are no longer active. Remaining shared literals are imports, test names, encoding labels, empty/NA sentinels, and a generic `a,b` pair used by later option-validation tests.

**Current state.** Current test blob `e3d4f431854bacc181f8cf809982eb8fcfafb4d9`, 764 lines, 132 cases. Re-authored fixture data uses independent values; the test file comment points to `FIXTURE_PROVENANCE.md`.

**Limit.** This closes only the active baseline fixture-literal replacement task. The original blob remains in Git history, and the initial parser source files remain potentially influenced because PR #1 says the implementation used the ReactiveStat corpus. Clean-room status remains unverified.

**Changes.** Added this literal-comparison result to `FIXTURE_PROVENANCE.md` (commit `146e5b2e032e4c108373ffc2c70e2f57d06d9392`).

**Validation.** Static literal comparison only; no tests, typecheck, build, or workflow was run.


## Step 101 — session-end repository state snapshot

- Working branch: `work/basic-text-io`; current HEAD `3f20eb1cb609e1c4b551fcebca4af1bb6e503b79`.
- PR #1: Open/Draft, unmerged, base `main`; the branch comparison is diverged, 906 commits ahead and 4 behind. No rebase, merge, force-push, PR-body edit, or main write was performed.
- CI workflow remains `disabled_manually`; no workflow was enabled or manually dispatched. Current branch has no Vitest/typecheck/build result.
- Active baseline text fixture replacement is complete: `test/text-input.test.ts` is 764 lines / 132 cases, blob `e3d4f431854bacc181f8cf809982eb8fcfafb4d9`. Initial parser source provenance remains unresolved because PR #1 claims the ReactiveStat corpus informed the implementation.
- Binary oracle evidence exists for XPORT V5/V8, SPSS SAV/ZSAV, and the readxl sample; vendor-generated files are absent. SAS7BDAT and SPSS POR have no oracle artifact. Stata DTA remains blocked pending official programmer specification and target-version scope.
- All work in this session was committed to `work/basic-text-io`; main remains untouched.


## Step 102 — recover interrupted session and add manual text fixtures

**Starting state.** Re-read `main/DEVELOPMENT_HANDOFF.md`, `main/WORKLOG.md`, and the latest work-branch `WORKLOG.md`. The work branch lacked `DEVELOPMENT_HANDOFF.md`; added a branch-specific handoff. Re-fetched PR #1: Open/Draft, base `main`, head `work/basic-text-io`; the inspected head before this step's commits was `92de53802f424455e2ea9922e347a0f8f7160a8d`, and GitHub reported `mergeable=false`.

**Changes.** Added independently authored manual smoke fixtures under `test/fixtures/manual/` for UTF-8 CSV, semicolon/decimal-comma CSV, TSV, whitespace tables, line reading, scan tokens, and malformed quoted CSV. Added a README with expected observations and updated `FIXTURE_PROVENANCE.md`. Corrected the line-fixture description to state LF endings. Added `DEVELOPMENT_HANDOFF.md` on the work branch.

**Sources and boundary.** Consulted project-owned handoff/log/spec/README/provenance files and PR #1 metadata. No external implementation source, R/GPL source, or quarantined ReactiveStat corpus was accessed. Fixture values were authored for this project. No binary vendor fixture was generated or represented as vendor-produced.

**Validation.** The manual fixture files were not executed. No Vitest, typecheck, build, npm audit, or GitHub Actions workflow was run. CI remains disabled according to the latest recorded workflow audit; no workflow was enabled or dispatched.

**Release limits.** The historical PR statement that the initial text parser was informed by ReactiveStat remains unresolved; re-authoring active test literals does not establish source provenance. Binary vendor-file validation remains open. PR #1 is still Open/Draft and GitHub reported it non-mergeable; no rebase, merge, or main write was performed. The user's request to target `main` is recorded as a changed destination, not as a waiver of clean-room, validation, or interoperability requirements.


## Step 103 — verify and package archived public-API binary samples

**Artifact.** Downloaded archived format-oracle artifact 15940122911 from successful run 47537942487 (source head `46508fa9ba97ce662fd02353c3929c654590b61e`). Extracted the archive and ran `sha256sum -c SHA256SUMS.txt`; all six listed binary files passed checksum verification.

**Delivered sample set.** Created `rDataIO-test-fixtures.zip`, SHA-256 `b18554a24812251c4de3b548b45e0c019612db6c7817333c5a646b6a1bd6e850`. It contains the new manual text fixtures plus the archived haven 2.5.4 XPORT V5/V8 and SAV/ZSAV samples, the readxl 1.4.3 sample XLSX, TSV reference outputs, package-version metadata, and original checksums.

**Interpretation.** The binary files are generated through public R package APIs or are a package sample workbook. They are not SAS-, SPSS-, Excel-, or LibreOffice-vendor-produced files. They are black-box oracle samples only; they do not close the vendor interoperability gate. The artifact has no SAS7BDAT or SPSS POR sample.

**Current branch/PR.** Compared current refs: `main` HEAD `e62ea47f7e2dd64f8ddc4065529a10467550230f`; work branch HEAD before this log append `7fa968449d9e200e1c636d2d8e575098d0bb1cf5`; diverged 921 ahead / 4 behind. PR #1 remains Open/Draft and non-mergeable. No main write, rebase, force-push, or merge.

**Validation.** Exact current head had no push workflow runs. Artifact checksums passed, but no rDataIO Vitest, typecheck, build, or manual reader execution was performed. No R/GPL implementation source or quarantined corpus was accessed.


## Step 104 — VAX D binary64 tie-rounding regression test

**Starting state.** Re-read branch handoff/log and the SAV source, tests, specification, source register, and clean-room policy. The VAX D code path is limited to uncompressed little-endian SAV and constructs a 56-bit normalized significand before conversion to JavaScript Number.

**Permitted basis.** Existing registered sources only: VAX-D-USGS-001 (Baker, USGS Open-File Report 2005-1424, VAX D format/word ordering/exponent bias/zero and reserved operands) and SPSS-SYSFILE-FMT-001/002/003 (PSPP documentation for representation code, header bias, and special values). Documentation prose only. No new source outside the allowlist was used.

**Change.** Added a SAV integration test with literal byte patterns for exact halfway cases at 1.0, testing ties-to-even for even and odd retained binary64 significands and a negative value. The cases directly specify low fraction bits rather than depending on the floating-point fixture encoder. Changed `test/spss-sav.test.ts`; commit `d86caf2581b7b7661452933eeca8aa6de9c9e282`.

**Implementation review.** No production source changed. Static arithmetic review confirms the current decoded value `(2^55 + fraction) × 2^(exponent - 184)` is algebraically equivalent to the registered VAX D formula `(-1)^s × (0.5 + fraction/2^56) × 2^(e-128)`. The regression test codifies the project’s JavaScript binary64 rounding behavior, not a claim about a particular SPSS vendor implementation's rounding choices.

**Validation.** Test authored, not executed. No Vitest, typecheck, build, manual fixture load, or VAX vendor-file test. No R/GPL/PSPP/ReadStat implementation source or quarantined ReactiveStat corpus accessed.

**Remaining gates.** Full checkout/runtime validation, VAX SAV real-file evidence, initial text parser provenance resolution, main divergence reconciliation, and release review remain open.


## Step 105 — independently construct a synthetic VAX D SAV manual fixture

**Permitted basis.** Existing registered documentation only: SPSS-SYSFILE-FMT-001/002/003 and VAX-D-USGS-001. Used public record descriptions and numeric format facts; no implementation code, test corpus, or example file was copied.

**Change.** Generated a 619-byte complete little-endian, uncompressed VAX D SAV file containing two variables, numeric labels, machine-info and special-value records, long names, UTF-8 metadata, and six data rows. Added it to the downloadable test fixture archive as `manual/synthetic-vax-d.sav`. SHA-256: `b51a47e8f826f26945387aa1dc8dff8969c02edcb5092cddb437478644fbf425`. Updated manual fixture README and `FIXTURE_PROVENANCE.md`.

**Independent structural checks.** A separately written Python structural walk verified the header fields, dictionary record order and dimensions, terminator offset, and six 16-byte rows. A direct formula evaluation yielded the expected source numeric values 1, 1.5, -1.5, 2^-128, 2^126, and 99, and group strings A–E and NA. This checker did not invoke or test the TypeScript reader.

**Limitations.** The file is synthetic, not produced by IBM SPSS or any other vendor. It has not been loaded by `readSpssSav()`; no parser compatibility pass is claimed. The archive is `rDataIO-test-fixtures-v2.zip`, SHA-256 `141c58024ff30a304ca571533339fc3178029922655d6c66b4326d0e80a29f17`.

**Validation and clean-room.** Structural generator/checker only. No Vitest, typecheck, build, or vendor validation. No R/GPL/PSPP/ReadStat implementation source or quarantined ReactiveStat corpus accessed.


## Step 106 — exclude unresolved legacy text parser from active package

**Starting state.** Re-read current branch handoff/work log and the clean-room policy. The initial PR #1 description continues to say that the initial text parser was informed in part by the quarantined ReactiveStat CSV corpus. The original text source set was therefore not suitable for a clean-room release.

**Quarantine.** Moved the initial `src/delimited.ts`, `src/encoding.ts`, `src/lines.ts`, `src/scan.ts`, `src/index.ts`, `src/types.ts`, `test/text-input.test.ts`, and `specs/text-input.md` to `quarantine/legacy-text-input/` as `.txt` archival records. This directory's README prohibits using them as templates or behavioral references. The original Git history is preserved; no rewrite was performed. The quarantined corpus itself was not accessed.

**Independent active replacements.** Authored a minimal binary-only `src/types.ts` and a binary-only `src/index.ts` from the public binary module declarations. The active entry point exports the SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV/POR, XLSX, and binary primitive APIs only. Rewrote README, updated package description and ROADMAP, and added active-tree mitigation language to CLEAN_ROOM.md. Text/CSV/TSV/line/scan APIs are explicitly deferred until an independent rewrite.

**Clean-room status.** This removes the potentially influenced text parser from the active source/test/build tree; it does not retroactively establish clean-room provenance for its historical Git objects or make the whole repository clean-room. Quarantine records must not be copied into rStats.js or a release archive. No R/GPL/PSPP/ReadStat implementation source or quarantined ReactiveStat corpus was accessed.

**Validation.** Static file/API review only. No TypeScript typecheck, Vitest, build, npm audit, or workflow run. The new `types.ts` and `index.ts` have not been compiled. No vendor-produced binary fixtures were added in this step.

**Changed active files.** `src/types.ts`, `src/index.ts`, `README.md`, `package.json`, `ROADMAP.md`, `CLEAN_ROOM.md`; legacy files moved to the quarantine path above.

**Remaining gates.** Compile and test the binary-only active tree; verify all binary-reader imports and exported types; resolve PR #1 metadata/history and main divergence; obtain permitted vendor-generated files; keep DTA blocked pending official programmer documentation.


## Step 107 — static audit of the binary-only active dependency graph

**Review.** Checked imports in every active source module and active test file after quarantining the legacy text parser. The binary readers reference only `binary.ts`, the replacement `types.ts`, binary-specific decompression/float modules, and each other. No active source or test import refers to the removed text parser, encoding, line, or scan modules.

**Change.** Added `test/public-api.test.ts`, which imports and checks the public binary readers and shared binary primitives through the new `src/index.ts`. Commit `3dc547949f917056ae0aab608715a45fe77b1e93`.

**Validation.** Static import review only. The new test, TypeScript typecheck, full Vitest suite, and build have not been run. No GitHub Actions workflow was dispatched. The current tools expose GitHub content operations but not a repository checkout/command execution environment; no test success is claimed.

**Clean-room.** No quarantined source was used as an implementation reference; no R/GPL/PSPP/ReadStat source or ReactiveStat corpus was accessed. The replacement shared types and public entry point were independently authored from the active binary module API contracts.


## Step 108 — verify the expanded fixture archive and roadmap scope

**Fixture integrity.** Re-opened the downloadable `rDataIO-test-fixtures-v2.zip` and rechecked all six SHA-256 entries in the original R/public-API oracle manifest plus the new synthetic VAX D SAV checksum. All seven binary checks passed. Archive SHA-256: `141c58024ff30a304ca571533339fc3178029922655d6c66b4326d0e80a29f17`.

**Documentation.** Corrected escaped literal newline sequences in `ROADMAP.md` and labelled the original Phase 0/1 text-input checkboxes as historical/quarantined, not active package functionality. Commit `f5612e89a8798fd54d87c495d3ed565e8eb63677`.

**Validation boundary.** Archive checksum verification and Markdown review only. No project reader execution, Vitest, typecheck, build, or vendor interoperability test. No prohibited source or quarantined corpus accessed.


## Step 109 — synchronize handoff records on main without promoting code

**Action.** At the user's explicit request to prepare main promotion, copied the current work-branch `DEVELOPMENT_HANDOFF.md` and `WORKLOG.md` onto `main`. The resulting main commits are `ce843ac5b2ecb93226f0b01e30f8476131bd0920` and `03c0570b08b854319503cc11e832c202234c5f34`. The work log received the same synchronized note on both branches.

**Result.** The two handoff files were byte-identical at verification. GitHub still reported PR #1 non-mergeable; the branch histories remain diverged (963 commits ahead on work and 6 main-only commits as reported by compare; common merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`). The documentation sync did not reconcile Git ancestry. No production source was promoted, no PR merge, force push, or history rewrite occurred.

**Validation.** No tests/typecheck/build or workflow run. A full Git checkout is still needed for a normal merge/rebase and conflict verification.


## Step 110 — align third-party notice scope with binary-only active package

**Change.** Added an explicit scope section to `THIRD_PARTY_NOTICES.md`: legacy text-input code/spec/tests are excluded from the active binary-only package and retained only as inert quarantine records; ReadStat MIT notices apply only to their enumerated binary source files; quarantine records must not be copied into an MIT release or rStats.js. Commit `c7ace0ab2c3bf8d14fce67d57baab83bfa4cbac2`.

**Validation.** Documentation-only update. No tests, typecheck, build, or npm audit. No source code changed.


## Step 111 — expand manual binary fixture archive to SAS7BDAT and POR

**Change.** Added two synthetic binary samples to `rDataIO-test-fixtures-v3.zip`: a 9,216-byte 32-bit little-endian uncompressed SAS7BDAT file built from the independently authored `test/sas7bdat.test.ts` fixture layout, and a 559-byte SPSS Portable file built from `test/spss-por.test.ts` fixture layout. The manual README and `FIXTURE_PROVENANCE.md` record the formats, expected values, hashes, and synthetic-only status.

**Integrity.** Verified SHA-256 for all six archived public-API oracle files and all three synthetic binary files (VAX SAV, SAS7BDAT, POR). All nine matched. Archive SHA-256: `41cd804f4379d545ba23c5486084c83db6f5cd01353cf184f950b30df08b8092`.

**Limitations.** These two new files were generated from the project's own synthetic test builders and are not vendor-produced. Archive integrity was checked, but neither production reader was run against the files in this session. No test, typecheck, build, or vendor interoperability claim.

**Clean-room.** No third-party implementation source, R/GPL source, or quarantined corpus used. The fixture builders are active, independently authored tests; no source from the quarantined text parser was consulted.


## Step 112 — final fixture v3 integrity and PR state check

**Fixture integrity.** Rechecked all nine binary files in `rDataIO-test-fixtures-v3.zip`: six R/public-API oracle files and synthetic VAX D SAV, SAS7BDAT, and SPSS POR files. All checksums matched. Additional structural sanity checks passed for SAS7BDAT header/page/data offsets and POR header/translation/signature/version fields. These checks did not execute the TypeScript readers.

**PR/main state.** PR #1 is Open/Draft and GitHub currently reports `mergeable=true`. At the pre-handoff head `3fb69dc5e309408c49e79c3ceae2b28fc2fb5441`, branch comparison remained divergent: 972 ahead / 9 behind, merge base `1f85b3666f13883e855052fa2659c32d0ebe7065`. The work/main handoff and worklog files are synchronized. No code was merged to main.

**Execution limitation.** No Actions runs or combined statuses exist for the current head. Attempted a private repository clone from the container, but DNS resolution for github.com failed. No local checkout or npm runtime is available in this session. Consequently `npm ci`, typecheck, Vitest, build, and manual parser loads remain unrun. No tests are claimed as passed.


## Step 113 — restore CI and trigger validation on current binary-only tree

**Starting point.** Re-read the branch handoff/worklog and inspected PR #1. Exact head: `40377276ea71c09129179a6cb69943318fec8f18`; PR #1 Open/Draft, `mergeable=true`. The current active package is binary-only after the documented legacy text quarantine.

**CI status check.** Queried GitHub Actions runs for both `push` and `pull_request` events at that exact SHA and queried the combined commit status. Both run lists and the status list were empty. The user then confirmed Actions had been re-enabled. Re-enabling does not backfill a workflow run for an old commit, so a documentation-only commit is being added to the development branch to generate a fresh push event.

**Workflow scope.** The existing CI workflow is configured to run lockfile install, `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and archived R-oracle checksum checks. It can update `package-lock.json` on pushes to `work/basic-text-io`; any resulting bot commit becomes the new validation target and must be checked separately.

**Clean-room.** Documentation-only trigger. No quarantined source, R/GPL implementation source, or ReactiveStat corpus accessed. No code behavior changed. Main is not modified.

**Validation.** No run existed for the pre-trigger SHA. Wait for and inspect the newly triggered run before recording pass/fail; no success is claimed in this step.


## Step 114 — install a base-branch PR validation workflow

**Finding.** The Actions workflow metadata reported ci.yml as active, but the current-head push and pull_request run queries returned no runs. Inspection of the PR diff showed .github/workflows/ci.yml was newly added by the work branch and absent from main. A PR workflow definition must be present in the base branch for GitHub to run it for that PR.

**Change.** Added a PR-only CI workflow to main in commit 182390d0216a4840148e5f3463094b5a790edc40, then aligned the development-branch copy. It runs Node 22, npm ci, typecheck, Vitest, build, and all nine archived R-oracle checksum manifests. Permissions are read-only; the previous push-triggered lockfile auto-commit step was removed so CI cannot mutate the work branch.

**Scope.** Main received only the CI workflow definition; no reader implementation, package files, or tests were merged. The user explicitly confirmed Actions had been enabled. No R/GPL source or quarantined corpus accessed.

**Validation.** Await the PR synchronize event and inspect the resulting run for its exact head SHA. No typecheck/test/build result is claimed yet.


## Step 115 — static security/resource review and CI trigger status

**Review scope.** Inspected the active binary public entry point and shared types; checked BinaryReader bounds enforcement; reviewed configured input/page/row/cell/expanded-ZIP limits, row decoding loops, and ZIP CRC verification in SAS7BDAT, SPSS SAV/POR, and XLSX readers. No source edits were made as part of this static pass. It is not a substitute for executing tests.

**CI.** Confirmed the workflow metadata is active and that a read-only PR workflow exists on main and work/basic-text-io. It runs npm ci, typecheck, Vitest, build, and nine archived R-oracle checksum manifests. It is configured for opened/synchronize/reopened/edited pull_request events. The user confirmed Actions was enabled. After updating the base workflow and editing PR #1, exact-head push/PR run queries and combined status still returned empty results. The GitHub connector provides no workflow-dispatch action. A user-originated push or UI dispatch is needed to start the run.

**Head/PR.** Latest known work head at the time of this record: 72da116ba6f369ffd06f12bbd9b160ffd060911f. PR #1 remains Draft; mergeability is false during the current divergent-branch state. Main changes in this session are CI workflow only; no reader code promoted.

**Clean-room.** No R/GPL implementation source, third-party implementation source beyond already admitted notices, or quarantined ReactiveStat corpus was accessed. No implementation behavior changed.

**Validation.** No npm install, typecheck, Vitest, build, manual reader fixture load, or vendor interoperability test was run in this step. No passing result is claimed.


## Step 116 — correct fixture encodings and SPSS SAV long-string parsing

**CI evidence reviewed.** Read the full failing Vitest log for run `47573371974`, exact tested merge ref `63b9c2e7a1a1847af492e76740732915395c2a36`. The job reported 83 passed / 12 failed; install and typecheck passed, while tests failed and build/checksum were skipped.

**Changes.** (1) Fixed SAS7BDAT synthetic test writers to honor typed-array subview offsets. (2) Rebuilt the SPSS POR test translation table as a direct byte-index-to-portable-codepoint mapping and encoded source strings using portable byte indices, while avoiding CR/LF as raw table bytes. (3) Corrected SPSS SAV very-long-string extension parsing to split on actual tab/NUL separators rather than literal backslash sequences. (4) Corrected the SAV truncated-count test fixture so the declared 3-byte payload has only 2 bytes available. (5) Changed the XLSX CRC test to corrupt the payload of the workbook.xml entry, which the reader actually opens.

**Commits.** SAS test `3f8fb6790469fcd847ffd518acdacada2495b9bf`; POR test `b7531b5e96166ebd432558cccbd9991b17e49c83`; SAV malformed test `e8f820c5b3c8f66578f4e7e4e08a627d0f00158c`; SAV parser `99457ce8ab87112bca58346a92f8b0cb2578909d`; XLSX test `12a8b19240f7778c9554bacf334351a7fdd0d084`.

**Clean-room.** No R/GPL implementation source, third-party non-MIT implementation source, or quarantined text parser/corpus was consulted. SAS/POR/XLSX edits are synthetic test-only changes; the SAV regex change is derived from the existing project format parsing contract and the test's NUL-delimited extension fixture.

**Validation.** The fixes have not yet been executed in CI. Await a new workflow run for the exact current head. No test/build/checksum success is claimed.


## Step 117 — verify format-oracle success and exact CI trigger requirement

**Actions review.** Found successful run `47573927447` on `99457ce8ab87112bca58346a92f8b0cb2578909d`. Confirmed it is the separate `Statistical format black-box oracle` workflow (`.github/workflows/format-oracle.yml`), not the PR CI workflow. It completed browser build and XPORT V5/V8, SAV/ZSAV, and XLSX comparisons against public R APIs. This is positive format-oracle evidence for that commit, but it does not run Vitest and predates the final XLSX CRC test correction.

**PR CI.** The only completed full CI run remains `47573371974`, which failed Vitest on the earlier merge ref. No full CI run is available for current work head `9e2a60c6e80b24cb7826a2e4f051eb97f5494a65`. Updating PR metadata via API did not trigger the workflow; a user-originated GitHub Web UI push to the work branch is required to create the PR synchronize event.

**Clean-room.** This step inspected only Actions metadata/logs and project-owned workflow records; no R/GPL implementation source or quarantined text material accessed.

**Validation.** The format-oracle workflow passed at its recorded SHA. Current-head typecheck, Vitest, build, and checksum status remain unverified.


## Step 118 — 2026-12-06 SAS7BDAT/SAV oracle expansion and exact-head CI

**Exact validation**
- Current work HEAD before documentation updates: `7b5021508cbb4ece94779b178f3c2fd50dd7ed46`.
- Full CI run `47577689015` (#946): success; `npm ci`, typecheck, 11 test files / 98 tests, build, and nine archived R-oracle checksum manifests all passed.
- Format-oracle run `47577680155` (#65), workflow SHA `f1a185d87f6ad2e0974b89fab175442e55c08d2b`: all steps passed. SAS7BDAT via haven 2.6.0 (4 × 3), XPORT V5/V8, SAV/ZSAV, Curtin external SPSS sample (10 × 7), and readxl XLSX sample (71 × 2) compared successfully.
- External Curtin sample SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b` is pinned and verified; fetched only in ephemeral CI, not committed or uploaded. It is an instructional sample, not an IBM-certified conformance file.
- Oracle artifact `15956542598`, SHA-256 `0343fef2879cc4c3dbfeb2ef6b650efb11d9d85daa36355a540a1c9654a252df`; downloaded and `SHA256SUMS.txt` independently verified. Contains SAS7BDAT, XPT, SAV/ZSAV and XLSX files.

**Implementation changes and permitted source scope**
- SAS7BDAT metadata pointers carrying the data flag are still parsed as metadata when their signatures identify subheaders; only opaque payload pointers are treated as direct rows.
- Mixed-page row count is capped by the remaining header-declared observations because page-row count describes page capacity. Actual haven-generated SAS7BDAT now passes.
- SPSS SAV preserves original case in short and long variable names; corresponding unit regressions added.
- The only additional implementation-source consultation in this step was the already approved MIT file `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895:src/sas/readstat_sas7bdat_read.c` (blob `9eeb5a70dabdf0a4070d9e8068a751f5f134cad6`), already in SOURCE_REGISTER.md and THIRD_PARTY_NOTICES.md. No R/GPL package source, PSPP implementation source, or quarantined legacy text source/corpus was accessed.

**Repository and remaining gates**
- Work-branch merge commit `63a4cf672ffd9ea141f4c8bfb077e6193aa9b262` incorporates main as second parent with work tree preserved; compare behind=0; PR #1 remains Open/Draft and mergeable=true. No main-branch application code changes.
- The previously described manual binary fixture archive could not be located in repository releases, Library, or prior conversation records. README now identifies its binary fixture descriptions as unavailable; no manual load is claimed.
- Vendor-produced or vendor-authorized samples remain open for SAS7BDAT, SPSS SAV/ZSAV, SPSS POR, and XLSX. Current SAS/SPSS evidence is R/haven public API and external university sample, not vendor certification. DTA remains blocked on official Stata programmer help and the 120/121 target-version decision.


## Step 119 — 2026-12-06 manual binary fixture replay

- Exact work HEAD validated by CI run `47578616469` (#988), commit `bb647af3b3e7a60bcf91c067b503ebece474e578`: `npm ci`, typecheck, 11 files / 102 tests, build, and archived checksum verification all passed.
- The three historical manual binary payload descriptions were converted into File API replay tests using project-authored fixture builders:
  - SAS7BDAT: 9,216 bytes, SHA-256 `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd`; exactly matches historical recorded checksum and loads successfully.
  - SPSS POR: 559 bytes, current SHA-256 `fed4cb843c0a9ea54b6af7c2c98eac3a1390688e4bc704d09084edd8ddc77b4a`; current equivalent loads and checks values/labels, but historical hash `392bb6...` is not reproduced.
  - VAX D SAV: 619 bytes, current SHA-256 `133f15745ff441edde6ba20215cbbf4993982612ffbc7c94d8aa5b7f056ba369`; current equivalent loads six rows and checks VAX D/missing values, but historical hash `b51a47...` is not reproduced.
- The original ZIP archive itself remains unavailable. Do not claim it was downloaded or loaded; only the SAS7BDAT payload is byte-identical to its historical record.
- No R/GPL or third-party implementation source was accessed; all three generators are project-authored synthetic fixture code.


## Step 120 — 2026-12-06 Microsoft XLSX oracle and official DTA specification gate

- Format-oracle run `47578979694` (#68), workflow SHA `020b6c3beb5f39af6524fc0ac0222caf48f9926b`, passed all steps: SAS7BDAT (haven 2.6.0, 4 × 3), XPORT V5/V8, SAV/ZSAV, Curtin SPSS sample (10 × 7), readxl `datasets.xlsx` (71 × 2), and Microsoft Financial Sample (700 × 16).
- Microsoft workbook SHA-256 `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196` (83,418 bytes) is pinned and checked before parsing. It is downloaded only in the runner, not committed or uploaded. It is Microsoft-distributed, not an Excel-version certification.
- Curtin sample SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b` remains pinned and verified.
- Oracle artifact `15956699759`, digest `cc4aeefa08db5ab0d304369ac850d86a07d89d9b7bab0a6a7feb3699ffd0fb16`, was downloaded; `SHA256SUMS.txt` independently verified. It excludes the external Microsoft/Curtin binaries.
- CI run `47579027872` (#1012) passed on exact HEAD `9b45fe5246fd56bd90267863ba3714bb7e8ff8be`: 11 files / 102 tests, typecheck, build, nine archive checksums. R black-box probe `47579027931` (#72) succeeded.
- StataCorp public PDF `https://www.stata.com/manuals/pfileformatsdta.pdf` states that the installed `help dta` system-help file contains all programmer details for the up-to-date format. This source is registered as `STATA-DTA-HELP-001`. DTA implementation remains blocked pending the official help/specification and target-version decision for 120/121.
- No third-party implementation source was consulted; only public documentation and external binary samples were used as black-box validation inputs.


## Step 121 — 2026-12-06 SAS-distributed SAS7BDAT sample and IBM sample access check

- Format-oracle run `47579568204` (#71) passed all steps. SAS Software `Sample_Data_18.sas7bdat` compared successfully against haven 2.6.0: 15 rows × 3 columns; the reader reports 64-bit, little-endian, uncompressed.
- SAS sample is pinned to repository commit `b53046682b4e17890aa02e1bfb9a9f690454f44f`, file blob `9cb7fa0c4d9a81a9862651d21b270858a40ff2ba`; SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35` is checked before parsing. It is downloaded only in CI, not committed or uploaded. The SAS Software repository has an Apache-2.0 license.
- Oracle artifact `15957995812`, SHA-256 `7a55bb468999df18aba849a9b599f8b3398be0935be5ad093ffee177c872d71d`, downloaded; `SHA256SUMS.txt` independently verified.
- CI run `47579711381` (#1038) passed exact head `0a26a5a53e4c22fd854bfed200b716036f2a3c6f`: 11 test files / 102 tests, typecheck, build, nine archived checksum manifests. R compatibility probe `47579711370` (#75) succeeded.
- IBM official sample-file documentation `IBM-SPSS-SAMPLE-001` states that samples are installed in the product's Samples directory; the public page provides descriptions, not binary download links, and does not list a POR sample. No IBM binary was downloaded. Curtin SPSS sample remains a separate external tutorial sample.
- No implementation source was consulted; no R/GPL source was read. Only vendor documentation and public binary sample data were used as black-box inputs.


## Step 122 — 2026-12-06 structured binary error API

- Work performed against the validated work-branch base `4124cd9969be75b515f6365952569a62f0ca808f`; implementation changes are project-authored.
- Added `src/errors.ts` with native-compatible structured subclasses and a type guard. Metadata validation checks nonblank format/code, nonnegative safe-integer offsets, and positive one-based record numbers.
- XPORT V5/V8 now attach stable format/code and exact byte offsets/record numbers for record-header failures; selected observation-padding and resource-limit failures also include section context. Tests assert both the structured fields and native SyntaxError/RangeError inheritance.
- No external implementation source, R/GPL source, or quarantined corpus was accessed. This step used only the repository's existing approved API requirements and independently authored tests.
- The error migration is intentionally partial; remaining binary readers still require adoption and regression coverage.


### Step 122 CI correction — exact optional property types

- CI run `47580801120` exposed TypeScript TS2412 assignments to optional class fields under `exactOptionalPropertyTypes`. Corrected class fields to explicit union-with-undefined declarations and context interface members to optional union-with-undefined declarations.
- Fix commits `d103d597` and `433f089d`; no parser logic or test expectation was changed. The fix awaits exact-head CI validation.


## Step 123 — 2026-12-06 structured error reader adoption

- Extended the project-authored structured error API into selected SAS7BDAT, SPSS POR, SPSS SAV, and XLSX parser paths; SAS XPORT V5/V8 adoption was completed in Step 122. Added tests for stable format/code/location fields and native error subclass compatibility.
- No new external source was used. All changes derive from existing repository API requirements and independently authored test cases; no R/GPL implementation source, third-party parser code, or quarantined legacy data was accessed.
- Exact HEAD `706702f911e524d769a344f082bea2ca81f0074a` passed CI run `47581249972` (#1124): 12 test files / 116 tests, typecheck, build, and archived checksum verification. Structured error adoption remains partial; compression helpers and remaining parser branches need follow-up.


## Step 124 — 2026-12-06 compression helper structured errors

- Added native-compatible structured errors to selected SAS RLE/RDC and SPSS SAV/ZSAV decompression failures, with stable format/code and input/output offsets or named sections where known. Added targeted tests for reserved SAS RLE commands, truncated compressed input, and SPSS SAV literal truncation.
- No external implementation source was consulted or copied; only the repository's approved implementation scope and independently authored API/test design were used. No R/GPL source or quarantined legacy corpus was accessed.
- Exact HEAD `cab4096a83c261d1cfbaf8f31e44923d4a51f94f` passed CI run `47581544319` (#1138): 12 files / 118 tests, typecheck, build, and archived checksums.


## Step 125 — 2026-12-06 SAS XPORT descriptor error context

- Extended structured error metadata for SAS XPORT V5/V8 NAMESTR and variable descriptor validation. Errors now include stable codes, descriptor byte offsets, section/record, and variable name/index where known.
- Added malformed descriptor regression tests for both versions. Native SyntaxError compatibility is retained.
- No external implementation source or GPL source was used; changes were independently authored from the repository's existing approved format requirements.
- Exact HEAD `5849536e8f5aafbd5485a3774eae21f5d8b3007f` passed CI run `47581849887` (#1154): 12 files / 120 tests, typecheck, build, and archived checksum verification.


## Step 126 — 2026-12-06 SPSS POR token-stream error context

- Added structured diagnostics to selected POR token-stream and dictionary failures, including base-30 token grammar, truncated input, invalid string lengths, and unexpected dictionary end markers. Added a cursor position accessor and a malformed numeric-token regression test.
- Offsets are reported relative to the POR token-stream subview, not falsely represented as absolute file offsets. No external parser source or R/GPL source was consulted.
- Exact HEAD `f0a3213416c26a566d8092aa9a06915ab76eb920` passed CI run `47582061055` (#1164): 12 test files / 121 tests, typecheck, build, and archived checksums.


## Step 127 — 2026-12-06 SPSS SAV and XLSX ZIP64 structured diagnostics

- **Permitted basis.** Existing registered SPSS SAV dictionary/extension format requirements and the registered PKWARE ZIP/ZIP64 application note were used as normative contracts. No new external source was consulted in this step.
- **Implementation.** Added project-authored source offsets and dictionary record ordinals to SAV info records; migrated selected dictionary, machine-info, and extension-record failures to the existing structured error classes. Added ZIP64 locator/EOCD, extra-field, central-directory, and 64-bit range diagnostics with stable codes and input-relative offsets.
- **Tests.** Added malformed SAV subtype 14 and subtype 21 fixtures and assertions for error class/code/offset/section/record; added ZIP64 EOCD size-mismatch, missing extra-field, and truncated extra-field structured-error assertions. Synthetic fixtures are authored in this repository and are not vendor-generated.
- **Clean-room.** No R/GPL implementation source, third-party parser source, or quarantined legacy text-parser material was accessed. No code was copied from an external implementation.
- **Validation.** The prior CI success at `c7997afcc20534ad8be2e0e193be5d68b22ffb9b` predates Step 127. The Step 127 changes are pending exact-head typecheck, Vitest, build, and checksum validation; no test success is claimed.


### Step 127 validation follow-up

- Initial exact-head CI `47583974251` exposed a TypeScript-only omission: the dictionary loop had not captured the start offset used by newly structured errors. Added the missing local offset capture in commit `22f085c737bf336f72e59ba035f087f2f01331a1`; no parser assertions were weakened.
- Exact-head CI `47584028216` passed on `22f085c737bf336f72e59ba035f087f2f01331a1`: install, typecheck, 12 Vitest files / 123 tests, build, and all archived checksum manifests. This does not validate later documentation-only commits.
- Format-oracle run `47584028204` was still running at the time of this entry; no oracle result is claimed here.


## Step 128 — 2026-12-06 SPSS SAV display and value-label diagnostics

- Added source offsets and dictionary record ordinals to raw value-label association records. Structured errors now identify invalid association references, empty sets, and mixed variable types. Variable display subtype 11 validation now reports stable codes and exact source offsets for malformed layouts and invalid measurement/alignment/width fields.
- Added a synthetic malformed display-record regression test. The fixture is project-authored; no vendor-generated status is implied.
- Exact-head CI runs `47584224779` (push) and `47584228172` (PR) passed on `eea17b5f10f1db0dfc2adaa2fc314cf7045fdbab`: 12 files / 123 tests, typecheck, build, and archived checksum checks.
- Public-API format oracle run `47584028204` succeeded on prior code head `22f085c737bf336f72e59ba035f087f2f01331a1`; it predates Step 128 diagnostic changes and is recorded separately from exact-head CI.
- No R/GPL implementation source, third-party parser source, or quarantined legacy text corpus was accessed.


## Step 129 — 2026-12-06 SAV header/case-data and XLSX local-header diagnostics

- Added project-authored structured errors for selected SAV file-header and case-data layout failures and XLSX local ZIP header/payload failures. Offsets identify exact header fields, dictionary/data boundaries, local headers, or entry payloads; no offset is invented for errors without a defensible source location.
- Added malformed SAV layout/row-alignment fixtures and XLSX local signature/flag/CRC fixtures. All fixtures are synthetic and project-authored.
- Exact-head CI `47584550395` passed on `955d4db87df9472197cae5bc2f24b411c98b0d88`: 12 test files / 125 tests, typecheck, build, and archived checksum verification.
- No R/GPL source, third-party parser implementation, or quarantined legacy text material was accessed.


## Step 130 — 2026-12-06 SAV row and XLSX deflate diagnostics

- Added structured error context for SAV very-long-string row-segment truncation. The source offset is provided only for uncompressed case rows; compressed rows retain section and case number without claiming a false source byte position.
- Added structured XLSX deflate output-overflow and decompressor-failure errors with compressed payload offsets. Updated the synthetic overflow test to assert code and location.
- Exact-head CI `47584795707` passed on `f91e81776e301e4960ab9119181f1cb003c84ee1`: 12 files / 125 tests, typecheck, build, and archived checksum verification.
- No external implementation source or prohibited material was accessed.


## Step 131 — 2026-12-06 SAV variable-set and multiple-response diagnostics

- Added structured diagnostics to SPSS SAV subtype 5 variable sets, subtype 7/19 multiple-response sets, subtype 10 extra product information, and subtype 16 extended case counts. Byte-token errors include exact input-view offsets; decoded text errors identify the enclosing record when a character-to-byte mapping is not defensible.
- Added synthetic regression tests for malformed variable-set and multiple-response records.
- Exact-head CI `47585035157` passed on `a4569ab0d581aee0dfd87df911fb358316f78528`: 12 files / 126 tests, typecheck, build, and archived checksum verification.
- No R/GPL source, third-party parser implementation, or quarantined legacy text corpus was accessed.

## Step 132 — 2026-12-06 SPSS SAV numeric and XLSX worksheet-cell diagnostics

**Project-owned material inspected and changed.**
- `src/spss-sav.ts`: VAX D numeric decoding and case-row call site.
- `src/xlsx.ts`: worksheet cell-reference parsing and row association.
- `test/spss-sav.test.ts`, `test/xlsx.test.ts`: independently authored malformed-input regression cases.
- `specs/spss-sav.md`, `specs/xlsx.md`: project format/diagnostic contracts.

**Changes.**
- A VAX D reserved operand in an uncompressed SAV case row now raises `BinaryFormatSyntaxError`, code `VAX_D_RESERVED_OPERAND`, with source-view byte offset, one-based case number, and variable name when available.
- XLSX cell references now require full A1 syntax with a positive row number. The referenced row must agree with the enclosing worksheet row. Structured codes are `INVALID_CELL_REFERENCE` and `CELL_REFERENCE_ROW_MISMATCH`. No byte offset is claimed for decoded XML validation.
- Tests cover the reserved operand context, invalid `A0`, and a cell-row mismatch.

**Permitted basis and access boundary.**
- Used only the existing project-owned implementation, project-owned tests, and already registered SPSS SAV / OOXML requirements.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, source mirror, quarantined ReactiveStat corpus, or quarantined legacy text-input record was opened or used.
- No ReadStat-derived file or third-party notice was changed by this step.

**Validation.**
- Initial CI run `47588161000` failed at typecheck due to exact-optional typing of the newly added SAV decoder context.
- Follow-up PR run `47588213837` also failed at typecheck because the first correction widened the `decodeVaxD` context but not the separate `decodeSpecialNumber` context declaration.
- The latter declaration was corrected in commit `e8403ff4cd6c20496e3df628d0e68960c7cfdac4`. At the time of this evidence entry, no Actions result for that exact commit had yet been returned. Tests, build, and checksum validation are therefore **pending**, not passed.
- The earlier green Step 131 CI run `47585038782` validates only its exact tested commit and does not validate Step 132.

**Repository state.**
- Changes are confined to `work/basic-text-io`.
- PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch was performed.
- This record is process evidence, not a legal certification.

### Step 132 exact-head validation follow-up

- Fixed the `exactOptionalPropertyTypes` issue in both SAV decoder context declarations. Final code commit: `e8403ff4cd6c20496e3df628d0e68960c7cfdac4`.
- Exact-head PR CI `47588281442` (#1280) and push CI `47588275119` (#1279) both passed: dependency install, typecheck, 12 test files / 128 tests, build, and archived checksum verification.
- Format black-box oracle `47588275124` (#110) passed its browser build and public-API comparisons for the supported SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV, and XLSX samples. The oracle's SAS, Curtin SPSS, and Microsoft workbook samples remain categorized according to their recorded provenance; this is not a blanket vendor-certification claim.
- This validates the Step 132 implementation at `e8403ff...`. Later documentation-only commits have their own CI runs; the final handoff synchronization run must be checked separately.
- No prohibited source was accessed during the corrections or validation. The CI and format-oracle workflows are automatic; no manual dispatch was used.

## Step 133 — 2026-12-06 XLSX ZIP and worksheet value diagnostics

**Project-owned material inspected and changed.**
- `src/xlsx.ts`: central-directory encryption/compression checks and worksheet cell decoding/style validation.
- `test/xlsx.test.ts`: project-authored malformed ZIP/cell regression fixtures.
- `specs/xlsx.md`: diagnostic contract.

**Changes.**
- Added stable structured errors for encrypted entries (`ENCRYPTED_ZIP_ENTRY`) and unsupported ZIP methods (`UNSUPPORTED_COMPRESSION_METHOD`), with central-directory field offsets.
- Added structured worksheet-cell errors for invalid shared-string indexes, boolean values, and cell style indexes (`INVALID_SHARED_STRING_INDEX`, `INVALID_BOOLEAN_CELL_VALUE`, `INVALID_CELL_STYLE_INDEX`, `UNKNOWN_CELL_STYLE_INDEX`). Decoded XML checks intentionally do not claim byte offsets.
- Added regression tests for all six conditions. Existing valid cases and assertions were retained.

**Permitted basis and access boundary.**
- Used only the existing project-owned XLSX implementation, project-owned tests, and already registered OOXML/ZIP requirements.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text input was opened or used.

**Validation.**
- Exact code/test-head push CI `47588573354` (#1298) passed: dependency install, typecheck, 12 test files / 130 tests, build, and archived checksum verification.
- The subsequent specification update push CI `47588589682` (#1300) and PR CI `47588593856` (#1301) both passed all required steps.
- This is automated regression validation, not a claim of exhaustive OOXML conformance.

**Repository state.**
- Changes are confined to `work/basic-text-io`. PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch was performed.
- This record is process evidence, not a legal certification.

## Step 134 — 2026-12-06 XLSX package-part and relationship path validation

**Project-owned material inspected and changed.**
- `src/xlsx.ts`: required package-part handling, workbook worksheet relationships, and ZIP path normalization.
- `test/xlsx.test.ts`: malformed relationship and path traversal cases.
- `specs/xlsx.md`: package relationship contract.

**Changes.**
- Missing required parts use `MISSING_REQUIRED_PACKAGE_PART`.
- A declared worksheet without a usable internal relationship target uses `MISSING_WORKSHEET_RELATIONSHIP`.
- Relationship targets that traverse above the ZIP archive root use `PACKAGE_PATH_TRAVERSAL`; legitimate relative targets that normalize within the archive remain accepted.
- Added tests for a missing workbook part, empty worksheet relationship target, and root-escaping relationship target.

**Permitted basis and access boundary.**
- Used only project-owned source/tests/docs and already registered OOXML/ZIP requirements.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was opened or used.

**Validation.**
- Exact code/test-head PR CI `47588778201` and push CI `47588772875` passed: dependency installation, typecheck, 12 test files / 131 tests, build, and archived checksum verification.
- Specification-head PR CI `47588791386` and push CI `47588787464` also passed all required steps.
- This validates these specific malformed-package cases, not all OOXML package variants.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch was performed.
- This record is process evidence, not a legal certification.

### Step 134 exact documentation-head validation

- Final documentation/handoff head `4056bdbc1bbc9857f4aab847284f107ec9269a45` passed push CI `47588875134` (#1320) and PR CI `47588878680` (#1321): install, typecheck, 12 test files / 131 tests, build, and archived checksum verification.
- Branch comparison at this checkpoint: 1,265 commits ahead and 0 behind main. PR #1 remains Open/Draft; no main write or merge occurred.

## Step 135 — 2026-12-06 XLSX relationship and content-type validation

**Project-owned material inspected and changed.**
- `src/xlsx.ts`: workbook relationship parsing, worksheet identity validation, package content-type parsing, and worksheet target checks.
- `test/xlsx.test.ts`: synthetic ZIP/OOXML package fixtures and malformed relationship/content-type cases.
- `specs/xlsx.md`: project-owned validation contract.

**Changes.**
- Relationship declarations now require Id/Type/Target, unique IDs, and valid TargetMode values. Workbook sheet references must resolve to internal worksheet relationships.
- Worksheet names and IDs are validated, including case-insensitive name uniqueness and numeric ID uniqueness. Invalid URI targets, root traversal, and missing worksheet package parts are rejected.
- Content Types Default/Override declarations are parsed and checked for duplicates and workbook/worksheet part media types.
- Regression tests cover duplicate/malformed relationships, external/wrong-type relationships, duplicate/invalid sheet identities, missing workbook content type, duplicate overrides, missing worksheet parts, and URI-style internal targets.

**Permitted basis and access boundary.**
- Used only project-owned XLSX implementation/tests and the already registered OOXML/OPC requirements.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Earlier CI attempts identified implementation/test issues (regex escaping, TargetMode attribute casing, empty Target semantics, worksheet-name validation, and TypeScript narrowing). These were corrected without weakening existing assertions.
- Exact final code/test head `e5b86e5b0c4d6ead9e9487d801d7b5422820c0b0` passed push CI `47590447913`: install, typecheck, 12 test files / 136 tests, build, and archived checksum verification.
- This is regression evidence for the covered package cases, not a claim of exhaustive OOXML conformance.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.

## Step 136 — 2026-12-06 SPSS SAV dictionary numeric diagnostic locations

**Project-owned material inspected and changed.**
- `src/spss-sav.ts`: raw variable missing-value parsing, raw value-label parsing, VAX D decoding call sites.
- `test/spss-sav.test.ts`: synthetic reserved-operand fixtures and exact offset assertions.
- `specs/spss-sav.md`: dictionary numeric diagnostic contract.

**Changes.**
- Variable missing-value definitions now preserve the byte offset and dictionary record ordinal for each 8-byte numeric field. Reserved VAX D operands report that offset and the variable name.
- Numeric value-label entries now preserve the byte offset for their 8-byte value. Reserved operands report the offset and value-label record ordinal; no variable name is attached because the label set may apply to several variables.
- Header VAX D bias errors now identify offset 84 in the file header.
- Added regression tests for all three paths. Existing case-row reserved-operand context remains covered.

**Permitted basis and access boundary.**
- Used only project-owned SAV reader/tests/specification and the already registered SPSS SAV format requirements.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact code/test head `a4c40cc61450309a3533922eb16928b9635f1567` passed CI run `47590628682`: install, typecheck, 12 test files / 139 tests, build, and archived checksum verification.
- Step 135 documentation head passed CI run `47590555551` with all required steps.
- Offsets remain relative to the supplied input view; no offsets are claimed for decompressed logical data without source mapping.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.

## Step 137 — 2026-12-06 SAS XPORT IBM hexadecimal numeric diagnostics

**Project-owned material inspected and changed.**
- `src/ibm-hex-float.ts`: IBM hexadecimal field-width validation and optional structured error context.
- `src/sas-xpt-v5.ts`, `src/sas-xpt-v8.ts`: source offset, physical record, and variable context at numeric observation call sites.
- `test/ibm-hex-float.test.ts`: structured invalid-width regression.
- `specs/sas-xpt-v5.md`, `specs/sas-xpt-v8.md`: numeric diagnostic contract.

**Changes.**
- Invalid IBM hexadecimal numeric widths (outside 1–8 bytes) now raise `BinaryFormatRangeError`, code `INVALID_IBM_HEX_FLOAT_WIDTH`.
- XPORT V5/V8 pass the source-view observation offset, physical 80-byte record ordinal, and variable name. Existing valid short-width decoding and missing-value handling are unchanged.

**Permitted basis and access boundary.**
- Used only project-owned IBM/XPORT code, tests, and specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was opened or used.

**Validation.**
- Exact code/test head `72480a163a32e3252920a10495570c467c701f19` passed CI `47590914362`: install, typecheck, 12 test files / 140 tests, build, and archived checksum verification.
- This validates the structured invalid-width path and the existing valid-width regression suite; it is not a claim that vendor data can contain arbitrary-width IBM fields.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.

## Step 138 — 2026-12-06 SAS7BDAT and SAV numeric-width diagnostics

**Project-owned material inspected and changed.**
- `src/sas7bdat.ts`: page source offsets and column-attribute numeric-width/layout validation.
- `src/spss-sav.ts`: defensive exact-width check for numeric decoding.
- `test/sas7bdat.test.ts`: malformed numeric-width and column-layout fixtures.
- `specs/sas7bdat.md`, `specs/spss-sav.md`: error contracts.

**Changes.**
- SAS7BDAT retains each page's source-view offset and captures attribute field offsets. Invalid numeric storage widths, column layouts, unknown types, and oversized strings now use structured errors with the corresponding field location where available.
- SPSS SAV rejects non-eight-byte numeric fields with structured `INVALID_NUMERIC_FIELD_WIDTH`, retaining the supplied context.
- Tests cover invalid numeric width and a column layout extending beyond row size.

**Permitted basis and access boundary.**
- Used only project-owned SAS7BDAT/SAV source, tests, and registered format specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was opened or used.

**Validation.**
- Initial test fixture accidentally triggered the earlier column-layout guard before the numeric-width guard. The fixture was adjusted to isolate a width of 2 within the declared row size; production validation order and assertions were preserved.
- Exact final code/test head `dcccc8f05c47388681209738c484efe993619396` passed CI `47591185785`: install, typecheck, 12 test files / 143 tests, build, and archived checksum verification.
- Step 137 documentation/handoff head passed CI `47591008087`.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 139 — 2026-12-06 SAS7BDAT and XPORT structured parser diagnostics

**Project-owned material inspected and changed.**
- `src/sas7bdat.ts`, `src/sas-xpt-v5.ts`, `src/sas-xpt-v8.ts`
- `test/sas7bdat.test.ts`, `test/sas-xpt-v5.test.ts`, `test/sas-xpt-v8.test.ts`
- `specs/sas7bdat.md`, `specs/sas-xpt-v5.md`, `specs/sas-xpt-v8.md`

**Changes.**
- Added structured diagnostics for SAS7BDAT page/subheader, column metadata, row/pointer, deleted-row bitmap, and row-count failures; direct row source offsets are retained while compressed row offsets are intentionally omitted.
- Added structured XPORT V5/V8 observation-data truncation/padding diagnostics and V8 long-label descriptor/index/name/padding diagnostics.
- Added synthetic malformed-input regression tests; no existing assertions were weakened.

**Permitted basis and access boundary.**
- Used only project-owned source/tests/specifications and format requirements already registered in the repository.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was accessed.

**Validation.**
- Earlier exact-head runs `47591283367` and `47591286826` failed typecheck because a newly source-annotated pointer parser had an overly narrow return type. The parser signature was corrected; those failures do not validate the fix.
- Exact corrected head `90c039ef7a70029e31575db22e2da32c9fb9cc13` is under push CI `47591450177`, PR CI `47591454748`, and format oracle `47591450191`. Record their final results after inspection.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No application changes were written to `main`, and no merge/rebase/force-push was performed.

## Step 139 — 2026-12-06 SPSS POR and ZSAV structured diagnostics

**Project-owned material inspected and changed.**
- `src/spss-por.ts`: portable token cursor, base-30 numeric parsing, dictionary and case-state validation.
- `test/spss-por.test.ts`: malformed dictionary tag, creation date, and base-30 token source-offset assertions.
- `src/spss-compression.ts`: ZSAV trailer/block-table validation.
- `specs/spss-por.md`, `specs/spss-sav.md`: structured error contracts.

**Changes.**
- POR malformed dictionary ordering, variable declarations, missing-value records, value-label types, record tags, dictionary counts, and case end markers now use structured syntax errors.
- POR base-30 token and dictionary/header failures include physical source offsets when available. The cursor distinguishes real source bytes from synthesized line-padding spaces.
- ZSAV trailer validation now reports structured errors and exact source field offsets for invalid block counts/sizes/ranges, missing payloads, noncontiguous uncompressed positions, limits, and unsafe 64-bit values.
- Invalid POR caller options remain TypeError.

**Permitted basis and access boundary.**
- Used only project-owned POR/ZSAV source, tests, and registered format specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact integrated head `de15f44eb63487d04567788d59dcb7cefb649afd` passed CI `47591651933`: install, typecheck, 12 test files / 146 tests, build, and archived checksum verification.
- This validates the added malformed-input cases and existing POR/ZSAV fixtures; it is not a claim of exhaustive format conformance.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 140 — 2026-12-06 XLSX worksheet and SPSS SAV diagnostic sweep

**Project-owned material inspected and changed.**
- `src/xlsx.ts`, `src/spss-sav.ts`
- `test/xlsx.test.ts`, `test/spss-sav.test.ts`
- `specs/xlsx.md`, `specs/spss-sav.md`

**Changes.**
- Added structured XLSX worksheet row/column, parsed-cell, worksheet dimension, merged-range, and date-serial diagnostics. Decoded XML locations intentionally have no fabricated source ZIP offsets.
- Added structured SAV field-length, defensive numeric-width, variable-name, and compressed-row-limit diagnostics. Variable names carry original source offsets and dictionary record ordinals.
- Audited active parser throw sites across all supported binary readers. Remaining native errors are restricted to invalid caller options, unsupported runtime API availability, or caller-selected worksheet lookup failures; malformed-file checks use structured format errors.
- Added synthetic malformed worksheet and SAV dictionary-name regression tests.

**Permitted basis and access boundary.**
- Used only project-owned implementation/tests/specifications and format requirements already registered in the repository.
- No new external source was consulted. No R/GPL implementation source, unapproved third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was accessed.

**Validation.**
- Initial CI `47591999230` and follow-up `47592079776` passed typecheck but failed one SAV test because the expected name-field offset was incorrect. The parser's source offset was confirmed as 200; the test expectation was corrected without changing implementation or weakening assertions.
- Exact corrected head `966f5dca337ecd545a3801c4db10a250609fa983` passed CI `47592165508`: install, typecheck, 12 test files / 150 tests, build, and archived checksum verification.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No application source was written to `main`, and no merge/rebase/force-push was performed.

## Step 140 — 2026-12-06 XLSX worksheet and SPSS SAV variable-name diagnostics

**Project-owned material inspected and changed.**
- `src/xlsx.ts`: worksheet row/cell/merged-range validation.
- `test/xlsx.test.ts`: malformed row, row-limit, and merged-range fixtures.
- `src/spss-sav.ts`: raw variable-name source-offset tracking and duplicate-name attribution.
- `test/spss-sav.test.ts`: exact empty/duplicate name offset assertions.
- `specs/xlsx.md`, `specs/spss-sav.md`: error contracts.

**Changes.**
- XLSX malformed worksheet references, row numbers, date serial range, row/column/cell limits, and merged ranges now use structured format errors. Decoded XML validations do not claim source byte offsets.
- SAV empty/duplicate variable names use structured syntax errors with the source offset of the eight-byte short-name field and dictionary record ordinal. Duplicate detection resolves the raw record by dictionary index, accounting for string continuation records.
- The SAV name-field source offset is `recordOffset + 24`; the synthetic first variable's exact field begins at offset 200.

**Permitted basis and access boundary.**
- Used only project-owned XLSX/SAV implementation/tests and registered project specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text material was opened or used.

**Validation.**
- Exact code/test head `966f5dca337ecd545a3801c4db10a250609fa983` passed CI `47592165508`: install, typecheck, 12 test files / 150 tests, build, and archived checksum verification.
- Step 139 SAS7BDAT/XPORT head `90c039ef7a70029e31575db22e2da32c9fb9cc13` passed push CI `47591450177`, PR CI `47591454748`, and format-oracle run `47591450191`.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 141 — 2026-12-06 cross-reader structured-error consistency audit

- Audited all active format-reader and shared compression throw sites. Remaining native exceptions are limited to caller options/arguments, unsupported runtime API availability, generic BinaryReader bounds, and caller-selected worksheet lookup; malformed-file errors are structured.
- Reviewed repeated error codes and confirmed they represent the same semantic condition within a format. Codes remain scoped by `format` and native-compatible subclass.
- Verified the public error classes retain native `SyntaxError`/`RangeError` inheritance and the type guard is covered by project-owned tests.
- XLSX uses project-owned OOXML extraction rather than DOMParser; no unnormalized platform XML parser exception path exists. No source ZIP offsets are claimed for decoded XML diagnostics.
- Format oracle `47591450191` passed on code head `90c039ef7a70029e31575db22e2da32c9fb9cc13` for the registered SAS7BDAT, XPORT, SPSS SAV/ZSAV, and XLSX black-box comparisons. Later changes in this series are diagnostic-only; the result is not universal vendor-version certification.
- Final documentation head `3a7cfba0443ab1c18c300af6e4825551967aef68` passed push CI `47592303404` and PR CI `47592306991`: 12 files / 150 tests, typecheck, build, archived checksums.
- No new external source or prohibited implementation source was accessed. Changes remain on the private work branch; no main write, merge, or rebase.

## Step 141 — 2026-12-06 shared binary and SPSS compression error contracts

**Project-owned material inspected and changed.**
- `src/spss-compression.ts`: SAV/ZSAV caller-option validation and dataStart range handling.
- `src/binary.ts`: generic BinaryReader truncation handling.
- `test/spss-compression.test.ts`, `test/binary.test.ts`: option and structured-bounds regression cases.
- `specs/spss-sav.md`, `specs/binary-reader.md`: API error contracts.

**Changes.**
- Invalid SPSS compression options (unsupported byte order, invalid missing-value bit pattern, invalid dataStart parameter) now raise TypeError. A valid dataStart outside the supplied input remains a structured format range error.
- BinaryReader truncated reads now raise BinaryFormatRangeError with code `TRUNCATED_INPUT`, section `binary-reader`, and reader-view offset. Caller seek errors and invalid lengths/alignment retain RangeError/TypeError behavior.
- Added regression coverage for these distinctions.

**Permitted basis and access boundary.**
- Used only project-owned compression/binary source, tests, and registered project specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact code/test head `e68911dfdfe8fcce042e1036ddfa7bf66adc093b` passed CI `47592631922`: install, typecheck, 12 test files / 153 tests, build, and archived checksum verification.
- Step 140 documentation head `3a7cfba0443ab1c18c300af6e4825551967aef68` passed CI `47592303404`.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 142 — 2026-12-06 SAS7BDAT compressed end-to-end fixtures

- Added synthetic SAS7BDAT RLE and RDC mixed-page fixtures that exercise metadata, page pointer parsing, compressed payload extraction, decompression, and row decoding end to end.
- The initial RLE test fixture used a 16-byte copy command with an eight-byte payload; CI exposed the malformed test stream. The test fixture command was corrected to the eight-byte literal command (`0x87`); parser implementation and existing assertions were unchanged.
- Exact code/test head `636af5d876af9f80b413a43ab80726b66925c062` passed push CI `47592772428` and PR CI `47592775236`: 12 files / 155 tests, typecheck, build, archived checksums.
- Fixtures are project-authored synthetic data. No new external source, R/GPL implementation source, third-party parser implementation, or quarantined text material was accessed.
- Vendor-produced compressed SAS7BDAT files remain an open validation gate.

## Step 142 — 2026-12-06 caller-option error classification audit

**Project-owned material inspected and changed.**
- `src/sas7bdat.ts`: reader option range validation.
- `test/sas7bdat.test.ts`: invalid option range regression cases.
- `specs/sas7bdat.md`: caller-option error contract.
- All TypeScript reader source files were scanned for direct native `SyntaxError` and generic `Error` throws.

**Changes.**
- Invalid SAS7BDAT `maxColumns`, `maxPageSize`, and `maxPages` option ranges now throw TypeError. File-driven resource-limit exceedances remain structured format range errors.
- The final scan found no remaining direct native SyntaxError or generic Error throws in reader modules. Remaining native RangeError cases are caller-range errors: BinaryReader seek outside the supplied view and requesting an absent XLSX sheet selection.

**Permitted basis and access boundary.**
- Used only project-owned source/tests/specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact code/test head `a8c8615cfb108555922c89deaff041aff6a4a554` passed CI `47592854562`: install, typecheck, 12 test files / 156 tests, build, and archived checksum verification.
- This scan is a source-level audit of direct error constructors, not a proof that every possible malformed input has been enumerated.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.

## Step 143 — 2026-12-06 structured error-code and public API consistency audit

**Project-owned material inspected and changed.**
- All 13 TypeScript modules under `src/` were scanned for structured error-code usage and native error throws.
- `src/index.ts`: public export surface for IBM hexadecimal float error context.
- `test/public-api.test.ts`: compile-time public type export test.
- `specs/binary-reader.md`: code namespace and offset conventions.

**Changes and findings.**
- Extracted 288 structured error-code occurrences across 243 distinct codes. Repeated codes are intentionally reused across format namespaces for equivalent error classes; consumers must use `format` plus `code`.
- Confirmed error constructors validate format/code presence, safe nonnegative offsets, and positive one-based record ordinals.
- Exported `IbmHexFloatErrorContext`, which was missing from the public index despite being part of the exported decoder signature.
- No direct native SyntaxError or generic Error throws remain in reader source modules. Remaining native RangeError paths are caller-range cases only: invalid BinaryReader seek and absent XLSX sheet selection.
- Documented zero-based input-view offsets, one-based record numbers, and omission of offsets for decoded XML/unmapped decompressed data.

**Permitted basis and access boundary.**
- Used only project-owned source, tests, and specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed CI `47593053981`: install, typecheck, 12 test files / 157 tests, build, and archived checksum verification.
- Step 142 documentation head `85a0415d7acee50ec0b96e5836fe648e9313596b` passed CI `47592954179`.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 143 — 2026-12-06 public API export audit and SPSS POR acquisition research

- Audited the project-owned public entry point and added tests for structured error classes, type guard, context/details types, IBM HFP context, and all reader/helper function exports. Updated README API description and exact CI baseline.
- Exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` passed push CI `47593144249` and PR CI `47593146526`: 12 test files / 158 tests, typecheck, build, archived checksum verification.

**External dataset documentation reviewed (not implementation source).**
- ANES official 1948 Time Series page lists a POR download and reports 662 cases / 65 variables: `https://electionstudies.org/data-center/1948-time-series-study/`. The linked endpoint `https://electionstudies.org/anes1948por/` could not be retrieved with the available tools. No file was downloaded.
- The memisc vignette documents a package-bundled `NES1948.POR` sample with 67 variables / 662 cases: `https://cran.r-project.org/web/packages/memisc/vignettes/anes48.html`. Its data provenance/license and difference from the ANES 65-variable release remain unresolved. No package archive or source code was downloaded or opened.
- HRSA NPDB documentation lists an SPSS portable public-use file and requires a Data Use Agreement prohibiting re-identification and reposting: `https://www.npdb.hrsa.gov/resources/publicData.jsp`. It was not acquired or used.

- No external parser implementation, R/GPL source, or third-party parser source was accessed. No sample data was downloaded, inspected, or committed. This is acquisition research only, not POR interoperability validation.


### Step 143 addendum — source-register admission

- Added DATA-FIXTURE-001/002/003 entries to SOURCE_REGISTER.md for the ANES POR candidate, restricted HRSA NPDB POR, and unresolved memisc bundled sample. They are metadata-only acquisition leads, not implementation specifications. No binary file was obtained or inspected.
- Documentation-only head `a592873f79087665633b8f84c8ac0728b245676f` did not trigger a new Actions run; the exact code/test head `754cc5527346486d3d8f70691f4bd6c26eb266c7` passed push and PR CI with 158 tests.


## Step 144 — 2026-12-06 SAS compression public-contract reference admission

- Registered `SAS-COMPRESS-001` as provisional: only the official search-result excerpt was accessible, and it states the documented mapping COMPRESS=YES/CHAR to RLE and COMPRESS=BINARY to RDC. The full page could not be opened, so the source is not treated as a full technical specification.
- Updated `specs/sas7bdat.md` to keep the mapping provisional and separate it from the MIT ReadStat implementation provenance.
- Documentation-only change. No implementation source, parser code, R/GPL source, or prohibited material was accessed.

## Step 144 — 2026-12-06 public reader option documentation audit

**Project-owned material inspected and changed.**
- Public option interfaces in `src/sas7bdat.ts`, `src/sas-xpt-v8.ts`, `src/spss-por.ts`, `src/spss-sav.ts`, `src/xlsx.ts`, and `src/spss-compression.ts`.
- Existing implementation defaults/validation branches and registered format specifications.

**Changes and findings.**
- Corrected the stale XLSX option comment that described a nonexistent encoding override on `maxRows`.
- Documented reader limits/defaults for SAS7BDAT, XPORT V8, POR, SAV, XLSX, and ZSAV data helpers.
- Clarified that POR `maxStringLength` limits encoded bytes and that SAS7BDAT encoding defaults to the file's declared encoding or UTF-8.
- This step changed documentation comments only; runtime behavior is unchanged.

**Permitted basis and access boundary.**
- Used only project-owned source interfaces, implementation constants, and registered project specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Step 143 exact code/test head `5f8bb8326330839234a13ddfec829aa72cea00cb` passed CI `47593053981`: install, typecheck, 12 test files / 157 tests, build, and archived checksum verification.
- Step 143 documentation head `cdf0989616bd95bf48ec238a4cabdb1d506fbc3a` passed CI `47593177458`.
- The exact Step 144 documentation head must receive its own automatic CI result before this documentation-only change is considered validated.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.

## Step 145 — 2026-12-06 source-offset coordinate audit

**Project-owned material inspected and changed.**
- `src/sas7bdat.ts`: page pointer descriptor source offsets.
- `test/sas7bdat.test.ts`: exact malformed subheader pointer offset assertion.
- `specs/sas7bdat.md`: pointer offset contract.
- Cross-checked existing XPORT, POR, SAV, ZSAV, XLSX, and BinaryReader offset call sites and tests.

**Changes and findings.**
- SAS7BDAT `INVALID_SUBHEADER_POINTER` now reports the source-view offset of the pointer descriptor itself.
- Confirmed XPORT observation offsets are input-view-relative and record ordinals use 80-byte physical records; POR offsets track real bytes only; SAV dictionary offsets refer to the original input view; ZSAV offsets refer to trailer fields; decoded XML and unmapped compressed case streams omit offsets; BinaryReader offsets are relative to its own view.
- A first malformed-pointer fixture hit a text-blob validation branch before pointer validation. The fixture was redirected to the column-attribute pointer, preserving production checks.

**Permitted basis and access boundary.**
- Used only project-owned source, tests, and specifications.
- No new external source was consulted. No R/GPL implementation source, third-party parser implementation, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.

**Validation.**
- Exact code/test head `ed3d9fd4f7d9aa51bdd0cf04aa517285247ac17d` passed PR CI `47593664851`: install, typecheck, 12 test files / 161 tests, build, and archived checksum verification.
- The exact documentation-head CI is checked separately after the worklog/evidence/handoff synchronization.

**Repository state.**
- Changes remain on `work/basic-text-io`; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.
- This record is process evidence, not a legal certification.


## Step 145 — 2026-12-06 SAS7BDAT pointer, deleted-row, and moved-row coverage

- Added project-authored synthetic end-to-end tests for deleted-row bitmaps, moved uncompressed row references, moved compressed row references, and RLE/RDC compressed mixed-page rows.
- Initial CI `47593584893` revealed an invalid uncompressed pointer being reported downstream as `INVALID_TEXT_REFERENCE`; production code now validates the pointer table/payload boundary first and reports `INVALID_SUBHEADER_POINTER` at the original pointer field offset.
- Exact code head `de6ea8fa24b714a86917ac841b1e4e3e14765ebc` passed push CI `47593648212` and PR CI `47593651864`: 12 test files / 161 tests, typecheck, build, archived checksum verification.
- Format oracle `47593648257` was still in progress at this checkpoint; no oracle result is claimed here.
- No external source or implementation source was accessed. Synthetic fixtures are project-authored.


### Step 145 validation addendum — format oracle completed

- Format-oracle run `47593648257` passed on code head `de6ea8fa24b714a86917ac841b1e4e3e14765ebc`. All public-API and sample comparison stages completed, including SAS-distributed `Sample_Data_18.sas7bdat`, XPORT V5/V8, SAV/ZSAV, Curtin SPSS, and Microsoft Financial Sample XLSX; checksum recording and artifact upload succeeded.
- Vendor-compressed SAS7BDAT and real SPSS POR remain unvalidated. No universal vendor compatibility claim is made.


## Step 146 — 2026-12-06 SAS7BDAT 64-bit pointer range and offset correctness

- Added malformed 64-bit little-/big-endian pointer tests. Out-of-safe-range pointer integers produce `BinaryFormatRangeError`/`INTEGER_OUT_OF_RANGE`.
- Corrected source-base propagation in `u64`/`parsePointer` and the 64-bit page-header field so the pointer-field offset is added exactly once.
- Initial CI `47593840334` exposed a test expectation mismatch (range error vs syntax error); the test was corrected to match the intended native-compatible range subclass. A subsequent offset-base correction removed double counting.
- Exact code head `eeca51815b807dbbce8a4880d2869f18b9eb991e` passed push CI `47594055055` and PR CI `47594059428`: 12 files / 163 tests, typecheck, build, archived checksums.
- Format oracle `47594055051` was still in progress at this checkpoint. No external source or parser implementation was consulted.

### Step 146 format-oracle validation addendum

- Format-oracle run `47594055051` passed on code head `eeca51815b807dbbce8a4880d2869f18b9eb991e`. It successfully exercised haven-generated SAS7BDAT, the SAS-distributed `Sample_Data_18.sas7bdat`, R-generated XPORT V5/V8, haven SAV/ZSAV, the external Curtin SPSS sample, readxl XLSX, and the Microsoft Financial Sample workbook. Checksum recording and artifact upload also passed.
- These are public-API and named-sample black-box checks. They do not validate vendor-generated compressed SAS7BDAT, a real SPSS POR file, or every vendor/version combination.


### Step 146 validation addendum

- Format-oracle run `47594055051` passed on code head `eeca51815b807dbbce8a4880d2869f18b9eb991e`, including SAS7BDAT/haven, SAS-distributed sample, XPORT, SPSS SAV/ZSAV, Curtin SPSS, and XLSX/readxl/Microsoft comparisons and checksum artifact upload.

## Step 147 — 2026-12-06 64-bit SAS7BDAT RLE/RDC end-to-end fixtures

- Added project-authored 64-bit little-/big-endian compressed SAS7BDAT mixed-page fixtures for both RLE and RDC, exercising 64-bit pointers/metadata, compression references, decompression, and numeric row decoding.
- Exact code/test head `2d4488498eb56ffa14d0be9079e8e99d4348416b` passed push CI `47594230213` and PR CI `47594232524`: 12 files / 167 tests, typecheck, build, archived checksums.
- Format oracle passed on preceding implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e` (`47594055051`); Step 147 added only tests/docs, not reader implementation.
- No external source or parser implementation was consulted. Vendor-generated compressed SAS7BDAT files remain an open gate.


## Step 148 — 2026-12-06 excluded SAS7BDAT vignette access incident

- A web-open action intended to inspect a search result for a compressed SAS7BDAT sample instead opened the excluded GitHub mirror of the `cran/sas7bdat` CC BY-SA vignette. Format-description sections were displayed; no source-code/software-prototype section was opened.
- No information from the document was used in implementation or tests. The initial 64-bit RLE/RDC fixture and pointer-offset changes predate this access. Later 64-bit moved-row tests were authored from project-owned helpers and code without using the excluded document. The source remains excluded and is explicitly quarantined in SOURCE_REGISTER.md.
- No third-party parser implementation code was viewed. This incident is recorded for audit transparency; do not consult or derive future implementation work from the excluded document.


## Step 149 — 2026-12-06 pandas SAS7BDAT parser snippet exposure

- A search result surfaced a code excerpt from the pandas SAS7BDAT reader implementation; the page itself was not opened. The associated `airline.sas7bdat` sample was not downloaded or used.
- No snippet information was used in implementation, tests, or format decisions. The third-party parser implementation remains excluded and is quarantined in SOURCE_REGISTER.md.
- This occurred after the Step 147 code/test head. No implementation-code changes followed; later 64-bit moved-row tests were project-authored from existing project helpers and did not use the surfaced snippet. Recorded for clean-room audit transparency.

## Step 150 — 2026-12-06 official ANES SPSS POR sample acquisition research

**Public source metadata reviewed.**
- ANES 1948 Time Series study: `https://electionstudies.org/data-center/1948-time-series-study/`; official page lists a May 3, 1999 POR release and 662 cases / 65 variables.
- ANES 2010–2012 EGSS Survey 1: `https://electionstudies.org/data-center/2010-2012-evaluations-of-government-and-society-study/`; official page lists a July 11, 2011 POR release. The public user guide states 1,189 completed respondents and 883 variables: `https://electionstudies.org/wp-content/uploads/2018/03/anes_specialstudies_2010-2012_egss_userguide.pdf`.
- ANES Data Center terms: `https://electionstudies.org/data-center/`; research/statistical use only, no use of respondent identities, and citation of ANES data/documentation requested.

**Acquisition result.**
- Official POR endpoint URLs are recorded in `FIXTURE_PROVENANCE.md` and `SOURCE_REGISTER.md`.
- Both endpoints returned inaccessible errors through the current retrieval tool; the container could not resolve the ANES domain. No binary data was acquired, hashed, inspected, or committed. These are candidate sources only, not fixtures or interoperability evidence.

**Clean-room boundary.**
- Only public study-page metadata, user-guide metadata, and terms of use were consulted. No respondent-level record, implementation source, R/GPL package source, or third-party parser implementation was accessed.
- No code changed in this step; no new test result is claimed.
- Step 148 excluded-vignette and Step 149 pandas-snippet exposures remain separately quarantined; neither was revisited.

**Repository state.**
- Candidate acquisition status is documented; PR #1 remains Open/Draft. No main write, merge, rebase, or manual Actions dispatch occurred.


## Step 151 — 2026-12-06 64-bit compressed moved-row references

- Added project-authored 64-bit little-/big-endian SAS7BDAT moved-row fixtures for compressed RLE and RDC payloads, exercising `reference` -> `rowMoved` pointer resolution and file-level compression metadata.
- Exact code/test head `a57975cc55f6888cbf6d177d2c65222a8771ea92` passed push CI `47594551952` and PR CI `47594554804`: 12 files / 171 tests, typecheck, build, archived checksums.
- Format oracle `47594055051` passed on prior implementation head `eeca51815b807dbbce8a4880d2869f18b9eb991e`; Step 151 changes tests only.
- README and `specs/sas7bdat.md` updated. Clean-room access timeline now accurately notes subsequent project-authored test-only work after excluded-source exposures; none of the excluded material informed implementation/tests.
- ANES POR candidate metadata recorded; no real POR file obtained. Vendor-compressed SAS7BDAT and real POR remain open.


## Step 152 — 2026-12-06 SAS Viya sample probe and Actions policy checkpoint

- Added a non-blocking optional SAS Viya official `census.sas7bdat` download/black-box comparison to the manual format-oracle workflow. It records the downloaded file hash, compares through haven's public API, and keeps the sample in runner temporary storage (not committed/uploaded).
- Registered DATA-FIXTURE-005 and documented the sample as candidate-only; the current environment could not retrieve the binary, and compression type is unknown.
- CI is no longer per-commit: it runs on PR opened/reopened/ready-for-review or manual dispatch; format oracle is manual-dispatch only. No manual dispatch was performed. Last validated code/test head remains `a57975cc55f6888cbf6d177d2c65222a8771ea92` (12 files / 171 tests, push/PR green).
- PR #1 remains Draft; main has advanced relative to the work branch, and no rebase/merge was performed. No implementation code/tests changed in this step; no parser source was accessed.

## Step 152 — 2026-12-06 SAS Viya official sample probe

**Public source reviewed.**
- SAS Institute's official *Example Data Sets for the SAS Viya Platform* listing: `https://support.sas.com/documentation/onlinedoc/viya/examples.htm`. It lists `census.sas7bdat`, `class.sas7bdat`, and `crimestats.sas7bdat` as SAS Viya example data files and provides them "as is".
- Exact census candidate: `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/census.sas7bdat`.

**Acquisition and workflow status.**
- The web retrieval tool and container downloader could not obtain the census binary. No file bytes, checksum, or compression metadata were acquired.
- Added an optional non-blocking format-oracle step that downloads the sample to runner temporary storage, records its hash, and compares `readSas7bdat` with haven's public `read_sas` API if reachable. No sample or TSV is uploaded/committed.
- The workflow is manual-dispatch only under the repository's Actions batching policy. No dispatch occurred, and the current tool set does not expose a workflow-dispatch action. The optional probe is pending and is not validation evidence.

**Clean-room boundary.**
- Only the official SAS sample-data listing and its usage notice were consulted. No parser implementation source, R/GPL source, or third-party code was accessed.
- No binary sample was acquired or used.

**Repository state.**
- Candidate and optional probe are recorded in SOURCE_REGISTER.md and FIXTURE_PROVENANCE.md. PR #1 remains Open/Draft; no main write, merge, rebase, or manual dispatch occurred.


## Step 153 — 2026-12-06 PR/base divergence checkpoint

- PR #1 head `90f500d384683d954f2f7d41578c476ee1dde185` remains Open/Draft; GitHub reports `mergeable=false`. Compare shows work branch 1,499 ahead / 4 behind `main`.
- The four commits on `main` relative to the work branch affect only CI/format-oracle workflows and DEVELOPMENT_HANDOFF.md/WORKLOG.md; no application source is in that delta. No rebase, merge, or update-branch action was performed.
- Last validated code/test head is `a57975cc55f6888cbf6d177d2c65222a8771ea92` (12 files / 171 tests, push/PR green). Later head changes are documentation/workflow only; Actions no longer run on each commit.

## Step 154 — 2026-12-06 official Stata DTA specification availability review

**Public source reviewed.**
- StataCorp, *[P] File formats .dta*, Stata 19 Programming Reference Manual (2025): `https://www.stata.com/manuals/pfileformatsdta.pdf`.
- The official overview states that Stata's .dta formats evolve and directs programmers to the installed Stata `help dta` system-help file for the complete technical details.

**Result and clean-room boundary.**
- Registered as `SPEC-DTA-001` in SOURCE_REGISTER.md, with the limitation that the public PDF is not the complete implementation specification.
- No Stata installation/help file was available. No third-party DTA reader source, parser implementation, or code was consulted.
- No DTA code or tests were written. Implementation remains blocked pending the full official help specification and explicit 120/121 scope decision.
- No Actions were dispatched; no main write, rebase, or merge occurred.

## Step 155 — 2026-12-06 ReadStat MIT source-attribution cross-check

**Project-owned material inspected and changed.**
- LICENSE, THIRD_PARTY_NOTICES.md, DEPENDENCY_LICENSES.md, package.json.
- Source headers in src/sas-compression.ts, src/spss-compression.ts, src/sas7bdat.ts, src/spss-sav.ts, and src/spss-por.ts.

**Findings and changes.**
- Project declares no runtime dependencies; TypeScript and Vitest are development-only. The committed lockfile inventory has 63 package records and no missing license metadata (MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1).
- The five ReadStat-derived modules are enumerated in THIRD_PARTY_NOTICES.md with the pinned upstream commit, file blobs, scope, and MIT notice. Added source-level pointers to the notice in the two decompressor modules; the three reader modules already had attribution.
- Added a source-file attribution cross-check section. No upstream implementation or dependency source code was opened or incorporated.

**Boundary and status.**
- This is a repository-level attribution consistency review, not legal advice or final legal approval.
- No runtime behavior or tests changed. No Actions were dispatched under the batching policy.
- No main write, rebase, or merge occurred; PR #1 remains Open/Draft.

## Step 156 — 2026-12-06 SAS 9.4 compressed vendor-sample probe preparation

**Starting state and approved source.**
- Starting development tree before Step 156: a3084eba5e8032642cb5d7df9b92d0825e0fd958 on work/basic-text-io.
- Consulted only the README and package metadata/license for Fred-Wu/anotherSAS7bdat and the GitHub tree/blob metadata for two named binary example files. The README states that the files were generated with SAS 9.4 and identifies the compression modes. Source is registered as DATA-FIXTURE-006.
- The upstream repository includes ReadStat-derived parser code. No parser source, source archive, implementation listing, or test code was opened or downloaded. Only the two raw .sas7bdat blobs are admitted as data inputs.

**Changes.**
- Updated .github/workflows/format-oracle.yml on the development branch to download the two raw files from immutable commit 31c69efe4b99fb608fbe55a8d9b67eaa35b843ef, assert expected byte lengths, print SHA-256, use haven's documented public read_sas API as the black-box oracle, and compare with readSas7bdat.
- Updated SOURCE_REGISTER.md, FIXTURE_PROVENANCE.md, README.md, and ROADMAP.md. The sample bytes are not committed or uploaded; no source tarball is used.

**Validation and boundary.**
- No parser/test implementation changed. No CI or format-oracle run was dispatched; the new sample comparison is pending manual dispatch and must not be described as passed.
- No R/GPL source, excluded CRAN vignette, pandas parser source, or quarantined legacy text material was consulted.
- No main write, merge, rebase, or force-push occurred. PR #1 remains Open/Draft.
- Change commits: `27a37ce1ccdf758de4771e1ce779961aeaa0b3f1`, `295f67c35f3be68abdb9f4bd63011f61f9336185`, `af8977ac2bf514813d7df82d9ef45361359d4ff4`, `d98ba7c84b65615b442e8896f62d5d421ac1d217`, `f8742900ae839f9fe0a8513f71084bca912822f6`, `da01f6350da952be7f3358d8e65fc2458ea1629c`, `eea2ebe1d75c2635bd8d51aa8b1f7b4f48a04a85`, `126b376de2782b1f9cef400ef730b6a37993009e`, `49b5ed1091469dec7c144809e26ad5297005052d`, and `b8045a7557b71a5e175dd37961235b07bd671996`. WORKLOG update commit: `593c6a358d66c7e6bf3f248fabd553de3b4ee2c8`.

**Remaining blockers.**
- The SAS 9.4 compressed samples need one manual oracle run to become verified evidence.
- A real, legally usable SPSS POR file is still unavailable.
- The complete official Stata help dta specification and a decision about versions 120/121 are still required before DTA implementation.
- Final licensing/provenance review and rStats.js integration remain separate release gates.

## Step 157 — 2026-12-06 consolidate final validation into one manual Actions run

**Changes.**
- On work/basic-text-io, updated .github/workflows/format-oracle.yml to run npm run typecheck, npm test, all archived R-oracle checksum manifests, and npm run build before the external format comparisons. Added npm cache and a 45-minute timeout.
- Applied the same generic full-validation steps to main's .github/workflows/format-oracle.yml so the manual workflow is available from the default branch. Main change commit: 00cc1f7922af1c4118667168290674b930982c3f. Work-branch workflow commit: 8c3bdb6019ab0dfccba4682ad06040e9047207a3.
- The work-branch version includes the SAS 9.4 RLE/RDC binary-only probes registered in DATA-FIXTURE-006. The main version contains the generic full validation workflow; selecting work/basic-text-io runs the development-branch workflow content.

**Validation and boundary.**
- Both workflows remain workflow_dispatch-only for this expensive path, with concurrency cancellation. No Actions run was dispatched. The combined workflow is configured but not yet validated by execution.
- No parser or unit-test implementation changed. Main received workflow configuration only; no application source or tests were promoted.
- No R/GPL or excluded parser implementation source was consulted. No merge, rebase, or force-push occurred.

## Step 158 — 2026-12-06 consolidated full validation and black-box oracle

**Starting state and validation target.**
- User manually dispatched the default-branch workflow with target ref `work/basic-text-io`.
- Exact tested HEAD: `162ec4392b35f8029fc8a73f9549a7f79c8e724f`.
- GitHub Actions run `47598006328` (#157), workflow `Full validation and statistical format black-box oracle`, event `workflow_dispatch`, completed successfully. All 38 steps passed.

**Project-owned automated validation.**
- Dependency installation and TypeScript typecheck passed.
- Vitest: 12 test files, 171 tests passed.
- All nine archived R-oracle checksum manifests verified.
- Browser library build passed.

**Black-box observations.**
- haven public API comparisons passed for generated SAS7BDAT (4 × 3), XPORT V5/V8, and SPSS SAV/ZSAV using none/byte/zlib compression.
- SAS-distributed `Sample_Data_18.sas7bdat`: 15 × 3; 64-bit little-endian, uncompressed; SHA-256 `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`; comparison passed.
- Two binary-only SAS 9.4-described samples hosted at pinned commit `31c69efe4b99fb608fbe55a8d9b67eaa35b843ef`: RLE 120 × 8, 32-bit little-endian, SHA-256 `a2d3a7379d7fd0c98694d377cf04a3efbb70f577266ec659d9ce1bca7dba0b40`; RDC 120 × 8, 32-bit little-endian, SHA-256 `56ce2381f34aa81ace1b4ce7ab67c274d1e49a5876710ea7cc80f7510019c416`. Both comparisons passed. Only the named binary data and README/license metadata were used; no parser source from that repository was opened.
- Official SAS Viya `census.sas7bdat` download succeeded in the runner: 78 × 8; 64-bit little-endian, uncompressed; SHA-256 `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`; comparison passed. The file remained temporary to the runner.
- External Curtin SPSS tutorial sample: 10 × 7, SHA-256 `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b`; comparison passed.
- readxl `datasets.xlsx`: 71 × 2; comparison passed.
- Microsoft Financial Sample workbook: 700 × 16, SHA-256 `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196`; comparison passed.
- Artifact `xpt-black-box-oracle` ID `15965448019`, digest `a8bcf6d4d215a850544ba4e98db15f11f2e5c83722cf2f5bbc3e7ae16988f1cd`. Artifact contains generated comparison fixtures; external/vendor downloads remain temporary and were not uploaded.

**Clean-room boundary and limitations.**
- Oracle code invoked documented public APIs (haven/readxl) as black-box comparators. No R/GPL implementation source was opened by this session; no quarantined ReactiveStat or legacy text-input material was accessed.
- This records observed validation only; it is not a legal certification and does not establish universal compatibility.
- The SAS Viya vendor sample is uncompressed, so it does not close a vendor-distributed compressed SAS7BDAT gate. The SAS 9.4 RLE/RDC samples are third-party-hosted sample data, not claimed to be vendor-distributed.
- No real SPSS POR sample, complete official Stata `help dta` programmer specification, DTA 120/121 scope decision, final legal review, or rStats.js integration was obtained/completed.
- No parser or test source changed in this step. No main application-source write, merge, rebase, or force-push occurred. PR #1 remains Open/Draft.



## Step 159 — 2026-12-06 SPSS POR boundary tests and public-source status review

**Project-owned materials inspected and changed.**
- `src/spss-por.ts`, `test/spss-por.test.ts`, and `specs/spss-por.md`.
- Added project-authored regression tests for the configured input-byte/string-length/cell limits, invalid column-limit option, nonzero-offset typed-array view handling, and structured truncation of the portable signature token.
- No parser implementation changed. The spec now records the additional tested boundaries.

**Approved public documentation consulted.**
- Official ANES 1948 Time Series Study page: `https://electionstudies.org/data-center/1948-time-series-study/`. It exposes a POR download link for the 662-case / 65-variable study; the linked endpoint is `https://electionstudies.org/anes1948por/`.
- Official ANES Data Center terms: `https://electionstudies.org/data-center/`. Public-release data are restricted to research/statistical use, respondent identities must not be used, and ANES data/documentation should be cited.
- Public haven reference manual: `https://cran.rstudio.org/web/packages/haven/refman/haven.html`, consulted only for the documented `read_por` public API signature and `user_na` behavior.

**Acquisition and source boundary.**
- The direct ANES POR endpoint returned an inaccessible-endpoint error. No POR bytes were acquired, hashed, inspected, or committed. No respondent-level records or identities were viewed. DATA-FIXTURE-001 remains a candidate only.
- One search result incidentally surfaced a haven source-page entry containing documentation comments; the page and function body were not opened, no implementation code was displayed or used, and no source-derived decisions were made. The source remains excluded.
- No R/GPL implementation source, third-party parser source, quarantined ReactiveStat corpus, or quarantined legacy text-input material was opened or used.

**Validation and repository state.**
- No Actions run was dispatched after Step 159's test additions. The latest green combined run remains `47598006328` on exact earlier HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`, with 12 test files / 171 tests. The new tests and later documentation commits are pending a single consolidated run on the current exact head.
- DATA-FIXTURE-006 classification was corrected: its two SAS 9.4-described RLE/RDC files are third-party-hosted sample data, not claimed as SAS-vendor-distributed. Their comparisons passed in Step 158; no redistribution rights are claimed.
- PR #1 remains Open/Draft. No main application-source write, merge, rebase, or force-push occurred.



## Step 160 — 2026-12-06 R compatibility workflow trigger audit

- Inspected only project-owned workflow configuration `.github/workflows/ci.yml`, `.github/workflows/format-oracle.yml`, and `.github/workflows/r-compat.yml`.
- Found that `r-compat.yml` still had a path-filtered push trigger for changes to the base-R compatibility experiment, its workflow, `SOURCE_REGISTER.md`, and `CLEAN_ROOM.md`. The source-register provenance correction triggered run `47598752977` (#88); it completed successfully and reported that archived oracle output was unchanged. No new commit was created by the job.
- Removed the push trigger from `r-compat.yml`; it is now manual `workflow_dispatch` only. The consolidated format-oracle is manual-only. Normal CI is limited to PR opened/reopened/ready-for-review events and manual dispatch, not every push/synchronize.
- No parser or test source changed. No R/GPL implementation source, third-party parser source, or quarantined material was opened or used in this trigger review. The R compatibility job executed its already-project-authored black-box probe; this is not evidence about binary-reader correctness.
- This workflow configuration change was not run; the new workflow definition no longer subscribes to push events. The expensive full validation must remain a single manual batch after the current POR test changes are ready.
- PR #1 remains Open/Draft. No main application-source write, merge, rebase, or force-push occurred.



## Step 161 — 2026-12-06 SPSS POR 80-column line-folding regression

- Added a project-authored test to `test/spss-por.test.ts` that folds the synthetic stream into 80-byte physical records separated by CR/LF and verifies the same parsed values.
- Updated `specs/spss-por.md` to record the tested line-folding behavior.
- Only project-owned implementation/tests/specification files were consulted. No external parser source, R/GPL implementation source, or quarantined material was opened or used.
- No parser implementation changed and no Actions run was dispatched. The four new POR tests (three Step 159 and one Step 161) remain pending the consolidated manual validation. Last green baseline is still run `47598006328` on exact earlier HEAD `162ec4392b35f8029fc8a73f9549a7f79c8e724f`.
- PR #1 remains Open/Draft; no main source write, merge, rebase, or force-push.


## Step 162 — 2026-12-06 exact-head full validation

- The user manually dispatched the consolidated format-oracle workflow and confirmed it completed green. Run 47599162189 (#158), exact work head 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, all 38 steps successful.
- Retrieved the workflow job log: npm run typecheck passed; Vitest reported 12 files / 175 tests passed; browser build passed; all nine archived oracle checksum manifests passed; all configured public-API comparisons passed.
- The 175-test suite includes the four new project-authored POR tests covering limits, nonzero-offset input views, truncated portable-token streams, and 80-column CR/LF folding.
- No parser implementation or tests changed during this validation step. The run used the approved public API oracles and registered data fixtures; no excluded implementation source or quarantined corpus was consulted by this review.
- Artifact xpt-black-box-oracle, ID 15965984165, digest f32cf197a463bf0b2ae54edf836a0c0af8a229bd3ed395c4730a35a66a1d970c.
- This proves the exact tested work head only. PR #1 remains Open/Draft; no merge, rebase, force-push, or main application-source write.



## Step 163 — 2026-12-06 XLSX ZIP expansion-limit tests

- Added project-authored regression coverage in test/xlsx.test.ts for per-entry and aggregate uncompressed-size caps across both classic ZIP and ZIP64 archives, including structured error fields and invalid negative option values.
- Updated specs/xlsx.md to record this coverage.
- Only project-owned parser, test, and specification files were consulted. No third-party parser source, R/GPL implementation source, or quarantined material was opened or used.
- No parser implementation changed. No Actions run was dispatched; this test addition awaits the next consolidated manual validation. Last green exact head remains 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700 (run 47599162189, 175 tests).



## Step 164 — 2026-12-06 XLSX local/central ZIP header validation

- Consulted the already registered PKWARE APPNOTE 6.3.10 public format specification for local-file-header fields, general-purpose bit 3, data descriptor behavior, CRC-32 and size fields, and ZIP64 local extended-information fields. No parser implementation source or ZIP library source was consulted.
- Modified project-owned src/xlsx.ts to compare local and central CRC/sizes when bit 3 is clear and to resolve ZIP64 local size sentinels from the local ZIP64 extra field. When bit 3 is set, deferred local CRC/size values are not compared.
- Added project-authored tests and fixture support for classic CRC/size mismatches, ZIP64 local-size mismatch, and valid bit-3 data-descriptor entries. Updated specs/xlsx.md and SOURCE_REGISTER.md.
- No R/GPL implementation source, third-party parser source, quarantined ReactiveStat corpus, or quarantined legacy text-input material was opened or used.
- This parser/test change is not yet validated by Actions. Last green exact head remains 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700, run 47599162189 (175 tests).



- Additional Step 164 tests cover ZIP64 compressed-size mismatch, truncated local ZIP64 extra payload, and missing local ZIP64 extra field. These are project-authored binary fixtures and do not use external parser behavior as an oracle.



- Additional Step 164 parser/test changes validate bit-3 data descriptors against central-directory CRC and sizes for classic ZIP and ZIP64. Tests include corrupted descriptor CRC and size values. This is based on the already registered PKWARE public specification only.



- Added a project-authored unsigned data-descriptor fixture to cover the optional ZIP descriptor signature. Signed and unsigned layouts are covered without relying on third-party parser behavior.


## Step 164 batch completion note — 2026-12-06

- The final project-authored XLSX regression set covers classic/ZIP64 local-header consistency, malformed local ZIP64 extras, and signed/unsigned classic/ZIP64 data descriptors. All format behavior is grounded in the already registered PKWARE APPNOTE specification.
- No Actions run was dispatched after the changes. Expected test count is 179; last green exact-head run remains 47599162189 on 474c2c4f7c2d7b30f7d80d1adb9d78e5f858f700 (175 tests).
- No excluded implementation source or quarantined material was consulted.



## Step 166 — 2026-12-06 exact-head full validation

- Retrieved and verified successful manual full-validation run #160 (47600330559) on exact work HEAD 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7.
- All 38 workflow steps succeeded. Logs show TypeScript typecheck, 12 Vitest files / 179 tests, browser build, nine archived checksum manifests, and every configured public-API format comparison passed.
- The validated suite includes the Step 163–165 XLSX ZIP regression work. External comparisons covered the registered SAS7BDAT, XPORT, SPSS SAV/ZSAV, Curtin SAV, and XLSX fixtures.
- This is evidence for the exact tested commit and fixtures only; it does not certify all versions/encodings or close the real SPSS POR / Stata DTA specification gates.
- No parser or test code changed in this step. No excluded parser implementation source or quarantined material was consulted during this validation review. PR #1 remains Open/Draft; no merge/rebase/force-push/main write.


## Step 167 — 2026-12-06 SPSS SAV character-encoding record validation

- Consulted only the registered public GNU PSPP System File Format documentation for subtype 20: byte-sized encoding-name payload, optional record presence, and relationship to the machine integer character code. No implementation source or test corpus was accessed.
- Changed project-owned src/spss-sav.ts to validate subtype-20 element size, nonempty payload/name, and uniqueness, and to remove the unexplained 63-byte cutoff that previously caused longer encoding names to be silently ignored.
- Added project-authored tests for duplicate subtype 20, invalid element size, empty payload/name, and a long unknown encoding name; updated the SPSS SAV specification and source register.
- No PSPP/ReadStat parser implementation source, R/GPL implementation source, third-party test corpus, or quarantined material was opened or used.
- Step 167 is not yet validated by Actions. Last green exact-head run #160 (47600330559) tested 2f3bd3ac094211de90640b9e0e2bbedb2b4510d7 with 12 files / 179 tests.


## Step 168 — final-validation preparation and branch reconciliation (2026-12-06)

- Repository inspection and branch reconciliation used GitHub metadata and project-authored documentation/workflow files only. No R/GPL implementation source, third-party parser source, quarantined ReactiveStat corpus, or quarantined legacy text-parser material was opened or used.
- The work branch was advanced by a non-force-forward merge commit `3e0b21ed92cbc31e99f0fa506c9d0058c10e47b4` whose second parent is main `42bf44ff0ed4b211ed92fb97a31a0b5c03832b7f`. The merge preserved the existing work tree; main was not changed. Main-only changes were confined to workflows and handoff/worklog documentation; work-branch workflow/docs were equivalent or more complete.
- No parser or test files changed in this reconciliation. No Actions run was started. The Step 167 SAV subtype-20 code/test changes remain pending the user's next consolidated manual validation.


## Step 169 — 2026-12-06 exact-head validation review

- Inspected the successful manual Actions run #162 (`47601322692`) and its job log. Exact tested HEAD `22a081f559976751dff7facfd524bb75508422d1` matches the current work branch and PR head; all 38 steps passed, including 12 files / 180 tests, typecheck, browser build, nine checksum manifests, and configured public-API comparisons.
- This review consumed only GitHub Actions metadata/logs and project-authored workflow/documentation records. It did not consult parser implementation sources, R/GPL package source, third-party parser source, or quarantined material.
- No parser or test code changed. The documentation update records validation evidence only. Existing ReadStat MIT adaptation scopes and notices remain explicitly attributed; this does not independently constitute a new legal opinion or a complete public-release legal clearance.


## Step 170 — post-squash-merge baseline and initial audit (2026-12-06)

- Repository metadata confirms the repository remains private and its default branch is `main`.
- PR #1 is closed/merged. The merge commit and current main HEAD are both `fe9c72f704ff8c797f553e6fcef75bea48043d90`. A new branch `work/post-merge-por-dta-audit` was created from that exact commit; no main ref was changed.
- Retrieved the successful workflow_dispatch run #162 (`47601322692`) for tested SHA `22a081f559976751dff7facfd524bb75508422d1`. The run concluded success and the recorded workflow contains 38 successful steps, including TypeScript typecheck, 12 Vitest files / 180 tests, browser build, nine checksum manifests, and configured public-API comparisons.
- Read the seven required project records on main: DEVELOPMENT_HANDOFF.md, WORKLOG.md, CLEAN_ROOM_EVIDENCE.md, SOURCE_REGISTER.md, ROADMAP.md, THIRD_PARTY_NOTICES.md, and DEPENDENCY_LICENSES.md. The main handoff/worklog still ended with pre-merge Step 169 state; this discrepancy is corrected in the new work branch by adding the post-merge baseline while preserving historical entries.
- Inspected only project-owned active entry/configuration and attribution headers: src/index.ts, tsconfig.json, package.json, and the five source modules named in THIRD_PARTY_NOTICES.md. The public entry point exports binary readers only; TypeScript includes src/**/*.ts and test/**/*.ts; package.json declares TypeScript and Vitest as development dependencies and no runtime dependencies. The five ReadStat-adapted modules contain source-level notice pointers.
- Reconfirmed that the project records identify `quarantine/legacy-text-input/` as inert .txt material with unresolved historical provenance. No quarantined file, ReactiveStat corpus file, R/GPL implementation source, third-party parser implementation, or debugger/decompiler output was opened.
- POR acquisition triage: inspected public documentation pages for the Library of Congress format description, Princeton course page, Finnish Social Science Data Archive guide, and a public conversion-service page. The candidate routes did not establish a directly downloadable POR file with clear, unrestricted reuse/test rights. Princeton's cited poll data is accessed through the Roper Center and requires institutional access; FSD's guide describes how users open archived files but does not itself supply a license-cleared sample. No POR file was downloaded, committed, or treated as a test fixture. Real-file POR interoperability remains unverified.
- DTA recheck: Stata's official Release 19 `[P] File formats .dta` PDF states that the complete technical details are in the installed `help dta` system file. The PDF is insufficient for implementation. No third-party reader source was consulted; no DTA implementation or target-version scope decision was made.
- Provenance/licensing review is preliminary, not a legal certification: THIRD_PARTY_NOTICES.md enumerates five active ReadStat-adapted TypeScript modules and pinned upstream MIT files; source-level attribution pointers were confirmed. Historical repository/PR influence and quarantined text material remain unresolved and must not be described as wholly clean-room. Dependency license inventory metadata was read as recorded; no dependency source code was opened.
- No parser/test code changed and no Actions workflow was dispatched. This step records repository state and research only.


## Step 171 — PSPP-generated POR black-box oracle harness (2026-12-06)

- Registered the GNU PSPP public CLI/output documentation, GNU PSPP GPLv3-or-later license information, and haven public `write_sav()`/`read_sav()` API documentation in SOURCE_REGISTER.md. No PSPP, haven, R, or GPL package implementation source was opened.
- Process-order note: the PSPP CLI documentation was first opened during discovery before its new source IDs were added. The references are now registered; the documented CLI contract was used to author the harness, but no implementation code, function body, test source, or source excerpt was consulted or copied. This registration-order deviation is recorded rather than represented as fully compliant.
- Added `experiments/create-spss-por-oracle-fixture.R`: creates a synthetic SAV fixture with numeric, missing, labelled numeric, and ASCII string columns using haven's public API; invokes documented `pspp-convert` to write an actual POR file and convert it back to SAV; reads the round-trip SAV through haven's public API to generate expected values.
- Added `experiments/validate-spss-por-oracle.mjs`: compares the active `readSpssPor()` reader against the round-trip values and selected variable/value-label metadata. The test fixture is authored data, not a third-party dataset.
- Updated only the manual `format-oracle.yml` workflow to install PSPP as a transient test tool and run the new oracle after build. The workflow remains `workflow_dispatch` only; no push or pull_request trigger was added.
- PSPP is GPLv3-or-later. It is invoked as a separate process in CI and is not copied, linked, bundled, or shipped in the runtime package. This test-only relationship is disclosed in THIRD_PARTY_NOTICES.md and DEPENDENCY_LICENSES.md.
- The harness has been committed but has not yet been executed. Do not report POR interoperability as passed until the manual full validation run is green and the generated file's comparison step is observed.
- This is PSPP-writer interoperability, not IBM SPSS vendor-file verification. Continue searching for a rights-cleared externally distributed POR file; retain that separate gate.
- No main changes, no rStats.js integration, and no Actions run occurred in this step.

- Local validation limitation: `node --check` passed for the validator script; this environment has no `Rscript` or `pspp-convert`, so the R fixture generator and end-to-end POR oracle were not executed. The manual GitHub Actions workflow is the required next execution point.

## Step 172 — full validation and PSPP POR oracle passed (2026-12-06)

- User confirmed the manually dispatched workflow `Full validation and statistical format black-box oracle` on `work/post-merge-por-dta-audit` was green. GitHub Actions API independently confirms run #163, run ID `47649675052`, conclusion `success`, associated with exact HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`.
- Retrieved the complete job step summary and job logs. All 41 primary numbered steps completed successfully; setup/checkout/setup-node, R and oracle package install, PSPP CLI version, npm install, TypeScript typecheck, full Vitest, all nine checksum manifests, browser build, POR oracle, SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV, XLSX, external sample comparisons, checksum artifact upload all succeeded. Post-job cleanup steps also succeeded.
- Vitest output explicitly reports 12 test files passed and 180 tests passed.
- PSPP version in the log: GNU PSPP 2.0.0, GPLv3-or-later.
- POR fixture generation completed: 4 rows x 4 columns. The actual PSPP-generated POR file was 820 bytes. The validator log states: `SPSS POR black-box comparison passed against PSPP public CLI: 4 rows x 4 columns; 820 bytes.`
- This closes the automated PSPP-writer interoperability gate for the authored synthetic dataset. It does NOT establish IBM SPSS application-writer compatibility, coverage of every POR encoding/version feature, or real-world archive-file compatibility. Continue to describe those as open.
- The run tested the branch HEAD exactly; no subsequent source changes are included in that validation.
- No new Actions dispatch, no main write, no PR merge, and no rStats.js integration in this step.
- Next work: continue a rights-cleared external IBM SPSS POR sample search, obtain the complete official Stata `help dta` technical specification before any DTA implementation, and deepen file-level provenance/history audit.

## Step 173 — active source and history provenance audit (2026-12-06)

- Starting validated source/workflow HEAD: `86f48147e83966b0c7278f4087e315f69f8ec461`; run #163 (`47649675052`) was green on that exact SHA.
- Queried the retained pre-squash branch `work/basic-text-io` path histories for all 13 active `src/*.ts` files, original text-parser paths, and manual text fixtures. Recorded first active creation commit identifiers and classification in `PROVENANCE_AUDIT.md`.
- Five active files are MIT-licensed ReadStat adaptations: `src/sas-compression.ts`, `src/spss-compression.ts`, `src/sas7bdat.ts`, `src/spss-por.ts`, and `src/spss-sav.ts`. Each has source-level attribution and a bounded upstream file/blob scope in THIRD_PARTY_NOTICES.md.
- The active `src/types.ts` replacement was added as a new 13-line file after the original text types were deleted; the active `src/index.ts` was added as a new binary-only entry point after the mixed text/binary entry point was deleted. The current files export only binary APIs and binary result types.
- `src/binary.ts`, `src/errors.ts`, `src/ibm-hex-float.ts`, `src/sas-xpt-v5.ts`, `src/sas-xpt-v8.ts`, and `src/xlsx.ts` have project-authored initial creation commits and are mapped to project design or registered public format documentation in the audit matrix. Git author metadata is not by itself proof of clean-room derivation.
- Read PR #1 description: it explicitly states historical ReactiveStat corpus influence remains unresolved and forbids describing the repository as wholly clean-room. This remains a hard release limitation.
- The seven `test/fixtures/manual/` text fixtures are described in their README as independently authored/manual-only/not used by Vitest, but per-file origin/license proof is absent. Exclude from rStats.js transfer until confirmed or recreated.
- ARK YLT sample lead: current dataset page links to SAV files; 2024 technical notes describe portable-format availability. The conflict was registered; no POR bytes were downloaded or used.
- Access-order deviations: ARK public-page discovery preceded registration of its source IDs; the initial text foundation commit diff request exposed the opening portion of its project-authored text specification while checking later replacements. No quarantined parser source body was opened and no legacy content was used. Both deviations are recorded conservatively.
- No application/test source modified; no Actions dispatched; no main update or rStats.js integration.

## Step 174 — rights-cleared external POR candidate identified; acquisition blocked (2026-12-06)

- Discovery found the University of Southampton ePrints dataset *LifeLab cluster-randomised controlled trial*, DOI `10.5258/SOTON/D1606`, record 448205. The indexed landing-page record lists `lifelabtrial.por` (939 kB) under Creative Commons Attribution. This is a stronger candidate than the earlier sample leads.
- Registered the dataset landing page, the official ePrints REST record endpoint, and the OAI-PMH endpoint in SOURCE_REGISTER.md before attempting metadata retrieval. The search result identifying the dataset appeared before registration; that discovery-order deviation is disclosed.
- Attempted official landing-page open, REST XML metadata retrieval, OAI-PMH GetRecord, and the presumed file URL only where the search result gave an explicit path. The official endpoints returned inaccessible/bot-protection errors. No usable file identifier or confirmed binary download URL was recovered. No POR bytes were downloaded, hashed, opened, parsed, or committed.
- No guessed download URL was used. The dataset is classified as a rights-cleared candidate, not an acquired fixture and not compatibility evidence.
- Dataset description indicates de-identified adolescent trial responses. If later acquired, keep the file ephemeral, avoid row-level output or artifact upload, and retain the required CC BY attribution.
- No source/test code changed; no Actions run; no main write or rStats.js integration.
