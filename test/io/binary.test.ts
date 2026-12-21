import { describe, expect, it } from "vitest";
import { BinaryReader } from "../../src/io/binary.js";
import { BinaryFormatRangeError } from "../../src/io/errors.js";

describe("BinaryReader", () => {
  it("reads integers and floating-point values in little-endian order", () => {
    const bytes = new Uint8Array([
      0x34, 0x12,
      0xfe, 0xff,
      0x78, 0x56, 0x34, 0x12,
      0x00, 0x00, 0x80, 0x3f,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0xf0, 0x3f
    ]);
    const reader = new BinaryReader(bytes);
    expect(reader.readU16()).toBe(0x1234);
    expect(reader.readI16()).toBe(-2);
    expect(reader.readU32()).toBe(0x12345678);
    expect(reader.readF32()).toBe(1);
    expect(reader.readF64()).toBe(1);
    expect(reader.remaining).toBe(0);
  });

  it("supports big-endian reads and signed 64-bit integers", () => {
    const bytes = new Uint8Array([0x01, 0x02, 0x03, 0x04, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xfe]);
    const reader = new BinaryReader(bytes, false);
    expect(reader.readU32()).toBe(0x01020304);
    expect(reader.readI64()).toBe(-2n);
  });

  it("respects a typed-array view's byteOffset and byteLength", () => {
    const backing = new Uint8Array([99, 88, 1, 2, 3, 4, 77]);
    const reader = new BinaryReader(backing.subarray(2, 6), false);
    expect(reader.length).toBe(4);
    expect(reader.readU32()).toBe(0x01020304);
  });

  it("supports seek, skip, alignment, peek, and bounded sub-readers", () => {
    const reader = new BinaryReader(new Uint8Array([1, 2, 3, 4, 5, 6]));
    expect([...reader.peekBytes(2)]).toEqual([1, 2]);
    expect(reader.position).toBe(0);
    reader.skip(1);
    reader.align(4);
    expect(reader.position).toBe(4);
    const child = reader.readSubReader(2, false);
    expect(child.readU16()).toBe(0x0506);
    expect(reader.remaining).toBe(0);
    reader.seek(0);
    expect(reader.readU8()).toBe(1);
  });

  it("rejects invalid lengths and offsets without advancing the cursor", () => {
    const reader = new BinaryReader(new Uint8Array([1, 2]));
    expect(() => reader.readBytes(-1)).toThrow(TypeError);
    expect(() => reader.readBytes(1.5)).toThrow(TypeError);
    expect(() => reader.readU32()).toThrow(RangeError);
    let truncation: unknown;
    try { reader.readU32(); } catch (error) { truncation = error; }
    expect(truncation).toBeInstanceOf(BinaryFormatRangeError);
    expect(truncation).toMatchObject({
      format: "Binary",
      code: "TRUNCATED_INPUT",
      offset: 0,
      section: "binary-reader"
    });
    expect(reader.position).toBe(0);
    expect(() => reader.seek(3)).toThrow(RangeError);
    expect(() => reader.align(0)).toThrow(TypeError);
  });

  it("accepts an ArrayBuffer and reads unsigned 64-bit values", () => {
    const buffer = new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]).buffer;
    expect(new BinaryReader(buffer).readU64()).toBe(0xffffffffffffffffn);
  });
});
