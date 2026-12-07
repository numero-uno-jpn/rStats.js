import { describe, expect, it } from "vitest";
import { decodeIbmHexFloat } from "../../src/io/ibm-hex-float.js";
import { BinaryFormatRangeError } from "../../src/io/errors.js";

describe("IBM hexadecimal floating-point decoding", () => {
  it("decodes the canonical positive, negative, zero, and two vectors", () => {
    expect(decodeIbmHexFloat(new Uint8Array([0x41, 0x10, 0, 0, 0, 0, 0, 0])).value).toBe(1);
    expect(decodeIbmHexFloat(new Uint8Array([0xc1, 0x10, 0, 0, 0, 0, 0, 0])).value).toBe(-1);
    expect(decodeIbmHexFloat(new Uint8Array(8)).value).toBe(0);
    expect(decodeIbmHexFloat(new Uint8Array([0x41, 0x20, 0, 0, 0, 0, 0, 0])).value).toBe(2);
  });

  it("decodes truncated numeric fields using their stored fraction width", () => {
    expect(decodeIbmHexFloat(new Uint8Array([0x41, 0x10, 0, 0])).value).toBe(1);
    expect(decodeIbmHexFloat(new Uint8Array([0x40, 0x80])).value).toBe(0.5);
  });

  it("preserves SAS special missing-value codes", () => {
    expect(decodeIbmHexFloat(new Uint8Array([0x2e, 0, 0])).missingCode).toBe(".");
    expect(decodeIbmHexFloat(new Uint8Array([0x5f, 0, 0])).missingCode).toBe("_");
    expect(decodeIbmHexFloat(new Uint8Array([0x41, 0, 0])).missingCode).toBe("A");
    expect(decodeIbmHexFloat(new Uint8Array([0x5a, 0, 0])).missingCode).toBe("Z");
  });

  it("reports structured context for invalid IBM numeric field widths", () => {
    expect(() => decodeIbmHexFloat(new Uint8Array(), {
      format: "SAS XPORT V5",
      offset: 920,
      section: "observation-data",
      record: 12,
      variable: "score"
    })).toThrowError(expect.objectContaining({
      name: "BinaryFormatRangeError",
      format: "SAS XPORT V5",
      code: "INVALID_IBM_HEX_FLOAT_WIDTH",
      offset: 920,
      section: "observation-data",
      record: 12,
      variable: "score"
    }));
    expect(() => decodeIbmHexFloat(new Uint8Array(9))).toThrow(BinaryFormatRangeError);
  });

  it("rejects lengths outside the supported IBM short/long fields", () => {
    expect(() => decodeIbmHexFloat(new Uint8Array())).toThrow(RangeError);
    expect(() => decodeIbmHexFloat(new Uint8Array(9))).toThrow(RangeError);
  });
});
