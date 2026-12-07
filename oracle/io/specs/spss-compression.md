# SPSS SAV and ZSAV decompression primitives

## SAV compressed-row stream

`SpssSavCompressedStream` decodes the compressed data stream used by SAV files. It accepts an in-memory `ArrayBuffer` or `ArrayBufferView` and retains its control-byte cursor across successive `readRow(rowLength)` calls.

Each control group contains eight bytes. The supported commands are:
- `0`: no output for this control slot
- `1..251`: emit the IEEE-754 value `control - bias`
- `252`: end-of-file marker; `readRow` returns `null`
- `253`: copy the next eight input bytes verbatim
- `254`: emit eight ASCII spaces
- `255`: emit the configured 64-bit system-missing marker

The `bias` and byte order are taken from the SAV file's machine/header records by the future container reader and passed to the decoder. The default missing marker is the standard SAV system-missing bit pattern; callers can override it with the value from the machine floating-point information record.

Rows must have a positive length divisible by eight. The default maximum row length is 64 MiB. Truncated control groups, literal values, and partial rows are rejected.

## ZSAV compressed blocks

`decompressSpssZsavBlock(input, expectedLength, options?)` decompresses one zlib-wrapped block using the browser-native `DecompressionStream("deflate")` API. The expected uncompressed length is mandatory and checked exactly. The default output cap is 64 MiB.

`decompressSpssZsavData(input, dataStart, options?)` parses the 24-byte zheader, 24-byte trailer header, and 24-byte block entries. It validates the zheader absolute offset, trailer length/count, contiguous uncompressed offsets, compressed ranges, block sizes, and aggregate output cap before decompressing and concatenating blocks. The result is the uncompressed SAV compressed-row stream; pass it to `SpssSavCompressedStream` with the header bias and byte order.

## Provenance

The SAV row decoder is adapted from ReadStat's MIT-licensed `sav_decompress_row` routine, pinned and recorded in `THIRD_PARTY_NOTICES.md`. The ZSAV block layout is adapted from the documented structure in the same pinned MIT project, but native zlib calls are replaced with the browser API. This is an explicitly licensed MIT adaptation, not an independently clean-room algorithm.

No SAV dictionary parser, POR parser, native I/O, iconv, allocator, or ReadStat callback framework is included.
