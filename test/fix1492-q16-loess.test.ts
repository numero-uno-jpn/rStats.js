// 1.49.2, block Q16 (experiments/review4/round6/loess.md, L1 to L5): one surface for the whole fit. The interpolant of R
// and 1.49.1, or, where its rows are many times as large as those of the local fits, the direct one with a warning
import { describe, expect, it } from "vitest";
import { type LoessOptions, type LoessResult, loess, loessSmooth, predictLoess } from "../src/smoothing/loess.js";
import { exactLocal, kinds, randomCase } from "./helpers/loessKinds.js";

const curve = (fit: LoessResult, from: number, to: number, m: number): number[] => predictLoess(fit, Array.from({ length: m + 1 }, (_, i) => from + ((to - from) * i) / m)).fit;
const steepest = (v: readonly number[]): number => Math.max(...v.slice(1).map((b, i) => Math.abs(b - v[i]!)));
const unstable = /interpolated surface is unstable/;

// the value 40 in 11 of 20 rows; y = 20 + x / 10 and noise
const often40 = [58, 57, 40, 40, 40, 40, 40, 40, 40, 33, 57, 62, 40, 40, 23, 40, 40, 40, 54, 40];
const y40 = [26.3, 25, 24.3, 23.8, 24.6, 23.1, 24.1, 24.4, 23.7, 24.1, 25.6, 25.6, 24.2, 23.5, 23, 24, 23.6, 24.9, 24.6, 24.35];
const outlier = [1, 2, 3, 4, 5, 6, 7, 8, 9, 60], yOutlier = [1.3, 1.8, 3.4, 3.7, 5.2, 6.4, 6.6, 8.3, 8.8, 40];
const logDoses = [0.01, 0.01, 0.1, 0.1, 1, 1, 10, 10, 100, 100];
// near-ties of 1e-5: the interpolant of 1.49.1 has 1e5 times the noise between the doses
const near = [1, 1.00001, 1.99999, 2, 2, 2, 2, 3, 3.00001, 3.00001, 3.00001, 3.00001, 3.99999, 3.99999, 4, 4, 4, 4, 4, 4, 4.00001, 5, 5, 7, 7, 7];
const yNear = [33.8, 32.5, 35.1, 34.4, 33.5, 35.2, 32, 35.8, 33.2, 36.1, 36.2, 36.4, 32.4, 33.4, 34, 34.6, 34.8, 33.8, 34.4, 34.6, 35.1, 33, 33.2, 28.5, 26.3, 27.7];

describe("loess: the interpolant is one curve", () => {
  it("no value of its own beside a value of x that many rows share (L1)", () => {
    const fit = loess(often40, y40), p = predictLoess(fit, [48, 50, 51, 52], { se: true });
    [24.28, 24.45, 24.56, 24.69].forEach((v, i) => expect(Math.abs(p.fit[i]! - v)).toBeLessThan(0.02)); // 1.49.1
    p.se!.forEach((v) => expect(v).toBeLessThan(0.4));
    expect(Math.max(...loessSmooth(often40, y40, { degree: 2, family: "gaussian", span: 0.75 }).y)).toBeLessThan(26);
  });
  it("does not jump (L2)", () => {
    expect(steepest(curve(loess(often40, y40), 23, 62, 2000))).toBeLessThan(0.01);
    expect(steepest(curve(loess(outlier, yOutlier), 1, 60, 2000))).toBeLessThan(0.1);
    const x = [5, 24, 24, 3, 5, 10, 1, 11, 11, 10], y = [10.79, 10.62, 10.99, 10.95, 11.27, 9.46, 10.34, 9.2, 9.24, 9.6];
    expect(steepest(curve(loess(x, y, { degree: 1, span: 2 / 3 }), 1, 24, 2000))).toBeLessThan(0.01);
  });
  it("reproduces lines and parabolas in a gap (L3)", () => {
    for (const x of [logDoses, outlier]) for (const f of [(v: number) => v, (v: number) => 3 + v - v * v / 50]) {
      const at = [20, 30, 40, 50];
      predictLoess(loess(x, x.map(f)), at).fit.forEach((v, i) => expect(v).toBeCloseTo(f(at[i]!), 6));
    }
  });
  it("is as uncertain in a gap as its row of weights (L4)", () => {
    const se = predictLoess(loess(outlier, yOutlier), [25, 28, 32, 33], { se: true }).se!;
    se.forEach((v) => { expect(v).toBeGreaterThan(4); expect(v).toBeLessThan(5); });
  });
});

