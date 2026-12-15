/**
 * SPSS SAV row and ZSAV block decompression routines adapted from
 * MIT-licensed ReadStat. See THIRD_PARTY_NOTICES.md for the pinned upstream
 * files and required notice.
 */
import type { BinaryBufferInput } from "./binary.js";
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
/**
 * Stateful decoder for the control-byte compression used by SPSS SAV.
 *
 * The control-byte cursor is retained between calls because a row may end
 * partway through an eight-byte control group. This is an adaptation of
 * ReadStat's MIT-licensed sav_decompress_row routine.
 */
export declare class SpssSavCompressedStream {
    private readonly input;
    private readonly control;
    private readonly view;
    private readonly littleEndian;
    private readonly bias;
    private readonly missingValueBits;
    private readonly maxRowLength;
    private inputOffset;
    private controlIndex;
    private finished;
    constructor(inputValue: BinaryBufferInput, options: SpssSavCompressedOptions);
    get bytesConsumed(): number;
    get isFinished(): boolean;
    /** Decode the next fixed-width row, or return null at the SAV end marker. */
    readRow(rowLength: number): Uint8Array | null;
}
/**
 * Decompress one zlib-wrapped ZSAV block (src/io/inflate.ts). The caller supplies the exact expected size from the
 * ZSAV block directory.
 */
export declare function decompressSpssZsavBlock(inputValue: BinaryBufferInput, expectedLength: number, options?: SpssZsavBlockOptions): Uint8Array;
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
/**
 * Parse the ZSAV zheader/trailer directory and concatenate its decompressed
 * blocks in uncompressed-offset order. This is a bounded in-memory primitive;
 * it does not parse the surrounding SAV dictionary.
 */
export declare function decompressSpssZsavData(inputValue: BinaryBufferInput, dataStart: number, options?: SpssZsavDataOptions): SpssZsavDataResult;
