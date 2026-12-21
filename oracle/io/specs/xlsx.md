# XLSX reader

## API

`readXlsx(input, options?)` asynchronously reads one worksheet from an XLSX `ArrayBuffer` or `ArrayBufferView` and returns a DataFrame-compatible result with workbook metadata.

Options:
- `sheet`: worksheet name or one-based index; defaults to the first worksheet.
- `header`: use the first nonempty worksheet row as column names; defaults to true.
- `dates`: `"iso"` (default) converts recognized date/time cells to ISO-like strings; `"serial"` retains numeric serials.
- `maxRows`: default 1,048,576 (Excel worksheet limit).
- `maxColumns`: default 16,384 (Excel worksheet limit).
- `maxCells`: default 10,000,000 (memory safety cap).
- ZIP limits: default 10,000 entries, 128 MiB per uncompressed entry, and 512 MiB total uncompressed data.

## Supported parts and cell types

- Open Packaging Convention ZIP directory and local entries
- ZIP compression methods 0 (stored) and 8 (deflate-raw)
- Workbook sheet list and relationship resolution
- Shared strings and inline strings, including rich-text run concatenation
- Sparse worksheet cells and row/column references, including self-closing empty row elements
- Worksheet selection by name or one-based index, with selected sheet count metadata
- Merged-cell range metadata (cell values remain at their stored coordinates)
- Numeric, boolean, error, string, inline-string, and ISO date cell types
- Cached formula results (formulas are not evaluated)
- Cell styles and built-in/custom date/time number formats
- Workbook 1900/1904 date system
- Duplicate/blank header repair using deterministic suffixes/default names

## Date serials

The workbook's date-system flag is read from `xl/workbook.xml`. The 1900 system uses serial 1 for 1900-01-01 and includes Excel's fictitious 1900-02-29 at serial 60. That value is returned as the literal string `1900-02-29` rather than an invalid JavaScript Date. The 1904 system uses serial 0 for 1904-01-01. Time fractions are represented as time strings or included in UTC ISO-like datetime strings.

## Security and resource limits

- No archive extraction to disk; ZIP entries are read from memory.
- Encrypted, multi-disk, ZIP64 version-2/encrypted metadata, and unsupported compression-method archives are rejected.
- Local/central directory bounds, names and flags, local-header CRC/size consistency (when general-purpose bit 3 is clear), central-directory CRC-32, entry counts, per-entry uncompressed size, aggregate uncompressed size, rows, columns, and incremental cell count are checked. Classic ZIP and ZIP64 per-entry/aggregate size-limit behavior has explicit regression coverage. Deflate output is consumed incrementally and aborted if it exceeds the central-directory uncompressed-size declaration.
- No ZIP, XML, or other runtime dependency is used. Deflate uses browser-native `DecompressionStream("deflate-raw")`.
- XML is treated as data; formulas are not executed and external links are not followed.

## Deliberate limitations

- Legacy `.xls`/BIFF is not supported.
- Only the selected worksheet is read; chart sheets, pivot tables, drawings, macros, and external links are not interpreted.
- Merged-cell ranges are reported in metadata, but merged values are not expanded or copied into blank cells. Formula evaluation, named ranges, comments, hyperlinks, data validation, and rich formatting are not implemented.
- Shared strings are supported; rich text formatting runs are concatenated as plain text.
- The reader does not support encrypted archives, multi-disk archives, ZIP64 version-2/encrypted metadata, or compression methods other than stored/deflate.
- Date-format recognition covers common built-in and custom patterns; unusual locale-specific number formats may remain numeric.
- The implementation has synthetic tests and a successful R/public-API comparison against the readxl package's `datasets.xlsx` sample (71 × 2). The sample's original vendor provenance is not established; comparison against a vendor-produced Excel/LibreOffice workbook remains pending.

## Provenance

Independently implemented from ECMA-376 / SpreadsheetML / Open Packaging Convention documentation, Microsoft Learn SpreadsheetML guidance, and Microsoft's 1900/1904 date-system documentation. No readxl, SheetJS, ExcelJS, or other parser source code was used.

## Worksheet cell reference validation

Cell references must use complete A1 notation: one or more column letters followed by a positive decimal row number. When a cell reference is present, its row number must equal the containing worksheet row's `r` value. Invalid references and row mismatches use structured XLSX syntax errors (`INVALID_CELL_REFERENCE` and `CELL_REFERENCE_ROW_MISMATCH`). Because the parser currently validates decoded XML text, these errors do not claim a source-file byte offset.

