// 1.49.2, block P5, R8, R9: nls "port" with active bounds, and a profile limit on the wrong branch.
import { describe, expect, it } from "vitest";
import { nls, nlsConfint } from "../src/models/nls.js";

/** The least sum of squares of y = a + b exp(-k x) for given b and k in `ks`, a at least `low` */
const leastSquares = (x: number[], y: number[], b: number, ks: number[], low = -Infinity): number => ks.reduce((least, k) => {
  const r = x.map((v, i) => y[i]! - b * Math.exp(-k * v)), a = Math.max(low, r.reduce((s, v) => s + v, 0) / r.length);
  return Math.min(least, r.reduce((s, v) => s + (v - a) ** 2, 0));
}, Infinity);

describe("nls port with an active bound (R8)", () => {
  const x = Array.from({ length: 12 }, (_, i) => 0.2 + 0.6 * i), y = [6.46, 5.95, 4.64, 3.56, 3.86, 2.23, 2.27, 2.32, 3.25, 2.19, 2.26, 1.88];
  it.each([1, 1e-9, 1e6])("converges with the default control, unit of x %d", (unit) => {
    const fit = nls("y~a+b*exp(-k*x)", { x: x.map((v) => v * unit), y }, {
      algorithm: "port", start: { a: 3, b: 0.59, k: 0.45 / unit }, lower: { a: 2.2, b: 0, k: 0 }, upper: { a: Infinity, b: 0.59, k: 0.5 / unit } });
    const best = leastSquares(x, y, 0.59, Array.from({ length: 50001 }, (_, i) => i * 1e-5), 2.2);
    expect(fit.deviance).toBeLessThanOrEqual(best * (1 + 1e-9));
    expect(fit.deviance).toBeCloseTo(best, 6);
    expect(fit.coefficients.b).toBe(0.59);
  });
});

describe("nlsConfint follows the lowest branch of the profile (R9)", () => {
  it("the upper limit of b has the target sum of squares", () => {
    const x = Array.from({ length: 9 }, (_, i) => 0.3 + (11 * i) / 9), y = [8.96642183, 7.08160638, 4.83702567, 3.1372535, 3.2227181, 2.90347134, 2.26135526, 1.22204618, 2.602898];
    const fit = nls("y~a+b*exp(-k*x)", { x, y }, { start: { a: 2, b: 8, k: 0.4 } });
    const { values, warnings } = nlsConfint(fit, { level: 0.99 });
    const upper = values[1]![1], ks = Array.from({ length: 200000 }, (_, i) => (i + 1) * 1e-5);
    // F(0.99; 1, 6) = 13.74502
    expect(leastSquares(x, y, upper, ks)).toBeCloseTo(fit.deviance * (1 + 13.74502 / 6), 4);
    expect(upper).toBeCloseTo(11.92, 2);
    expect(warnings).toEqual([]);
  });
});
