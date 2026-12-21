# SPSS SAV / ZSAV reader

## API

`readSpssSav(input, options?)` accepts an `ArrayBuffer` or `ArrayBufferView` and returns a DataFrame-compatible object. It reads both ordinary `.sav` and zlib-compressed `.zsav` files.

Options:
- `encoding`: override the file's declared character encoding.
- `maxRows`: maximum rows; default 10,000,000.
- `maxColumns`: maximum variables; default 100,000.
- `maxRowLength`: maximum decompressed row size; default 64 MiB.
- `maxCells`: maximum output cells; default 10,000,000.
- `maxDataBytes`: maximum data section size; default 512 MiB.
- `maxZsavBlockSize` / `maxZsavTotalSize`: ZSAV decompression limits.

## Supported dictionary and data features

- `$FL2` and `$FL3` headers; little- and big-endian layout codes
- Numeric variables and fixed-width string variables up to 255 bytes
- Variable labels and long variable names
- Discrete user-missing values and numeric missing ranges with an optional discrete value
- Value-label sets associated with one or more variables
- Machine floating-point information and character-encoding records; machine-info subtype 3 and floating-info subtype 4 dimensions are validated, and duplicate records are rejected
- Record 7 subtype 5: variable sets, parsed from the documented line-based text format into `metadata.variableSets`.
- Record 7 subtype 7 and record 7 subtype 19: multiple-response sets, including multiple-category sets, legacy multiple-dichotomy sets, and `CATEGORYLABELS=COUNTEDVALUES` multiple-dichotomy sets, parsed into `metadata.multipleResponseSets`.
- Record 7 subtype 10: optional extra product/source information text, preserved verbatim as `metadata.extraProductInfo`.
- Variable display parameter record 7 subtype 11: measurement level, optional display width, and alignment
- Uncompressed data (compression code 0)
- SPSS byte/control compressed rows (compression code 1)
- ZSAV zlib block directory and compressed rows (compression code 2)
- IEEE, IBM hexadecimal, and VAX D-floating numeric values for uncompressed data; compressed row values remain a separate IEEE-encoded path (VAX plus compression is rejected explicitly)
- File label, creation date/time, encoding, byte order, compression mode, formats, labels, and missing-value metadata

Variable/value labels and user-missing definitions are retained in `metadata.variables`; values are not automatically converted to factors. User-missing values are represented as `null` in the data columns.

## Multiple-response set metadata

Records 7 subtype 7 and subtype 19 use byte-counted text fields. The parser reads the declared lengths as byte counts before decoding with the file encoding, preserving counted values and labels exactly. Subtype 7 supports `C` multiple-category and `D` multiple-dichotomy records; subtype 19 supports `E` counted-values multiple-dichotomy records and the documented label-source values 1 and 11. Member names are retained as the lowercase short names stored in the file. Unknown subtype/type combinations, unsupported label-source values, malformed lengths, invalid names, and duplicate subtype records are rejected. No attempt is made to resolve member names to output column names or to infer undocumented variants.

## Data-file and variable attributes

Record 7 subtype 17 (data-file attributes) and subtype 18 (variable attributes) are retained as decoded text in `metadata.dataFileAttributes` and `metadata.variableAttributes`. The subtype-17 record is optional and may occur at most once; subtype-18 records are retained in file order because documented writers may emit one record per variable. Both records require byte-sized elements (`size = 1`). Payload text is preserved without trimming, parsing, or reserialization so quoted values, line feeds, separators, and producer-specific details remain intact. The parser does not interpret attribute grammar or resolve variable names to metadata objects.

## Variable display metadata

Record 7 subtype 11 is parsed when present. It contains two or three 32-bit integers per primary dictionary variable: measurement level (0 unknown, 1 nominal, 2 ordinal, 3 scale), optional display width, and alignment (0 left, 1 right, 2 center). The optional width is present when the record count is three times the number of primary variables; otherwise the count is twice that number. Continuation records for long strings have no corresponding display tuple. Parsed values are exposed as `metadata.variables[].display`; absent records yield `null`. Malformed counts, unsupported enum values, negative widths, and duplicate subtype 11 records are rejected.

## VAX D-floating decoding

