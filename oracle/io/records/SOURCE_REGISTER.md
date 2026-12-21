# Approved source register

Status: policy baseline established 2026-12-05. This register is restrictive: a source not listed here is **not approved** until reviewed and added with a recorded license/status.

**Chronology note (2026-12-06):** This register preserves historical admission decisions. Early ReadStat entries stating that source files had not yet been opened or ports were not yet approved describe the state at that time only. Later dated sections record the user's explicit MIT-source authorization and the exact file scopes subsequently approved/adapted. The later entries supersede those initial status statements only for their named files; they do not approve unlisted ReadStat files or the DTA reader.

## General admission rules

1. Prefer normative standards and official API documentation. Record the exact URL, title, publisher, version/revision (or access date if rolling), relevant section, and license/copyright status before relying on a source.
2. API documentation may be consulted for documented arguments, defaults, return values, warnings, and stated behavior. Do not inspect or copy implementation code, function bodies, generated source, examples that reveal implementation internals, or source links embedded in documentation.
3. A web page being public does not make its code reusable. Do not use code snippets, Stack Overflow answers, blog implementations, GitHub gists, source mirrors, decompiled output, or model-generated recollections as implementation provenance.
4. Permissively licensed code is not automatically admitted. Before any code is used, record exact upstream repository and commit, exact file list, license text, copyright notices, provenance, and affected destination files in `THIRD_PARTY_NOTICES.md`; obtain explicit project approval first. A port must be independently reviewed for scope and must not silently introduce runtime dependencies.
5. Every implementation decision must cite one or more source-register IDs, an independently derived rule, or a black-box experiment ID. If none applies, mark the decision as an unverified project choice and do not describe it as R-compatible.
6. Preserve source snapshots or hashes when licensing permits. For rolling online manuals, record the access date and relevant section; do not imply a historical version that was not captured.

## Approved documentation and standards

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| R-DOC-001 | R Project, *R Data Input*, https://stat.ethz.ch/R-manual/R-devel/library/utils/html/read.table.html | Documented `read.table` / `read.csv` arguments and behavior, row names, header detection, comments, missing values, column classes | API documentation only. Do not follow source links or inspect implementation. Rolling R-devel manual; record target runtime separately. |
| R-DOC-002 | R Project, *Read Data Values* (`scan`), https://stat.ethz.ch/R-manual/R-devel/library/base/html/scan.html | Documented token, quoting, missing-value, separator, decimal, and comment behavior | API documentation only; no function body/source inspection. Rolling R-devel manual. |
| R-DOC-003 | R Project, *R Data Import/Export*, https://www.stat.ethz.ch/R-manual/R-devel/doc/manual/R-data.html | High-level documented import/export conventions and terminology | Textual manual sections only; do not inspect source or copy code examples. Rolling manual. |
| R-DOC-004 | R Project, *Make Syntactically Valid Names*, https://stat.ethz.ch/R-manual/R-devel/library/base/html/make.names.html | Documented `make.names` rules for header repair, reserved words, locale dependence, and uniqueness | API documentation only; do not inspect source or copy code examples. Rolling R-devel manual. |
| R-DOC-005 | R Project, *Read Data Values* (`scan`), https://stat.ethz.ch/R-manual/R-devel/library/base/html/scan.html | Public `scan` arguments, token types, separators, quoting, NA handling, comments, and conversion rules | Documentation text only; do not inspect source or implementation. Rolling R-devel manual. |
| R-DOC-006 | R Project, *Read Text Lines from a Connection* (`readLines`), https://stat.ethz.ch/R-manual/R-devel/library/base/html/readLines.html | Public line-ending, incomplete-final-line, `n`, `warn`, and NUL handling behavior | Documentation text only; do not inspect source or implementation. Rolling R-devel manual. |
| R-DOC-007 | R Project, *Numeric Constants*, https://stat.ethz.ch/R-manual/R-devel/library/base/html/NumericConstants.html | Documented decimal and hexadecimal numeric constants, binary/decimal exponents, special values, overflow/underflow behavior | Textual contract only; no examples, source, or implementation listings. Rolling R-devel manual. |
| R-DOC-008 | R Project, *Convert Data to Appropriate Type* (`type.convert`), https://stat.ethz.ch/R-manual/R-devel/library/utils/html/type.convert.html | Documented automatic logical/integer/numeric/complex/character conversion, `na.strings`, `dec`, `tryLogical`, and decimal/hexadecimal numeric recognition | API documentation prose only; no examples, source links, or implementation listings. Rolling R-devel manual. |
| STATA-DTA-001 | StataCorp, *File formats .dta*, https://www.stata.com/manuals/pfileformatsdta.pdf | Public overview only; explicitly directs programmers to the installed `help dta` file for full technical details | May establish the source-access gate and high-level format context only; not sufficient for implementation. |
| STATA-DTA-002 | StataCorp, *Documentation*, https://www.stata.com/features/documentation/ | States that complete PDF documentation is included with each Stata installation and accessed through the Help menu | Access-path evidence only; not a DTA technical specification. |
| STATA-DTA-003 | StataCorp, StataNow 19 installation qualification report, https://www.stata.com/support/installation-qualification/st19/fail-full.pdf | Lists installed help files `dta_113.sthlp` through `dta_121.sthlp` and their checksums | Evidence that version-specific help files exist in the product distribution; checksum listings contain no format rules and cannot be used as implementation specification. |
| STD-CSV-001 | IETF RFC 4180, https://www.rfc-editor.org/rfc/rfc4180.html | CSV syntax and MIME conventions | Informational RFC, not a universal CSV standard; do not assume all producers conform. |
| STD-ENC-001 | WHATWG Encoding Standard, https://encoding.spec.whatwg.org/ | Encoding labels and byte-decoding behavior, including Shift_JIS | Normative encoding behavior; implementation must be independently written. |

## Not approved

- R source code, R source tarballs, R GitHub mirrors, R-devel source browser, implementation diffs, or function bodies.
- GPL-licensed package source or mirrors (including any source for parsers or import helpers).
- Stack Overflow, blogs, forum answers, gists, copied snippets, generated code, and undocumented implementation folklore.
- Any third-party code whose exact license and provenance have not been recorded and approved.
- The legacy ReactiveStat test corpus as a specification source until its exact origin, authorship, license, and reuse rights are documented. Existing fixtures must be audited before relying on them for new behavior.

## Initial access record

On 2026-12-05, this work consulted the textual public API documentation for R-DOC-001 (`read.table`/`read.csv`) R-DOC-004 (`make.names`), R-DOC-005 (`scan`), and R-DOC-006 (`readLines`), plus RFC 4180 / WHATWG Encoding Standard for file-format and encoding behavior. R-DOC-002 and R-DOC-003 remain approved references but were not used as implementation sources in the steps recorded here. No R source code, package source code, function bodies, or implementation mirrors were opened or retrieved. See `CLEAN_ROOM_EVIDENCE.md` for step-specific evidence and remaining gaps.


## Binary-format documentation and code candidates (not yet implementation-authorized)

The following are workstream candidates, not evidence that their specifications or source files have already been consulted. Before implementation, add exact document editions/revisions, URLs, access dates, and relevant sections. Do not infer permission from a package being listed in cloud-r.

