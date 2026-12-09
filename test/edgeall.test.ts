// Regression tests of the errors the edge check of every area found (experiments/edgeall-log.md): rq on a covariate
// with a large common part (a wrong vertex, as R's quantreg did not choose; experiments/edgeall-rq-probe1), anova.rq on
// a response with one (a singular covariance), and tukeySmooth's twicing on an infinite value kept at an end (a loop
// that never ended; R stops: experiments/edgeall-smooth-probe1). The rq data are case 18 of
// experiments/fuzz1351-regression-rq.R.
import { describe, expect, it } from "vitest";
import { rq, rqAnova } from "../src/entries/regression.js";
import { tukeySmooth } from "../src/entries/smoothing.js";
import { setWarningHandler } from "../src/index.js";

const Y = [3.229, 7.52, 6.119, 5.459, 6.499, 3.816, 4.259, 7.498, 5.585, 7.636, 6.577, 5.199, 4.499, 7.014, 5.109, 8.113, 8.126, 4.921, 7.171, 7.005, 5.208, 2.977, 6.672, 2.618, 7.779, 7.797, 7.595, 7.873, 6.301, 8.861, 7.353, 3.944, 6.134, 4.962, 8.601, 8.667, 6.984, 5.696, 8.284, 6.379, 0.538, 3.181];
const X1 = [8.824, 12.388, 12.784, 10.677, 14.676, 9.648, 9.64, 12.255, 13.33, 9.705, 9.314, 8.413, 8.731, 14.201, 8.482, 13.967, 14.054, 9.186, 10.803, 7.513, 6.207, 9.471, 9.533, 5.584, 9.598, 14.066, 11.972, 7.462, 10.122, 11.302, 8.503, 7.406, 7.752, 7.981, 11.766, 10.408, 8.953, 12.89, 11.098, 9.751, -0.085, 5.29];
const G = ["c", "c", "a", "a", "c", "c", "c", "a", "a", "b", "a", "c", "b", "b", "c", "c", "a", "c", "a", "a", "a", "c", "a", "c", "b", "c", "a", "a", "b", "a", "b", "c", "b", "c", "b", "b", "b", "b", "b", "a", "c", "b"];

const close = (a: number, b: number, tol: number): boolean => Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1);

describe("rq with a large common part", () => {
  it("gives the same fit when a covariate is moved by 2^20 (the intercept moved by slope times 2^20)", () => {
    setWarningHandler(() => undefined);
    for (const tau of [0.5, 0.3]) {
      const base = rq("y ~ x1 + g", { y: Y, x1: X1, g: G }, { tau }).coefficients as Record<string, number>;
      const moved = rq("y ~ x1 + g", { y: Y, x1: X1.map((v) => v + 2 ** 20), g: G }, { tau }).coefficients as Record<string, number>;
      for (const k of ["x1", "gb", "gc"]) expect(close(moved[k]!, base[k]!, 1e-9), `${tau} ${k}`).toBe(true);
      expect(close(moved["(Intercept)"]! + moved.x1! * 2 ** 20, base["(Intercept)"]!, 1e-9), `${tau} intercept`).toBe(true);
    }
  });
  it("R's coefficients at x1 + 2^20 (quantreg, experiments/edgeall-rq-probe1.txt)", () => {
    const b = rq("y ~ x1 + g", { y: Y, x1: X1.map((v) => v + 2 ** 20), g: G }, { tau: 0.5 }).coefficients as Record<string, number>;
    expect(close(b.x1!, 0.41405030354665778, 1e-9)).toBe(true);
    expect(close(b.gb!, 0.63901786642365532, 1e-9)).toBe(true);
    expect(close(b.gc!, -1.7604463139475783, 1e-9)).toBe(true);
  });
  it("tests a nested model on a response near 1e8 as on the response itself", () => {
    setWarningHandler(() => undefined);
    const wald = (shift: number) => {
      const d = { y: Y.map((v) => v + shift), x1: X1, g: G };
      return rqAnova(rq("y ~ x1 + g", d), rq("y ~ x1", d));
    };
    const a = wald(0), b = wald(1e8);
    expect(close(b.statistic, a.statistic, 1e-6)).toBe(true);
    expect(close(b.pValue, a.pValue, 1e-6)).toBe(true);
  });
});

describe("tukeySmooth's twicing on an infinite value", () => {
  it("stops as R's does when an end keeps an infinite value (Inf - Inf in the residuals), and does not loop", () => {
    for (const kind of ["3RS3R", "3RSS", "3RSR", "3R", "3", "S"] as const) {
      expect(() => tukeySmooth([Infinity, 1, -Infinity, 2, Infinity, 3], { kind, twiceit: true, endrule: "copy" }), kind).toThrow("attempt to smooth NA values");
    }
  });
  it("smooths infinite values away where R does (Tukey's end rule)", () => {
    expect(tukeySmooth([Infinity, 1, -Infinity, 2, Infinity, 3], { kind: "3RSR", twiceit: true }).y).toEqual([1, 1, 1, 2, 3, 3]);
  });
});
