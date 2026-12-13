/** Structured, format-aware errors emitted by binary readers. */
export interface BinaryFormatErrorContext {
    readonly format: string;
    readonly code: string;
    readonly offset?: number | undefined;
    readonly section?: string | undefined;
    /** One-based record number when the source format is record-oriented. */
    readonly record?: number | undefined;
    /** Variable name when the error can be attributed to one variable. */
    readonly variable?: string | undefined;
}
export interface BinaryFormatErrorDetails extends BinaryFormatErrorContext {
    readonly name: string;
}
/** A malformed or unsupported structure in a binary data file. */
export declare class BinaryFormatSyntaxError extends SyntaxError implements BinaryFormatErrorContext {
    readonly format: string;
    readonly code: string;
    readonly offset: number | undefined;
    readonly section: string | undefined;
    readonly record: number | undefined;
    readonly variable: string | undefined;
    constructor(message: string, context: BinaryFormatErrorContext);
}
/** A truncated input or a file/resource size outside the supported range. */
export declare class BinaryFormatRangeError extends RangeError implements BinaryFormatErrorContext {
    readonly format: string;
    readonly code: string;
    readonly offset: number | undefined;
    readonly section: string | undefined;
    readonly record: number | undefined;
    readonly variable: string | undefined;
    constructor(message: string, context: BinaryFormatErrorContext);
}
/** Narrow a caught value to one of the structured binary-format errors. */
export declare function isBinaryFormatError(value: unknown): value is BinaryFormatSyntaxError | BinaryFormatRangeError;
