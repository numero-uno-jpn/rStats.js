// mauchlyTest on dependent columns (1.52.3): W is exactly 0 and so is the p-value. The eigenvalues in double precision did
// not show it, W was the rounding of the determinant (-7e-33 or 4e-33) and the p-value NaN where it was negative.
import { describe, expect, it } from "vitest";
import { mauchlyTest } from "../src/index.js";

describe("mauchlyTest on a singular covariance matrix", () => {
  it("five subjects, four measurements, determinant 0 (tests#11700007285)", () => {
    const q = mauchlyTest([[2, 3, 2, 2], [1, 1, 3, 2], [1, 3, 2, 3], [3, 3, 3, 2], [2, 2, 3, 2]]);
    expect(q.statistic).toBe(0);
    expect(q.pValue).toBe(0);
  });

  it("a column that is the sum of two others, in several units", () => {
    let s = 7;
    const die = (): number => 1 + Math.floor((5 * (s = (s * 48271) % 2147483647)) / 2147483647);
    for (let i = 0; i < 400; i++) {
      const c = [1, 0.1, 1 / 3, 1e-7, 12345.678][i % 5]!;
      // (u and v not constant or dependent: then another error or another 0)
      const y = Array.from({ length: 6 + (i % 4) }, () => [die(), die()]).map(([u, v]) => [u!, v!, u! + v!].map((t) => c * (t + (i % 3) * 10)));
      const q = mauchlyTest(y);
      expect(q.statistic).toBe(0);
      expect(q.pValue).toBe(0);
    }
  });

  it("a nearly dependent column keeps its W", () => {
    const y = [[1, 2, 3], [2, 1, 3], [3, 5, 8], [4, 4, 8], [5, 1, 6], [2, 2, 4], [7, 3, 10]].map((r, i) => [r[0]!, r[1]!, r[2]! + (i % 2) * 2 ** -20]);
    const q = mauchlyTest(y);
    expect(q.statistic).toBeGreaterThan(1e-16);
    expect(q.statistic).toBeLessThan(1e-10);
    expect(q.pValue).toBeGreaterThan(0);
  });
});