| Candidate ID | Candidate material | Intended use | Current status / restriction |
|---|---|---|---|
| STATA-FMT-001 | StataCorp, *File formats .dta — Description of .dta file format*, https://www.stata.com/manuals/pfileformatsdta.pdf (accessed 2026-12-05) | Confirms cross-platform format goals and that the detailed programmer specification is in Stata system help | Overview only; does not itself provide the full release 102–119 layout. Exact technical sections/manual still required before implementing release-specific structures |
| SAS-XPT-005 | SAS Institute, *Record Layout of a SAS Version 5 or 6 Data Set in SAS Transport (Xport) Format*, https://www.sas.com/content/dam/sasdam/documents/20260302/record-layout-of-a-sas-version-5-or-6-data-set-in-sas-transport-xport-format.pdf (accessed 2026-12-05), pp. 2–6 and 11–12 | 80-byte record structure, NAMESTR fields, row-data padding, missing-value markers, IBM numeric field representation | Public specification; text/layout only, independently implement. Do not copy the sample C conversion routines printed later in the paper |
| SAS-XPT-008 | SAS Institute, *Record Layout for a SAS Version 8 or 9 Data Set in SAS Transport Format*, https://www.sas.com/content/dam/sasdam/documents/20260302/record-layout-of-a-sas-version-8-or-9-data-set-in-sas-transport-format.pdf (accessed 2026-12-05), pp. 2–10 | V8 headers, NAMESTR extension, long variable names/labels, LABELV8/LABELV9 sections, OBSV8 header, numeric fields | Public technical specification; record layout and prose only, independently implement |
| SAS-XPT-LOC | Library of Congress, *SAS Transport File Format (XPORT) Family*, https://www.loc.gov/preservation/digital/formats/fdd/fdd000464.shtml (accessed 2026-12-05) | Independent format description and references to V5/V8 specifications | Secondary reference; use to cross-check, not replace SAS specifications |
| SPSS-FMT-LOC | Library of Congress, *SPSS System Data File Format Family (.sav)*, https://www.loc.gov/preservation/digital/formats/fdd/fdd000469.shtml (accessed 2026-12-05) | Format family overview; records that no official public specification is available and describes ZSAV as compressed SAV-family data | Secondary overview only; not sufficient as a complete implementation specification |
| OOXML-XLSX-376 | Ecma International, ECMA-376, 5th edition (2021-12), https://ecma-international.org/publications-and-standards/standards/ecma-376/ (accessed 2026-12-05) | Office Open XML vocabularies, packaging, and SpreadsheetML parts; identify relevant Part 1 and Part 2 clauses before coding | Normative standard; use text/specification only, independently implement |
| OOXML-XLSX-MS | Microsoft Learn, *Structure of a SpreadsheetML document*, https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/structure-of-a-spreadsheetml-document (accessed 2026-12-05) | Workbook/sheet relationships and key SpreadsheetML parts | Documentation only; SDK code samples are not implementation sources |
| OOXML-XLSX-STR | Microsoft Learn, *Working with the shared string table*, https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/working-with-the-shared-string-table (accessed 2026-12-05) | Shared string table semantics and cell index references | Documentation only; no SDK implementation code used |
| READSTAT-MIT-001 | WizardMac/ReadStat, commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`; `LICENSE` blob `2e12343c1183277ae05c304fae47e9e1f234dd12`; https://github.com/WizardMac/ReadStat | Candidate source for a narrowly scoped port of SAS7BDAT and potentially other binary readers | MIT license text inspected at the pinned commit; README confirms SAS7BDAT, XPORT, Stata DTA 104–119, SPSS POR/SAV/ZSAV coverage. **Initial file-scope audit only; port not yet approved.** At commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, directory listings identified the SAS7BDAT reader and RLE/RDC decompressor files. Only opening snippets of `readstat_sas7bdat_read.c`, `readstat_sas_rle.c`, `readstat_sas_rdc.c`, `readstat_sas.c`, `ieee.c`, and `readstat.h` were inspected; no code was copied. Full dependency and per-file provenance audit is still required. In particular, `src/sas/ieee.c` states that its routines are modified versions from SAS publication TS-140; exclude it from a port unless its independent reuse terms are established. Before porting, inspect exact source-file headers and dependency/license provenance, select a minimal file set, and record all copied/derived files in THIRD_PARTY_NOTICES.md. Do not copy unrelated readers. |
| FOREIGN-PACKAGE | R recommended package `foreign` | Format inventory only | Not approved as an implementation source; no package source may be read |
| HAVEN-PACKAGE | R package `haven` | Format inventory only | Not approved as an implementation source; no package source may be read |
| READXL-PACKAGE | R package `readxl` | Format inventory only | Not approved as an implementation source; no package source may be read |

## Format scope decisions

- The first binary API target is browser-compatible byte input (`ArrayBuffer` or typed-array view) with a common DataFrame result; the parser must not require Node-only file APIs.
- Runtime dependencies remain zero. Development dependencies, including transitive development dependencies, are permitted and remain subject to license and vulnerability audits.
- `.xls`/BIFF, Minitab, Systat, dBase, ARFF, EpiInfo, RDS, and workspace files are outside the initial implementation scope.
- No assertion is made here that cloud-r's package list proves the relevant package source or binary reference fixtures are present in any oracle image. That availability must be checked separately before relying on it.


### Findings recorded 2026-12-05

- StataCorp's public `.dta` overview confirms cross-platform format design but points to Stata's in-product help for the programmer-level details. Therefore, it is not enough by itself to implement all releases 102–119. Keep the release matrix blocked until the exact technical specification is available.
- SAS publishes separate V5 and V8 transport descriptions. V8 supports longer names, labels, and character values than V5; do not assume a V5 parser can simply accept V8 records.
- The Library of Congress describes SPSS SAV as proprietary and states that no official public specification is available. ZSAV is part of the SAV family and compresses the data section. Public summary material alone is insufficient for a full clean-room parser.
- ReadStat's MIT license was inspected at pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`. Its README advertises SAS7BDAT, XPORT, Stata DTA 104–119, and SPSS POR/SAV/ZSAV. No ReadStat implementation source file was opened. The code-port gate remains closed until per-file provenance and dependencies are audited.

- ECMA-376 identifies separate SpreadsheetML and Open Packaging Conventions parts. XLSX therefore requires both ZIP package traversal and relationship-aware XML parsing; a worksheet-only XML parser is insufficient. Shared strings are optional in valid SpreadsheetML, so inline strings must also be supported.


### ReadStat SAS7BDAT initial file map (path inventory only)

At pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, the relevant directory listing included:
- `src/sas/readstat_sas7bdat_read.c` — blob `9eeb5a70dabdf0a4070d9e8068a751f5f134cad6`
- `src/sas/readstat_sas_rle.c` — blob `b52bca97d6b8f552c132375d2a91d5b1eb35b126`
- `src/sas/readstat_sas_rle.h` — blob `6960a98de3e7c25d61780b004bcedd9bce1a6be1`
- `src/sas/readstat_sas_rdc.c` — blob `e82b4bb742d6e1ac284636c03e419987ac4bd52e`
- `src/sas/readstat_sas_rdc.h` — blob `3de19cb47be9ccc969d2e2d7f2a8ba3526af4833`
- `src/sas/readstat_sas.c` — blob `c19337239c7ad09e38e7bc4921a5af0e962267f5`
- `src/sas/readstat_sas.h` — blob `d10e35109dbdfa44cc58fc9e80a8188707968d1f`

This is a candidate map, not a complete dependency closure. No implementation has been copied or translated. Before approving a port, recursively resolve every helper dependency and inspect its license/provenance; replace platform-specific C I/O and iconv behavior with independently implemented browser APIs rather than importing native runtime dependencies.


### Additional ReadStat source audit — decompression subset

- `src/sas/readstat_sas_rle.c` and `src/sas/readstat_sas_rdc.c` were inspected in full at the pinned commit. Only their decompression functions were adapted. Their compressor functions are excluded.
- The TypeScript layer adds mandatory expected output length, a 64 MiB default allocation cap, typed-array slice handling, strict bounds checks, and exact decoded-length validation.
- The SAS7BDAT parser itself remains unapproved. It imports ReadStat's parser framework, iconv, conversion, allocation, writer, and metadata helpers; those dependencies require a separate scope and license audit.
- A search result surfaced the `sas7bdat` CRAN package vignette under CC BY-SA 3.0. It is not an approved implementation source and has not been used to derive code or test vectors; the project will not copy its prose or examples. Prefer official/independently licensed format material for parser behavior.


| IBM-HFP-001 | IBM, *Floating-point numbers*, z/OS 3.1 documentation, https://www.ibm.com/docs/en/zos/3.1.0?topic=point-floating-numbers (accessed 2026-12-05) | IBM hexadecimal floating-point representation, sign, characteristic, fraction, and radix-16 exponent | Official architecture documentation; mathematical representation only |
| SAS-HFP-001 | SAS Institute, *31437 - Binary floating point data representation usage*, https://support.sas.com/kb/31/437.html (accessed 2026-12-05) | SAS-specific confirmation of IBM sign/exponent/fraction field widths and formula | Public technical note; formula only, no implementation code |

### SAS XPORT V5 numeric conversion implementation notes

- SAS-XPT-005 specifies that transport numeric values use IBM hexadecimal double representation and that shorter numeric fields are right-truncated from the 8-byte form. It also documents the special missing markers in the first byte.
- IBM-HFP-001 and SAS-HFP-001 establish the value formula: sign × fraction × 16^(characteristic − 64), with the fraction field interpreted as a radix-16 fraction. The implementation derives this formula directly from the published representation and does not use SAS's sample C routines.
- The V5 record layout does not provide an explicit observation count in the documented NAMESTR or observation header. The final 80-byte record may be space-padded. Therefore, row-count inference requires care and must not silently treat ambiguous padding as observations.


### SAS XPORT V8 additional scope

