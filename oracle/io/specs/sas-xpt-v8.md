# SAS XPORT V8 reader

## Supported input

`readXptV8(input, options)` reads a single-member SAS XPORT V8 file from an `ArrayBuffer` or `ArrayBufferView`. It uses the official V8-specific record signatures and returns a DataFrame-compatible result with member and variable metadata.

Supported:
- V8-specific 80-byte headers: LIBV8, MEMBV8, DSCPTV8, NAMSTV8, OBSV8
- 140-byte NAMESTR descriptors and six-digit variable counts
- Variable names up to 32 bytes, preserving case
- Character fields up to 32,767 bytes
- Variable labels up to 256 bytes
- LABELV8 long-label records
- LABELV9 records for long variable names, labels, format descriptions, and informat descriptions
- IBM hexadecimal numeric fields and SAS special missing codes
- Member name, label, type, timestamps, and variable format metadata

Unsupported:
- Multiple members in one file
- Conversion of SAS date/time formats into JavaScript Date values
- Automatic observation-count resolution when final 80-byte padding is ambiguous

## Long metadata sections

NAMESTR retains its 140-byte size. V8 uses the extended tail for the full 32-byte variable name and two-byte label length. Names longer than eight bytes are taken from the extended name field.

A LABELV8 section carries variable number, name length, label length, then the full name and label. A LABELV9 section carries variable number, name/label/format/informat lengths followed by those strings. The parser uses these records to restore long labels and format descriptions rather than silently retaining their truncated eight-/forty-byte NAMESTR prefixes.

## Observation count and padding

As with V5, observations are streamed through 80-byte records and the last record is padded with ASCII spaces. The documented header sequence does not provide a definitive observation count. Pass `rowCount` when more than one valid padding interpretation exists. The reader refuses to guess.

## Resource limits and validation

- `maxRows`: 10,000,000 by default.
- `maxColumns`: 100,000 by default.
- Character variable length is limited to 32,767 bytes; labels to 256 bytes.
- Bounds, descriptor types, field positions, duplicate names, overlapping variables, label descriptor indexes, and padding are checked.
- Text decoding defaults to UTF-8; provide the SAS session-compatible encoding when known.

## Provenance

Independently implemented from SAS Institute's V8/V9 transport-format paper, source ID `SAS-XPT-008` in `SOURCE_REGISTER.md`. No ReadStat, haven, foreign, or other parser source was used for this implementation.

## Numeric decoding diagnostics

- IBM hexadecimal numeric fields are decoded with their source-view observation-data offset, physical 80-byte record ordinal, and variable name available to structured decoder errors.
- An invalid IBM hexadecimal field width raises `BinaryFormatRangeError` with code `INVALID_IBM_HEX_FLOAT_WIDTH`, section `observation-data`, and the available variable/record context.
- Valid short numeric fields (1–8 bytes) remain supported; this diagnostic does not change the existing short-field decoding rules.


## Structured malformed-data diagnostics

- LABELV8/LABELV9 descriptor truncation, invalid variable indexes, NAMESTR/name mismatches, nonblank label padding, and a missing declared long-label section use stable structured error codes with offsets relative to the supplied input view.
- Observation-data alignment, truncation relative to an explicit `rowCount`, and excess 80-byte padding use `UNALIGNED_OBSERVATION_DATA`, `TRUNCATED_OBSERVATION_DATA`, and `EXCESS_OBSERVATION_PADDING` respectively.
- XML/text character indexes are not converted into byte offsets; label-name mismatch reports the start of the corresponding encoded name field.
