# Test fixture provenance manifest

Last text-fixture audit: 2026-12-06
Binary-fixture inventory audit: 2026-12-06
Full historical-origin audit remains incomplete

## Scope and method

Initial baseline audit: `test/text-input.test.ts` at blob `bf2af404fc08724aeb52988aceaa041aa212957b` (512 lines, 108 tests). The line ranges in the original classification table refer to that historical snapshot, not the current expanded file. All inputs are inline strings or byte arrays; no external CSV/TSV fixture files are loaded.

This audit did **not** open the quarantined ReactiveStat corpus, its R generator, or any R/package implementation source. The absence of external fixture files does not prove that every historical test idea or literal was independently conceived. Provenance is therefore recorded conservatively.

## Classification

| Test lines | Subject | Provenance status | Permitted use |
|---|---|---|---|
| 6–66 | UTF-8/Shift_JIS decoding, CSV quoting/records, parser errors | Inline literals/byte arrays; original authoring basis was not recorded in the initial foundation commit | Keep as regression tests only; do not use as normative specification sources until reviewed |
| 67–95 | Empty/duplicate names, R-style name repair, reserved words, Unicode names | Name-repair tests at 73–95 are tied to R-DOC-004 and oracle run 47470991018; earlier collision fixture at 67 is legacy/unverified | Oracle-backed cases are approved; legacy case remains regression-only |
| 98–127 | Row-name detection, explicit row names, row-name class slot | First-record detection and class-slot tests at 112–120 are tied to oracle run 47470762493; older cases remain unverified unless separately mapped | Use oracle-backed cases as specification; older cases regression-only |
| 131–165 | Quoting, whitespace, empty rows, parser edge cases | Inline literals; historical origin not recorded | Keep as regression tests only; validate against RFC/API docs before using as compatibility claims |
| 166–292 | Missing tokens, type inference, scalar/positional/named colClasses, empty/padded cells, logical/numeric/integer conversion | Oracle-backed/revised cases map to runs 47468756650, 47469221260, 47470282931, and 47470762493; some older class tests have unrecorded origins | Use only explicitly mapped behavior as normative; legacy examples regression-only |
| 295–322 | readCsv2, readDelim2, and readDelim wrapper defaults | Added from R-DOC-001 and oracle runs 47471966391 and 47472314996 | Approved oracle-backed regression tests |
| 323–362 | Japanese encoding, comments, decimal marks, whitespace-table behavior | Inline literals; no external fixture file; some behavior cross-checked against R run 47468506171 | Keep as regression tests; encoding and syntax claims still require standard/API references |
| 363–402 | readLines limits/NUL handling and scan modes/separators/comments | Added from R-DOC-005/R-DOC-006 and oracle run 47472811212 | Approved oracle-backed regression tests |
| 403–512 | Whitespace-table parser, line/token edge cases, record diagnostics | Inline literals; original authoring basis not recorded | Keep as regression tests only until reviewed against public specifications |

## Release gate

- No external ReactiveStat CSV fixture file is included in this test suite.
- The ReactiveStat corpus remains quarantined because exact data origins and licenses are unknown.
- Historical inline test cases marked unverified must either receive a documented independent origin (for example, an applicable public standard/API contract) or be replaced with newly authored synthetic cases before the MIT integration.
- New oracle-backed tests are mapped to the exact run and source entries in `CLEAN_ROOM_EVIDENCE.md`; future tests must include a provenance comment or ledger mapping.
- Do not add copied third-party test vectors, GPL test fixtures, or material from the quarantined repository.

## Evidence

- Repository tree/path audit and fixture inventory: `CLEAN_ROOM_EVIDENCE.md`, Steps 002–003.
- Oracle-backed test behavior: `CLEAN_ROOM_EVIDENCE.md`, Steps 004–019.
- Approved source allowlist: `SOURCE_REGISTER.md`.


## 2026-12-06 continuation — Step 072 test-file snapshot

Step 072 snapshot: `test/text-input.test.ts` blob `334c0a1c2a2b8c88714f06bdcb58b244aec4bd87` (741 lines, 128 test cases). This snapshot is superseded by the current snapshot below. No external CSV/TSV fixture files are loaded. The historical line ranges above remain tied to the 512-line baseline; current additions and shifted sections are classified below.

| Current lines | Subject | Provenance status | Permitted use |
|---|---|---|---|
| 397–462 | Raw decoded-chunk delimited-record streaming | Added in CLEAN_ROOM_EVIDENCE Step 065 from the project's written delimited grammar and project-owned parser behavior; no third-party parser source | Independently authored project API regression tests; not an R-compatibility claim |
| 463–477 | Streaming line reader boundary behavior | Added as an independent JavaScript streaming extension, based on the documented line-reader contract and project-owned behavior; no R/package implementation source | Project API regression tests; byte decoding and R connection parity are outside this stream API |
| 499–620 | Whitespace-table, scan, and record-diagnostic cases from the historical baseline | Same conservative classification as the original baseline table; current line numbers are shifted by the streaming additions | Existing mapped oracle/public-documentation cases may support only their explicitly documented behavior; remaining historical cases are regression-only |
| 622–740 | Typed streaming DataFrame reader | Added in CLEAN_ROOM_EVIDENCE Steps 066–071 from the project-owned API/memory contract, raw stream primitive, conversion rules, and independently authored tests | Project API regression tests; explicit-class streaming is a JavaScript extension and is not a claim of R API parity |

### Step 071 addition

