// 1.49.2, third review of the special functions and the distributions (experiments/review3/special.md, dist1.md,
// dist2.md). Expected values: mpmath (60 to 80 digits) where a number is given, closed forms, equivalent calls.
import { describe, expect, it } from "vitest";
import { besselJ, besselY } from "../src/special/besselJY.js";
import { besselI } from "../src/special/besselIK.js";
import { pmvnorm, pmvt, qmvt } from "../src/distributions/mvt.js";
import { pbvnorm } from "../src/distributions/bvnorm.js";
import { dbinom, pbinom } from "../src/distributions/binomial.js";
import { dnbinom } from "../src/distributions/negbinomial.js";
import { pnorm } from "../src/distributions/normal.js";
import { pchisq } from "../src/distributions/chisq.js";
import { qgamma } from "../src/distributions/gamma.js";
import { pexp } from "../src/distributions/exponential.js";
import { pweibull } from "../src/distributions/weibull.js";
import { qf } from "../src/distributions/f.js";
import { pt, qt } from "../src/distributions/t.js";
import { psmirnov, qsmirnov } from "../src/distributions/smirnov.js";
import { distSummary } from "../src/distributions/summary.js";

const rel = (got: number, want: number, tol: number): void => expect(Math.abs(got / want - 1), `${got} for ${want}`).toBeLessThan(tol);

describe("Bessel functions", () => {
  it("of an order next to an integer (S1)", () => {
    const nu = 0.07 * 100;
    rel(besselY(0.26, nu), -366271194.887264593, 1e-12);
    rel(besselY(0.2, nu), -2295654722.06189, 1e-12);
    rel(besselJ(0.26, -nu), -1.02212884816e-6, 1e-10);
    rel(besselY(0.7785265827189263, 8.999999999999998), -63740671.0202554489, 1e-12);
  });
  it("at the smallest arguments (S2, S3, S4)", () => {
    rel(besselJ(1e-307, -0.012), 4836.736655032901, 1e-12);
    rel(besselJ(4e-309, -0.01), 1214.63835198650557, 1e-12);
    rel(besselJ(1e-310, -1e-5), 1.00716471766994, 1e-12);
    rel(besselY(1e-310, -0.01), -40102.7849519545, 1e-12);
    const t = Date.now();
    rel(besselY(1.386e-308, 6.4e-73), (2 / Math.PI) * (Math.log(1.386e-308) - Math.LN2 + 0.5772156649015329), 1e-12);
    expect(Date.now() - t).toBeLessThan(500);
    expect(besselY(1e-310, 3)).toBe(-Infinity);
    expect(besselY(1e-310, 10)).toBe(-Infinity);
    rel(besselI(1e-310, -0.9999999), 1.99985722058e303, 1e-10);
  });
});

describe("pmvt, pmvnorm, qmvt", () => {
  const m = (a: number, b: number, c: number): number[][] => [[1, a, b], [a, 1, c], [b, c, 1]];
  const tukey = [0.6637465183, -0.4522670169, 0.3668996929];
  it("takes a singular correlation matrix rounded to 2 to 8 digits (1)", () => {
    for (const d of [2, 3, 4, 5, 6, 7, 8]) {
      const [a, b, c] = tukey.map((v) => Number(v.toFixed(d)));
      const p = pmvt([-2.5, -2.5, -2.5], [2.5, 2.5, 2.5], 17, { corr: m(a!, b!, c!) }).value;
      expect(Math.abs(p - 0.943786788)).toBeLessThan(Math.max(2e-5, 0.2 * 10 ** -d));
    }
  });
  it("takes any rounded matrix of contrasts of 3 to 6 groups, and refuses invalid ones (1)", () => {
    let s = 7;
    const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let r = 0; r < 60; r++) {
      const k = 3 + (r % 4), n = Array.from({ length: k }, () => 3 + Math.floor(20 * u()));
      const rows: number[][] = [];
      for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) rows.push(n.map((_, g) => (g === i ? 1 : g === j ? -1 : 0)));
      const cov = (a: number[], b: number[]): number => n.reduce((t, ng, g) => t + (a[g]! * b[g]!) / ng, 0);
      const corr = rows.map((a) => rows.map((b) => Number((cov(a, b) / Math.sqrt(cov(a, a) * cov(b, b))).toFixed(2 + (r % 3)))));
      const o = { abseps: 1e-3, maxpts: 2000 };
      expect(() => pmvnorm(rows.map(() => -2), rows.map(() => 2), { corr, ...o })).not.toThrow();
    }
    for (const bad of [m(0.9, -0.9, 0.9), m(1, 0, 0.5), m(0.7, -0.7, 0.7), m(0.9, 0.9, 0.5)]) {
      expect(() => pmvnorm([-1, -1, -1], [1, 1, 1], { corr: bad })).toThrow(/positive semidefinite/);
    }
  });
  it("sees the far tails at low df (2)", () => {
    const corr = m(0.5, 0.5, 0.5);
    for (const [df, q, want] of [[1, 21221, 4.73e-5], [1, 31831, 3.15e-5], [2, 577.35, 5.79e-6], [3, 90.237, 6.49e-6]] as const) {
      const r = pmvt([-q, -q, -q], [q, q, q], df, { corr });
      const one = 2 * pt(-q, df);
      expect(1 - r.value).toBeGreaterThan(0.999 * one);
      expect(1 - r.value).toBeLessThan(3.001 * one);
      expect(Math.abs(1 - r.value - want)).toBeLessThan(Math.max(r.error, 1e-6));
    }
  });
  it("finds quantiles far down and in one dimension (3, 5)", () => {
    rel(qmvt(5e-4, 0.1, { tail: "lower.tail" }), qt(5e-4, 0.1), 1e-10);
    rel(qmvt(0.999999, 5, { tail: "lower.tail" }), qt(0.999999, 5), 1e-10);
    rel(qmvt(0.95, 7), qt(0.975, 7), 1e-10);
    const two = qmvt(5e-4, 0.1, { tail: "lower.tail", corr: [[1, 0.5], [0.5, 1]] });
    expect(Math.abs(pmvt([-Infinity, -Infinity], [two, two], 0.1, { corr: [[1, 0.5], [0.5, 1]] }).value - 5e-4)).toBeLessThan(1e-5);
  });
  it("keeps the tail beside an unbounded coordinate (4)", () => {
    rel(pbvnorm([-Infinity, -Infinity], [-10, Infinity], 0.5), pnorm(-10), 1e-12);
    rel(pbvnorm([10, -Infinity], [Infinity, Infinity], 0.5), pnorm(-10), 1e-12);
    rel(pbvnorm([8, -Infinity], [Infinity, -1], -0.5), pbvnorm([-Infinity, -Infinity], [-8, -1], 0.5), 1e-10);
  });
  it("refuses a lower limit above the upper one, as mvtnorm (6)", () => {
    expect(() => pmvnorm([1, 1], [-1, 2])).toThrow(/lower limit is larger/);
    expect(() => pmvt([1, 1, 1], [-1, 2, 2], 5)).toThrow(/lower limit is larger/);
    expect(() => pbvnorm([1, 1], [-1, 2], 0)).toThrow(/lower limit is larger/);
    expect(pmvnorm([1, 1], [1, 2]).value).toBe(0);
  });
});

