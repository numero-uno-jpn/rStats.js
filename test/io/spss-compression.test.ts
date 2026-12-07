import { describe, expect, it } from "vitest";
import { decompressSpssZsavBlock, decompressSpssZsavData, SpssSavCompressedStream } from "../../src/io/spss-compression.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

/** The error that a call throws (fails the test when it returns) */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected the call to throw");
}

function control(...codes: number[]): Uint8Array {
  const bytes = new Uint8Array(8);
  bytes.set(codes);
  return bytes;
}

async function deflateZlib(input: Uint8Array): Promise<Uint8Array> {
  const payload = input.slice().buffer as ArrayBuffer;
  const stream = new Blob([payload]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

describe("SPSS SAV compressed-row decoder", () => {
  it("decodes bias-coded numeric values and skips zero control bytes", () => {
    const decoder = new SpssSavCompressedStream(control(0, 105), { bias: 100 });
    const row = decoder.readRow(8)!;
    expect(new DataView(row.buffer).getFloat64(0, true)).toBe(5);
    expect(decoder.readRow(8)).toBeNull();
  });

  it("copies literal eight-byte values and preserves control state across rows", () => {
    const input = new Uint8Array(8 + 8 + 8);
    input.set(control(253, 254), 0);
    input.set(new TextEncoder().encode("12345678"), 8);
    const decoder = new SpssSavCompressedStream(input, { bias: 100 });
    expect(new TextDecoder().decode(decoder.readRow(8)!)).toBe("12345678");
    expect(new TextDecoder().decode(decoder.readRow(8)!)).toBe("        ");
  });

  it("expands system-missing values using the configured bit pattern", () => {
    const decoder = new SpssSavCompressedStream(control(255), { bias: 100 });
    const row = decoder.readRow(8)!;
    expect(new DataView(row.buffer).getBigUint64(0, true)).toBe(0xffefffffffffffffn);
  });

  it("writes numeric values in big-endian order", () => {
    const decoder = new SpssSavCompressedStream(control(105), { bias: 100, byteOrder: "big" });
    const row = decoder.readRow(8)!;
    expect(new DataView(row.buffer).getFloat64(0, false)).toBe(5);
  });

  it("reports structured truncation context for SAV compressed literals", () => {
    let caught: unknown;
    try {
      new SpssSavCompressedStream(control(253), { bias: 100 }).readRow(8);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatRangeError);
    expect(caught).toBeInstanceOf(RangeError);
    expect(caught).toMatchObject({
      format: "SPSS SAV",
      code: "TRUNCATED_LITERAL",
      section: "compressed-row"
    });
  });

  it("rejects invalid byte order and non-bigint missing-value options", () => {
    expect(() => new SpssSavCompressedStream(control(105), {
      bias: 100,
      byteOrder: "middle" as "little" | "big"
    })).toThrow(TypeError);
    expect(() => new SpssSavCompressedStream(control(105), {
      bias: 100,
      missingValueBits: "1" as unknown as bigint
    })).toThrow(TypeError);
  });

  it("treats invalid missing-value bit patterns as caller option errors", () => {
    expect(() => new SpssSavCompressedStream(control(105), {
      bias: 100,
      missingValueBits: -1n
    })).toThrow(TypeError);
    expect(() => new SpssSavCompressedStream(control(105), {
      bias: 100,
      missingValueBits: 0x1_0000_0000_0000_0000n
    })).toThrow(TypeError);
  });

  it("recognizes the end marker and rejects malformed row streams", () => {
    expect(new SpssSavCompressedStream(control(252), { bias: 100 }).readRow(8)).toBeNull();
    expect(() => new SpssSavCompressedStream(new Uint8Array(7), { bias: 100 }).readRow(8)).toThrow(RangeError);
    expect(() => new SpssSavCompressedStream(control(253), { bias: 100 }).readRow(8)).toThrow(RangeError);
    expect(() => new SpssSavCompressedStream(control(105), { bias: 100 }).readRow(7)).toThrow(TypeError);
    expect(() => new SpssSavCompressedStream(control(105), { bias: 100, maxRowLength: 8 }).readRow(16)).toThrow(RangeError);
  });
});

describe("SPSS ZSAV zlib block decoder", () => {
  it("decompresses zlib-wrapped blocks and checks exact output length", async () => {
    const raw = new TextEncoder().encode("SPSS ZSAV block payload");
    const compressed = await deflateZlib(raw);
    expect(await decompressSpssZsavBlock(compressed, raw.length)).toEqual(raw);
  });

  it("rejects output-size mismatches and oversized blocks", async () => {
    const raw = new Uint8Array([1, 2, 3, 4]);
    const compressed = await deflateZlib(raw);
    expect(() => decompressSpssZsavBlock(compressed, 3)).toThrow(RangeError);
    expect(() => decompressSpssZsavBlock(compressed, 4, { maxOutputLength: 3 })).toThrow(RangeError);
  });
});


async function makeZsav(uncompressed: Uint8Array, littleEndian = true): Promise<Uint8Array> {
  const compressed = await deflateZlib(uncompressed);
  const trailerOffset = 24 + compressed.length;
  const trailerLength = 48;
  const file = new Uint8Array(trailerOffset + trailerLength);
  const header = new DataView(file.buffer);
  header.setBigUint64(0, 0n, littleEndian);
  header.setBigUint64(8, BigInt(trailerOffset), littleEndian);
  header.setBigUint64(16, BigInt(trailerLength), littleEndian);
  file.set(compressed, 24);
  const trailer = new DataView(file.buffer, trailerOffset, trailerLength);
  trailer.setBigInt64(0, 0n, littleEndian);
  trailer.setBigInt64(8, 0n, littleEndian);
  trailer.setInt32(16, 65_536, littleEndian);
  trailer.setInt32(20, 1, littleEndian);
  trailer.setBigUint64(24, 0n, littleEndian);
  trailer.setBigUint64(32, 24n, littleEndian);
  trailer.setInt32(40, uncompressed.length, littleEndian);
  trailer.setInt32(44, compressed.length, littleEndian);
  return file;
}

describe("SPSS ZSAV container block directory", () => {
  it("rejects invalid ZSAV caller offsets and byte-order options", async () => {
    const file = await makeZsav(control(105, 252));
    expect(() => decompressSpssZsavData(file, Number.NaN)).toThrow(TypeError);
    expect(() => decompressSpssZsavData(file, 0, {
      byteOrder: "middle" as "little" | "big"
    })).toThrow(TypeError);
    expect(thrown(() => decompressSpssZsavData(file, file.length))).toMatchObject({
      name: "BinaryFormatRangeError",
      format: "SPSS SAV",
      code: "INVALID_ZSAV_DATA_START",
      offset: file.length,
      section: "zsav-header"
    });
  });


  it("validates offsets and assembles a zlib block for the SAV row decoder", async () => {
    const raw = control(105, 252);
    const file = await makeZsav(raw);
    const result = await decompressSpssZsavData(file, 0);
    expect(result.blockCount).toBe(1);
    expect(result.data).toEqual(raw);
    const rows = new SpssSavCompressedStream(result.data, { bias: 100 });
    expect(new DataView(rows.readRow(8)!.buffer).getFloat64(0, true)).toBe(5);
    expect(rows.readRow(8)).toBeNull();
  });

  it("reports structured ZSAV trailer and block-entry diagnostics", async () => {
    const raw = control(105, 252);
    const original = await makeZsav(raw);
    const trailerOffset = original.length - 48;

    const countMismatch = original.slice();
    new DataView(countMismatch.buffer).setInt32(trailerOffset + 20, 2, true);
    let countError: unknown;
    try {
      await decompressSpssZsavData(countMismatch, 0);
    } catch (error) {
      countError = error;
    }
    expect(countError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(countError).toMatchObject({
      format: "SPSS SAV",
      code: "ZSAV_BLOCK_COUNT_MISMATCH",
      offset: trailerOffset + 20,
      section: "zsav-trailer"
    });

    const badOffset = original.slice();
    new DataView(badOffset.buffer).setBigUint64(trailerOffset + 24, 1n, true);
    let offsetError: unknown;
    try {
      await decompressSpssZsavData(badOffset, 0);
    } catch (error) {
      offsetError = error;
    }
    expect(offsetError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(offsetError).toMatchObject({
      format: "SPSS SAV",
      code: "NONCONTIGUOUS_ZSAV_UNCOMPRESSED_OFFSET",
      offset: trailerOffset + 24,
      section: "zsav-block-entry",
      record: 1
    });

    const negativeSize = original.slice();
    new DataView(negativeSize.buffer).setInt32(trailerOffset + 40, -1, true);
    let sizeError: unknown;
    try {
      await decompressSpssZsavData(negativeSize, 0);
    } catch (error) {
      sizeError = error;
    }
    expect(sizeError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(sizeError).toMatchObject({
      format: "SPSS SAV",
      code: "NEGATIVE_ZSAV_BLOCK_SIZE",
      offset: trailerOffset + 40,
      section: "zsav-block-entry",
      record: 1
    });

    let limitError: unknown;
    try {
      await decompressSpssZsavData(original, 0, { maxBlockSize: 1 });
    } catch (error) {
      limitError = error;
    }
    expect(limitError).toBeInstanceOf(BinaryFormatRangeError);
    expect(limitError).toMatchObject({
      format: "SPSS SAV",
      code: "ZSAV_BLOCK_SIZE_LIMIT",
      offset: trailerOffset + 40,
      section: "zsav-block-entry",
      record: 1
    });
  });

  it("supports big-endian ZSAV directories and rejects invalid bounds", async () => {
    const raw = control(105, 252);
    const file = await makeZsav(raw, false);
    expect(await decompressSpssZsavData(file, 0, { byteOrder: "big" })).toMatchObject({ blockCount: 1 });
    const invalid = file.slice();
    new DataView(invalid.buffer).setBigUint64(8, 0xffffffffffffffffn, false);
    expect(() => decompressSpssZsavData(invalid, 0, { byteOrder: "big" })).toThrow(RangeError);
  });
});