The new test `applies custom missing tokens without trimming quoted character values` is an independently authored regression case. It covers the documented project contract for replacement `naStrings`, `trimFields`, quoted character whitespace, and type-specific missing values. It does not derive expected results from R or any third-party reader.

### Audit conclusion

The test file contains no external data fixture dependency. This does not retroactively establish the origin of historical inline literals. The baseline table's conservative regression-only classifications remain in force. New streaming tests are project-owned API tests with step-specific evidence; they must not be presented as external compatibility proof. This audit session did not open the quarantined ReactiveStat corpus or its generator; however, PR #1 claims historical use as an implementation source, so historical access/derivation remains unresolved.


## 2026-12-06 — detailed audit of historical CSV parser fixtures

Reviewed the baseline CSV structure/parser groups (original manifest lines 6–66 and 131–165) against the approved textual sources. This is a provenance/compatibility classification only; no parser implementation or fixture values were changed.

| Behavior under test | Evidence source | Audit result |
|---|---|---|
| Comma-separated fields, optional header, quoted commas, embedded CR/LF in quoted fields, doubled quote escaping, and rejecting quote characters in unquoted fields | `STD-CSV-001`, RFC 4180 §2 | Supported by the documented common CSV grammar. RFC 4180 is Informational and explicitly not a universal CSV standard; do not generalize beyond that profile. |
| Final record without a line ending | `STD-CSV-001`, RFC 4180 §2 | Explicitly supported by the documented profile. |
| Header presence/absence, blank-line skipping, row padding, comment defaults, and the CSV/CSV2/delimited convenience defaults | `R-DOC-001`, arguments and Details | Public API contract evidence. Do not treat the library's additional behavior as R parity unless specifically documented or oracle-backed. |
| Mixed LF/CRLF/CR endings | No exact normative match in the registered CSV profile; RFC 4180 describes CRLF and acknowledges implementation variation | Project robustness extension; regression-only as a compatibility claim. |
| Empty file returning an empty frame | `R-DOC-001`, Value | The R manual says empty input is an error unless column names are supplied. The library test intentionally differs; classify as a documented project-specific behavior, not R compatibility. |
| Strict extra-field rejection and structured source-offset diagnostics | No exact contract in the cited RFC/API prose | Project-specific safety/diagnostic behavior; regression-only. |
| Whitespace around quoted fields, trailing empty fields, NUL/control characters, arbitrary Unicode/control round-trip matrix | RFC 4180 §2 provides only partial overlap for quoted values and field spaces; it does not establish all of these cases | Project extensions or broader robustness tests. Do not cite RFC 4180 as proof of these complete behaviors. |
| Parser option validation (separator/quote shape and conflicts) | Independently derived API invariant | Project-specific validation behavior; regression-only. |

**Conservative conclusion.** The quoted-field grammar tests have a defensible RFC 4180 basis where their exact behavior matches §2. Defaults and blank/fill/comment behavior have an R-DOC-001 textual API basis. Mixed line endings, empty-input semantics, offsets, trailing empty fields, NUL/control round-tripping, and extra validation remain project-specific unless separately supported by a documented source or oracle. Historical literals remain inline regression data; this audit does not prove their original authorship. The corpus remains quarantined and was not accessed in this audit session; historical use is unresolved because PR #1 claims it was used as an implementation source.


## 2026-12-06 — detailed audit of historical encoding fixtures

Reviewed the eight baseline encoding cases against `STD-ENC-001`, WHATWG Encoding Standard (Living Standard, last updated 2026-11-20).

| Behavior under test | Evidence source | Audit result |
|---|---|---|
| UTF-8 byte decoding and fatal rejection of invalid UTF-8 | `STD-ENC-001`, §§8.1 and 7.2 | Decoder behavior is specified; fatal mode throws on malformed input. |
| Explicit Shift_JIS decoding, half-width katakana, and invalid trailing/incomplete byte sequences | `STD-ENC-001`, §§4.2, 12.3.1, and 7.2 | Encoding label and decoder behavior are specified. |
| Windows-31J/EUDC/JIS mapping behavior for the selected Shift_JIS byte pair | `STD-ENC-001`, §12.3.1 and §5 indexes | The standard defines the decoder's EUDC and JIS-index mapping. The test is a specific mapping regression, not a claim that all Windows-31J vendor extensions are supported. |
| UTF-8 BOM handling by the TextDecoder API | `STD-ENC-001`, §§7.1–7.2 | The default TextDecoder BOM behavior is specified for UTF-8 (and UTF-16); the project also strips a leading BOM from JavaScript string input as its own wrapper behavior. |
| UTF-8-first automatic detection, followed by Shift_JIS fallback | No detection heuristic is specified by WHATWG Encoding Standard | Project-specific policy. The standard defines each decoder, not how an application guesses which one to use. |
| Explicit Shift_JIS does not apply UTF-8 BOM stripping | `STD-ENC-001`, §§7.1–7.2 and 12.3.1 | Consistent with the standard's BOM serialization rule being limited to UTF-8/UTF-16 decoders; the bytes are passed to the Shift_JIS decoder. |
| Input invalid under both strict decoders is rejected | `STD-ENC-001`, §7.2 fatal option | The rejection mechanism is specified; the choice to attempt two decoders in auto mode is project-specific. |

**Conservative conclusion.** Explicit UTF-8/Shift_JIS decoding and fatal decoder errors have a normative basis in the Encoding Standard. The automatic UTF-8-first fallback heuristic is an independent project decision and must not be presented as a WHATWG requirement or universal encoding detection. String-input BOM stripping is also a project wrapper behavior. The eight historical tests remain inline regression tests; the test suite does not load external encoding fixtures.


