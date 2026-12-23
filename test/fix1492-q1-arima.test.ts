// 1.49.2, A1 to A5 of experiments/review4/round2/timeseries.md (experiments/fix1492/Q1/log.md). Oracles: the normal
// likelihood of the differences, the same data at another level, and the exact likelihood by direct conditioning.
import { describe, expect, it } from "vitest";
import { arima, predictArima } from "../src/entries/timeseries.js";

let s = 1;
const U = (): number => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const G = (): number => Math.sqrt(-2 * Math.log(1 - U())) * Math.cos(2 * Math.PI * U());
const plus = (y: readonly number[], k: number): number[] => y.map((v) => v + k);
/** The series whose differences (d of lag 1, D of lag s) are w, from `first` values of w itself */
const integrate = (w: readonly number[], lags: readonly number[]): number[] => lags.reduce<number[]>((y, lag) => {
  const out: number[] = []; y.forEach((v, t) => out.push(v + (t >= lag ? out[t - lag]! : 0))); return out;
}, w.slice());

describe("arima: the likelihood is that of the differences (A1)", () => {
  s = 11; const w = Array.from({ length: 70 }, G);
  for (const [d, D, period] of [[2, 1, 4], [2, 1, 12], [2, 2, 4], [2, 2, 12], [1, 2, 7], [1, 2, 12], [1, 1, 12], [2, 0, 1]] as const) {
    it(`(0,${d},0)(0,${D},0)${period}`, () => {
      const nd = d + D * period, m = 70 - nd;
      const y = integrate(w, [...Array<number>(d).fill(1), ...Array<number>(D).fill(period)]);
      const s2 = w.slice(nd).reduce((a, v) => a + v * v, 0) / m;
      for (const level of [0, 20000]) {
        const f = arima(plus(y, level), { order: [0, d, 0], seasonal: { order: [0, D, 0], period } });
        expect(f.nobs).toBe(m);
        expect(Math.abs(f.sigma2 / s2 - 1)).toBeLessThan(1e-4);
        expect(f.loglik).toBeCloseTo((-m / 2) * (Math.log(2 * Math.PI * s2) + 1), 2);
      }
    });
  }
});

describe("arima: an observation after a long gap stays in the likelihood (A2)", () => {
  s = 4; const y: number[] = []; let w = 0;
  for (let t = 0; t < 90; t++) { w = 0.6 * w + G(); y.push(t < 2 ? w : 2 * y[t - 1]! - y[t - 2]! + w); }
  for (let t = 40; t < 60; t++) y[t] = NaN;
  it("the likelihood does not jump with the AR coefficient", () => {
    // before: -100.8 with 67 observations from 0.46 on
    const at = Array.from({ length: 13 }, (_, i) => arima(y, { order: [1, 2, 0], fixed: [0.4 + i / 100] }));
    at.forEach((f, i) => { expect(f.nobs).toBe(68); if (i > 0) expect(Math.abs(f.loglik - at[i - 1]!.loglik)).toBeLessThan(0.1); });
  });
  it("the estimate has a standard error", () => {
    // direct conditioning: maximum -106.7264 at 0.457, SE 0.1030
    const f = arima(y, { order: [1, 2, 0] });
    expect(f.warnings).toEqual([]);
    expect(f.loglik).toBeCloseTo(-106.7264, 3);
    expect(Math.sqrt(f.varCoef[0]![0]!)).toBeCloseTo(0.103, 3);
  });
});

it("arima: the fit without the level is taken where it has the higher maximum (A3)", () => {
  const y = [NaN, 200.52, 130.41, 27.72, -40.78, 420.67, 317.76, 237.99, 232.05, 654.85, 547.8, 502.63, 571.84, 981.25, 883.67, 907.09, 984.5, 1332.71,
    1253.68, 1328.48, 1420.45, 1816.49, 1840.68, 2055.75, 2201.07, 2591.33, 2625.3, 2909.66, 3018.48, 3436.92, 3552.6, 3781.65];
  // before: -138.483 at 250000 and 350000
  for (const level of [0, 1000, 15000, 250000, 350000, 5e6]) {
    const f = arima(plus(y, level), { order: [1, 1, 1], seasonal: { order: [0, 1, 0], period: 4 } });
    expect(Math.abs(f.loglik + 138.352)).toBeLessThan(0.01);
    expect(Math.abs(f.sigma2 / 2500 / 0.9 - 1)).toBeLessThan(0.01);
  }
});

describe("arima, method CSS: a slope that the differences used do not determine (A4)", () => {
  const y = [-0.13, NaN, 0.68, 3.27, -1.94, 4.05, -8.63, 0.15, -20.8, -9.7, -38.46, -23.93, -59.36, -40.63, -83.94, -62.08, -113.74, NaN, -151.9, -126.14,
    -199.92, -174.06, NaN, -231.09, -326.57, -295.82, -405.08, NaN, -496.96, -465.49, -601.35];
  const step = y.map((_, t) => (t >= 24 ? 1 : 0));
  const o = { order: [2, 1, 0], seasonal: { order: [0, 2, 0], period: 2 }, xreg: [step] } as const;
  it("is an error, and ML estimates it", () => {
    // before: 1.40664, the starting value, with the standard error Infinity
    expect(() => arima(y, { ...o, method: "CSS" } as never)).toThrow('the regressors are collinear in the differences that method "CSS" uses');
    expect(Number.isFinite(arima(y, { ...o, method: "ML" } as never).varCoef[2]![2]!)).toBe(true);
  });
  it("a slope that they determine is fitted", () => {
    const f = arima(y, { ...o, xreg: [y.map((_, t) => (t >= 9 ? 1 : 0))], method: "CSS" } as never);
    expect(Number.isFinite(f.varCoef[2]![2]!)).toBe(true);
  });
  it("a pulse among the values conditioned on (nCond) is refused", () => {
    s = 8; let a = 0; const z = Array.from({ length: 40 }, () => (a += G()));
    const pulse = z.map((_, t) => (t === 2 ? 1 : 0));
    expect(() => arima(z, { order: [0, 1, 0], method: "CSS", nCond: 8, xreg: [pulse] })).toThrow("collinear");
    expect(arima(z, { order: [0, 1, 0], method: "CSS", xreg: [pulse] }).coef).toHaveLength(1);
  });
});

it("arima: a season never observed is forecast at the level of the series, whatever it is (A5)", () => {
  s = 12; const y = Array.from({ length: 36 }, (_, t) => (t % 4 === 2 ? NaN : [3, 8, 5, 1][t % 4]! + 0.2 * G() + 0.1 * t));
  const at = (k: number): { pred: number[]; se: number[] } => predictArima(arima(plus(y, k), { order: [0, 0, 1], seasonal: { order: [0, 1, 0], period: 4 } }), 4);
  const base = at(0);
  expect(base.se[2]!).toBeGreaterThan(200);
  // before: -2997 beside 3006 at + 3000
  for (const k of [300, 3000, 45000]) at(k).pred.forEach((v, i) => expect(Math.abs(v - k - base.pred[i]!)).toBeLessThan(0.01));
  expect(Math.abs(base.pred[2]! - 5)).toBeLessThan(5);
});
