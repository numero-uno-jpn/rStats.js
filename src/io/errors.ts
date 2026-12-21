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

function validateContext(context: BinaryFormatErrorContext): void {
  if (!context.format.trim()) throw new TypeError("Binary format error requires a format name.");
  if (!context.code.trim()) throw new TypeError("Binary format error requires a stable code.");
  if (context.offset !== undefined && (!Number.isSafeInteger(context.offset) || context.offset < 0)) {
    throw new TypeError("Binary format error offset must be a nonnegative safe integer.");
  }
  if (context.record !== undefined && (!Number.isSafeInteger(context.record) || context.record < 1)) {
    throw new TypeError("Binary format error record must be a positive safe integer.");
  }
}

/** A malformed or unsupported structure in a binary data file. */
export class BinaryFormatSyntaxError extends SyntaxError implements BinaryFormatErrorContext {
  readonly format: string;
  readonly code: string;
  readonly offset: number | undefined;
  readonly section: string | undefined;
  readonly record: number | undefined;
  readonly variable: string | undefined;

  constructor(message: string, context: BinaryFormatErrorContext) {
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
export class BinaryFormatRangeError extends RangeError implements BinaryFormatErrorContext {
  readonly format: string;
  readonly code: string;
  readonly offset: number | undefined;
  readonly section: string | undefined;
  readonly record: number | undefined;
  readonly variable: string | undefined;

  constructor(message: string, context: BinaryFormatErrorContext) {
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
export function isBinaryFormatError(value: unknown): value is BinaryFormatSyntaxError | BinaryFormatRangeError {
  return value instanceof BinaryFormatSyntaxError || value instanceof BinaryFormatRangeError;
}
