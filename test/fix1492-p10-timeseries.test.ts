// 1.49.2, block P10: the findings TS1 to TS12 of experiments/review4/timeseries.md. Oracles: the same data at level 0 (a
// differenced model has no level), nested models, the true continuation of an exact pattern, equivalent calls.
import { describe, expect, it } from "vitest";
import { arima, arima0, autoArima, ets, forecast, forecastArima, forecastEts, forecastFromArima, forecastStlm, holt, hw, predictArima, ses, stlf, stlm, thetaf } from "../src/entries/timeseries.js";
import { loess } from "../src/entries/smoothing.js";

let s = 1;
const seed = (v: number): void => { s = v >>> 0; };
const U = (): number => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const G = (): number => Math.sqrt(-2 * Math.log(1 - U())) * Math.cos(2 * Math.PI * U());
const seOf = (f: { varCoef: number[][] }): number[] => f.varCoef.map((r, i) => Math.sqrt(r[i]!));
const plus = (y: readonly number[], k: number): number[] => y.map((v) => v + k);
/** `a` within `tol` relative of `b` */
const near = (a: number, b: number, tol: number): void => expect(Math.abs(a / b - 1)).toBeLessThan(tol);

describe("a differenced arima does not depend on the level or on a date origin", () => {
  it("TS1: forecastArima of a seasonal model with a value missing in each year", () => {
    seed(6); let l = 0;
    const y = Array.from({ length: 60 }, (_, t) => { l += 0.3 * G() + 0.1; return t % 12 === 5 ? (G(), NaN) : +(l + 5 * Math.sin((t * Math.PI) / 6) + G()).toFixed(2); });
    const o = { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 12 } as const, at = forecastArima(y, o);
    for (const k of [100, 2000, 45000, 1e6]) near(forecastArima(plus(y, k), o).sigma2, at.sigma2, 0.02);
  });
  const date = [2, 31, 65, 92, 122, 154, 183, 210, 245, 270, 303, 331, 365, 391, 421, 452, 482, 511, 543, 570, 603, 636, 661, 691, 722, 751, 780, 814, 843, 873, 905, 932, 962, 993, 1021, 1050, 1080, 1114, 1145, 1173, 1201, 1231, 1260, 1292, 1321, 1352, 1384, 1412, 1440, 1473, 1506, 1533];
  const y = [50.58, 49.09, 48.39, 50.95, 50.18, 50.86, 50.3, 50.33, 50.86, 52.21, 48.41, 49.89, 52.2, 49.51, 48.98, 49.36, 51.56, 49.39, 48.76, 50.27, 49.12, 50, 50.2, 49.48, 49.22, 48.28, 47.4, 48.83, 48.81, 51.07, 49.1, 49.07, 49.4, 48.94, 48.37, 50.11, 49.21, 50.28, 49.83, 50.9, 48.88, 50.96, 49.86, 50.68, 50.86, 51.78, 51.71, 49.49, 49.62, 51.58, 51.43, 51.48];
  it("TS2: forecastArima with dates as the regressor", () => {
    const fit = (k: number) => forecastArima(y, { order: [0, 1, 1], seasonal: [0, 1, 1], frequency: 4, xreg: [plus(date, k)] });
    near(fit(45000).sigma2, fit(0).sigma2, 0.01);
  });
  it("TS7: the slope of a date and its standard error with two differences and a seasonal one", () => {
    const fit = (k: number) => arima(y, { order: [1, 2, 1], seasonal: { order: [0, 1, 0], period: 4 }, xreg: [plus(date, k)] });
    const a = fit(0);
    for (const k of [20000, 45000]) { const b = fit(k); expect(Math.abs(b.coef[2]! - a.coef[2]!)).toBeLessThan(0.02 * seOf(a)[2]!); near(seOf(b)[2]!, seOf(a)[2]!, 0.01); }
  });
  it("TS6: arima (1,2,0)(0,1,0)4 at levels up to 1e4 steps and beyond, with and without gaps", () => {
    seed(5); let l = 0, b = 0;
    const z = Array.from({ length: 36 }, (_, t) => { b = 0.5 * b + G(); l += b * 0.5; return l + 3 * Math.sin((t * Math.PI) / 2) + G(); });
    for (const v of [z, z.map((w, t) => (t % 7 === 3 ? NaN : w))]) {
      const fit = (k: number) => arima(plus(v, k), { order: [1, 2, 0], seasonal: { order: [0, 1, 0], period: 4 } }), a = fit(0), pa = predictArima(a, 4);
      for (const k of [1000, 5000, 20000, 30000, 1e6]) {
        const f = fit(k), p = predictArima(f, 4);
        expect(Math.abs(f.loglik - a.loglik)).toBeLessThan(0.02);
        near(f.sigma2, a.sigma2, 0.01);
        p.pred.forEach((w, i) => { expect(Math.abs(w - k - pa.pred[i]!)).toBeLessThan(0.05 * pa.se[i]!); near(p.se[i]!, pa.se[i]!, 0.01); });
      }
    }
  });
  it("TS11: sigma2 of forecastArima has no jump where the level passes a limit", () => {
    seed(3); let v = 0; const z = Array.from({ length: 12 }, () => (v += G())), at = forecastArima(z, { order: [0, 1, 0] }).sigma2;
    for (let k = 50; k < 3e4; k *= 1.3) near(forecastArima(plus(z, k), { order: [0, 1, 0] }).sigma2, at, 0.011);
  });
});

