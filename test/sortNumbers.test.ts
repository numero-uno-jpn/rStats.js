import { describe, expect, it } from "vitest";
import { orderStatistics, rankAndTies, sortNumbers } from "../src/internal/sortNumbers.js";
import { glm, ksTest, lm, median, quantile, rank, step, tTest, type LmFormulaResult } from "../src/index.js";

const places = (x: readonly number[]): string[] => x.map((v) => (Object.is(v, -0) ? "-0" : String(v)));

describe("sortNumbers gives the array of sort((a, b) => a - b)", () => {
  const kinds: Record<string, (i: number) => number> = {
    distinct: (i) => Math.sin(i * 12.9898) * 43758.5453,
    ties: (i) => (i * 7) % 5,
    "zeros of both signs": (i) => [0, -0, 1, -0, -1, 0][(i * 5) % 6]!,
    "extreme sizes": (i) => [1e308, -1e308, 5e-324, -5e-324, Infinity, -Infinity, 1][(i * 3) % 7]!,
  };
  for (const [name, f] of Object.entries(kinds)) {
    it.each([0, 1, 2, 63, 64, 65, 500])(`${name}, %i values`, (n) => {
      const x = Array.from({ length: n }, (_, i) => f(i));
      const given = x.slice();
      expect(places(sortNumbers(x))).toEqual(places([...x].sort((a, b) => a - b)));
      expect(places(x)).toEqual(places(given)); // the argument is not changed
    });
  }
  it("keeps the sign of a median of 0 on long data", () => {
    const x = Array.from({ length: 101 }, (_, i) => (i === 50 ? -0 : 0));
    expect(Object.is(median(x), -0)).toBe(true);
    expect(Object.is(quantile(x, 0), 0)).toBe(true);
  });
});

/** A reproducible sequence of numbers in (0, 1) */
const uniform = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s + 0.5) / 2 ** 32;
  };
};

describe("orderStatistics gives the values of the sorted data", () => {
  const u = uniform(3);
  const orders: Record<string, (n: number) => number[]> = {
    random: (n) => Array.from({ length: n }, u),
    ties: (n) => Array.from({ length: n }, () => Math.floor(u() * 4)),
    constant: (n) => new Array<number>(n).fill(2),
    ascending: (n) => Array.from({ length: n }, (_, i) => i),
    descending: (n) => Array.from({ length: n }, (_, i) => -i),
    "up and down": (n) => Array.from({ length: n }, (_, i) => (i % 2 ? i : n - i)),
    "zeros of both signs": (n) => Array.from({ length: n }, () => (u() < 0.5 ? -0 : 0)),
    infinite: (n) => Array.from({ length: n }, () => (u() < 0.2 ? Infinity : u() < 0.2 ? -Infinity : u())),
  };
  for (const [name, f] of Object.entries(orders)) {
    it.each([1, 2, 63, 64, 200, 5000])(`${name}, %i values, in any order of asking`, (n) => {
      const x = f(n);
      const given = x.slice();
      const sorted = [...x].sort((a, b) => a - b);
      const at = orderStatistics(x);
      const asked = [Math.floor(n / 2), 0, n - 1, ...Array.from({ length: 20 }, () => Math.floor(u() * n)), 0];
      expect(places(asked.map((i) => at(i)!))).toEqual(places(asked.map((i) => sorted[i]!)));
      expect(at(n)).toBeUndefined();
      expect(at(-1)).toBeUndefined();
      expect(places(x)).toEqual(places(given));
    });
  }
});

describe("rankAndTies", () => {
  /** The definition: the mean of the positions of the equal values in the sorted data */
  const byDefinition = (x: readonly (number | string)[]): number[] =>
    x.map((v) => 1 + x.filter((w) => w < v).length + (x.filter((w) => w === v).length - 1) / 2);
  it.each([1, 2, 5, 70, 300])("has the mean ranks and the sizes of the ties of %i values", (n) => {
    const u = uniform(n);
    for (const f of [u, () => Math.floor(u() * 9), () => [0, -0, 1, Infinity, -Infinity][Math.floor(u() * 5)]!]) {
      const x = Array.from({ length: n }, f);
      const { ranks, ties } = rankAndTies(x);
      expect(ranks).toEqual(byDefinition(x));
      const sizes = [...new Set(x)].sort((a, b) => a - b).map((v) => x.filter((w) => w === v).length);
      expect(ties).toEqual(sizes.filter((t) => t > 1));
      expect(rank(x)).toEqual(ranks);
    }
  });
  it("ranks strings by comparison (untyped callers)", () => {
    const x = ["b", "a", "c", "a", "10", "9"];
    expect(rank(x as unknown as number[])).toEqual(byDefinition(x));
    expect(rank(x as unknown as number[], { tiesMethod: "min" })).toEqual([5, 3, 6, 3, 1, 2]);
  });
});

describe("the review of 1.49.1", () => {
  it("tTest keeps the mean of values that cancel to nearly a subnormal", () => {
    const x = [1, -1, 3.9999999999999996e-308];
    expect((tTest(x, [1, 2, 3]).estimate as number[])[0]).toBe(1.3333333333333335e-308);
  });
  it("step keeps the caller's weights and the rows of the data on its fit", () => {
    const y = [2.1, 3.9, 6.2, 8.1, 9.8, 12.3, 13.9, 16.2, 18.1, 19.7];
    const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const g = [..."abababbaab"];
    const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
    const data = { y, x, g };
    const s = step(lm("y ~ 1", data, { weights }) as LmFormulaResult, data, { scope: "~ x + g" });
    expect(s.fit.weights).toEqual(weights);
    const uneven = { junk: [1, 2, 3, 4, 5, 6, 7, 8], y, x: [null, 2, null, 4, 5, 6, 7, 8, 9, 10], g };
    const t = step(lm("y ~ x", uneven) as LmFormulaResult, uneven, { scope: "~ x + g", k: 0.001 });
    expect(t.fit.rows).toEqual([1, 3, 4, 5, 6, 7, 8, 9]);
  });
  it("ksTest takes strings of digits as numbers (untyped callers)", () => {
    const [x, y] = [["10", "10", "2", "9"], ["10", "2", "9", "9"]];
    const r = ksTest(x as unknown as number[], y as unknown as number[]);
    expect(r.statistic).toBe(0.25);
    expect(r.pValue).toBe(ksTest(x.map(Number), y.map(Number)).pValue);
  });
  it.each(["lm", "glm"] as const)("step on %s returns a fit of the caller's data, not of a copy", (kind) => {
    const data = { y: [2.1, 3.9, 6.2, 8.1, 9.8, 12.3], x: [1, 2, 3, 4, 5, 6.5], z: [3, 1, 4, 1, 5, 9] };
    const start = kind === "lm" ? lm("y ~ 1", data) : glm("y ~ 1", data);
    const { fit } = step(start as LmFormulaResult, data, { scope: "~ x + z", direction: "forward" });
    expect((fit as unknown as { formulaInfo: { data: unknown } }).formulaInfo.data).toBe(data);
  });
});
