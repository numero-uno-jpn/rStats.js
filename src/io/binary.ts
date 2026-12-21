import { BinaryFormatRangeError } from "./errors.js";
/** Browser-native input accepted by binary format readers. */
export type BinaryBufferInput = ArrayBuffer | ArrayBufferView;

/** A bounds-checked cursor over an in-memory binary input. */
export class BinaryReader {
  private readonly bytes: Uint8Array;
  private readonly view: DataView;
  private cursor = 0;

  constructor(input: BinaryBufferInput, readonly littleEndian = true) {
    this.bytes = input instanceof ArrayBuffer
      ? new Uint8Array(input)
      : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    this.view = new DataView(this.bytes.buffer, this.bytes.byteOffset, this.bytes.byteLength);
  }

  get position(): number {
    return this.cursor;
  }

  get length(): number {
    return this.bytes.byteLength;
  }

  get remaining(): number {
    return this.length - this.cursor;
  }

  /** Move to an absolute byte offset. */
  seek(position: number): void {
    if (!Number.isSafeInteger(position) || position < 0 || position > this.length) {
      throw new RangeError(`Invalid binary offset ${position}; input length is ${this.length}.`);
    }
    this.cursor = position;
  }

  /** Advance by a nonnegative number of bytes. */
  skip(length: number): void {
    this.ensureAvailable(length);
    this.cursor += length;
  }

  /** Advance to the next multiple of alignment. */
  align(alignment: number): void {
    if (!Number.isSafeInteger(alignment) || alignment <= 0) {
      throw new TypeError("Alignment must be a positive safe integer.");
    }
    const padding = (alignment - (this.cursor % alignment)) % alignment;
    this.skip(padding);
  }

  readU8(): number {
    this.ensureAvailable(1);
    return this.view.getUint8(this.cursor++);
  }

  readI8(): number {
    this.ensureAvailable(1);
    return this.view.getInt8(this.cursor++);
  }

  readU16(): number {
    this.ensureAvailable(2);
    const value = this.view.getUint16(this.cursor, this.littleEndian);
    this.cursor += 2;
    return value;
  }

  readI16(): number {
    this.ensureAvailable(2);
    const value = this.view.getInt16(this.cursor, this.littleEndian);
    this.cursor += 2;
    return value;
  }

  readU32(): number {
    this.ensureAvailable(4);
    const value = this.view.getUint32(this.cursor, this.littleEndian);
    this.cursor += 4;
    return value;
  }

  readI32(): number {
    this.ensureAvailable(4);
    const value = this.view.getInt32(this.cursor, this.littleEndian);
    this.cursor += 4;
    return value;
  }

  readU64(): bigint {
    this.ensureAvailable(8);
    const value = this.view.getBigUint64(this.cursor, this.littleEndian);
    this.cursor += 8;
    return value;
  }

  readI64(): bigint {
    this.ensureAvailable(8);
    const value = this.view.getBigInt64(this.cursor, this.littleEndian);
    this.cursor += 8;
    return value;
  }

  readF32(): number {
    this.ensureAvailable(4);
    const value = this.view.getFloat32(this.cursor, this.littleEndian);
    this.cursor += 4;
    return value;
  }

  readF64(): number {
    this.ensureAvailable(8);
    const value = this.view.getFloat64(this.cursor, this.littleEndian);
    this.cursor += 8;
    return value;
  }

  /** Return a zero-copy view of the next byte range and advance the cursor. */
  readBytes(length: number): Uint8Array {
    this.ensureAvailable(length);
    const start = this.cursor;
    this.cursor += length;
    return this.bytes.subarray(start, this.cursor);
  }

  /** Return a zero-copy view without advancing the cursor. */
  peekBytes(length: number): Uint8Array {
    this.ensureAvailable(length);
    return this.bytes.subarray(this.cursor, this.cursor + length);
  }

  /** Create a bounded reader over the next length bytes and advance this reader. */
  readSubReader(length: number, littleEndian = this.littleEndian): BinaryReader {
    const bytes = this.readBytes(length);
    return new BinaryReader(bytes, littleEndian);
  }

  private ensureAvailable(length: number): void {
    if (!Number.isSafeInteger(length) || length < 0) {
      throw new TypeError("Byte length must be a nonnegative safe integer.");
    }
    if (length > this.remaining) {
      throw new BinaryFormatRangeError(
        `Unexpected end of binary input at offset ${this.cursor}: need ${length} byte(s), have ${this.remaining}.`,
        { format: "Binary", code: "TRUNCATED_INPUT", offset: this.cursor, section: "binary-reader" }
      );
    }
  }
}