describe("starting values of arima", () => {
  const y4 = [49.57, 49.92, 48.98, 50.79, NaN, 50.35, 51.45, 51.62, 50.94, 49.24, NaN, 51.15, 51.53, 51.47, NaN, 51.06, 50.89, 51.69, 54.48, 53.62, 53.77];
  const o = { order: [1, 0, 0], seasonal: { order: [0, 1, 0], period: 4 } } as const;
  it("TS4: with gaps under a seasonal difference a model is not below the one it contains", () => {
    const step = y4.map((_, t) => +(t >= 18)), q = y4.map((_, t) => (t - 10) ** 2);
    for (let k = 1; k <= 8; k++) {
      seed(k); const noise = y4.map(() => G()), f = arima(y4, { ...o, xreg: [q, step, noise] });
      expect(f.loglik).toBeGreaterThan(arima(y4, { ...o, xreg: [step, noise] }).loglik - 1e-6);
      expect(seOf(f).every(Number.isFinite)).toBe(true);
    }
  });
  it("TS5: a fixed slope on a date regressor", () => {
    for (let k = 1; k <= 8; k++) {
      seed(k); const d = Array.from({ length: 40 }, (_, t) => 7 * t + Math.floor(3 * U())), z = d.map(() => G()); let e = 0;
      const y = d.map((v, i) => { e = 0.5 * e + G(); return +(10 + 0.02 * v + 0.8 * z[i]! + e).toFixed(2); });
      const fit = (c: number) => arima(y, { order: [1, 0, 0], method: "ML", fixed: [NaN, NaN, 0.02, NaN], xreg: [plus(d, c), z] }), a = fit(0), b = fit(45000);
      expect(b.loglik).toBeCloseTo(a.loglik, 5);
      expect(b.coef[1]! + 0.02 * 45000).toBeCloseTo(a.coef[1]!, 3);
    }
  });
});

describe("autoArima", () => {
  const p = [10, 12, 15, 20, 25, 30, 33, 32, 27, 20, 14, 11], y = Array.from({ length: 36 }, (_, t) => p[t % 12]! + 2 * Math.floor(t / 12));
  it("TS3: an exact seasonal pattern with a yearly step goes on by one step per year", () => {
    for (const z of [y, y.map((v, t) => (t === 17 ? NaN : v)), plus(y, 45000)]) {
      const f = autoArima(z, { frequency: 12 }), k = z[0]! - 10;
      expect(f.coef[0]).toBeCloseTo(1 / 6, 12);
      forecastFromArima(f, { h: 14 }).mean.forEach((v, i) => expect(v - k).toBeCloseTo(p[i % 12]! + 6 + 2 * Math.floor(i / 12), 7));
    }
  });
  it("TS12: collinear regressors are named as the reason", () => {
    const d = y.map((_, i) => +(i > 9));
    expect(() => autoArima(y, { d: 1, xreg: [d, d.map((v) => 1 - v)] })).toThrow(/collinear/);
  });
});

