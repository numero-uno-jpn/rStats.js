// Block F1 of 1.49.2 (briefs/debug/plan-1.49.2.ja.md): faults of src/descriptive. Expected values are hand formulas,
// the chart's own comparison, or R's output (experiments/fix1492/F1/).
import { describe, expect, it } from "vitest";
import { qcc, cusum, shewhartRules, d2, d3 } from "../src/descriptive/qcc.js";
import { ocCurves, mqcc, qccOverdispersionTest, medianChart } from "../src/descriptive/qccTools.js";
import { lowess } from "../src/descriptive/lowess.js";
import { ppoints } from "../src/descriptive/qq.js";
import { pbinom } from "../src/distributions/binomial.js";

const rows = (n: number, k: number): number[] => Array.from({ length: n }, (_, i) => 10 + ((i * 7 + k * 3) % 11));
const range = (g: number[]): number => Math.max(...g) - Math.min(...g);

describe("d2(25) and d3(50), the last entries of the tables", () => {
  it("are read", () => {
    expect(d2(25)).toBe(3.931);
    expect(d3(50)).toBe(0.6521506);
    expect(d2(26)).toBeNaN();
    expect(d3(51)).toBeNaN();
  });
  it("charts of groups of 25 and R charts of groups of 50 have limits", () => {
    const m = [rows(25, 0), rows(25, 1), rows(25, 2)];
    const sd = (range(m[0]!) + range(m[1]!) + range(m[2]!)) / 3 / 3.931;
    expect(qcc(m, { type: "xbar" }).stdDev).toBeCloseTo(sd, 12);
    expect(cusum(m).stdDev).toBeCloseTo(sd, 12);
    const r = qcc([rows(50, 0), rows(50, 1)], { type: "R", stdDev: 2 });
    expect(r.limits.ucl[0]).toBeCloseTo((r.center as number) + 3 * 0.6521506 * 2, 12);
  });
});

describe("ocCurves counts a count on a limit as in control, as the chart does", () => {
  it("limits whose n multiple is an integer up to rounding", () => {
    const chart = qcc([10, 12, 15, 29], { type: "p", sizes: 100, limits: [0.07, 0.29] });
    expect(chart.violations.beyondLimits).toEqual([]);
    const beta = ocCurves(chart).beta as number[];
    expect(beta[29]).toBeCloseTo(pbinom(29, 100, 0.29) - pbinom(6, 100, 0.29), 12);
  });
});

describe("shewhartRules: center and limits of one value or one per statistic", () => {
  const six = Array<number>(9).fill(6);
  it("recycles a one-element center", () => {
    expect(shewhartRules(six, [5], { lcl: [0], ucl: [10] })).toEqual(shewhartRules(six, 5, { lcl: [0], ucl: [10] }));
  });
  it("refuses other lengths", () => {
    expect(() => shewhartRules(six, [5, 5], { lcl: [0], ucl: [10] })).toThrow(RangeError);
    expect(() => shewhartRules(six, 5, { lcl: [0, 0], ucl: [10] })).toThrow(RangeError);
  });
});

describe("mqcc refuses newdata that its limits do not cover", () => {
  const A = [[1, 2, 3], [2, 3, 5], [4, 4, 6]], B = [[2, 2, 3], [5, 3, 4], [4, 6, 6]];
  it("a group of another size", () => {
    expect(() => mqcc([A, B], { newdata: [[[9]], [[9]]] })).toThrow(/size/);
  });
  it("another number of variables", () => {
    expect(() => mqcc([A, B], { newdata: [[[9, 9, 9]]] })).toThrow(/variable/);
    expect(() => mqcc([[1, 2], [2, 4], [3, 3], [5, 6]], { type: "T2.single", newdata: [[1, 2, 3]] })).toThrow(/variable/);
  });
});

describe("qccOverdispersionTest", () => {
  it("refuses counts that are not counts of the size", () => {
    expect(() => qccOverdispersionTest([5, 6, 20], { size: 10 })).toThrow(RangeError);
    expect(() => qccOverdispersionTest([5, -1, 7], { size: 10 })).toThrow(RangeError);
    expect(() => qccOverdispersionTest([5, -1, 7])).toThrow(RangeError);
    expect(() => qccOverdispersionTest([5, 6, 7], { size: [10, 10] })).toThrow(RangeError);
  });
});

describe("medianChart leaves out rows without a group label", () => {
  it("null, undefined and NaN labels", () => {
    const got = medianChart([1, 2, 3, 4, 5], ["a", "a", null, undefined, NaN] as unknown as string[]);
    expect(got.groups).toEqual(["a"]);
    expect(got.medians).toEqual([1.5]);
  });
});

describe("lowess with an infinite y", () => {
  const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  it("smooths the points whose window does not reach it", () => {
    for (const inf of [Infinity, -Infinity]) {
      const got = lowess(x, [1, 2, 3, 4, 5, 6, 7, 8, 9, inf], { f: 0.3, iter: 0, delta: 0 }).y;
      for (let i = 0; i < 7; i++) expect(got[i]).toBeCloseTo(i + 1, 10);
    }
  });
});

describe("ppoints of an array of one value", () => {
  it("is the count, as R (length(n) > 1 decides)", () => {
    expect(ppoints([5])).toEqual(ppoints(5));
  });
});
