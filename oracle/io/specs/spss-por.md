# SPSS Portable (.por)

## Reader

The independent reader is exported as `readSpssPor(input, options)`. It does not use the SAV/ZSAV parser.

Current supported structures:
- 200-byte vanity header and 256-byte reverse translation table.
- `SPSSPORT` signature check and portable version/date/time header.
- 80-column line folding, CR removal, and short-line space padding.
- Base-30 numeric tokens, including missing `*.` values and signed base-30 exponents.
- Variable count, precision, case weight, variable declarations, print/write formats.
- Discrete and range missing-value records.
- Variable labels, value labels, and document notes.
- Numeric and string case data through the `Z` end marker.

The numeric parser uses a BigInt rational conversion with ties-to-even rounding to binary64. Values beyond the finite binary64 range become signed infinities, and underflow follows binary64 rounding. No SAV parser code path is shared.

## Limits and validation

The reader enforces configurable row, column, cell-count, string-length, and input-byte limits. Tests cover the corresponding stable limit diagnostics, nonzero-offset typed-array input views, truncated portable-token streams, and physical 80-column CR/LF folding, in addition to newly authored portable files with numeric and string values, discrete missing values, and value labels. Vendor-produced POR files and cross-reader comparisons are still required before claiming broad real-world compatibility.

## Structured dictionary and token diagnostics

- Malformed dictionary record order, duplicate or missing variable declarations, invalid missing-value records, mixed value-label types, invalid record tags, and an end marker inside a case raise `BinaryFormatSyntaxError` with stable codes and a section.
- Base-30 numeric token errors include the source-view offset of the token's first source byte when it is available. Dictionary record errors identify the source tag byte; header date/time errors identify the beginning of the corresponding field.
- The cursor tracks physical source offsets separately from synthesized line-padding spaces. An offset is omitted when a logical byte has no defensible physical source-byte mapping.
- Invalid caller option combinations raise `TypeError`, not a malformed-file syntax/range error.