- SAS-XPT-008 documents distinct V8 header signatures (`LIBV8`, `MEMBV8`, `DSCPTV8`, `NAMSTV8`, `OBSV8`), six-digit variable counts, 32-byte long variable names, long labels up to 256 characters, and label/format extension records.
- NAMESTR remains 140 bytes in V8. The extended fields are the 32-byte long name and a two-byte label length; extended label and format/informat text is carried in LABELV8/LABELV9 sections.
- Numeric representation and 80-byte data-record padding remain the same as V5.


| HAVEN-XPT-DOC-001 | haven official reference documentation, *Read and write SAS transport files*, https://haven.tidyverse.org/reference/read_xpt.html (accessed 2026-12-05) | Public `write_xpt(data, path, version=5|8, ...)` API contract used only to generate black-box oracle fixtures | Documentation only; no package source used as implementation input |

### Oracle-only package access

- The format-oracle workflow installs binary distributions of `foreign`, `haven`, and `readxl` solely to check availability/version and execute documented public APIs as black-box oracles.
- No package source is inspected or linked into the JavaScript library. These R packages are not runtime or development dependencies of rDataIO.js.
- The workflow is a GitHub Actions Ubuntu environment, not the user's cloud-r image. It cannot establish which packages or fixture files are present in cloud-r.

### Search-result source exposure record

A web search result unexpectedly included a short source excerpt from `tidyverse/haven/R/haven-sas.R`. The source page was not opened or clicked, the excerpt was not used to derive the XPORT parser or test expectations, and no further source was inspected. The V5/V8 implementations predate this search and are based on SAS's published format specifications. Treat that source result as excluded material; future implementation work must continue to avoid haven/foreign/readxl source code.


| OOXML-XLSX-DATE-001 | Microsoft Support, *Date systems in Excel*, https://support.microsoft.com/en-us/excel/date-systems-in-excel (accessed 2026-12-05) | 1900/1904 date system origins and serial day interpretation | Official user documentation; date-system semantics only |
| OOXML-XLSX-DATE-002 | Microsoft Learn, *[MS-XLS] Date1904*, https://learn.microsoft.com/en-us/openspecs/office_file_formats/ms-xls/4a5e900a-0eb0-4355-8fc1-81aab8f46e8b (accessed 2026-12-05) | Date1904 flag semantics: 1900 serial 1 origin and 1904 serial 0 origin | Official file-format documentation; corroborative date-system reference |

### XLSX implementation notes

- XLSX is treated as an Open Packaging Convention ZIP package containing SpreadsheetML XML parts. The reader follows workbook relationships to the selected worksheet and reads shared strings and styles only when present.
- ZIP methods 0 (stored) and 8 (deflate) are supported. Deflate is decoded with the platform `DecompressionStream("deflate-raw")`; no ZIP or XML runtime dependency is introduced.
- Excel date conversion reads the workbook's 1900/1904 setting and applies the 1900 leap-year compatibility discontinuity. The implementation preserves the fictitious 1900-02-29 as a string rather than coercing it into a JavaScript Date.
- No XLSX parser source, readxl source, or other third-party parser code was used.


| READXL-DOC-001 | readxl official reference, *Read xls and xlsx files*, https://readxl.tidyverse.org/reference/read_excel.html (accessed 2026-12-05) | Public `read_excel(path, sheet, col_names, ...)` API contract used for black-box oracle comparisons | Documentation only; no readxl source code used |


| READSTAT-SPSS-COMPRESS-001 | WizardMac/ReadStat, pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, `src/spss/readstat_sav_compress.c` blob `b28e0f9cd679b0bef95e732ec57eb99db64dd535` | SPSS SAV compressed-row control-byte semantics (codes 0, 252–255, bias-coded numeric values, literal 8-byte values, blank string chunks, system-missing marker) | MIT-licensed source; decompression function only is an approved narrow port candidate |
| READSTAT-ZSAV-BLOCK-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_zsav_read.c` blob `3a2e4cc65f49fc70f3e191c898e4934cdf30d2c0` | ZSAV header/trailer block table and zlib-compressed block handling | MIT-licensed source; block layout semantics only; replace zlib C API with browser-native DecompressionStream |
| READSTAT-SPSS-STRUCT-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_sav.h` blob `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1` and `src/spss/readstat_spss.h` blob `dc5201ca5d10de9ebdef74a627e4acce3f4e5389` | SAV dictionary/header constants and system-missing bit pattern | MIT-licensed source; format constants/structure reference only |

### SPSS decompression source-scope decision

- Only `sav_decompress_row` from `readstat_sav_compress.c` and the zlib block framing described by `zsav_read_compressed_data` are in scope for this narrow step.
- No SAV dictionary parser, POR parser, writer, iconv conversion, CKHashTable, allocator, or general ReadStat callback framework is approved by this entry.
- The JavaScript decompressor uses explicit row lengths and output caps; ZSAV uses the browser-native zlib-wrapped `DecompressionStream("deflate")` API rather than a runtime zlib dependency.


| READSTAT-SAV-READER-001 | WizardMac/ReadStat, pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, `src/spss/readstat_sav_read.c` blob `0d5ab2eefc2370d2467c7dabd81318aeef1d4fac` | SAV header/dictionary record framing, variable labels/missing values, value-label associations, info subtypes, row layout | MIT-licensed source; only the documented narrow parser subset is approved for adaptation |
| READSTAT-SAV-CTX-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_sav.c` blob `629e1e9082582897d62e38ae6f9ea7959d8864d1` | Header signature/layout/compression initialization and missing-value defaults | MIT-licensed source; context initialization semantics only |
| READSTAT-SAV-NAMES-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_sav_parse.rl` blob `9e9737d079218b928b1bddbcdc08041cf915a2a9` | Long variable-name info record key/value grammar | MIT-licensed source; tab-delimited short-name=long-name record grammar only |

### SAV parser source-scope decision

- The implementation scope is a browser-native SAV reader for basic numeric/string variables, variable labels, discrete/range user-missing definitions, value labels, long variable names, and compression modes 0/1/2.
- Adapt only the relevant record structures and behaviors from the pinned MIT files above. Use `TextDecoder` instead of iconv, `Map` instead of CKHashTable, and browser-native APIs instead of C I/O/allocators.
- Do not port multiple-response parsing, display parameter parsing, timestamp grammar, generated format parsers, very-long-string records (>255 bytes), long-string value-label/missing-value records, writers, or generic ReadStat framework code in this step.


| HAVEN-SAV-DOC-001 | haven official reference, *Read and write SPSS files*, https://haven.tidyverse.org/reference/read_spss.html (accessed 2026-12-05) | Public `write_sav(compress = "none"|"byte"|"zsav")`, `read_sav(user_na=...)`, and labelled_spss API contracts used only for black-box oracle generation/comparison | Documentation only; no haven source code used |