For code 3 (DEC VAX E), uncompressed numeric fields are decoded as 64-bit VAX D-floating when the SAV integer layout is little-endian. The stored value is \((-1)^s \times (0.5 + f/2^{56}) \times 2^{e-128}\), where \(s\) is the sign bit, \(e\) is the 8-bit excess-128 exponent, and \(f\) is the 55-bit stored fraction. The decoder reads four little-endian 16-bit words in address order. Exponent zero with sign zero is zero (including dirty-zero encodings); exponent zero with sign one is a reserved operand and is rejected. The machine floating-point record's raw SYSMIS/HIGHEST/LOWEST patterns are matched before numeric conversion. When subtype 4 is absent, the reader uses representation-specific defaults for IEEE 754, IBM hexadecimal, and VAX D-floating. The header's 8-byte `bias` field is also a `flt64` and is decoded using the declared floating-point representation (IEEE 754, IBM hexadecimal, or VAX D), rather than assuming IEEE-754. If subtype 3 machine-integer info is absent, the conventional `100.0` bias encoding is used to identify IEEE, IBM, or VAX D; nonstandard bias values fall back to IEEE as described by the public format documentation. Conversion to JavaScript binary64 rounds the integer significand once, then applies an exact power-of-two scale. When a file's declared LOWEST sentinel has the same raw bits as SYSMIS (a convention documented for SPSS 21 and later), the first endpoint of a numeric missing range is interpreted contextually as LOWEST; the same bit pattern in case data remains system-missing.

## Deliberate limitations

- SPSS portable `.por` is not parsed by this SAV/ZSAV reader; use the separate `readSpssPor` reader.
- Some extended dictionary records beyond the implemented very-long-string width, long-string value-label, and long-string missing-value subtypes remain uninterpreted.
- VAX D-floating is supported for uncompressed, little-endian SAV data. Its 16-bit words are decoded in VAX little-endian order; zero and reserved-operand encodings are handled explicitly. Big-endian VAX and VAX files using row or ZSAV compression are rejected rather than guessed.
- Some extended dictionary records beyond the implemented multiple-response sets, display parameters, and long-string extensions are not interpreted.
- Date/time display formats remain numeric; no SPSS format-to-Date conversion is applied.
- The parser has synthetic fixtures and successful R/public-API black-box comparisons for uncompressed SAV, byte-compressed SAV, and ZSAV/zlib via haven. Vendor-produced SAV/ZSAV file validation remains pending.

## Provenance and licensing

The dictionary/data reader is a narrow adaptation of selected MIT-licensed ReadStat SAV routines, pinned in `SOURCE_REGISTER.md` and documented in `THIRD_PARTY_NOTICES.md`. SAV compressed-row and ZSAV block decompression reuse the separately documented MIT adaptations in `src/spss-compression.ts`. No GPL package source is used. No runtime dependency is added; text decoding and decompression use browser-native APIs.


## Extended long-string records

The reader now handles:
- Record 7 subtype 14: maps short variable names to their declared very-long-string byte widths. Dictionary indices retain dummy continuation records for long strings so later value-label associations continue to resolve to the correct primary variable.
- Record 7 subtype 21: associates long-string values with labels.
- Record 7 subtype 22: stores discrete long-string user-missing values.
- Long-string case data is reconstructed across 255-byte payload groups, skipping each group's storage padding byte.

These extensions are bounded by the same dictionary/data byte limits as the base reader. The current test fixture is synthetic; compatibility with vendor-generated long-string SAV/ZSAV files still requires independent real-file validation.


## Extended number of cases record (subtype 16)

The optional subtype-16 extension record stores a 64-bit case count. It has `size = 8`, `count = 2`, and two signed 64-bit integers: the first is the documented constant marker `1` (meaning otherwise unknown), and the second is the case count. The parser accepts a nonnegative count or `-1` as unknown; values below `-1`, a non-`1` marker, malformed dimensions, and duplicate records are rejected. A known extended count supersedes an unknown 32-bit header count. If both counts are known, they must agree. An unknown extended count falls back to the 32-bit header count; if both are unknown, the existing data-stream inference behavior applies. Counts are checked against `maxRows` before conversion to JavaScript Number or row allocation, and the existing data-length/cell-limit checks remain in force.

## Numeric decoding diagnostics

A reserved VAX D-floating operand encountered while decoding an uncompressed numeric case value is reported as a native-compatible `BinaryFormatSyntaxError` with code `VAX_D_RESERVED_OPERAND`. When decoding a case row, the error carries the source-view byte offset, one-based case number, and variable name. Do not invent an absolute file offset for compressed/decompressed data when no source-byte mapping is available.

