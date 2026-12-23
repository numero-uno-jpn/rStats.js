// ansariTest's normal approximation (review 4, ranks R3 and R4): the ties at the ends of the search, which are ratios
// x_i / y_j, and an estimate that was an end of the range although the statistic crosses its mean inside it.
import { describe, expect, it } from "vitest";
import { ansariTest } from "../src/index.js";

const options = { confInt: true, exact: false } as const;
const scaled = (v: number[], D: number): number[] => v.map((u) => u / D);
/** The standardised statistic of x / s against y has the sign of this (the one-sided p-value against 1/2) */
const sign = (x: number[], y: number[], s: number): number => Math.sign((ansariTest(scaled(x, s), y, { exact: false, alternative: "greater" }).pValue as number) - 0.5);

describe("ansariTest, ties at the ends of the search", () => {
  it.each([
    [[303, 302, 304, 304], [304, 300, 304, 304, 304, 302], 3],
    [[20003, 20027, 20008, 20006, 20027], [20020, 20008, 20024, 20000, 20010, 20027], 10],
  ])("%j against %j: the same estimate over %d", (x, y, D) => {
    for (const alternative of ["greater", "two.sided", "less"] as const) {
      const one = ansariTest(x, y, { ...options, alternative });
      const other = ansariTest(scaled(x, D), scaled(y, D), { ...options, alternative });
      // (NaN in both, or the same number in both)
      if (Number.isNaN(one.estimate)) expect(other.estimate).toBeNaN();
      else expect(other.estimate).toBeCloseTo(one.estimate as number, 3);
      // (an open end is 0 or Infinity, a limit that cannot be formed NaN, in both units)
      one.confInt!.forEach((v, i) => {
        if (Number.isFinite(v)) expect(other.confInt![i]).toBeCloseTo(v, 3);
        else expect(other.confInt![i]).toBe(v);
      });
      expect(one.warnings).toEqual(other.warnings);
    }
  });
});

describe("ansariTest, an estimate where the statistic crosses its mean", () => {
  // R 4.6.2 gives an end of the search range for these (experiments/fix1492/P3/01-ansari.out)
  it.each([
    [[18, 7, 11, 39, 5, 26, 10, 32, 7, 19, 12, 21, 21], [38, 28, 19, 10, 16, 37, 13, 20, 38, 28, 3, 14, 28]],
    [[40, 28, 21, 17, 19, 10, 23, 30], [11, 7, 31, 21, 8, 15, 12, 22]],
    [[25, 24, 35, 22, 4, 22, 25, 19, 20, 34, 17], [27, 28, 7, 8, 12, 16, 16, 24, 6, 24, 24]],
    [[26, 13, 13, 9, 21, 39, 34, 1], [29, 9, 4, 40, 34, 19, 30, 3]],
    [[13, 10, 16, 14, 15, 13, 10, 2, 26], [1, 25, 30, 39, 20, 28, 3, 37, 34]],
  ])("%j against %j", (x, y) => {
    const e = ansariTest(x, y, options).estimate as number;
    expect([sign(x, y, e - 2e-4), sign(x, y, e + 2e-4)]).not.toEqual([1, 1]);
    expect(sign(x, y, e - 2e-4)).toBeLessThanOrEqual(0);
    expect(sign(x, y, e + 2e-4)).toBeGreaterThanOrEqual(0);
    expect(e).toBeGreaterThan((Math.min(...x) / Math.max(...y)) * 1.5);
    expect(e).toBeLessThan((Math.max(...x) / Math.min(...y)) / 1.5);
    expect(ansariTest(scaled(x, 10), scaled(y, 10), options).estimate).toBeCloseTo(e, 3);
  });
});