## 2026-12-06 — detailed audit of historical column-name and row-name fixtures

Reviewed the historical header/name and row-name groups against the textual contracts in `R-DOC-001` and `R-DOC-004`. No R examples, implementation source, or function bodies were used.

| Behavior under test | Evidence source | Audit result |
|---|---|---|
| Replacing invalid name characters with dots, prefixing names that do not begin with a permitted letter/dot, and appending dots to reserved words | `R-DOC-004` | Directly documented. |
| Uniqueness of repaired names | `R-DOC-004` | The API documents the `unique` option and duplicate alteration. Exact collision ordering in the project tests is additionally tied to the recorded black-box oracle run 47470991018; do not infer it from source. |
| Locale-sensitive letter classification | `R-DOC-004` | The manual explicitly says letter classification depends on the current locale. The project's Unicode-property-based behavior is deterministic project behavior and must not be claimed to match every R locale/OS. |
| Automatic row-name extraction when the first data record has one more field than the header | `R-DOC-001`, row.names argument and Details; oracle run 47470762493 | Documented API behavior, with the exact tested width/padding cases supported by the recorded black-box run. |
| Explicit boolean `rowNames: true`, including headerless input and empty row-name metadata | No direct boolean-option equivalent in `R-DOC-001` | Project API extension. The manual documents other row.names forms, but does not establish this boolean API. |
| Positional `colClasses` entry reserved for row names | `R-DOC-001` documents that colClasses includes the row-name column; oracle run 47470762493 | Documented inclusion rule plus black-box evidence for the tested behavior. |
| Header-only input producing named zero-row columns | `R-DOC-001`, Value | Documented behavior, subject to the library's chosen typed-column defaults. |
| Duplicate-name suffixing when `checkNames: false` | Project's object-key safety invariant | Project-specific: the string-keyed `DataFrame.columns` object cannot safely retain duplicate keys as separate columns. Do not claim R parity. |
| Exact JavaScript-safe handling of `constructor` and `__proto__` keys | Independently derived object-safety invariant | Project-specific robustness behavior. |
| Japanese name acceptance | `R-DOC-004` notes locale-dependent letter classification; current R oracle environment is Ubuntu/C.UTF-8 | Environment-specific evidence only. Do not generalize to all R locales or operating systems. |

**Conservative conclusion.** Basic syntactic name transformations and row-name width detection have documented R API support. Locale-sensitive Unicode handling, boolean row-name controls, duplicate preservation under `checkNames: false`, and safe JavaScript object-key behavior are project-specific or environment-limited. The precise duplicate-collision expectation is retained only with its black-box oracle mapping. No new R-parity claim is made.


## 2026-12-06 — scan numeric fixtures and documented behavior

