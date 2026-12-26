// The sums of squares and products by values cut in two (src/internal/lanes.ts): within their bounds of the exact sums,
// which decide whether variance, cov, cor, tTest and onewayTest may use them
import { describe, expect, it } from "vitest";
import { cov, onewayTest, variance } from "../src/index.js";
import { cutOf } from "../src/internal/lanes.js";
import { groupMoments, quickMoments, quickProducts, quickVariance } from "../src/internal/summary.js";
import type { Bounded } from "../src/internal/lanes.js";

let seed = 17;
const random = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const normal = (): number => Math.sqrt(-2 * Math.log(random() + 1e-12)) * Math.cos(2 * Math.PI * random());

/** v as an integer times 2^-bits (the values here are multiples of 2^-200, their products of 2^-400) */
const units = (v: number, bits: number): bigint => BigInt(v * 2 ** bits);
const abs = (v: bigint): bigint => (v < 0n ? -v : v);
/** Whether the bounded sum is within its bound of num / den (num in units of 2^-400) */
const within = ({ s, lost }: Bounded, num: bigint, den: bigint): boolean => abs((units(s[0], 400) + units(s[1], 400)) * den - num) <= units(lost, 400) * den;
const total = (x: readonly number[]): bigint => x.reduce((a, v) => a + units(v, 200), 0n);
const products = (x: readonly number[], y: readonly number[]): bigint => x.reduce((a, v, i) => a + units(v, 200) * units(y[i]!, 200), 0n);

const kinds: Record<string, () => number> = {
  normal,
  "mean 50": () => 50 + 3 * normal(),
  "mean -3": () => -3 + normal(),
  "one decimal": () => Math.round(500 + 30 * normal()) / 10,
  integers: () => Math.floor(random() * 100),
  "far from 0": () => 1e9 + normal(),
  skewed: () => Math.exp(2 * normal()),
  "a few huge values": () => (random() < 0.01 ? 1e8 * normal() : normal()),
};

describe("quickMoments", () => {
  for (const [name, value] of Object.entries(kinds)) it(`is within its bounds of the exact sums: ${name}`, () => {
    for (const n of [64, 65, 67, 1000, 20001]) {
      const [x, y] = [Array.from({ length: n }, value), Array.from({ length: n }, value)];
      const [p, q] = [quickMoments(x)!, quickMoments(y)!];
      const N = BigInt(n);
      expect(within(p.mean, total(x) << 200n, N)).toBe(true);
      expect(within(p.sum, (total(x) - N * units(p.cut.c, 200)) << 200n, 1n)).toBe(true);
      expect(within(p.ss, N * products(x, x) - total(x) ** 2n, N)).toBe(true);
      expect(within(quickProducts(p, q), N * products(x, y) - total(x) * total(y), N)).toBe(true);
      // and the bound is far below the last digit
      expect(p.ss.lost).toBeLessThan(p.ss.s[0] * 2 ** -56);
    }
  });

  it("takes a value off only where that is exact", () => {
    const x = Array.from({ length: 100 }, (_, i) => 50 + i / 10);
    expect(cutOf(x)!.c).toBeGreaterThan(50);
    expect(cutOf(x.map((v) => -v))!.c).toBeLessThan(-50);
    expect(cutOf([...x, 1])!.c).toBe(0);
    expect(cutOf([...x, 1000])!.c).toBe(0);
  });

  it("leaves short and constant data, values that are not finite numbers and extreme magnitudes to the other steps", () => {
    const x = Array.from({ length: 70 }, normal);
    expect(quickMoments(x.slice(0, 63))).toBeUndefined();
    expect(quickMoments(x.map(() => 0.1))).toBeUndefined();
    for (const bad of [NaN, Infinity, "3", undefined, null]) for (const at of [0, 63, 69]) expect(quickVariance(x.map((v, i) => (i === at ? (bad as number) : v)))).toBeUndefined();
    for (const scale of [1e200, 1e-200]) expect(quickMoments(x.map((v) => v * scale))).toBeUndefined();
  });
});

describe("the functions on long data", () => {
  it("give exact values", () => {
    // 1, ..., n: variance n (n + 1) / 12
    for (const n of [99, 1000, 100000]) {
      const x = Array.from({ length: n }, (_, i) => i + 1);
      expect(variance(x)).toBe((n * (n + 1)) / 12);
      expect(variance(x.map((v) => v + 2 ** 30))).toBe((n * (n + 1)) / 12);
      expect(cov(x, x.map((v) => -3 * v))).toBe((-3 * n * (n + 1)) / 12);
    }
  });

  it("have no sum of squares between equal groups", () => {
    const x = Array.from({ length: 200 }, normal);
    // (the two double-double means may differ in their last place)
    expect(groupMoments([x, x.slice()]).ssBetween).toBeLessThan(1e-60);
    expect(onewayTest([x, x.slice()], { varEqual: true }).statistic).toBe(0);
  });

  it("have the moments of every group, short and long together", () => {
    const [x, y] = [Array.from({ length: 200 }, normal), Array.from({ length: 10 }, normal)];
    const m = groupMoments([x, y]);
    expect(m.variance.map((v) => v * 4 ** m.k)).toEqual([variance(x), variance(y)]);
  });
});
