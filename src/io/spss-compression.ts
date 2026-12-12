/**
 * SPSS SAV row and ZSAV block decompression routines adapted from
 * MIT-licensed ReadStat. See THIRD_PARTY_NOTICES.md for the pinned upstream
 * files and required notice.
 */
import type { BinaryBufferInput } from "./binary.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
import { inflateZlib } from "./inflate.js";

export interface SpssSavCompressedOptions {
  /** Bias value stored in the SAV file header. */
  bias: number;
  /** Byte order of numeric values and the system-missing marker. Defaults to little-endian. */
  byteOrder?: "little" | "big";
  /** IEEE-754 bit pattern for system-missing. Defaults to the standard SAV marker. */
  missingValueBits?: bigint;
  /** Maximum accepted decompressed row length. Defaults to 64 MiB. */
  maxRowLength?: number;
}

export interface SpssZsavBlockOptions {
  /** Maximum decompressed block size. Defaults to 64 MiB. */
  maxOutputLength?: number;
}

const DEFAULT_MAX_ROW_LENGTH = 64 * 1024 * 1024;
const DEFAULT_MAX_ZSAV_BLOCK = 64 * 1024 * 1024;
const DEFAULT_SAV_MISSING = 0xffefffffffffffffn;

function bytesOf(input: BinaryBufferInput): Uint8Array {
  return input instanceof ArrayBuffer
    ? new Uint8Array(input)
    : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}

/**
 * Stateful decoder for the control-byte compression used by SPSS SAV.
 *
 * The control-byte cursor is retained between calls because a row may end
 * partway through an eight-byte control group. This is an adaptation of
 * ReadStat's MIT-licensed sav_decompress_row routine.
 */
export class SpssSavCompressedStream {
  private readonly input: Uint8Array;
  private readonly control = new Uint8Array(8);
  private readonly view = new DataView(new ArrayBuffer(8));
  private readonly littleEndian: boolean;
  private readonly bias: number;
  private readonly missingValueBits: bigint;
  private readonly maxRowLength: number;
  private inputOffset = 0;
  private controlIndex = 8;
  private finished = false;

  constructor(inputValue: BinaryBufferInput, options: SpssSavCompressedOptions) {
    this.input = bytesOf(inputValue);
    if (!Number.isFinite(options.bias)) throw new TypeError("SAV compression bias must be finite.");
    this.bias = options.bias;
    if (options.byteOrder !== undefined && options.byteOrder !== "little" && options.byteOrder !== "big") {
      throw new TypeError("SAV byteOrder must be 'little' or 'big'.");
    }
    this.littleEndian = options.byteOrder !== "big";
    this.missingValueBits = options.missingValueBits ?? DEFAULT_SAV_MISSING;
    if (typeof this.missingValueBits !== "bigint" || this.missingValueBits < 0n || this.missingValueBits > 0xffffffffffffffffn) {
      throw new TypeError("SAV missingValueBits must be an unsigned 64-bit integer.");
    }
    this.maxRowLength = options.maxRowLength ?? DEFAULT_MAX_ROW_LENGTH;
    if (!Number.isSafeInteger(this.maxRowLength) || this.maxRowLength < 8) {
      throw new TypeError("maxRowLength must be a safe integer of at least 8 bytes.");
    }
  }

