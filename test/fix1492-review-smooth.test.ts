// 1.49.2, third review of random and smoothing (experiments/review3/rs.md). Expected values: weighted least squares (lm),
// fits of the data without the outlier, the same call in other units, R (experiments/fix1492/J7/j7.txt, j7b.txt).
import { describe, expect, it } from "vitest";
import { anovaLoess, loess, loessSmooth, predictLoess } from "../src/smoothing/loess.js";
import { ppr } from "../src/smoothing/ppr.js";
import { lm } from "../src/models/lm.js";
import { sampleInt } from "../src/random/sample.js";
import { setSeed } from "../src/random/rng.js";

let seed = 3;
const unif = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
const norm = (): number => Math.sqrt(-2 * Math.log(unif())) * Math.cos(2 * Math.PI * unif());
const seq = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);

describe("loess with prior weights", () => {
  const x = seq(40).map((i) => i / 4), y = x.map((v) => Math.sin(v) + 0.3 * norm());
  it("equal weights give the standard errors of no weights (RS1)", () => {
    const a = predictLoess(loess(x, y), [3, 5], { se: true }), b = predictLoess(loess(x, y, { weights: x.map(() => 4) }), [3, 5], { se: true });
    for (const i of [0, 1]) expect(b.se![i]! / a.se![i]!).toBeCloseTo(1, 12);
  });
  it.each([1, 2] as const)("degree %i at an infinite span is weighted least squares: s, se, RSS (RS1, RS4, RS5)", (degree) => {
    for (const w of [x.map((_, i) => (i % 2 ? 25 : 1)), x.map((_, i) => (i % 2 ? 0 : 1 + (i % 3)))]) {
      const f = loess(x, y, { weights: w, span: 1e9, degree, surface: "direct" });
      const g = lm(degree === 1 ? "y ~ x" : "y ~ x + I(x^2)", { x, y }, { weights: w });
      const rss = g.residuals.reduce((a, r, i) => a + w[i]! * r * r, 0), df = w.filter((v) => v > 0).length - degree - 1;
      expect(f.oneDelta).toBeCloseTo(df, 6);
      expect(f.twoDelta).toBeCloseTo(df, 6);
      expect(f.s / Math.sqrt(rss / df)).toBeCloseTo(1, 8);
      const an = anovaLoess(f, loess(x, y, { weights: w, span: 0.5, degree, surface: "direct" }));
      expect(an.rss[0]! / rss).toBeCloseTo(1, 8);
      expect(an.rss[1]!).toBeLessThan(an.rss[0]!);
    }
  });
  it("a dropped square is no local parameter of enpTarget (RS7; R: 1.44 and 1.2 for two predictors and a target of 5)", () => {
    const X = x.map((v, i) => [v, (i * 7) % 11]);
    expect(loess(X, y, { enpTarget: 5 }).span).toBeCloseTo(1.44, 12);
    expect(loess(X, y, { enpTarget: 5, dropSquare: [0] }).span).toBeCloseTo(1.2, 12);
  });
});

describe("loess, family symmetric, with a gross outlier (RS2)", () => {
  const x = seq(100), y0 = x.map((v) => Math.sin(v / 10) + 0.1 * norm());
  const clean = loess(x, y0, { span: 0.3 }).fitted;
  it.each([9999, 99999, 1e9, -1e12, 1e16])("%d is left out", (bad) => {
    const y = y0.map((v, i) => (i === 50 ? bad : v));
    for (const surface of ["interpolate", "direct"] as const) {
      const f = loess(x, y, { family: "symmetric", span: 0.3, surface });
      f.fitted.forEach((v, i) => expect(Math.abs(v - clean[i]!)).toBeLessThan(0.1));
      expect(f.warnings).toEqual([]);
    }
    const s = loessSmooth(x, y, { span: 0.3, degree: 2, evaluation: 100 });
    s.y.forEach((v, i) => expect(Math.abs(v - clean[i]!)).toBeLessThan(0.1));
  });
  it("and more than half of the residuals 0: the fit is not lost", () => {
    const flat = x.map((v) => (v <= 60 ? 0 : v - 60));
    expect(loess(x, flat, { family: "symmetric", span: 0.2 }).fitted[99]!).toBeGreaterThan(35);
    const level = x.map((v) => (v === 30 ? 1e9 : 5));
    const f = loess(x, level, { family: "symmetric", span: 0.2, degree: 0 });
    f.fitted.slice(50).forEach((v) => expect(v).toBeCloseTo(5, 10));
    expect(f.fitted.some(Number.isNaN)).toBe(false);
  });
});

describe("loessSmooth", () => {
  it("has a value at the last x (RS3)", () => {
    const s = loessSmooth([-3.5, 0.7, -2.3, -1.3, 1.1, -1, -0.4, -4.3], [2, 3, 1, 2, 5, 1, 0, 1], { evaluation: 5 });
    expect(s.x[4]).toBe(1.1);
    expect(s.y[4]).toBeCloseTo(4.6527012543, 9);
  });
});

describe("ppr", () => {
  const a = seq(100).map(unif), b = a.map(unif), y = a.map((v, i) => Math.sin(3 * (v + b[i]!)) + 0.05 * norm());
  it("does not depend on a predictor's unit (RS6)", () => {
    const one = ppr(a.map((v, i) => [v, b[i]!]), y, { nterms: 1 }).gof;
    for (const k of [1e3, 1e6, 1e8, 1e-7]) expect(ppr(a.map((v, i) => [v * k, b[i]!]), y, { nterms: 1 }).gof).toBeLessThan(1.5 * one);
  });
  it("leaves out the weight of a row with a missing value (RS10)", () => {
    const w = a.map((_, i) => 1 + (i % 3)), miss = y.map((v, i) => (i === 7 ? NaN : v)), keep = seq(100).map((i) => i - 1).filter((i) => i !== 7);
    const f = ppr("y ~ a + b", { y: miss, a, b }, { nterms: 1, weights: w });
    const g = ppr("y ~ a + b", { y: keep.map((i) => y[i]!), a: keep.map((i) => a[i]!), b: keep.map((i) => b[i]!) }, { nterms: 1, weights: keep.map((i) => w[i]!) });
    expect(f.gof).toBe(g.gof);
  });
});

describe("sample without replacement and tiny weights (RS9)", () => {
  it("never draws a weight of 0 and keeps the ratio of tiny ones", () => {
    setSeed(1);
    let third = 0;
    for (let i = 0; i < 4000; i++) {
      expect(sampleInt(5, { size: 4, prob: [0.3, 0.3, 0.4, 1e-15, 0] })).not.toContain(4); // (0-based)
      if (sampleInt(5, { size: 4, prob: [0.3, 0.3, 0.4, 1e-17, 3e-17] })[3] === 3) third++;
    }
    expect(third / 4000).toBeGreaterThan(0.22); // (1 / 4; sd 0.007)
    expect(third / 4000).toBeLessThan(0.28);
  });
});
