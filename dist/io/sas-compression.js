import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
const DEFAULT_MAX_OUTPUT_LENGTH = 64 * 1024 * 1024;
function asBytes(input) {
    return input instanceof ArrayBuffer
        ? new Uint8Array(input)
        : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function allocateOutput(expectedLength, options) {
    const max = options.maxOutputLength ?? DEFAULT_MAX_OUTPUT_LENGTH;
    if (!Number.isSafeInteger(expectedLength) || expectedLength < 0) {
        throw new TypeError("Expected decompressed length must be a nonnegative safe integer.");
    }
    if (!Number.isSafeInteger(max) || max < 0) {
        throw new TypeError("maxOutputLength must be a nonnegative safe integer.");
    }
    if (expectedLength > max) {
        throw new BinaryFormatRangeError(`Expected output length ${expectedLength} exceeds the configured limit ${max}.`, { format: "SAS7BDAT", code: "DECOMPRESSED_OUTPUT_LIMIT", section: "decompressed-output" });
    }
    return new Uint8Array(expectedLength);
}
function requireInput(input, offset, count, algorithm) {
    if (offset + count > input.length) {
        throw new BinaryFormatRangeError(`${algorithm}: truncated input at byte offset ${offset}; need ${count} byte(s).`, { format: "SAS7BDAT", code: "TRUNCATED_COMPRESSED_INPUT", offset, section: algorithm });
    }
}
function requireOutput(output, offset, count, algorithm) {
    if (offset + count > output.length) {
        throw new BinaryFormatRangeError(`${algorithm}: decompressed data exceeds expected length ${output.length}.`, { format: "SAS7BDAT", code: "DECOMPRESSED_OUTPUT_OVERFLOW", offset, section: "decompressed-output" });
    }
}
/**
 * Decompress a SAS COMPRESS=CHAR (RLE) row.
 *
 * The expected row length is mandatory so malformed streams cannot trigger
 * unbounded output allocation. The routine is adapted from ReadStat's MIT
 * licensed SAS RLE decompressor; see THIRD_PARTY_NOTICES.md.
 */
export function decompressSasRle(inputValue, expectedLength, options = {}) {
    const input = asBytes(inputValue);
    const output = allocateOutput(expectedLength, options);
    let ip = 0;
    let op = 0;
    while (ip < input.length) {
        const control = input[ip++];
        const command = control >>> 4;
        const length = control & 0x0f;
        let copyLength = 0;
        let insertLength = 0;
        let insertByte = 0;
        switch (command) {
            case 0:
                requireInput(input, ip, 1, "SAS RLE");
                copyLength = input[ip++] + 64 + length * 256;
                break;
            case 1:
                requireInput(input, ip, 1, "SAS RLE");
                copyLength = input[ip++] + 64 + length * 256 + 4096;
                break;
            case 2:
                copyLength = length + 96;
                break;
            case 3:
                throw new BinaryFormatSyntaxError("SAS RLE: reserved command 3 is invalid.", { format: "SAS7BDAT", code: "RESERVED_RLE_COMMAND", offset: ip - 1, section: "SAS RLE command-stream" });
            case 4:
                requireInput(input, ip, 2, "SAS RLE");
                insertLength = input[ip++] + 18 + length * 256;
                insertByte = input[ip++];
                break;
            case 5:
            case 6:
            case 7:
                requireInput(input, ip, 1, "SAS RLE");
                insertLength = input[ip++] + 17 + length * 256;
                insertByte = command === 5 ? 0x40 : command === 6 ? 0x20 : 0;
                break;
            case 8:
            case 9:
            case 10:
            case 11:
                // Commands 8–11 copy 1, 17, 33, or 49 plus the low nibble.
                copyLength = length + (command - 8) * 16 + 1;
                break;
            case 12:
                requireInput(input, ip, 1, "SAS RLE");
                insertByte = input[ip++];
                insertLength = length + 3;
                break;
            case 13:
            case 14:
            case 15:
                insertByte = command === 13 ? 0x40 : command === 14 ? 0x20 : 0;
                insertLength = length + 2;
                break;
        }
        if (copyLength > 0) {
            requireInput(input, ip, copyLength, "SAS RLE");
            requireOutput(output, op, copyLength, "SAS RLE");
            output.set(input.subarray(ip, ip + copyLength), op);
            ip += copyLength;
            op += copyLength;
        }
        if (insertLength > 0) {
            requireOutput(output, op, insertLength, "SAS RLE");
            output.fill(insertByte, op, op + insertLength);
            op += insertLength;
        }
    }
    if (op !== expectedLength) {
        throw new BinaryFormatRangeError(`SAS RLE: decoded ${op} byte(s), expected ${expectedLength}.`, { format: "SAS7BDAT", code: "DECOMPRESSED_LENGTH_MISMATCH", section: "SAS RLE output" });
    }
    return output;
}
/**
 * Decompress a SAS COMPRESS=BINARY (RDC) row.
 *
 * The expected row length is mandatory. Back-references are required to point
 * entirely into already-produced output, matching the non-overlapping RDC
 * reader contract in the upstream MIT implementation.
 */
export function decompressSasRdc(inputValue, expectedLength, options = {}) {
    const input = asBytes(inputValue);
    const output = allocateOutput(expectedLength, options);
    let ip = 0;
    let op = 0;
    while (ip < input.length) {
        requireInput(input, ip, 2, "SAS RDC control word");
        const control = (input[ip] << 8) | input[ip + 1];
        ip += 2;
        for (let bit = 0; bit < 16; bit++) {
            const isCommand = (control & (1 << (15 - bit))) !== 0;
            if (!isCommand) {
                if (ip >= input.length)
                    break; // Final partial control group.
                requireOutput(output, op, 1, "SAS RDC");
                output[op++] = input[ip++];
                continue;
            }
            requireInput(input, ip, 2, "SAS RDC command");
            const marker = input[ip++];
            const next = input[ip++];
            let insertLength = 0;
            let insertByte = 0;
            let copyLength = 0;
            let backOffset = 0;
            if (marker <= 0x0f) {
                insertLength = 3 + marker;
                insertByte = next;
            }
            else if ((marker >>> 4) === 1) {
                requireInput(input, ip, 1, "SAS RDC long run");
                insertLength = 19 + (marker & 0x0f) + next * 16;
                insertByte = input[ip++];
            }
            else if ((marker >>> 4) === 2) {
                requireInput(input, ip, 1, "SAS RDC long copy");
                copyLength = 16 + input[ip++];
                backOffset = 3 + (marker & 0x0f) + next * 16;
            }
            else {
                copyLength = marker >>> 4;
                backOffset = 3 + (marker & 0x0f) + next * 16;
            }
            if (insertLength > 0) {
                requireOutput(output, op, insertLength, "SAS RDC");
                output.fill(insertByte, op, op + insertLength);
                op += insertLength;
            }
            else if (copyLength > 0) {
                if (op < backOffset || copyLength > backOffset) {
                    throw new BinaryFormatSyntaxError("SAS RDC: invalid or overlapping back-reference.", { format: "SAS7BDAT", code: "INVALID_RDC_BACK_REFERENCE", offset: ip - 2, section: "SAS RDC command-stream" });
                }
                requireOutput(output, op, copyLength, "SAS RDC");
                output.copyWithin(op, op - backOffset, op - backOffset + copyLength);
                op += copyLength;
            }
        }
    }
    if (op !== expectedLength) {
        throw new BinaryFormatRangeError(`SAS RDC: decoded ${op} byte(s), expected ${expectedLength}.`, { format: "SAS7BDAT", code: "DECOMPRESSED_LENGTH_MISMATCH", section: "SAS RDC output" });
    }
    return output;
}
