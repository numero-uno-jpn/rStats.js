# Third-party notices and dependency audit

Last full license audit: 2026-12-05
Metadata consistency rechecked: 2026-12-06 (no runtime dependency changes)

## Product source

- No third-party implementation code outside the explicitly listed, notice-preserved MIT-licensed ReadStat adaptations has been incorporated into `src/`.
- No R or GPL-licensed package source has been read or incorporated.
- Runtime dependencies: none declared in `package.json`.
- The implementation uses platform APIs such as `TextDecoder`; it does not bundle an encoding library.

## Development tooling

| Package | Declaration | Role | Release treatment |
|---|---|---|---|
| TypeScript | `5.9.3` | Build/typecheck only | Not shipped as runtime code |
| Vitest | `5.1.2` | Test runner only | Not shipped as runtime code |

Committed lockfile: `package-lock.json` (lockfileVersion 3), commit `7a84bb2cc92a26da64f9175539be06f05cd5baf5`. Direct development tools are TypeScript `5.9.3` (Apache-2.0) and Vitest `5.1.2` (MIT). The lockfile contains 63 package records: MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1; no license metadata is missing. See `DEPENDENCY_LICENSES.md` for the exact package/version inventory. These packages are development-only and are not bundled into runtime output. The post-upgrade npm audit in CI run `47473833864` reported zero known vulnerabilities.

## CI actions

The GitHub workflows pin these workflow dependencies by full commit SHA; each upstream repository's `LICENSE` file was checked and identifies MIT:

