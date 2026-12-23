// Block F1 of 1.49.2: the F distribution with a huge df1 and the moments of the Kumaraswamy distribution. Expected
// values are the limit F = n / chisq_n and the raw moments b B(1 + r / a, b).
import { describe, expect, it } from "vitest";
import { pf, qf } from "../src/distributions/f.js";
import { distSummary } from "../src/distributions/summary.js";
import { lbeta } from "../src/special/beta.js";

const rel = (got: number, want: number): number => Math.abs(got / want - 1);

describe("pf and qf with a huge finite df1", () => {
  it("are those of df1 = Infinity", () => {
    for (const [m, n] of [[1e36, 60], [1e40, 60], [1e40, 500], [1e300, 50]] as const) {
      expect(rel(pf(0.8, m, n), pf(0.8, Infinity, n))).toBeLessThan(1e-12);
      expect(rel(pf(1.5, m, n, { lowerTail: false }), pf(1.5, Infinity, n, { lowerTail: false }))).toBeLessThan(1e-12);
      for (const p of [0.05, 0.3, 0.999]) expect(rel(qf(p, m, n), qf(p, Infinity, n))).toBeLessThan(1e-12);
    }
  });
});

describe("distSummary of kumar with a small a and b > 1", () => {
  it("has finite moments", () => {
    for (const [a, b] of [[0.001, 2], [0.001, 10], [0.005, 10], [0.01, 100], [0.01, 10], [0.02, 100]] as const) {
      // the raw moments, each smaller than the one before by a large factor
      const l = [1, 2, 3, 4].map((r) => Math.log(b) + lbeta(1 + r / a, b));
      const [m1, m2, m3, m4] = l.map(Math.exp) as [number, number, number, number];
      const got = distSummary("kumar", { a, b });
      const v = m2 - m1 * m1;
      expect(rel(got.variance, v)).toBeLessThan(1e-8);
      const sk = Math.exp(l[2]! - 1.5 * l[1]!) * (1 - 3 * Math.exp(l[0]! + l[1]! - l[2]!) + 2 * Math.exp(3 * l[0]! - l[2]!)) /
        (1 - Math.exp(2 * l[0]! - l[1]!)) ** 1.5;
      expect(rel(got.skewness, sk)).toBeLessThan(1e-8);
      expect(Number.isFinite(got.kurtosis)).toBe(true);
      expect(got.kurtosis).toBeGreaterThan(0);
      expect(m3).toBeGreaterThanOrEqual(m4);
    }
  });
});

describe("qf with a tiny df1 and a df2 from 1e16 to 1e25", () => {
  it("inverts pf", () => {
    for (const n of [1e16, 1e18, 1e22, 1e25]) {
      const q = qf(1e-30, 1e-12, n, { lowerTail: false });
      expect(rel(q, qf(1e-30, 1e-12, Infinity, { lowerTail: false }))).toBeLessThan(1e-6);
      expect(rel(pf(q, 1e-12, n, { lowerTail: false }), 1e-30)).toBeLessThan(1e-6);
    }
  });
});
