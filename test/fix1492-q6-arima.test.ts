// 1.49.2, block Q6 (experiments/review4/round3/loessarima.md, L1, L3, L5, L6).
import { describe, expect, it } from "vitest";
import { arima, predictArima } from "../src/timeseries/arima.js";

const y60 = [49.198, 48.379, 46.591, 44.355, 42.462, 40.173, 36.232, 30.835, 25.336, 20.081, 16.845, 13.607, 10.686, 10.506, 8.966, 6.916, 6.249, 5.802, 5.555, 3.546, 0.981, -2.6, -7.339, -8.968, -8.867, -8.047, -7.173, -6.951, -6.75, -6.498, -5.671, -5.455, -5.391, -6.561, -7.155, -7.677, -8.251, -7.608, -5.909, -2.786, 0.226, 1.936, 5.202, 9.238, 13.588, 18.295, 24.832, 32.057, 40.045, 48.54, 57.213, 65.386, 74.907, 85.336, 96.636, 106.17, 114.745, 121.395, 129.068, 136.416];
const y30 = [50.279, 50.901, 51.154, 51.681, 51.222, 50.704, 50.807, 50.776, 48.185, 44.589, 39.284, 34.305, 27.971, 22.248, 18.32, 14.778, 12.35, 9.129, 4.797, -1.026, -5.874, -10.469, -16.237, -21.25, -26.485, -31.979, -35.838, -41.325, -46.213, -52.087];

/** The exact likelihood of an AR(1) without a mean, by its definition, maximised over a grid */
function ar1Maximum(w: readonly number[]): { ar: number; loglik: number } {
  let best = { ar: 0, loglik: -Infinity };
  for (let ar = 0.5; ar < 0.99999; ar += 1e-4) {
    let ssq = (1 - ar * ar) * w[0]! ** 2; for (let t = 1; t < w.length; t++) ssq += (w[t]! - ar * w[t - 1]!) ** 2;
    const loglik = -0.5 * (w.length * (Math.log((2 * Math.PI * ssq) / w.length) + 1) - Math.log(1 - ar * ar));
    if (loglik > best.loglik) best = { ar, loglik };
  }
  return best;
}
const diff = (y: readonly number[], lag = 1): number[] => y.slice(lag).map((v, i) => v - y[i]!);

describe("arima: the search does not end beside a unit root below the maximum (L1, L6)", () => {
  for (const [name, y] of [["60 values", y60], ["30 values", y30]] as const) for (const level of [0, 100, 3000]) {
    it(`(1,1,0), ML, ${name} + ${level}`, () => {
      const fit = arima(y.map((v) => v + level), { order: [1, 1, 0], method: "ML" }), best = ar1Maximum(diff(y));
      expect(fit.coef[0]).toBeCloseTo(best.ar, 3);
      expect(Math.abs(fit.loglik - best.loglik)).toBeLessThan(0.01);
      expect(Math.sqrt(fit.varCoef[0]![0]!)).toBeGreaterThan(0.01);
      expect(fit.warnings).toEqual([]);
    });
  }
  it("(1,2,0) of the summed series, whatever the starting value", () => {
    const y = y60.reduce<number[]>((a, v) => [...a, (a[a.length - 1] ?? 0) + v], [0]), best = ar1Maximum(diff(diff(y)));
    for (const init of [undefined, [0.5], [0.99]]) {
      const fit = arima(y, { order: [1, 2, 0], method: "ML", ...(init && { init }) });
      expect(Math.abs(fit.loglik - best.loglik)).toBeLessThan(0.01);
    }
  });
  it("no saddle point, and the same maximum at every level", () => {
    const y = [-5.887, -7.053, -8.055, -8.74, -7.964, -8.035, -7.656, -7.879, -6.807, -7.71, -9.555, -9.412, -9.479, -9.086, -8.41, -9.275, -8.685, -8.564, -10.194, -10.637, -10.701, -11.784, -12.869, -12.672, NaN, NaN, NaN, NaN];
    const x = [0, 0.841, 0.909, -1.172, -0.757, -0.231, -0.279, 0.303, -0.085, 1.4, -0.371, -1, -0.461, 0.42, 1.585, 0.65, 1.271, -0.961, -2.05, 0.15, 0.913, 0.837, 1.396, -0.846, 1.658, -0.132, -1.065, 0.956];
    for (const level of [0, 100, 3000]) {
      const fit = arima(y.map((v) => v + level), { order: [1, 1, 1], seasonal: { order: [0, 0, 1], period: 2 }, xreg: [x], method: "ML" });
      expect(Math.abs(fit.loglik + 27.084)).toBeLessThan(0.02); // -27.554 at the saddle point
      expect(fit.varCoef.every((row, i) => row[i]! > 0)).toBe(true);
    }
  });
  it("a maximum beside a unit root has a warning", () => {
    // differences that decay by the factor 1 - 1e-6, plus a small noise
    const w = Array.from({ length: 40 }, (_, t) => 1000 * (1 - 1e-6) ** t + 1e-5 * Math.sin(7 * t * t)), y = w.reduce<number[]>((a, v) => [...a, a[a.length - 1]! + v], [0]);
    expect(arima(y, { order: [1, 1, 0], method: "ML" }).warnings).toContain("the likelihood is highest beside a unit root of the AR part (the edge of stationarity): the estimates and standard errors there are not reliable");
  });
});

