# Binary reader primitives

## Scope

`BinaryReader` is a format-neutral, browser-native cursor over an in-memory `ArrayBuffer` or `ArrayBufferView`. It is a low-level primitive used by the format-specific readers; BinaryReader itself does not parse a statistical data format or construct a DataFrame.

The implementation has no runtime package dependency and uses the platform `DataView` and `Uint8Array` APIs.

## API

- Constructor: `new BinaryReader(input, littleEndian = true)`.
- `position`, `length`, and `remaining` expose byte offsets/counts.
- `seek(position)` moves to an absolute byte offset in the closed interval [0, length].
- `skip(length)` advances by a nonnegative safe integer byte count.
- `align(alignment)` advances to the next multiple of a positive safe integer alignment.
- Scalar reads: unsigned/signed 8-, 16-, 32-, and 64-bit integers, and IEEE-754 32-/64-bit floats. Multi-byte reads use the configured byte order.
- `readBytes(length)` returns a zero-copy byte view and advances.
- `peekBytes(length)` returns a zero-copy byte view without advancing.
- `readSubReader(length, littleEndian?)` creates a bounded child reader over the next byte range and advances the parent.

## Safety invariants

- All requested lengths and offsets must be nonnegative/valid safe integers.
- Every operation checks the available range before moving the cursor.
- A failed read does not advance the cursor.
- Typed-array inputs respect the supplied view's `byteOffset` and `byteLength`; bytes outside that view are not visible.
- Child readers cannot read beyond their own slice.
- 64-bit integer values are returned as JavaScript `bigint`, avoiding precision loss.
- Byte slices are views, not copies. Callers that need ownership/isolation must copy explicitly.

## Deliberate limitations

- No file signature detection, format parsing, string decoding, decompression, ZIP support, or DataFrame conversion is included.
- Child-reader offsets are local to the child slice; format parsers that need absolute source offsets must track the parent's starting position.
- Resource limits and format-specific parse errors will be layered above this primitive.
- This module does not make a claim of compatibility with R, Stata, SAS, SPSS, or Excel.

## Provenance

Independently designed TypeScript using standard browser APIs. No third-party parser implementation, R source, GPL package source, or external fixture was used.


## Structured format errors

The public entry point exports two structured error classes:

- `BinaryFormatSyntaxError` extends native `SyntaxError` for malformed or unsupported file structures.
- `BinaryFormatRangeError` extends native `RangeError` for truncation, invalid ranges, and configured resource limits.

Both retain the native error-class compatibility and expose stable `format` and `code` fields, plus optional zero-based byte `offset` (relative to the parsed input view or relevant compressed substream), `section`, one-based `record`, and `variable` context. `isBinaryFormatError(value)` is the public type guard. Existing readers are migrated incrementally; the current implementation supplies this context for selected SAS XPORT V5/V8 record-header, padding, row-count, and resource-limit failures. Other parser paths may still throw native errors without structured context.

These types are project-authored API design; no third-party parser implementation was used.


Structured diagnostics have since been adopted selectively in the SAV dictionary and extension records and in XLSX ZIP64 parsing. SAV information-record failures can identify the information subtype, source-view byte offset, and one-based dictionary-record ordinal. ZIP64 failures can identify the locator, end record, central-directory entry/extra field, and the offending source-view byte offset. These are incremental migrations; unconverted branches may still throw native errors without structured metadata.

SAV value-label association and variable-display diagnostics now also include the source value-label/info-record location and dictionary record ordinal where available. This remains a partial structured-error migration; other SAV parser and row-decoding branches may still throw native errors.

SAV header and case-data layout checks and XLSX local ZIP header/payload checks have also received selected structured diagnostics, including input-view offsets for invalid layout codes, case-data truncation/alignment, local-header signatures, entry payload CRC, and central/local metadata disagreement. This migration remains incomplete across the full parser surface.

SAV long-string row decoding and XLSX raw-deflate processing now include selected structured errors. For compressed SAV rows, diagnostics omit a source-file byte offset when the decoded row cannot be mapped reliably to one compressed input position; XLSX deflate errors identify the start of the compressed ZIP entry payload.

SPSS SAV variable-set, multiple-response, extra-product-info, and extended-case-count records now also report selected structured diagnostics. Byte-oriented record parsing can identify exact input offsets; decoded multibyte text errors identify the enclosing information record rather than fabricating byte offsets from character indices.


## Format-specific structured diagnostics update (2026-12-06)

SAS7BDAT page/subheader/row/pointer checks and SAS XPORT V5/V8 observation-data and V8 long-label checks now use stable structured errors for selected malformed-input paths. Offsets are included only when mapped to the original input view; decoded text and decompressed row positions are not assigned invented source offsets. Caller option errors remain native TypeError.


## Cross-reader diagnostic consistency update (2026-12-06)

Selected structured malformed-input diagnostics now cover SAS7BDAT, SAS XPORT V5/V8, SPSS SAV/ZSAV/POR, and XLSX ZIP/OOXML/worksheet parsing. Caller-option validation remains native TypeError/RangeError. Offsets are retained only when tied to the original input view; decoded XML and decompressed logical positions do not receive fabricated source offsets. This is an incremental migration, not a guarantee that every platform/runtime exception can be normalized.

## Structured truncation diagnostics

- A bounds failure while reading bytes raises `BinaryFormatRangeError` with format `Binary`, code `TRUNCATED_INPUT`, section `binary-reader`, and the current cursor offset relative to the reader's supplied input view.
- Invalid seek positions remain caller errors (`RangeError`); invalid byte lengths and alignments remain caller errors (`TypeError`).
- A sub-reader has its own input view and reports offsets relative to that view unless a higher-level parser supplies an explicit source mapping.

## Error-code and offset conventions

- Structured error codes are stable within their `format` namespace. The same code may intentionally appear in multiple formats when it represents the same class of failure (for example, a truncated record or duplicate variable name); consumers should use both `format` and `code` as the discriminator.
- `offset` is zero-based and relative to the input view supplied to the relevant reader. For a documented sub-reader/substream, it is relative to that view unless an original-input mapping is explicitly maintained.
- `record` is one-based. `variable` is included only when the failure can be attributed unambiguously to one variable.
- XML/text-decoding failures omit byte offsets when only decoded character positions are available. Decompressed logical positions omit source offsets unless a verified mapping exists.
