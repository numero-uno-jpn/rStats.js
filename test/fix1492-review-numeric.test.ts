// 1.49.2, third review of the numerical functions (experiments/review3/numeric.md). Expected values from closed forms,
// least squares and integer roots.
import { describe, expect, it } from "vitest";
import { nlminb } from "../src/optim/nlminb.js";
import { lm } from "../src/models/lm.js";
import { splinefun } from "../src/numerics/interp.js";
import { polyroot } from "../src/numerics/polyroot.js";
import { setWarningHandler } from "../src/internal/warnings.js";

const sum = (a: number[]): number => a.reduce((s, v) => s + v, 0);
const near = (got: number[], want: number[], tol: number): void =>
  want.forEach((w, i) => expect(Math.abs(got[i]! - w)).toBeLessThanOrEqual(tol * Math.abs(w)));
let seed = 11;
const unif = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe("nlminb never returns a point outside the domain (N1)", () => {
  it("minimises an exponential log-likelihood", () => {
    const r = nlminb([50], (x) => -10 * Math.log(x[0]!) + x[0]! * 368);
    near(r.par, [10 / 368], 1e-6);
    near([r.objective], [10 - 10 * Math.log(10 / 368)], 1e-12);
    expect(r.convergence).toBe(0);
  });
  it("from 600 random starts of three functions", () => {
    const fs: [(x: number[]) => number, number][] = [
      [(x) => -10 * Math.log(x[0]!) + x[0]! * 368, 10 / 368], [(x) => x[0]! - 2 * Math.sqrt(x[0]!), 1], [(x) => x[0]! * Math.log(x[0]!), Math.exp(-1)],
    ];
    for (const [f, at] of fs) {
      for (let i = 0; i < 200; i++) {
        const r = nlminb([10 ** (4 * unif() - 1)], f);
        expect(r.objective).toBe(f(r.par));
        near(r.par, [at], 1e-4);
      }
    }
  });
  it("the value returned is the objective there where the search fails", () => {
    const f = (x: number[]): number => (x[0]! < 1 ? NaN : x[0]!);
    const r = nlminb([5], f);
    expect(r.objective).toBe(f(r.par));
  });
});

describe("nlminb with parameters of different units (N2)", () => {
  it("platelets and a concentration", () => {
    const pl = [340000, 195000, 235000, 289000, 301000, 243000, 228000, 327000], co = [0.009, 0.013, 0.02, 0.019, 0.009, 0.02, 0.018, 0.009];
    const y = [10.2, 11.9, 12.3, 12.1, 9.9, 12.8, 12.2, 10];
    const r = nlminb([0, 0, 0], (b) => sum(y.map((v, i) => (v - b[0]! - b[1]! * pl[i]! - b[2]! * co[i]!) ** 2)));
    // (normal equations at 40 digits)
    near(r.par, [10.915509, -7.390202e-6, 171.145143], 1e-6);
    near([r.objective], [0.39193], 1e-5);
  });
  it.each([false, true])("150 regressions on platelets, BMI and the calendar year (gradient given: %s)", (given) => {
    for (let k = 0; k < 150; k++) {
      const rows = Array.from({ length: 30 }, () => [1, 150000 + 250000 * unif(), 18 + 15 * unif(), 1990 + Math.floor(30 * unif())]);
      const y = rows.map((q) => 1e-5 * q[1]! + 0.2 * q[2]! + 0.1 * (q[3]! - 2000) + 3 * (unif() + unif() - 1));
      const e = (b: number[]): number[] => rows.map((q, i) => y[i]! - sum(q.map((v, j) => v * b[j]!)));
      const f = (b: number[]): number => sum(e(b).map((v) => v * v));
      const gradient = (b: number[]): number[] => { const r = e(b); return b.map((_, j) => -2 * sum(rows.map((q, i) => q[j]! * r[i]!))); };
      const ls = lm("y ~ a + b + c", { y, a: rows.map((q) => q[1]!), b: rows.map((q) => q[2]!), c: rows.map((q) => q[3]!) });
      const got = nlminb([0, 0, 0, 0], f, given ? { gradient } : {});
      if (got.convergence === 0) expect(got.objective / sum(ls.residuals.map((v) => v * v)) - 1).toBeLessThan(1e-6);
    }
  });
});