  get bytesConsumed(): number {
    return this.inputOffset;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  /** Decode the next fixed-width row, or return null at the SAV end marker. */
  readRow(rowLength: number): Uint8Array | null {
    if (!Number.isSafeInteger(rowLength) || rowLength < 8 || rowLength % 8 !== 0) {
      throw new TypeError("SAV row length must be a positive multiple of 8 bytes.");
    }
    if (rowLength > this.maxRowLength) throw new BinaryFormatRangeError("SAV row length exceeds the configured limit.", { format: "SPSS SAV", code: "ROW_LENGTH_LIMIT", section: "compressed-row" });
    if (this.finished) return null;

    const output = new Uint8Array(rowLength);
    let outputOffset = 0;

    while (outputOffset < rowLength) {
      if (this.controlIndex === 8) {
        const remaining = this.input.length - this.inputOffset;
        if (remaining === 0) {
          if (outputOffset === 0) {
            this.finished = true;
            return null;
          }
          throw new BinaryFormatRangeError("SAV compressed stream ended in the middle of a row.", { format: "SPSS SAV", code: "TRUNCATED_COMPRESSED_ROW", offset: this.inputOffset, section: "compressed-row" });
        }
        if (remaining < 8) throw new BinaryFormatRangeError("SAV compressed stream has a truncated control group.", { format: "SPSS SAV", code: "TRUNCATED_CONTROL_GROUP", offset: this.inputOffset, section: "compression-control" });
        this.control.set(this.input.subarray(this.inputOffset, this.inputOffset + 8));
        this.inputOffset += 8;
        this.controlIndex = 0;
      }

      const code = this.control[this.controlIndex++]!;
      if (code === 0) continue;
      if (code === 252) {
        if (outputOffset !== 0) throw new BinaryFormatSyntaxError("SAV end marker occurred in the middle of a row.", { format: "SPSS SAV", code: "END_MARKER_INSIDE_ROW", offset: this.inputOffset, section: "compression-control" });
        this.finished = true;
        return null;
      }
      if (code === 253) {
        if (this.inputOffset + 8 > this.input.length) {
          throw new BinaryFormatRangeError("SAV literal value is truncated.", { format: "SPSS SAV", code: "TRUNCATED_LITERAL", offset: this.inputOffset, section: "compressed-row" });
        }
        output.set(this.input.subarray(this.inputOffset, this.inputOffset + 8), outputOffset);
        this.inputOffset += 8;
      } else if (code === 254) {
        output.fill(0x20, outputOffset, outputOffset + 8);
      } else if (code === 255) {
        this.view.setBigUint64(0, this.missingValueBits, this.littleEndian);
        output.set(new Uint8Array(this.view.buffer), outputOffset);
      } else {
        this.view.setFloat64(0, code - this.bias, this.littleEndian);
        output.set(new Uint8Array(this.view.buffer), outputOffset);
      }
      outputOffset += 8;
    }
    return output;
  }
}

/**
 * Decompress one zlib-wrapped ZSAV block (src/io/inflate.ts). The caller supplies the exact expected size from the
 * ZSAV block directory.
 */
export function decompressSpssZsavBlock(
  inputValue: BinaryBufferInput,
  expectedLength: number,
  options: SpssZsavBlockOptions = {}
): Uint8Array {
  const input = bytesOf(inputValue);
  const maxOutputLength = options.maxOutputLength ?? DEFAULT_MAX_ZSAV_BLOCK;
  if (!Number.isSafeInteger(expectedLength) || expectedLength < 0) {
    throw new TypeError("Expected ZSAV block length must be a nonnegative safe integer.");
  }
  if (!Number.isSafeInteger(maxOutputLength) || maxOutputLength < 0) {
    throw new TypeError("maxOutputLength must be a nonnegative safe integer.");
  }
  if (expectedLength > maxOutputLength) throw new BinaryFormatRangeError("ZSAV block exceeds the configured output limit.", { format: "SPSS SAV", code: "ZSAV_BLOCK_LIMIT", section: "zsav-block" });
  try {
    return inflateZlib(input, { expectedSize: expectedLength, maxSize: expectedLength }, { format: "SPSS SAV", section: "zsav-block" });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new BinaryFormatRangeError(`ZSAV block did not decode to the expected ${expectedLength} bytes.`, { format: "SPSS SAV", code: "ZSAV_LENGTH_MISMATCH", section: "zsav-block" });
    }
    throw new BinaryFormatSyntaxError(`ZSAV zlib block decompression failed: ${error instanceof Error ? error.message : String(error)}`, { format: "SPSS SAV", code: "ZSAV_DECOMPRESSION_FAILED", section: "zsav-block" });
  }
}


export interface SpssZsavDataOptions {
  /** Byte order for the ZSAV header/trailer. Defaults to little-endian. */
  byteOrder?: "little" | "big";
  /** Maximum number of trailer blocks. Defaults to 100,000. */
  maxBlocks?: number;
  /** Maximum decompressed size of one block. Defaults to 64 MiB. */
  maxBlockSize?: number;
  /** Maximum total decompressed data size. Defaults to 512 MiB. */
  maxTotalUncompressedSize?: number;
}

export interface SpssZsavDataResult {
  readonly data: Uint8Array;
  readonly blockCount: number;
  readonly blockSize: number;
  readonly trailerOffset: number;
  readonly trailerLength: number;
}

