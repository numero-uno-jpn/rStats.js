# SAS XPORT V5 reader

## Supported input

`readXptV5(input, options)` reads one uncompressed SAS XPORT V5 member from an `ArrayBuffer` or `ArrayBufferView`. It returns the common DataFrame fields plus SAS member/variable metadata.

The parser currently supports:
- 80-byte transport records and the V5 library/member/descriptor/observation headers
- 136-byte and 140-byte NAMESTR descriptors
- Numeric and character variables
- IBM hexadecimal floating-point values, including shortened numeric fields
- SAS special numeric missing markers `.`, `_`, and `.A` through `.Z`
- Variable labels, formats, format widths/decimals, member name/label/type, and source timestamps
- Character decoding through `TextDecoder`, with caller-selected encoding

It does not yet support multiple members in one transport file or conversion of SAS date/time formats into JavaScript dates. XPORT V8 is handled by the separate `readXptV8` reader. Numeric values remain the stored numeric values; their format strings are preserved in metadata.

## Observation count and final-record padding

SAS XPORT V5 stores data in 80-byte records and pads the final record with ASCII spaces. The documented V5 headers do not contain an unambiguous observation count. In some layouts, the padding bytes could also be interpreted as one or more complete blank observations.

For this reason:
- Pass `rowCount` when the file's padded data section is ambiguous.
- If omitted, the reader infers the count only when exactly one row-count/padding interpretation is possible.
- The reader never guesses between multiple valid interpretations.
- When `rowCount` is supplied, the unused tail must be fewer than 80 bytes and consist entirely of ASCII spaces.

This behavior is deliberate. It avoids silently adding blank observations or dropping valid blank observations.

## Resource limits

- `maxRows` defaults to 10,000,000.
- `maxColumns` defaults to 100,000.
- Header and descriptor bounds are checked before reading fields.
- Duplicate names, overlapping observation fields, unsupported descriptor types, invalid lengths, and malformed padding are rejected.

## IBM hexadecimal floating-point

`decodeIbmHexFloat` implements the documented IBM HFP formula:

[
(-1)^S \times (0.F)_{16} \times 16^{E-64}
]

The first byte carries sign and the excess-64 characteristic; the remaining bytes carry the fraction. A shorter SAS numeric field is interpreted using its actual stored fraction width. The converter returns the SAS special missing code separately from the numeric value.

## Provenance

The implementation is independently authored from SAS Institute's public XPORT V5 record-layout paper, IBM's official hexadecimal floating-point description, and SAS's public technical note. The conversion routine in the SAS paper was not copied or consulted as implementation code. See source IDs `SAS-XPT-005`, `IBM-HFP-001`, and `SAS-HFP-001` in `SOURCE_REGISTER.md`.

## Numeric decoding diagnostics

- IBM hexadecimal numeric fields are decoded with their source-view observation-data offset, physical 80-byte record ordinal, and variable name available to structured decoder errors.
- An invalid IBM hexadecimal field width raises `BinaryFormatRangeError` with code `INVALID_IBM_HEX_FLOAT_WIDTH`, section `observation-data`, and the available variable/record context.
- Valid short numeric fields (1–8 bytes) remain supported; this diagnostic does not change the existing short-field decoding rules.


## Structured malformed-data diagnostics

- Observation-data record alignment failures use `UNALIGNED_OBSERVATION_DATA` with the first incomplete 80-byte record offset.
- A supplied `rowCount` that requires more bytes than remain uses `TRUNCATED_OBSERVATION_DATA` at the end of the supplied input view.
- A supplied count leaving 80 bytes or more unused uses `EXCESS_OBSERVATION_PADDING`; the unused tail must still be less than one record and contain only ASCII spaces.
- These checks preserve the existing distinction between caller-option `TypeError` failures and malformed-file diagnostics.
