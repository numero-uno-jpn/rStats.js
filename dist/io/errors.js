function validateContext(context) {
    if (!context.format.trim())
        throw new TypeError("Binary format error requires a format name.");
    if (!context.code.trim())
        throw new TypeError("Binary format error requires a stable code.");
    if (context.offset !== undefined && (!Number.isSafeInteger(context.offset) || context.offset < 0)) {
        throw new TypeError("Binary format error offset must be a nonnegative safe integer.");
    }
    if (context.record !== undefined && (!Number.isSafeInteger(context.record) || context.record < 1)) {
        throw new TypeError("Binary format error record must be a positive safe integer.");
    }
}
/** A malformed or unsupported structure in a binary data file. */
export class BinaryFormatSyntaxError extends SyntaxError {
    format;
    code;
    offset;
    section;
    record;
    variable;
    constructor(message, context) {
        validateContext(context);
        super(message);
        this.name = "BinaryFormatSyntaxError";
        this.format = context.format;
        this.code = context.code;
        this.offset = context.offset;
        this.section = context.section;
        this.record = context.record;
        this.variable = context.variable;
    }
}
/** A truncated input or a file/resource size outside the supported range. */
export class BinaryFormatRangeError extends RangeError {
    format;
    code;
    offset;
    section;
    record;
    variable;
    constructor(message, context) {
        validateContext(context);
        super(message);
        this.name = "BinaryFormatRangeError";
        this.format = context.format;
        this.code = context.code;
        this.offset = context.offset;
        this.section = context.section;
        this.record = context.record;
        this.variable = context.variable;
    }
}
/** Narrow a caught value to one of the structured binary-format errors. */
export function isBinaryFormatError(value) {
    return value instanceof BinaryFormatSyntaxError || value instanceof BinaryFormatRangeError;
}