describe("TS9: a level given as a fraction is read once", () => {
  const w = [5, 7, 6, 8, 9, 7, 8, 10, 9, 11, 10, 12, 11, 13, 12, 14, 15, 13, 14, 16], a = { h: 2, level: [0.005] }, b = { h: 2, level: [0.5] }, half = { h: 2, level: [0.5, 80] };
  const cases: [string, (o: { h: number; level: number[] }) => { upper: number[][] }][] = [
    ["forecast of a series", (o) => forecast(w, o)], ["forecast of three values", (o) => forecast(w.slice(0, 3), o)],
    ["forecast of an ets fit", (o) => forecast(ets(w), o)], ["forecast of an arima fit", (o) => forecast(arima(w, { order: [0, 1, 1] }), o)],
    ["forecastEts", (o) => forecastEts(ets(w), o)], ["ses", (o) => ses(w, o)], ["holt", (o) => holt(w, o)], ["hw", (o) => hw(w, { ...o, frequency: 4 })],
    ["thetaf", (o) => thetaf(w, o)], ["stlf", (o) => stlf(w, { ...o, frequency: 4 })], ["forecastStlm", (o) => forecastStlm(stlm(w, { frequency: 4 }), o)],
  ];
  for (const [name, f] of cases) it(name, () => {
    // 0.5 beside 80 is 0.5 %, alone it is 50 %
    expect(f(a).upper[0]![0]).toBeCloseTo(f(half).upper[0]![0]!, 10);
    expect(f(b).upper[0]![0]).toBeCloseTo(f({ h: 2, level: [50] }).upper[0]![0]!, 10);
  });
});

it("TS10: arima0 truncates a frequency that is not an integer", () => {
  const y = Array.from({ length: 40 }, (_, t) => 10 + Math.sin(t) + 0.1 * t), o = { order: [0, 1, 1], seasonal: [0, 1, 1] } as const;
  expect(arima0(y, { ...o, frequency: 4.35 }).loglik).toBe(arima0(y, { ...o, frequency: 4 }).loglik);
  expect(() => arima0(y, { ...o, frequency: 0.5 })).toThrow("the seasonal period must be at least 1");
});

describe("TS8: loess with fewer distinct x than coefficients", () => {
  it("a constant added to y is added to the fit (few distinct x, one outlier, symmetric)", () => {
    seed(52);
    for (let i = 0; i < 100; i++) {
      const x = Array.from({ length: 30 }, () => Math.floor(U() * 11)), y = x.map((v) => +(Math.sin(v) + 0.3 * G()).toFixed(2)); y[4] = 30;
      const o = { span: 0.5, degree: 2, family: "symmetric" } as const, a = loess(x, y, o).fitted, b = loess(x, plus(y, 2000), o).fitted;
      b.forEach((v, j) => expect(Math.abs(v - 2000 - a[j]!)).toBeLessThan(1e-6));
      // (the review's 667 for data at 2000; a fit through few points beside an outlier can be some way off)
      b.forEach((v, j) => { if (j !== 4) expect(Math.abs(v - 2000 - y[j]!)).toBeLessThan(30); });
    }
  });
  it("two predictors with few distinct rows", () => {
    const x = Array.from({ length: 24 }, (_, i) => [i % 3, (i % 3) * 2 + (i % 2)]), y = x.map(([u, v], i) => u! - v! + (i % 5) / 10);
    const a = loess(x, y, { span: 0.6 }).fitted, b = loess(x, plus(y, 2000), { span: 0.6 }).fitted;
    b.forEach((v, j) => expect(v - 2000).toBeCloseTo(a[j]!, 7));
  });
});
