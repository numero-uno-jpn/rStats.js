// Block F1 of 1.49.2: loess, smoothSpline, tukeySmooth, runmed and pprPredict. Expected values are exact fits of exact
// data, other smoothers, and the same call on rescaled data.
import { describe, expect, it } from "vitest";
import { loess, loessSmooth, predictLoess } from "../src/smoothing/loess.js";
import { smoothSpline, predictSmoothSpline } from "../src/smoothing/smoothSpline.js";
import { tukeySmooth } from "../src/smoothing/tukeySmooth.js";
import { runmed } from "../src/smoothing/runmed.js";
import { ppr, pprPredict } from "../src/smoothing/ppr.js";

const seq = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

describe("loess, family symmetric, when the median absolute residual is 0", () => {
  it("does not return zeros", () => {
    const x = seq(1, 20), y = x.map((i) => (i <= 11 ? 0 : i - 11));
    const got = loessSmooth(x, y, { evaluation: 20 }).y;
    expect(got[19]!).toBeGreaterThan(5);
    const fit = loess(x, y, { family: "symmetric", span: 0.5 });
    expect(fit.fitted[19]!).toBeGreaterThan(8);
    expect(fit.s).not.toBeNaN();
  });
  it("keeps the robust fit that fits most points exactly", () => {
    const x = seq(0, 29), y = x.map((i) => (i % 7 === 3 ? 50 : 5));
    const fit = loess(x, y, { family: "symmetric", degree: 0, span: 0.6 });
    for (const v of fit.fitted) expect(v).toBeCloseTo(5, 8);
    const flat = loess(x, x.map(() => 5), { family: "symmetric", degree: 0 });
    for (const v of flat.fitted) expect(v).toBeCloseTo(5, 12);
    expect(flat.s).toBeCloseTo(0, 12);
  });
});

describe("a local fit with no observation", () => {
  it("is NaN, not 0", () => {
    const x = seq(1, 20), y = x.map((v) => 100 + v);
    const fit = loess(x, y, { weights: x.map((i) => (i <= 10 ? 0 : 1)), span: 0.3 });
    expect(fit.fitted[0]).toBeNaN();
    expect(fit.fitted[19]).toBeCloseTo(120, 8);
    expect(fit.s).toBeCloseTo(0, 8);
    const direct = loess(x, y, { surface: "direct" });
    const p = predictLoess(direct, [Infinity, 1e20, 21], { se: true });
    expect(p.fit[0]).toBeNaN();
    expect(p.fit[1]).toBeNaN();
    expect(p.fit[2]).toBeCloseTo(121, 8);
    expect(p.se![0]).toBeNaN();
  });
});

describe("loess input checks", () => {
  const x = seq(0, 19).map((i) => i / 19), q = x.map((v) => 1 + 2 * v - 3 * v * v);
  it("refuses weights that are not non-negative finite numbers with a positive one", () => {
    for (const w of [x.map(() => 0), x.map((_, i) => (i === 3 ? NaN : 1)), x.map((_, i) => (i === 3 ? -1 : 1)), x.map((_, i) => (i === 3 ? Infinity : 1))]) {
      expect(() => loess(x, q, { weights: w })).toThrow(RangeError);
    }
  });
  it("refuses new data with another number of predictors", () => {
    const X = seq(1, 20).map((i) => [i, (i * 7) % 11]);
    const m = loess(X, X.map(([a, b]) => 50 + a! + b!));
    expect(() => predictLoess(m, [5, 5])).toThrow(RangeError);
    expect(() => predictLoess(m, [[5]])).toThrow(RangeError);
    expect(predictLoess(m, [[5, 5]]).fit[0]).toBeCloseTo(60, 6);
  });
});

describe("loess reproduces a quadratic", () => {
  const x = seq(0, 19).map((i) => i / 19), f = (v: number): number => 1 + 2 * v - 3 * v * v, q = x.map(f);
  it("far from the data", () => {
    const fit = loess(x, q, { surface: "direct" });
    for (const v of [25, 30, 50]) expect(predictLoess(fit, [v]).fit[0]! / f(v)).toBeCloseTo(1, 5);
  });
  it("with x near 1e+-100", () => {
    for (const s of [1e-200, 1e-90, 1e-80, 1e80, 1e100, 1e200]) {
      const fit = loess(x.map((v) => v * s), q);
      expect(Math.max(...fit.residuals.map(Math.abs))).toBeLessThan(1e-12);
    }
  });
});

describe("smoothSpline with y near 1e+-160", () => {
  const x = seq(1, 20), y = x.map((v) => Math.sin(v / 3) + v / 10);
  const base = smoothSpline(x, y);
  it("is the fit of y scaled", () => {
    for (const k of [2 ** 540, 2 ** -600, 1e170, 1e-200]) {
      const fit = smoothSpline(x, y.map((v) => v * k));
      expect(fit.df).toBeCloseTo(base.df, 4); // (the minimiser is flat)
      fit.fitted.forEach((v, i) => expect(v / k).toBeCloseTo(base.fitted[i]!, 8));
      expect(predictSmoothSpline(fit, [4.5])[0]! / k).toBeCloseTo(predictSmoothSpline(base, [4.5])[0]!, 8);
    }
  });
});

describe("tukeySmooth on tiny data", () => {
  it("is scale equivariant", () => {
    for (const [t, kind] of [[[1, 2, 5, 5, 3, 0, 4, 4, 7, 9, 2, 2], "S"], [[4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2], undefined]] as const) {
      const o = kind === undefined ? {} : { kind, doEnds: true };
      const got = tukeySmooth(t.map((v) => v * 2 ** -700), o).y.map((v) => v * 2 ** 700);
      expect(got).toEqual(tukeySmooth([...t], o).y);
    }
  });
});

describe("runmed with Infinity and NaN", () => {
  it("has infinite medians", () => {
    expect(runmed([1, 2, Infinity, NaN, Infinity, 6, 7], 3).y).toEqual([1, 2, Infinity, Infinity, Infinity, 7, 7]); // (the end rule: med3(1, 2, 3 * 2 - 2 * Infinity) = 1)
    expect(runmed([1, 2, -Infinity, NaN, -Infinity, 6, 7], 3, { naAction: "-Big_alternate" }).y[2]).toBe(-Infinity);
  });
});

describe("pprPredict", () => {
  it("refuses rows of another width", () => {
    const X = seq(1, 30).map((i) => [i, (i * 7) % 11]);
    const fit = ppr(X, X.map(([a, b]) => a! + b!), { nterms: 1 });
    expect(() => pprPredict(fit, [[1]])).toThrow(RangeError);
    expect(() => pprPredict(fit, [[1, 2, 3]])).toThrow(RangeError);
  });
});

describe("loess where the robustness weights leave a neighbourhood empty", () => {
  it("warns about the NaN", () => {
    const x = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7], y = [0, 0.1, 1, 1.1, 2, 2.1, 90, -80, 4, 4.1, 5, 5.1, 6, 6.1, 7];
    const fit = loess(x, y, { family: "symmetric", span: 0.2, degree: 1 });
    expect(fit.warnings.length > 0).toBe(fit.fitted.some((v) => Number.isNaN(v)));
    expect(fit.warnings.join()).toContain("no observation has a positive weight");
  });
});