| READSTAT-POR-READER-001 | WizardMac/ReadStat, pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, `src/spss/readstat_por_read.c` blob `1f7c06a82f068032e3c815be5ca8397d3872e653` | POR tag records, variables, labels, missing-value records, and file-data loop | MIT-licensed source; candidate for a separate POR port |
| READSTAT-POR-NUMBER-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_por.c` blob `2210869d9361a4e130f993ea2fef3792a4d91b46` | Base-30 numeric conversion and exact binary comparison helpers | MIT-licensed source; numerical conversion algorithm candidate |
| READSTAT-POR-GRAMMAR-001 | WizardMac/ReadStat, same pinned commit, `src/spss/readstat_por_parse.rl` blob `7afb5905611ab63186cb62e6ade5eff67ddbce8b` | Base-30 text token grammar | MIT-licensed source; grammar reference only |

### POR scope decision

- POR is a separate tagged text/binary hybrid format and is not parsed by `readSpssSav`.
- A future POR reader will need the base-30 decimal conversion and tag grammar; it must not assume that SAV record structures apply.
- No POR code has been ported yet. Native iconv, CKHashTable, and C allocation/I/O are not approved dependencies.


| READSTAT-DTA-READER-001 | WizardMac/ReadStat, pinned commit `0fc1b47a6728ad9f195f535bf9192e0da20e6895`, `src/stata/readstat_dta_read.c` blob `5fdb34891ff56a53e67f37721e4f535a28d81e58` | DTA header/map/descriptors, data rows, value-label tables, strL sections, missing-value decoding | MIT-licensed source; candidate for a narrowly scoped reader adaptation |
| READSTAT-DTA-STRUCT-001 | WizardMac/ReadStat, same pinned commit, `src/stata/readstat_dta.h` blob `61e2bf8189734b066aac21fc64e84c3091b4c7c7` and `src/stata/readstat_dta.c` blob `0f35aaa7970c0c9f3c98822c691b10ba6a5e077d` | Version/type codes, header structures, numeric missing sentinels, strL structures | MIT-licensed source; format constants/structures reference |
| READSTAT-DTA-TIMESTAMP-001 | WizardMac/ReadStat, same pinned commit, `src/stata/readstat_dta_parse_timestamp.rl` blob `4fb7e42ca05f2eaa06ef67180f54eae8d2c4ff77` | Stata timestamp grammar | MIT-licensed source; timestamp grammar only |

### DTA version coverage finding

At the pinned ReadStat commit, `dta_format_is_supported()` accepts versions 104, 105, 108, 110, 111, 113, 114, 115, 117, 118, and 119. It does **not** cover 102 or 103. The requested 102/103 legacy formats therefore require a separate implementation path; do not claim full 102–119 coverage from a ReadStat port alone. Versions not listed in this accepted set are not assumed to be valid target releases without a separate format specification.

No DTA implementation code has been ported yet. The next audit must resolve the minimum helper dependencies and inspect the old 102/103 format separately before any code is admitted.


## Additional binary-format documentation reviewed (2026-12-05)

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPSS-POR-PSPP-001 | GNU PSPP Manual, *Portable File Format*, https://pspp.benpfaff.org/manual/portable (accessed 2026-12-05), sections Portable File Characters through Portable File Data | Textual description of the 464-byte header, translation table, 80-column line convention, base-30 scalar encoding, record tags, dictionary records, labels, missing values, and case data | Documentation text only. The manual states that its description is informed in part by historical source code and an examined file corpus; no PSPP source code, parser code, or corpus files may be consulted or copied. Treat undocumented/ambiguous cases as unsupported until independently validated. |
| SPSS-POR-PRONOM-001 | The National Archives, PRONOM fmt/997, *SPSS Portable Data Format*, https://pronom.nationalarchives.gov.uk/fmt/997 (accessed 2026-12-05) | Independent file identification and high-level header signature corroboration | Secondary format registry only; not a complete parser specification. |
| STATA-FMT-002 | StataCorp, *File formats .dta — Description of .dta file format*, https://www.stata.com/manuals/pfileformatsdta.pdf (accessed 2026-12-05) | Confirms cross-platform design and directs implementers to Stata system help for full technical details | Overview only. The public PDF does not contain the release-specific layout. DTA implementation remains blocked until the full official help dta technical specification for the targeted releases is obtained and registered. |

### SAS7BDAT specification status

No official public SAS7BDAT technical specification was located in this review. The public sas7bdat vignette is licensed CC BY-SA 3.0 and remains excluded from MIT-bound implementation input. This paragraph predates the user's explicit authorization in Step 036. The exact ReadStat MIT parser/header files listed in READSTAT-SAS7BDAT-001 through -004 are now approved for adaptation; unlisted files and transitive helpers are not implicitly approved. The pre-existing RLE/RDC decompressor approval remains separately recorded.


## ReadStat MIT parser source approval — SAS7BDAT (2026-12-05)

**User authorization:** the user explicitly approved use of ReadStat code under its MIT license as an implementation/porting source for this project.

| ID | Pinned source | Blob | Approved use |
|---|---|---|---|
| READSTAT-SAS7BDAT-001 | `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895:src/sas/readstat_sas7bdat_read.c` | `9eeb5a70dabdf0a4070d9e8068a751f5f134cad6` | Adapt SAS7BDAT page, pointer, subheader, metadata, row, deleted-row and moved-row parser logic into TypeScript |
| READSTAT-SAS7BDAT-002 | `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895:src/sas/readstat_sas.c` | `c19337239c7ad09e38e7bc4921a5af0e962267f5` | Adapt header layout, endianness, page sizing and charset-code mapping |
| READSTAT-SAS7BDAT-003 | `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895:src/sas/readstat_sas.h` | `d10e35109dbdfa44cc58fc9e80a8188707968d1f` | Use constants and packed layout definitions |
| READSTAT-SAS7BDAT-004 | `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895:LICENSE` | `2e12343c1183277ae05c304fae47e9e1f234dd12` | MIT license and attribution; full notice is retained in THIRD_PARTY_NOTICES.md |

The upstream repository README identifies ReadStat as an MIT-licensed C library and lists SAS7BDAT among its supported readers. The exact pinned LICENSE file was fetched and inspected; it grants permission to use, copy, modify, merge, publish, distribute, sublicense and sell, subject to retaining the copyright and permission notice. No additional parser/helper files are being implicitly approved by this table. Existing RLE/RDC approvals remain separate and are cross-referenced in THIRD_PARTY_NOTICES.md.

**Implementation status:** the initial TypeScript adaptation is in `src/sas7bdat.ts`; the public entry point is `readSas7bdat`. A newly authored synthetic fixture is in `test/sas7bdat.test.ts`. No vendor-produced real-world fixture has yet been added.


## ReadStat MIT parser source approval — SPSS SAV extended records (2026-12-05)

The user's explicit authorization to use ReadStat MIT code includes these additional functions from the same pinned `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895` source set:

| Source | Blob | Adapted behavior |
|---|---|---|
| `src/spss/readstat_sav_read.c` | `0d5ab2eefc2370d2467c7dabd81318aeef1d4fac` | Very-long-string width integration; subtype 21 long-string value labels; subtype 22 long-string missing values |
| `src/spss/readstat_sav_parse.rl` | `9e9737d079218b928b1bddbcdc08041cf915a2a9` | Subtype 14 variable-name/width record grammar |
| `src/spss/readstat_sav.h` | `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1` | Subtype constants 14, 21, 22 |

The MIT notice in THIRD_PARTY_NOTICES.md remains applicable. No Ragel-generated C parser was copied; the TypeScript record parser was authored using bounded reads and the documented record grammar. No GPL source was consulted.


## ReadStat MIT parser source approval — standalone SPSS POR (2026-12-05)

The user's explicit approval for ReadStat MIT code also covers a standalone SPSS Portable parser. The following exact files were reviewed at `WizardMac/ReadStat@0fc1b47a6728ad9f195f535bf9192e0da20e6895`:

| Source | Blob | Adapted scope |
|---|---|---|
| `src/spss/readstat_por_read.c` | `1f7c06a82f068032e3c815be5ca8397d3872e653` | 80-column input handling, header/check sequence, record tags, dictionary records, labels, missing values and row stream |
| `src/spss/readstat_por.c` | `2210869d9361a4e130f993ea2fef3792a4d91b46` | Portable character translation tables only; no C bignum converter copied |
| `src/spss/readstat_por_parse.rl` | `7afb5905611ab63186cb62e6ade5eff67ddbce8b` | Base-30 numeric token grammar |
| `src/spss/readstat_por.h` | `308e6f02748bd872c4323c597b1177c17950cbb4` | Portable context and translation-table semantics |
| `src/spss/readstat_spss.h` | `dc5201ca5d10de9ebdef74a627e4acce3f4e5389` | SPSS shared format identifiers and variable metadata conventions |

Implementation is `src/spss-por.ts`, exported as `readSpssPor`. Its BigInt rational-to-binary64 converter is authored in TypeScript and is not copied from ReadStat's arbitrary-precision C implementation. MIT notice and exact upstream pin are retained in THIRD_PARTY_NOTICES.md.

## SPSS VAX floating-point format references (2026-12-05)

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPSS-SYSFILE-FMT-001 | GNU PSPP Developers Guide, System File Format, machine integer information record, https://pspp.benpfaff.org/~blp/pspp-master/20250128142313/source/dev-guide/html_node/Machine-Integer-Info-Record.html (accessed 2026-12-05) | Establishes SPSS floating-point representation code 3 as DEC VAX E and records the machine endianness field | Documentation only. A search-result excerpt from a PSPP implementation-source page appeared incidentally during source discovery; that page was not opened, and the excerpt was not used as an implementation input or copied. |
| SPSS-SYSFILE-FMT-002 | GNU PSPP Developers Guide, System File Format, https://pspp.benpfaff.org/manual/system-file.html (accessed 2026-12-05) | Describes the 64-bit `flt64` system-file fields, IEEE/IBM/VAX floating-point formats, header `bias` field, system missing value, HIGHEST and LOWEST sentinels, and the distinction between integer endianness and floating-point representation | Documentation only; no PSPP implementation source or test corpus used. |
| SPSS-SYSFILE-FMT-003 | GNU PSPP Developers Guide, Machine Floating-Point Info Record, https://pspp.benpfaff.org/~blp/pspp-master/20250128142313/source/dev-guide/html_node/Machine-Floating_002dPoint-Info-Record.html (accessed 2026-12-05) | Describes the subtype 4 record containing raw SYSMIS, HIGHEST and LOWEST floating-point values | Documentation only; no parser or writer implementation used. |
| VAX-D-USGS-001 | Baker, L. M. (2005, rev. 2010), libvaxdata: VAX Data Format Conversion Routines, U.S. Geological Survey Open-File Report 2005-1424, Version 1.2, https://pubs.usgs.gov/of/2005/1424/of2005-1424_v1.2.pdf (accessed 2026-12-05), especially pp. 3–5 | Public technical description of VAX F/D/G/H layouts, 16-bit word byte order, D-floating exponent bias and normalized fraction, zero/dirty-zero/reserved-operand encodings, and VAX-to-IEEE conversion considerations | Documentation only. The report's bundled libvaxdata source archive and code listings are not implementation inputs; no conversion routine was copied. |
| VAX-D-INTEL-001 | Intel Fortran Compiler Developer Guide, Supported Native and Non-Native Numeric Formats, https://www.intel.com/content/www/us/en/docs/fortran-compiler/developer-guide-reference/2024-1/supported-native-and-non-native-numeric-formats.html (accessed 2026-12-05) | Independent confirmation that VAXD uses little-endian VAX D_float for 8-byte REAL values | Documentation only; no compiler implementation or source code consulted. |

### VAX implementation boundary

The SAV reader's code-3 numeric path is interpreted as 64-bit VAX D-floating, with the file's VAX word layout accepted only when the SAV integer layout is little-endian. The implementation is limited to uncompressed rows. The exact byte-level special-value sentinels are compared before conversion. Reserved operands are rejected as malformed numeric data rather than silently converted to zero. Binary64 conversion is performed by exact significand construction followed by the JavaScript BigInt-to-Number rounding step and power-of-two scaling; no external conversion routine is ported.


### Excluded research material and clean-room note

During source discovery, two VAX architecture manuals with restrictive/confidential notices were opened during initial research and then excluded from the permitted implementation basis: VSI, *VAX MACRO and Instruction Set Reference Manual* (2019), https://vmssoftware.com/docs/VAX_MACRO_INSTRUCTION_SET_REF.pdf; and DEC, *VAX-11 System Reference Manual*, Revision 5 (1979), https://bitsavers.trailing-edge.com/pdf/dec/vax/archSpec/VAX-11_System_Reference_Manual_Rev5_Feb79.pdf. They are excluded from the approved source set because of those notices. No text or source code was copied; the format facts relied upon for the committed decoder are independently documented in the registered public USGS Open-File Report and Intel format documentation. Search-result excerpts from a Rust VAX conversion library's source page also appeared incidentally; the source page was not opened and no code or algorithm from it was used. These exposures are disclosed here rather than treated as approved source material.

## SPSS multiple-response set records (2026-12-05)

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPSS-SYSFILE-MRSETS-001 | GNU PSPP Developers Guide, *System File Format*, Multiple Response Sets Records, https://pspp.benpfaff.org/manual/system-file.html (accessed 2026-12-05), section 14 | Public description of extension-record subtypes 7 and 19, byte-counted fields, set kinds, counted values, labels, and member variable names | Documentation only. Do not inspect PSPP implementation source or its test corpus. Treat undocumented or ambiguous encodings as unsupported. |

### Multiple-response set implementation boundary

- Only the documented subtype 7 (C multiple-category and D multiple-dichotomy with variable-label categories) and subtype 19 (E multiple-dichotomy with counted-value categories) text formats are eligible.
- Counted values and labels are length-prefixed byte strings; lengths must be interpreted as byte counts before decoding with the file's declared encoding.
- Preserve the declared variable names as stored (lowercase short names per the specification); do not infer or rewrite them through long-name mappings.
- Do not infer semantics for unknown category codes, malformed records, or undocumented variants.


## SPSS data-file and variable attributes (2026-12-05)

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPSS-SYSFILE-ATTR-001 | GNU PSPP Developers Guide, System File Format, Data File and Variable Attributes Records (subtypes 17 and 18), https://pspp.benpfaff.org/manual/system-file.html (accessed 2026-12-05) | Public record structure and text-payload semantics, including repeated subtype-18 records, quoted values, LF delimiters, and variable-role attribute naming | Documentation only. No PSPP implementation source or other parser source consulted. |


| SPSS-SYSFILE-CASECOUNT-001 | GNU PSPP Developers Guide, System File Format, Extended Number of Cases Record (subtype 16), https://pspp.benpfaff.org/manual/system-file.html (accessed 2026-12-05) | Defines the extension record header, size/count, marker value 1, and signed 64-bit case-count field; documents the header's 32-bit count limitation | Documentation only. No PSPP implementation source, ReadStat source, or third-party parser consulted. |


| PKWARE-ZIP64-001 | PKWARE, *APPNOTE.TXT — .ZIP File Format Specification*, version 6.3.10 (2022-11-01), https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT, sections 4.3.7–4.3.9, 4.4.4, 4.4.7–4.4.9, 4.3.14–4.3.16 and 4.5.3 (accessed 2026-12-05; ZIP local/central consistency sections reviewed 2026-12-06) | Local file header field layout; general-purpose bit 3 and data-descriptor semantics; CRC-32 and compressed/uncompressed sizes; ZIP64 end-of-central-directory record and locator; 64-bit entry counts/sizes/offsets; and conditional 0x0001 extended-information extra-field ordering | Public format specification. Used as a format description only; no ZIP implementation source or library code consulted. Local-header CRC/size consistency is checked only when bit 3 is clear; when bit 3 is set, the local values are deferred and the central-directory values are used. |


## Additional source access record — 2026-12-06

- Re-opened R-DOC-001, *R Data Input* (rolling R-devel manual), and consulted only its textual argument, Details, and Value sections for documented header, separator, blank-line, fill, comment, quoted-field, and empty-input behavior. No examples, source links, or implementation listings were consulted.
- Re-opened STD-CSV-001, IETF RFC 4180 (October 2005), and consulted §2 (CSV grammar and quoted-field rules) and §3 (MIME/header parameter notes). The RFC is Informational and explicitly states it is not a universal formal CSV standard.
- Re-opened STD-ENC-001, WHATWG Encoding Standard (Living Standard, last updated 2026-11-20), and consulted §4.2 (encoding names/labels) and §12.3.1 (Shift_JIS decoder) for encoding-label and decoding-contract review. This does not establish the library's UTF-8-first auto-detection heuristic as a standard requirement.
- Accessed only documentation prose. No source code, implementation examples, mirrors, or function bodies were opened.

- Clarification for the 2026-12-06 encoding audit: STD-ENC-001 also includes TextDecoder fatal-mode and BOM handling in §§7.1–7.2, UTF-8 decoder behavior in §8.1, and Shift_JIS decoding in §12.3.1. The standard defines decoding but not the project's UTF-8-first automatic detection heuristic.

- Additional 2026-12-06 consultation: R-DOC-004, *Make Syntactically Valid Names*, textual Description, Arguments, and Details sections only (invalid-character replacement, leading prefix, reserved words, uniqueness, and locale dependence). No examples, source links, or implementation material were used.


## Additional source access record — 2026-12-06 (scan numeric compatibility)

- Re-opened R-DOC-002, *Read Data Values* (`scan`), and consulted only the argument and Details prose for `what`, `na.strings`, blank fields, numeric/integer tokens, and conversion of out-of-range integer values. No examples or source links were used.
- Added R-DOC-007, *Numeric Constants*, to the allowlist and consulted only its Description and Details prose for hexadecimal mantissas, optional binary exponents, decimal exponents, special values, and overflow/underflow behavior. No examples or implementation source were consulted.


## Additional source access record — 2026-12-06 (delimited numeric inference)

- Added/consulted R-DOC-008, *Convert Data to Appropriate Type* (`type.convert`), and reviewed only its Description, Arguments, and Details prose for the documented conversion order, missing tokens, `tryLogical`, and decimal/hexadecimal numeric recognition.
- Reconfirmed R-DOC-001's statement that `read.table` uses `type.convert` when `colClasses` is not supplied, and R-DOC-007's documented hexadecimal mantissa and binary exponent grammar. No examples, source links, function bodies, or implementation listings were consulted.


## Additional source access record — 2026-12-06 (Stata DTA specification gate)

- Opened the official StataCorp *File formats .dta* PDF (STATA-DTA-001). Its text states that the up-to-date programmer details are in the system help file `help dta`; the public PDF itself is only an overview.
- Opened StataCorp's official Documentation page (STATA-DTA-002), which states that complete documentation is included with each Stata installation and accessed from the Help menu.
- Reviewed the StataNow 19 installation qualification report (STATA-DTA-003). It lists the presence and checksums of `dta_120.sthlp` and `dta_121.sthlp` in addition to older version-specific help files. This establishes the existence of newer help documents, not the contents of those format specifications.
- Attempted to access StataCorp's official online `help.cgi?dta_119` endpoint; it was inaccessible through the available browser interface. No third-party format descriptions, parser implementations, or mirrored source code were used.
- Decision: DTA implementation remains blocked until the official programmer help files/specification for the target versions can be read. The current 102–119 target scope must be reconfirmed in light of StataNow 19's 120/121 help files.


## Additional oracle-only package access record — 2026-12-06

- Reviewed successful format-oracle workflow run `47537942487` / artifact `15940122911`. The runner used binary distributions of foreign 0.8.86, haven 2.5.4, and readxl 1.4.3. It generated XPORT V5/V8 and SPSS SAV/ZSAV files via documented haven public APIs and read the readxl package's datasets.xlsx sample via `readxl::read_excel()`.
- The XPORT V5/V8, SAV none/byte/ZSAV, and XLSX comparisons passed in the workflow. The artifact checksums were verified after download. This is black-box API evidence only, not vendor-generated file evidence.
- No package source, C implementation, or third-party parser source was opened. The R packages remain oracle-only and are not runtime dependencies or implementation sources.


| HAVEN-SAS-DOC-001 | haven official reference documentation, *Write SAS files*, https://haven.tidyverse.org/reference/write_sas.html (accessed 2026-12-06) | Public `write_sas(data, path)` and `read_sas(data_file)` API contract used only to generate and independently round-trip SAS7BDAT black-box oracle fixtures; version 2.6.0 or later is required because the writer was restored in 2.6.0 | Documentation only; no haven source code, implementation details, or code examples used. The output is an R-public-API oracle, not a SAS-vendor-generated file. |


| CURTIN-SPSS-SAMPLE-001 | Curtin University UniSkills, *Introduction to SPSS — Getting started*, https://uniskills.curtin.edu.au/digital/spss/getting-started/ (accessed 2026-12-06); linked file https://uniskills.library.curtin.edu.au/assets/docs/SPSS_sample_data_49925533.sav | Externally hosted SPSS `.sav` instructional sample. The page describes entering the example data in SPSS and offers the resulting sample data file; used as a read-only external interoperability fixture. | Downloaded at test time only to the ephemeral Actions runner; never committed or included in uploaded artifacts. File version and redistribution license are not stated; do not redistribute or describe as an IBM-certified conformance file. The public page is provenance, not a license grant. |


| MICROSOFT-FINANCIAL-SAMPLE-001 | Microsoft Learn, *Tutorial: From Excel workbook to a Power BI report in Microsoft Teams*, https://learn.microsoft.com/en-us/power-bi/create-reports/service-from-excel-to-stunning-report (accessed 2026-12-06); linked workbook https://go.microsoft.com/fwlink/?LinkID=521962 | Microsoft-distributed Financial Sample workbook, read-only external XLSX interoperability sample. | Downloaded at test time only to ephemeral Actions runner; not committed or included in oracle artifacts. Exact workbook revision and redistribution license are not stated; SHA-256 pinned and verified: `c3f17156ab7c192571ecfc742e88c16a4b7243a4d4b4a420fcb68dec44e10196` (83,418 bytes). Do not redistribute or describe as an Excel-version certification fixture. |


| STATA-DTA-HELP-001 | StataCorp, *File formats .dta — Description of .dta file format*, https://www.stata.com/manuals/pfileformatsdta.pdf (accessed 2026-12-06) | Official public format overview. StataCorp explicitly says the up-to-date programmer documentation is the installed `help dta` system-help file, which contains all programmer details. | The public PDF is not a complete specification for current versions 120/121. Do not implement those versions from third-party source code or undocumented inference; obtain the official Stata help file from a licensed Stata installation or an authorized copy first. |


| SAS-SAMPLE-001 | SAS Software, `sassoftware/sas-visualanalytics-thirdpartyvisualizations`, commit `b53046682b4e17890aa02e1bfb9a9f690454f44f`, `samples/D3Thursday/data/Sample_Data_18.sas7bdat` (blob `9cb7fa0c4d9a81a9862651d21b270858a40ff2ba`); referenced by SAS Communities article *Animating a 3D Choropleth Over Time with #D3Thursday*, https://communities.sas.com/t5/SAS-Communities-Library/Animating-a-3D-Choropleth-Over-Time-with-D3Thursday/ta-p/572453 | SAS-distributed SAS7BDAT sample from the SAS Software GitHub organization. Repository-level Apache-2.0 license; no separate binary notice observed. | Downloaded only at test time to ephemeral runner; not committed or uploaded. File is 131,072 bytes; SHA-256 pinned and verified: `f7f06632bf9dcef7dad0623a6fefe6bb561045154d3bab73117fbcfc79c69f35`. Treat as SAS-distributed sample, not a certification of all SAS versions or options. |


| IBM-SPSS-SAMPLE-001 | IBM Documentation, *Sample Files*, SPSS Statistics 32.0, https://www.ibm.com/docs/en/spss-statistics/32.0.0?topic=system-sample-files (accessed 2026-12-06) | Official documentation states that the sample data files are installed under the product's `Samples` directory, with per-language subdirectories, and lists example `.sav` files. | The page documents installed samples but does not provide direct public binary downloads; no IBM sample binary was obtained. It does not list a portable `.por` sample. Use only to record the vendor-sample access path, not as implementation specification. |


## SAS compression public documentation

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SAS-COMPRESS-001 | SAS Institute, *SAS 9.4 Data Set Options: Reference*, `COMPRESS= Data Set Option`, https://support.sas.com/documentation/cdl/en/ledsoptsref/69751/HTML/default/n014hy7167t2asn1j7qo99qv16wa.htm (accessed 2026-12-06) | Candidate public documentation for `COMPRESS=NO/YES/CHAR/BINARY` and the YES/CHAR-to-RLE, BINARY-to-RDC mapping | Only the official search-result excerpt was accessible; opening the full page failed. The excerpt states the mapping, but treat this as provisional until the full documentation page can be reviewed. No SAS implementation source or examples revealing internals were accessed. Algorithm implementation remains separately attributed to the approved MIT ReadStat decompressor files.

## Dataset fixture candidates — metadata only (2026-12-06)

These entries are acquisition/provenance leads, not parser specifications or approved implementation sources. No binary sample was downloaded or inspected during this review.

| ID | Source | Intended use | Current status / restriction |
|---|---|---|---|
| DATA-FIXTURE-001 | American National Election Studies, *1948 Time Series Study*, https://electionstudies.org/data-center/1948-time-series-study/ ; ANES FAQ, https://electionstudies.org/faq/ | Candidate real-world SPSS Portable (.POR) regression fixture | Official study page lists a POR download and 662 cases / 65 variables. Linked endpoint `https://electionstudies.org/anes1948por/` was inaccessible with available tools. ANES FAQ describes public-release datasets as public goods and permits dissemination of derived datasets with attribution; confirm the specific file's current terms and attribution before storing or redistributing it. Candidate only; not yet acquired. |
| DATA-FIXTURE-002 | HRSA National Practitioner Data Bank, https://www.npdb.hrsa.gov/resources/publicData.jsp | Candidate SPSS Portable public-use data | Excluded from repository fixtures unless the Data Use Agreement is explicitly reviewed; current terms include restrictions on re-identification and reposting. No agreement was accepted and no file was downloaded. |
| DATA-FIXTURE-003 | memisc vignette, *Analysing the American National Election Study of 1948*, https://cran.r-project.org/web/packages/memisc/vignettes/anes48.html | Lead for a package-bundled `NES1948.POR` sample | Vignette reports 67 variables / 662 cases, while the official ANES page reports 65 variables / 662 cases. Bundled-data provenance/licensing and the version difference are unresolved. No package archive or implementation source was downloaded or opened. Not approved for fixture use pending review. |