describe("loess: the direct surface for the whole fit where the interpolant is unstable", () => {
  for (const o of [{}, { span: 0.5, degree: 1 }, { family: "symmetric" }, { weights: near.map((_, i) => 1 + (i % 3)) }] as LoessOptions[]) {
    it(`is the fit with surface "direct": ${JSON.stringify(o).slice(0, 40)}`, () => {
      const fit = loess(near, yNear, o), direct = loess(near, yNear, { ...o, surface: "direct" }), at = [1, 1.5, 4.000001, 5.01, 6, 7];
      expect(fit.surface).toBe("direct");
      expect(fit.warnings.filter((w) => unstable.test(w))).toHaveLength(1);
      expect(direct.warnings).toEqual([]);
      for (const k of ["fitted", "residuals", "enp", "s", "oneDelta", "twoDelta", "traceHat"] as const) expect(fit[k]).toEqual(direct[k]);
      expect(predictLoess(fit, at, { se: true }).se).toEqual(predictLoess(direct, at, { se: true }).se);
      expect(predictLoess(fit, near).fit).toEqual(fit.fitted);
      // not outside the range of x, as the surface that was asked for
      expect(predictLoess(fit, [0.9, 7.1]).fit).toEqual([NaN, NaN]);
      expect(predictLoess(direct, [0.9, 7.1]).fit.some(Number.isNaN)).toBe(false);
    });
  }
  it("a warning alone where only the curve between the observations is uncertain", () => {
    const x = Array.from({ length: 40 }, (_, i) => (i < 20 ? 0 : 400) + (i % 20) * 0.15), fit = loess(x, x.map((_, i) => i % 3));
    expect(fit.surface).toBe("interpolate");
    expect(fit.warnings).toEqual([expect.stringMatching(/between some of the values of x the curve is far more uncertain/)]);
    const [a, b] = predictLoess(fit, [1.5, 200], { se: true }).se as [number, number];
    expect(b / a).toBeGreaterThan(20);
  });
  it("a warning of loessSmooth's fit and values near the data", () => {
    expect(loessSmooth(near, yNear, { degree: 2, span: 0.75, family: "gaussian" }).y.every((v) => v > 20 && v < 45)).toBe(true);
  });
  it("whatever y, origin, unit and order", () => {
    const surfaceOf = (x: readonly number[], y: readonly number[]): string => loess(x, y, { statistics: "none" }).surface;
    for (const x of [near, often40, outlier, logDoses]) {
      const first = surfaceOf(x, x), order = x.map((_, i) => (i * 7) % x.length); // (7 shares no factor with the lengths)
      expect(first).toBe(x === near ? "direct" : "interpolate");
      expect(surfaceOf(x, x.map((_, i) => 1e6 * Math.sin(i)))).toBe(first);
      expect(surfaceOf(x.map((v) => v + 45), x)).toBe(first);
      for (const unit of [1e-6, 0.3937, 1e6]) expect(surfaceOf(x.map((v) => v * unit), x)).toBe(first);
      expect(surfaceOf(order.map((i) => x[i]!), order.map((i) => x[i]!))).toBe(first);
    }
  });
  it("not for ordinary x", () => {
    for (const kind of ["uniform", "normal", "even steps", "bimodal", "ties", "years, 0.1", "years, 1/12", "two groups, gap 5"]) {
      for (let seed = 1; seed <= 60; seed++) {
        const c = randomCase(kinds[kind]!, seed);
        if (c === undefined || c.options.span < 0.3 || c.options.weights !== undefined || c.options.surface === "direct") continue;
        expect([kind, seed, loess(c.x, c.y, { ...c.options, statistics: "none" }).surface]).toEqual([kind, seed, "interpolate"]);
      }
    }
  });
  it("very skewed x (the quantiles of a squared odds): the values at the observations are the local fits", () => {
    const x = Array.from({ length: 80 }, (_, i) => { const u = (((i * 37) % 80) + 0.5) / 80; return (u / (1 - u)) ** 2; }), y = x.map((v, i) => 30 + Math.log(v) + ((i * i) % 7) / 7), o = { span: 0.75, degree: 2 as const, surface: "direct" as const, normalize: true };
    const fit = loess(x, y);
    expect(fit.surface).toBe("direct");
    fit.fitted.forEach((v, i) => expect(v).toBeCloseTo(exactLocal({ x, y, options: o }, x[i]!).value, 6));
  });
});

describe("loess: a group of ties as large as the span", () => {
  it("the points around it have the mean of the nearest values, not NaN", () => {
    const x = [1, 2, 3, 3, 3, 3, 3, 3, 4, 6], y = [1, 2, 5, 6, 5, 6, 5, 6, 8, 9];
    for (const surface of ["interpolate", "direct"] as const) for (const degree of [0, 1, 2] as const) {
      const fit = loess(x, y, { span: 0.5, surface, degree });
      expect(fit.warnings).toEqual([]);
      expect(fit.fitted[2]).toBeCloseTo(5.5, 9);
      const [a, b] = predictLoess(fit, [2.9, 3.2]).fit as [number, number];
      if (surface === "direct") { expect(a).toBeCloseTo(5.5, 9); expect(b).toBeCloseTo(5.5, 9); }
      else { expect(a).toBeGreaterThan(2); expect(b).toBeLessThan(9); }
    }
  });
});

describe("loess: the statistics of the direct surface", () => {
  it("are the sums over the whole operator (L5)", () => {
    const x = Array.from({ length: 70 }, (_, i) => Math.exp(((i * 29) % 70) / 12)), y = x.map((v, i) => Math.log(v) + ((i * i) % 5));
    for (const weights of [undefined, x.map((_, i) => i % 4)]) {
      const o = { surface: "direct", span: 0.4, degree: 1, ...(weights && { weights }) } as const, fit = loess(x, y, o), w = weights ?? x.map(() => 1), use = x.flatMap((_, i) => (w[i]! > 0 ? [i] : []));
      const L = x.map((_, j) => loess(x, x.map((_, i) => (i === j ? 1 : 0)), { ...o, statistics: "none" }).fitted); // columns
      const B = use.map((i) => use.map((j) => (i === j ? 1 : 0) - L[j]![i]! * Math.sqrt(w[i]! / w[j]!)));
      const M = use.map((_, i) => use.map((_, j) => B.reduce((s, b) => s + b[i]! * b[j]!, 0)));
      expect(fit.oneDelta / M.reduce((s, r, i) => s + r[i]!, 0)).toBeCloseTo(1, 11);
      expect(fit.twoDelta / M.reduce((s, r) => r.reduce((t, v) => t + v * v, s), 0)).toBeCloseTo(1, 11);
      expect(fit.enp / L.reduce((s, r) => r.reduce((t, v) => t + v * v, s), 0)).toBeCloseTo(1, 11);
    }
  });
});