function readSafeU64(view: DataView, offset: number, littleEndian: boolean, field: string, sourceOffset = 0): number {
  const value = view.getBigUint64(offset, littleEndian);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new BinaryFormatRangeError(`ZSAV ${field} exceeds JavaScript's safe integer range.`, { format: "SPSS SAV", code: "ZSAV_INTEGER_OUT_OF_RANGE", offset: sourceOffset + offset, section: "zsav-header-or-trailer" });
  return Number(value);
}

/**
 * Parse the ZSAV zheader/trailer directory and concatenate its decompressed
 * blocks in uncompressed-offset order. This is a bounded in-memory primitive;
 * it does not parse the surrounding SAV dictionary.
 */
export function decompressSpssZsavData(
  inputValue: BinaryBufferInput,
  dataStart: number,
  options: SpssZsavDataOptions = {}
): SpssZsavDataResult {
  const input = bytesOf(inputValue);
  if (!Number.isSafeInteger(dataStart) || dataStart < 0) {
    throw new TypeError("ZSAV dataStart must be a nonnegative safe integer.");
  }
  if (dataStart + 24 > input.length) {
    throw new BinaryFormatRangeError("ZSAV dataStart is outside the input.", { format: "SPSS SAV", code: "INVALID_ZSAV_DATA_START", offset: dataStart, section: "zsav-header" });
  }
  if (options.byteOrder !== undefined && options.byteOrder !== "little" && options.byteOrder !== "big") {
    throw new TypeError("ZSAV byteOrder must be 'little' or 'big'.");
  }
  const littleEndian = options.byteOrder !== "big";
  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const zheaderOffset = readSafeU64(view, dataStart, littleEndian, "header offset");
  const trailerOffset = readSafeU64(view, dataStart + 8, littleEndian, "trailer offset");
  const trailerLength = readSafeU64(view, dataStart + 16, littleEndian, "trailer length");
  if (zheaderOffset !== dataStart) throw new BinaryFormatSyntaxError("ZSAV header offset does not match its file position.", { format: "SPSS SAV", code: "ZSAV_HEADER_OFFSET_MISMATCH", offset: dataStart, section: "zsav-header" });
  if (trailerLength < 24 || (trailerLength - 24) % 24 !== 0) {
    throw new BinaryFormatSyntaxError("ZSAV trailer length is not a valid header-plus-entry table size.", { format: "SPSS SAV", code: "INVALID_ZSAV_TRAILER_LENGTH", offset: dataStart + 16, section: "zsav-trailer" });
  }
  if (trailerOffset < dataStart + 24 || trailerOffset + trailerLength > input.length) {
    throw new BinaryFormatRangeError("ZSAV trailer range is outside the input.", { format: "SPSS SAV", code: "ZSAV_TRAILER_OUT_OF_RANGE", offset: trailerOffset, section: "zsav-trailer" });
  }

  const blockCount = (trailerLength - 24) / 24;
  const maxBlocks = options.maxBlocks ?? 100_000;
  const maxBlockSize = options.maxBlockSize ?? DEFAULT_MAX_ZSAV_BLOCK;
  const maxTotal = options.maxTotalUncompressedSize ?? 512 * 1024 * 1024;
  if (!Number.isSafeInteger(maxBlocks) || maxBlocks < 0) throw new TypeError("maxBlocks must be a nonnegative safe integer.");
  if (!Number.isSafeInteger(maxBlockSize) || maxBlockSize < 0) throw new TypeError("maxBlockSize must be a nonnegative safe integer.");
  if (!Number.isSafeInteger(maxTotal) || maxTotal < 0) throw new TypeError("maxTotalUncompressedSize must be a nonnegative safe integer.");
  if (blockCount > maxBlocks) throw new BinaryFormatRangeError("ZSAV block count exceeds the configured limit.", { format: "SPSS SAV", code: "ZSAV_BLOCK_COUNT_LIMIT", offset: trailerOffset + 20, section: "zsav-trailer" });

  const trailerView = new DataView(input.buffer, input.byteOffset + trailerOffset, trailerLength);
  const blockSize = trailerView.getInt32(16, littleEndian);
  const declaredBlocks = trailerView.getInt32(20, littleEndian);
  if (declaredBlocks !== blockCount) throw new BinaryFormatSyntaxError("ZSAV trailer block count does not match its length.", { format: "SPSS SAV", code: "ZSAV_BLOCK_COUNT_MISMATCH", offset: trailerOffset + 20, section: "zsav-trailer" });
  if (blockCount > 0 && blockSize <= 0) throw new BinaryFormatSyntaxError("ZSAV trailer has an invalid block size.", { format: "SPSS SAV", code: "INVALID_ZSAV_BLOCK_SIZE", offset: trailerOffset + 16, section: "zsav-trailer" });

  const entries: { uncompressedOffset: number; compressedOffset: number; uncompressedSize: number; compressedSize: number }[] = [];
  let expectedUncompressedOffset = dataStart;
  let previousCompressedEnd = dataStart + 24;
  let totalUncompressed = 0;
  for (let i = 0; i < blockCount; i++) {
    const offset = 24 + i * 24;
    const uncompressedOffset = readSafeU64(trailerView, offset, littleEndian, "uncompressed block offset", trailerOffset);
    const compressedOffset = readSafeU64(trailerView, offset + 8, littleEndian, "compressed block offset", trailerOffset);
    const uncompressedSize = trailerView.getInt32(offset + 16, littleEndian);
    const compressedSize = trailerView.getInt32(offset + 20, littleEndian);
    if (uncompressedOffset !== expectedUncompressedOffset) throw new BinaryFormatSyntaxError("ZSAV uncompressed block offsets are not contiguous.", { format: "SPSS SAV", code: "NONCONTIGUOUS_ZSAV_UNCOMPRESSED_OFFSET", offset: trailerOffset + offset, section: "zsav-block-entry", record: i + 1 });
    if (uncompressedSize < 0 || compressedSize < 0) throw new BinaryFormatSyntaxError("ZSAV block has a negative size.", { format: "SPSS SAV", code: "NEGATIVE_ZSAV_BLOCK_SIZE", offset: trailerOffset + offset + (uncompressedSize < 0 ? 16 : 20), section: "zsav-block-entry", record: i + 1 });
    if (uncompressedSize > maxBlockSize) throw new BinaryFormatRangeError("ZSAV block exceeds the configured size limit.", { format: "SPSS SAV", code: "ZSAV_BLOCK_SIZE_LIMIT", offset: trailerOffset + offset + 16, section: "zsav-block-entry", record: i + 1 });
    if (compressedOffset < previousCompressedEnd || compressedOffset + compressedSize > trailerOffset) {
      throw new BinaryFormatRangeError("ZSAV compressed block offsets overlap or extend into the trailer.", { format: "SPSS SAV", code: "INVALID_ZSAV_COMPRESSED_RANGE", offset: trailerOffset + offset + 8, section: "zsav-block-entry", record: i + 1 });
    }
    if (uncompressedSize > 0 && compressedSize === 0) throw new BinaryFormatSyntaxError("ZSAV nonempty block has no compressed payload.", { format: "SPSS SAV", code: "MISSING_ZSAV_COMPRESSED_PAYLOAD", offset: trailerOffset + offset + 20, section: "zsav-block-entry", record: i + 1 });
    // a declared size that the compressed bytes cannot produce: refused before the output is allocated (experiments/debug144-log.md I13)
    if (uncompressedSize > 1032 * compressedSize + 1024) throw new BinaryFormatRangeError("ZSAV block declares more bytes than its compressed payload can hold.", { format: "SPSS SAV", code: "ZSAV_BLOCK_SIZE_IMPOSSIBLE", offset: trailerOffset + offset + 16, section: "zsav-block-entry", record: i + 1 });
    expectedUncompressedOffset += uncompressedSize;
    totalUncompressed += uncompressedSize;
    if (!Number.isSafeInteger(totalUncompressed) || totalUncompressed > maxTotal) {
      throw new BinaryFormatRangeError("ZSAV total uncompressed size exceeds the configured limit.", { format: "SPSS SAV", code: "ZSAV_TOTAL_SIZE_LIMIT", offset: trailerOffset + offset + 16, section: "zsav-block-entry", record: i + 1 });
    }
    previousCompressedEnd = compressedOffset + compressedSize;
    entries.push({ uncompressedOffset, compressedOffset, uncompressedSize, compressedSize });
  }

  const data = new Uint8Array(totalUncompressed);
  for (const entry of entries) {
    if (entry.uncompressedSize === 0) continue;
    const compressed = input.subarray(entry.compressedOffset, entry.compressedOffset + entry.compressedSize);
    const block = decompressSpssZsavBlock(compressed, entry.uncompressedSize, { maxOutputLength: maxBlockSize });
    data.set(block, entry.uncompressedOffset - dataStart);
  }

  return { data, blockCount, blockSize, trailerOffset, trailerLength };
}