## Structured ZIP and cell-value diagnostics

- Encrypted central-directory entries are rejected with `ENCRYPTED_ZIP_ENTRY`; unsupported compression methods use `UNSUPPORTED_COMPRESSION_METHOD`. Both errors identify the relevant central-directory entry offset and section.
- Invalid shared-string indexes, boolean cell values other than `0` or `1`, negative/non-integer style indexes, and style indexes outside `cellXfs` use structured worksheet-cell errors: `INVALID_SHARED_STRING_INDEX`, `INVALID_BOOLEAN_CELL_VALUE`, `INVALID_CELL_STYLE_INDEX`, and `UNKNOWN_CELL_STYLE_INDEX`.
- Worksheet-cell errors do not claim source byte offsets because the current OOXML parser operates on decoded XML strings.

## Package-part and relationship validation

- Missing required package parts use `MISSING_REQUIRED_PACKAGE_PART` with section `package-part`.
- A workbook sheet with no usable internal relationship target uses `MISSING_WORKSHEET_RELATIONSHIP`.
- A relationship target that normalizes outside the archive root is rejected with `PACKAGE_PATH_TRAVERSAL`. This prevents package relationship paths from escaping the XLSX ZIP namespace.
- These OOXML/XML-level errors do not claim source byte offsets.

## Workbook relationships and package content types

- Workbook relationship declarations require nonempty `Id`, `Type`, and `Target`; relationship IDs must be unique, and `TargetMode` is limited to `Internal` or `External`.
- Worksheet declarations require a nonempty valid worksheet name, a positive unsigned 32-bit `sheetId`, and a relationship ID. Worksheet names are unique case-insensitively. Duplicate sheet IDs are rejected numerically, including alternate decimal spellings.
- A selected workbook sheet must reference an internal relationship whose type is the worksheet relationship type. External targets, URI-style targets for internal parts, archive-root traversal, and missing worksheet package parts are rejected.
- `[Content_Types].xml` is parsed for Default and Override declarations. Duplicate extensions/part overrides and malformed declarations are rejected. The workbook part must declare a supported workbook content type, and each worksheet part must declare the SpreadsheetML worksheet content type.
- These checks operate on decoded XML and do not claim source-file byte offsets.


## Structured worksheet diagnostics

- Invalid worksheet row numbers use `INVALID_WORKSHEET_ROW_NUMBER`; row and column bounds use `WORKSHEET_ROW_LIMIT` and `WORKSHEET_COLUMN_LIMIT`.
- Parsed-cell and worksheet dimension limits use `PARSED_CELL_LIMIT`, `WORKSHEET_COLUMN_COUNT_LIMIT`, `WORKSHEET_DATA_ROW_LIMIT`, and `WORKSHEET_CELL_COUNT_LIMIT`.
- Invalid merged-range syntax and out-of-bounds/reversed ranges use `INVALID_MERGED_CELL_RANGE` and `MERGED_CELL_RANGE_OUT_OF_BOUNDS`.
- Date serials outside the JavaScript Date range use `DATE_SERIAL_OUT_OF_RANGE`. Worksheet XML is decoded before these checks, so these diagnostics intentionally do not claim original ZIP payload byte offsets.

## Worksheet row, cell, and merged-range diagnostics

- Invalid worksheet row numbers and malformed merged-cell references use structured syntax errors with worksheet/merged-cell sections.
- Worksheet row/column/cell-count limits and merged-range bounds use structured range errors with stable codes. These validations operate on decoded worksheet XML and do not claim source byte offsets.
- A missing requested sheet remains a caller selection error rather than a malformed-file diagnostic.


## Local and central ZIP header consistency

- When general-purpose bit 3 is clear, local-header CRC-32 and compressed/uncompressed sizes must agree with the central-directory entry. ZIP64 sentinel sizes are read from the local ZIP64 extended-information extra field.
- When bit 3 is set, local CRC/size fields are deferred to a data descriptor and are not compared against the central directory at the local-header stage. The descriptor CRC and 32-/64-bit sizes are validated against the central directory, with or without ZIP64 sizes and with either the optional descriptor signature present or absent.
- Mismatches use `LOCAL_CENTRAL_CRC_MISMATCH` or `LOCAL_CENTRAL_SIZE_MISMATCH`, with the local-header field offset and section. Regression tests cover classic ZIP and ZIP64 compressed/uncompressed size mismatches, a classic CRC mismatch, missing/truncated local ZIP64 extra data, and valid descriptor-based entries.
