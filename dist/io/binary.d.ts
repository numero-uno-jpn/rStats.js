/** Browser-native input accepted by binary format readers. */
export type BinaryBufferInput = ArrayBuffer | ArrayBufferView;
/** A bounds-checked cursor over an in-memory binary input. */
export declare class BinaryReader {
    readonly littleEndian: boolean;
    private readonly bytes;
    private readonly view;
    private cursor;
    constructor(input: BinaryBufferInput, littleEndian?: boolean);
    get position(): number;
    get length(): number;
    get remaining(): number;
    /** Move to an absolute byte offset. */
    seek(position: number): void;
    /** Advance by a nonnegative number of bytes. */
    skip(length: number): void;
    /** Advance to the next multiple of alignment. */
    align(alignment: number): void;
    readU8(): number;
    readI8(): number;
    readU16(): number;
    readI16(): number;
    readU32(): number;
    readI32(): number;
    readU64(): bigint;
    readI64(): bigint;
    readF32(): number;
    readF64(): number;
    /** Return a zero-copy view of the next byte range and advance the cursor. */
    readBytes(length: number): Uint8Array;
    /** Return a zero-copy view without advancing the cursor. */
    peekBytes(length: number): Uint8Array;
    /** Create a bounded reader over the next length bytes and advance this reader. */
    readSubReader(length: number, littleEndian?: boolean): BinaryReader;
    private ensureAvailable;
}
