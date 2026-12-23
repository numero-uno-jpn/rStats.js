// review6 O6 (report() and "one-sided" beside an infinite limit of the data), O7 (the tolerance of proportions that sum
// to 1), O8 (a .sav whose encoding record names ASCII)
import { describe, expect, it } from "vitest";
import { fisherTest, powerStratify, tTest } from "../src/index.js";
import { report } from "../src/entries/format.js";
import { readSav } from "../src/entries/io.js";

describe("report(): one-sided (O6)", () => {
  const table = [[3, 0], [0, 5]];
  it("is said where the infinite limit comes from a zero cell", () => {
    expect(report(fisherTest(table, { alternative: "greater" }))).toContain("one-sided");
    expect(report(fisherTest(table, { alternative: "less" }))).toContain("one-sided");
    expect(report(fisherTest(table))).not.toContain("one-sided");
    expect(report(fisherTest([[0, 3], [5, 0]], { alternative: "less" }))).toContain("one-sided");
  });
  it("is left to the interval where its open end shows the side", () => {
    for (const alternative of ["less", "greater"] as const) {
      expect(report(tTest([1, 2, 3, 5], [2, 4, 6, 9], { alternative }))).not.toContain("one-sided");
      expect(report(fisherTest([[3, 2], [1, 5]], { alternative: "greater" }))).not.toContain("one-sided");
    }
  });
});

describe("proportions that sum to 1 (O7)", () => {
  const power = (p: number[]) => powerStratify(200, 1.25, p, p.map(() => 0.5), 0.6, p.map(() => 1));
  it("at most 0.02 from 1", () => {
    expect(() => power(Array(100).fill(0.0055))).toThrow("must sum to 1");
    expect(() => power(Array(100).fill(0.0149))).toThrow("must sum to 1");
    expect(() => power(Array(10).fill(0.097))).toThrow("must sum to 1");
    expect(power(Array(100).fill(0.0098))).toBeGreaterThan(0);
    expect(power(Array(6).fill(0.17))).toBeGreaterThan(0);
  });
});

/** A .sav of one numeric and one 16-byte string variable, with the character code and the encoding record given */
function sav(code: number, encoding: string | undefined, strings: string[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const bytes = (s: string) => new TextEncoder().encode(s);
  const i32 = (...v: number[]) => {
    const b = new DataView(new ArrayBuffer(4 * v.length));
    v.forEach((x, i) => b.setInt32(4 * i, x, true));
    parts.push(new Uint8Array(b.buffer));
  };
  const f64 = (v: number) => {
    const b = new DataView(new ArrayBuffer(8));
    b.setFloat64(0, v, true);
    parts.push(new Uint8Array(b.buffer));
  };
  const text = (s: string, n: number) => {
    const b = new Uint8Array(n).fill(32);
    b.set(bytes(s).subarray(0, n));
    parts.push(b);
  };
  text("$FL2", 4);
  text("@(#) SPSS DATA FILE test", 60);
  i32(2, 3, 0, 0, strings.length);
  f64(100);
  text("01 Jan 24", 9);
  text("10:10:10", 8);
  text("", 64);
  parts.push(new Uint8Array(3));
  const variable = (type: number, name: string, format: number) => {
    i32(2, type, 0, 0, format, format);
    text(name, 8);
  };
  variable(0, "X", (5 << 16) | (8 << 8) | 2);
  variable(16, "S", (1 << 16) | (16 << 8));
  variable(-1, "", 0);
  i32(7, 3, 4, 8, 11, 0, 0, -1, 1, 1, 2, code);
  i32(7, 4, 8, 3);
  f64(-Number.MAX_VALUE);
  f64(Number.MAX_VALUE);
  f64(-Number.MAX_VALUE);
  if (encoding !== undefined) {
    i32(7, 20, 1, encoding.length);
    parts.push(bytes(encoding));
  }
  i32(999, 0);
  strings.forEach((s, i) => {
    f64(i + 1);
    text(s, 16);
  });
  return new Uint8Array(parts.flatMap((p) => Array.from(p)));
}

describe("readSav: an encoding record that names ASCII (O8)", () => {
  it("reads UTF-8 strings as UTF-8 and says so, as for the code alone", () => {
    const alone = readSav(sav(2, undefined, ["日本語", "A"]));
    for (const name of ["US-ASCII", "ascii", "ANSI_X3.4-1968"]) {
      const r = readSav(sav(2, name, ["日本語", "A"]));
      expect([r.data.S, r.encoding, r.warnings]).toEqual([alone.data.S, alone.encoding, alone.warnings]);
    }
    expect(alone.data.S).toEqual(["日本語", "A"]);
    expect(readSav(sav(2, "US-ASCII", ["AB", "C"])).warnings).toEqual([]);
  });
});
