# SAS7BDAT reader

## API

`readSas7bdat(input, options?)` reads a SAS7BDAT data set from an `ArrayBuffer` or `ArrayBufferView`.

Options:
- `encoding`: override the character decoder inferred from the SAS encoding code.
- `maxRows`: default 10,000,000.
- `maxColumns`: default 100,000.
- `maxPages`: default 1,000,000.
- `maxPageSize`: default 16 MiB.
- `maxDataBytes`: default 512 MiB.

## Current support

- 32-bit and 64-bit file headers and page-pointer layouts.
- Little-endian and big-endian header/page fields.
- SAS page metadata and AMD-page traversal, preserving text-blob reference order.
- Row-size, column-size, column-name, column-attribute, text-blob, and column-format subheaders.
- Numeric and fixed-width character columns.
- Uncompressed DATA pages and MIX pages.
- Deleted-row bitmaps and moved-row references.
- RLE and RDC compressed-row dispatch through the existing MIT-licensed decompression routines.
- SAS encoding-code lookup with explicit `encoding` override.

## Current limitations

- This is an initial parser adaptation, not yet a claim of complete SAS7BDAT compatibility.
- No vendor-produced SAS file has yet been compared against an independent reader.
- Legacy code pages that are not supported by the runtime's `TextDecoder` require an explicit `encoding` override; the parser fails explicitly if the selected decoder is unavailable.
- SAS special missing-value tags are currently collapsed to JavaScript `null`.
- Date/time formats are exposed as format metadata; numeric SAS date/time values are not automatically converted.
- SAS catalogs, indexes, and uncommon vendor-specific page/subheader variants are not supported.
- Synthetic tests now cover 32-bit little-endian, 32-bit big-endian, 64-bit little-endian, and 64-bit big-endian header/page/subheader paths. These fixtures are structural tests only; they do not replace vendor-produced real-file and independent-reader validation.

## Provenance

The page/dictionary/row state machine is adapted from selected MIT-licensed ReadStat SAS7BDAT files pinned in `SOURCE_REGISTER.md`. Required notices and exact file/blob hashes are recorded in `THIRD_PARTY_NOTICES.md`. No GPL parser source is used.

## Numeric storage-width diagnostics

- Numeric column storage widths outside the supported 3–8 byte range are rejected during metadata validation with `INVALID_NUMERIC_STORAGE_WIDTH`, section `column-attributes`, and the source-view offset of the width field.
- A column whose offset/width extends beyond the declared row layout uses `INVALID_COLUMN_LAYOUT`, with the source-view offset of its column-offset field.
- Unknown column types use `UNKNOWN_COLUMN_TYPE` with the source-view type-field offset.


## Structured parser diagnostics

- Page pointer-table truncation reports `TRUNCATED_POINTER_TABLE` at the page-header pointer-count field.
- Truncated/invalid checked fields use `TRUNCATED_OR_INVALID_FIELD`; page-local bounds checks report offsets relative to the original input view when the containing page offset is available.
- Column-text and row-size subheaders, column counts, excess column-name/attribute/format entries, and missing/implausible dataset layout metadata use stable codes and source offsets where their fields are known.
- Row-data width, limit, moved-row pointer, deleted-row bitmap, compression-marker, and final row-count mismatches use structured syntax/range errors. Direct uncompressed rows carry their input-view offset and row ordinal; compressed row payloads do not claim a decompressed-byte-to-source-byte mapping.
- Caller option validation continues to use native `TypeError`/`RangeError` rather than being mislabeled as malformed-file input.


## Synthetic compressed-page regression coverage

- The project test suite now includes end-to-end SAS7BDAT mixed-page fixtures for both `COMPRESS=CHAR` (RLE, `SASYZCRL`) and `COMPRESS=BINARY` (RDC, `SASYZCR2`). Each fixture passes through the file header, dictionary compression metadata, page pointer, decompressor, and row decoder.
- These are project-authored synthetic regression fixtures, not vendor-generated compatibility evidence. Vendor-produced compressed SAS7BDAT samples across versions and encodings remain an interoperability gate.

## Reader option validation

- Invalid `maxColumns`, `maxPageSize`, or `maxPages` values outside their permitted ranges are caller option errors and raise `TypeError`.
- A valid option whose configured limit is exceeded by the file contents raises a structured `BinaryFormatRangeError` with the relevant file/metadata section.


## SAS-documented compression option mapping

The accessible search-result excerpt for SAS 9.4 Data Set Options Reference (`SAS-COMPRESS-001`) states that `COMPRESS=YES`/`CHAR` uses RLE and `COMPRESS=BINARY` uses RDC (Ross Data Compression). The full page could not be opened with the available tools, so this is a provisional public-contract reference pending full-page review. The TypeScript decompression routines remain the separately notice-preserved MIT ReadStat adaptations listed in `THIRD_PARTY_NOTICES.md`. This does not certify the reader against all SAS releases or vendor-produced compressed files.

## Page subheader pointer offsets

- Invalid page subheader pointer descriptors use `INVALID_SUBHEADER_POINTER` and report the zero-based source-view offset of the pointer descriptor itself, in section `page-subheader-pointer`.
- The reported offset is the location of the pointer fields in the page's pointer table, not the target subheader offset.


## Page pointer, moved-row, and deletion regression coverage

- Uncompressed subheader/row pointers are validated against the page header plus pointer-table boundary and the page payload end before any referenced bytes are decoded. Invalid pointers use `INVALID_SUBHEADER_POINTER` at the pointer field's original input-view offset.
- Synthetic end-to-end fixtures now cover deleted-row bitmaps, moved-row references to uncompressed payloads, moved-row references to compressed payloads, and both RLE and RDC compressed mixed-page rows.
- These tests exercise the project-authored page state machine. They do not replace vendor-generated moved-row/deleted-row files or vendor-version interoperability evidence.

## 64-bit field range diagnostics

- A 64-bit page/header/subheader integer that cannot be represented exactly as a JavaScript safe integer raises `BinaryFormatRangeError` with code `INTEGER_OUT_OF_RANGE`.
- The error offset is the original input-view location of the 8-byte field (including fields inside page subheaders and pointer descriptors), not the field's page-relative offset.


## 64-bit page-pointer range diagnostics

- 64-bit page pointer values that cannot be represented safely as JavaScript integers fail with `INTEGER_OUT_OF_RANGE` (`BinaryFormatRangeError`). The reported offset is the original input-view location of the 64-bit pointer field, including for big-endian page layouts.
- The pointer decoder receives the containing page's source base separately from its local field offset; callers must not add the pointer field offset twice.


## 64-bit compressed page coverage

- Project-authored end-to-end mixed-page fixtures now cover RLE and RDC for both 64-bit little-endian and 64-bit big-endian SAS7BDAT files, including the 64-bit pointer table, compression metadata text reference, compressed row payload, and decoded numeric value.
- This supplements the existing 32-bit little-endian RLE/RDC fixtures. Vendor-generated compressed 64-bit files remain a separate interoperability gate.


## 64-bit moved-row reference coverage

- Synthetic 64-bit little- and big-endian files now cover moved-row references to compressed row payloads under both RLE and RDC. The reference pointer resolves to a `rowMoved` target pointer, and the compressed payload is decoded using the file-level compression metadata.
- These fixtures validate project-owned pointer semantics only; vendor-generated 64-bit moved-row samples remain an interoperability gate.