## Excluded-source access incident — 2026-12-06

- A web-open action intended to inspect a search result for a compressed SAS7BDAT sample instead opened the GitHub mirror of the excluded `cran/sas7bdat` vignette: `https://github.com/cran/sas7bdat/blob/master/vignettes/sas7bdat.rst`.
- The browser displayed the document's format-description sections (page/header/pointer/compression overview). No source-code/software-prototype section was opened, no parser implementation code was viewed, and no information from this document was used in any implementation or test change. The initial 64-bit RLE/RDC fixtures and pointer-offset code were committed before this access. Later 64-bit moved-row tests were authored from existing project-owned helpers and parser code without using the excluded document.
- This document remains excluded from MIT-bound implementation input and is quarantined. Do not consult, cite for implementation decisions, or derive future code/tests from it. The source-register exclusion remains in force.

| DATA-FIXTURE-004 | American National Election Studies, *2010–2012 Evaluations of Government and Society Study*, https://electionstudies.org/data-center/2010-2012-evaluations-of-government-and-society-study/ ; EGSS Methodology Report and User's Guide, https://electionstudies.org/wp-content/uploads/2018/03/anes_specialstudies_2010-2012_egss_userguide.pdf ; ANES Data Center terms, https://electionstudies.org/data-center/ | Candidate real-world SPSS Portable (.POR) regression fixture for Survey 1 | Official study page lists Survey 1's July 11, 2011 POR release; guide states 1,189 completed respondents / 883 variables and free download. Linked endpoint `https://electionstudies.org/anes2010_2012egss1por/` was inaccessible with available tools. Data Center terms require research/statistical use, prohibit use of respondent identities, and request citation. Candidate only; no binary obtained, no checksum, no fixture added. |