## Dictionary numeric decoding diagnostics

- Reserved VAX D operands in uncompressed numeric case values report the source-view byte offset, one-based case number, and variable name.
- Reserved VAX D operands in variable user-missing-value definitions report the source-view offset of the offending 8-byte dictionary field, dictionary record ordinal, and variable name.
- Reserved VAX D operands in numeric value-label entries report the source-view offset of the 8-byte value field and dictionary record ordinal. A variable name is omitted because one value-label set may be associated with multiple variables.
- A reserved VAX D operand in the file-header compression-bias field reports offset 84 and section `file-header`.
- Offsets are relative to the supplied input view. Do not map compressed/decompressed logical positions to source-file offsets without a defensible byte mapping.

## Numeric field width guard

- The SAV numeric decoder requires exactly eight bytes for every numeric field. A defensive width mismatch raises `INVALID_NUMERIC_FIELD_WIDTH` and preserves the caller-provided source offset, section, dictionary record, and variable when available.
- The normal parser validates dictionary fields and case-row widths before numeric decoding; this guard prevents an internal slice-length mismatch from leaking a native `RangeError`.

## ZSAV trailer diagnostics

- ZSAV trailer/block-table validation uses structured SPSS SAV errors with stable codes and source-view offsets for invalid block counts, block sizes, noncontiguous uncompressed offsets, negative sizes, compressed-range overlap, missing compressed payloads, and configured size limits.
- Block-entry errors include the one-based block ordinal. Offsets identify the relevant field in the trailer or block entry.
- Unsafely large 64-bit ZSAV offsets/sizes raise `BinaryFormatRangeError` with `ZSAV_INTEGER_OUT_OF_RANGE`.


## Dictionary name and numeric guard diagnostics

- Empty variable names and duplicate resolved variable names use `EMPTY_VARIABLE_NAME` and `DUPLICATE_VARIABLE_NAME`, with the source-view name-field offset and dictionary record ordinal.
- Defensive numeric/64-bit/IBM HFP/VAX D truncation guards use structured range errors. The normal dictionary and row decoders validate widths before these guards; when a caller-provided source context exists, the guard preserves it.
- Decoded compressed-row limit failures use structured `DECODED_ROW_LIMIT` without inventing an input byte offset for decompressed row positions.

## Variable-name diagnostics

- Empty short variable names and duplicate resolved variable names use structured `BinaryFormatSyntaxError` codes `EMPTY_VARIABLE_NAME` and `DUPLICATE_VARIABLE_NAME`.
- The reported offset points to the eight-byte short-name field in the variable dictionary record, with the one-based dictionary record ordinal.
- Duplicate detection uses the corresponding raw dictionary record, not an assumed array index, because string continuation records can advance dictionary indices without adding a variable record.

## Compression helper option validation

- Invalid `byteOrder` values for SAV/ZSAV compression helpers, non-`bigint` or out-of-range `missingValueBits`, and invalid caller-supplied `dataStart` values raise `TypeError`.
- A nonnegative safe-integer `dataStart` whose required ZSAV header lies outside the supplied input remains a structured `BinaryFormatRangeError` (`INVALID_ZSAV_DATA_START`) with the supplied input-view offset.

## Compression option types

- SAV/ZSAV compression helpers reject unsupported `byteOrder` values, non-`bigint` or out-of-range `missingValueBits`, and invalid caller-provided `dataStart` values with `TypeError`.
- A valid integer `dataStart` whose required ZSAV header lies outside the supplied input raises `BinaryFormatRangeError` (`INVALID_ZSAV_DATA_START`) with that input-view offset.


## Character encoding extension validation

- The optional record 7 subtype 20 declares the character encoding used for strings in the file. When present, it must contain a nonempty encoding name as byte elements (size = 1); at most one subtype-20 record is accepted.
- Duplicate records, non-byte element sizes, empty payloads, and empty names produce structured SPSS SAV syntax diagnostics with the source-view offset and dictionary record ordinal.
- The declared encoding name is no longer silently ignored solely because its byte length is 64 or greater. Unsupported names still surface as a TypeError from the platform TextDecoder constructor.
- Regression coverage includes duplicate subtype 20, wrong element size, empty payload/name, and a 64-byte unknown name that must not be silently ignored in favor of the machine-code fallback.
