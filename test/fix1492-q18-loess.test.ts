// 1.49.2, block Q18 (experiments/review4/round7/loess.md, F1 to F5): the direct surface where a vertex has too few different
// neighbours for the degree, saturated fits, the cause in the warning, and predictors in units of 1e160
import { describe, expect, it } from "vitest";
import { type LoessOptions, anovaLoess, loess, predictLoess } from "../src/smoothing/loess.js";
import { exactLocal } from "./helpers/loessKinds.js";

const random = (seed: number): (() => number) => { let s = seed; return () => (s = (s * 48271) % 2147483647) / 2147483647; };

describe("loess: too few different values near a vertex (F2)", () => {
  const x = [20, 14, 20, 20, 20, 20, 20, 12, 23, 8, 23, 20, 20, 32, 20, 26, 23, 20, 38, 22];
  const y = [49, 50.3, 50.7, 49.8, 52, 51, 49.8, 48, 50.2, 50.1, 50.5, 49.4, 48.9, 49.5, 49.9, 50.9, 49.7, 51.3, 49.6, 48.8];
  const at = [8, 12, 14, 20, 22, 23, 26, 32, 38], few = /too few different values of x near some points for the degree/;
  it("the values are those of R's surface \"direct\", with a warning", () => {
    const fit = loess(x, y);
    // R 4.6.2, loess.control(surface = "direct"): experiments/review4/round7/main-f2.txt
    [49.8531, 49.2277, 49.3011, 50.18, 48.8, 50.1333, 50.9, 49.852, 49.5431].forEach((v, i) => expect(predictLoess(fit, at).fit[i]).toBeCloseTo(v, 4));
    expect(fit.surface).toBe("direct");
    expect(fit.warnings).toEqual([expect.stringMatching(few)]);
    expect(predictLoess(loess(x, x.map((v) => 2 * v + 1)), at).fit.every((v, i) => Math.abs(v - 2 * at[i]! - 1) < 1e-10)).toBe(true);
    // by x alone
    for (const [xs, ys] of [[x.map((v) => v * 1e-6), y], [x.map((v) => v + 45), y], [x, x], [[...x].reverse(), y]] as const) expect(loess(xs, ys).surface).toBe("direct");
  });
  it("scores of 3 to 8 levels keep the interpolant, without a warning", () => {
    const u = random(3);
    for (let k = 0; k < 120; k++) {
      const levels = 3 + (k % 6), v = Array.from({ length: 20 + 10 * (k % 4) }, () => Math.floor(levels * u())), fit = loess(v, v, { degree: k % 5 ? 2 : 1, statistics: "none" });
      expect([k, fit.surface, fit.warnings]).toEqual([k, "interpolate", []]);
    }
  });
  it("a value in half of the rows: the interpolant only where it is not much more uncertain at the observations", () => {
    const u = random(8);
    let direct = 0;
    for (let k = 0; k < 60; k++) {
      const v = Array.from({ length: 20 }, () => (u() < 0.6 ? 40 : Math.round(20 + 45 * u()))), fit = loess(v, v, { statistics: "none" });
      if (fit.surface === "direct") { direct++; expect(fit.warnings).toHaveLength(1); }
      const { v: vertices, ops } = fit.loessState!.vertices ?? { v: [], ops: [] }, c = fit.loessState!.centre[0]!;
      // the sums of absolute weights by the fits of unit vectors
      if (vertices.length === 0 || k > 14 || !ops.some((o) => (o as { lower?: boolean }).lower)) continue;
      const rows = v.map((_, i) => loess(v, v.map((_, j) => (i === j ? 1 : 0)), { statistics: "none" }).fitted);
      v.forEach((x0, j) => expect([k, x0 - c, rows.reduce((s, r) => s + Math.abs(r[j]!), 0) <= 2.0001 * exactOrLower(v, x0)]).toEqual([k, x0 - c, true]));
    }
    expect(direct).toBeGreaterThan(3);
    expect(direct).toBeLessThan(30);
  });
});

/** The sum of absolute weights of the local fit of the highest degree the neighbours determine */
function exactOrLower(x: number[], x0: number): number {
  for (const degree of [2, 1, 0] as const) {
    const g = exactLocal({ x, y: x, options: { span: 0.75, degree, surface: "direct", normalize: true } }, x0).growth;
    if (g < Infinity) return g;
  }
  return 1;
}

