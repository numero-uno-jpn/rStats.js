// 1.49.2, review htest-6: manyOneUTest, pageTest, quadeTest, williamsTest. PMCMRplus and R's quade.test return the
// values these tests reject (experiments/fix1492/B/01-ranks.R); the expected ones here are from the definitions.
import { describe, expect, it } from "vitest";
import { manyOneUTest } from "../src/htest/multipleComparisons.js";
import { pageTest, quadeTest } from "../src/htest/rankTests.js";
import { williamsTest } from "../src/htest/williams.js";
import { wilcoxTest } from "../src/htest/wilcoxTest.js";
import { pnorm } from "../src/distributions/normal.js";

const control = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const x = [...control, 11, 12, 13, 14, 15];
const g = [...control.map(() => "a"), "b", "b", "c", "c", "c"];

describe("manyOneUTest with unequal group sizes", () => {
  it("is positive for a group above the control (the sum of ranks of a small group is small)", () => {
    const r = manyOneUTest(x, g);
    expect(r.statistic[0]![0]).toBeCloseTo(2.14834, 5);
    expect(r.statistic[1]![0]).toBeCloseTo(2.53546, 5);
    const up = manyOneUTest(x, g, { alternative: "greater" });
    const down = manyOneUTest(x, g, { alternative: "less" });
    for (const i of [0, 1]) {
      expect(up.pValue[i]![0]).toBeLessThan(0.05);
      expect(down.pValue[i]![0]).toBeGreaterThan(0.99);
    }
  });
  it("without adjustment is wilcoxTest's normal approximation for each pair", () => {
    for (const alternative of ["greater", "less"] as const) {
      const r = manyOneUTest(x, g, { alternative, pAdjustMethod: "none" });
      [[11, 12], [13, 14, 15]].forEach((group, i) => {
        const w = wilcoxTest(group, control, { alternative, exact: false, correct: false });
        expect(r.pValue[i]![0]).toBeCloseTo(w.pValue, 12);
      });
    }
  });
});

describe("pageTest's continuity correction", () => {
  const y = [[1, 2, 3], [2, 1, 3], [1, 3, 2], [1, 2, 3], [3, 1, 2]];
  const reversed = y.map((row) => [...row].reverse());
  // L = 65 (reversed: 55), E = n k (k + 1)^2 / 4 = 60, Var = n k^2 (k - 1)(k + 1)^2 / 144 = 10
  const sd = Math.sqrt(10);
  it("moves L half a unit towards E for every alternative", () => {
    expect(pageTest(y, { alternative: "greater" }).pValue).toBeCloseTo(pnorm(4.5 / sd, { lowerTail: false }), 14);
    expect(pageTest(y, { alternative: "less" }).pValue).toBeCloseTo(pnorm(5.5 / sd), 14);
    expect(pageTest(reversed, { alternative: "less" }).pValue).toBeCloseTo(pnorm(-4.5 / sd), 14);
    expect(pageTest(reversed, { alternative: "greater" }).pValue).toBeCloseTo(pnorm(-5.5 / sd, { lowerTail: false }), 14);
    expect(pageTest(reversed).pValue).toBeCloseTo(2 * pnorm(-4.5 / sd), 14);
    expect(pageTest(y).pValue).toBeCloseTo(2 * pnorm(-4.5 / sd), 14);
    expect(pageTest(reversed).statistic).toBeCloseTo(-4.5 / sd, 14);
    expect(pageTest(reversed, { alternative: "less" }).statistic).toBeCloseTo(-4.5 / sd, 14);
  });
  it("gives a two-sided p-value of 1 when L equals its expectation", () => {
    const r = pageTest([[1, 2, 3], [3, 2, 1]]);
    expect(r.statistic).toBe(0);
    expect(r.pValue).toBe(1);
  });
});

describe("quadeTest with no difference between the treatments in any block", () => {
  it("is undefined, not significant", () => {
    const r = quadeTest(Array.from({ length: 10 }, () => [5, 5, 5]));
    expect(r.statistic).toBeNaN();
    expect(r.pValue).toBeNaN();
    expect(quadeTest([[1, 1, 1], [2, 2, 2]]).pValue).toBeNaN();
  });
  it("keeps Conover's (1/k!)^(b - 1) for identical distinct rankings", () => {
    expect(quadeTest([[1, 2, 3], [4, 5, 6]]).pValue).toBeCloseTo(1 / 6, 14);
  });
});

describe("williamsTest without a critical value", () => {
  it("does not say that the hypothesis is not rejected", () => {
    const r = williamsTest([1, 1.1, 5, 5.1, 9, 9.1], ["0", "0", "1", "1", "2", "2"]);
    expect(r.critValue![1]).toBeNaN();
    expect(r.reject).toEqual([true, null]);
  });
});
