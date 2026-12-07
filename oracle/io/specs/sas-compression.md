# SAS row decompression primitives

## Scope

This module provides row-level decompressors for the two SAS compression families identified by the ReadStat SAS7BDAT reader:

- SAS RLE, used by SAS `COMPRESS=CHAR` / `COMPRESS=YES` files.
- SAS RDC (Ross Data Compression), used by SAS `COMPRESS=BINARY` files.

These routines do not parse a SAS7BDAT header, pages, subheaders, columns, encodings, or metadata. They do not construct a DataFrame.

## API

```ts
decompressSasRle(input, expectedLength, options?)
decompressSasRdc(input, expectedLength, options?)
```

- Input is an `ArrayBuffer` or `ArrayBufferView`.
- `expectedLength` is mandatory and must be a nonnegative safe integer.
- `maxOutputLength` defaults to 64 MiB. Requests above this limit are rejected before allocation.
- The returned `Uint8Array` has exactly the expected length.
- Truncated commands, invalid back-references, reserved RLE commands, and output-length mismatches throw.
- No Node-specific APIs or runtime dependencies are used.

## Validation

Unit tests cover literal copies, short and long RLE runs, special repeated bytes, RDC literal runs and non-overlapping back-references, truncation, malformed commands, output-size mismatches, and output caps. The fixture inputs are synthetic byte sequences authored for these tests; no external SAS data file is embedded.

## Provenance and license

The decompression state machines are TypeScript adaptations of the MIT-licensed ReadStat routines pinned in `SOURCE_REGISTER.md`. This is an explicitly licensed code port, not an independently clean-room-derived implementation. Exact upstream file blobs, commit, and the full required MIT notice are recorded in `THIRD_PARTY_NOTICES.md`.

The module intentionally does not include ReadStat's compression routines, file I/O, iconv, allocator, parser framework, or other readers.