## Additional excluded-source exposure — 2026-12-06

- During a search for a small compressed SAS7BDAT sample, a search result surfaced a code excerpt from the pandas SAS7BDAT reader implementation (`https://github.com/pandas-dev/pandas/blob/main/pandas/io/sas/sas7bdat.py`). The implementation page was not opened; only the search-result snippet was displayed.
- No information from that third-party parser snippet was used in code, tests, or format decisions. The sample data link `airline.sas7bdat` was not downloaded or used; its provenance/redistribution status was not independently verified.
- The pandas reader implementation remains excluded. Do not open, consult, quote, or derive future implementation work from it. This exposure occurred after the Step 147 code/test head. No implementation-code changes followed; later 64-bit moved-row tests were authored from existing project-owned helpers and parser code without using the surfaced snippet.

| DATA-FIXTURE-005 | SAS Institute, *Example Data Sets for the SAS Viya Platform*, https://support.sas.com/documentation/onlinedoc/viya/examples.htm | Vendor-distributed SAS7BDAT sample `census.sas7bdat` | Official SAS page lists the file for SAS Viya programming-guide examples and provides it "as is". GitHub Actions run `47598006328` successfully downloaded the exact census URL `https://support.sas.com/documentation/onlinedoc/viya/exampledatasets/census.sas7bdat`, SHA-256 `5a6b6cd7225ee9c836b4ffb3cc3885b321909c66285b3e775b0924b5fb21c916`, and compared it through haven 2.6.0 public `read_sas` against `readSas7bdat`: 78 rows × 8 columns, 64-bit little-endian, uncompressed. File remained temporary to the runner and was not uploaded/committed. The listed `class` and `crimestats` samples remain untested. This verifies one SAS-distributed uncompressed sample only; compressed vendor-file coverage remains open. |