describe("loess: saturated fits have no residual degrees of freedom (F1)", () => {
  const X = [[1, 3], [2, 8], [3, 1], [4, 6], [5, 9], [6, 2], [7, 7], [8, 4], [9, 10], [10, 5]], Y = [12, 15, 11, 14, 19, 13, 16, 12, 20, 17], x = X.map((r) => r[0]!);
  const w = [1, 0.5, 2, 1, 0.7, 1, 1, 2, 0.1, 3];
  const cases: [string, number[] | number[][], LoessOptions][] = [
    ["two predictors, all defaults", X, {}], ["two predictors, weights", X, { weights: w }], ["two predictors, an observation of weight 0", X, { weights: [0, ...w.slice(1)] }],
    ["one predictor, direct", x, { span: 0.3, degree: 1, surface: "direct" }], ["one predictor, interpolated", x, { span: 0.3, degree: 1 }],
    ["one predictor, weights", x, { span: 0.4, weights: w }], ["one predictor, direct, weights", x, { span: 0.4, weights: w, surface: "direct" }], ["symmetric", X, { family: "symmetric" }],
  ];
  for (const [name, predictors, o] of cases) {
    it(name, () => {
      const fit = loess(predictors as number[], Y, o), p = predictLoess(fit, [predictors[4]!] as number[], { se: true });
      expect([fit.oneDelta, fit.twoDelta, fit.s]).toEqual([0, 0, Infinity]);
      expect([p.se, p.df, p.residualScale]).toEqual([[Infinity], NaN, Infinity]);
      expect(anovaLoess(loess(predictors as number[], Y, { ...o, degree: 0, span: 0.9 }), fit).pValue).toEqual([NaN, NaN]);
      if (o.weights?.[0] !== 0) expect(fit.enp).toBeCloseTo(10, 9);
      expect(fit.warnings).toEqual([]);
    });
  }
  it("random sets, two and three predictors", () => {
    const u = random(21);
    for (let k = 0; k < 60; k++) {
      const n = [8, 10][k % 2]!, P = Array.from({ length: n }, () => (k % 3 ? [u(), u()] : [u(), 1e3 + u(), u()])), fit = loess(P, P.map(() => 50 + u()), k % 4 ? {} : { weights: P.map(() => 0.01 + u()) });
      expect([k, fit.oneDelta, fit.s]).toEqual([k, 0, Infinity]);
    }
  });
  it("a fit that is only nearly saturated keeps its values", () => {
    // with nearly equal steps the third neighbour is almost at the bandwidth and has a small weight, but not one of rounding
    for (const e of [1e-1, 1e-2, 1e-3]) {
      const near = [0, 1, 2 + e, 3 + 3 * e, 4 + 6 * e, 5 + 10 * e], y = [1, 3, 2, 5, 4, 6], fit = loess(near, y, { span: 0.5, degree: 1, surface: "direct" });
      expect(fit.oneDelta).toBe(0); // (two neighbours of positive weight in every fit)
      const more = loess(near, y, { span: 4 / 6, degree: 1, surface: "direct" });
      const L = near.map((_, j) => loess(near, near.map((_, i) => (i === j ? 1 : 0)), { span: 4 / 6, degree: 1, surface: "direct", statistics: "none" }).fitted);
      const one = L.reduce((s, column, j) => s + column.reduce((t, l, i) => t + ((i === j ? 1 : 0) - l) ** 2, 0), 0);
      expect(one).toBeGreaterThan(0);
      expect(more.oneDelta / one).toBeCloseTo(1, 9);
      expect(more.s).toBeCloseTo(Math.sqrt(more.residuals.reduce((s, r) => s + r * r, 0) / one), 9);
    }
  });
});

describe("loess: the cause in the warning (F4)", () => {
  it("robustness weights of 0", () => {
    const x = [0, 5, 1, 7, 5, 7, 3, 9], y = [49.2, 49.2, 52.9, 51.1, 49.1, 48.4, 50.7, 51.3];
    expect(loess(x, y, { span: 0.2 }).warnings).toEqual([]);
    const fit = loess(x, y, { span: 0.2, family: "symmetric" });
    expect(fit.surface).toBe("direct");
    expect(fit.warnings[0]).toMatch(/unstable with the robustness weights \(0 for some observations\)/);
    expect(fit.warnings.join()).not.toMatch(/near-ties/);
  });
});

describe("loess: any unit of x (F5)", () => {
  const x = Array.from({ length: 20 }, (_, i) => i + 1), y = x.map((v) => 50 + v + Math.sin(v * v));
  for (const o of [{}, { surface: "direct" }, { weights: x.map((v) => 1 + (v % 3)) }, { family: "symmetric" }] as LoessOptions[]) {
    for (const p of [1, 2]) {
      it(`${p} predictor(s), ${JSON.stringify(o).slice(0, 30)}`, () => {
        const X = x.map((v) => [v, (v * 7) % 11].slice(0, p)), first = loess(X, y, o), se = predictLoess(first, [X[3]!], { se: true }).se![0]!;
        for (const unit of [1e100, 1e155, 1e160, 1e300, 1e-100, 1e-160, 1e-170, 1e-300]) {
          const at = X.map((r) => r.map((v) => v * unit)), fit = loess(at, y, o);
          for (const k of ["s", "enp", "oneDelta", "twoDelta", "traceHat"] as const) expect([unit, k, fit[k] / first[k]]).toEqual([unit, k, expect.closeTo(1, 9)]);
          expect(predictLoess(fit, [at[3]!], { se: true }).se![0]! / se).toBeCloseTo(1, 9);
        }
      });
    }
  }
});
