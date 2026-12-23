// 1.49.2, third reading: time series (experiments/review3/tsmodels.md, tstools.md; experiments/fix1492/J6).
import { describe, expect, it } from "vitest";
import {
  accuracy, acf, ar, arima, autoArima, boxCox, cpgram, dmTest, ets, forecast, forecastArima, holt, holtWinters, hw, ndiffs,
  predictArima, predictHoltWinters, ses, stlf, structTS, terasvirtaTest, thetaf,
} from "../src/entries/timeseries.js";
import { supsmu } from "../src/entries/smoothing.js";
import { lm } from "../src/models/lm.js";

const nile = [1120, 1160, 963, 1210, 1160, 1160, 813, 1230, 1370, 1140, 995, 935, 1110, 994, 1020, 960, 1180, 799, 958, 1140, 1100, 1210, 1150, 1250, 1260, 1220, 1030, 1100, 774, 840, 874, 694, 940, 833, 701, 916, 692, 1020, 1050, 969, 831, 726, 456, 824, 702, 1120, 1100, 832, 764, 821, 768, 845, 864, 862, 698, 845, 744, 796, 1040, 759, 781, 865, 845, 944, 984, 897, 822, 1010, 771, 676, 649, 846, 812, 742, 801, 1040, 860, 874, 848, 890, 744, 749, 838, 1050, 918, 986, 797, 923, 975, 815, 1020, 906, 901, 1170, 912, 746, 919, 718, 714, 740];
const lh = [2.4, 2.4, 2.4, 2.2, 2.1, 1.5, 2.3, 2.3, 2.5, 2.0, 1.9, 1.7, 2.2, 1.8, 3.2, 3.2, 2.7, 2.2, 2.2, 1.9, 1.9, 1.8, 2.7, 3.0, 2.3, 2.0, 2.0, 2.9, 2.9, 2.7, 2.7, 2.3, 2.6, 2.4, 1.8, 1.7, 1.5, 1.4, 2.1, 3.3, 3.5, 3.5, 3.1, 2.6, 2.1, 3.4, 3.0, 2.9];
const airPassengers = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140, 145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166, 171, 180, 193, 181, 183, 218, 230, 242, 209, 191, 172, 194, 196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201, 204, 188, 235, 227, 234, 264, 302, 293, 259, 229, 203, 229, 242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278, 284, 277, 317, 313, 318, 374, 413, 405, 355, 306, 271, 306, 315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336, 340, 318, 362, 348, 363, 435, 491, 505, 404, 359, 310, 337, 360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405, 417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432];
const range = (n: number, from = 0): number[] => Array.from({ length: n }, (_, i) => i + from);
const seOf = (f: { varCoef: number[][] }): number[] => f.varCoef.map((r, i) => Math.sqrt(r[i]!));
/** A small multiplicative generator (normal values): the data of a case is the same in every run. */
const normals = (seed: number): (() => number) => {
  let s = seed;
  const u = (): number => (s = (s * 48271) % 2147483647) / 2147483647;
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
};
const close = (a: readonly number[], b: readonly number[], rel: number): void => {
  expect(a).toHaveLength(b.length);
  a.forEach((v, i) => expect(Math.abs(v - b[i]!) / Math.max(1e-300, Math.abs(b[i]!))).toBeLessThan(rel));
};