describe("the distributions", () => {
  const typed = (v: number[]): any => Int32Array.from(v);
  it("take any typed array as a vector parameter (D1)", () => {
    expect(pt(2, typed([5, 9]))).toEqual(pt(2, [5, 9]));
    expect(pnorm([1, 2], { mean: typed([0, 1]) })).toEqual(pnorm([1, 2], { mean: [0, 1] }));
    expect(pchisq([3.84, 5.99], typed([1, 2]))).toEqual(pchisq([3.84, 5.99], [1, 2]));
    expect(pbinom(3, typed([5, 9]), 0.5)).toEqual(pbinom(3, [5, 9], 0.5));
    expect(qgamma(0.5, typed([3, 10]))).toEqual(qgamma(0.5, [3, 10]));
    expect(Array.from(dbinom(typed([1, 2]), [5, 9], 0.5) as Float64Array)).toEqual(dbinom([1, 2], [5, 9], 0.5));
  });
  it("qf with a huge df1 (D2)", () => {
    rel(qf(0.95, 1e21, 1e5), 1.0073989638049496, 1e-12);
    rel(qf(0.95, 7.9e18, 1259), qf(0.95, Infinity, 1259), 1e-12);
    rel(qf(0.05, 6.3e18, 3162), qf(0.05, Infinity, 3162), 1e-12);
  });
  it("distSummary (D3, D4)", () => {
    expect(distSummary("f", { df1: 3, df2: 2 }).mean).toBe(Infinity);
    const lim = distSummary("f", { df1: 5, df2: Infinity }), near = distSummary("f", { df1: 5, df2: 1e9 });
    for (const k of ["mean", "variance", "median", "mode", "skewness", "kurtosis"] as const) rel(lim[k], near[k], 1e-6);
    for (const [size, prob] of [[3, 0.4], [16, 0.05], [11, 0.2], [12, 0.55], [7, 0.4]] as const) {
      const k = distSummary("nbinom", { size, prob }).mode;
      rel(dnbinom(k, size, { prob }), dnbinom(k - 1, size, { prob }), 1e-12);
    }
    expect(distSummary("nbinom", { size: 3, prob: 0.41 }).mode).toBe(2);
  });
  it("logs of lower tails below the doubles (D5)", () => {
    rel(pweibull(1e-5, 1000, { logP: true }), 1000 * Math.log(1e-5), 1e-14);
    rel(pweibull(1e-200, 2, { logP: true }), 2 * Math.log(1e-200), 1e-14);
    rel(pexp(1e-320, { rate: 1e-300, logP: true }), Math.log(1e-320) + Math.log(1e-300), 1e-14);
    expect(pexp(0, { rate: 2, logP: true })).toBe(-Infinity);
  });
  it("missing values in z are an error (D6)", () => {
    expect(() => psmirnov(0.4, [2, 3], { z: [1, 1, null as unknown as number, 3, 4] })).toThrow(/missing/);
    expect(() => qsmirnov(0.4, [2, 3], { z: [1, 1, NaN, 3, 4] })).toThrow(/missing/);
  });
});