The current scan test group (in the historical baseline's line/token input section; current file lines around 478–501) was audited against R-DOC-002 and R-DOC-007.

| Behavior under test | Evidence source | Audit result |
|---|---|---|
| Default numeric `what`, default `NA`, explicit logical tokens, character empty fields, separator/decimal/comment behavior | `R-DOC-002`, argument and Details prose | Documented API contract, with the library's `null` representation as a JavaScript adaptation. |
| Hexadecimal constants and optional binary exponent | `R-DOC-002` references Numeric Constants; `R-DOC-007` Details | Newly implemented for `scan()`; numeric scan supports `0x`/ `0X` mantissas and optional `p`/ `P` exponent. Complex values and `L` suffix remain unsupported. |
| Out-of-range integer scan values | `R-DOC-002`, Details says `NA_integer_`; archived R 4.3.3 result `base-reader-compat-round9.txt` (R workflow run `47472811212`, success) records an error | Project chooses the observed R 4.3.3 behavior and throws TypeError. This is a documented/runtime discrepancy, not silently treated as a match to the manual. |
| Signed 32-bit integer policy for explicit delimited DataFrame classes | Existing R 4.3.3 oracle observation in `specs/r-compat-decisions.md` | Separate from `scan()`; do not transfer the scan overflow rule to the delimited reader. |
| Whitespace set and NUL handling | `R-DOC-002`, Arguments/Details | The documented whitespace set excludes form feed and vertical tab; NUL handling is documented. Exact library behavior is limited to its stated in-memory API. |

**Historical Step 076 change (superseded by Step 081).** The initial scan test expected `null` for integer overflow based on R-DOC-002. The archived R 4.3.3 result later showed an error, so the test and implementation were reverted to TypeError. Hexadecimal integer/fractional constants with binary exponents remain covered. No quarantined data or third-party test vectors were used.


### Additional scan-default review

R-DOC-002's usage declaration was also checked for the newline-separator default. When `sep = "\\n"`, quoting defaults to disabled; the library now follows that default while allowing an explicit quote override. A regression test records this contract. The current scan API remains a scalar, in-memory subset: list-valued `what`, row/value limits, skip/flush/fill/multi-line controls, NUL handling, file/connection options, complex/raw modes, and C-style escapes are explicitly deferred in the specification. Their absence is a scope limitation, not evidence of compatibility.


## 2026-12-06 — delimited hexadecimal numeric inference

Reviewed the delimited numeric inference contract against R-DOC-001, R-DOC-007, and R-DOC-008. R-DOC-001 states that `read.table` uses `type.convert` when `colClasses` is not supplied; R-DOC-008 explicitly documents conversion of hexadecimal numeric constants; R-DOC-007 defines their mantissa and optional binary exponent.

**Change.** Added a new test for automatic inference and explicit numeric conversion of hexadecimal values with and without a binary exponent. The implementation change is in `src/delimited.ts`; it does not affect explicit integer lexical rules. The fixture is newly authored from the public grammar and is not copied from an external test corpus.

**Limits.** Complex numeric constants and the `L` suffix remain unsupported. Hexadecimal support in delimited readers is a documented subset, not a claim of complete R numeric parsing parity.


### Scan newline separator line-ending correction

R-DOC-002 states that LF, CRLF, and CR are accepted as end-of-line markers and match `sep = "\\n"`. Static review found that the initial newline-separator implementation consumed LF only. Updated it to treat CR and CRLF as the same record boundary and expanded the regression test to mix CRLF, CR, and LF. This is a documented API compatibility correction; the test remains unexecuted.


### Scan blank-line behavior in newline-separated mode

R-DOC-002 documents `blank.lines.skip = TRUE` by default. The newline-separator tokenizer now skips empty physical records by default, does not create a phantom final token after a terminal EOL, and supports the project option `blankLinesSkip: false` to retain empty records. Comment-only lines remain ignored even when blank-line retention is enabled. The regression test covers default skipping, explicit retention, comment-only lines, and terminal EOL behavior.


### Scan tokenizer edge review (Step 083)

The final static review covered newline-mode quoted empty values with an explicit quote override, comment-only lines ending at EOF, terminal EOL without a phantom token, CRLF consumed once, and preservation of trailing empty fields in non-newline delimited mode. These cases are project-owned regression fixtures based on the R-DOC-002 option contract and existing tokenizer grammar; they are not independent proof of full `scan` parity. The tests remain unexecuted.


## 2026-12-06 current test-file snapshot after Step 083

Current `test/text-input.test.ts` blob: `a227a34fdca140742e9727e25e34216a76ccf501` (762 lines, 132 test cases). All inputs remain inline strings or byte arrays; no external CSV/TSV fixture files are loaded.

The additional test cases since the Step 072 snapshot cover:
- Delimited automatic and explicit numeric inference of hexadecimal constants.
- Scan hexadecimal numeric constants and binary exponents.
- Newline-separated scan defaults: quote disabling, mixed CR/LF/CRLF handling, blank-line skipping/retention, comment-only lines, explicit quoted-empty values, EOF comments, and no phantom terminal token.
- Preservation of trailing empty scan fields with a non-newline separator.

These tests are independently authored from registered public API documentation and the project's written parser contract. They are not copied from external corpora and are not all R-oracle cases. Their validation status remains unexecuted.


## 2026-12-06 — binary fixture provenance inventory

**Inventory method.** Listed the complete `test/` directory and reviewed all binary test files for fixture construction and external file I/O. The directory contains TypeScript test files only; there is no `test/fixtures/` directory. No Node filesystem import or external binary fixture read was found. All binary inputs are generated in test code as `Uint8Array`/ZIP byte streams.

| Format/component | Test cases | Fixture construction | Vendor-produced real files |
|---|---:|---|---|
| Binary buffer primitives | 6 | Inline byte arrays | None |
| IBM hexadecimal float | 4 | Inline 8-byte patterns | None |
| SAS RLE/RDC decompression | 12 | Inline compressed byte streams | None |
| SAS XPORT V5 | 5 | Hand-built 80-byte records, descriptors, and row bytes | None |
| SAS XPORT V8 | 3 | Hand-built V8 descriptors, labels, and row bytes | None |
| SAS7BDAT | 6 | Hand-built page/header/subheader byte layouts for 32/64-bit and little/big-endian cases | None |
| SPSS SAV/ZSAV | 31 | Hand-built headers, dictionary records, rows, extension records, and compressed blocks | None |
| SPSS compression | 9 | Hand-built SAV control bytes and ZSAV block streams | None |
| SPSS POR | 4 | Hand-built 80-column portable header, record tags, dictionary, and case data | None |
| XLSX | 13 | Hand-built ZIP/ZIP64 archives and OOXML entries | None |
| **Total binary tests** | **93** | **All synthetic/in-memory** | **Zero vendor-produced files** |

**Coverage implications.**
- SAS7BDAT tests cover page layouts/endian variants, but no vendor-generated SAS7BDAT file and no end-to-end RLE/RDC-compressed SAS7BDAT page fixture is present. The compression routines are tested separately.
- XPORT V5/V8 fixtures are synthetic despite embedding SAS-like metadata labels and dates.
- SPSS SAV/ZSAV and POR fixtures exercise many dictionary, missing-value, encoding/float, and compression branches, but none was generated by IBM SPSS.
- XLSX fixtures exercise ZIP/ZIP64, stored/deflated entries, workbook relationships, and date systems, but none was saved by Microsoft Excel or LibreOffice.
- These tests establish internal branch/format-rule coverage only. They are not evidence of interoperability with real vendor-generated files.

**Release gate.** Obtain independently acquired vendor-produced files for each supported format/version and representative compression/encoding modes, with permission to redistribute or a reproducible generation procedure from a licensed vendor application. Until then, all binary formats remain unvalidated against vendor-produced real files. Do not substitute files generated by an unapproved third-party reader as vendor evidence.


## 2026-12-06 — archived R-generated format-oracle artifact review

Reviewed the existing GitHub Actions artifact from successful format-oracle run **47537942487** (job 145729497103, head commit `46508fa9ba97ce662fd02353c3929c654590b61e`; artifact ID 15940122911, `xpt-black-box-oracle.zip`). This is a black-box R API artifact, not a vendor-produced fixture set.

| Artifact file | Generator/reader | SHA-256 | Result |
|---|---|---|---|
| `haven-v5.xpt` | `haven::write_xpt(version=5)`, haven 2.5.4 | `1fd3aaa583b6c1d2e286cc1b9da26dc3fd31d5bd55b4870644732421ab05d231` | XPORT V5 comparison passed |
| `haven-v8.xpt` | `haven::write_xpt(version=8)`, haven 2.5.4 | `3bc16b4b536cb41a9ebd78e5241a14568cd5bd84ff777bfb1f353fc4ae29d839` | XPORT V8 comparison passed |
| `haven-spss-none.sav` | haven 2.5.4 public SAV API | `7eeafd69ffc4ecd8e06e077f0d55c38fb49dcebb0f7321866fd87aa0dd0d7056` | SAV uncompressed comparison passed |
| `haven-spss-byte.sav` | haven 2.5.4 public SAV API | `646065abe4ba408731d9903e40d8e1fda8536a93a27919f600adca6c2c41bb56` | SAV byte-compressed comparison passed |
| `haven-spss-zsav.zsav` | haven 2.5.4 public SAV API | `00c6c4268697e180f486587e247acae625b2c507e245654e499389c9cb592d78` | ZSAV/zlib comparison passed |
| `readxl-datasets.xlsx` | readxl 1.4.3 package sample; read by `readxl::read_excel()` | `26547bbe8b4087518ba98279f8bda031fe12b47b8d2877f12ac76f41190c5783` | XLSX comparison passed, 71 rows × 2 columns |

The artifact also contains TSV reference outputs, `oracle-packages.txt` (foreign 0.8.86, haven 2.5.4, readxl 1.4.3), and `SHA256SUMS.txt`. All six binary-file checksums were independently verified after download.

**Interpretation.** These are reproducible black-box outputs from public R package APIs and one readxl package sample workbook. They are not files generated by SAS, IBM SPSS, or Microsoft Excel, and they do not close the vendor-file validation gate. The workflow contains no SAS7BDAT or SPSS POR fixture; those formats remain uncovered by this artifact. The artifact was reviewed from the Actions download, not added to the repository's test fixtures.


## 2026-12-06 — format claim coverage cross-check

Compared README and format specifications against the actual test names, fixture builders, and run 47537942487 artifact.

| Format | Synthetic test coverage | Archived R/public-API comparison | Important unvalidated claims |
|---|---|---|---|
| XPORT V5 | 5 tests: numeric/character fields, special missing metadata, row-count inference/ambiguity, invalid headers/counts | haven 2.5.4 generated 2 variables × 3 rows; comparison passed; explicit rowCount supplied | Real SAS-generated files, multiple members, date/time conversion |
| XPORT V8 | 3 tests: long names/labels, LABELV8/LABELV9, invalid version/count | haven 2.5.4 generated 2 variables × 3 rows; comparison passed; explicit rowCount supplied | Real SAS-generated files, multiple members, date/time conversion |
| SPSS SAV/ZSAV | 31 tests: dictionary extensions, long strings, multiple-response sets, attributes, display metadata, extended case counts, IEEE/IBM/VAX, compression and limits | haven 2.5.4 none/byte/ZSAV comparisons passed for a small labelled numeric/string data set | Vendor-generated SAV/ZSAV; broad producer/version coverage; VAX-compressed cases are explicitly rejected |
| XLSX | 13 tests: ZIP/ZIP64 bounds, stored/deflate, date systems, sheet selection, sparse/merged metadata, CRC and output limits | readxl 1.4.3 package sample comparison passed for chickwts (71 × 2) | Vendor-produced workbook; complex date/locale formats, macros, pivots, formulas evaluation, large/multi-sheet real workbooks |
| SAS7BDAT | 6 synthetic page/header/subheader/row cases; separate 12-case RLE/RDC decompressor suite | None | Vendor files, compressed-page end-to-end fixture, special missing values, legacy encodings, uncommon pages |
| SPSS POR | 4 synthetic numeric/string/missing/value-label cases | None | Vendor files, cross-reader comparison, independent translation-table verification |

**Conclusion.** README feature descriptions are bounded by the synthetic tests and the exact R/public-API oracle cases above. The successful artifact does not validate all listed features or vendor interoperability. The XPT artifact's explicit rowCount does not test automatic row-count inference; the SAV artifact does not exercise long strings, VAX D-floating, or multiple-response metadata; the XLSX sample does not exercise ZIP64/date/merged-cell edge cases.


## 2026-12-06 — replace unverified initial text fixture literals

The original 12 inline examples introduced with the initial text foundation commit `d496936486b2398643ae1702b5bd481c1b9a670d` were re-authored in the current test file with new values. The initial test blob was `e1e624aa4c279007fddbee8ece1ba0ef3b74a78f`; it remains in Git history but its literals are no longer present in the current working-tree test file.

| Re-authored case | Current independent fixture | Basis |
|---|---|---|
| UTF-8 Japanese decoding | `都市,人数\n仙台,105` | WHATWG Encoding Standard UTF-8 decoder contract |
| Shift_JIS detection | Bytes decoding to `東京,7` | WHATWG Encoding Standard Shift_JIS decoder/index |
| UTF-8 BOM | `key,value` with leading UTF-8 BOM | WHATWG TextDecoder BOM behavior |
| Explicit Shift_JIS | Bytes decoding to `東京` | WHATWG Shift_JIS decoder |
| Quoted delimiter/escaped quote/embedded CRLF | `code,note`, codes A/B/C, quoted comma/doubled quote/CRLF | RFC 4180 §2 common CSV profile |
| Numeric/logical/missing inference | `qty,valid,measure` with 7/8, TRUE/FALSE, NA, 2.25 | R-DOC-001 type conversion API contract |
| Shift_JIS delimited file | ASCII header plus Tokyo/Osaka rows and numeric visitors | WHATWG Shift_JIS decoder; project CSV wrapper |
| Tab delimiter | `left\tright\nalpha\t9` | Project delimited API contract |
| Line splitting | `top\r\nmiddle\n\nbottom\r` | R-DOC-005/readLines line-ending contract |
| Scalar scan | `12 FALSE "two words" NA` | R-DOC-002 scan token contract |
| Whitespace table | `case score\nA 7.25\nB 8.5` | R-DOC-001 whitespace table contract |
| Ragged/unterminated input errors | Existing dedicated strict-row and quote-termination tests | RFC 4180 §2 grammar plus project strict error policy |

**Scope and limits.** This replaces the active baseline test literals only. It does not erase the original commit from Git history, identify the historical corpus contents, or resolve PR #1's statement that the implementation itself was informed by the ReactiveStat corpus. The parser source files introduced in the same initial commit remain subject to the historical provenance/clean-room release gate. Do not claim full clean-room status on the basis of this fixture replacement alone.


### Current test-file snapshot after baseline fixture replacement

Current `test/text-input.test.ts` blob: `e3d4f431854bacc181f8cf809982eb8fcfafb4d9` (764 lines, 132 test cases). The 12 initial baseline examples have new values; the original blob remains only in Git history. No external CSV/TSV fixture file is loaded. Historical code influence remains unresolved because the PR description claims the ReactiveStat corpus informed the implementation.


### Step 100 — verify no original baseline data literals remain active

A literal-level comparison between the initial test blob and current test file confirms that the original dataset values, byte sequences, and malformed-row examples are no longer active. The remaining shared literals are imports, test descriptions, encoding labels, empty/missing sentinels, and the generic `a,b` pair used by later option-validation tests; they are not the original baseline data records. Current test snapshot: `e3d4f431854bacc181f8cf809982eb8fcfafb4d9` (764 lines, 132 cases).

The original blob remains in Git history, and the initial parser source files remain potentially influenced under the unresolved PR #1 statement. This comparison closes only the active baseline fixture-literal replacement task.


## Manual text-reader smoke fixtures (2026-12-06)

Added independently authored, human-readable sample files under `test/fixtures/manual/` for manual reader smoke tests:

- `utf8.csv`: Japanese UTF-8, inferred logical/numeric columns, missing values, quoted comma, doubled quote, and embedded newline.
- `semicolon-decimal.csv`: semicolon delimiter and decimal comma.
- `tab.tsv`: tab delimiter and a quoted field containing a literal tab.
- `whitespace.txt`: repeated spaces/tabs, quoted labels, and a trailing comment.
- `lines.txt`: LF-delimited lines with an interior blank line.
- `scan.txt`: numeric, logical, quoted character, and missing tokens for separate scan-mode checks.
- `malformed-unclosed-quote.csv`: intentional negative fixture for unterminated-quote diagnostics.

The accompanying README documents suggested readers and expected checks. These files are not loaded by the existing Vitest suite and have not been executed against the readers in this session. They are not vendor-produced binary files and do not close any binary interoperability gate. Their data is newly authored for this project; no quarantined corpus or third-party parser source was consulted. No encoding claim beyond the UTF-8 text fixture is made.


## Synthetic VAX D SAV manual fixture (2026-12-06)

- File: `synthetic-vax-d.sav` (619 bytes; SHA-256 `b51a47e8f826f26945387aa1dc8dff8969c02edcb5092cddb437478644fbf425`). Included in the downloadable manual test-fixture archive; not checked into the repository as a binary blob.
- Authorship: generated independently for this project from the already registered SPSS system-file documentation and USGS VAX D-floating format description. The generator constructs the 176-byte header, two variable records, a two-entry numeric value-label set, machine-integer and machine-floating-point extension records, long-name/UTF-8 records, dictionary terminator, and six raw data rows.
- Coverage: little-endian VAX D, uncompressed SAV, numeric and string variables, labels, numeric missing range, string missing token, positive/negative values, minimum/large exponent examples, and declared machine special sentinels.
- It is synthetic, not generated by IBM SPSS, PSPP, ReadStat, or any R package. It has not been loaded by `readSpssSav()` in this session; no compatibility claim is made. It supplements rather than replaces the existing inline VAX integration tests.
- No third-party code, R/GPL source, PSPP implementation source, or quarantined ReactiveStat data was used.


## Synthetic SAS7BDAT and SPSS POR manual fixtures (2026-12-06)

- `synthetic-sas7bdat.sas7bdat`: 9,216 bytes; SHA-256 `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd`. Constructed from the independently authored fixture layout in `test/sas7bdat.test.ts`: 32-bit little-endian, uncompressed, table `WORK.TEST`, one numeric `score` variable and two observations 12.5 and -3.25.
- `synthetic-spss-por.por`: 559 bytes; SHA-256 `392bb6dcb1e4037b5a10b2334f20e3289628353c8e6e3e05f069bfdeaab8d0b9`. Constructed from the independently authored fixture layout in `test/spss-por.test.ts`: portable header, translation table, dictionary, numeric cases, variable label, and value labels.
- Both are included in `rDataIO-test-fixtures-v3.zip` under `manual/`. They were generated from the project's own synthetic test builders and public format descriptions, not from vendor software or third-party sample files. The fixture bytes have not been loaded by the production readers in this session; existing in-memory unit tests exercise the corresponding builder logic but have not been executed on the current branch head.
- These files do not establish SAS or SPSS vendor interoperability. No R/GPL/PSPP/ReadStat implementation source or quarantined corpus was used.


## External SPSS sample (2026-12-06)

- Source: Curtin University UniSkills, *Introduction to SPSS — Getting started*, linked file `SPSS_sample_data_49925533.sav`.
- The file is downloaded only at workflow runtime to the ephemeral GitHub Actions runner, read through haven's documented public API as the black-box expected-value oracle, and passed to `readSpssSav` for comparison.
- It is not committed to the repository and is not included in the uploaded oracle artifact. The pinned SHA-256 is `8eeebf763c93cca89a11d814b1c32be0a36e88cc27845350b75323300597a10b` (1,540 bytes); the workflow verifies it before parsing.
- The university page describes the sample as the data used in its SPSS tutorial. The exact SPSS version and file redistribution license are not stated; therefore this is an externally sourced instructional sample, not a claimed IBM-certified fixture. Do not redistribute.


## Manual binary fixture replay — 2026-12-06

The previously referenced ZIP archive is still unavailable, but current test builders now create file-like payloads and exercise the browser `File.arrayBuffer()` ingestion path:

| Fixture | Bytes | Current SHA-256 | Historical comparison |
|---|---:|---|---|
| `synthetic-sas7bdat.sas7bdat` | 9,216 | `0b11166644462e32144fa7f150c6a72de99d76e63ae168cdeaa39efdfeb655bd` | Matches the recorded archive SHA exactly |
| `synthetic-spss-por.por` | 559 | `fed4cb843c0a9ea54b6af7c2c98eac3a1390688e4bc704d09084edd8ddc77b4a` | New equivalent; historical SHA `392bb6dcb1e4037b5a10b2334f20e3289628353c8e6e3e05f069bfdeaab8d0b9` not reproduced |
| `synthetic-vax-d.sav` | 619 | `133f15745ff441edde6ba20215cbbf4993982612ffbc7c94d8aa5b7f056ba369` | New equivalent; historical SHA `b51a47e8f826f26945387aa1dc8dff8969c02edcb5092cddb437478644fbf425` not reproduced |

All three current payloads pass reader assertions. Only the SAS7BDAT bytes are proven identical to the historical archive record. The original ZIP was not recovered, and the POR/VAX files must not be described as byte-identical to it.


## Microsoft Financial Sample workbook (2026-12-06)

- Source: Microsoft Learn Power BI tutorial links to the Microsoft Financial Sample workbook. Direct redirect URL: `https://go.microsoft.com/fwlink/?LinkID=521962`.
- Workflow downloads it only to the ephemeral runner, uses readxl's public API for expected values, and compares against `readXlsx`. The binary is not committed or uploaded in artifacts.
- Exact workbook revision/license are not stated; the pinned SHA-256 is `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196` (83,418 bytes), verified before parsing. This is a Microsoft-distributed sample, not a claim of certification against every Excel version.


## SAS-distributed Sample_Data_18 (2026-12-06)

- Source: SAS Software public repository `sassoftware/sas-visualanalytics-thirdpartyvisualizations`, pinned commit `b53046682b4e17890aa02e1bfb9a9f690454f44f`, file `samples/D3Thursday/data/Sample_Data_18.sas7bdat` (Git blob SHA `9cb7fa0c4d9a81a9862651d21b270858a40ff2ba`).
- The file is 131,072 bytes and is referenced by a SAS Communities article as the sample dataset for a 3D choropleth visualization. The repository carries an Apache-2.0 license.
- The workflow downloads it only to the ephemeral runner, reads it through haven's public `read_sas` API, and compares against `readSas7bdat`. It is not committed or included in the uploaded oracle artifact. SHA-256 pinned and verified: `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`.

## ANES public SPSS POR acquisition candidates (2026-12-06)

Two official ANES public-use study pages explicitly list downloadable SPSS Portable (`.por`) data:

| Candidate | Official release | Dataset size stated by ANES | Official study page | POR download endpoint |
|---|---|---:|---|---|
| 1948 Time Series | May 3, 1999 | 662 cases × 65 variables | https://electionstudies.org/data-center/1948-time-series-study/ | https://electionstudies.org/anes1948por/ |
| 2010–2012 EGSS Survey 1 | July 11, 2011 | 1,189 completed respondents; 883 variables | https://electionstudies.org/data-center/2010-2012-evaluations-of-government-and-society-study/ | https://electionstudies.org/anes2010_2012egss1por/ |

The EGSS user guide identifies Survey 1 as a cross-sectional October 2010 study and states that the data can be downloaded free of charge from ANES. The ANES Data Center terms require research/statistical use only, prohibit use of respondent identities, and request citation of ANES data/documentation:
- https://electionstudies.org/wp-content/uploads/2018/03/anes_specialstudies_2010-2012_egss_userguide.pdf
- https://electionstudies.org/data-center/

**Acquisition status.** The official study pages and POR links were verified on 2026-12-06. The web retrieval service returned an inaccessible-endpoint error for both POR URLs, and the current container environment could not resolve `electionstudies.org`. No POR bytes were obtained, hashed, inspected, or added to the repository. These are candidate sources only, not fixtures and not interoperability evidence.

**Next step.** Retry acquisition from a network environment that can reach the official ANES download endpoints. If obtained, verify the downloaded file's checksum, retain it only in an ephemeral/private test environment unless redistribution terms are confirmed, parse it through the documented public R `foreign::read.spss` API as a black-box oracle, and compare with `readSpssPor`. Do not use restricted-use ANES files or inspect/respond to individual respondent identities.

## SAS Viya official example-data candidates (2026-12-06)

SAS Institute's official *Example Data Sets for the SAS Viya Platform* page lists three vendor-distributed SAS7BDAT files: `census.sas7bdat`, `class.sas7bdat`, and `crimestats.sas7bdat`. The page states that these files support SAS Cloud Analytic Services programming-guide examples and are provided "as is":
- Listing and terms: `https://support.sas.com/documentation/onlinedoc/viya/examples.htm`
- Census candidate: `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/census.sas7bdat`
- Class candidate: `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/class.sas7bdat`
- Crime statistics candidate: `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/crimestats.sas7bdat`

**Acquisition and validation status (updated 2026-12-06).** The GitHub Actions runner successfully downloaded `census.sas7bdat` from the exact official endpoint. SHA-256: `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`. Run `47598006328` read it through haven 2.6.0's public `read_sas` API and compared it with `readSas7bdat`: 78 rows × 8 columns, 64-bit little-endian, uncompressed; comparison passed. The bytes and oracle TSV remained in runner temporary storage and were not uploaded or committed. The `class` and `crimestats` candidates remain untested. This sample does not close compressed SAS-vendor interoperability.

## SAS 9.4-generated compressed samples hosted by a third party — verified

The pinned public repository `Fred-Wu/anotherSAS7bdat` README identifies two sample files as generated with SAS 9.4:

- `example_rle.sas7bdat`: SAS `COMPRESS=CHAR`, RLE; 20,480 bytes; Git blob `5c9fad1e0b7f44d1e806c815915acc0694167698`.
- `example_rdc.sas7bdat`: SAS `COMPRESS=BINARY`, RDC; 24,576 bytes; Git blob `92436fe24a4699895353be163c10560eacc24e54`.

Source commit: `31c69efe4b99fb608fbe55a8d9b67eaa35b843ef`; raw data URLs:
- `https://raw.githubusercontent.com/Fred-Wu/anotherSAS7bdat/31c69efe4b99fb608fbe55a8d9b67eaa35b843ef/inst/examples/example_rle.sas7bdat`
- `https://raw.githubusercontent.com/Fred-Wu/anotherSAS7bdat/31c69efe4b99fb608fbe55a8d9b67eaa35b843ef/inst/examples/example_rdc.sas7bdat`

The README states that both contain 120 rows with numeric values, Unicode text, dates/times/datetimes, column labels, and ordinary/special missing values. The repository package metadata identifies its license as MIT + file LICENSE. Only these binary files and the README/license metadata are admitted for this test; all parser source code in that repository remains excluded and must not be inspected or used.

The manual format-oracle workflow downloaded the two exact pinned raw files to the ephemeral runner, recorded SHA-256, read them through haven 2.6.0's documented public `read_sas` API, and compared the results with `readSas7bdat`. Run `47598006328` passed both: RLE 120 × 8, SHA-256 `a2d3a7379d7fd0c98694d377cf04a3efbb70f577266ec659d9ce1bca7dba0b40`; RDC 120 × 8, SHA-256 `56ce2381f34aa81ace1b4ce7ab67c274d1e49a5876710ea7cc80f7510019c416`. No fixture is committed or uploaded. These are third-party-hosted sample data described as SAS 9.4-generated, not SAS-vendor-distributed files. Their repository-level MIT + file LICENSE metadata does not establish a separate per-file license or redistribution permission; no redistribution claim is made.


## ARK YLT POR lead recheck (2026-12-06)

The current official ARK YLT dataset page describes SPSS and Stata v14 downloads and lists the SPSS downloads as current dataset links. The inspected older SPSS link resolved to a `.sav` URL (`ylt03w1.sav`), not a `.por` file. The 2024 technical notes describe portable-format availability, creating a documentation discrepancy with the current download page. No POR bytes were acquired, hashed, inspected, or used. The ARK route is therefore not accepted as a real POR fixture. See SOURCE_REGISTER.md IDs ARK-YLT-DATA-001 and ARK-YLT-TECH-001.

## Manual text fixture disposition

The seven files under `test/fixtures/manual/` are described by their README as independently authored, manual-only, and not loaded by Vitest. Their individual provenance is not supported by an external source/license record in the current audit. They are excluded from the binary-reader suite and must not be transferred into rStats.js as-is. Recreate them or confirm their independent authorship and rights before any source-distribution or integration step. This conservative exclusion is separate from the quarantined legacy parser corpus.


## University of Southampton LifeLab POR candidate — acquisition blocked (2026-12-06)

- Dataset: Inskip et al., University of Southampton ePrints record 448205, DOI 10.5258/SOTON/D1606.
- The indexed landing-page metadata explicitly lists `lifelabtrial.por`, 939 kB, as available under Creative Commons Attribution. The record describes a de-identified cluster-randomised trial dataset and also lists DTA and SAV versions.
- This is currently the strongest rights-cleared external POR candidate identified. The dataset is not an IBM SPSS-generated provenance claim unless the repository's own record says so; no such software-version assertion was located.
- Acquisition attempt: official landing page, official REST metadata URL, and OAI-PMH record URL were inaccessible to the current web/container environment (bot-protection/access errors). No direct file ID or validated binary URL was obtained. No file bytes were downloaded, hashed, opened, parsed, or added to the repository.
- Do not guess an EPrints download URL. Retry only from an environment that can access the official record/download page, or obtain the file from the repository via a user-provided download. If used, keep the file ephemeral, do not upload it to Actions artifacts, avoid printing row-level values, and retain the CC BY attribution/citation in the fixture ledger.
