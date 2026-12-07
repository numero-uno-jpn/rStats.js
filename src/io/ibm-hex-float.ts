import type { BinaryBufferInput } from "./binary.js";
import { BinaryFormatRangeError } from "./errors.js";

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

export function decodeIbmHexFloat(input: BinaryBufferInput, context?: IbmHexFloatErrorContext): IbmHexFloatResult {
  const bytes = input instanceof ArrayBuffer
    ? new Uint8Array(input)
    : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);

  if (bytes.length < 1 || bytes.length > 8) {
    throw new BinaryFormatRangeError("IBM hexadecimal floating-point input must contain 1 to 8 bytes.", {
      format: context?.format ?? "IBM hexadecimal float",
      code: "INVALID_IBM_HEX_FLOAT_WIDTH",
      offset: context?.offset,
      section: context?.section ?? "numeric-field",
      record: context?.record,
      variable: context?.variable
    });
  }

  const first = bytes[0]!;
  let allFractionBytesZero = true;
  let fractionInteger = 0;
  for (let i = 1; i < bytes.length; i++) {
    const byte = bytes[i]!;
    if (byte !== 0) allFractionBytesZero = false;
    fractionInteger = fractionInteger * 256 + byte;
  }

  if (allFractionBytesZero) {
    const missingCode =
      first === 0x2e ? "." :
      first === 0x5f ? "_" :
      first >= 0x41 && first <= 0x5a ? String.fromCharCode(first) :
      null;
    if (missingCode !== null) return { value: null, missingCode };
    if (first === 0) return { value: 0, missingCode: null };
  }

  const sign = (first & 0x80) === 0 ? 1 : -1;
  const exponent = (first & 0x7f) - 64;
  const fractionBits = (bytes.length - 1) * 8;
  const fraction = fractionBits === 0
    ? 0
    : fractionInteger / 2 ** fractionBits;
  const value = sign * fraction * 16 ** exponent;
  return { value, missingCode: null };
}
