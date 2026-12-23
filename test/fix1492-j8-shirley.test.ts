// 1.49.2, review htest6 H5: the two-sided permutation test of shirleyWilliamsTest is the same for x and -x
import { describe, expect, it } from "vitest";
import { setSeed, shirleyWilliamsTest } from "../src/index.js";

const x = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5];
const g = x.map((_, i) => Math.floor(i / 6));
const run = (y: number[], group: number[], nperm = 4000) => {
  setSeed(1);
  return shirleyWilliamsTest(y, group, { method: "boot", nperm });
};

describe("shirleyWilliamsTest, two-sided", () => {
  it("the same p-values and opposite statistics for -x", () => {
    for (const [y, h] of [[x, g], [[12, 11, 10, 9.5, 9, 8, 7, 6.5, 5, 4, 3, 2], [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3]], [[3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5], [0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]]] as [number[], number[]][]) {
      const a = run(y, h);
      const b = run(y.map((v) => -v), h);
      expect(b.pValue).toEqual(a.pValue);
      a.statistic.forEach((t, k) => expect(b.statistic[k]).toBeCloseTo(-t, 12));
    }
  });
  it("a trend has a small p-value in either direction; the statistic is the one-sided one of its direction", () => {
    const fall = [12, 11, 10, 9.5, 9, 8, 7, 6.5, 5, 4, 3, 2];
    const h = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3];
    const less = shirleyWilliamsTest(fall, h, { alternative: "less" }).statistic;
    const two = run(fall, h);
    two.statistic.forEach((t, k) => expect(t).toBeCloseTo(-less[k]!, 13));
    expect(two.pValue![2]!).toBeLessThan(0.01);
  });
  it("equals the enumeration of all assignments (9 values, 3 groups of 3)", () => {
    const y = [1, 2, 6, 4, 5, 7, 3, 8, 9];
    // six times the larger of max(mean(1, 2), mean(2)) - control and control - min(mean(1, 2), mean(2)), of the ranks
    const t = (c: number, d1: number, d2: number): number => Math.max(Math.max(d1 + d2, 2 * d2) - 2 * c, 2 * c - Math.min(d1 + d2, 2 * d2));
    const obs = t(9, 16, 20);
    let [hit, all] = [0, 0];
    for (let c = 0; c < 3 ** 9; c++) {
      const [s, n] = [[0, 0, 0], [0, 0, 0]];
      for (let i = 0, q = c; i < 9; i++, q = Math.floor(q / 3)) {
        s[q % 3]! += i + 1;
        n[q % 3]!++;
      }
      if (n[0] !== 3 || n[1] !== 3) continue;
      all++;
      if (t(s[0]!, s[1]!, s[2]!) >= obs) hit++;
    }
    const e = hit / all;
    const p = run(y, [0, 0, 0, 1, 1, 1, 2, 2, 2], 20000).pValue![1]!;
    expect(Math.abs(p - e)).toBeLessThan(3.5 * Math.sqrt((e * (1 - e)) / 20000));
  });
  it("no p-value where the statistic is undefined (all values equal)", () => {
    expect(run([2, 2, 2, 2, 2, 2], [0, 0, 1, 1, 2, 2], 50).pValue).toEqual([NaN, NaN]);
  });
});