describe("nlminb with a large objective (N3, N4)", () => {
  it("a mean and a line in units of 1e7 from 0", () => {
    near(nlminb([0], (x) => sum([0.8, 0.9, 1, 1.05, 1.25].map((v) => (v * 2e7 - x[0]!) ** 2))).par, [2e7], 1e-7);
    const X = [1, 2, 4, 5, 7, 9, 12, 15, 18, 22], Y = [3.1, 3.3, 3.6, 3.9, 4.2, 4.8, 5.1, 5.9, 6.6, 7.4].map((v) => v * 1e7);
    near(nlminb([0, 0], (b) => sum(X.map((x, i) => (Y[i]! - b[0]! - b[1]! * x) ** 2))).par, [28404439.5, 2052164.3], 1e-7);
    near(nlminb([0, 0], ([a, b]) => (a! / 1e7 - 2) ** 2 + (b! - 1) ** 2).par, [2e7, 1], 1e-6);
  });
  it("an exponential far from its minimum", () => {
    near(nlminb([100], (x) => Math.exp(x[0]!) - 2 * x[0]!).par, [Math.LN2], 1e-6);
    near(nlminb([80, 0], ([a, b]) => Math.cosh(a! - 1) + (b! - 2) ** 2).par, [1, 2], 1e-6);
  });
});

describe("splinefun", () => {
  it("monoH.FC does not fall between increasing data (N5)", () => {
    const check = (x: number[], y: number[]): void => {
      const s = splinefun(x, y, { method: "monoH.FC" });
      const v = s(Array.from({ length: 701 }, (_, i) => x[0]! + ((x.at(-1)! - x[0]!) * i) / 700));
      for (let i = 1; i < v.length; i++) expect(v[i]! - v[i - 1]!).toBeGreaterThanOrEqual(-1e-12 * y.at(-1)!);
    };
    check([0, 1, 3, 7], [0, 17, 22, 23]);
    for (let r = 0; r < 300; r++) {
      const x = [0], y = [0];
      for (let i = 0; i < 6; i++) { x.push(x.at(-1)! + 1 + Math.floor(5 * unif())); y.push(y.at(-1)! + Math.floor(30 ** (2 * unif()) / 20)); }
      check(x, y);
    }
  });
  it("warns of unequal ends for an abbreviated 'periodic' (N9)", () => {
    const got: string[] = [];
    const before = setWarningHandler((w) => { got.push(typeof w === "string" ? w : JSON.stringify(w)); });
    try {
      splinefun([1, 2, 3], [1, 5, 2], { method: "per" as "periodic" });
      const short = got.splice(0);
      splinefun([1, 2, 3], [1, 5, 2], { method: "periodic" });
      expect(short).toEqual(got);
      expect(short.length).toBe(1);
    } finally {
      setWarningHandler(before);
    }
  });
});

describe("polyroot of close distinct roots (N6)", () => {
  const poly = (roots: number[]): number[] => roots.reduce<number[]>((c, r) => {
    const o = new Array<number>(c.length + 1).fill(0);
    c.forEach((v, i) => { o[i]! -= v * r; o[i + 1]! += v; });
    return o;
  }, [1]);
  it("does not merge 100, ..., 106, nor 17 and 18 among 1, ..., 20", () => {
    const a = polyroot(poly([100, 101, 102, 103, 104, 105, 106]));
    a.re.forEach((v, i) => expect(Math.abs(v - (100 + i))).toBeLessThan(0.2));
    const b = polyroot(poly(Array.from({ length: 20 }, (_, i) => i + 1)));
    expect(Math.abs(b.re[16]! - 17)).toBeLessThan(0.02);
    expect(Math.abs(b.re[17]! - 18)).toBeLessThan(0.02);
  });
  it("keeps multiple roots exact", () => {
    expect(polyroot(poly([3, 3, 1, 7])).re).toEqual([1, 3, 3, 7].map((v) => expect.closeTo(v, 12)));
    expect(polyroot(poly([2, 2, 2, 5])).re.slice(0, 3)).toEqual([2, 2, 2].map((v) => expect.closeTo(v, 12)));
  });
});
