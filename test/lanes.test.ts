// The four partial sums of src/internal/lanes.ts (claude-code-work #33) against exact sums, and the loops they hand back
import { describe, expect, it } from "vitest";
import { laneDeviations, laneProducts, laneSquares, laneSum } from "../src/internal/lanes.js";
import { center, covariance, mean, sum, variance } from "../src/internal/summary.js";

/** v as an integer times 2^-1074 */
const exact = (v: number): bigint => {
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, v);
  const bits = b.getBigUint64(0), e = Number((bits >> 52n) & 2047n), f = bits & ((1n << 52n) - 1n);
  const m = e === 0 ? f : (f | (1n << 52n)) << BigInt(e - 1);
  return bits >> 63n ? -m : m;
};
const abs = (v: bigint): bigint => (v < 0n ? -v : v);
let seed = 5;
const random = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const kinds: Record<string, () => number> = {
  ordinary: () => 50 + 3 * (random() - 0.5),
  integers: () => Math.round(random() * 9),
  "of both signs": () => random() - 0.5,
  "far from 0": () => 1e9 + random(),
  "of many sizes": () => (random() - 0.5) * 2 ** Math.round(random() * 90 - 45),
};

describe("four partial sums", () => {
  for (const [name, value] of Object.entries(kinds)) for (const n of [64, 65, 67, 200, 1003]) it(`${name}, n = ${n}`, () => {
    const x = Array.from({ length: n }, value);
    const s = laneSum(x)!;
    const total = x.reduce((a, v) => a + exact(v), 0n);
    // the bound holds, and is far below the last digit of a double
    expect(abs(exact(s.hi) + exact(s.lo) - total) <= exact(s.lost)).toBe(true);
    expect(s.lost).toBeLessThanOrEqual(2 ** -95 * x.reduce((a, v) => a + Math.abs(v), 0));
    const c = center(x)!;
    const d = laneDeviations(c.xs, c.n1, c.s6, c.e8)!;
    expect(Math.abs(d[0])).toBeLessThan(1e-28 * n * Math.max(...Array.from(c.xs, Math.abs)));
    // the products of a variable with itself are its squares
    const p = laneProducts(c, { ...c })!, q = laneSquares(c)!;
    expect(p[0]).toBe(q[0]);
    expect(Math.abs(p[1] - q[1])).toBeLessThanOrEqual(1e-29 * q[0]);
  });

  it("gives back what is not finite, for the loop that scales", () => {
    const big: number[] = Array.from({ length: 100 }, (_, i) => (i % 2 ? 1.7e308 : 1.6e308));
    expect(laneSum(big)).toBeUndefined();
    expect(sum(big)).toBe(Infinity);
    expect(mean(big)).toBe(1.7e308 / 2 + 1.6e308 / 2);
    expect(laneSum([...big.fill(1), Infinity])).toBeUndefined();
  });

  it("is used from 64 values on without a step in the results", () => {
    for (const n of [63, 64, 65]) {
      const x = Array.from({ length: n }, (_, i) => i + 1), y = x.map((v) => 3 * v + 1e6);
      expect(mean(x)).toBe((n + 1) / 2);
      expect(variance(x)).toBe((n * (n + 1)) / 12);
      expect(covariance(x, y)).toBe((n * (n + 1)) / 4);
    }
  });
});