describe("arima, method CSS, with a missing value in a seasonal model (L3)", () => {
  const y = [5, 9, 2, 7, 6, 11, 3, 9, 8, NaN, 5, 10, 8, 14, 6, 13, 11, 15, 9, 14, 12, 18, 10, 16];
  const seasonal = { order: [0, 1, 0] as [number, number, number], period: 4 };
  it("uses the 18 differences with both values (R: 3.555555556)", () => {
    const fit = arima(y, { seasonal, method: "CSS" });
    expect(fit.sigma2).toBeCloseTo(64 / 18, 12);
    expect(fit.residuals.slice(8, 15)).toEqual([2, NaN, 2, 1, 0, NaN, 1]);
  });
  it("a slope that these differences determine: the mean over the four that have it", () => {
    const step = y.map((_, t) => (t >= 10 ? 1 : 0));
    const fit = arima(y, { seasonal, method: "CSS", xreg: [step] });
    expect(fit.coef[0]).toBeCloseTo(1, 6); // the differences 2, 1, 0 at t = 11, 12, 13
    expect(fit.varCoef[0]![0]).toBeGreaterThan(0); expect(fit.varCoef[0]![0]).toBeLessThan(10);
  });
  it("a seasonal AR term uses every pair four apart", () => {
    const fit = arima(y, { seasonal: { order: [1, 0, 0], period: 4 }, method: "CSS", includeMean: false });
    const pairs = y.slice(4).map((v, i) => [y[i]!, v] as const).filter(([a, b]) => !Number.isNaN(a + b));
    const slope = pairs.reduce((s, [a, b]) => s + a * b, 0) / pairs.reduce((s, [a]) => s + a * a, 0);
    expect(fit.coef[0]).toBeCloseTo(slope, 6);
  });
  it("nor a regular AR term fixed at 0", () => {
    const o = { method: "CSS" as const, includeMean: false }, seasonalAr = { order: [1, 0, 0] as [number, number, number], period: 4 };
    const a = arima(y, { ...o, seasonal: seasonalAr }), b = arima(y, { ...o, order: [1, 0, 0], fixed: [0, NaN], seasonal: seasonalAr, nCond: 4 });
    expect(b.coef[1]).toBeGreaterThan(0); expect(a.nobs).toBe(b.nobs);
  });
});

describe("arima: the likelihood of the differences where many are taken (L5)", () => {
  // y with given differences w of (1 - B)^d (1 - B^12)^D
  const w = Array.from({ length: 40 }, (_, t) => Math.sin(1.7 * t * t) + 0.5 * Math.cos(3.1 * t)).reduce<number[]>((a, e) => [...a, 0.97 * (a[a.length - 1] ?? 0) + e], []);
  const cumulate = (v: readonly number[], lag: number): number[] => { const y = Array.from({ length: lag }, (_, i) => Math.cos(5 * i)); v.forEach((e, i) => y.push(y[i]! + e)); return y; };
  for (const [d, D] of [[2, 1], [0, 2], [1, 2], [2, 2]] as const) {
    let y: number[] = w; for (let i = 0; i < d; i++) y = cumulate(y, 1); for (let i = 0; i < D; i++) y = cumulate(y, 12);
    const seasonal = { order: [0, D, 0] as [number, number, number], period: 12 };
    it(`d = ${d}, D = ${D}: the fit of the differences`, () => {
      for (const ar of [0.7, 0.95, 0.99, 0.999]) {
        const a = arima(y, { order: [1, d, 0], seasonal, fixed: [ar], transformPars: false, method: "ML" }), b = arima(w, { order: [1, 0, 0], includeMean: false, fixed: [ar], transformPars: false, method: "ML" });
        expect(a.nobs).toBe(40);
        expect(Math.abs(a.loglik - b.loglik)).toBeLessThan(0.02);
        expect(Math.abs(a.sigma2 / b.sigma2 - 1)).toBeLessThan(0.002);
      }
      const a = arima(y, { order: [1, d, 0], seasonal, method: "ML" }), b = arima(w, { order: [1, 0, 0], includeMean: false, method: "ML" });
      expect(a.coef[0]).toBeCloseTo(b.coef[0]!, 2);
      expect(predictArima(a, 3).pred.every(Number.isFinite)).toBe(true);
    });
    it(`d = ${d}, D = ${D}, a missing value at the end takes nothing away`, () => {
      const o = { order: [1, d, 0] as [number, number, number], seasonal, fixed: [0.99], transformPars: false, method: "ML" as const };
      const a = arima([...y, NaN], o), b = arima(y, o);
      expect(a.nobs).toBe(40); expect(Math.abs(a.loglik - b.loglik)).toBeLessThan(0.01);
    });
  }
});
