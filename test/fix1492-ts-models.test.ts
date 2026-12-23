// 1.49.2, review of the time series models (ts-models, unverified N6); R values: experiments/fix1492/C4/r1.out, r2.out
import { describe, expect, it } from "vitest";
import * as ts from "../src/entries/timeseries.js";
import * as tests from "../src/entries/tests.js";

const r = { ...tests, ...ts };

const noise = (i: number): number => ((i * 7919) % 101) / 100 + ((i * 104729) % 97) / 100;

describe("autoArima chooses the differencing for the series it models", () => {
  it("with regressors: the errors of the regression", () => {
    const x = Array.from({ length: 60 }, (_, i) => i + 1 + 3 * Math.sin(i + 1));
    const yr = x.map((v, i) => 2 + 0.5 * v + noise(i) - 1);
    const fit = r.autoArima(yr, { xreg: [x] });
    expect(fit.arma[5]).toBe(0);
    expect(r.forecastArima(yr, { xreg: [x] }).aicc).toBeGreaterThanOrEqual(fit.aicc - 1e-6);
  });
  it("seasonal dummies: no seasonal difference (R: ARIMA(1,0,2))", () => {
    const s = Array.from({ length: 96 }, (_, i) => 3 + 4 * (i % 12) + noise(i));
    const xreg = Array.from({ length: 11 }, (_, k) => s.map((_, i) => (i % 12 === k + 1 ? 1 : 0)));
    const fit = r.autoArima(s, { frequency: 12, xreg });
    expect(fit.arma[5]).toBe(0);
    expect(fit.arma[6]).toBe(0);
  });
  it("with lambda: the transformed series", () => {
    const yl = Array.from({ length: 120 }, (_, i) => Math.exp(0.06 * (i + 1) + 0.4 * (noise(i) - 1)));
    const a = r.autoArima(yl, { lambda: 0 }); const b = r.autoArima(yl.map(Math.log));
    expect(a.arma).toEqual(b.arma);
    expect(a.sigma2).toBeCloseTo(b.sigma2, 8);
  });
});

describe("ets and its forecasts", () => {
  const z = Array.from({ length: 40 }, (_, i) => 20 * 1.03 ** i * (1 + 0.02 * Math.sin(7 * i)));
  it("damped = true is never the model without a trend", () => {
    const y = Array.from({ length: 60 }, (_, i) => 50 + 2 * (noise(i) - 1));
    expect(r.ets(y, { damped: true }).method).toMatch(/,(Ad|Md),/);
  });
  it("bias adjustment with simulated intervals", () => {
    const f = r.ets(z, { model: "MMN", lambda: 0.5, biasadj: true });
    const a = r.forecastEts(f, { h: 2, seed: 1, npaths: 2000 });
    const b = r.forecastEts(f, { h: 2, seed: 1, npaths: 2000, biasadj: false } as never);
    expect(a.mean[0]!).toBeGreaterThan(b.mean[0]!);
    expect(a.mean[0]! / b.mean[0]!).toBeLessThan(1.01);
  });
  it("forecastStlm follows the fit's biasadj", () => {
    const s = Array.from({ length: 72 }, (_, i) => Math.exp(3 + 0.02 * i + 0.3 * Math.sin((2 * Math.PI * i) / 12) + 0.2 * (noise(i) - 1)));
    for (const method of ["ets", "arima"] as const) {
      const mean = (biasadj: boolean): number => r.forecastStlm(r.stlm(s, { frequency: 12, lambda: 0, biasadj, method }), { h: 3 }).mean[0]!;
      expect(mean(true)).toBeGreaterThan(mean(false));
    }
  });
});

describe("predictArima newxreg: one array per regressor", () => {
  const x1 = Array.from({ length: 30 }, (_, i) => (i * 7) % 11); const x2 = Array.from({ length: 30 }, (_, i) => (i * 5) % 13);
  const y = x1.map((v, i) => 1 + 2 * v - 3 * x2[i]! + noise(i) / 10);
  const fit = r.arima(y, { xreg: [x1, x2] });
  it("too few values are an error, not NaN", () => expect(() => r.predictArima(fit, 3, { newxreg: [[1], [2]] })).toThrow(/n.ahead/));
  it("newxreg without regressors is an error", () => expect(() => r.predictArima(r.arima(y, { order: [1, 0, 0] }), 2, { newxreg: [[1, 1]] })).toThrow(/different numbers of columns/));
});

describe("holtWinters sStart has one value per position", () => {
  it("is an error when shorter", () => {
    const y = Array.from({ length: 48 }, (_, i) => 10 + (i % 12) + noise(i));
    expect(() => r.holtWinters(y, { frequency: 12, sStart: [1, 2, 3], alpha: 0.3, beta: 0.1, gamma: 0.1 })).toThrow(/sStart/);
  });
});

describe("boxCoxLambda loglik can choose 0", () => {
  it("whatever the lower end of the grid", () => {
    const y = Array.from({ length: 40 }, (_, i) => Math.exp(0.05 * i + 0.01 * Math.sin(i * i)));
    expect(r.boxCoxLambda(y, { method: "loglik" })).toBe(0);
    expect(r.boxCoxLambda(y, { method: "loglik", lower: -0.7 })).toBe(0);
  });
});
