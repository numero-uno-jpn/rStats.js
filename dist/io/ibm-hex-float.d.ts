import type { BinaryBufferInput } from "./binary.js";
export interface IbmHexFloatResult {
    /** Numeric value, or null for one of SAS's special numeric missing values. */
    readonly value: number | null;
    /** SAS missing-value code: ".", "_", or "A" through "Z"; null for ordinary numbers. */
    readonly missingCode: string | null;
}
/**
 * Decode an IBM System/360 hexadecimal floating-point value used by SAS XPORT.
 *
 * SAS stores an 8-byte IBM double, truncated at the right for shorter numeric
 * fields. The fraction occupies all bytes after the sign/exponent byte.
 */
export interface IbmHexFloatErrorContext {
    readonly format: string;
    readonly offset?: number | undefined;
    readonly section?: string | undefined;
    readonly record?: number | undefined;
    readonly variable?: string | undefined;
}
export declare function decodeIbmHexFloat(input: BinaryBufferInput, context?: IbmHexFloatErrorContext): IbmHexFloatResult;