| Action | Release tag | Pinned commit | License |
|---|---|---|---|
| `actions/checkout` | `v7.0.1` | `3d3c42e5aac5ba805825da76410c181273ba90b1` | MIT |
| `actions/setup-node` | `v7.2.0` | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` | MIT |
| `actions/upload-artifact` | `v7.0.2` | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | MIT |

These are workflow dependencies, not bundled product code.

## License

The repository includes an MIT `LICENSE` for project-authored material. This notice file does not claim that unresolved historical test fixtures or any unreviewed third-party materials are covered by that license. See `FIXTURE_PROVENANCE.md` and `SOURCE_REGISTER.md`.

## ReadStat — SAS RLE and RDC decompression routines

- Project: ReadStat
- Upstream repository: https://github.com/WizardMac/ReadStat
- Pinned upstream commit: `0fc1b47a6728ad9f195f535bf9192e0da20e6895`
- License: MIT
- License file blob: `2e12343c1183277ae05c304fae47e9e1f234dd12`
- Upstream files consulted and adapted:
  - `src/sas/readstat_sas_rle.c` — blob `b52bca97d6b8f552c132375d2a91d5b1eb35b126`
  - `src/sas/readstat_sas_rdc.c` — blob `e82b4bb742d6e1ac284636c03e419987ac4bd52e`
- Scope: decompression routines only. Compression routines, C I/O, allocation wrappers, and unrelated parser code are not included.
- Adaptation: the decompression state machines are translated into TypeScript with bounded Uint8Array output, explicit expected output length, strict malformed-input checks, and browser-native APIs. This is a port/adaptation of the above MIT-licensed routines, not a clean-room independent implementation.
- Upstream copyright notice: Copyright (c) 2013-2016 Evan Miller (except where otherwise noted).
- Required MIT permission and warranty text is reproduced below.

### MIT License

Copyright (c) 2013-2016 Evan Miller (except where otherwise noted)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.


## ReadStat — SPSS SAV row decompression and ZSAV block framing

- Project: ReadStat
- Upstream repository: https://github.com/WizardMac/ReadStat
- Pinned upstream commit: `0fc1b47a6728ad9f195f535bf9192e0da20e6895`
- License: MIT (the full MIT text and copyright notice are reproduced in the preceding ReadStat section).
- Upstream files consulted and adapted:
  - `src/spss/readstat_sav_compress.c` — blob `b28e0f9cd679b0bef95e732ec57eb99db64dd535`; only `sav_decompress_row` logic.
  - `src/spss/readstat_zsav_read.c` — blob `3a2e4cc65f49fc70f3e191c898e4934cdf30d2c0`; ZSAV zlib block framing and size checks only.
  - `src/spss/readstat_sav.h` — blob `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1`; constants/record definitions consulted.
  - `src/spss/readstat_spss.h` — blob `dc5201ca5d10de9ebdef74a627e4acce3f4e5389`; missing-value constants consulted.
- Scope: TypeScript adaptation of the compressed-row decoder and the zlib block decompression boundary. No SAV dictionary parser, POR parser, writer, native zlib, iconv, CKHashTable, allocator, or ReadStat callback framework is included.
- Adaptation: use browser-native DataView/Uint8Array and `DecompressionStream("deflate")`, with mandatory expected lengths and bounded output. This is an explicitly licensed MIT code adaptation, not a clean-room independently authored algorithm.


## ReadStat — SPSS SAV dictionary and row-reader subset

- Project: ReadStat
- Upstream repository: https://github.com/WizardMac/ReadStat
- Pinned upstream commit: `0fc1b47a6728ad9f195f535bf9192e0da20e6895`
- License: MIT (the full MIT text and copyright notice are reproduced in the preceding ReadStat section).
- Source files consulted/adapted:
  - `src/spss/readstat_sav_read.c` — blob `0d5ab2eefc2370d2467c7dabd81318aeef1d4fac`; selected SAV record framing, variable/value-label/missing-value handling, and row layout.
  - `src/spss/readstat_sav.c` — blob `629e1e9082582897d62e38ae6f9ea7959d8864d1`; header signature/layout/compression semantics.
  - `src/spss/readstat_sav_parse.rl` — blob `9e9737d079218b928b1bddbcdc08041cf915a2a9`; long variable-name key/value grammar.
  - `src/spss/readstat_sav.h` — blob `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1`; packed SAV record structures and subtype constants.
  - `src/spss/readstat_spss.h` — blob `dc5201ca5d10de9ebdef74a627e4acce3f4e5389`; missing-value bit patterns and variable metadata structure.
- Scope: narrow TypeScript adaptation for standard numeric/string variables, variable labels, discrete/range user-missing values, value-label associations, long variable names, and compression modes 0/1/2.
- Exclusions: multiple-response sets, variable display records, date/timestamp parser, generated format parser, very-long-string (>255 byte) extensions, long-string value-label/missing-value extensions, native iconv, CKHashTable, C allocation/I/O, writers, and general ReadStat framework.
- Adaptation: browser `ArrayBuffer`/typed arrays, `DataView`, `TextDecoder`, and JavaScript `Map`; SAV/ZSAV decompression primitives are reused from `src/spss-compression.ts`.


## ReadStat — SAS7BDAT page, dictionary, and row reader

- Project: ReadStat — https://github.com/WizardMac/ReadStat
- Pinned upstream commit: `0fc1b47a6728ad9f195f535bf9192e0da20e6895`
- License: MIT; upstream `LICENSE` blob `2e12343c1183277ae05c304fae47e9e1f234dd12`. The full MIT copyright and permission notice is reproduced in the first ReadStat section above.
- Upstream implementation files consulted and adapted:
  - `src/sas/readstat_sas7bdat_read.c` — blob `9eeb5a70dabdf0a4070d9e8068a751f5f134cad6`; page traversal, subheader pointer decoding, row/column metadata extraction, moved-row references, deleted-row bitmaps, and data-row dispatch.
  - `src/sas/readstat_sas.c` — blob `c19337239c7ad09e38e7bc4921a5af0e962267f5`; file-header layout, byte order, page/header sizing, and SAS encoding-code mapping.
  - `src/sas/readstat_sas.h` — blob `d10e35109dbdfa44cc58fc9e80a8188707968d1f`; page/subheader signatures, pointer layouts, and compression marker constants.
  - `src/sas/readstat_sas_rle.c` — blob `b52bca97d6b8f552c132375d2a91d5b1eb35b126`; already listed in the SAS decompressor section above.
  - `src/sas/readstat_sas_rdc.c` — blob `e82b4bb742d6e1ac284636c03e419987ac4bd52e`; already listed in the SAS decompressor section above.
- Adapted TypeScript file: `src/sas7bdat.ts`. This is a port/adaptation of the upstream MIT parser state machine and format constants, not a clean-room implementation.
- Scope in this initial implementation: SAS7BDAT headers, 32-/64-bit page structures, little-/big-endian decoding, metadata text blobs, row-size/column-size/name/attribute/format subheaders, uncompressed data pages, mixed pages, deleted-row bitmaps, moved-row references, and RLE/RDC row dispatch. Browser-native `ArrayBuffer`, `DataView`, `TextDecoder`, and `Uint8Array` replace ReadStat I/O, iconv, and allocator infrastructure.
- Exclusions at this stage: SAS catalog files, indexes, uncommon/undocumented subheader variants, SAS-specific tagged-missing metadata, exhaustive legacy encoding aliases, and independently acquired vendor-produced real-file fixtures. Unsupported cases must fail explicitly rather than be silently treated as ordinary data.
- No ReadStat C runtime, C I/O layer, iconv implementation, allocator, callback framework, writer, or non-MIT source is included.


### SPSS SAV extended dictionary records — additional adaptation scope

The existing SAV dictionary-reader attribution above also covers the following additional functions from the same pinned MIT source files:
- `src/spss/readstat_sav_read.c` (blob `0d5ab2eefc2370d2467c7dabd81318aeef1d4fac`): subtype 21 long-string value-label records, subtype 22 long-string missing-value records, and very-long-string width metadata handling.
- `src/spss/readstat_sav_parse.rl` (blob `9e9737d079218b928b1bddbcdc08041cf915a2a9`): subtype 14 very-long-string key/width grammar.
- `src/spss/readstat_sav.h` (blob `c7729dac0d4d05a27a4f10c4b9bd40684d3455f1`): subtype identifiers 14, 21, and 22.

The TypeScript implementation in `src/spss-sav.ts` parses these extension records with bounds-checked byte cursors and native `TextDecoder`; the original Ragel state machine is not copied. The upstream format semantics and record grammar are adapted under the MIT license. The long-string row layout is represented as 32 eight-byte slots per 255-byte storage group, with the final padding byte omitted from each group when constructing the returned string. This behavior is covered by a newly authored synthetic fixture; vendor-produced real-file verification is still pending.


## ReadStat — standalone SPSS Portable (POR) reader

- Project: ReadStat — https://github.com/WizardMac/ReadStat
- Pinned upstream commit: `0fc1b47a6728ad9f195f535bf9192e0da20e6895`
- License: MIT; upstream LICENSE blob `2e12343c1183277ae05c304fae47e9e1f234dd12`. The full MIT notice is retained above.
- Source files consulted/adapted:
  - `src/spss/readstat_por_read.c` — blob `1f7c06a82f068032e3c815be5ca8397d3872e653`; portable header, 80-column input handling, record dispatch, dictionary, labels, missing values and case stream.
  - `src/spss/readstat_por.c` — blob `2210869d9361a4e130f993ea2fef3792a4d91b46`; portable character translation tables only. Its arbitrary-precision converter and C runtime are not copied.
  - `src/spss/readstat_por_parse.rl` — blob `7afb5905611ab63186cb62e6ade5eff67ddbce8b`; base-30 numeric token grammar.
  - `src/spss/readstat_por.h` — blob `308e6f02748bd872c4323c597b1177c17950cbb4`; format context fields and character conversion semantics.
  - `src/spss/readstat_spss.h` — blob `dc5201ca5d10de9ebdef74a627e4acce3f4e5389`; shared SPSS format identifiers and variable metadata conventions.
- Adapted TypeScript file: `src/spss-por.ts`. This is a separately implemented POR reader; it does not invoke or wrap the SAV/ZSAV reader.
- Numeric conversion: the base-30 grammar and token semantics are adapted, while exact rational-to-binary64 rounding is implemented in TypeScript using BigInt. The ReadStat bignum source is not copied.
- No ReadStat C runtime, iconv implementation, hash table, allocator, callback framework, Ragel-generated parser, writer, or GPL source is included.


## 2026-12-06 metadata consistency recheck

- Recomputed the committed package-lock metadata inventory: 63 non-root package records; MIT 46, Apache-2.0 3, MPL-2.0 12, ISC 1, BSD-3-Clause 1; zero missing license fields. This matches DEPENDENCY_LICENSES.md exactly.
- Confirmed package.json and package-lock root declarations both contain only TypeScript 5.9.3 and Vitest 5.1.2 as development dependencies; no runtime dependencies are declared.
- Corrected the development tooling version table above. No package or lockfile changes were made; the 2026-12-05 npm audit result remains the latest recorded vulnerability scan.
- Added source-level ReadStat MIT notice pointers to the SAV and POR TypeScript reader files. Full license text and exact upstream file/commit inventory remain in this notice file.


## Active binary-only package scope (2026-12-06)

The initial CSV/delimited/encoding/line/scan implementation is not part of the active package. Its original files and initial test/specification records are preserved only as inert `.txt` files under `quarantine/legacy-text-input/` because their historical corpus provenance is unresolved. They are not exported by `src/index.ts`, compiled by the active TypeScript project, or included in the active Vitest suite. Do not copy these quarantine records into an MIT release or the rStats.js integration. A future text reader must be independently implemented and separately reviewed. The ReadStat MIT-derived notices below apply only to the exact binary reader source files enumerated in their respective sections.

## Source-file attribution cross-check — 2026-12-06

The five TypeScript modules that contain the enumerated ReadStat MIT adaptations now each carry a source-level pointer to this notice:
- `src/sas-compression.ts`
- `src/spss-compression.ts`
- `src/sas7bdat.ts`
- `src/spss-sav.ts`
- `src/spss-por.ts`

This is an attribution consistency check only; it does not expand the adapted upstream file/function scope listed above. The exact upstream commit, file blobs, MIT copyright, and permission text remain unchanged.


## Post-merge attribution and provenance checkpoint — 2026-12-06

The active source entry point and attribution headers were rechecked after PR #1 was squash-merged:

- `src/index.ts` exports binary readers and shared binary helpers only; no text/CSV/line/scan API is exported.
- The five active TypeScript modules that carry ReadStat adaptation notices remain:
  - `src/sas-compression.ts`
  - `src/spss-compression.ts`
  - `src/sas7bdat.ts`
  - `src/spss-sav.ts`
  - `src/spss-por.ts`
- Each of those modules contains a source-level pointer to this notice file. The detailed upstream commit, file blobs, adapted scope, and MIT notice are recorded above.
- This check confirms notice-pointer presence, not that every line of the complete active repository has been independently legally reviewed. The ReadStat adaptations are MIT-licensed ports/adaptations, not clean-room independent implementations.
- The historical text-input material remains quarantined as inert `.txt` records because its provenance is unresolved. It is not covered by the project's MIT release intention and must not be restored to the active package or transferred to rStats.js.
- No new third-party implementation code, dependency source, fixture file, or runtime dependency was added in this checkpoint. The DTA reader remains unimplemented.
- A complete file-by-file provenance and redistribution review remains outstanding; this note is not a legal opinion or a blanket MIT-clearance statement.


## Test-only external oracle tool — GNU PSPP (2026-12-06)

- GNU PSPP is licensed under GPL version 3 or later (GNU Project official licensing page).
- The manual `format-oracle.yml` workflow installs the Ubuntu PSPP package transiently and invokes only the documented `pspp-convert` public command-line interface.
- No PSPP source code, object code, library, parser implementation, or test corpus is copied into this repository. PSPP is not linked to, bundled with, or included in the runtime package. The generated POR fixture is created during CI from project-authored synthetic data and is not committed as a binary fixture.
- This is a test-tool relationship only, not a runtime dependency. See DEPENDENCY_LICENSES.md for the distinction from npm package dependencies.

### PSPP oracle execution status — 2026-12-06

The test-only PSPP relationship described above was exercised successfully in full validation run #163 (`47649675052`), using GNU PSPP 2.0.0. PSPP generated an 820-byte synthetic POR file during CI; the independent reader comparison passed. PSPP remains a transient external GPLv3-or-later test tool, not a distributed runtime component. No PSPP implementation source was incorporated.


## File-level active source inventory

See `PROVENANCE_AUDIT.md` for the full 13-file inventory and Git-history mapping. The five active ReadStat MIT-adapted files are exactly `src/sas-compression.ts`, `src/spss-compression.ts`, `src/sas7bdat.ts`, `src/spss-por.ts`, and `src/spss-sav.ts`. The remaining eight active TypeScript files are recorded as project-authored binary infrastructure, format readers, types, and public exports; their registered standards/documentation bases are mapped in the audit file. This classification does not certify the complete Git history or the quarantined legacy text corpus as clean-room.