describe("arima", () => {
  it("T1: the standard error of a slope does not depend on the origin of the regressor (dates, Julian days)", () => {
    const y = nile.slice(0, 15);
    // least squares: lm's standard error times sqrt((n - 2) / n)
    const s = lm(range(15).map((v) => [v]), y, {});
    const se = s.coefTable.stdError[1]! * Math.sqrt(13 / 15);
    for (const o of [0, 45000, 2460000]) {
      const f = arima(y, { xreg: [range(15, o)] });
      expect(f.coef[1]! / s.coefficients[1]!).toBeCloseTo(1, 7);
      expect(seOf(f)[1]! / se).toBeCloseTo(1, 5);
    }
    const base = arima(nile, { order: [1, 0, 0], xreg: [range(100)] });
    for (const method of ["CSS", "ML"] as const) for (const hessian of ["R", "exact"] as const) {
      const at = (o: number) => arima(nile, { order: [1, 0, 0], xreg: [range(100, o)], method, hessian });
      const a = at(0), b = at(2460000);
      close(seOf(b).filter((_, i) => i !== 1), seOf(a).filter((_, i) => i !== 1), 1e-5);
    }
    // R's own at the origin 0 (experiments/fix1492/J6/01-ts.txt)
    close(seOf(base), [0.092183782, 43.060282609, 0.749223173], 1e-4);
  });
  it("T1: year and year^2 give the fit of the centred years", () => {
    const at = (o: number) => {
      const x = range(100, o);
      const f = arima(nile, { order: [1, 0, 0], xreg: [x, x.map((v) => v * v)] });
      return { f, p: predictArima(f, 2, { newxreg: [[o + 100, o + 101], [(o + 100) ** 2, (o + 101) ** 2]] }) };
    };
    const a = at(1871), b = at(-49);
    expect(a.f.loglik).toBeCloseTo(b.f.loglik, 8);
    close(a.p.pred, b.p.pred, 1e-9);
    // the ar1 and the quadratic term are those of the centred years
    close([seOf(a.f)[0]!, seOf(a.f)[3]!], [seOf(b.f)[0]!, seOf(b.f)[3]!], 1e-3);
    // R on the centred years: 01-ts.txt
    close([a.f.loglik, seOf(a.f)[3]!], [-631.08192, 0.024036064], 1e-3);
  });
  it("T5: coefficients the data do not determine are an error; a rotation that is determined is not", () => {
    const d = nile.map((_, i) => (i >= 28 ? 1 : 0)), e = d.map((v) => 1 - v);
    expect(() => arima(nile, { order: [1, 0, 0], xreg: [d, e] })).toThrow(/collinear/);
    expect(() => arima(nile, { order: [1, 0, 0], xreg: [d, d] })).toThrow(/collinear/);
    expect(() => arima(nile, { order: [0, 1, 1], xreg: [nile.map(() => 1)] })).toThrow(/collinear/);
    const two = arima(nile, { order: [1, 0, 0], xreg: [d, e], includeMean: false }), one = arima(nile, { order: [1, 0, 0], xreg: [d] });
    expect(two.loglik).toBeCloseTo(one.loglik, 8);
    // a coefficient held fixed does not count
    expect(arima(nile, { order: [1, 0, 0], xreg: [d, d], fixed: [NaN, NaN, NaN, 0] }).loglik).toBeCloseTo(one.loglik, 8);
    // every second value missing: no difference is observed, but the slope is determined
    expect(seOf(arima(nile.map((v, i) => (i % 2 ? NaN : v)), { order: [0, 1, 1], xreg: [range(100)] })).every(Number.isFinite)).toBe(true);
  });
  it("T6: a period that is not an integer is truncated (R: 6.9 is 6)", () => {
    const o = { order: [1, 0, 0] as [number, number, number], seasonal: [0, 1, 0] as [number, number, number] };
    expect(arima(nile, { ...o, frequency: 6.9 }).loglik).toBe(arima(nile, { ...o, frequency: 6 }).loglik);
    expect(forecastArima(nile, { ...o, frequency: 365.25 / 7 }).loglik).toBe(forecastArima(nile, { ...o, frequency: 52 }).loglik);
    const a = autoArima(nile, { frequency: 6.09 }), b = autoArima(nile, { frequency: 6 });
    expect(a.trace).toEqual(b.trace);
  });
  it("T8: a differenced model does not depend on the level of the series", () => {
    for (const order of [[0, 2, 2], [1, 1, 1]] as [number, number, number][]) {
      const a = arima(lh, { order }), pa = predictArima(a, 3);
      for (const k of [1e5, 1e6]) {
        const b = arima(lh.map((v) => v + k), { order }), pb = predictArima(b, 3);
        expect(b.loglik).toBeCloseTo(a.loglik, 4);
        pb.pred.forEach((v, i) => expect(v - k).toBeCloseTo(pa.pred[i]!, 4));
        close(pb.se, pa.se, 1e-5);
      }
    }
  });
});