## Stata DTA format documentation — scope research

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPEC-DTA-001 | StataCorp, *[P] File formats .dta*, Stata 19 Programming Reference Manual (2025), https://www.stata.com/manuals/pfileformatsdta.pdf | Official overview of Stata's cross-platform native/foreign dataset model and the existence of evolving DTA format versions | The public PDF explicitly directs programmers to the installed Stata help dta system-help file for the complete technical specification. The public PDF alone is insufficient for implementation. No Stata installation/help file was available in this session; no third-party reader source or implementation was consulted. DTA implementation remains blocked pending the full official help specification and explicit version 120/121 scope decision. |


## SAS 9.4 compressed binary fixture source

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| DATA-FIXTURE-006 | Jianyun Wu, `Fred-Wu/anotherSAS7bdat`, pinned commit `31c69efe4b99fb608fbe55a8d9b67eaa35b843ef`, `inst/examples/example_rle.sas7bdat` (blob `5c9fad1e0b7f44d1e806c815915acc0694167698`) and `inst/examples/example_rdc.sas7bdat` (blob `92436fe24a4699895353be163c10560eacc24e54`); package README describes both as SAS 9.4-generated using `COMPRESS=CHAR` (RLE) and `COMPRESS=BINARY` (RDC). Package metadata: MIT + file LICENSE. | Third-party-hosted SAS 9.4-described SAS7BDAT sample data, used only as binary inputs and compared against haven's documented public `read_sas` API; not claimed as SAS-vendor-distributed. | The repository also contains ReadStat-derived parser code; that code is explicitly excluded and must not be opened, downloaded, inspected, or used. Only the two binary files and README/license metadata are in scope. Fetch raw files by the pinned commit directly; do not download or extract the source archive. Keep samples in the ephemeral Actions runner, do not commit or upload them. The sample files have no separate per-file license statement; package license metadata is MIT + file LICENSE, but no redistribution claim is made. Both comparisons passed in run `47598006328`: RLE 120 × 8, SHA-256 `a2d3a7379d7fd0c98694d377cf04a3efbb70f577266ec659d9ce1bca7dba0b40`; RDC 120 × 8, SHA-256 `56ce2381f34aa81ace1b4ce7ab67c274d1e49a5876710ea7cc80f7510019c416`. |


| SPSS-SYSFILE-ENCODING-001 | GNU PSPP Developers Guide, System File Format, Character Encoding Record, https://pspp.benpfaff.org/~blp/pspp-master/20250128142313/source/dev-guide/pspp-dev.html (accessed 2026-12-06); GNU PSPP System File Format manual, https://pspp.benpfaff.org/manual/system-file.html | Defines extension subtype 20 as a byte-counted encoding-name record (size 1, count bytes); describes IANA encoding names, optional presence in older files, and the relationship with machine integer character_code | Documentation only. No PSPP source code, parser implementation, or test corpus consulted. Used only to validate the documented record shape and optionality. |


## Post-merge audit references and sample-acquisition triage (2026-12-06)

| ID | Source | Permitted use | Restrictions / outcome |
|---|---|---|---|
| SPSS-POR-LOC-001 | Library of Congress, *SPSS Portable File, ASCII encoding*, https://www.loc.gov/preservation/digital/formats/fdd/fdd000468.shtml (accessed 2026-12-06) | Independent format identification, encoding/header overview, and corroboration that no official public IBM specification is identified | Secondary format description only; not a complete implementation specification. Used during sample/source triage, not to derive new parser code. |
| SPSS-POR-FSD-001 | Finnish Social Science Data Archive, *Opening SPSS Portable files in R*, https://www.fsd.tuni.fi/en/data/misc/spss-portable-r/ (accessed 2026-12-06) | Identify a public archive route and documented public-API workflow for opening archive-distributed POR files | The page is a usage guide, not a data license or sample download. Individual archive datasets have separate access/use terms; no file was acquired from this route. |
| SPSS-POR-PRINCETON-001 | Princeton University Stata online training, *Dealing with public opinion data*, https://swh.princeton.edu/~otorres/Stata/ascii.htm (accessed 2026-12-06) | Identify the cited LAT 2007-544 SPSS portable teaching example and its acquisition route | The page says the data are obtained through the Roper Center study collection and require Princeton email/access. Not treated as an openly reusable sample; no file acquired. |
| SPEC-DTA-001 (rechecked) | StataCorp, *[P] File formats .dta*, Stata 19 Programming Reference Manual (2025), https://www.stata.com/manuals/pfileformatsdta.pdf (rechecked 2026-12-06) | Official high-level overview and explicit pointer to the installed `help dta` file for complete technical detail | Still insufficient for implementation. Obtain the complete official system-help specification for the chosen release and record the exact release/version before designing or coding a reader. No 120/121 scope decision yet. |

Sample acquisition outcome: no candidate POR file was accepted because a directly downloadable file and clear test/reuse terms were not established. Do not infer permission from a page being public or from a dataset being described as educational/open. Continue searching for an explicit public-domain/CC-licensed sample or obtain a user-supplied file with permission to use it for compatibility testing.


## SPSS POR black-box oracle public API sources (2026-12-06)

