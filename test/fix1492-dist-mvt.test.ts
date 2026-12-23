// Block F1 of 1.49.2: the multivariate t and normal, and the birthday problem. Expected values are one-dimensional
// quantiles and distribution functions, exact orthant probabilities, sums written out and a quadrature of the test's
// own.
import { describe, expect, it } from "vitest";
import { pmvt, pmvnorm, qmvt, qmvnorm, equicorrelatedExceedance, equicorrelatedQuantile } from "../src/distributions/mvt.js";
import { pbirthday, qbirthday } from "../src/distributions/birthday.js";
import { pt, qt } from "../src/distributions/t.js";
import { pnorm, qnorm } from "../src/distributions/normal.js";

const rel = (got: number, want: number): number => Math.abs(got / want - 1);
const C = [[1, 0.5], [0.5, 1]];
const C3 = [[1, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]];
const I = Infinity;

describe("qmvnorm and qmvt with a small or a large variance", () => {
  it("scale with the standard deviation", () => {
    expect(rel(qmvnorm(0.95, { sigma: [[1e-24]] }), qnorm(0.975) * 1e-12)).toBeLessThan(1e-6);
    expect(rel(qmvt(0.975, 10, { sigma: [[1e-24]], tail: "lower.tail" }), qt(0.975, 10) * 1e-12)).toBeLessThan(1e-4);
    expect(rel(qmvnorm(0.95, { sigma: [[1e-18, 0], [0, 1e-18]] }), qmvnorm(0.95, { corr: [[1, 0], [0, 1]] }) * 1e-9)).toBeLessThan(1e-6);
    expect(rel(qmvnorm(0.95, { sigma: [[1e40]] }), qnorm(0.975) * 1e20)).toBeLessThan(1e-6);
  });
  it("finds a quantile beyond 2^60 (small df)", () => {
    // (the lattice error of 1e-5 in P is about 10 % in q here: dP/dlog q is df (1 - p) = 1e-4)
    expect(rel(qmvt(0.999, 0.1), qt(0.9995, 0.1))).toBeLessThan(0.15);
  }, 60000);
});

describe("pmvt at small degrees of freedom", () => {
  it("two dimensions with infinite limits: the orthant probability 1/3", () => {
    for (const df of [0.001, 0.5, 0.9]) expect(Math.abs(pmvt([-I, -I], [0, 0], df, { corr: C }).value - 1 / 3)).toBeLessThan(1e-10);
    // inclusion-exclusion of the upper quadrant at 1
    const upper = pmvt([1, 1], [I, I], 0.9, { corr: C }).value;
    expect(Math.abs(upper - (1 - 2 * pt(1, 0.9) + pmvt([-I, -I], [1, 1], 0.9, { corr: C }).value))).toBeLessThan(1e-9);
  });
  it("two dimensions with finite limits and df 0.05", () => {
    // E[(2 pnorm(S) - 1)^2], S = sqrt(chisq_df / df), by the trapezoidal rule in log S
    const df = 0.05;
    let mass = 0, total = 0;
    for (let t = -900; t <= 8; t += 0.002) {
      const d = Math.exp(df * t - (df / 2) * Math.expm1(2 * t));
      total += d;
      mass += d * (2 * pnorm(Math.exp(t)) - 1) ** 2;
    }
    expect(Math.abs(pmvt([-1, -1], [1, 1], df, { corr: [[1, 0], [0, 1]] }).value - mass / total)).toBeLessThan(1e-6);
  });
  it("three dimensions: an orthant does not depend on df", () => {
    for (const df of [0.01, 0.001, 1e-4]) expect(Math.abs(pmvt([-I, -I, -I], [0, 0, 0], df, { corr: C3 }).value - 0.25)).toBeLessThan(1e-3);
  });
});

describe("pmvt at very large finite df", () => {
  it("is the normal's", () => {
    for (const df of [1e16, 1e18, 1e100]) {
      expect(Math.abs(pmvt([-1, -I, -I], [1, I, I], df).value - (pnorm(1) - pnorm(-1)))).toBeLessThan(1e-6);
      expect(Math.abs(pmvt([-I, -I, -I], [0, 0, 0], df, { corr: C3 }).value - 0.25)).toBeLessThan(1e-4);
    }
  });
});

describe("a matrix that is no correlation", () => {
  it("is refused", () => {
    expect(() => pmvnorm([-1, -1], [1, 1], { corr: [[1, 2], [2, 1]] })).toThrow(/positive semidefinite/);
    expect(() => pmvnorm([-1, -1, -1], [1, 1, 1], { corr: [[1, 0.9, -0.9], [0.9, 1, 0.9], [-0.9, 0.9, 1]] })).toThrow(/positive semidefinite/);
    expect(() => pmvnorm([-1, -1, -1], [1, 1, 1], { corr: [[1, 1, 0], [1, 1, 0.5], [0, 0.5, 1]] })).toThrow(/positive semidefinite/);
    expect(() => qmvnorm(0.95, { corr: [[1, 1.5], [1.5, 1]] })).toThrow(/positive semidefinite/);
  });
  it("a singular one is not", () => {
    expect(pmvnorm([-1, -1], [1, 1], { corr: [[1, 1], [1, 1]] }).value).toBeCloseTo(pnorm(1) - pnorm(-1), 10);
  });
  it("rounding noise beside a 0 entry is symmetric", () => {
    expect(pmvnorm([-1, -1], [1, 1], { corr: [[1, 0], [1e-18, 1]] }).value).toBeCloseTo((pnorm(1) - pnorm(-1)) ** 2, 10);
  });
});

describe("the equicorrelated integral", () => {
  it("one comparison at large finite df is the t test", () => {
    for (const df of [5e4, 3e5, 1e6, 1e8, 1e12]) {
      for (const q of [2, 5]) expect(rel(equicorrelatedExceedance(1, df, q), 2 * pt(-q, df))).toBeLessThan(1e-9);
    }
    expect(rel(equicorrelatedQuantile(1, 1e8, 0.05), qt(0.975, 1e8))).toBeLessThan(1e-9);
  });
  it("keeps tiny exceedances", () => {
    for (const q of [13, 20, 30]) expect(rel(equicorrelatedExceedance(1, Infinity, q), 2 * pnorm(-q))).toBeLessThan(1e-9);
    expect(rel(equicorrelatedExceedance(1, 1000, 20), 2 * pt(-20, 1000))).toBeLessThan(1e-9);
  });
});

describe("the birthday problem with many classes", () => {
  const sum = (n: number, c: number): number => {
    let s = 0;
    for (let i = 1; i < n; i++) s += Math.log1p(-i / c);
    return -Math.expm1(s);
  };
  it("pbirthday does not cancel", () => {
    for (const [n, c] of [[100002, 1e15], [1e6, 1e18], [1e6, 1e15], [100002, 1e12], [2e5, 1e13], [2e5, 1e11]] as const) {
      expect(rel(pbirthday(n, { classes: c }), sum(n, c))).toBeLessThan(1e-10);
    }
  });
  it("qbirthday", () => {
    expect(rel(qbirthday(0.5, { classes: 1e18 }), Math.sqrt(2e18 * Math.LN2))).toBeLessThan(1e-6);
  });
  it("small exact probabilities", () => {
    expect(rel(pbirthday(5, { classes: 1e20, coincident: 5, exact: true }), 1e-80)).toBeLessThan(1e-12);
    expect(rel(pbirthday(3, { classes: 1e6, coincident: 3, exact: true }), 1e-12)).toBeLessThan(1e-12);
  });
});
