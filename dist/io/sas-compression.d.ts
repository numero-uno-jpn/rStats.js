/**
 * SAS RLE/RDC decompression routines adapted from MIT-licensed ReadStat.
 * See THIRD_PARTY_NOTICES.md for the pinned upstream files and required notice.
 */
import type { BinaryBufferInput } from "./binary.js";
export interface SasDecompressionOptions {
    /** Hard cap for the requested decompressed size. Defaults to 64 MiB. */
    maxOutputLength?: number;
}
/**
 * Decompress a SAS COMPRESS=CHAR (RLE) row.
 *
 * The expected row length is mandatory so malformed streams cannot trigger
 * unbounded output allocation. The routine is adapted from ReadStat's MIT
 * licensed SAS RLE decompressor; see THIRD_PARTY_NOTICES.md.
 */
export declare function decompressSasRle(inputValue: BinaryBufferInput, expectedLength: number, options?: SasDecompressionOptions): Uint8Array;
/**
 * Decompress a SAS COMPRESS=BINARY (RDC) row.
 *
 * The expected row length is mandatory. Back-references are required to point
 * entirely into already-produced output, matching the non-overlapping RDC
 * reader contract in the upstream MIT implementation.
 */
export declare function decompressSasRdc(inputValue: BinaryBufferInput, expectedLength: number, options?: SasDecompressionOptions): Uint8Array;