| ID | Source | Permitted use | Restrictions |
|---|---|---|---|
| SPSS-POR-PSPP-CLI-001 | GNU PSPP User Manual, *Converting Files with pspp convert*, https://pspp.benpfaff.org/manual/invoking/pspp-convert.html (accessed 2026-12-06) | Public command-line API contract for converting SPSS system files and portable files; output format selected by `.por` extension | Public CLI documentation only. Do not inspect PSPP parser/writer source, internal functions, test code, or implementation details. |
| SPSS-POR-PSPP-OUT-001 | GNU PSPP User Manual, *Output Driver Configuration — Portable File Output*, https://pspp.benpfaff.org/manual/invoking/output.html (accessed 2026-12-06) | Confirms the public output driver can produce SPSS portable `.por` files | Public user documentation only; no implementation source or internal format behavior beyond the documented interface. |
| SPSS-POR-PSPP-LICENSE-001 | Free Software Foundation, *GNU PSPP*, https://www.gnu.org/software/pspp/ (accessed 2026-12-06) | Records PSPP's GPLv3-or-later license for test-tool inventory and separation from the MIT runtime package | PSPP is installed only as a transient external CI oracle; it is not copied, linked, bundled, or redistributed by this project. |
| SPSS-POR-HAVEN-API-001 | haven official reference documentation, `write_sav()` and `read_sav()`, https://haven.tidyverse.org/reference/read_spss.html (accessed 2026-12-06) | Public API to create an authored synthetic SAV input and independently read the PSPP-converted SAV round-trip for expected-value generation | Public API only. No haven source code or internal implementation was consulted. |

### Oracle fixture scope

The CI oracle fixture is authored in this repository as a small synthetic dataset, written to SAV through haven's public API, converted to POR and back to SAV through PSPP's documented `pspp-convert` CLI, then read through haven's public API. The TypeScript POR reader is compared against the round-trip values and selected metadata. This produces an actual PSPP-written POR file, but it is not an IBM SPSS-produced archival dataset; vendor-specific IBM SPSS interoperability remains a separate open gate.

### Execution record for registered POR oracle sources — 2026-12-06

The manual CI oracle using SPSS-POR-PSPP-CLI-001, SPSS-POR-PSPP-OUT-001, SPSS-POR-PSPP-LICENSE-001, and SPSS-POR-HAVEN-API-001 passed in workflow run #163 (`47649675052`). The runner reported GNU PSPP 2.0.0; the authored 4-row/4-column fixture produced an 820-byte POR file, and the rDataIO.js reader matched the PSPP→SAV→haven public API round-trip output. This records successful use of the registered public interfaces, not a claim that PSPP implementation source was inspected or that IBM SPSS vendor-file compatibility is established.


## ARK SPSS sample-source recheck (2026-12-06)

| ID | Source | Permitted use | Restrictions / outcome |
|---|---|---|---|
| ARK-YLT-DATA-001 | ARK, *Young Life and Times Survey — Datasets*, https://www.ark.ac.uk/ARK/ylt/datasets/ (accessed 2026-12-06) | Identify the official public dataset download page and its stated availability/citation expectations | Current page labels the downloads as SPSS datasets and Stata v14 datasets. The inspected SPSS download links resolve to `.sav` endpoints (e.g. 2003 `ylt03w1.sav`), not `.por`. The page says data are freely available at no charge and asks users to acknowledge the survey. No POR file was obtained; not a POR fixture. |
| ARK-YLT-TECH-001 | ARK, *Young Life and Times Survey 2024 Technical Notes*, https://www.ark.ac.uk/ylt/2024/tech24.pdf (accessed 2026-12-06) | Historical documentation of data availability and the survey's SPSS portable download description | This PDF describes a portable-file download, which differs from the current dataset page's linked `.sav` endpoint. The discrepancy is unresolved; no file was downloaded or treated as a POR candidate. |

The current ARK route is not accepted as a real POR sample. A separate 2021 article describing older YLT datasets as portable files is a historical lead only; it does not establish that a currently downloadable `.por` file exists or grant redistribution rights.


## University of Southampton CC BY POR dataset candidate (2026-12-06)

| ID | Source | Permitted use | Restrictions / status |
|---|---|---|---|
| SOTON-LIFELAB-DATA-001 | University of Southampton ePrints, *Datasets for “A cluster-randomised controlled trial of the LifeLab education intervention to improve health literacy in adolescents”*, DOI 10.5258/SOTON/D1606, https://eprints.soton.ac.uk/448205/ (accessed 2026-12-06) | Dataset landing-page metadata, format identification, and stated Creative Commons Attribution license for the listed POR/SAV/DTA files | Landing-page search result identifies `lifelabtrial.por` (939 kB) as CC BY. The dataset contains de-identified adolescent trial responses; use only under the dataset's stated CC BY terms, preserve attribution/citation, and do not attempt re-identification. This is a strong candidate for ephemeral compatibility testing; do not commit/redistribute the file without checking the exact license deed/version and attribution requirements. |
| SOTON-EPRINTS-REST-001 | University of Southampton ePrints REST record endpoint, https://eprints.soton.ac.uk/rest/eprint/448205.xml (accessed 2026-12-06) | Retrieve official record metadata and stable document/file identifiers needed to locate the already-listed POR file | Metadata retrieval only; no EPrints server source or implementation code. The endpoint is an exposed repository interface; its full API contract is not officially documented. If the endpoint is inaccessible, do not guess file URLs or IDs. |

Discovery note: the dataset was first identified by a web search result before these IDs were registered. This is a source-registration order deviation and is recorded in CLEAN_ROOM_EVIDENCE.md. No file bytes or implementation code have yet been accessed.


| SOTON-OAI-001 | University of Southampton ePrints OAI-PMH 2.0 endpoint, https://eprints.soton.ac.uk/cgi/oai2 (accessed 2026-12-06) | Retrieve the official repository record's public metadata and document/file identifiers for DOI 10.5258/SOTON/D1606 | Metadata protocol only; no repository software source. Use only to resolve the already-registered public CC BY dataset file; if the endpoint is blocked, stop rather than guess a download path. |

### Acquisition attempt result — 2026-12-06

The University of Southampton landing-page search record explicitly lists `lifelabtrial.por` (939 kB) under Creative Commons Attribution. It is a materially stronger candidate than the earlier unlicensed/inaccessible leads. However, the ePrints landing page, official REST metadata endpoint, and OAI-PMH GetRecord endpoint all returned inaccessible/bot-protection errors from the current web/container environment. The direct binary URL and stable file ID could not be recovered from an accessible official response. No guessed URL was attempted, and no POR bytes were downloaded, hashed, parsed, or committed. The file is therefore a rights-cleared candidate but not yet an acquired fixture. Because the dataset contains de-identified adolescent trial responses, any future validation must remain ephemeral, avoid exposing row-level data, and preserve the required dataset attribution.

## 2026-12-08 (rStats.js 1.37.0): the Stata DTA gate resolved

The complete programmer documentation is public as Stata's online help (the same text as the installed `help dta`
files): it was read, not copied into the repository (StataCorp's work).

| ID | Source | Content | Use |
|---|---|---|---|
| STATA-DTA-HELP-118 | StataCorp, Stata online help `dta` (StataNow 19), https://www.stata.com/help.cgi?dta (read 2026-12-08) | Format 118 in full: header, map, types, names, sort list, formats, value-label names, variable labels, characteristics, data, strLs (GSO), value labels; missing-value codes; byte orders | Implementation of 117 to 121 (src/io/stata-dta.ts) |
| STATA-DTA-HELP-OLD | The same help for `dta_113`, `dta_114`, `dta_115`, `dta_117` (read 2026-12-08) | Formats 113, 114, 115 (fixed layout, expansion fields, value labels) and 117 | Implementation of 113 to 117 |
| STATA-DTA-HELP-NEW | The same help for `dta_119`, `dta_120`, `dta_121` (read 2026-12-08) | Format 119 (4-byte K, 4-byte sort list, 3 + 5-byte strL references), 120 and 121 (alias variables, type 65525) | Implementation of 119 to 121 |
| STATA-DATETIME-HELP | Stata online help `datetime`, https://www.stata.com/help.cgi?datetime (read 2026-12-08) | %td, %tc, %tC (leap seconds; the example 1,579,598,146,120 %tC = 1,579,598,122,120 %tc) | The conversion of dates in readDta |

`dta_102` to `dta_112` are not published ("help for dta_1xx not found"): formats 104 to 111 were adapted from the
ReadStat files READSTAT-DTA-READER-001 and READSTAT-DTA-STRUCT-001 above (read at the pinned commit, blob hashes
checked on 2026-12-08); 102 and 103 are not read. The timestamp grammar (READSTAT-DTA-TIMESTAMP-001) was not used: the
timestamp is skipped. See experiments/dta137-log.md and THIRD_PARTY_NOTICES.md.
