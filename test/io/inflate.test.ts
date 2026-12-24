// The inflate of src/io/inflate.ts against Node's zlib (used here only, as the compressor and the reference): every
// block type, compression level and strategy, sizes around the window and the block sizes, and malformed inputs.
import { describe, expect, it } from "vitest";
import { constants, deflateRawSync, deflateSync } from "node:zlib";
import { inflateRaw, inflateZlib } from "../../src/io/inflate.js";
import { noteTime } from "../helpers/timing.js";

const ctx = { format: "TEST", section: "test" };

/** Deterministic data of several kinds: random bytes, text with repeats, runs, and a mixture */
function sample(kind: string, n: number, seed: number): Uint8Array {
  let s = seed >>> 0 || 1;
  const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) >>> 8) & 0xff;
  const out = new Uint8Array(n);
  const words = ["alpha ", "beta ", "gamma ", "delta ", "<c r=\"A1\" t=\"s\"><v>12</v></c>", "\n"];
  for (let i = 0; i < n;) {
    if (kind === "random") out[i++] = rnd();
    else if (kind === "run") out[i++] = rnd() < 250 ? 7 : rnd();
    else {
      const w = kind === "text" || rnd() < 200 ? words[rnd() % words.length]! : String.fromCharCode(rnd());
      for (let k = 0; k < w.length && i < n; k++) out[i++] = w.charCodeAt(k) & 0xff;
    }
  }
  return out;
}

/** Byte equality (toEqual walks every element and is slow on large arrays) */
const same = (a: Uint8Array, b: Uint8Array): boolean =>
  Buffer.from(a.buffer, a.byteOffset, a.length).equals(Buffer.from(b.buffer, b.byteOffset, b.length));

describe("inflate", () => {
  const sizes = [0, 1, 2, 255, 256, 1000, 32767, 32768, 32769, 65535, 65536, 200_000];
  const kinds = ["random", "text", "run", "mixed"];
  const settings: [string, object][] = [
    ["level 0 (stored)", { level: 0 }],
    ["level 1", { level: 1 }],
    ["level 6", { level: 6 }],
    ["level 9", { level: 9 }],
    ["fixed codes", { strategy: constants.Z_FIXED }],
    ["Huffman only", { strategy: constants.Z_HUFFMAN_ONLY }],
    ["RLE", { strategy: constants.Z_RLE }],
    ["small window", { windowBits: 9, memLevel: 1 }],
  ];
  for (const [name, opts] of settings) {
    it(`raw and zlib, ${name}`, () => {
      let seed = 1;
      for (const kind of kinds) {
        for (const n of sizes) {
          const data = sample(kind, n, seed++);
          const raw = new Uint8Array(deflateRawSync(data, opts));
          expect(same(inflateRaw(raw, { expectedSize: n, maxSize: 1 << 24 }, ctx), data)).toBe(true);
          expect(same(inflateRaw(raw, { maxSize: 1 << 24 }, ctx), data)).toBe(true);
          const z = new Uint8Array(deflateSync(data, opts));
          expect(same(inflateZlib(z, { expectedSize: n, maxSize: 1 << 24 }, ctx), data)).toBe(true);
        }
      }
    });
  }

  it("flushes in the middle (empty stored blocks, several blocks)", () => {
    const data = sample("mixed", 100_000, 9);
    const raw = new Uint8Array(deflateRawSync(data, { level: 6, chunkSize: 1024, finishFlush: constants.Z_FINISH }));
    expect(same(inflateRaw(raw, { maxSize: 1 << 24 }, ctx), data)).toBe(true);
  });

  it("rejects malformed and oversized input", () => {
    const data = sample("text", 50_000, 3);
    const raw = new Uint8Array(deflateRawSync(data));
    expect(() => inflateRaw(raw.subarray(0, raw.length - 10), { maxSize: 1 << 24 }, ctx)).toThrow(SyntaxError);
    expect(() => inflateRaw(raw, { maxSize: 1000 }, ctx)).toThrow(RangeError);
    expect(() => inflateRaw(raw, { expectedSize: 49_999, maxSize: 1 << 24 }, ctx)).toThrow(RangeError);
    expect(() => inflateRaw(new Uint8Array([0x07]), { maxSize: 100 }, ctx)).toThrow(SyntaxError); // block type 3
    // a stored block whose NLEN is not the complement of LEN
    expect(() => inflateRaw(new Uint8Array([0x01, 0x02, 0x00, 0x00, 0x00, 0xaa, 0xbb]), { maxSize: 100 }, ctx)).toThrow(SyntaxError);
    const z = new Uint8Array(deflateSync(data));
    const bad = z.slice();
    bad[bad.length - 1]! ^= 1;
    expect(() => inflateZlib(bad, { maxSize: 1 << 24 }, ctx)).toThrow(/checksum/);
    const badHeader = z.slice();
    badHeader[1]! ^= 1;
    expect(() => inflateZlib(badHeader, { maxSize: 1 << 24 }, ctx)).toThrow(/header/);
  });

  it("is quick enough on a large input", () => {
    const data = sample("mixed", 20_000_000, 5);
    const raw = new Uint8Array(deflateRawSync(data));
    const t = performance.now();
    const out = inflateRaw(raw, { expectedSize: data.length, maxSize: 1 << 26 }, ctx);
    const ms = performance.now() - t;
    expect(same(out, data)).toBe(true);
    // a generous bound for slow machines
    noteTime(ms, 20_000);
  });
});