describe("holtWinters", () => {
  it("T2: the first step of a multiplicative interval is the residuals' standard deviation", () => {
    const f = holtWinters(airPassengers, { frequency: 12, seasonal: "multiplicative" });
    const p = predictHoltWinters(f, { nAhead: 2, predictionInterval: true });
    const res = airPassengers.slice(f.start).map((v, i) => v - f.fitted[i]!), m = res.reduce((a, b) => a + b, 0) / res.length;
    const v = res.reduce((a, b) => a + (b - m) ** 2, 0) / (res.length - 1);
    expect((p.upr![0]! - p.fit[0]!) / 1.959963984540054 / Math.sqrt(v)).toBeCloseTo(1, 12);
    // two steps: v (1 + (psi_1 s_2 / s_1)^2)
    const s = f.coefficients.slice(2), psi1 = f.alpha * (1 + (f.beta as number));
    expect(((p.upr![1]! - p.fit[1]!) / 1.959963984540054) ** 2 / v).toBeCloseTo(1 + (psi1 * s[1]! / s[0]!) ** 2, 10);
  });
});

describe("autoArima and ets with missing values", () => {
  it("T3: the seasonal differences pair the same seasons", () => {
    // (32 values with one missing: d is 1 from the seasonal differences, 0 where the value is removed first)
    const y = [98.5, 104.9, 101.1, 95.6, 98.8, 104.3, 98.3, 92.6, 97.4, 100.6, 97.3, 92.9, 97.3, 103.3, 97.9, 92.3, 98.2, 103.9, 99.6, NaN, 98.2, 103.1, 97.7, 93.7, 98.5, 104.2, 99.5, 94, 101.3, 106, 99.8, 94.2];
    const dx = y.slice(4).map((v, i) => v - y[i]!).filter(Number.isFinite);
    expect(ndiffs(dx)).toBe(1);
    const f = autoArima(y, { frequency: 4, D: 1 });
    expect([f.arma[5], f.arma[6]]).toEqual([1, 1]);
  });
  it("T12: equal steps around a missing value are no line when the values after it do not continue it", () => {
    const f = autoArima([1, 2, 3, NaN, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(f.sigma2).toBeGreaterThan(0);
    // a line with a missing value is still an exact fit
    expect(autoArima([1, 2, 3, NaN, 5, 6, 7, 8, 9, 10, 11]).sigma2).toBe(0);
  });
  it("T4: the variance is over the observed values: arima's ARIMA(0,1,1) of the same model agrees", () => {
    const e = normals(5);
    let l = 50;
    const y = range(400).map(() => { const u = 3 * e(); const v = l + u; l += 0.4 * u; return v; });
    const holes = y.map((v, i) => ((i * 7) % 10 < 5 && i > 3 && i < 398 ? NaN : v));
    const a = ets(holes, { model: "ANN" }), b = arima(holes, { order: [0, 1, 1] });
    // (half the values missing: about 0.6 of it before 1.49.2; ets counts the larger errors after a gap in full)
    expect(a.sigma2 / b.sigma2).toBeGreaterThan(0.95);
    expect(a.sigma2 / b.sigma2).toBeLessThan(1.35);
    const sse = a.residuals.reduce((s, v) => (Number.isNaN(v) ? s : s + v * v), 0);
    expect(a.sigma2 / (sse / (holes.filter(Number.isFinite).length - a.nParams))).toBeCloseTo(1, 12);
  });
  it("T7, T9: a negative value has no transform with lambda <= 0; the models say so", () => {
    const b = boxCox([-2, 2], -0.5);
    expect(b[0]).toBeNaN();
    expect(b[1]).toBeCloseTo((2 ** -0.5 - 1) / -0.5, 14);
    expect(boxCox([-2], 0.5)[0]).toBeCloseTo((-Math.sqrt(2) - 1) / 0.5, 14);
    const y = lh.map((v, i) => (i === 9 ? -1 : v)), dropped = lh.map((v, i) => (i === 9 ? NaN : v));
    for (const lambda of [0, -0.5]) {
      expect(ets(y, { model: "ANN", lambda }).warnings.join()).toMatch(/1 negative value has no Box-Cox/);
      expect(ets(y, { model: "ANN", lambda }).loglik).toBe(ets(dropped, { model: "ANN", lambda }).loglik);
      expect(ets(dropped, { model: "ANN", lambda }).warnings).toEqual([]);
      expect(forecastArima(y, { order: [1, 0, 0], lambda }).warnings.join()).toMatch(/negative value/);
      expect(autoArima(y, { lambda }).warnings.filter((w) => /negative value/.test(w))).toHaveLength(1);
    }
  });
  it("T11: structTS gives no negative variance", () => {
    expect(Object.values(structTS(nile, { type: "trend" }).coef).every((v) => v >= 0)).toBe(true);
  });
});

describe("thetaf, ses, holt, hw, forecast", () => {
  const T = [-6, -5, 0, 6, 12, 17, 19, 18, 13, 7, 1, -4], nz = [0.3, -0.2, 0.1, 0.4, -0.5, 0, 0.2];
  const celsius = range(60).map((i) => Math.round((T[i % 12]! + 2 + nz[i % 7]!) * 10) / 10);
  it("H1: a seasonal series with values at or below 0 is adjusted additively, with a warning", () => {
    const f = thetaf(celsius, { frequency: 12, h: 12, level: [95] });
    f.mean.forEach((m, i) => { expect(f.lower[i]![0]!).toBeLessThan(m); expect(f.upper[i]![0]!).toBeGreaterThan(m); });
    f.mean.forEach((m, i) => expect(Math.abs(m - (T[i]! + 2))).toBeLessThan(1));
    expect(f.warnings.join()).toMatch(/additive/);
    // the origin of the series does not matter as long as it has values at or below 0
    const g = thetaf(celsius.map((v) => v - 8.5), { frequency: 12, h: 12, level: [95] });
    g.mean.forEach((m, i) => expect(m + 8.5).toBeCloseTo(f.mean[i]!, 4));
    const k = thetaf(celsius.map((v) => v + 273.15), { frequency: 12, h: 12 });
    expect(k.warnings).toEqual([]);
    k.mean.forEach((m, i) => expect(Math.abs(m - 273.15 - f.mean[i]!)).toBeLessThan(0.5));
  });
  it("L2, L5: the simple starts with a missing value among the first", () => {
    const f = ses([NaN, ...lh], { initial: "simple" }), g = ses(lh, { initial: "simple" });
    expect(f.mean[0]!).toBeCloseTo(g.mean[0]!, 6);
    expect(f.model!.sigma2 / g.model!.sigma2).toBeCloseTo(1, 6);
    const line = range(12).map((t) => 5 + 2 * t);
    for (const miss of [[0], [1], [0, 1]]) {
      const y = line.map((v, t) => (miss.includes(t) ? NaN : v));
      expect(holt(y, { initial: "simple", h: 1 }).mean[0]!).toBeCloseTo(29, 5);
    }
    expect(ses(lh.map((v, i) => (i === 7 ? NaN : v)), { initial: "simple" }).model!.sigma2).toBeGreaterThan(0);
  });
  it("the limits of a simple start have the variance reported, SSE / n (R: 05-more.txt)", () => {
    const f = ses(lh, { initial: "simple", h: 2, level: [95] });
    expect(f.model!.sigma2).toBeCloseTo(0.2471606705, 8);
    close(f.lower.map((r) => r[0]!), [1.93208635, 1.565779853], 1e-5);
    close(f.upper.map((r) => r[0]!), [3.880888585, 4.247195082], 1e-5);
  });
  it("S1: a damped trend with the simple start takes the optimal one, with a warning (as R)", () => {
    const a = holt(nile, { damped: true, initial: "simple" }), b = holt(nile, { damped: true });
    expect(a.mean).toEqual(b.mean);
    expect(a.warnings.join()).toMatch(/requires optimal initialization/);
    const y = airPassengers.slice(0, 60);
    const c = hw(y, { frequency: 12, damped: true, initial: "simple" });
    expect(c.mean).toEqual(hw(y, { frequency: 12, damped: true }).mean);
    expect(c.warnings.join()).toMatch(/require optimal initialization/);
  });
  it("M4: forecast of a series of period 13 or more is stlf's, with missing values too (R: 02-tools.txt)", () => {
    const e = normals(3);
    const y = range(72).map((t) => (t > 68 ? NaN : 30 + 3 * Math.sin((2 * Math.PI * t) / 24) + e() + t / 10));
    const a = forecast(y, { frequency: 24, h: 6 }), b = stlf(y, { frequency: 24, h: 6 });
    expect(a.mean).toEqual(b.mean);
    expect(a.upper).toEqual(b.upper);
  });
});

describe("tests and tools", () => {
  it("M1: ar with mle fits a given orderMax above 12 (R: 13 for Nile, 02-tools.txt)", () => {
    const f = ar(nile, { method: "mle", orderMax: 13, aic: false });
    expect(f.order).toBe(13);
    // (the search stops within its tolerance: the likelihood at the coefficients is that of arima's AR(13) to 0.05)
    const at = arima(nile, { order: [13, 0, 0], fixed: [...f.ar, NaN], transformPars: false }).loglik;
    expect(at).toBeGreaterThan(arima(nile, { order: [13, 0, 0] }).loglik - 0.05);
  });
  it("M2: accuracy's ACF1 pairs neighbouring errors only", () => {
    const e = normals(4);
    const y = range(20).map((i) => ([3, 7, 8, 13].includes(i) ? NaN : e())), fitted = range(20).map(() => e() / 3);
    const errors = y.map((v, i) => v - fitted[i]!);
    const r1 = acf(errors, { naAction: "pass" }).acf[1]!;
    expect(accuracy({ y, fitted }).training.ACF1).toBeCloseTo(r1, 12);
  });
  it("M3: supsmu with a single last x beside ties does not depend on the origin of y, and ends as R's", () => {
    const x = range(40).map((i) => (i < 39 ? 20 + Math.floor(i / 5) : 30)), y = x.map((_, i) => 10 * Math.sin(i + 1) + (i + 1) / 3);
    const a = supsmu(x, y).y;
    for (const k of [3, 10, 50]) supsmu(x, y.map((v) => v + k)).y.forEach((v, i) => expect(v - k).toBeCloseTo(a[i]!, 10));
    // R 4.6.2: 02-tools.txt, M3
    close(a.slice(-2), [14.013025, 18.594469], 1e-6);
  });
  it("L1: a constant loss difference is dmTest's error", () => {
    expect(() => dmTest(new Array<number>(10).fill(0.3), new Array<number>(10).fill(0.1))).toThrow(/Variance of DM statistic is zero/);
  });
  it("L3: cpgram of a constant has no curve", () => {
    expect(cpgram(new Array<number>(11).fill(0.1)).cum).toEqual(cpgram(new Array<number>(11).fill(1)).cum);
  });
  it("L7: the F form of terasvirtaTest is the F test of the added terms", () => {
    const x = lh.slice(0, 20), n = x.length, lag = 2;
    const m = x.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), z = x.map((v) => (v - m) / sd);
    const rows = range(n - lag, lag), y = rows.map((t) => z[t]!);
    const lags = rows.map((t) => [z[t - 1]!, z[t - 2]!]);
    const more = lags.map(([a, b]) => [a!, b!, a! * a!, a! * b!, b! * b!, a! ** 3, a! * a! * b!, a! * b! * b!, b! ** 3]);
    const ssr = (X: number[][]): number => lm(X, y, {}).residuals.reduce((s, v) => s + v * v, 0);
    const df2 = n - lag - 10, F = (ssr(lags) - ssr(more)) / 7 / (ssr(more) / df2);
    const t = terasvirtaTest(x, { lag, type: "F" });
    expect(t.parameter).toEqual([7, df2]);
    expect(t.statistic / F).toBeCloseTo(1, 9);
  });
});
