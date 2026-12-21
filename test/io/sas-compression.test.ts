import { describe, expect, it } from "vitest";
import { decompressSasRdc, decompressSasRle } from "../../src/io/sas-compression.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

describe("SAS RLE decompression", () => {
  it("copies literal bytes", () => {
    expect([...decompressSasRle(new Uint8Array([0x80, 0x41]), 1)]).toEqual([0x41]);
  });

  it("decodes all four compact literal-copy command families", () => {
    for (const [command, count] of [[8, 1], [9, 17], [10, 33], [11, 49]] as const) {
      const input = new Uint8Array([command << 4, ...Array.from({ length: count }, (_, i) => i)]);
      expect([...decompressSasRle(input, count)]).toEqual(Array.from({ length: count }, (_, i) => i));
    }
  });

  it("expands short and long repeated-byte commands", () => {
    expect([...decompressSasRle(new Uint8Array([0xc0, 0x5a]), 3)]).toEqual([90, 90, 90]);
    expect([...decompressSasRle(new Uint8Array([0x40, 0x00, 0x5a]), 18)]).toEqual(Array(18).fill(90));
  });

  it("expands special blank and zero commands", () => {
    expect([...decompressSasRle(new Uint8Array([0xe1]), 3)]).toEqual([32, 32, 32]);
    expect([...decompressSasRle(new Uint8Array([0xf0]), 2)]).toEqual([0, 0]);
  });

  it("supports long literal copy commands", () => {
    const bytes = new Uint8Array(97);
    bytes[0] = 0x20; // COPY96
    bytes.fill(7, 1);
    expect([...decompressSasRle(bytes, 96)]).toEqual(Array(96).fill(7));
  });

  it("rejects truncation, reserved commands, and output-size mismatches", () => {
    expect(() => decompressSasRle(new Uint8Array([0x80]), 1)).toThrow(RangeError);
    expect(() => decompressSasRle(new Uint8Array([0x30]), 0)).toThrow(SyntaxError);
    expect(() => decompressSasRle(new Uint8Array([0xc0, 0x41]), 2)).toThrow(RangeError);
  });

  it("reports structured SAS decompression command and truncation context", () => {
    let syntaxError: unknown;
    try {
      decompressSasRle(new Uint8Array([0x30]), 0);
    } catch (error) {
      syntaxError = error;
    }
    expect(syntaxError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(syntaxError).toBeInstanceOf(SyntaxError);
    expect(syntaxError).toMatchObject({
      format: "SAS7BDAT",
      code: "RESERVED_RLE_COMMAND",
      offset: 0,
      section: "SAS RLE command-stream"
    });

    let rangeError: unknown;
    try {
      decompressSasRle(new Uint8Array([0x80]), 1);
    } catch (error) {
      rangeError = error;
    }
    expect(rangeError).toBeInstanceOf(BinaryFormatRangeError);
    expect(rangeError).toBeInstanceOf(RangeError);
    expect(rangeError).toMatchObject({
      format: "SAS7BDAT",
      code: "TRUNCATED_COMPRESSED_INPUT",
      offset: 1
    });
  });

  it("enforces the output allocation limit", () => {
    expect(() => decompressSasRle(new Uint8Array(), 10, { maxOutputLength: 9 })).toThrow(RangeError);
  });
});

describe("SAS RDC decompression", () => {
  it("copies literal bytes", () => {
    expect([...decompressSasRdc(new Uint8Array([0, 0, 0x41]), 1)]).toEqual([0x41]);
  });

  it("expands short repeated-byte runs", () => {
    expect([...decompressSasRdc(new Uint8Array([0x80, 0, 0x00, 0x5a]), 3)]).toEqual([90, 90, 90]);
  });

  it("copies a prior non-overlapping sequence", () => {
    const compressed = new Uint8Array([0x10, 0, 0x41, 0x42, 0x43, 0x30, 0]);
    expect([...decompressSasRdc(compressed, 6)]).toEqual([65, 66, 67, 65, 66, 67]);
  });

  it("rejects invalid back-references and truncated commands", () => {
    expect(() => decompressSasRdc(new Uint8Array([0x80, 0, 0x30, 0]), 3)).toThrow(SyntaxError);
    expect(() => decompressSasRdc(new Uint8Array([0x80, 0, 0x00]), 3)).toThrow(RangeError);
  });

  it("requires exact output length and enforces the allocation limit", () => {
    expect(() => decompressSasRdc(new Uint8Array([0, 0, 0x41]), 2)).toThrow(RangeError);
    expect(() => decompressSasRdc(new Uint8Array(), 10, { maxOutputLength: 9 })).toThrow(RangeError);
  });
});
