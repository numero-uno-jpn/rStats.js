// The sum by values cut in two (src/internal/lanes.ts, splitSum): exact but for a bound, which decides whether mean and
// sum may use it
import { describe, expect, it } from "vitest";
import { mean, sum } from "../src/index.js";
import { splitSum } from "../src/internal/lanes.js";

let seed = 11;
const random = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const normal = (): number => Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random());

/** v as an integer times 2^-200 (the values here are multiples of it) */
const units = (v: number): bigint => BigInt(v * 2 ** 200);
const total = (x: readonly number[]): bigint => x.reduce((a, v) => a + units(v), 0n);
const abs = (v: bigint): bigint => (v < 0n ? -v : v);

const kinds: Record<string, () => number> = {
  normal,
  "one decimal": () => Math.round(500 + 30 * normal()) / 10,
  integers: () => Math.floor(random() * 100),
  "far from 0": () => 1e9 + normal(),
  "a few huge values": () => (random() < 0.01 ? 1e15 * normal() : normal()),
  "powers of 2": () => (random() < 0.5 ? -1 : 1) * 2 ** Math.floor(random() * 80 - 40),
};

describe("splitSum", () => {
  for (const [name, value] of Object.entries(kinds)) it(`is within its bound of the exact sum: ${name}`, () => {
    for (const n of [64, 65, 67, 1000, 20001]) {
      const x = Array.from({ length: n }, value);
      const s = splitSum(x)!;
      expect(abs(units(s.hi) + units(s.lo) - total(x)) <= units(s.lost)).toBe(true);
    }
  });

  it("leaves values that are not finite numbers, and extreme magnitudes, to the other loops", () => {
    const x = Array.from({ length: 70 }, normal);
    for (const bad of [NaN, Infinity, -Infinity, "3", undefined, null]) for (const at of [0, 63, 69]) {
      expect(splitSum(x.map((v, i) => (i === at ? (bad as number) : v)))).toBeUndefined();
    }
    for (const scale of [1e300, 1e-300, 0]) expect(splitSum(x.map((v) => v * scale))).toBeUndefined();
  });
});

describe("mean and sum of long data", () => {
  it("are rounded correctly beside a tie of the last digit", () => {
    // 1 + 2^-53 lies halfway between two doubles; what is added decides
    const x = [1, 2 ** -53, ...new Array<number>(100).fill(0)];
    expect(sum(x)).toBe(1);
    expect(sum([...x, 2 ** -140])).toBe(1 + 2 ** -52);
    expect(sum([...x, -(2 ** -140)])).toBe(1);
    expect(mean([...x, 2 ** -140, ...new Array<number>(25).fill(0)])).toBe((1 + 2 ** -52) / 128);
  });

  it("keep what is left where large values cancel", () => {
    const large = Array.from({ length: 200 }, () => 1e15 * normal());
    const x = [...large, 1e-9, ...large.map((v) => -v)];
    expect(sum(x)).toBe(1e-9);
    expect(mean(x)).toBe(1e-9 / 401);
  });

  it("give NaN, infinite values and naRm as on short data", () => {
    const x = Array.from({ length: 100 }, (_, i) => i);
    expect(mean([...x, NaN])).toBeNaN();
    expect(mean([...x, NaN], { naRm: true })).toBe(49.5);
    expect(mean([...x, -Infinity])).toBe(-Infinity);
    expect(mean([...x, 1e6], { trim: 0.01 })).toBe(50);
    expect(() => mean([...x, NaN], { trim: NaN })).toThrow(RangeError);
  });
});
